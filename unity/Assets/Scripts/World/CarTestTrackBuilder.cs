using UnityEngine;

namespace AlbumExperimental.World
{
    /// <summary>
    /// Pista Completa de Testes Automovel na Edicao Unity — espelha 1-a-1 as Zonas 5 e 6 do Sandbox Web:
    ///  1. Reta Norte: Slalom de Viragem Rapida (cones + corretores)
    ///  2. Reta Este: 6 Lombas Sequenciais (0.38m) + 3 Grandes Altos e Baixos / Montanha-Russa (1.55m)
    ///  3. Reta Sul: Costela de Vaca alternada Esq/Dir + Rampa Mesa (2.10m) + Salto Livre (1.75m)
    ///  4. Reta Oeste: Chicane em S + Circulo de Viragem / Skidpad com travao de mao
    ///  5. Zona 6 (Super-Oval de Velocidade · 740m/volta): 2 retas de 156m + 2 curvas inclinadas (bankH 4.8m),
    ///     muro exterior continuo 360 graus, portico de meta, boxes com cones derrubaveis e postes destrutiveis.
    /// Todas as malhas incluem MeshCollider fiel para a fisica 4-rodas de ArcadeCarPhysics.cs!
    /// </summary>
    public class CarTestTrackBuilder : MonoBehaviour
    {
        public const float OvalCx = 260f;
        public const float OvalCz = 17f;
        public const float OvalHalfS = 78f;
        public const float OvalRad = 68f;
        public const float OvalHalfW = 12.5f;
        public const float OvalBankH = 4.8f;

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

            // Zona 6: Super-Oval de Alta Velocidade com curvas inclinadas (espelha 1-a-1 o Sandbox Web)
            if (x > 130f)
            {
                float zSpine = Mathf.Clamp(z, OvalCz - OvalHalfS, OvalCz + OvalHalfS);
                float dx = x - OvalCx;
                float dz = z - zSpine;
                float dist = Mathf.Sqrt(dx * dx + dz * dz);
                float dr = dist - OvalRad;
                if (dr > -OvalHalfW && dr <= OvalHalfW + 3.0f)
                {
                    float zOff = Mathf.Abs(z - OvalCz);
                    float bankBlend = Smooth01((zOff - (OvalHalfS - 18f)) / 36f);
                    float u = Mathf.Clamp01((dr + OvalHalfW) / (2f * OvalHalfW));
                    h = Mathf.Max(h, OvalBankH * bankBlend * Mathf.Pow(u, 1.28f));
                }
                return h;
            }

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

            // Base plana alargada que abrange a Zona 5 e o Super-Oval da Zona 6
            GameObject ground = GameObject.CreatePrimitive(PrimitiveType.Cube);
            ground.name = "PistaBase_Plano";
            ground.transform.SetParent(transform, false);
            ground.transform.position = new Vector3(140f, -0.5f, 17f);
            ground.transform.localScale = new Vector3(700f, 1f, 520f);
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

            // Zona 6: Super-Oval de Alta Velocidade (740m/volta com curvas inclinadas e muro 360 graus)
            BuildBankedSpeedwayOval(lit, surfaceMat, coneMat, redMat, whiteMat, poleMat, bulbMat);
        }

