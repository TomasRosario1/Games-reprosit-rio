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
      title: "Estreia na Elecuente",
      reward: 250,
      startPos: { x: 78.0, y: 0.05, z: -1.35 },
      startNpcName: "Contacto da Noite",
      clubDoorPos: { x: 200.5, y: 0, z: -0.2 },
      targetPos: { x: 222.94, y: 0.65, z: -15.21 },
      targetLabel: "Palco DJ da Discoteca «Elecuente»",
      briefing: {
        resumo: "O Contacto da Noite conseguiu abrir a pista principal da Discoteca «Elecuente», mesmo no fundo Este da Pink Street. Fala com ele sob os guarda-chuvas, visita o clube e sobe ao palco para a atuação em 5 pistas.",
        passos: [
          "1. Segue a letra C no radar até ao Contacto da Noite na Pink Street (Tecla E).",
          "2. Continua pela Pink Street até à Discoteca «Elecuente» no extremo Este (letra E no radar).",
          "3. Sobe ao palco iluminado ao fundo, carrega em E e completa a atuação nas 5 pistas (D, F, G, J, K)."
        ],
        dica: "Quanto maior o teu combo no palco, mais pessoas entram pela porta física da Elecuente para dançar!"
      },
      cutsceneStart: {
        id: "cs3",
        shots: [
          {
            style: "ref5_fg_depth",
            dur: 3.8,
            speaker: "Contacto da Noite",
            text: "Ouviste falar do que se está a preparar? A Elecuente abriu a pista toda no fundo da Pink Street só para o vosso álbum experimental.",
            camOffset: { x: -2.2, y: 1.35, z: 2.1 },
            lookOffset: { x: 0, y: 1.5, z: 0 }
          },
          {
            style: "ref1_low_sky",
            dur: 3.6,
            speaker: "Nero Dancho",
            text: "Perfeito. Vou dar a volta à pista, testar o sistema de som e pôr a Pink Street inteira a mexer.",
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
            text: "Álbum apresentado no Music Box, pista da Elecuente cheia e videoclip fechado. A Pink Street e o Cais são nossos esta noite.",
            camPos: { x: 135.0, y: 1.8, z: -153.3 },
            lookPos: { x: 141.79, y: 1.2, z: -155.85 }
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
    { icon: "bar",     name: "Pensão Amor (3F)",                    x: -80.0,  z: 33.0,   color: "#ec4899" },
    { icon: "club",    name: "Discoteca Elecuente",                 x: 231.9,  z: -13.3,  color: "#c850ff" },
    { icon: "tasca",   name: "Tasca do Cais (R/C)",                 x: 234.6,  z: 118.0,  color: "#f59e0b" },
    { icon: "parking", name: "Parque Sul (30×10 · 300 Carros)",     x: 83.4,   z: 111.2,  color: "#3b82f6" },
    { icon: "garage",  name: "Garagem do Videoclip",                x: 149.6,  z: -154.8, color: "#f2b705" }
  ];

  return { PROTAGONISTS, MISSIONS, RADAR_POIS };
})();
