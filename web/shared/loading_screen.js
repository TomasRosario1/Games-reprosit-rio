/* ============================================================================
   ÁLBUM EXPERIMENTAL — ECRÃ DE LOADING STENCIL DE GRAFITI EM FUNDO PRETO PURO
   1. Uma folha quadrada de cartão cinzento escuro (com as letras
      "Ódio / Puro / no / Meu / Peito" recortadas) assenta na parede.
   2. A tinta spray branca é passada por cima do stencil em tempo real,
      preenchendo o grafiti por baixo, sujando o cartão com overspray e criando
      respingos orgânicos de tinta (com corrimento mínimo).
   3. Ao chegar a 100%, o cartão do stencil é retirado/descolado, revelando o
      grafiti branco limpo + respingos diretamente na parede preta por 6s.
   ============================================================================ */
window.LoadingScreen = (() => {
  const W = 480;
  const H = 480;
  const DPR = 2;

  // Folha quadrada de cartão do stencil perfeitamente centrada no canvas (margem igual em cima, em baixo, esquerda e direita)
  const SHEET_MARGIN = 22;
  const SHEET = { x: SHEET_MARGIN, y: SHEET_MARGIN, w: W - SHEET_MARGIN * 2, h: H - SHEET_MARGIN * 2 };
  const MIN_INNER_PAD_Y = 42; // Altura mínima garantida de cartão igual acima de "Ódio" e abaixo de "Peito"

  // Definição base das 5 linhas — centradas automaticamente ao pixel em rebuildTextBuffers()
  const BASE_WORDS = [
    { text: "Ódio",  dy: 0,   size: 84, stroke: 15, start: 0,  end: 21 },
    { text: "Puro",  dy: 72,  size: 84, stroke: 15, start: 21, end: 44 },
    { text: "no",    dy: 130, size: 64, stroke: 13, start: 44, end: 56 },
    { text: "Meu",   dy: 202, size: 84, stroke: 15, start: 56, end: 78 },
    { text: "Peito", dy: 274, size: 88, stroke: 15, start: 78, end: 100 }
  ];

  // Quebra ligaduras automáticas da fonte (remove traços por baixo de letras como ro/no/me)
  function noLiga(str) {
    return Array.from(str).join("\u200C");
  }

  let rootEl = null;
  let canvasEl = null;
  let ctx = null;
  let statusEl = null;
  let pctEl = null;
  let subEl = null;

  // Offscreen canvases para composição realista de Stencil + Parede
  let textCanvas = null;       // Letreiro branco puro 100% sólido (tinta na parede através do stencil)
  let stencilCanvas = null;    // Folha de cartolina/papel com fita-cola e letras recortadas (buracos transparentes)
  let paperSprayCanvas = null; // Tinta branca acumulada EM CIMA do papel (sai quando o papel é retirado!)
  let maskCanvas = null;       // Máscara progressiva de spray (revela o texto na parede)
  let wallSplatterCanvas = null; // Respingos subtis + raríssimos micro-escorridos que ficam na parede
  let compCanvas = null;       // Buffer temporário para operações de composição

  let wordMetrics = [];
  let mistParticles = [];
  let drips = [];
  let rafId = 0;
  let lastFrameTs = 0;

  let mountedAt = 0;
  let finished = false;
  let finishPending = false;
  let fadeStarted = false;
  let paperPlaceT = 0;   // 0 -> 1 (entrada do papel do stencil a encostar na parede)
  let peelStarted = false;
  let peelT = 0;         // 0 -> 1 (retirada/descolagem do papel aos 100%)
  let targetPct = 6;
  let displayPct = 0;
  let paintedPct = 0;
  let totalSteps = 10;
  let doneSteps = 0;
  let basePct = 16;
  let maxAsyncPct = 95;
  let currentSubtitle = "«Ódio Puro no Meu Peito» · Pink Street, Lisboa";
  let currentStatus = "A carregar Pink Street, Lisboa...";
  let watchdogTimer = null;

  function makeOffscreen() {
    const c = document.createElement("canvas");
    c.width = W * DPR;
    c.height = H * DPR;
    const g = c.getContext("2d");
    g.scale(DPR, DPR);
    return { c, g };
  }

  function fontSpec(size) {
    return `400 ${size}px "AlbumWordmark", "Impact", "Arial Black", sans-serif`;
  }

  function drawMaskingTape(g, cx, cy, w, h, angleRad) {
    g.save();
    g.translate(cx, cy);
    g.rotate(angleRad);
    g.fillStyle = "rgba(218, 202, 162, 0.86)";
    g.shadowColor = "rgba(0,0,0,0.42)";
    g.shadowBlur = 4;
    g.shadowOffsetY = 2;
    g.fillRect(-w / 2, -h / 2, w, h);
    // Ranhuras subtis de fita-cola de pintor
    g.shadowColor = "transparent";
    g.strokeStyle = "rgba(255, 248, 230, 0.28)";
    g.lineWidth = 1;
    g.strokeRect(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1);
    g.restore();
  }

  function buildStencilSheet() {
    if (!stencilCanvas) stencilCanvas = makeOffscreen();
    const sg = stencilCanvas.g;
    sg.save();
    sg.globalCompositeOperation = "source-over";
    sg.clearRect(0, 0, W, H);

    // 1. Corpo do cartão de stencil (cinzento escuro neutro urbano)
    const grad = sg.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
    grad.addColorStop(0.0, "#3c3f44");
    grad.addColorStop(0.48, "#313439");
    grad.addColorStop(1.0, "#26282c");
    sg.fillStyle = grad;
    sg.shadowColor = "rgba(0, 0, 0, 0.78)";
    sg.shadowBlur = 14;
    sg.shadowOffsetX = 0;
    sg.shadowOffsetY = 0;
    sg.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
    sg.shadowColor = "transparent";

    // Textura fibrosa subtil de cartão cinzento escuro (determinística para visual consistente)
    let seed = 4219;
    const prng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 650; i++) {
      const fx = SHEET.x + prng() * SHEET.w;
      const fy = SHEET.y + prng() * SHEET.h;
      const fl = 1.5 + prng() * 5.5;
      const bright = prng() > 0.5;
      sg.fillStyle = bright ? "rgba(225, 228, 234, 0.055)" : "rgba(10, 11, 13, 0.14)";
      sg.fillRect(fx, fy, fl, 1);
    }

    // Dobra/vinco muito ligeiro centrado exatamente a meio da folha de cartão
    sg.strokeStyle = "rgba(220, 224, 232, 0.065)";
    sg.lineWidth = 1.2;
    sg.beginPath();
    sg.moveTo(SHEET.x + 8, SHEET.y + SHEET.h * 0.50);
    sg.lineTo(SHEET.x + SHEET.w - 8, SHEET.y + SHEET.h * 0.50);
    sg.stroke();

    // Borda recortada do cartão cinzento escuro
    sg.strokeStyle = "rgba(175, 180, 188, 0.24)";
    sg.lineWidth = 1.4;
    sg.strokeRect(SHEET.x + 0.7, SHEET.y + 0.7, SHEET.w - 1.4, SHEET.h - 1.4);

    // 2. Recortar as letras do stencil ("Ódio / Puro / no / Meu / Peito") para criar buracos reais no cartão!
    sg.globalCompositeOperation = "destination-out";
    sg.textAlign = "center";
    sg.textBaseline = "alphabetic";
    sg.lineJoin = "round";
    sg.lineCap = "round";
    wordMetrics.forEach(w => {
      sg.font = fontSpec(w.size);
      sg.fillStyle = "#000000";
      sg.fillText(w.renderText, w.x, w.y);
    });

    // 3. Rebordo fino de corte de x-ato à volta das letras recortadas (folha quadrada limpa sem fita-cola)
    sg.globalCompositeOperation = "source-atop";
    wordMetrics.forEach(w => {
      sg.font = fontSpec(w.size);
      sg.strokeStyle = "rgba(10, 11, 13, 0.78)";
      sg.lineWidth = 2.6;
      sg.strokeText(w.renderText, w.x, w.y);
    });

    sg.restore();
  }

  function scanInkBounds(offscreen) {
    try {
      const pw = offscreen.c.width;
      const ph = offscreen.c.height;
      const data = offscreen.g.getImageData(0, 0, pw, ph).data;
      let minX = pw, maxX = -1, minY = ph, maxY = -1;
      for (let y = 0; y < ph; y += 2) {
        const row = y * pw * 4;
        for (let x = 0; x < pw; x += 2) {
          if (data[row + x * 4 + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxY >= minY && maxX >= minX) {
        return { minX: minX / DPR, maxX: maxX / DPR, minY: minY / DPR, maxY: maxY / DPR };
      }
    } catch (_) {}
    return null;
  }

  function rebuildTextBuffers() {
    if (!textCanvas) textCanvas = makeOffscreen();
    if (!compCanvas) compCanvas = makeOffscreen();

    const tg = textCanvas.g;
    tg.textAlign = "center";
    tg.textBaseline = "alphabetic";
    tg.lineJoin = "round";
    tg.lineCap = "round";

    // Passo 1: Desenho provisório centrado horizontalmente para medir a caixa REAL dos píxeis (incluindo acento de "Ódio"!)
    const layoutWords = (scale, baseY, extraX = 0) => BASE_WORDS.map(w => {
      const renderText = noLiga(w.text);
      const sz = Math.round(w.size * scale);
      tg.font = fontSpec(sz);
      const m = tg.measureText(renderText);
      const tw = Math.max(76, m.width || w.text.length * sz * 0.50);
      // Corrige eventual assimetria ótica de glifos com acento para centrar visualmente cada linha
      const leftB = typeof m.actualBoundingBoxLeft === "number" ? m.actualBoundingBoxLeft : tw * 0.5;
      const rightB = typeof m.actualBoundingBoxRight === "number" ? m.actualBoundingBoxRight : tw * 0.5;
      const x = W * 0.5 + (leftB - rightB) * 0.5 + extraX;
      const y = baseY + w.dy * scale;
      const ascent = (m.actualBoundingBoxAscent || sz * 0.78);
      const descent = (m.actualBoundingBoxDescent || sz * 0.14);
      const x0 = x - tw * 0.56;
      const x1 = x + tw * 0.56;
      const yTop = y - ascent - 2;
      const yBot = y + descent + 2;
      return { ...w, size: sz, x, y, renderText, x0, x1, yTop, yBot, bandTop: yTop - 6, bandBot: yBot + 6, cy: (yTop + yBot) * 0.5, ch: yBot - yTop };
    });

    const drawSolid = (list) => {
      tg.clearRect(0, 0, W, H);
      list.forEach(w => {
        tg.font = fontSpec(w.size);
        tg.fillStyle = "#ffffff";
        tg.fillText(w.renderText, w.x, w.y);
      });
    };

    let scale = 1.0;
    let baseY = 128;
    let probe = layoutWords(scale, baseY, 0);
    drawSolid(probe);

    const bounds = scanInkBounds(textCanvas);
    if (bounds) {
      const inkH = Math.max(10, bounds.maxY - bounds.minY);
      const maxInnerH = SHEET.h - MIN_INNER_PAD_Y * 2;
      if (inkH > maxInnerH) {
        scale = maxInnerH / inkH;
        probe = layoutWords(scale, baseY, 0);
        drawSolid(probe);
      }
      const b2 = scanInkBounds(textCanvas) || bounds;
      const inkMidY = (b2.minY + b2.maxY) * 0.5;
      const inkMidX = (b2.minX + b2.maxX) * 0.5;
      const shiftY = (SHEET.y + SHEET.h * 0.5) - inkMidY;
      const shiftX = (SHEET.x + SHEET.w * 0.5) - inkMidX;
      wordMetrics = layoutWords(scale, baseY + shiftY, shiftX);
    } else {
      const firstTop = probe[0].yTop;
      const lastBot = probe[probe.length - 1].yBot;
      const shiftY = (SHEET.y + SHEET.h * 0.5) - (firstTop + lastBot) * 0.5;
      wordMetrics = layoutWords(scale, baseY + shiftY, 0);
    }

    // Faixas verticais sem sobreposição entre linhas
    for (let i = 0; i < wordMetrics.length; i++) {
      wordMetrics[i].bandTop = i === 0 ? 0 : (wordMetrics[i - 1].yBot + wordMetrics[i].yTop) * 0.5;
      wordMetrics[i].bandBot = i === wordMetrics.length - 1 ? H : (wordMetrics[i].yBot + wordMetrics[i + 1].yTop) * 0.5;
    }

    // Preenchimento branco puro 100% sólido de todas as letras do grafiti (centradas ao pixel no cartão!)
    drawSolid(wordMetrics);

    buildStencilSheet();
  }

  function resetPaintBuffers() {
    maskCanvas = makeOffscreen();
    wallSplatterCanvas = makeOffscreen();
    paperSprayCanvas = makeOffscreen();
    mistParticles = [];
    drips = [];
    paintedPct = 0;
    displayPct = 0;
    paperPlaceT = 0;
    peelStarted = false;
    peelT = 0;
  }

  function randNorm() {
    return ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 2;
  }

  function pointForProgress(pct) {
    const p = Math.max(0, Math.min(99.999, pct));
    for (let i = 0; i < wordMetrics.length; i++) {
      const wm = wordMetrics[i];
      if (p >= wm.start && p <= wm.end) {
        const u = Math.max(0, Math.min(1, (p - wm.start) / Math.max(0.01, wm.end - wm.start)));
        const x = wm.x0 + (wm.x1 - wm.x0) * u;
        const zig = Math.sin(u * Math.PI * 7.5 + i * 1.4) * (wm.ch * 0.34);
        const y = wm.cy + zig;
        return { x, y, wm, u, wordIdx: i };
      }
    }
    const last = wordMetrics[wordMetrics.length - 1];
    return { x: last.x1, y: last.cy, wm: last, u: 1, wordIdx: wordMetrics.length - 1 };
  }

  // Desenha um respingo orgânico de tinta (gota principal + micro-gotas satélites)
  function drawSplatterCluster(g, cx, cy, baseRadius, alpha) {
    g.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    g.beginPath();
    g.arc(cx, cy, baseRadius, 0, Math.PI * 2);
    g.fill();
    const sats = 2 + Math.floor(Math.random() * 4);
    for (let k = 0; k < sats; k++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = baseRadius * (1.4 + Math.random() * 3.8);
      const sr = Math.max(0.45, baseRadius * (0.25 + Math.random() * 0.45));
      g.beginPath();
      g.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, sr, 0, Math.PI * 2);
      g.fill();
    }
  }

  function depositSprayAt(pt, densityScale = 1.0) {
    if (!maskCanvas || !wallSplatterCanvas || !paperSprayCanvas || !pt || !pt.wm) return;
    const mg = maskCanvas.g;
    const wg = wallSplatterCanvas.g;
    const pg = paperSprayCanvas.g;
    const wm = pt.wm;
    const bandH = wm.bandBot - wm.bandTop;

    // 1. Cobertura sólida integral atrás do jato (ZERO buracos pretos dentro das letras!)
    const padX = 24;
    const solidEndX = pt.x - 4;
    if (solidEndX > wm.x0 - padX) {
      mg.fillStyle = "#ffffff";
      mg.fillRect(wm.x0 - padX, wm.bandTop, solidEndX - (wm.x0 - padX), bandH);
    }

    // 2. Frente ativa de spray suave na ponta da pintura
    const frontW = 26;
    const hGrad = mg.createLinearGradient(pt.x - 10, 0, pt.x + frontW, 0);
    hGrad.addColorStop(0.0, "rgba(255,255,255,1.0)");
    hGrad.addColorStop(0.48, "rgba(255,255,255,0.80)");
    hGrad.addColorStop(1.0, "rgba(255,255,255,0.0)");
    mg.fillStyle = hGrad;
    mg.fillRect(pt.x - 10, wm.bandTop, frontW + 10, bandH);

    const dots = Math.round(28 * densityScale);
    for (let i = 0; i < dots; i++) {
      const dx = (Math.random() - 0.15) * 30;
      const dy = wm.bandTop + Math.random() * bandH;
      const r = 0.8 + Math.random() * 2.0;
      const a = 0.35 + Math.random() * 0.65;
      mg.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      mg.fillRect(pt.x + dx, dy, r, r);
    }

    // 3. Tinta spray acumulada EM CIMA da folha de papel do stencil (vai sair quando o papel for retirado!)
    const sprayR = Math.max(26, wm.ch * 0.56);
    const pGrad = pg.createRadialGradient(pt.x, pt.y, 4, pt.x, pt.y, sprayR);
    pGrad.addColorStop(0.0, `rgba(255, 255, 255, ${(0.34 * densityScale).toFixed(2)})`);
    pGrad.addColorStop(0.55, `rgba(248, 248, 250, ${(0.16 * densityScale).toFixed(2)})`);
    pGrad.addColorStop(1.0, "rgba(248, 248, 250, 0.0)");
    pg.fillStyle = pGrad;
    pg.beginPath();
    pg.arc(pt.x, pt.y, sprayR, 0, Math.PI * 2);
    pg.fill();

    // Respingos extras visíveis na cartolina do stencil
    if (Math.random() < 0.45 * densityScale) {
      drawSplatterCluster(pg, pt.x + randNorm() * 52, wm.cy + randNorm() * (bandH * 0.72), 1.1 + Math.random() * 2.1, 0.55 + Math.random() * 0.35);
    }

    // 4. Respingos de tinta que ficam na parede preta junto ao grafiti (estilo stencil autêntico!)
    const fineDots = Math.round(14 * densityScale);
    for (let i = 0; i < fineDots; i++) {
      const ox = pt.x + randNorm() * 44;
      const oy = wm.cy + randNorm() * (bandH * 0.62);
      const sr = 0.55 + Math.random() * 1.45;
      const sa = 0.10 + Math.random() * 0.34;
      wg.fillStyle = `rgba(250,250,252,${sa.toFixed(2)})`;
      wg.beginPath();
      wg.arc(ox, oy, sr, 0, Math.PI * 2);
      wg.fill();
    }
    // Grupos de respingos mais marcados (gotículas salpicadas à volta das letras)
    if (Math.random() < 0.28 * densityScale) {
      drawSplatterCluster(wg, pt.x + randNorm() * 38, wm.cy + randNorm() * (bandH * 0.58), 1.0 + Math.random() * 1.9, 0.45 + Math.random() * 0.42);
    }

    // 5. Corrimento de tinta MUITO reduzido (no máximo 2 pequenos escorridos subtis em todo o letreiro!)
    if (drips.length < 2 && Math.random() < 0.008) {
      drips.push({
        x: pt.x + (Math.random() - 0.5) * 10,
        y: wm.y - 4 + Math.random() * 4,
        vy: 10 + Math.random() * 10,
        maxLen: 6 + Math.random() * 8,
        grown: 0,
        width: 1.3 + Math.random() * 0.9,
        alpha: 0.62 + Math.random() * 0.25
      });
    }

    // 6. Névoa viva de aerossol no ponto de aplicação (sem lata!)
    const mistCount = Math.min(8, Math.round(5 * densityScale));
    for (let i = 0; i < mistCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 22 + Math.random() * 76;
      mistParticles.push({
        x: pt.x + (Math.random() - 0.5) * 10,
        y: pt.y + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.85,
        r: 0.9 + Math.random() * 2.3,
        life: 0,
        maxLife: 0.16 + Math.random() * 0.22,
        alpha: 0.42 + Math.random() * 0.42
      });
    }
  }

  function sealCompletedWords(pct) {
    if (!maskCanvas) return;
    const mg = maskCanvas.g;
    mg.fillStyle = "#ffffff";
    for (let i = 0; i < wordMetrics.length; i++) {
      const wm = wordMetrics[i];
      if (pct >= wm.end - 0.2) {
        mg.fillRect(0, wm.bandTop, W, wm.bandBot - wm.bandTop);
      }
    }
  }

  function advancePaintTo(newPct) {
    if (!wordMetrics.length) rebuildTextBuffers();
    if (newPct <= paintedPct) return;
    const stepSize = 0.55;
    let p = paintedPct;
    let lastPt = null;
    while (p < newPct) {
      p = Math.min(newPct, p + stepSize);
      const pt = pointForProgress(p);
      depositSprayAt(pt, 0.95);
      lastPt = pt;
    }
    paintedPct = newPct;
    sealCompletedWords(paintedPct);

    if (paintedPct >= 99.4 && maskCanvas) {
      const mg = maskCanvas.g;
      mg.fillStyle = "#ffffff";
      mg.fillRect(0, 0, W, H);
    }
    return lastPt;
  }

  function updateDripsAndMist(dt) {
    if (wallSplatterCanvas && drips.length > 0) {
      const wg = wallSplatterCanvas.g;
      for (let i = drips.length - 1; i >= 0; i--) {
        const d = drips[i];
        const dy = d.vy * dt;
        d.vy *= Math.pow(0.24, dt);
        if (d.grown < d.maxLen && d.vy > 1.0) {
          wg.strokeStyle = `rgba(255,255,255,${d.alpha.toFixed(2)})`;
          wg.lineWidth = d.width;
          wg.lineCap = "round";
          wg.beginPath();
          wg.moveTo(d.x, d.y);
          d.y += dy;
          d.grown += dy;
          wg.lineTo(d.x, d.y);
          wg.stroke();
          wg.fillStyle = `rgba(255,255,255,${Math.min(0.95, d.alpha + 0.08).toFixed(2)})`;
          wg.beginPath();
          wg.arc(d.x, d.y, d.width * 0.58, 0, Math.PI * 2);
          wg.fill();
        } else {
          drips.splice(i, 1);
        }
      }
    }

    for (let i = mistParticles.length - 1; i >= 0; i--) {
      const m = mistParticles[i];
      m.life += dt;
      if (m.life >= m.maxLife) {
        mistParticles.splice(i, 1);
        continue;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vx *= Math.pow(0.06, dt);
      m.vy *= Math.pow(0.06, dt);
    }
  }

  function renderFrame(now) {
    if (!rootEl || rootEl.classList.contains("hidden")) {
      rafId = 0;
      return;
    }
    const dt = lastFrameTs ? Math.min(0.05, (now - lastFrameTs) / 1000) : 0.016;
    lastFrameTs = now;

    // Fase 1: Encostar o papel do stencil à parede (~0.28s)
    if (paperPlaceT < 1) {
      paperPlaceT = Math.min(1, paperPlaceT + dt / 0.28);
    }

    // Fase 2: Pintar a spray por cima do stencil assim que o papel assenta
    const maxSpeed = finishPending ? 72 : 48;
    if (paperPlaceT >= 0.65 && displayPct < targetPct) {
      const diff = targetPct - displayPct;
      const step = Math.min(diff, Math.max(16 * dt, Math.min(maxSpeed * dt, diff * dt * 6.5)));
      displayPct = Math.min(targetPct, displayPct + step);
      advancePaintTo(displayPct);
    } else if (paperPlaceT >= 1 && displayPct < 98 && !finishPending) {
      const pt = pointForProgress(displayPct);
      if (Math.random() < 0.22) depositSprayAt(pt, 0.20);
    }

    // Fase 3: Aos 100%, descolar/retirar o papel do stencil para revelar o grafiti limpo!
    if (finishPending && displayPct >= 99.6 && !peelStarted) {
      peelStarted = true;
    }
    if (peelStarted && peelT < 1) {
      peelT = Math.min(1, peelT + dt / 0.48);
    }

    updateDripsAndMist(dt);
    if (pctEl) pctEl.textContent = `${Math.round(displayPct)}%`;

    if (ctx && textCanvas && maskCanvas && compCanvas && wallSplatterCanvas && stencilCanvas && paperSprayCanvas) {
      ctx.save();
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // CAMADA A (Parede preta): Respingos de tinta e 1-2 micro-escorridos que ficam na parede
      ctx.drawImage(wallSplatterCanvas.c, 0, 0, W, H);

      // CAMADA B (Parede preta): Letras brancas do grafiti reveladas através dos recortes do stencil
      const cg = compCanvas.g;
      cg.save();
      cg.globalCompositeOperation = "source-over";
      cg.clearRect(0, 0, W, H);
      cg.drawImage(maskCanvas.c, 0, 0, W, H);
      cg.globalCompositeOperation = "source-in";
      cg.drawImage(textCanvas.c, 0, 0, W, H);
      cg.restore();
      ctx.drawImage(compCanvas.c, 0, 0, W, H);

      // CAMADA C (Folha do Stencil com a tinta acumulada em cima — entra no início e descola aos 100%!)
      if (peelT < 1) {
        // Compor folha de papel + tinta branca pulverizada em cima do papel (recortada à própria folha)
        cg.save();
        cg.globalCompositeOperation = "source-over";
        cg.clearRect(0, 0, W, H);
        cg.drawImage(stencilCanvas.c, 0, 0, W, H);
        cg.globalCompositeOperation = "source-atop";
        cg.drawImage(paperSprayCanvas.c, 0, 0, W, H);
        cg.restore();

        const placeEase = 1 - Math.pow(1 - paperPlaceT, 3);
        const peelEase = peelT * peelT * (3 - 2 * peelT);

        const scale = (1.07 - 0.07 * placeEase) + peelEase * 0.09;
        const tx = (1 - placeEase) * -14 + peelEase * 84;
        const ty = (1 - placeEase) * 18 - peelEase * 68;
        const rot = (1 - placeEase) * -0.045 + peelEase * 0.14;
        const alpha = Math.min(1, paperPlaceT * 1.4) * (1 - peelEase);

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(W / 2 + tx, H / 2 + ty);
        ctx.rotate(rot);
        ctx.scale(scale, scale);
        ctx.translate(-W / 2, -H / 2);
        ctx.drawImage(compCanvas.c, 0, 0, W, H);
        ctx.restore();
      }

      // CAMADA D: Névoa fina de aerossol ativa no ponto de pintura (enquanto está a pintar)
      if (!peelStarted) {
        for (let i = 0; i < mistParticles.length; i++) {
          const m = mistParticles[i];
          const fade = 1 - m.life / m.maxLife;
          ctx.fillStyle = `rgba(255,255,255,${(m.alpha * fade).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r * (0.7 + (1 - fade) * 0.8), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Após retirar totalmente o cartão do stencil, segura 3 segundos para apreciar o grafiti limpo antes de entrar no jogo
    if (peelStarted && peelT >= 1 && !fadeStarted) {
      fadeStarted = true;
      setTimeout(() => {
        if (!rootEl) return;
        rootEl.classList.add("fade-out");
        setTimeout(() => {
          if (rootEl) rootEl.classList.add("hidden");
          finished = true;
        }, 540);
      }, 3000);
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  function buildHTML() {
    return `
      <div class="album-load-stage">
        <div class="album-load-wordmark-wrap" aria-label="Odio Puro no Meu Peito">
          <canvas id="album-load-canvas" class="album-load-canvas" width="${W * DPR}" height="${H * DPR}" role="img" aria-label="Odio Puro no Meu Peito"></canvas>
        </div>
      </div>

      <div class="album-load-footer">
        <div class="album-load-meta" style="justify-content:flex-end;">
          <span class="album-load-pct" id="album-load-pct">${Math.round(displayPct)}%</span>
        </div>
      </div>
    `;
  }

  function mount(opts = {}) {
    const viewport = document.getElementById("viewport-4x3") || document.body;
    if (!viewport) return;

    if (opts.subtitle) currentSubtitle = opts.subtitle;
    if (opts.status) currentStatus = opts.status;
    if (typeof opts.basePct === "number") basePct = opts.basePct;
    if (typeof opts.totalSteps === "number" && opts.totalSteps > 0) totalSteps = opts.totalSteps;

    const existing = document.getElementById("album-loading-screen");
    if (existing && !finished && !fadeStarted) {
      rootEl = existing;
      if (rootEl.parentNode !== viewport || viewport.lastElementChild !== rootEl) {
        viewport.appendChild(rootEl);
      }
      if (subEl) subEl.textContent = currentSubtitle;
      if (statusEl) statusEl.textContent = currentStatus;
      return;
    }

    finished = false;
    finishPending = false;
    fadeStarted = false;
    doneSteps = 0;
    targetPct = Math.max(8, Math.min(24, basePct));
    mountedAt = performance.now();
    lastFrameTs = 0;

    if (existing) existing.remove();
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }

    rootEl = document.createElement("div");
    rootEl.id = "album-loading-screen";
    rootEl.innerHTML = buildHTML(currentSubtitle);
    viewport.appendChild(rootEl);

    canvasEl = document.getElementById("album-load-canvas");
    ctx = canvasEl ? canvasEl.getContext("2d") : null;
    statusEl = document.getElementById("album-load-status");
    pctEl = document.getElementById("album-load-pct");
    subEl = document.getElementById("album-load-sub");

    rebuildTextBuffers();
    resetPaintBuffers();

    if (document.fonts) {
      const refreshFont = () => {
        rebuildTextBuffers();
        if (maskCanvas && paintedPct > 0) {
          const cur = paintedPct;
          maskCanvas.g.clearRect(0, 0, W, H);
          paintedPct = 0;
          advancePaintTo(cur);
        }
      };
      if (document.fonts.load) {
        document.fonts.load('400 94px "AlbumWordmark"').then(refreshFont).catch(() => {});
      }
      if (document.fonts.ready) {
        document.fonts.ready.then(refreshFont).catch(() => {});
      }
    }

    rafId = requestAnimationFrame(renderFrame);

    if (watchdogTimer) clearTimeout(watchdogTimer);
    watchdogTimer = setTimeout(() => {
      if (!finishPending && !finished) finish("Pronto — a entrar na Pink Street...");
    }, opts.maxWaitMs || 18000);
  }

  function setProgress(pct, label) {
    if (finishPending || finished) return;
    if (typeof pct === "number" && pct > targetPct) targetPct = Math.min(99, pct);
    if (label) currentStatus = label;
  }

  function step(label) {
    if (finishPending || finished) return;
    doneSteps++;
    const ratio = Math.min(1, doneSteps / Math.max(1, totalSteps));
    const computed = basePct + ratio * (maxAsyncPct - basePct);
    if (computed > targetPct) targetPct = computed;
    if (label) currentStatus = label;
  }

  function finish(label) {
    if (finishPending || finished) return;
    finishPending = true;
    if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
    targetPct = 100;
    currentStatus = label || "Pronto — Pink Street, Lisboa!";
  }

  function isVisible() {
    return !!rootEl && !rootEl.classList.contains("hidden");
  }

  return { mount, setProgress, step, finish, isVisible };
})();
