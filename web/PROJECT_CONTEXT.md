# Álbum Experimental — Contexto Técnico do Projeto (Para Continuidade no Antigravity)

> **Instrução para o Antigravity noutro PC:** lê este ficheiro antes de editar código. Contém todas as regras de design, arquitetura e correções técnicas já validadas neste projeto.

## 1. Visão Geral
Jogo 3D de navegador de mundo aberto para o álbum **«Álbum Experimental»** da banda **«Ódio Puro no Meu Peito»**, ambientado em **Saldanha, Lisboa** (Avenida da República, Praça Duque de Saldanha, Prédio Saldanha com 1.º Direito T7, Bar Music Box, Discoteca Elecuente, Garagem do Videoclip e Parque de Testes).

- **Idioma das respostas ao utilizador:** Português Europeu (**PT-PT**).
- **Zero dependências externas / sem bundler:** HTML + CSS + JS puro com Three.js r128 e Babylon.js via CDN.
- **Servidor local:** `servidor_local.ps1` (TCP multi-thread em .NET, sem Node.js nem Python) lançado por `abrir_jogo.bat` em `http://127.0.0.1:8080/`.
- **REGRA CRÍTICA (Windows):** **NUNCA** abrir o browser/Opera automaticamente via terminal (`Start-Process`), pois provoca o erro `0xc0000022` no Opera. Dar apenas o link ao utilizador.

## 2. Estrutura do Repositório (`TomasRosario1/Games-reprosit-rio`, pasta `web/`)
- `../index.html` — Redirecionamento automático da raiz GitHub Pages (`https://tomasrosario1.github.io/Games-reprosit-rio/`) para `./web/`.
- `index.html` — Menu inicial único do jogo («Álbum Experimental» + acesso ao «Sítio de Testes»).
- `versao-a/` (`index.html`, `game_a.js`) — **Versão Oficial Única do Jogo** (Three.js r128 + GLTFLoader, *Saldanha, Lisboa*).
- `versao-b/` (`index.html`, `game_b.js`) — Arquivo histórico alternativo (fora do menu inicial principal).
- `sandbox/` (`index.html`, `sandbox_test.js`) — **Sítio de Testes 3D** com 5 zonas: `[0] Praça`, `[1] Veículos (23)`, `[2] Personagens (48)`, `[3] Objetos (29)`, `[4] Materiais PBR (26)` e `[5] Pista & Lombas`.
- `shared/`:
  - `surface_layers.js` — **Regra Anti-Sobreposição de Texturas (`window.SurfaceLayers`)**: hierarquia de cotas `Y` não-coplanares, registo de zonas reservadas para prédios OSM e guarda em tempo real `enforceBoxNoOverlap()` contra Z-fighting.
  - `loading_screen.js` — Ecrã de carregamento em preto puro (`#000000`) com letreiro empilhado *«Ódio Puro no Meu Peito»* (`AlbumWordmark` / `pricedown.otf`) e barra de progresso ligada ao carregamento real dos modelos 3D e do mapa OSM.
  - `game_ui.css` — Enquadramento **4:3 clássico** obrigatório em PC, tipografia **`Helvetica` normal (`font-weight: 400`)** global (`Helvetica Bold` apenas em `MISSÃO CUMPRIDA`), fontes personalizadas (`AlbumWordmark`, `AlbumLegendas` CRT de baixa resolução intencional nas legendas de cutscenes e rua, `AlbumPlacasRua`, `AlbumGrafiti`), HUD e radar.
  - `ui_shell.js` — Ecrã inicial 4 Artistas (4 painéis clicáveis em qualquer zona + teclas `1–4`/`Enter`), HUD, Pausa, Editor F10 e minimapa circular a **preto e branco sem quadrados pretos** (ícones/letras brancas com contorno preto grosso).
  - `player_locomotion.js` — Motor orgânico de locomoção v2 (`window.PlayerLocomotion`: molas de 2.ª ordem Hooke spring-damper, arranque em curva S, desaceleração com passos de assentamento, pivot 180°, raio de viragem dinâmico, fadiga pós-sprint, micro-lag da câmara + camadas esqueléticas procedurais nos 19 ossos reais para Three.js e Babylon.js + entrada/saída segura de veículos `pickClearVehicleSide` / `computeVehicleMountPose` / `applyVehiclePoseThree` / `applyVehiclePoseBabylon`).
  - `npc_variants.js` — 16 variantes de cor, 6 volumes corporais (`0.82x–1.40x`) e alturas (`1.56m–1.98m`), intercaladas **Homem · Mulher**.
  - `missions_data.js`, `rhythm_5lane.js`, `filters_20.js` (22 filtros com nomes próprios — sem referências a consolas ou outros jogos!), `audio_engine.js` (músicas sob pedido + som realista por tipo de veículo: bicicleta com rolar/corrente/campainha, trotinete elétrica, mota e carros), `frases_feitas.js`, `ai_editor_core.js`.
- `assets/` — Modelos `.glb`/`.gltf` (`assets/characters/base/personagem_m_andar.glb`, `personagem_m_rigged.glb`, `personagem_m_estatico.glb`, `personagem_f_base.glb`, `person_00..19.glb`), fontes personalizadas (`assets/fonts/`), bandeiras da banda (`assets/textures/bandeira_*.jpg/png`), texturas PBR otimizadas para web, mapa `saldanha_osm.json` e músicas reais (`web/musicas/` — 7 faixas do álbum `tape` de DANCHO com BPMs reais).

