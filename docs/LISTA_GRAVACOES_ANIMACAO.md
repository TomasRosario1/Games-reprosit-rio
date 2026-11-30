# Lista de Gravações — Animações Realistas («Álbum Experimental»)

Guia prático de filmagem com telemóvel para capturar movimentos reais (para afinar a física de locomoção em `web/shared/player_locomotion.js` e converter em animações 3D reais `.fbx` / `.glb` via Vídeo→Mocap).

---

## Preparação Rápida (Antes de Filmar)

- [ ] **Telemóvel fixo** (apoiado ou em tripé — **não mexer a câmara** durante a gravação).
- [ ] **Enquadramento horizontal (paisagem)** à altura da cintura/peito (dá mais espaço para andar e correr de lado).
- [ ] **Corpo inteiro sempre visível** da cabeça até aos ténis em todos os segundos do vídeo.
- [ ] **Boa iluminação e fundo simples** (evitar contraluz forte atrás de ti).
- [ ] **Roupa contrastante** que deixe ver claramente ombros, cotovelos, ancas, joelhos e tornozelos.
- [ ] *(Opcional, ajuda ainda mais)* Colar pequenas tiras de fita/autocolantes de cor viva nos **ombros, cotovelos, anca, joelhos e tornozelos**.
- [ ] **Regra dos 2 segundos (para Vídeo→Mocap):** começar e terminar cada vídeo com **2 segundos parado normal** virado para a câmara.

---

## Ordem Rápida (Se Quiseres Começar Pelo Essencial)

Se quiseres testar primeiro em **5 minutos**, grava apenas estes **5 movimentos**:
1. **#1 Parado (*Idle*)** — Frente + Lado
2. **#2 Andar Calmo** — Lado + Costas
3. **#3 Correr Normal (*Jog*)** — Lado + Costas
4. **#5 Arranque + Travagem** — Lado
5. **#7 Saltar e Aterrar** — Lado

---

## Bloco 1 — Movimentação Base *(Prioridade Máxima — 80% do realismo)*

### 1. Parado (*Idle*) — `6–8 s`
- [ ] `01_idle_frente.mp4` (**Frente**)
- [ ] `01_idle_lado.mp4` (**Lado / Perfil**)
- **O que fazer:** ficar de pé de forma natural (braços soltos, sem rigidez), respirar, trocar ligeiramente o peso de uma perna para a outra e olhar uma vez para o lado.

### 2. Andar Calmo / Ginga Urbana (`Alt`) — `6–8 s`
- [ ] `02_andar_lado.mp4` (**Lado / Perfil**)
- [ ] `02_andar_costas.mp4` (**Costas**)
- [ ] `02_andar_frente.mp4` (**Frente**)
- **O que fazer:** dar 5 a 6 passos naturais à tua velocidade normal, mantendo a tua postura real de ombros, balanço da anca e movimento dos braços.

### 3. Correr Normal / Trote (*Jog* — `WASD`) — `5–6 s`
- [ ] `03_jog_lado.mp4` (**Lado / Perfil**)
- [ ] `03_jog_costas.mp4` (**Costas**)
- **O que fazer:** trote urbano contínuo, cotovelos dobrados (~90°) e tronco ligeiramente inclinado à frente.

### 4. Sprint Rápido (`Shift`) — `4–5 s`
- [ ] `04_sprint_lado.mp4` (**Lado / Perfil**)
- [ ] `04_sprint_costas.mp4` (**Costas**)
- **O que fazer:** corrida mais rápida, passada mais longa, braços a bombear com força e tronco mais inclinado para a frente.

### 5. Arranque + Travagem (*Start & Stop*) — `5–6 s`
- [ ] `05_arranque_travagem_lado.mp4` (**Lado / Perfil**)
- [ ] `05_arranque_travagem_costas34.mp4` (**3/4 Costas**)
- **O que fazer:** começar parado → arrancar a andar/correr → **travar de repente**, deixando o corpo dar o passo natural de assentamento e recuperar o equilíbrio.

### 6. Viragem 180° (*Pivot*) — `4–5 s`
- [ ] `06_pivot_frente34.mp4` (**Frente / 3/4**)
- [ ] `06_pivot_lado.mp4` (**Lado / Perfil**)
- **O que fazer:** andar numa direção, cravar o pé no chão e dar meia-volta completa para o sentido oposto (gravar 1x a virar à esquerda e 1x à direita).

