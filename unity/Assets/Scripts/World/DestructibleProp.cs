using System.Collections.Generic;
using UnityEngine;
using AlbumExperimental.Vehicles;

namespace AlbumExperimental.World
{
    /// <summary>
    /// Objetos leves derrubaveis (cones, pilaretes, caixotes) na Edicao Unity:
    /// Espelha web/shared/destructible_props.js — ao ser tocado por um carro (ArcadeCarPhysics)
    /// ou jogador, ativa fisica 3D real (Rigidbody), voa/roda no sentido do embate e assenta no chao.
    /// </summary>
    public class KnockableProp : MonoBehaviour
    {
        [SerializeField] private float hitRadius = 0.36f;
        [SerializeField] private float propMass = 1.2f;
        [SerializeField] private float launchMultiplier = 1.25f;

        private Rigidbody _rb;
        private float _cooldown;
        private bool _knocked;
        private float _knockedAge;
        private float _outOfViewTime;
        private Vector3 _origPos;
        private Quaternion _origRot;

        public void Configure(float radius, float mass)
        {
            hitRadius = radius;
            propMass = Mathf.Max(0.25f, mass);
        }

        private void Awake()
        {
            _origPos = transform.position;
            _origRot = transform.rotation;
            _rb = GetComponent<Rigidbody>();
            if (_rb == null) _rb = gameObject.AddComponent<Rigidbody>();
            _rb.mass = propMass;
            _rb.linearDamping = 0.55f;
            _rb.angularDamping = 0.65f;
            _rb.isKinematic = true;
        }

        private void FixedUpdate()
        {
            float dt = Time.fixedDeltaTime;
            if (_knocked)
            {
                _knockedAge += dt;
                Camera cam = Camera.main;
                if (cam != null && _knockedAge > 4.0f
                    && IsOutOfView(cam, transform.position, 9.5f)
                    && IsOutOfView(cam, _origPos, 9.5f))
                {
                    _outOfViewTime += dt;
                    if (_outOfViewTime >= 1.5f)
                    {
                        _rb.linearVelocity = Vector3.zero;
                        _rb.angularVelocity = Vector3.zero;
                        _rb.isKinematic = true;
                        transform.SetPositionAndRotation(_origPos, _origRot);
                        _knocked = false;
                        _knockedAge = 0f;
                        _outOfViewTime = 0f;
                        return;
                    }
                }
                else
                {
                    _outOfViewTime = 0f;
                }
            }
            if (_cooldown > 0f)
            {
                _cooldown -= dt;
                return;
            }

            ArcadeCarPhysics[] cars = FindObjectsByType<ArcadeCarPhysics>(FindObjectsSortMode.None);
            for (int i = 0; i < cars.Length; i++)
            {
                ArcadeCarPhysics car = cars[i];
                if (car == null) continue;
                float speed = Mathf.Abs(car.SpeedMetersPerSec);
                if (speed < 0.5f) continue;

                Vector3 delta = transform.position - car.transform.position;
                delta.y = 0f;
                if (delta.sqrMagnitude > 10.5f) continue;

                Vector3 local = car.transform.InverseTransformPoint(transform.position);
                if (Mathf.Abs(local.x) <= 0.96f + hitRadius && Mathf.Abs(local.z) <= 2.15f + hitRadius)
                {
                    Vector3 dir = (car.transform.forward * Mathf.Sign(car.SpeedMetersPerSec) * 0.72f + delta.normalized * 0.55f).normalized;
                    ApplyKnock(dir, speed);
                    break;
                }
            }
        }

        public void ApplyKnock(Vector3 dirXZ, float impactSpeed)
        {
            if (_rb == null) return;
            _cooldown = 0.25f;
            _knocked = true;
            _knockedAge = 0f;
            _outOfViewTime = 0f;
            _rb.isKinematic = false;
            Vector3 vel = dirXZ * Mathf.Clamp(impactSpeed * launchMultiplier + 1.8f, 2.4f, 22f);
            vel.y = Mathf.Clamp(2.2f + impactSpeed * 0.28f, 2.0f, 8.0f);
            _rb.linearVelocity = vel;
            Vector3 spinAxis = Vector3.Cross(Vector3.up, dirXZ);
            _rb.angularVelocity = spinAxis * Mathf.Clamp(3.8f + impactSpeed * 0.65f, 3.8f, 15f);
        }

