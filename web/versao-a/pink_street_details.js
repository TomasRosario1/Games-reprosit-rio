/* ============================================================================
   PINK STREET DETAILS — PORMENOR ARQUITETÓNICO, RUAS, BARES, INTERIORES & TEJO
   Módulo dedicado ao Mapa Exclusivo da Pink Street / Cais do Sodré, Lisboa:
     • Arquitetura 3D lisboeta em InstancedMesh nos 98 edifícios reais OSM
       (socos, frisos, cornijas, beirados terracota, portas de madeira reais,
       varandas 3D em ferro forjado com mísulas e vasos, lanternas e caleiras)
     • Rua Nova do Carvalho (Pink Street): guarda-chuvas 3D de 8 gomos, cabos
       catenários, grinaldas quentes, esplanadas com cadeiras/copos/aquecedores,
       floreiras, pilaretes de ferro, caixotes do lixo, tampas de esgoto e
       letreiros legíveis proporcionais de todos os bares reais
     • Interiores visitáveis ricos: 1.º Direito, Music Box, Elecuente, Garagem
       do Videoclip, Pensão Amor e Tasca do Cais
     • Praça do Duque da Terceira, Av. 24 de Julho (semáforos, paragens, quiosque)
       e frente ribeirinha do Tejo (Cacilheiro animado, Ponte 25 de Abril e Cristo Rei)
   ============================================================================ */
