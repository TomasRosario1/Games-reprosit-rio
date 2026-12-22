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
    const { THREE, refs, TEX_BASE, PBR_BASE, makeBox, addCollider, makePBR, locationGroups } = ctx;
    if (!locationGroups.beggar_house) return;
    const bhGroup = locationGroups.beggar_house;
    refs.defaultAddTarget = bhGroup;

    const BHX = 155.41, BHY = 60.0, BHZ = 112.0;
    const floorY = BHY + 0.16;

    const texLoad = new THREE.TextureLoader();
    const loadRepTex = (url, rx, ry, isColor = true) => {
      const t = texLoad.load(url);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      if (isColor) t.encoding = THREE.sRGBEncoding;
      return t;
    };

    const makeCanvasTex = (w, h, drawFn) => {
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      drawFn(cv.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(cv);
      t.encoding = THREE.sRGBEncoding;
      return t;
    };

    // Helper: base real de papel branco A4 amarfanhado/sujo (fita-cola, vincos, manchas)
    const drawDirtyPaperBase = (g, w, h, seed = 1, withTape = true, withPin = false) => {
      const rand = (n) => {
        const x = Math.sin(seed * 91.7 + n * 12.9898) * 43758.5453;
        return x - Math.floor(x);
      };
      // Sombra ligeira por baixo do papel
      g.fillStyle = "rgba(0,0,0,0.28)";
      g.fillRect(0, 0, w, h);
      // Papel branco envelhecido
      const baseGrad = g.createLinearGradient(0, 0, w, h);
      baseGrad.addColorStop(0, "#f5f2e9");
      baseGrad.addColorStop(0.5, "#ece8dc");
      baseGrad.addColorStop(1, "#ddd7c8");
      g.fillStyle = baseGrad;
      g.fillRect(4, 4, w - 8, h - 8);
      // Grão de fibra de papel
      for (let i = 0; i < 420; i++) {
        const px = rand(i * 3) * w;
        const py = rand(i * 3 + 1) * h;
        const a = 0.03 + rand(i * 3 + 2) * 0.05;
        g.fillStyle = rand(i + 99) > 0.5 ? `rgba(110,95,70,${a})` : `rgba(255,255,255,${a})`;
        g.fillRect(px, py, 2 + rand(i) * 5, 1 + rand(i + 4) * 2);
      }
      // Vincos / dobras diagonais
      g.strokeStyle = "rgba(95,82,64,0.16)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(w * 0.02, h * (0.48 + rand(5) * 0.06));
      g.lineTo(w * 0.98, h * (0.46 + rand(6) * 0.08));
      g.moveTo(w * (0.45 + rand(7) * 0.1), h * 0.02);
      g.lineTo(w * (0.42 + rand(8) * 0.14), h * 0.98);
      g.stroke();
      // Manchas de humidade / café
      for (let s = 0; s < 3; s++) {
        const sx = w * (0.12 + rand(20 + s) * 0.76);
        const sy = h * (0.12 + rand(30 + s) * 0.76);
        const sr = 18 + rand(40 + s) * 42;
        const rg = g.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr);
        rg.addColorStop(0, "rgba(122,88,52,0.09)");
        rg.addColorStop(0.85, "rgba(102,72,40,0.13)");
        rg.addColorStop(1, "rgba(102,72,40,0)");
        g.fillStyle = rg;
        g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
      }
      // Borda gasta/escura
      g.strokeStyle = "rgba(90,78,60,0.45)";
      g.lineWidth = 3;
      g.strokeRect(5, 5, w - 10, h - 10);
      // Fita-cola bege nos cantos
      if (withTape) {
        g.fillStyle = "rgba(214,196,148,0.72)";
        g.save(); g.translate(w * 0.16, 12); g.rotate(-0.22); g.fillRect(-26, -10, 52, 20); g.restore();
        g.save(); g.translate(w * 0.84, 14); g.rotate(0.18); g.fillRect(-26, -10, 52, 20); g.restore();
      }
      if (withPin) {
        g.fillStyle = "#991b1b";
        g.beginPath(); g.arc(w * 0.5, 22, 10, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#ef4444";
        g.beginPath(); g.arc(w * 0.5 - 3, 19, 4, 0, Math.PI * 2); g.fill();
      }
    };

    // Helper: desenha fotografia tipo polaroid de retrato (alto contraste monocromático/sépia realista)
    const drawTargetPhoto = (g, x, y, pw, ph, styleIdx) => {
      g.save();
      g.translate(x, y);
      g.rotate((styleIdx % 2 === 0 ? -1 : 1) * 0.04);
      // Moldura polaroid branca suja
      g.fillStyle = "#fbf9f2";
      g.shadowColor = "rgba(0,0,0,0.35)";
      g.shadowBlur = 6;
      g.fillRect(-pw * 0.5 - 8, -ph * 0.5 - 8, pw + 16, ph + 30);
      g.shadowBlur = 0;
      g.strokeStyle = "rgba(60,55,48,0.45)";
      g.lineWidth = 2;
      g.strokeRect(-pw * 0.5 - 8, -ph * 0.5 - 8, pw + 16, ph + 30);

      // Fundo fotográfico noturno escuro / granulado
      const bg = g.createLinearGradient(-pw * 0.5, -ph * 0.5, pw * 0.5, ph * 0.5);
      const bgs = [
        ["#2d2a26", "#161412"],
        ["#262b30", "#111417"],
        ["#302624", "#151110"],
        ["#22262b", "#0f1114"],
        ["#2c2922", "#14120e"]
      ][styleIdx % 5];
      bg.addColorStop(0, bgs[0]); bg.addColorStop(1, bgs[1]);
      g.fillStyle = bg;
      g.fillRect(-pw * 0.5, -ph * 0.5, pw, ph);

      // Luz de flash/rua no fundo
      const fGrad = g.createRadialGradient(0, -ph * 0.12, 6, 0, -ph * 0.05, pw * 0.65);
      fGrad.addColorStop(0, "rgba(225,215,196,0.32)");
      fGrad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fGrad;
      g.fillRect(-pw * 0.5, -ph * 0.5, pw, ph);

      // Ombros / casaco realista
      const skinTones = ["#c9a080", "#b88a68", "#d2ad8e", "#9d7052", "#c39675"];
      const jacketCols = ["#3d4430", "#1f242e", "#3d2224", "#242428", "#2d3540"];
      g.fillStyle = jacketCols[styleIdx % 5];
      g.beginPath();
      g.moveTo(-pw * 0.44, ph * 0.5);
      g.quadraticCurveTo(-pw * 0.40, ph * 0.16, -pw * 0.14, ph * 0.10);
      g.lineTo(pw * 0.14, ph * 0.10);
      g.quadraticCurveTo(pw * 0.40, ph * 0.16, pw * 0.44, ph * 0.5);
      g.closePath();
      g.fill();

      // Pescoço + sombra
      g.fillStyle = "#7a5840";
      g.fillRect(-pw * 0.09, ph * 0.02, pw * 0.18, ph * 0.14);

      // Rosto com volume / sombra
      g.fillStyle = skinTones[styleIdx % 5];
      g.beginPath();
      g.ellipse(0, -ph * 0.12, pw * 0.19, ph * 0.22, 0, 0, Math.PI * 2);
      g.fill();
      // Sombra lateral no rosto (foto flash noturno)
      g.fillStyle = "rgba(0,0,0,0.22)";
      g.beginPath();
      g.ellipse(pw * 0.06, -ph * 0.11, pw * 0.13, ph * 0.21, 0, -Math.PI * 0.5, Math.PI * 0.5);
      g.fill();

      // Cabelo / acessórios únicos por representante
      g.fillStyle = "#181412";
      if (styleIdx === 0) {
        // Nero Dancho: boné bordô/escuro
        g.fillStyle = "#5c1f22";
        g.beginPath(); g.ellipse(0, -ph * 0.26, pw * 0.20, ph * 0.11, 0, Math.PI, 0); g.fill();
        g.fillRect(-pw * 0.21, -ph * 0.27, pw * 0.44, ph * 0.045);
      } else if (styleIdx === 1) {
        // Santana: cabelo curto escuro + corrente prata
        g.beginPath(); g.ellipse(0, -ph * 0.26, pw * 0.19, ph * 0.10, 0, Math.PI, 0); g.fill();
        g.strokeStyle = "#cbd5e1"; g.lineWidth = 3;
        g.beginPath(); g.arc(0, ph * 0.16, pw * 0.16, 0.2, Math.PI - 0.2); g.stroke();
      } else if (styleIdx === 2) {
        // Delyk Desosa: cabelo escuro + óculos escuros
        g.beginPath(); g.ellipse(0, -ph * 0.25, pw * 0.21, ph * 0.12, 0, Math.PI, 0); g.fill();
        g.fillStyle = "#0a0a0c";
        g.fillRect(-pw * 0.15, -ph * 0.16, pw * 0.13, ph * 0.065);
        g.fillRect(pw * 0.02, -ph * 0.16, pw * 0.13, ph * 0.065);
      } else if (styleIdx === 3) {
        // DJ Samuka: auscultadores ao pescoço / cabeça
        g.beginPath(); g.ellipse(0, -ph * 0.26, pw * 0.19, ph * 0.10, 0, Math.PI, 0); g.fill();
        g.strokeStyle = "#334155"; g.lineWidth = 6;
        g.beginPath(); g.arc(0, -ph * 0.14, pw * 0.22, Math.PI, 0); g.stroke();
        g.fillStyle = "#0f172a";
        g.fillRect(-pw * 0.25, -ph * 0.18, pw * 0.07, ph * 0.14);
        g.fillRect(pw * 0.18, -ph * 0.18, pw * 0.07, ph * 0.14);
      } else {
        // YuriNR5: gorro escuro + barba rala
        g.fillStyle = "#1e2024";
        g.beginPath(); g.ellipse(0, -ph * 0.24, pw * 0.21, ph * 0.15, 0, Math.PI, 0); g.fill();
        g.fillStyle = "rgba(20,16,12,0.45)";
        g.beginPath(); g.ellipse(0, -ph * 0.01, pw * 0.15, ph * 0.09, 0, 0, Math.PI); g.fill();
      }

      // Olhos e boca discretos
      g.fillStyle = "#14110f";
      if (styleIdx !== 2) {
        g.fillRect(-pw * 0.09, -ph * 0.15, 6, 4);
        g.fillRect(pw * 0.04, -ph * 0.15, 6, 4);
      }
      g.fillStyle = "rgba(40,22,18,0.65)";
      g.fillRect(-pw * 0.06, -ph * 0.02, pw * 0.12, 3);

      // Granulado analógico de foto impressa
      for (let i = 0; i < 160; i++) {
        const gx = ((Math.sin(i * 19.3 + styleIdx * 7) * 0.5 + 0.5) - 0.5) * pw;
        const gy = ((Math.cos(i * 31.7 + styleIdx * 5) * 0.5 + 0.5) - 0.5) * ph;
        g.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.10)";
        g.fillRect(gx, gy, 2, 2);
      }

      // Risco vermelho de marcador (alvo marcado à mão!)
      g.strokeStyle = "rgba(200,20,20,0.88)";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(-pw * 0.36, -ph * 0.34); g.lineTo(pw * 0.34, ph * 0.32);
      g.moveTo(pw * 0.32, -ph * 0.32); g.lineTo(-pw * 0.30, ph * 0.30);
      g.stroke();

      g.restore();
    };

    // 1. MATERIAIS REAIS (paredes húmidas, reboco caído/tijolo, madeira gasta, porta real, tecidos do colchão)
    const wallMat = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 3, 2, { color: 0x5d564b, roughness: 0.96 });
    const floorMat = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 4, { color: 0x4b3626, roughness: 0.90 });
    const brickMat = makePBR(PBR_BASE + "Bricks029_Color.jpg", PBR_BASE + "Bricks029_Normal.jpg", 2, 1.5, { color: 0x7a4d3b, roughness: 0.95 });
    const wornWoodMat = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 1.5, 1.5, { color: 0x6b4b31, roughness: 0.88 });
    const mattressMat = makePBR(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 2, 3, { color: 0x8a7f6c, roughness: 0.95 });
    const blanketMat = makePBR(PBR_BASE + "Fabric032_Color.jpg", PBR_BASE + "Fabric032_Normal.jpg", 2, 2, { color: 0x4f433b, roughness: 0.98 });
    const tinMat = makePBR(PBR_BASE + "CorrugatedSteel005_Color.jpg", PBR_BASE + "CorrugatedSteel005_Normal.jpg", 1, 1, { color: 0x8d9299, roughness: 0.45, metalness: 0.65 });
    const realDoorTex = loadRepTex(TEX_BASE + "doors/porta_madeira_2.png", 1, 1, true);
    const doorMat = new THREE.MeshStandardMaterial({ map: realDoorTex, color: 0x9b8672, roughness: 0.82 });

    // Chão, teto, 4 paredes isoladas a Y=60 e porta de madeira real
    makeBox(12.0, 0.16, 10.0, floorMat, BHX, BHY + 0.08, BHZ, false);
    makeBox(12.4, 0.24, 10.4, wallMat, BHX, BHY + 3.92, BHZ, false, null, true);
    makeBox(12.0, 3.85, 0.34, wallMat, BHX, BHY + 2.02, BHZ - 4.9, true, null, true);
    makeBox(12.0, 3.85, 0.34, wallMat, BHX, BHY + 2.02, BHZ + 4.9, true, null, true);
    makeBox(0.34, 3.85, 10.0, wallMat, BHX - 5.9, BHY + 2.02, BHZ, true, null, true);
    makeBox(0.34, 3.85, 10.0, wallMat, BHX + 5.9, BHY + 2.02, BHZ, true, null, true);
    makeBox(1.42, 2.72, 0.10, doorMat, BHX, BHY + 1.46, BHZ + 4.71, false);
    // Batente gasto em volta da porta
    makeBox(1.62, 0.12, 0.16, wornWoodMat, BHX, BHY + 2.84, BHZ + 4.69, false);
    makeBox(0.11, 2.76, 0.16, wornWoodMat, BHX - 0.74, BHY + 1.46, BHZ + 4.69, false);
    makeBox(0.11, 2.76, 0.16, wornWoodMat, BHX + 0.74, BHY + 1.46, BHZ + 4.69, false);

    // Manchas de humidade / sujidade nas paredes e chão (parede usada e velha!)
    const grimeTex = makeCanvasTex(512, 256, (gg, w, h) => {
      gg.clearRect(0, 0, w, h);
      for (let i = 0; i < 18; i++) {
        const gx = (i * 73) % w;
        const gy = (i % 2 === 0 ? h * 0.92 : h * 0.08);
        const rad = 32 + (i * 19) % 58;
        const rg = gg.createRadialGradient(gx, gy, 4, gx, gy, rad);
        rg.addColorStop(0, "rgba(24,18,12,0.52)");
        rg.addColorStop(0.6, "rgba(38,30,20,0.22)");
        rg.addColorStop(1, "rgba(20,16,10,0)");
        gg.fillStyle = rg;
        gg.beginPath(); gg.arc(gx, gy, rad, 0, Math.PI * 2); gg.fill();
      }
      // Escorrimentos verticais de humidade
      for (let d = 0; d < 22; d++) {
        const dx = (d * 29 + 14) % w;
        const dh = 40 + (d * 37) % 140;
        const dg = gg.createLinearGradient(dx, 0, dx, dh);
        dg.addColorStop(0, "rgba(22,17,11,0.34)");
        dg.addColorStop(1, "rgba(22,17,11,0)");
        gg.fillStyle = dg;
        gg.fillRect(dx, 0, 5 + (d % 4) * 3, dh);
      }
    });
    const grimeMat = new THREE.MeshBasicMaterial({ map: grimeTex, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    const nGrime = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 3.6), grimeMat);
    nGrime.position.set(BHX, BHY + 1.96, BHZ - 4.715); bhGroup.add(nGrime);
    const wGrime = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 3.6), grimeMat);
    wGrime.rotation.y = Math.PI * 0.5; wGrime.position.set(BHX - 5.715, BHY + 1.96, BHZ); bhGroup.add(wGrime);
    const eGrime = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 3.6), grimeMat);
    eGrime.rotation.y = -Math.PI * 0.5; eGrime.position.set(BHX + 5.715, BHY + 1.96, BHZ); bhGroup.add(eGrime);
    const fGrime = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 8.8), grimeMat);
    fGrime.rotation.x = -Math.PI * 0.5; fGrime.position.set(BHX, floorY + 0.008, BHZ); bhGroup.add(fGrime);

    // 2 zonas de reboco descascado mostrando tijolo velho na parede Este e Oeste
    const brickPatch1 = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.35), brickMat);
    brickPatch1.rotation.y = -Math.PI * 0.5;
    brickPatch1.position.set(BHX + 5.70, BHY + 1.55, BHZ + 1.6);
    bhGroup.add(brickPatch1);
    const brickPatch2 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.95), brickMat);
    brickPatch2.rotation.y = Math.PI * 0.5;
    brickPatch2.position.set(BHX - 5.70, BHY + 0.82, BHZ + 2.55);
    bhGroup.add(brickPatch2);

    // Lâmpada nua pendente no teto com fio real
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 6), new THREE.MeshBasicMaterial({ color: 0x111111 }));
    cord.position.set(BHX, BHY + 3.62, BHZ + 0.35); bhGroup.add(cord);
    const bulbLight = new THREE.PointLight(0xffd089, 2.05, 16, 1.5);
    bulbLight.position.set(BHX, BHY + 3.30, BHZ + 0.35);
    bhGroup.add(bulbLight);
    const bulbMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.10, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe8b5 })
    );
    bulbMesh.position.copy(bulbLight.position);
    bhGroup.add(bulbMesh);

    // 2. COLCHÃO SUJO NO CHÃO (SE, sem tapar a porta nem os anéis de interação!)
    const cardboardTex = makeCanvasTex(256, 256, (cg, w, h) => {
      cg.fillStyle = "#8a6a43"; cg.fillRect(0, 0, w, h);
      cg.strokeStyle = "rgba(62,43,24,0.35)"; cg.lineWidth = 2;
      for (let y = 0; y < h; y += 8) { cg.beginPath(); cg.moveTo(0, y); cg.lineTo(w, y); cg.stroke(); }
      // Fita castanha rasgada
      cg.fillStyle = "rgba(130,96,52,0.75)"; cg.fillRect(0, h * 0.45, w, 26);
      cg.strokeStyle = "rgba(40,28,16,0.45)"; cg.lineWidth = 4; cg.strokeRect(4, 4, w - 8, h - 8);
    });
    const cardboardMat = new THREE.MeshStandardMaterial({ map: cardboardTex, roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -1 });

    // Cartões estendidos por baixo do colchão (típico improviso de mendigo)
    const bedCard1 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.03, 1.55), cardboardMat);
    bedCard1.position.set(159.1, floorY + 0.015, 114.6); bedCard1.rotation.y = 0.08; bhGroup.add(bedCard1);
    const bedCard2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, 1.25), cardboardMat);
    bedCard2.position.set(158.1, floorY + 0.02, 113.9); bedCard2.rotation.y = -0.22; bhGroup.add(bedCard2);
    // Colchão gasto e manchado
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.22, 1.08), mattressMat);
    mattress.position.set(159.2, floorY + 0.14, 114.65); mattress.rotation.y = -0.06; bhGroup.add(mattress);
    const mStainTex = makeCanvasTex(256, 128, (mg, w, h) => {
      mg.clearRect(0, 0, w, h);
      [[64, 52, 42], [170, 74, 34], [120, 42, 26]].forEach(([x, y, r]) => {
        const rg = mg.createRadialGradient(x, y, 4, x, y, r);
        rg.addColorStop(0, "rgba(72,54,32,0.52)"); rg.addColorStop(1, "rgba(72,54,32,0)");
        mg.fillStyle = rg; mg.beginPath(); mg.arc(x, y, r, 0, Math.PI * 2); mg.fill();
      });
    });
    const mStain = new THREE.Mesh(new THREE.PlaneGeometry(1.90, 1.02), new THREE.MeshBasicMaterial({ map: mStainTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    mStain.rotation.x = -Math.PI * 0.5; mStain.rotation.z = -0.06;
    mStain.position.set(159.2, floorY + 0.258, 114.65); bhGroup.add(mStain);
    // Cobertor amarrotado dobrado torto sobre o colchão
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.10, 1.06), blanketMat);
    blanket.position.set(158.95, floorY + 0.28, 114.68); blanket.rotation.set(0.04, 0.12, -0.05); bhGroup.add(blanket);
    // Almofada gasta
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.62), mattressMat);
    pillow.position.set(159.86, floorY + 0.30, 114.62); pillow.rotation.set(0.05, 0.24, 0.08); bhGroup.add(pillow);
    addCollider(158.0, 160.3, 113.9, 115.35, BHY, BHY + 0.55);

    // 3. MESA GASTA, MESA TOMBADA, 3 CADEIRAS CAÍDAS & RÁDIO PORTÁTIL REAL
    const intactTable = new THREE.Group();
    intactTable.position.set(152.2, floorY, 110.2);
    const tTop = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.95), wornWoodMat);
    tTop.position.y = 0.76;
    intactTable.add(tTop);
    [[-0.6, -0.35], [0.6, -0.35], [-0.6, 0.35], [0.6, 0.35]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), wornWoodMat);
      leg.position.set(lx, 0.38, lz);
      intactTable.add(leg);
    });
    // Rádio portátil com textura frontal realista (altifalante, dial 107.9 FM, botões)
    const radioFrontTex = makeCanvasTex(256, 128, (rg, w, h) => {
      rg.fillStyle = "#1e2228"; rg.fillRect(0, 0, w, h);
      rg.strokeStyle = "#4b5563"; rg.lineWidth = 4; rg.strokeRect(4, 4, w - 8, h - 8);
      // Grelha do altifalante
      rg.fillStyle = "#0b0d10";
      for (let gx = 18; gx < 126; gx += 10) {
        for (let gy = 22; gy < 108; gy += 10) rg.fillRect(gx, gy, 5, 5);
      }
      // Visor amarelo FM
      rg.fillStyle = "#f2b705"; rg.fillRect(140, 22, 98, 36);
      rg.fillStyle = "#111827"; rg.font = "bold 18px monospace"; rg.textAlign = "center";
      rg.fillText("107.9 FM", 189, 46);
      // Agulha vermelha + botões
      rg.fillStyle = "#dc2626"; rg.fillRect(178, 22, 3, 36);
      rg.fillStyle = "#6b7280";
      rg.beginPath(); rg.arc(162, 86, 14, 0, Math.PI * 2); rg.arc(212, 86, 14, 0, Math.PI * 2); rg.fill();
    });
    const radioBodyMat = new THREE.MeshStandardMaterial({ color: 0x22262d, roughness: 0.55, metalness: 0.35 });
    const radioFrontMat = new THREE.MeshStandardMaterial({ map: radioFrontTex, roughness: 0.45, emissive: new THREE.Color(0x3a2a04), emissiveMap: radioFrontTex, emissiveIntensity: 0.45 });
    const radioBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.23, 0.17),
      [radioBodyMat, radioBodyMat, radioBodyMat, radioBodyMat, radioFrontMat, radioBodyMat]
    );
    radioBox.position.set(-0.22, 0.91, -0.08);
    radioBox.rotation.y = 0.22;
    intactTable.add(radioBox);
    bhGroup.add(intactTable);
    addCollider(151.35, 153.05, 109.6, 110.8, BHY, BHY + 1.4);

    // Mesa caída no lado Este + 3 cadeiras derrubadas com textura real de madeira
    const tippedTable = new THREE.Group();
    tippedTable.position.set(158.6, BHY + 0.52, 112.0);
    tippedTable.rotation.set(0.22, -0.55, 0.78);
    tippedTable.add(tTop.clone());
    bhGroup.add(tippedTable);

    const makeFallenChair = (cx, cz, rx, ry, rz) => {
      const cg = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), wornWoodMat);
      seat.position.y = 0.45;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.06), wornWoodMat);
      back.position.set(0, 0.72, -0.2);
      const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.06), wornWoodMat);
      l1.position.set(-0.18, 0.22, 0.18);
      const l2 = l1.clone(); l2.position.set(0.18, 0.22, 0.18);
      const l3 = l1.clone(); l3.position.set(-0.18, 0.22, -0.18);
      const l4 = l1.clone(); l4.position.set(0.18, 0.22, -0.18);
      cg.add(seat, back, l1, l2, l3, l4);
      cg.position.set(cx, BHY + 0.36, cz);
      cg.rotation.set(rx, ry, rz);
      bhGroup.add(cg);
    };
    makeFallenChair(153.8, 112.8, 1.38, 0.4, 0.3);
    makeFallenChair(157.0, 110.2, -1.25, -0.8, 0.5);
    makeFallenChair(156.6, 114.6, 0.1, 0.7, 1.42);

    // 4. COMIDA, GARRAFAS, LATAS, JORNAIS, CARTÕES E SACOS DO LIXO (materiais reais!)
    const pizzaTex = makeCanvasTex(256, 256, (pz, w, h) => {
      pz.fillStyle = "#c49f68"; pz.fillRect(0, 0, w, h);
      pz.fillStyle = "rgba(92,58,20,0.45)";
      pz.beginPath(); pz.arc(128, 128, 98, 0, Math.PI * 2); pz.fill();
      // Pizza meio comida
      pz.fillStyle = "#d97706";
      pz.beginPath(); pz.moveTo(128, 128); pz.arc(128, 128, 86, 0.4, Math.PI * 1.45); pz.closePath(); pz.fill();
      pz.fillStyle = "#fbbf24";
      pz.beginPath(); pz.moveTo(128, 128); pz.arc(128, 128, 74, 0.45, Math.PI * 1.4); pz.closePath(); pz.fill();
      pz.fillStyle = "#991b1b";
      [[92, 112], [116, 152], [86, 156], [108, 88], [148, 166]].forEach(([px, py]) => {
        pz.beginPath(); pz.arc(px, py, 10, 0, Math.PI * 2); pz.fill();
      });
      pz.strokeStyle = "#5c3d1e"; pz.lineWidth = 6; pz.strokeRect(4, 4, w - 8, h - 8);
    });
    const pizzaMat = new THREE.MeshStandardMaterial({ map: pizzaTex, roughness: 0.85 });
    const pizzaBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), [cardboardMat, cardboardMat, pizzaMat, cardboardMat, cardboardMat, cardboardMat]);
    pizzaBox.position.set(152.42, floorY + 0.83, 110.35); pizzaBox.rotation.y = 0.25; bhGroup.add(pizzaBox);

    // Garrafas de vidro realistas (corpo + gargalo)
    const greenGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e5c2b, roughness: 0.14, metalness: 0.12, transparent: true, opacity: 0.86 });
    const brownGlassMat = new THREE.MeshStandardMaterial({ color: 0x5c3415, roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.88 });
    const makeBottle = (x, y, z, rx, ry, rz, isBrown) => {
      const bg = new THREE.Group();
      const mat = isBrown ? brownGlassMat : greenGlassMat;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.19, 10), mat);
      body.position.y = 0.095;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.038, 0.09, 10), mat);
      neck.position.y = 0.235;
      const label = new THREE.Mesh(new THREE.CylinderGeometry(0.0445, 0.0445, 0.075, 10, 1, true), new THREE.MeshStandardMaterial({ color: isBrown ? 0xd6c7a1 : 0xe8e5d8, roughness: 0.8 }));
      label.position.y = 0.09;
      bg.add(body, neck, label);
      bg.position.set(x, y, z); bg.rotation.set(rx, ry, rz);
      bhGroup.add(bg);
    };
    makeBottle(151.78, floorY + 0.80, 110.42, 0, 0.4, 0, false);
    makeBottle(156.6, floorY + 0.045, 111.7, Math.PI * 0.5, 0.6, 0.4, false);
    makeBottle(153.2, floorY + 0.045, 114.2, Math.PI * 0.5, -0.8, 0.2, true);
    makeBottle(158.1, floorY + 0.045, 113.3, Math.PI * 0.5, 1.3, 0.1, true);
    makeBottle(154.6, floorY, 108.9, 0, 0.9, 0, false);

    // Latas metálicas (conserva / cerveja)
    [[152.58, floorY + 0.86, 109.92, 0], [153.05, floorY + 0.055, 113.9, 1.5], [155.1, floorY + 0.055, 113.1, 1.55], [157.4, floorY + 0.055, 112.9, 0]].forEach(([x, y, z, rx], idx) => {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.13, 10), tinMat);
      can.position.set(x, y, z); can.rotation.set(rx, idx * 0.9, 0.1);
      bhGroup.add(can);
    });

    // Sacos do lixo orgânicos (não são cubos — geometria irregular de plástico escuro!)
    const trashBagMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.34, metalness: 0.18 });
    const makeTrashBag = (x, z, sx, sy, sz, ry) => {
      const bag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), trashBagMat);
      bag.scale.set(sx, sy, sz);
      bag.position.set(x, floorY + 0.22 * sy, z);
      bag.rotation.set(0.15, ry, 0.08);
      bhGroup.add(bag);
    };
    makeTrashBag(150.35, 108.15, 1.15, 0.88, 1.05, 0.4);
    makeTrashBag(150.95, 108.65, 0.92, 0.72, 0.88, 1.6);
    makeTrashBag(160.25, 108.35, 1.08, 0.82, 0.95, 2.2);

    // Caixas de cartão amontoadas perto do canto Oeste + jornais/lixo de papel espalhados no chão
    const cb1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.54), cardboardMat);
    cb1.position.set(150.55, floorY + 0.23, 115.2); cb1.rotation.y = 0.28; bhGroup.add(cb1);
    const cb2 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.44), cardboardMat);
    cb2.position.set(150.62, floorY + 0.64, 115.16); cb2.rotation.y = -0.35; bhGroup.add(cb2);
    const cb3 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.48), cardboardMat);
    cb3.position.set(151.35, floorY + 0.16, 115.55); cb3.rotation.y = 0.72; bhGroup.add(cb3);

    const newspaperTex = makeCanvasTex(256, 256, (ng, w, h) => {
      drawDirtyPaperBase(ng, w, h, 77, false, false);
      ng.fillStyle = "#1f2937"; ng.fillRect(18, 18, w - 36, 26);
      ng.fillStyle = "#f3f4f6"; ng.font = "bold 16px serif"; ng.textAlign = "center";
      ng.fillText("LISBOA À NOITE", w / 2, 37);
      ng.fillStyle = "rgba(30,30,30,0.55)";
      for (let col = 0; col < 3; col++) {
        for (let ln = 0; ln < 14; ln++) ng.fillRect(20 + col * 74, 58 + ln * 12, 62, 5);
      }
    });
    const newsMat = new THREE.MeshStandardMaterial({ map: newspaperTex, roughness: 0.96, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    [[154.2, 111.4, 0.4], [156.2, 113.8, -0.7], [153.4, 108.9, 1.1], [157.8, 111.1, -0.3], [151.9, 113.2, 0.85]].forEach(([nx, nz, ry], idx) => {
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.38), newsMat);
      sheet.rotation.set(-Math.PI * 0.5, 0, ry);
      sheet.position.set(nx, floorY + 0.014 + idx * 0.002, nz);
      bhGroup.add(sheet);
    });

    // 5. IMAGEM 1 — PAREDE OESTE: PAPEL BRANCO ESCRITO À MÃO APENAS «São Paulo - Lisboa»
    const spTex = makeCanvasTex(512, 360, (sg, w, h) => {
      drawDirtyPaperBase(sg, w, h, 12, true, false);
      sg.save();
      sg.translate(w / 2, h / 2);
      sg.rotate(-0.04);
      sg.fillStyle = "#161618";
      sg.textAlign = "center";
      sg.textBaseline = "middle";
      sg.font = "italic bold 54px 'Comic Sans MS', 'Segoe Print', cursive, sans-serif";
      sg.fillText("São Paulo - Lisboa", 0, 4);
      // Traço imperfeito à mão sublinhando ligeiramente
      sg.strokeStyle = "rgba(25,25,28,0.72)";
      sg.lineWidth = 4;
      sg.beginPath();
      sg.moveTo(-200, 44);
      sg.quadraticCurveTo(-20, 56, 198, 40);
      sg.stroke();
      sg.restore();
    });
    const spSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.84),
      new THREE.MeshStandardMaterial({ map: spTex, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2 })
    );
    spSign.position.set(BHX - 5.69, BHY + 2.02, BHZ - 0.65);
    spSign.rotation.set(0, Math.PI * 0.5, 0.06);
    bhGroup.add(spSign);

    // 6. IMAGEM 2 — PAREDE NORTE: VÁRIOS PAPÉIS A4 BRANCOS DESORGANIZADOS COM FOTOS E PLANO PARA MATAR O GRUPO (SEM PORCO!)
    const wallZ = BHZ - 4.70;
    const makeWallPaper = (x, y, zOff, w, h, rz, tex) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.93,
          emissive: new THREE.Color(0x161411),
          emissiveMap: tex,
          emissiveIntensity: 0.16,
          polygonOffset: true,
          polygonOffsetFactor: -2
        })
      );
      m.position.set(x, y, wallZ + zOff);
      m.rotation.z = rz;
      bhGroup.add(m);
      return { x, y, z: wallZ + zOff };
    };

    const targetSheets = [
      { idx: 0, x: BHX - 2.38, y: BHY + 2.48, zOff: 0.02, rz: -0.09, name: "NERO DANCHO",  note: "1.º Dir. · Pink St",      stamp: "MATAR 1.º" },
      { idx: 1, x: BHX - 1.24, y: BHY + 1.56, zOff: 0.03, rz:  0.07, name: "SANTANA",      note: "sempre c/ ele!",          stamp: "ELIMINAR" },
      { idx: 2, x: BHX + 0.96, y: BHY + 2.60, zOff: 0.02, rz:  0.11, name: "DELYK DESOSA", note: "Elocuente / noite",       stamp: "APAGAR" },
      { idx: 3, x: BHX + 2.02, y: BHY + 1.62, zOff: 0.04, rz: -0.08, name: "DJ SAMUKA",    note: "pratos · cortar já",      stamp: "MATAR" },
      { idx: 4, x: BHX + 2.52, y: BHY + 2.68, zOff: 0.01, rz:  0.05, name: "YURI NR5",     note: "São Paulo - Lisboa",      stamp: "ALVO" }
    ];

    const pinPts = [];
    targetSheets.forEach((ts) => {
      const tex = makeCanvasTex(300, 424, (g, w, h) => {
        drawDirtyPaperBase(g, w, h, 30 + ts.idx * 7, true, true);
        drawTargetPhoto(g, w * 0.5, h * 0.41, 178, 178, ts.idx);
        g.fillStyle = "#161618";
        g.textAlign = "center";
        g.font = "bold 28px 'Comic Sans MS', 'Segoe Print', cursive, sans-serif";
        g.fillText(ts.name, w * 0.5, h * 0.74);
        g.font = "italic 21px 'Comic Sans MS', 'Segoe Print', cursive, sans-serif";
        g.fillStyle = "#26262a";
        g.fillText(ts.note, w * 0.5, h * 0.82);
        // Palavra "MATAR / ELIMINAR" rabiscada a marcador vermelho
        g.save();
        g.translate(w * 0.52, h * 0.91);
        g.rotate((ts.idx % 2 === 0 ? -0.08 : 0.06));
        g.fillStyle = "#b91c1c";
        g.font = "bold 26px 'Comic Sans MS', 'Segoe Print', cursive, sans-serif";
        g.fillText(ts.stamp, 0, 0);
        g.restore();
      });
      pinPts.push(makeWallPaper(ts.x, ts.y, ts.zOff, 0.88, 1.24, ts.rz, tex));
    });

    // Folha A4 central: mapa desenhado à mão do plano de emboscada para matar o grupo inteiro
    const mapPlanTex = makeCanvasTex(460, 340, (g, w, h) => {
      drawDirtyPaperBase(g, w, h, 91, true, true);
      g.fillStyle = "#b91c1c";
      g.textAlign = "center";
      g.font = "bold 28px 'Comic Sans MS', 'Segoe Print', cursive, sans-serif";
      g.fillText("MATAR O GRUPO TODO", w * 0.5, 52);
      g.strokeStyle = "#b91c1c"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(64, 62); g.lineTo(396, 58); g.stroke();

      // Mapa torto rabiscado a caneta preta
      g.strokeStyle = "#1f1f22"; g.lineWidth = 3;
      g.beginPath();
      g.moveTo(40, 220); g.lineTo(420, 210);
      g.moveTo(130, 88); g.lineTo(148, 300);
      g.moveTo(318, 92); g.lineTo(302, 295);
      g.stroke();

      // Pontos riscados à mão
      g.font = "bold 17px 'Comic Sans MS', cursive, sans-serif";
      g.fillStyle = "#111";
      g.fillText("CASA", 86, 198);
      g.fillText("PINK ST", 222, 200);
      g.fillText("ELOCUENTE", 358, 192);
      // Bonequinhos riscados a vermelho
      g.strokeStyle = "#dc2626"; g.lineWidth = 3;
      g.setLineDash([7, 5]);
      g.beginPath();
      g.moveTo(86, 232); g.quadraticCurveTo(185, 290, 355, 236);
      g.moveTo(310, 118); g.lineTo(235, 190);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = "#b91c1c";
      g.font = "bold 20px 'Comic Sans MS', cursive, sans-serif";
      g.fillText("EMBOSCADA 03:00!", 225, 126);
      g.fillText("BLOQUEAR SAÍDA ->", 162, 286);
      g.fillText("X  X  X", 355, 258);
    });
    const planPt = makeWallPaper(BHX - 0.16, BHY + 2.42, 0.05, 1.24, 0.92, -0.05, mapPlanTex);

    // Folha A4 com lista escrita à mão mal feita (riscos e palavras sublinhadas)
    const listPlanTex = makeCanvasTex(300, 424, (g, w, h) => {
      drawDirtyPaperBase(g, w, h, 108, true, true);
      // Linhas de caderno/folha
      g.strokeStyle = "rgba(59,130,246,0.22)"; g.lineWidth = 2;
      for (let ly = 84; ly < h - 30; ly += 32) {
        g.beginPath(); g.moveTo(24, ly); g.lineTo(w - 24, ly); g.stroke();
      }
      g.fillStyle = "#161618"; g.textAlign = "left";
      g.font = "bold 24px 'Comic Sans MS', cursive, sans-serif";
      g.fillText("ORDEM:", 32, 74);
      const rows = ["1. NERO (sozinho?)", "2. SANTANA", "3. DELYK", "4. SAMUKA", "5. YURI NR5"];
      g.font = "italic bold 22px 'Comic Sans MS', cursive, sans-serif";
      rows.forEach((txt, i) => g.fillText(txt, 30, 114 + i * 40));
      g.fillStyle = "#b91c1c";
      g.font = "bold 22px 'Comic Sans MS', cursive, sans-serif";
      g.fillText("SEM TESTEMUNHAS", 26, 336);
      g.fillText("NÃO DEIXAR", 46, 372);
      g.fillText("NINGUÉM VIVO!", 36, 400);
      // Rabisco a riscar uma nota
      g.strokeStyle = "#111"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(26, 106); g.lineTo(255, 112); g.stroke();
    });
    const listPt = makeWallPaper(BHX - 2.48, BHY + 1.24, 0.03, 0.78, 1.08, 0.12, listPlanTex);

    // 3 bilhetes brancos pequenos e tortos
    const scraps = [
      { x: BHX - 0.12, y: BHY + 1.38, rz: -0.14, w: 0.56, h: 0.42, t1: "HORÁRIOS", t2: "02:40 sair" },
      { x: BHX + 0.92, y: BHY + 1.44, rz:  0.15, w: 0.50, h: 0.36, t1: "PORTA TRÁS", t2: "aberta?" },
      { x: BHX - 1.30, y: BHY + 2.86, rz: -0.11, w: 0.58, h: 0.38, t1: "SOZINHOS!", t2: "levar tudo" }
    ];
    scraps.forEach((sc, i) => {
      const sTex = makeCanvasTex(220, 160, (g, w, h) => {
        drawDirtyPaperBase(g, w, h, 200 + i * 11, true, false);
        g.fillStyle = i === 2 ? "#991b1b" : "#18181b";
        g.textAlign = "center";
        g.font = "bold 26px 'Comic Sans MS', cursive, sans-serif";
        g.fillText(sc.t1, w * 0.5, 68);
        g.font = "italic 22px 'Comic Sans MS', cursive, sans-serif";
        g.fillText(sc.t2, w * 0.5, 112);
      });
      makeWallPaper(sc.x, sc.y, 0.06, sc.w, sc.h, sc.rz, sTex);
    });

    // Fios vermelhos 3D finos ligando os papéis desorganizados na parede
    const stringMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
    const connectPins = (a, b) => {
      const pA = new THREE.Vector3(a.x, a.y + 0.22, a.z + 0.015);
      const pB = new THREE.Vector3(b.x, b.y + 0.22, b.z + 0.015);
      const dir = new THREE.Vector3().subVectors(pB, pA);
      const len = dir.length();
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, len, 4), stringMat);
      cyl.position.copy(pA).addScaledVector(dir, 0.5);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      bhGroup.add(cyl);
    };
    connectPins(pinPts[0], planPt);
    connectPins(pinPts[1], planPt);
    connectPins(pinPts[2], planPt);
    connectPins(pinPts[3], pinPts[2]);
    connectPins(pinPts[4], pinPts[2]);
    connectPins(listPt, pinPts[0]);

    // 7. IMAGEM 3 — VINIS 12" (COM DISCO PRETO A ESPREITAR!) E CAIXAS DE CD DOS REPRESENTANTES
    const makeVinylTex = (title, artist, sub, accent, seed) => makeCanvasTex(256, 256, (pg, w, h) => {
      drawDirtyPaperBase(pg, w, h, seed, false, false);
      pg.fillStyle = "#141416"; pg.textAlign = "center";
      pg.font = "bold 26px Helvetica, Arial, sans-serif";
      pg.fillText(title, w / 2, 74);
      pg.fillStyle = accent;
      pg.font = "bold 20px 'Comic Sans MS', cursive, sans-serif";
      pg.fillText(artist, w / 2, 122);
      pg.strokeStyle = "#141416"; pg.lineWidth = 4;
      pg.strokeRect(18, 18, w - 36, h - 36);
      pg.fillStyle = "#3f3f46";
      pg.font = "italic 16px monospace";
      pg.fillText(sub, w / 2, 192);
    });
    const vinylDiscMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.22, metalness: 0.55 });
    const makeVinylUnit = (x, y, z, rx, ry, title, artist, sub, accent, labelColor, seed) => {
      const vg = new THREE.Group();
      const sTex = makeVinylTex(title, artist, sub, accent, seed);
      const sleeveMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.78 });
      const spineMat = new THREE.MeshStandardMaterial({ color: 0xd8d3c6, roughness: 0.9 });
      const sleeve = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.68, 0.03),
        [spineMat, spineMat, spineMat, spineMat, sleeveMat, spineMat]
      );
      // Disco de vinil preto real com sulcos + rótulo central a espreitar para o lado
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.012, 24), vinylDiscMat);
      disc.rotation.x = Math.PI * 0.5;
      disc.position.set(0.24, 0, -0.002);
      const label = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.015, 16), new THREE.MeshStandardMaterial({ color: labelColor, roughness: 0.65 }));
      label.rotation.x = Math.PI * 0.5;
      label.position.set(0.24, 0, -0.002);
      vg.add(disc, label, sleeve);
      vg.position.set(x, y, z);
      vg.rotation.set(rx, ry, 0);
      bhGroup.add(vg);
    };
    // 3 Vinis encostados à parede perto de yuriInspectPos (158.4, 109.2)
    makeVinylUnit(158.45, floorY + 0.34, BHZ - 4.52, -0.18, -0.22, "PELE & OSSO", "YURI NR5", "EP · 2024", "#991b1b", 0x991b1b, 301);
    makeVinylUnit(159.35, floorY + 0.34, BHZ - 4.46, -0.22, -0.45, "VISÃO", "SANTANA SLIMANE", "ÁLBUM · OPNMP", "#b45309", 0xb45309, 302);
    makeVinylUnit(157.55, floorY + 0.34, BHZ - 4.56, -0.15,  0.14, "ÓDIO PURO", "NO MEU PEITO", "ÁLBUM EXPERIMENTAL", "#111827", 0xdc2626, 303);

    // 3 Caixas de CD (jewel cases translúcidos com capa impressa em papel branco!)
    const jewelSideMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.55 });
    const makeCdCase = (x, y, z, rx, ry, rz, title, artist, sub, accent, seed) => {
      const cdTex = makeVinylTex(title, artist, sub, accent, seed);
      const coverMat = new THREE.MeshStandardMaterial({ map: cdTex, roughness: 0.55 });
      const cd = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.024, 0.25),
        [jewelSideMat, jewelSideMat, coverMat, jewelSideMat, jewelSideMat, jewelSideMat]
      );
      cd.position.set(x, y, z);
      cd.rotation.set(rx, ry, rz);
      bhGroup.add(cd);
    };
    makeCdCase(158.18, floorY + 0.015, 108.55, 0, 0.42, 0, "SEM GRAÇA", "NERO DANCHO", "LUSTFUL · CD", "#7f1d1d", 401);
    makeCdCase(158.78, floorY + 0.015, 108.85, 0, -0.58, 0, "dD", "DELYK DESOSA", "EP · 2024", "#1d4ed8", 402);
    makeCdCase(152.32, floorY + 0.805, 109.90, 0, -0.35, 0, "CORTES & BEATS", "DJ SAMUKA", "OPNMP · CD", "#15803d", 403);

    // Notas de 100€ gastas espalhadas (sem «Covilhã» nem «NR5»)
    const billTex = makeCanvasTex(128, 64, (bg, w, h) => {
      bg.fillStyle = "#2d7a47"; bg.fillRect(0, 0, w, h);
      bg.strokeStyle = "#bbf7d0"; bg.lineWidth = 4; bg.strokeRect(4, 4, w - 8, h - 8);
      bg.fillStyle = "#f0fdf4"; bg.font = "bold 24px Helvetica, Arial, sans-serif";
      bg.textAlign = "center"; bg.textBaseline = "middle";
      bg.fillText("100 €", w / 2, h / 2);
    });
    const billMat = new THREE.MeshStandardMaterial({
      map: billTex, side: THREE.DoubleSide, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -2
    });
    [
      { x: 152.0, y: floorY + 0.81, z: 109.95, ry: 0.35 },
      { x: 158.1, y: floorY + 0.02, z: 109.25, ry: 0.9 },
      { x: 158.65, y: floorY + 0.02, z: 109.05, ry: -0.4 },
      { x: 157.1, y: floorY + 0.02, z: 109.65, ry: 1.2 }
    ].forEach(bp => {
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), billMat);
      bm.rotation.set(-Math.PI * 0.5, 0, bp.ry);
      bm.position.set(bp.x, bp.y, bp.z);
      bhGroup.add(bm);
    });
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
