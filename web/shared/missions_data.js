/* ============================================================================
   PROTAGONISTA, 3 MISSÕES, 6 CUTSCENES & RADAR POIs — 100% PINK STREET, LISBOA
   ============================================================================ */
window.MissionsData = (() => {
  // Protagonista único — Nero Dancho («Ódio Puro no Meu Peito»)
  const PROTAGONISTS = [
    {
      id: "nero",
      name: "Nero Dancho",
      role: "Voz & Letras · «Ódio Puro no Meu Peito»",
      accent: "#C7332E",
      modelIndex: 1,
      desc: "Acorda no 1.º Direito junto à Pink Street com o bloco cheio de rimas. A Rua Nova do Carvalho e os bares do Cais do Sodré chamam pela estreia da banda."
    }
  ];

  // 3 Missões principais — todas na zona real da Pink Street / Cais do Sodré!
  const MISSIONS = [
    {
      id: 1,
      code: "M1",
      startLetter: "A",
      targetLetter: "M",
      title: "Noite no Music Box",
      reward: 150,
      startPos: { x: -17.0, y: 0, z: 24.0 },
      startNpcName: "Amigo da Esquina",
      targetPos: { x: 30.5, y: 0, z: 7.0 },
      targetLabel: "Gerente do Bar «Music Box»",
      briefing: {
        resumo: "Desce do 1.º Direito (pela escada em caracol ou pelo elevador central), fala com o teu contacto na esquina da Pink Street e segue pela Rua Nova do Carvalho até ao Bar «Music Box» para confirmar a noite do álbum com o Gerente.",
        passos: [
          "1. Segue a letra A no radar até à esquina do teu prédio na Pink Street e fala com o contacto (Tecla E).",
          "2. Segue pelo pavimento rosa sob os guarda-chuvas até ao Bar «Music Box» (letra M / signo de bar no radar).",
          "3. Entra no bar, aproxima-te do balcão e fala com o Gerente (Tecla E) para fechar o acordo."
        ],
        dica: "Podes treinar no piano vertical da tua sala (1.º Direito) antes de descer para a Pink Street."
      },
      cutsceneStart: {
        id: "cs1",
        shots: [
          {
            style: "ref1_low_sky",
            dur: 4.2,
            speaker: "Amigo da Esquina",
            text: "Finalmente desceste do 1.º Direito! A Pink Street está ao rubro esta noite e o pessoal pergunta todo pelo álbum.",
            camOffset: { x: 2.3, y: 0.72, z: 2.6 },
            lookOffset: { x: 0, y: 1.55, z: 0 }
          },
          {
            style: "ref3_face_two",
            dur: 4.4,
            speaker: "Nero Dancho",
            text: "Estive a acertar os últimos acordes no piano. Onde é que temos de aparecer primeiro aqui na rua?",
            camOffset: { x: -2.4, y: 1.48, z: 0.85 },
            lookOffset: { x: 0.1, y: 1.5, z: -0.2 }
          },
          {
            style: "ref2_ots_car",
            dur: 4.4,
            speaker: "Amigo da Esquina",
            text: "Entra pela Rua Nova do Carvalho e vai direto ao Music Box no cruzamento com o Alecrim. O Gerente está ao balcão à tua espera.",
            camOffset: { x: -1.8, y: 1.72, z: -2.4 },
            lookOffset: { x: 6.0, y: 1.4, z: -4.0 }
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
            camPos: { x: 24.5, y: 3.1, z: 12.5 },
            lookPos: { x: 31.0, y: 1.3, z: 6.5 }
          },
          {
            style: "ref3_face_two",
            dur: 4.4,
            speaker: "Nero Dancho",
            text: "Trazemos o som novo de «Ódio Puro no Meu Peito». Se correr bem aqui, subimos logo para a Elecuente.",
            camPos: { x: 28.4, y: 1.52, z: 8.8 },
            lookPos: { x: 31.2, y: 1.55, z: 6.8 }
          },
          {
            style: "ref5_fg_depth",
            dur: 4.0,
            speaker: "Gerente do Music Box",
            text: "Fechado! Toma €150 de adiantamento pela divulgação. Vai falar com o Promotor ali mesmo na Pink Street.",
            camPos: { x: 32.8, y: 1.38, z: 4.8 },
            lookPos: { x: 29.5, y: 1.45, z: 7.2 }
          }
        ]
      }
    },
    {
      id: 2,
      code: "M2",
      startLetter: "P",
      targetLetter: "E",
      title: "Estreia na Elecuente",
      reward: 250,
      startPos: { x: 10.0, y: 0, z: -10.0 },
      startNpcName: "Promotor da Noite",
      clubDoorPos: { x: -34.0, y: 0, z: -43.0 },
      targetPos: { x: -50.5, y: 0.65, z: -43.0 },
      targetLabel: "Palco DJ da Discoteca «Elecuente»",
      briefing: {
        resumo: "O Promotor conseguiu abrir a pista principal da Discoteca «Elecuente», mesmo a norte da Pink Street. Fala com ele, visita o clube e sobe ao palco para a atuação em 5 pistas.",
        passos: [
          "1. Segue a letra P no radar até ao Promotor na Pink Street (Tecla E).",
          "2. Segue para a Discoteca «Elecuente» (letra E / nota musical no radar) junto à Rua de São Paulo.",
          "3. Sobe ao palco iluminado, carrega em E e completa a atuação nas 5 pistas (D, F, G, J, K)."
        ],
        dica: "Quanto maior o teu combo no palco, mais pessoas entram pela porta física da Elecuente para dançar!"
      },
      cutsceneStart: {
        id: "cs3",
        shots: [
          {
            style: "ref5_fg_depth",
            dur: 4.2,
            speaker: "Promotor da Noite",
            text: "Ouviste falar do que se está a preparar? A Elecuente abriu a pista toda só para o vosso álbum experimental aqui na zona da Pink Street.",
            camOffset: { x: -2.2, y: 1.35, z: 2.1 },
            lookOffset: { x: 0, y: 1.5, z: 0 }
          },
          {
            style: "ref1_low_sky",
            dur: 4.5,
            speaker: "Nero Dancho",
            text: "Perfeito. Vou dar a volta à pista, testar o sistema de som e pôr a Pink Street inteira a mexer.",
            camOffset: { x: 2.1, y: 0.78, z: -2.2 },
            lookOffset: { x: 0, y: 1.6, z: 0 }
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
            text: "Entrada néon púrpura da Elecuente — o porteiro já tem o vosso nome na lista.",
            camPos: { x: -28.0, y: 4.2, z: -36.0 },
            lookPos: { x: -38.0, y: 2.0, z: -43.0 }
          },
          {
            style: "ref4_high_wide",
            dur: 4.2,
            speaker: "Reconhecimento · Pista Principal",
            text: "Pista em xadrez com holofotes reativos ao grave. O público entra e sai consoante a energia do teu concerto.",
            camPos: { x: -39.0, y: 3.8, z: -34.0 },
            lookPos: { x: -48.0, y: 1.3, z: -43.0 }
          },
          {
            style: "ref5_fg_depth",
            dur: 4.0,
            speaker: "Reconhecimento · Palco DJ",
            text: "Sobe ao palco ao fundo e carrega em E junto à mesa de mistura para começar o espetáculo em 5 pistas.",
            camPos: { x: -45.5, y: 1.9, z: -48.5 },
            lookPos: { x: -51.0, y: 1.4, z: -43.0 }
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
      startPos: { x: 43.0, y: 0, z: 76.0 },
      startNpcName: "Realizador do Videoclip",
      targetPos: { x: 56.0, y: 0, z: 64.0 },
      targetLabel: "Garagem do Videoclip (Holofotes)",
      briefing: {
        resumo: "Falta a peça final da noite: gravar o videoclip oficial na Garagem de estúdio junto à Av. 24 de Julho. Fala com o Realizador, arranja um carro na zona da Pink Street e estaciona-o debaixo dos holofotes brancos lá dentro.",
        passos: [
          "1. Segue a letra R no radar para falar com o Realizador em frente à Garagem junto ao Cais do Sodré (Tecla E).",
          "2. Entra num carro na Av. 24 de Julho ou ruas da Pink Street (Tecla F — Monza clássico, Táxi de Lisboa ou Coupe).",
          "3. Conduz até à Garagem (letra G / chave inglesa no radar) — o portão abre sozinho — e estaciona sob os holofotes."
        ],
        dica: "Usa Espaço para travão de mão e derrapagem ao entrar para a Garagem!"
      },
      cutsceneStart: {
        id: "cs5",
        shots: [
          {
            style: "ref3_face_two",
            dur: 4.4,
            speaker: "Realizador do Videoclip",
            text: "Os holofotes estão prontos, a câmara está montada... mas o carro que alugámos avariou ali na Praça do Duque da Terceira!",
            camOffset: { x: -2.2, y: 1.48, z: 1.4 },
            lookOffset: { x: 0, y: 1.5, z: 0 }
          },
          {
            style: "ref4_high_wide",
            dur: 4.4,
            speaker: "Realizador do Videoclip",
            text: "Traz um carro da Av. 24 de Julho aqui para dentro — o portão metálico abre automaticamente assim que encostares. Estaciona na marca luminosa!",
            camPos: { x: 50.0, y: 4.4, z: 83.0 },
            lookPos: { x: 56.0, y: 1.8, z: 66.0 }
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
            camPos: { x: 52.0, y: 1.45, z: 68.5 },
            lookPos: { x: 56.0, y: 1.1, z: 64.0 }
          },
          {
            style: "ref5_fg_depth",
            dur: 4.4,
            speaker: "Nero Dancho",
            text: "Álbum apresentado no Music Box, pista da Elecuente cheia e videoclip fechado. A Pink Street é nossa esta noite.",
            camPos: { x: 60.2, y: 1.75, z: 59.5 },
            lookPos: { x: 55.5, y: 1.2, z: 64.0 }
          }
        ]
      }
    }
  ];

  // Locais no Radar — 100% Pink Street / Cais do Sodré, Lisboa
  const RADAR_POIS = [
    { icon: "house",  name: "Casa (1.º Direito · Pink Street)", x: -28, z: 28,  color: "#2ed573" },
    { icon: "bar",    name: "Bar Music Box",                    x: 30,  z: 7,   color: "#ff7f50" },
    { icon: "bar",    name: "Pensão Amor",                      x: -10, z: -19, color: "#ec4899" },
    { icon: "bar",    name: "Velha Senhora",                    x: -15, z: -7,  color: "#f472b6" },
    { icon: "bar",    name: "Bar do Cais",                      x: -18, z: 1,   color: "#f2b705" },
    { icon: "tasca",  name: "Tasca do Cais",                    x: -64, z: 65,  color: "#f59e0b" },
    { icon: "parking",name: "Parque de Estacionamento Cais",    x: -38, z: 67,  color: "#3b82f6" },
    { icon: "club",   name: "Discoteca Elecuente",              x: -46, z: -43, color: "#c850ff" },
    { icon: "garage", name: "Garagem Videoclip",                x: 56,  z: 64,  color: "#f2b705" }
  ];

  return { PROTAGONISTS, MISSIONS, RADAR_POIS };
})();
