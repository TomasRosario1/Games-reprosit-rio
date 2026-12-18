/* ============================================================================
   ÁLBUM EXPERIMENTAL — LOADER EM LOOP DE AUTOCOLANTE A DESCOLAR (ESTILO CARTAZ)
   • Parede urbana escura de tijolo & betão (em linha com os menus Setlist e Cartaz).
   • Restaura a animação inicial de descolagem pelo canto superior direito com
     5 puxões + arranque final (dobra 2D exata, brilho no verso, sombra e fios
     de cola tensionados).
   • Pilha contínua de 4 autocolantes quadrados (1.º direito -> esquerda -> direita
     -> esquerda -> volta ao 1.º direito) + espera de 3s após carregamento completo
     + quadrado preto inferior com teclas e dicas que rodam de 5 em 5 segundos.
   ============================================================================ */
window.StickerLoader = (() => {
  const CW = 640;
  const CH = 480;
  const DPR = 2;

  const S = 248;
  const H = S * 0.5;
  const OFF_SIZE = 288;
  const CX = CW * 0.5;
  const CY = CH * 0.5 - 38;
  const CYCLE_SEC = 4.05;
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
      desc: "Aproxima-te dos cones amarelos junto às portas para entrar nos bares e interiores da cidade."
    },
    {
      title: "PROGRESSO DO ÁLBUM (10 FAIXAS)",
      desc: "Completa cada atuação até ao fim para desbloqueares a faixa seguinte do álbum experimental."
    },
    {
      title: "PALCO VIP · DISCOTECA ELOCUENTE",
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

  // Pilha cíclica de 4 autocolantes quadrados (1.º direito -> esq -> dir -> esq -> 1.º)
  const STICKER_STACK = [
    {
      angleDeg: 0,
      ox: 0,
      oy: 0,
      bgTop: "#141519",
      bgBot: "#090a0d",
      border: "#e6e2d6",
      innerStroke: "rgba(235, 226, 200, 0.22)",
      textFill: "#ffffff",
      textStroke: "#000000",
      accent: "#d49b27",
      tagColor: "#111216"
    },
    {
      angleDeg: -6.0,
      ox: -18,
      oy: 7,
      bgTop: "#7c182d",
      bgBot: "#4e0d1c",
      border: "#e4dfd2",
      innerStroke: "rgba(255, 232, 238, 0.24)",
      textFill: "#ffffff",
      textStroke: "#110407",
      accent: "#e8b923",
      tagColor: "#110407"
    },
    {
      angleDeg: 6.5,
      ox: 19,
      oy: -6,
      bgTop: "#d49b27",
      bgBot: "#ab7716",
      border: "#ece8dc",
      innerStroke: "rgba(17, 18, 22, 0.28)",
      textFill: "#0f1014",
      textStroke: "#f4f1ea",
      accent: "#111216",
      tagColor: "#f4f1ea"
    },
    {
      angleDeg: -4.0,
      ox: -12,
      oy: -8,
      bgTop: "#24192e",
      bgBot: "#120c18",
      border: "#e3dfd4",
      innerStroke: "rgba(234, 226, 206, 0.22)",
      textFill: "#ffffff",
      textStroke: "#09060c",
      accent: "#c93855",
      tagColor: "#ffffff"
    }
  ];

  const LOGO_LINES = [
    { text: "Ódio",  size: 48, dy: -72 },
    { text: "Puro",  size: 48, dy: -30 },
    { text: "no",    size: 36, dy: 5 },
    { text: "Meu",   size: 48, dy: 43 },
    { text: "Peito", size: 50, dy: 84 }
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

  function makePrng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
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
  let wallBgCanvas = null;
  let fontsWired = false;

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

    // Parede escura de tijolo urbano (coerente com os cartazes de Setlist e Dificuldade)
    g.fillStyle = "#161211";
    g.fillRect(0, 0, CW, CH);

    const rnd = makePrng(7741);
    const bw = 64;
    const bh = 28;
    const gap = 3;
    for (let row = 0; row * bh < CH + bh; row++) {
      const offset = (row % 2) * (bw * 0.5);
      for (let col = -1; col * bw < CW + bw; col++) {
        const x = col * bw + offset;
        const y = row * bh;
        const v = Math.floor(rnd() * 14);
        const r = 34 + v;
        const gr = 24 + Math.floor(v * 0.75);
        const b = 22 + Math.floor(v * 0.65);
        g.fillStyle = `rgb(${r}, ${gr}, ${b})`;
        g.fillRect(x + gap * 0.5, y + gap * 0.5, bw - gap, bh - gap);
      }
    }

    // Grão urbano e manchas de humidade
    for (let i = 0; i < 1800; i++) {
      const x = rnd() * CW;
      const y = rnd() * CH;
      g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.28)";
      g.fillRect(x, y, 1 + rnd() * 2.8, 1 + rnd() * 1.6);
    }

    // Fitas de papel/vestígios subtis atrás da pilha de autocolantes
    const vig = g.createRadialGradient(CX, CY, 90, CX, CY, CW * 0.72);
    vig.addColorStop(0.0, "rgba(0,0,0,0.08)");
    vig.addColorStop(0.7, "rgba(0,0,0,0.52)");
    vig.addColorStop(1.0, "rgba(0,0,0,0.82)");
    g.fillStyle = vig;
    g.fillRect(0, 0, CW, CH);

    wallBgCanvas = off.c;
  }

  function buildOneSticker(spec, idx) {
    const off = makeOffscreen(OFF_SIZE, OFF_SIZE);
    const g = off.g;
    const cMid = OFF_SIZE * 0.5;
    const x0 = cMid - H;
    const y0 = cMid - H;

    // Autocolante quadrado com borda branca envelhecida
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

    // Desgaste sutil de impressão underground
    const rnd = makePrng(1337 + idx * 719);
    for (let i = 0; i < 420; i++) {
      const gx = ix + rnd() * iw;
      const gy = iy + rnd() * ih;
      g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.12)";
      g.fillRect(gx, gy, 1.5 + rnd() * 3.5, 1);
    }

    g.strokeStyle = spec.innerStroke;
    g.lineWidth = 1.5;
    g.strokeRect(ix + 5, iy + 5, iw - 10, ih - 10);

    const barH = 21;
    g.fillStyle = spec.accent;
    g.fillRect(ix + 5, iy + ih - barH - 5, iw - 10, barH);
    g.fillStyle = spec.tagColor;
    g.font = 'bold 9.5px "AlbumLegendas", "Helvetica Neue", Helvetica, Arial, sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("ÁLBUM EXPERIMENTAL · LISBOA", cMid, iy + ih - barH * 0.5 - 4.5);

    const logoCenterY = cMid - 11;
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

  // Timeline inicial restaurada: 5 puxões pelo canto com recuo + arranque final
  function evalCycle(t) {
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
    if (t < 1.06) {
      const u = (t - 0.60) / 0.46;
      const p = u < 0.66
        ? 0.035 + easeOutCubic(u / 0.66) * 0.155
        : 0.190 - easeInOutQuad((u - 0.66) / 0.34) * 0.115;
      return { p, attempt: 2, jitter: Math.sin(u * 56) * 1.8, angleDeg: 42 - Math.sin(u * Math.PI) * 4, strain: u < 0.66 ? 0.50 : 0.10 };
    }
    if (t < 1.58) {
      const u = (t - 1.06) / 0.52;
      const p = u < 0.68
        ? 0.075 + easeOutCubic(u / 0.68) * 0.210
        : 0.285 - easeInOutQuad((u - 0.68) / 0.32) * 0.155;
      return { p, attempt: 3, jitter: Math.sin(u * 66) * 2.2, angleDeg: 39 + Math.sin(u * Math.PI) * 5, strain: u < 0.68 ? 0.68 : 0.15 };
    }
    if (t < 2.16) {
      const u = (t - 1.58) / 0.58;
      const p = u < 0.68
        ? 0.130 + easeOutCubic(u / 0.68) * 0.265
        : 0.395 - easeInOutQuad((u - 0.68) / 0.32) * 0.205;
      return { p, attempt: 4, jitter: Math.sin(u * 74) * 2.6, angleDeg: 43 - Math.sin(u * Math.PI) * 5.5, strain: u < 0.68 ? 0.84 : 0.20 };
    }
    if (t < 2.82) {
      const u = (t - 2.16) / 0.66;
      const p = u < 0.70
        ? 0.190 + easeOutCubic(u / 0.70) * 0.335
        : 0.525 - easeInOutQuad((u - 0.70) / 0.30) * 0.255;
      return { p, attempt: 5, jitter: Math.sin(u * 84) * 3.1, angleDeg: 40 + Math.sin(u * Math.PI * 2) * 4.5, strain: u < 0.70 ? 1.0 : 0.25 };
    }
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
      const backGrad = g.createLinearGradient(-H, -H, H, H);
      backGrad.addColorStop(0, "#ffffff");
      backGrad.addColorStop(0.45, "#ece7dc");
      backGrad.addColorStop(1, "#cec8ba");
      g.fillStyle = backGrad;
      g.fillRect(-H, -H, S, S);
      g.save();
      g.scale(-1, 1);
      g.globalAlpha *= 0.12;
      g.drawImage(bmp, -OFF_SIZE * 0.5, -OFF_SIZE * 0.5, OFF_SIZE, OFF_SIZE);
      g.restore();
      g.strokeStyle = "rgba(0, 0, 0, 0.22)";
      g.lineWidth = 1.5;
      g.strokeRect(-H, -H, S, S);
      g.restore();
      return;
    }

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

    if (st.jitter !== 0) {
      g.translate(st.jitter * 0.55, -st.jitter * 0.35);
    }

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

    if (clampedP > 0.004) {
      const a = 1 - 2 * nx * nx;
      const b = -2 * nx * ny;
      const c = b;
      const dm = 1 - 2 * ny * ny;
      const dotL = lx * nx + ly * ny;
      const e = 2 * dotL * nx;
      const f = 2 * dotL * ny;

      g.save();
      g.translate(nx * (6 + clampedP * 8), ny * (6 + clampedP * 8) + 4);
      g.transform(a, b, c, dm, e, f);
      clipHalfPlane(g, lx, ly, nx, ny, false);
      g.fillStyle = `rgba(0, 0, 0, ${0.38 - clampedP * 0.14})`;
      g.fillRect(-H, -H, S, S);
      g.restore();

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

      g.globalAlpha = 0.085;
      g.drawImage(bmp, -OFF_SIZE * 0.5, -OFF_SIZE * 0.5, OFF_SIZE, OFF_SIZE);
      g.globalAlpha = 1;

      g.strokeStyle = "rgba(0, 0, 0, 0.24)";
      g.lineWidth = 1.4;
      g.strokeRect(-H, -H, S, S);
      g.restore();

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
        ctx.fillStyle = "#161211";
        ctx.fillRect(0, 0, CW, CH);
      }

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

  function wireFontsOnce() {
    if (fontsWired || !document.fonts) return;
    fontsWired = true;
    const refresh = () => rebuildStickers();
    if (document.fonts.load) document.fonts.load('400 50px "AlbumWordmark"').then(refresh).catch(() => {});
    if (document.fonts.ready) document.fonts.ready.then(refresh).catch(() => {});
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
          <span id="sticker-load-status" class="sticker-load-status">A carregar música...</span>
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
    wireFontsOnce();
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
      : (currentMode === "musicbox" ? "A carregar estreia no Music Box..." : "A carregar atuação VIP no Elocuente..."));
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
      modeBadgeEl.textContent = currentMode === "elecuente" ? "VIP · ELOCUENTE" : (currentMode === "musicbox" ? "MUSIC BOX" : "PIANO");
      modeBadgeEl.classList.toggle("dj", currentMode === "elecuente" || currentMode === "musicbox");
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
