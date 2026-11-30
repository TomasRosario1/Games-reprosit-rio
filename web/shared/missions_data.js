/* ============================================================================
   PROTAGONISTAS, 3 MISSÕES, 6 CUTSCENES (5 ÂNGULOS urbano DE REFERÊNCIA) & BRIEFING
   ============================================================================ */
window.MissionsData = (() => {
  // 4 Protagonistas — 4 Artistas (DJ Samuka com cor-de-rosa!)
  const PROTAGONISTS = [
    {
      id: "nero",
      name: "Nero Dancho",
      role: "Voz & Letras · «Ódio Puro no Meu Peito»",
      accent: "#C7332E",
      modelIndex: 1,
      desc: "Acorda no 1.º Direito do Saldanha com o bloco cheio de rimas. A Avenida da República chama pela estreia da banda."
    },
    {
      id: "delyk",
      name: "Delyk Desosa",
      role: "Produção & Melodia · Piano e Beats",
      accent: "#2980AD",
      modelIndex: 4,
      desc: "Passa horas no piano vertical da sala a afinar os acordes do álbum antes de descer até ao Music Box e à Elecuente."
    },
    {
      id: "santana",
      name: "Santana",
      role: "Direção de Rua & Logística",
      accent: "#338F52",
      modelIndex: 6,
      desc: "Conhece cada esquina do Saldanha, os gerentes dos bares e sabe exactamente qual o carro perfeito para o videoclip."
    },
    {
      id: "samuka",
      name: "DJ Samuka",
      role: "DJ & Mistura Ao Vivo · Cor de Rosa",
      accent: "#EC4899",
      modelIndex: 5,
      desc: "Comanda os pratos e as luzes da Discoteca Elecuente. O palco é dele e Lisboa inteira vai sentir os graves esta noite."
    }
  ];

  // Missões (idênticas para os 4 artistas)
  // Cada cutscene referencia explicitamente os 5 enquadramentos urbano enviados pelo utilizador:
  //   ref1_low_sky      -> Plano contrapicado céu/silhuetas (urbano & Sweet)
  //   ref2_ots_car      -> Plano ombro / esplanada / interior carro (planos cinematográficos clássicos)
  //   ref3_face_two     -> Plano médio frente-a-frente intenso (Tenpenny & urbano)
  //   ref4_high_wide    -> Plano aberto alto de interior/local (plano aberto elevado)
  //   ref5_fg_depth     -> Plano com objeto em primeiro plano a dar profundidade (SA: Key to Her Heart)
  const MISSIONS = [
    {
      id: 1,
      code: "M1",
      startLetter: "A",
      targetLetter: "M",
      title: "Noite no Music Box",
      reward: 150,
      startPos: { x: -17.0, y: 0, z: -4.0 },
      startNpcName: "Amigo da Esquina",
      targetPos: { x: 30.5, y: 0, z: -17.0 },
      targetLabel: "Gerente do Bar «Music Box»",
      briefing: {
        resumo: "Desce do 1.º Direito (pela escada em caracol ou pelo elevador central), fala com o teu contacto na esquina do prédio e atravessa a Avenida da República até ao Bar «Music Box» para confirmar a noite do álbum com o Gerente.",
        passos: [
          "1. Segue a letra A no radar até à esquina do Prédio Saldanha e fala com o contacto (Tecla E).",
          "2. Atravessa a Avenida da República em direção ao Bar «Music Box» (letra M / signo de bar no radar).",
          "3. Entra no bar, aproxima-te do balcão e fala com o Gerente (Tecla E) para fechar o acordo."
        ],
        dica: "Podes treinar no piano vertical da tua sala (1.º Direito) antes de sair de casa."
      },
      cutsceneStart: {
        id: "cs1",
        shots: [
          {
            style: "ref1_low_sky",
            dur: 4.2,
            speaker: "Amigo da Esquina",
            text: "Finalmente desceste do 1.º Direito! A noite no Saldanha está ao rubro e o pessoal pergunta pelo álbum.",
            camOffset: { x: 2.3, y: 0.72, z: 2.6 },
            lookOffset: { x: 0, y: 1.55, z: 0 }
          },
          {
            style: "ref3_face_two",
            dur: 4.4,
            speaker: "Protagonista",
            text: "Estive a acertar os últimos acordes no piano. Onde é que temos de aparecer primeiro?",
            camOffset: { x: -2.4, y: 1.48, z: 0.85 },
            lookOffset: { x: 0.1, y: 1.5, z: -0.2 }
          },
          {
            style: "ref2_ots_car",
            dur: 4.4,
            speaker: "Amigo da Esquina",
            text: "Atravessa a Avenida da República e vai direto ao Music Box. O Gerente está ao balcão à tua espera — não o deixes pendurado.",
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
            text: "Entra, entra! A esplanada está cheia e o som lá fora já está a chamar malta da avenida inteira.",
            camPos: { x: 24.5, y: 3.1, z: -11.5 },
            lookPos: { x: 31.0, y: 1.3, z: -17.5 }
          },
          {
            style: "ref3_face_two",
            dur: 4.4,
            speaker: "Protagonista",
            text: "Trazemos o som novo de «Ódio Puro no Meu Peito». Se correr bem aqui, passamos logo para a Elecuente.",
            camPos: { x: 28.4, y: 1.52, z: -15.2 },
            lookPos: { x: 31.2, y: 1.55, z: -17.2 }
          },
          {
            style: "ref5_fg_depth",
            dur: 4.0,
            speaker: "Gerente do Music Box",
            text: "Fechado! Toma €150 de adiantamento pela divulgação. Vai falar com o Promotor na esplanada cá fora mais a norte.",
            camPos: { x: 32.8, y: 1.38, z: -19.2 },
            lookPos: { x: 29.5, y: 1.45, z: -16.8 }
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
      startPos: { x: 17.5, y: 0, z: -36.0 },
      startNpcName: "Promotor da Noite",
      clubDoorPos: { x: -20.5, y: 0, z: -63.0 },
      targetPos: { x: -35.5, y: 0.6, z: -63.0 },
      targetLabel: "Palco DJ da Discoteca «Elecuente»",
      briefing: {
        resumo: "O Promotor conseguiu abrir a pista principal da Discoteca «Elecuente». Fala com ele, visita o clube (câmara de reconhecimento automática) e sobe ao palco para a atuação em 5 pistas.",
        passos: [
          "1. Segue a letra P no radar até ao Promotor no passeio Este da Avenida (Tecla E).",
          "2. Segue para a Discoteca «Elecuente» (letra E / signo musical no radar) para conheceres a pista e o palco.",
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
            text: "Ouviste falar do que se está a preparar? A Elecuente abriu as portas só para o vosso álbum experimental.",
            camOffset: { x: -2.2, y: 1.35, z: 2.1 },
            lookOffset: { x: 0, y: 1.5, z: 0 }
          },
          {
            style: "ref1_low_sky",
            dur: 4.5,
            speaker: "Protagonista",
            text: "Perfeito. Vou dar a volta à pista, testar o sistema de som e pôr Lisboa inteira a mexer.",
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
            camPos: { x: -15.0, y: 4.2, z: -56.0 },
            lookPos: { x: -24.0, y: 2.0, z: -63.0 }
          },
          {
            style: "ref4_high_wide",
            dur: 4.2,
            speaker: "Reconhecimento · Pista Principal",
            text: "Pista em xadrez com holofotes reativos ao grave. O público entra e sai consoante a energia do teu concerto.",
            camPos: { x: -25.0, y: 3.8, z: -54.0 },
            lookPos: { x: -34.0, y: 1.3, z: -63.0 }
          },
          {
            style: "ref5_fg_depth",
            dur: 4.0,
            speaker: "Reconhecimento · Palco DJ",
            text: "Sobe ao palco ao fundo e carrega em E junto à mesa de mistura para começar o espetáculo em 5 pistas.",
            camPos: { x: -31.5, y: 1.9, z: -68.5 },
            lookPos: { x: -37.0, y: 1.4, z: -63.0 }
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
      startPos: { x: 17.5, y: 0, z: -94.0 },
      startNpcName: "Realizador do Videoclip",
      targetPos: { x: 32.0, y: 0, z: -102.0 },
      targetLabel: "Garagem do Videoclip (Holofotes)",
      briefing: {
        resumo: "Falta a peça final da noite: gravar o videoclip oficial na Garagem de estúdio. Fala com o Realizador, arranja um carro na Avenida da República e estaciona-o debaixo dos holofotes brancos lá dentro.",
        passos: [
          "1. Segue a letra R no radar para falar com o Realizador em frente à Garagem (Tecla E).",
          "2. Vai até à Avenida da República e entra num carro (Tecla F — Monza clássico, Táxi de Lisboa ou Coupe).",
          "3. Conduz até à Garagem (letra G / signo de garagem no radar) e estaciona sob os holofotes."
        ],
        dica: "Usa Espaço para travão de mão e derrapagem ao virar para a entrada da garagem!"
      },
      cutsceneStart: {
        id: "cs5",
        shots: [
          {
            style: "ref3_face_two",
            dur: 4.4,
            speaker: "Realizador do Videoclip",
            text: "Os holofotes estão prontos, a câmara está montada... mas o carro que alugámos avariou na rotunda do Saldanha!",
            camOffset: { x: -2.2, y: 1.48, z: 1.4 },
            lookOffset: { x: 0, y: 1.5, z: 0 }
          },
          {
            style: "ref4_high_wide",
            dur: 4.4,
            speaker: "Realizador do Videoclip",
            text: "Traz um carro da Avenida aqui para dentro — o portão metálico abre automaticamente assim que encostares. Estaciona na marca luminosa!",
            camPos: { x: 14.5, y: 4.4, z: -96.5 },
            lookPos: { x: 29.0, y: 1.8, z: -102.0 }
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
            text: "Corta! Lindo! Esse carro debaixo dos holofotes brancos na garagem escura parece saído de um filme de 2004!",
            camPos: { x: 27.2, y: 1.45, z: -98.2 },
            lookPos: { x: 32.0, y: 1.1, z: -102.0 }
          },
          {
            style: "ref5_fg_depth",
            dur: 4.4,
            speaker: "Protagonista",
            text: "Álbum apresentado, pista da Elecuente cheia e videoclip fechado no Saldanha. Lisboa é nossa esta noite.",
            camPos: { x: 36.2, y: 1.75, z: -106.5 },
            lookPos: { x: 31.5, y: 1.2, z: -102.0 }
          }
        ]
      }
    }
  ];

  // Locais no Radar — SIGNOS vetoriais estilo estilo clássico urbano (Casa, Bares, Discoteca, Garagem, Parque Testes)
  // As Missões usam LETRAS (A, P, R / M, E, G) em vez de ponto azul!
  const RADAR_POIS = [
    { icon: "house",  name: "Casa (1.º Direito)",   x: -28, z: 0,    color: "#2ed573" },
    { icon: "bar",    name: "Bar Music Box",        x: 30,  z: -17,  color: "#ff7f50" },
    { icon: "bar",    name: "Café Saldanha",        x: 30,  z: 12,   color: "#f2b705" },
    { icon: "bar",    name: "Taberna da República", x: -31, z: -34,  color: "#38bdf8" },
    { icon: "bar",    name: "Bar do Arco",          x: 30,  z: -62,  color: "#2ed573" },
    { icon: "club",   name: "Discoteca Elecuente",  x: -32, z: -63,  color: "#c850ff" },
    { icon: "garage", name: "Garagem Videoclip",    x: 32,  z: -102, color: "#f2b705" },
    { icon: "test",   name: "Parque de Testes",     x: 100, z: 72,   color: "#86efac" }
  ];

  return { PROTAGONISTS, MISSIONS, RADAR_POIS };
})();
