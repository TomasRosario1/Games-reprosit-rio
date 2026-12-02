using System.Collections;
using System.IO;
using UnityEngine;
using UnityEngine.Networking;

namespace AlbumExperimental.Audio
{
    /// <summary>
    /// Audio sob pedido — arranca em silencio no 1.o Direito e na rua.
    /// As 7 faixas reais em StreamingAssets/web_sync/musicas/ so tocam no Piano,
    /// dentro do Bar Music Box / Discoteca Elecuente (fade suave na porta) ou manualmente.
    /// </summary>
    public class OnDemandMusicManager : MonoBehaviour
    {
        public Transform listenerTarget;
        public float maxVolume = 0.72f;
        public float clubFadeSpeed = 2.6f;

        private AudioSource _src;
        private int _currentTrack;
        private bool _manualPlaying;
        private bool _clubMutedUntilExit;
        private bool _wasInClub;

        private static readonly string[] TrackFiles =
        {
            "01_federais_na_porta.mp3",
            "02_25_de_abril.mp3",
            "03_bairros_de_lisboa.mp3",
            "04_noite_de_sodio.mp3",
            "05_pink_street_session.mp3",
            "06_odio_puro.mp3",
            "07_sair_da_shit.mp3"
        };

        private void Awake()
        {
            _src = gameObject.AddComponent<AudioSource>();
            _src.loop = false;
            _src.playOnAwake = false;
            _src.volume = 0f;
        }

        private void Update()
        {
            if (listenerTarget == null) return;
            Vector3 p = listenerTarget.position;
            bool inMusicBox = p.x > 22f && p.x < 38.2f && p.z > -2.2f && p.z < 16.2f;
            bool inElecuente = p.x > -56.2f && p.x < -36f && p.z > -56.2f && p.z < -29.8f;
            bool inClub = inMusicBox || inElecuente;

            if (!inClub && _wasInClub)
                _clubMutedUntilExit = false;
            _wasInClub = inClub;

            bool shouldPlay = _manualPlaying || (inClub && !_clubMutedUntilExit);
            if (shouldPlay && !_src.isPlaying && _src.clip == null)
                StartCoroutine(LoadAndPlay(_currentTrack));

            float targetVol = shouldPlay ? maxVolume : 0f;
            _src.volume = Mathf.MoveTowards(_src.volume, targetVol, Time.deltaTime * clubFadeSpeed);

            if (!shouldPlay && _src.isPlaying && _src.volume <= 0.01f)
                _src.Pause();
            else if (shouldPlay && _src.clip != null && !_src.isPlaying)
                _src.UnPause();
        }

        public void PlayManual(int idx)
        {
            _manualPlaying = true;
            _clubMutedUntilExit = false;
            _currentTrack = ((idx % TrackFiles.Length) + TrackFiles.Length) % TrackFiles.Length;
            StartCoroutine(LoadAndPlay(_currentTrack));
        }

        public void StopMusic()
        {
            _manualPlaying = false;
            if (_wasInClub) _clubMutedUntilExit = true;
            if (_src != null && _src.isPlaying) _src.Stop();
        }

        private IEnumerator LoadAndPlay(int idx)
        {
            string path = Path.Combine(Application.streamingAssetsPath, "web_sync", "musicas", TrackFiles[idx]);
            if (!File.Exists(path)) yield break;

            using (UnityWebRequest req = UnityWebRequestMultimedia.GetAudioClip("file://" + path, AudioType.MPEG))
            {
                yield return req.SendWebRequest();
                if (req.result == UnityWebRequest.Result.Success)
                {
                    _src.clip = DownloadHandlerAudioClip.GetContent(req);
                    _src.Play();
                }
            }
        }
    }
}
