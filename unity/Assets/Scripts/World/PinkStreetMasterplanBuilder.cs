using System.Collections.Generic;
using UnityEngine;

namespace AlbumExperimental.World
{
    /// <summary>
    /// Construtor 3D do Mapa Principal Oficial Road-First (894m x 444m peninsula + Passadico)
    /// Espelha 1-para-1 web/shared/pink_street_masterplan.js (0 invasoes, 0 rachas, 0 obstaculos):
    /// - 55 estruturas exatas encostadas parede-a-parede aos vizinhos (0m folga):
    ///     * 1 Casa de Nero (1.o Direito, azul-roxo Oeste) + 1 Moradia Canto Oeste
    ///     * 20 Moradias de 2 a 5 andares (vermelho)
    ///     * 17 Casas com garagem por baixo (verde escuro)
    ///     * 1 Apenas garagem (verde claro — Garagem do Videoclip inclinada 33.75 deg)
    ///     * 4 Bares e Discotecas (Music Box R/C, Pensao Amor 3F, Elecuente 33.75 deg, Tasca do Cais R/C)
    ///     * 2 Parques de estacionamento (Parque Oeste + Parque Sul 30x10 = 300 carros)
    ///     * 9 Barracas de bebida e comida no Grande Passadico Ribeirinho junto ao Rio Tejo
    /// - Estradas principais de 11.0 m (5 carros), Pink Street e passagens amarelas de 6.6 m (3 carros) com piais de 2.80 m, e Ponte 25 de Abril completa (1360 m).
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

            // 1. Plataforma da Peninsula Road-First (X [-496..+396], Z [-302..+141]) + Grande Estuario do Rio Tejo a envolver Sul, Oeste e Este!
            GameObject ground = GameObject.CreatePrimitive(PrimitiveType.Cube);
            ground.name = "Masterplan_BasePeninsula";
            ground.transform.SetParent(transform, false);
            ground.transform.position = new Vector3(-50f, -0.55f, -80.5f);
            ground.transform.localScale = new Vector3(894f, 1f, 444f);
            ground.GetComponent<MeshRenderer>().sharedMaterial = baseMat;

            GameObject water = GameObject.CreatePrimitive(PrimitiveType.Cube);
            water.name = "Masterplan_RioTejo";
            water.transform.SetParent(transform, false);
            water.transform.position = new Vector3(0f, -2.35f, 580f);
            water.transform.localScale = new Vector3(3800f, 1f, 2800f);
            water.GetComponent<MeshRenderer>().sharedMaterial = waterMat;

            Vector2[] boardwalkPoly =
            {
                new Vector2(-295f, 141f), new Vector2(-415f, 298.7f),
                new Vector2(395f, 298.7f), new Vector2(260.96f, 141f)
            };
            BuildExtruded("Masterplan_Passadico", boardwalkPoly, 0.04f, 0f, boardMat, true);

            // Barreira fisica do Cais + Cais das Colunas + muralhas da Peninsula + Cacilheiro + Ponte 25 de Abril completa + Cristo Rei!
            BuildPeninsulaAndTejoHorizon(lit);

            // 2. Estradas Principais para Carros de 11.0 m (5 carros lado a lado) com MARCAÇÕES DE DOIS SENTIDOS (4 vias no Cais Sul / 2 vias no resto!)
            Material road2Mat = MakeTexturedMat(lit, MakeMarkedRoadTexture(2));
            Material road4Mat = MakeTexturedMat(lit, MakeMarkedRoadTexture(4));
            StrokeDef[] roadStrokes =
            {
                new StrokeDef { Width = 11f, Closed = false, SegLanes = new[] { 2 },             SegY = new[] { 0.046f },                            Pts = new[] { new Vector2(-142.0f, -50.80f), new Vector2(6.0f, 60.70f) } },
                new StrokeDef { Width = 11f, Closed = false, SegLanes = new[] { 2, 2, 2, 2 },    SegY = new[] { 0.058f, 0.046f, 0.052f, 0.046f },    Pts = new[] { new Vector2(-421.0f, -50.80f), new Vector2(148.03f, -50.80f), new Vector2(255.33f, -122.50f), new Vector2(207.75f, -193.72f), new Vector2(167.94f, -167.12f) } },
                new StrokeDef { Width = 11f, Closed = true,  SegLanes = new[] { 4, 2, 2, 2 },    SegY = new[] { 0.058f, 0.052f, 0.058f, 0.052f },    Pts = new[] { new Vector2(-273.58f, 135.50f), new Vector2(200.03f, 135.50f), new Vector2(200.03f, 60.70f), new Vector2(-273.58f, 60.70f) } },
                new StrokeDef { Width = 11f, Closed = false, SegLanes = new[] { 2, 2, 2 },       SegY = new[] { 0.046f, 0.052f, 0.046f },            Pts = new[] { new Vector2(-310.0f, -50.80f), new Vector2(-368.30f, -8.91f), new Vector2(-368.30f, 105.40f), new Vector2(-273.58f, 105.40f) } }
            };
            for (int i = 0; i < roadStrokes.Length; i++) BuildMarkedRoadRibbon($"Estrada_{i + 1}", roadStrokes[i], 0.052f, road2Mat, road4Mat);

            // Berma asfaltada de 2.0 m a Norte da Av. Ribeira das Naus + rampa de acesso direto a Garagem do Videoclip
            GameObject avParkApron = GameObject.CreatePrimitive(PrimitiveType.Cube);
            avParkApron.name = "AvSul_BermaEstacionamento";
            avParkApron.transform.SetParent(transform, false);
            avParkApron.transform.position = new Vector3(-36.78f, 0.034f, 129.0f);
            avParkApron.transform.localScale = new Vector3(474f, 0.02f, 2.2f);
            avParkApron.GetComponent<MeshRenderer>().sharedMaterial = roadMat;

            BuildStrokeRibbon("Estrada_RampaGaragem", new StrokeDef
            {
                Width = 11f,
                Closed = false,
                Pts = new[] { new Vector2(167.94f, -167.12f), new Vector2(160.87f, -162.39f) }
            }, 0.02f, 0.024f, roadMat);

