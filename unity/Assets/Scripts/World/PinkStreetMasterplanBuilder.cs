using System.Collections.Generic;
using UnityEngine;

namespace AlbumExperimental.World
{
    /// <summary>
    /// Construtor 3D do Novo Mapa (Planta 2D -> 3D) na Edicao Unity — espelha 1-a-1
    /// web/shared/pink_street_masterplan.js:
    /// - 37 casas (1 Casa do Personagem Principal + 20 moradias 2..5F + 16 casas com garagem por baixo);
    /// - 1 apenas garagem inclinada no Patio Nordeste;
    /// - 4 bares e discotecas (Music Box R/C, Pensao Amor 3F, Elecuente, Tasca do Cais R/C);
    /// - 2 parques de estacionamento (Oeste junto a casa + Sul junto a avenida);
    /// - 9 barracas de bebida e comida no Grande Passadico Ribeirinho junto ao Rio Tejo;
    /// - Pink Street estreita pedonal, passagens amarelas em calcada e sistema fechado de estradas.
    /// </summary>
    public class PinkStreetMasterplanBuilder : MonoBehaviour
    {
        private const float WorldW = 840f;
        private const float WorldD = 860f;

        private static float ToX(float nx) => -WorldW * 0.5f + nx * WorldW;
        private static float ToZ(float ny) => -WorldD * 0.5f + ny * WorldD;

        private struct BlockDef
        {
            public string Name;
            public string Kind;
            public int Floors;
            public Vector2[] Poly;
            public Color Color;
        }

        private static Vector2[] RectN(float x1, float y1, float x2, float y2)
        {
            return new[]
            {
                new Vector2(ToX(x1), ToZ(y1)),
                new Vector2(ToX(x2), ToZ(y1)),
                new Vector2(ToX(x2), ToZ(y2)),
                new Vector2(ToX(x1), ToZ(y2))
            };
        }

        private static Vector2[] PolyN(params float[] coords)
        {
            int n = coords.Length / 2;
            Vector2[] pts = new Vector2[n];
            for (int i = 0; i < n; i++) pts[i] = new Vector2(ToX(coords[i * 2]), ToZ(coords[i * 2 + 1]));
            return pts;
        }

        private static Vector2[] RotRectN(float cx, float cy, float w, float h, float deg)
        {
            float rad = deg * Mathf.Deg2Rad;
            float ca = Mathf.Cos(rad), sa = Mathf.Sin(rad);
            float hw = w * 0.5f, hh = h * 0.5f;
            Vector2[] local = { new Vector2(-hw, -hh), new Vector2(hw, -hh), new Vector2(hw, hh), new Vector2(-hw, hh) };
            Vector2[] outPts = new Vector2[4];
            for (int i = 0; i < 4; i++)
            {
                float rx = cx + (local[i].x * ca - local[i].y * sa);
                float ry = cy + (local[i].x * sa + local[i].y * ca) * (WorldW / WorldD);
                outPts[i] = new Vector2(ToX(rx), ToZ(ry));
            }
            return outPts;
        }

