using UnityEngine;

namespace AlbumExperimental.World
{
    /// <summary>
    /// Pista Completa de Testes Automovel na Edicao Unity — espelha 1-a-1 a Zona 5 do Sandbox Web:
    ///  1. Reta Norte: Slalom de Viragem Rapida (cones + corretores)
    ///  2. Reta Este: 6 Lombas Sequenciais (0.38m) + 3 Grandes Altos e Baixos / Montanha-Russa (1.55m)
    ///  3. Reta Sul: Costela de Vaca alternada Esq/Dir + Rampa Mesa (2.10m) + Salto Livre (1.75m)
    ///  4. Reta Oeste: Chicane em S + Circulo de Viragem / Skidpad com travao de mao
    /// Todas as malhas incluem MeshCollider fiel para a fisica 4-rodas de ArcadeCarPhysics.cs!
    /// </summary>
    public class CarTestTrackBuilder : MonoBehaviour
    {
        public static float SampleTrackHeight(float x, float z)
        {
            float Smooth01(float t)
            {
                float c = Mathf.Clamp01(t);
                return c * c * (3f - 2f * c);
            }
            float RoadMask(float dist, float halfW, float fade)
            {
                float a = Mathf.Abs(dist);
                if (a >= halfW) return 0f;
                if (a <= halfW - fade) return 1f;
                return Smooth01((halfW - a) / fade);
            }

            float h = 0f;

            float mEast = RoadMask(x - 85f, 6.7f, 1.3f);
            if (mEast > 0f)
            {
                if (z >= -40f && z <= -10f)
                {
                    float bump = 0.38f * 0.5f * (1f - Mathf.Cos(2f * Mathf.PI * (z + 40f) / 5.0f));
                    h = Mathf.Max(h, bump * mEast);
                }
                else if (z >= -4f && z <= 68f)
                {
                    float hill = 1.55f * 0.5f * (1f - Mathf.Cos(2f * Mathf.PI * (z + 4f) / 24.0f));
                    h = Mathf.Max(h, hill * mEast);
                }
            }

            float mSouth = RoadMask(z - 91f, 6.7f, 1.3f);
            if (mSouth > 0f)
            {
                if (x >= 20f && x <= 64f)
                {
                    float sideA = Smooth01((91.0f - z) / 1.1f) * RoadMask(z - 88.2f, 3.4f, 0.9f);
                    float sideB = Smooth01((z - 91.0f) / 1.1f) * RoadMask(z - 93.8f, 3.4f, 0.9f);
                    float bumpA = 0f, bumpB = 0f;
                    for (float bx = 28f; bx <= 60f; bx += 8f)
                    {
                        float dA = Mathf.Abs(x - bx);
                        if (dA < 2.4f) bumpA = Mathf.Max(bumpA, 0.34f * 0.5f * (1f + Mathf.Cos(Mathf.PI * dA / 2.4f)));
                    }
                    for (float bx = 24f; bx <= 56f; bx += 8f)
                    {
                        float dB = Mathf.Abs(x - bx);
                        if (dB < 2.4f) bumpB = Mathf.Max(bumpB, 0.34f * 0.5f * (1f + Mathf.Cos(Mathf.PI * dB / 2.4f)));
                    }
                    h = Mathf.Max(h, Mathf.Max(bumpA * sideA, bumpB * sideB) * mSouth);
                }
                else if (x >= -26f && x <= 12f)
                {
                    float ramp = x >= 0f ? 2.10f * Smooth01((12f - x) / 12f)
                        : (x >= -12f ? 2.10f : 2.10f * Smooth01((x + 26f) / 14f));
                    h = Mathf.Max(h, ramp * mSouth);
                }
                else if (x >= -58f && x <= -36f)
                {
                    float jump = x >= -50f
                        ? 1.75f * Mathf.Pow(Mathf.Clamp01((-36f - x) / 14f), 1.35f)
                        : 1.75f * Smooth01((x + 58f) / 8f);
                    h = Mathf.Max(h, jump * mSouth);
                }
            }

            return h;
        }