            // Tampas lisas de asfalto nos 9 cantos/curvas reais (raio 5.5 m = metade de 11.0 m, y = 0.064 — zero z-fighting!)
            Vector2[] junctions =
            {
                new Vector2(-273.58f, 135.50f), new Vector2(200.03f, 135.50f), new Vector2(200.03f, 60.70f), new Vector2(-273.58f, 60.70f),
                new Vector2(-368.30f, 105.40f), new Vector2(-368.30f, -8.91f), new Vector2(148.03f, -50.80f), new Vector2(255.33f, -122.50f),
                new Vector2(207.75f, -193.72f)
            };
            for (int ji = 0; ji < junctions.Length; ji++)
            {
                Vector2[] cap = new Vector2[16];
                for (int k = 0; k < 16; k++)
                {
                    float ang = (k / 16f) * Mathf.PI * 2f;
                    cap[k] = new Vector2(junctions[ji].x + Mathf.Cos(ang) * 5.5f, junctions[ji].y + Mathf.Sin(ang) * 5.5f);
                }
                BuildExtruded($"Cruzamento_{ji + 1}", cap, 0.02f, 0.044f, roadMat, false);
            }

            // 3. Passagens Pedonais em Calcada de 6.6 m = 3 carros (Amarelo abaixo das estradas) + Pink Street de 6.6 m
            StrokeDef[] pedStrokes =
            {
                new StrokeDef { Width = 6.6f, Closed = false, Pts = new[] { new Vector2(255.33f, -122.50f), new Vector2(302.56f, -51.83f), new Vector2(260.92f, -24.00f) } },
                new StrokeDef { Width = 6.6f, Closed = false, Pts = new[] { new Vector2(-352.90f, -50.80f), new Vector2(-352.90f, -135.83f), new Vector2(-169.10f, -135.83f), new Vector2(-169.10f, -50.80f) } },
                new StrokeDef { Width = 6.6f, Closed = false, Pts = new[] { new Vector2(-368.30f, 0.0f), new Vector2(-74.57f, 0.0f) } },
                new StrokeDef { Width = 6.6f, Closed = false, Pts = new[] { new Vector2(-174.47f, 60.70f), new Vector2(-174.47f, 135.50f) } },
                new StrokeDef { Width = 6.6f, Closed = false, Pts = new[] { new Vector2(-77.56f, 60.70f), new Vector2(-77.56f, 135.50f) } },
                new StrokeDef { Width = 6.6f, Closed = false, Pts = new[] { new Vector2(34.90f, -50.80f), new Vector2(34.90f, 135.50f) } },
                new StrokeDef { Width = 6.6f, Closed = false, Pts = new[] { new Vector2(131.81f, -50.80f), new Vector2(131.81f, 135.50f) } }
            };
            for (int i = 0; i < pedStrokes.Length; i++) BuildStrokeRibbon($"PassagemPedonal_{i + 1}", pedStrokes[i], 0.01f, 0.016f, pedMat);

            // Pink Street de 6.6 m por baixo das estradas de carros (topo em y = 0.034 < estradas y = 0.046..0.058) para a estrada ficar sempre por cima!
            StrokeDef pinkStroke = new StrokeDef { Width = 6.6f, Closed = false, Pts = new[] { new Vector2(-74.57f, 0.0f), new Vector2(212.03f, 0.0f) } };
            BuildStrokeRibbon("PinkStreet_Pedonal", pinkStroke, 0.018f, 0.016f, pinkMat);

            // Pinos fisicos anti-carros (pilaretes de ferro c/ faixa dourada) auditados fora das estradas de 11.0 m
            BuildPinkStreetBollards(lit);

