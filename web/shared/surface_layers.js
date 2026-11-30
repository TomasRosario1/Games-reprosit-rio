/* ============================================================================
   SURFACE LAYERS — REGRA ANTI-SOBREPOSIÇÃO DE TEXTURAS (ZERO Z-FIGHTING)
   Garante que duas texturas diferentes NUNCA ocupam o mesmo plano exato (X,Y,Z).
   Partilhado pela Versão A (Three.js), Versão B (Babylon.js) e Mini-Blender.
   ============================================================================ */
window.SurfaceLayers = (() => {
  const MIN_SEP = 0.018;      // Separação mínima vertical (1,8 cm) entre superfícies horizontais distintas
  const COPLANAR_EPS = 0.014; // Tolerância para detetar faces coplanares em conflito
  const OVERLAP_MIN = 0.06;   // Área mínima XZ (6 cm) para considerar sobreposição real

  // Hierarquia oficial de alturas (sem qualquer plano coincidente)
  const Y = Object.freeze({
    WATER: -2.20,
    PENINSULA_TOP: 0.00,
    BUILDING_BASE: 0.02,
    ROAD_MAIN: 0.04,
    ROTUNDA_TOP: 0.065,
    ROAD_MARKINGS: 0.08,
    TEST_PARK_TOP: 0.14,
    GARAGE_FLOOR_TOP: 0.16,
    SIDEWALK_TOP: 0.18,
    LOBBY_FLOOR_TOP: 0.18,
    KERB_TOP: 0.20,
    VENUE_FLOOR_TOP: 0.20,
    DANCE_TILES_Y: 0.24,
    RC_EXT_TOP: 3.96,          // R/C termina 24 cm abaixo do taco 4.20 (nunca pisca no chão do 1.º Direito!)
    FLOOR_1_DIR_BOT: 3.98,
    FLOOR_1_DIR_TOP: 4.20,
    RUG_TOP: 4.235,
    INSET_TILE_BOT: 4.206,
    INSET_TILE_TOP: 4.26,
    CEIL_1_DIR_BOT: 8.00,
    CEIL_1_DIR_TOP: 8.24,
    UPPER_SALDANHA_BOT: 8.26
  });

  let surfaces = [];
  let reservedBoxes = [];
  let reservedCircles = [];
  let osmSkipped = 0;
  let conflicts = [];
  let autoFixed = 0;

  function reset() {
    surfaces = [];
    reservedBoxes = [];
    reservedCircles = [];
    osmSkipped = 0;
    conflicts = [];
    autoFixed = 0;
  }

  function addReservedFootprint(minX, maxX, minZ, maxZ, label = "zona") {
    reservedBoxes.push({
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      label
    });
  }

  function addReservedCircle(cx, cz, radius, label = "circulo") {
    reservedCircles.push({ cx, cz, r: radius, label });
  }

  function boxesOverlapXZ(a, b, margin = 0) {
    return (a.maxX + margin) > b.minX && (a.minX - margin) < b.maxX
        && (a.maxZ + margin) > b.minZ && (a.minZ - margin) < b.maxZ;
  }

  function boxOverlapsCircleXZ(box, c, margin = 0) {
    const cx = Math.max(box.minX, Math.min(c.cx, box.maxX));
    const cz = Math.max(box.minZ, Math.min(c.cz, box.maxZ));
    const dx = cx - c.cx;
    const dz = cz - c.cz;
    const rr = c.r + margin;
    return (dx * dx + dz * dz) < (rr * rr);
  }

  // Verifica se um edifício/terreno pode ser colocado sem invadir ruas, passeios, rotunda ou outros prédios
  function isFootprintClear(minX, maxX, minZ, maxZ, margin = 0.6) {
    const box = {
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ)
    };
    for (let i = 0; i < reservedBoxes.length; i++) {
      if (boxesOverlapXZ(box, reservedBoxes[i], margin)) {
        osmSkipped++;
        return false;
      }
    }
    for (let i = 0; i < reservedCircles.length; i++) {
      if (boxOverlapsCircleXZ(box, reservedCircles[i], margin)) {
        osmSkipped++;
        return false;
      }
    }
    return true;
  }

  // Guarda em tempo real: impede duas caixas com texturas diferentes de partilhar o mesmo plano horizontal (Z-fighting)
  function enforceBoxNoOverlap(spec) {
    const w = spec.w, h = spec.h, d = spec.d;
    let x = spec.x, y = spec.y, z = spec.z;
    const matId = spec.matId || "default";
    const label = spec.label || "mesh";
    const minX = x - w / 2, maxX = x + w / 2;
    const minZ = z - d / 2, maxZ = z + d / 2;
    let minY = y - h / 2, maxY = y + h / 2;

    if (!spec.skipCheck && w >= 0.4 && d >= 0.4) {
      let guardIter = 0;
      while (guardIter < 4) {
        let hit = null;
        for (let i = 0; i < surfaces.length; i++) {
          const s = surfaces[i];
          if (s.matId === matId) continue; // Mesma textura contínua não gera conflito entre 2 materiais
          const ox = Math.min(maxX, s.maxX) - Math.max(minX, s.minX);
          const oz = Math.min(maxZ, s.maxZ) - Math.max(minZ, s.minZ);
          if (ox <= OVERLAP_MIN || oz <= OVERLAP_MIN) continue;

          // Duas faces superiores coplanares no exato mesmo Y (ex: chão vs topo do prédio!)
          if (Math.abs(maxY - s.maxY) < COPLANAR_EPS) {
            hit = { other: s, kind: "coplanar_top" };
            break;
          }
        }
        if (!hit) break;

        conflicts.push({
          label,
          other: hit.other.label,
          kind: hit.kind,
          y: Number(maxY.toFixed(4))
        });
        // Separa automaticamente: se for piso fino (< 0.45m), eleva ligeiramente; se for bloco alto, baixa o topo
        if (h < 0.45) {
          y += MIN_SEP;
        } else {
          y -= MIN_SEP;
        }
        minY = y - h / 2;
        maxY = y + h / 2;
        autoFixed++;
        guardIter++;
      }
    }

    if (w >= 0.4 && d >= 0.4) {
      surfaces.push({ minX, maxX, minY, maxY, minZ, maxZ, matId, label });
    }
    return { x, y, z };
  }

  function registerHorizontalPlane(cx, cz, w, d, y, matId, label = "plane") {
    return enforceBoxNoOverlap({ w, h: 0.008, d, x: cx, y, z: cz, matId, label });
  }

  function getAuditReport() {
    return {
      surfacesCount: surfaces.length,
      reservedFootprints: reservedBoxes.length + reservedCircles.length,
      osmSkipped,
      rawConflicts: conflicts.length,
      autoFixed,
      conflicts: conflicts.slice(0, 20)
    };
  }

  return {
    Y,
    MIN_SEP,
    reset,
    addReservedFootprint,
    addReservedCircle,
    isFootprintClear,
    enforceBoxNoOverlap,
    registerHorizontalPlane,
    getAuditReport
  };
})();
