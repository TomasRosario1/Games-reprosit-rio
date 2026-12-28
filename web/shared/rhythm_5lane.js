/* ============================================================================
   MOTOR MUSICAL DE 5 PISTAS (CONCERTO NO ELOCUENTE, MUSIC BOX & PIANO)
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

  // Velocidade constante fixa + duração rigorosa: 40 segundos por atuação!
  const MIN_SONG_DURATION = 40;
  const MAX_IDLE_MISSED_NOTES = 5; // Se deixar passar 5 notas seguidas sem premir nenhuma tecla (parou de tocar), o concerto para!
  const DIFFS = {
    facil: {
      name: "Fácil",
      lead: 2.05,
      minGap: 0.56,
      thresholdMult: 1.52,
      chordChance: 0.0,
      window: 0.160,
      minDuration: 40,
      maxDuration: 40
    },
    medio: {
      name: "Médio",
      lead: 1.62,
      minGap: 0.31,
      thresholdMult: 1.28,
      chordChance: 0.08,
      window: 0.125,
      minDuration: 40,
      maxDuration: 40
    },
    extrime: {
      name: "Difícil",
      lead: 1.22,
      minGap: 0.155,
      thresholdMult: 1.08,
      chordChance: 0.28,
      window: 0.095,
      minDuration: 40,
      maxDuration: 40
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
  let mode = "piano"; // "piano" | "musicbox" | "elecuente"
  let setupStep = "tracks"; // "tracks" | "diff"
  let difficulty = "medio";
  let lockedDifficulty = null;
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
  let performanceMeter = 58; // 0..100 (Vermelho <33, Amarelo 33..66, Verde >66)
  let currentBeatDur = 0.5;
  let beatOffset = 0; // Fase exata da 1.ª batida forte (partilhada 1:1 entre barras horizontais e notas!)
  let flashLane = [0, 0, 0, 0, 0];
  let feedbackText = "";
  let feedbackColor = "#ffffff";
  let feedbackTimer = 0;
  let rafId = null;
  let transitionToken = 0;
  let previewTimer = null;
  let previewPhaseTimer = null;
  let previewTrackIdx = -1;

  function stopSetlistPreview() {
    if (previewTimer) { clearTimeout(previewTimer); previewTimer = null; }
    if (previewPhaseTimer) { clearTimeout(previewPhaseTimer); previewPhaseTimer = null; }
    previewTrackIdx = -1;
    if (window.AudioEngine?.stopMusic) window.AudioEngine.stopMusic("preview");
  }

  function startSetlistPreview(idx) {
    if (!window.AudioEngine || !window.AudioEngine.playTrackPreview) return;
    if (window.AudioEngine.isTrackUnlocked && !window.AudioEngine.isTrackUnlocked(idx)) return;
    if (previewTimer) { clearTimeout(previewTimer); previewTimer = null; }
    if (previewPhaseTimer) { clearTimeout(previewPhaseTimer); previewPhaseTimer = null; }
    previewTrackIdx = idx;

    const runCycle = () => {
      if (!active || playing || loadingChart || setupStep !== "tracks" || previewTrackIdx !== idx) return;
      window.AudioEngine.playTrackPreview(idx, 0.24);
      previewTimer = setTimeout(() => {
        if (!active || playing || loadingChart || setupStep !== "tracks" || previewTrackIdx !== idx) return;
        if (window.AudioEngine.pausePreview) window.AudioEngine.pausePreview();
        previewPhaseTimer = setTimeout(runCycle, 30000);
      }, 30000);
    };
    runCycle();
  }

  // Camada 2 isolada: Cena 3D + Câmara fixa dedicada (HighwayCamera) com depth buffer limpo!
  const HW_LEN = 14.8;
  const LANE_SPACING = 1.08;
  let hwScene = null;
  let hwCamera = null;
  let hwFretBars = [];
  let hwMeasureMat = null;
  let hwBeatMat = null;
  let hwLaneFlashes = [];
  let hwReceptors = [];
  let hwNotePool = [];
  let hwLaneMats = [];

  function makeKeyCapTex(THREE, letter, hex) {
    const c = document.createElement("canvas");
    c.width = 96; c.height = 96;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 96, 96);
    ctx.fillStyle = "rgba(12, 16, 26, 0.85)";
    ctx.beginPath(); ctx.arc(48, 48, 36, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hex; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    const s = String(letter || "");
    ctx.font = s.length > 1 ? "bold 30px Helvetica, Arial, sans-serif" : "bold 44px Helvetica, Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(s, 48, 50);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function ensureHighway3D() {
    if (hwScene || !window.THREE) return;
    const THREE = window.THREE;
    hwScene = new THREE.Scene();
    hwCamera = new THREE.PerspectiveCamera(42, 4 / 3, 0.1, 60);
    hwCamera.position.set(0, 4.75, 6.15);
    hwCamera.lookAt(0, 0.10, -3.10);

    // Iluminação dedicada da pista (independente da iluminação do cenário 3D!)
    hwScene.add(new THREE.AmbientLight(0xffffff, 0.72));
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.88);
    keyLight.position.set(2.5, 9.0, 5.5);
    hwScene.add(keyLight);

    // Base da pista 3D inclinada (semitransparente escura) + trilhos metálicos laterais
    const deckGeo = new THREE.PlaneGeometry(5.55, 18.2);
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x0d121d,
      roughness: 0.75,
      metalness: 0.25,
      transparent: true,
      opacity: 0.88
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.rotation.x = -Math.PI * 0.5;
    deck.position.set(0, 0, -6.9);
    hwScene.add(deck);

    const railMat = new THREE.MeshStandardMaterial({ color: 0xd4a024, roughness: 0.35, metalness: 0.75 });
    const railGeo = new THREE.BoxGeometry(0.11, 0.14, 18.2);
    [-2.78, 2.78].forEach(rx => {
      const r = new THREE.Mesh(railGeo, railMat);
      r.position.set(rx, 0.07, -6.9);
      hwScene.add(r);
    });

    // 4 divisórias interiores das 5 pistas
    const divMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 });
    const divGeo = new THREE.BoxGeometry(0.03, 0.02, 18.0);
    for (let i = 1; i < 5; i++) {
      const div = new THREE.Mesh(divGeo, divMat);
      div.position.set((i - 2.5) * LANE_SPACING, 0.015, -6.9);
      hwScene.add(div);
    }

    // 16 barras horizontais (compasso 4/4 mais forte + batidas intermédias) presas à mesma grelha das notas!
    hwMeasureMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.52 });
    hwBeatMat = new THREE.MeshBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.24 });
    const fretGeo = new THREE.BoxGeometry(5.44, 0.02, 0.065);
    hwFretBars = [];
    for (let i = 0; i < 16; i++) {
      const fb = new THREE.Mesh(fretGeo, hwBeatMat);
      fb.visible = false;
      hwScene.add(fb);
      hwFretBars.push(fb);
    }

    // 5 feixes de brilho por pista + 5 recetores 3D na linha de acerto (z = 0)
    hwLaneFlashes = [];
    hwReceptors = [];
    hwLaneMats = [];
    const flashGeo = new THREE.PlaneGeometry(LANE_SPACING - 0.08, 17.8);
    const ringOuterGeo = new THREE.CylinderGeometry(0.45, 0.48, 0.08, 20);
    const ringCoreGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.10, 18);
    const keyPlaneGeo = new THREE.PlaneGeometry(0.74, 0.74);

    for (let i = 0; i < 5; i++) {
      const lx = (i - 2) * LANE_SPACING;
      const col = new THREE.Color(LANES[i].color);
      hwLaneMats.push(new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.25 }));

      const fMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.0, depthWrite: false });
      const fMesh = new THREE.Mesh(flashGeo, fMat);
      fMesh.rotation.x = -Math.PI * 0.5;
      fMesh.position.set(lx, 0.025, -6.9);
      hwScene.add(fMesh);
      hwLaneFlashes.push(fMesh);

      const recGroup = new THREE.Group();
      recGroup.position.set(lx, 0.05, 0);
      const outer = new THREE.Mesh(ringOuterGeo, new THREE.MeshStandardMaterial({
        color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.5
      }));
      recGroup.add(outer);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x10141e, emissive: col, emissiveIntensity: 0.08, roughness: 0.5
      });
      const core = new THREE.Mesh(ringCoreGeo, coreMat);
      core.position.y = 0.01;
      recGroup.add(core);
      const lbl = new THREE.Mesh(keyPlaneGeo, new THREE.MeshBasicMaterial({
        map: makeKeyCapTex(THREE, LANES[i].label, LANES[i].color),
        transparent: true,
        depthWrite: false
      }));
      lbl.rotation.x = -Math.PI * 0.5;
      lbl.position.y = 0.075;
      recGroup.add(lbl);
      hwScene.add(recGroup);
      hwReceptors.push({ group: recGroup, outer, coreMat, lblMesh: lbl });
    }
    hwLastLabelMode = "";
    syncInputLabels();

    // Pool de 64 notas 3D em disco chanfrado com tampo branco (zero GC durante a música!)
    const baseGeo = new THREE.CylinderGeometry(0.45, 0.48, 0.06, 18);
    const bodyGeo = new THREE.CylinderGeometry(0.38, 0.44, 0.17, 18);
    const capGeo  = new THREE.CylinderGeometry(0.21, 0.24, 0.07, 16);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.85 });
    const capMat  = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.2 });

    hwNotePool = [];
    for (let i = 0; i < 64; i++) {
      const ng = new THREE.Group();
      ng.visible = false;
      const b = new THREE.Mesh(baseGeo, baseMat); b.position.y = 0.03; ng.add(b);
      const m = new THREE.Mesh(bodyGeo, hwLaneMats[0]); m.position.y = 0.12; ng.add(m);
      const c = new THREE.Mesh(capGeo, capMat); c.position.y = 0.22; ng.add(c);
      hwScene.add(ng);
      hwNotePool.push({ group: ng, body: m });
    }
  }

  let hwLastLabelMode = "";
  function syncInputLabels() {
    if (!hwReceptors.length || !window.THREE) return;
    const gs = window.UIShell?.getGamepadState?.();
    const modeKey = (gs && gs.connected) ? `${gs.family}:${gs.layout}` : "kbm";
    if (modeKey === hwLastLabelMode) return;
    hwLastLabelMode = modeKey;
    const labels = (gs && gs.connected && gs.map && Array.isArray(gs.map.lanes) && gs.map.lanes.length === 5)
      ? gs.map.lanes
      : LANES.map(l => l.label);
    for (let i = 0; i < hwReceptors.length && i < 5; i++) {
      const m = hwReceptors[i].lblMesh;
      if (!m || !m.material) continue;
      const oldMap = m.material.map;
      m.material.map = makeKeyCapTex(window.THREE, labels[i], LANES[i].color);
      m.material.needsUpdate = true;
      if (oldMap && typeof oldMap.dispose === "function") oldMap.dispose();
    }
  }

  function renderHighway3D(renderer) {
    if (!active || !playing || !renderer) return;
    ensureHighway3D();
    if (!hwScene || !hwCamera) return;

    const dom = renderer.domElement;
    if (dom && dom.width > 0 && dom.height > 0) {
      const asp = dom.width / dom.height;
      if (Math.abs(hwCamera.aspect - asp) > 0.002) {
        hwCamera.aspect = asp;
        hwCamera.updateProjectionMatrix();
      }
    }

    const cfg = DIFFS[difficulty] || DIFFS.medio;
    const lead = cfg.lead;
    const now = clockTime;

    // 1. Barras horizontais (Compasso 4/4 + Batidas) com a MESMA fórmula matemática das notas (z = -(dt / lead) * HW_LEN)!
    const firstBeat = Math.floor((now - beatOffset) / currentBeatDur) - 1;
    let barSlot = 0;
    for (let k = firstBeat; k < firstBeat + 18 && barSlot < hwFretBars.length; k++) {
      const tBar = beatOffset + k * currentBeatDur;
      const dtBar = tBar - now;
      const z = -(dtBar / lead) * HW_LEN;
      if (z < -15.8 || z > 1.9) continue;
      const fb = hwFretBars[barSlot++];
      const isMeasure = (((k % 4) + 4) % 4) === 0;
      fb.visible = true;
      fb.position.set(0, 0.018, z);
      fb.material = isMeasure ? hwMeasureMat : hwBeatMat;
      fb.scale.set(1, 1, isMeasure ? 1.85 : 1.0);
    }
    for (let i = barSlot; i < hwFretBars.length; i++) {
      hwFretBars[i].visible = false;
    }

    // 2. Recetores e brilho das pistas
    for (let i = 0; i < 5; i++) {
      const fl = flashLane[i];
      hwLaneFlashes[i].material.opacity = fl * 0.26;
      hwReceptors[i].coreMat.emissiveIntensity = 0.08 + fl * 1.15;
      hwReceptors[i].group.position.y = 0.05 - fl * 0.03;
      const sc = 1.0 + fl * 0.08;
      hwReceptors[i].group.scale.set(sc, 1.0, sc);
    }

    // 3. Notas 3D ativas na janela [now - window .. now + lead]
    let poolIdx = 0;
    for (let i = 0; i < notes.length && poolIdx < hwNotePool.length; i++) {
      const n = notes[i];
      if (n.hit || n.missed) continue;
      const dtNote = n.time - now;
      if (dtNote > lead || dtNote < -cfg.window) continue;
      const p = 1 - dtNote / lead; // 0 no fundo -> 1 na linha de acerto (z = 0)
      const z = -(1 - p) * HW_LEN;
      const slot = hwNotePool[poolIdx++];
      slot.group.visible = true;
      slot.group.position.set((n.lane - 2) * LANE_SPACING, 0.02, z);
      slot.body.material = hwLaneMats[n.lane];
    }
    for (let i = poolIdx; i < hwNotePool.length; i++) {
      hwNotePool[i].group.visible = false;
    }

    renderer.render(hwScene, hwCamera);
  }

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

  function selectTrack(idx) {
    if (!window.AudioEngine) return false;
    const list = window.AudioEngine.getPlaylist();
    if (idx < 0 || idx >= list.length) return false;
    const unlocked = window.AudioEngine.isTrackUnlocked ? window.AudioEngine.isTrackUnlocked(idx) : true;
    if (!unlocked) {
      if (window.UIShell) window.UIShell.showFeedback("🔒 Completa a música anterior para desbloquear esta!", "warn", true);
      return false;
    }
    selectedTrackIdx = idx;
    const trackSel = document.getElementById("rhythm-track-select");
    if (trackSel) trackSel.value = String(idx);
    document.querySelectorAll("#rhythm-notebook-list .rhythm-note-row").forEach(row => {
      const isSel = Number(row.dataset.idx) === idx;
      row.classList.toggle("selected", isSel);
      row.setAttribute("aria-selected", isSel ? "true" : "false");
      if (isSel) {
        try { row.scrollIntoView({ block: "nearest" }); } catch (_) {}
      }
    });
    const trackMeta = list[idx];
    const diffTrackEl = document.getElementById("rhythm-diff-track-name");
    if (diffTrackEl && trackMeta) diffTrackEl.textContent = formatTrackTitle(trackMeta, idx);
    return true;
  }

  function refreshTrackSelector() {
    const notebookList = document.getElementById("rhythm-notebook-list");
    const trackSel = document.getElementById("rhythm-track-select");
    if (!window.AudioEngine) return;
    const list = window.AudioEngine.getPlaylist();
    const unlockedCount = window.AudioEngine.getUnlockedCount ? window.AudioEngine.getUnlockedCount() : list.length;

    if (!window.AudioEngine.isTrackUnlocked || !window.AudioEngine.isTrackUnlocked(selectedTrackIdx)) {
      selectedTrackIdx = Math.max(0, unlockedCount - 1);
    }
    if (trackSel) trackSel.value = String(selectedTrackIdx < list.length ? selectedTrackIdx : 0);

    if (notebookList) {
      notebookList.innerHTML = list.map((t, i) => {
        const unlocked = window.AudioEngine.isTrackUnlocked ? window.AudioEngine.isTrackUnlocked(i) : true;
        const isSel = i === selectedTrackIdx;
        const cleanTitle = formatTrackTitle(t, i).replace(/^\d+\.\s*/, "").replace(/\s*\(\d+\s*BPM\)\s*$/i, "");
        return `<button type="button" class="rhythm-note-row${isSel ? " selected" : ""}${unlocked ? "" : " locked"}" data-idx="${i}" role="option" aria-selected="${isSel ? "true" : "false"}"><span class="rhythm-note-title">${cleanTitle}</span></button>`;
      }).join("");

      notebookList.querySelectorAll(".rhythm-note-row").forEach(row => {
        row.addEventListener("mouseenter", () => {
          const i = Number(row.dataset.idx);
          if (i !== selectedTrackIdx && selectTrack(i)) {
            startSetlistPreview(i);
          }
        });
        row.addEventListener("click", () => {
          const i = Number(row.dataset.idx);
          if (selectTrack(i)) {
            window.AudioEngine?.playUiClick?.();
            goToDifficultyStep();
          }
        });
      });
    }
  }

  function goToTrackStep() {
    setupStep = "tracks";
    document.getElementById("rhythm-step-tracks")?.classList.add("active");
    document.getElementById("rhythm-step-diff")?.classList.remove("active");
    startSetlistPreview(selectedTrackIdx);
  }

  function goToDifficultyStep() {
    setupStep = "diff";
    document.getElementById("rhythm-step-tracks")?.classList.remove("active");
    document.getElementById("rhythm-step-diff")?.classList.add("active");
  }

  function setDifficulty(diffKey) {
    const key = lockedDifficulty || (DIFFS[diffKey] ? diffKey : "medio");
    difficulty = key;
    const hiddenDiff = document.getElementById("rhythm-diff-select");
    if (hiddenDiff) hiddenDiff.value = key;
    document.querySelectorAll("#rhythm-setup .rhythm-diff-btn").forEach(b => {
      const on = b.dataset.diff === key;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.disabled = !!(lockedDifficulty && !on);
      b.style.opacity = (lockedDifficulty && !on) ? "0.32" : "";
      b.style.pointerEvents = (lockedDifficulty && !on) ? "none" : "";
    });
  }

  function open(opts = {}) {
    mode = opts.mode || "piano";
    lockedDifficulty = (opts.lockedDifficulty && DIFFS[opts.lockedDifficulty]) ? opts.lockedDifficulty : null;
    onCrowdChange = opts.onCrowdChange || null;
    onFinishCallback = opts.onFinish || null;
    active = true;
    playing = false;
    loadingChart = false;
    transitionToken++;
    if (window.AudioEngine) window.AudioEngine.stopMusic();
    window.UIShell?.closeShop?.(true);
    if (window.UIShell?.isPaused?.()) window.UIShell.setPause(false);
    document.body.classList.add("rhythm-active");

    if (document.pointerLockElement && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (_) {}
    }

    const overlay = document.getElementById("rhythm-overlay");
    const setup = document.getElementById("rhythm-setup");
    const stage = document.getElementById("rhythm-play-stage");
    const title = document.getElementById("rhythm-mode-title");
    if (title) {
      title.textContent = mode === "musicbox"
        ? "Setlist · Music Box (Modo Fácil)"
        : (mode === "elecuente" ? "Setlist · Elocuente 2.º Piso VIP" : "Setlist");
    }

    refreshTrackSelector();
    setDifficulty(lockedDifficulty || difficulty || "medio");
    goToTrackStep();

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
    transitionToken++;
    stopSetlistPreview();
    active = false;
    playing = false;
    loadingChart = false;
    if (window.StickerLoader) window.StickerLoader.hide(true);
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
    document.body.classList.remove("rhythm-active");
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

  function estimateBeatOffset(peaks, beatDur) {
    if (!peaks || peaks.length < 6 || !beatDur) return 0;
    let bestOff = 0;
    let bestScore = -1;
    const steps = 32;
    for (let s = 0; s < steps; s++) {
      const off = (s / steps) * beatDur;
      let sc = 0;
      for (let i = 0; i < peaks.length; i++) {
        const p = peaks[i];
        const rel = ((p.time - off) % beatDur + beatDur) % beatDur;
        const dist = Math.min(rel, beatDur - rel);
        if (dist < beatDur * 0.14) {
          sc += p.strength * (1 - dist / (beatDur * 0.14));
        }
      }
      if (sc > bestScore) {
        bestScore = sc;
        bestOff = off;
      }
    }
    return bestOff;
  }

  function buildChartFromAnalysis(analysis, bpm, diffKey) {
    const cfg = DIFFS[diffKey] || DIFFS.medio;
    const out = [];
    const safeBpm = Math.max(65, Math.min(185, bpm || 120));
    const beatDur = 60 / safeBpm;
    const detectedOffset = (analysis && analysis.peaks) ? estimateBeatOffset(analysis.peaks, beatDur) : 0;

    if (analysis && analysis.peaks && analysis.peaks.length >= 12) {
      const rawDur = Math.max(10, analysis.duration || 60);
      const targetDur = clampConcertDuration(rawDur, diffKey);
      const cycles = Math.max(1, Math.ceil(targetDur / rawDur));
      const seenSlots = new Set();
      let lastTime = 2.4;
      let lastLane = 2;
      let stepCounter = 0;

      for (let cyc = 0; cyc < cycles; cyc++) {
        const offset = cyc * rawDur;
        for (let i = 0; i < analysis.peaks.length; i++) {
          const pk = analysis.peaks[i];
          const rawT = pk.time + offset;
          // Início calmo (3.2s de respiração inicial) + rampa progressiva suave para atuação de 40s!
          if (rawT < 3.2 || rawT > targetDur - 0.85) continue;
          const ramp = Math.min(1, Math.max(0, (rawT - 3.2) / 18.0));
          const effThreshold = cfg.thresholdMult * (1.28 - 0.28 * ramp);
          const effMinGap = cfg.minGap * (2.35 - 1.35 * ramp);
          if (pk.strength < effThreshold) continue;

          // Quantização estrita à grelha das barras horizontais (Fácil e início de Médio = 100% em cima da barra!)
          const subdiv = (diffKey === "facil" || rawT < 14.0) ? 1 : (diffKey === "medio" ? 2 : 4);
          const gridStep = beatDur / subdiv;
          const gridIdx = Math.round((rawT - detectedOffset) / gridStep);
          const tNote = detectedOffset + gridIdx * gridStep;
          if (tNote < 3.2 || tNote > targetDur - 0.85) continue;
          if (tNote - lastTime < effMinGap - 0.015) continue;

          // Nos primeiros 10s privilegia pistas centrais (G/H/J), abrindo depois para as 5 pistas (F..K)
          const bNorm = Math.max(0, Math.min(0.999, (pk.bright - 0.025) / 0.16));
          let lane = tNote < 10.0 ? (1 + Math.floor(bNorm * 3)) : Math.floor(bNorm * 5);
          if (lane === lastLane && (stepCounter % 2 === 1)) {
            lane = tNote < 10.0 ? (1 + ((lane) % 3)) : ((lane + (pk.strength > 1.7 ? 2 : 1)) % 5);
          }
          const slotKey = `${gridIdx}_${lane}`;
          if (seenSlots.has(slotKey)) continue;
          seenSlots.add(slotKey);
          lastLane = lane;
          lastTime = tNote;
          stepCounter++;

          out.push({ time: tNote, lane, hit: false, missed: false });

          // Acordes de 2 notas apenas após 12s (rampa progressiva de intensidade dentro dos 40s!)
          const effChord = tNote < 12.0 ? 0 : cfg.chordChance * Math.min(1, (tNote - 12.0) / 14.0);
          if (effChord > 0 && pk.strength >= cfg.thresholdMult * 1.32 && ((stepCounter * 7) % 100) / 100 < effChord) {
            const lane2 = (lane + (lane <= 2 ? 2 : -2) + 5) % 5;
            seenSlots.add(`${gridIdx}_${lane2}`);
            out.push({ time: tNote, lane: lane2, hit: false, missed: false });
          }
        }
      }

      if (out.length >= 10) {
        return { notes: out, duration: targetDur, rawDuration: rawDur, beatOffset: detectedOffset };
      }
    }

    // Fallback determinístico ao BPM exato 100% preso às barras horizontais!
    const rawFallback = window.AudioEngine?.getMusicDuration?.() || 90;
    const fallbackDur = clampConcertDuration(rawFallback, diffKey);
    let beatIdx = Math.ceil(3.2 / beatDur);
    let lane = 2;
    let idx = 0;
    const introPattern = [1, 2, 3, 2, 1, 3];
    const pattern = [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 4, 2];
    while (beatIdx * beatDur < fallbackDur - 1.0) {
      const t = beatIdx * beatDur;
      const ramp = Math.min(1, Math.max(0, (t - 3.2) / 28.0));
      lane = t < 10.0 ? introPattern[idx % introPattern.length] : pattern[idx % pattern.length];
      out.push({ time: t, lane, hit: false, missed: false });
      if (t >= 18.0 && diffKey === "extrime" && idx % 4 === 0) {
        out.push({ time: t, lane: (lane + 2) % 5, hit: false, missed: false });
      }
      const beatJump = diffKey === "extrime" ? (ramp > 0.5 ? 0.5 : 1) : (diffKey === "medio" ? (ramp > 0.35 ? 1 : 2) : 2);
      beatIdx += beatJump;
      idx++;
    }
    return { notes: out, duration: fallbackDur, rawDuration: Math.max(10, rawFallback), beatOffset: 0 };
  }

  async function startShow() {
    if (loadingChart || playing) return;
    const diffEl = document.getElementById("rhythm-diff-select");
    const trackEl = document.getElementById("rhythm-track-select");
    const startBtn = document.getElementById("rhythm-start-btn");

    difficulty = lockedDifficulty || ((diffEl && DIFFS[diffEl.value]) ? diffEl.value : "medio");
    selectedTrackIdx = trackEl ? Number(trackEl.value) : 0;

    if (window.AudioEngine && window.AudioEngine.isTrackUnlocked && !window.AudioEngine.isTrackUnlocked(selectedTrackIdx)) {
      if (window.UIShell) window.UIShell.showFeedback("🔒 Completa a música anterior para desbloquear esta!", "warn", true);
      return;
    }

    const list = window.AudioEngine ? window.AudioEngine.getPlaylist() : [];
    const trackMeta = list[selectedTrackIdx] || { bpm: 120, title: "Demo", url: "" };

    // Desbloqueia o AudioContext sincronamente no clique antes de aguardar o ecrã de carregamento
    stopSetlistPreview();
    if (window.AudioEngine && window.AudioEngine.ensureInit) {
      window.AudioEngine.ensureInit();
    }

    loadingChart = true;
    transitionToken++;
    const myTok = transitionToken;
    if (startBtn) { startBtn.disabled = true; startBtn.textContent = "A sincronizar notas com a música..."; }

    let stickerReady = false;
    if (window.StickerLoader) {
      window.StickerLoader.show({
        mode,
        reset: true,
        status: mode === "piano"
          ? "A carregar música no Piano..."
          : (mode === "musicbox" ? "A carregar estreia no Music Box (Modo Fácil)..." : "A carregar festa VIP no Elocuente..."),
        subtitle: trackMeta.title || "«Ódio Puro no Meu Peito»"
      });
      stickerReady = true;
    }

    const analysis = trackMeta.url ? await analyzeTrackAudio(trackMeta.url) : null;
    if (!active || myTok !== transitionToken) { loadingChart = false; return; }

    const built = buildChartFromAnalysis(analysis, trackMeta.bpm, difficulty);

    // Espera 3 segundos completos APÓS o carregamento terminar
    if (stickerReady && window.StickerLoader?.holdAfterLoad) {
      const ok = await window.StickerLoader.holdAfterLoad(3000);
      if (!ok || !active || myTok !== transitionToken) { loadingChart = false; return; }
    }
    notes = built.notes;
    songDuration = built.duration;
    rawAudioDuration = built.rawDuration || built.duration;
    beatOffset = built.beatOffset || 0;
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
    performanceMeter = 58;
    currentBeatDur = 60 / Math.max(65, Math.min(185, trackMeta.bpm || 120));
    crowdCount = mode === "elecuente" ? 9 : 1;
    flashLane = [0, 0, 0, 0, 0];
    feedbackText = "PREPARE-SE...";
    feedbackColor = "#FACC15";
    feedbackTimer = 2.4;
    if (onCrowdChange) onCrowdChange(crowdCount);
    ensureHighway3D();
    syncInputLabels();

    document.getElementById("rhythm-overlay")?.classList.add("active");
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
    if (window.StickerLoader && window.StickerLoader.isVisible()) return true;
    if (!playing) {
      if (loadingChart) return true;
      if (setupStep === "tracks") {
        const list = window.AudioEngine ? window.AudioEngine.getPlaylist() : [];
        if (code === "ArrowDown" || code === "KeyS") {
          for (let i = selectedTrackIdx + 1; i < list.length; i++) {
            if (selectTrack(i)) { window.AudioEngine?.playUiClick?.(); startSetlistPreview(i); break; }
          }
          return true;
        }
        if (code === "ArrowUp" || code === "KeyW") {
          for (let i = selectedTrackIdx - 1; i >= 0; i--) {
            if (selectTrack(i)) { window.AudioEngine?.playUiClick?.(); startSetlistPreview(i); break; }
          }
          return true;
        }
        if (code === "Backspace") { close(true); return true; }
        if (code === "Enter") { goToDifficultyStep(); return true; }
      } else if (setupStep === "diff") {
        const order = ["facil", "medio", "extrime"];
        const curIdx = Math.max(0, order.indexOf(difficulty));
        if (code === "ArrowDown" || code === "KeyS" || code === "ArrowRight" || code === "KeyD") {
          setDifficulty(order[(curIdx + 1) % order.length]);
          window.AudioEngine?.playUiClick?.();
          return true;
        }
        if (code === "ArrowUp" || code === "KeyW" || code === "ArrowLeft" || code === "KeyA") {
          setDifficulty(order[(curIdx + order.length - 1) % order.length]);
          window.AudioEngine?.playUiClick?.();
          return true;
        }
        if (code === "Backspace") { goToTrackStep(); return true; }
        if (code === "Enter") { startShow(); return true; }
      }
      return false;
    }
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
      const mult = Math.min(4, 1 + Math.floor(combo / 10));
      score += ((perfect ? 120 : 75) + Math.min(80, combo * 5)) * mult;
      performanceMeter = Math.min(100, performanceMeter + (perfect ? 4.5 : 3.0));
      feedbackText = perfect ? "PERFEITO!" : (signedErr < 0 ? "CEDO" : "TARDE");
      feedbackColor = perfect ? "#22C55E" : "#FACC15";
      feedbackTimer = 0.55;
      if (mode === "elecuente" && combo % 3 === 0 && crowdCount < 22) {
        crowdCount++;
        if (onCrowdChange) onCrowdChange(crowdCount);
      }
    } else {
      combo = 0;
      misses++;
      performanceMeter = Math.max(0, performanceMeter - 6.5);
      feedbackText = "FALHASTE";
      feedbackColor = "#EF4444";
      feedbackTimer = 0.48;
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

    const now = clockTime;
    const cfg = DIFFS[difficulty];
    for (let i = 0; i < 5; i++) {
      if (flashLane[i] > 0) flashLane[i] = Math.max(0, flashLane[i] - frameDt * 5.2);
    }

    // Verificar notas perdidas
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      if (n.hit || n.missed) continue;
      if (n.time - now < -cfg.window) {
        n.missed = true;
        misses++;
        combo = 0;
        idleMissedStreak++;
        performanceMeter = Math.max(0, performanceMeter - 7.0);
        if (mode === "elecuente" && crowdCount > 1) {
          crowdCount--;
          if (onCrowdChange) onCrowdChange(crowdCount);
        }
        if (idleMissedStreak >= MAX_IDLE_MISSED_NOTES) {
          close(true, "Paraste de tocar — concerto e música parados.");
          return;
        }
      }
    }

    // Camada 3 — HUD 2D (Topo): Pontuação/Combo (Inferior Esquerdo), Desempenho (Inferior Direito), Feedback e Tempo
    const fbEl = document.getElementById("rhythm-feedback-banner");
    if (fbEl) {
      if (feedbackTimer > 0) {
        feedbackTimer -= frameDt;
        fbEl.textContent = feedbackText;
        fbEl.style.color = feedbackColor;
        fbEl.style.opacity = String(Math.min(1, feedbackTimer * 2.5));
      } else {
        fbEl.style.opacity = "0";
      }
    }

    const mult = Math.min(4, 1 + Math.floor(combo / 10));
    const dgEl = document.getElementById("rhythm-score-digits");
    const mlEl = document.getElementById("rhythm-mult-badge");
    const cbEl = document.getElementById("rhythm-combo-text");
    const ndEl = document.getElementById("rhythm-meter-needle");
    const mdEl = document.getElementById("rhythm-mode-badge");
    const tmEl = document.getElementById("rhythm-time");
    if (dgEl) dgEl.textContent = String(score).padStart(6, "0");
    if (mlEl) mlEl.textContent = `${mult}x`;
    if (cbEl) cbEl.textContent = `COMBO x${combo}`;
    if (ndEl) ndEl.style.left = `${Math.max(4, Math.min(96, performanceMeter))}%`;
    if (mdEl) mdEl.textContent = mode === "elecuente"
      ? `ELOCUENTE · ${cfg.name.toUpperCase()} · PÚBLICO ${crowdCount}/22`
      : (mode === "musicbox" ? `MUSIC BOX · ${cfg.name.toUpperCase()}` : `PIANO · ${cfg.name.toUpperCase()}`);
    if (tmEl) tmEl.textContent = `${fmtTime(now)} / ${fmtTime(songDuration)}`;

    const audioEnded = (!needsAudioLoop && window.AudioEngine?.isMusicEnded) ? window.AudioEngine.isMusicEnded() : false;
    if (now >= songDuration || (audioEnded && now >= MIN_SONG_DURATION)) {
      playing = false;
      active = false;
      if (window.AudioEngine) {
        if ((mode === "musicbox" || mode === "elecuente") && window.AudioEngine.handoffRhythmToClub) {
          window.AudioEngine.handoffRhythmToClub(mode);
        } else {
          if (window.AudioEngine.setMusicLoop) window.AudioEngine.setMusicLoop(false);
          window.AudioEngine.stopMusic();
        }
      }
      const overlay = document.getElementById("rhythm-overlay");
      if (overlay) {
        overlay.classList.remove("active");
        overlay.classList.remove("playing");
      }
      document.body.classList.remove("rhythm-active");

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
    selectTrack,
    goToTrackStep,
    goToDifficultyStep,
    setDifficulty,
    previewTrack,
    handleKeyDown,
    syncInputLabels,
    renderHighway3D,
    isActive: () => active,
    isPlaying: () => active && playing,
    getMode: () => mode
  };
})();