        internal static bool IsOutOfView(Camera cam, Vector3 pos, float minDist)
        {
            if (Vector3.Distance(cam.transform.position, pos) < minDist) return false;
            Vector3 vp = cam.WorldToViewportPoint(pos);
            return vp.z < 0f || vp.x < -0.15f || vp.x > 1.15f || vp.y < -0.15f || vp.y > 1.15f;
        }
    }

    /// <summary>
    /// Postes de iluminacao e semaforos destrutiveis PROGRESSIVAMENTE e POR PARTES na Edicao Unity:
    ///   Estagio 0: Intacto (luz estavel)
    ///   Estagio 1: Empena/dobra na base + vibracao metalica + lampada a piscar
    ///   Estagio 2: Cabeca/lanterna parte-se e cai como peca fisica 3D independente + luz apaga
    ///   Estagio 3: Colapso total por partes — coto permanece no chao; fuste inferior e fuste superior
    ///              destacam-se em duas pecas independentes com Rigidbody!
    /// </summary>
    public class ProgressiveDestructiblePole : MonoBehaviour
    {
        [SerializeField] private float hitRadius = 0.34f;
        [SerializeField] private Transform bendPivot;
        [SerializeField] private Transform upperPivot;
        [SerializeField] private Transform lowerShaft;
        [SerializeField] private Transform upperShaft;
        [SerializeField] private Transform headGroup;
        [SerializeField] private GameObject tornCollar;
        [SerializeField] private Light[] poleLights;
        [SerializeField] private GameObject[] glareObjects;

        private float _hp = 100f;
        private int _stage;
        private bool _headDetached;
        private bool _collapsed;
        private float _cooldown;
        private Vector3 _bendAxis = Vector3.right;
        private float _bendAngleDeg;
        private float _targetBendDeg;
        private float _upperAngleDeg;
        private float _targetUpperDeg;
        private float _wobbleAmpDeg;
        private float _wobblePhase;
        private float _flickerSeed;
        private float _damagedAge;
        private float _outOfViewTime;
        private Transform _lowParent, _upParent, _headParent;
        private Vector3 _lowPos, _upPos, _headPos;
        private Quaternion _lowRot, _upRot, _headRot;

        public int DamageStage => _stage;
        public bool IsCollapsed => _collapsed;

        private void Awake()
        {
            _flickerSeed = Random.Range(0f, 100f);
            SnapshotOriginalParts();
        }

        private void SnapshotOriginalParts()
        {
            if (lowerShaft != null) { _lowParent = lowerShaft.parent; _lowPos = lowerShaft.localPosition; _lowRot = lowerShaft.localRotation; }
            if (upperShaft != null) { _upParent = upperShaft.parent; _upPos = upperShaft.localPosition; _upRot = upperShaft.localRotation; }
            if (headGroup != null) { _headParent = headGroup.parent; _headPos = headGroup.localPosition; _headRot = headGroup.localRotation; }
        }

        public void ConfigureParts(
            Transform bend, Transform upper, Transform lowPart, Transform upPart, Transform head,
            GameObject collar, Light[] lights, GameObject[] glares)
        {
            bendPivot = bend;
            upperPivot = upper;
            lowerShaft = lowPart;
            upperShaft = upPart;
            headGroup = head;
            tornCollar = collar;
            poleLights = lights;
            glareObjects = glares;
            SnapshotOriginalParts();
        }

