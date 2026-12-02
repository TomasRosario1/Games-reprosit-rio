# Edição Unity — Álbum Experimental (100% Pink Street, Lisboa)

Versão **Unity 6 LTS (URP)** mantida em paralelo com a **Edição Web (`web/`)** no mesmo repositório.  
Os modelos 3D (`.glb`), texturas PBR, fontes, mapa OSM da Pink Street e músicas são partilhados a partir de `web/assets/` e `web/musicas/` sem duplicar ficheiros grandes no GitHub.

## Como Abrir e Jogar na Unity (nos 2 PCs)

1. Instala o **Unity Hub** e a versão **Unity 6 LTS (`6000.0.x`)** com o módulo *Universal Render Pipeline* (URP).
2. Faz duplo clique em **[sincronizar_assets_web.bat](sincronizar_assets_web.bat)** *(copia localmente `web/assets/` e `web/musicas/` para `unity/Assets/ImportedWebAssets/` e `StreamingAssets/web_sync/` em ~1 segundo)*.
3. No **Unity Hub**, clica em **Add → Add project from disk** e seleciona esta pasta `unity/`.
4. Quando a Unity abrir, importa os teus 4 packs em **Window → Package Manager → My Assets** (`Download` + `Import`):
   - **Human Basic Motions FREE** *(Kevin Iglesias)* → Locomoção base de Nero e de todos os NPCs (`Idle`, `Walk`, `Run`, `Sprint`, `Jump`, `Turn`, `Sit`).
   - **dance: Shy Dancing 1 (132bpm)** *(MocapDancer)* → **90%** dos NPCs em festa (Discoteca «Elecuente» / Pink Street).
   - **MC Sample - Believable 3D Animations** *(Mocap Central)* → Extrações seletivas: **Piano**, **comportamento natural / conversa**, **andar natural** e **9%** dos NPCs em festa.
   - **Human Dance Animations FREE** *(Kevin Iglesias)* → **1%** dos NPCs em festa (dançarino raro em destaque).
5. Depois vai ao menu superior da Unity por ordem:
   - **`Álbum Experimental → 1. Sincronizar Assets da Web`**
   - **`Álbum Experimental → 3. Auto-Detetar & Ligar os 4 Packs de Animação`** *(gera automaticamente `Resources/AlbumExperimentalAnimationLibrary.asset` e os controladores Humanoid de Nero e dos NPCs!)*
   - **`Álbum Experimental → 2. Criar Cena Pink Street`**
6. Carrega em **Play** (`▶`)!

## Animações (4 Packs da Asset Store + Opcionais Gravados)

- O auto-binder ([AnimationPackAutoBinder.cs](Assets/Scripts/Editor/AnimationPackAutoBinder.cs)) classifica automaticamente os clipes dos 4 packs na biblioteca [AnimationPackLibrary.cs](Assets/Scripts/Animation/AnimationPackLibrary.cs) e aplica os pesos oficiais de festa (`90% Shy Dancing 1` · `9% MC Sample` · `1% Human Dance Animations`).
- Qualquer vídeo extra que queiras gravar (ver [docs/LISTA_GRAVACOES_ANIMACAO.md](../docs/LISTA_GRAVACOES_ANIMACAO.md)) pode ser colocado convertido em `.fbx` dentro de `unity/Assets/Animations/Custom/` com **Rig = Humanoid**.
- Os controladores `NeroController.cs` e `UrbanNpcAgent.cs` já usam diretamente a `AnimationPackLibrary` e os parâmetros `Speed`, `IsCrouching`, `IsGrounded`, `PunchStep`, `IsPlayingPiano`, `Talk`, `Flinch` e `IsDancing`.

## Regra de Sincronização Entre PCs (Git)

- As pastas pesadas da Unity (`Library/`, `Temp/`, `Logs/`, `Builds/`, `ImportedWebAssets/`) estão ignoradas no `.gitignore` para o GitHub e a sincronização de 5 em 5 minutos continuarem rápidos e sem conflitos.
- Apenas scripts C# (`Assets/Scripts/`), cenas, animações leves, `Packages/manifest.json` e `ProjectSettings/` sobem para o GitHub.
