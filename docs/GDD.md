# Projeto Álbum Experimental — Documento de Design (GDD)

> **Âmbito Definitivo:** Todo o jogo decorre **exclusivamente na zona da Pink Street / Cais do Sodré, Lisboa**, integrando todas as missões, espaços visitáveis, bares, veículos e os 20 modelos humanos lisboetas com máximo detalhe urbano.

## 1. Visão e Prioridades
- **Título:** **Álbum Experimental** — narrativa interativa da banda **«Ódio Puro no Meu Peito»**.
- **Protagonista Único:** **Nero Dancho**, começando no apartamento **`1.º Direito` T7** junto à Pink Street e explorando a noite do Cais do Sodré.
- **Prioridade Criativa:** Música, atmosfera noturna de Lisboa e exploração detalhada no centro da experiência; veículos, condução, combate secundário e editor integrado enriquecem o mundo aberto.
- **Formato & Tipografia:** Proporção `4:3` em PC, `Helvetica` normal (`400`) global (`Helvetica Bold 700` só em `MISSÃO CUMPRIDA`), 22 filtros visuais editáveis e regra estrita de escuridão em interiores sem luzes acesas.

## 2. Mundo — 100% Pink Street / Cais do Sodré
- **Base Geográfica Real:** Centrada em `(0, 0)` na **Rua Nova do Carvalho (Pink Street)** a partir de dados reais OpenStreetMap (`pink_street_osm.json`: 98 edifícios, pavimento rosa real, asfalto, 21 estabelecimentos e 24 candeeiros) complementados por levantamentos LiDAR HD (`web/mapa-lidar/`).
- **Artérias & Limites Naturais:** Rua Nova do Carvalho (Pink Street), Rua do Alecrim, Rua de São Paulo, Travessa do Corpo Santo, Praça do Duque da Terceira e Avenida 24 de Julho (4 faixas), delimitada naturalmente pela encosta urbana de Lisboa a Norte e pela frente ribeirinha do Rio Tejo a Sul (com Cacilheiro animado e horizonte da Ponte 25 de Abril + Cristo Rei).
- **6 Espaços Visitáveis da História:**
  1. **Prédio da Pink Street (`1.º Direito` T7):** Átrio em mármore, elevador central (`E`), escada em caracol de 26 degraus, sala com tapete persa, sofá verde, mesa de vidro, louceiro, candeeiro carmim, bandeira *Ódio Puro*, cortinas e **Piano Vertical (`E` — 5 pistas)**, cozinha com ventoinha, WC em azulejo azul e 7 quartos.
  2. **Bar «Music Box» + Esplanada (Missão 1, €150):** No cruzamento da Pink Street com a Rua do Alecrim, esplanada com guarda-sóis bordeaux, balcão de 8,5 m, bancos vermelhos, garrafeira iluminada e áudio espacial.
  3. **Bar «Pensão Amor»:** Diretamente na Pink Street, interior visitável em veludo carmim com balcão e sofás.
  4. **Discoteca «Elecuente» (Missão 2, €250):** A norte da Pink Street junto à Rua de São Paulo, entrada néon púrpura, pista em xadrez, 3 holofotes reativos ao grave, torres PA, palco DJ (`E` — 5 pistas) e 14 dançarinos dinâmicos entrando fisicamente pela porta.
  5. **Tasca do Cais:** Junto à Av. 24 de Julho, interior tradicional em azulejo azul, teto de madeira e mesas com velas.
  6. **Garagem do Videoclip (Missão 3, €400):** Virada para a Av. 24 de Julho, portão automático metálico com sensor de proximidade e som de motor, holofotes de estúdio, câmara de cinema e bandeira *Ódio Puro*.
- **Pormenor Urbano:** Varandas 3D em ferro forjado com mísulas e vasos, cornijas, frisos, beirados terracota, portas de madeira reais, lanternas de fachada, guarda-chuvas 3D de 8 gomos sobre toda a curva da Pink Street, esplanadas com cadeiras/copos/garrafas/aquecedores a gás, pilaretes, floreiras, caixotes do lixo, tampas de esgoto, semáforos dinâmicos, paragens Carris iluminadas e quiosque verde.

## 3. Personagens, Movimento e Veículos
- **Catálogo Completo de 20 Humanos Lisboetas (`person_00..19.glb`):** 10 homens e 10 mulheres em 6 estilos urbanos (*Beto, Alternativo, Urbano, Emo, Casual, Indie*) com **11 animações esqueléticas nativas** (`idle`, `walk`, `run`, `crouch`, `talk`, `flinch`, `dance`) — 55 pessoas ativas na zona entre peões na curva da Pink Street, 6 pares sociais a conversar, barmen/seguranças, 5 NPCs de missão e 14 dançarinos da Elecuente.
- **Locomoção & Condução (100% Carros + Parque de Estacionamento & IA Condutor–Peão):** Motor orgânico v2 (`player_locomotion.js`), agachamento (`C`), combo de 4 socos, câmara anti-clipping de 3 camadas, motor automóvel dedicado (`car_physics_fx.js`, 9 classes 100% carros com derrapagem, marcas de pneu, fumo, colisão progressiva com queda de peças, atropelamento animado e cabeça 100% dentro da cabine) e IA completa de condutores NPC (`npc_traffic_ai.js`): **14 condutores 3D** passeiam pela Av. 24 de Julho, Praça Duque da Terceira, Rua do Alecrim e Rua de São Paulo, estacionam sobretudo no **Parque de Estacionamento do Cais do Sodré** (11 lugares + cancelas automáticas) e em 5 lugares de rua, saem do carro para passear a pé pela Pink Street e regressam depois para voltar a conduzir.

## 4. Campanha, Música Sob Pedido, HUD & Editor
- **3 Missões · 6 Cutscenes:** *«Noite no Music Box»* (€150), *«Estreia na Elecuente»* (€250) e *«Carro para o Videoclip»* (€400), todas concentradas na zona da Pink Street / Cais do Sodré.
- **Música Sob Pedido:** 7 faixas reais do álbum *tape* de DANCHO em `web/musicas/` tocando apenas no Piano, dentro dos bares/discoteca com transição espacial, ou no menu Músicas (`M`).
- **HUD & Radar:** HUD compacto de `128px` com punho transparente, estamina, vida e dinheiro (€ a 9 dígitos) + radar circular preto e branco específico da Pink Street / Cais do Sodré / Tejo.
- **Editor Integrado (`F10`) & Editor de Menus (`F9`):** Seleção 3D por raycast, criação de ativos, 8 teleportes rápidos pela Pink Street, 22 filtros visuais e Assistente IA opcional (preparado para Ollama local).
