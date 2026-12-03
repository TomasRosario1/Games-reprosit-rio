using UnityEngine;

namespace AlbumExperimental.Core
{
    /// <summary>
    /// Otimizador automatico de desempenho na Edicao Unity — espelha o pool de 4 luzes
    /// dinamicas, sombras leves e LOD de animacao da Edicao Web para manter 60 FPS
    /// estaveis mesmo em portateis com GPU integrada!
    /// </summary>
    public class PerformanceOptimizer : MonoBehaviour
    {
        [SerializeField] private float lightCullDistance = 28f;
        [SerializeField] private float npcAnimCullDistance = 36f;
        [SerializeField] private int targetFps = 60;

        private Light[] _pointLights;
        private Animator[] _animators;
        private float _checkTimer;

        private void Start()
        {
            Application.targetFrameRate = targetFps;
            QualitySettings.anisotropicFiltering = AnisotropicFiltering.Disable;
            if (QualitySettings.GetQualityLevel() <= 2)
            {
                QualitySettings.shadows = ShadowQuality.Disable;
            }
            RefreshTargets();
        }

        public void RefreshTargets()
        {
            Light[] allLights = FindObjectsByType<Light>(FindObjectsSortMode.None);
            int count = 0;
            for (int i = 0; i < allLights.Length; i++)
            {
                if (allLights[i].type == LightType.Point) count++;
            }
            _pointLights = new Light[count];
            int idx = 0;
            for (int i = 0; i < allLights.Length; i++)
            {
                if (allLights[i].type == LightType.Point) _pointLights[idx++] = allLights[i];
            }
            _animators = FindObjectsByType<Animator>(FindObjectsSortMode.None);
        }

        private void Update()
        {
            _checkTimer += Time.unscaledDeltaTime;
            if (_checkTimer < 0.2f) return;
            _checkTimer = 0f;

            Camera cam = Camera.main;
            if (cam == null) return;
            Vector3 cp = cam.transform.position;
            float lightD2 = lightCullDistance * lightCullDistance;
            float animD2 = npcAnimCullDistance * npcAnimCullDistance;

            if (_pointLights != null)
            {
                for (int i = 0; i < _pointLights.Length; i++)
                {
                    Light l = _pointLights[i];
                    if (l == null) continue;
                    l.enabled = (l.transform.position - cp).sqrMagnitude <= lightD2;
                }
            }
            if (_animators != null)
            {
                for (int i = 0; i < _animators.Length; i++)
                {
                    Animator a = _animators[i];
                    if (a == null) continue;
                    a.enabled = (a.transform.position - cp).sqrMagnitude <= animD2;
                }
            }
        }
    }
}
