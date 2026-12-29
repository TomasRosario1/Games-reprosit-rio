# 📋 Diário de Alterações — Álbum Experimental

> Registo legível de tudo o que mudou **dentro do jogo** (o que vês, ouves e jogas) e **no código** (motores, otimizações, mapas e ferramentas).  
> [⬅️ Voltar à página inicial do repositório (README.md)](README.md) · [🎮 Jogar Online 24/7](https://tomasrosario1.github.io/Games-reprosit-rio/) · [🛰️ Visualizador LiDAR HD](https://tomasrosario1.github.io/Games-reprosit-rio/web/mapa-lidar/)

---

## 🗓️ 29 de Dezembro de 2026 — Novo Protagonista 3D Real: Nero (`nero_real.glb`)

### 🧍 Personagem Real a partir de Vídeo (`web/assets/characters/base/nero_real.glb`, `game_a.js`, `tools/personagens_video/`)
- **Novo modelo 3D oficial do Nero (`483,1 KB` | `3.626` triângulos | `21` ossos + animação `01_andar`):** criado no Blender a partir de `Nerovideo1.mp4` + `Nerovideo2.mp4`, preservando `personagem_m_andar.glb` como fallback automático.
- **Cabeça completa fechada + projeção fotográfica 3D `1024×1024`:** aproveita a cabeça completa contínua de `personagem_f_base.glb` (sem rabo-de-cavalo, nuca fechada, seam central soldada e mandíbula ajustada), projetando frente + orelha/brinco num único atlas homogéneo com hairline reta natural.
- **Rastas 3D orgânicas + roupa fiel ao vídeo:** 36 rastas individuais em curvas suaves (`Nero_Hair_Dreadlocks`, 100% rígidas no osso `head`, sem touca na testa), casaco de cabedal preto com lapelas 3D, T-shirt branca limpa, cachecol preto com etiqueta cinzenta (`Nero_Scarf`), calças e botas pretas, e nitidez anisotrópica `4×` no `MeshLambertMaterial`.
- **Pipeline reutilizável:** scripts Python/Blender em `tools/personagens_video/` prontos para replicar nos restantes membros da banda (`Samuka`, `Yuri`, `Santana`, `Delyk Desosa`).
- **Cache-busting atualizado:** `versao-a/index.html` (`game_a.js?v=106`) e carregamento `nero_real.glb?v=1`.

---

## 🗓️ 28 de Dezembro de 2026 (Parte 2) — Tráfego Vivo Estilo GTA SA, 2 Parques & Alarmes

### 🚗 Anel de Tráfego Dinâmico & 2 Parques Vivos (`npc_traffic_ai.js`, `game_a.js`, `audio_engine.js`, `ui_shell.js`)
- **Anel de Tráfego GTA (`46m – 112m`):** carros AI distantes (`> 135m`, já atrás da neblina) ou encravados são reciclados silenciosamente para nós de estrada livres à volta do Nero; sair de interiores ou usar Viagem Rápida/Missões pré-povoa imediatamente até 9 carros à volta (`seedAroundPlayer`). Sensação de trânsito intenso ao aproximar mantendo 60 FPS (`LOD1` 1 draw call a `40m/56m`, `cullDist` `126m/145m`).
- **2 Parques vivos (Parque Sul + Parque Oeste):** adicionadas 4 vagas AI reais no **Parque Oeste** (`park_w_1..4`) e rede pedonal ligada à Rua do Alecrim/Pink Street; limite de **máx. 2 carros AI por parque** a estacionar/passear em simultâneo (mantendo 12+ sempre a circular). Os 15 carros estacionados fixos estão agora equilibrados (**8 Parque Sul + 7 Parque Oeste**).
- **Mais carros à porta das casas + Alarme GTA SA:** reforçados **18 carros** estacionados nas bermas em frente às casas por toda a cidade (`≥ 1,85 m` fora das faixas AI); ~30% (e patrulhas PSP estacionadas) disparam **alarme sonoro + 4 piscas + 1 estrela PSP** ao roubar pela 1.ª vez (o Monza à porta da Casa de Nero nunca tem alarme).
- **Telemetria real:** nova linha **`Tráfego AI Ativo`** em `Pausa → Estatísticas → Desempenho`.
- **Cache-busting atualizado:** `versao-a/index.html` (`game_a.js?v=102`, `npc_traffic_ai.js?v=15`, `audio_engine.js?v=40`, `ui_shell.js?v=82`) e botão `Jogar` (`?autostart=1&v=103`).

---

## 🗓️ 28 de Dezembro de 2026 — Controlo 100% por Comando nos Menus + Aviso na Abertura

### 🎮 Gamepad Completo (Xbox / PlayStation / USB / Bluetooth) (`web/index.html`, `ui_shell.js`, `rhythm_5lane.js`, `game_a.js`, `game_ui.css`)
- **Abertura com aviso claro:** adicionado *"Clica em qualquer botão para continuar"* por baixo de **«Ódio Puro no Meu Peito»** com pulso suave; qualquer tecla do teclado, clique ou botão do comando avança imediatamente para o Menu Principal.
- **Menu Principal 100% navegável por comando:** `D-Pad`/`Analógico Esq.` navega na barra e nos modais (`Opções`, `Músicas`, `Sair`), ajusta sliders `range`, `A/✕` (ou `Start/Options`) confirma e `B/◯` volta/fecha — com contorno dourado `.gp-focus`.
- **Pausa, Lojas e Setlist/Dificuldade da Música:**
  - **Pausa:** `LB/RB` (`L1/R1`) muda de separador, `D-Pad`/Analógico navega nas listas e botões de Viagem Rápida/Missões, `Y/△` alterna PC/Comando/Telefone em Controlos, `A/✕` confirma e `B/◯` fecha.
  - **Lojas/Bares/Roulottes:** `Cima/Baixo` escolhe o artigo (`.shop-item-row.selected`), `A/✕` compra e `B/◯` fecha.
  - **Setlist da Música:** `Cima/Baixo/Esq/Dir` escolhe faixa/dificuldade com scroll automático, `A/✕` confirma e `B/◯` volta/fecha.
- **Prompts dinâmicos para comando (`Xbox` / `PlayStation`):** deteção imediata com *handoff* entre Menu Principal e jogo 3D (`sessionStorage`), filtro contra dispositivos fantasma (`buttons >= 4`), indicador no Menu (`Comando Xbox` / `Comando PlayStation`) e troca instantânea entre botões do comando (`X`/`□` Interagir, `Y`/`△` Entrar, condução, rádio e pistas 3D) e teclado assim que usas qualquer um (`ui_shell.js?v=81`, `game_a.js?v=101`, `rhythm_5lane.js?v=35`).
- **Cache-busting atualizado:** `versao-a/index.html` (`game_a.js?v=101`, `ui_shell.js?v=81`, `rhythm_5lane.js?v=35`, `game_ui.css?v=68`) e botão `Jogar` (`?autostart=1&v=102`).

---

## 🗓️ 27 de Dezembro de 2026 — Indicativos Únicos, Zero Sobreposição de Menus & Música 40s na Discoteca

### 🎯 Missões, Interface & Música (`mission_runtime.js`, `game_a.js`, `rhythm_5lane.js`, `audio_engine.js`, `ui_shell.js`, `game_ui.css`)
- **1 único indicativo por missão:** todos os objetivos de missão (incluindo NPCs como o Amigo da Esquina, Gerente da Tasca, Porteiro e Mendigo) mostram **apenas o cilindro vermelho** GTA SA à volta do alvo, sem seta acima da cabeça (`mission_runtime.js?v=9`).
- **Aviso inferior direito removido:** retirado `"A carregar Nero Dancho 3D..."` no canto inferior direito (`game_a.js`), mantendo o ecrã de loading inicial a gerir todo o arranque.
- **Zero menus/HUD sobrepostos:** enquanto o minijogo musical (`body.rhythm-active`), a pausa (`body.pause-active`) ou uma loja (`body.shop-active`) está aberta, o minimapa, prompts, FPS, rádio e HUD ficam totalmente escondidos; abrir um fecha automaticamente o outro.
- **Atuação de 40 segundos + música contínua na discoteca:** cada faixa no minijogo dura exatamente **40s** (rampa ajustada em `rhythm_5lane.js`) e, ao concluir no **Music Box** ou **Elocuente**, a faixa **continua a tocar sem corte** dentro da discoteca via `AudioEngine.handoffRhythmToClub()` (avançando para a faixa seguinte quando termina, abafando junto à porta e parando ao sair para longe).
- **Cache-busting atualizado:** `versao-a/index.html` (`game_a.js?v=98`, `mission_runtime.js?v=8`, `rhythm_5lane.js?v=32`, `audio_engine.js?v=39`, `ui_shell.js?v=78`, `game_ui.css?v=66`) e botão `Jogar` (`?autostart=1&v=98`).

---

## 🗓️ 26 de Dezembro de 2026 — Carros na Estrada, Bermas Seguras & Limpeza de Cache Web

### 🚗 Trânsito & Estacionamento (`web/versao-a/game_a.js`, `web/shared/npc_traffic_ai.js`, `web/versao-a/index.html`, `web/index.html`)
- **Fim da cache antiga no browser / GitHub Pages:** incrementados os parâmetros `?v=` em `web/versao-a/index.html` (`game_a.js?v=97`, `npc_traffic_ai.js?v=14`, `ui_shell.js?v=77`, `interiors.js?v=5`, `ai_editor_core.js?v=25`, `mission_runtime.js?v=7`, `world_npcs.js?v=5`, `story_expansion.js?v=3`, `game_ui.css?v=65`, `light_glare.js?v=2`, `destructible_props.js?v=5`) e no botão `Jogar` de `web/index.html` (`?autostart=1&v=97`) para descarregar imediatamente a correção do crash `InterleavedBufferAttribute`.
- **Carros estacionados nas bermas livres (sem bloquear faixas AI):** o Monza da porta de casa (`ensureHomeDoorCar`) passou para `X = -370.35, Z = 53.6` e todos os carros de rua/casas foram encostados às bermas (`≥ 1,85m` de folga lateral das faixas AI); mantidos os 15 carros estacionados nos 2 parques (11 Parque Sul + 4 Parque Oeste).
- **Trânsito AI reforçado:** 12 carros AI no total, com **11 sempre a circular mesmo na qualidade Baixo** (incluindo 2 sentidos na Rua do Alecrim logo à porta da Casa de Nero e Av. Ribeira das Naus).
- **Sem bloqueios fantasma (`npc_traffic_ai.js`):** carros invisíveis (`!o.group?.visible`) deixam de travar o trânsito AI; carros estacionados na berma usam margem lateral reduzida (`1,48m`) e o AI ultrapassa se ficar retido `> 3,0s`.
- **Resiliência & visibilidade:** cada criação em `populateVehicles()` está protegida com `try/catch` e o raio `streetStream` subiu de `62/78m` para **`95m` (telemóvel) / `125m` (PC)**.

---

## 🗓️ 26 de Dezembro de 2026 — Capas do Menu Inicial Restauradas em Alta Resolução

### 🖼️ Arte do Menu (`web/assets/textures/`, `web/index.html`, `scripts/audit_mobile_budgets.ps1`)
- Restauradas as pinturas originais de alta definição do menu inicial a partir do histórico Git (com **zero impacto** em FPS ou VRAM 3D durante o jogo, pois só são renderizadas em `<img>` HTML no menu 2D):
  - `menu_hero_lisboa.jpg`: restaurada de `768×574` (`51,8 KB`) para **`1200×896` (`709,6 KB`, commit `c4c7b46`)**.
  - `menu_hero_lisboa_wide.jpg`: restaurada de `1024×439` (`41,6 KB`) para **`1764×756` (`130,0 KB`, commit `e62d242`)**.
- Atualizado o *cache-busting* em `web/index.html` (`menu_hero_lisboa.jpg?v=7`, `menu_hero_lisboa_wide.jpg?v=2`) para o browser e o telemóvel carregarem imediatamente as versões nítidas.
- Ajustado `scripts/audit_mobile_budgets.ps1` para separar as capas 2D HTML da soma de VRAM 3D WebGL (mantendo o teto de `512px` e `≤ 60 MB` VRAM para todas as texturas 3D).

---

## 🗓️ 19 de Dezembro de 2026 (Parte 2) — Correção Crítica: Ecrã Congelado, Minimapa Vazio & Coordenadas 0,0,0

### 🐞 Bug corrigido (`web/versao-a/mission_runtime.js`)
- `updatePrompts(ctx)` usava `refs.activeLocation` sem o extrair do `ctx` → `ReferenceError: refs is not defined` em **cada fotograma** (introduzido no commit automático `d48358d`).
- Sintomas que desaparecem: ecrã castanho/congelado ao iniciar, vista "fora de casa" parada, coordenadas presas em `X 0 · Y 0 · Z 0`, minimapa vazio, porta de saída para a rua a falhar, `0` veículos/peões nas estatísticas.
- Verificado ao vivo: `0` erros de consola, `0` pedidos falhados, `14` veículos e `110` peões ativos na rua.

### 🏷️ Etiqueta de zona (`web/versao-a/game_a.js`)
- Dentro da Casa de Nero a etiqueta já não salta para "Pink Street · Lisboa" junto às janelas: usa o local ativo (`1.º Direito` / `R/C`).
- **Menu de pausa (`web/shared/game_ui.css`):** barra de separadores adaptada à largura do ecrã 4:3 (`cqi` + distribuição uniforme) para a palavra `"Jogo"` aparecer sempre nítida e completa sem cortes.
- **Carregamento inicial (`web/versao-a/game_a.js`, `web/versao-a/index.html`):** o jogo só fecha o ecrã de loading depois de carregar o modelo 3D de Nero Dancho (prioritário com retry e fallbacks humanos, sem cilindro), todas as texturas PBR da casa (com retry), a playlist e de compilar/renderizar 1 fotograma inicial na GPU (`maxWaitMs: 45000`).
- **33 Personagens Customizados (`web/shared/custom_texture_chars.js`, `web/versao-a/world_npcs.js`):** criadas 11 personagens a partir das texturas reais de `pbr_2k_backup/Texturas de personagens/` (`BikerB`, `bodyg1`, `bodyg2`, `face`, `head8bit`, `omoboat`, `player2`, `player4`, `player7`, `player9`, `poolplayer`), cada uma com **3 variantes de cor** (rosto/pele, camisa, calças e sapatos) e animação procedural, espalhadas por toda a cidade (`assets/textures/chars/`).
- **Portas & Portões Reais (`web/shared/pink_street_masterplan.js`):** aplicadas 6 texturas reais de portas e portões (`porta_madeira_1`, `porta_azul`, `porta_vidro`, `porta_metal_1`, `portao_1`, `portao_2` em `assets/textures/doors/`) nos prédios e bares da cidade em apenas 6 draw calls partilhados.
- **Otimização de FPS em Interiores (`destructible_props.js`, `interiors.js`, `game_a.js`, `ui_shell.js`, `world_npcs.js`, `mission_runtime.js`, `story_expansion.js`):**
  - Exterior 100% oculto dentro de casa/bares (`propsFX`/candeeiros, placas, grafitis e `LightGlare` suspensos) e limite de **2 `PointLight`** ativas em interiores.
  - Fusão automática de malhas estáticas por material + remoção de `normalMap` pesado dentro de todos os interiores (queda drástica de draw calls mantendo o visual).
  - Minimapa em modo **planta interior** dedicada (Casa de Nero `1.º Direito`/`R/C`, Music Box, Tasca, Casa do Mendigo, etc.) limitado a **~16 Hz** (em vez de 60 Hz).
  - Loops exteriores (`osmBuildingMeshes`, `osmSectorGroups`, água, portão da garagem, `story_expansion` e NPCs da rua) saltados quando estás dentro de casa.
- **Humanos 3D Coerentes (`web/shared/custom_texture_chars.js`, `web/versao-a/world_npcs.js`, `web/versao-a/game_a.js`):**
  - Removidos todos os bonecos em `BoxGeometry` e substituídos exclusivamente pelos **modelos humanos 3D esculpidos (`person_00..19.glb`)**, mantendo os 11 arquétipos × 3 variantes de cor (4 zonas anatómicas: rosto, camisa, calças e sapatos) no mesmo estilo visual realista/GTA SA.
  - Corrigido o contador de FPS em `game_a.js` para medir `rawDt` real (em vez de ficar preso em `20 FPS`).
- **Motor Leve GTA SA Mobile (`filters_20.js`, `game_ui.css`, `game_a.js`, `world_npcs.js`, `custom_texture_chars.js`, `ui_shell.js`):**
  - Removidos os filtros CSS permanentes em ecrã inteiro sobre o `<canvas>` WebGL (preset padrão `clean_raw` + overlays ocultos com `display: none` quando inativos).
  - Materiais da cena e personagens convertidos para **`MeshLambertMaterial` suave** (preservando 100% da geometria humana esculpida, texturas e luzes noturnas, sem PBR pesado nem `normalMap` / `anisotropy > 1`), `NoToneMapping` e `pixelRatio` controlado (`0.85` telemóvel / `1.0` PC).
  - Orçamento inteligente de peões visíveis (**18 telemóvel / 28 PC** mais próximos) + correção do raycast da câmara para ignorar malhas fundidas já removidas (`!m.parent`).
  - **Telemetria 100% real** em `Pausa → Estatísticas → Desempenho`: **FPS real**, **tempo/fotograma (ms)**, **Draw Calls**, **Triângulos** e **GPU WebGL**.
- **Neblina Automática (estilo GTA SA) (`web/shared/ui_shell.js`, `web/versao-a/game_a.js`):**
  - Removida a opção manual `Densidade de Neblina` do menu `Pausa → Gráficos` (valores antigos como `"Baixa"` no `localStorage` deixam de ter efeito).
  - A neblina noturna (`scene.fog`, cor `#0b101d` igual ao céu) está agora sempre sincronizada com a `Distância de Visão` (`near = lod × 0.28`, `far = lod + 68`), dissolvendo suavemente os edifícios ~17m antes do corte de geometria (`lod + 85`), enquanto Ponte 25 de Abril, Cristo Rei, Cacilheiro, lua e estrelas mantêm `fog: false` e permanecem visíveis no horizonte.
- **Otimização Estilo GTA SA Mobile (Draw Calls, Carros, VRAM, Sombras & APK) (`game_a.js`, `light_glare.js`, `world_npcs.js`, `build.gradle`, `assets/textures/`):**
  - **Fusão estática espacial do exterior (`140m × 140m`):** `optimizeStaticExteriorGroup` funde malhas estáticas por material e célula em `exteriorRoot` e `exteriorShellGroup` (mantendo móveis/portas/cancelas/água/Cacilheiro/semáforos/candeeiros destrutíveis separados e preservando `cameraWallMeshes`).
  - **Halos dos candeeiros (`light_glare.js`):** máximo de **8 halos ativos** num raio de **55m**; todos os restantes ficam com `visible = false` (zero draw calls invisíveis).
  - **Carros mais leves (`game_a.js`):** `mergeStaticVehicleParts` funde peças estáticas internas do `car_blender.glb` e `monza_sle_84.glb` preservando rodas/portas/vidros/para-choques; o carro AI `"Monza Azul Parque Sul"` passou para `sedan` (`car.gltf`, mantendo o Monza SL/E 84 do jogador); as 11 malhas de faróis/cones/halos dos carros ficam com `visible = false` quando apagadas ou a `> 75m`.
  - **Sombras de contacto GTA SA (`attachBlobShadow`):** 1 textura radial e 1 geometria partilhadas sob carros, Nero Dancho e todos os NPCs/dançarinos.
  - **Asfalto nítido (`anisotropy: 4` só no chão):** estradas, passeios e calçada mantêm filtragem anisotrópica `4×` mesmo no preset Baixo, enquanto paredes ficam em `1×`.
  - **Texturas & VRAM:** 28 texturas sobredimensionadas redimensionadas para max `512px` (`1024px`/`768px` nas capas do menu): disco `7,06 MB → 5,79 MB`, VRAM estimada **`179,4 MB → 108,2 MB` (−71,2 MB)**.
  - **APK mais limpo (`android/app/build.gradle`):** excluídos `assets/maps/*.csv` (`6,18 MB` de dados LiDAR) e `mapa-lidar/**` do empacotamento Android.
- **Casa do Mendigo Refeita & Correção de Câmara Lenta (`interiors.js`, `missions_data.js`, `story_expansion.js`, `game_a.js`, `destructible_props.js`):**
  - **Visual realista, usado e sujo:** paredes em betão húmido (`Concrete034`) com manchas de humidade/escorrimentos e 2 zonas de tijolo exposto (`Bricks029`), chão em madeira gasta (`Wood026`), porta real (`doors/porta_madeira_2.png`), colchão manchado (`Fabric023`) sobre cartões com cobertor amarrotado (`Fabric032`) e almofada, mesa/cadeiras com textura real de madeira, rádio portátil com dial `107.9 FM`, caixa de pizza aberta, garrafas de vidro com gargalo e rótulo, latas metálicas (`CorrugatedSteel005`), jornais amarfanhados e sacos do lixo orgânicos.
  - **Papel «São Paulo - Lisboa» (Parede Oeste):** removida a placa preta/dourada com «Covilhã» e substituída por folha de papel branco amarfanhado escrita à mão dizendo apenas `São Paulo - Lisboa`.
  - **Parede de investigação caótica (Parede Norte, sem porco):** removido o quadro de cortiça e qualquer referência à cabeça de porco; agora são **10 folhas A4 brancas individuais** tortas e coladas com fita-cola/pioneses + fios vermelhos 3D — 5 retratos polaroid (`Nero Dancho`, `Santana`, `Delyk Desosa`, `DJ Samuka`, `Yuri NR5`), mapa rabiscado à mão de emboscada, lista manuscrita para matar o grupo inteiro e 3 bilhetes.
  - **Vinis e CDs físicos dos representantes:** 3 capas de vinil 12" com disco preto a espreitar (`Pele & Osso` — Yuri NR5, `Visão` — Santana Slimane, `Ódio Puro no Meu Peito` — Álbum Experimental) e 3 caixas de CD (`Sem Graça` — Nero Dancho, `dD` — Delyk Desosa, `Cortes & Beats` — DJ Samuka), além de notas de `100 €` gastas.
  - **Correção de câmara lenta (`game_a.js`):** sub-stepping de física (`realDt` até `0.20s` dividido em até 5 sub-passos de `<= 0.033s`) para os carros e o jogador manterem **100% da velocidade real** mesmo quando os FPS baixam (até 5 FPS).
  - **Distance culling em postes e objetos (`destructible_props.js`):** candeeiros e semáforos ocultos a `> 135 m` (luzes/cones/halos a `> 55 m`) e objetos derrubáveis a `> 95 m`.
- **Prompts Ancorados ao Objeto & Padronização de Sinais 3D estilo GTA SA (`game_ui.css`, `ui_shell.js`, `game_a.js`, `interiors.js`, `mission_runtime.js`, `story_expansion.js`):**
  - **Interações ao lado esquerdo visível do objeto:** `setPrompt(text, anchor)` projeta a posição 3D de cada interação (elevador, piano, candeeiro, palcos, NPCs, balcões, roulottes, contactos, carros, cartazes QR, parede e rádio da Casa do Mendigo) para o ecrã e posiciona o aviso imediatamente à esquerda do objeto com borda azul virada para o alvo.
  - **Missões = cilindro vermelho GTA SA + seta vermelha:** `blueCylinderMarker`, `goldTargetMarker` e `goldNpcArrow` uniformizados em vermelho GTA SA para início e objetivo de missão ativa (incluindo parede da Casa do Mendigo antes de concluir).
  - **Entradas = apenas seta (sem círculo no chão):** removido o anel `RingGeometry` de `makePortalCone`.
  - **Pós-missão / objetos utilizáveis = apenas círculo azul no chão (`0x38bdf8`):** todos os `signifierRings`, anéis de cartazes QR, papel, porta, garagem e Casa do Mendigo uniformizados em azul; ocultados automaticamente sempre que há um marcador vermelho de missão no mesmo ponto ou durante o minijogo musical (`Rhythm5Lane`).
  - **Mesa de música limpa:** removidas as setas fixas `createRedObjectArrow` do *Music Box* e do *Elocuente*; durante a atuação só aparece a banda (zero setas/círculos).
  - **Prompt minimalista (estilo Skyrim):** junto aos objetos, removida a caixa preta, a barra azul e as frases longas — agora aparece apenas a tecla contornada `E` (ou `F` em carros) ao lado da palavra `Interagir` (ou `Entrar`) com sombra limpa sobre o cenário.
- **Execução Completa do Plano Técnico de Estúdio Mobile (`game_a.js`, `world_npcs.js`, `ui_shell.js`, `build.gradle`, `PLANO_OTIMIZACAO_MOBILE.md`, `scripts/audit_mobile_budgets.ps1`, `.github/workflows/mobile-budget-audit.yml`):**
  - **VRAM GLB libertada:** `smoothMaterialsAndNormalize` converte todos os GLBs para `MeshLambertMaterial` suave e executa `.dispose()` explícito em mapas PBR mortos (`normalMap`, `roughnessMap`, `metalnessMap`, `aoMap`, `bumpMap`, `displacementMap`), com `anisotropy: 1`.
  - **LOD 3-níveis em veículos:** adicionada silhueta inclinada `LOD1` (1 Draw Call, perfil automóvel GTA SA) a `> 46 m` mobile (`68 m` PC) e culling total a `> 132 m` mobile (`165 m` PC); táxi AI trocado para `car.gltf` leve (`car_blender.glb` fundido fica apenas no carro estacionado).
  - **Throttling total de animações:** `missionNpcs` e `clubDancers` usam agora o mesmo escalonamento por distância (`1× / 2× / 4×`) dos peões da rua.
  - **Controlo térmico mobile + resolução dinâmica honesta:** 30 FPS padrão em `mobile-adaptive` (sem sobrepor escolha guardada do utilizador), resolução dinâmica (`0.72× – 1.0×`) em telemóvel / preset Baixo e linha **`Resolução Efetiva`** em `Pausa → Estatísticas → Desempenho`.
  - **APK ainda mais limpo (`android/app/build.gradle`):** excluídos `sandbox/`, `mapa-3d/` e os 61 mapas PBR não usados (`*Normal*`, `*ORM*`, `*Displacement*`, `*_normal*`, `*_rough*`).
  - **Governança de estúdio:** criado `PLANO_OTIMIZACAO_MOBILE.md`, auditoria local `scripts/audit_mobile_budgets.ps1` e workflow CI `.github/workflows/mobile-budget-audit.yml`.
- **Correção Crítica dos Carros + 1 Carro por Rua + «Viagem entre Missões» (`game_a.js`, `interiors.js`, `ui_shell.js`, `ai_editor_core.js`):**
  - **Bug corrigido (0 carros no mapa):** `mergeBucketsIntoGroup` copiava `.array` diretamente em malhas intercaladas (`InterleavedBufferAttribute`) de `monza_sle_84.glb` e `car_blender.glb`, rebentando dentro de `preloadAllRealModels()` antes de `populateVehicles()`. Agora usa `copyAttrFloats` seguro (`getX/getY/getZ`) e `try/catch` em torno das fusões.
  - **+14 carros conduzíveis (pelo menos 1 por rua, com streaming por proximidade):** adicionados carros leves distribuídos por todas as ruas (Alecrim, Ribeira das Naus, Bernardino Costa, Ferragial, Anel NE, Boavista, Corpo Santo, Carvalho Oeste, São Paulo e Remolares) que só ficam visíveis quando Nero entra na rua (`62 m` mobile / `78 m` PC).
  - **Botão «Viagem entre Missões» no Modo Editor (`Pausa → Jogo`):** novo subpainel com botões diretos para iniciar **Missão 1 (Music Box)**, **Missão 2 (Elocuente VIP)**, **Missão 3 (Fuga do Porco)**, **Secundária Mendigo (Pulseira VIP)**, **Casa do Mendigo (N.º 31)** e **Garagem Videoclip**.
  - **Carro sempre à porta de casa (`ensureHomeDoorCar` em `game_a.js`):** o `Monza SL/E 84` fica sempre inteiro e visível em `(-367.8, 53.4)` cada vez que Nero sai da Casa de Nero (ou salta para `rua_casa` / `m1` / `m3`).
  - **Trânsito garantido em Baixo + 15 carros nos parques + carros à frente das casas (`game_a.js`):** os 9 primeiros carros AI circulam **sempre** (1 por estrada/corredor, piso mínimo `minRoadCars = 9` mesmo no preset Baixo); adicionados **15 carros estacionados nos parques** (11 no Parque Sul + 4 no Parque Oeste) e **+10 carros estacionados à frente das casas** pela cidade (todos leves e com streaming por proximidade).

---

## 🗓️ 19 de Dezembro de 2026 — Links de Acesso & Reativação do Servidor Local

### 🎮 Onde abrir o jogo
- **Online 24/7 (GitHub Pages):** Menu principal (`https://tomasrosario1.github.io/Games-reprosit-rio/`) e jogo 3D direto (`https://tomasrosario1.github.io/Games-reprosit-rio/web/versao-a/`).
- **Localmente no browser do PC:** reativado o servidor local (`web/servidor_local.ps1 8080`) em `http://127.0.0.1:8080/` (`http://127.0.0.1:8080/versao-a/` e `?touch=1`), também iniciável via `web/abrir_jogo.bat`.
- **Android (Emulador ou Telemóvel):** `android/abrir_emulador.bat` ou instalação de `android/dist/AlbumExperimental-Android.apk` (`65,87 MB`).

---

## 🗓️ 18 de Dezembro de 2026 (Parte 3) — Estimativa Real de Duração do Jogo (História Principal vs 100%)

### 📋 Análise técnica de tempo de jogo (`web/`)
- **Só História Principal (M1 → Mendigo VIP → M2 → M3 até ao Corte do Videoclip):**
  - *Ritmo rápido:* **~10 a 14 minutos** (M1 *Music Box* em Modo Fácil `60–90 s`, passo obrigatório do Mendigo `~1 min`, M2 *Elocuente 2.º Piso VIP* `~3–4,5 min` com concerto `60–150 s`, e M3 com perseguição automóvel `~421 m` até à Mata Nordeste).
  - *1.ª vez a jogar com calma:* **~15 a 22 minutos** *(+ duração do videoclip real quando o vídeo final for inserido).*
- **História + Side Quests + Easter Eggs:** **~25 a 35 minutos** (investigação completa à Casa do Mendigo c/ código `4105` e relíquias *YuriNR5*, Side Quest da Garagem, 10 cartazes QR e Rádio `107.9 FM`).
- **100% Completo (álbum todo desbloqueado):** **~45 a 60 minutos** (todas as faixas nas 3 dificuldades no Piano / Elocuente).

---

## 🗓️ 18 de Dezembro de 2026 (Parte 2) — Nova Estrutura M1–M3, Elocuente em 2 Pisos VIP, Instagrams Reais c/ QR Patrocinado, YuriNR5 & Perseguição em Tempo Real à Mata (`web/` & `android/`)

### 🎮 O que mudou no jogo
- **Formação Real de «Ódio Puro no Meu Peito» & Instagrams Reais nos Cartazes QR:**
  - **4 Representantes + 1 YuriNR5:** `Nero Dancho` (`@nerodancho`, principal), `Santana` (`@santanaslimane`), `Delyk Desosa` (`@delykdesosa`), `DJ Samuka` e `YuriNR5` (*Covilhã / «Notas de 100» / «São Paulo» / «Pele & Osso»*).
  - **10 Cartazes QR Escaneáveis com Destaque Patrocinado:** **6 cartazes** em moldura dourada patrocinada para o grupo (`https://www.instagram.com/odiopuronomeupeito/`), **2** para `Nero Dancho` (`@nerodancho`), **1** para `Delyk Desosa` (`@delykdesosa`) e **1** para `Santana` (`@santanaslimane`).
- **Nova História Principal em 3 Missões (M1 → M2 → M3):**
  - **M1 · Primeira Noite · Music Box (`€200` · `A → T → M`):** conhecido à porta de casa manda falar com o **Manager** na **Tasca do Cais** (bar só de copos) e depois estreia ao vivo no **novo palco do Bar «Music Box»** com o minijogo de 5 pistas bloqueado em **Modo Fácil**.
  - **M2 · Festa VIP · «Elocuente» em 2 Pisos (`€350` · `? Obrigatório → T → E`):** exige primeiro fazer a ajuda inicial da Side Quest do **Mendigo** para ganhar a **Pulseira VIP**. Volta-se ao Manager na Tasca do Cais, passa-se pelo **Segurança do «Elocuente»** (que inicialmente não reconhece o grupo antes de deixar entrar), sobe-se ao **novo 2.º Piso VIP do «Elocuente»** (escadas luminosas, cordão VIP, luzes, 8 dançarinos extra, banda completa em palco e bar VIP a €0) e vê-se de relance o **Homem de Cabeça de Porco** num relâmpago momentos antes de tocar!
  - **M3 · A Fuga do Porco · Rumo à Mata (`€750` · `H → T → F`):** todo o grupo junta-se à porta de casa, vão todos juntos de carro até à Tasca do Cais (bar completamente vazio por dentro), apanham o **Manager de Cabeça de Porco** a correr com o dinheiro para um carro preto, perseguem-no em **tempo real pela estrada até à Mata Nordeste** e termina numa cutscene do grupo a correr mata adentro, cortando para o ecrã do **Videoclip (em produção)**.
- **Side Quest «Casa do Mendigo» (Criativo YuriNR5) & Side Quest da Garagem:**
  - Parede de investigação atualizada com **Santana, Nero Dancho, Delyk Desosa, DJ Samuka e YuriNR5**, mais **notas de `100€ NR5` espalhadas**, capa/vinil **`PELE & OSSO · G-$TAR`** e placa **`SÃO PAULO · COVILHÃ ✈ LISBOA · NR5`** examináveis dentro do quarto.
  - Antiga missão da **Garagem do Videoclip** preservada como Side Quest opcional (`+€400`), mantendo também a reparação automóvel por `€`.
- **Correção de Nome:** **«Elecuente»** renomeado para **«Elocuente»** em todos os letreiros, menus, diálogos e HUD.

### 💻 O que aconteceu no código
- **`web/shared/missions_data.js` & `web/versao-a/mission_runtime.js`:** reescritos `BAND_MEMBERS`, `ARTIST_INSTAGRAMS`, `GARAGE_SIDE_QUEST`, M1..M3 com estados `wait_beggar`, `talk_manager`, `talk_bouncer`, `drive_to_manager` e `chase_to_forest`.
- **`web/versao-a/interiors.js`, `game_a.js` & `world_npcs.js`:** adicionado palco ao vivo no `Music Box`, **2.º andar completo** com escadaria néon no `Elocuente` + bloqueio de cordão VIP em `getFloorHeightAt`, interior de `beggar_house` enriquecido com objetos *YuriNR5*, e esvaziamento automático da `tasca` na M3.
- **`web/shared/rhythm_5lane.js`:** suporte a `mode: "musicbox"` e `lockedDifficulty: "facil"` para a M1.
- **`web/versao-a/story_expansion.js`, `ui_shell.js` & `game_ui.css`:** gerador QR ponderado por conta, passageiros do grupo no carro na M3, carro de fuga real do Manager com Cabeça de Porco nos `CHASE_WAYPOINTS` até à Mata, e overlay `#videoclip-cut-overlay`.
- **`android/dist/AlbumExperimental-Android.apk`:** recompilado localmente.

---

## 🗓️ 18 de Dezembro de 2026 — Expansão Completa de História (M1–M5), Side Quest «Casa do Mendigo», Máscara de Porco, Rádio 107.9 FM & Cartazes QR (`web/` & `android/`)

### 🎮 O que mudou no jogo
- **Side Quest em 3 Fases («Casa do Mendigo»):**
  - **Ajuda Inicial & Festa VIP na Pensão Amor:** ao ajudar o mendigo na Pink Street (`?` ciano no radar), recebes uma **Pulseira VIP** que ativa luzes de festa, dançarinos extra e **bebidas a €0** ao balcão da **Pensão Amor**.
  - **Vigia de Carro na Av. Ribeira das Naus:** segues o rasto do mendigo dentro de um carro (`[F]`) perto do N.º 31 até o apanhares a deixar cair o papel com o código **`4105`** à entrada da casa escondida.
  - **Casa do Mendigo (`N.º 31` · Teclado Numérico + Parede de Investigação):** destrancas a porta com o código **`4105`** num teclado tátil/teclado para entrar num interior semi-vazio e desarrumado (mesas tombadas, cadeiras viradas, comida fora do sítio, rádio portátil e recompensa final `+€250`) com uma **Parede de Investigação** completa contra a banda **«Ódio Puro no Meu Peito»** ligando os **4 representantes (`Nero Dancho`, `Tiago «Riffs» Silva`, `Duarte «Grave» Mendes`, `Kiko «Bombo» Ferreira`) + 1 (`Yuri NR5`)** à **Máscara de Porco da Label**.
- **Missões Principais Expandidas (M1 → M5):**
  - **M2 · Estreia na Elecuente (com o Grupo):** toda a banda (`4 + 1 Yuri NR5`) sobe ao palco durante o espetáculo.
  - **M4 · O Dinheiro da Label (`€500` · `L` → `B`):** confronta o Executivo da Label na Travessa de São Paulo para recuperar o saco de dinheiro roubado da bilheteira, com **clarão de relâmpago revelando em flash a Máscara de Porco 3D**.
  - **M5 · Final na Mata · Começo do Videoclip (`€750` · `V` → `F`):** reencontro com a banda completa à entrada da **Mata Nordeste**, subida até à clareira iluminada para gravar o videoclip e revelação final do **Executivo com máscara de porco** à espreita entre as árvores durante o relâmpago de encerramento.
- **Easter Eggs (Rádio Pirata + 8 Cartazes QR do Instagram):**
  - **107.9 FM · Rádio Pirata:** nova estação offline no rádio dos carros (`[R]`) e no rádio portátil da Casa do Mendigo a tocar diretamente as faixas da banda.
  - **8 Cartazes com QR Code Real Escaneável:** espalhados por pontos-chave da Pink Street ao Cais e Mata Nordeste com QR Code offline em alta definição para o Instagram do artista (`ARTIST_INSTAGRAM` em `web/shared/missions_data.js`, editável em 1 linha).

### 💻 O que aconteceu no código
- **`web/shared/missions_data.js`:** adicionados `BAND_MEMBERS`, `ARTIST_INSTAGRAM`, `BEGGAR_SIDE_QUEST` (`code: "4105"`, posições, 3 cutscenes), M4 (*O Dinheiro da Label*) e M5 (*Final na Mata · Começo do Videoclip*).
- **`web/versao-a/story_expansion.js` (novo módulo):** gerador QR Code *ISO/IEC 18004* offline puro-JS (ECC-L Reed-Solomon GF(256) + máscaras BCH), 8 mupis de cartaz QR com `polygonOffset` anti-z-fighting, máscara de porco 3D, NPCs de história autónomos (`storyEntities`), festa VIP Pensão Amor e máquina de estados de vigia/código/parede.
- **`web/versao-a/interiors.js`, `cutscenes.js`, `mission_runtime.js`, `world_npcs.js`, `game_a.js`, `index.html`:** construído interior isolado `beggar_house` a `Y = 60.0` (sem conflito de colisão com a rua), portal N.º 31 condicionado ao desbloqueio, relâmpagos em cutscenes (`pigFlash`), drinks €0 com pulseira na Pensão Amor, elevação da Mata Nordeste para NPCs e áudio outdoor acima de `Y = 3`.
- **`web/shared/ui_shell.js`, `game_ui.css`, `audio_engine.js`:** adicionados `#keypad-modal`, `#qr-poster-modal`, `#stakeout-hud`, `#lightning-flash-overlay`, marcador `?` ciano no radar/mapa, 7.ª estação `107.9 FM`, `playThunderFlash()` e `playKeypadBeep()`.
- **`android/dist/AlbumExperimental-Android.apk`:** recompilado localmente com sucesso (`65,87 MB`).

---

## 🗓️ 17 de Dezembro de 2026 (Parte 1) — Plano Completo de Otimização de FPS e Carregamento para Telemóvel por Departamento

### 💻 Gargalos reais identificados no código e nos modelos `.glb`
- **Carros & Tráfego (`web/assets/vehicles/`, `car_physics_fx.js`, `game_a.js`):** `monza_sle_84.glb` (`1,16 MB`) tem **`36.562` triângulos** (`10` malhas, `9` materiais — 15× mais pesado que `car_blender.glb` com `2.344` tris); `car_blender.glb` (`2,17 MB`) tem **`36` malhas separadas** e **`28` imagens embutidas**; `car_physics_fx.js` usa `64` malhas, `21` `MeshStandardMaterial` e `9` `castShadow = true`. Soluções: decimar Monza (`~3.000–4.500` tris), fundir/atlas no táxi (`2–3` malhas, `1–2` texturas), *blob shadow* plana no telemóvel e *culling* de frota ativa.
- **Personagens & NPCs (`web/assets/characters/`, `world_npcs.js`, `game_a.js`):** os 20 `person_00..19.glb` (`14,23 MB`) duplicam todos os **`11` clips de animação** dentro de cada ficheiro (`personagem_m_andar.glb` tem `2.106` tris em só `240 KB`), e `createHumanInstance()` clona o material por cada NPC + ativa `castShadow = true`. Soluções: extrair animações partilhadas (`~14,96 MB → ~5 MB`), partilhar `20` materiais por `modelId`, LOD de `mixer.update` e *culling* a `> 65m`.
- **Postes, Difração & Props (`destructible_props.js`, `light_glare.js`):** `createModularLampPost()` cria **`7` `THREE.Mesh` + `castShadow = true` + `2` `THREE.Sprite`** por cada poste intacto, e `light_glare.js` deixa `opacity = 0` sem desligar `visible = false` acima de `85m`. Soluções: desenhar postes intactos em `InstancedMesh` (e instanciar o poste destrutível só ao bater) + desligar `.visible = false` quando fora de alcance.
- **Cidade, Interiores, Renderizador & Áudio:** converter mobiliário repetitivo de `pink_street_masterplan.js` (`133` malhas, `75` `MeshStandardMaterial`, `27` `castShadow`), reduzir PBR `1024×1024` dos interiores para `512×512` (`63,98 MB → ~16 MB` VRAM), desligar CSS `canvas.style.filter` no telemóvel (`filters_20.js`), limitar `UIShell.drawRadar` a 15–20 Hz, pré-calcular batidas JSON em `rhythm_5lane.js` (`-60–85 MB` pico RAM), excluir CSVs LiDAR do APK (`-6,14 MB`) e recomprimir músicas (`-15 a -19 MB`).

---

## 🗓️ 16 de Dezembro de 2026 (Parte 22) — Auditoria Completa de MB por Cena (Disco, VRAM, RAM), Tempos no Telemóvel e Tabela Antes/Depois

### 💻 Medições exatas por zona, cena e minijogo
- **Menu Inicial:** capa wide `127 KB` (`6,78 MB` VRAM) ou capa padrão `66,3 KB` (`3,98 MB` VRAM) + fontes (`1,86 MB`); tempo estimado no telemóvel `~0,4–1,0 s` (APK) / `~1,0–2,0 s` (4G/Wi-Fi).
- **Cidade (`pink_street_masterplan.js`):** `pink_street_osm.json` (`0,04 MB`) + `2` texturas (`240,3 KB` disco / `1,33 MB` VRAM) + `93` edifícios procedurais + `13` `InstancedMesh` + `16` `CanvasTexture` (~`6–12 MB` VRAM procedural); transição pela porta fixa em `1,25 s`.
- **Interiores (`interiors.js` — `32` texturas únicas = `2,58 MB` disco → `63,98 MB` GPU VRAM devido às texturas PBR `1024×1024` a `5,33 MB` cada):**
  - *Casa de Nero completa (`hero_house`):* `51` malhas, `9` `PointLight`, `20` texturas (`1,45 MB` disco / `45,32 MB` VRAM); só *1.º Direito + Quarto*: `35` malhas, `6` `PointLight`, `3` texturas próprias (`172,7 KB` disco / `4,00 MB` VRAM).
  - *Bar Music Box:* `4` malhas base, `2` `PointLight`, `8` texturas (`0,65 MB` disco / `18,66 MB` VRAM).
  - *Discoteca Elecuente:* `22` malhas, `2` `PointLight` + holofotes + 14 dançarinos, `5` texturas (`0,30 MB` disco / `9,33 MB` VRAM).
  - *Garagem do Videoclip:* `12` malhas, `6` texturas (`0,62 MB` disco / `8,66 MB` VRAM).
  - *Tasca do Cais:* `7` malhas, `3` `PointLight`, `2` texturas (`0,22 MB` disco / `3,33 MB` VRAM).
  - *Pensão Amor:* `26` malhas, `3` `PointLight`, `2` texturas (`0,22 MB` disco / `3,33 MB` VRAM).
- **Jogo da Música (`rhythm_5lane.js`):** faixa escolhida `3,51–6,10 MB` (ou demos `0,19–0,21 MB`), pico temporário em RAM durante `decodeAudioData()` de `~60–85 MB` PCM, `< 2 MB` GPU (`1` `CanvasTexture`) e `~0,8–2,5 s` (APK) / `~1,5–4,0 s` (Web) no telemóvel.
- **Comparação Antes vs Depois documentada:** músicas sob pedido (`~61 MB → ~16–18 MB` no arranque), cidade procedural (`~80–150 MB → 0,28 MB` disco), humanos em 2 fases (`14,23 MB → ~4,4 MB` no boot), templates clonados (`~40 MB → 14,23 MB`) e futuras otimizações (`512×512` PBR `-48 MB` VRAM, exclusão de CSVs LiDAR do APK `-6,14 MB`, recompressão áudio `-15 a -19 MB` e JSON de batidas `-60–85 MB` pico RAM).

---

## 🗓️ 16 de Dezembro de 2026 (Parte 21) — Explicação Técnica do Carregamento, Memória (Quarto vs Cidade) e Otimizações

### 💻 O que foi explicado sobre o funcionamento interno do jogo
- **Peso real do projeto (`67,82 MB` em `web/` / `65,82 MB` no `.apk`):**
  - `web/musicas/` (`33,12 MB`, 12 faixas) só é carregada **sob pedido** ao tocar músicas (`0 MB` no arranque).
  - `pink_street_hd.csv` (`4,87 MB`) e `pink_street_lidar.csv` (`1,27 MB`) servem apenas o visualizador `web/mapa-lidar/`; o jogo 3D lê somente `pink_street_osm.json` (`0,04 MB`).
  - Arranque inicial (`preloadAllRealModels()` em `web/versao-a/game_a.js`): descarrega código/fontes/texturas + `pink_street_osm.json` + protagonista (`personagem_m_andar.glb`) + **6 modelos humanos iniciais** + **4 veículos** (`~16–18 MB` para entrar rapidamente no apartamento); depois `loadRemainingHumansInBackground()` carrega os restantes **14 humanos** (`~10,2 MB`) em blocos de 4, totalizando `~26–28 MB` em disco de assets do jogo 3D.
- **Quarto/Apartamento (`hero_house`) vs Cidade (`exterior`) e táticas de poupança:**
  - *Streaming por local* (`setActiveLocation()` em `web/versao-a/interiors.js`): no quarto/apartamento, toda a cidade, luzes exteriores, chuva, veículos e os outros 4 interiores ficam invisíveis (`visible = false`) e a simulação dos carros pára (`if (activeLocation === "exterior") updateVehicles(...)`), reduzindo drasticamente o trabalho da GPU/CPU sem destruir a cena da RAM (mantendo portas instantâneas em `1,25 s`).
  - Outras táticas já implementadas: `SkeletonUtils.clone` com templates partilhados, `THREE.InstancedMesh` para centenas de árvores/arbustos/rochas, geometria urbana procedural a partir de `pink_street_osm.json` (`0,04 MB`), *pool* dinâmica de luzes próximas, corte de densidade do tráfego, controlo de `pixelRatio` / neblina (`scene.fog`) e caixa de sombras localizada (`-64..64`).

---

## 🗓️ 16 de Dezembro de 2026 (Parte 20) — Capa Panorâmica Adaptativa para Telemóveis (`menu_hero_lisboa_wide.jpg`) Sem Cortar a Cabeça (`web/` & `android/`)

### 🎮 O que mudou no jogo (Telemóveis)
- **Nova capa panorâmica (`21:9`, `1764×756`) para telemóveis sem alterar a imagem original:** o ficheiro original `web/assets/textures/menu_hero_lisboa.jpg` (`1024×765`, `4:3`) manteve-se **100% intocado** para PC e orientação vertical, tendo sido criada uma versão alargada fiel (`web/assets/textures/menu_hero_lisboa_wide.jpg`) que prolonga a largura da neblina e do cenário de Lisboa para a direita.
- **Cabeça, mãos e Lisboa 100% visíveis em ecrãs largos:** no emulador Android (confirmado visualmente por captura de ecrã), toda a cabeça/rosto, as duas mãos a ajustar o punho, as colinas de Lisboa, a Ponte 25 de Abril, o Cristo Rei e o título *«Ódio Puro no Meu Peito»* cabem integralmente sem cortes.

### 💻 O que aconteceu no código
- **`web/assets/textures/menu_hero_lisboa_wide.jpg`:** gerada versão panorâmica `1764×756` (`2.333:1`, `127 KB`) mantendo a ilustração original intacta e prolongando suavemente a neblina ribeirinha para a direita.
- **`web/index.html`:** adicionado seletor dinâmico `syncHeroArtForPhone()` (ativo apenas em `mobile-adaptive` nos eventos `DOMContentLoaded`, `resize` e `orientationchange`) para carregar `menu_hero_lisboa_wide.jpg?v=1` quando a proporção do ecrã for `>= 1.5` e `menu_hero_lisboa.jpg?v=6` em retrato; PC Desktop mantém sempre `menu_hero_lisboa.jpg?v=6`.
- **APK (`android/dist/AlbumExperimental-Android.apk`):** recompilado (`65,82 MB`), reinstalado em `emulator-5554` (`Success`) e verificado visualmente.

---

## 🗓️ 16 de Dezembro de 2026 (Parte 19) — HUD e Menus 100% Adaptativos em Todos os Telemóveis (Android & iPhone, Sem Moldura 4:3) (`web/` & `android/`)

### 🎮 O que mudou no jogo (Android & iPhone)
- **Fim da moldura `4:3` de TV antiga em todos os telemóveis:** o menu principal, ecrãs de opções/músicas/saída, barra de carregamento, HUD em jogo, loja, ecrã de pausa, modo ritmo e controlos táteis preenchem agora **100% do ecrã** (`100dvw × 100dvh`) tanto em **Android** (incluindo Android Emulator e WebView) como em **iPhone / iPadOS** (incluindo modo retrato ou horizontal e `?touch=1`), mantendo o PC Desktop 100% intacto em `4:3`.
- **Respeito por *notch*, Dynamic Island e barras do sistema (`safe-area-inset-*`):** HUD, radar, barra de pausa, botões táteis e separadores deslizantes adaptam-se automaticamente às margens seguras de cada ecrã, com escala automática em telemóveis compactos e grelha de coluna única em ecrãs estreitos.

### 💻 O que aconteceu no código
- **`web/index.html` & `web/versao-a/index.html`:** adicionada deteção síncrona inicial (`mobile-adaptive`) cobrindo Android, iPhone, iPad (`MacIntel` tátil), WebView nativo e `?touch=1`, suporte a `100dvh` / `env(safe-area-inset-*)`, ajuste do logótipo/barra inferior em ecrãs largos ou verticais e atualização dos *cache-busters* (`game_ui.css?v=62`, `touch_controls.js?v=3`).
- **`web/shared/touch_controls.js` & `web/shared/game_ui.css`:** adicionada deteção de iPadOS desktop-mode (`isTouchDevice()`), classe `mobile-adaptive`, override total de `#viewport-4x3` (sobrepondo `.vp-mode-*`) e bloco completo de layout adaptativo para HUD, controlos táteis, `#pause-modal`, `#shop-modal`, `#editor-pin-page` e `#rhythm-setup`.
- **APK (`android/dist/AlbumExperimental-Android.apk`):** recompilado (`65,69 MB`), reinstalado em `emulator-5554` (`Success`) e confirmado visualmente em ecrã inteiro sem barras `4:3`.

---

## 🗓️ 16 de Dezembro de 2026 (Parte 18) — Correção do MIME Type no WebView Android (HTML Renderizado Corretamente) (`android/`)

### 🎮 O que foi diagnosticado e resolvido
- **Ecrã com código HTML/CSS em texto simples no emulador:** ao abrir a app Android, o `WebViewAssetLoader` devolvia MIME types com `; charset=utf-8` diretamente no primeiro parâmetro de `WebResourceResponse`, o que faz o WebView rejeitar o MIME type e mostrar o HTML como texto simples.
- **Correção em `android/app/src/main/java/pt/odiopuro/albumexperimental/MainActivity.java`:** removidos os sufixos `; charset=utf-8` do mapa `MIME_TYPES` (`text/html`, `application/javascript`, `text/css`, `application/json`, `text/csv`) e passado `"UTF-8"` apenas para ficheiros de texto (`null` para binários).
- **Recompilado, reinstalado e verificado:** recompilado `android/dist/AlbumExperimental-Android.apk` (`65,69 MB`), reinstalado via `adb install -r` (`Success`) e confirmada visualmente por captura de ecrã no `emulator-5554` a interface do jogo renderizada normalmente (Menu e *Opções · Definições Gerais* em horizontal).

---

## 🗓️ 16 de Dezembro de 2026 (Parte 17) — Instalação Manual do Jogo no Emulador Já Aberto

### 🎮 O que foi diagnosticado e resolvido
- **Emulador aberto sem a app instalada:** o emulador oficial (`emulator-5554`) já estava aberto e arrancado no ecrã inicial do Android, mas `adb shell pm list packages pt.odiopuro` não devolvia a aplicação instalada.
- **Instalação e arranque direto via ADB:** instalado [android/dist/AlbumExperimental-Android.apk](android/dist/AlbumExperimental-Android.apk) através de `adb -s emulator-5554 install -r` (`Performing Streamed Install` → `Success`) e iniciada a atividade `pt.odiopuro.albumexperimental/.MainActivity`.

---

## 🗓️ 16 de Dezembro de 2026 (Parte 16) — Guia Prático para Abrir o Jogo no PC (Emulador Android & Browser)

### 🎮 Como abrir na prática (3 formas simples)
- **No Android Emulator oficial:** abrir a pasta `android\` e dar duplo clique em [android/abrir_emulador.bat](android/abrir_emulador.bat), aguardando 1–2 minutos até o Android arrancar e abrir automaticamente o jogo (ou tocar depois no ícone **Álbum Experimental** dentro do emulador).
- **No browser do PC:** abrir a pasta `web\` e dar duplo clique em [web/abrir_jogo.bat](web/abrir_jogo.bat) (deixar a janela preta aberta até mostrar `LISTENING_OK http://127.0.0.1:8080/`) e abrir `http://127.0.0.1:8080/versao-a/` (PC teclado/rato) ou `http://127.0.0.1:8080/versao-a/?touch=1` (controlos táteis).
- **Online sem instalar nada:** aceder diretamente a `https://tomasrosario1.github.io/Games-reprosit-rio/`.

---

## 🗓️ 16 de Dezembro de 2026 (Parte 15) — Instalação do Android Emulator Oficial & Scripts de Arranque (`android/`)

### 🎮 O que muda para testar no PC
- **Android Emulator oficial instalado e a correr o jogo (`AlbumExperimental_Phone`):**
  - Descarregado e instalado o emulador oficial Google (`emulator`) + imagem de sistema **Android 14 (`system-images;android-34;google_apis;x86_64`)** no SDK em `%LOCALAPPDATA%\Android\Sdk`.
  - Criado o telemóvel virtual **`AlbumExperimental_Phone`** em orientação horizontal (`landscape`), GPU ativada e `2048 MB` RAM, validado por `emulator.exe -accel-check` (`WHPX(10.0.26300) is installed and usable.`, `ACCEL_STATUS=OK`).
  - Arrancado o emulador, instalado `android/dist/AlbumExperimental-Android.apk` (`Success`) e iniciada a atividade `pt.odiopuro.albumexperimental/.MainActivity` diretamente no emulador (`13,24 GB` / `13562,2 MB` livres restantes em `C:\`).

### 💻 O que aconteceu no código e ferramentas (`android/`)
- **`android/instalar_e_abrir_emulador.ps1`:** script automático que verifica o JDK 17 e o SDK, aceita licenças, instala `emulator` e `system-images;android-34;google_apis;x86_64`, cria/configura o AVD `AlbumExperimental_Phone`, valida `emulator.exe -accel-check`, arranca o emulador e instala/abre `android/dist/AlbumExperimental-Android.apk`.
- **`android/abrir_emulador.bat`:** atalho de duplo clique para iniciar ou atualizar o emulador e abrir o `.apk`.
- **`android/ativar_aceleracao_emulador.bat`:** utilitário opcional (*Executar como administrador*) para ativar `HypervisorPlatform` (`WHPX`) via `dism` caso seja necessário noutro PC.

---

## 🗓️ 16 de Dezembro de 2026 (Parte 14) — Guia Passo a Passo para Abrir o `.apk` (PC com Emulador, PC no Browser sem Emulador e Telemóvel Android) (`web/` & `android/`)

### 🎮 O que foi explicado ao jogador
- **Como abrir o ficheiro `android/dist/AlbumExperimental-Android.apk` (`65,54 MB`):**
  - **No Windows (PC):** o sistema não abre `.apk` nativamente com duplo clique — para executar o `.apk` diretamente no PC é necessário um emulador Android (ex.: *LDPlayer*, *BlueStacks* ou Android Emulator oficial após libertar algum espaço em `C:\`, atualmente com `7,97 GB` livres).
  - **No PC sem emulador:** abre-se o jogo diretamente no browser com o servidor local ativo ([web/servidor_local.ps1](web/servidor_local.ps1) na porta `8080`) em **`http://127.0.0.1:8080/versao-a/?touch=1`** + modo dispositivo (`F12` → `Ctrl + Shift + M`, orientação horizontal, `F5`).
  - **No telemóvel Android:** não precisa de emulador — basta transferir o `.apk` (USB, Google Drive, WhatsApp ou Telegram), abrir nos *Ficheiros* e permitir a instalação de fontes desconhecidas.

---

## 🗓️ 16 de Dezembro de 2026 (Parte 13) — Diagnóstico de Emulador Android & Simulação em Modo Telemóvel no PC (`web/` & `android/`)

### 🎮 O que muda na forma de testar no PC
- **Simulação imediata em modo telemóvel no PC (sem instalar nada, 0 MB):**
  - Servidor local reativado e mantido ativo após reinício do sistema em `http://127.0.0.1:8080/` ([web/servidor_local.ps1](web/servidor_local.ps1)), com guia de abertura em modo smartphone através de **`http://127.0.0.1:8080/versao-a/?touch=1`** (força `web/shared/touch_controls.js` com joystick, câmara tátil, pedais e botões de ação) em conjunto com o **Simulador de Dispositivo do Browser (`F12` → `Ctrl + Shift + M`)** em orientação horizontal + recarga (`F5`).
  - Também disponível dentro do jogo em **Pausa → Controlos → Telefone → Modo Tátil (*Automático / Sempre Ligado / Desligado*)**.

### 💻 O que foi verificado no sistema
- **Estado de emuladores & Android SDK:** confirmado em `%LOCALAPPDATA%\Android\Sdk` apenas o SDK mínimo (`build-tools`, `cmdline-tools`, `licenses`, `platform-tools`, `platforms`), sem módulo `emulator` nem `system-images`, e sem *BlueStacks*, *LDPlayer*, *Nox* ou *MEmu* instalados; o ficheiro `android/dist/AlbumExperimental-Android.apk` (`65,54 MB`) permanece gerado localmente.
- **Espaço livre em disco (`C:\`):** verificados **`7,97 GB` (`8158,1 MB`) livres** num total de `475,4 GB` (sem outra partição), sendo necessário libertar algum espaço caso se opte por instalar um emulador Android completo com imagem de sistema x86_64.

---

## 🗓️ 16 de Dezembro de 2026 (Parte 12) — Acesso Direto à Mata Nordeste (Remoção dos 2 Prédios `hg_39` & `hg_43`) (`web/`)

### 🎮 O que mudou dentro do jogo
- **Entrada aberta da estrada diretamente para a Mata & Vale Nordeste:**
  - Removidos os 2 prédios (`hg_39` / *NE-2* e `hg_43` / *NE-3*) que fechavam a berma da estrada em frente ao Pátio Nordeste (`X = 241.0, Z = -120.3`).
  - O solo arborizado, a orla de árvores, o trilho largo de terra batida (`11 m`) e a mancha verde no minimapa/mapa estendem-se agora mesmo até ao lancil da estrada, permitindo entrar a pé ou de carro diretamente da via para dentro da mata e subir pela encosta (`Mata & Vale Nordeste`).

### 💻 O que aconteceu no código
- **`web/shared/pink_street_masterplan.js`:** removidos `hg_39` e `hg_43` de `BUILDINGS`, `isPedFrontDoor` e `extraRoadFronts`; avançados `forestStartU` e `FOREST_VALLEY_POLY` até `u = -45.2` (face exterior da estrada junto ao cruzamento `243.45, -123.23`), recuado o início do trilho para `u = -45.2` e alargado o alcance dos colisores de troncos para `du < 180`.
- **`web/versao-a/game_a.js` & `web/versao-a/index.html`:** alargados os limites jogáveis em `resolveCollisions` dentro da Mata Nordeste (`inForestAccess` até `X = 510, Z = -360`), adicionada a zona `"Mata & Vale Nordeste"` no HUD, e atualizados os *cache-busters* (`pink_street_masterplan.js?v=25`, `game_a.js?v=94`).

---

## 🗓️ 16 de Dezembro de 2026 (Parte 11) — Mata Densa & Vale Alto Arborizado a Nordeste do Pátio (`web/`)

### 🎮 O que mudou dentro do jogo
- **Começo da Mata logo atrás das casas do Pátio Nordeste (`hg_46`, `hg_39`, `hg_43`, `hg_44`, `hg_45`):**
  - Ao sair do Pátio Nordeste rumo às casas em frente de `X = 207.7, Z = -97.7`, estende-se agora imediatamente para lá das fachadas o começo de uma mata densa com árvore de folha larga (cartões cruzados 3D com `arbaro_tree_broad_leaved.png`), pinheiros altos de 3 camadas, sobreiros/carvalhos, arbustos rasteiros e rochas graníticas.
- **Vale alto que sobe em mata visível acima dos telhados:**
  - Terreno esculpido que sobe desde a cota da cidade (`y = 0 m`) até `y ≈ 64 m` ao centro do vale e `y ≈ 115–122 m` nas cristas laterais, rasgado por um trilho térreo sinuoso e com árvores de `12–26 m` visíveis por cima dos prédios.
  - A cota do chão da encosta inferior é totalmente caminhável e conduzível (a pé e de carro), com colisão nos troncos da zona explorável e silhueta verde desenhada tanto no minimapa como no mapa de pausa.

### 💻 O que aconteceu no código
- **`web/shared/pink_street_masterplan.js`:** adicionados os sistemas `forestUV`, `forestXZ`, `forestStartU`, `getForestTerrainY`, `FOREST_VALLEY_POLY`, `makeForestGroundTexture`, `makeCrossedTreeCardGeometry` e `buildNortheastForestValley` (terreno `54×48` com cores por vértice + 3 arquétipos em `InstancedMesh` + arbustos + rochas + colisores de tronco), ajustada a muralha costeira Este e o fecho norte para se fundirem no vale sem costuras.
- **`web/versao-a/game_a.js`, `web/shared/ui_shell.js` & `web/versao-a/index.html`:** integrada `masterplanGetForestY` em `getCarGroundY` e `getFloorHeightAt`, desenhado `FOREST_VALLEY_POLY` em `drawBigMap` e `drawRadar`, e atualizados os *cache-busters* (`pink_street_masterplan.js?v=24`, `ui_shell.js?v=74`, `game_a.js?v=93`).

---

## 🗓️ 16 de Dezembro de 2026 (Parte 10) — Ranhura Exclusiva de Objetos no HUD, «Cerveja/Fino» & Ícones Preto-e-Branco de Bebidas (`web/`)

### 🎮 O que mudou dentro do jogo
- **Ranhura do HUD exclusiva para objetos equipados (sem carro/volante):**
  - Removido o ícone `🚗` (*Volante / Carro*) da caixa do canto superior direito: os veículos não são objetos, pelo que ao entrar num carro a ranhura mantém o **Punho** normal (ou o objeto/bebida que tiveres selecionado na mão).
- **Todas as bebidas do bar com ícones monocromáticos preto-e-branco + unificação `Cerveja/Fino`:**
  - Unificadas as opções *Imperial* e *Fino* dos balcões e roulottes numa única entrada **`Cerveja/Fino`** (`€2`).
  - Criados **17 ícones vetoriais SVG em estilo stencil preto-e-branco (`#000000` e `#e3e5e1`)** a condizer exatamente com o punho (`hud_punho.png`), cobrindo **todas as 9 bebidas do bar** (*Cerveja/Fino*, *Água com Gás*, *Ginjinha*, *Cidra*, *Shot de Bagaço*, *Vinho da Casa*, *Cerveja Preta*, *Gin Tónico*, *Whisky Novo*), além das **4 comidas de roulotte** (*Fartura*, *Bifana*, *Cachorro*, *Prego*) e **4 artigos de esquina**.
  - **Usar & alternar objetos na mão:** ao comprar num bar ou roulotte, o artigo aparece diretamente na ranhura do HUD com contador de quantidade; podes usar/beber com **Clique Esquerdo** (a pé) ou **`[G]`**, e alternar entre o Punho e os objetos comprados com **`[Q]`** ou clicando na própria caixa.

### 💻 O que aconteceu no código
- **`web/assets/textures/icons/*.svg`:** adicionados 17 ícones SVG monocromáticos com moldura arredondada e traço pesado a condizer com `hud_punho.png`.
- **`web/versao-a/mission_runtime.js`:** criada a entrada unificada `cerveja_fino` (`"Cerveja/Fino"`), associados os `icon` a `DRINK_CATALOG`, `FOOD_ROULOTTE_CATALOG` e `DEALER_CATALOG`, implementados `syncEquippedHUD`, `addItemToInventory`, `cycleEquippedItem`, `useEquippedItem` e persistência em `saveGame`/`loadSavedGame`.
- **`web/shared/ui_shell.js`, `web/shared/game_ui.css`, `web/versao-a/game_a.js`, `world_npcs.js` & `index.html`:** removidos os desvios para `🚗` / `"Volante"` / `"Carro"` em `setPostureState` e `game_a.js`, adicionado `UIShell.setEquippedItem`, suporte a ícones e `.hud-item-qty` no HUD e no balcão `.shop-item-icon`, ligações `[Q]` / `[G]` / clique na caixa e *cache-busters* atualizados (`game_ui.css?v=61`, `ui_shell.js?v=73`, `mission_runtime.js?v=4`, `world_npcs.js?v=2`, `game_a.js?v=92`).

---

## 🗓️ 16 de Dezembro de 2026 (Parte 9) — Correção de Rodas, Cavas & Piscas em Toda a Frota Automóvel (`web/`)

### 🎮 O que mudou dentro do jogo
- **Monza SL/E 84 (`monza_sle_84.glb`):**
  - Corrigidas as rodas dianteiras e traseiras que estavam afundadas/enterradas dentro das cavas e deixavam vestígios metálicos no interior — os 4 pneus e jantes ficam agora alinhados exatamente à face exterior dos guarda-lamas com largura e centragem simétricas por eixo.
  - Removido o bloco interno do motor que invadia a zona das cavas das rodas dianteiras.
- **Piscas de canto colados ao chassi (toda a frota):**
  - Corrigidos os 4 piscas âmbar dianteiros e traseiros que flutuavam fora dos para-choques/cantos (causados pelo cálculo a partir dos espelhos retrovisores). Passam a encostar com precisão à superfície real da carroçaria de cada veículo, ligeiramente mais esguios e integrados no para-choques.
- **Auditoria completa às restantes 8 classes de veículos:**
  - **Táxi de Lisboa (`car_blender.glb`), Sedan (`car.gltf`) e Hatchback (`car_hatchback.gltf`):** removida a folga lateral das rodas baseada nos espelhos retrovisores (no Táxi as rodas saíam 11 cm fora do guarda-lamas) e ajustada a posição do condutor dentro da cabine pela largura real da carroçaria.
  - **Compacto, Carrinha, SUV, Pickup e Polícia PSP (modelos esculpidos):** substituídos os painéis laterais fechados por guarda-lamas e painéis traseiros com **cava de roda real recortada**, forra escura e friso exterior, alinhando as 4 rodas ao interior da cava sem sobreposições ao virar.

### 💻 O que aconteceu no código
- **`web/shared/car_physics_fx.js` & `web/versao-a/index.html`:** adicionada `computeBodyHalfWidth` (medição real da largura do chassi sem espelhos), criada `buildArchedSidePanel` em `buildSculptedCarModel` com recorte de cava para os 5 carros esculpidos (`wheelTrackX = hw - prof.wheelW * 0.50 - 0.015`), melhorada a extração `rigWheelsForModelCar` com `tightGroundBoxes` / `fullTireBoxes` / `qMinAbsX` e alinhamento simétrico por eixo (`axleOuterX`), estreitado `addHiddenMechanicalCore` à entrevia das rodas (`frontInnerWheelX`), implementado `probeCorner` por *raycast* na malha real dos carros `.glb`/`.gltf` para os piscas de canto em `initCarDynamicState`, e atualizado o cache-buster para `car_physics_fx.js?v=19`.

---

## 🗓️ 16 de Dezembro de 2026 (Parte 8) — Sombras Reais em Todos os Objetos & Postes de Luz nos Dois Lados das Ruas (`web/`)

### 🎮 O que mudou dentro do jogo
- **Sombras reais em toda a cidade (ativadas por padrão no perfil `Médio`):**
  - Edifícios, carros (Monza, Táxis, Sedans, PSP, etc.), personagem/NPCs, postes de luz, semáforos, pinos anti-carro, guarda-chuvas da Pink Street, bancos ribeirinhos, parapeitos e colunas do Cais das Colunas passaram a projetar e receber sombras reais no chão e nas estradas.
  - A câmara de sombras (`moonLight`) acompanha dinamicamente o jogador pela cidade em passos quantizados de `2m` com frustum de `128×128m`, evitando sombras cintilantes ao andar ou conduzir.
- **Rede de postes de iluminação nos dois lados das ruas de X em X metros:**
  - Todas as estradas principais e a Av. Ribeira das Naus passaram a ter postes dos **dois lados** sobre os passeios/piais espaçados de **`26 em 26 metros`** com o braço luminoso virado perpendicularmente para o asfalto.
  - A **Pink Street** e as travessas amarelas passaram a ter postes alternados junto às fachadas a cada **`22–28 m`** (sem tapar os 3 carros nem portas), e o **Passadiço Ribeirinho** passou a ter postes a cada **`32 m`** virados ao Cais.
  - Os `6` postes mais próximos do jogador emitem luz dinâmica de sódio quente (`#ffc470`) no asfalto através do pool de luzes.

### 💻 O que aconteceu no código
- **`web/shared/destructible_props.js`:** suporte a `rotY` na cabeça/braço dos postes sem alterar o pivô de impacto, e `castShadow`/`receiveShadow` completos nos postes de iluminação e semáforos.
- **`web/shared/pink_street_masterplan.js`:** `castShadow = true` nos edifícios e mobiliário urbano, gerador automático `trySpawnLamp` / `canPlaceLamp` (anti-edifício, anti-faixa, anti-cruzamento, anti-porta, anti-semáforo e anti-sobreposição) e retorno de `lampPositions`.
- **`web/versao-a/game_a.js`, `web/shared/ui_shell.js` & `index.html`:** sombras ativadas em `createVehicleEntity`, pool dinâmico alargado para `6` luzes com todos os `lampPositions` integrados em `exteriorLights`, seguimento quantizado da `moonLight`, perfil `Médio`/`DEFAULT_GFX` atualizado para `shadowQuality: "med"` (`perfV3`), e cache-busters (`destructible_props.js?v=4`, `pink_street_masterplan.js?v=23`, `ui_shell.js?v=72`, `game_a.js?v=91`).

---

## 🗓️ 16 de Dezembro de 2026 (Parte 7) — Correção do Buraco no 1.º Andar da Casa de Nero (N.º 14) & Teto da Tasca do Cais (`web/`)

### 🎮 O que mudou dentro do jogo
- **Casa de Nero (N.º 14) sem buraco no 1.º andar vista da rua:** corrigido o vazio retangular acima do rés-do-chão (`X = -358.2, Z = 53.7`) causado pelo streaming de interiores — a fachada exterior do 1.º Direito passa a manter-se totalmente selada quando o jogador está na rua e volta a ceder lugar ao apartamento real ao entrar pela porta.
- **Tasca do Cais selada no exterior:** fechado também o teto exterior da esplanada/recorte da Tasca do Cais na vista exterior.

### 💻 O que aconteceu no código
- **`web/versao-a/interiors.js` & `web/versao-a/index.html`:** adicionados à `refs.exteriorShellGroup` o volume exterior do 1.º andar (`-30.0, 6.16, 14.04 + OZ` com `extLowerSideMat`) e o teto exterior da Tasca (`203.82, 4.30, 110.20`), e atualizado o cache-buster para `interiors.js?v=2`.

---

## 🗓️ 16 de Dezembro de 2026 (Parte 6) — Pré-Visualizações Visuais Antes / Depois nos Menus de Gráficos e Ecrã (`web/`)

### 🎮 O que mudou dentro do jogo
- **Exemplos visuais interativos dentro do próprio jogo (`Gráficos` e `Ecrã`):**
  - Ao passar o rato ou ajustar qualquer definição visual nos separadores **Gráficos** (16 opções) ou **Ecrã** (10 opções), o painel **Informação Visual** à direita mostra em tempo real um cenário da **Pink Street / Av. 24 de Julho / Rio Tejo**:
    - **Campo de Visão (FOV `50°–105°`):** progressão visual imediata ao abrir/fechar o ângulo da rua (com moldura tracejada de referência `60° Padrão`) + **diagrama geométrico top-down** do cone angular e equivalência real a objetivas (`50mm → 18mm`).
    - **Filtragem de Texturas (`1× / 4× / 8× / 16×`):** perspetiva rasa da calçada cor-de-rosa com marcadores `5m · 15m · 40m` comparando `1×` (borrado ao longe) vs `4× / 8× / 16×`.
    - **Suavização (AA) & Escala de Resolução (`50%–150%`):** comparação dividida com lupa de zoom sobre arestas diagonais e janelas.
    - **Reflexos & Água (`Baixa / Média / Alta`), Chuva Noturna & Limite de FPS (`30 / 60 / Ilimitado`):** pré-visualizações animadas em tempo real junto ao Rio Tejo / Ponte 25 de Abril, gotas na Pink Street e pistas de fluidez comparativa.
    - **Sombras, Qualidade Geral, Iluminação & Halos, Distância de Visão (`80m–320m`), Neblina, Tráfego (`20%–100%`), Raio de NPCs (`20m–100m`), Tamanho/Brilho do Ecrã, Radar, Mira, HUD, GPS e FPS:** todos com comparação visual **Antes / Depois** e secção explicativa **Na Vida Real**.

### 💻 O que aconteceu no código
- **`web/shared/settings_preview.js` (`window.SettingsPreview`):** novo módulo Canvas 2D offline (`360×196`) para renderizar as 26 pré-visualizações temáticas de Lisboa sem impacto durante o gameplay (`startPreviewLoop`/`stopPreviewLoop` correm apenas no menu para opções animadas).
- **`web/shared/ui_shell.js`, `web/shared/game_ui.css`, `web/versao-a/game_a.js` & `index.html`:** integração de `#gfx-preview-canvas`, `#ecra-preview-canvas`, blocos `Antes / Depois` e `Na Vida Real`, extensão do FOV até `105°` e atualização dos cache-busters (`settings_preview.js?v=1`, `game_ui.css?v=60`, `ui_shell.js?v=71`, `game_a.js?v=90`).

---

## 🗓️ 16 de Dezembro de 2026 (Parte 5) — Página Dedicada do Menu Editor & Deteção Automática de Estado (`web/`)

### 🎮 O que mudou dentro do jogo
- **Página dedicada para o `Menu Editor`:** no separador `Jogo`, o campo de código deixou de aparecer aberto ao lado da lista; ao clicar em **`Menu Editor`**, abre agora uma página dedicada em ecrã completo apenas com o essencial:
  - Em **Modo Jogador**: pede apenas o **Código** (`1234`) com botões **`Entrar`** e **`Sair`** (ou `ESC` para voltar ao menu).
  - Em **Modo Editor**: permite **`Sair do Modo Editor`** ou **`Voltar`**.
- **Sem botão/checkbox de guardar:** removidos por completo *"Guardar como Editor"* e a checkbox de memorização; o jogo **deteta e memoriza automaticamente** se o utilizador entrou ou saiu do Modo Editor ao reabrir.

### 💻 O que aconteceu no código
- **`web/shared/ui_shell.js` & `web/shared/game_ui.css`:** criação do overlay `#editor-pin-page` (`openEditorGate`, `closeEditorGate`), remoção de `#jogo-pane-pin`, `toggle-save-editor` e `#editor-pin-remember`, adição de `#jogo-player-desc` em `Jogo` (Modo Jogador), persistência automática em `album_exp_editor_saved_v1` (`"1"` / `"0"`) dentro de `setEditorMode`, e captura de `Escape` para fechar apenas `#editor-pin-page`.
- **`web/versao-a/mission_runtime.js` & `index.html`:** guarda ao restaurar `album_exp_save_v1` para respeitar a preferência `"0"` caso o utilizador tenha saído do Modo Editor, e cache-busters atualizados (`game_ui.css?v=59`, `ui_shell.js?v=70`, `mission_runtime.js?v=3`).

---

## 🗓️ 16 de Dezembro de 2026 (Parte 4) — Correção de Sobreposição no Ecrã & Painéis de Explicação à Direita nos Menus (`web/`)

### 🎮 O que mudou dentro do jogo
- **Fim da sobreposição de texto no separador `Ecrã`:** o texto explicativo à direita colidia com os valores (`4:3 Clássico`, `Desligado`, `100%`) por a coluna da esquerda ser demasiado estreita; o layout passou a usar 2 colunas proporcionais bem separadas e com linha divisória subtil à direita.
- **Painel de `Informação` unificado na maioria dos separadores do menu (`ESC`):**
  - **`Controlos`:** seleção de plataforma (`PC`, `Comando`, `Telefone`) numa barra limpa no topo, deixando espaço à direita para explicar cada ajuste (sensibilidade, zona morta, esquema, opacidade, etc.) e o perfil ativo.
  - **`Áudio`:** explicação à direita de cada controlo de som (*SFX*, *Música*, *Volume Geral*, *Saída Estéreo/Mono* e *Parar Música*).
  - **`Ecrã`:** explicação clara à direita em **Modo Jogador** e caixa compacta explicativa acima dos 22 filtros em **Modo Editor**.
  - **`Gráficos`:** cabeçalho com nome da opção selecionada e descrição completa à direita.
  - **`Jogo` & `Estatísticas`:** caixa de resumo por opção/categoria no topo do painel direito em `Jogo` e em `Estatísticas`.

### 💻 O que aconteceu no código
- **`web/shared/game_ui.css`:** criação de `.pm-opt-desc-layout` (`minmax(0, 1.32fr) minmax(210px, 0.88fr)` com `gap: 36px`), `.pm-row` flexível sem transbordo (`minmax(145px, 200px) minmax(0, 1fr)`), estilos `.pm-desc-kicker`, `.pm-desc-title`, `.pm-desc-sub`, `.pm-desc-compact`, barra `.ctrl-variant-bar` e ajuste de compatibilidade no `#pause-modal.editor-live`.
- **`web/shared/ui_shell.js` & `web/versao-a/index.html`:** aplicação do painel lateral em `#tab-controlos`, `#tab-audio`, `#tab-ecra`, `#tab-graficos`, `#tab-jogo` e `#tab-estatisticas`, helpers `updateTabDescForRow` e `updateJogoDesc`, sincronização ao entrar em cada separador em `switchPauseTab`, e cache-busters atualizados (`game_ui.css?v=58`, `ui_shell.js?v=69`).

---

## 🗓️ 16 de Dezembro de 2026 (Parte 3) — Variantes de Controlos para PC, Comando (Gamepad) e Telefone (Tátil) (`web/`)

### 🎮 O que mudou dentro do jogo
- **Separador `Controlos` redesenhado com 3 variantes dedicadas no menu de pausa (`ESC`):**
  - **`PC (Teclado e Rato)`:** sensibilidade do rato, inverter eixo Y/X, escolha de **Esquema de Teclas** (`Clássico WASD` ou `Setas + Teclado Num.`) — com suporte real de `Enter` para interagir e `Ctrl Dir.`/`Numpad0` para agachar no esquema de setas — e mapa completo das teclas (mantendo `F10` oculto em Modo Jogador).
  - **`Comando (Gamepad)`:** deteção ao vivo de comandos ligados por USB ou Bluetooth, ajuste de **Sensibilidade dos Analógicos**, **Zona Morta**, **Inverter Câmara (Y)**, **Esquema de Botões** (`Padrão`, `Alternativo` ou `Canhoto` que troca os analógicos), **Vibração** opcional em combate e mapa completo com terminologia neutra. Passa a ser possível jogar na Web com comando USB/Bluetooth (a pé, condução, rádio/buzina, pausa e modo de ritmo de 5 faixas).
  - **`Telefone (Tátil)`:** seleção de **Modo Tátil** (`Automático`, `Sempre Ligado`, `Desligado`), **Sensibilidade da Câmara**, **Direção ao Volante** (`Deslizar`, `Setas`, `Invertido`), **Tamanho dos Botões** (`Compacto`, `Normal`, `Grande`) e **Opacidade dos Botões**, além do guia completo de gestos e multi-toque — com atualização imediata em tempo real mesmo ao testar no PC ou telemóvel.

### 💻 O que aconteceu no código
- **`web/shared/ui_shell.js` & `web/shared/game_ui.css`:** novo seletor `#ctrl-cat-list` (`pc` / `comando` / `telefone`), painel `#ctrl-pane-pc`, `#ctrl-pane-comando` e `#ctrl-pane-telefone` com barras planas, mapeamentos dinâmicos (`renderControlKeymaps`), navegação via `Tab` entre variantes, listeners `gamepadconnected`/`gamepaddisconnected`, persistência em `album_exp_settings_v1` e variáveis CSS `--tc-scale` / `--tc-opacity` nos blocos táteis.
- **`web/shared/touch_controls.js`:** adição de `TouchControls.applyConfig(...)` e `applyVisualConfig()` para ligar/desligar dinamicamente o modo tátil, escalar a sensibilidade de câmara, ajustar tamanho/opacidade e alternar estilos de volante (`slide`, `buttons`, `inverted`).
- **`web/versao-a/game_a.js` & `web/versao-a/index.html`:** função `pollGamepadInput(dt)` no loop `animate` (com deadzone suave, perfis `standard`/`alt`/`southpaw`, vibração opcional e zero impacto quando não há comando ligado), suporte ao `pcLayout: "arrows"`, ligação direta ao `TouchControls.applyConfig` em `onGraphicsChange`, e atualização dos cache-busters (`game_ui.css?v=57`, `ui_shell.js?v=68`, `touch_controls.js?v=2`, `game_a.js?v=89`).

---

## 🗓️ 16 de Dezembro de 2026 (Parte 2) — Modo Jogador vs Modo Editor (Código `1234`), Ecrã (Tamanho & Brilho) e Gráficos Avançados Completos (`web/`)

### 🎮 O que mudou dentro do jogo
- **Separação Modo Jogador vs Modo Editor (`1234`) no Menu In-Game (`ESC`):**
  - O jogo arranca sempre em **Modo Jogador** (exceto se o utilizador ativar *"Guardar jogo como Editor"*, ficando gravado em `localStorage` e no auto-save `album_exp_save_v1` para reabrir diretamente como Editor).
  - Em **Modo Jogador**: o menu mostra `Mapa`, `Briefing`, `Estatísticas`, `Controlos`, `Áudio`, `Ecrã` (sem os 22 Filtros Visuais), `Gráficos` (sem `Barreiras Visíveis`) e `Jogo` apenas com **`Retomar Jogo`**, **`Menu Editor`** (pede o código **`1234`** e permite guardar como Editor) e **`Sair`** (regressa ao menu inicial).
  - Em **Modo Editor** (desbloqueado com `1234`): mantém todas as ferramentas avançadas — 22 Filtros Visuais em `Ecrã`, `Barreiras Visíveis`, Viagem Rápida (Teletransporte), Editor 3D (`Mini-Blender + IA` ao vivo `F10`), *Sítio de Testes*, opção *Guardar como Editor* e *Voltar a Modo Jogador*.
- **Novo Separador `Ecrã` (`Tamanho do Ecrã` + `Ecrã Cheio` + `Brilho do Ecrã`):** adicionados controlos de **Tamanho do Ecrã** (`4:3 Clássico`, `16:9 Panorâmico`, `Ecrã Inteiro`, `Compacto 85%`), **Ecrã Cheio** e **Brilho do Ecrã** (`60%–140%`) sobre o contentor principal sem conflito com filtros ou controlos táteis.
- **Separador `Gráficos` com Ajustes Avançados Completos:** adicionados **Qualidade Geral** (`Baixo / Médio / Alto / Ultra`), **Escala de Resolução**, **Qualidade de Sombras** (`Desligado / Baixa 512 / Média 1024 / Alta 2048`), **Filtragem de Texturas** (`1× / 4× / 8× / 16×`), **Suavização (AA)** (`Desligado / Suave / Nítido`), **Reflexos & Água**, **Iluminação & Halos**, **Distância de Visão**, **Densidade de Neblina**, **Campo de Visão (FOV `50°–90°`)**, **Densidade de Tráfego (`20%–100%`)**, **Raio de NPCs**, **Chuva Noturna**, **Limite de FPS (`30 / 60 / Ilimitado`)** e cálculo dinâmico de **Uso de Recursos (`MB`)**.

### 💻 O que aconteceu no código
- **`web/shared/ui_shell.js` & `web/shared/game_ui.css`:** controlo de visibilidade `.is-editor-mode`, painel de código `1234` (`#jogo-pane-pin`), modos de viewport `.vp-mode-*`, `--screen-brightness`, e lista com scroll `.pm-gfx-scroll` em Gráficos Avançados.
- **`web/versao-a/game_a.js`, `mission_runtime.js` & `index.html`:** ligação real ao WebGL/Three.js para sombras, anisotropia, anti-aliasing, reflexos/água, iluminação/exposição, neblina, FOV, densidade de tráfego AI e limite de FPS, persistência `editorMode` no `album_exp_save_v1` e atualização dos cache-busters (`game_ui.css?v=56`, `ui_shell.js?v=67`, `mission_runtime.js?v=2`, `game_a.js?v=88`).

---

## 🗓️ 16 de Dezembro de 2026 — Regra Permanente de Atualização do GitHub em Todas as Respostas & Guia de Teste no Telemóvel

### 💻 O que aconteceu no código e nas respostas
- **Regra permanente de sincronização documental (`AGENTS.md`, `web/PROJECT_CONTEXT.md`):** ficou definido que **após todas as respostas sem exceção** (incluindo explicações e respostas a perguntas), é registado um resumo datado em [NOVIDADES.md](NOVIDADES.md), atualizado o cabeçalho em [README.md](README.md), executado `tools/atualizar_novidades.ps1` e feito `commit` + `push` para `origin/main`.
- **Guia verificado para testar no telemóvel:** documentados os 3 caminhos ativos — instalação direta offline do `.apk` compilado localmente (`android/dist/AlbumExperimental-Android.apk`, `65,54 MB`), acesso via browser no Wi-Fi local (`http://192.168.128.92:8080/versao-a/` com o servidor ativo na porta `8080`) e versão publicada no GitHub Pages.

---

## 🗓️ 15 de Dezembro de 2026 (Parte 2) — Android APK Offline (Touch Completo + Three.js Local + GitHub Actions & Compilador Local)

### 🎮 O que mudou dentro do jogo
- **Controlos Táteis Completos para Android (`web/shared/touch_controls.js`, `game_ui.css` — Zero alteração no PC):**
  - Ativação automática exclusiva em dispositivos táteis, Android APK ou `?touch=1` (desktop mantém sempre 4:3 e sem sobreposição tátil).
  - **A pé:** joystick virtual analógico à esquerda com anel exterior de corrida, câmara livre por arraste na metade direita do ecrã e botões táteis em arco (`E` Interagir, `F` Entrar no Carro, `Soco`, `Saltar`, `Agachar` e `☰` Pausa).
  - **Ao volante:** zona deslizante de direção à esquerda + pedais `ACELERAR`, `TRAVAR / R`, `DRIFT`, `BUZINA H`, `RÁDIO R`, `SAIR F` e `E · REPARAR` na garagem, alternando automaticamente ao entrar e sair dos carros.
  - **Minijogo de 5 Pistas (Piano & Elecuente), Cutscenes & Menus:** 5 zonas táteis coloridas na base com **multi-toque real simultâneo** ligadas diretamente ao `handleKeyDown` em `rhythm_5lane.js`, botão `SALTAR CENA` nas cutscenes e toque direto nos menus de bares/roulottes/esquinas (`#shop-modal`).
- **Three.js r128 100% Offline (`web/shared/vendor/three/`):** guardados localmente `three.min.js`, `GLTFLoader.js`, `SkeletonUtils.js` e `OrbitControls.js` e removidos todos os CDNs em `versao-a/`, `sandbox/`, `mapa-3d/` e `mapa-lidar/` — o `.apk` arranca sem internet (apenas a rádio PT ao vivo utiliza rede, caindo suavemente para estática offline).

### 💻 O que aconteceu no código
- **Projeto Nativo Android WebView (`android/`):** adicionado wrapper Android (`compileSdk 34`, `minSdk 24`, Java 17) com `WebViewAssetLoader` local (`https://appassets.androidplatform.net/assets/web/index.html`), suporte ao botão físico Voltar, ecrã inteiro em paisagem e empacotamento direto da pasta `web/`.
- **Os 2 Métodos de Compilação do `.apk`:**
  - **GitHub Actions (`.github/workflows/build-android-apk.yml`):** gera `AlbumExperimental-Android-APK` nos *Artifacts* automaticamente sempre que houver alterações em `web/` ou `android/`.
  - **Compilação Local (`android/compilar_apk.ps1` + `android/compilar_apk.bat`):** usa o JDK 17 existente, instala apenas as *Android Command-Line Tools* (SDK 34 mínimo, sem Android Studio) + Gradle Wrapper 8.7 e gera `android/dist/AlbumExperimental-Android.apk`.

---

## 🗓️ 15 de Dezembro de 2026 — Auto-Save, Rádio Portuguesa, PSP 0–5 Estrelas, Economia de Rua/Bares, Reparação na Garagem, Som Espacial, Chuva Noturna & Modularização Web (`web/`)

### 🎮 O que mudou dentro do jogo
- **Auto-Save Automático & Economia de Rua / Bares (`mission_runtime.js`, `ui_shell.js`):** gravação automática em `localStorage` (`album_exp_save_v1`) com indicador discreto **GUARDADO** no canto superior direito após concluir cada missão, entrar/sair de edifícios, comprar ou reparar veículos; compras `[E]` aos balcões (*Music Box*, *Pensão Amor*, *Elecuente*, *Tasca do Cais*), nas roulottes do Passadiço e nos **2 contactos de esquina** exibindo **apenas nome e preço em €**.
- **Rádio Nacional nos Veículos (`[R]` — `audio_engine.js`, `game_a.js`):** alternância no volante entre *Desligado*, *Antena 1*, *Antena 3*, *Rádio Comercial*, *RFM* e *Amália FM (Fado)* com banner néon no topo e estado permanente no velocímetro.
- **Atenção da PSP (`0–5 ★`), Noite Permanente & Reações dos 6 Grupos (`world_npcs.js`, `frases_feitas.js`, `ui_shell.js`):** remoção integral de todos os relógios (o jogo mantém-se sempre de noite/nevoeiro); estrelas vermelhas abaixo do saldo `€`, perseguição de viaturas PSP (incluindo reforços a `3★`), detenção com coima e retorno à porta da *Casa de Nero*, dispersão de peões com buzina `[H]`, combate corpo-a-corpo real contra *Chungas* e reconhecimento espontâneo na rua após o concerto na *Elecuente*.
- **Soundscapes por Zona, Micro-Feedback & Chuva Noturna (`audio_engine.js`, `pink_street_masterplan.js`, `game_a.js`):** água do Tejo, gaivotas e buzina do Cacilheiro no Passadiço; murmúrio na Pink Street; grave abafado (low-pass) fora dos bares que abre no interior; abafamento no *1.º Direito*; tremor leve da câmara nos embates de carro, portas mecânicas, zumbido/campainha do elevador e estática de voz nas cutscenes; opção **Chuva Noturna** em `Gráficos` com gotas 3D e reflexo molhado no pavimento rosa e asfalto.
- **Reparação na Garagem, Piscas & Semáforos AI, Fachadas Anos 2000 & Interiores Povoados (`car_physics_fx.js`, `npc_traffic_ai.js`, `interiors.js`, `world_npcs.js`):** reparação de carros na *Garagem do Videoclip* por `€`, piscas amarelos nos carros AI (entradas no *Parque Sul*, curvas e 4 piscas em marcha-atrás) com semáforos síncronos de 18s nos 4 cruzamentos principais, 4 variantes de fachadas pombalinas em atlas 128×128 partilhado e empregados + clientes nas roulottes e bares.

### 💻 O que aconteceu no código
- **Modularização do Motor Principal (`web/versao-a/`):** `game_a.js` reduzido de `4.294` para `2.899` linhas ao extrair [interiors.js](web/versao-a/interiors.js), [cutscenes.js](web/versao-a/cutscenes.js), [mission_runtime.js](web/versao-a/mission_runtime.js) e [world_npcs.js](web/versao-a/world_npcs.js).
- **Limpeza & Peso Inicial:** removido o ficheiro órfão `pink_street_details.js` e comprimidas 12 texturas pesadas em `web/assets/textures/` (`10,64 MB → 5,86 MB`).

---

## 🗓️ 14 de Dezembro de 2026 — Menu In-Game Preto & Âmbar com Mapa Interativo, Fluxo Musical de 3 Ecrãs e Streaming por Local (`web/`)

### 🎮 O que mudou dentro do jogo
- **Menu In-Game Redesenhado em Preto Puro & Âmbar + Mapa Interativo Completo (`ESC`):** novo ecrã de pausa com 8 separadores (`Mapa`, `Briefing`, `Estatísticas`, `Controlos`, `Áudio`, `Ecrã`, `Gráficos` e `Jogo`), aberto por omissão no **Mapa monocromático da Pink Street / Cais do Sodré** (estradas brancas nítidas sobre fundo escuro, seta direcional do jogador, arrastar e zoom, legenda recolhível e clique no mapa para marcar/limpar rota GPS em âmbar sincronizada com o radar circular).
- **Áudio, Ecrã, Gráficos e Controlos Modernizados:** barras planas sólidas para SFX, Música (`setMusicVolume` / `setSfxVolume`) e Volume Geral, alternadores `Ligado`/`Desligado` para Legendas/Radar/HUD/Rota GPS/FPS + 22 Filtros Visuais, coluna de descrição contextual + indicador verde **Uso de Recursos** em `Gráficos`, sensibilidade/inversão do rato em `Controlos`, registo de diálogos em `Briefing` e teletransportes + Editor 3D preservados em `Jogo` (`F10`).
- **Fluxo Musical de 3 Ecrãs & Carregamento com Autocolante (`rhythm_5lane.js`, `sticker_loader.js`):** escolha de músicas em folha de caderno real 3D pautada com fonte manuscrita (`iknowaghost.ttf`) e pré-escuta suave cíclica (30s ligada / 30s silêncio), ecrã de dificuldade em cartaz ocre/preto com botões empilhados em grafiti e carregamento com autocolante a descascar nos cantos sobre parede escura + caixa inferior de dicas rotativa de 5 em 5 segundos.
- **Cones Amarelos Invertidos, Câmara de Porta e Streaming por Local (`game_a.js`):** portais de entrada/saída em cone amarelo translúcido nos espaços visitáveis (*1.º Direito*, *Music Box*, *Pensão Amor*, *Elecuente*, *Tasca do Cais*), transição com câmara de cima ao abrir a porta e carregamento sob pedido do espaço atual para maior fluidez em telemóvel.
- **Interiores e Correções no Mapa (`game_a.js`, `pink_street_masterplan.js`, `player_locomotion.js`):** *Pensão Amor* e *Tasca do Cais* abertas com interiores exploráveis, correção da posição dos pés do condutor dentro da cabine do veículo e adição do prédio vermelho em falta (`h_42`).

### 💻 O que aconteceu no código
- **`web/shared/ui_shell.js` & `web/shared/game_ui.css`:** novo `#pause-modal` com `#pause-map-canvas`, `drawPoiSymbol` partilhado com `drawRadar`, navegação por teclado (`Q/E`, setas, `Enter`, `ESC`), preservação de todos os IDs `#ed-*`/`#ai-*` e da vista flutuante `F10`.
- **`web/shared/audio_engine.js` & `web/versao-a/game_a.js`:** controlo independente de volume de música/SFX, snapshot ao vivo para estatísticas e relógio do menu, sensibilidade e inversão de eixos X/Y da câmara e atualização dos cache-busters em `web/versao-a/index.html`.
- **`web/shared/rhythm_5lane.js` & `web/shared/sticker_loader.js`:** máquina de 3 ecrãs completos para o minijogo de 5 pistas (Piano e Elecuente) e animação contínua de descasque de autocolante com 3 segundos pós-carga.

---

## 🗓️ 11 de Dezembro de 2026 — Ruas de 3 Carros (Amarelo & Pink Street), Estradas de 5 Carros com Piais (12,50 m) e Circulação Contínua Sem Becos (Web & Unity 6)

### 🎮 O que mudou dentro do jogo
- **Passadiço Reduzido para Metade (de baixo para cima, `Z = 130 → 208,84 m`) + 5 Roulottes Distintas de Bebida e Comida (`web/`):** o passadiço foi cortado a meio na borda Sul do Tejo (movendo a muralha, o *Cais das Colunas*, os bancos e o *Cacilheiro* para a nova orla), e as `7` áreas azuis restantes foram transformadas em terraços caminháveis em deck de madeira com **5 roulottes 3D distintas** (**3 de bebida**: *Imperial & Cerveja Artesanal*, *Caipirinhas & Mojitos* e *Gin Tónico & Vinho*; **2 de comida**: *Bifanas & Pregos* e *Petiscos & Burgers*), completas com reboques, toldos listrados levantados, chaminés/torneiras/garrafas, esplanadas e grinaldas de luz.
- **Ruas a Amarelo e Pink Street com 3 Carros Lado a Lado (`7,50 m` livres de fachada a fachada — Web & Unity):** todas as passagens pedonais amarelas (`PED_STROKES`) e a *Rua Nova do Carvalho / Pink Street* (`PINK_STROKES`) passam a ter exatamente `7,50 m` contínuos sem passeios laterais elevados a estreitar o corredor, mantendo espaço confortável para 3 carros lado a lado e mantendo os guarda-chuvas e pilaretes encostados aos cantos seguros.
- **Estradas de Carros com 5 Carros de Parede a Parede Incluindo os Piais (`12,50 m` — Web & Unity):** estradas de 2 vias com `8,80 m` de asfalto útil + `2 × 1,85 m` de piais laterais em calçada (`12,50 m` totais fachada-a-fachada), *Av. Ribeira das Naus* com `10,65 m` em 4 vias + `1,85 m` de pial Norte (`12,50 m` totais antes do Passadiço) e zero baias de estacionamento ou obstáculos dentro das faixas de rodagem.
- **Circulação Automóvel Coerente, Fechada e Sem Ruas Sem Saída (Web & Unity):** removidos todos os becos sem saída — ligada a *Rua Nova do Carvalho (Oeste)* em dois sentidos da *Rua do Alecrim* até à *Travessa do Corpo Santo*, completado o anel Este em dois sentidos pela *Calçada do Ferragial*, ajustado o recorte mínimo apenas nos prédios necessários (`bar_tasca` afastada de `k_4`, zero colisões prédio-com-prédio) e realinhados `ROAD_NODES`, `PED_NODES`, trânsito AI, missões, cutscenes, veículos, minimapa e edição paralela Unity 6 (`PinkStreetMasterplanBuilder.cs`).

---

## 🗓️ 9 de Dezembro de 2026 — Reconstrução Road-First do Mapa + Ponte 25 de Abril Completa até ao Norte (Web & Unity 6)

### 🎮 O que mudou dentro do jogo
- **Reconstrução Completa do Mapa Road-First (`11 m` estradas = 5 carros, `6,6 m` pedonais & Pink Street = 3 carros + `2,80 m` piais, 0 obstáculos, 0 rachas — Web & Unity):** rede rodoviária contínua com acesso direto à *Garagem do Videoclip* pelo *Pátio NE*, remoção de becos sem sentido (*Pink Street Oeste* pedonal contínua até à *Rua do Alecrim*), todos os **55 edifícios** selados parede-a-parede (`0` rachas em 35 junções), `0` invasões/obstáculos nas vias, e interiores, missões, cutscenes, trânsito AI e radar circular totalmente realinhados.
- **Ponte 25 de Abril Completa da Margem Sul até ao Norte por Cima dos Prédios (`1360 m`, Web & Unity):** tabuleiro duplo cénico a `34 m` de altura (`+15 m` acima dos telhados, inacessível ao jogador), 2 torres vermelhas de `124 m` sobre o Tejo com cabos parabólicos e balizas, viaduto de Alcântara com 6 pilares auditados fora das estradas e encontros embutidos em Almada e na Encosta Norte (`camera.far = 2100 m`).

---

## 🗓️ 2 de Dezembro de 2026 — Física Automóvel & Suspensão Centrífuga, Concerto 1:00–2:30, Arranque Direto WebGL e Edição Unity 6 LTS Paralela (`unity/`)

### 🎮 O que mudou dentro do jogo
- **Muros Perimetrais e Cancelas Automáticas de Entrada/Saída nos Parques de Estacionamento (Web & Unity):**
  - **Muros sólidos com remate em pedra e pilares de entrada:** construídos à volta do **Parque Sul** (Oeste, Este e Sul) e do **Parque Oeste** (Norte e diagonal voltada à Rua do Alecrim), com colisores físicos sólidos.
  - **Cancelas automáticas de `ENTRADA` e `SAÍDA` (4 cancelas no total):** ilha central de separação, caixa amarela com LED de estado (vermelho fechado → verde aberto), placas `ENTRADA` / `SAÍDA` e barra riscada vermelho-e-branco que levanta suavemente (`0° → 82°`) à passagem do jogador ou de qualquer carro (incluindo o trânsito AI no Parque Sul em `X = 105,6` / `X = 98,4`) — espelhado 1-para-1 na Unity 6 (`PinkStreetMasterplanBuilder.cs` + `ParkingBarrierAutoLift`).
- **Cutscenes de Destino nas Missões, Sinal Dourado no NPC de Conclusão, Piano Só c/ Círculo no Chão e Letras Únicas no Radar (Web & Unity):**
  - **Cutscenes mostram o local de destino:** a cutscene inicial da **Missão 1** (ao lado da porta de casa) passa agora a mostrar a fachada do *Bar «Music Box»* na Pink Street e o *Gerente* ao balcão; a **Missão 2** mostra a entrada néon da *Elecuente*; e a **Missão 3** mostra o *Parque Sul* e a entrada da *Garagem do Videoclip*.
  - **Sinal visível para falar com o NPC e concluir a missão:** adicionado cilindro luminoso dourado pulsante + seta dourada flutuante sobre o *Gerente do Music Box* (M1) e objetivos ativos (M2/M3) para ficar claro onde falar `[E]` para fechar a missão.
  - **Piano limpo:** removida a seta vermelha acima do piano no 1.º Direito, ficando apenas o círculo dourado no chão.
  - **Letras de missão 100% únicas no radar:** a Missão 2 passou de **`P`** (que se confundia com o **`P`** dos Parques de Estacionamento) para **`C`** (*Contacto da Noite*), ficando todas as letras de missão em dourado e distintas (`A`, `M`, `C`, `E`, `R`, `G` vs `P` e `N` do mapa) — espelhado na Unity 6 (`PinkStreetMissionManager.cs` e `GameConfig.cs`).
- **Passeio (Peal) de 4 Bonecos (`2,80 m`) à Frente de Todas as Casas + Linhas de Estacionamento à Frente de Casa (Web & Unity):**
  - **Passeio elevado em calçada portuguesa (`2,80 m` = 4 personagens lado a lado, `y = 0,14 m`) com lancil de granito (`0,24 m`):** construído à frente de todos os prédios (incluindo frentes duplas nas ruas de carros e passeio pedonal na Pink Street), com suporte real à cota dos pés de Nero e NPCs (`getSidewalkY`).
  - **Estacionamento paralelo marcado logo após o lancil (`2,35 m` × vagas de `6,2 m`):** pintado a branco em frente às casas nas ruas com circulação automóvel (excluindo zonas pedonais como a Pink Street), com as guias das estradas de 2 e 4 vias e o trânsito AI da Av. Ribeira das Naus ajustados para 0 sobreposições — tudo fundido em apenas **3 draw calls** na Web e espelhado 1-para-1 na Unity 6 (`PinkStreetMasterplanBuilder.cs`).
- **Península Cercada pelo Rio Tejo, Barreira do Cais / Cais das Colunas, Cacilheiro Animado, Ponte 25 de Abril e Cristo Rei (Web, Radar & Unity):**
  - **Península real sobre o Tejo:** removida a plataforma cinzenta sobrante que tapava o estuário — o Rio Tejo (`3800×2800m`) rodeia agora todo o Sul, Oeste e Este da península, fechado a Norte pela muralha da encosta e cercado por muralhas/muretes de pedra em toda a orla (incluindo os flancos diagonais do Passadiço) e refletido no contorno do radar circular.
  - **Barreira do Cais e Cais das Colunas (`Z = 321,6`):** muretes sólidos em pedra, gradeamento em ferro forjado ao centro com as 2 colunas monumentais e escadaria a descer até ao rio, 14 cabeços de amarração e 10 bancos ribeirinhos.
  - **Horizonte de Lisboa recuperado do mapa anterior:** **Cacilheiro laranja iluminado** a deslizar no Tejo, **Ponte 25 de Abril** monumental (tabuleiro vermelho iluminado, 2 torres com travessas, cabos parabólicos, pendurais e balizas vermelhas a piscar), **Margem Sul (Almada)** com luzes na ribeira e **Santuário do Cristo Rei iluminado** — com `camera.far` aumentado para `1850m` para ficarem 100% visíveis do Cais e da Av. Ribeira das Naus.
- **Estradas para Carros Sempre Por Cima da Pink Street + Pinos Alinhados à Diagonal (Web, Radar & Unity):** A faixa rosa da Pink Street passa agora por baixo do asfalto da estrada diagonal (*Travessa do Corpo Santo*, `y = 0.036 < 0.048`, e também por baixo no radar circular), eliminando qualquer triângulo rosa em cima da estrada, e os pinos anti-carros da entrada Oeste acompanham agora exatamente o bordo diagonal da estrada (`(-62.0, -19.6) → (-26.2, +6.8)` + fecho junto a `h_50`) sem invadir a faixa de rodagem.
- **Sinalização Rodoviária de Estacionamento (Sinal Quadrado Azul «P» + Lugares Pintados no Chão — Web & Unity):**
  - **Sinais quadrados azuis com «P» branco (Sinal H1a):** instalados em postes metálicos nas entradas do **Parque Sul** (3 sinais junto à Av. Ribeira das Naus, deixando livre a entrada central dos carros AI em `X = 102`) e do **Parque Oeste** (2 sinais junto à Rua do Alecrim / Rua de São Paulo).
  - **Estacionamentos sinalizados no pavimento em ambos os parques:** o Parque Sul (`1024×512`) apresenta agora filas reais de 30 lugares com linhas brancas nítidas, batentes de roda, 4 lugares prioritários azuis, corredores de circulação, setas de entrada/saída e símbolos **«P»** pintados no chão; o Parque Oeste trapezoidal ganhou também pintura contínua de lugares marcados, batentes e símbolos **«P»** no pavimento — espelhado 1-para-1 na Unity 6 (`PinkStreetMasterplanBuilder.cs`).
- **Portas em Todos os Prédios (Exceto a Garagem), Números de Polícia e Nomes das 12 Ruas de Lisboa (Web & Unity):**
  - **77 portas lisboetas nos 43 prédios da cidade** (todas as moradias, casas com garagem, Casa de Nero e bares/discotecas — excluindo a Garagem do Videoclip), com ombreiras/padieira/degrau em cantaria, folha dupla de madeira com bandeira envidraçada e puxadores de latão, mantendo 100% livres os vãos visitáveis da Casa de Nero, Music Box e Elecuente.
  - **77 placas de número de polícia em azulejo lisboeta** (branco e azul-cobalto) por cima/ao lado de cada porta, com numeração par/ímpar sequencial por rua.
  - **36 placas toponímicas lisboetas nas esquinas das 12 ruas oficiais** (*Av. Ribeira das Naus*, *Rua Nova do Carvalho / Pink Street*, *Rua do Alecrim*, *Rua de São Paulo*, *Rua da Boavista*, *Rua Bernardino Costa*, *Rua dos Remolares*, *Travessa do Corpo Santo*, *Calçada do Ferragial*, *Pátio do Corpo Santo*, *Travessa de São Paulo* e *Largo do Cais do Sodré*), ligadas ao HUD (`getStreetName` + número da porta mais próxima) e fundidas em apenas **4 draw calls** na Web para manter 60 FPS — espelhado 1-para-1 na Unity 6 (`PinkStreetMasterplanBuilder.cs`).
- **Estradas de Dois Sentidos com Marcações Rodoviárias — 4 Vias no Cais Sul e 2 Vias nas Restantes Estradas (Web & Unity):**
  - **Avenida Sul junto ao cais (4 vias, 2 por sentido):** dupla linha amarela contínua ao centro, duas linhas brancas tracejadas a separar as faixas do mesmo sentido, linhas brancas laterais contínuas e 4 setas brancas de sentido em mão direita portuguesa.
  - **Restantes estradas para carros (2 vias, 1 por sentido):** linha central amarela tracejada, linhas brancas laterais e setas brancas de sentido oposto em cada via, com os 12 cruzamentos rematados em asfalto escuro limpo sem sobreposição de traços.
  - **Trânsito AI em mão direita e radar circular:** toda a rede de nós de tráfego AI (`npc_traffic_ai.js` e `game_a.js`) foi alinhada à mão direita portuguesa em harmonia com as setas pintadas (incluindo circulação nas 4 faixas da Avenida Sul e entrada/saída do Parque Sul), com marcações amarelas contínuas/tracejadas no radar circular (`ui_shell.js`) e espelho 1-para-1 na Unity 6 (`PinkStreetMasterplanBuilder.cs`) — verificado ao vivo a **58–60 FPS e 0 erros**.
- **Alinhamento Fino de Fachadas, Zero Invasões nas Estradas, Canto Oeste, Nova Entrada da Garagem no Pátio NE e Pinos na Pink Street (Web & Unity):**
  - **Casa de canto Oeste (`h_west_corner`):** adicionado prédio residencial de 4 andares encostado atrás do Parque Oeste, fechando o canto Oeste entre a Casa de Nero e `h_32`.
  - **Alinhamento perfeito por fila (`0 m` de degrau):** todas as fachadas da Rua Norte (`h_36`, `hg_37`, `h_38` e bloco NW em `Z = -86,5`), Pink Street (`Z = -20,6` e `Z = +7,5`) e fila Sul (`Z = 82,0..138,3`) ficam com a mesma profundidade e linha de rua.
  - **Zero prédios ou garagens a invadir estradas de `28 m`:** recortados com cantos limpos todos os edifícios junto a curvas e estradas principais (`garage_main`, `bar_elecuente`, `h_41`, `h_40`, `h_38`, `h_48`, `h_53`, `h_52`, `h_50`, `h_24`, `h_33`, fila Sul).
  - **Nova entrada da Garagem do Videoclip no Pátio Nordeste:** o portão metálico de enrolar automático, o letreiro néon, o holofote, a marca dourada, a câmara de cinema, o Realizador (`R`) e as cutscenes da Missão 3 abrem agora diretamente para o Pátio Nordeste.
  - **Pinos físicos anti-carros na Pink Street:** instalados pilaretes de ferro com faixa refletora dourada (com colisores sólidos, em 2 `InstancedMesh` a 60 FPS) em todas as 5 entradas da Pink Street — deixam peões passar livremente e bloqueiam 100% dos carros.
- **Geometria 100% Vetorial Exata do PDF 2D no Mapa Principal (`880.4m × 644.0m`, Web & Unity):** Todos os **54 edifícios e estruturas** (1 Casa de Nero, 20 moradias `2–5F`, 17 casas com garagem, 1 Garagem do Videoclip, 4 bares/discotecas, 2 parques e 9 barracas no Passadiço) foram reconstruídos diretamente a partir dos vetores exatos do teu PDF 2D (escala isotrópica `1m/pt`, Parque Sul `84.7m × 29.3m = 30×10` carros exatos): todos os prédios vizinhos encostam parede-a-parede (`0m` de folga), as estradas principais de `28m` correm 100% contínuas sem interrupções, e os 4 interiores visitáveis (*Casa de Nero `1.º Direito`*, *Bar Music Box `R/C`*, *Discoteca Elecuente* rodada a `33,75°` e *Garagem do Videoclip* rodada a `33,75°`), as 3 missões, o tráfego AI, os NPCs e o radar circular foram todos realinhados à planta oficial — verificado ao vivo a **60 FPS constantes e 0 erros** (vista aérea 3D e jogo principal)!
- **Novo Mapa 3D (Planta 2D → 3D · 840m × 860m) Promovido a MAPA PRINCIPAL OFICIAL (`web/versao-a/` + Unity `AlbumExperimentalSetup.cs`):** Ao clicar em **Jogar**, entras agora diretamente no novo mapa principal calibrado à escala real (Parque Sul `30×10 = 300` carros, 37 casas, 4 bares/discotecas, 1 garagem dedicada, 2 parques, 9 barracas no Passadiço, Pink Street pedonal e circuito fechado de estradas) com **TODAS as 3 missões originais**, **6 cutscenes**, **interiores visitáveis** (*Casa de Nero `1.º Direito` T7* c/ piano, elevador e escada caracol; *Bar «Music Box» `R/C`* c/ esplanada; *Discoteca «Elecuente»* c/ pista xadrez, palco DJ `[E]` 5 pistas e 12 dançarinos dinâmicos; *Garagem do Videoclip* c/ portão automático, holofote e marca dourada), **NPCs vivos** nas ruas/barracas/bares, **carros conduzíveis `[F]` + trânsito AI em circuito fechado**, **radar circular redesenhado à medida da nova planta** e **otimização pesada para PCs mais fracos** (materiais/texturas partilhados em cache, pista e grelha `30×10` em draw call único, pool fixo de 4 `PointLight`, raycast de câmara filtrado, culling de dançarinos `>48m` e LOD de carros/NPCs — verificado ao vivo a **60 FPS constantes e 0 erros**!).
- **Novo Mapa 3D Fiel à Planta 2D Oficial (`web/mapa-3d/` + Unity `PinkStreetMasterplanBuilder.cs`):** Conversão 1-para-1 do estudo 2D desenhado para o 3D jogável — **37 casas** (1 Casa do Personagem Principal `4F` + 20 moradias de `2F–5F` + 16 casas com garagem por baixo), **1 apenas garagem** inclinada no Pátio Nordeste, **4 bares/discotecas** (*Music Box `R/C`*, *Pensão Amor `3F`*, *Elecuente*, *Tasca do Cais `R/C`*), **2 parques de estacionamento**, **9 barracas** no Grande Passadiço Ribeirinho, **Pink Street** estreita pedonal com guarda-chuvas, passagens pedonais em calçada e sistema fechado de estradas para carros (com andar a pé, 3 carros jogáveis `[F]`, câmara **Vista Aérea 3D `[C]`**, Dia/Noite `[L]` e coordenadas `X · Y · Z`).
- **Otimização Pesada de Desempenho para PCs Portáteis (Web & Unity):** Substituídas as mais de 35 luzes dinâmicas simultâneas (`PointLight`) por um **pool fixo de 4 luzes próximas** (~85% menos peso no shader GPU sem perder a iluminação das salas e da rua), `antialias` desligado (estilo 3D clássico mais nítido e leve), `pixelRatio` limitado a `1.25×`, anisotropia reduzida de `8×` para `2×`, sombras pesadas (`PCFSoftShadowMap`) desligadas por defeito no modo `Médio (Clássico)` (com opção de reativar no `Alto`), LOD de animação esquelética dos NPCs por distância (`60 / 30 / 15 Hz`) e espelho na Unity (`PerformanceOptimizer.cs`).
- **Pista Oval de Alta Velocidade Agora à Volta da Zona Central (`[6] Oval Velocidade` · `910m`/volta — Web & Unity):** O super-oval com curvas inclinadas foi movido para rodear toda a praça central (carros, NPCs e a pista inicial da Zona 5, mesmo ao lado, com ligação direta de condução entre as duas pistas).
- **Carroçaria Dividida por Peças com Amolgadelas Reais & Peças Que Saltam (Web & Unity):** Os carros têm agora chassi, capô, bagageira, portas, guarda-lamas, para-choques, grelha, óticas e espelhos como peças próprias com resistência individual; as batidas moldam/amolgam os vértices reais da chapa e, ao partir, cada peça empena e salta do carro com física 3D.
- **Gravidade Real & Saltos Tortos nos Carros (Web & Unity):** Ao saltar em rampas, lombas ou desníveis, o carro conserva rotação livre real no ar (`pitch`, `roll` e `yaw`) sem endireitar artificialmente — pode saltar torto, inclinar o nariz sob gravidade (`19,6 m/s²`) e ressaltar com faíscas ao aterrar torto.
- **Postes e Peças Desaparecem Fora de Vista (Web & Unity):** Quando o jogador não está a olhar para um poste/cone derrubado (nem para as suas peças caídas), os destroços desaparecem e o poste volta intacto ao mesmo sítio; peças soltas de carros desaparecem definitivamente quando fora de vista.
- **Rodas 100% Redondas Sem Artefactos Laterais & Menu Inicial Uniforme:** Todas as rodas dos modelos `.glb` e esculpidos são agora perfeitamente redondas (24 segmentos, sem triângulos laterais rasgados a rodar) e a frase **«Ódio / Puro / no Meu / Peito»** no Menu Inicial e abertura usa exatamente o mesmo tamanho e alinhamento em todas as linhas.
- **Nova Pista Oval de Alta Velocidade com Curvas Inclinadas (`[6] Oval Velocidade` · `740m`/volta — Web \& Unity):** O Sítio de Testes tem agora um **super-oval** para testar a velocidade máxima dos carros: **2 retas de `156m`** + **2 grandes curvas inclinadas** (até `4,8m` de inclinação no exterior), **muro exterior contínuo em betão a 360°** onde o carro desliza com faíscas sem ficar preso, **linha de meta xadrez com pórtico**, **relvado central**, **boxes com cones derrubáveis e postes destrutíveis**, **bancada** e **4 torres de holofotes**. Há **3 carros prontos na grelha** e, se carregares em **`[6]` enquanto conduzes qualquer carro**, esse carro é levado direto para a linha de partida. O painel mostra em direto a **velocidade máxima (`Máx km/h`)**, as **voltas**, a **última volta** e a **melhor volta** (testado: `109 km/h` em 5.ª a entrar na curva, `60 FPS`).
- **Todos os Menus Secundários Instantâneos Sem Loading nem Motor 3D (`Opções`, `Músicas`, `Editar Menu`, `Voltar`, `Sair` — Web & Unity):** Apenas **Jogar** carrega agora o jogo 3D e o ecrã de stencil; clicar em **Músicas** no Menu Inicial abre de imediato a playlist real do álbum (`playlist.json` + faixas locais em `IndexedDB` + desbloqueio sequencial sincronizado) com pré-escuta e carregamento de MP3 diretamente no menu, tal como **Opções**, **Editar Menu**, **Voltar** e **Sair**.
- **Direção Estética Oficial Atualizada (Jogo 3D Clássico de Baixa Resolução — Género GTA III):** Removidas todas as menções e nomes de ficheiro com estética facetada (`monza_sle_84.glb`) em todo o repositório, interface, documentação e regras permanentes — o visual oficial do jogo fica fixado como **jogo 3D urbano de baixa qualidade / baixa resolução do início dos anos 2000 (género GTA III)** com texturas urbanas clássicas e enquadramento `4:3`.
- **Sensação Real de Troca de Mudanças (Som + Reação Física do Carro ao Acelerar, Web & Unity):** Mesmo segurando apenas `W`, todos os carros passam agora pelas **5 mudanças automáticas (`1.ª → 5.ª`)** e reduzem ao travar (`5.ª → 1.ª / R`) com **queda audível de rotações (RPM)**, **corte breve de embraiagem (`0,18s`)** que faz o **nariz mergulhar ligeiramente**, **som mecânico de engate + alívio de escape**, e **golpe seco de tração com a traseira a agachar** assim que a nova mudança entra (mais pulso visual branco na caixa da mudança no velocímetro e rev-match nas reduções).
- **Física de Cones, Pilaretes & Destruição Progressiva por Partes nos Postes (Web & Unity):**
  - **Cones, pilaretes de ferro e caixotes do lixo derrubáveis:** já não atravessam o carro — agora voam, rodam, ressaltam e deslizam no asfalto quando lhes bates de carro (ou quando os empurras a pé), podendo ser novamente empurrados no chão.
  - **Postes de iluminação & semáforos com destruição progressiva em 3 estágios e por partes:** um toque leve **empena/inclina** o poste na base com vibração metálica, faíscas e lâmpada a piscar; um segundo toque ou embate médio **parte e solta a lanterna/caixa de semáforo** em peça 3D independente e apaga a luz; um impacto forte (ou 3.º toque) **derruba o poste inteiro por partes**, deixando o **coto metálico rasgado** a deitar faíscas no passeio enquanto o **fuste inferior**, o **fuste superior com braço** e a **lanterna** voam e rolam como **3 peças 3D independentes**!
- **Cartão do Stencil 100% Centrado & Simétrico no Ecrã de Loading:** O cartão cinzento escuro do stencil (`«Ódio / Puro / no / Meu / Peito»`) ficou agora com a **mesma altura de margem em cima e em baixo** (tanto dentro do cartão acima de *Ódio* e abaixo de *Peito*, como no próprio ecrã `4:3`) e com **todas as 5 palavras perfeitamente centradas** ao píxel.
- **Opções Instantâneas no Menu Inicial (Sem Carregar o Jogo 3D, Web & Unity):** Clicar em **Opções** no Menu Inicial abre agora de imediato o painel de **Definições Gerais** (`Gráficos & Áudio`, `Filtros (22)` e `Controlos`) diretamente sobre o menu, sem carregar o motor 3D nem WebGL; todas as alterações ficam guardadas automaticamente e são aplicadas logo ao clicar em **Jogar**.
- **LOD Leve de Rodas aos 20 km/h com Aparência Idêntica (3D Fiel → Disco Motion-Blur da Mesma Roda, Web & Unity):** Até aos **20 km/h** (ou com rodas bloqueadas no travão de mão), todos os carros mantêm as **rodas 3D completas a rolar fielmente**; só acima dos **20 km/h** (histerese nos `18 km/h`) trocam para o **disco leve com efeito de rotação** gerado com a **exata mesma paleta de borracha escura neutra, jante e 6 raios de cada carro** (removendo também qualquer contaminação de cor da pintura sobre os pneus nos modelos `.glb`), tornando a transição quase impercetível.
- **Mapeamento Oficial dos 4 Packs de Animação (`90%` / `9%` / `1%`, Unity & Web):**
  - **Human Basic Motions FREE** ligado para a locomoção base de Nero e de todos os NPCs (`Idle`, `Walk`, `Run`, `Sprint`, `Jump`, `Turn`, `Sit`).
  - **dance: Shy Dancing 1 (132bpm)** atribuído a **90%** dos NPCs na festa (Elecuente / Pink Street).
  - **MC Sample - Believable 3D Animations** filtrado seletivamente para **Piano**, **comportamento natural / conversa**, **andar natural** e **9%** dos NPCs em festa.
  - **Human Dance Animations FREE** atribuído ao **1%** raro de dançarinos de destaque na pista.
- **Pista Completa de Testes Automóvel na Zona 5 (Viragem, Altos & Baixos, Rampas & Suspensão — Web & Unity):** O Sítio de Testes (`[5] Pista Automóvel`) e a cena Unity (`Álbum Experimental → 4. Criar Cena Pista de Testes Automóvel`) têm agora um circuito completo de testes com **2 carros prontos à partida**, **Slalom de viragem com cones e corretores**, **6 lombas de suspensão + 3 grandes altos e baixos (`1.55m`)**, **costela de vaca alternada Esquerda/Direita**, **Rampa Mesa (`2.10m`) + Salto Livre (`1.75m`)** com gravidade real/compressão na aterragem, **Chicane em «S»** e **Círculo de Viragem / Travão de Mão**.
- **Rodas 3D Animadas em TODOS os Carros (Rolar + Virar para os Dois Lados, Web & Unity):** Extração e rigging automático das 4 rodas reais (`FL`, `FR`, `RL`, `RR`) diretamente nos modelos `.glb`/`.gltf` (*Monza SL/E 84*, *Táxi / Carro Blender*, *Sedan Urbano*, *Hatchback*) além dos carros esculpidos — todas as 4 rodas rolam com a velocidade (frente e marcha-atrás) e as 2 rodas dianteiras viram visivelmente para a esquerda e direita (`A`/`D`), espelhado em `AutoSetupWheelRigs()` na Unity.
- **Direção Automóvel Ágil + Zero Inclinação Lateral + Derrapagem Só com Travão de Mão ou Arranque Rápido (Web & Unity):** Os carros viram agora com resposta imediata e raio curto em todas as velocidades, mantêm a carroçaria **100% plana lateralmente** ao virar (zero inclinação tipo mota), conservam apenas a suspensão longitudinal de **aceleração/travagem** (`pitch`) e passeios (`heave`), e **só derrapam (fumo, marcas e chiar)** com o **travão de mão (`Espaço`)** ou num **arranque muito rápido de parado**.
- **Minijogo de Música (`1:00`–`2:30`) e Áudio Exclusivamente Durante Concertos:** Todas as faixas duram agora **pelo menos 1 minuto** e até **2m30s no modo `Extrime`** (`1:30` Fácil, `2:00` Médio, `2:30` Extrime) com loop contínuo em faixas curtas; a música só toca enquanto estás ativamente em concerto e para de imediato se parares de tocar ou saíres.
- **Arranque Direto Sem Ecrã Vermelho & Recuperação WebGL:** Removido o cartão vermelho legado antes de entrar no jogo e adicionado fallback WebGL em 3 níveis com limpeza de contexto ao trocar entre Sítio de Testes e Jogo Principal.
- **Nova Edição Unity em Paralelo com a Edição Web (`unity/`):** O jogo passa a existir oficialmente em **duas versões mantidas em simultâneo** — a **Edição Web (`web/`)** jogável instantaneamente no browser 24/7 e a nova **Edição Unity 6 LTS (URP)** em [unity/](unity/README.md), preparada para o sistema **Humanoid Animator** (animações prontas da Unity Asset Store / Mixamo + os teus 6 vídeos gravados), iluminação URP e executável Desktop.
- **Paridade Completa de Base na Unity:** Os scripts C# em `unity/Assets/Scripts/` já espelham a zona **100% Pink Street**, a **física automóvel com suspensão centrífuga (`ArcadeCarPhysics.cs`)**, o **HUD compacto de `128px`** em `4:3` (adaptado a telemóvel e com FPS opcional), os **candeeiros com halo radial + difração nas pestanas**, os **6 grupos urbanos de NPCs com falas PT-PT e reações diferenciadas**, a **música sob pedido (1:00–2:30)** e as **3 missões da Pink Street**.
- **Lista Enxuta de Gravações (`6` vídeos · ~45 s):** [docs/LISTA_GRAVACOES_ANIMACAO.md](docs/LISTA_GRAVACOES_ANIMACAO.md) simplificada para apenas os 6 vídeos de assinatura (*Nero Dancho*, Piano, Palco Elecuente, Dança de Pista, Conversa de Cutscenes e Reações Chunga/Beto), deixando a locomoção, condução e combate base para Unity/Mixamo.

### 💻 O que mudou no código e nas ferramentas
- **Caixa Automática de 5 Mudanças, Reação de Carroçaria & Áudio de Motor ([car_physics_fx.js](web/shared/car_physics_fx.js), [audio_engine.js](web/shared/audio_engine.js), [sandbox_test.js](web/sandbox/sandbox_test.js), [game_a.js](web/versao-a/game_a.js) + [ArcadeCarPhysics.cs](unity/Assets/Scripts/Vehicles/ArcadeCarPhysics.cs)):** Curva de RPM real por faixa de mudança, `shiftTimer` / `shiftKickTimer` / `downshiftBlipTimer` acoplados ao `pitchVel` da suspensão, novo efeito `playGearShift` + corte de filtro/ganho do motor durante a embraiagem, correção da telemetria de som no Sandbox (incluindo silêncio ao sair do carro) e áudio procedural espelhado na Unity.
- **Motor Partilhado de Objetos Derrubáveis & Postes Modulares ([destructible_props.js](web/shared/destructible_props.js), [sandbox_test.js](web/sandbox/sandbox_test.js), [game_a.js](web/versao-a/game_a.js), [pink_street_details.js](web/versao-a/pink_street_details.js) + [DestructibleProp.cs](unity/Assets/Scripts/World/DestructibleProp.cs), [CarTestTrackBuilder.cs](unity/Assets/Scripts/World/CarTestTrackBuilder.cs), [PinkStreetBuilder.cs](unity/Assets/Scripts/World/PinkStreetBuilder.cs)):** Adicionados `registerKnockable` (`KnockableProp` na Unity) e `createModularLampPost` / `createModularTrafficLight` (`ProgressiveDestructiblePole` na Unity) com 3 pivôs reais (`bendPivot`, `upperPivot`, `headGroup`), faíscas elétricas de curto-circuito e deteção OBB de carros com 0 custo em objetos imóveis.
- **Centragem Simétrica ao Píxel do Stencil ([loading_screen.js](web/shared/loading_screen.js), [game_ui.css](web/shared/game_ui.css) + [GameConfig.cs](unity/Assets/Scripts/Core/GameConfig.cs)):** Canvas quadrado `480×480` com leitura real da bounding box de tinta (`scanInkBounds`) para centrar exatamente as 5 palavras dentro da folha quadrada (altura mínima igual de `42px` acima do acento de *Ódio* e abaixo de *Peito*), sombra simétrica, vinco a `50%` e rodapé `position: absolute` para não empurrar o cartão para cima no ecrã.
- **Painel Autónomo de Opções & Persistência Bidirecional ([web/index.html](web/index.html), [web/shared/ui_shell.js](web/shared/ui_shell.js), [web/versao-a/game_a.js](web/versao-a/game_a.js) + [MainMenuOptionsOverlay.cs](unity/Assets/Scripts/UI/MainMenuOptionsOverlay.cs), [AlbumHudController.cs](unity/Assets/Scripts/UI/AlbumHudController.cs)):** O botão `Opções` (`#opcoes`) deixou de redirecionar para `versao-a/` e abre `#options-overlay` em tempo real sincronizado via `album_exp_settings_v1` + `album_exp_filters_v2_a` (`PlayerPrefs` na Unity), aplicando logo resolução, LOD/neblina, raio NPC, volume, legendas, sombras, contador FPS e filtro ao iniciar a cena 3D.
- **LOD de Rodas aos 10 km/h ([web/shared/car_physics_fx.js](web/shared/car_physics_fx.js), [web/shared/npc_traffic_ai.js](web/shared/npc_traffic_ai.js) + [unity/Assets/Scripts/Vehicles/ArcadeCarPhysics.cs](unity/Assets/Scripts/Vehicles/ArcadeCarPhysics.cs)):** Adicionados `getWheelBlurResources`, `makeBlurWheelLOD` e `updateWheelSpinVisual` na Web (1 única textura `256×256` + 2 malhas unitárias partilhadas sem sombra extra por todos os carros esculpidos e `.glb`/`.gltf`) e `EnsureWheelBlurLODs` / `EnsureSharedWheelBlurAssets` na Unity 6 URP, com velocidade ótica anti-estroboscópio acima dos `10 km/h` e regresso imediato a 3D abaixo dos `8,8 km/h` ou sob bloqueio de travão de mão.
- **Auto-Binder Unity & Espelhamento Web dos 4 Packs ([AnimationPackLibrary.cs](unity/Assets/Scripts/Animation/AnimationPackLibrary.cs), [AnimationPackAutoBinder.cs](unity/Assets/Scripts/Editor/AnimationPackAutoBinder.cs), [npc_variants.js](web/shared/npc_variants.js)):** Novo menu `Álbum Experimental → 3. Auto-Detetar & Ligar os 4 Packs de Animação` que classifica os clipes importados da Asset Store, gera os controladores Humanoid (`Nero_Humanoid`, `UrbanNPC_Humanoid`) e aplica runtime `AnimatorOverrideController` com pesos `0.90 / 0.09 / 0.01`, espelhado na pista da Elecuente em [game_a.js](web/versao-a/game_a.js).
- **Correção da Física Automóvel & Suspensão ([web/shared/car_physics_fx.js](web/shared/car_physics_fx.js) + [unity/Assets/Scripts/Vehicles/ArcadeCarPhysics.cs](unity/Assets/Scripts/Vehicles/ArcadeCarPhysics.cs)):** Clamp anti-oscilação corrigido para a velocidade lateral relativa ao pneu (`vTireLatF`), guia Ackermann limitada pela aderência real, integração de suspensão 2.ª ordem (`rollVel`/`pitchVel`/`heaveVel`), inversão corrigida também nos carros NPC ([npc_traffic_ai.js](web/shared/npc_traffic_ai.js)) e remoção do `leanRoll` de mota em [player_locomotion.js](web/shared/player_locomotion.js), [game_a.js](web/versao-a/game_a.js) e [sandbox_test.js](web/sandbox/sandbox_test.js).
- **Motor de Ritmo 5 Pistas & Áudio de Concerto ([rhythm_5lane.js](web/shared/rhythm_5lane.js), [audio_engine.js](web/shared/audio_engine.js), [OnDemandMusicManager.cs](unity/Assets/Scripts/Audio/OnDemandMusicManager.cs)):** Durações obrigatórias `[60s..150s]`, pausa/paragem imediata por inatividade ou saída do concerto e eliminação de autoplay ambiente em discotecas.
- **Projeto Unity 6 LTS + `glTFast` ([unity/](unity/)):** Criados `Packages/manifest.json` (URP + `com.unity.cloud.gltfast` + Input System + Timeline), `ProjectSettings/` (Force Text para Git sem conflitos entre os 2 PCs), scripts C# modulares (`Core`, `World`, `Lighting`, `Player`, `Vehicles`, `NPC`, `UI`, `Audio`, `Missions`) e gerador de cena em 2 cliques (`Editor/AlbumExperimentalSetup.cs`).
- **Fonte Única de Assets & `.gitignore` Blindado:** Adicionado espelhamento local instantâneo [unity/sincronizar_assets_web.bat](unity/sincronizar_assets_web.bat) (`web/assets/` + `web/musicas/` → `unity/Assets/ImportedWebAssets/` + `StreamingAssets/web_sync/`) e `.gitignore` atualizado para nunca enviar pastas pesadas da Unity (`Library/`, `Temp/`, `Builds/`) para o GitHub.
- **Regra Permanente Dual-Edition em [AGENTS.md](AGENTS.md):** Qualquer atualização futura no jogo ou no código mantém `web/` e `unity/` atualizadas em conjunto.

---

## 🗓️ 1 de Dezembro de 2026 — Visão Definitiva 100% Pink Street / Cais do Sodré, 20 Modelos Humanos Reais, Máximo Detalhe Urbano e Documentação Unificada

### 🎮 O que mudou dentro do jogo
- **Todo o Jogo Exclusivamente na Pink Street / Cais do Sodré:** O mapa inteiro foi reconstruído e focado a 100% na zona real da **Pink Street (Rua Nova do Carvalho)**, **Rua do Alecrim**, **Rua de São Paulo**, **Travessa do Corpo Santo**, **Praça do Duque da Terceira**, **Av. 24 de Julho** e **frente ribeirinha do Rio Tejo** (com Cacilheiro animado e horizonte da Ponte 25 de Abril + Cristo Rei).
- **Todos os Espaços e Missões da História Integrados na Pink Street:**
  - **Prédio da Pink Street (`1.º Direito` T7):** Ponto de arranque de Nero Dancho com elevador central (`E`), escada em caracol de 26 degraus, sala completa com bandeira *Ódio Puro*, cortinas e **Piano Vertical (`E`)**, cozinha com ventoinha, WC em azulejo azul e 7 quartos com regra estrita de escuridão.
  - **Bar «Music Box» + Esplanada (Missão 1, €150):** No cruzamento da Pink Street com a Rua do Alecrim, com esplanada, bancos vermelhos, garrafeira iluminada e áudio espacial.
  - **Discoteca «Elecuente» (Missão 2, €250):** A norte da Pink Street junto à Rua de São Paulo, com pista em xadrez, 3 holofotes reativos ao grave, torres PA, palco DJ (`E`) e 14 dançarinos a entrar fisicamente pela porta.
  - **Garagem do Videoclip (Missão 3, €400):** Virada para a Av. 24 de Julho com portão automático metálico, holofotes de estúdio, câmara de cinema e bandeira da banda.
  - **Bares Visitáveis Extra:** **Pensão Amor** (interior visitável em veludo carmim na Pink Street) e **Tasca do Cais** (interior visitável em azulejo azul junto à Av. 24 de Julho), mais letreiros proporcionais legíveis e toldos nos bares reais OSM.
- **Máximo Detalhe nas Ruas e Fachadas:** 98 edifícios reais OSM enriquecidos com varandas 3D em ferro forjado com mísulas e vasos, cornijas, frisos, beirados terracota, portas de madeira reais, lanternas e caleiras; guarda-chuvas 3D de 8 gomos e grinaldas sobre toda a curva da Pink Street; esplanadas com cadeiras, copos, garrafas e aquecedores a gás; pilaretes, floreiras, caixotes do lixo, tampas de esgoto, semáforos dinâmicos, paragens Carris iluminadas e quiosque verde lisboeta.
- **Máximo Detalhe nas Personagens (Todos os 20 Modelos Lisboetas `person_00..19.glb`):** 55 pessoas vivas na zona da Pink Street com animações esqueléticas nativas (`walk`, `idle`, `talk`, `flinch`, `dance`) — peões na curva da rua rosa, 6 pares a conversar fora dos bares, barmen/seguranças, 5 personagens de missão e 14 dançarinos na Elecuente.
- **Frota 100% Carros, Física *Out on Parole*, Colisão Progressiva com Queda de Peças & Cabeça 100% Dentro da Cabine:**
  - **Apenas carros em todo o jogo, Sandbox e documentação:** removidos todos os modelos e código de veículos de duas rodas; nova frota diversificada de **9 classes de carros** (**Monza SL/E 84**, **Táxi de Lisboa**, **Sedan Urbano**, **Hatchback**, **Compacto Citadino**, **Carrinha Familiar**, **SUV Urbano**, **Pickup de Carga** e **Polícia Municipal PSP** com pirilampo animado e 4 rodas independentes que viram/giram/comprimem), inspirada no *Generic Passenger Car Pack* (Comrade1280).
  - **Comportamento na estrada & derrapagem (*Out on Parole*):** curva lateral Pacejka, travão de mão (`Espaço`) para drift controlado, **marcas de pneu no asfalto (`skidmarks`)**, **fumo dos pneus** e chiar de borracha dinâmico, caixa automática de 5 mudanças com RPM e **animação realista de atropelamento de peões** (voo sobre o capô, queda no asfalto, recuperação e fuga).
  - **Colisão progressiva & queda de peças reais do próprio carro:** quanto mais o carro bate, menos funciona — perde potência e velocidade, ganha falhas de ignição (*sputter*) e direção a puxar, emite vapor → fumo escuro → chamas no capô até avariar (`0%`), **soltando fisicamente peças reais da própria carroçaria** (extraídas diretamente dos triângulos/sub-malhas dos modelos `.glb`/`.gltf` e construídas de raiz como peças modulares nos carros esculpidos): faróis, retrovisores, para-choques, grelha, capô, portas, bagageira e luminoso saltam para a estrada e **ficam fisicamente em falta no carro**, deixando o motor 3D, radiador e interior à vista!
  - **Cabeça do condutor sempre 100% dentro da cabine:** postura rebaixada desde a entrada na porta + verificação geométrica `enforceHeadInsideCabinThree` garante que a cabeça de Nero Dancho nunca sai acima do tejadilho em nenhuma situação.
- **Parque de Estacionamento do Cais do Sodré & IA de Condutores NPC que Estacionam e Passeiam na Cidade:**
  - **Parque de Estacionamento dedicado (`x = -54..-22, z = 54..82`):** ligado diretamente à Av. 24 de Julho (entrada/saída de 11 m com **cancelas automáticas animadas** e sinal luminoso azul `P`) e à Travessa do Corpo Santo / Pink Street por passagem pedonal dedicada, com **11 lugares pintados**, batentes amarelos, 4 postes de iluminação quente, ícone `P` no radar e teleporte `TP Parque Estac.` no Mini-Blender.
  - **Ciclo completo Condutor ↔ Peão (`web/shared/npc_traffic_ai.js`):** **14 condutores NPC 3D reais (`person_00..19.glb`)** passeiam de carro pela rede ligada (Av. 24 de Julho, Praça Duque da Terceira, Rua do Alecrim e Rua de São Paulo), respeitam semáforos, peões e trânsito, escolhem preferencialmente o **Parque de Estacionamento (~78%)** ou 5 lugares de rua (~22%), entram e estacionam suavemente, apagam faróis, **saem do carro**, **passeiam pelos passeios até à Pink Street, Music Box, Pensão Amor, Tasca do Cais e Tejo**, e depois voltam ao carro, entram (cabeça sempre 100% dentro da cabine), fazem marcha-atrás e regressam à estrada!
- **Tráfego & Frota Completa na Zona:** 14 carros com IA completa de condução/estacionamento/passeio + 7 carros livres estacionados conduzíveis (`F`) pela Pink Street e Cais do Sodré.
- **Península Natural, Minimapa pelo Corpo, Rato Oculto, Faróis Colados, Prédio Selado & Músicas Desbloqueáveis (`Fácil`, `Médio`, `Extrime`):**
  - **Minimapa pelo corpo:** o radar roda agora segundo a orientação do corpo de Nero (ou carro), nunca pela câmara livre.
  - **Jogo com rato + cursor oculto:** Pointer Lock automático e classe `.gameplay-cursor-hidden` ocultam o rato em jogo (voltando a mostrar em Pausa/Piano/Cutscenes).
  - **Faróis colados por raycast 3D:** faróis dianteiros e traseiros encaixados diretamente sobre a malha real de cada carro (Monza, Táxi, Sedan, Hatchback, Compacto, Carrinha, SUV, Pickup e Polícia), eliminando faróis no ar.
  - **Península natural + barreiras vermelhas translúcidas:** mapa desenhado como península costeira rodeada pelo Tejo em 3 lados com paredões de granito, gradeamento ribeirinho e encosta a Norte; as únicas barreiras invisíveis restantes (4 portais de túnel viário) ficam **visíveis a vermelho translúcido** (alternável em `Gráficos / LOD`).
  - **Casa `1.º Direito` & Prédio da Pink Street corrigidos:** sofá verde movido para a parede Oeste deixando a porta de saída totalmente livre, ponte contínua para o elevador + guarda-corpo no 1.º andar, e todas as fachadas/alas/caixa de escadas do prédio 100% seladas sem buracos.
  - **Músicas desbloqueáveis + Piano sincronizado (`Fácil`, `Médio`, `Extrime`):** o álbum começa com apenas a 1.ª faixa desbloqueada (completar uma faixa inteira desbloqueia a próxima); o minijogo de 5 pistas usa velocidade linear constante sem stutters ao carregar nas teclas e notas sincronizadas aos picos reais do áudio nas 3 dificuldades **`Fácil`**, **`Médio`** e **`Extrime`**.
- **Visualizador 3D LiDAR HD da Pink Street, Capa Semi-Realista, Stencil Cinzento Escuro (`3 s`), Luzes com Difração nas Pestanas & HUD Compacto (`128px`):** Nuvem de **74.324 pontos LiDAR HD** em [web/mapa-lidar/](web/mapa-lidar/index.html), Editor Visual de Menus (`F9`), carregamento em cartão cinzento escuro com spray branco (**3 segundos** no final), candeeiros com **halo radial progressivo + encandeamento horizontal por difração palpebral** (`light_glare.js`), atmosfera dinâmica por **local e hora** (`filters_20.js`), **6 grupos urbanos de NPCs** com comportamento e falas próprias, punho transparente, FPS opcional e música sob pedido.

### 💻 O que mudou no código e nas ferramentas
- **Novo Motor 100% Pink Street ([web/versao-a/game_a.js](web/versao-a/game_a.js) + [web/versao-a/pink_street_details.js](web/versao-a/pink_street_details.js)):** Dataset centrado real OSM ([pink_street_osm.json](web/assets/maps/pink_street_osm.json)), carregamento progressivo dos 20 `.glb` humanos com `SkeletonUtils.clone`, patrulha diagonal na Pink Street, `InstancedMesh` arquitetónico e remoção dos mapas antigos obsoletos.
- **Luzes com Difração Palpebral, Filtro por Local/Hora & Personalidade dos 6 Grupos ([web/shared/](web/shared/)):** Novo módulo [light_glare.js](web/shared/light_glare.js), atmosfera dinâmica em [filters_20.js](web/shared/filters_20.js), perfis comportamentais e diálogos PT-PT dos 6 grupos urbanos em [npc_variants.js](web/shared/npc_variants.js) e [frases_feitas.js](web/shared/frases_feitas.js), e pausa pós-stencil ajustada para **3 segundos** em [loading_screen.js](web/shared/loading_screen.js).
- **Novo Motor Automóvel & Efeitos de Estrada ([web/shared/car_physics_fx.js](web/shared/car_physics_fx.js)):** Física 2D estilo *Out on Parole* (derrapagem, 5 mudanças, suspensão, colisões OBB/SAT carro-mundo e carro-carro), buffer de 2.200 marcas de pneu, partículas de fumo/faíscas/vidro/fogo, peças 3D destacáveis em colisão, atropelamento de NPCs e clamp geométrico de cabine em [player_locomotion.js](web/shared/player_locomotion.js).
- **Unificação Total da Documentação e Módulos Partilhados:** Radar, missões, áudio automóvel, Assistente IA, Sítio de Testes (20 carros em 2 filas) e toda a documentação do GitHub (`README.md`, `AGENTS.md`, `Ter como referencia`, `web/PROJECT_CONTEXT.md`, `docs/*.md`) atualizados sem contradições para a visão exclusiva da Pink Street e foco 100% em carros.
- **Sincronização Automática com Notificações Interativas ([web/sincronizar_pcs.ps1](web/sincronizar_pcs.ps1)):** Painel nativo do Windows no canto inferior direito para sincronizar entre PCs sem fricção.

---

## 🗓️ 29–30 de Novembro de 2026 — Edição Web Completa & Sistemas Base

### 🎮 O que mudou dentro do jogo
- Publicação da Edição Web 3D jogável 24/7 no GitHub Pages com **Sandbox 3D**, 22 filtros visuais editáveis, 7 modelos reais de veículos conduzíveis, motor de locomoção orgânica v2, minijogo musical de 5 pistas (Piano + Palco Elecuente) e campanha de 3 missões com 6 cutscenes.

### 💻 O que mudou no código
- Arquitetura modular em `web/shared/` (`audio_engine.js`, `filters_20.js`, `player_locomotion.js`, `rhythm_5lane.js`, `missions_data.js`, `npc_variants.js`, `ai_editor_core.js`, `ui_shell.js`, `surface_layers.js`) e redirecionamento na raiz ([index.html](index.html)) para `./web/`.
