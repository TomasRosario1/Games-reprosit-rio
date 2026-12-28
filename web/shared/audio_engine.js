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

  const RADIO_STORAGE_KEY = "album_car_radio_idx_v1";
  const RADIO_STATIONS = [
    { id: "off",       name: "Rádio Desligado",      sub: "Silêncio na cabine", urls: [] },
    { id: "comercial", name: "Rádio Comercial",      sub: "Em direto · Lisboa", urls: ["https://stream-icy.bauermedia.pt/comercial.aac", "https://stream-icy.bauermedia.pt/comercial.mp3"] },
    { id: "rfm",       name: "RFM",                  sub: "Em direto · Lisboa", urls: ["https://20863.live.streamtheworld.com/RFM_SC.mp3", "https://playerservices.streamtheworld.com/api/livestream-redirect/RFM_SC.mp3"] },
    { id: "antena3",   name: "Antena 3 (RTP)",       sub: "Alternativa · RTP",  urls: ["https://radiocast.rtp.pt/antena380a.mp3"] },
    { id: "m80",       name: "M80 Rádio",            sub: "Clássicos · Lisboa", urls: ["https://stream-icy.bauermedia.pt/m80.aac", "https://stream-icy.bauermedia.pt/m80.mp3"] },
    { id: "fado",        name: "Antena 1 Fado (RTP)",       sub: "Fado de Lisboa · RTP",                  urls: ["https://radiocast.rtp.pt/antena1fado80a.mp3"] },
    { id: "band_pirate", name: "107.9 FM · Rádio Pirata",  sub: "Ódio Puro no Meu Peito · Sinal Oculto", isBandEasterEgg: true, urls: [] }
  ];
  let bandRadioIdx = 0;

  let radioStationIdx = 0;
  try {
    const savedRadio = parseInt(localStorage.getItem(RADIO_STORAGE_KEY) || "0", 10);
    if (!Number.isNaN(savedRadio) && savedRadio >= 0 && savedRadio < RADIO_STATIONS.length) {
      radioStationIdx = savedRadio;
    }
  } catch (_) {}

  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let ambientGain = null;
  let ambientFilter = null;
  let sfxGain = null;
  let analyser = null;
  let freqData = null;

  let musicEl = null;
  let ambientEl = null;
  let radioEl = null;
  let radioFallbackAttempt = 0;
  let radioInCar = false;
  let radioStatusCb = null;
  let musicSrcNode = null;
  let ambientSrcNode = null;

  let waterFilter = null;
  let waterGain = null;
  let crowdFilter = null;
  let crowdGain = null;
  let clubBleedOsc = null;
  let clubBleedFilter = null;
  let clubBleedGain = null;
  let rainFilter = null;
  let rainGain = null;
  let elevHumOsc = null;
  let elevHumGain = null;
  let sirenOsc = null;
  let sirenGain = null;
  let nextSeagullTs = 0;
  let nextFerryHornTs = 0;
  let targetRainLevel = 0;
  let targetSirenLevel = 0;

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

    ambientFilter = ctx.createBiquadFilter();
    ambientFilter.type = "lowpass";
    ambientFilter.frequency.value = 4200;
    ambientGain = ctx.createGain();
    ambientGain.gain.value = 0.24;
    ambientFilter.connect(ambientGain);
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
      } else if (musicSource === "club" && activeClubId && playlist.length > 0) {
        // Continua a tocar a playlist dentro da discoteca enquanto o jogador lá estiver
        let nextIdx = (currentTrackIdx + 1) % playlist.length;
        for (let k = 0; k < playlist.length; k++) {
          const cand = (currentTrackIdx + 1 + k) % playlist.length;
          if (isTrackUnlocked(cand)) { nextIdx = cand; break; }
        }
        playTrack(nextIdx, "club", true);
      }
      // Em modo "rhythm": se musicEl.loop estiver ativo (faixas < 40s), repete sozinho até 40s;
      // caso contrário, termina naturalmente para concluir a atuação!
    });
    musicSrcNode = ctx.createMediaElementSource(musicEl);
    musicSrcNode.connect(musicGain);

    ambientEl = new Audio("../musicas/city.ogg");
    ambientEl.crossOrigin = "anonymous";
    ambientEl.loop = true;
    ambientSrcNode = ctx.createMediaElementSource(ambientEl);
    ambientSrcNode.connect(ambientFilter);
    ambientEl.play().catch(() => {});

    // Rádio Nacional do Carro (stream direto sem crossOrigin para evitar bloqueio CORS em estações PT!)
    radioEl = new Audio();
    radioEl.preload = "none";
    radioEl.addEventListener("error", () => {
      if (!radioInCar || radioStationIdx <= 0) return;
      const st = RADIO_STATIONS[radioStationIdx];
      if (!st || !st.urls) return;
      radioFallbackAttempt++;
      if (radioFallbackAttempt < st.urls.length) {
        radioEl.src = st.urls[radioFallbackAttempt];
        radioEl.play().catch(() => {});
      } else {
        playRadioStatic();
        if (radioStatusCb) radioStatusCb("Sem sinal de rádio (offline)", st);
      }
    });
    radioEl.addEventListener("ended", () => {
      if (!radioInCar) return;
      const st = RADIO_STATIONS[radioStationIdx];
      if (st && st.isBandEasterEgg) {
        bandRadioIdx++;
        startSelectedRadioStream(radioStatusCb);
      }
    });
    syncRadioVolume();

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

    // Chiar de pneus em derrapagem (skid) + ruído de asfalto + soundscapes procedurais por zona!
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

    // Camada 1: Água do Rio Tejo / Passadiço
    const waterSrc = ctx.createBufferSource();
    waterSrc.buffer = noiseBuf;
    waterSrc.loop = true;
    waterFilter = ctx.createBiquadFilter();
    waterFilter.type = "lowpass";
    waterFilter.frequency.value = 280;
    waterGain = ctx.createGain();
    waterGain.gain.value = 0.0001;
    waterSrc.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(sfxGain);
    waterSrc.start();

    // Camada 2: Murmúrio de esplanadas (Pink Street e Bares)
    const crowdSrc = ctx.createBufferSource();
    crowdSrc.buffer = noiseBuf;
    crowdSrc.loop = true;
    crowdFilter = ctx.createBiquadFilter();
    crowdFilter.type = "bandpass";
    crowdFilter.frequency.value = 620;
    crowdFilter.Q.value = 1.4;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.0001;
    crowdSrc.connect(crowdFilter);
    crowdFilter.connect(crowdGain);
    crowdGain.connect(sfxGain);
    crowdSrc.start();

    // Camada 3: Chuva Noturna (controlada em Opções/Gráficos)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    rainFilter = ctx.createBiquadFilter();
    rainFilter.type = "highpass";
    rainFilter.frequency.value = 1400;
    rainGain = ctx.createGain();
    rainGain.gain.value = 0.0001;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(sfxGain);
    rainSrc.start();

    // Camada 4: Grave abafado de discoteca/bar (Music Box & Elecuente — low-pass fecha fora da porta e abre ao entrar!)
    clubBleedOsc = ctx.createOscillator();
    clubBleedOsc.type = "triangle";
    clubBleedOsc.frequency.value = 56;
    clubBleedFilter = ctx.createBiquadFilter();
    clubBleedFilter.type = "lowpass";
    clubBleedFilter.frequency.value = 125;
    clubBleedGain = ctx.createGain();
    clubBleedGain.gain.value = 0.0001;
    clubBleedOsc.connect(clubBleedFilter);
    clubBleedFilter.connect(clubBleedGain);
    clubBleedGain.connect(sfxGain);
    clubBleedOsc.start();

    // Zumbido mecânico contínuo do Elevador Central
    elevHumOsc = ctx.createOscillator();
    elevHumOsc.type = "triangle";
    elevHumOsc.frequency.value = 72;
    elevHumGain = ctx.createGain();
    elevHumGain.gain.value = 0.0001;
    elevHumOsc.connect(elevHumGain);
    elevHumGain.connect(sfxGain);
    elevHumOsc.start();

    // Sirene policial PSP dois tons (660 Hz <-> 880 Hz)
    sirenOsc = ctx.createOscillator();
    sirenOsc.type = "sawtooth";
    sirenOsc.frequency.value = 660;
    const sirenFilt = ctx.createBiquadFilter();
    sirenFilt.type = "lowpass";
    sirenFilt.frequency.value = 1750;
    sirenGain = ctx.createGain();
    sirenGain.gain.value = 0.0001;
    sirenOsc.connect(sirenFilt);
    sirenFilt.connect(sirenGain);
    sirenGain.connect(sfxGain);
    sirenOsc.start();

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
    if (musicSource === "rhythm" && radioEl && !radioEl.paused) {
      radioEl.pause();
    }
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

  function handoffRhythmToClub(clubId = "elecuente") {
    ensureInit();
    if (!musicEl || !playlist.length) return;
    if (clubStopTimer) { clearTimeout(clubStopTimer); clubStopTimer = null; }
    musicSource = "club";
    activeClubId = clubId || "elecuente";
    clubMutedUntilExit = false;
    musicEl.loop = false;
    if (musicGain && ctx) {
      musicGain.gain.setTargetAtTime(0.68 * musicVolScale, ctx.currentTime, 0.25);
    }
    if (musicEl.paused) {
      musicEl.play().catch(() => {});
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

  function syncRadioVolume() {
    if (!radioEl) return;
    radioEl.volume = Math.max(0, Math.min(1, masterVol * musicVolScale * 0.72));
  }

  function playRadioStatic() {
    if (!initialized || !ctx || !sfxGain || !noiseBufShared) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBufShared;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1850;
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.24);
    src.connect(bp); bp.connect(g); g.connect(sfxGain);
    src.start(now, Math.random() * 0.6, 0.26);
  }

  function startSelectedRadioStream(onStatus = null) {
    ensureInit();
    if (onStatus) radioStatusCb = onStatus;
    const st = RADIO_STATIONS[radioStationIdx] || RADIO_STATIONS[0];
    if (!radioEl) return st;
    if (radioStationIdx <= 0) {
      radioEl.pause();
      try { radioEl.removeAttribute("src"); radioEl.load(); } catch (_) {}
      return st;
    }
    if (musicSource === "rhythm") return st;
    if (st.isBandEasterEgg) {
      const albumTracks = playlist.filter(t => t && t.url && t.source !== "MP3 Local");
      const fallbackTracks = [
        { title: "Federais na Porta", url: "../musicas/01_federais_na_porta.mp3" },
        { title: "Lounge 2", url: "../musicas/02_lounge2.m4a" },
        { title: "Sem Graça", url: "../musicas/03_sem_graca.m4a" }
      ];
      const pool = albumTracks.length > 0 ? albumTracks : fallbackTracks;
      const pick = pool[bandRadioIdx % pool.length];
      radioFallbackAttempt = 0;
      syncRadioVolume();
      radioEl.src = pick.url;
      radioEl.play().catch(() => {});
      if (radioStatusCb) radioStatusCb(`🔊 ${pick.title} · Ódio Puro`, st);
      return { ...st, currentBandTrack: pick.title };
    }
    if (!st.urls || st.urls.length === 0) {
      radioEl.pause();
      try { radioEl.removeAttribute("src"); radioEl.load(); } catch (_) {}
      return st;
    }
    radioFallbackAttempt = 0;
    syncRadioVolume();
    radioEl.src = st.urls[0];
    const p = radioEl.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        if (radioFallbackAttempt + 1 < st.urls.length) {
          radioFallbackAttempt++;
          radioEl.src = st.urls[radioFallbackAttempt];
          radioEl.play().catch(() => {
            playRadioStatic();
            if (radioStatusCb) radioStatusCb("Sem sinal de rádio (offline)", st);
          });
        } else {
          playRadioStatic();
          if (radioStatusCb) radioStatusCb("Sem sinal de rádio (offline)", st);
        }
      });
    }
    return st;
  }

  function setCarRadioStation(idx, onStatus = null) {
    radioStationIdx = ((idx % RADIO_STATIONS.length) + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    try { localStorage.setItem(RADIO_STORAGE_KEY, String(radioStationIdx)); } catch (_) {}
    playRadioStatic();
    const st = startSelectedRadioStream(onStatus);
    if (onStatus) onStatus(st.name, st);
    return st;
  }

  function cycleCarRadio(onStatus = null) {
    return setCarRadioStation((radioStationIdx + 1) % RADIO_STATIONS.length, onStatus);
  }

  function setCarRadioActive(inCar, onStatus = null) {
    radioInCar = !!inCar;
    if (onStatus) radioStatusCb = onStatus;
    if (!radioInCar) {
      if (radioEl && !radioEl.paused) radioEl.pause();
      return null;
    }
    if (radioStationIdx > 0 && musicSource !== "rhythm") {
      return startSelectedRadioStream(onStatus);
    }
    return RADIO_STATIONS[radioStationIdx] || RADIO_STATIONS[0];
  }

  function triggerSeagull() {
    if (!initialized || !ctx || !sfxGain) return;
    const now = ctx.currentTime;
    const base = 1580 + Math.random() * 340;
    for (let i = 0; i < 2; i++) {
      const t0 = now + i * 0.24;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(base, t0);
      osc.frequency.exponentialRampToValueAtTime(base * 0.68, t0 + 0.16);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.032, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
      osc.connect(g); g.connect(sfxGain);
      osc.start(t0); osc.stop(t0 + 0.21);
    }
  }

  function triggerFerryHorn() {
    if (!initialized || !ctx || !sfxGain) return;
    const now = ctx.currentTime;
    [82, 123].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.value = f;
      flt.type = "lowpass";
      flt.frequency.value = 310;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.042 : 0.022, now + 0.16);
      g.gain.setValueAtTime(i === 0 ? 0.042 : 0.022, now + 0.85);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
      osc.connect(flt); flt.connect(g); g.connect(sfxGain);
      osc.start(now); osc.stop(now + 1.40);
    });
  }

  function updateSpatial(playerPos, drivingSpeed, carTelemetry = null, activeLoc = "exterior", rainOn = false) {
    if (!initialized || !ctx) return;
    const now = ctx.currentTime;
    const groundLevel = activeLoc === "exterior";

    // Interiores oficiais atuais (estação 11/12/2026)
    const dxMB = Math.max(0, -28.0 - playerPos.x, playerPos.x - (-10.0));
    const dzMB = Math.max(0, -21.0 - playerPos.z, playerPos.z - (-4.8));
    const edgeMB = groundLevel ? Math.hypot(dxMB, dzMB) : 999;

    const elDx = playerPos.x - 222.11, elDz = playerPos.z - (-14.65);
    const elLx = elDx * 0.83147 - elDz * 0.55557;
    const elLz = elDx * 0.55557 + elDz * 0.83147;
    const dxEL = Math.max(0, -24.5 - elLx, elLx - 4.5);
    const dzEL = Math.max(0, -14.5 - elLz, elLz - 14.5);
    const edgeEL = groundLevel ? Math.hypot(dxEL, dzEL) : 999;

    const inHeroApt = activeLoc === "hero_house" || activeLoc === "beggar_house";
    const inBarVenue = activeLoc === "musicbox" || activeLoc === "pensao" || activeLoc === "tasca";
    const inClubVenue = activeLoc === "musicbox" || activeLoc === "elecuente";
    const anyInterior = activeLoc !== "exterior";

    clubBoost = 0;
    if (musicSource === "rhythm") {
      musicGain.gain.setTargetAtTime(0.76 * musicVolScale, now, 0.08);
    } else if (musicSource === "club" && activeClubId) {
      const clubDist = activeClubId === "musicbox" ? edgeMB : edgeEL;
      if (activeLoc === activeClubId) {
        musicGain.gain.setTargetAtTime(0.68 * musicVolScale, now, 0.18);
        if (musicEl && musicEl.paused) musicEl.play().catch(() => {});
      } else if (activeLoc === "exterior" && clubDist < 24) {
        const prox = 1 - clubDist / 24;
        musicGain.gain.setTargetAtTime(Math.max(0.0001, 0.18 * prox * musicVolScale), now, 0.16);
      } else {
        musicGain.gain.setTargetAtTime(0.0001, now, 0.10);
        if (musicEl && !musicEl.paused) musicEl.pause();
        musicSource = "none";
        activeClubId = null;
      }
    } else if (musicSource === "manual") {
      musicGain.gain.setTargetAtTime(0.62 * musicVolScale, now, 0.12);
    } else {
      musicGain.gain.setTargetAtTime(0.0001, now, 0.06);
      if (musicEl && !musicEl.paused) {
        musicEl.pause();
      }
    }

    // 1. Silêncio abafado no 1.º Direito vs ruído citadino no exterior
    if (ambientFilter) {
      ambientFilter.frequency.setTargetAtTime(inHeroApt ? 340 : (anyInterior ? 680 : 4200), now, 0.20);
    }
    ambientGain.gain.setTargetAtTime(inHeroApt ? 0.025 : (anyInterior ? 0.048 : 0.25), now, 0.25);

    // 2. Água do Tejo + gaivotas + buzina do Cacilheiro no Passadiço (Z >= 124)
    const isExt = !anyInterior;
    const waterProximity = (isExt && playerPos.z > 118) ? Math.max(0, Math.min(1, (playerPos.z - 118) / 52)) : 0;
    if (waterGain) {
      const waveLfo = 0.85 + 0.15 * Math.sin(now * 0.55);
      waterGain.gain.setTargetAtTime(waterProximity > 0.02 ? (0.045 + waterProximity * 0.095) * waveLfo : 0.0001, now, 0.25);
    }
    if (waterProximity > 0.35) {
      if (nextSeagullTs === 0) nextSeagullTs = now + 5 + Math.random() * 6;
      if (nextFerryHornTs === 0) nextFerryHornTs = now + 11 + Math.random() * 10;
      if (now >= nextSeagullTs) {
        triggerSeagull();
        nextSeagullTs = now + 12 + Math.random() * 13;
      }
      if (now >= nextFerryHornTs) {
        triggerFerryHorn();
        nextFerryHornTs = now + 26 + Math.random() * 16;
      }
    }

    // 3. Murmúrio de esplanadas (Pink Street exterior e dentro dos bares)
    const onPinkStreet = isExt && playerPos.x >= -72 && playerPos.x <= 214 && playerPos.z >= -16 && playerPos.z <= 14;
    const crowdTarget = inHeroApt ? 0.0001 : (inBarVenue ? 0.075 : (onPinkStreet ? 0.062 : (waterProximity > 0.35 ? 0.032 : 0.0001)));
    if (crowdGain) {
      crowdGain.gain.setTargetAtTime(crowdTarget, now, 0.28);
    }

    // 4. Grave abafado a sair das portas da Elecuente e Music Box que abre nitidamente ao entrar!
    if (clubBleedOsc && clubBleedFilter && clubBleedGain) {
      if (musicSource === "rhythm" || (musicSource === "club" && activeClubId === activeLoc)) {
        clubBleedGain.gain.setTargetAtTime(0.0001, now, 0.08);
      } else {
        const minClubDist = inClubVenue ? 0 : Math.min(edgeMB, edgeEL);
        if (inClubVenue) {
          const pulse = 0.65 + 0.35 * Math.pow(0.5 + 0.5 * Math.sin(now * 13.1), 2);
          clubBleedFilter.frequency.setTargetAtTime(1550, now, 0.14);
          clubBleedGain.gain.setTargetAtTime(0.055 * musicVolScale * pulse, now, 0.12);
        } else if (isExt && minClubDist < 26) {
          const prox = 1 - minClubDist / 26;
          const pulse = 0.55 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(now * 13.1), 3);
          clubBleedFilter.frequency.setTargetAtTime(115 + prox * 65, now, 0.12);
          clubBleedGain.gain.setTargetAtTime(0.042 * prox * musicVolScale * pulse, now, 0.14);
        } else {
          clubBleedGain.gain.setTargetAtTime(0.0001, now, 0.18);
        }
      }
    }

    // 5. Chuva noturna opcional (abafada no interior)
    const rainTarget = rainOn ? (anyInterior ? 0.020 : 0.095) : (targetRainLevel > 0.01 ? targetRainLevel * 0.09 : 0.0001);
    if (rainGain) {
      rainGain.gain.setTargetAtTime(Math.max(0.0001, rainTarget), now, 0.25);
    }

    // 6. Sirene PSP dois tons (quando há perseguição policial ativa)
    if (sirenOsc && sirenGain) {
      if (targetSirenLevel > 0.01 && isExt) {
        const hi = (Math.floor(now / 0.42) % 2) === 0;
        sirenOsc.frequency.setTargetAtTime(hi ? 880 : 660, now, 0.02);
        sirenGain.gain.setTargetAtTime(0.085 * targetSirenLevel, now, 0.06);
      } else {
        sirenGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
    }

    updateVehicleSound(drivingSpeed, carTelemetry);
  }

  function setRainLevel(lvl) {
    targetRainLevel = Math.max(0, Math.min(1, Number(lvl) || 0));
  }

  function setSirenLevel(lvl) {
    targetSirenLevel = Math.max(0, Math.min(1, Number(lvl) || 0));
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

  function playCarAlarmPulse() {
    tone(980, 0.14, "square", 0.085, 920);
    setTimeout(() => { tone(720, 0.16, "square", 0.075, 680); }, 180);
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

  function playMechanicalDoor() {
    // Trinco metálico de porta + batente seco ao entrar/sair nos interiores
    tone(680, 0.04, "square", 0.10, 340);
    setTimeout(() => tone(112, 0.11, "triangle", 0.20, 44), 60);
    setTimeout(() => tone(86, 0.09, "sine", 0.14, 38), 180);
  }

  function playDoorMotor() {
    tone(92, 0.55, "sawtooth", 0.12, 118);
  }

  function playElevatorBell() {
    tone(880, 0.22, "sine", 0.2);
    setTimeout(() => tone(1174, 0.35, "sine", 0.18), 140);
  }

  function playElevatorHum(moving) {
    if (!initialized || !ctx || !elevHumGain) return;
    elevHumGain.gain.setTargetAtTime(moving ? 0.055 : 0.0001, ctx.currentTime, 0.08);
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

  function playCutsceneVoiceStatic(isNero = false) {
    ensureInit();
    if (!ctx || !sfxGain) return;
    playVoiceBlip(isNero ? 208 : 172);
    if (noiseBufShared) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBufShared;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = isNero ? 1400 : 1150;
      bp.Q.value = 3.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.042, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.085);
      src.connect(bp); bp.connect(g); g.connect(sfxGain);
      src.start(now, Math.random() * 0.5, 0.09);
    }
  }

  function playCashRegister() {
    tone(1046.5, 0.07, "sine", 0.16);
    setTimeout(() => tone(1567.98, 0.16, "triangle", 0.18), 55);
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

  function playThunderFlash() {
    ensureInit();
    if (!initialized || !ctx || !sfxGain || !noiseBufShared) return;
    const now = ctx.currentTime;
    // Estalo seco inicial de relâmpago + trovão grave
    const crack = ctx.createBufferSource();
    crack.buffer = noiseBufShared;
    const hp = ctx.createBiquadFilter();
    hp.type = "bandpass"; hp.frequency.value = 1350; hp.Q.value = 0.8;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.45, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    crack.connect(hp); hp.connect(cg); cg.connect(sfxGain);
    crack.start(now, 0, 0.30);

    const rumble = ctx.createBufferSource();
    rumble.buffer = noiseBufShared;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.setValueAtTime(220, now + 0.05);
    lp.frequency.exponentialRampToValueAtTime(62, now + 1.35);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(0.36, now + 0.14);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    rumble.connect(lp); lp.connect(rg); rg.connect(sfxGain);
    rumble.start(now, 0, 1.5);
  }

  function playKeypadBeep(mode = "tap") {
    ensureInit();
    if (!initialized || !ctx || !sfxGain) return;
    const now = ctx.currentTime;
    if (mode === "ok") {
      [587.33, 880].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = f;
        g.gain.setValueAtTime(0.0001, now + i * 0.09);
        g.gain.linearRampToValueAtTime(0.16, now + i * 0.09 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.18);
        osc.connect(g); g.connect(sfxGain);
        osc.start(now + i * 0.09); osc.stop(now + i * 0.09 + 0.20);
      });
    } else if (mode === "err") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(135, now + 0.24);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      osc.connect(g); g.connect(sfxGain);
      osc.start(now); osc.stop(now + 0.28);
    } else {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 920;
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(g); g.connect(sfxGain);
      osc.start(now); osc.stop(now + 0.065);
    }
  }

  function setVolume(v) {
    masterVol = Math.max(0, Math.min(1, Number(v)));
    if (masterGain && ctx) masterGain.gain.setTargetAtTime(masterVol, ctx.currentTime, 0.05);
    syncRadioVolume();
  }

  function setMusicVolume(v) {
    musicVolScale = Math.max(0, Math.min(1, Number(v)));
    if (musicGain && ctx) {
      const base = musicSource === "rhythm" ? 0.76 : (musicSource === "manual" ? 0.62 : (musicSource === "preview" ? 0.24 : 0.0001));
      if (musicSource !== "none") musicGain.gain.setTargetAtTime(base * musicVolScale, ctx.currentTime, 0.05);
    }
    syncRadioVolume();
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
    handoffRhythmToClub,
    stopMusic,
    setMusicLoop,
    addLocalFiles,
    updateSpatial,
    updateVehicleSound,
    setRainLevel,
    setSirenLevel,
    cycleCarRadio,
    setCarRadioActive,
    setCarRadioStation,
    getCarRadioStation: () => RADIO_STATIONS[radioStationIdx] || RADIO_STATIONS[0],
    getCarRadioStations: () => RADIO_STATIONS,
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
    playCarAlarmPulse,
    playGearShift,
    playCrash,
    playPartBreak,
    playBodyThud,
    playCarDoor,
    playMechanicalDoor,
    playDoorMotor,
    playElevatorBell,
    playElevatorHum,
    playPianoNote,
    playMissNote,
    playVoiceBlip,
    playCutsceneVoiceStatic,
    playCashRegister,
    playUiClick,
    playToggle,
    playMissionPassed,
    playThunderFlash,
    playKeypadBeep
  };
})();
