# Edição Unity — Álbum Experimental (100% Pink Street, Lisboa)

Versão **Unity 6 LTS (URP)** mantida em paralelo com a **Edição Web (`web/`)** no mesmo repositório.  
Os modelos 3D (`.glb`), texturas PBR, fontes, mapa OSM da Pink Street e músicas são partilhados a partir de `web/assets/` e `web/musicas/` sem duplicar ficheiros grandes no GitHub.

## Como Abrir e Jogar na Unity (nos 2 PCs)

1. Instala o **Unity Hub** e a versão **Unity 6 LTS (`6000.0.x`)** com o módulo *Universal Render Pipeline* (URP).
2. Faz duplo clique em **[sincronizar_assets_web.bat](sincronizar_assets_web.bat)** *(copia localmente `web/assets/` e `web/musicas/` para `unity/Assets/ImportedWebAssets/` e `StreamingAssets/web_sync/` em ~1 segundo)*.
3. No **Unity Hub**, clica em **Add → Add project from disk** e seleciona esta pasta `unity/`.
4. Quando a Unity abrir, vai ao menu superior:
   - **`Álbum Experimental → 1. Sincronizar Assets da Web`**
   - **`Álbum Experimental → 2. Criar / Atualizar Cena Pink Street`**
5. Carrega em **Play** (`▶`)!

## Animações (Humanoid Avatar + Vídeos Gravados)

- Coloca as animações prontas da **Unity Asset Store / Mixamo** (andar, correr, saltar, agachar, entrar/conduzir, socos) em `unity/Assets/Animations/Base/`.
- Coloca os teus **6 clipes gravados** (ver [docs/LISTA_GRAVACOES_ANIMACAO.md](../docs/LISTA_GRAVACOES_ANIMACAO.md)) convertidos em `.fbx` dentro de `unity/Assets/Animations/Custom/` com **Rig = Humanoid**.
- O controlador `NeroController.cs` e `UrbanNpcAgent.cs` já expõem todos os parâmetros de `Animator` prontos (`Speed`, `IsCrouching`, `IsGrounded`, `PunchStep`, `InVehicle`, `Talk`, `Flinch`, `Dance`, `Piano`, `DjStage`).

## Regra de Sincronização Entre PCs (Git)

- As pastas pesadas da Unity (`Library/`, `Temp/`, `Logs/`, `Builds/`, `ImportedWebAssets/`) estão ignoradas no `.gitignore` para o GitHub e a sincronização de 5 em 5 minutos continuarem rápidos e sem conflitos.
- Apenas scripts C# (`Assets/Scripts/`), cenas, animações leves, `Packages/manifest.json` e `ProjectSettings/` sobem para o GitHub.
