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

            // Pontos de inicio e conclusao das 3 missoes no Novo Mapa Principal (espelha web/shared/missions_data.js!)
            if (activeMissionId == 1)
            {
                if (!missionActive && Vector3.Distance(p, GameConfig.Mission1StartPos) < 4.5f)
                {
                    missionActive = true;
                    hud.ShowDialogue("Amigo da Esquina", "Vai ate ao Bar Music Box (R/C) na Pink Street e fecha a noite do album com o Gerente!", 5.0f);
                }
                else if (Vector3.Distance(p, GameConfig.MusicBoxPos) < 6.0f)
                {
                    hud.ShowMissionPassed(150);
                    activeMissionId = 2;
                    missionActive = false;
                }
            }
            else if (activeMissionId == 2)
            {
                if (!missionActive && Vector3.Distance(p, GameConfig.Mission2StartPos) < 4.5f)
                {
                    missionActive = true;
                    hud.ShowDialogue("Promotor da Noite", "A Discoteca Elecuente no fundo da Pink Street abriu a pista toda para voces!", 5.0f);
                }
                else if (Vector3.Distance(p, GameConfig.ElecuentePos) < 7.0f || Vector3.Distance(p, GameConfig.ElecuenteDoorPos) < 5.0f)
                {
                    hud.ShowMissionPassed(250);
                    activeMissionId = 3;
                    missionActive = false;
                }
            }
            else if (activeMissionId == 3)
            {
                if (!missionActive && Vector3.Distance(p, GameConfig.Mission3StartPos) < 4.5f)
                {
                    missionActive = true;
                    hud.ShowDialogue("Realizador Videoclip", "Traz um carro aqui para dentro da Garagem e estaciona sob os holofotes!", 5.0f);
                }
                else if (Vector3.Distance(p, GameConfig.GaragemPos) < 7.5f)
                {
                    hud.ShowMissionPassed(400);
                    activeMissionId = 4;
                    missionActive = false;
                }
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
