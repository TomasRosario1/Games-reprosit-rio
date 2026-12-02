using System.IO;
using UnityEngine;
using AlbumExperimental.Core;
using AlbumExperimental.Lighting;
using AlbumExperimental.NPC;

namespace AlbumExperimental.World
{
    /// <summary>
    /// Constroi a zona 100% Pink Street / Cais do Sodre respeitando as cotas
    /// anti-Z-fighting (GameConfig.SurfaceY) e colocando candeeiros com
    /// StreetLampGlare (halo radial + difracao palpebral) e NPCs dos 6 grupos urbanos.
    /// </summary>
    public class PinkStreetBuilder : MonoBehaviour
    {
        [Header("Construtor Automatico")]
        public bool buildOnStart = true;

        private void Start()
        {
            if (buildOnStart && transform.childCount == 0)
                BuildPinkStreetBase();
        }

        public void BuildPinkStreetBase()
        {
            Shader litShader = Shader.Find("Universal Render Pipeline/Lit");
            if (litShader == null) litShader = Shader.Find("Standard");

            // 1. Chao base da zona Pink Street / Cais do Sodre (y = 0.00)
            CreateBox("Chao_CaisDoSodre", new Vector3(0f, GameConfig.SurfaceY.GroundBase - 0.5f, 12f),
                new Vector3(340f, 1f, 250f), MakeMat(litShader, new Color(0.24f, 0.24f, 0.26f)));

            // 2. Pavimento Rosa da Rua Nova do Carvalho (y = 0.065 — zero sobreposicao!)
            CreateBox("Pavimento_PinkStreet", new Vector3(-4f, GameConfig.SurfaceY.PinkPaving - 0.02f, -4f),
                new Vector3(110f, 0.04f, 11f), MakeMat(litShader, new Color(0.84f, 0.42f, 0.62f)), 14f);

            // 3. Avenida 24 de Julho (y = 0.04)
            CreateBox("Av_24_de_Julho", new Vector3(0f, GameConfig.SurfaceY.RoadMain - 0.02f, 94f),
                new Vector3(330f, 0.04f, 18f), MakeMat(litShader, new Color(0.16f, 0.17f, 0.19f)));

            // 4. Rio Tejo a Sul (y = -2.20)
            CreateBox("Rio_Tejo", new Vector3(0f, GameConfig.SurfaceY.WaterLevel - 0.1f, 260f),
                new Vector3(1400f, 0.2f, 340f), MakeMat(litShader, new Color(0.06f, 0.11f, 0.18f)));

            // 5. Marcos dos 6 espacos herois (Prédio 1.o Direito, Music Box, Pensao Amor, Elecuente, Tasca, Garagem)
            CreateVenueBlock("Predio_PinkStreet_1Dir", new Vector3(-30f, GameConfig.SurfaceY.BuildingBase, 35f), new Vector3(16f, 16f, 32f), litShader, new Color(0.56f, 0.48f, 0.38f));
            CreateVenueBlock("Bar_MusicBox", new Vector3(30f, GameConfig.SurfaceY.BuildingBase, 7f), new Vector3(16f, 12f, 18f), litShader, new Color(0.60f, 0.34f, 0.22f));
            CreateVenueBlock("Bar_PensaoAmor", new Vector3(-10f, GameConfig.SurfaceY.BuildingBase, -19f), new Vector3(16f, 13f, 14f), litShader, new Color(0.54f, 0.20f, 0.30f));
            CreateVenueBlock("Discoteca_Elecuente", new Vector3(-46f, GameConfig.SurfaceY.BuildingBase, -43f), new Vector3(20f, 11f, 26f), litShader, new Color(0.28f, 0.14f, 0.44f));
            CreateVenueBlock("Tasca_do_Cais", new Vector3(-64f, GameConfig.SurfaceY.BuildingBase, 65f), new Vector3(16f, 10f, 14f), litShader, new Color(0.32f, 0.44f, 0.56f));
            CreateVenueBlock("Garagem_Videoclip", new Vector3(56f, GameConfig.SurfaceY.BuildingBase, 64f), new Vector3(20f, 8f, 20f), litShader, new Color(0.26f, 0.28f, 0.32f));

            // 6. Candeeiros de vapor de sodio com Halo Radial + Difracao Palpebral
            Vector3[] lampPositions =
            {
                new Vector3(-34f, 0f, -13f), new Vector3(-16f, 0f, -6f), new Vector3(4f, 0f, 1f),
                new Vector3(22f, 0f, 7f), new Vector3(-17f, 0f, 24f), new Vector3(-17f, 0f, 44f),
                new Vector3(-30f, 0f, 82f), new Vector3(15f, 0f, 82f), new Vector3(55f, 0f, 82f)
            };
            for (int i = 0; i < lampPositions.Length; i++)
                CreateStreetLamp($"Candeeiro_Sodio_{i + 1}", lampPositions[i], litShader, i % 3 == 0);

            // 7. 6 NPCs representantes dos 6 grupos urbanos na Pink Street
            UrbanGroup[] groups = { UrbanGroup.Beto, UrbanGroup.Alternativo, UrbanGroup.Chunga, UrbanGroup.Emo, UrbanGroup.Normal, UrbanGroup.Indie };
            for (int i = 0; i < groups.Length; i++)
            {
                GameObject npcGo = GameObject.CreatePrimitive(PrimitiveType.Capsule);
                npcGo.name = $"NPC_{groups[i]}_{i + 1}";
                npcGo.transform.SetParent(transform, false);
                Vector3 a = new Vector3(-30f + i * 10f, 1.0f, -8f + (i % 2) * 14f);
                Vector3 b = a + new Vector3(14f, 0f, 4f);
                npcGo.transform.position = a;
                UrbanNpcAgent agent = npcGo.AddComponent<UrbanNpcAgent>();
                agent.displayName = $"Lisboeta #{i + 1}";
                agent.group = groups[i];
                agent.pointA = a;
                agent.pointB = b;
            }

            string osmPath = Path.Combine(Application.streamingAssetsPath, "web_sync", "assets", "maps", "pink_street_osm.json");
            if (File.Exists(osmPath))
                Debug.Log($"[PinkStreetBuilder] Dataset OSM pronto em: {osmPath}");
        }

