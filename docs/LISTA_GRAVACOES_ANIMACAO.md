# Mapa de Animações — 4 Packs Unity Asset Store + Gravações Opcionais («Álbum Experimental»)

> **Regra prática:** a base quase completa do jogo vem diretamente dos teus **4 packs já ligados na conta Unity (`My Assets`)**, configurados automaticamente pelo menu **`Álbum Experimental → 3. Auto-Detetar & Ligar os 4 Packs de Animação`** e espelhados na Edição Web (`web/shared/npc_variants.js`).

---

## Os 4 Packs Oficiais da Tua Conta Unity (`My Assets`)

| Pack da Unity Asset Store | Onde é Usado no Jogo | Peso / Regra |
| :--- | :--- | :--- |
| **Human Basic Motions FREE** *(Kevin Iglesias)* | Movimentos base do protagonista **Nero Dancho** e de todos os **NPCs** (`Idle`, `Walk`, `Run`, `Sprint`, `Jump`, `Turn`, `Sit`) | **100%** da locomoção base |
| **dance: Shy Dancing 1 (132bpm)** *(MocapDancer)* | Dança principal do público em festa na **Discoteca «Elecuente»** e noite da Pink Street | **90%** dos NPCs na festa |
| **MC Sample - Believable 3D Animations** *(Mocap Central)* | Extração seletiva de clipes realistas: **Piano** (`1.º Direito`), **comportamento natural / conversas**, **andar normalmente** (variedade de peões) e **dança natural** | **9%** dos NPCs na festa + Piano + Comportamento + Andar natural |
| **Human Dance Animations FREE** *(Kevin Iglesias)* | Dança expressiva/rara de destaque na pista | **1%** dos NPCs na festa |

> **Distribuição total na pista de festa:** `90% Shy Dancing 1` + `9% MC Sample (dança natural)` + `1% Human Dance Animations` = **`100%`**.

---

## Como Ativar os 4 Packs na Unity (3 Cliques)

1. Abre o projeto `unity/` no **Unity 6 LTS**.
2. Vai a **Window → Package Manager → My Assets** e clica em **Download → Import** nos 4 packs acima.
3. No menu superior da Unity, clica em:
   - **`Álbum Experimental → 3. Auto-Detetar & Ligar os 4 Packs de Animação`**
   - Isto cria e preenche automaticamente `Assets/Resources/AlbumExperimentalAnimationLibrary.asset`, `Nero_Humanoid.controller` e `UrbanNPC_Humanoid.controller`.

---

## Gravações Pessoais Opcionais *(Apenas se Quiseres Toque Único da Banda)*

Com o **MC Sample** a cobrir **Piano**, **comportamento natural**, **andar normal** e **dança**, e o **Shy Dancing 1** + **Human Dance** a cobrir a pista toda, já não precisas de gravar piano, dança de pista nem conversas base. Se um dia quiseres adicionar gestos exclusivos teus, bastam estes **3 clipes curtos** (~20 s no total):

1. **Postura & Atitude do Nero Dancho (`6–8 s`, 3/4 Frente):** ficar de pé relaxado como na capa e ajeitar o casaco/punho.
2. **Atuação no Palco / Mesa DJ da «Elecuente» (`8 s`, Frente):** mão na mesa/microfone e outra a puxar pelo público ao ritmo.
3. **Reações Chunga & Beto (`6 s`, 3/4 Frente):** postura firme de confronto (*Chunga*) e passo atrás indignado (*Beto*).

### O Que NÃO Precisas de Gravar

| Categoria | Origem |
| :--- | :--- |
| **Locomoção Base** | *Human Basic Motions FREE* + andar natural do *MC Sample* |
| **Festa / Pista Elecuente** | *dance: Shy Dancing 1* (`90%`) + *MC Sample* (`9%`) + *Human Dance Animations* (`1%`) |
| **Piano & Comportamento Natural** | *MC Sample - Believable 3D Animations* |
| **Condução de Carros & Combate Base** | Sistema de cabine/volante do projeto + packs Humanoid |
