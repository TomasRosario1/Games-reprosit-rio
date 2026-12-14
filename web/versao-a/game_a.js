/* ============================================================================
   ÁLBUM EXPERIMENTAL — MOTOR 3D EXCLUSIVO PINK STREET / CAIS DO SODRÉ, LISBOA
   - Mapa 100% dedicado à zona real da Pink Street (Rua Nova do Carvalho),
     Rua do Alecrim, Rua de São Paulo, Praça do Duque da Terceira, Av. 24 de
     Julho e frente ribeirinha do Cais do Sodré / Rio Tejo.
   - Personagens 3D Reais:
       • Protagonista Nero Dancho (locomoção orgânica + condução 3D)
       • Todos os 20 modelos humanos lisboetas reais (person_00..19.glb) com
         6 estilos urbanos e animações esqueléticas nativas (idle/walk/talk/flinch/dance)!
   - Frota 100% Carros 3D Reais & Esculpidos (9 Classes de Passageiros):
       • Monza SL/E 84, Táxi de Lisboa (Preto & Verde), Sedan, Hatchback,
         Compacto, Carrinha Familiar, SUV, Pickup e Polícia Municipal PSP
       • Física de derrapagem com marcas de pneu, fumo, colisão progressiva com
         queda de peças, cabeça 100% dentro da cabine e atropelamento realista!
   - Todos os espaços e missões da história integrados na Pink Street:
       • Prédio da Pink Street (1.º Direito T7 c/ Piano, Elevador & Escada Caracol)
       • Bar «Music Box» + Esplanada (Missão 1)
       • Discoteca «Elecuente» com público dinâmico (Missão 2)
       • Garagem do Videoclip com portão automático (Missão 3)
       • Pensão Amor + Tasca do Cais (interiores visitáveis) + bares reais OSM
   ============================================================================ */
