# 📋 Diário de Alterações — Álbum Experimental

> Registo legível de tudo o que mudou **dentro do jogo** (o que vês, ouves e jogas) e **no código** (motores, otimizações, mapas e ferramentas).  
> [⬅️ Voltar à página inicial do repositório (README.md)](README.md) · [🎮 Jogar Online 24/7](https://tomasrosario1.github.io/Games-reprosit-rio/) · [🛰️ Visualizador LiDAR HD](https://tomasrosario1.github.io/Games-reprosit-rio/web/mapa-lidar/)

---

## 🗓️ 1 de Dezembro de 2026 — Expansão de Lisboa, Novo HUD, Stencil Cinzento Escuro, LiDAR HD e Notificações de Sync

### 🎮 O que mudou dentro do jogo
- **Mapa Contínuo Expandido (Saldanha → Bairro Alto → Pink Street → Ponte 25 de Abril):** A Edição Web (Versão A) deixou de ficar limitada apenas ao quarteirão do Saldanha e passou a ligar continuamente os vários bairros da história numa única península com relevo real: **Saldanha** (`0 m`) → subida até ao **Bairro Alto** (`+8 m`, com a *Tasca do Bairro / Fado*) → descida até à **Pink Street & Cais do Sodré** (`0 m`, *Pensão Amor* e *Clube Pink Street DJ*) → **Ponte 25 de Abril** sobre o Tejo (`+8,2 m`) até à Margem Sul.
- **Novos ícones no Radar e Teleportes IA:** O radar circular ganhou marcadores para o Bairro Alto, Pink Street, Clube Pink Street e Ponte 25 de Abril, e o Assistente IA (`F10`) passou a aceitar comandos para viajar diretamente para `bairro alto`, `pink street` e `ponte 25 de abril`.
- **Visualizador 3D LiDAR da Pink Street:** Foi criada uma página dedicada ([web/mapa-lidar/](web/mapa-lidar/index.html)) com nuvem de pontos LiDAR real da Pink Street — incluindo versão **HD com 74.324 pontos** e comparador direto entre a nuvem Base e a nuvem HD.
- **Capa do Menu Inicial & Editor Visual Ao Vivo:** A arte da capa do menu inicial (`Nero Dancho` sobre Lisboa e a Ponte 25 de Abril) foi evoluída para pintura semi-realista sem contornos pretos com ajustes finos de detalhe (`?v=6`), e o menu inicial ganhou o botão **Editar Menu** para mover elementos, ajustar cores, fontes e capa em tempo real.
- **Ecrã de Loading em Stencil (Cartão Cinzento Escuro):** O ecrã de carregamento preto passou a mostrar uma folha quadrada limpa de **cartão cinzento escuro** (sem fitas-cola) recortada com *«Ódio Puro no Meu Peito»*; o spray branco preenche as letras sem manchas pretas internas, salpica respingos orgânicos com corrimento mínimo, descola o cartão aos `100%` e segura o grafiti limpo durante **6 segundos** antes de entrar no jogo.
- **HUD Compacto (Largura de 2 Caixas de Soco — `128px`):**
  - Nova ordem no canto superior direito, sem relógio nem etiqueta de zona: **Punho transparente** (`64×64`, fundo transparente e mão opaca) à esquerda + **barra branca/cinzenta de estamina** à direita → **barra vermelha de vida** logo abaixo com largura exata de 2 caixas de soco (`128px`) → **dinheiro verde** (`€000000050`) na fonte original limpa.
  - O contador de **FPS** foi retirado do ecrã por defeito e passou a ser opcional em **Pausa (`ESC`) → Gráficos / LOD → Mostrar FPS**.
- **Áudio Sob Pedido (Músicas Reais da Banda):** O jogo arranca em silêncio no `1.º Direito` e na rua; as 7 faixas reais em [web/musicas/](web/musicas/) só tocam quando usas o **Piano**, quando entras no **Bar «Music Box»** ou na **Discoteca «Elecuente»** (com transição suave na porta), ou quando clicas em **Tocar** no menu `Músicas`.
- **Melhorias de UX & Fim dos Pisos a Piscar:** Prompts de interação com teclas desenhadas (`<kbd>`), anéis subtis no chão nos pontos interativos, avisos discretos no topo central, feedback visual/timing (`CEDO / PERFEITO! / TARDE`) nas 5 pistas e eliminação total de texturas sobrepostas (*Z-fighting*) no `1.º Direito`, estradas e fachadas.

### 💻 O que mudou no código e nas ferramentas
- **Otimização do Motor 3D ([web/versao-a/game_a.js](web/versao-a/game_a.js)):** Implementada grelha espacial de colisões (`colliderGrid` com células de `32 m`), fusão de geometrias (`mergeNonIndexedGeos`) para reduzir *draw calls* e agrupamento por setores OSM (`osmSectorGroups`) para *distance culling* suave no mapa expandido de Lisboa ([lisboa_historia_osm.json](web/assets/maps/lisboa_historia_osm.json)).
- **Regra Permanente Anti-Sobreposição ([web/shared/surface_layers.js](web/shared/surface_layers.js)):** Criada camada central `window.SurfaceLayers` com cotas oficiais (`SurfaceLayers.Y`), verificação automática de caixas (`enforceBoxNoOverlap`) e validação de área livre (`isFootprintClear`) para edifícios OSM, documentada em [AGENTS.md](AGENTS.md) e [web/PROJECT_CONTEXT.md](web/PROJECT_CONTEXT.md).
- **Motor Canvas de Stencil ([web/shared/loading_screen.js](web/shared/loading_screen.js)):** Composição em buffers *offscreen* separados (parede, letras puras, máscara de spray por faixas verticais sem sobreposição, cartão cinzento escuro recortado e *overspray* que sai com o cartão), com `noLiga()` para quebrar ligaduras automáticas da fonte.
- **Interface & HUD ([web/shared/game_ui.css](web/shared/game_ui.css), [web/shared/ui_shell.js](web/shared/ui_shell.js), [web/index.html](web/index.html)):** Layout compacto de `128px`, persistência de `Mostrar FPS` e tema personalizado (`album_menu_theme_v1`) em `localStorage`, e ícone processado [hud_punho.png](web/assets/textures/hud_punho.png).
- **Dados LiDAR HD ([Mapa/](Mapa/), [web/assets/maps/](web/assets/maps/), [web/mapa-lidar/index.html](web/mapa-lidar/index.html)):** Adicionados `Pink streat.csv` (19k pontos) e `Pink mais qualidade.csv` / `pink_street_hd.csv` (74k pontos) com suporte a `.csv` no servidor local ([web/servidor_local.ps1](web/servidor_local.ps1)).
- **Sincronização Automática com Notificações Interativas ([web/sincronizar_pcs.ps1](web/sincronizar_pcs.ps1)):**
  - Corrigida a tarefa agendada do Windows em [web/ativar_sync_automatica.bat](web/ativar_sync_automatica.bat) (fim do pop-up de erro do Windows Script Host) e reparados os caminhos `.ps1` em [web/sincronizar_agora.bat](web/sincronizar_agora.bat) e [web/abrir_jogo.bat](web/abrir_jogo.bat).
  - Adicionadas notificações interativas nativas no canto inferior direito do Windows com botões clicáveis (*Atualizar Agora / Enviar Agora / Adiar / Usar Outro PC / Manter Este PC*) e atalho de teste [web/testar_notificacao_sync.bat](web/testar_notificacao_sync.bat).
- **Identidade Própria na Pasta `web/` e Documentação:** Removidos nomes de jogos/consolas externas de todo o código jogável em `web/` (mantidos apenas em documentos de referência), criada lista de gravações de animação ([docs/LISTA_GRAVACOES_ANIMACAO.md](docs/LISTA_GRAVACOES_ANIMACAO.md)) e adicionada esta aba inicial de novidades no GitHub ([tools/atualizar_novidades.ps1](tools/atualizar_novidades.ps1)).

---

## 🗓️ 29–30 de Novembro de 2026 — Edição Web Completa Unificada no Repositório

### 🎮 O que mudou dentro do jogo
- Unificação da **Edição Web completa** (`Versão A Three.js`, `Versão B Babylon.js` e `Sandbox 3D`) no mesmo repositório da edição desktop Godot 4, publicada 24/7 no GitHub Pages.
- Adicionados 22 filtros visuais editáveis, 7 modelos reais de veículos conduzíveis, 48 personagens intercalados (Homem · Mulher) no Sandbox, motor de locomoção orgânica v2, minijogo musical de 5 pistas (Piano + Palco Elecuente) e 3 missões com 6 cutscenes.

### 💻 O que mudou no código
- Estrutura partilhada modular em `web/shared/` (`audio_engine.js`, `filters_20.js`, `player_locomotion.js`, `rhythm_5lane.js`, `missions_data.js`, `npc_variants.js`, `ai_editor_core.js`, `ui_shell.js`) e redirecionamento automático na raiz ([index.html](index.html)) para `./web/`.

---

## 🗓️ 21–22 de Outubro de 2026 — Protótipo Desktop Godot 4 (Península Contínua)

### 🎮 O que mudou dentro do jogo
- Península contínua em Godot 4 Compatibility ligando Saldanha, Bairro Alto (cota `+8 m`), Pink Street e Ponte 25 de Abril, com 18 interiores visitáveis, 3 escadarias/telhados, veículos e atuação de DJ.

### 💻 O que mudou no código
- Recortes OSM reproduzíveis em `assets/maps/generated/`, setores dinâmicos, editor in-world `F10` com suporte opcional a Ollama local e suite de verificações `tools/run_checks.sh`. Ver detalhes em [docs/REVISAO_LISBOA.md](docs/REVISAO_LISBOA.md) e [docs/ESTADO_19_ETAPAS.md](docs/ESTADO_19_ETAPAS.md).
