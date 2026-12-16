# Álbum Experimental — Contexto Técnico do Projeto (Para Continuidade no Antigravity)

> **Instrução para o Antigravity noutro PC:** lê este ficheiro antes de editar código. Contém todas as regras de design, arquitetura e decisões criativas já validadas neste projeto.

## 1. Visão Geral — 100% Pink Street / Cais do Sodré, Lisboa
Jogo 3D de navegador de mundo aberto para o álbum **«Álbum Experimental»** da banda **«Ódio Puro no Meu Peito»**, ambientado **exclusivamente na zona da Pink Street / Cais do Sodré, Lisboa** (Rua Nova do Carvalho, Rua do Alecrim, Rua de São Paulo, Travessa do Corpo Santo, Praça do Duque da Terceira, Avenida 24 de Julho e frente ribeirinha do Rio Tejo).

- **Protagonista Único:** **Nero Dancho** (Voz & Letras · «Ódio Puro no Meu Peito»).
- **Todos os Espaços e Missões integrados na Pink Street / Cais do Sodré:**
  - **Prédio da Pink Street (`1.º Direito` T7):** átrio em mármore, elevador central (`[E]`), escada em caracol de 26 degraus, sala de estar (tapete persa, sofá verde, mesa de vidro, louceiro, candeeiro carmim, bandeira *Ódio Puro*, cortinas, janela panorâmica, **Piano Vertical `[E]`**), cozinha com ventoinha rotativa, WC de azulejo azul e 7 quartos com regra estrita de escuridão.
  - **Bar «Music Box» + Esplanada (Missão 1 — *«Noite no Music Box»*, €150):** no cruzamento da Pink Street com a Rua do Alecrim, com esplanada, balcão de 8,5m, bancos vermelhos, garrafeira iluminada e Gerente.
  - **Discoteca «Elecuente» (Missão 2 — *«Estreia na Elecuente»*, €250):** junto à Rua de São Paulo a norte da Pink Street, entrada néon púrpura, pista em xadrez, 3 holofotes reativos ao grave, torres PA, palco DJ (`[E]` 5 pistas) e público dinâmico de 14 pessoas que entram fisicamente pela porta.
  - **Garagem do Videoclip (Missão 3 — *«Carro para o Videoclip»*, €400):** virada para a Av. 24 de Julho / Cais do Sodré, portão automático metálico com sensor de proximidade e som de motor, holofotes de estúdio, câmara de cinema e bandeira da banda.
  - **Bares Visitáveis & Rua Viva:** **Pensão Amor** (interior visitável em veludo carmim na Pink Street), **Tasca do Cais** (interior visitável em azulejo azul junto à Av. 24 de Julho), além de letreiros legíveis e toldos nos bares reais OSM (*Velha Senhora*, *Bar do Cais*, *O'Gilins*, *Liverpool*, *The Couch*, *Oslo*, *MALT*, *Copenhagen*, *O Bom O Mau e O Vilão*, *Espumantaria do Cais*, *British Bar*).
- **Idioma das respostas ao utilizador:** Português Europeu (**PT-PT**).
- **Zero dependências externas / 100% offline:** HTML + CSS + JS puro com **Three.js r128 alojado localmente** em `web/shared/vendor/three/` (sem CDNs externos — pronto para browser e para `.apk` Android sem internet; apenas streams de rádio ao vivo usam rede com fallback para estática).
- **Edição Android `.apk` (`android/` + `.github/workflows/build-android-apk.yml`):** embrulho nativo Android `WebViewAssetLoader` sobre `web/` com controlos táteis automáticos exclusivamente em dispositivos touch (`web/shared/touch_controls.js`), compilável automaticamente no GitHub Actions ou localmente via `android/compilar_apk.ps1`.
- **Servidor local:** `servidor_local.ps1` (TCP multi-thread em .NET, sem Node.js nem Python) lançado por `abrir_jogo.bat` em `http://127.0.0.1:8080/`.
- **REGRA CRÍTICA (Windows):** **NUNCA** abrir o browser/Opera automaticamente via terminal (`Start-Process`), pois provoca o erro `0xc0000022` no Opera. Dar apenas o link ao utilizador.

## 2. Estrutura do Repositório (`TomasRosario1/Games-reprosit-rio`, pasta `web/`)
- `../index.html` — Redirecionamento automático da raiz GitHub Pages (`https://tomasrosario1.github.io/Games-reprosit-rio/`) para `./web/`.
- `index.html` — Menu inicial ilustrado («Álbum Experimental» com Nero Dancho, Editor de Menus `[F9]` e acesso ao «Sítio de Testes»).
- `versao-a/` (`index.html`, `game_a.js`, `interiors.js`, `cutscenes.js`, `mission_runtime.js`, `world_npcs.js`) — **Versão Oficial Única do Jogo** (Three.js r128 offline + GLTFLoader, **100% Pink Street / Cais do Sodré, Lisboa**).
- `versao-b/index.html` — Redirecionamento direto para `../versao-a/index.html`.
- `sandbox/` (`index.html`, `sandbox_test.js`) — **Sítio de Testes 3D** isolado do mapa da história (Praça, 20 Carros em 2 filas, Personagens, Objetos, Materiais PBR e Pista Oval de Drift/Lombas).
- `shared/`:
  - `surface_layers.js` — **Regra Anti-Sobreposição de Texturas (`window.SurfaceLayers`)**: hierarquia de cotas `Y` não-coplanares, registo de zonas reservadas para prédios OSM e guarda em tempo real `enforceBoxNoOverlap()` contra Z-fighting.
  - `loading_screen.js` — Ecrã de carregamento em cartão cinzento escuro com letreiro grafiti *«Ódio Puro no Meu Peito»* (3 s pós-stencil) e barra de progresso ligada ao carregamento real dos modelos 3D e do mapa OSM da Pink Street.
  - `game_ui.css` — Enquadramento **4:3 clássico** obrigatório em PC, tipografia **`Helvetica` normal (`font-weight: 400`)** global (`Helvetica Bold` apenas em `MISSÃO CUMPRIDA`), fontes personalizadas, HUD, indicador de mudança/integridade do carro e radar.
  - `ui_shell.js` — HUD, Pausa, Briefing, Editor Mini-Blender (`F10`, apenas carros) e minimapa circular a preto e branco rodado pelo corpo do personagem/carro na Pink Street, Rua do Alecrim, Rua de São Paulo, Praça do Duque da Terceira, Av. 24 de Julho e Rio Tejo.
  - `player_locomotion.js` — Motor orgânico de locomoção v2 (`window.PlayerLocomotion`) + entrada/saída segura exclusivamente para carros com `enforceHeadInsideCabinThree` (cabeça 100% dentro da cabine em todas as situações).
  - `car_physics_fx.js` — Motor 100% carros (`window.CarPhysicsFX`): 9 classes (4 `.glb`/`.gltf` reais com extração direta de triângulos/sub-malhas destacáveis + 5 modelos esculpidos modulares de 4 rodas independentes com motor 3D interno), física de derrapagem Pacejka + 5 mudanças, marcas de pneu no asfalto (`skidmarks`), fumo de pneus, colisão OBB/SAT com dano progressivo (fumo → fogo → motor avariado + queda física das peças reais do próprio carro) e animação de atropelamento de peões.
  - `npc_traffic_ai.js` — IA de tráfego ligado, **Parque de Estacionamento do Cais do Sodré** (11 lugares + cancelas automáticas + 5 lugares de rua) e ciclo completo Condutor ↔ Peão (`window.NPCTrafficAI`): 14 NPCs 3D conduzem, estacionam (78% no parque), saem do carro, passeiam pelos passeios até à Pink Street e regressam ao carro para voltar a conduzir.
  - `missions_data.js`, `rhythm_5lane.js` (`Fácil`, `Médio`, `Extrime` com velocidade constante e faixas desbloqueáveis), `filters_20.js` (22 filtros com nomes próprios — sem referências a consolas ou outros jogos!), `light_glare.js`, `audio_engine.js` (áudio espacial + motor de carro 5 mudanças + chiar de pneus + embates + queda de peças), `frases_feitas.js`, `ai_editor_core.js`, `npc_variants.js`.
- `assets/`:
  - `characters/person_00..19.glb` + `catalog.json` — **20 modelos humanos lisboetas reais** (10 homens + 10 mulheres, 6 estilos urbanos, 11 animações nativas `idle/walk/run/crouch/talk/flinch/dance`, frente `-Z`).
  - `characters/base/` — Modelos base do protagonista (`personagem_m_andar.glb`, `personagem_m_rigged.glb`, `personagem_m_estatico.glb`, `personagem_f_base.glb`).
  - `maps/pink_street_osm.json` — Geometria real OpenStreetMap centrada na Pink Street (`(0,0)`) com 98 edifícios, 53 triângulos de pavimento rosa, 857 triângulos de asfalto, 21 estabelecimentos reais e 24 candeeiros.
  - `vehicles/`, `textures/` (PBR + azulejos + bandeiras da banda + pavimento rosa), `fonts/`, e `web/musicas/` (7 faixas do álbum *tape* de DANCHO).

## 3. Regras Técnicas Críticas (Já Auditadas — Não Quebrar!)
0. **REGRA DE IDENTIDADE DO JOGO:** **NUNCA** colocar nomes de outros jogos ou consolas dentro do jogo, interface, filtros, comentários ou nomes de ficheiros em `web/`.
1. **Frota 100% carros & eixos frontais (`.glb`/`.gltf`):**
   - **Apenas carros** (sem veículos de duas rodas em código, ativos ou documentação).
   - Frente nativa **`-Z`** (`frontRotY = Math.PI`): `monza_sle_84.glb`, `car_blender.glb`.
   - Frente nativa **`+Z`** (`frontRotY = 0`): `car.gltf`, `car_hatchback.gltf` e modelos esculpidos de `car_physics_fx.js` (`compact`, `wagon`, `suv`, `pickup`, `police`).
2. **Eixos frontais e ossos das personagens:**
   - `personagem_m_andar.glb` (protagonista): frente nativa **`+Z`** (`frontRotY = 0`), root-motion em Z removido ao carregar e armature travada em `x = 0, z = 0`.
   - `person_00..19.glb` (20 habitantes da Pink Street): frente nativa **`-Z`** (`frontRotY = Math.PI`), 11 animações nativas incluindo `idle`, `walk`, `talk`, `flinch` e `dance`.
3. **Câmara Anti-Clipping (3 camadas):** 5 raios em cruz + interseção exata AABB + limites de teto/chão interior + pull-in imediato e pull-out suave + íman de retorno (0,18s em veículo / 3s a pé).
4. **Arranque Web / WebGL:** construir `renderer`, `scene`, mapa base da Pink Street e o **1.º Direito** sincronamente **antes** de qualquer `await`.
5. **Estética e HUD obrigatórios:** **estética de jogo 3D urbano clássico de baixa resolução (início dos anos 2000)** com texturas realistas cruas de baixa fidelidade (nunca estética facetada estilizada), 4:3 clássico em PC, `Helvetica` normal (`400`), músicas **apenas sob pedido**, *cache-busting* `?v=N` nos `<script>`/`<link>` sempre que alterar JS/CSS, e **regra estrita de escuridão** em interiores sem luzes acesas.
6. **REGRA OBRIGATÓRIA ANTI-SOBREPOSIÇÃO DE TEXTURAS (Zero Z-Fighting):**
   - Nunca colocar duas texturas diferentes na mesma cota/plano exato `(X, Y, Z)`.
   - Usar sempre `web/shared/surface_layers.js` (`SurfaceLayers.Y`, `enforceBoxNoOverlap()`, `isFootprintClear()`) e garantir winding CCW `+Y` nas malhas planas OSM (`pinkTris`, `asphaltTris`).
7. **REGRA DE RIGOR, RELEITURA COMPLETA (LOCAL + GITHUB) E PERGUNTAS OBRIGATÓRIAS:**
   - Demorar além do tempo mínimo necessário quando preciso para garantir o mínimo de erros possível.
   - Reler sempre na íntegra os ficheiros afetados, regras do projeto e histórico/estado remoto no GitHub (`git fetch origin`, comparar `HEAD` vs `origin/main`, rever `git status` e `git log` recentes) antes de agir, para nunca passar por cima de trabalho existente.
   - Colocar sempre questões claras ao criador antes de implementar quando houver qualquer dúvida ou risco de sobreposição com algo já feito.
   - Usar ligação direta ao Git/GitHub, leitura direta de ficheiros e auditorias locais rápidas — **NÃO** abrir o agente de browser automaticamente para poupar créditos (salvo pedido explícito).
   - **Atualização do GitHub após TODAS as respostas sem exceção:** após cada resposta (incluindo respostas a perguntas ou explicações), registar resumo em `NOVIDADES.md` + `README.md`, correr `tools/atualizar_novidades.ps1`, fazer `commit` e `git push origin main`.
