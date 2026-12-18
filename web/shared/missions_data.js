/* ============================================================================
   PROTAGONISTA, 3 MISSÕES, 6 CUTSCENES & RADAR POIs — MAPA FINAL (ESTRADAS 12,5m c/ PIAL · PEDONAIS & PINK 7,5m)
   Coordenadas 100% calibradas aos blocos selados (0 invasões, 0 obstáculos nas estradas, 0 becos sem saída):
     • Casa de Nero (1.º Direito · Bloco Azul-Roxo Oeste): (-375.4, 4.2, 56.4)
     • Bar «Music Box» (R/C · Laranja 1 a Norte da Pink Street): (-19.0, 0, -12.9)
     • Pensão Amor (3F · Laranja 2 na Diagonal): (-80.0, 0, +28.0)
     • Discoteca «Elecuente» (Laranja 3 inclinada 33.75° · Extremo Este Pink Street): (+222.1, 0, -14.7)
     • Tasca do Cais (R/C · Laranja 4 · Esquina SE junto ao Passadiço): (+221.1, 0, +112.0)
     • Garagem do Videoclip (Verde-Claro inclinada 33.75° · Pátio NE): (+141.8, 0, -155.9)
     • Parque de Estacionamento Sul (30×10 = 300 carros): (+78.7, 0, +103.5)
     • Parque de Estacionamento Oeste (encostado a Norte da Casa de Nero): (-385.0, 0, -34.0)
   ============================================================================ */