        private static void SampleOvalSpine(float t01, out Vector2 pos, out Vector2 tan, out Vector2 outNormal, out float bankBlend)
        {
            float straightLen = OvalHalfS * 2f;
            float turnLen = Mathf.PI * OvalRad;
            float totalLen = 2f * straightLen + 2f * turnLen;
            float s = ((t01 % 1f) + 1f) % 1f * totalLen;

            if (s < straightLen)
            {
                float z = (OvalCz + OvalHalfS) - s;
                pos = new Vector2(OvalCx - OvalRad, z);
                tan = new Vector2(0f, -1f);
                outNormal = new Vector2(-1f, 0f);
            }
            else if (s < straightLen + turnLen)
            {
                float a = Mathf.PI * (s - straightLen) / turnLen; // 0 (Oeste) -> PI (Este) pelo Norte (-Z)
                float nx = -Mathf.Cos(a);
                float nz = -Mathf.Sin(a);
                pos = new Vector2(OvalCx + nx * OvalRad, (OvalCz - OvalHalfS) + nz * OvalRad);
                tan = new Vector2(Mathf.Sin(a), -Mathf.Cos(a));
                outNormal = new Vector2(nx, nz);
            }
            else if (s < 2f * straightLen + turnLen)
            {
                float u = s - (straightLen + turnLen);
                float z = (OvalCz - OvalHalfS) + u;
                pos = new Vector2(OvalCx + OvalRad, z);
                tan = new Vector2(0f, 1f);
                outNormal = new Vector2(1f, 0f);
            }
            else
            {
                float a = Mathf.PI * (s - (2f * straightLen + turnLen)) / turnLen; // 0 (Este) -> PI (Oeste) pelo Sul (+Z)
                float nx = Mathf.Cos(a);
                float nz = Mathf.Sin(a);
                pos = new Vector2(OvalCx + nx * OvalRad, (OvalCz + OvalHalfS) + nz * OvalRad);
                tan = new Vector2(-Mathf.Sin(a), Mathf.Cos(a));
                outNormal = new Vector2(nx, nz);
            }

            float zOff = Mathf.Abs(pos.y - OvalCz);
            float c = Mathf.Clamp01((zOff - (OvalHalfS - 18f)) / 36f);
            bankBlend = c * c * (3f - 2f * c);
        }

