/* ============================================================================
   ÁLBUM EXPERIMENTAL — ECRÃ DE LOADING EM FUNDO PRETO PURO
   Palavras empilhadas ("Odio / Puro / no / Meu / Peito") com contorno preto grosso
   Enquadrado no contentor 4:3 (#viewport-4x3), sem dependências externas.
   ============================================================================ */
window.LoadingScreen = (() => {
  let rootEl = null;
  let barFillEl = null;
  let statusEl = null;
  let pctEl = null;
  let subEl = null;

  let mountedAt = 0;
  let finished = false;
  let currentPct = 4;
  let totalSteps = 10;
  let doneSteps = 0;
  let basePct = 15;
  let maxAsyncPct = 96;
  let currentSubtitle = "Álbum Experimental · Saldanha, Lisboa";
  let currentStatus = "A inicializar motor 3D e cenário de Lisboa...";
  let watchdogTimer = null;

  function buildHTML(subtitle) {
    return `
      <div class="album-load-stage">
        <div class="album-load-wordmark-wrap" aria-label="Odio Puro no Meu Peito">
          <svg class="album-load-svg" viewBox="0 0 460 434" role="img" aria-label="Odio Puro no Meu Peito">
            <defs>
              <filter id="albumWordShadow" x="-15%" y="-15%" width="135%" height="140%">
                <feDropShadow dx="5" dy="8" stdDeviation="0" flood-color="#000000" flood-opacity="0.95"/>
                <feDropShadow dx="0" dy="14" stdDeviation="10" flood-color="#000000" flood-opacity="0.72"/>
              </filter>
            </defs>
            <g class="album-wordmark-group" filter="url(#albumWordShadow)">
              <text class="album-word w1" x="216" y="88"  text-anchor="middle">Odio</text>
              <text class="album-word w2" x="244" y="168" text-anchor="middle">Puro</text>
              <text class="album-word w3" x="226" y="232" text-anchor="middle">no</text>
              <text class="album-word w4" x="240" y="312" text-anchor="middle">Meu</text>
              <text class="album-word w5" x="228" y="394" text-anchor="middle">Peito</text>
            </g>
          </svg>
        </div>
        <div class="album-load-sub" id="album-load-sub">${subtitle}</div>
      </div>

      <div class="album-load-footer">
        <div class="album-load-meta">
          <span class="album-load-status" id="album-load-status">${currentStatus}</span>
          <span class="album-load-pct" id="album-load-pct">${Math.round(currentPct)}%</span>
        </div>
        <div class="album-load-bar-track">
          <div class="album-load-bar-fill" id="album-load-bar-fill" style="width:${currentPct}%;"></div>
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

    finished = false;
    if (!mountedAt) mountedAt = performance.now();

    const existing = document.getElementById("album-loading-screen");
    if (existing) existing.remove();

    rootEl = document.createElement("div");
    rootEl.id = "album-loading-screen";
    rootEl.innerHTML = buildHTML(currentSubtitle);
    viewport.appendChild(rootEl);

    barFillEl = document.getElementById("album-load-bar-fill");
    statusEl = document.getElementById("album-load-status");
    pctEl = document.getElementById("album-load-pct");
    subEl = document.getElementById("album-load-sub");

    applyVisual();

    if (watchdogTimer) clearTimeout(watchdogTimer);
    watchdogTimer = setTimeout(() => {
      if (!finished) finish("Pronto — a entrar em Saldanha...");
    }, opts.maxWaitMs || 18000);
  }

  function applyVisual() {
    const p = Math.max(0, Math.min(100, currentPct));
    if (barFillEl) barFillEl.style.width = `${p.toFixed(1)}%`;
    if (pctEl) pctEl.textContent = `${Math.round(p)}%`;
    if (statusEl && currentStatus) statusEl.textContent = currentStatus;
    if (subEl && currentSubtitle) subEl.textContent = currentSubtitle;
  }

  function setProgress(pct, label) {
    if (finished) return;
    if (typeof pct === "number" && pct > currentPct) currentPct = Math.min(99, pct);
    if (label) currentStatus = label;
    applyVisual();
  }

  function step(label) {
    if (finished) return;
    doneSteps++;
    const ratio = Math.min(1, doneSteps / Math.max(1, totalSteps));
    const computed = basePct + ratio * (maxAsyncPct - basePct);
    if (computed > currentPct) currentPct = computed;
    if (label) currentStatus = label;
    applyVisual();
  }

  function finish(label) {
    if (finished) return;
    finished = true;
    if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
    currentPct = 100;
    currentStatus = label || "Mapa e modelos 3D carregados!";
    applyVisual();

    const elapsed = performance.now() - (mountedAt || 0);
    const waitMs = Math.max(240, 950 - elapsed);

    setTimeout(() => {
      if (!rootEl) return;
      rootEl.classList.add("fade-out");
      setTimeout(() => {
        if (rootEl) rootEl.classList.add("hidden");
      }, 560);
    }, waitMs);
  }

  function isVisible() {
    return !!rootEl && !rootEl.classList.contains("hidden");
  }

  return { mount, setProgress, step, finish, isVisible };
})();
