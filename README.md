# Álbum Experimental — Bíblia Criativa, Artística e Técnica
### Banda «Ódio Puro no Meu Peito» · Saldanha, Lisboa · Edição Web (Three.js · Babylon.js · Sandbox 3D · LiDAR) & Edição Desktop Godot 4

| [🆕 Últimas Alterações](#ultimas-alteracoes) | [📜 Diário Completo (`NOVIDADES.md`)](NOVIDADES.md) | [🎮 Jogar Online 24/7](https://tomasrosario1.github.io/Games-reprosit-rio/) | [🛰️ Mapa LiDAR HD](https://tomasrosario1.github.io/Games-reprosit-rio/web/mapa-lidar/) | [📖 Bíblia do Projeto](#1-identidade-visão-criativa-e-filosofia-de-produção) |
| :---: | :---: | :---: | :---: | :---: |

---

<a id="ultimas-alteracoes"></a>
## 🆕 Últimas Alterações — O Que Mudou no Jogo e no Código

> **Resumo da fase atual (1 de Dezembro de 2026):** O jogo deu um salto grande na Edição Web — o mapa expandiu-se de Saldanha até ao **Bairro Alto, Pink Street e Ponte 25 de Abril** com relevo real e otimização do motor 3D, a interface recebeu o novo **HUD compacto de `128px`** e o **stencil cinzento escuro** no carregamento, a capa ganhou pintura semi-realista + **Editor Visual de Menus**, e os dois PCs agora comunicam com **notificações interativas do Windows**.

### 🎮 O que aconteceu dentro do jogo
- **Lisboa Expandida numa Península Contínua:** Já não ficas limitado ao Saldanha — agora o mapa liga continuamente **Saldanha (`0 m`) → Bairro Alto (`+8 m`, *Tasca do Bairro / Fado*) → Pink Street & Cais do Sodré (`0 m`, *Pensão Amor* e *Clube Pink Street DJ*) → Ponte 25 de Abril (`+8,2 m`) sobre o Tejo**, com novos ícones no radar e teleportes no Assistente IA (`F10`).
- **Visualizador 3D LiDAR da Pink Street:** Nova página dedicada ([web/mapa-lidar/](web/mapa-lidar/index.html)) com nuvem de **74 mil pontos LiDAR HD** da Pink Street e botão para comparar a versão Base com a versão HD.
- **Nova Capa Semi-Realista & Editor de Menus Ao Vivo:** A capa do menu inicial (`Nero Dancho` sobre Lisboa) foi atualizada para pintura semi-realista sem contornos pretos (`?v=6`) e o menu inicial passou a incluir o botão **Editar Menu** (arrastar elementos, trocar cores, fontes e capa em tempo real).
- **Ecrã de Loading em Stencil Cinzento Escuro:** O carregamento mostra agora uma folha quadrada limpa de **cartão cinzento escuro** (sem fitas-cola) onde o spray branco pinta *«Ódio Puro no Meu Peito»* com respingos orgânicos e corrimento mínimo, descola o cartão aos `100%` e segura o grafiti limpo durante **6 segundos**.
- **HUD Superior Direito Reordenado e Compacto (`128px`):** Largura exata de **2 caixas de soco** — **Punho transparente** (`64×64`) à esquerda + **barra branca/cinzenta de estamina** à direita → **barra vermelha de vida** (`128px`) por baixo → **dinheiro verde** (`€000000050`) na fonte original, sem relógio e com o contador de **FPS oculto por defeito** (ativável em `ESC → Gráficos / LOD → Mostrar FPS`).
- **Música Sob Pedido & Pisos Sem Piscar:** As 7 faixas reais da banda só tocam no **Piano**, dentro do **Music Box** / **Elecuente** ou quando clicas em **Tocar** em `Músicas`; foram eliminadas todas as sobreposições de pisos/fachadas (*Z-fighting*) no `1.º Direito` e na rua.

### 💻 O que aconteceu no código e nas ferramentas
- **Motor 3D Otimizado ([web/versao-a/game_a.js](web/versao-a/game_a.js)):** Grelha espacial de colisões (`colliderGrid` de `32 m`), fusão de geometrias (`mergeNonIndexedGeos`) e setores OSM com *distance culling* (`osmSectorGroups`) para suportar o mapa contínuo de Lisboa ([web/assets/maps/lisboa_historia_osm.json](web/assets/maps/lisboa_historia_osm.json)) sem perder fluidez.
- **Regra Anti-Sobreposição ([web/shared/surface_layers.js](web/shared/surface_layers.js)):** Módulo central que garante separação vertical mínima entre planos e valida zonas livres para edifícios OSM.
- **Loading, HUD & Áudio Partilhados ([web/shared/](web/shared/)):** Composição em buffers *offscreen* em [loading_screen.js](web/shared/loading_screen.js), HUD compacto e checkbox persistente `Mostrar FPS` em [game_ui.css](web/shared/game_ui.css) / [ui_shell.js](web/shared/ui_shell.js), e gestão sob pedido em [audio_engine.js](web/shared/audio_engine.js).
- **Sincronização Entre os 2 PCs com Notificações ([web/sincronizar_pcs.ps1](web/sincronizar_pcs.ps1)):** Painel nativo interativo do Windows no canto inferior direito sempre que há novidades ou conflitos (*Atualizar Agora / Enviar Agora / Adiar / Resolver Conflito*), correção dos `.bat` (`abrir_jogo.bat`, `sincronizar_agora.bat`) e script de teste [web/testar_notificacao_sync.bat](web/testar_notificacao_sync.bat).

<details>
<summary><strong>📜 Ver últimos registos técnicos no GitHub (gerado automaticamente · clica para abrir)</strong></summary>

<!-- AUTO-NOVIDADES:START -->
_Atualizado em: **01/12/2026 18:00** (branch `main`)_

| Data | Registo | Zona | Resumo da Alteração |
| :--- | :--- | :--- | :--- |
| 01/12 17:54 | `f21ae17` | Jogo + Código | Sync automatico (DESKTOP-PD7LLOA - 2026-12-01 17:54) — `web/shared/rhythm_5lane.js, web/versao-a/game_a.js` |
| 01/12 17:49 | `19d592e` | Jogo + Código | Sync automatico (DESKTOP-PD7LLOA - 2026-12-01 17:49) — `web/assets/maps/lisboa_historia_osm.json, web/shared/ai_editor_core.js, web/shared/missions_data.js (+1)` |
| 01/12 17:38 | `1bcf70e` | Jogo / Visual | Sync automatico (DESKTOP-PD7LLOA - 2026-12-01 17:38) — `Fotos/IMG_8978.PNG, Fotos/IMG_8979.PNG` |
| 01/12 17:38 | `3ee1528` | Jogo / Visual | Adicionar Pink mais qualidade.csv (74k pontos LiDAR HD) e comparador HD/Base no visualizador 3D |
| 01/12 17:34 | `a42bdb6` | Jogo + Código | Sync automatico (DESKTOP-PD7LLOA - 2026-12-01 17:34) — `Mapa/Pink streat.csv, web/assets/maps/pink_street_lidar.csv, web/mapa-lidar/index.html (+1)` |
| 01/12 04:14 | `c4c7b46` | Jogo / Visual | Reduzir tamanho do piercing na bochecha do Nero Dancho (?v=6) |
| 01/12 04:09 | `e5df9ee` | Jogo / Visual | Sync automatico (DESKTOP-PD7LLOA - 2026-12-01 04:09) — `web/assets/textures/menu_hero_lisboa.jpg, web/index.html` |
| 01/12 04:00 | `bc08e8d` | Jogo / Visual | Repintar Nero Dancho real (trancas e camisa branca) sem contornos pretos em pintura semi-realista (?v=4) |
| 01/12 03:58 | `9b38293` | Jogo / Visual | Forcar atualizacao da nova capa sem contornos pretos (?v=3) |
| 01/12 03:50 | `88363b0` | Jogo / Visual | Substituir capa do menu inicial por pintura semi-realista sem contornos pretos |
| 01/12 03:41 | `ce9a297` | Código / Docs | Adicionar notificacoes interativas do Windows na sincronizacao entre PCs e corrigir caminhos .ps1 nos ficheiros .bat |
| 01/12 03:28 | `891e9da` | Código / Docs | Juntar atualizacoes dos dois PCs (Editor Visual de Menus + nova capa + punho transparente + stencil cinzento escuro 6s + HUD compacto 128px) |
<!-- AUTO-NOVIDADES:END -->

> Queres o histórico completo detalhado por data? Abre **[NOVIDADES.md](NOVIDADES.md)** (ou corre `tools/atualizar_novidades.ps1` para refrescar esta tabela).

</details>

---

> **Jogar Agora Online (24/7 no Browser — PC e Telemóvel):**
> - **Portal Web (Menu Principal):** https://tomasrosario1.github.io/Games-reprosit-rio/
> - **Versão A (Three.js · Lisboa Contínua):** https://tomasrosario1.github.io/Games-reprosit-rio/web/versao-a/
> - **Versão B (Babylon.js · Saldanha Noite Húmida):** https://tomasrosario1.github.io/Games-reprosit-rio/web/versao-b/
> - **Sandbox 3D (Sítio de Testes Completo):** https://tomasrosario1.github.io/Games-reprosit-rio/web/sandbox/
> - **Visualizador 3D LiDAR (Pink Street HD):** https://tomasrosario1.github.io/Games-reprosit-rio/web/mapa-lidar/

> **Propósito deste documento:** Obra de referência definitiva de *«Álbum Experimental»*, consolidando neste único repositório (`TomasRosario1/Games-reprosit-rio`) **todas as referências originais ([Ter como referencia](<Ter como referencia>)), todos os modelos 3D (`.glb`/`.gltf`), os 22 efeitos/filtros PS2, a Edição Web jogável (`web/`) e a Edição Desktop Godot 4 (`project.godot`)**.

---

## 1. Identidade, Visão Criativa e Filosofia de Produção

- **Título Oficial do Jogo:** **Álbum Experimental**
- **Universo Musical:** Disco e narrativa interativa da banda **«Ódio Puro no Meu Peito»**, passada numa noite densa e vibrante na zona do **Saldanha, em Lisboa** (expandindo para Bairro Alto e Pink Street na arquitetura de península).
- **Objetivo Central:** Reproduzir a estética, o peso e a atmosfera da era dourada de *Grand Theft Auto* (**GTA III**, **Vice City**, **San Andreas**, **GTA IV** e **GTA V**), sem cair em estética de cubos (*Minecraft / Roblox*) e respeitando as **74 técnicas gráficas da era PS2** documentadas em [Ter como referencia](<Ter como referencia>).
- **Formato de Ecrã Obrigatório (PC):** **Proporção clássica `4:3` PS2** com moldura negra lateral em monitores panorâmicos.
- **Tipografia Oficial Global:** **`Helvetica` normal (`400`)** em todo o jogo (`Helvetica Bold 700` exclusivamente no banner dourado **`MISSÃO CUMPRIDA`**).

### 1.1. Edição Web Completa (`web/` — 2 Motores Paralelos + Sandbox 3D)
Todas as versões Web partilham os mesmos modelos 3D reais (`web/assets/`), texturas PBR fotográficas de Lisboa otimizadas (`~32 MB` total), músicas `.ogg` (`web/musicas/`) e módulos partilhados (`web/shared/`):

| Dimensão | Versão A — **Three.js** (*GTA San Andreas PS2*) | Versão B — **Babylon.js** (*GTA III / IV Liberty Night*) | **Sandbox 3D** (*Sítio de Testes*) |
| :--- | :--- | :--- | :--- |
| **Pasta** | `web/versao-a/` | `web/versao-b/` | `web/sandbox/` |
| **Motor 3D** | `Three.js r128` + `GLTFLoader` + `SkeletonUtils` | `Babylon.js` + `babylonjs.loaders` + `GlowLayer` | `Three.js r128` (Showroom 60 FPS) |
| **Assinatura Visual** | Noite quente de vapor de sódio âmbar, neblina *RenderWare*, sombras suaves | Noite húmida de alto contraste, *bloom* real nos néons, velas e candeeiros, asfalto especular | Iluminação comutável (`L`): Dia Claro · Estúdio · Noite Lisboa |
| **Física Automóvel** | Estilo `handling.cfg` *GTA San Andreas* (ágil, drift fácil, *SpeedFX FoV*) | Peso e suspensão profunda estilo *GTA IV* | **23 veículos** conduzíveis em pista oval + lombas |
| **Efeitos PS2** | `PS2 · GTA San Andreas` (+ **22 filtros PS1/PS2/CRT editáveis**) | `PS2 · GTA III Liberty` (+ **22 filtros PS1/PS2/CRT editáveis**) | Ciclo rápido dos **22 filtros** com tecla `T` |

---

## 2. Ecrã Principal — Estilo *GTA IV: Episodes from Liberty City*

Câmara 3D a sobrevoar a Avenida da República noturna atrás de **4 painéis verticais expansíveis** (clicáveis em qualquer zona ou via teclas `1–4` / `Enter`):

| Painel | Protagonista | Cor-Assinatura | Papel na Banda | Arranque |
| :--- | :--- | :--- | :--- | :--- |
| **História 01** | **Nero Dancho** | **Bordeaux** (`#C7332E`) | Voz & Letras | Acorda no `1.º Direito` pronto para descer até ao Saldanha. |
| **História 02** | **Delyk Desosa** | **Azul-Noite** (`#2980AD`) | Produção, Piano & Beats | Afina os acordes no piano vertical da sala antes de atravessar a avenida. |
| **História 03** | **Santana** | **Verde Bomber** (`#338F52`) | Rua & Logística | Domina as esquinas, os contactos dos bares e os carros da avenida. |
| **História 04** | **DJ Samuka** | **Cor-de-Rosa** (`#EC4899`) | DJ & Mistura Ao Vivo | Comanda os pratos, o grave e as luzes da Discoteca *Elecuente* em identidade rosa. |

---

## 3. Geografia, Escala Real e Península do Saldanha

- **Escala métrica real (`1 unidade = 1 metro`):** Península de **`360 m × 390 m`** sobre muralhas de cais envolvida por estuário noturno (`1400 m × 1400 m`) e delimitada naturalmente por **12 torres de skyline (`46–74 m`)** em vez de paredes invisíveis arbitrárias.
- **Malha Real do Saldanha (`Saldenha.osm`):** **129 edifícios reais** (`web/assets/maps/saldanha_osm.json`) com fachadas lisboetas (`facade_0..3.png`), mapas de janelas emissivas, mapas normais e telhados em terracota.
- **Avenida da República:** 4 faixas de trânsito (`22 m` de largura), passeios amplos de calçada portuguesa (`11 m` cada lado), 5 ruas transversais, **Praça Duque de Saldanha** (`46 m` de diâmetro com monumento) e **Parque de Testes In-World** a Este da rotunda (`x = 68..132 m, z = 48..96 m`).

```mermaid
flowchart TD
  MARN["ÁGUA & SKYLINE NORTE (z = -200m)"]
  GAR["G · GARAGEM DO VIDEOCLIP (Este · z = -102m · Porta Automática)"]
  ELE["E · DISCOTECA «ELECUENTE» (Oeste · z = -63m · Palco 5 Pistas)"]
  BARS["BARES & ESPLANADAS EXTRA (Taberna da República · Bar do Arco · Café Saldanha)"]
  MB["M · BAR «MUSIC BOX» + ESPLANADA (Este · z = -17m)"]
  CASA["CASA · PRÉDIO SALDANHA (Oeste · z = 0..+24m · Escada Caracol + Elevador + 1.º Direito T7)"]
  ROT["PRAÇA DUQUE DE SALDANHA (Centro · z = +72m · Rotunda Monumental)"]
  TEST["PARQUE DE TESTES IN-WORLD (Este da Rotunda · x = 68..132m, z = 72m)"]
  MARS["ÁGUA & CAIS SUL (z = +185m)"]

  MARN --- GAR
  GAR --- ELE
  ELE --- BARS
  BARS --- MB
  MB --- CASA
  CASA --- ROT
  ROT --- TEST
  ROT --- MARS
```

---

## 4. Direção de Fotografia, Efeitos PS2 (22 Filtros) e Regra Estrita de Escuridão

- **Regra Global de Iluminação Realista:** Nenhuma divisão fechada sem fonte luminosa acesa pode ficar artificialmente iluminada. No exterior dominam o luar baixo, os **candeeiros de vapor de sódio (`#FFA445`)**, néons das fachadas e faróis reais; nos interiores a luz ambiente desce para `~0,03` e apenas as fontes físicas iluminam (lustres, abajur vermelho, velas do piano, ventoinha da cozinha, interruptor `E` no Quarto 1, holofotes da *Elecuente* reativos aos graves e holofotes brancos da Garagem).
- **22 Efeitos & Filtros PS2 / PS1 / CRT Editáveis (`web/shared/filters_20.js`):** Inspirados diretamente nas **74 técnicas da PS2** de [Ter como referencia](<Ter como referencia>) — nevoeiro atmosférico, *bloom/glow*, *color grading*, vinheta, *scanlines 480i*, *dithering*, contraste cinematográfico, *SpeedFX FoV* e sliders em tempo real (Intensidade, Contraste, Saturação, Brilho e Scanlines guardados em `localStorage`):
  - **PS1:** *Clássico 1998*, *Noite Dither*
  - **PS2:** *GTA San Andreas*, *GTA III Liberty*, *Vice City Néon*, *Interlaced 480i*
  - **Xbox 360:** *GTA IV Cinza*, *HD Bloom*
  - **Retro:** *TV CRT Trinitron*, *VHS 2002*, *Dreamcast*
  - **Lisboa:** *Sódio Âmbar*, *Noite Húmida*
  - **Banda:** *DJ Samuka Rosa Club*, *Nero Bordeaux*, *Delyk Azul*, *Santana Verde*
  - **Cinema:** *Noir P&B*, *Película 35mm*, *Arcade Elecuente*, *CCTV Saldanha*, *Limpo*
- **Biblioteca Real de Texturas PBR (`web/assets/textures/`):** Fachadas pombalinas/modernistas (`facade_0..3` + emissão), calçada portuguesa, asfalto, terracota, azulejo azul lisboeta, estuque, soalho de madeira, tijolo, betão, aço ondulado, portão real de garagem, tapete persa e porta de vidro martelado — otimizadas para carregamento web rápido e baixo consumo de VRAM.

---

## 5. Prédio Saldanha (`1.º Direito` T7) e Locais Visitáveis da Avenida

### 5.1. Prédio Saldanha (`x = -38..-22 m, z = -10..+24 m`)
Prédio lisboeta de 5 pisos onde apenas o R/C, a caixa de escadas/elevador e o **`1.º Direito`** estão abertos:
- **Elevador Central (`x = -28, z = 0`):** No olho central das escadas; tecla **`E`** desloca a cabine entre o R/C (`y = 0 m`) e o 1.º Andar (`y = 4,2 m`).
- **Escada em Caracol:** 26 degraus radiais em madeira escura a 360° em torno do elevador.
- **Apartamento `1.º Direito` T7 (`y = 4,2..7,6 m`):**
  1. **Corredor Estreito Tradicional** com 2 lustres de cristal vintage.
  2. **Sala de Estar + Piano Vertical (Ponto de Arranque):** Janelas transparentes sobre a avenida, tapete persa vermelho-carmim, sofás de verga com almofadas verde-escuro, mesa de centro, louceiro, candeeiro vermelho vivo e **Piano Vertical Preto (`-22,75, 10,2`)** com 2 velas acesas, candeeiro metálico, 3 cadeiras verde-menta e seta vermelha (`E` abre o **Treino Musical de 5 Pistas**).
  3. **Cozinha:** Armários de madeira escura, tampo de granito preto e ventoinha dourada de 4 pás com luz a rodar.
  4. **Casa de Banho:** Azulejos azuis tradicionais (`azulejo_blue.png`).
  5. **7 Quartos:** Camas em madeira escura; **Quarto 1** com interruptor interativo (`E`).

### 5.2. Locais Visitáveis na Avenida da República
1. **Bar «Music Box» + Esplanada (`+22..+38, -26..-8`):** 4 mesas sob guarda-sóis bordeaux, néon laranja-fogo, balcão de `8,5 m`, áudio espacial 3D e o Gerente (Missão 1).
2. **Bares Complementares:** **Café Saldanha**, **Taberna da República** e **Bar do Arco**.
3. **Discoteca «Elecuente» (`-42..-22, -76..-50`):** Néon púrpura-elétrico, porteiro, pista em xadrez, 3 holofotes móveis reativos aos graves reais (`AnalyserNode`), palco DJ (`E` inicia concerto 5 pistas) e público dinâmico intercalado (Homem · Mulher) que entra e sai pela porta consoante a atuação.
4. **Garagem do Videoclip (`+22..+42, -112..-92`):** Portão metálico automático (`6,0 × 3,85 m`) com sensor de proximidade (`11,5 m`) e som elétrico, interior escuro com holofotes brancos de estúdio e câmara de cinema em tripé.

---

## 6. Modelos 3D Reais (`.glb`/`.gltf`), Movimentação Orgânica GTA e Frota

### 6.1. Personagens, Variantes e Intercalação Homem · Mulher
- **Modelos GTA San Andreas (`web/assets/characters/gta/`):** `emmet_andar.glb` (21 ossos, root-motion removido para ficar 100% no pivô central), `emmet_rigged.glb`, `gta_sa_emmet.glb` e `gta_sa_denise_robinson.glb`.
- **Catálogo de 20 Humanos Lisboetas (`web/assets/characters/person_00..19.glb`):** 10 homens (`00..09`) e 10 mulheres (`10..19`) de 6 estilos urbanos (*beto, alternativo, chunga, emo, normal, indie*), 18 ossos e **11 animações esqueléticas nativas**.
- **Variantes de Cor, Volume Corporal e Altura (`web/shared/npc_variants.js`):** 16 paletas urbanas, 6 volumes corporais independentes (`0,82x` a `1,40x`) e alturas (`1,56 m` a `1,98 m`).
- **Intercalação 1-a-1 (Homem · Mulher):** Todas as 4 filas da Zona 2 do Sandbox (**48 personagens**), Parque de Testes, ambos os passeios da Avenida da República e pista da Elecuente.

### 6.2. Motor Orgânico de Locomoção GTA v2 (`web/shared/gta_locomotion.js`)
Inspirado em **GTA San Andreas** (ginga/swagger), **GTA IV Euphoria** (peso, inércia e equilíbrio) e **GTA V RAGE** (camadas procedurais na coluna e olhar):
- **Molas físicas de 2.ª ordem (*Hooke spring-damper*):** Arranque em curva S com transferência de peso, desaceleração com passos de assentamento, raio de viragem dinâmico mais largo em sprint e **Pivot de 180°** com pé plantado e inclinação contra a inércia.
- **Camadas esqueléticas procedurais nos 19 ossos reais** (`pelvis`, `spine`, `chest`, `neck`, `head`, braços e pernas): *idle* vivo com braços caídos ao lado do casaco e respiração ofegante pós-sprint, *hip sway* + queda vertical da anca, contra-rotação dos ombros, *lag/lead* de tronco nas curvas, olhar procedural na cabeça, cotovelos fletidos em sprint, agachamento real dobrando os joelhos (`C` no jogo / `X` no Sandbox) e reflexo de equilíbrio nos braços.
- **Escudo Anti-Clipping da Câmara (3 Camadas):** 5 raios em cruz + interseção exata AABB (paredes/mobília/veículos) + limites de teto/chão interior + aproximação instantânea (*pull-in*) + micro-lag elástico GTA.
- **Combate & Falas Portuguesas (`web/shared/frases_feitas.js`):** Combo de 4 socos (`Clique Esquerdo`) com mira circular carmim, animação de 5 minutos parado (`300 s`) e expressões idiomáticas portuguesas reais dentro do raio de `50 m`.

### 6.3. Frota Completa (7 Modelos 3D Reais — Todos Alinhados a `+Z`)
- **Frota Completa (7 Modelos 3D Reais — Todos Alinhados a `+Z`):** **Monza SL/E 84** (`monza_sle_84_low_poly.glb`), **Táxi de Lisboa Preto & Verde** (`car_blender.glb`), **Sedan** (`car.gltf`), **Hatchback** (`car_hatchback.gltf`), **Motas** (`motorbike_blender.glb`, 4 cores), **Bicicletas** (`bicycle_blender.glb`) e **Trotinetes Elétricas** (`scooter_blender.glb` — verde-água, branca e laranja).
- **Entrada/Saída Segura, Condutor Visível, Luzes Difusas & Áudio por Veículo:** Animações de aproximação e entrada/saída com verificação espacial de obstáculos nos dois lados (`pickClearVehicleSide`), personagem sempre visível através de vidros semi-transparentes, faróis difusos e luzes de travão acoplados à carroçaria, câmara livre 360° no veículo com íman quase instantâneo (`0,18 s`) ao largar o rato (e íman de `3 s` a pé), e áudio distinto por veículo (bicicleta com rolar de pneus + cliques metálicos da corrente + campainha `"TRIM-TRIM!"`, trotinete elétrica silenciosa, mota e carros).
- **Ecrã de Carregamento & Tipografia Personalizada (`web/assets/fonts/`):** Ecrã de loading em preto puro (`#000000`) com letreiro empilhado *«Ódio Puro no Meu Peito»* (`pricedown.otf`), legendas cinematográficas de cutscenes e ruas em `futura_legendas.otf` (estética CRT de baixa resolução intencional), placas toponímicas lisboetas (`penny_placas_rua.ttf`) e grafitis urbanos (`white_grafitis.ttf`).
- **Tráfego de 4 Faixas em Loop (`1200 s`):** 12 veículos autónomos que travam, buzinam e podem ser conduzidos com **`F`** (buzina/campainha `H`, travão de mão/drift `Espaço`, faróis difusos acoplados).

---

## 7. HUD, Minimapa GTA SA Preto e Branco, Campanha (3 Missões · 6 Cutscenes) e 5 Pistas

- **Radar Circular GTA San Andreas Preto e Branco (`web/shared/ui_shell.js`):** Moldura circular preta (`5 px`), `N` rotativo e **ícones/letras brancas com contorno preto grosso sem quadrados pretos** — letras de missão (`A`, `M`, `P`, `E`, `R`, `G`), casa, copos de cocktail nos 4 bares, nota musical `♫` na Elecuente, chave inglesa na Garagem e bandeira axadrezada no Parque de Testes.
- **3 Missões · 6 Cutscenes Cinematográficas (5 enquadramentos GTA clássicos):**
  1. ***«Noite no Music Box»*** (`€150`) — Amigo da Esquina → Gerente do *Music Box*.
  2. ***«Estreia na Elecuente»*** (`€250`) — Promotor → Visita guiada à *Elecuente* → Concerto Ao Vivo em **5 Pistas**.
  3. ***«Carro para o Videoclip»*** (`€400`) — Realizador → Levar carro da avenida para dentro da Garagem automática sob os holofotes.
- **Jogo Musical de 5 Pistas (`web/shared/rhythm_5lane.js`):** Teclas `D`, `F`, `G`, `J`, `K` em 3 dificuldades (*Fácil*, *Média*, *Difícil*), jogável no **Piano do `1.º Direito`** e no **Palco da *Elecuente***, com áudio espacial e importação de `.mp3`/`.ogg`/`.wav` em `IndexedDB`.
- **Menu de Pausa (`ESC`) & Mini-Blender Ao Vivo (`F10`):** Seleção 3D por *raycast*, edição em tempo real, criação de 10 tipos de ativos, teleportes rápidos, **22 filtros PS2/PS1/CRT**, perfis gráficos/LOD e Assistente IA híbrido preparado para **Ollama local (`RX 7600 XT`)**.

### Controlos da Edição Web
| Ação | Tecla |
| :--- | :--- |
| Mover / Conduzir | `W A S D` ou Setas |
| Andar Calmo / Correr / Tap-Sprint | `Alt` · `Shift` (2× para *Tap-Sprint*) |
| Agachar (Joelho Esquelético) | `C` (Versões A e B) · `X` ou `Ctrl` (Sandbox) |
| Saltar / Travão de Mão (Drift) | `Espaço` |
| Câmara / Combo 4 Socos | Rato + Roda · `Clique Esquerdo` |
| Interagir / Entrar Veículo / Buzina | `E` · `F` · `H` |
| Pausa / Mini-Blender IA / Músicas | `ESC` · `F10` · `M` |
| Atalhos do Sandbox 3D | `0–5` Zonas · `L` Luz · `V` Animação · `T` Filtros · `C` Câmara Livre |

### Correr a Edição Web Localmente & Sincronizar Entre 2 PCs
- **Local no Windows (zero dependências):** duplo clique em [web/abrir_jogo.bat](web/abrir_jogo.bat) e abrir `http://127.0.0.1:8080/`.
- **Sincronizar automaticamente entre os 2 PCs (Antigravity + GitHub):**
  - **1 clique manual:** duplo clique em [web/sincronizar_agora.bat](web/sincronizar_agora.bat).
  - **Automático de 5 em 5 minutos (100% silencioso em segundo plano):** duplo clique em [web/ativar_sync_automatica.bat](web/ativar_sync_automatica.bat) nos dois PCs (para parar: [web/desativar_sync_automatica.bat](web/desativar_sync_automatica.bat)).
  - Consultar [web/PROJECT_CONTEXT.md](web/PROJECT_CONTEXT.md) no Antigravity. Qualquer sincronização para `main` atualiza também automaticamente o site 24/7 em https://tomasrosario1.github.io/Games-reprosit-rio/.

---
---

## 8. Edição Desktop Offline — Godot 4 (`project.godot` · Revisão 22 de Outubro)

Todo o protótipo **desktop, offline e em terceira pessoa em Godot 4 Compatibility** permanece preservado intacto na raiz deste repositório:

- **Mapa Contínuo em Península (`0,77 km²`):** **Saldanha, Bairro Alto e Pink Street**, margem do rio, Ponte 25 de Abril estilizada, **598 contornos OSM** (`Maps.rar`), **290 edifícios próprios**, **191 setores dinâmicos**, **18 estabelecimentos com interiores** e atuação de DJ na Pink Street ([Alterações e capturas](docs/REVISAO_LISBOA.md) · [Origem e validação dos mapas](docs/VALIDACAO_MAPAS.md)).
- **Arquivo de Personagens e Revisão em Vídeo:** [arquivo/personagens/README.md](arquivo/personagens/README.md) e [revisão 06 do Emmet](arquivo/personagens/emmet/revisao_06/README.md) (montagem na mota/bicicleta, carro revisão 05, trotinete revisão 04 e caminhada revisão 03).
- **Como abrir no Godot 4 (Windows):** `Code → Download ZIP` (ou `git clone`), abrir no Godot 4 → **Importar → `project.godot`**, manter renderizador **Compatibility** e premir **`F5`**.
- **Percurso Godot:** Telhado do Saldanha → escadas de madeira → rua (carro/mota/bicicleta/trotinete com `E`) → Bairro Alto & Pink Street → mesa de DJ (`D F J K`). O percurso *pulseira → segurança → Lado B* continua acessível na praça da Madrugada.
- **Controlos Godot:** `WASD` andar/conduzir · `Rato` câmara · `Shift` correr · `Espaço` saltar/travar · `Ctrl` agachar · `E` interagir/veículo · `Clique Esquerdo` soco · `H` buzina · `B`/`Tab` bolsa · `ESC` pausa · `F10` Editor + IA local Ollama (`qwen2.5:3b`) · `D F J K` ritmo (com suporte a comando e remapeamento em `ESC → Controlos`).
- **Dados locais Godot (Windows):** `%APPDATA%\Godot\app_userdata\Álbum Visual — Lisboa Noturna\` (`album_save.json`, `manual_save.json`, `world_edits.json`, `menu_settings.cfg`, `editor_access.cfg`).

### Documentação e Referências Preservadas no Repositório
- **Referência Visual Adicional — *Airframe Ultra* (`docs/referencias/airframe_ultra_ref.jpg`):** Estética de combate/corrida noturna urbana de alto impacto com textura granulada/dithered, iluminação sódio quente nas fachadas, contraste expressivo e energia cinética em duas rodas.
- **[Referência Mestre do Criador — 74 Técnicas PS2 e Conceito GTA Lisboa](<Ter como referencia>)**
- **[Contexto Técnico da Edição Web (Antigravity)](web/PROJECT_CONTEXT.md)**
- [Auditoria das 19 etapas — 21 de outubro](docs/ESTADO_19_ETAPAS.md) · [Plano técnico do mapa contínuo](docs/PLANO_MAPA_CONTINUO.md)
- [Design e decisões (GDD)](docs/GDD.md) · [Próximas etapas (Roadmap)](docs/ROADMAP.md)
- [Resultados dos testes e capturas reais](docs/VALIDACAO.md) · [Revisão da península, interiores e movimento](docs/REVISAO_LISBOA.md)
- [Editor e instalação opcional da IA](docs/EDITOR.md) · [Validação do editor e motion blur](docs/VALIDACAO_EDITOR.md)
- [Entrega e recorte dos mapas](docs/ENTREGAR_MAPAS.md) · [Referências técnicas de NPCs](docs/REFERENCIAS_NPCS.md) · [Créditos dos recursos](assets/CREDITOS.md)
