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
using AlbumExperimental.Vehicles;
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

            // Mapa Principal 3D Oficial Exato do PDF (880.4m x 644.0m · 54 estruturas juntas · Parque Sul 30x10!)
            GameObject worldGo = new GameObject("PinkStreet_Masterplan_World");
            PinkStreetMasterplanBuilder builder = worldGo.AddComponent<PinkStreetMasterplanBuilder>();
            builder.BuildMasterplan();

            // Protagonista Nero Dancho (a porta da Casa de Nero / 1.o Direito na zona Oeste!)
            GameObject neroGo = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            neroGo.name = "NeroDancho_Player";
            neroGo.transform.position = GameConfig.SpawnStreetHome + new Vector3(0f, 0.95f, 0f);
            Object.DestroyImmediate(neroGo.GetComponent<CapsuleCollider>());
            CharacterController cc = neroGo.AddComponent<CharacterController>();
            cc.height = 1.8f;
            cc.radius = 0.38f;
            NeroController neroCtrl = neroGo.AddComponent<NeroController>();
            AnimationPackLibrary animLib = AnimationPackLibrary.LoadDefault();
            neroCtrl.animationLibrary = animLib;

            // Publico da Discoteca Elecuente rodada a +33.75 deg no extremo Este da Pink Street (12 dancarinos!)
            GameObject crowdRoot = new GameObject("Elecuente_PartyDancers");
            const float elCos = 0.831470f, elSin = 0.555570f;
            for (int d = 0; d < 12; d++)
            {
                GameObject dGo = GameObject.CreatePrimitive(PrimitiveType.Capsule);
                dGo.name = $"Dancer_Elecuente_{d + 1:00}";
                dGo.transform.SetParent(crowdRoot.transform, false);
                float lx = -14.5f + (d % 4) * 3.0f;
                float lz = -6.5f + (d / 4) * 4.5f;
                float sx = 231.94f + lx * elCos + lz * elSin;
                float sz = -13.30f - lx * elSin + lz * elCos;
                dGo.transform.position = new Vector3(sx, GameConfig.SurfaceY.RoadMain + 1.0f, sz);
                dGo.transform.rotation = Quaternion.Euler(0f, 123.75f, 0f);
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
            cam.farClipPlane = 2100f;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.02f, 0.025f, 0.045f);
            camGo.AddComponent<AudioListener>();
            ThirdPersonCameraShield camShield = camGo.AddComponent<ThirdPersonCameraShield>();
            camShield.target = neroGo.transform;
            neroCtrl.cameraPivot = camGo.transform;

            // Sistemas Centrais (HUD 128px 4:3, Audio Sob Pedido, 3 Missoes, Otimizador PCs fracos!)
            GameObject sysGo = new GameObject("AlbumExperimental_Systems");
            sysGo.AddComponent<PerformanceOptimizer>();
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

        [MenuItem("Álbum Experimental/4. Criar Cena Pista de Testes Automóvel")]
        public static void BuildCarTestTrackScene()
        {
            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            GameObject sunGo = new GameObject("Sol_PistaTestes");
            Light sun = sunGo.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = new Color(1.0f, 0.96f, 0.88f);
            sun.intensity = 1.35f;
            sun.shadows = LightShadows.Soft;
            sunGo.transform.rotation = Quaternion.Euler(46f, -32f, 0f);

            GameObject trackGo = new GameObject("CarTestTrack_ProvingGround");
            CarTestTrackBuilder track = trackGo.AddComponent<CarTestTrackBuilder>();
            track.BuildProvingGround();

            // Carro de teste posicionado a entrada do Slalom (virado para +X) com ArcadeCarPhysics + 4 rodas!
            GameObject carGo = new GameObject("TestCar_Monza");
            carGo.transform.position = new Vector3(-76f, 0.05f, -57f);
            carGo.transform.rotation = Quaternion.Euler(0f, 90f, 0f);

            GameObject bodyVis = new GameObject("BodyVisual");
            bodyVis.transform.SetParent(carGo.transform, false);
            GameObject chassis = GameObject.CreatePrimitive(PrimitiveType.Cube);
            chassis.name = "Chassis";
            chassis.transform.SetParent(bodyVis.transform, false);
            chassis.transform.localPosition = new Vector3(0f, 0.68f, 0f);
            chassis.transform.localScale = new Vector3(1.78f, 0.85f, 4.20f);
            Object.DestroyImmediate(chassis.GetComponent<BoxCollider>());

            // 4 Rodas 3D reais para virar e rolar
            Vector3[] wPos =
            {
                new Vector3(-0.82f, 0.33f,  1.32f), // FL
                new Vector3( 0.82f, 0.33f,  1.32f), // FR
                new Vector3(-0.82f, 0.33f, -1.32f), // RL
                new Vector3( 0.82f, 0.33f, -1.32f)  // RR
            };
            string[] wNames = { "Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR" };
            for (int i = 0; i < 4; i++)
            {
                GameObject wObj = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                wObj.name = wNames[i];
                wObj.transform.SetParent(bodyVis.transform, false);
                wObj.transform.localPosition = wPos[i];
                wObj.transform.localRotation = Quaternion.Euler(0f, 0f, 90f);
                wObj.transform.localScale = new Vector3(0.66f, 0.14f, 0.66f);
                Object.DestroyImmediate(wObj.GetComponent<CapsuleCollider>());
            }

            ArcadeCarPhysics carPhys = carGo.AddComponent<ArcadeCarPhysics>();
            carGo.AddComponent<CarDamageSystem>();
            carPhys.SetBodyVisual(bodyVis.transform);
            carPhys.AutoSetupWheelRigs();

            GameObject camGo = new GameObject("Main Camera");
            camGo.tag = "MainCamera";
            camGo.AddComponent<Camera>();
            camGo.AddComponent<AudioListener>();
            ThirdPersonCameraShield camShield = camGo.AddComponent<ThirdPersonCameraShield>();
            camShield.target = carGo.transform;
            camShield.desiredDistance = 6.5f;
            camShield.focusOffset = new Vector3(0f, 1.35f, 0f);

            string scenesDir = Path.Combine(Application.dataPath, "Scenes");
            Directory.CreateDirectory(scenesDir);
            string scenePath = "Assets/Scenes/CarTestTrack_ProvingGround.unity";
            EditorSceneManager.SaveScene(scene, scenePath);
            AssetDatabase.Refresh();
            UnityEngine.Debug.Log("[Album Experimental] Pista de Testes Automovel criada em " + scenePath + " — carrega em Play!");
        }
    }
}
#endif
