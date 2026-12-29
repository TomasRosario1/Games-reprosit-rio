# Álbum Experimental — Bíblia Criativa, Artística e Técnica
### Banda «Ódio Puro no Meu Peito» · 100% Pink Street / Cais do Sodré, Lisboa · Edição Web 3D (`web/`) & Edição Unity 6 LTS (`unity/`)

| [🆕 Últimas Alterações](#ultimas-alteracoes) | [📜 Diário (`NOVIDADES.md`)](NOVIDADES.md) | [🎮 Jogar Online 24/7](https://tomasrosario1.github.io/Games-reprosit-rio/) | [🧩 Edição Unity (`unity/`)](unity/README.md) | [🛰️ Mapa LiDAR HD](https://tomasrosario1.github.io/Games-reprosit-rio/web/mapa-lidar/) | [📖 Bíblia](#1-identidade-visão-criativa-e-filosofia-de-produção) |
| :---: | :---: | :---: | :---: | :---: | :---: |

---

<a id="ultimas-alteracoes"></a>
## 🆕 Últimas Alterações — O Que Mudou no Jogo e no Código

> **Resumo da fase atual (18 de Dezembro de 2026 · Parte 2):** **Reestruturação Completa da História (M1–M3), «Elocuente» em 2 Pisos VIP, Formação Real (`Santana, Nero Dancho, Delyk Desosa, DJ Samuka + YuriNR5`), Instagrams Reais c/ QR Patrocinado, Perseguição em Tempo Real à Mata c/ Corte Videoclip & Side Quest da Garagem (`web/` & `android/`).**

### 🎮 O que aconteceu dentro do jogo
- **Novo Protagonista 3D Real — Nero (`nero_real.glb`, `game_a.js?v=106`):** criado a partir dos vídeos reais `Nerovideo1.mp4` + `Nerovideo2.mp4` (`483,1 KB`, `3.626` triângulos, `21` ossos + animação `01_andar`), com cabeça completa fechada e projeção fotográfica 3D `1024×1024`, 36 rastas 3D rígidas no osso `head` (sem touca na testa), casaco de cabedal preto, T-shirt branca, cachecol preto com etiqueta cinzenta e fallback automático para `personagem_m_andar.glb`. Pipeline reutilizável em `tools/personagens_video/`.
- **Instagrams Reais nos Cartazes QR (10 pontos):** **6× `@odiopuronomeupeito`** (patrocinado/dourado), **2× `@nerodancho`**, **1× `@delykdesosa`** e **1× `@santanaslimane`**.
- **História Principal (M1 → M2 → M3):** **M1** vai falar com o Manager na **Tasca do Cais** e estreia no **palco novo do «Music Box»** em **Modo Fácil** (`5` pistas); **M2** exige a Pulseira VIP do **Mendigo (?)**, volta ao Manager e passa pelo Segurança para tocar na festa a sério no **2.º Piso VIP do «Elocuente»** após um clarão revelar a **Cabeça de Porco**; **M3** leva o grupo todo de carro desde casa até à Tasca do Cais vazia, seguindo em **perseguição automóvel em tempo real** ao Manager com Cabeça de Porco até à **Mata Nordeste** com corrida final e **corte para o Videoclip**.
- **Casa do Mendigo (`4 + 1 YuriNR5` & Relíquias) + Side Quest da Garagem:** parede de investigação atualizada com **Santana, Nero Dancho, Delyk Desosa, DJ Samuka e YuriNR5**, notas de `100€ NR5`, vinil *«Pele & Osso» / G-$TAR* e placa *«São Paulo · Covilhã»*; missão da Garagem preservada como Side Quest (`+€400`) mantendo a reparação automóvel.
- **Side Quest em 3 Fases — «Casa do Mendigo» (`story_expansion.js`, `interiors.js`, `ui_shell.js`):** ajudar o mendigo na Pink Street desbloqueia a **Pulseira VIP do 2.º Piso do «Elocuente»** (luzes coloridas, 8 dançarinos extra e bebidas grátis €0); segui-lo de carro (`?` ciano no radar) perto da **Av. Ribeira das Naus N.º 31** revela a casa escondida e o código **`4105`**.
- **Acesso Direto à Mata Nordeste (`pink_street_masterplan.js`, `game_a.js`):** removidos os prédios `hg_39` (*NE-2*) e `hg_43` (*NE-3*) em frente a `X = 241.0, Z = -120.3`, abrindo o acesso direto da estrada para o trilho de entrada da mata e alargando os limites exploráveis (`X ≤ 510, Z ≥ -360`) com identificação de zona **`Mata & Vale Nordeste`**.
- **Mata & Vale Alto Arborizado a Nordeste (`pink_street_masterplan.js`, `game_a.js`, `ui_shell.js`):** logo atrás das casas do Pátio Nordeste nasce uma encosta em vale (`0 m` → `~122 m`) revestida por centenas de árvores em 3 arquétipos (folhosas `arbaro_tree_broad_leaved.png` em cartões cruzados 3D, pinheiros cónicos e sobreiros), arbustos, rochas e trilho de terra batida, caminhável/conduzível na encosta baixa (`getForestTerrainY`) e visível no radar e mapa de pausa.
- **Ranhura Exclusiva de Objetos, «Cerveja/Fino» & 17 Ícones Preto-e-Branco (`ui_shell.js`, `mission_runtime.js`, `game_a.js`, `icons/*.svg`):** removido o ícone `🚗`/*Volante* da ranhura do HUD (os carros deixam de aparecer nesse espaço, mantendo o punho ou o objeto equipado); unificado *Imperial*+*Fino* em **`Cerveja/Fino`**; criados 17 ícones monocromáticos preto-e-branco (`#000000`/`#e3e5e1`) idênticos ao `hud_punho.png` para todas as bebidas do bar, comida de roulotte e esquinas, com consumo (`[G]`/Clique) e alternância (`[Q]`/Clique na ranhura).
- **Rodas, Cavas & Piscas em Toda a Frota (`car_physics_fx.js`):** corrigidas as rodas afundadas/descentradas do *Monza SL/E 84* e as saliências do *Táxi* alinhando a face exterior ao chassi real (`computeBodyHalfWidth`), estreitado o bloco mecânico interno para não invadir as cavas dianteiras, colados os 4 piscas âmbar à carroçaria real por *raycast* (`probeCorner` sem flutuar fora dos para-choques), e recortadas cavas de roda reais nos 5 modelos esculpidos (*Compacto*, *Carrinha*, *SUV*, *Pickup*, *PSP*).
- **Sombras nos Objetos & Postes Bilaterais de X em X Metros (`destructible_props.js`, `pink_street_masterplan.js`, `game_a.js`, `ui_shell.js`):** sombras ativas por padrão (`Médio`) em edifícios, veículos, NPCs, postes, guarda-chuvas e bancos com câmara de sombra a acompanhar o jogador; postes de luz instalados nos dois lados das estradas (`26m`), Pink Street/travessas (`22–28m`) e Passadiço (`32m`) sempre com o braço apontado à via e iluminados dinamicamente pelo pool de `6` luzes próximas.
- **Correção da Casa de Nero (N.º 14) & Tasca do Cais (`interiors.js`):** adicionada a fachada exterior do 1.º andar ao `exteriorShellGroup` para eliminar o buraco acima do R/C visto a partir da Rua do Alecrim, e selada a cobertura exterior da Tasca do Cais.
- **Pré-Visualizações Visuais Antes / Depois & Explicação Na Vida Real (`settings_preview.js`, `ui_shell.js`, `game_ui.css`, `game_a.js`):** todas as opções visuais de **Gráficos** (FOV `50°–105°` com cone geométrico, `1×–16×`, AA, sombras, água animada do Tejo, tráfego, neblina, chuva e FPS) e **Ecrã** mostram exemplos visuais ao vivo da Pink Street à direita, com blocos **Antes / Depois** e **Na Vida Real**.
- **Página Dedicada do `Menu Editor` & Deteção Automática (`ui_shell.js`, `game_ui.css`, `mission_runtime.js`):** no separador `Jogo`, o formulário de PIN deixou de ficar visível ao lado das opções; ao clicar em `Menu Editor` abre `#editor-pin-page` apenas com o código (`Entrar` / `Sair`) ou para **`Sair do Modo Editor`**, memorizando automaticamente o estado sem botões de guardar.
- **Correção de Sobreposição + Painéis Explicativos à Direita (`game_ui.css`, `ui_shell.js`):** grelha proporcional `.pm-opt-desc-layout` sem colisão entre valores/barras e texto, com painel dedicado de descrição para cada opção em **Controlos**, **Áudio**, **Ecrã** (Jogador e Editor), **Gráficos**, **Jogo** e **Estatísticas**.
- **Variantes de Controlos para PC, Comando (Gamepad) e Telefone (Tátil) (`ui_shell.js`, `touch_controls.js`, `game_a.js`, `game_ui.css`):** separador `Controlos` dividido nas 3 plataformas com opções dedicadas — no **PC** (sensibilidade do rato, inverter Y/X, esquema *Clássico WASD* ou *Setas + Teclado Num.*), no **Comando** (deteção ao vivo, sensibilidade analógica, zona morta, inverter Y, esquemas *Padrão / Alternativo / Canhoto*, vibração e suporte completo em jogo/condução/ritmo na Web), e no **Telefone** (modo tátil *Automático / Sempre Ligado / Desligado*, sensibilidade de câmara, direção *Deslizar / Setas / Invertido*, tamanho e opacidade dos botões aplicados em tempo real).
- **Modo Jogador vs Modo Editor (`1234`) + `Ecrã` & `Gráficos` Avançados (`ui_shell.js`, `game_ui.css`, `game_a.js`, `mission_runtime.js`):** arranque limpo em Modo Jogador (`Jogo` com *Retomar Jogo*, *Menu Editor* `1234` e *Sair*; `Ecrã` com *Tamanho do Ecrã*, *Ecrã Cheio*, *Brilho do Ecrã* e toggles sem filtros), desbloqueio completo do Modo Editor (com persistência opcional no save), e painel `Gráficos` completo com qualidade de sombras, filtragem anisotrópica, suavização, reflexos/água, iluminação/halos, neblina, FOV, densidade de tráfego, chuva noturna e limite de FPS.
- **Android APK Offline & Controlos Táteis (`android/`, `web/shared/touch_controls.js`, `web/shared/vendor/three/`):** aplicação Android nativa em paisagem servindo `web/` offline via `WebViewAssetLoader`; joystick virtual com corrida no anel exterior, câmara na metade direita, pedais e direção automática ao volante, 5 teclas musicais com multi-toque real e botão de saltar cutscene (PC mantém-se 100% intacto em 4:3).
- **Auto-Save, Rádio Portuguesa, Economia & Garagem (`mission_runtime.js`, `audio_engine.js`, `ui_shell.js`):** gravação automática **GUARDADO** após missões/portas/compras, compras com nomes e preços claros (`€`) em balcões, roulottes e 2 pontos de esquina, reparação automóvel na *Garagem do Videoclip*, e 5 canais de rádio nacionais no carro (`[R]`).
- **PSP `0–5 ★`, Reações Urbanas, Som Espacial, Trânsito & Chuva Noturna (`world_npcs.js`, `npc_traffic_ai.js`, `pink_street_masterplan.js`):** estrelas da PSP abaixo do saldo `€`, perseguição policial e detenção com coima, dispersão à buzina `[H]`, confronto com *Chungas* e reconhecimento pós-Elecuente, piscas + semáforos reais em 4 cruzamentos, som ambiente por zona, micro-feedback nos embates/portas/elevador e toggle **Chuva Noturna** com brilho no chão.
- **Menu In-Game Preto & Âmbar + Mapa Interativo (`web/shared/ui_shell.js`, `game_ui.css`, `audio_engine.js`):** 8 separadores com barra superior limpa e rodapé `DIA / HH:MM / €`, mapa completo da *Pink Street / Cais do Sodré* com marcador GPS clicável sincronizado com o minimapa, barras planas sólidas para SFX/Música/Gráficos e preservação do Editor 3D (`F10`).
- **Fluxo Musical de 3 Ecrãs & Carregamento com Autocolante (`rhythm_5lane.js`, `sticker_loader.js`):** setlist em folha de caderno pautada (`iknowaghost.ttf`) com pré-escuta suave cíclica (30s ligada / 30s silêncio), cartaz de dificuldade em grafiti e autocolante a descascar nos cantos com caixa preta de dicas a rodar de 5 em 5 segundos.
- **Portais Amarelos, Câmara de Porta, Streaming & Correções (`game_a.js`, `pink_street_masterplan.js`, `player_locomotion.js`):** cones invertidos amarelos de entrada/saída, interiores da *Pensão Amor* e *Tasca do Cais* abertos, pés do condutor corrigidos dentro do carro e prédio vermelho `h_42` adicionado.
- **Ruas de 3 Carros (`7,50 m`), Estradas de 5 Carros com Piais (`12,50 m`) e Zero Becos Sem Saída (`web/` + `unity/`):** *Rua Nova do Carvalho / Pink Street* e todas as travessas amarelas livres a `7,50 m` fachada-a-fachada (3 carros), estradas de `8,80 m` (2 vias) + `2 × 1,85 m` de pial (`12,50 m` = 5 carros parede-a-parede sem baias dentro da pista), circulação contínua da *Rua do Alecrim* até ao *Anel Este / Calçada do Ferragial* sem ruas sem saída e ajuste mínimo de blocos (`0` sobreposições), totalmente sincronizado com trânsito AI, spawns, missões, minimapa e `PinkStreetMasterplanBuilder.cs`.
- **Nova Edição Unity 6 LTS em Paralelo com a Edição Web ([unity/](unity/README.md)):** Projeto Unity pronto a abrir nos 2 PCs com paridade base da **Pink Street**, **HUD compacto `128px`** (`4:3` no PC / ecrã inteiro em telemóvel / FPS opcional `F3`), **candeeiros com halo radial + difração nas pestanas**, **6 grupos urbanos de NPCs** (com reações e falas PT-PT próprias), **música sob pedido**, **3 missões da Pink Street** e **Humanoid Animator** pronto para animações Unity/Mixamo + os 6 vídeos gravados.
- **Lista Enxuta de Gravações (`6` vídeos · ~45 s):** [docs/LISTA_GRAVACOES_ANIMACAO.md](docs/LISTA_GRAVACOES_ANIMACAO.md) simplificada para apenas os 6 movimentos de identidade (*Nero Dancho*, Piano, Palco Elecuente, Dança de Pista, Conversa de Cutscenes e Reações Chunga/Beto).
- **Mapa 100% Dedicado à Pink Street & Cais do Sodré:** O jogo concentra-se integralmente na zona real da **Pink Street** (Rua Nova do Carvalho, Rua do Alecrim, Rua de São Paulo, Travessa do Corpo Santo, Praça do Duque da Terceira, Avenida 24 de Julho e frente ribeirinha do Rio Tejo com o Cacilheiro e o horizonte da Ponte 25 de Abril + Cristo Rei).
- **Todos os Espaços e Missões da História na Pink Street:**
  - **Prédio da Pink Street (`1.º Direito` T7, arranque de Nero Dancho):** Átrio em mármore, elevador central (`E`), escada em caracol de 26 degraus, sala com tapete persa, sofá verde, mesa de vidro, louceiro, candeeiro carmim, bandeira *Ódio Puro*, cortinas, janela panorâmica sobre a rua, **Piano Vertical (`E` — 5 pistas)**, cozinha com ventoinha rotativa, WC em azulejo azul e 7 quartos com regra estrita de escuridão.
  - **Bar «Music Box» + Esplanada (Missão 1 — *«Noite no Music Box»*, €150):** No cruzamento da Pink Street com a Rua do Alecrim, com esplanada, balcão de 8,5 m, bancos vermelhos, garrafeira iluminada e áudio espacial.
  - **Discoteca «Elecuente» (Missão 2 — *«Estreia na Elecuente»*, €250):** Junto à Rua de São Paulo a norte da Pink Street, entrada néon púrpura, pista em xadrez, 3 holofotes reativos ao grave, torres PA, palco DJ (`E` — 5 pistas) e público dinâmico de 14 pessoas a entrar fisicamente pela porta.
  - **Garagem do Videoclip (Missão 3 — *«Carro para o Videoclip»*, €400):** Virada para a Av. 24 de Julho, com portão metálico automático de sensor de proximidade, holofotes de estúdio, câmara de cinema e bandeira da banda.
  - **Bares Visitáveis Extra & Bares Reais OSM:** **Pensão Amor** (interior visitável em veludo carmim na Pink Street) e **Tasca do Cais** (interior visitável em azulejo azul junto à Av. 24 de Julho), mais letreiros proporcionais legíveis e toldos nos bares reais (*Velha Senhora*, *Bar do Cais*, *O'Gilins*, *Liverpool*, *The Couch*, *Oslo*, *MALT*, *Copenhagen*, *O Bom O Mau e O Vilão*, *Espumantaria do Cais*, *British Bar*).
- **Máximo Detalhe nas Ruas & Arquitetura Lisboeta:** 98 edifícios reais OpenStreetMap enriquecidos em `InstancedMesh` 3D (socos, frisos, cornijas, beirados de telha terracota, portas de madeira reais, varandas 3D em ferro forjado com mísulas e vasos de plantas, lanternas de fachada e caleiras), guarda-chuvas 3D de 8 gomos com cabos catenários e grinaldas sobre toda a curva da rua rosa, esplanadas com mesas/cadeiras/copos/garrafas/aquecedores a gás, pilaretes, floreiras, caixotes do lixo, tampas de esgoto, semáforos dinâmicos, paragens Carris iluminadas e quiosque verde lisboeta.
- **Máximo Detalhe nas Personagens (55 Pessoas com os 20 Modelos Reais `person_00..19.glb`):** Todos os 20 modelos humanos lisboetas (10 homens + 10 mulheres em 6 estilos urbanos) com animações esqueléticas nativas (`walk`, `idle`, `talk`, `flinch`, `dance`) — peões a passear pela curva da Pink Street, 6 pares a conversar junto aos bares, barmen/seguranças, 5 personagens de missão e 14 dançarinos dinâmicos na Elecuente.
- **Frota 100% Carros, Física *Out on Parole*, Derrapagem, Colisão Progressiva com Queda de Peças & Cabeça 100% na Cabine:** Removidos por completo veículos de duas rodas — o jogo foca-se **exclusivamente em carros** (9 classes de passageiros: **Monza SL/E 84**, **Táxi de Lisboa Preto & Verde**, **Sedan Urbano**, **Hatchback**, **Compacto Citadino**, **Carrinha Familiar**, **SUV Urbano**, **Pickup de Carga** e **Polícia Municipal PSP** com pirilampo animado e 4 rodas independentes). Motor físico dedicado (`web/shared/car_physics_fx.js`) inspirado em *Out on Parole* com **derrapagem real (Pacejka + travão de mão `Espaço`)**, **marcas de pneu no asfalto (`skidmarks`)**, **fumo dos pneus e chiar dinâmico**, **caixa automática de 5 velocidades + conta-rotações**, **colisão OBB/SAT progressiva** (perda gradual de potência, falhas de ignição, direção a puxar, fumo → fumo escuro → fogo no capô → motor avariado a `0%` e **queda física de peças 3D** como retrovisores, para-choques, faróis, capô, portas, bagageira e luminoso), **animação de atropelamento de peões** (voo sobre o capô, queda, recuperação e fuga) e **garantia geométrica absoluta (`enforceHeadInsideCabinThree`)** para a cabeça do protagonista nunca sair fora do tejadilho em nenhuma situação.
- **Parque de Estacionamento do Cais do Sodré & IA de Condutores NPC que Estacionam e Passeiam (`web/shared/npc_traffic_ai.js`):** Construído o **Parque de Estacionamento do Cais do Sodré** (`x ∈ [-54..-22], z ∈ [54..82]`, ligado diretamente à Av. 24 de Julho e à Travessa do Corpo Santo / Pink Street) com **11 lugares pintados**, batentes de roda amarelos, **cancelas automáticas animadas** à entrada/saída, sinal luminoso azul **`P`**, iluminação própria e ícone **`P`** no minimapa + teleporte no Mini-Blender. **14 condutores NPC 3D reais (`person_00..19.glb`)** conduzem pela rede ligada de ruas (Av. 24 de Julho, Rotunda Praça Duque da Terceira, Rua do Alecrim e Rua de São Paulo), respeitam semáforos, peões e trânsito, **estacionam sobretudo no Parque (~78%)** e em 5 lugares de rua (~22%), apagam os faróis, **saem fisicamente do carro** (com a cabeça sempre 100% dentro da cabine), **passeiam a pé pelos passeios até à Pink Street, bares e Cais do Sodré** e regressam mais tarde para fazer marcha-atrás, sair pela cancela e voltar a passear pela cidade!
- **Tráfego & Frota Completa na Zona:** 14 carros conduzidos por NPCs com ciclo completo de condução/estacionamento/passeio + 7 carros livres estacionados conduzíveis (`F`) pela Pink Street e Cais do Sodré (todos os carros estacionados pelos NPCs são também conduzíveis com `F`).
- **Península Natural da Pink Street, Minimapa pelo Corpo, Rato Oculto, Faróis Colados & Prédio Selado:** Península costeira banhada pelo Rio Tejo em 3 lados com paredões de granito, gradeamento ribeirinho em ferro forjado e contenção natural da encosta a Norte (reduzindo barreiras invisíveis apenas aos 4 túneis viários, agora **visíveis a vermelho translúcido** e alternáveis em `Gráficos / LOD`); minimapa rodado pela **orientação do corpo** do personagem/veículo; jogo em **Pointer Lock com cursor do rato oculto**; faróis dianteiros e farolins traseiros medidos por *raycast* diretamente na carroçaria de cada veículo 3D (zero faróis no ar); e **Prédio da Pink Street (`1.º Direito`)** totalmente selado (zero buracos exteriores/escadas) com sofá deslocado para a parede Oeste para saída ampla e desimpedida.
- **Músicas Desbloqueáveis em Sequência & Piano 5 Pistas Sincronizado (`Fácil`, `Médio`, `Extrime`):** Apenas a 1.ª faixa começa desbloqueada — completar uma música inteira no Piano ou na Elecuente desbloqueia a seguinte (guardado em `localStorage`); o minijogo de 5 pistas usa agora **velocidade linear constante** (zero mudanças de ritmo ao carregar nas teclas) e análise real de picos de áudio (`AudioContext.decodeAudioData`) nas 3 dificuldades **`Fácil`**, **`Médio`** e **`Extrime`**.
- **Capa Pintada Semi-Realista, Editor Visual de Menus (`F9`), Stencil Cinzento Escuro (`3 s`), Luzes com Difração nas Pestanas & HUD Compacto (`128px`):** Protagonista único **Nero Dancho**, ecrã de carregamento em cartão cinzento escuro com spray branco *«Ódio Puro no Meu Peito»* (**3 segundos** após retirar o cartão), candeeiros com **halo radial progressivo + encandeamento horizontal por difração palpebral** (`light_glare.js`), ambiente dinâmico por **local e hora** (`filters_20.js`), **6 grupos urbanos de NPCs** com comportamento e falas próprias (`npc_variants.js` + `frases_feitas.js`), HUD compacto de `128px` com punho transparente e FPS opcional, música sob pedido e **Visualizador 3D LiDAR HD da Pink Street** ([web/mapa-lidar/](web/mapa-lidar/index.html)).

### 💻 O que aconteceu no código e nas ferramentas
- **Regra Permanente de Registo & Push no GitHub (`AGENTS.md`, `web/PROJECT_CONTEXT.md`, `NOVIDADES.md`):** todas as respostas (incluindo dúvidas, explicações e revisões) passam a atualizar automaticamente `NOVIDADES.md`, `README.md` (via `tools/atualizar_novidades.ps1`) e o ramo `main` no GitHub.
- **Android Emulator Oficial & Arranque Automático (`android/instalar_e_abrir_emulador.ps1`, `android/abrir_emulador.bat`, `android/ativar_aceleracao_emulador.bat`):** instalação automática de `emulator` + `system-images;android-34;google_apis;x86_64`, criação do AVD `AlbumExperimental_Phone` em paisagem com aceleração `WHPX`, instalação do `.apk` via `adb install -r` e abertura direta no emulador oficial.
- **Simulação em Modo Telemóvel no PC & Diagnóstico de Emulador Android ([touch_controls.js](web/shared/touch_controls.js), [servidor_local.ps1](web/servidor_local.ps1), `android/`):** teste imediato no browser como smartphone via `http://127.0.0.1:8080/versao-a/?touch=1` + Simulador de Dispositivo (`F12` → `Ctrl + Shift + M` em paisagem); verificado SDK mínimo em `%LOCALAPPDATA%\Android\Sdk` sem módulo `emulator`/`system-images` e `7,97 GB` livres em `C:\` (`AlbumExperimental-Android.apk` pronto com `65,54 MB`).
- **Edição Unity 6 LTS + Fonte Única de Assets ([unity/](unity/README.md) + [unity/sincronizar_assets_web.bat](unity/sincronizar_assets_web.bat)):** Estrutura Unity completa (`Packages/manifest.json` com URP + `glTFast`, `ProjectSettings/` em Force Text, `.gitignore` blindado contra `Library/`/`Temp/`, scripts C# em `unity/Assets/Scripts/` e menu `Álbum Experimental` no Unity Editor para sincronizar assets de `web/` e gerar a cena Pink Street em 2 cliques) + regra permanente de atualização simultânea em [AGENTS.md](AGENTS.md).
- **Motor Principal Exclusivo Pink Street ([web/versao-a/game_a.js](web/versao-a/game_a.js) + [web/versao-a/pink_street_details.js](web/versao-a/pink_street_details.js)):** Mapa centrado em `(0, 0)` a partir dos dados OSM reais da Pink Street ([web/assets/maps/pink_street_osm.json](web/assets/maps/pink_street_osm.json)), carregamento progressivo dos 20 `.glb` humanos com `SkeletonUtils.clone` e transições `fadeIn/fadeOut` nas 11 animações, patrulha diagonal por waypoints na curva da rua rosa, grelha espacial de colisões (`colliderGrid`) e setores fundidos com *distance culling*.
- **Luzes com Difração Palpebral, Atmosfera Dinâmica & Personalidade dos 6 Grupos ([web/shared/](web/shared/)):** Novo módulo [light_glare.js](web/shared/light_glare.js) (halo circular que se dissolve do centro para as pontas + traços horizontais de difração nas pestanas quando a câmara olha para a luz), filtro dinâmico por local/hora em [filters_20.js](web/shared/filters_20.js), perfis e diálogos PT-PT dos 6 grupos urbanos em [npc_variants.js](web/shared/npc_variants.js) e [frases_feitas.js](web/shared/frases_feitas.js), e pausa pós-stencil ajustada para **3 segundos** em [loading_screen.js](web/shared/loading_screen.js).
- **Regra Anti-Sobreposição ([web/shared/surface_layers.js](web/shared/surface_layers.js)):** Hierarquia vertical rigorosa, zonas reservadas para os 6 edifícios heróis + vias e garantia de winding CCW `+Y` nas malhas planas OSM (`pinkTris` e `asphaltTris`).
- **IA de Trânsito, Parque de Estacionamento & Ciclo Condutor–Peão ([web/shared/npc_traffic_ai.js](web/shared/npc_traffic_ai.js)):** Grafo rodoviário ligado + grafo pedonal de 26 nós de passeio, gestão de 16 lugares (11 no Parque do Cais + 5 na rua), manobras suaves de entrada e marcha-atrás, respeito pelos semáforos dinâmicos, pose esquelética de condução com clamp de tejadilho nos NPCs e reação PT-PT caso o jogador leve o carro com `F`.
- **Motor Automóvel, Dano Progressivo & Efeitos de Estrada ([web/shared/car_physics_fx.js](web/shared/car_physics_fx.js)):** Novo módulo dedicado 100% a carros com frota esculpida de passageiros (4 rodas que viram/giram/comprimem), física de derrapagem Pacejka + 5 mudanças, buffer de 2.200 segmentos de marcas de pneu no asfalto, fumo/faíscas/vidro/fogo, peças 3D destacáveis em colisão, atropelamento animado de NPCs, indicador de mudança + barra de integridade no velocímetro (`ui_shell.js`) e garra geométrica de cabine em [player_locomotion.js](web/shared/player_locomotion.js).
- **Módulos Partilhados Atualizados ([web/shared/](web/shared/)):** Radar redesenhado exclusivamente para a Pink Street / Cais do Sodré / Tejo em [ui_shell.js](web/shared/ui_shell.js), missões e cutscenes 100% Pink Street em [missions_data.js](web/shared/missions_data.js), áudio automóvel de 5 mudanças + chiar de pneu + embates + queda de peças em [audio_engine.js](web/shared/audio_engine.js) e Assistente IA 100% carros em [ai_editor_core.js](web/shared/ai_editor_core.js).

<details>
<summary><strong>📜 Ver últimos registos técnicos no GitHub (gerado automaticamente · clica para abrir)</strong></summary>

<!-- AUTO-NOVIDADES:START -->
_Atualizado em: **29/12/2026 01:59** (branch `main`)_

| Data | Registo | Zona | Resumo da Alteração |
| :--- | :--- | :--- | :--- |
| 29/12 01:10 | `846d620` | Jogo + Código | fix(elevator): inverter ordem (2o, 1o, R/C), borda amarela so no selecionado e interior amarelo no andar atual |
| 29/12 01:03 | `e643210` | Jogo + Código | fix(controls): comando 100% em todos os overlays/menus/musica + inventario D-Pad + elevador minimalista (R/C, 1o, 2o) + QR apenas decorativos |
| 29/12 00:42 | `1d3a433` | Jogo + Código | feat(interiors): 3D blueprints — Casa de Nero T4 + escada quadrada + 2o andar + portas [E] + bares em L + mesas com cadeiras + mendigo + garagem |
| 29/12 00:29 | `2d12000` | Código / Docs | Sync automatico (DESKTOP-PD7LLOA - 2026-12-29 00:29) — `tools/personagens_video/construir_personagem_blender.py, tools/personagens_video/extrair_e_montar_atlas.py, tools/personagens_video/gerar_texturas_acessorios.py (+19)` |
| 28/12 23:59 | `7f67d29` | Código / Docs | Sync automatico (DESKTOP-PD7LLOA - 2026-12-28 23:59) — `tools/personagens_video/extrair_e_montar_atlas.py, tools/personagens_video/extrair_frames.py, tools/personagens_video/out/nero_real/_cp1_costas.png (+20)` |
| 28/12 23:29 | `6469b08` | Código / Docs | Sync automatico (DESKTOP-PD7LLOA - 2026-12-28 23:29) — `tools/personagens_video/extrair_frames.py, tools/personagens_video/inspect_glb_uv.py, tools/personagens_video/manifest_nero.json (+14)` |
| 28/12 20:53 | `a991386` | Jogo + Código | Iniciar sempre em casa (1.º Direito) ao reiniciar ou retomar o jogo |
| 28/12 20:47 | `cab7916` | Jogo + Código | Corrigir crash ReferenceError em story_expansion que impedia os carros de nascer e blindar frota no inicio/fim/save |
| 28/12 20:27 | `14dc56d` | Jogo + Código | Feat: anel de trafego GTA SA, 2 parques vivos (Sul/Oeste), mais carros nas casas e alarmes PSP |
| 28/12 19:51 | `6d050e4` | Jogo + Código | Fix: detecao fiavel de comando (sessionStorage + filtro fantasma) e troca instantanea nos prompts |
| 28/12 19:43 | `5d69403` | Jogo + Código | Feat: adaptar automaticamente botoes de interacao, conducao, radio e pistas ao comando |
| 28/12 19:33 | `f5812f0` | Jogo + Código | Feat: controlo 100% por comando na abertura, Menu Principal, Pausa, Lojas e Setlist |
<!-- AUTO-NOVIDADES:END -->

> Queres o histórico completo detalhado por data? Abre **[NOVIDADES.md](NOVIDADES.md)** (ou corre `tools/atualizar_novidades.ps1` para refrescar esta tabela).

</details>

---

> **Jogar Agora Online**
> - **Portal Web (Menu Principal):** https://tomasrosario1.github.io/Games-reprosit-rio/
> - **Jogo Oficial (Three.js · 100% Pink Street, Lisboa):** https://tomasrosario1.github.io/Games-reprosit-rio/web/versao-a/
> - **Sandbox 3D (Sítio de Testes Isolado):** https://tomasrosario1.github.io/Games-reprosit-rio/web/sandbox/
> - **Visualizador 3D LiDAR (Pink Street HD):** https://tomasrosario1.github.io/Games-reprosit-rio/web/mapa-lidar/

> **Propósito deste documento:** Obra de referência definitiva de *«Álbum Experimental»*, consolidando neste único repositório (`TomasRosario1/Games-reprosit-rio`) a visão criativa 100% centrada na **Pink Street / Cais do Sodré**, todas as referências artísticas ([Ter como referencia](<Ter como referencia>)), os modelos 3D reais (`.glb`/`.gltf`), os 22 efeitos/filtros visuais e a Edição Web jogável (`web/`).

---

## 1. Identidade, Visão Criativa e Filosofia de Produção

- **Título Oficial do Jogo:** **Álbum Experimental**
- **Universo Musical:** Disco e narrativa interativa da banda **«Ódio Puro no Meu Peito»**, passada numa noite densa, viva e detalhada **exclusivamente na zona da Pink Street / Cais do Sodré, em Lisboa**.
- **Protagonista Único:** **Nero Dancho** (Voz & Letras · «Ódio Puro no Meu Peito»).
- **Objetivo Visual:** **Jogo 3D urbano clássico de baixa resolução / baixa qualidade do início dos anos 2000 (género GTA III)** — **não é estética estilizada/facetada**, mas sim um mundo 3D realista de baixa fidelidade com texturas urbanas clássicas, neblina atmosférica, iluminação de sódio e proporção `4:3`, respeitando as **74 técnicas gráficas clássicas** documentadas em [Ter como referencia](<Ter como referencia>), sem aparência de cubos ou voxels e com o máximo pormenor nas fachadas, ruas, esplanadas e personagens de Lisboa.
- **Formato de Ecrã Obrigatório (PC) & Adaptação Mobile:** **Proporção clássica `4:3`** com moldura negra lateral em monitores panorâmicos — **exceto quando aberto em telemóvel**, onde assume automaticamente uma versão adaptada a ecrã inteiro tátil (`@media (hover: none) and (pointer: coarse)`).
- **Tipografia Oficial & Mapa Completo das Fontes (`web/assets/fonts/`):**

| Fonte / Ficheiro | Nome CSS | Onde é usada no jogo |
| :--- | :--- | :--- |
| **Helvetica** (normal `400` · Bold `700` no banner) | `Helvetica Neue, Helvetica, Arial` | Tipografia global da interface: HUD (incluindo o dinheiro verde `€000000050`), menus de pausa, opções, briefing, controlos e editor (`Helvetica Bold 700` exclusivo no banner dourado **`MISSÃO CUMPRIDA`** e navegação do menu principal). |
| **[pricedown.otf](web/assets/fonts/pricedown.otf)** | `AlbumWordmark` | Logótipo empilhado **«Ódio Puro no Meu Peito»** no Menu Inicial, emblema `OP` e animação de **Stencil** no Ecrã de Carregamento *(sem ligaduras automáticas via `noLiga()`)*. |
| **[futura_legendas.otf](web/assets/fonts/futura_legendas.otf)** | `AlbumLegendas` | Legendas cinematográficas das **cutscenes** e diálogos/falas de NPCs com tecla `E` *(estética CRT de baixa resolução intencional)*. |
| **[penny_placas_rua.ttf](web/assets/fonts/penny_placas_rua.ttf)** | `AlbumPlacasRua` | **Placas toponímicas** das ruas lisboetas (Rua Nova do Carvalho / Pink Street, Cais do Sodré, Praça do Duque da Terceira). |
| **[white_grafitis.ttf](web/assets/fonts/white_grafitis.ttf)** | `AlbumGrafiti` | **Grafitis urbanos** e tags artísticas nas paredes da cidade. |

### 1.1. Estrutura da Edição Web (`web/`)
| Módulo | Pasta | Função |
| :--- | :--- | :--- |
| **Menu Principal** | `web/index.html` | Capa semi-realista de Nero Dancho, introdução cinematográfica (8,2 s), acesso direto ao jogo na Pink Street, Sítio de Testes e Editor Visual de Menus (`F9`). |
| **Jogo Oficial (Three.js)** | `web/versao-a/` | Mapa 100% **Pink Street / Cais do Sodré** (`game_a.js` + `pink_street_details.js`), 98 edifícios OSM reais, 6 espaços interiores visitáveis, 3 missões, 6 cutscenes, 55 pessoas (`person_00..19.glb`) e frota 3D real. |
| **Sandbox 3D (Sítio de Testes)** | `web/sandbox/` | Showroom técnico isolado da história para testar os 20 carros, personagens, objetos, materiais PBR e pista oval de drift/colisões. |
| **Visualizador LiDAR HD** | `web/mapa-lidar/` | Visualizador 3D da nuvem real de **74 mil pontos LiDAR HD** da Pink Street com comparador Base vs HD. |

---

## 2. Geografia, Escala Real e Mapa Exclusivo da Pink Street / Cais do Sodré

- **Escala métrica real (`1 unidade = 1 metro`):** Toda a área jogável é centrada na **Rua Nova do Carvalho (Pink Street)** em `(0, 0)` (`x ∈ [-168..+168] m`, `z ∈ [-106..+132] m`), delimitada naturalmente pela **encosta urbana de Lisboa a Norte** e pela **frente ribeirinha do Rio Tejo a Sul** (com o Cacilheiro animado e a silhueta iluminada da Ponte 25 de Abril + Cristo Rei no horizonte).
- **Malha Real da Pink Street (`pink_street_osm.json`):** **98 edifícios reais OpenStreetMap**, **53 triângulos de pavimento rosa** (`pink_paving.png`), **857 triângulos de asfalto**, **21 estabelecimentos reais** e **24 candeeiros** enriquecidos com arquitetura 3D lisboeta.
- **Artérias Principais:**
  - **Rua Nova do Carvalho (Pink Street):** Pavimento rosa sob guarda-chuvas 3D de 8 gomos, cabos catenários, grinaldas luminosas, esplanadas com aquecedores a gás, bares reais e peões a passear pela curva da rua.
  - **Rua do Alecrim:** Eixo norte-sul que cruza a Pink Street junto ao Bar *Music Box* e desce à Praça do Duque da Terceira.
  - **Rua de São Paulo & Travessa de São Paulo:** Eixo a norte da Pink Street que liga diretamente à entrada néon da Discoteca *Elecuente*.
  - **Travessa do Corpo Santo:** Rua em frente ao Prédio do `1.º Direito` (arranque de Nero Dancho) ligando a Pink Street à Av. 24 de Julho.
  - **Praça do Duque da Terceira, Av. 24 de Julho & Cais do Sodré:** Jardim e monumento, avenida de 4 faixas com trânsito autónomo, semáforos dinâmicos, paragens Carris iluminadas, quiosque verde lisboeta, bancos ribeirinhos, cabeços de amarração e escadaria de pedra sobre o Tejo.

```mermaid
flowchart TD
  NORTE["ENCOSTA URBANA DE LISBOA (Norte · z = -106m)"]
  ELE["E · DISCOTECA «ELECUENTE» (Rua de São Paulo · -46, -43 · Palco DJ 5 Pistas)"]
  PA["BAR «PENSÃO AMOR» (Pink Street · -10, -19 · Interior Visitável)"]
  PS["PINK STREET · RUA NOVA DO CARVALHO (Pavimento Rosa · Guarda-chuvas 3D · Bares Reais)"]
  MB["M · BAR «MUSIC BOX» + ESPLANADA (Cruzamento Alecrim · 30, +7)"]
  CASA["CASA · PRÉDIO DA PINK STREET (1.º Direito T7 · Piano · Elevador · Escada Caracol · -28, +28)"]
  TC["TASCA DO CAIS (Oeste · -64, +65 · Interior Visitável)"]
  PRACA["PRAÇA DO DUQUE DA TERCEIRA (Jardim & Monumento · +12, +70)"]
  GAR["G · GARAGEM DO VIDEOCLIP (Este · +56, +64 · Portão Automático)"]
  AV24["AVENIDA 24 DE JULHO (4 Faixas Trânsito · Semáforos · Paragens Carris · z = +94m)"]
  TEJO["CAIS DO SODRÉ · RIO TEJO (Quiosque · Cacilheiro · Horizonte Ponte 25 de Abril + Cristo Rei)"]

  NORTE --- ELE
  ELE --- PA
  PA --- PS
  PS --- MB
  PS --- CASA
  CASA --- PRACA
  TC --- AV24
  PRACA --- AV24
  GAR --- AV24
  AV24 --- TEJO
```

---

## 3. Direção de Fotografia, 22 Filtros Visuais e Regra Estrita de Escuridão

- **Regra Global de Iluminação Realista:**
  - **Halo Radial Progressivo & Difração nas Pestanas (`web/shared/light_glare.js`):** As luzes dos candeeiros projetam um círculo luminoso em que o centro é sempre mais claro e a luz vai dissolvendo progressivamente até às pontas. Quando a câmara em 3.ª pessoa olha na direção da luz, cria um efeito de encandeamento com **traços horizontais de desfoque** e micro-raios, reproduzindo a difração nas pestanas e fenda palpebral (olhos semicerrados).
  - **Escuridão Realista em Interiores:** As divisões fechadas sem fonte luminosa acesa ficam naturalmente escuras. No exterior dominam o céu noturno estrelado, os **candeeiros de vapor de sódio (`#FFA445`)**, grinaldas rosa/âmbar da Pink Street, letreiros dos bares e faróis reais; nos interiores (`1.º Direito`, `Music Box`, `Elecuente`, `Garagem`, `Pensão Amor`, `Tasca do Cais`) a luz ambiente cai para `~0,03` e apenas as fontes físicas iluminam (lustres, abajur carmim, velas do piano, ventoinha da cozinha, interruptor `E` no Quarto 1, holofotes da *Elecuente* reativos ao grave e holofotes de estúdio da Garagem).
- **Atmosfera Dinâmica por Local e Hora + 22 Filtros Visuais Editáveis (`web/shared/filters_20.js`):** Dependendo do local (Pink Street, interior da casa, Music Box, Elecuente, Garagem, frente do Tejo) e da hora do dia, o ambiente muda subtilmente de tonalidade como um filtro automático, somado aos 22 filtros editáveis (nevoeiro atmosférico, brilho, gradação de cor, vinheta, scanlines e sliders guardados em `localStorage`, com 100% identidade própria em `web/`).
- **Texturas PBR Reais (`web/assets/textures/`):** Fachadas pombalinas (`facade_0..3` + emissão), pavimento rosa (`pink_paving.png`), calçada portuguesa, asfalto, telha terracota, azulejo azul lisboeta, estuque, soalho de madeira, tijolo, betão, aço ondulado, portão real de garagem, tapete persa e porta de vidro martelado.

---

## 4. Espaços Visitáveis da História na Pink Street

### 4.1. Prédio da Pink Street (`1.º Direito` T7 · `-38..-22, +18..+52`)
- **Átrio R/C em Mármore + Elevador Central (`-28, +28`):** Tecla **`E`** desloca a cabine entre o R/C e o 1.º Andar (`y = 4,2 m`).
- **Escada:** Em torno do elevador, ocupando o espaço entre a caixa do elevador e as paredes (com expansão prevista para abrir os restantes pisos do prédio com portas interativas).
- **Apartamento `1.º Direito` T7 (`y = 4,2..8,0 m`):** Corredor com 2 lustres vintage e portas brancas de vidro martelado, Sala de Estar (tapete persa, sofá verde, mesa de vidro, louceiro, candeeiro carmim, bandeira *Ódio Puro*, cortinas, janela panorâmica e **Piano Vertical Preto `[E]`** com 5 pistas), Cozinha com ventoinha dourada rotativa e mesa, Casa de Banho em azulejo azul e 7 Quartos (Quarto 1 com candeeiro interativo `E`).

### 4.2. Bares, Clube & Estúdio Visitáveis na Zona da Pink Street
1. **Bar «Music Box» + Esplanada (`+22..+38, -2..+16`):** No cruzamento da Pink Street com a Rua do Alecrim; esplanada com guarda-sóis bordeaux e cadeiras, balcão de `8,5 m`, 6 bancos vermelhos, garrafeira iluminada, áudio espacial 3D e o Gerente (Missão 1).
2. **Bar «Pensão Amor» (`-18..-2, -26..-12`):** Diretamente sobre a Pink Street; interior visitável com paredes e sofás em veludo carmim, balcão e iluminação íntima rosa-quente.
3. **Discoteca «Elecuente» (`-56..-36, -56..-30`):** Junto à Rua de São Paulo a norte da Pink Street; néon púrpura, porteiro, pista em xadrez, 3 holofotes móveis reativos ao grave (`AnalyserNode`), 2 torres PA gigantes, palco DJ (`E` inicia atuação 5 pistas) e público dinâmico de 14 pessoas que entram e saem pela porta física.
4. **Tasca do Cais (`-72..-56, +58..+72`):** Virada para a Av. 24 de Julho; interior tradicional de fado com azulejos azuis, teto de madeira, candeeiros suspensos e mesas com velas.
5. **Garagem do Videoclip (`+46..+66, +54..+74`):** Virada a Sul para a Av. 24 de Julho; portão metálico automático (`6,0 × 3,85 m`) com sensor de proximidade (`11,5 m`) e som de motor, bandeira *Ódio Puro*, prateleiras, pneus, holofotes de estúdio e câmara de cinema em tripé (Missão 3).

---

## 5. Personagens 3D Reais (`person_00..19.glb`), Locomoção & Frota

### 5.1. Protagonista & Todos os 20 Modelos Humanos Lisboetas
- **Protagonista Único — Nero Dancho:** Locomoção orgânica v2 (`web/shared/player_locomotion.js` — molas de 2.ª ordem, arranque suave, pivot 180°, agachamento real `C`, combo de 4 socos, câmara anti-clipping de 3 camadas e poses completas de condução).
- **55 Pessoas Vivas com Todos os 20 Modelos Reais (`web/assets/characters/person_00..19.glb`):** 10 homens (`00..09`) e 10 mulheres (`10..19`) divididos em **6 grupos urbanos** (*Beto, Alternativo, Chunga/Urbano, Emo, Normal/Casual, Indie*), 18 ossos e **11 animações esqueléticas nativas** (`idle`, `walk`, `run`, `crouch`, `talk`, `flinch`, `dance`) — consoante o grupo em que estão inseridos, agem de forma diferente (velocidade de passo, confronto no caso *Chunga/Urbano*, fuga acelerada nos perfis *Beto* e *Emo*) e dizem frases típicas do seu grupo (`web/shared/npc_variants.js` + `web/shared/frases_feitas.js`):
  - **16 peões em patrulha** ao longo da curva da Pink Street, Rua do Alecrim, Rua de São Paulo, Travessa do Corpo Santo e frente ribeirinha do Cais do Sodré.
  - **12 pessoas em 6 pares sociais a conversar** (animação nativa `talk`) fora dos bares, esplanadas e quiosque.
  - **4 barmen e seguranças** nos bares visitáveis + **5 personagens de missão**.
  - **14 dançarinos dinâmicos** dentro da *Elecuente* com animação nativa `dance` e entrada/saída a pé (`walk`) pela porta física.
  - Conversação direta `[E]` com qualquer pessoa da rua (`web/shared/frases_feitas.js`, virando-se para o protagonista em animação `talk`).

### 5.2. Frota 100% Carros, Física de Estrada, Dano Progressivo & Tráfego na Pink Street
- **Foco Exclusivo em Carros (9 Classes · Alinhados a `+Z`):** **Monza SL/E 84**, **Táxi de Lisboa Preto & Verde**, **Sedan Urbano**, **Hatchback** (modelos `.glb`/`.gltf` reais) e **Compacto Citadino**, **Carrinha Familiar**, **SUV Urbano**, **Pickup de Carga** e **Polícia Municipal PSP** (modelos 3D esculpidos com interior, vidros translúcidos e **4 rodas independentes** que viram, rodam e amortecem).
- **14 Carros Conduzidos por NPCs + Parque de Estacionamento do Cais do Sodré (`web/shared/npc_traffic_ai.js`):** Os condutores NPC circulam por uma rede ligada de ruas (**Av. 24 de Julho**, **Rotunda da Praça do Duque da Terceira**, **Rua do Alecrim** e **Rua de São Paulo**), respeitam semáforos e peões, **estacionam sobretudo no Parque de Estacionamento do Cais do Sodré** (11 lugares pintados com cancelas automáticas e sinal `P`, ~78% de preferência) e em 5 lugares junto aos passeios (~22%), **saem fisicamente do carro**, **passeiam a pé pela Pink Street, bares e frente ribeirinha do Tejo** e regressam depois ao carro para fazer marcha-atrás e voltar a conduzir. Somam-se **7 carros livres estacionados (`F`)** em pontos-chave, todos com faróis colados por *raycast* e **cabeça do condutor garantidamente 100% dentro da cabine** (`enforceHeadInsideCabinThree`).
- **Comportamento na Estrada, Derrapagem & Atropelamento (`web/shared/car_physics_fx.js`):** Física 2D com curva de aderência Pacejka, travão de mão (`Espaço`) para drift controlado, **marcas de pneu negras no asfalto (`skidmarks`)**, **fumo dos pneus** e chiar de borracha no áudio, caixa automática de 5 mudanças com RPM, suspensão de 4 cantos e **animação realista de atropelamento de peões** (projeção sobre o capô, queda no chão, recuperação e fuga).
- **Colisão Progressiva & Queda Física de Peças Reais do Próprio Carro:** Quanto mais o carro colide contra muros ou outros carros, menos funciona — perde velocidade máxima e aceleração, ganha falhas de ignição (*sputter*) e desvio de direção, emite vapor (`<75%`) → fumo cinzento/negro (`<45%`) → chamas no capô (`<20%`) até parar a `0%` (**AVARIADO**). **Todas as peças que saltam são peças reais do próprio carro** (nos modelos esculpidos são peças estruturais modulares sem duplicados; nos modelos `.glb`/`.gltf` como o Monza e o Táxi os triângulos/sub-malhas originais são extraídos diretamente da malha base): faróis/farolins, retrovisores, para-choques, grelha, capô, portas laterais, bagageira e luminoso caem para a estrada e **ficam fisicamente em falta na carroçaria**, expondo o motor 3D, radiador e interior!
- **Referências Oficiais de Modelação & Física Automóvel:**
  - **Inspiração de Modelos 3D de Carros:** [Generic Passenger Car Pack (Comrade1280 · Sketchfab)](https://sketchfab.com/3d-models/generic-passenger-car-pack-20f9af9b8a404d5cb022ac6fe87f21f5)
  - **Referência de Animação, Comportamento na Estrada, Skidmarks, Fumo, Dano Progressivo e Atropelamento:** [Out on Parole (shaydex-codes · GitHub)](https://github.com/shaydex-codes/outonparole/tree/main)
---

## 6. HUD, Minimapa da Pink Street, Campanha (3 Missões · 6 Cutscenes) e 5 Pistas

- **Radar Circular Preto e Branco (`web/shared/ui_shell.js`):** Desenhado especificamente para a **Pink Street** (faixa rosa diagonal), Rua do Alecrim, Rua de São Paulo, Travessa do Corpo Santo, Praça do Duque da Terceira, Av. 24 de Julho e Rio Tejo, com marcadores de missão (`A`, `M`, `P`, `E`, `R`, `G`) e ícones de todos os locais.
- **3 Missões · 6 Cutscenes Cinematográficas (todas na Pink Street / Cais do Sodré):**
  1. ***«Noite no Music Box»*** (`€150`) — Amigo da Esquina (frente ao `1.º Direito`) → Gerente do Bar *Music Box*.
  2. ***«Estreia na Elecuente»*** (`€250`) — Promotor da Noite (Pink Street) → Visita guiada à *Elecuente* → Atuação Ao Vivo em **5 Pistas**.
  3. ***«Carro para o Videoclip»*** (`€400`) — Realizador (Cais do Sodré) → Levar um carro da Av. 24 de Julho para dentro da Garagem automática sob os holofotes.
- **Modo Musical 5 Pistas (`web/shared/rhythm_5lane.js`):** Teclas `D`, `F`, `G`, `J`, `K` em 3 dificuldades (**`Fácil`**, **`Médio`**, **`Extrime`**), jogável no **Piano do `1.º Direito`** e no **Palco da *Elecuente*** com as 7 faixas reais de DANCHO em [web/musicas/](web/musicas/) (desbloqueáveis em sequência e apenas sob pedido) e importação de faixas locais.
- **Menu de Pausa (`ESC`) & Mini-Blender Ao Vivo (`F10`):** Seleção 3D por *raycast*, edição em tempo real, criação de ativos, 8 teleportes rápidos pela Pink Street, 22 filtros visuais, perfis gráficos/LOD e Assistente IA local.

### Controlos
| Ação | Tecla |
| :--- | :--- |
| Mover / Conduzir | `W A S D` ou Setas |
| Andar Calmo / Correr / Tap-Sprint | `Alt` · `Shift` (2× para *Tap-Sprint*) |
| Agachar (Joelho Esquelético) | `C` (`X` ou `Ctrl` no Sandbox) |
| Saltar / Travão de Mão (Drift) | `Espaço` |
| Câmara / Combo 4 Socos | Rato + Roda · `Clique Esquerdo` |
| Interagir / Entrar no Carro / Buzina | `E` · `F` · `H` |
| Pausa / Mini-Blender IA / Músicas | `ESC` · `F10` · `M` |
| Editor Visual do Menu Inicial | `F9` (no ecrã inicial) |

### Correr Localmente & Sincronizar Entre PCs
- **Local no Windows (zero dependências):** duplo clique em [web/abrir_jogo.bat](web/abrir_jogo.bat) e abrir `http://127.0.0.1:8080/`.
- **Sincronizar automaticamente entre PCs:** [web/sincronizar_agora.bat](web/sincronizar_agora.bat) (manual) ou [web/ativar_sync_automatica.bat](web/ativar_sync_automatica.bat) (a cada 5 minutos com notificações nativas do Windows).
- Consultar [web/PROJECT_CONTEXT.md](web/PROJECT_CONTEXT.md) antes de editar código.

### Documentação e Referências no Repositório
- **[Referência Mestre do Criador — 74 Técnicas Visuais & Conceito](<Ter como referencia>)**
- **[Contexto Técnico da Edição Web (Antigravity)](web/PROJECT_CONTEXT.md)**
- **[Design e Decisões (GDD)](docs/GDD.md)** · **[Plano Técnico da Pink Street](docs/PLANO_MAPA_CONTINUO.md)** · **[Próximas Etapas (Roadmap)](docs/ROADMAP.md)**
- **[Revisão Visual Pink Street](docs/REVISAO_LISBOA.md)** · **[Dados OSM & LiDAR da Pink Street](docs/ENTREGAR_MAPAS.md)** · **[Validação do Mapa](docs/VALIDACAO_MAPAS.md)**
- **[Editor Integrado](docs/EDITOR.md)** · **[Validação do Editor](docs/VALIDACAO_EDITOR.md)** · **[Estado das 19 Etapas](docs/ESTADO_19_ETAPAS.md)** · **[Referências Técnicas de NPCs](docs/REFERENCIAS_NPCS.md)** · **[Créditos dos Recursos](assets/CREDITOS.md)**
