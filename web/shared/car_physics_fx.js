/* ============================================================================
   CAR PHYSICS, PROGRESSIVE DAMAGE, SKIDMARKS, TIRE SMOKE & PED HIT ENGINE
   Motor automóvel dedicado exclusivamente a carros:
     - Física 2D de derrapagem (Pacejka lateral slip + travão de mão), caixa
       automática de 5 velocidades, suspensão 4 cantos, marcas de pneu no
       asfalto (skidmarks), fumo dos pneus, colisão OBB/SAT carro-mundo e
       carro-carro, dano progressivo com fumo/fogo no capô e física de
       atropelamento de peões com queda e recuperação!
     - Frota 100% carros de passageiros (Monza, Táxi, Sedan, Hatchback,
       Compacto, Carrinha, SUV, Pickup, Polícia) com rodas 3D independentes
       que viram e giram + peças destacáveis em colisão!
   ============================================================================ */
window.CarPhysicsFX = (() => {
  "use strict";

  const G = 9.81;
  const GEAR_FRAC = [0.22, 0.40, 0.58, 0.78, 1.04];

  const CAR_TUNES = {
    monza:   { label: "Monza SL/E 84",          vmax: 30, accel: 12.8, grip: 1.12, mass: 1180, len: 4.30, isSculpted: false },
    taxi:    { label: "Táxi de Lisboa",         vmax: 28, accel: 11.8, grip: 1.10, mass: 1320, len: 4.26, isSculpted: false },
    sedan:   { label: "Sedan Clássico",         vmax: 29, accel: 12.0, grip: 1.10, mass: 1340, len: 4.22, isSculpted: false },
    hatch:   { label: "Hatchback Urbano",       vmax: 27, accel: 11.6, grip: 1.12, mass: 1120, len: 3.96, isSculpted: false },
    coupe:   { label: "Hatchback Urbano",       vmax: 27, accel: 11.6, grip: 1.12, mass: 1120, len: 3.96, isSculpted: false },
    compact: { label: "Compacto Citadino",      vmax: 25, accel: 11.2, grip: 1.14, mass: 1020, len: 3.74, isSculpted: true },
    wagon:   { label: "Carrinha Familiar",      vmax: 27, accel: 11.0, grip: 1.08, mass: 1460, len: 4.54, isSculpted: true },
    suv:     { label: "SUV Urbano",             vmax: 26, accel: 10.6, grip: 1.04, mass: 1780, len: 4.48, isSculpted: true },
    pickup:  { label: "Pickup de Carga",        vmax: 25, accel: 10.4, grip: 1.02, mass: 1860, len: 4.68, isSculpted: true },
    police:  { label: "Polícia Municipal PSP",  vmax: 33, accel: 14.2, grip: 1.16, mass: 1480, len: 4.44, isSculpted: true }
  };

  function getTune(kind) {
    return CAR_TUNES[kind] || CAR_TUNES.sedan;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function gripCurve(x) { return Math.sin(1.5 * Math.atan(1.8 * x)); }

  // ============================================================================
  // 1. MODELOS 3D ESCULPIDOS (GENERIC PASSENGER CAR PACK · COMRADE1280 STYLE)
  //    Silhueta real extrudida, vidros transparentes, interior com bancos/volante
  //    e 4 rodas independentes que viram e rodam!
  // ============================================================================
  const SCULPT_PROFILES = {
    compact: {
      w: 1.68, wheelR: 0.30, wheelW: 0.21, frontAxleZ: 1.14, rearAxleZ: -1.16, rideY: 0.20,
      roofH: 1.38, cabinZ0: -0.96, cabinZ1: 0.62,
      // Perfil lateral (z, y) de trás para a frente (sentido +Z)
      pts: [[-1.84, 0.22], [-1.86, 0.72], [-1.52, 1.36], [-0.28, 1.38], [0.46, 1.32], [1.02, 0.86], [1.80, 0.74], [1.86, 0.44], [1.82, 0.22]]
    },
    wagon: {
      w: 1.78, wheelR: 0.33, wheelW: 0.23, frontAxleZ: 1.38, rearAxleZ: -1.36, rideY: 0.22,
      roofH: 1.44, cabinZ0: -1.55, cabinZ1: 0.76,
      pts: [[-2.24, 0.24], [-2.26, 0.84], [-1.96, 1.42], [-0.15, 1.44], [0.68, 1.40], [1.34, 0.90], [2.18, 0.78], [2.25, 0.46], [2.20, 0.24]]
    },
    suv: {
      w: 1.92, wheelR: 0.39, wheelW: 0.27, frontAxleZ: 1.36, rearAxleZ: -1.34, rideY: 0.30,
      roofH: 1.74, cabinZ0: -1.48, cabinZ1: 0.78,
      pts: [[-2.20, 0.32], [-2.22, 1.02], [-1.96, 1.72], [0.64, 1.74], [1.26, 1.12], [2.16, 1.02], [2.22, 0.56], [2.16, 0.32]]
    },
    pickup: {
      w: 1.92, wheelR: 0.39, wheelW: 0.27, frontAxleZ: 1.44, rearAxleZ: -1.42, rideY: 0.30,
      roofH: 1.72, cabinZ0: -0.42, cabinZ1: 0.86, isPickup: true,
      pts: [[-2.32, 0.32], [-2.34, 1.02], [-0.52, 1.02], [-0.46, 1.70], [0.76, 1.72], [1.34, 1.10], [2.24, 1.02], [2.32, 0.56], [2.26, 0.32]]
    },
    police: {
      w: 1.82, wheelR: 0.33, wheelW: 0.23, frontAxleZ: 1.36, rearAxleZ: -1.34, rideY: 0.22,
      roofH: 1.44, cabinZ0: -1.04, cabinZ1: 0.72, isPolice: true,
      pts: [[-2.18, 0.24], [-2.20, 0.80], [-1.52, 0.86], [-1.06, 1.42], [0.58, 1.44], [1.24, 0.88], [2.14, 0.76], [2.20, 0.44], [2.14, 0.24]]
    }
  };

  // ============================================================================
  // 1B. LOD LEVE DE RODAS AOS 20 KM/H (3D FIEL < 20 KM/H -> DISCO MOTION-BLUR >= 20 KM/H)
  //     A textura do disco giratório replica exatamente as cores, proporções e raios
  //     da roda parada de cada carro (cacheada por paleta + 2 malhas unitárias partilhadas),
  //     para que a troca aos 20 km/h seja praticamente impercetível — apenas com efeito de rotação!
  // ============================================================================
  const WHEEL_BLUR_ON_MS = 20.0 / 3.6;  // >= 20.0 km/h -> troca para disco leve a rodar
  const WHEEL_BLUR_OFF_MS = 18.0 / 3.6; // <  18.0 km/h -> volta à roda 3D completa (histerese sem piscar)
  let _wheelBlurGeos = null;
  const _wheelBlurMatCache = new Map();

  function hexToRgb(hex) {
    const h = String(hex || "#181a1f").replace("#", "");
    const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16) || 0x181a1f;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    const c = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
    return `#${c(r)}${c(g)}${c(b)}`;
  }

  function getWheelBlurResources(THREE, palette = {}) {
    if (!_wheelBlurGeos) {
      _wheelBlurGeos = {
        discGeo: new THREE.CircleGeometry(1, 18),
        treadGeo: new THREE.CylinderGeometry(1, 1, 1, 14, 1, true)
      };
    }

    const tireHex  = palette.tireHex  || "#181a1f";
    const rimHex   = palette.rimHex   || "#c8cdd6";
    const spokeHex = palette.spokeHex || "#2a2d35";
    const hubHex   = palette.hubHex   || "#2a2d35";
    const rimR     = clamp(palette.rimR !== undefined ? palette.rimR : 0.62, 0.36, 0.70);
    const spokeR   = clamp(palette.spokeR !== undefined ? palette.spokeR : 0.56, 0.32, 0.64);
    const hubR     = clamp(palette.hubR !== undefined ? palette.hubR : 0.18, 0.06, 0.24);
    const hasRim   = palette.hasRim !== undefined ? !!palette.hasRim : (rimHex.toLowerCase() !== tireHex.toLowerCase());

    const key = `${tireHex}|${rimHex}|${spokeHex}|${hubHex}|${rimR.toFixed(2)}|${spokeR.toFixed(2)}|${hubR.toFixed(2)}|${hasRim ? 1 : 0}`;
    if (_wheelBlurMatCache.has(key)) {
      return { ..._wheelBlurGeos, ..._wheelBlurMatCache.get(key) };
    }

    const size = 256;
    const cx = size * 0.5, cy = size * 0.5, R = size * 0.5;
    const cv = document.createElement("canvas");
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext("2d");

    const tRgb = hexToRgb(tireHex);
    const rRgb = hexToRgb(rimHex);
    const sRgb = hexToRgb(spokeHex);

    // 1. Pneu exterior na EXATA cor da borracha da roda parada (com subtil arrasto circular de movimento)
    ctx.fillStyle = tireHex;
    ctx.fillRect(0, 0, size, size);

    // Suave sombreamento de volume no flanco do pneu (mantém exatamente o mesmo tom global!)
    const swGrad = ctx.createRadialGradient(cx, cy, R * rimR, cx, cy, R);
    swGrad.addColorStop(0.00, "rgba(0,0,0,0.14)");
    swGrad.addColorStop(0.45, "rgba(255,255,255,0.035)");
    swGrad.addColorStop(0.88, "rgba(0,0,0,0.06)");
    swGrad.addColorStop(1.00, "rgba(0,0,0,0.22)");
    ctx.fillStyle = swGrad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 6; i++) {
      const rr = R * (rimR + 0.06 + i * ((0.96 - rimR - 0.06) / 6));
      const a0 = i * 1.05;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, a0, a0 + Math.PI * 1.1);
      ctx.strokeStyle = (i % 2 === 0) ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.12)";
      ctx.lineWidth = 2.0;
      ctx.stroke();
    }

    // 2. Disco da jante na EXATA cor e proporção (rimR) da roda parada!
    if (hasRim) {
      ctx.beginPath();
      ctx.arc(cx, cy, R * rimR, 0, Math.PI * 2);
      ctx.fillStyle = rimHex;
      ctx.fill();

      // Subtil contorno interior do aro da jante
      ctx.beginPath();
      ctx.arc(cx, cy, R * (rimR - 0.015), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${Math.max(0, rRgb.r - 28)},${Math.max(0, rRgb.g - 28)},${Math.max(0, rRgb.b - 28)},0.35)`;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // 3. Efeito fiel de rotação: 6 raios da EXATA cor (spokeHex) esbatidos em leque de motion-blur!
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R * Math.max(rimR, spokeR + 0.02), 0, Math.PI * 2);
    ctx.clip();

    const spokeCount = 6;
    const barW = Math.max(4.5, R * 0.065);
    for (let s = 0; s < spokeCount; s++) {
      const baseA = (s * Math.PI * 2) / spokeCount;
      // Leve variação entre raios opostos para o olho sentir claramente o disco a girar sem piscar
      const mod = (s % 2 === 0) ? 1.08 : 0.88;
      for (let step = -7; step <= 7; step++) {
        const u = Math.abs(step) / 7.5;
        const alpha = (0.045 + 0.145 * Math.pow(1 - u, 2.1)) * mod;
        const ang = baseA + step * 0.046;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.fillStyle = `rgba(${sRgb.r},${sRgb.g},${sRgb.b},${alpha.toFixed(3)})`;
        ctx.fillRect(0, -barW * 0.5, R * spokeR, barW);
        ctx.restore();
      }
    }

    // Anéis concêntricos suaves da própria cor dos raios (simula arrasto circular contínuo!)
    for (let k = 0; k < 10; k++) {
      const rr = R * (hubR + 0.04 + (k / 10) * Math.max(0.14, spokeR - hubR - 0.05));
      const a0 = k * 0.92;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, a0, a0 + Math.PI * 1.35);
      ctx.strokeStyle = `rgba(${sRgb.r},${sRgb.g},${sRgb.b},${(k % 2 === 0 ? 0.16 : 0.09)})`;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.restore();

    // 4. Cubo central na EXATA cor e tamanho da roda parada
    ctx.beginPath();
    ctx.arc(cx, cy, R * hubR, 0, Math.PI * 2);
    ctx.fillStyle = hubHex;
    ctx.fill();

    const blurTex = new THREE.CanvasTexture(cv);
    blurTex.anisotropy = 2;
    blurTex.needsUpdate = true;

    const mats = {
      discMat: new THREE.MeshStandardMaterial({
        map: blurTex,
        roughness: hasRim ? 0.52 : 0.78,
        metalness: hasRim ? 0.34 : 0.12
      }),
      treadMat: new THREE.MeshStandardMaterial({
        color: new THREE.Color(tRgb.r / 255, tRgb.g / 255, tRgb.b / 255),
        roughness: 0.86,
        metalness: 0.08
      })
    };
    _wheelBlurMatCache.set(key, mats);
    return { ..._wheelBlurGeos, ...mats };
  }

  // Lê as cores reais de pneu e jante diretamente dos sub-meshes extraídos de qualquer modelo .GLB/.GLTF
  function sampleModelWheelPalette(bk, center, rad) {
    const samples = [];
    const probeCanvas = document.createElement("canvas");
    probeCanvas.width = 64;
    probeCanvas.height = 64;
    const probeCtx = probeCanvas.getContext("2d");

    bk.subMeshes.forEach((sub, srcMat) => {
      let avgR = 26, avgG = 28, avgB = 34;
      if (srcMat && srcMat.color) {
        avgR = srcMat.color.r * 255;
        avgG = srcMat.color.g * 255;
        avgB = srcMat.color.b * 255;
      }
      // Se tiver textura UV (ex.: Monza), lê as cores reais do pneu (r > 0.70) e da jante (r < 0.56)!
      if (srcMat && srcMat.map && srcMat.map.image && sub.uv && sub.uv.length >= 6 && probeCtx) {
        try {
          const img = srcMat.map.image;
          if (img.width > 0 && img.height > 0) {
            probeCtx.clearRect(0, 0, 64, 64);
            probeCtx.drawImage(img, 0, 0, 64, 64);
            const px = probeCtx.getImageData(0, 0, 64, 64).data;
            let oR = 0, oG = 0, oB = 0, oN = 0;
            let iR = 0, iG = 0, iB = 0, iN = 0;
            const vCount = sub.pos.length / 3;
            const step = Math.max(1, Math.floor(vCount / 180));
            for (let i = 0; i < vCount; i += step) {
              const dy = sub.pos[i * 3 + 1];
              const dz = sub.pos[i * 3 + 2];
              const rn = Math.hypot(dy, dz) / Math.max(0.15, rad);
              const u = ((sub.uv[i * 2] % 1) + 1) % 1;
              const v = ((sub.uv[i * 2 + 1] % 1) + 1) % 1;
              const ix = clamp(Math.floor(u * 63), 0, 63);
              const iy = clamp(Math.floor((1 - v) * 63), 0, 63);
              const off = (iy * 64 + ix) * 4;
              if (px[off + 3] < 20) continue;
              const cr = px[off] * (avgR / 255);
              const cg = px[off + 1] * (avgG / 255);
              const cb = px[off + 2] * (avgB / 255);
              if (rn >= 0.68) { oR += cr; oG += cg; oB += cb; oN++; }
              else if (rn <= 0.56) { iR += cr; iG += cg; iB += cb; iN++; }
            }
            if (oN >= 4) samples.push({ r: oR / oN, g: oG / oN, b: oB / oN, maxR: 1.0, isOuter: true });
            if (iN >= 4) samples.push({ r: iR / iN, g: iG / iN, b: iB / iN, maxR: 0.58, isOuter: false });
            return;
          }
        } catch (_) {}
      }
      // Caso sem textura UV: usa a cor do material e o raio máximo dos seus vértices
      let maxR = 0;
      for (let i = 0; i < sub.pos.length; i += 3) {
        const rn = Math.hypot(sub.pos[i + 1], sub.pos[i + 2]) / Math.max(0.15, rad);
        if (rn > maxR) maxR = rn;
      }
      samples.push({ r: avgR, g: avgG, b: avgB, maxR, isOuter: maxR > 0.78 });
    });

    if (!samples.length) {
      return { tireHex: "#181a1f", rimHex: "#181a1f", spokeHex: "#d0d6e0", hubHex: "#d0d6e0", rimR: 0.58, spokeR: 0.42, hubR: 0.08, hasRim: false };
    }

    const lum = (s) => 0.299 * s.r + 0.587 * s.g + 0.114 * s.b;
    // Converte qualquer cor para tom neutro de borracha/metal (impede tinta da carroçaria de tingir pneus de rosa/azul!)
    const neutralHex = (lVal, coolTint = 0) => rgbToHex(
      lVal * (1 - coolTint * 0.04),
      lVal * (1 - coolTint * 0.01),
      lVal * (1 + coolTint * 0.06)
    );
    samples.sort((a, b) => lum(a) - lum(b));
    const dark = samples[0];
    const light = samples[samples.length - 1];
    // Pneu exterior SEMPRE em borracha escura neutra fiel (#16181e .. #23262e)
    const tireLum = clamp(lum(dark), 20, 38);
    const tireHex = neutralHex(tireLum, 1);
    const hasDistinctRim = (lum(light) - lum(dark)) > 26 && lum(light) > 78;
    const rimLum = hasDistinctRim ? clamp(lum(light), 145, 206) : tireLum;
    const rimHex = hasDistinctRim ? neutralHex(rimLum, 1) : tireHex;
    const rimR = hasDistinctRim ? clamp(light.maxR > 0.35 && light.maxR < 0.76 ? light.maxR : 0.60, 0.48, 0.64) : 0.56;

    return {
      tireHex,
      rimHex,
      spokeHex: "#d0d6e0", // Mesma cor exata dos 6 raios metálicos (`lugMat`) colocados na roda parada!
      hubHex: hasDistinctRim ? neutralHex(rimLum * 0.65, 1) : "#d0d6e0",
      rimR,
      spokeR: 0.42,
      hubR: hasDistinctRim ? 0.12 : 0.07,
      hasRim: hasDistinctRim
    };
  }

  function makeBlurWheelLOD(THREE, radius, width, palette = null) {
    const res = getWheelBlurResources(THREE, palette || {});
    const blurGroup = new THREE.Group();
    blurGroup.name = "wheel_blur_disc_lod";
    blurGroup.visible = false;

    const r = clamp(radius || 0.33, 0.20, 0.48);
    const w = clamp(width || 0.22, 0.14, 0.40);

    // Banda leve do piso do pneu (cilindro aberto de 14 segmentos, sem tampas nem sombra extra)
    const tread = new THREE.Mesh(res.treadGeo, res.treadMat);
    tread.rotation.z = Math.PI / 2;
    tread.scale.set(r, w, r);
    tread.castShadow = false;
    blurGroup.add(tread);

    // Dois discos circulares leves com a aparência idêntica à roda parada + efeito suave de rotação
    const halfW = w * 0.5 + 0.002;
    const discL = new THREE.Mesh(res.discGeo, res.discMat);
    discL.position.x = halfW;
    discL.rotation.y = Math.PI / 2;
    discL.scale.set(r * 0.996, r * 0.996, 1);
    discL.castShadow = false;
    blurGroup.add(discL);

    const discR = new THREE.Mesh(res.discGeo, res.discMat);
    discR.position.x = -halfW;
    discR.rotation.y = -Math.PI / 2;
    discR.scale.set(r * 0.996, r * 0.996, 1);
    discR.castShadow = false;
    blurGroup.add(discR);

    return blurGroup;
  }

  // Atualiza rotação e troca automática (<20 km/h roda 3D fiel <-> >=20 km/h disco motion-blur idêntico a rodar)
  function updateWheelSpinVisual(v, w, wheelLinearMs, locked, dt) {
    const rig = v.wheelRigs && v.wheelRigs[w];
    if (!rig) return;
    if (!v.wheelSpin) v.wheelSpin = [0, 0, 0, 0];

    const wr = rig.radius || v.wheelRadius || 0.33;
    const absSpd = locked ? 0 : Math.abs(wheelLinearMs || 0);
    const useBlur = !locked && !!rig.blurGroup && (rig.usingBlur ? (absSpd >= WHEEL_BLUR_OFF_MS) : (absSpd >= WHEEL_BLUR_ON_MS));

    if (rig.blurGroup && rig.usingBlur !== useBlur) {
      rig.usingBlur = useBlur;
      rig.spinGroup.visible = !useBlur;
      rig.blurGroup.visible = useBlur;
      if (useBlur) {
        // Inicia o disco de blur alinhado exatamente ao ângulo atual da roda 3D (transição suave!)
        rig.blurSpin = v.wheelSpin[w] || 0;
        rig.blurGroup.rotation.x = rig.blurSpin;
      }
    }

    if (useBlur) {
      // Velocidade ótica suave no disco de blur (sem efeito estroboscópico / "roda a andar para trás" a 60 FPS!)
      const dir = (wheelLinearMs || 0) >= 0 ? 1 : -1;
      const optSpin = dir * clamp((absSpd / wr) * 0.52, 8.5, 19.0);
      rig.blurSpin = ((rig.blurSpin || 0) + optSpin * dt) % (Math.PI * 2);
      rig.blurGroup.rotation.x = rig.blurSpin;
      v.wheelSpin[w] = ((v.wheelSpin[w] || 0) + optSpin * dt) % (Math.PI * 2);
    } else if (!locked && absSpd > 0.0005) {
      // Abaixo de 20 km/h: rotação 3D 100% fiel ao deslocamento linear do pneu
      v.wheelSpin[w] = ((v.wheelSpin[w] || 0) + (wheelLinearMs / wr) * dt) % (Math.PI * 2);
      rig.spinGroup.rotation.x = v.wheelSpin[w];
    }
  }

  function makeWheelAssembly(THREE, radius, width, palette) {
    const pal = palette || {
      tireHex: "#181a1f",
      rimHex: "#c8cdd6",
      spokeHex: "#2a2d35",
      hubHex: "#2a2d35",
      rimR: 0.62,
      spokeR: 0.56,
      hubR: 0.18,
      hasRim: true
    };
    const steerGroup = new THREE.Group();
    steerGroup.userData.isWheelRig = true;
    const spinGroup = new THREE.Group();
    steerGroup.add(spinGroup);

    const tireMat = new THREE.MeshStandardMaterial({ color: pal.tireHex || "#181a1f", roughness: 0.86, metalness: 0.08 });
    const rimMat = new THREE.MeshStandardMaterial({ color: pal.rimHex || "#c8cdd6", roughness: 0.28, metalness: 0.78 });
    const hubMat = new THREE.MeshStandardMaterial({ color: pal.spokeHex || "#2a2d35", roughness: 0.4, metalness: 0.6 });

    // Pneu 100% redondo (24 segmentos) sem saliências nem artefactos laterais!
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    tire.receiveShadow = true;
    spinGroup.add(tire);

    const rimRad = radius * (pal.rimR || 0.62);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(rimRad, rimRad, width + 0.004, 20), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.castShadow = true;
    rim.receiveShadow = true;
    spinGroup.add(rim);

    // 6 raios rasos dentro da jante (zero caixas salientes para fora do pneu!)
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.006, rimRad * 1.82, 0.030), hubMat);
      spoke.rotation.x = (s * Math.PI) / 3;
      spinGroup.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * (pal.hubR || 0.18), radius * (pal.hubR || 0.18), width + 0.008, 12), hubMat);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(hub);

    // Disco leve de motion-blur (>= 20 km/h) com a EXATA mesma forma redonda e paleta desta roda!
    const blurGroup = makeBlurWheelLOD(THREE, radius, width, {
      tireHex: pal.tireHex || "#181a1f",
      rimHex: pal.rimHex || "#c8cdd6",
      spokeHex: pal.spokeHex || "#2a2d35",
      hubHex: pal.hubHex || pal.spokeHex || "#2a2d35",
      rimR: pal.rimR || 0.62,
      spokeR: pal.spokeR || 0.56,
      hubR: pal.hubR || 0.18,
      hasRim: true
    });
    steerGroup.add(blurGroup);

    return { steerGroup, spinGroup, blurGroup, blurSpin: 0, usingBlur: false, baseY: radius };
  }

  function buildSculptedCarModel(THREE, kind, paintHex) {
    const prof = SCULPT_PROFILES[kind] || SCULPT_PROFILES.compact;
    const root = new THREE.Group();
    const bodyCol = prof.isPolice ? 0xf2f4f8 : new THREE.Color(paintHex || "#3b6ea5").getHex();

    const paintMat = new THREE.MeshStandardMaterial({
      color: bodyCol, roughness: 0.34, metalness: 0.26, side: THREE.DoubleSide
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 0.68, metalness: 0.25, side: THREE.DoubleSide });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc5ccd6, roughness: 0.24, metalness: 0.82 });
    const engineMetalMat = new THREE.MeshStandardMaterial({ color: 0x7b838e, roughness: 0.42, metalness: 0.72 });
    const bayDarkMat = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.92 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1b2c3d, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide
    });
    const interiorMat = new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.88 });
    const headOpticMat = new THREE.MeshStandardMaterial({ color: 0xdfe6ee, roughness: 0.2, metalness: 0.3 });
    const tailOpticMat = new THREE.MeshStandardMaterial({ color: 0x8a1820, roughness: 0.28, metalness: 0.2 });
    const plateMat = new THREE.MeshBasicMaterial({ color: 0xeef2f6 });
    const policeBlueMat = prof.isPolice ? new THREE.MeshStandardMaterial({ color: 0x0f4fa8, roughness: 0.36, metalness: 0.25 }) : null;

    const hw = prof.w * 0.5;
    const lowerBeltY = prof.rideY + (prof.roofH - prof.rideY) * 0.52;
    const minZ = Math.min(...prof.pts.map(p => p[0]));
    const maxZ = Math.max(...prof.pts.map(p => p[0]));
    const bodyH = lowerBeltY - prof.rideY;
    const cabW = prof.w - 0.22;
    const cabH = prof.roofH - lowerBeltY;
    const cabLen = prof.cabinZ1 - prof.cabinZ0;
    const cabMidZ = (prof.cabinZ0 + prof.cabinZ1) * 0.5;

    // Registo de peças REAIS deste carro (estas SÃO as peças visíveis do carro — ZERO duplicados!)
    const realParts = {};
    const addRealPart = (key, meshOrGrp, x, y, z, meta = {}) => {
      const holder = new THREE.Group();
      holder.position.set(x, y, z);
      holder.add(meshOrGrp);
      root.add(holder);
      realParts[key] = {
        key,
        holder,
        mesh: meshOrGrp,
        state: "intact",
        basePos: new THREE.Vector3(x, y, z),
        baseRot: new THREE.Euler(0, 0, 0),
        ...meta
      };
      return holder;
    };

    // ---------- 1. CHASSI ESTRUTURAL, CAVAS DAS RODAS, COFRE DO MOTOR & INTERIOR ----------
    // Chão / plataforma inferior (liga eixo dianteiro e traseiro sem tapar o interior nem as portas)
    const floorPan = new THREE.Mesh(new THREE.BoxGeometry(prof.w - 0.16, 0.14, (maxZ - minZ) - 0.30), bayDarkMat);
    floorPan.position.set(0, prof.rideY + 0.07, (minZ + maxZ) * 0.5);
    root.add(floorPan);

    // Embaladeiras pintadas sob as portas (deixam o vão da porta aberto quando a porta real cair!)
    [-1, 1].forEach(side => {
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, cabLen + 0.08), paintMat);
      sill.position.set(side * (hw - 0.07), prof.rideY + 0.08, cabMidZ);
      root.add(sill);
    });

    // Helper local para painéis laterais com cava de roda real (impede o chassi de tapar/cortar os pneus!)
    const buildArchedSidePanel = (side, zStart, zEnd, axleZ, targetGrp, isPoliceStripe, ox = 0, oy = 0, oz = 0) => {
      const archHalfZ = prof.wheelR + 0.065;
      const archTopY = Math.min(lowerBeltY - 0.06, prof.wheelR * 2 + 0.055);
      const openZ0 = Math.max(zStart + 0.06, axleZ - archHalfZ);
      const openZ1 = Math.min(zEnd - 0.06, axleZ + archHalfZ);
      const panelX = side * (hw - 0.12);
      const topH = Math.max(0.06, lowerBeltY - archTopY);

      const topBridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, topH, zEnd - zStart, 1, 2, 5), paintMat);
      topBridge.position.set(panelX - ox, (archTopY + lowerBeltY) * 0.5 - oy, (zStart + zEnd) * 0.5 - oz);
      topBridge.castShadow = true;
      topBridge.receiveShadow = true;
      targetGrp.add(topBridge);

      const legH = Math.max(0.06, archTopY - prof.rideY);
      const legY = (prof.rideY + archTopY) * 0.5;
      if (openZ0 - zStart > 0.03) {
        const legRear = new THREE.Mesh(new THREE.BoxGeometry(0.24, legH, openZ0 - zStart, 1, 2, 2), paintMat);
        legRear.position.set(panelX - ox, legY - oy, (zStart + openZ0) * 0.5 - oz);
        legRear.castShadow = true;
        legRear.receiveShadow = true;
        targetGrp.add(legRear);
      }
      if (zEnd - openZ1 > 0.03) {
        const legFront = new THREE.Mesh(new THREE.BoxGeometry(0.24, legH, zEnd - openZ1, 1, 2, 2), paintMat);
        legFront.position.set(panelX - ox, legY - oy, (openZ1 + zEnd) * 0.5 - oz);
        legFront.castShadow = true;
        legFront.receiveShadow = true;
        targetGrp.add(legFront);
      }

      const wellLen = Math.max(0.32, openZ1 - openZ0 + 0.08);
      const innerWell = new THREE.Mesh(new THREE.BoxGeometry(0.06, legH + 0.06, wellLen), bayDarkMat);
      innerWell.position.set(side * (hw - prof.wheelW - 0.06) - ox, legY - oy, axleZ - oz);
      targetGrp.add(innerWell);

      const archLip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, wellLen), trimMat);
      archLip.position.set(side * (hw + 0.005) - ox, archTopY - oy, axleZ - oz);
      targetGrp.add(archLip);

      if (policeBlueMat && isPoliceStripe) {
        const stripeY = Math.max(archTopY + 0.055, lowerBeltY - 0.12);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, Math.max(0.20, (zEnd - zStart) - 0.08)), policeBlueMat);
        stripe.position.set(side * (hw + 0.004) - ox, stripeY - oy, (zStart + zEnd) * 0.5 - oz);
        targetGrp.add(stripe);
      }
    };

    // Guarda-lamas dianteiros REAIS (peças próprias com cava de roda aberta: amolgam e podem saltar!)
    const frontLen = Math.max(0.55, (maxZ - 0.08) - prof.cabinZ1);
    const frontMidZ = prof.cabinZ1 + frontLen * 0.5;
    const pendingFenders = [];
    [-1, 1].forEach(side => {
      const fGrp = new THREE.Group();
      buildArchedSidePanel(
        side,
        prof.cabinZ1,
        prof.cabinZ1 + frontLen,
        prof.frontAxleZ,
        fGrp,
        !!policeBlueMat,
        side * (hw - 0.12),
        prof.rideY + bodyH * 0.5,
        frontMidZ
      );
      pendingFenders.push({ side, fGrp });
    });
    // Painel frontal inferior estrutural + parede corta-fogo (expostos quando para-choques / grelha caem!)
    const frontFrame = new THREE.Mesh(new THREE.BoxGeometry(prof.w - 0.44, bodyH * 0.72, 0.12), bayDarkMat);
    frontFrame.position.set(0, prof.rideY + bodyH * 0.42, maxZ - 0.24);
    root.add(frontFrame);
    const firewall = new THREE.Mesh(new THREE.BoxGeometry(prof.w - 0.24, bodyH * 0.92, 0.10), bayDarkMat);
    firewall.position.set(0, prof.rideY + bodyH * 0.48, prof.cabinZ1 + 0.04);
    root.add(firewall);

    // MOTOR 3D REAL NO COFRE DIANTEIRO (visível assim que o capô real empenar ou saltar fora!)
    const engBlock = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, Math.min(0.66, frontLen * 0.65)), engineMetalMat);
    engBlock.position.set(0, prof.rideY + 0.28, frontMidZ - 0.02);
    root.add(engBlock);
    const valveCover = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, Math.min(0.56, frontLen * 0.55)), trimMat);
    valveCover.position.set(0, prof.rideY + 0.48, frontMidZ - 0.02);
    root.add(valveCover);
    const radCore = new THREE.Mesh(new THREE.BoxGeometry(prof.w * 0.56, bodyH * 0.56, 0.08), chromeMat);
    radCore.position.set(0, prof.rideY + bodyH * 0.46, maxZ - 0.17);
    root.add(radCore);
    const battery = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.20), trimMat);
    battery.position.set(hw - 0.38, prof.rideY + 0.26, frontMidZ + 0.08);
    root.add(battery);

    // Painéis traseiros laterais com cava de roda real (enquadram a mala / caixa da pickup!)
    const rearLen = Math.max(0.45, prof.cabinZ0 - (minZ + 0.08));
    const rearMidZ = (minZ + 0.08) + rearLen * 0.5;
    [-1, 1].forEach(side => {
      buildArchedSidePanel(
        side,
        minZ + 0.08,
        minZ + 0.08 + rearLen,
        prof.rearAxleZ,
        root,
        !!policeBlueMat,
        0,
        0,
        0
      );
    });
    // Interior da bagageira / caixa da pickup + pneu suplente visível se a mala saltar!
    const rearWell = new THREE.Mesh(new THREE.BoxGeometry(prof.w - 0.46, 0.10, rearLen - 0.08), bayDarkMat);
    rearWell.position.set(0, prof.isPickup ? (lowerBeltY - 0.26) : (prof.rideY + 0.20), rearMidZ);
    root.add(rearWell);
    const rearBulkhead = new THREE.Mesh(new THREE.BoxGeometry(prof.w - 0.24, bodyH * 0.88, 0.10), bayDarkMat);
    rearBulkhead.position.set(0, prof.rideY + bodyH * 0.46, prof.cabinZ0 - 0.04);
    root.add(rearBulkhead);
    if (!prof.isPickup) {
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 10), trimMat);
      spare.position.set(0, prof.rideY + 0.30, rearMidZ);
      root.add(spare);
    }

    // ---------- 2. CABINE SUPERIOR, PILARES, VIDROS & INTERIOR ----------
    const roofLen = Math.max(0.75, cabLen - 0.42);
    const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.10, 0.085, roofLen, 5, 1, 5), paintMat);
    roofMesh.position.set(0, prof.roofH - 0.045, cabMidZ - 0.04);
    roofMesh.castShadow = true;
    root.add(roofMesh);

    const pillarZ = [prof.cabinZ1 - 0.26, cabMidZ, prof.cabinZ0 + 0.22];
    const pillarTilt = [-0.34, 0.0, prof.isPickup ? 0.04 : 0.24];
    pillarZ.forEach((pz, pi) => {
      [-1, 1].forEach(side => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.075, cabH + 0.06, 0.11), paintMat);
        pil.position.set(side * (cabW * 0.47), lowerBeltY + cabH * 0.49, pz);
        pil.rotation.x = pillarTilt[pi];
        pil.rotation.z = side * 0.10;
        root.add(pil);
      });
    });

    const ws = new THREE.Mesh(new THREE.PlaneGeometry(cabW - 0.16, cabH * 1.15), glassMat);
    ws.position.set(0, lowerBeltY + cabH * 0.48, prof.cabinZ1 - 0.18);
    ws.rotation.x = -0.52;
    root.add(ws);

    const rw = new THREE.Mesh(new THREE.PlaneGeometry(cabW - 0.18, cabH * 1.06), glassMat);
    rw.position.set(0, lowerBeltY + cabH * 0.48, prof.cabinZ0 + 0.16);
    rw.rotation.x = prof.isPickup ? 0.08 : 0.42;
    rw.rotation.y = Math.PI;
    root.add(rw);

    [-1, 1].forEach(side => {
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(cabLen - 0.36, cabH * 0.84), glassMat);
      sw.position.set(side * (cabW * 0.48), lowerBeltY + cabH * 0.48, cabMidZ - 0.02);
      sw.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      root.add(sw);
    });

    const dash = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.16, 0.24, 0.36), interiorMat);
    dash.position.set(0, lowerBeltY - 0.02, prof.cabinZ1 - 0.22);
    root.add(dash);
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 8, 16), trimMat);
    wheelRim.position.set(cabW * 0.24, lowerBeltY + 0.04, prof.cabinZ1 - 0.46);
    wheelRim.rotation.x = 0.35;
    root.add(wheelRim);
    [-1, 1].forEach(side => {
      const seatB = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.48), interiorMat);
      seatB.position.set(side * (cabW * 0.23), prof.rideY + 0.26, cabMidZ - 0.06);
      root.add(seatB);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.12), interiorMat);
      seatBack.position.set(side * (cabW * 0.23), prof.rideY + 0.56, cabMidZ - 0.28);
      seatBack.rotation.x = -0.16;
      root.add(seatBack);
    });

    // ---------- 3. PEÇAS EXTERIORES REAIS DO CARRO (SOLTAM-SE E FALTAM NA CARROÇARIA AO BATER!) ----------
    // A. Capô REAL (única cobertura do cofre do motor — pivotado junto ao pára-brisas!)
    const hoodGrp = new THREE.Group();
    const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(prof.w - 0.44, 0.055, frontLen + 0.04, 6, 1, 6), paintMat);
    hoodTop.position.set(0, 0, (frontLen + 0.04) * 0.5);
    hoodTop.castShadow = true;
    hoodGrp.add(hoodTop);
    const hoodLip = new THREE.Mesh(new THREE.BoxGeometry(prof.w - 0.44, bodyH * 0.26, 0.06), paintMat);
    hoodLip.position.set(0, -bodyH * 0.13, frontLen + 0.02);
    hoodGrp.add(hoodLip);
    addRealPart("hood", hoodGrp, 0, lowerBeltY - 0.025, prof.cabinZ1, {
      zone: "front", looseAt: 62, detachAt: 36, isHood: true, label: "Capô"
    });

    // A2. Guarda-lamas dianteiros como peças próprias (esquerdo / direito)
    pendingFenders.forEach(({ side, fGrp }) => {
      addRealPart(side > 0 ? "fenderL" : "fenderR", fGrp, side * (hw - 0.12), prof.rideY + bodyH * 0.5, frontMidZ, {
        zone: side > 0 ? "left" : "right", looseAt: 50, detachAt: 22, isFender: true, side,
        label: side > 0 ? "Guarda-lamas esquerdo" : "Guarda-lamas direito"
      });
    });

    // B. Portas laterais REAIS (únicas paredes laterais da cabine — quando caem vê-se o interior e o condutor!)
    const doorLen = Math.max(0.75, cabLen - 0.04);
    const doorH = Math.max(0.36, bodyH - 0.14);
    [-1, 1].forEach(side => {
      const doorGrp = new THREE.Group();
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.09, doorH, doorLen, 1, 4, 6), paintMat);
      panel.position.set(0, 0, -doorLen * 0.5);
      panel.castShadow = true;
      doorGrp.add(panel);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.038, 0.13), trimMat);
      handle.position.set(side * 0.055, doorH * 0.24, -doorLen * 0.72);
      doorGrp.add(handle);
      if (policeBlueMat) {
        const ds = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.20, doorLen - 0.04), policeBlueMat);
        ds.position.set(side * 0.052, -0.02, -doorLen * 0.5);
        doorGrp.add(ds);
      }
      addRealPart(side > 0 ? "doorL" : "doorR", doorGrp, side * (hw - 0.05), prof.rideY + 0.15 + doorH * 0.5, prof.cabinZ1 - 0.02, {
        zone: side > 0 ? "left" : "right", looseAt: 56, detachAt: 30, isDoor: true, side, label: side > 0 ? "Porta esquerda" : "Porta direita"
      });
    });

    // C. Tampa da Bagageira / Porta da Caixa da Pickup REAL
    const trunkGrp = new THREE.Group();
    if (prof.isPickup) {
      const gate = new THREE.Mesh(new THREE.BoxGeometry(prof.w - 0.44, bodyH * 0.78, 0.09), paintMat);
      gate.position.set(0, bodyH * 0.38, 0);
      trunkGrp.add(gate);
      addRealPart("trunk", trunkGrp, 0, prof.rideY + 0.18, minZ + 0.06, {
        zone: "rear", looseAt: 54, detachAt: 28, isTrunk: true, label: "Porta traseira da caixa"
      });
    } else {
      const tTop = new THREE.Mesh(new THREE.BoxGeometry(prof.w - 0.44, 0.055, rearLen + 0.02, 6, 1, 4), paintMat);
      tTop.position.set(0, 0, -rearLen * 0.5);
      trunkGrp.add(tTop);
      const tBack = new THREE.Mesh(new THREE.BoxGeometry(prof.w - 0.44, bodyH * 0.68, 0.06, 6, 3, 1), paintMat);
      tBack.position.set(0, -bodyH * 0.34, -rearLen);
      trunkGrp.add(tBack);
      addRealPart("trunk", trunkGrp, 0, lowerBeltY - 0.025, prof.cabinZ0, {
        zone: "rear", looseAt: 54, detachAt: 28, isTrunk: true, label: "Tampa da bagageira"
      });
    }

    // D. Para-choques dianteiro REAL (+ pushbar na Polícia!)
    const fbGrp = new THREE.Group();
    const fbMain = new THREE.Mesh(new THREE.BoxGeometry(prof.w + 0.04, 0.17, 0.14, 8, 2, 1), trimMat);
    fbGrp.add(fbMain);
    const fbPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.095, 0.022), plateMat);
    fbPlate.position.set(0, 0, 0.075);
    fbGrp.add(fbPlate);
    if (prof.isPolice) {
      const pushBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.32, 0.09), trimMat);
      pushBar.position.set(0, 0.16, 0.08);
      fbGrp.add(pushBar);
    }
    addRealPart("frontBumper", fbGrp, 0, prof.rideY + 0.14, maxZ + 0.02, {
      zone: "front", looseAt: 86, detachAt: 70, label: prof.isPolice ? "Para-choques e barra frontal" : "Para-choques dianteiro"
    });

    // E. Para-choques traseiro REAL
    const rbGrp = new THREE.Group();
    const rbMain = new THREE.Mesh(new THREE.BoxGeometry(prof.w + 0.04, 0.17, 0.14, 8, 2, 1), trimMat);
    rbGrp.add(rbMain);
    const rbPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.095, 0.022), plateMat);
    rbPlate.position.set(0, 0, -0.075);
    rbGrp.add(rbPlate);
    addRealPart("rearBumper", rbGrp, 0, prof.rideY + 0.14, minZ - 0.02, {
      zone: "rear", looseAt: 84, detachAt: 66, label: "Para-choques traseiro"
    });

    // F. Grelha dianteira REAL (tapa o radiador até saltar!)
    const grGrp = new THREE.Group();
    const grBox = new THREE.Mesh(new THREE.BoxGeometry(prof.w * 0.46, 0.17, 0.055), trimMat);
    grGrp.add(grBox);
    const grBar = new THREE.Mesh(new THREE.BoxGeometry(prof.w * 0.42, 0.025, 0.065), chromeMat);
    grGrp.add(grBar);
    addRealPart("grille", grGrp, 0, lowerBeltY - 0.19, maxZ - 0.02, {
      zone: "front", looseAt: 76, detachAt: 58, label: "Grelha frontal"
    });

    // G. Faróis & Farolins REAIS (cada ótica pode saltar fora individualmente!)
    [-1, 1].forEach(side => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.08), headOpticMat);
      addRealPart(side > 0 ? "headlightL" : "headlightR", hl, side * (prof.w * 0.34), lowerBeltY - 0.18, maxZ - 0.02, {
        zone: "front", looseAt: 92, detachAt: 80, isHeadlight: true, lightSide: side > 0 ? 1 : 0,
        label: side > 0 ? "Farol esquerdo" : "Farol direito"
      });
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.08), tailOpticMat);
      addRealPart(side > 0 ? "taillightL" : "taillightR", tl, side * (prof.w * 0.34), lowerBeltY - 0.16, minZ + 0.02, {
        zone: "rear", looseAt: 90, detachAt: 76, isTaillight: true, lightSide: side > 0 ? 1 : 0,
        label: side > 0 ? "Farolim esquerdo" : "Farolim direito"
      });
    });

    // H. Espelhos retrovisores REAIS
    [-1, 1].forEach(side => {
      const mg = new THREE.Group();
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.036, 0.045), trimMat);
      arm.position.set(side * 0.04, 0, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.065), paintMat);
      cap.position.set(side * 0.10, 0.01, -0.015);
      mg.add(arm); mg.add(cap);
      addRealPart(side > 0 ? "mirrorL" : "mirrorR", mg, side * (hw - 0.02), lowerBeltY + 0.04, prof.cabinZ1 - 0.24, {
        zone: side > 0 ? "left" : "right", looseAt: 94, detachAt: 84, label: "Espelho retrovisor"
      });
    });

    // I. Pirilampo Polícia (animado) ou Barras de tejadilho (SUV / Carrinha)
    if (prof.isPolice) {
      const barGrp = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.26), trimMat);
      barGrp.add(base);
      const redMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
      const blueMat = new THREE.MeshBasicMaterial({ color: 0x2288ff });
      const redBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.24), redMat);
      redBox.position.set(0.24, 0.06, 0);
      const blueBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.24), blueMat);
      blueBox.position.set(-0.24, 0.06, 0);
      barGrp.add(redBox); barGrp.add(blueBox);
      root.userData.policeStrobe = { redMat, blueMat };
      addRealPart("roofSign", barGrp, 0, prof.roofH + 0.03, cabMidZ - 0.04, {
        zone: "any", looseAt: 48, detachAt: 22, label: "Pirilampo da Polícia"
      });
    } else if (kind === "suv" || kind === "wagon") {
      const rackGrp = new THREE.Group();
      [-1, 1].forEach(side => {
        const rr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, roofLen * 0.85), trimMat);
        rr.position.set(side * (cabW * 0.38), 0, 0);
        rackGrp.add(rr);
      });
      addRealPart("roofSign", rackGrp, 0, prof.roofH + 0.03, cabMidZ - 0.04, {
        zone: "any", looseAt: 45, detachAt: 20, label: "Barras de tejadilho"
      });
    }

    // ---------- 4. 4 RODAS 3D INDEPENDENTES (FL, FR, RL, RR) ----------
    const wheelTrackX = hw - prof.wheelW * 0.50 - 0.015;
    const wheelCoords = [
      { x:  wheelTrackX, z: prof.frontAxleZ, front: true,  left: true  },
      { x: -wheelTrackX, z: prof.frontAxleZ, front: true,  left: false },
      { x:  wheelTrackX, z: prof.rearAxleZ,  front: false, left: true  },
      { x: -wheelTrackX, z: prof.rearAxleZ,  front: false, left: false }
    ];
    const wheelRigs = [];
    wheelCoords.forEach(wc => {
      const wa = makeWheelAssembly(THREE, prof.wheelR, prof.wheelW);
      wa.steerGroup.position.set(wc.x, prof.wheelR, wc.z);
      root.add(wa.steerGroup);
      wheelRigs.push({ ...wa, ...wc, width: prof.wheelW, radius: prof.wheelR });
    });

    root.userData.wheelRigs = wheelRigs;
    root.userData.wheelRadius = prof.wheelR;
    root.userData.cabinRoofY = prof.roofH - 0.08;
    root.userData.isPolice = !!prof.isPolice;
    root.userData.realParts = realParts;
    root.userData.bodyHalfW = hw;
    root.userData.minZ = minZ;
    root.userData.maxZ = maxZ;
    root.userData.lowerBeltY = lowerBeltY;
    root.userData.profW = prof.w;
    return root;
  }

  // ============================================================================
  // 2A. EXTRAÇÃO E RIGGING AUTOMÁTICO DAS 4 RODAS EM MODELOS .GLB / .GLTF
  //     Separa pneus + jantes reais (FL, FR, RL, RR) para pivots centrados no
  //     eixo exato de cada roda -> todas as 4 rodas rolam e as 2 dianteiras viram!
  // ============================================================================
  function computeBodyHalfWidth(THREE, modelRoot, vBox, vSize) {
    if (modelRoot?.userData?.bodyHalfW) return modelRoot.userData.bodyHalfW;
    if (!modelRoot || !vBox || !vSize) return (vSize?.x || 1.8) * 0.45;
    const minY = vBox.min.y, sy = vSize.y || 1.4, sx = vSize.x || 1.8;
    const yLo = minY + sy * 0.14;
    const yHi = minY + sy * 0.54;
    const va = new THREE.Vector3();
    let maxAbsX = 0;

    modelRoot.traverse(ch => {
      if (!ch.isMesh || !ch.visible || !ch.geometry?.attributes?.position) return;
      let p = ch;
      let skip = false;
      while (p && p !== modelRoot) {
        if (p.userData?.isWheelRig) { skip = true; break; }
        p = p.parent;
      }
      if (skip) return;
      const matObj = Array.isArray(ch.material) ? ch.material[0] : ch.material;
      const nm = ((ch.name || "") + " " + (matObj?.name || "")).toLowerCase();
      if (nm.includes("wheel") || nm.includes("tire") || nm.includes("pneu") || nm.includes("roda")) return;
      if (nm.includes("glass") || nm.includes("window") || nm.includes("vidro") || (matObj?.transparent && matObj?.opacity < 0.72)) return;

      const posAttr = ch.geometry.attributes.position;
      const mW = ch.matrixWorld;
      for (let i = 0; i < posAttr.count; i++) {
        va.fromBufferAttribute(posAttr, i).applyMatrix4(mW);
        if (va.y >= yLo && va.y <= yHi) {
          const ax = Math.abs(va.x);
          if (ax > maxAbsX) maxAbsX = ax;
        }
      }
    });
    return maxAbsX > sx * 0.32 ? maxAbsX : sx * 0.45;
  }

  function rigWheelsForModelCar(THREE, v, vBox, vSize) {
    if (!v.modelRoot || !v.bodyHolder) return;
    if (v.wheelRigs && v.wheelRigs.length === 4) return;

    const savedPos = v.group.position.clone();
    const savedRot = v.group.rotation.clone();
    v.group.position.set(0, 0, 0);
    v.group.rotation.set(0, 0, 0);
    v.group.updateMatrixWorld(true);

    const bodyHalfW = computeBodyHalfWidth(THREE, v.modelRoot, vBox, vSize);
    v.bodyHalfW = bodyHalfW;

    const minY = vBox.min.y;
    const sx = vSize.x || 1.8, sy = vSize.y || 1.4, sz = vSize.z || 4.2;

    const meshes = [];
    v.modelRoot.traverse(ch => {
      if (ch.isMesh && ch.visible && ch.geometry && ch.geometry.attributes && ch.geometry.attributes.position) {
        meshes.push(ch);
      }
    });

    const getMeta = (mesh) => {
      const matObj = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const matName = (matObj?.name || "").toLowerCase();
      let anc = (mesh.name || "").toLowerCase();
      let p = mesh.parent;
      while (p && p !== v.bodyHolder) { anc += " " + (p.name || "").toLowerCase(); p = p.parent; }
      const isDoor = anc.includes("porta") || anc.includes("door");
      const isGlass = matName.includes("glass") || matName.includes("window") || matName.includes("vidro")
        || (matObj?.transparent && matObj?.opacity < 0.72);
      const isLight = matName.includes("farol") || matName.includes("light") || matName.includes("orange")
        || matName.includes("lamp") || matName.includes("red");
      const isBodyPaint = matName === "body" || matName === "base" || matName.includes("paint") || matName === "materiais";
      const isPureTire = matName === "tires" || matName === "tire" || matName.includes("pneu") || anc.includes("wheel") || anc.includes("roda");
      return { matObj, matName, anc, isDoor, isGlass, isLight, isBodyPaint, isPureTire };
    };

    // Estruturas dos 4 quadrantes: 0=FL (+X,+Z), 1=FR (-X,+Z), 2=RL (+X,-Z), 3=RR (-X,-Z)
    const wheelBuckets = [0, 1, 2, 3].map(() => ({
      subMeshes: new Map(),
      bbox: new THREE.Box3(),
      triCount: 0
    }));

    const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
    const na = new THREE.Vector3();
    const normMat = new THREE.Matrix3();

    const addTriToWheel = (q, matObj, posAttr, normAttr, uvAttr, i0, i1, i2, mW, nMat) => {
      const bk = wheelBuckets[q];
      let sub = bk.subMeshes.get(matObj);
      if (!sub) { sub = { pos: [], norm: [], uv: [] }; bk.subMeshes.set(matObj, sub); }
      const hasNorm = !!normAttr;
      const hasUv = !!uvAttr;
      [i0, i1, i2].forEach(idx => {
        va.fromBufferAttribute(posAttr, idx).applyMatrix4(mW);
        sub.pos.push(va.x, va.y, va.z);
        bk.bbox.expandByPoint(va);
        if (hasNorm) {
          na.fromBufferAttribute(normAttr, idx).applyMatrix3(nMat).normalize();
          sub.norm.push(na.x, na.y, na.z);
        }
        if (hasUv) sub.uv.push(uvAttr.getX(idx), uvAttr.getY(idx));
      });
      bk.triCount++;
    };

    // PASSO 1: Detetar sub-malhas individuais de rodas/jantes nos 4 cantos (ex.: car_blender.glb!)
    const standaloneByQ = [[], [], [], []];
    const standaloneSet = new Set();
    for (const mesh of meshes) {
      const meta = getMeta(mesh);
      if (meta.isDoor || meta.isGlass || meta.isLight || meta.isBodyPaint) continue;
      const mb = new THREE.Box3().setFromObject(mesh);
      const ms = mb.getSize(new THREE.Vector3());
      const mc = mb.getCenter(new THREE.Vector3());
      if (ms.x <= sx * 0.36 && ms.y <= sy * 0.56 && ms.z <= sz * 0.32
        && ms.y >= sy * 0.12 && ms.z >= sz * 0.06
        && mb.min.y <= minY + sy * 0.25 && mc.y <= minY + sy * 0.42
        && Math.abs(mc.x) >= sx * 0.28 && Math.abs(mc.z) >= sz * 0.16 && Math.abs(mc.z) <= sz * 0.45) {
        const q = (mc.z >= 0 ? 0 : 2) + (mc.x >= 0 ? 0 : 1);
        standaloneByQ[q].push({ mesh, meta });
        standaloneSet.add(mesh);
      }
    }

    const all4Standalone = standaloneByQ.every(arr => arr.length > 0);
    if (all4Standalone) {
      for (let q = 0; q < 4; q++) {
        for (const item of standaloneByQ[q]) {
          const geo = item.mesh.geometry;
          const posAttr = geo.attributes.position;
          const normAttr = geo.attributes.normal;
          const uvAttr = geo.attributes.uv;
          const indexAttr = geo.index;
          const triCount = indexAttr ? Math.floor(indexAttr.count / 3) : Math.floor(posAttr.count / 3);
          const mW = item.mesh.matrixWorld;
          normMat.getNormalMatrix(mW);
          for (let t = 0; t < triCount; t++) {
            const i0 = indexAttr ? indexAttr.getX(t * 3)     : t * 3;
            const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
            const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;
            addTriToWheel(q, item.meta.matObj, posAttr, normAttr, uvAttr, i0, i1, i2, mW, normMat);
          }
          item.mesh.visible = false;
        }
      }
    } else {
      // PASSO 2: Modelos com malhas fundidas (car.gltf, car_hatchback.gltf, monza_sle_84.glb)
      // 2.1 Encontrar o centro (cx, cy, cz) e raio exato de cada uma das 4 rodas pelo contacto real no solo / pneus!
      const pureBoxes = [0, 1, 2, 3].map(() => new THREE.Box3());
      const tightGroundBoxes = [0, 1, 2, 3].map(() => new THREE.Box3());
      const groundBoxes = [0, 1, 2, 3].map(() => new THREE.Box3());
      const groundMeshSet = new Set();

      for (const mesh of meshes) {
        const meta = getMeta(mesh);
        if (meta.isDoor || meta.isGlass || meta.isLight || meta.isBodyPaint) continue;
        const posAttr = mesh.geometry.attributes.position;
        const mW = mesh.matrixWorld;
        for (let i = 0; i < posAttr.count; i++) {
          va.fromBufferAttribute(posAttr, i).applyMatrix4(mW);
          if (meta.isPureTire) {
            const q = (va.z >= 0 ? 0 : 2) + (va.x >= 0 ? 0 : 1);
            pureBoxes[q].expandByPoint(va);
          } else if (Math.abs(va.x) >= sx * 0.24 && Math.abs(va.z) >= sz * 0.15 && Math.abs(va.z) <= sz * 0.44) {
            const q = (va.z >= 0 ? 0 : 2) + (va.x >= 0 ? 0 : 1);
            if (va.y <= minY + Math.min(0.085, sy * 0.065) && Math.abs(va.z) >= sz * 0.16) {
              tightGroundBoxes[q].expandByPoint(va);
              groundMeshSet.add(mesh);
            }
            if (va.y <= minY + sy * 0.16) {
              groundBoxes[q].expandByPoint(va);
            }
          }
        }
      }

      // Expandir o pneu completo a partir das malhas que realmente tocam o solo (evita embaladeiras/forras!)
      const fullTireBoxes = [0, 1, 2, 3].map(() => new THREE.Box3());
      if (groundMeshSet.size > 0) {
        const tightCenters = tightGroundBoxes.map(b => b.isEmpty() ? null : b.getCenter(new THREE.Vector3()));
        for (const mesh of groundMeshSet) {
          const posAttr = mesh.geometry.attributes.position;
          const mW = mesh.matrixWorld;
          for (let i = 0; i < posAttr.count; i++) {
            va.fromBufferAttribute(posAttr, i).applyMatrix4(mW);
            const q = (va.z >= 0 ? 0 : 2) + (va.x >= 0 ? 0 : 1);
            const tc = tightCenters[q];
            if (!tc) continue;
            if (Math.abs(va.x - tc.x) <= 0.16 && Math.abs(va.z - tc.z) <= 0.46 && va.y <= minY + sy * 0.56) {
              fullTireBoxes[q].expandByPoint(va);
            }
          }
        }
      }

      const qCenters = [];
      const qRadii = [];
      const qHalfW = [];
      const qMinAbsX = [null, null, null, null];
      for (let q = 0; q < 4; q++) {
        const isFront = q < 2;
        const isLeft = (q % 2 === 0);
        if (!pureBoxes[q].isEmpty()) {
          const b = pureBoxes[q];
          const c = b.getCenter(new THREE.Vector3());
          const s = b.getSize(new THREE.Vector3());
          qCenters[q] = c;
          qRadii[q] = clamp(Math.max(s.y, s.z) * 0.5, 0.24, 0.44);
          qHalfW[q] = clamp(s.x * 0.55, 0.12, 0.28);
        } else if (!tightGroundBoxes[q].isEmpty()) {
          const b = !fullTireBoxes[q].isEmpty() ? fullTireBoxes[q] : tightGroundBoxes[q];
          const c = b.getCenter(new THREE.Vector3());
          const s = b.getSize(new THREE.Vector3());
          const rad = (!fullTireBoxes[q].isEmpty() && s.y > 0.20)
            ? clamp(Math.max(s.y, s.z) * 0.5, 0.24, 0.44)
            : clamp(sy * 0.235, 0.26, 0.38);
          qCenters[q] = new THREE.Vector3(c.x, minY + rad, c.z);
          qRadii[q] = rad;
          qHalfW[q] = clamp(s.x * 0.55, 0.10, 0.24);
          qMinAbsX[q] = Math.min(Math.abs(b.min.x), Math.abs(b.max.x));
        } else if (!groundBoxes[q].isEmpty()) {
          const b = groundBoxes[q];
          const c = b.getCenter(new THREE.Vector3());
          const s = b.getSize(new THREE.Vector3());
          const estR = clamp(sy * 0.235, 0.26, 0.38);
          qCenters[q] = new THREE.Vector3(c.x, minY + estR, c.z);
          qRadii[q] = estR;
          qHalfW[q] = clamp(Math.max(s.x * 0.60, sx * 0.15), 0.14, 0.27);
        } else {
          const estR = clamp(sy * 0.235, 0.26, 0.36);
          qCenters[q] = new THREE.Vector3(
            (isLeft ? 1 : -1) * (bodyHalfW - 0.11),
            minY + estR,
            (isFront ? 1 : -1) * (sz * 0.31)
          );
          qRadii[q] = estR;
          qHalfW[q] = clamp(sx * 0.15, 0.14, 0.25);
        }
      }

      // 2.2 Extrair triângulos reais de pneus e jantes dentro dos 4 cilindros de roda!
      for (const mesh of meshes) {
        const meta = getMeta(mesh);
        if (meta.isDoor || meta.isGlass || meta.isLight || meta.isBodyPaint) continue;
        const geo = mesh.geometry;
        const posAttr = geo.attributes.position;
        const normAttr = geo.attributes.normal;
        const uvAttr = geo.attributes.uv;
        const indexAttr = geo.index;
        const triCount = indexAttr ? Math.floor(indexAttr.count / 3) : Math.floor(posAttr.count / 3);
        if (triCount <= 0) continue;

        const mW = mesh.matrixWorld;
        normMat.getNormalMatrix(mW);
        const triQ = new Int8Array(triCount);
        triQ.fill(-1);
        let extractedAny = false;

        for (let t = 0; t < triCount; t++) {
          const i0 = indexAttr ? indexAttr.getX(t * 3)     : t * 3;
          const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
          const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;
          va.fromBufferAttribute(posAttr, i0).applyMatrix4(mW);
          vb.fromBufferAttribute(posAttr, i1).applyMatrix4(mW);
          vc.fromBufferAttribute(posAttr, i2).applyMatrix4(mW);
          const tx = (va.x + vb.x + vc.x) / 3;
          const ty = (va.y + vb.y + vc.y) / 3;
          const tz = (va.z + vb.z + vc.z) / 3;

          if (meta.isPureTire) {
            triQ[t] = (tz >= 0 ? 0 : 2) + (tx >= 0 ? 0 : 1);
            extractedAny = true;
          } else {
            const q = (tz >= 0 ? 0 : 2) + (tx >= 0 ? 0 : 1);
            const qc = qCenters[q];
            const qr = qRadii[q];
            const qhw = qHalfW[q];
            const minAbsX = qMinAbsX[q];
            if (Math.hypot(tz - qc.z, ty - qc.y) <= qr * 1.09
              && Math.abs(tx - qc.x) <= Math.max(qhw * 1.22, 0.13)
              && ty <= minY + qr * 2.12
              && (minAbsX === null || Math.abs(tx) >= minAbsX - 0.035)) {
              triQ[t] = q;
              extractedAny = true;
            }
          }
        }

        if (!extractedAny) continue;

        const keepPos = [], keepNorm = [], keepUv = [];
        const hasNorm = !!normAttr;
        const hasUv = !!uvAttr;
        for (let t = 0; t < triCount; t++) {
          const i0 = indexAttr ? indexAttr.getX(t * 3)     : t * 3;
          const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
          const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;
          const q = triQ[t];
          if (q >= 0) {
            addTriToWheel(q, meta.matObj, posAttr, normAttr, uvAttr, i0, i1, i2, mW, normMat);
          } else {
            [i0, i1, i2].forEach(idx => {
              keepPos.push(posAttr.getX(idx), posAttr.getY(idx), posAttr.getZ(idx));
              if (hasNorm) keepNorm.push(normAttr.getX(idx), normAttr.getY(idx), normAttr.getZ(idx));
              if (hasUv) keepUv.push(uvAttr.getX(idx), uvAttr.getY(idx));
            });
          }
        }

        if (keepPos.length === 0) {
          mesh.visible = false;
        } else {
          const newGeo = new THREE.BufferGeometry();
          newGeo.setAttribute("position", new THREE.Float32BufferAttribute(keepPos, 3));
          if (hasNorm) newGeo.setAttribute("normal", new THREE.Float32BufferAttribute(keepNorm, 3));
          else newGeo.computeVertexNormals();
          if (hasUv) newGeo.setAttribute("uv", new THREE.Float32BufferAttribute(keepUv, 2));
          mesh.geometry = newGeo;
        }
      }
    }

    // PASSO 3: Construir os 4 pivots independentes alinhados à face exterior do guarda-lamas (zero rodas afundadas ou salientes!)
    const wheelRigs = [];
    const offsets = [];
    let radSum = 0, radCount = 0;

    const rawSpecs = [0, 1, 2, 3].map(q => {
      const isFront = q < 2;
      const isLeft = (q % 2 === 0);
      const bk = wheelBuckets[q];
      if (bk.triCount >= 6 && !bk.bbox.isEmpty()) {
        const bb = bk.bbox;
        const center = bb.getCenter(new THREE.Vector3());
        const size = bb.getSize(new THREE.Vector3());
        const rad = clamp(Math.max(size.y, size.z) * 0.5, 0.25, 0.42);
        const wheelW = clamp(size.x, 0.17, 0.28);
        const rawOuterAbsX = isLeft ? bb.max.x : -bb.min.x;
        const targetOuterX = clamp(rawOuterAbsX, bodyHalfW - 0.032, bodyHalfW + 0.006);
        return {
          bk, center, rad, wheelW, targetOuterX, cz: center.z, hasBucket: true
        };
      }
      const rad = clamp(sy * 0.235, 0.28, 0.36);
      const wheelW = 0.22;
      return {
        bk,
        center: null,
        rad,
        wheelW,
        targetOuterX: bodyHalfW - 0.015,
        cz: (isFront ? 1 : -1) * (sz * 0.31),
        hasBucket: false
      };
    });

    // Simetrizar cada eixo (dianteiro 0/1, traseiro 2/3) para via perfeita sem desvios
    const axlePairs = [[0, 1], [2, 3]];
    const finalSpecs = new Array(4);
    axlePairs.forEach(([qL, qR]) => {
      const sL = rawSpecs[qL], sR = rawSpecs[qR];
      const axleOuterX = (sL.targetOuterX + sR.targetOuterX) * 0.5;
      const axleWheelW = (sL.wheelW + sR.wheelW) * 0.5;
      const axleRad = (sL.rad + sR.rad) * 0.5;
      const axleZ = (sL.cz + sR.cz) * 0.5;
      [qL, qR].forEach(q => {
        finalSpecs[q] = {
          ...rawSpecs[q],
          axleOuterX,
          axleWheelW,
          axleRad,
          axleZ
        };
      });
    });

    for (let q = 0; q < 4; q++) {
      const isFront = q < 2;
      const isLeft = (q % 2 === 0);
      const fs = finalSpecs[q];
      const finalX = (isLeft ? 1 : -1) * (fs.axleOuterX - fs.axleWheelW * 0.5);
      const wheelPalette = fs.hasBucket ? sampleModelWheelPalette(fs.bk, fs.center, fs.axleRad) : null;
      const wa = makeWheelAssembly(THREE, fs.axleRad, fs.axleWheelW, wheelPalette);
      wa.steerGroup.name = `wheel_rig_${q}`;
      wa.steerGroup.userData.isWheelRig = true;
      wa.steerGroup.position.set(finalX, minY + fs.axleRad, fs.axleZ);

      v.bodyHolder.add(wa.steerGroup);
      wheelRigs.push({
        ...wa,
        baseY: minY + fs.axleRad,
        x: finalX, z: fs.axleZ,
        front: isFront, left: isLeft,
        width: fs.axleWheelW,
        radius: fs.axleRad
      });
      offsets.push({ x: finalX, z: fs.axleZ });
      radSum += fs.axleRad;
      radCount++;
    }

    v.wheelRigs = wheelRigs;
    v.wheelOffsets = offsets;
    if (radCount > 0) v.wheelRadius = radSum / radCount;

    v.group.position.copy(savedPos);
    v.group.rotation.copy(savedRot);
    v.group.updateMatrixWorld(true);
  }

  // ============================================================================
  // 2. EXTRAÇÃO REAL DE PEÇAS DA PRÓPRIA MALHA 3D (.GLB / .GLTF) — ZERO CAIXAS FALSAS!
  //    Remove os triângulos reais do capô, para-choques, portas, mala, óticas e
  //    retrovisores diretamente da geometria do carro e coloca-os em pivots reais!
  // ============================================================================
  function addHiddenMechanicalCore(THREE, v, vBox, vSize) {
    // Núcleo mecânico interno estreitado dentro da entrevia das rodas: invisível enquanto
    // o carro está intacto e nunca invade a cava das rodas dianteiras/traseiras!
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.92 });
    const engMat = new THREE.MeshStandardMaterial({ color: 0x7a828d, roughness: 0.44, metalness: 0.70 });
    const radMat = new THREE.MeshStandardMaterial({ color: 0xb8c0ca, roughness: 0.32, metalness: 0.78 });
    const core = new THREE.Group();
    core.name = "internal_mechanical_core";

    const bodyHalfW = v.bodyHalfW || (vSize.x * 0.45);
    let frontInnerWheelX = bodyHalfW - 0.34;
    (v.wheelRigs || []).forEach(w => {
      if (w && w.front) {
        const innerFace = Math.abs(w.x) - ((w.width || 0.22) * 0.5) - 0.07;
        if (innerFace < frontInnerWheelX) frontInnerWheelX = innerFace;
      }
    });
    const innerW = clamp(Math.min(bodyHalfW * 2 - 0.58, frontInnerWheelX * 2), 0.52, 1.08);
    const engLen = Math.max(0.45, vSize.z * 0.22);
    const engZ = vBox.max.z - engLen * 0.5 - 0.24;
    const baseY = vBox.min.y + Math.max(0.30, (v.wheelRadius || 0.30) + 0.02);

    const bay = new THREE.Mesh(new THREE.BoxGeometry(innerW, 0.22, engLen), darkMat);
    bay.position.set(0, baseY + 0.11, engZ);
    core.add(bay);
    const block = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.54, 0.26, engLen * 0.68), engMat);
    block.position.set(0, baseY + 0.26, engZ);
    core.add(block);
    const rad = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.74, 0.28, 0.06), radMat);
    rad.position.set(0, baseY + 0.19, vBox.max.z - 0.22);
    core.add(rad);
    const rearBeam = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.86, 0.16, 0.14), darkMat);
    rearBeam.position.set(0, baseY + 0.10, vBox.min.z + 0.22);
    core.add(rearBeam);

    v.bodyHolder.add(core);
  }

  function attachBreakableParts(THREE, v, vBox, vSize, paintHex) {
    // Caso 1: Modelos esculpidos já são construídos de origem com peças reais destacáveis!
    if (v.modelRoot && v.modelRoot.userData && v.modelRoot.userData.realParts) {
      v.breakableParts = v.modelRoot.userData.realParts;
      if (v.modelRoot.userData.policeStrobe) v.policeStrobe = v.modelRoot.userData.policeStrobe;
      return;
    }

    // Caso 2: Modelos reais .glb / .gltf (Monza, Táxi, Sedan, Hatchback)
    // Extrair DIRETAMENTE os triângulos/sub-malhas reais do próprio carro!
    const parts = {};
    if (!v.modelRoot) { v.breakableParts = parts; return; }

    // Guardar posição/rotação do grupo e alinhar temporariamente à origem para medir em espaço local do bodyHolder!
    const savedPos = v.group.position.clone();
    const savedRot = v.group.rotation.clone();
    v.group.position.set(0, 0, 0);
    v.group.rotation.set(0, 0, 0);
    v.group.updateMatrixWorld(true);

    const BUCKET_META = {
      headlightL: { zone: "front", looseAt: 92, detachAt: 80, minTris: 2,  isHeadlight: true, lightSide: 1, label: "Farol esquerdo" },
      headlightR: { zone: "front", looseAt: 92, detachAt: 80, minTris: 2,  isHeadlight: true, lightSide: 0, label: "Farol direito" },
      taillightL: { zone: "rear",  looseAt: 90, detachAt: 76, minTris: 2,  isTaillight: true, lightSide: 1, label: "Farolim esquerdo" },
      taillightR: { zone: "rear",  looseAt: 90, detachAt: 76, minTris: 2,  isTaillight: true, lightSide: 0, label: "Farolim direito" },
      mirrorL:    { zone: "left",  looseAt: 94, detachAt: 84, minTris: 2,  label: "Espelho esquerdo" },
      mirrorR:    { zone: "right", looseAt: 94, detachAt: 84, minTris: 2,  label: "Espelho direito" },
      frontBumper:{ zone: "front", looseAt: 86, detachAt: 68, minTris: 4,  label: "Para-choques dianteiro" },
      rearBumper: { zone: "rear",  looseAt: 84, detachAt: 64, minTris: 4,  label: "Para-choques traseiro" },
      hood:       { zone: "front", looseAt: 62, detachAt: 36, minTris: 4,  isHood: true, label: "Capô" },
      doorL:      { zone: "left",  looseAt: 56, detachAt: 30, minTris: 4,  isDoor: true, side: 1,  label: "Porta esquerda" },
      doorR:      { zone: "right", looseAt: 56, detachAt: 30, minTris: 4,  isDoor: true, side: -1, label: "Porta direita" },
      fenderL:    { zone: "left",  looseAt: 50, detachAt: 22, minTris: 6,  isFender: true, side: 1,  label: "Guarda-lamas esquerdo" },
      fenderR:    { zone: "right", looseAt: 50, detachAt: 22, minTris: 6,  isFender: true, side: -1, label: "Guarda-lamas direito" },
      trunk:      { zone: "rear",  looseAt: 52, detachAt: 28, minTris: 4,  isTrunk: true, label: "Bagageira" }
    };

    // Recolher todas as sub-malhas do modelo
    const meshList = [];
    v.modelRoot.traverse(ch => {
      if (ch.isMesh && ch.geometry && ch.geometry.attributes && ch.geometry.attributes.position) {
        meshList.push(ch);
      }
    });

    const minX = vBox.min.x, maxX = vBox.max.x;
    const minY = vBox.min.y, maxY = vBox.max.y;
    const minZ = vBox.min.z, maxZ = vBox.max.z;
    const sx = vSize.x || 1.8, sy = vSize.y || 1.4, sz = vSize.z || 4.2;

    const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
    const wa = new THREE.Vector3(), wb = new THREE.Vector3(), wc = new THREE.Vector3();
    const na = new THREE.Vector3(), nb = new THREE.Vector3(), nc = new THREE.Vector3();
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
    const normMat = new THREE.Matrix3();

    // Contagem global por bucket + dados por malha para reconstrução limpa
    const bucketCounts = {};
    Object.keys(BUCKET_META).forEach(k => { bucketCounts[k] = 0; });
    const meshAnalysis = [];

    for (let mi = 0; mi < meshList.length; mi++) {
      const mesh = meshList[mi];
      const matObj = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const matName = (matObj?.name || "").toLowerCase();
      let fullAncName = (mesh.name || "").toLowerCase();
      let p = mesh.parent;
      while (p && p !== v.bodyHolder) {
        fullAncName += " " + (p.name || "").toLowerCase();
        p = p.parent;
      }

      // Nunca cortar rodas/pneus nem vidros da cabine (exceto se pertencerem a uma porta PivotPorta!)
      const isDoorNode = fullAncName.includes("porta") || fullAncName.includes("door");
      const isWheel = fullAncName.includes("wheel") || fullAncName.includes("tire") || fullAncName.includes("pneu") || fullAncName.includes("roda") || matName.includes("tire") || matName.includes("wheel");
      const isGlass = matName.includes("glass") || matName.includes("window") || matName.includes("vidro") || (matObj?.transparent && matObj?.opacity < 0.7);
      const isLightMat = matName.includes("farol") || matName.includes("light") || matName.includes("orange") || matName.includes("lamp");
      if (isWheel || (isGlass && !isDoorNode)) continue;

      const geo = mesh.geometry;
      const posAttr = geo.attributes.position;
      const normAttr = geo.attributes.normal;
      const uvAttr = geo.attributes.uv;
      const indexAttr = geo.index;
      const triCount = indexAttr ? Math.floor(indexAttr.count / 3) : Math.floor(posAttr.count / 3);
      if (triCount <= 0) continue;

      const mW = mesh.matrixWorld;
      normMat.getNormalMatrix(mW);
      const triAssign = new Array(triCount);

      // Se toda a malha é uma porta separada (ex: PivotPorta em car_blender.glb), determina o lado pelo centro!
      let forcedBucket = null;
      if (isDoorNode) {
        const mb = new THREE.Box3().setFromObject(mesh);
        const mc = mb.getCenter(new THREE.Vector3());
        forcedBucket = mc.x >= 0 ? "doorL" : "doorR";
      }

      for (let t = 0; t < triCount; t++) {
        const i0 = indexAttr ? indexAttr.getX(t * 3)     : t * 3;
        const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
        const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;

        va.fromBufferAttribute(posAttr, i0);
        vb.fromBufferAttribute(posAttr, i1);
        vc.fromBufferAttribute(posAttr, i2);
        wa.copy(va).applyMatrix4(mW);
        wb.copy(vb).applyMatrix4(mW);
        wc.copy(vc).applyMatrix4(mW);

        const cx = (wa.x + wb.x + wc.x) / 3;
        const cy = (wa.y + wb.y + wc.y) / 3;
        const cz = (wa.z + wb.z + wc.z) / 3;

        e1.subVectors(wb, wa);
        e2.subVectors(wc, wa);
        fn.crossVectors(e1, e2);
        const fLen = fn.length();
        if (fLen > 1e-7) fn.divideScalar(fLen);

        let bKey = null;
        if (forcedBucket) {
          bKey = forcedBucket;
        } else if (isLightMat && cz > maxZ - 0.56) {
          bKey = cx >= 0 ? "headlightL" : "headlightR";
        } else if (isLightMat && cz < minZ + 0.56) {
          bKey = cx >= 0 ? "taillightL" : "taillightR";
        } else if (Math.abs(cx) > sx * 0.47 && cy > minY + sy * 0.45 && cy < minY + sy * 0.78 && cz > minZ + sz * 0.34 && cz < maxZ - sz * 0.22) {
          bKey = cx >= 0 ? "mirrorL" : "mirrorR";
        } else if (cz > maxZ - 0.38 && cy < minY + sy * 0.46) {
          bKey = "frontBumper";
        } else if (cz < minZ + 0.38 && cy < minY + sy * 0.48) {
          bKey = "rearBumper";
        } else if (fn.y > 0.32 && cz > maxZ - sz * 0.35 && cz < maxZ - 0.14 && cy > minY + sy * 0.36 && cy < minY + sy * 0.74 && Math.abs(cx) < sx * 0.43) {
          bKey = "hood";
        } else if ((fn.y > 0.26 || fn.z < -0.50) && cz < minZ + sz * 0.25 && cz > minZ + 0.06 && cy > minY + sy * 0.40 && cy < minY + sy * 0.76 && Math.abs(cx) < sx * 0.42) {
          bKey = "trunk";
        } else if (Math.abs(fn.x) > 0.40 && Math.abs(cx) > sx * 0.35 && cz > minZ + sz * 0.28 && cz < maxZ - sz * 0.33 && cy > minY + sy * 0.18 && cy < minY + sy * 0.64) {
          bKey = cx >= 0 ? "doorL" : "doorR";
        } else if (Math.abs(fn.x) > 0.40 && Math.abs(cx) > sx * 0.35 && cz >= maxZ - sz * 0.33 && cz < maxZ - 0.30 && cy > minY + sy * 0.18 && cy < minY + sy * 0.62) {
          bKey = cx >= 0 ? "fenderL" : "fenderR";
        }

        triAssign[t] = bKey;
        if (bKey) bucketCounts[bKey]++;
      }
      meshAnalysis.push({ mesh, matObj, posAttr, normAttr, uvAttr, indexAttr, triCount, triAssign, mW });
    }

    // Só ativar buckets que realmente tenham triângulos suficientes da própria malha do carro!
    const validBuckets = {};
    Object.keys(BUCKET_META).forEach(k => {
      if (bucketCounts[k] >= BUCKET_META[k].minTris) {
        validBuckets[k] = {
          meta: BUCKET_META[k],
          subMeshes: new Map(), // material -> { pos:[], norm:[], uv:[] }
          bbox: new THREE.Box3()
        };
      }
    });

    // Extrair triângulos reais para os buckets válidos e reconstruir a malha base SEM esses triângulos!
    for (let ai = 0; ai < meshAnalysis.length; ai++) {
      const ma = meshAnalysis[ai];
      let removedAny = false;
      for (let t = 0; t < ma.triCount; t++) {
        if (ma.triAssign[t] && validBuckets[ma.triAssign[t]]) { removedAny = true; break; }
      }
      if (!removedAny) continue;

      normMat.getNormalMatrix(ma.mW);
      const corePos = [], coreNorm = [], coreUv = [];
      const hasNorm = !!ma.normAttr;
      const hasUv = !!ma.uvAttr;

      for (let t = 0; t < ma.triCount; t++) {
        const bKey = ma.triAssign[t];
        const i0 = ma.indexAttr ? ma.indexAttr.getX(t * 3)     : t * 3;
        const i1 = ma.indexAttr ? ma.indexAttr.getX(t * 3 + 1) : t * 3 + 1;
        const i2 = ma.indexAttr ? ma.indexAttr.getX(t * 3 + 2) : t * 3 + 2;

        if (bKey && validBuckets[bKey]) {
          const bk = validBuckets[bKey];
          let sub = bk.subMeshes.get(ma.matObj);
          if (!sub) { sub = { pos: [], norm: [], uv: [] }; bk.subMeshes.set(ma.matObj, sub); }

          [i0, i1, i2].forEach(idx => {
            va.fromBufferAttribute(ma.posAttr, idx).applyMatrix4(ma.mW);
            sub.pos.push(va.x, va.y, va.z);
            bk.bbox.expandByPoint(va);
            if (hasNorm) {
              na.fromBufferAttribute(ma.normAttr, idx).applyMatrix3(normMat).normalize();
              sub.norm.push(na.x, na.y, na.z);
            }
            if (hasUv) {
              sub.uv.push(ma.uvAttr.getX(idx), ma.uvAttr.getY(idx));
            }
          });
        } else {
          // Mantém o triângulo na malha base exatamente em coordenadas locais originais (zero perda!)
          [i0, i1, i2].forEach(idx => {
            corePos.push(ma.posAttr.getX(idx), ma.posAttr.getY(idx), ma.posAttr.getZ(idx));
            if (hasNorm) coreNorm.push(ma.normAttr.getX(idx), ma.normAttr.getY(idx), ma.normAttr.getZ(idx));
            if (hasUv) coreUv.push(ma.uvAttr.getX(idx), ma.uvAttr.getY(idx));
          });
        }
      }

      if (corePos.length === 0) {
        ma.mesh.visible = false;
      } else {
        const newCoreGeo = new THREE.BufferGeometry();
        newCoreGeo.setAttribute("position", new THREE.Float32BufferAttribute(corePos, 3));
        if (hasNorm) newCoreGeo.setAttribute("normal", new THREE.Float32BufferAttribute(coreNorm, 3));
        else newCoreGeo.computeVertexNormals();
        if (hasUv) newCoreGeo.setAttribute("uv", new THREE.Float32BufferAttribute(coreUv, 2));
        ma.mesh.geometry = newCoreGeo;
      }
    }

    // Construir os pivots reais no bodyHolder com as peças extraídas (DoubleSide para nunca ficarem invisíveis ao rolar!)
    Object.keys(validBuckets).forEach(k => {
      const bk = validBuckets[k];
      const bb = bk.bbox;
      const center = bb.getCenter(new THREE.Vector3());
      const pivot = center.clone();
      // Dobradiças realistas para capô, bagageira e portas!
      if (bk.meta.isHood)  pivot.set(center.x, bb.max.y, bb.min.z);
      if (bk.meta.isTrunk) pivot.set(center.x, bb.max.y, bb.max.z);
      if (bk.meta.isDoor)  pivot.set(center.x, center.y, bb.max.z);

      const holder = new THREE.Group();
      holder.position.copy(pivot);

      bk.subMeshes.forEach((sub, srcMat) => {
        // Deslocar vértices para o referencial do pivot -> posição idêntica ao milímetro no carro intacto!
        for (let i = 0; i < sub.pos.length; i += 3) {
          sub.pos[i]     -= pivot.x;
          sub.pos[i + 1] -= pivot.y;
          sub.pos[i + 2] -= pivot.z;
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute("position", new THREE.Float32BufferAttribute(sub.pos, 3));
        if (sub.norm.length === sub.pos.length) pGeo.setAttribute("normal", new THREE.Float32BufferAttribute(sub.norm, 3));
        else pGeo.computeVertexNormals();
        if (sub.uv.length === (sub.pos.length / 3) * 2) pGeo.setAttribute("uv", new THREE.Float32BufferAttribute(sub.uv, 2));

        const pMat = srcMat ? srcMat.clone() : new THREE.MeshStandardMaterial({ color: 0x333740, roughness: 0.5 });
        pMat.side = THREE.DoubleSide;
        const pm = new THREE.Mesh(pGeo, pMat);
        pm.castShadow = true;
        pm.receiveShadow = true;
        holder.add(pm);
      });

      v.bodyHolder.add(holder);
      parts[k] = {
        key: k,
        holder,
        mesh: holder,
        state: "intact",
        basePos: pivot.clone(),
        baseRot: new THREE.Euler(0, 0, 0),
        ...bk.meta
      };
    });

    // Adicionar motor 3D e chassi interno escondido para ficar à vista quando o capô/para-choques saltar!
    addHiddenMechanicalCore(THREE, v, vBox, vSize);

    // No Táxi de Lisboa, o luminoso amarelo TÁXI no tejadilho é peça própria e destacável!
    if (v.kind === "taxi") {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.19, 0.22),
        new THREE.MeshBasicMaterial({ color: 0xf2b705 })
      );
      const sh = new THREE.Group();
      sh.position.set(0, vBox.max.y + 0.10, -0.06);
      sh.add(sign);
      v.bodyHolder.add(sh);
      parts.roofSign = {
        key: "roofSign", holder: sh, mesh: sign, state: "intact",
        basePos: sh.position.clone(), baseRot: new THREE.Euler(0, 0, 0),
        zone: "any", looseAt: 48, detachAt: 20, label: "Luminoso TÁXI"
      };
    }

    // Repor posição e rotação mundiais do carro!
    v.group.position.copy(savedPos);
    v.group.rotation.copy(savedRot);
    v.group.updateMatrixWorld(true);

    v.breakableParts = parts;
  }

  // ============================================================================
  // 3. GESTOR DE EFEITOS MUNDIAIS (MARCAS DE PNEU, FUMO, FAÍSCAS, VIDRO E PEÇAS!)
  // ============================================================================
  function createPuffTexture(THREE, mode = "smoke") {
    const cv = document.createElement("canvas");
    cv.width = 64; cv.height = 64;
    const ctx = cv.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    if (mode === "spark") {
      g.addColorStop(0.0, "rgba(255,250,210,1.0)");
      g.addColorStop(0.35, "rgba(255,175,60,0.92)");
      g.addColorStop(1.0, "rgba(255,80,10,0.0)");
    } else if (mode === "fire") {
      g.addColorStop(0.0, "rgba(255,245,170,0.95)");
      g.addColorStop(0.45, "rgba(255,115,25,0.75)");
      g.addColorStop(1.0, "rgba(180,25,5,0.0)");
    } else if (mode === "glass") {
      g.addColorStop(0.0, "rgba(230,248,255,0.95)");
      g.addColorStop(0.65, "rgba(170,220,245,0.7)");
      g.addColorStop(1.0, "rgba(140,200,235,0.0)");
    } else {
      g.addColorStop(0.0, "rgba(255,255,255,0.82)");
      g.addColorStop(0.50, "rgba(225,228,234,0.42)");
      g.addColorStop(1.0, "rgba(200,205,212,0.0)");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createWorldFX(THREE, scene, getGroundYFn) {
    const groundAt = getGroundYFn || (() => 0.06);

    // --- A. MARCAS DE PNEU NO ASFALTO (SKIDMARKS EM RING BUFFER DE 2200 SEGMENTOS!) ---
    const MAX_SKIDS = 2200;
    const skidPos = new Float32Array(MAX_SKIDS * 6 * 3);
    const skidCol = new Float32Array(MAX_SKIDS * 6 * 3);
    const skidAges = new Float32Array(MAX_SKIDS);
    const skidActive = new Uint8Array(MAX_SKIDS);
    const skidGeo = new THREE.BufferGeometry();
    skidGeo.setAttribute("position", new THREE.BufferAttribute(skidPos, 3));
    skidGeo.setAttribute("color", new THREE.BufferAttribute(skidCol, 3));
    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x0d0e12,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4
    });
    const skidMesh = new THREE.Mesh(skidGeo, skidMat);
    skidMesh.frustumCulled = false;
    skidMesh.renderOrder = 3;
    scene.add(skidMesh);

    let skidHead = 0;
    let skidDirty = false;
    const skidTrack = new Map(); // key -> { x, y, z, on }

    function addSkid(key, wx, wy, wz, width, on) {
      let tr = skidTrack.get(key);
      if (!on) {
        if (tr) tr.on = false;
        return;
      }
      const py = wy + 0.032;
      if (tr && tr.on) {
        const dx = wx - tr.x, dz = wz - tr.z;
        const dist2 = dx * dx + dz * dz;
        if (dist2 < 0.04) return;
        if (dist2 > 18) {
          tr.x = wx; tr.y = py; tr.z = wz;
          return;
        }
        const len = Math.sqrt(dist2);
        const sx = (-dz / len) * (width * 0.5);
        const sz = (dx / len) * (width * 0.5);

        const idx = skidHead;
        skidHead = (skidHead + 1) % MAX_SKIDS;
        skidAges[idx] = 0;
        skidActive[idx] = 1;

        const base = idx * 18;
        const p0x = tr.x - sx, p0z = tr.z - sz;
        const p1x = tr.x + sx, p1z = tr.z + sz;
        const p2x = wx + sx,   p2z = wz + sz;
        const p3x = wx - sx,   p3z = wz - sz;

        // Tri 1: p0, p3, p2 | Tri 2: p0, p2, p1
        skidPos[base + 0] = p0x; skidPos[base + 1] = tr.y; skidPos[base + 2] = p0z;
        skidPos[base + 3] = p3x; skidPos[base + 4] = py;   skidPos[base + 5] = p3z;
        skidPos[base + 6] = p2x; skidPos[base + 7] = py;   skidPos[base + 8] = p2z;
        skidPos[base + 9] = p0x; skidPos[base + 10] = tr.y; skidPos[base + 11] = p0z;
        skidPos[base + 12] = p2x; skidPos[base + 13] = py;  skidPos[base + 14] = p2z;
        skidPos[base + 15] = p1x; skidPos[base + 16] = tr.y; skidPos[base + 17] = p1z;

        for (let k = 0; k < 18; k++) skidCol[base + k] = 0.08;
        skidDirty = true;
      }
      if (!tr) { tr = { x: wx, y: py, z: wz, on: true }; skidTrack.set(key, tr); }
      else { tr.x = wx; tr.y = py; tr.z = wz; tr.on = true; }
    }

    // --- B. PARTÍCULAS (FUMO DE PNEU, FUMO DO CAPÔ, FOGO, FAÍSCAS, VIDRO) ---
    const texSmoke = createPuffTexture(THREE, "smoke");
    const texSpark = createPuffTexture(THREE, "spark");
    const texFire = createPuffTexture(THREE, "fire");
    const texGlass = createPuffTexture(THREE, "glass");
    const MAX_PARTICLES = 260;
    const particles = [];

    function spawnParticle(cfg) {
      let pt = null;
      if (particles.length < MAX_PARTICLES) {
        const mat = new THREE.SpriteMaterial({
          map: cfg.tex, color: cfg.color, transparent: true, opacity: cfg.alpha0,
          depthWrite: false, blending: cfg.additive ? THREE.AdditiveBlending : THREE.NormalBlending
        });
        const sp = new THREE.Sprite(mat);
        scene.add(sp);
        pt = { sp, mat, active: true };
        particles.push(pt);
      } else {
        // Reutiliza a partícula mais antiga/inativa
        pt = particles.find(p => !p.active) || particles[0];
        pt.mat.map = cfg.tex;
        pt.mat.color.setHex(cfg.color);
        pt.mat.blending = cfg.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
        pt.mat.needsUpdate = true;
        pt.sp.visible = true;
        pt.active = true;
      }
      pt.px = cfg.x; pt.py = cfg.y; pt.pz = cfg.z;
      pt.vx = cfg.vx; pt.vy = cfg.vy; pt.vz = cfg.vz;
      pt.life = cfg.life; pt.maxLife = cfg.life;
      pt.s0 = cfg.s0; pt.s1 = cfg.s1;
      pt.alpha0 = cfg.alpha0;
      pt.grav = cfg.grav || 0;
      pt.drag = cfg.drag || 1.2;
      pt.bounce = !!cfg.bounce;
      pt.sp.position.set(pt.px, pt.py, pt.pz);
      pt.sp.scale.set(pt.s0, pt.s0, 1);
      pt.mat.opacity = pt.alpha0;
    }

    function burstTireSmoke(x, y, z, vx = 0, vz = 0, count = 2) {
      for (let i = 0; i < count; i++) {
        spawnParticle({
          tex: texSmoke, color: 0xd8dde4, alpha0: 0.42, additive: false,
          x: x + (Math.random() - 0.5) * 0.22,
          y: y + 0.08,
          z: z + (Math.random() - 0.5) * 0.22,
          vx: vx * 0.22 + (Math.random() - 0.5) * 0.9,
          vy: 0.55 + Math.random() * 0.75,
          vz: vz * 0.22 + (Math.random() - 0.5) * 0.9,
          s0: 0.36, s1: 1.45 + Math.random() * 0.55,
          life: 0.95 + Math.random() * 0.55,
          grav: -0.25, drag: 1.4
        });
      }
    }

    function burstHoodSmoke(x, y, z, darkLevel = 0.3) {
      // darkLevel: 0 (vapor claro) -> 1 (fumo preto denso)
      const cVal = Math.round(clamp(215 - darkLevel * 185, 22, 220));
      const hex = (cVal << 16) | (cVal << 8) | cVal;
      spawnParticle({
        tex: texSmoke, color: hex, alpha0: 0.36 + darkLevel * 0.34, additive: false,
        x: x + (Math.random() - 0.5) * 0.35,
        y: y + 0.08,
        z: z + (Math.random() - 0.5) * 0.35,
        vx: (Math.random() - 0.5) * 0.65,
        vy: 1.15 + Math.random() * 0.85,
        vz: (Math.random() - 0.5) * 0.65,
        s0: 0.42, s1: 1.75 + darkLevel * 0.85,
        life: 1.4 + Math.random() * 0.9,
        grav: -0.35, drag: 0.8
      });
    }

    function burstHoodFire(x, y, z) {
      spawnParticle({
        tex: texFire, color: 0xff9b35, alpha0: 0.88, additive: true,
        x: x + (Math.random() - 0.5) * 0.30,
        y: y + 0.05,
        z: z + (Math.random() - 0.5) * 0.30,
        vx: (Math.random() - 0.5) * 0.45,
        vy: 1.4 + Math.random() * 1.1,
        vz: (Math.random() - 0.5) * 0.45,
        s0: 0.58, s1: 0.14,
        life: 0.38 + Math.random() * 0.25,
        grav: -0.6, drag: 1.0
      });
    }

    function burstSparks(x, y, z, nx, nz, count = 12) {
      for (let i = 0; i < count; i++) {
        const sp = 2.8 + Math.random() * 7.2;
        spawnParticle({
          tex: texSpark, color: 0xffd27a, alpha0: 0.96, additive: true,
          x, y, z,
          vx: (nx + (Math.random() - 0.5) * 1.3) * sp,
          vy: 1.6 + Math.random() * 4.4,
          vz: (nz + (Math.random() - 0.5) * 1.3) * sp,
          s0: 0.16, s1: 0.04,
          life: 0.28 + Math.random() * 0.34,
          grav: 11.5, drag: 0.7, bounce: true
        });
      }
    }

    function burstGlass(x, y, z, nx, nz, count = 10) {
      for (let i = 0; i < count; i++) {
        const sp = 2.0 + Math.random() * 4.8;
        spawnParticle({
          tex: texGlass, color: 0xdaf2ff, alpha0: 0.85, additive: false,
          x: x + (Math.random() - 0.5) * 0.35,
          y: y + 0.15,
          z: z + (Math.random() - 0.5) * 0.35,
          vx: (nx + (Math.random() - 0.5) * 1.4) * sp,
          vy: 1.8 + Math.random() * 3.2,
          vz: (nz + (Math.random() - 0.5) * 1.4) * sp,
          s0: 0.11, s1: 0.07,
          life: 0.85 + Math.random() * 0.65,
          grav: 13.0, drag: 0.35, bounce: true
        });
      }
    }

    // --- C. PEÇAS 3D DESTACADAS DO CARRO (CAEM E QUICAM NO ASFALTO!) ---
    const MAX_DEBRIS = 45;
    const debrisList = [];

    function spawnDetachedPart(partObj, carVelX, carVelZ, nx, nz, impactSpeed) {
      if (!partObj || partObj.state === "detached") return;
      partObj.state = "detached";
      const holder = partObj.holder;
      holder.updateMatrixWorld(true);
      const wp = new THREE.Vector3();
      const wq = new THREE.Quaternion();
      const ws = new THREE.Vector3();
      holder.matrixWorld.decompose(wp, wq, ws);

      if (!partObj.baseScale) partObj.baseScale = holder.scale.clone();
      if (holder.parent) holder.parent.remove(holder);
      holder.position.copy(wp);
      holder.quaternion.copy(wq);
      holder.scale.copy(ws);

      // Re-centrar os filhos no centro de massa da peça real (para capô/portas rodarem naturalmente no ar!)
      const localBox = new THREE.Box3();
      holder.children.forEach(ch => {
        if (!ch.userData._origPos) ch.userData._origPos = ch.position.clone();
        ch.updateMatrixWorld(true);
        const cb = new THREE.Box3().setFromObject(ch);
        localBox.union(cb);
      });
      let halfH = 0.07;
      if (!localBox.isEmpty()) {
        const worldCenter = localBox.getCenter(new THREE.Vector3());
        const size = localBox.getSize(new THREE.Vector3());
        halfH = clamp(Math.min(size.x, size.y, size.z) * 0.55, 0.045, 0.22);
        const offsetWorld = worldCenter.clone().sub(wp);
        if (offsetWorld.lengthSq() > 1e-4) {
          const invQ = wq.clone().invert();
          const localShift = offsetWorld.clone().applyQuaternion(invQ);
          holder.position.copy(worldCenter);
          holder.children.forEach(ch => ch.position.sub(localShift));
        }
      }
      scene.add(holder);

      const kick = Math.min(11, 2.6 + impactSpeed * 0.42);
      const deb = {
        obj: holder,
        vx: carVelX * 0.55 + nx * kick + (Math.random() - 0.5) * 2.8,
        vy: 2.2 + Math.min(4.8, impactSpeed * 0.24) + Math.random() * 1.6,
        vz: carVelZ * 0.55 + nz * kick + (Math.random() - 0.5) * 2.8,
        rx: (Math.random() - 0.5) * 8.5,
        ry: (Math.random() - 0.5) * 7.5,
        rz: (Math.random() - 0.5) * 8.5,
        halfH,
        age: 0,
        settled: false
      };
      debrisList.push(deb);
      if (debrisList.length > MAX_DEBRIS) {
        const old = debrisList.shift();
        if (old && old.obj && old.obj.parent) old.obj.parent.remove(old.obj);
      }
    }

    // --- D. CAMERA SHAKE DE IMPACTO ---
    let shakeAmt = 0;
    function addShake(amount) { shakeAmt = Math.min(1.4, shakeAmt + amount); }
    function getShakeOffset(elapsed) {
      if (shakeAmt < 0.004) return { x: 0, y: 0, z: 0 };
      const a = shakeAmt * 0.18;
      return {
        x: Math.sin(elapsed * 58) * a,
        y: Math.cos(elapsed * 67) * a * 0.75,
        z: Math.sin(elapsed * 49 + 1.4) * a
      };
    }

    const _camFwd = new THREE.Vector3();
    const _toObj = new THREE.Vector3();
    const _projPt = new THREE.Vector3();
    function isOutOfCameraView(camera, pos, minDist = 8.0) {
      if (!camera || !pos) return false;
      const dist = camera.position.distanceTo(pos);
      if (dist < minDist) return false;
      camera.getWorldDirection(_camFwd);
      _toObj.subVectors(pos, camera.position).divideScalar(dist || 1);
      if (_camFwd.dot(_toObj) < 0.08) return true; // Atrás da câmara!
      _projPt.copy(pos).project(camera);
      return Math.abs(_projPt.x) > 1.15 || Math.abs(_projPt.y) > 1.15 || _projPt.z > 1.0 || _projPt.z < -1.0;
    }

    function update(dt, camera = null) {
      shakeAmt *= Math.exp(-dt * 4.5);
      if (shakeAmt < 0.002) shakeAmt = 0;

      // Fade gradual das marcas de pneu após 50s
      let anySkidChange = skidDirty;
      skidDirty = false;
      for (let i = 0; i < MAX_SKIDS; i++) {
        if (!skidActive[i]) continue;
        skidAges[i] += dt;
        if (skidAges[i] > 140) {
          skidActive[i] = 0;
          const base = i * 18;
          for (let k = 0; k < 18; k++) skidPos[base + k] = 0;
          anySkidChange = true;
        }
      }
      if (anySkidChange) {
        skidGeo.attributes.position.needsUpdate = true;
        skidGeo.attributes.color.needsUpdate = true;
      }

      // Atualizar partículas
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        if (!pt.active) continue;
        pt.life -= dt;
        if (pt.life <= 0) {
          pt.active = false;
          pt.sp.visible = false;
          continue;
        }
        const damp = Math.exp(-pt.drag * dt);
        pt.vy -= pt.grav * dt;
        pt.vx *= damp; pt.vy *= damp; pt.vz *= damp;
        pt.px += pt.vx * dt; pt.py += pt.vy * dt; pt.pz += pt.vz * dt;
        const gy = groundAt(pt.px, pt.pz) + 0.03;
        if (pt.bounce && pt.py < gy && pt.vy < 0) {
          pt.py = gy;
          pt.vy *= -0.35;
          pt.vx *= 0.62; pt.vz *= 0.62;
        }
        const t = 1 - pt.life / pt.maxLife;
        const sc = pt.s0 + (pt.s1 - pt.s0) * t;
        pt.sp.position.set(pt.px, pt.py, pt.pz);
        pt.sp.scale.set(sc, sc, 1);
        const fadeIn = Math.min(1, t / 0.12);
        pt.mat.opacity = pt.alpha0 * fadeIn * (1 - t);
      }

      // Atualizar peças 3D soltas no asfalto (desaparecem quando o jogador não está a olhar para elas!)
      for (let i = debrisList.length - 1; i >= 0; i--) {
        const d = debrisList[i];
        d.age += dt;
        if (d.age > 3.2 && ((camera && isOutOfCameraView(camera, d.obj.position, 8.0)) || d.age > 55)) {
          d.outOfViewTime = (d.outOfViewTime || 0) + dt;
          if (d.outOfViewTime >= 1.2 || d.age > 55) {
            if (d.obj && d.obj.parent) d.obj.parent.remove(d.obj);
            debrisList.splice(i, 1);
            continue;
          }
        } else {
          d.outOfViewTime = 0;
        }
        if (d.settled) continue;
        d.vy -= 16.5 * dt;
        d.obj.position.x += d.vx * dt;
        d.obj.position.y += d.vy * dt;
        d.obj.position.z += d.vz * dt;
        d.obj.rotation.x += d.rx * dt;
        d.obj.rotation.y += d.ry * dt;
        d.obj.rotation.z += d.rz * dt;
        const gy = groundAt(d.obj.position.x, d.obj.position.z) + d.halfH;
        if (d.obj.position.y <= gy) {
          d.obj.position.y = gy;
          if (Math.abs(d.vy) > 0.85) {
            d.vy = -d.vy * 0.36;
          } else {
            d.vy = 0;
          }
          d.vx *= 0.72; d.vz *= 0.72;
          d.rx *= 0.55; d.ry *= 0.55; d.rz *= 0.55;
          if (Math.hypot(d.vx, d.vz) < 0.08 && Math.abs(d.vy) < 0.05) {
            d.settled = true;
          }
        }
      }
    }

    function removeDebrisForHolder(holder) {
      if (!holder) return;
      for (let i = debrisList.length - 1; i >= 0; i--) {
        if (debrisList[i] && debrisList[i].obj === holder) {
          debrisList.splice(i, 1);
        }
      }
      if (holder.parent === scene) scene.remove(holder);
    }

    return {
      addSkid,
      burstTireSmoke,
      burstHoodSmoke,
      burstHoodFire,
      burstSparks,
      burstGlass,
      spawnDetachedPart,
      removeDebrisForHolder,
      addShake,
      getShakeOffset,
      update,
      getStats: () => ({
        skidHead,
        debrisCount: debrisList.length,
        activeParticles: particles.filter(p => p.active).length
      })
    };
  }

  // ============================================================================
  // 4. DANO PROGRESSIVO COM QUEDA DE PEÇAS & DEGRADAÇÃO MECÂNICA
  // ============================================================================
  function initCarDynamicState(v, vBox, vSize, paintHex, THREE) {
    const tn = getTune(v.kind);
    v.vx = 0;
    v.vz = 0;
    v.angVelY = 0;
    v.steerSmoothed = 0;
    v.rollVel = 0;
    v.pitchVel = 0;
    v.heave = 0;
    v.heaveVel = 0;
    v.vy = 0;
    v.airborne = false;
    v.airTime = 0;
    v.groundPitch = 0;
    v.groundRoll = 0;
    v.prevGroundPitch = 0;
    v.airPitchVel = 0;
    v.airRollVel = 0;
    v.peakClimbVy = 0;
    v.peakClimbTimer = 0;
    v.launchSpinTimer = 0;
    v.gear = 0;
    v.shiftTimer = 0;
    v.rpm = 0.16;
    v.gear = 0;
    v.rpm = 0.16;
    v.shiftTimer = 0;
    v.shiftKickTimer = 0;
    v.downshiftBlipTimer = 0;
    v.shifting = false;
    v.throttle = 0;
    v.skid = 0;
    v.health = 100;
    v.maxHealth = 100;
    v.crashCooldown = 0;
    v.sputterTimer = 0;
    v.sputterActive = false;
    v.damageSteerBias = 0;
    v.smokeTimer = 0;
    v.headBrokenL = false;
    v.headBrokenR = false;
    v.tailBrokenL = false;
    v.tailBrokenR = false;
    v.wheelSpin = [0, 0, 0, 0];
    v.wheelComp = [0, 0, 0, 0];
    v.wheelSlip = [0, 0, 0, 0];
    v.mass = tn.mass;
    v.vmax = tn.vmax;
    v.accel = tn.accel;
    v.grip = tn.grip;
    v.vBox = vBox;
    v.vSize = vSize;
    v.cabinRoofY = (v.modelRoot?.userData?.cabinRoofY !== undefined)
      ? v.modelRoot.userData.cabinRoofY
      : (vBox.max.y - 0.10);
    v.wheelRigs = v.modelRoot?.userData?.wheelRigs || null;
    v.wheelRadius = v.modelRoot?.userData?.wheelRadius || 0.33;

    // Extrair e animar automaticamente as 4 rodas reais nos modelos .GLB/.GLTF (rolar + virar à esquerda/direita!)
    if (!v.wheelRigs || v.wheelRigs.length < 4) {
      rigWheelsForModelCar(THREE, v, vBox, vSize);
    }
    attachBreakableParts(THREE, v, vBox, vSize, paintHex);

    const bodyHalfW = v.bodyHalfW || v.modelRoot?.userData?.bodyHalfW || (vSize.x * 0.45);
    v.bodyHalfW = bodyHalfW;
    v.halfW = bodyHalfW * 0.98;
    v.halfL = vSize.z * 0.49;
    v.radius = Math.max(1.8, vSize.z * 0.46);
    if (v.wheelRigs && v.wheelRigs.length === 4 && (!v.wheelOffsets || v.wheelOffsets.length < 4)) {
      v.wheelOffsets = v.wheelRigs.map(w => ({ x: w.x, z: w.z }));
    } else if (!v.wheelOffsets || v.wheelOffsets.length < 4) {
      v.wheelOffsets = [
        { x:  v.halfW * 0.84, z:  v.halfL * 0.64 }, // FL
        { x: -v.halfW * 0.84, z:  v.halfL * 0.64 }, // FR
        { x:  v.halfW * 0.84, z: -v.halfL * 0.64 }, // RL
        { x: -v.halfW * 0.84, z: -v.halfL * 0.64 }  // RR
      ];
    }
    // Seat spec calculado diretamente da altura real da cabine e largura da carroçaria (ZERO cabeça/braço fora!)
    v.seatSpec = {
      kind: "car",
      seatX: clamp(bodyHalfW * 0.40, 0.28, 0.36),
      seatY: clamp(v.cabinRoofY - 1.50, -0.44, -0.10),
      seatZ: -0.10,
      doorX: bodyHalfW + 0.56,
      doorY: 0.0,
      doorZ: -0.10,
      roofClearY: v.cabinRoofY,
      enterDur: 0.78,
      exitDur: 0.54,
      leanMult: 0.055,
      mountTilt: 0.025
    };

    // Piscas de canto (âmbar frente/trás esquerdo/direito) colados exatamente à superfície real do chassi
    v.blinker = null;
    v.sirenOn = false;
    if (v.bodyHolder && vBox && vSize) {
      const sigGeo = new THREE.BoxGeometry(0.085, 0.062, 0.052);
      const sigLMat = new THREE.MeshStandardMaterial({ color: 0x3a2304, emissive: 0xff9400, emissiveIntensity: 0, roughness: 0.35 });
      const sigRMat = new THREE.MeshStandardMaterial({ color: 0x3a2304, emissive: 0xff9400, emissiveIntensity: 0, roughness: 0.35 });
      const corners = [];

      if (v.modelRoot?.userData?.realParts) {
        const ud = v.modelRoot.userData;
        const bx = (ud.profW || bodyHalfW * 2) * 0.445;
        const yf = (ud.lowerBeltY !== undefined ? ud.lowerBeltY - 0.18 : vBox.min.y + vSize.y * 0.40);
        const yr = (ud.lowerBeltY !== undefined ? ud.lowerBeltY - 0.16 : vBox.min.y + vSize.y * 0.42);
        const zf = (ud.maxZ !== undefined ? ud.maxZ - 0.02 : vBox.max.z - 0.05);
        const zr = (ud.minZ !== undefined ? ud.minZ + 0.02 : vBox.min.z + 0.05);
        corners.push(
          { x:  bx, y: yf, z: zf, mat: sigLMat },
          { x:  bx, y: yr, z: zr, mat: sigLMat },
          { x: -bx, y: yf, z: zf, mat: sigRMat },
          { x: -bx, y: yr, z: zr, mat: sigRMat }
        );
      } else {
        const savedPos = v.group.position.clone();
        const savedRot = v.group.rotation.clone();
        v.group.position.set(0, 0, 0);
        v.group.rotation.set(0, 0, 0);
        v.group.updateMatrixWorld(true);

        const probeMeshes = [];
        v.bodyHolder.traverse(ch => {
          if (!ch.isMesh || !ch.visible) return;
          const mat = Array.isArray(ch.material) ? ch.material[0] : ch.material;
          if (mat && mat.transparent) return;
          let p = ch;
          while (p && p !== v.bodyHolder) {
            if (p.userData?.isWheelRig || p.name === "internal_mechanical_core") return;
            p = p.parent;
          }
          probeMeshes.push(ch);
        });

        const rc = new THREE.Raycaster();
        const dirVec = new THREE.Vector3();
        const origVec = new THREE.Vector3();
        const xFracs = [0.85, 0.80, 0.75, 0.70, 0.65];
        const yOffs = [0, -0.05, 0.05, -0.10, 0.10];

        const probeCorner = (side, isFront) => {
          const dirZ = isFront ? -1 : 1;
          const startZ = isFront ? (vBox.max.z + 1.0) : (vBox.min.z - 1.0);
          const baseY = isFront ? (v.lightY || (vBox.min.y + vSize.y * 0.44)) : (vBox.min.y + vSize.y * 0.46);
          const minAbsZ = isFront ? Math.abs(vBox.max.z) * 0.72 : Math.abs(vBox.min.z) * 0.72;
          dirVec.set(0, 0, dirZ);

          if (probeMeshes.length > 0) {
            for (let yi = 0; yi < yOffs.length; yi++) {
              for (let xi = 0; xi < xFracs.length; xi++) {
                origVec.set(side * bodyHalfW * xFracs[xi], baseY + yOffs[yi], startZ);
                rc.set(origVec, dirVec);
                const hits = rc.intersectObjects(probeMeshes, false);
                if (hits.length > 0 && Math.abs(hits[0].point.z) >= minAbsZ) {
                  const pt = hits[0].point;
                  return {
                    x: pt.x - side * 0.015,
                    y: pt.y,
                    z: pt.z + dirZ * 0.014
                  };
                }
              }
            }
          }
          return {
            x: side * bodyHalfW * 0.74,
            y: baseY,
            z: isFront ? (vBox.max.z - 0.14) : (vBox.min.z + 0.14)
          };
        };

        const cFL = probeCorner(1, true);
        const cRL = probeCorner(1, false);
        const cFR = probeCorner(-1, true);
        const cRR = probeCorner(-1, false);
        corners.push(
          { ...cFL, mat: sigLMat },
          { ...cRL, mat: sigLMat },
          { ...cFR, mat: sigRMat },
          { ...cRR, mat: sigRMat }
        );

        v.group.position.copy(savedPos);
        v.group.rotation.copy(savedRot);
        v.group.updateMatrixWorld(true);
      }

      corners.forEach(c => {
        const m = new THREE.Mesh(sigGeo, c.mat);
        m.position.set(c.x, c.y, c.z);
        v.bodyHolder.add(m);
      });
      v.turnSigLMat = sigLMat;
      v.turnSigRMat = sigRMat;
    }
  }

  // ============================================================================
  // 4B. CARROÇARIA DEFORMÁVEL POR PEÇAS — amolgadelas reais nos vértices do chassi,
  //     tejadilho, portas, capô, bagageira, guarda-lamas e para-choques. As marcas
  //     ficam gravadas na peça e viajam com ela quando salta do carro!
  // ============================================================================
  const DENT_MAX_WORLD = 0.36;

  function isAttachedTo(obj, root) {
    let p = obj;
    while (p) { if (p === root) return true; p = p.parent; }
    return false;
  }

  function collectDeformables(v) {
    if (v._deformList) return v._deformList;
    const list = [];
    const root = v.bodyHolder;
    if (!root) { v._deformList = list; return list; }
    const wheelSet = new Set();
    (v.wheelRigs || []).forEach(w => { if (w && w.steerGroup) wheelSet.add(w.steerGroup); });
    root.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      let p = o;
      while (p && p !== root) {
        if (wheelSet.has(p) || (p.userData && p.userData.isWheelRig)) return;
        p = p.parent;
      }
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (mat && mat.transparent) return; // vidros, feixes e halos de luz não amolgam
      if (o.geometry.attributes.position.count > 80000) return;
      list.push({ mesh: o, orig: null });
    });
    v._deformList = list;
    return list;
  }

  function applyBodyDent(v, hitX, hitY, hitZ, nx, nz, impactSpeed) {
    const T = window.THREE;
    if (!T || !v.bodyHolder) return 0;
    const list = collectDeformables(v);
    if (!list.length) return 0;

    const strength = clamp((impactSpeed - 2.2) * 0.026, 0.025, 0.24);
    const radius = clamp(0.55 + impactSpeed * 0.05, 0.6, 1.45);
    v.bodyHolder.updateMatrixWorld(true);

    const inv = new T.Matrix4();
    const hl = new T.Vector3();
    const dl = new T.Vector3();
    const dirW = new T.Vector3(nx, -0.10, nz).normalize();
    const pa = new T.Vector3(), pb = new T.Vector3(), pc = new T.Vector3();
    const e1 = new T.Vector3(), e2 = new T.Vector3(), fnv = new T.Vector3();
    let touched = 0;

    for (let li = 0; li < list.length; li++) {
      const d = list[li];
      const m = d.mesh;
      if (!isAttachedTo(m, v.bodyHolder)) continue; // peça já saltou do carro
      const sc = m.matrixWorld.getMaxScaleOnAxis() || 1;
      inv.copy(m.matrixWorld).invert();
      hl.set(hitX, hitY, hitZ).applyMatrix4(inv);
      dl.copy(dirW).transformDirection(inv);
      const rL = radius / sc, sL = strength / sc, maxL = DENT_MAX_WORLD / sc;

      let g = m.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (g.boundingSphere && g.boundingSphere.center.distanceTo(hl) > g.boundingSphere.radius + rL) continue;

      if (!d.orig) {
        // Os modelos .glb clonados partilham buffers entre carros: cada carro ganha a sua própria cópia!
        g = g.clone();
        m.geometry = g;
        d.orig = Float32Array.from(g.attributes.position.array);
      }
      const pos = g.attributes.position;
      const arr = pos.array;
      const o = d.orig;
      const rL2 = rL * rL;
      const moved = new Uint8Array(pos.count);
      let any = false;

      for (let i = 0, vi = 0; i < arr.length; i += 3, vi++) {
        const px = arr[i], py = arr[i + 1], pz = arr[i + 2];
        const ddx = px - hl.x, ddy = py - hl.y, ddz = pz - hl.z;
        const d2 = ddx * ddx + ddy * ddy + ddz * ddz;
        if (d2 >= rL2) continue;
        const f = 1 - Math.sqrt(d2) / rL;
        // Vincos de chapa amarrotada: função da posição (vértices coincidentes movem-se igual → zero rachas)
        const crumple = 0.70 + 0.30 * Math.sin(px * 17.3 / sc + pz * 5.1 / sc) * Math.cos(py * 13.7 / sc - pz * 9.2 / sc);
        const disp = sL * f * f * crumple;
        let nxp = px + dl.x * disp;
        let nyp = py + dl.y * disp;
        let nzp = pz + dl.z * disp;
        // Limite de amolgadela acumulada por vértice (a chapa não atravessa o habitáculo)
        const ox = nxp - o[i], oy = nyp - o[i + 1], oz = nzp - o[i + 2];
        const ol = Math.sqrt(ox * ox + oy * oy + oz * oz);
        if (ol > maxL) {
          const k = maxL / ol;
          nxp = o[i] + ox * k; nyp = o[i + 1] + oy * k; nzp = o[i + 2] + oz * k;
        }
        arr[i] = nxp; arr[i + 1] = nyp; arr[i + 2] = nzp;
        moved[vi] = 1;
        any = true;
      }
      if (!any) continue;
      touched++;
      pos.needsUpdate = true;

      // Normais facetadas só nos triângulos amolgados (o resto da pintura mantém o sombreado original)
      const nAttr = g.attributes.normal;
      if (nAttr) {
        const idx = g.index;
        const triCount = idx ? idx.count / 3 : pos.count / 3;
        for (let t = 0; t < triCount; t++) {
          const a = idx ? idx.getX(t * 3) : t * 3;
          const b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
          const c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
          if (!moved[a] && !moved[b] && !moved[c]) continue;
          pa.fromBufferAttribute(pos, a); pb.fromBufferAttribute(pos, b); pc.fromBufferAttribute(pos, c);
          e1.subVectors(pb, pa); e2.subVectors(pc, pa);
          fnv.crossVectors(e1, e2);
          if (fnv.lengthSq() < 1e-14) continue;
          fnv.normalize();
          nAttr.setXYZ(a, fnv.x, fnv.y, fnv.z);
          nAttr.setXYZ(b, fnv.x, fnv.y, fnv.z);
          nAttr.setXYZ(c, fnv.x, fnv.y, fnv.z);
        }
        nAttr.needsUpdate = true;
      }
      g.computeBoundingSphere();
    }
    v.dentCount = (v.dentCount || 0) + (touched > 0 ? 1 : 0);
    return touched;
  }

  // Centro real de cada peça no referencial do carro (para saber que peças levaram com o embate)
  function partLocalCenter(v, pt) {
    if (pt._lc) return pt._lc;
    const T = window.THREE;
    if (!T || !pt.holder) return { x: 0, z: 0 };
    v.bodyHolder.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(pt.holder);
    if (box.isEmpty()) {
      pt._lc = { x: pt.holder.position.x, y: pt.holder.position.y, z: pt.holder.position.z };
      return pt._lc;
    }
    const c = box.getCenter(new T.Vector3());
    v.bodyHolder.worldToLocal(c);
    pt._lc = { x: c.x, y: c.y, z: c.z };
    return pt._lc;
  }

  function getPartsSummary(v) {
    if (!v || !v.breakableParts) return "";
    const short = {
      hood: "Capô", trunk: "Mala", doorL: "Porta E", doorR: "Porta D", fenderL: "G-lamas E", fenderR: "G-lamas D",
      frontBumper: "P-choq F", rearBumper: "P-choq T", grille: "Grelha"
    };
    const out = [];
    Object.keys(short).forEach(k => {
      const pt = v.breakableParts[k];
      if (!pt) return;
      if (pt.state === "detached") out.push(`${short[k]} ✕`);
      else out.push(`${short[k]} ${Math.max(0, Math.round(pt.hp !== undefined ? pt.hp : 100))}%`);
    });
    return out.join(" · ");
  }

  function applyProgressiveDamage(v, impactSpeed, hitWorldX, hitWorldZ, nx, nz, fx, onNotify) {
    if (impactSpeed < 2.6 || v.crashCooldown > 0) return 0;
    v.crashCooldown = 0.24;
    // Chamadas antigas sem ponto de embate: assume a frente do carro
    if (typeof hitWorldX !== "number" || !isFinite(hitWorldX) || typeof hitWorldZ !== "number" || !isFinite(hitWorldZ)) {
      if (typeof hitWorldX === "object" && hitWorldX && hitWorldX.burstSparks && !fx) fx = hitWorldX;
      const fwX = Math.sin(v.yaw), fwZ = Math.cos(v.yaw);
      hitWorldX = v.pos.x + fwX * (v.halfL || 2.1);
      hitWorldZ = v.pos.z + fwZ * (v.halfL || 2.1);
      nx = -fwX; nz = -fwZ;
      if (typeof onNotify !== "function") onNotify = null;
    }
    if (typeof nx !== "number" || !isFinite(nx) || typeof nz !== "number" || !isFinite(nz)) {
      const ddx = v.pos.x - hitWorldX, ddz = v.pos.z - hitWorldZ;
      const dl = Math.hypot(ddx, ddz) || 1;
      nx = ddx / dl; nz = ddz / dl;
    }

    // Dano progressivo suave e satisfatório (vários embates degradam o carro passo a passo até 0%)
    const dmg = clamp((impactSpeed - 2.2) * (impactSpeed - 2.2) * 0.52, 4, 34);
    const prevHealth = v.health;
    v.health = Math.max(0, v.health - dmg);

    // Determinar zona local do embate (frente, trás, esquerda, direita) no referencial real do carro
    const cY = Math.cos(v.yaw), sY = Math.sin(v.yaw);
    // Projetar o contacto na superfície real da carroçaria (raio do centro na direção do obstáculo)
    const ldx = (-nx) * cY - (-nz) * sY;
    const ldz = (-nx) * sY + (-nz) * cY;
    const hwB = v.halfW || 0.95, hlB = v.halfL || 2.1;
    const tB = Math.min(Math.abs(ldx) > 1e-4 ? hwB / Math.abs(ldx) : 1e6, Math.abs(ldz) > 1e-4 ? hlB / Math.abs(ldz) : 1e6);
    const lx = ldx * tB;
    const lz = ldz * tB;
    const surfX = v.pos.x + cY * lx + sY * lz;
    const surfZ = v.pos.z - sY * lx + cY * lz;
    const surfY = v.pos.y + (v.vBox && v.vSize ? (v.vBox.min.y + v.vSize.y * 0.36) : 0.55);
    let zone = "front";
    if (Math.abs(lz) >= Math.abs(lx)) zone = lz >= 0 ? "front" : "rear";
    else zone = lx >= 0 ? "left" : "right";

    // Inclinação/puxar subtil na direção devido a eixo empenado em impactos laterais/frontais
    if (v.health < 78) {
      const sideSign = lx >= 0 ? 1 : -1;
      v.damageSteerBias = clamp(v.damageSteerBias + sideSign * (dmg * 0.0028), -0.18, 0.18);
    }

    // Efeitos de colisão imediatos (faíscas + vidro partido + shake + som)
    const intensity = clamp(impactSpeed / 18, 0.25, 1.0);
    if (fx) {
      fx.burstSparks(surfX, v.pos.y + 0.55, surfZ, nx, nz, Math.round(6 + intensity * 18));
      if (impactSpeed > 7.5) fx.burstGlass(surfX, v.pos.y + 0.72, surfZ, nx, nz, Math.round(5 + intensity * 8));
      fx.addShake(intensity * 0.85);
    }
    if (window.AudioEngine?.playCrash) window.AudioEngine.playCrash(intensity);

    // Partir faróis/farolins individualmente em embates frontais/traseiros
    if (zone === "front" && v.health < 70 && !v.headBrokenL && lx >= -0.15) {
      v.headBrokenL = true;
      if (v.headLensMeshes?.[0]) v.headLensMeshes[0].visible = false;
      if (v.headHaloSprites?.[0]) v.headHaloSprites[0].visible = false;
    }
    if (zone === "front" && v.health < 45 && !v.headBrokenR) {
      v.headBrokenR = true;
      if (v.headLensMeshes?.[1]) v.headLensMeshes[1].visible = false;
      if (v.headHaloSprites?.[1]) v.headHaloSprites[1].visible = false;
    }
    if (zone === "rear" && v.health < 62 && !v.tailBrokenL) {
      v.tailBrokenL = true;
      if (v.tailLensMeshes?.[0]) v.tailLensMeshes[0].visible = false;
    }
    if (zone === "rear" && v.health < 36 && !v.tailBrokenR) {
      v.tailBrokenR = true;
      if (v.tailLensMeshes?.[1]) v.tailLensMeshes[1].visible = false;
    }

    // 1) AMOLGAR A CHAPA REAL no ponto de impacto (chassi + todas as peças ainda presas)
    applyBodyDent(v, surfX, surfY, surfZ, nx, nz, impactSpeed);

    // 2) CADA PEÇA TEM A SUA PRÓPRIA RESISTÊNCIA: perde vida consoante a distância ao embate,
    //    empena/abre-se a meio e salta do carro quando chega a 0% (várias peças num embate forte!)
    let detachedLabel = null;
    const detachedLabels = [];
    if (v.breakableParts) {
      const maxDetach = impactSpeed > 15 ? 3 : (impactSpeed > 9 ? 2 : 1);
      const reach = clamp(1.5 + impactSpeed * 0.07, 1.6, 2.8);
      const candidates = [];
      Object.values(v.breakableParts).forEach(pt => {
        if (!pt || pt.state === "detached" || !pt.holder) return;
        if (pt.hp === undefined) pt.hp = 100;
        const c = partLocalCenter(v, pt);
        const dist = Math.hypot(c.x - lx, c.z - lz);
        let prox = clamp(1 - dist / reach, 0, 1);
        if (pt.zone === zone) prox = Math.min(1.25, prox + 0.25);
        else if (pt.zone === "any") prox = Math.max(prox, 0.12);
        if (prox <= 0) return;
        // Peças leves (óticas, espelhos, para-choques) cedem primeiro; portas/capô aguentam mais
        const fragility = 1 + clamp((pt.detachAt - 26) / 42, 0, 1.4);
        const partDmg = dmg * prox * fragility * 1.35;
        pt.hp = Math.max(0, pt.hp - partDmg);
        candidates.push(pt);
      });
      // As que estão mais destruídas saltam primeiro
      candidates.sort((a, b) => a.hp - b.hp);

      let detachedNow = 0;
      for (let i = 0; i < candidates.length; i++) {
        const pt = candidates[i];
        if (pt.hp <= 0 && detachedNow < maxDetach && impactSpeed > 3.2) {
          pt.holder.visible = true;
          if (fx) fx.spawnDetachedPart(pt, v.vx, v.vz, nx, nz, impactSpeed);
          else pt.state = "detached";
          if (window.AudioEngine?.playPartBreak) window.AudioEngine.playPartBreak();
          // Se era um farol ou farolim real do carro, desliga também a lente/halo luminoso desse lado!
          if (pt.isHeadlight && pt.lightSide !== undefined) {
            if (pt.lightSide === 0) v.headBrokenL = true; else v.headBrokenR = true;
            if (v.headLensMeshes?.[pt.lightSide]) v.headLensMeshes[pt.lightSide].visible = false;
            if (v.headHaloSprites?.[pt.lightSide]) v.headHaloSprites[pt.lightSide].visible = false;
          }
          if (pt.isTaillight && pt.lightSide !== undefined) {
            if (pt.lightSide === 0) v.tailBrokenL = true; else v.tailBrokenR = true;
            if (v.tailLensMeshes?.[pt.lightSide]) v.tailLensMeshes[pt.lightSide].visible = false;
          }
          detachedLabels.push(pt.label);
          detachedNow++;
        } else if (pt.state === "intact" && pt.hp <= 55) {
          // Peça empenada e meio solta: capô levanta, porta abre, mala salta do trinco, guarda-lamas descola
          pt.state = "loose";
          pt.holder.visible = true;
          const bend = clamp((55 - pt.hp) / 55, 0.35, 1);
          if (pt.isHood) {
            pt.holder.rotation.x = -0.19 * bend - 0.05;
          } else if (pt.isTrunk) {
            pt.holder.rotation.x = 0.24 * bend + 0.04;
          } else if (pt.isDoor) {
            pt.holder.rotation.y = pt.side * (0.18 + 0.16 * bend);
          } else if (pt.isFender) {
            pt.holder.rotation.y = pt.side * 0.10 * bend;
            pt.holder.rotation.z = -pt.side * 0.06 * bend;
            pt.holder.position.x += pt.side * 0.04;
          } else {
            pt.holder.rotation.z = (Math.random() < 0.5 ? -1 : 1) * 0.12;
            pt.holder.position.y -= 0.04;
          }
        }
      }
      if (detachedLabels.length) detachedLabel = detachedLabels.join(" + ");
    }

    // Amolgadela visual subtil / escurecimento progressivo em direção a sucata
    if (v.health <= 35 && v.bodyHolder) {
      v.damageBodyRoll = clamp((35 - v.health) / 35 * 0.055, 0, 0.065) * (v.damageSteerBias >= 0 ? 1 : -1);
    }

    if (onNotify) {
      if (v.health <= 0 && prevHealth > 0) {
        onNotify("💥 Motor avariado (0%)! Sai do carro [F] e procura outro.", "warn");
      } else if (detachedLabel) {
        onNotify(`🔧 ${detachedLabel} caiu! Estado do carro: ${Math.round(v.health)}%`, "warn");
      } else if (prevHealth >= 40 && v.health < 40) {
        onNotify(`⚠️ Motor danificado (${Math.round(v.health)}%) — perda de potência e fumo!`, "warn");
      }
    }
    return dmg;
  }

  // ============================================================================
  // 5. FÍSICA DE CONDUÇÃO URBANA (DIREÇÃO ÁGIL, ZERO ROLL LATERAL, DRIFT SÓ COM
  //    TRAVÃO DE MÃO OU ARRANQUE RÁPIDO, SUSPENSÃO DE ACELERAÇÃO/TRAVAGEM)
  // ============================================================================
  function lockOf(v, speedAbs) {
    const spd = speedAbs !== undefined ? speedAbs : Math.hypot(v.vx, v.vz);
    // Ângulo visual das rodas dianteiras (~48° a baixa velocidade -> ~24° em velocidade)
    return clamp(0.84 - spd * 0.015, 0.38, 0.84);
  }

  function stepDrivenCar(v, input, dt, fx, getGroundYFn, elapsed) {
    const safeDt = Math.min(dt, 0.04);
    if (v.crashCooldown > 0) v.crashCooldown -= safeDt;

    const fwdX = Math.sin(v.yaw), fwdZ = Math.cos(v.yaw);
    const leftX = Math.cos(v.yaw), leftZ = -Math.sin(v.yaw); // +X local = esquerda do carro
    const vLong = v.vx * fwdX + v.vz * fwdZ;
    const vLat = v.vx * leftX + v.vz * leftZ;
    const speed2D = Math.hypot(v.vx, v.vz);

    // Degradação progressiva do motor consoante a saúde do carro (100% -> 0%)
    const hpRatio = v.health / 100;
    const dead = v.health <= 0.5;
    const powerMul = dead ? 0 : (0.30 + 0.70 * Math.pow(hpRatio, 0.72));
    const effVmax = v.vmax * (dead ? 0 : (0.36 + 0.64 * Math.pow(hpRatio, 0.62)));

    // Falhas de ignição (sputter) quando o carro está muito danificado (<55%)
    v.sputterActive = false;
    if (!dead && v.health < 55 && input.throttle > 0.1) {
      v.sputterTimer -= safeDt;
      if (v.sputterTimer <= 0) {
        const severity = (55 - v.health) / 55;
        v.sputterTimer = 0.25 + (1 - severity) * 0.95 + Math.random() * 0.45;
        v.sputterHold = 0.08 + severity * 0.16;
      }
      if (v.sputterHold > 0) {
        v.sputterHold -= safeDt;
        v.sputterActive = true;
      }
    }

    const thr = (dead || v.sputterActive) ? 0 : clamp(input.throttle, 0, 1);
    const brk = clamp(input.brake, 0, 1);
    const hb = !!input.handbrake;
    const steerRaw = clamp(input.steer, -1, 1); // +1 esquerda, -1 direita
    v.throttle = thr;

    // Direção imediata e fácil de virar (sem sensação presa nem peso excessivo)
    const steerRate = Math.abs(steerRaw) < 0.05 ? 18 : 22;
    v.steerSmoothed += (steerRaw - v.steerSmoothed) * Math.min(1, steerRate * safeDt);
    const effSteer = clamp(v.steerSmoothed + (speed2D > 1.5 ? v.damageSteerBias : 0), -1, 1);
    const delta = effSteer * lockOf(v, Math.abs(vLong));

    // Força do motor e travagem (caixa automática de 5 mudanças com corte de embraiagem & golpe de engate!)
    const reversing = (brk > 0.05 && thr < 0.05 && vLong < 0.6 && !hb && !dead);
    const brakingNow = (brk > 0.05 && vLong >= 0.6) || (thr > 0.05 && vLong <= -0.6);

    if (v.shiftTimer > 0) {
      const prevShift = v.shiftTimer;
      v.shiftTimer = Math.max(0, v.shiftTimer - safeDt);
      // Instante exato em que a embraiagem larga e a nova mudança engata -> golpe seco de tração + traseira agacha!
      if (prevShift > 0.06 && v.shiftTimer <= 0.06 && thr > 0.15 && !v.airborne && !dead) {
        v.shiftKickTimer = 0.24;
        v.pitchVel = (v.pitchVel || 0) - 0.26;
        v.heaveVel = (v.heaveVel || 0) - 0.045;
      }
    }
    if (v.shiftKickTimer > 0) v.shiftKickTimer = Math.max(0, v.shiftKickTimer - safeDt);
    if (v.downshiftBlipTimer > 0) v.downshiftBlipTimer = Math.max(0, v.downshiftBlipTimer - safeDt);
    const clutchCut = v.shiftTimer > 0.06 && !reversing;
    v.shifting = clutchCut;

    // Burnout intencional apenas com Travão de Mão [Espaço] + Acelerador [W] parado/devagar (NUNCA queima pneu em arranque normal a 1-3 km/h!)
    const burnout = !v.airborne && hb && thr > 0.72 && Math.abs(vLong) < 4.5 && !dead;
    const hardLaunch = burnout;
    v.launchSpinTimer = burnout ? 0.25 : 0;

    const wasAirborne = !!v.airborne;
    let aLong = 0;
    if (!wasAirborne) {
      if (reversing) {
        const revScale = clamp(1 - (vLong * vLong) / 90, 0, 1);
        aLong = -0.50 * v.accel * brk * revScale * powerMul;
      } else if (thr > 0.05 && vLong > -0.6) {
        if (clutchCut) {
          // Corte breve de tração durante a troca de mudança (0.18s) -> sensação autêntica de embraiagem!
          aLong = -0.65;
        } else {
          const topScale = clamp(1 - (vLong * vLong) / Math.max(25, effVmax * effVmax), 0, 1);
          const gearTorque = [1.34, 1.18, 1.04, 0.92, 0.82][v.gear] || 1.0;
          const kickBoost = v.shiftKickTimer > 0 ? (1.0 + 0.22 * (v.shiftKickTimer / 0.24)) : 1.0;
          aLong = v.accel * thr * topScale * gearTorque * kickBoost * powerMul;
        }
      } else if (brakingNow) {
        aLong = -(vLong >= 0 ? 1 : -1) * Math.max(brk, thr) * 19.5;
      }

      // Travão de mão abranda longitudinalmente e liberta a traseira para drift controlado!
      if (hb) {
        const hbDecel = Math.min(Math.abs(vLong) / Math.max(safeDt, 0.01), 7.6);
        aLong -= Math.sign(vLong) * hbDecel;
      }
    }

    // Resistência aerodinâmica + rolamento + travão motor
    const drag = 0.00038 * speed2D * speed2D + (wasAirborne ? 0.08 : (thr < 0.05 && !reversing ? 0.85 : 0.25));
    let stepVLong = vLong + aLong * safeDt;
    const dragStep = Math.min(Math.abs(stepVLong), drag * safeDt);
    stepVLong -= Math.sign(stepVLong) * dragStep;
    if (!wasAirborne && Math.abs(stepVLong) < 0.06 && thr < 0.05 && !reversing) stepVLong = 0;

    // Viragem ágil e direta em todas as velocidades (sem derrapar em curvas normais!)
    const absLong = Math.abs(stepVLong);
    if (!wasAirborne) {
      let targetYawRate = 0;
      if (absLong > 0.08) {
        const dirSign = stepVLong >= 0 ? 1 : -1;
        // Rampa suave a baixa velocidade (estacionamento) + viragem ampla e rápida em cidade
        const lowScale = clamp(absLong / 3.4, 0, 1);
        const cityRate = clamp(2.45 - Math.max(0, absLong - 10) * 0.042, 1.55, 2.45);
        const hbBoost = (hb && absLong > 2.2) ? 1.28 : 1.0;
        targetYawRate = effSteer * cityRate * lowScale * dirSign * hbBoost;
      }
      const yawResp = (hb && absLong > 2.2) ? 8.0 : 16.0;
      v.angVelY += (targetYawRate - v.angVelY) * Math.min(1, safeDt * yawResp);
      if (absLong <= 0.08) v.angVelY = 0;
    } else {
      v.angVelY *= Math.exp(-1.2 * safeDt);
    }
    v.angVelY = clamp(v.angVelY, -3.5, 3.5);

    // Integrar orientação do carro
    v.yaw += v.angVelY * safeDt;
    const nFwdX = Math.sin(v.yaw), nFwdZ = Math.cos(v.yaw);
    const nLeftX = Math.cos(v.yaw), nLeftZ = -Math.sin(v.yaw);

    // Aderência total em curvas normais (ZERO derrapagem sem travão de mão!);
    // só liberta velocidade lateral (drift) quando o travão de mão [Espaço] está ativo acima de 10 km/h!
    const hbDrift = !wasAirborne && hb && speed2D > 2.8;
    const hardBrakeSkid = !wasAirborne && brakingNow && speed2D > 10.5;
    let newVLong = stepVLong;
    let newVLat = 0;
    if (hbDrift || wasAirborne) {
      // Preserva inércia no mundo ao puxar o travão de mão ou durante um salto no ar!
      const worldVx = fwdX * stepVLong + leftX * vLat;
      const worldVz = fwdZ * stepVLong + leftZ * vLat;
      newVLong = worldVx * nFwdX + worldVz * nFwdZ;
      newVLat = (worldVx * nLeftX + worldVz * nLeftZ) * Math.exp(-(wasAirborne ? 0.35 : 1.75) * safeDt);
    } else {
      // Curva normal limpa e firme no asfalto — absorve rapidamente qualquer resto de drift anterior
      newVLat = vLat * Math.exp(-24.0 * safeDt);
      if (Math.abs(newVLat) < 0.05) newVLat = 0;
    }

    if (!wasAirborne && Math.abs(newVLong) < 0.06 && thr < 0.05 && !reversing) {
      newVLong = 0;
      newVLat = 0;
    }

    v.vx = nFwdX * newVLong + nLeftX * newVLat;
    v.vz = nFwdZ * newVLong + nLeftZ * newVLat;
    v.speed = newVLong;

    v.pos.x += v.vx * safeDt;
    v.pos.z += v.vz * safeDt;

    // Caixa automática de 5 velocidades & conta-rotações (RPM realista que sobe e cai a cada mudança!)
    const gv = effVmax * GEAR_FRAC[v.gear];
    if (v.shiftTimer <= 0 && !dead && !reversing) {
      const vPos = Math.max(0, newVLong);
      if (v.gear < 4 && vPos > gv * 0.91 && thr > 0.12) {
        v.gear++;
        v.shiftTimer = 0.24;
        // Reação imediata da carroçaria ao carregar na embraiagem: nariz mergulha ligeiramente para a frente!
        if (!wasAirborne) {
          v.pitchVel = (v.pitchVel || 0) + 0.30;
          v.heaveVel = (v.heaveVel || 0) + 0.035;
        }
        if (window.AudioEngine?.playGearShift && !v.ai) {
          window.AudioEngine.playGearShift(1, v.gear + 1, thr);
        }
      } else if (v.gear > 0 && vPos < effVmax * GEAR_FRAC[v.gear - 1] * 0.76) {
        v.gear--;
        v.downshiftBlipTimer = 0.18;
        if (!wasAirborne) {
          v.pitchVel = (v.pitchVel || 0) + 0.14;
        }
        if (window.AudioEngine?.playGearShift && !v.ai && vPos > 1.8) {
          window.AudioEngine.playGearShift(-1, v.gear + 1, thr);
        }
      }
    }
    const prevBandV = v.gear === 0 ? 0 : effVmax * GEAR_FRAC[v.gear - 1] * 0.56;
    const curGv = Math.max(prevBandV + 2.5, effVmax * GEAR_FRAC[v.gear]);
    const bandU = reversing
      ? clamp(Math.abs(newVLong) / 8.5, 0, 1.0)
      : clamp((Math.max(0, newVLong) - prevBandV) / Math.max(2.2, curGv - prevBandV), 0, 1.04);
    const baseGearRpm = v.gear === 0
      ? (0.14 + 0.86 * Math.max(bandU, thr * 0.32))
      : (0.34 + 0.66 * bandU);
    let targetRpm = dead ? 0.0 : clamp(baseGearRpm, 0.14, 1.0);
    if (hardLaunch && !wasAirborne) targetRpm = Math.max(targetRpm, 0.90);
    if (v.downshiftBlipTimer > 0) targetRpm = Math.min(0.96, targetRpm + 0.24 * (v.downshiftBlipTimer / 0.18));
    if (v.shiftTimer > 0.06) {
      // Queda nítida de rotações durante a troca de mudança (ouve-se o motor a descer de tom!)
      targetRpm = Math.max(0.28, targetRpm * 0.64);
    }
    const rpmRate = (v.shiftTimer > 0.06) ? 18 : (targetRpm > v.rpm ? 10 : 12);
    v.rpm += (targetRpm - v.rpm) * Math.min(1, rpmRate * safeDt);

    // Leitura do relevo real nas 4 rodas (rampas, altos e baixos, lombas alternadas e saltos com gravidade!)
    const cY4 = Math.cos(v.yaw), sY4 = Math.sin(v.yaw);
    const gAt = (ox, oz) => getGroundYFn
      ? getGroundYFn(v.pos.x + cY4 * ox + sY4 * oz, v.pos.z - sY4 * ox + cY4 * oz)
      : 0.06;
    const off0 = v.wheelOffsets[0], off1 = v.wheelOffsets[1], off2 = v.wheelOffsets[2], off3 = v.wheelOffsets[3];
    const yFL = gAt(off0.x, off0.z);
    const yFR = gAt(off1.x, off1.z);
    const yRL = gAt(off2.x, off2.z);
    const yRR = gAt(off3.x, off3.z);
    const yCenter = getGroundYFn ? getGroundYFn(v.pos.x, v.pos.z) : 0.06;
    const wheelYs = [yFL, yFR, yRL, yRR];
    const groundY = Math.max(yCenter, (yFL + yFR + yRL + yRR) * 0.25);

    const prevGy = v.lastGroundY !== undefined ? v.lastGroundY : groundY;
    const slopeVy = clamp((groundY - prevGy) / Math.max(safeDt, 0.008), -14, 18);
    const curbBump = clamp((groundY - prevGy) * 4.5, -0.6, 0.6);
    v.lastGroundY = groundY;

    const wbLen = Math.max(1.8, Math.abs(off0.z - off2.z));
    const trkW = Math.max(1.2, Math.abs(off0.x - off1.x));
    const yFront = (yFL + yFR) * 0.5;
    const yRear = (yRL + yRR) * 0.5;
    const yLeft = (yFL + yRL) * 0.5;
    const yRight = (yFR + yRR) * 0.5;

    // Preserva impulso ascendente recente de subida de rampa durante ~0.18s (para não perder velocidade vertical na crista!)
    if (!v.airborne) {
      if (slopeVy > 0.45) {
        v.peakClimbVy = Math.max(v.peakClimbVy || 0, slopeVy);
        v.peakClimbTimer = 0.18;
      } else if ((v.peakClimbTimer || 0) > 0) {
        v.peakClimbTimer = Math.max(0, v.peakClimbTimer - safeDt);
        if (v.peakClimbTimer <= 0) v.peakClimbVy = 0;
      }
    }

    // Altura real da extremidade/canto mais baixo da carroçaria inclinada (evita capô afundar no chão em aterragens de nariz!)
    const frontPitchDrop = Math.sin(v.groundPitch || 0) * ((v.halfL || 2.1) * 0.68);
    const rearPitchDrop  = -frontPitchDrop;
    const sideRollDrop   = Math.abs(Math.sin(v.groundRoll || 0)) * ((v.halfW || 0.95) * 0.74);
    const activeDrop     = Math.max(0, Math.max(frontPitchDrop, rearPitchDrop) + sideRollDrop * 0.55);
    const cornerDrop     = (v.airborne || Math.abs(v.groundPitch || 0) > 0.12 || Math.abs(v.groundRoll || 0) > 0.12) ? activeDrop : 0;

    // Gravidade real (20.4 m/s²) + rotação natural por peso do motor dianteiro, arco parabólico e impacto de 4 rodas!
    const prevAir = !!v.airborne;
    const prevPitch = v.groundPitch || 0;
    v.vy = (v.vy || 0) - 20.4 * safeDt;
    v.pos.y += v.vy * safeDt;

    const contactClearance = (v.pos.y - cornerDrop) - groundY;
    if (contactClearance <= 0.035) {
      const impactVy = v.vy - slopeVy;
      if (prevAir && impactVy < -1.8) {
        const landPitch = v.groundPitch || 0;
        const landRoll = v.groundRoll || 0;
        // Compressão forte da suspensão + batida real da frente ou traseira que tocou primeiro!
        const impactMag = clamp(-impactVy, 0, 18);
        v.heaveVel = (v.heaveVel || 0) + clamp(impactVy * 0.145, -0.92, 0);
        // Se aterrou de nariz (landPitch > 0), o impacto no eixo dianteiro dá golpe para cima no nariz e assenta a traseira!
        const noseImpactKick = landPitch > 0.08 ? -clamp(landPitch * impactMag * 0.095, 0, 0.55) : clamp(-impactVy * 0.055, 0, 0.42);
        v.pitchVel = (v.pitchVel || 0) + noseImpactKick;

        if (Math.abs(landRoll) > 0.14 || Math.abs(landPitch) > 0.20) {
          v.angVelY = clamp((v.angVelY || 0) + landRoll * clamp(impactMag * 0.30, 0, 2.4), -3.5, 3.5);
          if (impactMag > 4.4 && (Math.abs(landRoll) > 0.28 || Math.abs(landPitch) > 0.30)) {
            const spkFwd = landPitch > 0.20 ? (v.halfL || 2.0) * 0.85 : -(v.halfL || 2.0) * 0.85;
            if (fx) fx.burstSparks(v.pos.x + sY4 * spkFwd, groundY + 0.18, v.pos.z + cY4 * spkFwd, -v.vx * 0.2, -v.vz * 0.2, 14);
            if (window.AudioEngine?.playCrash) window.AudioEngine.playCrash(clamp(impactMag / 15, 0.22, 0.88));
          }
        }
        // Ressalto realista em quedas médias/altas: se bateu de nariz, o eixo dianteiro projeta o nariz para cima enquanto a traseira baixa!
        if (impactVy < -5.4) {
          v.vy = Math.min(3.4, -impactVy * 0.25);
          v.pos.y = groundY + cornerDrop * 0.85 + 0.05;
          v.airborne = true;
          v.airPitchVel = clamp((v.airPitchVel || 0) * -0.32 - landPitch * 3.4, -2.6, 2.2);
          v.airRollVel  = clamp((v.airRollVel || 0) * -0.35 - landRoll * 2.8, -2.2, 2.2);
        } else {
          // Aterragem contínua pivotando sobre o eixo que tocou primeiro (ZERO salto brusco nem para-choques enterrado!)
          v.pos.y = groundY + cornerDrop * 0.72;
          v.vy = Math.max(0, slopeVy * 0.94);
          v.airborne = false;
          v.airTime = 0;
          v.airPitchVel = 0;
          v.airRollVel = 0;
        }
      } else {
        // Enquanto o chassis assenta suavemente de uma aterragem inclinada, acompanha a altura do eixo apoiado!
        const settleLift = Math.max(0, Math.abs(v.groundPitch - clamp(-Math.atan2(yFront - yRear, wbLen), -0.52, 0.52)) - 0.04) * ((v.halfL || 2.1) * 0.62);
        v.pos.y = groundY + settleLift;
        // Conserva impulso ascendente ao sair de rampa ou crista!
        const launchCarry = Math.max(slopeVy * 0.96, (v.peakClimbVy || 0) * (slopeVy < 0.2 ? 0.88 : 0.0));
        v.vy = Math.max(0, launchCarry);
        v.airborne = false;
        v.airTime = 0;
        v.airPitchVel = 0;
        v.airRollVel = 0;
      }
    } else {
      v.airborne = contactClearance > 0.12;
      // Instante exato da descolagem: aplica impulso vertical da rampa + rotação livre realista (nariz/inclinação natural!)
      if (!prevAir && v.airborne) {
        if ((v.peakClimbVy || 0) > v.vy) {
          v.vy = Math.max(v.vy, v.peakClimbVy * 0.92);
        }
        v.peakClimbVy = 0;
        v.peakClimbTimer = 0;
        v.airTime = 0;

        const frontDropSlope = Math.atan2(yRear - yFront, wbLen); // > 0 quando as rodas da frente já caíram do degrau/borda antes das de trás!
        const sideDiff = (yLeft - yRight) / trkW;
        const recentPitchRate = clamp((prevPitch - (v.prevGroundPitch || prevPitch)) / Math.max(safeDt, 0.012), -2.4, 2.4);

        // Peso do motor dianteiro + queda antecipada das rodas da frente na borda -> nariz mergulha mais se sair devagar ou de degrau!
        const speedNorm = clamp(speed2D / 22, 0, 1);
        const lipGravityTorque = frontDropSlope > 0.03 ? (frontDropSlope * (2.8 - speedNorm * 1.1)) : 0;
        const rampLiftKick = v.vy > 1.8 ? clamp(-v.vy * 0.16, -1.15, 0) : 0;
        v.airPitchVel = clamp(recentPitchRate * 0.45 + lipGravityTorque + rampLiftKick + (brk - thr) * 0.35, -2.2, 2.8);

        // Roll natural quando sai de rampa desnivelada, costela de vaca ou a virar na crista!
        const rollRate = clamp(sideDiff * 3.6 + (v.angVelY || 0) * 0.48 + (steerRaw || 0) * clamp(speed2D * 0.034, 0, 0.78), -2.5, 2.5);
        v.airRollVel = rollRate;
        v.angVelY = clamp((v.angVelY || 0) + sideDiff * 0.90, -3.2, 3.2);
      }
    }

    // Física angular no ar: gravidade puxa naturalmente o nariz pesado (motor à frente) ao longo do arco parabólico!
    if (v.airborne) {
      v.airTime = (v.airTime || 0) + safeDt;
      const frontWeightBias = v.kind === "pickup" ? 1.24
        : (v.kind === "suv" || v.kind === "wagon" ? 1.14
        : (v.kind === "hatch" || v.kind === "compact" ? 0.96 : 1.06));

      // Ângulo natural da trajetória parabólica sob gravidade (sobe nariz em cima -> curva no topo -> mergulha nariz ao cair!)
      const flightPitch = clamp(Math.atan2(-v.vy, Math.max(7.2, speed2D)), -0.56, 0.82);
      const trajPull = (flightPitch - (v.groundPitch || 0)) * 2.55;
      // Binário gravitacional contínuo do peso do motor dianteiro (puxa o nariz para baixo de forma orgânica!)
      const gravityNoseTorque = 1.65 * frontWeightBias;
      // Controlo aéreo subtil de inércia das rodas/motor (nunca anula a gravidade!)
      const airControlPitch = (brk - thr) * 0.42;
      const airControlRoll  = -(steerRaw || 0) * 0.24;

      v.airPitchVel = ((v.airPitchVel || 0) + (trajPull + gravityNoseTorque + airControlPitch) * safeDt) * Math.exp(-1.05 * safeDt);
      // Gravidade acentua ligeiramente o lado já tombado no ar (sem endireitar artificialmente!)
      const gravityRollTorque = Math.sin(v.groundRoll || 0) * 0.65 + airControlRoll;
      v.airRollVel = ((v.airRollVel || 0) + gravityRollTorque * safeDt) * Math.exp(-0.42 * safeDt);

      v.groundPitch = clamp((v.groundPitch || 0) + v.airPitchVel * safeDt, -0.92, 0.98);
      v.groundRoll  = clamp((v.groundRoll || 0)  + v.airRollVel * safeDt,  -0.96, 0.96);
    } else {
      const rawSlopePitch = clamp(-Math.atan2(yFront - yRear, wbLen), -0.52, 0.52);
      const rawTerrainRoll = clamp(Math.atan2(yLeft - yRight, trkW), -0.36, 0.36);
      const settleRate = prevAir ? 9.5 : 18;
      v.groundPitch = (v.groundPitch || 0) + (rawSlopePitch - (v.groundPitch || 0)) * Math.min(1, safeDt * settleRate);
      v.groundRoll = (v.groundRoll || 0) + (rawTerrainRoll - (v.groundRoll || 0)) * Math.min(1, safeDt * settleRate);
      if (Math.abs(v.groundPitch) < 0.0006) v.groundPitch = 0;
      if (Math.abs(v.groundRoll) < 0.0006) v.groundRoll = 0;
    }
    v.prevGroundPitch = prevPitch;

    // Derrapagem (marcas de pneu, fumo e chiar) EXCLUSIVAMENTE no chão com drift [Espaço], burnout [W+Espaço] ou travagem forte a alta velocidade!
    const groundedSkid = !v.airborne && (hbDrift || burnout || hardBrakeSkid);
    const rearSlipVal = !v.airborne ? ((hbDrift ? 1.85 : 0) + (burnout ? 1.75 : 0) + (hardBrakeSkid ? 1.35 : 0)) : 0;
    v.wheelSlip[0] = hardBrakeSkid ? 1.15 : 0;
    v.wheelSlip[1] = hardBrakeSkid ? 1.15 : 0;
    v.wheelSlip[2] = rearSlipVal;
    v.wheelSlip[3] = rearSlipVal;
    const rawSkid = groundedSkid ? clamp((rearSlipVal - 0.85) / 0.85, 0.45, 1.0) : 0;
    v.skid += (rawSkid - v.skid) * Math.min(1, (rawSkid > 0 ? 16 : 22) * safeDt);

    // Suspensão mola-amortecedor 2.ª ordem (aceleração/travagem + aterragem de saltos; zero roll ao virar no plano!)
    const realALong = (v.airborne || (Math.abs(newVLong) < 0.05 && Math.abs(vLong) < 0.05))
      ? 0
      : clamp((newVLong - vLong) / Math.max(safeDt, 0.008), -20, 16);
    const shiftDip = (!v.airborne && v.shiftTimer > 0.06 && newVLong > 2.0) ? 0.036 : 0;
    const shiftSquat = (!v.airborne && v.shiftKickTimer > 0 && newVLong > 2.0) ? (-0.022 * (v.shiftKickTimer / 0.24)) : 0;

    const targetPitch = clamp((-realALong * 0.0058) + shiftDip + shiftSquat + curbBump * 0.06, -0.095, 0.095);
    const targetHeave = clamp(-Math.abs(realALong) * 0.0012, -0.04, 0.04);

    const subDt = safeDt * 0.5;
    for (let s = 0; s < 2; s++) {
      v.pitchVel = (v.pitchVel || 0) + ((targetPitch - v.pitch) * 92 - (v.pitchVel || 0) * 13.5) * subDt;
      v.pitch = clamp(v.pitch + v.pitchVel * subDt, -0.11, 0.11);
      v.heaveVel = (v.heaveVel || 0) + ((targetHeave - (v.heave || 0)) * 96 - (v.heaveVel || 0) * 12.5) * subDt;
      v.heave = clamp((v.heave || 0) + v.heaveVel * subDt, -0.16, 0.10);
    }
    v.roll = v.groundRoll;
    v.bodyHolder.rotation.z = v.groundRoll;
    v.bodyHolder.rotation.x = v.groundPitch + v.pitch;
    v.bodyHolder.position.y = v.heave;

    // Animação real das 4 rodas (viragem nas dianteiras, curso independente de suspensão + LOD <10 km/h 3D fiel / >=10 km/h disco motion-blur!)
    const axleArm = v.halfL ? v.halfL * 0.62 : 1.25;
    for (let w = 0; w < 4; w++) {
      const isFront = w < 2;
      const locked = !v.airborne && hb && !isFront;
      const wheelLinearMs = locked ? 0 : (hardLaunch && !v.airborne && !isFront ? (newVLong + 12) : newVLong);

      const compTarget = v.airborne
        ? -0.145
        : clamp(
            (wheelYs[w] - groundY) * 0.45
            + (isFront ? v.pitch : -v.pitch) * axleArm
            - (v.heave || 0) * 0.85,
            -0.145, 0.16
          );
      v.wheelComp[w] += (compTarget - v.wheelComp[w]) * Math.min(1, safeDt * 22);

      if (v.wheelRigs && v.wheelRigs[w]) {
        const rig = v.wheelRigs[w];
        rig.steerGroup.rotation.y = isFront ? delta : 0;
        rig.steerGroup.position.y = rig.baseY + v.wheelComp[w];
        updateWheelSpinVisual(v, w, wheelLinearMs, locked, safeDt);
      }
    }

    // Marcas de pneu no chão + fumo APENAS em drift [Espaço], burnout [W+Espaço] ou travagem brusca (>38 km/h)!
    if (fx) {
      for (let w = 0; w < 4; w++) {
        const off = v.wheelOffsets[w];
        const wx = v.pos.x + cY4 * off.x + sY4 * off.z;
        const wz = v.pos.z - sY4 * off.x + cY4 * off.z;
        const wy = wheelYs[w];
        const isRear = w >= 2;
        const skidding = !v.airborne && ((isRear && (hbDrift || burnout)) || hardBrakeSkid);
        fx.addSkid(`${v.id}_w${w}`, wx, wy, wz, 0.27, skidding);
        if (skidding && Math.random() < (hardBrakeSkid && !hbDrift ? 0.35 : 0.72)) {
          fx.burstTireSmoke(wx, wy, wz, -v.vx, -v.vz, hardBrakeSkid && !hbDrift ? 1 : 2);
        }
      }
    }

    // Capô solto abana com o vento da velocidade!
    if (v.breakableParts?.hood && v.breakableParts.hood.state === "loose") {
      v.breakableParts.hood.holder.rotation.x = -0.15 - Math.min(0.24, speed2D * 0.009) - Math.abs(Math.sin(elapsed * 18)) * 0.06;
    }
    if (v.breakableParts?.doorL && v.breakableParts.doorL.state === "loose") {
      v.breakableParts.doorL.holder.rotation.y = 0.22 + Math.sin(elapsed * 5 + v.angVelY) * 0.14;
    }
    if (v.breakableParts?.doorR && v.breakableParts.doorR.state === "loose") {
      v.breakableParts.doorR.holder.rotation.y = -0.22 + Math.sin(elapsed * 5 - v.angVelY) * 0.14;
    }

    return { vLong: newVLong, vLat: newVLat, speed2D, brakingNow, reversing, delta };
  }

  // Atualiza fumo/fogo do capô, piscas e pirilampo da polícia em TODOS os carros
  function updateCarVisualEffects(v, dt, elapsed, fx) {
    if (v.policeStrobe && v.breakableParts?.roofSign?.state !== "detached" && v.health > 15) {
      const rate = v.sirenOn ? 10.0 : 3.0;
      const ph = (elapsed * rate) % 1.0;
      const rOn = (ph < 0.16 || (ph > 0.24 && ph < 0.40));
      const bOn = ((ph > 0.50 && ph < 0.66) || (ph > 0.74 && ph < 0.90));
      v.policeStrobe.redMat.color.setHex(rOn ? 0xff2233 : 0x440b10);
      v.policeStrobe.blueMat.color.setHex(bOn ? 0x2299ff : 0x0b2544);
    }
    if (v.turnSigLMat && v.turnSigRMat) {
      const blinkOn = ((elapsed * 2.6) % 1.0) < 0.52;
      const lActive = blinkOn && (v.blinker === "left" || v.blinker === "hazard");
      const rActive = blinkOn && (v.blinker === "right" || v.blinker === "hazard");
      v.turnSigLMat.color.setHex(lActive ? 0xffaa18 : 0x3a2304);
      v.turnSigLMat.emissiveIntensity = lActive ? 2.4 : 0;
      v.turnSigRMat.color.setHex(rActive ? 0xffaa18 : 0x3a2304);
      v.turnSigRMat.emissiveIntensity = rActive ? 2.4 : 0;
    }

    // Fumo progressivo do motor consoante o dano (<75% vapor claro -> <45% fumo cinza/preto -> <20% fumo preto + chamas!)
    if (fx && v.health < 75) {
      v.smokeTimer = (v.smokeTimer || 0) - dt;
      const interval = v.health < 20 ? 0.065 : (v.health < 45 ? 0.10 : 0.17);
      if (v.smokeTimer <= 0) {
        v.smokeTimer = interval;
        const fwdX = Math.sin(v.yaw), fwdZ = Math.cos(v.yaw);
        const hx = v.pos.x + fwdX * (v.halfL * 0.65);
        const hy = v.pos.y + (v.vSize ? v.vSize.y * 0.62 : 0.85);
        const hz = v.pos.z + fwdZ * (v.halfL * 0.65);
        const darkLevel = clamp((75 - v.health) / 75, 0.08, 1.0);
        fx.burstHoodSmoke(hx, hy, hz, darkLevel);
        if (v.health < 20 && v.health > 0 && Math.random() < 0.6) {
          fx.burstHoodFire(hx, hy, hz);
        }
      }
    }

    // Rodas com LOD automático (<10 km/h 3D fiel / >=10 km/h disco leve) nos carros AI simples e carros parados
    if (v.wheelRigs) {
      if (v.ai && !v.aiAgent) {
        const aiSpd = v.speed || 0;
        for (let w = 0; w < 4; w++) {
          updateWheelSpinVisual(v, w, aiSpd, false, dt);
        }
      } else if (!v.ai && Math.hypot(v.vx || 0, v.vz || 0) < 0.35) {
        // Garante regresso imediato à roda 3D nítida se o jogador sair ou imobilizar o carro
        for (let w = 0; w < 4; w++) {
          if (v.wheelRigs[w]?.usingBlur) updateWheelSpinVisual(v, w, 0, false, dt);
        }
      }
    }
  }

  // ============================================================================
  // 6. COLISÕES OBB/SAT (CARRO-MUNDO & CARRO-CARRO)
  // ============================================================================
  function satOBB(ax, az, afx, afz, alx, alz, ahl, ahw, bx, bz, bfx, bfz, blx, blz, bhl, bhw) {
    const axes = [
      [afx, afz], [alx, alz], [bfx, bfz], [blx, blz]
    ];
    const dx = ax - bx, dz = az - bz;
    let best = 1e9, nx = 1, nz = 0;
    for (let i = 0; i < 4; i++) {
      const ex = axes[i][0], ez = axes[i][1];
      const ra = ahl * Math.abs(afx * ex + afz * ez) + ahw * Math.abs(alx * ex + alz * ez);
      const rb = bhl * Math.abs(bfx * ex + bfz * ez) + bhw * Math.abs(blx * ex + blz * ez);
      const dist = dx * ex + dz * ez;
      const ov = ra + rb - Math.abs(dist);
      if (ov <= 0) return null;
      if (ov < best) {
        best = ov;
        const sgn = dist < 0 ? -1 : 1;
        nx = ex * sgn; nz = ez * sgn;
      }
    }
    return { nx, nz, depth: best };
  }

  function resolveCarWorldCollisions(v, queryCollidersNear, fx, onNotify) {
    const cols = queryCollidersNear(v.pos.x, v.pos.z, v.halfL + v.halfW + 1.8);
    const fxv = Math.sin(v.yaw), fzv = Math.cos(v.yaw);
    const lxv = Math.cos(v.yaw), lzv = -Math.sin(v.yaw);
    const topY = v.pos.y + (v.vSize ? v.vSize.y : 1.45);

    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.maxY < v.pos.y + 0.28 || c.minY > topY) continue;
      let hit = null;
      if (c.poly && window.PinkStreetMasterplan?.resolveCircleAgainstPoly) {
        const tmp = { x: v.pos.x, z: v.pos.z };
        const rad = Math.max(v.halfW || 0.95, 1.18);
        if (!window.PinkStreetMasterplan.resolveCircleAgainstPoly(tmp, rad, c.poly)) continue;
        const px = tmp.x - v.pos.x, pz = tmp.z - v.pos.z;
        const depth = Math.hypot(px, pz);
        if (depth <= 0.0005) continue;
        hit = { nx: px / depth, nz: pz / depth, depth };
      } else {
        const bcx = (c.minX + c.maxX) * 0.5, bcz = (c.minZ + c.maxZ) * 0.5;
        const bhw = (c.maxX - c.minX) * 0.5, bhl = (c.maxZ - c.minZ) * 0.5;
        hit = satOBB(v.pos.x, v.pos.z, fxv, fzv, lxv, lzv, v.halfL, v.halfW, bcx, bcz, 0, 1, 1, 0, bhl, bhw);
        if (!hit) continue;
      }

      v.pos.x += hit.nx * (hit.depth + 0.015);
      v.pos.z += hit.nz * (hit.depth + 0.015);

      const vn = v.vx * hit.nx + v.vz * hit.nz;
      if (vn < 0) {
        const impactSpd = -vn;
        const hitX = clamp(v.pos.x - hit.nx * v.halfW, c.minX, c.maxX);
        const hitZ = clamp(v.pos.z - hit.nz * v.halfW, c.minZ, c.maxZ);
        const rx = hitX - v.pos.x, rz = hitZ - v.pos.z;
        const rest = 0.22;
        v.vx -= (1 + rest) * vn * hit.nx;
        v.vz -= (1 + rest) * vn * hit.nz;
        // Atrito tangencial na raspagem contra a parede
        const tx = -hit.nz, tz = hit.nx;
        const vt = v.vx * tx + v.vz * tz;
        v.vx -= vt * 0.22 * tx;
        v.vz -= vt * 0.22 * tz;
        // Torque angular realista ao bater de canto
        const torqueSign = rz * hit.nx - rx * hit.nz;
        v.angVelY += clamp(torqueSign * impactSpd * 0.28, -2.5, 2.5);
        v.speed = v.vx * fxv + v.vz * fzv;
        v.pitch = clamp(v.pitch + impactSpd * 0.012, -0.14, 0.14);

        applyProgressiveDamage(v, impactSpd, hitX, hitZ, hit.nx, hit.nz, fx, onNotify);
      }
    }
  }

  function resolveCarVsCarCollisions(activeCar, allVehicles, fx, onNotify) {
    const afx = Math.sin(activeCar.yaw), afz = Math.cos(activeCar.yaw);
    const alx = Math.cos(activeCar.yaw), alz = -Math.sin(activeCar.yaw);

    for (let i = 0; i < allVehicles.length; i++) {
      const other = allVehicles[i];
      if (other === activeCar || Math.abs(other.pos.y - activeCar.pos.y) > 1.5) continue;
      if (Math.abs(other.pos.x - activeCar.pos.x) > 6.5 || Math.abs(other.pos.z - activeCar.pos.z) > 6.5) continue;

      const bfx = Math.sin(other.yaw), bfz = Math.cos(other.yaw);
      const blx = Math.cos(other.yaw), blz = -Math.sin(other.yaw);
      const hit = satOBB(
        activeCar.pos.x, activeCar.pos.z, afx, afz, alx, alz, activeCar.halfL, activeCar.halfW,
        other.pos.x, other.pos.z, bfx, bfz, blx, blz, other.halfL, other.halfW
      );
      if (!hit) continue;

      const ma = activeCar.mass || 1300;
      const mb = other.mass || 1300;
      const tot = ma + mb;
      activeCar.pos.x += hit.nx * (hit.depth + 0.02) * (mb / tot);
      activeCar.pos.z += hit.nz * (hit.depth + 0.02) * (mb / tot);
      other.pos.x -= hit.nx * (hit.depth + 0.02) * (ma / tot);
      other.pos.z -= hit.nz * (hit.depth + 0.02) * (ma / tot);

      const ovx = other.ai ? (other.dirX * other.speed) : (other.vx || 0);
      const ovz = other.ai ? (other.dirZ * other.speed) : (other.vz || 0);
      const rvx = activeCar.vx - ovx;
      const rvz = activeCar.vz - ovz;
      const vn = rvx * hit.nx + rvz * hit.nz;
      if (vn >= 0) continue;

      const impactSpd = -vn;
      const j = -(1.25) * vn / (1 / ma + 1 / mb);
      activeCar.vx += (hit.nx * j) / ma;
      activeCar.vz += (hit.nz * j) / ma;
      other.vx = ovx - (hit.nx * j) / mb;
      other.vz = ovz - (hit.nz * j) / mb;
      other.knockVelTimer = 1.4; // Permite ao carro estacionado/AI deslizar com o embate!
      other.angVelY = (other.angVelY || 0) + (Math.random() - 0.5) * Math.min(2.4, impactSpd * 0.25);

      const hitX = (activeCar.pos.x + other.pos.x) * 0.5;
      const hitZ = (activeCar.pos.z + other.pos.z) * 0.5;
      activeCar.speed = activeCar.vx * afx + activeCar.vz * afz;

      applyProgressiveDamage(activeCar, impactSpd, hitX, hitZ, hit.nx, hit.nz, fx, onNotify);
      applyProgressiveDamage(other, impactSpd * 0.85, hitX, hitZ, -hit.nx, -hit.nz, fx, null);
    }
  }

  // ============================================================================
  // 7. ATROPELAMENTO REALISTA DE PEÕES (IMPACTO, VOO, QUEDA E LEVANTAR!)
  // ============================================================================
  function checkCarVsPedestrians(car, npcs, fx, onHitNPC) {
    const sp = Math.hypot(car.vx || 0, car.vz || 0);
    if (sp < 2.2) return;
    const fxv = Math.sin(car.yaw), fzv = Math.cos(car.yaw);
    const lxv = Math.cos(car.yaw), lzv = -Math.sin(car.yaw);
    const hl = car.halfL + 0.34, hw = car.halfW + 0.32;

    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (!npc || !npc.group || !npc.group.visible || npc.inCar) continue;
      if (npc.knockHitCd > 0 || npc.knockState === "airborne") continue;
      if (Math.abs(npc.pos.y - car.pos.y) > 1.8) continue;

      const dx = npc.pos.x - car.pos.x;
      const dz = npc.pos.z - car.pos.z;
      if (Math.abs(dx) > 5.5 || Math.abs(dz) > 5.5) continue;
      const along = dx * fxv + dz * fzv;
      const lat = dx * lxv + dz * lzv;
      if (Math.abs(along) > hl || Math.abs(lat) > hw) continue;

      // Impacto confirmado! Calcula direção de projeção (para a frente + lado + cima sobre o capô)
      const dirX = car.vx / sp, dirZ = car.vz / sp;
      const sideSign = lat >= 0 ? 1 : -1;
      const launchSpd = clamp(sp * 0.88, 3.2, 16.5);
      npc.knockState = "airborne";
      npc.knockHitCd = 0.75;
      npc.knockVx = dirX * launchSpd + lxv * sideSign * (1.2 + sp * 0.16);
      npc.knockVy = 2.4 + clamp(sp * 0.22, 0.5, 4.4);
      npc.knockVz = dirZ * launchSpd + lzv * sideSign * (1.2 + sp * 0.16);
      npc.knockPitch = 0;
      npc.knockRoll = 0;
      npc.knockPitchVel = (along >= 0 ? -1 : 1) * (4.5 + sp * 0.28);
      npc.knockRollVel = sideSign * (2.6 + Math.random() * 2.5);
      npc.knockDownTimer = clamp(2.4 + sp * 0.12, 2.4, 4.8);
      npc.knockGetupT = 0;
      npc.flinchTimer = 0;
      if (npc.setAnim) npc.setAnim("flinch", 1.15);

      // Leve travagem no carro e som de embate
      car.vx *= 0.96; car.vz *= 0.96;
      car.pitch = clamp(car.pitch + 0.04, -0.12, 0.12);
      if (window.AudioEngine?.playBodyThud) window.AudioEngine.playBodyThud();
      if (fx) fx.addShake(clamp(sp / 28, 0.12, 0.45));

      // Alarme dos peões próximos (fogem assustados ao presenciar um atropelamento!)
      for (let j = 0; j < npcs.length; j++) {
        const other = npcs[j];
        if (other === npc || other.knockState) continue;
        if (Math.hypot(other.pos.x - npc.pos.x, other.pos.z - npc.pos.z) < 15.0) {
          other.fleeTimer = Math.max(other.fleeTimer || 0, 4.5);
        }
      }
      if (onHitNPC) onHitNPC(npc, sp);
    }
  }

  function stepKnockedPedestrian(npc, dt, getGroundYFn, resolveCollisionsFn) {
    if (npc.knockHitCd > 0) npc.knockHitCd -= dt;
    if (!npc.knockState) return false;

    const gy = getGroundYFn ? getGroundYFn(npc.pos.x, npc.pos.z) : 0.08;
    if (npc.knockState === "airborne") {
      npc.knockVy -= 17.5 * dt;
      npc.pos.x += npc.knockVx * dt;
      npc.pos.y += npc.knockVy * dt;
      npc.pos.z += npc.knockVz * dt;
      npc.knockPitch += npc.knockPitchVel * dt;
      npc.knockRoll += npc.knockRollVel * dt;
      if (resolveCollisionsFn) resolveCollisionsFn(npc.pos, 0.42);

      if (npc.pos.y <= gy) {
        npc.pos.y = gy;
        if (Math.abs(npc.knockVy) > 2.2) {
          npc.knockVy = -npc.knockVy * 0.26;
          npc.knockVx *= 0.58; npc.knockVz *= 0.58;
          npc.knockPitchVel *= 0.4; npc.knockRollVel *= 0.4;
          if (window.AudioEngine?.playBodyThud) window.AudioEngine.playBodyThud();
        } else {
          npc.knockVy = 0;
          npc.knockState = "down";
          npc.knockTargetPitch = npc.knockPitch < 0 ? -Math.PI * 0.48 : Math.PI * 0.48;
          npc.knockTargetRoll = clamp(npc.knockRoll, -0.45, 0.45);
        }
      }
      if (npc.model) {
        npc.model.rotation.set(npc.knockPitch, 0, npc.knockRoll);
        npc.model.position.y = Math.abs(Math.sin(npc.knockPitch)) * 0.16;
      }
      return true;
    }

    if (npc.knockState === "down") {
      // Desliza ligeiramente no chão até parar deitado de costas/bruços
      const damp = Math.exp(-5.5 * dt);
      npc.knockVx *= damp; npc.knockVz *= damp;
      npc.pos.x += npc.knockVx * dt;
      npc.pos.z += npc.knockVz * dt;
      npc.pos.y = gy;
      if (resolveCollisionsFn) resolveCollisionsFn(npc.pos, 0.42);
      npc.knockPitch += (npc.knockTargetPitch - npc.knockPitch) * Math.min(1, dt * 8);
      npc.knockRoll += (npc.knockTargetRoll - npc.knockRoll) * Math.min(1, dt * 8);
      if (npc.model) {
        npc.model.rotation.set(npc.knockPitch, 0, npc.knockRoll);
        npc.model.position.y = 0.16;
      }
      npc.knockDownTimer -= dt;
      if (npc.knockDownTimer <= 0) {
        npc.knockState = "getup";
        npc.knockGetupT = 0;
        if (npc.setAnim) npc.setAnim("idle", 1.0);
      }
      return true;
    }

    if (npc.knockState === "getup") {
      npc.knockGetupT = Math.min(1, npc.knockGetupT + dt / 0.85);
      const k = npc.knockGetupT * npc.knockGetupT * (3 - 2 * npc.knockGetupT);
      if (npc.model) {
        npc.model.rotation.set(npc.knockPitch * (1 - k), 0, npc.knockRoll * (1 - k));
        npc.model.position.y = 0.16 * (1 - k);
      }
      if (npc.knockGetupT >= 1) {
        npc.knockState = null;
        if (npc.model) { npc.model.rotation.set(0, 0, 0); npc.model.position.y = 0; }
        npc.fleeTimer = 5.0; // Levanta-se e corre assustado para longe do carro!
        // Atualiza pontos de patrulha se foi projetado para longe
        if (npc.mode === "walk") {
          const dSeg = Math.hypot(npc.bx - npc.ax, npc.bz - npc.az) || 1;
          npc.t = clamp(((npc.pos.x - npc.ax) * (npc.bx - npc.ax) + (npc.pos.z - npc.az) * (npc.bz - npc.az)) / (dSeg * dSeg), 0, 1);
        }
      }
      return true;
    }
    return false;
  }

  function repairVehicle(v, fx) {
    if (!v) return false;
    v.health = v.maxHealth || 100;
    v.damageSteerBias = 0;
    v.damageBodyRoll = 0;
    v.smokeTimer = 0;
    v.headBrokenL = false;
    v.headBrokenR = false;
    v.tailBrokenL = false;
    v.tailBrokenR = false;
    v.blinker = null;
    if (v.headLensMeshes) v.headLensMeshes.forEach(m => { if (m) m.visible = true; });
    if (v.headHaloSprites) v.headHaloSprites.forEach(s => { if (s) s.visible = true; });
    if (v.tailLensMeshes) v.tailLensMeshes.forEach(m => { if (m) m.visible = true; });
    if (v.tailHaloSprites) v.tailHaloSprites.forEach(s => { if (s) s.visible = true; });

    // Repor geometria deformada pelos embates usando a cópia original em _deformList
    if (Array.isArray(v._deformList)) {
      for (let i = 0; i < v._deformList.length; i++) {
        const d = v._deformList[i];
        if (d && d.orig && d.mesh && d.mesh.geometry && d.mesh.geometry.attributes?.position) {
          const posAttr = d.mesh.geometry.attributes.position;
          posAttr.array.set(d.orig);
          posAttr.needsUpdate = true;
          d.mesh.geometry.computeVertexNormals();
        }
      }
    }

    // Recolocar todas as peças soltas ou destacadas no chassi
    if (v.breakableParts && v.bodyHolder) {
      const parts = Object.values(v.breakableParts);
      for (let i = 0; i < parts.length; i++) {
        const pt = parts[i];
        if (!pt || !pt.holder) continue;
        const h = pt.holder;
        if (fx && fx.removeDebrisForHolder) fx.removeDebrisForHolder(h);
        if (h.parent && h.parent !== v.bodyHolder) h.parent.remove(h);
        if (h.parent !== v.bodyHolder) v.bodyHolder.add(h);
        if (pt.basePos) h.position.copy(pt.basePos);
        if (pt.baseRot) h.rotation.copy(pt.baseRot);
        if (pt.baseScale) h.scale.copy(pt.baseScale);
        else h.scale.set(1, 1, 1);
        h.children.forEach(ch => {
          if (ch.userData && ch.userData._origPos) ch.position.copy(ch.userData._origPos);
        });
        h.visible = true;
        pt.state = "intact";
      }
      v.bodyHolder.rotation.z = 0;
      v.bodyHolder.rotation.x = 0;
    }
    return true;
  }

  return {
    CAR_TUNES,
    getTune,
    buildSculptedCarModel,
    initCarDynamicState,
    createWorldFX,
    stepDrivenCar,
    updateWheelSpinVisual,
    updateCarVisualEffects,
    resolveCarWorldCollisions,
    resolveCarVsCarCollisions,
    applyProgressiveDamage,
    applyBodyDent,
    getPartsSummary,
    checkCarVsPedestrians,
    stepKnockedPedestrian,
    repairVehicle
  };
})();