## 3. Regras Técnicas Críticas (Já Auditadas — Não Quebrar!)
0. **REGRA DE IDENTIDADE DO JOGO:** **NUNCA** colocar nomes de outros jogos ou consolas (`GTA`, `San Andreas`, `GTA 4`, `PS1`, `PS2`, `Xbox`, etc.) dentro do jogo, interface, filtros, comentários ou nomes de ficheiros em `web/`. Essas referências ficam **exclusivamente na documentação do GitHub** (`README.md`, `Ter como referencia`, `docs/`).
1. **Eixos frontais dos veículos (`.glb`/`.gltf`):**
   - Frente nativa **`-Z`** (exigem `frontRotY = Math.PI`): `monza_sle_84_low_poly.glb`, `car_blender.glb` (Táxi), `motorbike_blender.glb`, `bicycle_blender.glb`, `scooter_blender.glb`.
   - Frente nativa **`+Z`** (`frontRotY = 0`): `car.gltf`, `car_hatchback.gltf`.
2. **Eixos frontais e ossos das personagens:**
   - `personagem_m_andar.glb` (21 ossos), `personagem_m_rigged.glb`, `personagem_m_estatico.glb`, `personagem_f_base.glb`: frente nativa **`+Z`** (`facingOffset = 0`).
   - `person_00..19.glb` (18 ossos, 11 animações; `00..09` Homens, `10..19` Mulheres): frente nativa **`-Z`** (`facingOffset = Math.PI`).
   - **`personagem_m_andar.glb` tem `8.548m` de root-motion em Z** na faixa `Emmet_Rig_Animacoes03.position` — tem de ser sempre removido ao carregar e o nó armature travado em `x = 0, z = 0`.
   - **Nomes dos ossos entre motores:** Three.js r128 remove os pontos (`.`) nos nomes dos ossos (`upper_arm.L` → `upper_armL`), enquanto Babylon.js mantém pontos e junta sufixos `_N` — `normalizeBoneName()` em `player_locomotion.js` trata ambos.
   - **Pose de repouso em Babylon.js:** `LoadAssetContainerAsync` aplica o frame `0` (a meio da passada) aos nós; `EMMET_BIND_QUATS` em `player_locomotion.js` garante o *idle* limpo de pé.
3. **Intercalação de personagens:** todas as filas da Zona 2 do Sandbox (48 modelos), o Parque de Testes in-world, ambos os passeios da Avenida da República e a pista da Elecuente estão intercalados **Homem · Mulher**.
4. **Câmara Anti-Clipping (3 camadas):** 5 raios em cruz + interseção exata AABB (paredes/mobília/veículos) + limites de teto/chão interior + aproximação instantânea (*pull-in*) e afastamento suave (*pull-out*).
5. **Babylon.js (`versao-b/game_b.js`):**
   - Máximo **7 luzes totais** na cena (pool fixo de 4 `PointLight` reutilizáveis — nunca criar luzes extra por poste nem usar `light.setEnabled()` por frame).
   - Normalizar sempre modelos na origem `(0, 0, 0)` **antes** de atribuir `.parent`.
6. **Arranque Web / WebGL:** construir `renderer`/`engine`, `scene` e o apartamento **1.º Direito** sincronamente **antes** de qualquer `await` (ex.: `AudioEngine.loadPlaylist()` corre em paralelo sem bloquear o clique nos painéis).
7. **Estética e HUD obrigatórios:** 4:3 clássico em PC, `Helvetica` normal (`400`), DJ Samuka em rosa `#EC4899`, **sem relógio (horas) nem badge de localização no canto direito do HUD**, músicas **apenas sob pedido** (Piano, dentro do Bar «Music Box» e Discoteca «Elecuente», ou no Menu Músicas), e *cache-busting* `?v=N` nos `<script>`/`<link>` sempre que alterar JS/CSS.
8. **REGRA OBRIGATÓRIA ANTI-SOBREPOSIÇÃO DE TEXTURAS (Zero Z-Fighting):**
   - **Nunca** colocar duas texturas diferentes na mesma cota/plano exato `(X, Y, Z)`.
   - Usar sempre `web/shared/surface_layers.js` (`SurfaceLayers.Y` + `enforceBoxNoOverlap()` em `makeBox` + `isFootprintClear()` em edifícios OSM).
   - Hierarquia oficial: Península topo `y = 0.00` · Bases de prédios `y = 0.02` · Estradas/Avenida `y = 0.04` (cortadas antes da Rotunda e nunca atravessando prédios) · Rotunda topo `y = 0.065` · Marcações/Passadeiras `y = 0.08` · Parque de Testes `y = 0.14` · Passeios `y = 0.18` (separados do lancil `y = 0.20`) · R/C Prédio Saldanha termina em `y = 3.96` (`24 cm` abaixo do chão em taco do 1.º Direito `y = 4.20`, nunca coplanar!) · Tapete/Azulejos `y = 4.206..4.26` · Teto 1.º Direito `8.00..8.24` · Pisos 2–4 começam em `y = 8.26`.
