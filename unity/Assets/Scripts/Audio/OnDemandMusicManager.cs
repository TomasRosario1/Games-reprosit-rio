using System;
using System.Collections;
using System.IO;
using UnityEngine;
using UnityEngine.Networking;

namespace AlbumExperimental.Audio
{
    public enum RhythmDifficulty
    {
        Facil,
        Medio,
        Extrime
    }

    /// <summary>
    /// Audio estrito de concerto — espelha 1-a-1 web/shared/audio_engine.js + rhythm_5lane.js:
    /// - A musica das faixas SO toca enquanto o jogador esta ativamente a tocar no concerto (Piano / Elecuente);
    /// - Assim que o concerto para (ou o jogador para de tocar), a musica para de imediato (zero autoplay nos bares/ruas);
    /// - Duracao rigorosa de cada faixa no jogo de musica: minimo 1:00 (60s), maximo 1:30 (Facil), 2:00 (Medio) e 2:30 (150s em Extrime).
    /// </summary>
    public class OnDemandMusicManager : MonoBehaviour
    {
        public const float MinConcertDurationSeconds = 60f;
        public const float MaxEasyDurationSeconds = 90f;
        public const float MaxMediumDurationSeconds = 120f;
        public const float MaxExtremeDurationSeconds = 150f;
        public const int MaxIdleMissedNotes = 5;

        public Transform listenerTarget;
        public float maxVolume = 0.76f;

        public bool IsConcertPlaying { get; private set; }
        public float ConcertElapsed { get; private set; }
        public float ConcertTargetDuration { get; private set; } = MinConcertDurationSeconds;

        public event Action<bool> OnConcertEnded; // true = concluido ate ao fim, false = interrompido/parado

        private AudioSource _src;
        private int _currentTrack;
        private int _idleMissedStreak;
        private RhythmDifficulty _difficulty = RhythmDifficulty.Medio;

        private static readonly string[] TrackFiles =
        {
            "01_federais_na_porta.mp3",
            "02_lounge2.m4a",
            "03_sem_graca.m4a",
            "04_nervoso.mp3",
            "05_fi_da_pelada.mp3",
            "06_moneydru.m4a",
            "07_sair_da_shit.mp3"
        };

        private void Awake()
        {
            _src = gameObject.AddComponent<AudioSource>();
            _src.loop = false;
            _src.playOnAwake = false;
            _src.volume = 0f;
        }

        public static float ClampConcertDuration(float rawDuration, RhythmDifficulty diff)
        {
            float maxD = diff == RhythmDifficulty.Extrime ? MaxExtremeDurationSeconds
                : (diff == RhythmDifficulty.Medio ? MaxMediumDurationSeconds : MaxEasyDurationSeconds);
            float safeRaw = rawDuration > 5f ? rawDuration : MinConcertDurationSeconds;
            return Mathf.Clamp(safeRaw, MinConcertDurationSeconds, maxD);
        }

        public void StartConcert(int trackIndex, RhythmDifficulty difficulty)
        {
            StopConcert(false);
            _difficulty = difficulty;
            _currentTrack = ((trackIndex % TrackFiles.Length) + TrackFiles.Length) % TrackFiles.Length;
            _idleMissedStreak = 0;
            ConcertElapsed = 0f;
            StartCoroutine(LoadAndStartConcert(_currentTrack));
        }

        /// <summary>Chamar sempre que o jogador carrega numa tecla de pista (D/F/G/J/K).</summary>
        public void RegisterPlayerInput()
        {
            _idleMissedStreak = 0;
        }

        /// <summary>Chamar quando uma nota passa sem ser tocada; se o jogador parar de tocar (5 seguidas), para concerto e musica.</summary>
        public void RegisterMissedNote()
        {
            if (!IsConcertPlaying) return;
            _idleMissedStreak++;
            if (_idleMissedStreak >= MaxIdleMissedNotes)
                StopConcert(false);
        }

        public void StopConcert(bool completed = false)
        {
            bool wasPlaying = IsConcertPlaying;
            IsConcertPlaying = false;
            _idleMissedStreak = 0;
            if (_src != null)
            {
                _src.loop = false;
                _src.Stop();
                _src.time = 0f;
                _src.volume = 0f;
            }
            if (wasPlaying) OnConcertEnded?.Invoke(completed);
        }

        private void Update()
        {
            if (!IsConcertPlaying)
            {
                if (_src != null && _src.isPlaying) _src.Stop();
                return;
            }

            ConcertElapsed += Time.deltaTime;
            if (ConcertElapsed >= ConcertTargetDuration)
                StopConcert(true);
        }

        private IEnumerator LoadAndStartConcert(int idx)
        {
            string path = Path.Combine(Application.streamingAssetsPath, "web_sync", "musicas", TrackFiles[idx]);
            if (!File.Exists(path)) yield break;

            AudioType type = path.EndsWith(".ogg", StringComparison.OrdinalIgnoreCase) ? AudioType.OGGVORBIS : AudioType.MPEG;
            using (UnityWebRequest req = UnityWebRequestMultimedia.GetAudioClip("file://" + path, type))
            {
                yield return req.SendWebRequest();
                if (req.result == UnityWebRequest.Result.Success)
                {
                    AudioClip clip = DownloadHandlerAudioClip.GetContent(req);
                    ConcertTargetDuration = ClampConcertDuration(clip.length, _difficulty);
                    _src.clip = clip;
                    _src.time = 0f;
                    _src.loop = clip.length < (ConcertTargetDuration - 0.5f);
                    _src.volume = maxVolume;
                    _src.Play();
                    IsConcertPlaying = true;
                }
            }
        }
    }
}
