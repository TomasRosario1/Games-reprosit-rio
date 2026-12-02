# Revisão Visual — Pink Street / Cais do Sodré, Lisboa

> **Estado Atual:** Todo o jogo foi unificado e reconstruído exclusivamente na zona da **Pink Street / Cais do Sodré** (`web/versao-a/`), eliminando zonas secundárias dispersas para concentrar o máximo detalhe nas ruas, arquitetura lisboeta, bares, veículos e personagens.

## 1. Mapa, Ruas e Arquitetura
- **Malha Real OSM da Pink Street (`pink_street_osm.json`):** 98 edifícios reais, pavimento rosa real da Rua Nova do Carvalho (`pinkTris` com winding CCW `+Y`), asfalto das ruas adjacentes, 21 bares/estabelecimentos reais e 24 candeeiros.
- **Pormenor 3D Lisboeta (`pink_street_details.js`):**
  - Varandas 3D em ferro forjado com mísulas diagonais e vasos de terracota a partir de `y = 4,12 m` (sem nunca sobrepor letreiros de bares no rés-do-chão).
  - Socos, frisos de pedra, cornijas, beirados de telha terracota, caleiras, portas de madeira reais e lanternas de parede.
  - Guarda-chuvas 3D de 8 gomos, cabos catenários e grinaldas luminosas ao longo de toda a curva da Pink Street.
  - Esplanadas com mesas, cadeiras, copos, garrafas e aquecedores a gás; pilaretes com remate dourado, floreiras, caixotes do lixo e tampas de esgoto.
  - **Praça do Duque da Terceira**, **Av. 24 de Julho** (4 faixas, passadeiras, semáforos dinâmicos, 3 paragens Carris iluminadas, árvores e candeeiros de sódio) e **frente ribeirinha do Tejo** (quiosque verde, bancos, cabeços de amarração, escadaria de pedra, Cacilheiro laranja animado e silhueta iluminada da Ponte 25 de Abril + Cristo Rei no horizonte).

## 2. Interiores Visitáveis da História (6 Espaços na Pink Street)
1. **Prédio da Pink Street (`1.º Direito` T7):** Átrio em mármore, elevador central (`E`), escada em caracol de 26 degraus, sala com bandeira *Ódio Puro*, cortinas, janela panorâmica, Piano Vertical (`E`), cozinha com ventoinha rotativa, WC de azulejo azul e 7 quartos com regra estrita de escuridão.
2. **Bar «Music Box» + Esplanada:** Fachada de tijolo, letreiro iluminado legível, esplanada bordeaux, balcão de 8,5 m, 6 bancos vermelhos, garrafeira iluminada e áudio espacial.
3. **Bar «Pensão Amor»:** Interior visitável diretamente na Pink Street em veludo carmim com sofás e balcão.
4. **Discoteca «Elecuente»:** Entrada néon púrpura na Rua de São Paulo, pista em xadrez, 3 holofotes reativos ao grave, torres PA, palco DJ (`E`) e 14 dançarinos dinâmicos entrando fisicamente pela porta.
5. **Tasca do Cais:** Azulejos azuis lisboetas, teto em madeira escura, candeeiros suspensos e mesas com velas viradas para a Av. 24 de Julho.
6. **Garagem do Videoclip:** Portão metálico automático de sensor de proximidade virado para a Av. 24 de Julho, holofotes de estúdio, câmara de cinema, bandeira *Ódio Puro*, estantes e pneus.

## 3. Personagens (Todos os 20 Modelos Reais) e Veículos
- **55 Pessoas Vivas:** Todos os 20 modelos `person_00..19.glb` (10 homens + 10 mulheres em 6 estilos) com animações esqueléticas nativas (`walk`, `idle`, `talk`, `flinch`, `dance`), incluindo patrulhas diagonais na curva da Pink Street, 6 pares a conversar junto aos bares, barmen/seguranças, 5 personagens de missão e 14 dançarinos na Elecuente.
- **Frota 100% Carros, Parque de Estacionamento & IA Condutor–Peão:** **Parque de Estacionamento do Cais do Sodré** (11 lugares pintados, cancelas automáticas, sinal `P`, passagem pedonal para a Pink Street) + **14 carros conduzidos por NPCs 3D reais** (`npc_traffic_ai.js`) que circulam pela cidade, estacionam maioritariamente no parque (~78%) ou junto aos passeios (~22%), saem do carro, passeiam a pé pela Pink Street e regressam depois ao volante, somados a 7 carros livres estacionados (`F`) com marcas de pneu, fumo de drift, dano progressivo com queda de peças e cabeça garantidamente dentro da cabine.

![Pink Street e arquitetura lisboeta texturada](imagens/revisao-pink-street.png)

![Interior e público da discoteca](imagens/revisao-discoteca.png)