        [ContextMenu("Construir Novo Mapa 3D (Planta 2D -> 3D)")]
        public void BuildMasterplan()
        {
            Shader lit = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
            Material baseMat = MakeMat(lit, new Color(0.23f, 0.25f, 0.30f));
            Material waterMat = MakeMat(lit, new Color(0.09f, 0.27f, 0.43f));
            Material boardMat = MakeMat(lit, new Color(0.77f, 0.64f, 0.45f));
            Material roadMat = MakeMat(lit, new Color(0.18f, 0.20f, 0.24f));
            Material pedMat = MakeMat(lit, new Color(0.83f, 0.76f, 0.48f));
            Material pinkMat = MakeMat(lit, new Color(0.80f, 0.29f, 0.54f));
            Material parkMat = MakeMat(lit, new Color(0.15f, 0.20f, 0.27f));
            Material kioskMat = MakeMat(lit, new Color(0.12f, 0.25f, 0.69f));

            // 1. Base + Rio Tejo + Passadico Ribeirinho
            GameObject ground = GameObject.CreatePrimitive(PrimitiveType.Cube);
            ground.name = "Masterplan_BaseChao";
            ground.transform.SetParent(transform, false);
            ground.transform.position = new Vector3(0f, -0.56f, 0f);
            ground.transform.localScale = new Vector3(1400f, 1f, 1400f);
            ground.GetComponent<MeshRenderer>().sharedMaterial = baseMat;

            GameObject water = GameObject.CreatePrimitive(PrimitiveType.Cube);
            water.name = "Masterplan_RioTejo";
            water.transform.SetParent(transform, false);
            water.transform.position = new Vector3(0f, -1.35f, ToZ(1f) + 240f);
            water.transform.localScale = new Vector3(1600f, 1f, 520f);
            water.GetComponent<MeshRenderer>().sharedMaterial = waterMat;

            BuildExtruded("Masterplan_Passadico", PolyN(0f, 0.725f, 0.86f, 0.725f, 1f, 0.99f, 0f, 0.99f), 0.04f, 0f, boardMat, true);

            // 2. Sistema fechado de estradas para carros
            Vector2[][] roads =
            {
                RectN(0.060f, 0.680f, 0.794f, 0.725f),
                RectN(0.065f, 0.552f, 0.794f, 0.592f),
                RectN(0.090f, 0.365f, 0.715f, 0.398f),
                RectN(0.058f, 0.450f, 0.090f, 0.685f),
                PolyN(0.058f, 0.450f, 0.132f, 0.365f, 0.185f, 0.398f, 0.090f, 0.488f),
                RectN(0.762f, 0.552f, 0.794f, 0.725f),
                PolyN(0.320f, 0.365f, 0.380f, 0.398f, 0.530f, 0.552f, 0.482f, 0.552f),
                RectN(0.205f, 0.448f, 0.435f, 0.492f),
                RotRectN(0.745f, 0.328f, 0.145f, 0.042f, -34f),
                PolyN(0.680f, 0.270f, 0.718f, 0.270f, 0.724f, 0.382f, 0.686f, 0.382f)
            };
            for (int i = 0; i < roads.Length; i++) BuildExtruded($"Estrada_{i + 1}", roads[i], 0.04f, 0.02f, roadMat, true);

            // 3. Passagens pedonais + Pink Street
            Vector2[][] peds =
            {
                RectN(0.128f, 0.185f, 0.168f, 0.365f), RectN(0.128f, 0.185f, 0.377f, 0.238f), RectN(0.336f, 0.185f, 0.377f, 0.365f),
                RectN(0.090f, 0.448f, 0.205f, 0.492f),
                RectN(0.530f, 0.398f, 0.568f, 0.552f), RectN(0.662f, 0.398f, 0.700f, 0.552f),
                RectN(0.250f, 0.592f, 0.282f, 0.680f), RectN(0.382f, 0.592f, 0.416f, 0.680f),
                RectN(0.532f, 0.592f, 0.568f, 0.680f), RectN(0.662f, 0.592f, 0.700f, 0.680f),
                RotRectN(0.752f, 0.165f, 0.088f, 0.036f, -34f), RotRectN(0.835f, 0.288f, 0.036f, 0.220f, -34f)
            };
            for (int i = 0; i < peds.Length; i++) BuildExtruded($"PassagemPedonal_{i + 1}", peds[i], 0.05f, 0.03f, pedMat, true);
            BuildExtruded("PinkStreet_Pedonal", RectN(0.430f, 0.448f, 0.780f, 0.492f), 0.06f, 0.03f, pinkMat, true);

            // 4. Todas as 53 estruturas da planta 2D (37 casas, 2 parques, 4 bares, 1 garagem, 9 barracas)
            List<BlockDef> blocks = new List<BlockDef>
            {
                new BlockDef { Name = "Casa_PersonagemPrincipal", Kind = "hero", Floors = 4, Poly = RectN(0.005f, 0.455f, 0.058f, 0.675f), Color = new Color(0.23f, 0.28f, 0.53f) },
                new BlockDef { Name = "Parque_Oeste", Kind = "parking", Floors = 0, Poly = PolyN(0.005f, 0.392f, 0.132f, 0.392f, 0.068f, 0.450f, 0.005f, 0.450f), Color = parkMat.color },
                new BlockDef { Name = "Parque_Sul_30x10", Kind = "parking", Floors = 0, Poly = RectN(0.568f, 0.630f, 0.662f, 0.682f), Color = parkMat.color },
                new BlockDef { Name = "Garagem_Videoclip_NE", Kind = "garage", Floors = 1, Poly = RotRectN(0.678f, 0.242f, 0.068f, 0.145f, -34f), Color = new Color(0.36f, 0.48f, 0.38f) },
                new BlockDef { Name = "Bar_MusicBox_RC", Kind = "bar", Floors = 1, Poly = PolyN(0.380f, 0.398f, 0.530f, 0.398f, 0.530f, 0.448f, 0.430f, 0.448f), Color = new Color(0.72f, 0.25f, 0.12f) },
                new BlockDef { Name = "Bar_PensaoAmor_3F", Kind = "bar", Floors = 3, Poly = PolyN(0.354f, 0.492f, 0.415f, 0.492f, 0.482f, 0.550f, 0.354f, 0.550f), Color = new Color(0.61f, 0.16f, 0.28f) },
                new BlockDef { Name = "Discoteca_Elecuente", Kind = "bar", Floors = 2, Poly = RotRectN(0.794f, 0.445f, 0.048f, 0.140f, -34f), Color = new Color(0.43f, 0.16f, 0.66f) },
                new BlockDef { Name = "TascaDoCais_RC", Kind = "bar", Floors = 1, Poly = RectN(0.794f, 0.555f, 0.854f, 0.712f), Color = new Color(0.06f, 0.46f, 0.43f) },
                // 16 Casas com garagem por baixo
                new BlockDef { Name = "CasaGaragem_NW1", Kind = "hg", Floors = 4, Poly = RectN(0.068f, 0.145f, 0.128f, 0.365f), Color = new Color(0.54f, 0.49f, 0.36f) },
                new BlockDef { Name = "CasaGaragem_NW2", Kind = "hg", Floors = 5, Poly = RectN(0.130f, 0.088f, 0.252f, 0.185f), Color = new Color(0.61f, 0.54f, 0.40f) },
                new BlockDef { Name = "CasaGaragem_NW3", Kind = "hg", Floors = 4, Poly = RectN(0.254f, 0.088f, 0.375f, 0.185f), Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "CasaGaragem_NW4", Kind = "hg", Floors = 4, Poly = RectN(0.377f, 0.145f, 0.435f, 0.365f), Color = new Color(0.54f, 0.49f, 0.36f) },
                new BlockDef { Name = "CasaGaragem_NW5", Kind = "hg", Floors = 3, Poly = RectN(0.168f, 0.238f, 0.252f, 0.365f), Color = new Color(0.62f, 0.57f, 0.44f) },
                new BlockDef { Name = "CasaGaragem_NW6", Kind = "hg", Floors = 3, Poly = RectN(0.254f, 0.238f, 0.336f, 0.365f), Color = new Color(0.54f, 0.58f, 0.46f) },
                new BlockDef { Name = "CasaGaragem_NC1", Kind = "hg", Floors = 4, Poly = RectN(0.518f, 0.245f, 0.602f, 0.365f), Color = new Color(0.55f, 0.51f, 0.42f) },
                new BlockDef { Name = "CasaGaragem_NE1", Kind = "hg", Floors = 4, Poly = RotRectN(0.735f, 0.095f, 0.125f, 0.056f, -34f), Color = new Color(0.59f, 0.52f, 0.38f) },
                new BlockDef { Name = "CasaGaragem_NE2", Kind = "hg", Floors = 5, Poly = RotRectN(0.808f, 0.162f, 0.056f, 0.082f, -34f), Color = new Color(0.51f, 0.47f, 0.36f) },
                new BlockDef { Name = "CasaGaragem_NE3", Kind = "hg", Floors = 4, Poly = RotRectN(0.858f, 0.258f, 0.056f, 0.082f, -34f), Color = new Color(0.60f, 0.55f, 0.43f) },
                new BlockDef { Name = "CasaGaragem_NE4", Kind = "hg", Floors = 3, Poly = RotRectN(0.914f, 0.354f, 0.056f, 0.082f, -34f), Color = new Color(0.49f, 0.52f, 0.41f) },
                new BlockDef { Name = "CasaGaragem_S1", Kind = "hg", Floors = 3, Poly = RectN(0.156f, 0.592f, 0.250f, 0.633f), Color = new Color(0.55f, 0.51f, 0.40f) },
                new BlockDef { Name = "CasaGaragem_S2", Kind = "hg", Floors = 4, Poly = RectN(0.282f, 0.592f, 0.382f, 0.633f), Color = new Color(0.61f, 0.54f, 0.40f) },
                new BlockDef { Name = "CasaGaragem_S3", Kind = "hg", Floors = 3, Poly = RectN(0.416f, 0.592f, 0.532f, 0.633f), Color = new Color(0.51f, 0.54f, 0.45f) },
                new BlockDef { Name = "CasaGaragem_S4", Kind = "hg", Floors = 4, Poly = RectN(0.568f, 0.592f, 0.662f, 0.633f), Color = new Color(0.58f, 0.50f, 0.38f) },
                new BlockDef { Name = "CasaGaragem_S5", Kind = "hg", Floors = 3, Poly = RectN(0.700f, 0.592f, 0.762f, 0.633f), Color = new Color(0.55f, 0.51f, 0.40f) },
                // 20 Moradias de 2 a 5 andares
                new BlockDef { Name = "Moradia_W1", Kind = "h", Floors = 3, Poly = RectN(0.005f, 0.345f, 0.090f, 0.390f), Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "Moradia_W2", Kind = "h", Floors = 4, Poly = RectN(0.005f, 0.678f, 0.122f, 0.720f), Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "Moradia_W3", Kind = "h", Floors = 3, Poly = RectN(0.090f, 0.492f, 0.118f, 0.625f), Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "Moradia_NC1", Kind = "h", Floors = 5, Poly = RectN(0.436f, 0.245f, 0.516f, 0.365f), Color = new Color(0.71f, 0.34f, 0.27f) },
                new BlockDef { Name = "Moradia_NC2", Kind = "h", Floors = 4, Poly = PolyN(0.604f, 0.245f, 0.652f, 0.245f, 0.695f, 0.365f, 0.604f, 0.365f), Color = new Color(0.76f, 0.42f, 0.32f) },
                new BlockDef { Name = "Moradia_NE1", Kind = "h", Floors = 3, Poly = RotRectN(0.752f, 0.245f, 0.044f, 0.072f, -34f), Color = new Color(0.69f, 0.33f, 0.26f) },
                new BlockDef { Name = "Moradia_NE2", Kind = "h", Floors = 3, Poly = RotRectN(0.818f, 0.365f, 0.044f, 0.072f, -34f), Color = new Color(0.75f, 0.39f, 0.30f) },
                new BlockDef { Name = "Moradia_C1", Kind = "h", Floors = 3, Poly = PolyN(0.188f, 0.398f, 0.258f, 0.398f, 0.258f, 0.448f, 0.125f, 0.448f), Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "Moradia_C2", Kind = "h", Floors = 4, Poly = PolyN(0.260f, 0.398f, 0.320f, 0.398f, 0.372f, 0.448f, 0.260f, 0.448f), Color = new Color(0.67f, 0.31f, 0.25f) },
                new BlockDef { Name = "Moradia_C3", Kind = "h", Floors = 5, Poly = RectN(0.568f, 0.398f, 0.662f, 0.448f), Color = new Color(0.74f, 0.37f, 0.28f) },
                new BlockDef { Name = "Moradia_C4", Kind = "h", Floors = 3, Poly = PolyN(0.700f, 0.398f, 0.730f, 0.398f, 0.760f, 0.448f, 0.700f, 0.448f), Color = new Color(0.79f, 0.45f, 0.34f) },
                new BlockDef { Name = "Moradia_C5", Kind = "h", Floors = 4, Poly = RectN(0.120f, 0.492f, 0.268f, 0.550f), Color = new Color(0.70f, 0.33f, 0.26f) },
                new BlockDef { Name = "Moradia_C6", Kind = "h", Floors = 2, Poly = RectN(0.270f, 0.492f, 0.352f, 0.550f), Color = new Color(0.78f, 0.44f, 0.33f) },
                new BlockDef { Name = "Moradia_C7", Kind = "h", Floors = 3, Poly = PolyN(0.484f, 0.492f, 0.530f, 0.492f, 0.530f, 0.550f), Color = new Color(0.66f, 0.30f, 0.24f) },
                new BlockDef { Name = "Moradia_C8", Kind = "h", Floors = 4, Poly = RectN(0.568f, 0.492f, 0.662f, 0.550f), Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "Moradia_C9", Kind = "h", Floors = 5, Poly = PolyN(0.700f, 0.492f, 0.785f, 0.492f, 0.818f, 0.550f, 0.700f, 0.550f), Color = new Color(0.77f, 0.41f, 0.31f) },
                new BlockDef { Name = "Moradia_S1", Kind = "h", Floors = 4, Poly = RectN(0.156f, 0.635f, 0.250f, 0.680f), Color = new Color(0.73f, 0.36f, 0.29f) },
                new BlockDef { Name = "Moradia_S2", Kind = "h", Floors = 3, Poly = RectN(0.282f, 0.635f, 0.382f, 0.680f), Color = new Color(0.78f, 0.45f, 0.33f) },
                new BlockDef { Name = "Moradia_S3", Kind = "h", Floors = 5, Poly = RectN(0.416f, 0.635f, 0.532f, 0.680f), Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "Moradia_S4", Kind = "h", Floors = 2, Poly = RectN(0.700f, 0.635f, 0.762f, 0.680f), Color = new Color(0.75f, 0.39f, 0.30f) },
                // 9 Barracas no Passadico
                new BlockDef { Name = "Barraca_1", Kind = "kiosk", Floors = 1, Poly = RectN(0.125f, 0.785f, 0.188f, 0.822f), Color = kioskMat.color },
                new BlockDef { Name = "Barraca_2", Kind = "kiosk", Floors = 1, Poly = RectN(0.195f, 0.785f, 0.258f, 0.822f), Color = kioskMat.color },
                new BlockDef { Name = "Barraca_3", Kind = "kiosk", Floors = 1, Poly = RectN(0.268f, 0.785f, 0.330f, 0.822f), Color = kioskMat.color },
                new BlockDef { Name = "Barraca_4", Kind = "kiosk", Floors = 1, Poly = RectN(0.340f, 0.825f, 0.372f, 0.905f), Color = kioskMat.color },
                new BlockDef { Name = "Barraca_5", Kind = "kiosk", Floors = 1, Poly = RectN(0.410f, 0.758f, 0.472f, 0.795f), Color = kioskMat.color },
                new BlockDef { Name = "Barraca_6", Kind = "kiosk", Floors = 1, Poly = RectN(0.445f, 0.830f, 0.508f, 0.868f), Color = kioskMat.color },
                new BlockDef { Name = "Barraca_7", Kind = "kiosk", Floors = 1, Poly = RectN(0.562f, 0.766f, 0.625f, 0.804f), Color = kioskMat.color },
                new BlockDef { Name = "Barraca_8", Kind = "kiosk", Floors = 1, Poly = RectN(0.640f, 0.766f, 0.702f, 0.804f), Color = kioskMat.color },
                new BlockDef { Name = "Barraca_9", Kind = "kiosk", Floors = 1, Poly = RectN(0.720f, 0.766f, 0.784f, 0.804f), Color = kioskMat.color }
            };

            for (int i = 0; i < blocks.Count; i++)
            {
                BlockDef b = blocks[i];
                if (b.Kind == "parking")
                {
                    BuildExtruded(b.Name, b.Poly, 0.06f, 0.02f, parkMat, false);
                }
                else if (b.Kind == "kiosk")
                {
                    BuildExtruded(b.Name, b.Poly, 2.8f, 0.04f, kioskMat, true);
                }
                else
                {
                    float h = b.Kind == "garage" ? 4.4f : (b.Floors <= 1 ? 4.0f : (0.8f + b.Floors * 3.2f));
                    BuildExtruded(b.Name, b.Poly, h, 0f, MakeMat(lit, b.Color), true);
                }
            }
        }

