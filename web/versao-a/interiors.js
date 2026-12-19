// ============================================================================
// INTERIORS.JS — Construção 3D e Streaming por Local (Casa de Nero, Bares,
// Music Box c/ Palco, Discoteca Elocuente 2 Pisos VIP, Casa do Mendigo, Garagem)
// ============================================================================
window.GameInteriors = (function () {
  "use strict";

  function buildPredioPinkStreet(ctx) {
    const {
      THREE, scene, state, refs,
      TEX_BASE, PBR_BASE, HOME_OX, HOME_OZ,
      makeBox, addCollider, makePBR, loadImgTex,
      createPersianRugTexture, createLisbonGlassDoorTexture,
      registerEditable, locationGroups
    } = ctx;

    const OX = HOME_OX;
    const OZ = HOME_OZ;
    const hBox = (w, h, d, mat, x, y, z, collide = false, editName = null, camBlock = false) =>
      makeBox(w, h, d, mat, x + OX, y, z, collide, editName, camBlock);
    const hCol = (x0, x1, z0, z1, y0, y1) => addCollider(x0 + OX, x1 + OX, z0, z1, y0, y1);
    const hAdd = (obj) => {
      obj.position.x += OX;
      (refs.defaultAddTarget || scene).add(obj);
      return obj;
    };

    const makeExt = (rx, ry) => makePBR(TEX_BASE + "facade_0.png", TEX_BASE + "facade_0_normal.png", rx, ry, {
      color: 0x6272b8,
      emissiveMap: TEX_BASE + "facade_0_emission.png",
      emissiveIntensity: 0.42
    });
    const extUpperMat = makeExt(5.2, 3.2);
    const extLowerSideMat = makeExt(3.2, 1.0);
    const extNorthWingMat = makeExt(2.6, 2.0);
    const extStairMat = makeExt(1.4, 1.0);
    const extPlainPlaster = makePBR(TEX_BASE + "plaster_plain.png", TEX_BASE + "plaster_plain_normal.png", 4, 2, { color: 0x6775ad, roughness: 0.88 });
    const stoneTrimMat = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 6, 1, { color: 0xa69d8e, roughness: 0.86 });
    const wallMat = makePBR(TEX_BASE + "plaster_plain.png", TEX_BASE + "plaster_plain_normal.png", 3, 2, { color: 0xd8d1c4, roughness: 0.9 });
    const woodReal = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 2, 2, { color: 0x7a5436, roughness: 0.56 });
    const parquet = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 5, 7, { color: 0x9b7048, roughness: 0.48 });
    const darkTrim = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 1, 1, { color: 0x3b2416, roughness: 0.52 });
    const marbleMat = makePBR(PBR_BASE + "Marble001_Color.jpg", PBR_BASE + "Marble001_Normal.jpg", 4, 3, { roughness: 0.35 });
    const kitchenTile = makePBR(PBR_BASE + "Tiles036_Color.jpg", PBR_BASE + "Tiles036_Normal.jpg", 4, 4, { color: 0xd6cab8, roughness: 0.55 });
    const azulejo = makePBR(TEX_BASE + "azulejo_blue.png", TEX_BASE + "azulejo_blue_normal.png", 4, 3, { roughness: 0.38 });
    const glassDoorMat = new THREE.MeshStandardMaterial({ map: createLisbonGlassDoorTexture(), roughness: 0.42 });
    const brassKnobMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.86, roughness: 0.24 });

    const addFramedDoor = (x, yBottom, z, rotY = 0, w = 1.18, h = 2.28) => {
      const dg = new THREE.Group();
      const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.10, h + 0.08, 0.16), darkTrim); frameL.position.set(-w * 0.5, h * 0.5 + 0.04, 0); dg.add(frameL);
      const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.10, h + 0.08, 0.16), darkTrim); frameR.position.set(w * 0.5, h * 0.5 + 0.04, 0); dg.add(frameR);
      const frameT = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.12, 0.16), darkTrim); frameT.position.set(0, h + 0.06, 0); dg.add(frameT);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, h - 0.02, 0.08), woodReal); leaf.position.set(0, h * 0.5, 0); dg.add(leaf);
      const inset = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h * 0.34, 0.10), darkTrim); inset.position.set(0, h * 0.68, 0); dg.add(inset);
      const insetB = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h * 0.30, 0.10), darkTrim); insetB.position.set(0, h * 0.26, 0); dg.add(insetB);
      [-0.07, 0.07].forEach(kz => {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), brassKnobMat);
        knob.position.set(w * 0.34, h * 0.45, kz); dg.add(knob);
      });
      dg.position.set(x + OX, yBottom, z);
      dg.rotation.y = rotY;
      (refs.defaultAddTarget || scene).add(dg);
    };

    // Casca exterior da Casa de Nero (visível quando o jogador está no exterior!)
    refs.defaultAddTarget = refs.exteriorShellGroup;
    hBox(16.16, 10.0, 34.16, extUpperMat, -30.0, 13.26, 7.0 + OZ, false, "Casa de Nero (Pisos 2-4)");
    hBox(16.6, 0.8, 34.6, makePBR(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 5, 8), -30.0, 18.66, 7.0 + OZ, false);
    hBox(16.36, 0.22, 34.36, stoneTrimMat, -30.0, 8.26, 7.0 + OZ, false);
    hBox(16.36, 0.22, 34.36, stoneTrimMat, -30.0, 4.06, 7.0 + OZ, false);

    // Alas fechadas R/C e Norte/Oeste (visíveis por fora + porta exterior fechada)
    hBox(16.16, 8.14, 5.88, extNorthWingMat, -30.0, 4.09, -7.14 + OZ, true, "Ala Norte Prédio", true);
    hBox(4.24, 8.14, 7.86, extNorthWingMat, -35.96, 4.09, -0.25 + OZ, true, "Ala Oeste Escadas", true);
    hBox(16.16, 3.94, 20.08, extLowerSideMat, -30.0, 1.98, 14.04 + OZ, true, null, true);
    // 1.º Andar exterior (Apartamento 1.º Direito na vista de rua — evita buraco com streaming de interiores)
    hBox(16.16, 4.04, 20.08, extLowerSideMat, -30.0, 6.16, 14.04 + OZ, false, "Casa de Nero (1.º Andar Exterior)", true);
    hBox(0.18, 3.96, 2.66, extPlainPlaster, -22.00, 2.00, -2.90 + OZ, false, null, true);
    hBox(0.18, 3.96, 2.66, extPlainPlaster, -22.00, 2.00,  2.90 + OZ, false, null, true);
    hBox(0.18, 1.06, 3.24, extPlainPlaster, -22.00, 3.45, OZ, false, null, true);
    hBox(0.18, 4.02, 8.20, extStairMat, -21.98, 6.14, -0.10 + OZ, false, null, true);
    addFramedDoor(-22.04, 0.14, OZ, Math.PI * 0.5, 2.95, 2.90);

    // Interior completo da Casa de Nero (carregado só quando estamos lá dentro!)
    refs.defaultAddTarget = locationGroups.hero_house;
    hBox(16.16, 8.14, 5.88, extNorthWingMat, -30.0, 4.09, -7.14 + OZ, false, null, true);
    hBox(4.24, 8.14, 7.86, extNorthWingMat, -35.96, 4.09, -0.25 + OZ, false, null, true);
    hBox(16.16, 3.94, 20.08, extLowerSideMat, -30.0, 1.98, 14.04 + OZ, false, null, true);

    // Átrio R/C em Mármore Real + Caixa de Escadas
    hBox(11.8, 0.16, 8.2, marbleMat, -28.0, 0.10, OZ, false);
    hBox(12.2, 0.24, 8.4, wallMat, -28.0, 8.12, OZ, false, null, true);
    hBox(0.28, 7.98, 8.2, wallMat, -33.72, 4.01, OZ, true, null, true);
    hBox(11.8, 7.98, 0.28, wallMat, -28.0, 4.01, -4.08 + OZ, true, null, true);
    hBox(11.8, 4.14, 0.28, wallMat, -28.0, 2.09, 4.08 + OZ, true, null, true);
    addFramedDoor(-25.5, 0.18, -3.90 + OZ, 0);
    addFramedDoor(-25.5, 0.18, 3.90 + OZ, Math.PI);

    // Fachada Este da Caixa de Escadas (porta aberta para a rua Oeste!)
    hBox(0.18, 3.96, 2.66, extPlainPlaster, -22.00, 2.00, -2.90 + OZ, true, null, true);
    hBox(0.18, 3.96, 2.66, extPlainPlaster, -22.00, 2.00,  2.90 + OZ, true, null, true);
    hBox(0.18, 1.06, 3.24, extPlainPlaster, -22.00, 3.45, OZ, false, null, true);
    hBox(0.18, 3.96, 2.66, wallMat, -22.20, 2.00, -2.90 + OZ, false, null, true);
    hBox(0.18, 3.96, 2.66, wallMat, -22.20, 2.00,  2.90 + OZ, false, null, true);
    hBox(0.18, 1.06, 3.24, wallMat, -22.20, 3.45, OZ, false, null, true);
    hBox(0.38, 2.95, 0.14, darkTrim, -22.08, 1.56, -1.56 + OZ, false);
    hBox(0.38, 2.95, 0.14, darkTrim, -22.08, 1.56,  1.56 + OZ, false);
    hBox(0.40, 0.16, 3.28, darkTrim, -22.08, 2.96, OZ, false);
    hBox(0.18, 4.02, 8.20, extStairMat, -21.98, 6.14, -0.10 + OZ, true, null, true);
    const lobbyLight = new THREE.PointLight(0xffcb80, 1.45, 12, 2);
    lobbyLight.position.set(-24.2 + OX, 3.5, OZ); locationGroups.hero_house.add(lobbyLight);
    addFramedDoor(-22.18, 0.16, OZ, Math.PI * 0.5, 2.95, 2.90);

    // Elevador Central (-28 + OX, y, OZ) no olho da Escada em Caracol
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x261d17, metalness: 0.65, roughness: 0.38 });
    [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]].forEach(([dx, dz]) => {
      hBox(0.14, 8.1, 0.14, ironMat, -28.0 + dx, 4.05, dz + OZ, false);
    });
    const elevatorCabin = new THREE.Group();
    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 2.1), parquet); cabFloor.position.y = 0.07; elevatorCabin.add(cabFloor);
    const cabCeil = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 2.1), darkTrim); cabCeil.position.y = 2.65; elevatorCabin.add(cabCeil);
    const cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.55, 2.1), woodReal); cabBack.position.set(-1.0, 1.35, 0); elevatorCabin.add(cabBack);
    const cabL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.55, 0.1), woodReal); cabL.position.set(0, 1.35, -1.0); elevatorCabin.add(cabL);
    const cabR = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.55, 0.1), woodReal); cabR.position.set(0, 1.35, 1.0); elevatorCabin.add(cabR);
    const cabLight = new THREE.PointLight(0xffd796, 1.1, 6, 2); cabLight.position.set(0, 2.35, 0); elevatorCabin.add(cabLight);
    elevatorCabin.position.set(-28.0 + OX, state.elevatorY, OZ);
    locationGroups.hero_house.add(elevatorCabin);
    refs.elevatorCabin = elevatorCabin;

    // Escada em Caracol de madeira com corrimão metálico
    let prevRailPt = null;
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      const ang = Math.PI * 0.16 + t * Math.PI * 1.66;
      const ty = 0.22 + t * 3.80;
      const cx = -28.0 + OX + Math.cos(ang) * 2.62;
      const cz = OZ + Math.sin(ang) * 2.62;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 0.72), woodReal);
      tread.position.set(cx, ty, cz); tread.rotation.y = -ang; tread.receiveShadow = true; locationGroups.hero_house.add(tread);
      const riser = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.22), darkTrim);
      riser.position.set(-28.0 + OX + Math.cos(ang) * 2.10, ty - 0.14, OZ + Math.sin(ang) * 2.10);
      riser.rotation.y = -ang; locationGroups.hero_house.add(riser);
      const rx = -28.0 + OX + Math.cos(ang) * 3.30;
      const rz = OZ + Math.sin(ang) * 3.30;
      if (i % 2 === 0 || i === 25) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.96, 6), ironMat);
        post.position.set(rx, ty + 0.50, rz); locationGroups.hero_house.add(post);
      }
      const railPt = new THREE.Vector3(rx, ty + 0.98, rz);
      if (prevRailPt) {
        const segLen = prevRailPt.distanceTo(railPt);
        const railSeg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, segLen + 0.04), darkTrim);
        railSeg.position.copy(prevRailPt).add(railPt).multiplyScalar(0.5);
        railSeg.lookAt(railPt); locationGroups.hero_house.add(railSeg);
      }
      prevRailPt = railPt;
    }

    // Patamar do 1.º Andar com guarda-corpos
    hBox(3.75, 0.2, 8.1, parquet, -24.08, 4.10, -0.10 + OZ, false);
    hBox(1.25, 0.18, 2.25, parquet, -26.45, 4.10, OZ, false);
    hBox(0.10, 1.04, 2.72, darkTrim, -25.92, 4.72, 2.47 + OZ, true);
    hBox(0.10, 1.04, 1.65, darkTrim, -25.92, 4.72, -3.16 + OZ, true);
    hBox(1.18, 1.02, 0.10, darkTrim, -26.46, 4.71,  1.12 + OZ, true);
    hBox(1.18, 1.02, 0.10, darkTrim, -26.46, 4.71, -1.12 + OZ, true);
    addFramedDoor(-23.8, 4.20, -3.92 + OZ, 0);
    hBox(0.22, 3.82, 7.9, wallMat, -22.22, 6.11, -0.10 + OZ, false, null, true);
    const landLight = new THREE.PointLight(0xffcf8b, 1.15, 9.5, 2);
    landLight.position.set(-23.8 + OX, 7.4, OZ); locationGroups.hero_house.add(landLight);

    // 1.º DIREITO — APARTAMENTO T7 (y = 4.2 até 8.0)
    const Y0 = 4.2, H = 3.8;
    hBox(15.6, 0.22, 20.1, parquet, -30.0, Y0 - 0.11, 13.85 + OZ, false);
    hBox(16.0, 0.24, 20.4, wallMat, -30.0, Y0 + H + 0.12, 13.85 + OZ, false, null, true);

    hBox(0.18, 4.04, 20.16, extLowerSideMat, -37.99, 6.16, 14.00 + OZ, false, null, true);
    hBox(16.16, 4.04, 0.18, extLowerSideMat, -30.0, 6.16, 24.00 + OZ, false, null, true);
    hBox(0.18, 1.08, 20.16, extPlainPlaster, -21.98, 4.68, 14.00 + OZ, false, null, true);
    hBox(0.18, 1.08, 20.16, extPlainPlaster, -21.98, 7.64, 14.00 + OZ, false, null, true);
    hBox(0.18, 1.88, 1.98, extPlainPlaster, -21.98, 6.16, 4.62 + OZ, false, null, true);
    hBox(0.18, 1.88, 14.58, extLowerSideMat, -21.98, 6.16, 16.79 + OZ, false, null, true);

    hBox(0.30, 1.0, 20.2, wallMat, -22.14, Y0 + 0.5, 13.75 + OZ, true, null, true);
    hBox(0.30, 1.0, 20.2, wallMat, -22.14, Y0 + 3.3, 13.75 + OZ, false, null, true);
    hBox(0.30, 1.8, 1.95, wallMat, -22.14, Y0 + 1.9, 4.62 + OZ, true, null, true);
    hBox(0.30, 1.8, 14.35, wallMat, -22.14, Y0 + 1.9, 16.68 + OZ, true, null, true);
    hBox(0.16, 0.1, 3.9, darkTrim, -22.1, Y0 + 1.02, 7.55 + OZ, false);
    hBox(0.16, 0.1, 3.9, darkTrim, -22.1, Y0 + 2.8, 7.55 + OZ, false);
    hBox(0.16, 1.8, 0.08, darkTrim, -22.1, Y0 + 1.9, 7.55 + OZ, false);
    hBox(0.04, 1.75, 3.85, new THREE.MeshStandardMaterial({ color: 0x8bb9d9, transparent: true, opacity: 0.22, roughness: 0.1 }), -22.1, Y0 + 1.9, 7.55 + OZ, false);

    hBox(0.30, H, 20.2, wallMat, -37.86, Y0 + H / 2, 13.75 + OZ, true, null, true);
    hBox(15.46, H, 0.30, wallMat, -30.0, Y0 + H / 2, 23.86 + OZ, true, null, true);
    hBox(11.9, H, 0.32, wallMat, -31.82, Y0 + H / 2, 3.8 + OZ, true, null, true);
    hBox(1.3, H, 0.32, wallMat, -22.88, Y0 + H / 2, 3.8 + OZ, true, null, true);
    hBox(2.45, 1.38, 0.32, wallMat, -24.65, Y0 + 3.11, 3.8 + OZ, false, null, true);
    hBox(2.45, 0.10, 0.36, darkTrim, -24.65, Y0 + 2.40, 3.8 + OZ, false);

    // Divisória Corredor + Portas + Rodapés
    hBox(0.22, H, 2.0, wallMat, -28.0, Y0 + H / 2, 4.9 + OZ, true, null, true);
    hBox(0.22, H, 5.4, wallMat, -28.0, Y0 + H / 2, 10.1 + OZ, true, null, true);
    hBox(0.22, H, 4.0, wallMat, -28.0, Y0 + H / 2, 16.4 + OZ, true, null, true);
    hBox(0.22, H, 3.8, wallMat, -28.0, Y0 + H / 2, 21.9 + OZ, true, null, true);
    [6.0, 12.9, 18.5].forEach(dz => {
      hBox(0.92, 2.25, 0.06, glassDoorMat, -27.46, Y0 + 1.12, dz - 0.12 + OZ, true);
      hBox(0.26, 0.12, 1.56, darkTrim, -28.0, Y0 + 2.30, dz + 0.68 + OZ, false);
      hBox(0.22, 1.44, 1.56, wallMat, -28.0, Y0 + 3.08, dz + 0.68 + OZ, false, null, true);
    });
    hBox(5.9, H, 0.22, wallMat, -25.05, Y0 + H / 2, 12.5 + OZ, true, null, true);
    hBox(5.9, H, 0.22, wallMat, -25.05, Y0 + H / 2, 18.0 + OZ, true, null, true);
    hBox(0.06, 0.16, 8.6, darkTrim, -27.85, Y0 + 0.08, 8.15 + OZ, false);
    hBox(5.7, 0.16, 0.06, darkTrim, -25.1, Y0 + 0.08, 12.35 + OZ, false);

    [7.8, 16.5].forEach(cz => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 6), brassKnobMat);
      rod.position.set(-29.2, Y0 + 3.64, cz + OZ); hAdd(rod);
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 10), brassKnobMat);
      canopy.position.set(-29.2, Y0 + 3.96, cz + OZ); hAdd(canopy);
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 1),
        new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffc66e, emissiveIntensity: 0.9, roughness: 0.2 })
      );
      crystal.position.set(-29.2, Y0 + 3.3, cz + OZ); hAdd(crystal);
      const pl = new THREE.PointLight(0xffcf88, 1.05, 8.5, 2);
      pl.position.set(-29.2, Y0 + 3.1, cz + OZ); hAdd(pl);
    });

    // Sala de Estar + Tapete Persa + Sofá Verde + Mesa de Centro + Louceiro + Candeeiro Carmim
    const rugMat = new THREE.MeshStandardMaterial({
      map: createPersianRugTexture(),
      normalMap: loadImgTex(PBR_BASE + "Fabric032_Normal.jpg", 3, 4, false),
      roughness: 0.94
    });
    hBox(3.4, 0.03, 4.4, rugMat, -25.2, Y0 + 0.02, 8.8 + OZ, false, "Tapete Persa Sala");

    const greenFabric = makePBR(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 3, 2, { color: 0x2d6644, roughness: 0.88 });
    const sofaGroup = new THREE.Group();
    const sBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.38, 0.88), woodReal); sBase.position.set(0, 0.19, 0); sofaGroup.add(sBase);
    [-0.68, 0, 0.68].forEach(ax => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.18, 0.72), greenFabric); seat.position.set(ax, 0.45, 0.05); sofaGroup.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.52, 0.2), greenFabric); back.position.set(ax, 0.76, -0.28); back.rotation.x = -0.14; sofaGroup.add(back);
    });
    [-1.08, 1.08].forEach(ax => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.88), woodReal); arm.position.set(ax, 0.46, 0); sofaGroup.add(arm);
    });
    sofaGroup.rotation.y = Math.PI / 2;
    sofaGroup.position.set(-27.25, Y0, 9.9 + OZ);
    hAdd(sofaGroup);
    hCol(-27.8, -26.7, 8.7 + OZ, 11.1 + OZ, Y0, Y0 + 1.2);
    registerEditable(sofaGroup, "Sofá Verde Sala", "mobilia", "#2d6644");

    const tblGroup = new THREE.Group();
    [[-0.56, -0.3], [0.56, -0.3], [-0.56, 0.3], [0.56, 0.3]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.42, 8), darkTrim);
      leg.position.set(lx, 0.21, lz); tblGroup.add(leg);
    });
    const tFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.74), darkTrim); tFrame.position.y = 0.42; tblGroup.add(tFrame);
    const tGlass = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.03, 0.62), new THREE.MeshStandardMaterial({ color: 0xaad8ec, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.2 }));
    tGlass.position.y = 0.455; tblGroup.add(tGlass);
    tblGroup.rotation.y = Math.PI / 2;
    tblGroup.position.set(-25.55, Y0, 9.9 + OZ);
    hAdd(tblGroup);
    hCol(-25.95, -25.15, 9.2 + OZ, 10.6 + OZ, Y0, Y0 + 0.6);
    registerEditable(tblGroup, "Mesa Centro Vidro", "mobilia", "#3b2416");

    hBox(0.56, 2.25, 1.45, darkTrim, -27.55, Y0 + 1.12, 4.75 + OZ, true, "Louceiro Clássico");
    hBox(0.06, 1.0, 1.20, new THREE.MeshStandardMaterial({ color: 0x6f8d9c, transparent: true, opacity: 0.35, roughness: 0.1 }), -27.25, Y0 + 1.62, 4.75 + OZ, false);

    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.16, 1.68, 10), darkTrim);
    lampPole.position.set(-22.65, Y0 + 0.84, 4.45 + OZ); hAdd(lampPole);
    const redShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.35, 0.4, 14),
      new THREE.MeshStandardMaterial({ color: 0x991820, emissive: 0xd9382e, emissiveIntensity: 0.9 })
    );
    redShade.position.set(-22.65, Y0 + 1.72, 4.45 + OZ); hAdd(redShade);
    hCol(-23.08, -22.22, 4.02 + OZ, 4.88 + OZ, Y0, Y0 + 2.0);
    const salaLight = new THREE.PointLight(0xffa662, 1.45, 11.0, 2);
    salaLight.position.set(-23.6, Y0 + 2.1, 6.2 + OZ); hAdd(salaLight);

    // Piano Vertical Preto
    const pianoGroup = new THREE.Group();
    const pianoBlack = new THREE.MeshStandardMaterial({ color: 0x101116, roughness: 0.18, metalness: 0.42 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.22 });
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.34, 1.58), pianoBlack); pBody.position.set(0, 0.67, 0); pianoGroup.add(pBody);
    const pKeys = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 1.36), new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.25 }));
    pKeys.position.set(-0.36, 0.76, 0); pianoGroup.add(pKeys);
    for (let k = -0.58; k <= 0.58; k += 0.12) {
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.04), pianoBlack);
      bk.position.set(-0.32, 0.82, k); pianoGroup.add(bk);
    }
    [-0.1, 0.1].forEach(pz => {
      const pedM = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.05), brassMat);
      pedM.position.set(-0.35, 0.08, pz); pianoGroup.add(pedM);
    });
    const candleMat = new THREE.MeshStandardMaterial({ color: 0xfff8e8, emissive: 0xffc970, emissiveIntensity: 0.95 });
    [-0.95, 0.95].forEach(cz => {
      const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.06, 8), brassMat); holder.position.set(0.16, 1.52, cz); pianoGroup.add(holder);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.24, 8), candleMat); c.position.set(0.16, 1.66, cz); pianoGroup.add(c);
    });
    const pLampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.78, 8), brassMat);
    pLampStem.position.set(0.18, 1.72, 0); pianoGroup.add(pLampStem);
    const pLampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.30, 8), brassMat);
    pLampArm.rotation.z = Math.PI / 2; pLampArm.position.set(0.05, 2.10, 0); pianoGroup.add(pLampArm);
    const pLamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.22, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: 0xb8bdc6, metalness: 0.85, roughness: 0.22, emissive: 0xffdfa8, emissiveIntensity: 0.7 })
    );
    pLamp.position.set(-0.08, 2.04, 0); pianoGroup.add(pLamp);
    const pianoLight = new THREE.PointLight(0xffd796, 1.25, 7.0, 2);
    pianoLight.position.set(-0.45, 2.0, 0); pianoGroup.add(pianoLight);
    const mintWood = new THREE.MeshStandardMaterial({ color: 0x7cb89a, roughness: 0.58 });
    [[-1.08, 0], [-1.08, -0.8], [-1.08, 0.8]].forEach(([cx, cz]) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.44), mintWood); seat.position.set(cx, 0.46, cz); pianoGroup.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.44), mintWood); back.position.set(cx - 0.19, 0.72, cz); pianoGroup.add(back);
      [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 6), mintWood);
        leg.position.set(cx + lx, 0.23, cz + lz); pianoGroup.add(leg);
      });
    });
    pianoGroup.position.set(-22.75, Y0, 10.4 + OZ);
    hAdd(pianoGroup);
    hCol(-23.5, -22.2, 9.4 + OZ, 11.4 + OZ, Y0, Y0 + 2);
    registerEditable(pianoGroup, "Piano Vertical 1.º Direito", "piano", "#101116");

    // Cozinha Detalhada + Ventoinha
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd0d6de, metalness: 0.88, roughness: 0.20 });
    const stoveMat = new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.35, metalness: 0.55 });
    const fridgeMat = new THREE.MeshStandardMaterial({ color: 0xdfe8e2, roughness: 0.32, metalness: 0.16 });
    hBox(5.45, 0.054, 5.15, kitchenTile, -25.1, Y0 + 0.033, 15.25 + OZ, false);
    hBox(0.75, 0.9, 3.7, darkTrim, -22.7, Y0 + 0.45, 14.75 + OZ, true, "Armários Cozinha");
    hBox(0.80, 0.08, 3.76, new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.2, metalness: 0.25 }), -22.7, Y0 + 0.93, 14.75 + OZ, false);
    [-1.35, -0.45, 0.45, 1.35].forEach(dz => {
      hBox(0.04, 0.72, 0.78, woodReal, -23.09, Y0 + 0.45, 14.75 + dz + OZ, false);
      hBox(0.04, 0.04, 0.12, brassMat, -23.12, Y0 + 0.68, 14.75 + dz + OZ, false);
      hBox(0.42, 0.76, 0.82, darkTrim, -22.52, Y0 + 2.12, 14.75 + dz + OZ, false);
    });
    hBox(0.50, 0.04, 0.68, chromeMat, -22.72, Y0 + 0.97, 13.85 + OZ, false);
    const kTapPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.32, 8), chromeMat);
    kTapPost.position.set(-22.48, Y0 + 1.12, 13.85 + OZ); hAdd(kTapPost);
    const kTapSpout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.03), chromeMat);
    kTapSpout.position.set(-22.58, Y0 + 1.26, 13.85 + OZ); hAdd(kTapSpout);
    hBox(0.54, 0.04, 0.68, stoveMat, -22.72, Y0 + 0.97, 15.65 + OZ, false);
    [[-0.14, -0.16], [0.14, -0.16], [-0.14, 0.16], [0.14, 0.16]].forEach(([bx, bz]) => {
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.025, 10), chromeMat);
      burner.position.set(-22.72 + bx, Y0 + 1.00, 15.65 + bz + OZ); hAdd(burner);
    });
    hBox(0.58, 0.18, 0.86, chromeMat, -22.62, Y0 + 1.98, 15.65 + OZ, false);
    hBox(0.76, 1.88, 0.82, fridgeMat, -22.72, Y0 + 0.94, 17.20 + OZ, true, "Frigorífico Cozinha");
    hBox(0.05, 0.02, 0.80, stoveMat, -23.10, Y0 + 1.32, 17.20 + OZ, false);
    hBox(0.05, 0.32, 0.04, chromeMat, -23.13, Y0 + 1.04, 16.92 + OZ, false);
    hBox(0.05, 0.24, 0.04, chromeMat, -23.13, Y0 + 1.56, 16.92 + OZ, false);

    const ceilingFanBlades = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 12), brassMat);
    ceilingFanBlades.add(hub);
    const fanRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8), brassMat);
    fanRod.position.y = 0.28; ceilingFanBlades.add(fanRod);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 0.18), darkTrim);
      blade.rotation.y = (i * Math.PI) / 2;
      blade.position.set(Math.cos((i * Math.PI) / 2) * 0.55, 0, Math.sin((i * Math.PI) / 2) * 0.55);
      ceilingFanBlades.add(blade);
    }
    ceilingFanBlades.position.set(-25.1, Y0 + 3.45, 15.2 + OZ); hAdd(ceilingFanBlades);
    refs.ceilingFanBlades = ceilingFanBlades;
    const kitchenLight = new THREE.PointLight(0xffe0b0, 1.3, 8.5, 2);
    kitchenLight.position.set(-25.1, Y0 + 3.15, 15.2 + OZ); hAdd(kitchenLight);

    // Casa de Banho Lisboeta Completa
    const porcMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.18, metalness: 0.06 });
    const tubInnerMat = new THREE.MeshStandardMaterial({ color: 0xdbe7f2, roughness: 0.22 });
    const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xcfe4f5, roughness: 0.06, metalness: 0.88, emissive: 0x3b5870, emissiveIntensity: 0.25 });
    hBox(5.45, 0.054, 5.45, azulejo, -25.1, Y0 + 0.033, 20.9 + OZ, false);
    hBox(0.05, 1.55, 5.45, azulejo, -22.34, Y0 + 0.78, 20.9 + OZ, false);
    hBox(5.45, 1.55, 0.05, azulejo, -25.10, Y0 + 0.78, 23.66 + OZ, false);
    hBox(5.45, 1.55, 0.05, azulejo, -25.10, Y0 + 0.78, 18.14 + OZ, false);
    const tubX = -23.4, tubZ = 22.9 + OZ;
    hBox(1.82, 0.14, 0.86, tubInnerMat, tubX, Y0 + 0.08, tubZ, false);
    hBox(1.82, 0.56, 0.09, porcMat, tubX, Y0 + 0.28, tubZ - 0.39, false);
    hBox(1.82, 0.56, 0.09, porcMat, tubX, Y0 + 0.28, tubZ + 0.39, false);
    hBox(0.09, 0.56, 0.86, porcMat, tubX - 0.87, Y0 + 0.28, tubZ, false);
    hBox(0.09, 0.56, 0.86, porcMat, tubX + 0.87, Y0 + 0.28, tubZ, false);
    hCol(tubX - 0.94, tubX + 0.94, tubZ - 0.46, tubZ + 0.46, Y0, Y0 + 0.9);
    const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 10), chromeMat);
    drain.position.set(tubX + 0.62, Y0 + 0.16, tubZ); hAdd(drain);
    const shPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.45, 8), chromeMat);
    shPipe.position.set(tubX + 0.82, Y0 + 1.25, tubZ); hAdd(shPipe);
    const shHead = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.10, 10), chromeMat);
    shHead.position.set(tubX + 0.68, Y0 + 1.94, tubZ); shHead.rotation.z = 0.45; hAdd(shHead);
    hBox(0.92, 0.78, 0.54, darkTrim, -24.2, Y0 + 0.39, 18.46 + OZ, true);
    hBox(0.74, 0.12, 0.46, porcMat, -24.2, Y0 + 0.84, 18.46 + OZ, false);
    const wcTap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.18, 8), chromeMat);
    wcTap.position.set(-24.2, Y0 + 0.98, 18.30 + OZ); hAdd(wcTap);
    hBox(0.88, 1.05, 0.06, darkTrim, -24.2, Y0 + 1.66, 18.18 + OZ, false);
    hBox(0.76, 0.92, 0.04, mirrorMat, -24.2, Y0 + 1.66, 18.21 + OZ, false);
    const wcBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.40, 10), porcMat);
    wcBase.position.set(-22.78, Y0 + 0.20, 20.6 + OZ); hAdd(wcBase);
    hBox(0.42, 0.07, 0.38, porcMat, -22.78, Y0 + 0.42, 20.6 + OZ, false);
    hBox(0.18, 0.46, 0.38, porcMat, -22.52, Y0 + 0.62, 20.6 + OZ, true);
    const wcLight = new THREE.PointLight(0xd4e8ff, 1.05, 7.5, 2);
    wcLight.position.set(-25.1, Y0 + 3.1, 20.8 + OZ); hAdd(wcLight);

    // 7 Quartos do T7 (Regra estrita de escuridão!)
    const sheetMat = makePBR(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 2, 2, { color: 0xc4bdb2, roughness: 0.9 });
    for (let q = 0; q < 7; q++) {
      const zMid = 5.2 + q * 2.8 + OZ;
      if (q > 0) hBox(7.2, H, 0.18, wallMat, -34.2, Y0 + H / 2, zMid - 1.4, true, null, true);
      hBox(0.2, H, 1.5, wallMat, -30.5, Y0 + H / 2, zMid - 0.55, true, null, true);
      hBox(2.0, 0.5, 1.25, darkTrim, -35.8, Y0 + 0.25, zMid, true, `Cama Quarto ${q + 1}`);
      hBox(1.9, 0.18, 1.15, sheetMat, -35.8, Y0 + 0.56, zMid, false);
      if (q === 0) {
        const bedroomLampLight = new THREE.PointLight(0xffb778, 0.0, 7.5, 2);
        bedroomLampLight.position.set(-34.2 + OX, Y0 + 1.6, zMid);
        locationGroups.hero_house.add(bedroomLampLight);
        refs.bedroomLampLight = bedroomLampLight;
      }
    }
    refs.defaultAddTarget = null;
  }

  function buildVenues(ctx) {
    const {
      THREE, refs,
      TEX_BASE, PBR_BASE,
      SLANT_YAW, EL_CX, EL_CZ, elToWorld,
      GAR_CX, GAR_CZ, garToWorld,
      PA_CX, PA_CZ, PA_YAW, paToWorld,
      makeBox, addCollider, makePBR,
      registerEditable, createRedObjectArrow,
      locationGroups, locationLights, exteriorLights,
      cameraWallMeshes, clubSpotlights
    } = ctx;

    const makeNeonSign = (txt, bg, fg, w, h) => {
      const cv = document.createElement("canvas");
      cv.width = 512; cv.height = 128;
      const g = cv.getContext("2d");
      g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
      g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(8, 8, 496, 112);
      g.fillStyle = fg; g.font = "bold 36px Helvetica, Arial, sans-serif";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(txt, 256, 66, 468);
      const tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      return new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
    };

    const addRotBox = (parentGroup, toW, w, h, d, mat, lx, ly, lz, collide = false, editName = null, camBlock = false) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(lx, ly, lz);
      m.receiveShadow = true;
      parentGroup.add(m);
      const hw = w * 0.5, hd = d * 0.5;
      const p0 = toW(lx - hw, lz - hd);
      const p1 = toW(lx + hw, lz - hd);
      const p2 = toW(lx + hw, lz + hd);
      const p3 = toW(lx - hw, lz + hd);
      const poly = [[p0.x, p0.z], [p1.x, p1.z], [p2.x, p2.z], [p3.x, p3.z]];
      const minX = Math.min(p0.x, p1.x, p2.x, p3.x), maxX = Math.max(p0.x, p1.x, p2.x, p3.x);
      const minZ = Math.min(p0.z, p1.z, p2.z, p3.z), maxZ = Math.max(p0.z, p1.z, p2.z, p3.z);
      if (collide) addCollider(minX, maxX, minZ, maxZ, ly - h * 0.5, ly + h * 0.5, poly);
      if (camBlock || collide || h >= 0.35) {
        const wc = toW(lx, lz);
        m.userData._cx = wc.x;
        m.userData._cz = wc.z;
        m.userData._rad = Math.hypot(w, d) * 0.5 + 6;
        cameraWallMeshes.push(m);
      }
      if (editName) registerEditable(m, editName, "arquitetura");
      return m;
    };

    // 1. BAR «MUSIC BOX»
    const ext1 = makePBR(PBR_BASE + "Bricks029_Color.jpg", PBR_BASE + "Bricks029_Normal.jpg", 3, 2, { color: 0xb05336 });
    const woodW = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 2, { color: 0x4d2e1e });
    const floorW = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 4, { color: 0x6b4c35 });
    const roofTile = makePBR(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 4, 3);
    const doorDarkMat = new THREE.MeshStandardMaterial({ color: 0x2b1710, roughness: 0.58 });

    refs.defaultAddTarget = locationGroups.musicbox;
    makeBox(17.6, 0.18, 15.2, floorW, -19.0, 0.11, -12.85, false);
    makeBox(18.2, 0.36, 15.8, roofTile, -19.0, 4.42, -12.85, false, null, true);
    makeBox(18.0, 4.22, 0.38, woodW, -19.0, 2.13, -20.4, true, null, true);
    makeBox(0.38, 4.22, 15.6, woodW, -27.8, 2.13, -12.85, true, null, true);
    makeBox(0.38, 4.22, 15.6, woodW, -10.2, 2.13, -12.85, true, null, true);
    makeBox(6.6, 4.22, 0.40, ext1, -24.7, 2.13, -5.1, true, null, true);
    makeBox(6.6, 4.22, 0.40, ext1, -13.3, 2.13, -5.1, true, null, true);
    makeBox(4.8, 1.15, 0.40, ext1, -19.0, 3.66, -5.1, false, null, true);
    makeBox(4.7, 3.05, 0.12, doorDarkMat, -19.0, 1.55, -5.1, false);
    makeBox(8.8, 1.15, 1.10, woodW, -19.0, 0.58, -17.1, true, "Balcão Music Box");
    // Novo Palco do Music Box (estreia M1 em Modo Fácil) junto à parede Este
    const mbStageMat = new THREE.MeshStandardMaterial({ color: 0x261714, roughness: 0.55 });
    const mbStageTrim = new THREE.MeshStandardMaterial({ color: 0x111218, emissive: 0xff8c42, emissiveIntensity: 0.55 });
    makeBox(3.4, 0.34, 5.8, mbStageMat, -12.6, 0.37, -12.2, false, "Palco Music Box");
    makeBox(3.5, 0.06, 5.9, mbStageTrim, -12.6, 0.52, -12.2, false);
    makeBox(0.75, 0.92, 1.85, new THREE.MeshStandardMaterial({ color: 0x141016, emissive: 0xf59e0b, emissiveIntensity: 0.45 }), -13.6, 0.98, -12.2, true, "Mesa Som Music Box");
    createRedObjectArrow(-12.8, 2.55, -12.2, "musicbox");
    const mbL = new THREE.PointLight(0xffa652, 2.1, 16, 1.8); mbL.position.set(-19.0, 3.6, -12.8); locationGroups.musicbox.add(mbL);
    const mbStageL1 = new THREE.PointLight(0xff7733, 2.0, 12, 1.6); mbStageL1.position.set(-13.0, 3.3, -10.5); locationGroups.musicbox.add(mbStageL1);
    const mbStageL2 = new THREE.PointLight(0xec4899, 1.8, 12, 1.6); mbStageL2.position.set(-13.0, 3.3, -13.9); locationGroups.musicbox.add(mbStageL2);

    refs.defaultAddTarget = refs.exteriorShellGroup;
    makeBox(18.2, 0.36, 15.8, roofTile, -19.0, 4.42, -12.85, false, "Telhado Music Box (R/C)", false);
    makeBox(6.6, 4.22, 0.40, ext1, -24.7, 2.13, -5.1, false, null, true);
    makeBox(6.6, 4.22, 0.40, ext1, -13.3, 2.13, -5.1, false, null, true);
    makeBox(4.8, 1.15, 0.40, ext1, -19.0, 3.66, -5.1, false, null, true);
    makeBox(4.7, 3.05, 0.12, doorDarkMat, -19.0, 1.55, -5.1, false);
    const mbSign = makeNeonSign("MUSIC BOX · PINK STREET", "#140c0a", "#ff8c42", 6.2, 1.2);
    mbSign.position.set(-19.0, 3.85, -4.75); refs.exteriorShellGroup.add(mbSign);
    const mbExt = new THREE.PointLight(0xff7733, 2.0, 18, 1.8); mbExt.position.set(-19.0, 3.7, -2.0); refs.exteriorShellGroup.add(mbExt);

    const tMat = new THREE.MeshStandardMaterial({ color: 0x22252c, metalness: 0.65, roughness: 0.35 });
    const uMat = makePBR(PBR_BASE + "Fabric032_Color.jpg", PBR_BASE + "Fabric032_Normal.jpg", 2, 2, { color: 0x8f1d22 });
    const tTopGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.06, 12);
    const tLegGeo = new THREE.CylinderGeometry(0.06, 0.14, 0.78, 8);
    const tUmbGeo = new THREE.ConeGeometry(1.32, 0.45, 10);
    const tPoleGeo = new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6);
    [-26.2, -23.0, -15.0, -11.8].forEach((tx, i) => {
      const g = new THREE.Group();
      const top = new THREE.Mesh(tTopGeo, tMat); top.position.y = 0.78; g.add(top);
      const leg = new THREE.Mesh(tLegGeo, tMat); leg.position.y = 0.39; g.add(leg);
      const umb = new THREE.Mesh(tUmbGeo, uMat); umb.position.y = 2.45; g.add(umb);
      const pole = new THREE.Mesh(tPoleGeo, tMat); pole.position.y = 1.2; g.add(pole);
      g.position.set(tx, 0.14, -4.45); refs.exteriorShellGroup.add(g);
      addCollider(tx - 0.65, tx + 0.65, -5.05, -3.85, 0, 2.5);
      registerEditable(g, `Mesa Esplanada Music Box ${i + 1}`, "esplanada", "#8f1d22");
    });

    // 2. DISCOTECA «ELOCUENTE» (2 ANDARES — FESTA A SÉRIO NO 2.º PISO VIP)
    const darkClub = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 3, 2, { color: 0x1e1928, roughness: 0.85 });
    const ext2 = makePBR(TEX_BASE + "facade_2.png", TEX_BASE + "facade_2_normal.png", 3, 2, { color: 0x6d36a8, emissiveMap: TEX_BASE + "facade_2_emission.png", emissiveIntensity: 0.45 });
    const elGroup = new THREE.Group();
    elGroup.position.set(EL_CX, 0, EL_CZ);
    elGroup.rotation.y = SLANT_YAW;
    refs.exteriorShellGroup.add(elGroup);

    addRotBox(elGroup, elToWorld, 47.88, 9.6, 58.18, ext2,  0.00, 4.80, -43.09, true, "Ala Norte Elocuente", true);
    addRotBox(elGroup, elToWorld, 47.88, 9.6, 46.18, ext2,  0.00, 4.80,  37.09, true, "Ala Sul Elocuente", true);
    addRotBox(elGroup, elToWorld, 19.94, 9.6, 28.00, ext2, 13.97, 4.80,   0.00, true, "Ala Traseira Elocuente", true);
    addRotBox(elGroup, elToWorld, 27.94, 2.4, 28.00, ext2, -9.97, 8.40,   0.00, false, "Discoteca Elocuente (2.º Piso)");
    addRotBox(elGroup, elToWorld, 0.42, 9.2, 11.2, ext2, -23.74, 4.62, -8.4, true, null, true);
    addRotBox(elGroup, elToWorld, 0.42, 9.2, 11.2, ext2, -23.74, 4.62,  8.4, true, null, true);
    addRotBox(elGroup, elToWorld, 0.42, 5.6,  5.6, ext2, -23.74, 6.42,  0.0, false, null, true);
    addRotBox(elGroup, elToWorld, 0.14, 3.6,  5.5, doorDarkMat, -23.74, 1.82, 0.0, false);
    const elSign = makeNeonSign("ELOCUENTE · CLUB", "#12091c", "#e879f9", 7.2, 1.4);
    elSign.position.set(-24.08, 4.35, 0); elSign.rotation.y = -Math.PI / 2; elGroup.add(elSign);
    const elEntPt = elToWorld(-26.0, 0);
    const entL = new THREE.PointLight(0xc850ff, 2.5, 24, 1.8); entL.position.set(elEntPt.x, 3.8, elEntPt.z); refs.exteriorShellGroup.add(entL);

    const elIntGroup = new THREE.Group();
    elIntGroup.position.set(EL_CX, 0, EL_CZ);
    elIntGroup.rotation.y = SLANT_YAW;
    locationGroups.elecuente.add(elIntGroup);
    addRotBox(elIntGroup, elToWorld, 27.8, 0.18, 27.8, new THREE.MeshStandardMaterial({ color: 0x16141f, roughness: 0.4 }), -9.97, 0.11, 0, false);
    addRotBox(elIntGroup, elToWorld, 28.0, 0.28, 28.0, darkClub, -9.97, 9.35, 0, false, null, true);
    addRotBox(elIntGroup, elToWorld, 28.0, 9.2, 0.40, darkClub, -9.97, 4.62, -13.9, false, null, true);
    addRotBox(elIntGroup, elToWorld, 28.0, 9.2, 0.40, darkClub, -9.97, 4.62,  13.9, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.40, 9.2, 28.0, darkClub,   3.95, 4.62,   0.0, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.42, 9.2, 11.2, ext2, -23.74, 4.62, -8.4, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.42, 9.2, 11.2, ext2, -23.74, 4.62,  8.4, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.42, 5.6,  5.6, ext2, -23.74, 6.42,  0.0, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.14, 3.6,  5.5, doorDarkMat, -23.74, 1.82, 0.0, false);

    // Balcão R/C (1.º andar — entrada calma antes da festa VIP lá em cima)
    addRotBox(elIntGroup, elToWorld, 5.2, 1.12, 0.92, new THREE.MeshStandardMaterial({ color: 0x1e142e, roughness: 0.4 }), -12.0, 0.72, -12.2, true, "Balcão R/C Elocuente");
    addRotBox(elIntGroup, elToWorld, 5.3, 0.06, 1.00, new THREE.MeshStandardMaterial({ color: 0x100c18, emissive: 0xc850ff, emissiveIntensity: 0.55 }), -12.0, 1.30, -12.2, false);

    const chkCv = document.createElement("canvas");
    chkCv.width = 128; chkCv.height = 128;
    const chkG = chkCv.getContext("2d");
    for (let cy = 0; cy < 8; cy++) {
      for (let cx = 0; cx < 8; cx++) {
        chkG.fillStyle = (cx + cy) % 2 === 0 ? "#2a2040" : "#0d0b14";
        chkG.fillRect(cx * 16, cy * 16, 16, 16);
      }
    }
    const chkTex = new THREE.CanvasTexture(chkCv);
    chkTex.encoding = THREE.sRGBEncoding;
    const danceFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(14.0, 16.0),
      new THREE.MeshStandardMaterial({ map: chkTex, roughness: 0.34, metalness: 0.22 })
    );
    danceFloor.rotation.x = -Math.PI / 2;
    danceFloor.position.set(-11.5, 0.225, -1.0);
    elIntGroup.add(danceFloor);

    // 2.º PISO VIP + ESCADA LUMINOSA SUL (Z = 11.4, X = -16.0 -> -4.0)
    const vipFloorMat = new THREE.MeshStandardMaterial({ color: 0x1a1026, roughness: 0.38, metalness: 0.18 });
    const vipRailMat = new THREE.MeshStandardMaterial({ color: 0x221633, emissive: 0xec4899, emissiveIntensity: 0.32, roughness: 0.45 });
    // Laje principal do 2.º Piso (superfície 4.65) + patamar de saída das escadas
    addRotBox(elIntGroup, elToWorld, 27.6, 0.24, 23.0, vipFloorMat, -9.90, 4.53, -2.4, false, "2.º Piso VIP Elocuente", true);
    addRotBox(elIntGroup, elToWorld,  7.9, 0.24,  4.8, vipFloorMat, -0.05, 4.53, 11.5, false, "Patamar VIP Elocuente", true);
    // Guarda de segurança junto ao vão das escadas (só colide acima de Y=4.5 para não bloquear R/C!)
    addRotBox(elIntGroup, elToWorld, 19.6, 1.05, 0.22, vipRailMat, -13.9, 5.18, 9.05, true, null, true);

    // 16 Degraus iluminados a néon rosa/violeta a subir do R/C (0.22) ao 2.º Piso (4.65)
    const stepMat = new THREE.MeshStandardMaterial({ color: 0x1f142d, emissive: 0x9333ea, emissiveIntensity: 0.36, roughness: 0.4 });
    for (let si = 0; si < 16; si++) {
      const sx = -15.62 + si * 0.75;
      const sy = 0.22 + (si + 0.5) * (4.43 / 16);
      addRotBox(elIntGroup, elToWorld, 0.80, 0.30, 3.0, stepMat, sx, sy - 0.14, 11.4, false);
    }
    const stairBanner = makeNeonSign("▲ 2.º PISO VIP · FESTA", "#160724", "#f472b6", 4.8, 0.85);
    stairBanner.position.set(-15.5, 3.1, 11.4); stairBanner.rotation.y = -Math.PI / 2; elIntGroup.add(stairBanner);

    // Pista, Balcão VIP e Palco DJ no 2.º Piso VIP (superfície 4.65 / palco 5.10)
    const vipDanceFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(13.0, 14.5),
      new THREE.MeshStandardMaterial({ map: chkTex, emissive: 0x2e1065, emissiveIntensity: 0.35, roughness: 0.28, metalness: 0.30 })
    );
    vipDanceFloor.rotation.x = -Math.PI / 2;
    vipDanceFloor.position.set(-11.5, 4.665, -1.5);
    elIntGroup.add(vipDanceFloor);

    addRotBox(elIntGroup, elToWorld, 5.4, 1.12, 0.92, new THREE.MeshStandardMaterial({ color: 0x241038, roughness: 0.35 }), -12.0, 5.21, -12.2, true, "Balcão VIP 2.º Piso Elocuente");
    addRotBox(elIntGroup, elToWorld, 5.5, 0.06, 1.00, new THREE.MeshStandardMaterial({ color: 0x100c18, emissive: 0x38bdf8, emissiveIntensity: 0.72 }), -12.0, 5.79, -12.2, false);

    addRotBox(elIntGroup, elToWorld, 5.2, 0.44, 13.0, new THREE.MeshStandardMaterial({ color: 0x1a1626, roughness: 0.5 }), 1.2, 4.88, -1.0, false, "Palco VIP Elocuente");
    addRotBox(elIntGroup, elToWorld, 1.0, 1.1, 3.4, new THREE.MeshStandardMaterial({ color: 0x0d0e14, emissive: 0xec4899, emissiveIntensity: 0.78 }), -0.2, 5.65, -1.0, true, "Mesa DJ VIP Elocuente");
    const djWorld = elToWorld(1.2, -1.0);
    createRedObjectArrow(djWorld.x, 7.1, djWorld.z, "elecuente");

    [0xc850ff, 0xec4899, 0x38bdf8].forEach((col, i) => {
      const lx = -16.0 + i * 5.0;
      const wp = elToWorld(lx, (i - 1) * 5.5);
      const pl = new THREE.PointLight(col, 2.3, 22, 1.8);
      pl.position.set(wp.x, 4.2, wp.z);
      pl.userData.elLocalX = lx;
      locationGroups.elecuente.add(pl);
      clubSpotlights.push(pl);
    });

    // 3. GARAGEM DO VIDEOCLIP
    const conc = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 4, 2, { color: 0x525d56, roughness: 0.90 });
    const garExt = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 4, 2, { color: 0x5c7a62, roughness: 0.86 });
    const garGroup = new THREE.Group();
    garGroup.position.set(GAR_CX, 0, GAR_CZ);
    garGroup.rotation.y = SLANT_YAW;
    refs.exteriorShellGroup.add(garGroup);

    addRotBox(garGroup, garToWorld, 38.30, 4.8, 142.68, garExt, -13.15, 2.40,  -5.34, true, "Corpo SW Garagem", true);
    addRotBox(garGroup, garToWorld, 26.30, 4.8,  54.68, garExt,  19.15, 2.40, -49.34, true, "Ala NW Garagem", true);
    addRotBox(garGroup, garToWorld, 26.30, 4.8,  66.70, garExt,  19.15, 2.40,  32.65, true, "Ala SE Garagem", true);
    addRotBox(garGroup, garToWorld, 26.0, 0.14, 21.1, makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 3, 3, { roughness: 0.58 }), 19.15, 0.09, -11.35, false);
    addRotBox(garGroup, garToWorld, 26.6, 0.40, 21.6, conc, 19.15, 4.66, -11.35, false, "Teto Garagem Videoclip", true);
    addRotBox(garGroup, garToWorld, 0.42, 4.68, 6.55, garExt, 32.10, 2.34, -18.725, true, null, true);
    addRotBox(garGroup, garToWorld, 0.42, 4.68, 6.55, garExt, 32.10, 2.34,  -3.975, true, null, true);
    addRotBox(garGroup, garToWorld, 0.42, 0.96, 8.20, garExt, 32.10, 4.18, -11.35,  false, null, true);
    const garSign = makeNeonSign("GARAGEM · VIDEOCLIP", "#0f2918", "#f2b705", 7.2, 1.3);
    garSign.position.set(32.48, 4.95, -11.35); garSign.rotation.y = Math.PI / 2; garGroup.add(garSign);

    const doorMat = makePBR(PBR_BASE + "DE20F1GarageDoor00001.jpg", PBR_BASE + "CorrugatedSteel005_Normal.jpg", 1, 1, { metalness: 0.5, roughness: 0.48 });
    const garageDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.85, 8.0), doorMat);
    garageDoorMesh.position.set(32.10, 1.92, -11.35);
    garGroup.add(garageDoorMesh);
    registerEditable(garageDoorMesh, "Porta Automática Garagem", "garagem", "#666c75");
    refs.garageDoorMesh = garageDoorMesh;

    const garTargetW = garToWorld(18.5, -11.35);
    refs.garageRepairCenter = { x: garTargetW.x, y: 0.14, z: garTargetW.z };
    const spot1 = new THREE.SpotLight(0xffffff, 4.2, 28, Math.PI / 3.2, 0.45, 1.2);
    spot1.position.set(garTargetW.x, 4.5, garTargetW.z); spot1.target.position.set(garTargetW.x, 0, garTargetW.z);
    refs.exteriorShellGroup.add(spot1); refs.exteriorShellGroup.add(spot1.target);
    const halo = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.8, 32), new THREE.MeshBasicMaterial({ color: 0xf2b705, side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2; halo.position.set(garTargetW.x, 0.19, garTargetW.z); refs.exteriorShellGroup.add(halo);

    const camMat = new THREE.MeshStandardMaterial({ color: 0x16171d, metalness: 0.75, roughness: 0.3 });
    addRotBox(garGroup, garToWorld, 0.65, 0.32, 0.45, camMat, 13.0, 1.55, -5.5, false, "Câmara de Cinema");
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.42, 1.45, 6), camMat);
    tr.position.set(13.0, 0.72, -5.5); garGroup.add(tr);

    // 4. TASCA DO CAIS
    const addTascaIntBox = (w, h, d, mat, x, y, z, collide = false, editName = null, camBlock = false) =>
      addRotBox(locationGroups.tasca, (lx, lz) => ({ x: lx, z: lz }), w, h, d, mat, x, y, z, collide, editName, camBlock);
    const addTascaExtBox = (w, h, d, mat, x, y, z) =>
      addRotBox(refs.exteriorShellGroup, (lx, lz) => ({ x: lx, z: lz }), w, h, d, mat, x, y, z, false, null, true);
    const tsExtMat = makePBR(TEX_BASE + "facade_1.png", TEX_BASE + "facade_1_normal.png", 2, 1, { color: 0x0f766e, roughness: 0.78 });
    const tsWallMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.85 });
    const tsTileMat = new THREE.MeshStandardMaterial({ color: 0x1e4e68, roughness: 0.55 });
    const tsFloorMat = new THREE.MeshStandardMaterial({ color: 0x7c4a32, roughness: 0.65 });
    const tsCeilMat = new THREE.MeshStandardMaterial({ color: 0x2a1d15, roughness: 0.9 });
    const tsWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.55 });
    const tsMarbleMat = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.32 });
    const tsClothMat = new THREE.MeshStandardMaterial({ color: 0xb8292f, roughness: 0.85 });

    addTascaIntBox(18.0, 0.16, 20.0, tsFloorMat, 203.82, 0.08, 110.20, false);
    addTascaIntBox(18.0, 0.24, 20.0, tsCeilMat,  203.82, 4.30, 110.20, false, null, true);
    addTascaIntBox(18.0, 4.4, 0.36, tsWallMat,   203.82, 2.20, 100.38, true, null, true);
    addTascaIntBox(18.0, 4.4, 0.36, tsWallMat,   203.82, 2.20, 120.02, true, null, true);
    addTascaIntBox(0.36, 4.4, 20.0, tsWallMat,   212.64, 2.20, 110.20, true, null, true);
    addTascaIntBox(17.6, 1.35, 0.08, tsTileMat,  203.82, 0.78, 100.60, false);
    addTascaIntBox(17.6, 1.35, 0.08, tsTileMat,  203.82, 0.78, 119.80, false);
    addTascaIntBox(0.08, 1.35, 19.6, tsTileMat,  212.42, 0.78, 110.20, false);
    addTascaIntBox(0.36, 4.4, 7.70, tsExtMat,    195.00, 2.20, 104.05, true, null, true);
    addTascaIntBox(0.36, 4.4, 7.70, tsExtMat,    195.00, 2.20, 116.35, true, null, true);
    addTascaIntBox(0.36, 0.90, 4.60, tsExtMat,   195.00, 3.95, 110.20, false, null, true);
    addTascaIntBox(0.14, 3.45, 4.50, doorDarkMat, 195.00, 1.75, 110.20, false);

    addTascaIntBox(0.95, 1.12, 10.4, tsWoodMat,   209.60, 0.72, 110.20, true, "Balcão Tasca do Cais");
    addTascaIntBox(1.08, 0.08, 10.6, tsMarbleMat, 209.60, 1.30, 110.20, false);
    addTascaIntBox(0.42, 2.10, 9.2,  new THREE.MeshStandardMaterial({ color: 0x3b2412, emissive: 0xd97706, emissiveIntensity: 0.4 }), 212.18, 2.15, 110.20, false);
    [106.2, 107.8, 109.4, 111.0, 112.6, 114.2].forEach(sz => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.72, 10), tsWoodMat);
      st.position.set(208.65, 0.52, sz); locationGroups.tasca.add(st);
    });
    [[198.8, 104.2], [203.6, 104.2], [198.8, 116.2], [203.6, 116.2], [206.4, 102.6], [206.4, 117.8]].forEach(([tx, tz], idx) => {
      addTascaIntBox(1.30, 0.08, 1.30, tsClothMat, tx, 0.88, tz, true, `Mesa Tasca ${idx + 1}`);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.72, 8), tsWoodMat);
      leg.position.set(tx, 0.50, tz); locationGroups.tasca.add(leg);
      [-0.95, 0.95].forEach(ox => {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), tsWoodMat);
        ch.position.set(tx + ox, 0.40, tz); locationGroups.tasca.add(ch);
      });
    });
    const tascaIn1 = new THREE.PointLight(0xffcc7a, 2.2, 22, 1.6);
    tascaIn1.position.set(201.5, 3.6, 110.2); locationGroups.tasca.add(tascaIn1);
    const tascaIn2 = new THREE.PointLight(0xffa94d, 2.0, 20, 1.6);
    tascaIn2.position.set(209.0, 3.5, 110.2); locationGroups.tasca.add(tascaIn2);

    addTascaExtBox(0.36, 4.4, 7.70, tsExtMat,    195.00, 2.20, 104.05);
    addTascaExtBox(0.36, 4.4, 7.70, tsExtMat,    195.00, 2.20, 116.35);
    addTascaExtBox(0.36, 0.90, 4.60, tsExtMat,   195.00, 3.95, 110.20);
    addTascaExtBox(0.44, 3.55, 0.16, tsWoodMat,  194.98, 1.78, 107.88);
    addTascaExtBox(0.44, 3.55, 0.16, tsWoodMat,  194.98, 1.78, 112.52);
    addTascaExtBox(0.44, 0.18, 4.80, tsWoodMat,  194.98, 3.52, 110.20);
    addTascaExtBox(0.14, 3.45, 4.50, doorDarkMat, 195.00, 1.75, 110.20);
    addTascaExtBox(18.0, 0.24, 20.0, tsCeilMat,   203.82, 4.30, 110.20);
    const tsSign = makeNeonSign("TASCA DO CAIS · BAR", "#082f2c", "#fbbf24", 5.8, 1.05);
    tsSign.position.set(194.66, 3.96, 110.20); tsSign.rotation.y = -Math.PI / 2; refs.exteriorShellGroup.add(tsSign);
    [104.0, 116.4].forEach(tz => {
      const g = new THREE.Group();
      const top = new THREE.Mesh(tTopGeo, tMat); top.position.y = 0.78; g.add(top);
      const leg = new THREE.Mesh(tLegGeo, tMat); leg.position.y = 0.39; g.add(leg);
      g.position.set(193.9, 0.14, tz); refs.exteriorShellGroup.add(g);
    });
    const tascaL = new THREE.PointLight(0xffb85c, 2.0, 18, 1.7);
    tascaL.position.set(193.2, 3.6, 110.2); refs.exteriorShellGroup.add(tascaL);

    // 5. PENSÃO AMOR
    const paGroup = new THREE.Group();
    paGroup.position.set(PA_CX, 0, PA_CZ);
    paGroup.rotation.y = PA_YAW;
    locationGroups.pensao.add(paGroup);

    const paExtGroup = new THREE.Group();
    paExtGroup.position.set(PA_CX, 0, PA_CZ);
    paExtGroup.rotation.y = PA_YAW;
    refs.exteriorShellGroup.add(paExtGroup);

    const paExtMat = makePBR(TEX_BASE + "facade_1.png", TEX_BASE + "facade_1_normal.png", 2, 1, { color: 0x9c2848, roughness: 0.78 });
    const paVelvetMat = new THREE.MeshStandardMaterial({ color: 0x5c1026, roughness: 0.88 });
    const paFloorMat = new THREE.MeshStandardMaterial({ color: 0x3b2216, roughness: 0.48 });
    const paCarpetMat = new THREE.MeshStandardMaterial({ color: 0x7c1430, roughness: 0.92 });
    const paCeilMat = new THREE.MeshStandardMaterial({ color: 0x1e0e16, roughness: 0.9 });
    const paGoldMat = new THREE.MeshStandardMaterial({ color: 0xd4a448, roughness: 0.35, metalness: 0.65 });
    const paDarkWoodMat = new THREE.MeshStandardMaterial({ color: 0x2b1710, roughness: 0.55 });

    addRotBox(paGroup, paToWorld, 18.0, 0.16, 14.0, paFloorMat, 0, 0.08, 0, false);
    addRotBox(paGroup, paToWorld, 4.4, 0.03, 12.6, paCarpetMat, 0, 0.175, 0.8, false);
    addRotBox(paGroup, paToWorld, 18.0, 0.24, 14.0, paCeilMat, 0, 4.30, 0, false, null, true);
    addRotBox(paGroup, paToWorld, 0.36, 4.4, 14.0, paVelvetMat, -8.82, 2.2, 0, true, null, true);
    addRotBox(paGroup, paToWorld, 0.36, 4.4, 14.0, paVelvetMat,  8.82, 2.2, 0, true, null, true);
    addRotBox(paGroup, paToWorld, 18.0, 4.4, 0.36, paVelvetMat,  0.0,  2.2, -6.82, true, null, true);
    addRotBox(paGroup, paToWorld, 6.7,  4.4, 0.36, paExtMat,    -5.65, 2.2,  6.82, true, null, true);
    addRotBox(paGroup, paToWorld, 6.7,  4.4, 0.36, paExtMat,     5.65, 2.2,  6.82, true, null, true);
    addRotBox(paGroup, paToWorld, 4.6,  0.85, 0.36, paExtMat,    0.0,  3.98, 6.82, false, null, true);
    addRotBox(paGroup, paToWorld, 4.5,  3.5, 0.14, doorDarkMat,  0.0,  1.78, 6.82, false);

    addRotBox(paExtGroup, paToWorld, 6.7, 4.4, 0.36, paExtMat, -5.65, 2.2, 6.82, false, null, true);
    addRotBox(paExtGroup, paToWorld, 6.7, 4.4, 0.36, paExtMat,  5.65, 2.2, 6.82, false, null, true);
    addRotBox(paExtGroup, paToWorld, 4.6, 0.85, 0.36, paExtMat, 0.0,  3.98, 6.82, false, null, true);
    addRotBox(paExtGroup, paToWorld, 0.16, 3.6, 0.44, paGoldMat, -2.32, 1.8, 6.84, false);
    addRotBox(paExtGroup, paToWorld, 0.16, 3.6, 0.44, paGoldMat,  2.32, 1.8, 6.84, false);
    addRotBox(paExtGroup, paToWorld, 4.80, 0.18, 0.44, paGoldMat, 0.0,  3.56, 6.84, false);
    addRotBox(paExtGroup, paToWorld, 4.5,  3.5, 0.14, doorDarkMat, 0.0, 1.78, 6.82, false);
    const paSign = makeNeonSign("PENSÃO AMOR · BAR", "#2a0814", "#ff70a6", 5.8, 1.05);
    paSign.position.set(0, 3.98, 7.12); paExtGroup.add(paSign);

    addRotBox(paGroup, paToWorld, 9.2, 1.12, 0.92, paDarkWoodMat, 0, 0.72, -4.4, true, "Balcão Pensão Amor");
    addRotBox(paGroup, paToWorld, 9.4, 0.08, 1.04, paGoldMat,     0, 1.30, -4.4, false);
    addRotBox(paGroup, paToWorld, 8.2, 2.10, 0.40, new THREE.MeshStandardMaterial({ color: 0x3b1220, emissive: 0x8a1c3c, emissiveIntensity: 0.45 }), 0, 2.15, -6.42, false);
    [-3.6, -2.16, -0.72, 0.72, 2.16, 3.6].forEach(sx => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.72, 10), paVelvetMat);
      st.position.set(sx, 0.52, -3.55); paGroup.add(st);
    });
    [[-5.4, 2.2], [5.4, 2.2], [-5.4, -1.2], [5.4, -1.2]].forEach(([tx, tz], idx) => {
      addRotBox(paGroup, paToWorld, 1.25, 0.08, 1.25, paDarkWoodMat, tx, 0.90, tz, true, `Mesa Pensão Amor ${idx + 1}`);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.72, 8), paGoldMat);
      leg.position.set(tx, 0.52, tz); paGroup.add(leg);
      [-1.0, 1.0].forEach(ox => {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.54), paVelvetMat);
        ch.position.set(tx + ox, 0.42, tz); paGroup.add(ch);
      });
    });
    [-2.5, 2.5].forEach(pz => {
      addRotBox(paGroup, paToWorld, 0.08, 1.35, 1.9, paGoldMat, -8.58, 2.35, pz, false);
      addRotBox(paGroup, paToWorld, 0.08, 1.35, 1.9, paGoldMat,  8.58, 2.35, pz, false);
    });

    const paEntPt = paToWorld(0, 8.8);
    const paEntL = new THREE.PointLight(0xff8ab8, 2.2, 22, 1.7);
    paEntL.position.set(paEntPt.x, 3.8, paEntPt.z); refs.exteriorShellGroup.add(paEntL);
    const paIn1 = paToWorld(0, 1.8);
    const paInL1 = new THREE.PointLight(0xffb074, 2.1, 20, 1.6);
    paInL1.position.set(paIn1.x, 3.6, paIn1.z); locationGroups.pensao.add(paInL1);
    const paIn2 = paToWorld(0, -3.5);
    const paInL2 = new THREE.PointLight(0xff6b9d, 1.9, 18, 1.6);
    paInL2.position.set(paIn2.x, 3.5, paIn2.z); locationGroups.pensao.add(paInL2);

    // Registar pontos exatos de compra nos balcões (Elocuente R/C vs 2.º Piso VIP)
    const paBar = paToWorld(0, -3.1);
    const elBar = elToWorld(-12.0, -10.7);
    const elBarVip = elToWorld(-12.0, -10.7);
    refs.barCounters = [
      { id: "musicbox",      locId: "musicbox",  title: "Balcão · Music Box",             label: "Balcão Music Box",       x: -19.0,      y: 0.20, z: -15.8,      minY: -1,  maxY: 3.4, radius: 2.9 },
      { id: "pensao",        locId: "pensao",    title: "Balcão · Pensão Amor",           label: "Balcão Pensão Amor",     x: paBar.x,    y: 0.18, z: paBar.z,    minY: -1,  maxY: 3.4, radius: 2.9 },
      { id: "elecuente",     locId: "elecuente", title: "Bar R/C · Discoteca Elocuente",  label: "Bar R/C Elocuente",      x: elBar.x,    y: 0.22, z: elBar.z,    minY: -1,  maxY: 3.2, radius: 3.1 },
      { id: "elocuente_vip", locId: "elecuente", title: "Bar VIP · 2.º Piso Elocuente",   label: "Bar VIP Elocuente",      x: elBarVip.x, y: 4.65, z: elBarVip.z, minY: 3.5, maxY: 7.5, radius: 3.2 },
      { id: "tasca",         locId: "tasca",     title: "Balcão · Tasca do Cais",         label: "Balcão Tasca",           x: 208.1,      y: 0.16, z: 110.2,      minY: -1,  maxY: 3.4, radius: 3.1 }
    ];

    buildBeggarHouse(ctx);

    Object.keys(locationGroups).forEach(locId => {
      locationGroups[locId].traverse(ch => {
        if (ch.isPointLight && ch !== refs.bedroomLampLight) locationLights[locId].push(ch);
      });
    });
    refs.exteriorShellGroup.traverse(ch => {
      if (ch.isPointLight) exteriorLights.push(ch);
    });
    if (refs.exteriorRoot) {
      refs.exteriorRoot.traverse(ch => {
        if (ch.isPointLight) exteriorLights.push(ch);
      });
    }
    refs.defaultAddTarget = null;
    buildDoorPortals(ctx);

    // Fusão automática de malhas estáticas por material + alívio de normalMap nos interiores (drástica redução de draw calls!)
    const skipMerge = [refs.elevatorCabin, refs.ceilingFanBlades, refs.garageDoorMesh].filter(Boolean);
    Object.keys(locationGroups).forEach(locId => {
      optimizeStaticInteriorGroup(THREE, locationGroups[locId], skipMerge);
    });
  }

  function optimizeStaticInteriorGroup(THREE, group, skipObjs = []) {
    if (!group) return;
    group.updateMatrixWorld(true);
    const invGroup = new THREE.Matrix4().copy(group.matrixWorld).invert();
    const skipSet = new Set();
    skipObjs.forEach(o => { if (o) o.traverse(ch => skipSet.add(ch)); });

    const buckets = new Map();
    const toRemove = [];
    const seenMats = new Set();

    group.traverse(ch => {
      if (!ch.isMesh || skipSet.has(ch)) return;
      if (ch.isSkinnedMesh || ch.isInstancedMesh || Array.isArray(ch.material)) return;
      if (!ch.geometry || !ch.material || ch.morphTargetInfluences) return;
      if (ch.userData?.noMerge || ch.userData?.editable) return;

      const mat = ch.material;
      if (mat.isMeshStandardMaterial && mat.normalMap && !seenMats.has(mat.uuid)) {
        mat.normalMap = null;
        mat.needsUpdate = true;
      }
      seenMats.add(mat.uuid);

      if (!buckets.has(mat.uuid)) buckets.set(mat.uuid, { mat, meshes: [] });
      buckets.get(mat.uuid).meshes.push(ch);
    });

    const relMat = new THREE.Matrix4();
    buckets.forEach(({ mat, meshes }) => {
      if (meshes.length < 2) return;
      const geos = [];
      let totalVerts = 0;
      for (let i = 0; i < meshes.length; i++) {
        const m = meshes[i];
        let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        relMat.multiplyMatrices(invGroup, m.matrixWorld);
        g.applyMatrix4(relMat);
        const posAttr = g.getAttribute("position");
        if (!posAttr || posAttr.count === 0) { g.dispose(); continue; }
        if (!g.getAttribute("normal")) g.computeVertexNormals();
        if (!g.getAttribute("uv")) {
          g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(posAttr.count * 2), 2));
        }
        geos.push(g);
        totalVerts += posAttr.count;
        toRemove.push(m);
      }
      if (geos.length < 2 || totalVerts === 0) {
        geos.forEach(g => g.dispose());
        return;
      }
      const posArr = new Float32Array(totalVerts * 3);
      const normArr = new Float32Array(totalVerts * 3);
      const uvArr = new Float32Array(totalVerts * 2);
      let off = 0;
      for (let i = 0; i < geos.length; i++) {
        const g = geos[i];
        const p = g.getAttribute("position").array;
        const n = g.getAttribute("normal").array;
        const u = g.getAttribute("uv").array;
        posArr.set(p, off * 3);
        normArr.set(n, off * 3);
        uvArr.set(u, off * 2);
        off += p.length / 3;
        g.dispose();
      }
      const mergedGeo = new THREE.BufferGeometry();
      mergedGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
      mergedGeo.setAttribute("normal", new THREE.BufferAttribute(normArr, 3));
      mergedGeo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
      mergedGeo.computeBoundingSphere();
      const mergedMesh = new THREE.Mesh(mergedGeo, mat);
      mergedMesh.name = `MergedInterior_${mat.uuid.slice(0, 6)}`;
      mergedMesh.receiveShadow = true;
      group.add(mergedMesh);
    });

    for (let i = 0; i < toRemove.length; i++) {
      const m = toRemove[i];
      if (m.parent) m.parent.remove(m);
    }
  }

  function buildBeggarHouse(ctx) {
    const { THREE, refs, PBR_BASE, makeBox, addCollider, makePBR, locationGroups } = ctx;
    if (!locationGroups.beggar_house) return;
    refs.defaultAddTarget = locationGroups.beggar_house;

    const BHX = 155.41, BHY = 60.0, BHZ = 112.0;
    const wallMat = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 3, 2, { color: 0x6b645c, roughness: 0.92 });
    const floorMat = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 3, 3, { color: 0x4f3928, roughness: 0.85 });
    const darkWood = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.78 });
    const doorDarkMat = new THREE.MeshStandardMaterial({ color: 0x241712, roughness: 0.65 });

    // Chão (superfície 60.16), teto e 4 paredes isoladas a Y=60 (zero conflito com a rua em Y=0!)
    makeBox(12.0, 0.16, 10.0, floorMat, BHX, BHY + 0.08, BHZ, false);
    makeBox(12.4, 0.24, 10.4, wallMat, BHX, BHY + 3.92, BHZ, false, null, true);
    makeBox(12.0, 3.85, 0.34, wallMat, BHX, BHY + 2.02, BHZ - 4.9, true, null, true);
    makeBox(12.0, 3.85, 0.34, wallMat, BHX, BHY + 2.02, BHZ + 4.9, true, null, true);
    makeBox(0.34, 3.85, 10.0, wallMat, BHX - 5.9, BHY + 2.02, BHZ, true, null, true);
    makeBox(0.34, 3.85, 10.0, wallMat, BHX + 5.9, BHY + 2.02, BHZ, true, null, true);
    makeBox(1.4, 2.7, 0.12, doorDarkMat, BHX, BHY + 1.45, BHZ + 4.72, false);

    // Lâmpada nua pendente no teto
    const bulbLight = new THREE.PointLight(0xffcf87, 1.9, 15, 1.6);
    bulbLight.position.set(BHX, BHY + 3.35, BHZ + 0.4);
    locationGroups.beggar_house.add(bulbLight);
    const bulbMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe4a8 })
    );
    bulbMesh.position.copy(bulbLight.position);
    locationGroups.beggar_house.add(bulbMesh);

    // Casa semi-vazia e desarrumada: mesa torta, cadeiras caídas, comida fora do sítio e rádio portátil
    const intactTable = new THREE.Group();
    intactTable.position.set(152.2, BHY + 0.16, 110.2);
    const tTop = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.95), darkWood);
    tTop.position.y = 0.76;
    intactTable.add(tTop);
    [[-0.6, -0.35], [0.6, -0.35], [-0.6, 0.35], [0.6, 0.35]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), darkWood);
      leg.position.set(lx, 0.38, lz);
      intactTable.add(leg);
    });
    // Rádio portátil em cima da mesa a apanhar 107.9 FM
    const radioBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.22, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.5 })
    );
    radioBox.position.set(0, 0.91, 0);
    intactTable.add(radioBox);
    const radioDial = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.07),
      new THREE.MeshBasicMaterial({ color: 0xf2b705 })
    );
    radioDial.position.set(0, 0.93, 0.085);
    intactTable.add(radioDial);
    locationGroups.beggar_house.add(intactTable);
    addCollider(151.35, 153.05, 109.6, 110.8, BHY, BHY + 1.4);

    // Mesa caída / inclinada no centro-oeste + cadeiras viradas
    const tippedTable = new THREE.Group();
    tippedTable.position.set(158.2, BHY + 0.52, 112.4);
    tippedTable.rotation.set(0.22, -0.55, 0.78);
    tippedTable.add(tTop.clone());
    locationGroups.beggar_house.add(tippedTable);

    const makeFallenChair = (cx, cz, rx, ry, rz) => {
      const cg = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), darkWood);
      seat.position.y = 0.45;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.06), darkWood);
      back.position.set(0, 0.72, -0.2);
      const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.06), darkWood);
      l1.position.set(-0.18, 0.22, 0.18);
      const l2 = l1.clone(); l2.position.set(0.18, 0.22, 0.18);
      const l3 = l1.clone(); l3.position.set(-0.18, 0.22, -0.18);
      const l4 = l1.clone(); l4.position.set(0.18, 0.22, -0.18);
      cg.add(seat, back, l1, l2, l3, l4);
      cg.position.set(cx, BHY + 0.36, cz);
      cg.rotation.set(rx, ry, rz);
      locationGroups.beggar_house.add(cg);
    };
    makeFallenChair(153.8, 112.8, 1.38, 0.4, 0.3);
    makeFallenChair(157.0, 110.1, -1.25, -0.8, 0.5);
    makeFallenChair(159.4, 113.8, 0.1, 0.7, 1.42);

    // Caixas de comida / garrafas / pratos fora do sítio espalhados pelo chão e mesa
    const foodProps = [
      { x: 152.3, y: BHY + 0.98, z: 110.35, w: 0.38, h: 0.07, d: 0.38, c: 0xd97706 }, // pizza aberta na mesa
      { x: 154.5, y: BHY + 0.20, z: 113.5,  w: 0.36, h: 0.07, d: 0.36, c: 0xe5e7eb }, // embalagem chão
      { x: 156.6, y: BHY + 0.26, z: 111.7,  w: 0.10, h: 0.26, d: 0.10, c: 0x15803d }, // garrafa tombada
      { x: 157.6, y: BHY + 0.21, z: 113.4,  w: 0.22, h: 0.14, d: 0.16, c: 0xb91c1c }, // saco takeaway
      { x: 153.1, y: BHY + 0.24, z: 114.2,  w: 0.12, h: 0.22, d: 0.12, c: 0x9ca3af }  // lata
    ];
    foodProps.forEach((fp, idx) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(fp.w, fp.h, fp.d),
        new THREE.MeshStandardMaterial({ color: fp.c, roughness: 0.7 })
      );
      m.position.set(fp.x, fp.y, fp.z);
      m.rotation.set(idx === 2 ? 1.4 : 0.0, idx * 0.8, 0);
      locationGroups.beggar_house.add(m);
    });

    // PAREDE DE INVESTIGAÇÃO (Representantes reais: Santana, Nero Dancho, Delyk Desosa, DJ Samuka + YuriNR5)
    const invCv = document.createElement("canvas");
    invCv.width = 1024;
    invCv.height = 512;
    const g = invCv.getContext("2d");

    g.fillStyle = "#1f1812";
    g.fillRect(0, 0, 1024, 512);
    g.fillStyle = "#8a623c";
    g.fillRect(18, 18, 988, 476);
    g.strokeStyle = "#3b2716";
    g.lineWidth = 10;
    g.strokeRect(18, 18, 988, 476);

    g.fillStyle = "#140c09";
    g.fillRect(96, 26, 832, 54);
    g.fillStyle = "#ef4444";
    g.font = "bold 25px Helvetica, Arial, sans-serif";
    g.textAlign = "center";
    g.fillText("DESTRUIR «ÓDIO PURO NO MEU PEITO» · PLANO DO PORCO", 512, 62);

    const cards = [
      { x: 114, y: 152, name: "1. NERO DANCHO",  sub: "Principal · @nerodancho",   col: "#f3f4f6" },
      { x: 298, y: 344, name: "2. SANTANA",      sub: "MC · @santanaslimane",      col: "#f3f4f6" },
      { x: 512, y: 162, name: "3. DELYK DESOSA", sub: "Flow · @delykdesosa",       col: "#f3f4f6" },
      { x: 702, y: 348, name: "4. DJ SAMUKA",    sub: "Pratos · Cortes & Beats",   col: "#f3f4f6" },
      { x: 878, y: 175, name: "+1 «YURINR5»",    sub: "Covilhã · Pele & Osso",     col: "#fef08a" }
    ];

    // Fios vermelhos de investigação ligando todos os 5 nomes à Máscara de Porco central
    g.strokeStyle = "#dc2626";
    g.lineWidth = 4;
    g.beginPath();
    cards.forEach((c, idx) => {
      if (idx === 0) g.moveTo(c.x, c.y);
      else g.lineTo(c.x, c.y);
    });
    g.lineTo(512, 345);
    g.lineTo(cards[0].x, cards[0].y);
    g.stroke();

    // Cartões pregados na parede
    cards.forEach((c, idx) => {
      g.save();
      g.translate(c.x, c.y);
      g.rotate((idx % 2 === 0 ? -1 : 1) * 0.05);
      g.fillStyle = c.col;
      g.fillRect(-94, -56, 188, 112);
      g.strokeStyle = "#111827";
      g.lineWidth = 3;
      g.strokeRect(-94, -56, 188, 112);
      g.fillStyle = "#dc2626";
      g.beginPath(); g.arc(0, -44, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#111827";
      g.font = "bold 17px Helvetica, Arial, sans-serif";
      g.fillText(c.name, 0, 2);
      g.fillStyle = "#991b1b";
      g.font = "bold 13px Helvetica, Arial, sans-serif";
      g.fillText(c.sub, 0, 32);
      g.restore();
    });

    // Esboço central da Máscara de Porco + Nota "Notas de 100 / São Paulo -> Mata NE"
    g.save();
    g.translate(512, 355);
    g.fillStyle = "#f9a8d4";
    g.strokeStyle = "#111827";
    g.lineWidth = 4;
    g.beginPath(); g.arc(0, 0, 48, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, 10, 22, 14, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = "#111827";
    g.beginPath(); g.arc(-8, 10, 4, 0, Math.PI * 2); g.arc(8, 10, 4, 0, Math.PI * 2); g.fill();
    g.font = "bold 14px Helvetica, Arial, sans-serif";
    g.fillStyle = "#fef2f2";
    g.fillText("MANAGER PORCO · MATA NE", 0, 68);
    g.restore();

    const invTex = new THREE.CanvasTexture(invCv);
    invTex.encoding = THREE.sRGBEncoding;
    const invBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.75),
      new THREE.MeshStandardMaterial({
        map: invTex,
        emissive: new THREE.Color(0x2a1812),
        emissiveMap: invTex,
        emissiveIntensity: 0.35,
        roughness: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -2
      })
    );
    // >= 0.04m afastado da parede Norte (z = 107.1 + 0.17 = 107.27 -> 107.34) para zero z-fighting!
    invBoard.position.set(BHX, BHY + 2.05, BHZ - 4.66);
    locationGroups.beggar_house.add(invBoard);

    // OBJETOS CRIATIVOS YURINR5 DENTRO DO QUARTO («Notas de 100», «Pele & Osso», placa «SÃO PAULO / COVILHÃ»)
    // 1. Notas de 100 espalhadas pela mesa e chão
    const billCv = document.createElement("canvas");
    billCv.width = 128; billCv.height = 64;
    const bg = billCv.getContext("2d");
    bg.fillStyle = "#166534"; bg.fillRect(0, 0, 128, 64);
    bg.strokeStyle = "#86efac"; bg.lineWidth = 4; bg.strokeRect(4, 4, 120, 56);
    bg.fillStyle = "#ecfdf5"; bg.font = "bold 20px Helvetica, Arial, sans-serif";
    bg.textAlign = "center"; bg.textBaseline = "middle";
    bg.fillText("100€ NR5", 64, 32);
    const billTex = new THREE.CanvasTexture(billCv);
    billTex.encoding = THREE.sRGBEncoding;
    const billMat = new THREE.MeshStandardMaterial({
      map: billTex, side: THREE.DoubleSide, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2
    });
    [
      { x: 152.0, y: BHY + 0.97, z: 109.95, ry: 0.35 },
      { x: 152.5, y: BHY + 0.97, z: 110.15, ry: -0.6 },
      { x: 158.1, y: BHY + 0.21, z: 109.2,  ry: 0.9 },
      { x: 158.6, y: BHY + 0.21, z: 108.9,  ry: -0.4 },
      { x: 156.9, y: BHY + 0.21, z: 109.6,  ry: 1.2 }
    ].forEach(bp => {
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), billMat);
      bm.rotation.set(-Math.PI * 0.5, 0, bp.ry);
      bm.position.set(bp.x, bp.y, bp.z);
      locationGroups.beggar_house.add(bm);
    });

    // 2. Capa de Vinil «PELE & OSSO · G-$TAR» encostada no canto NE (158.6, 107.6)
    const poCv = document.createElement("canvas");
    poCv.width = 256; poCv.height = 256;
    const pg = poCv.getContext("2d");
    pg.fillStyle = "#111015"; pg.fillRect(0, 0, 256, 256);
    pg.strokeStyle = "#f2b705"; pg.lineWidth = 8; pg.strokeRect(8, 8, 240, 240);
    pg.fillStyle = "#f8fafc"; pg.font = "bold 30px Helvetica, Arial, sans-serif"; pg.textAlign = "center";
    pg.fillText("PELE & OSSO", 128, 72);
    pg.fillStyle = "#f2b705"; pg.font = "bold 24px Helvetica, Arial, sans-serif";
    pg.fillText("★ YURI NR5 ★", 128, 128);
    pg.fillStyle = "#ef4444"; pg.font = "bold 20px Helvetica, Arial, sans-serif";
    pg.fillText("G-$TAR · DIZ-ME", 128, 184);
    const poTex = new THREE.CanvasTexture(poCv);
    poTex.encoding = THREE.sRGBEncoding;
    const poSleeve = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.95, 0.05),
      new THREE.MeshStandardMaterial({ map: poTex, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 })
    );
    poSleeve.position.set(158.6, BHY + 0.64, BHZ - 4.45);
    poSleeve.rotation.set(-0.18, -0.25, 0);
    locationGroups.beggar_house.add(poSleeve);

    // 3. Placa Urbana «SÃO PAULO · COVILHÃ NR5» pregada na parede Oeste
    const spCv = document.createElement("canvas");
    spCv.width = 512; spCv.height = 256;
    const sg = spCv.getContext("2d");
    sg.fillStyle = "#0f172a"; sg.fillRect(0, 0, 512, 256);
    sg.strokeStyle = "#f8fafc"; sg.lineWidth = 10; sg.strokeRect(10, 10, 492, 236);
    sg.fillStyle = "#f8fafc"; sg.font = "bold 46px Helvetica, Arial, sans-serif"; sg.textAlign = "center";
    sg.fillText("SÃO PAULO", 256, 86);
    sg.fillStyle = "#f2b705"; sg.font = "bold 28px Helvetica, Arial, sans-serif";
    sg.fillText("COVILHÃ ✈ LISBOA · NR5", 256, 148);
    sg.fillStyle = "#ef4444"; sg.font = "bold 24px Helvetica, Arial, sans-serif";
    sg.fillText("NOTAS DE 100 · MUNDO TODO", 256, 206);
    const spTex = new THREE.CanvasTexture(spCv);
    spTex.encoding = THREE.sRGBEncoding;
    const spSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.2),
      new THREE.MeshStandardMaterial({ map: spTex, roughness: 0.72, polygonOffset: true, polygonOffsetFactor: -2 })
    );
    spSign.position.set(BHX - 5.66, BHY + 2.05, BHZ - 0.5);
    spSign.rotation.y = Math.PI * 0.5;
    locationGroups.beggar_house.add(spSign);
  }

  function buildDoorPortals(ctx) {
    const {
      THREE, scene, doorPortals,
      PA_YAW, paToWorld, elToWorld, SLANT_YAW
    } = ctx;
    doorPortals.length = 0;

    const coneMatExt = new THREE.MeshStandardMaterial({
      color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.65,
      transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false
    });
    const makePortalCone = (x, y, z) => {
      const grp = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.88, 14), coneMatExt.clone());
      cone.rotation.x = Math.PI;
      cone.position.y = 1.15;
      grp.add(cone);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.58, 20), ringMat.clone());
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      grp.add(ring);
      grp.position.set(x, y, z);
      grp.userData.baseY = y;
      scene.add(grp);
      return grp;
    };

    const paExt = paToWorld(0, 8.6);
    const paEnt = paToWorld(0, 3.8);
    const paInt = paToWorld(0, 5.7);
    const paExit = paToWorld(0, 10.6);

    const elExt = elToWorld(-25.6, 0);
    const elEnt = elToWorld(-20.4, 0);
    const elInt = elToWorld(-22.5, 0);
    const elExit = elToWorld(-27.8, 0);

    const defs = [
      {
        id: "hero_house",
        label: "Casa de Nero",
        ext: { x: -371.2, y: 0.14, z: 50.0, doorYaw: -Math.PI * 0.5 },
        enterDest: { x: -375.0, y: 0.18, z: 50.0, yaw: -Math.PI * 0.5 },
        int: { x: -373.2, y: 0.18, z: 50.0, doorYaw: Math.PI * 0.5 },
        exitDest: { x: -369.5, y: 0.14, z: 50.0, yaw: Math.PI * 0.5 }
      },
      {
        id: "musicbox",
        label: "Bar Music Box",
        ext: { x: -19.0, y: 0.14, z: -3.5, doorYaw: Math.PI },
        enterDest: { x: -19.0, y: 0.20, z: -8.2, yaw: Math.PI },
        int: { x: -19.0, y: 0.20, z: -6.0, doorYaw: 0 },
        exitDest: { x: -19.0, y: 0.14, z: -1.8, yaw: 0 }
      },
      {
        id: "pensao",
        label: "Pensão Amor",
        ext: { x: paExt.x, y: 0.14, z: paExt.z, doorYaw: PA_YAW + Math.PI },
        enterDest: { x: paEnt.x, y: 0.18, z: paEnt.z, yaw: PA_YAW + Math.PI },
        int: { x: paInt.x, y: 0.18, z: paInt.z, doorYaw: PA_YAW },
        exitDest: { x: paExit.x, y: 0.14, z: paExit.z, yaw: PA_YAW }
      },
      {
        id: "elecuente",
        label: "Discoteca Elocuente (2.º Piso VIP)",
        ext: { x: elExt.x, y: 0.14, z: elExt.z, doorYaw: Math.PI * 0.5 + SLANT_YAW },
        enterDest: { x: elEnt.x, y: 0.22, z: elEnt.z, yaw: Math.PI * 0.5 + SLANT_YAW },
        int: { x: elInt.x, y: 0.22, z: elInt.z, doorYaw: -Math.PI * 0.5 + SLANT_YAW },
        exitDest: { x: elExit.x, y: 0.14, z: elExit.z, yaw: -Math.PI * 0.5 + SLANT_YAW }
      },
      {
        id: "tasca",
        label: "Tasca do Cais",
        ext: { x: 193.2, y: 0.14, z: 110.2, doorYaw: Math.PI * 0.5 },
        enterDest: { x: 198.2, y: 0.16, z: 110.2, yaw: Math.PI * 0.5 },
        int: { x: 196.2, y: 0.16, z: 110.2, doorYaw: -Math.PI * 0.5 },
        exitDest: { x: 191.2, y: 0.14, z: 110.2, yaw: -Math.PI * 0.5 }
      },
      {
        id: "beggar_house",
        label: "Casa do Mendigo (N.º 31)",
        ext: { x: 155.41, y: 0.25, z: 118.2, doorYaw: Math.PI },
        enterDest: { x: 155.41, y: 60.16, z: 115.6, yaw: Math.PI },
        int: { x: 155.41, y: 60.22, z: 116.1, doorYaw: 0 },
        exitDest: { x: 155.41, y: 0.14, z: 118.9, yaw: 0.0 }
      }
    ];

    defs.forEach(d => {
      const extCone = makePortalCone(d.ext.x, d.ext.y, d.ext.z);
      const intCone = makePortalCone(d.int.x, d.int.y, d.int.z);
      doorPortals.push({ ...d, extCone, intCone });
    });
  }

  function setActiveLocation(ctx, locId) {
    const {
      refs, state, locationGroups, locationLights, exteriorLights,
      vehicles, missionNpcs, npcs, doorPortals, redArrows, signifierRings
    } = ctx;

    const active = locationGroups[locId] ? locId : "exterior";
    refs.activeLocation = active;
    const isExt = active === "exterior";

    if (refs.exteriorRoot) refs.exteriorRoot.visible = isExt;
    if (refs.exteriorShellGroup) refs.exteriorShellGroup.visible = isExt;
    if (refs.propsFX?.setVisible) refs.propsFX.setVisible(isExt);

    Object.keys(locationGroups).forEach(id => {
      locationGroups[id].visible = (id === active);
    });

    Object.keys(locationLights).forEach(id => {
      const on = (id === active);
      (locationLights[id] || []).forEach(lt => { lt.visible = on; });
    });
    exteriorLights.forEach(lt => { lt.visible = isExt; });

    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (v.group) v.group.visible = isExt || v === state.drivingVehicle;
    }

    for (const k in missionNpcs) {
      const mn = missionNpcs[k];
      const mLoc = mn.locId || "exterior";
      if (mn.group) mn.group.visible = (mLoc === active);
    }

    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      const nLoc = n.locId || "exterior";
      if (n.group) n.group.visible = (nLoc === active);
    }

    doorPortals.forEach(p => {
      if (p.extCone) {
        p.extCone.visible = p.id === "beggar_house"
          ? isExt && (state.sideBeggarPhase === "unlocked_house" || state.sideBeggarPhase === "done")
          : isExt;
      }
      if (p.intCone) p.intCone.visible = (p.id === active);
    });

    redArrows.forEach(a => {
      a.visible = ((a.userData.locId || "exterior") === active);
    });
    signifierRings.forEach(r => {
      r.visible = ((r.userData.locId || "exterior") === active);
    });

    ctx.updateDynamicLightPool?.(ctx.player.pos, true);
  }

  function startDoorTransition(ctx, portal, entering) {
    const { state, player } = ctx;
    if (state.doorTransition) return;
    const src = entering ? portal.ext : portal.int;
    const dest = entering ? portal.enterDest : portal.exitDest;
    const targetLoc = entering ? portal.id : "exterior";
    state.doorTransition = {
      portal,
      entering,
      prevLoc: ctx.refs.activeLocation,
      targetLoc,
      src,
      dest,
      elapsed: 0,
      duration: 1.25,
      swapped: false
    };
    player.vel.set(0, 0, 0);
    if (window.AudioEngine?.playMechanicalDoor) {
      window.AudioEngine.playMechanicalDoor(entering);
    } else if (window.AudioEngine?.playCarDoor) {
      window.AudioEngine.playCarDoor();
    }
  }

  function updateDoorTransition(ctx, dt) {
    const { THREE, state, refs, player, camera } = ctx;
    const tr = state.doorTransition;
    if (!tr) return false;
    tr.elapsed += dt;
    const u = Math.min(1, tr.elapsed / tr.duration);
    const curtain = document.getElementById("door-transition-curtain");

    if (!tr.swapped) {
      player.yaw = tr.src.doorYaw;
      if (player.loco) player.loco.yaw = tr.src.doorYaw;
      player.pos.x += Math.sin(tr.src.doorYaw) * dt * 0.85;
      player.pos.z += Math.cos(tr.src.doorYaw) * dt * 0.85;
      if (player.group) {
        player.group.position.copy(player.pos);
        player.group.rotation.y = player.yaw;
      }
      if (player.rig) {
        window.PlayerLocomotion.resetRigThree(player.rig);
        const reach = Math.sin(Math.min(1, u * 2.2) * Math.PI * 0.5);
        const b = player.rig.bones;
        const fs = player.rig.frontSign || 1;
        if (b.upperArmR) b.upperArmR.node.rotateX(-1.35 * reach * fs);
        if (b.forearmR) b.forearmR.node.rotateX(-0.55 * reach);
      }

      const backX = -Math.sin(tr.src.doorYaw) * 1.35;
      const backZ = -Math.cos(tr.src.doorYaw) * 1.35;
      camera.position.set(tr.src.x + backX, tr.src.y + 4.45, tr.src.z + backZ);
      camera.lookAt(player.pos.x, player.pos.y + 1.05, player.pos.z);

      if (curtain && u >= 0.34) curtain.classList.add("active");
      if (u >= 0.56) {
        tr.swapped = true;
        setActiveLocation(ctx, tr.targetLoc);
        player.pos.set(tr.dest.x, tr.dest.y, tr.dest.z);
        player.vel.set(0, 0, 0);
        player.yaw = tr.dest.yaw;
        if (player.loco) player.loco.yaw = tr.dest.yaw;
        refs.camYaw = tr.dest.yaw + Math.PI;
        refs.camPitch = 0.16;
        if (player.group) {
          player.group.position.copy(player.pos);
          player.group.rotation.y = player.yaw;
        }
        if (tr.targetLoc === "hero_house" || tr.prevLoc === "hero_house") {
          state.elevatorFloor = (tr.dest.y > 2) ? 1 : 0;
          state.elevatorY = state.elevatorFloor ? 4.2 : 0;
          if (refs.elevatorCabin) refs.elevatorCabin.position.y = state.elevatorY;
        }
        window.UIShell.showFeedback(tr.entering ? `A entrar em ${tr.portal.label}` : "Saíste para a rua", "info", false);
        ctx.onLocationChanged?.(tr.targetLoc, tr.prevLoc, tr.entering);
      }
    } else {
      if (curtain && u >= 0.68) curtain.classList.remove("active");
      const dirX = Math.sin(refs.camYaw) * Math.cos(refs.camPitch);
      const dirY = Math.sin(refs.camPitch);
      const dirZ = Math.cos(refs.camYaw) * Math.cos(refs.camPitch);
      const pivot = new THREE.Vector3(player.pos.x, player.pos.y + 1.48, player.pos.z);
      camera.position.copy(pivot).addScaledVector(new THREE.Vector3(dirX, dirY, dirZ), 3.1);
      camera.lookAt(pivot);
    }

    if (u >= 1) {
      if (curtain) curtain.classList.remove("active");
      state.doorTransition = null;
      refs.doorCooldown = 1.65;
    }
    return true;
  }

  return {
    buildPredioPinkStreet,
    buildVenues,
    buildDoorPortals,
    setActiveLocation,
    startDoorTransition,
    updateDoorTransition
  };
})();