window.PinkStreetDetails = (() => {
  "use strict";

  let animatedBeaconMats = [];
  let cacilheiroGroup = null;
  let trafficLightGroups = [];
  let heaterGlowMats = [];
  let parkingBarriers = { entryPivot: null, exitPivot: null, entryAmt: 0, exitAmt: 0 };

  // Letreiro iluminado de alta qualidade com proporção exata ao plano 3D (ZERO esticamento!)
  function makeVenueSignTexture(THREE, name, subtitle, bgHex, accentHex, textHex = "#fff8eb", aspect = 3.6) {
    const ch = 160;
    const cw = Math.max(384, Math.min(1024, Math.round(ch * aspect)));
    const cv = document.createElement("canvas");
    cv.width = cw; cv.height = ch;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, cw - 16, ch - 16);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, cw - 36, ch - 36);
    ctx.fillStyle = textHex;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const clean = String(name || "Pink Street").slice(0, 26);
    const maxW = cw - 68;
    let fontSize = 54;
    ctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
    while (ctx.measureText(clean).width > maxW && fontSize > 24) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
    }
    ctx.shadowColor = accentHex;
    ctx.shadowBlur = 10;
    ctx.fillText(clean, cw / 2, subtitle ? ch * 0.40 : ch * 0.50);
    if (subtitle) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = accentHex;
      const subText = subtitle.toUpperCase();
      let subSize = 22;
      ctx.font = `600 ${subSize}px Helvetica, Arial, sans-serif`;
      while (ctx.measureText(subText).width > maxW && subSize > 11) {
        subSize -= 1;
        ctx.font = `600 ${subSize}px Helvetica, Arial, sans-serif`;
      }
      ctx.fillText(subText, cw / 2, ch * 0.74);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // Teste exato 2D ponto-no-polígono (garante normal 100% para o EXTERIOR em TODOS os edifícios OSM!)
  function pointInRing2D(px, pz, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], zi = ring[i][1];
      const xj = ring[j][0], zj = ring[j][1];
      const intersect = ((zi > pz) !== (zj > pz)) && (px < ((xj - xi) * (pz - zi)) / ((zj - zi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function computeOutwardNormal(ring, p0, p1) {
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz) || 1;
    const tx = dx / len, tz = dz / len;
    let nx = tz, nz = -tx;
    const midX = (p0[0] + p1[0]) * 0.5;
    const midZ = (p0[1] + p1[1]) * 0.5;
    if (pointInRing2D(midX + nx * 0.14, midZ + nz * 0.14, ring)) {
      nx = -nx;
      nz = -nz;
    }
    return { nx, nz, tx, tz, len };
  }

  // ---------- 1. DETALHES ARQUITETÓNICOS 3D EM TODOS OS EDIFÍCIOS OSM DA PINK STREET ----------
  function buildOSMArchitecturalDetails(ctx, acceptedBuildings) {
    const { THREE, scene, makePBR, TEX_BASE, PBR_BASE } = ctx;
    if (!acceptedBuildings || acceptedBuildings.length === 0) return;

    const stoneMat = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 2, 1, { color: 0xaba395, roughness: 0.86 });
    const eaveMat = makePBR(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 2, 1, { color: 0xb87e66, roughness: 0.88 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, metalness: 0.72, roughness: 0.38 });
    const doorMat = makePBR(TEX_BASE + "wood_door.png", TEX_BASE + "wood_door_normal.png", 1, 1, { roughness: 0.65 });
    const potMat = new THREE.MeshStandardMaterial({ color: 0x8f462c, roughness: 0.85 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x265432, roughness: 0.88 });
    const warmLampMat = new THREE.MeshBasicMaterial({ color: 0xffd188 });

    const stoneTrims = [], roofEaves = [], balconySlabs = [], ironPieces = [];
    const woodDoors = [], pots = [], foliage = [], wallLampBulbs = [];

    const dummy = new THREE.Object3D();
    const pushM = (arr, x, y, z, sx, sy, sz, ry = 0, rx = 0) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      arr.push(dummy.matrix.clone());
    };

    for (let bi = 0; bi < acceptedBuildings.length; bi++) {
      const b = acceptedBuildings[bi];
      const ring = b.ring;
      if (!ring || ring.length < 3) continue;

      const gy = b.groundY;
      const h = b.height;
      const floors = Math.min(5, Math.max(1, Math.floor(h / 3.25)));

      for (let ei = 0; ei < ring.length; ei++) {
        const p0 = ring[ei], p1 = ring[(ei + 1) % ring.length];
        const ax = b.x + p0[0], az = b.z + p0[1];
        const bx = b.x + p1[0], bz = b.z + p1[1];
        const dx = bx - ax, dz = bz - az;
        const edge = computeOutwardNormal(ring, p0, p1);
        const len = edge.len;
        if (len < 3.0) continue;

        const { nx, nz, tx, tz } = edge;
        const yaw = Math.atan2(nx, nz);
        const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
        const trimLen = Math.max(0.5, len - 0.10);

        // Soco de pedra limpo no chão + cornija no topo + beirado terracota rente à fachada (ZERO frisos a cortar janelas nem beirados a flutuar nas esquinas!)
        pushM(stoneTrims, mx + nx * 0.04, gy + 0.34, mz + nz * 0.04, trimLen, 0.68, 0.12, yaw);
        pushM(stoneTrims, mx + nx * 0.08, gy + h - 0.14, mz + nz * 0.08, trimLen, 0.24, 0.22, yaw);
        pushM(roofEaves, mx + nx * 0.13, gy + h - 0.02, mz + nz * 0.13, trimLen, 0.14, 0.40, yaw, 0.12);

        // Caleira / tubo de queda metálico discreto na esquina de prédios grandes
        if (ei % 3 === 0 && len > 6.5) {
          pushM(ironPieces, ax + nx * 0.06 + tx * 0.35, gy + h * 0.5, az + nz * 0.06 + tz * 0.35, 0.08, h - 0.2, 0.08, yaw);
        }

        // Portas de madeira tradicionais lisboetas no rés-do-chão (estritamente rente à fachada!)
        if (len >= 4.4) {
          const doorCount = len >= 12 ? 2 : 1;
          for (let dc = 0; dc < doorCount; dc++) {
            const df = doorCount === 1 ? 0.5 : (dc === 0 ? 0.32 : 0.68);
            const dpx = ax + dx * df, dpz = az + dz * df;
            pushM(woodDoors, dpx + nx * 0.025, gy + 1.22, dpz + nz * 0.025, 1.32, 2.38, 0.08, yaw);
            pushM(stoneTrims, dpx + nx * 0.055, gy + 2.46, dpz + nz * 0.055, 1.56, 0.16, 0.13, yaw);
          }
        }

        // Varandas 3D lisboetas em ferro forjado com laje espessa 100% saliente para fora e vasos assentes na laje!
        const hasBalcony = (floors >= 2 && len >= 4.8 && ((bi + ei) % 2 === 0));
        if (hasBalcony) {
          const balcCols = Math.min(3, Math.floor(len / 4.8));
          for (let c = 0; c < balcCols; c++) {
            const frac = (c + 0.5) / balcCols;
            const cx = ax + dx * frac, cz = az + dz * frac;
            for (let fl = 0; fl < Math.min(2, floors - 1); fl++) {
              const fy = gy + 4.18 + fl * 3.25;
              if (fy + 1.4 > gy + h) continue;
              const bw = 2.08, bd = 0.78;
              // Laje de pedra sólida embutida 6cm na fachada e saliente 72cm para fora (ZERO varandas sem chão!)
              pushM(balconySlabs, cx + nx * (bd * 0.44), fy, cz + nz * (bd * 0.44), bw, 0.16, bd, yaw);
              const frontOut = bd * 0.44 + bd * 0.5 - 0.05;
              pushM(ironPieces, cx + nx * frontOut, fy + 0.96, cz + nz * frontOut, bw, 0.055, 0.055, yaw);
              pushM(ironPieces, cx + nx * frontOut, fy + 0.52, cz + nz * frontOut, bw, 0.038, 0.038, yaw);
              pushM(ironPieces, cx + nx * frontOut, fy + 0.12, cz + nz * frontOut, bw, 0.035, 0.035, yaw);
              for (const side of [-1, 1]) {
                const sx = cx + tx * (side * (bw * 0.48)), sz = cz + tz * (side * (bw * 0.48));
                pushM(ironPieces, sx + nx * (bd * 0.44), fy + 0.96, sz + nz * (bd * 0.44), 0.055, 0.055, bd * 0.92, yaw);
                pushM(ironPieces, sx + nx * frontOut, fy + 0.52, sz + nz * frontOut, 0.048, 0.88, 0.048, yaw);
                pushM(ironPieces, sx + nx * (bd * 0.30), fy - 0.24, sz + nz * (bd * 0.30), 0.06, 0.06, 0.62, yaw, -0.68);
              }
              pushM(ironPieces, cx + nx * frontOut, fy + 0.52, cz + nz * frontOut, 0.042, 0.88, 0.042, yaw);
              // Vaso de terracota assente diretamente em cima da laje de pedra!
              if ((bi + c + fl) % 3 === 0) {
                const vx = cx + tx * 0.52 + nx * (bd * 0.46), vz = cz + tz * 0.52 + nz * (bd * 0.46);
                pushM(pots, vx, fy + 0.21, vz, 0.28, 0.28, 0.28, yaw);
                pushM(foliage, vx, fy + 0.46, vz, 0.42, 0.36, 0.42, yaw);
              }
            }
          }
        }

        // Lanternas antigas de ferro forjado presas às fachadas (só onde não há varanda no centro!)
        if (!hasBalcony && len >= 5.2) {
          const ly = gy + 4.42;
          pushM(ironPieces, mx + nx * 0.34, ly, mz + nz * 0.34, 0.065, 0.065, 0.68, yaw);
          pushM(ironPieces, mx + nx * 0.22, ly - 0.18, mz + nz * 0.22, 0.055, 0.055, 0.48, yaw, -0.72);
          pushM(wallLampBulbs, mx + nx * 0.64, ly - 0.16, mz + nz * 0.64, 0.22, 0.34, 0.22, yaw);
        }
      }
    }

    const buildInst = (mats, geo, material) => {
      if (mats.length === 0) return null;
      const im = new THREE.InstancedMesh(geo, material, mats.length);
      for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
      im.instanceMatrix.needsUpdate = true;
      im.receiveShadow = true;
      im.frustumCulled = false;
      scene.add(im);
      return im;
    };

    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    buildInst(stoneTrims, unitBox, stoneMat);
    buildInst(roofEaves, unitBox, eaveMat);
    buildInst(balconySlabs, unitBox, stoneMat);
    buildInst(ironPieces, unitBox, ironMat);
    buildInst(woodDoors, unitBox, doorMat);
    buildInst(pots, new THREE.CylinderGeometry(0.45, 0.32, 1, 8), potMat);
    buildInst(foliage, new THREE.DodecahedronGeometry(0.55, 0), leafMat);
    buildInst(wallLampBulbs, new THREE.CylinderGeometry(0.42, 0.28, 1, 6), warmLampMat);
  }

  // ---------- 2. RUA NOVA DO CARVALHO (PINK STREET): GUARDA-CHUVAS 3D, ESPLANADAS, AQUECEDORES & BARES ----------
  function buildPinkStreetAtmosphereAndSigns(ctx, venuesList, acceptedBuildings) {
    const { THREE, scene, makePBR, addCollider, PBR_BASE } = ctx;
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1b1e25, metalness: 0.74, roughness: 0.34 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x18171e });
    const woodMat = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 2, 1, { color: 0x543421 });
    const potMat = new THREE.MeshStandardMaterial({ color: 0x8d452a, roughness: 0.85 });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x265432, roughness: 0.88 });

    // A. GUARDA-CHUVAS 3D DE 8 GOMOS + ESPIGÕES + CABOS CATENÁRIOS + GRINALDAS SOBRE TODA A CURVA REAL DA RUA ROSA!
    const umbColors = [0xec4899, 0xf59e0b, 0x38bdf8, 0xef4444, 0xa855f7, 0x22c55e, 0xf472b6, 0xfacc15];
    const umbMats = umbColors.map(col => new THREE.MeshStandardMaterial({
      color: col, emissive: col, emissiveIntensity: 0.26, roughness: 0.46, side: THREE.DoubleSide
    }));
    const umbGeo = new THREE.SphereGeometry(0.86, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.42);
    const bulbWarm = new THREE.MeshBasicMaterial({ color: 0xffd58f });
    const bulbPink = new THREE.MeshBasicMaterial({ color: 0xff70b8 });

    // Coordenadas centradas em (0, 0) da Rua Nova do Carvalho (pinkTris: X=[-82.8..67.1], Z=[-33.7..11.0])
    // Cada cabo transversal mede distância real até às fachadas laterais (ou recebe poste metálico de amarração — ZERO cabos no ar!)
    const rayHitWallDist = (ox, oz, dirX, dirZ, maxD = 12.5) => {
      let best = maxD;
      const bList = acceptedBuildings || [];
      for (let bi = 0; bi < bList.length; bi++) {
        const b = bList[bi];
        if (Math.hypot(b.x - ox, b.z - oz) > 38) continue;
        const ring = b.ring;
        if (!ring) continue;
        for (let ei = 0; ei < ring.length; ei++) {
          const p0 = ring[ei], p1 = ring[(ei + 1) % ring.length];
          const ax = b.x + p0[0], az = b.z + p0[1];
          const bx = b.x + p1[0], bz = b.z + p1[1];
          const ex = bx - ax, ez = bz - az;
          const denom = dirX * ez - dirZ * ex;
          if (Math.abs(denom) < 1e-6) continue;
          const qx = ax - ox, qz = az - oz;
          const t = (qx * ez - qz * ex) / denom;
          const u = (qx * dirZ - qz * dirX) / denom;
          if (t > 1.8 && t < best && u >= -0.02 && u <= 1.02) best = t;
        }
      }
      // Verificar também fachadas dos edifícios heróis (Pensão Amor z=-12.1, Music Box x=22.1)
      const heroSegs = [
        [-18.0, -12.1, -2.0, -12.1],
        [22.1, -2.0, 22.1, 16.0]
      ];
      for (let hi = 0; hi < heroSegs.length; hi++) {
        const [ax, az, bx, bz] = heroSegs[hi];
        const ex = bx - ax, ez = bz - az;
        const denom = dirX * ez - dirZ * ex;
        if (Math.abs(denom) < 1e-6) continue;
        const qx = ax - ox, qz = az - oz;
        const t = (qx * ez - qz * ex) / denom;
        const u = (qx * dirZ - qz * dirX) / denom;
        if (t > 1.8 && t < best && u >= -0.02 && u <= 1.02) best = t;
      }
      return best;
    };

    const pinkSegs = [
      { ax: -74, az: -30, bx: 4,  bz: 5.5, count: 12 },
      { ax: 21,  az: 6,   bx: 60, bz: -5,  count: 7 }
    ];
    let uIdx = 0;
    pinkSegs.forEach(seg => {
      const dx = seg.bx - seg.ax, dz = seg.bz - seg.az;
      const len = Math.hypot(dx, dz) || 1;
      const px = -dz / len, pz = dx / len;
      const segYaw = Math.atan2(dx, dz);
      for (let i = 0; i < seg.count; i++) {
        const t = (i + 0.5) / seg.count;
        const cx = seg.ax + dx * t, cz = seg.az + dz * t;
        const dPos = rayHitWallDist(cx, cz,  px,  pz, 10.5);
        const dNeg = rayHitWallDist(cx, cz, -px, -pz, 10.5);
        const anchoredPos = dPos < 10.2;
        const anchoredNeg = dNeg < 10.2;
        const spanPos = anchoredPos ? (dPos + 0.15) : 4.2;
        const spanNeg = anchoredNeg ? (dNeg + 0.15) : 4.2;
        const wireLen = spanPos + spanNeg;
        const wireOff = (spanPos - spanNeg) * 0.5;
        const wire = new THREE.Mesh(new THREE.BoxGeometry(wireLen, 0.038, 0.038), wireMat);
        wire.position.set(cx + px * wireOff, 5.22, cz + pz * wireOff);
        wire.rotation.y = Math.atan2(-pz, px);
        scene.add(wire);
        // Se algum extremo cair num largo aberto sem parede próxima, fixa um poste esguio de ferro até ao chão!
        if (!anchoredPos) {
          const stP = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 5.32, 6), ironMat);
          stP.position.set(cx + px * spanPos, 2.66, cz + pz * spanPos);
          scene.add(stP);
        }
        if (!anchoredNeg) {
          const stN = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 5.32, 6), ironMat);
          stN.position.set(cx - px * spanNeg, 2.66, cz - pz * spanNeg);
          scene.add(stN);
        }
        for (let j = -1; j <= 1; j++) {
          const ux = cx + px * (j * 1.55);
          const uz = cz + pz * (j * 1.55);
          const uy = 4.66 + ((uIdx + j) % 2) * 0.22;
          const dome = new THREE.Mesh(umbGeo, umbMats[(uIdx * 3 + j + 4) % umbMats.length]);
          dome.position.set(ux, uy, uz);
          dome.rotation.z = ((uIdx + j) % 3 - 1) * 0.08;
          scene.add(dome);
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 5), ironMat);
          stem.position.set(ux, uy + 0.16, uz); scene.add(stem);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 6, 6), (uIdx + j) % 2 === 0 ? bulbPink : bulbWarm);
          bulb.position.set(ux, uy - 0.08, uz); scene.add(bulb);
        }
        if (uIdx % 3 === 1) {
          const pl = new THREE.PointLight(uIdx % 2 === 0 ? 0xff6bb5 : 0xffb35c, 2.15, 25, 1.5);
          pl.position.set(cx, 4.9, cz); scene.add(pl);
        }
        uIdx++;
      }
    });

    // B. LETREIROS LEGÍVEIS REAIS + TOLDOS APOIADOS E ENCAIXADOS NAS FACHADAS DOS EDIFÍCIOS OSM ACEITES (ZERO FLUTUANTES!)
    const awningPS = new THREE.MeshStandardMaterial({ color: 0x6b1f48, roughness: 0.82 });
    const awningGold = new THREE.MeshStandardMaterial({ color: 0x5c2026, roughness: 0.84 });
    const snapToAcceptedBuilding = (vx, vz) => {
      let best = null, bestD = 3.2;
      for (let bi = 0; bi < (acceptedBuildings || []).length; bi++) {
        const b = acceptedBuildings[bi];
        const ring = b.ring;
        if (!ring || ring.length < 3) continue;
        for (let ei = 0; ei < ring.length; ei++) {
          const p0 = ring[ei], p1 = ring[(ei + 1) % ring.length];
          const ax = b.x + p0[0], az = b.z + p0[1];
          const bx = b.x + p1[0], bz = b.z + p1[1];
          const dx = bx - ax, dz = bz - az;
          const edge = computeOutwardNormal(ring, p0, p1);
          const len = edge.len;
          if (len < 3.2) continue;
          const t = Math.max(0.22, Math.min(0.78, ((vx - ax) * dx + (vz - az) * dz) / (len * len)));
          const px = ax + dx * t, pz = az + dz * t;
          const d = Math.hypot(vx - px, vz - pz);
          if (d < bestD) {
            bestD = d;
            best = { x: px + edge.nx * 0.08, z: pz + edge.nz * 0.08, yaw: Math.atan2(edge.nx, edge.nz) };
          }
        }
      }
      return best;
    };
    const shown = new Set();
    (venuesList || []).forEach((v, vi) => {
      const name = String(v.n || "").trim();
      const low = name.toLowerCase();
      if (!name || low === "bar" || low === "musicbox" || low.includes("pensão amor") || shown.has(low)) return;
      const snap = snapToAcceptedBuilding(v.x, v.z);
      if (!snap) return; // Nunca colocar letreiro solto sem fachada de edifício real atrás!
      shown.add(low);
      const vg = new THREE.Group();
      [-1.05, 1.05].forEach(sx => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.72), ironMat);
        arm.position.set(sx, 2.68, 0.24); arm.rotation.x = 0.32; vg.add(arm);
      });
      const isWarm = vi % 3 === 0;
      const awn = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.07, 0.68), isWarm ? awningGold : awningPS);
      awn.position.set(0, 2.84, 0.28); awn.rotation.x = 0.20; vg.add(awn);
      const tex = makeVenueSignTexture(THREE, name, "Pink Street · Cais do Sodré", isWarm ? "#22140d" : "#240d1d", isWarm ? "#f59e0b" : "#ec4899", "#fff8eb", 2.40 / 0.56);
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.40, 0.56, 0.10), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(isWarm ? 0xffbe6b : 0xf472b6), emissiveIntensity: 0.58 }));
      board.position.set(0, 3.24, 0.06); vg.add(board);
      vg.position.set(snap.x, 0.04, snap.z);
      vg.rotation.y = snap.yaw;
      scene.add(vg);
    });

    // C. ESPLANADAS DETALHADAS DA PINK STREET (Mesas + Cadeiras + Copos/Garrafas + Aquecedores a Gás + Floreiras!)
    const glassCupMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, transparent: true, opacity: 0.75, roughness: 0.15 });
    const bottleMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.2 });
    const heaterFlameMat = new THREE.MeshBasicMaterial({ color: 0xff8c2e });
    heaterGlowMats.push(heaterFlameMat);

    const esplanadaSpots = [
      [-32, -5.5], [-21, -0.5], [-10, 4.5], [2, 9.2], [40, -0.2], [49, -2.5]
    ];
    esplanadaSpots.forEach(([ex, ez], idx) => {
      const tg = new THREE.Group();
      tg.position.set(ex, 0.08, ez);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 12), woodMat); top.position.y = 0.76; tg.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.76, 8), ironMat); leg.position.y = 0.38; tg.add(leg);
      // 2 cadeiras de ferro à volta da mesa
      [-0.68, 0.68].forEach(cx => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.38), woodMat); seat.position.set(cx, 0.45, 0); tg.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.38), ironMat); back.position.set(cx + Math.sign(cx) * 0.18, 0.68, 0); tg.add(back);
        const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.45, 6), ironMat); cl.position.set(cx, 0.22, 0); tg.add(cl);
      });
      // Copos e garrafa em cima da mesa
      const btl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.26, 6), bottleMat); btl.position.set(0.08, 0.91, -0.05); tg.add(btl);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.12, 6), glassCupMat); cup.position.set(-0.14, 0.84, 0.09); tg.add(cup);
      scene.add(tg);
      addCollider(ex - 0.55, ex + 0.55, ez - 0.55, ez + 0.55, 0, 1.1);

      // Aquecedor de esplanada (cogumelo a gás com brilho quente) em 3 esplanadas
      if (idx % 2 === 0) {
        const hg = new THREE.Group();
        hg.position.set(ex + 1.4, 0.08, ez + 0.4);
        const hBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.82, 8), ironMat); hBase.position.y = 0.41; hg.add(hBase);
        const hPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 6), ironMat); hPole.position.y = 1.45; hg.add(hPole);
        const hGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 8), heaterFlameMat); hGlow.position.y = 2.02; hg.add(hGlow);
        const hCap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.14, 10), ironMat); hCap.position.y = 2.24; hg.add(hCap);
        scene.add(hg);
      }
    });

    // D. PILARETES DE FERRO PRETO DE LISBOA (nas entradas pedonais da Pink Street) + FLOREIRAS + CAIXOTES DO LIXO + TAMPAS DE ESGOTO!
    const bollardPts = [
      [-45, -18], [-44, -15], [-43, -12],
      [5.5, 5], [5.5, 8], [5.5, 11],
      [17.2, 2.0], [17.2, 12.2],
      [-21, 18], [-19, 18], [-17, 18]
    ];
    const brassCapMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.25 });
    bollardPts.forEach(([bx, bz]) => {
      const bg = new THREE.Group();
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.82, 8), ironMat);
      b.position.y = 0.41; bg.add(b);
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), brassCapMat);
      top.position.y = 0.84; bg.add(top);
      bg.position.set(bx, 0.03, bz);
      scene.add(bg);
      if (ctx.propsFX) {
        ctx.propsFX.registerKnockable(bg, {
          kind: "bollard", radius: 0.20, height: 0.88, mass: 1.4, restOffsetY: 0.11, sparkOnHit: true
        });
      }
    });

    // Floreiras de terracota com arbustos + caixotes do lixo urbanos (derrubáveis!) + tampas de esgoto na calçada
    [[-38, -14], [-14, -9], [4, -4], [20.6, 15.2], [-20, 32], [-4, 62]].forEach(([fx, fz]) => {
      const pot = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 0.85), potMat); pot.position.set(fx, 0.30, fz); scene.add(pot);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.54, 0), bushMat); bush.position.set(fx, 0.78, fz); scene.add(bush);
    });
    const binMat = new THREE.MeshStandardMaterial({ color: 0x1e3a2f, roughness: 0.58 });
    const binShadowMat = new THREE.MeshBasicMaterial({ color: 0x050608, transparent: true, opacity: 0.42, depthWrite: false });
    [[-24, 14], [14, -14], [-14, 72], [32, 78]].forEach(([tx, tz]) => {
      const bg = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.08, 10), ironMat);
      base.position.y = 0.04; bg.add(base);
      const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.80, 10), binMat);
      bin.position.y = 0.48; bg.add(bin);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.06, 10), ironMat);
      rim.position.y = 0.88; bg.add(rim);
      const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 12), binShadowMat);
      shadowDisc.rotation.x = -Math.PI / 2; shadowDisc.position.y = 0.008; bg.add(shadowDisc);
      bg.position.set(tx, 0.04, tz);
      scene.add(bg);
      if (ctx.propsFX) {
        ctx.propsFX.registerKnockable(bg, {
          kind: "bin", radius: 0.28, height: 0.90, mass: 0.80, restOffsetY: 0.24
        });
      }
    });
    const manholeMat = new THREE.MeshStandardMaterial({ color: 0x2a2d34, metalness: 0.75, roughness: 0.55 });
    [[-30, -8], [-8, 1], [12, 8], [32, 0], [12, 42], [-20, 88], [30, 88]].forEach(([mx, mz]) => {
      const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.025, 14), manholeMat);
      mh.position.set(mx, 0.078, mz); scene.add(mh);
    });
  }

  // ---------- 3. INTERIORES VISITÁVEIS ENRIQUECIDOS (1.º DIREITO, MUSIC BOX, ELECUENTE, GARAGEM, PENSÃO AMOR, TASCA DO CAIS) ----------
  function buildRichStoryInteriors(ctx) {
    const { THREE, scene, makePBR, loadImgTex, makeBox, addCollider, TEX_BASE, PBR_BASE } = ctx;
    const woodDark = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 2, 2, { color: 0x3b2416, roughness: 0.54 });
    const floorWood = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 4, { color: 0x67462f, roughness: 0.58 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e222a, metalness: 0.75, roughness: 0.34 });
    const redVelvet = makePBR(PBR_BASE + "Fabric032_Color.jpg", PBR_BASE + "Fabric032_Normal.jpg", 2, 2, { color: 0x7c1822, roughness: 0.88 });
    const azulejo = makePBR(TEX_BASE + "azulejo_blue.png", TEX_BASE + "azulejo_blue_normal.png", 4, 2, { roughness: 0.42 });
    const extPA = makePBR(TEX_BASE + "facade_3.png", TEX_BASE + "facade_3_normal.png", 3, 2, { color: 0x82445a, emissiveMap: TEX_BASE + "facade_3_emission.png", emissiveIntensity: 0.48 });
    const extTC = makePBR(TEX_BASE + "facade_1.png", TEX_BASE + "facade_1_normal.png", 3, 2, { emissiveMap: TEX_BASE + "facade_1_emission.png", emissiveIntensity: 0.44 });
    const flagTex = loadImgTex(TEX_BASE + "bandeira_odio_puro.png", 1, 1, true);
    const flagMat = new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.85 });

    // A. 1.º DIREITO (Prédio da Pink Street, offset OZ = +28 -> Sala em x=-25.1, z=35.6!)
    const Y0 = 4.2, OZ = 28;
    const salaFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), flagMat);
    salaFlag.position.set(-25.1, Y0 + 2.15, 12.34 + OZ);
    salaFlag.rotation.y = Math.PI;
    scene.add(salaFlag);

    const curtainMat = makePBR(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 1, 3, { color: 0xcbc0ae, roughness: 0.92 });
    [5.44 + OZ, 9.66 + OZ].forEach(cz => makeBox(0.09, 2.86, 0.44, curtainMat, -22.30, Y0 + 1.66, cz, false));
    makeBox(0.06, 0.05, 4.75, metalMat, -22.29, Y0 + 3.12, 7.55 + OZ, false);

    [6.5 + OZ, 11.2 + OZ, 15.8 + OZ].forEach((qz, i) => {
      makeBox(0.06, 0.72, 0.56, woodDark, -28.14, Y0 + 1.85, qz, false);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.60), new THREE.MeshStandardMaterial({ color: [0x8b3a2e, 0x2c4b6e, 0x5c4a2e][i], roughness: 0.7 }));
      art.position.set(-28.18, Y0 + 1.85, qz); art.rotation.y = -Math.PI / 2; scene.add(art);
    });
    makeBox(1.25, 0.76, 0.85, woodDark, -26.4, Y0 + 0.42, 15.2 + OZ, true);
    [-0.78, 0.78].forEach(dz => makeBox(0.42, 0.46, 0.42, woodDark, -26.4, Y0 + 0.25, 15.2 + OZ + dz, false));

    // B. BAR «MUSIC BOX» (Missão 1, x=30, z=+7 — no cruzamento da Pink Street com a Rua do Alecrim!)
    const mbTex = makeVenueSignTexture(THREE, "MUSIC BOX", "Bar · Esplanada · Pink Street", "#24110b", "#ff6b35", "#fff8eb", 5.2 / 0.96);
    const mbSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.96), new THREE.MeshStandardMaterial({ map: mbTex, emissiveMap: mbTex, emissive: new THREE.Color(0xff9c66), emissiveIntensity: 0.62 }));
    mbSign.position.set(21.70, 3.85, 7.0); mbSign.rotation.y = -Math.PI / 2; scene.add(mbSign);
    for (let i = 0; i < 6; i++) {
      const sz = 3.8 + i * 1.3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.16, 0.72, 8), metalMat); leg.position.set(31.6, 0.48, sz); scene.add(leg);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), redVelvet); seat.position.set(31.6, 0.86, sz); scene.add(seat);
    }
    makeBox(0.36, 2.2, 7.6, woodDark, 37.5, 1.85, 7.0, false);
    const barGlow = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.14), new THREE.MeshBasicMaterial({ color: 0xffa652 }));
    barGlow.position.set(37.28, 2.52, 7.0); barGlow.rotation.y = -Math.PI / 2; scene.add(barGlow);
    for (let b = 0; b < 14; b++) {
      const col = [0x22c55e, 0xf59e0b, 0xdc2626, 0x38bdf8, 0xeab308][b % 5];
      const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.34, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.22 }));
      bt.position.set(37.26, 1.72 + (b % 2) * 0.56, 4.0 + b * 0.46); scene.add(bt);
    }
    [1.5, 4.5, 9.8, 13.0].forEach(tz => {
      [-0.85, 0.85].forEach(dx => {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.42), metalMat);
        ch.position.set(18.6 + dx, 0.40, tz); scene.add(ch);
      });
    });

    // C. DISCOTECA «ELECUENTE» (Missão 2, x=-46, z=-43 — junto à Rua de São Paulo / Pink Street!)
    const elTex = makeVenueSignTexture(THREE, "ELECUENTE", "Club · Pink Street · Ao Vivo", "#1a0b26", "#c850ff", "#fff8eb", 6.4 / 1.05);
    const elSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.05), new THREE.MeshStandardMaterial({ map: elTex, emissiveMap: elTex, emissive: new THREE.Color(0xc850ff), emissiveIntensity: 0.72 }));
    elSign.position.set(-35.68, 4.2, -43.0); elSign.rotation.y = Math.PI / 2; scene.add(elSign);
    [-48.0, -38.0].forEach(sz => {
      makeBox(1.4, 2.8, 1.4, metalMat, -51.8, 2.05, sz, true);
      const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0x111216, emissive: 0xc850ff, emissiveIntensity: 0.25 }));
      woofer.rotation.z = Math.PI / 2; woofer.position.set(-51.06, 2.55, sz); scene.add(woofer);
    });
    [-43.8, -42.2].forEach(dz => {
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.06, 16), new THREE.MeshStandardMaterial({ color: 0x0a0b10, metalness: 0.85, roughness: 0.2 }));
      deck.position.set(-51.2, 1.80, dz); scene.add(deck);
    });
    makeBox(6.2, 1.12, 1.0, woodDark, -43.0, 0.76, -31.4, true);
    makeBox(6.0, 0.10, 0.14, new THREE.MeshBasicMaterial({ color: 0xc850ff }), -43.0, 1.34, -31.9, false);

    // D. GARAGEM DO VIDEOCLIP (Missão 3, x=56, z=64 — banner HD iluminado, amplificadores Marshall e luzes de estúdio!)
    const garTex = makeVenueSignTexture(THREE, "GARAGEM ESTÚDIO", "Videoclip · Cais do Sodré", "#17181d", "#f2b705", "#ffffff", 5.2 / 0.90);
    const garSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.90), new THREE.MeshStandardMaterial({ map: garTex, emissiveMap: garTex, emissive: new THREE.Color(0xf2b705), emissiveIntensity: 0.45 }));
    garSign.position.set(56.0, 4.35, 74.26); scene.add(garSign);
    // Banner de palco HD nítido "ÓDIO PURO NO MEU PEITO" iluminado diretamente!
    const bannerTex = makeVenueSignTexture(THREE, "ÓDIO PURO", "NO MEU PEITO · ÁLBUM EXPERIMENTAL", "#120d16", "#f2b705", "#fff8eb", 5.6 / 2.6);
    const garFlag = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.6), new THREE.MeshStandardMaterial({
      map: bannerTex, emissiveMap: bannerTex, emissive: new THREE.Color(0xffdfa8), emissiveIntensity: 0.52, roughness: 0.72
    }));
    garFlag.position.set(56.0, 2.48, 54.48); scene.add(garFlag);
    const garBackLight = new THREE.PointLight(0xffe1a8, 1.65, 16, 1.6);
    garBackLight.position.set(56.0, 3.4, 57.5); scene.add(garBackLight);
    // Pilhas de amplificadores de guitarra & estantes industriais (substitui caixas cinzentas vazias!)
    const ampGrillMat = new THREE.MeshStandardMaterial({ color: 0x16171d, roughness: 0.9 });
    const ampGoldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 });
    const coneMat = new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.7 });
    [48.6, 63.4].forEach(ax => {
      makeBox(2.4, 1.15, 0.92, metalMat, ax, 0.66, 56.2, true);
      makeBox(2.15, 0.95, 0.08, ampGrillMat, ax, 0.66, 56.68, false);
      makeBox(2.2, 0.22, 0.82, metalMat, ax, 1.38, 56.2, false);
      makeBox(2.0, 0.10, 0.06, ampGoldMat, ax, 1.38, 56.63, false);
      makeBox(1.8, 0.82, 0.78, metalMat, ax, 1.92, 56.2, false);
      [-0.45, 0.45].forEach(ox => {
        const spk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 12), coneMat);
        spk.rotation.x = Math.PI / 2; spk.position.set(ax + ox, 0.66, 56.73); scene.add(spk);
      });
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.88 });
    for (let t = 0; t < 3; t++) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.12, 8, 14), tireMat);
      tire.rotation.x = Math.PI / 2; tire.position.set(63.4, 0.24 + t * 0.22, 68.5); scene.add(tire);
    }
    [[50.5, 68.5], [61.5, 68.5]].forEach(([hx, hz]) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.35, 2.4, 6), metalMat); st.position.set(hx, 1.28, hz); scene.add(st);
      const hd = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), new THREE.MeshStandardMaterial({ color: 0x16181f, emissive: 0xffffff, emissiveIntensity: 0.9 }));
      hd.position.set(hx, 2.55, hz); scene.add(hd);
    });

    // E. BAR «PENSÃO AMOR» — INTERIOR RICO & FACHADA LIMPA (ZERO janelas exteriores a sangrar no teto!)
    const velvetWall = makePBR(PBR_BASE + "Fabric032_Color.jpg", PBR_BASE + "Fabric032_Normal.jpg", 3, 2, { color: 0x4f1322, roughness: 0.88 });
    const plasterPA = makePBR(TEX_BASE + "plaster_plain.png", TEX_BASE + "plaster_plain_normal.png", 3, 2, { color: 0x76374b, roughness: 0.86 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.82, roughness: 0.26 });
    makeBox(15.6, 0.18, 13.6, floorWood, -10, 0.11, -19, false);
    makeBox(16.2, 0.34, 14.2, woodDark, -10, 4.18, -19, false, null, true); // Teto espesso opaco (y = 4.01..4.35)
    makeBox(16.2, 9.4, 14.2, extPA, -10, 9.10, -19, false, "Prédio Pensão Amor"); // Pisos superiores acima de y = 4.40!
    makeBox(15.6, 4.0, 0.35, velvetWall, -10, 2.1, -25.9, true, null, true);
    makeBox(0.35, 4.0, 13.8, velvetWall, -17.8, 2.1, -19, true, null, true);
    makeBox(0.35, 4.0, 13.8, velvetWall, -2.2, 2.1, -19, true, null, true);
    // Fachada Sul R/C em reboco bordô limpo + forro interior veludo (ZERO janelas cortadas no portal nem no teto!)
    makeBox(5.8, 4.0, 0.22, plasterPA, -15.0, 2.08, -12.02, true, null, true);
    makeBox(5.8, 4.0, 0.22, plasterPA, -5.0, 2.08, -12.02, true, null, true);
    makeBox(4.4, 1.15, 0.22, plasterPA, -10.0, 3.52, -12.02, false, null, true);
    makeBox(5.8, 3.98, 0.16, velvetWall, -15.0, 2.07, -12.22, false, null, true);
    makeBox(5.8, 3.98, 0.16, velvetWall, -5.0, 2.07, -12.22, false, null, true);
    makeBox(4.4, 1.12, 0.16, velvetWall, -10.0, 3.51, -12.22, false, null, true);
    const paTex = makeVenueSignTexture(THREE, "Pensão Amor", "Cocktail Bar · Pink Street", "#260a18", "#ec4899", "#fff5f9", 5.2 / 1.05);
    const paSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.05), new THREE.MeshStandardMaterial({ map: paTex, emissiveMap: paTex, emissive: new THREE.Color(0xf472b6), emissiveIntensity: 0.65 }));
    paSign.position.set(-10.0, 3.82, -11.84); scene.add(paSign);
    // Interior Pensão Amor: balcão, bancos altos, garrafeira iluminada, sofás de veludo, mesas de cocktail com abajures & quadros!
    makeBox(8.0, 1.12, 1.0, woodDark, -10.0, 0.72, -23.0, true, "Balcão Pensão Amor");
    makeBox(7.8, 2.1, 0.36, woodDark, -10.0, 1.75, -25.45, false);
    const paBarGlow = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.12), new THREE.MeshBasicMaterial({ color: 0xff6bb5 }));
    paBarGlow.position.set(-10.0, 2.48, -25.24); scene.add(paBarGlow);
    for (let b = 0; b < 12; b++) {
      const col = [0xec4899, 0xf59e0b, 0x22c55e, 0xdc2626, 0x38bdf8][b % 5];
      const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.34, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.22 }));
      bt.position.set(-13.3 + b * 0.60, 1.65 + (b % 2) * 0.52, -25.22); scene.add(bt);
    }
    for (let s = 0; s < 5; s++) {
      const sx = -12.6 + s * 1.3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 0.72, 8), brassMat); leg.position.set(sx, 0.52, -21.9); scene.add(leg);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.09, 12), redVelvet); seat.position.set(sx, 0.90, -21.9); scene.add(seat);
    }
    [-15.2, -4.8].forEach(sx => {
      makeBox(2.4, 0.52, 0.92, redVelvet, sx, 0.44, -17.2, true);
      makeBox(2.4, 0.56, 0.22, redVelvet, sx, 0.92, -17.6, false);
      // Mesa de cocktail redonda com candeeiro carmim em frente a cada sofá
      const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 14), woodDark); tTop.position.set(sx, 0.76, -15.6); scene.add(tTop);
      const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.62, 8), brassMat); tLeg.position.set(sx, 0.45, -15.6); scene.add(tLeg);
      const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.22, 8), brassMat); lBase.position.set(sx, 0.90, -15.6); scene.add(lBase);
      const lShade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 10), new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0xff6b8b, emissiveIntensity: 0.95 }));
      lShade.position.set(sx, 1.08, -15.6); scene.add(lShade);
      // Quadro vintage dourado na parede lateral
      const wallX = sx < -10 ? -17.56 : -2.44;
      makeBox(0.06, 1.25, 0.92, brassMat, wallX, 2.25, -17.2, false);
      makeBox(0.08, 1.08, 0.76, new THREE.MeshStandardMaterial({ color: 0x2b0d1b, roughness: 0.7 }), wallX, 2.25, -17.2, false);
    });
    const paLight = new THREE.PointLight(0xff6b8b, 1.85, 16, 1.6); paLight.position.set(-10, 3.3, -18.5); scene.add(paLight);
    const paBarLight = new THREE.PointLight(0xffb36b, 1.25, 11, 1.7); paBarLight.position.set(-10, 3.1, -23.4); scene.add(paBarLight);

    // F. «TASCA DO CAIS» — INTERIOR TRADICIONAL COMPLETO & FACHADA LIMPA (ZERO janelas cortadas nem teto a sangrar!)
    const plasterTC = makePBR(TEX_BASE + "plaster_plain.png", TEX_BASE + "plaster_plain_normal.png", 3, 2, { color: 0xb08a66, roughness: 0.88 });
    makeBox(15.6, 0.18, 13.6, floorWood, -64, 0.11, 65, false);
    makeBox(16.2, 0.34, 14.2, woodDark, -64, 4.18, 65, false, null, true); // Teto espesso opaco (y = 4.01..4.35)
    makeBox(16.2, 9.0, 14.2, extTC, -64, 8.90, 65, false, "Prédio Tasca do Cais"); // Pisos superiores acima de y = 4.40!
    makeBox(15.6, 4.0, 0.35, azulejo, -64, 2.1, 58.1, true, null, true);
    makeBox(0.35, 4.0, 13.8, azulejo, -71.8, 2.1, 65, true, null, true);
    makeBox(0.35, 4.0, 13.8, azulejo, -56.2, 2.1, 65, true, null, true);
    // Fachada Sul R/C em reboco ocre limpo + forro interior azulejo (ZERO janelas exteriores cortadas no portal!)
    makeBox(5.8, 4.0, 0.22, plasterTC, -69.0, 2.08, 71.98, true, null, true);
    makeBox(5.8, 4.0, 0.22, plasterTC, -59.0, 2.08, 71.98, true, null, true);
    makeBox(4.4, 1.15, 0.22, plasterTC, -64.0, 3.52, 71.98, false, null, true);
    makeBox(5.8, 3.98, 0.16, azulejo, -69.0, 2.07, 71.78, false, null, true);
    makeBox(5.8, 3.98, 0.16, azulejo, -59.0, 2.07, 71.78, false, null, true);
    makeBox(4.4, 1.12, 0.16, azulejo, -64.0, 3.51, 71.78, false, null, true);
    const tcTex = makeVenueSignTexture(THREE, "Tasca do Cais", "Fado & Petiscos · Pink Street", "#23120e", "#f59e0b", "#fff8eb", 5.0 / 1.10);
    const tcSign = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.10), new THREE.MeshStandardMaterial({ map: tcTex, emissiveMap: tcTex, emissive: new THREE.Color(0xffc978), emissiveIntensity: 0.56 }));
    tcSign.position.set(-64, 3.85, 72.18); scene.add(tcSign);
    // Balcão, bancos, garrafeira & quadro de ementa "Fado & Petiscos"
    makeBox(8.2, 1.12, 1.0, woodDark, -64, 0.72, 61.2, true, "Balcão Tasca do Cais");
    makeBox(6.8, 1.9, 0.34, woodDark, -64.0, 1.72, 58.48, false);
    const menuTex = makeVenueSignTexture(THREE, "EMENTA · PETISCOS", "Sardinhas · Bifanas · Vinho Tinto", "#141916", "#f59e0b", "#f8fafc", 2.4 / 1.0);
    const menuBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.0), new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.85 }));
    menuBoard.position.set(-64.0, 2.95, 58.34); scene.add(menuBoard);
    for (let b = 0; b < 10; b++) {
      const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.32, 6), new THREE.MeshStandardMaterial({ color: b % 2 === 0 ? 0x166534 : 0x7f1d1d, roughness: 0.22 }));
      bt.position.set(-66.7 + b * 0.60, 1.72 + (b % 2) * 0.48, 58.72); scene.add(bt);
    }
    for (let s = 0; s < 4; s++) {
      const sx = -66.4 + s * 1.6;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.12, 0.70, 8), woodDark); leg.position.set(sx, 0.52, 62.2); scene.add(leg);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.06, 10), floorWood); seat.position.set(sx, 0.89, 62.2); scene.add(seat);
    }
    // 3 Mesas de tasca com 4 pernas, toalha vermelha, 2 cadeiras cada, vela & garrafa de vinho!
    const clothRed = new THREE.MeshStandardMaterial({ color: 0x8c1c24, roughness: 0.9 });
    const wineMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.22 });
    [-68.0, -64.0, -60.0].forEach(mx => {
      makeBox(1.18, 0.07, 1.18, woodDark, mx, 0.90, 66.5, false);
      makeBox(1.22, 0.04, 1.22, clothRed, mx, 0.95, 66.5, false);
      [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]].forEach(([lx, lz]) => {
        makeBox(0.07, 0.72, 0.07, woodDark, mx + lx, 0.54, 66.5 + lz, false);
      });
      addCollider(mx - 0.62, mx + 0.62, 65.88, 67.12, 0, 1.0);
      [-0.86, 0.86].forEach(cx => {
        makeBox(0.42, 0.06, 0.42, floorWood, mx + cx, 0.62, 66.5, false);
        makeBox(0.06, 0.46, 0.42, woodDark, mx + cx + Math.sign(cx) * 0.18, 0.88, 66.5, false);
        [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]].forEach(([clx, clz]) => {
          makeBox(0.04, 0.44, 0.04, woodDark, mx + cx + clx, 0.40, 66.5 + clz, false);
        });
      });
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0xfff5dc, emissive: 0xffb347, emissiveIntensity: 1.0 }));
      candle.position.set(mx, 1.07, 66.5); scene.add(candle);
      const wine = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.28, 6), wineMat);
      wine.position.set(mx + 0.22, 1.11, 66.38); scene.add(wine);
    });
    [-67.2, -60.8].forEach(lx => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), metalMat); cord.position.set(lx, 3.65, 65.5); scene.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0x3b2316, emissive: 0xffa84c, emissiveIntensity: 0.78 }));
      shade.position.set(lx, 3.15, 65.5); scene.add(shade);
    });
    const tcLight = new THREE.PointLight(0xffaa50, 1.9, 15, 1.8); tcLight.position.set(-64, 3.4, 65); scene.add(tcLight);
  }

  // ---------- 4. PRAÇA DUQUE DA TERCEIRA, AV. 24 DE JULHO, CAIS DO SODRÉ & HORIZONTE DO TEJO ----------
  function buildWaterfrontPlazaAndRiverHorizon(ctx) {
    const { THREE, scene, makePBR, makeBox, addCollider, getDiffuseHaloTex, PBR_BASE } = ctx;
    const marbleMat = makePBR(PBR_BASE + "Marble001_Color.jpg", PBR_BASE + "Marble001_Normal.jpg", 2, 2, { color: 0xe4ddd0, roughness: 0.54 });
    const stoneMat = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 4, 2, { color: 0x7f7a72, roughness: 0.88 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x3a4f44, metalness: 0.72, roughness: 0.32 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1b1e25, metalness: 0.76, roughness: 0.34 });
    const woodMat = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 2, 1, { color: 0x6b4428, roughness: 0.65 });
    const kioskGreen = new THREE.MeshStandardMaterial({ color: 0x1c4a3a, roughness: 0.52, metalness: 0.28 });

    // A. JARDIM & MONUMENTO DA PRAÇA DO DUQUE DA TERCEIRA (x = +12, z = +70, entre a Pink Street e a Av. 24 de Julho!)
    const px = 12, pz = 70;
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.2, 0.28, 32), stoneMat); isl.position.set(px, 0.14, pz); scene.add(isl);
    const grass = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 7.8, 0.05, 28), new THREE.MeshStandardMaterial({ color: 0x263d24, roughness: 0.94 }));
    grass.position.set(px, 0.30, pz); scene.add(grass);
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 3.05, 0.26, 8), marbleMat); step1.position.set(px, 0.44, pz); scene.add(step1);
    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(2.10, 2.35, 0.26, 8), marbleMat); step2.position.set(px, 0.70, pz); scene.add(step2);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.75, 2.15), marbleMat); base.position.set(px, 2.20, pz); scene.add(base);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.26, 2.48), marbleMat); cap.position.set(px, 3.68, pz); scene.add(cap);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.24, 1.45), marbleMat); plinth.position.set(px, 3.92, pz); scene.add(plinth);
    // Placas em bronze nos 4 lados do pedestal
    [[0, 1.09, 0], [0, -1.09, Math.PI], [1.09, 0, Math.PI / 2], [-1.09, 0, -Math.PI / 2]].forEach(([ox, oz, ry]) => {
      const plq = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.78, 0.06), bronzeMat);
      plq.position.set(px + ox, 2.28, pz + oz); plq.rotation.y = ry; scene.add(plq);
    });
    // Estátua em bronze proporcionada (pernas, manto militar, tronco, braço erguido e cabeça)
    const stBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.85, 10), bronzeMat); stBase.position.set(px, 4.46, pz); scene.add(stBase);
    const stTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 1.05, 10), bronzeMat); stTorso.position.set(px, 5.32, pz); scene.add(stTorso);
    const stShoulders = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 0.42), bronzeMat); stShoulders.position.set(px, 5.72, pz); scene.add(stShoulders);
    const stArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.78, 8), bronzeMat);
    stArm.position.set(px + 0.46, 5.95, pz + 0.16); stArm.rotation.z = -0.65; stArm.rotation.x = 0.4; scene.add(stArm);
    const stHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bronzeMat); stHead.position.set(px, 6.08, pz); scene.add(stHead);
    const prLight = new THREE.PointLight(0xffb566, 2.1, 32, 1.5); prLight.position.set(px, 7.2, pz); scene.add(prLight);
    addCollider(px - 8.2, px + 8.2, pz - 8.2, pz + 8.2, 0, 8);

    // B. QUIOSQUE TRADICIONAL VERDE DE LISBOA NO CAIS DO SODRÉ (x = -12, z = 114 · janelas emolduradas, balcão e cúpula selada!)
    const kq = new THREE.Group();
    kq.position.set(-12, 0.18, 114);
    const kPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.14, 2.22, 0.24, 8), stoneMat); kPlinth.position.y = 0.12; kq.add(kPlinth);
    const kLower = new THREE.Mesh(new THREE.CylinderGeometry(1.96, 2.02, 1.08, 8), kioskGreen); kLower.position.y = 0.74; kq.add(kLower);
    const kCounter = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.12, 0.10, 8), woodMat); kCounter.position.y = 1.28; kq.add(kCounter);
    const kGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.88, 1.02, 8), new THREE.MeshStandardMaterial({ color: 0xffe4aa, emissive: 0xffa64d, emissiveIntensity: 0.42, roughness: 0.25 }));
    kGlass.position.y = 1.82; kq.add(kGlass);
    // 8 montantes de ferro forjado nos vértices do octógono + moldura superior e porta traseira
    for (let m = 0; m < 8; m++) {
      const ang = (m / 8) * Math.PI * 2 + Math.PI / 8;
      const mull = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.12, 0.11), ironMat);
      mull.position.set(Math.cos(ang) * 1.92, 1.82, Math.sin(ang) * 1.92);
      mull.rotation.y = -ang;
      kq.add(mull);
    }
    const kDoor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.05, 0.10), woodMat);
    kDoor.position.set(0, 1.22, -1.84); kq.add(kDoor);
    const kCrown = new THREE.Mesh(new THREE.CylinderGeometry(2.08, 2.02, 0.34, 8), kioskGreen); kCrown.position.y = 2.48; kq.add(kCrown);
    const kEaveRim = new THREE.Mesh(new THREE.CylinderGeometry(2.44, 2.48, 0.10, 8), ironMat); kEaveRim.position.y = 2.66; kq.add(kEaveRim);
    const kTop = new THREE.Mesh(new THREE.ConeGeometry(2.46, 1.28, 8), ironMat); kTop.position.y = 3.30; kq.add(kTop);
    const kFinial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), bronzeMat); kFinial.position.y = 4.00; kq.add(kFinial);
    const kPl = new THREE.PointLight(0xffbd70, 1.55, 16, 1.6); kPl.position.set(0, 2.15, 2.4); kq.add(kPl);
    scene.add(kq);
    addCollider(-14.2, -9.8, 111.8, 116.2, 0, 4.5);

    // C. PARAGENS CARRIS COMPLETAS (4 postes estruturais, banco com pernas assentes no passeio, placa CARRIS & mupi!)
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x9ec4db, transparent: true, opacity: 0.34, roughness: 0.12 });
    const adPosterTex = makeVenueSignTexture(THREE, "CARRIS · 714", "Cais do Sodré · Pink Street", "#132138", "#f59e0b", "#fff8eb", 1.18 / 1.75);
    const adMat = new THREE.MeshStandardMaterial({ map: adPosterTex, emissiveMap: adPosterTex, emissive: new THREE.Color(0xffd28a), emissiveIntensity: 0.55 });
    const carrisSignTex = makeVenueSignTexture(THREE, "CARRIS · CAIS DO SODRÉ", "Paragem 24H", "#f59e0b", "#132138", "#111827", 3.6 / 0.42);
    const carrisHeaderMat = new THREE.MeshStandardMaterial({ map: carrisSignTex, emissiveMap: carrisSignTex, emissive: new THREE.Color(0xffd28a), emissiveIntensity: 0.35 });
    [[-36, 108.5], [28, 108.5], [96, 108.5]].forEach(([bx, bz]) => {
      const g = new THREE.Group();
      g.position.set(bx, 0.18, bz);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 1.78), ironMat); roof.position.y = 2.56; g.add(roof);
      const header = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.36), carrisHeaderMat);
      header.position.set(-0.2, 2.56, -0.90); header.rotation.y = Math.PI; g.add(header);
      // Postes estruturais completos (esquerda frente/trás, centro trás e apoio da caixa lateral direita!)
      [[-2.0, -0.78], [-2.0, 0.76], [0.0, 0.76]].forEach(([px2, pz2]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.54, 0.09), ironMat);
        post.position.set(px2, 1.27, pz2); g.add(post);
      });
      const back = new THREE.Mesh(new THREE.BoxGeometry(3.96, 2.38, 0.06), glassMat); back.position.set(-0.02, 1.26, 0.76); g.add(back);
      const adBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.52, 1.50), ironMat); adBox.position.set(2.0, 1.26, 0); g.add(adBox);
      const adGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.75), adMat); adGlow.position.set(2.13, 1.28, 0); adGlow.rotation.y = Math.PI / 2; g.add(adGlow);
      const adGlowIn = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.75), adMat); adGlowIn.position.set(1.87, 1.28, 0); adGlowIn.rotation.y = -Math.PI / 2; g.add(adGlowIn);
      // Banco de madeira com 2 pés metálicos apoiados no passeio!
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.48), woodMat); bench.position.set(-0.35, 0.48, 0.42); g.add(bench);
      [-1.35, 0.65].forEach(lx => {
        const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.42), ironMat);
        bLeg.position.set(lx, 0.24, 0.42); g.add(bLeg);
      });
      scene.add(g);
      addCollider(bx - 2.1, bx + 2.1, bz - 0.9, bz + 0.9, 0, 2.7);
    });

    // Semáforos nos cruzamentos da Av. 24 de Julho com alto contraste real (lentes desligadas bem escuras!)
    const redOff = new THREE.MeshBasicMaterial({ color: 0x220808 }), redOn = new THREE.MeshBasicMaterial({ color: 0xff2b38 });
    const ambOff = new THREE.MeshBasicMaterial({ color: 0x201806 });
    const grnOn = new THREE.MeshBasicMaterial({ color: 0x22c55e }), grnOff = new THREE.MeshBasicMaterial({ color: 0x061a0c });
    [[-16, 80.5], [24, 80.5], [-16, 106.5], [24, 106.5]].forEach(([tx, tz], idx) => {
      if (ctx.propsFX) {
        const tl = ctx.propsFX.createModularTrafficLight({
          x: tx, y: 0.18, z: tz, ironMat, redOff, redOn, ambOff, grnOn, grnOff, phase: idx % 2
        });
        trafficLightGroups.push({ lR: tl.lR, lG: tl.lG, pole: tl.pole, phase: idx % 2, redOn, redOff, grnOn, grnOff });
      } else {
        const tg = new THREE.Group();
        tg.position.set(tx, 0.18, tz);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.8, 6), ironMat); pole.position.y = 2.4; tg.add(pole);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.96, 0.28), ironMat); box.position.set(0, 4.35, 0); tg.add(box);
        const lR = new THREE.Mesh(new THREE.CircleGeometry(0.10, 10), idx % 2 === 0 ? redOn : redOff);
        const lA = new THREE.Mesh(new THREE.CircleGeometry(0.10, 10), ambOff);
        const lG = new THREE.Mesh(new THREE.CircleGeometry(0.10, 10), idx % 2 === 0 ? grnOff : grnOn);
        [lR, lA, lG].forEach((lm, li) => { lm.position.set(0, 4.62 - li * 0.27, 0.15); tg.add(lm); });
        scene.add(tg);
        trafficLightGroups.push({ lR, lG, phase: idx % 2, redOn, redOff, grnOn, grnOff });
      }
    });

    // Bancos ribeirinhos, cabeços de amarração em ferro e escadaria de pedra junto ao Tejo (z = 122..132)
    [-90, -54, -28, 12, 46, 82].forEach(bx => {
      const bg = new THREE.Group();
      bg.position.set(bx, 0.18, 123.5);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.52), woodMat); seat.position.y = 0.46; bg.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.07), woodMat); back.position.set(0, 0.72, -0.22); back.rotation.x = -0.16; bg.add(back);
      [-0.78, 0.78].forEach(lx => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.48), ironMat); leg.position.set(lx, 0.23, 0); bg.add(leg); });
      scene.add(bg);
    });
    [-110, -76, -42, -8, 26, 60, 94, 124].forEach(cx => {
      const boll = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.56, 10), ironMat); boll.position.set(cx, 0.28, 130.6); scene.add(boll);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.24, 0.12, 10), ironMat); cap.position.set(cx, 0.58, 130.6); scene.add(cap);
    });
    for (let st = 0; st < 5; st++) {
      makeBox(14.0, 0.35, 0.9, stoneMat, 12, -0.18 - st * 0.35, 132.2 + st * 0.85, false);
    }
    [4.8, 19.2].forEach(cx => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 3.4, 12), stoneMat); col.position.set(cx, 1.5, 132.4); scene.add(col);
    });

    // D. CACILHEIRO LARANJA ILUMINADO NO RIO TEJO (proa/popa afiladas, chaminé e vigias iluminadas!)
    cacilheiroGroup = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xd96b1f, roughness: 0.52, metalness: 0.25 });
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.45 });
    const winGlow = new THREE.MeshBasicMaterial({ color: 0xffe09e });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(19.0, 2.2, 6.6), hullMat); hull.position.y = 0.6; cacilheiroGroup.add(hull);
    // Proa e popa afiladas características dos Cacilheiros de Lisboa
    [-1, 1].forEach(dir => {
      const prow = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 3.2, 2.2, 4), hullMat);
      prow.rotation.y = Math.PI / 4;
      prow.scale.set(1.35, 1.0, 1.0);
      prow.position.set(dir * 10.6, 0.6, 0);
      cacilheiroGroup.add(prow);
    });
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(15.5, 2.3, 5.5), cabinMat); cabin.position.y = 2.75; cacilheiroGroup.add(cabin);
    const br = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.55, 4.2), cabinMat); br.position.set(0, 4.55, 0); cacilheiroGroup.add(br);
    const brWin = new THREE.Mesh(new THREE.BoxGeometry(4.72, 0.55, 4.32), winGlow); brWin.position.set(0, 4.72, 0); cacilheiroGroup.add(brWin);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 3.2, 6), ironMat); mast.position.set(0, 6.8, 0); cacilheiroGroup.add(mast);
    const mastLight = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), winGlow); mastLight.position.set(0, 8.4, 0); cacilheiroGroup.add(mastLight);
    [-2.80, 2.80].forEach(wz => {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 0.80), winGlow);
      strip.position.set(0, 2.82, wz);
      if (wz < 0) strip.rotation.y = Math.PI;
      cacilheiroGroup.add(strip);
    });
    const navG = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e })); navG.position.set(11.6, 2.1, 2.8); cacilheiroGroup.add(navG);
    const navR = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 })); navR.position.set(11.6, 2.1, -2.8); cacilheiroGroup.add(navR);
    cacilheiroGroup.position.set(18, -1.9, 178);
    scene.add(cacilheiroGroup);

    // E. HORIZONTE DO TEJO: PONTE 25 DE ABRIL CONTÍNUA (780m, CABOS CATENÁRIOS + PENDURAIS + VIADUTO) + MARGEM SUL + CRISTO REI!
    const bridgeRed = new THREE.MeshStandardMaterial({ color: 0x942c24, emissive: 0x3b0c0a, emissiveIntensity: 0.36, metalness: 0.50, roughness: 0.46, fog: true });
    const bridgeCableMat = new THREE.MeshStandardMaterial({ color: 0xab382e, emissive: 0x2e0908, emissiveIntensity: 0.30, metalness: 0.55, roughness: 0.42, fog: true });
    const pierStoneMat = new THREE.MeshStandardMaterial({ color: 0x3f434a, roughness: 0.90, fog: true });
    const brGroup = new THREE.Group();
    brGroup.position.set(-125, 0, 285);
    brGroup.rotation.y = 0.36;
    // Tabuleiro contínuo de 780m que entra suavemente na margem Norte e Sul (ZERO ponte cortada no ar!)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(11.2, 2.4, 780), bridgeRed);
    deck.position.set(0, 14.5, 0);
    brGroup.add(deck);
    // Pilares de betão dos viadutos de acesso + maciços de amarração dos cabos catenários em z = ±227!
    [-330, -265, -200, -145, 145, 200, 265, 330].forEach(pz => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(6.8, 19, 3.2), pierStoneMat);
      pier.position.set(0, 4.5, pz);
      brGroup.add(pier);
    });
    [-227, 227].forEach(az => {
      const anchor = new THREE.Mesh(new THREE.BoxGeometry(15.2, 22, 8.5), pierStoneMat);
      anchor.position.set(0, 6.8, az);
      brGroup.add(anchor);
    });
    // Cordão contínuo de luzes de vapor de sódio ao longo de todo o tabuleiro
    const deckLightMat = new THREE.MeshBasicMaterial({ color: 0xffc470 });
    for (let bz = -360; bz <= 360; bz += 20) {
      const dl = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 6), deckLightMat);
      dl.position.set(0, 16.5, bz); brGroup.add(dl);
    }
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
    animatedBeaconMats.push(beaconMat);
    const haloTex = getDiffuseHaloTex();
    const bHaloMat = new THREE.SpriteMaterial({ map: haloTex, color: 0xff2233, transparent: true, opacity: 0.78, depthWrite: false, blending: THREE.AdditiveBlending });
    const towerZ = 82;
    const towerTopY = 56;
    [-towerZ, towerZ].forEach(tz => {
      [-6.5, 6.5].forEach(tx => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(2.3, 62, 2.3), bridgeRed); leg.position.set(tx, 27, tz); brGroup.add(leg);
        const bc = new THREE.Mesh(new THREE.SphereGeometry(0.68, 8, 8), beaconMat); bc.position.set(tx, towerTopY + 2, tz); brGroup.add(bc);
        const sp = new THREE.Sprite(bHaloMat); sp.position.set(tx, towerTopY + 2, tz); sp.scale.set(6, 6, 1); brGroup.add(sp);
      });
      [21, 34, 46, 55].forEach(ty => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(14.4, 1.7, 1.7), bridgeRed); bar.position.set(0, ty, tz); brGroup.add(bar);
      });
    });
    // Cabos principais catenários + cabos verticais pendurais nos 2 lados da Ponte 25 de Abril!
    const cableYAtZ = (z) => {
      if (Math.abs(z) <= towerZ) {
        const u = z / towerZ; // -1..+1
        return 19.5 + (towerTopY - 19.5) * u * u;
      }
      const distOut = Math.min(1, (Math.abs(z) - towerZ) / 145);
      return towerTopY - (towerTopY - 15.2) * Math.pow(distOut, 0.82);
    };
    const addCableSeg = (x, y0, z0, y1, z1) => {
      const dz = z1 - z0, dy = y1 - y0;
      const segLen = Math.hypot(dz, dy);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, segLen + 0.3), bridgeCableMat);
      seg.position.set(x, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
      seg.rotation.x = -Math.atan2(dy, dz);
      brGroup.add(seg);
    };
    [-6.2, 6.2].forEach(cx => {
      const zMin = -227, zMax = 227, stepZ = 14;
      for (let z = zMin; z < zMax; z += stepZ) {
        const zNext = Math.min(zMax, z + stepZ);
        const y0 = cableYAtZ(z), y1 = cableYAtZ(zNext);
        addCableSeg(cx, y0, z, y1, zNext);
        // Cabo vertical pendural ligando o cabo catenário ao tabuleiro!
        const suspH = Math.max(0.8, y0 - 15.2);
        if (Math.abs(Math.abs(z) - towerZ) > 6 && suspH > 1.8) {
          const susp = new THREE.Mesh(new THREE.BoxGeometry(0.22, suspH, 0.22), bridgeCableMat);
          susp.position.set(cx, 15.2 + suspH * 0.5, z);
          brGroup.add(susp);
        }
      }
    });
    scene.add(brGroup);

    // Encosta orgânica suave da Margem Sul (Almada) com luzes ribeirinhas âmbar de Cacilhas + Cristo Rei iluminado!
    const crMat = new THREE.MeshStandardMaterial({ color: 0xede6d8, emissive: 0xffd28a, emissiveIntensity: 0.58, roughness: 0.65 });
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x161d24, roughness: 0.96 });
    const crGroup = new THREE.Group();
    crGroup.position.set(-45, 0, 415);
    [
      { x: -160, y: -2, z: 25, rx: 145, ry: 22, rz: 70 },
      { x: 0,    y: -1, z: 0,  rx: 155, ry: 27, rz: 72 },
      { x: 155,  y: -2, z: 20, rx: 140, ry: 20, rz: 68 }
    ].forEach(m => {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hillMat);
      mound.scale.set(m.rx, m.ry, m.rz);
      mound.position.set(m.x, m.y, m.z);
      crGroup.add(mound);
    });
    // Luzes quentes âmbar das casas na orla baixa de Cacilhas (baixas junto à água — nunca parecem estrelas!)
    const coastLightMat = new THREE.MeshBasicMaterial({ color: 0xff9a3c });
    for (let cx = -210; cx <= 210; cx += 16) {
      const cl = new THREE.Mesh(new THREE.SphereGeometry(0.36, 5, 5), coastLightMat);
      cl.position.set(cx, 0.6 + ((Math.abs(cx) * 5) % 2.2), -64 + Math.sin(cx * 0.03) * 8);
      crGroup.add(cl);
    }
    [[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]].forEach(([cx, cz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.8, 28, 1.8), crMat); leg.position.set(cx, 38, cz); crGroup.add(leg);
    });
    const plat = new THREE.Mesh(new THREE.BoxGeometry(9.0, 2.4, 9.0), crMat); plat.position.y = 53; crGroup.add(plat);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.9, 13, 10), crMat); body.position.y = 60; crGroup.add(body);
    const arms = new THREE.Mesh(new THREE.BoxGeometry(13.0, 1.6, 1.4), crMat); arms.position.y = 64; crGroup.add(arms);
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 10), crMat); head.position.y = 68; crGroup.add(head);
    scene.add(crGroup);
  }

  // ---------- 5. PARQUE DE ESTACIONAMENTO DO CAIS DO SODRÉ (x = -54..-22, z = 54..82 · 11 LUGARES!) ----------
  function buildParkingLotCais(ctx) {
    const { THREE, scene, makePBR, makeBox, addCollider, getDiffuseHaloTex, PBR_BASE } = ctx;

    const lotAsph = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 6, 5, {
      color: 0xa6acb6, roughness: 0.72, metalness: 0.10
    });
    const wallStone = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 8, 1, {
      color: 0x7a7670, roughness: 0.90
    });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1b1e25, metalness: 0.76, roughness: 0.34 });
    const whitePaint = new THREE.MeshBasicMaterial({ color: 0xe6eaf0 });
    const yellowPaint = new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.65 });
    const curbStopMat = new THREE.MeshStandardMaterial({ color: 0xd9a81e, roughness: 0.72 });

    // 1. Tapete de asfalto do parque (y = 0.055, unido sem degrau à Av. 24 de Julho em z = 82!)
    const lotPad = new THREE.Mesh(new THREE.PlaneGeometry(32.4, 28.4), lotAsph);
    lotPad.rotation.x = -Math.PI / 2;
    lotPad.position.set(-38.0, 0.055, 68.0);
    lotPad.receiveShadow = true;
    scene.add(lotPad);

    // 2. Marcações pintadas + batentes de roda em betão amarelo nos 11 lugares!
    const drawBay = (bx, zFront, zBack, stopZ) => {
      const len = Math.abs(zBack - zFront);
      const midZ = (zFront + zBack) * 0.5;
      [-2.0, 2.0].forEach(dx => {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, len), whitePaint);
        line.rotation.x = -Math.PI / 2;
        line.position.set(bx + dx, 0.072, midZ);
        scene.add(line);
      });
      const backLine = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.14), whitePaint);
      backLine.rotation.x = -Math.PI / 2;
      backLine.position.set(bx, 0.072, zBack);
      scene.add(backLine);
      // Batente de roda amarelo discreto (sem colisor bloqueante — carros encostam com suavidade!)
      const stop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.22), curbStopMat);
      stop.position.set(bx, 0.11, stopZ);
      scene.add(stop);
    };

    // Fila Norte (7 lugares: x = -50..-26, z = 55.2..61.0)
    for (let bx = -50; bx <= -26; bx += 4) drawBay(bx, 61.0, 55.2, 55.7);
    // Fila Sul-Oeste (2 lugares: x = -50, -46, z = 72.4..78.2)
    [-50, -46].forEach(bx => drawBay(bx, 72.4, 78.2, 77.7));
    // Fila Sul-Este (2 lugares: x = -30, -26, z = 72.4..78.2)
    [-30, -26].forEach(bx => drawBay(bx, 72.4, 78.2, 77.7));

    // Setas de sentido no pavimento (Entrada à direita x=-35.2, Saída à esquerda x=-40.8)
    const addFloorArrow = (ax, az, rotY) => {
      const ag = new THREE.Group();
      const stem = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 2.0), yellowPaint);
      stem.rotation.x = -Math.PI / 2; ag.add(stem);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.95, 3), yellowPaint);
      head.rotation.x = -Math.PI / 2; head.position.set(0, 0.01, -1.25); ag.add(head);
      ag.position.set(ax, 0.074, az);
      ag.rotation.y = rotY;
      scene.add(ag);
    };
    addFloorArrow(-35.2, 76.0, 0);        // Entrada para Norte (-Z)
    addFloorArrow(-40.8, 76.0, Math.PI);  // Saída para Sul (+Z)

    // 3. Muretes perimetrais baixos em pedra lisboeta (com abertura pedonal Este para Pink Street e portão Sul 11m!)
    makeBox(32.8, 0.86, 0.55, wallStone, -38.0, 0.43, 54.0, true, "Murete Parque Norte");
    makeBox(0.55, 0.86, 25.8, wallStone, -54.0, 0.43, 66.8, true, "Murete Parque Oeste");
    // Murete Este dividido com passagem pedonal ampla (z = 63.4..68.8) direta para Travessa do Corpo Santo / Pink Street!
    makeBox(0.55, 0.86, 9.4,  wallStone, -22.0, 0.43, 58.7, true, "Murete Parque Este Norte");
    makeBox(0.55, 0.86, 10.6, wallStone, -22.0, 0.43, 74.1, true, "Murete Parque Este Sul");
    // 2 Pilaretes pedonais na saída Este (deixam passar NPCs/Nero mas mantêm carros dentro!)
    [64.7, 67.5].forEach(pz => {
      const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 0.82, 8), ironMat);
      bol.position.set(-22.0, 0.45, pz); scene.add(bol);
    });
    // Murete Sul dividido pela entrada/saída de 11m (x = -43.5..-32.5)
    makeBox(10.5, 0.86, 0.55, wallStone, -48.75, 0.43, 79.4, true, "Murete Parque Sul Oeste");
    makeBox(10.5, 0.86, 0.55, wallStone, -27.25, 0.43, 79.4, true, "Murete Parque Sul Este");

    // 4. Ilha central de controlo + Cancelas automáticas animadas (Entrada x=-35.2, Saída x=-40.8)
    makeBox(1.1, 0.24, 2.6, wallStone, -38.0, 0.14, 79.2, true, "Ilha Cancela Parque");
    const boothMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.45, metalness: 0.35 });
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.28, 0.68), boothMat);
    kiosk.position.set(-38.0, 0.86, 79.2); scene.add(kiosk);
    const ledGreen = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.72), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    ledGreen.position.set(-38.0, 1.32, 79.2); scene.add(ledGreen);

    const buildBarrierArm = (px, dirX) => {
      // Tambor metálico articulado diretamente acoplado na lateral da cabine de controlo (ZERO braço a flutuar!)
      const hubDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 10), ironMat);
      hubDrum.rotation.z = Math.PI / 2;
      hubDrum.position.set(px, 1.00, 79.2);
      scene.add(hubDrum);
      const pivot = new THREE.Group();
      pivot.position.set(px, 1.00, 79.2);
      const armLen = 3.85;
      const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
      const whtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
      for (let s = 0; s < 6; s++) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(armLen / 6, 0.08, 0.08), s % 2 === 0 ? redMat : whtMat);
        seg.position.set(dirX * ((s + 0.5) * (armLen / 6)), 0, 0);
        pivot.add(seg);
      }
      scene.add(pivot);
      return pivot;
    };
    parkingBarriers.entryPivot = buildBarrierArm(-37.66,  1); // Sai diretamente da face Este da cabine!
    parkingBarriers.exitPivot  = buildBarrierArm(-38.34, -1); // Sai diretamente da face Oeste da cabine!

    // 5. Sinal luminoso azul português "P · PARQUE CAIS DO SODRÉ" visível da Av. 24 de Julho!
    const pPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.4, 8), ironMat);
    pPole.position.set(-31.6, 2.2, 79.6); scene.add(pPole);
    const pCv = document.createElement("canvas");
    pCv.width = 256; pCv.height = 320;
    const pCtx = pCv.getContext("2d");
    pCtx.fillStyle = "#104c9c"; pCtx.fillRect(0, 0, 256, 320);
    pCtx.strokeStyle = "#ffffff"; pCtx.lineWidth = 12; pCtx.strokeRect(10, 10, 236, 300);
    pCtx.fillStyle = "#ffffff"; pCtx.textAlign = "center"; pCtx.textBaseline = "middle";
    pCtx.font = "700 175px Helvetica, Arial, sans-serif"; pCtx.fillText("P", 128, 128);
    pCtx.font = "700 24px Helvetica, Arial, sans-serif"; pCtx.fillText("CAIS DO SODRÉ", 128, 248);
    pCtx.fillStyle = "#93c5fd"; pCtx.font = "600 19px Helvetica, Arial, sans-serif"; pCtx.fillText("PARQUE 24H", 128, 282);
    const pTex = new THREE.CanvasTexture(pCv); pTex.encoding = THREE.sRGBEncoding;
    const pMat = new THREE.MeshStandardMaterial({ map: pTex, emissiveMap: pTex, emissive: new THREE.Color(0x60a5fa), emissiveIntensity: 0.65 });
    const pBox = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.80, 0.18), pMat);
    pBox.position.set(-31.6, 4.35, 79.6); scene.add(pBox);

    // 6. 4 Postes de iluminação quente do Parque de Estacionamento (destrutíveis progressivamente por partes!)
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf9e });
    const haloTex = getDiffuseHaloTex();
    const parkHaloMat = new THREE.SpriteMaterial({ map: haloTex, color: 0xffc675, transparent: true, opacity: 0.36, depthWrite: false, blending: THREE.AdditiveBlending });
    [[-53.0, 54.8], [-23.0, 54.8], [-53.0, 78.6], [-23.0, 78.6]].forEach(([lx, lz], i) => {
      if (ctx.propsFX) {
        ctx.propsFX.createModularLampPost({
          x: lx, y: 0.05, z: lz,
          height: 6.2,
          armDirX: 0,
          poleMat: ironMat,
          bulbMat,
          haloMat: parkHaloMat,
          withPointLight: (i === 0 || i === 3),
          lightColor: 0xffbe6b,
          lightIntensity: 1.75,
          glareColor: 0xffc675,
          haloScale: 3.2,
          streakWidth: 5.8,
          streakHeight: 1.35
        });
      } else {
        const pg = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 6.2, 8), ironMat);
        pole.position.y = 3.1; pg.add(pole);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.32), bulbMat);
        lamp.position.set(0, 6.22, 0); pg.add(lamp);
        pg.position.set(lx, 0.05, lz);
        scene.add(pg);
      }
    });
  }

  function update(dt, elapsed, vehicles = []) {
    const pulse = (Math.sin(elapsed * 2.8) > 0.15) ? 0xff2233 : 0x4a0b10;
    for (let i = 0; i < animatedBeaconMats.length; i++) animatedBeaconMats[i].color.setHex(pulse);

    const glow = 0.8 + Math.sin(elapsed * 7.5) * 0.15;
    for (let i = 0; i < heaterGlowMats.length; i++) heaterGlowMats[i].color.setRGB(glow, glow * 0.45, glow * 0.12);

    if (cacilheiroGroup) {
      const x = Math.sin(elapsed * 0.036) * 210;
      cacilheiroGroup.position.x = x;
      cacilheiroGroup.position.y = -2.0 + Math.sin(elapsed * 1.6) * 0.08;
      cacilheiroGroup.rotation.y = Math.cos(elapsed * 0.036) >= 0 ? 0 : Math.PI;
    }
    const phaseNow = Math.floor(elapsed / 14) % 2;
    for (let i = 0; i < trafficLightGroups.length; i++) {
      const t = trafficLightGroups[i];
      if (t.pole && t.pole.headDetached) continue;
      const green = (t.phase === phaseNow);
      t.lG.material = green ? t.grnOn : t.grnOff;
      t.lR.material = green ? t.redOff : t.redOn;
    }

    // Cancelas automáticas do Parque de Estacionamento (abrem suavemente quando qualquer carro se aproxima!)
    if (parkingBarriers.entryPivot && parkingBarriers.exitPivot) {
      let openEntry = false, openExit = false;
      for (let i = 0; i < vehicles.length; i++) {
        const vp = vehicles[i].pos;
        if (!vp) continue;
        if (Math.hypot(vp.x - (-35.2), vp.z - 79.2) < 9.5) openEntry = true;
        if (Math.hypot(vp.x - (-40.8), vp.z - 79.2) < 9.5) openExit = true;
      }
      parkingBarriers.entryAmt += ((openEntry ? 1 : 0) - parkingBarriers.entryAmt) * Math.min(1, dt * 5.2);
      parkingBarriers.exitAmt  += ((openExit  ? 1 : 0) - parkingBarriers.exitAmt)  * Math.min(1, dt * 5.2);
      parkingBarriers.entryPivot.rotation.z =  parkingBarriers.entryAmt * 1.38;
      parkingBarriers.exitPivot.rotation.z  = -parkingBarriers.exitAmt  * 1.38;
    }
  }

  function buildStatic(ctx) {
    buildRichStoryInteriors(ctx);
    buildWaterfrontPlazaAndRiverHorizon(ctx);
    buildParkingLotCais(ctx);
  }

  function buildFromOSM(ctx, acceptedBuildings, venuesList) {
    buildOSMArchitecturalDetails(ctx, acceptedBuildings);
    buildPinkStreetAtmosphereAndSigns(ctx, venuesList, acceptedBuildings);
  }

  function getTrafficLightPhase(elapsed) {
    return Math.floor(elapsed / 14) % 2;
  }

  return { buildStatic, buildFromOSM, update, getTrafficLightPhase };
})();
