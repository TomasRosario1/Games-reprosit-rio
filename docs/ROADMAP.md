# Plano de Desenvolvimento (Roadmap) — Álbum Experimental

> **Foco Único:** Todo o desenvolvimento concentra-se exclusivamente na zona da **Pink Street / Cais do Sodré, Lisboa**, elevando continuamente o nível de detalhe das ruas, fachadas, interiores visitáveis, veículos e das 20 personagens lisboetas.

## 1. Base Concluída na Edição Web (`web/versao-a/`)
- **Mapa 100% Pink Street / Cais do Sodré:** Malha real OSM (`pink_street_osm.json` — 98 edifícios, pavimento rosa, asfalto, 21 bares) + arquitetura 3D lisboeta em `InstancedMesh` (`pink_street_details.js`), Av. 24 de Julho (4 faixas, semáforos, paragens Carris, quiosque), Praça do Duque da Terceira e frente do Tejo (Cacilheiro + horizonte Ponte 25 de Abril e Cristo Rei).
- **6 Espaços Visitáveis da História:** Prédio da Pink Street (`1.º Direito` T7 com piano, elevador e escada em caracol), Bar «Music Box» + Esplanada, Bar «Pensão Amor», Discoteca «Elecuente», «Tasca do Cais» e Garagem do Videoclip com portão automático.
- **Personagens & Frota Reais:** Protagonista único Nero Dancho + 55 pessoas vivas usando todos os **20 modelos lisboetas (`person_00..19.glb`)** com animações nativas (`idle`, `walk`, `talk`, `flinch`, `dance`), mais 12 veículos de trânsito e 15 veículos estacionados conduzíveis (`F`).
- **Campanha, Música & Ferramentas:** 3 missões + 6 cutscenes na Pink Street, modo musical de 5 pistas com as 7 faixas reais da banda sob pedido, 22 filtros visuais, HUD compacto `128px`, stencil de carregamento, Editor Mini-Blender (`F10`), Editor de Menus (`F9`) e Visualizador LiDAR HD (`web/mapa-lidar/`).

## 2. Próximas Etapas de Evolução na Pink Street
1. **Mais Interiores Visitáveis na Pink Street:** Abrir interiores jogáveis adicionais nos bares clássicos da Rua Nova do Carvalho (*Velha Senhora*, *Bar do Cais*, *O Bom O Mau e O Vilão*) com personagens e mini-eventos próprios.
2. **Expansão Narrativa (Missões 4 a 10):** Novas missões noturnas no ecossistema da Pink Street / Cais do Sodré (entrega de vinis, promoção de concertos, perseguições na Av. 24 de Julho e concerto final).
3. **Sistema Policial & Vida Urbana Avançada:** Polícia Municipal / PSP na Av. 24 de Julho com indicador de 5 níveis, clima variável (chuva noturna com reflexos no pavimento rosa) e mais rotinas sociais dos 20 modelos humanos.
4. **Integração Opcional com IA Local (Ollama):** Expandir comandos em português no Mini-Blender (`F10`) para gerar composições de luz, mobiliário de esplanada e decoração de rua na Pink Street.
