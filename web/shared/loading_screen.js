/* ============================================================================
   ÁLBUM EXPERIMENTAL — ECRÃ DE LOADING GRAFITI A SPRAY EM FUNDO PRETO PURO
   As próprias letras empilhadas ("Odio / Puro / no / Meu / Peito") na fonte
   AlbumWordmark (pricedown.otf) funcionam como barra de progresso, sendo
   pintadas em tempo real com efeito de spray/aerossol e escorridos de tinta
   (sem lata visível), acompanhando o carregamento real do mapa e modelos 3D.
   ============================================================================ */
window.LoadingScreen = (() => {
  const W = 460;
  const H = 434;
  const DPR = 2;

  const WORDS = [
    { text: "Ódio",  x: 216, y: 88,  size: 94, stroke: 17, start: 0,  end: 21 },
    { text: "Puro",  x: 244, y: 168, size: 94, stroke: 17, start: 21, end: 44 },
    { text: "no",    x: 226, y: 232, size: 72, stroke: 15, start: 44, end: 56 },
    { text: "Meu",   x: 240, y: 312, size: 94, stroke: 17, start: 56, end: 78 },
    { text: "Peito", x: 228, y: 394, size: 98, stroke: 17, start: 78, end: 100 }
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

  // Offscreen canvases para composição de spray realista
  let textCanvas = null;       // Letreiro branco nítido com contorno preto grosso
  let ghostCanvas = null;      // Esboço muito ténue das letras antes do spray
  let maskCanvas = null;       // Máscara progressiva de tinta spray (revela o texto)
  let oversprayCanvas = null;  // Salpicos subtis + escorridos de tinta fresca
  let compCanvas = null;       // Buffer temporário para source-in

  let wordMetrics = [];
  let mistParticles = [];
  let drips = [];
  let rafId = 0;
  let lastFrameTs = 0;

  let mountedAt = 0;
  let finished = false;
  let finishPending = false;
  let fadeStarted = false;
  let targetPct = 6;
  let displayPct = 0;
  let paintedPct = 0;
  let totalSteps = 10;
  let doneSteps = 0;
  let basePct = 16;
  let maxAsyncPct = 95;
  let currentSubtitle = "«Ódio Puro no Meu Peito» · Saldanha, Lisboa";
  let currentStatus = "A carregar Saldanha, Lisboa...";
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

  function rebuildTextBuffers() {
    if (!textCanvas) textCanvas = makeOffscreen();
    if (!ghostCanvas) ghostCanvas = makeOffscreen();
    if (!compCanvas) compCanvas = makeOffscreen();

    const tg = textCanvas.g;
    const gg = ghostCanvas.g;
    tg.clearRect(0, 0, W, H);
    gg.clearRect(0, 0, W, H);

    tg.textAlign = "center";
    tg.textBaseline = "alphabetic";
    tg.lineJoin = "round";
    tg.lineCap = "round";

    gg.textAlign = "center";
    gg.textBaseline = "alphabetic";
    gg.lineJoin = "round";
    gg.lineCap = "round";

    wordMetrics = WORDS.map(w => {
      const renderText = noLiga(w.text);
      tg.font = fontSpec(w.size);
      const m = tg.measureText(renderText);
      const tw = Math.max(84, m.width || w.text.length * w.size * 0.50);
      const ascent = (m.actualBoundingBoxAscent || w.size * 0.78);
      const descent = (m.actualBoundingBoxDescent || w.size * 0.14);
      const x0 = w.x - tw * 0.56;
      const x1 = w.x + tw * 0.56;
      const yTop = w.y - ascent - 2;
      const yBot = w.y + descent + 2;
      return { ...w, renderText, x0, x1, yTop, yBot, bandTop: yTop - 6, bandBot: yBot + 6, cy: (yTop + yBot) * 0.5, ch: yBot - yTop };
    });

    // Faixas verticais sem sobreposição entre linhas (cada palavra fica 100% preenchida sem vazar para a seguinte!)
    for (let i = 0; i < wordMetrics.length; i++) {
      wordMetrics[i].bandTop = i === 0 ? 0 : (wordMetrics[i - 1].yBot + wordMetrics[i].yTop) * 0.5;
      wordMetrics[i].bandBot = i === wordMetrics.length - 1 ? H : (wordMetrics[i].yBot + wordMetrics[i + 1].yTop) * 0.5;
    }

    // Preenchimento branco puro 100% sólido de todas as letras do grafiti (ZERO zonas ou cortes pretos!)
    wordMetrics.forEach(w => {
      tg.font = fontSpec(w.size);
      tg.fillStyle = "#ffffff";
      tg.fillText(w.renderText, w.x, w.y);
    });
  }

  function resetPaintBuffers() {
    maskCanvas = makeOffscreen();
    oversprayCanvas = makeOffscreen();
    mistParticles = [];
    drips = [];
    paintedPct = 0;
    displayPct = 0;
  }

  function randNorm() {
    // Aproximação rápida de distribuição normal (-1..1 concentrada no centro)
    return ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 2;
  }

  function pointForProgress(pct) {
    const p = Math.max(0, Math.min(99.999, pct));
    for (let i = 0; i < wordMetrics.length; i++) {
      const wm = wordMetrics[i];
      if (p >= wm.start && p <= wm.end) {
        const u = Math.max(0, Math.min(1, (p - wm.start) / Math.max(0.01, wm.end - wm.start)));
        const x = wm.x0 + (wm.x1 - wm.x0) * u;
        // Movimento gestual em zigue-zague vertical típico de pintura a spray
        const zig = Math.sin(u * Math.PI * 7.5 + i * 1.4) * (wm.ch * 0.34);
        const y = wm.cy + zig;
        return { x, y, wm, u, wordIdx: i };
      }
    }
    const last = wordMetrics[wordMetrics.length - 1];
    return { x: last.x1, y: last.cy, wm: last, u: 1, wordIdx: wordMetrics.length - 1 };
  }

  function depositSprayAt(pt, densityScale = 1.0) {
    if (!maskCanvas || !oversprayCanvas || !pt || !pt.wm) return;
    const mg = maskCanvas.g;
    const og = oversprayCanvas.g;
    const wm = pt.wm;
    const spanY = wm.ch * 0.48;

    // 1. Cobertura sólida integral em TODA a faixa da palavra atrás do jato (elimina 100% das manchas pretas!)
    const padX = 24;
    const bandH = wm.bandBot - wm.bandTop;
    const solidEndX = pt.x - 4;
    if (solidEndX > wm.x0 - padX) {
      mg.fillStyle = "#ffffff";
      mg.fillRect(wm.x0 - padX, wm.bandTop, solidEndX - (wm.x0 - padX), bandH);
    }

    // 2. Frente ativa de spray em altura completa da faixa (transição orgânica de aerossol sem deixar buracos!)
    const frontW = 28;
    const hGrad = mg.createLinearGradient(pt.x - 10, 0, pt.x + frontW, 0);
    hGrad.addColorStop(0.0, "rgba(255,255,255,1.0)");
    hGrad.addColorStop(0.45, "rgba(255,255,255,0.78)");
    hGrad.addColorStop(1.0, "rgba(255,255,255,0.0)");
    mg.fillStyle = hGrad;
    mg.fillRect(pt.x - 10, wm.bandTop, frontW + 10, bandH);

    // Micro-gotículas de aerossol na borda frontal (limitadas à faixa da palavra ativa!)
    const dots = Math.round(32 * densityScale);
    for (let i = 0; i < dots; i++) {
      const dx = (Math.random() - 0.15) * 32;
      const dy = wm.bandTop + Math.random() * bandH;
      const r = 0.8 + Math.random() * 2.2;
      const a = 0.35 + Math.random() * 0.65;
      mg.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      mg.fillRect(pt.x + dx, dy, r, r);
    }

    // 3. Overspray subtil na parede preta (dá autenticidade de grafiti sem sujar o fundo!)
    const sp = Math.round(12 * densityScale);
    for (let i = 0; i < sp; i++) {
      const ox = pt.x + randNorm() * 42;
      const oy = wm.cy + randNorm() * (spanY * 1.15);
      const sr = 0.55 + Math.random() * 1.3;
      const sa = 0.05 + Math.random() * 0.15;
      og.fillStyle = `rgba(245,245,248,${sa.toFixed(2)})`;
      og.fillRect(ox, oy, sr, sr);
    }

    // 4. Escorrido ocasional de tinta fresca (graffiti drip) a partir da base da palavra
    if (drips.length < 11 && Math.random() < 0.055) {
      drips.push({
        x: pt.x + (Math.random() - 0.5) * 14,
        y: wm.y - 6 + Math.random() * 6,
        vy: 12 + Math.random() * 18,
        maxLen: 10 + Math.random() * 24,
        grown: 0,
        width: 1.5 + Math.random() * 1.7,
        alpha: 0.55 + Math.random() * 0.35
      });
    }

    // 5. Névoa viva de aerossol no ponto de aplicação (sem lata!)
    const mistCount = Math.min(7, Math.round(4 * densityScale));
    for (let i = 0; i < mistCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 18 + Math.random() * 72;
      mistParticles.push({
        x: pt.x + (Math.random() - 0.5) * 10,
        y: pt.y + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.85,
        r: 0.9 + Math.random() * 2.2,
        life: 0,
        maxLife: 0.18 + Math.random() * 0.22,
        alpha: 0.38 + Math.random() * 0.42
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

    // Ao completar 100%, garantir cobertura total nítida de todas as 5 palavras!
    if (paintedPct >= 99.4 && maskCanvas) {
      const mg = maskCanvas.g;
      mg.fillStyle = "#ffffff";
      mg.fillRect(0, 0, W, H);
    }
    return lastPt;
  }

  function updateDripsAndMist(dt) {
    // Escorridos de tinta fresca gravados permanentemente no oversprayCanvas
    if (oversprayCanvas && drips.length > 0) {
      const og = oversprayCanvas.g;
      for (let i = drips.length - 1; i >= 0; i--) {
        const d = drips[i];
        const dy = d.vy * dt;
        d.vy *= Math.pow(0.28, dt);
        if (d.grown < d.maxLen && d.vy > 1.0) {
          og.strokeStyle = `rgba(255,255,255,${d.alpha.toFixed(2)})`;
          og.lineWidth = d.width;
          og.lineCap = "round";
          og.beginPath();
          og.moveTo(d.x, d.y);
          d.y += dy;
          d.grown += dy;
          og.lineTo(d.x, d.y);
          og.stroke();
          // Gota ligeiramente mais grossa na ponta do escorrido
          og.fillStyle = `rgba(255,255,255,${Math.min(0.95, d.alpha + 0.1).toFixed(2)})`;
          og.beginPath();
          og.arc(d.x, d.y, d.width * 0.62, 0, Math.PI * 2);
          og.fill();
        } else {
          drips.splice(i, 1);
        }
      }
    }

    // Partículas de névoa de spray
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

    // Avançar displayPct suavemente até targetPct (velocidade orgânica de pintura a spray!)
    const maxSpeed = finishPending ? 68 : 48; // % por segundo
    if (displayPct < targetPct) {
      const diff = targetPct - displayPct;
      const step = Math.min(diff, Math.max(16 * dt, Math.min(maxSpeed * dt, diff * dt * 6.5)));
      displayPct = Math.min(targetPct, displayPct + step);
      advancePaintTo(displayPct);
    } else if (displayPct < 98 && !finishPending) {
      // Micro-spray contínuo enquanto aguarda próximo asset
      const pt = pointForProgress(displayPct);
      if (Math.random() < 0.25) depositSprayAt(pt, 0.22);
    }

    updateDripsAndMist(dt);

    // Atualizar percentagem discreta (sem frases explicativas)
    if (pctEl) pctEl.textContent = `${Math.round(displayPct)}%`;

    // Compor frame final no canvas principal (só o grafiti branco limpo + spray — sem contornos pretos nem letras ocas!)
    if (ctx && textCanvas && maskCanvas && compCanvas && oversprayCanvas) {
      ctx.save();
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // 1. Overspray e escorridos de tinta na parede preta
      ctx.drawImage(oversprayCanvas.c, 0, 0, W, H);

      // 2. Letras reveladas pela máscara de spray (source-in)
      const cg = compCanvas.g;
      cg.save();
      cg.globalCompositeOperation = "source-over";
      cg.clearRect(0, 0, W, H);
      cg.drawImage(maskCanvas.c, 0, 0, W, H);
      cg.globalCompositeOperation = "source-in";
      cg.drawImage(textCanvas.c, 0, 0, W, H);
      cg.restore();
      ctx.drawImage(compCanvas.c, 0, 0, W, H);

      // 4. Névoa fina de aerossol ativa no ponto de pintura (sem lata!)
      for (let i = 0; i < mistParticles.length; i++) {
        const m = mistParticles[i];
        const fade = 1 - m.life / m.maxLife;
        ctx.fillStyle = `rgba(255,255,255,${(m.alpha * fade).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * (0.7 + (1 - fade) * 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Quando o jogo terminou de carregar E a pintura chegou a 100%, aguarda 420ms e desaparece
    if (finishPending && displayPct >= 99.8 && !fadeStarted) {
      fadeStarted = true;
      setTimeout(() => {
        if (!rootEl) return;
        rootEl.classList.add("fade-out");
        setTimeout(() => {
          if (rootEl) rootEl.classList.add("hidden");
          finished = true;
        }, 560);
      }, 420);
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

    // Se já está montado e ativo, manter a pintura contínua e apenas garantir z-order no topo!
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

    // Reconstruir máscara tipográfica e re-sincronizar a cobertura quando a fonte terminar de carregar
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
      if (!finishPending && !finished) finish("Pronto — a entrar em Saldanha...");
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
    currentStatus = label || "Pronto — Saldanha, Lisboa!";
  }

  function isVisible() {
    return !!rootEl && !rootEl.classList.contains("hidden");
  }

  return { mount, setProgress, step, finish, isVisible };
})();
