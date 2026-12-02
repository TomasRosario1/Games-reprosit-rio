using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace AlbumExperimental.Vehicles
{
    /// <summary>
    /// Fisica automovel arcade-realista da Edicao Unity — espelha 1-a-1 `web/shared/car_physics_fx.js`.
    /// - Direcao agil e progressiva sem bloqueio em linha reta (Pacejka + guia Ackermann no limite de aderencia).
    /// - Suspensao real mola-amortecedor 2.a ordem ligada a aceleracao/travagem (squat/dive) e forca centrifuga
    ///   PARA FORA da curva (nunca inclina para dentro da curva nem segue inclinacao do personagem).
    /// </summary>
    [DisallowMultipleComponent]
    public class ArcadeCarPhysics : MonoBehaviour
    {
        private const float Gravity = 9.81f;

        [Header("Dimensoes e Desempenho")]
        [SerializeField] private float maxSpeed = 29f;
        [SerializeField] private float acceleration = 12.2f;
        [SerializeField] private float brakeDecel = 18.5f;
        [SerializeField] private float grip = 1.12f;
        [SerializeField] private float halfLength = 2.10f;
        [SerializeField] private float halfWidth = 0.90f;
        [SerializeField] private float wheelRadius = 0.33f;

        [Header("Suspensao da Carrocaria (2.a Ordem)")]
        [SerializeField] private Transform bodyVisual;
        [SerializeField] private Transform driverSeatPivot;
        [SerializeField] private float maxCentrifugalRollDeg = 5.4f;
        [SerializeField] private float maxAccelPitchDeg = 5.4f;
        [SerializeField] private float rollSpringK = 82f;
        [SerializeField] private float rollDamperC = 13.0f;
        [SerializeField] private float pitchSpringK = 92f;
        [SerializeField] private float pitchDamperC = 13.5f;

        [Header("Rodas 3D (FL, FR, RL, RR)")]
        [SerializeField] private Transform[] wheelSteerPivots = new Transform[4];
        [SerializeField] private Transform[] wheelSpinMeshes = new Transform[4];

        [Header("Estado de Controlo")]
        [SerializeField] private bool playerDriven = true;

        private Vector3 _velocity;
        private float _yawRateRad;
        private float _steerSmoothed;
        private float _rollRad;
        private float _rollVel;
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
        public float CurrentRollRad => _rollRad;
        public float CurrentPitchRad => _pitchRad;

        private void Awake()
        {
            _prevGroundY = transform.position.y;
            _wheelBaseY = new float[4];
            for (int i = 0; i < 4; i++)
            {
                if (wheelSteerPivots != null && i < wheelSteerPivots.Length && wheelSteerPivots[i] != null)
                {
                    _wheelBaseY[i] = wheelSteerPivots[i].localPosition.y;
                }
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

        private static float GripCurve(float x)
        {
            return Mathf.Sin(1.5f * Mathf.Atan(1.8f * x));
        }

        private float ComputeMaxSteerAngleRad(float speedAbs)
        {
            float wb = Mathf.Max(2.1f, halfLength * 1.28f);
            float spd2 = speedAbs * speedAbs;
            return Mathf.Clamp(Mathf.Atan(wb / (2.25f + spd2 / (1.35f * Gravity * grip))), 0.14f, 0.78f);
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

            // Direcao agil e progressiva (sem sensacao presa)
            float steerNonLin = steerRaw * (0.72f + 0.28f * Mathf.Abs(steerRaw));
            float fastFactor = Mathf.Clamp01((speed2D - 6f) / 24f);
            float steerRate = Mathf.Abs(steerRaw) < 0.05f ? (15f - 3f * fastFactor) : (19f - 6f * fastFactor);
            _steerSmoothed += (steerNonLin - _steerSmoothed) * Mathf.Min(1f, steerRate * safeDt);

            float slide = Mathf.Clamp01((Mathf.Abs(vLatRight) / Mathf.Max(speed2D, 3.0f) - 0.08f) * 3.0f);
            float delta = _steerSmoothed * ComputeMaxSteerAngleRad(Mathf.Abs(vLong));

            // Auto-estabilizacao suave apenas quando o jogador solta o volante numa derrapagem
            if (vLong > 5.0f && !handbrake && Mathf.Abs(_steerSmoothed) < 0.22f && slide > 0.18f)
            {
                float beta = Mathf.Atan2(vLatRight, vLong);
                delta = Mathf.Clamp(delta + Mathf.Clamp(beta * 0.24f * slide, -0.14f, 0.14f), -0.78f, 0.78f);
            }

            bool reversing = (brk > 0.05f && thr < 0.05f && vLong < 0.6f && !handbrake);
            bool brakingNow = (brk > 0.05f && vLong >= 0.6f) || (thr > 0.05f && vLong <= -0.6f);

            float aLong = 0f;
            if (reversing)
            {
                float revScale = Mathf.Clamp01(1f - (vLong * vLong) / 85f);
                aLong = -0.46f * acceleration * brk * revScale;
            }
            else if (thr > 0.05f && vLong > -0.6f)
            {
                float topScale = Mathf.Clamp01(1f - (vLong * vLong) / Mathf.Max(25f, maxSpeed * maxSpeed));
                aLong = acceleration * thr * topScale * (1f - 0.18f * Mathf.Abs(_steerSmoothed) * Mathf.Clamp01((speed2D - 5f) / 12f) - 0.12f * slide);
            }
            else if (brakingNow)
            {
                aLong = -(vLong >= 0f ? 1f : -1f) * Mathf.Max(brk, thr) * brakeDecel;
            }

            if (handbrake)
            {
                float hbDecel = Mathf.Min(Mathf.Abs(vLong) / Mathf.Max(safeDt, 0.01f), 7.8f);
                aLong -= Mathf.Sign(vLong) * hbDecel;
            }

            // Forcas laterais por eixo (Pacejka sobre velocidade lateral relativa ao pneu!)
            float wheelHalfL = halfLength * 0.64f;
            float wheelBase = Mathf.Max(2.1f, wheelHalfL * 2f);
            // Em Unity (+X = direita, +yawRate = rodar para direita): eixo dianteiro move-se para +X quando yawRate > 0
            float vLatFront = vLatRight + _yawRateRad * wheelHalfL;
            float vLatRear = vLatRight - _yawRateRad * wheelHalfL;

            float vTireLatF = vLatFront - Mathf.Tan(delta) * vLong;
            float vTireLatR = vLatRear;

            float muF = grip * 1.32f * Gravity;
            float muR = (handbrake ? grip * 0.30f : grip * 1.18f) * Gravity;
            float denomV = Mathf.Max(Mathf.Abs(vLong), 2.2f);
            float slipF = vTireLatF / denomV;
            float slipR = vTireLatR / denomV;

            float latForceF = -Mathf.Sign(slipF) * muF * 0.62f * GripCurve(Mathf.Abs(slipF) / 0.15f);
            float latForceR = -Mathf.Sign(slipR) * muR * 0.62f * GripCurve(Mathf.Abs(slipR) / (handbrake ? 0.12f : 0.19f));

            float maxStopF = Mathf.Abs(vTireLatF) / Mathf.Max(safeDt, 0.012f) * 0.72f;
            float maxStopR = Mathf.Abs(vTireLatR) / Mathf.Max(safeDt, 0.012f) * 0.72f;
            latForceF = Mathf.Clamp(latForceF, -maxStopF, maxStopF);
            latForceR = Mathf.Clamp(latForceR, -maxStopR, maxStopR);

            float drag = 0.00038f * speed2D * speed2D + (thr < 0.05f && !reversing ? 0.85f : 0.28f);
            float stepVLong = vLong + aLong * safeDt;
            float dragStep = Mathf.Min(Mathf.Abs(stepVLong), drag * safeDt);
            stepVLong -= Mathf.Sign(stepVLong) * dragStep;
            if (Mathf.Abs(stepVLong) < 0.06f && thr < 0.05f && !reversing) stepVLong = 0f;

            Vector3 worldVel = fwd * stepVLong + right * (vLatRight + (latForceF + latForceR) * safeDt);

            // Momento de guinada + guia Ackermann dentro do limite fisico de aderencia
            float yawInertia = Mathf.Max(1.2f, halfLength * 0.85f);
            float yawAcc = ((latForceF - latForceR) * wheelHalfL) / yawInertia;
            float driftBoost = (handbrake && speed2D > 3.0f) ? (_steerSmoothed * 3.4f * Mathf.Sign(vLong == 0f ? 1f : vLong)) : 0f;
            _yawRateRad += (yawAcc + driftBoost) * safeDt;
            _yawRateRad *= Mathf.Exp(-(handbrake ? 1.65f : (3.2f + 2.4f * slide)) * safeDt);

            if (!handbrake && Mathf.Abs(vLong) > 0.12f)
            {
                float maxGripYaw = (grip * 1.28f * Gravity) / Mathf.Max(Mathf.Abs(vLong), 3.2f);
                float idealYaw = Mathf.Clamp((vLong / wheelBase) * Mathf.Tan(delta), -maxGripYaw, maxGripYaw);
                float assistRate = speed2D < 6.0f ? 11.0f : 5.2f;
                _yawRateRad += (idealYaw - _yawRateRad) * Mathf.Min(1f, safeDt * assistRate);
            }
            else if (Mathf.Abs(vLong) <= 0.12f && speed2D < 0.25f)
            {
                _yawRateRad *= Mathf.Exp(-16f * safeDt);
            }
            _yawRateRad = Mathf.Clamp(_yawRateRad, -3.4f, 3.4f);

            // Integrar rotacao e posicao do chassis
            transform.Rotate(0f, _yawRateRad * Mathf.Rad2Deg * safeDt, 0f, Space.World);
            Vector3 nFwd = transform.forward; nFwd.y = 0f; nFwd.Normalize();
            Vector3 nRight = transform.right; nRight.y = 0f; nRight.Normalize();

            float newVLong = Vector3.Dot(worldVel, nFwd);
            float newVLatRight = Vector3.Dot(worldVel, nRight);
            float latDamp = handbrake ? 1.85f : (speed2D < 5.5f ? 14.0f : 7.8f);
            newVLatRight *= Mathf.Exp(-latDamp * safeDt);
            if (Mathf.Abs(newVLong) < 0.06f && thr < 0.05f && !reversing)
            {
                newVLong = 0f;
                newVLatRight = 0f;
            }

            _velocity = nFwd * newVLong + nRight * newVLatRight;
            transform.position += _velocity * safeDt;

            // =========================================================================
            // SUSPENSAO REAL MOLA-AMORTECEDOR (2.a ORDEM)
            //  - Pitch (+X Unity = nariz mergulha em travagem, -X = nariz sobe em aceleracao)
            //  - Roll centrifugo (+Z Unity inclina topo para ESQUERDA -X; -Z inclina para DIREITA +X):
            //      Virar a ESQUERDA (yawRate < 0, vLong > 0) -> latG < 0 -> roll < 0 (inclina PARA FORA a direita!)
            //      Virar a DIREITA  (yawRate > 0, vLong > 0) -> latG > 0 -> roll > 0 (inclina PARA FORA a esquerda!)
            //      Parado (vLong = 0) -> latG = 0 -> ZERO inclinacao ao virar o volante!
            // =========================================================================
            float curbBump = (transform.position.y - _prevGroundY) * 4.5f;
            _prevGroundY = transform.position.y;

            float realALong = (Mathf.Abs(newVLong) < 0.05f && Mathf.Abs(vLong) < 0.05f)
                ? 0f
                : Mathf.Clamp((newVLong - vLong) / Mathf.Max(safeDt, 0.008f), -20f, 16f);
            float latG = Mathf.Clamp((newVLong * _yawRateRad) / Gravity, -1.5f, 1.5f);

            float maxRollRad = maxCentrifugalRollDeg * Mathf.Deg2Rad;
            float maxPitchRad = maxAccelPitchDeg * Mathf.Deg2Rad;
            float targetRoll = Mathf.Clamp(latG * 0.062f, -maxRollRad, maxRollRad);
            float targetPitch = Mathf.Clamp((-realALong * 0.0058f) + curbBump * 0.09f, -maxPitchRad, maxPitchRad);
            float targetHeave = Mathf.Clamp(curbBump * 0.045f - Mathf.Abs(realALong) * 0.0012f, -0.06f, 0.06f);

            float subDt = safeDt * 0.5f;
            for (int s = 0; s < 2; s++)
            {
                _rollVel += ((targetRoll - _rollRad) * rollSpringK - _rollVel * rollDamperC) * subDt;
                _rollRad = Mathf.Clamp(_rollRad + _rollVel * subDt, -0.12f, 0.12f);

                _pitchVel += ((targetPitch - _pitchRad) * pitchSpringK - _pitchVel * pitchDamperC) * subDt;
                _pitchRad = Mathf.Clamp(_pitchRad + _pitchVel * subDt, -0.11f, 0.11f);

                _heaveVel += ((targetHeave - _heave) * 115f - _heaveVel * 15.0f) * subDt;
                _heave = Mathf.Clamp(_heave + _heaveVel * subDt, -0.07f, 0.07f);
            }

            if (bodyVisual != null)
            {
                bodyVisual.localRotation = Quaternion.Euler(_pitchRad * Mathf.Rad2Deg, 0f, _rollRad * Mathf.Rad2Deg);
                Vector3 lp = bodyVisual.localPosition;
                bodyVisual.localPosition = new Vector3(lp.x, _heave, lp.z);
            }

            // Condutor sentado acompanha apenas a suspensao real da carrocaria (nunca inclinacao de mota!)
            if (driverSeatPivot != null)
            {
                driverSeatPivot.localRotation = Quaternion.Euler(
                    _pitchRad * Mathf.Rad2Deg * 0.45f,
                    0f,
                    _rollRad * Mathf.Rad2Deg * 0.65f
                );
            }

            // Animacao das 4 rodas (viragem dianteira, rotacao e curso vertical da suspensao)
            float wr = Mathf.Max(0.18f, wheelRadius);
            float trackArm = halfWidth * 0.82f;
            float axleArm = halfLength * 0.62f;
            for (int w = 0; w < 4; w++)
            {
                bool isFront = w < 2;
                bool isLeft = (w % 2 == 0);
                bool locked = (handbrake && !isFront) || (brakingNow && speed2D > 8.5f);
                if (!locked)
                {
                    _wheelSpinDeg[w] = (_wheelSpinDeg[w] + (newVLong / wr) * Mathf.Rad2Deg * safeDt) % 360f;
                }

                // Em Unity (+roll inclina esquerda para baixo -X): esquerda comprime com +roll, direita com -roll
                float compTarget = Mathf.Clamp(
                    (isLeft ? _rollRad : -_rollRad) * trackArm
                    + (isFront ? _pitchRad : -_pitchRad) * axleArm
                    - _heave * 0.85f,
                    -0.08f, 0.08f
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
