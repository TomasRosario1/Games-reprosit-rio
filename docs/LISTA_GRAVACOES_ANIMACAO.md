# Lista Enxuta de Gravações — Animações («Álbum Experimental»)

> **Regra prática:** grava **apenas** os movimentos que dão identidade única ao jogo (*Nero Dancho*, banda *«Ódio Puro no Meu Peito»* e noite na Pink Street). Toda a locomoção base, condução e combate base vêm prontos e limpos da **Unity Asset Store / Mixamo** (sem perder horas a corrigir pés a deslizar ou loops partidos).

---

## Preparação Rápida (5 Regras)

- [ ] **Telemóvel fixo** (apoiado ou em tripé — sem mexer a câmara).
- [ ] **Corpo inteiro visível** da cabeça aos pés durante todo o vídeo.
- [ ] **Boa luz e fundo limpo** (sem janela/sol forte atrás de ti).
- [ ] **Roupa que marque bem os braços e pernas** (evitar casaco demasiado largo que esconda os cotovelos/joelhos).
- [ ] **2 segundos parado no início e no fim** de cada clipe (facilita o corte e o *retarget* para Humanoid na Unity).

---

## Os 6 Vídeos a Gravar *(~45 segundos no total)*

### 1. Postura & Atitude do Nero Dancho (*Idle / Ginga*) — `6–8 s`
- [ ] `01_nero_postura_frente34.mp4` (**3/4 Frente**)
- **O que fazer:** ficar de pé relaxado como na rua à noite, mudar o peso de uma perna para a outra, ajeitar ligeiramente o punho/casaco (como na capa) e olhar uma vez de lado.

### 2. Tocar Piano Vertical (*1.º Direito*) — `6–8 s`
- [ ] `02_piano_34.mp4` (**3/4 Lado/Costas**)
- **O que fazer:** sentado junto a uma mesa à altura de um teclado, mexer mãos/braços a tocar acordes e balançar suavemente a cabeça e o tronco ao ritmo.

### 3. Atuação no Palco / Mesa DJ (*Discoteca «Elecuente» · Missão 2*) — `8 s`
- [ ] `03_palco_elecuente_frente.mp4` (**Frente**)
- **O que fazer:** energia real de atuação da banda — uma mão a mexer na mesa/auscultador ou microfone e a outra a puxar pelo público ao beat.

### 4. Dança de Pista Lisboeta (*Público da Elecuente*) — `8–10 s`
- [ ] `04_danca_pista_frente34.mp4` (**3/4 Frente**)
- **O que fazer:** dança natural e relaxada de clube noturno (hip-hop / eletrónica), sem movimentos exagerados, para aplicar em loop aos dançarinos da pista.

### 5. Conversa de Rua / Cutscenes (*Music Box, Promotor & Realizador*) — `6–8 s`
- [ ] `05_conversa_cutscene_34.mp4` (**3/4 Frente**)
- **O que fazer:** falar de pé com gestos naturais das mãos, ombros e cabeça, como numa conversa normal à porta de um bar na Pink Street.

### 6. Reações Típicas dos Grupos Urbanos (*Chunga + Beto*) — `6 s`
- [ ] `06_reacoes_grupos_frente34.mp4` (**3/4 Frente**)
- **O que fazer:** gravar duas reações curtas separadas por 1 segundo parado: (1) postura firme de confronto (*Chunga* a encarar); (2) passo atrás com gesto de indignação (*Beto*).

---

## O Que NÃO Precisas de Gravar *(Vai Buscar Pronto na Unity / Mixamo)*

| Categoria | Animações (Prontas / Limpas) |
| :--- | :--- |
| **Locomoção Base** | Andar normal, correr (*jog*), sprint, arranque/travagem, viragem 180°, saltar/aterrar, agachar e andar furtivo, cansaço pós-sprint |
| **Veículos** | Entrar/sair de carro, conduzir (carro, mota, bicicleta, trotinete) |
| **Combate Base** | Guarda, combo de 4 socos, reação de impacto (*flinch* / empurrão) |

---

## Como Usar os 6 Vídeos na Unity (ou Web)

1. Converte os 6 `.mp4` em `.fbx` via **Rokoko Video** ou **Move One**.
2. Na **Unity**, importa os `.fbx` com Rig definido como **Humanoid** — ficam logo compatíveis via *retargeting* automático com **Nero Dancho** e com os **20 modelos humanos lisboetas (`person_00..19`)**.
3. Para a versão Web atual (`Three.js`), também podem ser exportados como clipes `.glb` no Blender.
