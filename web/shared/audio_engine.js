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
  let engineFilter = null;
  let engineGain = null;
  let elecOsc = null;
  let elecGain = null;
  let tireNoiseGain = null;
  let tireFilter = null;
  let nextBikeClickTime = 0;

  let playlist = [];
  let currentTrackIdx = 0;
  let initialized = false;
  let masterVol = 0.72;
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
    sfxGain.gain.value = 0.65;
    sfxGain.connect(masterGain);

    musicEl = new Audio();
    musicEl.crossOrigin = "anonymous";
    musicEl.loop = false;
    musicEl.addEventListener("ended", () => {
      if (musicSource === "club" && playlist.length > 0) {
        const maxU = Math.max(1, Math.min(unlockedAlbumCount, playlist.length));
        playTrack((currentTrackIdx + 1) % maxU, "club");
      } else if (musicSource === "manual") {
        musicEl.currentTime = 0;
        musicEl.play().catch(() => {});
      }
      // Em modo "rhythm", deixar a música terminar naturalmente para concluir a atuação!
    });
    musicSrcNode = ctx.createMediaElementSource(musicEl);
    musicSrcNode.connect(musicGain);

    ambientEl = new Audio("../musicas/city.ogg");
    ambientEl.crossOrigin = "anonymous";
    ambientEl.loop = true;
    ambientSrcNode = ctx.createMediaElementSource(ambientEl);
    ambientSrcNode.connect(ambientGain);
    ambientEl.play().catch(() => {});

    // Motor de veículo a combustão (carros e motas)
    engineOsc = ctx.createOscillator();
    engineOsc.type = "sawtooth";
    engineOsc.frequency.value = 55;
    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 260;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0001;
    engineOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(sfxGain);
    engineOsc.start();

    // Motor elétrico suave (trotinete elétrica)
    elecOsc = ctx.createOscillator();
    elecOsc.type = "sine";
    elecOsc.frequency.value = 210;
    elecGain = ctx.createGain();
    elecGain.gain.value = 0.0001;
    elecOsc.connect(elecGain);
    elecGain.connect(sfxGain);
    elecOsc.start();

    // Rolamento suave de pneus no asfalto (bicicleta e trotinete)
    const bufLen = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 2.5;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;
    tireFilter = ctx.createBiquadFilter();
    tireFilter.type = "bandpass";
    tireFilter.frequency.value = 720;
    tireFilter.Q.value = 0.9;
    tireNoiseGain = ctx.createGain();
    tireNoiseGain.gain.value = 0.0001;
    noiseSrc.connect(tireFilter);
    tireFilter.connect(tireNoiseGain);
    tireNoiseGain.connect(sfxGain);
    noiseSrc.start();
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
      const targetVol = musicSource === "rhythm" ? 0.78 : (musicSource === "club" ? 0.75 : 0.65);
      musicGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.10);
    }
    musicEl.play().catch(() => {});
    return t;
  }

  function stopMusic(sourceFilter = null) {
    if (sourceFilter && musicSource !== sourceFilter) return;
    if (!sourceFilter && clubBoost > 0.05) {
      clubMutedUntilExit = true;
    }
    if (clubStopTimer) {
      clearTimeout(clubStopTimer);
      clubStopTimer = null;
    }
    musicSource = "none";
    activeClubId = null;
    if (musicGain && ctx) {
      musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
    }
    if (musicEl) {
      musicEl.pause();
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

  function triggerBikeClick(speed) {
    if (!ctx || !sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    const baseF = 2250 + Math.min(900, speed * 55) + (Math.random() - 0.5) * 260;
    osc.frequency.setValueAtTime(baseF, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.018);
    const vol = Math.min(0.055, 0.016 + speed * 0.003);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.022);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.026);
  }

  function updateVehicleSound(drivingSpeed, vehicleKind = "car") {
    if (!initialized || !ctx) return;
    const now = ctx.currentTime;
    const isDriving = (drivingSpeed !== null && drivingSpeed !== undefined);
    const sp = isDriving ? Math.abs(drivingSpeed) : 0;

    if (!isDriving) {
      if (engineGain) engineGain.gain.setTargetAtTime(0.0001, now, 0.10);
      if (elecGain) elecGain.gain.setTargetAtTime(0.0001, now, 0.08);
      if (tireNoiseGain) tireNoiseGain.gain.setTargetAtTime(0.0001, now, 0.10);
      return;
    }

    if (vehicleKind === "bicicleta") {
      // BICICLETA: sem motor! Apenas rolamento de pneus + cliques metálicos da corrente/roda-livre
      if (engineGain) engineGain.gain.setTargetAtTime(0.0001, now, 0.05);
      if (elecGain) elecGain.gain.setTargetAtTime(0.0001, now, 0.05);
      if (tireNoiseGain && tireFilter) {
        tireFilter.frequency.setTargetAtTime(520 + Math.min(900, sp * 65), now, 0.08);
        tireNoiseGain.gain.setTargetAtTime(sp > 0.35 ? Math.min(0.09, 0.012 + sp * 0.0065) : 0.0001, now, 0.09);
      }
      if (sp > 0.45 && now >= nextBikeClickTime) {
        triggerBikeClick(sp);
        nextBikeClickTime = now + Math.max(0.048, 0.24 / Math.max(0.6, sp * 0.55));
      }
    } else if (vehicleKind === "trotinete") {
      // TROTINETE ELÉTRICA: zumbido elétrico limpo + rolamento suave
      if (engineGain) engineGain.gain.setTargetAtTime(0.0001, now, 0.05);
      if (elecOsc && elecGain) {
        elecOsc.frequency.setTargetAtTime(180 + sp * 32, now, 0.07);
        elecGain.gain.setTargetAtTime(sp > 0.3 ? Math.min(0.055, 0.008 + sp * 0.0045) : 0.0001, now, 0.07);
      }
      if (tireNoiseGain && tireFilter) {
        tireFilter.frequency.setTargetAtTime(860 + sp * 55, now, 0.08);
        tireNoiseGain.gain.setTargetAtTime(sp > 0.3 ? Math.min(0.06, sp * 0.005) : 0.0001, now, 0.08);
      }
    } else if (vehicleKind === "mota") {
      if (elecGain) elecGain.gain.setTargetAtTime(0.0001, now, 0.06);
      if (tireNoiseGain) tireNoiseGain.gain.setTargetAtTime(0.0001, now, 0.08);
      if (engineOsc && engineFilter && engineGain) {
        engineOsc.frequency.setTargetAtTime(72 + sp * 7.2, now, 0.07);
        engineFilter.frequency.setTargetAtTime(360 + sp * 14, now, 0.08);
        engineGain.gain.setTargetAtTime(0.07 + Math.min(0.13, sp * 0.0055), now, 0.08);
      }
    } else {
      if (elecGain) elecGain.gain.setTargetAtTime(0.0001, now, 0.06);
      if (tireNoiseGain) tireNoiseGain.gain.setTargetAtTime(0.0001, now, 0.08);
      if (engineOsc && engineFilter && engineGain) {
        engineOsc.frequency.setTargetAtTime(46 + sp * 4.4, now, 0.08);
        engineFilter.frequency.setTargetAtTime(240 + sp * 8, now, 0.08);
        engineGain.gain.setTargetAtTime(0.08 + Math.min(0.14, sp * 0.006), now, 0.08);
      }
    }
  }

  function updateSpatial(playerPos, drivingSpeed, vehicleKind = "car") {
    if (!initialized || !ctx) return;
    const groundLevel = playerPos.y < 3.0;

    // Interiores reais na Pink Street: Music Box (x:22..38.2, z:-2..16), Elecuente (x:-56..-36, z:-56..-30), Pensão Amor (x:-18..-2, z:-26..-12)
    const dxMB = Math.max(0, 21.2 - playerPos.x, playerPos.x - 38.5);
    const dzMB = Math.max(0, -2.5 - playerPos.z, playerPos.z - 16.5);
    const edgeMB = groundLevel ? Math.hypot(dxMB, dzMB) : 999;

    const dxEL = Math.max(0, -56.5 - playerPos.x, playerPos.x - (-35.2));
    const dzEL = Math.max(0, -56.5 - playerPos.z, playerPos.z - (-29.5));
    const edgeEL = groundLevel ? Math.hypot(dxEL, dzEL) : 999;

    const dxPA = Math.max(0, -18.5 - playerPos.x, playerPos.x - (-1.5));
    const dzPA = Math.max(0, -26.5 - playerPos.z, playerPos.z - (-11.2));
    const edgePA = groundLevel ? Math.hypot(dxPA, dzPA) : 999;

    const inMB = edgeMB === 0;
    const inEL = edgeEL === 0;
    const inPA = edgePA === 0;
    const minEdge = Math.min(edgeMB, edgeEL, edgePA);
    // Margem suave de 4m apenas à porta/esplanada (nunca toca no 1.º Direito)
    const clubProximity = Math.max(0, 1 - minEdge / 4.0);
    clubBoost = clubProximity;

    if (clubProximity > 0.05) {
      if (clubStopTimer) {
        clearTimeout(clubStopTimer);
        clubStopTimer = null;
      }
      const venueId = edgeEL <= edgeMB && edgeEL <= edgePA ? "elecuente" : (edgePA < edgeMB ? "pensao" : "musicbox");
      if (musicSource === "none" && !clubMutedUntilExit && playlist.length > 0) {
        const maxU = Math.max(1, Math.min(unlockedAlbumCount, playlist.length));
        const pref = venueId === "elecuente" ? 1 : (venueId === "pensao" ? 2 : 0);
        const trackIdx = pref % maxU;
        activeClubId = venueId;
        playTrack(trackIdx, "club");
      }
      if (musicSource === "club") {
        activeClubId = venueId;
        const targetMusic = 0.16 + clubProximity * 0.64;
        musicGain.gain.setTargetAtTime(targetMusic, ctx.currentTime, 0.18);
      }
    } else {
      clubMutedUntilExit = false;
      if (musicSource === "club") {
        musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
        if (!clubStopTimer) {
          clubStopTimer = setTimeout(() => {
            clubStopTimer = null;
            if (musicSource === "club") {
              musicSource = "none";
              activeClubId = null;
              if (musicEl) musicEl.pause();
            }
          }, 420);
        }
      } else if (musicSource === "rhythm") {
        musicGain.gain.setTargetAtTime(0.72, ctx.currentTime, 0.12);
      } else if (musicSource === "manual") {
        musicGain.gain.setTargetAtTime(0.62, ctx.currentTime, 0.15);
      } else {
        musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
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

  function playHorn(vehicleKind = "car") {
    if (vehicleKind === "bicicleta") {
      tone(2180, 0.18, "sine", 0.22);
      tone(3270, 0.14, "sine", 0.10);
      setTimeout(() => {
        tone(2180, 0.24, "sine", 0.22);
        tone(3270, 0.18, "sine", 0.10);
      }, 115);
      return;
    }
    if (vehicleKind === "trotinete") {
      tone(2640, 0.22, "sine", 0.18);
      tone(3960, 0.14, "sine", 0.08);
      return;
    }
    if (vehicleKind === "mota") {
      tone(520, 0.20, "sawtooth", 0.14);
      return;
    }
    tone(370, 0.26, "sawtooth", 0.16);
    tone(466, 0.26, "sawtooth", 0.15);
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

  return {
    loadPlaylist,
    ensureInit,
    playTrack,
    stopMusic,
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
    playPunch,
    playHorn,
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