### 7. Saltar e Aterrar (`Espaço`) — `4–5 s`
- [ ] `07_saltar_lado.mp4` (**Lado / Perfil**)
- [ ] `07_saltar_frente.mp4` (**Frente**)
- **O que fazer:** fazer **1 salto parado** (dobrar joelhos → impulsionar → aterrar absorvendo o impacto) e **1 salto em movimento** a andar/correr.

### 8. Agachar & Andar Furtivo (`C`) — `6–8 s`
- [ ] `08_agachar_lado.mp4` (**Lado / Perfil**)
- [ ] `08_agachar_costas.mp4` (**Costas**)
- **O que fazer:** baixar-te (joelhos fletidos), ficar 2 s agachado parado, dar 4 passos furtivos e voltar a levantar-te.

### 9. Cansado / Recuperação Pós-Sprint — `4–5 s`
- [ ] `09_cansado_frente.mp4` (**Frente**)
- [ ] `09_cansado_lado.mp4` (**Lado / Perfil**)
- **O que fazer:** parar após corrida, respiração funda visível nos ombros e peito, ligeira inclinação antes de recuperar a postura normal.

---

## Bloco 2 — Ação & Combate *(Rua)*

### 10. Guarda + Combo de 4 Socos — `6 s`
- [ ] `10_combo4_lado.mp4` (**Lado / Perfil**)
- [ ] `10_combo4_frente34.mp4` (**3/4 Frente**)
- **O que fazer:** subir a guarda → 1.º soco esquerdo (jab) → 2.º soco direito (direto) → 3.º cruzado → 4.º gancho finalizador (rodando a anca e os ombros).

### 11. Empurrão / Recuar (*Hit React*) — `3–4 s`
- [ ] `11_impacto_lado.mp4` (**Lado / Perfil**)
- [ ] `11_impacto_frente34.mp4` (**3/4 Frente**)
- **O que fazer:** simular levar um empurrão/impacto no peito ou ombro, dar um passo atrás desequilibrado e retomar a guarda.

---

## Bloco 3 — Vida da Banda & Interações («Álbum Experimental»)

### 12. Tocar Piano *(1.º Direito)* — `6 s`
- [ ] `12_piano_lado.mp4` (**Lado / Perfil**)
- [ ] `12_piano_costas34.mp4` (**3/4 Costas**)
- **O que fazer:** mãos à altura de um teclado (podes simular numa mesa), mexer dedos e balançar suavemente o tronco e a cabeça ao ritmo.

### 13. Mesa DJ & Pista de Dança *(Discoteca Elecuente)* — `6–8 s`
- [ ] `13_dj_frente.mp4` (**Frente — DJ Samuka**)
- [ ] `13_danca_pista_frente34.mp4` (**3/4 Frente — Público da Pista**)
- **O que fazer:** (1) mexer nos controlos da mesa DJ com uma mão no auscultador; (2) dança relaxada de pista/hip-hop ao beat para os NPCs da Elecuente.

### 14. Diálogo / Cutscenes *(Esplanada Music Box & Avenida)* — `6 s`
- [ ] `14_dialogo_frente.mp4` (**Frente**)
- [ ] `14_dialogo_34.mp4` (**3/4**)
- **O que fazer:** falar de pé com gestos naturais das mãos, cabeça e ombros (como numa conversa real à noite em Lisboa).

### 15. Entrar no Carro & Conduzir (`F`) — `6 s`
- [ ] `15_carro_entrar_lado.mp4` (**Lado / Perfil**)
- [ ] `15_carro_conduzir_34.mp4` (**3/4 Frente**)
- **O que fazer:** simular abrir a porta, baixar a cabeça para entrar e sentar numa cadeira com as mãos no volante (virar para a esquerda e para a direita).

---

## Como Enviar e Integrar no Jogo

1. Guarda os vídeos numa pasta com os nomes acima (ex.: `02_andar_lado.mp4`).
2. **Para afinar já a física do jogo:** envia os vídeos do Bloco 1 no chat — ajusto o ritmo, peso, anca, inclinação e tempo de passada diretamente em `web/shared/player_locomotion.js`.
3. **Para converter em animações 3D reais (`.glb`):** podemos passar estes mesmos vídeos por **Rokoko Video** (gratuito no navegador) ou **Move One**, fazer *retarget* no Blender para o esqueleto do modelo base e importar todos os clipes com *crossfade* suave nas Versões A e B.
