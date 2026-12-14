/* ============================================================================
   AUDIO ENGINE — PLAYLIST REAL (.OGG/.MP3), INDEXEDDB, SOM ESPACIAL, SFX urbano
   ============================================================================ */
window.AudioEngine = (() => {
  const DB_NAME = "AlbumExperimentalAudioDB";
  const STORE_NAME = "tracks";
  const UNLOCK_STORAGE_KEY = "album_unlocked_tracks_v1";

  let unlockedAlbumCount = 1; // Apenas a 1.ª música começa desbloqueada; completar cada música desbloqueia a seguinte!
  try {
    const savedUnlock = parseInt(localStorage.getItem(UNLOCK_STORAGE_KEY) || "1", 10);
    if (!Number.isNaN(savedUnlock) && savedUnlock >= 1) unlockedAlbumCount = savedUnlock;
  } catch (_) {}

  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let ambientGain = null;
  let sfxGain = null;
  let analyser = null;
  let freqData = null;

  let musicEl = null;
  let ambientEl = null;
  let musicSrcNode = null;
  let ambientSrcNode = null;

  let engineOsc = null;
  let engineOsc2 = null;
  let engineFilter = null;
  let engineGain = null;
  let skidOsc = null;
  let skidOscGain = null;
  let tireNoiseGain = null;
  let tireFilter = null;
  let noiseBufShared = null;

  let playlist = [];
  let currentTrackIdx = 0;
  let initialized = false;
  let masterVol = 0.72;
  let musicVolScale = 0.85;
  let sfxVolScale = 0.90;
  let clubBoost = 0;
  let musicSource = "none"; // "none" | "rhythm" | "club" | "manual"
  let activeClubId = null;
  let clubStopTimer = null;
  let clubMutedUntilExit = false;

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveLocalTrackToDB(name, blob) {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).add({ name, blob, bpm: 112 });
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  async function loadSavedTracksFromDB() {
    try {
      const db = await openDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } catch (_) {
      return [];
    }
  }

  async function loadPlaylist() {
    playlist = [];
    try {
      const res = await fetch("../musicas/playlist.json");
      if (res.ok) {
        const items = await res.json();
        items.forEach(item => {
          playlist.push({
            title: item.title,
            url: "../musicas/" + item.file,
            bpm: item.bpm || 108,
            source: "Pasta /musicas"
          });
        });
      }
    } catch (_) {}

    const saved = await loadSavedTracksFromDB();
    saved.forEach(row => {
      if (row.blob) {
        playlist.push({
          title: row.name,
          url: URL.createObjectURL(row.blob),
          bpm: row.bpm || 112,
          source: "MP3 Local"
        });
      }
    });

    if (playlist.length === 0) {
      playlist.push({ title: "Ódio Puro — Demo 01", url: "../musicas/demo_1.ogg", bpm: 96, source: "Base" });
    }
    return playlist;
  }

  function ensureInit() {
    if (initialized) {
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
      return;
    }
    initialized = true;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = masterVol;
    masterGain.connect(ctx.destination);

    musicGain = ctx.createGain();
    musicGain.gain.value = 0.0001;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    freqData = new Uint8Array(analyser.frequencyBinCount);
    musicGain.connect(analyser);
    analyser.connect(masterGain);

    ambientGain = ctx.createGain();
    ambientGain.gain.value = 0.24;
    ambientGain.connect(masterGain);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.72 * sfxVolScale;
    sfxGain.connect(masterGain);

    musicEl = new Audio();
    musicEl.crossOrigin = "anonymous";
    musicEl.loop = false;
    musicEl.addEventListener("ended", () => {
      if (musicSource === "manual") {
        musicEl.currentTime = 0;
        musicEl.play().catch(() => {});
      }
      // Em modo "rhythm": se musicEl.loop estiver ativo (faixas < 60s), repete sozinho até 1:00;
      // caso contrário, termina naturalmente para concluir a atuação e silenciar!
    });
    musicSrcNode = ctx.createMediaElementSource(musicEl);
    musicSrcNode.connect(musicGain);

    ambientEl = new Audio("../musicas/city.ogg");
    ambientEl.crossOrigin = "anonymous";
    ambientEl.loop = true;
    ambientSrcNode = ctx.createMediaElementSource(ambientEl);
    ambientSrcNode.connect(ambientGain);
    ambientEl.play().catch(() => {});

    // Motor automóvel realista (2 osciladores + filtro dinâmico por RPM e dano!)
    engineOsc = ctx.createOscillator();
    engineOsc.type = "sawtooth";
    engineOsc.frequency.value = 48;
    engineOsc2 = ctx.createOscillator();
    engineOsc2.type = "triangle";
    engineOsc2.frequency.value = 96;
    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 260;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0001;
    engineOsc.connect(engineFilter);
    engineOsc2.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(sfxGain);
    engineOsc.start();
    engineOsc2.start();

    // Chiar de pneus em derrapagem (skid) + ruído de asfalto
    const bufLen = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.08 * white) / 1.08;
      data[i] = lastOut * 2.8;
    }
    noiseBufShared = noiseBuf;
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;
    tireFilter = ctx.createBiquadFilter();
    tireFilter.type = "bandpass";
    tireFilter.frequency.value = 1350;
    tireFilter.Q.value = 4.5;
    tireNoiseGain = ctx.createGain();
    tireNoiseGain.gain.value = 0.0001;
    noiseSrc.connect(tireFilter);
    tireFilter.connect(tireNoiseGain);
    tireNoiseGain.connect(sfxGain);
    noiseSrc.start();

    skidOsc = ctx.createOscillator();
    skidOsc.type = "triangle";
    skidOsc.frequency.value = 980;
    skidOscGain = ctx.createGain();
    skidOscGain.gain.value = 0.0001;
    skidOsc.connect(skidOscGain);
    skidOscGain.connect(sfxGain);
    skidOsc.start();
  }

  function isTrackUnlocked(idx) {
    const t = playlist[idx];
    if (!t) return false;
    if (t.source === "MP3 Local") return true;
    return idx < unlockedAlbumCount;
  }

  function unlockAfterCompleting(completedIdx) {
    const albumCount = playlist.filter(t => t.source !== "MP3 Local").length;
    if (completedIdx + 1 >= unlockedAlbumCount && completedIdx + 1 < albumCount) {
      unlockedAlbumCount = completedIdx + 2;
      try { localStorage.setItem(UNLOCK_STORAGE_KEY, String(unlockedAlbumCount)); } catch (_) {}
      return playlist[completedIdx + 1] || null;
    }
    return null;
  }

  function getMusicTime() {
    if (!musicEl) return 0;
    return Number.isFinite(musicEl.currentTime) ? musicEl.currentTime : 0;
  }

  function getMusicDuration() {
    if (!musicEl) return 0;
    return (Number.isFinite(musicEl.duration) && musicEl.duration > 0) ? musicEl.duration : 0;
  }

  function isMusicEnded() {
    return !!(musicEl && musicEl.ended);
  }

  function playTrack(idx = 0, source = "manual", restart = false) {
    ensureInit();
    if (!playlist.length) return null;
    const normIdx = ((idx % playlist.length) + playlist.length) % playlist.length;
    if (!isTrackUnlocked(normIdx)) {
      return { locked: true, track: playlist[normIdx] };
    }
    if (clubStopTimer) {
      clearTimeout(clubStopTimer);
      clubStopTimer = null;
    }
    musicSource = source || "manual";
    if (musicSource !== "club") {
      activeClubId = null;
      clubMutedUntilExit = false;
    }
    currentTrackIdx = normIdx;
    const t = playlist[currentTrackIdx];
    const targetUrl = new URL(t.url, window.location.href).href;
    if (musicEl.src !== targetUrl) {
      musicEl.src = t.url;
    } else if (restart || musicSource === "rhythm") {
      try { musicEl.currentTime = 0; } catch (_) {}
    }
    if (musicGain && ctx) {
      const targetVol = (musicSource === "rhythm" ? 0.78 : (musicSource === "club" ? 0.75 : 0.65)) * musicVolScale;
      musicGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.10);
    }
    musicEl.play().catch(() => {});
    return t;
  }

  function setMusicLoop(enabled) {
    if (musicEl) musicEl.loop = !!enabled;
  }

  function playTrackPreview(idx = 0, vol = 0.24) {
    ensureInit();
    if (!playlist.length) return null;
    const normIdx = ((idx % playlist.length) + playlist.length) % playlist.length;
    if (!isTrackUnlocked(normIdx)) return { locked: true, track: playlist[normIdx] };
    if (clubStopTimer) {
      clearTimeout(clubStopTimer);
      clubStopTimer = null;
    }
    const prevIdx = currentTrackIdx;
    musicSource = "preview";
    activeClubId = null;
    clubMutedUntilExit = false;
    currentTrackIdx = normIdx;
    const t = playlist[currentTrackIdx];
    const targetUrl = new URL(t.url, window.location.href).href;
    if (musicEl.src !== targetUrl || prevIdx !== normIdx) {
      musicEl.src = t.url;
      try { musicEl.currentTime = 0; } catch (_) {}
    }
    musicEl.loop = true;
    if (musicGain && ctx) {
      musicGain.gain.setTargetAtTime(Math.max(0.03, Math.min(0.45, vol)) * musicVolScale, ctx.currentTime, 0.22);
    }
    musicEl.play().catch(() => {});
    return t;
  }

  function pausePreview() {
    if (musicSource !== "preview") return;
    if (musicGain && ctx) {
      musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
    }
    if (musicEl) {
      musicEl.pause();
    }
  }

  function stopMusic(sourceFilter = null) {
    if (sourceFilter && musicSource !== sourceFilter) return;
    if (clubStopTimer) {
      clearTimeout(clubStopTimer);
      clubStopTimer = null;
    }
    musicSource = "none";
    activeClubId = null;
    clubMutedUntilExit = true;
    if (musicGain && ctx) {
      musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.025);
    }
    if (musicEl) {
      musicEl.loop = false;
      musicEl.pause();
      try { musicEl.currentTime = 0; } catch (_) {}
    }
  }

  function isPlaying() {
    return !!(musicEl && !musicEl.paused && musicSource !== "none");
  }

  async function addLocalFiles(fileList) {
    const added = [];
    for (const file of fileList) {
      await saveLocalTrackToDB(file.name.replace(/\.[^.]+$/, ""), file);
      const item = {
        title: file.name.replace(/\.[^.]+$/, ""),
        url: URL.createObjectURL(file),
        bpm: 112,
        source: "MP3 Local"
      };
      playlist.push(item);
      added.push(item);
    }
    return added;
  }

  function playGearShift(dir = 1, gearNum = 2, throttle = 1) {
    if (!initialized || !ctx || !sfxGain) return;
    const now = ctx.currentTime;
    const load = Math.max(0.25, Math.min(1, Number(throttle) || 0.7));

    // 1. Clique/engate mecânico seco da caixa de velocidades
    const clunk = ctx.createOscillator();
    const clunkG = ctx.createGain();
    clunk.type = "triangle";
    if (dir > 0) {
      clunk.frequency.setValueAtTime(160 + gearNum * 8, now);
      clunk.frequency.exponentialRampToValueAtTime(64, now + 0.065);
    } else {
      clunk.frequency.setValueAtTime(115, now);
      clunk.frequency.exponentialRampToValueAtTime(165, now + 0.045);
      clunk.frequency.exponentialRampToValueAtTime(82, now + 0.11);
    }
    clunkG.gain.setValueAtTime(0.0001, now);
    clunkG.gain.linearRampToValueAtTime(0.11 * load, now + 0.008);
    clunkG.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    clunk.connect(clunkG);
    clunkG.connect(sfxGain);
    clunk.start(now);
    clunk.stop(now + 0.10);

    // 2. Alívio de admissão / escape suave ao trocar de mudança sob aceleração ("pff/burble")
    if (noiseBufShared && (dir > 0 ? load > 0.35 : true)) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBufShared;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = dir > 0 ? 2.6 : 3.4;
      bp.frequency.setValueAtTime(dir > 0 ? 520 : 280, now);
      bp.frequency.exponentialRampToValueAtTime(dir > 0 ? 175 : 140, now + 0.12);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime((dir > 0 ? 0.085 : 0.055) * load, now + 0.015);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(sfxGain);
      src.start(now);
      src.stop(now + 0.16);
    }
  }

  function updateVehicleSound(drivingSpeed, carTelemetry = null, extraTelemetry = null) {
    if (!initialized || !ctx) return;
    const now = ctx.currentTime;
    const isDriving = (drivingSpeed !== null && drivingSpeed !== undefined);

    if (!isDriving) {
      if (engineGain) engineGain.gain.setTargetAtTime(0.0001, now, 0.10);
      if (tireNoiseGain) tireNoiseGain.gain.setTargetAtTime(0.0001, now, 0.08);
      if (skidOscGain) skidOscGain.gain.setTargetAtTime(0.0001, now, 0.08);
      return;
    }

    // Compatível com ambos os formatos: (speed, telemetryObj) OU (speed, kindStr, telemetryObj)
    const telem = (carTelemetry && typeof carTelemetry === "object")
      ? carTelemetry
      : ((extraTelemetry && typeof extraTelemetry === "object") ? extraTelemetry : null);

    const sp = Math.abs(drivingSpeed);
    const rpm = (telem && telem.rpm !== undefined)
      ? Math.max(0.10, Math.min(1.0, telem.rpm))
      : Math.min(1.0, 0.16 + sp * 0.036);
    const skid = (telem && telem.skid !== undefined)
      ? Math.max(0, Math.min(1, telem.skid))
      : 0;
    const healthPct = (telem && telem.health !== undefined)
      ? Math.max(0, Math.min(100, telem.health))
      : 100;
    const sputter = !!(telem && telem.sputter);
    const shifting = !!(telem && telem.shifting);
    const throttle = (telem && telem.throttle !== undefined) ? Math.max(0, Math.min(1, telem.throttle)) : (sp > 0.5 ? 0.5 : 0);
    const downshiftBlip = !!(telem && telem.downshiftBlip);

    // Motor automóvel expressivo por RPM real, carga do acelerador e corte de embraiagem na troca de mudança!
    if (engineOsc && engineOsc2 && engineFilter && engineGain) {
      if (healthPct <= 0.5) {
        engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      } else {
        const dmgRough = healthPct < 60 ? ((60 - healthPct) / 60) : 0;
        const rattle = dmgRough > 0 ? Math.sin(now * (26 + dmgRough * 22)) * (6 + dmgRough * 12) : 0;
        const baseFreq = 34 + Math.pow(rpm, 1.18) * 144 + rattle;
        const freqTc = shifting ? 0.035 : 0.045;
        engineOsc.frequency.setTargetAtTime(Math.max(24, baseFreq), now, freqTc);
        engineOsc2.frequency.setTargetAtTime(Math.max(48, baseFreq * 1.99), now, freqTc);

        // Filtro abre com o pedal de acelerador e fecha bruscamente no corte da mudança!
        const loadOpen = shifting ? 0.12 : (downshiftBlip ? 0.85 : (0.28 + throttle * 0.72));
        const targetCutoff = 190 + rpm * (420 + loadOpen * 640) + dmgRough * 160;
        engineFilter.frequency.setTargetAtTime(targetCutoff, now, shifting ? 0.025 : 0.05);

        const baseGain = 0.055 + rpm * (0.085 + loadOpen * 0.055);
        const targetG = sputter ? 0.018 : (shifting ? baseGain * 0.56 : baseGain);
        engineGain.gain.setTargetAtTime(targetG, now, shifting ? 0.022 : 0.04);
      }
    }

    // Chiar de pneus em drift / travão de mão / derrapagem lateral
    if (tireNoiseGain && tireFilter && skidOsc && skidOscGain) {
      if (skid > 0.14) {
        const sk = Math.min(1, (skid - 0.14) / 0.86);
        tireFilter.frequency.setTargetAtTime(1150 + sk * 650 + sp * 14, now, 0.04);
        tireNoiseGain.gain.setTargetAtTime(sk * 0.19, now, 0.04);
        skidOsc.frequency.setTargetAtTime(840 + sk * 320 + Math.sin(now * 34) * 28, now, 0.04);
        skidOscGain.gain.setTargetAtTime(sk * 0.042, now, 0.04);
      } else {
        tireNoiseGain.gain.setTargetAtTime(0.0001, now, 0.06);
        skidOscGain.gain.setTargetAtTime(0.0001, now, 0.06);
      }
    }
  }

  function updateSpatial(playerPos, drivingSpeed, vehicleKind = "car") {
    if (!initialized || !ctx) return;
    const groundLevel = playerPos.y < 3.0;

    // Interiores reais da planta vetorial exata do PDF: Music Box (-28..-10, -36.1..-20.1), Elecuente (rodada 33.75°), Pensão Amor (-129..-16, 8..53)
    const dxMB = Math.max(0, -28.5 - playerPos.x, playerPos.x - (-9.5));
    const dzMB = Math.max(0, -36.5 - playerPos.z, playerPos.z - (-19.8));
    const edgeMB = groundLevel ? Math.hypot(dxMB, dzMB) : 999;

    const elDx = playerPos.x - 261.50, elDz = playerPos.z - (-20.27);
    const elLx = elDx * 0.83147 - elDz * 0.55557;
    const elLz = elDx * 0.55557 + elDz * 0.83147;
    const dxEL = Math.max(0, -24.5 - elLx, elLx - 4.5);
    const dzEL = Math.max(0, -14.5 - elLz, elLz - 14.5);
    const edgeEL = groundLevel ? Math.hypot(dxEL, dzEL) : 999;

    const dxPA = Math.max(0, -129.5 - playerPos.x, playerPos.x - (-15.5));
    const dzPA = Math.max(0, 8.0 - playerPos.z, playerPos.z - 53.0);
    const edgePA = groundLevel ? Math.hypot(dxPA, dzPA) : 999;

    const inMB = edgeMB === 0;
    const inEL = edgeEL === 0;
    const inPA = edgePA === 0;
    const minEdge = Math.min(edgeMB, edgeEL, edgePA);
    // A música das faixas SÓ toca quando o jogador está ativamente a tocar um concerto (ou manualmente em Músicas);
    // nunca arranca sozinha ao passar ou entrar em bares/clubes!
    clubBoost = 0;
    if (musicSource === "rhythm") {
      musicGain.gain.setTargetAtTime(0.76 * musicVolScale, ctx.currentTime, 0.08);
    } else if (musicSource === "manual") {
      musicGain.gain.setTargetAtTime(0.62 * musicVolScale, ctx.currentTime, 0.12);
    } else {
      musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
      if (musicEl && !musicEl.paused) {
        musicEl.pause();
      }
    }

    const indoors = (playerPos.y > 3.2) || inMB || inEL || inPA;
    ambientGain.gain.setTargetAtTime(indoors ? 0.05 : 0.26, ctx.currentTime, 0.25);

    updateVehicleSound(drivingSpeed, vehicleKind);
  }

  function getBassLevel() {
    if (!analyser || !freqData) return 0;
    analyser.getByteFrequencyData(freqData);
    let sum = 0;
    for (let i = 0; i < 8; i++) sum += freqData[i];
    return sum / (8 * 255);
  }

  function tone(freq, dur, type = "sine", vol = 0.22, slideTo = null) {
    ensureInit();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playPunch() {
    tone(145, 0.11, "triangle", 0.32, 42);
    tone(320, 0.06, "square", 0.12, 95);
  }

  function playHorn() {
    tone(370, 0.26, "sawtooth", 0.16);
    tone(466, 0.26, "sawtooth", 0.15);
  }

  function playCrash(intensity = 0.6) {
    ensureInit();
    if (!ctx || !sfxGain) return;
    const k = Math.max(0.2, Math.min(1.0, intensity));
    const now = ctx.currentTime;
    // Pancada grave da chapa + impacto seco
    tone(95 + k * 35, 0.18 + k * 0.14, "sawtooth", 0.24 * k, 28);
    tone(180 + k * 90, 0.14 + k * 0.10, "square", 0.15 * k, 46);
    // Ruído metálico filtrado (amolgadela)
    if (noiseBufShared) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBufShared;
      const flt = ctx.createBiquadFilter();
      flt.type = "bandpass";
      flt.frequency.value = 650 + k * 900;
      flt.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.32 * k, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18 + k * 0.18);
      src.connect(flt); flt.connect(g); g.connect(sfxGain);
      src.start(now, Math.random() * 0.6, 0.42);
    }
    // Vidro partido em impactos fortes
    if (k > 0.55) {
      for (let i = 0; i < 4; i++) {
        setTimeout(() => tone(2400 + Math.random() * 2400, 0.06, "triangle", 0.08 * k, 1200), i * 28);
      }
    }
  }

  function playPartBreak() {
    tone(410, 0.09, "square", 0.16, 130);
    setTimeout(() => tone(260, 0.12, "triangle", 0.13, 85), 55);
  }

  function playBodyThud() {
    tone(115, 0.14, "triangle", 0.30, 36);
    tone(210, 0.08, "sine", 0.14, 70);
  }

  function playCarDoor() {
    tone(125, 0.09, "triangle", 0.22, 48);
    setTimeout(() => tone(92, 0.07, "sine", 0.14, 40), 45);
  }

  function playDoorMotor() {
    tone(92, 0.55, "sawtooth", 0.12, 118);
  }

  function playElevatorBell() {
    tone(880, 0.22, "sine", 0.2);
    setTimeout(() => tone(1174, 0.35, "sine", 0.18), 140);
  }

  function playPianoNote(laneIdx) {
    const freqs = [261.63, 293.66, 329.63, 392.00, 440.00];
    tone(freqs[laneIdx % freqs.length], 0.28, "triangle", 0.26);
  }

  function playMissNote() {
    tone(110, 0.14, "sawtooth", 0.18, 70);
  }

  function playVoiceBlip(pitch = 220) {
    tone(pitch + (Math.random() - 0.5) * 35, 0.07, "triangle", 0.08);
  }

  function playUiClick() {
    tone(540, 0.032, "sine", 0.06, 720);
  }

  function playToggle(on = true) {
    tone(on ? 420 : 520, 0.045, "triangle", 0.07, on ? 640 : 340);
  }

  function playMissionPassed() {
    // Acorde nostálgico estilo urbano Mission Passed
    const notes = [261.6, 329.6, 392.0, 523.3, 659.3];
    notes.forEach((f, i) => {
      setTimeout(() => tone(f, 0.55, "triangle", 0.2), i * 115);
    });
  }

  function setVolume(v) {
    masterVol = Math.max(0, Math.min(1, Number(v)));
    if (masterGain && ctx) masterGain.gain.setTargetAtTime(masterVol, ctx.currentTime, 0.05);
  }

  function setMusicVolume(v) {
    musicVolScale = Math.max(0, Math.min(1, Number(v)));
    if (musicGain && ctx) {
      const base = musicSource === "rhythm" ? 0.76 : (musicSource === "manual" ? 0.62 : (musicSource === "preview" ? 0.24 : 0.0001));
      if (musicSource !== "none") musicGain.gain.setTargetAtTime(base * musicVolScale, ctx.currentTime, 0.05);
    }
  }

  function setSfxVolume(v) {
    sfxVolScale = Math.max(0, Math.min(1, Number(v)));
    if (sfxGain && ctx) sfxGain.gain.setTargetAtTime(0.72 * sfxVolScale, ctx.currentTime, 0.05);
  }

  return {
    loadPlaylist,
    ensureInit,
    playTrack,
    playTrackPreview,
    pausePreview,
    stopMusic,
    setMusicLoop,
    addLocalFiles,
    updateSpatial,
    updateVehicleSound,
    getBassLevel,
    getPlaylist: () => playlist,
    getCurrentTrack: () => playlist[currentTrackIdx] || null,
    getCurrentTrackIdx: () => currentTrackIdx,
    getMusicSource: () => musicSource,
    getUnlockedCount: () => unlockedAlbumCount,
    isTrackUnlocked,
    unlockAfterCompleting,
    getMusicTime,
    getMusicDuration,
    isMusicEnded,
    getAudioContext: () => { ensureInit(); return ctx; },
    isPlaying,
    setVolume,
    setMusicVolume,
    setSfxVolume,
    playPunch,
    playHorn,
    playGearShift,
    playCrash,
    playPartBreak,
    playBodyThud,
    playCarDoor,
    playDoorMotor,
    playElevatorBell,
    playPianoNote,
    playMissNote,
    playVoiceBlip,
    playUiClick,
    playToggle,
    playMissionPassed
  };
})();
