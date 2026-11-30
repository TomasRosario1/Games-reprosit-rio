/* ============================================================================
   SISTEMA PARTILHADO DE VARIANTES DE NPCS — COR · VOLUME CORPORAL · ALTURA
   Estilo estilo clássico urbano: peões, público da Elecuente e contactos com silhuetas
   distintas (magro, esguio, médio, atlético, robusto, pesado) e alturas 1.56–1.98m
   ============================================================================ */
window.NPCVariants = (() => {
  "use strict";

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
    m1_start:      { tint: "#d95b96", tintStrength: 0.34, height: 1.70, volX: 0.92, volZ: 0.92, label: "Esguia · 1.70m" },
    m1_gerente:    { tint: "#d9a066", tintStrength: 0.44, height: 1.75, volX: 1.28, volZ: 1.24, label: "Robusto · 1.75m" },
    m2_promotor:   { tint: "#ec4899", tintStrength: 0.48, height: 1.76, volX: 0.90, volZ: 0.90, label: "Elegante · 1.76m" },
    m2_porteiro:   { tint: "#262c38", tintStrength: 0.56, height: 1.97, volX: 1.36, volZ: 1.28, label: "Segurança · 1.97m" },
    m3_realizador: { tint: "#4ea874", tintStrength: 0.44, height: 1.84, volX: 0.86, volZ: 0.88, label: "Magro · 1.84m" }
  };

  // Combinação determinística (passos primos para evitar repetições lado a lado)
  function getVariant(index, isFem = false) {
    const col = COLORS[(index * 5 + (isFem ? 3 : 0)) % COLORS.length];
    const vol = VOLUMES[(index * 7 + (isFem ? 1 : 0)) % VOLUMES.length];
    const hArr = isFem ? HEIGHTS_F : HEIGHTS_M;
    const height = hArr[(index * 11 + (isFem ? 2 : 0)) % hArr.length];
    return {
      tint: col.hex,
      colorLabel: col.label,
      tintStrength: col.strength,
      height,
      volX: vol.volX,
      volZ: vol.volZ,
      volumeLabel: vol.label,
      speedMult: vol.speedMult * (height / 1.78),
      summary: `${col.label} · ${vol.label} · ${height.toFixed(2)}m`
    };
  }

  // 12 variantes explícitas intercaladas (Homem · Mulher · Homem · Mulher) de COR + VOLUME + ALTURA!
  const SHOWCASE_PEDS = [
    { modelKey: "emmet",  isFem: false, colIdx: 0,  volIdx: 0, height: 1.62 }, // 1. H · Baixo & Magro
    { modelKey: "denise", isFem: true,  colIdx: 7,  volIdx: 0, height: 1.56 }, // 2. M · Baixa & Magra
    { modelKey: "emmet",  isFem: false, colIdx: 1,  volIdx: 1, height: 1.74 }, // 3. H · Esguio
    { modelKey: "denise", isFem: true,  colIdx: 4,  volIdx: 1, height: 1.65 }, // 4. M · Esguia
    { modelKey: "emmet",  isFem: false, colIdx: 2,  volIdx: 2, height: 1.82 }, // 5. H · Médio
    { modelKey: "denise", isFem: true,  colIdx: 6,  volIdx: 2, height: 1.73 }, // 6. M · Média
    { modelKey: "emmet",  isFem: false, colIdx: 3,  volIdx: 3, height: 1.90 }, // 7. H · Alto & Atlético
    { modelKey: "denise", isFem: true,  colIdx: 10, volIdx: 3, height: 1.82 }, // 8. M · Alta & Atlética
    { modelKey: "emmet",  isFem: false, colIdx: 5,  volIdx: 4, height: 1.76 }, // 9. H · Robusto
    { modelKey: "denise", isFem: true,  colIdx: 9,  volIdx: 4, height: 1.70 }, // 10. M · Robusta
    { modelKey: "emmet",  isFem: false, colIdx: 8,  volIdx: 5, height: 1.98 }, // 11. H · Gigante & Largo
    { modelKey: "denise", isFem: true,  colIdx: 12, volIdx: 5, height: 1.87 }  // 12. M · Alta & Larga
  ].map(s => {
    const c = COLORS[s.colIdx];
    const v = VOLUMES[s.volIdx];
    return {
      modelKey: s.modelKey,
      name: `${s.isFem ? "Peão Feminino" : "Peão Masculino"} · ${v.label}`,
      sub: `${c.label} · ${s.height.toFixed(2)}m · Vol ${v.volX.toFixed(2)}x`,
      tintHex: c.hex,
      tintStrength: c.strength,
      height: s.height,
      volX: v.volX,
      volZ: v.volZ,
      accent: c.hex
    };
  });

  return {
    COLORS,
    VOLUMES,
    MISSION_PROFILES,
    SHOWCASE_PEDS,
    getVariant
  };
})();
