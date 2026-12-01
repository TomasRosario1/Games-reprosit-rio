# Estado do Projeto — 19 Etapas (Mapa Exclusivo Pink Street)

> **Estado Atual:** Todo o projeto e a sua documentação refletem a decisão definitiva de centrar o jogo **100% na zona da Pink Street / Cais do Sodré, Lisboa**, com os 20 modelos humanos reais, bares visitáveis, frota 3D e todas as missões da história.

## Cobertura das 19 Etapas
| Nº | Etapa | Estado | Notas (Pink Street / Cais do Sodré) |
| ---: | :--- | :--- | :--- |
| 1 | Organizar projeto, GitHub e sincronização | Concluída | Repositório unificado com GitHub Pages 24/7 e sync automático entre PCs com notificações Windows. |
| 2 | Importar mapa real OpenStreetMap & LiDAR | Concluída | `pink_street_osm.json` (98 edifícios, pavimento rosa, asfalto, 21 bares) + `pink_street_hd.csv` (74k pontos LiDAR HD). |
| 3 | Física de carros, dano progressivo e entrada/saída | Concluída | Frota 100% carros conduzíveis (`F`) com física *Out on Parole* (drift, skidmarks, fumo de pneus, 5 mudanças), colisão progressiva com queda de peças, atropelamento animado e cabeça garantida 100% dentro da cabine. |
| 4 | Detalhar ruas, bares e ligações da Pink Street | Concluída | `pink_street_details.js`: varandas 3D, portas, lanternas, guarda-chuvas 3D, esplanadas, aquecedores, Av. 24 de Julho e Tejo. |
| 5 | Consolidar movimentação da personagem | Concluída | Locomoção orgânica v2 (`player_locomotion.js`), agachamento (`C`), pivot 180° e câmara anti-clipping de 3 camadas. |
| 6 | Importar e construir frota 3D de carros | Concluída | 9 classes 100% carros: Monza SL/E 84, Táxi de Lisboa, Sedan, Hatchback (`.glb`/`.gltf`) + Compacto, Carrinha, SUV, Pickup e Polícia PSP (`car_physics_fx.js`). |
| 7 | Referências técnicas estudadas | Concluída | Documentadas em `REFERENCIAS_NPCS.md` e `Ter como referencia`. |
| 8 | Sistema policial | Planeada na Web | Mantida no plano futuro de expansão da Pink Street. |
| 9 | Movimentação básica de NPCs | Concluída | 55 pessoas ativas com patrulhas diagonais pela curva da Pink Street, Alecrim, São Paulo e Cais do Sodré. |
| 10 | Reações e interações de NPCs | Concluída | 6 pares a conversar (`talk`), conversação direta `[E]` (`FrasesFeitas`), reação a socos (`flinch`) e barmen/seguranças. |
| 11 | Trânsito e veículos em circulação | Concluída | 12 carros autónomos nas 4 faixas da Av. 24 de Julho, Rua do Alecrim e Rua de São Paulo com travagem e buzina. |
| 12 | Direção artística noturna de Lisboa | Concluída | Vapor de sódio difuso, céu estrelado, 22 filtros visuais editáveis e regra estrita de escuridão interior. |
| 13 | 3 missões iniciais e 6 cutscenes | Concluída | *Noite no Music Box* (€150), *Estreia na Elecuente* (€250) e *Carro para o Videoclip* (€400), todas na Pink Street. |
| 14 | HUD personalizado e minimapa | Concluída | HUD compacto de `128px` com punho transparente e minimapa circular preto e branco específico da Pink Street / Tejo. |
| 15 | Combate corpo a corpo | Concluída | Combo de 4 socos com mira carmim e reação esquelética `flinch` nos NPCs. |
| 16 | Animações das 20 personagens | Concluída | Todos os 20 modelos `person_00..19.glb` com `idle`, `walk`, `talk`, `flinch` e `dance` nativos em cena. |
| 17 | Áudio espacial e música da banda | Concluída | 7 faixas reais de DANCHO sob pedido no Piano, Music Box, Elecuente e Menu Músicas + áudio espacial. |
| 18 | Otimização, setores e zero Z-fighting | Concluída | `SurfaceLayers`, setores fundidos (`osmSectorGroups`), `InstancedMesh` e `colliderGrid` `O(1)`. |
| 19 | Editor integrado (`F10`) e Editor de Menus (`F9`) | Concluída | Mini-Blender ao vivo com raycast, 8 teleportes Pink Street, export JSON, Assistente IA opcional e Editor de Menus. |
