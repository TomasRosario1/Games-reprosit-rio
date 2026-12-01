# Dados Geográficos e Mapas da Pink Street

Este documento regista a origem dos dados geográficos utilizados no mapa exclusivo da **Pink Street / Cais do Sodré, Lisboa**.

## 1. Fontes Reais Utilizadas
- **OpenStreetMap (`web/assets/maps/pink_street_osm.json`):** Recorte real da **Pink Street / Cais do Sodré** centrado em `(0, 0)` na Rua Nova do Carvalho:
  - **98 contornos reais de edifícios** (`x ∈ [-141..+144] m`, `z ∈ [-90..+69] m`).
  - **53 triângulos reais do pavimento rosa** da Rua Nova do Carvalho (`pinkTris`).
  - **857 triângulos reais de asfalto** das ruas envolventes (`asphaltTris`).
  - **21 estabelecimentos reais** com nome, posição e orientação (*Velha Senhora*, *Bar do Cais*, *O'Gilins*, *Liverpool*, *The Couch*, *Oslo*, *MALT*, *Copenhagen*, *O Bom O Mau e O Vilão*, *Espumantaria do Cais*, *British Bar*, etc.).
  - **24 pontos de candeeiros** reais da zona.
- **Levantamento LiDAR Real da Pink Street (`Mapa/` e `web/assets/maps/`):**
  - `pink_street_lidar.csv` — Nuvem base de 19 mil pontos.
  - `pink_street_hd.csv` — Nuvem de alta definição com **74.324 pontos LiDAR HD** visualizável em 3D em [web/mapa-lidar/index.html](../web/mapa-lidar/index.html).

## 2. Integração no Jogo (`web/versao-a/`)
O jogo carrega diretamente `web/assets/maps/pink_street_osm.json` sem precisar de Python, Blender ou ferramentas externas. Os 6 espaços visitáveis da história (`1.º Direito`, `Bar Music Box`, `Pensão Amor`, `Discoteca Elecuente`, `Tasca do Cais` e `Garagem do Videoclip`), a Praça do Duque da Terceira, a Av. 24 de Julho e a frente ribeirinha do Tejo são reservados em `web/shared/surface_layers.js` e enriquecidos com arquitetura 3D lisboeta em `web/versao-a/pink_street_details.js`.

## 3. Créditos e Licença dos Dados
**© OpenStreetMap contributors — ODbL 1.0.**
- Atribuição e direitos: <https://www.openstreetmap.org/copyright>
- Licença da base de dados: <https://opendatacommons.org/licenses/odbl/1-0/>
