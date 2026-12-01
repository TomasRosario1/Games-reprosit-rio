/* ============================================================================
   FRASES-FEITAS.PT + DIALOGOS POR GRUPO URBANO DE NPCS (PT-PT)
   - 6 grupos urbanos com falas e reações características:
     beto, alternativo, chunga, emo, normal, indie
   - Fallback completo PT-PT + integração opcional com frases-feitas.pt
   ============================================================================ */
window.FrasesFeitas = (() => {
  const GROUP_FRASES = {
    beto: [
      "Pá, isto na Pink Street hoje está mesmo super cheio, que confusão.",
      "Epá, atenção ao meu casaco! Isto custou os olhos da cara.",
      "Vamos mas é beber um gin ali à Pensão Amor antes que feche.",
      "A sério que vai haver concerto na Elecuente? Tenho de avisar o pessoal de Cascais.",
      "Desculpa lá, mas com licença — o meu táxi está à espera no Cais.",
      "Isto hoje está com uma vibe giríssima, só falta um bom som ao vivo."
    ],
    alternativo: [
      "Esse som experimental está brutal, finalmente algo fora da caixa em Lisboa.",
      "Curto bué o ambiente aqui debaixo dos guarda-chuvas à noite.",
      "A Elecuente quando mete grave forte sente-se até na calçada.",
      "Quem não arrisca não petisca — adoro projetos independentes assim.",
      "Se o álbum sair em vinil, guarda logo uma cópia para mim.",
      "A luz dos néons no pavimento rosa dá mesmo um filme de culto."
    ],
    chunga: [
      "Então mano, tudo fino? Hoje a noite na Pink Street vai partir tudo!",
      "Eh pá, vê lá por onde andas, não metas a pata na poça!",
      "Cão que ladra não morde, aqui é só respeito na rua.",
      "Mete esse som a bater bem alto no Music Box, pá!",
      "Tira o cavalinho da chuva se achas que a noite acaba cedo.",
      "Grande estilo, tropa! Vai lá mostrar quem manda na pista."
    ],
    emo: [
      "A noite em Lisboa tem sempre um peso estranho... mas gosto deste silêncio entre os bares.",
      "«Ódio Puro no Meu Peito»... esse nome bate mesmo forte.",
      "Às vezes ficar só a olhar para as luzes do Tejo diz mais do que mil palavras.",
      "Nem tudo o que reluz é ouro nesta rua cheia de néons.",
      "Fico melhor no canto escuro da pista a ouvir o baixo reverberar.",
      "A música ao vivo é a única coisa que ainda faz sentido esta noite."
    ],
    normal: [
      "Olha-me este, hoje vai partir a loiça toda aqui na Pink Street!",
      "Devagar se vai ao longe, não precisas de correr pela calçada.",
      "Não há fumo sem fogo, algo grande se passa na Elecuente hoje.",
      "Custou os olhos da cara este café na esplanada do Cais.",
      "Vamos mas é deitar a mão à obra antes que a noite acabe.",
      "Quem não tem cão caça com gato, é assim mesmo em Lisboa."
    ],
    indie: [
      "Ouvi uns acordes de piano a sair daquele 1.º Direito — eram vocês?",
      "Este beat tem uma textura lo-fi incrível, parece gravado em fita.",
      "A Pink Street às duas da manhã tem a melhor acústica de rua de Lisboa.",
      "Vocês vão gravar o videoclip na garagem? Isso vai ficar cinematográfico!",
      "Curto quando a banda mistura piano clássico com energia crua de clube.",
      "Filho de peixe sabe nadar — sente-se logo quando o som é genuíno."
    ]
  };

  const GROUP_COMBAT = {
    beto: [
      "Eh pá, mas estás maluco?! Vou já chamar a polícia!",
      "A sério?! Rasgaste-me a camisa, isto não se faz!",
      "Que falta de nível! Afasta-te de mim!"
    ],
    alternativo: [
      "Calma aí, mano! Zero violência, isto aqui é pela música.",
      "Eh, tem lá calma — respira fundo!",
      "Não precisas de partir para a porrada, pá."
    ],
    chunga: [
      "Estás a comprar guerra ou quê?! Chega cá então!",
      "Eh pá! Meteste a pata na poça — vê lá se não ficas feito ao bife!",
      "Cão que ladra não morde, queres experimentar?!"
    ],
    emo: [
      "Deixa-me em paz... já chega por hoje.",
      "A sério? Nem na rua se pode estar sossegado...",
      "Esquece lá isso, vou mas é embora daqui."
    ],
    normal: [
      "Eh pá! Meteste a pata na poça!",
      "Foge que isto vai aquecer!",
      "Olha que chamo já os seguranças da rua!"
    ],
    indie: [
      "Ei! Cuidado com os meus auscultadores, pá!",
      "Que cena mais agressiva, corta-me logo a vibe toda.",
      "Calma, meu! Guarda essa energia para o palco!"
    ]
  };

  const FALLBACK_FRASES = [
    ...GROUP_FRASES.normal,
    "Água mole em pedra dura tanto bate até que fura.",
    "Fiquei com a pulga atrás da orelha com esta música lá fora.",
    "Cada macaco no seu galho, deixa os músicos trabalharem.",
    "Ficar a ver navios aqui no Cais do Sodré!",
    "Passar pelas brasas? Só depois do concerto!"
  ];

  const COMBAT_FRASES = [
    "Eh pá! Meteste a pata na poça!",
    "Estás a comprar guerra ou quê?!",
    "Cão que ladra não morde, pára lá com isso!",
    "Foge que isto vai aquecer!",
    "Olha que ficas feito ao bife!"
  ];

  const TRAFFIC_FRASES = [
    "Olha a passadeira, estás com a cabeça na lua?!",
    "A pressa é inimiga da perfeição, pá!",
    "Tira o cavalinho da chuva que eu não saio daqui!"
  ];

  let pool = [...FALLBACK_FRASES];
  let liveLoaded = false;

  async function tryFetchLive() {
    if (liveLoaded) return;
    liveLoaded = true;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch("https://frases-feitas.pt/", { mode: "cors", signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) return;
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const candidates = [];
      doc.querySelectorAll("a, h2, h3, li, p").forEach(el => {
        const t = (el.textContent || "").replace(/\s+/g, " ").trim();
        if (t.length >= 16 && t.length <= 85 && /[a-zà-ú]/i.test(t) && !/cookie|política|pesquisa|menu|©|http/i.test(t)) {
          candidates.push(t);
        }
      });
      if (candidates.length >= 5) {
        const unique = Array.from(new Set(candidates)).slice(0, 40);
        pool = [...unique, ...FALLBACK_FRASES];
      }
    } catch (_) {
      // Fallback silencioso PT-PT
    }
  }

  function randomFrom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function randomAmbient() {
    return randomFrom(pool);
  }

  function randomCombat() {
    return randomFrom(COMBAT_FRASES);
  }

  function randomTraffic() {
    return randomFrom(TRAFFIC_FRASES);
  }

  function normalizeGroup(raw) {
    const k = String(raw || "").toLowerCase().trim();
    if (k === "urbano" || k === "chunga") return "chunga";
    if (k === "casual" || k === "normal") return "normal";
    if (GROUP_FRASES[k]) return k;
    return "normal";
  }

  function randomByGroup(groupId, mode = "ambient") {
    const gid = normalizeGroup(groupId);
    if (mode === "combat") {
      const list = GROUP_COMBAT[gid] || COMBAT_FRASES;
      return randomFrom(list);
    }
    if (mode === "traffic") return randomTraffic();
    const list = GROUP_FRASES[gid];
    if (list && list.length) return randomFrom(list);
    return randomAmbient();
  }

  tryFetchLive();

  return {
    GROUP_FRASES,
    GROUP_COMBAT,
    tryFetchLive,
    randomAmbient,
    randomCombat,
    randomTraffic,
    randomByGroup,
    getAll: () => pool
  };
})();
