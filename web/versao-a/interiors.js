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
    const brassKnobMat = window.PS2TextureLib
      ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0xd4af37, repX: 1, repY: 1 })
      : new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.86, roughness: 0.24 });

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
    refs.activeColliderLocId = "exterior";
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

    // Interior completo da Casa de Nero (carregado só quando estamos lá dentro — exterior 100% intacto estilo GTA SA!)
    refs.defaultAddTarget = locationGroups.hero_house;
    refs.activeColliderLocId = "hero_house";
    refs.heroDoors = [];
    refs.bedroomLights = [];
    refs.bedroomLampLight = null;

    // Textura decorativa da janela noturna (apenas enfeite — NÃO mostra a rua nem abre para o vazio!)
    const makeDecorWindowTex = () => {
      const cv = document.createElement("canvas");
      cv.width = 512; cv.height = 384;
      const g = cv.getContext("2d");
      const sky = g.createLinearGradient(0, 0, 0, 384);
      sky.addColorStop(0, "#090f20");
      sky.addColorStop(0.55, "#15233f");
      sky.addColorStop(1, "#252f45");
      g.fillStyle = sky; g.fillRect(0, 0, 512, 384);
      // Reflexo difuso quente de interior/candeeiro no vidro escuro
      const sheen = g.createLinearGradient(0, 0, 512, 384);
      sheen.addColorStop(0, "rgba(180,210,255,0.12)");
      sheen.addColorStop(0.35, "rgba(255,220,165,0.06)");
      sheen.addColorStop(0.5, "rgba(180,210,255,0.16)");
      sheen.addColorStop(1, "rgba(12,18,32,0.08)");
      g.fillStyle = sheen; g.fillRect(0, 0, 512, 384);
      // Pontos de bokeh noturno muito suaves no fundo
      [[90, 260, 24, "rgba(255,200,120,0.16)"], [175, 290, 18, "rgba(255,180,100,0.14)"], [310, 245, 28, "rgba(160,200,255,0.12)"], [410, 275, 22, "rgba(255,170,110,0.15)"]].forEach(([bx, by, br, col]) => {
        const rg = g.createRadialGradient(bx, by, 2, bx, by, br);
        rg.addColorStop(0, col); rg.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = rg; g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
      });
      // Travessas clássicas de caixilharia de madeira
      g.fillStyle = "#2b1c12";
      g.fillRect(0, 0, 512, 18); g.fillRect(0, 366, 512, 18);
      g.fillRect(0, 0, 18, 384); g.fillRect(494, 0, 18, 384);
      g.fillRect(166, 0, 12, 384); g.fillRect(334, 0, 12, 384);
      g.fillRect(0, 186, 512, 12);
      // Cortinado escuro discreto nas bordas
      g.fillStyle = "rgba(42,32,38,0.62)";
      g.fillRect(0, 0, 52, 384); g.fillRect(460, 0, 52, 384);
      const tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    };

    // Helper: porta articulada 3D com pivô na dobradiça + colisor dinâmico (abre/fecha com [E])
    const addSwingDoor = ({ id, label, cx, cz, yBottom, w = 1.1, h = 2.28, rotY = 0, openDir = 1, startOpen = false }) => {
      // Moldura fixa em volta do vão
      const fg = new THREE.Group();
      const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.10, h + 0.08, 0.18), darkTrim); frameL.position.set(-w * 0.5, h * 0.5 + 0.04, 0); fg.add(frameL);
      const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.10, h + 0.08, 0.18), darkTrim); frameR.position.set(w * 0.5, h * 0.5 + 0.04, 0); fg.add(frameR);
      const frameT = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.12, 0.20), darkTrim); frameT.position.set(0, h + 0.06, 0); fg.add(frameT);
      fg.position.set(cx + OX, yBottom, cz + OZ);
      fg.rotation.y = rotY;
      locationGroups.hero_house.add(fg);

      // Folha móvel num pivô na dobradiça (-w/2) — fica em skipMerge!
      const pivot = new THREE.Group();
      pivot.userData.noMerge = true;
      pivot.position.set(cx + OX - Math.cos(rotY) * (w * 0.5 - 0.04), yBottom, cz + OZ + Math.sin(rotY) * (w * 0.5 - 0.04));
      pivot.rotation.y = rotY;
      const leafWrap = new THREE.Group();
      leafWrap.userData.noMerge = true;
      const lw = w - 0.10;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(lw, h - 0.04, 0.075), woodReal);
      leaf.position.set(lw * 0.5, h * 0.5, 0);
      leaf.userData.noMerge = true;
      leafWrap.add(leaf);
      const insetT = new THREE.Mesh(new THREE.BoxGeometry(lw * 0.62, h * 0.34, 0.095), darkTrim);
      insetT.position.set(lw * 0.5, h * 0.68, 0); insetT.userData.noMerge = true; leafWrap.add(insetT);
      const insetB = new THREE.Mesh(new THREE.BoxGeometry(lw * 0.62, h * 0.28, 0.095), darkTrim);
      insetB.position.set(lw * 0.5, h * 0.26, 0); insetB.userData.noMerge = true; leafWrap.add(insetB);
      [-0.065, 0.065].forEach(kz => {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), brassKnobMat);
        knob.position.set(lw * 0.84, h * 0.45, kz);
        knob.userData.noMerge = true;
        leafWrap.add(knob);
      });
      pivot.add(leafWrap);
      const openAngle = openDir * Math.PI * 0.52;
      leafWrap.rotation.y = startOpen ? openAngle : 0;
      locationGroups.hero_house.add(pivot);

      const isZWall = Math.abs(Math.sin(rotY)) > 0.5;
      const c = isZWall
        ? hCol(cx - 0.14, cx + 0.14, cz - w * 0.46 + OZ, cz + w * 0.46 + OZ, yBottom, yBottom + h)
        : hCol(cx - w * 0.46, cx + w * 0.46, cz - 0.14 + OZ, cz + 0.14 + OZ, yBottom, yBottom + h);
      c.disabled = startOpen;
      refs.heroDoors.push({
        id, label,
        x: cx + OX, y: yBottom, z: cz + OZ,
        pivot: leafWrap,
        collider: c,
        open: startOpen,
        openAngle
      });
    };

    const addOpenDoorFrame = (cx, cz, yBottom, w = 1.2, h = 2.34, rotY = 0) => {
      const fg = new THREE.Group();
      const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.10, h + 0.06, 0.24), darkTrim); frameL.position.set(-w * 0.5, h * 0.5 + 0.03, 0); fg.add(frameL);
      const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.10, h + 0.06, 0.24), darkTrim); frameR.position.set(w * 0.5, h * 0.5 + 0.03, 0); fg.add(frameR);
      const frameT = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.12, 0.24), darkTrim); frameT.position.set(0, h + 0.06, 0); fg.add(frameT);
      fg.position.set(cx + OX, yBottom, cz + OZ);
      fg.rotation.y = rotY;
      locationGroups.hero_house.add(fg);
    };

    // Átrio R/C em Mármore Real + Caixa de Escadas Estendida (R/C → 1.º → 2.º Andar, teto y = 12.25)
    hBox(11.8, 0.16, 8.2, marbleMat, -28.0, 0.10, OZ, false);
    hBox(12.2, 0.26, 8.4, wallMat, -28.0, 12.25, OZ, false, null, true);
    hBox(0.28, 12.15, 8.2, wallMat, -33.72, 6.10, OZ, true, null, true);
    hBox(11.8, 12.15, 0.28, wallMat, -28.0, 6.10, -4.08 + OZ, true, null, true);
    // Parede Sul da caixa de escadas (R/C fechada; 1.º e 2.º ligam aos apartamentos/portas)
    hBox(11.8, 4.14, 0.28, wallMat, -28.0, 2.09, 4.08 + OZ, true, null, true);
    hBox(2.2, 4.0, 0.28, wallMat, -32.7, 6.2, 4.08 + OZ, true, null, true);
    hBox(11.8, 4.0, 0.28, wallMat, -28.0, 10.2, 4.08 + OZ, false, null, true);
    addFramedDoor(-25.5, 0.18, -3.90 + OZ, 0);
    addFramedDoor(-25.5, 0.18, 3.90 + OZ, Math.PI);

    // Fachada Este da Caixa de Escadas (porta aberta para a rua Oeste + subida até 2.º Andar)
    hBox(0.18, 3.96, 2.66, extPlainPlaster, -22.00, 2.00, -2.90 + OZ, true, null, true);
    hBox(0.18, 3.96, 2.66, extPlainPlaster, -22.00, 2.00,  2.90 + OZ, true, null, true);
    hBox(0.18, 1.06, 3.24, extPlainPlaster, -22.00, 3.45, OZ, false, null, true);
    hBox(0.18, 3.96, 2.66, wallMat, -22.20, 2.00, -2.90 + OZ, false, null, true);
    hBox(0.18, 3.96, 2.66, wallMat, -22.20, 2.00,  2.90 + OZ, false, null, true);
    hBox(0.18, 1.06, 3.24, wallMat, -22.20, 3.45, OZ, false, null, true);
    hBox(0.38, 2.95, 0.14, darkTrim, -22.08, 1.56, -1.56 + OZ, false);
    hBox(0.38, 2.95, 0.14, darkTrim, -22.08, 1.56,  1.56 + OZ, false);
    hBox(0.40, 0.16, 3.28, darkTrim, -22.08, 2.96, OZ, false);
    hBox(0.22, 8.20, 8.20, wallMat, -22.06, 8.15, -0.05 + OZ, true, null, true);
    const lobbyLight = new THREE.PointLight(0xffcb80, 1.45, 12, 2);
    lobbyLight.position.set(-24.2 + OX, 3.5, OZ); locationGroups.hero_house.add(lobbyLight);
    addFramedDoor(-22.18, 0.16, OZ, Math.PI * 0.5, 2.95, 2.90);

    // Elevador Central (-28 + OX, y, OZ) estendido até ao 2.º Andar (y = 0.0 -> 4.2 -> 8.4)
    const ironMat = window.PS2TextureLib
      ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0x352b25, repX: 1, repY: 3 })
      : new THREE.MeshStandardMaterial({ color: 0x261d17, metalness: 0.65, roughness: 0.38 });
    [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]].forEach(([dx, dz]) => {
      hBox(0.14, 12.1, 0.14, ironMat, -28.0 + dx, 6.05, dz + OZ, false);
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

    // NOVA ESCADA QUADRADA (7.5 × 7.3 m à volta do elevador — sentido SE → S → O → N → NE · 2 lances R/C ↔ 1.º ↔ 2.º)
    const buildSquareStairFlight = (baseY, rise) => {
      const steps = 24;
      const angStart = Math.PI * 0.22;
      const angSpan = Math.PI * 1.56;
      const rIn = 1.24;
      const hxMax = 3.72, hzMax = 3.62;
      let prevRail = null;
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        const ang = angStart + t * angSpan;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const sOut = Math.min(
          Math.abs(ca) > 1e-4 ? hxMax / Math.abs(ca) : 99,
          Math.abs(sa) > 1e-4 ? hzMax / Math.abs(sa) : 99
        );
        const sIn = Math.min(
          Math.abs(ca) > 1e-4 ? rIn / Math.abs(ca) : 99,
          Math.abs(sa) > 1e-4 ? rIn / Math.abs(sa) : 99
        );
        const treadLen = Math.max(1.25, sOut - sIn);
        const rMid = (sOut + sIn) * 0.5;
        const ty = baseY + t * rise;
        const cx = -28.0 + OX + ca * rMid;
        const cz = OZ + sa * rMid;
        const isCorner = Math.abs(ca) > 0.38 && Math.abs(sa) > 0.38;
        const treadW = isCorner ? 0.92 : 0.72;
        const tread = new THREE.Mesh(new THREE.BoxGeometry(treadLen, 0.16, treadW), woodReal);
        tread.position.set(cx, ty, cz);
        tread.rotation.y = -ang;
        tread.receiveShadow = true;
        locationGroups.hero_house.add(tread);
        // Espelho/suporte lateral junto ao poço do elevador
        const rxIn = -28.0 + OX + ca * (sIn + 0.10);
        const rzIn = OZ + sa * (sIn + 0.10);
        const riser = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.22), darkTrim);
        riser.position.set(rxIn, ty - 0.12, rzIn);
        riser.rotation.y = -ang;
        locationGroups.hero_house.add(riser);
        // Corrimão exterior contínuo + balaústres
        const rxOut = -28.0 + OX + ca * (sOut - 0.08);
        const rzOut = OZ + sa * (sOut - 0.08);
        if (i % 2 === 0 || i === steps - 1) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.98, 6), ironMat);
          post.position.set(rxOut, ty + 0.50, rzOut);
          locationGroups.hero_house.add(post);
        }
        const rp = new THREE.Vector3(rxOut, ty + 0.98, rzOut);
        if (prevRail) {
          const segLen = prevRail.distanceTo(rp);
          const railSeg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, segLen + 0.04), darkTrim);
          railSeg.position.copy(prevRail).add(rp).multiplyScalar(0.5);
          railSeg.lookAt(rp);
          locationGroups.hero_house.add(railSeg);
        }
        prevRail = rp;
      }
    };
    buildSquareStairFlight(0.18, 4.02); // R/C -> 1.º Direito
    buildSquareStairFlight(4.20, 4.20); // 1.º Direito -> 2.º Andar

    // Patamar do 1.º Andar (y = 4.20, x = -25.95..-21.95, z = -3.65..+3.80) com guarda-corpos
    hBox(3.95, 0.20, 7.65, parquet, -24.08, 4.10, 0.08 + OZ, false);
    hBox(1.25, 0.18, 2.25, parquet, -26.45, 4.10, OZ, false);
    hBox(1.18, 1.02, 0.10, darkTrim, -26.46, 4.71,  1.12 + OZ, true);
    hBox(1.18, 1.02, 0.10, darkTrim, -26.46, 4.71, -1.12 + OZ, true);
    addFramedDoor(-23.8, 4.20, -3.55 + OZ, 0);
    const landLight1 = new THREE.PointLight(0xffcf8b, 1.15, 9.5, 2);
    landLight1.position.set(-23.8 + OX, 7.4, OZ); locationGroups.hero_house.add(landLight1);

    // Patamar do 2.º Andar (y = 8.40) + Guarda-corpos + Porta Fechada do 2.º Andar
    hBox(3.95, 0.20, 7.90, parquet, -24.08, 8.30, -0.15 + OZ, false);
    hBox(1.25, 0.18, 2.25, parquet, -26.45, 8.30, OZ, false);
    hBox(0.10, 1.04, 2.65, darkTrim, -25.95, 8.92,  2.42 + OZ, true);
    hBox(0.10, 1.04, 1.65, darkTrim, -25.95, 8.92, -3.12 + OZ, true);
    hBox(1.18, 1.02, 0.10, darkTrim, -26.46, 8.91,  1.12 + OZ, true);
    hBox(1.18, 1.02, 0.10, darkTrim, -26.46, 8.91, -1.12 + OZ, true);
    hBox(1.25, 3.80, 0.28, wallMat, -22.62, 10.30, 3.80 + OZ, true, null, true);
    hBox(1.90, 3.80, 0.28, wallMat, -26.15, 10.30, 3.80 + OZ, true, null, true);
    hBox(2.40, 1.45, 0.28, wallMat, -24.65, 11.48, 3.80 + OZ, false, null, true);
    addFramedDoor(-24.65, 8.40, 3.74 + OZ, 0, 2.40, 2.35); // Porta 2.º Andar (fechada)
    const landLight2 = new THREE.PointLight(0xffd092, 1.10, 9.5, 2);
    landLight2.position.set(-23.9 + OX, 11.4, OZ); locationGroups.hero_house.add(landLight2);

    // =========================================================================
    // NOVO 1.º DIREITO — APARTAMENTO T4 EXPANDIDO (24.6 × 10.7 m, y = 4.2..8.0)
    // Regra GTA SA: exterior 100% intacto! Janela decorativa APENAS no Q4 Este!
    // =========================================================================
    const Y0 = 4.2, H = 3.8;
    // Laje de chão & teto completos (Cozinha/WCs/Arr./Corredor/Sala/4 Quartos)
    hBox(24.65, 0.22, 10.75, parquet, -34.25, Y0 - 0.11, 6.15 + OZ, false);
    hBox(25.00, 0.24, 11.05, wallMat, -34.25, Y0 + H + 0.12, 6.15 + OZ, false, null, true);

    // Helper rápido de segmento de parede horizontal/vertical (coordenadas exatas da Rev. 3)
    const hWallSeg = (x1, z1, x2, z2, thick = 0.26, hgt = H, yBase = Y0) => {
      const dx = Math.abs(x2 - x1), dz = Math.abs(z2 - z1);
      if (dx < 0.02 && dz < 0.02) return;
      const cx = (x1 + x2) * 0.5, cz = (z1 + z2) * 0.5;
      if (dx >= dz) hBox(dx + thick * 0.3, hgt, thick, wallMat, cx, yBase + hgt * 0.5, cz + OZ, true, null, true);
      else hBox(thick, hgt, dz + thick * 0.3, wallMat, cx, yBase + hgt * 0.5, cz + OZ, true, null, true);
    };

    // Paredes perimetrais exatas (w0..w6) — Parede Este x=-21.95 TOTALMENTE SÓLIDA!
    hWallSeg(-46.55, 0.80, -31.75, 0.80, 0.28);  // w0 Norte ala CZ/WCs/Arr
    hWallSeg(-31.75, 0.80, -31.75, -3.65, 0.28); // w1 Encosta à caixa escadas
    hWallSeg(-31.75, -3.65, -21.95, -3.65, 0.28);// w2 Norte caixa escadas (1.º)
    hWallSeg(-21.95, 0.80, -21.95, 11.50, 0.28); // w3+w4 Parede Este SÓLIDA (Q4)
    hWallSeg(-21.95, 11.50, -46.55, 11.50, 0.28);// w5 Sul (sem janelas!)
    hWallSeg(-46.55, 11.50, -46.55, 0.80, 0.28); // w6 Oeste (sem janelas!)

    // Parede Norte do Corredor (z = 3.80) c/ aberturas WC2, WC1, Arr., Entrada Apt (w7..w11)
    hWallSeg(-42.35, 3.80, -41.05, 3.80, 0.22); // w7
    hWallSeg(-40.05, 3.80, -37.45, 3.80, 0.22); // w8
    hWallSeg(-36.45, 3.80, -33.95, 3.80, 0.22); // w9
    hWallSeg(-32.95, 3.80, -23.90, 3.80, 0.22); // w10
    hWallSeg(-22.30, 3.80, -21.95, 3.80, 0.22); // w11
    // Vergas sobre portas em z = 3.80
    hBox(1.00, 1.46, 0.22, wallMat, -40.55, Y0 + 3.07, 3.80 + OZ, false, null, true); // WC2
    hBox(1.00, 1.46, 0.22, wallMat, -36.95, Y0 + 3.07, 3.80 + OZ, false, null, true); // WC1
    hBox(1.00, 1.46, 0.22, wallMat, -33.45, Y0 + 3.07, 3.80 + OZ, false, null, true); // Arr.
    hBox(1.60, 1.46, 0.22, wallMat, -23.10, Y0 + 3.07, 3.80 + OZ, false, null, true); // Entrada Apt

    // Divisórias verticais Norte (CZ, WC2, WC1, Arr.) (w12..w15)
    hWallSeg(-42.35, 0.80, -42.35, 4.30, 0.22); // w12
    hWallSeg(-42.35, 5.50, -42.35, 6.00, 0.22); // w13
    hBox(0.22, 1.42, 1.20, wallMat, -42.35, Y0 + 3.09, 4.90 + OZ, false, null, true); // Verga CZ/Corredor
    hWallSeg(-38.75, 0.80, -38.75, 3.80, 0.20); // w14
    hWallSeg(-35.15, 0.80, -35.15, 3.80, 0.20); // w15

    // Parede Sul do Corredor (z = 6.00) c/ aberturas CZ/SL, SL, Q1, Q2, Q3, Q4 (w16..w22)
    hWallSeg(-46.55, 6.00, -45.05, 6.00, 0.22); // w16
    hWallSeg(-43.85, 6.00, -42.15, 6.00, 0.22); // w17
    hWallSeg(-40.75, 6.00, -38.75, 6.00, 0.22); // w18
    hWallSeg(-37.65, 6.00, -34.15, 6.00, 0.22); // w19
    hWallSeg(-33.05, 6.00, -29.45, 6.00, 0.22); // w20
    hWallSeg(-28.35, 6.00, -24.80, 6.00, 0.22); // w21
    hWallSeg(-23.70, 6.00, -21.95, 6.00, 0.22); // w22
    // Vergas sobre portas em z = 6.00
    hBox(1.20, 1.42, 0.22, wallMat, -44.45, Y0 + 3.09, 6.00 + OZ, false, null, true); // CZ/SL
    hBox(1.40, 1.42, 0.22, wallMat, -41.45, Y0 + 3.09, 6.00 + OZ, false, null, true); // SL
    hBox(1.10, 1.46, 0.22, wallMat, -38.20, Y0 + 3.07, 6.00 + OZ, false, null, true); // Q1
    hBox(1.10, 1.46, 0.22, wallMat, -33.60, Y0 + 3.07, 6.00 + OZ, false, null, true); // Q2
    hBox(1.10, 1.46, 0.22, wallMat, -28.90, Y0 + 3.07, 6.00 + OZ, false, null, true); // Q3
    hBox(1.10, 1.46, 0.22, wallMat, -24.25, Y0 + 3.07, 6.00 + OZ, false, null, true); // Q4

    // Divisórias verticais entre Sala e os 4 Quartos (w23..w26)
    hWallSeg(-40.55, 6.00, -40.55, 11.50, 0.20); // w23 (SL | Q1)
    hWallSeg(-35.90, 6.00, -35.90, 11.50, 0.20); // w24 (Q1 | Q2)
    hWallSeg(-31.25, 6.00, -31.25, 11.50, 0.20); // w25 (Q2 | Q3)
    hWallSeg(-26.60, 6.00, -26.60, 11.50, 0.20); // w26 (Q3 | Q4)

    // Janela DECORATIVA em textura APENAS na parede Este do Quarto 4 · Nero (z: 7.20..10.30)
    const decorWinMat = new THREE.MeshBasicMaterial({ map: makeDecorWindowTex() });
    const decorWinPane = new THREE.Mesh(new THREE.PlaneGeometry(3.02, 1.72), decorWinMat);
    decorWinPane.rotation.y = -Math.PI * 0.5;
    decorWinPane.position.set(-22.11 + OX, Y0 + 1.92, 8.75 + OZ);
    locationGroups.hero_house.add(decorWinPane);
    hBox(0.10, 0.12, 3.16, darkTrim, -22.13, Y0 + 1.04, 8.75 + OZ, false);
    hBox(0.10, 0.10, 3.16, darkTrim, -22.13, Y0 + 2.82, 8.75 + OZ, false);
    hBox(0.10, 1.88, 0.10, darkTrim, -22.13, Y0 + 1.92, 7.22 + OZ, false);
    hBox(0.10, 1.88, 0.10, darkTrim, -22.13, Y0 + 1.92, 10.28 + OZ, false);

    // PORTAS ARTICULADAS [E] EM TODOS OS 4 QUARTOS, WCs, ARRUMAÇÕES & ENTRADA APT (abrem sempre para dentro da respetiva divisão!)
    addSwingDoor({ id: "entrada_apt", label: "Porta de Entrada",     cx: -23.10, cz: 3.80, yBottom: Y0, w: 1.60, rotY: 0, openDir: -1, startOpen: true });
    addSwingDoor({ id: "wc2",         label: "Porta WC 2 (Duche)",   cx: -40.55, cz: 3.80, yBottom: Y0, w: 1.00, rotY: 0, openDir:  1, startOpen: false });
    addSwingDoor({ id: "wc1",         label: "Porta WC 1 (Banheira)",cx: -36.95, cz: 3.80, yBottom: Y0, w: 1.00, rotY: 0, openDir:  1, startOpen: false });
    addSwingDoor({ id: "arr",         label: "Porta Arrumações",     cx: -33.45, cz: 3.80, yBottom: Y0, w: 1.00, rotY: 0, openDir:  1, startOpen: false });
    addSwingDoor({ id: "q1",          label: "Porta Quarto 1",       cx: -38.20, cz: 6.00, yBottom: Y0, w: 1.10, rotY: 0, openDir: -1, startOpen: false });
    addSwingDoor({ id: "q2",          label: "Porta Quarto 2",       cx: -33.60, cz: 6.00, yBottom: Y0, w: 1.10, rotY: 0, openDir: -1, startOpen: false });
    addSwingDoor({ id: "q3",          label: "Porta Quarto 3",       cx: -28.90, cz: 6.00, yBottom: Y0, w: 1.10, rotY: 0, openDir: -1, startOpen: false });
    addSwingDoor({ id: "q4",          label: "Porta Quarto 4 (Nero)",cx: -24.25, cz: 6.00, yBottom: Y0, w: 1.10, rotY: 0, openDir: -1, startOpen: false });
    // Vãos emoldurados abertos entre Corredor, Cozinha e Sala
    addOpenDoorFrame(-42.35, 4.90, Y0, 1.20, 2.34, Math.PI * 0.5);
    addOpenDoorFrame(-44.45, 6.00, Y0, 1.20, 2.34, 0);
    addOpenDoorFrame(-41.45, 6.00, Y0, 1.40, 2.34, 0);

    // Rodapés e 2 Lustres quentes no Corredor (CR: -42.35..-21.95, z: 3.8..6.0)
    [-36.5, -26.5].forEach(lx => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.65, 6), brassKnobMat);
      rod.position.set(lx + OX, Y0 + 3.66, 4.9 + OZ); locationGroups.hero_house.add(rod);
      const bulb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 1),
        new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffc66e, emissiveIntensity: 0.9, roughness: 0.2 })
      );
      bulb.position.set(lx + OX, Y0 + 3.30, 4.9 + OZ); locationGroups.hero_house.add(bulb);
      const pl = new THREE.PointLight(0xffcf88, 1.0, 9.0, 2);
      pl.position.set(lx + OX, Y0 + 3.1, 4.9 + OZ); locationGroups.hero_house.add(pl);
    });

    // ------------------ COZINHA (CZ: -46.55..-42.35, z: 0.8..6.0) ------------------
    const chromeMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0xd0d6de }) : new THREE.MeshStandardMaterial({ color: 0xd0d6de, metalness: 0.88, roughness: 0.20 });
    const stoveMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0x262932 }) : new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.35, metalness: 0.55 });
    const fridgeMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_ceramic_gloss", { color: 0xe3ebe6 }) : new THREE.MeshStandardMaterial({ color: 0xdfe8e2, roughness: 0.32, metalness: 0.16 });
    const porcMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_ceramic_gloss", { color: 0xf4f7fa }) : new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.18, metalness: 0.06 });
    const tubInnerMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_ceramic_gloss", { color: 0xdbe7f2 }) : new THREE.MeshStandardMaterial({ color: 0xdbe7f2, roughness: 0.22 });
    const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xcfe4f5, roughness: 0.06, metalness: 0.88, emissive: 0x3b5870, emissiveIntensity: 0.25 });
    const brassMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0xd4af37 }) : new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.22 });

    hBox(4.15, 0.054, 5.15, kitchenTile, -44.45, Y0 + 0.03, 3.40 + OZ, false);
    // Bancada/Fogão/Lava-loiça na parede Oeste (-46.1, 3.4)
    hBox(0.75, 0.90, 3.40, darkTrim, -46.05, Y0 + 0.45, 3.40 + OZ, true, "Bancada Cozinha");
    hBox(0.80, 0.08, 3.46, stoveMat, -46.05, Y0 + 0.93, 3.40 + OZ, false);
    [-1.1, -0.35, 0.4, 1.15].forEach(dz => {
      hBox(0.40, 0.72, 0.72, darkTrim, -46.22, Y0 + 2.15, 3.40 + dz + OZ, false);
    });
    hBox(0.50, 0.04, 0.64, chromeMat, -46.02, Y0 + 0.97, 2.55 + OZ, false);
    hBox(0.52, 0.04, 0.64, stoveMat, -46.02, Y0 + 0.97, 4.10 + OZ, false);
    [[-0.12, -0.14], [0.12, -0.14], [-0.12, 0.14], [0.12, 0.14]].forEach(([bx, bz]) => {
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.025, 10), chromeMat);
      burner.position.set(-46.02 + OX + bx, Y0 + 1.00, 4.10 + bz + OZ); locationGroups.hero_house.add(burner);
    });
    // Frigorífico (-46.1, 1.3)
    hBox(0.75, 1.88, 0.80, fridgeMat, -46.05, Y0 + 0.94, 1.32 + OZ, true, "Frigorífico Cozinha");
    hBox(0.04, 0.30, 0.04, chromeMat, -45.65, Y0 + 1.12, 1.56 + OZ, false);
    // Mesa da Cozinha (-43.8, 2.8) + 2 Cadeiras
    hBox(1.40, 0.08, 0.90, woodReal, -43.80, Y0 + 0.76, 2.80 + OZ, true, "Mesa Cozinha");
    [[-0.58, -0.34], [0.58, -0.34], [-0.58, 0.34], [0.58, 0.34]].forEach(([lx, lz]) => {
      hBox(0.07, 0.76, 0.07, darkTrim, -43.80 + lx, Y0 + 0.38, 2.80 + lz + OZ, false);
    });
    [-0.78, 0.78].forEach(cx => {
      hBox(0.42, 0.05, 0.42, darkTrim, -43.80, Y0 + 0.45, 2.80 + cx * 0.85 + OZ, false);
    });
    const ceilingFanBlades = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 12), brassMat); ceilingFanBlades.add(hub);
    const fanRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8), brassMat); fanRod.position.y = 0.28; ceilingFanBlades.add(fanRod);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.03, 0.16), darkTrim);
      blade.rotation.y = (i * Math.PI) / 2;
      blade.position.set(Math.cos((i * Math.PI) / 2) * 0.52, 0, Math.sin((i * Math.PI) / 2) * 0.52);
      ceilingFanBlades.add(blade);
    }
    ceilingFanBlades.position.set(-44.45 + OX, Y0 + 3.45, 3.20 + OZ); locationGroups.hero_house.add(ceilingFanBlades);
    refs.ceilingFanBlades = ceilingFanBlades;
    const kitchenLight = new THREE.PointLight(0xffe0b0, 1.3, 8.5, 2);
    kitchenLight.position.set(-44.45 + OX, Y0 + 3.15, 3.20 + OZ); locationGroups.hero_house.add(kitchenLight);

    // ------------------ WC 2 · DUCHE (-42.35..-38.75, z: 0.8..3.8) ------------------
    hBox(3.55, 0.054, 2.95, azulejo, -40.55, Y0 + 0.03, 2.30 + OZ, false);
    hBox(3.50, 1.50, 0.05, azulejo, -40.55, Y0 + 0.75, 0.96 + OZ, false);
    hBox(0.95, 0.12, 0.95, porcMat, -41.78, Y0 + 0.08, 1.42 + OZ, false); // Base duche
    hBox(0.04, 1.95, 0.95, new THREE.MeshStandardMaterial({ color: 0xaad8ec, transparent: true, opacity: 0.30, roughness: 0.08 }), -41.30, Y0 + 1.02, 1.42 + OZ, false);
    hBox(0.90, 0.78, 0.50, darkTrim, -40.15, Y0 + 0.39, 1.18 + OZ, true);
    hBox(0.72, 0.10, 0.42, porcMat, -40.15, Y0 + 0.82, 1.18 + OZ, false);
    hBox(0.76, 0.90, 0.04, mirrorMat, -40.15, Y0 + 1.62, 0.98 + OZ, false);
    const wc2Base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.40, 10), porcMat);
    wc2Base.position.set(-39.25 + OX, Y0 + 0.20, 2.25 + OZ); locationGroups.hero_house.add(wc2Base);
    hBox(0.18, 0.44, 0.36, porcMat, -39.02, Y0 + 0.62, 2.25 + OZ, true);

    // ------------------ WC 1 · BANHEIRA (-38.75..-35.15, z: 0.8..3.8) ------------------
    hBox(3.55, 0.054, 2.95, azulejo, -36.95, Y0 + 0.03, 2.30 + OZ, false);
    hBox(3.50, 1.50, 0.05, azulejo, -36.95, Y0 + 0.75, 0.96 + OZ, false);
    const tubX = -36.25, tubZ = 1.38 + OZ;
    hBox(1.80, 0.14, 0.85, tubInnerMat, tubX, Y0 + 0.08, tubZ, false);
    hBox(1.80, 0.54, 0.09, porcMat, tubX, Y0 + 0.27, tubZ - 0.38, false);
    hBox(1.80, 0.54, 0.09, porcMat, tubX, Y0 + 0.27, tubZ + 0.38, false);
    hBox(0.09, 0.54, 0.85, porcMat, tubX - 0.86, Y0 + 0.27, tubZ, false);
    hBox(0.09, 0.54, 0.85, porcMat, tubX + 0.86, Y0 + 0.27, tubZ, false);
    hCol(tubX - 0.92, tubX + 0.92, tubZ - 0.44, tubZ + 0.44, Y0, Y0 + 0.85);
    hBox(0.90, 0.78, 0.50, darkTrim, -38.05, Y0 + 0.39, 1.18 + OZ, true);
    hBox(0.72, 0.10, 0.42, porcMat, -38.05, Y0 + 0.82, 1.18 + OZ, false);
    hBox(0.76, 0.90, 0.04, mirrorMat, -38.05, Y0 + 1.62, 0.98 + OZ, false);
    const wc1Base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.40, 10), porcMat);
    wc1Base.position.set(-38.22 + OX, Y0 + 0.20, 2.65 + OZ); locationGroups.hero_house.add(wc1Base);
    hBox(0.18, 0.44, 0.36, porcMat, -38.45, Y0 + 0.62, 2.65 + OZ, true);
    const wcLight = new THREE.PointLight(0xd4e8ff, 1.05, 8.5, 2);
    wcLight.position.set(-38.75 + OX, Y0 + 3.1, 2.25 + OZ); locationGroups.hero_house.add(wcLight);

    // ------------------ ARRUMAÇÕES (-35.15..-31.75, z: 0.8..3.8) ------------------
    hBox(2.80, 2.20, 0.50, darkTrim, -33.45, Y0 + 1.10, 1.18 + OZ, true, "Estante Arrumações");
    [0.55, 1.15, 1.75].forEach(sy => {
      hBox(2.70, 0.05, 0.46, woodReal, -33.45, Y0 + sy, 1.22 + OZ, false);
    });
    const crateMat = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 1, 1, { color: 0x8b6c46, roughness: 0.9 });
    hBox(0.72, 0.58, 0.72, crateMat, -32.42, Y0 + 0.29, 2.55 + OZ, true, "Caixas Arrumações");
    hBox(0.56, 0.44, 0.56, crateMat, -32.48, Y0 + 0.80, 2.48 + OZ, false);

    // ------------------ SALA DE ESTAR (SL: -46.55..-40.55, z: 6.0..11.5) ------------------
    const rugMat = new THREE.MeshStandardMaterial({
      map: createPersianRugTexture(),
      normalMap: loadImgTex(PBR_BASE + "Fabric032_Normal.jpg", 3, 4, false),
      roughness: 0.94
    });
    hBox(3.20, 0.03, 3.50, rugMat, -43.55, Y0 + 0.02, 8.95 + OZ, false, "Tapete Persa Sala");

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
    sofaGroup.position.set(-45.78, Y0, 9.20 + OZ);
    hAdd(sofaGroup);
    hCol(-46.30, -45.25, 8.00 + OZ, 10.40 + OZ, Y0, Y0 + 1.2);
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
    tblGroup.position.set(-44.18, Y0, 9.20 + OZ);
    hAdd(tblGroup);
    hCol(-44.58, -43.78, 8.50 + OZ, 9.90 + OZ, Y0, Y0 + 0.6);
    registerEditable(tblGroup, "Mesa Centro Vidro", "mobilia", "#3b2416");

    hBox(0.56, 2.25, 1.40, darkTrim, -45.95, Y0 + 1.12, 6.95 + OZ, true, "Louceiro Clássico");
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.16, 1.68, 10), darkTrim);
    lampPole.position.set(-41.20, Y0 + 0.84, 6.65 + OZ); hAdd(lampPole);
    const redShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.35, 0.4, 14),
      new THREE.MeshStandardMaterial({ color: 0x991820, emissive: 0xd9382e, emissiveIntensity: 0.9 })
    );
    redShade.position.set(-41.20, Y0 + 1.72, 6.65 + OZ); hAdd(redShade);
    hCol(-41.58, -40.82, 6.28 + OZ, 7.02 + OZ, Y0, Y0 + 2.0);
    const salaLight = new THREE.PointLight(0xffa662, 1.45, 10.5, 2);
    salaLight.position.set(-43.4, Y0 + 2.5, 8.8 + OZ); hAdd(salaLight);

    // Piano Vertical Preto na Sala (-41.10, 9.50) virado para Oeste (centro da sala!)
    const pianoGroup = new THREE.Group();
    const pianoBlack = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_wood_furniture", { color: 0x1e2028 }) : new THREE.MeshStandardMaterial({ color: 0x101116, roughness: 0.18, metalness: 0.42 });
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.34, 1.58), pianoBlack); pBody.position.set(0, 0.67, 0); pianoGroup.add(pBody);
    const pKeys = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 1.36), new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.25 }));
    pKeys.position.set(-0.36, 0.76, 0); pianoGroup.add(pKeys);
    for (let k = -0.58; k <= 0.58; k += 0.12) {
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.04), pianoBlack);
      bk.position.set(-0.32, 0.82, k); pianoGroup.add(bk);
    }
    const pLamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.22, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: 0xb8bdc6, metalness: 0.85, roughness: 0.22, emissive: 0xffdfa8, emissiveIntensity: 0.7 })
    );
    pLamp.position.set(-0.08, 1.62, 0); pianoGroup.add(pLamp);
    const mintWood = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_wood_furniture", { color: 0x8cc6a8 }) : new THREE.MeshStandardMaterial({ color: 0x7cb89a, roughness: 0.58 });
    const pSeat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.88), mintWood); pSeat.position.set(-1.05, 0.46, 0); pianoGroup.add(pSeat);
    [[-1.22, -0.34], [-0.88, -0.34], [-1.22, 0.34], [-0.88, 0.34]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 6), mintWood);
      leg.position.set(lx, 0.23, lz); pianoGroup.add(leg);
    });
    pianoGroup.position.set(-41.10, Y0, 9.50 + OZ);
    hAdd(pianoGroup);
    hCol(-41.75, -40.70, 8.65 + OZ, 10.35 + OZ, Y0, Y0 + 2.0);
    registerEditable(pianoGroup, "Piano Vertical 1.º Direito", "piano", "#101116");

    // ------------------ 4 QUARTOS DIFERENTES (Q1..Q4) — TODOS ESCUROS C/ INTERRUPTOR [E] ------------------
    const sheetCols = [0xc4bdb2, 0x8d9eb2, 0x9e8c7a, 0x6f7480];
    const addBed = (cx, cz, w, d, colHex, label) => {
      const sm = makePBR(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 2, 2, { color: colHex, roughness: 0.9 });
      hBox(w, 0.44, d, darkTrim, cx, Y0 + 0.22, cz + OZ, true, label);
      hBox(w - 0.12, 0.16, d - 0.12, sm, cx, Y0 + 0.52, cz + OZ, false);
      const headW = w >= d ? 0.12 : w;
      const headD = w >= d ? d : 0.12;
      const hx = w >= d ? cx + w * 0.5 - 0.08 : cx;
      const hz = w >= d ? cz : cz + d * 0.5 - 0.08;
      hBox(headW, 0.92, headD, darkTrim, hx, Y0 + 0.46, hz + OZ, false);
    };
    const addBedroomLightSwitch = (id, roomName, swX, swZ, lampX, lampZ) => {
      const light = new THREE.PointLight(0xffb778, 0.0, 8.2, 2);
      light.position.set(lampX + OX, Y0 + 2.65, lampZ + OZ);
      locationGroups.hero_house.add(light);
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.20, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xebe6db, roughness: 0.5 })
      );
      plate.position.set(swX + OX, Y0 + 1.28, swZ + OZ);
      locationGroups.hero_house.add(plate);
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.06, 0.05),
        new THREE.MeshBasicMaterial({ color: 0x993322 })
      );
      led.position.set(swX + OX, Y0 + 1.28, swZ + 0.015 + OZ);
      locationGroups.hero_house.add(led);
      const entry = { id, roomName, x: swX + OX, y: Y0, z: swZ + OZ, light, led, on: false };
      refs.bedroomLights.push(entry);
      return entry;
    };

    // Quarto 1 (-40.55..-35.90, z: 6.0..11.5)
    addBed(-39.40, 9.40, 2.00, 1.35, sheetCols[0], "Cama Quarto 1");
    hBox(0.50, 0.52, 0.50, woodReal, -40.10, Y0 + 0.26, 8.35 + OZ, true);
    hBox(0.60, 2.05, 1.80, darkTrim, -36.35, Y0 + 1.02, 7.60 + OZ, true, "Roupeiro Q1");
    hBox(1.40, 0.74, 0.70, woodReal, -36.85, Y0 + 0.37, 10.85 + OZ, true, "Secretária Q1");
    addBedroomLightSwitch("q1", "Quarto 1", -37.35, 6.14, -38.20, 8.80);

    // Quarto 2 (-35.90..-31.25, z: 6.0..11.5)
    addBed(-33.55, 10.25, 1.35, 2.00, sheetCols[1], "Cama Quarto 2");
    hBox(0.50, 0.52, 0.50, woodReal, -32.45, Y0 + 0.26, 10.95 + OZ, true);
    hBox(0.60, 2.05, 1.80, darkTrim, -35.45, Y0 + 1.02, 8.20 + OZ, true, "Roupeiro Q2");
    hBox(0.88, 0.68, 0.88, greenFabric, -32.25, Y0 + 0.34, 7.25 + OZ, true, "Poltrona Q2");
    addBedroomLightSwitch("q2", "Quarto 2", -32.75, 6.14, -33.60, 8.80);

    // Quarto 3 (-31.25..-26.60, z: 6.0..11.5)
    addBed(-27.75, 9.60, 2.00, 1.35, sheetCols[2], "Cama Quarto 3");
    hBox(0.50, 0.52, 0.50, woodReal, -27.05, Y0 + 0.26, 8.55 + OZ, true);
    hBox(0.70, 0.74, 1.50, woodReal, -30.65, Y0 + 0.37, 9.40 + OZ, true, "Secretária Q3");
    hBox(0.60, 2.05, 1.50, darkTrim, -30.80, Y0 + 1.02, 7.10 + OZ, true, "Roupeiro Q3");
    addBedroomLightSwitch("q3", "Quarto 3", -28.05, 6.14, -28.90, 8.80);

    // Quarto 4 · Nero (-26.60..-21.95, z: 6.0..11.5 — spawn escuro + janela decorativa Este!)
    addBed(-24.20, 10.25, 1.40, 2.00, sheetCols[3], "Cama Nero");
    hBox(0.55, 0.52, 0.55, woodReal, -25.30, Y0 + 0.26, 10.85 + OZ, true);
    hBox(0.75, 0.74, 1.60, woodReal, -26.00, Y0 + 0.37, 9.10 + OZ, true, "Secretária Nero");
    hBox(0.60, 2.05, 1.60, darkTrim, -26.05, Y0 + 1.02, 7.00 + OZ, true, "Roupeiro Nero");
    const q4Switch = addBedroomLightSwitch("q4", "Quarto 4 (Nero)", -23.40, 6.14, -24.25, 8.75);
    refs.bedroomLampLight = q4Switch.light;

    refs.defaultAddTarget = null;
    refs.activeColliderLocId = "exterior";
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

    // Helper: mesa de bar/café com 4 cadeiras inteligentes (omite cadeiras encostadas a paredes/obstáculos!)
    const addBarTableWithChairs = ({
      parentGroup, toW = (lx, lz) => ({ x: lx, z: lz }),
      lx, lz, floorY, w = 1.6, d = 0.9, rotDeg = 0,
      topMat, legMat, chairMat, seatMat = null,
      bounds = null, avoidFn = null, label = null
    }) => {
      const yaw = (rotDeg * Math.PI) / 180;
      const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
      const localToGroup = (ox, oz) => ({
        x: lx + ox * cosY - oz * sinY,
        z: lz + ox * sinY + oz * cosY
      });
      const tg = new THREE.Group();
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.075, d), topMat);
      top.position.y = 0.78;
      tg.add(top);
      if (w >= 1.45 || d >= 1.45) {
        const px = w * 0.5 - 0.14, pz = d * 0.5 - 0.14;
        [[-px, -pz], [px, -pz], [-px, pz], [px, pz]].forEach(([bx, bz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), legMat);
          leg.position.set(bx, 0.38, bz);
          tg.add(leg);
        });
      } else {
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 0.76, 8), legMat);
        ped.position.y = 0.38;
        tg.add(ped);
      }
      tg.position.set(lx, floorY, lz);
      tg.rotation.y = yaw;
      parentGroup.add(tg);
      if (label) registerEditable(tg, label, "mobilia");

      // Colisor exato (orientado se rodado)
      const hw = w * 0.5, hd = d * 0.5;
      const p0 = toW(localToGroup(-hw, -hd).x, localToGroup(-hw, -hd).z);
      const p1 = toW(localToGroup( hw, -hd).x, localToGroup( hw, -hd).z);
      const p2 = toW(localToGroup( hw,  hd).x, localToGroup( hw,  hd).z);
      const p3 = toW(localToGroup(-hw,  hd).x, localToGroup(-hw,  hd).z);
      const minX = Math.min(p0.x, p1.x, p2.x, p3.x), maxX = Math.max(p0.x, p1.x, p2.x, p3.x);
      const minZ = Math.min(p0.z, p1.z, p2.z, p3.z), maxZ = Math.max(p0.z, p1.z, p2.z, p3.z);
      addCollider(minX, maxX, minZ, maxZ, floorY, floorY + 1.0, [[p0.x, p0.z], [p1.x, p1.z], [p2.x, p2.z], [p3.x, p3.z]]);

      // 4 cadeiras à volta da mesa (2 em cada lado comprido)
      const longSide = Math.max(w, d);
      const shortSide = Math.min(w, d);
      const isAlongX = w >= d;
      const sideOff = shortSide * 0.5 + 0.42;
      const spreadOff = longSide >= 1.45 ? 0.38 : 0.0;
      const slots = longSide >= 1.45
        ? (isAlongX
            ? [[-spreadOff, -sideOff, 0], [spreadOff, -sideOff, 0], [-spreadOff, sideOff, Math.PI], [spreadOff, sideOff, Math.PI]]
            : [[-sideOff, -spreadOff, Math.PI * 0.5], [-sideOff, spreadOff, Math.PI * 0.5], [sideOff, -spreadOff, -Math.PI * 0.5], [sideOff, spreadOff, -Math.PI * 0.5]])
        : [[0, -sideOff, 0], [0, sideOff, Math.PI], [-sideOff, 0, Math.PI * 0.5], [sideOff, 0, -Math.PI * 0.5]];

      const cSeatMat = seatMat || chairMat;
      slots.forEach(([ox, oz, faceAng]) => {
        const gp = localToGroup(ox, oz);
        if (bounds && (gp.x < bounds.minX + 0.48 || gp.x > bounds.maxX - 0.48 || gp.z < bounds.minZ + 0.48 || gp.z > bounds.maxZ - 0.48)) return;
        if (avoidFn && avoidFn(gp.x, gp.z)) return;
        const cg = new THREE.Group();
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), cSeatMat);
        seat.position.y = 0.46;
        cg.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.05), chairMat);
        back.position.set(0, 0.70, -0.19);
        cg.add(back);
        [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([cx, cz]) => {
          const cl = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.45, 0.045), legMat);
          cl.position.set(cx, 0.225, cz);
          cg.add(cl);
        });
        cg.position.set(gp.x, floorY, gp.z);
        cg.rotation.y = yaw + faceAng;
        parentGroup.add(cg);
      });
    };

    // 1. BAR «MUSIC BOX»
    const ext1 = makePBR(PBR_BASE + "Bricks029_Color.jpg", PBR_BASE + "Bricks029_Normal.jpg", 3, 2, { color: 0xb05336 });
    const woodW = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 2, { color: 0x4d2e1e });
    const floorW = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 4, { color: 0x6b4c35 });
    const roofTile = makePBR(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 4, 3);
    const doorDarkMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_wood_furniture", { color: 0x45281c }) : new THREE.MeshStandardMaterial({ color: 0x2b1710, roughness: 0.58 });
    const mbChairMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_wood_furniture", { color: 0x442d20 }) : new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.65 });
    const mbMetalMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0x31363f }) : new THREE.MeshStandardMaterial({ color: 0x1e2126, metalness: 0.6, roughness: 0.42 });

    refs.defaultAddTarget = locationGroups.musicbox;
    refs.activeColliderLocId = "musicbox";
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
    const mbStageMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_wood_furniture", { color: 0x3d2620, repX: 2, repY: 2 }) : new THREE.MeshStandardMaterial({ color: 0x261714, roughness: 0.55 });
    const mbStageTrim = new THREE.MeshStandardMaterial({ color: 0x111218, emissive: 0xff8c42, emissiveIntensity: 0.55 });
    makeBox(3.4, 0.34, 5.8, mbStageMat, -12.6, 0.37, -12.2, false, "Palco Music Box");
    makeBox(3.5, 0.06, 5.9, mbStageTrim, -12.6, 0.52, -12.2, false);
    makeBox(0.75, 0.92, 1.85, new THREE.MeshStandardMaterial({ color: 0x141016, emissive: 0xf59e0b, emissiveIntensity: 0.45 }), -13.6, 0.98, -12.2, true, "Mesa Som Music Box");
    // 9 Novas Mesas c/ cadeiras no Music Box (coordenadas exatas da planta: origem -19.0, -12.85)
    [
      [-4.5, 6.75, 270], [-7.0, 6.75, 270], [-7.75, -0.75, 180],
      [4.75, 6.75, 270], [7.0, 6.5, 270],   [-7.75, 4.0, 180],
      [-7.75, 1.75, 180], [-5.0, 0.5, 180], [-5.25, 2.75, 180]
    ].forEach(([lx, lz, rotDeg], idx) => {
      addBarTableWithChairs({
        parentGroup: locationGroups.musicbox,
        lx: -19.0 + lx, lz: -12.85 + lz, floorY: 0.20,
        w: 1.6, d: 0.9, rotDeg,
        topMat: woodW, legMat: mbMetalMat, chairMat: mbChairMat,
        bounds: { minX: -27.55, maxX: -10.45, minZ: -20.15, maxZ: -5.35 },
        avoidFn: (wx, wz) => (wz < -16.1 && wx > -23.8 && wx < -14.2) || (wx > -14.6 && wz > -15.3 && wz < -9.1) || (Math.abs(wx - (-19.0)) < 2.2 && wz > -6.3),
        label: `Mesa Music Box ${idx + 1}`
      });
    });
    const mbL = new THREE.PointLight(0xffa652, 2.1, 16, 1.8); mbL.position.set(-19.0, 3.6, -12.8); locationGroups.musicbox.add(mbL);
    const mbStageL1 = new THREE.PointLight(0xff7733, 2.0, 12, 1.6); mbStageL1.position.set(-13.0, 3.3, -10.5); locationGroups.musicbox.add(mbStageL1);
    const mbStageL2 = new THREE.PointLight(0xec4899, 1.8, 12, 1.6); mbStageL2.position.set(-13.0, 3.3, -13.9); locationGroups.musicbox.add(mbStageL2);

    refs.defaultAddTarget = refs.exteriorShellGroup;
    refs.activeColliderLocId = "exterior";
    makeBox(18.2, 0.36, 15.8, roofTile, -19.0, 4.42, -12.85, false, "Telhado Music Box (R/C)", false);
    makeBox(6.6, 4.22, 0.40, ext1, -24.7, 2.13, -5.1, false, null, true);
    makeBox(6.6, 4.22, 0.40, ext1, -13.3, 2.13, -5.1, false, null, true);
    makeBox(4.8, 1.15, 0.40, ext1, -19.0, 3.66, -5.1, false, null, true);
    makeBox(4.7, 3.05, 0.12, doorDarkMat, -19.0, 1.55, -5.1, false);
    const mbSign = makeNeonSign("MUSIC BOX · PINK STREET", "#140c0a", "#ff8c42", 6.2, 1.2);
    mbSign.position.set(-19.0, 3.85, -4.75); refs.exteriorShellGroup.add(mbSign);
    const mbExt = new THREE.PointLight(0xff7733, 2.0, 18, 1.8); mbExt.position.set(-19.0, 3.7, -2.0); refs.exteriorShellGroup.add(mbExt);

    const tMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0x363b45 }) : new THREE.MeshStandardMaterial({ color: 0x22252c, metalness: 0.65, roughness: 0.35 });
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
    refs.activeColliderLocId = "elecuente";
    const elRcFloorMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_office_carpet", { color: 0x282236, repX: 7, repY: 7, ground: true }) : new THREE.MeshStandardMaterial({ color: 0x16141f, roughness: 0.4 });
    addRotBox(elIntGroup, elToWorld, 27.8, 0.18, 27.8, elRcFloorMat, -9.97, 0.11, 0, false);
    addRotBox(elIntGroup, elToWorld, 28.0, 0.28, 28.0, darkClub, -9.97, 9.35, 0, false, null, true);
    addRotBox(elIntGroup, elToWorld, 28.0, 9.2, 0.40, darkClub, -9.97, 4.62, -13.9, false, null, true);
    addRotBox(elIntGroup, elToWorld, 28.0, 9.2, 0.40, darkClub, -9.97, 4.62,  13.9, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.40, 9.2, 28.0, darkClub,   3.95, 4.62,   0.0, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.42, 9.2, 11.2, ext2, -23.74, 4.62, -8.4, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.42, 9.2, 11.2, ext2, -23.74, 4.62,  8.4, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.42, 5.6,  5.6, ext2, -23.74, 6.42,  0.0, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.14, 3.6,  5.5, doorDarkMat, -23.74, 1.82, 0.0, false);

    // Balcão R/C CONTÍNUO EM «L» (braço E-O 12.8m + retorno Norte 2.98m unidos sem folgas!)
    const elRcBarMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_wood_furniture", { color: 0x382452, repX: 3, repY: 1 }) : new THREE.MeshStandardMaterial({ color: 0x1e142e, roughness: 0.38 });
    const elRcNeonMat = new THREE.MeshStandardMaterial({ color: 0x100c18, emissive: 0xc850ff, emissiveIntensity: 0.58 });
    addRotBox(elIntGroup, elToWorld, 12.80, 1.12, 0.95, elRcBarMat, -11.95, 0.72, -10.00, true, "Balcão R/C Elocuente (L)");
    addRotBox(elIntGroup, elToWorld, 12.90, 0.06, 1.04, elRcNeonMat, -11.95, 1.30, -10.00, false);
    addRotBox(elIntGroup, elToWorld, 0.95, 1.12, 2.98, elRcBarMat, -6.00, 0.72, -11.01, true);
    addRotBox(elIntGroup, elToWorld, 1.04, 0.06, 3.04, elRcNeonMat, -6.00, 1.30, -11.01, false);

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
    const vipFloorMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_office_carpet", { color: 0x2e1f42, repX: 6, repY: 6, ground: true }) : new THREE.MeshStandardMaterial({ color: 0x1a1026, roughness: 0.38, metalness: 0.18 });
    const vipRailMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0x34244a, emissive: 0xec4899, emissiveIntensity: 0.32 }) : new THREE.MeshStandardMaterial({ color: 0x221633, emissive: 0xec4899, emissiveIntensity: 0.32, roughness: 0.45 });
    // Laje principal do 2.º Piso (superfície 4.65) + patamar de saída das escadas
    addRotBox(elIntGroup, elToWorld, 27.6, 0.24, 23.0, vipFloorMat, -9.90, 4.53, -2.4, false, "2.º Piso VIP Elocuente", true);
    addRotBox(elIntGroup, elToWorld,  7.9, 0.24,  4.8, vipFloorMat, -0.05, 4.53, 11.5, false, "Patamar VIP Elocuente", true);
    // Guarda de segurança junto ao vão das escadas (só colide acima de Y=4.5 para não bloquear R/C!)
    addRotBox(elIntGroup, elToWorld, 19.6, 1.05, 0.22, vipRailMat, -13.9, 5.18, 9.05, true, null, true);

    // 16 Degraus iluminados a néon rosa/violeta a subir do R/C (0.22) ao 2.º Piso (4.65)
    const stepMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0x322248, emissive: 0x9333ea, emissiveIntensity: 0.36 }) : new THREE.MeshStandardMaterial({ color: 0x1f142d, emissive: 0x9333ea, emissiveIntensity: 0.36, roughness: 0.4 });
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

    // Balcão VIP CONTÍNUO EM «L» (braço N-S 15.0m na lateral Oeste + retorno Oeste 4.47m unidos sem folgas!)
    const elVipBarMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_wood_furniture", { color: 0x3e1e5a, repX: 3, repY: 1 }) : new THREE.MeshStandardMaterial({ color: 0x241038, roughness: 0.34 });
    const elVipNeonMat = new THREE.MeshStandardMaterial({ color: 0x100c18, emissive: 0x38bdf8, emissiveIntensity: 0.75 });
    addRotBox(elIntGroup, elToWorld, 0.95, 1.12, 15.00, elVipBarMat, -18.75, 5.21, -1.75, true, "Balcão VIP 2.º Piso Elocuente (L)");
    addRotBox(elIntGroup, elToWorld, 1.04, 0.06, 15.10, elVipNeonMat, -18.75, 5.79, -1.75, false);
    addRotBox(elIntGroup, elToWorld, 4.47, 1.12, 0.95, elVipBarMat, -20.51, 5.21, -8.75, true);
    addRotBox(elIntGroup, elToWorld, 4.54, 0.06, 1.04, elVipNeonMat, -20.51, 5.79, -8.75, false);

    // 2 Colunas / Candeeiros Néon de Clube no 2.º Piso VIP ((0.0, 4.25) e (-0.25, -6.5))
    const neonColBaseMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_concrete_weathered", { color: 0x282136 }) : new THREE.MeshStandardMaterial({ color: 0x14101c, roughness: 0.45, metalness: 0.6 });
    const neonColGlowA = new THREE.MeshStandardMaterial({ color: 0x241030, emissive: 0xec4899, emissiveIntensity: 1.05 });
    const neonColGlowB = new THREE.MeshStandardMaterial({ color: 0x0c2434, emissive: 0x38bdf8, emissiveIntensity: 1.05 });
    [[0.0, 4.25, neonColGlowA], [-0.25, -6.50, neonColGlowB]].forEach(([cx, cz, gm]) => {
      addRotBox(elIntGroup, elToWorld, 0.56, 0.24, 0.56, neonColBaseMat, cx, 4.77, cz, true);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.25, 10), gm);
      tube.position.set(cx, 5.95, cz);
      elIntGroup.add(tube);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.12, 10), neonColBaseMat);
      cap.position.set(cx, 7.12, cz);
      elIntGroup.add(cap);
    });

    const elVipStageMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_wood_furniture", { color: 0x2c253d, repX: 2, repY: 4 }) : new THREE.MeshStandardMaterial({ color: 0x1a1626, roughness: 0.5 });
    addRotBox(elIntGroup, elToWorld, 5.2, 0.44, 13.0, elVipStageMat, 1.2, 4.88, -1.0, false, "Palco VIP Elocuente");
    addRotBox(elIntGroup, elToWorld, 1.0, 1.1, 3.4, new THREE.MeshStandardMaterial({ color: 0x0d0e14, emissive: 0xec4899, emissiveIntensity: 0.78 }), -0.2, 5.65, -1.0, true, "Mesa DJ VIP Elocuente");
    // Porta Metálica «VIGILÂNCIA · CÂMARAS» no fundo do 2.º Piso VIP (leva ao interior isolado cctv_room!)
    const cctvDoorFrameMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0x2c323b }) : new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.55, metalness: 0.65 });
    const cctvDoorSteelMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0x3b434f }) : new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.45, metalness: 0.72 });
    const cctvRedGlowMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    addRotBox(elIntGroup, elToWorld, 1.88, 2.70, 0.16, cctvDoorFrameMat, -13.5, 6.00, -13.66, false);
    addRotBox(elIntGroup, elToWorld, 1.60, 2.52, 0.10, cctvDoorSteelMat, -13.5, 5.91, -13.60, false, "Porta Vigilância Elocuente");
    addRotBox(elIntGroup, elToWorld, 0.12, 0.30, 0.08, cctvDoorFrameMat, -12.88, 5.82, -13.52, false);
    const cctvSign = makeNeonSign("VIGILÂNCIA · CÂMARAS", "#140808", "#ef4444", 2.55, 0.50);
    cctvSign.position.set(-13.5, 7.62, -13.56);
    elIntGroup.add(cctvSign);
    const cctvDoorLed = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.08), cctvRedGlowMat);
    cctvDoorLed.position.set(-13.5, 7.26, -13.56);
    elIntGroup.add(cctvDoorLed);
    const djWorld = elToWorld(1.2, -1.0);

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
    refs.activeColliderLocId = "exterior";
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
    const halo = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.8, 32), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2; halo.position.set(garTargetW.x, 0.19, garTargetW.z); refs.exteriorShellGroup.add(halo);

    const camMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0x282b34 }) : new THREE.MeshStandardMaterial({ color: 0x16171d, metalness: 0.75, roughness: 0.3 });
    addRotBox(garGroup, garToWorld, 0.65, 0.32, 0.45, camMat, 13.0, 1.55, -5.5, false, "Câmara de Cinema");
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.42, 1.45, 6), camMat);
    tr.position.set(13.0, 0.72, -5.5); garGroup.add(tr);

    // Zona Lounge Garagem Videoclip (canto NE: 2 sofás + 2 mesas de apoio sem cadeiras + 1 candeeiro)
    const garSofaMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_fabric_upholstery", { color: 0x383b44, repX: 2, repY: 1 }) : new THREE.MeshStandardMaterial({ color: 0x26282e, roughness: 0.85 });
    const garTableMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_wood_furniture", { color: 0x523c2c }) : new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.62 });
    const garLampGlow = new THREE.MeshStandardMaterial({ color: 0xfff0cc, emissive: 0xffb85c, emissiveIntensity: 0.95 });
    [25.0, 27.25].forEach((sx, idx) => {
      addRotBox(garGroup, garToWorld, 2.15, 0.44, 0.88, garSofaMat, sx, 0.38, -21.25, true, `Sofá Garagem ${idx + 1}`);
      addRotBox(garGroup, garToWorld, 2.15, 0.46, 0.20, garSofaMat, sx, 0.72, -21.58, false);
    });
    [25.25, 27.0].forEach((tx, idx) => {
      addRotBox(garGroup, garToWorld, 1.55, 0.08, 0.88, garTableMat, tx, 0.66, -19.0, true, `Mesa Garagem ${idx + 1}`);
      addRotBox(garGroup, garToWorld, 0.14, 0.46, 0.14, camMat, tx - 0.58, 0.39, -19.0, false);
      addRotBox(garGroup, garToWorld, 0.14, 0.46, 0.14, camMat, tx + 0.58, 0.39, -19.0, false);
    });
    const gPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.16, 1.75, 8), camMat);
    gPole.position.set(31.0, 1.03, -21.25); garGroup.add(gPole);
    const gGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), garLampGlow);
    gGlobe.position.set(31.0, 1.98, -21.25); garGroup.add(gGlobe);

    // 4. TASCA DO CAIS
    refs.activeColliderLocId = "tasca";
    const addTascaIntBox = (w, h, d, mat, x, y, z, collide = false, editName = null, camBlock = false) =>
      addRotBox(locationGroups.tasca, (lx, lz) => ({ x: lx, z: lz }), w, h, d, mat, x, y, z, collide, editName, camBlock);
    const addTascaExtBox = (w, h, d, mat, x, y, z) =>
      addRotBox(refs.exteriorShellGroup, (lx, lz) => ({ x: lx, z: lz }), w, h, d, mat, x, y, z, false, null, true);
    const tsExtMat = makePBR(TEX_BASE + "facade_1.png", TEX_BASE + "facade_1_normal.png", 2, 1, { color: 0x0f766e, roughness: 0.78 });
    const tsWallMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_lisbon_plaster", { color: 0xeae0cc, repX: 5, repY: 2 }) : new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.85 });
    const tsTileMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_azulejo_pombalino", { color: 0x4b89a8, repX: 8, repY: 1 }) : new THREE.MeshStandardMaterial({ color: 0x1e4e68, roughness: 0.55 });
    const tsFloorMat = window.PS2TextureLib ? window.PS2TextureLib.mat("tiles", { color: 0xb07c62, repX: 6, repY: 6, ground: true }) : new THREE.MeshStandardMaterial({ color: 0x7c4a32, roughness: 0.65 });
    const tsCeilMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_ceiling_tiles", { color: 0x3d2e24, repX: 5, repY: 5 }) : new THREE.MeshStandardMaterial({ color: 0x2a1d15, roughness: 0.9 });
    const tsWoodMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_wood_furniture", { color: 0x784828, repX: 2, repY: 1 }) : new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.55 });
    const tsMarbleMat = window.PS2TextureLib ? window.PS2TextureLib.mat("marble", { color: 0xf4f0e8, repX: 4, repY: 1 }) : new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.32 });
    const tsClothMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_fabric_upholstery", { color: 0xc4363c }) : new THREE.MeshStandardMaterial({ color: 0xb8292f, roughness: 0.85 });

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
    // 13 Mesas exatas da Tasca do Cais (6 reposicionadas + 7 novas) todas com cadeiras inteligentes!
    [
      [-5.77, -5.50, 1.3, 1.3, 0],   [-0.97, -5.50, 1.3, 1.3, 0],
      [-4.77,  2.75, 1.3, 1.3, 0],   [ 0.28,  2.75, 1.3, 1.3, 0],
      [ 3.33, -5.35, 1.3, 1.3, 0],   [ 3.33,  2.85, 1.3, 1.3, 0],
      [-3.00, -8.50, 1.6, 0.9, 180], [ 1.50, -8.25, 1.6, 0.9, 180],
      [-3.00,  6.50, 1.6, 0.9, 180], [ 2.00,  6.25, 1.6, 0.9, 180],
      [-0.25,  8.75, 1.6, 0.9, 180], [-6.75,  8.50, 1.6, 0.9, 180],
      [ 6.50,  8.25, 1.6, 0.9, 180]
    ].forEach(([lx, lz, w, d, rotDeg], idx) => {
      addBarTableWithChairs({
        parentGroup: locationGroups.tasca,
        lx: 203.82 + lx, lz: 110.20 + lz, floorY: 0.16,
        w, d, rotDeg,
        topMat: tsClothMat, legMat: tsWoodMat, chairMat: tsWoodMat,
        bounds: { minX: 195.25, maxX: 212.35, minZ: 100.65, maxZ: 119.75 },
        avoidFn: (wx, wz) => (wx > 208.15 && wz > 104.6 && wz < 115.8) || (wx < 196.1 && Math.abs(wz - 110.2) < 2.2),
        label: `Mesa Tasca ${idx + 1}`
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
    refs.activeColliderLocId = "pensao";
    const paGroup = new THREE.Group();
    paGroup.position.set(PA_CX, 0, PA_CZ);
    paGroup.rotation.y = PA_YAW;
    locationGroups.pensao.add(paGroup);

    const paExtGroup = new THREE.Group();
    paExtGroup.position.set(PA_CX, 0, PA_CZ);
    paExtGroup.rotation.y = PA_YAW;
    refs.exteriorShellGroup.add(paExtGroup);

    const paExtMat = makePBR(TEX_BASE + "facade_1.png", TEX_BASE + "facade_1_normal.png", 2, 1, { color: 0x9c2848, roughness: 0.78 });
    const paVelvetMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_lisbon_plaster", { color: 0x7a1e38, repX: 4, repY: 2 }) : new THREE.MeshStandardMaterial({ color: 0x5c1026, roughness: 0.88 });
    const paFloorMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_wood_furniture", { color: 0x5a3626, repX: 6, repY: 5, ground: true }) : new THREE.MeshStandardMaterial({ color: 0x3b2216, roughness: 0.48 });
    const paCarpetMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_fabric_upholstery", { color: 0x8f1d3d, repX: 2, repY: 5 }) : new THREE.MeshStandardMaterial({ color: 0x7c1430, roughness: 0.92 });
    const paCeilMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_ceiling_tiles", { color: 0x361e2a, repX: 5, repY: 4 }) : new THREE.MeshStandardMaterial({ color: 0x1e0e16, roughness: 0.9 });
    const paGoldMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0xd4a448 }) : new THREE.MeshStandardMaterial({ color: 0xd4a448, roughness: 0.35, metalness: 0.65 });
    const paDarkWoodMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_wood_furniture", { color: 0x45261c }) : new THREE.MeshStandardMaterial({ color: 0x2b1710, roughness: 0.55 });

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
    // 10 Mesas exatas da Pensão Amor (4 reposicionadas + 6 novas) todas com cadeiras veludo bordô!
    [
      [-6.40, -0.05, 1.25, 1.25, 0],   [ 6.90, -0.30, 1.25, 1.25, 0],
      [-4.90, -2.45, 1.25, 1.25, 0],   [ 3.65, -2.20, 1.25, 1.25, 0],
      [-3.75,  0.50, 1.60, 0.90, 180], [-6.75,  3.75, 1.60, 0.90, 180],
      [-4.00,  4.50, 1.60, 0.90, 180], [ 4.00,  1.50, 1.60, 0.90, 180],
      [ 7.00,  2.75, 1.60, 0.90, 180], [ 4.75,  4.75, 1.60, 0.90, 180]
    ].forEach(([lx, lz, w, d, rotDeg], idx) => {
      addBarTableWithChairs({
        parentGroup: paGroup, toW: paToWorld,
        lx, lz, floorY: 0.18,
        w, d, rotDeg,
        topMat: paDarkWoodMat, legMat: paGoldMat, chairMat: paDarkWoodMat, seatMat: paVelvetMat,
        bounds: { minX: -8.55, maxX: 8.55, minZ: -6.55, maxZ: 6.55 },
        avoidFn: (ax, az) => (az < -3.25 && Math.abs(ax) < 4.9) || (az > 5.7 && Math.abs(ax) < 2.2),
        label: `Mesa Pensão Amor ${idx + 1}`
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

    // Registar pontos exatos de compra nos balcões (inclui segmentos contínuos em «L» da Elocuente R/C e VIP!)
    const paBar = paToWorld(0, -3.1);
    const elBar = elToWorld(-11.95, -8.6);
    const elBarVip = elToWorld(-17.3, -1.75);
    refs.barCounters = [
      { id: "musicbox",      locId: "musicbox",  title: "Balcão · Music Box",             label: "Balcão Music Box",       x: -19.0,      y: 0.20, z: -15.8,      minY: -1,  maxY: 3.4, radius: 2.9 },
      { id: "pensao",        locId: "pensao",    title: "Balcão · Pensão Amor",           label: "Balcão Pensão Amor",     x: paBar.x,    y: 0.18, z: paBar.z,    minY: -1,  maxY: 3.4, radius: 2.9 },
      {
        id: "elecuente", locId: "elecuente", title: "Bar R/C · Discoteca Elocuente", label: "Bar R/C Elocuente",
        x: elBar.x, y: 0.22, z: elBar.z, minY: -1, maxY: 3.2, radius: 2.8,
        segments: [
          [elToWorld(-18.35, -8.9), elToWorld(-5.55, -8.9)],
          [elToWorld(-5.05, -9.5), elToWorld(-5.05, -12.5)]
        ]
      },
      {
        id: "elocuente_vip", locId: "elecuente", title: "Bar VIP · 2.º Piso Elocuente", label: "Bar VIP Elocuente",
        x: elBarVip.x, y: 4.65, z: elBarVip.z, minY: 3.5, maxY: 7.5, radius: 2.8,
        segments: [
          [elToWorld(-17.7, -9.0), elToWorld(-17.7, 5.75)],
          [elToWorld(-22.75, -7.75), elToWorld(-18.1, -7.75)]
        ]
      },
      { id: "tasca",         locId: "tasca",     title: "Balcão · Tasca do Cais",         label: "Balcão Tasca",           x: 208.1,      y: 0.16, z: 110.2,      minY: -1,  maxY: 3.4, radius: 3.1 }
    ];

    buildBeggarHouse(ctx);
    buildCctvRoom(ctx);

    Object.keys(locationGroups).forEach(locId => {
      locationGroups[locId].traverse(ch => {
        if (ch.isPointLight && ch !== refs.bedroomLampLight && !(refs.bedroomLights || []).some(bl => bl.light === ch)) locationLights[locId].push(ch);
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
    refs.activeColliderLocId = "exterior";
    buildDoorPortals(ctx);

    // Fusão automática de malhas estáticas por material + alívio de normalMap nos interiores (drástica redução de draw calls!)
    const doorPivots = (refs.heroDoors || []).map(d => d.pivot).filter(Boolean);
    const skipMerge = [refs.elevatorCabin, refs.ceilingFanBlades, refs.garageDoorMesh, ...doorPivots].filter(Boolean);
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
    refs.activeColliderLocId = "beggar_house";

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

    // Cartões estendidos por baixo do colchão (nova posição exata da planta: lx=4.04, lz=3.90 -> 159.45, 115.90)
    const matX = BHX + 4.04, matZ = BHZ + 3.90;
    const bedCard1 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.03, 1.55), cardboardMat);
    bedCard1.position.set(matX - 0.10, floorY + 0.015, matZ - 0.05); bedCard1.rotation.y = 0.08; bhGroup.add(bedCard1);
    const bedCard2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, 1.25), cardboardMat);
    bedCard2.position.set(matX - 1.05, floorY + 0.02, matZ - 0.50); bedCard2.rotation.y = -0.22; bhGroup.add(bedCard2);
    // Colchão gasto e manchado
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.22, 1.08), mattressMat);
    mattress.position.set(matX, floorY + 0.14, matZ); mattress.rotation.y = -0.05; bhGroup.add(mattress);
    const mStainTex = makeCanvasTex(256, 128, (mg, w, h) => {
      mg.clearRect(0, 0, w, h);
      [[64, 52, 42], [170, 74, 34], [120, 42, 26]].forEach(([x, y, r]) => {
        const rg = mg.createRadialGradient(x, y, 4, x, y, r);
        rg.addColorStop(0, "rgba(72,54,32,0.52)"); rg.addColorStop(1, "rgba(72,54,32,0)");
        mg.fillStyle = rg; mg.beginPath(); mg.arc(x, y, r, 0, Math.PI * 2); mg.fill();
      });
    });
    const mStain = new THREE.Mesh(new THREE.PlaneGeometry(1.90, 1.02), new THREE.MeshBasicMaterial({ map: mStainTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    mStain.rotation.x = -Math.PI * 0.5; mStain.rotation.z = -0.05;
    mStain.position.set(matX, floorY + 0.258, matZ); bhGroup.add(mStain);
    // Cobertor amarrotado dobrado torto sobre o colchão
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.10, 1.06), blanketMat);
    blanket.position.set(matX - 0.25, floorY + 0.28, matZ + 0.03); blanket.rotation.set(0.04, 0.12, -0.05); bhGroup.add(blanket);
    // Almofada gasta
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.62), mattressMat);
    pillow.position.set(matX + 0.66, floorY + 0.30, matZ - 0.03); pillow.rotation.set(0.05, 0.24, 0.08); bhGroup.add(pillow);
    addCollider(matX - 1.02, matX + 1.02, matZ - 0.58, matZ + 0.58, BHY, BHY + 0.55);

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

    // Mesa caída no lado Este (rodada 270° conforme a planta, afastada o suficiente para não atravessar a TV!)
    const tippedTable = new THREE.Group();
    tippedTable.position.set(BHX + 2.55, BHY + 0.52, BHZ + 1.25);
    tippedTable.rotation.set(0.22, -Math.PI * 0.5, 0.78);
    tippedTable.add(tTop.clone());
    bhGroup.add(tippedTable);

    // NOVOS ELEMENTOS DA PLANTA DO MENDIGO: Sofá velho, TV CRT c/ chiadeira, Candeeiro de pé & 6 Caixas/Props
    const bhSofaMat = window.PS2TextureLib ? window.PS2TextureLib.mat("ps2_fabric_upholstery", { color: 0x62584d, repX: 2, repY: 2 }) : new THREE.MeshStandardMaterial({ color: 0x4b433b, roughness: 0.94 });
    const bhSofaX = BHX + 5.05, bhSofaZ = BHZ - 0.25;
    makeBox(0.88, 0.44, 2.20, bhSofaMat, bhSofaX, floorY + 0.22, bhSofaZ, true, "Sofá Mendigo");
    makeBox(0.22, 0.52, 2.20, bhSofaMat, bhSofaX + 0.34, floorY + 0.62, bhSofaZ, false);
    makeBox(0.88, 0.34, 0.18, bhSofaMat, bhSofaX, floorY + 0.48, bhSofaZ - 1.02, false);
    makeBox(0.88, 0.34, 0.18, bhSofaMat, bhSofaX, floorY + 0.48, bhSofaZ + 1.02, false);

    // TV CRT velha sobre caixote virada para o sofá (+X) com ecrã estático / chiadeira suave
    const tvStaticTex = makeCanvasTex(128, 96, (tg, w, h) => {
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const v = 55 + Math.floor(Math.random() * 145);
          tg.fillStyle = `rgb(${Math.round(v * 0.85)},${Math.round(v * 0.95)},${Math.min(255, Math.round(v * 1.12))})`;
          tg.fillRect(x, y, 2, 2);
        }
      }
      tg.fillStyle = "rgba(0,0,0,0.18)";
      for (let y = 0; y < h; y += 4) tg.fillRect(0, y, w, 1);
    });
    const tvX = BHX + 3.25, tvZ = BHZ - 0.25;
    makeBox(0.46, 0.48, 1.56, wornWoodMat, tvX, floorY + 0.24, tvZ, true);
    const tvBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.55 });
    const tvScreenMat = new THREE.MeshBasicMaterial({ map: tvStaticTex });
    const tvBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.54, 0.72),
      [tvScreenMat, tvBodyMat, tvBodyMat, tvBodyMat, tvBodyMat, tvBodyMat]
    );
    tvBox.position.set(tvX, floorY + 0.75, tvZ);
    bhGroup.add(tvBox);

    // Candeeiro de pé gasto com luz quente fraca (lx=5.25, lz=2.5)
    const bLampX = BHX + 5.15, bLampZ = BHZ + 2.50;
    const bPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.14, 1.65, 8), wornWoodMat);
    bPole.position.set(bLampX, floorY + 0.82, bLampZ); bhGroup.add(bPole);
    const bShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.28, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: 0xc2b296, emissive: 0xffb35c, emissiveIntensity: 0.55, roughness: 0.92 })
    );
    bShade.position.set(bLampX, floorY + 1.68, bLampZ); bhGroup.add(bShade);
    const bLampLight = new THREE.PointLight(0xffb86c, 0.75, 5.5, 2);
    bLampLight.position.set(bLampX - 0.2, floorY + 1.62, bLampZ); bhGroup.add(bLampLight);

    // 6 Caixas / Props espalhadas pela planta
    [
      [-4.25, 2.5, 0], [-3.25, 3.5, 90], [-3.0, 2.5, 180],
      [0.25, 1.0, 270], [1.0, 1.75, 0], [1.5, -3.0, 90]
    ].forEach(([cx, cz, rDeg], i) => {
      const h = i % 2 === 0 ? 0.52 : 0.42;
      const boxM = new THREE.Mesh(new THREE.BoxGeometry(0.82, h, 0.82), i % 3 === 0 ? wornWoodMat : cardboardMat);
      boxM.position.set(BHX + cx, floorY + h * 0.5, BHZ + cz);
      boxM.rotation.y = (rDeg * Math.PI) / 180 + (i % 2 === 0 ? 0.08 : -0.10);
      bhGroup.add(boxM);
      addCollider(BHX + cx - 0.42, BHX + cx + 0.42, BHZ + cz - 0.42, BHZ + cz + 0.42, BHY, BHY + h);
    });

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

  // ============================================================================
  // SALA DE VIGILÂNCIA (CCTV) — Escritório Discreto c/ 1 Secretária e
  // 6 Monitores Modernos Widescreen (2×3) colados uns aos outros.
  // Cada ecrã carrega automaticamente ../assets/videos/cctv/cam_01..06.mp4
  // com fallback digital CCTV + scanlines mínimas.
  // ============================================================================
  function buildCctvRoom(ctx) {
    const { THREE, refs, makeBox, addCollider, locationGroups } = ctx;
    if (!locationGroups.cctv_room) return;
    const grp = locationGroups.cctv_room;
    refs.defaultAddTarget = grp;
    refs.activeColliderLocId = "cctv_room";

    const CX = 222.0, CY = 80.0, CZ = -14.0;
    const floorY = CY + 0.16;

    // Sala de operações média da equipa (10.0 × 8.0 × 3.2 m) — texturas PS2 clássicas + 6 monitores atuais intactos!
    const L = window.PS2TextureLib;
    const wallMat = L ? L.mat("ps2_lisbon_plaster", { color: 0x3e4552, repX: 4, repY: 2 }) : new THREE.MeshStandardMaterial({ color: 0x262a31, roughness: 0.90 });
    const baseboardMat = L ? L.mat("ps2_metal_painted", { color: 0x22262e, repX: 6, repY: 1 }) : new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.72 });
    const floorMat = L ? L.mat("ps2_office_carpet", { color: 0x2c323e, repX: 5, repY: 4, ground: true }) : new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.76 });
    const rugMat = L ? L.mat("ps2_fabric_upholstery", { color: 0x1e2430, repX: 2, repY: 2 }) : new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.96 });
    const ceilMat = L ? L.mat("ps2_ceiling_tiles", { color: 0x3c4350, repX: 5, repY: 4 }) : new THREE.MeshStandardMaterial({ color: 0x2d323a, roughness: 0.94 });
    const panelLightMat = new THREE.MeshBasicMaterial({ color: 0xc8dcfa });
    const deskMat = L ? L.mat("ps2_wood_furniture", { color: 0x4c3a2e, repX: 2, repY: 1 }) : new THREE.MeshStandardMaterial({ color: 0x2a231e, roughness: 0.56 });
    const breakWoodMat = L ? L.mat("ps2_wood_furniture", { color: 0x5e4936, repX: 2, repY: 1 }) : new THREE.MeshStandardMaterial({ color: 0x3b2f24, roughness: 0.62 });
    const metalMat = L ? L.mat("ps2_metal_painted", { color: 0x2a2f38 }) : new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.42, metalness: 0.65 });
    const serverMat = L ? L.mat("ps2_metal_painted", { color: 0x222730 }) : new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.45, metalness: 0.72 });
    const cabinetMat = L ? L.mat("ps2_metal_painted", { color: 0x474e5a }) : new THREE.MeshStandardMaterial({ color: 0x323740, roughness: 0.58, metalness: 0.42 });
    const bezelMat = L ? L.mat("ps2_metal_painted", { color: 0x1b1f26 }) : new THREE.MeshStandardMaterial({ color: 0x0e1013, roughness: 0.48, metalness: 0.35 });
    const steelMat = L ? L.mat("ps2_metal_painted", { color: 0x57606e }) : new THREE.MeshStandardMaterial({ color: 0x3f454f, roughness: 0.42, metalness: 0.70 });
    const fabricMat = L ? L.mat("ps2_fabric_upholstery", { color: 0x282e3a, repX: 2, repY: 2 }) : new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 0.88 });
    const mugDarkMat = L ? L.mat("ps2_ceramic_gloss", { color: 0x333944 }) : new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.38 });
    const mugWhiteMat = L ? L.mat("ps2_ceramic_gloss", { color: 0xe2e6eb }) : new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.36 });
    const mugWarmMat = L ? L.mat("ps2_ceramic_gloss", { color: 0xa2543d }) : new THREE.MeshStandardMaterial({ color: 0x8b4531, roughness: 0.44 });
    const paperMat = L ? L.mat("ps2_lisbon_plaster", { color: 0xede9de }) : new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.90 });
    const folderMat = L ? L.mat("ps2_lisbon_plaster", { color: 0xcfad74 }) : new THREE.MeshStandardMaterial({ color: 0xc5a56d, roughness: 0.82 });
    const folderBlueMat = L ? L.mat("ps2_lisbon_plaster", { color: 0x456691 }) : new THREE.MeshStandardMaterial({ color: 0x365278, roughness: 0.78 });
    const folderGreenMat = L ? L.mat("ps2_lisbon_plaster", { color: 0x427058 }) : new THREE.MeshStandardMaterial({ color: 0x355c47, roughness: 0.78 });
    const bottleMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.25, transparent: true, opacity: 0.62 });
    const capBlueMat = L ? L.mat("ps2_ceramic_gloss", { color: 0x1d4ed8 }) : new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42 });
    const penMat = L ? L.mat("ps2_ceramic_gloss", { color: 0x1e3a8a }) : new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.40 });
    const plasticWhiteMat = L ? L.mat("ps2_ceramic_gloss", { color: 0xd8dce2 }) : new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.50 });
    const waterJugMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.22, transparent: true, opacity: 0.56 });
    const ledRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const ledGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const ledCyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const ledAmberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

    // Casca da sala (10.0 × 8.0 × 3.2 m)
    makeBox(10.0, 0.16, 8.0, floorMat, CX, CY + 0.08, CZ, false);
    makeBox(10.2, 0.22, 8.2, ceilMat, CX, CY + 3.28, CZ, false, null, true);
    makeBox(10.0, 3.2, 0.26, wallMat, CX, CY + 1.70, CZ - 4.0, true, null, true); // Norte (-18.0)
    makeBox(10.0, 3.2, 0.26, wallMat, CX, CY + 1.70, CZ + 4.0, true, null, true); // Sul (-10.0, Saída)
    makeBox(0.26, 3.2, 8.0, wallMat, CX - 5.0, CY + 1.70, CZ, true, null, true); // Oeste (217.0)
    makeBox(0.26, 3.2, 8.0, wallMat, CX + 5.0, CY + 1.70, CZ, true, null, true); // Este (227.0)

    // Rodapés discretos
    makeBox(9.8, 0.12, 0.04, baseboardMat, CX, floorY + 0.06, CZ - 3.85, false);
    makeBox(9.8, 0.12, 0.04, baseboardMat, CX, floorY + 0.06, CZ + 3.85, false);
    makeBox(0.04, 0.12, 7.8, baseboardMat, CX - 4.85, floorY + 0.06, CZ, false);
    makeBox(0.04, 0.12, 7.8, baseboardMat, CX + 4.85, floorY + 0.06, CZ, false);

    // Tapetes mate escuros para definir zona de operações e zona de café
    makeBox(3.8, 0.016, 2.5, rugMat, CX, floorY + 0.008, CZ - 2.0, false);
    makeBox(2.5, 0.016, 2.1, rugMat, CX - 2.35, floorY + 0.008, CZ + 2.55, false);

    // Iluminação de meia-luz noturna: 2 painéis LED no teto + 2 PointLights (teto frio + canto café quente)
    makeBox(1.80, 0.05, 0.46, panelLightMat, CX, CY + 3.14, CZ - 1.3, false);
    makeBox(1.50, 0.05, 0.42, panelLightMat, CX, CY + 3.14, CZ + 1.7, false);
    const coolMainLight = new THREE.PointLight(0xbfd8ff, 1.02, 13.5, 1.65);
    coolMainLight.position.set(CX, CY + 2.86, CZ - 1.0);
    grp.add(coolMainLight);
    const warmBreakLight = new THREE.PointLight(0xffdfb8, 0.55, 8.0, 1.75);
    warmBreakLight.position.set(CX - 2.5, CY + 2.65, CZ + 2.4);
    grp.add(warmBreakLight);

    // Porta metálica de saída na parede Sul
    makeBox(1.66, 2.52, 0.14, metalMat, CX, floorY + 1.26, CZ + 3.86, false);
    makeBox(1.42, 2.38, 0.09, steelMat, CX, floorY + 1.19, CZ + 3.83, false);
    makeBox(0.08, 0.24, 0.07, metalMat, CX + 0.54, floorY + 1.12, CZ + 3.76, false);

    // Helpers compactos para cadeiras e pequenos props de equipa (materiais partilhados!)
    const addSwivelChair = (x, z, yaw = 0, hasCollider = false) => {
      const ch = new THREE.Group();
      ch.position.set(x, floorY, z);
      ch.rotation.y = yaw;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.05, 5), metalMat);
      base.position.y = 0.05; ch.add(base);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.42, 8), metalMat);
      ped.position.y = 0.26; ch.add(ped);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.07, 0.48), fabricMat);
      seat.position.y = 0.47; ch.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.065), fabricMat);
      back.position.set(0, 0.78, 0.22); back.rotation.x = -0.09; ch.add(back);
      [-0.24, 0.24].forEach(ax => {
        const armStem = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.04), metalMat);
        armStem.position.set(ax, 0.58, 0.03); ch.add(armStem);
        const armPad = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.28), bezelMat);
        armPad.position.set(ax, 0.67, 0.02); ch.add(armPad);
      });
      grp.add(ch);
      if (hasCollider) addCollider(x - 0.26, x + 0.26, z - 0.26, z + 0.26, floorY + 1.0);
    };

    const addBreakChair = (x, z, yaw = 0) => {
      const ch = new THREE.Group();
      ch.position.set(x, floorY, z);
      ch.rotation.y = yaw;
      [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.45, 0.032), metalMat);
        leg.position.set(lx, 0.225, lz); ch.add(leg);
      });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.42), fabricMat);
      seat.position.y = 0.45; ch.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.34, 0.04), fabricMat);
      back.position.set(0, 0.69, 0.19); ch.add(back);
      grp.add(ch);
    };

    const addMug = (x, y, z, mat = mugDarkMat) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.095, 10), mat);
      cup.position.set(x, y + 0.0475, z); grp.add(cup);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.014), mat);
      rim.position.set(x + 0.046, y + 0.05, z); grp.add(rim);
    };

    const addTakeawayCup = (x, y, z) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.030, 0.115, 10), mugWhiteMat);
      cup.position.set(x, y + 0.0575, z); grp.add(cup);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.018, 10), bezelMat);
      lid.position.set(x, y + 0.122, z); grp.add(lid);
    };

    const addBottle = (x, y, z) => {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.19, 10), bottleMat);
      body.position.set(x, y + 0.095, z); grp.add(body);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.022, 8), capBlueMat);
      cap.position.set(x, y + 0.20, z); grp.add(cap);
    };

    const addNotepad = (x, y, z, rotY = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z); g.rotation.y = rotY;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.012, 0.26), paperMat);
      pad.position.y = 0.006; g.add(pad);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.015, 0.018), bezelMat);
      spine.position.set(0, 0.008, -0.125); g.add(spine);
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.15, 6), penMat);
      pen.rotation.set(0, 0.35, Math.PI * 0.5); pen.position.set(0.04, 0.017, 0.02); g.add(pen);
      grp.add(g);
    };

    const addFolder = (x, y, z, rotY = 0, mat = folderMat, open = false) => {
      const g = new THREE.Group();
      g.position.set(x, y, z); g.rotation.y = rotY;
      const cov = new THREE.Mesh(new THREE.BoxGeometry(open ? 0.42 : 0.23, 0.012, 0.31), mat);
      cov.position.y = 0.006; g.add(cov);
      const sh1 = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.005, 0.27), paperMat);
      sh1.position.set(open ? -0.10 : 0.004, 0.014, 0.004); g.add(sh1);
      if (open) {
        const sh2 = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.006, 0.27), paperMat);
        sh2.position.set(0.10, 0.015, -0.005); g.add(sh2);
      }
      grp.add(g);
    };

    const addLaptop = (x, y, z, rotY = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z); g.rotation.y = rotY;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.016, 0.24), steelMat);
      base.position.y = 0.008; g.add(base);
      const kb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.004, 0.12), bezelMat);
      kb.position.set(0, 0.018, -0.02); g.add(kb);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.012), steelMat);
      lid.position.set(0, 0.115, -0.135); lid.rotation.x = -0.24; g.add(lid);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.19), new THREE.MeshBasicMaterial({ color: 0x0e2a3a }));
      scr.position.set(0, 0.115, -0.127); scr.rotation.x = -0.24; g.add(scr);
      grp.add(g);
    };

    const addRadio = (x, y, z, rotY = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z); g.rotation.y = rotY;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.036, 0.14), bezelMat);
      body.position.y = 0.018; g.add(body);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.11, 6), metalMat);
      ant.rotation.x = Math.PI * 0.5; ant.position.set(-0.02, 0.024, -0.125); g.add(ant);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.012), ledGreenMat);
      led.position.set(0.02, 0.038, -0.04); g.add(led);
      grp.add(g);
    };

    const addHeadset = (x, y, z, rotY = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z); g.rotation.y = rotY;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.024), bezelMat);
      band.position.set(0, 0.028, -0.06); g.add(band);
      [-0.08, 0.08].forEach(ex => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.09), metalMat);
        arm.position.set(ex, 0.028, -0.015); g.add(arm);
        const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.032, 10), fabricMat);
        ear.rotation.z = Math.PI * 0.5; ear.position.set(ex, 0.042, 0.035); g.add(ear);
      });
      grp.add(g);
    };

    const makeStandbyScreenTex = (title, lines) => {
      const cv = document.createElement("canvas");
      cv.width = 256; cv.height = 144;
      const g = cv.getContext("2d");
      g.fillStyle = "#08131d"; g.fillRect(0, 0, 256, 144);
      g.strokeStyle = "rgba(56,189,248,0.28)"; g.lineWidth = 2; g.strokeRect(8, 8, 240, 128);
      g.fillStyle = "#38bdf8"; g.font = "bold 12px monospace"; g.fillText(title, 18, 28);
      g.fillStyle = "rgba(226,232,240,0.72)"; g.font = "11px monospace";
      lines.forEach((ln, idx) => g.fillText(ln, 18, 52 + idx * 20));
      const t = new THREE.CanvasTexture(cv);
      t.encoding = THREE.sRGBEncoding;
      return t;
    };

    // Secretária principal (foco nos 6 monitores atuais, deslocada -0.50m p/ Norte)
    const deskX = CX, deskZ = CZ - 2.45; // -16.45
    const deskTopY = floorY + 0.78;
    makeBox(2.85, 0.06, 0.96, deskMat, deskX, floorY + 0.75, deskZ, true, "Secretária de Vigilância");
    makeBox(0.06, 0.74, 0.88, metalMat, deskX - 1.34, floorY + 0.37, deskZ, false);
    makeBox(0.06, 0.74, 0.88, metalMat, deskX + 1.34, floorY + 0.37, deskZ, false);
    makeBox(2.60, 0.38, 0.04, metalMat, deskX, floorY + 0.52, deskZ - 0.42, false);

    // Secretária principal mantém-se limpa: teclado, rato + 1 bloco/caneta discreto e 1 chávena no canto direito
    makeBox(0.46, 0.025, 0.16, bezelMat, deskX - 0.06, floorY + 0.793, deskZ + 0.24, false);
    makeBox(0.065, 0.022, 0.10, bezelMat, deskX + 0.28, floorY + 0.791, deskZ + 0.24, false);
    addNotepad(deskX - 1.02, deskTopY, deskZ + 0.22, 0.18);
    addMug(deskX + 1.08, deskTopY, deskZ + 0.20, mugDarkMat);

    // Cadeira principal ligeiramente afastada para a direita (não bloqueia a vista nem o jogador!)
    addSwivelChair(deskX + 0.68, deskZ + 1.18, -0.38, false);

    // CANTO NW: Servidor quadrado a piscar + cubo UPS + calha de cabos
    const srvX = 218.25, srvZ = -16.75;
    makeBox(1.12, 1.88, 1.12, serverMat, srvX, floorY + 0.94, srvZ, true, "Servidor CCTV");
    makeBox(1.16, 0.05, 1.16, metalMat, srvX, floorY + 1.89, srvZ, false);
    const srvCv = document.createElement("canvas");
    srvCv.width = 256; srvCv.height = 384;
    const sg = srvCv.getContext("2d");
    sg.fillStyle = "#10141a"; sg.fillRect(0, 0, 256, 384);
    sg.strokeStyle = "#2b323d"; sg.lineWidth = 4; sg.strokeRect(8, 8, 240, 368);
    sg.fillStyle = "#38bdf8"; sg.font = "bold 16px monospace"; sg.fillText("SRV-01 // CCTV-REC", 24, 34);
    for (let bi = 0; bi < 6; bi++) {
      const by = 52 + bi * 52;
      sg.fillStyle = "#181d25"; sg.fillRect(20, by, 216, 42);
      sg.strokeStyle = "#303744"; sg.lineWidth = 2; sg.strokeRect(20, by, 216, 42);
      sg.fillStyle = "#0b0d12";
      for (let vx = 32; vx < 158; vx += 10) sg.fillRect(vx, by + 10, 5, 22);
      sg.fillStyle = "#64748b"; sg.font = "11px monospace";
      sg.fillText(`BAY 0${bi + 1}`, 168, by + 16);
    }
    const srvTex = new THREE.CanvasTexture(srvCv);
    srvTex.encoding = THREE.sRGBEncoding;
    const srvFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.06, 1.78),
      new THREE.MeshBasicMaterial({ map: srvTex })
    );
    srvFace.position.set(srvX, floorY + 0.94, srvZ + 0.566);
    grp.add(srvFace);

    // 18 LEDs animados no servidor quadrado (3 por cada uma das 6 blades)
    const serverLeds = [];
    const ledGeo = new THREE.BoxGeometry(0.032, 0.018, 0.014);
    const ledPal = [ledGreenMat, ledCyanMat, ledAmberMat, ledRedMat];
    for (let bi = 0; bi < 6; bi++) {
      const ly = floorY + 1.44 - bi * 0.242;
      for (let li = 0; li < 3; li++) {
        const lx = srvX + 0.16 + li * 0.085;
        const mIdx = (bi === 2 && li === 2) || (bi === 5 && li === 1) ? 3 : ((bi + li) % 3);
        const led = new THREE.Mesh(ledGeo, ledPal[mIdx]);
        led.position.set(lx, ly, srvZ + 0.573);
        led.userData.noMerge = true;
        grp.add(led);
        serverLeds.push({
          mesh: led,
          phase: bi * 1.13 + li * 2.07,
          speed: 2.2 + ((bi * 3 + li) % 5) * 1.05,
          duty: mIdx === 3 ? 0.28 : (mIdx === 2 ? 0.42 : 0.62)
        });
      }
    }
    // Cubo UPS ao lado do servidor + calha baixa de cabos até à secretária principal
    makeBox(0.42, 0.45, 0.42, metalMat, 219.15, floorY + 0.225, -17.05, true);
    const upsLed = new THREE.Mesh(ledGeo, ledGreenMat);
    upsLed.position.set(219.26, floorY + 0.36, -16.834);
    upsLed.userData.noMerge = true;
    grp.add(upsLed);
    makeBox(1.55, 0.04, 0.12, bezelMat, 219.90, floorY + 0.02, -16.78, false);

    // CANTO NE: Arquivo metálico + estante aberta com dossiers e caixas
    makeBox(0.58, 1.55, 0.88, cabinetMat, 226.38, floorY + 0.775, -16.90, true);
    [0.32, 0.72, 1.12].forEach(hy => {
      makeBox(0.03, 0.05, 0.22, steelMat, 226.08, floorY + hy, -16.90, false);
    });
    const shX = 225.45, shZ = -17.35;
    [[-0.54, -0.20], [0.54, -0.20], [-0.54, 0.20], [0.54, 0.20]].forEach(([dx, dz]) => {
      makeBox(0.04, 1.75, 0.04, metalMat, shX + dx, floorY + 0.875, shZ + dz, false);
    });
    [0.12, 0.62, 1.14, 1.66].forEach(sy => {
      makeBox(1.12, 0.03, 0.44, steelMat, shX, floorY + sy, shZ, false);
    });
    addCollider(shX - 0.58, shX + 0.58, shZ - 0.24, shZ + 0.24, floorY + 1.8);
    // Dossiers coloridos + 2 caixas de arquivo
    const binderMats = [folderBlueMat, folderGreenMat, folderMat, bezelMat];
    for (let i = 0; i < 6; i++) {
      makeBox(0.075, 0.30, 0.26, binderMats[i % binderMats.length], shX - 0.38 + i * 0.09, floorY + 0.785, shZ, false);
      makeBox(0.075, 0.30, 0.26, binderMats[(i + 2) % binderMats.length], shX - 0.30 + i * 0.10, floorY + 1.305, shZ, false);
    }
    makeBox(0.38, 0.28, 0.34, folderMat, shX - 0.24, floorY + 0.275, shZ, false);
    makeBox(0.38, 0.28, 0.34, paperMat, shX + 0.24, floorY + 0.275, shZ, false);

    // POSTO LATERAL #1 (Parede Oeste — apoio operacional)
    const wDeskX = 217.85, wDeskZ = -13.95;
    makeBox(0.84, 0.06, 2.05, deskMat, wDeskX, floorY + 0.75, wDeskZ, true, "Posto de Apoio Oeste");
    makeBox(0.76, 0.74, 0.06, metalMat, wDeskX, floorY + 0.37, wDeskZ - 0.96, false);
    makeBox(0.76, 0.74, 0.06, metalMat, wDeskX, floorY + 0.37, wDeskZ + 0.96, false);
    makeBox(0.26, 0.32, 0.26, metalMat, wDeskX + 0.10, floorY + 0.16, wDeskZ + 0.65, false); // caixote do lixo
    // Monitor standby + portátil + detalhes em cima da secretária Oeste
    makeBox(0.04, 0.34, 0.56, bezelMat, wDeskX - 0.24, deskTopY + 0.25, wDeskZ - 0.42, false);
    makeBox(0.14, 0.02, 0.20, metalMat, wDeskX - 0.24, deskTopY + 0.01, wDeskZ - 0.42, false);
    makeBox(0.03, 0.10, 0.05, metalMat, wDeskX - 0.26, deskTopY + 0.06, wDeskZ - 0.42, false);
    const wMonScr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.30),
      new THREE.MeshBasicMaterial({ map: makeStandbyScreenTex("TURNO NOITE // STANDBY", ["SYS: ONLINE", "CAM 01-06: OK", "LOG: 03:18 UTC"]) })
    );
    wMonScr.rotation.y = Math.PI * 0.5;
    wMonScr.position.set(wDeskX - 0.218, deskTopY + 0.25, wDeskZ - 0.42);
    grp.add(wMonScr);
    makeBox(0.15, 0.022, 0.42, bezelMat, wDeskX + 0.10, deskTopY + 0.011, wDeskZ - 0.40, false); // teclado
    makeBox(0.09, 0.020, 0.06, bezelMat, wDeskX + 0.12, deskTopY + 0.010, wDeskZ - 0.08, false); // rato
    addLaptop(wDeskX - 0.02, deskTopY, wDeskZ + 0.34, -Math.PI * 0.5 + 0.22);
    addFolder(wDeskX + 0.12, deskTopY, wDeskZ + 0.72, 0.35, folderMat, true);
    addNotepad(wDeskX + 0.18, deskTopY, wDeskZ - 0.80, -0.25);
    addMug(wDeskX + 0.22, deskTopY, wDeskZ + 0.08, mugWhiteMat);
    addBottle(wDeskX - 0.24, deskTopY, wDeskZ + 0.78);
    addHeadset(wDeskX + 0.20, deskTopY, wDeskZ - 0.16, 0.65);
    addSwivelChair(218.88, -13.65, Math.PI * 0.5 + 0.38, false);

    // POSTO LATERAL #2 (Parede Este — logística + quadro branco na parede)
    const eDeskX = 226.15, eDeskZ = -14.15;
    makeBox(0.84, 0.06, 2.05, deskMat, eDeskX, floorY + 0.75, eDeskZ, true, "Posto de Apoio Este");
    makeBox(0.76, 0.74, 0.06, metalMat, eDeskX, floorY + 0.37, eDeskZ - 0.96, false);
    makeBox(0.76, 0.74, 0.06, metalMat, eDeskX, floorY + 0.37, eDeskZ + 0.96, false);
    makeBox(0.26, 0.32, 0.26, metalMat, eDeskX - 0.10, floorY + 0.16, eDeskZ - 0.66, false);
    makeBox(0.04, 0.34, 0.56, bezelMat, eDeskX + 0.24, deskTopY + 0.25, eDeskZ + 0.42, false);
    makeBox(0.14, 0.02, 0.20, metalMat, eDeskX + 0.24, deskTopY + 0.01, eDeskZ + 0.42, false);
    makeBox(0.03, 0.10, 0.05, metalMat, eDeskX + 0.26, deskTopY + 0.06, eDeskZ + 0.42, false);
    const eMonScr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.30),
      new THREE.MeshBasicMaterial({ map: makeStandbyScreenTex("DIAGNÓSTICO REDE", ["PING: 4 ms", "SRV-01: GRAVAR", "ALERTAS: 0"]) })
    );
    eMonScr.rotation.y = -Math.PI * 0.5;
    eMonScr.position.set(eDeskX + 0.218, deskTopY + 0.25, eDeskZ + 0.42);
    grp.add(eMonScr);
    makeBox(0.15, 0.022, 0.42, bezelMat, eDeskX - 0.10, deskTopY + 0.011, eDeskZ + 0.40, false);
    makeBox(0.09, 0.020, 0.06, bezelMat, eDeskX - 0.12, deskTopY + 0.010, eDeskZ + 0.08, false);
    addLaptop(eDeskX + 0.04, deskTopY, eDeskZ - 0.36, Math.PI * 0.5 - 0.20);
    addRadio(eDeskX - 0.22, deskTopY, eDeskZ - 0.72, 0.42);
    addFolder(eDeskX + 0.10, deskTopY, eDeskZ - 0.78, -0.18, folderBlueMat, false);
    addFolder(eDeskX + 0.11, deskTopY + 0.018, eDeskZ - 0.77, 0.08, folderGreenMat, false);
    addFolder(eDeskX - 0.16, deskTopY, eDeskZ - 0.04, -0.35, folderMat, false);
    addMug(eDeskX - 0.20, deskTopY, eDeskZ + 0.74, mugWarmMat);
    addBottle(eDeskX + 0.22, deskTopY, eDeskZ - 0.86);
    addNotepad(eDeskX - 0.16, deskTopY, eDeskZ + 0.80, 0.22);
    addSwivelChair(225.12, -14.40, -Math.PI * 0.5 - 0.38, false);

    // Quadro branco na parede Este acima do posto #2
    const wbCv = document.createElement("canvas");
    wbCv.width = 512; wbCv.height = 256;
    const wg = wbCv.getContext("2d");
    wg.fillStyle = "#e6eaef"; wg.fillRect(0, 0, 512, 256);
    wg.strokeStyle = "#475569"; wg.lineWidth = 6; wg.strokeRect(4, 4, 504, 248);
    wg.fillStyle = "#0f172a"; wg.font = "bold 22px monospace"; wg.fillText("TURNO 22h-06h // EQUIPA B", 24, 38);
    wg.fillStyle = "#334155"; wg.font = "15px monospace";
    wg.fillText("• CAM 01-03: Pink St / Nero / MBox", 24, 72);
    wg.fillText("• CAM 04-06: VIP / Tasca / Garagem", 24, 96);
    wg.fillText("• Backup SRV-01 -> OK 03:00", 24, 120);
    // Esboço simples de rota Pink Street
    wg.strokeStyle = "#ef4444"; wg.lineWidth = 3;
    wg.beginPath(); wg.moveTo(40, 200); wg.lineTo(170, 185); wg.lineTo(295, 210); wg.lineTo(420, 175); wg.stroke();
    [[40, 200], [170, 185], [295, 210], [420, 175]].forEach(([px, py]) => {
      wg.fillStyle = "#ef4444"; wg.beginPath(); wg.arc(px, py, 6, 0, Math.PI * 2); wg.fill();
    });
    // 3 post-its coloridos
    [["#fde047", 365, 48], ["#93c5fd", 422, 54], ["#fca5a5", 392, 108]].forEach(([col, nx, ny]) => {
      wg.fillStyle = col; wg.fillRect(nx, ny, 48, 44);
      wg.fillStyle = "rgba(15,23,42,0.5)"; wg.fillRect(nx + 8, ny + 12, 30, 4); wg.fillRect(nx + 8, ny + 22, 22, 4);
    });
    const wbTex = new THREE.CanvasTexture(wbCv);
    wbTex.encoding = THREE.sRGBEncoding;
    makeBox(0.04, 0.99, 1.89, metalMat, 226.84, floorY + 1.72, -14.15, false);
    const wbPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.95), new THREE.MeshBasicMaterial({ map: wbTex }));
    wbPlane.rotation.y = -Math.PI * 0.5;
    wbPlane.position.set(226.815, floorY + 1.72, -14.15);
    grp.add(wbPlane);

    // QUADRANTE SW: Bancada de café + dispensador de água + mesa de pausa com 3 cadeiras e detalhes
    const cfX = 217.75, cfZ = -11.45;
    makeBox(0.64, 0.84, 1.55, cabinetMat, cfX, floorY + 0.42, cfZ, true, "Bancada de Café");
    makeBox(0.68, 0.04, 1.60, breakWoodMat, cfX, floorY + 0.86, cfZ, false);
    const cfTopY = floorY + 0.88;
    // Máquina de café expresso
    makeBox(0.32, 0.34, 0.28, bezelMat, cfX - 0.08, cfTopY + 0.17, cfZ - 0.36, false);
    makeBox(0.14, 0.03, 0.22, steelMat, cfX + 0.12, cfTopY + 0.015, cfZ - 0.36, false);
    const cfLed = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.018), ledGreenMat);
    cfLed.position.set(cfX + 0.085, cfTopY + 0.27, cfZ - 0.26); grp.add(cfLed);
    addTakeawayCup(cfX + 0.11, cfTopY + 0.03, cfZ - 0.36);
    // Pilha de copos brancos + lata de café + dispensador de guardanapos
    for (let ci = 0; ci < 3; ci++) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.030, 0.095, 10), mugWhiteMat);
      st.position.set(cfX + 0.08, cfTopY + 0.048 + ci * 0.035, cfZ + 0.16); grp.add(st);
    }
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.17, 10), steelMat);
    canister.position.set(cfX - 0.10, cfTopY + 0.085, cfZ + 0.42); grp.add(canister);
    makeBox(0.13, 0.14, 0.10, paperMat, cfX + 0.12, cfTopY + 0.07, cfZ + 0.46, false);

    // Dispensador de água com garrafão azul + caixote pequeno ao lado
    makeBox(0.36, 0.94, 0.36, plasticWhiteMat, 217.72, floorY + 0.47, -10.42, true);
    const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.42, 12), waterJugMat);
    jug.position.set(217.72, floorY + 1.15, -10.42); grp.add(jug);
    makeBox(0.28, 0.34, 0.28, metalMat, 218.22, floorY + 0.17, -10.42, false);

    // Mesa de pausa de café (mantém corredor central X=220.6..223.8 totalmente livre!)
    const btX = 219.65, btZ = -11.45, btTopY = floorY + 0.74;
    makeBox(1.38, 0.05, 0.78, breakWoodMat, btX, floorY + 0.715, btZ, true, "Mesa de Pausa · Café");
    [[-0.60, -0.30], [0.60, -0.30], [-0.60, 0.30], [0.60, 0.30]].forEach(([lx, lz]) => {
      makeBox(0.045, 0.70, 0.045, metalMat, btX + lx, floorY + 0.35, btZ + lz, false);
    });
    // 3 cadeiras à volta da mesa, ligeiramente rodadas (pausa acabada de deixar!)
    addBreakChair(219.60, -12.06, Math.PI + 0.18);
    addBreakChair(220.52, -11.40, Math.PI * 0.5 - 0.24);
    addBreakChair(219.45, -10.80, -0.22);
    // Detalhes em cima da mesa de café
    addMug(btX - 0.42, btTopY, btZ - 0.16, mugWarmMat);
    addMug(btX + 0.26, btTopY, btZ + 0.18, mugDarkMat);
    addTakeawayCup(btX + 0.42, btTopY, btZ - 0.14);
    addBottle(btX - 0.18, btTopY, btZ + 0.22);
    addBottle(btX + 0.48, btTopY, btZ + 0.06);
    addFolder(btX - 0.10, btTopY, btZ - 0.08, 0.26, folderMat, true);
    makeBox(0.24, 0.014, 0.18, paperMat, btX + 0.18, btTopY + 0.007, btZ - 0.18, false); // tabuleiro/guardanapos
    addNotepad(btX - 0.44, btTopY, btZ + 0.14, -0.35);
    addRadio(btX + 0.02, btTopY, btZ + 0.22, -0.62);

    // CANTO SE: 2 cacifos metálicos de turno + mesa compacta com impressora
    makeBox(0.50, 1.80, 1.05, cabinetMat, 226.42, floorY + 0.90, -11.35, true, "Cacifos da Equipa");
    [-0.26, 0.26].forEach(dz => {
      makeBox(0.03, 0.18, 0.04, steelMat, 226.16, floorY + 1.00, -11.35 + dz - 0.10, false);
      makeBox(0.02, 0.16, 0.30, bezelMat, 226.16, floorY + 1.56, -11.35 + dz, false);
    });
    makeBox(0.80, 0.04, 0.56, deskMat, 224.85, floorY + 0.70, -10.62, true);
    [[-0.34, -0.22], [0.34, -0.22], [-0.34, 0.22], [0.34, 0.22]].forEach(([lx, lz]) => {
      makeBox(0.04, 0.68, 0.04, metalMat, 224.85 + lx, floorY + 0.34, -10.62 + lz, false);
    });
    makeBox(0.46, 0.26, 0.38, plasticWhiteMat, 224.75, floorY + 0.85, -10.62, false); // impressora
    makeBox(0.24, 0.06, 0.30, paperMat, 225.12, floorY + 0.75, -10.62, false); // resma papel A4
    makeBox(0.26, 0.32, 0.26, metalMat, 224.22, floorY + 0.16, -10.55, false);

    // Suporte central fino que segura os 6 monitores colados em cima da secretária
    const monZ = deskZ - 0.12;
    makeBox(0.44, 0.025, 0.28, metalMat, deskX, floorY + 0.792, monZ - 0.06, false);
    makeBox(0.07, 0.86, 0.05, metalMat, deskX, floorY + 1.22, monZ - 0.10, false);
    makeBox(1.80, 0.04, 0.03, metalMat, deskX, floorY + 1.15, monZ - 0.06, false);
    makeBox(1.80, 0.04, 0.03, metalMat, deskX, floorY + 1.612, monZ - 0.06, false);

    // Textura partilhada de scanlines MÍNIMAS (feed CCTV digital moderno!)
    const scanCv = document.createElement("canvas");
    scanCv.width = 256; scanCv.height = 144;
    const og = scanCv.getContext("2d");
    og.clearRect(0, 0, 256, 144);
    og.fillStyle = "rgba(0,0,0,0.14)";
    for (let y = 0; y < 144; y += 3) og.fillRect(0, y, 256, 1);
    const scanOverlayTex = new THREE.CanvasTexture(scanCv);
    const scanOverlayMat = new THREE.MeshBasicMaterial({
      map: scanOverlayTex,
      transparent: true,
      opacity: 0.24,
      depthWrite: false
    });

    // Fallback digital CCTV (mostrado até o utilizador colocar cam_01..06.mp4 em assets/videos/cctv/)
    const camLabels = [
      "PINK STREET", "CASA DE NERO", "MUSIC BOX",
      "ELOCUENTE VIP", "TASCA DO CAIS", "GARAGEM NE"
    ];
    const makeFallbackCanvas = (camIdx, label) => {
      const cv = document.createElement("canvas");
      cv.width = 320; cv.height = 180;
      const g = cv.getContext("2d");
      g.fillStyle = "#0c1218"; g.fillRect(0, 0, 320, 180);
      g.strokeStyle = "rgba(148,163,184,0.10)"; g.lineWidth = 1;
      for (let x = 32; x < 320; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 180); g.stroke(); }
      for (let y = 30; y < 180; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(320, y); g.stroke(); }
      g.strokeStyle = "rgba(226,232,240,0.28)"; g.lineWidth = 2;
      g.strokeRect(10, 10, 300, 160);
      g.fillStyle = "#f1f5f9"; g.font = "bold 16px monospace"; g.textAlign = "left";
      g.fillText(`CAM 0${camIdx}`, 18, 32);
      g.fillStyle = "#94a3b8"; g.font = "bold 12px monospace";
      g.fillText(label, 18, 160);
      g.fillStyle = "rgba(226,232,240,0.52)"; g.font = "11px monospace"; g.textAlign = "center";
      g.fillText("AGUARDAR VÍDEO", 160, 86);
      g.fillStyle = "#facc15"; g.font = "bold 14px monospace";
      g.fillText(`cam_0${camIdx}.mp4`, 160, 108);
      return cv;
    };

    // Textura de silhueta do Cabeça de Porco para o relâmpago na revelação
    const pigCv = document.createElement("canvas");
    pigCv.width = 256; pigCv.height = 144;
    const pg = pigCv.getContext("2d");
    pg.fillStyle = "rgba(80,10,14,0.88)"; pg.fillRect(0, 0, 256, 144);
    pg.fillStyle = "#0b080a";
    pg.beginPath(); pg.arc(128, 128, 50, Math.PI, 0); pg.fill();
    pg.fillStyle = "#d99b96";
    pg.beginPath(); pg.ellipse(128, 68, 28, 24, 0, 0, Math.PI * 2); pg.fill();
    pg.beginPath(); pg.moveTo(102, 54); pg.lineTo(92, 32); pg.lineTo(116, 44); pg.closePath(); pg.fill();
    pg.beginPath(); pg.moveTo(154, 54); pg.lineTo(164, 32); pg.lineTo(140, 44); pg.closePath(); pg.fill();
    pg.fillStyle = "#140808";
    pg.beginPath(); pg.arc(118, 62, 4, 0, Math.PI * 2); pg.arc(138, 62, 4, 0, Math.PI * 2); pg.fill();
    pg.fillStyle = "#c07d78";
    pg.beginPath(); pg.ellipse(128, 74, 12, 8, 0, 0, Math.PI * 2); pg.fill();
    const pigOverlayTex = new THREE.CanvasTexture(pigCv);
    pigOverlayTex.encoding = THREE.sRGBEncoding;

    // 6 Monitores Modernos Widescreen 16:9 finos sem moldura, COLADOS uns aos outros (2 filas × 3 colunas)
    const monW = 0.80, monH = 0.45, seam = 0.012;
    const monEntries = [];
    const createModernMonitor = (camIdx, mx, my, mz) => {
      const unit = new THREE.Group();
      // Corpo fino em alumínio preto (moldura mínima de monitor atual!)
      const body = new THREE.Mesh(new THREE.BoxGeometry(monW + 0.010, monH + 0.010, 0.028), bezelMat);
      unit.add(body);

      const fbTex = new THREE.CanvasTexture(makeFallbackCanvas(camIdx, camLabels[camIdx - 1] || `CÂMARA ${camIdx}`));
      fbTex.encoding = THREE.sRGBEncoding;
      const screenMat = new THREE.MeshBasicMaterial({ map: fbTex });
      const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(monW, monH), screenMat);
      screenPlane.position.set(0, 0, 0.016);
      screenPlane.userData.noMerge = true;
      unit.add(screenPlane);

      // Scanlines digitais mínimas
      const ovPlane = new THREE.Mesh(new THREE.PlaneGeometry(monW, monH), scanOverlayMat);
      ovPlane.position.set(0, 0, 0.018);
      ovPlane.userData.noMerge = true;
      unit.add(ovPlane);

      // Ponto REC ● a piscar no canto superior direito
      const recDot = new THREE.Mesh(new THREE.CircleGeometry(0.012, 8), ledRedMat);
      recDot.position.set(monW * 0.5 - 0.036, monH * 0.5 - 0.032, 0.020);
      recDot.userData.noMerge = true;
      unit.add(recDot);

      let pigFlashPlane = null;
      if (camIdx === 2 || camIdx === 5) {
        pigFlashPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(monW, monH),
          new THREE.MeshBasicMaterial({ map: pigOverlayTex })
        );
        pigFlashPlane.position.set(0, 0, 0.022);
        pigFlashPlane.visible = false;
        pigFlashPlane.userData.noMerge = true;
        unit.add(pigFlashPlane);
      }

      unit.position.set(mx, my, mz);
      grp.add(unit);

      // Vídeo HTML5 lazy — só carrega ao entrar na Sala de Vigilância!
      const fileUrl = `../assets/videos/cctv/cam_0${camIdx}.mp4`;
      const video = document.createElement("video");
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = "none";
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      const entry = { camIdx, fileUrl, video, screenMat, vidTex: null, startedLoad: false, failed: false, recDot, pigFlashPlane };
      video.addEventListener("loadeddata", () => {
        if (entry.vidTex || entry.failed) return;
        const vt = new THREE.VideoTexture(video);
        vt.minFilter = THREE.LinearFilter;
        vt.magFilter = THREE.LinearFilter;
        vt.encoding = THREE.sRGBEncoding;
        entry.vidTex = vt;
        entry.screenMat.map = vt;
        entry.screenMat.needsUpdate = true;
        if (refs.activeLocation === "cctv_room") video.play().catch(() => {});
      });
      video.addEventListener("error", () => { entry.failed = true; });
      monEntries.push(entry);
    };

    const colsX = [-(monW + seam), 0.0, (monW + seam)];
    const rowBotY = floorY + 1.15;
    const rowTopY = rowBotY + monH + seam;
    colsX.forEach((dx, ci) => {
      createModernMonitor(ci + 1, deskX + dx, rowTopY, monZ); // Fila de cima: cam_01, 02, 03
      createModernMonitor(ci + 4, deskX + dx, rowBotY, monZ); // Fila de baixo: cam_04, 05, 06
    });

    refs.cctvVideoController = {
      setActive(isInRoom) {
        for (let i = 0; i < monEntries.length; i++) {
          const e = monEntries[i];
          if (isInRoom) {
            if (!e.startedLoad && !e.failed) {
              e.startedLoad = true;
              e.video.src = e.fileUrl;
              e.video.load();
            }
            if (!e.failed && e.video.src) e.video.play().catch(() => {});
          } else {
            if (e.startedLoad) e.video.pause();
          }
        }
      },
      update(elapsed) {
        const blink = Math.floor(elapsed * 2.0) % 2 === 0;
        for (let i = 0; i < monEntries.length; i++) {
          if (monEntries[i].recDot) monEntries[i].recDot.visible = blink;
        }
        for (let i = 0; i < serverLeds.length; i++) {
          const sl = serverLeds[i];
          const w = (Math.sin(elapsed * sl.speed + sl.phase) * 0.5 + 0.5);
          sl.mesh.visible = w > (1.0 - sl.duty);
        }
      },
      triggerPigFlash(on) {
        for (let i = 0; i < monEntries.length; i++) {
          if (monEntries[i].pigFlashPlane) monEntries[i].pigFlashPlane.visible = !!on;
        }
      }
    };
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
    const elCctvExt = elToWorld(-13.5, -12.55);
    const elCctvExit = elToWorld(-13.5, -11.4);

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
      },
      {
        id: "cctv_room",
        parentLoc: "elecuente",
        label: "Sala de Vigilância (Câmaras)",
        ext: { x: elCctvExt.x, y: 4.65, z: elCctvExt.z, doorYaw: SLANT_YAW + Math.PI },
        enterDest: { x: 222.0, y: 80.16, z: -11.20, yaw: Math.PI },
        int: { x: 222.0, y: 80.22, z: -10.65, doorYaw: 0 },
        exitDest: { x: elCctvExit.x, y: 4.65, z: elCctvExit.z, yaw: SLANT_YAW }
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
      if (v.group) v.group.visible = isExt ? (!v.streetStream || !!v._wasDriven) : (v === state.drivingVehicle);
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
        if (p.id === "beggar_house") {
          p.extCone.visible = isExt && (state.sideBeggarPhase === "unlocked_house" || state.sideBeggarPhase === "done");
        } else if (p.id === "cctv_room") {
          p.extCone.visible = (active === "elecuente") && (
            !!state.elecuenteCompleted ||
            (state.missionId === 2 && state.missionPhase === "inspect_cctv") ||
            state.missionId >= 3
          );
        } else {
          p.extCone.visible = ((p.parentLoc || "exterior") === active);
        }
      }
      if (p.intCone) p.intCone.visible = (p.id === active);
    });

    refs.cctvVideoController?.setActive?.(active === "cctv_room");
    if (active !== "cctv_room" && state.cctvViewMode) state.cctvViewMode = false;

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
    const targetLoc = entering ? portal.id : (portal.parentLoc || "exterior");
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
        const exitLabel = tr.targetLoc === "exterior" ? "Saíste para a rua" : "Regressaste ao 2.º Piso VIP";
        window.UIShell.showFeedback(tr.entering ? `A entrar em ${tr.portal.label}` : exitLabel, "info", false);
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
      const enteredLoc = tr.targetLoc;
      state.doorTransition = null;
      refs.doorCooldown = 1.65;
      if (enteredLoc === "cctv_room" && state.missionId === 2 && state.missionPhase === "inspect_cctv" && !state.cctvRevealSeen) {
        state.cctvRevealSeen = true;
        const m2 = window.MissionsData?.MISSIONS?.find(m => m.id === 2);
        if (m2?.cutsceneCctvReveal) {
          ctx.startCutscene?.(m2.cutsceneCctvReveal, { x: 222.0, y: 80.16, z: -15.80 });
        }
      }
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
