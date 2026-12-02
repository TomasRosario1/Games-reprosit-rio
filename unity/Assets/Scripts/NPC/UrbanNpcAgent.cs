using UnityEngine;
using AlbumExperimental.Animation;

namespace AlbumExperimental.NPC
{
    /// <summary>
    /// Agente NPC urbano dos 6 grupos de Lisboa com patrulha, dialogo [E], festa na Elecuente
    /// e reacoes diferenciadas ao combate (Chunga encara; Beto e Emo fogem a correr).
    /// Animacoes ligadas aos 4 packs: Human Basic Motions FREE, Shy Dancing 1 (90%),
    /// MC Sample (comportamento, andar natural e 9% danca) e Human Dance Animations (1%).
    /// </summary>
    public class UrbanNpcAgent : MonoBehaviour
    {
        public string displayName = "Lisboeta";
        public UrbanGroup group = UrbanGroup.Normal;
        public Vector3 pointA;
        public Vector3 pointB;
        public bool stationaryTalk;
        public bool isPartyDancer;
        public PartyDanceStyle assignedDanceStyle = PartyDanceStyle.ShyDancing;
        public float baseWalkSpeed = 1.45f;
        public Animator animator;
        public AnimationPackLibrary animationLibrary;

        private float _t;
        private int _dir = 1;
        private float _talkTimer;
        private float _flinchTimer;
        private float _confrontTimer;
        private float _fleeTimer;
        private Transform _reactTarget;

        private static readonly int AnimSpeed = Animator.StringToHash("Speed");
        private static readonly int AnimTalk = Animator.StringToHash("Talk");
        private static readonly int AnimFlinch = Animator.StringToHash("Flinch");
        private static readonly int AnimDancing = Animator.StringToHash("IsDancing");

        private void Start()
        {
            if (animator == null) animator = GetComponentInChildren<Animator>();
            if (animationLibrary == null) animationLibrary = AnimationPackLibrary.LoadDefault();
            if (animationLibrary != null)
            {
                if (animator != null)
                {
                    assignedDanceStyle = animationLibrary.BindNpcAnimator(
                        animator,
                        isPartyDancer,
                        preferNaturalMcWalk: group == UrbanGroup.Normal || group == UrbanGroup.Indie
                    );
                }
                else if (isPartyDancer)
                {
                    assignedDanceStyle = animationLibrary.RollPartyDanceStyle();
                }
            }
            if (pointA == Vector3.zero && pointB == Vector3.zero)
            {
                pointA = transform.position;
                pointB = transform.position;
            }
            _t = Random.value;
        }

        public string Interact(Transform speaker)
        {
            _talkTimer = 3.6f;
            LookAtFlat(speaker.position);
            return UrbanDialogueBank.GetAmbient(group);
        }

        public string ReactToPunch(Transform attacker)
        {
            _reactTarget = attacker;
            _flinchTimer = group == UrbanGroup.Chunga ? 0.85f : 1.45f;

            if (group == UrbanGroup.Chunga)
            {
                _confrontTimer = 3.2f;
                LookAtFlat(attacker.position);
            }
            else if (group == UrbanGroup.Beto || group == UrbanGroup.Emo)
            {
                _fleeTimer = 3.4f;
                Vector3 away = transform.position - attacker.position;
                Vector3 seg = pointB - pointA;
                _dir = Vector3.Dot(away, seg) >= 0f ? 1 : -1;
            }

            if (animator != null) animator.SetTrigger(AnimFlinch);
            return UrbanDialogueBank.GetCombat(group);
        }

        private void Update()
        {
            float dt = Time.deltaTime;
            float speedOut = 0f;

            if (_flinchTimer > 0f)
            {
                _flinchTimer -= dt;
            }
            else if (_confrontTimer > 0f)
            {
                _confrontTimer -= dt;
                if (_reactTarget != null) LookAtFlat(_reactTarget.position);
            }
            else if (_talkTimer > 0f)
            {
                _talkTimer -= dt;
            }
            else if (!isPartyDancer && !stationaryTalk && Vector3.Distance(pointA, pointB) > 0.5f)
            {
                float mult = UrbanDialogueBank.GetGroupSpeedMultiplier(group) * (_fleeTimer > 0f ? 1.85f : 1.0f);
                if (_fleeTimer > 0f) _fleeTimer -= dt;
                float spd = baseWalkSpeed * mult;
                float len = Vector3.Distance(pointA, pointB);
                _t += (_dir * spd * dt) / len;
                if (_t >= 1f) { _t = 1f; _dir = -1; }
                else if (_t <= 0f) { _t = 0f; _dir = 1; }

                Vector3 nextPos = Vector3.Lerp(pointA, pointB, _t);
                Vector3 move = nextPos - transform.position;
                move.y = 0f;
                if (move.sqrMagnitude > 0.0001f)
                    transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(move.normalized), dt * 8f);
                transform.position = nextPos;
                speedOut = spd;
            }

            if (animator != null)
            {
                bool dancingNow = isPartyDancer && _flinchTimer <= 0f && _talkTimer <= 0f && _confrontTimer <= 0f && _fleeTimer <= 0f;
                animator.SetFloat(AnimSpeed, speedOut);
                animator.SetBool(AnimTalk, !dancingNow && (_talkTimer > 0f || stationaryTalk || _confrontTimer > 0f));
                animator.SetBool(AnimDancing, dancingNow);
            }
        }

        private void LookAtFlat(Vector3 worldPos)
        {
            Vector3 d = worldPos - transform.position;
            d.y = 0f;
            if (d.sqrMagnitude > 0.001f)
                transform.rotation = Quaternion.LookRotation(d.normalized, Vector3.up);
        }
    }
}
