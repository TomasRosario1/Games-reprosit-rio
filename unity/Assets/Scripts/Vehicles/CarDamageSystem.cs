using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace AlbumExperimental.Vehicles
{
    /// <summary>
    /// Sistema de carrocaria modular por pecas com amolgadelas reais nos vertices
    /// e desprendimento fisico na Edicao Unity — espelha 1-a-1 web/shared/car_physics_fx.js:
    /// - Separa/deteta chassi, capot, bagageira, portas, guarda-lamas, para-choques, grelha, oticas e espelhos;
    /// - Cada batida amolga os vertices reais das malhas junto ao ponto de impacto (ate 0.36m);
    /// - Cada peca perde resistencia propria, empena/abre a meio e salta com Rigidbody quando chega a 0%;
    /// - Pecas soltas no chao desaparecem quando o jogador nao esta a olhar para elas!
    /// </summary>
    [DisallowMultipleComponent]
    [RequireComponent(typeof(ArcadeCarPhysics))]
    public class CarDamageSystem : MonoBehaviour
    {
        private const float DentMaxWorld = 0.36f;

        private class DeformableEntry
        {
            public MeshFilter Filter;
            public Mesh MeshInstance;
            public Vector3[] OriginalVerts;
        }

        private class CarPart
        {
            public string Key;
            public string Label;
            public string Zone;
            public float DetachAt;
            public float Hp = 100f;
            public string State = "intact"; // intact | loose | detached
            public bool IsHood;
            public bool IsTrunk;
            public bool IsDoor;
            public bool IsFender;
            public float Side;
            public Transform Holder;
            public Vector3 LocalCenter;
        }

        private class DetachedDebris
        {
            public Transform Obj;
            public float Age;
            public float OutOfViewTime;
        }

        [SerializeField] private float health = 100f;
        [SerializeField] private Vector3 boxHalfExtents = new Vector3(0.95f, 0.55f, 2.10f);

        private ArcadeCarPhysics _car;
        private readonly List<DeformableEntry> _deformables = new List<DeformableEntry>();
        private readonly List<CarPart> _parts = new List<CarPart>();
        private readonly List<DetachedDebris> _detachedDebris = new List<DetachedDebris>();
        private float _crashCooldown;
        private int _dentCount;

        public float Health => health;
        public int DentCount => _dentCount;

        private void Awake()
        {
            _car = GetComponent<ArcadeCarPhysics>();
            CollectDeformablesAndParts();
        }

        private void CollectDeformablesAndParts()
        {
            _deformables.Clear();
            _parts.Clear();

            MeshFilter[] filters = GetComponentsInChildren<MeshFilter>(true);
            for (int i = 0; i < filters.Length; i++)
            {
                MeshFilter mf = filters[i];
                if (mf == null || mf.sharedMesh == null) continue;
                string lowerPath = GetLowerPath(mf.transform);
                if (lowerPath.Contains("wheel") || lowerPath.Contains("roda") || lowerPath.Contains("pneu") || lowerPath.Contains("blur"))
                    continue;

                Renderer rend = mf.GetComponent<Renderer>();
                if (rend != null && rend.sharedMaterial != null)
                {
                    string matName = rend.sharedMaterial.name.ToLowerInvariant();
                    if (matName.Contains("glass") || matName.Contains("vidro") || matName.Contains("window"))
                        continue;
                }

                _deformables.Add(new DeformableEntry { Filter = mf });
                TryRegisterNamedPart(mf.transform, lowerPath);
            }
        }

        private string GetLowerPath(Transform t)
        {
            StringBuilder sb = new StringBuilder();
            Transform cur = t;
            while (cur != null && cur != transform)
            {
                sb.Append(' ').Append(cur.name.ToLowerInvariant());
                cur = cur.parent;
            }
            return sb.ToString();
        }

        private void TryRegisterNamedPart(Transform t, string lower)
        {
            Vector3 lc = transform.InverseTransformPoint(t.position);
            string key = null, label = null, zone = "front";
            float detachAt = 40f;
            bool isHood = false, isTrunk = false, isDoor = false, isFender = false;
            float side = lc.x >= 0f ? 1f : -1f;

            if (lower.Contains("hood") || lower.Contains("capo") || lower.Contains("bonnet"))
            { key = "hood"; label = "Capo"; zone = "front"; detachAt = 36f; isHood = true; }
            else if (lower.Contains("trunk") || lower.Contains("mala") || lower.Contains("bagageira") || lower.Contains("boot"))
            { key = "trunk"; label = "Bagageira"; zone = "rear"; detachAt = 28f; isTrunk = true; }
            else if (lower.Contains("door") || lower.Contains("porta"))
            { key = side < 0f ? "doorL" : "doorR"; label = side < 0f ? "Porta esquerda" : "Porta direita"; zone = side < 0f ? "left" : "right"; detachAt = 30f; isDoor = true; }
            else if (lower.Contains("fender") || lower.Contains("guarda"))
            { key = side < 0f ? "fenderL" : "fenderR"; label = side < 0f ? "Guarda-lamas esquerdo" : "Guarda-lamas direito"; zone = side < 0f ? "left" : "right"; detachAt = 22f; isFender = true; }
            else if (lower.Contains("bumper") || lower.Contains("parachoques") || lower.Contains("para-choques"))
            {
                bool front = lc.z >= 0f;
                key = front ? "frontBumper" : "rearBumper";
                label = front ? "Para-choques dianteiro" : "Para-choques traseiro";
                zone = front ? "front" : "rear";
                detachAt = front ? 68f : 64f;
            }
            else if (lower.Contains("grille") || lower.Contains("grelha"))
            { key = "grille"; label = "Grelha frontal"; zone = "front"; detachAt = 58f; }
            else if (lower.Contains("headlight") || lower.Contains("farol"))
            { key = side < 0f ? "headlightL" : "headlightR"; label = "Farol"; zone = "front"; detachAt = 80f; }
            else if (lower.Contains("taillight") || lower.Contains("farolim"))
            { key = side < 0f ? "taillightL" : "taillightR"; label = "Farolim"; zone = "rear"; detachAt = 76f; }
            else if (lower.Contains("mirror") || lower.Contains("espelho"))
            { key = side < 0f ? "mirrorL" : "mirrorR"; label = "Espelho"; zone = side < 0f ? "left" : "right"; detachAt = 84f; }

            if (key == null) return;
            for (int i = 0; i < _parts.Count; i++)
            {
                if (_parts[i].Key == key) return;
            }
            _parts.Add(new CarPart
            {
                Key = key,
                Label = label,
                Zone = zone,
                DetachAt = detachAt,
                IsHood = isHood,
                IsTrunk = isTrunk,
                IsDoor = isDoor,
                IsFender = isFender,
                Side = side,
                Holder = t,
                LocalCenter = lc
            });
        }

        private void FixedUpdate()
        {
            float dt = Time.fixedDeltaTime;
            if (_crashCooldown > 0f) _crashCooldown -= dt;

            // Limpeza automatica de pecas soltas do carro quando o jogador nao esta a olhar!
            UpdateOffCameraDebris(dt);

            if (_car == null) return;
            Vector3 vel = _car.Velocity;
            vel.y = 0f;
            float speed = vel.magnitude;
            if (speed < 2.6f || _crashCooldown > 0f) return;

            Vector3 dir = vel / speed;
            float castDist = Mathf.Max(0.35f, speed * dt * 1.6f);
            Vector3 origin = transform.position + Vector3.up * 0.65f;
            if (Physics.BoxCast(origin, boxHalfExtents * 0.92f, dir, out RaycastHit hit, transform.rotation, castDist, ~0, QueryTriggerInteraction.Ignore))
            {
                if (hit.transform == transform || hit.transform.IsChildOf(transform)) return;
                if (hit.normal.y > 0.6f) return; // Chao / rampa nao e batida!
                float impactSpd = -Vector3.Dot(vel, hit.normal);
                if (impactSpd >= 2.6f)
                {
                    _car.ApplyCollisionResponse(hit.normal, 0.22f);
                    ApplyImpact(hit.point, hit.normal, impactSpd);
                }
            }
        }

        public void ApplyImpact(Vector3 worldPoint, Vector3 normalFromObstacleToCar, float impactSpeed)
        {
            if (impactSpeed < 2.6f || _crashCooldown > 0f) return;
            _crashCooldown = 0.24f;

            float dmg = Mathf.Clamp((impactSpeed - 2.2f) * (impactSpeed - 2.2f) * 0.52f, 4f, 34f);
            health = Mathf.Max(0f, health - dmg);

            Vector3 localDir = transform.InverseTransformDirection(-normalFromObstacleToCar);
            float tx = Mathf.Abs(localDir.x) > 1e-4f ? boxHalfExtents.x / Mathf.Abs(localDir.x) : 1e6f;
            float tz = Mathf.Abs(localDir.z) > 1e-4f ? boxHalfExtents.z / Mathf.Abs(localDir.z) : 1e6f;
            float tb = Mathf.Min(tx, tz);
            Vector3 localHit = new Vector3(localDir.x * tb, 0.55f, localDir.z * tb);
            Vector3 surfWorld = transform.TransformPoint(localHit);

            string zone = Mathf.Abs(localHit.z) >= Mathf.Abs(localHit.x)
                ? (localHit.z >= 0f ? "front" : "rear")
                : (localHit.x < 0f ? "left" : "right");

            // 1. Amolgar os vertices reais da chapa ainda presa ao carro
            ApplyBodyDent(surfWorld, normalFromObstacleToCar, impactSpeed);

            // 2. Dano por peca, empeno e destaque fisico com Rigidbody
            int maxDetach = impactSpeed > 15f ? 3 : (impactSpeed > 9f ? 2 : 1);
            float reach = Mathf.Clamp(1.5f + impactSpeed * 0.07f, 1.6f, 2.8f);
            List<CarPart> candidates = new List<CarPart>();

            for (int i = 0; i < _parts.Count; i++)
            {
                CarPart pt = _parts[i];
                if (pt.State == "detached" || pt.Holder == null) continue;
                float dist = Vector2.Distance(new Vector2(pt.LocalCenter.x, pt.LocalCenter.z), new Vector2(localHit.x, localHit.z));
                float prox = Mathf.Clamp01(1f - dist / reach);
                if (pt.Zone == zone) prox = Mathf.Min(1.25f, prox + 0.25f);
                if (prox <= 0f) continue;

                float fragility = 1f + Mathf.Clamp((pt.DetachAt - 26f) / 42f, 0f, 1.4f);
                pt.Hp = Mathf.Max(0f, pt.Hp - dmg * prox * fragility * 1.35f);
                candidates.Add(pt);
            }

            candidates.Sort((a, b) => a.Hp.CompareTo(b.Hp));
            int detachedNow = 0;
            Vector3 carVel = _car != null ? _car.Velocity : Vector3.zero;

            for (int i = 0; i < candidates.Count; i++)
            {
                CarPart pt = candidates[i];
                if (pt.Hp <= 0f && detachedNow < maxDetach && impactSpeed > 3.2f)
                {
                    DetachPart(pt, carVel, normalFromObstacleToCar, impactSpeed);
                    detachedNow++;
                }
                else if (pt.State == "intact" && pt.Hp <= 55f)
                {
                    pt.State = "loose";
                    float bend = Mathf.Clamp((55f - pt.Hp) / 55f, 0.35f, 1f);
                    if (pt.IsHood) pt.Holder.localRotation *= Quaternion.Euler(-11f * bend - 3f, 0f, 0f);
                    else if (pt.IsTrunk) pt.Holder.localRotation *= Quaternion.Euler(14f * bend + 2f, 0f, 0f);
                    else if (pt.IsDoor) pt.Holder.localRotation *= Quaternion.Euler(0f, pt.Side * (12f + 10f * bend), 0f);
                    else if (pt.IsFender) pt.Holder.localRotation *= Quaternion.Euler(0f, pt.Side * 6f * bend, -pt.Side * 4f * bend);
                }
            }
        }

        private void ApplyBodyDent(Vector3 worldHit, Vector3 pushDirWorld, float impactSpeed)
        {
            float strength = Mathf.Clamp((impactSpeed - 2.2f) * 0.026f, 0.025f, 0.24f);
            float radius = Mathf.Clamp(0.55f + impactSpeed * 0.05f, 0.6f, 1.45f);
            Vector3 dirW = (pushDirWorld + Vector3.down * 0.10f).normalized;
            bool anyTouched = false;

            for (int i = 0; i < _deformables.Count; i++)
            {
                DeformableEntry entry = _deformables[i];
                if (entry.Filter == null || !entry.Filter.transform.IsChildOf(transform)) continue;

                Transform tf = entry.Filter.transform;
                float sc = Mathf.Max(0.001f, Mathf.Max(tf.lossyScale.x, Mathf.Max(tf.lossyScale.y, tf.lossyScale.z)));
                Vector3 hitL = tf.InverseTransformPoint(worldHit);
                Vector3 dirL = tf.InverseTransformDirection(dirW).normalized;
                float rL = radius / sc;
                float sL = strength / sc;
                float maxL = DentMaxWorld / sc;

                if (entry.MeshInstance == null)
                {
                    entry.MeshInstance = Instantiate(entry.Filter.sharedMesh);
                    entry.Filter.sharedMesh = entry.MeshInstance;
                    entry.OriginalVerts = entry.MeshInstance.vertices;
                }

                Vector3[] verts = entry.MeshInstance.vertices;
                Vector3[] orig = entry.OriginalVerts;
                float rL2 = rL * rL;
                bool changed = false;

                for (int v = 0; v < verts.Length; v++)
                {
                    Vector3 p = verts[v];
                    float d2 = (p - hitL).sqrMagnitude;
                    if (d2 >= rL2) continue;
                    float f = 1f - Mathf.Sqrt(d2) / rL;
                    float crumple = 0.70f + 0.30f * Mathf.Sin(p.x * 17.3f / sc + p.z * 5.1f / sc) * Mathf.Cos(p.y * 13.7f / sc - p.z * 9.2f / sc);
                    Vector3 np = p + dirL * (sL * f * f * crumple);
                    Vector3 offset = np - orig[v];
                    if (offset.magnitude > maxL) np = orig[v] + offset.normalized * maxL;
                    verts[v] = np;
                    changed = true;
                }

                if (changed)
                {
                    entry.MeshInstance.vertices = verts;
                    entry.MeshInstance.RecalculateNormals();
                    entry.MeshInstance.RecalculateBounds();
                    anyTouched = true;
                }
            }

            if (anyTouched) _dentCount++;
        }

        private void DetachPart(CarPart pt, Vector3 carVel, Vector3 normal, float impactSpeed)
        {
            pt.State = "detached";
            Transform h = pt.Holder;
            h.SetParent(null, true);
            if (h.GetComponent<Collider>() == null) h.gameObject.AddComponent<BoxCollider>();
            Rigidbody rb = h.GetComponent<Rigidbody>();
            if (rb == null) rb = h.gameObject.AddComponent<Rigidbody>();
            rb.mass = 12f;
            rb.linearDamping = 0.35f;
            rb.angularDamping = 0.4f;

            float kick = Mathf.Min(11f, 2.6f + impactSpeed * 0.42f);
            Vector3 launch = carVel * 0.55f + normal * kick + new Vector3(Random.Range(-1.4f, 1.4f), 2.2f + Mathf.Min(4.8f, impactSpeed * 0.24f), Random.Range(-1.4f, 1.4f));
            rb.linearVelocity = launch;
            rb.angularVelocity = new Vector3(Random.Range(-4.5f, 4.5f), Random.Range(-4f, 4f), Random.Range(-4.5f, 4.5f));
            _detachedDebris.Add(new DetachedDebris { Obj = h });
        }

        private void UpdateOffCameraDebris(float dt)
        {
            Camera cam = Camera.main;
            for (int i = _detachedDebris.Count - 1; i >= 0; i--)
            {
                DetachedDebris d = _detachedDebris[i];
                if (d.Obj == null) { _detachedDebris.RemoveAt(i); continue; }
                d.Age += dt;
                bool outOfView = cam != null && IsPointOutOfCameraView(cam, d.Obj.position, 8f);
                if (d.Age > 3.2f && (outOfView || d.Age > 55f))
                {
                    d.OutOfViewTime += dt;
                    if (d.OutOfViewTime >= 1.2f || d.Age > 55f)
                    {
                        Destroy(d.Obj.gameObject);
                        _detachedDebris.RemoveAt(i);
                    }
                }
                else
                {
                    d.OutOfViewTime = 0f;
                }
            }
        }

        private static bool IsPointOutOfCameraView(Camera cam, Vector3 worldPos, float minDist)
        {
            if (Vector3.Distance(cam.transform.position, worldPos) < minDist) return false;
            Vector3 vp = cam.WorldToViewportPoint(worldPos);
            return vp.z < 0f || vp.x < -0.15f || vp.x > 1.15f || vp.y < -0.15f || vp.y > 1.15f;
        }

        public string GetPartsSummary()
        {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < _parts.Count; i++)
            {
                CarPart pt = _parts[i];
                if (sb.Length > 0) sb.Append(" | ");
                sb.Append(pt.Label).Append(' ');
                sb.Append(pt.State == "detached" ? "X" : $"{Mathf.RoundToInt(pt.Hp)}%");
            }
            return sb.ToString();
        }
    }
}
