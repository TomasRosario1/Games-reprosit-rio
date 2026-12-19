/* ============================================================================
   22 FILTROS VISUAIS EDITÁVEIS (NOITE DE LISBOA, CLÁSSICO, RETRO, BANDA, CINEMA)
   ============================================================================ */
window.FiltersSystem = (() => {
  const STORAGE_KEY = "album_exp_filters_v2";

  const PRESETS = [
    { id: "noite_sodio_quente", name: "Noite Quente · Sódio 2004",  cat: "Clássico", contrast: 1.14, saturate: 1.18, brightness: 1.02, sepia: 0.24, hue: -6,   blur: 0,    tint: "rgba(255,154,54,0.11)",  scan: 0.14, vig: 0.42 },
    { id: "noite_azul_humida",  name: "Noite Fria · Névoa 2001",    cat: "Clássico", contrast: 1.18, saturate: 0.78, brightness: 0.94, sepia: 0.08, hue: 14,   blur: 0.2,  tint: "rgba(42,90,140,0.16)",   scan: 0.18, vig: 0.52 },
    { id: "neon_tropical",      name: "Néon Retro · Anos 80",       cat: "Clássico", contrast: 1.16, saturate: 1.42, brightness: 1.05, sepia: 0.04, hue: -14,  blur: 0,    tint: "rgba(236,72,153,0.13)",  scan: 0.12, vig: 0.36 },
    { id: "cinza_urbano",       name: "Cinza Urbano · 2008",        cat: "Urbano",   contrast: 1.24, saturate: 0.62, brightness: 0.95, sepia: 0.26, hue: 4,    blur: 0,    tint: "rgba(130,118,92,0.15)",  scan: 0.04, vig: 0.55 },
    { id: "hd_bloom",           name: "HD · Brilho Noturno",        cat: "Urbano",   contrast: 1.20, saturate: 1.08, brightness: 1.06, sepia: 0.06, hue: 0,    blur: 0,    tint: "rgba(255,215,150,0.08)", scan: 0,    vig: 0.34 },
    { id: "retro_1998",         name: "Retro · Clássico 1998",      cat: "Retro",    contrast: 1.26, saturate: 0.88, brightness: 0.96, sepia: 0.12, hue: 0,    blur: 0.4,  tint: "rgba(95,110,120,0.12)",  scan: 0.34, vig: 0.50 },
    { id: "retro_dither",       name: "Retro · Noite Granulada",    cat: "Retro",    contrast: 1.32, saturate: 0.72, brightness: 0.90, sepia: 0.14, hue: 8,    blur: 0.5,  tint: "rgba(38,52,85,0.18)",    scan: 0.42, vig: 0.58 },
    { id: "tv_480i",            name: "TV Entrelaçada · 480i",      cat: "Retro",    contrast: 1.12, saturate: 1.05, brightness: 1.00, sepia: 0.10, hue: 0,    blur: 0.25, tint: "rgba(255,190,110,0.06)", scan: 0.32, vig: 0.42 },
    { id: "crt_tubo",           name: "TV CRT · Tubo Clássico",     cat: "Retro",    contrast: 1.22, saturate: 1.25, brightness: 1.02, sepia: 0.05, hue: 0,    blur: 0.2,  tint: "rgba(120,165,255,0.06)", scan: 0.46, vig: 0.62 },
    { id: "vhs_2002",           name: "VHS · Fita 2002",            cat: "Retro",    contrast: 1.15, saturate: 0.84, brightness: 1.03, sepia: 0.28, hue: -8,   blur: 0.65, tint: "rgba(180,95,160,0.12)",  scan: 0.38, vig: 0.58 },
    { id: "lisbon_gold",        name: "Lisboa · Sódio Âmbar",       cat: "Lisboa",   contrast: 1.14, saturate: 1.15, brightness: 1.00, sepia: 0.32, hue: -10,  blur: 0,    tint: "rgba(255,148,42,0.16)",  scan: 0.08, vig: 0.46 },
    { id: "lisbon_rain",        name: "Lisboa · Noite Húmida",      cat: "Lisboa",   contrast: 1.22, saturate: 0.88, brightness: 0.94, sepia: 0.04, hue: 16,   blur: 0,    tint: "rgba(35,105,175,0.18)",  scan: 0.06, vig: 0.52 },
    { id: "samuka_pink",        name: "DJ Samuka · Rosa Club",      cat: "Banda",    contrast: 1.16, saturate: 1.38, brightness: 1.03, sepia: 0.04, hue: -18,  blur: 0,    tint: "rgba(236,72,153,0.18)",  scan: 0.08, vig: 0.44 },
    { id: "nero_red",           name: "Nero Dancho · Bordeaux",     cat: "Banda",    contrast: 1.22, saturate: 1.18, brightness: 0.96, sepia: 0.16, hue: -12,  blur: 0,    tint: "rgba(199,51,46,0.16)",   scan: 0.10, vig: 0.52 },
    { id: "delyk_blue",         name: "Delyk · Azul Noite",         cat: "Banda",    contrast: 1.18, saturate: 1.08, brightness: 0.98, sepia: 0.02, hue: 18,   blur: 0,    tint: "rgba(41,128,173,0.17)",  scan: 0.08, vig: 0.48 },
    { id: "santana_grn",        name: "Santana · Verde Bomber",     cat: "Banda",    contrast: 1.16, saturate: 1.12, brightness: 0.99, sepia: 0.10, hue: 22,   blur: 0,    tint: "rgba(51,143,82,0.15)",   scan: 0.08, vig: 0.46 },
    { id: "noir_pb",            name: "Cinema Noir · P&B",          cat: "Cinema",   contrast: 1.42, saturate: 0.00, brightness: 0.98, sepia: 0.05, hue: 0,    blur: 0,    tint: "rgba(0,0,0,0)",          scan: 0.14, vig: 0.66 },
    { id: "film_35mm",          name: "Película 35mm Videoclip",    cat: "Cinema",   contrast: 1.16, saturate: 1.10, brightness: 1.02, sepia: 0.18, hue: -4,   blur: 0,    tint: "rgba(242,183,5,0.09)",   scan: 0.06, vig: 0.48 },
    { id: "nitido_2000",        name: "Nítido · Ano 2000",          cat: "Retro",    contrast: 1.10, saturate: 1.26, brightness: 1.06, sepia: 0.00, hue: 0,    blur: 0,    tint: "rgba(255,255,255,0.03)", scan: 0.06, vig: 0.28 },
    { id: "arcade_neon",        name: "Arcade · Elocuente",         cat: "Club",     contrast: 1.24, saturate: 1.50, brightness: 1.00, sepia: 0.00, hue: -10,  blur: 0,    tint: "rgba(170,60,255,0.16)",  scan: 0.16, vig: 0.46 },
    { id: "cctv_cam",           name: "Câmara Vigilância Pink Street", cat: "Especial", contrast: 1.35, saturate: 0.25, brightness: 1.04, sepia: 0.10, hue: 55,   blur: 0.35, tint: "rgba(40,180,95,0.16)",   scan: 0.48, vig: 0.60 },
    { id: "clean_raw",          name: "Limpo · Sem Filtro",         cat: "Base",     contrast: 1.00, saturate: 1.00, brightness: 1.00, sepia: 0.00, hue: 0,    blur: 0,    tint: "rgba(0,0,0,0)",          scan: 0.00, vig: 0.20 }
  ];

  let state = {
    presetId: "noite_sodio_quente",
    intensity: 1.0,
    contrast: 1.14,
    saturate: 1.18,
    brightness: 1.02,
    scan: 0.14,
    vig: 0.42
  };

  // Atmosfera dinâmica subtil por local e hora do dia (muda a cor do ambiente como um filtro)
  const envState = { zone: "rua", hour: 22.4, lastCss: "" };

  function computeAtmosphereTint(zone, hour) {
    // Base por hora do dia (entardecer quente -> noite sódio -> madrugada azul-violeta -> alvorada rosada)
    let r = 255, g = 158, b = 74, a = 0.06;
    if (hour >= 18 && hour < 20.5) {
      r = 255; g = 132; b = 62; a = 0.11; // pôr-do-sol âmbar quente
    } else if (hour >= 20.5 || hour < 1.5) {
      r = 255; g = 162; b = 78; a = 0.06; // noite de sódio lisboeta
    } else if (hour >= 1.5 && hour < 5.0) {
      r = 68;  g = 112; b = 205; a = 0.10; // madrugada húmida fria
    } else if (hour >= 5.0 && hour < 7.5) {
      r = 232; g = 148; b = 178; a = 0.09; // alvorada rosada no Tejo
    } else {
      r = 245; g = 236; b = 212; a = 0.04; // dia claro suave
    }

    // Nuance específica do local
    if (zone === "pink_street")      { r = 236; g = 88;  b = 162; a = Math.max(a, 0.10); }
    else if (zone === "elecuente")   { r = 168; g = 64;  b = 245; a = 0.12; }
    else if (zone === "music_box")   { r = 255; g = 128; b = 52;  a = 0.10; }
    else if (zone === "casa")        { r = 235; g = 174; b = 104; a = 0.07; }
    else if (zone === "garagem")     { r = 195; g = 218; b = 240; a = 0.06; }
    else if (zone === "tejo")        { r = 56;  g = 118; b = 188; a = 0.11; }
    else if (zone === "bairro_alto") { r = 242; g = 152; b = 68;  a = 0.09; }

    return `rgba(${r},${g},${b},${a.toFixed(3)})`;
  }

  function setDynamicAtmosphere(zone, hour) {
    if (zone) envState.zone = zone;
    if (typeof hour === "number" && isFinite(hour)) envState.hour = ((hour % 24) + 24) % 24;
    const css = computeAtmosphereTint(envState.zone, envState.hour);
    if (css === envState.lastCss) return;
    envState.lastCss = css;

    let envEl = document.getElementById("filter-env-tint");
    if (!envEl) {
      const overlay = document.getElementById("filter-overlay");
      if (overlay && overlay.parentNode) {
        envEl = document.createElement("div");
        envEl.id = "filter-env-tint";
        envEl.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:6;transition:background-color 1.4s ease;";
        overlay.parentNode.insertBefore(envEl, overlay.nextSibling);
      }
    }
    if (envEl) {
      envEl.style.backgroundColor = css;
      const op = state.presetId === "clean_raw" ? 0 : Math.max(0.25, state.intensity);
      envEl.style.opacity = String(op);
      envEl.style.display = op <= 0.01 ? "none" : "block";
    }
  }

  function loadSaved(defaultPresetId) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY + "_" + (window.GAME_VERSION || "a"));
      if (raw) {
        Object.assign(state, JSON.parse(raw));
        apply();
        return;
      }
    } catch (_) {}
    selectPreset(defaultPresetId || "clean_raw", false);
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY + "_" + (window.GAME_VERSION || "a"), JSON.stringify(state));
    } catch (_) {}
  }

  function selectPreset(id, persist = true) {
    const p = PRESETS.find(x => x.id === id) || PRESETS[0];
    state.presetId = p.id;
    state.contrast = p.contrast;
    state.saturate = p.saturate;
    state.brightness = p.brightness;
    state.scan = p.scan;
    state.vig = p.vig;
    apply();
    if (persist) save();
    return p;
  }

  function updateParam(key, value) {
    state[key] = Number(value);
    apply();
    save();
  }

  function apply() {
    const canvas = document.getElementById("game-canvas");
    const overlay = document.getElementById("filter-overlay");
    const scanlines = document.getElementById("filter-scanlines");
    const vignette = document.getElementById("filter-vignette");
    const p = PRESETS.find(x => x.id === state.presetId) || PRESETS[0];
    const k = state.intensity;

    const c = 1 + (state.contrast - 1) * k;
    const s = 1 + (state.saturate - 1) * k;
    const b = 1 + (state.brightness - 1) * k;
    const sep = p.sepia * k;
    const hue = p.hue * k;
    const bl = p.blur * k;

    if (canvas) {
      const isIdentity = state.presetId === "clean_raw"
        || (Math.abs(c - 1) < 0.01 && Math.abs(s - 1) < 0.01 && Math.abs(b - 1) < 0.01 && sep < 0.01 && Math.abs(hue) < 1 && bl <= 0.05);
      canvas.style.filter = isIdentity
        ? "none"
        : (`contrast(${c.toFixed(2)}) saturate(${s.toFixed(2)}) brightness(${b.toFixed(2)}) sepia(${sep.toFixed(2)}) hue-rotate(${hue.toFixed(0)}deg)` + (bl > 0.05 ? ` blur(${bl.toFixed(2)}px)` : ""));
    }
    if (overlay) {
      const showOv = state.presetId !== "clean_raw" && k > 0.01;
      overlay.style.background = p.tint;
      overlay.style.opacity = String(showOv ? k : 0);
      overlay.style.display = showOv ? "block" : "none";
    }
    if (scanlines) {
      const scOp = state.presetId === "clean_raw" ? 0 : Math.max(0, Math.min(1, state.scan * k));
      scanlines.style.opacity = String(scOp);
      scanlines.style.display = scOp <= 0.01 ? "none" : "block";
    }
    if (vignette) {
      const v = state.presetId === "clean_raw" ? 0 : Math.max(0, Math.min(0.85, state.vig * k));
      vignette.style.background = `radial-gradient(circle at center, rgba(0,0,0,0) 52%, rgba(0,0,0,${v.toFixed(2)}) 100%)`;
      vignette.style.display = v <= 0.01 ? "none" : "block";
    }
    const envEl = document.getElementById("filter-env-tint");
    if (envEl) {
      const envOp = state.presetId === "clean_raw" ? 0 : Math.max(0.25, state.intensity);
      envEl.style.opacity = String(envOp);
      envEl.style.display = envOp <= 0.01 ? "none" : "block";
    }
  }

  return {
    PRESETS,
    getState: () => ({ ...state }),
    loadSaved,
    selectPreset,
    updateParam,
    setDynamicAtmosphere,
    apply
  };
})();
