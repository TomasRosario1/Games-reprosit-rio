# 📋 Diário de Alterações — Álbum Experimental

> Registo legível de tudo o que mudou **dentro do jogo** (o que vês, ouves e jogas) e **no código** (motores, otimizações, mapas e ferramentas).  
> [⬅️ Voltar à página inicial do repositório (README.md)](README.md) · [🎮 Jogar Online 24/7](https://tomasrosario1.github.io/Games-reprosit-rio/) · [🛰️ Visualizador LiDAR HD](https://tomasrosario1.github.io/Games-reprosit-rio/web/mapa-lidar/)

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
  - **Colisão progressiva & queda de peças 3D:** quanto mais o carro bate, menos funciona — perde potência e velocidade, ganha falhas de ignição (*sputter*) e direção a puxar, emite vapor → fumo escuro → chamas no capô até avariar (`0%`), partindo faróis e **soltando peças 3D que saltam e rolam pela estrada** (retrovisores, para-choques, capô, portas, bagageira e luminoso).
  - **Cabeça do condutor sempre 100% dentro da cabine:** postura rebaixada desde a entrada na porta + verificação geométrica `enforceHeadInsideCabinThree` garante que a cabeça de Nero Dancho nunca sai acima do tejadilho em nenhuma situação.
- **Tráfego & Frota Completa na Zona:** 12 carros autónomos nas 4 faixas da Av. 24 de Julho, Rua do Alecrim e Rua de São Paulo + 12 carros estacionados conduzíveis (`F`) pela Pink Street e Cais do Sodré.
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
