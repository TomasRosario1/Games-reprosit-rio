# Validação do Mapa — 100% Pink Street / Cais do Sodré

> **Âmbito Validado:** Mapa oficial exclusivo da **Pink Street / Cais do Sodré** (`web/versao-a/` + `web/assets/maps/pink_street_osm.json` + `web/assets/maps/pink_street_hd.csv`).

## 1. Dados Geográficos e Geometria
- **Dataset OSM Centrado (`web/assets/maps/pink_street_osm.json`):** Centrado em `(0, 0)` na Rua Nova do Carvalho (Pink Street), contendo **98 edifícios reais**, **53 triângulos de pavimento rosa** (`pinkTris`), **857 triângulos de asfalto** (`asphaltTris`), **21 estabelecimentos reais** e **24 candeeiros**.
- **Dados LiDAR HD (`web/assets/maps/pink_street_hd.csv` & `pink_street_lidar.csv`):** 74.324 pontos LiDAR HD reais da Pink Street inspecionáveis em [web/mapa-lidar/](../web/mapa-lidar/index.html).
- **Atribuição OSM:** **© OpenStreetMap contributors / ODbL 1.0**.

## 2. Verificações Técnicas e Visuais Obrigatórias
- **Zero Z-Fighting (`SurfaceLayers`):** Separação vertical controlada em `web/shared/surface_layers.js`, zonas reservadas para os 6 edifícios visitáveis + vias + Praça do Duque da Terceira, e garantia de winding CCW `+Y` em todos os triângulos de `pinkTris` e `asphaltTris` para iluminação PBR correta do pavimento rosa.
- **Alinhamento Arquitetónico:** Letreiros de bares no rés-do-chão a `y = 2,84..3,24 m`, frisos a `y = 3,96 m`, varandas 3D em ferro forjado a `y = 4,12 m / 7,37 m` (85 cm de folga vertical limpa), proporção exata dos canvas de letreiros sem esticamento.
- **Interiores Visitáveis & Regra de Escuridão:** Verificação de acesso físico a todos os 6 espaços (`1.º Direito`, `Music Box`, `Pensão Amor`, `Elecuente`, `Tasca do Cais`, `Garagem do Videoclip`), portão automático da Garagem e escuridão real em quartos sem luz acesa.
- **20 Modelos Humanos Reais (`person_00..19.glb`):** Orientação corrigida (`frontRotY = Math.PI` para `forward_axis: "-Z"`), root-motion removido e validação de todas as animações nativas (`walk`, `idle`, `talk`, `flinch`, `dance`) em 55 NPCs ativos.
- **Zero Erros no Browser:** Verificação de `0` erros na consola e `0` pedidos de rede falhados (`HTTP >= 400`) em todas as zonas e teleportes da Pink Street.
