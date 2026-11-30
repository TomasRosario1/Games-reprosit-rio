/* ============================================================================
   22 FILTROS VISUAIS EDITÁVEIS (PS1, PS2 GTA SA/III/VC, XBOX 360 GTA IV, CRT…)
   ============================================================================ */
window.FiltersSystem = (() => {
  const STORAGE_KEY = "album_exp_filters_v1";

  const PRESETS = [
    { id: "ps2_sa",      name: "PS2 · GTA San Andreas",     cat: "PS2",      contrast: 1.14, saturate: 1.18, brightness: 1.02, sepia: 0.24, hue: -6,   blur: 0,    tint: "rgba(255,154,54,0.11)",  scan: 0.14, vig: 0.42 },
    { id: "ps2_gta3",    name: "PS2 · GTA III Liberty",     cat: "PS2",      contrast: 1.18, saturate: 0.78, brightness: 0.94, sepia: 0.08, hue: 14,   blur: 0.2,  tint: "rgba(42,90,140,0.16)",   scan: 0.18, vig: 0.52 },
    { id: "ps2_vc",      name: "PS2 · Vice City Néon",      cat: "PS2",      contrast: 1.16, saturate: 1.42, brightness: 1.05, sepia: 0.04, hue: -14,  blur: 0,    tint: "rgba(236,72,153,0.13)",  scan: 0.12, vig: 0.36 },
    { id: "x360_gta4",   name: "Xbox 360 · GTA IV Cinza",   cat: "Xbox 360", contrast: 1.24, saturate: 0.62, brightness: 0.95, sepia: 0.26, hue: 4,    blur: 0,    tint: "rgba(130,118,92,0.15)",  scan: 0.04, vig: 0.55 },
    { id: "x360_hd",     name: "Xbox 360 · HD Bloom",       cat: "Xbox 360", contrast: 1.20, saturate: 1.08, brightness: 1.06, sepia: 0.06, hue: 0,    blur: 0,    tint: "rgba(255,215,150,0.08)", scan: 0,    vig: 0.34 },
    { id: "ps1_raw",     name: "PS1 · Clássico 1998",       cat: "PS1",      contrast: 1.26, saturate: 0.88, brightness: 0.96, sepia: 0.12, hue: 0,    blur: 0.4,  tint: "rgba(95,110,120,0.12)",  scan: 0.34, vig: 0.50 },
    { id: "ps1_dither",  name: "PS1 · Noite Dither",        cat: "PS1",      contrast: 1.32, saturate: 0.72, brightness: 0.90, sepia: 0.14, hue: 8,    blur: 0.5,  tint: "rgba(38,52,85,0.18)",    scan: 0.42, vig: 0.58 },
    { id: "ps2_interl",  name: "PS2 · Interlaced 480i",     cat: "PS2",      contrast: 1.12, saturate: 1.05, brightness: 1.00, sepia: 0.10, hue: 0,    blur: 0.25, tint: "rgba(255,190,110,0.06)", scan: 0.32, vig: 0.42 },
    { id: "crt_sony",    name: "TV CRT · Trinitron",        cat: "Retro",    contrast: 1.22, saturate: 1.25, brightness: 1.02, sepia: 0.05, hue: 0,    blur: 0.2,  tint: "rgba(120,165,255,0.06)", scan: 0.46, vig: 0.62 },
    { id: "vhs_2002",    name: "VHS · Fita 2002",           cat: "Retro",    contrast: 1.15, saturate: 0.84, brightness: 1.03, sepia: 0.28, hue: -8,   blur: 0.65, tint: "rgba(180,95,160,0.12)",  scan: 0.38, vig: 0.58 },
    { id: "lisbon_gold", name: "Lisboa · Sódio Âmbar",      cat: "Lisboa",   contrast: 1.14, saturate: 1.15, brightness: 1.00, sepia: 0.32, hue: -10,  blur: 0,    tint: "rgba(255,148,42,0.16)",  scan: 0.08, vig: 0.46 },
    { id: "lisbon_rain", name: "Lisboa · Noite Húmida",     cat: "Lisboa",   contrast: 1.22, saturate: 0.88, brightness: 0.94, sepia: 0.04, hue: 16,   blur: 0,    tint: "rgba(35,105,175,0.18)",  scan: 0.06, vig: 0.52 },
    { id: "samuka_pink", name: "DJ Samuka · Rosa Club",     cat: "Banda",    contrast: 1.16, saturate: 1.38, brightness: 1.03, sepia: 0.04, hue: -18,  blur: 0,    tint: "rgba(236,72,153,0.18)",  scan: 0.08, vig: 0.44 },
    { id: "nero_red",    name: "Nero Dancho · Bordeaux",    cat: "Banda",    contrast: 1.22, saturate: 1.18, brightness: 0.96, sepia: 0.16, hue: -12,  blur: 0,    tint: "rgba(199,51,46,0.16)",   scan: 0.10, vig: 0.52 },
    { id: "delyk_blue",  name: "Delyk · Azul Noite",        cat: "Banda",    contrast: 1.18, saturate: 1.08, brightness: 0.98, sepia: 0.02, hue: 18,   blur: 0,    tint: "rgba(41,128,173,0.17)",  scan: 0.08, vig: 0.48 },
    { id: "santana_grn", name: "Santana · Verde Bomber",    cat: "Banda",    contrast: 1.16, saturate: 1.12, brightness: 0.99, sepia: 0.10, hue: 22,   blur: 0,    tint: "rgba(51,143,82,0.15)",   scan: 0.08, vig: 0.46 },
    { id: "noir_pb",     name: "Cinema Noir · P&B",         cat: "Cinema",   contrast: 1.42, saturate: 0.00, brightness: 0.98, sepia: 0.05, hue: 0,    blur: 0,    tint: "rgba(0,0,0,0)",          scan: 0.14, vig: 0.66 },
    { id: "film_35mm",   name: "Película 35mm Videoclip",   cat: "Cinema",   contrast: 1.16, saturate: 1.10, brightness: 1.02, sepia: 0.18, hue: -4,   blur: 0,    tint: "rgba(242,183,5,0.09)",   scan: 0.06, vig: 0.48 },
    { id: "dreamcast",   name: "Dreamcast · Nítido 2000",   cat: "Retro",    contrast: 1.10, saturate: 1.26, brightness: 1.06, sepia: 0.00, hue: 0,    blur: 0,    tint: "rgba(255,255,255,0.03)", scan: 0.06, vig: 0.28 },
    { id: "arcade_neon", name: "Arcade · Elecuente",        cat: "Club",     contrast: 1.24, saturate: 1.50, brightness: 1.00, sepia: 0.00, hue: -10,  blur: 0,    tint: "rgba(170,60,255,0.16)",  scan: 0.16, vig: 0.46 },
    { id: "cctv_cam",    name: "Câmara Vigilância Saldanha",cat: "Especial", contrast: 1.35, saturate: 0.25, brightness: 1.04, sepia: 0.10, hue: 55,   blur: 0.35, tint: "rgba(40,180,95,0.16)",   scan: 0.48, vig: 0.60 },
    { id: "clean_raw",   name: "Limpo · Sem Filtro",        cat: "Base",     contrast: 1.00, saturate: 1.00, brightness: 1.00, sepia: 0.00, hue: 0,    blur: 0,    tint: "rgba(0,0,0,0)",          scan: 0.00, vig: 0.20 }
  ];

  let state = {
    presetId: "ps2_sa",
    intensity: 1.0,
    contrast: 1.14,
    saturate: 1.18,
    brightness: 1.02,
    scan: 0.14,
    vig: 0.42
  };

  function loadSaved(defaultPresetId) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY + "_" + (window.GAME_VERSION || "a"));
      if (raw) {
        Object.assign(state, JSON.parse(raw));
        apply();
        return;
      }
    } catch (_) {}
    selectPreset(defaultPresetId || "ps2_sa", false);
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
      canvas.style.filter = `contrast(${c.toFixed(2)}) saturate(${s.toFixed(2)}) brightness(${b.toFixed(2)}) sepia(${sep.toFixed(2)}) hue-rotate(${hue.toFixed(0)}deg)` + (bl > 0.05 ? ` blur(${bl.toFixed(2)}px)` : "");
    }
    if (overlay) {
      overlay.style.background = p.tint;
      overlay.style.opacity = String(k);
    }
    if (scanlines) {
      scanlines.style.opacity = String(Math.max(0, Math.min(1, state.scan * k)));
    }
    if (vignette) {
      const v = Math.max(0, Math.min(0.85, state.vig * k));
      vignette.style.background = `radial-gradient(circle at center, rgba(0,0,0,0) 52%, rgba(0,0,0,${v.toFixed(2)}) 100%)`;
    }
  }

  return {
    PRESETS,
    getState: () => ({ ...state }),
    loadSaved,
    selectPreset,
    updateParam,
    apply
  };
})();
