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
        }

        private struct StrokeDef
        {
            public float Width;
            public bool Closed;
            public int[] SegLanes;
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
            Material parkMat = MakeMat(lit, new Color(0.15f, 0.19f, 0.26f));
            Material kioskMat = MakeMat(lit, new Color(0.12f, 0.25f, 0.69f));

            // 1. Base urbana + Rio Tejo (Z > 322) + Grande Passadico (trapezio exato do PDF)
            GameObject ground = GameObject.CreatePrimitive(PrimitiveType.Cube);
            ground.name = "Masterplan_BaseChao";
            ground.transform.SetParent(transform, false);
            ground.transform.position = new Vector3(0f, -0.56f, -40f);
            ground.transform.localScale = new Vector3(1500f, 1f, 1200f);
            ground.GetComponent<MeshRenderer>().sharedMaterial = baseMat;

            GameObject water = GameObject.CreatePrimitive(PrimitiveType.Cube);
            water.name = "Masterplan_RioTejo";
            water.transform.SetParent(transform, false);
            water.transform.position = new Vector3(0f, -1.35f, 322f + 275f);
            water.transform.localScale = new Vector3(1700f, 1f, 560f);
            water.GetComponent<MeshRenderer>().sharedMaterial = waterMat;

            Vector2[] boardwalkPoly =
            {
                new Vector2(-334.38f, 164.31f), new Vector2(-440.19f, 321.99f),
                new Vector2(440.19f, 321.99f),  new Vector2(311.63f, 164.31f)
            };
            BuildExtruded("Masterplan_Passadico", boardwalkPoly, 0.04f, 0f, boardMat, true);

            // 2. Estradas Principais para Carros com MARCAÇÕES DE DOIS SENTIDOS (4 vias no Cais Sul / 2 vias no resto!)
            Material road2Mat = MakeTexturedMat(lit, MakeMarkedRoadTexture(2));
            Material road4Mat = MakeTexturedMat(lit, MakeMarkedRoadTexture(4));
            StrokeDef[] roadStrokes =
            {
                new StrokeDef { Width = 28f, Closed = false, SegLanes = new[] { 2 },          Pts = new[] { new Vector2(-154.58f, -70.96f), new Vector2(28.79f, 67.93f) } },
                new StrokeDef { Width = 28f, Closed = false, SegLanes = new[] { 2 },          Pts = new[] { new Vector2(-258.52f, -6.57f), new Vector2(-69.57f, -6.57f) } },
                new StrokeDef { Width = 28f, Closed = false, SegLanes = new[] { 2, 2 },       Pts = new[] { new Vector2(270.90f, -125.55f), new Vector2(172.22f, -70.96f), new Vector2(-359.73f, -70.96f) } },
                new StrokeDef { Width = 28f, Closed = true,  SegLanes = new[] { 4, 2, 2, 2 }, Pts = new[] { new Vector2(-318.88f, 152.35f), new Vector2(244.84f, 152.35f), new Vector2(244.84f, 67.93f), new Vector2(-318.88f, 67.93f) } },
                new StrokeDef { Width = 28f, Closed = false, SegLanes = new[] { 2, 2, 2 },    Pts = new[] { new Vector2(-274.40f, -66.42f), new Vector2(-372.44f, -8.32f), new Vector2(-372.44f, 112.41f), new Vector2(-318.88f, 112.41f) } }
            };
            for (int i = 0; i < roadStrokes.Length; i++) BuildMarkedRoadRibbon($"Estrada_{i + 1}", roadStrokes[i], 0.048f, road2Mat, road4Mat);

            // Tampas lisas de asfalto nos 12 cruzamentos rodoviarios (evita faixas sobrepostas nas curvas!)
            Vector2[] junctions =
            {
                new Vector2(-318.88f, 152.35f), new Vector2(244.84f, 152.35f), new Vector2(244.84f, 67.93f), new Vector2(-318.88f, 67.93f),
                new Vector2(-318.88f, 112.41f), new Vector2(-372.44f, 112.41f), new Vector2(-372.44f, -8.32f), new Vector2(-274.40f, -66.42f),
                new Vector2(-154.58f, -70.96f), new Vector2(28.79f, 67.93f), new Vector2(-69.57f, -6.57f), new Vector2(172.22f, -70.96f)
            };
            for (int ji = 0; ji < junctions.Length; ji++)
            {
                Vector2[] cap = new Vector2[16];
                for (int k = 0; k < 16; k++)
                {
                    float ang = (k / 16f) * Mathf.PI * 2f;
                    cap[k] = new Vector2(junctions[ji].x + Mathf.Cos(ang) * 14f, junctions[ji].y + Mathf.Sin(ang) * 14f);
                }
                BuildExtruded($"Cruzamento_{ji + 1}", cap, 0.02f, 0.034f, roadMat, false);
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

            StrokeDef pinkStroke = new StrokeDef { Width = 28f, Closed = false, Pts = new[] { new Vector2(-58.89f, -6.57f), new Vector2(244.84f, -6.57f) } };
            BuildStrokeRibbon("PinkStreet_Pedonal", pinkStroke, 0.06f, 0.035f, pinkMat);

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
                new BlockDef { Name = "hero_house", Kind = "hero_house", Floors = 4, Poly = new[] { new Vector2(-440.19f, 126.5f), new Vector2(-387.48f, 126.5f), new Vector2(-387.48f, -13.17f), new Vector2(-440.19f, -13.17f) }, Color = new Color(0.23f, 0.28f, 0.53f) },
                new BlockDef { Name = "h_west_corner", Kind = "house", Floors = 4, Poly = new[] { new Vector2(-476.0f, -13.17f), new Vector2(-440.19f, -13.17f), new Vector2(-440.19f, -57.0f), new Vector2(-476.0f, -57.0f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "park_west", Kind = "parking", Floors = 0, Poly = new[] { new Vector2(-440.19f, -57.0f), new Vector2(-440.19f, -13.17f), new Vector2(-387.48f, -13.17f), new Vector2(-318.88f, -57.0f) }, Color = parkMat.color },
                new BlockDef { Name = "park_south", Kind = "parking", Floors = 0, Poly = new[] { new Vector2(59.69f, 138.3f), new Vector2(144.4f, 138.3f), new Vector2(144.4f, 110.2f), new Vector2(59.69f, 110.2f) }, Color = parkMat.color },

                // 4 Bares e Discotecas + 1 Garagem do Videoclip (recortada fora da estrada NE, entrada pelo Patio NE)
                new BlockDef { Name = "bar_musicbox", Kind = "bar", Floors = 1, Poly = new[] { new Vector2(28.79f, -57.0f), new Vector2(-111.4f, -57.0f), new Vector2(-62.89f, -20.6f), new Vector2(28.79f, -20.6f) }, Color = new Color(0.72f, 0.25f, 0.12f) },
                new BlockDef { Name = "bar_pensao", Kind = "bar", Floors = 3, Poly = new[] { new Vector2(-15.77f, 53.8f), new Vector2(-77.6f, 7.5f), new Vector2(-129.16f, 7.5f), new Vector2(-129.16f, 53.8f) }, Color = new Color(0.61f, 0.16f, 0.28f) },
                new BlockDef { Name = "bar_elecuente", Kind = "bar", Floors = 2, Poly = new[] { new Vector2(322.99f, 28.67f), new Vector2(242.79f, -91.35f), new Vector2(202.98f, -64.75f), new Vector2(283.18f, 55.27f) }, Color = new Color(0.43f, 0.16f, 0.66f) },
                new BlockDef { Name = "bar_tasca", Kind = "bar", Floors = 1, Poly = new[] { new Vector2(259.0f, 164.31f), new Vector2(311.63f, 164.31f), new Vector2(311.63f, 55.3f), new Vector2(259.0f, 55.3f) }, Color = new Color(0.06f, 0.46f, 0.43f) },
                new BlockDef { Name = "garage_main", Kind = "garage_only", Floors = 1, Poly = new[] { new Vector2(223.29f, -125.3f), new Vector2(144.02f, -243.93f), new Vector2(90.31f, -208.04f), new Vector2(169.58f, -89.41f) }, Color = new Color(0.36f, 0.48f, 0.38f) },

                // 17 Casas com Garagem por baixo (alinhadas por fila sem degraus nem invasoes!)
                new BlockDef { Name = "hg_20", Kind = "house_garage", Floors = 4, Poly = new[] { new Vector2(-303.63f, 110.2f), new Vector2(-218.91f, 110.2f), new Vector2(-218.91f, 82.0f), new Vector2(-303.63f, 82.0f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_18", Kind = "house_garage", Floors = 3, Poly = new[] { new Vector2(-191.11f, 110.2f), new Vector2(-106.4f, 110.2f), new Vector2(-106.4f, 82.0f), new Vector2(-191.11f, 82.0f) }, Color = new Color(0.55f, 0.49f, 0.36f) },
                new BlockDef { Name = "hg_16", Kind = "house_garage", Floors = 4, Poly = new[] { new Vector2(-73.26f, 110.2f), new Vector2(27.0f, 110.2f), new Vector2(27.0f, 82.0f), new Vector2(-73.26f, 82.0f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_14", Kind = "house_garage", Floors = 5, Poly = new[] { new Vector2(59.69f, 110.2f), new Vector2(144.4f, 110.2f), new Vector2(144.4f, 82.0f), new Vector2(59.69f, 82.0f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_22", Kind = "house_garage", Floors = 3, Poly = new[] { new Vector2(176.68f, 110.2f), new Vector2(230.5f, 110.2f), new Vector2(230.5f, 82.0f), new Vector2(176.68f, 82.0f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_26", Kind = "house_garage", Floors = 4, Poly = new[] { new Vector2(-379.5f, -86.5f), new Vector2(-323.43f, -86.5f), new Vector2(-323.43f, -226.81f), new Vector2(-379.5f, -226.81f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_31", Kind = "house_garage", Floors = 5, Poly = new[] { new Vector2(-323.43f, -192.67f), new Vector2(-217.4f, -192.67f), new Vector2(-217.4f, -260.5f), new Vector2(-323.43f, -260.5f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_30", Kind = "house_garage", Floors = 4, Poly = new[] { new Vector2(-217.4f, -192.67f), new Vector2(-111.4f, -192.67f), new Vector2(-111.4f, -260.5f), new Vector2(-217.4f, -260.5f) }, Color = new Color(0.55f, 0.49f, 0.36f) },
                new BlockDef { Name = "hg_27", Kind = "house_garage", Floors = 4, Poly = new[] { new Vector2(-111.4f, -86.5f), new Vector2(-58.7f, -86.5f), new Vector2(-58.7f, -226.81f), new Vector2(-111.4f, -226.81f) }, Color = new Color(0.55f, 0.49f, 0.36f) },
                new BlockDef { Name = "hg_29", Kind = "house_garage", Floors = 3, Poly = new[] { new Vector2(-292.11f, -86.5f), new Vector2(-218.8f, -86.5f), new Vector2(-218.8f, -157.13f), new Vector2(-292.11f, -157.13f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_28", Kind = "house_garage", Floors = 3, Poly = new[] { new Vector2(-218.8f, -86.5f), new Vector2(-145.53f, -86.5f), new Vector2(-145.53f, -157.13f), new Vector2(-218.8f, -157.13f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_37", Kind = "house_garage", Floors = 4, Poly = new[] { new Vector2(16.8f, -86.5f), new Vector2(93.74f, -86.5f), new Vector2(93.74f, -156.5f), new Vector2(16.8f, -156.5f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_46", Kind = "house_garage", Floors = 4, Poly = new[] { new Vector2(269.5f, -264.2f), new Vector2(239.74f, -308.26f), new Vector2(144.02f, -243.93f), new Vector2(174.18f, -201.37f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_39", Kind = "house_garage", Floors = 5, Poly = new[] { new Vector2(313.44f, -199.67f), new Vector2(270.26f, -265.73f), new Vector2(230.45f, -239.13f), new Vector2(273.63f, -173.06f) }, Color = new Color(0.55f, 0.49f, 0.36f) },
                new BlockDef { Name = "hg_43", Kind = "house_garage", Floors = 4, Poly = new[] { new Vector2(356.38f, -135.4f), new Vector2(313.44f, -199.67f), new Vector2(273.63f, -173.06f), new Vector2(316.57f, -108.79f) }, Color = new Color(0.61f, 0.55f, 0.41f) },
                new BlockDef { Name = "hg_44", Kind = "house_garage", Floors = 5, Poly = new[] { new Vector2(399.26f, -69.53f), new Vector2(356.38f, -135.4f), new Vector2(316.57f, -108.79f), new Vector2(358.78f, -45.64f) }, Color = new Color(0.49f, 0.54f, 0.42f) },
                new BlockDef { Name = "hg_45", Kind = "house_garage", Floors = 3, Poly = new[] { new Vector2(428.39f, -25.92f), new Vector2(399.26f, -69.53f), new Vector2(304.56f, -6.25f), new Vector2(333.69f, 37.36f) }, Color = new Color(0.55f, 0.49f, 0.36f) },

                // 20 Moradias de 2 a 5 andares (alinhadas por fila e com cantos limpos fora das estradas!)
                new BlockDef { Name = "h_32", Kind = "house", Floors = 3, Poly = new[] { new Vector2(-440.19f, -57.0f), new Vector2(-359.73f, -57.0f), new Vector2(-359.73f, -86.5f), new Vector2(-440.19f, -86.5f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_24", Kind = "house", Floors = 4, Poly = new[] { new Vector2(-440.19f, 164.31f), new Vector2(-333.2f, 164.31f), new Vector2(-333.2f, 126.5f), new Vector2(-440.19f, 126.5f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_33", Kind = "house", Floors = 3, Poly = new[] { new Vector2(-358.1f, 98.2f), new Vector2(-334.47f, 98.2f), new Vector2(-334.47f, 7.5f), new Vector2(-358.1f, 7.5f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_36", Kind = "house", Floors = 5, Poly = new[] { new Vector2(-58.7f, -86.5f), new Vector2(16.8f, -86.5f), new Vector2(16.8f, -156.5f), new Vector2(-58.7f, -156.5f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_38", Kind = "house", Floors = 4, Poly = new[] { new Vector2(93.74f, -86.5f), new Vector2(169.58f, -86.5f), new Vector2(169.58f, -89.41f), new Vector2(124.75f, -156.5f), new Vector2(93.74f, -156.5f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_41", Kind = "house", Floors = 3, Poly = new[] { new Vector2(261.58f, -143.67f), new Vector2(222.59f, -202.01f), new Vector2(187.64f, -178.66f), new Vector2(226.62f, -120.31f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_40", Kind = "house", Floors = 3, Poly = new[] { new Vector2(321.3f, -54.28f), new Vector2(282.13f, -112.9f), new Vector2(242.32f, -86.3f), new Vector2(281.49f, -27.68f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_53", Kind = "house", Floors = 3, Poly = new[] { new Vector2(-321.5f, -20.6f), new Vector2(-212.91f, -20.6f), new Vector2(-212.91f, -57.0f), new Vector2(-261.0f, -57.0f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_52", Kind = "house", Floors = 4, Poly = new[] { new Vector2(-116.5f, -20.6f), new Vector2(-162.0f, -57.0f), new Vector2(-212.91f, -57.0f), new Vector2(-212.91f, -20.6f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_13", Kind = "house", Floors = 5, Poly = new[] { new Vector2(59.29f, -20.6f), new Vector2(144.0f, -20.6f), new Vector2(144.0f, -57.0f), new Vector2(59.29f, -57.0f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_48", Kind = "house", Floors = 3, Poly = new[] { new Vector2(202.98f, -64.75f), new Vector2(176.84f, -57.0f), new Vector2(175.08f, -20.6f), new Vector2(232.48f, -20.6f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_34", Kind = "house", Floors = 4, Poly = new[] { new Vector2(-334.47f, 53.8f), new Vector2(-203.1f, 53.8f), new Vector2(-203.1f, 7.5f), new Vector2(-334.47f, 7.5f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_35", Kind = "house", Floors = 2, Poly = new[] { new Vector2(-203.1f, 53.8f), new Vector2(-129.16f, 53.8f), new Vector2(-129.16f, 7.5f), new Vector2(-203.1f, 7.5f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_50", Kind = "house", Floors = 3, Poly = new[] { new Vector2(28.79f, 49.0f), new Vector2(28.79f, 7.5f), new Vector2(-20.0f, 7.5f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_12", Kind = "house", Floors = 4, Poly = new[] { new Vector2(59.29f, 53.8f), new Vector2(144.0f, 53.8f), new Vector2(144.0f, 7.5f), new Vector2(59.29f, 7.5f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_11", Kind = "house", Floors = 5, Poly = new[] { new Vector2(175.08f, 53.8f), new Vector2(282.2f, 53.8f), new Vector2(251.26f, 7.5f), new Vector2(175.08f, 7.5f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_21", Kind = "house", Floors = 4, Poly = new[] { new Vector2(-303.63f, 138.3f), new Vector2(-218.91f, 138.3f), new Vector2(-218.91f, 110.2f), new Vector2(-303.63f, 110.2f) }, Color = new Color(0.72f, 0.35f, 0.28f) },
                new BlockDef { Name = "h_19", Kind = "house", Floors = 3, Poly = new[] { new Vector2(-191.11f, 138.3f), new Vector2(-106.4f, 138.3f), new Vector2(-106.4f, 110.2f), new Vector2(-191.11f, 110.2f) }, Color = new Color(0.77f, 0.42f, 0.31f) },
                new BlockDef { Name = "h_17", Kind = "house", Floors = 5, Poly = new[] { new Vector2(-73.26f, 138.3f), new Vector2(27.0f, 138.3f), new Vector2(27.0f, 110.2f), new Vector2(-73.26f, 110.2f) }, Color = new Color(0.65f, 0.30f, 0.24f) },
                new BlockDef { Name = "h_23", Kind = "house", Floors = 2, Poly = new[] { new Vector2(176.68f, 138.3f), new Vector2(230.5f, 138.3f), new Vector2(230.5f, 110.2f), new Vector2(176.68f, 110.2f) }, Color = new Color(0.65f, 0.30f, 0.24f) }
            };

            Dictionary<Color, Material> matCache = new Dictionary<Color, Material>();
            for (int i = 0; i < blocks.Count; i++)
            {
                BlockDef b = blocks[i];
                if (b.Kind == "parking")
                {
                    BuildExtruded(b.Name, b.Poly, 0.06f, 0.02f, parkMat, false);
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
            for (float bz = -19.6f; bz <= 6.8f; bz += 1.55f) pts.Add(new Vector2(-57.5f, bz));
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
                float tileM = lanes == 4 ? 24f : 22f;
                float vRep = Mathf.Max(0.5f, len / tileM);
                Vector2 r = new Vector2(-d.y / len, d.x / len) * hw;

                GameObject go = new GameObject($"{prefix}_S{i + 1}_{(lanes == 4 ? "4Vias" : "2Vias")}");
                go.transform.SetParent(transform, false);
                Mesh m = new Mesh();
                m.vertices = new[]
                {
                    new Vector3(a.x - r.x, yTop, a.y - r.y),
                    new Vector3(a.x + r.x, yTop, a.y + r.y),
                    new Vector3(b.x + r.x, yTop, b.y + r.y),
                    new Vector3(b.x - r.x, yTop, b.y - r.y)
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
                fillRect(11, 0, 4, H, whiteLine);
                fillRect(W - 15, 0, 4, H, whiteLine);
                fillRect(123, 0, 3, H, yellowLine);
                fillRect(130, 0, 3, H, yellowLine);
                for (int y = 8; y < H; y += 64) { fillRect(68, y, 3, 35, whiteLine); fillRect(184, y, 3, 35, whiteLine); }
            }
            else
            {
                fillRect(33, 0, 4, H, whiteLine);
                fillRect(W - 37, 0, 4, H, whiteLine);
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
    }
}
