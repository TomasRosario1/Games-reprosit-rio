using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace AlbumExperimental.Vehicles
{
    /// <summary>
    /// Fisica automovel urbana da Edicao Unity — espelha 1-a-1 `web/shared/car_physics_fx.js`:
    /// - Direcao leve, imediata e agil em todas as velocidades (zero sensacao presa);
    /// - Carro 100% plano lateralmente ao virar (zero inclinacao tipo mota);
    /// - Derrapagem (drift/skid) EXCLUSIVAMENTE com travao de mao (Espaco) ou arranque muito rapido de parado;
    /// - Suspensao mola-amortecedor 2.a ordem ligada a aceleracao/travagem (pitch) e passeios/lombas (heave).
    /// </summary>
    [DisallowMultipleComponent]
    public class ArcadeCarPhysics : MonoBehaviour
    {
        [Header("Dimensoes e Desempenho")]
        [SerializeField] private float maxSpeed = 29f;
        [SerializeField] private float acceleration = 12.2f;
        [SerializeField] private float brakeDecel = 19.5f;
        [SerializeField] private float halfLength = 2.10f;
        [SerializeField] private float wheelRadius = 0.33f;

        [Header("Suspensao Longitudinal da Carrocaria (2.a Ordem)")]
        [SerializeField] private Transform bodyVisual;
        [SerializeField] private Transform driverSeatPivot;
        [SerializeField] private float maxAccelPitchDeg = 4.9f;
        [SerializeField] private float pitchSpringK = 92f;
        [SerializeField] private float pitchDamperC = 13.5f;

        [Header("Rodas 3D (FL, FR, RL, RR)")]
        [SerializeField] private Transform[] wheelSteerPivots = new Transform[4];
        [SerializeField] private Transform[] wheelSpinMeshes = new Transform[4];

        [Header("LOD Leve das Rodas (>= 20 km/h -> Disco Motion-Blur Identico)")]
        [SerializeField] private float blurSwitchOnKmh = 20f;
        [SerializeField] private float blurSwitchOffKmh = 18f;

        [Header("Estado de Controlo")]
        [SerializeField] private bool playerDriven = true;

        [Header("Relevo, Rampas & Saltos")]
        [SerializeField] private LayerMask groundMask = ~0;
        [SerializeField] private float jumpGravity = 19.6f;

        private static readonly float[] GearFractions = { 0.22f, 0.40f, 0.58f, 0.78f, 1.04f };
        private static readonly float[] GearTorques = { 1.34f, 1.18f, 1.04f, 0.92f, 0.82f };

        private Vector3 _velocity;
        private float _yawRateRad;
        private float _steerSmoothed;
        private float _launchSpinTimer;
        private float _skidIntensity;
        private int _gear;
        private float _rpm = 0.16f;
        private float _shiftTimer;
        private float _shiftKickTimer;
        private float _downshiftBlipTimer;
        private AudioSource _engineAudio;
        private static AudioClip _sharedEngineClip;
        private float _verticalVel;
        private bool _airborne;
        private float _groundPitchRad;
        private float _groundRollRad;
        private float _airPitchVel;
        private float _airRollVel;
        private float _pitchRad;
        private float _pitchVel;
        private float _heave;
        private float _heaveVel;
        private float _prevGroundY;
        private float[] _wheelBaseY;
        private float[] _wheelSpinDeg = new float[4];
        private float[] _wheelComp = new float[4];
        private float[] _wheelRadii = { 0.33f, 0.33f, 0.33f, 0.33f };
        private float[] _wheelWidths = { 0.22f, 0.22f, 0.22f, 0.22f };
        private Transform[] _wheelBlurPivots = new Transform[4];
        private bool[] _wheelUsingBlur = new bool[4];
        private float[] _wheelBlurSpinDeg = new float[4];

        private static Texture2D _sharedWheelBlurTex;
        private static Material _sharedWheelBlurMat;
        private static Material _sharedWheelTreadMat;
        private static Mesh _sharedDiscMesh;
        private static Mesh _sharedTreadMesh;

        public Vector3 Velocity => _velocity;
        public float SpeedMetersPerSec => Vector3.Dot(_velocity, transform.forward);
        public float SpeedKmh => Mathf.Abs(SpeedMetersPerSec) * 3.6f;
        public int CurrentGear => _gear + 1;
        public float NormalizedRpm => _rpm;
        public bool IsShifting => _shiftTimer > 0.06f;
        public float CurrentRollRad => _groundRollRad;
        public float CurrentPitchRad => _groundPitchRad + _pitchRad;
        public float SkidIntensity => _skidIntensity;
        public bool IsDriftingOrSpinning => _skidIntensity > 0.15f;
        public bool IsAirborne => _airborne;

        private void Awake()
        {
            _prevGroundY = transform.position.y;
            AutoSetupWheelRigs();
            EnsureWheelBlurLODs();
            EnsureProceduralEngineAudio();
            _wheelBaseY = new float[4];
            for (int i = 0; i < 4; i++)
            {
                if (wheelSteerPivots != null && i < wheelSteerPivots.Length && wheelSteerPivots[i] != null)
                {
                    _wheelBaseY[i] = wheelSteerPivots[i].localPosition.y;
                }
            }
        }

        /// <summary>
        /// Deteta automaticamente malhas de rodas nos 4 cantos (FL, FR, RL, RR) e cria
        /// pivots centrados de direcao (SteerPivot) e rotacao (SpinPivot) para que TODAS
        /// as 4 rodas rolem e as 2 dianteiras virem para a esquerda e direita!
        /// </summary>
        [ContextMenu("Auto-Detetar & Rigar 4 Rodas (Rolar + Virar)")]
        public void AutoSetupWheelRigs()
        {
            if (wheelSteerPivots != null && wheelSteerPivots.Length == 4
                && wheelSpinMeshes != null && wheelSpinMeshes.Length == 4
                && wheelSteerPivots[0] != null && wheelSteerPivots[1] != null
                && wheelSteerPivots[2] != null && wheelSteerPivots[3] != null)
            {
                return;
            }

            wheelSteerPivots = new Transform[4];
            wheelSpinMeshes = new Transform[4];

            MeshRenderer[] renderers = GetComponentsInChildren<MeshRenderer>(true);
            var buckets = new System.Collections.Generic.List<MeshRenderer>[4];
            for (int q = 0; q < 4; q++) buckets[q] = new System.Collections.Generic.List<MeshRenderer>();

            Bounds carBounds = new Bounds(transform.position, Vector3.zero);
            bool hasBounds = false;
            foreach (MeshRenderer mr in renderers)
            {
                if (!hasBounds) { carBounds = mr.bounds; hasBounds = true; }
                else carBounds.Encapsulate(mr.bounds);
            }
            if (!hasBounds) return;

            Vector3 carSize = carBounds.size;
            foreach (MeshRenderer mr in renderers)
            {
                string nm = mr.name.ToLowerInvariant();
                if (nm.Contains("glass") || nm.Contains("window") || nm.Contains("door") || nm.Contains("porta")) continue;
                Bounds mb = mr.bounds;
                Vector3 lc = transform.InverseTransformPoint(mb.center);
                bool nameHint = nm.Contains("wheel") || nm.Contains("tire") || nm.Contains("roda") || nm.Contains("pneu");
                bool geoHint = mb.size.y <= carSize.y * 0.56f && mb.size.z <= carSize.z * 0.34f
                    && mb.min.y <= carBounds.min.y + carSize.y * 0.25f
                    && Mathf.Abs(lc.x) >= carSize.x * 0.26f && Mathf.Abs(lc.z) >= carSize.z * 0.16f;
                if (nameHint || geoHint)
                {
                    // Em Unity (+X = direita, -X = esquerda, +Z = frente): 0=FL, 1=FR, 2=RL, 3=RR
                    int q = (lc.z >= 0f ? 0 : 2) + (lc.x <= 0f ? 0 : 1);
                    buckets[q].Add(mr);
                }
            }

            Transform parentRoot = bodyVisual != null ? bodyVisual : transform;
            string[] names = { "Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR" };
            for (int q = 0; q < 4; q++)
            {
                if (buckets[q].Count == 0) continue;
                Bounds qb = buckets[q][0].bounds;
                for (int i = 1; i < buckets[q].Count; i++) qb.Encapsulate(buckets[q][i].bounds);

                GameObject steerGo = new GameObject(names[q] + "_Steer");
                steerGo.transform.SetParent(parentRoot, false);
                steerGo.transform.position = qb.center;
                steerGo.transform.rotation = transform.rotation;

                GameObject spinGo = new GameObject(names[q] + "_Spin");
                spinGo.transform.SetParent(steerGo.transform, false);
                spinGo.transform.localPosition = Vector3.zero;
                spinGo.transform.localRotation = Quaternion.identity;

                foreach (MeshRenderer mr in buckets[q])
                {
                    mr.transform.SetParent(spinGo.transform, true);
                }

                wheelSteerPivots[q] = steerGo.transform;
                wheelSpinMeshes[q] = spinGo.transform;
                float qRad = Mathf.Clamp(Mathf.Max(qb.size.y, qb.size.z) * 0.5f, 0.24f, 0.44f);
                float qWidth = Mathf.Clamp(qb.size.x, 0.16f, 0.34f);
                _wheelRadii[q] = qRad;
                _wheelWidths[q] = qWidth;
                wheelRadius = qRad;
            }
        }

        /// <summary>
        /// Cria um disco leve partilhado de motion-blur radial para cada roda,
        /// ativado automaticamente a >= 10 km/h para reduzir drasticamente triângulos e draw calls.
        /// </summary>
        private void EnsureWheelBlurLODs()
        {
            if (wheelSteerPivots == null || wheelSpinMeshes == null) return;
            EnsureSharedWheelBlurAssets();

            string[] names = { "Wheel_FL_BlurDisc", "Wheel_FR_BlurDisc", "Wheel_RL_BlurDisc", "Wheel_RR_BlurDisc" };
            for (int w = 0; w < 4; w++)
            {
                if (w >= wheelSteerPivots.Length || wheelSteerPivots[w] == null) continue;
                if (_wheelBlurPivots[w] != null) continue;

                // Medir raio/largura real da roda caso os pivots já estivessem ligados no Inspector
                float rad = _wheelRadii[w] > 0.1f ? _wheelRadii[w] : wheelRadius;
                float wid = _wheelWidths[w] > 0.1f ? _wheelWidths[w] : 0.22f;
                if (w < wheelSpinMeshes.Length && wheelSpinMeshes[w] != null)
                {
                    MeshRenderer[] mrs = wheelSpinMeshes[w].GetComponentsInChildren<MeshRenderer>(true);
                    if (mrs.Length > 0)
                    {
                        Bounds wb = mrs[0].bounds;
                        for (int i = 1; i < mrs.Length; i++) wb.Encapsulate(mrs[i].bounds);
                        rad = Mathf.Clamp(Mathf.Max(wb.size.y, wb.size.z) * 0.5f, 0.22f, 0.46f);
                        wid = Mathf.Clamp(wb.size.x, 0.16f, 0.34f);
                        _wheelRadii[w] = rad;
                        _wheelWidths[w] = wid;
                    }
                }

                GameObject blurRoot = new GameObject(names[w]);
                blurRoot.transform.SetParent(wheelSteerPivots[w], false);
                blurRoot.transform.localPosition = Vector3.zero;
                blurRoot.transform.localRotation = Quaternion.identity;

                // Banda exterior leve do piso do pneu (cilindro aberto 14 segs, sem sombras extra)
                GameObject treadGo = new GameObject("TreadBand");
                treadGo.transform.SetParent(blurRoot.transform, false);
                treadGo.transform.localScale = new Vector3(wid, rad, rad);
                MeshFilter treadMf = treadGo.AddComponent<MeshFilter>();
                treadMf.sharedMesh = _sharedTreadMesh;
                MeshRenderer treadMr = treadGo.AddComponent<MeshRenderer>();
                treadMr.sharedMaterial = _sharedWheelTreadMat;
                treadMr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;

                // Dois discos circulares leves com textura procedural de motion-blur radial (+X e -X)
                float halfW = wid * 0.5f + 0.002f;
                for (int side = -1; side <= 1; side += 2)
                {
                    GameObject discGo = new GameObject(side > 0 ? "DiscRight" : "DiscLeft");
                    discGo.transform.SetParent(blurRoot.transform, false);
                    discGo.transform.localPosition = new Vector3(side * halfW, 0f, 0f);
                    discGo.transform.localRotation = Quaternion.Euler(0f, side > 0 ? 90f : -90f, 0f);
                    discGo.transform.localScale = new Vector3(rad * 0.996f, rad * 0.996f, 1f);
                    MeshFilter dMf = discGo.AddComponent<MeshFilter>();
                    dMf.sharedMesh = _sharedDiscMesh;
                    MeshRenderer dMr = discGo.AddComponent<MeshRenderer>();
                    dMr.sharedMaterial = _sharedWheelBlurMat;
                    dMr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                }

                blurRoot.SetActive(false);
                _wheelBlurPivots[w] = blurRoot.transform;
                _wheelUsingBlur[w] = false;
            }
        }

        private static void EnsureSharedWheelBlurAssets()
        {
            if (_sharedWheelBlurMat != null && _sharedDiscMesh != null && _sharedTreadMesh != null) return;

            const int size = 256;
            _sharedWheelBlurTex = new Texture2D(size, size, TextureFormat.RGBA32, true);
            _sharedWheelBlurTex.name = "WheelMotionBlurDisc_256";
            _sharedWheelBlurTex.wrapMode = TextureWrapMode.Clamp;
            _sharedWheelBlurTex.filterMode = FilterMode.Bilinear;

            Color32[] pixels = new Color32[size * size];
            float half = size * 0.5f;
            for (int y = 0; y < size; y++)
            {
                for (int x = 0; x < size; x++)
                {
                    float dx = (x + 0.5f - half) / half;
                    float dy = (y + 0.5f - half) / half;
                    float r = Mathf.Sqrt(dx * dx + dy * dy);
                    float ang = Mathf.Atan2(dy, dx);

                    Color col;
                    if (r >= 0.62f)
                    {
                        // Flanco do pneu na mesma borracha escura #181a1f da roda parada
                        float t = Mathf.InverseLerp(0.62f, 1.0f, r);
                        float shade = Mathf.Lerp(0.095f, 0.115f, Mathf.Sin(t * Mathf.PI)) + 0.008f * Mathf.Sin(r * 52f + ang * 2f);
                        col = new Color(shade * 0.94f, shade * 0.98f, shade * 1.08f, 1f);
                    }
                    else if (r >= 0.18f)
                    {
                        // Jante na mesma cor prateada (#c8cdd6) com 6 raios escuros (#2a2d35) suavemente esbatidos em rotacao
                        float spokeDark = Mathf.Pow(Mathf.Abs(Mathf.Cos(ang * 3f)), 2.2f);
                        float asym = 0.92f + 0.08f * Mathf.Cos(ang * 2f);
                        float streak = 0.5f + 0.5f * Mathf.Sin(r * 72f + ang);
                        float blend = Mathf.Clamp01(0.18f + 0.44f * spokeDark * asym + 0.08f * streak);
                        Color rimC = new Color(0.784f, 0.804f, 0.839f, 1f);
                        Color spkC = new Color(0.165f, 0.176f, 0.208f, 1f);
                        col = Color.Lerp(rimC, spkC, blend);
                    }
                    else
                    {
                        // Cubo central na mesma cor escura (#2a2d35) da roda parada
                        col = new Color(0.165f, 0.176f, 0.208f, 1f);
                    }
                    pixels[y * size + x] = col;
                }
            }
            _sharedWheelBlurTex.SetPixels32(pixels);
            _sharedWheelBlurTex.Apply(true, true);

            Shader litShader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
            _sharedWheelBlurMat = new Material(litShader) { name = "Mat_WheelMotionBlurDisc" };
            _sharedWheelBlurMat.mainTexture = _sharedWheelBlurTex;
            if (_sharedWheelBlurMat.HasProperty("_BaseMap")) _sharedWheelBlurMat.SetTexture("_BaseMap", _sharedWheelBlurTex);
            if (_sharedWheelBlurMat.HasProperty("_BaseColor")) _sharedWheelBlurMat.SetColor("_BaseColor", Color.white);
            if (_sharedWheelBlurMat.HasProperty("_Metallic")) _sharedWheelBlurMat.SetFloat("_Metallic", 0.48f);
            if (_sharedWheelBlurMat.HasProperty("_Smoothness")) _sharedWheelBlurMat.SetFloat("_Smoothness", 0.56f);

            _sharedWheelTreadMat = new Material(litShader) { name = "Mat_WheelBlurTread" };
            Color treadCol = new Color(0.09f, 0.10f, 0.12f, 1f);
            _sharedWheelTreadMat.color = treadCol;
            if (_sharedWheelTreadMat.HasProperty("_BaseColor")) _sharedWheelTreadMat.SetColor("_BaseColor", treadCol);
            if (_sharedWheelTreadMat.HasProperty("_Smoothness")) _sharedWheelTreadMat.SetFloat("_Smoothness", 0.12f);

            _sharedDiscMesh = BuildUnitDiscMesh(18);
            _sharedTreadMesh = BuildUnitOpenCylinderXMesh(14);
        }

        private static Mesh BuildUnitDiscMesh(int segments)
        {
            Mesh mesh = new Mesh { name = "WheelBlurDisc_18" };
            Vector3[] verts = new Vector3[segments + 1];
            Vector3[] norms = new Vector3[segments + 1];
            Vector2[] uvs = new Vector2[segments + 1];
            int[] tris = new int[segments * 3];

            verts[0] = Vector3.zero;
            norms[0] = Vector3.forward;
            uvs[0] = new Vector2(0.5f, 0.5f);

            for (int i = 0; i < segments; i++)
            {
                float a = (i / (float)segments) * Mathf.PI * 2f;
                float ca = Mathf.Cos(a);
                float sa = Mathf.Sin(a);
                verts[i + 1] = new Vector3(ca, sa, 0f);
                norms[i + 1] = Vector3.forward;
                uvs[i + 1] = new Vector2(0.5f + ca * 0.5f, 0.5f + sa * 0.5f);

                int next = (i + 1) % segments + 1;
                // Winding horario em Unity (sistema mao esquerda) -> normal aponta para +Z (face exterior)
                tris[i * 3] = 0;
                tris[i * 3 + 1] = i + 1;
                tris[i * 3 + 2] = next;
            }
            mesh.vertices = verts;
            mesh.normals = norms;
            mesh.uv = uvs;
            mesh.triangles = tris;
            mesh.RecalculateBounds();
            return mesh;
        }

        private static Mesh BuildUnitOpenCylinderXMesh(int segments)
        {
            Mesh mesh = new Mesh { name = "WheelBlurTread_14" };
            int vCount = (segments + 1) * 2;
            Vector3[] verts = new Vector3[vCount];
            Vector3[] norms = new Vector3[vCount];
            Vector2[] uvs = new Vector2[vCount];
            int[] tris = new int[segments * 6];

            for (int i = 0; i <= segments; i++)
            {
                float u = i / (float)segments;
                float a = u * Mathf.PI * 2f;
                float cy = Mathf.Cos(a);
                float sz = Mathf.Sin(a);
                Vector3 n = new Vector3(0f, cy, sz);

                verts[i * 2] = new Vector3(-0.5f, cy, sz);
                norms[i * 2] = n;
                uvs[i * 2] = new Vector2(u, 0f);

                verts[i * 2 + 1] = new Vector3(0.5f, cy, sz);
                norms[i * 2 + 1] = n;
                uvs[i * 2 + 1] = new Vector2(u, 1f);
            }
            for (int i = 0; i < segments; i++)
            {
                int i0 = i * 2;
                int i1 = i0 + 1;
                int i2 = i0 + 2;
                int i3 = i0 + 3;
                int t = i * 6;
                // Winding horario em Unity (sistema mao esquerda) -> normais exteriores radiais
                tris[t] = i0;     tris[t + 1] = i2; tris[t + 2] = i1;
                tris[t + 3] = i2; tris[t + 4] = i3; tris[t + 5] = i1;
            }
            mesh.vertices = verts;
            mesh.normals = norms;
            mesh.uv = uvs;
            mesh.triangles = tris;
            mesh.RecalculateBounds();
            return mesh;
        }

        private void FixedUpdate()
        {
            if (!playerDriven) return;

            ReadInput(out float throttle, out float brake, out float steerRight, out bool handbrake);
            StepPhysics(throttle, brake, steerRight, handbrake, Time.fixedDeltaTime);
        }

        public void SetPlayerDriven(bool active)
        {
            playerDriven = active;
        }

        public void SetBodyVisual(Transform visual)
        {
            bodyVisual = visual;
        }

        public void ApplyCollisionResponse(Vector3 normal, float restitution)
        {
            Vector3 n = new Vector3(normal.x, 0f, normal.z);
            if (n.sqrMagnitude < 1e-4f) return;
            n.Normalize();
            float vn = Vector3.Dot(_velocity, n);
            if (vn >= 0f) return;
            Vector3 vNormal = n * vn;
            Vector3 vTang = _velocity - vNormal;
            _velocity = vTang * 0.78f - vNormal * Mathf.Clamp(restitution, 0f, 0.5f);
        }

        private static float ComputeWheelSteerAngleRad(float speedAbs)
        {
            return Mathf.Clamp(0.84f - speedAbs * 0.015f, 0.38f, 0.84f);
        }

        /// <summary>
        /// Avanca um passo de fisica do carro.
        /// steerRight: +1 virar a direita (+X Unity), -1 virar a esquerda (-X Unity).
        /// </summary>
        public void StepPhysics(float throttle, float brake, float steerRight, bool handbrake, float dt)
        {
            float safeDt = Mathf.Min(dt, 0.04f);
            if (safeDt <= 0.0001f) return;

            Vector3 fwd = transform.forward;
            fwd.y = 0f;
            fwd.Normalize();
            Vector3 right = transform.right;
            right.y = 0f;
            right.Normalize();

            float vLong = Vector3.Dot(_velocity, fwd);
            float vLatRight = Vector3.Dot(_velocity, right);
            float speed2D = new Vector2(_velocity.x, _velocity.z).magnitude;

            float thr = Mathf.Clamp01(throttle);
            float brk = Mathf.Clamp01(brake);
            float steerRaw = Mathf.Clamp(steerRight, -1f, 1f);

            // Direcao direta, leve e imediata
            float steerRate = Mathf.Abs(steerRaw) < 0.05f ? 18f : 22f;
            _steerSmoothed += (steerRaw - _steerSmoothed) * Mathf.Min(1f, steerRate * safeDt);
            float delta = _steerSmoothed * ComputeWheelSteerAngleRad(Mathf.Abs(vLong));

            bool reversing = (brk > 0.05f && thr < 0.05f && vLong < 0.6f && !handbrake);
            bool brakingNow = (brk > 0.05f && vLong >= 0.6f) || (thr > 0.05f && vLong <= -0.6f);

            // Caixa automatica de 5 mudancas: corte breve de embraiagem + golpe de engate na carrocaria!
            if (_shiftTimer > 0f)
            {
                float prevShift = _shiftTimer;
                _shiftTimer = Mathf.Max(0f, _shiftTimer - safeDt);
                if (prevShift > 0.06f && _shiftTimer <= 0.06f && thr > 0.15f && !_airborne)
                {
                    _shiftKickTimer = 0.24f;
                    _pitchVel -= 0.26f;
                    _heaveVel -= 0.045f;
                }
            }
            if (_shiftKickTimer > 0f) _shiftKickTimer = Mathf.Max(0f, _shiftKickTimer - safeDt);
            if (_downshiftBlipTimer > 0f) _downshiftBlipTimer = Mathf.Max(0f, _downshiftBlipTimer - safeDt);
            bool clutchCut = _shiftTimer > 0.06f && !reversing;

            // Detetar arranque muito rapido de parado (unico caso de derrapagem sem travao de mao!)
            if (thr > 0.85f && !handbrake && vLong >= -0.2f && vLong < 1.6f)
            {
                _launchSpinTimer = 0.62f;
            }
            else if (thr < 0.5f || handbrake || vLong > 9.5f)
            {
                _launchSpinTimer = Mathf.Max(0f, _launchSpinTimer - safeDt * 4.0f);
            }
            else if (_launchSpinTimer > 0f)
            {
                _launchSpinTimer = Mathf.Max(0f, _launchSpinTimer - safeDt);
            }
            bool hardLaunch = _launchSpinTimer > 0.02f && thr > 0.75f && vLong >= 0f && vLong < 9.5f && !handbrake;

            float aLong = 0f;
            if (reversing)
            {
                float revScale = Mathf.Clamp01(1f - (vLong * vLong) / 90f);
                aLong = -0.50f * acceleration * brk * revScale;
            }
            else if (thr > 0.05f && vLong > -0.6f)
            {
                if (clutchCut)
                {
                    aLong = -0.65f;
                }
                else
                {
                    float topScale = Mathf.Clamp01(1f - (vLong * vLong) / Mathf.Max(25f, maxSpeed * maxSpeed));
                    float gearTorque = GearTorques[Mathf.Clamp(_gear, 0, GearTorques.Length - 1)];
                    float kickBoost = _shiftKickTimer > 0f ? (1f + 0.22f * (_shiftKickTimer / 0.24f)) : 1f;
                    aLong = acceleration * thr * topScale * gearTorque * kickBoost;
                }
            }
            else if (brakingNow)
            {
                aLong = -(vLong >= 0f ? 1f : -1f) * Mathf.Max(brk, thr) * brakeDecel;
            }

            if (handbrake)
            {
                float hbDecel = Mathf.Min(Mathf.Abs(vLong) / Mathf.Max(safeDt, 0.01f), 7.6f);
                aLong -= Mathf.Sign(vLong) * hbDecel;
            }

            float drag = 0.00038f * speed2D * speed2D + (thr < 0.05f && !reversing ? 0.85f : 0.25f);
            float stepVLong = vLong + aLong * safeDt;
            float dragStep = Mathf.Min(Mathf.Abs(stepVLong), drag * safeDt);
            stepVLong -= Mathf.Sign(stepVLong) * dragStep;
            if (Mathf.Abs(stepVLong) < 0.06f && thr < 0.05f && !reversing) stepVLong = 0f;

            // Viragem agil e direta em todas as velocidades (sem derrapar em curvas normais!)
            float absLong = Mathf.Abs(stepVLong);
            float targetYawRate = 0f;
            if (absLong > 0.08f)
            {
                float dirSign = stepVLong >= 0f ? 1f : -1f;
                float lowScale = Mathf.Clamp01(absLong / 3.4f);
                float cityRate = Mathf.Clamp(2.45f - Mathf.Max(0f, absLong - 10f) * 0.042f, 1.55f, 2.45f);
                float hbBoost = (handbrake && absLong > 2.2f) ? 1.28f : 1.0f;
                targetYawRate = _steerSmoothed * cityRate * lowScale * dirSign * hbBoost;
            }
            float yawResp = (handbrake && absLong > 2.2f) ? 8.0f : 16.0f;
            _yawRateRad += (targetYawRate - _yawRateRad) * Mathf.Min(1f, safeDt * yawResp);
            if (absLong <= 0.08f) _yawRateRad = 0f;
            _yawRateRad = Mathf.Clamp(_yawRateRad, -3.5f, 3.5f);

            // Integrar rotacao do chassis
            transform.Rotate(0f, _yawRateRad * Mathf.Rad2Deg * safeDt, 0f, Space.World);
            Vector3 nFwd = transform.forward; nFwd.y = 0f; nFwd.Normalize();
            Vector3 nRight = transform.right; nRight.y = 0f; nRight.Normalize();

            // Aderencia total em curvas normais; drift APENAS com travao de mao!
            bool hbDrift = handbrake && speed2D > 2.2f;
            float newVLong = stepVLong;
            float newVLatRight;
            if (hbDrift)
            {
                Vector3 worldVel = fwd * stepVLong + right * vLatRight;
                newVLong = Vector3.Dot(worldVel, nFwd);
                newVLatRight = Vector3.Dot(worldVel, nRight) * Mathf.Exp(-1.75f * safeDt);
            }
            else
            {
                newVLatRight = vLatRight * Mathf.Exp(-24.0f * safeDt);
                if (Mathf.Abs(newVLatRight) < 0.05f) newVLatRight = 0f;
            }

            if (Mathf.Abs(newVLong) < 0.06f && thr < 0.05f && !reversing)
            {
                newVLong = 0f;
                newVLatRight = 0f;
            }

            _velocity = nFwd * newVLong + nRight * newVLatRight;
            Vector3 nextPos = transform.position + _velocity * safeDt;

            // Troca automatica de mudancas (1..5) + curva real de RPM + som do motor
            float gv = maxSpeed * GearFractions[_gear];
            if (_shiftTimer <= 0f && !reversing)
            {
                float vPos = Mathf.Max(0f, newVLong);
                if (_gear < 4 && vPos > gv * 0.91f && thr > 0.12f)
                {
                    _gear++;
                    _shiftTimer = 0.24f;
                    if (!_airborne) { _pitchVel += 0.30f; _heaveVel += 0.035f; }
                }
                else if (_gear > 0 && vPos < maxSpeed * GearFractions[_gear - 1] * 0.76f)
                {
                    _gear--;
                    _downshiftBlipTimer = 0.18f;
                    if (!_airborne) _pitchVel += 0.14f;
                }
            }
            float prevBandV = _gear == 0 ? 0f : maxSpeed * GearFractions[_gear - 1] * 0.56f;
            float curGv = Mathf.Max(prevBandV + 2.5f, maxSpeed * GearFractions[_gear]);
            float bandU = reversing
                ? Mathf.Clamp01(Mathf.Abs(newVLong) / 8.5f)
                : Mathf.Clamp((Mathf.Max(0f, newVLong) - prevBandV) / Mathf.Max(2.2f, curGv - prevBandV), 0f, 1.04f);
            float baseGearRpm = _gear == 0
                ? (0.14f + 0.86f * Mathf.Max(bandU, thr * 0.32f))
                : (0.34f + 0.66f * bandU);
            float targetRpm = Mathf.Clamp(baseGearRpm, 0.14f, 1.0f);
            if (hardLaunch && !_airborne) targetRpm = Mathf.Max(targetRpm, 0.90f);
            if (_downshiftBlipTimer > 0f) targetRpm = Mathf.Min(0.96f, targetRpm + 0.24f * (_downshiftBlipTimer / 0.18f));
            if (_shiftTimer > 0.06f) targetRpm = Mathf.Max(0.28f, targetRpm * 0.64f);
            float rpmRate = _shiftTimer > 0.06f ? 18f : (targetRpm > _rpm ? 10f : 12f);
            _rpm += (targetRpm - _rpm) * Mathf.Min(1f, rpmRate * safeDt);
            UpdateEngineAudio(thr, clutchCut);

            // Leitura do relevo nas 4 rodas por Raycast (rampas, altos & baixos, costela de vaca e saltos!)
            float halfTrack = 0.78f;
            float axleHalf = halfLength * 0.62f;
            float yFL = SampleGroundY(nextPos - nRight * halfTrack + nFwd * axleHalf, nextPos.y);
            float yFR = SampleGroundY(nextPos + nRight * halfTrack + nFwd * axleHalf, nextPos.y);
            float yRL = SampleGroundY(nextPos - nRight * halfTrack - nFwd * axleHalf, nextPos.y);
            float yRR = SampleGroundY(nextPos + nRight * halfTrack - nFwd * axleHalf, nextPos.y);
            float yCen = SampleGroundY(nextPos, nextPos.y);
            float[] wheelYs = { yFL, yFR, yRL, yRR };
            float groundY = Mathf.Max(yCen, (yFL + yFR + yRL + yRR) * 0.25f);

            float slopeVy = Mathf.Clamp((groundY - _prevGroundY) / Mathf.Max(safeDt, 0.008f), -14f, 14f);
            float curbBump = Mathf.Clamp((groundY - _prevGroundY) * 4.5f, -0.6f, 0.6f);
            _prevGroundY = groundY;

            float yFront = (yFL + yFR) * 0.5f;
            float yRear = (yRL + yRR) * 0.5f;
            float yLeft = (yFL + yRL) * 0.5f;
            float yRight = (yFR + yRR) * 0.5f;

            bool prevAir = _airborne;
            _verticalVel -= jumpGravity * safeDt;
            nextPos.y += _verticalVel * safeDt;
            if (nextPos.y <= groundY + 0.03f)
            {
                float impactVy = _verticalVel - slopeVy;
                if (prevAir && impactVy < -2.2f)
                {
                    _heaveVel += Mathf.Clamp(impactVy * 0.13f, -0.78f, 0f);
                    _pitchVel += Mathf.Clamp(-impactVy * 0.055f, 0f, 0.38f);
                    if (Mathf.Abs(_groundRollRad) > 0.16f || Mathf.Abs(_groundPitchRad) > 0.24f)
                    {
                        _yawRateRad = Mathf.Clamp(_yawRateRad - _groundRollRad * Mathf.Clamp(-impactVy * 0.28f, 0f, 2.2f), -3.5f, 3.5f);
                    }
                    if (impactVy < -6.5f)
                    {
                        _verticalVel = Mathf.Min(3.2f, -impactVy * 0.24f);
                        nextPos.y = groundY + 0.04f;
                        _airborne = true;
                        _airPitchVel = _airPitchVel * -0.35f + Mathf.Clamp(_groundPitchRad * -1.4f, -1.8f, 1.8f);
                        _airRollVel = _airRollVel * -0.35f + Mathf.Clamp(_groundRollRad * -1.4f, -1.8f, 1.8f);
                    }
                    else
                    {
                        nextPos.y = groundY;
                        _verticalVel = Mathf.Max(0f, slopeVy * 0.94f);
                        _airborne = false;
                        _airPitchVel = 0f;
                        _airRollVel = 0f;
                    }
                }
                else
                {
                    nextPos.y = groundY;
                    _verticalVel = Mathf.Max(0f, slopeVy * 0.96f);
                    _airborne = false;
                    _airPitchVel = 0f;
                    _airRollVel = 0f;
                }
            }
            else
            {
                _airborne = (nextPos.y - groundY) > 0.14f;
                if (!prevAir && _airborne)
                {
                    float slopePitchTakeoff = Mathf.Atan2(yFront - yRear, axleHalf * 2f);
                    float sideDiff = (yLeft - yRight) / (halfTrack * 2f);
                    _airPitchVel = Mathf.Clamp(-slopePitchTakeoff * 1.35f + (thr - brk) * -0.45f + _pitchVel * 0.65f, -2.2f, 2.2f);
                    _airRollVel = Mathf.Clamp(-sideDiff * 3.8f - _yawRateRad * 0.42f - steerRaw * Mathf.Clamp(speed2D * 0.032f, 0f, 0.72f), -2.4f, 2.4f);
                    _yawRateRad = Mathf.Clamp(_yawRateRad - sideDiff * 0.85f, -3.2f, 3.2f);
                }
            }
            transform.position = nextPos;

            if (_airborne)
            {
                _airPitchVel = (_airPitchVel + 0.62f * safeDt) * Mathf.Exp(-0.28f * safeDt);
                _airRollVel *= Mathf.Exp(-0.22f * safeDt);
                _groundPitchRad = Mathf.Clamp(_groundPitchRad + _airPitchVel * safeDt, -1.18f, 1.18f);
                _groundRollRad = Mathf.Clamp(_groundRollRad + _airRollVel * safeDt, -1.12f, 1.12f);
            }
            else
            {
                float rawSlopePitch = Mathf.Clamp(-Mathf.Atan2(yFront - yRear, axleHalf * 2f), -0.52f, 0.52f);
                float rawTerrainRoll = Mathf.Clamp(-Mathf.Atan2(yLeft - yRight, halfTrack * 2f), -0.36f, 0.36f);
                float settleRate = prevAir ? 8.5f : 18f;
                _groundPitchRad += (rawSlopePitch - _groundPitchRad) * Mathf.Min(1f, safeDt * settleRate);
                _groundRollRad += (rawTerrainRoll - _groundRollRad) * Mathf.Min(1f, safeDt * settleRate);
                if (Mathf.Abs(_groundPitchRad) < 0.0006f) _groundPitchRad = 0f;
                if (Mathf.Abs(_groundRollRad) < 0.0006f) _groundRollRad = 0f;
            }

            // Derrapagem APENAS no chao com travao de mao ou arranque muito rapido!
            float targetSkid = (!_airborne && (hbDrift || hardLaunch)) ? 1f : 0f;
            _skidIntensity += (targetSkid - _skidIntensity) * Mathf.Min(1f, (targetSkid > 0f ? 16f : 22f) * safeDt);

            // Suspensao longitudinal (aceleracao/travagem + aterragem) — ZERO inclinacao lateral em curvas planas!
            float realALong = (_airborne || (Mathf.Abs(newVLong) < 0.05f && Mathf.Abs(vLong) < 0.05f))
                ? 0f
                : Mathf.Clamp((newVLong - vLong) / Mathf.Max(safeDt, 0.008f), -20f, 16f);

            float maxPitchRad = maxAccelPitchDeg * Mathf.Deg2Rad;
            float shiftDip = (!_airborne && _shiftTimer > 0.06f && newVLong > 2.0f) ? 0.036f : 0f;
            float shiftSquat = (!_airborne && _shiftKickTimer > 0f && newVLong > 2.0f) ? (-0.022f * (_shiftKickTimer / 0.24f)) : 0f;
            float targetPitch = Mathf.Clamp((-realALong * 0.0058f) + shiftDip + shiftSquat + curbBump * 0.06f, -maxPitchRad, maxPitchRad);
            float targetHeave = Mathf.Clamp(-Mathf.Abs(realALong) * 0.0012f, -0.04f, 0.04f);

            float subDt = safeDt * 0.5f;
            for (int s = 0; s < 2; s++)
            {
                _pitchVel += ((targetPitch - _pitchRad) * pitchSpringK - _pitchVel * pitchDamperC) * subDt;
                _pitchRad = Mathf.Clamp(_pitchRad + _pitchVel * subDt, -0.11f, 0.11f);

                _heaveVel += ((targetHeave - _heave) * 96f - _heaveVel * 12.5f) * subDt;
                _heave = Mathf.Clamp(_heave + _heaveVel * subDt, -0.16f, 0.10f);
            }

            if (bodyVisual != null)
            {
                bodyVisual.localRotation = Quaternion.Euler(
                    (_groundPitchRad + _pitchRad) * Mathf.Rad2Deg,
                    0f,
                    _groundRollRad * Mathf.Rad2Deg
                );
                Vector3 lp = bodyVisual.localPosition;
                bodyVisual.localPosition = new Vector3(lp.x, _heave, lp.z);
            }

            if (driverSeatPivot != null)
            {
                driverSeatPivot.localRotation = Quaternion.Euler(_pitchRad * Mathf.Rad2Deg * 0.35f, 0f, 0f);
            }

            float axleArm = halfLength * 0.62f;
            for (int w = 0; w < 4; w++)
            {
                bool isFront = w < 2;
                bool locked = !_airborne && handbrake && !isFront;
                float wr = Mathf.Max(0.18f, _wheelRadii[w] > 0.1f ? _wheelRadii[w] : wheelRadius);
                float spinSpeed = locked ? 0f : ((hardLaunch && !_airborne && !isFront) ? (newVLong + 12f) : newVLong);
                float wheelKmh = Mathf.Abs(spinSpeed) * 3.6f;

                float compTarget = _airborne
                    ? -0.095f
                    : Mathf.Clamp(
                        (wheelYs[w] - groundY) * 0.45f
                        + (isFront ? _pitchRad : -_pitchRad) * axleArm
                        - _heave * 0.85f,
                        -0.12f, 0.14f
                    );
                _wheelComp[w] += (compTarget - _wheelComp[w]) * Mathf.Min(1f, safeDt * 22f);

                if (wheelSteerPivots != null && w < wheelSteerPivots.Length && wheelSteerPivots[w] != null)
                {
                    Transform pivot = wheelSteerPivots[w];
                    pivot.localRotation = Quaternion.Euler(0f, isFront ? delta * Mathf.Rad2Deg : 0f, 0f);
                    Vector3 wp = pivot.localPosition;
                    pivot.localPosition = new Vector3(wp.x, _wheelBaseY[w] + _wheelComp[w], wp.z);
                }

                // Troca automática LOD aos 10 km/h (< 10 km/h roda 3D fiel <-> >= 10 km/h disco motion-blur leve)
                bool hasBlur = _wheelBlurPivots[w] != null;
                bool useBlur = !locked && hasBlur && (_wheelUsingBlur[w] ? wheelKmh >= blurSwitchOffKmh : wheelKmh >= blurSwitchOnKmh);
                if (hasBlur && _wheelUsingBlur[w] != useBlur)
                {
                    _wheelUsingBlur[w] = useBlur;
                    if (wheelSpinMeshes != null && w < wheelSpinMeshes.Length && wheelSpinMeshes[w] != null)
                    {
                        wheelSpinMeshes[w].gameObject.SetActive(!useBlur);
                    }
                    _wheelBlurPivots[w].gameObject.SetActive(useBlur);
                }

                if (useBlur)
                {
                    float dir = spinSpeed >= 0f ? 1f : -1f;
                    float optRadSec = dir * Mathf.Clamp((Mathf.Abs(spinSpeed) / wr) * 0.55f, 7f, 19f);
                    _wheelBlurSpinDeg[w] = (_wheelBlurSpinDeg[w] + optRadSec * Mathf.Rad2Deg * safeDt) % 360f;
                    _wheelBlurPivots[w].localRotation = Quaternion.Euler(_wheelBlurSpinDeg[w], 0f, 0f);
                    _wheelSpinDeg[w] = (_wheelSpinDeg[w] + optRadSec * Mathf.Rad2Deg * safeDt) % 360f;
                }
                else if (!locked)
                {
                    _wheelSpinDeg[w] = (_wheelSpinDeg[w] + (spinSpeed / wr) * Mathf.Rad2Deg * safeDt) % 360f;
                    if (wheelSpinMeshes != null && w < wheelSpinMeshes.Length && wheelSpinMeshes[w] != null)
                    {
                        wheelSpinMeshes[w].localRotation = Quaternion.Euler(_wheelSpinDeg[w], 0f, 0f);
                    }
                }
            }
        }

        private void EnsureProceduralEngineAudio()
        {
            if (_sharedEngineClip == null)
            {
                const int sr = 22050;
                const int len = sr;
                float[] samples = new float[len];
                for (int i = 0; i < len; i++)
                {
                    float t = i / (float)sr;
                    float f = 56f;
                    // Onda rica com 1.a, 2.a e 3.a harmonica de motor 4 cilindros
                    float s = 0.55f * Mathf.Sin(2f * Mathf.PI * f * t)
                            + 0.30f * Mathf.Sin(2f * Mathf.PI * f * 2f * t)
                            + 0.15f * Mathf.Sin(2f * Mathf.PI * f * 3f * t);
                    samples[i] = Mathf.Clamp(s * 0.85f, -0.95f, 0.95f);
                }
                _sharedEngineClip = AudioClip.Create("ProceduralEngineLoop", len, 1, sr, false);
                _sharedEngineClip.SetData(samples, 0);
            }

            _engineAudio = GetComponent<AudioSource>();
            if (_engineAudio == null) _engineAudio = gameObject.AddComponent<AudioSource>();
            _engineAudio.clip = _sharedEngineClip;
            _engineAudio.loop = true;
            _engineAudio.spatialBlend = 0.65f;
            _engineAudio.volume = 0f;
            _engineAudio.pitch = 0.72f;
            if (playerDriven && !_engineAudio.isPlaying) _engineAudio.Play();
        }

        private void UpdateEngineAudio(float throttle, bool clutchCut)
        {
            if (_engineAudio == null) return;
            if (!playerDriven)
            {
                _engineAudio.volume = Mathf.Lerp(_engineAudio.volume, 0f, 0.2f);
                return;
            }
            if (!_engineAudio.isPlaying) _engineAudio.Play();
            float targetPitch = 0.62f + Mathf.Pow(Mathf.Clamp01(_rpm), 1.18f) * 2.15f;
            float load = clutchCut ? 0.25f : (0.35f + throttle * 0.65f);
            float targetVol = clutchCut ? (0.09f + _rpm * 0.08f) : (0.12f + _rpm * 0.16f * load);
            _engineAudio.pitch = Mathf.Lerp(_engineAudio.pitch, targetPitch, 0.24f);
            _engineAudio.volume = Mathf.Lerp(_engineAudio.volume, targetVol, 0.26f);
        }

        private float SampleGroundY(Vector3 worldXZ, float refY)
        {
            Vector3 origin = new Vector3(worldXZ.x, refY + 4.0f, worldXZ.z);
            if (Physics.Raycast(origin, Vector3.down, out RaycastHit hit, 12.0f, groundMask, QueryTriggerInteraction.Ignore))
            {
                if (!hit.transform.IsChildOf(transform)) return hit.point.y;
            }
            return 0f;
        }

        private static void ReadInput(out float throttle, out float brake, out float steerRight, out bool handbrake)
        {
            throttle = 0f;
            brake = 0f;
            steerRight = 0f;
            handbrake = false;

#if ENABLE_INPUT_SYSTEM
            Keyboard kb = Keyboard.current;
            if (kb != null)
            {
                if (kb.wKey.isPressed || kb.upArrowKey.isPressed) throttle = 1f;
                if (kb.sKey.isPressed || kb.downArrowKey.isPressed) brake = 1f;
                if (kb.dKey.isPressed || kb.rightArrowKey.isPressed) steerRight += 1f;
                if (kb.aKey.isPressed || kb.leftArrowKey.isPressed) steerRight -= 1f;
                handbrake = kb.spaceKey.isPressed;
                return;
            }
#endif
            float v = Input.GetAxisRaw("Vertical");
            float h = Input.GetAxisRaw("Horizontal");
            throttle = v > 0f ? v : 0f;
            brake = v < 0f ? -v : 0f;
            steerRight = h;
            handbrake = Input.GetKey(KeyCode.Space);
        }
    }
}
