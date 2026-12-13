/* ============================================================================
   ÁLBUM EXPERIMENTAL — ECRÃ DE LOADING EM PAREDE DE BETÃO CINZENTA
   • Autocolante retangular preto com o logótipo branco "Ódio Puro no Meu Peito"
     colado sobre uma parede de betão cinzenta realista.
   • Cada autocolante sofre 5 puxadelas em que se rasga e separa em pedaços
     irregulares distintos (que levantam e voam em várias direções), antes do
     6.º rasgão final arrancar o núcleo restante.
   • Pilha contínua de 4 autocolantes retangulares pretos: o 1.º direito, os
     restantes ligeiramente inclinados para a esquerda/direita, voltando ao
     1.º direito num loop infinito suave.
   ============================================================================ */
window.StickerLoader = (() => {
  const CW = 640;
  const CH = 480;
  const DPR = 2;

  // Retângulo preto do autocolante centrado na parede de betão
  const SW = 304;
  const SH = 236;
  const HW = SW * 0.5;
  const HH = SH * 0.5;
  const OFF_W = 340;
  const OFF_H = 272;
  const CX = CW * 0.5;
  const CY = CH * 0.5 - 12;
  const CYCLE_SEC = 4.20;

  // Pilha cíclica de 4 autocolantes retangulares pretos (1.º direito -> esq -> dir -> esq -> 1.º)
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
      ox: -20,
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
      ox: 21,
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
      ox: -14,
      oy: -9,
      fx: -1,
      fy: -1,
      seed: 431,
      bgTop: "#17191f",
      bgBot: "#0a0b0e",
      edgeStroke: "rgba(255, 255, 255, 0.18)"
    }
  ];

  // 5 cortes guia não-intersetantes + núcleo final (6 pedaços no total)
  const BASE_CUTS = [
    { a: [42, -HH],  b: [HW, -18],  eject: [0.80, -0.60], spin:  0.48, t0: 0.24, tCrack: 0.44, tEnd: 0.84 },
    { a: [-28, -HH], b: [HW, 38],   eject: [0.90, -0.14], spin:  0.34, t0: 0.84, tCrack: 1.04, tEnd: 1.44 },
    { a: [HW, 64],   b: [38, HH],   eject: [0.72,  0.69], spin: -0.44, t0: 1.44, tCrack: 1.64, tEnd: 2.04 },
    { a: [-HW, 2],   b: [-56, -HH], eject: [-0.76, -0.65], spin: -0.46, t0: 2.04, tCrack: 2.24, tEnd: 2.64 },
    { a: [-HW, 28],  b: [-22, HH],  eject: [-0.80,  0.60], spin:  0.42, t0: 2.64, tCrack: 2.86, tEnd: 3.26 }
  ];
  const FINAL_CORE_TIMING = { eject: [-0.24, 0.94], spin: -0.36, t0: 3.26, tCrack: 3.50, tEnd: 4.06 };

  const LOGO_LINES = [
    { text: "Ódio",  size: 46, dy: -74 },
    { text: "Puro",  size: 46, dy: -32 },
    { text: "no",    size: 36, dy: 4 },
    { text: "Meu",   size: 46, dy: 42 },
    { text: "Peito", size: 48, dy: 84 }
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

  function easeInCubic(u) {
    const t = clamp(u, 0, 1);
    return t * t * t;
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

  // Divide um polígono ao longo do segmento pA->pB com rasgão serrilhado orgânico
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
          pt: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
          fromPos: sa > 0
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
    const numSegs = 16;
    const seamPts = [h0.pt];
    for (let k = 1; k < numSegs; k++) {
      const u = k / numSegs;
      const env = Math.sin(Math.PI * u);
      const jag = (rnd() - 0.5) * 8.4 * (0.45 + 0.55 * env);
      const bx = h0.pt[0] + (h1.pt[0] - h0.pt[0]) * u + nx * jag;
      const by = h0.pt[1] + (h1.pt[1] - h0.pt[1]) * u + ny * jag;
      seamPts.push([bx, by]);
    }
    seamPts.push(h1.pt);

    // Polígono A: começa em h0 -> percorre vértices entre h0 e h1 -> volta por seamPts invertido
    const polyA = [];
    for (let k = 0; k < seamPts.length; k++) polyA.push(seamPts[k]);
    let idx = (h1.edgeIdx + 1) % nV;
    while (idx !== (h0.edgeIdx + 1) % nV) {
      polyA.push(poly[idx]);
      idx = (idx + 1) % nV;
    }

    // Polígono B: percorre vértices entre h0 e h1 -> volta de h1 para h0 por seamPts invertido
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
        eject: [c.eject[0] * spec.fx, c.eject[1] * spec.fy],
        spin: c.spin * spec.fx * spec.fy,
        t0: c.t0,
        tCrack: c.tCrack,
        tEnd: c.tEnd
      });
      cur = split.remainPoly;
    });

    // 6.º pedaço = núcleo restante no rasgão final
    remainBodies.push(cur);
    pieces.push({
      poly: cur,
      centroid: polyCentroid(cur),
      tearEdge: null,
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
  let subEl = null;

  let stickerCanvases = [];
  let tearPlans = [];
  let wallBgCanvas = null;
  let concreteTexImg = null;
  let assetsWired = false;

  let visible = false;
  let loopForever = true;
  let currentMode = "piano";
  let currentStatus = "A preparar atuação...";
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

    // 1. Parede de betão cinzenta natural (iluminação urbana suave ao centro)
    const bgGrad = g.createRadialGradient(CX, CY, 30, CX, CY, CW * 0.72);
    bgGrad.addColorStop(0.0, "#7c8187");
    bgGrad.addColorStop(0.58, "#64696f");
    bgGrad.addColorStop(1.0, "#464a50");
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, CW, CH);

    // Textura PBR real de betão quando carregada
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

    // Juntas subtis de placas de cofragem de betão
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

    // Poros, manchas e grão fino determinístico do betão cinzento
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

    // Vinheta ligeira para destacar o autocolante preto no centro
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

    // Retângulo preto puro sem moldura branca larga
    const grad = g.createLinearGradient(x0, y0, x0 + SW, y0 + SH);
    grad.addColorStop(0, spec.bgTop);
    grad.addColorStop(1, spec.bgBot);
    g.fillStyle = grad;
    g.fillRect(x0, y0, SW, SH);

    // Micro-desgaste de vinil preto fosco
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

    // Logótipo "Ódio / Puro / no / Meu / Peito" centrado no retângulo preto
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

  function drawTearingSticker(g, idx, t) {
    const spec = STICKER_STACK[idx];
    const bmp = stickerCanvases[idx];
    const plan = tearPlans[idx];
    if (!bmp || !plan) return;

    const baseRad = (spec.angleDeg * Math.PI) / 180;

    // Descobrir fase atual: intacto (0), pedaços 1..5, ou rasgão final 6
    let activeStep = 0; // 0 = intacto, 1..5 = pedaços 0..4, 6 = núcleo final
    for (let i = 0; i < plan.pieces.length; i++) {
      if (t >= plan.pieces[i].t0) {
        activeStep = i + 1;
      }
    }

    g.save();
    g.translate(CX + spec.ox, CY + spec.oy);
    g.rotate(baseRad);

    // 1. Corpo ainda inteiro/colado à parede (apenas antes do 6.º núcleo sair)
    if (activeStep < 6) {
      const intactIdx = Math.min(plan.remainBodies.length - 1, activeStep);
      const curPiece = activeStep >= 1 ? plan.pieces[activeStep - 1] : null;
      // Se o pedaço atual ainda está na fase de tensão/fissura (antes de se separar), inclui-o no corpo!
      const isStraining = curPiece && t < curPiece.tCrack;
      const bodyPoly = isStraining
        ? plan.remainBodies[activeStep - 1]
        : plan.remainBodies[intactIdx];

      if (bodyPoly && bodyPoly.length >= 3) {
        g.save();
        if (tracePoly(g, bodyPoly)) {
          g.shadowColor = "rgba(0, 0, 0, 0.52)";
          g.shadowBlur = 11;
          g.shadowOffsetX = 1;
          g.shadowOffsetY = 4;
          g.fillStyle = spec.bgBot;
          g.fill();
          g.shadowColor = "transparent";
          g.clip();
          g.drawImage(bmp, -OFF_W * 0.5, -OFF_H * 0.5, OFF_W, OFF_H);
        }
        g.restore();

        // Fissura fina de rasgão a crescer na fase de tensão
        if (isStraining && curPiece.tearEdge) {
          const uCrack = clamp((t - curPiece.t0) / Math.max(0.05, curPiece.tCrack - curPiece.t0), 0, 1);
          const maxPt = Math.max(2, Math.floor(uCrack * curPiece.tearEdge.length));
          g.save();
          g.strokeStyle = "rgba(235, 232, 224, 0.78)";
          g.lineWidth = 1.6;
          g.lineCap = "round";
          g.beginPath();
          g.moveTo(curPiece.tearEdge[0][0], curPiece.tearEdge[0][1]);
          for (let k = 1; k < maxPt; k++) {
            g.lineTo(curPiece.tearEdge[k][0], curPiece.tearEdge[k][1]);
          }
          g.stroke();
          g.restore();
        }
      }
    }

    // 2. Renderizar cada pedaço rasgado a separar-se e voar em direções distintas
    for (let i = 0; i < plan.pieces.length; i++) {
      const pc = plan.pieces[i];
      if (t < pc.tCrack || !pc.poly || pc.poly.length < 3) continue;

      const uSep = clamp((t - pc.tCrack) / Math.max(0.08, pc.tEnd - pc.tCrack), 0, 1);
      if (uSep >= 1) continue;

      const eDist = easeInCubic(uSep) * (i === 5 ? 250 : 185);
      const liftScale = 1 + Math.sin(Math.min(1, uSep * 2) * Math.PI * 0.5) * 0.055;
      const rot = easeOutCubic(uSep) * pc.spin;
      const alpha = uSep < 0.70 ? 1 : clamp(1 - (uSep - 0.70) / 0.30, 0, 1);
      const txOff = pc.eject[0] * eDist;
      const tyOff = pc.eject[1] * eDist - Math.sin(uSep * Math.PI) * 14;

      g.save();
      g.globalAlpha = alpha;
      g.translate(pc.centroid[0] + txOff, pc.centroid[1] + tyOff);
      g.rotate(rot);
      g.scale(liftScale, liftScale);
      g.translate(-pc.centroid[0], -pc.centroid[1]);

      if (tracePoly(g, pc.poly)) {
        // Sombra do pedaço erguido acima do autocolante/parede
        g.shadowColor = `rgba(0, 0, 0, ${0.58 * alpha})`;
        g.shadowBlur = 14 + uSep * 12;
        g.shadowOffsetX = pc.eject[0] * (3 + uSep * 10);
        g.shadowOffsetY = 5 + uSep * 12;
        g.fillStyle = spec.bgBot;
        g.fill();
        g.shadowColor = "transparent";

        g.clip();
        g.drawImage(bmp, -OFF_W * 0.5, -OFF_H * 0.5, OFF_W, OFF_H);
      }

      // Margem fina de fibra branca rasgada (2px) APENAS ao longo da linha do rasgão
      if (pc.tearEdge && pc.tearEdge.length >= 2) {
        g.strokeStyle = "rgba(232, 229, 222, 0.85)";
        g.lineWidth = 1.9;
        g.lineJoin = "round";
        g.beginPath();
        g.moveTo(pc.tearEdge[0][0], pc.tearEdge[0][1]);
        for (let k = 1; k < pc.tearEdge.length; k++) {
          g.lineTo(pc.tearEdge[k][0], pc.tearEdge[k][1]);
        }
        g.stroke();
      }

      g.restore();
    }

    // 3. Pequeno tremor na zona da borda durante a tensão inicial do rasgão
    if (activeStep >= 1 && activeStep <= 6) {
      const pc = plan.pieces[activeStep - 1];
      if (pc && t >= pc.t0 && t < pc.tCrack && pc.tearEdge && pc.tearEdge.length > 0) {
        const midPt = pc.tearEdge[Math.floor(pc.tearEdge.length * 0.5)];
        const uS = (t - pc.t0) / Math.max(0.05, pc.tCrack - pc.t0);
        g.save();
        g.fillStyle = `rgba(255, 255, 255, ${0.22 * uS})`;
        g.beginPath();
        g.arc(midPt[0], midPt[1], 3 + uS * 4, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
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

      // Pilha contínua por baixo: o próximo autocolante já está inclinado no sítio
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
      if (document.fonts.load) document.fonts.load('400 48px "AlbumWordmark"').then(refresh).catch(() => {});
      if (document.fonts.ready) document.fonts.ready.then(refresh).catch(() => {});
    }

    concreteTexImg = new Image();
    concreteTexImg.onload = () => buildWallBackground();
    concreteTexImg.onerror = () => {};
    concreteTexImg.src = "../assets/textures/pbr/Concrete034_Color.jpg";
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
      <div class="sticker-load-footer">
        <div class="sticker-load-top">
          <span id="sticker-load-mode" class="sticker-load-mode">PIANO</span>
          <span id="sticker-load-status" class="sticker-load-status">A preparar atuação...</span>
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
    subEl = document.getElementById("sticker-load-sub");

    rebuildStickers();
    wireAssetsOnce();
  }

  function show(opts = {}) {
    ensureMounted();
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }

    currentMode = opts.mode || "piano";
    currentStatus = opts.status || (currentMode === "piano"
      ? "A ir para o Piano..."
      : "A preparar atuação DJ na Elecuente...");
    currentSubtitle = opts.subtitle || "«Ódio Puro no Meu Peito» · Pink Street, Lisboa";
    loopForever = opts.loopForever !== false;

    if (opts.reset !== false) {
      animClock = 0;
      stickerIndex = 0;
      cycleCount = 0;
      lastAttempt = 0;
      lastProgress = 0;
    }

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
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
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

  function waitAndHide(minDurationMs = 4250) {
    const elapsed = performance.now() - shownAt;
    const waitMs = Math.max(0, minDurationMs - elapsed);
    return new Promise((resolve) => {
      setTimeout(() => {
        if (!visible) { resolve(false); return; }
        hide(false);
        setTimeout(() => resolve(true), 240);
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
    waitAndHide,
    setStatus,
    isVisible: () => visible,
    getState: () => ({
      visible,
      mode: currentMode,
      stickerIndex,
      attempt: lastAttempt,
      progress: Number(lastProgress.toFixed(3)),
      cycleCount
    })
  };
})();
