/* ============================================================================
   LISBOA DETAILS — PORMENOR ARQUITETÓNICO, MOBILIÁRIO URBANO, INTERIORES & TEJO
   Módulo dedicado ao Mapa Exclusivo da História de Lisboa:
     • Varandas 3D em ferro forjado, cornijas, frisos, beirados terracota e portas
       de madeira reais em InstancedMesh (alta performance em todos os 598 edifícios)
     • Quarteirões contínuos de transição (Saldanha <-> Bairro Alto <-> Pink Street)
     • Monumento ao Duque de Saldanha esculpido + Quiosque + Paragens + Semáforos
     • Interiores ricos: 1.º Direito, Music Box, Elecuente, Garagem, Tasca de Fado,
       Taberna da República, Café Saldanha e Clube Pink Street
     • Guarda-chuvas 3D de 8 gomos + grinaldas catenárias + letreiros legíveis reais
     • Ponte 25 de Abril com treliça inferior em X, luzes aeronáuticas, Cais do Sodré,
       Cacilheiro animado sobre o Rio Tejo e Santuário de Cristo Rei na Margem Sul
   ============================================================================ */
window.LisboaDetails = (() => {
  "use strict";

  let animatedBeaconMats = [];
  let cacilheiroGroup = null;
  let pinkClubDancers = [];
  let trafficLightGroups = [];

  // Gera placa/letreiro iluminado de alta qualidade com proporção exata ao plano 3D (ZERO esticamento!)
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
    const clean = String(name || "Lisboa").slice(0, 26);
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
      ctx.font = '600 22px Helvetica, Arial, sans-serif';
      ctx.fillText(subtitle.toUpperCase(), cw / 2, ch * 0.74);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // ---------- 1. DETALHES ARQUITETÓNICOS 3D EM TODOS OS 598 EDIFÍCIOS OSM (INSTANCEDMESH) ----------
  function buildOSMArchitecturalDetails(ctx, acceptedBuildings) {
    const { THREE, scene, makePBR, loadImgTex, TEX_BASE, PBR_BASE } = ctx;
    if (!acceptedBuildings || acceptedBuildings.length === 0) return;

    const stoneMat = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 2, 1, { color: 0xa9a193, roughness: 0.86 });
    const eaveMat = makePBR(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 2, 1, { color: 0xb57c66, roughness: 0.88 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, metalness: 0.72, roughness: 0.38 });
    const doorMat = makePBR(TEX_BASE + "wood_door.png", TEX_BASE + "wood_door_normal.png", 1, 1, { roughness: 0.65 });
    const warmLampMat = new THREE.MeshBasicMaterial({ color: 0xffd188 });

    const stoneTrims = [];
    const roofEaves = [];
    const balconySlabs = [];
    const ironPieces = [];
    const woodDoors = [];
    const wallLampBulbs = [];

    const dummy = new THREE.Object3D();
    const pushM = (arr, x, y, z, sx, sy, sz, ry = 0, rx = 0) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      arr.push(dummy.matrix.clone());
    };

    // Determinar orientação CW/CCW de cada ring para projetar sempre PARA FORA do prédio
    for (let bi = 0; bi < acceptedBuildings.length; bi++) {
      const b = acceptedBuildings[bi];
      const ring = b.ring;
      if (!ring || ring.length < 3) continue;

      let area2 = 0;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], c = ring[(i + 1) % ring.length];
        area2 += (a[0] * c[1] - c[0] * a[1]);
      }
      // Em coordenadas (x, z), se area2 > 0 (CW visto de +Y), normal exterior de (dx, dz) é (dz, -dx); se < 0, é (-dz, dx)
      const outSign = area2 >= 0 ? 1 : -1;
      const gy = b.groundY;
      const h = b.height;
      const floors = Math.min(5, Math.max(1, Math.floor(h / 3.3)));
      const isDense = (b.district === "bairro_alto" || b.district === "pink_street");

      for (let ei = 0; ei < ring.length; ei++) {
        const p0 = ring[ei], p1 = ring[(ei + 1) % ring.length];
        const ax = b.x + p0[0], az = b.z + p0[1];
        const bx = b.x + p1[0], bz = b.z + p1[1];
        const dx = bx - ax, dz = bz - az;
        const len = Math.hypot(dx, dz);
        if (len < 3.2) continue;

        const tx = dx / len, tz = dz / len;
        const nx = outSign * tz, nz = outSign * (-tx);
        const yaw = Math.atan2(nx, nz);
        const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;

        // Soco de pedra no rés-do-chão + friso elegante do 1.º piso (3.96m, SEM sobressair nas esquinas!) + cornija + beirado terracota
        const trimLen = Math.max(0.5, len - 0.08);
        pushM(stoneTrims, mx + nx * 0.05, gy + 0.32, mz + nz * 0.05, trimLen, 0.64, 0.12, yaw);
        if (h > 7.2) pushM(stoneTrims, mx + nx * 0.06, gy + 3.96, mz + nz * 0.06, trimLen, 0.14, 0.14, yaw);
        pushM(stoneTrims, mx + nx * 0.10, gy + h - 0.12, mz + nz * 0.10, trimLen, 0.24, 0.26, yaw);
        pushM(roofEaves, mx + nx * 0.20, gy + h + 0.14, mz + nz * 0.20, len + 0.14, 0.18, 0.68, yaw, 0.22);

        // Porta de madeira tradicional lisboeta na frente de arestas médias/longas
        if (len >= 5.0 && ((bi + ei) % 2 === 0)) {
          pushM(woodDoors, mx + nx * 0.06, gy + 1.20, mz + nz * 0.06, 1.32, 2.36, 0.12, yaw);
          pushM(stoneTrims, mx + nx * 0.09, gy + 2.44, mz + nz * 0.09, 1.56, 0.16, 0.16, yaw); // verga de pedra
        }

        // Varandas 3D lisboetas em ferro forjado a partir de y = +4.12m (80cm acima dos letreiros de bares — ZERO sobreposição!)
        const hasBalcony = (floors >= 2 && len >= 5.2 && ((bi * 3 + ei) % (isDense ? 2 : 3) === 0));
        if (hasBalcony) {
          const balcCols = Math.min(3, Math.floor(len / 5.4));
          for (let c = 0; c < balcCols; c++) {
            const frac = (c + 0.5) / balcCols;
            const cx = ax + dx * frac, cz = az + dz * frac;
            for (let fl = 0; fl < Math.min(2, floors - 1); fl++) {
              const fy = gy + 4.12 + fl * 3.25;
              if (fy + 1.4 > gy + h) continue;
              const bw = 1.98, bd = 0.72;
              pushM(balconySlabs, cx + nx * (bd * 0.5), fy, cz + nz * (bd * 0.5), bw, 0.13, bd, yaw);
              pushM(ironPieces, cx + nx * (bd - 0.05), fy + 0.94, cz + nz * (bd - 0.05), bw, 0.055, 0.055, yaw);
              pushM(ironPieces, cx + nx * (bd - 0.05), fy + 0.50, cz + nz * (bd - 0.05), bw, 0.038, 0.038, yaw);
              for (const side of [-1, 1]) {
                const sx = cx + tx * (side * (bw * 0.48)), sz = cz + tz * (side * (bw * 0.48));
                pushM(ironPieces, sx + nx * (bd * 0.5), fy + 0.94, sz + nz * (bd * 0.5), 0.055, 0.055, bd, yaw);
                pushM(ironPieces, sx + nx * (bd - 0.05), fy + 0.48, sz + nz * (bd - 0.05), 0.048, 0.90, 0.048, yaw);
                pushM(ironPieces, sx + nx * (bd * 0.34), fy - 0.28, sz + nz * (bd * 0.34), 0.06, 0.06, 0.72, yaw, -0.68);
              }
              pushM(ironPieces, cx + nx * (bd - 0.05), fy + 0.48, cz + nz * (bd - 0.05), 0.042, 0.90, 0.042, yaw);
            }
          }
        }

        // Lanternas de consola presas à fachada (só nas arestas sem varanda no centro -> ZERO sobreposição!)
        if (isDense && !hasBalcony && len >= 5.5 && ((bi + ei) % 2 === 0)) {
          const ly = gy + 4.45;
          pushM(ironPieces, mx + nx * 0.35, ly, mz + nz * 0.35, 0.065, 0.065, 0.72, yaw);
          pushM(ironPieces, mx + nx * 0.24, ly - 0.20, mz + nz * 0.24, 0.055, 0.055, 0.52, yaw, -0.72);
          pushM(wallLampBulbs, mx + nx * 0.68, ly - 0.16, mz + nz * 0.68, 0.22, 0.32, 0.22, yaw);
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
    buildInst(wallLampBulbs, new THREE.CylinderGeometry(0.42, 0.28, 1, 6), warmLampMat);
  }

  // ---------- 2. QUARTEIRÕES DE TRANSIÇÃO CONTÍNUOS (SALDANHA <-> BAIRRO ALTO <-> PINK STREET) ----------
  function buildTransitionQuarters(ctx) {
    const { THREE, scene, makePBR, makeBox, addCollider, getTerrainBaseNoBridge, TEX_BASE, PBR_BASE } = ctx;
    const facades = [0, 1, 2, 3].map(st =>
      makePBR(TEX_BASE + `facade_${st}.png`, TEX_BASE + `facade_${st}_normal.png`, 3, 2, {
        emissiveMap: TEX_BASE + `facade_${st}_emission.png`, emissiveColor: 0xffc876, emissiveIntensity: 0.72
      })
    );
    const roofMat = makePBR(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 3, 3, { roughness: 0.9 });
    const stoneWallMat = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 6, 2, { color: 0x76726a, roughness: 0.9 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1d2028, metalness: 0.72, roughness: 0.36 });
    const woodDark = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 2, 2, { color: 0x4b2f1d, roughness: 0.58 });
    const awningMat = new THREE.MeshStandardMaterial({ color: 0x692028, roughness: 0.85 });

    const placeLisbonBlock = (x, z, w, d, h, stIdx, label) => {
      const gyMin = Math.min(getTerrainBaseNoBridge(z - d * 0.5), getTerrainBaseNoBridge(z + d * 0.5));
      const gyMax = Math.max(getTerrainBaseNoBridge(z - d * 0.5), getTerrainBaseNoBridge(z + d * 0.5));
      const baseH = (gyMax - gyMin) + 1.4; // Soco de pedra enterrado na encosta -> ZERO flutuação!
      makeBox(w + 0.25, baseH, d + 0.25, stoneWallMat, x, gyMin + baseH * 0.5 - 0.5, z, false);
      makeBox(w, h, d, facades[stIdx % 4], x, gyMax + h * 0.5 - 0.1, z, true, label, true);
      makeBox(w + 0.6, 0.55, d + 0.6, roofMat, x, gyMax + h + 0.15, z, false);
    };

    // Transição 1 — Fim do Saldanha & Subida para o Bairro Alto (z = 180..280, respeitando Av. da República, Av. 225 e portais -15/+67!)
    const transSaldanhaBA = [
      // Faixa Sul do Saldanha (z = 192, y = 0)
      { x: -130, z: 194, w: 32, d: 24, h: 18, s: 0 }, { x: -86, z: 194, w: 34, d: 24, h: 21, s: 1 },
      { x: -46,  z: 194, w: 28, d: 22, h: 16, s: 2 }, { x: 46,  z: 194, w: 28, d: 22, h: 19, s: 3 },
      { x: 88,   z: 194, w: 34, d: 24, h: 22, s: 0 }, { x: 132, z: 194, w: 32, d: 24, h: 17, s: 1 },
      // Encosta da Subida para o Bairro Alto (z = 258, escalonados na rampa!)
      { x: -132, z: 258, w: 30, d: 26, h: 15, s: 2 }, { x: -92, z: 258, w: 32, d: 26, h: 16, s: 3 },
      { x: -50,  z: 258, w: 28, d: 24, h: 14, s: 0 },
      { x: 24,   z: 256, w: 32, d: 22, h: 14, s: 1 }, // entre portal -15 e portal +67
      { x: 108,  z: 258, w: 30, d: 26, h: 16, s: 2 }, { x: 142, z: 258, w: 24, d: 26, h: 15, s: 3 }
    ];
    transSaldanhaBA.forEach((b, i) => placeLisbonBlock(b.x, b.z, b.w, b.d, b.h, b.s, `Quarteirão Calçada ${i + 1}`));

    // Transição 2 — Encosta do Bairro Alto -> Descida para Pink Street / Cais do Sodré (z = 576..680)
    // Mantém livre o corredor de visão em frente ao Miradouro (+42..+74) para se ver o Tejo e a Ponte 25 de Abril!
    const transBAPink = [
      // Encosta alta (z = 588)
      { x: -138, z: 588, w: 28, d: 22, h: 13, s: 1 }, { x: -62, z: 590, w: 30, d: 20, h: 12, s: 2 },
      { x: 16,   z: 590, w: 28, d: 20, h: 12, s: 3 }, { x: 112, z: 588, w: 30, d: 22, h: 14, s: 0 },
      { x: 144,  z: 588, w: 22, d: 22, h: 13, s: 1 },
      // Chegada à Pink Street / Cais do Sodré (z = 660, y = 0)
      { x: -136, z: 660, w: 32, d: 26, h: 14, s: 3 }, { x: -94, z: 660, w: 32, d: 26, h: 15, s: 0 },
      { x: -52,  z: 660, w: 28, d: 24, h: 13, s: 1 }, { x: 20,  z: 660, w: 30, d: 24, h: 14, s: 2 },
      { x: 66,   z: 660, w: 32, d: 24, h: 15, s: 3 }, { x: 112, z: 660, w: 32, d: 26, h: 16, s: 0 },
      { x: 145,  z: 660, w: 22, d: 26, h: 14, s: 1 }
    ];
    transBAPink.forEach((b, i) => placeLisbonBlock(b.x, b.z, b.w, b.d, b.h, b.s, `Quarteirão Encosta ${i + 1}`));

    // Escadinhas lisboetas de pedra com corrimão em ferro a ligar o Miradouro do Bairro Alto à Av. de Transição (x = 76, z = 566..610)
    for (let s = 0; s < 22; s++) {
      const sz = 568 + s * 1.9;
      const sy = getTerrainBaseNoBridge(sz);
      makeBox(3.4, 0.28, 1.95, stoneWallMat, 76, sy + 0.08, sz, false);
    }
    makeBox(0.10, 1.0, 42, ironMat, 74.3, 5.2, 589, false);
    makeBox(0.10, 1.0, 42, ironMat, 77.7, 5.2, 589, false);

    // Enriquecer o Miradouro do Bairro Alto (x = 58, z = 562, y = 8m): canteiros, quiosque iluminado e vista Tejo
    const YBA = 8.0;
    const gardenMat = new THREE.MeshStandardMaterial({ color: 0x2a3b26, roughness: 0.94 });
    makeBox(5.0, 0.22, 4.2, stoneWallMat, 47.5, YBA + 0.14, 561, true);
    makeBox(4.4, 0.08, 3.6, gardenMat, 47.5, YBA + 0.28, 561, false);
    // Pequeno quiosque tradicional no Miradouro do Bairro Alto
    const kioskGreen = new THREE.MeshStandardMaterial({ color: 0x1e4d3b, roughness: 0.55, metalness: 0.25 });
    const kBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 2.5, 8), kioskGreen);
    kBase.position.set(69.5, YBA + 1.28, 560.5); scene.add(kBase);
    const kRoof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.25, 8), ironMat);
    kRoof.position.set(69.5, YBA + 3.12, 560.5); scene.add(kRoof);
    const kWin = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.95, 8), new THREE.MeshStandardMaterial({ color: 0xffe4b3, emissive: 0xffb35c, emissiveIntensity: 0.72 }));
    kWin.position.set(69.5, YBA + 1.78, 560.5); scene.add(kWin);
    addCollider(67.5, 71.5, 558.5, 562.5, YBA, YBA + 4);

    // Toldo com suportes e letreiro legível proporcional na Tasca de Fado (x = -54, z = 569, y = 8m)
    const fadoTex = makeVenueSignTexture(THREE, "A Tasca do Bairro", "Casa de Fado · Bairro Alto", "#23120e", "#f59e0b", "#fff8eb", 5.0 / 1.15);
    const fadoSign = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.15), new THREE.MeshStandardMaterial({ map: fadoTex, emissiveMap: fadoTex, emissive: new THREE.Color(0xffc978), emissiveIntensity: 0.52 }));
    fadoSign.position.set(-54, YBA + 3.85, 569.36); scene.add(fadoSign);
    makeBox(5.4, 0.12, 1.25, awningMat, -54, YBA + 3.12, 569.55, false);
    // 2 candeeiros pendentes quentes de taberna no teto interior de madeira da Tasca
    [-57.2, -50.8].forEach(lx => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), ironMat); cord.position.set(lx, YBA + 3.65, 562.5); scene.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0x3b2316, emissive: 0xffa84c, emissiveIntensity: 0.75 }));
      shade.position.set(lx, YBA + 3.15, 562.5); scene.add(shade);
    });
    // Pormenor interior da Tasca de Fado: toalhas vermelhas, cadeiras, prateleira de garrafas, palco & guitarra portuguesa!
    const clothRed = new THREE.MeshStandardMaterial({ color: 0x8c1c24, roughness: 0.9 });
    [-58.0, -54.0, -50.0].forEach(mx => {
      makeBox(1.20, 0.04, 1.20, clothRed, mx, YBA + 0.96, 563.5, false);
      [-0.85, 0.85].forEach(dx => makeBox(0.42, 0.48, 0.42, woodDark, mx + dx, YBA + 0.34, 563.5, false));
    });
    // Prateleira de garrafas iluminada atrás do balcão da Tasca
    makeBox(7.2, 1.6, 0.32, woodDark, -54, YBA + 1.85, 555.55, false);
    [0x22c55e, 0xd97706, 0xb91c1c, 0x38bdf8, 0xf59e0b].forEach((col, i) => {
      const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.34, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 }));
      bt.position.set(-56.8 + i * 1.4, YBA + 1.68, 555.72); scene.add(bt);
    });
    // Mini palco de fado com guitarra portuguesa em suporte
    makeBox(3.4, 0.26, 2.8, woodDark, -59.5, YBA + 0.24, 557.2, false);
    const guitBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0xc27b38, roughness: 0.42 }));
    guitBody.rotation.x = Math.PI / 2; guitBody.position.set(-59.5, YBA + 0.72, 556.8); scene.add(guitBody);
    const guitNeck = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.05), woodDark);
    guitNeck.position.set(-59.5, YBA + 1.18, 556.8); scene.add(guitNeck);
  }

  // ---------- 3. PRAÇA DUQUE DE SALDANHA ESCULPIDA + MOBILIÁRIO URBANO LISBOETA ----------
  function buildSaldanhaMonumentAndStreetFurniture(ctx) {
    const { THREE, scene, makePBR, makeBox, addCollider, getTerrainBaseNoBridge, TEX_BASE, PBR_BASE } = ctx;
    const marbleMat = makePBR(PBR_BASE + "Marble001_Color.jpg", PBR_BASE + "Marble001_Normal.jpg", 2, 2, { color: 0xe8e1d3, roughness: 0.52 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x3a4f44, metalness: 0.72, roughness: 0.32 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1c2028, metalness: 0.75, roughness: 0.34 });
    const woodMat = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 2, 1, { color: 0x6b4428, roughness: 0.65 });
    const kioskGreen = new THREE.MeshStandardMaterial({ color: 0x1c4a3a, roughness: 0.52, metalness: 0.28 });

    // 1. Monumento ao Duque de Saldanha esculpido com proporções clássicas nobres (visível da rotunda e avenida!)
    const rz = 72;
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 0.34, 8), marbleMat); step1.position.set(0, 0.52, rz); scene.add(step1);
    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.34, 8), marbleMat); step2.position.set(0, 0.86, rz); scene.add(step2);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.55, 4.0), marbleMat); plinth.position.set(0, 1.80, rz); scene.add(plinth);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.72, 4.12), bronzeMat); plaque.position.set(0, 1.85, rz); scene.add(plaque);
    const capitel = new THREE.Mesh(new THREE.CylinderGeometry(2.12, 1.68, 0.52, 16), marbleMat); capitel.position.set(0, 8.95, rz); scene.add(capitel);
    // Estátua esculpida do Marechal Duque de Saldanha (bem visível no topo em y = 9.2..13.2m!)
    const stGroup = new THREE.Group();
    stGroup.position.set(0, 9.22, rz);
    const stBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.52, 12), bronzeMat); stBase.position.y = 0.26; stGroup.add(stBase);
    const stTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.65, 2.35, 10), bronzeMat); stTorso.position.y = 1.65; stGroup.add(stTorso);
    const stHead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), bronzeMat); stHead.position.y = 3.18; stGroup.add(stHead);
    const stArm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.25, 8), bronzeMat);
    stArm.position.set(0.52, 2.62, 0.32); stArm.rotation.z = -0.65; stArm.rotation.x = 0.45; stGroup.add(stArm);
    const stSword = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.55, 0.10), bronzeMat);
    stSword.position.set(1.00, 3.28, 0.62); stSword.rotation.z = -0.42; stGroup.add(stSword);
    scene.add(stGroup);

    // 4 Candeeiros duplos em T clássicos da Praça Duque de Saldanha (como em revisao-saldanha.png!) + 2 projetores de chão
    const bulbWarm = new THREE.MeshBasicMaterial({ color: 0xffd590 });
    for (let i = 0; i < 4; i++) {
      const ang = (i + 0.5) * (Math.PI / 2);
      const lx = Math.cos(ang) * 10.6, lz = rz + Math.sin(ang) * 10.6;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 7.6, 8), ironMat);
      pole.position.set(lx, 4.1, lz); scene.add(pole);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.14), ironMat);
      bar.position.set(lx, 7.85, lz); bar.rotation.y = ang; scene.add(bar);
      [-1.1, 1.1].forEach(off => {
        const bx = lx + Math.cos(ang) * off, bz = lz - Math.sin(ang) * off;
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.35), bulbWarm);
        lamp.position.set(bx, 7.72, bz); scene.add(lamp);
      });
    }
    // 2 projetores de chão reais apontados ao monumento
    [-4.8, 4.8].forEach(ux => {
      makeBox(0.5, 0.24, 0.45, ironMat, ux, 0.50, rz - 4.2, false);
      const up = new THREE.SpotLight(0xffbe73, 2.4, 24, Math.PI / 4, 0.6, 1.4);
      up.position.set(ux, 0.65, rz - 4.2);
      up.target.position.set(0, 7.5, rz);
      scene.add(up); scene.add(up.target);
    });

    // Quiosque tradicional verde de Lisboa junto à Praça Duque de Saldanha (x = -17.5, z = 51)
    const kq = new THREE.Group();
    kq.position.set(-17.8, 0.18, 46.5);
    const kBody = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.0, 2.6, 8), kioskGreen); kBody.position.y = 1.3; kq.add(kBody);
    const kGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.94, 1.94, 0.95, 8), new THREE.MeshStandardMaterial({ color: 0xffebb8, emissive: 0xffb35c, emissiveIntensity: 0.72 })); kGlass.position.y = 1.75; kq.add(kGlass);
    const kTop = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.35, 8), ironMat); kTop.position.y = 3.25; kq.add(kTop);
    const kPl = new THREE.PointLight(0xffbd70, 1.5, 14, 1.6); kPl.position.set(0, 2.2, 2.2); kq.add(kPl);
    scene.add(kq);
    addCollider(-19.9, -15.7, 44.4, 48.6, 0, 4.5);

    // 2. Paragens de Autocarro (Carris) iluminadas + Semáforos + Bancos na Avenida da República
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x9ec4db, transparent: true, opacity: 0.34, roughness: 0.12 });
    const adMat = new THREE.MeshStandardMaterial({ color: 0xffe4b8, emissive: 0xffa64d, emissiveIntensity: 0.65 });
    [
      { x: -13.6, z: 22.0, side: 1 },
      { x: 13.6,  z: -42.0, side: -1 },
      { x: 13.6,  z: 112.0, side: -1 }
    ].forEach(bs => {
      const g = new THREE.Group();
      g.position.set(bs.x, 0.18, bs.z);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.10, 4.2), ironMat); roof.position.y = 2.55; g.add(roof);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 4.0), glassMat); back.position.set(-bs.side * 0.75, 1.25, 0); g.add(back);
      const adBox = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.15, 0.24), ironMat); adBox.position.set(0, 1.22, 2.0); g.add(adBox);
      const adGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.75), adMat); adGlow.position.set(0, 1.25, 2.13); g.add(adGlow);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 2.4), woodMat); bench.position.set(-bs.side * 0.42, 0.48, -0.35); g.add(bench);
      scene.add(g);
      addCollider(bs.x - 0.9, bs.x + 0.9, bs.z - 2.1, bs.z + 2.1, 0, 2.7);
    });

    // Semáforos reais nos cruzamentos principais da Av. da República
    const redOff = new THREE.MeshBasicMaterial({ color: 0x551212 });
    const redOn = new THREE.MeshBasicMaterial({ color: 0xff2b38 });
    const ambOff = new THREE.MeshBasicMaterial({ color: 0x4d380c });
    const grnOn = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const grnOff = new THREE.MeshBasicMaterial({ color: 0x0e3b1f });
    [
      { x: -11.4, z: -12.0, dir: 1 }, { x: 11.4, z: -8.0, dir: -1 },
      { x: -11.4, z: -52.0, dir: 1 }, { x: 11.4, z: -48.0, dir: -1 },
      { x: -11.4, z: 24.0,  dir: 1 }, { x: 11.4, z: 28.0, dir: -1 }
    ].forEach((tl, idx) => {
      const tg = new THREE.Group();
      tg.position.set(tl.x, 0.18, tl.z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.8, 6), ironMat); pole.position.y = 2.4; tg.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.09, 0.09), ironMat); arm.position.set(tl.dir * 1.05, 4.65, 0); tg.add(arm);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.96, 0.28), ironMat); box.position.set(tl.dir * 1.9, 4.35, 0); tg.add(box);
      const lR = new THREE.Mesh(new THREE.CircleGeometry(0.10, 10), idx % 2 === 0 ? redOn : redOff);
      const lA = new THREE.Mesh(new THREE.CircleGeometry(0.10, 10), ambOff);
      const lG = new THREE.Mesh(new THREE.CircleGeometry(0.10, 10), idx % 2 === 0 ? grnOff : grnOn);
      [lR, lA, lG].forEach((lm, li) => {
        lm.position.set(tl.dir * 1.9, 4.62 - li * 0.27, tl.dir > 0 ? -0.15 : 0.15);
        if (tl.dir > 0) lm.rotation.y = Math.PI;
        tg.add(lm);
      });
      scene.add(tg);
      trafficLightGroups.push({ lR, lG, phase: idx % 2, redOn, redOff, grnOn, grnOff });
    });

    // Bancos de calçada lisboetas em madeira & ferro fundido ao longo da Av. da República e Cais do Sodré
    const benchSpots = [
      [-18.8, -38, Math.PI / 2], [18.8, -4, -Math.PI / 2], [-18.8, 36, Math.PI / 2], [18.8, 36, -Math.PI / 2],
      [-95, 916, 0], [-56, 916, 0], [-22, 916, 0], [20, 916, 0], [82, 916, 0]
    ];
    benchSpots.forEach(([bx, bz, bry]) => {
      const gy = getTerrainBaseNoBridge(bz) + (bz < 215 ? 0.18 : 0.06);
      const bg = new THREE.Group();
      bg.position.set(bx, gy, bz); bg.rotation.y = bry;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.52), woodMat); seat.position.y = 0.46; bg.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.07), woodMat); back.position.set(0, 0.72, -0.22); back.rotation.x = -0.16; bg.add(back);
      [-0.78, 0.78].forEach(lx => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.48), ironMat); leg.position.set(lx, 0.23, 0); bg.add(leg);
      });
      scene.add(bg);
    });
  }

  // ---------- 4. ENRIQUECIMENTO DE INTERIORES DA HISTÓRIA (1.º DIREITO, MUSIC BOX, ELECUENTE, GARAGEM, CLUBE PINK) ----------
  function enrichStoryInteriors(ctx) {
    const { THREE, scene, makePBR, loadImgTex, makeBox, TEX_BASE, PBR_BASE } = ctx;
    const woodDark = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 2, 2, { color: 0x3b2416, roughness: 0.54 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e222a, metalness: 0.75, roughness: 0.34 });
    const redVelvet = makePBR(PBR_BASE + "Fabric032_Color.jpg", PBR_BASE + "Fabric032_Normal.jpg", 2, 2, { color: 0x7c1822, roughness: 0.88 });

    // A. 1.º DIREITO (Prédio Saldanha): Bandeira da Banda «Ódio Puro no Meu Peito» + Cortinas + Quadros + Corrimão na Escada!
    const Y0 = 4.2;
    const flagTex = loadImgTex(TEX_BASE + "bandeira_odio_puro.png", 1, 1, true);
    const flagMat = new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.85 });
    const salaFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), flagMat);
    salaFlag.position.set(-25.1, Y0 + 2.15, 12.34);
    salaFlag.rotation.y = Math.PI;
    scene.add(salaFlag);

    // Cortinas da janela panorâmica da Sala sobre a Av. da República
    const curtainMat = makePBR(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 1, 3, { color: 0x9b8d7a, roughness: 0.92 });
    [5.65, 9.45].forEach(cz => {
      makeBox(0.18, 2.35, 0.52, curtainMat, -22.36, Y0 + 1.95, cz, false);
    });
    makeBox(0.08, 0.06, 4.35, metalMat, -22.34, Y0 + 3.12, 7.55, false); // varão de cortina

    // Quadros emoldurados no corredor do 1.º Direito
    [6.5, 11.2, 15.8].forEach((qz, i) => {
      makeBox(0.06, 0.72, 0.56, woodDark, -28.14, Y0 + 1.85, qz, false);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.60), new THREE.MeshStandardMaterial({ color: [0x8b3a2e, 0x2c4b6e, 0x5c4a2e][i], roughness: 0.7 }));
      art.position.set(-28.18, Y0 + 1.85, qz); art.rotation.y = -Math.PI / 2; scene.add(art);
    });
    // Mesa + 2 cadeiras na Cozinha
    makeBox(1.25, 0.76, 0.85, woodDark, -26.4, Y0 + 0.42, 15.2, true);
    [-0.78, 0.78].forEach(dz => makeBox(0.42, 0.46, 0.42, woodDark, -26.4, Y0 + 0.25, 15.2 + dz, false));

    // B. BAR «MUSIC BOX» (Missão 1): Bancos altos no balcão + garrafeira iluminada + mesas/cadeiras + letreiro real proporcional!
    const mbTex = makeVenueSignTexture(THREE, "MUSIC BOX", "Bar · Esplanada · Saldanha", "#24110b", "#ff6b35", "#fff8eb", 5.1 / 0.95);
    const mbSign = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 0.95), new THREE.MeshStandardMaterial({ map: mbTex, emissiveMap: mbTex, emissive: new THREE.Color(0xff9c66), emissiveIntensity: 0.62 }));
    mbSign.position.set(21.70, 3.85, -17.0); mbSign.rotation.y = -Math.PI / 2; scene.add(mbSign);
    // 6 bancos altos em frente ao balcão de 8.5m
    for (let i = 0; i < 6; i++) {
      const sz = -20.2 + i * 1.3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.16, 0.72, 8), metalMat); leg.position.set(31.6, 0.48, sz); scene.add(leg);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), redVelvet); seat.position.set(31.6, 0.86, sz); scene.add(seat);
    }
    // Garrafeira iluminada atrás do balcão
    makeBox(0.36, 2.2, 7.6, woodDark, 37.5, 1.85, -17.0, false);
    const barGlow = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.14), new THREE.MeshBasicMaterial({ color: 0xffa652 }));
    barGlow.position.set(37.28, 2.52, -17.0); barGlow.rotation.y = -Math.PI / 2; scene.add(barGlow);
    for (let b = 0; b < 14; b++) {
      const col = [0x22c55e, 0xf59e0b, 0xdc2626, 0x38bdf8, 0xeab308][b % 5];
      const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.34, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.22 }));
      bt.position.set(37.26, 1.72 + (b % 2) * 0.56, -20.0 + b * 0.46); scene.add(bt);
    }
    // Cadeiras à volta das 4 mesas da esplanada do Music Box
    [-22.5, -19.5, -14.2, -11.0].forEach(tz => {
      [-0.85, 0.85].forEach(dx => {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.42), metalMat);
        ch.position.set(17.8 + dx, 0.40, tz); scene.add(ch);
      });
    });

    // Letreiros legíveis reais nos 3 bares complementares do Saldanha
    [
      { name: "Café Saldanha", sub: "Pastelaria · Café", x: 21.70, z: 12, ry: -Math.PI / 2, bg: "#221a09", ac: "#f2b705" },
      { name: "Taberna da República", sub: "Petiscos · Cerveja", x: -22.65, z: -34, ry: Math.PI / 2, bg: "#0d1c29", ac: "#38bdf8" },
      { name: "Bar do Arco", sub: "Noite · Saldanha", x: 21.70, z: -62, ry: -Math.PI / 2, bg: "#0c2216", ac: "#2ed573" }
    ].forEach(b => {
      const tex = makeVenueSignTexture(THREE, b.name, b.sub, b.bg, b.ac, "#fff8eb", 4.4 / 0.85);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.85), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(b.ac), emissiveIntensity: 0.55 }));
      pl.position.set(b.x, 3.6, b.z); pl.rotation.y = b.ry; scene.add(pl);
    });

    // C. DISCOTECA «ELECUENTE» (Missão 2): Letreiro real proporcional + colunas de som gigantes + pratos DJ + bar néon púrpura!
    const elTex = makeVenueSignTexture(THREE, "ELECUENTE", "Club · Música Ao Vivo", "#1a0b26", "#c850ff", "#fff8eb", 6.3 / 1.05);
    const elSign = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 1.05), new THREE.MeshStandardMaterial({ map: elTex, emissiveMap: elTex, emissive: new THREE.Color(0xc850ff), emissiveIntensity: 0.72 }));
    elSign.position.set(-21.68, 4.2, -63.0); elSign.rotation.y = Math.PI / 2; scene.add(elSign);
    // 2 torres de colunas PA gigantes a flanquear o palco DJ
    [-68.0, -58.0].forEach(sz => {
      makeBox(1.4, 2.8, 1.4, metalMat, -37.8, 2.05, sz, true);
      const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0x111216, emissive: 0xc850ff, emissiveIntensity: 0.25 }));
      woofer.rotation.z = Math.PI / 2; woofer.position.set(-37.06, 2.55, sz); scene.add(woofer);
    });
    // Pratos giratórios DJ na mesa da Elecuente
    [-63.8, -62.2].forEach(dz => {
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.06, 16), new THREE.MeshStandardMaterial({ color: 0x0a0b10, metalness: 0.85, roughness: 0.2 }));
      deck.position.set(-37.2, 1.80, dz); scene.add(deck);
    });
    // Bar lateral + sofá lounge dentro da Elecuente
    makeBox(6.2, 1.12, 1.0, woodDark, -29.0, 0.76, -51.4, true);
    makeBox(6.0, 0.10, 0.14, new THREE.MeshBasicMaterial({ color: 0xc850ff }), -29.0, 1.34, -51.9, false);

    // D. GARAGEM DO VIDEOCLIP (Missão 3): Bandeira «Ódio Puro no Meu Peito» + estantes metálicas + pneus + tripés de holofote!
    const garFlag = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.0), flagMat);
    garFlag.position.set(41.52, 2.45, -102.0); garFlag.rotation.y = -Math.PI / 2; scene.add(garFlag);
    makeBox(1.1, 2.3, 4.2, metalMat, 39.8, 1.25, -108.4, true);
    makeBox(1.1, 2.3, 4.2, metalMat, 39.8, 1.25, -95.6, true);
    // Pilha de pneus + 2 tripés de holofotes de estúdio a iluminar o centro da garagem
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.88 });
    for (let t = 0; t < 3; t++) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.12, 8, 14), tireMat);
      tire.rotation.x = Math.PI / 2; tire.position.set(27.5, 0.24 + t * 0.22, -110.2); scene.add(tire);
    }
    [[27.2, -96.5], [27.2, -107.5]].forEach(([hx, hz]) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.35, 2.4, 6), metalMat); st.position.set(hx, 1.28, hz); scene.add(st);
      const hd = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), new THREE.MeshStandardMaterial({ color: 0x16181f, emissive: 0xffffff, emissiveIntensity: 0.9 }));
      hd.position.set(hx, 2.55, hz); scene.add(hd);
    });

    // E. CLUBE PINK STREET (Cais do Sodré, x = 37, z = 906): Letreiro legível proporcional + pista axadrezada + colunas PA + pratos DJ!
    const psTex = makeVenueSignTexture(THREE, "CLUBE PINK STREET", "DJ Ao Vivo · Cais do Sodré", "#210c1c", "#ec4899", "#fff8eb", 6.7 / 1.05);
    const psSign = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 1.05), new THREE.MeshStandardMaterial({ map: psTex, emissiveMap: psTex, emissive: new THREE.Color(0xec4899), emissiveIntensity: 0.78 }));
    psSign.position.set(37.0, 4.15, 896.02); psSign.rotation.y = Math.PI; scene.add(psSign);
    // Pista axadrezada luminosa no Clube Pink Street
    const tA = new THREE.MeshStandardMaterial({ color: 0x2c162b, roughness: 0.32, metalness: 0.28 });
    const tB = new THREE.MeshStandardMaterial({ color: 0x110c15, roughness: 0.32, metalness: 0.28 });
    for (let ix = 0; ix < 5; ix++) {
      for (let iz = 0; iz < 6; iz++) {
        const sq = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), (ix + iz) % 2 === 0 ? tA : tB);
        sq.rotation.x = -Math.PI / 2; sq.position.set(31.5 + ix * 2.0, 0.24, 901 + iz * 2.0); scene.add(sq);
      }
    }
    [901.5, 910.5].forEach(sz => makeBox(1.3, 2.6, 1.3, metalMat, 43.2, 1.95, sz, true));
    [905.2, 906.8].forEach(dz => {
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.32, 0.06, 14), metalMat);
      deck.position.set(42.6, 1.74, dz); scene.add(deck);
    });
  }

  // ---------- 5. GUARDA-CHUVAS 3D REALISTAS + LETREIROS LEGÍVEIS REAIS NA PINK STREET & BAIRRO ALTO ----------
  function buildDetailedPinkStreetAndVenueSigns(ctx, venuesList) {
    const { THREE, scene, makePBR, osmBuildingMeshes, getTerrainBaseNoBridge, PBR_BASE } = ctx;
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e2028, metalness: 0.72, roughness: 0.36 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x18171e });
    const woodMat = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 2, 1, { color: 0x4d2f1e });

    // Guarda-chuvas 3D de 8 gomos com espigão/cabo + fios catenários de fachada a fachada + grinalda quente!
    const umbColors = [0xec4899, 0xf59e0b, 0x38bdf8, 0xef4444, 0xa855f7, 0x22c55e, 0xf472b6, 0xfacc15];
    const umbMats = umbColors.map(col => new THREE.MeshStandardMaterial({
      color: col, emissive: col, emissiveIntensity: 0.24, roughness: 0.48, side: THREE.DoubleSide
    }));
    const umbGeo = new THREE.SphereGeometry(0.86, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.42);
    const bulbWarm = new THREE.MeshBasicMaterial({ color: 0xffd58f });
    const bulbPink = new THREE.MeshBasicMaterial({ color: 0xff70b8 });

    const pinkSegs = [
      { ax: -70, az: 752, bx: 10, bz: 787, count: 11 },
      { ax: 18,  az: 787, bx: 58, bz: 776, count: 6 }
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
        // Cabo transversal de parede a parede
        const wire = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.035, 0.035), wireMat);
        wire.position.set(cx, 5.22, cz); wire.rotation.y = segYaw; scene.add(wire);
        for (let j = -1; j <= 1; j++) {
          const ux = cx + px * (j * 1.6);
          const uz = cz + pz * (j * 1.6);
          const uy = 4.65 + ((uIdx + j) % 2) * 0.22;
          const dome = new THREE.Mesh(umbGeo, umbMats[(uIdx * 3 + j + 4) % umbMats.length]);
          dome.position.set(ux, uy, uz);
          dome.rotation.z = ((uIdx + j) % 3 - 1) * 0.08;
          scene.add(dome);
          // Cabo/espigão metálico vertical do guarda-chuva
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 5), ironMat);
          stem.position.set(ux, uy + 0.16, uz); scene.add(stem);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 6, 6), (uIdx + j) % 2 === 0 ? bulbPink : bulbWarm);
          bulb.position.set(ux, uy - 0.08, uz); scene.add(bulb);
        }
        if (uIdx % 3 === 1) {
          const pl = new THREE.PointLight(uIdx % 2 === 0 ? 0xff6bb5 : 0xffb35c, 2.2, 26, 1.5);
          pl.position.set(cx, 4.9, cz); scene.add(pl);
        }
        uIdx++;
      }
    });

    // Grinaldas quentes aéreas na Rua da Barroca (coração do Bairro Alto, y = 8m -> cabos a 12.8m!)
    for (let z = 390; z <= 510; z += 18) {
      const wire = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.03, 0.03), wireMat);
      wire.position.set(-14.8, 12.85, z); scene.add(wire);
      for (let bx = -2.4; bx <= 2.4; bx += 1.2) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), bulbWarm);
        b.position.set(-14.8 + bx, 12.68 - Math.cos(bx * 0.5) * 0.16, z); scene.add(b);
      }
      if (z === 426 || z === 462 || z === 498) {
        const pl = new THREE.PointLight(0xffb562, 1.75, 22, 1.6);
        pl.position.set(-14.8, 12.4, z); scene.add(pl);
      }
    }

    // Letreiros legíveis reais com toldo apoiado em braços metálicos nos bares emblemáticos de Bairro Alto & Pink Street!
    const awningBA = new THREE.MeshStandardMaterial({ color: 0x5c2026, roughness: 0.85 });
    const awningPS = new THREE.MeshStandardMaterial({ color: 0x6b1f48, roughness: 0.82 });
    const shownNames = new Set();
    (venuesList || []).forEach(v => {
      const name = String(v.n || "").trim();
      if (!name || name.toLowerCase() === "bar" || shownNames.has(name + v.d)) return;
      if (shownNames.size >= 18) return;
      shownNames.add(name + v.d);
      const gy = getTerrainBaseNoBridge(v.z);
      const isPS = v.d === "pink_street";
      const vg = new THREE.Group();
      // Suportes metálicos + toldo em 2.84m + letreiro legível em 3.24m (85cm LIVRES abaixo das varandas 3D!)
      [-1.05, 1.05].forEach(sx => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.72), ironMat);
        arm.position.set(sx, 2.68, 0.24); arm.rotation.x = 0.32; vg.add(arm);
      });
      const awn = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.07, 0.68), isPS ? awningPS : awningBA);
      awn.position.set(0, 2.84, 0.28); awn.rotation.x = 0.20; vg.add(awn);
      // Letreiro legível proporcional com o nome real do bar!
      const tex = makeVenueSignTexture(THREE, name, isPS ? "Pink Street" : "Bairro Alto", isPS ? "#240d1d" : "#22140d", isPS ? "#ec4899" : "#f59e0b", "#fff8eb", 2.40 / 0.56);
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.40, 0.56, 0.10), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(isPS ? 0xf472b6 : 0xffbe6b), emissiveIntensity: 0.55 }));
      board.position.set(0, 3.24, 0.06); vg.add(board);
      vg.position.set(v.x, gy, v.z);
      vg.rotation.y = v.y || 0;
      scene.add(vg);
      osmBuildingMeshes.push(vg);
    });

    // Pequenas esplanadas lisboetas junto à Pink Street (sem bloquear a circulação!)
    [[-34, 773], [-6, 784], [26, 785]].forEach(([ex, ez]) => {
      const tg = new THREE.Group();
      tg.position.set(ex, 0.08, ez);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 12), woodMat); top.position.y = 0.76; tg.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.76, 8), ironMat); leg.position.y = 0.38; tg.add(leg);
      scene.add(tg);
    });
  }

  // ---------- 6. PONTE 25 DE ABRIL MONUMENTAL + CAIS DO SODRÉ + CACILHEIRO + CRISTO REI ----------
  function buildBridgeWaterfrontAndRiverDetails(ctx) {
    const { THREE, scene, makePBR, makeBox, getDiffuseHaloTex, PBR_BASE } = ctx;
    const bridgeRed = new THREE.MeshStandardMaterial({ color: 0x7d231d, metalness: 0.58, roughness: 0.44 });
    const stoneMat = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 4, 2, { color: 0x7f7a72, roughness: 0.88 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1b1e25, metalness: 0.78, roughness: 0.34 });

    // A. Viga em treliça metálica em X debaixo do tabuleiro da Ponte 25 de Abril (z = 940..1090, assinatura icónica!)
    const trussMats = [];
    const dummy = new THREE.Object3D();
    const pushBeam = (ax, ay, az, bx, by, bz, thick) => {
      const vA = new THREE.Vector3(ax, ay, az), vB = new THREE.Vector3(bx, by, bz);
      const len = vA.distanceTo(vB);
      if (len < 0.1) return;
      dummy.position.copy(vA).add(vB).multiplyScalar(0.5);
      dummy.lookAt(vB);
      dummy.scale.set(thick, thick, len);
      dummy.updateMatrix();
      trussMats.push(dummy.matrix.clone());
    };
    for (const side of [-6.8, 6.8]) {
      // Banzo inferior da treliça
      pushBeam(side, 4.4, 940, side, 4.4, 1090, 0.42);
      for (let z = 940; z < 1090; z += 10) {
        pushBeam(side, 4.4, z, side, 7.6, z, 0.26);
        pushBeam(side, 4.4, z, side, 7.6, z + 10, 0.22);
        pushBeam(side, 7.6, z, side, 4.4, z + 10, 0.22);
      }
    }
    // Contraventamentos em X dentro das 2 Torres Vermelhas (z = 965 e z = 1065)
    [965, 1065].forEach(tz => {
      [[15.5, 27.0], [27.0, 38.2]].forEach(([y0, y1]) => {
        pushBeam(-7.0, y0, tz, 7.0, y1, tz, 0.45);
        pushBeam(7.0, y0, tz, -7.0, y1, tz, 0.45);
      });
    });
    const trussInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bridgeRed, trussMats.length);
    for (let i = 0; i < trussMats.length; i++) trussInst.setMatrixAt(i, trussMats[i]);
    trussInst.instanceMatrix.needsUpdate = true;
    scene.add(trussInst);

    // Luzes aeronáuticas vermelhas a piscar no topo das 2 torres da Ponte 25 de Abril (y = 40.1m!)
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
    animatedBeaconMats.push(beaconMat);
    const haloTex = getDiffuseHaloTex();
    const bHaloMat = new THREE.SpriteMaterial({ map: haloTex, color: 0xff2233, transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending });
    [965, 1065].forEach(tz => {
      [-7.2, 7.2].forEach(tx => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), beaconMat);
        b.position.set(tx, 39.8, tz); scene.add(b);
        const sp = new THREE.Sprite(bHaloMat);
        sp.position.set(tx, 39.8, tz); sp.scale.set(4.5, 4.5, 1); scene.add(sp);
      });
    });

    // B. CAIS DO SODRÉ RIBEIRINHO: Cabeços de amarração em ferro, escadaria de pedra junto ao Tejo e Quiosque Ribeirinho!
    [-112, -88, -64, -40, 42, 68, 94, 118].forEach(cx => {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.56, 10), ironMat);
      bollard.position.set(cx, 0.28, 923.2); scene.add(bollard);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.24, 0.12, 10), ironMat);
      cap.position.set(cx, 0.58, 923.2); scene.add(cap);
    });
    // Escadaria ribeirinha simbólica (estilo Cais das Colunas) a Oeste da Ponte (x = -46, z = 924.8)
    for (let st = 0; st < 5; st++) {
      makeBox(14.0, 0.35, 0.9, stoneMat, -46, -0.18 - st * 0.35, 925.2 + st * 0.85, false);
    }
    [-53.2, -38.8].forEach(px => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 3.4, 12), stoneMat);
      col.position.set(px, 1.5, 925.4); scene.add(col);
    });

    // C. CACILHEIRO (FERRY DE LISBOA) ANIMADO NO RIO TEJO (desliza suavemente sob a Ponte!)
    cacilheiroGroup = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xd96b1f, roughness: 0.55, metalness: 0.25 }); // Laranja clássico Transtejo!
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.45 });
    const winGlow = new THREE.MeshBasicMaterial({ color: 0xffe09e });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(22.0, 2.2, 6.8), hullMat); hull.position.y = 0.6; cacilheiroGroup.add(hull);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(15.5, 2.4, 5.6), cabinMat); cabin.position.y = 2.8; cacilheiroGroup.add(cabin);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.6, 4.4), cabinMat); bridge.position.set(0, 4.6, 0); cacilheiroGroup.add(bridge);
    [-2.86, 2.86].forEach(wz => {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 0.85), winGlow);
      strip.position.set(0, 2.85, wz);
      if (wz < 0) strip.rotation.y = Math.PI;
      cacilheiroGroup.add(strip);
    });
    const navGreen = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    navGreen.position.set(10.8, 2.2, 3.2); cacilheiroGroup.add(navGreen);
    const navRed = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    navRed.position.set(10.8, 2.2, -3.2); cacilheiroGroup.add(navRed);
    const ferryPl = new THREE.PointLight(0xffcb78, 1.6, 28, 1.5); ferryPl.position.set(0, 4.2, 0); cacilheiroGroup.add(ferryPl);
    cacilheiroGroup.position.set(-120, -2.0, 1020);
    scene.add(cacilheiroGroup);

    // D. COLINA DE ALMADA & SANTUÁRIO DO CRISTO REI ILUMINADO NA MARGEM SUL (horizonte sul, z = 1235!)
    const almadaHill = new THREE.Mesh(new THREE.ConeGeometry(95, 28, 10), new THREE.MeshStandardMaterial({ color: 0x242c24, roughness: 0.96 }));
    almadaHill.position.set(38, 11.5, 1255); scene.add(almadaHill);
    const crMat = new THREE.MeshStandardMaterial({ color: 0xded9cc, emissive: 0xffe4b3, emissiveIntensity: 0.24, roughness: 0.72 });
    const crGroup = new THREE.Group();
    crGroup.position.set(38, 23.5, 1255);
    // 4 pilares do pórtico monumental + plataforma + estátua de braços abertos voltada para Lisboa (-Z)!
    [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]].forEach(([px, pz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.6, 26, 1.6), crMat); leg.position.set(px, 13, pz); crGroup.add(leg);
    });
    const crPlat = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.2, 8.2), crMat); crPlat.position.y = 26.8; crGroup.add(crPlat);
    const crBody = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.65, 11.5, 10), crMat); crBody.position.y = 33.4; crGroup.add(crBody);
    const crArms = new THREE.Mesh(new THREE.BoxGeometry(11.2, 1.35, 1.25), crMat); crArms.position.y = 36.8; crGroup.add(crArms);
    const crHead = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 10), crMat); crHead.position.y = 40.2; crGroup.add(crHead);
    const crLight = new THREE.PointLight(0xffe0a8, 2.2, 65, 1.2); crLight.position.set(0, 34, -10); crGroup.add(crLight);
    scene.add(crGroup);
  }

  // ---------- 7. ANIMAÇÕES AMBIENTAIS (CACILHEIRO, LUZES DA PONTE, SEMÁFOROS) ----------
  function update(dt, elapsed) {
    // Luzes aeronáuticas no topo da Ponte 25 de Abril
    const pulse = (Math.sin(elapsed * 2.8) > 0.15) ? 0xff2233 : 0x4a0b10;
    for (let i = 0; i < animatedBeaconMats.length; i++) {
      animatedBeaconMats[i].color.setHex(pulse);
    }
    // Cacilheiro a cruzar suavemente o Tejo sob a Ponte 25 de Abril
    if (cacilheiroGroup) {
      const x = Math.sin(elapsed * 0.032) * 210;
      const dir = Math.cos(elapsed * 0.032) >= 0 ? 0 : Math.PI;
      cacilheiroGroup.position.x = x;
      cacilheiroGroup.position.y = -2.0 + Math.sin(elapsed * 1.6) * 0.08;
      cacilheiroGroup.rotation.y = dir;
    }
    // Ciclo suave dos semáforos da Av. da República (a cada 14s)
    const phaseNow = Math.floor(elapsed / 14) % 2;
    for (let i = 0; i < trafficLightGroups.length; i++) {
      const t = trafficLightGroups[i];
      const green = (t.phase === phaseNow);
      t.lG.material = green ? t.grnOn : t.grnOff;
      t.lR.material = green ? t.redOff : t.redOn;
    }
  }

  function buildStatic(ctx) {
    buildTransitionQuarters(ctx);
    buildSaldanhaMonumentAndStreetFurniture(ctx);
    enrichStoryInteriors(ctx);
    buildBridgeWaterfrontAndRiverDetails(ctx);
  }

  function buildFromOSM(ctx, acceptedBuildings, venuesList) {
    buildOSMArchitecturalDetails(ctx, acceptedBuildings);
    buildDetailedPinkStreetAndVenueSigns(ctx, venuesList);
  }

  return {
    buildStatic,
    buildFromOSM,
    update
  };
})();
