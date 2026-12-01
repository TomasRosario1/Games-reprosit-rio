/* ============================================================================
   MOTOR MUSICAL DE 5 PISTAS (CONCERTO NA ELECUENTE + TREINO NO PIANO)
   Teclas: D (Vermelho), F (Amarelo), G (Roxo), J (Verde), K (Azul)
   ============================================================================ */
window.Rhythm5Lane = (() => {
  const LANES = [
    { key: "KeyD", label: "D", color: "#ff4757" },
    { key: "KeyF", label: "F", color: "#f2b705" },
    { key: "KeyG", label: "G", color: "#c850ff" },
    { key: "KeyJ", label: "J", color: "#2ed573" },
    { key: "KeyK", label: "K", color: "#1e90ff" }
  ];

  const DIFFS = {
    facil:   { name: "Fácil",   speed: 0.42, density: 0.48, window: 0.145, duration: 24 },
    media:   { name: "Média",   speed: 0.56, density: 0.72, window: 0.115, duration: 28 },
    dificil: { name: "Difícil", speed: 0.72, density: 0.94, window: 0.095, duration: 32 }
  };

  let active = false;
  let playing = false;
  let mode = "piano"; // "piano" | "elecuente"
  let difficulty = "media";
  let selectedTrackIdx = 0;

  let notes = [];
  let startTime = 0;
  let score = 0;
  let combo = 0;
  let maxCombo = 0;
  let hits = 0;
  let misses = 0;
  let crowdCount = 8;
  let flashLane = [0, 0, 0, 0, 0];
  let feedbackText = "";
  let feedbackColor = "#ffffff";
  let feedbackTimer = 0;
  let rafId = null;

  let onCrowdChange = null;
  let onFinishCallback = null;

  function open(opts = {}) {
    mode = opts.mode || "piano";
    onCrowdChange = opts.onCrowdChange || null;
    onFinishCallback = opts.onFinish || null;
    active = true;
    playing = false;

    const overlay = document.getElementById("rhythm-overlay");
    const setup = document.getElementById("rhythm-setup");
    const stage = document.getElementById("rhythm-play-stage");
    const title = document.getElementById("rhythm-mode-title");
    const trackSel = document.getElementById("rhythm-track-select");

    if (title) {
      title.textContent = mode === "piano"
        ? "Treino no Piano · 1.º Direito (5 Pistas)"
        : mode === "pinkstreet"
          ? "Atuação DJ · Clube Pink Street (5 Pistas)"
          : "Concerto na Discoteca «Elecuente» (5 Pistas)";
    }

    if (trackSel && window.AudioEngine) {
      const list = window.AudioEngine.getPlaylist();
      trackSel.innerHTML = list.map((t, i) => `<option value="${i}">${t.title} (${t.bpm} BPM)</option>`).join("");
      trackSel.value = String(selectedTrackIdx < list.length ? selectedTrackIdx : 0);
    }

    if (overlay) overlay.classList.add("active");
    if (setup) setup.style.display = "block";
    if (stage) stage.classList.remove("active");
  }

  function close(cancelled = true) {
    active = false;
    playing = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (window.AudioEngine) window.AudioEngine.stopMusic("rhythm");
    const overlay = document.getElementById("rhythm-overlay");
    if (overlay) overlay.classList.remove("active");
    if (cancelled && onFinishCallback) {
      onFinishCallback({ completed: false, cancelled: true, score, combo: maxCombo, mode });
    }
  }

  function buildChart(bpm, diffKey) {
    const cfg = DIFFS[diffKey] || DIFFS.media;
    const step = 60 / (bpm || 108);
    const out = [];
    let t = 2.0;
    let seed = 1337 + bpm * 17;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    let lastLane = -1;
    while (t < cfg.duration) {
      if (rnd() < cfg.density) {
        let lane = Math.floor(rnd() * 5);
        if (lane === lastLane) lane = (lane + 1) % 5;
        lastLane = lane;
        out.push({ time: t, lane, hit: false, missed: false });
        // Acorde ocasional em Difícil
        if (diffKey === "dificil" && rnd() < 0.22) {
          out.push({ time: t, lane: (lane + 2) % 5, hit: false, missed: false });
        }
      }
      t += step * (diffKey === "dificil" ? 0.5 : 0.75);
    }
    return out;
  }

  function startShow() {
    const diffEl = document.getElementById("rhythm-diff-select");
    const trackEl = document.getElementById("rhythm-track-select");
    difficulty = diffEl ? diffEl.value : "media";
    selectedTrackIdx = trackEl ? Number(trackEl.value) : 0;

    const track = window.AudioEngine ? window.AudioEngine.playTrack(selectedTrackIdx, "rhythm") : { bpm: 108, title: "Demo" };
    notes = buildChart(track ? track.bpm : 108, difficulty);

    score = 0;
    combo = 0;
    maxCombo = 0;
    hits = 0;
    misses = 0;
    crowdCount = mode === "elecuente" ? 9 : 1;
    feedbackText = "PREPARA-TE! TECLAS D · F · G · J · K";
    feedbackColor = "#f2b705";
    feedbackTimer = 1.6;
    if (onCrowdChange) onCrowdChange(crowdCount);

    document.getElementById("rhythm-setup").style.display = "none";
    document.getElementById("rhythm-play-stage").classList.add("active");

    startTime = performance.now() / 1000;
    playing = true;
    loop();
  }

  function handleKeyDown(code) {
    if (!active || !playing) return false;
    if (code === "Escape") {
      close(true);
      return true;
    }
    const laneIdx = LANES.findIndex(l => l.key === code);
    if (laneIdx === -1) return false;

    flashLane[laneIdx] = 1.0;
    const now = performance.now() / 1000 - startTime;
    const win = DIFFS[difficulty].window;

    let best = null;
    let bestErr = 999;
    for (const n of notes) {
      if (n.hit || n.missed || n.lane !== laneIdx) continue;
      const err = Math.abs(n.time - now);
      if (err <= win && err < bestErr) {
        best = n;
        bestErr = err;
      }
    }

    if (best) {
      best.hit = true;
      hits++;
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      const signedErr = now - best.time; // <0 = cedo, >0 = tarde
      const perfect = bestErr < win * 0.45;
      score += (perfect ? 120 : 75) + Math.min(80, combo * 5);
      feedbackText = perfect ? "PERFEITO!" : (signedErr < 0 ? "CEDO" : "TARDE");
      feedbackColor = perfect ? "#2ed573" : "#f2b705";
      feedbackTimer = 0.55;
      if (mode === "piano" && window.AudioEngine) window.AudioEngine.playPianoNote(laneIdx);
      if (mode === "elecuente" && combo % 3 === 0 && crowdCount < 22) {
        crowdCount++;
        if (onCrowdChange) onCrowdChange(crowdCount);
      }
    } else {
      combo = 0;
      misses++;
      feedbackText = "FALHASTE";
      feedbackColor = "#ff4757";
      feedbackTimer = 0.55;
      if (window.AudioEngine) window.AudioEngine.playMissNote();
      if (mode === "elecuente" && crowdCount > 1) {
        crowdCount--;
        if (onCrowdChange) onCrowdChange(crowdCount);
      }
    }
    return true;
  }

  function loop() {
    if (!playing) return;
    const canvas = document.getElementById("rhythm-canvas");
    if (!canvas) return;
    if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    }
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const now = performance.now() / 1000 - startTime;
    const cfg = DIFFS[difficulty];
    const lead = 1.65 / cfg.speed * 0.55;

    ctx.clearRect(0, 0, w, h);

    // Perspetiva da pista de 5 faixas musicais
    const topW = w * 0.36;
    const botW = w * 0.86;
    const topY = h * 0.08;
    const hitY = h * 0.84;
    const botY = h * 0.96;

    // Fundo da pista
    ctx.fillStyle = "rgba(10, 12, 20, 0.92)";
    ctx.beginPath();
    ctx.moveTo((w - topW) / 2, topY);
    ctx.lineTo((w + topW) / 2, topY);
    ctx.lineTo((w + botW) / 2, botY);
    ctx.lineTo((w - botW) / 2, botY);
    ctx.closePath();
    ctx.fill();

    // Brilho vertical da pista ao premir cada tecla (Mapeamento Natural Teclado -> Pista)
    for (let i = 0; i < 5; i++) {
      if (flashLane[i] <= 0.04) continue;
      const f0 = i / 5, f1 = (i + 1) / 5;
      const tx0 = (w - topW) / 2 + topW * f0, tx1 = (w - topW) / 2 + topW * f1;
      const bx0 = (w - botW) / 2 + botW * f0, bx1 = (w - botW) / 2 + botW * f1;
      ctx.save();
      ctx.globalAlpha = flashLane[i] * 0.24;
      ctx.fillStyle = LANES[i].color;
      ctx.beginPath();
      ctx.moveTo(tx0, topY);
      ctx.lineTo(tx1, topY);
      ctx.lineTo(bx1, botY);
      ctx.lineTo(bx0, botY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Divisórias das 5 pistas
    for (let i = 0; i <= 5; i++) {
      const f = i / 5;
      const x1 = (w - topW) / 2 + topW * f;
      const x2 = (w - botW) / 2 + botW * f;
      ctx.strokeStyle = i === 0 || i === 5 ? "rgba(242,183,5,0.55)" : "rgba(255,255,255,0.16)";
      ctx.lineWidth = i === 0 || i === 5 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x1, topY);
      ctx.lineTo(x2, botY);
      ctx.stroke();
    }

    // Linha de acerto (Hit Line)
    const hitFrac = (hitY - topY) / (botY - topY);
    const hitW = topW + (botW - topW) * hitFrac;
    const hitLeft = (w - hitW) / 2;

    for (let i = 0; i < 5; i++) {
      const cx = hitLeft + hitW * ((i + 0.5) / 5);
      const r = hitW / 12.5;
      if (flashLane[i] > 0) flashLane[i] = Math.max(0, flashLane[i] - 0.08);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, hitY, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fillStyle = flashLane[i] > 0.05 ? LANES[i].color : "rgba(20,22,30,0.9)";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = LANES[i].color;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "14px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(LANES[i].label, cx, hitY + 1);
      ctx.restore();
    }

    // Notas a descer
    let remaining = 0;
    for (const n of notes) {
      if (n.hit || n.missed) continue;
      const dt = n.time - now;
      if (dt < -cfg.window) {
        n.missed = true;
        misses++;
        combo = 0;
        if (mode === "elecuente" && crowdCount > 1) {
          crowdCount--;
          if (onCrowdChange) onCrowdChange(crowdCount);
        }
        continue;
      }
      remaining++;
      if (dt > lead) continue;
      const p = 1 - dt / lead; // 0 topo -> 1 hitY
      const persp = p * p * 0.65 + p * 0.35;
      const y = topY + (hitY - topY) * persp;
      const spanW = topW + (hitW - topW) * persp;
      const left = (w - spanW) / 2;
      const cx = left + spanW * ((n.lane + 0.5) / 5);
      const rad = (spanW / 13.5);

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, y, rad, rad * 0.54, 0, 0, Math.PI * 2);
      ctx.fillStyle = LANES[n.lane].color;
      ctx.shadowColor = LANES[n.lane].color;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, y - rad * 0.1, rad * 0.45, rad * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fill();
      ctx.restore();
    }

    // Feedback
    if (feedbackTimer > 0) {
      feedbackTimer -= 0.016;
      ctx.save();
      ctx.fillStyle = feedbackColor;
      ctx.font = "22px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(feedbackText, w / 2, h * 0.34);
      ctx.restore();
    }

    // Atualizar barra HUD
    const scEl = document.getElementById("rhythm-score");
    const cbEl = document.getElementById("rhythm-combo");
    const crEl = document.getElementById("rhythm-crowd");
    const tmEl = document.getElementById("rhythm-time");
    if (scEl) scEl.textContent = `Pontos: ${score}`;
    if (cbEl) cbEl.textContent = `Combo: x${combo}`;
    if (crEl) crEl.textContent = mode === "elecuente" ? `Público na Pista: ${crowdCount}/22` : `Modo Treino · Piano`;
    if (tmEl) tmEl.textContent = `${Math.max(0, Math.ceil(cfg.duration - now))}s`;

    if (now >= cfg.duration + 1.2 || (remaining === 0 && now > 3)) {
      playing = false;
      active = false;
      if (window.AudioEngine) window.AudioEngine.stopMusic("rhythm");
      const overlay = document.getElementById("rhythm-overlay");
      if (overlay) overlay.classList.remove("active");
      if (onFinishCallback) {
        onFinishCallback({
          completed: true,
          cancelled: false,
          score,
          hits,
          misses,
          maxCombo,
          crowdCount,
          mode
        });
      }
      return;
    }

    rafId = requestAnimationFrame(loop);
  }

  function previewTrack() {
    const trackEl = document.getElementById("rhythm-track-select");
    if (trackEl && window.AudioEngine) {
      window.AudioEngine.playTrack(Number(trackEl.value), "rhythm");
    }
  }

  return {
    open,
    close,
    startShow,
    previewTrack,
    handleKeyDown,
    isActive: () => active
  };
})();
