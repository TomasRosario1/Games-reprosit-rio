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

        [Header("Estado de Controlo")]
        [SerializeField] private bool playerDriven = true;

        [Header("Relevo, Rampas & Saltos")]
        [SerializeField] private LayerMask groundMask = ~0;
        [SerializeField] private float jumpGravity = 18.5f;

        private Vector3 _velocity;
        private float _yawRateRad;
        private float _steerSmoothed;
        private float _launchSpinTimer;
        private float _skidIntensity;
        private float _verticalVel;
        private bool _airborne;
        private float _groundPitchRad;
        private float _groundRollRad;
        private float _pitchRad;
        private float _pitchVel;
        private float _heave;
        private float _heaveVel;
        private float _prevGroundY;
        private float[] _wheelBaseY;
        private float[] _wheelSpinDeg = new float[4];
        private float[] _wheelComp = new float[4];

        public float SpeedMetersPerSec => Vector3.Dot(_velocity, transform.forward);
        public float SpeedKmh => Mathf.Abs(SpeedMetersPerSec) * 3.6f;
        public float CurrentRollRad => _groundRollRad;
        public float CurrentPitchRad => _groundPitchRad + _pitchRad;
        public float SkidIntensity => _skidIntensity;
        public bool IsDriftingOrSpinning => _skidIntensity > 0.15f;
        public bool IsAirborne => _airborne;

        private void Awake()
        {
            _prevGroundY = transform.position.y;
            AutoSetupWheelRigs();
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
                wheelRadius = Mathf.Clamp(Mathf.Max(qb.size.y, qb.size.z) * 0.5f, 0.24f, 0.44f);
            }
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
                float topScale = Mathf.Clamp01(1f - (vLong * vLong) / Mathf.Max(25f, maxSpeed * maxSpeed));
                aLong = acceleration * thr * topScale * 1.18f;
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

            _verticalVel -= jumpGravity * safeDt;
            nextPos.y += _verticalVel * safeDt;
            if (nextPos.y <= groundY + 0.03f)
            {
                float impactVy = _verticalVel - slopeVy;
                if (_airborne && impactVy < -2.0f)
                {
                    _heaveVel += Mathf.Clamp(impactVy * 0.11f, -0.65f, 0f);
                    _pitchVel += Mathf.Clamp(-impactVy * 0.045f, 0f, 0.32f);
                }
                nextPos.y = groundY;
                _verticalVel = Mathf.Max(0f, slopeVy * 0.94f);
                _airborne = false;
            }
            else
            {
                _airborne = (nextPos.y - groundY) > 0.12f;
            }
            transform.position = nextPos;

            float yFront = (yFL + yFR) * 0.5f;
            float yRear = (yRL + yRR) * 0.5f;
            float yLeft = (yFL + yRL) * 0.5f;
            float yRight = (yFR + yRR) * 0.5f;
            float rawSlopePitch = _airborne
                ? Mathf.Clamp(_groundPitchRad * 0.96f + Mathf.Clamp(-_verticalVel * 0.025f, -0.22f, 0.22f) * 0.08f, -0.46f, 0.46f)
                : Mathf.Clamp(-Mathf.Atan2(yFront - yRear, axleHalf * 2f), -0.48f, 0.48f);
            // Em Unity (+Z roll inclina para esquerda -X, -Z inclina para direita +X):
            // quando lado esquerdo e mais alto (yLeft > yRight), direita desce -> roll negativo! Em plano = 0!
            float rawTerrainRoll = _airborne
                ? _groundRollRad * 0.96f
                : Mathf.Clamp(-Mathf.Atan2(yLeft - yRight, halfTrack * 2f), -0.32f, 0.32f);
            _groundPitchRad += (rawSlopePitch - _groundPitchRad) * Mathf.Min(1f, safeDt * (_airborne ? 4.5f : 18f));
            _groundRollRad += (rawTerrainRoll - _groundRollRad) * Mathf.Min(1f, safeDt * (_airborne ? 4.5f : 18f));
            if (Mathf.Abs(_groundPitchRad) < 0.0006f) _groundPitchRad = 0f;
            if (Mathf.Abs(_groundRollRad) < 0.0006f) _groundRollRad = 0f;

            // Derrapagem APENAS no chao com travao de mao ou arranque muito rapido!
            float targetSkid = (!_airborne && (hbDrift || hardLaunch)) ? 1f : 0f;
            _skidIntensity += (targetSkid - _skidIntensity) * Mathf.Min(1f, (targetSkid > 0f ? 16f : 22f) * safeDt);

            // Suspensao longitudinal (aceleracao/travagem + aterragem) — ZERO inclinacao lateral em curvas planas!
            float realALong = (_airborne || (Mathf.Abs(newVLong) < 0.05f && Mathf.Abs(vLong) < 0.05f))
                ? 0f
                : Mathf.Clamp((newVLong - vLong) / Mathf.Max(safeDt, 0.008f), -20f, 16f);

            float maxPitchRad = maxAccelPitchDeg * Mathf.Deg2Rad;
            float targetPitch = Mathf.Clamp((-realALong * 0.0056f) + curbBump * 0.06f, -maxPitchRad, maxPitchRad);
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

            float wr = Mathf.Max(0.18f, wheelRadius);
            float axleArm = halfLength * 0.62f;
            for (int w = 0; w < 4; w++)
            {
                bool isFront = w < 2;
                bool locked = !_airborne && handbrake && !isFront;
                if (!locked)
                {
                    float spinSpeed = (hardLaunch && !_airborne && !isFront) ? (newVLong + 12f) : newVLong;
                    _wheelSpinDeg[w] = (_wheelSpinDeg[w] + (spinSpeed / wr) * Mathf.Rad2Deg * safeDt) % 360f;
                }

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

                if (wheelSpinMeshes != null && w < wheelSpinMeshes.Length && wheelSpinMeshes[w] != null)
                {
                    wheelSpinMeshes[w].localRotation = Quaternion.Euler(_wheelSpinDeg[w], 0f, 0f);
                }
            }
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
