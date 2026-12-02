#if UNITY_EDITOR
using System.Diagnostics;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using AlbumExperimental.Animation;
using AlbumExperimental.Audio;
using AlbumExperimental.Core;
using AlbumExperimental.Missions;
using AlbumExperimental.NPC;
using AlbumExperimental.Player;
using AlbumExperimental.UI;
using AlbumExperimental.World;

namespace AlbumExperimental.EditorTools
{
    /// <summary>
    /// Menu de 2 cliques dentro da Unity:
    /// 1. Sincronizar Assets da Web (web/assets + web/musicas -> ImportedWebAssets + StreamingAssets)
    /// 2. Criar / Atualizar Cena Pink Street pronta a carregar em Play!
    /// </summary>
    public static class AlbumExperimentalSetup
    {
        [MenuItem("Álbum Experimental/1. Sincronizar Assets da Web")]
        public static void SyncWebAssets()
        {
            string unityRoot = Directory.GetParent(Application.dataPath).FullName;
            string psScript = Path.Combine(unityRoot, "sincronizar_assets_web.ps1");
            if (!File.Exists(psScript))
            {
                UnityEngine.Debug.LogError("Script sincronizar_assets_web.ps1 nao encontrado em: " + psScript);
                return;
            }
            ProcessStartInfo psi = new ProcessStartInfo("powershell.exe",
                $"-NoProfile -ExecutionPolicy Bypass -File \"{psScript}\"")
            {
                UseShellExecute = false,
                CreateNoWindow = true
            };
            using (Process proc = Process.Start(psi))
            {
                proc?.WaitForExit();
            }
            AssetDatabase.Refresh();
            UnityEngine.Debug.Log("[Album Experimental] Assets da Edicao Web sincronizados com sucesso para a Unity!");
        }

        [MenuItem("Álbum Experimental/2. Criar Cena Pink Street")]
        public static void BuildPinkStreetScene()
        {
            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            // Ambiente noturno de Lisboa (regra de escuridao controlada)
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(0.06f, 0.07f, 0.11f);
            RenderSettings.fog = true;
            RenderSettings.fogColor = new Color(0.04f, 0.04f, 0.07f);
            RenderSettings.fogDensity = 0.0085f;

            // Luar noturno subtil
            GameObject moonGo = new GameObject("Luar_Lisboa");
            Light moon = moonGo.AddComponent<Light>();
            moon.type = LightType.Directional;
            moon.color = new Color(0.62f, 0.72f, 0.94f);
            moon.intensity = 0.36f;
            moon.shadows = LightShadows.Soft;
            moonGo.transform.rotation = Quaternion.Euler(42f, -35f, 0f);

            // Mundo Pink Street
            GameObject worldGo = new GameObject("PinkStreet_World");
            PinkStreetBuilder builder = worldGo.AddComponent<PinkStreetBuilder>();
            builder.BuildPinkStreetBase();

            // Protagonista Nero Dancho (pronto para receber o modelo .glb + Humanoid Animator!)
            GameObject neroGo = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            neroGo.name = "NeroDancho_Player";
            neroGo.transform.position = new Vector3(-18f, 1.05f, 14f);
            Object.DestroyImmediate(neroGo.GetComponent<CapsuleCollider>());
            CharacterController cc = neroGo.AddComponent<CharacterController>();
            cc.height = 1.8f;
            cc.radius = 0.38f;
            NeroController neroCtrl = neroGo.AddComponent<NeroController>();
            AnimationPackLibrary animLib = AnimationPackLibrary.LoadDefault();
            neroCtrl.animationLibrary = animLib;

            // Publico da Discoteca Elecuente (14 dancarinos com distribuicao 90% Shy Dancing 1 / 9% MC Sample / 1% Human Dance)
            GameObject crowdRoot = new GameObject("Elecuente_PartyDancers");
            for (int d = 0; d < 14; d++)
            {
                GameObject dGo = GameObject.CreatePrimitive(PrimitiveType.Capsule);
                dGo.name = $"Dancer_Elecuente_{d + 1:00}";
                dGo.transform.SetParent(crowdRoot.transform, false);
                float sx = -39.5f - (d % 4) * 2.4f;
                float sz = -36.5f - (d / 4) * 3.6f;
                dGo.transform.position = new Vector3(sx, GameConfig.SurfaceY.RoadMain + 1.0f, sz);
                dGo.transform.rotation = Quaternion.Euler(0f, -90f, 0f);
                UrbanNpcAgent agent = dGo.AddComponent<UrbanNpcAgent>();
                agent.displayName = $"Público Elecuente #{d + 1}";
                agent.group = (UrbanGroup)(d % 6);
                agent.isPartyDancer = true;
                agent.animationLibrary = animLib;
                agent.assignedDanceStyle = animLib != null
                    ? animLib.RollPartyDanceStyle()
                    : (d == 0 ? PartyDanceStyle.McNaturalDance : PartyDanceStyle.ShyDancing);
            }

            // Camara 3.a pessoa com Escudo Anti-Clipping
            GameObject camGo = new GameObject("Main Camera");
            camGo.tag = "MainCamera";
            Camera cam = camGo.AddComponent<Camera>();
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.02f, 0.025f, 0.045f);
            camGo.AddComponent<AudioListener>();
            ThirdPersonCameraShield camShield = camGo.AddComponent<ThirdPersonCameraShield>();
            camShield.target = neroGo.transform;
            neroCtrl.cameraPivot = camGo.transform;

            // Sistemas Centrais (HUD 128px 4:3, Audio Sob Pedido, 3 Missoes Pink Street)
            GameObject sysGo = new GameObject("AlbumExperimental_Systems");
            AlbumHudController hud = sysGo.AddComponent<AlbumHudController>();
            hud.player = neroCtrl;

            OnDemandMusicManager music = sysGo.AddComponent<OnDemandMusicManager>();
            music.listenerTarget = neroGo.transform;

            PinkStreetMissionManager missions = sysGo.AddComponent<PinkStreetMissionManager>();
            missions.player = neroCtrl;
            missions.hud = hud;

            string scenesDir = Path.Combine(Application.dataPath, "Scenes");
            Directory.CreateDirectory(scenesDir);
            string scenePath = "Assets/Scenes/PinkStreet_Main.unity";
            EditorSceneManager.SaveScene(scene, scenePath);
            AssetDatabase.Refresh();
            UnityEngine.Debug.Log("[Album Experimental] Cena criada e guardada em " + scenePath + " — carrega em Play!");
        }
    }
}
#endif
