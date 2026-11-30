/* ============================================================================
   FRASES-FEITAS.PT — BANCO VIVO DE EXPRESSÕES PORTUGUESAS PARA NPCS (< 50m)
   Tenta recolher expressões reais de frases-feitas.pt com fallback completo PT-PT
   ============================================================================ */
window.FrasesFeitas = (() => {
  const FALLBACK_FRASES = [
    "Olha-me este, hoje vai partir a loiça toda aqui no Saldanha!",
    "Água mole em pedra dura tanto bate até que fura.",
    "Quem não tem cão caça com gato, é assim mesmo em Lisboa.",
    "Não te metas nisso, ainda ficas feito ao bife!",
    "Está a fazer ouvidos de mercador, vê se acorda para a vida.",
    "Fiquei com a pulga atrás da orelha com esta música lá fora.",
    "Meteste a pata na poça, pá — vê lá por onde andas!",
    "Vamos mas é deitar a mão à obra antes que a noite acabe.",
    "A cavalo dado não se olha o dente, aproveita a boleia!",
    "Mais vale um pássaro na mão do que dois a voar.",
    "De grão em grão enche a galinha o papo.",
    "Quem tudo quer tudo perde, já dizia o meu avô.",
    "Em casa de ferreiro, espeto de pau!",
    "Devagar se vai ao longe, não precisas de correr pela avenida.",
    "Não há fumo sem fogo, algo se passa na Elecuente hoje.",
    "Cada macaco no seu galho, deixa os músicos trabalharem.",
    "Cão que ladra não morde, é só garganta!",
    "Quando o gato sai, os ratos fazem a festa.",
    "Nem tudo o que reluz é ouro nesta avenida.",
    "Pela boca morre o peixe — fala baixo!",
    "Quem semeia ventos colhe tempestades.",
    "Entre marido e mulher não metas a colher.",
    "Gato escaldado de água fria tem medo.",
    "Filho de peixe sabe nadar, o som está no sangue!",
    "No melhor pano cai a nódoa, cuidado nesse trânsito.",
    "A pressa é inimiga da perfeição!",
    "Dar uma no cravo e outra na ferradura, sempre a improvisar.",
    "Ir com muita sede ao pote nunca dá bom resultado.",
    "Tirar o cavalinho da chuva que hoje a noite é nossa.",
    "Estar com a cabeça na lua em plena Avenida da República!",
    "Falar pelos cotovelos não enche a pista de dança.",
    "Pôr as barbas de molho antes que chegue a confusão.",
    "Custou os olhos da cara este café na esplanada.",
    "Ficar a ver navios junto ao Saldanha!",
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
      // Fallback silencioso para o banco PT-PT oficial quando há bloqueio CORS ou offline
    }
  }

  function randomAmbient() {
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function randomCombat() {
    return COMBAT_FRASES[Math.floor(Math.random() * COMBAT_FRASES.length)];
  }

  function randomTraffic() {
    return TRAFFIC_FRASES[Math.floor(Math.random() * TRAFFIC_FRASES.length)];
  }

  tryFetchLive();

  return {
    tryFetchLive,
    randomAmbient,
    randomCombat,
    randomTraffic,
    getAll: () => pool
  };
})();
