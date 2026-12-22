/* ============================================================================
   LIGHT GLARE — HALO RADIAL PROGRESSIVO + DIFRAÇÃO NAS PESTANAS (FENDA PALPEBRAL)
   - Cada candeeiro projeta um círculo luminoso que se dissolve suavemente do
     centro (mais brilhante) até às pontas (alfa 0, sem bordas duras).
   - Quando a câmara em 3.ª pessoa olha na direção de uma luz, gera efeito de
     encandeamento realista com traços horizontais desfocados + micro-raios de
     difração palpebral/pestanas (como observar luzes com os olhos semicerrados).
   ============================================================================ */
window.LightGlare = (() => {
  "use strict";

  let radialTex = null;
  let streakTex = null;
  let lamps = [];
  let camForward = null;
  let tmpWorld = null;
  let tmpDir = null;

  function createRadialHaloTexture(THREE) {
    if (radialTex) return radialTex;
    const size = 256;
    const cv = document.createElement("canvas");
    cv.width = size;
    cv.height = size;
    const c = cv.getContext("2d");
    const cx = size * 0.5;
    // Dissolução progressiva suave: núcleo quase branco -> âmbar quente -> pontas a 0
    const g = c.createRadialGradient(cx, cx, 0, cx, cx, cx);
    g.addColorStop(0.00, "rgba(255, 250, 232, 1.00)");
    g.addColorStop(0.14, "rgba(255, 224, 158, 0.86)");
    g.addColorStop(0.32, "rgba(255, 182, 92, 0.44)");
    g.addColorStop(0.58, "rgba(255, 146, 52, 0.14)");
    g.addColorStop(0.82, "rgba(255, 128, 36, 0.035)");
    g.addColorStop(1.00, "rgba(255, 118, 28, 0.00)");
    c.fillStyle = g;
    c.fillRect(0, 0, size, size);
    radialTex = new THREE.CanvasTexture(cv);
    radialTex.needsUpdate = true;
    return radialTex;
  }

  function createDiffractionStreakTexture(THREE) {
    if (streakTex) return streakTex;
    const w = 512;
    const h = 128;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const c = cv.getContext("2d");
    const cx = w * 0.5;
    const cy = h * 0.5;

    // 1. Faixa principal horizontal de difração palpebral (fenda estreita desfocada)
    c.save();
    c.translate(cx, cy);
    c.scale(1.0, 0.17);
    const hMain = c.createRadialGradient(0, 0, 2, 0, 0, w * 0.48);
    hMain.addColorStop(0.00, "rgba(255, 252, 238, 0.96)");
    hMain.addColorStop(0.18, "rgba(255, 226, 165, 0.62)");
    hMain.addColorStop(0.46, "rgba(255, 186, 102, 0.22)");
    hMain.addColorStop(0.78, "rgba(255, 154, 64, 0.05)");
    hMain.addColorStop(1.00, "rgba(255, 140, 48, 0.00)");
    c.fillStyle = hMain;
    c.beginPath();
    c.arc(0, 0, w * 0.48, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // 2. Traços horizontais finos e ligeiramente deslocados (difração pelas pestanas)
    const streaks = [
      { dy: -7,  len: 0.44, th: 2.2, alpha: 0.30 },
      { dy: -2.5, len: 0.48, th: 1.8, alpha: 0.46 },
      { dy:  0,  len: 0.50, th: 2.6, alpha: 0.65 },
      { dy:  3,  len: 0.46, th: 1.7, alpha: 0.42 },
      { dy:  8,  len: 0.40, th: 2.0, alpha: 0.25 }
    ];
    streaks.forEach(s => {
      const half = w * s.len;
      const lg = c.createLinearGradient(cx - half, cy + s.dy, cx + half, cy + s.dy);
      lg.addColorStop(0.00, "rgba(255, 175, 92, 0.00)");
      lg.addColorStop(0.24, `rgba(255, 198, 122, ${(s.alpha * 0.35).toFixed(2)})`);
      lg.addColorStop(0.50, `rgba(255, 250, 234, ${s.alpha.toFixed(2)})`);
      lg.addColorStop(0.76, `rgba(255, 198, 122, ${(s.alpha * 0.35).toFixed(2)})`);
      lg.addColorStop(1.00, "rgba(255, 175, 92, 0.00)");
      c.fillStyle = lg;
      c.fillRect(cx - half, cy + s.dy - s.th * 0.5, half * 2, s.th);
    });

    // 3. Micro-raios subtis inclinados das pestanas (±11°)
    [-0.19, 0.19].forEach(ang => {
      c.save();
      c.translate(cx, cy);
      c.rotate(ang);
      c.scale(1.0, 0.075);
      const rg = c.createRadialGradient(0, 0, 2, 0, 0, w * 0.34);
      rg.addColorStop(0.0, "rgba(255, 246, 224, 0.42)");
      rg.addColorStop(0.45, "rgba(255, 195, 118, 0.12)");
      rg.addColorStop(1.0, "rgba(255, 160, 72, 0.00)");
      c.fillStyle = rg;
      c.beginPath();
      c.arc(0, 0, w * 0.34, 0, Math.PI * 2);
      c.fill();
      c.restore();
    });

    streakTex = new THREE.CanvasTexture(cv);
    streakTex.needsUpdate = true;
    return streakTex;
  }

  function reset() {
    lamps = [];
  }

  function attachLampGlare(THREE, parentGroup, localPos, opts = {}) {
    if (!THREE || !parentGroup) return null;
    if (!camForward) {
      camForward = new THREE.Vector3();
      tmpWorld = new THREE.Vector3();
      tmpDir = new THREE.Vector3();
    }

    const colorHex = opts.color ?? 0xffc070;
    const haloBaseScale = opts.haloScale ?? 3.6;
    const streakBaseW = opts.streakWidth ?? 6.8;
    const streakBaseH = opts.streakHeight ?? 1.55;

    const haloMat = new THREE.SpriteMaterial({
      map: createRadialHaloTexture(THREE),
      color: colorHex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.position.set(localPos.x, localPos.y, localPos.z);
    haloSprite.scale.set(haloBaseScale, haloBaseScale, 1);
    parentGroup.add(haloSprite);

    const streakMat = new THREE.SpriteMaterial({
      map: createDiffractionStreakTexture(THREE),
      color: colorHex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const streakSprite = new THREE.Sprite(streakMat);
    streakSprite.position.set(localPos.x, localPos.y, localPos.z);
    streakSprite.scale.set(streakBaseW, streakBaseH, 1);
    parentGroup.add(streakSprite);

    const entry = {
      haloSprite,
      haloMat,
      streakSprite,
      streakMat,
      haloBaseScale,
      streakBaseW,
      streakBaseH,
      phase: (lamps.length * 1.37) % (Math.PI * 2)
    };
    lamps.push(entry);
    return entry;
  }

  function update(camera, elapsed = 0) {
    if (!camera || lamps.length === 0 || !camForward) return;
    camera.getWorldDirection(camForward);

    const MAX_ACTIVE_GLARE = 8;
    const MAX_GLARE_DIST = 55;
    const active = [];

    for (let i = 0; i < lamps.length; i++) {
      const l = lamps[i];
      if (!l.haloSprite.parent || !l.haloSprite.parent.visible) {
        l.haloSprite.visible = false;
        l.streakSprite.visible = false;
        continue;
      }
      l.haloSprite.getWorldPosition(tmpWorld);
      tmpDir.subVectors(tmpWorld, camera.position);
      const dist = tmpDir.length();
      if (dist < 1.5 || dist > MAX_GLARE_DIST) {
        l.haloSprite.visible = false;
        l.streakSprite.visible = false;
        continue;
      }
      active.push({ l, dist, dx: tmpDir.x, dy: tmpDir.y, dz: tmpDir.z });
    }

    if (active.length > MAX_ACTIVE_GLARE) {
      active.sort((a, b) => a.dist - b.dist);
      for (let i = MAX_ACTIVE_GLARE; i < active.length; i++) {
        active[i].l.haloSprite.visible = false;
        active[i].l.streakSprite.visible = false;
      }
      active.length = MAX_ACTIVE_GLARE;
    }

    for (let i = 0; i < active.length; i++) {
      const { l, dist, dx, dy, dz } = active[i];
      const invD = 1 / dist;
      const dot = camForward.x * dx * invD + camForward.y * dy * invD + camForward.z * dz * invD;
      // Encandeamento ativa progressivamente quando a luz entra de frente no campo de visão da câmara
      const align = Math.max(0, Math.min(1, (dot - 0.58) / 0.40));
      const glare = align * align;
      const distFactor = Math.max(0, Math.min(1, 1 - (dist - 10) / 45)) * Math.min(1, dist / 5.5);
      const shimmer = 0.94 + Math.sin(elapsed * 2.4 + l.phase) * 0.06;

      // Halo circular progressivo: apenas nos 8 candeeiros mais próximos
      l.haloSprite.visible = true;
      const hScale = l.haloBaseScale * (1.0 + glare * 0.38 * distFactor);
      l.haloSprite.scale.set(hScale, hScale, 1);
      l.haloMat.opacity = Math.min(0.95, (0.58 + glare * 0.34) * (0.45 + 0.55 * distFactor) * shimmer);

      // Traços horizontais de difração nas pestanas / fenda palpebral
      const streakAlpha = glare * distFactor * 0.72 * shimmer;
      l.streakMat.opacity = streakAlpha;
      if (streakAlpha > 0.015) {
        l.streakSprite.visible = true;
        const stretch = 0.85 + glare * 0.65;
        l.streakSprite.scale.set(l.streakBaseW * stretch, l.streakBaseH * (0.88 + glare * 0.24), 1);
      } else {
        l.streakSprite.visible = false;
      }
    }
  }

  return {
    reset,
    attachLampGlare,
    update
  };
})();
