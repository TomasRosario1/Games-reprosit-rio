/* ============================================================================
   ÁLBUM EXPERIMENTAL — AUTOCOLANTE QUADRADO PRETO EM PAREDE DE BETÃO CINZENTA
   • Autocolante quadrado preto (264×264) com "Ódio Puro no Meu Peito" sobre
     parede de betão cinzenta realista.
   • Imita o descascar natural demasiado depressa por causa da cola:
     5 puxões rápidos com fissura fibrosa instantânea, resíduos irregulares de
     cola e pasta de papel branca agarrada aos sítios onde rasgou, bordas
     desfiadas no autocolante restante e separação brusca em pedaços.
   • Pilha contínua de 4 autocolantes quadrados pretos (1.º direito -> esquerda
     -> direita -> esquerda -> volta ao 1.º direito) acima de 3s (4.20s/ciclo).
   ============================================================================ */
window.StickerLoader = (() => {
  const CW = 640;
  const CH = 480;
  const DPR = 2;

  // Autocolante verdadeiramente QUADRADO centrado na parede de betão cinzenta
  const SW = 264;
  const SH = 264;
  const HW = SW * 0.5;
  const HH = SH * 0.5;
  const OFF_W = 300;
  const OFF_H = 300;
  const CX = CW * 0.5;
  const CY = CH * 0.5 - 38;
  const CYCLE_SEC = 4.20;
  const INFO_ROTATE_MS = 5000;

  const INFO_SLIDES = [
    {
      title: "TECLAS DO PIANO · 5 PISTAS",
      desc: "Prime F, G, H, J ou K no momento exato em que a nota cruza a linha debaixo.",
      keys: [
        { k: "F", bg: "#EF4444" },
        { k: "G", bg: "#F59E0B" },
        { k: "H", bg: "#22C55E" },
        { k: "J", bg: "#0EA5E9" },
        { k: "K", bg: "#C04CFD" }
      ]
    },
    {
      title: "CAIS DO SODRÉ · PINK STREET",
      desc: "Explora a Rua Nova do Carvalho e entra nos bares Music Box, Pensão Amor, Elecuente e Tasca do Cais."
    },
    {
      title: "PROGRESSO DO ÁLBUM (10 FAIXAS)",
      desc: "Completa cada atuação até ao fim para desbloqueares a música seguinte do álbum experimental."
    },
    {
      title: "PALCO DJ · DISCOTECA ELECUENTE",
      desc: "Mantém combos altos para encher a pista de dança; se falhares demasiadas notas o público afasta-se."
    },
    {
      title: "PASSADIÇO DO TEJO & CARROS",
      desc: "Passeia junto ao rio pelas 5 roulottes de comida e bebida ou conduz pelas avenidas do Cais do Sodré."
    },
    {
      title: "CASA DE NERO · 1.º DIREITO",
      desc: "Usa o elevador até à sala para ensaiar no piano vertical antes de atuarem ao vivo na cidade."
    }
  ];

  // Pilha cíclica de 4 autocolantes quadrados pretos (1.º direito -> esq -> dir -> esq -> 1.º)
  const STICKER_STACK = [
    {
      angleDeg: 0,
      ox: 0,
      oy: 0,
      fx: 1,
      fy: 1,
      seed: 101,
      bgTop: "#13151a",
      bgBot: "#08090c",
      edgeStroke: "rgba(255, 255, 255, 0.16)"
    },
    {
      angleDeg: -5.5,
      ox: -18,
      oy: 8,
      fx: -1,
      fy: 1,
      seed: 209,
      bgTop: "#1a1c22",
      bgBot: "#0b0c10",
      edgeStroke: "rgba(255, 255, 255, 0.19)"
    },
    {
      angleDeg: 6.2,
      ox: 19,
      oy: -7,
      fx: 1,
      fy: -1,
      seed: 317,
      bgTop: "#0e1014",
      bgBot: "#060709",
      edgeStroke: "rgba(255, 255, 255, 0.15)"
    },
    {
      angleDeg: -3.8,
      ox: -13,
      oy: -9,
      fx: -1,
      fy: -1,
      seed: 431,
      bgTop: "#17191f",
      bgBot: "#0a0b0e",
      edgeStroke: "rgba(255, 255, 255, 0.18)"
    }
  ];

  // 5 cortes orgânicos com folga >= 26px + núcleo final (puxões rápidos por causa da cola)
  const BASE_CUTS = [
    { a: [46, -HH],  b: [HW, -24],  eject: [0.80, -0.60], spin:  0.52, t0: 0.22, tCrack: 0.40, tEnd: 0.84 },
    { a: [-16, -HH], b: [HW, 34],   eject: [0.90, -0.14], spin:  0.38, t0: 0.82, tCrack: 1.00, tEnd: 1.44 },
    { a: [HW, 60],   b: [32, HH],   eject: [0.72,  0.69], spin: -0.48, t0: 1.42, tCrack: 1.60, tEnd: 2.04 },
    { a: [-HW, -2],  b: [-44, -HH], eject: [-0.76, -0.65], spin: -0.50, t0: 2.02, tCrack: 2.20, tEnd: 2.64 },
    { a: [-HW, 26],  b: [-22, HH],  eject: [-0.80,  0.60], spin:  0.46, t0: 2.62, tCrack: 2.82, tEnd: 3.24 }
  ];
  const FINAL_CORE_TIMING = { eject: [-0.22, 0.95], spin: -0.40, t0: 3.22, tCrack: 3.46, tEnd: 4.06 };

  const LOGO_LINES = [
    { text: "Ódio",  size: 50, dy: -80 },
    { text: "Puro",  size: 50, dy: -34 },
    { text: "no",    size: 38, dy: 4 },
    { text: "Meu",   size: 50, dy: 44 },
    { text: "Peito", size: 52, dy: 90 }
  ];

  function noLiga(str) {
    return Array.from(str).join("\u200C");
  }

  function fontSpec(size) {
    return `400 ${size}px "AlbumWordmark", "Impact", "Arial Black", sans-serif`;
  }

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  function easeOutCubic(u) {
    const t = clamp(u, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  }

  function easeOutQuart(u) {
    const t = clamp(u, 0, 1);
    return 1 - Math.pow(1 - t, 4);
  }

  function makePrng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function polySignedArea(poly) {
    let area = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    return area * 0.5;
  }

  function polyCentroid(poly) {
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < poly.length; i++) {
      sx += poly[i][0];
      sy += poly[i][1];
    }
    const n = Math.max(1, poly.length);
    return [sx / n, sy / n];
  }

  // Gera rasgão orgânico em 2 oitavas (desvio natural + micro-fibras de papel rasgado depressa)
  function splitPolygonByJaggedCut(poly, pA, pB, seed) {
    const dx = pB[0] - pA[0];
    const dy = pB[1] - pA[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    const sideVal = (pt) => {
      const s = (pt[0] - pA[0]) * nx + (pt[1] - pA[1]) * ny;
      return Math.abs(s) < 1e-4 ? (s >= 0 ? 1e-4 : -1e-4) : s;
    };

    const hits = [];
    const nV = poly.length;
    for (let i = 0; i < nV; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % nV];
      const sa = sideVal(a);
      const sb = sideVal(b);
      if ((sa > 0 && sb < 0) || (sa < 0 && sb > 0)) {
        const t = sa / (sa - sb);
        hits.push({
          edgeIdx: i,
          pt: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
        });
      }
    }

    if (hits.length < 2) {
      return {
        piecePoly: poly,
        remainPoly: [],
        tearEdge: [pA, pB]
      };
    }

    const h0 = hits[0];
    const h1 = hits[1];
    const rnd = makePrng(seed);
    const numSegs = 34;
    const phase1 = rnd() * Math.PI * 2;
    const phase2 = rnd() * Math.PI * 2;
    const ampMacro = 3.2 + rnd() * 2.2; // máx ~5.4px
    const seamPts = [h0.pt];

    for (let k = 1; k < numSegs; k++) {
      const u = k / numSegs;
      const env = Math.sin(Math.PI * u);
      const macro = Math.sin(u * Math.PI * 2.1 + phase1) * ampMacro * env
        + Math.sin(u * Math.PI * 4.7 + phase2) * 1.4 * env;
      const micro = (rnd() - 0.5) * 6.4 * (0.28 + 0.72 * env); // máx ±3.2px (soma total <= 8.6px < 26px/2)
      const off = macro + micro;
      const bx = h0.pt[0] + (h1.pt[0] - h0.pt[0]) * u + nx * off;
      const by = h0.pt[1] + (h1.pt[1] - h0.pt[1]) * u + ny * off;
      seamPts.push([bx, by]);
    }
    seamPts.push(h1.pt);

    const polyA = [];
    for (let k = 0; k < seamPts.length; k++) polyA.push(seamPts[k]);
    let idx = (h1.edgeIdx + 1) % nV;
    while (idx !== (h0.edgeIdx + 1) % nV) {
      polyA.push(poly[idx]);
      idx = (idx + 1) % nV;
    }

    const polyB = [];
    idx = (h0.edgeIdx + 1) % nV;
    while (idx !== (h1.edgeIdx + 1) % nV) {
      polyB.push(poly[idx]);
      idx = (idx + 1) % nV;
    }
    for (let k = seamPts.length - 1; k >= 0; k--) polyB.push(seamPts[k]);

    const areaA = Math.abs(polySignedArea(polyA));
    const areaB = Math.abs(polySignedArea(polyB));
    const pieceIsA = areaA <= areaB;
    return {
      piecePoly: pieceIsA ? polyA : polyB,
      remainPoly: pieceIsA ? polyB : polyA,
      tearEdge: seamPts
    };
  }

  // Pré-calcula restos de cola translúcida e pedacinhos de pasta de papel branca rasgados depressa
  function buildResidueForPiece(piecePoly, tearEdge, seed) {
    const rnd = makePrng(seed + 7919);
    const cent = polyCentroid(piecePoly);
    const gluePatches = [];
    const paperScraps = [];
    const wisps = [];

    for (let i = 0; i < 4; i++) {
      const anchor = (tearEdge && tearEdge.length > 2)
        ? tearEdge[Math.floor((0.15 + 0.7 * rnd()) * tearEdge.length)]
        : cent;
      const mix = 0.20 + rnd() * 0.55;
      const gx = anchor[0] * (1 - mix) + cent[0] * mix + (rnd() - 0.5) * 14;
      const gy = anchor[1] * (1 - mix) + cent[1] * mix + (rnd() - 0.5) * 14;
      gluePatches.push({
        x: gx,
        y: gy,
        rx: 11 + rnd() * 20,
        ry: 6 + rnd() * 11,
        rot: rnd() * Math.PI,
        alpha: 0.14 + rnd() * 0.10
      });
    }

    for (let i = 0; i < 5; i++) {
      const basePt = (tearEdge && tearEdge.length > 2)
        ? tearEdge[Math.floor((0.12 + 0.76 * rnd()) * tearEdge.length)]
        : cent;
      const towardsCent = 0.08 + rnd() * 0.34;
      const cx = basePt[0] * (1 - towardsCent) + cent[0] * towardsCent + (rnd() - 0.5) * 8;
      const cy = basePt[1] * (1 - towardsCent) + cent[1] * towardsCent + (rnd() - 0.5) * 8;
      const pts = [];
      const verts = 6 + Math.floor(rnd() * 3);
      for (let v = 0; v < verts; v++) {
        const ang = (v / verts) * Math.PI * 2 + (rnd() - 0.5) * 0.35;
        const rad = 4 + rnd() * 11;
        pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.75]);
      }
      paperScraps.push({
        pts,
        alpha: 0.45 + rnd() * 0.24
      });
    }

    if (tearEdge && tearEdge.length > 4) {
      for (let i = 0; i < 6; i++) {
        const idx = Math.floor((0.1 + 0.8 * rnd()) * (tearEdge.length - 1));
        const pt = tearEdge[idx];
        const dx = (cent[0] - pt[0]);
        const dy = (cent[1] - pt[1]);
        const d = Math.hypot(dx, dy) || 1;
        const len = 5 + rnd() * 11;
        wisps.push({
          x0: pt[0],
          y0: pt[1],
          x1: pt[0] + (dx / d) * len + (rnd() - 0.5) * 4,
          y1: pt[1] + (dy / d) * len + (rnd() - 0.5) * 4,
          alpha: 0.42 + rnd() * 0.25
        });
      }
    }

    return { gluePatches, paperScraps, wisps };
  }

  function buildTearPlan(spec) {
    let cur = [[-HW, -HH], [HW, -HH], [HW, HH], [-HW, HH]];
    const pieces = [];
    const remainBodies = [];

    BASE_CUTS.forEach((c, idx) => {
      remainBodies.push(cur);
      const pA = [c.a[0] * spec.fx, c.a[1] * spec.fy];
      const pB = [c.b[0] * spec.fx, c.b[1] * spec.fy];
      const split = splitPolygonByJaggedCut(cur, pA, pB, spec.seed + idx * 53);
      pieces.push({
        poly: split.piecePoly,
        centroid: polyCentroid(split.piecePoly),
        tearEdge: split.tearEdge,
        residue: buildResidueForPiece(split.piecePoly, split.tearEdge, spec.seed + idx * 97),
        eject: [c.eject[0] * spec.fx, c.eject[1] * spec.fy],
        spin: c.spin * spec.fx * spec.fy,
        t0: c.t0,
        tCrack: c.tCrack,
        tEnd: c.tEnd
      });
      cur = split.remainPoly;
    });

    remainBodies.push(cur);
    pieces.push({
      poly: cur,
      centroid: polyCentroid(cur),
      tearEdge: null,
      residue: null,
      eject: [FINAL_CORE_TIMING.eject[0] * spec.fx, FINAL_CORE_TIMING.eject[1] * spec.fy],
      spin: FINAL_CORE_TIMING.spin * spec.fx,
      t0: FINAL_CORE_TIMING.t0,
      tCrack: FINAL_CORE_TIMING.tCrack,
      tEnd: FINAL_CORE_TIMING.tEnd
    });

    return { pieces, remainBodies };
  }

  let rootEl = null;
  let canvasEl = null;
  let ctx = null;
  let modeBadgeEl = null;
  let statusEl = null;
  let attemptLabelEl = null;
  let segmentEls = [];
  let infoTitleEl = null;
  let infoDescEl = null;
  let infoKeysEl = null;
  let infoCounterEl = null;
  let subEl = null;

  let stickerCanvases = [];
  let tearPlans = [];
  let wallBgCanvas = null;
  let concreteTexImg = null;
  let assetsWired = false;

  let visible = false;
  let loopForever = true;
  let currentMode = "piano";
  let currentStatus = "A carregar atuação...";
  let currentSubtitle = "«Ódio Puro no Meu Peito» · Pink Street, Lisboa";
  let shownAt = 0;
  let lastTs = 0;
  let animClock = 0;
  let stickerIndex = 0;
  let cycleCount = 0;
  let lastAttempt = 0;
  let lastProgress = 0;
  let rafId = 0;
  let hideTimer = null;
  let tipTimer = null;
  let holdTimer = null;
  let holdCountdownTimer = null;
  let tipIndex = 0;

  function makeOffscreen(w, h) {
    const c = document.createElement("canvas");
    c.width = w * DPR;
    c.height = h * DPR;
    const g = c.getContext("2d");
    g.scale(DPR, DPR);
    return { c, g };
  }

  function buildWallBackground() {
    const off = makeOffscreen(CW, CH);
    const g = off.g;

    const bgGrad = g.createRadialGradient(CX, CY, 30, CX, CY, CW * 0.72);
    bgGrad.addColorStop(0.0, "#7c8187");
    bgGrad.addColorStop(0.58, "#64696f");
    bgGrad.addColorStop(1.0, "#464a50");
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, CW, CH);

    if (concreteTexImg && concreteTexImg.complete && concreteTexImg.naturalWidth > 0) {
      g.save();
      g.globalAlpha = 0.28;
      const pat = g.createPattern(concreteTexImg, "repeat");
      if (pat) {
        g.fillStyle = pat;
        g.fillRect(0, 0, CW, CH);
      }
      g.restore();
    }

    g.strokeStyle = "rgba(32, 35, 40, 0.24)";
    g.lineWidth = 1.2;
    [136, 304].forEach(yLine => {
      g.beginPath();
      g.moveTo(0, yLine);
      g.lineTo(CW, yLine);
      g.stroke();
    });
    [208, 432].forEach(xLine => {
      g.beginPath();
      g.moveTo(xLine, 0);
      g.lineTo(xLine, CH);
      g.stroke();
    });

    const rnd = makePrng(9421);
    for (let i = 0; i < 2400; i++) {
      const x = rnd() * CW;
      const y = rnd() * CH;
      const sz = 0.8 + rnd() * 2.2;
      g.fillStyle = rnd() > 0.45 ? "rgba(30, 32, 36, 0.14)" : "rgba(235, 238, 242, 0.08)";
      g.fillRect(x, y, sz, sz);
    }
    for (let i = 0; i < 45; i++) {
      const x = rnd() * CW;
      const y = rnd() * CH;
      const r = 8 + rnd() * 26;
      g.fillStyle = rnd() > 0.5 ? "rgba(38, 41, 46, 0.06)" : "rgba(210, 214, 220, 0.04)";
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }

    const vig = g.createRadialGradient(CX, CY, 110, CX, CY, CW * 0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(10,12,15,0.42)");
    g.fillStyle = vig;
    g.fillRect(0, 0, CW, CH);

    wallBgCanvas = off.c;
  }

  function buildOneSticker(spec, idx) {
    const off = makeOffscreen(OFF_W, OFF_H);
    const g = off.g;
    const cMidX = OFF_W * 0.5;
    const cMidY = OFF_H * 0.5;
    const x0 = cMidX - HW;
    const y0 = cMidY - HH;

    // Autocolante quadrado preto fosco puro
    const grad = g.createLinearGradient(x0, y0, x0 + SW, y0 + SH);
    grad.addColorStop(0, spec.bgTop);
    grad.addColorStop(1, spec.bgBot);
    g.fillStyle = grad;
    g.fillRect(x0, y0, SW, SH);

    const rnd = makePrng(2111 + idx * 607);
    for (let i = 0; i < 360; i++) {
      const gx = x0 + rnd() * SW;
      const gy = y0 + rnd() * SH;
      g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.22)";
      g.fillRect(gx, gy, 1.5 + rnd() * 3.5, 1);
    }

    g.strokeStyle = spec.edgeStroke;
    g.lineWidth = 1.4;
    g.strokeRect(x0 + 0.7, y0 + 0.7, SW - 1.4, SH - 1.4);

    // Logótipo "Ódio / Puro / no / Meu / Peito" centrado no quadrado preto
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineCap = "round";

    LOGO_LINES.forEach(line => {
      const txt = noLiga(line.text);
      g.font = fontSpec(line.size);
      const y = cMidY + line.dy;
      g.lineWidth = Math.max(7, Math.round(line.size * 0.20));
      g.strokeStyle = "#000000";
      g.strokeText(txt, cMidX, y);
      g.fillStyle = "#ffffff";
      g.fillText(txt, cMidX, y);
    });

    return off.c;
  }

  function rebuildStickers() {
    buildWallBackground();
    stickerCanvases = STICKER_STACK.map((spec, idx) => buildOneSticker(spec, idx));
    tearPlans = STICKER_STACK.map((spec) => buildTearPlan(spec));
  }

  function tracePoly(g, poly) {
    if (!poly || poly.length < 3) return false;
    g.beginPath();
    g.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) {
      g.lineTo(poly[i][0], poly[i][1]);
    }
    g.closePath();
    return true;
  }

  function strokeTearPath(g, pts, maxCount) {
    if (!pts || pts.length < 2) return;
    const lim = Math.min(pts.length, maxCount || pts.length);
    if (lim < 2) return;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < lim; k++) {
      g.lineTo(pts[k][0], pts[k][1]);
    }
    g.stroke();
  }

  function drawStaticLayer(g, idx, shadowAlpha) {
    const spec = STICKER_STACK[idx];
    const bmp = stickerCanvases[idx];
    if (!bmp) return;
    g.save();
    g.translate(CX + spec.ox, CY + spec.oy);
    g.rotate((spec.angleDeg * Math.PI) / 180);
    g.shadowColor = `rgba(0, 0, 0, ${shadowAlpha})`;
    g.shadowBlur = 12;
    g.shadowOffsetX = 1;
    g.shadowOffsetY = 4;
    g.fillStyle = spec.bgBot;
    g.fillRect(-HW, -HH, SW, SH);
    g.shadowColor = "transparent";
    g.drawImage(bmp, -OFF_W * 0.5, -OFF_H * 0.5, OFF_W, OFF_H);
    g.restore();
  }

  function drawGlueAndPulpResidue(g, pc, fadeAlpha) {
    if (!pc || !pc.residue || !pc.poly || fadeAlpha <= 0.01) return;
    g.save();
    if (!tracePoly(g, pc.poly)) { g.restore(); return; }
    g.clip();

    // Manchas translúcidas de cola que ficaram presas ao descolar rápido
    pc.residue.gluePatches.forEach(gp => {
      g.save();
      g.translate(gp.x, gp.y);
      g.rotate(gp.rot);
      g.fillStyle = `rgba(222, 219, 210, ${gp.alpha * fadeAlpha})`;
      g.beginPath();
      g.ellipse(0, 0, gp.rx, gp.ry, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    });

    // Pedacinhos irregulares de pasta branca do papel delaminado presos na cola
    pc.residue.paperScraps.forEach(sc => {
      g.fillStyle = `rgba(236, 232, 224, ${sc.alpha * fadeAlpha})`;
      if (tracePoly(g, sc.pts)) g.fill();
    });

    // Fios curtos rasgados agarrados à borda
    g.lineWidth = 1.2;
    g.lineCap = "round";
    pc.residue.wisps.forEach(w => {
      g.strokeStyle = `rgba(238, 234, 226, ${w.alpha * fadeAlpha})`;
      g.beginPath();
      g.moveTo(w.x0, w.y0);
      g.lineTo(w.x1, w.y1);
      g.stroke();
    });

    g.restore();
  }

  function drawTearingSticker(g, idx, t) {
    const spec = STICKER_STACK[idx];
    const bmp = stickerCanvases[idx];
    const plan = tearPlans[idx];
    if (!bmp || !plan) return 0;

    const baseRad = (spec.angleDeg * Math.PI) / 180;

    let activeStep = 0; // 0 = intacto, 1..5 = pedaços 0..4, 6 = núcleo final
    for (let i = 0; i < plan.pieces.length; i++) {
      if (t >= plan.pieces[i].t0) {
        activeStep = i + 1;
      }
    }

    g.save();
    g.translate(CX + spec.ox, CY + spec.oy);
    g.rotate(baseRad);

    // Durante o rasgão final do núcleo, os resíduos de cola antigos desaparecem para limpar a camada seguinte
    const corePc = plan.pieces[5];
    let residueFade = 1;
    if (corePc && t >= corePc.tCrack) {
      residueFade = clamp(1 - (t - corePc.tCrack) / Math.max(0.1, corePc.tEnd - corePc.tCrack), 0, 1);
    }

    // 1. Resíduos de cola + pasta de papel nos sítios já arrancados
    for (let i = 0; i < 5; i++) {
      const pc = plan.pieces[i];
      if (t >= pc.tCrack) {
        drawGlueAndPulpResidue(g, pc, residueFade);
      }
    }

    // 2. Corpo ainda colado à superfície (antes do núcleo final sair)
    if (activeStep < 6) {
      const curPiece = activeStep >= 1 ? plan.pieces[activeStep - 1] : null;
      const isStraining = curPiece && t < curPiece.tCrack;
      const intactIdx = Math.min(plan.remainBodies.length - 1, activeStep);
      const bodyPoly = isStraining
        ? plan.remainBodies[activeStep - 1]
        : plan.remainBodies[intactIdx];

      if (bodyPoly && bodyPoly.length >= 3) {
        g.save();
        if (tracePoly(g, bodyPoly)) {
          g.shadowColor = "rgba(0, 0, 0, 0.54)";
          g.shadowBlur = 11;
          g.shadowOffsetX = 1;
          g.shadowOffsetY = 4;
          g.fillStyle = spec.bgBot;
          g.fill();
          g.shadowColor = "transparent";
          g.clip();
          g.drawImage(bmp, -OFF_W * 0.5, -OFF_H * 0.5, OFF_W, OFF_H);

          // Borda interna desfiada de papel rasgado nas arestas já arrancadas
          const tornCount = isStraining ? activeStep - 1 : activeStep;
          g.lineJoin = "round";
          g.lineCap = "round";
          for (let i = 0; i < tornCount && i < 5; i++) {
            const edge = plan.pieces[i].tearEdge;
            if (!edge) continue;
            g.strokeStyle = "rgba(232, 228, 220, 0.52)";
            g.lineWidth = 3.2;
            strokeTearPath(g, edge);
            g.strokeStyle = "rgba(248, 246, 240, 0.85)";
            g.lineWidth = 1.1;
            strokeTearPath(g, edge);
          }
        }
        g.restore();

        // Fissura fibrosa rápida durante o puxão inicial antes de partir
        if (isStraining && curPiece.tearEdge) {
          const uCrack = clamp((t - curPiece.t0) / Math.max(0.04, curPiece.tCrack - curPiece.t0), 0, 1);
          const maxPt = Math.max(2, Math.floor(easeOutQuart(uCrack) * curPiece.tearEdge.length));
          g.save();
          g.lineCap = "round";
          g.lineJoin = "round";
          g.strokeStyle = "rgba(236, 232, 224, 0.88)";
          g.lineWidth = 1.7;
          strokeTearPath(g, curPiece.tearEdge, maxPt);
          g.restore();
        }
      }
    }

    // 3. Pedaços rasgados a arrancar bruscamente e a voar em várias direções
    for (let i = 0; i < plan.pieces.length; i++) {
      const pc = plan.pieces[i];
      if (!pc.poly || pc.poly.length < 3) continue;

      // Micro-puxão vibratório antes de desprender
      if (t >= pc.t0 && t < pc.tCrack) {
        const uPull = clamp((t - pc.t0) / Math.max(0.04, pc.tCrack - pc.t0), 0, 1);
        const pullPx = uPull * 3.6 + Math.sin(uPull * 42) * 1.4;
        g.save();
        g.translate(pc.eject[0] * pullPx, pc.eject[1] * pullPx);
        if (tracePoly(g, pc.poly)) {
          g.clip();
          g.drawImage(bmp, -OFF_W * 0.5, -OFF_H * 0.5, OFF_W, OFF_H);
        }
        g.restore();
        continue;
      }

      if (t < pc.tCrack) continue;
      const uSep = clamp((t - pc.tCrack) / Math.max(0.08, pc.tEnd - pc.tCrack), 0, 1);
      if (uSep >= 1) continue;

      const burst = easeOutQuart(uSep);
      const eDist = (18 + burst * (i === 5 ? 245 : 185));
      const liftScale = 1 + Math.sin(Math.min(1, uSep * 1.8) * Math.PI * 0.5) * 0.06;
      const rot = easeOutCubic(uSep) * pc.spin;
      const alpha = uSep < 0.72 ? 1 : clamp(1 - (uSep - 0.72) / 0.28, 0, 1);
      const txOff = pc.eject[0] * eDist;
      const tyOff = pc.eject[1] * eDist - Math.sin(uSep * Math.PI) * 16;

      g.save();
      g.globalAlpha = alpha;
      g.translate(pc.centroid[0] + txOff, pc.centroid[1] + tyOff);
      g.rotate(rot);
      g.scale(liftScale, liftScale);
      g.translate(-pc.centroid[0], -pc.centroid[1]);

      if (tracePoly(g, pc.poly)) {
        g.shadowColor = `rgba(0, 0, 0, ${0.60 * alpha})`;
        g.shadowBlur = 14 + uSep * 12;
        g.shadowOffsetX = pc.eject[0] * (4 + uSep * 10);
        g.shadowOffsetY = 6 + uSep * 12;
        g.fillStyle = spec.bgBot;
        g.fill();
        g.shadowColor = "transparent";

        g.clip();
        g.drawImage(bmp, -OFF_W * 0.5, -OFF_H * 0.5, OFF_W, OFF_H);

        // Rebordo fino de papel rasgado (delaminação por descascar rápido, apenas 2px na linha do corte)
        if (pc.tearEdge && pc.tearEdge.length >= 2) {
          g.strokeStyle = "rgba(234, 230, 222, 0.78)";
          g.lineWidth = 2.6;
          g.lineJoin = "round";
          strokeTearPath(g, pc.tearEdge);
          g.strokeStyle = "rgba(255, 255, 255, 0.90)";
          g.lineWidth = 1.0;
          strokeTearPath(g, pc.tearEdge);
        }
      }

      g.restore();
    }

    g.restore();
    return activeStep;
  }

  function updateFooterUI(attempt) {
    if (attemptLabelEl) {
      if (attempt === 0) attemptLabelEl.textContent = "A COLAR NA PAREDE...";
      else if (attempt <= 5) attemptLabelEl.textContent = `RASGÃO ${attempt}/5`;
      else attemptLabelEl.textContent = "ARRANCADO!";
    }
    for (let i = 0; i < segmentEls.length; i++) {
      const seg = segmentEls[i];
      if (!seg) continue;
      const stepNum = i + 1;
      seg.classList.toggle("done", attempt > stepNum || attempt === 6);
      seg.classList.toggle("active", attempt === stepNum);
      seg.classList.toggle("ripped", attempt === 6);
    }
  }

  function renderFrame(ts) {
    if (!visible) { rafId = 0; return; }
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;

    animClock += dt;
    while (animClock >= CYCLE_SEC) {
      animClock -= CYCLE_SEC;
      stickerIndex = (stickerIndex + 1) % STICKER_STACK.length;
      cycleCount++;
    }

    let attempt = 0;
    if (ctx) {
      ctx.save();
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (wallBgCanvas) {
        ctx.drawImage(wallBgCanvas, 0, 0, CW, CH);
      } else {
        ctx.fillStyle = "#686d73";
        ctx.fillRect(0, 0, CW, CH);
      }

      const under2 = (stickerIndex + 2) % STICKER_STACK.length;
      const under1 = (stickerIndex + 1) % STICKER_STACK.length;
      drawStaticLayer(ctx, under2, 0.36);
      drawStaticLayer(ctx, under1, 0.48);
      attempt = drawTearingSticker(ctx, stickerIndex, animClock) || 0;
      ctx.restore();
    }

    lastAttempt = attempt;
    lastProgress = animClock / CYCLE_SEC;
    updateFooterUI(attempt);
    rafId = requestAnimationFrame(renderFrame);
  }

  function wireAssetsOnce() {
    if (assetsWired) return;
    assetsWired = true;

    const refresh = () => rebuildStickers();
    if (document.fonts) {
      if (document.fonts.load) document.fonts.load('400 52px "AlbumWordmark"').then(refresh).catch(() => {});
      if (document.fonts.ready) document.fonts.ready.then(refresh).catch(() => {});
    }

    concreteTexImg = new Image();
    concreteTexImg.onload = () => buildWallBackground();
    concreteTexImg.onerror = () => {};
    concreteTexImg.src = "../assets/textures/pbr/Concrete034_Color.jpg";
  }

  function renderInfoSlide() {
    const slide = INFO_SLIDES[tipIndex % INFO_SLIDES.length];
    if (infoTitleEl) infoTitleEl.textContent = slide.title;
    if (infoDescEl) infoDescEl.textContent = slide.desc;
    if (infoCounterEl) infoCounterEl.textContent = `INFO ${tipIndex + 1}/${INFO_SLIDES.length} · 5s`;
    if (infoKeysEl) {
      if (slide.keys && slide.keys.length) {
        infoKeysEl.style.display = "inline-flex";
        infoKeysEl.innerHTML = slide.keys.map(item =>
          `<span class="sticker-info-key" style="background:${item.bg}">${item.k}</span>`
        ).join("");
      } else {
        infoKeysEl.style.display = "none";
        infoKeysEl.innerHTML = "";
      }
    }
  }

  function advanceInfoSlide() {
    tipIndex = (tipIndex + 1) % INFO_SLIDES.length;
    renderInfoSlide();
    return tipIndex;
  }

  function ensureMounted() {
    if (rootEl && document.body.contains(rootEl)) return;
    const host = document.getElementById("viewport-4x3") || document.body;

    rootEl = document.createElement("div");
    rootEl.id = "sticker-loading-screen";
    rootEl.innerHTML = `
      <div class="sticker-load-stage">
        <canvas id="sticker-load-canvas" class="sticker-load-canvas" width="${CW * DPR}" height="${CH * DPR}"></canvas>
      </div>
      <div class="sticker-load-info-box">
        <div class="sticker-load-top">
          <span id="sticker-load-mode" class="sticker-load-mode">PIANO</span>
          <span id="sticker-load-status" class="sticker-load-status">A carregar atuação...</span>
          <span id="sticker-load-attempt" class="sticker-load-attempt">RASGÃO 1/5</span>
        </div>
        <div class="sticker-load-segments" aria-hidden="true">
          <span class="sticker-seg"></span>
          <span class="sticker-seg"></span>
          <span class="sticker-seg"></span>
          <span class="sticker-seg"></span>
          <span class="sticker-seg"></span>
          <span class="sticker-seg final"></span>
        </div>
        <div class="sticker-info-body">
          <div class="sticker-info-text">
            <div id="sticker-info-title" class="sticker-info-title">TECLAS DO PIANO · 5 PISTAS</div>
            <div id="sticker-info-desc" class="sticker-info-desc">Prime F, G, H, J ou K no momento exato em que a nota cruza a linha debaixo.</div>
          </div>
          <div id="sticker-info-keys" class="sticker-info-keys" aria-hidden="true"></div>
          <span id="sticker-info-counter" class="sticker-info-counter">INFO 1/6 · 5s</span>
        </div>
        <div id="sticker-load-sub" class="sticker-load-sub">«Ódio Puro no Meu Peito» · Pink Street, Lisboa</div>
      </div>
    `;
    host.appendChild(rootEl);

    canvasEl = document.getElementById("sticker-load-canvas");
    ctx = canvasEl ? canvasEl.getContext("2d") : null;
    modeBadgeEl = document.getElementById("sticker-load-mode");
    statusEl = document.getElementById("sticker-load-status");
    attemptLabelEl = document.getElementById("sticker-load-attempt");
    segmentEls = Array.from(rootEl.querySelectorAll(".sticker-seg"));
    infoTitleEl = document.getElementById("sticker-info-title");
    infoDescEl = document.getElementById("sticker-info-desc");
    infoKeysEl = document.getElementById("sticker-info-keys");
    infoCounterEl = document.getElementById("sticker-info-counter");
    subEl = document.getElementById("sticker-load-sub");

    renderInfoSlide();
    rebuildStickers();
    wireAssetsOnce();
  }

  function clearTimers() {
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    if (tipTimer) { clearInterval(tipTimer); tipTimer = null; }
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    if (holdCountdownTimer) { clearInterval(holdCountdownTimer); holdCountdownTimer = null; }
  }

  function show(opts = {}) {
    ensureMounted();
    clearTimers();

    currentMode = opts.mode || "piano";
    currentStatus = opts.status || (currentMode === "piano"
      ? "A carregar música no Piano..."
      : "A carregar atuação DJ na Elecuente...");
    currentSubtitle = opts.subtitle || "«Ódio Puro no Meu Peito» · Pink Street, Lisboa";
    loopForever = opts.loopForever !== false;

    if (opts.reset !== false) {
      animClock = 0;
      stickerIndex = 0;
      cycleCount = 0;
      lastAttempt = 0;
      lastProgress = 0;
    }

    tipIndex = currentMode === "elecuente" ? 3 : 0;
    renderInfoSlide();
    tipTimer = setInterval(advanceInfoSlide, INFO_ROTATE_MS);

    if (modeBadgeEl) {
      modeBadgeEl.textContent = currentMode === "elecuente" ? "DJ · ELECUENTE" : "PIANO";
      modeBadgeEl.classList.toggle("dj", currentMode === "elecuente");
    }
    if (statusEl) statusEl.textContent = currentStatus;
    if (subEl) subEl.textContent = currentSubtitle;

    visible = true;
    shownAt = performance.now();
    lastTs = 0;

    rootEl.classList.remove("fade-out");
    rootEl.classList.add("active");

    if (!rafId) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function hide(immediate = false) {
    clearTimers();
    if (!rootEl) {
      visible = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      return;
    }
    if (immediate) {
      visible = false;
      rootEl.classList.remove("active", "fade-out");
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      return;
    }
    rootEl.classList.add("fade-out");
    hideTimer = setTimeout(() => {
      visible = false;
      rootEl?.classList.remove("active", "fade-out");
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      hideTimer = null;
    }, 280);
  }

  // Espera exatamente holdMs (3000ms) DEPOIS de o carregamento terminar antes de iniciar a música
  function holdAfterLoad(holdMs = 3000) {
    if (!visible) return Promise.resolve(false);
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    if (holdCountdownTimer) { clearInterval(holdCountdownTimer); holdCountdownTimer = null; }

    const startHold = performance.now();
    const updateCountdown = () => {
      if (!visible) return;
      const rem = Math.max(0, holdMs - (performance.now() - startHold));
      const secs = Math.max(1, Math.ceil(rem / 1000));
      setStatus(`Carregamento completo — a iniciar em ${secs}s...`);
    };
    updateCountdown();
    holdCountdownTimer = setInterval(updateCountdown, 250);

    return new Promise((resolve) => {
      holdTimer = setTimeout(() => {
        if (holdCountdownTimer) { clearInterval(holdCountdownTimer); holdCountdownTimer = null; }
        holdTimer = null;
        if (!visible) { resolve(false); return; }
        hide(false);
        setTimeout(() => resolve(true), 260);
      }, Math.max(0, holdMs));
    });
  }

  function waitAndHide(minDurationMs = 4250) {
    const elapsed = performance.now() - shownAt;
    const waitMs = Math.max(0, minDurationMs - elapsed);
    return new Promise((resolve) => {
      setTimeout(() => {
        if (!visible) { resolve(false); return; }
        hide(false);
        setTimeout(() => resolve(true), 260);
      }, waitMs);
    });
  }

  function setStatus(status, subtitle) {
    if (status) {
      currentStatus = status;
      if (statusEl) statusEl.textContent = status;
    }
    if (subtitle) {
      currentSubtitle = subtitle;
      if (subEl) subEl.textContent = subtitle;
    }
  }

  return {
    show,
    hide,
    holdAfterLoad,
    waitAndHide,
    advanceInfoSlide,
    setStatus,
    isVisible: () => visible,
    getState: () => ({
      visible,
      mode: currentMode,
      stickerIndex,
      attempt: lastAttempt,
      progress: Number(lastProgress.toFixed(3)),
      cycleCount,
      tipIndex,
      tipCount: INFO_SLIDES.length
    })
  };
})();
