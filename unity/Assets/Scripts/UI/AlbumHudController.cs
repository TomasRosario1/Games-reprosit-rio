using System.IO;
using UnityEngine;
using AlbumExperimental.Player;

namespace AlbumExperimental.UI
{
    /// <summary>
    /// HUD fiel a Edicao Web:
    /// - Enquadramento 4:3 em PC (barras pretas laterais) / ecra inteiro em telemovel
    /// - Bloco topo direito compacto de 128px (= 2 caixas de soco de 64x64):
    ///   [Punho transparente 64x64 | Barra estamina 58x9] -> Barra vida vermelha 128x11 -> Dinheiro verde (sem relogio!)
    /// - Contador FPS oculto por omissao (tecla F3 ou menu Opcoes para mostrar).
    /// </summary>
    public class AlbumHudController : MonoBehaviour
    {
        public NeroController player;
        public int money = 50;
        public bool showFps;
        public bool subtitlesEnabled = true;

        private Texture2D _fistTex;
        private Texture2D _whiteTex;
        private string _dialogueSpeaker;
        private string _dialogueText;
        private float _dialogueTimer;
        private string _missionPassedReward;
        private float _missionPassedTimer;
        private float _fpsSmooth = 60f;

        private void Awake()
        {
            _whiteTex = new Texture2D(1, 1);
            _whiteTex.SetPixel(0, 0, Color.white);
            _whiteTex.Apply();
            showFps = PlayerPrefs.GetInt(MainMenuOptionsOverlay.PrefShowFps, 0) == 1;
            subtitlesEnabled = PlayerPrefs.GetInt(MainMenuOptionsOverlay.PrefSubtitles, 1) == 1;
            MainMenuOptionsOverlay.ApplyGlobalSettings();
            LoadFistTexture();
        }

        private void LoadFistTexture()
        {
            string p = Path.Combine(Application.streamingAssetsPath, "web_sync", "assets", "textures", "hud_punho.png");
            if (!File.Exists(p)) return;
            byte[] bytes = File.ReadAllBytes(p);
            _fistTex = new Texture2D(2, 2, TextureFormat.RGBA32, false);
            _fistTex.LoadImage(bytes);
        }

        public void ShowDialogue(string speaker, string line, float duration = 4.2f)
        {
            _dialogueSpeaker = speaker;
            _dialogueText = line;
            _dialogueTimer = duration;
        }

        public void ShowMissionPassed(int rewardEur)
        {
            money += rewardEur;
            _missionPassedReward = $"+ €{rewardEur}";
            _missionPassedTimer = 4.2f;
        }

        private void Update()
        {
            if (_dialogueTimer > 0f) _dialogueTimer -= Time.deltaTime;
            if (_missionPassedTimer > 0f) _missionPassedTimer -= Time.deltaTime;

            if (Input.GetKeyDown(KeyCode.F3))
            {
                showFps = !showFps;
                PlayerPrefs.SetInt("album_exp_show_fps", showFps ? 1 : 0);
            }

            if (Time.unscaledDeltaTime > 0.0001f)
                _fpsSmooth = Mathf.Lerp(_fpsSmooth, 1f / Time.unscaledDeltaTime, Time.unscaledDeltaTime * 6f);

            ApplyViewportFraming();
        }

        private void ApplyViewportFraming()
        {
            Camera cam = Camera.main;
            if (cam == null) return;
            if (Application.isMobilePlatform)
            {
                cam.rect = new Rect(0f, 0f, 1f, 1f);
                return;
            }
            float targetAspect = 4f / 3f;
            float windowAspect = (float)Screen.width / Mathf.Max(1, Screen.height);
            if (windowAspect > targetAspect + 0.01f)
            {
                float w = targetAspect / windowAspect;
                cam.rect = new Rect((1f - w) * 0.5f, 0f, w, 1f);
            }
            else
            {
                cam.rect = new Rect(0f, 0f, 1f, 1f);
            }
        }

