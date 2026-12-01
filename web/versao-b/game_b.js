/* ============================================================================
   ÁLBUM EXPERIMENTAL — VERSÃO B (BABYLON.JS · Saldanha Noite Húmida)
   - Corrigido: BABYLON.HemisphericLight + Câmara Raycast Anti-Clipping
   - Personagens REAIS descarregadas de estilo clássico urbano:
       • emmet_andar.glb (Emmet articulado c/ animação esquelética 01_andar!)
       • personagem_f_base.glb (Denise Robinson real clássico!)
   - Frota 100% Modelos 3D Blender Reais (.glb/.gltf):
       • monza_sle_84_low_poly.glb + car_blender.glb + car.gltf + car_hatchback.gltf
       • motorbike_blender.glb + bicycle_blender.glb + scooter_blender.glb
       • Táxi Preto & Verde de Lisboa com sinal luminoso amarelo (GlowLayer!)
   - Texturas Fotorrealistas CC0 PBR + Asfalto Húmido Especular + GlowLayer Bloom
   ============================================================================ */
(() => {
  "use strict";

  const TEX_BASE = "../assets/textures/";
  const PBR_BASE = "../assets/textures/pbr/";
  const BASE_CHAR_DIR = "../assets/characters/base/";
  const VEH_BASE = "../assets/vehicles/";

  const state = {
    started: false,
    protagonist: window.MissionsData.PROTAGONISTS[0],
    money: 50,
    health: 100,
    stamina: 100,
    gameMinutes: 23 * 60 + 10,
    missionId: 1,
    missionPhase: "wait_start",
    cutscene: null,
    drivingVehicle: null,
    vehicleMount: null,
    npcRadius: 50,
    lodDistance: 210,
    shadows: true,
    idleSeconds: 0,
    fightTimer: 0,
    punchStep: 0,
    punchCooldown: 0,
    elevatorFloor: 1,
    elevatorY: 4.2,
    elevatorTargetY: 4.2,
    elevatorMoving: false,
    garageOpenAmt: 0,
    garageWasOpen: false,
    bedroomLightOn: false,
    ambientBoost: 0,
    elecuenteCrowdTarget: 8,
    trafficLoopTime: 0
  };

  const keys = {};
  let camYaw = 2.65;
  let camPitch = 0.14;
  let camDist = 3.2;
  let smoothCamDist = 3.2;
  let smoothCarCamDist = 7.6;
  let carCamYawOff = 0.0;
  let carCamPitch = 0.20;
  let carCamDist = 7.6;
  let camIdleTimer = 0;
  let carCamIdleTimer = 0;
  const CAM_MAGNET_DELAY = 3.0;
  const CAR_CAM_MAGNET_DELAY = 0.18;
  let mouseDragging = false;
  let lastMouseX = 0, lastMouseY = 0;

  let engine, scene, camera, glowLayer;
  let hemiLight, moonLight, carHeadlight, waterMesh;
  const lightPool = []; // 4 PointLights reutilizáveis (zero recompilação de shaders, 60 FPS!)
  const lightFixtures = []; // { x, y, z, color, intensity, range, tag }
  const matCache = {};
  const colliders = [];
  const camBlockMeshes = new Set();
  const editableObjects = [];
  let selectedEditable = null;
  let nextEditId = 1;

  const containers = {
    emmet: null,
    denise: null,
    monza: null,
    carBlender: null,
    carSedan: null,
    carHatch: null,
    motorbike: null,
    bicycle: null,
    scooter: null
  };

  const player = {
    root: null,
    modelRoot: null,
    walkGroup: null,
    armatureNode: null,
    loco: window.PlayerLocomotion.createController(0.4),
    pos: new BABYLON.Vector3(-25.4, 4.2, 7.6),
    velY: 0,
    yaw: 0.4,
    grounded: true,
    jumpLeg: 1,
    isEmmet: true
  };

  const vehicles = [];
  const npcs = [];
  const missionNpcs = {};
  const clubDancers = [];
  const clubSpotlights = [];
  const osmMeshes = [];
  let ceilingFanNode = null;
  let elevatorNode = null;
  let garageDoorMesh = null;
  let blueCylinderMarker = null;
  let bedroomLampLight = null;
  const redArrows = [];

  // ---------- MATERIAIS PBR & TEXTURAS REAIS ----------
  let _diffuseBeamDT = null;
  let _diffuseHaloDT = null;

  function getDiffuseBeamDT() {
    if (_diffuseBeamDT) return _diffuseBeamDT;
    const dt = new BABYLON.DynamicTexture("diffuseBeamDT", { width: 128, height: 256 }, scene, true);
    const g = dt.getContext();
    g.clearRect(0, 0, 128, 256);
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.00, "rgba(255,255,255,0.62)");
    grad.addColorStop(0.22, "rgba(255,255,255,0.34)");
    grad.addColorStop(0.58, "rgba(255,255,255,0.11)");
    grad.addColorStop(0.86, "rgba(255,255,255,0.025)");
    grad.addColorStop(1.00, "rgba(255,255,255,0.0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 256);
    dt.hasAlpha = true;
    dt.update();
    _diffuseBeamDT = dt;
    return dt;
  }

  function getDiffuseHaloDT() {
    if (_diffuseHaloDT) return _diffuseHaloDT;
    const dt = new BABYLON.DynamicTexture("diffuseHaloDT", { width: 128, height: 128 }, scene, true);
    const g = dt.getContext();
    g.clearRect(0, 0, 128, 128);
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0.00, "rgba(255,255,255,0.65)");
    grad.addColorStop(0.32, "rgba(255,255,255,0.28)");
    grad.addColorStop(0.68, "rgba(255,255,255,0.07)");
    grad.addColorStop(1.00, "rgba(255,255,255,0.0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    dt.hasAlpha = true;
    dt.update();
    _diffuseHaloDT = dt;
    return dt;
  }

  function addLightFixture(x, y, z, colorHex, intensity, range, tag = "static") {
    const f = { x, y, z, color: BABYLON.Color3.FromHexString(colorHex), intensity, range, tag };
    lightFixtures.push(f);
    return f;
  }

  function addCollider(minX, maxX, minZ, maxZ, minY = -2, maxY = 30) {
    colliders.push({ minX, maxX, minZ, maxZ, minY, maxY });
  }

  function registerEditable(node, name, type, colorHex = "#cccccc") {
    const rec = { id: "bed_" + (nextEditId++), name, type, node, colorHex };
    node.metadata = { editableId: rec.id };
    if (node.getChildMeshes) node.getChildMeshes().forEach(m => { m.metadata = { editableId: rec.id }; });
    editableObjects.push(rec);
    return rec;
  }

  function getImgMat(colorPath, normalPath, uScale = 1, vScale = 1, extra = {}) {
    const key = `${colorPath}_${normalPath || ""}_${uScale}_${vScale}_${extra.color || ""}_${extra.emissiveMap || ""}_${extra.spec || 0}`;
    if (matCache[key]) return matCache[key];

    const m = new BABYLON.StandardMaterial(key, scene);
    const tex = new BABYLON.Texture(colorPath, scene, false, true, BABYLON.Texture.TRILINEAR_SAMPLINGMODE);
    tex.uScale = uScale; tex.vScale = vScale; tex.anisotropicFilteringLevel = 8;
    m.diffuseTexture = tex;

    if (normalPath) {
      const bump = new BABYLON.Texture(normalPath, scene);
      bump.uScale = uScale; bump.vScale = vScale;
      m.bumpTexture = bump; m.bumpTexture.level = 0.72;
    }
    if (extra.color) m.diffuseColor = BABYLON.Color3.FromHexString(extra.color);
    const sp = extra.spec !== undefined ? extra.spec : 0.14;
    m.specularColor = new BABYLON.Color3(sp, sp, sp);
    m.specularPower = extra.specPower || 32;

    if (extra.emissiveMap) {
      const em = new BABYLON.Texture(extra.emissiveMap, scene);
      em.uScale = uScale; em.vScale = vScale;
      m.emissiveTexture = em;
      m.emissiveColor = BABYLON.Color3.FromHexString(extra.emissiveColor || "#c8dcff");
    }
    if (extra.backFaceCulling === false) m.backFaceCulling = false;
    if (extra.hasAlpha) { tex.hasAlpha = true; m.useAlphaFromDiffuseTexture = true; }
    m.maxSimultaneousLights = 8;
    matCache[key] = m;
    return m;
  }

  function getColorMat(hex, opts = {}) {
    const key = `col_${hex}_${opts.emissive || ""}_${opts.spec || 0.2}_${opts.alpha || 1}`;
    if (matCache[key]) return matCache[key];
    const m = new BABYLON.StandardMaterial(key, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(hex);
    const sp = opts.spec !== undefined ? opts.spec : 0.22;
    m.specularColor = new BABYLON.Color3(sp, sp, sp);
    if (opts.emissive) m.emissiveColor = BABYLON.Color3.FromHexString(opts.emissive);
    if (opts.alpha !== undefined && opts.alpha < 1) m.alpha = opts.alpha;
    m.maxSimultaneousLights = 8;
    matCache[key] = m;
    return m;
  }

  function createPersianRugMat() {
    const dt = new BABYLON.DynamicTexture("persianRugB", { width: 512, height: 512 }, scene, true);
    const g = dt.getContext();
    g.fillStyle = "#4d0f15"; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#b58b38"; g.lineWidth = 18; g.strokeRect(22, 22, 468, 468);
    g.strokeStyle = "#16243d"; g.lineWidth = 28; g.strokeRect(48, 48, 416, 416);
    g.strokeStyle = "#c89f48"; g.lineWidth = 6;  g.strokeRect(70, 70, 372, 372);
    g.fillStyle = "#6e161d"; g.fillRect(76, 76, 360, 360);
    g.save(); g.translate(256, 256); g.rotate(Math.PI / 4);
    g.fillStyle = "#182946"; g.fillRect(-92, -92, 184, 184);
    g.strokeStyle = "#d4aa4c"; g.lineWidth = 8; g.strokeRect(-86, -86, 172, 172);
    g.fillStyle = "#7a1b22"; g.fillRect(-52, -52, 104, 104);
    g.fillStyle = "#d4aa4c"; g.fillRect(-18, -18, 36, 36);
    g.restore();
    dt.update();
    const m = new BABYLON.StandardMaterial("rugMatB", scene);
    m.diffuseTexture = dt;
    m.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
    m.maxSimultaneousLights = 6;
    return m;
  }

  function createLisbonDoorMat() {
    const dt = new BABYLON.DynamicTexture("lisbDoorB", { width: 256, height: 512 }, scene, true);
    const g = dt.getContext();
    g.fillStyle = "#ded9ce"; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = "#b5aea0"; g.lineWidth = 10; g.strokeRect(10, 10, 236, 492);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 2; c++) {
        g.fillStyle = "#8a9ea6"; g.fillRect(32 + c * 102, 32 + r * 62, 86, 50);
        g.strokeStyle = "#eae5da"; g.lineWidth = 5; g.strokeRect(32 + c * 102, 32 + r * 62, 86, 50);
      }
    }
    g.strokeStyle = "#bcb5a6"; g.lineWidth = 6; g.strokeRect(32, 362, 192, 118);
    g.fillStyle = "#c89e3c"; g.fillRect(216, 260, 18, 42);
    dt.update();
    const m = new BABYLON.StandardMaterial("ldoorMatB", scene);
    m.diffuseTexture = dt; m.maxSimultaneousLights = 6;
    return m;
  }

  function makeBox(w, h, d, mat, x, y, z, collide = false, editName = null, parent = null, camBlock = false) {
    if (!parent && window.SurfaceLayers) {
      const safe = window.SurfaceLayers.enforceBoxNoOverlap({
        w, h, d, x, y, z,
        matId: (mat && mat.name) || "mat",
        label: editName || "box"
      });
      x = safe.x; y = safe.y; z = safe.z;
    }
    const m = BABYLON.MeshBuilder.CreateBox("box_" + (nextEditId++), { width: w, height: h, depth: d }, scene);
    m.material = mat;
    m.position.set(x, y, z);
    if (parent) m.parent = parent;
    if (collide) addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y - h / 2, y + h / 2);
    // Todos os objetos sólidos, paredes, tetos e mobília bloqueiam a câmara!
    if (camBlock || collide || h >= 0.35) camBlockMeshes.add(m);
    if (editName) registerEditable(m, editName, "arquitetura");
    return m;
  }

  function buildPolygonBuilding(ring, height, wallMat, roofMat, bx, bz) {
    const n = ring.length;
    if (n < 3) return null;
    const positions = [], indices = [], uvs = [];
    let vIdx = 0, perim = 0;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
      positions.push(a[0], 0, a[1], b[0], 0, b[1], b[0], height, b[1], a[0], height, a[1]);
      uvs.push(perim * 0.14, 0, (perim + segLen) * 0.14, 0, (perim + segLen) * 0.14, height * 0.14, perim * 0.14, height * 0.14);
      indices.push(vIdx, vIdx + 1, vIdx + 2, vIdx, vIdx + 2, vIdx + 3);
      vIdx += 4; perim += segLen;
    }
    const wallMesh = new BABYLON.Mesh("osm_wall", scene);
    const vd = new BABYLON.VertexData();
    vd.positions = positions; vd.indices = indices; vd.uvs = uvs;
    const normals = []; BABYLON.VertexData.ComputeNormals(positions, indices, normals);
    vd.normals = normals; vd.applyToMesh(wallMesh);
    wallMesh.material = wallMat;
    wallMesh.position.set(bx, window.SurfaceLayers ? window.SurfaceLayers.Y.BUILDING_BASE : 0.02, bz);

    let minX = 999, maxX = -999, minZ = 999, maxZ = -999;
    ring.forEach(pt => { if (pt[0] < minX) minX = pt[0]; if (pt[0] > maxX) maxX = pt[0]; if (pt[1] < minZ) minZ = pt[1]; if (pt[1] > maxZ) maxZ = pt[1]; });
    const roof = BABYLON.MeshBuilder.CreateBox("osm_roof", { width: maxX - minX, height: 0.35, depth: maxZ - minZ }, scene);
    roof.material = roofMat;
    roof.position.set((minX + maxX) / 2, height + 0.15, (minZ + maxZ) / 2);
    roof.parent = wallMesh;
    addCollider(bx + minX, bx + maxX, bz + minZ, bz + maxZ, 0, height);
    return wallMesh;
  }

  // ---------- CÉU Noite Húmida + PENÍNSULA + AVENIDA HÚMIDA + ÁRVORES ----------
  function buildSkyAndPeninsula() {
    // Cúpula estrelada Noite Húmida (gradiente limpo de alta resolução, sem manchas no GlowLayer!)
    const skyDt = new BABYLON.DynamicTexture("skyB", { width: 1024, height: 512 }, scene, true);
    const sg = skyDt.getContext();
    const gr = sg.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0.0, "#040915");
    gr.addColorStop(0.42, "#0d1a33");
    gr.addColorStop(0.68, "#1c2842");
    gr.addColorStop(0.84, "#241d2c");
    gr.addColorStop(1.0, "#0b0e17");
    sg.fillStyle = gr; sg.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 160; i++) {
      sg.fillStyle = `rgba(220,235,255,${(0.2 + Math.random() * 0.55).toFixed(2)})`;
      sg.fillRect(Math.random() * 1024, Math.random() * 210, 1.2, 1.2);
    }
    skyDt.update();
    const skyDome = BABYLON.MeshBuilder.CreateSphere("skyDome", { diameter: 960, segments: 20, sideOrientation: BABYLON.Mesh.BACKSIDE }, scene);
    const skyMat = new BABYLON.StandardMaterial("skyMatB", scene);
    skyMat.diffuseTexture = skyDt;
    skyMat.emissiveTexture = skyDt;
    skyMat.disableLighting = true;
    skyMat.fogEnabled = false;
    skyDome.material = skyMat;
    if (glowLayer) glowLayer.addExcludedMesh(skyDome);

    const moon = BABYLON.MeshBuilder.CreateSphere("moon", { diameter: 18 }, scene);
    moon.position.set(160, 190, -240);
    moon.material = getColorMat("#dce8ff", { emissive: "#e8f0ff" });

    // Água real com brilho especular noturno
    waterMesh = BABYLON.MeshBuilder.CreateGround("water", { width: 1400, height: 1400, subdivisions: 20 }, scene);
    waterMesh.position.y = -2.2;
    waterMesh.material = getImgMat(PBR_BASE + "P1140080E_Water.jpg", null, 55, 55, { color: "#122a44", spec: 0.85, specPower: 90 });

    // Registo central da regra anti-sobreposição (Zero Z-Fighting)
    const SL = window.SurfaceLayers;
    const SY = SL ? SL.Y : { PENINSULA_TOP: 0, BUILDING_BASE: 0.02, ROAD_MAIN: 0.04, ROTUNDA_TOP: 0.065, ROAD_MARKINGS: 0.08, TEST_PARK_TOP: 0.14, SIDEWALK_TOP: 0.18, KERB_TOP: 0.20 };
    if (SL) {
      SL.reset();
      SL.addReservedFootprint(-22.8, 22.8, -195, 180, "Avenida + Passeios");
      SL.addReservedCircle(0, 72, 27.5, "Rotunda Saldanha");
      SL.addReservedFootprint(-43.5, 43.5, -126, 36, "Edificios Herois");
      SL.addReservedFootprint(62, 138, 44, 100, "Parque de Testes");
      [-102, -63, -17, 0, 72].forEach(rz => SL.addReservedFootprint(-160, 160, rz - 6.4, rz + 6.4, "Rua Transversal " + rz));
    }

    const landMat = getImgMat(TEX_BASE + "calcada_lisbon.png", TEX_BASE + "calcada_lisbon_normal.png", 58, 62, { color: "#a4a8b2", spec: 0.14 });
    makeBox(360, 4.4, 390, landMat, 0, SY.PENINSULA_TOP - 2.2, -10, false);

    // Avenida da República (cortada antes/depois da Rotunda — ZERO sobreposição com Rotunda nem ruas transversais!)
    const wetAsphaltN = getImgMat(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 3, 30, { color: "#bcc4d0", spec: 0.55, specPower: 56 });
    const aveN = BABYLON.MeshBuilder.CreateGround("avenidaN", { width: 21.7, height: 241.5 }, scene);
    aveN.position.set(0, SY.ROAD_MAIN, -69.25); aveN.material = wetAsphaltN;

    const wetAsphaltS = getImgMat(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 3, 10, { color: "#bcc4d0", spec: 0.55, specPower: 56 });
    const aveS = BABYLON.MeshBuilder.CreateGround("avenidaS", { width: 21.7, height: 82.5 }, scene);
    aveS.position.set(0, SY.ROAD_MAIN, 133.75); aveS.material = wetAsphaltS;

    // Estradas transversais: apenas nos troços livres (NUNCA passam por dentro de prédios, passeios nem Parque de Testes!)
    const crossAsphalt = getImgMat(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 12, 2, { color: "#b6beca", spec: 0.5, specPower: 48 });
    const crossSegments = [
      { z: -102, x0: -155, x1: -22.2 }, { z: -102, x0: 42.4, x1: 155 },
      { z: -63,  x0: -155, x1: -42.4 }, { z: -63,  x0: 38.4, x1: 155 },
      { z: -17,  x0: -155, x1: -22.2 }, { z: -17,  x0: 38.4, x1: 155 },
      { z: 0,    x0: -155, x1: -38.4 }, { z: 0,    x0: 22.2, x1: 155 },
      { z: 72,   x0: -155, x1: -22.5 }, { z: 72,   x0: 22.5, x1: 67.6 }, { z: 72, x0: 132.4, x1: 155 }
    ];
    crossSegments.forEach((seg, si) => {
      const road = BABYLON.MeshBuilder.CreateGround("cross_" + si, { width: seg.x1 - seg.x0, height: 11 }, scene);
      road.position.set((seg.x0 + seg.x1) / 2, SY.ROAD_MAIN, seg.z); road.material = crossAsphalt;
    });

    // Passadeiras fotográficas de zebra + marcações das 4 faixas (4 cm acima do asfalto — zero z-fighting!)
    const zebraMat = getImgMat(PBR_BASE + "road_marking_crossing.png", null, 6, 1, { hasAlpha: true, spec: 0.2 });
    [-90, -50, -10, 26].forEach(zz => {
      const zm = BABYLON.MeshBuilder.CreateGround("zeb_" + zz, { width: 20.5, height: 3.6 }, scene);
      zm.position.set(0, SY.ROAD_MARKINGS, zz); zm.material = zebraMat;
    });

    const matYellow = getColorMat("#f2b705", { emissive: "#553f00" });
    const matWhite = getColorMat("#cfd6e2", { emissive: "#22262e" });
    for (let z = -180; z <= 165; z += 9) {
      if (Math.abs(z - 72) < 25) continue;
      makeBox(0.28, 0.016, 4.6, matYellow, 0, SY.ROAD_MARKINGS, z, false);
      makeBox(0.18, 0.016, 3.6, matWhite, -5.5, SY.ROAD_MARKINGS, z, false);
      makeBox(0.18, 0.016, 3.6, matWhite, 5.5, SY.ROAD_MARKINGS, z, false);
    }

    // Passeios separados do lancil de granito — ZERO sobreposição!
    const calcadaMat = getImgMat(TEX_BASE + "calcada_lisbon.png", TEX_BASE + "calcada_lisbon_normal.png", 4, 92, { spec: 0.22 });
    const kerbMat = getColorMat("#747882", { spec: 0.2 });
    [-1, 1].forEach(side => {
      makeBox(10.84, 0.17, 360, calcadaMat, side * 16.58, SY.SIDEWALK_TOP - 0.085, -7.5, false);
      makeBox(0.24, 0.19, 360, kerbMat, side * 11.02, SY.KERB_TOP - 0.095, -7.5, false);
    });

    // Árvores reais ao longo da avenida (arbaro_tree_broad_leaved.png)
    const trunkMat = getImgMat(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 1, 3, { color: "#5c4635" });
    const leafMat = getImgMat(PBR_BASE + "arbaro_tree_broad_leaved.png", null, 1, 1, { hasAlpha: true, backFaceCulling: false });
    for (let z = -118; z <= 52; z += 22) {
      [-13.4, 13.4].forEach(tx => {
        if (tx > 0 && Math.abs(z + 17) < 12) return;
        if (tx < 0 && Math.abs(z + 63) < 12) return;
        if (tx > 0 && Math.abs(z + 102) < 12) return;
        const tg = new BABYLON.TransformNode("tree_" + tx + "_" + z, scene);
        tg.position.set(tx, 0.16, z);
        const tr = BABYLON.MeshBuilder.CreateCylinder("tr", { diameterTop: 0.34, diameterBottom: 0.54, height: 3.6, tessellation: 8 }, scene);
        tr.material = trunkMat; tr.position.y = 1.8; tr.parent = tg;
        for (let a = 0; a < 3; a++) {
          const pl = BABYLON.MeshBuilder.CreatePlane("lf", { width: 4.4, height: 4.4 }, scene);
          pl.material = leafMat; pl.position.y = 4.6; pl.rotation.y = (a * Math.PI) / 3; pl.parent = tg;
        }
        addCollider(tx - 0.35, tx + 0.35, z - 0.35, z + 0.35, 0, 4);
      });
    }

    // Praça Duque de Saldanha (topo y = 0.065, separado da avenida 0.04 sem piscar!)
    const rotRoad = BABYLON.MeshBuilder.CreateCylinder("rotRoad", { diameter: 46, height: 0.055, tessellation: 44 }, scene);
    rotRoad.position.set(0, SY.ROTUNDA_TOP - 0.0275, 72); rotRoad.material = getImgMat(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 6, 6, { spec: 0.5 });
    const rotIsland = BABYLON.MeshBuilder.CreateCylinder("rotIsl", { diameterTop: 22.5, diameterBottom: 24, height: 0.32, tessellation: 32 }, scene);
    rotIsland.position.set(0, SY.ROTUNDA_TOP + 0.16, 72); rotIsland.material = getImgMat(TEX_BASE + "calcada_lisbon.png", TEX_BASE + "calcada_lisbon_normal.png", 5, 5);
    addCollider(-10.5, 10.5, 61.5, 82.5, 0, 18);

    const ped = BABYLON.MeshBuilder.CreateCylinder("ped", { diameterTop: 5.0, diameterBottom: 6.8, height: 9.5, tessellation: 16 }, scene);
    ped.position.set(0, 5.15, 72); ped.material = getImgMat(PBR_BASE + "Marble001_Color.jpg", PBR_BASE + "Marble001_Normal.jpg", 2, 4);
    const statue = BABYLON.MeshBuilder.CreateCylinder("statue", { diameterTop: 1.3, diameterBottom: 1.8, height: 3.8, tessellation: 12 }, scene);
    statue.position.set(0, 11.82, 72); statue.material = getColorMat("#3b4f47", { spec: 0.55 });
    addLightFixture(0, 10, 72, "#ffba6b", 2.0, 46, "rotunda");

    // Skyline perimetral
    [
      { x: -165, z: -185, w: 28, d: 22, h: 56, st: 0 }, { x: -110, z: -192, w: 34, d: 20, h: 68, st: 1 },
      { x: -45,  z: -194, w: 30, d: 20, h: 52, st: 2 }, { x: 48,   z: -194, w: 32, d: 20, h: 62, st: 3 },
      { x: 118,  z: -190, w: 34, d: 22, h: 74, st: 0 }, { x: 165,  z: -140, w: 22, d: 34, h: 58, st: 1 },
      { x: 166,  z: -50,  w: 22, d: 38, h: 70, st: 2 }, { x: 166,  z: 45,   w: 22, d: 34, h: 56, st: 3 },
      { x: 158,  z: 165,  w: 26, d: 24, h: 48, st: 0 }, { x: -162, z: -95,  w: 22, d: 36, h: 62, st: 1 },
      { x: -164, z: 20,   w: 22, d: 40, h: 58, st: 2 }, { x: -158, z: 145,  w: 26, d: 28, h: 52, st: 3 }
    ].forEach((b, i) => {
      const m = getImgMat(TEX_BASE + `facade_${b.st}.png`, TEX_BASE + `facade_${b.st}_normal.png`, Math.max(2, Math.round(b.w / 7)), Math.max(3, Math.round(b.h / 8)), {
        emissiveMap: TEX_BASE + `facade_${b.st}_emission.png`, emissiveColor: "#b8d2ff"
      });
      osmMeshes.push(makeBox(b.w, b.h, b.d, m, b.x, b.h / 2 + SY.BUILDING_BASE, b.z, true, `Torre Skyline ${i + 1}`));
      if (SL) SL.addReservedFootprint(b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2, `Skyline ${i + 1}`);
    });
  }

  async function loadSaldanhaOSM() {
    try {
      const res = await fetch("../assets/maps/saldanha_osm.json");
      if (!res.ok) return;
      const data = await res.json();
      const facadeMats = [0, 1, 2, 3].map(st =>
        getImgMat(TEX_BASE + `facade_${st}.png`, TEX_BASE + `facade_${st}_normal.png`, 1, 1, {
          emissiveMap: TEX_BASE + `facade_${st}_emission.png`, emissiveColor: st % 2 === 0 ? "#ffd08a" : "#bad4ff", backFaceCulling: false
        })
      );
      const roofMat = getImgMat(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 2, 2);

      const SL = window.SurfaceLayers;
      for (const b of data.buildings || []) {
        if (!b.ring || b.ring.length < 3) continue;
        let minX = 999, maxX = -999, minZ = 999, maxZ = -999;
        for (const pt of b.ring) {
          if (pt[0] < minX) minX = pt[0]; if (pt[0] > maxX) maxX = pt[0];
          if (pt[1] < minZ) minZ = pt[1]; if (pt[1] > maxZ) maxZ = pt[1];
        }
        const x0 = b.x + minX, x1 = b.x + maxX, z0 = b.z + minZ, z1 = b.z + maxZ;
        if (SL && !SL.isFootprintClear(x0, x1, z0, z1, 0.8)) continue;
        const mesh = buildPolygonBuilding(b.ring, Math.max(8, Math.min(48, b.h || 16)), facadeMats[(b.style || 0) % 4], roofMat, b.x, b.z);
        if (mesh) {
          osmMeshes.push(mesh);
          camBlockMeshes.add(mesh);
          if (SL) SL.addReservedFootprint(x0, x1, z0, z1, "OSM");
        }
      }

      // Candeeiros com luz difusa suave (feixe vertical esbatido + poça radial no chão)
      const poleMat = getColorMat("#1f242e", { spec: 0.45 });
      const bulbMat = getColorMat("#ffd89b", { emissive: "#ffc470" });
      const beamMat = new BABYLON.StandardMaterial("lampBeamDiffB", scene);
      beamMat.diffuseTexture = getDiffuseBeamDT();
      beamMat.emissiveTexture = getDiffuseBeamDT();
      beamMat.emissiveColor = BABYLON.Color3.FromHexString("#ffae54");
      beamMat.useAlphaFromDiffuseTexture = true;
      beamMat.disableLighting = true;
      beamMat.backFaceCulling = false;
      beamMat.alphaMode = BABYLON.Engine.ALPHA_ADD;
      beamMat.alpha = 0.22;
      const poolMat = new BABYLON.StandardMaterial("lampPoolDiffB", scene);
      poolMat.diffuseTexture = getDiffuseHaloDT();
      poolMat.emissiveTexture = getDiffuseHaloDT();
      poolMat.emissiveColor = BABYLON.Color3.FromHexString("#ffaa4c");
      poolMat.useAlphaFromDiffuseTexture = true;
      poolMat.disableLighting = true;
      poolMat.alphaMode = BABYLON.Engine.ALPHA_ADD;
      poolMat.alpha = 0.28;
      let idx = 0;
      for (let z = -125; z <= 90; z += 24) {
        [-12.2, 12.2].forEach(lx => {
          const root = new BABYLON.TransformNode("lamp_" + idx, scene);
          root.position.set(lx, 0, z);
          const pole = BABYLON.MeshBuilder.CreateCylinder("p", { diameterTop: 0.18, diameterBottom: 0.3, height: 7.0, tessellation: 8 }, scene);
          pole.material = poleMat; pole.position.y = 3.5; pole.parent = root;
          const arm = BABYLON.MeshBuilder.CreateBox("a", { width: 1.8, height: 0.1, depth: 0.1 }, scene);
          arm.material = poleMat; arm.position.set(lx < 0 ? 0.85 : -0.85, 6.85, 0); arm.parent = root;
          const bx = lx < 0 ? 1.6 : -1.6;
          const bulb = BABYLON.MeshBuilder.CreateSphere("b", { diameter: 0.44, segments: 8 }, scene);
          bulb.material = bulbMat; bulb.position.set(bx, 6.72, 0); bulb.parent = root;
          const cone = BABYLON.MeshBuilder.CreateCylinder("bm", { diameterTop: 0.55, diameterBottom: 7.6, height: 6.5, tessellation: 14, hasRings: false }, scene);
          cone.material = beamMat; cone.position.set(bx, 3.45, 0); cone.parent = root;
          cone.isPickable = false;
          if (glowLayer) glowLayer.addExcludedMesh(cone);
          const pool = BABYLON.MeshBuilder.CreateGround("lpool_" + idx, { width: 9.2, height: 9.2 }, scene);
          pool.material = poolMat; pool.position.set(bx, 0.095, 0); pool.parent = root;
          pool.isPickable = false;
          if (glowLayer) glowLayer.addExcludedMesh(pool);
          if (idx % 3 === 0) {
            addLightFixture(lx + bx, 6.3, z, "#ffba64", 1.35, 42, "street");
          }
          registerEditable(root, `Candeeiro ${idx + 1}`, "luz", "#ffba64");
          idx++;
        });
      }
    } catch (e) { console.warn("OSM B aviso:", e); }
    finally {
      window.LoadingScreen?.step("Mapa do Saldanha");
    }
  }

  // ---------- HERÓI 1: PRÉDIO SALDANHA + 1.º DIREITO T7 (PÉ-DIREITO 3,8m + PBR!) ----------
  function buildPredioSaldanha() {
    const extMat = getImgMat(TEX_BASE + "facade_0.png", TEX_BASE + "facade_0_normal.png", 4, 4, { emissiveMap: TEX_BASE + "facade_0_emission.png", emissiveColor: "#ffd296" });
    const wallMat = getImgMat(TEX_BASE + "plaster_plain.png", TEX_BASE + "plaster_plain_normal.png", 3, 2, { color: "#d8d1c4", spec: 0.05 });
    const woodReal = getImgMat(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 2, 2, { color: "#7a5436", spec: 0.24 });
    const parquet = getImgMat(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 5, 7, { color: "#9b7048", spec: 0.32 });
    const darkTrim = getImgMat(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 1, 1, { color: "#3b2416", spec: 0.28 });
    const marbleMat = getImgMat(PBR_BASE + "Marble001_Color.jpg", PBR_BASE + "Marble001_Normal.jpg", 4, 3, { spec: 0.45 });
    const kitchenTile = getImgMat(PBR_BASE + "Tiles036_Color.jpg", PBR_BASE + "Tiles036_Normal.jpg", 4, 4, { color: "#d6cab8", spec: 0.25 });
    const azulejo = getImgMat(TEX_BASE + "azulejo_blue.png", TEX_BASE + "azulejo_blue_normal.png", 4, 3, { spec: 0.45 });
    const glassDoorMat = createLisbonDoorMat();

    makeBox(16.4, 13.4, 34.4, extMat, -30.0, 14.96, 7.0, false, "Prédio Saldanha (Pisos 2-4)");
    makeBox(16.8, 0.8, 34.8, getImgMat(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 5, 8), -30.0, 22.08, 7.0, false);

    // R/C fechado termina em y = 3.96 (24 cm abaixo do chão taco 4.20 do 1.º Direito — zero piscar!)
    makeBox(15.76, 3.94, 19.4, extMat, -30.0, 1.99, 14.0, true, null, null, true);
    makeBox(15.76, 4.14, 5.8, extMat, -30.0, 2.09, -7.25, true, null, null, true);
    makeBox(11.6, 0.16, 8.0, marbleMat, -28.0, 0.10, 0, false);
    makeBox(0.35, 7.96, 8.0, wallMat, -34.0, 4.00, 0, true, null, null, true);
    makeBox(11.6, 4.14, 0.3, wallMat, -28.0, 2.09, -4.15, true, null, null, true);
    makeBox(11.6, 4.14, 0.3, wallMat, -28.0, 2.09, 4.15, true, null, null, true);
    makeBox(1.2, 2.35, 0.14, darkTrim, -25.5, 1.28, -3.92, false);
    makeBox(1.2, 2.35, 0.14, darkTrim, -25.5, 1.28, 3.92, false);
    makeBox(0.35, 4.14, 2.6, extMat, -22.02, 2.09, -2.9, true, null, null, true);
    makeBox(0.35, 4.14, 2.6, extMat, -22.02, 2.09, 2.9, true, null, null, true);
    makeBox(0.35, 1.16, 3.2, extMat, -22.02, 3.58, 0, false, null, null, true);
    addLightFixture(-24.2, 3.5, 0, "#ffcb80", 1.25, 12, "lobby");

    // Elevador Central + Escada em Caracol
    const ironM = getColorMat("#261d17", { spec: 0.45 });
    [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]].forEach(([dx, dz]) => {
      makeBox(0.14, 8.4, 0.14, ironM, -28.0 + dx, 4.2, dz, false);
    });
    elevatorNode = new BABYLON.TransformNode("elevator", scene);
    elevatorNode.position.set(-28.0, state.elevatorY, 0);
    makeBox(2.1, 0.14, 2.1, parquet, 0, 0.07, 0, false, null, elevatorNode);
    makeBox(2.1, 0.12, 2.1, darkTrim, 0, 2.65, 0, false, null, elevatorNode);
    makeBox(0.1, 2.55, 2.1, woodReal, -1.0, 1.35, 0, false, null, elevatorNode);
    makeBox(2.1, 2.55, 0.1, woodReal, 0, 1.35, -1.0, false, null, elevatorNode);
    makeBox(2.1, 2.55, 0.1, woodReal, 0, 1.35, 1.0, false, null, elevatorNode);

    for (let i = 0; i < 26; i++) {
      const t = i / 25, ang = Math.PI * 0.16 + t * Math.PI * 1.68;
      const tr = makeBox(1.55, 0.16, 0.72, woodReal, -28.0 + Math.cos(ang) * 2.65, t * 4.15, Math.sin(ang) * 2.65, false);
      tr.rotation.y = -ang;
    }

    makeBox(3.25, 0.2, 7.6, parquet, -23.88, 4.10, -0.18, false);
    makeBox(1.2, 2.4, 0.16, darkTrim, -23.8, 5.42, -3.95, true);
    makeBox(0.3, 3.78, 7.6, wallMat, -22.1, 6.10, -0.18, true, null, null, true);
    addLightFixture(-23.8, 7.4, 0, "#ffcf8b", 1.15, 10, "landing");

    // 1.º DIREITO T7 (pé-direito 3,8m — sem qualquer sobreposição de piso ou cantos!)
    const Y0 = 4.2, H = 3.8;
    makeBox(15.5, 0.22, 20.1, parquet, -30.0, Y0 - 0.11, 13.70, false);
    makeBox(15.8, 0.24, 20.2, wallMat, -30.0, Y0 + H + 0.12, 13.75, false, null, null, true);

    makeBox(0.32, 1.0, 20.2, wallMat, -22.1, Y0 + 0.5, 13.75, true, null, null, true);
    makeBox(0.32, 1.0, 20.2, wallMat, -22.1, Y0 + 3.3, 13.75, false, null, null, true);
    makeBox(0.32, 1.8, 1.95, wallMat, -22.1, Y0 + 1.9, 4.62, true, null, null, true);
    makeBox(0.32, 1.8, 14.35, wallMat, -22.1, Y0 + 1.9, 16.68, true, null, null, true);
    makeBox(0.16, 0.1, 3.9, darkTrim, -22.1, Y0 + 1.02, 7.55, false);
    makeBox(0.16, 0.1, 3.9, darkTrim, -22.1, Y0 + 2.8, 7.55, false);
    makeBox(0.16, 1.8, 0.08, darkTrim, -22.1, Y0 + 1.9, 7.55, false);
    makeBox(0.04, 1.75, 3.85, getColorMat("#8bb9d9", { alpha: 0.22, spec: 0.9 }), -22.1, Y0 + 1.9, 7.55, false);

    makeBox(0.32, H, 20.2, wallMat, -37.9, Y0 + H / 2, 13.75, true, null, null, true);
    makeBox(15.46, H, 0.32, wallMat, -30.0, Y0 + H / 2, 23.9, true, null, null, true);
    makeBox(11.9, H, 0.32, wallMat, -31.78, Y0 + H / 2, 3.8, true, null, null, true);
    makeBox(1.3, H, 0.32, wallMat, -22.92, Y0 + H / 2, 3.8, true, null, null, true);

    makeBox(0.22, H, 2.0, wallMat, -28.0, Y0 + H / 2, 4.9, true, null, null, true);
    makeBox(0.22, H, 5.4, wallMat, -28.0, Y0 + H / 2, 10.1, true, null, null, true);
    makeBox(0.22, H, 4.0, wallMat, -28.0, Y0 + H / 2, 16.4, true, null, null, true);
    makeBox(0.22, H, 3.8, wallMat, -28.0, Y0 + H / 2, 21.9, true, null, null, true);
    [6.0, 12.9, 18.5].forEach(dz => {
      makeBox(0.95, 2.25, 0.06, glassDoorMat, -27.5, Y0 + 1.12, dz - 0.08, false);
      makeBox(0.28, 0.12, 1.65, darkTrim, -28.0, Y0 + 2.3, dz + 0.72, false);
    });
    makeBox(5.9, H, 0.22, wallMat, -25.05, Y0 + H / 2, 12.5, true, null, null, true);
    makeBox(5.9, H, 0.22, wallMat, -25.05, Y0 + H / 2, 18.0, true, null, null, true);
    makeBox(0.06, 0.16, 8.6, darkTrim, -27.85, Y0 + 0.08, 8.15, false);
    makeBox(5.7, 0.16, 0.06, darkTrim, -25.1, Y0 + 0.08, 12.35, false);

    [7.8, 16.5].forEach((cz, idx) => {
      const cry = BABYLON.MeshBuilder.CreatePolyhedron("cry_" + idx, { type: 1, size: 0.22 }, scene);
      cry.position.set(-29.2, Y0 + 3.3, cz); cry.material = getColorMat("#fff2d6", { emissive: "#ffc66e" });
      addLightFixture(-29.2, Y0 + 3.1, cz, "#ffcf88", 1.0, 9.5, "corridor");
    });

    // Sala com Tapete Persa real, Sofá com almofadas tecido verde Fabric023, Mesa vidro 4 pernas, Louceiro, Abajur vermelho, Piano!
    makeBox(3.6, 0.03, 4.6, createPersianRugMat(), -25.3, Y0 + 0.02, 7.6, false, "Tapete Persa Sala");
    const greenFab = getImgMat(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 3, 2, { color: "#2d6644", spec: 0.08 });
    const sofaNode = new BABYLON.TransformNode("sofa", scene); sofaNode.position.set(-25.2, Y0, 4.95);
    makeBox(2.3, 0.38, 0.88, woodReal, 0, 0.19, 0, false, null, sofaNode);
    [-0.68, 0, 0.68].forEach(ax => {
      makeBox(0.64, 0.18, 0.72, greenFab, ax, 0.45, 0.05, false, null, sofaNode);
      const bk = makeBox(0.64, 0.52, 0.2, greenFab, ax, 0.76, -0.28, false, null, sofaNode); bk.rotation.x = -0.14;
    });
    [-1.08, 1.08].forEach(ax => makeBox(0.16, 0.52, 0.88, woodReal, ax, 0.46, 0, false, null, sofaNode));
    addCollider(-26.4, -24.0, 4.4, 5.5, Y0, Y0 + 1.2);
    registerEditable(sofaNode, "Sofá Verde Sala", "mobilia", "#2d6644");

    const tblNode = new BABYLON.TransformNode("tbl", scene); tblNode.position.set(-25.2, Y0, 6.6);
    [[-0.56, -0.3], [0.56, -0.3], [-0.56, 0.3], [0.56, 0.3]].forEach(([lx, lz]) => {
      const leg = BABYLON.MeshBuilder.CreateCylinder("tl", { diameter: 0.06, height: 0.42 }, scene);
      leg.material = darkTrim; leg.position.set(lx, 0.21, lz); leg.parent = tblNode;
    });
    makeBox(1.26, 0.06, 0.74, darkTrim, 0, 0.42, 0, false, null, tblNode);
    makeBox(1.14, 0.03, 0.62, getColorMat("#aad8ec", { alpha: 0.42, spec: 0.9 }), 0, 0.455, 0, false, null, tblNode);
    addCollider(-25.9, -24.5, 6.15, 7.05, Y0, Y0 + 0.6);
    registerEditable(tblNode, "Mesa Centro Vidro", "mobilia", "#3b2416");

    makeBox(0.58, 2.25, 1.9, darkTrim, -27.55, Y0 + 1.12, 9.2, true, "Louceiro Clássico");
    makeBox(0.06, 1.0, 1.55, getColorMat("#6f8d9c", { alpha: 0.35, spec: 0.9 }), -27.24, Y0 + 1.62, 9.2, false);

    const lampShade = BABYLON.MeshBuilder.CreateCylinder("rshade", { diameterTop: 0.34, diameterBottom: 0.65, height: 0.4 }, scene);
    lampShade.position.set(-23.2, Y0 + 1.72, 5.0); lampShade.material = getColorMat("#991820", { emissive: "#d9382e" });
    addLightFixture(-23.5, Y0 + 1.9, 5.3, "#ffa662", 1.35, 11.0, "sala");

    // PIANO VERTICAL PRETO
    const pianoNode = new BABYLON.TransformNode("piano", scene); pianoNode.position.set(-22.75, Y0, 10.4);
    const pBlack = getColorMat("#101116", { spec: 0.78 });
    const brassM = getColorMat("#d4af37", { spec: 0.85, emissive: "#3b2e08" });
    makeBox(0.68, 1.34, 1.58, pBlack, 0, 0.67, 0, false, null, pianoNode);
    makeBox(0.28, 0.08, 1.36, getColorMat("#f4f2ec", { spec: 0.4 }), -0.36, 0.76, 0, false, null, pianoNode);
    for (let k = -0.58; k <= 0.58; k += 0.12) makeBox(0.16, 0.05, 0.04, pBlack, -0.32, 0.82, k, false, null, pianoNode);
    const cdlM = getColorMat("#fff8e8", { emissive: "#ffc970" });
    [-0.95, 0.95].forEach(cz => {
      const c = BABYLON.MeshBuilder.CreateCylinder("cdl", { diameter: 0.07, height: 0.24 }, scene);
      c.material = cdlM; c.position.set(0.16, 1.66, cz); c.parent = pianoNode;
    });
    const pLamp = BABYLON.MeshBuilder.CreateCylinder("plamp", { diameterTop: 0.22, diameterBottom: 0.42, height: 0.24 }, scene);
    pLamp.material = getColorMat("#bcc2cc", { emissive: "#ffdfa8", spec: 0.8 });
    pLamp.position.set(-0.08, 2.1, 0); pLamp.parent = pianoNode;
    addLightFixture(-23.2, Y0 + 2.0, 10.4, "#ffd796", 1.25, 9.0, "piano");

    const mintM = getColorMat("#7cb89a", { spec: 0.2 });
    [[-1.08, 0], [-1.08, -0.8], [-1.08, 0.8]].forEach(([cx, cz]) => {
      makeBox(0.44, 0.05, 0.44, mintM, cx, 0.46, cz, false, null, pianoNode);
      makeBox(0.05, 0.48, 0.44, mintM, cx - 0.19, 0.72, cz, false, null, pianoNode);
    });
    addCollider(-23.5, -22.2, 9.4, 11.4, Y0, Y0 + 2);
    registerEditable(pianoNode, "Piano Vertical 1.º Direito", "piano", "#101116");
    createRedObjectArrow(-23.2, Y0 + 2.45, 10.4);

    // Cozinha + Ventoinha + WC + 7 Quartos
    makeBox(5.45, 0.054, 5.15, kitchenTile, -25.1, Y0 + 0.033, 15.25, false);
    makeBox(0.75, 0.9, 4.6, darkTrim, -22.7, Y0 + 0.45, 15.2, true, "Armários Cozinha");
    makeBox(0.8, 0.08, 4.65, getColorMat("#15171c", { spec: 0.75 }), -22.7, Y0 + 0.93, 15.2, false);
    ceilingFanNode = new BABYLON.TransformNode("fan", scene); ceilingFanNode.position.set(-25.1, Y0 + 3.45, 15.2);
    const fHub = BABYLON.MeshBuilder.CreateCylinder("fhub", { diameter: 0.34, height: 0.16 }, scene); fHub.material = brassM; fHub.parent = ceilingFanNode;
    for (let i = 0; i < 4; i++) {
      const bl = makeBox(1.15, 0.03, 0.18, darkTrim, Math.cos(i * Math.PI / 2) * 0.55, 0, Math.sin(i * Math.PI / 2) * 0.55, false, null, ceilingFanNode);
      bl.rotation.y = i * Math.PI / 2;
    }
    addLightFixture(-25.1, Y0 + 3.15, 15.2, "#ffe0b0", 1.2, 9.5, "kitchen");

    makeBox(5.45, 0.054, 5.45, azulejo, -25.1, Y0 + 0.033, 20.9, false);
    makeBox(1.8, 0.55, 0.85, getColorMat("#eef2f5", { spec: 0.6 }), -23.4, Y0 + 0.28, 22.9, true);
    addLightFixture(-25.1, Y0 + 3.1, 20.8, "#d4e8ff", 0.95, 8.0, "wc");

    const sheetM = getImgMat(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 2, 2, { color: "#c4bdb2", spec: 0.05 });
    for (let q = 0; q < 7; q++) {
      const zMid = 5.2 + q * 2.8;
      if (q > 0) makeBox(7.2, H, 0.18, wallMat, -34.2, Y0 + H / 2, zMid - 1.4, true, null, null, true);
      makeBox(0.2, H, 1.5, wallMat, -30.5, Y0 + H / 2, zMid - 0.55, true, null, null, true);
      makeBox(2.0, 0.5, 1.25, darkTrim, -35.8, Y0 + 0.25, zMid, true, `Cama Quarto ${q + 1}`);
      makeBox(1.9, 0.18, 1.15, sheetM, -35.8, Y0 + 0.56, zMid, false);
      if (q === 0) {
        bedroomLampLight = addLightFixture(-34.2, Y0 + 1.6, zMid, "#ffb778", 0.0, 8.0, "bedroom");
      }
    }
  }

  // ---------- HERÓIS 2, 3, 4: MUSIC BOX + ELECUENTE + GARAGEM (TEXTURAS PBR REAIS!) ----------
  function buildCityVenues() {
    const ext1 = getImgMat(PBR_BASE + "Bricks029_Color.jpg", PBR_BASE + "Bricks029_Normal.jpg", 3, 2, { color: "#9c7b68" });
    const woodW = getImgMat(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 2, { color: "#4d2e1e" });
    const floorW = getImgMat(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 4, { color: "#6b4c35" });
    makeBox(15.4, 0.18, 17.4, floorW, 30, 0.11, -17, false);
    makeBox(16.0, 0.3, 18.0, ext1, 30, 4.40, -17, false, null, null, true);
    makeBox(16.0, 12.0, 18.0, getImgMat(TEX_BASE + "facade_1.png", TEX_BASE + "facade_1_normal.png", 3, 2, { emissiveMap: TEX_BASE + "facade_1_emission.png", emissiveColor: "#ffc488" }), 30, 10.56, -17, false, "Prédio Music Box");
    makeBox(0.35, 4.22, 18.0, woodW, 37.9, 2.13, -17, true, null, null, true);
    makeBox(15.4, 4.22, 0.35, woodW, 30, 2.13, -25.9, true, null, null, true);
    makeBox(15.4, 4.22, 0.35, woodW, 30, 2.13, -8.1, true, null, null, true);
    makeBox(0.35, 4.22, 7.0, ext1, 22.1, 2.13, -22.5, true, null, null, true);
    makeBox(0.35, 4.22, 7.0, ext1, 22.1, 2.13, -11.5, true, null, null, true);
    makeBox(0.35, 1.24, 4.0, ext1, 22.1, 3.62, -17.0, false, null, null, true);
    makeBox(0.25, 0.7, 5.2, getColorMat("#ff6b35", { emissive: "#ff6b35" }), 21.85, 3.85, -17.0, false, "Néon Music Box");
    makeBox(1.1, 1.15, 8.5, woodW, 32.8, 0.58, -17.0, true, "Balcão Music Box");
    addLightFixture(30.0, 3.6, -17.0, "#ffb057", 1.7, 16, "musicbox");
    addLightFixture(20.5, 3.7, -17.0, "#ff7733", 1.7, 18, "musicbox_ext");

    const tMat = getColorMat("#22252c", { spec: 0.55 });
    const uMat = getImgMat(PBR_BASE + "Fabric032_Color.jpg", PBR_BASE + "Fabric032_Normal.jpg", 2, 2, { color: "#8f1d22" });
    [-22.5, -19.5, -14.2, -11.0].forEach((tz, i) => {
      const g = new BABYLON.TransformNode("esp_" + i, scene); g.position.set(17.8, 0.16, tz);
      const top = BABYLON.MeshBuilder.CreateCylinder("tt", { diameter: 1.16, height: 0.06 }, scene); top.material = tMat; top.position.y = 0.78; top.parent = g;
      const leg = BABYLON.MeshBuilder.CreateCylinder("tl", { diameter: 0.14, height: 0.78 }, scene); leg.material = tMat; leg.position.y = 0.39; leg.parent = g;
      const umb = BABYLON.MeshBuilder.CreateCylinder("tu", { diameterTop: 0.1, diameterBottom: 2.6, height: 0.45 }, scene); umb.material = uMat; umb.position.y = 2.45; umb.parent = g;
      const pole = BABYLON.MeshBuilder.CreateCylinder("tp", { diameter: 0.06, height: 2.4 }, scene); pole.material = tMat; pole.position.y = 1.2; pole.parent = g;
      addCollider(17.1, 18.5, tz - 0.7, tz + 0.7, 0, 2.5);
      registerEditable(g, `Mesa Esplanada ${i + 1}`, "esplanada", "#8f1d22");
    });

    [
      { name: "Café Saldanha", x: 30, z: 12, color: "#f2b705", st: 2 },
      { name: "Taberna da República", x: -31, z: -34, color: "#38bdf8", st: 3 },
      { name: "Bar do Arco", x: 30, z: -62, color: "#2ed573", st: 1 }
    ].forEach(b => {
      const m = getImgMat(TEX_BASE + `facade_${b.st}.png`, TEX_BASE + `facade_${b.st}_normal.png`, 3, 3, { emissiveMap: TEX_BASE + `facade_${b.st}_emission.png`, emissiveColor: "#b8d0ff" });
      makeBox(16, 15, 16, m, b.x, 7.52, b.z, true, b.name, null, true);
      makeBox(0.25, 0.6, 4.2, getColorMat(b.color, { emissive: b.color }), b.x > 0 ? 21.8 : -22.8, 3.6, b.z, false);
    });

    // Elecuente
    const darkClub = getImgMat(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 3, 2, { color: "#1e1928" });
    const ext2 = getImgMat(TEX_BASE + "facade_2.png", TEX_BASE + "facade_2_normal.png", 3, 3, { color: "#453b52", emissiveMap: TEX_BASE + "facade_2_emission.png", emissiveColor: "#a478ff" });
    makeBox(19.2, 0.18, 25.2, getColorMat("#16141f", { spec: 0.55 }), -32, 0.11, -63, false);
    makeBox(20.0, 0.35, 26.0, darkClub, -32, 5.205, -63, false, null, null, true);
    makeBox(20.0, 12.0, 26.0, ext2, -32, 11.40, -63, false, "Prédio Elecuente");
    makeBox(0.4, 5.0, 26.0, darkClub, -41.8, 2.52, -63, true, null, null, true);
    makeBox(19.2, 5.0, 0.4, darkClub, -32, 2.52, -75.8, true, null, null, true);
    makeBox(19.2, 5.0, 0.4, darkClub, -32, 2.52, -50.2, true, null, null, true);
    makeBox(0.4, 5.0, 11.0, ext2, -22.2, 2.52, -70.5, true, null, null, true);
    makeBox(0.4, 5.0, 11.0, ext2, -22.2, 2.52, -55.5, true, null, null, true);
    makeBox(0.4, 1.4, 4.0, ext2, -22.2, 4.32, -63.0, false, null, null, true);
    makeBox(0.28, 0.85, 6.4, getColorMat("#c850ff", { emissive: "#c850ff" }), -21.85, 4.2, -63.0, false, "Néon Elecuente");
    addLightFixture(-20.2, 3.8, -63.0, "#c850ff", 2.0, 22, "elecuente_ext");

    const tL = getColorMat("#261f35", { spec: 0.6 }), tD = getColorMat("#0d0b14", { spec: 0.6 });
    for (let ix = 0; ix < 6; ix++) {
      for (let iz = 0; iz < 8; iz++) makeBox(2.0, 0.03, 2.0, (ix + iz) % 2 === 0 ? tL : tD, -24.5 - ix * 2.0, 0.24, -56 - iz * 2.0, false);
    }
    makeBox(5.2, 0.44, 11.5, getColorMat("#1a1626", { spec: 0.35 }), -38.6, 0.43, -63.0, false, "Palco DJ Elecuente");
    makeBox(1.0, 1.1, 3.2, getColorMat("#0d0e14", { emissive: "#ec4899" }), -37.2, 1.21, -63.0, true, "Mesa DJ Elecuente");
    createRedObjectArrow(-36.5, 2.6, -63.0);

    ["#c850ff", "#ec4899", "#38bdf8"].forEach((col, i) => {
      clubSpotlights.push(addLightFixture(-30 - i * 3.5, 4.6, -63 + (i - 1) * 5.2, col, 2.0, 20, "club"));
    });

    // Garagem com PORTA REAL DE GARAGEM FOTOGRÁFICA!
    const conc = getImgMat(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 4, 2, { color: "#525660" });
    const ext3 = getImgMat(PBR_BASE + "Facade005_Color.jpg", PBR_BASE + "Facade005_Normal.jpg", 3, 2, { color: "#999895" });
    makeBox(19.2, 0.14, 19.2, getImgMat(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 3, 3, { spec: 0.45 }), 32, 0.09, -102, false);
    makeBox(20.0, 0.35, 20.0, conc, 32, 4.805, -102, false, null, null, true);
    makeBox(20.0, 10.0, 20.0, ext3, 32, 10.0, -102, false, "Prédio Garagem Videoclip");
    makeBox(0.4, 4.6, 20.0, conc, 41.8, 2.32, -102, true, null, null, true);
    makeBox(19.2, 4.6, 0.4, conc, 32, 2.32, -111.8, true, null, null, true);
    makeBox(19.2, 4.6, 0.4, conc, 32, 2.32, -92.2, true, null, null, true);
    makeBox(0.4, 4.6, 7.0, ext3, 22.2, 2.32, -108.5, true, null, null, true);
    makeBox(0.4, 4.6, 7.0, ext3, 22.2, 2.32, -95.5, true, null, null, true);
    makeBox(0.4, 0.9, 6.2, ext3, 22.2, 4.17, -102.0, false, null, null, true);

    const doorMat = getImgMat(PBR_BASE + "DE20F1GarageDoor00001.jpg", PBR_BASE + "CorrugatedSteel005_Normal.jpg", 1, 1, { spec: 0.45 });
    garageDoorMesh = makeBox(0.24, 3.85, 6.0, doorMat, 22.2, 1.92, -102.0, false, "Porta Automática Garagem");

    addLightFixture(32, 4.4, -102, "#ffffff", 2.8, 18, "garage");
    const halo = BABYLON.MeshBuilder.CreateTorus("ghalo", { diameter: 5.2, thickness: 0.14, tessellation: 32 }, scene);
    halo.position.set(32, 0.2, -102); halo.material = getColorMat("#f2b705", { emissive: "#f2b705" });
    const camM = getColorMat("#16171d", { spec: 0.5 });
    makeBox(0.45, 0.32, 0.65, camM, 36.2, 1.55, -106.2, false, "Câmara de Cinema");
    const tr = BABYLON.MeshBuilder.CreateCylinder("tripod", { diameterTop: 0.1, diameterBottom: 0.8, height: 1.45 }, scene);
    tr.position.set(36.2, 0.72, -106.2); tr.material = camM;
  }

  // ---------- MARCADORES 3D ----------
  function createRedObjectArrow(x, y, z) {
    const root = new BABYLON.TransformNode("rarr_" + redArrows.length, scene);
    const mat = getColorMat("#ff2e44", { emissive: "#ff2e44" });
    const cone = BABYLON.MeshBuilder.CreateCylinder("rc", { diameterTop: 0.44, diameterBottom: 0.0, height: 0.48, tessellation: 8 }, scene);
    cone.material = mat; cone.position.y = -0.14; cone.parent = root;
    const stem = BABYLON.MeshBuilder.CreateCylinder("rs", { diameter: 0.14, height: 0.32, tessellation: 8 }, scene);
    stem.material = mat; stem.position.y = 0.22; stem.parent = root;
    root.position.set(x, y, z); root.metadata = { baseY: y };
    redArrows.push(root);
    return root;
  }

  const signifierRings = [];
  function createSignifierRing(x, y, z, hex = "#f2b705", diam = 1.44) {
    const ring = BABYLON.MeshBuilder.CreateTorus("sig_" + signifierRings.length, { diameter: diam, thickness: 0.055, tessellation: 28 }, scene);
    const mat = new BABYLON.StandardMaterial("sigMat_" + signifierRings.length, scene);
    const col = BABYLON.Color3.FromHexString(hex);
    mat.diffuseColor = col;
    mat.emissiveColor = col;
    mat.disableLighting = true;
    mat.alpha = 0.42;
    ring.material = mat;
    ring.position.set(x, y, z);
    ring.metadata = { baseX: x, baseY: y, baseZ: z, mat };
    signifierRings.push(ring);
    return ring;
  }

  function createBlueMissionCylinder() {
    const dt = new BABYLON.DynamicTexture("blueGrad", { width: 64, height: 128 }, scene, true);
    const ctx = dt.getContext();
    const grad = ctx.createLinearGradient(0, 128, 0, 0);
    grad.addColorStop(0.0, "rgba(30, 165, 255, 0.95)");
    grad.addColorStop(0.5, "rgba(56, 189, 248, 0.45)");
    grad.addColorStop(1.0, "rgba(56, 189, 248, 0.0)");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 64, 128);
    dt.hasAlpha = true; dt.update();
    const mat = new BABYLON.StandardMaterial("blueCylMat", scene);
    mat.diffuseTexture = dt; mat.emissiveTexture = dt; mat.opacityTexture = dt;
    mat.backFaceCulling = false; mat.disableLighting = true;
    blueCylinderMarker = BABYLON.MeshBuilder.CreateCylinder("blueCyl", { diameter: 2.3, height: 1.85, tessellation: 28, cap: BABYLON.Mesh.NO_CAP }, scene);
    blueCylinderMarker.material = mat;
    blueCylinderMarker.position.set(-17.0, 0.95, -4.0);

    // Significantes espaciais no chão (Don Norman — Signifiers, 0 luzes extra e elevados acima do piso!)
    createSignifierRing(-23.6, 4.25, 10.4, "#f2b705", 1.44);  // Piano (1.º Direito)
    createSignifierRing(-25.0, 4.23, 0.0,  "#f2b705", 1.56);  // Elevador (Patamar 1.º Direito)
    createSignifierRing(-25.8, 0.21, 0.0,  "#f2b705", 1.56);  // Elevador (Átrio R/C)
    createSignifierRing(-36.2, 0.27, -63.0, "#ec4899", 1.90); // Palco DJ (Elecuente)
  }

  // ---------- PLACAS DE RUA DE LISBOA & GRAFITIS URBANOS ----------
  function buildStreetSignsAndGraffiti() {
    const redrawTasks = [];
    const makePlaque = (title, sub, x, y, z, rotY) => {
      const dt = new BABYLON.DynamicTexture("plaqueB_" + (nextEditId++), { width: 512, height: 220 }, scene, true);
      const draw = () => {
        const g = dt.getContext();
        g.fillStyle = "#f2efe4"; g.fillRect(0, 0, 512, 220);
        g.strokeStyle = "#18397a"; g.lineWidth = 14; g.strokeRect(12, 12, 488, 196);
        g.strokeStyle = "#2b5cb8"; g.lineWidth = 4; g.strokeRect(24, 24, 464, 172);
        g.fillStyle = "#142f66";
        g.textAlign = "center"; g.textBaseline = "middle";
        g.font = 'bold 46px "AlbumPlacasRua", Georgia, serif';
        g.fillText(title, 256, 94);
        g.font = '24px "AlbumPlacasRua", Georgia, serif';
        g.fillStyle = "#2a4c8f";
        g.fillText(sub, 256, 152);
        dt.update();
      };
      draw();
      redrawTasks.push(draw);
      const mat = new BABYLON.StandardMaterial("plaqueMatB_" + (nextEditId++), scene);
      mat.diffuseTexture = dt;
      mat.emissiveTexture = dt;
      mat.emissiveColor = new BABYLON.Color3(0.32, 0.34, 0.38);
      mat.specularColor = new BABYLON.Color3(0.2, 0.2, 0.2);
      const m = BABYLON.MeshBuilder.CreatePlane("plaque_" + (nextEditId++), { width: 1.55, height: 0.68 }, scene);
      m.material = mat; m.position.set(x, y, z); m.rotation.y = rotY;
      if (glowLayer) glowLayer.addExcludedMesh(m);
    };
    const makeGraffiti = (text, colorHex, x, y, z, rotY, w, h) => {
      const dt = new BABYLON.DynamicTexture("grafB_" + (nextEditId++), { width: 768, height: 256 }, scene, true);
      dt.hasAlpha = true;
      const draw = () => {
        const g = dt.getContext();
        g.clearRect(0, 0, 768, 256);
        g.save();
        g.translate(384, 134);
        g.rotate(-0.04);
        g.textAlign = "center"; g.textBaseline = "middle";
        g.font = '122px "AlbumGrafiti", Impact, sans-serif';
        g.lineWidth = 14; g.strokeStyle = "rgba(8,8,12,0.92)";
        g.strokeText(text, 0, 0);
        g.fillStyle = colorHex;
        g.fillText(text, 0, 0);
        g.restore();
        dt.update();
      };
      draw();
      redrawTasks.push(draw);
      const mat = new BABYLON.StandardMaterial("grafMatB_" + (nextEditId++), scene);
      mat.diffuseTexture = dt;
      mat.useAlphaFromDiffuseTexture = true;
      mat.emissiveTexture = dt;
      mat.emissiveColor = new BABYLON.Color3(0.24, 0.24, 0.28);
      mat.backFaceCulling = false;
      const m = BABYLON.MeshBuilder.CreatePlane("graf_" + (nextEditId++), { width: w, height: h }, scene);
      m.material = mat; m.position.set(x, y, z); m.rotation.y = rotY;
      if (glowLayer) glowLayer.addExcludedMesh(m);
    };

    makePlaque("AV. DA REPÚBLICA", "FREGUESIA DAS AVENIDAS NOVAS", -21.75, 3.35, -3.5, Math.PI / 2);
    makePlaque("TRAV. MUSIC BOX", "SALDANHA · LISBOA", 21.75, 3.35, -13.0, -Math.PI / 2);
    makePlaque("RUA DA ELECUENTE", "ZONA NOTURNA", -21.75, 3.35, -55.0, Math.PI / 2);
    makePlaque("PR. DUQUE SALDANHA", "MONUMENTO · LISBOA", 21.75, 3.35, 34.0, -Math.PI / 2);

    makeGraffiti("ODIO PURO", "#f0e8d8", -21.72, 2.25, 13.0, Math.PI / 2, 4.4, 1.45);
    makeGraffiti("NO MEU PEITO", "#f2b705", 21.72, 2.35, -24.5, -Math.PI / 2, 4.8, 1.5);
    makeGraffiti("SALDANHA 1º DTO", "#ff5978", -21.72, 2.25, -72.0, Math.PI / 2, 4.6, 1.45);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        redrawTasks.forEach(fn => { try { fn(); } catch (_) {} });
      }).catch(() => {});
    }
  }

  // ---------- CARREGAMENTO DOS MODELOS REAIS clássico + VEÍCULOS 3D BLENDER ----------
  async function loadContainerSafe(folder, file) {
    try {
      return await BABYLON.SceneLoader.LoadAssetContainerAsync(folder, file, scene);
    } catch (e) {
      console.warn("Falha ao carregar modelo:", file, e);
      return null;
    }
  }

  function normalizeBabylonWrap(wrap, targetDim, isVehicle = false, frontRotY = 0) {
    // IMPORTANTE: wrap deve estar SEM parent (na origem 0,0,0) ao calcular bounding box mundial!
    if (frontRotY) wrap.rotation.y = frontRotY;
    wrap.computeWorldMatrix(true);
    let minV = new BABYLON.Vector3(1e9, 1e9, 1e9);
    let maxV = new BABYLON.Vector3(-1e9, -1e9, -1e9);
    const meshes = wrap.getChildMeshes(false);
    meshes.forEach(cm => {
      if (cm.material) {
        if (cm.material.maxSimultaneousLights !== undefined) cm.material.maxSimultaneousLights = 8;
        if (cm.material.backFaceCulling !== undefined) cm.material.backFaceCulling = false;
        if (cm.material.albedoTexture) cm.material.albedoTexture.updateSamplingMode(BABYLON.Texture.TRILINEAR_SAMPLINGMODE);
        if (cm.material.diffuseTexture) cm.material.diffuseTexture.updateSamplingMode(BABYLON.Texture.TRILINEAR_SAMPLINGMODE);
      }
      cm.computeWorldMatrix(true);
      cm.refreshBoundingInfo(true);
      const bb = cm.getBoundingInfo().boundingBox;
      minV = BABYLON.Vector3.Minimize(minV, bb.minimumWorld);
      maxV = BABYLON.Vector3.Maximize(maxV, bb.maximumWorld);
    });
    const size = maxV.subtract(minV);
    const refD = isVehicle ? Math.max(size.x, size.y, size.z) : (size.y || 1.8);
    if (isFinite(refD) && refD > 0.01 && refD < 1000) {
      const sc = targetDim / refD;
      wrap.scaling.setAll(sc);
      if (isVehicle && size.x > size.z * 1.15) {
        wrap.rotation.y += Math.PI / 2;
        wrap.computeWorldMatrix(true);
        minV = new BABYLON.Vector3(1e9, 1e9, 1e9);
        maxV = new BABYLON.Vector3(-1e9, -1e9, -1e9);
        meshes.forEach(cm => {
          cm.computeWorldMatrix(true);
          cm.refreshBoundingInfo(true);
          const bb = cm.getBoundingInfo().boundingBox;
          minV = BABYLON.Vector3.Minimize(minV, bb.minimumWorld);
          maxV = BABYLON.Vector3.Maximize(maxV, bb.maximumWorld);
        });
        const cx2 = (minV.x + maxV.x) * 0.5;
        const cz2 = (minV.z + maxV.z) * 0.5;
        wrap.position.set(-cx2, -minV.y, -cz2);
        return;
      }
      const cx = (minV.x + maxV.x) * 0.5;
      const cz = (minV.z + maxV.z) * 0.5;
      wrap.position.set(-cx * sc, -minV.y * sc, -cz * sc);
    }
  }

  function instantiateBaseChar(useDenise, tintHex, height, parentNode, volX = 1.0, volZ = 1.0, tintStrength = 0.28) {
    const c = (useDenise && containers.denise) ? containers.denise : (containers.emmet || containers.denise);
    if (!c) {
      const fb = BABYLON.MeshBuilder.CreateCylinder("fb", { diameter: 0.5, height: 1.75 }, scene);
      fb.position.y = 0.88; fb.material = getColorMat("#3b82f6"); fb.parent = parentNode;
      return { wrap: fb, walkGroup: null, armatureNode: null };
    }
    const inst = c.instantiateModelsToScene(name => name + "_" + (nextEditId++), false);
    const holder = new BABYLON.TransformNode("charHolder_" + (nextEditId++), scene);
    const inner = new BABYLON.TransformNode("charInner_" + (nextEditId++), scene);
    inst.rootNodes.forEach(rn => { rn.parent = inner; });

    // Localizar armature raiz (Emmet_Rig_Animacoes03) e garantir centro X=0, Z=0 antes de normalizar!
    const armatureNode = inner.getChildTransformNodes(false).find(n => {
      const nm = (n.name || "").toLowerCase();
      return nm.includes("emmet_rig") || nm.includes("armature");
    }) || null;
    if (armatureNode) {
      armatureNode.position.x = 0;
      armatureNode.position.z = 0;
    }

    // Normalizar na origem (0,0,0) ANTES de anexar ao parentNode!
    normalizeBabylonWrap(inner, height, false);
    // Aplicar volume corporal independente da altura (X/Z mantendo pés em y=0 e centro em 0,0!)
    inner.scaling.x *= volX;
    inner.scaling.z *= volZ;
    inner.parent = holder;
    // Tanto emmet_andar.glb como personagem_f_base.glb têm frente nativa em +Z!
    holder.rotation.y = 0;
    holder.parent = parentNode;

    if (tintHex) {
      const tc = BABYLON.Color3.FromHexString(tintHex);
      inner.getChildMeshes(false).forEach(m => {
        if (m.material) {
          m.material = m.material.clone("ct_" + (nextEditId++));
          if (m.material.albedoColor) m.material.albedoColor = BABYLON.Color3.Lerp(m.material.albedoColor, tc, tintStrength);
          else if (m.material.diffuseColor) m.material.diffuseColor = BABYLON.Color3.Lerp(m.material.diffuseColor, tc, tintStrength);
        }
      });
    }

    // Capturar rig esquelético na pose neutra ANTES do AnimationGroup arrancar!
    const rig = window.PlayerLocomotion
      ? window.PlayerLocomotion.captureRigBabylon(inner, 0, true, BABYLON)
      : null;

    let walkGroup = null;
    if (inst.animationGroups && inst.animationGroups.length > 0) {
      walkGroup = inst.animationGroups[0];
      // CRÍTICO: Remover root-motion horizontal (Z=0..8.55m em Emmet_Rig_Animacoes03) para o personagem NUNCA sair do centro!
      const stripTargets = walkGroup.targetedAnimations.filter(ta => {
        const tName = (ta.target && ta.target.name ? ta.target.name : "").toLowerCase();
        const prop = ta.animation ? ta.animation.targetProperty : "";
        return prop === "position" && (tName.includes("emmet_rig") || tName.includes("armature") || tName === "root");
      });
      stripTargets.forEach(ta => walkGroup.removeTargetedAnimation(ta.animation));
      walkGroup.start(true);
      walkGroup.goToFrame(0);
      walkGroup.speedRatio = 0;
    }
    return { wrap: holder, walkGroup, armatureNode, rig };
  }

  function spawnPlayer(protag) {
    if (!scene) return;
    if (!player.root) {
      player.root = new BABYLON.TransformNode("playerRoot", scene);
      player.root.position.copyFrom(player.pos);
    }
    if (player.walkGroup) { try { player.walkGroup.stop(); player.walkGroup.dispose(); } catch (_) {} player.walkGroup = null; }
    if (player.modelRoot) { player.modelRoot.dispose(); player.modelRoot = null; }
    const useDenise = (protag.id === "samuka");
    const tint = protag.id === "nero" ? null : protag.accent;
    const res = instantiateBaseChar(useDenise, tint, useDenise ? 1.76 : 1.82, player.root);
    player.modelRoot = res.wrap;
    player.walkGroup = res.walkGroup;
    player.armatureNode = res.armatureNode;
    player.rig = res.rig;
    player.isEmmet = !useDenise;
    player.loco.yaw = player.yaw;
    player.loco.vx = 0; player.loco.vz = 0; player.loco.speed = 0; player.loco.walkWeight = 0;
  }

  function spawnWorldNPCs() {
    const MP = window.NPCVariants.MISSION_PROFILES;
    const mSpecs = [
      { key: "m1_start", name: "Amigo da Esquina", denise: true, x: -17.0, z: -4.0, yaw: Math.PI * 0.5 },
      { key: "m1_gerente", name: "Gerente do Music Box", denise: false, x: 31.4, z: -17.0, yaw: -Math.PI * 0.5 },
      { key: "m2_promotor", name: "Promotor da Noite", denise: true, x: 17.5, z: -36.0, yaw: -Math.PI * 0.5 },
      { key: "m2_porteiro", name: "Porteiro Elecuente", denise: false, x: -21.2, z: -61.0, yaw: Math.PI * 0.5 },
      { key: "m3_realizador", name: "Realizador Videoclip", denise: false, x: 17.5, z: -94.0, yaw: -Math.PI * 0.5 }
    ];
    mSpecs.forEach(sp => {
      const prof = MP[sp.key] || { tint: null, tintStrength: 0.35, height: 1.8, volX: 1, volZ: 1 };
      const node = new BABYLON.TransformNode("mnpc_" + sp.key, scene);
      node.position.set(sp.x, 0.18, sp.z); node.rotation.y = sp.yaw;
      const res = instantiateBaseChar(sp.denise, prof.tint, prof.height, node, prof.volX, prof.volZ, prof.tintStrength);
      missionNpcs[sp.key] = { ...sp, node, walkGroup: res.walkGroup };
    });

    // 20 Peões Lisboetas com variantes únicas de COR, VOLUME CORPORAL e ALTURA!
    for (let i = 0; i < 20; i++) {
      const side = i % 2 === 0 ? -15.5 : 15.5;
      const node = new BABYLON.TransformNode("npc_" + i, scene);
      node.position.set(side + (Math.random() - 0.5) * 2.4, 0.18, -118 + i * 11.4);
      // Intercalar Homem/Mulher EM AMBOS os passeios (Oeste e Este)!
      const isFem = ((Math.floor(i / 2) + (i % 2)) % 2 === 1);
      const v = window.NPCVariants.getVariant(i, isFem);
      const res = instantiateBaseChar(isFem, v.tint, v.height, node, v.volX, v.volZ, v.tintStrength);
      if (res.walkGroup) res.walkGroup.speedRatio = 1.05 * v.speedMult;
      npcs.push({
        name: `${isFem ? "Lisboeta" : "Saldanha"} #${i + 1} (${v.volumeLabel})`,
        node, model: res.wrap, pos: node.position, dir: i % 2 === 0 ? 1 : -1,
        speed: (1.42 + (i % 4) * 0.18) * v.speedMult, walkGroup: res.walkGroup, phase: i * 1.1,
        flinchTimer: 0, talkCooldown: 4 + Math.random() * 14, activeAI: false
      });
    }

    // 14 Dançarinos da Discoteca Elecuente com variantes distintas de cor, volume e altura!
    for (let d = 0; d < 14; d++) {
      const node = new BABYLON.TransformNode("dancer_" + d, scene);
      const spotX = -25.5 - (d % 4) * 2.4, spotZ = -56.5 - Math.floor(d / 4) * 3.6;
      const initIn = d < state.elecuenteCrowdTarget;
      node.position.set(initIn ? spotX : -20.0, 0.2, initIn ? spotZ : -63.0);
      node.setEnabled(initIn);
      const isFem = (((d % 4) + Math.floor(d / 4)) % 2 === 0);
      const v = window.NPCVariants.getVariant(d + 25, isFem);
      const res = instantiateBaseChar(isFem, v.tint, v.height, node, v.volX, v.volZ, v.tintStrength);
      clubDancers.push({ node, model: res.wrap, homeX: spotX, homeZ: spotZ, walkGroup: res.walkGroup, phase: d * 0.8 });
    }
  }

  function createVehicleEntity(opts) {
    const root = new BABYLON.TransformNode("veh_" + vehicles.length, scene);
    const bodyHolder = new BABYLON.TransformNode("vbody_" + vehicles.length, scene);
    bodyHolder.parent = root;

    let c = null, targetLen = 4.25, frontRotY = Math.PI;
    // Monza, car_blender (Táxi), mota, bicicleta e trotinete têm frente em -Z -> Math.PI alinha a +Z!
    // car.gltf (sedan) e car_hatchback.gltf (coupe) já têm frente nativa em +Z -> 0!
    if (opts.kind === "monza") { c = containers.monza || containers.carBlender; targetLen = 4.28; frontRotY = Math.PI; }
    else if (opts.kind === "taxi") { c = containers.carBlender || containers.carSedan || containers.monza; targetLen = 4.25; frontRotY = (c === containers.carSedan) ? 0 : Math.PI; }
    else if (opts.kind === "coupe") { c = containers.carHatch || containers.carBlender || containers.monza; targetLen = 3.98; frontRotY = (c === containers.carHatch) ? 0 : Math.PI; }
    else if (opts.kind === "sedan") { c = containers.carSedan || containers.carBlender || containers.monza; targetLen = 4.2; frontRotY = (c === containers.carSedan) ? 0 : Math.PI; }
    else if (opts.kind === "mota") { c = containers.motorbike; targetLen = 2.15; frontRotY = Math.PI; }
    else if (opts.kind === "bicicleta") { c = containers.bicycle; targetLen = 1.78; frontRotY = Math.PI; }
    else if (opts.kind === "trotinete") { c = containers.scooter; targetLen = 1.18; frontRotY = Math.PI; }

    if (c) {
      const inst = c.instantiateModelsToScene(n => n + "_" + (nextEditId++), false);
      const wrap = new BABYLON.TransformNode("vwrap_" + (nextEditId++), scene);
      inst.rootNodes.forEach(rn => { rn.parent = wrap; });
      // Normalizar na origem (0,0,0) com frente alinhada a +Z ANTES de anexar a bodyHolder!
      normalizeBabylonWrap(wrap, targetLen, true, frontRotY);
      wrap.parent = bodyHolder;

      wrap.getChildMeshes(false).forEach(m => {
        if (!m.material) return;
        const nm = (m.name + " " + m.material.name).toLowerCase();
        // Vidros semi-transparentes para que o condutor seja sempre visível dentro do veículo!
        if (nm.includes("glass") || nm.includes("window") || nm.includes("windshield") || nm.includes("vidro")) {
          m.material = m.material.clone("vg_" + (nextEditId++));
          m.material.alpha = 0.36;
          m.material.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND;
          m.material.backFaceCulling = false;
          if (m.material.albedoColor) m.material.albedoColor = new BABYLON.Color3(0.45, 0.62, 0.78);
          else if (m.material.diffuseColor) m.material.diffuseColor = new BABYLON.Color3(0.45, 0.62, 0.78);
          return;
        }
        if (opts.colorHex || opts.kind === "taxi") {
          const tc = opts.colorHex ? BABYLON.Color3.FromHexString(opts.colorHex) : null;
          if (nm.includes("wheel") || nm.includes("tire") || nm.includes("light")) return;
          m.material = m.material.clone("vt_" + (nextEditId++));
          const col = opts.kind === "taxi"
            ? BABYLON.Color3.FromHexString((nm.includes("roof") || nm.includes("top")) ? "#178048" : "#14161b")
            : tc;
          if (col) {
            if (m.material.albedoColor) m.material.albedoColor = BABYLON.Color3.Lerp(m.material.albedoColor, col, 0.72);
            else if (m.material.diffuseColor) m.material.diffuseColor = BABYLON.Color3.Lerp(m.material.diffuseColor, col, 0.72);
          }
        }
      });
      if (opts.kind === "taxi") {
        makeBox(0.58, 0.2, 0.24, getColorMat("#f2b705", { emissive: "#f2b705" }), 0, 1.56, 0, false, null, bodyHolder);
      }
    }

    const groundY = Math.abs(opts.x) >= 11.0 && Math.abs(opts.x) <= 22.0 ? 0.18 : 0.04;
    root.position.set(opts.x, groundY, opts.z);
    root.rotation.y = opts.yaw || 0;

    const isTwo = (opts.kind === "mota" || opts.kind === "bicicleta" || opts.kind === "trotinete");

    // Faróis difusos e luzes traseiras anexados ao bodyHolder (acompanham posição, curva, pitch e roll sem luzes GPU extra!)
    const fz = opts.kind === "trotinete" ? 0.54 : opts.kind === "bicicleta" ? 0.82 : opts.kind === "mota" ? 1.02 : (targetLen * 0.48);
    const rz = opts.kind === "trotinete" ? -0.52 : opts.kind === "bicicleta" ? -0.80 : opts.kind === "mota" ? -0.98 : (-targetLen * 0.48);
    const fy = opts.kind === "trotinete" ? 0.88 : opts.kind === "bicicleta" ? 0.86 : opts.kind === "mota" ? 0.82 : 0.66;
    const ry = isTwo ? 0.76 : 0.72;
    const xs = isTwo ? [0] : [-0.62, 0.62];

    const hlMat = new BABYLON.StandardMaterial("vhl_" + vehicles.length, scene);
    hlMat.diffuseColor = BABYLON.Color3.FromHexString("#fff4d6");
    hlMat.emissiveColor = BABYLON.Color3.FromHexString(opts.ai ? "#d6c49a" : "#756a52");
    hlMat.disableLighting = true;

    const beamMat = new BABYLON.StandardMaterial("vbm_" + vehicles.length, scene);
    beamMat.diffuseTexture = getDiffuseBeamDT();
    beamMat.emissiveTexture = getDiffuseBeamDT();
    beamMat.emissiveColor = BABYLON.Color3.FromHexString("#ffebc2");
    beamMat.useAlphaFromDiffuseTexture = true;
    beamMat.disableLighting = true;
    beamMat.backFaceCulling = false;
    beamMat.alphaMode = BABYLON.Engine.ALPHA_ADD;
    beamMat.alpha = opts.ai ? 0.18 : 0.04;

    const haloMat = new BABYLON.StandardMaterial("vhalo_" + vehicles.length, scene);
    haloMat.diffuseTexture = getDiffuseHaloDT();
    haloMat.emissiveTexture = getDiffuseHaloDT();
    haloMat.emissiveColor = BABYLON.Color3.FromHexString("#ffe6b3");
    haloMat.useAlphaFromDiffuseTexture = true;
    haloMat.disableLighting = true;
    haloMat.backFaceCulling = false;
    haloMat.alphaMode = BABYLON.Engine.ALPHA_ADD;
    haloMat.alpha = opts.ai ? 0.28 : 0.08;

    const poolMat = new BABYLON.StandardMaterial("vpool_" + vehicles.length, scene);
    poolMat.diffuseTexture = getDiffuseHaloDT();
    poolMat.emissiveTexture = getDiffuseHaloDT();
    poolMat.emissiveColor = BABYLON.Color3.FromHexString("#ffe5b2");
    poolMat.useAlphaFromDiffuseTexture = true;
    poolMat.disableLighting = true;
    poolMat.alphaMode = BABYLON.Engine.ALPHA_ADD;
    poolMat.alpha = opts.ai ? 0.16 : 0.03;

    const tlMat = new BABYLON.StandardMaterial("vtl_" + vehicles.length, scene);
    tlMat.diffuseColor = BABYLON.Color3.FromHexString("#aa1822");
    tlMat.emissiveColor = BABYLON.Color3.FromHexString(opts.ai ? "#aa1c26" : "#440b10");
    tlMat.disableLighting = true;

    const beamLen = isTwo ? 5.8 : 9.4;
    const beamNodes = [];
    const haloNodes = [];
    xs.forEach((lx, li) => {
      const lens = BABYLON.MeshBuilder.CreateBox("vlens_" + vehicles.length + "_" + li, { width: isTwo ? 0.16 : 0.26, height: isTwo ? 0.12 : 0.14, depth: 0.06 }, scene);
      lens.material = hlMat; lens.position.set(lx, fy, fz); lens.parent = bodyHolder; lens.isPickable = false;

      const halo = BABYLON.MeshBuilder.CreatePlane("vhlo_" + vehicles.length + "_" + li, { width: isTwo ? 0.72 : 1.05, height: isTwo ? 0.72 : 1.05 }, scene);
      halo.material = haloMat; halo.position.set(lx, fy, fz + 0.06); halo.parent = bodyHolder; halo.isPickable = false;
      if (glowLayer) glowLayer.addExcludedMesh(halo);
      haloNodes.push(halo);

      const beam = BABYLON.MeshBuilder.CreateCylinder("vbeam_" + vehicles.length + "_" + li, {
        diameterTop: isTwo ? 0.24 : 0.42,
        diameterBottom: isTwo ? 2.4 : 4.1,
        height: beamLen,
        tessellation: 14,
        hasRings: false
      }, scene);
      beam.material = beamMat;
      beam.rotation.x = -Math.PI / 2 + 0.06;
      beam.position.set(lx, fy - 0.12, fz + beamLen * 0.5);
      beam.parent = bodyHolder;
      beam.isPickable = false;
      if (glowLayer) glowLayer.addExcludedMesh(beam);
      beamNodes.push(beam);

      const tail = BABYLON.MeshBuilder.CreateBox("vtail_" + vehicles.length + "_" + li, { width: isTwo ? 0.14 : 0.28, height: 0.12, depth: 0.06 }, scene);
      tail.material = tlMat; tail.position.set(lx, ry, rz); tail.parent = bodyHolder; tail.isPickable = false;
    });

    const poolMesh = BABYLON.MeshBuilder.CreateGround("vroad_" + vehicles.length, { width: isTwo ? 3.8 : 6.4, height: isTwo ? 6.6 : 11.2 }, scene);
    poolMesh.material = poolMat;
    poolMesh.position.set(0, 0.075, fz + (isTwo ? 3.5 : 5.8));
    poolMesh.parent = bodyHolder;
    poolMesh.isPickable = false;
    if (glowLayer) glowLayer.addExcludedMesh(poolMesh);

    const v = {
      id: "bveh_" + vehicles.length, name: opts.name || "Monza SL/E 84", kind: opts.kind,
      root, bodyHolder, pos: root.position, yaw: opts.yaw || 0,
      speed: opts.ai ? (opts.cruiseSpeed || 11.5) : 0, roll: 0, pitch: 0, steer: 0, braking: false,
      maxSpeed: opts.kind === "trotinete" ? 10 : opts.kind === "bicicleta" ? 13 : opts.kind === "mota" ? 28 : 26,
      accel: isTwo ? 13.5 : 11.2, radius: isTwo ? 0.85 : 1.9,
      ai: !!opts.ai, dirZ: opts.dirZ || 1, cruiseSpeed: opts.cruiseSpeed || 11.5, honkCooldown: 0,
      lights: { hlMat, beamMat, haloMat, poolMat, tlMat, beamNodes, haloNodes, poolMesh }
    };
    vehicles.push(v);
    registerEditable(root, v.name, "veiculo", opts.colorHex || "#cccccc");
    return v;
  }

  async function preloadAllRealModels() {
    UIShell.setLoading("Babylon.js a carregar personagens e frota 3D do Saldanha...");
    const trackLoad = (folder, file, label) =>
      loadContainerSafe(folder, file).then(res => { window.LoadingScreen?.step(label); return res; });
    const [emmet, denise, monza, carB, carS, carH, moto, bici, scoot] = await Promise.all([
      trackLoad(BASE_CHAR_DIR, "personagem_m_andar.glb", "Personagem Masculino"),
      trackLoad(BASE_CHAR_DIR, "personagem_f_base.glb", "Personagem Feminino"),
      trackLoad(VEH_BASE, "monza_sle_84_low_poly.glb", "Monza SL/E 84"),
      trackLoad(VEH_BASE, "car_blender.glb", "Táxi de Lisboa"),
      trackLoad(VEH_BASE, "car.gltf", "Sedan Urbano"),
      trackLoad(VEH_BASE, "car_hatchback.gltf", "Hatchback Saldanha"),
      trackLoad(VEH_BASE, "motorbike_blender.glb", "Mota Urbana"),
      trackLoad(VEH_BASE, "bicycle_blender.glb", "Bicicleta Lisboa"),
      trackLoad(VEH_BASE, "scooter_blender.glb", "Trotinete Elétrica")
    ]);
    containers.emmet = emmet; containers.denise = denise;
    containers.monza = monza; containers.carBlender = carB;
    containers.carSedan = carS; containers.carHatch = carH;
    containers.motorbike = moto; containers.bicycle = bici; containers.scooter = scoot;

    spawnPlayer(state.protagonist);
    spawnWorldNPCs();

    createVehicleEntity({ kind: "monza", name: "Monza SL/E 84 (Clássico)", x: -12.8, z: 12.5, yaw: 0, ai: false, colorHex: null });
    createVehicleEntity({ kind: "taxi", name: "Táxi de Lisboa (Preto & Verde)", x: 12.8, z: -29.0, yaw: Math.PI, ai: false, colorHex: "#14161b" });

    const lanes = [
      { x: -8.2, dirZ: 1, yaw: 0 }, { x: -3.0, dirZ: 1, yaw: 0 },
      { x: 3.0,  dirZ: -1, yaw: Math.PI }, { x: 8.2,  dirZ: -1, yaw: Math.PI }
    ];
    const palette = [
      { kind: "monza", name: "Monza SL/E 84", color: null },
      { kind: "taxi",  name: "Táxi Lisboa",   color: "#121418" },
      { kind: "coupe", name: "Hatchback Saldanha", color: "#b92b27" },
      { kind: "sedan", name: "Sedan Prata",   color: "#9aa3b2" }
    ];
    for (let i = 0; i < 12; i++) {
      const ln = lanes[i % 4], sp = palette[i % palette.length];
      createVehicleEntity({ kind: sp.kind, name: sp.name, colorHex: sp.color, x: ln.x, z: -145 + i * 24, yaw: ln.yaw, dirZ: ln.dirZ, ai: true, cruiseSpeed: 9.5 + (i % 3) * 2.2 });
    }
    [
      { kind: "mota", name: "Mota Urbana Vermelha", x: -13.8, z: -22, yaw: 0.4, colorHex: "#dc2626" },
      { kind: "mota", name: "Mota Café Racer Preta", x: 13.8, z: -5, yaw: -0.6, colorHex: "#1e293b" },
      { kind: "mota", name: "Mota Desportiva Azul", x: -13.8, z: -52, yaw: 0.2, colorHex: "#2563eb" },
      { kind: "mota", name: "Mota Amarela", x: 13.8, z: -85, yaw: -0.3, colorHex: "#eab308" },
      { kind: "bicicleta", name: "Bicicleta Lisboa Verde", x: -14.8, z: -8.5, yaw: 0.9, colorHex: "#16a34a" },
      { kind: "bicicleta", name: "Bicicleta Urbana Azul", x: 14.5, z: -42, yaw: -1.1, colorHex: "#0ea5e9" },
      { kind: "trotinete", name: "Trotinete Verde-Água", x: -14.2, z: 4.0, yaw: 0.3, colorHex: "#2dd4bf" },
      { kind: "trotinete", name: "Trotinete Branca", x: 14.4, z: -15.0, yaw: -0.5, colorHex: "#f8fafc" },
      { kind: "trotinete", name: "Trotinete Laranja", x: -14.0, z: -69.0, yaw: 0.7, colorHex: "#fb923c" }
    ].forEach(e => createVehicleEntity({ ...e, ai: false }));

    buildInWorldTestPark();
    UIShell.setLoading(null);
  }

  // ---------- PARQUE DE TESTES IN-WORLD (ESTE DA ROTUNDA SALDANHA, z=72) ----------
  function buildInWorldTestPark() {
    const padMat = getImgMat(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 12, 10);
    makeBox(64, 0.13, 48, padMat, 100, 0.075, 72, false, "Piso Parque de Testes");
    makeBox(0.35, 4.6, 0.35, getColorMat("#1d222c"), 69, 2.3, 66.5, true);
    makeBox(0.35, 4.6, 0.35, getColorMat("#1d222c"), 69, 2.3, 77.5, true);
    makeBox(0.4, 0.65, 11.4, getColorMat("#2ed573", { emissive: "#2ed573" }), 69, 4.4, 72, false, "Arco Parque de Testes");
    addLightFixture(88, 11, 72, "#eef5ff", 2.2, 48, "testpark");
    addLightFixture(114, 11, 72, "#ffe2b0", 2.0, 48, "testpark");

    [
      { kind: "monza", name: "Teste · Monza Original", x: 75, colorHex: null },
      { kind: "monza", name: "Teste · Monza Azul", x: 81, colorHex: "#294f7a" },
      { kind: "taxi",  name: "Teste · Táxi Lisboa", x: 87, colorHex: "#14161b" },
      { kind: "sedan", name: "Teste · Sedan Prata", x: 93, colorHex: "#9aa3b2" },
      { kind: "coupe", name: "Teste · Hatchback Verm.", x: 99, colorHex: "#b92b27" },
      { kind: "coupe", name: "Teste · Coupe Ouro", x: 105, colorHex: "#d49a1a" },
      { kind: "mota",  name: "Teste · Mota Vermelha", x: 111, colorHex: "#dc2626" },
      { kind: "mota",  name: "Teste · Mota Preta", x: 115, colorHex: "#1e293b" },
      { kind: "bicicleta", name: "Teste · Bicicleta Verde", x: 119, colorHex: "#16a34a" },
      { kind: "trotinete", name: "Teste · Trotinete Verde-Água", x: 123, colorHex: "#2dd4bf" }
    ].forEach(sp => createVehicleEntity({ ...sp, z: 56, yaw: 0, ai: false }));

    const charShowcase = [
      { denise: false, tint: "#d94040", h: 1.62, vx: 0.83, vz: 0.85, str: 0.45 }, // 1. H · Baixo & Magro
      { denise: true,  tint: "#ec4899", h: 1.56, vx: 0.84, vz: 0.86, str: 0.48 }, // 2. M · Baixa & Magra
      { denise: false, tint: "#2b6cb0", h: 1.78, vx: 1.00, vz: 1.00, str: 0.48 }, // 3. H · Médio Azul
      { denise: true,  tint: "#9b4dca", h: 1.72, vx: 1.00, vz: 1.00, str: 0.46 }, // 4. M · Média Roxo
      { denise: false, tint: "#2f9e5b", h: 1.90, vx: 1.16, vz: 1.10, str: 0.46 }, // 5. H · Alto & Atlético
      { denise: true,  tint: "#e0a82e", h: 1.80, vx: 1.24, vz: 1.20, str: 0.44 }, // 6. M · Robusta Ouro
      { denise: false, tint: "#303642", h: 1.98, vx: 1.38, vz: 1.32, str: 0.54 }, // 7. H · Gigante & Largo
      { denise: true,  tint: "#28a8a8", h: 1.87, vx: 1.36, vz: 1.30, str: 0.46 }  // 8. M · Alta & Larga
    ];
    charShowcase.forEach((c, i) => {
      const cx = 76 + i * 5.8, cz = 86;
      const pl = BABYLON.MeshBuilder.CreateCylinder("tpl_" + i, { diameter: 2.0, height: 0.14, tessellation: 16 }, scene);
      pl.position.set(cx, 0.21, cz); pl.material = getColorMat("#1b1e28");
      const root = new BABYLON.TransformNode("tchar_" + i, scene);
      root.position.set(cx, 0.28, cz); root.rotation.y = Math.PI;
      instantiateBaseChar(c.denise, c.tint, c.h, root, c.vx, c.vz, c.str);
    });

    ["#ff6b35", "#c850ff", "#f2b705", "#38bdf8", "#2ed573"].forEach((col, i) => {
      makeBox(0.28, 0.42, 2.8, getColorMat(col, { emissive: col }), 128, 1.0 + i * 0.65, 72, false);
    });
    makeBox(0.3, 3.4, 5.2, getImgMat(PBR_BASE + "DE20F1GarageDoor00001.jpg", PBR_BASE + "CorrugatedSteel005_Normal.jpg", 1, 1), 128, 1.85, 80, true, "Portão Garagem Teste");
  }

  // ---------- CUTSCENES, MISSÕES & INTERAÇÃO ----------
  function getActiveMission() { return window.MissionsData.MISSIONS.find(m => m.id === state.missionId) || null; }
  function getRadarTarget() {
    const m = getActiveMission();
    if (!m) return null;
    if (state.missionPhase === "wait_start") return { ...m.startPos, letter: m.startLetter || "A", isStart: true };
    if (m.id === 2 && state.missionPhase === "goto_target") return { ...m.clubDoorPos, letter: m.targetLetter || "E", isStart: false };
    return { ...m.targetPos, letter: m.targetLetter || "M", isStart: false };
  }

  function startCutscene(csDef, anchorPos, onDone) {
    state.cutscene = {
      shots: csDef.shots, idx: 0, timer: 0,
      anchor: anchorPos ? new BABYLON.Vector3(anchorPos.x, anchorPos.y || 0, anchorPos.z) : player.pos.clone(),
      onDone
    };
    document.getElementById("cutscene-layer")?.classList.add("active");
    document.getElementById("hud-layer")?.classList.remove("visible");
    applyCutsceneShot(0);
  }
  function applyCutsceneShot(idx) {
    const cs = state.cutscene; if (!cs) return;
    const shot = cs.shots[idx]; if (!shot) { endCutscene(); return; }
    const sub = document.getElementById("cutscene-subtitle");
    if (sub) sub.textContent = `${shot.speaker}: ${shot.text}`;
    if (window.AudioEngine) window.AudioEngine.playVoiceBlip(shot.speaker === "Protagonista" ? 210 : 175);
  }
  function endCutscene() {
    const cs = state.cutscene; state.cutscene = null;
    document.getElementById("cutscene-layer")?.classList.remove("active");
    document.getElementById("hud-layer")?.classList.add("visible");
    if (cs && cs.onDone) cs.onDone();
  }
  function updateCutscene(dt) {
    const cs = state.cutscene; if (!cs) return;
    cs.timer += dt;
    const shot = cs.shots[cs.idx]; if (!shot) { endCutscene(); return; }
    const drift = Math.sin(cs.timer * 0.55) * 0.25;
    if (shot.camPos && shot.lookPos) {
      camera.position.set(shot.camPos.x + drift, shot.camPos.y, shot.camPos.z);
      camera.setTarget(new BABYLON.Vector3(shot.lookPos.x, shot.lookPos.y, shot.lookPos.z));
    } else {
      const a = cs.anchor;
      camera.position.set(a.x + shot.camOffset.x + drift, a.y + shot.camOffset.y, a.z + shot.camOffset.z);
      camera.setTarget(new BABYLON.Vector3(a.x + shot.lookOffset.x, a.y + shot.lookOffset.y, a.z + shot.lookOffset.z));
    }
    if (cs.timer >= shot.dur) { cs.idx++; cs.timer = 0; applyCutsceneShot(cs.idx); }
  }

  function completeCurrentMission() {
    const m = getActiveMission(); if (!m) return;
    state.money += m.reward;
    UIShell.showMissionPassed(m.reward);
    state.missionId++;
    state.missionPhase = state.missionId <= 3 ? "wait_start" : "done_all";
    UIShell.refreshBriefing(state.missionId <= 3 ? state.missionId : 0);
  }

  function handleInteractE() {
    if (state.cutscene || window.Rhythm5Lane.isActive() || UIShell.isPaused() || state.drivingVehicle) return;
    const p = player.pos;
    if (Math.hypot(p.x - (-28.0), p.z) < 3.4 && p.y < 6.5) {
      if (state.elevatorMoving) {
        UIShell.showFeedback("🛗 Elevador em movimento...", "warn", false);
        return;
      }
      state.elevatorFloor = state.elevatorFloor === 1 ? 0 : 1;
      state.elevatorTargetY = state.elevatorFloor === 1 ? 4.2 : 0.0;
      state.elevatorMoving = true;
      player.pos.set(-28.0, state.elevatorY + 0.16, 0);
      if (window.AudioEngine) window.AudioEngine.playElevatorBell();
      UIShell.showFeedback(state.elevatorFloor === 1 ? "🛗 A subir para o 1.º Direito" : "🛗 A descer para a Avenida", "info", false);
      return;
    }
    if (p.y > 3.2 && Math.hypot(p.x - (-23.2), p.z - 10.4) < 2.8) {
      window.Rhythm5Lane.open({ mode: "piano", onFinish: res => { if (res.completed) UIShell.showFeedback(`Ensaio concluído (${res.score} pts)`, "ok", false); } });
      return;
    }
    if (p.y > 3.2 && Math.hypot(p.x - (-31.2), p.z - 5.2) < 2.6 && bedroomLampLight) {
      state.bedroomLightOn = !state.bedroomLightOn;
      bedroomLampLight.intensity = state.bedroomLightOn ? 1.35 : 0.0;
      if (window.AudioEngine?.playToggle) window.AudioEngine.playToggle(state.bedroomLightOn);
      UIShell.showFeedback(state.bedroomLightOn ? "💡 Candeeiro aceso" : "💡 Candeeiro apagado", "info", false);
      return;
    }
    if (Math.hypot(p.x - (-36.5), p.z - (-63.0)) < 4.2) {
      window.Rhythm5Lane.open({
        mode: "elecuente", onCrowdChange: c => { state.elecuenteCrowdTarget = c; },
        onFinish: res => {
          if (res.completed) {
            if (state.missionId === 2 && (state.missionPhase === "club_tour_done" || state.missionPhase === "goto_target")) completeCurrentMission();
            else { state.money += 60; UIShell.showFeedback(`Atuação Elecuente: +€60 (${res.score} pts)`, "ok", false); }
          }
        }
      });
      return;
    }
    const m = getActiveMission();
    if (m) {
      if (state.missionPhase === "wait_start" && Math.hypot(p.x - m.startPos.x, p.z - m.startPos.z) < 3.6) {
        startCutscene(m.cutsceneStart, m.startPos, () => { state.missionPhase = "goto_target"; UIShell.showMissionTitleCorner(m.title); UIShell.refreshBriefing(m.id); });
        return;
      }
      if (m.id === 1 && state.missionPhase === "goto_target" && Math.hypot(p.x - m.targetPos.x, p.z - m.targetPos.z) < 4.2) {
        startCutscene(m.cutsceneEnd, m.targetPos, completeCurrentMission);
        return;
      }
    }
    let nearestNpc = null, bestNpcD = 2.9;
    for (const npc of npcs) {
      if (!npc.node.isEnabled()) continue;
      const d = Math.hypot(npc.pos.x - p.x, npc.pos.z - p.z);
      if (d < bestNpcD && Math.abs(p.y) < 1.5) { bestNpcD = d; nearestNpc = npc; }
    }
    if (nearestNpc) {
      nearestNpc.talkPauseTimer = 3.2;
      nearestNpc.node.rotation.y = Math.atan2(p.x - nearestNpc.pos.x, p.z - nearestNpc.pos.z);
      if (window.AudioEngine?.playVoiceBlip) window.AudioEngine.playVoiceBlip(185);
      UIShell.showNpcChatter(nearestNpc.name, window.FrasesFeitas.randomAmbient());
    }
  }

  function isHumanSpotClear(x, z, ignoreVeh = null) {
    const radius = 0.44;
    if (x < -171 || x > 171 || z < -197 || z > 177) return false;
    for (const c of colliders) {
      if (c.maxY <= 0.35 || c.minY > 1.85) continue;
      if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) return false;
    }
    for (const v of vehicles) {
      if (v === ignoreVeh) continue;
      const isTwo = (v.kind === "mota" || v.kind === "bicicleta" || v.kind === "trotinete");
      const halfW = (isTwo ? 0.45 : 1.02) + radius;
      const halfL = (isTwo ? 1.05 : 2.15) + radius;
      const dx = x - v.pos.x, dz = z - v.pos.z;
      const s = Math.sin(-v.yaw), c = Math.cos(-v.yaw);
      const localX = dx * c - dz * s;
      const localZ = dx * s + dz * c;
      if (Math.abs(localX) < halfW && Math.abs(localZ) < halfL) return false;
    }
    return true;
  }

  function handleVehicleToggleF() {
    if (state.cutscene || window.Rhythm5Lane.isActive() || UIShell.isPaused()) return;
    if (state.vehicleMount && (state.vehicleMount.phase === "approach" || state.vehicleMount.phase === "entering" || state.vehicleMount.phase === "exiting")) return;
    if (state.drivingVehicle) {
      const v = state.drivingVehicle;
      const pick = window.PlayerLocomotion.pickClearVehicleSide(v, player.pos, isHumanSpotClear, true);
      if (!pick.ok) {
        UIShell.showFeedback("Saída bloqueada por obstáculos! Afasta o veículo.", "warn", false);
        return;
      }
      v.speed *= 0.25;
      state.vehicleMount = { phase: "exiting", t: 0, approachTime: 0, side: pick.side, vehicle: v, steer: 0, pedalPhase: 0, vState: null };
      if (player.root) player.root.setEnabled(true);
      return;
    }
    let nearest = null, bestD = 4.4;
    for (const v of vehicles) {
      const d = Math.hypot(v.pos.x - player.pos.x, v.pos.z - player.pos.z);
      if (d < bestD && Math.abs(player.pos.y) < 1.5) { bestD = d; nearest = v; }
    }
    if (nearest) {
      const pick = window.PlayerLocomotion.pickClearVehicleSide(nearest, player.pos, isHumanSpotClear, false);
      if (!pick.ok) {
        UIShell.showFeedback("Entrada bloqueada por obstáculos! Tenta pelo outro lado.", "warn", false);
        return;
      }
      if (nearest.ai) nearest.ai = false;
      const distToDoor = Math.hypot(pick.doorWorld.x - player.pos.x, pick.doorWorld.z - player.pos.z);
      state.drivingVehicle = nearest;
      carCamYawOff = 0;
      carCamPitch = 0.20;
      carCamDist = nearest.radius < 1.2 ? 5.2 : 7.6;
      carCamIdleTimer = 0;
      state.vehicleMount = {
        phase: distToDoor > 0.45 ? "approach" : "entering",
        t: 0,
        approachTime: 0,
        side: pick.side,
        vehicle: nearest,
        steer: 0,
        pedalPhase: 0,
        vState: null
      };
      if (player.root) player.root.setEnabled(true);
      document.getElementById("hud-speedo")?.classList.add("visible");
      document.getElementById("speedo-veh").textContent = nearest.name;
      document.getElementById("hud-item-icon").textContent = nearest.kind === "mota" ? "🏍" : nearest.kind === "bicicleta" ? "🚲" : nearest.kind === "trotinete" ? "🛴" : "🚗";
      document.getElementById("hud-item-label").textContent = nearest.kind;
    }
  }

  function triggerPunchCombo() {
    if (!state.started || state.cutscene || state.drivingVehicle || UIShell.isPaused() || window.Rhythm5Lane.isActive()) return;
    if (state.punchCooldown > 0) return;
    state.punchStep = (state.punchStep % 4) + 1;
    state.punchCooldown = 0.28; state.fightTimer = 2.6; state.idleSeconds = 0;
    UIShell.setFightCrosshair(true);
    if (window.AudioEngine) window.AudioEngine.playPunch();
    window.PlayerLocomotion.triggerMeleeLunge(player.loco, state.punchStep);
    const fwdX = Math.sin(player.yaw), fwdZ = Math.cos(player.yaw);
    for (const npc of npcs) {
      const dx = npc.pos.x - player.pos.x, dz = npc.pos.z - player.pos.z, dist = Math.hypot(dx, dz);
      if (dist < 2.4 && (dx * fwdX + dz * fwdZ) / (dist || 1) > 0.2) {
        npc.flinchTimer = 1.6;
      }
    }
  }

  // ---------- FÍSICA & CÂMARA ANTI-CLIPPING BABYLON ----------
  function resolveCollisions(pos, radius) {
    pos.x = Math.max(-172, Math.min(172, pos.x)); pos.z = Math.max(-198, Math.min(178, pos.z));
    for (const c of colliders) {
      if (pos.y + 1.6 < c.minY || pos.y + 0.25 > c.maxY) continue;
      const cx = Math.max(c.minX, Math.min(pos.x, c.maxX)), cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < radius * radius) { const d = Math.sqrt(d2) || 0.001; pos.x = cx + (dx / d) * radius; pos.z = cz + (dz / d) * radius; }
    }
    for (const v of vehicles) {
      if (v === state.drivingVehicle || pos.y > 2.0) continue;
      const dx = pos.x - v.pos.x, dz = pos.z - v.pos.z, minD = radius + v.radius * 0.72, d2 = dx * dx + dz * dz;
      if (d2 < minD * minD) { const d = Math.sqrt(d2) || 0.001; pos.x = v.pos.x + (dx / d) * minD; pos.z = v.pos.z + (dz / d) * minD; }
    }
  }

  function getFloorHeightAt(x, z, currentY) {
    if (x >= -38.2 && x <= -22.0 && z >= 3.6 && z <= 24.2 && currentY >= 2.8) return 4.2;
    if (x >= -25.6 && x <= -22.0 && z >= -4.2 && z <= 4.2 && currentY >= 2.8) return 4.2;
    const rSpiral = Math.hypot(x - (-28.0), z);
    if (rSpiral >= 1.5 && rSpiral <= 3.7 && x <= -24.1 && x >= -32.2 && Math.abs(z) <= 3.9) {
      let ang = Math.atan2(z, x - (-28.0)); if (ang < 0) ang += Math.PI * 2;
      const t = Math.max(0, Math.min(1, (ang - Math.PI * 0.16) / (Math.PI * 1.68)));
      const targetH = t * 4.2;
      if (Math.abs(targetH - currentY) < 1.35) return targetH;
      return currentY > 2.2 ? 4.2 : 0.18;
    }
    if (x <= -35.8 && x >= -41.5 && z >= -69 && z <= -57) return 0.65;
    if (Math.abs(x) >= 11 && Math.abs(x) <= 22) return 0.18;
    return 0.04;
  }

  // Teste exato de segmento contra caixa AABB expandida (evita que a câmara entre em qualquer móvel, parede ou carro!)
  function raySegmentBoxDist(ox, oy, oz, dx, dy, dz, maxT, b, pad) {
    let tMin = 0, tMax = maxT;
    const checkAxis = (o, d, bMin, bMax) => {
      if (Math.abs(d) < 1e-6) return o >= bMin && o <= bMax;
      let t1 = (bMin - o) / d, t2 = (bMax - o) / d;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      return tMin <= tMax;
    };
    if (!checkAxis(ox, dx, b.minX - pad, b.maxX + pad)) return maxT;
    if (!checkAxis(oy, dy, b.minY - pad, b.maxY + pad)) return maxT;
    if (!checkAxis(oz, dz, b.minZ - pad, b.maxZ + pad)) return maxT;
    return tMin > 0.02 ? tMin : maxT;
  }

  function computeSafeCamDistBabylon(pivot, dir, maxLen, ignoreVeh = null) {
    if (maxLen < 0.05) return maxLen;
    let best = maxLen;

    // Camada 1: Feixe de 5 raios (centro + esquerda/direita/cima/baixo) contra paredes, tetos, prédios e mobília
    const up = new BABYLON.Vector3(0, 1, 0);
    const right = BABYLON.Vector3.Cross(dir, up).normalize();
    const camUp = BABYLON.Vector3.Cross(right, dir).normalize();
    const offsets = [[0, 0], [0.26, 0], [-0.26, 0], [0, 0.22], [0, -0.22]];
    for (const [rx, ry] of offsets) {
      const origin = pivot.add(right.scale(rx)).add(camUp.scale(ry));
      const ray = new BABYLON.Ray(origin, dir, best);
      const hit = scene.pickWithRay(ray, m => camBlockMeshes.has(m));
      if (hit && hit.hit && hit.distance < best) {
        best = Math.max(0.55, hit.distance - 0.38);
      }
    }

    // Camada 2: Teste exato contra TODOS os colliders AABB (sofás, piano, mesas, camas, árvores, prédios OSM!)
    const pad = 0.36;
    for (const c of colliders) {
      const t = raySegmentBoxDist(pivot.x, pivot.y, pivot.z, dir.x, dir.y, dir.z, best, c, pad);
      if (t < best) best = Math.max(0.55, t - 0.08);
    }

    // Camada 3: Evitar entrar dentro de carros estacionados/trânsito quando a pé
    for (const v of vehicles) {
      if (v === ignoreVeh) continue;
      const vr = v.radius * 0.85;
      const box = { minX: v.pos.x - vr, maxX: v.pos.x + vr, minY: v.pos.y, maxY: v.pos.y + 1.65, minZ: v.pos.z - vr, maxZ: v.pos.z + vr };
      const t = raySegmentBoxDist(pivot.x, pivot.y, pivot.z, dir.x, dir.y, dir.z, best, box, 0.28);
      if (t < best) best = Math.max(0.55, t - 0.08);
    }

    return best;
  }

  function clampCameraBoundsB(pos, refFloorY, inApt) {
    if (pos.y < refFloorY + 0.35) pos.y = refFloorY + 0.35;
    if (inApt && pos.y > 7.55) pos.y = 7.55;
    return pos;
  }

  function updatePlayerOnFoot(dt, elapsed) {
    if (state.elevatorMoving) {
      const diff = state.elevatorTargetY - state.elevatorY;
      state.elevatorY += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.4);
      if (elevatorNode) elevatorNode.position.y = state.elevatorY;
      player.pos.set(-28.0, state.elevatorY + 0.16, 0);
      if (Math.abs(diff) < 0.05) { state.elevatorY = state.elevatorTargetY; state.elevatorMoving = false; player.pos.set(-25.4, state.elevatorY + 0.16, 0); }
      player.root.position.copyFrom(player.pos);
      return;
    }
    // Locomoção orgânica urbano (SA Swagger + IV Peso/Inércia + V Camadas Esqueléticas)
    const canvasEl = document.getElementById("game-canvas");
    const mouseActive = mouseDragging || (document.pointerLockElement === canvasEl);
    const hasFullRig = !!(player.rig && player.rig.hasBones);
    const res = window.PlayerLocomotion.step(player.loco, {
      keys,
      camYaw,
      grounded: player.grounded,
      stamina: state.stamina,
      dt,
      elapsed,
      allowCrouch: true,
      hasSkeletalWalk: !!player.walkGroup,
      hasFullRig,
      mouseActive
    });

    state.stamina = res.stamina;
    state.idleSeconds = player.loco.idleSeconds;
    player.pos.x += res.dx;
    player.pos.z += res.dz;
    player.yaw = player.loco.yaw;
    if (!mouseActive) {
      camYaw += player.loco.camAutoYawDelta;
      camIdleTimer += dt;
      if (camIdleTimer >= CAM_MAGNET_DELAY) {
        const targetYaw = player.yaw + Math.PI;
        let diff = targetYaw - camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const pull = 1 - Math.exp(-3.4 * dt);
        camYaw += diff * pull;
        camPitch += (0.15 - camPitch) * pull;
      }
    } else {
      camIdleTimer = 0;
    }

    if (res.jumpImpulse > 0) {
      player.velY = res.jumpImpulse;
      player.grounded = false;
      player.jumpLeg = player.loco.jumpLeg;
    }
    player.velY -= 17.5 * dt; player.pos.y += player.velY * dt;
    resolveCollisions(player.pos, 0.42);
    const fy = getFloorHeightAt(player.pos.x, player.pos.z, player.pos.y);
    if (player.pos.y <= fy) { player.pos.y = fy; player.velY = 0; player.grounded = true; }

    // Sincronizar animação esquelética sem congelar a meio do passo (camadas urbano aplicadas em onAfterAnimations!)
    if (player.walkGroup) {
      player.walkGroup.speedRatio = player.loco.animSpeed;
    }
    if (player.armatureNode) {
      player.armatureNode.position.x = 0;
      player.armatureNode.position.z = 0;
    }
    if (player.modelRoot) {
      player.modelRoot.position.set(0, player.loco.bodyOffsetY, 0);
      player.modelRoot.rotation.set(player.loco.bodyPitch, player.loco.bodyYawOffset, player.loco.bodyRoll);
      player.modelRoot.scaling.set(1, player.loco.bodyScaleY, 1);
    }

    if (player.root) { player.root.position.copyFrom(player.pos); player.root.rotation.y = player.yaw; }

    camera.fov += ((res.sprinting ? 1.14 : 1.04) - camera.fov) * dt * 5.2;
    const inApt = player.pos.y >= 3.2 && player.pos.x < -21.8;
    const effDist = inApt ? Math.min(camDist, 2.85) : (camDist + player.loco.camDistExtra);
    const pivotY = player.pos.y + (1.48 - player.loco.crouchAmt * 0.34) + player.loco.camTargetOffY;
    const pivot = new BABYLON.Vector3(
      player.pos.x + (inApt ? player.loco.camTargetOffX * 0.35 : player.loco.camTargetOffX),
      pivotY,
      player.pos.z + (inApt ? player.loco.camTargetOffZ * 0.35 : player.loco.camTargetOffZ)
    );
    const dir = new BABYLON.Vector3(
      Math.sin(camYaw) * Math.cos(camPitch),
      Math.sin(camPitch),
      Math.cos(camYaw) * Math.cos(camPitch)
    ).normalize();
    const safeDist = computeSafeCamDistBabylon(pivot, dir, effDist, null);
    if (safeDist < smoothCamDist) smoothCamDist = safeDist; // Pull-IN imediato -> ZERO atravessamento!
    else smoothCamDist += (safeDist - smoothCamDist) * Math.min(1, dt * 6.5);

    const finalPos = clampCameraBoundsB(pivot.add(dir.scale(smoothCamDist)), fy, inApt);
    camera.position.copyFrom(finalPos);
    camera.setTarget(pivot);
  }

  function updateVehicleLightsB(v, active) {
    if (!v.lights) return;
    const L = v.lights;
    const brake = !!v.braking;
    L.hlMat.emissiveColor = BABYLON.Color3.FromHexString(active ? "#fff4d8" : "#5e5440");
    L.beamMat.alpha = active ? 0.24 : 0.03;
    L.haloMat.alpha = active ? 0.34 : 0.06;
    L.poolMat.alpha = active ? 0.22 : 0.02;
    L.tlMat.emissiveColor = BABYLON.Color3.FromHexString(brake ? "#ff2a3c" : (active ? "#b81e28" : "#3a0a0e"));
  }

  function updateVehicles(dt, elapsed) {
    state.trafficLoopTime = (state.trafficLoopTime + dt) % 1200;
    if (!state.drivingVehicle && carHeadlight) carHeadlight.intensity = 0;
    const canvasEl = document.getElementById("game-canvas");
    const mouseActive = mouseDragging || (document.pointerLockElement === canvasEl);

    for (const v of vehicles) {
      if (v === state.drivingVehicle) {
        if (!state.vehicleMount) state.vehicleMount = { phase: "driving", t: 1, approachTime: 0, side: 1, vehicle: v, steer: 0, pedalPhase: 0, vState: null };
        const vm = state.vehicleMount;
        const spec = window.PlayerLocomotion.getVehicleSeatSpec(v.kind);
        const side = (vm.side === -1) ? -1 : 1;
        let throttle = 0, steerIn = 0, hb = false;

        if (vm.phase === "approach") {
          v.speed *= Math.pow(0.15, dt);
          v.braking = false;
          vm.approachTime = (vm.approachTime || 0) + dt;
          const doorPt = window.PlayerLocomotion.vehicleLocalToWorld(v, spec.doorX * side, 0, spec.doorZ);
          const dx = doorPt.x - player.pos.x, dz = doorPt.z - player.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.36 || vm.approachTime > 1.25) {
            vm.phase = "entering";
            vm.t = 0;
          } else {
            const stepDist = Math.min(dist, 3.8 * dt);
            player.pos.x += (dx / dist) * stepDist;
            player.pos.z += (dz / dist) * stepDist;
            resolveCollisions(player.pos, 0.42);
            const relX = player.pos.x - v.pos.x, relZ = player.pos.z - v.pos.z;
            const cY = Math.cos(-v.yaw), sY = Math.sin(-v.yaw);
            const lx = relX * cY - relZ * sY, lz = relX * sY + relZ * cY;
            const hw = (v.radius < 1.2 ? 0.52 : 1.12), hl = (v.radius < 1.2 ? 1.12 : 2.22);
            if (Math.abs(lx) < hw && Math.abs(lz) < hl) {
              const pushed = window.PlayerLocomotion.vehicleLocalToWorld(v, side * hw, 0, lz);
              player.pos.x = pushed.x; player.pos.z = pushed.z;
            }
            player.pos.y = Math.max(0.04, getFloorHeightAt(player.pos.x, player.pos.z, v.pos.y));
            player.yaw = Math.atan2(dx, dz);
            if (player.walkGroup) player.walkGroup.speedRatio = 1.15;
            if (player.root) { player.root.setEnabled(true); player.root.position.copyFrom(player.pos); player.root.rotation.y = player.yaw; }
            if (player.modelRoot) { player.modelRoot.position.set(0, 0, 0); player.modelRoot.rotation.set(0, 0, 0); player.modelRoot.scaling.set(1, 1, 1); }
          }
          vm.vState = null;
          updateVehicleLightsB(v, false);
        } else {
          if (vm.phase === "entering") {
            vm.t = Math.min(1, vm.t + dt / spec.enterDur);
            v.speed *= Math.pow(0.15, dt);
            v.braking = false;
            if (vm.t >= 1) vm.phase = "driving";
          } else if (vm.phase === "exiting") {
            vm.t = Math.min(1, vm.t + dt / spec.exitDur);
            v.speed *= Math.pow(0.08, dt);
            v.braking = false;
          } else {
            if (keys.KeyW || keys.ArrowUp) throttle += 1;
            if (keys.KeyS || keys.ArrowDown) throttle -= 1;
            if (keys.KeyA || keys.ArrowLeft) steerIn += 1;
            if (keys.KeyD || keys.ArrowRight) steerIn -= 1;
            hb = !!keys.Space;
            v.steer = steerIn;
            v.braking = (throttle < 0 && v.speed > 0.6) || hb;
            if (throttle > 0) v.speed += v.accel * dt;
            else if (throttle < 0) v.speed -= (v.speed > 0.5 ? 21 : 8.5) * dt;
            else v.speed *= Math.pow(0.5, dt);
            if (hb) v.speed *= Math.pow(0.32, dt);
            v.speed = Math.max(-9, Math.min(v.maxSpeed, v.speed));
            const tf = Math.min(1, Math.abs(v.speed) / 4.2) * (v.speed >= 0 ? 1 : -1);
            const dm = hb ? 1.68 : 1.0;
            v.yaw += steerIn * 1.95 * dm * tf * dt;
          }

          vm.steer += (steerIn - vm.steer) * Math.min(1, dt * 10);
          vm.pedalPhase = (vm.pedalPhase + v.speed * dt * 2.6) % (Math.PI * 2);
          const vState = { phase: vm.phase, t: vm.t, kind: v.kind, side, steer: vm.steer, speed: v.speed, pedalPhase: vm.pedalPhase };
          vm.vState = vState;
          const mountPose = window.PlayerLocomotion.computeVehicleMountPose(vState);

          const isTwo = (v.kind === "mota" || v.kind === "bicicleta" || v.kind === "trotinete");
          const rollScale = isTwo ? 0.24 : 0.14;
          v.roll += (-steerIn * Math.min(rollScale, Math.abs(v.speed) * (isTwo ? 0.013 : 0.0072)) * (hb ? 1.68 : 1.0) + mountPose.mountRoll - v.roll) * Math.min(1, dt * 7);
          v.pitch += (-throttle * 0.058 - v.pitch) * Math.min(1, dt * 7);
          v.bodyHolder.rotation.z = v.roll;
          v.bodyHolder.rotation.x = v.pitch;

          v.pos.x += Math.sin(v.yaw) * v.speed * dt;
          v.pos.z += Math.cos(v.yaw) * v.speed * dt;
          const px = v.pos.x, pz = v.pos.z;
          resolveCollisions(v.pos, v.radius * 0.85);
          if (Math.hypot(v.pos.x - px, v.pos.z - pz) > 0.05) v.speed *= -0.25;
          v.root.rotation.y = v.yaw;

          const wPos = window.PlayerLocomotion.vehicleLocalToWorld(v, mountPose.localX, mountPose.localY, mountPose.localZ);
          player.pos.set(wPos.x, wPos.y, wPos.z);
          player.yaw = v.yaw + mountPose.localYaw;
          if (player.walkGroup) player.walkGroup.speedRatio = 0;
          if (player.root) {
            player.root.setEnabled(true);
            player.root.position.set(wPos.x, wPos.y, wPos.z);
            player.root.rotation.y = player.yaw;
          }
          if (player.modelRoot) {
            player.modelRoot.position.set(0, 0, 0);
            player.modelRoot.rotation.set(0, 0, mountPose.leanRoll * 0.35 + v.roll * 0.45);
            player.modelRoot.scaling.set(1, 1, 1);
          }
          updateVehicleLightsB(v, vm.phase === "driving" || (vm.phase === "entering" && vm.t > 0.65));

          if (vm.phase === "exiting" && vm.t >= 1) {
            const exitPt = window.PlayerLocomotion.vehicleLocalToWorld(v, (spec.doorX + 0.28) * side, 0, spec.doorZ);
            player.pos.set(exitPt.x, Math.max(0.06, getFloorHeightAt(exitPt.x, exitPt.z, 0.2)), exitPt.z);
            resolveCollisions(player.pos, 0.44);
            player.yaw = v.yaw - Math.PI * 0.5 * side;
            player.loco.yaw = player.yaw;
            if (player.root) { player.root.setEnabled(true); player.root.position.copyFrom(player.pos); player.root.rotation.y = player.yaw; }
            if (player.modelRoot) { player.modelRoot.position.set(0, 0, 0); player.modelRoot.rotation.set(0, 0, 0); player.modelRoot.scaling.set(1, 1, 1); }
            camYaw = player.yaw + Math.PI;
            camIdleTimer = 0;
            updateVehicleLightsB(v, false);
            state.drivingVehicle = null;
            state.vehicleMount = null;
            if (carHeadlight) carHeadlight.intensity = 0;
            document.getElementById("hud-speedo")?.classList.remove("visible");
            document.getElementById("hud-item-icon").textContent = "✊";
            document.getElementById("hud-item-label").textContent = "Punho";
            continue;
          }
        }

        if (carHeadlight) {
          const isDriven = !vm || vm.phase === "driving";
          carHeadlight.intensity = isDriven ? 1.95 : 0.45;
          const fDist = v.radius < 1.2 ? 1.05 : 2.05;
          carHeadlight.position.set(v.pos.x + Math.sin(v.yaw) * fDist, v.pos.y + 0.86, v.pos.z + Math.cos(v.yaw) * fDist);
          carHeadlight.direction.set(Math.sin(v.yaw), -0.14 - v.pitch * 0.6, Math.cos(v.yaw)).normalize();
        }
        const kmh = Math.abs(v.speed) * 3.6;
        const se = document.getElementById("speedo-val"); if (se) se.textContent = `${Math.round(kmh)} km/h`;
        camera.fov += ((1.06 + Math.min(0.30, kmh * 0.0030)) - camera.fov) * dt * 4.5;

        // Câmara livre 360° dentro/à volta do carro + íman quase instantâneo ao largar o rato (0.18s)!
        if (!mouseActive) {
          carCamIdleTimer += dt;
          if (carCamIdleTimer >= CAR_CAM_MAGNET_DELAY) {
            let diff = -carCamYawOff;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const pull = 1 - Math.exp(-11.0 * dt);
            carCamYawOff += diff * pull;
            carCamPitch += (0.20 - carCamPitch) * pull;
          }
        } else {
          carCamIdleTimer = 0;
        }

        const orbitYaw = v.yaw + Math.PI + carCamYawOff;
        const carPivot = new BABYLON.Vector3(v.pos.x, v.pos.y + (v.radius < 1.2 ? 1.25 : 1.45), v.pos.z);
        const carDir = new BABYLON.Vector3(
          Math.sin(orbitYaw) * Math.cos(carCamPitch),
          Math.sin(carCamPitch),
          Math.cos(orbitYaw) * Math.cos(carCamPitch)
        ).normalize();
        const safeCarDist = computeSafeCamDistBabylon(carPivot, carDir, carCamDist, v);
        if (safeCarDist < smoothCarCamDist) smoothCarCamDist = safeCarDist;
        else smoothCarCamDist += (safeCarDist - smoothCarCamDist) * Math.min(1, dt * 6.5);
        const carCamPos = clampCameraBoundsB(carPivot.add(carDir.scale(smoothCarCamDist)), 0.04, false);
        camera.position.copyFrom(carCamPos);
        const lookAhead = Math.max(0, Math.cos(carCamYawOff)) * 2.6;
        camera.setTarget(new BABYLON.Vector3(v.pos.x + Math.sin(v.yaw) * lookAhead, v.pos.y + 1.15, v.pos.z + Math.cos(v.yaw) * lookAhead));
      } else if (v.ai) {
        let blocked = false;
        const lookZ = v.pos.z + v.dirZ * 6.5;
        if (Math.hypot(player.pos.x - v.pos.x, player.pos.z - lookZ) < 4.5 && player.pos.y < 2) {
          blocked = true;
          if (v.honkCooldown <= 0) {
            v.honkCooldown = 4.0;
            if (window.AudioEngine) window.AudioEngine.playHorn(v.kind);
          }
        }
        for (const o of vehicles) {
          if (o === v) continue;
          if (Math.abs(o.pos.x - v.pos.x) < 2.2) { const ah = (o.pos.z - v.pos.z) * v.dirZ; if (ah > 0 && ah < 8.5) blocked = true; }
        }
        if (v.honkCooldown > 0) v.honkCooldown -= dt;
        v.braking = blocked;
        v.speed += ((blocked ? 0 : v.cruiseSpeed) - v.speed) * Math.min(1, dt * 4.5);
        v.pos.z += v.dirZ * v.speed * dt;
        if (v.pos.z > 160 && v.dirZ > 0) v.pos.z = -170;
        if (v.pos.z < -170 && v.dirZ < 0) v.pos.z = 160;
        v.root.rotation.y = v.yaw;
        updateVehicleLightsB(v, true);
      } else {
        updateVehicleLightsB(v, false);
      }
    }
  }

  function updateNPCs(dt, elapsed) {
    for (const npc of npcs) {
      const dist = Math.hypot(npc.pos.x - player.pos.x, npc.pos.z - player.pos.z);
      npc.activeAI = dist <= state.npcRadius;
      npc.node.setEnabled(dist <= state.lodDistance);
      if (!npc.activeAI) continue;
      if (npc.flinchTimer > 0) {
        npc.flinchTimer -= dt;
        if (npc.walkGroup) npc.walkGroup.speedRatio = 0;
        npc.model.rotation.z = Math.sin(elapsed * 22) * 0.14;
      } else if (npc.talkPauseTimer > 0) {
        npc.talkPauseTimer -= dt;
        npc.model.rotation.z = 0;
        if (npc.walkGroup) npc.walkGroup.speedRatio = 0;
      } else {
        npc.model.rotation.z = 0;
        npc.pos.z += npc.dir * npc.speed * dt;
        if (npc.pos.z > 95) npc.dir = -1;
        if (npc.pos.z < -125) npc.dir = 1;
        npc.node.rotation.y = npc.dir > 0 ? 0 : Math.PI;
        if (npc.walkGroup) npc.walkGroup.speedRatio = 1.0;
        else npc.model.position.y = Math.abs(Math.sin(elapsed * 7 + npc.phase)) * 0.05;
      }
    }
    clubDancers.forEach((d, idx) => {
      const want = idx < state.elecuenteCrowdTarget;
      const tx = want ? d.homeX : -20.5, tz = want ? d.homeZ : -63.0;
      const dx = tx - d.node.position.x, dz = tz - d.node.position.z, dist = Math.hypot(dx, dz);
      if (dist > 0.35) {
        d.node.setEnabled(true);
        d.node.position.x += (dx / dist) * 2.2 * dt; d.node.position.z += (dz / dist) * 2.2 * dt;
        d.node.rotation.y = Math.atan2(dx, dz);
        if (d.walkGroup) d.walkGroup.speedRatio = 1.0;
      } else {
        d.node.setEnabled(want);
        if (want) {
          d.node.rotation.y = -Math.PI * 0.5;
          if (d.walkGroup) d.walkGroup.speedRatio = 0.65;
          d.model.position.y = Math.abs(Math.sin(elapsed * 5.2 + d.phase)) * 0.08;
        }
      }
    });
  }

  function updateEnvironment(dt, elapsed) {
    const inApt = player.pos.y >= 3.2 && player.pos.x < -21.8 && player.pos.z > 3.2;
    const inMB = player.pos.x > 22.0 && player.pos.x < 38.2 && player.pos.z > -26.2 && player.pos.z < -7.8;
    const inEL = player.pos.x < -22.0 && player.pos.x > -42.2 && player.pos.z > -76.2 && player.pos.z < -49.8;
    const inG = player.pos.x > 22.0 && player.pos.x < 42.2 && player.pos.z > -112.2 && player.pos.z < -91.8;
    const indoors = inApt || inMB || inEL || inG;

    hemiLight.intensity += (Math.max(0.03, (indoors ? 0.04 : 0.28) + state.ambientBoost) - hemiLight.intensity) * Math.min(1, dt * 5);
    moonLight.intensity += (Math.max(0.0, (indoors ? 0.01 : 0.30) + state.ambientBoost * 0.5) - moonLight.intensity) * Math.min(1, dt * 5);

    // Atualizar o pool fixo de 4 PointLights com os 4 pontos luminosos mais próximos (ZERO recompilação de shaders!)
    if (lightPool.length === 4 && lightFixtures.length > 0) {
      const activeFix = lightFixtures
        .filter(f => f.intensity > 0.01)
        .map(f => ({ f, d2: (f.x - player.pos.x) ** 2 + (f.y - player.pos.y) ** 2 + (f.z - player.pos.z) ** 2 }))
        .sort((a, b) => a.d2 - b.d2);
      for (let i = 0; i < 4; i++) {
        const pl = lightPool[i];
        if (i < activeFix.length && activeFix[i].d2 < 48 * 48) {
          const fx = activeFix[i].f;
          pl.position.set(fx.x, fx.y, fx.z);
          pl.diffuse.copyFrom(fx.color);
          pl.intensity = fx.intensity;
          pl.range = fx.range;
        } else {
          pl.intensity = 0;
        }
      }
    }

    const zEl = document.getElementById("hud-zone");
    if (zEl) {
      zEl.textContent = inApt ? "1.º Direito · Prédio Saldanha"
        : inMB ? "Bar «Music Box»"
        : inEL ? "Discoteca «Elecuente»"
        : inG ? "Garagem do Videoclip"
        : (player.pos.x > 64 && player.pos.z > 46 && player.pos.z < 98) ? "Parque de Testes · Saldanha"
        : Math.hypot(player.pos.x, player.pos.z - 72) < 28 ? "Praça Duque de Saldanha"
        : "Avenida da República · Saldanha";
    }

    if (ceilingFanNode) ceilingFanNode.rotation.y += dt * 3.4;
    const bass = window.AudioEngine ? window.AudioEngine.getBassLevel() : 0;
    clubSpotlights.forEach((fx, i) => {
      fx.intensity = 1.6 + bass * 3.8 + Math.sin(elapsed * 4 + i * 2.1) * 0.35;
      fx.z = -63 + Math.sin(elapsed * (1.2 + i * 0.4) + i) * 7.5;
    });

    if (garageDoorMesh) {
      const ref = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
      const dg = Math.hypot(ref.x - 22.5, ref.z - (-102.0));
      const wantOpen = dg < 11.5 || inG;
      if (wantOpen !== state.garageWasOpen) { state.garageWasOpen = wantOpen; if (window.AudioEngine && dg < 22) window.AudioEngine.playDoorMotor(); }
      state.garageOpenAmt += ((wantOpen ? 1 : 0) - state.garageOpenAmt) * Math.min(1, dt * 3.2);
      garageDoorMesh.position.y = 1.92 + state.garageOpenAmt * 3.45;
    }

    if (waterMesh) waterMesh.position.y = -2.2 + Math.sin(elapsed * 1.1) * 0.08;

    const m = getActiveMission();
    if (blueCylinderMarker) {
      const showCyl = !!(m && state.missionPhase === "wait_start");
      blueCylinderMarker.setEnabled(showCyl);
      if (showCyl) {
        blueCylinderMarker.position.set(m.startPos.x, 0.95, m.startPos.z);
        const pulse = 1.0 + Math.sin(elapsed * 3.2) * 0.16;
        blueCylinderMarker.scaling.set(pulse, 1.0 + Math.sin(elapsed * 2.4) * 0.08, pulse);
      }
    }
    redArrows.forEach((a, i) => { a.rotation.y = elapsed * 2.6 + i; a.position.y = a.metadata.baseY + Math.sin(elapsed * 3.5 + i) * 0.14; });
    signifierRings.forEach((ring, i) => {
      const m = ring.metadata;
      const dist = Math.hypot(player.pos.x - m.baseX, player.pos.z - m.baseZ) + Math.abs(player.pos.y - m.baseY) * 1.4;
      const near = Math.max(0, 1 - dist / 8.5);
      const pulse = 1.0 + Math.sin(elapsed * (2.6 + near * 2.0) + i) * (0.06 + near * 0.08);
      ring.scaling.set(pulse, 1, pulse);
      m.mat.alpha = 0.20 + near * 0.55;
    });

    if (m && !state.cutscene && !window.Rhythm5Lane.isActive()) {
      if (m.id === 2 && state.missionPhase === "goto_target" && Math.hypot(player.pos.x - m.clubDoorPos.x, player.pos.z - m.clubDoorPos.z) < 4.8) {
        state.missionPhase = "club_tour_done"; startCutscene(m.cutsceneTour, m.clubDoorPos, () => {});
      }
      if (m.id === 3 && state.missionPhase === "goto_target" && state.drivingVehicle) {
        const v = state.drivingVehicle;
        if (Math.hypot(v.pos.x - m.targetPos.x, v.pos.z - m.targetPos.z) < 4.5 && Math.abs(v.speed) < 5.5) {
          v.speed = 0; startCutscene(m.cutsceneEnd, m.targetPos, completeCurrentMission);
        }
      }
    }
    for (const bm of osmMeshes) {
      const d = Math.hypot(bm.position.x - player.pos.x, bm.position.z - player.pos.z);
      bm.setEnabled(d <= state.lodDistance + 75);
    }
  }

  function updatePrompts() {
    if (!state.started || state.cutscene || window.Rhythm5Lane.isActive() || UIShell.isPaused()) { UIShell.setPrompt(""); return; }
    if (state.drivingVehicle) { UIShell.setPrompt("[W/S] Acelerar · [A/D] Virar · [Espaço] Drift · [H] Buzina · [F] Sair"); return; }
    const p = player.pos;
    if (Math.hypot(p.x - (-28.0), p.z) < 3.4 && p.y < 6.5) {
      UIShell.setPrompt(state.elevatorFloor === 1 ? "[E] Descer Elevador Central para a Rua (R/C)" : "[E] Subir Elevador Central para o 1.º Direito"); return;
    }
    if (p.y > 3.2 && Math.hypot(p.x - (-23.2), p.z - 10.4) < 2.8) { UIShell.setPrompt("[E] Treinar no Piano Vertical (5 Pistas)"); return; }
    if (p.y > 3.2 && Math.hypot(p.x - (-31.2), p.z - 5.2) < 2.6) { UIShell.setPrompt("[E] Ligar / Desligar Candeeiro do Quarto 1"); return; }
    if (Math.hypot(p.x - (-36.5), p.z - (-63.0)) < 4.2) { UIShell.setPrompt("[E] Subir ao Palco DJ da Elecuente (Atuação 5 Pistas)"); return; }
    const m = getActiveMission();
    if (m && state.missionPhase === "wait_start" && Math.hypot(p.x - m.startPos.x, p.z - m.startPos.z) < 3.6) { UIShell.setPrompt(`[E] Falar com ${m.startNpcName} — Iniciar Missão ${m.id}`); return; }
    if (m && m.id === 1 && state.missionPhase === "goto_target" && Math.hypot(p.x - m.targetPos.x, p.z - m.targetPos.z) < 4.2) { UIShell.setPrompt("[E] Falar com o Gerente do Bar «Music Box»"); return; }
    for (const v of vehicles) { if (Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 3.8 && Math.abs(p.y) < 1.5) { UIShell.setPrompt(`[F] Entrar em ${v.name}`); return; } }
    for (const npc of npcs) { if (npc.node.isEnabled() && Math.hypot(npc.pos.x - p.x, npc.pos.z - p.z) < 2.9 && Math.abs(p.y) < 1.5) { UIShell.setPrompt(`[E] Falar com ${npc.name}`); return; } }
    UIShell.setPrompt("");
  }

  // ---------- MINI-BLENDER RAYCAST + ADAPTER IA ----------
  function serializeEd(rec) {
    return {
      id: rec.id, name: rec.name, type: rec.type,
      x: rec.node.position.x, y: rec.node.position.y, z: rec.node.position.z,
      sx: rec.node.scaling.x, sy: rec.node.scaling.y, sz: rec.node.scaling.z, color: rec.colorHex
    };
  }

  function buildEditorAdapter() {
    return {
      updateSelected(patch) {
        if (!selectedEditable) return null;
        const n = selectedEditable.node;
        n.position.set(patch.x, patch.y, patch.z); n.scaling.set(patch.sx, patch.sy, patch.sz);
        if (patch.color && patch.color !== selectedEditable.colorHex) {
          selectedEditable.colorHex = patch.color;
          const col = BABYLON.Color3.FromHexString(patch.color);
          const meshes = n.getChildMeshes ? [n, ...n.getChildMeshes()] : [n];
          meshes.forEach(m => { if (m.material) { m.material = m.material.clone("t_" + (nextEditId++)); if (m.material.diffuseColor) m.material.diffuseColor = col; if (m.material.albedoColor) m.material.albedoColor = col; } });
        }
        return serializeEd(selectedEditable);
      },
      restoreObject(id, snap) { const rec = editableObjects.find(r => r.id === id); if (!rec) return null; selectedEditable = rec; return this.updateSelected(snap); },
      deleteObject(id) { const idx = editableObjects.findIndex(r => r.id === id); if (idx === -1) return; editableObjects[idx].node.dispose(); editableObjects.splice(idx, 1); selectedEditable = null; },
      spawnAsset(kind) {
        const fwd = camera.getForwardRay(1).direction;
        const sx = player.pos.x + fwd.x * 5.2, sz = player.pos.z + fwd.z * 5.2, sy = player.pos.y;
        let rec = null;
        if (["monza", "taxi", "mota", "trotinete", "bicicleta"].includes(kind)) {
          createVehicleEntity({ kind, name: `Novo ${kind}`, x: sx, z: sz, yaw: player.yaw, ai: false, colorHex: kind === "trotinete" ? "#2dd4bf" : "#f2b705" });
          rec = editableObjects[editableObjects.length - 1];
        } else if (kind === "holofote" || kind === "candeeiro") {
          const g = new BABYLON.TransformNode("spL_" + (nextEditId++), scene); g.position.set(sx, sy, sz);
          const p = BABYLON.MeshBuilder.CreateCylinder("pl", { diameter: 0.2, height: 4.2 }, scene); p.position.y = 2.1; p.material = getColorMat("#22262e"); p.parent = g;
          addLightFixture(sx, sy + 4.2, sz, kind === "holofote" ? "#ffffff" : "#ffaa44", 2.0, 22, "editor");
          rec = registerEditable(g, kind === "holofote" ? "Holofote Estúdio" : "Candeeiro Sódio", "luz", "#ffaa44");
        } else {
          const hex = kind === "arvore" ? "#2f6b3c" : kind === "banco" ? "#7c5334" : "#a62626";
          makeBox(1.5, kind === "arvore" ? 3.2 : 0.9, 0.9, getColorMat(hex), sx, sy + 0.5, sz, false, `Novo ${kind}`);
          rec = editableObjects[editableObjects.length - 1];
        }
        selectedEditable = rec;
        return serializeEd(rec);
      },
      teleport(dest) {
        const spots = { casa: { x: -25.4, y: 4.2, z: 7.6 }, musicbox: { x: 19.5, y: 0.18, z: -17.0 }, elecuente: { x: -19.5, y: 0.18, z: -63.0 }, garagem: { x: 18.0, y: 0.18, z: -102.0 }, rotunda: { x: 0.0, y: 0.18, z: 48.0 }, testes: { x: 73.0, y: 0.18, z: 72.0, yaw: Math.PI / 2, camYaw: -Math.PI / 2 } };
        const sp = spots[dest]; if (!sp) return;
        if (state.drivingVehicle) {
          updateVehicleLightsB(state.drivingVehicle, false);
          state.drivingVehicle = null;
          state.vehicleMount = null;
          if (carHeadlight) carHeadlight.intensity = 0;
          if (player.root) player.root.setEnabled(true);
          document.getElementById("hud-speedo")?.classList.remove("visible");
          document.getElementById("hud-item-icon").textContent = "✊";
          document.getElementById("hud-item-label").textContent = "Punho";
        }
        player.pos.set(sp.x, sp.y, sp.z); player.velY = 0;
        if (sp.yaw !== undefined) { player.yaw = sp.yaw; player.loco.yaw = sp.yaw; }
        player.loco.vx = 0; player.loco.vz = 0; player.loco.speed = 0;
        if (sp.camYaw !== undefined) camYaw = sp.camYaw;
        state.elevatorFloor = sp.y > 2 ? 1 : 0; state.elevatorY = sp.y > 2 ? 4.2 : 0;
      },
      adjustLighting(delta) { state.ambientBoost = Math.max(-0.16, Math.min(0.45, state.ambientBoost + delta)); },
      exportCustomizations() { return { version: "B-BabylonJS-Saldanha", exportedAt: new Date().toISOString(), objects: editableObjects.slice(-40).map(serializeEd) }; }
    };
  }

  // ---------- INIT BABYLON.JS (CORRIGIDO: HemisphericLight!) ----------
  async function init() {
    window.LoadingScreen?.mount({ totalSteps: 10, subtitle: "Saldanha · Noite Húmida" });
    UIShell.mount({
      version: "B",
      engineLabel: "Babylon.js · Saldanha Noite Húmida (GlowLayer 3D)",
      onStoryStart: (storyId) => {
        const p = window.MissionsData.PROTAGONISTS.find(x => x.id === storyId) || window.MissionsData.PROTAGONISTS[0];
        state.protagonist = p;
        state.started = true;
        spawnPlayer(p);
        UIShell.refreshBriefing(state.missionId);
      },
      onGraphicsChange: (cfg) => {
        state.lodDistance = cfg.lod; state.npcRadius = cfg.npcRadius;
        if (engine) engine.setHardwareScalingLevel(1 / cfg.res);
        if (scene) scene.fogDensity = Math.max(0.0022, 0.85 / cfg.lod);
      }
    });

    // Criar Babylon WebGL + Casa 1.º Direito SINCRONAMENTE antes de qualquer await (evita corrida na web!)
    window.FiltersSystem.loadSaved("noite_azul_humida");
    UIShell.syncFilterUI();

    const canvas = document.getElementById("game-canvas");
    try {
      engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true, powerPreference: "default" });
    } catch (_) {
      try {
        engine = new BABYLON.Engine(canvas, false, { preserveDrawingBuffer: false, stencil: false, powerPreference: "low-power" });
      } catch (e2) {
        UIShell.setLoading("Erro WebGL no browser — fecha outros separadores 3D e recarrega (F5).");
        console.error("Babylon WebGL init falhou:", e2);
        return;
      }
    }
    engine.setHardwareScalingLevel(1 / Math.min(1.5, window.devicePixelRatio || 1));
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      UIShell.setLoading("A recuperar placa gráfica (WebGL)... aguarda 1s ou recarrega [F5].");
    }, false);
    canvas.addEventListener("webglcontextrestored", () => {
      UIShell.setLoading(null);
      engine?.resize();
    }, false);

    // Carregar playlist em paralelo sem bloquear o arranque da casa!
    window.AudioEngine.loadPlaylist().catch(() => {});
    scene = new BABYLON.Scene(engine);
    scene.useRightHandedSystem = true;
    // Camadas esqueléticas procedurais urbano (repor antes das animações -> aplicar logo após o AnimationGroup!)
    scene.onBeforeAnimationsObservable.add(() => {
      if (player.rig && window.PlayerLocomotion) window.PlayerLocomotion.resetRigBabylon(player.rig);
    });
    scene.onAfterAnimationsObservable.add(() => {
      if (!player.rig || !window.PlayerLocomotion || !state.started) return;
      if (state.drivingVehicle && state.vehicleMount && state.vehicleMount.phase !== "approach" && state.vehicleMount.vState) {
        window.PlayerLocomotion.applyVehiclePoseBabylon(player.rig, state.vehicleMount.vState, BABYLON);
      } else {
        window.PlayerLocomotion.applyProceduralRigBabylon(player.rig, player.loco, BABYLON);
      }
    });
    scene.clearColor = new BABYLON.Color4(0.03, 0.045, 0.075, 1.0);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = new BABYLON.Color3(0.045, 0.06, 0.095);
    scene.fogDensity = 0.0046;

    glowLayer = new BABYLON.GlowLayer("glow", scene, { blurKernelSize: 32 });
    glowLayer.intensity = 0.45;

    camera = new BABYLON.FreeCamera("cam", new BABYLON.Vector3(0, 14, -40), scene);
    camera.minZ = 0.15; camera.maxZ = 560; camera.fov = 1.04;

    // CORRIGIDO: HemisphericLight (nome oficial da API Babylon.js!)
    hemiLight = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.diffuse = BABYLON.Color3.FromHexString("#6a84b8");
    hemiLight.groundColor = BABYLON.Color3.FromHexString("#1c222e");
    hemiLight.intensity = 0.28;

    moonLight = new BABYLON.DirectionalLight("moon", new BABYLON.Vector3(-0.4, -0.85, 0.35), scene);
    moonLight.diffuse = BABYLON.Color3.FromHexString("#b8cff5");
    moonLight.intensity = 0.30;

    carHeadlight = new BABYLON.SpotLight("carHL", new BABYLON.Vector3(0, 1, 0), new BABYLON.Vector3(0, -0.1, 1), Math.PI / 2.4, 5.0, scene);
    carHeadlight.diffuse = BABYLON.Color3.FromHexString("#fff1d0");
    carHeadlight.intensity = 0; carHeadlight.range = 48;

    // Pool fixo de 4 PointLights reutilizáveis (total = 7 luzes na cena inteira -> 100% compatível WebGL + 60 FPS!)
    for (let i = 0; i < 4; i++) {
      const pl = new BABYLON.PointLight("poolL_" + i, new BABYLON.Vector3(0, 10, 0), scene);
      pl.intensity = 0;
      pl.range = 20;
      lightPool.push(pl);
    }

    buildSkyAndPeninsula();
    buildPredioSaldanha();
    buildCityVenues();
    buildStreetSignsAndGraffiti();
    createBlueMissionCylinder();

    const osmPromise = loadSaldanhaOSM();
    const modelsPromise = preloadAllRealModels();
    Promise.all([osmPromise, modelsPromise]).finally(() => {
      window.LoadingScreen?.finish();
    });

    window.EditorAICore.init(buildEditorAdapter());
    setupInputs(canvas);

    let lastTs = performance.now(), fpsFrames = 0, fpsAcc = 0;
    engine.runRenderLoop(() => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const elapsed = now * 0.001;

      fpsFrames++; fpsAcc += dt;
      if (fpsAcc >= 0.6) {
        const el = document.getElementById("hud-fps");
        if (el) el.textContent = `${Math.round(fpsFrames / fpsAcc)} FPS`;
        fpsFrames = 0; fpsAcc = 0;
      }

      if (!state.started) {
        camera.position.set(Math.sin(elapsed * 0.12) * 42, 16, -24 + Math.cos(elapsed * 0.12) * 46);
        camera.setTarget(new BABYLON.Vector3(0, 4, -26));
        scene.render();
        return;
      }

      if (!UIShell.isPaused() || UIShell.isLiveEditor()) {
        if (state.cutscene) {
          updateCutscene(dt);
        } else if (!window.Rhythm5Lane.isActive()) {
          if (!UIShell.isLiveEditor()) {
            if (!state.drivingVehicle) updatePlayerOnFoot(dt, elapsed);
            updateVehicles(dt, elapsed);
          }
          updateNPCs(dt, elapsed);
        }
        updateEnvironment(dt, elapsed);
        updatePrompts();

        if (state.punchCooldown > 0) state.punchCooldown -= dt;
        if (state.fightTimer > 0) {
          state.fightTimer -= dt;
          if (state.fightTimer <= 0) UIShell.setFightCrosshair(false);
        }

        state.gameMinutes = (state.gameMinutes + dt * 0.8) % (24 * 60);
        const clk = document.getElementById("hud-clock");
        if (clk) clk.textContent = `${String(Math.floor(state.gameMinutes / 60)).padStart(2, "0")}:${String(Math.floor(state.gameMinutes % 60)).padStart(2, "0")}`;
        const mon = document.getElementById("hud-money");
        if (mon) mon.textContent = "€" + String(state.money).padStart(9, "0");
        const hf = document.getElementById("hud-health-fill"); if (hf) hf.style.width = `${state.health}%`;
        const sf = document.getElementById("hud-stamina-fill"); if (sf) sf.style.width = `${state.stamina}%`;
        if (UIShell.setStaminaLow) UIShell.setStaminaLow(state.stamina < 22);
        if (UIShell.setPostureState) UIShell.setPostureState(state.drivingVehicle ? "drive" : (player.loco?.crouching ? "crouch" : "foot"));

        const isActiveDriving = state.drivingVehicle && (!state.vehicleMount || state.vehicleMount.phase === "driving");
        if (window.AudioEngine) window.AudioEngine.updateSpatial(player.pos, isActiveDriving ? state.drivingVehicle.speed : null, isActiveDriving ? state.drivingVehicle.kind : null);
        UIShell.drawRadar(player.pos, state.drivingVehicle ? (state.drivingVehicle.yaw + Math.PI) : camYaw, getRadarTarget(), vehicles.map(v => ({ x: v.pos.x, z: v.pos.z })));
      }
      scene.render();
    });
  }

  function setupInputs(canvas) {
    const syncViewportSize = () => engine?.resize();
    window.addEventListener("resize", syncViewportSize);
    if (window.ResizeObserver) {
      new ResizeObserver(syncViewportSize).observe(canvas);
    }
    syncViewportSize();
    const setKeyFlag = (e, down) => {
      keys[e.code] = down;
      const k = (e.key || "").toLowerCase();
      if (k === "w") keys.KeyW = down;
      else if (k === "s") keys.KeyS = down;
      else if (k === "a") keys.KeyA = down;
      else if (k === "d") keys.KeyD = down;
    };
    window.addEventListener("blur", () => { Object.keys(keys).forEach(k => { keys[k] = false; }); });
    window.addEventListener("keydown", (e) => {
      if (document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
      setKeyFlag(e, true);
      if (window.Rhythm5Lane.isActive()) { if (window.Rhythm5Lane.handleKeyDown(e.code)) e.preventDefault(); return; }
      if (state.cutscene && (e.code === "Enter" || e.code === "Space")) { e.preventDefault(); endCutscene(); return; }
      if (e.code === "Escape" && state.started) { UIShell.setPause(!UIShell.isPaused()); return; }
      if (e.code === "F10" && state.started) { e.preventDefault(); UIShell.setPause(!UIShell.isPaused() || !UIShell.isLiveEditor(), "editor", true); return; }
      if (e.code === "KeyM" && state.started && !UIShell.isPaused()) { UIShell.setPause(true, "musicas", false); return; }
      if (e.code === "KeyE") handleInteractE();
      if (e.code === "KeyF") handleVehicleToggleF();
      if (e.code === "KeyC" && !e.repeat && state.started && !state.drivingVehicle && !UIShell.isPaused()) {
        window.PlayerLocomotion.toggleCrouch(player.loco);
        const cr = !!(player.loco && player.loco.crouching);
        if (window.AudioEngine?.playToggle) window.AudioEngine.playToggle(cr);
        UIShell.showFeedback(cr ? "Modo Furtivo (Agachado)" : "De Pé", "info", false);
      }
      if (e.code === "KeyH" && state.drivingVehicle && window.AudioEngine) window.AudioEngine.playHorn(state.drivingVehicle.kind);
    });
    window.addEventListener("keyup", (e) => { setKeyFlag(e, false); });
    document.getElementById("cutscene-skip-btn")?.addEventListener("click", endCutscene);

    canvas.addEventListener("mousedown", (e) => {
      if (UIShell.isLiveEditor()) {
        const rect = canvas.getBoundingClientRect();
        const pick = scene.pick(e.clientX - rect.left, e.clientY - rect.top);
        if (pick?.hit && pick.pickedMesh?.metadata?.editableId) {
          const rec = editableObjects.find(r => r.id === pick.pickedMesh.metadata.editableId);
          if (rec) { selectedEditable = rec; window.EditorAICore.syncSelectionUI(serializeEd(rec)); }
        }
        return;
      }
      if (!state.started || UIShell.isPaused() || state.cutscene || window.Rhythm5Lane.isActive()) return;
      if (e.button === 0) {
        if (!state.drivingVehicle) {
          triggerPunchCombo();
        } else {
          mouseDragging = true; lastMouseX = e.clientX; lastMouseY = e.clientY;
          carCamIdleTimer = 0;
        }
        if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
      } else if (e.button === 2) {
        mouseDragging = true; lastMouseX = e.clientX; lastMouseY = e.clientY;
        if (state.drivingVehicle) carCamIdleTimer = 0; else camIdleTimer = 0;
      }
    });
    window.addEventListener("mouseup", () => { mouseDragging = false; });
    window.addEventListener("mousemove", (e) => {
      if (!state.started || UIShell.isPaused() || state.cutscene) return;
      const locked = (document.pointerLockElement === canvas);
      if (!locked && !mouseDragging) return;
      const dx = locked ? e.movementX : (e.clientX - lastMouseX);
      const dy = locked ? e.movementY : (e.clientY - lastMouseY);
      if (!locked) { lastMouseX = e.clientX; lastMouseY = e.clientY; }
      const sensX = locked ? 0.0028 : 0.004;
      const sensY = locked ? 0.0022 : 0.003;
      if (state.drivingVehicle) {
        carCamYawOff -= dx * sensX;
        carCamPitch = Math.max(-0.08, Math.min(0.72, carCamPitch + dy * sensY));
        carCamIdleTimer = 0;
      } else {
        camYaw -= dx * sensX;
        camPitch = Math.max(-0.18, Math.min(0.75, camPitch + dy * sensY));
        camIdleTimer = 0;
      }
    });
    canvas.addEventListener("wheel", (e) => {
      if (state.drivingVehicle) {
        carCamDist = Math.max(3.4, Math.min(11.5, carCamDist + Math.sign(e.deltaY) * 0.5));
        carCamIdleTimer = 0;
      } else {
        camDist = Math.max(2.2, Math.min(9.5, camDist + Math.sign(e.deltaY) * 0.45));
      }
    }, { passive: true });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  window.addEventListener("DOMContentLoaded", init);
})();
