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

  // Deslocamento Z do Prédio do 1.º Direito no mapa centrado da Pink Street
  const HOME_OZ = 28;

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
    trafficLoopTime: 0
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
    pos: new THREE.Vector3(-24.8, 4.2, 6.4 + HOME_OZ),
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
    t.anisotropy = 4;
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

  function addCollider(minX, maxX, minZ, maxZ, minY = -2, maxY = 30) {
    const c = { minX, maxX, minZ, maxZ, minY, maxY };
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
    scene.add(m);
    if (collide) addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y - h / 2, y + h / 2);
    if (camBlock || collide || h >= 0.35) cameraWallMeshes.push(m);
    if (editName) registerEditable(m, editName, "arquitetura");
    return m;
  }

  // ---------- CÉU NOTURNO DE LISBOA + ZONA RIBEIRINHA DA PINK STREET & CAIS DO SODRÉ ----------
  function buildSkyAndPinkStreetBase() {
    // Cúpula celeste noturna de Lisboa (degradê suave sem quadrados desfocados + campo real THREE.Points de estrelas!)
    const skyCanvas = document.createElement("canvas");
    skyCanvas.width = 512; skyCanvas.height = 256;
    const sc = skyCanvas.getContext("2d");
    const sg = sc.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0.0, "#050814");
    sg.addColorStop(0.45, "#0d142b");
    sg.addColorStop(0.72, "#1d182d");
    sg.addColorStop(0.88, "#341d26");
    sg.addColorStop(1.0, "#100c14");
    sc.fillStyle = sg;
    sc.fillRect(0, 0, 512, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.encoding = THREE.sRGBEncoding;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(1250, 28, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    skyDome.position.set(0, 0, 20);
    scene.add(skyDome);

    // 420 Estrelas pontuais nítidas estritamente acima do horizonte (ZERO estrelas atrás da encosta de Almada!)
    const starCoords = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(0.26 + Math.random() * 0.74);
      const r = 1120;
      starCoords[i * 3]     = r * Math.sin(ph) * Math.cos(th);
      starCoords[i * 3 + 1] = r * Math.cos(ph);
      starCoords[i * 3 + 2] = 20 + r * Math.sin(ph) * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starCoords, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff6e5, size: 2.2, sizeAttenuation: false, fog: false, depthTest: true, depthWrite: false })));

    // Lua luminosa sobre o Tejo
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(14, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff1d6, fog: false })
    );
    moon.position.set(220, 240, 440);
    scene.add(moon);

    // Estuário do Tejo a Sul do Cais do Sodré com brilho noturno azul-prata legível
    const waterGeo = new THREE.PlaneGeometry(3200, 3200, 24, 24);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = makePBR(PBR_BASE + "P1140080E_Water.jpg", null, 110, 110, {
      color: 0x1d456f,
      roughness: 0.22,
      metalness: 0.58
    });
    waterMat.emissive = new THREE.Color(0x0d2644);
    waterMat.emissiveIntensity = 0.55;
    waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.set(0, -2.2, 520);
    scene.add(waterMesh);

    // Registo anti-sobreposição (Zero Z-Fighting) de TODOS os edifícios heróis & artérias da Pink Street
    const SL = window.SurfaceLayers;
    const SY = SL ? SL.Y : { PENINSULA_TOP: 0, BUILDING_BASE: 0.02, ROAD_MAIN: 0.04, ROTUNDA_TOP: 0.065, ROAD_MARKINGS: 0.08, SIDEWALK_TOP: 0.18, KERB_TOP: 0.20 };
    if (SL) {
      SL.reset();
      // 6 Edifícios Heróis / Visitáveis da Pink Street
      SL.addReservedFootprint(-39.0, -21.0, 17.0, 53.0, "Predio 1 Direito Pink Street");
      SL.addReservedFootprint(17.0,  39.0,  -3.0, 17.0, "Bar Music Box + Esplanada");
      SL.addReservedFootprint(-57.0, -27.0, -57.0, -29.0, "Discoteca Elecuente + Praca");
      SL.addReservedFootprint(45.0,  67.0,  53.0, 82.0, "Garagem Videoclip + Acesso");
      SL.addReservedFootprint(-19.0, -1.0,  -27.0, -10.0, "Bar Pensao Amor");
      SL.addReservedFootprint(-73.0, -55.0, 57.0, 82.0, "Tasca do Cais");
      SL.addReservedFootprint(-54.8, -21.2, 53.5, 82.0, "Parque de Estacionamento Cais do Sodre");
      // Praça do Duque da Terceira
      SL.addReservedCircle(12, 70, 15.8, "Praca Duque da Terceira");
      // Artérias principais e frente ribeirinha
      SL.addReservedFootprint(-170, 170, 74, 134, "Av 24 de Julho e Frente Tejo");
      SL.addReservedFootprint(5.5, 18.5, -106, 82, "Rua do Alecrim");
      SL.addReservedFootprint(-35.5, 168, -48.5, -37.5, "Rua de Sao Paulo Este");
      SL.addReservedFootprint(-168, -57.0, -48.5, -37.5, "Rua de Sao Paulo Oeste");
      SL.addReservedFootprint(-35.5, -26.5, -48.0, -10.0, "Travessa de Sao Paulo");
      SL.addReservedFootprint(-21.0, -9.8, 14.0, 82.0, "Travessa do Corpo Santo");
    }

    // ---------- 1. PENÍNSULA NATURAL DA PINK STREET / CAIS DO SODRÉ (RODEADA PELO TEJO A SUL, ESTE E OESTE!) ----------
    const landMat = makePBR(TEX_BASE + "calcada_lisbon.png", TEX_BASE + "calcada_lisbon_normal.png", 64, 48, { roughness: 0.88, color: 0xb4b6bc });
    const landMesh = new THREE.Mesh(new THREE.PlaneGeometry(316, 238), landMat);
    landMesh.rotation.x = -Math.PI / 2;
    landMesh.position.set(0, SY.PENINSULA_TOP, 13); // Península real: x ∈ [-158..+158], z ∈ [-106..+132]
    landMesh.receiveShadow = true;
    scene.add(landMesh);

    // Muralhas de pedra do Cais a descer até ao Rio Tejo nos 3 lados costeiros da Península (Sul, Oeste e Este!)
    const quayStone = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 24, 2, { color: 0x6f6c65, roughness: 0.92 });
    const seawallS = new THREE.Mesh(new THREE.BoxGeometry(318, 6.6, 1.4), quayStone); seawallS.position.set(0, -3.3, 132.4); scene.add(seawallS);
    const seawallW = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.6, 240), quayStone); seawallW.position.set(-158.4, -3.3, 13); scene.add(seawallW);
    const seawallE = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.6, 240), quayStone); seawallE.position.set(158.4, -3.3, 13); scene.add(seawallE);

    // Parapeitos físicos em pedra + gradeamento ribeirinho em ferro forjado (ZERO barreiras invisíveis na orla!)
    const curbStone = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 16, 1, { color: 0x868178, roughness: 0.88 });
    const railIron = new THREE.MeshStandardMaterial({ color: 0x1a1e26, metalness: 0.78, roughness: 0.34 });
    // Frente Sul (Tejo): muretes sólidos + gradeamento em ferro forjado entre as 2 colunas da escadaria (x = 4.8..19.2)
    makeBox(162.8, 0.82, 0.65, curbStone, -76.6, 0.41, 131.5, true, "Murete Cais Poente");
    makeBox(138.8, 0.82, 0.65, curbStone, 88.6,  0.41, 131.5, true, "Murete Cais Nascente");
    makeBox(14.4, 0.08, 0.10, railIron, 12.0, 1.02, 131.5, true, "Gradeamento Cais das Colunas");
    makeBox(14.4, 0.06, 0.08, railIron, 12.0, 0.56, 131.5, false);
    for (let rx = 5.4; rx <= 18.6; rx += 0.88) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.02, 6), railIron);
      bar.position.set(rx, 0.51, 131.5); scene.add(bar);
    }

    // Muretes físicos costeiros nas frentes Oeste (x = -157.4) e Este (x = +157.4) sobre o Tejo (fora dos túneis viários)
    [-157.4, 157.4].forEach((cx, si) => {
      const lbl = si === 0 ? "Poente" : "Nascente";
      // Frente ribeirinha Sul da península (z = 106..131.5)
      makeBox(0.68, 0.84, 25.5, curbStone, cx, 0.42, 118.75, true, `Murete Península ${lbl} Sul`);
      // Troço médio (z = -37.5..81.5) com muros de cais e fachadas contínuas
      makeBox(0.68, 0.84, 119.0, curbStone, cx, 0.42, 22.0, true, `Murete Península ${lbl} Centro`);
      // Troço Norte (z = -104..-48.5)
      makeBox(0.68, 0.84, 55.5, curbStone, cx, 0.42, -76.25, true, `Murete Península ${lbl} Norte`);
    });

    // Encosta urbana física contínua a Norte (z = -104) — muro de contenção em pedra + fachadas pombalinas + portão no topo da Rua do Alecrim!
    const northWallStone = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 24, 2, { color: 0x5c5852, roughness: 0.92 });
    makeBox(163.0, 4.6, 1.6, northWallStone, -76.5, 2.3, -104.2, true, "Muralha Encosta Norte Oeste");
    makeBox(139.0, 4.6, 1.6, northWallStone, 88.5,  2.3, -104.2, true, "Muralha Encosta Norte Este");
    // Portão lisboeta em ferro forjado com grades verticais abertas + pilares de pedra com capitéis no topo da Rua do Alecrim (z = -103.6)
    makeBox(1.2, 3.6, 1.2, curbStone, 5.4, 1.8, -103.6, true);
    makeBox(1.44, 0.26, 1.44, curbStone, 5.4, 3.73, -103.6, false);
    makeBox(1.2, 3.6, 1.2, curbStone, 18.6, 1.8, -103.6, true);
    makeBox(1.44, 0.26, 1.44, curbStone, 18.6, 3.73, -103.6, false);
    // Barras horizontais + grades verticais abertas + colisor sólido do portão (ZERO muro preto maciço!)
    makeBox(12.2, 0.12, 0.12, railIron, 12.0, 2.45, -103.6, false);
    makeBox(12.2, 0.10, 0.10, railIron, 12.0, 1.32, -103.6, false);
    makeBox(12.2, 0.14, 0.14, railIron, 12.0, 0.16, -103.6, false);
    for (let gx = 6.2; gx <= 17.8; gx += 0.48) {
      const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 2.52, 6), railIron);
      picket.position.set(gx, 1.32, -103.6); scene.add(picket);
      const spear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 5), railIron);
      spear.position.set(gx, 2.64, -103.6); scene.add(spear);
    }
    addCollider(5.9, 18.1, -103.9, -103.3, 0, 3.2);

    const hillMat = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 3, 2, { color: 0x2c3035, roughness: 0.96 });
    const hillMesh = new THREE.Mesh(new THREE.BoxGeometry(360, 22, 60), hillMat);
    hillMesh.position.set(0, 9.5, -138);
    hillMesh.rotation.x = 0.24;
    scene.add(hillMesh);
    const northSkyline = [
      { x: -140, z: -124, w: 30, d: 20, h: 42, st: 0 }, { x: -98,  z: -128, w: 32, d: 20, h: 48, st: 1 },
      { x: -54,  z: -125, w: 28, d: 20, h: 44, st: 2 }, { x: -8,   z: -128, w: 30, d: 20, h: 52, st: 3 },
      { x: 42,   z: -126, w: 32, d: 20, h: 46, st: 0 }, { x: 92,   z: -128, w: 30, d: 20, h: 50, st: 1 },
      { x: 138,  z: -124, w: 30, d: 20, h: 40, st: 2 }
    ];
    northSkyline.forEach((b, i) => {
      const mat = makePBR(TEX_BASE + `facade_${b.st}.png`, TEX_BASE + `facade_${b.st}_normal.png`, Math.max(2, Math.round(b.w / 7)), Math.max(3, Math.round(b.h / 8)), {
        emissiveMap: TEX_BASE + `facade_${b.st}_emission.png`, emissiveColor: 0xffc97a, emissiveIntensity: 0.68
      });
      makeBox(b.w, b.h, b.d, mat, b.x, b.h / 2 + 6, b.z, false, `Skyline Encosta Norte ${i + 1}`);
    });

    // Portais de Túnel Viário nas pontas Este/Oeste da Av. 24 de Julho e Rua de São Paulo (trânsito AI entra/sai suavemente!)
    // + Grupo de visualização de barreiras invisíveis em VERMELHO TRANSPARENTE!
    invisibleBarrierGroup = new THREE.Group();
    invisibleBarrierGroup.visible = showInvisibleBarriers;
    scene.add(invisibleBarrierGroup);
    const redBarrierMat = new THREE.MeshBasicMaterial({
      color: 0xff1e2d, transparent: true, opacity: 0.30, side: THREE.DoubleSide, depthWrite: false
    });
    const redEdgeMat = new THREE.LineBasicMaterial({ color: 0xff4d5a, transparent: true, opacity: 0.78 });
    const addVisibleInvisibleBarrier = (w, h, d, x, y, z) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      const m = new THREE.Mesh(geo, redBarrierMat);
      m.position.set(x, y, z);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), redEdgeMat);
      m.add(edges);
      invisibleBarrierGroup.add(m);
      addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y - h / 2, y + h / 2);
    };

    const tunnelStone = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 4, 2, { color: 0x3b3e45, roughness: 0.92 });
    const buildTunnelPortal = (tx, tz, spanZ, hClear = 5.4) => {
      // Pilares laterais + verga superior sólida em pedra do túnel rodoviário
      makeBox(4.2, hClear + 2.2, 1.8, tunnelStone, tx, (hClear + 2.2) / 2, tz - spanZ / 2 - 0.9, true);
      makeBox(4.2, hClear + 2.2, 1.8, tunnelStone, tx, (hClear + 2.2) / 2, tz + spanZ / 2 + 0.9, true);
      makeBox(4.4, 2.2, spanZ + 3.6, tunnelStone, tx, hClear + 1.1, tz, false);
      // Fundo escuro de profundidade visual do túnel (fora da via jogável)
      const darkOut = tx < 0 ? tx - 2.0 : tx + 2.0;
      const back = new THREE.Mesh(new THREE.PlaneGeometry(spanZ, hClear), new THREE.MeshBasicMaterial({ color: 0x05060a, side: THREE.DoubleSide }));
      back.rotation.y = Math.PI / 2;
      back.position.set(darkOut, hClear / 2, tz);
      scene.add(back);
      // Única barreira invisível restante (impede o jogador/carro de sair pelo túnel do trânsito AI) -> VISÍVEL A VERMELHO TRANSPARENTE!
      addVisibleInvisibleBarrier(0.45, hClear, spanZ, tx, hClear / 2, tz);
    };
    buildTunnelPortal(-156.5, 94.0, 24.0, 5.8);  // Túnel Oeste Av. 24 de Julho (Alcântara)
    buildTunnelPortal(156.5,  94.0, 24.0, 5.8);  // Túnel Este Av. 24 de Julho (Terreiro do Paço)
    buildTunnelPortal(-156.5, -43.0, 10.2, 4.8); // Túnel Oeste Rua de São Paulo (Santos)
    buildTunnelPortal(156.5,  -43.0, 10.2, 4.8); // Túnel Este Rua de São Paulo (Baixa)

    // Blocos urbanos costeiros de fecho a Oeste (x=-151) e Este (x=+151) com vista sobre o Tejo a Sul!
    for (let z = -88; z <= 56; z += 34) {
      if (Math.abs(z + 43) < 16) continue;
      [-151, 151].forEach((bx, si) => {
        const st = (Math.abs(z) + si) % 4;
        const mat = makePBR(TEX_BASE + `facade_${st}.png`, TEX_BASE + `facade_${st}_normal.png`, 3, 3, {
          emissiveMap: TEX_BASE + `facade_${st}_emission.png`, emissiveColor: 0xffc97a, emissiveIntensity: 0.65
        });
        makeBox(11, 20 + (st * 3), 26, mat, bx, 10 + st * 1.5, z, true);
      });
    }

    // ---------- 2. REDE RODOVIÁRIA DA PINK STREET & AV. 24 DE JULHO (4 FAIXAS + PASSADEIRAS + CALÇADA!) ----------
    const asph24 = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 32, 4, { roughness: 0.66, metalness: 0.14, color: 0xc5cad2 });
    const av24 = new THREE.Mesh(new THREE.PlaneGeometry(314, 24.0), asph24);
    av24.rotation.x = -Math.PI / 2;
    av24.position.set(0, SY.ROAD_MAIN, 94.0); // z: 82..106 dentro da península (-157..+157)
    av24.receiveShadow = true;
    scene.add(av24);

    // Rua do Alecrim (N-S, x = 6..18, z = -104..59) + anel viário à volta da Praça Duque da Terceira (12, 70)
    const asphNS = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 2, 24, { roughness: 0.68, color: 0xc2c7cf });
    const alecrim = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 162), asphNS);
    alecrim.rotation.x = -Math.PI / 2;
    alecrim.position.set(12.0, SY.ROAD_MAIN, -22.0); // z: -103..+59
    alecrim.receiveShadow = true;
    scene.add(alecrim);

    const pracaAsph = new THREE.Mesh(
      new THREE.CylinderGeometry(15.4, 15.4, 0.04, 36),
      makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 5, 5, { roughness: 0.68, color: 0xc2c7cf })
    );
    pracaAsph.position.set(12.0, SY.ROAD_MAIN + 0.005, 70.0);
    pracaAsph.receiveShadow = true;
    scene.add(pracaAsph);

    // Travessa do Corpo Santo (x = -16..-9, z = 6..82 — frente ao Prédio 1.º Direito até à Av. 24 de Julho!)
    const corpoSanto = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 76), makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 1.5, 12, { roughness: 0.70, color: 0xbec3cb }));
    corpoSanto.rotation.x = -Math.PI / 2;
    corpoSanto.position.set(-12.5, SY.ROAD_MAIN, 44.0);
    corpoSanto.receiveShadow = true;
    scene.add(corpoSanto);

    // Rua de São Paulo Este (x = -35..+156, z = -48..-38) e Oeste (x = -156..-57, z = -48..-38) + Travessa de São Paulo
    const asphEW = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 20, 2, { roughness: 0.68, color: 0xc0c5cd });
    const spEast = new THREE.Mesh(new THREE.PlaneGeometry(191, 10.0), asphEW);
    spEast.rotation.x = -Math.PI / 2; spEast.position.set(60.5, SY.ROAD_MAIN, -43.0); spEast.receiveShadow = true; scene.add(spEast);
    const spWest = new THREE.Mesh(new THREE.PlaneGeometry(99, 10.0), asphEW);
    spWest.rotation.x = -Math.PI / 2; spWest.position.set(-106.5, SY.ROAD_MAIN, -43.0); spWest.receiveShadow = true; scene.add(spWest);
    const travSP = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 34.0), makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 1.5, 6, { roughness: 0.70, color: 0xc0c5cd }));
    travSP.rotation.x = -Math.PI / 2; travSP.position.set(-31.0, SY.ROAD_MAIN, -26.0); travSP.receiveShadow = true; scene.add(travSP);

    // Marcações das 4 faixas + Passadeiras na Av. 24 de Julho
    const lineWhite = new THREE.MeshBasicMaterial({ color: 0xd9dee6 });
    const lineYellow = new THREE.MeshBasicMaterial({ color: 0xf2b705 });
    for (let x = -156; x <= 156; x += 9) {
      const mid = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.28), lineYellow);
      mid.rotation.x = -Math.PI / 2; mid.position.set(x, SY.ROAD_MARKINGS, 94.0); scene.add(mid);
      [88.0, 100.0].forEach(lz => {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.18), lineWhite);
        dash.rotation.x = -Math.PI / 2; dash.position.set(x, SY.ROAD_MARKINGS, lz); scene.add(dash);
      });
    }
    const crossTex = loadImgTex(PBR_BASE + "road_marking_crossing.png", 6, 1, true);
    const zebraMat = new THREE.MeshBasicMaterial({ map: crossTex, transparent: true, opacity: 0.85, depthWrite: false });
    [-64, -14, 24, 56].forEach(zx => {
      const zm = new THREE.Mesh(new THREE.PlaneGeometry(22.6, 3.6), zebraMat);
      zm.rotation.x = -Math.PI / 2; zm.rotation.z = Math.PI / 2;
      zm.position.set(zx, SY.ROAD_MARKINGS, 94.0);
      scene.add(zm);
    });

    // Passeios elevados de Calçada Portuguesa na Av. 24 de Julho (Norte z=74..82 com aberturas de ruas; Sul z=106..131) + lancil granito!
    const calcadaLong = makePBR(TEX_BASE + "calcada_lisbon.png", TEX_BASE + "calcada_lisbon_normal.png", 64, 5, { roughness: 0.88 });
    const kerbMat = new THREE.MeshStandardMaterial({ color: 0x7c7e85, roughness: 0.85 });
    // Passeio Sul contínuo dentro da península (x = -157..+157, z = 106..131)
    const swSouth = new THREE.Mesh(new THREE.BoxGeometry(314, 0.17, 25.0), calcadaLong);
    swSouth.position.set(0, SY.SIDEWALK_TOP - 0.085, 118.5); swSouth.receiveShadow = true; scene.add(swSouth);
    const kerbS = new THREE.Mesh(new THREE.BoxGeometry(314, 0.19, 0.24), kerbMat);
    kerbS.position.set(0, SY.KERB_TOP - 0.095, 106.1); scene.add(kerbS);

    // Passeio Norte da Av. 24 de Julho (z = 74..82) com acesso direto de 11m para o Parque de Estacionamento (-43.5..-32.5)!
    [
      { x0: -156.5, x1: -54.0, zC: 78.2, d: 7.6 },
      { x0: -54.0,  x1: -43.5, zC: 80.7, d: 2.6 },
      { x0: -32.5,  x1: -16.5, zC: 80.7, d: 2.6 },
      { x0: -8.5,   x1: -1.5,  zC: 78.2, d: 7.6 },
      { x0: 25.5,   x1: 51.5,  zC: 78.2, d: 7.6 },
      { x0: 60.5,   x1: 156.5, zC: 78.2, d: 7.6 }
    ].forEach(seg => {
      const w = seg.x1 - seg.x0, cx = (seg.x0 + seg.x1) * 0.5;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(w, 0.17, seg.d), makePBR(TEX_BASE + "calcada_lisbon.png", TEX_BASE + "calcada_lisbon_normal.png", Math.max(2, Math.round(w / 4)), Math.max(1, Math.round(seg.d / 3.8)), { roughness: 0.88 }));
      sw.position.set(cx, SY.SIDEWALK_TOP - 0.085, seg.zC); sw.receiveShadow = true; scene.add(sw);
      const kb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.19, 0.24), kerbMat);
      kb.position.set(cx, SY.KERB_TOP - 0.095, 81.9); scene.add(kb);
    });

    // Passeio dedicado em frente ao Prédio do 1.º Direito (x = -22..-16.2, z = 18..52)
    const swHome = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 34.0), makePBR(TEX_BASE + "calcada_lisbon.png", TEX_BASE + "calcada_lisbon_normal.png", 2, 10, { roughness: 0.88 }));
    swHome.position.set(-19.1, SY.SIDEWALK_TOP - 0.08, 35.0); swHome.receiveShadow = true; scene.add(swHome);

    // Árvores 3D volumétricas lisboetas ao longo da Av. 24 de Julho, Cais do Sodré e Praça Duque da Terceira (ZERO planos com raízes a flutuar!)
    const trunkMat = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 1, 3, { color: 0x5c4635, roughness: 0.95 });
    const canopyMatA = new THREE.MeshStandardMaterial({ color: 0x244a2a, roughness: 0.90 });
    const canopyMatB = new THREE.MeshStandardMaterial({ color: 0x2e5b31, roughness: 0.88 });
    const canopyMatC = new THREE.MeshStandardMaterial({ color: 0x1d3d23, roughness: 0.92 });
    const placeTree = (tx, tz) => {
      const tg = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 3.2, 8), trunkMat);
      tr.position.y = 1.6; tg.add(tr);
      const crownOffsets = [
        [0.0, 4.15, 0.0, 1.55, canopyMatA],
        [-0.85, 3.65, 0.55, 1.15, canopyMatB],
        [0.82, 3.70, -0.48, 1.18, canopyMatB],
        [0.25, 3.55, 0.88, 1.05, canopyMatC],
        [-0.35, 4.65, -0.35, 1.10, canopyMatC]
      ];
      crownOffsets.forEach(([cx, cy, cz, rad, mat]) => {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), mat);
        puff.position.set(cx, cy, cz);
        puff.scale.set(1.05, 0.82, 1.05);
        tg.add(puff);
      });
      tg.position.set(tx, 0.16, tz);
      scene.add(tg);
      addCollider(tx - 0.35, tx + 0.35, tz - 0.35, tz + 0.35, 0, 4.2);
    };
    [-125, -92, -76, -55, 34, 78, 114].forEach(ax => placeTree(ax, 78.2));
    [-118, -78, -48, -2, 42, 74, 114].forEach(ax => placeTree(ax, 113.5));
    [6.5, 17.5].forEach(px => [64.5, 75.5].forEach(pz => placeTree(px, pz)));
  }

  // ---------- CARREGAMENTO REAL OSM DA PINK STREET / CAIS DO SODRÉ (98 EDIFÍCIOS + RUA ROSA + BARES) ----------
  async function loadPinkStreetOSM() {
    try {
      const res = await fetch("../assets/maps/pink_street_osm.json?v=1");
      if (!res.ok) return;
      const data = await res.json();

      const facadeMats = [0, 1, 2, 3].map(st =>
        makePBR(TEX_BASE + `facade_${st}.png`, TEX_BASE + `facade_${st}_normal.png`, 0.14, 0.14, {
          emissiveMap: TEX_BASE + `facade_${st}_emission.png`, emissiveColor: 0xffc876, emissiveIntensity: 0.78
        })
      );
      const roofMat = makePBR(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 0.22, 0.22, { roughness: 0.9 });

      const SL = window.SurfaceLayers;
      const SECTOR_SIZE = 80;
      const sectorBuckets = new Map();
      const getBucket = (bx, bz) => {
        const sx = Math.floor(bx / SECTOR_SIZE), sz = Math.floor(bz / SECTOR_SIZE);
        const key = `${sx},${sz}`;
        let bk = sectorBuckets.get(key);
        if (!bk) {
          bk = { cx: (sx + 0.5) * SECTOR_SIZE, cz: (sz + 0.5) * SECTOR_SIZE, walls: [[], [], [], []], roofs: [] };
          sectorBuckets.set(key, bk);
        }
        return bk;
      };

      const splitExtrudeInto = (geom, wallList, roofList) => {
        const pos = geom.getAttribute("position");
        const norm = geom.getAttribute("normal");
        const uv = geom.getAttribute("uv");
        for (const grp of geom.groups) {
          const cnt = grp.count;
          if (cnt <= 0) continue;
          const start = grp.start;
          const sub = new THREE.BufferGeometry();
          sub.setAttribute("position", new THREE.BufferAttribute(pos.array.slice(start * 3, (start + cnt) * 3), 3));
          sub.setAttribute("normal", new THREE.BufferAttribute(norm.array.slice(start * 3, (start + cnt) * 3), 3));
          sub.setAttribute("uv", new THREE.BufferAttribute(uv.array.slice(start * 2, (start + cnt) * 2), 2));
          if (grp.materialIndex === 0) roofList.push(sub);
          else wallList.push(sub);
        }
        geom.dispose();
      };

      const acceptedBuildings = [];
      for (const b of data.buildings || []) {
        const ring = b.r || b.ring;
        if (!ring || ring.length < 3) continue;
        let minX = 999, maxX = -999, minZ = 999, maxZ = -999;
        for (const pt of ring) {
          if (pt[0] < minX) minX = pt[0]; if (pt[0] > maxX) maxX = pt[0];
          if (pt[1] < minZ) minZ = pt[1]; if (pt[1] > maxZ) maxZ = pt[1];
        }
        const x0 = b.x + minX, x1 = b.x + maxX, z0 = b.z + minZ, z1 = b.z + maxZ;
        if (SL && !SL.isFootprintClear(x0, x1, z0, z1, 0.25)) continue;

        const shape = new THREE.Shape();
        ring.forEach((pt, idx) => idx === 0 ? shape.moveTo(pt[0], -pt[1]) : shape.lineTo(pt[0], -pt[1]));
        shape.closePath();

        const height = Math.max(8.5, Math.min(34, b.h || 13)) + 0.16;
        const geom = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
        geom.rotateX(-Math.PI / 2);
        geom.translate(b.x, -0.14, b.z);

        const bk = getBucket(b.x, b.z);
        const st = (b.s !== undefined ? b.s : (b.style || 0)) % 4;
        splitExtrudeInto(geom, bk.walls[st], bk.roofs);

        addCollider(x0, x1, z0, z1, -1, height);
        acceptedBuildings.push({ x: b.x, z: b.z, groundY: 0, height: height - 0.16, district: "pink_street", ring });
      }

      sectorBuckets.forEach(bk => {
        const grp = new THREE.Group();
        const sectorMeshes = [];
        for (let st = 0; st < 4; st++) {
          if (bk.walls[st].length === 0) continue;
          const merged = mergeNonIndexedGeos(bk.walls[st]);
          if (!merged) continue;
          const m = new THREE.Mesh(merged, facadeMats[st]);
          m.receiveShadow = true;
          grp.add(m);
          sectorMeshes.push(m);
        }
        if (bk.roofs.length > 0) {
          const mergedR = mergeNonIndexedGeos(bk.roofs);
          if (mergedR) {
            const mr = new THREE.Mesh(mergedR, roofMat);
            mr.receiveShadow = true;
            grp.add(mr);
          }
        }
        if (grp.children.length > 0) {
          scene.add(grp);
          osmSectorGroups.push({ group: grp, cx: bk.cx, cz: bk.cz, meshes: sectorMeshes });
        }
      });

      // Superfícies OSM reais de pavimento: RUA ROSA (Pink Street!) + Asfalto envolvente com winding CCW +Y garantido!
      const buildFlatTriSurface = (flatCoords, yOff, mat, uvScale = 0.22) => {
        if (!flatCoords || flatCoords.length < 6) return;
        const triCount = Math.floor(flatCoords.length / 6);
        const positions = new Float32Array(triCount * 9);
        const normals = new Float32Array(triCount * 9);
        const uvs = new Float32Array(triCount * 6);
        for (let t = 0; t < triCount; t++) {
          const b = t * 6;
          let x0 = flatCoords[b],     z0 = flatCoords[b + 1];
          let x1 = flatCoords[b + 2], z1 = flatCoords[b + 3];
          let x2 = flatCoords[b + 4], z2 = flatCoords[b + 5];
          const ny = (z1 - z0) * (x2 - x0) - (x1 - x0) * (z2 - z0);
          if (ny < 0) {
            const tx = x1, tz = z1; x1 = x2; z1 = z2; x2 = tx; z2 = tz;
          }
          const verts = [[x0, z0], [x1, z1], [x2, z2]];
          for (let k = 0; k < 3; k++) {
            const wx = verts[k][0], wz = verts[k][1];
            const vi = t * 3 + k;
            positions[vi * 3] = wx; positions[vi * 3 + 1] = yOff; positions[vi * 3 + 2] = wz;
            normals[vi * 3] = 0; normals[vi * 3 + 1] = 1; normals[vi * 3 + 2] = 0;
            uvs[vi * 2] = wx * uvScale; uvs[vi * 2 + 1] = wz * uvScale;
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
        g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
        const mesh = new THREE.Mesh(g, mat);
        mesh.receiveShadow = true;
        scene.add(mesh);
      };

      const pinkPavingMat = makePBR(TEX_BASE + "pink_paving.png", TEX_BASE + "pink_paving_normal.png", 1, 1, {
        color: 0xe684ad, roughness: 0.76, metalness: 0.06
      });
      pinkPavingMat.emissive = new THREE.Color(0x3a0f24);
      pinkPavingMat.emissiveIntensity = 0.15;
      pinkPavingMat.polygonOffset = true; pinkPavingMat.polygonOffsetFactor = -2;
      buildFlatTriSurface(data.pinkTris, 0.072, pinkPavingMat, 0.28);
      // Continuidade suave do pavimento rosa no cruzamento da Rua do Alecrim até à esplanada do Music Box (sem brilho excessivo nem costura!)
      const pinkCrossMat = makePBR(TEX_BASE + "pink_paving.png", TEX_BASE + "pink_paving_normal.png", 3.6, 1.8, {
        color: 0xe684ad, roughness: 0.76, metalness: 0.06
      });
      pinkCrossMat.emissive = new THREE.Color(0x3a0f24);
      pinkCrossMat.emissiveIntensity = 0.15;
      pinkCrossMat.polygonOffset = true; pinkCrossMat.polygonOffsetFactor = -1;
      const pinkCross = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 6.2), pinkCrossMat);
      pinkCross.rotation.x = -Math.PI / 2;
      pinkCross.position.set(13.2, 0.070, 6.8); pinkCross.receiveShadow = true; scene.add(pinkCross);

      const osmAsphMat = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 1, 1, {
        roughness: 0.70, metalness: 0.12, color: 0xbec3cb
      });
      osmAsphMat.polygonOffset = true; osmAsphMat.polygonOffsetFactor = -1;
      buildFlatTriSurface(data.asphaltTris, 0.052, osmAsphMat, 0.18);

      // Pormenor arquitetónico 3D + Guarda-chuvas 8 gomos + Esplanadas + Aquecedores + Letreiros de todos os bares reais!
      if (window.PinkStreetDetails) {
        window.PinkStreetDetails.buildFromOSM(getDetailsCtx(), acceptedBuildings, data.venues || []);
      }

      // Candeeiros de vapor de sódio com luz volumétrica difusa na Pink Street, Alecrim e Av. 24 de Julho!
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e222a, metalness: 0.72, roughness: 0.35 });
      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd599 });
      const beamTex = getDiffuseBeamTex();
      const haloTex = getDiffuseHaloTex();
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xffb35c, map: beamTex, transparent: true, opacity: 0.22,
        depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
      const lampHaloMat = new THREE.SpriteMaterial({
        map: haloTex, color: 0xffbe6b, transparent: true, opacity: 0.38,
        depthWrite: false, blending: THREE.AdditiveBlending
      });
      const lampPoolMat = new THREE.MeshBasicMaterial({
        map: haloTex, color: 0xffae52, transparent: true, opacity: 0.14,
        depthWrite: false, blending: THREE.AdditiveBlending
      });

      let idx = 0;
      const addStreetLamp = (lx, lz, armDirX = 0, withPointLight = false) => {
        // Evitar pôr candeeiro dentro de edifícios heróis
        if (lx >= -38.5 && lx <= -21.5 && lz >= 17.5 && lz <= 52.5) return;
        if (lx >= 21.5 && lx <= 38.5 && lz >= -2.5 && lz <= 16.5) return;
        if (lx >= -56.5 && lx <= -35.5 && lz >= -56.5 && lz <= -29.5) return;
        if (lx >= 45.5 && lx <= 66.5 && lz >= 53.5 && lz <= 74.5) return;
        if (lx >= -18.5 && lx <= -1.5 && lz >= -26.5 && lz <= -11.5) return;
        if (lx >= -72.5 && lx <= -55.5 && lz >= 57.5 && lz <= 72.5) return;
        if (lx >= -54.5 && lx <= -21.5 && lz >= 53.5 && lz <= 81.5) return;
        let g = null;
        if (propsFX) {
          const built = propsFX.createModularLampPost({
            x: lx, y: 0.0, z: lz,
            height: 7.0,
            armDirX,
            poleMat,
            bulbMat,
            haloMat: lampHaloMat,
            beamMat,
            poolMat: lampPoolMat,
            withPointLight,
            glareColor: 0xffc070,
            haloScale: 3.6,
            streakWidth: 6.8,
            streakHeight: 1.55
          });
          g = built.root;
        } else {
          g = new THREE.Group();
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 7.0, 8), poleMat);
          pole.position.y = 3.5; g.add(pole);
          const bx = armDirX * 1.4;
          if (armDirX !== 0) {
            const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.1), poleMat);
            arm.position.set(armDirX * 0.75, 6.85, 0); g.add(arm);
          }
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 8), bulbMat);
          bulb.position.set(bx, 6.72, 0); g.add(bulb);
          g.position.set(lx, 0.0, lz);
          scene.add(g);
        }
        if (idx < 14) registerEditable(g, `Candeeiro Sódio ${idx + 1}`, "luz", "#ffa445");
        else osmBuildingMeshes.push(g);
        idx++;
      };

      // Candeeiros na Av. 24 de Julho (passeios Norte z=79 e Sul z=109 — nunca no meio das faixas!)
      for (let x = -135; x <= 135; x += 30) {
        if (Math.abs(x - 12) > 14 && Math.abs(x - 56) > 8 && Math.abs(x + 12.5) > 6) {
          addStreetLamp(x, 79.2, 0, Math.abs(x) % 60 === 15);
        }
        addStreetLamp(x, 108.5, 0, Math.abs(x) % 60 === 45);
      }
      // Candeeiros na Rua do Alecrim e frente ao Prédio 1.º Direito
      [-82, -56, -24, 24, 48].forEach((z, i) => addStreetLamp(5.2, z, 1, i % 2 === 0));
      [20, 44, 62].forEach((z, i) => addStreetLamp(-17.4, z, 1, i === 0));
      // Candeeiros reais OSM da Pink Street
      (data.lamps || []).forEach((lp, li) => addStreetLamp(lp[0], lp[1], 0, li % 5 === 0));
    } catch (err) {
      console.warn("OSM Pink Street aviso:", err);
    }
  }

  // ---------- HERÓI 1: PRÉDIO DA PINK STREET + 1.º DIREITO T7 (OZ = +28!) ----------
  function buildPredioPinkStreet() {
    const OZ = HOME_OZ;
    // Materiais exteriores com escala real uniforme de janelas pombalinas (~5.5m × 4.0m por repetição — ZERO Z-fighting ou janelas esmagadas!)
    const makeExt = (rx, ry) => makePBR(TEX_BASE + "facade_0.png", TEX_BASE + "facade_0_normal.png", rx, ry, {
      emissiveMap: TEX_BASE + "facade_0_emission.png", emissiveIntensity: 0.45
    });
    const extUpperMat = makeExt(5.2, 3.2);
    const extLowerSideMat = makeExt(3.2, 1.0);
    const extNorthWingMat = makeExt(2.6, 2.0);
    const extStairMat = makeExt(1.4, 1.0);
    const extPlainPlaster = makePBR(TEX_BASE + "plaster_plain.png", TEX_BASE + "plaster_plain_normal.png", 4, 2, { color: 0xc2b6a1, roughness: 0.88 });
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

    // Auxiliar: porta interior lisboeta com aro, almofada e puxador em latão (ZERO retângulos castanhos lisos!)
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
      dg.position.set(x, yBottom, z);
      dg.rotation.y = rotY;
      scene.add(dg);
    };

    // Pisos 2-4 + telhado terracota + frisos horizontais em cantaria (volume superior limpo y = 8.26..21.66)
    makeBox(16.16, 13.4, 34.16, extUpperMat, -30.0, 14.96, 7.0 + OZ, false, "Prédio Pink Street (Pisos 2-4)");
    makeBox(16.6, 0.8, 34.6, makePBR(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 5, 8), -30.0, 22.08, 7.0 + OZ, false);
    // Frisos horizontais de cantaria lisboeta entre pisos (sela transições sem Z-fighting!)
    makeBox(16.36, 0.22, 34.36, stoneTrimMat, -30.0, 8.26, 7.0 + OZ, false);
    makeBox(16.36, 0.22, 34.36, stoneTrimMat, -30.0, 4.06, 7.0 + OZ, false);

    // ALA NORTE FECHADA (y = 0.02..8.15, z ∈ [-10.08..-4.20 + OZ])
    makeBox(16.16, 8.14, 5.88, extNorthWingMat, -30.0, 4.09, -7.14 + OZ, true, "Ala Norte Prédio", true);
    // ALA OESTE ATRÁS DA CAIXA DE ESCADAS (termina em z = +3.68 + OZ — NUNCA invade o Quarto 1 que começa em z = 3.8 + OZ!)
    makeBox(4.24, 8.14, 7.86, extNorthWingMat, -35.96, 4.09, -0.25 + OZ, true, "Ala Oeste Escadas", true);
    // R/C SUL SOB O 1.º DIREITO (termina em y = 3.95, 25 cm abaixo do taco 4.20 do 1.º Direito)
    makeBox(16.16, 3.94, 20.08, extLowerSideMat, -30.0, 1.98, 14.04 + OZ, true, null, true);

    // Átrio R/C em Mármore Real + Caixa de Escadas 100% fechada até ao teto (y = 8.24)!
    makeBox(11.8, 0.16, 8.2, marbleMat, -28.0, 0.10, OZ, false);
    makeBox(12.2, 0.24, 8.4, wallMat, -28.0, 8.12, OZ, false, null, true); // Teto fechado da caixa de escadas!
    makeBox(0.28, 7.98, 8.2, wallMat, -33.72, 4.01, OZ, true, null, true); // Parede interior Oeste (R/C + 1.º)
    makeBox(11.8, 7.98, 0.28, wallMat, -28.0, 4.01, -4.08 + OZ, true, null, true); // Parede interior Norte (R/C + 1.º!)
    makeBox(11.8, 4.14, 0.28, wallMat, -28.0, 2.09, 4.08 + OZ, true, null, true);  // Parede R/C Sul
    addFramedDoor(-25.5, 0.18, -3.90 + OZ, 0);
    addFramedDoor(-25.5, 0.18, 3.90 + OZ, Math.PI);

    // Fachada Este da Caixa de Escadas (exterior em cantaria/reboco liso uniforme + face interior 100% em estuque wallMat — ZERO janelas exteriores vistas por dentro!)
    makeBox(0.18, 3.96, 2.66, extPlainPlaster, -22.00, 2.00, -2.90 + OZ, true, null, true);
    makeBox(0.18, 3.96, 2.66, extPlainPlaster, -22.00, 2.00,  2.90 + OZ, true, null, true);
    makeBox(0.18, 1.06, 3.24, extPlainPlaster, -22.00, 3.45, OZ, false, null, true);
    // Revestimento interior branco (estuque) no lado de dentro do átrio R/C (x = -22.20)
    makeBox(0.18, 3.96, 2.66, wallMat, -22.20, 2.00, -2.90 + OZ, false, null, true);
    makeBox(0.18, 3.96, 2.66, wallMat, -22.20, 2.00,  2.90 + OZ, false, null, true);
    makeBox(0.18, 1.06, 3.24, wallMat, -22.20, 3.45, OZ, false, null, true);
    // Portal de entrada do Prédio em madeira escura e cantaria (x = -22.08, vão livre z = -1.52..+1.52 + OZ)
    makeBox(0.38, 2.95, 0.14, darkTrim, -22.08, 1.56, -1.56 + OZ, false);
    makeBox(0.38, 2.95, 0.14, darkTrim, -22.08, 1.56,  1.56 + OZ, false);
    makeBox(0.40, 0.16, 3.28, darkTrim, -22.08, 2.96, OZ, false);
    // Fachada exterior do 1.º Andar da caixa de escadas (alinhada em x = -21.98 sem sobrepor!)
    makeBox(0.18, 4.02, 8.20, extStairMat, -21.98, 6.14, -0.10 + OZ, true, null, true);
    const lobbyLight = new THREE.PointLight(0xffcb80, 1.35, 11, 2);
    lobbyLight.position.set(-24.2, 3.5, OZ); scene.add(lobbyLight);

    // Elevador Central (-28, y, OZ) no olho da Escada em Caracol
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x261d17, metalness: 0.65, roughness: 0.38 });
    [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]].forEach(([dx, dz]) => {
      makeBox(0.14, 8.1, 0.14, ironMat, -28.0 + dx, 4.05, dz + OZ, false);
    });
    elevatorCabin = new THREE.Group();
    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 2.1), parquet); cabFloor.position.y = 0.07; elevatorCabin.add(cabFloor);
    const cabCeil = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 2.1), darkTrim); cabCeil.position.y = 2.65; elevatorCabin.add(cabCeil);
    const cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.55, 2.1), woodReal); cabBack.position.set(-1.0, 1.35, 0); elevatorCabin.add(cabBack);
    const cabL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.55, 0.1), woodReal); cabL.position.set(0, 1.35, -1.0); elevatorCabin.add(cabL);
    const cabR = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.55, 0.1), woodReal); cabR.position.set(0, 1.35, 1.0); elevatorCabin.add(cabR);
    const cabLight = new THREE.PointLight(0xffd796, 1.1, 6, 2); cabLight.position.set(0, 2.35, 0); elevatorCabin.add(cabLight);
    elevatorCabin.position.set(-28.0, state.elevatorY, OZ);
    scene.add(elevatorCabin);

    // Escada em Caracol de madeira com espelhos/suportes estruturais + balaustrada metálica (ZERO degraus a flutuar nem a furar o patamar!)
    let prevRailPt = null;
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      const ang = Math.PI * 0.16 + t * Math.PI * 1.66;
      const ty = 0.22 + t * 3.80; // Topo em 4.02 + 0.08 = 4.10, limpo sob o patamar (4.20)!
      const cx = -28.0 + Math.cos(ang) * 2.62;
      const cz = OZ + Math.sin(ang) * 2.62;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 0.72), woodReal);
      tread.position.set(cx, ty, cz);
      tread.rotation.y = -ang;
      tread.receiveShadow = true;
      scene.add(tread);
      // Suporte estrutural inferior ligado ao degrau anterior + prumo exterior de corrimão
      const riser = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.22), darkTrim);
      riser.position.set(-28.0 + Math.cos(ang) * 2.10, ty - 0.14, OZ + Math.sin(ang) * 2.10);
      riser.rotation.y = -ang;
      scene.add(riser);
      const rx = -28.0 + Math.cos(ang) * 3.30;
      const rz = OZ + Math.sin(ang) * 3.30;
      if (i % 2 === 0 || i === 25) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.96, 6), ironMat);
        post.position.set(rx, ty + 0.50, rz);
        scene.add(post);
      }
      const railPt = new THREE.Vector3(rx, ty + 0.98, rz);
      if (prevRailPt) {
        const segLen = prevRailPt.distanceTo(railPt);
        const railSeg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, segLen + 0.04), darkTrim);
        railSeg.position.copy(prevRailPt).add(railPt).multiplyScalar(0.5);
        railSeg.lookAt(railPt);
        scene.add(railSeg);
      }
      prevRailPt = railPt;
    }

    // Patamar do 1.º Andar com guarda-corpos COMPLETOS e colisores sólidos (ZERO quedas ou atravessamentos de laje!)
    makeBox(3.75, 0.2, 8.1, parquet, -24.08, 4.10, -0.10 + OZ, false);
    makeBox(1.25, 0.18, 2.25, parquet, -26.45, 4.10, OZ, false); // Ponte limpa do patamar até à cabine do elevador!
    // Guarda-corpo Sul do patamar (z = +1.12 .. +3.82 + OZ)
    makeBox(0.10, 1.04, 2.72, darkTrim, -25.92, 4.72, 2.47 + OZ, true);
    // Guarda-corpo Norte do patamar (z = -3.98 .. -2.35 + OZ) — deixa abertura limpa de 1.2m para o topo da escada em caracol!
    makeBox(0.10, 1.04, 1.65, darkTrim, -25.92, 4.72, -3.16 + OZ, true);
    // Guarda-corpos laterais da ponte do elevador (z = ±1.12 + OZ)
    makeBox(1.18, 1.02, 0.10, darkTrim, -26.46, 4.71,  1.12 + OZ, true);
    makeBox(1.18, 1.02, 0.10, darkTrim, -26.46, 4.71, -1.12 + OZ, true);
    addFramedDoor(-23.8, 4.20, -3.92 + OZ, 0);
    makeBox(0.22, 3.82, 7.9, wallMat, -22.22, 6.11, -0.10 + OZ, false, null, true);
    const landLight = new THREE.PointLight(0xffcf8b, 1.1, 9, 2);
    landLight.position.set(-23.8, 7.4, OZ); scene.add(landLight);

    // 1.º DIREITO — APARTAMENTO T7 (y = 4.2 até 8.0) + FACHADAS EXTERIORES PROPORCIONAIS E PLANAS (ZERO Z-fighting!)
    const Y0 = 4.2, H = 3.8;
    makeBox(15.6, 0.22, 20.1, parquet, -30.0, Y0 - 0.11, 13.85 + OZ, false);
    makeBox(16.0, 0.24, 20.4, wallMat, -30.0, Y0 + H + 0.12, 13.85 + OZ, false, null, true);

    // Revestimento exterior do 1.º Andar com escala uniforme e ZERO planos sobrepostos (y = 4.14..8.18)
    makeBox(0.18, 4.04, 20.16, extLowerSideMat, -37.99, 6.16, 14.00 + OZ, false, null, true);
    makeBox(16.16, 4.04, 0.18, extLowerSideMat, -30.0, 6.16, 24.00 + OZ, false, null, true);
    // Fachada Este do 1.º Andar (reboco exterior harmonioso à volta da janela da sala — ZERO grelhas 4x4 esmagadas!)
    makeBox(0.18, 1.08, 20.16, extPlainPlaster, -21.98, 4.68, 14.00 + OZ, false, null, true);
    makeBox(0.18, 1.08, 20.16, extPlainPlaster, -21.98, 7.64, 14.00 + OZ, false, null, true);
    makeBox(0.18, 1.88, 1.98, extPlainPlaster, -21.98, 6.16, 4.62 + OZ, false, null, true);
    makeBox(0.18, 1.88, 14.58, extLowerSideMat, -21.98, 6.16, 16.79 + OZ, false, null, true);

    makeBox(0.30, 1.0, 20.2, wallMat, -22.14, Y0 + 0.5, 13.75 + OZ, true, null, true);
    makeBox(0.30, 1.0, 20.2, wallMat, -22.14, Y0 + 3.3, 13.75 + OZ, false, null, true);
    makeBox(0.30, 1.8, 1.95, wallMat, -22.14, Y0 + 1.9, 4.62 + OZ, true, null, true);
    makeBox(0.30, 1.8, 14.35, wallMat, -22.14, Y0 + 1.9, 16.68 + OZ, true, null, true);
    makeBox(0.16, 0.1, 3.9, darkTrim, -22.1, Y0 + 1.02, 7.55 + OZ, false);
    makeBox(0.16, 0.1, 3.9, darkTrim, -22.1, Y0 + 2.8, 7.55 + OZ, false);
    makeBox(0.16, 1.8, 0.08, darkTrim, -22.1, Y0 + 1.9, 7.55 + OZ, false);
    makeBox(0.04, 1.75, 3.85, new THREE.MeshStandardMaterial({ color: 0x8bb9d9, transparent: true, opacity: 0.22, roughness: 0.1 }), -22.1, Y0 + 1.9, 7.55 + OZ, false);

    makeBox(0.30, H, 20.2, wallMat, -37.86, Y0 + H / 2, 13.75 + OZ, true, null, true);
    makeBox(15.46, H, 0.30, wallMat, -30.0, Y0 + H / 2, 23.86 + OZ, true, null, true);
    // Parede Norte do 1.º Direito com PORTA DE SAÍDA LARGA E DESIMPEDIDA (x = -25.85 .. -23.45, z = 3.8 + OZ!)
    makeBox(11.9, H, 0.32, wallMat, -31.82, Y0 + H / 2, 3.8 + OZ, true, null, true);
    makeBox(1.3, H, 0.32, wallMat, -22.88, Y0 + H / 2, 3.8 + OZ, true, null, true);
    makeBox(2.45, 1.38, 0.32, wallMat, -24.65, Y0 + 3.11, 3.8 + OZ, false, null, true); // Verga superior da porta de saída
    makeBox(2.45, 0.10, 0.36, darkTrim, -24.65, Y0 + 2.40, 3.8 + OZ, false);

    // Divisória Corredor + Portas brancas com vidro martelado abertas + Bandeiras de parede acima das vergas + Rodapés
    makeBox(0.22, H, 2.0, wallMat, -28.0, Y0 + H / 2, 4.9 + OZ, true, null, true);
    makeBox(0.22, H, 5.4, wallMat, -28.0, Y0 + H / 2, 10.1 + OZ, true, null, true);
    makeBox(0.22, H, 4.0, wallMat, -28.0, Y0 + H / 2, 16.4 + OZ, true, null, true);
    makeBox(0.22, H, 3.8, wallMat, -28.0, Y0 + H / 2, 21.9 + OZ, true, null, true);
    [6.0, 12.9, 18.5].forEach(dz => {
      makeBox(0.92, 2.25, 0.06, glassDoorMat, -27.46, Y0 + 1.12, dz - 0.12 + OZ, true);
      makeBox(0.26, 0.12, 1.56, darkTrim, -28.0, Y0 + 2.30, dz + 0.68 + OZ, false);
      makeBox(0.22, 1.44, 1.56, wallMat, -28.0, Y0 + 3.08, dz + 0.68 + OZ, false, null, true);
    });
    makeBox(5.9, H, 0.22, wallMat, -25.05, Y0 + H / 2, 12.5 + OZ, true, null, true);
    makeBox(5.9, H, 0.22, wallMat, -25.05, Y0 + H / 2, 18.0 + OZ, true, null, true);
    makeBox(0.06, 0.16, 8.6, darkTrim, -27.85, Y0 + 0.08, 8.15 + OZ, false);
    makeBox(5.7, 0.16, 0.06, darkTrim, -25.1, Y0 + 0.08, 12.35 + OZ, false);

    [7.8, 16.5].forEach(cz => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 6), brassKnobMat);
      rod.position.set(-29.2, Y0 + 3.64, cz + OZ); scene.add(rod);
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 10), brassKnobMat);
      canopy.position.set(-29.2, Y0 + 3.96, cz + OZ); scene.add(canopy);
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 1),
        new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffc66e, emissiveIntensity: 0.9, roughness: 0.2 })
      );
      crystal.position.set(-29.2, Y0 + 3.3, cz + OZ); scene.add(crystal);
      const pl = new THREE.PointLight(0xffcf88, 1.05, 8.5, 2);
      pl.position.set(-29.2, Y0 + 3.1, cz + OZ); scene.add(pl);
    });

    // Sala de Estar (Nova disposição: SAÍDA 100% LIVRE E DESIMPEDIDA! Sofá encostado à parede Oeste a olhar para a janela e piano!)
    const rugMat = new THREE.MeshStandardMaterial({
      map: createPersianRugTexture(),
      normalMap: loadImgTex(PBR_BASE + "Fabric032_Normal.jpg", 3, 4, false),
      roughness: 0.94
    });
    makeBox(3.4, 0.03, 4.4, rugMat, -25.2, Y0 + 0.02, 8.8 + OZ, false, "Tapete Persa Sala");

    // Sofá Verde encostado à parede Oeste (z = 8.7..11.0 + OZ), deixando a entrada/saída (z = 3.8..6.8 + OZ) totalmente livre!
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
    scene.add(sofaGroup);
    addCollider(-27.8, -26.7, 8.7 + OZ, 11.1 + OZ, Y0, Y0 + 1.2);
    registerEditable(sofaGroup, "Sofá Verde Sala", "mobilia", "#2d6644");

    // Mesa de Centro em frente ao Sofá (com passagem ampla de 1.8m até ao Piano e 4.5m até à porta de saída!)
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
    scene.add(tblGroup);
    addCollider(-25.95, -25.15, 9.2 + OZ, 10.6 + OZ, Y0, Y0 + 0.6);
    registerEditable(tblGroup, "Mesa Centro Vidro", "mobilia", "#3b2416");

    // Louceiro encostado ao canto Noroeste (fora da passagem da porta de saída e da porta do corredor!)
    makeBox(0.56, 2.25, 1.45, darkTrim, -27.55, Y0 + 1.12, 4.75 + OZ, true, "Louceiro Clássico");
    makeBox(0.06, 1.0, 1.20, new THREE.MeshStandardMaterial({ color: 0x6f8d9c, transparent: true, opacity: 0.35, roughness: 0.1 }), -27.25, Y0 + 1.62, 4.75 + OZ, false);

    // Candeeiro de pé carmim no canto Nordeste junto à janela (com colisor físico sólido!)
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.16, 1.68, 10), darkTrim);
    lampPole.position.set(-22.65, Y0 + 0.84, 4.45 + OZ); scene.add(lampPole);
    const redShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.35, 0.4, 14),
      new THREE.MeshStandardMaterial({ color: 0x991820, emissive: 0xd9382e, emissiveIntensity: 0.9 })
    );
    redShade.position.set(-22.65, Y0 + 1.72, 4.45 + OZ); scene.add(redShade);
    addCollider(-23.08, -22.22, 4.02 + OZ, 4.88 + OZ, Y0, Y0 + 2.0);
    const salaLight = new THREE.PointLight(0xffa662, 1.40, 10.5, 2);
    salaLight.position.set(-23.6, Y0 + 2.1, 6.2 + OZ); scene.add(salaLight);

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
    scene.add(pianoGroup);
    addCollider(-23.5, -22.2, 9.4 + OZ, 11.4 + OZ, Y0, Y0 + 2);
    registerEditable(pianoGroup, "Piano Vertical 1.º Direito", "piano", "#101116");
    createRedObjectArrow(-23.2, Y0 + 2.45, 10.4 + OZ);

    // Cozinha Detalhada (armários com portas, lava-loiça inox + torneira, fogão 4 bicos + exaustor, frigorífico vintage & ventoinha!)
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd0d6de, metalness: 0.88, roughness: 0.20 });
    const stoveMat = new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.35, metalness: 0.55 });
    const fridgeMat = new THREE.MeshStandardMaterial({ color: 0xdfe8e2, roughness: 0.32, metalness: 0.16 });
    makeBox(5.45, 0.054, 5.15, kitchenTile, -25.1, Y0 + 0.033, 15.25 + OZ, false);
    makeBox(0.75, 0.9, 3.7, darkTrim, -22.7, Y0 + 0.45, 14.75 + OZ, true, "Armários Cozinha");
    makeBox(0.80, 0.08, 3.76, new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.2, metalness: 0.25 }), -22.7, Y0 + 0.93, 14.75 + OZ, false);
    // Portas de armário com puxadores + armários superiores de parede
    [-1.35, -0.45, 0.45, 1.35].forEach(dz => {
      makeBox(0.04, 0.72, 0.78, woodReal, -23.09, Y0 + 0.45, 14.75 + dz + OZ, false);
      makeBox(0.04, 0.04, 0.12, brassMat, -23.12, Y0 + 0.68, 14.75 + dz + OZ, false);
      makeBox(0.42, 0.76, 0.82, darkTrim, -22.52, Y0 + 2.12, 14.75 + dz + OZ, false);
    });
    // Lava-loiça inox + torneira cromada (z = 13.85 + OZ)
    makeBox(0.50, 0.04, 0.68, chromeMat, -22.72, Y0 + 0.97, 13.85 + OZ, false);
    const kTapPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.32, 8), chromeMat);
    kTapPost.position.set(-22.48, Y0 + 1.12, 13.85 + OZ); scene.add(kTapPost);
    const kTapSpout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.03), chromeMat);
    kTapSpout.position.set(-22.58, Y0 + 1.26, 13.85 + OZ); scene.add(kTapSpout);
    // Fogão 4 bicos + exaustor metálico (z = 15.65 + OZ)
    makeBox(0.54, 0.04, 0.68, stoveMat, -22.72, Y0 + 0.97, 15.65 + OZ, false);
    [[-0.14, -0.16], [0.14, -0.16], [-0.14, 0.16], [0.14, 0.16]].forEach(([bx, bz]) => {
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.025, 10), chromeMat);
      burner.position.set(-22.72 + bx, Y0 + 1.00, 15.65 + bz + OZ); scene.add(burner);
    });
    makeBox(0.58, 0.18, 0.86, chromeMat, -22.62, Y0 + 1.98, 15.65 + OZ, false);
    // Frigorífico vintage no canto Sul da Cozinha (z = 17.2 + OZ)
    makeBox(0.76, 1.88, 0.82, fridgeMat, -22.72, Y0 + 0.94, 17.20 + OZ, true, "Frigorífico Cozinha");
    makeBox(0.05, 0.02, 0.80, stoveMat, -23.10, Y0 + 1.32, 17.20 + OZ, false);
    makeBox(0.05, 0.32, 0.04, chromeMat, -23.13, Y0 + 1.04, 16.92 + OZ, false);
    makeBox(0.05, 0.24, 0.04, chromeMat, -23.13, Y0 + 1.56, 16.92 + OZ, false);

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
    ceilingFanBlades.position.set(-25.1, Y0 + 3.45, 15.2 + OZ); scene.add(ceilingFanBlades);
    const kitchenLight = new THREE.PointLight(0xffe0b0, 1.3, 8.5, 2);
    kitchenLight.position.set(-25.1, Y0 + 3.15, 15.2 + OZ); scene.add(kitchenLight);

    // Casa de Banho Lisboeta Completa (azulejo azul no chão e meia-parede, banheira escavada c/ torneira & chuveiro, lavatório + espelho e sanita!)
    const porcMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.18, metalness: 0.06 });
    const tubInnerMat = new THREE.MeshStandardMaterial({ color: 0xdbe7f2, roughness: 0.22 });
    const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xcfe4f5, roughness: 0.06, metalness: 0.88, emissive: 0x3b5870, emissiveIntensity: 0.25 });
    makeBox(5.45, 0.054, 5.45, azulejo, -25.1, Y0 + 0.033, 20.9 + OZ, false);
    // Lambril de azulejo azul nas paredes da Casa de Banho (y = Y0..Y0+1.55)
    makeBox(0.05, 1.55, 5.45, azulejo, -22.34, Y0 + 0.78, 20.9 + OZ, false);
    makeBox(5.45, 1.55, 0.05, azulejo, -25.10, Y0 + 0.78, 23.66 + OZ, false);
    makeBox(5.45, 1.55, 0.05, azulejo, -25.10, Y0 + 0.78, 18.14 + OZ, false);
    // Banheira oca real (4 paredes finas + fundo interior rebaixado + torneira cromada + coluna de chuveiro!)
    const tubX = -23.4, tubZ = 22.9 + OZ;
    makeBox(1.82, 0.14, 0.86, tubInnerMat, tubX, Y0 + 0.08, tubZ, false);
    makeBox(1.82, 0.56, 0.09, porcMat, tubX, Y0 + 0.28, tubZ - 0.39, false);
    makeBox(1.82, 0.56, 0.09, porcMat, tubX, Y0 + 0.28, tubZ + 0.39, false);
    makeBox(0.09, 0.56, 0.86, porcMat, tubX - 0.87, Y0 + 0.28, tubZ, false);
    makeBox(0.09, 0.56, 0.86, porcMat, tubX + 0.87, Y0 + 0.28, tubZ, false);
    addCollider(tubX - 0.94, tubX + 0.94, tubZ - 0.46, tubZ + 0.46, Y0, Y0 + 0.9);
    const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 10), chromeMat);
    drain.position.set(tubX + 0.62, Y0 + 0.16, tubZ); scene.add(drain);
    const shPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.45, 8), chromeMat);
    shPipe.position.set(tubX + 0.82, Y0 + 1.25, tubZ); scene.add(shPipe);
    const shHead = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.10, 10), chromeMat);
    shHead.position.set(tubX + 0.68, Y0 + 1.94, tubZ); shHead.rotation.z = 0.45; scene.add(shHead);
    // Lavatório com móvel de madeira + espelho iluminado (parede Norte do WC, z = 18.55 + OZ)
    makeBox(0.92, 0.78, 0.54, darkTrim, -24.2, Y0 + 0.39, 18.46 + OZ, true);
    makeBox(0.74, 0.12, 0.46, porcMat, -24.2, Y0 + 0.84, 18.46 + OZ, false);
    const wcTap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.18, 8), chromeMat);
    wcTap.position.set(-24.2, Y0 + 0.98, 18.30 + OZ); scene.add(wcTap);
    makeBox(0.88, 1.05, 0.06, darkTrim, -24.2, Y0 + 1.66, 18.18 + OZ, false);
    makeBox(0.76, 0.92, 0.04, mirrorMat, -24.2, Y0 + 1.66, 18.21 + OZ, false);
    // Sanita em porcelana (parede Este do WC, x = -22.75, z = 20.6 + OZ)
    const wcBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.40, 10), porcMat);
    wcBase.position.set(-22.78, Y0 + 0.20, 20.6 + OZ); scene.add(wcBase);
    makeBox(0.42, 0.07, 0.38, porcMat, -22.78, Y0 + 0.42, 20.6 + OZ, false);
    makeBox(0.18, 0.46, 0.38, porcMat, -22.52, Y0 + 0.62, 20.6 + OZ, true);
    const wcLight = new THREE.PointLight(0xd4e8ff, 1.05, 7.5, 2);
    wcLight.position.set(-25.1, Y0 + 3.1, 20.8 + OZ); scene.add(wcLight);

    // 7 Quartos do T7 (Regra estrita de escuridão!)
    const sheetMat = makePBR(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 2, 2, { color: 0xc4bdb2, roughness: 0.9 });
    for (let q = 0; q < 7; q++) {
      const zMid = 5.2 + q * 2.8 + OZ;
      if (q > 0) makeBox(7.2, H, 0.18, wallMat, -34.2, Y0 + H / 2, zMid - 1.4, true, null, true);
      makeBox(0.2, H, 1.5, wallMat, -30.5, Y0 + H / 2, zMid - 0.55, true, null, true);
      makeBox(2.0, 0.5, 1.25, darkTrim, -35.8, Y0 + 0.25, zMid, true, `Cama Quarto ${q + 1}`);
      makeBox(1.9, 0.18, 1.15, sheetMat, -35.8, Y0 + 0.56, zMid, false);
      if (q === 0) {
        bedroomLampLight = new THREE.PointLight(0xffb778, 0.0, 7.5, 2);
        bedroomLampLight.position.set(-34.2, Y0 + 1.6, zMid); scene.add(bedroomLampLight);
      }
    }
  }

  // ---------- HERÓIS 2, 3, 4: MUSIC BOX (30,7) · ELECUENTE (-46,-43) · GARAGEM (56,64) ----------
  function buildVenues() {
    // 1. BAR «MUSIC BOX» + ESPLANADA (Missão 1 — x: 22..38, z: -2..+16, porta Oeste para a Pink Street / Alecrim!)
    const ext1 = makePBR(PBR_BASE + "Bricks029_Color.jpg", PBR_BASE + "Bricks029_Normal.jpg", 3, 2, { color: 0x9c7b68 });
    const woodW = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 2, { color: 0x4d2e1e });
    const floorW = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 4, { color: 0x6b4c35 });
    makeBox(15.4, 0.18, 17.4, floorW, 30, 0.11, 7, false);
    makeBox(16.0, 0.30, 18.0, ext1, 30, 4.40, 7, false, null, true);
    makeBox(16.0, 12.0, 18.0, makePBR(TEX_BASE + "facade_1.png", TEX_BASE + "facade_1_normal.png", 3, 2, { emissiveMap: TEX_BASE + "facade_1_emission.png", emissiveIntensity: 0.6 }), 30, 10.56, 7, false, "Prédio Music Box");
    makeBox(0.35, 4.22, 18.0, woodW, 37.9, 2.13, 7, true, null, true);
    makeBox(15.4, 4.22, 0.35, woodW, 30, 2.13, -1.9, true, null, true);
    makeBox(15.4, 4.22, 0.35, woodW, 30, 2.13, 15.9, true, null, true);
    // Revestimento exterior em alvenaria nas laterais do Music Box (evita paredes exteriores lisas de madeira!)
    makeBox(0.12, 4.24, 18.1, ext1, 38.12, 2.13, 7, false, null, true);
    makeBox(16.1, 4.24, 0.12, ext1, 30, 2.13, -2.12, false, null, true);
    makeBox(16.1, 4.24, 0.12, ext1, 30, 2.13, 16.12, false, null, true);
    makeBox(0.35, 4.22, 7.0, ext1, 22.1, 2.13, 1.5, true, null, true);
    makeBox(0.35, 4.22, 7.0, ext1, 22.1, 2.13, 12.5, true, null, true);
    makeBox(0.35, 1.24, 4.0, ext1, 22.1, 3.62, 7.0, false, null, true);
    makeBox(1.1, 1.15, 8.5, woodW, 32.8, 0.58, 7.0, true, "Balcão Music Box");

    const mbL = new THREE.PointLight(0xffa652, 2.0, 15, 1.8); mbL.position.set(30.0, 3.6, 7.0); scene.add(mbL);
    const mbExt = new THREE.PointLight(0xff7733, 2.0, 18, 1.8); mbExt.position.set(20.5, 3.7, 7.0); scene.add(mbExt);

    // Esplanada Music Box (4 mesas com guarda-sóis bordô em x = 18.6, z = 1.5, 4.5, 9.8, 13.0)
    const tMat = new THREE.MeshStandardMaterial({ color: 0x22252c, metalness: 0.65, roughness: 0.35 });
    const uMat = makePBR(PBR_BASE + "Fabric032_Color.jpg", PBR_BASE + "Fabric032_Normal.jpg", 2, 2, { color: 0x8f1d22 });
    [1.5, 4.5, 9.8, 13.0].forEach((tz, i) => {
      const g = new THREE.Group();
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.06, 14), tMat); top.position.y = 0.78; g.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.78, 8), tMat); leg.position.y = 0.39; g.add(leg);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.32, 0.45, 12), uMat); umb.position.y = 2.45; g.add(umb);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), tMat); pole.position.y = 1.2; g.add(pole);
      g.position.set(18.6, 0.10, tz); scene.add(g);
      addCollider(17.9, 19.3, tz - 0.7, tz + 0.7, 0, 2.5);
      registerEditable(g, `Mesa Esplanada Music Box ${i + 1}`, "esplanada", "#8f1d22");
    });

    // 2. DISCOTECA «ELECUENTE» (Missão 2 — x: -56..-36, z: -56..-30, porta Este em x=-36, z=-43!)
    const darkClub = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 3, 2, { color: 0x1e1928, roughness: 0.85 });
    const ext2 = makePBR(TEX_BASE + "facade_2.png", TEX_BASE + "facade_2_normal.png", 3, 3, { color: 0x453b52, emissiveMap: TEX_BASE + "facade_2_emission.png", emissiveIntensity: 0.45 });
    makeBox(19.2, 0.18, 25.2, new THREE.MeshStandardMaterial({ color: 0x16141f, roughness: 0.4 }), -46, 0.11, -43, false);
    makeBox(20.0, 0.35, 26.0, darkClub, -46, 5.205, -43, false, null, true);
    makeBox(20.0, 12.0, 26.0, ext2, -46, 11.40, -43, false, "Prédio Elecuente");
    makeBox(0.4, 5.0, 26.0, darkClub, -55.8, 2.52, -43, true, null, true);
    makeBox(19.2, 5.0, 0.4, darkClub, -46, 2.52, -55.8, true, null, true);
    makeBox(19.2, 5.0, 0.4, darkClub, -46, 2.52, -30.2, true, null, true);
    makeBox(0.4, 5.0, 11.0, ext2, -36.2, 2.52, -50.5, true, null, true);
    makeBox(0.4, 5.0, 11.0, ext2, -36.2, 2.52, -35.5, true, null, true);
    makeBox(0.4, 1.4, 4.0, ext2, -36.2, 4.32, -43.0, false, null, true);
    const entL = new THREE.PointLight(0xc850ff, 2.4, 24, 1.8); entL.position.set(-34.2, 3.8, -43.0); scene.add(entL);

    const tL = new THREE.MeshStandardMaterial({ color: 0x261f35, roughness: 0.35, metalness: 0.25 });
    const tD = new THREE.MeshStandardMaterial({ color: 0x0d0b14, roughness: 0.35, metalness: 0.25 });
    for (let ix = 0; ix < 6; ix++) {
      for (let iz = 0; iz < 8; iz++) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), (ix + iz) % 2 === 0 ? tL : tD);
        m.rotation.x = -Math.PI / 2; m.position.set(-38.5 - ix * 2.0, 0.24, -36 - iz * 2.0); scene.add(m);
      }
    }
    makeBox(5.2, 0.44, 11.5, new THREE.MeshStandardMaterial({ color: 0x1a1626, roughness: 0.5 }), -52.6, 0.43, -43.0, false, "Palco DJ Elecuente");
    makeBox(1.0, 1.1, 3.2, new THREE.MeshStandardMaterial({ color: 0x0d0e14, emissive: 0xec4899, emissiveIntensity: 0.6 }), -51.2, 1.21, -43.0, true, "Mesa DJ Elecuente");
    createRedObjectArrow(-50.5, 2.6, -43.0);

    [0xc850ff, 0xec4899, 0x38bdf8].forEach((col, i) => {
      const pl = new THREE.PointLight(col, 2.2, 20, 1.8);
      pl.position.set(-44 - i * 3.5, 4.6, -43 + (i - 1) * 5.2);
      scene.add(pl);
      clubSpotlights.push(pl);
    });

    // 3. GARAGEM DO VIDEOCLIP (Missão 3 — x: 46..66, z: 54..74, PORTÃO AUTOMÁTICO A SUL PARA AV. 24 DE JULHO!)
    const conc = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 4, 2, { color: 0x525660, roughness: 0.92 });
    const ext3 = makePBR(TEX_BASE + "facade_1.png", TEX_BASE + "facade_1_normal.png", 3, 2, { emissiveMap: TEX_BASE + "facade_1_emission.png", emissiveIntensity: 0.55 });
    const ext3Lower = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 4, 2, { color: 0x8d887e, roughness: 0.88 });
    makeBox(19.2, 0.14, 19.2, makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 3, 3, { roughness: 0.58 }), 56, 0.09, 64, false);
    makeBox(20.4, 0.44, 20.4, conc, 56, 4.76, 64, false, null, true);
    makeBox(20.0, 10.0, 20.0, ext3, 56, 10.0, 64, false, "Prédio Garagem Videoclip");
    makeBox(19.6, 4.68, 0.42, conc, 56, 2.34, 54.2, true, null, true);  // Parede Norte (bandeira Ódio Puro!)
    makeBox(0.42, 4.68, 20.0, conc, 46.2, 2.34, 64, true, null, true);  // Parede Oeste
    makeBox(0.42, 4.68, 20.0, conc, 65.8, 2.34, 64, true, null, true);  // Parede Este
    // Fachada Sul virada para a Av. 24 de Julho com vão de 6.0m centrado em x = 56, z = 73.8
    makeBox(7.0, 4.68, 0.42, ext3Lower, 49.5, 2.34, 73.8, true, null, true);
    makeBox(7.0, 4.68, 0.42, ext3Lower, 62.5, 2.34, 73.8, true, null, true);
    makeBox(6.2, 0.96, 0.42, ext3Lower, 56.0, 4.18, 73.8, false, null, true);

    // PORTÃO AUTOMÁTICO METÁLICO REAL (abre para cima ao aproximar carro ou a pé!)
    const doorMat = makePBR(PBR_BASE + "DE20F1GarageDoor00001.jpg", PBR_BASE + "CorrugatedSteel005_Normal.jpg", 1, 1, { metalness: 0.5, roughness: 0.48 });
    garageDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(6.0, 3.85, 0.24), doorMat);
    garageDoorMesh.position.set(56.0, 1.92, 73.8);
    scene.add(garageDoorMesh);
    registerEditable(garageDoorMesh, "Porta Automática Garagem", "garagem", "#666c75");

    const spot1 = new THREE.SpotLight(0xffffff, 4.2, 24, Math.PI / 3.4, 0.45, 1.2);
    spot1.position.set(56, 4.5, 64); spot1.target.position.set(56, 0, 64);
    scene.add(spot1); scene.add(spot1.target);
    const halo = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.8, 32), new THREE.MeshBasicMaterial({ color: 0xf2b705, side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2; halo.position.set(56, 0.19, 64); scene.add(halo);

    const camMat = new THREE.MeshStandardMaterial({ color: 0x16171d, metalness: 0.75, roughness: 0.3 });
    makeBox(0.45, 0.32, 0.65, camMat, 60.5, 1.55, 59.5, false, "Câmara de Cinema");
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.42, 1.45, 6), camMat);
    tr.position.set(60.5, 0.72, 59.5); scene.add(tr);
  }

  // ---------- MARCADORES 3D ----------
  function createRedObjectArrow(x, y, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xff2e44 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 8), mat);
    cone.rotation.x = Math.PI; cone.position.y = -0.14; g.add(cone);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 8), mat);
    stem.position.y = 0.22; g.add(stem);
    g.position.set(x, y, z); g.userData.baseY = y;
    scene.add(g); redArrows.push(g);
    return g;
  }

  function createSignifierRing(x, y, z, colorHex = 0xf2b705, radius = 0.72) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.72, radius, 28), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y, z);
    ring.userData = { baseX: x, baseY: y, baseZ: z };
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
      new THREE.CylinderGeometry(1.15, 1.15, 1.85, 28, 1, true),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    blueCylinderMarker.position.set(-17.0, 0.95, 24.0);
    scene.add(blueCylinderMarker);

    // Significantes espaciais elevados acima do piso (zero z-fighting!)
    createSignifierRing(-23.6, 4.245, 10.4 + HOME_OZ, 0xf2b705, 0.72); // Piano (1.º Direito)
    createSignifierRing(-25.0, 4.225, HOME_OZ,        0xf2b705, 0.78); // Elevador (1.º Andar)
    createSignifierRing(-25.8, 0.205, HOME_OZ,        0xf2b705, 0.78); // Elevador (Átrio R/C)
    createSignifierRing(-50.2, 0.265, -43.0,          0xec4899, 0.95); // Palco DJ (Elecuente)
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

  // Cota exata do solo para pés de NPCs nunca flutuarem acima do asfalto ou calçada!
  function getNPCGroundY(x, z) {
    if (x >= -54.5 && x <= -21.5 && z >= 53.5 && z <= 82.0) return 0.06; // Parque de Estacionamento Cais do Sodré
    if (x >= 22.1 && x <= 37.9 && z >= -1.9 && z <= 15.9) return 0.20;
    if (x >= -17.8 && x <= -2.2 && z >= -25.9 && z <= -12.1) return 0.20;
    if (x >= -71.8 && x <= -56.2 && z >= 58.1 && z <= 71.9) return 0.20;
    if (z >= 106.0 || (z >= 74.2 && z <= 82.0 && Math.abs(x - 12) > 13.5 && Math.abs(x - 56) > 4.5 && Math.abs(x + 12.5) > 3.8)) return 0.18;
    if (x >= -22.0 && x <= -16.2 && z >= 18.0 && z <= 52.0) return 0.18;
    if (z >= -34 && z <= 13 && x >= -80 && x <= 66) return 0.072;
    return 0.04;
  }

  // ---------- POVOAMENTO VIVO DA PINK STREET (55 PESSOAS COM TODOS OS 20 MODELOS LISBOETAS!) ----------
  function spawnWorldNPCs() {
    // 1. 5 NPCs de Missão (posicionados nos marcos reais da Pink Street / Cais do Sodré)
    const mSpecs = [
      { key: "m1_start",      name: "Amigo da Esquina",     modelId: 4, x: -17.0, z: 24.0,  yaw: -Math.PI * 0.5 },
      { key: "m1_gerente",    name: "Gerente do Music Box", modelId: 1, x: 31.4,  z: 7.0,   yaw: -Math.PI * 0.5 },
      { key: "m2_promotor",   name: "Promotor da Noite",    modelId: 5, x: 10.0,  z: -10.0, yaw: Math.PI * 0.8 },
      { key: "m2_porteiro",   name: "Porteiro Elecuente",   modelId: 2, x: -35.0, z: -40.5, yaw: Math.PI * 0.5 },
      { key: "m3_realizador", name: "Realizador Videoclip", modelId: 9, x: 43.0,  z: 76.0,  yaw: Math.PI * 0.2 }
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

    // Helper para adicionar transeuntes (patrulha entre 2 pontos A<->B), pares a conversar ou staff de bares!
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

    // 2. 16 Peões a passear ao longo da curva real da Pink Street, Rua do Alecrim, Rua de São Paulo e Cais do Sodré!
    const walkers = [
      // Curva principal da Pink Street (sob os guarda-chuvas coloridos!)
      { modelId: 10, ax: -62, az: -24, bx: 4,   bz: 5,   tInit: 0.15, dir: 1 },
      { modelId: 3,  ax: -58, az: -22, bx: 6,   bz: 6,   tInit: 0.42, dir: -1 },
      { modelId: 13, ax: -48, az: -17, bx: 10,  bz: 8,   tInit: 0.68, dir: 1 },
      { modelId: 6,  ax: -36, az: -11, bx: 12,  bz: 9,   tInit: 0.85, dir: -1 },
      { modelId: 16, ax: 20,  az: 6,   bx: 58,  bz: -5,  tInit: 0.25, dir: 1 },
      { modelId: 7,  ax: 22,  az: 5,   bx: 56,  bz: -4,  tInit: 0.72, dir: -1 },
      // Rua do Alecrim & Travessa do Corpo Santo (frente ao 1.º Direito e Music Box)
      { modelId: 0,  ax: 19.5, az: -65, bx: 19.5, bz: -4,  tInit: 0.30, dir: 1 },
      { modelId: 14, ax: 4.8,  az: -55, bx: 4.8,  bz: 52,  tInit: 0.55, dir: -1 },
      { modelId: 18, ax: -19.2, az: 16, bx: -19.2, bz: 68, tInit: 0.40, dir: 1 },
      { modelId: 8,  ax: -30.5, az: -42, bx: -30.5, bz: -12, tInit: 0.50, dir: 1 },
      // Rua de São Paulo (junto à Elecuente)
      { modelId: 11, ax: -30, az: -36.5, bx: 62, az2: -36.5, bx2: 62, bz: -36.5, tInit: 0.25, dir: 1 },
      { modelId: 19, ax: -30, az: -49.5, bx: 55, bz: -49.5, tInit: 0.75, dir: -1 },
      // Av. 24 de Julho & Frente Ribeirinha do Cais do Sodré / Tejo
      { modelId: 12, ax: -95, az: 77.5,  bx: -22, bz: 77.5,  tInit: 0.35, dir: 1,  y: 0.18 },
      { modelId: 15, ax: 28,  az: 77.5,  bx: 95,  bz: 77.5,  tInit: 0.60, dir: -1, y: 0.18 },
      { modelId: 17, ax: -88, az: 112.0, bx: 42,  bz: 112.0, tInit: 0.22, dir: 1,  y: 0.18 },
      { modelId: 4,  ax: -65, az: 120.5, bx: 80,  bz: 120.5, tInit: 0.68, dir: -1, y: 0.18 }
    ];
    walkers.forEach(w => addStreetNPC({ ...w, mode: "walk" }));

    // 3. 12 Lisboetas em 6 pares a conversar junto aos bares, esplanadas e quiosque (animação nativa `talk`!)
    const socialPairs = [
      // Fora da Pensão Amor (Pink Street)
      { mA: 11, xA: -13.6, zA: -10.2, mB: 5,  xB: -12.3, zB: -10.5 },
      // Pink Street sob os guarda-chuvas (junto a Velha Senhora / Bar do Cais)
      { mA: 15, xA: -24.8, zA: -3.6,  mB: 0,  xB: -23.5, zB: -3.2  },
      // Esplanada do Bar Music Box
      { mA: 14, xA: 19.6,  zA: 2.7,   mB: 8,  xB: 20.5,  zB: 3.7   },
      // Frente à Discoteca Elecuente
      { mA: 13, xA: -33.6, zA: -45.6, mB: 3,  xB: -32.4, zB: -45.1 },
      // Fora da Tasca do Cais
      { mA: 18, xA: -61.5, zA: 74.6,  mB: 9,  xB: -60.2, zB: 74.9  },
      // Quiosque do Cais do Sodré junto ao Tejo
      { mA: 19, xA: -8.6,  zA: 114.6, mB: 6,  xB: -7.3,  zB: 114.1 }
    ];
    socialPairs.forEach(pr => {
      const yawA = Math.atan2(pr.xB - pr.xA, pr.zB - pr.zA);
      const yawB = Math.atan2(pr.xA - pr.xB, pr.zA - pr.zB);
      addStreetNPC({ modelId: pr.mA, x: pr.xA, z: pr.zA, yaw: yawA, mode: "talk", y: pr.zA > 73 ? 0.18 : 0.12 });
      addStreetNPC({ modelId: pr.mB, x: pr.xB, z: pr.zB, yaw: yawB, mode: "talk", y: pr.zB > 73 ? 0.18 : 0.12 });
    });

    // 4. 4 Barmen & Seguranças dos espaços visitáveis da Pink Street
    addStreetNPC({ name: "Barman · Pensão Amor",  modelId: 1, x: -10.0, z: -24.2, yaw: 0,             mode: "idle", y: 0.20 });
    addStreetNPC({ name: "Taberneiro · Tasca Cais",modelId: 7, x: -64.0, z: 59.8,  yaw: 0,             mode: "idle", y: 0.20 });
    addStreetNPC({ name: "Barman · Music Box",     modelId: 0, x: 34.4,  z: 7.0,   yaw: -Math.PI/2,    mode: "idle", y: 0.20 });
    addStreetNPC({ name: "Segurança · Pink Street",modelId: 2, x: 14.2,  z: 10.2,  yaw: -Math.PI*0.75, mode: "idle", y: 0.12 });

    // 5. 14 Dançarinos dinâmicos da Discoteca «Elecuente» (90% Shy Dancing 1 · 9% MC Sample natural · 1% Human Dance!)
    for (let d = 0; d < 14; d++) {
      const g = new THREE.Group();
      const spotX = -39.5 - (d % 4) * 2.4;
      const spotZ = -36.5 - Math.floor(d / 4) * 3.6;
      const activeInit = d < state.elecuenteCrowdTarget;
      g.position.set(activeInit ? spotX : -34.5, 0.22, activeInit ? spotZ : -43.0);
      g.visible = activeInit;
      scene.add(g);
      const modelId = (d * 3 + 1) % 20;
      const danceProfile = window.NpcVariants?.pickPartyDanceProfile
        ? window.NpcVariants.pickPartyDanceProfile()
        : { id: "shy_dancing_1", bpm: 132, animSpeed: 0.78, swayAmp: 0.036, bounceAmp: 0.014, yawAmp: 0.07 };
      const inst = createHumanInstance(modelId);
      inst.setAnim("dance", danceProfile.animSpeed);
      g.add(inst.root);
      clubDancers.push({
        modelId, group: g, model: inst.root, homeX: spotX, homeZ: spotZ,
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
    if (x >= -54.5 && x <= -21.5 && z >= 53.5 && z <= 82.0) return 0.06; // Parque de Estacionamento Cais do Sodré
    return (z >= 106.2 || (z >= 74.2 && z <= 81.8 && Math.abs(x - 12) > 13.5 && Math.abs(x - 56) > 4.5 && Math.abs(x + 12.5) > 3.8)) ? 0.18 : 0.06;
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
    // 1. 7 Carros Livres Estacionados Conduzíveis ([F]) junto aos pontos-chave da Pink Street & Cais do Sodré!
    [
      { kind: "monza",   name: "Monza SL/E 84 (Clássico)",       x: -14.0, z: 36.0,  yaw: 0,              colorHex: null },
      { kind: "taxi",    name: "Táxi de Lisboa (Preto & Verde)", x: 26.5,  z: 76.5,  yaw: Math.PI * 0.5,  colorHex: "#14161b" },
      { kind: "police",  name: "Polícia Municipal PSP Lisboa",   x: -4.5,  z: 76.5,  yaw: Math.PI * 0.5,  colorHex: "#f2f4f8" },
      { kind: "hatch",   name: "Hatchback Vermelho Videoclip",   x: 42.0,  z: 77.5,  yaw: -Math.PI * 0.5, colorHex: "#b92b27" },
      { kind: "compact", name: "Compacto Citadino Amarelo",      x: -14.5, z: 18.5,  yaw: 0.08,           colorHex: "#d4a020" },
      { kind: "wagon",   name: "Carrinha Familiar Prata",        x: 19.4,  z: -14.5, yaw: Math.PI,        colorHex: "#9aa4b2" },
      { kind: "compact", name: "Compacto Cais Verde",            x: -25.0, z: 112.0, yaw: Math.PI * 0.5,  colorHex: "#286b4a" }
    ].forEach(e => createVehicleEntity({ ...e, ai: false }));

    // 2. SISTEMA DE IA DE CONDUTORES NPC (PASSEIAM, ESTACIONAM NO PARQUE/RUA, SAEM DO CARRO E PASSEIAM A PÉ!)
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
      getTrafficLightPhase: (el) => window.PinkStreetDetails?.getTrafficLightPhase ? window.PinkStreetDetails.getTrafficLightPhase(el) : 0,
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

    // 14 Carros vivos com condutores reais:
    // • 2 já a entrar no Parque de Estacionamento do Cais (ação imediata!)
    // • 3 já estacionados no Parque com os seus condutores a passear na Pink Street / a regressar ao carro!
    // • 9 a circular pela rede de ruas (Av. 24 de Julho, Rua do Alecrim, Praça Duque da Terceira, Rua de São Paulo)
    //   com temporizadores escalonados para irem estacionando sobretudo no Parque (~78%) e alguns na rua (~22%)!
    const driverSpecs = [
      // A entrar agora mesmo no Parque de Estacionamento!
      { kind: "monza",   name: "Monza Azul Cais",        color: "#294f7a", modelId: 1,  startMode: "parking_in",       parkBayId: "park_n_3", startX: -46.0, startZ: 85.4 },
      { kind: "suv",     name: "SUV Urbano Preto",       color: "#232934", modelId: 11, startMode: "parking_in",       parkBayId: "park_s_3", startX: -62.0, startZ: 85.4 },

      // Já estacionados no Parque — condutores a passear pela Pink Street e a voltar ao carro!
      { kind: "pickup",  name: "Pickup Carga Bordeaux",  color: "#7c1f28", modelId: 4,  startMode: "returning_to_car", parkBayId: "park_n_1" },
      { kind: "sedan",   name: "Sedan Clássico Noite",   color: "#2c4c7e", modelId: 14, startMode: "walking_city",     parkBayId: "park_n_6", walkStayTime: 22 },
      { kind: "hatch",   name: "Hatchback Ouro Cais",    color: "#d49a1a", modelId: 10, startMode: "walking_city",     parkBayId: "park_s_1", walkStayTime: 34 },

      // A passear pela cidade (Av. 24 de Julho, Praça Duque da Terceira, Rua do Alecrim, Rua de São Paulo)!
      { kind: "taxi",    name: "Táxi 24 de Julho",       color: "#121418", modelId: 0,  startMode: "cruising", startNode: "av_e_w1",    x: -118, z: 85.4,  yaw: Math.PI * 0.5,  wantParkDelay: 6  },
      { kind: "compact", name: "Compacto Vermelho",      color: "#c83834", modelId: 12, startMode: "cruising", startNode: "av_e_praca", x: -4,   z: 85.4,  yaw: Math.PI * 0.5,  wantParkDelay: 18 },
      { kind: "wagon",   name: "Carrinha Tejo",          color: "#8a94a2", modelId: 6,  startMode: "cruising", startNode: "av_e_e1",    x: 84,   z: 85.4,  yaw: Math.PI * 0.5,  wantParkDelay: 28 },
      { kind: "suv",     name: "SUV Marginal",           color: "#223452", modelId: 15, startMode: "cruising", startNode: "av_w_gar",   x: 108,  z: 96.8,  yaw: -Math.PI * 0.5, wantParkDelay: 14 },
      { kind: "monza",   name: "Monza Ribeirinho",       color: null,      modelId: 3,  startMode: "cruising", startNode: "av_w_park",  x: 4,    z: 96.8,  yaw: -Math.PI * 0.5, wantParkDelay: 8  },
      { kind: "police",  name: "Patrulha PSP Lisboa",    color: "#f2f4f8", modelId: 2,  startMode: "cruising", startNode: "av2_e_pr",   x: -74,  z: 90.4,  yaw: Math.PI * 0.5,  wantParkDelay: 48 },
      { kind: "taxi",    name: "Táxi Rua do Alecrim",    color: "#121418", modelId: 8,  startMode: "cruising", startNode: "alec_s_ps",  x: 9.0,  z: -24.0, yaw: 0,              wantParkDelay: 12 },
      { kind: "compact", name: "Compacto São Paulo",     color: "#2d7d4f", modelId: 16, startMode: "cruising", startNode: "alec_n_sp",  x: 15.0, z: 22.0,  yaw: Math.PI,        wantParkDelay: 24 },
      { kind: "pickup",  name: "Pickup São Paulo",       color: "#3d5a45", modelId: 7,  startMode: "cruising", startNode: "sp_w_1",     x: 108,  z: -45.2, yaw: -Math.PI * 0.5, wantParkDelay: 32 }
    ];

    driverSpecs.forEach(sp => {
      const car = createVehicleEntity({
        kind: sp.kind,
        name: sp.name,
        colorHex: sp.color,
        x: sp.x !== undefined ? sp.x : (sp.startX !== undefined ? sp.startX : -38.0),
        z: sp.z !== undefined ? sp.z : (sp.startZ !== undefined ? sp.startZ : 66.8),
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

    // Elevador central do Prédio da Pink Street (-28, y, HOME_OZ)
    if (Math.hypot(p.x - (-28.0), p.z - HOME_OZ) < 3.4 && p.y < 6.5) {
      if (state.elevatorMoving) { UIShell.showFeedback("🛗 Elevador em movimento...", "warn", false); return; }
      state.elevatorFloor = state.elevatorFloor === 1 ? 0 : 1;
      state.elevatorTargetY = state.elevatorFloor === 1 ? 4.2 : 0.0;
      state.elevatorMoving = true;
      player.pos.set(-28.0, state.elevatorY + 0.16, HOME_OZ);
      if (window.AudioEngine) window.AudioEngine.playElevatorBell();
      UIShell.showFeedback(state.elevatorFloor === 1 ? "🛗 A subir para o 1.º Direito" : "🛗 A descer para a Pink Street", "info", false);
      return;
    }
    // Piano Vertical (1.º Direito)
    if (p.y > 3.2 && Math.hypot(p.x - (-23.2), p.z - (10.4 + HOME_OZ)) < 2.8) {
      window.Rhythm5Lane.open({
        mode: "piano",
        onFinish: (res) => { if (res.completed) UIShell.showFeedback(`Ensaio concluído (${res.score} pts)`, "ok", false); }
      });
      return;
    }
    // Candeeiro do Quarto 1 (1.º Direito)
    if (p.y > 3.2 && Math.hypot(p.x - (-31.2), p.z - (5.2 + HOME_OZ)) < 2.6 && bedroomLampLight) {
      state.bedroomLightOn = !state.bedroomLightOn;
      bedroomLampLight.intensity = state.bedroomLightOn ? 1.55 : 0.0;
      if (window.AudioEngine?.playToggle) window.AudioEngine.playToggle(state.bedroomLightOn);
      UIShell.showFeedback(state.bedroomLightOn ? "💡 Candeeiro aceso" : "💡 Candeeiro apagado", "info", false);
      return;
    }
    // Palco DJ da Discoteca «Elecuente» (-50.5, 0.65, -43.0)
    if (Math.hypot(p.x - (-50.5), p.z - (-43.0)) < 4.2) {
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

  // ---------- FÍSICA, COLISÕES ESPACIAIS (GRELHA O(1)) & CÂMARA ANTI-CLIPPING REAL ----------
  function resolveCollisions(pos, radius) {
    // Península natural Pink Street / Cais do Sodré: contenção física feita pelos paredões do Tejo,
    // gradeamentos ribeirinhos, encosta Norte, edifícios e os 4 túneis com barreira vermelha visível!
    // Margem exterior apenas como segurança extrema contra teleporte fora da península.
    pos.x = Math.max(-162 + radius, Math.min(162 - radius, pos.x));
    pos.z = Math.max(-107 + radius, Math.min(135.0 - radius, pos.z));

    const nearCols = queryCollidersNear(pos.x, pos.z, radius + 1.5);
    for (let i = 0; i < nearCols.length; i++) {
      const c = nearCols[i];
      if (pos.y + 1.6 < c.minY || pos.y + 0.25 > c.maxY) continue;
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
    // Interiores elevados do Prédio da Pink Street (1.º Direito + Patamar + Ponte Elevador + Escada em Caracol, OZ = +28)
    const lz = z - HOME_OZ;
    if (x >= -38.2 && x <= -22.0 && lz >= 3.6 && lz <= 24.2 && currentY >= 2.8) return 4.2;
    if (x >= -26.02 && x <= -22.0 && lz >= -4.2 && lz <= 4.2 && currentY >= 2.8) return 4.2;
    if (x >= -29.1 && x <= -25.8 && Math.abs(lz) <= 1.25 && currentY >= 2.8 && state.elevatorFloor === 1) return 4.2;
    const rSpiral = Math.hypot(x - (-28.0), lz);
    if (rSpiral >= 1.5 && rSpiral <= 3.7 && x <= -24.1 && x >= -32.2 && Math.abs(lz) <= 3.9) {
      let ang = Math.atan2(lz, x - (-28.0));
      if (ang < 0) ang += Math.PI * 2;
      const t = Math.max(0, Math.min(1, (ang - Math.PI * 0.16) / (Math.PI * 1.66)));
      const targetH = 0.22 + t * 3.80;
      if (Math.abs(targetH - currentY) < 1.35) return targetH;
      return currentY > 2.2 ? 4.2 : 0.18;
    }
    // Palco DJ Elecuente
    if (x <= -49.8 && x >= -55.5 && z >= -49.0 && z <= -37.0) return 0.65;
    // Interiores Music Box, Pensão Amor e Tasca do Cais
    if (x >= 22.1 && x <= 37.9 && z >= -1.9 && z <= 15.9) return 0.20;
    if (x >= -17.8 && x <= -2.2 && z >= -25.9 && z <= -12.1) return 0.20;
    if (x >= -71.8 && x <= -56.2 && z >= 58.1 && z <= 71.9) return 0.20;
    // Ilha elevada da Praça do Duque da Terceira (sobe suavemente o lancil sem afundar os pés!)
    if (Math.hypot(x - 12, z - 70) < 9.25) return 0.28;
    // Passeios da Av. 24 de Julho & Prédio 1.º Direito
    if (z >= 106.0 || (z >= 74.2 && z <= 82.0 && Math.abs(x - 12) > 13.5 && Math.abs(x - 56) > 4.5 && Math.abs(x + 12.5) > 3.8)) return 0.18;
    if (x >= -22.0 && x <= -16.2 && z >= 18.0 && z <= 52.0) return 0.18;
    return 0.08;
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

    const nearMeshes = cameraWallMeshes.slice();
    for (let i = 0; i < osmSectorGroups.length; i++) {
      const s = osmSectorGroups[i];
      if (s.group.visible && Math.abs(s.cx - pivot.x) < 95 && Math.abs(s.cz - pivot.z) < 95) {
        for (let j = 0; j < s.meshes.length; j++) nearMeshes.push(s.meshes[j]);
      }
    }
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(dir, up).normalize();
    const camUp = new THREE.Vector3().crossVectors(right, dir).normalize();
    const offsets = [[0, 0], [0.26, 0], [-0.26, 0], [0, 0.22], [0, -0.22]];
    for (const [rx, ry] of offsets) {
      const origin = pivot.clone().addScaledVector(right, rx).addScaledVector(camUp, ry);
      camRay.set(origin, dir);
      camRay.far = best;
      const hits = camRay.intersectObjects(nearMeshes, false);
      if (hits.length > 0 && hits[0].distance < best) {
        best = Math.max(0.55, hits[0].distance - 0.38);
      }
    }

    const pad = 0.36;
    const nearCols = queryCollidersNear(pivot.x, pivot.z, maxLen + 4);
    for (let i = 0; i < nearCols.length; i++) {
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
      player.pos.set(-28.0, state.elevatorY + 0.16, HOME_OZ);
      if (Math.abs(diff) < 0.05) {
        state.elevatorY = state.elevatorTargetY;
        state.elevatorMoving = false;
        player.pos.set(-25.4, state.elevatorY + 0.16, HOME_OZ);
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

    const inApt = player.pos.y >= 3.2 && player.pos.x < -21.8 && player.pos.z > 23 && player.pos.z < 54;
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

          // Limites de emergência da península
          v.pos.x = Math.max(-160, Math.min(160, v.pos.x));
          v.pos.z = Math.max(-105, Math.min(133, v.pos.z));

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
      if (missionNpcs[k].mixer) missionNpcs[k].mixer.update(dt);
    }
    for (const npc of npcs) {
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

    // Público dinâmico da Discoteca «Elecuente» (90% Shy Dancing 1 · 9% MC Sample · 1% Human Dance)
    const nowSec = performance.now() * 0.001;
    clubDancers.forEach((d, idx) => {
      const want = idx < state.elecuenteCrowdTarget;
      const tx = want ? d.homeX : -34.5, tz = want ? d.homeZ : -43.0;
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
          d.group.rotation.y = -Math.PI * 0.5 + Math.sin(beatPh * 0.5) * (dp.yawAmp || 0.07);
          if (d.model) {
            d.model.rotation.z = Math.sin(beatPh * 0.5) * (dp.swayAmp || 0.036);
            d.model.position.y = Math.abs(Math.sin(beatPh)) * (dp.bounceAmp || 0.014);
          }
          if (d.setAnim) d.setAnim("dance", d.animSpeed);
        }
      }
      if (d.group.visible && d.mixer) d.mixer.update(dt);
    });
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
    const inApt = player.pos.y >= 3.2 && player.pos.x < -21.8 && player.pos.z > 23.0 && player.pos.z < 54.0;
    const inMB  = player.pos.x > 22.0 && player.pos.x < 38.2 && player.pos.z > -2.2 && player.pos.z < 16.2;
    const inEL  = player.pos.x > -56.2 && player.pos.x < -36.0 && player.pos.z > -56.2 && player.pos.z < -29.8;
    const inG   = player.pos.x > 46.0 && player.pos.x < 66.2 && player.pos.z > 53.8 && player.pos.z < 74.2;
    const inPA  = player.pos.x > -18.0 && player.pos.x < -2.0 && player.pos.z > -26.2 && player.pos.z < -11.8;
    const inTC  = player.pos.x > -72.0 && player.pos.x < -56.0 && player.pos.z > 57.8 && player.pos.z < 72.2;
    const indoors = inApt || inMB || inEL || inG || inPA || inTC;

    // Regra Estrita de Escuridão em interiores sem luzes acesas
    hemiLight.intensity += (Math.max(0.02, (indoors ? 0.03 : 0.25) + state.ambientBoost) - hemiLight.intensity) * Math.min(1, dt * 5);
    moonLight.intensity += (Math.max(0.0, (indoors ? 0.01 : 0.36) + state.ambientBoost * 0.6) - moonLight.intensity) * Math.min(1, dt * 5);

    // Atmosfera / filtro subtil dinâmico consoante o local e a hora do dia
    if (window.FiltersSystem?.setDynamicAtmosphere) {
      const pz = player.pos.z, px = player.pos.x;
      const envZone = inApt ? "casa"
        : inMB ? "music_box"
        : inEL ? "elecuente"
        : inG  ? "garagem"
        : (inPA || (pz >= -35 && pz <= 16 && px >= -80 && px <= 68)) ? "pink_street"
        : inTC ? "bairro_alto"
        : pz >= 100 ? "tejo"
        : "rua";
      window.FiltersSystem.setDynamicAtmosphere(envZone, state.gameMinutes / 60);
    }

    const zEl = document.getElementById("hud-zone");
    if (zEl) {
      const pz = player.pos.z, px = player.pos.x;
      zEl.textContent = inApt ? "1.º Direito · Prédio da Pink Street"
        : inMB ? "Bar «Music Box» · Pink Street"
        : inEL ? "Discoteca «Elecuente» · Pink Street"
        : inG  ? "Garagem do Videoclip · Cais do Sodré"
        : inPA ? "Bar «Pensão Amor» · Pink Street"
        : inTC ? "Tasca do Cais · Cais do Sodré"
        : (px >= -54.5 && px <= -21.5 && pz >= 53.8 && pz <= 81.5) ? "Parque de Estacionamento · Cais do Sodré"
        : pz >= 106 ? "Cais do Sodré · Frente Ribeirinha do Tejo"
        : pz >= 80  ? "Avenida 24 de Julho · Cais do Sodré"
        : Math.hypot(px - 12, pz - 70) < 18 ? "Praça do Duque da Terceira"
        : (pz >= -35 && pz <= 16 && px >= -80 && px <= 68) ? "Pink Street · Rua Nova do Carvalho"
        : (pz >= -52 && pz <= -35) ? "Rua de São Paulo · Pink Street"
        : (px >= 5 && px <= 20) ? "Rua do Alecrim · Pink Street"
        : "Zona da Pink Street · Cais do Sodré";
    }

    if (ceilingFanBlades) ceilingFanBlades.rotation.y += dt * 3.4;

    const bass = window.AudioEngine ? window.AudioEngine.getBassLevel() : 0;
    clubSpotlights.forEach((pl, i) => {
      pl.intensity = 1.6 + bass * 4.5 + Math.sin(elapsed * 4 + i * 2.1) * 0.4;
      pl.position.z = -43 + Math.sin(elapsed * (1.2 + i * 0.4) + i) * 7.5;
    });

    if (garageDoorMesh) {
      const ref = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
      const dg = Math.hypot(ref.x - 56.0, ref.z - 74.0);
      const wantOpen = dg < 11.5 || inG;
      if (wantOpen !== state.garageWasOpen) {
        state.garageWasOpen = wantOpen;
        if (window.AudioEngine && dg < 22) window.AudioEngine.playDoorMotor();
      }
      state.garageOpenAmt += ((wantOpen ? 1 : 0) - state.garageOpenAmt) * Math.min(1, dt * 4.6);
      garageDoorMesh.position.y = 1.92 + state.garageOpenAmt * 3.92;
    }

    if (waterMesh) waterMesh.position.y = -2.2 + Math.sin(elapsed * 1.1) * 0.08;
    if (window.PinkStreetDetails) window.PinkStreetDetails.update(dt, elapsed, vehicles);

    const m = getActiveMission();
    if (blueCylinderMarker) {
      if (m && state.missionPhase === "wait_start") {
        blueCylinderMarker.visible = true;
        blueCylinderMarker.position.set(m.startPos.x, 0.95, m.startPos.z);
        const pulse = 1.0 + Math.sin(elapsed * 3.2) * 0.16;
        blueCylinderMarker.scale.set(pulse, 1.0 + Math.sin(elapsed * 2.4) * 0.08, pulse);
      } else {
        blueCylinderMarker.visible = false;
      }
    }
    redArrows.forEach((arr, i) => {
      arr.rotation.y = elapsed * 2.6 + i;
      arr.position.y = arr.userData.baseY + Math.sin(elapsed * 3.5 + i) * 0.14;
    });
    signifierRings.forEach((ring, i) => {
      const dist = Math.hypot(player.pos.x - ring.userData.baseX, player.pos.z - ring.userData.baseZ) + Math.abs(player.pos.y - ring.userData.baseY) * 1.4;
      const near = Math.max(0, 1 - dist / 8.5);
      // Velocidade constante (2.6 rad/s): correr perto ou longe do elevador/portas mantém sempre a mesma cadência!
      const pulse = 1.0 + Math.sin(elapsed * 2.6 + i) * (0.06 + near * 0.08);
      ring.scale.set(pulse, pulse, 1);
      ring.material.opacity = 0.20 + near * 0.55;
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
    if (Math.hypot(p.x - (-28.0), p.z - HOME_OZ) < 3.4 && p.y < 6.5) {
      UIShell.setPrompt(state.elevatorFloor === 1 ? "[E] Descer Elevador Central para a Pink Street (R/C)" : "[E] Subir Elevador Central para o 1.º Direito"); return;
    }
    if (p.y > 3.2 && p.x > -28.0 && p.z < 12.4 + HOME_OZ && Math.hypot(p.x - (-23.2), p.z - (10.4 + HOME_OZ)) < 2.8) { UIShell.setPrompt("[E] Treinar no Piano Vertical (5 Pistas)"); return; }
    if (p.y > 3.2 && p.x < -28.0 && p.z < 6.8 + HOME_OZ && Math.hypot(p.x - (-31.2), p.z - (5.2 + HOME_OZ)) < 2.6) { UIShell.setPrompt("[E] Ligar / Desligar Candeeiro do Quarto 1"); return; }
    if (Math.hypot(p.x - (-50.5), p.z - (-43.0)) < 4.2) { UIShell.setPrompt("[E] Subir ao Palco DJ da Elecuente (Atuação 5 Pistas)"); return; }
    const m = getActiveMission();
    if (m && state.missionPhase === "wait_start" && Math.hypot(p.x - m.startPos.x, p.z - m.startPos.z) < 3.6) {
      UIShell.setPrompt(`[E] Falar com ${m.startNpcName} — Iniciar Missão ${m.id}`); return;
    }
    if (m && m.id === 1 && state.missionPhase === "goto_target" && Math.hypot(p.x - m.targetPos.x, p.z - m.targetPos.z) < 4.2) {
      UIShell.setPrompt("[E] Falar com o Gerente do Bar «Music Box»"); return;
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
        const spots = {
          casa:        { x: -24.8, y: 4.2,  z: 6.4 + HOME_OZ, yaw: 0.4,  camYaw: 2.65 },
          pink_street: { x: -24.0, y: 0.12, z: -2.0,          yaw: 1.15, camYaw: -1.99 },
          musicbox:    { x: 14.5,  y: 0.12, z: 7.0,           yaw: 1.57, camYaw: -1.57 },
          pensao:      { x: -10.0, y: 0.12, z: -6.5,          yaw: Math.PI, camYaw: 0.0 },
          elecuente:   { x: -33.2, y: 0.08, z: -43.0,         yaw: -1.57, camYaw: 1.57 },
          tasca:       { x: -64.0, y: 0.18, z: 77.5,          yaw: Math.PI, camYaw: 0.0 },
          parque:      { x: -38.0, y: 0.08, z: 72.5,          yaw: Math.PI, camYaw: 0.0 },
          garagem:     { x: 56.0,  y: 0.12, z: 81.5,          yaw: Math.PI, camYaw: 0.0 },
          cais:        { x: -20.0, y: 0.18, z: 109.5,         yaw: 0.55, camYaw: -2.59 }
        };
        const sp = spots[dest];
        if (!sp) return;
        if (state.drivingVehicle) handleVehicleToggleF();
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
        if (cfg.showBarriers !== undefined) {
          showInvisibleBarriers = !!cfg.showBarriers;
          if (invisibleBarrierGroup) invisibleBarrierGroup.visible = showInvisibleBarriers;
        }
        if (renderer) {
          renderer.setPixelRatio(Math.min(1.25, (window.devicePixelRatio || 1) * cfg.res));
          renderer.shadowMap.enabled = !!cfg.shadows;
          if (moonLight) moonLight.castShadow = !!cfg.shadows;
        }
        if (camera) { camera.far = Math.max(220, cfg.lod + 70); camera.updateProjectionMatrix(); }
        if (scene?.fog) scene.fog.far = Math.max(190, cfg.lod + 55);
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
    scene.background = new THREE.Color(0x090c16);
    scene.fog = new THREE.Fog(0x10121f, 48, 230);

    camera = new THREE.PerspectiveCamera(60, 4 / 3, 0.15, 250);
    gltfLoader = new THREE.GLTFLoader();
    texLoader = new THREE.TextureLoader();

    hemiLight = new THREE.HemisphereLight(0x556ea8, 0x34261c, 0.44);
    scene.add(hemiLight);
    moonLight = new THREE.DirectionalLight(0xffd29e, 0.40);
    moonLight.position.set(45, 78, -40);
    moonLight.castShadow = false;
    moonLight.shadow.mapSize.set(1024, 1024);
    scene.add(moonLight);

    // Aplicar de imediato todas as definições guardadas no painel Opções do Menu Inicial!
    UIShell.applySavedGraphics?.();

    carHeadlight = new THREE.SpotLight(0xffecc2, 0, 48, Math.PI / 2.8, 0.96, 1.65);
    scene.add(carHeadlight); scene.add(carHeadlight.target);

    // Construção síncrona imediata antes de qualquer await (Regra 6)
    if (window.CarPhysicsFX?.createWorldFX) {
      carFX = window.CarPhysicsFX.createWorldFX(THREE, scene, getCarGroundY);
    }
    if (window.DestructibleProps?.createSystem) {
      propsFX = window.DestructibleProps.createSystem(THREE, scene, getCarGroundY, carFX);
    }
    buildSkyAndPinkStreetBase();
    buildPredioPinkStreet();
    buildVenues();
    if (window.PinkStreetDetails) window.PinkStreetDetails.buildStatic(getDetailsCtx());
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

    window.LoadingScreen?.setProgress(20, "A carregar edifícios reais da Pink Street e personagens 3D...");
    window.AudioEngine.loadPlaylist().catch(() => {});
    buildStreetSignsAndGraffiti();
    const osmPromise = loadPinkStreetOSM().finally(() => window.LoadingScreen?.step("Pink Street & Cais do Sodré carregados..."));
    const modelsPromise = preloadAllRealModels();
    const urlParams = new URLSearchParams(window.location.search);
    const autoTab = urlParams.get("tab") || null;

    const startElInit = document.getElementById("start-screen");
    if (startElInit) { startElInit.classList.add("hidden"); startElInit.style.display = "none"; }

    Promise.all([osmPromise, modelsPromise]).finally(() => {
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

    // Placas fixas nos edifícios heróis da Pink Street
    [
      { t: "TRAV. CORPO SANTO", s: "PINK STREET · LISBOA", x: -21.70, y: 3.55, z: 26.4,  ry: Math.PI / 2 },
      { t: "RUA DO ALECRIM",    s: "PINK STREET · MUSIC BOX", x: 21.82, y: 3.50, z: 14.8, ry: -Math.PI / 2 },
      { t: "RUA DE SÃO PAULO",  s: "ZONA ELECUENTE",       x: -35.70, y: 3.55, z: -32.0, ry: Math.PI / 2 }
    ].forEach(p => makeTextPlane(1.75, 0.72, drawStreetPlaque(p.t, p.s), { x: p.x, y: p.y, z: p.z, ry: p.ry, cw: 512, ch: 210, emissive: 0x262622, emissiveMap: true, emissiveIntensity: 0.28 }));

    // Postes de sinalização dupla-face com chapa metálica traseira (nunca desaparecem nem parecem postes nus vistos por trás!)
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
    addSignPost("PINK STREET", "RUA NOVA DO CARVALHO", -20.5, 5.0, Math.PI * 0.5);
    addSignPost("RUA DO ALECRIM", "PINK STREET ↔ CAIS", 5.2, 16.0, Math.PI);
    addSignPost("PR. DUQUE TERCEIRA", "CAIS DO SODRÉ · TEJO", 24.0, 74.0, Math.PI);
    addSignPost("AV. 24 DE JULHO", "CAIS DO SODRÉ · LISBOA", -20.0, 80.5, 0);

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

    [
      { text: "ODIO PURO",         fill: "#f5f5f5", glow: "#ec4899", x: 45.88,  y: 2.35, z: 64.0,  ry: -Math.PI / 2, w: 3.4, h: 1.35 },
      { text: "NO MEU PEITO",      fill: "#f2b705", glow: "#c850ff", x: -35.72, y: 2.30, z: -51.5, ry: Math.PI / 2,  w: 3.8, h: 1.35 },
      { text: "PINK STREET 1º DTO",fill: "#ffffff", glow: "#ec4899", x: -21.84, y: 2.35, z: 30.9,  ry: Math.PI / 2,  w: 2.35, h: 0.72 }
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
      if (state.started && !UIShell.isPaused() && !state.cutscene && !window.Rhythm5Lane.isActive() && ["KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) {
        lockPointer();
      }
      if (e.code === "KeyE") handleInteractE();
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
      dx = Math.max(-0.28, Math.min(0.28, dx));
      dy = Math.max(-0.22, Math.min(0.22, dy));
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

  let lastTs = performance.now(), fpsFrames = 0, fpsAcc = 0;
  function animate(now = performance.now()) {
    requestAnimationFrame(animate);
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
      if (state.cutscene) {
        updateCutscene(dt);
      } else if (!window.Rhythm5Lane.isActive()) {
        if (!UIShell.isLiveEditor()) {
          if (!state.drivingVehicle) updatePlayerOnFoot(dt, elapsed);
          updateVehicles(dt, elapsed);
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
        let locName = "Cais do Sodré";
        if (cp.x > -30 && cp.x < -11 && cp.z > 15 && cp.z < 36 && cp.y > 2.8) locName = "1.º Direito (Casa)";
        else if (cp.x > -24 && cp.x < -12 && cp.z > 18 && cp.z < 34) locName = "Prédio Pink Street";
        else if (cp.x > -46 && cp.x < -22 && cp.z > -54 && cp.z < -30) locName = "Discoteca Elecuente";
        else if (cp.x > 16 && cp.x < 36 && cp.z > -2 && cp.z < 16) locName = "Mini Bar";
        else if (cp.x > -15 && cp.x < 22 && cp.z > -28 && cp.z < 38) locName = "Pink Street";
        else if (cp.z > 55) locName = "Av. 24 de Julho / Tejo";
        else if (cp.x > 30) locName = "Praça Duque da Terceira";
        UIShell.updateCoords(cp.x, cp.y, cp.z, locName);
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
    renderer.render(scene, camera);
  }

  window.addEventListener("DOMContentLoaded", init);
})();
