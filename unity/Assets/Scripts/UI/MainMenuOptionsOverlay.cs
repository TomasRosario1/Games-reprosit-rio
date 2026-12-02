using System.IO;
using UnityEngine;

namespace AlbumExperimental.UI
{
    /// <summary>
    /// Painel autonomo de Opcoes & Musicas para o Menu Inicial da Edicao Unity:
    /// - Abre instantaneamente (Opcoes, Musicas, Voltar, Sair) SEM carregar a cena 3D (PinkStreet_Main);
    /// - Guarda todas as definicoes em PlayerPrefs (espelho 1-a-1 dos paineis de web/index.html);
    /// - Aplicado automaticamente pelo AlbumHudController assim que o jogador carrega em Jogar.
    /// </summary>
    public class MainMenuOptionsOverlay : MonoBehaviour
    {
        public const string PrefPreset = "album_exp_preset";
        public const string PrefResScale = "album_exp_res";
        public const string PrefLodDist = "album_exp_lod";
        public const string PrefNpcRadius = "album_exp_npc_radius";
        public const string PrefMasterVol = "album_exp_vol";
        public const string PrefSubtitles = "album_exp_subs";
        public const string PrefShadows = "album_exp_shadows";
        public const string PrefShowFps = "album_exp_show_fps";

        [SerializeField] private bool startOpen;

        private bool _isOpen;
        private int _activeTab; // 0 = Graficos & Audio, 1 = Musicas, 2 = Controlos
        private string[] _trackNames = new string[0];
        private string _preset = "med";
        private float _resScale = 1.0f;
        private float _lodDist = 185f;
        private float _npcRadius = 50f;
        private float _masterVol = 0.72f;
        private bool _subtitles = true;
        private bool _shadows = true;
        private bool _showFps;
        private Texture2D _whiteTex;

        public bool IsOpen => _isOpen;

        private void Awake()
        {
            _whiteTex = new Texture2D(1, 1);
            _whiteTex.SetPixel(0, 0, Color.white);
            _whiteTex.Apply();
            LoadPrefs();
            _isOpen = startOpen;
        }

        public void OpenOptions()
        {
            LoadPrefs();
            _activeTab = 0;
            _isOpen = true;
        }

        public void OpenMusic()
        {
            LoadPrefs();
            RefreshTrackList();
            _activeTab = 1;
            _isOpen = true;
        }

        private void RefreshTrackList()
        {
            string dir = Path.Combine(Application.streamingAssetsPath, "web_sync", "musicas");
            if (!Directory.Exists(dir))
            {
                _trackNames = new[] { "01_federais_na_porta.mp3 (sincroniza web_sync para listar todas)" };
                return;
            }
            string[] files = Directory.GetFiles(dir);
            var list = new System.Collections.Generic.List<string>();
            foreach (string f in files)
            {
                string ext = Path.GetExtension(f).ToLowerInvariant();
                if (ext == ".mp3" || ext == ".ogg" || ext == ".wav" || ext == ".m4a")
                {
                    list.Add(Path.GetFileNameWithoutExtension(f));
                }
            }
            list.Sort();
            _trackNames = list.ToArray();
        }

        public void CloseOptions()
        {
            SavePrefs();
            _isOpen = false;
        }

        public void ToggleOptions()
        {
            if (_isOpen) CloseOptions();
            else OpenOptions();
        }

        private void Update()
        {
            if (_isOpen && Input.GetKeyDown(KeyCode.Escape))
            {
                CloseOptions();
            }
        }

        private void LoadPrefs()
        {
            _preset = PlayerPrefs.GetString(PrefPreset, "med");
            _resScale = Mathf.Clamp(PlayerPrefs.GetFloat(PrefResScale, 1.0f), 0.5f, 1.5f);
            _lodDist = Mathf.Clamp(PlayerPrefs.GetFloat(PrefLodDist, 185f), 80f, 320f);
            _npcRadius = Mathf.Clamp(PlayerPrefs.GetFloat(PrefNpcRadius, 50f), 20f, 100f);
            _masterVol = Mathf.Clamp01(PlayerPrefs.GetFloat(PrefMasterVol, 0.72f));
            _subtitles = PlayerPrefs.GetInt(PrefSubtitles, 1) == 1;
            _shadows = PlayerPrefs.GetInt(PrefShadows, 1) == 1;
            _showFps = PlayerPrefs.GetInt(PrefShowFps, 0) == 1;
        }

