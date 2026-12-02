using UnityEngine;

namespace AlbumExperimental.Player
{
    /// <summary>
    /// Camara 3.a pessoa com escudo anti-clipping (SphereCast pull-in instantaneo)
    /// e iman de alinhamento suave (3.0s a pe / 0.18s em veiculo).
    /// </summary>
    public class ThirdPersonCameraShield : MonoBehaviour
    {
        public Transform target;
        public Vector3 focusOffset = new Vector3(0f, 1.55f, 0f);
        public float desiredDistance = 3.4f;
        public float minDistance = 0.85f;
        public float sphereRadius = 0.24f;
        public float mouseSensitivity = 2.4f;
        public float footMagnetDelay = 3.0f;
        public LayerMask collisionMask = ~0;

        private float _yaw;
        private float _pitch = 12f;
        private float _smoothDist;
        private float _idleTimer;

        private void Start()
        {
            _smoothDist = desiredDistance;
            if (target != null) _yaw = target.eulerAngles.y;
        }

        private void LateUpdate()
        {
            if (target == null) return;

            if (Input.GetMouseButton(1) || Cursor.lockState == CursorLockMode.Locked)
            {
                float mx = Input.GetAxis("Mouse X") * mouseSensitivity;
                float my = Input.GetAxis("Mouse Y") * mouseSensitivity;
                if (Mathf.Abs(mx) > 0.001f || Mathf.Abs(my) > 0.001f)
                {
                    _yaw += mx;
                    _pitch = Mathf.Clamp(_pitch - my, -24f, 64f);
                    _idleTimer = 0f;
                }
            }
            else
            {
                _idleTimer += Time.deltaTime;
                if (_idleTimer >= footMagnetDelay)
                {
                    _yaw = Mathf.LerpAngle(_yaw, target.eulerAngles.y, Time.deltaTime * 2.4f);
                    _pitch = Mathf.Lerp(_pitch, 12f, Time.deltaTime * 2.4f);
                }
            }

            float scroll = Input.GetAxis("Mouse ScrollWheel");
            if (Mathf.Abs(scroll) > 0.001f)
                desiredDistance = Mathf.Clamp(desiredDistance - scroll * 2.2f, 2.0f, 6.5f);

            Vector3 pivot = target.position + focusOffset;
            Quaternion rot = Quaternion.Euler(_pitch, _yaw, 0f);
            Vector3 backDir = rot * Vector3.back;

            float safeDist = desiredDistance;
            if (Physics.SphereCast(pivot, sphereRadius, backDir, out RaycastHit hit, desiredDistance, collisionMask, QueryTriggerInteraction.Ignore))
            {
                if (hit.transform != target && !hit.transform.IsChildOf(target))
                    safeDist = Mathf.Clamp(hit.distance - 0.12f, minDistance, desiredDistance);
            }

            float lerpSpeed = safeDist < _smoothDist ? 24f : 7f;
            _smoothDist = Mathf.Lerp(_smoothDist, safeDist, Time.deltaTime * lerpSpeed);

            transform.position = pivot + backDir * _smoothDist;
            transform.LookAt(pivot);
        }
    }
}