window.MissionsData = (() => {
  const PROTAGONISTS = [
    {
      id: "nero",
      name: "Nero Dancho",
      role: "Voz & Letras · «Ódio Puro no Meu Peito»",
      accent: "#C7332E",
      modelIndex: 1,
      desc: "Acorda no 1.º Direito da sua casa na zona Oeste com o bloco cheio de rimas. A Pink Street, os bares, a Elecuente e o Passadiço do Tejo chamam pela estreia da banda."
    }
  ];

  // 4 Representantes + 1 «Yuri NR5» (podes alterar os nomes provisórios aqui em 1 linha!)
  const BAND_MEMBERS = [
    { id: "nero",   name: "Nero Dancho",          role: "Voz & Letras",  modelId: 1,  isYuri: false },
    { id: "tiago",  name: "Tiago «Riffs» Silva",  role: "Guitarra",      modelId: 3,  isYuri: false },
    { id: "duarte", name: "Duarte «Grave» Mendes",role: "Baixo",         modelId: 7,  isYuri: false },
    { id: "kiko",   name: "Kiko «Bombo» Ferreira",role: "Bateria",       modelId: 8,  isYuri: false },
    { id: "yuri",   name: "Yuri NR5",             role: "Produção (+1)", modelId: 13, isYuri: true  }
  ];

  // Instagram real do artista/banda para o QR Code dos cartazes espalhados pelo mapa (edita aqui!)
  const ARTIST_INSTAGRAM = {
    handle: "@odiopuronomeupeito",
    url: "https://www.instagram.com/odiopuronomeupeito/",
    caption: "ÓDIO PURO NO MEU PEITO · OFICIAL"
  };

  // Side Quest em 3 Fases: Ajudar o Mendigo -> Pulseira VIP (Pensão Amor) -> Vigiar de Carro -> Código -> Casa do Mendigo
  const BEGGAR_SIDE_QUEST = {
    code: "4105",
    rewardHouse: 250,
    initialPos: { x: -64.0, y: 0.14, z: 12.0, yaw: 0.6 },
    restPos: { x: 149.2, y: 0.14, z: 118.6, yaw: 0.2 },
    stakeoutCenter: { x: 151.0, z: 123.5 },
    stakeoutRadius: 24.0,
    stakeoutDuration: 4.0,
    notePos: { x: 149.2, y: 0.16, z: 118.6 },
    doorPos: { x: 155.41, y: 0.14, z: 117.50 },
    wallInspectPos: { x: 155.41, y: 60.16, z: 108.4 },
    cutsceneHelp: {
      id: "sq_beggar_help",
      shots: [
        {
          style: "ref3_face_two",
          dur: 3.8,
          speaker: "Mendigo da Rua",
          text: "Obrigado pela ajuda, miúdo... Quase ninguém pára aqui nesta rua fria. Toma esta pulseira VIP.",
          camOffset: { x: 2.2, y: 1.45, z: 2.1 },
          lookOffset: { x: 0, y: 1.45, z: 0 }
        },
        {
          style: "ref5_fg_depth",
          dur: 4.2,
          speaker: "Mendigo da Rua",
          text: "Com isto entras na festa a sério da Pensão Amor — luzes a sério, pista cheia e bebidas por conta da casa. Mas cuidado com a Label...",
          camOffset: { x: -2.0, y: 1.55, z: 2.2 },
          lookOffset: { x: 0, y: 1.45, z: 0 }
        },
        {
          style: "ref4_high_wide",
          dur: 3.8,
          speaker: "Nero Dancho",
          text: "Ele foi-se embora depressa demais... Porque é que um sem-abrigo tinha uma pulseira destas? Vou segui-lo de carro até à Av. Ribeira das Naus.",
          camOffset: { x: 0.0, y: 3.2, z: 5.5 },
          lookOffset: { x: 0, y: 1.2, z: 0 }
        }
      ]
    },
    cutsceneStakeout: {
      id: "sq_beggar_stakeout",
      shots: [
        {
          style: "ref4_high_wide",
          dur: 4.2,
          speaker: "Vigia no Carro · Av. Ribeira das Naus",
          text: "Olha para ele ali no passeio do N.º 31... Não dorme na rua coisa nenhuma. Tem uma casa escondida mesmo ali!",
          camPos: { x: 147.0, y: 2.8, z: 127.0 },
          lookPos: { x: 153.2, y: 1.35, z: 118.2 }
        },
        {
          style: "ref5_fg_depth",
          dur: 4.0,
          speaker: "Vigia no Carro",
          text: "Deixou cair um papel dobrado junto ao passeio antes de entrar pela porta N.º 31! Tenho de sair do carro e apanhar esse papel.",
          camPos: { x: 146.2, y: 1.65, z: 121.6 },
          lookPos: { x: 151.8, y: 0.65, z: 118.0 }
        }
      ]
    },
    cutsceneWall: {
      id: "sq_beggar_wall",
      shots: [
        {
          style: "ref5_fg_depth",
          dur: 4.4,
          speaker: "Casa do Mendigo · Parede de Investigação",
          text: "Isto não é a casa de um mendigo... A parede está coberta de recortes, linhas vermelhas e planos para destruir «Ódio Puro no Meu Peito»!",
          camPos: { x: 155.41, y: 61.95, z: 111.2 },
          lookPos: { x: 155.41, y: 62.05, z: 107.35 }
        },
        {
          style: "ref3_face_two",
          dur: 4.4,
          speaker: "Nero Dancho",
          text: "Estão cá os nossos 4 nomes todos — Nero, Tiago, Duarte, Kiko — e o «Yuri NR5» riscado à parte... E aquele rabisco de máscara de porco é o mesmo da Label!",
          camPos: { x: 153.6, y: 61.85, z: 110.2 },
          lookPos: { x: 155.41, y: 62.05, z: 107.35 }
        }
      ]
    }
  };

  const MISSIONS = [
    {
      id: 1,
      code: "M1",
      startLetter: "A",
      targetLetter: "M",
      title: "Noite no Music Box",
      reward: 150,
      startPos: { x: -371.5, y: 0.14, z: 44.0 },
      startNpcName: "Amigo da Esquina",
      targetPos: { x: -19.0, y: 0.20, z: -14.7 },
      targetLabel: "Gerente do Bar «Music Box»",
      briefing: {
        resumo: "Desce do 1.º Direito (pela escada em caracol ou elevador central), fala com o teu contacto mesmo à porta de casa e segue até à Pink Street para entrares no Bar «Music Box» (R/C) e confirmares a noite do álbum com o Gerente.",
        passos: [
          "1. Segue a letra A no radar até ao passeio à porta do teu prédio e fala com o Amigo da Esquina (Tecla E).",
          "2. Pega no teu Monza SL/E 84 estacionado à porta (Tecla F) ou segue pelas estradas principais até à Pink Street e ao Bar «Music Box» (letra M no radar).",
          "3. Entra no bar pela entrada na Pink Street, aproxima-te do Gerente assinalado a dourado ao balcão e carrega em E para concluir a missão."
        ],
        dica: "Podes treinar no piano vertical da tua sala (1.º Direito) antes de descer para a rua."
      },
      cutsceneStart: {
        id: "cs1",
        shots: [
          {
            style: "ref1_low_sky",
            dur: 3.8,
            speaker: "Amigo da Esquina",
            text: "Finalmente desceste do 1.º Direito! A Pink Street está ao rubro esta noite e o pessoal pergunta todo pelo álbum.",
            camOffset: { x: 2.3, y: 0.72, z: 2.6 },
            lookOffset: { x: 0, y: 1.55, z: 0 }
          },
          {
            style: "ref3_face_two",
            dur: 3.6,
            speaker: "Nero Dancho",
            text: "Estive a acertar os últimos acordes no piano. Onde é que temos de aparecer primeiro aqui na zona?",
            camOffset: { x: 2.6, y: 1.48, z: -1.4 },
            lookOffset: { x: 0.0, y: 1.5, z: 0.0 }
          },
          {
            style: "ref4_high_wide",
            dur: 4.2,
            speaker: "Destino · Bar «Music Box» (Pink Street)",
            text: "Vai até à Pink Street — o Bar «Music Box» fica logo a norte do pavimento rosa, debaixo dos guarda-chuvas coloridos (letra M no radar).",
            camPos: { x: -11.5, y: 4.4, z: 3.5 },
            lookPos: { x: -19.0, y: 2.4, z: -5.1 }
          },
          {
            style: "ref5_fg_depth",
            dur: 3.8,
            speaker: "Destino · Falar com o Gerente",
            text: "Entra no Music Box e fala com o Gerente ao balcão (marcado a dourado) para fechar a noite do álbum.",
            camPos: { x: -14.8, y: 2.2, z: -8.3 },
            lookPos: { x: -19.0, y: 1.45, z: -15.0 }
          }
        ]
      },
      cutsceneEnd: {
        id: "cs2",
        shots: [
          {
            style: "ref4_high_wide",
            dur: 4.2,
            speaker: "Gerente do Music Box",
            text: "Entra, entra! A esplanada na Pink Street está cheia e o som lá fora já está a chamar malta da rua inteira.",
            camPos: { x: -13.5, y: 3.1, z: -7.5 },
            lookPos: { x: -19.0, y: 1.3, z: -15.5 }
          },
          {
            style: "ref3_face_two",
            dur: 4.4,
            speaker: "Nero Dancho",
            text: "Trazemos o som novo de «Ódio Puro no Meu Peito». Se correr bem aqui, seguimos logo pela Pink Street até à Elecuente.",
            camPos: { x: -16.8, y: 1.52, z: -12.7 },
            lookPos: { x: -19.2, y: 1.55, z: -15.7 }
          },
          {
            style: "ref5_fg_depth",
            dur: 4.0,
            speaker: "Gerente do Music Box",
            text: "Fechado! Toma €150 de adiantamento pela divulgação. Vai falar com o Contacto da Noite (letra C no radar) ali mesmo a meio da Pink Street.",
            camPos: { x: -21.8, y: 1.42, z: -13.5 },
            lookPos: { x: -18.8, y: 1.45, z: -15.7 }
          }
        ]
      }
    },
    {
      id: 2,
      code: "M2",
      startLetter: "C",
      targetLetter: "E",
      title: "Estreia na Elecuente (com o Grupo)",
      reward: 250,
      startPos: { x: 78.0, y: 0.05, z: -1.35 },
      startNpcName: "Contacto da Noite",
      clubDoorPos: { x: 200.5, y: 0, z: -0.2 },
      targetPos: { x: 222.94, y: 0.65, z: -15.21 },
      targetLabel: "Palco da Discoteca «Elecuente» (Grupo Completo)",
      briefing: {
        resumo: "O Contacto da Noite abriu a pista da Discoteca «Elecuente» no extremo Este da Pink Street. A tua banda inteira (Tiago, Duarte, Kiko e Yuri NR5) já está no palco à tua espera para o concerto em 5 pistas.",
        passos: [
          "1. Segue a letra C no radar até ao Contacto da Noite na Pink Street (Tecla E).",
          "2. Continua pela Pink Street até à Discoteca «Elecuente» no extremo Este (letra E no radar).",
          "3. Sobe ao palco com o resto do grupo, carrega em E e completa a atuação nas 5 pistas (D, F, G, J, K)."
        ],
        dica: "O grupo está todo em palco contigo — quanto maior o combo, mais pessoas entram pela porta física da Elecuente!"
      },
      cutsceneStart: {
        id: "cs3",
        shots: [
          {
            style: "ref5_fg_depth",
            dur: 3.8,
            speaker: "Contacto da Noite",
            text: "A Elecuente abriu a pista toda no fundo da Pink Street! O Tiago, o Duarte, o Kiko e o Yuri NR5 já subiram para afinar o som.",
            camOffset: { x: -2.2, y: 1.35, z: 2.1 },
            lookOffset: { x: 0, y: 1.5, z: 0 }
          },
          {
            style: "ref1_low_sky",
            dur: 3.6,
            speaker: "Nero Dancho",
            text: "Perfeito. Vou ter com a banda ao palco e pôr a Pink Street inteira a tremer ao som de «Ódio Puro no Meu Peito».",
            camOffset: { x: 2.1, y: 0.78, z: -2.2 },
            lookOffset: { x: 0, y: 1.6, z: 0 }
          },
          {
            style: "ref4_high_wide",
            dur: 4.2,
            speaker: "Destino · Discoteca «Elecuente» (Extremo Este)",
            text: "Segue em frente pela Pink Street até à entrada néon púrpura da Elecuente (letra E no radar) para subir ao palco.",
            camPos: { x: 186.6, y: 5.0, z: 9.1 },
            lookPos: { x: 204.1, y: 2.6, z: -2.7 }
          }
        ]
      },
      cutsceneTour: {
        id: "cs4",
        shots: [
          {
            style: "ref4_high_wide",
            dur: 4.0,
            speaker: "Reconhecimento · Elecuente",
            text: "Entrada néon púrpura da Elecuente no extremo da Pink Street — o porteiro já tem o vosso nome na lista.",
            camPos: { x: 195.1, y: 4.2, z: 10.1 },
            lookPos: { x: 204.1, y: 2.0, z: -2.7 }
          },
          {
            style: "ref4_high_wide",
            dur: 4.2,
            speaker: "Reconhecimento · Pista Principal",
            text: "Pista em xadrez com holofotes reativos ao grave. O público entra e sai consoante a energia do teu concerto.",
            camPos: { x: 213.2, y: 3.8, z: 3.6 },
            lookPos: { x: 214.6, y: 1.3, z: -9.7 }
          },
          {
            style: "ref5_fg_depth",
            dur: 4.0,
            speaker: "Reconhecimento · Palco DJ",
            text: "Sobe ao palco ao fundo e carrega em E junto à mesa de mistura para começar o espetáculo em 5 pistas.",
            camPos: { x: 210.9, y: 1.9, z: -18.3 },
            lookPos: { x: 223.4, y: 1.4, z: -15.6 }
          }
        ]
      }
    },
    {
      id: 3,
      code: "M3",
      startLetter: "R",
      targetLetter: "G",
      title: "Carro para o Videoclip",
      reward: 400,
      startPos: { x: 153.79, y: 0.14, z: -170.29 },
      startNpcName: "Realizador do Videoclip",
      targetPos: { x: 141.79, y: 0.16, z: -155.85 },
      targetLabel: "Garagem do Videoclip (Holofotes)",
      briefing: {
        resumo: "Falta a peça final da noite: gravar o videoclip oficial na Garagem de estúdio virada para o Pátio Nordeste. Fala com o Realizador, arranja um carro na rua ou no Parque Sul (30×10) e estaciona-o debaixo dos holofotes brancos lá dentro.",
        passos: [
          "1. Segue a letra R no radar até ao Pátio Nordeste (entrada da Garagem) e fala com o Realizador (Tecla E).",
          "2. Entra num carro estacionado ou a circular pelas estradas (Tecla F — Monza clássico, Táxi de Lisboa ou Polícia).",
          "3. Conduz pela Rua Norte até ao Pátio Nordeste e encosta à Garagem (letra G / chave inglesa no radar) — o portão abre sozinho — e estaciona sob os holofotes."
        ],
        dica: "Usa Espaço para travão de mão e derrapagem ao entrar na Garagem do Videoclip!"
      },
      cutsceneStart: {
        id: "cs5",
        shots: [
          {
            style: "ref3_face_two",
            dur: 3.8,
            speaker: "Realizador do Videoclip",
            text: "Os holofotes estão prontos, a câmara está montada... mas o carro que alugámos avariou ali no Parque Sul!",
            camOffset: { x: -2.2, y: 1.48, z: 2.0 },
            lookOffset: { x: 0, y: 1.5, z: 0 }
          },
          {
            style: "ref4_high_wide",
            dur: 3.8,
            speaker: "Destino · Arranjar um Carro (Parque Sul / Ruas)",
            text: "Apanha um carro estacionado à frente das casas ou no Parque Sul junto à Av. Ribeira das Naus (Tecla F).",
            camPos: { x: 94.0, y: 8.5, z: 125.0 },
            lookPos: { x: 78.65, y: 1.2, z: 103.5 }
          },
          {
            style: "ref4_high_wide",
            dur: 4.2,
            speaker: "Destino · Garagem do Videoclip (Pátio NE)",
            text: "Traz o carro de volta aqui para dentro pelo pátio — o portão metálico abre sozinho e estacionas na marca dourada (letra G no radar)!",
            camPos: { x: 162.0, y: 4.4, z: -175.0 },
            lookPos: { x: 141.79, y: 1.8, z: -155.85 }
          }
        ]
      },
      cutsceneEnd: {
        id: "cs6",
        shots: [
          {
            style: "ref2_ots_car",
            dur: 4.2,
            speaker: "Realizador do Videoclip",
            text: "Corta! Lindo! Esse carro debaixo dos holofotes brancos na garagem escura parece saído de um filme de culto!",
            camPos: { x: 149.7, y: 1.5, z: -161.1 },
            lookPos: { x: 141.79, y: 1.1, z: -155.85 }
          },
          {
            style: "ref5_fg_depth",
            dur: 4.4,
            speaker: "Nero Dancho",
            text: "Álbum apresentado no Music Box, pista da Elecuente cheia e videoclip fechado na garagem. Agora falta cobrar o que nos roubaram.",
            camPos: { x: 135.0, y: 1.8, z: -153.3 },
            lookPos: { x: 141.79, y: 1.2, z: -155.85 }
          }
        ]
      }
    },
    {
      id: 4,
      code: "M4",
      startLetter: "L",
      targetLetter: "B",
      title: "O Dinheiro da Label",
      reward: 500,
      startPos: { x: 52.0, y: 0.14, z: 59.0 },
      startNpcName: "Tiago «Riffs» Silva (Banda)",
      targetPos: { x: -151.15, y: 0.14, z: -96.0 },
      targetLabel: "Executivo da Label (Dinheiro Roubado)",
      briefing: {
        resumo: "A Label que prometeu distribuir o álbum desapareceu com o dinheiro todo do concerto da Elecuente! Encontra o Tiago na Rua da Boavista (letra L) e vai recuperar o saco da banda na Travessa de São Paulo (letra B).",
        passos: [
          "1. Segue a letra L no radar até à Rua da Boavista para falar com o Tiago da banda (Tecla E).",
          "2. Segue para a Travessa de São Paulo (zona Noroeste · letra B no radar) onde o Executivo da Label está escondido.",
          "3. Aproxima-te do Executivo e do saco de dinheiro (marcado a dourado) e carrega em E para o confrontar."
        ],
        dica: "Fica atento ao relâmpago durante o confronto — há qualquer coisa bizarra por trás da cara daquele gajo da Label..."
      },
      cutsceneStart: {
        id: "cs7",
        shots: [
          {
            style: "ref3_face_two",
            dur: 3.8,
            speaker: "Tiago «Riffs» Silva",
            text: "Nero! O executivo da Label limpou a bilheteira inteira da Elecuente e desapareceu antes de pagar à banda!",
            camOffset: { x: 2.2, y: 1.45, z: 2.2 },
            lookOffset: { x: 0, y: 1.5, z: 0 }
          },
          {
            style: "ref4_high_wide",
            dur: 4.2,
            speaker: "Destino · Travessa de São Paulo (Letra B)",
            text: "Viram o tipo com o saco do dinheiro escondido lá em cima, na Travessa de São Paulo (Noroeste). Vamos lá buscar o que é nosso!",
            camPos: { x: -136.0, y: 6.0, z: -80.0 },
            lookPos: { x: -151.15, y: 1.3, z: -96.0 }
          }
        ]
      },
      cutsceneEnd: {
        id: "cs8",
        shots: [
          {
            style: "ref5_fg_depth",
            dur: 3.8,
            speaker: "Nero Dancho",
            text: "Larga o saco, agora! Esse dinheiro é do suor da banda e de cada concerto na Pink Street!",
            camPos: { x: -146.5, y: 1.55, z: -91.5 },
            lookPos: { x: -151.15, y: 1.45, z: -96.0 }
          },
          {
            style: "ref1_low_sky",
            dur: 3.6,
            pigFlash: true,
            pigFlashMs: 420,
            speaker: "Executivo da Label (?)",
            text: "Fica com o saco... mas vocês não fazem ideia de quem está por trás desta cidade. Isto ainda agora começou!",
            camPos: { x: -149.2, y: 1.32, z: -93.6 },
            lookPos: { x: -151.15, y: 1.62, z: -96.0 }
          },
          {
            style: "ref3_face_two",
            dur: 3.8,
            speaker: "Nero Dancho",
            text: "Espera... no clarão do relâmpago eu vi uma máscara de porco?! Tenho de avisar o resto do grupo junto à Mata Nordeste!",
            camPos: { x: -154.5, y: 1.65, z: -93.8 },
            lookPos: { x: -151.15, y: 1.35, z: -96.0 }
          }
        ]
      }
    },
    {
      id: 5,
      code: "M5",
      startLetter: "V",
      targetLetter: "F",
      title: "Final na Mata · Começo do Videoclip",
      reward: 750,
      startPos: { x: 253.96, y: 0.14, z: -136.63 },
      startNpcName: "Grupo «Ódio Puro» (Mata NE)",
      targetPos: { x: 302.19, y: 0.5, z: -161.64 },
      targetLabel: "Clareira da Mata Nordeste (Videoclip)",
      briefing: {
        resumo: "Missão Final: Reúne-te com o grupo inteiro junto à entrada da Mata Nordeste (letra V) e sobe o trilho até à clareira iluminada (letra F) para gravar o começo oficial do videoclip — sob o olhar escondido da Label.",
        passos: [
          "1. Segue a letra V no radar até à entrada da Mata Nordeste (cruzamento do Pátio NE) e fala com o grupo (Tecla E).",
          "2. Sobe pelo trilho largo da mata (a pé ou de carro) até à clareira dos holofotes (letra F no radar).",
          "3. Aproxima-te da marca dourada junto às câmaras na clareira e carrega em E para rodar a cena final."
        ],
        dica: "Olha bem para o meio das árvores no relâmpago do fecho final!"
      },
      cutsceneStart: {
        id: "cs9",
        shots: [
          {
            style: "ref3_face_two",
            dur: 4.0,
            speaker: "Yuri NR5 & Banda",
            text: "Trouxeste o dinheiro de volta! O Tiago, o Duarte, o Kiko e o equipamento de filmagem já estão prontos ali em cima na clareira da mata.",
            camOffset: { x: -2.4, y: 1.45, z: 2.4 },
            lookOffset: { x: 0, y: 1.5, z: 0 }
          },
          {
            style: "ref4_high_wide",
            dur: 4.2,
            speaker: "Destino · Clareira da Mata Nordeste (Letra F)",
            text: "Sobe pelo trilho até à clareira iluminada (letra F no radar) para fecharmos a noite com a gravação do videoclip!",
            camPos: { x: 268.0, y: 7.5, z: -135.0 },
            lookPos: { x: 302.19, y: 2.5, z: -161.64 }
          }
        ]
      },
      cutsceneEnd: {
        id: "cs10",
        shots: [
          {
            style: "ref4_high_wide",
            dur: 4.4,
            speaker: "Grupo «Ódio Puro no Meu Peito»",
            text: "Luzes ligadas na encosta sobre Lisboa! O álbum está vivo, a banda está junta e o videoclip arranca mesmo aqui!",
            camPos: { x: 292.0, y: 4.2, z: -152.0 },
            lookPos: { x: 304.0, y: 2.0, z: -163.0 }
          },
          {
            style: "ref5_fg_depth",
            dur: 4.2,
            pigFlash: true,
            pigFlashMs: 520,
            speaker: "Entre as Árvores · Label (?)",
            text: "Um relâmpago rasga o céu sobre a mata... Entre os troncos, a figura da Label com a máscara de porco observa em silêncio — fim do capítulo!",
            camPos: { x: 303.5, y: 3.1, z: -161.0 },
            lookPos: { x: 318.0, y: 3.6, z: -176.0 }
          }
        ]
      }
    }
  ];

  // Locais no Radar — Mapa Road-First (estradas 11 m · pedonais 6,6 m + piais)
  const RADAR_POIS = [
    { icon: "house",   name: "Casa de Nero (1.º Direito)",          x: -402.0, z: 56.0,   color: "#2ed573" },
    { icon: "parking", name: "Parque de Estacionamento Oeste",      x: -390.0, z: -27.8,  color: "#3b82f6" },
    { icon: "bar",     name: "Bar Music Box (R/C)",                 x: -19.0,  z: -13.9,  color: "#ff7f50" },
    { icon: "bar",     name: "Pensão Amor (3F · VIP c/ Pulseira)",   x: -80.0,  z: 33.0,   color: "#ec4899" },
    { icon: "club",    name: "Discoteca Elecuente",                 x: 231.9,  z: -13.3,  color: "#c850ff" },
    { icon: "tasca",   name: "Tasca do Cais (R/C)",                 x: 234.6,  z: 118.0,  color: "#f59e0b" },
    { icon: "parking", name: "Parque Sul (30×10 · 300 Carros)",     x: 83.4,   z: 111.2,  color: "#3b82f6" },
    { icon: "garage",  name: "Garagem do Videoclip",                x: 149.6,  z: -154.8, color: "#f2b705" }
  ];

  return { PROTAGONISTS, BAND_MEMBERS, ARTIST_INSTAGRAM, BEGGAR_SIDE_QUEST, MISSIONS, RADAR_POIS };
})();