        public void BuildProvingGround()
        {
            Shader lit = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
            Material asphaltMat = MakeMat(lit, new Color(0.20f, 0.21f, 0.24f));
            Material surfaceMat = MakeMat(lit, new Color(0.26f, 0.28f, 0.32f));
            Material coneMat = MakeMat(lit, new Color(1.0f, 0.36f, 0.12f));
            Material redMat = MakeMat(lit, new Color(0.85f, 0.15f, 0.22f));
            Material whiteMat = MakeMat(lit, new Color(0.95f, 0.96f, 0.98f));

            // Base plana do circuito (240 x 220m)
            GameObject ground = GameObject.CreatePrimitive(PrimitiveType.Cube);
            ground.name = "PistaBase_Plano";
            ground.transform.SetParent(transform, false);
            ground.transform.position = new Vector3(0f, -0.5f, 17f);
            ground.transform.localScale = new Vector3(240f, 1f, 220f);
            ground.GetComponent<MeshRenderer>().sharedMaterial = asphaltMat;

            // Malhas esculpidas com MeshCollider para Altos & Baixos (Reta Este) e Rampas / Costela de Vaca (Reta Sul)
            BuildSculptedStrip("RetaEste_AltosEBaixos", 85f, 15f, 13.6f, 120f, 14, 150, surfaceMat);
            BuildSculptedStrip("RetaSul_RampasECostelaDeVaca", 1f, 91f, 136f, 13.6f, 160, 16, surfaceMat);

            // Cones de Slalom na Reta Norte (z = -57)
            for (int i = 0; i < 9; i++)
            {
                float sx = -46f + i * 12f;
                float sz = i % 2 == 0 ? -53.8f : -60.2f;
                SpawnCone($"Cone_Slalom_{i + 1}", new Vector3(sx, 0f, sz), coneMat);
            }

            // Chicane em S na Reta Oeste (x = -85)
            float[] chZ = { 62f, 50f, 38f, 26f, 14f };
            float[] chX = { -3.2f, 3.2f, -3.2f, 3.2f, -2.8f };
            for (int i = 0; i < chZ.Length; i++)
            {
                SpawnCone($"Cone_Chicane_{i + 1}", new Vector3(-85f + chX[i], 0f, chZ[i]), coneMat);
                GameObject curb = GameObject.CreatePrimitive(PrimitiveType.Cube);
                curb.name = $"Corretor_Oeste_{i + 1}";
                curb.transform.SetParent(transform, false);
                curb.transform.position = new Vector3(-85f + (chX[i] > 0 ? 6.1f : -6.1f), 0.05f, chZ[i]);
                curb.transform.localScale = new Vector3(0.75f, 0.10f, 4.5f);
                curb.GetComponent<MeshRenderer>().sharedMaterial = (i % 2 == 0) ? redMat : whiteMat;
            }

            // Cone central do Skidpad / Circulo de Viragem
            SpawnCone("Cone_Skidpad_Centro", new Vector3(-85f, 0f, -16f), coneMat);

            // Postes de iluminacao destrutiveis progressivamente por partes + pilaretes derrubaveis nas bermas!
            Material poleMat = MakeMat(lit, new Color(0.15f, 0.17f, 0.21f));
            Material bulbMat = MakeMat(lit, new Color(1.0f, 0.84f, 0.52f));
            float[] northX = { -34f, -10f, 14f, 38f, 62f };
            for (int i = 0; i < northX.Length; i++)
            {
                ProgressiveDestructiblePole.CreateModularLampPost(
                    transform, $"Poste_Pista_Norte_{i + 1}", new Vector3(northX[i], 0f, -50.2f), 6.2f, poleMat, bulbMat, false, false);
            }
            float[] bollardX = { -38f, -28f, -18f, 22f, 32f };
            for (int i = 0; i < bollardX.Length; i++)
            {
                GameObject boll = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                boll.name = $"Pilarete_Pista_{i + 1}";
                boll.transform.SetParent(transform, false);
                boll.transform.position = new Vector3(bollardX[i], 0.42f, -51.4f);
                boll.transform.localScale = new Vector3(0.20f, 0.42f, 0.20f);
                boll.GetComponent<MeshRenderer>().sharedMaterial = poleMat;
                KnockableProp kp = boll.AddComponent<KnockableProp>();
                kp.Configure(0.24f, 2.2f);
            }
        }

        private void BuildSculptedStrip(string objName, float cx, float cz, float w, float d, int segX, int segZ, Material mat)
        {
            GameObject go = new GameObject(objName);
            go.transform.SetParent(transform, false);
            go.transform.position = new Vector3(cx, 0f, cz);

            Mesh mesh = new Mesh();
            mesh.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
            int cols = segX + 1;
            int rows = segZ + 1;
            Vector3[] verts = new Vector3[cols * rows];
            Vector2[] uvs = new Vector2[cols * rows];

            for (int r = 0; r < rows; r++)
            {
                float vz = ((float)r / segZ - 0.5f) * d;
                for (int c = 0; c < cols; c++)
                {
                    float vx = ((float)c / segX - 0.5f) * w;
                    float y = SampleTrackHeight(cx + vx, cz + vz) + 0.015f;
                    int idx = r * cols + c;
                    verts[idx] = new Vector3(vx, y, vz);
                    uvs[idx] = new Vector2((float)c / segX, (float)r / segZ);
                }
            }

            int[] tris = new int[segX * segZ * 6];
            int ti = 0;
            for (int r = 0; r < segZ; r++)
            {
                for (int c = 0; c < segX; c++)
                {
                    int a = r * cols + c;
                    int b = a + 1;
                    int c0 = a + cols;
                    int d0 = c0 + 1;
                    tris[ti++] = a; tris[ti++] = c0; tris[ti++] = b;
                    tris[ti++] = b; tris[ti++] = c0; tris[ti++] = d0;
                }
            }

            mesh.vertices = verts;
            mesh.uv = uvs;
            mesh.triangles = tris;
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();

            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            go.AddComponent<MeshRenderer>().sharedMaterial = mat;
            go.AddComponent<MeshCollider>().sharedMesh = mesh;
        }

        private void SpawnCone(string cName, Vector3 pos, Material mat)
        {
            GameObject cone = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            cone.name = cName;
            cone.transform.SetParent(transform, false);
            cone.transform.position = pos + new Vector3(0f, 0.36f, 0f);
            cone.transform.localScale = new Vector3(0.36f, 0.36f, 0.36f);
            cone.GetComponent<MeshRenderer>().sharedMaterial = mat;
            KnockableProp kp = cone.AddComponent<KnockableProp>();
            kp.Configure(0.36f, 0.65f);
        }

        private static Material MakeMat(Shader shader, Color col)
        {
            Material m = new Material(shader);
            if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", col);
            if (m.HasProperty("_Color")) m.SetColor("_Color", col);
            return m;
        }
    }
}