        private void FixedUpdate()
        {
            float dt = Time.fixedDeltaTime;
            if (_cooldown > 0f) _cooldown -= dt;

            if (!_collapsed && _cooldown <= 0f)
            {
                ArcadeCarPhysics[] cars = FindObjectsByType<ArcadeCarPhysics>(FindObjectsSortMode.None);
                for (int i = 0; i < cars.Length; i++)
                {
                    ArcadeCarPhysics car = cars[i];
                    if (car == null) continue;
                    float speed = Mathf.Abs(car.SpeedMetersPerSec);
                    if (speed < 0.6f) continue;

                    Vector3 delta = transform.position - car.transform.position;
                    delta.y = 0f;
                    if (delta.sqrMagnitude > 11.5f) continue;

                    Vector3 local = car.transform.InverseTransformPoint(transform.position);
                    if (Mathf.Abs(local.x) <= 0.96f + hitRadius && Mathf.Abs(local.z) <= 2.15f + hitRadius)
                    {
                        Vector3 dir = (car.transform.forward * Mathf.Sign(car.SpeedMetersPerSec) * 0.72f + delta.normalized * 0.55f).normalized;
                        ApplyImpact(dir, speed);
                        break;
                    }
                }
            }

            if (!_collapsed && _stage > 0 && bendPivot != null)
            {
                _bendAngleDeg = Mathf.Lerp(_bendAngleDeg, _targetBendDeg, Mathf.Min(1f, dt * 12f));
                _upperAngleDeg = Mathf.Lerp(_upperAngleDeg, _targetUpperDeg, Mathf.Min(1f, dt * 10f));
                _wobblePhase += dt * 24f;
                _wobbleAmpDeg *= Mathf.Exp(-3.4f * dt);
                float wobble = Mathf.Sin(_wobblePhase) * _wobbleAmpDeg;

                bendPivot.rotation = Quaternion.AngleAxis(_bendAngleDeg + wobble, _bendAxis) * transform.rotation;
                if (upperPivot != null)
                {
                    upperPivot.localRotation = Quaternion.AngleAxis(_upperAngleDeg + wobble * 0.65f, transform.InverseTransformDirection(_bendAxis));
                }

                if (_stage == 1 && !_headDetached)
                {
                    float f = Mathf.Sin(Time.time * 23f + _flickerSeed) * Mathf.Sin(Time.time * 7.3f + _flickerSeed * 1.7f);
                    SetLightsActive(f > -0.18f);
                }
            }

            // Quando o jogador nao esta a olhar para o poste derrubado (nem para as suas pecas caidas),
            // as pecas desaparecem e o poste volta intacto ao mesmo sitio!
            if (_stage > 0 || _collapsed)
            {
                _damagedAge += dt;
                Camera cam = Camera.main;
                if (cam != null && _damagedAge > 4.0f
                    && KnockableProp.IsOutOfView(cam, transform.position + Vector3.up * 1.5f, 9.5f)
                    && (lowerShaft == null || KnockableProp.IsOutOfView(cam, lowerShaft.position, 8.5f))
                    && (upperShaft == null || KnockableProp.IsOutOfView(cam, upperShaft.position, 8.5f))
                    && (headGroup == null || KnockableProp.IsOutOfView(cam, headGroup.position, 8.5f)))
                {
                    _outOfViewTime += dt;
                    if (_outOfViewTime >= 1.5f) ResetPoleIntact();
                }
                else
                {
                    _outOfViewTime = 0f;
                }
            }
        }

        private void ResetPoleIntact()
        {
            ReattachPiece(lowerShaft, _lowParent, _lowPos, _lowRot);
            ReattachPiece(upperShaft, _upParent, _upPos, _upRot);
            ReattachPiece(headGroup, _headParent, _headPos, _headRot);
            if (bendPivot != null) bendPivot.localRotation = Quaternion.identity;
            if (upperPivot != null) upperPivot.localRotation = Quaternion.identity;
            if (tornCollar != null) tornCollar.SetActive(false);
            SetLightsActive(true);
            _hp = 100f;
            _stage = 0;
            _headDetached = false;
            _collapsed = false;
            _bendAngleDeg = 0f;
            _targetBendDeg = 0f;
            _upperAngleDeg = 0f;
            _targetUpperDeg = 0f;
            _wobbleAmpDeg = 0f;
            _damagedAge = 0f;
            _outOfViewTime = 0f;
        }

        private static void ReattachPiece(Transform piece, Transform origParent, Vector3 origPos, Quaternion origRot)
        {
            if (piece == null || origParent == null) return;
            Rigidbody rb = piece.GetComponent<Rigidbody>();
            if (rb != null) Destroy(rb);
            piece.SetParent(origParent, false);
            piece.localPosition = origPos;
            piece.localRotation = origRot;
        }