            // 4. Todas as 55 estruturas alinhadas por fila e com 0m invasao nas estradas (espelho 1-para-1 da Web!)
            List<BlockDef> blocks = new List<BlockDef>
            {
                // 9 Barracas no Passadico
                new BlockDef { Name = "k_1", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(-327.8f, 216.06f), new Vector2(-274.4f, 216.06f), new Vector2(-274.4f, 192.11f), new Vector2(-327.8f, 192.11f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_2", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(-202.43f, 216.66f), new Vector2(-149.03f, 216.66f), new Vector2(-149.03f, 192.7f), new Vector2(-202.43f, 192.7f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_3", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(-77.6f, 195.3f), new Vector2(-24.21f, 195.3f), new Vector2(-24.21f, 171.35f), new Vector2(-77.6f, 171.35f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_4", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(197.09f, 202.49f), new Vector2(250.49f, 202.49f), new Vector2(250.49f, 178.53f), new Vector2(197.09f, 178.53f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_5", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(125.22f, 200.89f), new Vector2(178.62f, 200.89f), new Vector2(178.62f, 176.93f), new Vector2(125.22f, 176.93f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_6", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(55.75f, 200.89f), new Vector2(109.15f, 200.89f), new Vector2(109.15f, 176.93f), new Vector2(55.75f, 176.93f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_7", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(-45.94f, 246.41f), new Vector2(7.46f, 246.41f), new Vector2(7.46f, 222.45f), new Vector2(-45.94f, 222.45f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_8", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(-266.31f, 216.66f), new Vector2(-212.91f, 216.66f), new Vector2(-212.91f, 192.7f), new Vector2(-266.31f, 192.7f) }, Color = kioskMat.color },
                new BlockDef { Name = "k_9", Kind = "kiosk", Floors = 1, Poly = new[] { new Vector2(-137.94f, 274.51f), new Vector2(-113.99f, 274.51f), new Vector2(-113.99f, 221.11f), new Vector2(-137.94f, 221.11f) }, Color = kioskMat.color },

                // 1 Casa do Personagem Principal + Casa Canto Oeste + 2 Parques
                new BlockDef { Name = "hero_house", Kind = "hero_house", Floors = 4, Street = "RUA DO ALECRIM", DoorEdge = 1, DoorNums = new[] { 16, 14, 12 }, DoorTs = new[] { 0.19f, 0.512f, 0.80f }, Poly = new[] { new Vector2(-429.31f, 113.7f), new Vector2(-376.6f, 113.7f), new Vector2(-376.6f, -13.17f), new Vector2(-429.31f, -13.17f) }, Color = new Color(0.23f, 0.28f, 0.53f) },
                new BlockDef { Name = "h_west_corner", Kind = "house", Floors = 4, Street = "RUA DO ALECRIM", DoorEdge = 1, DoorNums = new[] { 2 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(-465.12f, -13.17f), new Vector2(-429.31f, -13.17f), new Vector2(-429.31f, -59.1f), new Vector2(-465.12f, -59.1f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "park_west", Kind = "parking", Floors = 0, Poly = new[] { new Vector2(-429.31f, -42.5f), new Vector2(-429.31f, -13.17f), new Vector2(-376.6f, -13.17f), new Vector2(-335.78f, -42.5f) }, Color = parkMat.color },
                new BlockDef { Name = "park_south", Kind = "parking", Floors = 0, Poly = new[] { new Vector2(41f, 125.2f), new Vector2(125.71f, 125.2f), new Vector2(125.71f, 97.1f), new Vector2(41f, 97.1f) }, Color = parkMat.color },

                // 4 Bares e Discotecas + 1 Garagem do Videoclip (SEM porta de predio / SEM numero, entrada automovel pelo Patio NE)
                new BlockDef { Name = "bar_musicbox", Kind = "bar", Floors = 1, Street = "RUA NOVA DO CARVALHO", DoorEdge = 2, DoorNums = new[] { 24 }, DoorTs = new[] { 0.478f }, Poly = new[] { new Vector2(28.8f, -42.5f), new Vector2(-117.19f, -42.5f), new Vector2(-68.87f, -6.1f), new Vector2(28.8f, -6.1f) }, Color = new Color(0.72f, 0.25f, 0.12f) },
                new BlockDef { Name = "bar_pensao", Kind = "bar", Floors = 3, Street = "RUA NOVA DO CARVALHO", DoorEdge = 1, DoorNums = new[] { 19 }, DoorTs = new[] { 0.46f }, Poly = new[] { new Vector2(-18.81f, 52.4f), new Vector2(-80.27f, 6.1f), new Vector2(-131f, 6.1f), new Vector2(-131f, 52.4f) }, Color = new Color(0.61f, 0.16f, 0.28f) },
                new BlockDef { Name = "bar_elecuente", Kind = "bar", Floors = 2, Street = "RUA NOVA DO CARVALHO", DoorEdge = 2, DoorNums = new[] { 58 }, DoorTs = new[] { 0.483f }, Poly = new[] { new Vector2(293.44f, 35.64f), new Vector2(213.23f, -84.39f), new Vector2(173.42f, -57.79f), new Vector2(253.62f, 62.24f) }, Color = new Color(0.43f, 0.16f, 0.66f) },
                new BlockDef { Name = "bar_tasca", Kind = "bar", Floors = 1, Street = "RUA BERNARDINO COSTA", DoorEdge = 5, DoorNums = new[] { 4 }, DoorTs = new[] { 0.55f }, Poly = new[] { new Vector2(208.33f, 178f), new Vector2(260.96f, 178f), new Vector2(260.96f, 57.34f), new Vector2(253.62f, 62.24f), new Vector2(247.05f, 52.4f), new Vector2(208.33f, 52.4f) }, Color = new Color(0.06f, 0.46f, 0.43f) },
                new BlockDef { Name = "garage_main", Kind = "garage_only", Floors = 1, Poly = new[] { new Vector2(204.01f, -98.19f), new Vector2(124.74f, -216.82f), new Vector2(71.03f, -180.93f), new Vector2(150.3f, -62.3f) }, Color = new Color(0.36f, 0.48f, 0.38f) },

                // 17 Casas com Garagem por baixo (alinhadas por fila sem degraus nem invasoes!)
                new BlockDef { Name = "hg_20", Kind = "house_garage", Floors = 4, Street = "RUA DA BOAVISTA", DoorEdge = 2, DoorNums = new[] { 5, 3 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-265.28f, 97.1f), new Vector2(-180.57f, 97.1f), new Vector2(-180.57f, 69f), new Vector2(-265.28f, 69f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_18", Kind = "house_garage", Floors = 3, Street = "RUA DA BOAVISTA", DoorEdge = 2, DoorNums = new[] { 11, 9 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-168.37f, 97.1f), new Vector2(-83.66f, 97.1f), new Vector2(-83.66f, 69f), new Vector2(-168.37f, 69f) }, Color = new Color(0.55f, 0.49f, 0.36f) },
                new BlockDef { Name = "hg_16", Kind = "house_garage", Floors = 4, Street = "RUA DA BOAVISTA", DoorEdge = 2, DoorNums = new[] { 19, 17, 15 }, DoorTs = new[] { 0.20f, 0.50f, 0.80f }, Poly = new[] { new Vector2(-71.46f, 97.1f), new Vector2(28.8f, 97.1f), new Vector2(28.8f, 69f), new Vector2(-71.46f, 69f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_14", Kind = "house_garage", Floors = 5, Street = "RUA DA BOAVISTA", DoorEdge = 2, DoorNums = new[] { 25, 23 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(41f, 97.1f), new Vector2(125.71f, 97.1f), new Vector2(125.71f, 69f), new Vector2(41f, 69f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_22", Kind = "house_garage", Floors = 3, Street = "RUA DA BOAVISTA", DoorEdge = 2, DoorNums = new[] { 29 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(137.91f, 97.1f), new Vector2(191.73f, 97.1f), new Vector2(191.73f, 69f), new Vector2(137.91f, 69f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_26", Kind = "house_garage", Floors = 4, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 2 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(-415f, -59.1f), new Vector2(-359f, -59.1f), new Vector2(-359f, -209.76f), new Vector2(-415f, -209.76f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_31", Kind = "house_garage", Floors = 5, Street = "TRAVESSA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 2, 4 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-359f, -141.93f), new Vector2(-261f, -141.93f), new Vector2(-261f, -209.76f), new Vector2(-359f, -209.76f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_30", Kind = "house_garage", Floors = 4, Street = "TRAVESSA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 6, 8 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-261f, -141.93f), new Vector2(-163f, -141.93f), new Vector2(-163f, -209.76f), new Vector2(-261f, -209.76f) }, Color = new Color(0.55f, 0.49f, 0.36f) },
                new BlockDef { Name = "hg_27", Kind = "house_garage", Floors = 4, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 18 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(-163f, -59.1f), new Vector2(-110.3f, -59.1f), new Vector2(-110.3f, -209.76f), new Vector2(-163f, -209.76f) }, Color = new Color(0.55f, 0.49f, 0.36f) },
                new BlockDef { Name = "hg_29", Kind = "house_garage", Floors = 3, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 6, 8 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-346.8f, -59.1f), new Vector2(-261f, -59.1f), new Vector2(-261f, -129.73f), new Vector2(-346.8f, -129.73f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_28", Kind = "house_garage", Floors = 3, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 12, 14 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-261f, -59.1f), new Vector2(-175.2f, -59.1f), new Vector2(-175.2f, -129.73f), new Vector2(-261f, -129.73f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_37", Kind = "house_garage", Floors = 4, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 28, 30 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-34.8f, -59.1f), new Vector2(42.14f, -59.1f), new Vector2(42.14f, -129.1f), new Vector2(-34.8f, -129.1f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_46", Kind = "house_garage", Floors = 4, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 3, DoorNums = new[] { 2, 4 }, DoorTs = new[] { 0.18f, 0.44f }, Poly = new[] { new Vector2(249.95f, -231.9f), new Vector2(218.27f, -279.31f), new Vector2(124.74f, -216.82f), new Vector2(156.43f, -169.41f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_39", Kind = "house_garage", Floors = 5, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 2, DoorNums = new[] { 6, 8 }, DoorTs = new[] { 0.30f, 0.72f }, Poly = new[] { new Vector2(284.22f, -180.61f), new Vector2(249.95f, -231.9f), new Vector2(210.04f, -205.23f), new Vector2(244.31f, -153.94f) }, Color = new Color(0.55f, 0.49f, 0.36f) },
                new BlockDef { Name = "hg_43", Kind = "house_garage", Floors = 4, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 2, DoorNums = new[] { 10, 12 }, DoorTs = new[] { 0.30f, 0.72f }, Poly = new[] { new Vector2(318.49f, -129.32f), new Vector2(284.22f, -180.61f), new Vector2(244.31f, -153.94f), new Vector2(278.58f, -102.65f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_44", Kind = "house_garage", Floors = 5, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 2, DoorNums = new[] { 14, 16 }, DoorTs = new[] { 0.30f, 0.72f }, Poly = new[] { new Vector2(352.76f, -78.03f), new Vector2(318.49f, -129.32f), new Vector2(278.58f, -102.65f), new Vector2(312.85f, -51.37f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_45", Kind = "house_garage", Floors = 3, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 1, DoorNums = new[] { 18 }, DoorTs = new[] { 0.68f }, Poly = new[] { new Vector2(386.96f, -26.85f), new Vector2(352.76f, -78.03f), new Vector2(259.23f, -15.54f), new Vector2(293.44f, 35.64f) }, Color = new Color(0.55f, 0.49f, 0.36f) },

                // 20 Moradias de 2 a 5 andares (alinhadas por fila e com cantos limpos fora das estradas!)
                new BlockDef { Name = "h_32", Kind = "house", Floors = 3, Street = "RUA DO ALECRIM", DoorEdge = 0, DoorNums = new[] { 4, 6 }, DoorTs = new[] { 0.20f, 0.90f }, Poly = new[] { new Vector2(-496f, -59.1f), new Vector2(-415f, -59.1f), new Vector2(-415f, -88.6f), new Vector2(-496f, -88.6f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_24", Kind = "house", Floors = 4, Street = "AV. RIBEIRA DAS NAUS", DoorEdge = 1, DoorNums = new[] { 1 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(-429.31f, 141f), new Vector2(-281.88f, 141f), new Vector2(-281.88f, 113.7f), new Vector2(-429.31f, 113.7f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_33", Kind = "house", Floors = 3, Street = "RUA DO ALECRIM", DoorEdge = 3, DoorNums = new[] { 11, 15 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-360f, 97.1f), new Vector2(-336.4f, 97.1f), new Vector2(-336.4f, 6.1f), new Vector2(-360f, 6.1f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_36", Kind = "house", Floors = 5, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 22, 24 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-110.3f, -59.1f), new Vector2(-34.8f, -59.1f), new Vector2(-34.8f, -129.1f), new Vector2(-110.3f, -129.1f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_38", Kind = "house", Floors = 4, Street = "RUA DE SÃO PAULO", DoorEdge = 0, DoorNums = new[] { 34, 36 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(42.14f, -59.1f), new Vector2(145.51f, -59.1f), new Vector2(150.3f, -62.3f), new Vector2(105.66f, -129.1f), new Vector2(42.14f, -129.1f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_41", Kind = "house", Floors = 3, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 0, DoorNums = new[] { 5, 3 }, DoorTs = new[] { 0.30f, 0.70f }, Poly = new[] { new Vector2(243.82f, -124.79f), new Vector2(205.46f, -182.2f), new Vector2(165.65f, -155.6f), new Vector2(204.01f, -98.19f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_40", Kind = "house", Floors = 3, Street = "PÁTIO DO CORPO SANTO", DoorEdge = 0, DoorNums = new[] { 11, 9 }, DoorTs = new[] { 0.30f, 0.70f }, Poly = new[] { new Vector2(292.27f, -52.29f), new Vector2(253.04f, -110.99f), new Vector2(213.23f, -84.39f), new Vector2(252.46f, -25.69f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_53", Kind = "house", Floors = 3, Street = "RUA NOVA DO CARVALHO", DoorEdge = 0, DoorNums = new[] { 4, 6 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-357.99f, -6.1f), new Vector2(-199f, -6.1f), new Vector2(-199f, -42.5f), new Vector2(-307.33f, -42.5f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_52", Kind = "house", Floors = 4, Street = "RUA NOVA DO CARVALHO", DoorEdge = 3, DoorNums = new[] { 10, 12 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-96.46f, -6.1f), new Vector2(-144.78f, -42.5f), new Vector2(-199f, -42.5f), new Vector2(-199f, -6.1f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_13", Kind = "house", Floors = 5, Street = "RUA NOVA DO CARVALHO", DoorEdge = 0, DoorNums = new[] { 32, 34 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(41f, -6.1f), new Vector2(125.71f, -6.1f), new Vector2(125.71f, -42.5f), new Vector2(41f, -42.5f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_48", Kind = "house", Floors = 3, Street = "RUA NOVA DO CARVALHO", DoorEdge = 0, DoorNums = new[] { 40 }, DoorTs = new[] { 0.46f }, Poly = new[] { new Vector2(137.91f, -6.1f), new Vector2(207.96f, -6.1f), new Vector2(173.42f, -57.79f), new Vector2(150.54f, -42.5f), new Vector2(137.91f, -42.5f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_34", Kind = "house", Floors = 4, Street = "RUA DA BOAVISTA", DoorEdge = 0, DoorNums = new[] { 2, 4, 6 }, DoorTs = new[] { 0.20f, 0.50f, 0.80f }, Poly = new[] { new Vector2(-336.4f, 52.4f), new Vector2(-205f, 52.4f), new Vector2(-205f, 6.1f), new Vector2(-336.4f, 6.1f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_35", Kind = "house", Floors = 2, Street = "RUA DA BOAVISTA", DoorEdge = 0, DoorNums = new[] { 8, 10 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-205f, 52.4f), new Vector2(-131f, 52.4f), new Vector2(-131f, 6.1f), new Vector2(-205f, 6.1f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_50", Kind = "house", Floors = 3, Street = "RUA NOVA DO CARVALHO", DoorEdge = 1, DoorNums = new[] { 25 }, DoorTs = new[] { 0.45f }, Poly = new[] { new Vector2(28.8f, 52.4f), new Vector2(28.8f, 6.1f), new Vector2(-52.68f, 6.1f), new Vector2(8.78f, 52.4f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_12", Kind = "house", Floors = 4, Street = "RUA NOVA DO CARVALHO", DoorEdge = 2, DoorNums = new[] { 33, 31 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(41f, 52.4f), new Vector2(125.71f, 52.4f), new Vector2(125.71f, 6.1f), new Vector2(41f, 6.1f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_11", Kind = "house", Floors = 5, Street = "RUA NOVA DO CARVALHO", DoorEdge = 2, DoorNums = new[] { 41, 39 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(137.91f, 52.4f), new Vector2(247.05f, 52.4f), new Vector2(216.11f, 6.1f), new Vector2(137.91f, 6.1f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_21", Kind = "house", Floors = 4, Street = "AV. RIBEIRA DAS NAUS", DoorEdge = 0, DoorNums = new[] { 5, 7 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-265.28f, 125.2f), new Vector2(-180.57f, 125.2f), new Vector2(-180.57f, 97.1f), new Vector2(-265.28f, 97.1f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_19", Kind = "house", Floors = 3, Street = "AV. RIBEIRA DAS NAUS", DoorEdge = 0, DoorNums = new[] { 11, 13 }, DoorTs = new[] { 0.28f, 0.72f }, Poly = new[] { new Vector2(-168.37f, 125.2f), new Vector2(-83.66f, 125.2f), new Vector2(-83.66f, 97.1f), new Vector2(-168.37f, 97.1f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_17", Kind = "house", Floors = 5, Street = "AV. RIBEIRA DAS NAUS", DoorEdge = 0, DoorNums = new[] { 17, 19, 21 }, DoorTs = new[] { 0.20f, 0.50f, 0.80f }, Poly = new[] { new Vector2(-71.46f, 125.2f), new Vector2(28.8f, 125.2f), new Vector2(28.8f, 97.1f), new Vector2(-71.46f, 97.1f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_23", Kind = "house", Floors = 2, Street = "AV. RIBEIRA DAS NAUS", DoorEdge = 0, DoorNums = new[] { 31 }, DoorTs = new[] { 0.50f }, Poly = new[] { new Vector2(137.91f, 125.2f), new Vector2(191.73f, 125.2f), new Vector2(191.73f, 97.1f), new Vector2(137.91f, 97.1f) }, Color = new Color(0.65f, 0.30f, 0.24f) }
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
            for (int wi = 0; wi <= 10; wi++)
            {
                float wt = wi / 10f;
                pts.Add(new Vector2(-69.34f + wt * 15.13f, -5.7f + wt * 11.4f));
            }
            for (float bx = 29.8f; bx <= 40.2f; bx += 1.55f) { pts.Add(new Vector2(bx, -5.8f)); pts.Add(new Vector2(bx, 5.8f)); }
            for (float bx = 126.7f; bx <= 137.1f; bx += 1.55f) { pts.Add(new Vector2(bx, -5.8f)); pts.Add(new Vector2(bx, 5.8f)); }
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
                // Av. Ribeira das Naus = 11.0 m (4 vias reais x 2.75 m + faixa de estacionamento 2.0 m fora a Norte = 5 carros!)
                fillRect(4, 0, 3, H, whiteLine);
                fillRect(W - 7, 0, 3, H, whiteLine);
                fillRect(123, 0, 3, H, yellowLine);
                fillRect(129, 0, 3, H, yellowLine);
                for (int y = 8; y < H; y += 64) { fillRect(63, y, 3, 35, whiteLine); fillRect(190, y, 3, 35, whiteLine); }
            }
            else
            {
                // Bermas exteriores de estacionamento paralelo = 1.95 m cada lado logo apos o pial (2.80 m) na estrada de 11.0 m!
                fillRect(45, 0, 3, H, whiteLine);
                fillRect(W - 48, 0, 3, H, whiteLine);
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
                new StreetSignDef { Title = "RUA DA BOAVISTA", Sub = "CENTRO-SUL", BuildingId = "h_11", Edge = 0, T = 0.35f },
                new StreetSignDef { Title = "RUA DA BOAVISTA", Sub = "CENTRO-SUL", BuildingId = "hg_22", Edge = 2, T = 0.12f },
                new StreetSignDef { Title = "RUA BERNARDINO COSTA", Sub = "CAIS DO SODRÉ", BuildingId = "bar_tasca", Edge = 5, T = 0.18f },
                new StreetSignDef { Title = "RUA BERNARDINO COSTA", Sub = "CAIS DO SODRÉ", BuildingId = "bar_tasca", Edge = 5, T = 0.85f },
                new StreetSignDef { Title = "RUA BERNARDINO COSTA", Sub = "CAIS DO SODRÉ", BuildingId = "hg_22", Edge = 1, T = 0.78f },
                new StreetSignDef { Title = "RUA DOS REMOLARES", Sub = "ZONA OESTE", BuildingId = "hg_20", Edge = 3, T = 0.22f },
                new StreetSignDef { Title = "RUA DOS REMOLARES", Sub = "ZONA OESTE", BuildingId = "h_21", Edge = 3, T = 0.78f },
                new StreetSignDef { Title = "TRAVESSA DO CORPO SANTO", Sub = "LIGAÇÃO CENTRAL", BuildingId = "bar_musicbox", Edge = 1, T = 0.30f },
                new StreetSignDef { Title = "TRAVESSA DO CORPO SANTO", Sub = "LIGAÇÃO CENTRAL", BuildingId = "h_50", Edge = 2, T = 0.70f },
                new StreetSignDef { Title = "CALÇADA DO FERRAGIAL", Sub = "ACESSO PÁTIO NE", BuildingId = "h_40", Edge = 1, T = 0.50f },
                new StreetSignDef { Title = "CALÇADA DO FERRAGIAL", Sub = "ACESSO PÁTIO NE", BuildingId = "h_48", Edge = 2, T = 0.50f },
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
                new Vector3(44.0f, 0.05f, 126.2f),
                new Vector3(75.8f, 0.05f, 126.2f),
                new Vector3(122.8f, 0.05f, 126.2f),
                new Vector3(-376.0f, 0.05f, -14.0f),
                new Vector3(-339.8f, 0.05f, -42.0f)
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
            Material bridgeTruss = MakeMat(lit, new Color(0.44f, 0.11f, 0.09f));
            Material brPierMat = MakeMat(lit, new Color(0.42f, 0.44f, 0.47f));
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

            // Barreiras costeiras do Cais Sul (Z = 298.7 com Cais das Colunas no centro), flancos do Passadico, Oeste e Este
            addCoast("CaisSul_Poente", new Vector2(-415.0f, 298.7f), new Vector2(-12.0f, 298.7f));
            addCoast("CaisSul_Nascente", new Vector2(12.0f, 298.7f), new Vector2(395.0f, 298.7f));
            addCoast("Passadico_Oeste", new Vector2(-295.0f, 141.0f), new Vector2(-415.0f, 298.7f));
            addCoast("Passadico_Este", new Vector2(260.96f, 141.0f), new Vector2(395.0f, 298.7f));
            addCoast("Peninsula_SulOeste", new Vector2(-496.0f, 141.2f), new Vector2(-295.0f, 141.2f));
            addCoast("Peninsula_SulEste", new Vector2(260.96f, 141.2f), new Vector2(396.0f, 141.2f));
            addCoast("Peninsula_Oeste", new Vector2(-496.0f, -302.0f), new Vector2(-496.0f, 141.2f));
            addCoast("Peninsula_Este", new Vector2(396.0f, -302.0f), new Vector2(396.0f, 141.2f));

            // Gradeamento + 2 Colunas do Cais das Colunas (X = -12..+12, Z = 298.7)
            GameObject rail = GameObject.CreatePrimitive(PrimitiveType.Cube);
            rail.name = "Gradeamento_CaisDasColunas";
            rail.transform.SetParent(root.transform, false);
            rail.transform.position = new Vector3(0f, 0.56f, 298.7f);
            rail.transform.localScale = new Vector3(24.0f, 1.08f, 0.16f);
            rail.GetComponent<MeshRenderer>().sharedMaterial = ironMat;
            foreach (float cx in new[] { -11.8f, 11.8f })
            {
                GameObject col = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                col.transform.SetParent(root.transform, false);
                col.transform.position = new Vector3(cx, 2.3f, 299.3f);
                col.transform.localScale = new Vector3(1.08f, 2.3f, 1.08f);
                col.GetComponent<MeshRenderer>().sharedMaterial = parapetMat;
            }

            // Muro de contencao e Encosta Norte (Chiado / Alcantara — recebe o encontro Norte da Ponte 25 de Abril)
            GameObject nWall = GameObject.CreatePrimitive(PrimitiveType.Cube);
            nWall.name = "Muralha_EncostaNorte";
            nWall.transform.SetParent(root.transform, false);
            nWall.transform.position = new Vector3(-50f, 2.6f, -302f);
            nWall.transform.localScale = new Vector3(896f, 5.2f, 1.8f);
            nWall.GetComponent<MeshRenderer>().sharedMaterial = quayMat;

            GameObject northHill = GameObject.CreatePrimitive(PrimitiveType.Cube);
            northHill.name = "EncostaNorte_Lisboa";
            northHill.transform.SetParent(root.transform, false);
            northHill.transform.position = new Vector3(-80f, 22f, -372f);
            northHill.transform.rotation = Quaternion.Euler(9.2f, 0f, 0f);
            northHill.transform.localScale = new Vector3(1320f, 54f, 120f);
            DestroyImmediate(northHill.GetComponent<Collider>());
            northHill.GetComponent<MeshRenderer>().sharedMaterial = almadaMat;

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

            // Ponte 25 de Abril Completa (Almada Sul -> Torres 124m no Tejo -> Viaduto sobre os predios -> Encosta Norte, 1360 m)
            GameObject br = new GameObject("Ponte_25_de_Abril");
            br.transform.SetParent(root.transform, false);
            br.transform.position = new Vector3(-362.5f, 0f, 275.0f);
            br.transform.rotation = Quaternion.Euler(0f, Mathf.Atan2(245f, 1330f) * Mathf.Rad2Deg, 0f);
            const float deckLen = 1360f;
            const float deckY = 34.0f;

            GameObject deck = GameObject.CreatePrimitive(PrimitiveType.Cube);
            deck.transform.SetParent(br.transform, false);
            deck.transform.localPosition = new Vector3(0f, deckY + 1.1f, 0f);
            deck.transform.localScale = new Vector3(16f, 2.2f, deckLen);
            DestroyImmediate(deck.GetComponent<Collider>());
            deck.GetComponent<MeshRenderer>().sharedMaterial = bridgeRed;

            GameObject trussDeck = GameObject.CreatePrimitive(PrimitiveType.Cube);
            trussDeck.transform.SetParent(br.transform, false);
            trussDeck.transform.localPosition = new Vector3(0f, deckY - 1.9f, 0f);
            trussDeck.transform.localScale = new Vector3(14.2f, 3.8f, deckLen);
            DestroyImmediate(trussDeck.GetComponent<Collider>());
            trussDeck.GetComponent<MeshRenderer>().sharedMaterial = bridgeTruss;

            foreach (float gx in new[] { -7.8f, 7.8f })
            {
                GameObject guard = GameObject.CreatePrimitive(PrimitiveType.Cube);
                guard.transform.SetParent(br.transform, false);
                guard.transform.localPosition = new Vector3(gx, deckY + 2.6f, 0f);
                guard.transform.localScale = new Vector3(0.6f, 1.3f, deckLen);
                DestroyImmediate(guard.GetComponent<Collider>());
                guard.GetComponent<MeshRenderer>().sharedMaterial = bridgeRed;
            }

            const float tNorthZ = 168.0f;
            const float tSouthZ = 473.0f;
            const float towerMidZ = (tNorthZ + tSouthZ) * 0.5f;
            const float towerHalfSpan = (tSouthZ - tNorthZ) * 0.5f;
            const float towerTopY = 124.0f;
            foreach (float tz in new[] { tNorthZ, tSouthZ })
            {
                foreach (float tx in new[] { -9.2f, 9.2f })
                {
                    GameObject leg = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    leg.transform.SetParent(br.transform, false);
                    leg.transform.localPosition = new Vector3(tx, 59f, tz);
                    leg.transform.localScale = new Vector3(3.5f, 132f, 3.8f);
                    DestroyImmediate(leg.GetComponent<Collider>());
                    leg.GetComponent<MeshRenderer>().sharedMaterial = bridgeRed;
                }
                foreach (float ty in new[] { 54f, 86f, 118f })
                {
                    GameObject bar = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    bar.transform.SetParent(br.transform, false);
                    bar.transform.localPosition = new Vector3(0f, ty, tz);
                    bar.transform.localScale = new Vector3(21.4f, 3.2f, 2.8f);
                    DestroyImmediate(bar.GetComponent<Collider>());
                    bar.GetComponent<MeshRenderer>().sharedMaterial = bridgeRed;
                }
                GameObject waterPier = GameObject.CreatePrimitive(PrimitiveType.Cube);
                waterPier.transform.SetParent(br.transform, false);
                waterPier.transform.localPosition = new Vector3(0f, -1.5f, tz);
                waterPier.transform.localScale = new Vector3(28f, 14f, 14f);
                DestroyImmediate(waterPier.GetComponent<Collider>());
                waterPier.GetComponent<MeshRenderer>().sharedMaterial = brPierMat;
            }

            const float anchorNorthZ = 46.0f;
            const float anchorSouthZ = 670.0f;
            System.Func<float, float> cableY = (z) =>
            {
                if (z < tNorthZ)
                {
                    float t = Mathf.Clamp01((z - anchorNorthZ) / (tNorthZ - anchorNorthZ));
                    return deckY + 2.5f + (towerTopY - deckY - 4.5f) * Mathf.Pow(t, 1.45f);
                }
                if (z > tSouthZ)
                {
                    float t = Mathf.Clamp01((anchorSouthZ - z) / (anchorSouthZ - tSouthZ));
                    return deckY + 2.5f + (towerTopY - deckY - 4.5f) * Mathf.Pow(t, 1.45f);
                }
                float norm = (z - towerMidZ) / towerHalfSpan;
                return (deckY + 12.0f) + (towerTopY - deckY - 14.0f) * (norm * norm);
            };
            foreach (float side in new[] { -9.0f, 9.0f })
            {
                for (float z = anchorNorthZ; z < anchorSouthZ; z += 22f)
                {
                    float zN = Mathf.Min(anchorSouthZ, z + 22f);
                    Vector3 vA = new Vector3(side, cableY(z), z);
                    Vector3 vB = new Vector3(side, cableY(zN), zN);
                    Vector3 cDir = vB - vA;
                    float segLen = cDir.magnitude;
                    if (segLen >= 0.2f)
                    {
                        GameObject cab = GameObject.CreatePrimitive(PrimitiveType.Cube);
                        cab.transform.SetParent(br.transform, false);
                        cab.transform.localPosition = (vA + vB) * 0.5f;
                        cab.transform.localRotation = Quaternion.LookRotation(cDir);
                        cab.transform.localScale = new Vector3(1.05f, 1.05f, segLen);
                        DestroyImmediate(cab.GetComponent<Collider>());
                        cab.GetComponent<MeshRenderer>().sharedMaterial = bridgeRed;
                    }
                    float cy = cableY(z);
                    float drop = cy - deckY;
                    if (drop > 2.2f && Mathf.Abs(z - tNorthZ) > 9f && Mathf.Abs(z - tSouthZ) > 9f)
                    {
                        GameObject susp = GameObject.CreatePrimitive(PrimitiveType.Cube);
                        susp.transform.SetParent(br.transform, false);
                        susp.transform.localPosition = new Vector3(side, deckY + drop * 0.5f, z);
                        susp.transform.localScale = new Vector3(0.32f, drop, 0.32f);
                        DestroyImmediate(susp.GetComponent<Collider>());
                        susp.GetComponent<MeshRenderer>().sharedMaterial = bridgeRed;
                    }
                }
            }

            GameObject anchorBlockN = GameObject.CreatePrimitive(PrimitiveType.Cube);
            anchorBlockN.transform.SetParent(br.transform, false);
            anchorBlockN.transform.localPosition = new Vector3(0f, 16f, anchorNorthZ);
            anchorBlockN.transform.localScale = new Vector3(22f, 38f, 14f);
            DestroyImmediate(anchorBlockN.GetComponent<Collider>());
            anchorBlockN.GetComponent<MeshRenderer>().sharedMaterial = brPierMat;

            foreach (float pz in new[] { -149f, -244f, -356f, -447f, -549f, -641f })
            {
                foreach (float px in new[] { -5.6f, 5.6f })
                {
                    GameObject col = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    col.transform.SetParent(br.transform, false);
                    col.transform.localPosition = new Vector3(px, 15.25f, pz);
                    col.transform.localScale = new Vector3(2.6f, 32.5f, 4.2f);
                    DestroyImmediate(col.GetComponent<Collider>());
                    col.GetComponent<MeshRenderer>().sharedMaterial = brPierMat;
                }
                GameObject capBeam = GameObject.CreatePrimitive(PrimitiveType.Cube);
                capBeam.transform.SetParent(br.transform, false);
                capBeam.transform.localPosition = new Vector3(0f, 30.4f, pz);
                capBeam.transform.localScale = new Vector3(16.2f, 2.8f, 4.6f);
                DestroyImmediate(capBeam.GetComponent<Collider>());
                capBeam.GetComponent<MeshRenderer>().sharedMaterial = brPierMat;
            }

            foreach (float az in new[] { -676f, 676f })
            {
                GameObject abut = GameObject.CreatePrimitive(PrimitiveType.Cube);
                abut.transform.SetParent(br.transform, false);
                abut.transform.localPosition = new Vector3(0f, 18f, az);
                abut.transform.localScale = new Vector3(24f, 42f, 18f);
                DestroyImmediate(abut.GetComponent<Collider>());
                abut.GetComponent<MeshRenderer>().sharedMaterial = brPierMat;
            }

            // Margem Sul (Almada) + Colina e Cristo Rei Monumental
            GameObject southBank = GameObject.CreatePrimitive(PrimitiveType.Cube);
            southBank.name = "MargemSul_Almada";
            southBank.transform.SetParent(root.transform, false);
            southBank.transform.position = new Vector3(0f, 22f, 920f);
            southBank.transform.localScale = new Vector3(2400f, 56f, 180f);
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
            const float ParkW = 1.95f; // Largura das vagas paralelas logo apos o pial (encaixa nas estradas de 11.0 m = 5 carros!)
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
                                 b.Street == "PÁTIO DO CORPO SANTO" || b.Street == "RUA NOVA DO CARVALHO";
                float ts = b.Name == "hg_45" ? 0.46f : 0f;
                float te = b.Name == "hg_46" ? 0.55f : 1f;
                addFront(b, b.DoorEdge, ts, te, !isPedOnly);
            }

            (string id, int edge, float t0, float t1)[] extraRoadFronts =
            {
                ("h_12", 0, 0f, 1f), ("h_11", 0, 0f, 0.62f), ("bar_pensao", 3, 0f, 0.90f), ("h_50", 3, 0f, 1f),
                ("h_13", 2, 0f, 1f), ("bar_musicbox", 0, 0f, 0.88f), ("h_53", 2, 0f, 0.90f), ("h_52", 1, 0f, 0.90f),
                ("bar_musicbox", 1, 0f, 1f), ("h_50", 2, 0f, 1f), ("h_52", 0, 0f, 1f), ("bar_pensao", 0, 0f, 1f),
                ("h_24", 2, 0.36f, 1f), ("h_40", 1, 0f, 1f), ("h_41", 3, 0f, 1f), ("h_41", 1, 0f, 1f)
            };
            for (int i = 0; i < extraRoadFronts.Length; i++)
            {
                if (blockMap.TryGetValue(extraRoadFronts[i].id, out BlockDef eb))
                    addFront(eb, extraRoadFronts[i].edge, extraRoadFronts[i].t0, extraRoadFronts[i].t1, true);
            }

            (string id, int edge)[] extraPedFronts =
            {
                ("hg_20", 1), ("h_21", 1), ("hg_18", 3), ("h_19", 3),
                ("hg_18", 1), ("h_19", 1), ("hg_16", 3), ("h_17", 3),
                ("hg_16", 1), ("h_17", 1), ("hg_14", 3),
                ("bar_musicbox", 3), ("h_50", 0), ("h_13", 3), ("h_12", 3),
                ("hg_14", 1), ("hg_22", 3), ("h_23", 3),
                ("h_13", 1), ("h_12", 1), ("h_48", 4), ("h_11", 3),
                ("h_34", 2), ("h_35", 2),
                ("hg_29", 2), ("hg_28", 2), ("hg_29", 3), ("hg_28", 1),
                ("h_40", 3)
            };
            for (int i = 0; i < extraPedFronts.Length; i++)
            {
                if (blockMap.TryGetValue(extraPedFronts[i].id, out BlockDef pb))
                    addFront(pb, extraPedFronts[i].edge, 0f, 1f, false);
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
            addWall("Muro_ParqueSul_Oeste", new Vector2(41.00f, 97.10f), new Vector2(41.00f, 125.20f));
            addWall("Muro_ParqueSul_Este", new Vector2(125.71f, 97.10f), new Vector2(125.71f, 125.20f));
            addWall("Muro_ParqueSul_SulW", new Vector2(41.00f, 125.20f), new Vector2(77.00f, 125.20f));
            addWall("Muro_ParqueSul_SulE", new Vector2(89.80f, 125.20f), new Vector2(125.71f, 125.20f));
            addDualGate("Cancela_ParqueSul", new Vector2(77.00f, 125.20f), new Vector2(89.80f, 125.20f));

            // 2. Parque Oeste (muro Norte + muros diagonais SW/NE + cancelas centrais SAIDA/ENTRADA)
            addWall("Muro_ParqueOeste_Norte", new Vector2(-429.31f, -42.50f), new Vector2(-335.78f, -42.50f));
            Vector2 wA = new Vector2(-376.60f, -13.17f);
            Vector2 wB = new Vector2(-335.78f, -42.50f);
            Vector2 gStart = Vector2.Lerp(wA, wB, 0.36f);
            Vector2 gEnd = Vector2.Lerp(wA, wB, 0.62f);
            addWall("Muro_ParqueOeste_DiagSW", wA, gStart);
            addWall("Muro_ParqueOeste_DiagNE", gEnd, wB);
            addDualGate("Cancela_ParqueOeste", gStart, gEnd);
        }

        public static string GetStreetName(float px, float pz)
        {
            if (px >= 40.8f && px <= 126.0f && pz >= 96.8f && pz <= 125.5f) return "Parque de Estacionamento Sul (30×10)";
            if (px >= -430.0f && px <= -335.0f && pz >= -42.8f && pz <= -13.0f) return "Parque de Estacionamento Oeste";
            if (pz >= 141.0f) return "Largo do Cais do Sodré · Passadiço & Tejo";
            if (pz >= 125.0f && pz <= 141.2f && px >= -285f && px <= 210f) return "Av. Ribeira das Naus (4 Vias) · Cais do Sodré";
            if (px >= -72f && px <= 214f && pz >= -6.3f && pz <= 6.3f) return "Rua Nova do Carvalho · Pink Street";
            if (px >= -378f && px <= -358f && pz >= -14f && pz <= 115f) return "Rua do Alecrim · Casa de Nero";
            if (px >= -283f && px <= -264f && pz >= 52f && pz <= 141f) return "Rua dos Remolares · Cais do Sodré";
            if (px >= 191f && px <= 210f && pz >= 52f && pz <= 141f) return "Rua Bernardino Costa · Cais do Sodré";
            if (pz >= 52f && pz <= 69.5f && px >= -283f && px <= 210f) return "Rua da Boavista · Centro-Sul";
            if (pz >= -59.5f && pz <= -42.0f && px >= -426f && px <= 156f) return "Rua de São Paulo · Bairro Norte";
            if (px >= -360f && px <= -162f && pz >= -142.5f && pz <= -129.0f) return "Travessa de São Paulo · Pedonal";
            if (px >= 140f && pz <= -42f)
            {
                float v = px * 0.555570f + pz * 0.831470f;
                if (Mathf.Abs(v - 40.0f) <= 9.5f) return "Calçada do Ferragial · Acesso NE";
                return "Pátio do Corpo Santo · Garagem NE";
            }
            if (px >= -150f && px <= 16f && pz >= -52f && pz <= 62f)
            {
                float t = ((px + 142.0f) * 148.0f + (pz + 50.80f) * 111.5f) / (148.0f * 148.0f + 111.5f * 111.5f);
                if (t >= 0f && t <= 1f)
                {
                    float cx = -142.0f + t * 148.0f;
                    float cz = -50.80f + t * 111.5f;
                    if (Mathf.Sqrt((px - cx) * (px - cx) + (pz - cz) * (pz - cz)) <= 10.5f) return "Travessa do Corpo Santo";
                }
            }
            if (pz >= -6.3f && pz <= 6.3f && px >= -370f && px < -72f) return "Rua Nova do Carvalho (Oeste · Pedonal)";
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
