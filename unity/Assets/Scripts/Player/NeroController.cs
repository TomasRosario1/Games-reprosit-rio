using System;
using UnityEngine;
using AlbumExperimental.Animation;

namespace AlbumExperimental.Player
{
    /// <summary>
    /// Controlador de 3.a pessoa de Nero Dancho preparado para Unity Humanoid Animator.
    /// Liga automaticamente "Human Basic Motions FREE" para locomocao base e "MC Sample" para Piano.
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public class NeroController : MonoBehaviour
    {
        [Header("Velocidades (m/s)")]
        public float walkSpeed = 1.95f;
        public float jogSpeed = 4.35f;
        public float sprintSpeed = 6.90f;
        public float crouchSpeed = 1.65f;
        public float jumpHeight = 1.15f;
        public float gravity = -19.6f;

        [Header("Estamina & Combate")]
        public float health = 100f;
        public float stamina = 100f;
        public float punchRange = 2.35f;

        [Header("Referencias")]
        public Transform cameraPivot;
        public Animator animator;
        public AnimationPackLibrary animationLibrary;

        public event Action OnInteractPressed;
        public event Action<Vector3, Vector3, int> OnPunchThrown;

        private CharacterController _cc;
        private Vector3 _velocity;
        private bool _isCrouching;
        private bool _isPlayingPiano;
        private float _punchCooldown;
        private int _punchStep;
        private float _currentSpeed;

        private static readonly int AnimSpeed = Animator.StringToHash("Speed");
        private static readonly int AnimCrouch = Animator.StringToHash("IsCrouching");
        private static readonly int AnimGrounded = Animator.StringToHash("IsGrounded");
        private static readonly int AnimPunch = Animator.StringToHash("PunchStep");
        private static readonly int AnimPiano = Animator.StringToHash("IsPlayingPiano");

        private void Awake()
        {
            _cc = GetComponent<CharacterController>();
            if (animator == null) animator = GetComponentInChildren<Animator>();
            if (animationLibrary == null) animationLibrary = AnimationPackLibrary.LoadDefault();
            if (animationLibrary != null && animator != null)
            {
                animationLibrary.BindNeroAnimator(animator);
            }
        }

        public void SetPlayingPiano(bool playing)
        {
            _isPlayingPiano = playing;
            if (playing) _currentSpeed = 0f;
            if (animator != null) animator.SetBool(AnimPiano, playing);
        }

        private void Update()
        {
            if (_punchCooldown > 0f) _punchCooldown -= Time.deltaTime;

            if (Input.GetKeyDown(KeyCode.C)) _isCrouching = !_isCrouching;
            if (Input.GetKeyDown(KeyCode.E)) OnInteractPressed?.Invoke();

            if (Input.GetMouseButtonDown(0) && _punchCooldown <= 0f)
            {
                _punchStep = (_punchStep % 4) + 1;
                _punchCooldown = 0.28f;
                if (animator != null) animator.SetInteger(AnimPunch, _punchStep);
                OnPunchThrown?.Invoke(transform.position, transform.forward, _punchStep);
            }

            if (!_isPlayingPiano) HandleMovement();
            UpdateAnimator();
        }

        private void HandleMovement()
        {
            float h = Input.GetAxisRaw("Horizontal");
            float v = Input.GetAxisRaw("Vertical");
            Vector3 inputDir = new Vector3(h, 0f, v);
            float inputMag = Mathf.Clamp01(inputDir.magnitude);

            bool wantsWalk = Input.GetKey(KeyCode.LeftAlt) || Input.GetKey(KeyCode.RightAlt);
            bool wantsSprint = (Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift)) && !_isCrouching && stamina > 5f;

            float targetSpeed = 0f;
            if (inputMag > 0.05f)
            {
                if (_isCrouching) targetSpeed = crouchSpeed;
                else if (wantsWalk) targetSpeed = walkSpeed;
                else if (wantsSprint) targetSpeed = sprintSpeed;
                else targetSpeed = jogSpeed;

                Transform refCam = cameraPivot != null ? cameraPivot : (Camera.main != null ? Camera.main.transform : transform);
                Vector3 fwd = Vector3.ProjectOnPlane(refCam.forward, Vector3.up).normalized;
                Vector3 right = Vector3.ProjectOnPlane(refCam.right, Vector3.up).normalized;
                Vector3 moveDir = (fwd * v + right * h).normalized;

                Quaternion targetRot = Quaternion.LookRotation(moveDir, Vector3.up);
                transform.rotation = Quaternion.Slerp(transform.rotation, targetRot, Time.deltaTime * (wantsSprint ? 7.5f : 11f));

                _currentSpeed = Mathf.Lerp(_currentSpeed, targetSpeed * inputMag, Time.deltaTime * 9f);
                _cc.Move(moveDir * (_currentSpeed * Time.deltaTime));

                if (wantsSprint) stamina = Mathf.Max(0f, stamina - 18f * Time.deltaTime);
                else stamina = Mathf.Min(100f, stamina + 14f * Time.deltaTime);
            }
            else
            {
                _currentSpeed = Mathf.Lerp(_currentSpeed, 0f, Time.deltaTime * 11f);
                stamina = Mathf.Min(100f, stamina + 20f * Time.deltaTime);
            }

            if (_cc.isGrounded && _velocity.y < 0f) _velocity.y = -2f;
            if (_cc.isGrounded && Input.GetButtonDown("Jump"))
            {
                _isCrouching = false;
                _velocity.y = Mathf.Sqrt(jumpHeight * -2f * gravity);
            }

            _velocity.y += gravity * Time.deltaTime;
            _cc.Move(_velocity * Time.deltaTime);
        }

        private void UpdateAnimator()
        {
            if (animator == null) return;
            animator.SetFloat(AnimSpeed, _currentSpeed, 0.1f, Time.deltaTime);
            animator.SetBool(AnimCrouch, _isCrouching);
            animator.SetBool(AnimGrounded, _cc.isGrounded);
            animator.SetBool(AnimPiano, _isPlayingPiano);
            if (_punchCooldown <= 0.02f) animator.SetInteger(AnimPunch, 0);
        }
    }
}
