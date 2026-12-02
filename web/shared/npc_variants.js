/* ============================================================================
   SISTEMA PARTILHADO DE VARIANTES E 6 GRUPOS URBANOS DE NPCS
   - 6 grupos urbanos lisboetas com comportamento distinto:
     beto, alternativo, chunga, emo, normal, indie
   - 16 paletas urbanas, 6 volumes corporais (0.82x–1.40x) e alturas (1.56–1.98m)
   ============================================================================ */
window.NPCVariants = (() => {
  "use strict";

  const GROUPS = [
    {
      id: "beto",
      label: "Beto",
      speedMult: 1.04,
      reactMode: "indignant_flee", // recua depressa e indignado ao levar soco
      pauseChance: 0.14,
      chatterTone: "formal",
      preferredColors: [1, 9, 12, 15]
    },
    {
      id: "alternativo",
      label: "Alternativo",
      speedMult: 0.96,
      reactMode: "chill_stepback", // recua calmo e comenta
      pauseChance: 0.24,
      chatterTone: "artistico",
      preferredColors: [4, 7, 8, 10]
    },
    {
      id: "chunga",
      label: "Chunga",
      speedMult: 1.12,
      reactMode: "confront", // encara o jogador e responde duro
      pauseChance: 0.10,
      chatterTone: "rua",
      preferredColors: [0, 2, 8, 11]
    },
    {
      id: "emo",
      label: "Emo",
      speedMult: 0.86,
      reactMode: "shy_flee", // passo mais lento e recolhido
      pauseChance: 0.28,
      chatterTone: "introspetivo",
      preferredColors: [4, 8, 10, 14]
    },
    {
      id: "normal",
      label: "Normal",
      speedMult: 1.00,
      reactMode: "startled", // reação quotidiana normal
      pauseChance: 0.16,
      chatterTone: "quotidiano",
      preferredColors: [1, 3, 5, 9, 13, 15]
    },
    {
      id: "indie",
      label: "Indie",
      speedMult: 0.94,
      reactMode: "curious", // pára mais vezes a curtir a música
      pauseChance: 0.26,
      chatterTone: "musical",
      preferredColors: [3, 6, 11, 13, 14]
    }
  ];

  const COLORS = [
    { hex: "#d94040", label: "Vermelho Urbano", strength: 0.45 },
    { hex: "#2b6cb0", label: "Azul Ganga",      strength: 0.48 },
    { hex: "#2f9e5b", label: "Verde Grove",     strength: 0.46 },
    { hex: "#e0a82e", label: "Amarelo Ouro",    strength: 0.44 },
    { hex: "#9b4dca", label: "Roxo Noite",      strength: 0.46 },
    { hex: "#e06c32", label: "Laranja Cobre",   strength: 0.45 },
    { hex: "#28a8a8", label: "Turquesa",        strength: 0.46 },
    { hex: "#d95b96", label: "Rosa Club",       strength: 0.48 },
    { hex: "#303642", label: "Preto Carvão",    strength: 0.52 },
    { hex: "#c7b699", label: "Bege Areia",      strength: 0.42 },
    { hex: "#7a2e3a", label: "Bordô Lisboa",    strength: 0.48 },
    { hex: "#5c7c48", label: "Verde Tropa",     strength: 0.44 },
    { hex: "#4a90d9", label: "Azul Céu",        strength: 0.44 },
    { hex: "#c97848", label: "Terracota",       strength: 0.44 },
    { hex: "#8b6bb8", label: "Lavanda",         strength: 0.44 },
    { hex: "#d2d7e0", label: "Cinza Claro",     strength: 0.40 }
  ];

  const VOLUMES = [
    { id: "magro",    label: "Magro",    volX: 0.82, volZ: 0.84, speedMult: 1.08 },
    { id: "esguio",   label: "Esguio",   volX: 0.91, volZ: 0.92, speedMult: 1.04 },
    { id: "medio",    label: "Médio",    volX: 1.00, volZ: 1.00, speedMult: 1.00 },
    { id: "atletico", label: "Atlético", volX: 1.14, volZ: 1.08, speedMult: 1.02 },
    { id: "robusto",  label: "Robusto",  volX: 1.27, volZ: 1.23, speedMult: 0.92 },
    { id: "pesado",   label: "Largo",    volX: 1.40, volZ: 1.35, speedMult: 0.85 }
  ];

  const HEIGHTS_M = [1.62, 1.70, 1.78, 1.85, 1.92, 1.98];
  const HEIGHTS_F = [1.56, 1.62, 1.68, 1.74, 1.81, 1.87];

  // Perfis característicos para os 5 NPCs de missão
  const MISSION_PROFILES = {
    m1_start:      { tint: "#d95b96", tintStrength: 0.34, height: 1.70, volX: 0.92, volZ: 0.92, label: "Esguia · 1.70m",    groupId: "indie" },
    m1_gerente:    { tint: "#d9a066", tintStrength: 0.44, height: 1.75, volX: 1.28, volZ: 1.24, label: "Robusto · 1.75m",   groupId: "normal" },
    m2_promotor:   { tint: "#ec4899", tintStrength: 0.48, height: 1.76, volX: 0.90, volZ: 0.90, label: "Elegante · 1.76m",  groupId: "alternativo" },
    m2_porteiro:   { tint: "#262c38", tintStrength: 0.56, height: 1.97, volX: 1.36, volZ: 1.28, label: "Segurança · 1.97m", groupId: "chunga" },
    m3_realizador: { tint: "#4ea874", tintStrength: 0.44, height: 1.84, volX: 0.86, volZ: 0.88, label: "Magro · 1.84m",     groupId: "indie" }
  };

  function normalizeGroupId(raw) {
    const k = String(raw || "").toLowerCase().trim();
    if (k === "urbano" || k === "chunga") return "chunga";
    if (k === "casual" || k === "normal") return "normal";
    if (k === "beto" || k === "alternativo" || k === "emo" || k === "indie") return k;
    return "normal";
  }

  function getGroup(groupId) {
    const id = normalizeGroupId(groupId);
    return GROUPS.find(g => g.id === id) || GROUPS[4];
  }

  // Combinação determinística (passos primos para evitar repetições lado a lado)
  function getVariant(index, isFem = false) {
    const grp = GROUPS[(index * 5 + (isFem ? 2 : 0)) % GROUPS.length];
    const pref = grp.preferredColors;
    const colIdx = pref[(index + (isFem ? 1 : 0)) % pref.length];
    const col = COLORS[colIdx % COLORS.length];
    const vol = VOLUMES[(index * 7 + (isFem ? 1 : 0)) % VOLUMES.length];
    const hArr = isFem ? HEIGHTS_F : HEIGHTS_M;
    const height = hArr[(index * 11 + (isFem ? 2 : 0)) % hArr.length];
    return {
      groupId: grp.id,
      groupLabel: grp.label,
      behavior: {
        reactMode: grp.reactMode,
        pauseChance: grp.pauseChance,
        chatterTone: grp.chatterTone,
        speedMult: grp.speedMult
      },
      tint: col.hex,
      colorLabel: col.label,
      tintStrength: col.strength,
      height,
      volX: vol.volX,
      volZ: vol.volZ,
      volumeLabel: vol.label,
      speedMult: vol.speedMult * grp.speedMult * (height / 1.78),
      summary: `${grp.label} · ${col.label} · ${vol.label} · ${height.toFixed(2)}m`
    };
  }

  // 12 variantes explícitas intercaladas (Homem · Mulher · Homem · Mulher) de GRUPO + COR + VOLUME + ALTURA!
  const SHOWCASE_PEDS = [
    { modelKey: "emmet",  isFem: false, colIdx: 0,  volIdx: 0, height: 1.62, groupId: "chunga" },
    { modelKey: "denise", isFem: true,  colIdx: 7,  volIdx: 0, height: 1.56, groupId: "alternativo" },
    { modelKey: "emmet",  isFem: false, colIdx: 1,  volIdx: 1, height: 1.74, groupId: "beto" },
    { modelKey: "denise", isFem: true,  colIdx: 4,  volIdx: 1, height: 1.65, groupId: "emo" },
    { modelKey: "emmet",  isFem: false, colIdx: 2,  volIdx: 2, height: 1.82, groupId: "normal" },
    { modelKey: "denise", isFem: true,  colIdx: 6,  volIdx: 2, height: 1.73, groupId: "indie" },
    { modelKey: "emmet",  isFem: false, colIdx: 3,  volIdx: 3, height: 1.90, groupId: "beto" },
    { modelKey: "denise", isFem: true,  colIdx: 10, volIdx: 3, height: 1.82, groupId: "alternativo" },
    { modelKey: "emmet",  isFem: false, colIdx: 5,  volIdx: 4, height: 1.76, groupId: "normal" },
    { modelKey: "denise", isFem: true,  colIdx: 9,  volIdx: 4, height: 1.70, groupId: "indie" },
    { modelKey: "emmet",  isFem: false, colIdx: 8,  volIdx: 5, height: 1.98, groupId: "chunga" },
    { modelKey: "denise", isFem: true,  colIdx: 12, volIdx: 5, height: 1.87, groupId: "emo" }
  ].map(s => {
    const c = COLORS[s.colIdx];
    const v = VOLUMES[s.volIdx];
    const g = getGroup(s.groupId);
    return {
      modelKey: s.modelKey,
      groupId: g.id,
      groupLabel: g.label,
      name: `${s.isFem ? "Peão Feminino" : "Peão Masculino"} · ${g.label}`,
      sub: `${v.label} · ${c.label} · ${s.height.toFixed(2)}m`,
      tintHex: c.hex,
      tintStrength: c.strength,
      height: s.height,
      volX: v.volX,
      volZ: v.volZ,
      accent: c.hex
    };
  });

  // Distribuição oficial de animações de festa (espelhada 1-a-1 com AnimationPackLibrary.cs na Unity):
  //  - 90% -> dance: Shy Dancing 1 (132 BPM, ginga discreta de pista)
  //  -  9% -> MC Sample - Believable 3D Animations (dança natural)
  //  -  1% -> Human Dance Animations FREE (dançarino raro em destaque)
  const PARTY_DANCE_PROFILES = {
    shy_dancing_1: {
      id: "shy_dancing_1",
      pack: "dance: Shy Dancing 1",
      weight: 0.90,
      bpm: 132,
      animSpeedMin: 0.72,
      animSpeedMax: 0.84,
      swayAmp: 0.036,
      bounceAmp: 0.014,
      yawAmp: 0.07
    },
    mc_natural_dance: {
      id: "mc_natural_dance",
      pack: "MC Sample - Believable 3D Animations",
      weight: 0.09,
      bpm: 124,
      animSpeedMin: 0.96,
      animSpeedMax: 1.08,
      swayAmp: 0.075,
      bounceAmp: 0.028,
      yawAmp: 0.14
    },
    human_dance_rare: {
      id: "human_dance_rare",
      pack: "Human Dance Animations FREE",
      weight: 0.01,
      bpm: 136,
      animSpeedMin: 1.24,
      animSpeedMax: 1.36,
      swayAmp: 0.135,
      bounceAmp: 0.048,
      yawAmp: 0.28
    }
  };

  function pickPartyDanceProfile(roll01) {
    const r = (typeof roll01 === "number" && isFinite(roll01))
      ? Math.max(0, Math.min(1, roll01))
      : Math.random();
    const prof = (r < 0.01)
      ? PARTY_DANCE_PROFILES.human_dance_rare
      : (r < 0.10 ? PARTY_DANCE_PROFILES.mc_natural_dance : PARTY_DANCE_PROFILES.shy_dancing_1);
    const animSpeed = prof.animSpeedMin + Math.random() * (prof.animSpeedMax - prof.animSpeedMin);
    return { ...prof, animSpeed };
  }

  return {
    GROUPS,
    COLORS,
    VOLUMES,
    MISSION_PROFILES,
    SHOWCASE_PEDS,
    PARTY_DANCE_PROFILES,
    getGroup,
    getVariant,
    pickPartyDanceProfile
  };
})();