        private void BuildBankedSpeedwayOval(
            Shader lit,
            Material trackMat,
            Material coneMat,
            Material redMat,
            Material whiteMat,
            Material poleMat,
            Material bulbMat)
        {
            GameObject ovalRoot = new GameObject("Zona6_SuperOvalVelocidade");
            ovalRoot.transform.SetParent(transform, false);

            Material turfMat = MakeMat(lit, new Color(0.18f, 0.37f, 0.17f));
            Material concreteMat = MakeMat(lit, new Color(0.76f, 0.78f, 0.81f));
            Material gantryMat = MakeMat(lit, new Color(0.11f, 0.13f, 0.18f));
            Material yellowMat = MakeMat(lit, new Color(0.95f, 0.72f, 0.04f));
            Material darkSteelMat = MakeMat(lit, new Color(0.22f, 0.25f, 0.30f));

            // 1. Relvado central (infield) sem z-fighting (y = 0.015)
            float infieldRad = OvalRad - OvalHalfW - 0.8f;
            GameObject turfMid = GameObject.CreatePrimitive(PrimitiveType.Cube);
            turfMid.name = "Oval_Relvado_Centro";
            turfMid.transform.SetParent(ovalRoot.transform, false);
            turfMid.transform.position = new Vector3(OvalCx, -0.02f, OvalCz);
            turfMid.transform.localScale = new Vector3(infieldRad * 2f, 0.07f, OvalHalfS * 2f);
            turfMid.GetComponent<MeshRenderer>().sharedMaterial = turfMat;

            for (int side = -1; side <= 1; side += 2)
            {
                GameObject cap = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                cap.name = side < 0 ? "Oval_Relvado_Norte" : "Oval_Relvado_Sul";
                cap.transform.SetParent(ovalRoot.transform, false);
                cap.transform.position = new Vector3(OvalCx, -0.02f, OvalCz + side * OvalHalfS);
                cap.transform.localScale = new Vector3(infieldRad * 2f, 0.035f, infieldRad * 2f);
                cap.GetComponent<MeshRenderer>().sharedMaterial = turfMat;
            }

            // 2. Malha 3D esculpida da pista oval com curvas inclinadas + MeshCollider fiel
            const int rings = 160;
            const int strips = 10;
            int cols = strips + 1;
            int rows = rings + 1;
            Vector3[] verts = new Vector3[rows * cols];
            Vector2[] uvs = new Vector2[rows * cols];
            int[] tris = new int[rings * strips * 6];

            for (int r = 0; r <= rings; r++)
            {
                float t01 = (float)r / rings;
                SampleOvalSpine(t01, out Vector2 pos, out _, out Vector2 outN, out float bankBlend);
                for (int s = 0; s <= strips; s++)
                {
                    float u = (float)s / strips;
                    float lateral = -OvalHalfW + u * (2f * OvalHalfW);
                    float vx = pos.x + outN.x * lateral;
                    float vz = pos.y + outN.y * lateral;
                    float vy = 0.03f + OvalBankH * bankBlend * Mathf.Pow(u, 1.28f);
                    int idx = r * cols + s;
                    verts[idx] = new Vector3(vx, vy, vz);
                    uvs[idx] = new Vector2(u * 4f, t01 * 48f);
                }
            }

            int ti = 0;
            for (int r = 0; r < rings; r++)
            {
                for (int s = 0; s < strips; s++)
                {
                    int a = r * cols + s;
                    int b = (r + 1) * cols + s;
                    int c = a + 1;
                    int d = b + 1;
                    tris[ti++] = a; tris[ti++] = b; tris[ti++] = c;
                    tris[ti++] = b; tris[ti++] = d; tris[ti++] = c;
                }
            }

            Mesh trackMesh = new Mesh();
            trackMesh.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
            trackMesh.vertices = verts;
            trackMesh.uv = uvs;
            trackMesh.triangles = tris;
            trackMesh.RecalculateNormals();
            trackMesh.RecalculateBounds();

            GameObject trackGo = new GameObject("Oval_PistaInclinada_Mesh");
            trackGo.transform.SetParent(ovalRoot.transform, false);
            trackGo.AddComponent<MeshFilter>().sharedMesh = trackMesh;
            trackGo.AddComponent<MeshRenderer>().sharedMaterial = trackMat;
            trackGo.AddComponent<MeshCollider>().sharedMesh = trackMesh;

            // 3. Muro exterior continuo em betao (360 graus) com MeshCollider para deslize seguro em curva!
            int wVertsPerRing = 4; // 0=base interna, 1=topo interno, 2=topo externo, 3=base externa
            Vector3[] wVerts = new Vector3[(rings + 1) * wVertsPerRing];
            Vector2[] wUvs = new Vector2[(rings + 1) * wVertsPerRing];
            int[] wTris = new int[rings * 18]; // 3 faces (interna, topo, externa) x 2 tris x 3 indices

            const float wallThick = 1.05f;
            const float wallExtraH = 1.55f;
            for (int r = 0; r <= rings; r++)
            {
                float t01 = (float)r / rings;
                SampleOvalSpine(t01, out Vector2 pos, out _, out Vector2 outN, out float bankBlend);
                float topY = 0.03f + OvalBankH * bankBlend + wallExtraH;
                float ix = pos.x + outN.x * (OvalHalfW + 0.05f);
                float iz = pos.y + outN.y * (OvalHalfW + 0.05f);
                float ox = pos.x + outN.x * (OvalHalfW + 0.05f + wallThick);
                float oz = pos.y + outN.y * (OvalHalfW + 0.05f + wallThick);

                int baseIdx = r * wVertsPerRing;
                wVerts[baseIdx + 0] = new Vector3(ix, 0f, iz);
                wVerts[baseIdx + 1] = new Vector3(ix, topY, iz);
                wVerts[baseIdx + 2] = new Vector3(ox, topY, oz);
                wVerts[baseIdx + 3] = new Vector3(ox, 0f, oz);

                wUvs[baseIdx + 0] = new Vector2(t01 * 80f, 0f);
                wUvs[baseIdx + 1] = new Vector2(t01 * 80f, 1f);
                wUvs[baseIdx + 2] = new Vector2(t01 * 80f, 1.3f);
                wUvs[baseIdx + 3] = new Vector2(t01 * 80f, 2.3f);
            }

            int wti = 0;
            for (int r = 0; r < rings; r++)
            {
                int a0 = r * wVertsPerRing;
                int b0 = (r + 1) * wVertsPerRing;

                // Face interna (normal apontada para dentro da pista: -outN)
                wTris[wti++] = a0 + 0; wTris[wti++] = b0 + 0; wTris[wti++] = a0 + 1;
                wTris[wti++] = b0 + 0; wTris[wti++] = b0 + 1; wTris[wti++] = a0 + 1;

                // Topo do muro (normal +Y)
                wTris[wti++] = a0 + 1; wTris[wti++] = b0 + 1; wTris[wti++] = a0 + 2;
                wTris[wti++] = b0 + 1; wTris[wti++] = b0 + 2; wTris[wti++] = a0 + 2;

                // Face externa (normal apontada para fora: +outN)
                wTris[wti++] = a0 + 2; wTris[wti++] = b0 + 2; wTris[wti++] = a0 + 3;
                wTris[wti++] = b0 + 2; wTris[wti++] = b0 + 3; wTris[wti++] = a0 + 3;
            }

            Mesh wallMesh = new Mesh();
            wallMesh.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
            wallMesh.vertices = wVerts;
            wallMesh.uv = wUvs;
            wallMesh.triangles = wTris;
            wallMesh.RecalculateNormals();
            wallMesh.RecalculateBounds();

            GameObject wallGo = new GameObject("Oval_MuroExterior_360");
            wallGo.transform.SetParent(ovalRoot.transform, false);
            wallGo.AddComponent<MeshFilter>().sharedMesh = wallMesh;
            wallGo.AddComponent<MeshRenderer>().sharedMaterial = concreteMat;
            wallGo.AddComponent<MeshCollider>().sharedMesh = wallMesh;

            // 4. Portico de Meta + linha xadrez na reta Oeste (x = 192, z = 17)
            float startX = OvalCx - OvalRad;
            for (int side = -1; side <= 1; side += 2)
            {
                GameObject pillar = GameObject.CreatePrimitive(PrimitiveType.Cube);
                pillar.name = side < 0 ? "Oval_Portico_PilarEsq" : "Oval_Portico_PilarDir";
                pillar.transform.SetParent(ovalRoot.transform, false);
                pillar.transform.position = new Vector3(startX + side * (OvalHalfW + 1.1f), 4.6f, OvalCz);
                pillar.transform.localScale = new Vector3(0.95f, 9.2f, 0.95f);
                pillar.GetComponent<MeshRenderer>().sharedMaterial = gantryMat;
            }
            GameObject beam = GameObject.CreatePrimitive(PrimitiveType.Cube);
            beam.name = "Oval_Portico_VigaMeta";
            beam.transform.SetParent(ovalRoot.transform, false);
            beam.transform.position = new Vector3(startX, 8.8f, OvalCz);
            beam.transform.localScale = new Vector3(OvalHalfW * 2f + 3.2f, 1.55f, 1.25f);
            beam.GetComponent<MeshRenderer>().sharedMaterial = gantryMat;

            GameObject stripe = GameObject.CreatePrimitive(PrimitiveType.Cube);
            stripe.name = "Oval_Portico_FaixaAmarela";
            stripe.transform.SetParent(ovalRoot.transform, false);
            stripe.transform.position = new Vector3(startX, 8.8f, OvalCz + 0.64f);
            stripe.transform.localScale = new Vector3(OvalHalfW * 2f + 2.2f, 0.42f, 0.06f);
            stripe.GetComponent<MeshRenderer>().sharedMaterial = yellowMat;

            for (int c = 0; c < 12; c++)
            {
                GameObject sq = GameObject.CreatePrimitive(PrimitiveType.Cube);
                sq.name = $"Oval_Meta_Xadrez_{c + 1}";
                sq.transform.SetParent(ovalRoot.transform, false);
                float cellW = (OvalHalfW * 2f - 1.2f) / 12f;
                sq.transform.position = new Vector3(startX - OvalHalfW + 0.6f + (c + 0.5f) * cellW, 0.045f, OvalCz);
                sq.transform.localScale = new Vector3(cellW, 0.02f, 1.8f);
                sq.GetComponent<MeshRenderer>().sharedMaterial = (c % 2 == 0) ? whiteMat : gantryMat;
            }

            // 5. Via de boxes com 9 cones derrubaveis + 8 postes destrutiveis no interior da reta
            for (int i = 0; i < 9; i++)
            {
                float pz = OvalCz - 32f + i * 8f;
                SpawnCone($"Oval_Cone_Boxes_{i + 1}", new Vector3(startX + OvalHalfW + 4.0f, 0f, pz), coneMat);
            }

            float[] lampZ = { OvalCz - 56f, OvalCz - 24f, OvalCz + 24f, OvalCz + 56f };
            for (int i = 0; i < lampZ.Length; i++)
            {
                ProgressiveDestructiblePole.CreateModularLampPost(
                    ovalRoot.transform, $"Oval_Poste_Oeste_{i + 1}", new Vector3(startX + OvalHalfW + 7.2f, 0f, lampZ[i]), 6.8f, poleMat, bulbMat, false, false);
                ProgressiveDestructiblePole.CreateModularLampPost(
                    ovalRoot.transform, $"Oval_Poste_Este_{i + 1}", new Vector3(OvalCx + OvalRad - OvalHalfW - 6.5f, 0f, lampZ[i]), 6.8f, poleMat, bulbMat, false, false);
            }

            // 6. Bancada principal (6 degraus) + 4 torres de holofotes no estadio
            float standX = startX - OvalHalfW - 11.5f;
            for (int tier = 0; tier < 6; tier++)
            {
                GameObject row = GameObject.CreatePrimitive(PrimitiveType.Cube);
                row.name = $"Oval_Bancada_Fila_{tier + 1}";
                row.transform.SetParent(ovalRoot.transform, false);
                row.transform.position = new Vector3(standX - tier * 1.45f, 0.9f + tier * 1.05f, OvalCz);
                row.transform.localScale = new Vector3(1.4f, 0.85f, 76f);
                row.GetComponent<MeshRenderer>().sharedMaterial = (tier % 2 == 0) ? concreteMat : redMat;
            }
            GameObject roof = GameObject.CreatePrimitive(PrimitiveType.Cube);
            roof.name = "Oval_Bancada_Cobertura";
            roof.transform.SetParent(ovalRoot.transform, false);
            roof.transform.position = new Vector3(standX - 3.6f, 9.6f, OvalCz);
            roof.transform.localScale = new Vector3(11.5f, 0.45f, 78f);
            roof.GetComponent<MeshRenderer>().sharedMaterial = darkSteelMat;

            Vector2[] towerPts =
            {
                new Vector2(OvalCx - 34f, OvalCz - OvalHalfS - 8f),
                new Vector2(OvalCx + 34f, OvalCz - OvalHalfS - 8f),
                new Vector2(OvalCx - 34f, OvalCz + OvalHalfS + 8f),
                new Vector2(OvalCx + 34f, OvalCz + OvalHalfS + 8f)
            };
            for (int i = 0; i < towerPts.Length; i++)
            {
                GameObject mast = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                mast.name = $"Oval_TorreHolofote_{i + 1}";
                mast.transform.SetParent(ovalRoot.transform, false);
                mast.transform.position = new Vector3(towerPts[i].x, 12f, towerPts[i].y);
                mast.transform.localScale = new Vector3(0.7f, 12f, 0.7f);
                mast.GetComponent<MeshRenderer>().sharedMaterial = darkSteelMat;

                GameObject head = GameObject.CreatePrimitive(PrimitiveType.Cube);
                head.name = $"Oval_Holofote_Foco_{i + 1}";
                head.transform.SetParent(ovalRoot.transform, false);
                head.transform.position = new Vector3(towerPts[i].x, 24.4f, towerPts[i].y);
                head.transform.localScale = new Vector3(4.6f, 1.8f, 1.2f);
                head.GetComponent<MeshRenderer>().sharedMaterial = bulbMat;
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