        private void OnGUI()
        {
            Camera cam = Camera.main;
            Rect view = cam != null ? cam.pixelRect : new Rect(0, 0, Screen.width, Screen.height);
            float viewRight = view.xMax;
            float viewTop = Screen.height - view.yMax;

            // 0. Coordenadas do local no canto superior esquerdo (para reportar facilmente bugs por print)
            if (player != null)
            {
                Vector3 p = player.transform.position;
                GUIStyle cStyle = new GUIStyle(GUI.skin.box)
                {
                    fontSize = 11,
                    alignment = TextAnchor.MiddleLeft,
                    fontStyle = FontStyle.Bold
                };
                cStyle.normal.textColor = new Color(0.96f, 0.96f, 0.98f, 0.96f);
                GUI.Box(new Rect(view.x + 14f, viewTop + 12f, 220f, 22f), $"X {p.x:F1}  Y {p.y:F1}  Z {p.z:F1}", cStyle);
            }

            // Bloco compacto de 128px (= 2 caixas de soco de 64px)
            float hudW = 128f;
            float x0 = viewRight - hudW - 18f;
            float y0 = viewTop + 16f;

            // 1. Caixa do punho transparente (64x64) a esquerda
            Rect fistRect = new Rect(x0, y0, 64f, 64f);
            if (_fistTex != null) GUI.DrawTexture(fistRect, _fistTex, ScaleMode.ScaleToFit, true);

            // 2. FPS opcional (apenas se ativado!) + barra branca de estamina (58x9) a direita
            if (showFps)
            {
                GUIStyle fpsStyle = new GUIStyle(GUI.skin.label) { fontSize = 11, alignment = TextAnchor.UpperRight };
                fpsStyle.normal.textColor = new Color(1f, 1f, 1f, 0.72f);
                GUI.Label(new Rect(x0 + 68f, y0 + 2f, 60f, 18f), $"{Mathf.RoundToInt(_fpsSmooth)} FPS", fpsStyle);
            }

            float staminaRatio = player != null ? Mathf.Clamp01(player.stamina / 100f) : 1f;
            DrawBar(new Rect(x0 + 70f, y0 + 49f, 58f, 9f), staminaRatio,
                new Color(0.36f, 0.38f, 0.40f, 0.80f),
                staminaRatio < 0.22f ? new Color(0.95f, 0.72f, 0.02f) : new Color(0.89f, 0.90f, 0.93f));

            // 3. Barra vermelha de vida (128x11 = largura exata de 2 caixas de soco)
            float healthRatio = player != null ? Mathf.Clamp01(player.health / 100f) : 1f;
            DrawBar(new Rect(x0, y0 + 69f, 128f, 11f), healthRatio,
                new Color(0.23f, 0.05f, 0.05f, 0.90f),
                new Color(0.73f, 0.17f, 0.15f, 1.0f));

            // 4. Dinheiro verde na fonte limpa original (€000000050)
            GUIStyle moneyStyle = new GUIStyle(GUI.skin.label) { fontSize = 20, alignment = TextAnchor.UpperRight };
            string moneyTxt = "€" + money.ToString("D9");
            moneyStyle.normal.textColor = Color.black;
            GUI.Label(new Rect(x0 + 1f, y0 + 85f, 128f, 26f), moneyTxt, moneyStyle);
            moneyStyle.normal.textColor = new Color(0.224f, 0.663f, 0.294f);
            GUI.Label(new Rect(x0, y0 + 84f, 128f, 26f), moneyTxt, moneyStyle);

            // Legendas de dialogo com NPC [E]
            if (subtitlesEnabled && _dialogueTimer > 0f && !string.IsNullOrEmpty(_dialogueText))
            {
                GUIStyle subStyle = new GUIStyle(GUI.skin.label) { fontSize = 15, alignment = TextAnchor.MiddleCenter, wordWrap = true };
                Rect subRect = new Rect(view.x + 40f, Screen.height - view.y - 78f, view.width - 80f, 52f);
                GUI.color = new Color(0f, 0f, 0f, 0.62f);
                GUI.DrawTexture(subRect, _whiteTex);
                GUI.color = Color.white;
                subStyle.normal.textColor = Color.white;
                GUI.Label(subRect, $"{_dialogueSpeaker}: «{_dialogueText}»", subStyle);
            }

            // Banner MISSÃO CUMPRIDA (Bold dourado)
            if (_missionPassedTimer > 0f)
            {
                GUIStyle mpTitle = new GUIStyle(GUI.skin.label) { fontSize = 36, fontStyle = FontStyle.Bold, alignment = TextAnchor.MiddleCenter };
                mpTitle.normal.textColor = new Color(0.95f, 0.72f, 0.02f);
                float cy = viewTop + view.height * 0.36f;
                GUI.Label(new Rect(view.x, cy, view.width, 46f), "MISSÃO CUMPRIDA", mpTitle);
                mpTitle.fontSize = 24;
                mpTitle.normal.textColor = Color.white;
                GUI.Label(new Rect(view.x, cy + 44f, view.width, 32f), _missionPassedReward, mpTitle);
            }
        }

        private void DrawBar(Rect r, float fill, Color bg, Color fg)
        {
            GUI.color = Color.black;
            GUI.DrawTexture(r, _whiteTex);
            Rect inner = new Rect(r.x + 2f, r.y + 2f, r.width - 4f, r.height - 4f);
            GUI.color = bg;
            GUI.DrawTexture(inner, _whiteTex);
            GUI.color = fg;
            GUI.DrawTexture(new Rect(inner.x, inner.y, inner.width * Mathf.Clamp01(fill), inner.height), _whiteTex);
            GUI.color = Color.white;
        }
    }
}
