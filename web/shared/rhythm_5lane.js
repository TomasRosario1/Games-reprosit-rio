/* ============================================================================
   MOTOR MUSICAL DE 5 PISTAS (CONCERTO NA ELECUENTE + TREINO NO PIANO)
   - 3 Dificuldades oficiais: Fácil · Médio · Extrime
   - Velocidade de queda 100% LINEAR e CONSTANTE (nunca muda ao clicar nas teclas!)
   - Sincronização real com o relógio do áudio + deteção de batidas/melodia da faixa
   - Sistema de músicas desbloqueáveis: completar a música anterior desbloqueia a próxima!
   Teclas: F (Vermelho), G (Âmbar), H (Verde), J (Azul-ciano), K (Magenta)
   ============================================================================ */
window.Rhythm5Lane = (() => {
  const LANES = [
    { key: "KeyF", label: "F", color: "#EF4444" },
    { key: "KeyG", label: "G", color: "#F59E0B" },
    { key: "KeyH", label: "H", color: "#22C55E" },
    { key: "KeyJ", label: "J", color: "#0EA5E9" },
    { key: "KeyK", label: "K", color: "#C04CFD" }
  ];

  // Velocidade constante fixa + duração rigorosa: mínimo 1:00 (60s), máximo no mais difícil 2:30 (150s)!
  const MIN_SONG_DURATION = 60;
  const MAX_IDLE_MISSED_NOTES = 5; // Se deixar passar 5 notas seguidas sem premir nenhuma tecla (parou de tocar), o concerto para!
  const DIFFS = {
    facil: {
      name: "Fácil",
      lead: 2.05,
      minGap: 0.56,
      thresholdMult: 1.52,
      chordChance: 0.0,
      window: 0.160,
      minDuration: 60,
      maxDuration: 90
    },
    medio: {
      name: "Médio",
      lead: 1.62,
      minGap: 0.31,
      thresholdMult: 1.28,
      chordChance: 0.08,
      window: 0.125,
      minDuration: 60,
      maxDuration: 120
    },
    extrime: {
      name: "Extrime",
      lead: 1.22,
      minGap: 0.155,
      thresholdMult: 1.08,
      chordChance: 0.28,
      window: 0.095,
      minDuration: 60,
      maxDuration: 150
    }
  };

  function clampConcertDuration(rawDur, diffKey) {
    const cfg = DIFFS[diffKey] || DIFFS.medio;
    const minD = Math.max(MIN_SONG_DURATION, cfg.minDuration || MIN_SONG_DURATION);
    const maxD = Math.max(minD, cfg.maxDuration || 150);
    const safeRaw = (Number.isFinite(rawDur) && rawDur > 5) ? rawDur : minD;
    return Math.max(minD, Math.min(maxD, safeRaw));
  }

  // Cache de análise áudio por URL para arranque instantâneo em repetições
  const analysisCache = new Map();

  let active = false;
  let playing = false;
  let loadingChart = false;
  let mode = "piano"; // "piano" | "elecuente"
  let difficulty = "medio";
  let selectedTrackIdx = 0;

  let notes = [];
  let songDuration = 60;
  let rawAudioDuration = 60;
  let needsAudioLoop = false;
  let idleMissedStreak = 0;
  let clockTime = 0;
  let lastFrameTs = 0;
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

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function formatTrackTitle(track, idx) {
    const num = String(idx + 1).padStart(2, "0");
    let raw = String(track.title || `Faixa ${num}`).replace(/\s+FINAL\b/gi, "").trim();
    const parts = raw.split(/\s+—\s+/);
    const keepLower = new Set(["na", "da", "de", "do", "no", "dos", "das", "nos", "nas", "e", "em"]);
    const fmtSegment = (seg) => seg.split(/\s+/).map((w, wi) => {
      if (!w || w.startsWith("(") || /^\d/.test(w)) return w;
      if (/^bpm\b/i.test(w)) return w.toUpperCase();
      const low = w.toLowerCase();
      if (wi > 0 && keepLower.has(low)) return low;
      return low.charAt(0).toUpperCase() + low.slice(1);
    }).join(" ");
    let clean = parts.map(fmtSegment).join(" — ");
    if (!/\(\d+\s*BPM\)/i.test(clean) && track.bpm) {
      clean = `${clean} (${track.bpm} BPM)`;
    }
    return `${num}. ${clean}`;
  }

  function refreshTrackSelector() {
    const trackSel = document.getElementById("rhythm-track-select");
    const unlockInfo = document.getElementById("rhythm-unlock-info");
    const progressBar = document.getElementById("rhythm-progress-bar");
    if (!trackSel || !window.AudioEngine) return;
    const list = window.AudioEngine.getPlaylist();
    const albumTracks = list.filter(t => t.source !== "MP3 Local");
    const totalAlbum = Math.max(1, albumTracks.length);
    const unlockedCount = Math.min(totalAlbum, window.AudioEngine.getUnlockedCount ? window.AudioEngine.getUnlockedCount() : list.length);

    trackSel.innerHTML = list.map((t, i) => {
      const unlocked = window.AudioEngine.isTrackUnlocked ? window.AudioEngine.isTrackUnlocked(i) : true;
      const formatted = formatTrackTitle(t, i);
      const label = unlocked ? formatted : `🔒 ${formatted}`;
      return `<option value="${i}" ${unlocked ? "" : "disabled"}>${label}</option>`;
    }).join("");

    // Garantir que a opção selecionada está desbloqueada
    if (!window.AudioEngine.isTrackUnlocked || !window.AudioEngine.isTrackUnlocked(selectedTrackIdx)) {
      selectedTrackIdx = Math.max(0, unlockedCount - 1);
    }
    trackSel.value = String(selectedTrackIdx < list.length ? selectedTrackIdx : 0);

    if (unlockInfo) {
      unlockInfo.textContent = `Progresso: ${unlockedCount}/${totalAlbum}`;
    }
    if (progressBar) {
      progressBar.innerHTML = Array.from({ length: totalAlbum }, (_, idx) =>
        `<span class="rhythm-progress-seg${idx < unlockedCount ? " filled" : ""}"></span>`
      ).join("");
    }
  }

  function open(opts = {}) {
    mode = opts.mode || "piano";
    onCrowdChange = opts.onCrowdChange || null;
    onFinishCallback = opts.onFinish || null;
    active = true;
    playing = false;
    loadingChart = false;
    if (window.AudioEngine) window.AudioEngine.stopMusic();

    if (document.pointerLockElement && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (_) {}
    }

    const overlay = document.getElementById("rhythm-overlay");
    const setup = document.getElementById("rhythm-setup");
    const stage = document.getElementById("rhythm-play-stage");
    const title = document.getElementById("rhythm-mode-title");

    if (title) {
      title.textContent = mode === "piano"
        ? "TREINO NO PIANO"
        : "CONCERTO NA ELECUENTE";
    }

    refreshTrackSelector();

    const startBtn = document.getElementById("rhythm-start-btn");
    if (startBtn) {
      startBtn.disabled = false;
      startBtn.innerHTML = '<span class="rhythm-ico">▶</span> COMEÇAR ATUAÇÃO';
    }

    if (overlay) {
      overlay.classList.add("active");
      overlay.classList.remove("playing");
    }
    if (setup) setup.style.display = "flex";
    if (stage) stage.classList.remove("active");
  }

  function close(cancelled = true, reasonMsg = null) {
    active = false;
    playing = false;
    loadingChart = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (window.AudioEngine) {
      if (window.AudioEngine.setMusicLoop) window.AudioEngine.setMusicLoop(false);
      window.AudioEngine.stopMusic();
    }
    const overlay = document.getElementById("rhythm-overlay");
    if (overlay) {
      overlay.classList.remove("active");
      overlay.classList.remove("playing");
    }
    if (reasonMsg && window.UIShell) {
      window.UIShell.showFeedback(reasonMsg, "warn", true);
    }
    if (cancelled && onFinishCallback) {
      onFinishCallback({ completed: false, cancelled: true, score, combo: maxCombo, mode });
    }
  }

  // ---------- ANÁLISE REAL DE ONSETS & BRILHO ESPECTRAL DA MÚSICA (ACOMPANHA O RITMO REAL!) ----------
  async function analyzeTrackAudio(url) {
    if (analysisCache.has(url)) return analysisCache.get(url);
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const arrBuf = await res.arrayBuffer();
      const actx = window.AudioEngine?.getAudioContext
        ? window.AudioEngine.getAudioContext()
        : new (window.AudioContext || window.webkitAudioContext)();
      const audioBuf = await actx.decodeAudioData(arrBuf.slice(0));
      const ch0 = audioBuf.getChannelData(0);
      const ch1 = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : null;
      const sr = audioBuf.sampleRate;
      const dur = audioBuf.duration;

      // Janelas de 35ms (~28.5 frames/segundo) — mede energia RMS + taxa de cruzamentos por zero (grave vs agudo!)
      const hop = Math.max(256, Math.floor(sr * 0.035));
      const frames = Math.floor(ch0.length / hop);
      const energies = new Float32Array(frames);
      const zcrs = new Float32Array(frames);

      for (let f = 0; f < frames; f++) {
        const start = f * hop;
        let sumSq = 0;
        let zc = 0;
        let prev = ch0[start];
        for (let i = 0; i < hop; i++) {
          const s = ch1 ? 0.5 * (ch0[start + i] + ch1[start + i]) : ch0[start + i];
          sumSq += s * s;
          if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) zc++;
          prev = s;
        }
        energies[f] = Math.sqrt(sumSq / hop);
        zcrs[f] = zc / hop;
      }

      // Calcular fluxo positivo de energia (onsets musicais reais!) e média móvel local
      const flux = new Float32Array(frames);
      for (let f = 1; f < frames; f++) {
        flux[f] = Math.max(0, energies[f] - energies[f - 1] * 0.88);
      }

      const rawPeaks = [];
      const winRadius = 18; // ~0.63s de contexto local
      for (let f = 3; f < frames - 3; f++) {
        const cur = flux[f];
        if (cur < 0.009) continue;
        // Máximo local em ±2 frames
        if (cur < flux[f - 1] || cur < flux[f + 1] || cur < flux[f - 2] || cur < flux[f + 2]) continue;
        const a = Math.max(0, f - winRadius), b = Math.min(frames - 1, f + winRadius);
        let avg = 0;
        for (let k = a; k <= b; k++) avg += flux[k];
        avg /= (b - a + 1);
        const ratio = cur / (avg + 0.004);
        if (ratio >= 1.04) {
          rawPeaks.push({
            time: (f * hop) / sr,
            strength: ratio,
            energy: energies[f],
            bright: zcrs[f] // ~0.02 (grave/kick) até ~0.25 (agudo/melodia/pratos)
          });
        }
      }

      const out = { duration: dur, peaks: rawPeaks };
      analysisCache.set(url, out);
      return out;
    } catch (_) {
      return null;
    }
  }

  function buildChartFromAnalysis(analysis, bpm, diffKey) {
    const cfg = DIFFS[diffKey] || DIFFS.medio;
    const out = [];
    const safeBpm = Math.max(65, Math.min(185, bpm || 120));
    const beatDur = 60 / safeBpm;

    if (analysis && analysis.peaks && analysis.peaks.length >= 12) {
      const rawDur = Math.max(10, analysis.duration || 60);
      const targetDur = clampConcertDuration(rawDur, diffKey);
      const cycles = Math.max(1, Math.ceil(targetDur / rawDur));
      let lastTime = 1.25;
      let lastLane = 2;
      let stepCounter = 0;

      for (let cyc = 0; cyc < cycles; cyc++) {
        const offset = cyc * rawDur;
        for (let i = 0; i < analysis.peaks.length; i++) {
          const pk = analysis.peaks[i];
          const tNote = pk.time + offset;
          if (tNote < 1.35 || tNote > targetDur - 0.85) continue;
          if (pk.strength < cfg.thresholdMult) continue;
          if (tNote - lastTime < cfg.minGap) continue;

          // Mapear brilho espectral real (grave -> esquerda D/F, voz/caixa -> G, melodia/agudo -> J/K)
          const bNorm = Math.max(0, Math.min(0.999, (pk.bright - 0.025) / 0.16));
          let lane = Math.floor(bNorm * 5);
          if (lane === lastLane && (stepCounter % 2 === 1)) {
            lane = (lane + (pk.strength > 1.7 ? 2 : 1)) % 5;
          }
          lastLane = lane;
          lastTime = tNote;
          stepCounter++;

          out.push({ time: tNote, lane, hit: false, missed: false });

          // Acorde de 2 notas em picos fortes (Médio raro, Extrime frequente!)
          if (cfg.chordChance > 0 && pk.strength >= cfg.thresholdMult * 1.32 && ((stepCounter * 7) % 100) / 100 < cfg.chordChance) {
            const lane2 = (lane + (lane <= 2 ? 2 : -2) + 5) % 5;
            out.push({ time: tNote, lane: lane2, hit: false, missed: false });
          }
        }
      }

      if (out.length >= 10) {
        return { notes: out, duration: targetDur, rawDuration: rawDur };
      }
    }

    // Fallback determinístico ao BPM exato da faixa (sempre entre 1:00 e maxDuration da dificuldade!)
    const rawFallback = window.AudioEngine?.getMusicDuration?.() || 90;
    const fallbackDur = clampConcertDuration(rawFallback, diffKey);
    const step = diffKey === "extrime" ? beatDur * 0.5 : (diffKey === "medio" ? beatDur : beatDur * 1.5);
    let t = 1.6;
    let lane = 0;
    let idx = 0;
    const pattern = [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 4, 2];
    while (t < fallbackDur - 1.0) {
      lane = pattern[idx % pattern.length];
      out.push({ time: t, lane, hit: false, missed: false });
      if (diffKey === "extrime" && idx % 4 === 0) {
        out.push({ time: t, lane: (lane + 2) % 5, hit: false, missed: false });
      }
      t += step;
      idx++;
    }
    return { notes: out, duration: fallbackDur, rawDuration: Math.max(10, rawFallback) };
  }

  async function startShow() {
    if (loadingChart || playing) return;
    const diffEl = document.getElementById("rhythm-diff-select");
    const trackEl = document.getElementById("rhythm-track-select");
    const startBtn = document.getElementById("rhythm-start-btn");

    difficulty = (diffEl && DIFFS[diffEl.value]) ? diffEl.value : "medio";
    selectedTrackIdx = trackEl ? Number(trackEl.value) : 0;

    if (window.AudioEngine && window.AudioEngine.isTrackUnlocked && !window.AudioEngine.isTrackUnlocked(selectedTrackIdx)) {
      if (window.UIShell) window.UIShell.showFeedback("🔒 Completa a música anterior para desbloquear esta!", "warn", true);
      return;
    }

    const list = window.AudioEngine ? window.AudioEngine.getPlaylist() : [];
    const trackMeta = list[selectedTrackIdx] || { bpm: 120, title: "Demo", url: "" };

    loadingChart = true;
    if (startBtn) { startBtn.disabled = true; startBtn.textContent = "A sincronizar notas com a música..."; }

    const analysis = trackMeta.url ? await analyzeTrackAudio(trackMeta.url) : null;
    if (!active) { loadingChart = false; return; }

    const built = buildChartFromAnalysis(analysis, trackMeta.bpm, difficulty);
    notes = built.notes;
    songDuration = built.duration;
    rawAudioDuration = built.rawDuration || built.duration;
    needsAudioLoop = rawAudioDuration < (songDuration - 0.5);
    idleMissedStreak = 0;

    // Arrancar sempre do início 0.00s em modo rhythm (com loop apenas se a faixa tiver menos de 1:00!)
    const res = window.AudioEngine ? window.AudioEngine.playTrack(selectedTrackIdx, "rhythm", true) : trackMeta;
    if (res && res.locked) {
      loadingChart = false;
      if (startBtn) {
        startBtn.disabled = false;
        startBtn.innerHTML = '<span class="rhythm-ico">▶</span> COMEÇAR ATUAÇÃO';
      }
      return;
    }
    if (window.AudioEngine?.setMusicLoop) window.AudioEngine.setMusicLoop(needsAudioLoop);

    score = 0;
    combo = 0;
    maxCombo = 0;
    hits = 0;
    misses = 0;
    crowdCount = mode === "elecuente" ? 9 : 1;
    flashLane = [0, 0, 0, 0, 0];
    feedbackText = `${DIFFS[difficulty].name.toUpperCase()} · F · G · H · J · K`;
    feedbackColor = "#f2b705";
    feedbackTimer = 1.6;
    if (onCrowdChange) onCrowdChange(crowdCount);

    document.getElementById("rhythm-setup").style.display = "none";
    document.getElementById("rhythm-overlay")?.classList.add("playing");
    document.getElementById("rhythm-play-stage").classList.add("active");

    clockTime = 0;
    lastFrameTs = performance.now();
    loadingChart = false;
    playing = true;
    loop();
  }

  function handleKeyDown(code) {
    if (!active) return false;
    if (code === "Escape") {
      close(true);
      return true;
    }
    if (!playing) return false;
    const laneIdx = LANES.findIndex(l => l.key === code);
    if (laneIdx === -1) return false;

    // O jogador está ativamente a tocar -> zera contador de paragem!
    idleMissedStreak = 0;
    flashLane[laneIdx] = 1.0;
    const now = clockTime;
    const win = DIFFS[difficulty].window;

    let best = null;
    let bestErr = 999;
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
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
      const signedErr = now - best.time;
      const perfect = bestErr < win * 0.45;
      score += (perfect ? 120 : 75) + Math.min(80, combo * 5);
      feedbackText = perfect ? "PERFEITO!" : (signedErr < 0 ? "CEDO" : "TARDE");
      feedbackColor = perfect ? "#2ed573" : "#f2b705";
      feedbackTimer = 0.50;
      if (mode === "elecuente" && combo % 3 === 0 && crowdCount < 22) {
        crowdCount++;
        if (onCrowdChange) onCrowdChange(crowdCount);
      }
    } else {
      combo = 0;
      misses++;
      feedbackText = "FALHASTE";
      feedbackColor = "#ff4757";
      feedbackTimer = 0.45;
      if (window.AudioEngine) window.AudioEngine.playMissNote();
      if (mode === "elecuente" && crowdCount > 1) {
        crowdCount--;
        if (onCrowdChange) onCrowdChange(crowdCount);
      }
    }
    return true;
  }

  function loop(ts = performance.now()) {
    if (!playing) return;
    const canvas = document.getElementById("rhythm-canvas");
    if (!canvas) return;
    if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    }

    const frameDt = Math.min(0.05, Math.max(0.001, (ts - lastFrameTs) / 1000));
    lastFrameTs = ts;

    // Relógio 100% monotónico e suavemente sincronizado com a música real (respeitando [1:00 .. maxDuration]!)
    clockTime += frameDt;
    if (window.AudioEngine) {
      const audioT = window.AudioEngine.getMusicTime();
      const audioDur = window.AudioEngine.getMusicDuration();
      if (audioDur > 5) {
        rawAudioDuration = audioDur;
        needsAudioLoop = rawAudioDuration < (songDuration - 0.5);
        if (window.AudioEngine.setMusicLoop) window.AudioEngine.setMusicLoop(needsAudioLoop);
      }
      if (!needsAudioLoop && audioT > 0.05) {
        const drift = audioT - clockTime;
        if (Math.abs(drift) > 0.25) clockTime = audioT;
        else clockTime += drift * Math.min(1, frameDt * 8.0);
      }
    }

    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const now = clockTime;
    const cfg = DIFFS[difficulty];
    const lead = cfg.lead; // CONSTANTE fixa durante toda a atuação!

    ctx.clearRect(0, 0, w, h);

    const topW = w * 0.42;
    const botW = w * 0.86;
    const topY = h * 0.08;
    const hitY = h * 0.84;
    const botY = h * 0.96;

    // Fundo da pista
    ctx.fillStyle = "rgba(10, 12, 20, 0.94)";
    ctx.beginPath();
    ctx.moveTo((w - topW) / 2, topY);
    ctx.lineTo((w + topW) / 2, topY);
    ctx.lineTo((w + botW) / 2, botY);
    ctx.lineTo((w - botW) / 2, botY);
    ctx.closePath();
    ctx.fill();

    // Brilho vertical da pista ao premir cada tecla
    for (let i = 0; i < 5; i++) {
      if (flashLane[i] <= 0.03) continue;
      const f0 = i / 5, f1 = (i + 1) / 5;
      const tx0 = (w - topW) / 2 + topW * f0, tx1 = (w - topW) / 2 + topW * f1;
      const bx0 = (w - botW) / 2 + botW * f0, bx1 = (w - botW) / 2 + botW * f1;
      ctx.save();
      ctx.globalAlpha = flashLane[i] * 0.22;
      ctx.fillStyle = LANES[i].color;
      ctx.beginPath();
      ctx.moveTo(tx0, topY); ctx.lineTo(tx1, topY);
      ctx.lineTo(bx1, botY); ctx.lineTo(bx0, botY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Linhas divisórias das 5 pistas
    for (let i = 0; i <= 5; i++) {
      const f = i / 5;
      const x1 = (w - topW) / 2 + topW * f;
      const x2 = (w - botW) / 2 + botW * f;
      ctx.strokeStyle = i === 0 || i === 5 ? "rgba(242,183,5,0.58)" : "rgba(255,255,255,0.16)";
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
      if (flashLane[i] > 0) flashLane[i] = Math.max(0, flashLane[i] - frameDt * 5.2);
      ctx.beginPath();
      ctx.ellipse(cx, hitY, r, r * 0.54, 0, 0, Math.PI * 2);
      ctx.fillStyle = flashLane[i] > 0.05 ? LANES[i].color : "rgba(20,22,30,0.92)";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = LANES[i].color;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "14px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(LANES[i].label, cx, hitY + 1);
    }

    // Notas a descer com VELOCIDADE 100% LINEAR E CONSTANTE (sem shadowBlur pesado que travava frames!)
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      if (n.hit || n.missed) continue;
      const dtNote = n.time - now;
      if (dtNote < -cfg.window) {
        n.missed = true;
        misses++;
        combo = 0;
        idleMissedStreak++;
        if (mode === "elecuente" && crowdCount > 1) {
          crowdCount--;
          if (onCrowdChange) onCrowdChange(crowdCount);
        }
        // Se o jogador parou de tocar (deixou passar 5 notas seguidas sem premir nenhuma tecla), para o concerto e a música!
        if (idleMissedStreak >= MAX_IDLE_MISSED_NOTES) {
          close(true, "Paraste de tocar — concerto e música parados.");
          return;
        }
        continue;
      }
      if (dtNote > lead) continue;

      const p = 1 - dtNote / lead; // 0 no topo -> 1 na linha de acerto (100% linear = velocidade rigorosamente constante!)
      const y = topY + (hitY - topY) * p;
      const spanW = topW + (hitW - topW) * p;
      const left = (w - spanW) / 2;
      const cx = left + spanW * ((n.lane + 0.5) / 5);
      const rad = spanW / 13.5;

      // Aro externo suave (leve, 60 FPS estáveis!)
      ctx.beginPath();
      ctx.ellipse(cx, y, rad * 1.12, rad * 0.62, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(cx, y, rad, rad * 0.54, 0, 0, Math.PI * 2);
      ctx.fillStyle = LANES[n.lane].color;
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(cx, y - rad * 0.10, rad * 0.48, rad * 0.24, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.86)";
      ctx.fill();
    }

    // Feedback
    if (feedbackTimer > 0) {
      feedbackTimer -= frameDt;
      ctx.fillStyle = feedbackColor;
      ctx.font = "22px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(feedbackText, w / 2, h * 0.34);
    }

    // Barra HUD superior do modo 5 pistas
    const scEl = document.getElementById("rhythm-score");
    const cbEl = document.getElementById("rhythm-combo");
    const crEl = document.getElementById("rhythm-crowd");
    const tmEl = document.getElementById("rhythm-time");
    if (scEl) scEl.textContent = `Pontos: ${score}`;
    if (cbEl) cbEl.textContent = `Combo: x${combo}`;
    if (crEl) crEl.textContent = mode === "elecuente"
      ? `Público: ${crowdCount}/22 · ${cfg.name}`
      : `Piano · ${cfg.name}`;
    if (tmEl) tmEl.textContent = `${fmtTime(now)} / ${fmtTime(songDuration)}`;

    const audioEnded = (!needsAudioLoop && window.AudioEngine?.isMusicEnded) ? window.AudioEngine.isMusicEnded() : false;
    if (now >= songDuration || (audioEnded && now >= MIN_SONG_DURATION)) {
      playing = false;
      active = false;
      if (window.AudioEngine) {
        if (window.AudioEngine.setMusicLoop) window.AudioEngine.setMusicLoop(false);
        window.AudioEngine.stopMusic();
      }
      const overlay = document.getElementById("rhythm-overlay");
      if (overlay) {
        overlay.classList.remove("active");
        overlay.classList.remove("playing");
      }

      // Desbloquear automaticamente a música seguinte ao completar esta faixa do início ao fim!
      const unlockedTrack = window.AudioEngine?.unlockAfterCompleting
        ? window.AudioEngine.unlockAfterCompleting(selectedTrackIdx)
        : null;
      if (unlockedTrack && window.UIShell) {
        window.UIShell.showFeedback(`🔓 Nova música desbloqueada: ${unlockedTrack.title}!`, "ok", true);
        if (window.UIShell.renderPlaylistUI) window.UIShell.renderPlaylistUI();
      }

      if (onFinishCallback) {
        onFinishCallback({
          completed: true,
          cancelled: false,
          score,
          hits,
          misses,
          maxCombo,
          crowdCount,
          mode,
          difficulty,
          unlockedTrack
        });
      }
      return;
    }

    rafId = requestAnimationFrame(loop);
  }

  function previewTrack() {
    const trackEl = document.getElementById("rhythm-track-select");
    if (trackEl && window.AudioEngine) {
      const idx = Number(trackEl.value);
      if (window.AudioEngine.isTrackUnlocked && !window.AudioEngine.isTrackUnlocked(idx)) {
        if (window.UIShell) window.UIShell.showFeedback("🔒 Música bloqueada — completa a anterior primeiro!", "warn", true);
        return;
      }
      window.AudioEngine.playTrack(idx, "rhythm", true);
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