        private void CreateVenueBlock(string vName, Vector3 baseCenter, Vector3 size, Shader shader, Color col)
        {
            CreateBox(vName, new Vector3(baseCenter.x, baseCenter.y + size.y * 0.5f, baseCenter.z), size, MakeMat(shader, col));
        }

        private void CreateStreetLamp(string lName, Vector3 pos, Shader shader, bool withPointLight)
        {
            GameObject root = new GameObject(lName);
            root.transform.SetParent(transform, false);
            root.transform.position = pos;

            GameObject pole = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            pole.name = "Poste";
            pole.transform.SetParent(root.transform, false);
            pole.transform.localPosition = new Vector3(0f, 3.5f, 0f);
            pole.transform.localScale = new Vector3(0.22f, 3.5f, 0.22f);
            pole.GetComponent<MeshRenderer>().sharedMaterial = MakeMat(shader, new Color(0.14f, 0.15f, 0.17f));

            GameObject bulb = new GameObject("LuminariaGlare");
            bulb.transform.SetParent(root.transform, false);
            bulb.transform.localPosition = new Vector3(0f, 6.72f, 0f);
            bulb.AddComponent<StreetLampGlare>();

            if (withPointLight)
            {
                Light pl = bulb.AddComponent<Light>();
                pl.type = LightType.Point;
                pl.color = new Color(1.0f, 0.71f, 0.40f);
                pl.intensity = 18f;
                pl.range = 32f;
            }
        }

        private void CreateBox(string bName, Vector3 pos, Vector3 size, Material mat, float yawDeg = 0f)
        {
            GameObject go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = bName;
            go.transform.SetParent(transform, false);
            go.transform.position = pos;
            go.transform.rotation = Quaternion.Euler(0f, yawDeg, 0f);
            go.transform.localScale = size;
            go.GetComponent<MeshRenderer>().sharedMaterial = mat;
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
