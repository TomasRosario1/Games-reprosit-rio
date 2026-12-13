/* ============================================================================
   ÁLBUM EXPERIMENTAL — LOADER EM LOOP DE AUTOCOLANTE RASGADO
   • Autocolante com o logo "Ódio Puro no Meu Peito" sobre parede escura.
   • Cada autocolante sofre 5 tentativas de arranque (dobra, tensão, recuo)
     antes do rasgão final completo que o destaca de vez.
   • Pilha cíclica de 4 autocolantes: o 1.º direito, os restantes ligeiramente
     desviados/rodados para a esquerda e para a direita, voltando ao 1.º direito
     num loop contínuo e perfeito.
   ============================================================================ */
window.StickerLoader = (() => {
  const CW = 560;
  const CH = 420;
  const DPR = 2;

  // Dimensões do autocolante quadrado no canvas lógico
  const S = 256;
  const H = S * 0.5;
  const OFF_SIZE = 300; // canvas offscreen com margem confortável
  const CX = CW * 0.5;
  const CY = CH * 0.5 - 4;
  const CYCLE_SEC = 4.05;

  // Pilha de 4 autocolantes: 1.º direito, 2.º/3.º/4.º ligeiramente para a esquerda/direita, volta ao 1.º
  const STICKER_STACK = [
    {
      name: "Preto Clássico",
      angleDeg: 0,
      ox: 0,
      oy: 0,
      bgTop: "#15171e",
      bgBot: "#0b0c10",
      border: "#f4f1ea",
      innerStroke: "rgba(255, 255, 255, 0.16)",
      textFill: "#ffffff",
      textStroke: "#000000",
      accent: "#facc15",
      tagColor: "#111318"
    },
    {
      name: "Carmim Pink Street",
      angleDeg: -6.5,
      ox: -19,
      oy: 7,
      bgTop: "#9b1c37",
      bgBot: "#681023",
      border: "#f3ece1",
      innerStroke: "rgba(255, 232, 238, 0.22)",
      textFill: "#ffffff",
      textStroke: "#140408",
      accent: "#facc15",
      tagColor: "#140408"
    },
    {
      name: "Amarelo Experimental",
      angleDeg: 7.0,
      ox: 20,
      oy: -6,
      bgTop: "#f3c618",
      bgBot: "#d9a307",
      border: "#f7f5ef",
      innerStroke: "rgba(17, 24, 39, 0.22)",
      textFill: "#111318",
      textStroke: "#ffffff",
      accent: "#8c1932",
      tagColor: "#ffffff"
    },
    {
      name: "Roxo Elecuente",
      angleDeg: -4.2,
      ox: -12,
      oy: -9,
      bgTop: "#491c7c",
      bgBot: "#2b0f4e",
      border: "#f0ecf5",
      innerStroke: "rgba(244, 114, 182, 0.28)",
      textFill: "#ffffff",
      textStroke: "#10051e",
      accent: "#f472b6",
      tagColor: "#10051e"
    }
  ];

  const LOGO_LINES = [
    { text: "Ódio",  size: 52, dy: -74 },
    { text: "Puro",  size: 52, dy: -31 },
    { text: "no",    size: 40, dy: 5 },
    { text: "Meu",   size: 52, dy: 45 },
    { text: "Peito", size: 54, dy: 88 }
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

  function easeInOutQuad(u) {
    const t = clamp(u, 0, 1);
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function easeInCubic(u) {
    const t = clamp(u, 0, 1);
    return t * t * t;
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
  let wallBgCanvas = null;
  let fontsWired = false;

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

    const bgGrad = g.createRadialGradient(CX, CY, 40, CX, CY, CW * 0.72);
    bgGrad.addColorStop(0, "#14161d");
    bgGrad.addColorStop(0.6, "#0b0c10");
    bgGrad.addColorStop(1, "#050608");
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, CW, CH);

    // Textura subtil de parede urbana escura + vestígios de cola antiga
    let seed = 9187;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 1400; i++) {
      const x = rnd() * CW;
      const y = rnd() * CH;
      const w = 1 + rnd() * 3.5;
      g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.22)";
      g.fillRect(x, y, w, 1);
    }

    // Restos subtis de autocolantes anteriores atrás da pilha
    g.save();
    g.translate(CX, CY);
    g.strokeStyle = "rgba(255, 255, 255, 0.04)";
    g.lineWidth = 2;
    g.strokeRect(-H - 12, -H - 8, S + 24, S + 16);
    g.restore();

    wallBgCanvas = off.c;
  }

  function buildOneSticker(spec, idx) {
    const off = makeOffscreen(OFF_SIZE, OFF_SIZE);
    const g = off.g;
    const cMid = OFF_SIZE * 0.5;
    const x0 = cMid - H;
    const y0 = cMid - H;

    // 1. Base quadrada do autocolante com borda clara nítida (sem cantos arredondados)
    g.fillStyle = spec.border;
    g.fillRect(x0, y0, S, S);

    const pad = 8;
    const ix = x0 + pad;
    const iy = y0 + pad;
    const iw = S - pad * 2;
    const ih = S - pad * 2;

    const grad = g.createLinearGradient(ix, iy, ix + iw, iy + ih);
    grad.addColorStop(0, spec.bgTop);
    grad.addColorStop(1, spec.bgBot);
    g.fillStyle = grad;
    g.fillRect(ix, iy, iw, ih);

    // Textura fina de vinil/papel
    let seed = 1337 + idx * 719;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 420; i++) {
      const gx = ix + rnd() * iw;
      const gy = iy + rnd() * ih;
      g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.08)";
      g.fillRect(gx, gy, 1.5 + rnd() * 3.5, 1);
    }

    // Filete interior quadrado
    g.strokeStyle = spec.innerStroke;
    g.lineWidth = 1.5;
    g.strokeRect(ix + 5, iy + 5, iw - 10, ih - 10);

    // Barra inferior de assinatura
    const barH = 22;
    g.fillStyle = spec.accent;
    g.fillRect(ix + 5, iy + ih - barH - 5, iw - 10, barH);
    g.fillStyle = spec.tagColor;
    g.font = 'bold 9.5px "AlbumLegendas", "Helvetica Neue", Helvetica, Arial, sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("ÁLBUM EXPERIMENTAL · LISBOA", cMid, iy + ih - barH * 0.5 - 4.5);

    // 2. Logótipo empilhado "Ódio / Puro / no / Meu / Peito" centrado acima da barra
    const logoCenterY = cMid - 12;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineCap = "round";

    LOGO_LINES.forEach(line => {
      const txt = noLiga(line.text);
      g.font = fontSpec(line.size);
      const y = logoCenterY + line.dy;
      g.lineWidth = Math.max(7, Math.round(line.size * 0.19));
      g.strokeStyle = spec.textStroke;
      g.strokeText(txt, cMid, y);
      g.fillStyle = spec.textFill;
      g.fillText(txt, cMid, y);
    });

    return off.c;
  }

  function rebuildStickers() {
    buildWallBackground();
    stickerCanvases = STICKER_STACK.map((spec, idx) => buildOneSticker(spec, idx));
  }

  // Timeline por autocolante: 5 tentativas de rasgar/descolar + arranque final
  function evalCycle(t) {
    // Tentativa 1 (0.20..0.60)
    if (t < 0.20) {
      return { p: 0, attempt: 0, jitter: 0, angleDeg: 40, strain: 0 };
    }
    if (t < 0.60) {
      const u = (t - 0.20) / 0.40;
      const p = u < 0.65
        ? easeOutCubic(u / 0.65) * 0.115
        : 0.115 - easeInOutQuad((u - 0.65) / 0.35) * 0.080;
      return { p, attempt: 1, jitter: Math.sin(u * 48) * 1.4, angleDeg: 38 + Math.sin(u * Math.PI) * 3, strain: u < 0.65 ? 0.35 : 0.05 };
    }
    // Tentativa 2 (0.60..1.06)
    if (t < 1.06) {
      const u = (t - 0.60) / 0.46;
      const p = u < 0.66
        ? 0.035 + easeOutCubic(u / 0.66) * 0.155
        : 0.190 - easeInOutQuad((u - 0.66) / 0.34) * 0.115;
      return { p, attempt: 2, jitter: Math.sin(u * 56) * 1.8, angleDeg: 42 - Math.sin(u * Math.PI) * 4, strain: u < 0.66 ? 0.50 : 0.10 };
    }
    // Tentativa 3 (1.06..1.58)
    if (t < 1.58) {
      const u = (t - 1.06) / 0.52;
      const p = u < 0.68
        ? 0.075 + easeOutCubic(u / 0.68) * 0.210
        : 0.285 - easeInOutQuad((u - 0.68) / 0.32) * 0.155;
      return { p, attempt: 3, jitter: Math.sin(u * 66) * 2.2, angleDeg: 39 + Math.sin(u * Math.PI) * 5, strain: u < 0.68 ? 0.68 : 0.15 };
    }
    // Tentativa 4 (1.58..2.16)
    if (t < 2.16) {
      const u = (t - 1.58) / 0.58;
      const p = u < 0.68
        ? 0.130 + easeOutCubic(u / 0.68) * 0.265
        : 0.395 - easeInOutQuad((u - 0.68) / 0.32) * 0.205;
      return { p, attempt: 4, jitter: Math.sin(u * 74) * 2.6, angleDeg: 43 - Math.sin(u * Math.PI) * 5.5, strain: u < 0.68 ? 0.84 : 0.20 };
    }
    // Tentativa 5 (2.16..2.82) — maior esforço antes do rasgão final
    if (t < 2.82) {
      const u = (t - 2.16) / 0.66;
      const p = u < 0.70
        ? 0.190 + easeOutCubic(u / 0.70) * 0.335
        : 0.525 - easeInOutQuad((u - 0.70) / 0.30) * 0.255;
      return { p, attempt: 5, jitter: Math.sin(u * 84) * 3.1, angleDeg: 40 + Math.sin(u * Math.PI * 2) * 4.5, strain: u < 0.70 ? 1.0 : 0.25 };
    }
    // Rasgão Final (2.82..3.72) + saída da folha rasgada (3.72..4.05)
    if (t < 3.72) {
      const u = (t - 2.82) / 0.90;
      const p = 0.270 + easeInOutQuad(u) * 0.760;
      return { p, attempt: 6, jitter: Math.sin(u * 40) * (1 - u) * 1.6, angleDeg: 41 - u * 4, strain: 1 - u * 0.5 };
    }
    const u = clamp((t - 3.72) / 0.33, 0, 1);
    return {
      p: 1.03 + easeInCubic(u) * 0.38,
      attempt: 6,
      jitter: 0,
      angleDeg: 37,
      strain: 0
    };
  }

  function clipHalfPlane(g, lx, ly, nx, ny, keepStuckSide) {
    const tx = -ny;
    const ty = nx;
    const R = 700;
    const dir = keepStuckSide ? 1 : -1;
    g.beginPath();
    g.moveTo(lx + tx * R, ly + ty * R);
    g.lineTo(lx - tx * R, ly - ty * R);
    g.lineTo(lx + nx * R * dir - tx * R, ly + ny * R * dir - ty * R);
    g.lineTo(lx + nx * R * dir + tx * R, ly + ny * R * dir + ty * R);
    g.closePath();
    g.clip();
  }

  // Interseções da linha de dobra L + s*t com o quadrado [-H, +H]^2
  function foldSpanOnSquare(lx, ly, tx, ty) {
    let sMin = -1e6;
    let sMax = 1e6;
    if (Math.abs(tx) > 1e-5) {
      const a = (-H - lx) / tx;
      const b = (H - lx) / tx;
      sMin = Math.max(sMin, Math.min(a, b));
      sMax = Math.min(sMax, Math.max(a, b));
    } else if (lx < -H || lx > H) {
      return null;
    }
    if (Math.abs(ty) > 1e-5) {
      const a = (-H - ly) / ty;
      const b = (H - ly) / ty;
      sMin = Math.max(sMin, Math.min(a, b));
      sMax = Math.min(sMax, Math.max(a, b));
    } else if (ly < -H || ly > H) {
      return null;
    }
    if (sMax <= sMin) return null;
    return { sMin, sMax };
  }

  function drawStaticLayer(g, idx, extraShadowAlpha) {
    const spec = STICKER_STACK[idx];
    const bmp = stickerCanvases[idx];
    if (!bmp) return;
    g.save();
    g.translate(CX + spec.ox, CY + spec.oy);
    g.rotate((spec.angleDeg * Math.PI) / 180);
    g.shadowColor = `rgba(0, 0, 0, ${extraShadowAlpha})`;
    g.shadowBlur = 16;
    g.shadowOffsetX = 0;
    g.shadowOffsetY = 6;
    g.fillStyle = spec.border;
    g.fillRect(-H, -H, S, S);
    g.shadowColor = "transparent";
    g.drawImage(bmp, -OFF_SIZE * 0.5, -OFF_SIZE * 0.5, OFF_SIZE, OFF_SIZE);
    g.restore();
  }

  function drawTopPeelingSticker(g, idx, st) {
    const spec = STICKER_STACK[idx];
    const bmp = stickerCanvases[idx];
    if (!bmp) return;

    const baseRad = (spec.angleDeg * Math.PI) / 180;
    const p = st.p;

    // Caso 1: Totalmente arrancado (desliza para baixo-esquerda com rotação e fade)
    if (p > 1.01) {
      const flyU = clamp((p - 1.01) / 0.38, 0, 1);
      const rad = (st.angleDeg * Math.PI) / 180;
      const nx = -Math.cos(rad);
      const ny = Math.sin(rad);
      g.save();
      g.globalAlpha = Math.max(0, 1 - flyU * 1.15);
      g.translate(CX + spec.ox + nx * flyU * 230, CY + spec.oy + ny * flyU * 185 + flyU * flyU * 48);
      g.rotate(baseRad - flyU * 0.28);
      g.shadowColor = "rgba(0, 0, 0, 0.65)";
      g.shadowBlur = 22;
      g.shadowOffsetX = 4;
      g.shadowOffsetY = 14;
      g.fillStyle = "#ece7dc";
      g.fillRect(-H, -H, S, S);
      g.shadowColor = "transparent";
      // Mostra verso do autocolante arrancado com ligeira transparência do logo invertido
      const backGrad = g.createLinearGradient(-H, -H, H, H);
      backGrad.addColorStop(0, "#ffffff");
      backGrad.addColorStop(0.45, "#ece7dc");
      backGrad.addColorStop(1, "#cec8ba");
      g.fillStyle = backGrad;
      g.fillRect(-H, -H, S, S);
      g.save();
      g.scale(-1, 1);
      g.globalAlpha *= 0.14;
      g.drawImage(bmp, -OFF_SIZE * 0.5, -OFF_SIZE * 0.5, OFF_SIZE, OFF_SIZE);
      g.restore();
      g.strokeStyle = "rgba(0, 0, 0, 0.22)";
      g.lineWidth = 1.5;
      g.strokeRect(-H, -H, S, S);
      g.restore();
      return;
    }

    // Caso 2: Plano ou a descolar do canto superior direito (+H, -H)
    const theta = (st.angleDeg * Math.PI) / 180;
    const nx = -Math.cos(theta);
    const ny = Math.sin(theta);
    const tx = -ny;
    const ty = nx;
    const projMax = 2 * H * (Math.cos(theta) + Math.sin(theta));
    const clampedP = clamp(p, 0, 1.0);
    const d = clampedP * projMax;
    const lx = H + nx * d;
    const ly = -H + ny * d;

    g.save();
    g.translate(CX + spec.ox, CY + spec.oy);
    g.rotate(baseRad);

    // Pequeno tremor lateral durante tentativas de força
    if (st.jitter !== 0) {
      g.translate(st.jitter * 0.55, -st.jitter * 0.35);
    }

    // 2A. Metade colada à superfície (sempre visível para p < 1)
    if (clampedP < 0.995) {
      g.save();
      if (clampedP > 0.004) {
        clipHalfPlane(g, lx, ly, nx, ny, true);
      }
      g.shadowColor = "rgba(0, 0, 0, 0.55)";
      g.shadowBlur = 14;
      g.shadowOffsetX = 0;
      g.shadowOffsetY = 5;
      g.fillStyle = spec.border;
      g.fillRect(-H, -H, S, S);
      g.shadowColor = "transparent";
      g.drawImage(bmp, -OFF_SIZE * 0.5, -OFF_SIZE * 0.5, OFF_SIZE, OFF_SIZE);
      g.restore();
    }

    // 2B. Aba dobrada / rasgada por cima (reflexão 2D exata sobre a reta L)
    if (clampedP > 0.004) {
      const a = 1 - 2 * nx * nx;
      const b = -2 * nx * ny;
      const c = b;
      const dm = 1 - 2 * ny * ny;
      const dotL = lx * nx + ly * ny;
      const e = 2 * dotL * nx;
      const f = 2 * dotL * ny;

      // Sombra projetada da aba virada sobre o autocolante colado e a pilha abaixo
      g.save();
      g.translate(nx * (6 + clampedP * 8), ny * (6 + clampedP * 8) + 4);
      g.transform(a, b, c, dm, e, f);
      clipHalfPlane(g, lx, ly, nx, ny, false);
      g.fillStyle = `rgba(0, 0, 0, ${0.38 - clampedP * 0.14})`;
      g.fillRect(-H, -H, S, S);
      g.restore();

      // Fios de cola tensionados na linha de rasgão durante as puxadelas
      const span = foldSpanOnSquare(lx, ly, tx, ty);
      if (span && st.strain > 0.08 && clampedP < 0.96) {
        const len = span.sMax - span.sMin;
        g.save();
        g.strokeStyle = `rgba(255, 255, 255, ${0.28 * st.strain})`;
        g.lineWidth = 1;
        for (let i = 1; i <= 5; i++) {
          const sPos = span.sMin + (len * i) / 6;
          const fx = lx + tx * sPos;
          const fy = ly + ty * sPos;
          const pullLen = 5 + st.strain * 11;
          g.beginPath();
          g.moveTo(fx - nx * 2, fy - ny * 2);
          g.lineTo(fx + nx * pullLen, fy + ny * pullLen);
          g.stroke();
        }
        g.restore();
      }

      // Aba do verso branco-creme com brilho cilíndrico na dobra
      g.save();
      g.transform(a, b, c, dm, e, f);
      clipHalfPlane(g, lx, ly, nx, ny, false);
      g.beginPath();
      g.rect(-H, -H, S, S);
      g.clip();

      const curlGrad = g.createLinearGradient(
        lx, ly,
        lx - nx * Math.max(46, d * 0.95),
        ly - ny * Math.max(46, d * 0.95)
      );
      curlGrad.addColorStop(0.0, "#ada697");
      curlGrad.addColorStop(0.14, "#ffffff");
      curlGrad.addColorStop(0.45, "#ece7dc");
      curlGrad.addColorStop(1.0, "#d4cec0");
      g.fillStyle = curlGrad;
      g.fillRect(-H, -H, S, S);

      // Transparência subtil do desenho do autocolante no verso do papel
      g.globalAlpha = 0.095;
      g.drawImage(bmp, -OFF_SIZE * 0.5, -OFF_SIZE * 0.5, OFF_SIZE, OFF_SIZE);
      g.globalAlpha = 1;

      g.strokeStyle = "rgba(0, 0, 0, 0.24)";
      g.lineWidth = 1.4;
      g.strokeRect(-H, -H, S, S);
      g.restore();

      // Vinco nítido exatamente sobre a linha de dobra
      if (span) {
        g.save();
        g.strokeStyle = "rgba(0, 0, 0, 0.32)";
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(lx + tx * span.sMin, ly + ty * span.sMin);
        g.lineTo(lx + tx * span.sMax, ly + ty * span.sMax);
        g.stroke();
        g.restore();
      }
    }

    g.restore();
  }

  function updateFooterUI(st) {
    if (attemptLabelEl) {
      if (st.attempt === 0) attemptLabelEl.textContent = "A PUXAR CANTO...";
      else if (st.attempt <= 5) attemptLabelEl.textContent = `TENTATIVA ${st.attempt}/5`;
      else attemptLabelEl.textContent = "ARRANCADO!";
    }
    for (let i = 0; i < segmentEls.length; i++) {
      const seg = segmentEls[i];
      if (!seg) continue;
      const stepNum = i + 1;
      seg.classList.toggle("done", st.attempt > stepNum || st.attempt === 6);
      seg.classList.toggle("active", st.attempt === stepNum);
      seg.classList.toggle("ripped", st.attempt === 6);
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

    const st = evalCycle(animClock);
    lastAttempt = st.attempt;
    lastProgress = st.p;

    if (ctx) {
      ctx.save();
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (wallBgCanvas) {
        ctx.drawImage(wallBgCanvas, 0, 0, CW, CH);
      } else {
        ctx.fillStyle = "#090a0d";
        ctx.fillRect(0, 0, CW, CH);
      }

      // Desenha pilha contínua: 2 autocolantes por baixo (o seguinte já está no sítio!) + topo a rasgar
      const under2 = (stickerIndex + 2) % STICKER_STACK.length;
      const under1 = (stickerIndex + 1) % STICKER_STACK.length;
      drawStaticLayer(ctx, under2, 0.42);
      drawStaticLayer(ctx, under1, 0.56);
      drawTopPeelingSticker(ctx, stickerIndex, st);
      ctx.restore();
    }

    updateFooterUI(st);
    rafId = requestAnimationFrame(renderFrame);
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
          <span id="sticker-load-attempt" class="sticker-load-attempt">TENTATIVA 1/5</span>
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

    if (!fontsWired && document.fonts) {
      fontsWired = true;
      const refresh = () => rebuildStickers();
      if (document.fonts.load) document.fonts.load('400 54px "AlbumWordmark"').then(refresh).catch(() => {});
      if (document.fonts.ready) document.fonts.ready.then(refresh).catch(() => {});
    }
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

  function waitAndHide(minDurationMs = 4100) {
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
