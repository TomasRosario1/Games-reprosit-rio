# Plano Técnico — Mapa Exclusivo Pink Street / Cais do Sodré

> **Decisão Definitiva do Criador:** Todo o jogo decorre **exclusivamente na zona real da Pink Street / Cais do Sodré, Lisboa**, concentrando todo o detalhe arquitetónico, ruas, bares, missões, veículos e os 20 modelos humanos lisboetas num único mapa contínuo sem ecrãs de carregamento.

## 1. Convenção Espacial e Coordenadas
- **Escala métrica real:** `1 unidade = 1 metro`, eixo `Y` vertical, plano caminhável a `y = 0` na frente ribeirinha da Pink Street / Cais do Sodré (`x ∈ [-168..+168] m`, `z ∈ [-106..+132] m`).
- **Origem `(0, 0)`:** Centro real da Rua Nova do Carvalho (Pink Street) extraído dos dados OpenStreetMap (`web/assets/maps/pink_street_osm.json`).
- **Coordenadas oficiais dos 6 espaços visitáveis:**
  - **Prédio da Pink Street (`1.º Direito` T7):** `x ∈ [-38..-22]`, `z ∈ [+18..+52]` (elevador/escada em `-28, +28`; arranque na sala em `-25.4, 4.2, +35.6`).
  - **Bar «Music Box» + Esplanada:** `x ∈ [+22..+38]`, `z ∈ [-2..+16]` (porta Oeste para Rua do Alecrim & Pink Street).
  - **Bar «Pensão Amor»:** `x ∈ [-18..-2]`, `z ∈ [-26..-12]` (porta Sul diretamente sobre a Pink Street).
  - **Discoteca «Elecuente»:** `x ∈ [-56..-36]`, `z ∈ [-56..-30]` (porta Este para a Travessa / Rua de São Paulo; palco DJ em `-50.5, 0.65, -43`).
  - **Tasca do Cais:** `x ∈ [-72..-56]`, `z ∈ [+58..+72]` (porta Sul para a Av. 24 de Julho).
  - **Garagem do Videoclip:** `x ∈ [+46..+66]`, `z ∈ [+54..+74]` (portão automático voltado a Sul em `56, 0, 74` para a Av. 24 de Julho).

## 2. Arquitetura de Renderização & Desempenho (60 FPS WebGL)
- **Fusão de Geometria OSM (`mergeNonIndexedGeos`) & Setores (`osmSectorGroups`):** Os 98 edifícios OSM reais são fundidos por material de fachada/telhado em setores espaciais de `80 m` com *distance culling* e raycast seletivo da câmara.
- **Arquitetura 3D em `InstancedMesh` (`pink_street_details.js`):** Socos, frisos (`y = 3,96 m`), cornijas, beirados terracota, portas de madeira reais, varandas 3D em ferro forjado (`y = 4,12 m / 7,37 m`, deixando `85 cm` livres acima dos letreiros de bares a `y = 2,84..3,24 m`), vasos e lanternas desenhados em poucos *draw calls*.
- **Regra Anti-Sobreposição (`web/shared/surface_layers.js`):** Separação vertical rigorosa (`SurfaceLayers.Y`), zonas reservadas para os 6 edifícios heróis + vias e normalização CCW `+Y` em cada triângulo de pavimento OSM (`pinkTris`, `asphaltTris`).
- **Grelha Espacial de Colisões (`colliderGrid`):** Pesquisa `O(1)` em células de `24 m` para jogador, veículos e raycast anti-clipping da câmara.
- **Carregamento Progressivo dos 20 Modelos Humanos (`person_00..19.glb`):** Pré-carregamento imediato de 6 modelos diversos + protagonista + 7 veículos no arranque, seguido do carregamento silencioso em background dos restantes 14 modelos com substituição transparente em cena.