        public void ApplyImpact(Vector3 dirXZ, float impactSpeed)
        {
            if (_collapsed || _cooldown > 0f) return;
            _cooldown = 0.42f;
            float kmh = impactSpeed * 3.6f;
            _bendAxis = Vector3.Cross(Vector3.up, dirXZ).normalized;

            float dmg = kmh >= 42f ? 105f : (kmh >= 25f ? 60f : (kmh >= 12f ? 42f : 26f));
            _hp = Mathf.Max(0f, _hp - dmg);

            if (_hp <= 15f)
            {
                CollapseAllParts(dirXZ, impactSpeed);
            }
            else if (_hp <= 52f)
            {
                _stage = Mathf.Max(_stage, 2);
                _targetBendDeg = Mathf.Clamp(36f + (52f - _hp) * 0.45f, 36f, 50f);
                _targetUpperDeg = 16f;
                _wobbleAmpDeg = 9f;
                _wobblePhase = 0f;
                if (tornCollar != null) tornCollar.SetActive(true);
                DetachHead(dirXZ, impactSpeed);
            }
            else
            {
                _stage = Mathf.Max(_stage, 1);
                _targetBendDeg = Mathf.Clamp(15f + kmh * 0.35f, 15f, 26f);
                _targetUpperDeg = 8f;
                _wobbleAmpDeg = 8f;
                _wobblePhase = 0f;
            }
        }

        private void SetLightsActive(bool active)
        {
            if (poleLights != null)
            {
                foreach (Light l in poleLights)
                    if (l != null) l.enabled = active;
            }
            if (glareObjects != null)
            {
                foreach (GameObject g in glareObjects)
                    if (g != null) g.SetActive(active);
            }
        }

        private void DetachHead(Vector3 dirXZ, float speed)
        {
            if (_headDetached || headGroup == null) return;
            _headDetached = true;
            SetLightsActive(false);
            DetachPiece(headGroup, dirXZ * Mathf.Clamp(speed * 0.72f, 3.5f, 16f) + Vector3.up * 2.8f, 8f, 6f);
        }

        private void CollapseAllParts(Vector3 dirXZ, float speed)
        {
            if (_collapsed) return;
            _collapsed = true;
            _stage = 3;
            if (tornCollar != null) tornCollar.SetActive(true);

            DetachHead(dirXZ, speed);
            if (upperShaft != null)
            {
                DetachPiece(upperShaft, dirXZ * Mathf.Clamp(speed * 0.78f, 4.2f, 18f) + Vector3.up * 3.0f, 18f, 5.5f);
            }
            if (lowerShaft != null)
            {
                DetachPiece(lowerShaft, dirXZ * Mathf.Clamp(speed * 0.52f, 2.8f, 12f) + Vector3.up * 2.0f, 24f, 4.0f);
            }
        }

        private static void DetachPiece(Transform piece, Vector3 velocity, float mass, float spinSpeed)
        {
            piece.SetParent(null, true);
            if (piece.GetComponent<Collider>() == null && piece.GetComponentInChildren<Collider>() == null)
            {
                piece.gameObject.AddComponent<BoxCollider>();
            }
            Rigidbody rb = piece.GetComponent<Rigidbody>();
            if (rb == null) rb = piece.gameObject.AddComponent<Rigidbody>();
            rb.mass = mass;
            rb.linearDamping = 0.4f;
            rb.angularDamping = 0.55f;
            rb.linearVelocity = velocity;
            rb.angularVelocity = Random.onUnitSphere * spinSpeed;
        }

