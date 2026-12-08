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

        private GameObject startBeacon;
        private GameObject targetBeacon;
        private GameObject targetArrow;

        private void Start()
        {
            if (player != null)
            {
                player.OnInteractPressed += HandleInteract;
                player.OnPunchThrown += HandlePunch;
            }
            BuildMissionMarkers();
        }

        private void BuildMissionMarkers()
        {
            Shader lit = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
            Material blueMat = new Material(lit) { color = new Color(0.15f, 0.68f, 1f, 0.7f) };
            Material goldMat = new Material(lit) { color = new Color(0.95f, 0.72f, 0.02f, 0.85f) };

            startBeacon = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            startBeacon.name = "MissionStartBeacon";
            startBeacon.transform.localScale = new Vector3(2.2f, 0.9f, 2.2f);
            Destroy(startBeacon.GetComponent<Collider>());
            startBeacon.GetComponent<MeshRenderer>().sharedMaterial = blueMat;

            targetBeacon = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            targetBeacon.name = "MissionTargetBeacon";
            targetBeacon.transform.localScale = new Vector3(2.3f, 1.0f, 2.3f);
            Destroy(targetBeacon.GetComponent<Collider>());
            targetBeacon.GetComponent<MeshRenderer>().sharedMaterial = goldMat;
            targetBeacon.SetActive(false);

            targetArrow = GameObject.CreatePrimitive(PrimitiveType.Cube);
            targetArrow.name = "MissionTargetNpcIndicator";
            targetArrow.transform.localScale = new Vector3(0.45f, 0.75f, 0.45f);
            Destroy(targetArrow.GetComponent<Collider>());
            targetArrow.GetComponent<MeshRenderer>().sharedMaterial = goldMat;
            targetArrow.SetActive(false);
        }

        private void Update()
        {
            float pulse = 1f + Mathf.Sin(Time.time * 3.4f) * 0.14f;
            if (activeMissionId > 3)
            {
                if (startBeacon != null) startBeacon.SetActive(false);
                if (targetBeacon != null) targetBeacon.SetActive(false);
                if (targetArrow != null) targetArrow.SetActive(false);
                return;
            }

            Vector3 sPos = activeMissionId == 1 ? GameConfig.Mission1StartPos
                : (activeMissionId == 2 ? GameConfig.Mission2StartPos : GameConfig.Mission3StartPos);
            Vector3 tPos = activeMissionId == 1 ? GameConfig.MusicBoxPos
                : (activeMissionId == 2 ? GameConfig.ElecuenteDoorPos : GameConfig.GaragemPos);

            if (startBeacon != null)
            {
                startBeacon.SetActive(!missionActive);
                startBeacon.transform.position = sPos + Vector3.up * 0.9f;
                startBeacon.transform.localScale = new Vector3(2.2f * pulse, 0.9f, 2.2f * pulse);
            }
            if (targetBeacon != null)
            {
                targetBeacon.SetActive(missionActive);
                targetBeacon.transform.position = tPos + Vector3.up * 1.0f;
                float r = activeMissionId == 3 ? 4.4f : 2.3f;
                targetBeacon.transform.localScale = new Vector3(r * pulse, 1.0f, r * pulse);
            }
            if (targetArrow != null)
            {
                targetArrow.SetActive(missionActive && activeMissionId <= 2);
                targetArrow.transform.position = tPos + Vector3.up * (2.55f + Mathf.Sin(Time.time * 3.8f) * 0.18f);
                targetArrow.transform.Rotate(Vector3.up, 150f * Time.deltaTime);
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
                    hud.ShowDialogue("Contacto da Noite (C)", "A Discoteca Elecuente no fundo da Pink Street (letra E) abriu a pista toda para voces!", 5.0f);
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
