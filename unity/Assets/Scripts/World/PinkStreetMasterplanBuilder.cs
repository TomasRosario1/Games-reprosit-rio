using System.Collections.Generic;
using UnityEngine;

namespace AlbumExperimental.World
{
    /// <summary>
    /// Construtor 3D do Mapa Principal Oficial (Planta Vetorial Exata do PDF -> 3D, 880.4m x 644.0m)
    /// Espelha 1-para-1 web/shared/pink_street_masterplan.js (escala isotropica 1m/pt, Parque Sul 30x10):
    /// - 54 estruturas exatas encostadas parede-a-parede aos vizinhos (0m folga):
    ///     * 1 Casa de Nero (1.o Direito, azul-roxo Oeste)
    ///     * 20 Moradias de 2 a 5 andares (vermelho)
    ///     * 17 Casas com garagem por baixo (verde escuro)
    ///     * 1 Apenas garagem (verde claro — Garagem do Videoclip inclinada 33.75 deg)
    ///     * 4 Bares e Discotecas (Music Box R/C, Pensao Amor 3F, Elecuente 33.75 deg, Tasca do Cais R/C)
    ///     * 2 Parques de estacionamento (Parque Oeste + Parque Sul 30x10 = 300 carros)
    ///     * 9 Barracas de bebida e comida no Grande Passadico Ribeirinho junto ao Rio Tejo
    /// - Estradas principais de 28m, Pink Street e passagens amarelas com juntas continuas sem frestas.
    /// </summary>
    public class PinkStreetMasterplanBuilder : MonoBehaviour
    {
        private const float WorldW = 880.4f;
        private const float WorldD = 644.0f;

        private struct BlockDef
        {
            public string Name;
            public string Kind;
            public int Floors;
            public Vector2[] Poly;
            public Color Color;
            public string Street;
            public int DoorEdge;
            public int[] DoorNums;
            public float[] DoorTs;
        }

        private struct StreetSignDef
        {
            public string Title;
            public string Sub;
            public string BuildingId;
            public int Edge;
            public float T;
        }

        private struct StrokeDef
        {
            public float Width;
            public bool Closed;
            public int[] SegLanes;
            public float[] SegY;
            public Vector2[] Pts;
        }

