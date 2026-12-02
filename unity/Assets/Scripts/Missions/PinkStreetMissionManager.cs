using UnityEngine;
using AlbumExperimental.Core;
using AlbumExperimental.NPC;
using AlbumExperimental.Player;
using AlbumExperimental.UI;

namespace AlbumExperimental.Missions
{
    /// <summary>
    /// Gestor das 3 missoes canonicas 100% Pink Street / Cais do Sodre:
    /// 1. Noite no Music Box (€150) · 2. Estreia na Elecuente (€250) · 3. Carro para o Videoclip (€400).
    /// </summary>
    public class PinkStreetMissionManager : MonoBehaviour
    {
        public NeroController player;
        public AlbumHudController hud;

        public int activeMissionId = 1;
        public bool missionActive;

        private void Start()
        {
            if (player != null)
            {
                player.OnInteractPressed += HandleInteract;
                player.OnPunchThrown += HandlePunch;
            }
        }

        private void OnDestroy()
        {
            if (player != null)
            {
                player.OnInteractPressed -= HandleInteract;
                player.OnPunchThrown -= HandlePunch;
            }
        }

        private void HandleInteract()
        {
            if (player == null || hud == null) return;
            Vector3 p = player.transform.position;

            // Verificar NPC mais proximo para dialogo especifico do grupo urbano [E]
            UrbanNpcAgent[] agents = FindObjectsByType<UrbanNpcAgent>(FindObjectsSortMode.None);
            UrbanNpcAgent nearest = null;
            float bestDist = 3.2f;
            foreach (UrbanNpcAgent a in agents)
            {
                float d = Vector3.Distance(p, a.transform.position);
                if (d < bestDist) { bestDist = d; nearest = a; }
            }
            if (nearest != null)
            {
                string line = nearest.Interact(player.transform);
                hud.ShowDialogue($"{nearest.displayName} ({nearest.group})", line);
                return;
            }

            // Pontos de missao na Pink Street
            if (activeMissionId == 1 && Vector3.Distance(p, GameConfig.MusicBoxPos) < 5.0f)
            {
                hud.ShowMissionPassed(150);
                activeMissionId = 2;
            }
            else if (activeMissionId == 2 && Vector3.Distance(p, GameConfig.ElecuentePos) < 6.0f)
            {
                hud.ShowMissionPassed(250);
                activeMissionId = 3;
            }
            else if (activeMissionId == 3 && Vector3.Distance(p, GameConfig.GaragemPos) < 6.0f)
            {
                hud.ShowMissionPassed(400);
                activeMissionId = 4;
            }
        }

        private void HandlePunch(Vector3 origin, Vector3 forward, int step)
        {
            if (hud == null) return;
            UrbanNpcAgent[] agents = FindObjectsByType<UrbanNpcAgent>(FindObjectsSortMode.None);
            foreach (UrbanNpcAgent a in agents)
            {
                Vector3 toNpc = a.transform.position - origin;
                float d = toNpc.magnitude;
                if (d < 2.4f && Vector3.Dot(forward, toNpc.normalized) > 0.25f)
                {
                    string line = a.ReactToPunch(player.transform);
                    hud.ShowDialogue($"{a.displayName} ({a.group})", line, 3.2f);
                }
            }
        }
    }
}