        private void SavePrefs()
        {
            PlayerPrefs.SetString(PrefPreset, _preset);
            PlayerPrefs.SetFloat(PrefResScale, _resScale);
            PlayerPrefs.SetFloat(PrefLodDist, _lodDist);
            PlayerPrefs.SetFloat(PrefNpcRadius, _npcRadius);
            PlayerPrefs.SetFloat(PrefMasterVol, _masterVol);
            PlayerPrefs.SetInt(PrefSubtitles, _subtitles ? 1 : 0);
            PlayerPrefs.SetInt(PrefShadows, _shadows ? 1 : 0);
            PlayerPrefs.SetInt(PrefShowFps, _showFps ? 1 : 0);
            PlayerPrefs.Save();
            ApplyGlobalSettings();
        }

        public static void ApplyGlobalSettings()
        {
            AudioListener.volume = Mathf.Clamp01(PlayerPrefs.GetFloat(PrefMasterVol, 0.72f));
            bool shadows = PlayerPrefs.GetInt(PrefShadows, 1) == 1;
            QualitySettings.shadows = shadows ? ShadowQuality.All : ShadowQuality.Disable;
            RenderSettings.fogEndDistance = Mathf.Max(240f, PlayerPrefs.GetFloat(PrefLodDist, 185f) + 130f);
        }

        private void ResetDefaults()
        {
            _preset = "med";
            _resScale = 1.0f;
            _lodDist = 185f;
            _npcRadius = 50f;
            _masterVol = 0.72f;
            _subtitles = true;
            _shadows = true;
            _showFps = false;
            SavePrefs();
        }