        private void BuildExtruded(string objName, Vector2[] poly, float height, float y0, Material mat, bool addCollider)
        {
            if (poly == null || poly.Length < 3) return;
            GameObject go = new GameObject(objName);
            go.transform.SetParent(transform, false);

            int n = poly.Length;
            List<Vector3> verts = new List<Vector3>();
            List<int> tris = new List<int>();

            // Topo (fan simples para poligonos convexos)
            for (int i = 0; i < n; i++) verts.Add(new Vector3(poly[i].x, y0 + height, poly[i].y));
            for (int i = 1; i < n - 1; i++) { tris.Add(0); tris.Add(i); tris.Add(i + 1); }

            // Paredes laterais
            for (int i = 0; i < n; i++)
            {
                Vector2 a = poly[i];
                Vector2 b = poly[(i + 1) % n];
                int bi = verts.Count;
                verts.Add(new Vector3(a.x, y0, a.y));
                verts.Add(new Vector3(b.x, y0, b.y));
                verts.Add(new Vector3(b.x, y0 + height, b.y));
                verts.Add(new Vector3(a.x, y0 + height, a.y));
                tris.Add(bi); tris.Add(bi + 2); tris.Add(bi + 1);
                tris.Add(bi); tris.Add(bi + 3); tris.Add(bi + 2);
            }

            Mesh m = new Mesh();
            m.SetVertices(verts);
            m.SetTriangles(tris, 0);
            m.RecalculateNormals();
            m.RecalculateBounds();
            go.AddComponent<MeshFilter>().sharedMesh = m;
            go.AddComponent<MeshRenderer>().sharedMaterial = mat;
            if (addCollider) go.AddComponent<MeshCollider>().sharedMesh = m;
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
