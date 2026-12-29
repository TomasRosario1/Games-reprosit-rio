/* ============================================================================
   PROTAGONISTA, BANDA (4 + 1 YURINR5), INSTAGRAMS REAIS, 3 MISSÕES & SIDE QUESTS
   - Instagrams reais:
     • Grupo (Principal Patrocinado): https://www.instagram.com/odiopuronomeupeito/
     • Nero Dancho (Principal):      https://www.instagram.com/nerodancho/
     • Delyk Desosa:                 https://www.instagram.com/delykdesosa/
     • Santana:                      https://www.instagram.com/santanaslimane/
   - Coordenadas-chave:
     • Casa de Nero (Porta R/C): (-371.5, 0.14, 44.0..48.0)
     • Tasca do Cais (Bar do Manager): Ext (-371->191.0, 110.2) · Int Balcão (205.5, 0.16, 110.2)
     • Bar «Music Box» (Palco R/C): (-12.8, 0.54, -12.2)
     • Discoteca «Elocuente» (Entrada · 2.º Piso VIP): (+202.2, 0.14, -6.5) -> Palco VIP (+222.5, 5.10, -16.1)
     • Garagem do Videoclip (Side Quest 2 & Reparações): (+153.8, 0.14, -170.3) -> (+141.8, 0.16, -155.9)
     • Mata Nordeste (Final Perseguição M3 / Videoclip): (+298.0, 0.5, -160.0)
   ============================================================================ */