(() => {
  "use strict";

  const TEX_BASE = "../assets/textures/";
  const PBR_BASE = "../assets/textures/pbr/";
  const BASE_CHAR_DIR = "../assets/characters/base/";
  const HUMAN_CHAR_DIR = "../assets/characters/";
  const VEH_BASE = "../assets/vehicles/";

  // Catálogo real das 20 personagens lisboetas (web/assets/characters/person_00..19.glb)
  const HUMAN_CATALOG = [
    { id: 0,  gender: "m", style: "Beto",        label: "Camisa e Malha",    height: 1.83 },
    { id: 1,  gender: "m", style: "Alternativo", label: "Casaco Comprido",   height: 1.86 },
    { id: 2,  gender: "m", style: "Urbano",      label: "Fato de Treino",    height: 1.77 },
    { id: 3,  gender: "m", style: "Emo",         label: "T-shirt e Jeans",   height: 1.74 },
    { id: 4,  gender: "m", style: "Casual",      label: "Blusão e Ganga",    height: 1.80 },
    { id: 5,  gender: "m", style: "Indie",       label: "Camisa Aberta",     height: 1.88 },
    { id: 6,  gender: "m", style: "Alternativo", label: "Casaco Técnico",    height: 1.79 },
    { id: 7,  gender: "m", style: "Casual",      label: "Sweat e Calças",    height: 1.72 },
    { id: 8,  gender: "m", style: "Beto",        label: "Polo e Chinos",     height: 1.85 },
    { id: 9,  gender: "m", style: "Indie",       label: "Blusão de Ganga",   height: 1.81 },
    { id: 10, gender: "f", style: "Beto",        label: "Gabardina e Saia",  height: 1.72 },
    { id: 11, gender: "f", style: "Alternativo", label: "Casaco e Saia",     height: 1.69 },
    { id: 12, gender: "f", style: "Urbano",      label: "Sweat e Cargo",     height: 1.67 },
    { id: 13, gender: "f", style: "Emo",         label: "T-shirt e Plissada",height: 1.65 },
    { id: 14, gender: "f", style: "Casual",      label: "Malha e Jeans",     height: 1.73 },
    { id: 15, gender: "f", style: "Indie",       label: "Camisa e Saia Longa",height: 1.76 },
    { id: 16, gender: "f", style: "Alternativo", label: "Blusão e Largas",   height: 1.70 },
    { id: 17, gender: "f", style: "Casual",      label: "Casaco Curto",      height: 1.62 },
    { id: 18, gender: "f", style: "Beto",        label: "Malha e Calças",    height: 1.78 },
    { id: 19, gender: "f", style: "Indie",       label: "Casaco Comprido",   height: 1.74 }
  ];

  // Deslocamento exato (X, Z) dos 4 edifícios heróis (estradas 8.80m+2×1.85m pial = 12.50m = 5 carros; pedonais & Pink Street = 7.50m = 3 carros!)
  const HOME_OX = -350.62;
  const HOME_OZ = 50.0;
  const SLANT_YAW = 0.589049; // +33.75° exato do PDF (Discoteca Elecuente & Garagem do Pátio NE)
  const SLANT_COS = 0.831470;
  const SLANT_SIN = 0.555570;
  const EL_CX = 222.11, EL_CZ = -14.65;
  const GAR_CX = 132.72, GAR_CZ = -136.14;
  const elToWorld = (lx, lz) => ({ x: EL_CX + lx * SLANT_COS + lz * SLANT_SIN, z: EL_CZ - lx * SLANT_SIN + lz * SLANT_COS });
  const worldToEl = (wx, wz) => { const dx = wx - EL_CX, dz = wz - EL_CZ; return { x: dx * SLANT_COS - dz * SLANT_SIN, z: dx * SLANT_SIN + dz * SLANT_COS }; };
  const garToWorld = (lx, lz) => ({ x: GAR_CX + lx * SLANT_COS + lz * SLANT_SIN, z: GAR_CZ - lx * SLANT_SIN + lz * SLANT_COS });
  const worldToGar = (wx, wz) => { const dx = wx - GAR_CX, dz = wz - GAR_CZ; return { x: dx * SLANT_COS - dz * SLANT_SIN, z: dx * SLANT_SIN + dz * SLANT_COS }; };
  // Pensão Amor (fachada diagonal NE voltada para a Pink Street / Travessa do Corpo Santo)
  const PA_CX = -58.41, PA_CZ = 27.05;
  const PA_YAW = Math.atan2(0.59881, -0.80090);
  const PA_COS = -0.80090, PA_SIN = 0.59881;
  const paToWorld = (lx, lz) => ({ x: PA_CX + lx * PA_COS + lz * PA_SIN, z: PA_CZ - lx * PA_SIN + lz * PA_COS });
  const worldToPa = (wx, wz) => { const dx = wx - PA_CX, dz = wz - PA_CZ; return { x: dx * PA_COS - dz * PA_SIN, z: dx * PA_SIN + dz * PA_COS }; };

  const state = {
    started: false,
    protagonist: window.MissionsData.PROTAGONISTS[0],
    money: 50,
    health: 100,
    stamina: 100,
    gameMinutes: 22 * 60 + 25,
    missionId: 1,
    missionPhase: "wait_start",
    cutscene: null,
    drivingVehicle: null,
    npcRadius: 38,
    lodDistance: 165,
    shadows: false,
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
    elecuenteCrowdTarget: 10,
    trafficLoopTime: 0,
    doorTransition: null,
    mouseSens: 1.0,
    invertY: false,
    invertX: false,
    currentFps: 60
  };

  const keys = {};
  // Câmara inicial dentro da Sala do 1.º Direito olhando para Nero Dancho, Piano e Janela sobre a Pink Street!
  let camYaw = 2.65;
  let camPitch = 0.16;
  let camDist = 3.2;
  let smoothCamDist = 3.2;
  let carCamYawOff = 0;
  let carCamPitch = 0.24;
  let carCamDist = 7.2;
  let smoothCarCamDist = 7.2;
  let camIdleTimer = 0;
  let carCamIdleTimer = 0;
  const CAM_MAGNET_DELAY = 3.0;
  const CAR_CAM_MAGNET_DELAY = 1.1;
  let mouseDragging = false;
  let lastMouseX = 0, lastMouseY = 0;

  let renderer, scene, camera, gltfLoader, texLoader;
  let hemiLight, moonLight, waterMesh, carHeadlight;
  let exteriorRoot = null;
  let exteriorShellGroup = null;
  let defaultAddTarget = null;
  let activeLocation = "hero_house";
  const locationGroups = {};
  const locationLights = {};
  const exteriorLights = [];
  const doorPortals = [];
  let doorCooldown = 0;
  let masterplanDoors = [];
  let masterplanUpdateWaterfront = null;
  let masterplanGetSidewalkY = null;
  const texCache = {};
  const colliders = [];
  const colliderGrid = new Map();
  const COLLIDER_CELL = 24;
  const cameraWallMeshes = [];
  const osmSectorGroups = [];
  const editableObjects = [];
  let selectedEditable = null;
  let selectionBoxHelper = null;
  let nextEditId = 1;

  // Templates 3D carregados uma única vez e clonados com segurança (100% carros!)
  const templates = {
    protag: null,      // Protagonista Nero Dancho (rigged completo)
    monza: null,
    carBlender: null,
    carSedan: null,
    carHatch: null
  };
  let carFX = null;
  let propsFX = null;
  let trafficAI = null;
  const humanTemplates = new Array(20).fill(null);

  const player = {
    group: null,
    model: null,
    mixer: null,
    walkAction: null,
    armatureNode: null,
    loco: window.PlayerLocomotion.createController(0.4),
    pos: new THREE.Vector3(-24.8 + HOME_OX, 4.2, 6.4 + HOME_OZ),
    vel: new THREE.Vector3(),
    yaw: 0.4,
    grounded: true,
    jumpLeg: 1
  };

  let invisibleBarrierGroup = null;
  let showInvisibleBarriers = true;

  const vehicles = [];
  const npcs = [];
  const missionNpcs = {};
  const clubDancers = [];
  const clubSpotlights = [];
  const osmBuildingMeshes = [];
  let ceilingFanBlades = null;
  let elevatorCabin = null;
  let garageDoorMesh = null;
  let blueCylinderMarker = null;
  let goldTargetMarker = null;
  let goldNpcArrow = null;
  let bedroomLampLight = null;
  const redArrows = [];
  const signifierRings = [];

  // ---------- TEXTURAS FOTORREALISTAS PBR + TAPETE PERSA DETALHADO ----------
  function loadImgTex(fullPath, repX = 1, repY = 1, isColor = true) {
    const key = `${fullPath}_${repX}_${repY}_${isColor}`;
    if (texCache[key]) return texCache[key];
    const t = texLoader.load(fullPath);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    if (isColor) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 2;
    texCache[key] = t;
    return t;
  }

  function makePBR(colorPath, normalPath, repX = 1, repY = 1, extra = {}) {
    const opts = {
      map: loadImgTex(colorPath, repX, repY, true),
      roughness: extra.roughness !== undefined ? extra.roughness : 0.82,
      metalness: extra.metalness !== undefined ? extra.metalness : 0.06,
      color: extra.color !== undefined ? extra.color : 0xffffff
    };
    if (normalPath) {
      opts.normalMap = loadImgTex(normalPath, repX, repY, false);
      opts.normalScale = new THREE.Vector2(extra.normalScale || 0.85, extra.normalScale || 0.85);
    }
    if (extra.emissiveMap) {
      opts.emissiveMap = loadImgTex(extra.emissiveMap, repX, repY, true);
      opts.emissive = new THREE.Color(extra.emissiveColor || 0xffc670);
      opts.emissiveIntensity = extra.emissiveIntensity !== undefined ? extra.emissiveIntensity : 0.88;
    }
    if (extra.side) opts.side = extra.side;
    if (extra.transparent) { opts.transparent = true; opts.alphaTest = extra.alphaTest || 0; }
    return new THREE.MeshStandardMaterial(opts);
  }

  function createPersianRugTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#4d0f15";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#b58b38"; g.lineWidth = 18; g.strokeRect(22, 22, 468, 468);
    g.strokeStyle = "#16243d"; g.lineWidth = 28; g.strokeRect(48, 48, 416, 416);
    g.strokeStyle = "#c89f48"; g.lineWidth = 6;  g.strokeRect(70, 70, 372, 372);
    g.fillStyle = "#6e161d";
    g.fillRect(76, 76, 360, 360);
    g.save();
    g.translate(256, 256);
    g.rotate(Math.PI / 4);
    g.fillStyle = "#182946"; g.fillRect(-92, -92, 184, 184);
    g.strokeStyle = "#d4aa4c"; g.lineWidth = 8; g.strokeRect(-86, -86, 172, 172);
    g.fillStyle = "#7a1b22"; g.fillRect(-52, -52, 104, 104);
    g.fillStyle = "#d4aa4c"; g.fillRect(-18, -18, 36, 36);
    g.restore();
    for (let y = 0; y < 512; y += 3) {
      g.fillStyle = y % 6 === 0 ? "rgba(0,0,0,0.14)" : "rgba(255,235,200,0.04)";
      g.fillRect(0, y, 512, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 2;
    return tex;
  }

  function createLisbonGlassDoorTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#ded9ce";
    g.fillRect(0, 0, 256, 512);
    g.strokeStyle = "#b5aea0"; g.lineWidth = 10; g.strokeRect(10, 10, 236, 492);
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 2; col++) {
        const x = 32 + col * 102;
        const y = 32 + row * 62;
        const gr = g.createLinearGradient(x, y, x + 86, y + 52);
        gr.addColorStop(0, "#aebfc4");
        gr.addColorStop(1, "#7b8d94");
        g.fillStyle = gr;
        g.fillRect(x, y, 86, 50);
        g.strokeStyle = "#eae5da"; g.lineWidth = 5; g.strokeRect(x, y, 86, 50);
      }
    }
    g.strokeStyle = "#bcb5a6"; g.lineWidth = 6; g.strokeRect(32, 362, 192, 118);
    g.fillStyle = "#c89e3c"; g.fillRect(216, 260, 18, 42);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  let diffuseBeamTex = null, diffuseHaloTex = null;
  function getDiffuseBeamTex() {
    if (diffuseBeamTex) return diffuseBeamTex;
    const cv = document.createElement("canvas");
    cv.width = 64; cv.height = 256;
    const ctx = cv.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.00, "rgba(255,255,255,0.00)");
    g.addColorStop(0.08, "rgba(255,255,255,0.48)");
    g.addColorStop(0.32, "rgba(255,255,255,0.22)");
    g.addColorStop(0.68, "rgba(255,255,255,0.06)");
    g.addColorStop(1.00, "rgba(255,255,255,0.00)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 256);
    diffuseBeamTex = new THREE.CanvasTexture(cv);
    return diffuseBeamTex;
  }
  function getDiffuseHaloTex() {
    if (diffuseHaloTex) return diffuseHaloTex;
    const cv = document.createElement("canvas");
    cv.width = 128; cv.height = 128;
    const ctx = cv.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0.00, "rgba(255,255,255,0.72)");
    g.addColorStop(0.28, "rgba(255,255,255,0.28)");
    g.addColorStop(0.62, "rgba(255,255,255,0.07)");
    g.addColorStop(1.00, "rgba(255,255,255,0.00)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    diffuseHaloTex = new THREE.CanvasTexture(cv);
    return diffuseHaloTex;
  }

  function addCollider(minX, maxX, minZ, maxZ, minY = -2, maxY = 30, poly = null) {
    const c = { minX, maxX, minZ, maxZ, minY, maxY, poly };
    colliders.push(c);
    const gx0 = Math.floor(minX / COLLIDER_CELL), gx1 = Math.floor(maxX / COLLIDER_CELL);
    const gz0 = Math.floor(minZ / COLLIDER_CELL), gz1 = Math.floor(maxZ / COLLIDER_CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const key = `${gx},${gz}`;
        let arr = colliderGrid.get(key);
        if (!arr) { arr = []; colliderGrid.set(key, arr); }
        arr.push(c);
      }
    }
  }

  function queryCollidersNear(x, z, pad = 2.5) {
    const gx0 = Math.floor((x - pad) / COLLIDER_CELL), gx1 = Math.floor((x + pad) / COLLIDER_CELL);
    const gz0 = Math.floor((z - pad) / COLLIDER_CELL), gz1 = Math.floor((z + pad) / COLLIDER_CELL);
    const seen = new Set();
    const out = [];
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = colliderGrid.get(`${gx},${gz}`);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const c = arr[i];
          if (!seen.has(c)) { seen.add(c); out.push(c); }
        }
      }
    }
    return out;
  }

  // Terreno 100% plano na zona ribeirinha da Pink Street / Cais do Sodré (y = 0)
  function getTerrainHeight() { return 0.0; }
  function getTerrainBaseNoBridge() { return 0.0; }

  function mergeNonIndexedGeos(geos) {
    let totalVerts = 0;
    const prepared = [];
    for (let i = 0; i < geos.length; i++) {
      const g = geos[i].index ? geos[i].toNonIndexed() : geos[i];
      const pos = g.getAttribute("position");
      if (!pos || pos.count === 0) continue;
      if (!g.getAttribute("normal")) g.computeVertexNormals();
      totalVerts += pos.count;
      prepared.push(g);
    }
    if (totalVerts === 0) return null;
    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    let offset = 0;
    for (let i = 0; i < prepared.length; i++) {
      const g = prepared[i];
      const pos = g.getAttribute("position");
      const norm = g.getAttribute("normal");
      const uv = g.getAttribute("uv");
      const cnt = pos.count;
      positions.set(pos.array, offset * 3);
      if (norm) normals.set(norm.array, offset * 3);
      if (uv) uvs.set(uv.array, offset * 2);
      offset += cnt;
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    merged.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    merged.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    merged.computeBoundingSphere();
    return merged;
  }

  function registerEditable(obj, name, type, colorHex = "#cccccc") {
    const rec = { id: "ed_" + (nextEditId++), name, type, obj, colorHex };
    obj.userData.editableId = rec.id;
    obj.traverse(ch => { ch.userData.editableId = rec.id; });
    editableObjects.push(rec);
    return rec;
  }

  function makeBox(w, h, d, mat, x, y, z, collide = false, editName = null, camBlock = false) {
    if (window.SurfaceLayers) {
      const safe = window.SurfaceLayers.enforceBoxNoOverlap({
        w, h, d, x, y, z,
        matId: (mat && mat.uuid) || "mat",
        label: editName || "box"
      });
      x = safe.x; y = safe.y; z = safe.z;
    }
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = h > 0.3 && h < 16;
    m.receiveShadow = true;
    (defaultAddTarget || scene).add(m);
    if (collide) addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y - h / 2, y + h / 2);
    if (camBlock || collide || h >= 0.35) {
      m.userData._cx = x;
      m.userData._cz = z;
      m.userData._rad = Math.hypot(w, d) * 0.5 + 4;
      cameraWallMeshes.push(m);
    }
    if (editName) registerEditable(m, editName, "arquitetura");
    return m;
  }

  // ---------- CÉU NOTURNO DE LISBOA + NOVO MAPA PRINCIPAL 3D OFICIAL (840m × 860m · 60 FPS!) ----------
  function buildSkyAndMasterplan() {
    // 1. Cúpula celeste noturna de Lisboa (cobre todo o mapa 840m × 860m)
    const skyCanvas = document.createElement("canvas");
    skyCanvas.width = 256; skyCanvas.height = 128;
    const sc = skyCanvas.getContext("2d");
    const sg = sc.createLinearGradient(0, 0, 0, 128);
    sg.addColorStop(0.0, "#050814");
    sg.addColorStop(0.45, "#0d142b");
    sg.addColorStop(0.74, "#1d182d");
    sg.addColorStop(0.90, "#341d26");
    sg.addColorStop(1.0, "#100c14");
    sc.fillStyle = sg;
    sc.fillRect(0, 0, 256, 128);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.encoding = THREE.sRGBEncoding;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(1480, 24, 14),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    scene.add(skyDome);

    // 320 Estrelas pontuais nítidas acima do horizonte
    const starCoords = new Float32Array(320 * 3);
    for (let i = 0; i < 320; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(0.28 + Math.random() * 0.72);
      const r = 1320;
      starCoords[i * 3]     = r * Math.sin(ph) * Math.cos(th);
      starCoords[i * 3 + 1] = r * Math.cos(ph);
      starCoords[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starCoords, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff6e5, size: 2.0, sizeAttenuation: false, fog: false, depthTest: true, depthWrite: false })));

    // Lua sobre o Rio Tejo (Sul)
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(18, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xfff1d6, fog: false })
    );
    moon.position.set(220, 280, 620);
    scene.add(moon);

    if (window.SurfaceLayers) window.SurfaceLayers.reset();

    // 2. Construção 1-para-1 do Novo Mapa Principal 3D (53 estruturas exatas da planta 2D!)
    //    Os 4 edifícios heróis visitáveis (Casa de Nero, Music Box R/C, Elecuente e Garagem)
    //    têm interiores mobiliados reais construídos logo abaixo sem caixas sólidas a tapar portas!
    if (window.PinkStreetMasterplan) {
      const mp = window.PinkStreetMasterplan.buildMasterplan3D(THREE, scene, {
        isNight: true,
        propsFX,
        skipIds: ["hero_house", "bar_musicbox", "bar_pensao", "bar_elecuente", "bar_tasca", "garage_main"]
      });
      exteriorRoot = mp.root || null;
      exteriorShellGroup = new THREE.Group();
      scene.add(exteriorShellGroup);
      ["hero_house", "musicbox", "pensao", "elecuente", "tasca"].forEach(id => {
        const grp = new THREE.Group();
        scene.add(grp);
        locationGroups[id] = grp;
        locationLights[id] = [];
      });
      waterMesh = mp.waterMesh || null;
      masterplanDoors = mp.doors || [];
      masterplanUpdateWaterfront = mp.updateWaterfront || null;
      masterplanGetSidewalkY = mp.getSidewalkY || null;
      for (let i = 0; i < mp.colliders.length; i++) {
        const c = mp.colliders[i];
        addCollider(c.minX, c.maxX, c.minZ, c.maxZ, c.minY, c.maxY, c.poly || null);
      }
      // Guardar centro 2D de cada prédio para filtragem rápida do raycast da câmara (10x mais leve!)
      for (let i = 0; i < (mp.buildingMeshes || []).length; i++) {
        const bm = mp.buildingMeshes[i];
        bm.geometry.computeBoundingBox();
        const bb = bm.geometry.boundingBox;
        if (bb) {
          bm.userData._cx = (bb.min.x + bb.max.x) * 0.5;
          bm.userData._cz = (bb.min.z + bb.max.z) * 0.5;
          bm.userData._rad = Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 0.5 + 8;
        }
        cameraWallMeshes.push(bm);
      }
    }

    // Grupo de visualização opcional de limites periféricos do mapa (toggle em Gráficos)
    invisibleBarrierGroup = new THREE.Group();
    invisibleBarrierGroup.visible = showInvisibleBarriers;
    scene.add(invisibleBarrierGroup);
  }

  // ---------- HERÓI 1: CASA DE NERO · PRÉDIO DO 1.º DIREITO T7 (OX = -350, OZ = +55) ----------
  function buildPredioPinkStreet() {
    const OX = HOME_OX;
    const OZ = HOME_OZ;
    const hBox = (w, h, d, mat, x, y, z, collide = false, editName = null, camBlock = false) =>
      makeBox(w, h, d, mat, x + OX, y, z, collide, editName, camBlock);
    const hCol = (x0, x1, z0, z1, y0, y1) => addCollider(x0 + OX, x1 + OX, z0, z1, y0, y1);
    const hAdd = (obj) => { obj.position.x += OX; (defaultAddTarget || scene).add(obj); return obj; };

    const makeExt = (rx, ry) => makePBR(TEX_BASE + "facade_0.png", TEX_BASE + "facade_0_normal.png", rx, ry, {
      color: 0x6272b8,
      emissiveMap: TEX_BASE + "facade_0_emission.png", emissiveIntensity: 0.42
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
      (defaultAddTarget || scene).add(dg);
    };

    // Casca exterior da Casa de Nero (visível quando o jogador está no exterior!)
    defaultAddTarget = exteriorShellGroup;
    hBox(16.16, 10.0, 34.16, extUpperMat, -30.0, 13.26, 7.0 + OZ, false, "Casa de Nero (Pisos 2-4)");
    hBox(16.6, 0.8, 34.6, makePBR(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 5, 8), -30.0, 18.66, 7.0 + OZ, false);
    hBox(16.36, 0.22, 34.36, stoneTrimMat, -30.0, 8.26, 7.0 + OZ, false);
    hBox(16.36, 0.22, 34.36, stoneTrimMat, -30.0, 4.06, 7.0 + OZ, false);

    // Alas fechadas R/C e Norte/Oeste (visíveis por fora + porta exterior fechada)
    hBox(16.16, 8.14, 5.88, extNorthWingMat, -30.0, 4.09, -7.14 + OZ, true, "Ala Norte Prédio", true);
    hBox(4.24, 8.14, 7.86, extNorthWingMat, -35.96, 4.09, -0.25 + OZ, true, "Ala Oeste Escadas", true);
    hBox(16.16, 3.94, 20.08, extLowerSideMat, -30.0, 1.98, 14.04 + OZ, true, null, true);
    hBox(0.18, 3.96, 2.66, extPlainPlaster, -22.00, 2.00, -2.90 + OZ, false, null, true);
    hBox(0.18, 3.96, 2.66, extPlainPlaster, -22.00, 2.00,  2.90 + OZ, false, null, true);
    hBox(0.18, 1.06, 3.24, extPlainPlaster, -22.00, 3.45, OZ, false, null, true);
    hBox(0.18, 4.02, 8.20, extStairMat, -21.98, 6.14, -0.10 + OZ, false, null, true);
    addFramedDoor(-22.04, 0.14, OZ, Math.PI * 0.5, 2.95, 2.90);

    // Interior completo da Casa de Nero (carregado só quando estamos lá dentro!)
    defaultAddTarget = locationGroups.hero_house;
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
    elevatorCabin = new THREE.Group();
    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 2.1), parquet); cabFloor.position.y = 0.07; elevatorCabin.add(cabFloor);
    const cabCeil = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 2.1), darkTrim); cabCeil.position.y = 2.65; elevatorCabin.add(cabCeil);
    const cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.55, 2.1), woodReal); cabBack.position.set(-1.0, 1.35, 0); elevatorCabin.add(cabBack);
    const cabL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.55, 0.1), woodReal); cabL.position.set(0, 1.35, -1.0); elevatorCabin.add(cabL);
    const cabR = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.55, 0.1), woodReal); cabR.position.set(0, 1.35, 1.0); elevatorCabin.add(cabR);
    const cabLight = new THREE.PointLight(0xffd796, 1.1, 6, 2); cabLight.position.set(0, 2.35, 0); elevatorCabin.add(cabLight);
    elevatorCabin.position.set(-28.0 + OX, state.elevatorY, OZ);
    locationGroups.hero_house.add(elevatorCabin);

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
    // Piano usa apenas o círculo dourado no chão (sem seta flutuante por cima!)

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

    ceilingFanBlades = new THREE.Group();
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
        bedroomLampLight = new THREE.PointLight(0xffb778, 0.0, 7.5, 2);
        bedroomLampLight.position.set(-34.2 + OX, Y0 + 1.6, zMid); locationGroups.hero_house.add(bedroomLampLight);
      }
    }
    defaultAddTarget = null;
  }

  // ---------- HERÓIS 2, 3, 4: MUSIC BOX R/C · ELECUENTE (33.75° PDF) · GARAGEM (33.75° PDF) ----------
  function buildVenues() {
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

    // Construtor de blocos rodados exatos (regista polígono 2D real no sistema de colisões + câmara!)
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

    // 1. BAR «MUSIC BOX» (Casca exterior vs Interior R/C carregado sob demanda!)
    const ext1 = makePBR(PBR_BASE + "Bricks029_Color.jpg", PBR_BASE + "Bricks029_Normal.jpg", 3, 2, { color: 0xb05336 });
    const woodW = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 2, { color: 0x4d2e1e });
    const floorW = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 4, { color: 0x6b4c35 });
    const roofTile = makePBR(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 4, 3);
    const doorDarkMat = new THREE.MeshStandardMaterial({ color: 0x2b1710, roughness: 0.58 });

    // Interior do Music Box (só renderizado quando o jogador entra!)
    defaultAddTarget = locationGroups.musicbox;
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
    const mbL = new THREE.PointLight(0xffa652, 2.1, 16, 1.8); mbL.position.set(-19.0, 3.6, -12.8); locationGroups.musicbox.add(mbL);

    // Casca exterior + néon + esplanada do Music Box
    defaultAddTarget = exteriorShellGroup;
    makeBox(18.2, 0.36, 15.8, roofTile, -19.0, 4.42, -12.85, false, "Telhado Music Box (R/C)", false);
    makeBox(6.6, 4.22, 0.40, ext1, -24.7, 2.13, -5.1, false, null, true);
    makeBox(6.6, 4.22, 0.40, ext1, -13.3, 2.13, -5.1, false, null, true);
    makeBox(4.8, 1.15, 0.40, ext1, -19.0, 3.66, -5.1, false, null, true);
    makeBox(4.7, 3.05, 0.12, doorDarkMat, -19.0, 1.55, -5.1, false);
    const mbSign = makeNeonSign("MUSIC BOX · PINK STREET", "#140c0a", "#ff8c42", 6.2, 1.2);
    mbSign.position.set(-19.0, 3.85, -4.75); exteriorShellGroup.add(mbSign);
    const mbExt = new THREE.PointLight(0xff7733, 2.0, 18, 1.8); mbExt.position.set(-19.0, 3.7, -2.0); exteriorShellGroup.add(mbExt);

    // Esplanada Music Box encostada à fachada Norte da Pink Street (Z = -4.45)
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
      g.position.set(tx, 0.14, -4.45); exteriorShellGroup.add(g);
      addCollider(tx - 0.65, tx + 0.65, -5.05, -3.85, 0, 2.5);
      registerEditable(g, `Mesa Esplanada Music Box ${i + 1}`, "esplanada", "#8f1d22");
    });

    // 2. DISCOTECA «ELECUENTE» (Casca exterior vs Salão DJ carregado sob demanda!)
    const darkClub = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 3, 2, { color: 0x1e1928, roughness: 0.85 });
    const ext2 = makePBR(TEX_BASE + "facade_2.png", TEX_BASE + "facade_2_normal.png", 3, 2, { color: 0x6d36a8, emissiveMap: TEX_BASE + "facade_2_emission.png", emissiveIntensity: 0.45 });
    const elGroup = new THREE.Group();
    elGroup.position.set(EL_CX, 0, EL_CZ);
    elGroup.rotation.y = SLANT_YAW;
    exteriorShellGroup.add(elGroup);

    // 3 Alas sólidas exteriores + fachada Oeste (porta exterior fechada por trás do cone amarelo)
    addRotBox(elGroup, elToWorld, 47.88, 7.2, 58.18, ext2,  0.00, 3.60, -43.09, true, "Ala Norte Elecuente", true);
    addRotBox(elGroup, elToWorld, 47.88, 7.2, 46.18, ext2,  0.00, 3.60,  37.09, true, "Ala Sul Elecuente", true);
    addRotBox(elGroup, elToWorld, 19.94, 7.2, 28.00, ext2, 13.97, 3.60,   0.00, true, "Ala Traseira Elecuente", true);
    addRotBox(elGroup, elToWorld, 27.94, 2.1, 28.00, ext2, -9.97, 6.15,   0.00, false, "Discoteca Elecuente (2.º Piso)");
    addRotBox(elGroup, elToWorld, 0.42, 5.0, 11.2, ext2, -23.74, 2.52, -8.4, true, null, true);
    addRotBox(elGroup, elToWorld, 0.42, 5.0, 11.2, ext2, -23.74, 2.52,  8.4, true, null, true);
    addRotBox(elGroup, elToWorld, 0.42, 1.4,  5.6, ext2, -23.74, 4.32,  0.0, false, null, true);
    addRotBox(elGroup, elToWorld, 0.14, 3.6,  5.5, doorDarkMat, -23.74, 1.82, 0.0, false);
    const elSign = makeNeonSign("ELECUENTE · CLUB", "#12091c", "#e879f9", 7.2, 1.4);
    elSign.position.set(-24.08, 4.35, 0); elSign.rotation.y = -Math.PI / 2; elGroup.add(elSign);
    const elEntPt = elToWorld(-26.0, 0);
    const entL = new THREE.PointLight(0xc850ff, 2.5, 24, 1.8); entL.position.set(elEntPt.x, 3.8, elEntPt.z); exteriorShellGroup.add(entL);

    // Interior isolado da Discoteca Elecuente
    const elIntGroup = new THREE.Group();
    elIntGroup.position.set(EL_CX, 0, EL_CZ);
    elIntGroup.rotation.y = SLANT_YAW;
    locationGroups.elecuente.add(elIntGroup);
    addRotBox(elIntGroup, elToWorld, 27.8, 0.18, 27.8, new THREE.MeshStandardMaterial({ color: 0x16141f, roughness: 0.4 }), -9.97, 0.11, 0, false);
    addRotBox(elIntGroup, elToWorld, 28.0, 0.28, 28.0, darkClub, -9.97, 5.10, 0, false, null, true);
    addRotBox(elIntGroup, elToWorld, 28.0, 5.0, 0.40, darkClub, -9.97, 2.52, -13.9, false, null, true);
    addRotBox(elIntGroup, elToWorld, 28.0, 5.0, 0.40, darkClub, -9.97, 2.52,  13.9, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.40, 5.0, 28.0, darkClub,   3.95, 2.52,   0.0, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.42, 5.0, 11.2, ext2, -23.74, 2.52, -8.4, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.42, 5.0, 11.2, ext2, -23.74, 2.52,  8.4, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.42, 1.4,  5.6, ext2, -23.74, 4.32,  0.0, false, null, true);
    addRotBox(elIntGroup, elToWorld, 0.14, 3.6,  5.5, doorDarkMat, -23.74, 1.82, 0.0, false);

    // Pista de dança em xadrez com 1 ÚNICO MESH + textura (60 FPS em PCs fracos!)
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
      new THREE.PlaneGeometry(14.0, 18.0),
      new THREE.MeshStandardMaterial({ map: chkTex, roughness: 0.34, metalness: 0.22 })
    );
    danceFloor.rotation.x = -Math.PI / 2;
    danceFloor.position.set(-11.5, 0.225, 0);
    elIntGroup.add(danceFloor);

    // Palco DJ (local X = +1.2, Z = 0) + Mesa DJ + Seta Vermelha
    addRotBox(elIntGroup, elToWorld, 5.2, 0.44, 13.0, new THREE.MeshStandardMaterial({ color: 0x1a1626, roughness: 0.5 }), 1.2, 0.43, 0, false, "Palco DJ Elecuente");
    addRotBox(elIntGroup, elToWorld, 1.0, 1.1, 3.4, new THREE.MeshStandardMaterial({ color: 0x0d0e14, emissive: 0xec4899, emissiveIntensity: 0.65 }), -0.2, 1.21, 0, true, "Mesa DJ Elecuente");
    const djWorld = elToWorld(1.0, 0);
    createRedObjectArrow(djWorld.x, 2.6, djWorld.z, "elecuente");

    [0xc850ff, 0xec4899, 0x38bdf8].forEach((col, i) => {
      const lx = -16.0 + i * 5.0;
      const wp = elToWorld(lx, (i - 1) * 5.5);
      const pl = new THREE.PointLight(col, 2.3, 22, 1.8);
      pl.position.set(wp.x, 4.6, wp.z);
      pl.userData.elLocalX = lx;
      locationGroups.elecuente.add(pl);
      clubSpotlights.push(pl);
    });

    // 3. GARAGEM DO VIDEOCLIP (Recortada limpa fora da estrada NE · ENTRADA NA FACHADA DO PÁTIO NE local X = +32.1, Z = -11.35!)
    const conc = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 4, 2, { color: 0x525d56, roughness: 0.90 });
    const garExt = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 4, 2, { color: 0x5c7a62, roughness: 0.86 });
    const garGroup = new THREE.Group();
    garGroup.position.set(GAR_CX, 0, GAR_CZ);
    garGroup.rotation.y = SLANT_YAW;
    exteriorShellGroup.add(garGroup);

    // 3 Alas sólidas 1 piso (4.8m) preenchendo local X ∈ [-32.30..+32.30], Z ∈ [-76.68..+66.00] (0m invasão na estrada NE!)
    addRotBox(garGroup, garToWorld, 38.30, 4.8, 142.68, garExt, -13.15, 2.40,  -5.34, true, "Corpo SW Garagem", true);
    addRotBox(garGroup, garToWorld, 26.30, 4.8,  54.68, garExt,  19.15, 2.40, -49.34, true, "Ala NW Garagem", true);
    addRotBox(garGroup, garToWorld, 26.30, 4.8,  66.70, garExt,  19.15, 2.40,  32.65, true, "Ala SE Garagem", true);

    // Baía de estúdio conduzível aberta para o Pátio NE (local X: +6.0..+32.30 = 26.3m fundo, local Z: -22.0..-0.7 = 21.3m largura!)
    addRotBox(garGroup, garToWorld, 26.0, 0.14, 21.1, makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 3, 3, { roughness: 0.58 }), 19.15, 0.09, -11.35, false);
    addRotBox(garGroup, garToWorld, 26.6, 0.40, 21.6, conc, 19.15, 4.66, -11.35, false, "Teto Garagem Videoclip", true);
    // Fachada NE voltada ao Pátio Nordeste com vão largo de 8.2m centrado em local (+32.10, -11.35) = mundo (180.15, -189.50)!
    addRotBox(garGroup, garToWorld, 0.42, 4.68, 6.55, garExt, 32.10, 2.34, -18.725, true, null, true);
    addRotBox(garGroup, garToWorld, 0.42, 4.68, 6.55, garExt, 32.10, 2.34,  -3.975, true, null, true);
    addRotBox(garGroup, garToWorld, 0.42, 0.96, 8.20, garExt, 32.10, 4.18, -11.35,  false, null, true);
    const garSign = makeNeonSign("GARAGEM · VIDEOCLIP", "#0f2918", "#f2b705", 7.2, 1.3);
    garSign.position.set(32.48, 4.95, -11.35); garSign.rotation.y = Math.PI / 2; garGroup.add(garSign);

    const doorMat = makePBR(PBR_BASE + "DE20F1GarageDoor00001.jpg", PBR_BASE + "CorrugatedSteel005_Normal.jpg", 1, 1, { metalness: 0.5, roughness: 0.48 });
    garageDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.85, 8.0), doorMat);
    garageDoorMesh.position.set(32.10, 1.92, -11.35);
    garGroup.add(garageDoorMesh);
    registerEditable(garageDoorMesh, "Porta Automática Garagem", "garagem", "#666c75");

    const garTargetW = garToWorld(18.5, -11.35);
    const spot1 = new THREE.SpotLight(0xffffff, 4.2, 28, Math.PI / 3.2, 0.45, 1.2);
    spot1.position.set(garTargetW.x, 4.5, garTargetW.z); spot1.target.position.set(garTargetW.x, 0, garTargetW.z);
    exteriorShellGroup.add(spot1); exteriorShellGroup.add(spot1.target);
    const halo = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.8, 32), new THREE.MeshBasicMaterial({ color: 0xf2b705, side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2; halo.position.set(garTargetW.x, 0.19, garTargetW.z); exteriorShellGroup.add(halo);

    const camMat = new THREE.MeshStandardMaterial({ color: 0x16171d, metalness: 0.75, roughness: 0.3 });
    addRotBox(garGroup, garToWorld, 0.65, 0.32, 0.45, camMat, 13.0, 1.55, -5.5, false, "Câmara de Cinema");
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.42, 1.45, 6), camMat);
    tr.position.set(13.0, 0.72, -5.5); garGroup.add(tr);

    // 4. TASCA DO CAIS (Casca exterior vs Interior R/C carregado sob demanda!)
    const addTascaIntBox = (w, h, d, mat, x, y, z, collide = false, editName = null, camBlock = false) =>
      addRotBox(locationGroups.tasca, (lx, lz) => ({ x: lx, z: lz }), w, h, d, mat, x, y, z, collide, editName, camBlock);
    const addTascaExtBox = (w, h, d, mat, x, y, z) =>
      addRotBox(exteriorShellGroup, (lx, lz) => ({ x: lx, z: lz }), w, h, d, mat, x, y, z, false, null, true);
    const tsExtMat = makePBR(TEX_BASE + "facade_1.png", TEX_BASE + "facade_1_normal.png", 2, 1, { color: 0x0f766e, roughness: 0.78 });
    const tsWallMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.85 });
    const tsTileMat = new THREE.MeshStandardMaterial({ color: 0x1e4e68, roughness: 0.55 });
    const tsFloorMat = new THREE.MeshStandardMaterial({ color: 0x7c4a32, roughness: 0.65 });
    const tsCeilMat = new THREE.MeshStandardMaterial({ color: 0x2a1d15, roughness: 0.9 });
    const tsWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.55 });
    const tsMarbleMat = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.32 });
    const tsClothMat = new THREE.MeshStandardMaterial({ color: 0xb8292f, roughness: 0.85 });

    // Interior completo da Tasca do Cais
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

    // Balcão tradicional de tasca (10m) + 6 bancos + 6 mesas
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

    // Casca exterior da Tasca do Cais + letreiro + esplanada
    addTascaExtBox(0.36, 4.4, 7.70, tsExtMat,    195.00, 2.20, 104.05);
    addTascaExtBox(0.36, 4.4, 7.70, tsExtMat,    195.00, 2.20, 116.35);
    addTascaExtBox(0.36, 0.90, 4.60, tsExtMat,   195.00, 3.95, 110.20);
    addTascaExtBox(0.44, 3.55, 0.16, tsWoodMat,  194.98, 1.78, 107.88);
    addTascaExtBox(0.44, 3.55, 0.16, tsWoodMat,  194.98, 1.78, 112.52);
    addTascaExtBox(0.44, 0.18, 4.80, tsWoodMat,  194.98, 3.52, 110.20);
    addTascaExtBox(0.14, 3.45, 4.50, doorDarkMat, 195.00, 1.75, 110.20);
    const tsSign = makeNeonSign("TASCA DO CAIS · BAR", "#082f2c", "#fbbf24", 5.8, 1.05);
    tsSign.position.set(194.66, 3.96, 110.20); tsSign.rotation.y = -Math.PI / 2; exteriorShellGroup.add(tsSign);
    [104.0, 116.4].forEach(tz => {
      const g = new THREE.Group();
      const top = new THREE.Mesh(tTopGeo, tMat); top.position.y = 0.78; g.add(top);
      const leg = new THREE.Mesh(tLegGeo, tMat); leg.position.y = 0.39; g.add(leg);
      g.position.set(193.9, 0.14, tz); exteriorShellGroup.add(g);
    });
    const tascaL = new THREE.PointLight(0xffb85c, 2.0, 18, 1.7);
    tascaL.position.set(193.2, 3.6, 110.2); exteriorShellGroup.add(tascaL);

    // 5. PENSÃO AMOR (Casca exterior vs Lounge Carmim R/C carregado sob demanda!)
    const paGroup = new THREE.Group();
    paGroup.position.set(PA_CX, 0, PA_CZ);
    paGroup.rotation.y = PA_YAW;
    locationGroups.pensao.add(paGroup);

    const paExtGroup = new THREE.Group();
    paExtGroup.position.set(PA_CX, 0, PA_CZ);
    paExtGroup.rotation.y = PA_YAW;
    exteriorShellGroup.add(paExtGroup);

    const paExtMat = makePBR(TEX_BASE + "facade_1.png", TEX_BASE + "facade_1_normal.png", 2, 1, { color: 0x9c2848, roughness: 0.78 });
    const paVelvetMat = new THREE.MeshStandardMaterial({ color: 0x5c1026, roughness: 0.88 });
    const paFloorMat = new THREE.MeshStandardMaterial({ color: 0x3b2216, roughness: 0.48 });
    const paCarpetMat = new THREE.MeshStandardMaterial({ color: 0x7c1430, roughness: 0.92 });
    const paCeilMat = new THREE.MeshStandardMaterial({ color: 0x1e0e16, roughness: 0.9 });
    const paGoldMat = new THREE.MeshStandardMaterial({ color: 0xd4a448, roughness: 0.35, metalness: 0.65 });
    const paDarkWoodMat = new THREE.MeshStandardMaterial({ color: 0x2b1710, roughness: 0.55 });

    // Chão, tapete central, teto e paredes interiores (18m × 14m × 4.4m)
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

    // Casca exterior diagonal da entrada Pensão Amor
    addRotBox(paExtGroup, paToWorld, 6.7, 4.4, 0.36, paExtMat, -5.65, 2.2, 6.82, false, null, true);
    addRotBox(paExtGroup, paToWorld, 6.7, 4.4, 0.36, paExtMat,  5.65, 2.2, 6.82, false, null, true);
    addRotBox(paExtGroup, paToWorld, 4.6, 0.85, 0.36, paExtMat, 0.0,  3.98, 6.82, false, null, true);
    addRotBox(paExtGroup, paToWorld, 0.16, 3.6, 0.44, paGoldMat, -2.32, 1.8, 6.84, false);
    addRotBox(paExtGroup, paToWorld, 0.16, 3.6, 0.44, paGoldMat,  2.32, 1.8, 6.84, false);
    addRotBox(paExtGroup, paToWorld, 4.80, 0.18, 0.44, paGoldMat, 0.0,  3.56, 6.84, false);
    addRotBox(paExtGroup, paToWorld, 4.5,  3.5, 0.14, doorDarkMat, 0.0, 1.78, 6.82, false);
    const paSign = makeNeonSign("PENSÃO AMOR · BAR", "#2a0814", "#ff70a6", 5.8, 1.05);
    paSign.position.set(0, 3.98, 7.12); paExtGroup.add(paSign);

    // Balcão de Bar (9m) ao fundo + prateleira iluminada + 6 bancos de veludo
    addRotBox(paGroup, paToWorld, 9.2, 1.12, 0.92, paDarkWoodMat, 0, 0.72, -4.4, true, "Balcão Pensão Amor");
    addRotBox(paGroup, paToWorld, 9.4, 0.08, 1.04, paGoldMat,     0, 1.30, -4.4, false);
    addRotBox(paGroup, paToWorld, 8.2, 2.10, 0.40, new THREE.MeshStandardMaterial({ color: 0x3b1220, emissive: 0x8a1c3c, emissiveIntensity: 0.45 }), 0, 2.15, -6.42, false);
    [-3.6, -2.16, -0.72, 0.72, 2.16, 3.6].forEach(sx => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.72, 10), paVelvetMat);
      st.position.set(sx, 0.52, -3.55); paGroup.add(st);
    });

    // 4 mesas de lounge veludo carmim com cadeiras laterais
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
    paEntL.position.set(paEntPt.x, 3.8, paEntPt.z); exteriorShellGroup.add(paEntL);
    const paIn1 = paToWorld(0, 1.8);
    const paInL1 = new THREE.PointLight(0xffb074, 2.1, 20, 1.6);
    paInL1.position.set(paIn1.x, 3.6, paIn1.z); locationGroups.pensao.add(paInL1);
    const paIn2 = paToWorld(0, -3.5);
    const paInL2 = new THREE.PointLight(0xff6b9d, 1.9, 18, 1.6);
    paInL2.position.set(paIn2.x, 3.5, paIn2.z); locationGroups.pensao.add(paInL2);

    // Registar todas as PointLights por local antes de o pool dinâmico as mover
    Object.keys(locationGroups).forEach(locId => {
      locationGroups[locId].traverse(ch => {
        if (ch.isPointLight && ch !== bedroomLampLight) locationLights[locId].push(ch);
      });
    });
    exteriorShellGroup.traverse(ch => {
      if (ch.isPointLight) exteriorLights.push(ch);
    });
    if (exteriorRoot) {
      exteriorRoot.traverse(ch => {
        if (ch.isPointLight) exteriorLights.push(ch);
      });
    }
    buildDoorPortals();
  }

  // ---------- CONES AMARELOS INVERTIDOS + ANIMAÇÃO DE PORTA + CARREGAMENTO POR LOCAL ----------
  function buildDoorPortals() {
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
      cone.rotation.x = Math.PI; // Cone de cabeça para baixo!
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
        label: "Discoteca Elecuente",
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
      }
    ];

    defs.forEach(d => {
      doorPortals.push({
        ...d,
        extCone: makePortalCone(d.ext.x, d.ext.y, d.ext.z),
        intCone: makePortalCone(d.int.x, d.int.y, d.int.z)
      });
    });
  }

  function setActiveLocation(locId) {
    activeLocation = locationGroups[locId] ? locId : "exterior";
    const isExt = activeLocation === "exterior";

    if (exteriorRoot) exteriorRoot.visible = isExt;
    if (exteriorShellGroup) exteriorShellGroup.visible = isExt;

    Object.keys(locationGroups).forEach(id => {
      locationGroups[id].visible = (id === activeLocation);
    });

    Object.keys(locationLights).forEach(id => {
      const on = (id === activeLocation);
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
      if (mn.group) mn.group.visible = (mLoc === activeLocation);
    }

    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      const nLoc = n.locId || "exterior";
      if (n.group && nLoc !== activeLocation) n.group.visible = false;
    }

    doorPortals.forEach(p => {
      if (p.extCone) p.extCone.visible = isExt;
      if (p.intCone) p.intCone.visible = (p.id === activeLocation);
    });

    signifierRings.forEach(r => {
      const rLoc = r.userData?.locId || "exterior";
      r.visible = (rLoc === activeLocation);
    });
    redArrows.forEach(a => {
      const aLoc = a.userData?.locId || "exterior";
      a.visible = (aLoc === activeLocation);
    });

    updateDynamicLightPool(player.pos, true);
  }

  function startDoorTransition(portal, entering) {
    if (state.doorTransition) return;
    const src = entering ? portal.ext : portal.int;
    const dest = entering ? portal.enterDest : portal.exitDest;
    const targetLoc = entering ? portal.id : "exterior";
    state.doorTransition = {
      portal,
      entering,
      targetLoc,
      src,
      dest,
      elapsed: 0,
      duration: 1.25,
      swapped: false
    };
    player.vel.set(0, 0, 0);
    if (window.AudioEngine?.playCarDoor) window.AudioEngine.playCarDoor();
  }

  function updateDoorTransition(dt) {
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

      // Câmara de cima a filmar o personagem a abrir a porta!
      const backX = -Math.sin(tr.src.doorYaw) * 1.35;
      const backZ = -Math.cos(tr.src.doorYaw) * 1.35;
      camera.position.set(tr.src.x + backX, tr.src.y + 4.45, tr.src.z + backZ);
      camera.lookAt(player.pos.x, player.pos.y + 1.05, player.pos.z);

      if (curtain && u >= 0.34) curtain.classList.add("active");
      if (u >= 0.56) {
        tr.swapped = true;
        setActiveLocation(tr.targetLoc);
        player.pos.set(tr.dest.x, tr.dest.y, tr.dest.z);
        player.vel.set(0, 0, 0);
        player.yaw = tr.dest.yaw;
        if (player.loco) player.loco.yaw = tr.dest.yaw;
        camYaw = tr.dest.yaw + Math.PI;
        camPitch = 0.16;
        if (player.group) {
          player.group.position.copy(player.pos);
          player.group.rotation.y = player.yaw;
        }
        state.elevatorFloor = (tr.dest.y > 2) ? 1 : 0;
        state.elevatorY = state.elevatorFloor ? 4.2 : 0;
        UIShell.showFeedback(tr.entering ? `A entrar em ${tr.portal.label}` : "Saíste para a rua", "info", false);
      }
    } else {
      if (curtain && u >= 0.68) curtain.classList.remove("active");
      const dirX = Math.sin(camYaw) * Math.cos(camPitch);
      const dirY = Math.sin(camPitch);
      const dirZ = Math.cos(camYaw) * Math.cos(camPitch);
      const pivot = new THREE.Vector3(player.pos.x, player.pos.y + 1.48, player.pos.z);
      camera.position.copy(pivot).addScaledVector(new THREE.Vector3(dirX, dirY, dirZ), 3.1);
      camera.lookAt(pivot);
    }

    if (u >= 1) {
      if (curtain) curtain.classList.remove("active");
      state.doorTransition = null;
      doorCooldown = 1.65;
    }
    return true;
  }

  // ---------- MARCADORES 3D ----------
  function createRedObjectArrow(x, y, z, locId = "exterior") {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xff2e44 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 8), mat);
    cone.rotation.x = Math.PI; cone.position.y = -0.14; g.add(cone);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 8), mat);
    stem.position.y = 0.22; g.add(stem);
    g.position.set(x, y, z); g.userData.baseY = y; g.userData.locId = locId;
    scene.add(g); redArrows.push(g);
    return g;
  }

  function createSignifierRing(x, y, z, colorHex = 0xf2b705, radius = 0.72, locId = "exterior") {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.72, radius, 28), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y, z);
    ring.userData = { baseX: x, baseY: y, baseZ: z, locId };
    scene.add(ring);
    signifierRings.push(ring);
    return ring;
  }

  function createBlueMissionCylinder() {
    const canvas = document.createElement("canvas");
    canvas.width = 64; canvas.height = 128;
    const c = canvas.getContext("2d");
    const grad = c.createLinearGradient(0, 128, 0, 0);
    grad.addColorStop(0.0, "rgba(30, 165, 255, 0.92)");
    grad.addColorStop(0.45, "rgba(56, 189, 248, 0.45)");
    grad.addColorStop(1.0, "rgba(56, 189, 248, 0.0)");
    c.fillStyle = grad; c.fillRect(0, 0, 64, 128);
    const tex = new THREE.CanvasTexture(canvas);
    blueCylinderMarker = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 1.85, 24, 1, true),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    blueCylinderMarker.position.set(-371.5, 1.06, 44.0);
    scene.add(blueCylinderMarker);

    // Cilindro dourado pulsante + seta sobre o NPC/destino para concluir a missão (ex.: falar com o Gerente no Music Box!)
    const gCanv = document.createElement("canvas");
    gCanv.width = 64; gCanv.height = 128;
    const gc = gCanv.getContext("2d");
    const gGrad = gc.createLinearGradient(0, 128, 0, 0);
    gGrad.addColorStop(0.0, "rgba(255, 200, 35, 0.95)");
    gGrad.addColorStop(0.45, "rgba(242, 183, 5, 0.48)");
    gGrad.addColorStop(1.0, "rgba(242, 183, 5, 0.0)");
    gc.fillStyle = gGrad; gc.fillRect(0, 0, 64, 128);
    const gTex = new THREE.CanvasTexture(gCanv);
    goldTargetMarker = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.22, 2.05, 24, 1, true),
      new THREE.MeshBasicMaterial({ map: gTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    goldTargetMarker.visible = false;
    scene.add(goldTargetMarker);

    // Indicador dourado flutuante sobre o NPC com quem o jogador deve falar para concluir a missão!
    goldNpcArrow = new THREE.Group();
    const gArrMat = new THREE.MeshBasicMaterial({ color: 0xf2b705 });
    const gCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 8), gArrMat);
    gCone.rotation.x = Math.PI; gCone.position.y = -0.16; goldNpcArrow.add(gCone);
    const gStem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.36, 8), gArrMat);
    gStem.position.y = 0.24; goldNpcArrow.add(gStem);
    goldNpcArrow.visible = false;
    scene.add(goldNpcArrow);

    // Significantes espaciais elevados acima do piso (zero z-fighting!)
    createSignifierRing(-23.6 + HOME_OX, 4.245, 10.4 + HOME_OZ, 0xf2b705, 0.72, "hero_house"); // Piano (1.º Direito)
    createSignifierRing(-25.0 + HOME_OX, 4.225, HOME_OZ,        0xf2b705, 0.78, "hero_house"); // Elevador (1.º Andar)
    createSignifierRing(-25.8 + HOME_OX, 0.205, HOME_OZ,        0xf2b705, 0.78, "hero_house"); // Elevador (Átrio R/C)
    createSignifierRing(-19.0,           0.225, -14.7,          0xf2b705, 0.92, "musicbox");   // Gerente Music Box (M1)
    const djRingW = elToWorld(1.0, 0);
    createSignifierRing(djRingW.x,       0.70,  djRingW.z,      0xec4899, 0.95, "elecuente");  // Palco DJ (Elecuente)
  }

  // ---------- CARREGAMENTO DOS 20 MODELOS HUMANOS REAIS (person_00..19.glb) + FROTA 3D ----------
  function smoothMaterialsAndNormalize(root, targetHeight, isVehicle = false, targetLen = 4.2, frontRotY = 0) {
    root.traverse(ch => {
      if (ch.isMesh) {
        ch.castShadow = true;
        ch.receiveShadow = true;
        const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
        mats.forEach(m => {
          if (!m) return;
          if (m.map) {
            m.map.magFilter = THREE.LinearFilter;
            m.map.minFilter = THREE.LinearMipmapLinearFilter;
            m.map.anisotropy = 2;
            m.map.needsUpdate = true;
          }
          if (m.roughness !== undefined) m.roughness = isVehicle ? Math.min(0.42, m.roughness) : Math.max(0.54, m.roughness);
        });
      }
    });

    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const wrap = new THREE.Group();
    wrap.add(root);

    if (isVehicle) {
      const maxD = Math.max(size.x, size.y, size.z) || 1;
      const sc = targetLen / maxD;
      root.scale.multiplyScalar(sc);
      if (size.x > size.z * 1.15) root.rotation.y += Math.PI / 2;
      if (frontRotY) root.rotation.y += frontRotY;
      root.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(root);
      const center = new THREE.Vector3();
      box2.getCenter(center);
      root.position.set(-center.x, -box2.min.y, -center.z);
    } else {
      const h = size.y || 1.8;
      const sc = targetHeight / h;
      root.scale.multiplyScalar(sc);
      if (frontRotY) root.rotation.y += frontRotY;
      root.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(root);
      const center = new THREE.Vector3();
      box2.getCenter(center);
      // Assentar solas firmemente no solo (compensa margem da bind-pose em malhas esqueléticas)
      root.position.set(-center.x, -box2.min.y - (frontRotY ? 0.035 : 0.0), -center.z);
    }
    return wrap;
  }

  function loadGLTFAsync(url) {
    return new Promise((resolve) => {
      gltfLoader.load(url, gltf => resolve(gltf), undefined, () => resolve(null));
    });
  }

  function stripRootMotionClips(clips) {
    return (clips || []).map(cl => {
      const c = cl.clone();
      c.tracks = c.tracks.filter(tr => {
        const nm = (tr.name || "").toLowerCase();
        return !(nm.endsWith(".position") && (nm.includes("emmet_rig") || nm.includes("armature") || nm.startsWith("root.")));
      });
      return c;
    });
  }

  async function loadHumanGLB(id) {
    if (humanTemplates[id]) return humanTemplates[id];
    const url = HUMAN_CHAR_DIR + `person_${String(id).padStart(2, "0")}.glb`;
    const gltf = await loadGLTFAsync(url);
    if (gltf) {
      humanTemplates[id] = { scene: gltf.scene, clips: gltf.animations || [] };
    }
    return humanTemplates[id];
  }

  // Instancia uma das 20 personagens lisboetas reais com TODAS as animações esqueléticas nativas (idle/walk/talk/flinch/dance)!
  function createHumanInstance(modelId, heightOverride = null) {
    const meta = HUMAN_CATALOG[modelId % 20] || HUMAN_CATALOG[0];
    let src = humanTemplates[modelId];
    let isExact = true;
    if (!src) {
      isExact = false;
      const fallbackPool = meta.gender === "f" ? [10, 11, 14, 0, 1, 4] : [0, 1, 4, 10, 11, 14];
      for (const fid of fallbackPool) {
        if (humanTemplates[fid]) { src = humanTemplates[fid]; break; }
      }
    }
    if (!src) {
      const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, meta.height, 10), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
      fb.position.y = meta.height * 0.5;
      return { root: fb, mixer: null, actions: {}, currentAnim: null, setAnim: () => {}, isExact: false };
    }

    const cloned = (THREE.SkeletonUtils && src.clips.length > 0)
      ? THREE.SkeletonUtils.clone(src.scene)
      : src.scene.clone(true);

    cloned.traverse(ch => {
      if (ch.isMesh) {
        ch.castShadow = true;
        ch.receiveShadow = true;
        if (ch.material) {
          ch.material = ch.material.clone();
          if (ch.material.map) {
            ch.material.map.magFilter = THREE.LinearFilter;
            ch.material.map.minFilter = THREE.LinearMipmapLinearFilter;
            ch.material.map.anisotropy = 2;
            ch.material.map.needsUpdate = true;
          }
          if (ch.material.roughness !== undefined) ch.material.roughness = Math.max(0.55, ch.material.roughness);
        }
      }
    });

    // Todos os person_00..19.glb têm forward_axis: "-Z" -> Math.PI alinha a frente perfeitamente com +Z!
    const wrap = smoothMaterialsAndNormalize(cloned, heightOverride || meta.height, false, 4.2, Math.PI);
    const poseGroup = new THREE.Group();
    poseGroup.add(wrap);

    const rig = window.PlayerLocomotion ? window.PlayerLocomotion.captureRigThree(cloned, Math.PI, false) : null;
    const actions = {};
    let mixer = null;
    if (src.clips.length > 0) {
      const cleanClips = stripRootMotionClips(src.clips);
      mixer = new THREE.AnimationMixer(cloned);
      const findClip = (name) => cleanClips.find(c => (c.name || "").toLowerCase() === name)
        || cleanClips.find(c => (c.name || "").toLowerCase().includes(name));
      ["idle", "walk", "run", "talk", "flinch", "dance"].forEach(an => {
        const cl = findClip(an);
        if (cl) actions[an] = mixer.clipAction(cl);
      });
    }

    const ctrl = {
      root: poseGroup,
      rig,
      mixer,
      actions,
      currentAnim: null,
      isExact,
      setAnim(name, timeScale = 1.0) {
        const next = actions[name] || actions.idle || actions.walk;
        if (!next) return;
        next.timeScale = timeScale;
        if (ctrl.currentAnim === next) return;
        if (ctrl.currentAnim) ctrl.currentAnim.fadeOut(0.22);
        next.reset().fadeIn(0.22).play();
        ctrl.currentAnim = next;
      }
    };
    return ctrl;
  }

  // Substitui discretamente o modelo de um NPC/Dançarino assim que o seu person_XX.glb específico terminar de carregar em background!
  function upgradeEntityHumanModel(ent, defaultAnim = "walk") {
    if (!ent || ent.isExact || !humanTemplates[ent.modelId]) return;
    const inst = createHumanInstance(ent.modelId);
    if (ent.model && ent.group) ent.group.remove(ent.model);
    ent.model = inst.root;
    ent.rig = inst.rig;
    ent.mixer = inst.mixer;
    ent.actions = inst.actions;
    ent.setAnim = inst.setAnim;
    ent.isExact = true;
    ent.group.add(inst.root);
    if (!ent.inCar) ent.setAnim(defaultAnim, ent.animSpeed || 1.0);
  }

  async function loadRemainingHumansInBackground() {
    const rest = [2, 3, 5, 6, 7, 8, 9, 12, 13, 15, 16, 17, 18, 19];
    for (let i = 0; i < rest.length; i += 4) {
      const chunk = rest.slice(i, i + 4);
      await Promise.all(chunk.map(id => loadHumanGLB(id)));
      for (const k in missionNpcs) upgradeEntityHumanModel(missionNpcs[k], "idle");
      for (const n of npcs) upgradeEntityHumanModel(n, n.mode === "walk" ? "walk" : (n.mode === "talk" ? "talk" : "idle"));
      for (const d of clubDancers) upgradeEntityHumanModel(d, "dance");
    }
  }

  // Instancia o protagonista Nero Dancho (rigged completo para locomoção & condução!)
  function createProtagonistInstance(height = 1.82) {
    const src = templates.protag;
    if (!src) {
      const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.75, 12), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
      fb.position.y = 0.88;
      return { root: fb, mixer: null, walkAction: null, armatureNode: null, rig: null };
    }
    const cloned = (THREE.SkeletonUtils && src.clips.length > 0)
      ? THREE.SkeletonUtils.clone(src.scene)
      : src.scene.clone(true);

    let armatureNode = null;
    cloned.traverse(ch => {
      const nm = (ch.name || "").toLowerCase();
      if (nm.includes("emmet_rig") || nm.includes("armature")) {
        armatureNode = ch;
        ch.position.x = 0; ch.position.z = 0;
      }
      if (ch.isMesh) {
        ch.castShadow = true; ch.receiveShadow = true;
        if (ch.material) {
          ch.material = ch.material.clone();
          if (ch.material.map) {
            ch.material.map.magFilter = THREE.LinearFilter;
            ch.material.map.minFilter = THREE.LinearMipmapLinearFilter;
            ch.material.map.anisotropy = 2;
            ch.material.map.needsUpdate = true;
          }
          if (ch.material.roughness !== undefined) ch.material.roughness = 0.62;
        }
      }
    });

    const wrap = smoothMaterialsAndNormalize(cloned, height, false, 4.2, 0);
    const poseGroup = new THREE.Group();
    poseGroup.add(wrap);

    let mixer = null, walkAction = null;
    const rig = window.PlayerLocomotion ? window.PlayerLocomotion.captureRigThree(cloned, 0, true) : null;
    if (src.clips.length > 0) {
      const cleanClips = stripRootMotionClips(src.clips);
      mixer = new THREE.AnimationMixer(cloned);
      walkAction = mixer.clipAction(cleanClips[0]);
      walkAction.play();
      walkAction.time = 0;
      walkAction.timeScale = 0;
    }
    return { root: poseGroup, mixer, walkAction, armatureNode, rig };
  }

  async function preloadAllRealModels() {
    UIShell.setLoading("A carregar personagens e carros 3D da Pink Street...");
    const track = (p, label) => p.then(r => { window.LoadingScreen?.step(`A carregar ${label}...`); return r; });
    const [protag, h0, h1, h4, h10, h11, h14, monza, carB, carS, carH] = await Promise.all([
      track(loadGLTFAsync(BASE_CHAR_DIR + "personagem_m_andar.glb"), "Nero Dancho 3D"),
      track(loadHumanGLB(0), "Habitantes Pink Street (1/6)"),
      loadHumanGLB(1),
      loadHumanGLB(4),
      track(loadHumanGLB(10), "Habitantes Pink Street (4/6)"),
      loadHumanGLB(11),
      loadHumanGLB(14),
      track(loadGLTFAsync(VEH_BASE + "monza_sle_84.glb"), "Monza SL/E 84"),
      track(loadGLTFAsync(VEH_BASE + "car_blender.glb"), "Táxi de Lisboa"),
      track(loadGLTFAsync(VEH_BASE + "car.gltf"), "Sedan Urbano"),
      track(loadGLTFAsync(VEH_BASE + "car_hatchback.gltf"), "Hatchback Cais")
    ]);

    if (protag) templates.protag = { scene: protag.scene, clips: protag.animations || [] };
    if (monza) templates.monza = smoothMaterialsAndNormalize(monza.scene, 1.4, true, 4.28, Math.PI);
    if (carB) templates.carBlender = smoothMaterialsAndNormalize(carB.scene, 1.4, true, 4.25, Math.PI);
    if (carS) templates.carSedan = smoothMaterialsAndNormalize(carS.scene, 1.4, true, 4.2, 0);
    if (carH) templates.carHatch = smoothMaterialsAndNormalize(carH.scene, 1.4, true, 3.95, 0);

    spawnPlayer(state.protagonist);
    spawnWorldNPCs();
    populateVehicles();
    setActiveLocation("hero_house");
    UIShell.setLoading(null);

    // Carregar silenciosamente os restantes 14 modelos humanos reais (person_02..19.glb) para máxima diversidade na rua!
    loadRemainingHumansInBackground();
  }

  function spawnPlayer() {
    if (!scene) return;
    if (!player.group) {
      player.group = new THREE.Group();
      player.group.position.copy(player.pos);
      scene.add(player.group);
    }
    if (player.model) {
      player.group.remove(player.model);
      player.model = null;
    }
    const inst = createProtagonistInstance(1.82);
    player.model = inst.root;
    player.mixer = inst.mixer;
    player.walkAction = inst.walkAction;
    player.armatureNode = inst.armatureNode;
    player.rig = inst.rig;
    player.loco.yaw = player.yaw;
    player.loco.vx = 0; player.loco.vz = 0; player.loco.speed = 0; player.loco.walkWeight = 0;
    player.group.add(inst.root);
  }

  // Cota exata do solo para pés de NPCs nunca flutuarem!
  function getNPCGroundY(x, z) {
    if (x >= -27.9 && x <= -10.1 && z >= -20.6 && z <= -5.0) return 0.20; // Interior Music Box
    const el = worldToEl(x, z);
    if (el.x >= -23.8 && el.x <= 3.9 && Math.abs(el.z) <= 13.8) return 0.22; // Interior Elecuente (rodada 33.75°)
    const gr = worldToGar(x, z);
    if (gr.x >= 6.0 && gr.x <= 32.3 && gr.z >= -22.0 && gr.z <= -0.7) return 0.16; // Interior Garagem (Pátio NE)
    if (masterplanGetSidewalkY) { const swy = masterplanGetSidewalkY(x, z); if (swy > 0) return swy; }
    if (x >= -71.0 && x <= 203.0 && z >= -5.2 && z <= 2.5) return 0.05;   // Pink Street (7.50m)
    if (z >= 130.0) return 0.03; // Grande Passadiço Ribeirinho
    return 0.05;
  }

  // ---------- POVOAMENTO VIVO DO MAPA (OTIMIZADO PARA PCs MAIS FRACOS!) ----------
  function spawnWorldNPCs() {
    // 1. 5 NPCs de Missão (posições auditadas 100% sobre piais/interiores!)
    const elPorteiro = elToWorld(-26.5, 4.0);
    const garRealizador = garToWorld(36.5, -16.69);
    const mSpecs = [
      { key: "m1_start",      locId: "exterior", name: "Amigo da Esquina",     modelId: 4, x: -371.5,          z: 44.0,            yaw: Math.PI * 0.5 },
      { key: "m1_gerente",    locId: "musicbox", name: "Gerente do Music Box", modelId: 1, x: -19.0,           z: -14.7,           yaw: 0 },
      { key: "m2_promotor",   locId: "exterior", name: "Contacto da Noite",    modelId: 5, x: 78.0,            z: -1.35,           yaw: -Math.PI * 0.5 },
      { key: "m2_porteiro",   locId: "exterior", name: "Porteiro Elecuente",   modelId: 2, x: elPorteiro.x,    z: elPorteiro.z,    yaw: -Math.PI * 0.5 + SLANT_YAW },
      { key: "m3_realizador", locId: "exterior", name: "Realizador Videoclip", modelId: 9, x: garRealizador.x, z: garRealizador.z, yaw: Math.PI * 0.5 + SLANT_YAW }
    ];
    mSpecs.forEach(sp => {
      const g = new THREE.Group();
      g.position.set(sp.x, getNPCGroundY(sp.x, sp.z), sp.z);
      g.rotation.y = sp.yaw;
      scene.add(g);
      const inst = createHumanInstance(sp.modelId);
      inst.setAnim("idle", 1.0);
      g.add(inst.root);
      missionNpcs[sp.key] = {
        ...sp, group: g, model: inst.root, mixer: inst.mixer, actions: inst.actions,
        setAnim: inst.setAnim, isExact: inst.isExact, animSpeed: 1.0
      };
    });

    const addStreetNPC = (cfg) => {
      const meta = HUMAN_CATALOG[cfg.modelId % 20];
      const grp = window.NPCVariants?.getGroup ? window.NPCVariants.getGroup(meta.style) : { id: "normal", label: meta.style, speedMult: 1.0, reactMode: "startled" };
      const g = new THREE.Group();
      const startX = cfg.ax !== undefined ? cfg.ax : cfg.x;
      const startZ = cfg.az !== undefined ? cfg.az : cfg.z;
      const yBase = getNPCGroundY(startX, startZ);
      g.position.set(startX, yBase, startZ);
      if (cfg.yaw !== undefined) g.rotation.y = cfg.yaw;
      scene.add(g);
      const inst = createHumanInstance(cfg.modelId);
      const startAnim = cfg.mode === "walk" ? "walk" : (cfg.mode === "talk" ? "talk" : "idle");
      const speed = (cfg.speed || (1.35 + (cfg.modelId % 4) * 0.14)) * (grp.speedMult || 1.0);
      inst.setAnim(startAnim, cfg.mode === "walk" ? speed / 1.52 : 1.0);
      g.add(inst.root);
      npcs.push({
        name: cfg.name || `${meta.style} · ${meta.label}`,
        locId: cfg.locId || "exterior",
        groupId: grp.id,
        groupLabel: grp.label,
        behavior: grp,
        modelId: cfg.modelId,
        mode: cfg.mode || "walk",
        group: g, model: inst.root, pos: g.position,
        ax: startX, az: startZ,
        bx: cfg.bx !== undefined ? cfg.bx : startX,
        bz: cfg.bz !== undefined ? cfg.bz : startZ,
        t: cfg.tInit !== undefined ? cfg.tInit : Math.random(),
        dir: cfg.dir || 1,
        speed,
        animSpeed: cfg.mode === "walk" ? speed / 1.52 : 1.0,
        baseYaw: cfg.yaw || 0,
        mixer: inst.mixer, actions: inst.actions, setAnim: inst.setAnim, isExact: inst.isExact,
        flinchTimer: 0, fleeTimer: 0, confrontTimer: 0, talkPauseTimer: 0, activeAI: false
      });
    };

    // 2. 16 Peões distribuídos pela Pink Street (Z=-1.35), Passadiço, Casa de Nero, Travessas Amarelas e Pátio NE!
    const walkers = [
      // Pink Street sob os guarda-chuvas coloridos (Z = -1.35 ± 1.8 m!)
      { modelId: 10, ax: -46,  az: -2.6, bx: 30,   bz: -2.6, tInit: 0.20, dir: 1 },
      { modelId: 3,  ax: -35,  az:  0.6, bx: 85,   bz:  0.6, tInit: 0.55, dir: -1 },
      { modelId: 13, ax: 15,   az: -2.2, bx: 135,  bz: -2.2, tInit: 0.35, dir: 1 },
      { modelId: 6,  ax: 55,   az:  0.4, bx: 192,  bz:  0.4, tInit: 0.72, dir: -1 },
      { modelId: 16, ax: 95,   az: -1.4, bx: 195,  bz: -1.4, tInit: 0.45, dir: 1 },
      { modelId: 7,  ax: -50,  az: -0.2, bx: 115,  bz: -0.2, tInit: 0.85, dir: -1 },
      // Passadiço Ribeirinho reduzido a metade junto às 7 zonas de roulottes (Z = 146..152 e 197.5!)
      { modelId: 12, ax: -290, az: 150,   bx: -80,  bz: 150,   tInit: 0.30, dir: 1 },
      { modelId: 15, ax: -60,  az: 146,   bx: 140,  bz: 146,   tInit: 0.60, dir: -1 },
      { modelId: 17, ax: 60,   az: 152,   bx: 190,  bz: 152,   tInit: 0.25, dir: 1 },
      { modelId: 4,  ax: -90,  az: 197.5, bx: 180,  bz: 197.5, tInit: 0.70, dir: -1 },
      // Pial da Casa de Nero (X = -371.6) & Pial da Rua Nova do Carvalho (Oeste, Z = 6.5)
      { modelId: 18, ax: -371.6, az: 41,  bx: -371.6, bz: 73,  tInit: 0.42, dir: 1 },
      { modelId: 8,  ax: -325,   az: 6.5, bx: -215,   bz: 6.5, tInit: 0.50, dir: 1 },
      // Travessas amarelas pedonais (X = 32.54 e X = 124.75!)
      { modelId: 11, ax: 32.54,  az: -40, bx: 32.54,  bz: 45, tInit: 0.30, dir: 1 },
      { modelId: 19, ax: 124.75, az: -40, bx: 124.75, bz: 45, tInit: 0.65, dir: -1 },
      // Bairro Noroeste (Travessa de São Paulo Z = -128.38) & Pátio Nordeste (PED[0])
      { modelId: 0,  ax: -340, az: -128.38, bx: -165,   bz: -128.38, tInit: 0.40, dir: 1 },
      { modelId: 14, ax: 192,  az: -188,    bx: 230,    bz: -130,    tInit: 0.50, dir: -1 }
    ];
    walkers.forEach(w => addStreetNPC({ ...w, mode: "walk" }));

    // 3. 12 Lisboetas em 6 pares a conversar junto aos bares, esplanadas e barracas do passadiço (`talk`!)
    const elChatA = elToWorld(-26.5, -5.5);
    const elChatB = elToWorld(-27.7, -4.7);
    const socialPairs = [
      // Esplanada do Bar Music Box (Pink Street)
      { mA: 14, xA: -21.5,     zA: -3.2,      mB: 8,  xB: -20.2,     zB: -3.6 },
      // Centro da Pink Street sob os guarda-chuvas
      { mA: 15, xA: 52.0,      zA: -2.2,      mB: 0,  xB: 53.3,      zB: -1.8 },
      // Frente à Discoteca Elecuente
      { mA: 13, xA: elChatA.x, zA: elChatA.z, mB: 3,  xB: elChatB.x, zB: elChatB.z },
      // Esquina da Pensão Amor (pial Rua Nova Carvalho Oeste)
      { mA: 11, xA: -102.0,    zA: 6.4,       mB: 5,  xB: -100.7,    zB: 6.1 },
      // Esplanada da Tasca do Cais (pial Rua Bernardino Costa)
      { mA: 18, xA: 193.9,     zA: 106.0,     mB: 9,  xB: 193.9,     zB: 107.3 },
      // Barracas do Passadiço junto ao Rio Tejo
      { mA: 19, xA: 82.0,      zA: 150.0,     mB: 6,  xB: 83.3,      zB: 149.5 }
    ];
    socialPairs.forEach(pr => {
      const yawA = Math.atan2(pr.xB - pr.xA, pr.zB - pr.zA);
      const yawB = Math.atan2(pr.xA - pr.xB, pr.zA - pr.zB);
      addStreetNPC({ modelId: pr.mA, x: pr.xA, z: pr.zA, yaw: yawA, mode: "talk" });
      addStreetNPC({ modelId: pr.mB, x: pr.xB, z: pr.zB, yaw: yawB, mode: "talk" });
    });

    // 4. Barmen & Seguranças dos espaços visitáveis (Barmen dentro de cada bar só aparecem no interior!)
    const elSeg = elToWorld(-26.5, -4.0);
    addStreetNPC({ name: "Barman · Music Box",     locId: "musicbox", modelId: 0, x: -19.0,       z: -18.7,        yaw: 0,                        mode: "idle" });
    const paBarmanPt = paToWorld(0, -5.5);
    addStreetNPC({ name: "Barman · Pensão Amor",   locId: "pensao",   modelId: 2, x: paBarmanPt.x, z: paBarmanPt.z, yaw: PA_YAW,                   mode: "idle" });
    addStreetNPC({ name: "Taberneiro · Tasca",     locId: "tasca",    modelId: 4, x: 211.0,       z: 110.2,        yaw: -Math.PI * 0.5,           mode: "idle" });
    addStreetNPC({ name: "Segurança · Elecuente",  locId: "exterior", modelId: 2, x: elSeg.x,     z: elSeg.z,      yaw: -Math.PI * 0.5 + SLANT_YAW, mode: "idle" });
    addStreetNPC({ name: "Taberneiro · Tasca Cais",locId: "exterior", modelId: 7, x: 193.9,       z: 112.0,        yaw: -Math.PI * 0.5,           mode: "idle" });

    // 5. 12 Dançarinos dinâmicos dentro da Discoteca «Elecuente» (só renderizam quando estamos na Elecuente!)
    const elDoorSpawn = elToWorld(-26.5, 0);
    for (let d = 0; d < 12; d++) {
      const g = new THREE.Group();
      const spot = elToWorld(-14.5 + (d % 4) * 3.0, -6.5 + Math.floor(d / 4) * 4.5);
      const activeInit = d < state.elecuenteCrowdTarget;
      g.position.set(activeInit ? spot.x : elDoorSpawn.x, 0.22, activeInit ? spot.z : elDoorSpawn.z);
      g.visible = activeInit;
      (locationGroups.elecuente || scene).add(g);
      const modelId = (d * 3 + 1) % 20;
      const danceProfile = window.NpcVariants?.pickPartyDanceProfile
        ? window.NpcVariants.pickPartyDanceProfile()
        : { id: "shy_dancing_1", bpm: 132, animSpeed: 0.78, swayAmp: 0.036, bounceAmp: 0.014, yawAmp: 0.07 };
      const inst = createHumanInstance(modelId);
      inst.setAnim("dance", danceProfile.animSpeed);
      g.add(inst.root);
      clubDancers.push({
        modelId, group: g, model: inst.root, homeX: spot.x, homeZ: spot.z,
        mixer: inst.mixer, actions: inst.actions, setAnim: inst.setAnim, isExact: inst.isExact,
        danceProfile, animSpeed: danceProfile.animSpeed, phase: d * 0.8
      });
    }
  }

  // ---------- FROTA 100% MODELOS 3D BLENDER REAIS NA PINK STREET & CAIS DO SODRÉ ----------
  function tintVehicleModel(clone, hex, isTaxi = false) {
    clone.traverse(ch => {
      if (ch.isMesh && ch.material) {
        ch.material = ch.material.clone();
        const nm = (ch.name + " " + (ch.material.name || "")).toLowerCase();
        if (nm.includes("glass") || nm.includes("window") || nm.includes("vidro") || nm.includes("windshield")) {
          ch.material.transparent = true;
          ch.material.opacity = 0.36;
          ch.material.depthWrite = false;
          return;
        }
        if (isTaxi) {
          if (nm.includes("roof") || nm.includes("top") || nm.includes("cabin")) {
            ch.material.color?.set("#178048");
          } else if (!nm.includes("wheel") && !nm.includes("tire") && !nm.includes("light")) {
            ch.material.color?.set("#14161b");
          }
        } else if (hex && !nm.includes("wheel") && !nm.includes("tire") && !nm.includes("light") && !nm.includes("chrome")) {
          if (ch.material.color) ch.material.color.lerp(new THREE.Color(hex), 0.72);
        }
      }
    });
  }

  function getCarGroundY(x, z) {
    const gr = worldToGar(x, z);
    if (gr.x >= 6.0 && gr.x <= 32.3 && gr.z >= -22.0 && gr.z <= -0.7) return 0.16; // Garagem do Videoclip (Pátio NE)
    return 0.06;
  }

  function createVehicleEntity(opts) {
    const g = new THREE.Group();
    const bodyHolder = new THREE.Group();
    g.add(bodyHolder);

    const kind = (opts.kind || "sedan").toLowerCase();
    const sculptedKinds = ["compact", "wagon", "suv", "pickup", "police"];
    let cloneRef = null;

    if (sculptedKinds.includes(kind) && window.CarPhysicsFX?.buildSculptedCarModel) {
      cloneRef = window.CarPhysicsFX.buildSculptedCarModel(THREE, kind, opts.colorHex);
      bodyHolder.add(cloneRef);
    } else {
      let tpl = null;
      if (kind === "monza") tpl = templates.monza || templates.carBlender;
      else if (kind === "taxi") tpl = templates.carBlender || templates.carSedan || templates.monza;
      else if (kind === "hatch" || kind === "coupe") tpl = templates.carHatch || templates.carBlender || templates.monza;
      else tpl = templates.carSedan || templates.carBlender || templates.monza;
      if (tpl) {
        const clone = tpl.clone(true);
        tintVehicleModel(clone, opts.colorHex, kind === "taxi");
        bodyHolder.add(clone);
        cloneRef = clone;
      }
    }

    const groundY = getCarGroundY(opts.x, opts.z);
    g.position.set(opts.x, groundY, opts.z);
    g.rotation.y = opts.yaw || 0;
    scene.add(g);

    // MEDIÇÃO REAL POR RAYCAST NA MALHA 3D DO CARRO — COLA FARÓIS, PEÇAS DESTACÁVEIS E COTA DO TEJADILHO!
    let vBox = new THREE.Box3(new THREE.Vector3(-0.9, 0, -2.1), new THREE.Vector3(0.9, 1.4, 2.1));
    const vSize = new THREE.Vector3(1.8, 1.4, 4.2);
    if (cloneRef) {
      const savedRot = g.rotation.y;
      g.rotation.y = 0;
      g.updateMatrixWorld(true);
      vBox.setFromObject(cloneRef);
      vBox.translate(new THREE.Vector3(-opts.x, -groundY, -opts.z));
      vBox.getSize(vSize);
      g.rotation.y = savedRot;
      g.updateMatrixWorld(true);
    }

    const probeLocalSurface = (hx, targetY, isFront, fallbackZ) => {
      if (!cloneRef) return { y: targetY, z: fallbackZ };
      const savedPos = g.position.clone();
      const savedRot = g.rotation.y;
      g.position.set(0, 0, 0);
      g.rotation.y = 0;
      g.updateMatrixWorld(true);
      const rc = new THREE.Raycaster();
      const startZ = isFront ? (vBox.max.z + 1.2) : (vBox.min.z - 1.2);
      const dirZ = isFront ? -1 : 1;
      const yOffsets = [0, -0.08, 0.08, -0.16, 0.16, -0.24];
      const xOffsets = [0, (hx < 0 ? 0.10 : -0.10)];
      let hitPt = null;
      for (let yi = 0; yi < yOffsets.length && !hitPt; yi++) {
        for (let xi = 0; xi < xOffsets.length && !hitPt; xi++) {
          rc.set(new THREE.Vector3(hx + xOffsets[xi], targetY + yOffsets[yi], startZ), new THREE.Vector3(0, 0, dirZ));
          const hits = rc.intersectObject(cloneRef, true);
          if (hits.length > 0) hitPt = hits[0].point;
        }
      }
      g.position.copy(savedPos);
      g.rotation.y = savedRot;
      g.updateMatrixWorld(true);
      if (hitPt) return { y: hitPt.y, z: hitPt.z + (isFront ? 0.002 : -0.002) };
      return { y: targetY, z: fallbackZ };
    };

    const frontYBase = vBox.min.y + vSize.y * 0.44;
    const rearYBase = vBox.min.y + vSize.y * 0.46;
    const headXs = [-vSize.x * 0.29, vSize.x * 0.29];
    const headMat = new THREE.MeshBasicMaterial({ color: 0xffecc7, transparent: true, opacity: opts.ai ? 0.92 : 0.0, depthWrite: false });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xcc1f2a, transparent: true, opacity: opts.ai ? 0.90 : 0.0, depthWrite: false });
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffebb8, map: getDiffuseBeamTex(), transparent: true, opacity: opts.ai ? 0.16 : 0.0,
      depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
    });
    const roadGlowMat = new THREE.MeshBasicMaterial({
      color: 0xffebb8, map: getDiffuseHaloTex(), transparent: true, opacity: opts.ai ? 0.14 : 0.0,
      depthWrite: false, blending: THREE.AdditiveBlending
    });
    const headHaloMat = new THREE.SpriteMaterial({
      map: getDiffuseHaloTex(), color: 0xffe9b5, transparent: true, opacity: opts.ai ? 0.34 : 0.0,
      depthWrite: false, blending: THREE.AdditiveBlending
    });
    const tailHaloMat = new THREE.SpriteMaterial({
      map: getDiffuseHaloTex(), color: 0xff2b3a, transparent: true, opacity: opts.ai ? 0.22 : 0.0,
      depthWrite: false, blending: THREE.AdditiveBlending
    });
    const beamGeo = new THREE.ConeGeometry(2.05, 11.5, 18, 1, true);
    beamGeo.rotateX(-Math.PI / 2);

    const lensW = 0.20, lensH = 0.095;
    let noseZ = vBox.max.z * 0.85;
    let lightY = frontYBase;
    const headLensMeshes = [], headHaloSprites = [], tailLensMeshes = [];

    headXs.forEach(hx => {
      const fHit = probeLocalSurface(hx, frontYBase, true, vBox.max.z * 0.94);
      const rHit = probeLocalSurface(hx, rearYBase, false, vBox.min.z * 0.94);
      noseZ = fHit.z;
      lightY = fHit.y;

      const lens = new THREE.Mesh(new THREE.BoxGeometry(lensW, lensH, 0.014), headMat);
      lens.position.set(hx, fHit.y, fHit.z); bodyHolder.add(lens); headLensMeshes.push(lens);
      const hHalo = new THREE.Sprite(headHaloMat);
      hHalo.position.set(hx, fHit.y, fHit.z + 0.025); hHalo.scale.set(1.08, 1.08, 1); bodyHolder.add(hHalo); headHaloSprites.push(hHalo);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(hx, fHit.y - 0.12, fHit.z + 5.75); beam.rotation.x = 0.06; bodyHolder.add(beam);

      const tail = new THREE.Mesh(new THREE.BoxGeometry(lensW * 0.92, lensH * 0.92, 0.014), tailMat);
      tail.position.set(hx, rHit.y, rHit.z); bodyHolder.add(tail); tailLensMeshes.push(tail);
      const tHalo = new THREE.Sprite(tailHaloMat);
      tHalo.position.set(hx, rHit.y, rHit.z - 0.025); tHalo.scale.set(0.90, 0.90, 1); bodyHolder.add(tHalo);
    });
    const roadGlow = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 12.2), roadGlowMat);
    roadGlow.rotation.x = -Math.PI / 2;
    roadGlow.position.set(0, 0.06, noseZ + 5.8);
    bodyHolder.add(roadGlow);

    const v = {
      id: "veh_" + vehicles.length,
      name: opts.name || (window.CarPhysicsFX?.getTune(kind).label || "Monza SL/E 84"),
      kind,
      group: g, bodyHolder, modelRoot: cloneRef, pos: g.position,
      yaw: opts.yaw || 0,
      speed: opts.ai ? (opts.cruiseSpeed || 11.0) : 0,
      roll: 0, pitch: 0,
      maxSpeed: 28, accel: 12.5, radius: 1.9,
      noseZ, lightY, headMat, beamMat, tailMat, roadGlowMat, headHaloMat, tailHaloMat,
      headLensMeshes, headHaloSprites, tailLensMeshes,
      ai: !!opts.ai,
      aiAxis: opts.aiAxis || "x",
      dirZ: opts.dirZ || 0,
      dirX: opts.dirX || 1,
      minLoop: opts.minLoop !== undefined ? opts.minLoop : -156,
      maxLoop: opts.maxLoop !== undefined ? opts.maxLoop : 156,
      cruiseSpeed: opts.cruiseSpeed || 11.0,
      honkCooldown: 0
    };
    if (window.CarPhysicsFX?.initCarDynamicState) {
      window.CarPhysicsFX.initCarDynamicState(v, vBox, vSize, opts.colorHex, THREE);
    }
    vehicles.push(v);
    registerEditable(g, v.name, "veiculo", opts.colorHex || "#cccccc");
    return v;
  }

  function populateVehicles() {
    // 1. 6 Carros Livres Estacionados Conduzíveis ([F]) na Casa de Nero, Parques e Pátio NE (0 carros a tapar faixas!)
    const hatchGar = garToWorld(42.0, -16.69);
    [
      { kind: "monza",   name: "Monza SL/E 84 (Clássico)",       x: -368.5,     z: 58.0,       yaw: 0,                          colorHex: null },
      { kind: "compact", name: "Compacto Citadino (Parque O.)",  x: -385.0,     z: -34.0,      yaw: Math.PI * 0.5,              colorHex: "#d4a020" },
      { kind: "police",  name: "Polícia Municipal PSP Lisboa",   x: 92.0,       z: 111.2,      yaw: Math.PI,                    colorHex: "#f2f4f8" },
      { kind: "taxi",    name: "Táxi de Lisboa (Parque Sul)",    x: 98.0,       z: 111.2,      yaw: Math.PI,                    colorHex: "#14161b" },
      { kind: "hatch",   name: "Hatchback Vermelho Videoclip",   x: hatchGar.x, z: hatchGar.z, yaw: SLANT_YAW - Math.PI * 0.5,  colorHex: "#b92b27" },
      { kind: "wagon",   name: "Carrinha Familiar Prata",        x: 62.0,       z: 95.4,       yaw: 0,                          colorHex: "#9aa4b2" }
    ].forEach(e => createVehicleEntity({ ...e, ai: false }));

    // 2. SISTEMA DE IA DE CONDUTORES NPC NO CIRCUITO FECHADO EXATO DO PDF + PARQUE SUL (30×10)!
    if (!window.NPCTrafficAI) return;
    trafficAI = window.NPCTrafficAI.createManager({
      THREE,
      vehicles,
      npcs,
      player,
      getCarGroundY,
      getNPCGroundY,
      isHumanSpotClear,
      resolveCollisions,
      showNpcChatter: (who, line) => UIShell.showNpcChatter(who, line)
    });

    const createDriverNPC = (modelId) => {
      const meta = HUMAN_CATALOG[modelId % 20];
      const grp = window.NPCVariants?.getGroup ? window.NPCVariants.getGroup(meta.style) : { id: "normal", label: meta.style, speedMult: 1.0, reactMode: "startled" };
      const g = new THREE.Group();
      scene.add(g);
      const inst = createHumanInstance(modelId);
      const spd = (1.42 + (modelId % 4) * 0.12) * (grp.speedMult || 1.0);
      g.add(inst.root);
      const npc = {
        name: `Condutor · ${meta.label}`,
        groupId: grp.id,
        groupLabel: grp.label,
        behavior: grp,
        modelId,
        mode: "driver_ai",
        inCar: true,
        group: g, model: inst.root, rig: inst.rig, pos: g.position,
        ax: 0, az: 0, bx: 0, bz: 0, t: 0, dir: 1,
        speed: spd, animSpeed: spd / 1.52, baseYaw: 0,
        mixer: inst.mixer, actions: inst.actions, setAnim: inst.setAnim, isExact: inst.isExact,
        flinchTimer: 0, fleeTimer: 0, confrontTimer: 0, talkPauseTimer: 0, activeAI: true
      };
      npcs.push(npc);
      return npc;
    };

    // 8 Carros vivos com condutores reais em mão direita portuguesa (estradas 8.80m 2v + 10.65m 4v = 12.50m c/ pial!)
    const driverSpecs = [
      { kind: "monza",   name: "Monza Azul Parque Sul",    color: "#294f7a", modelId: 1,  startMode: "parking_in",       parkBayId: "park_s_2", startX: 98.0,   startZ: 120.68 },
      { kind: "sedan",   name: "Sedan Clássico Noite",     color: "#2c4c7e", modelId: 14, startMode: "walking_city",     parkBayId: "park_n_2", walkStayTime: 22 },
      { kind: "taxi",    name: "Táxi Avenida Sul (Via 3)", color: "#121418", modelId: 0,  startMode: "cruising", startNode: "av_e_mid",    x: -110,   z: 126.01, yaw: Math.PI * 0.5,  wantParkDelay: 18 },
      { kind: "compact", name: "Compacto Casa de Nero",    color: "#c83834", modelId: 12, startMode: "cruising", startNode: "west_s_home", x: -368.50,z: 10.0,   yaw: 0,              wantParkDelay: 22 },
      { kind: "suv",     name: "SUV Rua da Boavista",      color: "#223452", modelId: 15, startMode: "cruising", startNode: "cs_w_diag",   x: 105,    z: 52.80,  yaw: -Math.PI * 0.5, wantParkDelay: 18 },
      { kind: "pickup",  name: "Pickup Anel Este",         color: "#7c1f28", modelId: 4,  startMode: "cruising", startNode: "el_cw_ne",    x: 188.16, z: -83.70, yaw: Math.PI * 0.35, wantParkDelay: 30 },
      { kind: "police",  name: "Patrulha PSP Cais (Via 2)",color: "#f2f4f8", modelId: 2,  startMode: "cruising", startNode: "av_w2_mid",   x: 150,    z: 123.34, yaw: -Math.PI * 0.5, wantParkDelay: 42 },
      { kind: "hatch",   name: "Hatchback Carvalho Oeste", color: "#d49a1a", modelId: 10, startMode: "cruising", startNode: "carv_e_mid",  x: -280,   z: 3.30,   yaw: Math.PI * 0.5,  wantParkDelay: 25 }
    ];

    driverSpecs.forEach(sp => {
      const car = createVehicleEntity({
        kind: sp.kind,
        name: sp.name,
        colorHex: sp.color,
        x: sp.x !== undefined ? sp.x : (sp.startX !== undefined ? sp.startX : 78.65),
        z: sp.z !== undefined ? sp.z : (sp.startZ !== undefined ? sp.startZ : 111.2),
        yaw: sp.yaw !== undefined ? sp.yaw : 0,
        ai: true
      });
      const driverNpc = createDriverNPC(sp.modelId);
      trafficAI.registerDriverCar({
        car,
        npc: driverNpc,
        startMode: sp.startMode,
        startNode: sp.startNode,
        parkBayId: sp.parkBayId,
        startX: sp.startX,
        startZ: sp.startZ,
        wantParkDelay: sp.wantParkDelay !== undefined ? sp.wantParkDelay : 25,
        walkStayTime: sp.walkStayTime !== undefined ? sp.walkStayTime : 24
      });
    });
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
      anchor: anchorPos ? new THREE.Vector3(anchorPos.x, anchorPos.y || 0, anchorPos.z) : player.pos.clone(),
      onDone
    };
    document.getElementById("cutscene-layer")?.classList.add("active");
    document.getElementById("hud-layer")?.classList.remove("visible");
    applyCutsceneShot(0);
  }

  function applyCutsceneShot(idx) {
    const cs = state.cutscene;
    if (!cs) return;
    const shot = cs.shots[idx];
    if (!shot) { endCutscene(); return; }
    const sub = document.getElementById("cutscene-subtitle");
    if (sub) sub.textContent = `${shot.speaker}: ${shot.text}`;
    if (window.AudioEngine) window.AudioEngine.playVoiceBlip(shot.speaker === "Nero Dancho" ? 210 : 175);
  }

  function endCutscene() {
    const cs = state.cutscene;
    state.cutscene = null;
    document.getElementById("cutscene-layer")?.classList.remove("active");
    document.getElementById("hud-layer")?.classList.add("visible");
    if (cs && cs.onDone) cs.onDone();
  }

  function updateCutscene(dt) {
    const cs = state.cutscene;
    if (!cs) return;
    cs.timer += dt;
    const shot = cs.shots[cs.idx];
    if (!shot) { endCutscene(); return; }
    const drift = Math.sin(cs.timer * 0.55) * 0.25;
    if (shot.camPos && shot.lookPos) {
      camera.position.set(shot.camPos.x + drift, shot.camPos.y, shot.camPos.z);
      camera.lookAt(shot.lookPos.x, shot.lookPos.y, shot.lookPos.z);
    } else {
      const a = cs.anchor;
      camera.position.set(a.x + shot.camOffset.x + drift, a.y + shot.camOffset.y, a.z + shot.camOffset.z);
      camera.lookAt(a.x + shot.lookOffset.x, a.y + shot.lookOffset.y, a.z + shot.lookOffset.z);
    }
    if (cs.timer >= shot.dur) { cs.idx++; cs.timer = 0; applyCutsceneShot(cs.idx); }
  }

  function completeCurrentMission() {
    const m = getActiveMission();
    if (!m) return;
    state.money += m.reward;
    UIShell.showMissionPassed(m.reward);
    state.missionId++;
    state.missionPhase = state.missionId <= 3 ? "wait_start" : "done_all";
    UIShell.refreshBriefing(state.missionId <= 3 ? state.missionId : 0);
  }

  function handleInteractE() {
    if (state.cutscene || window.Rhythm5Lane.isActive() || UIShell.isPaused() || state.drivingVehicle) return;
    const p = player.pos;

    // Elevador central da Casa de Nero (-28 + HOME_OX, y, HOME_OZ)
    if (Math.hypot(p.x - (-28.0 + HOME_OX), p.z - HOME_OZ) < 3.4 && p.y < 6.5) {
      if (state.elevatorMoving) { UIShell.showFeedback("🛗 Elevador em movimento...", "warn", false); return; }
      state.elevatorFloor = state.elevatorFloor === 1 ? 0 : 1;
      state.elevatorTargetY = state.elevatorFloor === 1 ? 4.2 : 0.0;
      state.elevatorMoving = true;
      player.pos.set(-28.0 + HOME_OX, state.elevatorY + 0.16, HOME_OZ);
      if (window.AudioEngine) window.AudioEngine.playElevatorBell();
      UIShell.showFeedback(state.elevatorFloor === 1 ? "🛗 A subir para o 1.º Direito" : "🛗 A descer para a rua", "info", false);
      return;
    }
    // Piano Vertical (1.º Direito)
    if (p.y > 3.2 && Math.hypot(p.x - (-23.2 + HOME_OX), p.z - (10.4 + HOME_OZ)) < 2.8) {
      window.Rhythm5Lane.open({
        mode: "piano",
        onFinish: (res) => { if (res.completed) UIShell.showFeedback(`Ensaio concluído (${res.score} pts)`, "ok", false); }
      });
      return;
    }
    // Candeeiro do Quarto 1 (1.º Direito)
    if (p.y > 3.2 && Math.hypot(p.x - (-31.2 + HOME_OX), p.z - (5.2 + HOME_OZ)) < 2.6 && bedroomLampLight) {
      state.bedroomLightOn = !state.bedroomLightOn;
      bedroomLampLight.intensity = state.bedroomLightOn ? 1.55 : 0.0;
      if (window.AudioEngine?.playToggle) window.AudioEngine.playToggle(state.bedroomLightOn);
      UIShell.showFeedback(state.bedroomLightOn ? "💡 Candeeiro aceso" : "💡 Candeeiro apagado", "info", false);
      return;
    }
    // Palco DJ da Discoteca «Elecuente» (elToWorld(1, 0) = 262.3, 0.65, -20.8)
    const djPos = elToWorld(1.0, 0);
    if (Math.hypot(p.x - djPos.x, p.z - djPos.z) < 4.5) {
      window.Rhythm5Lane.open({
        mode: "elecuente",
        onCrowdChange: (c) => { state.elecuenteCrowdTarget = c; },
        onFinish: (res) => {
          if (res.completed) {
            if (state.missionId === 2 && (state.missionPhase === "club_tour_done" || state.missionPhase === "goto_target")) completeCurrentMission();
            else { state.money += 60; UIShell.showFeedback(`Atuação Elecuente: +€60 (${res.score} pts)`, "ok", false); }
          }
        }
      });
      return;
    }
    // Missões ativas
    const m = getActiveMission();
    if (m) {
      if (state.missionPhase === "wait_start" && Math.hypot(p.x - m.startPos.x, p.z - m.startPos.z) < 3.6) {
        startCutscene(m.cutsceneStart, m.startPos, () => {
          state.missionPhase = "goto_target";
          UIShell.showMissionTitleCorner(m.title);
          UIShell.refreshBriefing(m.id);
        });
        return;
      }
      if (m.id === 1 && state.missionPhase === "goto_target" && Math.hypot(p.x - m.targetPos.x, p.z - m.targetPos.z) < 4.2) {
        startCutscene(m.cutsceneEnd, m.targetPos, completeCurrentMission);
        return;
      }
    }
    // Conversação direta com NPC próximo [E] (animação nativa `talk` + FrasesFeitas!)
    let nearestNpc = null, bestNpcD = 3.0;
    for (const npc of npcs) {
      if (!npc.group.visible || npc.inCar) continue;
      const d = Math.hypot(npc.pos.x - p.x, npc.pos.z - p.z);
      if (d < bestNpcD && Math.abs(p.y - npc.pos.y) < 1.8) { bestNpcD = d; nearestNpc = npc; }
    }
    if (nearestNpc) {
      nearestNpc.talkPauseTimer = 3.6;
      nearestNpc.group.rotation.y = Math.atan2(p.x - nearestNpc.pos.x, p.z - nearestNpc.pos.z);
      if (nearestNpc.setAnim) nearestNpc.setAnim("talk", 1.0);
      if (window.AudioEngine?.playVoiceBlip) window.AudioEngine.playVoiceBlip(185);
      const line = window.FrasesFeitas?.randomByGroup
        ? window.FrasesFeitas.randomByGroup(nearestNpc.groupId, "ambient")
        : window.FrasesFeitas.randomAmbient();
      UIShell.showNpcChatter(nearestNpc.name, line);
    }
  }

  function isHumanSpotClear(x, z, ignoreVeh = null) {
    const r = 0.44;
    const nearCols = queryCollidersNear(x, z, r + 1.5);
    for (let i = 0; i < nearCols.length; i++) {
      const c = nearCols[i];
      if (c.maxY <= 0.35 || c.minY > 1.85) continue;
      if (c.poly && window.PinkStreetMasterplan?.resolveCircleAgainstPoly) {
        const probe = { x, z };
        if (window.PinkStreetMasterplan.resolveCircleAgainstPoly(probe, r, c.poly)) return false;
        continue;
      }
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return false;
    }
    for (let i = 0; i < vehicles.length; i++) {
      const v2 = vehicles[i];
      if (v2 === ignoreVeh) continue;
      if (Math.abs(v2.pos.y) > 2.2) continue;
      const dx = x - v2.pos.x, dz = z - v2.pos.z;
      const cosY = Math.cos(-v2.yaw), sinY = Math.sin(-v2.yaw);
      const lx = dx * cosY - dz * sinY;
      const lz = dx * sinY + dz * cosY;
      const hw = (v2.radius < 1.2 ? 0.45 : 1.02) + r;
      const hl = (v2.radius < 1.2 ? 1.05 : 2.15) + r;
      if (Math.abs(lx) < hw && Math.abs(lz) < hl) return false;
    }
    return true;
  }

  // Auxiliar único partilhado entre HUD [F] e tecla [F] (garante que o carro mostrado no aviso é SEMPRE o carro em que Nero entra!)
  function findNearestDrivableVehicle(maxDist = 4.2) {
    let nearest = null, bestD = maxDist;
    for (const v of vehicles) {
      if (!v || !v.pos) continue;
      const d = Math.hypot(v.pos.x - player.pos.x, v.pos.z - player.pos.z);
      if (d < bestD && Math.abs(player.pos.y - v.pos.y) < 1.8) {
        bestD = d;
        nearest = v;
      }
    }
    return nearest;
  }

  function handleVehicleToggleF() {
    if (state.cutscene || window.Rhythm5Lane.isActive() || UIShell.isPaused()) return;
    if (state.vehicleMount && (state.vehicleMount.phase === "approach" || state.vehicleMount.phase === "entering" || state.vehicleMount.phase === "exiting")) return;
    if (state.drivingVehicle) {
      const v = state.drivingVehicle;
      const pick = window.PlayerLocomotion.pickClearVehicleSide(v, player.pos, isHumanSpotClear, true);
      if (!pick.ok) {
        UIShell.showFeedback("Sem espaço livre para sair — afasta o carro dos obstáculos.", "warn", false);
        return;
      }
      v.speed *= 0.25;
      if (v.vx !== undefined) { v.vx *= 0.25; v.vz *= 0.25; }
      if (window.AudioEngine?.playCarDoor) window.AudioEngine.playCarDoor();
      state.vehicleMount = { phase: "exiting", t: 0, approachTime: 0, side: pick.side, vehicle: v, steer: 0 };
      return;
    }
    const nearest = findNearestDrivableVehicle(4.2);
    if (nearest) {
      const pick = window.PlayerLocomotion.pickClearVehicleSide(nearest, player.pos, isHumanSpotClear, false);
      if (!pick.ok) {
        UIShell.showFeedback("As portas deste carro estão bloqueadas por obstáculos.", "warn", false);
        return;
      }
      if (nearest.ai || nearest.aiAgent) {
        if (trafficAI && nearest.aiAgent) trafficAI.onPlayerTakeCar(nearest);
        nearest.ai = false;
        nearest.vx = Math.sin(nearest.yaw) * (nearest.speed || 0);
        nearest.vz = Math.cos(nearest.yaw) * (nearest.speed || 0);
      }
      const dDoor = Math.hypot(player.pos.x - pick.doorWorld.x, player.pos.z - pick.doorWorld.z);
      state.drivingVehicle = nearest;
      state.vehicleMount = {
        phase: dDoor > 0.45 ? "approach" : "entering",
        t: 0, approachTime: 0, side: pick.side, vehicle: nearest, steer: 0
      };
      if (dDoor <= 0.45 && window.AudioEngine?.playCarDoor) window.AudioEngine.playCarDoor();
      carCamYawOff = 0; carCamPitch = 0.24; carCamIdleTimer = 0;
      player.group.visible = true;
      document.getElementById("hud-speedo")?.classList.add("visible");
      document.getElementById("speedo-veh").textContent = nearest.name;
      document.getElementById("hud-item-icon").textContent = "🚗";
      document.getElementById("hud-item-label").textContent = "Carro";
    }
  }

  function triggerPunchCombo() {
    if (!state.started || state.cutscene || state.drivingVehicle || UIShell.isPaused() || window.Rhythm5Lane.isActive()) return;
    if (state.punchCooldown > 0) return;
    state.punchStep = (state.punchStep % 4) + 1;
    state.punchCooldown = 0.28;
    state.fightTimer = 2.6;
    state.idleSeconds = 0;
    UIShell.setFightCrosshair(true);
    if (window.AudioEngine) window.AudioEngine.playPunch();
    window.PlayerLocomotion.triggerMeleeLunge(player.loco, state.punchStep);

    const fwdX = Math.sin(player.yaw), fwdZ = Math.cos(player.yaw);
    for (const npc of npcs) {
      if (npc.inCar || !npc.group.visible) continue;
      const dx = npc.pos.x - player.pos.x, dz = npc.pos.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.4 && (dx * fwdX + dz * fwdZ) / (dist || 1) > 0.2) {
        const rm = npc.behavior?.reactMode || "startled";
        npc.flinchTimer = rm === "confront" ? 0.85 : 1.5;
        if (npc.setAnim) npc.setAnim("flinch", 1.0);
        if (rm === "confront") {
          npc.confrontTimer = 3.0;
          npc.group.rotation.y = Math.atan2(player.pos.x - npc.pos.x, player.pos.z - npc.pos.z);
        } else if (rm === "indignant_flee" || rm === "shy_flee") {
          npc.fleeTimer = 3.2;
          const segDx = npc.bx - npc.ax, segDz = npc.bz - npc.az;
          npc.dir = ((dx * segDx + dz * segDz) >= 0) ? 1 : -1;
        }
        const cLine = window.FrasesFeitas?.randomByGroup
          ? window.FrasesFeitas.randomByGroup(npc.groupId, "combat")
          : window.FrasesFeitas?.randomCombat?.();
        if (cLine) UIShell.showNpcChatter(npc.name, cLine);
      }
    }
  }

  // ---------- FÍSICA, COLISÕES ESPACIAIS (GRELHA O(1) + POLÍGONOS EXATOS) & CÂMARA LEVE ----------
  function resolveCollisions(pos, radius) {
    // Limites exatos da Península Road-First
    pos.x = Math.max(-494 + radius, Math.min(394 - radius, pos.x));
    pos.z = Math.max(-302 + radius, Math.min(298 - radius, pos.z));

    const nearCols = queryCollidersNear(pos.x, pos.z, radius + 1.5);
    for (let i = 0; i < nearCols.length; i++) {
      const c = nearCols[i];
      if (pos.y + 1.6 < c.minY || pos.y + 0.25 > c.maxY) continue;
      if (c.poly && window.PinkStreetMasterplan?.resolveCircleAgainstPoly) {
        window.PinkStreetMasterplan.resolveCircleAgainstPoly(pos, radius, c.poly);
        continue;
      }
      const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - cx, dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < radius * radius) {
        const d = Math.sqrt(d2) || 0.001;
        pos.x = cx + (dx / d) * radius;
        pos.z = cz + (dz / d) * radius;
      }
    }
    for (const v of vehicles) {
      if (v === state.drivingVehicle || Math.abs(pos.y - v.pos.y) > 2.0) continue;
      const dx = pos.x - v.pos.x, dz = pos.z - v.pos.z;
      const minD = radius + v.radius * 0.72;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD) {
        const d = Math.sqrt(d2) || 0.001;
        pos.x = v.pos.x + (dx / d) * minD;
        pos.z = v.pos.z + (dz / d) * minD;
      }
    }
    // Colisão suave cápsula-a-cápsula com NPCs visíveis a pé (impede Nero de atravessar pessoas!)
    if (pos === player.pos && !state.drivingVehicle && !state.vehicleMount) {
      for (let i = 0; i < npcs.length; i++) {
        const npc = npcs[i];
        if (!npc || npc.inCar || npc.knockState || !npc.group?.visible) continue;
        if (Math.abs(pos.y - npc.pos.y) > 1.6) continue;
        const dx = pos.x - npc.pos.x, dz = pos.z - npc.pos.z;
        const minD = radius + 0.34;
        const d2 = dx * dx + dz * dz;
        if (d2 > 0.00001 && d2 < minD * minD) {
          const d = Math.sqrt(d2);
          pos.x = npc.pos.x + (dx / d) * minD;
          pos.z = npc.pos.z + (dz / d) * minD;
        }
      }
    }
  }

  function getFloorHeightAt(x, z, currentY) {
    // Interiores elevados da Casa de Nero (1.º Direito + Patamar + Elevador + Escada em Caracol)
    const lx = x - HOME_OX;
    const lz = z - HOME_OZ;
    if (lx >= -38.2 && lx <= -22.0 && lz >= 3.6 && lz <= 24.2 && currentY >= 2.8) return 4.2;
    if (lx >= -26.02 && lx <= -22.0 && lz >= -4.2 && lz <= 4.2 && currentY >= 2.8) return 4.2;
    if (lx >= -29.1 && lx <= -25.8 && Math.abs(lz) <= 1.25 && currentY >= 2.8 && state.elevatorFloor === 1) return 4.2;
    const rSpiral = Math.hypot(lx - (-28.0), lz);
    if (rSpiral >= 1.5 && rSpiral <= 3.7 && lx <= -24.1 && lx >= -32.2 && Math.abs(lz) <= 3.9) {
      let ang = Math.atan2(lz, lx - (-28.0));
      if (ang < 0) ang += Math.PI * 2;
      const t = Math.max(0, Math.min(1, (ang - Math.PI * 0.16) / (Math.PI * 1.66)));
      const targetH = 0.22 + t * 3.80;
      if (Math.abs(targetH - currentY) < 1.35) return targetH;
      return currentY > 2.2 ? 4.2 : 0.18;
    }
    // Átrio R/C da Casa de Nero
    if (lx >= -33.8 && lx <= -22.0 && Math.abs(lz) <= 4.2 && currentY < 2.2) return 0.18;
    // Discoteca Elecuente (rodada 33.75° — Palco DJ & Pista)
    const el = worldToEl(x, z);
    if (el.x >= -1.6 && el.x <= 4.0 && Math.abs(el.z) <= 6.8) return 0.65;
    if (el.x >= -23.8 && el.x <= 3.9 && Math.abs(el.z) <= 13.8) return 0.22;
    // Bar Music Box (R/C) e Garagem do Videoclip (entrada pelo Pátio NE)
    if (x >= -27.9 && x <= -10.1 && z >= -21.5 && z <= -5.8) return 0.20;
    const gr = worldToGar(x, z);
    if (gr.x >= 6.0 && gr.x <= 32.3 && gr.z >= -22.0 && gr.z <= -0.7) return 0.16;
    if (masterplanGetSidewalkY) { const swy = masterplanGetSidewalkY(x, z); if (swy > 0) return swy; }
    if (x >= -72.0 && x <= 214.0 && z >= -6.2 && z <= 6.2) return 0.05;
    if (z >= 141.0) return 0.03;
    return 0.06;
  }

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

  const camRay = new THREE.Raycaster();
  function computeSafeCameraDist(pivot, dir, maxLen, ignoreVeh = null) {
    if (maxLen < 0.05) return maxLen;
    let best = maxLen;

    // Filtragem espacial ultrarrápida: ignora paredes escondidas de outros locais e testa só as visíveis próximas
    const nearMeshes = [];
    for (let i = 0; i < cameraWallMeshes.length; i++) {
      const m = cameraWallMeshes[i];
      let vis = m.visible;
      for (let pr = m.parent; pr && vis; pr = pr.parent) vis = pr.visible;
      if (!vis) continue;
      const cx = m.userData._cx !== undefined ? m.userData._cx : m.position.x;
      const cz = m.userData._cz !== undefined ? m.userData._cz : m.position.z;
      const lim = (m.userData._rad || 16) + maxLen + 6;
      if (Math.abs(cx - pivot.x) <= lim && Math.abs(cz - pivot.z) <= lim) nearMeshes.push(m);
    }
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(dir, up).normalize();
    const camUp = new THREE.Vector3().crossVectors(right, dir).normalize();
    const offsets = [[0, 0], [0.24, 0], [-0.24, 0]];
    if (nearMeshes.length > 0) {
      for (const [rx, ry] of offsets) {
        const origin = pivot.clone().addScaledVector(right, rx).addScaledVector(camUp, ry);
        camRay.set(origin, dir);
        camRay.far = best;
        const hits = camRay.intersectObjects(nearMeshes, false);
        if (hits.length > 0 && hits[0].distance < best) {
          best = Math.max(0.55, hits[0].distance - 0.38);
        }
      }
    }

    const pad = 0.36;
    const nearCols = queryCollidersNear(pivot.x, pivot.z, maxLen + 4);
    for (let i = 0; i < nearCols.length; i++) {
      if (nearCols[i].poly) continue; // Blocos rodados já são testados com precisão exata em nearMeshes!
      const t = raySegmentBoxDist(pivot.x, pivot.y, pivot.z, dir.x, dir.y, dir.z, best, nearCols[i], pad);
      if (t < best) best = Math.max(0.55, t - 0.08);
    }

    for (const v of vehicles) {
      if (v === ignoreVeh) continue;
      if (Math.hypot(v.pos.x - pivot.x, v.pos.z - pivot.z) > maxLen + 5) continue;
      const vr = v.radius * 0.85;
      const box = { minX: v.pos.x - vr, maxX: v.pos.x + vr, minY: v.pos.y, maxY: v.pos.y + 1.65, minZ: v.pos.z - vr, maxZ: v.pos.z + vr };
      const t = raySegmentBoxDist(pivot.x, pivot.y, pivot.z, dir.x, dir.y, dir.z, best, box, 0.28);
      if (t < best) best = Math.max(0.55, t - 0.08);
    }
    return best;
  }

  function clampCameraBounds(pos, refFloorY, inApt) {
    if (pos.y < refFloorY + 0.35) pos.y = refFloorY + 0.35;
    if (inApt && pos.y > 7.55) pos.y = 7.55;
    return pos;
  }

  function updatePlayerOnFoot(dt, elapsed) {
    if (state.elevatorMoving) {
      const diff = state.elevatorTargetY - state.elevatorY;
      state.elevatorY += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.4);
      if (elevatorCabin) elevatorCabin.position.y = state.elevatorY;
      player.pos.set(-28.0 + HOME_OX, state.elevatorY + 0.16, HOME_OZ);
      if (Math.abs(diff) < 0.05) {
        state.elevatorY = state.elevatorTargetY;
        state.elevatorMoving = false;
        player.pos.set(-25.4 + HOME_OX, state.elevatorY + 0.16, HOME_OZ);
      }
      player.group.position.copy(player.pos);
      return;
    }

    const canvasEl = renderer ? renderer.domElement : null;
    const mouseActive = mouseDragging || (document.pointerLockElement === canvasEl);
    const hasFullRig = !!(player.rig && player.rig.hasBones);
    const res = window.PlayerLocomotion.step(player.loco, {
      keys, camYaw, grounded: player.grounded, stamina: state.stamina,
      dt, elapsed, allowCrouch: true, hasSkeletalWalk: !!player.walkAction, hasFullRig, mouseActive
    });

    state.stamina = res.stamina;
    state.idleSeconds = player.loco.idleSeconds;
    player.pos.x += res.dx;
    player.pos.z += res.dz;
    player.yaw = player.loco.yaw;
    if (!mouseActive) camYaw += player.loco.camAutoYawDelta;

    if (res.jumpImpulse > 0) {
      player.vel.y = res.jumpImpulse;
      player.grounded = false;
      player.jumpLeg = player.loco.jumpLeg;
    }

    player.vel.y -= 17.5 * dt;
    player.pos.y += player.vel.y * dt;
    resolveCollisions(player.pos, 0.42);
    const fy = getFloorHeightAt(player.pos.x, player.pos.z, player.pos.y);
    if (player.pos.y <= fy) { player.pos.y = fy; player.vel.y = 0; player.grounded = true; }

    // Verificar cones amarelos invertidos à entrada/saída dos espaços visitáveis
    if (doorCooldown > 0) doorCooldown = Math.max(0, doorCooldown - dt);
    if (doorCooldown <= 0 && !state.doorTransition && !state.cutscene && !window.Rhythm5Lane.isActive()) {
      for (let i = 0; i < doorPortals.length; i++) {
        const dp = doorPortals[i];
        if (activeLocation === "exterior" && dp.extCone?.visible) {
          if (Math.hypot(player.pos.x - dp.ext.x, player.pos.z - dp.ext.z) < 1.32 && Math.abs(player.pos.y - dp.ext.y) < 1.8) {
            startDoorTransition(dp, true);
            return;
          }
        } else if (activeLocation === dp.id && dp.intCone?.visible) {
          if (Math.hypot(player.pos.x - dp.int.x, player.pos.z - dp.int.z) < 1.32 && Math.abs(player.pos.y - dp.int.y) < 1.8) {
            startDoorTransition(dp, false);
            return;
          }
        }
      }
    }

    if (player.rig) window.PlayerLocomotion.resetRigThree(player.rig);
    if (player.walkAction) player.walkAction.timeScale = player.loco.animSpeed;
    if (player.mixer) player.mixer.update(dt);
    if (player.rig) window.PlayerLocomotion.applyProceduralRigThree(player.rig, player.loco, THREE);
    if (player.armatureNode) { player.armatureNode.position.x = 0; player.armatureNode.position.z = 0; }
    if (player.model) {
      player.model.position.set(0, player.loco.bodyOffsetY, 0);
      player.model.rotation.set(player.loco.bodyPitch, player.loco.bodyYawOffset, player.loco.bodyRoll);
      player.model.scale.set(1, player.loco.bodyScaleY, 1);
    }

    player.group.position.copy(player.pos);
    player.group.rotation.y = player.yaw;

    if (!mouseActive) {
      camIdleTimer += dt;
      if (camIdleTimer >= CAM_MAGNET_DELAY) {
        const targetYaw = window.PlayerLocomotion.wrapAngle(player.yaw + Math.PI);
        const yawDiff = window.PlayerLocomotion.wrapAngle(targetYaw - camYaw);
        const mag = 1 - Math.exp(-3.4 * dt);
        camYaw = window.PlayerLocomotion.wrapAngle(camYaw + yawDiff * mag);
        camPitch += (0.16 - camPitch) * mag;
      }
    }
    camera.fov += ((res.sprinting ? 66 : 60) - camera.fov) * dt * 5.2;
    camera.updateProjectionMatrix();

    const inApt = player.pos.y >= 3.2 && player.pos.x < (-21.8 + HOME_OX) && player.pos.z > (HOME_OZ - 5) && player.pos.z < (HOME_OZ + 26);
    const effDist = inApt ? Math.min(camDist, 2.85) : (camDist + player.loco.camDistExtra);
    const pivot = new THREE.Vector3(
      player.pos.x + (inApt ? player.loco.camTargetOffX * 0.35 : player.loco.camTargetOffX),
      player.pos.y + (1.48 - player.loco.crouchAmt * 0.34) + player.loco.camTargetOffY,
      player.pos.z + (inApt ? player.loco.camTargetOffZ * 0.35 : player.loco.camTargetOffZ)
    );
    const dir = new THREE.Vector3(
      Math.sin(camYaw) * Math.cos(camPitch),
      Math.sin(camPitch),
      Math.cos(camYaw) * Math.cos(camPitch)
    ).normalize();
    const safeDist = computeSafeCameraDist(pivot, dir, effDist, null);
    if (safeDist < smoothCamDist) smoothCamDist = safeDist;
    else smoothCamDist += (safeDist - smoothCamDist) * Math.min(1, dt * 6.5);

    const finalCamPos = clampCameraBounds(pivot.clone().addScaledVector(dir, smoothCamDist), fy, inApt);
    camera.position.copy(finalCamPos);
    camera.lookAt(pivot);
  }

  function updateVehicles(dt, elapsed = performance.now() * 0.001) {
    state.trafficLoopTime = (state.trafficLoopTime + dt) % 1200;
    if (!state.drivingVehicle && carHeadlight) carHeadlight.intensity = 0;
    const notifyCarMsg = (msg, kind) => UIShell.showFeedback(msg, kind || "warn", false);

    for (const v of vehicles) {
      if (v === state.drivingVehicle) {
        if (!state.vehicleMount) state.vehicleMount = { phase: "driving", t: 1, approachTime: 0, side: 1, vehicle: v, steer: 0 };
        const vm = state.vehicleMount;
        const spec = window.PlayerLocomotion.getVehicleSeatSpec(v);
        const side = (vm.side === -1) ? -1 : 1;

        let throttleIn = 0, brakeIn = 0, steerIn = 0;
        if (vm.phase === "driving") {
          if (keys.KeyW || keys.ArrowUp) throttleIn = 1;
          if (keys.KeyS || keys.ArrowDown) brakeIn = 1;
          if (keys.KeyA || keys.ArrowLeft) steerIn += 1;
          if (keys.KeyD || keys.ArrowRight) steerIn -= 1;
        }
        const hb = vm.phase === "driving" && !!keys.Space;

        let physRes = { speed2D: Math.abs(v.speed || 0), brakingNow: false, reversing: false };

        if (vm.phase === "approach") {
          v.vx *= Math.pow(0.12, dt); v.vz *= Math.pow(0.12, dt); v.speed *= Math.pow(0.12, dt);
          vm.approachTime = (vm.approachTime || 0) + dt;
          const doorPt = window.PlayerLocomotion.vehicleLocalToWorld(v, spec.doorX * side, 0, spec.doorZ);
          const dx = doorPt.x - player.pos.x, dz = doorPt.z - player.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.38 || vm.approachTime > 1.15) {
            vm.phase = "entering"; vm.t = 0;
            if (window.AudioEngine?.playCarDoor) window.AudioEngine.playCarDoor();
          } else {
            const stepDist = Math.min(dist, 3.8 * dt);
            player.pos.x += (dx / dist) * stepDist;
            player.pos.z += (dz / dist) * stepDist;
            resolveCollisions(player.pos, 0.42);
            const relX = player.pos.x - v.pos.x, relZ = player.pos.z - v.pos.z;
            const cY = Math.cos(-v.yaw), sY = Math.sin(-v.yaw);
            const lx = relX * cY - relZ * sY, lz = relX * sY + relZ * cY;
            const hw = (v.halfW || 0.95) + 0.18, hl = (v.halfL || 2.1) + 0.16;
            if (Math.abs(lx) < hw && Math.abs(lz) < hl) {
              const pushed = window.PlayerLocomotion.vehicleLocalToWorld(v, side * hw, 0, lz);
              player.pos.x = pushed.x; player.pos.z = pushed.z;
            }
            player.pos.y = Math.max(0.06, getFloorHeightAt(player.pos.x, player.pos.z, player.pos.y));
            player.yaw = Math.atan2(dx, dz);
            if (player.group) { player.group.visible = true; player.group.position.copy(player.pos); player.group.rotation.y = player.yaw; }
            if (player.walkAction) player.walkAction.timeScale = 1.4;
            if (player.mixer) player.mixer.update(dt);
          }
        } else if (vm.phase === "entering") {
          vm.t = Math.min(1, vm.t + dt / spec.enterDur);
          v.vx *= Math.pow(0.15, dt); v.vz *= Math.pow(0.15, dt); v.speed *= Math.pow(0.15, dt);
          if (vm.t >= 1) vm.phase = "driving";
        } else if (vm.phase === "exiting") {
          vm.t = Math.min(1, vm.t + dt / spec.exitDur);
          v.vx *= Math.pow(0.08, dt); v.vz *= Math.pow(0.08, dt); v.speed *= Math.pow(0.08, dt);
        } else if (window.CarPhysicsFX) {
          physRes = window.CarPhysicsFX.stepDrivenCar(v, {
            throttle: throttleIn, brake: brakeIn, steer: steerIn, handbrake: hb
          }, dt, carFX, getCarGroundY, elapsed);

          // Limites de emergência da Península Road-First
          v.pos.x = Math.max(-492, Math.min(392, v.pos.x));
          v.pos.z = Math.max(-300, Math.min(296, v.pos.z));

          // Colisões progressivas OBB/SAT contra o mundo, outros carros e peões!
          window.CarPhysicsFX.resolveCarWorldCollisions(v, queryCollidersNear, carFX, notifyCarMsg);
          window.CarPhysicsFX.resolveCarVsCarCollisions(v, vehicles, carFX, notifyCarMsg);
          window.CarPhysicsFX.checkCarVsPedestrians(v, npcs, carFX, (npc) => {
            const line = window.FrasesFeitas?.randomByGroup
              ? window.FrasesFeitas.randomByGroup(npc.groupId, "combat")
              : "Aii!! Olha por onde vais!!";
            if (line) UIShell.showNpcChatter(npc.name, line);
          });
        }

        vm.steer += (steerIn - vm.steer) * Math.min(1, dt * 10);

        const mountPose = window.PlayerLocomotion.computeVehicleMountPose({
          phase: vm.phase === "approach" ? "entering" : vm.phase,
          t: vm.phase === "approach" ? 0 : vm.t,
          vehicle: v, side, steer: vm.steer, speed: v.speed
        });

        if (vm.phase !== "driving") {
          v.bodyHolder.rotation.z = 0;
          v.bodyHolder.position.y *= Math.max(0, 1 - dt * 10);
        }
        v.group.rotation.y = v.yaw;

        if (vm.phase !== "approach") {
          const wPos = window.PlayerLocomotion.vehicleLocalToWorld(v, mountPose.localX, mountPose.localY + (v.heave || 0) * 0.5, mountPose.localZ);
          player.pos.set(wPos.x, wPos.y, wPos.z);
          if (player.group) {
            player.group.visible = true;
            player.group.position.set(wPos.x, wPos.y, wPos.z);
            player.group.rotation.y = v.yaw + mountPose.localYaw;
          }
          if (player.model) {
            player.model.position.set(0, 0, 0);
            // Condutor sentado acompanha a inclinação da carroçaria em saltos/rampas e o pitch de aceleração!
            if (vm.phase === "driving") {
              player.model.rotation.set((v.groundPitch || 0) * 0.82 + (v.pitch || 0) * 0.35, 0, (v.groundRoll || 0) * 0.82);
            } else {
              player.model.rotation.set(0, 0, 0);
            }
            player.model.scale.set(1, 1, 1);
          }
          if (player.walkAction) player.walkAction.timeScale = 0;
          if (player.rig) {
            window.PlayerLocomotion.applyVehiclePoseThree(player.rig, {
              phase: vm.phase, t: vm.t, vehicle: v, side, steer: vm.steer, speed: v.speed
            }, THREE);
          }
          // GARANTIA GEOMÉTRICA: cabeça de Nero NUNCA sai acima do tejadilho em situação nenhuma!
          if (window.PlayerLocomotion.enforceHeadInsideCabinThree && player.group) {
            window.PlayerLocomotion.enforceHeadInsideCabinThree(player.group, player.rig, v, THREE, mountPose.insideWeight);
            player.pos.copy(player.group.position);
          }
        }

        if (vm.phase === "exiting" && vm.t >= 1) {
          const exitPt = window.PlayerLocomotion.vehicleLocalToWorld(v, (spec.doorX + 0.30) * side, 0, spec.doorZ);
          player.pos.set(exitPt.x, Math.max(0.08, getFloorHeightAt(exitPt.x, exitPt.z, 0.2)), exitPt.z);
          resolveCollisions(player.pos, 0.44);
          player.yaw = v.yaw - Math.PI * 0.5 * side;
          if (player.loco) player.loco.yaw = player.yaw;
          if (player.model) { player.model.position.set(0, 0, 0); player.model.rotation.set(0, 0, 0); player.model.scale.set(1, 1, 1); }
          state.drivingVehicle = null;
          state.vehicleMount = null;
          if (v.beamMat) v.beamMat.opacity = 0;
          if (v.roadGlowMat) v.roadGlowMat.opacity = 0;
          if (v.headHaloMat) v.headHaloMat.opacity = 0;
          if (v.tailHaloMat) v.tailHaloMat.opacity = 0;
          if (v.headMat) v.headMat.opacity = 0;
          if (v.tailMat) v.tailMat.opacity = 0;
          document.getElementById("hud-speedo")?.classList.remove("visible");
          document.getElementById("hud-item-icon").innerHTML = '<img class="hud-weapon-img" src="../assets/textures/hud_punho.png" alt="Punho">';
          document.getElementById("hud-item-label").textContent = "Punho";
          continue;
        }

        // Faróis (apagam ou cintilam se o carro estiver muito danificado ou avariado!)
        const braking = (brakeIn > 0.1 || hb || physRes.brakingNow);
        const engineAlive = (v.health > 0.5);
        const bothHeadBroken = !!(v.headBrokenL && v.headBrokenR);
        const headFlicker = (!engineAlive || bothHeadBroken) ? 0 : (v.health < 28 ? (Math.sin(elapsed * 32) > -0.25 ? 0.65 : 0.08) : 1.0);
        if (v.headMat) { v.headMat.color.set(0xffecc7); v.headMat.opacity = 0.94 * headFlicker; }
        if (v.beamMat) v.beamMat.opacity = 0.24 * headFlicker;
        if (v.roadGlowMat) v.roadGlowMat.opacity = 0.24 * headFlicker;
        if (v.headHaloMat) v.headHaloMat.opacity = 0.44 * headFlicker;
        if (v.tailHaloMat) v.tailHaloMat.opacity = engineAlive ? (braking ? 0.56 : 0.24) : 0;
        if (v.tailMat) { v.tailMat.color.set(braking ? 0xff2a3c : 0xcc1f2a); v.tailMat.opacity = engineAlive ? (braking ? 0.98 : 0.88) : 0; }
        if (carHeadlight) {
          const nz = v.noseZ || 1.95;
          const ly = v.pos.y + (v.lightY || 0.72) + 0.22;
          carHeadlight.intensity = 2.05 * headFlicker;
          carHeadlight.position.set(v.pos.x + Math.sin(v.yaw) * nz, ly, v.pos.z + Math.cos(v.yaw) * nz);
          carHeadlight.target.position.set(v.pos.x + Math.sin(v.yaw) * (nz + 18), Math.max(0.05, ly - 0.55 - v.pitch * 8), v.pos.z + Math.cos(v.yaw) * (nz + 18));
          carHeadlight.target.updateMatrixWorld();
        }

        // HUD Velocímetro + Mudança (1..5 / R) + Estado Progressivo do Carro (100% -> AVARIADO)
        const kmh = (physRes.speed2D !== undefined ? physRes.speed2D : Math.abs(v.speed)) * 3.6;
        const se = document.getElementById("speedo-val");
        if (se) se.textContent = `${Math.round(kmh)} km/h`;
        const ge = document.getElementById("speedo-gear");
        if (ge) {
          ge.textContent = !engineAlive ? "X" : (physRes.reversing ? "R" : String((v.gear || 0) + 1));
          const shiftFlash = engineAlive && !physRes.reversing && (v.shiftTimer || 0) > 0.04;
          ge.style.background = shiftFlash ? "#ffffff" : "";
          ge.style.transform = shiftFlash ? "scale(1.18)" : "";
        }
        const df = document.getElementById("speedo-dmg-fill");
        const dtEl = document.getElementById("speedo-dmg-txt");
        const hpInt = Math.round(Math.max(0, v.health));
        if (df) {
          df.style.width = `${hpInt}%`;
          df.style.background = hpInt > 60 ? "#2ed573" : (hpInt > 30 ? "#f2b705" : "#ff4757");
        }
        if (dtEl) {
          dtEl.textContent = hpInt <= 0 ? "AVARIADO" : `${hpInt}%`;
          dtEl.style.color = hpInt <= 0 ? "#ff4757" : "rgba(255,255,255,0.86)";
        }

        camera.fov += ((62 + Math.min(17, kmh * 0.18)) - camera.fov) * dt * 5;
        camera.updateProjectionMatrix();

        if (!mouseDragging) {
          carCamIdleTimer += dt;
          if (carCamIdleTimer >= CAR_CAM_MAGNET_DELAY) {
            const mag = 1 - Math.exp(-8.5 * dt);
            carCamYawOff = window.PlayerLocomotion.wrapAngle(carCamYawOff - window.PlayerLocomotion.wrapAngle(carCamYawOff) * mag);
            carCamPitch += (0.24 - carCamPitch) * mag;
          }
        }
        const orbitYaw = v.yaw + Math.PI + carCamYawOff;
        const shake = carFX ? carFX.getShakeOffset(elapsed) : { x: 0, y: 0, z: 0 };
        const carPivot = new THREE.Vector3(v.pos.x + shake.x, v.pos.y + 1.42 + shake.y, v.pos.z + shake.z);
        const carDir = new THREE.Vector3(
          Math.sin(orbitYaw) * Math.cos(carCamPitch),
          Math.sin(carCamPitch),
          Math.cos(orbitYaw) * Math.cos(carCamPitch)
        ).normalize();
        const safeCarDist = computeSafeCameraDist(carPivot, carDir, carCamDist, v);
        if (safeCarDist < smoothCarCamDist) smoothCarCamDist = safeCarDist;
        else smoothCarCamDist += (safeCarDist - smoothCarCamDist) * Math.min(1, dt * 5.5);
        const carCamPos = clampCameraBounds(carPivot.clone().addScaledVector(carDir, smoothCarCamDist), v.pos.y, false);
        camera.position.copy(carCamPos);
        const lookAhead = Math.max(0, Math.cos(carCamYawOff)) * 2.8;
        camera.lookAt(v.pos.x + Math.sin(v.yaw) * lookAhead, v.pos.y + 1.18, v.pos.z + Math.cos(v.yaw) * lookAhead);
      } else if (v.knockVelTimer > 0) {
        // Carro estacionado/AI projetado por uma colisão desliza até parar!
        v.knockVelTimer -= dt;
        const damp = Math.exp(-3.8 * dt);
        v.vx *= damp; v.vz *= damp; v.angVelY = (v.angVelY || 0) * damp;
        v.pos.x += v.vx * dt; v.pos.z += v.vz * dt;
        v.yaw += (v.angVelY || 0) * dt;
        v.pos.y = getCarGroundY(v.pos.x, v.pos.z);
        v.group.rotation.y = v.yaw;
        if (window.CarPhysicsFX) {
          window.CarPhysicsFX.resolveCarWorldCollisions(v, queryCollidersNear, carFX, null);
        }
      } else if (v.ai && !v.aiAgent) {
        let blocked = false;
        const isAxisX = v.aiAxis === "x";
        const lookX = isAxisX ? v.pos.x + v.dirX * 6.5 : v.pos.x;
        const lookZ = isAxisX ? v.pos.z : v.pos.z + v.dirZ * 6.5;
        if (Math.hypot(player.pos.x - lookX, player.pos.z - lookZ) < 4.5 && Math.abs(player.pos.y - v.pos.y) < 2.0) {
          blocked = true;
          if (v.honkCooldown <= 0) {
            v.honkCooldown = 4.0;
            if (window.AudioEngine) window.AudioEngine.playHorn();
          }
        }
        for (const o of vehicles) {
          if (o === v) continue;
          if (isAxisX) {
            if (Math.abs(o.pos.z - v.pos.z) < 2.2) {
              const ah = (o.pos.x - v.pos.x) * v.dirX;
              if (ah > 0 && ah < 8.5) blocked = true;
            }
          } else {
            if (Math.abs(o.pos.x - v.pos.x) < 2.2) {
              const ah = (o.pos.z - v.pos.z) * v.dirZ;
              if (ah > 0 && ah < 8.5) blocked = true;
            }
          }
        }
        if (v.honkCooldown > 0) v.honkCooldown -= dt;
        const aiAlive = (v.health > 0.5);
        const targetSpd = (!aiAlive || blocked) ? 0 : (v.cruiseSpeed * (0.4 + 0.6 * (v.health / 100)));
        v.speed += (targetSpd - v.speed) * Math.min(1, dt * 4.5);
        if (isAxisX) {
          v.pos.x += v.dirX * v.speed * dt;
          if (v.pos.x > v.maxLoop && v.dirX > 0) v.pos.x = v.minLoop;
          if (v.pos.x < v.minLoop && v.dirX < 0) v.pos.x = v.maxLoop;
        } else {
          v.pos.z += v.dirZ * v.speed * dt;
          if (v.pos.z > v.maxLoop && v.dirZ > 0) v.pos.z = v.minLoop;
          if (v.pos.z < v.minLoop && v.dirZ < 0) v.pos.z = v.maxLoop;
        }
        v.vx = isAxisX ? v.dirX * v.speed : 0;
        v.vz = isAxisX ? 0 : v.dirZ * v.speed;
        v.pos.y = 0.06;
        v.group.rotation.y = v.yaw;
      }

      if (window.CarPhysicsFX) {
        window.CarPhysicsFX.updateCarVisualEffects(v, dt, elapsed, carFX);
      }
    }

    // Atualizar IA completa de trânsito, parque de estacionamento e condutores NPC!
    if (trafficAI) trafficAI.update(dt, elapsed);

    if (carFX) carFX.update(dt, camera);
    if (propsFX) propsFX.step(dt, vehicles, state.drivingVehicle ? null : player, elapsed, camera);
  }

  function updateNPCs(dt, elapsed) {
    for (const k in missionNpcs) {
      const mn = missionNpcs[k];
      const mLoc = mn.locId || "exterior";
      if (mn.group) mn.group.visible = (mLoc === activeLocation);
      if (mLoc === activeLocation && mn.mixer) mn.mixer.update(dt);
    }
    for (const npc of npcs) {
      const nLoc = npc.locId || "exterior";
      if (nLoc !== activeLocation) {
        if (npc.group) npc.group.visible = false;
        continue;
      }
      const dist = Math.hypot(npc.pos.x - player.pos.x, npc.pos.z - player.pos.z);
      npc.activeAI = dist <= state.npcRadius;
      npc.group.visible = dist <= state.lodDistance;

      // Condutor NPC sentado ou a entrar/sair no carro: pose esquelética controlada pela IA de condução!
      if (npc.mode === "driver_ai" && npc.inCar) continue;

      if (!npc.activeAI && !npc.knockState && npc.mode !== "driver_ai") continue;

      // Física e animação realista de peão atropelado (voo, queda no asfalto e levantar!)
      if (window.CarPhysicsFX && window.CarPhysicsFX.stepKnockedPedestrian(npc, dt, getNPCGroundY, resolveCollisions)) {
        if (npc.mixer) {
        // LOD de animação esquelética por distância (poupa ~60% de CPU em portáteis sem perder fluidez!)
        npc._animAccum = (npc._animAccum || 0) + dt;
        const stepEvery = dist < 16 ? 1 : (dist < 32 ? 2 : 4);
        npc._animTick = ((npc._animTick || 0) + 1) % stepEvery;
        if (npc._animTick === 0) {
          npc.mixer.update(npc._animAccum);
          npc._animAccum = 0;
        }
      }
        continue;
      }

      if (npc.flinchTimer > 0) {
        npc.flinchTimer -= dt;
        if (npc.setAnim) npc.setAnim("flinch", 1.0);
      } else if (npc.confrontTimer > 0) {
        npc.confrontTimer -= dt;
        npc.group.rotation.y = Math.atan2(player.pos.x - npc.pos.x, player.pos.z - npc.pos.z);
        if (npc.setAnim) npc.setAnim("talk", 1.15);
      } else if (npc.talkPauseTimer > 0) {
        npc.talkPauseTimer -= dt;
        if (npc.setAnim) npc.setAnim("talk", 1.0);
      } else if (npc.mode === "driver_ai") {
        // Movimento pelos passeios já tratado por trafficAI.update — apenas anima o esqueleto quando perto!
      } else if (npc.mode === "walk") {
        const dx = npc.bx - npc.ax, dz = npc.bz - npc.az;
        const segLen = Math.hypot(dx, dz) || 1;
        const fleeMult = npc.fleeTimer > 0 ? 1.85 : 1.0;
        if (npc.fleeTimer > 0) npc.fleeTimer -= dt;
        npc.t += (npc.dir * npc.speed * fleeMult * dt) / segLen;
        if (npc.t >= 1) { npc.t = 1; npc.dir = -1; }
        else if (npc.t <= 0) { npc.t = 0; npc.dir = 1; }
        npc.pos.x = npc.ax + dx * npc.t;
        npc.pos.z = npc.az + dz * npc.t;
        // Evita peões a passear atravessarem capôs de carros estacionados/parados!
        for (let vi = 0; vi < vehicles.length; vi++) {
          const v = vehicles[vi];
          if (!v || !v.pos || Math.abs(npc.pos.y - v.pos.y) > 1.8) continue;
          const vdx = npc.pos.x - v.pos.x, vdz = npc.pos.z - v.pos.z;
          const hw = (v.halfW || 0.96) + 0.42, hl = (v.halfL || 2.18) + 0.42;
          const maxR = Math.hypot(hw, hl);
          if (vdx * vdx + vdz * vdz > maxR * maxR) continue;
          const sY = Math.sin(v.yaw || 0), cY = Math.cos(v.yaw || 0);
          const locX = vdx * cY - vdz * sY;
          const locZ = vdx * sY + vdz * cY;
          if (Math.abs(locX) < hw && Math.abs(locZ) < hl) {
            const penX = hw - Math.abs(locX), penZ = hl - Math.abs(locZ);
            let nLocX = locX, nLocZ = locZ;
            if (penX < penZ) nLocX = locX >= 0 ? hw : -hw;
            else nLocZ = locZ >= 0 ? hl : -hl;
            npc.pos.x = v.pos.x + cY * nLocX + sY * nLocZ;
            npc.pos.z = v.pos.z - sY * nLocX + cY * nLocZ;
          }
        }
        npc.pos.y = getNPCGroundY(npc.pos.x, npc.pos.z);
        npc.group.position.copy(npc.pos);
        npc.group.rotation.y = Math.atan2(dx * npc.dir, dz * npc.dir);
        if (npc.setAnim) npc.setAnim(fleeMult > 1.2 ? "run" : "walk", npc.animSpeed * (fleeMult > 1.2 ? 1.15 : 1.0));
      } else if (npc.mode === "talk") {
        npc.group.rotation.y = npc.baseYaw;
        if (npc.setAnim) npc.setAnim("talk", 0.92);
      } else {
        npc.group.rotation.y = npc.baseYaw;
        if (npc.setAnim) npc.setAnim("idle", 1.0);
      }
      if (npc.mixer) {
        // LOD de animação esquelética por distância (poupa ~60% de CPU em portáteis sem perder fluidez!)
        npc._animAccum = (npc._animAccum || 0) + dt;
        const stepEvery = dist < 16 ? 1 : (dist < 32 ? 2 : 4);
        npc._animTick = ((npc._animTick || 0) + 1) % stepEvery;
        if (npc._animTick === 0) {
          npc.mixer.update(npc._animAccum);
          npc._animAccum = 0;
        }
      }
    }

    // Público dinâmico da Discoteca «Elecuente» (só atualiza quando estamos na Elecuente!)
    if (activeLocation === "elecuente") {
      const nowSec = performance.now() * 0.001;
      const elDoorPt = elToWorld(-26.5, 0);
      clubDancers.forEach((d, idx) => {
        const want = idx < state.elecuenteCrowdTarget;
        const tx = want ? d.homeX : elDoorPt.x, tz = want ? d.homeZ : elDoorPt.z;
        const dx = tx - d.group.position.x, dz = tz - d.group.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.35) {
          d.group.visible = true;
          d.group.position.x += (dx / dist) * 2.1 * dt;
          d.group.position.z += (dz / dist) * 2.1 * dt;
          d.group.rotation.y = Math.atan2(dx, dz);
          if (d.model) { d.model.position.y = 0; d.model.rotation.z = 0; }
          if (d.setAnim) d.setAnim("walk", 1.15);
        } else {
          d.group.visible = want;
          if (want) {
            const dp = d.danceProfile || { bpm: 132, swayAmp: 0.036, bounceAmp: 0.014, yawAmp: 0.07 };
            const beatPh = nowSec * ((dp.bpm || 132) / 60) * Math.PI + d.phase;
            d.group.rotation.y = Math.PI * 0.5 + SLANT_YAW + Math.sin(beatPh * 0.5) * (dp.yawAmp || 0.07);
            if (d.model) {
              d.model.rotation.z = Math.sin(beatPh * 0.5) * (dp.swayAmp || 0.036);
              d.model.position.y = Math.abs(Math.sin(beatPh)) * (dp.bounceAmp || 0.014);
            }
            if (d.setAnim) d.setAnim("dance", d.animSpeed);
          }
        }
        if (d.group.visible && d.mixer) d.mixer.update(dt);
      });
    } else {
      for (let di = 0; di < clubDancers.length; di++) clubDancers[di].group.visible = false;
    }
  }

  // Pool fixo de 4 PointLights reais (converte 35+ PointLights da cena em 4 luzes mais próximas -> +85% FPS em portáteis!)
  const virtualLights = [];
  const pooledLights = [];
  let lightPoolTick = 0;

  function initDynamicLightPool() {
    virtualLights.length = 0;
    const toRemove = [];
    scene.updateMatrixWorld(true);
    scene.traverse(obj => {
      if (!obj.isPointLight) return;
      if (obj === bedroomLampLight) return;
      // Ignora luz presa à cabina móvel do elevador (fica no teto da cabina)
      if (elevatorCabin && obj.parent === elevatorCabin) return;
      const wp = new THREE.Vector3();
      obj.getWorldPosition(wp);
      virtualLights.push({
        x: wp.x, y: wp.y, z: wp.z,
        color: obj.color.getHex(),
        intensity: obj.intensity,
        distance: obj.distance || 14,
        decay: obj.decay || 1.8,
        src: obj
      });
      toRemove.push(obj);
    });
    for (let i = 0; i < toRemove.length; i++) {
      if (toRemove[i].parent) toRemove[i].parent.remove(toRemove[i]);
    }
    while (pooledLights.length < 4) {
      const pl = new THREE.PointLight(0xffd29e, 0, 18, 1.8);
      scene.add(pl);
      pooledLights.push(pl);
    }
    updateDynamicLightPool(player.pos, true);
  }

  function updateDynamicLightPool(refPos, force = false) {
    if (!pooledLights.length || !virtualLights.length) return;
    lightPoolTick = (lightPoolTick + 1) & 3;
    if (!force && lightPoolTick !== 0) return;

    const px = refPos.x, py = refPos.y + 1.5, pz = refPos.z;
    const best = [null, null, null, null];
    const bestD2 = [1e9, 1e9, 1e9, 1e9];

    for (let i = 0; i < virtualLights.length; i++) {
      const vl = virtualLights[i];
      if (!vl.src.visible || vl.src.intensity <= 0.02) continue;
      const dx = vl.x - px, dy = (vl.y - py) * 2.2, dz = vl.z - pz;
      const d2 = dx * dx + dy * dy + dz * dz;
      const maxR = vl.distance + 12;
      if (d2 > maxR * maxR) continue;
      // Inserir nos 4 mais próximos
      for (let k = 0; k < 4; k++) {
        if (d2 < bestD2[k]) {
          for (let j = 3; j > k; j--) { best[j] = best[j - 1]; bestD2[j] = bestD2[j - 1]; }
          best[k] = vl; bestD2[k] = d2;
          break;
        }
      }
    }

    for (let k = 0; k < 4; k++) {
      const pl = pooledLights[k];
      const vl = best[k];
      if (vl) {
        pl.position.set(vl.x, vl.y, vl.z);
        pl.color.setHex(vl.color);
        pl.intensity = vl.src.intensity;
        pl.distance = vl.distance;
        pl.decay = vl.decay;
      } else {
        pl.intensity = 0;
      }
    }
  }

  function updateEnvironmentAndTriggers(dt, elapsed) {
    updateDynamicLightPool(player.pos);
    const inApt = player.pos.y >= 3.2 && player.pos.x < (-21.8 + HOME_OX) && player.pos.z > (HOME_OZ - 5) && player.pos.z < (HOME_OZ + 26);
    const inMB  = player.pos.x > -28.0 && player.pos.x < -10.0 && player.pos.z > -21.6 && player.pos.z < -5.7;
    const elL   = worldToEl(player.pos.x, player.pos.z);
    const inEL  = elL.x > -23.9 && elL.x < 4.0 && Math.abs(elL.z) < 14.0;
    const garL  = worldToGar(player.pos.x, player.pos.z);
    const inG   = garL.x > 6.0 && garL.x < 32.3 && garL.z > -22.0 && garL.z < -0.7;
    const inPA  = player.pos.x > -131.0 && player.pos.x < -18.8 && player.pos.z > 6.1 && player.pos.z < 52.4;
    const inTC  = player.pos.x > 208.3 && player.pos.x < 261.0 && player.pos.z > 52.4 && player.pos.z < 178.0;
    const indoors = inApt || inMB || inEL || inG;

    // Regra Estrita de Escuridão em interiores sem luzes acesas + exterior noturno bem legível!
    hemiLight.intensity += (Math.max(0.03, (indoors ? 0.04 : 0.48) + state.ambientBoost) - hemiLight.intensity) * Math.min(1, dt * 5);
    moonLight.intensity += (Math.max(0.0, (indoors ? 0.01 : 0.56) + state.ambientBoost * 0.6) - moonLight.intensity) * Math.min(1, dt * 5);

    if (window.FiltersSystem?.setDynamicAtmosphere) {
      const pz = player.pos.z, px = player.pos.x;
      const envZone = inApt ? "casa"
        : inMB ? "music_box"
        : inEL ? "elecuente"
        : inG  ? "garagem"
        : (inPA || (pz >= -6.5 && pz <= 6.5 && px >= -72 && px <= 214)) ? "pink_street"
        : inTC ? "bairro_alto"
        : pz >= 141 ? "tejo"
        : "rua";
      window.FiltersSystem.setDynamicAtmosphere(envZone, state.gameMinutes / 60);
    }

    const zEl = document.getElementById("hud-zone");
    if (zEl) {
      const pz = player.pos.z, px = player.pos.x;
      if (inApt) {
        zEl.textContent = "1.º Direito · Rua do Alecrim, N.º 14";
      } else if (inMB) {
        zEl.textContent = "Bar «Music Box» (R/C) · Rua Nova do Carvalho, N.º 24";
      } else if (inEL) {
        zEl.textContent = "Discoteca «Elecuente» · Rua Nova do Carvalho, N.º 58";
      } else if (inG) {
        zEl.textContent = "Garagem do Videoclip · Pátio do Corpo Santo";
      } else {
        const stName = (window.PinkStreetMasterplan && window.PinkStreetMasterplan.getStreetName)
          ? window.PinkStreetMasterplan.getStreetName(px, pz)
          : "Pink Street & Cais do Sodré · Lisboa";
        let nearDoor = null, nearDD = 16.0;
        if (masterplanDoors && masterplanDoors.length) {
          for (let di = 0; di < masterplanDoors.length; di++) {
            const d = Math.hypot(masterplanDoors[di].x - px, masterplanDoors[di].z - pz);
            if (d < nearDD) { nearDD = d; nearDoor = masterplanDoors[di]; }
          }
        }
        zEl.textContent = nearDoor ? `${stName} · N.º ${nearDoor.num}` : stName;
      }
    }

    if (ceilingFanBlades) ceilingFanBlades.rotation.y += dt * 3.4;

    const bass = window.AudioEngine ? window.AudioEngine.getBassLevel() : 0;
    clubSpotlights.forEach((pl, i) => {
      pl.intensity = 1.6 + bass * 4.5 + Math.sin(elapsed * 4 + i * 2.1) * 0.4;
      const lx = pl.userData.elLocalX !== undefined ? pl.userData.elLocalX : (-16 + i * 5);
      const lz = Math.sin(elapsed * (1.2 + i * 0.4) + i) * 7.5;
      const wp = elToWorld(lx, lz);
      pl.position.set(wp.x, 4.6, wp.z);
    });

    if (garageDoorMesh) {
      const ref = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
      const garDoorW = garToWorld(32.10, -11.35);
      const dg = Math.hypot(ref.x - garDoorW.x, ref.z - garDoorW.z);
      const wantOpen = dg < 14.5 || inG;
      if (wantOpen !== state.garageWasOpen) {
        state.garageWasOpen = wantOpen;
        if (window.AudioEngine && dg < 26) window.AudioEngine.playDoorMotor();
      }
      state.garageOpenAmt += ((wantOpen ? 1 : 0) - state.garageOpenAmt) * Math.min(1, dt * 4.6);
      const shutterRemain = Math.max(0.06, 1 - state.garageOpenAmt * 0.94);
      garageDoorMesh.scale.y = shutterRemain;
      garageDoorMesh.position.y = 3.84 - 1.92 * shutterRemain;
    }

    if (waterMesh) waterMesh.position.y = -1.85 + Math.sin(elapsed * 1.1) * 0.08;
    if (masterplanUpdateWaterfront) {
      const gateActors = [player.pos];
      for (let vi = 0; vi < vehicles.length; vi++) gateActors.push(vehicles[vi].pos);
      masterplanUpdateWaterfront(elapsed, dt, gateActors);
    }

    const m = getActiveMission();
    if (blueCylinderMarker) {
      if (m && state.missionPhase === "wait_start") {
        const sy = getNPCGroundY(m.startPos.x, m.startPos.z);
        blueCylinderMarker.visible = true;
        blueCylinderMarker.position.set(m.startPos.x, sy + 0.92, m.startPos.z);
        const pulse = 1.0 + Math.sin(elapsed * 3.2) * 0.16;
        blueCylinderMarker.scale.set(pulse, 1.0 + Math.sin(elapsed * 2.4) * 0.08, pulse);
      } else {
        blueCylinderMarker.visible = false;
      }
    }
    // Sinal dourado bem visível no destino / sobre o NPC com quem falar para terminar a missão!
    if (goldTargetMarker && goldNpcArrow) {
      if (m && (state.missionPhase === "goto_target" || state.missionPhase === "club_tour_done")) {
        const dest = (m.id === 2 && state.missionPhase === "goto_target") ? m.clubDoorPos : m.targetPos;
        const gy = (dest.y && dest.y > 0.1) ? dest.y : getNPCGroundY(dest.x, dest.z);
        const pulse = 1.0 + Math.sin(elapsed * 3.4) * 0.16;
        const radScale = (m.id === 3) ? 2.1 : 1.0;
        goldTargetMarker.visible = true;
        goldTargetMarker.position.set(dest.x, gy + 1.02, dest.z);
        goldTargetMarker.scale.set(pulse * radScale, 1.0 + Math.sin(elapsed * 2.6) * 0.10, pulse * radScale);
        // Seta dourada por cima do NPC/objetivo (Gerente Music Box M1, entrada/palco Elecuente M2)
        goldNpcArrow.visible = (m.id === 1 || (m.id === 2 && state.missionPhase === "goto_target"));
        goldNpcArrow.position.set(dest.x, gy + 2.48 + Math.sin(elapsed * 3.8) * 0.18, dest.z);
        goldNpcArrow.rotation.y = elapsed * 2.8;
      } else {
        goldTargetMarker.visible = false;
        goldNpcArrow.visible = false;
      }
    }
    redArrows.forEach((arr, i) => {
      arr.rotation.y = elapsed * 2.6 + i;
      arr.position.y = arr.userData.baseY + Math.sin(elapsed * 3.5 + i) * 0.14;
    });
    signifierRings.forEach((ring, i) => {
      const rLoc = ring.userData?.locId || "exterior";
      ring.visible = (rLoc === activeLocation);
      if (!ring.visible) return;
      const dist = Math.hypot(player.pos.x - ring.userData.baseX, player.pos.z - ring.userData.baseZ) + Math.abs(player.pos.y - ring.userData.baseY) * 1.4;
      const near = Math.max(0, 1 - dist / 8.5);
      const pulse = 1.0 + Math.sin(elapsed * 2.6 + i) * (0.06 + near * 0.08);
      ring.scale.set(pulse, pulse, 1);
      ring.material.opacity = 0.20 + near * 0.55;
    });
    doorPortals.forEach((p, i) => {
      [p.extCone, p.intCone].forEach(c => {
        if (!c || !c.visible) return;
        c.position.y = (c.userData.baseY || 0.14) + Math.sin(elapsed * 3.0 + i) * 0.12;
        if (c.children[0]) c.children[0].rotation.y = elapsed * 2.2 + i;
      });
    });

    if (m && !state.cutscene && !window.Rhythm5Lane.isActive()) {
      if (m.id === 2 && state.missionPhase === "goto_target" && Math.hypot(player.pos.x - m.clubDoorPos.x, player.pos.z - m.clubDoorPos.z) < 4.8) {
        state.missionPhase = "club_tour_done";
        startCutscene(m.cutsceneTour, m.clubDoorPos, () => {});
      }
      if (m.id === 3 && state.missionPhase === "goto_target" && state.drivingVehicle) {
        const v = state.drivingVehicle;
        if (Math.hypot(v.pos.x - m.targetPos.x, v.pos.z - m.targetPos.z) < 4.5 && Math.abs(v.speed) < 5.5) {
          v.speed = 0;
          startCutscene(m.cutsceneEnd, m.targetPos, completeCurrentMission);
        }
      }
    }

    for (const bm of osmBuildingMeshes) {
      const d = Math.hypot(bm.position.x - player.pos.x, bm.position.z - player.pos.z);
      bm.visible = d <= state.lodDistance + 85;
    }
    for (const sec of osmSectorGroups) {
      const d = Math.hypot(sec.cx - player.pos.x, sec.cz - player.pos.z);
      sec.group.visible = d <= state.lodDistance + 160;
    }
  }

  function updatePrompts() {
    if (!state.started || state.cutscene || window.Rhythm5Lane.isActive() || UIShell.isPaused()) { UIShell.setPrompt(""); return; }
    if (state.drivingVehicle) { UIShell.setPrompt("[W/S] Acelerar · [A/D] Virar · [Espaço] Drift · [H] Buzina · [F] Sair"); return; }
    const p = player.pos;
    if (Math.hypot(p.x - (-28.0 + HOME_OX), p.z - HOME_OZ) < 3.4 && p.y < 6.5) {
      UIShell.setPrompt(state.elevatorFloor === 1 ? "[E] Descer Elevador Central para a Rua (R/C)" : "[E] Subir Elevador Central para o 1.º Direito"); return;
    }
    if (p.y > 3.2 && p.x > (-28.0 + HOME_OX) && p.z < 12.4 + HOME_OZ && Math.hypot(p.x - (-23.2 + HOME_OX), p.z - (10.4 + HOME_OZ)) < 2.8) { UIShell.setPrompt("[E] Treinar no Piano Vertical (5 Pistas)"); return; }
    if (p.y > 3.2 && p.x < (-28.0 + HOME_OX) && p.z < 6.8 + HOME_OZ && Math.hypot(p.x - (-31.2 + HOME_OX), p.z - (5.2 + HOME_OZ)) < 2.6) { UIShell.setPrompt("[E] Ligar / Desligar Candeeiro do Quarto 1"); return; }
    const djPromptPos = elToWorld(1.0, 0);
    if (Math.hypot(p.x - djPromptPos.x, p.z - djPromptPos.z) < 4.5) { UIShell.setPrompt("[E] Subir ao Palco DJ da Elecuente (Atuação 5 Pistas)"); return; }
    const m = getActiveMission();
    if (m && state.missionPhase === "wait_start" && Math.hypot(p.x - m.startPos.x, p.z - m.startPos.z) < 3.6) {
      UIShell.setPrompt(`[E] Falar com ${m.startNpcName} — Iniciar Missão ${m.id}`); return;
    }
    if (m && m.id === 1 && state.missionPhase === "goto_target" && Math.hypot(p.x - m.targetPos.x, p.z - m.targetPos.z) < 4.2) {
      UIShell.setPrompt("[E] Falar com o Gerente do Bar «Music Box» — Concluir Missão 1"); return;
    }
    const nearVeh = findNearestDrivableVehicle(4.2);
    if (nearVeh) {
      UIShell.setPrompt(`[F] Entrar em ${nearVeh.name}`); return;
    }
    for (const npc of npcs) {
      if (npc.group.visible && Math.hypot(npc.pos.x - p.x, npc.pos.z - p.z) < 3.0 && Math.abs(p.y - npc.pos.y) < 1.8) {
        UIShell.setPrompt(`[E] Falar com ${npc.name}`); return;
      }
    }
    UIShell.setPrompt("");
  }

  // ---------- MINI-BLENDER RAYCAST & ADAPTER IA ----------
  function serializeEd(rec) {
    return {
      id: rec.id, name: rec.name, type: rec.type,
      x: rec.obj.position.x, y: rec.obj.position.y, z: rec.obj.position.z,
      sx: rec.obj.scale.x, sy: rec.obj.scale.y, sz: rec.obj.scale.z, color: rec.colorHex
    };
  }

  function selectEditableByClick(clientX, clientY) {
    const canvas = renderer.domElement;
    const rect = canvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(editableObjects.map(r => r.obj), true);
    if (!hits.length) return;
    const rec = editableObjects.find(r => r.id === hits[0].object.userData.editableId);
    if (!rec) return;
    selectedEditable = rec;
    if (selectionBoxHelper) scene.remove(selectionBoxHelper);
    selectionBoxHelper = new THREE.BoxHelper(rec.obj, 0xf2b705);
    scene.add(selectionBoxHelper);
    window.EditorAICore.syncSelectionUI(serializeEd(rec));
  }

  function buildEditorAdapter() {
    return {
      updateSelected(patch) {
        if (!selectedEditable) return null;
        selectedEditable.obj.position.set(patch.x, patch.y, patch.z);
        selectedEditable.obj.scale.set(patch.sx, patch.sy, patch.sz);
        if (patch.color && patch.color !== selectedEditable.colorHex) {
          selectedEditable.colorHex = patch.color;
          selectedEditable.obj.traverse(ch => {
            if (ch.isMesh && ch.material && ch.material.color) {
              ch.material = ch.material.clone(); ch.material.color.set(patch.color);
            }
          });
        }
        if (selectionBoxHelper) selectionBoxHelper.update();
        return serializeEd(selectedEditable);
      },
      restoreObject(id, snap) {
        const rec = editableObjects.find(r => r.id === id);
        if (!rec) return null;
        selectedEditable = rec;
        return this.updateSelected(snap);
      },
      deleteObject(id) {
        const idx = editableObjects.findIndex(r => r.id === id);
        if (idx === -1) return;
        scene.remove(editableObjects[idx].obj);
        editableObjects.splice(idx, 1);
        if (selectionBoxHelper) { scene.remove(selectionBoxHelper); selectionBoxHelper = null; }
        selectedEditable = null;
      },
      spawnAsset(kind) {
        const dir = new THREE.Vector3(); camera.getWorldDirection(dir); dir.y = 0; dir.normalize();
        const sx = player.pos.x + dir.x * 5.2, sz = player.pos.z + dir.z * 5.2, sy = player.pos.y;
        let rec = null;
        if (["monza", "taxi", "sedan", "hatch", "coupe", "compact", "wagon", "suv", "pickup", "police"].includes(kind)) {
          const tune = window.CarPhysicsFX?.getTune(kind);
          createVehicleEntity({ kind, name: tune ? tune.label : `Novo ${kind}`, x: sx, z: sz, yaw: player.yaw, ai: false, colorHex: kind === "police" ? "#f2f4f8" : "#f2b705" });
          rec = editableObjects[editableObjects.length - 1];
        } else if (kind === "holofote" || kind === "candeeiro") {
          const g = new THREE.Group();
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 4.2, 8), new THREE.MeshStandardMaterial({ color: 0x22262e }));
          pole.position.y = 2.1; g.add(pole);
          const pl = new THREE.PointLight(kind === "holofote" ? 0xffffff : 0xffaa44, 2.6, 22);
          pl.position.y = 4.2; g.add(pl);
          g.position.set(sx, sy, sz); scene.add(g);
          rec = registerEditable(g, kind === "holofote" ? "Holofote Estúdio" : "Candeeiro Sódio", "luz", "#ffaa44");
        } else {
          const col = kind === "arvore" ? 0x2f6b3c : kind === "banco" ? 0x7c5334 : 0xa62626;
          const m = new THREE.Mesh(kind === "arvore" ? new THREE.ConeGeometry(1.4, 3.6, 10) : new THREE.BoxGeometry(1.6, 0.9, 0.8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 }));
          m.position.set(sx, sy + (kind === "arvore" ? 1.8 : 0.45), sz); scene.add(m);
          rec = registerEditable(m, `Novo ${kind}`, "prop", "#" + col.toString(16).padStart(6, "0"));
        }
        selectedEditable = rec;
        if (selectionBoxHelper) scene.remove(selectionBoxHelper);
        selectionBoxHelper = new THREE.BoxHelper(rec.obj, 0xf2b705);
        scene.add(selectionBoxHelper);
        return serializeEd(rec);
      },
      teleport(dest) {
        const elTP = elToWorld(-34.0, 0);
        const garTP = garToWorld(40.0, -11.35);
        const paTP = paToWorld(0, 11.2);
        const spots = {
          casa:        { x: -24.8 + HOME_OX, y: 4.2,  z: 6.4 + HOME_OZ, yaw: 0.4,   camYaw: 2.65 },
          rua_casa:    { x: -374.8,          y: 0.14, z: 48.0,          yaw: 1.57,  camYaw: -1.57 },
          pink_street: { x: 42.0,            y: 0.08, z: 0.0,           yaw: 1.57,  camYaw: -1.57 },
          musicbox:    { x: -19.0,           y: 0.08, z: -0.5,          yaw: Math.PI, camYaw: 0.0 },
          pensao:      { x: paTP.x,          y: 0.14, z: paTP.z,        yaw: PA_YAW + Math.PI, camYaw: PA_YAW },
          elecuente:   { x: elTP.x,          y: 0.08, z: elTP.z,        yaw: Math.PI * 0.5 + SLANT_YAW, camYaw: -Math.PI * 0.5 + SLANT_YAW },
          tasca:       { x: 190.5,           y: 0.14, z: 110.2,         yaw: Math.PI * 0.5, camYaw: -Math.PI * 0.5 },
          parque:      { x: 83.4,            y: 0.08, z: 128.0,         yaw: Math.PI, camYaw: 0.0 },
          garagem:     { x: garTP.x,         y: 0.08, z: garTP.z,       yaw: -Math.PI * 0.5 + SLANT_YAW, camYaw: Math.PI * 0.5 + SLANT_YAW },
          cais:        { x: 20.0,            y: 0.06, z: 162.0,         yaw: 0.25,  camYaw: -2.89 }
        };
        const sp = spots[dest];
        if (!sp) return;
        if (state.drivingVehicle) handleVehicleToggleF();
        setActiveLocation(dest === "casa" ? "hero_house" : "exterior");
        player.pos.set(sp.x, sp.y, sp.z); player.vel.set(0, 0, 0);
        if (sp.yaw !== undefined) { player.yaw = sp.yaw; player.loco.yaw = sp.yaw; }
        player.loco.vx = 0; player.loco.vz = 0; player.loco.speed = 0;
        if (sp.camYaw !== undefined) camYaw = sp.camYaw;
        camIdleTimer = 0;
        state.elevatorFloor = (sp.y > 2) ? 1 : 0; state.elevatorY = state.elevatorFloor ? 4.2 : 0;
      },
      adjustLighting(delta) { state.ambientBoost = Math.max(-0.18, Math.min(0.45, state.ambientBoost + delta)); },
      exportCustomizations() { return { version: "A-ThreeJS-PinkStreet", exportedAt: new Date().toISOString(), objects: editableObjects.slice(-40).map(serializeEd) }; }
    };
  }

  function getDetailsCtx() {
    return {
      THREE, scene, makePBR, loadImgTex, makeBox, addCollider,
      getTerrainHeight, getTerrainBaseNoBridge, getDiffuseHaloTex, getDiffuseBeamTex,
      registerEditable, osmBuildingMeshes, osmSectorGroups, clubSpotlights,
      createRedObjectArrow, createSignifierRing, propsFX, TEX_BASE, PBR_BASE
    };
  }

  // ---------- INIT ----------
  async function init() {
    const requestGamePointerLock = (el) => {
      const target = el || (renderer ? renderer.domElement : document.getElementById("game-canvas"));
      if (!target || document.pointerLockElement === target) return;
      try {
        const res = target.requestPointerLock?.();
        if (res && typeof res.catch === "function") res.catch(() => {});
      } catch (_) {}
    };

    UIShell.mount({
      version: "A",
      engineLabel: "Pink Street, Lisboa",
      onStoryStart: (storyId) => {
        const p = window.MissionsData.PROTAGONISTS.find(x => x.id === storyId) || window.MissionsData.PROTAGONISTS[0];
        state.protagonist = p;
        state.started = true;
        spawnPlayer(p);
        UIShell.refreshBriefing(state.missionId);
        requestGamePointerLock();
      },
      onResume: () => {
        if (state.started && !state.cutscene && !window.Rhythm5Lane.isActive()) {
          requestGamePointerLock();
        }
      },
      onGraphicsChange: (cfg) => {
        state.lodDistance = cfg.lod; state.npcRadius = cfg.npcRadius; state.shadows = cfg.shadows;
        if (cfg.mouseSens !== undefined) state.mouseSens = Number(cfg.mouseSens) || 1.0;
        if (cfg.invertY !== undefined) state.invertY = !!cfg.invertY;
        if (cfg.invertX !== undefined) state.invertX = !!cfg.invertX;
        if (cfg.showBarriers !== undefined) {
          showInvisibleBarriers = !!cfg.showBarriers;
          if (invisibleBarrierGroup) invisibleBarrierGroup.visible = showInvisibleBarriers;
        }
        if (renderer) {
          renderer.setPixelRatio(Math.min(1.25, (window.devicePixelRatio || 1) * cfg.res));
          renderer.shadowMap.enabled = !!cfg.shadows;
          if (moonLight) moonLight.castShadow = !!cfg.shadows;
        }
        if (camera) { camera.far = Math.max(2100, cfg.lod + 1150); camera.updateProjectionMatrix(); }
        if (scene?.fog) scene.fog.far = Math.max(480, cfg.lod + 260);
      }
    });

    window.LoadingScreen?.mount({
      subtitle: "«Ódio Puro no Meu Peito» · Pink Street, Lisboa",
      status: "A preparar o 1.º Direito e a Pink Street...",
      totalSteps: 10,
      basePct: 18
    });

    // Garantir arranque direto no jogo (nunca mostrar o antigo ecrã vermelho de seleção!)
    const startElEarly = document.getElementById("start-screen");
    if (startElEarly) { startElEarly.classList.add("hidden"); startElEarly.style.display = "none"; }

    window.FiltersSystem.loadSaved("noite_sodio_quente");
    UIShell.syncFilterUI();

    function createResilientWebGLRenderer(initialCanvas) {
      let curCanvas = initialCanvas;
      const replaceCanvas = () => {
        const fresh = document.createElement("canvas");
        fresh.id = curCanvas?.id || "game-canvas";
        fresh.tabIndex = 0;
        if (curCanvas && curCanvas.parentNode) curCanvas.parentNode.replaceChild(fresh, curCanvas);
        curCanvas = fresh;
        return curCanvas;
      };
      const attempts = [
        () => new THREE.WebGLRenderer({ canvas: curCanvas, antialias: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: false }),
        () => new THREE.WebGLRenderer({ canvas: curCanvas, antialias: false, powerPreference: "default", failIfMajorPerformanceCaveat: false }),
        () => new THREE.WebGLRenderer({ canvas: replaceCanvas(), antialias: false, powerPreference: "default", failIfMajorPerformanceCaveat: false }),
        () => {
          const c = replaceCanvas();
          const glOpts = { antialias: false, alpha: false, depth: true, stencil: false, failIfMajorPerformanceCaveat: false };
          const gl = c.getContext("webgl2", glOpts) || c.getContext("webgl", glOpts) || c.getContext("experimental-webgl", glOpts);
          if (!gl) throw new Error("Sem contexto WebGL (opções reduzidas)");
          return new THREE.WebGLRenderer({ canvas: c, context: gl, antialias: false });
        },
        () => {
          // Tentativa ultra-permissiva sem quaisquer flags extra (alguns drivers/browsers rejeitam powerPreference/alpha)
          const c = replaceCanvas();
          const gl = c.getContext("webgl") || c.getContext("experimental-webgl") || c.getContext("webgl2");
          if (!gl) throw new Error("Browser devolveu contexto WebGL nulo (aceleração gráfica desligada ou GPU bloqueada)");
          return new THREE.WebGLRenderer({ canvas: c, context: gl });
        }
      ];
      let lastErr = null;
      for (const fn of attempts) {
        try {
          const r = fn();
          if (r && r.getContext()) return { renderer: r, canvas: curCanvas };
        } catch (err) {
          lastErr = err;
        }
      }
      const probe = document.createElement("canvas");
      const hasGL2 = !!probe.getContext("webgl2");
      const hasGL1 = !!(probe.getContext("webgl") || probe.getContext("experimental-webgl"));
      const diag = `WebGL2: ${hasGL2 ? "OK" : "Indisponível"} · WebGL1: ${hasGL1 ? "OK" : "Indisponível"}`
        + (lastErr?.message ? ` · ${lastErr.message}` : "");
      const outErr = new Error(diag);
      outErr.diagnostic = diag;
      throw outErr;
    }

    let canvas = document.getElementById("game-canvas");
    try {
      const created = createResilientWebGLRenderer(canvas);
      renderer = created.renderer;
      canvas = created.canvas;
    } catch (e2) {
      window.LoadingScreen?.finish("Erro WebGL no browser.");
      const detailMsg = "O teu browser bloqueou o WebGL 3D. Ativa «Usar aceleração gráfica quando disponível» nas Definições → Sistema do browser (Opera/Chrome/Edge) e reinicia o browser."
        + (e2?.diagnostic ? ` (${e2.diagnostic})` : "");
      if (UIShell.showWebGLError) {
        UIShell.showWebGLError(detailMsg);
      } else {
        UIShell.setLoading(detailMsg);
      }
      console.error("WebGL init falhou:", e2);
      return;
    }
    // Libertar contexto WebGL ao sair/recarregar para nunca esgotar o limite do browser entre separadores!
    const releaseWebGL = () => {
      try {
        const gl = renderer?.getContext?.();
        renderer?.dispose?.();
        gl?.getExtension?.("WEBGL_lose_context")?.loseContext?.();
      } catch (_) {}
    };
    window.addEventListener("pagehide", releaseWebGL);
    window.addEventListener("beforeunload", releaseWebGL);
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      UIShell.setLoading("A recuperar placa gráfica (WebGL)... aguarda 1s ou recarrega [F5].");
    }, false);
    canvas.addEventListener("webglcontextrestored", () => {
      UIShell.setLoading(null);
      if (renderer && canvas) renderer.setSize(canvas.clientWidth || 800, canvas.clientHeight || 600, false);
    }, false);

    renderer.setPixelRatio(Math.min(1.25, window.devicePixelRatio || 1));
    renderer.setSize(canvas.clientWidth || 800, canvas.clientHeight || 600, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.type = THREE.BasicShadowMap;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b101d);
    scene.fog = new THREE.Fog(0x101424, 140, 520);

    camera = new THREE.PerspectiveCamera(60, 4 / 3, 0.35, 2100);
    gltfLoader = new THREE.GLTFLoader();
    texLoader = new THREE.TextureLoader();

    hemiLight = new THREE.HemisphereLight(0x6d84c4, 0x3b2d22, 0.56);
    scene.add(hemiLight);
    moonLight = new THREE.DirectionalLight(0xffd8aa, 0.58);
    moonLight.position.set(80, 120, -60);
    moonLight.castShadow = false;
    moonLight.shadow.mapSize.set(1024, 1024);
    scene.add(moonLight);

    // Aplicar de imediato todas as definições guardadas no painel Opções do Menu Inicial!
    UIShell.applySavedGraphics?.();

    carHeadlight = new THREE.SpotLight(0xffecc2, 0, 52, Math.PI / 2.8, 0.96, 1.65);
    scene.add(carHeadlight); scene.add(carHeadlight.target);

    // Construção síncrona imediata do Novo Mapa Principal 3D + Interiores Visitáveis (60 FPS!)
    if (window.CarPhysicsFX?.createWorldFX) {
      carFX = window.CarPhysicsFX.createWorldFX(THREE, scene, getCarGroundY);
    }
    if (window.DestructibleProps?.createSystem) {
      propsFX = window.DestructibleProps.createSystem(THREE, scene, getCarGroundY, carFX);
    }
    buildSkyAndMasterplan();
    buildPredioPinkStreet();
    buildVenues();
    createBlueMissionCylinder();
    initDynamicLightPool();

    const editorAdapter = buildEditorAdapter();
    window.EditorAICore.init(editorAdapter);
    window.__STORY_MAP_DEBUG__ = {
      teleport: (d) => editorAdapter.teleport(d),
      setPos: (x, y, z, yaw, cy) => {
        player.pos.set(x, y, z); player.vel.set(0, 0, 0);
        if (yaw !== undefined) { player.yaw = yaw; player.loco.yaw = yaw; }
        if (cy !== undefined) camYaw = cy;
      },
      getState: () => ({
        x: Number(player.pos.x.toFixed(2)),
        y: Number(player.pos.y.toFixed(2)),
        z: Number(player.pos.z.toFixed(2)),
        playerYaw: Number(player.yaw.toFixed(3)),
        camYaw: Number(camYaw.toFixed(3)),
        showBarriers: showInvisibleBarriers,
        barriersCount: invisibleBarrierGroup ? invisibleBarrierGroup.children.length : 0,
        unlockedTracks: window.AudioEngine?.getUnlockedCount ? window.AudioEngine.getUnlockedCount() : null,
        cursorHidden: !!renderer?.domElement?.classList.contains("gameplay-cursor-hidden"),
        sectors: osmSectorGroups.length,
        colliders: colliders.length,
        vehicles: vehicles.length,
        npcs: npcs.length,
        dancers: clubDancers.length,
        loadedHumanModels: humanTemplates.filter(Boolean).length,
        audit: window.SurfaceLayers ? window.SurfaceLayers.getAuditReport() : null
      })
    };
    setupInputListeners(canvas);
    animate();

    window.LoadingScreen?.setProgress(22, "A carregar personagens e veículos no novo mapa principal...");
    window.AudioEngine.loadPlaylist().catch(() => {});
    buildStreetSignsAndGraffiti();
    const modelsPromise = preloadAllRealModels();
    const urlParams = new URLSearchParams(window.location.search);
    const autoTab = urlParams.get("tab") || null;

    const startElInit = document.getElementById("start-screen");
    if (startElInit) { startElInit.classList.add("hidden"); startElInit.style.display = "none"; }

    modelsPromise.finally(() => {
      if (!state.started) {
        document.getElementById("hud-layer")?.classList.add("visible");
        state.protagonist = window.MissionsData.PROTAGONISTS[0];
        state.started = true;
        spawnPlayer(state.protagonist);
        UIShell.refreshBriefing(state.missionId);
        if (autoTab) UIShell.setPause(true, autoTab, false);
      }
      window.LoadingScreen?.finish();
    });
  }

  // ---------- PLACAS DE RUA LISBOETAS & GRAFITIS «ÓDIO PURO» NA PINK STREET ----------
  async function buildStreetSignsAndGraffiti() {
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([
          document.fonts.load('44px "AlbumPlacasRua"').catch(() => {}),
          document.fonts.load('74px "AlbumGrafiti"').catch(() => {})
        ]);
      }
    } catch (_) {}

    const makeTextPlane = (w, h, drawFn, opts = {}) => {
      const cv = document.createElement("canvas");
      cv.width = opts.cw || 512; cv.height = opts.ch || 256;
      drawFn(cv.getContext("2d"), cv.width, cv.height);
      const tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      const mat = new THREE.MeshStandardMaterial({
        map: tex, transparent: !!opts.transparent, roughness: opts.roughness ?? 0.78, metalness: 0.05,
        emissive: new THREE.Color(opts.emissive || 0x111111), emissiveMap: opts.emissiveMap ? tex : null,
        emissiveIntensity: opts.emissiveIntensity ?? 0.25, polygonOffset: true, polygonOffsetFactor: -2
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(opts.x, opts.y, opts.z);
      mesh.rotation.y = opts.ry || 0;
      scene.add(mesh);
      return mesh;
    };

    const drawStreetPlaque = (title, sub) => (ctx, W, H) => {
      ctx.fillStyle = "#e8e4d8"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#1a2e52"; ctx.lineWidth = 14; ctx.strokeRect(12, 12, W - 24, H - 24);
      ctx.strokeStyle = "#2b4a7a"; ctx.lineWidth = 3; ctx.strokeRect(24, 24, W - 48, H - 48);
      ctx.fillStyle = "#101824"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = '44px "AlbumPlacasRua", Georgia, serif'; ctx.fillText(title, W / 2, H * 0.44);
      if (sub) {
        ctx.font = '22px "AlbumPlacasRua", Georgia, serif'; ctx.fillStyle = "#2b3b54";
        ctx.fillText(sub, W / 2, H * 0.76);
      }
    };

    // Placas fixas nos edifícios heróis alinhados ao mapa Road-First
    const elPlaque = elToWorld(-24.08, 6.0);
    [
      { t: "CASA DE NERO",      s: "1.º DIREITO · LISBOA",   x: -376.37,    y: 3.55, z: 46.0,       ry: Math.PI / 2 },
      { t: "PINK STREET",       s: "BAR MUSIC BOX (R/C)",    x: -13.0,      y: 3.30, z: -5.45,      ry: 0 },
      { t: "ELECUENTE CLUB",    s: "EXTREMO ESTE PINK ST.",  x: elPlaque.x, y: 3.45, z: elPlaque.z, ry: -Math.PI / 2 + SLANT_YAW }
    ].forEach(p => makeTextPlane(1.85, 0.76, drawStreetPlaque(p.t, p.s), { x: p.x, y: p.y, z: p.z, ry: p.ry, cw: 512, ch: 210, emissive: 0x262622, emissiveMap: true, emissiveIntensity: 0.28 }));

    const postMat = new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.7, roughness: 0.35 });
    const addSignPost = (title, sub, x, z, ry = Math.PI) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.6, 8), postMat);
      post.position.set(x, 1.8, z); scene.add(post);
      const backPlate = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.78, 0.06), postMat);
      backPlate.position.set(x, 3.25, z); backPlate.rotation.y = ry; scene.add(backPlate);
      const drawFn = drawStreetPlaque(title, sub);
      makeTextPlane(1.90, 0.74, drawFn, {
        x: x + Math.sin(ry) * 0.04, y: 3.25, z: z + Math.cos(ry) * 0.04, ry,
        cw: 512, ch: 210, emissive: 0x262622, emissiveMap: true, emissiveIntensity: 0.32
      });
      makeTextPlane(1.90, 0.74, drawFn, {
        x: x - Math.sin(ry) * 0.04, y: 3.25, z: z - Math.cos(ry) * 0.04, ry: ry + Math.PI,
        cw: 512, ch: 210, emissive: 0x262622, emissiveMap: true, emissiveIntensity: 0.32
      });
    };
    const garPost = garToWorld(35.0, -18.3);
    addSignPost("PINK STREET", "ZONA PEDONAL · BARES", -45.5, -3.5, Math.PI * 0.5);
    addSignPost("PASSADIÇO TEJO", "ROULOTTES · COMIDA & BEBIDA", 20.0, 145.0, 0);
    addSignPost("GARAGEM VIDEOCLIP", "PÁTIO NORDESTE", garPost.x, garPost.z, Math.PI * 0.5 + SLANT_YAW);

    const drawGraffiti = (text, fill, glow) => (ctx, W, H) => {
      ctx.clearRect(0, 0, W, H);
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.04);
      ctx.font = '72px "AlbumGrafiti", Impact, sans-serif';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 8; ctx.strokeStyle = "#06070a";
      ctx.shadowColor = glow; ctx.shadowBlur = 14;
      ctx.strokeText(text, 0, 0); ctx.fillStyle = fill; ctx.fillText(text, 0, 0);
      ctx.restore();
    };

    const garGraf = garToWorld(6.35, -11.35);
    const elGraf = elToWorld(-24.08, -7.5);
    [
      { text: "ODIO PURO",         fill: "#f5f5f5", glow: "#ec4899", x: garGraf.x, y: 2.55, z: garGraf.z, ry: Math.PI / 2 + SLANT_YAW,  w: 4.8, h: 1.55 },
      { text: "NO MEU PEITO",      fill: "#f2b705", glow: "#c850ff", x: elGraf.x,  y: 2.30, z: elGraf.z,  ry: -Math.PI / 2 + SLANT_YAW, w: 3.8, h: 1.35 },
      { text: "CASA NERO 1º DTO",  fill: "#ffffff", glow: "#ec4899", x: -376.37,   y: 2.35, z: 55.5,      ry: Math.PI / 2,              w: 2.6, h: 0.78 }
    ].forEach(g => makeTextPlane(g.w, g.h, drawGraffiti(g.text, g.fill, g.glow), {
      x: g.x, y: g.y, z: g.z, ry: g.ry, cw: 768, ch: 256, transparent: true, roughness: 0.9, emissive: 0x333333, emissiveMap: true, emissiveIntensity: 0.25
    }));
  }

  function setupInputListeners(canvas) {
    const syncViewportSize = () => {
      if (!renderer || !canvas) return;
      const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", syncViewportSize);
    if (window.ResizeObserver) new ResizeObserver(syncViewportSize).observe(canvas);
    syncViewportSize();

    const setKeyFlag = (e, down) => {
      keys[e.code] = down;
      const k = (e.key || "").toLowerCase();
      if (k === "w") keys.KeyW = down;
      else if (k === "s") keys.KeyS = down;
      else if (k === "a") keys.KeyA = down;
      else if (k === "d") keys.KeyD = down;
    };
    const lockPointer = () => {
      if (document.pointerLockElement === canvas) return;
      try {
        const res = canvas.requestPointerLock?.();
        if (res && typeof res.catch === "function") res.catch(() => {});
      } catch (_) {}
    };

    let lastHoverX = null, lastHoverY = null;
    document.addEventListener("pointerlockchange", () => {
      mouseDragging = false;
      lastHoverX = null; lastHoverY = null;
    });
    canvas.addEventListener("mouseleave", () => { lastHoverX = null; lastHoverY = null; });
    window.addEventListener("blur", () => {
      Object.keys(keys).forEach(k => { keys[k] = false; });
      mouseDragging = false; lastHoverX = null; lastHoverY = null;
    });
    window.addEventListener("keydown", (e) => {
      if (document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
      setKeyFlag(e, true);
      if (window.Rhythm5Lane.isActive()) { if (window.Rhythm5Lane.handleKeyDown(e.code)) e.preventDefault(); return; }
      if (state.cutscene && (e.code === "Enter" || e.code === "Space")) { e.preventDefault(); endCutscene(); return; }
      if (e.code === "Escape" && state.started) { UIShell.setPause(!UIShell.isPaused()); return; }
      if (e.code === "F10" && state.started) { e.preventDefault(); UIShell.setPause(!UIShell.isPaused() || !UIShell.isLiveEditor(), "editor", true); return; }
      if (e.code === "KeyM" && state.started && !UIShell.isPaused()) { UIShell.setPause(true, "musicas", false); return; }
      if (UIShell.isPaused()) return;
      if (state.started && !UIShell.isPaused() && !state.cutscene && !window.Rhythm5Lane.isActive() && ["KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) {
        lockPointer();
      }
      if (e.code === "KeyE") {
        if (window.AudioEngine?.ensureInit) window.AudioEngine.ensureInit();
        handleInteractE();
      }
      if (e.code === "KeyF") handleVehicleToggleF();
      if (e.code === "KeyC" && !e.repeat && state.started && !state.drivingVehicle && !UIShell.isPaused()) {
        window.PlayerLocomotion.toggleCrouch(player.loco);
        const cr = !!(player.loco && player.loco.crouching);
        if (window.AudioEngine?.playToggle) window.AudioEngine.playToggle(cr);
        UIShell.showFeedback(cr ? "Modo Furtivo (Agachado)" : "De Pé", "info", false);
      }
      if (e.code === "KeyH" && state.drivingVehicle && window.AudioEngine) window.AudioEngine.playHorn();
    });
    window.addEventListener("keyup", (e) => { setKeyFlag(e, false); });
    document.getElementById("cutscene-skip-btn")?.addEventListener("click", endCutscene);

    canvas.addEventListener("mousedown", (e) => {
      if (UIShell.isLiveEditor()) { selectEditableByClick(e.clientX, e.clientY); return; }
      if (!state.started || UIShell.isPaused() || state.cutscene || window.Rhythm5Lane.isActive()) return;
      if (e.button === 0) {
        if (document.pointerLockElement !== canvas) {
          lockPointer();
          mouseDragging = true; lastMouseX = e.clientX; lastMouseY = e.clientY;
          return;
        }
        if (!state.drivingVehicle) triggerPunchCombo();
      } else if (e.button === 2) {
        lockPointer();
        mouseDragging = true; lastMouseX = e.clientX; lastMouseY = e.clientY;
      }
    });
    window.addEventListener("mouseup", () => { mouseDragging = false; });
    window.addEventListener("mousemove", (e) => {
      if (!state.started || UIShell.isPaused() || state.cutscene || window.Rhythm5Lane.isActive()) return;
      let dx = 0, dy = 0;
      if (document.pointerLockElement === canvas) {
        dx = e.movementX * 0.0028; dy = e.movementY * 0.0022;
      } else if (mouseDragging) {
        dx = (e.clientX - lastMouseX) * 0.004; dy = (e.clientY - lastMouseY) * 0.003;
        lastMouseX = e.clientX; lastMouseY = e.clientY;
      } else if (e.target === canvas) {
        if (lastHoverX !== null && lastHoverY !== null) {
          dx = (e.clientX - lastHoverX) * 0.0032;
          dy = (e.clientY - lastHoverY) * 0.0024;
        }
        lastHoverX = e.clientX; lastHoverY = e.clientY;
      } else return;
      dx = Math.max(-0.28, Math.min(0.28, dx * (state.mouseSens || 1.0) * (state.invertX ? -1 : 1)));
      dy = Math.max(-0.22, Math.min(0.22, dy * (state.mouseSens || 1.0) * (state.invertY ? -1 : 1)));
      if (Math.abs(dx) > 0.0001 || Math.abs(dy) > 0.0001) {
        if (state.drivingVehicle) {
          carCamYawOff = window.PlayerLocomotion.wrapAngle(carCamYawOff - dx);
          carCamPitch = Math.max(-0.08, Math.min(0.85, carCamPitch + dy));
          carCamIdleTimer = 0;
        } else {
          camYaw = window.PlayerLocomotion.wrapAngle(camYaw - dx);
          camPitch = Math.max(-0.18, Math.min(0.75, camPitch + dy));
          camIdleTimer = 0;
        }
      }
    });
    canvas.addEventListener("wheel", (e) => {
      if (state.drivingVehicle) {
        carCamDist = Math.max(3.4, Math.min(11.0, carCamDist + Math.sign(e.deltaY) * 0.5));
        carCamIdleTimer = 0;
      } else {
        camDist = Math.max(2.2, Math.min(9.5, camDist + Math.sign(e.deltaY) * 0.45));
      }
    }, { passive: true });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  let lastTs = performance.now(), fpsFrames = 0, fpsAcc = 0, lastSnapTs = 0;
  function animate(now = performance.now()) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    const elapsed = now * 0.001;

    fpsFrames++; fpsAcc += dt;
    if (fpsAcc >= 0.6) {
      state.currentFps = Math.round(fpsFrames / fpsAcc);
      const el = document.getElementById("hud-fps");
      if (el) el.textContent = `${state.currentFps} FPS`;
      fpsFrames = 0; fpsAcc = 0;
    }

    if (!state.started) {
      camera.position.set(Math.sin(elapsed * 0.14) * 34, 15, Math.cos(elapsed * 0.14) * 38);
      camera.lookAt(0, 3, 0);
      renderer.render(scene, camera);
      return;
    }

    const hideCursor = state.started && !UIShell.isPaused() && !state.cutscene && !window.Rhythm5Lane.isActive();
    if (renderer && renderer.domElement) {
      renderer.domElement.classList.toggle("gameplay-cursor-hidden", hideCursor);
    }

    if (!UIShell.isPaused() || UIShell.isLiveEditor()) {
      if (state.doorTransition) {
        updateDoorTransition(dt);
      } else if (state.cutscene) {
        updateCutscene(dt);
      } else if (window.Rhythm5Lane && window.Rhythm5Lane.isPlaying && window.Rhythm5Lane.isPlaying()) {
        // Camada 1 — StageCamera independente da jogabilidade (alterna 4 planos suaves: pan, orbit, zoom, close-up!)
        const isClub = window.Rhythm5Lane.getMode && window.Rhythm5Lane.getMode() === "elecuente";
        const anchor = isClub
          ? elToWorld(1.0, 0)
          : { x: -23.2 + HOME_OX, z: 10.4 + HOME_OZ };
        const baseY = isClub ? 0.8 : 4.2;
        const shotIdx = Math.floor(elapsed / 7.5) % 4;
        const u = (elapsed % 7.5) / 7.5;
        let cx = anchor.x, cy = baseY + 1.9, cz = anchor.z;
        let lx = anchor.x, ly = baseY + 1.25, lz = anchor.z;
        if (shotIdx === 0) {
          // Plano 1: Pan suave lateral sobre o músico ao piano / palco
          cx = anchor.x - 2.6 + u * 1.4;
          cy = baseY + 1.85;
          cz = anchor.z - 2.4;
        } else if (shotIdx === 1) {
          // Plano 2: Órbita frontal diagonal baixa
          const ang = -0.85 + u * 0.75;
          cx = anchor.x + Math.sin(ang) * 3.1;
          cy = baseY + 1.45 + u * 0.35;
          cz = anchor.z - Math.cos(ang) * 2.9;
        } else if (shotIdx === 2) {
          // Plano 3: Plano aberto com zoom lento (dolly-in)
          cx = anchor.x + 2.4 - u * 0.9;
          cy = baseY + 2.35 - u * 0.25;
          cz = anchor.z - 3.6 + u * 1.0;
        } else {
          // Plano 4: Close-up de perfil com ligeiro movimento vertical
          cx = anchor.x - 1.9;
          cy = baseY + 1.55 + Math.sin(u * Math.PI) * 0.22;
          cz = anchor.z - 1.55 - u * 0.55;
        }
        camera.position.set(cx, cy, cz);
        camera.lookAt(lx, ly, lz);
      } else if (!window.Rhythm5Lane.isActive()) {
        if (!UIShell.isLiveEditor()) {
          if (!state.drivingVehicle) updatePlayerOnFoot(dt, elapsed);
          if (activeLocation === "exterior") updateVehicles(dt, elapsed);
        }
        updateNPCs(dt, elapsed);
      }
      updateEnvironmentAndTriggers(dt, elapsed);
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
      if (UIShell.updateCoords) {
        const cp = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
        const cpEl = worldToEl(cp.x, cp.z);
        const cpGar = worldToGar(cp.x, cp.z);
        const cpPa = worldToPa(cp.x, cp.z);
        let locName = "Pink Street · Lisboa";
        if (cp.x < -376.4 && cp.z > 39 && cp.z < 75 && cp.y > 2.8) locName = "1.º Direito (Casa de Nero)";
        else if (cp.x < -374.0 && cp.z > 38 && cp.z < 75) locName = "Casa de Nero (R/C)";
        else if (cp.x > -28.5 && cp.x < -9.5 && cp.z > -21.8 && cp.z < -5.6) locName = "Bar Music Box (R/C)";
        else if (Math.abs(cpPa.x) < 8.8 && Math.abs(cpPa.z) < 6.8) locName = "Pensão Amor (Bar)";
        else if (cp.x > 194.8 && cp.x < 212.8 && cp.z > 100.2 && cp.z < 120.2) locName = "Tasca do Cais (Bar)";
        else if (cpEl.x > -24.5 && cpEl.x < 4.5 && Math.abs(cpEl.z) < 14.5) locName = "Discoteca Elecuente";
        else if (cpGar.x > 6.0 && cpGar.x < 32.5 && cpGar.z > -22.2 && cpGar.z < -0.5) locName = "Garagem Videoclip";
        else if (cp.x >= 40.8 && cp.x <= 126.0 && cp.z >= 96.8 && cp.z <= 125.5) locName = "Parque Sul (30×10)";
        else if (cp.x >= -430 && cp.x <= -335 && cp.z >= -42.8 && cp.z <= -13) locName = "Parque Oeste";
        else if (cp.z >= 130.0) locName = "Passadiço / Rio Tejo";
        else if (cp.z >= 125.0) locName = "Av. Ribeira das Naus";
        else if (cp.x >= -72 && cp.x <= 214 && cp.z >= -6.3 && cp.z <= 6.3) locName = "Pink Street";
        else if (cp.x >= 140 && cp.z <= -42) locName = "Pátio Nordeste";
        UIShell.updateCoords(cp.x, cp.y, cp.z, locName);
        if (now - lastSnapTs > 250 || UIShell.isPaused()) {
          lastSnapTs = now;
          UIShell.updateGameSnapshot?.({
            money: state.money,
            health: state.health,
            stamina: state.stamina,
            zone: locName,
            missionId: state.missionId,
            driving: !!state.drivingVehicle,
            vehicleName: state.drivingVehicle?.name || "",
            vehicleCount: vehicles.length,
            npcCount: npcs.length,
            fps: state.currentFps || 60,
            elapsed,
            gameMinutes: state.gameMinutes
          });
        }
      }

      if (window.AudioEngine) {
        const dv = state.drivingVehicle;
        window.AudioEngine.updateSpatial(
          player.pos,
          dv ? dv.speed : null,
          dv ? {
            rpm: dv.rpm,
            skid: dv.skid,
            health: dv.health,
            sputter: dv.sputterActive,
            gear: dv.gear,
            shifting: !!dv.shifting,
            throttle: dv.throttle || 0,
            downshiftBlip: (dv.downshiftBlipTimer || 0) > 0
          } : null
        );
      }
      // O minimapa acompanha SEMPRE a orientação do corpo do personagem/veículo (NÃO a câmara!)
      const bodyYaw = state.drivingVehicle ? state.drivingVehicle.yaw : player.yaw;
      UIShell.drawRadar(player.pos, bodyYaw, getRadarTarget(), vehicles.map(v => ({ x: v.pos.x, z: v.pos.z })));
    }

    if (window.LightGlare) window.LightGlare.update(camera, elapsed);
    if (window.Rhythm5Lane && window.Rhythm5Lane.isPlaying && window.Rhythm5Lane.isPlaying()) {
      // Separação estrita em 3 camadas: Camada 1 (StageCamera) -> clearDepth() -> Camada 2 (HighwayCamera fixa)!
      renderer.autoClear = false;
      renderer.clear();
      renderer.render(scene, camera);
      renderer.clearDepth();
      window.Rhythm5Lane.renderHighway3D(renderer);
      renderer.autoClear = true;
    } else {
      renderer.render(scene, camera);
    }
  }

  window.addEventListener("DOMContentLoaded", init);
})();