        /// <summary>
        /// Construtor modular partilhado (Pista de Testes & Pink Street): cria poste em 3 partes
        /// reais (Coto fixo + Fuste Inferior + Fuste Superior + Lanterna destacavel).
        /// </summary>
        public static ProgressiveDestructiblePole CreateModularLampPost(
            Transform parent, string objName, Vector3 pos, float totalHeight, Material poleMat, Material bulbMat,
            bool withPointLight, bool withGlare)
        {
            GameObject root = new GameObject(objName);
            root.transform.SetParent(parent, false);
            root.transform.position = pos;

            // 1. Coto fixo da base + colar rasgado oculto ate partir
            GameObject stump = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            stump.name = "Coto_Base";
            stump.transform.SetParent(root.transform, false);
            stump.transform.localPosition = new Vector3(0f, 0.17f, 0f);
            stump.transform.localScale = new Vector3(0.32f, 0.17f, 0.32f);
            stump.GetComponent<MeshRenderer>().sharedMaterial = poleMat;

            GameObject collar = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            collar.name = "Coto_Rasgado";
            collar.transform.SetParent(root.transform, false);
            collar.transform.localPosition = new Vector3(0f, 0.35f, 0f);
            collar.transform.localScale = new Vector3(0.24f, 0.10f, 0.24f);
            collar.GetComponent<MeshRenderer>().sharedMaterial = poleMat;
            collar.SetActive(false);

            // Pivots hierarquicos de empeno
            GameObject bendGo = new GameObject("BendPivot");
            bendGo.transform.SetParent(root.transform, false);
            bendGo.transform.localPosition = new Vector3(0f, 0.28f, 0f);

            float lowH = (totalHeight - 0.3f) * 0.48f;
            GameObject lowPart = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            lowPart.name = "Fuste_Inferior";
            lowPart.transform.SetParent(bendGo.transform, false);
            lowPart.transform.localPosition = new Vector3(0f, lowH * 0.5f, 0f);
            lowPart.transform.localScale = new Vector3(0.24f, lowH * 0.5f, 0.24f);
            lowPart.GetComponent<MeshRenderer>().sharedMaterial = poleMat;

            GameObject upPivotGo = new GameObject("UpperPivot");
            upPivotGo.transform.SetParent(bendGo.transform, false);
            upPivotGo.transform.localPosition = new Vector3(0f, lowH, 0f);

            float upH = (totalHeight - 0.3f) * 0.52f;
            GameObject upPart = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            upPart.name = "Fuste_Superior";
            upPart.transform.SetParent(upPivotGo.transform, false);
            upPart.transform.localPosition = new Vector3(0f, upH * 0.5f, 0f);
            upPart.transform.localScale = new Vector3(0.19f, upH * 0.5f, 0.19f);
            upPart.GetComponent<MeshRenderer>().sharedMaterial = poleMat;

            // Cabeca / Lanterna destacavel
            GameObject headGo = new GameObject("Lanterna_Cabeca");
            headGo.transform.SetParent(upPivotGo.transform, false);
            headGo.transform.localPosition = new Vector3(0f, upH, 0f);

            GameObject hood = GameObject.CreatePrimitive(PrimitiveType.Cube);
            hood.name = "Carcaca_Lanterna";
            hood.transform.SetParent(headGo.transform, false);
            hood.transform.localPosition = new Vector3(0f, 0.06f, 0f);
            hood.transform.localScale = new Vector3(0.56f, 0.12f, 0.34f);
            hood.GetComponent<MeshRenderer>().sharedMaterial = poleMat;

            GameObject bulb = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            bulb.name = "Lampada_Sodio";
            bulb.transform.SetParent(headGo.transform, false);
            bulb.transform.localPosition = new Vector3(0f, -0.06f, 0f);
            bulb.transform.localScale = new Vector3(0.32f, 0.24f, 0.32f);
            bulb.GetComponent<MeshRenderer>().sharedMaterial = bulbMat;

            var lightsList = new List<Light>();
            var glaresList = new List<GameObject>();
            if (withGlare)
            {
                GameObject glareGo = new GameObject("LuminariaGlare");
                glareGo.transform.SetParent(headGo.transform, false);
                glareGo.transform.localPosition = new Vector3(0f, -0.06f, 0f);
                glareGo.AddComponent<AlbumExperimental.Lighting.StreetLampGlare>();
                glaresList.Add(glareGo);
            }
            if (withPointLight)
            {
                Light pl = headGo.AddComponent<Light>();
                pl.type = LightType.Point;
                pl.color = new Color(1.0f, 0.71f, 0.40f);
                pl.intensity = 18f;
                pl.range = 34f;
                lightsList.Add(pl);
            }

            ProgressiveDestructiblePole poleComp = root.AddComponent<ProgressiveDestructiblePole>();
            poleComp.ConfigureParts(
                bendGo.transform, upPivotGo.transform, lowPart.transform, upPart.transform, headGo.transform,
                collar, lightsList.ToArray(), glaresList.ToArray()
            );
            return poleComp;
        }
    }
}