window.MissionsData = (() => {
  const PROTAGONISTS = [
    {
      id: "nero",
      name: "Nero Dancho",
      role: "Voz & Letras · «Ódio Puro no Meu Peito»",
      accent: "#C7332E",
      modelIndex: 1,
      instagram: "https://www.instagram.com/nerodancho/",
      handle: "@nerodancho",
      desc: "O rosto principal de «Ódio Puro no Meu Peito». Acorda no 1.º Direito na Pink Street pronto para levar o álbum aos palcos, mas alguém de máscara de porco anda a mexer os cordelinhos na sombra."
    }
  ];

  // Representantes oficiais de «Ódio Puro no Meu Peito»: Santana, Nero Dancho, Delyk Desosa, DJ Samuka + YuriNR5
  const BAND_MEMBERS = [
    { id: "nero",    name: "Nero Dancho",  role: "Principal · Voz & Letras", modelId: 1,  handle: "@nerodancho",         url: "https://www.instagram.com/nerodancho/" },
    { id: "santana", name: "Santana",      role: "MC & Linhas Pesadas",      modelId: 3,  handle: "@santanaslimane",     url: "https://www.instagram.com/santanaslimane/" },
    { id: "delyk",   name: "Delyk Desosa", role: "Flow & Rimador",           modelId: 7,  handle: "@delykdesosa",        url: "https://www.instagram.com/delykdesosa/" },
    { id: "samuka",  name: "DJ Samuka",    role: "Mesa, Cortes & Beats",     modelId: 8,  handle: "@odiopuronomeupeito", url: "https://www.instagram.com/odiopuronomeupeito/" },
    { id: "yuri",    name: "YuriNR5",      role: "Convidado / Alvo NR5 (+1)",modelId: 13, handle: "YuriNR5 (São Paulo · Lisboa)", url: "https://www.instagram.com/odiopuronomeupeito/", isYuri: true }
  ];

  // Contas Instagram reais para os Cartazes QR espalhados pelo mapa (@odiopuronomeupeito patrocinado!)
  const ARTIST_INSTAGRAMS = {
    group: {
      id: "group",
      handle: "@odiopuronomeupeito",
      url: "https://www.instagram.com/odiopuronomeupeito/",
      caption: "ÓDIO PURO NO MEU PEITO · GRUPO OFICIAL",
      badge: "PATROCINADO · COLETIVO OFICIAL",
      sponsored: true
    },
    nero: {
      id: "nero",
      handle: "@nerodancho",
      url: "https://www.instagram.com/nerodancho/",
      caption: "NERO DANCHO · ARTISTA PRINCIPAL",
      badge: "MEMBRO PRINCIPAL",
      sponsored: false
    },
    delyk: {
      id: "delyk",
      handle: "@delykdesosa",
      url: "https://www.instagram.com/delykdesosa/",
      caption: "DELYK DESOSA · ÓDIO PURO",
      badge: "REPRESENTANTE",
      sponsored: false
    },
    santana: {
      id: "santana",
      handle: "@santanaslimane",
      url: "https://www.instagram.com/santanaslimane/",
      caption: "SANTANA · ÓDIO PURO",
      badge: "REPRESENTANTE",
      sponsored: false
    }
  };

  const ARTIST_INSTAGRAM = ARTIST_INSTAGRAMS.group;

  // Side Quest 1 (Obrigatório ajudar primeiro para desbloquear M2 · Pulseira VIP do 2.º Piso do «Elocuente»)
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
    yuriInspectPos: { x: 158.4, y: 60.16, z: 109.2 },
    cutsceneHelp: {
      id: "sq_beggar_help",
      shots: [
        {
          style: "ref3_face_two",
          dur: 3.8,
          speaker: "Mendigo da Rua",
          text: "Obrigado pela ajuda, Nero... Quase ninguém pára aqui nesta rua fria. Toma esta Pulseira VIP.",
          camOffset: { x: 2.2, y: 1.45, z: 2.1 },
          lookOffset: { x: 0, y: 1.45, z: 0 }
        },
        {
          style: "ref5_fg_depth",
          dur: 4.2,
          speaker: "Mendigo da Rua",
          text: "A festa a sério não é cá em baixo — é no 2.º andar da Discoteca «Elocuente», com a pista VIP aberta e bebidas à conta!",
          camOffset: { x: -2.0, y: 1.55, z: 2.2 },
          lookOffset: { x: 0, y: 1.45, z: 0 }
        },
        {
          style: "ref4_high_wide",
          dur: 3.8,
          speaker: "Nero Dancho",
          text: "Já dá para voltar ao Manager e desbloquear o «Elocuente»! Mas porque é que um mendigo tinha uma pulseira VIP? Vou segui-lo de carro pela Av. Ribeira das Naus.",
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
          text: "Olha para ele ali no passeio do N.º 31... Tem casa própria escondida atrás da avenida!",
          camPos: { x: 147.0, y: 2.8, z: 127.0 },
          lookPos: { x: 153.2, y: 1.35, z: 118.2 }
        },
        {
          style: "ref5_fg_depth",
          dur: 4.0,
          speaker: "Vigia no Carro",
          text: "Deixou cair um papel dobrado antes de entrar pela porta N.º 31! Vou sair do carro e apanhar o papel.",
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
          text: "Isto não é só espiar... São folhas A4 coladas à pressa com as nossas fotografias riscadas a vermelho e um plano escrito à mão para matar o grupo inteiro!",
          camPos: { x: 155.41, y: 61.95, z: 111.2 },
          lookPos: { x: 155.41, y: 62.05, z: 107.35 }
        },
        {
          style: "ref3_face_two",
          dur: 4.6,
          speaker: "Nero Dancho",
          text: "Nero Dancho, Santana, Delyk Desosa, DJ Samuka e YuriNR5... está aqui o nosso nome todo, um papel a dizer «São Paulo - Lisboa» e os nossos vinis e CDs espalhados no chão. Temos de avisar o pessoal já!",
          camPos: { x: 153.6, y: 61.85, z: 110.2 },
          lookPos: { x: 155.41, y: 62.05, z: 107.35 }
        }
      ]
    }
  };

  // Side Quest 2 (Preservada): Garagem do Videoclip (+€400) e Ponto de Reparação de Carros
  const GARAGE_SIDE_QUEST = {
    id: "sq_garage",
    title: "Carro para o Videoclip (Garagem NE)",
    reward: 400,
    startPos: { x: 153.79, y: 0.14, z: -170.29 },
    targetPos: { x: 141.79, y: 0.16, z: -155.85 },
    cutsceneStart: {
      id: "sq_gar_start",
      shots: [
        {
          style: "ref3_face_two",
          dur: 3.8,
          speaker: "Realizador da Garagem",
          text: "Nero! Os holofotes aqui na Garagem do Pátio Nordeste estão ligados — se trouxeres um carro cá para dentro fazemos umas tomadas extra para o videoclip.",
          camOffset: { x: -2.2, y: 1.48, z: 2.0 },
          lookOffset: { x: 0, y: 1.5, z: 0 }
        },
        {
          style: "ref4_high_wide",
          dur: 3.8,
          speaker: "Destino · Garagem do Videoclip",
          text: "Pega em qualquer carro da rua ou do Parque Sul (Tecla F) e estaciona-o debaixo dos holofotes brancos aqui dentro (€400 + reparação livre).",
          camPos: { x: 162.0, y: 4.4, z: -175.0 },
          lookPos: { x: 141.79, y: 1.8, z: -155.85 }
        }
      ]
    },
    cutsceneEnd: {
      id: "sq_gar_end",
      shots: [
        {
          style: "ref2_ots_car",
          dur: 4.0,
          speaker: "Realizador da Garagem",
          text: "Perfeito! Essas tomadas do carro na garagem vão entrar diretas no corte do videoclip oficial!",
          camPos: { x: 149.7, y: 1.5, z: -161.1 },
          lookPos: { x: 141.79, y: 1.1, z: -155.85 }
        }
      ]
    }
  };

  // ---------------- 3 MISSÕES PRINCIPAIS OFICIAIS (M1 · M2 · M3) ----------------
  const MISSIONS = [
    {
      id: 1,
      code: "M1",
      startLetter: "A",
      managerLetter: "T",
      targetLetter: "M",
      title: "Primeira Noite · Music Box",
      reward: 200,
      startPos: { x: -371.5, y: 0.14, z: 44.0 },
      startNpcName: "Amigo da Esquina",
      managerPos: { x: 205.5, y: 0.16, z: 110.2 },
      managerNpcName: "Manager da Noite",
      targetPos: { x: -12.8, y: 0.54, z: -12.2 },
      targetLabel: "Palco do Bar «Music Box» (Modo Fácil)",
      briefing: {
        resumo: "Um conhecido à tua porta avisa-te que o Manager está na Tasca do Cais (bar só de copos) a organizar a festa. Vai falar com ele e segue até ao palco novo do «Music Box» para tocar a primeira música em Modo Fácil.",
        passos: [
          "1. Fala com o teu Conhecido à porta de casa (letra A no radar · Tecla E).",
          "2. Vai à Tasca do Cais junto ao Passadiço (letra T no radar), entra pelo portal amarelo e fala com o Manager.",
          "3. Entra no Bar «Music Box» na Pink Street (letra M no radar), sobe ao palco novo e completa a atuação nas 5 pistas (Modo Fácil)."
        ],
        dica: "Depois desta estreia, procura o Mendigo (?) na Pink Street — a Side Quest dele é obrigatória para entrar na festa VIP do «Elocuente»!"
      },
      cutsceneStart: {
        id: "m1_cs1",
        shots: [
          {
            style: "ref1_low_sky",
            dur: 3.8,
            speaker: "Amigo da Esquina",
            text: "Nero! O pessoal já está todo a ferver pela noite. O Manager anda na Tasca do Cais a beber um copo enquanto fecha o cartaz.",
            camOffset: { x: 2.3, y: 0.72, z: 2.6 },
            lookOffset: { x: 0, y: 1.55, z: 0 }
          },
          {
            style: "ref4_high_wide",
            dur: 4.0,
            speaker: "Destino · Tasca do Cais (Letra T)",
            text: "Passa pela Tasca do Cais junto ao rio (letra T no radar) e fala com o Manager para ele confirmar onde vamos atuar hoje.",
            camPos: { x: 184.0, y: 4.5, z: 116.5 },
            lookPos: { x: 195.0, y: 2.0, z: 110.2 }
          }
        ]
      },
      cutsceneManager: {
        id: "m1_cs2",
        shots: [
          {
            style: "ref3_face_two",
            dur: 4.0,
            speaker: "Manager da Noite",
            text: "Boas, Nero! Montei um palco novo no Bar «Music Box» ali na Pink Street. Vai lá aquecer o público esta noite — deixei o som regulado em Modo Fácil!",
            camPos: { x: 201.5, y: 1.65, z: 112.4 },
            lookPos: { x: 205.5, y: 1.45, z: 110.2 }
          },
          {
            style: "ref4_high_wide",
            dur: 3.8,
            speaker: "Destino · Palco «Music Box» (Letra M)",
            text: "Segue para a Pink Street, entra no «Music Box» e sobe ao palco novo à direita do balcão para tocar a 1.ª faixa de «Ódio Puro no Meu Peito».",
            camPos: { x: -12.0, y: 4.2, z: 2.5 },
            lookPos: { x: -19.0, y: 2.0, z: -5.1 }
          }
        ]
      }
    },
    {
      id: 2,
      code: "M2",
      startLetter: "T",
      bouncerLetter: "E",
      targetLetter: "E",
      title: "Festa VIP · Elocuente (2.º Piso)",
      reward: 350,
      requiresVipBracelet: true,
      startPos: { x: 205.5, y: 0.16, z: 110.2 },
      startNpcName: "Manager da Noite (Tasca)",
      bouncerPos: { x: 202.2, y: 0.14, z: -6.5 },
      bouncerNpcName: "Segurança do «Elocuente»",
      // Palco do 2.º Piso VIP dentro do Elocuente (elToWorld(1.2, -1.0) a Y = 5.10)
      targetPos: { x: 222.55, y: 5.10, z: -16.15 },
      targetLabel: "Palco VIP · 2.º Piso do «Elocuente»",
      cctvDoorPos: { x: 203.90, y: 4.65, z: -17.60 },
      cctvMonitorsPos: { x: 222.0, y: 80.16, z: -15.20 },
      cctvDeskPos: { x: 222.0, y: 80.16, z: -15.20 },
      briefing: {
        resumo: "Para desbloquear o concerto no «Elocuente», precisas primeiro da Pulseira VIP do Mendigo (marca ? ciano). Com a pulseira no pulso, canta com o grupo no 2.º Piso VIP — depois entra pela porta «VIGILÂNCIA · CÂMARAS» no fundo da sala e vê o conjunto de monitores!",
        passos: [
          "1. (Obrigatório) Encontra o Mendigo na Pink Street (? ciano) e ajuda-o para receberes a Pulseira VIP.",
          "2. Vai falar outra vez com o Manager dentro da Tasca do Cais (letra T no radar · Tecla E).",
          "3. Entra no «Elocuente» (letra E), sobe ao 2.º Piso VIP e toca com o grupo no palco.",
          "4. Após o concerto, abre a porta «VIGILÂNCIA · CÂMARAS» no fundo do 2.º Piso VIP e interage com o conjunto de monitores."
        ],
        dica: "No 1.º piso do Elocuente tens a entrada; a festa VIP (bebidas €0) e a porta das câmaras ficam lá em cima no 2.º Piso VIP!"
      },
      cutsceneStart: {
        id: "m2_cs1",
        shots: [
          {
            style: "ref5_fg_depth",
            dur: 3.8,
            speaker: "Manager da Noite",
            text: "Arranjaste a Pulseira VIP?! Excelente! Reservei-vos o 2.º andar da Discoteca «Elocuente» no extremo Este da Pink Street.",
            camPos: { x: 201.8, y: 1.65, z: 112.2 },
            lookPos: { x: 205.5, y: 1.45, z: 110.2 }
          },
          {
            style: "ref4_high_wide",
            dur: 4.0,
            speaker: "Destino · Entrada do «Elocuente» (Letra E)",
            text: "Passa pelo Segurança à porta do «Elocuente» primeiro — ele não conhece caras novas, mas com a pulseira e o meu nome na lista deixa-vos subir!",
            camPos: { x: 194.5, y: 4.2, z: 9.8 },
            lookPos: { x: 204.1, y: 2.0, z: -2.7 }
          }
        ]
      },
      cutsceneBouncer: {
        id: "m2_cs2",
        shots: [
          {
            style: "ref3_face_two",
            dur: 3.6,
            speaker: "Segurança do «Elocuente»",
            text: "Alto aí — quem és tu? Nunca te vi aqui na Pink Street. Sem nome na porta não entra ninguém para o 2.º piso!",
            camPos: { x: 198.4, y: 1.75, z: -4.2 },
            lookPos: { x: 202.2, y: 1.55, z: -6.5 }
          },
          {
            style: "ref3_face_two",
            dur: 4.0,
            speaker: "Nero Dancho",
            text: "Sou o Nero Dancho, de «Ódio Puro no Meu Peito» — fala com o Manager e olha para esta Pulseira VIP. O Santana, o Delyk e o DJ Samuka já estão lá em cima.",
            camPos: { x: 200.2, y: 1.62, z: -9.8 },
            lookPos: { x: 202.2, y: 1.50, z: -6.5 }
          },
          {
            style: "ref5_fg_depth",
            dur: 3.6,
            speaker: "Segurança do «Elocuente»",
            text: "Certo, está confirmado... Podem entrar e subir as escadas lá dentro até ao 2.º Piso VIP!",
            camPos: { x: 197.5, y: 2.2, z: -2.8 },
            lookPos: { x: 204.1, y: 2.6, z: -2.7 }
          }
        ]
      },
      cutscenePigFlash: {
        id: "m2_cs3_pig",
        shots: [
          {
            style: "ref1_low_sky",
            dur: 3.2,
            pigFlash: true,
            pigFlashMs: 420,
            speaker: "Nero Dancho (2.º Piso · «Elocuente»)",
            text: "Espera... No clarão daquela luz no canto do 2.º piso... aquele gajo tinha uma CABEÇA DE PORCO?! Agora já não está lá... Vamos tocar!",
            camPos: { x: 215.5, y: 6.2, z: -15.5 },
            lookPos: { x: 201.5, y: 6.1, z: -10.5 }
          }
        ]
      },
      cutsceneCctvReveal: {
        id: "m2_cs4_cctv_reveal",
        shots: [
          {
            style: "ref4_high_wide",
            dur: 3.6,
            speaker: "Nero Dancho (Sala de Vigilância)",
            text: "Que sala é esta?! Uma equipa inteira montou aqui um centro de vigilância com estes monitores a gravar a cidade... músicas, bares, a minha casa!",
            camPos: { x: 222.0, y: 81.88, z: -11.35 },
            lookPos: { x: 222.0, y: 81.50, z: -16.57 }
          },
          {
            style: "ref1_low_sky",
            dur: 3.8,
            pigFlash: true,
            pigFlashMs: 480,
            speaker: "Nero Dancho · Relâmpago!",
            text: "Nos ecrãs... aquele gajo de Cabeça de Porco esteve a vigiar-nos o tempo todo! Vou ver o conjunto de monitores de perto.",
            camPos: { x: 224.1, y: 81.75, z: -13.9 },
            lookPos: { x: 222.0, y: 81.52, z: -16.57 }
          }
        ]
      },
      cutsceneCctvDesk: {
        id: "m2_cs5_cctv_desk",
        shots: [
          {
            style: "ref5_fg_depth",
            dur: 4.2,
            speaker: "Nero Dancho (Conjunto de Monitores CCTV)",
            text: "Todos estes ecrãs a gravar os nossos passos... foi o Manager da Noite que montou isto tudo! Vou juntar o pessoal à porta de casa e apanhá-lo na Tasca do Cais!",
            camPos: { x: 222.0, y: 81.56, z: -14.32 },
            lookPos: { x: 222.0, y: 81.52, z: -16.57 }
          }
        ]
      }
    },
    {
      id: 3,
      code: "M3",
      startLetter: "H",
      managerLetter: "T",
      targetLetter: "F",
      title: "A Fuga do Porco · Rumo à Mata",
      reward: 750,
      startPos: { x: -371.5, y: 0.14, z: 48.0 },
      startNpcName: "Grupo «Ódio Puro» (Casa de Nero)",
      managerBarPos: { x: 191.0, y: 0.14, z: 110.2 },
      forestPos: { x: 298.0, y: 0.5, z: -160.0 },
      targetPos: { x: 298.0, y: 0.5, z: -160.0 },
      targetLabel: "Mata Nordeste · Fim da Perseguição",
      briefing: {
        resumo: "Missão Final: Junta-te com o Santana, o Delyk Desosa, o DJ Samuka e o YuriNR5 à porta de casa, vão todos de carro até ao bar do Manager (Tasca do Cais), apanhem-no em flagrante com a máscara de porco e persigam o carro dele até à Mata Nordeste!",
        passos: [
          "1. Reúne-te com o grupo à porta da tua casa na Rua do Alecrim (letra H no radar · Tecla E).",
          "2. Entra num carro com o grupo todo (Tecla F) e conduz até à Tasca do Cais (letra T no radar).",
          "3. Após o assalto do Manager (Cabeça de Porco), persegue o carro preto dele em tempo real até à Mata Nordeste (letra F)!"
        ],
        dica: "Não percas o carro preto de vista nas curvas do Anel Este rumo à Mata Nordeste!"
      },
      cutsceneStart: {
        id: "m3_cs1",
        shots: [
          {
            style: "ref3_face_two",
            dur: 3.8,
            speaker: "Santana & Delyk Desosa",
            text: "Nero! O Manager sumiu com a guita toda dos concertos do Music Box e do Elocuente! Vamos todos juntos até à Tasca do Cais ver se ele ainda lá está.",
            camOffset: { x: 2.3, y: 1.48, z: 2.1 },
            lookOffset: { x: 0, y: 1.5, z: 0 }
          },
          {
            style: "ref4_high_wide",
            dur: 3.8,
            speaker: "Nero Dancho",
            text: "Entrem todos no carro! Vamos diretos ao bar dele na Tasca do Cais (letra T no radar).",
            camPos: { x: -364.0, y: 3.4, z: 54.0 },
            lookPos: { x: -371.5, y: 1.2, z: 48.0 }
          }
        ]
      },
      cutsceneBarEmpty: {
        id: "m3_cs2_empty",
        shots: [
          {
            style: "ref4_high_wide",
            dur: 3.6,
            speaker: "Tasca do Cais (Interior)",
            text: "Não está cá ninguém dentro do bar! Nem clientes, nem empregados... Onde é que ele se meteu?!",
            camPos: { x: 196.2, y: 2.4, z: 110.2 },
            lookPos: { x: 208.5, y: 1.4, z: 110.2 }
          },
          {
            style: "ref1_low_sky",
            dur: 3.8,
            pigFlash: true,
            pigFlashMs: 520,
            speaker: "Nero Dancho · Relâmpago!",
            text: "OLHA ALI A CORRER! É o Manager com a CABEÇA DE PORCO e o saco do dinheiro! Está a entrar num carro preto — atrás dele, pessoal!",
            camPos: { x: 185.5, y: 2.2, z: 116.5 },
            lookPos: { x: 191.2, y: 1.4, z: 110.2 }
          }
        ]
      },
      cutsceneForestRun: {
        id: "m3_cs3_forest",
        forestRun: true,
        shots: [
          {
            style: "ref4_high_wide",
            dur: 4.0,
            speaker: "Mata Nordeste · Entrada do Trilho",
            text: "Ele abandonou o carro e fugiu mata adentro com o saco do dinheiro! Vai tudo atrás dele!",
            camPos: { x: 280.0, y: 4.2, z: -149.0 },
            lookPos: { x: 300.0, y: 2.0, z: -162.0 }
          },
          {
            style: "ref5_fg_depth",
            dur: 4.2,
            pigFlash: true,
            pigFlashMs: 460,
            speaker: "Grupo «Ódio Puro no Meu Peito»",
            text: "Nero, Santana, Delyk Desosa e DJ Samuka lançam-se a correr entre as árvores... [CORTE PARA O VIDEOCLIP]",
            camPos: { x: 292.5, y: 2.6, z: -156.5 },
            lookPos: { x: 312.0, y: 3.2, z: -171.0 }
          }
        ]
      }
    }
  ];

  // Locais no Radar — Mapa Road-First (Elocuente com 2.º Piso VIP)
  const RADAR_POIS = [
    { icon: "house",   name: "Casa de Nero (1.º Direito)",          x: -402.0, z: 56.0,   color: "#2ed573" },
    { icon: "parking", name: "Parque de Estacionamento Oeste",      x: -390.0, z: -27.8,  color: "#3b82f6" },
    { icon: "bar",     name: "Bar Music Box (R/C · Palco)",         x: -19.0,  z: -13.9,  color: "#ff7f50" },
    { icon: "bar",     name: "Pensão Amor (Bar)",                   x: -80.0,  z: 33.0,   color: "#ec4899" },
    { icon: "club",    name: "Discoteca Elocuente (2.º Piso VIP)",  x: 231.9,  z: -13.3,  color: "#c850ff" },
    { icon: "tasca",   name: "Tasca do Cais (Manager)",             x: 234.6,  z: 118.0,  color: "#f59e0b" },
    { icon: "parking", name: "Parque Sul (30×10 · 300 Carros)",     x: 83.4,   z: 111.2,  color: "#3b82f6" },
    { icon: "garage",  name: "Garagem do Videoclip (SQ / Rep.)",    x: 149.6,  z: -154.8, color: "#f2b705" }
  ];

  return {
    PROTAGONISTS,
    BAND_MEMBERS,
    ARTIST_INSTAGRAM,
    ARTIST_INSTAGRAMS,
    BEGGAR_SIDE_QUEST,
    GARAGE_SIDE_QUEST,
    MISSIONS,
    RADAR_POIS
  };
})();