        [ContextMenu("Construir Mapa Principal 3D Exato (PDF 2D -> 3D)")]
        public void BuildMasterplan()
        {
            Shader lit = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
            Material baseMat = MakeMat(lit, new Color(0.16f, 0.18f, 0.22f));
            Material waterMat = MakeMat(lit, new Color(0.08f, 0.24f, 0.39f));
            Material boardMat = MakeMat(lit, new Color(0.72f, 0.59f, 0.41f));
            Material roadMat = MakeMat(lit, new Color(0.18f, 0.20f, 0.24f));
            Material pedMat = MakeMat(lit, new Color(0.78f, 0.71f, 0.44f));
            Material pinkMat = MakeMat(lit, new Color(0.80f, 0.29f, 0.54f));
            Material parkMat = MakeTexturedMat(lit, MakeParkingStallTexture());
            Material kioskMat = MakeMat(lit, new Color(0.12f, 0.25f, 0.69f));

            // 1. Plataforma da Peninsula (X [-476.5..+441.5], Z [-318..+164.5]) + Grande Estuario do Rio Tejo a envolver Sul, Oeste e Este!
            GameObject ground = GameObject.CreatePrimitive(PrimitiveType.Cube);
            ground.name = "Masterplan_BasePeninsula";
            ground.transform.SetParent(transform, false);
            ground.transform.position = new Vector3(-17.5f, -0.55f, -76.75f);
            ground.transform.localScale = new Vector3(918f, 1f, 483f);
            ground.GetComponent<MeshRenderer>().sharedMaterial = baseMat;

            GameObject water = GameObject.CreatePrimitive(PrimitiveType.Cube);
            water.name = "Masterplan_RioTejo";
            water.transform.SetParent(transform, false);
            water.transform.position = new Vector3(0f, -2.35f, 580f);
            water.transform.localScale = new Vector3(3800f, 1f, 2800f);
            water.GetComponent<MeshRenderer>().sharedMaterial = waterMat;

            Vector2[] boardwalkPoly =
            {
                new Vector2(-334.38f, 164.31f), new Vector2(-440.19f, 321.99f),
                new Vector2(440.19f, 321.99f),  new Vector2(311.63f, 164.31f)
            };
            BuildExtruded("Masterplan_Passadico", boardwalkPoly, 0.04f, 0f, boardMat, true);

            // Barreira fisica do Cais + Cais das Colunas + muralhas da Peninsula + Cacilheiro + Ponte 25 de Abril + Cristo Rei!
            BuildPeninsulaAndTejoHorizon(lit);

            // 2. Estradas Principais para Carros com MARCAÇÕES DE DOIS SENTIDOS (4 vias no Cais Sul / 2 vias no resto!)
            Material road2Mat = MakeTexturedMat(lit, MakeMarkedRoadTexture(2));
            Material road4Mat = MakeTexturedMat(lit, MakeMarkedRoadTexture(4));
            StrokeDef[] roadStrokes =
            {
                new StrokeDef { Width = 28f, Closed = false, SegLanes = new[] { 2 },          SegY = new[] { 0.046f },                           Pts = new[] { new Vector2(-154.58f, -70.96f), new Vector2(28.79f, 67.93f) } },
                new StrokeDef { Width = 28f, Closed = false, SegLanes = new[] { 2 },          SegY = new[] { 0.041f },                           Pts = new[] { new Vector2(-258.52f, -6.57f), new Vector2(-69.57f, -6.57f) } },
                new StrokeDef { Width = 28f, Closed = false, SegLanes = new[] { 2, 2 },       SegY = new[] { 0.046f, 0.058f },                   Pts = new[] { new Vector2(270.90f, -125.55f), new Vector2(172.22f, -70.96f), new Vector2(-359.73f, -70.96f) } },
                new StrokeDef { Width = 28f, Closed = true,  SegLanes = new[] { 4, 2, 2, 2 }, SegY = new[] { 0.058f, 0.052f, 0.058f, 0.052f },   Pts = new[] { new Vector2(-318.88f, 152.35f), new Vector2(244.84f, 152.35f), new Vector2(244.84f, 67.93f), new Vector2(-318.88f, 67.93f) } },
                new StrokeDef { Width = 28f, Closed = false, SegLanes = new[] { 2, 2, 2 },    SegY = new[] { 0.046f, 0.052f, 0.046f },           Pts = new[] { new Vector2(-274.40f, -66.42f), new Vector2(-372.44f, -8.32f), new Vector2(-372.44f, 112.41f), new Vector2(-318.88f, 112.41f) } }
            };
            for (int i = 0; i < roadStrokes.Length; i++) BuildMarkedRoadRibbon($"Estrada_{i + 1}", roadStrokes[i], 0.052f, road2Mat, road4Mat);

            // Tampas lisas de asfalto nos 7 cantos/curvas reais (y = 0.064 — zero z-fighting em cruzamentos obliquos!)
            Vector2[] junctions =
            {
                new Vector2(-318.88f, 152.35f), new Vector2(244.84f, 152.35f), new Vector2(244.84f, 67.93f), new Vector2(-318.88f, 67.93f),
                new Vector2(-372.44f, 112.41f), new Vector2(-372.44f, -8.32f), new Vector2(172.22f, -70.96f)
            };
            for (int ji = 0; ji < junctions.Length; ji++)
            {
                Vector2[] cap = new Vector2[16];
                for (int k = 0; k < 16; k++)
                {
                    float ang = (k / 16f) * Mathf.PI * 2f;
                    cap[k] = new Vector2(junctions[ji].x + Mathf.Cos(ang) * 14f, junctions[ji].y + Mathf.Sin(ang) * 14f);
                }
                BuildExtruded($"Cruzamento_{ji + 1}", cap, 0.02f, 0.044f, roadMat, false);
            }

            // 3. Passagens Pedonais em Calcada (Amarelo abaixo das estradas) + Pink Street (Rosa acima)
            StrokeDef[] pedStrokes =
            {
                new StrokeDef { Width = 28f, Closed = false, Pts = new[] { new Vector2(183.06f, -185.44f), new Vector2(230.45f, -215.79f), new Vector2(339.92f, -49.15f), new Vector2(295.20f, -18.01f) } },
                new StrokeDef { Width = 28f, Closed = false, Pts = new[] { new Vector2(-308.83f, -82.43f), new Vector2(-308.83f, -176.66f), new Vector2(-129.16f, -176.66f), new Vector2(-129.16f, -82.43f) } },
                new StrokeDef { Width = 28f, Closed = false, Pts = new[] { new Vector2(-258.52f, -6.57f), new Vector2(-359.73f, -6.57f) } },
                new StrokeDef { Width = 28f, Closed = false, Pts = new[] { new Vector2(-207.42f, 74.88f), new Vector2(-207.42f, 152.35f) } },
                new StrokeDef { Width = 28f, Closed = false, Pts = new[] { new Vector2(-89.83f, 74.88f), new Vector2(-89.83f, 152.35f) } },
                new StrokeDef { Width = 28f, Closed = false, Pts = new[] { new Vector2(43.12f, 73.67f), new Vector2(43.12f, 151.15f) } },
                new StrokeDef { Width = 28f, Closed = false, Pts = new[] { new Vector2(160.70f, 73.67f), new Vector2(160.70f, 151.15f) } },
                new StrokeDef { Width = 28f, Closed = false, Pts = new[] { new Vector2(160.70f, -78.99f), new Vector2(160.70f, 74.89f) } },
                new StrokeDef { Width = 28f, Closed = false, Pts = new[] { new Vector2(43.12f, -72.61f), new Vector2(43.12f, 70.90f) } }
            };
            for (int i = 0; i < pedStrokes.Length; i++) BuildStrokeRibbon($"PassagemPedonal_{i + 1}", pedStrokes[i], 0.03f, 0.02f, pedMat);

            // Pink Street por baixo das estradas de carros (topo em y = 0.036 < estradas y = 0.048) para a estrada ficar sempre por cima!
            StrokeDef pinkStroke = new StrokeDef { Width = 28f, Closed = false, Pts = new[] { new Vector2(-66.0f, -6.57f), new Vector2(244.84f, -6.57f) } };
            BuildStrokeRibbon("PinkStreet_Pedonal", pinkStroke, 0.02f, 0.016f, pinkMat);

            // Pinos fisicos anti-carros (pilaretes de ferro c/ faixa dourada) nas 5 entradas da Pink Street
            BuildPinkStreetBollards(lit);

            // 4. Todas as 55 estruturas alinhadas por fila e com 0m invasao nas estradas (espelho 1-para-1 da Web!)
            List<BlockDef> blocks = new List<BlockDef>
            {
                // 9 Barracas no Passadico
                new BlockDef { Name = "k_1", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(-327.8f, 239.37f), new Vector2(-274.4f, 239.37f), new Vector2(-274.4f, 215.42f), new Vector2(-327.8f, 215.42f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_2", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(-202.43f, 239.97f), new Vector2(-149.03f, 239.97f), new Vector2(-149.03f, 216.01f), new Vector2(-202.43f, 216.01f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_3", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(-77.6f, 218.61f), new Vector2(-24.21f, 218.61f), new Vector2(-24.21f, 194.66f), new Vector2(-77.6f, 194.66f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_4", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(197.09f, 225.8f), new Vector2(250.49f, 225.8f), new Vector2(250.49f, 201.84f), new Vector2(197.09f, 201.84f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_5", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(125.22f, 224.2f), new Vector2(178.62f, 224.2f), new Vector2(178.62f, 200.24f), new Vector2(125.22f, 200.24f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_6", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(55.75f, 224.2f), new Vector2(109.15f, 224.2f), new Vector2(109.15f, 200.24f), new Vector2(55.75f, 200.24f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_7", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(-45.94f, 269.72f), new Vector2(7.46f, 269.72f), new Vector2(7.46f, 245.76f), new Vector2(-45.94f, 245.76f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_8", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(-266.31f, 239.97f), new Vector2(-212.91f, 239.97f), new Vector2(-212.91f, 216.01f), new Vector2(-266.31f, 216.01f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_9", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(-137.94f, 297.82f), new Vector2(-113.99f, 297.82f), new Vector2(-113.99f, 244.42f), new Vector2(-137.94f, 244.42f) }, Color = kioskMat.color },

                // 1 Casa do Personagem Principal + Casa Canto Oeste + 2 Parques
                new BlockDef { Name = "hero_house", Kind = "hero_house", Floors = 4, Street = "RUA DO ALECRIM", DoorEdge = 1, DoorNums = new[] { 16, 14, 12 }, DoorTs = new[] { 0.19f, 0.512f, 0.80f }, Poly = new[] { new Vector2(-440.19f, 126.5f), new Vector2(-387.48f, 126.5f), new Vector2(-387.48f, -13.17f), new Vector2(-440.19f, -13.17f) }, Color = new Color(0.23f, 0.28f, 0.53f) },
                new BlockDef { Name = "h_west_corner", Kind = "house", Floors = 4, Street = "RUA DO ALECRIM", DoorEdge = 1, DoorNums = new[] { 2 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(-476.0f, -13.17f), new Vector2(-440.19f, -13.17f), new Vector2(-440.19f, -57.0f), new Vector2(-476.0f, -57.0f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "park_west", Kind = "parking", Floors = 0, Poly = new[] { new Vector2(-440.19f, -57.0f), new Vector2(-440.19f, -13.17f), new Vector2(-387.48f, -13.17f), new Vector2(-318.88f, -57.0f) }, Color = parkMat.color },
                new BlockDef { Name = "park_south", Kind = "parking", Floors = 0, Poly = new[] { new Vector2(59.69f, 138.3f), new Vector2(144.4f, 138.3f), new Vector2(144.4f, 110.2f), new Vector2(59.69f, 110.2f) }, Color = parkMat.color },

                // 4 Bares e Discotecas + 1 Garagem do Videoclip (SEM porta de predio / SEM numero, entrada automovel pelo Patio NE)
                new BlockDef { Name = "bar_musicbox", Kind = "bar", Floors = 1, Street = "RUA NOVA DO CARVALHO", DoorEdge = 2, DoorNums = new[] { 24 }, DoorTs = new[] { 0.478f }, Poly = new[] { new Vector2(28.79f, -57.0f), new Vector2(-111.4f, -57.0f), new Vector2(-62.89f, -20.6f), new Vector2(28.79f, -20.6f) }, Color = new Color(0.72f, 0.25f, 0.12f) },
                new BlockDef { Name = "bar_pensao", Kind = "bar", Floors = 3, Street = "RUA NOVA DO CARVALHO", DoorEdge = 1, DoorNums = new[] { 19 }, DoorTs = new[] { 0.46f }, Poly = new[] { new Vector2(-15.77f, 53.8f), new Vector2(-77.6f, 7.5f), new Vector2(-129.16f, 7.5f), new Vector2(-129.16f, 53.8f) }, Color = new Color(0.61f, 0.16f, 0.28f) },
                new BlockDef { Name = "bar_elecuente", Kind = "bar", Floors = 2, Street = "RUA NOVA DO CARVALHO", DoorEdge = 2, DoorNums = new[] { 58 }, DoorTs = new[] { 0.483f }, Poly = new[] { new Vector2(322.99f, 28.67f), new Vector2(242.79f, -91.35f), new Vector2(202.98f, -64.75f), new Vector2(283.18f, 55.27f) }, Color = new Color(0.43f, 0.16f, 0.66f) },
                new BlockDef { Name = "bar_tasca", Kind = "bar", Floors = 1, Street = "RUA BERNARDINO COSTA", DoorEdge = 3, DoorNums = new[] { 4 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(259.0f, 164.31f), new Vector2(311.63f, 164.31f), new Vector2(311.63f, 55.3f), new Vector2(259.0f, 55.3f) }, Color = new Color(0.06f, 0.46f, 0.43f) },
                new BlockDef { Name = "garage_main", Kind = "garage_only", Floors = 1, Poly = new[] { new Vector2(223.29f, -125.3f), new Vector2(144.02f, -243.93f), new Vector2(90.31f, -208.04f), new Vector2(169.58f, -89.41f) }, Color = new Color(0.36f, 0.48f, 0.38f) },

                // 17 Casas com Garagem por baixo (alinhadas por fila sem degraus nem invasoes!)
                new BlockDef { Name = "hg_20", Kind = "house_garage", Floors = 4, Street = "RUA DA BOAVISTA", DoorEdge = 2, DoorNums = new[] { 5, 3 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-303.63f, 110.2f), new Vector2(-218.91f, 110.2f), new Vector2(-218.91f, 82.0f), new Vector2(-303.63f, 82.0f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_18", Kind = "house_garage", Floors = 3, Street = "RUA DA BOAVISTA", DoorEdge = 2, DoorNums = new[] { 11, 9 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-191.11f, 110.2f), new Vector2(-106.4f, 110.2f), new Vector2(-106.4f, 82.0f), new Vector2(-191.11f, 82.0f) }, Color = new Color(0.55f, 0.49f, 0.36f) },
                new BlockDef { Name = "hg_16", Kind = "house_garage", Floors = 4, Street = "RUA DA BOAVISTA", DoorEdge = 2, DoorNums = new[] { 19, 17, 15 }, DoorTs = new[] { 0.20f, 0.50f, 0.80f }, Poly = new[] { new Vector2(-73.26f, 110.2f), new Vector2(27.0f, 110.2f), new Vector2(27.0f, 82.0f), new Vector2(-73.26f, 82.0f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_14", Kind = "house_garage", Floors = 5, Street = "RUA DA BOAVISTA", DoorEdge = 2, DoorNums = new[] { 25, 23 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(59.69f, 110.2f), new Vector2(144.4f, 110.2f), new Vector2(144.4f, 82.0f), new Vector2(59.69f, 82.0f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_22", Kind = "house_garage", Floors = 3, Street = "RUA DA BOAVISTA", DoorEdge = 2, DoorNums = new[] { 29 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(176.68f, 110.2f), new Vector2(230.5f, 110.2f), new Vector2(230.5f, 82.0f), new Vector2(176.68f, 82.0f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_26", Kind = "house_garage", Floors = 4, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 2 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(-379.5f, -86.5f), new Vector2(-323.43f, -86.5f), new Vector2(-323.43f, -226.81f), new Vector2(-379.5f, -226.81f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_31", Kind = "house_garage", Floors = 5, Street = "TRAVESSA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 2, 4 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-323.43f, -192.67f), new Vector2(-217.4f, -192.67f), new Vector2(-217.4f, -260.5f), new Vector2(-323.43f, -260.5f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_30", Kind = "house_garage", Floors = 4, Street = "TRAVESSA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 6, 8 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-217.4f, -192.67f), new Vector2(-111.4f, -192.67f), new Vector2(-111.4f, -260.5f), new Vector2(-217.4f, -260.5f) }, Color = new Color(0.55f, 0.49f, 0.36f) },
                new BlockDef { Name = "hg_27", Kind = "house_garage", Floors = 4, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 18 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(-111.4f, -86.5f), new Vector2(-58.7f, -86.5f), new Vector2(-58.7f, -226.81f), new Vector2(-111.4f, -226.81f) }, Color = new Color(0.55f, 0.49f, 0.36f) },
                new BlockDef { Name = "hg_29", Kind = "house_garage", Floors = 3, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 6, 8 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-292.11f, -86.5f), new Vector2(-218.8f, -86.5f), new Vector2(-218.8f, -157.13f), new Vector2(-292.11f, -157.13f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_28", Kind = "house_garage", Floors = 3, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 12, 14 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-218.8f, -86.5f), new Vector2(-145.53f, -86.5f), new Vector2(-145.53f, -157.13f), new Vector2(-218.8f, -157.13f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_37", Kind = "house_garage", Floors = 4, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 28, 30 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(16.8f, -86.5f), new Vector2(93.74f, -86.5f), new Vector2(93.74f, -156.5f), new Vector2(16.8f, -156.5f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_46", Kind = "house_garage", Floors = 4, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 3, DoorNums = new[] { 2, 4 }, DoorTs = new[] { 0.18f, 0.44f }, Poly = new[] { new Vector2(269.5f, -264.2f), new Vector2(239.74f, -308.26f), new Vector2(144.02f, -243.93f), new Vector2(174.18f, -201.37f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_39", Kind = "house_garage", Floors = 5, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 2, DoorNums = new[] { 6, 8 }, DoorTs = new[] { 0.30f, 0.72f }, Poly = new[] { new Vector2(313.44f, -199.67f), new Vector2(270.26f, -265.73f), new Vector2(230.45f, -239.13f), new Vector2(273.63f, -173.06f) }, Color = new Color(0.55f, 0.49f, 0.36f) },
                new BlockDef { Name = "hg_43", Kind = "house_garage", Floors = 4, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 2, DoorNums = new[] { 10, 12 }, DoorTs = new[] { 0.30f, 0.72f }, Poly = new[] { new Vector2(356.38f, -135.4f), new Vector2(313.44f, -199.67f), new Vector2(273.63f, -173.06f), new Vector2(316.57f, -108.79f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_44", Kind = "house_garage", Floors = 5, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 2, DoorNums = new[] { 14, 16 }, DoorTs = new[] { 0.30f, 0.72f }, Poly = new[] { new Vector2(399.26f, -69.53f), new Vector2(356.38f, -135.4f), new Vector2(316.57f, -108.79f), new Vector2(358.78f, -45.64f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_45", Kind = "house_garage", Floors = 3, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 1, DoorNums = new[] { 18 }, DoorTs = new[] { 0.68f }, Poly = new[] { new Vector2(428.39f, -25.92f), new Vector2(399.26f, -69.53f), new Vector2(304.56f, -6.25f), new Vector2(333.69f, 37.36f) }, Color = new Color(0.55f, 0.49f, 0.36f) },

                // 20 Moradias de 2 a 5 andares (alinhadas por fila e com cantos limpos fora das estradas!)
                new BlockDef { Name = "h_32", Kind = "house", Floors = 3, Street = "RUA DO ALECRIM", DoorEdge = 0, DoorNums = new[] { 4, 6 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-440.19f, -57.0f), new Vector2(-359.73f, -57.0f), new Vector2(-359.73f, -86.5f), new Vector2(-440.19f, -86.5f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_24", Kind = "house", Floors = 4, Street = "AV. RIBEIRA DAS NAUS", DoorEdge = 1, DoorNums = new[] { 1 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(-440.19f, 164.31f), new Vector2(-333.2f, 164.31f), new Vector2(-333.2f, 126.5f), new Vector2(-440.19f, 126.5f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_33", Kind = "house", Floors = 3, Street = "RUA DO ALECRIM", DoorEdge = 3, DoorNums = new[] { 11, 15 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-358.1f, 98.2f), new Vector2(-334.47f, 98.2f), new Vector2(-334.47f, 7.5f), new Vector2(-358.1f, 7.5f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_36", Kind = "house", Floors = 5, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 22, 24 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-58.7f, -86.5f), new Vector2(16.8f, -86.5f), new Vector2(16.8f, -156.5f), new Vector2(-58.7f, -156.5f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_38", Kind = "house", Floors = 4, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 34, 36 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(93.74f, -86.5f), new Vector2(169.58f, -86.5f), new Vector2(169.58f, -89.41f), new Vector2(124.75f, -156.5f), new Vector2(93.74f, -156.5f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_41", Kind = "house", Floors = 3, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 0, DoorNums = new[] { 5, 3 }, DoorTs = new[] { 0.30f, 0.70f }, Poly = new[] { new Vector2(261.58f, -143.67f), new Vector2(222.59f, -202.01f), new Vector2(187.64f, -178.66f), new Vector2(226.62f, -120.31f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_40", Kind = "house", Floors = 3, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 0, DoorNums = new[] { 11, 9 }, DoorTs = new[] { 0.30f, 0.70f }, Poly = new[] { new Vector2(321.3f, -54.28f), new Vector2(282.13f, -112.9f), new Vector2(242.32f, -86.3f), new Vector2(281.49f, -27.68f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_53", Kind = "house", Floors = 3, Street = "RUA NOVA DO CARVALHO", DoorEdge = 0, DoorNums = new[] { 4, 6 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-321.5f, -20.6f), new Vector2(-212.91f, -20.6f), new Vector2(-212.91f, -57.0f), new Vector2(-261.0f, -57.0f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_52", Kind = "house", Floors = 4, Street = "RUA NOVA DO CARVALHO", DoorEdge = 3, DoorNums = new[] { 10, 12 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-116.5f, -20.6f), new Vector2(-162.0f, -57.0f), new Vector2(-212.91f, -57.0f), new Vector2(-212.91f, -20.6f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_13", Kind = "house", Floors = 5, Street = "RUA NOVA DO CARVALHO", DoorEdge = 0, DoorNums = new[] { 32, 34 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(59.29f, -20.6f), new Vector2(144.0f, -20.6f), new Vector2(144.0f, -57.0f), new Vector2(59.29f, -57.0f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_48", Kind = "house", Floors = 3, Street = "RUA NOVA DO CARVALHO", DoorEdge = 2, DoorNums = new[] { 40 }, DoorTs = new[] { 0.46f }, Poly = new[] { new Vector2(202.98f, -64.75f), new Vector2(176.84f, -57.0f), new Vector2(175.08f, -20.6f), new Vector2(232.48f, -20.6f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_34", Kind = "house", Floors = 4, Street = "RUA DA BOAVISTA", DoorEdge = 0, DoorNums = new[] { 2, 4, 6 }, DoorTs = new[] { 0.20f, 0.50f, 0.80f }, Poly = new[] { new Vector2(-334.47f, 53.8f), new Vector2(-203.1f, 53.8f), new Vector2(-203.1f, 7.5f), new Vector2(-334.47f, 7.5f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_35", Kind = "house", Floors = 2, Street = "RUA DA BOAVISTA", DoorEdge = 0, DoorNums = new[] { 8, 10 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-203.1f, 53.8f), new Vector2(-129.16f, 53.8f), new Vector2(-129.16f, 7.5f), new Vector2(-203.1f, 7.5f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_50", Kind = "house", Floors = 3, Street = "RUA NOVA DO CARVALHO", DoorEdge = 1, DoorNums = new[] { 25 }, DoorTs = new[] { 0.45f }, Poly = new[] { new Vector2(28.79f, 49.0f), new Vector2(28.79f, 7.5f), new Vector2(-20.0f, 7.5f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_12", Kind = "house", Floors = 4, Street = "RUA NOVA DO CARVALHO", DoorEdge = 2, DoorNums = new[] { 33, 31 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(59.29f, 53.8f), new Vector2(144.0f, 53.8f), new Vector2(144.0f, 7.5f), new Vector2(59.29f, 7.5f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_11", Kind = "house", Floors = 5, Street = "RUA NOVA DO CARVALHO", DoorEdge = 2, DoorNums = new[] { 41, 39 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(175.08f, 53.8f), new Vector2(282.2f, 53.8f), new Vector2(251.26f, 7.5f), new Vector2(175.08f, 7.5f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_21", Kind = "house", Floors = 4, Street = "AV. RIBEIRA DAS NAUS", DoorEdge = 0, DoorNums = new[] { 5, 7 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-303.63f, 138.3f), new Vector2(-218.91f, 138.3f), new Vector2(-218.91f, 110.2f), new Vector2(-303.63f, 110.2f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_19", Kind = "house", Floors = 3, Street = "AV. RIBEIRA DAS NAUS", DoorEdge = 0, DoorNums = new[] { 11, 13 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-191.11f, 138.3f), new Vector2(-106.4f, 138.3f), new Vector2(-106.4f, 110.2f), new Vector2(-191.11f, 110.2f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_17", Kind = "house", Floors = 5, Street = "AV. RIBEIRA DAS NAUS", DoorEdge = 0, DoorNums = new[] { 17, 19, 21 }, DoorTs = new[] { 0.20f, 0.50f, 0.80f }, Poly = new[] { new Vector2(-73.26f, 138.3f), new Vector2(27.0f, 138.3f), new Vector2(27.0f, 110.2f), new Vector2(-73.26f, 110.2f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_23", Kind = "house", Floors = 2, Street = "AV. RIBEIRA DAS NAUS", DoorEdge = 0, DoorNums = new[] { 31 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(176.68f, 138.3f), new Vector2(230.5f, 138.3f), new Vector2(230.5f, 110.2f), new Vector2(176.68f, 110.2f) }, Color = new Color(0.65f, 0.30f, 0.24f) }
            };

            Dictionary<Color, Material> matCache = new Dictionary<Color, Material>();
            for (int i = 0; i < blocks.Count; i++)
            {
                BlockDef b = blocks[i];
                if (b.Kind == "parking")
                {
                    BuildMarkedParkingLot(b.Name, b.Poly, 0.068f, parkMat);
                }
                else if (b.Kind == "kiosk")
                {
                    BuildExtruded(b.Name, b.Poly, 2.7f, 0.04f, kioskMat, true);
                }
                else
                {
                    float h = b.Kind == "garage_only" ? 4.8f : (b.Floors <= 1 ? 4.4f : (0.8f + b.Floors * 3.2f));
                    if (!matCache.TryGetValue(b.Color, out Material mat))
                    {
                        mat = MakeMat(lit, b.Color);
                        matCache[b.Color] = mat;
                    }
                    BuildExtruded(b.Name, b.Poly, h, 0f, mat, true);
                }
            }

            // 5. Portas 3D em TODOS os predios (exceto a garagem), numeros de policia e placas toponimicas das ruas!
            BuildDoorsNumbersAndStreets(lit, blocks);

            // 6. Sinais rodoviarios quadrados azuis com "P" + muros perimetrais + cancelas de ENTRADA e SAIDA nos 2 parques!
            BuildParkingSigns(lit);
            BuildParkingWallsAndBarriers(lit);

            // 7. Passeios elevados (peal = 2.80m = 4 bonecos) com lancil + linhas de estacionamento a frente das casas!
            BuildSidewalksAndStreetParking(lit, blocks);
        }

        private void BuildStrokeRibbon(string prefix, StrokeDef st, float height, float y0, Material mat)
        {
            if (st.Pts == null || st.Pts.Length < 2) return;
            float hw = st.Width * 0.5f;
            int count = st.Closed ? st.Pts.Length : st.Pts.Length - 1;
            for (int i = 0; i < count; i++)
            {
                Vector2 a = st.Pts[i];
                Vector2 b = st.Pts[(i + 1) % st.Pts.Length];
                Vector2 d = b - a;
                float len = d.magnitude;
                if (len < 0.01f) continue;
                Vector2 n = new Vector2(-d.y / len, d.x / len) * hw;
                Vector2[] quad = { a + n, b + n, b - n, a - n };
                BuildExtruded($"{prefix}_S{i + 1}", quad, height, y0, mat, true);
            }
            // Tampas redondas nas curvas para juntas 100% continuas sem frestas
            int jStart = st.Closed ? 0 : 1;
            int jEnd = st.Closed ? st.Pts.Length : st.Pts.Length - 1;
            for (int i = jStart; i < jEnd; i++)
            {
                Vector2[] cap = new Vector2[12];
                for (int k = 0; k < 12; k++)
                {
                    float ang = (k / 12f) * Mathf.PI * 2f;
                    cap[k] = new Vector2(st.Pts[i].x + Mathf.Cos(ang) * hw, st.Pts[i].y + Mathf.Sin(ang) * hw);
                }
                BuildExtruded($"{prefix}_J{i}", cap, height, y0 - 0.002f, mat, false);
            }
        }

        private void BuildExtruded(string objName, Vector2[] rawPoly, float height, float y0, Material mat, bool addCollider)
        {
            if (rawPoly == null || rawPoly.Length < 3) return;
            int n = rawPoly.Length;
            Vector2[] poly = new Vector2[n];

            // Garantir sentido horario (CW) em XZ para normais do topo (+Y) e paredes (para fora) 100% corretas!
            float area2 = 0f;
            for (int i = 0; i < n; i++)
            {
                Vector2 a = rawPoly[i];
                Vector2 b = rawPoly[(i + 1) % n];
                area2 += (b.x - a.x) * (b.y + a.y);
            }
            if (area2 < 0f)
            {
                for (int i = 0; i < n; i++) poly[i] = rawPoly[n - 1 - i];
            }
            else
            {
                for (int i = 0; i < n; i++) poly[i] = rawPoly[i];
            }

            GameObject go = new GameObject(objName);
            go.transform.SetParent(transform, false);

            List<Vector3> verts = new List<Vector3>();
            List<int> tris = new List<int>();

            // Topo (+Y)
            for (int i = 0; i < n; i++) verts.Add(new Vector3(poly[i].x, y0 + height, poly[i].y));
            for (int i = 1; i < n - 1; i++) { tris.Add(0); tris.Add(i); tris.Add(i + 1); }

            // Paredes laterais (normais voltadas para fora em Unity LH)
            for (int i = 0; i < n; i++)
            {
                Vector2 a = poly[i];
                Vector2 b = poly[(i + 1) % n];
                int bi = verts.Count;
                verts.Add(new Vector3(a.x, y0, a.y));
                verts.Add(new Vector3(b.x, y0, b.y));
                verts.Add(new Vector3(b.x, y0 + height, b.y));
                verts.Add(new Vector3(a.x, y0 + height, a.y));
                tris.Add(bi); tris.Add(bi + 1); tris.Add(bi + 2);
                tris.Add(bi); tris.Add(bi + 2); tris.Add(bi + 3);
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

        private void BuildPinkStreetBollards(Shader lit)
        {
            GameObject root = new GameObject("PinkStreet_PinosAntiCarros");
            root.transform.SetParent(transform, false);
            Material bodyMat = MakeMat(lit, new Color(0.11f, 0.13f, 0.17f));
            Material bandMat = MakeMat(lit, new Color(0.95f, 0.72f, 0.02f));
            List<Vector2> pts = new List<Vector2>();
            for (int wi = 0; wi <= 29; wi++)
            {
                float wt = wi / 29f;
                pts.Add(new Vector2(-62.0f + wt * 35.8f, -19.6f + wt * 26.4f));
            }
            for (float bx = -24.7f; bx <= -20.5f; bx += 1.50f) pts.Add(new Vector2(bx, 7.1f));
            for (float bx = 29.8f; bx <= 58.6f; bx += 1.55f) { pts.Add(new Vector2(bx, -20.2f)); pts.Add(new Vector2(bx, 7.2f)); }
            for (float bx = 144.4f; bx <= 174.4f; bx += 1.55f) { pts.Add(new Vector2(bx, -20.2f)); pts.Add(new Vector2(bx, 7.2f)); }
            for (int i = 0; i < pts.Count; i++)
            {
                GameObject pin = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                pin.name = $"Pino_PinkStreet_{i + 1:00}";
                pin.transform.SetParent(root.transform, false);
                pin.transform.position = new Vector3(pts[i].x, 0.54f, pts[i].y);
                pin.transform.localScale = new Vector3(0.40f, 0.48f, 0.40f);
                pin.GetComponent<MeshRenderer>().sharedMaterial = bodyMat;

                GameObject band = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                band.transform.SetParent(pin.transform, false);
                band.transform.localPosition = new Vector3(0f, 0.66f, 0f);
                band.transform.localScale = new Vector3(1.06f, 0.14f, 1.06f);
                DestroyImmediate(band.GetComponent<Collider>());
                band.GetComponent<MeshRenderer>().sharedMaterial = bandMat;
            }
        }

        private void BuildMarkedRoadRibbon(string prefix, StrokeDef st, float yTop, Material mat2Lane, Material mat4Lane)
        {
            if (st.Pts == null || st.Pts.Length < 2) return;
            float hw = st.Width * 0.5f;
            int count = st.Closed ? st.Pts.Length : st.Pts.Length - 1;
            for (int i = 0; i < count; i++)
            {
                Vector2 a = st.Pts[i];
                Vector2 b = st.Pts[(i + 1) % st.Pts.Length];
                Vector2 d = b - a;
                float len = d.magnitude;
                if (len < 0.01f) continue;
                int lanes = (st.SegLanes != null && i < st.SegLanes.Length) ? st.SegLanes[i] : 2;
                float segY = (st.SegY != null && i < st.SegY.Length) ? st.SegY[i] : yTop;
                float tileM = lanes == 4 ? 24f : 22f;
                float vRep = Mathf.Max(0.5f, len / tileM);
                Vector2 r = new Vector2(-d.y / len, d.x / len) * hw;

                GameObject go = new GameObject($"{prefix}_S{i + 1}_{(lanes == 4 ? "4Vias" : "2Vias")}");
                go.transform.SetParent(transform, false);
                Mesh m = new Mesh();
                m.vertices = new[]
                {
                    new Vector3(a.x - r.x, segY, a.y - r.y),
                    new Vector3(a.x + r.x, segY, a.y + r.y),
                    new Vector3(b.x + r.x, segY, b.y + r.y),
                    new Vector3(b.x - r.x, segY, b.y - r.y)
                };
                m.uv = new[]
                {
                    new Vector2(0f, 0f),
                    new Vector2(1f, 0f),
                    new Vector2(1f, vRep),
                    new Vector2(0f, vRep)
                };
                m.triangles = new[] { 0, 1, 2, 0, 2, 3 };
                m.RecalculateNormals();
                m.RecalculateBounds();
                go.AddComponent<MeshFilter>().sharedMesh = m;
                go.AddComponent<MeshRenderer>().sharedMaterial = lanes == 4 ? mat4Lane : mat2Lane;
                go.AddComponent<MeshCollider>().sharedMesh = m;
            }
        }

        private static Texture2D MakeMarkedRoadTexture(int lanes)
        {
            const int W = 256, H = 256;
            Texture2D tex = new Texture2D(W, H, TextureFormat.RGBA32, true);
            Color baseCol = new Color(0.16f, 0.175f, 0.21f);
            Color whiteLine = new Color(0.92f, 0.94f, 0.96f);
            Color yellowLine = new Color(0.91f, 0.72f, 0.16f);
            Color[] px = new Color[W * H];
            for (int y = 0; y < H; y++)
            {
                for (int x = 0; x < W; x++)
                {
                    float n = (((x * 73 + y * 41) ^ (x * 19)) & 15) / 255f;
                    px[y * W + x] = new Color(baseCol.r + n, baseCol.g + n, baseCol.b + n);
                }
            }
            System.Action<int, int, int, int, Color> fillRect = (rx, ry, rw, rh, col) =>
            {
                for (int y = Mathf.Max(0, ry); y < Mathf.Min(H, ry + rh); y++)
                    for (int x = Mathf.Max(0, rx); x < Mathf.Min(W, rx + rw); x++)
                        px[y * W + x] = col;
            };
            if (lanes == 4)
            {
                // Faixa Norte reservada ao passeio (2.80m) + estacionamento a frente das casas (2.35m); 4 vias ocupam x=48..244!
                fillRect(48, 0, 3, H, whiteLine);
                fillRect(242, 0, 3, H, whiteLine);
                fillRect(143, 0, 3, H, yellowLine);
                fillRect(148, 0, 3, H, yellowLine);
                for (int y = 8; y < H; y += 64) { fillRect(95, y, 3, 35, whiteLine); fillRect(193, y, 3, 35, whiteLine); }
            }
            else
            {
                // Faixas exteriores livres para passeio (2.80m) + estacionamento paralelo a frente das casas!
                fillRect(48, 0, 3, H, whiteLine);
                fillRect(W - 51, 0, 3, H, whiteLine);
                for (int y = 8; y < H; y += 64) fillRect(126, y, 4, 36, yellowLine);
            }
            tex.SetPixels(px);
            tex.wrapModeU = TextureWrapMode.Clamp;
            tex.wrapModeV = TextureWrapMode.Repeat;
            tex.anisoLevel = 4;
            tex.Apply();
            return tex;
        }

        private static Material MakeTexturedMat(Shader shader, Texture2D tex)
        {
            Material m = new Material(shader);
            if (m.HasProperty("_BaseMap")) m.SetTexture("_BaseMap", tex);
            if (m.HasProperty("_MainTex")) m.SetTexture("_MainTex", tex);
            if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", Color.white);
            if (m.HasProperty("_Color")) m.SetColor("_Color", Color.white);
            return m;
        }

        private static Material MakeMat(Shader shader, Color col)
        {
            Material m = new Material(shader);
            if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", col);
            if (m.HasProperty("_Color")) m.SetColor("_Color", col);
            return m;
        }

        private static bool PointInPoly2D(float px, float pz, Vector2[] poly)
        {
            bool inside = false;
            int n = poly.Length;
            for (int i = 0, j = n - 1; i < n; j = i++)
            {
                float xi = poly[i].x, zi = poly[i].y;
                float xj = poly[j].x, zj = poly[j].y;
                bool intersect = ((zi > pz) != (zj > pz)) && (px < (xj - xi) * (pz - zi) / ((zj - zi) != 0f ? (zj - zi) : 1e-6f) + xi);
                if (intersect) inside = !inside;
            }
            return inside;
        }

        private static void GetEdgePose(Vector2[] poly, int edgeIdx, float t, out Vector2 pos, out Vector2 normal)
        {
            int n = poly.Length;
            Vector2 a = poly[edgeIdx % n];
            Vector2 b = poly[(edgeIdx + 1) % n];
            Vector2 d = b - a;
            float len = Mathf.Max(0.001f, d.magnitude);
            pos = a + d * t;
            normal = new Vector2(-d.y / len, d.x / len);
            if (PointInPoly2D(pos.x + normal.x * 0.25f, pos.y + normal.y * 0.25f, poly)) normal = -normal;
        }

        private void BuildDoorsNumbersAndStreets(Shader lit, List<BlockDef> blocks)
        {
            GameObject root = new GameObject("Masterplan_PortasNumerosRuas");
            root.transform.SetParent(transform, false);

            Material stoneMat = MakeMat(lit, new Color(0.81f, 0.78f, 0.72f));
            Material woodDoorMat = MakeMat(lit, new Color(0.29f, 0.17f, 0.11f));
            Material plaqueWhiteMat = MakeMat(lit, new Color(0.95f, 0.93f, 0.88f));
            Material streetPlaqueMat = MakeMat(lit, new Color(0.94f, 0.91f, 0.85f));
            Material azulejoBorderMat = MakeMat(lit, new Color(0.09f, 0.25f, 0.56f));

            Dictionary<string, BlockDef> blockMap = new Dictionary<string, BlockDef>();

            for (int i = 0; i < blocks.Count; i++)
            {
                BlockDef b = blocks[i];
                blockMap[b.Name] = b;
                // Portas e numeros em TODOS os predios exceto a garagem (garage_only), parques e barracas
                if (b.Kind == "garage_only" || b.Kind == "parking" || b.Kind == "kiosk") continue;
                if (b.DoorNums == null || b.DoorTs == null) continue;

                bool isBar = (b.Kind == "bar");
                float doorW = isBar ? 2.30f : 1.78f;
                float doorH = isBar ? 2.82f : 2.66f;

                for (int di = 0; di < b.DoorNums.Length && di < b.DoorTs.Length; di++)
                {
                    GetEdgePose(b.Poly, b.DoorEdge, b.DoorTs[di], out Vector2 ep, out Vector2 en);
                    Quaternion rot = Quaternion.LookRotation(new Vector3(-en.x, 0f, -en.y), Vector3.up);
                    Vector3 basePos = new Vector3(ep.x, 0f, ep.y);
                    Vector3 n3 = new Vector3(en.x, 0f, en.y);

                    GameObject portal = new GameObject($"Porta_{b.Name}_N{b.DoorNums[di]}");
                    portal.transform.SetParent(root.transform, false);
                    portal.transform.position = basePos;
                    portal.transform.rotation = rot;

                    // Degrau + moldura em cantaria + folha de madeira
                    GameObject frame = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    frame.transform.SetParent(portal.transform, false);
                    frame.transform.localPosition = new Vector3(0f, 0.14f + doorH * 0.5f, -0.06f);
                    frame.transform.localScale = new Vector3(doorW + 0.36f, doorH + 0.22f, 0.12f);
                    DestroyImmediate(frame.GetComponent<Collider>());
                    frame.GetComponent<MeshRenderer>().sharedMaterial = stoneMat;

                    GameObject leaf = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    leaf.transform.SetParent(portal.transform, false);
                    leaf.transform.localPosition = new Vector3(0f, 0.14f + doorH * 0.5f, -0.10f);
                    leaf.transform.localScale = new Vector3(doorW, doorH, 0.08f);
                    DestroyImmediate(leaf.GetComponent<Collider>());
                    leaf.GetComponent<MeshRenderer>().sharedMaterial = woodDoorMat;

                    // Placa de numero de policia em azulejo lisboeta acima da porta
                    float numY = 0.14f + doorH + 0.44f;
                    GameObject numBg = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    numBg.transform.SetParent(portal.transform, false);
                    numBg.transform.localPosition = new Vector3(0f, numY, -0.07f);
                    numBg.transform.localScale = new Vector3(0.72f, 0.42f, 0.05f);
                    DestroyImmediate(numBg.GetComponent<Collider>());
                    numBg.GetComponent<MeshRenderer>().sharedMaterial = azulejoBorderMat;

                    GameObject numInner = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    numInner.transform.SetParent(portal.transform, false);
                    numInner.transform.localPosition = new Vector3(0f, numY, -0.085f);
                    numInner.transform.localScale = new Vector3(0.64f, 0.34f, 0.04f);
                    DestroyImmediate(numInner.GetComponent<Collider>());
                    numInner.GetComponent<MeshRenderer>().sharedMaterial = plaqueWhiteMat;

                    GameObject txtGo = new GameObject("NumeroTexto");
                    txtGo.transform.SetParent(portal.transform, false);
                    txtGo.transform.localPosition = new Vector3(0f, numY, -0.115f);
                    TextMesh tm = txtGo.AddComponent<TextMesh>();
                    tm.text = b.DoorNums[di].ToString();
                    tm.fontSize = 36;
                    tm.characterSize = 0.06f;
                    tm.anchor = TextAnchor.MiddleCenter;
                    tm.alignment = TextAlignment.Center;
                    tm.fontStyle = FontStyle.Bold;
                    tm.color = new Color(0.06f, 0.16f, 0.36f);
                }
            }

            // Placas Toponimicas das 12 Ruas nas esquinas dos predios (espelho 1-para-1 da Web!)
            StreetSignDef[] signs =
            {
                new StreetSignDef { Title = "AV. RIBEIRA DAS NAUS", Sub = "4 VIAS · CAIS DO SODRÉ", BuildingId = "h_24", Edge = 1, T = 0.30f },
                new StreetSignDef { Title = "AV. RIBEIRA DAS NAUS", Sub = "4 VIAS · CAIS DO SODRÉ", BuildingId = "h_21", Edge = 0, T = 0.08f },
                new StreetSignDef { Title = "AV. RIBEIRA DAS NAUS", Sub = "4 VIAS · CAIS DO SODRÉ", BuildingId = "h_17", Edge = 0, T = 0.07f },
                new StreetSignDef { Title = "AV. RIBEIRA DAS NAUS", Sub = "4 VIAS · CAIS DO SODRÉ", BuildingId = "h_17", Edge = 0, T = 0.93f },
                new StreetSignDef { Title = "AV. RIBEIRA DAS NAUS", Sub = "4 VIAS · CAIS DO SODRÉ", BuildingId = "h_23", Edge = 0, T = 0.88f },
                new StreetSignDef { Title = "RUA NOVA DO CARVALHO", Sub = "PINK STREET · PEDONAL", BuildingId = "h_52", Edge = 3, T = 0.92f },
                new StreetSignDef { Title = "RUA NOVA DO CARVALHO", Sub = "PINK STREET · PEDONAL", BuildingId = "bar_pensao", Edge = 1, T = 0.12f },
                new StreetSignDef { Title = "RUA NOVA DO CARVALHO", Sub = "PINK STREET · PEDONAL", BuildingId = "h_13", Edge = 0, T = 0.08f },
                new StreetSignDef { Title = "RUA NOVA DO CARVALHO", Sub = "PINK STREET · PEDONAL", BuildingId = "h_12", Edge = 2, T = 0.08f },
                new StreetSignDef { Title = "RUA NOVA DO CARVALHO", Sub = "PINK STREET · PEDONAL", BuildingId = "h_11", Edge = 2, T = 0.10f },
                new StreetSignDef { Title = "RUA DO ALECRIM", Sub = "CAIS DO SODRÉ", BuildingId = "h_32", Edge = 0, T = 0.90f },
                new StreetSignDef { Title = "RUA DO ALECRIM", Sub = "CAIS DO SODRÉ", BuildingId = "hero_house", Edge = 1, T = 0.65f },
                new StreetSignDef { Title = "RUA DO ALECRIM", Sub = "CAIS DO SODRÉ", BuildingId = "h_33", Edge = 3, T = 0.08f },
                new StreetSignDef { Title = "RUA DE SÃO PAULO", Sub = "BAIRRO NORTE", BuildingId = "hg_26", Edge = 0, T = 0.88f },
                new StreetSignDef { Title = "RUA DE SÃO PAULO", Sub = "BAIRRO NORTE", BuildingId = "hg_28", Edge = 0, T = 0.90f },
                new StreetSignDef { Title = "RUA DE SÃO PAULO", Sub = "BAIRRO NORTE", BuildingId = "h_36", Edge = 0, T = 0.08f },
                new StreetSignDef { Title = "RUA DE SÃO PAULO", Sub = "BAIRRO NORTE", BuildingId = "h_38", Edge = 0, T = 0.90f },
                new StreetSignDef { Title = "RUA DA BOAVISTA", Sub = "CENTRO-SUL", BuildingId = "h_34", Edge = 0, T = 0.06f },
                new StreetSignDef { Title = "RUA DA BOAVISTA", Sub = "CENTRO-SUL", BuildingId = "hg_20", Edge = 2, T = 0.92f },
                new StreetSignDef { Title = "RUA DA BOAVISTA", Sub = "CENTRO-SUL", BuildingId = "hg_16", Edge = 2, T = 0.06f },
                new StreetSignDef { Title = "RUA DA BOAVISTA", Sub = "CENTRO-SUL", BuildingId = "h_11", Edge = 0, T = 0.72f },
                new StreetSignDef { Title = "RUA DA BOAVISTA", Sub = "CENTRO-SUL", BuildingId = "hg_22", Edge = 2, T = 0.12f },
                new StreetSignDef { Title = "RUA BERNARDINO COSTA", Sub = "CAIS DO SODRÉ", BuildingId = "bar_tasca", Edge = 3, T = 0.08f },
                new StreetSignDef { Title = "RUA BERNARDINO COSTA", Sub = "CAIS DO SODRÉ", BuildingId = "bar_tasca", Edge = 3, T = 0.88f },
                new StreetSignDef { Title = "RUA BERNARDINO COSTA", Sub = "CAIS DO SODRÉ", BuildingId = "hg_22", Edge = 1, T = 0.78f },
                new StreetSignDef { Title = "RUA DOS REMOLARES", Sub = "ZONA OESTE", BuildingId = "hg_20", Edge = 3, T = 0.22f },
                new StreetSignDef { Title = "RUA DOS REMOLARES", Sub = "ZONA OESTE", BuildingId = "h_21", Edge = 3, T = 0.78f },
                new StreetSignDef { Title = "TRAVESSA DO CORPO SANTO", Sub = "LIGAÇÃO CENTRAL", BuildingId = "bar_musicbox", Edge = 1, T = 0.30f },
                new StreetSignDef { Title = "TRAVESSA DO CORPO SANTO", Sub = "LIGAÇÃO CENTRAL", BuildingId = "h_50", Edge = 2, T = 0.70f },
                new StreetSignDef { Title = "CALÇADA DO FERRAGIAL", Sub = "ACESSO PÁTIO NE", BuildingId = "h_40", Edge = 1, T = 0.50f },
                new StreetSignDef { Title = "CALÇADA DO FERRAGIAL", Sub = "ACESSO PÁTIO NE", BuildingId = "h_48", Edge = 0, T = 0.50f },
                new StreetSignDef { Title = "PÁTIO DO CORPO SANTO", Sub = "PÁTIO NORDESTE", BuildingId = "h_41", Edge = 0, T = 0.12f },
                new StreetSignDef { Title = "PÁTIO DO CORPO SANTO", Sub = "PÁTIO NORDESTE", BuildingId = "hg_44", Edge = 2, T = 0.86f },
                new StreetSignDef { Title = "TRAVESSA DE SÃO PAULO", Sub = "ZONA PEDONAL NORTE", BuildingId = "hg_31", Edge = 0, T = 0.10f },
                new StreetSignDef { Title = "TRAVESSA DE SÃO PAULO", Sub = "ZONA PEDONAL NORTE", BuildingId = "hg_30", Edge = 0, T = 0.90f },
                new StreetSignDef { Title = "LARGO DO CAIS DO SODRÉ", Sub = "PASSADIÇO · RIO TEJO", BuildingId = "h_19", Edge = 0, T = 0.90f }
            };

            for (int si = 0; si < signs.Length; si++)
            {
                StreetSignDef sd = signs[si];
                if (!blockMap.TryGetValue(sd.BuildingId, out BlockDef b)) continue;
                GetEdgePose(b.Poly, sd.Edge, sd.T, out Vector2 ep, out Vector2 en);
                float signY = b.Floors <= 1 ? 3.25f : 3.65f;
                Quaternion rot = Quaternion.LookRotation(new Vector3(-en.x, 0f, -en.y), Vector3.up);

                GameObject sg = new GameObject($"PlacaRua_{si + 1:00}_{sd.Title}");
                sg.transform.SetParent(root.transform, false);
                sg.transform.position = new Vector3(ep.x, signY, ep.y);
                sg.transform.rotation = rot;

                GameObject plate = GameObject.CreatePrimitive(PrimitiveType.Cube);
                plate.transform.SetParent(sg.transform, false);
                plate.transform.localPosition = new Vector3(0f, 0f, -0.06f);
                plate.transform.localScale = new Vector3(2.20f, 0.84f, 0.06f);
                DestroyImmediate(plate.GetComponent<Collider>());
                plate.GetComponent<MeshRenderer>().sharedMaterial = streetPlaqueMat;

                GameObject txtGo = new GameObject("RuaTexto");
                txtGo.transform.SetParent(sg.transform, false);
                txtGo.transform.localPosition = new Vector3(0f, 0f, -0.10f);
                TextMesh tm = txtGo.AddComponent<TextMesh>();
                tm.text = $"{sd.Title}\n{sd.Sub}";
                tm.fontSize = 26;
                tm.characterSize = 0.055f;
                tm.anchor = TextAnchor.MiddleCenter;
                tm.alignment = TextAlignment.Center;
                tm.fontStyle = FontStyle.Bold;
                tm.color = new Color(0.08f, 0.11f, 0.17f);
            }
        }

        private void BuildMarkedParkingLot(string objName, Vector2[] rawPoly, float yTop, Material mat)
        {
            if (rawPoly == null || rawPoly.Length < 3) return;
            int n = rawPoly.Length;
            Vector2[] poly = new Vector2[n];
            float area2 = 0f;
            float minX = float.MaxValue, minZ = float.MaxValue;
            for (int i = 0; i < n; i++)
            {
                Vector2 a = rawPoly[i], b = rawPoly[(i + 1) % n];
                area2 += (b.x - a.x) * (b.y + a.y);
                if (a.x < minX) minX = a.x;
                if (a.y < minZ) minZ = a.y;
            }
            for (int i = 0; i < n; i++) poly[i] = area2 < 0f ? rawPoly[n - 1 - i] : rawPoly[i];

            GameObject go = new GameObject(objName);
            go.transform.SetParent(transform, false);
            Vector3[] verts = new Vector3[n];
            Vector2[] uvs = new Vector2[n];
            for (int i = 0; i < n; i++)
            {
                verts[i] = new Vector3(poly[i].x, yTop, poly[i].y);
                uvs[i] = new Vector2((poly[i].x - minX) / 11.3f, (poly[i].y - minZ) / 14.0f);
            }
            List<int> tris = new List<int>();
            for (int i = 1; i < n - 1; i++) { tris.Add(0); tris.Add(i); tris.Add(i + 1); }

            Mesh m = new Mesh();
            m.vertices = verts;
            m.uv = uvs;
            m.triangles = tris.ToArray();
            m.RecalculateNormals();
            m.RecalculateBounds();
            go.AddComponent<MeshFilter>().sharedMesh = m;
            go.AddComponent<MeshRenderer>().sharedMaterial = mat;
        }

        private static Texture2D MakeParkingStallTexture()
        {
            const int W = 256, H = 256;
            Texture2D tex = new Texture2D(W, H, TextureFormat.RGBA32, true);
            Color baseCol = new Color(0.14f, 0.16f, 0.20f);
            Color lineCol = new Color(0.93f, 0.95f, 0.97f);
            Color stopCol = new Color(0.78f, 0.82f, 0.86f);
            Color[] px = new Color[W * H];
            for (int i = 0; i < px.Length; i++) px[i] = baseCol;
            System.Action<int, int, int, int, Color> fillRect = (rx, ry, rw, rh, col) =>
            {
                for (int y = Mathf.Max(0, ry); y < Mathf.Min(H, ry + rh); y++)
                    for (int x = Mathf.Max(0, rx); x < Mathf.Min(W, rx + rw); x++)
                        px[y * W + x] = col;
            };
            // Linhas dorsais topo e fundo + 4 lugares marcados em cima e 4 em baixo com corredor central
            fillRect(0, 0, W, 3, lineCol);
            fillRect(0, H - 3, W, 3, lineCol);
            int bw = W / 4;
            for (int i = 0; i < 4; i++)
            {
                int x = i * bw;
                fillRect(x, 0, 3, 84, lineCol);
                fillRect(x, H - 84, 3, 84, lineCol);
                fillRect(x + 12, 12, bw - 24, 3, stopCol);
                fillRect(x + 12, H - 15, bw - 24, 3, stopCol);
            }
            tex.SetPixels(px);
            tex.wrapMode = TextureWrapMode.Repeat;
            tex.anisoLevel = 4;
            tex.Apply();
            return tex;
        }

        private void BuildParkingSigns(Shader lit)
        {
            GameObject root = new GameObject("Masterplan_SinaisEstacionamento_P");
            root.transform.SetParent(transform, false);
            Material poleMat = MakeMat(lit, new Color(0.55f, 0.59f, 0.65f));
            Material blueMat = MakeMat(lit, new Color(0.06f, 0.31f, 0.66f));
            Material whiteMat = MakeMat(lit, Color.white);

            Vector3[] posList =
            {
                new Vector3(62.5f, 0.05f, 138.9f),
                new Vector3(94.5f, 0.05f, 138.9f),
                new Vector3(141.5f, 0.05f, 138.9f),
                new Vector3(-384.2f, 0.05f, -14.2f),
                new Vector3(-324.5f, 0.05f, -55.8f)
            };
            float[] yawDeg = { 0f, 0f, 0f, 68f, 112f };

            for (int i = 0; i < posList.Length; i++)
            {
                GameObject sg = new GameObject($"SinalParque_P_{i + 1}");
                sg.transform.SetParent(root.transform, false);
                sg.transform.position = posList[i];
                sg.transform.rotation = Quaternion.Euler(0f, yawDeg[i], 0f);

                GameObject pole = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                pole.transform.SetParent(sg.transform, false);
                pole.transform.localPosition = new Vector3(0f, 1.82f, 0f);
                pole.transform.localScale = new Vector3(0.12f, 1.82f, 0.12f);
                pole.GetComponent<MeshRenderer>().sharedMaterial = poleMat;

                GameObject rim = GameObject.CreatePrimitive(PrimitiveType.Cube);
                rim.transform.SetParent(sg.transform, false);
                rim.transform.localPosition = new Vector3(0f, 3.35f, 0f);
                rim.transform.localScale = new Vector3(1.18f, 1.18f, 0.06f);
                DestroyImmediate(rim.GetComponent<Collider>());
                rim.GetComponent<MeshRenderer>().sharedMaterial = whiteMat;

                GameObject face = GameObject.CreatePrimitive(PrimitiveType.Cube);
                face.transform.SetParent(sg.transform, false);
                face.transform.localPosition = new Vector3(0f, 3.35f, 0f);
                face.transform.localScale = new Vector3(1.06f, 1.06f, 0.07f);
                DestroyImmediate(face.GetComponent<Collider>());
                face.GetComponent<MeshRenderer>().sharedMaterial = blueMat;

                for (int side = 0; side < 2; side++)
                {
                    GameObject tgo = new GameObject(side == 0 ? "P_Frente" : "P_Tras");
                    tgo.transform.SetParent(sg.transform, false);
                    tgo.transform.localPosition = new Vector3(0f, 3.35f, side == 0 ? 0.045f : -0.045f);
                    tgo.transform.localRotation = Quaternion.Euler(0f, side == 0 ? 180f : 0f, 0f);
                    TextMesh tm = tgo.AddComponent<TextMesh>();
                    tm.text = "P";
                    tm.fontSize = 96;
                    tm.characterSize = 0.085f;
                    tm.anchor = TextAnchor.MiddleCenter;
                    tm.alignment = TextAlignment.Center;
                    tm.fontStyle = FontStyle.Bold;
                    tm.color = Color.white;
                }
            }
        }

        private void BuildPeninsulaAndTejoHorizon(Shader lit)
        {
            GameObject root = new GameObject("Masterplan_Peninsula_Cais_Tejo");
            root.transform.SetParent(transform, false);
            Material quayMat = MakeMat(lit, new Color(0.42f, 0.41f, 0.38f));
            Material parapetMat = MakeMat(lit, new Color(0.56f, 0.54f, 0.50f));
            Material ironMat = MakeMat(lit, new Color(0.11f, 0.13f, 0.17f));
            Material bridgeRed = MakeMat(lit, new Color(0.60f, 0.16f, 0.13f));
            Material almadaMat = MakeMat(lit, new Color(0.14f, 0.21f, 0.16f));
            Material crMat = MakeMat(lit, new Color(0.90f, 0.87f, 0.81f));
            Material orangeMat = MakeMat(lit, new Color(0.85f, 0.42f, 0.12f));
            Material whiteMat = MakeMat(lit, new Color(0.92f, 0.94f, 0.96f));

            System.Action<string, Vector2, Vector2> addCoast = (nm, a, b) =>
            {
                Vector2 d = b - a;
                float len = d.magnitude;
                if (len < 0.5f) return;
                Vector2 m = (a + b) * 0.5f;
                float yaw = Mathf.Atan2(d.x, d.y) * Mathf.Rad2Deg;

                GameObject sw = GameObject.CreatePrimitive(PrimitiveType.Cube);
                sw.name = $"{nm}_Muralha";
                sw.transform.SetParent(root.transform, false);
                sw.transform.position = new Vector3(m.x, -2.2f, m.y);
                sw.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
                sw.transform.localScale = new Vector3(1.4f, 4.4f, len + 0.8f);
                sw.GetComponent<MeshRenderer>().sharedMaterial = quayMat;

                GameObject par = GameObject.CreatePrimitive(PrimitiveType.Cube);
                par.name = $"{nm}_Barreira";
                par.transform.SetParent(root.transform, false);
                par.transform.position = new Vector3(m.x, 0.48f, m.y);
                par.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
                par.transform.localScale = new Vector3(0.85f, 0.96f, len + 0.4f);
                par.GetComponent<MeshRenderer>().sharedMaterial = parapetMat;
            };

            // Barreiras costeiras do Cais Sul (com Cais das Colunas no centro), flancos do Passadico, Oeste e Este
            addCoast("CaisSul_Poente", new Vector2(-440.2f, 321.6f), new Vector2(-12.0f, 321.6f));
            addCoast("CaisSul_Nascente", new Vector2(12.0f, 321.6f), new Vector2(440.2f, 321.6f));
            addCoast("Passadico_Oeste", new Vector2(-334.4f, 164.3f), new Vector2(-440.2f, 321.6f));
            addCoast("Passadico_Este", new Vector2(311.6f, 164.3f), new Vector2(440.2f, 321.6f));
            addCoast("Peninsula_SulOeste", new Vector2(-476.2f, 164.5f), new Vector2(-334.4f, 164.5f));
            addCoast("Peninsula_SulEste", new Vector2(311.6f, 164.5f), new Vector2(441.2f, 164.5f));
            addCoast("Peninsula_Oeste", new Vector2(-476.2f, -316.0f), new Vector2(-476.2f, 164.5f));
            addCoast("Peninsula_Este", new Vector2(441.2f, -316.0f), new Vector2(441.2f, 164.5f));

            // Gradeamento + 2 Colunas do Cais das Colunas (X = -12..+12, Z = 321.6)
            GameObject rail = GameObject.CreatePrimitive(PrimitiveType.Cube);
            rail.name = "Gradeamento_CaisDasColunas";
            rail.transform.SetParent(root.transform, false);
            rail.transform.position = new Vector3(0f, 0.56f, 321.6f);
            rail.transform.localScale = new Vector3(24.0f, 1.08f, 0.16f);
            rail.GetComponent<MeshRenderer>().sharedMaterial = ironMat;
            foreach (float cx in new[] { -11.8f, 11.8f })
            {
                GameObject col = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                col.transform.SetParent(root.transform, false);
                col.transform.position = new Vector3(cx, 2.3f, 322.2f);
                col.transform.localScale = new Vector3(1.08f, 2.3f, 1.08f);
                col.GetComponent<MeshRenderer>().sharedMaterial = parapetMat;
            }

            // Muro de contencao da Encosta Norte (Chiado / Bairro Alto)
            GameObject nWall = GameObject.CreatePrimitive(PrimitiveType.Cube);
            nWall.name = "Muralha_EncostaNorte";
            nWall.transform.SetParent(root.transform, false);
            nWall.transform.position = new Vector3(-17.5f, 2.6f, -316.5f);
            nWall.transform.localScale = new Vector3(920f, 5.2f, 1.8f);
            nWall.GetComponent<MeshRenderer>().sharedMaterial = quayMat;

            // Cacilheiro laranja no Rio Tejo
            GameObject ferry = new GameObject("Cacilheiro_Tejo");
            ferry.transform.SetParent(root.transform, false);
            ferry.transform.position = new Vector3(-140f, -1.7f, 412f);
            GameObject fHull = GameObject.CreatePrimitive(PrimitiveType.Cube);
            fHull.transform.SetParent(ferry.transform, false);
            fHull.transform.localPosition = new Vector3(0f, 0.8f, 0f);
            fHull.transform.localScale = new Vector3(30f, 2.8f, 8.8f);
            fHull.GetComponent<MeshRenderer>().sharedMaterial = orangeMat;
            GameObject fCab = GameObject.CreatePrimitive(PrimitiveType.Cube);
            fCab.transform.SetParent(ferry.transform, false);
            fCab.transform.localPosition = new Vector3(0f, 3.6f, 0f);
            fCab.transform.localScale = new Vector3(21f, 3.0f, 7.2f);
            fCab.GetComponent<MeshRenderer>().sharedMaterial = whiteMat;

            // Ponte 25 de Abril Monumental sobre o Tejo (Sudoeste)
            GameObject br = new GameObject("Ponte_25_de_Abril");
            br.transform.SetParent(root.transform, false);
            br.transform.position = new Vector3(-245f, 0f, 625f);
            br.transform.rotation = Quaternion.Euler(0f, 20.6f, 0f);
            GameObject deck = GameObject.CreatePrimitive(PrimitiveType.Cube);
            deck.transform.SetParent(br.transform, false);
            deck.transform.localPosition = new Vector3(0f, 28f, 0f);
            deck.transform.localScale = new Vector3(16f, 3.6f, 680f);
            DestroyImmediate(deck.GetComponent<Collider>());
            deck.GetComponent<MeshRenderer>().sharedMaterial = bridgeRed;
            foreach (float tz in new[] { -145f, 145f })
            {
                foreach (float tx in new[] { -9.2f, 9.2f })
                {
                    GameObject leg = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    leg.transform.SetParent(br.transform, false);
                    leg.transform.localPosition = new Vector3(tx, 54f, tz);
                    leg.transform.localScale = new Vector3(3.4f, 122f, 3.6f);
                    DestroyImmediate(leg.GetComponent<Collider>());
                    leg.GetComponent<MeshRenderer>().sharedMaterial = bridgeRed;
                }
                foreach (float ty in new[] { 48f, 78f, 108f })
                {
                    GameObject bar = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    bar.transform.SetParent(br.transform, false);
                    bar.transform.localPosition = new Vector3(0f, ty, tz);
                    bar.transform.localScale = new Vector3(21.4f, 3.0f, 2.8f);
                    DestroyImmediate(bar.GetComponent<Collider>());
                    bar.GetComponent<MeshRenderer>().sharedMaterial = bridgeRed;
                }
            }

            // Margem Sul (Almada) + Colina e Cristo Rei Monumental
            GameObject southBank = GameObject.CreatePrimitive(PrimitiveType.Cube);
            southBank.name = "MargemSul_Almada";
            southBank.transform.SetParent(root.transform, false);
            southBank.transform.position = new Vector3(0f, 14f, 920f);
            southBank.transform.localScale = new Vector3(2400f, 42f, 160f);
            DestroyImmediate(southBank.GetComponent<Collider>());
            southBank.GetComponent<MeshRenderer>().sharedMaterial = almadaMat;

            GameObject cr = new GameObject("Cristo_Rei_Almada");
            cr.transform.SetParent(root.transform, false);
            cr.transform.position = new Vector3(110f, 0f, 785f);
            GameObject hill = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            hill.transform.SetParent(cr.transform, false);
            hill.transform.localPosition = new Vector3(0f, 22f, 0f);
            hill.transform.localScale = new Vector3(260f, 28f, 260f);
            DestroyImmediate(hill.GetComponent<Collider>());
            hill.GetComponent<MeshRenderer>().sharedMaterial = almadaMat;
            foreach (Vector2 lp in new[] { new Vector2(-6f, -6f), new Vector2(6f, -6f), new Vector2(-6f, 6f), new Vector2(6f, 6f) })
            {
                GameObject leg = GameObject.CreatePrimitive(PrimitiveType.Cube);
                leg.transform.SetParent(cr.transform, false);
                leg.transform.localPosition = new Vector3(lp.x, 74f, lp.y);
                leg.transform.localScale = new Vector3(3.6f, 58f, 3.6f);
                DestroyImmediate(leg.GetComponent<Collider>());
                leg.GetComponent<MeshRenderer>().sharedMaterial = crMat;
            }
            GameObject plat = GameObject.CreatePrimitive(PrimitiveType.Cube);
            plat.transform.SetParent(cr.transform, false);
            plat.transform.localPosition = new Vector3(0f, 107f, 0f);
            plat.transform.localScale = new Vector3(18.5f, 4.5f, 18.5f);
            DestroyImmediate(plat.GetComponent<Collider>());
            plat.GetComponent<MeshRenderer>().sharedMaterial = crMat;
            GameObject body = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            body.transform.SetParent(cr.transform, false);
            body.transform.localPosition = new Vector3(0f, 123f, 0f);
            body.transform.localScale = new Vector3(6.4f, 14f, 6.4f);
            DestroyImmediate(body.GetComponent<Collider>());
            body.GetComponent<MeshRenderer>().sharedMaterial = crMat;
            GameObject arms = GameObject.CreatePrimitive(PrimitiveType.Cube);
            arms.transform.SetParent(cr.transform, false);
            arms.transform.localPosition = new Vector3(0f, 131f, 0f);
            arms.transform.localScale = new Vector3(29f, 3.2f, 2.8f);
            DestroyImmediate(arms.GetComponent<Collider>());
            arms.GetComponent<MeshRenderer>().sharedMaterial = crMat;
            GameObject head = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            head.transform.SetParent(cr.transform, false);
            head.transform.localPosition = new Vector3(0f, 139f, 0f);
            head.transform.localScale = new Vector3(5.8f, 5.8f, 5.8f);
            DestroyImmediate(head.GetComponent<Collider>());
            head.GetComponent<MeshRenderer>().sharedMaterial = crMat;
        }

        private void BuildSidewalksAndStreetParking(Shader lit, List<BlockDef> blocks)
        {
            const float SidewalkW = 2.80f; // 4 bonecos de largura (~4 x 0.70m)
            const float CurbW = 0.24f;
            const float SidewalkH = 0.14f;
            const float ParkW = 2.35f;
            const float ParkBayLen = 6.2f;
            const float LineW = 0.14f;
            const float LineY = 0.072f;

            GameObject root = new GameObject("Masterplan_Passeios_EstacionamentoCasas");
            root.transform.SetParent(transform, false);
            Material swMat = MakeMat(lit, new Color(0.79f, 0.77f, 0.72f));
            Material curbMat = MakeMat(lit, new Color(0.58f, 0.59f, 0.62f));
            Material lineMat = MakeMat(lit, new Color(0.92f, 0.94f, 0.97f));

            List<BlockDef> solidBlocks = new List<BlockDef>();
            Dictionary<string, BlockDef> blockMap = new Dictionary<string, BlockDef>();
            for (int i = 0; i < blocks.Count; i++)
            {
                blockMap[blocks[i].Name] = blocks[i];
                if (blocks[i].Kind != "parking" && blocks[i].Kind != "kiosk") solidBlocks.Add(blocks[i]);
            }

            System.Func<float, float, string, bool> isClear = (px, pz, ignore) =>
            {
                for (int i = 0; i < solidBlocks.Count; i++)
                {
                    if (solidBlocks[i].Name == ignore) continue;
                    if (PointInPoly2D(px, pz, solidBlocks[i].Poly)) return false;
                }
                return true;
            };

            System.Action<BlockDef, int, float, float, bool> addFront = (b, edgeIdx, t0, t1, withPark) =>
            {
                int n = b.Poly.Length;
                Vector2 pA = b.Poly[edgeIdx % n];
                Vector2 pB = b.Poly[(edgeIdx + 1) % n];
                Vector2 d = pB - pA;
                float fullLen = d.magnitude;
                if (fullLen < 6f) return;
                Vector2 tDir = d / fullLen;
                Vector2 nDir = new Vector2(-tDir.y, tDir.x);
                Vector2 mid = pA + d * ((t0 + t1) * 0.5f);
                if (PointInPoly2D(mid.x + nDir.x * 0.25f, mid.y + nDir.y * 0.25f, b.Poly)) nDir = -nDir;
                if (!isClear(mid.x + nDir.x * 1.5f, mid.y + nDir.y * 1.5f, b.Name)) return;

                float s0 = Mathf.Max(0.35f, t0 * fullLen);
                float s1 = Mathf.Min(fullLen - 0.35f, t1 * fullLen);
                float segLen = s1 - s0;
                if (segLen < 5f) return;

                Vector2 cMid = pA + tDir * ((s0 + s1) * 0.5f);
                float yaw = Mathf.Atan2(tDir.x, tDir.y) * Mathf.Rad2Deg;

                // Passeio elevado (2.56m calcada + 0.24m lancil = 2.80m exatos!)
                GameObject sw = GameObject.CreatePrimitive(PrimitiveType.Cube);
                sw.name = $"Passeio_{b.Name}_E{edgeIdx}";
                sw.transform.SetParent(root.transform, false);
                Vector2 swC = cMid + nDir * ((SidewalkW - CurbW) * 0.5f);
                sw.transform.position = new Vector3(swC.x, SidewalkH * 0.5f, swC.y);
                sw.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
                sw.transform.localScale = new Vector3(SidewalkW - CurbW, SidewalkH, segLen);
                sw.GetComponent<MeshRenderer>().sharedMaterial = swMat;

                GameObject cb = GameObject.CreatePrimitive(PrimitiveType.Cube);
                cb.name = $"Lancil_{b.Name}_E{edgeIdx}";
                cb.transform.SetParent(root.transform, false);
                Vector2 cbC = cMid + nDir * (SidewalkW - CurbW * 0.5f);
                cb.transform.position = new Vector3(cbC.x, (SidewalkH + 0.015f) * 0.5f, cbC.y);
                cb.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
                cb.transform.localScale = new Vector3(CurbW, SidewalkH + 0.015f, segLen);
                DestroyImmediate(cb.GetComponent<Collider>());
                cb.GetComponent<MeshRenderer>().sharedMaterial = curbMat;

                if (!withPark || segLen < 8.5f) return;
                if (!isClear(mid.x + nDir.x * (SidewalkW + ParkW + 0.5f), mid.y + nDir.y * (SidewalkW + ParkW + 0.5f), b.Name)) return;

                float pad = 2.2f;
                float pSpan = segLen - pad * 2f;
                int numBays = Mathf.FloorToInt(pSpan / ParkBayLen);
                if (numBays < 1) return;
                float bayLen = pSpan / numBays;
                float dOuter = SidewalkW + ParkW;

                // Linha longitudinal exterior das vagas + divisores transversais de cada lugar!
                GameObject outLine = GameObject.CreatePrimitive(PrimitiveType.Cube);
                outLine.transform.SetParent(root.transform, false);
                Vector2 olC = cMid + nDir * (dOuter - LineW * 0.5f);
                outLine.transform.position = new Vector3(olC.x, LineY, olC.y);
                outLine.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
                outLine.transform.localScale = new Vector3(LineW, 0.01f, pSpan);
                DestroyImmediate(outLine.GetComponent<Collider>());
                outLine.GetComponent<MeshRenderer>().sharedMaterial = lineMat;

                for (int bi = 0; bi <= numBays; bi++)
                {
                    float u = s0 + pad + bi * bayLen;
                    Vector2 tc = pA + tDir * u + nDir * (SidewalkW + ParkW * 0.5f);
                    GameObject div = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    div.transform.SetParent(root.transform, false);
                    div.transform.position = new Vector3(tc.x, LineY, tc.y);
                    div.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
                    div.transform.localScale = new Vector3(ParkW, 0.01f, LineW);
                    DestroyImmediate(div.GetComponent<Collider>());
                    div.GetComponent<MeshRenderer>().sharedMaterial = lineMat;
                }
            };

            for (int i = 0; i < blocks.Count; i++)
            {
                BlockDef b = blocks[i];
                if (b.Kind == "garage_only" || b.Kind == "parking" || b.Kind == "kiosk") continue;
                if (b.DoorNums == null) continue;
                bool isPedOnly = b.Name == "h_west_corner" || b.Name == "hg_31" || b.Name == "hg_30" ||
                                 (b.Street == "RUA NOVA DO CARVALHO" && b.Name != "h_53" && b.Name != "h_52");
                float ts = b.Name == "hg_45" ? 0.46f : 0f;
                float te = b.Name == "hg_46" ? 0.55f : 1f;
                addFront(b, b.DoorEdge, ts, te, !isPedOnly);
            }

            (string id, int edge, float t0, float t1)[] extraFronts =
            {
                ("h_12", 0, 0f, 1f), ("h_11", 0, 0f, 0.85f), ("bar_pensao", 3, 0f, 0.90f),
                ("h_13", 2, 0f, 1f), ("bar_musicbox", 0, 0f, 0.88f), ("h_53", 2, 0f, 0.90f), ("h_52", 1, 0f, 0.90f)
            };
            for (int i = 0; i < extraFronts.Length; i++)
            {
                if (blockMap.TryGetValue(extraFronts[i].id, out BlockDef eb))
                    addFront(eb, extraFronts[i].edge, extraFronts[i].t0, extraFronts[i].t1, true);
            }
        }

        private void BuildParkingWallsAndBarriers(Shader lit)
        {
            GameObject root = new GameObject("Masterplan_Muros_Cancelas_Parques");
            root.transform.SetParent(transform, false);
            Material wallMat = MakeMat(lit, new Color(0.50f, 0.52f, 0.55f));
            Material capMat = MakeMat(lit, new Color(0.70f, 0.72f, 0.75f));
            Material islandMat = MakeMat(lit, new Color(0.22f, 0.24f, 0.28f));
            Material housingMat = MakeMat(lit, new Color(0.92f, 0.70f, 0.04f));
            Material redArmMat = MakeMat(lit, new Color(0.86f, 0.15f, 0.15f));
            Material whiteArmMat = MakeMat(lit, Color.white);

            System.Action<string, Vector2, Vector2> addWall = (nm, a, b) =>
            {
                Vector2 d = b - a;
                float len = d.magnitude;
                if (len < 0.4f) return;
                Vector2 m = (a + b) * 0.5f;
                float yaw = Mathf.Atan2(d.x, d.y) * Mathf.Rad2Deg;

                GameObject w = GameObject.CreatePrimitive(PrimitiveType.Cube);
                w.name = nm;
                w.transform.SetParent(root.transform, false);
                w.transform.position = new Vector3(m.x, 0.54f, m.y);
                w.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
                w.transform.localScale = new Vector3(0.52f, 1.08f, len);
                w.GetComponent<MeshRenderer>().sharedMaterial = wallMat;

                GameObject c = GameObject.CreatePrimitive(PrimitiveType.Cube);
                c.transform.SetParent(w.transform, false);
                c.transform.localPosition = new Vector3(0f, 0.54f, 0f);
                c.transform.localScale = new Vector3(1.22f, 0.11f, 1.01f);
                DestroyImmediate(c.GetComponent<Collider>());
                c.GetComponent<MeshRenderer>().sharedMaterial = capMat;
            };

            System.Action<string, Vector2, Vector2> addDualGate = (prefix, a, b) =>
            {
                Vector2 d = b - a;
                float span = d.magnitude;
                Vector2 dir = d / Mathf.Max(0.001f, span);
                Vector2 m = (a + b) * 0.5f;
                float yaw = Mathf.Atan2(d.x, d.y) * Mathf.Rad2Deg;

                GameObject isl = GameObject.CreatePrimitive(PrimitiveType.Cube);
                isl.name = $"{prefix}_IlhaCentral";
                isl.transform.SetParent(root.transform, false);
                isl.transform.position = new Vector3(m.x, 0.12f, m.y);
                isl.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
                isl.transform.localScale = new Vector3(1.15f, 0.24f, 1.85f);
                isl.GetComponent<MeshRenderer>().sharedMaterial = islandMat;

                float laneLen = Mathf.Max(2.4f, span * 0.5f - 0.95f);
                for (int s = 0; s < 2; s++)
                {
                    float side = s == 0 ? -1f : 1f;
                    string kind = s == 0 ? "Saida" : "Entrada";
                    Vector2 p = m + dir * (side * 0.62f);

                    GameObject g = new GameObject($"{prefix}_{kind}");
                    g.transform.SetParent(root.transform, false);
                    g.transform.position = new Vector3(p.x, 0.06f, p.y);
                    g.transform.rotation = Quaternion.Euler(0f, yaw, 0f);

                    GameObject box = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    box.transform.SetParent(g.transform, false);
                    box.transform.localPosition = new Vector3(0f, 0.62f, 0f);
                    box.transform.localScale = new Vector3(0.42f, 1.12f, 0.42f);
                    box.GetComponent<MeshRenderer>().sharedMaterial = housingMat;

                    GameObject pivot = new GameObject("BracoPivo");
                    pivot.transform.SetParent(g.transform, false);
                    pivot.transform.localPosition = new Vector3(0f, 0.96f, 0f);
                    int segs = 8;
                    float segL = laneLen / segs;
                    for (int k = 0; k < segs; k++)
                    {
                        GameObject seg = GameObject.CreatePrimitive(PrimitiveType.Cube);
                        seg.transform.SetParent(pivot.transform, false);
                        seg.transform.localPosition = new Vector3(0f, 0f, side * ((k + 0.5f) * segL));
                        seg.transform.localScale = new Vector3(0.10f, 0.12f, segL);
                        DestroyImmediate(seg.GetComponent<Collider>());
                        seg.GetComponent<MeshRenderer>().sharedMaterial = (k % 2 == 0) ? redArmMat : whiteArmMat;
                    }

                    ParkingBarrierAutoLift lifter = g.AddComponent<ParkingBarrierAutoLift>();
                    lifter.armPivot = pivot.transform;
                    lifter.sideSign = side;
                }
            };

            // 1. Parque Sul (muros Oeste, Este, Sul-Poente, Sul-Nascente + cancelas centrais SAIDA/ENTRADA)
            addWall("Muro_ParqueSul_Oeste", new Vector2(59.69f, 110.20f), new Vector2(59.69f, 138.30f));
            addWall("Muro_ParqueSul_Este", new Vector2(144.40f, 110.20f), new Vector2(144.40f, 138.30f));
            addWall("Muro_ParqueSul_SulW", new Vector2(59.69f, 138.30f), new Vector2(95.60f, 138.30f));
            addWall("Muro_ParqueSul_SulE", new Vector2(108.40f, 138.30f), new Vector2(144.40f, 138.30f));
            addDualGate("Cancela_ParqueSul", new Vector2(95.60f, 138.30f), new Vector2(108.40f, 138.30f));

            // 2. Parque Oeste (muro Norte + muros diagonais SW/NE + cancelas centrais SAIDA/ENTRADA)
            addWall("Muro_ParqueOeste_Norte", new Vector2(-359.73f, -57.0f), new Vector2(-318.88f, -57.0f));
            Vector2 wA = new Vector2(-387.48f, -13.17f);
            Vector2 wB = new Vector2(-318.88f, -57.0f);
            Vector2 gStart = Vector2.Lerp(wA, wB, 0.41f);
            Vector2 gEnd = Vector2.Lerp(wA, wB, 0.57f);
            addWall("Muro_ParqueOeste_DiagSW", wA, gStart);
            addWall("Muro_ParqueOeste_DiagNE", gEnd, wB);
            addDualGate("Cancela_ParqueOeste", gStart, gEnd);
        }

        public static string GetStreetName(float px, float pz)
        {
            if (px >= 59.5f && px <= 144.5f && pz >= 109.5f && pz <= 138.3f) return "Parque de Estacionamento Sul (30x10)";
            if (px >= -440f && px <= -318f && pz >= -57f && pz <= -13f) return "Parque de Estacionamento Oeste";
            if (pz >= 164.3f) return "Largo do Cais do Sodré · Passadiço & Tejo";
            if (pz >= 138f && pz <= 165f && px >= -334f && px <= 262f) return "Av. Ribeira das Naus (4 Vias) · Cais do Sodré";
            if (px >= -59f && px <= 245f && pz >= -21f && pz <= 8f) return "Rua Nova do Carvalho · Pink Street";
            if (px >= -388f && px <= -356f && pz >= -14f && pz <= 126f) return "Rua do Alecrim · Casa de Nero";
            if (px >= -334f && px <= -303f && pz >= 53f && pz <= 152f) return "Rua dos Remolares · Cais do Sodré";
            if (px >= 230f && px <= 260f && pz >= 53f && pz <= 164f) return "Rua Bernardino Costa · Cais do Sodré";
            if (pz >= 53f && pz <= 82f && px >= -334f && px <= 260f) return "Rua da Boavista · Centro-Sul";
            if (pz >= -86.5f && pz <= -56f && px >= -375f && px <= 185f) return "Rua de São Paulo · Bairro Norte";
            if (px >= -323f && px <= -112f && pz >= -193f && pz <= -157f) return "Travessa de São Paulo · Pedonal";
            if (px >= 165f && pz <= -65f)
            {
                float dDiag = Mathf.Abs((pz - (-70.96f)) + 0.553f * (px - 172.22f));
                if (dDiag < 20f && px <= 278f && pz >= -135f) return "Calçada do Ferragial · Acesso NE";
                return "Pátio do Corpo Santo · Garagem NE";
            }
            if (pz >= -21f && pz <= 8f && px >= -360f && px < -59f) return "Rua Nova do Carvalho (Oeste)";
            return "Pink Street & Cais do Sodré · Lisboa";
        }
    }

    public class ParkingBarrierAutoLift : MonoBehaviour
    {
        public Transform armPivot;
        public float sideSign = 1f;
        private float openAmt;

        private void Update()
        {
            if (armPivot == null) return;
            bool wantOpen = false;
            Camera cam = Camera.main;
            if (cam != null && Vector3.Distance(cam.transform.position, transform.position) < 16f) wantOpen = true;
            openAmt = Mathf.MoveTowards(openAmt, wantOpen ? 1f : 0f, Time.deltaTime * 3.5f);
            armPivot.localRotation = Quaternion.Euler(-sideSign * openAmt * 82f, 0f, 0f);
        }
    }
}