        private void OnGUI()
        {
            if (!_isOpen || _whiteTex == null) return;

            // Fundo escuro translucido sem carregar a cena 3D
            GUI.color = new Color(0.02f, 0.02f, 0.04f, 0.88f);
            GUI.DrawTexture(new Rect(0, 0, Screen.width, Screen.height), _whiteTex);
            GUI.color = Color.white;

            float boxW = Mathf.Min(Screen.width * 0.90f, 640f);
            float boxH = Mathf.Min(Screen.height * 0.86f, 480f);
            Rect box = new Rect((Screen.width - boxW) * 0.5f, (Screen.height - boxH) * 0.5f, boxW, boxH);

            GUI.color = new Color(0.04f, 0.05f, 0.08f, 0.98f);
            GUI.DrawTexture(box, _whiteTex);
            GUI.color = Color.white;

            GUILayout.BeginArea(new Rect(box.x + 18f, box.y + 14f, box.width - 36f, box.height - 28f));

            GUIStyle titleStyle = new GUIStyle(GUI.skin.label) { fontSize = 16, fontStyle = FontStyle.Bold };
            titleStyle.normal.textColor = new Color(0.95f, 0.72f, 0.02f);

            GUILayout.BeginHorizontal();
            GUILayout.Label("OPCOES · DEFINICOES GERAIS", titleStyle);
            GUILayout.FlexibleSpace();
            if (GUILayout.Button("Fechar [ESC]", GUILayout.Width(110f), GUILayout.Height(26f)))
            {
                CloseOptions();
            }
            GUILayout.EndHorizontal();

            GUILayout.Space(6f);
            GUILayout.BeginHorizontal();
            if (GUILayout.Button(_activeTab == 0 ? "[Graficos & Audio]" : "Graficos & Audio", GUILayout.Height(28f))) _activeTab = 0;
            if (GUILayout.Button(_activeTab == 1 ? "[Musicas]" : "Musicas", GUILayout.Height(28f))) { RefreshTrackList(); _activeTab = 1; }
            if (GUILayout.Button(_activeTab == 2 ? "[Controlos]" : "Controlos", GUILayout.Height(28f))) _activeTab = 2;
            GUILayout.EndHorizontal();
            GUILayout.Space(10f);

            if (_activeTab == 0)
            {
                GUILayout.BeginHorizontal();
                if (GUILayout.Button("Baixo (Portatil)", GUILayout.Height(26f)))
                {
                    _preset = "low"; _resScale = 0.7f; _lodDist = 120f; _shadows = false; SavePrefs();
                }
                if (GUILayout.Button("Medio (Classico)", GUILayout.Height(26f)))
                {
                    _preset = "med"; _resScale = 1.0f; _lodDist = 185f; _shadows = true; SavePrefs();
                }
                if (GUILayout.Button("Alto (RX 7600 XT)", GUILayout.Height(26f)))
                {
                    _preset = "high"; _resScale = 1.3f; _lodDist = 270f; _shadows = true; SavePrefs();
                }
                GUILayout.EndHorizontal();

                GUILayout.Space(8f);
                GUILayout.Label($"Escala de Resolucao: {Mathf.RoundToInt(_resScale * 100f)}%");
                float nRes = GUILayout.HorizontalSlider(_resScale, 0.5f, 1.5f);
                if (!Mathf.Approximately(nRes, _resScale)) { _resScale = nRes; _preset = "custom"; SavePrefs(); }

                GUILayout.Label($"Distancia LOD / Neblina (Fog): {Mathf.RoundToInt(_lodDist)}m");
                float nLod = GUILayout.HorizontalSlider(_lodDist, 80f, 320f);
                if (!Mathf.Approximately(nLod, _lodDist)) { _lodDist = nLod; _preset = "custom"; SavePrefs(); }

                GUILayout.Label($"Raio Personalidade NPCs: {Mathf.RoundToInt(_npcRadius)}m");
                float nNpc = GUILayout.HorizontalSlider(_npcRadius, 20f, 100f);
                if (!Mathf.Approximately(nNpc, _npcRadius)) { _npcRadius = nNpc; SavePrefs(); }

                GUILayout.Label($"Volume Geral: {Mathf.RoundToInt(_masterVol * 100f)}%");
                float nVol = GUILayout.HorizontalSlider(_masterVol, 0f, 1f);
                if (!Mathf.Approximately(nVol, _masterVol)) { _masterVol = nVol; SavePrefs(); }

                GUILayout.Space(8f);
                bool nSubs = GUILayout.Toggle(_subtitles, " Legendas Ativas");
                bool nShad = GUILayout.Toggle(_shadows, " Sombras Dinamicas");
                bool nFps = GUILayout.Toggle(_showFps, " Mostrar Contador FPS");
                if (nSubs != _subtitles || nShad != _shadows || nFps != _showFps)
                {
                    _subtitles = nSubs;
                    _shadows = nShad;
                    _showFps = nFps;
                    SavePrefs();
                }
            }
            else if (_activeTab == 1)
            {
                int unlocked = Mathf.Max(1, PlayerPrefs.GetInt("album_unlocked_tracks_v1", 1));
                GUILayout.Label($"Playlist do Album (sem carregar cena 3D) · Desbloqueadas: {unlocked}");
                GUILayout.Space(6f);
                for (int i = 0; i < _trackNames.Length; i++)
                {
                    bool ok = i < unlocked;
                    GUILayout.Label($"{(ok ? "" : "[Bloqueada] ")}{i + 1}. {_trackNames[i]}");
                }
            }
            else
            {
                GUILayout.Label("W A S D — Correr / Conduzir");
                GUILayout.Label("Alt — Andar Calmo · Shift — Sprint");
                GUILayout.Label("C — Agachar · Espaco — Saltar / Travao de Mao (Drift)");
                GUILayout.Label("E — Interagir / Falar / Elevador / Piano / Palco");
                GUILayout.Label("F — Entrar / Sair de Veiculo · H — Buzina");
                GUILayout.Label("F3 — Mostrar/Ocultar FPS · ESC — Pausa / Definicoes");
            }

            GUILayout.FlexibleSpace();
            GUILayout.BeginHorizontal();
            if (GUILayout.Button("Repor Padroes", GUILayout.Width(130f), GUILayout.Height(28f))) ResetDefaults();
            GUILayout.FlexibleSpace();
            if (GUILayout.Button("Voltar ao Menu", GUILayout.Width(140f), GUILayout.Height(28f))) CloseOptions();
            GUILayout.EndHorizontal();

            GUILayout.EndArea();
        }
    }
}
