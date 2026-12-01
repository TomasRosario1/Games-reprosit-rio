/* ============================================================================
   ÁLBUM EXPERIMENTAL — VERSÃO A (THREE.JS · Lisboa Noturna 3D ENGINE)
   - Personagens REAIS descarregadas de estilo clássico urbano:
       • emmet_andar.glb (Emmet articulado com animação esquelética!)
       • personagem_f_base.glb (Denise Robinson real clássico!)
   - Frota 100% Modelos 3D Reais (.glb/.gltf):
       • monza_sle_84_low_poly.glb + car_blender.glb (36 meshes!) + car.gltf + car_hatchback.gltf
       • motorbike_blender.glb (4 cores) + bicycle_blender.glb + scooter_blender.glb (verde-água, branca, laranja)
       • Táxi de Lisboa (Preto & Verde com sinal luminoso sobre chassis 3D real!)
   - Texturas Fotorrealistas PBR (CC0 + Lisboa reais) + Céu Noturno Estrelado + Feixes de Luz Sódio
   - Câmara 3.ª Pessoa com Raycast Real Anti-Clipping (nunca corta tetos nem paredes!)
   - Prédio Saldanha (Escada Caracol + Elevador Central + 1.º Direito T7 c/ Piano + Molduras/Portas)
   - Bar Music Box + Esplanada + Discoteca Elecuente + Garagem Porta Automática Real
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
    gameMinutes: 22 * 60 + 25,
    missionId: 1,
    missionPhase: "wait_start",
    cutscene: null,
    drivingVehicle: null,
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
  // Câmara inicial dentro da Sala olhando para o protagonista, Piano e Janelas da Avenida!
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
  const CAM_MAGNET_DELAY = 3.0;     // Íman a pé: após 3s sem mexer o rato, regressa atrás!
  const CAR_CAM_MAGNET_DELAY = 0.18; // Íman no carro: alinha quase instantaneamente ao largar!
  let mouseDragging = false;
  let lastMouseX = 0, lastMouseY = 0;

  let renderer, scene, camera, gltfLoader, texLoader;
  let hemiLight, moonLight, waterMesh, carHeadlight;
  const texCache = {};
  const colliders = [];
  const colliderGrid = new Map();
  const COLLIDER_CELL = 32;
  const cameraWallMeshes = []; // Para raycast real anti-clipping da câmara!
  const osmSectorGroups = [];  // Setores espaciais fundidos para Distance Culling & Raycast rápido!
  const editableObjects = [];
  let selectedEditable = null;
  let selectionBoxHelper = null;
  let nextEditId = 1;

  // Templates 3D carregados uma única vez e clonados com segurança
  const templates = {
    emmet: null,       // { scene, clips }
    denise: null,      // { scene, clips }
    monza: null,
    carBlender: null,
    carSedan: null,
    carHatch: null,
    motorbike: null,
    bicycle: null,
    scooter: null
  };

  const player = {
    group: null,
    model: null,
    mixer: null,
    walkAction: null,
    armatureNode: null,
    loco: window.PlayerLocomotion.createController(0.4),
    pos: new THREE.Vector3(-25.4, 4.2, 7.6),
    vel: new THREE.Vector3(),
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
  const osmBuildingMeshes = [];
  let ceilingFanBlades = null;
  let elevatorCabin = null;
  let garageDoorMesh = null;
  let blueCylinderMarker = null;
  let bedroomLampLight = null;
  const redArrows = [];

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

  // Tapete Persa tradicional rico (bordô profundo + medalhão ouro/azul-marinho) — ZERO rosa chapado!
  function createPersianRugTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#4d0f15";
    g.fillRect(0, 0, 512, 512);
    // Moldura exterior dourada e azul-noite
    g.strokeStyle = "#b58b38"; g.lineWidth = 18; g.strokeRect(22, 22, 468, 468);
    g.strokeStyle = "#16243d"; g.lineWidth = 28; g.strokeRect(48, 48, 416, 416);
    g.strokeStyle = "#c89f48"; g.lineWidth = 6;  g.strokeRect(70, 70, 372, 372);
    // Padrão geométrico interior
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
    // Trama de tecido subtil
    for (let y = 0; y < 512; y += 3) {
      g.fillStyle = y % 6 === 0 ? "rgba(0,0,0,0.14)" : "rgba(255,235,200,0.04)";
      g.fillRect(0, y, 512, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    return tex;
  }

  // Porta clássica lisboeta branca com quadrados de vidro martelado + puxador dourado
  function createLisbonGlassDoorTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#ded9ce";
    g.fillRect(0, 0, 256, 512);
    g.strokeStyle = "#b5aea0"; g.lineWidth = 10; g.strokeRect(10, 10, 236, 492);
    // 10 quadrados de vidro martelado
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
    // Almofada inferior + puxador latão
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

  // ---------- PERFIL CONTÍNUO DE RELEVO & LIMITES NATURAIS DA PENÍNSULA DE LISBOA ----------
  // Saldanha (z <= 200, y = 0) -> Subida (200..280, y: 0->8) -> Bairro Alto (280..560, y = 8)
  // -> Descida (560..640, y: 8->0) -> Pink Street & Cais do Sodré (640..925, y = 0)
  // -> Ponte 25 de Abril (|x| <= 8.5, z = 895..1135, rampa 0->8.2 -> tabuleiro 8.2 -> rampa 8.2->0) -> Margem Sul (1135..1188)
  function getPeninsulaHalfWidth(z) {
    if (z <= 560) return 214;
    if (z <= 860) return 214 - ((z - 560) / 300) * 22; // 214 -> 192
    if (z <= 925) return 192 - ((z - 860) / 65) * 38;  // 192 -> 154 (afunilamento natural do Cais do Sodré)
    return 154;
  }

  function getTerrainHeight(x, z) {
    if (Math.abs(x) <= 8.5 && z >= 895 && z <= 1135) {
      if (z < 940) return 8.2 * ((z - 895) / 45);
      if (z <= 1090) return 8.2;
      return 8.2 * (1 - (z - 1090) / 45);
    }
    if (z <= 200) return 0.0;
    if (z < 280) return 8.0 * ((z - 200) / 80);
    if (z <= 560) return 8.0;
    if (z < 640) return 8.0 * (1 - (z - 560) / 80);
    return 0.0;
  }

  function getTerrainBaseNoBridge(z) {
    if (z <= 200) return 0.0;
    if (z < 280) return 8.0 * ((z - 200) / 80);
    if (z <= 560) return 8.0;
    if (z < 640) return 8.0 * (1 - (z - 560) / 80);
    return 0.0;
  }

  // Funde um array de BufferGeometries compatíveis (mesmos atributos) para reduzir draw calls (60 FPS!)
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
    // Todos os objetos sólidos, paredes, tetos e mobília bloqueiam a câmara!
    if (camBlock || collide || h >= 0.35) cameraWallMeshes.push(m);
    if (editName) registerEditable(m, editName, "arquitetura");
    return m;
  }

  // ---------- CÉU NOTURNO DE LISBOA + PENÍNSULA CONTÍNUA (SALDANHA · BAIRRO ALTO · PINK STREET · TEJO) ----------
  function buildSkyAndPeninsula() {
    // Cúpula celeste noturna de Lisboa + estrelas + brilho de vapor de sódio no horizonte
    const skyCanvas = document.createElement("canvas");
    skyCanvas.width = 512; skyCanvas.height = 256;
    const sc = skyCanvas.getContext("2d");
    const sg = sc.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0.0, "#050814");
    sg.addColorStop(0.45, "#0d1328");
    sg.addColorStop(0.72, "#1c182a");
    sg.addColorStop(0.88, "#331f1b");
    sg.addColorStop(1.0, "#120d12");
    sc.fillStyle = sg;
    sc.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 320; i++) {
      const sx = Math.random() * 512, sy = Math.random() * 145;
      sc.fillStyle = `rgba(255,248,235,${(0.25 + Math.random() * 0.7).toFixed(2)})`;
      sc.fillRect(sx, sy, Math.random() > 0.85 ? 2 : 1, Math.random() > 0.85 ? 2 : 1);
    }
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.encoding = THREE.sRGBEncoding;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(1550, 28, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    skyDome.position.set(0, 0, 420);
    scene.add(skyDome);

    // Lua luminosa sobre Lisboa
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(16, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff1d6, fog: false })
    );
    moon.position.set(320, 310, -480);
    scene.add(moon);

    // Estuário do Tejo & Oceano (envolve toda a península e a Ponte 25 de Abril)
    const waterGeo = new THREE.PlaneGeometry(3600, 3600, 28, 28);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = makePBR(PBR_BASE + "P1140080E_Water.jpg", null, 110, 110, {
      color: 0x132b45,
      roughness: 0.22,
      metalness: 0.68
    });
    waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.set(0, -2.2, 460);
    scene.add(waterMesh);

    // Registo central da regra anti-sobreposição (Zero Z-Fighting — Mapa Exclusivo da História)
    const SL = window.SurfaceLayers;
    const SY = SL ? SL.Y : { PENINSULA_TOP: 0, BUILDING_BASE: 0.02, ROAD_MAIN: 0.04, ROTUNDA_TOP: 0.065, ROAD_MARKINGS: 0.08, SIDEWALK_TOP: 0.18, KERB_TOP: 0.20 };
    if (SL) {
      SL.reset();
      SL.addReservedFootprint(-22.8, 22.8, -205, 235, "Avenida da Republica + Passeios");
      SL.addReservedCircle(0, 72, 27.5, "Rotunda Saldanha");
      SL.addReservedFootprint(-43.5, 43.5, -126, 36, "Edificios Herois Saldanha");
      // Ruas transversais do Saldanha
      [-102, -63, -17, 0, 72].forEach(rz => SL.addReservedFootprint(-182, 182, rz - 6.2, rz + 6.2, "Rua Saldanha " + rz));
      // Avenidas circulares Oeste/Este e corredores inter-bairros
      SL.addReservedFootprint(-185, -165, -210, 900, "Marginal Poente");
      SL.addReservedFootprint(165, 185, -210, 900, "Marginal Nascente");
      SL.addReservedFootprint(-185, 185, 215, 236, "Av Transicao Saldanha-Bairro Alto");
      SL.addReservedFootprint(-185, 185, 610, 632, "Av Transicao Bairro Alto-Pink Street");
      SL.addReservedFootprint(-185, 185, 874, 926, "Av 24 de Julho e Cais do Sodre");
      // Portais de entrada no Bairro Alto e Pink Street
      SL.addReservedFootprint(-26, -6, 220, 298, "Portal Norte Centro Bairro Alto");
      SL.addReservedFootprint(56, 78, 220, 298, "Portal Norte Este Bairro Alto");
      SL.addReservedFootprint(-28, -8, 542, 702, "Corredor Sul Bairro Alto-Pink Street");
      SL.addReservedFootprint(-112, -90, 542, 628, "Portal Sul Oeste Bairro Alto");
      SL.addReservedFootprint(-28, -10, 862, 895, "Saida Sul Pink Street");
      SL.addReservedFootprint(4, 18, 862, 895, "Saida Alecrim");
      // Estabelecimentos heróis do Bairro Alto & Pink Street
      SL.addReservedFootprint(-64, -44, 552, 574, "Tasca do Bairro Fado");
      SL.addReservedFootprint(24, 52, 892, 922, "Clube Pink Street");
      SL.addReservedFootprint(-12, 12, 882, 930, "Acesso Ponte 25 de Abril");
    }

    // ---------- 1. TERRENO CONTÍNUO DA PENÍNSULA (MALHA ÚNICA COM RELEVO EXATO: 0m -> +8m -> 0m) ----------
    const landMat = makePBR(TEX_BASE + "calcada_lisbon.png", TEX_BASE + "calcada_lisbon_normal.png", 1, 1, { roughness: 0.9, color: 0xb2b4b8 });
    const zStops = [-210, 200, 280, 560, 640, 860, 925];
    const landPos = [], landNorm = [], landUv = [];
    const pushTri = (arrP, arrN, arrU, a, b, c, uvScale = 0.16) => {
      const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
      const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
      let nx = aby * acz - abz * acy;
      let ny = abz * acx - abx * acz;
      let nz = abx * acy - aby * acx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      if (ny < 0) { const tmp = b; b = c; c = tmp; nx = -nx; ny = -ny; nz = -nz; }
      for (const v of [a, b, c]) {
        arrP.push(v[0], v[1], v[2]);
        arrN.push(nx, ny, nz);
        arrU.push(v[0] * uvScale, v[2] * uvScale);
      }
    };
    for (let i = 0; i < zStops.length - 1; i++) {
      const z0 = zStops[i], z1 = zStops[i + 1];
      const y0 = getTerrainBaseNoBridge(z0), y1 = getTerrainBaseNoBridge(z1);
      const w0 = getPeninsulaHalfWidth(z0), w1 = getPeninsulaHalfWidth(z1);
      const a = [-w0, y0, z0], b = [w0, y0, z0], c = [w1, y1, z1], d = [-w1, y1, z1];
      pushTri(landPos, landNorm, landUv, a, d, c, 0.18);
      pushTri(landPos, landNorm, landUv, a, c, b, 0.18);
    }
    const landGeo = new THREE.BufferGeometry();
    landGeo.setAttribute("position", new THREE.Float32BufferAttribute(landPos, 3));
    landGeo.setAttribute("normal", new THREE.Float32BufferAttribute(landNorm, 3));
    landGeo.setAttribute("uv", new THREE.Float32BufferAttribute(landUv, 2));
    const landMesh = new THREE.Mesh(landGeo, landMat);
    landMesh.receiveShadow = true;
    scene.add(landMesh);

    // Muralhas de cais em pedra a toda a volta da península + murete baixo visível (zero paredes invisíveis!)
    const quayStone = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 1, 1, { color: 0x6f6c65, roughness: 0.92 });
    const wallP = [], wallN = [], wallU = [];
    const addQuayWall = (x0, y0, z0, x1, y1, z1, botY = -6.5) => {
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      const nx = dz / len, nz = -dx / len;
      const pts = [
        [x0, y0, z0], [x0, botY, z0], [x1, y1, z1],
        [x1, y1, z1], [x0, botY, z0], [x1, botY, z1]
      ];
      pts.forEach(p => {
        wallP.push(p[0], p[1], p[2]);
        wallN.push(nx, 0, nz);
        wallU.push((p[0] + p[2]) * 0.12, p[1] * 0.18);
      });
    };
    const quayRing = [
      [-214, -210], [214, -210], [214, 200], [214, 280], [214, 560],
      [192, 860], [154, 925], [-154, 925], [-192, 860], [-214, 560],
      [-214, 280], [-214, 200]
    ];
    for (let i = 0; i < quayRing.length; i++) {
      const a = quayRing[i], b = quayRing[(i + 1) % quayRing.length];
      addQuayWall(a[0], getTerrainBaseNoBridge(a[1]), a[1], b[0], getTerrainBaseNoBridge(b[1]), b[1]);
    }
    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute("position", new THREE.Float32BufferAttribute(wallP, 3));
    wallGeo.setAttribute("normal", new THREE.Float32BufferAttribute(wallN, 3));
    wallGeo.setAttribute("uv", new THREE.Float32BufferAttribute(wallU, 2));
    const wallMesh = new THREE.Mesh(wallGeo, quayStone);
    wallMesh.material.side = THREE.DoubleSide;
    scene.add(wallMesh);

    // Murete costeiro de pedra de 0.65m ao longo do Cais Sul (com abertura limpa x = -9..+9 para a Ponte 25 de Abril!)
    const curbStone = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 12, 1, { color: 0x868178, roughness: 0.88 });
    makeBox(145, 0.72, 0.65, curbStone, -81.5, 0.36, 924.2, true, "Murete Cais Poente");
    makeBox(145, 0.72, 0.65, curbStone, 81.5, 0.36, 924.2, true, "Murete Cais Nascente");

    // ---------- 2. LIMITE TERRESTRE NATURAL A NORTE (COLINAS ELEVADAS + SKYLINE URBANO) ----------
    const hillMat = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 2, 2, { color: 0x3b403c, roughness: 0.96 });
    const hillP = [], hillN = [], hillU = [];
    for (let i = 0; i < 12; i++) {
      const x0 = -240 + i * 40, x1 = x0 + 40;
      const h0 = 26 + Math.sin(i * 1.45) * 9;
      const h1 = 26 + Math.sin((i + 1) * 1.45) * 9;
      pushTri(hillP, hillN, hillU, [x0, 0, -210], [x0, h0, -280], [x1, h1, -280], 0.05);
      pushTri(hillP, hillN, hillU, [x0, 0, -210], [x1, h1, -280], [x1, 0, -210], 0.05);
      pushTri(hillP, hillN, hillU, [x0, h0, -280], [x0, h0 + 16, -370], [x1, h1 + 16, -370], 0.05);
      pushTri(hillP, hillN, hillU, [x0, h0, -280], [x1, h1 + 16, -370], [x1, h1, -280], 0.05);
    }
    const hillGeo = new THREE.BufferGeometry();
    hillGeo.setAttribute("position", new THREE.Float32BufferAttribute(hillP, 3));
    hillGeo.setAttribute("normal", new THREE.Float32BufferAttribute(hillN, 3));
    hillGeo.setAttribute("uv", new THREE.Float32BufferAttribute(hillU, 2));
    scene.add(new THREE.Mesh(hillGeo, hillMat));

    // Torres de skyline sobre as colinas a Norte (barreira natural urbana — NÃO tapa a vista Sul para Bairro Alto/Tejo!)
    const northSkyline = [
      { x: -185, z: -232, w: 32, d: 24, h: 64, st: 0 }, { x: -130, z: -240, w: 36, d: 22, h: 74, st: 1 },
      { x: -68,  z: -236, w: 30, d: 22, h: 58, st: 2 }, { x: 0,    z: -242, w: 34, d: 22, h: 68, st: 3 },
      { x: 68,   z: -238, w: 32, d: 22, h: 62, st: 0 }, { x: 132,  z: -240, w: 36, d: 24, h: 76, st: 1 },
      { x: 188,  z: -232, w: 30, d: 24, h: 56, st: 2 }
    ];
    northSkyline.forEach((b, i) => {
      const mat = makePBR(TEX_BASE + `facade_${b.st}.png`, TEX_BASE + `facade_${b.st}_normal.png`, Math.max(2, Math.round(b.w / 7)), Math.max(3, Math.round(b.h / 8)), {
        emissiveMap: TEX_BASE + `facade_${b.st}_emission.png`, emissiveColor: 0xffc97a, emissiveIntensity: 0.72
      });
      makeBox(b.w, b.h, b.d, mat, b.x, b.h / 2 + 6, b.z, false, `Skyline Norte ${i + 1}`);
    });

    // ---------- 3. AVENIDA DA REPÚBLICA (SALDANHA) & PRAÇA DUQUE DE SALDANHA ----------
    const asphaltMatN = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 3, 30, { roughness: 0.66, metalness: 0.14, color: 0xc8cdd4 });
    const aveNorth = new THREE.Mesh(new THREE.PlaneGeometry(21.7, 251.5), asphaltMatN);
    aveNorth.rotation.x = -Math.PI / 2;
    aveNorth.position.set(0, SY.ROAD_MAIN, -74.25); // z: -200 .. +51.5
    aveNorth.receiveShadow = true;
    scene.add(aveNorth);

    const asphaltMatS = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 3, 16, { roughness: 0.66, metalness: 0.14, color: 0xc8cdd4 });
    const aveSouth = new THREE.Mesh(new THREE.PlaneGeometry(21.7, 132.5), asphaltMatS);
    aveSouth.rotation.x = -Math.PI / 2;
    aveSouth.position.set(0, SY.ROAD_MAIN, 158.75); // z: +92.5 .. +225 (liga diretamente à transição para o Bairro Alto!)
    aveSouth.receiveShadow = true;
    scene.add(aveSouth);

    // Ruas transversais do Saldanha (completas a Oeste e a Este da Avenida da República)
    const crossMat = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 14, 2, { roughness: 0.68, color: 0xc0c5cc });
    const crossSegments = [
      { z: -102, x0: -175, x1: -22.2 }, { z: -102, x0: 42.4, x1: 175 },
      { z: -63,  x0: -175, x1: -42.4 }, { z: -63,  x0: 38.4, x1: 175 },
      { z: -17,  x0: -175, x1: -22.2 }, { z: -17,  x0: 38.4, x1: 175 },
      { z: 0,    x0: -175, x1: -38.4 }, { z: 0,    x0: 22.2, x1: 175 },
      { z: 72,   x0: -175, x1: -22.5 }, { z: 72,   x0: 22.5, x1: 175 }
    ];
    crossSegments.forEach(seg => {
      const segW = seg.x1 - seg.x0;
      const road = new THREE.Mesh(new THREE.PlaneGeometry(segW, 11), crossMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set((seg.x0 + seg.x1) / 2, SY.ROAD_MAIN, seg.z);
      road.receiveShadow = true;
      scene.add(road);
    });

    // Passadeiras fotográficas de zebra + marcações das 4 faixas da Avenida da República
    const crossTex = loadImgTex(PBR_BASE + "road_marking_crossing.png", 6, 1, true);
    const zebraMat = new THREE.MeshBasicMaterial({ map: crossTex, transparent: true, opacity: 0.85, depthWrite: false });
    [-90, -50, -10, 26, 130, 188].forEach(zz => {
      const zMesh = new THREE.Mesh(new THREE.PlaneGeometry(20.5, 3.6), zebraMat);
      zMesh.rotation.x = -Math.PI / 2;
      zMesh.position.set(0, SY.ROAD_MARKINGS, zz);
      scene.add(zMesh);
    });

    const lineWhite = new THREE.MeshBasicMaterial({ color: 0xd9dee6 });
    const lineYellow = new THREE.MeshBasicMaterial({ color: 0xf2b705 });
    for (let z = -192; z <= 214; z += 9) {
      if (Math.abs(z - 72) < 25) continue;
      const mid = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 4.5), lineYellow);
      mid.rotation.x = -Math.PI / 2; mid.position.set(0, SY.ROAD_MARKINGS, z); scene.add(mid);
      [-5.5, 5.5].forEach(lx => {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 3.6), lineWhite);
        dash.rotation.x = -Math.PI / 2; dash.position.set(lx, SY.ROAD_MARKINGS, z); scene.add(dash);
      });
    }

    // Passeios em Calçada Portuguesa da Av. da República (z: -195 .. +215)
    const calcadaMat = makePBR(TEX_BASE + "calcada_lisbon.png", TEX_BASE + "calcada_lisbon_normal.png", 4, 105, { roughness: 0.88 });
    const kerbMat = new THREE.MeshStandardMaterial({ color: 0x7c7e85, roughness: 0.85 });
    [-1, 1].forEach(side => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(10.84, 0.17, 410), calcadaMat);
      sw.position.set(side * 16.58, SY.SIDEWALK_TOP - 0.085, 10); sw.receiveShadow = true; scene.add(sw);
      const kerb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.19, 410), kerbMat);
      kerb.position.set(side * 11.02, SY.KERB_TOP - 0.095, 10); scene.add(kerb);
    });

    // Árvores reais ao longo da Avenida da República
    const trunkMat = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 1, 3, { color: 0x5c4635, roughness: 0.95 });
    const leafMat = new THREE.MeshStandardMaterial({
      map: loadImgTex(PBR_BASE + "arbaro_tree_broad_leaved.png", 1, 1, true),
      transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.85
    });
    const placeTree = (tx, tz) => {
      const baseY = getTerrainBaseNoBridge(tz) + 0.16;
      const tg = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 3.6, 8), trunkMat);
      tr.position.y = 1.8; tg.add(tr);
      for (let a = 0; a < 3; a++) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), leafMat);
        pl.position.y = 4.6; pl.rotation.y = (a * Math.PI) / 3; tg.add(pl);
      }
      tg.position.set(tx, baseY, tz);
      scene.add(tg);
      addCollider(tx - 0.35, tx + 0.35, tz - 0.35, tz + 0.35, baseY, baseY + 4);
    };
    for (let z = -118; z <= 190; z += 22) {
      if (Math.abs(z - 72) < 26) continue;
      [-13.4, 13.4].forEach(tx => {
        if (tx > 0 && Math.abs(z + 17) < 12) return;
        if (tx < 0 && Math.abs(z + 63) < 12) return;
        if (tx > 0 && Math.abs(z + 102) < 12) return;
        placeTree(tx, z);
      });
    }

    // Praça Duque de Saldanha (z = 72) — Rotunda monumental com jardim, caminhos de pedra em cruz e monumento
    const rotAsphalt = new THREE.Mesh(new THREE.CylinderGeometry(23, 23, 0.055, 44), makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 6, 6));
    rotAsphalt.position.set(0, SY.ROTUNDA_TOP - 0.0275, 72); rotAsphalt.receiveShadow = true; scene.add(rotAsphalt);
    const rotIsland = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.2, 0.32, 36), makePBR(TEX_BASE + "calcada_lisbon.png", TEX_BASE + "calcada_lisbon_normal.png", 5, 5));
    rotIsland.position.set(0, SY.ROTUNDA_TOP + 0.16, 72); rotIsland.receiveShadow = true; scene.add(rotIsland);
    const rotGarden = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.6, 0.04, 32), new THREE.MeshStandardMaterial({ color: 0x2f3b28, roughness: 0.95 }));
    rotGarden.position.set(0, SY.ROTUNDA_TOP + 0.34, 72); rotGarden.receiveShadow = true; scene.add(rotGarden);
    const pathStone = makePBR(PBR_BASE + "Marble001_Color.jpg", PBR_BASE + "Marble001_Normal.jpg", 4, 1, { color: 0xc2b8a3, roughness: 0.72 });
    const crossA = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.05, 2.2), pathStone); crossA.position.set(0, SY.ROTUNDA_TOP + 0.355, 72); scene.add(crossA);
    const crossB = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 20.4), pathStone); crossB.position.set(0, SY.ROTUNDA_TOP + 0.355, 72); scene.add(crossB);
    addCollider(-10.5, 10.5, 61.5, 82.5, 0, 18);

    const marbleStone = makePBR(PBR_BASE + "Marble001_Color.jpg", PBR_BASE + "Marble001_Normal.jpg", 2, 4, { color: 0xe6e0d4, roughness: 0.55 });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.5, 9.5, 16), marbleStone);
    ped.position.set(0, 5.15, 72); scene.add(ped);
    const statue = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.9, 3.8, 12), new THREE.MeshStandardMaterial({ color: 0x3b4a42, metalness: 0.65, roughness: 0.35 }));
    statue.position.set(0, 11.82, 72); scene.add(statue);
    const rotLight = new THREE.PointLight(0xffb45c, 2.4, 52);
    rotLight.position.set(0, 10.5, 72); scene.add(rotLight);

    // ---------- 4. REDE RODOVIÁRIA CONTÍNUA INTER-BAIRROS (SEGUE O RELEVO EXATO SEM FISSURAS!) ----------
    const contRoadMat = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 1, 1, { roughness: 0.68, metalness: 0.12, color: 0xc4c9d0 });
    contRoadMat.polygonOffset = true;
    contRoadMat.polygonOffsetFactor = -1;
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xd9c27a, polygonOffset: true, polygonOffsetFactor: -2 });
    const roadP = [], roadN = [], roadU = [];
    const dashP = [], dashN = [], dashU = [];

    const addSlopedRoad = (pts, width, addDashes = true) => {
      const halfW = width * 0.5;
      const breaks = [200, 280, 560, 640];
      for (let s = 0; s < pts.length - 1; s++) {
        const ax = pts[s][0], az = pts[s][1], bx = pts[s + 1][0], bz = pts[s + 1][1];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.2) continue;
        const dx = (bx - ax) / len, dz = (bz - az) / len;
        const sx = -dz * halfW, sz = dx * halfW;

        // Coletar subdivisões exatas (inclui pontos de quebra de declive z = 200, 280, 560, 640!)
        const ts = [0, 1];
        const segSteps = Math.max(1, Math.ceil(len / 14));
        for (let k = 1; k < segSteps; k++) ts.push(k / segSteps);
        if (Math.abs(bz - az) > 0.01) {
          for (const br of breaks) {
            const t = (br - az) / (bz - az);
            if (t > 0.002 && t < 0.998) ts.push(t);
          }
        }
        ts.sort((u, v) => u - v);

        for (let k = 0; k < ts.length - 1; k++) {
          const t0 = ts[k], t1 = ts[k + 1];
          if (t1 - t0 < 0.001) continue;
          const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0;
          const x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
          const la = [x0 - sx, getTerrainBaseNoBridge(z0 - sz) + 0.048, z0 - sz];
          const ra = [x0 + sx, getTerrainBaseNoBridge(z0 + sz) + 0.048, z0 + sz];
          const rb = [x1 + sx, getTerrainBaseNoBridge(z1 + sz) + 0.048, z1 + sz];
          const lb = [x1 - sx, getTerrainBaseNoBridge(z1 - sz) + 0.048, z1 - sz];
          pushTri(roadP, roadN, roadU, la, lb, rb, 0.14);
          pushTri(roadP, roadN, roadU, la, rb, ra, 0.14);

          if (addDashes && (k % 2 === 0)) {
            const dsx = -dz * 0.12, dsz = dx * 0.12;
            const d0 = t0 + (t1 - t0) * 0.18, d1 = t0 + (t1 - t0) * 0.78;
            const mx0 = ax + (bx - ax) * d0, mz0 = az + (bz - az) * d0;
            const mx1 = ax + (bx - ax) * d1, mz1 = az + (bz - az) * d1;
            const dla = [mx0 - dsx, getTerrainBaseNoBridge(mz0) + 0.082, mz0 - dsz];
            const dra = [mx0 + dsx, getTerrainBaseNoBridge(mz0) + 0.082, mz0 + dsz];
            const drb = [mx1 + dsx, getTerrainBaseNoBridge(mz1) + 0.082, mz1 + dsz];
            const dlb = [mx1 - dsx, getTerrainBaseNoBridge(mz1) + 0.082, mz1 - dsz];
            pushTri(dashP, dashN, dashU, dla, dlb, drb, 0.5);
            pushTri(dashP, dashN, dashU, dla, drb, dra, 0.5);
          }
        }
      }
    };

    // Marginais contínuas Oeste & Este (sobem ao Bairro Alto +8m e descem ao Cais do Sodré!)
    addSlopedRoad([[-175, -200], [-175, 885]], 12.5, true);
    addSlopedRoad([[175, -200], [175, 885]], 12.5, true);
    // Av. Norte + Av. Transição Saldanha<->Bairro Alto + Av. Transição Bairro Alto<->Pink Street + Av. 24 de Julho
    addSlopedRoad([[-175, -200], [175, -200]], 12.0, true);
    addSlopedRoad([[-175, 225], [175, 225]], 13.0, true);
    addSlopedRoad([[-175, 620], [175, 620]], 13.0, true);
    addSlopedRoad([[-175, 885], [175, 885]], 13.5, true);
    // Ligações diretas aos portais reais OSM de Bairro Alto e Pink Street + acesso à Ponte 25 de Abril
    addSlopedRoad([[-15, 225], [-15, 296]], 10.5, true);
    addSlopedRoad([[67, 225], [67, 296]], 11.0, true);
    addSlopedRoad([[-17, 545], [-17, 695]], 11.0, true);
    addSlopedRoad([[-101, 545], [-101, 620]], 10.5, true);
    addSlopedRoad([[-19, 864], [-19, 888]], 10.5, false);
    addSlopedRoad([[10, 864], [10, 888]], 9.5, false);
    addSlopedRoad([[0, 882], [0, 898]], 12.0, false);
    // Portais laterais dos 3 bairros ligados às Marginais
    addSlopedRoad([[-175, 367], [-132, 367]], 9.5, false);
    addSlopedRoad([[112, 423], [175, 423]], 9.5, false);
    addSlopedRoad([[-175, 756], [-140, 756]], 9.5, false);
    addSlopedRoad([[140, 792], [175, 792]], 9.5, false);

    const contRoadGeo = new THREE.BufferGeometry();
    contRoadGeo.setAttribute("position", new THREE.Float32BufferAttribute(roadP, 3));
    contRoadGeo.setAttribute("normal", new THREE.Float32BufferAttribute(roadN, 3));
    contRoadGeo.setAttribute("uv", new THREE.Float32BufferAttribute(roadU, 2));
    const contRoadMesh = new THREE.Mesh(contRoadGeo, contRoadMat);
    contRoadMesh.receiveShadow = true;
    scene.add(contRoadMesh);

    const dashGeo = new THREE.BufferGeometry();
    dashGeo.setAttribute("position", new THREE.Float32BufferAttribute(dashP, 3));
    dashGeo.setAttribute("normal", new THREE.Float32BufferAttribute(dashN, 3));
    dashGeo.setAttribute("uv", new THREE.Float32BufferAttribute(dashU, 2));
    scene.add(new THREE.Mesh(dashGeo, dashMat));

    // Árvores ribeirinhas na Av. 24 de Julho / Cais do Sodré
    [-120, -76, -38, 64, 108].forEach(ax => placeTree(ax, 916));
  }

  // ---------- HERÓIS DO BAIRRO ALTO, PINK STREET & PONTE 25 DE ABRIL (ESTILIZADA SOBRE O TEJO) ----------
  function buildDistrictLandmarksAndBridge() {
    const extMatBA = makePBR(TEX_BASE + "facade_1.png", TEX_BASE + "facade_1_normal.png", 3, 2, { emissiveMap: TEX_BASE + "facade_1_emission.png", emissiveIntensity: 0.42 });
    const azulejo = makePBR(TEX_BASE + "azulejo_blue.png", TEX_BASE + "azulejo_blue_normal.png", 4, 2, { roughness: 0.42 });
    const woodDark = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 3, 2, { color: 0x4b2f1d, roughness: 0.58 });
    const floorWood = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 4, { color: 0x67462f, roughness: 0.62 });
    const stoneMat = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 4, 2, { color: 0x7e7a72, roughness: 0.88 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1d2028, metalness: 0.72, roughness: 0.36 });

    // 1. TASCA DE FADO «A TASCA DO BAIRRO» — BAIRRO ALTO (x = -54, z = 562, y = 8.0m — Interior Visitável!)
    const YBA = 8.0;
    makeBox(15.6, 0.20, 13.6, floorWood, -54, YBA + 0.10, 562, false);
    makeBox(16.2, 0.32, 14.2, extMatBA, -54, YBA + 4.26, 562, false, null, true);
    makeBox(16.2, 9.4, 14.2, extMatBA, -54, YBA + 9.14, 562, false, "Prédio Tasca do Bairro");
    makeBox(15.6, 4.0, 0.35, azulejo, -54, YBA + 2.1, 555.1, true, null, true);
    makeBox(0.35, 4.0, 13.8, azulejo, -61.8, YBA + 2.1, 562, true, null, true);
    makeBox(0.35, 4.0, 13.8, azulejo, -46.2, YBA + 2.1, 562, true, null, true);
    // Fachada Sul com porta aberta para a Rua de Transição do Bairro Alto
    makeBox(5.8, 4.0, 0.35, extMatBA, -59.0, YBA + 2.1, 568.9, true, null, true);
    makeBox(5.8, 4.0, 0.35, extMatBA, -49.0, YBA + 2.1, 568.9, true, null, true);
    makeBox(4.4, 1.15, 0.35, extMatBA, -54.0, YBA + 3.55, 568.9, false, null, true);
    makeBox(5.2, 0.65, 0.24, new THREE.MeshBasicMaterial({ color: 0xf59e0b }), -54.0, YBA + 3.85, 569.2, false, "Néon Tasca de Fado");
    makeBox(8.2, 1.12, 1.0, woodDark, -54.0, YBA + 0.72, 558.2, true, "Balcão Tasca de Fado");
    // 3 mesas com velas quentes de fado
    [-58.0, -54.0, -50.0].forEach(mx => {
      makeBox(1.15, 0.76, 1.15, woodDark, mx, YBA + 0.56, 563.5, true);
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0xfff5dc, emissive: 0xffb347, emissiveIntensity: 1.0 }));
      candle.position.set(mx, YBA + 1.06, 563.5); scene.add(candle);
    });
    const fadoLight = new THREE.PointLight(0xffaa50, 1.9, 15, 1.8);
    fadoLight.position.set(-54, YBA + 3.4, 562); scene.add(fadoLight);

    // Miradouro do Bairro Alto (x = 58, z = 562, y = 8.0m — vista elevada sobre Pink Street & Ponte 25 de Abril!)
    makeBox(18, 0.14, 10, stoneMat, 58, YBA + 0.07, 562, false, "Miradouro Bairro Alto");
    makeBox(18, 1.05, 0.18, ironMat, 58, YBA + 0.60, 566.9, true);
    [-4.5, 4.5].forEach(bx => {
      makeBox(2.4, 0.48, 0.62, woodDark, 58 + bx, YBA + 0.36, 564.2, true, "Banco Miradouro");
    });
    const mirLight = new THREE.PointLight(0xffb562, 1.8, 22, 1.6);
    mirLight.position.set(58, YBA + 5.5, 562); scene.add(mirLight);

    // 2. ARCOS DE GUARDA-CHUVAS & GRINALDAS LUMINOSAS EXATAMENTE SOBRE A PINK STREET (Rua Nova do Carvalho!)
    const umbColors = [0xec4899, 0xf59e0b, 0x38bdf8, 0xef4444, 0xa855f7, 0x22c55e, 0xf472b6, 0xfacc15];
    const umbMats = umbColors.map(col => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.28, roughness: 0.52, side: THREE.DoubleSide }));
    const umbGeo = new THREE.ConeGeometry(0.88, 0.34, 10, 1, true);
    const bulbWarm = new THREE.MeshBasicMaterial({ color: 0xffd28e });
    const bulbPink = new THREE.MeshBasicMaterial({ color: 0xff70b8 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x1e1b24 });
    const pinkSegs = [
      { ax: -70, az: 752, bx: 10, bz: 787, count: 10 },
      { ax: 18,  az: 787, bx: 58, bz: 776, count: 5 }
    ];
    let uIdx = 0;
    pinkSegs.forEach(seg => {
      const dx = seg.bx - seg.ax, dz = seg.bz - seg.az;
      const len = Math.hypot(dx, dz) || 1;
      const px = -dz / len, pz = dx / len; // perpendicular à rua
      const segYaw = Math.atan2(dx, dz);
      for (let i = 0; i < seg.count; i++) {
        const t = (i + 0.5) / seg.count;
        const cx = seg.ax + dx * t;
        const cz = seg.az + dz * t;
        // Cabo transversal ligando os dois lados das fachadas sobre a rua
        const wire = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.04, 0.04), wireMat);
        wire.position.set(cx, 5.15, cz);
        wire.rotation.y = segYaw;
        scene.add(wire);
        for (let j = -1; j <= 1; j++) {
          const ux = cx + px * (j * 1.45);
          const uz = cz + pz * (j * 1.45);
          const umb = new THREE.Mesh(umbGeo, umbMats[(uIdx * 3 + j + 4) % umbMats.length]);
          umb.position.set(ux, 5.05 + ((uIdx + j) % 2) * 0.22, uz);
          scene.add(umb);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), (uIdx + j) % 2 === 0 ? bulbPink : bulbWarm);
          bulb.position.set(ux, 4.78, uz);
          scene.add(bulb);
        }
        if (uIdx % 3 === 1) {
          const pl = new THREE.PointLight(uIdx % 2 === 0 ? 0xff6bb5 : 0xffb35c, 2.1, 26, 1.5);
          pl.position.set(cx, 4.8, cz);
          scene.add(pl);
        }
        uIdx++;
      }
    });

    // 3. DISCOTECA «CLUBE PINK STREET» (x = 37, z = 906, y = 0.0m — Interior Visitável + Palco DJ [E]!)
    const darkClub = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 3, 2, { color: 0x1b1524, roughness: 0.85 });
    const extPS = makePBR(TEX_BASE + "facade_3.png", TEX_BASE + "facade_3_normal.png", 3, 2, { color: 0x5c3c52, emissiveMap: TEX_BASE + "facade_3_emission.png", emissiveIntensity: 0.48 });
    makeBox(20.4, 0.18, 18.4, new THREE.MeshStandardMaterial({ color: 0x16121d, roughness: 0.38 }), 37, 0.11, 906, false);
    makeBox(21.2, 0.34, 19.2, darkClub, 37, 5.18, 906, false, null, true);
    makeBox(21.2, 10.5, 19.2, extPS, 37, 10.62, 906, false, "Prédio Clube Pink Street");
    makeBox(20.4, 4.9, 0.4, darkClub, 37, 2.48, 915.4, true, null, true);
    makeBox(0.4, 4.9, 19.0, darkClub, 47.4, 2.48, 906, true, null, true);
    makeBox(0.4, 4.9, 19.0, darkClub, 26.6, 2.48, 906, true, null, true);
    // Fachada Norte virada para a Av. 24 de Julho (porta aberta de 4m centrada em x = 37, z = 896.6)
    makeBox(8.4, 4.9, 0.4, extPS, 30.8, 2.48, 896.6, true, null, true);
    makeBox(8.4, 4.9, 0.4, extPS, 43.2, 2.48, 896.6, true, null, true);
    makeBox(4.4, 1.35, 0.4, extPS, 37.0, 4.25, 896.6, false, null, true);
    makeBox(6.8, 0.80, 0.26, new THREE.MeshBasicMaterial({ color: 0xec4899 }), 37.0, 4.15, 896.2, false, "Néon Clube Pink Street");
    const psEntL = new THREE.PointLight(0xec4899, 2.4, 22, 1.8); psEntL.position.set(37, 3.8, 894.5); scene.add(psEntL);

    // Pista de dança + Palco DJ Pink Street (interativo [E]!)
    makeBox(4.8, 0.42, 9.6, new THREE.MeshStandardMaterial({ color: 0x1c1424, roughness: 0.48 }), 44.2, 0.41, 906, false, "Palco DJ Pink Street");
    makeBox(1.0, 1.08, 3.2, new THREE.MeshStandardMaterial({ color: 0x0d0e14, emissive: 0xec4899, emissiveIntensity: 0.72 }), 42.6, 1.16, 906, true, "Mesa DJ Pink Street");
    makeBox(1.0, 1.12, 7.6, woodDark, 28.6, 0.76, 906, true, "Balcão Clube Pink Street");
    createRedObjectArrow(41.5, 2.55, 906.0);
    createSignifierRing(41.5, 0.25, 906.0, 0xec4899, 0.95);
    [0xec4899, 0x38bdf8].forEach((col, i) => {
      const pl = new THREE.PointLight(col, 2.2, 19, 1.8);
      pl.position.set(34 + i * 5.2, 4.5, 906);
      scene.add(pl);
      clubSpotlights.push(pl);
    });

    // 4. PONTE 25 DE ABRIL ESTILIZADA SOBRE O RIO TEJO (x = 0, z = 895..1185)
    const bridgeRed = new THREE.MeshStandardMaterial({ color: 0x7d231d, metalness: 0.58, roughness: 0.44 });
    const bridgeDeckAsph = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 2, 18, { roughness: 0.66, color: 0xbcc2cc });
    const bridgeWalkMat = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 2, 18, { color: 0x7f828a, roughness: 0.85 });

    const buildBridgeRamp = (zStart, zEnd, yStart, yEnd) => {
      const len = Math.hypot(zEnd - zStart, yEnd - yStart);
      const midZ = (zStart + zEnd) * 0.5, midY = (yStart + yEnd) * 0.5;
      const pitch = Math.atan2(yEnd - yStart, zEnd - zStart);
      const grp = new THREE.Group();
      grp.position.set(0, midY, midZ);
      grp.rotation.x = -pitch;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.55, len + 0.4), bridgeRed);
      deck.position.y = -0.28; grp.add(deck);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(10.8, len + 0.2), bridgeDeckAsph);
      road.rotation.x = -Math.PI / 2; road.position.y = 0.04; grp.add(road);
      [-6.35, 6.35].forEach(rx => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.15, len + 0.2), bridgeRed);
        rail.position.set(rx, 0.58, 0); grp.add(rail);
      });
      scene.add(grp);
    };
    buildBridgeRamp(895, 940, 0.0, 8.2);
    buildBridgeRamp(1090, 1135, 8.2, 0.0);

    // Tabuleiro Principal sobre o Rio Tejo (z = 940..1090, y = 8.2m)
    const spanLen = 150.4;
    const deckGird = new THREE.Mesh(new THREE.BoxGeometry(13.8, 1.35, spanLen), bridgeRed);
    deckGird.position.set(0, 7.52, 1015); scene.add(deckGird);
    const deckRoad = new THREE.Mesh(new THREE.PlaneGeometry(10.8, spanLen), bridgeDeckAsph);
    deckRoad.rotation.x = -Math.PI / 2; deckRoad.position.set(0, 8.24, 1015); deckRoad.receiveShadow = true; scene.add(deckRoad);
    [-6.1, 6.1].forEach(wx => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, spanLen), bridgeWalkMat);
      sw.position.set(wx, 8.28, 1015); scene.add(sw);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.18, spanLen), bridgeRed);
      rail.position.set(wx > 0 ? 6.65 : -6.65, 8.85, 1015); scene.add(rail);
    });
    // Faixa central amarela no tabuleiro
    const bLine = new THREE.Mesh(new THREE.PlaneGeometry(0.26, spanLen - 4), new THREE.MeshBasicMaterial({ color: 0xf2b705 }));
    bLine.rotation.x = -Math.PI / 2; bLine.position.set(0, 8.27, 1015); scene.add(bLine);

    // 2 Torres Monumentais Vermelhas da Ponte 25 de Abril (z = 965 e z = 1065)
    [965, 1065].forEach(tz => {
      [-7.2, 7.2].forEach(tx => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.75, 44.0, 1.85), bridgeRed);
        leg.position.set(tx, 17.5, tz); scene.add(leg);
      });
      // 3 travessas horizontais características + travessas em X
      [15.5, 27.0, 38.2].forEach(ty => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.45, 1.45), bridgeRed);
        bar.position.set(0, ty, tz); scene.add(bar);
      });
      // Base de betão dentro da água do Tejo
      const pier = new THREE.Mesh(new THREE.BoxGeometry(18.5, 6.0, 6.5), stoneMat);
      pier.position.set(0, -1.6, tz); scene.add(pier);
    });

    // Cabos parabólicos de suspensão ancorados suavemente ao tabuleiro + pendurais verticais
    const cableY = (z) => {
      if (z < 965) {
        const t = Math.max(0, Math.min(1, (z - 938) / 27));
        return 8.6 + 29.8 * Math.pow(t, 1.35);
      }
      if (z > 1065) {
        const t = Math.max(0, Math.min(1, (1092 - z) / 27));
        return 8.6 + 29.8 * Math.pow(t, 1.35);
      }
      return 14.5 + 23.9 * Math.pow((z - 1015) / 50, 2.0);
    };
    const addBridgeBeam = (ax, ay, az, bx, by, bz, r) => {
      const vA = new THREE.Vector3(ax, ay, az), vB = new THREE.Vector3(bx, by, bz);
      const len = vA.distanceTo(vB);
      if (len < 0.1) return;
      const m = new THREE.Mesh(new THREE.BoxGeometry(r, r, len), bridgeRed);
      m.position.copy(vA).add(vB).multiplyScalar(0.5);
      m.lookAt(vB);
      scene.add(m);
    };
    for (const side of [-7.1, 7.1]) {
      for (let z = 938; z < 1092; z += 7) {
        const zNext = Math.min(1092, z + 7);
        addBridgeBeam(side, cableY(z), z, side, cableY(zNext), zNext, 0.34);
        if (z >= 942 && z <= 1088) {
          const cy = cableY(z);
          const hDrop = cy - 8.2;
          if (hDrop > 0.6) {
            const susp = new THREE.Mesh(new THREE.BoxGeometry(0.11, hDrop, 0.11), bridgeRed);
            susp.position.set(side, 8.2 + hDrop * 0.5, z);
            scene.add(susp);
          }
        }
      }
    }

    // Candeeiros de vapor de sódio ao longo da Ponte 25 de Abril
    const brBulbMat = new THREE.MeshBasicMaterial({ color: 0xffd594 });
    const brHaloMat = new THREE.SpriteMaterial({ map: getDiffuseHaloTex(), color: 0xffb866, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending });
    for (let z = 948; z <= 1082; z += 26) {
      [-6.3, 6.3].forEach(lx => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 6), ironMat);
        p.position.set(lx, 10.3, z); scene.add(p);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), brBulbMat);
        b.position.set(lx, 12.4, z); scene.add(b);
        const h = new THREE.Sprite(brHaloMat);
        h.position.set(lx, 12.4, z); h.scale.set(2.8, 2.8, 1); scene.add(h);
      });
      if (z === 974 || z === 1026 || z === 1078) {
        const pl = new THREE.PointLight(0xffb566, 1.8, 36, 1.5);
        pl.position.set(0, 12.2, z); scene.add(pl);
      }
    }

    // Cais / Miradouro da Margem Sul (Almada, z = 1135..1187, y = 0.0m)
    const southLand = makePBR(TEX_BASE + "calcada_lisbon.png", TEX_BASE + "calcada_lisbon_normal.png", 18, 8, { roughness: 0.9, color: 0xa6a8ae });
    makeBox(150, 5.2, 52, southLand, 0, -2.6, 1161, false, "Margem Sul Tejo");
    makeBox(150, 0.75, 0.65, stoneMat, 0, 0.37, 1186.6, true);
    makeBox(0.65, 0.75, 52, stoneMat, -74.6, 0.37, 1161, true);
    makeBox(0.65, 0.75, 52, stoneMat, 74.6, 0.37, 1161, true);
    [-28, 28].forEach(sx => {
      makeBox(2.4, 0.48, 0.62, woodDark, sx, 0.24, 1142, true);
      const sl = new THREE.PointLight(0xffb566, 1.6, 26, 1.5);
      sl.position.set(sx, 5.8, 1146); scene.add(sl);
    });
  }

  // ---------- CARREGAMENTO UNIFICADO OSM DOS 3 BAIRROS DA HISTÓRIA (SALDANHA · BAIRRO ALTO · PINK STREET) ----------
  async function loadLisboaHistoriaOSM() {
    try {
      const res = await fetch("../assets/maps/lisboa_historia_osm.json?v=1");
      if (!res.ok) return;
      const data = await res.json();

      const facadeMats = [0, 1, 2, 3].map(st =>
        makePBR(TEX_BASE + `facade_${st}.png`, TEX_BASE + `facade_${st}_normal.png`, 0.14, 0.14, {
          emissiveMap: TEX_BASE + `facade_${st}_emission.png`, emissiveColor: 0xffc876, emissiveIntensity: 0.78
        })
      );
      const roofMat = makePBR(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 0.22, 0.22, { roughness: 0.9 });

      const SL = window.SurfaceLayers;
      const SECTOR_SIZE = 95;
      const sectorBuckets = new Map();
      const getBucket = (bx, bz) => {
        const sx = Math.floor(bx / SECTOR_SIZE), sz = Math.floor(bz / SECTOR_SIZE);
        const key = `${sx},${sz}`;
        let bk = sectorBuckets.get(key);
        if (!bk) {
          bk = {
            cx: (sx + 0.5) * SECTOR_SIZE,
            cz: (sz + 0.5) * SECTOR_SIZE,
            walls: [[], [], [], []],
            roofs: []
          };
          sectorBuckets.set(key, bk);
        }
        return bk;
      };

      // Separar geometria ExtrudeGeometry (non-indexed) em triângulos de telhado (group 0) vs fachadas (group 1)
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

      for (const b of data.buildings || []) {
        const ring = b.r || b.ring;
        if (!ring || ring.length < 3) continue;
        let minX = 999, maxX = -999, minZ = 999, maxZ = -999;
        for (const pt of ring) {
          if (pt[0] < minX) minX = pt[0]; if (pt[0] > maxX) maxX = pt[0];
          if (pt[1] < minZ) minZ = pt[1]; if (pt[1] > maxZ) maxZ = pt[1];
        }
        const x0 = b.x + minX, x1 = b.x + maxX, z0 = b.z + minZ, z1 = b.z + maxZ;
        // Verificar reserva de ruas/heróis (para Saldanha, reservas apertadas; em Bairro Alto/Pink Street mantém a malha densa intacta!)
        const margin = b.d === "saldanha" ? 0.65 : 0.25;
        if (SL && !SL.isFootprintClear(x0, x1, z0, z1, margin)) continue;

        const shape = new THREE.Shape();
        ring.forEach((pt, idx) => idx === 0 ? shape.moveTo(pt[0], -pt[1]) : shape.lineTo(pt[0], -pt[1]));
        shape.closePath();

        const groundY = getTerrainBaseNoBridge(b.z);
        const baseY = groundY - 0.14;
        const height = Math.max(7.5, Math.min(46, b.h || 12)) + 0.16;
        const geom = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
        geom.rotateX(-Math.PI / 2);
        geom.translate(b.x, baseY, b.z);

        const bk = getBucket(b.x, b.z);
        const st = (b.s !== undefined ? b.s : (b.style || 0)) % 4;
        splitExtrudeInto(geom, bk.walls[st], bk.roofs);

        if (SL && b.d === "saldanha") SL.addReservedFootprint(x0, x1, z0, z1, "OSM");
        addCollider(x0, x1, z0, z1, groundY - 1, groundY + height);
      }

      // Fundir cada setor em no máximo 5 meshes (ultra-rápido a 60 FPS + Distance Culling + Raycast seletivo!)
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

      // Superfícies OSM reais de pavimento: RUA ROSA (Pink Street!) + Asfalto Bairro Alto & Pink Street
      // Garante winding CCW voltado para +Y em CADA triângulo para iluminação PBR 100% correta!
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
          // Em Y-up (right-handed), cross((p1-p0), (p2-p0)).y = (z1-z0)*(x2-x0) - (x1-x0)*(z2-z0) deve ser > 0!
          const ny = (z1 - z0) * (x2 - x0) - (x1 - x0) * (z2 - z0);
          if (ny < 0) {
            const tx = x1, tz = z1; x1 = x2; z1 = z2; x2 = tx; z2 = tz;
          }
          const verts = [[x0, z0], [x1, z1], [x2, z2]];
          for (let k = 0; k < 3; k++) {
            const wx = verts[k][0], wz = verts[k][1];
            const wy = getTerrainBaseNoBridge(wz) + yOff;
            const vi = t * 3 + k;
            positions[vi * 3] = wx; positions[vi * 3 + 1] = wy; positions[vi * 3 + 2] = wz;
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
        color: 0xf092b8, roughness: 0.72, metalness: 0.08
      });
      pinkPavingMat.emissive = new THREE.Color(0x521833);
      pinkPavingMat.emissiveIntensity = 0.42;
      pinkPavingMat.polygonOffset = true; pinkPavingMat.polygonOffsetFactor = -2;
      buildFlatTriSurface(data.pinkTris, 0.072, pinkPavingMat, 0.28);

      const osmAsphMat = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 1, 1, {
        roughness: 0.70, metalness: 0.12, color: 0xbec3cb
      });
      osmAsphMat.polygonOffset = true; osmAsphMat.polygonOffsetFactor = -1;
      buildFlatTriSurface(data.baAsphaltTris, 0.052, osmAsphMat, 0.18);
      buildFlatTriSurface(data.psAsphaltTris, 0.052, osmAsphMat, 0.18);

      // Estabelecimentos reais OSM do Bairro Alto & Pink Street (toldos a altura real 3,15m + letreiro discreto)
      const awningBA = new THREE.MeshStandardMaterial({ color: 0x5c2026, roughness: 0.85 });
      const awningPS = new THREE.MeshStandardMaterial({ color: 0x6b1f48, roughness: 0.82 });
      const neonWarm = new THREE.MeshBasicMaterial({ color: 0xffa64d });
      const neonPink = new THREE.MeshBasicMaterial({ color: 0xec4899 });
      const signBackMat = new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.65 });
      (data.venues || []).slice(0, 26).forEach(v => {
        const gy = getTerrainBaseNoBridge(v.z);
        const vg = new THREE.Group();
        const isPS = v.d === "pink_street";
        const awn = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.10, 0.72), isPS ? awningPS : awningBA);
        awn.position.set(0, 3.15, 0.28); vg.add(awn);
        const board = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.36, 0.10), signBackMat);
        board.position.set(0, 3.46, 0.08); vg.add(board);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.05, 0.12), isPS ? neonPink : neonWarm);
        bar.position.set(0, 3.66, 0.08); vg.add(bar);
        vg.position.set(v.x, gy, v.z);
        vg.rotation.y = v.y || 0;
        scene.add(vg);
        osmBuildingMeshes.push(vg);
      });

      // Candeeiros de vapor de sódio com luz volumétrica difusa ao longo de toda a península!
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
        const gy = getTerrainBaseNoBridge(lz);
        const g = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 7.0, 8), poleMat);
        pole.position.y = 3.5; g.add(pole);
        const bx = armDirX * 1.5;
        if (armDirX !== 0) {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.1), poleMat);
          arm.position.set(armDirX * 0.8, 6.85, 0); g.add(arm);
        }
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 8), bulbMat);
        bulb.position.set(bx, 6.72, 0); g.add(bulb);
        const halo = new THREE.Sprite(lampHaloMat);
        halo.position.set(bx, 6.70, 0); halo.scale.set(2.8, 2.8, 1); g.add(halo);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(3.8, 6.6, 16, 1, true), beamMat);
        cone.position.set(bx, 3.40, 0); g.add(cone);
        const pool = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), lampPoolMat);
        pool.rotation.x = -Math.PI / 2; pool.position.set(bx, 0.19, 0); g.add(pool);
        if (withPointLight) {
          const pl = new THREE.PointLight(0xffb566, 1.45, 42, 1.55);
          pl.position.set(bx, 6.3, 0); g.add(pl);
        }
        g.position.set(lx, gy, lz);
        scene.add(g);
        if (lz < 120) registerEditable(g, `Candeeiro Sódio ${idx + 1}`, "luz", "#ffa445");
        else osmBuildingMeshes.push(g);
        idx++;
      };

      // Candeeiros na Avenida da República (Saldanha)
      for (let z = -125; z <= 205; z += 24) {
        if (Math.abs(z - 72) < 22) continue;
        [-12.2, 12.2].forEach(lx => addStreetLamp(lx, z, lx < 0 ? 1 : -1, idx % 4 === 0));
      }
      // Candeeiros nas ligações Saldanha<->Bairro Alto<->Pink Street & Av. 24 de Julho (NUNCA bloquear rampa da Ponte em x=0!)
      for (let x = -150; x <= 150; x += 50) {
        addStreetLamp(x, 217, 0, Math.abs(x) === 50);
        addStreetLamp(x, 612, 0, Math.abs(x) === 50);
        if (Math.abs(x) > 14) addStreetLamp(x, 894, 0, Math.abs(x) === 50);
      }
      // 2 candeeiros flanqueando a entrada da Ponte 25 de Abril (nos passeios laterais x = ±12m!)
      addStreetLamp(-12.5, 894, 1, true);
      addStreetLamp(12.5, 894, -1, true);
      // Candeeiros reais OSM do Bairro Alto & Pink Street
      (data.lamps || []).forEach((lp, li) => {
        addStreetLamp(lp[0], lp[1], 0, li % 5 === 0);
      });
    } catch (err) {
      console.warn("OSM Lisboa aviso:", err);
    }
  }

  // ---------- HERÓI 1: PRÉDIO SALDANHA + 1.º DIREITO T7 (ACABAMENTO DE INTERIOR REALISTA!) ----------
  function buildPredioSaldanha() {
    const extMat = makePBR(TEX_BASE + "facade_0.png", TEX_BASE + "facade_0_normal.png", 4, 4, { emissiveMap: TEX_BASE + "facade_0_emission.png", emissiveIntensity: 0.48 });
    const wallMat = makePBR(TEX_BASE + "plaster_plain.png", TEX_BASE + "plaster_plain_normal.png", 3, 2, { color: 0xd8d1c4, roughness: 0.9 });
    const woodReal = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 2, 2, { color: 0x7a5436, roughness: 0.56 });
    const parquet = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 5, 7, { color: 0x9b7048, roughness: 0.48 });
    const darkTrim = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 1, 1, { color: 0x3b2416, roughness: 0.52 });
    const marbleMat = makePBR(PBR_BASE + "Marble001_Color.jpg", PBR_BASE + "Marble001_Normal.jpg", 4, 3, { roughness: 0.35 });
    const kitchenTile = makePBR(PBR_BASE + "Tiles036_Color.jpg", PBR_BASE + "Tiles036_Normal.jpg", 4, 4, { color: 0xd6cab8, roughness: 0.55 });
    const azulejo = makePBR(TEX_BASE + "azulejo_blue.png", TEX_BASE + "azulejo_blue_normal.png", 4, 3, { roughness: 0.38 });
    const glassDoorMat = new THREE.MeshStandardMaterial({ map: createLisbonGlassDoorTexture(), roughness: 0.42 });

    // Andares superiores fechados (y = 8.26 até 21.66) + telhado terracota (ZERO sobreposição com teto 8.00..8.24!)
    makeBox(16.4, 13.4, 34.4, extMat, -30.0, 14.96, 7.0, false, "Prédio Saldanha (Pisos 2-4)");
    makeBox(16.8, 0.8, 34.8, makePBR(PBR_BASE + "RoofingTiles003_Color.jpg", PBR_BASE + "RoofingTiles003_Normal.jpg", 5, 8), -30.0, 22.08, 7.0, false);

    // R/C fechado fora da caixa de escadas — termina em y = 3.96 (24 cm abaixo do chão taco 4.20 do 1.º Direito!)
    makeBox(15.76, 3.94, 19.4, extMat, -30.0, 1.99, 14.0, true, null, true);
    makeBox(15.76, 4.14, 5.8, extMat, -30.0, 2.09, -7.25, true, null, true);

    // Átrio R/C em Mármore Real (y: 0.02..0.18, contido nas paredes, sem invadir passeio x >= -22.0!)
    makeBox(11.6, 0.16, 8.0, marbleMat, -28.0, 0.10, 0, false);
    makeBox(0.35, 7.96, 8.0, wallMat, -34.0, 4.00, 0, true, null, true);
    makeBox(11.6, 4.14, 0.3, wallMat, -28.0, 2.09, -4.15, true, null, true);
    makeBox(11.6, 4.14, 0.3, wallMat, -28.0, 2.09, 4.15, true, null, true);
    makeBox(1.2, 2.35, 0.14, darkTrim, -25.5, 1.28, -3.92, false);
    makeBox(1.2, 2.35, 0.14, darkTrim, -25.5, 1.28, 3.92, false);
    makeBox(0.35, 4.14, 2.6, extMat, -22.02, 2.09, -2.9, true, null, true);
    makeBox(0.35, 4.14, 2.6, extMat, -22.02, 2.09, 2.9, true, null, true);
    makeBox(0.35, 1.16, 3.2, extMat, -22.02, 3.58, 0, false, null, true);
    const lobbyLight = new THREE.PointLight(0xffcb80, 1.35, 11, 2);
    lobbyLight.position.set(-24.2, 3.5, 0); scene.add(lobbyLight);

    // Elevador Central (-28, y, 0) no olho da Escada em Caracol
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x261d17, metalness: 0.65, roughness: 0.38 });
    [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]].forEach(([dx, dz]) => {
      makeBox(0.14, 8.4, 0.14, ironMat, -28.0 + dx, 4.2, dz, false);
    });
    elevatorCabin = new THREE.Group();
    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 2.1), parquet); cabFloor.position.y = 0.07; elevatorCabin.add(cabFloor);
    const cabCeil = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 2.1), darkTrim); cabCeil.position.y = 2.65; elevatorCabin.add(cabCeil);
    const cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.55, 2.1), woodReal); cabBack.position.set(-1.0, 1.35, 0); elevatorCabin.add(cabBack);
    const cabL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.55, 0.1), woodReal); cabL.position.set(0, 1.35, -1.0); elevatorCabin.add(cabL);
    const cabR = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.55, 0.1), woodReal); cabR.position.set(0, 1.35, 1.0); elevatorCabin.add(cabR);
    const cabLight = new THREE.PointLight(0xffd796, 1.1, 6, 2); cabLight.position.set(0, 2.35, 0); elevatorCabin.add(cabLight);
    elevatorCabin.position.set(-28.0, state.elevatorY, 0);
    scene.add(elevatorCabin);

    // Escada em Caracol de madeira a envolver o elevador central
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      const ang = Math.PI * 0.16 + t * Math.PI * 1.68;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 0.72), woodReal);
      tread.position.set(-28.0 + Math.cos(ang) * 2.65, t * 4.15, Math.sin(ang) * 2.65);
      tread.rotation.y = -ang;
      tread.receiveShadow = true;
      scene.add(tread);
    }

    // Patamar do 1.º Andar (termina em z = 3.62, sem sobrepor o chão do 1.º Direito que começa em z = 3.65!)
    makeBox(3.25, 0.2, 7.6, parquet, -23.88, 4.10, -0.18, false);
    makeBox(1.2, 2.4, 0.16, darkTrim, -23.8, 5.42, -3.95, true);
    makeBox(0.3, 3.78, 7.6, wallMat, -22.1, 6.10, -0.18, true, null, true);
    const landLight = new THREE.PointLight(0xffcf8b, 1.1, 9, 2);
    landLight.position.set(-23.8, 7.4, 0); scene.add(landLight);

    // =========================================================================
    // 1.º DIREITO — APARTAMENTO T7 (y = 4.2 até 8.0, pé-direito alto 3.8m!)
    // =========================================================================
    const Y0 = 4.2;
    const H = 3.8;
    makeBox(15.5, 0.22, 20.1, parquet, -30.0, Y0 - 0.11, 13.70, false);
    makeBox(15.8, 0.24, 20.2, wallMat, -30.0, Y0 + H + 0.12, 13.75, false, null, true);

    // 4 Paredes Exteriores (cantos limpos sem sobreposição!) + Janela panorâmica na Sala
    makeBox(0.32, 1.0, 20.2, wallMat, -22.1, Y0 + 0.5, 13.75, true, null, true);
    makeBox(0.32, 1.0, 20.2, wallMat, -22.1, Y0 + 3.3, 13.75, false, null, true);
    makeBox(0.32, 1.8, 1.95, wallMat, -22.1, Y0 + 1.9, 4.62, true, null, true);
    makeBox(0.32, 1.8, 14.35, wallMat, -22.1, Y0 + 1.9, 16.68, true, null, true);
    // Caixilho de madeira + vidro da janela panorâmica da Sala
    makeBox(0.16, 0.1, 3.9, darkTrim, -22.1, Y0 + 1.02, 7.55, false);
    makeBox(0.16, 0.1, 3.9, darkTrim, -22.1, Y0 + 2.8, 7.55, false);
    makeBox(0.16, 1.8, 0.08, darkTrim, -22.1, Y0 + 1.9, 7.55, false);
    makeBox(0.04, 1.75, 3.85, new THREE.MeshStandardMaterial({ color: 0x8bb9d9, transparent: true, opacity: 0.22, roughness: 0.1 }), -22.1, Y0 + 1.9, 7.55, false);

    makeBox(0.32, H, 20.2, wallMat, -37.9, Y0 + H / 2, 13.75, true, null, true);
    makeBox(15.46, H, 0.32, wallMat, -30.0, Y0 + H / 2, 23.9, true, null, true);
    makeBox(11.9, H, 0.32, wallMat, -31.78, Y0 + H / 2, 3.8, true, null, true);
    makeBox(1.3, H, 0.32, wallMat, -22.92, Y0 + H / 2, 3.8, true, null, true);

    // Divisória Corredor Estreito + Rodapés de madeira escura + Portas brancas com vidro martelado abertas
    makeBox(0.22, H, 2.0, wallMat, -28.0, Y0 + H / 2, 4.9, true, null, true);
    makeBox(0.22, H, 5.4, wallMat, -28.0, Y0 + H / 2, 10.1, true, null, true);
    makeBox(0.22, H, 4.0, wallMat, -28.0, Y0 + H / 2, 16.4, true, null, true);
    makeBox(0.22, H, 3.8, wallMat, -28.0, Y0 + H / 2, 21.9, true, null, true);
    // Folhas abertas de portas brancas de vidro fosco (inspiradas nas fotos reais!)
    [6.0, 12.9, 18.5].forEach(dz => {
      makeBox(0.95, 2.25, 0.06, glassDoorMat, -27.5, Y0 + 1.12, dz - 0.08, false);
      makeBox(0.28, 0.12, 1.65, darkTrim, -28.0, Y0 + 2.3, dz + 0.72, false); // Verga de madeira
    });

    makeBox(5.9, H, 0.22, wallMat, -25.05, Y0 + H / 2, 12.5, true, null, true);
    makeBox(5.9, H, 0.22, wallMat, -25.05, Y0 + H / 2, 18.0, true, null, true);
    // Rodapé contínuo da Sala (dá profundidade imediata contra o taco!)
    makeBox(0.06, 0.16, 8.6, darkTrim, -27.85, Y0 + 0.08, 8.15, false);
    makeBox(5.7, 0.16, 0.06, darkTrim, -25.1, Y0 + 0.08, 12.35, false);

    // 2 Lustres de Cristal vintage no corredor
    [7.8, 16.5].forEach(cz => {
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 1),
        new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffc66e, emissiveIntensity: 0.9, roughness: 0.2 })
      );
      crystal.position.set(-29.2, Y0 + 3.3, cz); scene.add(crystal);
      const pl = new THREE.PointLight(0xffcf88, 1.05, 8.5, 2);
      pl.position.set(-29.2, Y0 + 3.1, cz); scene.add(pl);
    });

    // --- SALA DE ESTAR + PIANO (COM TEXTURAS PBR DE TECIDO E TAPETE PERSA REAL!) ---
    const rugMat = new THREE.MeshStandardMaterial({
      map: createPersianRugTexture(),
      normalMap: loadImgTex(PBR_BASE + "Fabric032_Normal.jpg", 3, 4, false),
      roughness: 0.94
    });
    makeBox(3.6, 0.03, 4.6, rugMat, -25.3, Y0 + 0.02, 7.6, false, "Tapete Persa Sala");

    // Sofá de verga/madeira real com almofadas de tecido verde-floresta (Fabric023!)
    const greenFabric = makePBR(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 3, 2, { color: 0x2d6644, roughness: 0.88 });
    const sofaGroup = new THREE.Group();
    const sBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.38, 0.88), woodReal); sBase.position.set(0, 0.19, 0); sofaGroup.add(sBase);
    // 3 almofadas de assento separadas + 3 almofadas de encosto + braços em madeira!
    [-0.68, 0, 0.68].forEach(ax => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.18, 0.72), greenFabric); seat.position.set(ax, 0.45, 0.05); sofaGroup.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.52, 0.2), greenFabric); back.position.set(ax, 0.76, -0.28); back.rotation.x = -0.14; sofaGroup.add(back);
    });
    [-1.08, 1.08].forEach(ax => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.88), woodReal); arm.position.set(ax, 0.46, 0); sofaGroup.add(arm);
    });
    sofaGroup.position.set(-25.2, Y0, 4.95);
    scene.add(sofaGroup);
    addCollider(-26.4, -24.0, 4.4, 5.5, Y0, Y0 + 1.2);
    registerEditable(sofaGroup, "Sofá Verde Sala", "mobilia", "#2d6644");

    // Mesa de centro em madeira escura com 4 pernas e tampo de vidro translúcido
    const tblGroup = new THREE.Group();
    [[-0.56, -0.3], [0.56, -0.3], [-0.56, 0.3], [0.56, 0.3]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.42, 8), darkTrim);
      leg.position.set(lx, 0.21, lz); tblGroup.add(leg);
    });
    const tFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.74), darkTrim); tFrame.position.y = 0.42; tblGroup.add(tFrame);
    const tGlass = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.03, 0.62), new THREE.MeshStandardMaterial({ color: 0xaad8ec, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.2 }));
    tGlass.position.y = 0.455; tblGroup.add(tGlass);
    tblGroup.position.set(-25.2, Y0, 6.6);
    scene.add(tblGroup);
    addCollider(-25.9, -24.5, 6.15, 7.05, Y0, Y0 + 0.6);
    registerEditable(tblGroup, "Mesa Centro Vidro", "mobilia", "#3b2416");

    // Louceiro escuro clássico com moldura e vidro
    makeBox(0.58, 2.25, 1.9, darkTrim, -27.55, Y0 + 1.12, 9.2, true, "Louceiro Clássico");
    makeBox(0.06, 1.0, 1.55, new THREE.MeshStandardMaterial({ color: 0x6f8d9c, transparent: true, opacity: 0.35, roughness: 0.1 }), -27.24, Y0 + 1.62, 9.2, false);

    // Candeeiro de pé com abajur carmim (fonte real quente acolhedora — sem estourar a sala!)
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.16, 1.68, 10), darkTrim);
    lampPole.position.set(-23.2, Y0 + 0.84, 5.0); scene.add(lampPole);
    const redShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.35, 0.4, 14),
      new THREE.MeshStandardMaterial({ color: 0x991820, emissive: 0xd9382e, emissiveIntensity: 0.9 })
    );
    redShade.position.set(-23.2, Y0 + 1.72, 5.0); scene.add(redShade);
    const salaLight = new THREE.PointLight(0xffa662, 1.35, 9.5, 2);
    salaLight.position.set(-23.5, Y0 + 1.9, 5.3); scene.add(salaLight);

    // PIANO VERTICAL PRETO (foto real do utilizador!)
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
    // 2 pedais de latão + 2 castiçais com velas brancas + candeeiro metálico + 3 cadeiras verde-menta!
    [-0.1, 0.1].forEach(pz => {
      const pedM = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.05), brassMat);
      pedM.position.set(-0.35, 0.08, pz); pianoGroup.add(pedM);
    });
    const candleMat = new THREE.MeshStandardMaterial({ color: 0xfff8e8, emissive: 0xffc970, emissiveIntensity: 0.95 });
    [-0.95, 0.95].forEach(cz => {
      const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.06, 8), brassMat); holder.position.set(0.16, 1.52, cz); pianoGroup.add(holder);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.24, 8), candleMat); c.position.set(0.16, 1.66, cz); pianoGroup.add(c);
    });
    const pLamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.22, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: 0xb8bdc6, metalness: 0.85, roughness: 0.22, emissive: 0xffdfa8, emissiveIntensity: 0.7 })
    );
    pLamp.position.set(-0.08, 2.1, 0); pianoGroup.add(pLamp);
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
    pianoGroup.position.set(-22.75, Y0, 10.4);
    scene.add(pianoGroup);
    addCollider(-23.5, -22.2, 9.4, 11.4, Y0, Y0 + 2);
    registerEditable(pianoGroup, "Piano Vertical 1.º Direito", "piano", "#101116");
    createRedObjectArrow(-23.2, Y0 + 2.45, 10.4);

    // --- COZINHA (Tiles036 + Armários Wood026 + Granito Preto + Ventoinha Dourada) ---
    makeBox(5.45, 0.054, 5.15, kitchenTile, -25.1, Y0 + 0.033, 15.25, false);
    makeBox(0.75, 0.9, 4.6, darkTrim, -22.7, Y0 + 0.45, 15.2, true, "Armários Cozinha");
    makeBox(0.8, 0.08, 4.65, new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.2, metalness: 0.25 }), -22.7, Y0 + 0.93, 15.2, false);
    ceilingFanBlades = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 12), brassMat);
    ceilingFanBlades.add(hub);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 0.18), darkTrim);
      blade.rotation.y = (i * Math.PI) / 2;
      blade.position.set(Math.cos((i * Math.PI) / 2) * 0.55, 0, Math.sin((i * Math.PI) / 2) * 0.55);
      ceilingFanBlades.add(blade);
    }
    ceilingFanBlades.position.set(-25.1, Y0 + 3.45, 15.2); scene.add(ceilingFanBlades);
    const kitchenLight = new THREE.PointLight(0xffe0b0, 1.3, 8.5, 2);
    kitchenLight.position.set(-25.1, Y0 + 3.15, 15.2); scene.add(kitchenLight);

    // --- CASA DE BANHO (Azulejo Azul Lisboa) ---
    makeBox(5.45, 0.054, 5.45, azulejo, -25.1, Y0 + 0.033, 20.9, false);
    makeBox(1.8, 0.55, 0.85, new THREE.MeshStandardMaterial({ color: 0xeef2f5, roughness: 0.2 }), -23.4, Y0 + 0.28, 22.9, true);
    const wcLight = new THREE.PointLight(0xd4e8ff, 0.95, 7.0, 2);
    wcLight.position.set(-25.1, Y0 + 3.1, 20.8); scene.add(wcLight);

    // --- 7 QUARTOS DO T7 (Escuros quando sem lâmpada acesa!) ---
    const sheetMat = makePBR(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 2, 2, { color: 0xc4bdb2, roughness: 0.9 });
    for (let q = 0; q < 7; q++) {
      const zMid = 5.2 + q * 2.8;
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

  // ---------- HERÓIS 2, 3, 4: MUSIC BOX + BARES + ELECUENTE + GARAGEM (PORTA REAL!) ----------
  function buildVenues() {
    // 1. Bar Music Box + Esplanada (pisos, paredes, teto e andares superiores sem qualquer face coplanar!)
    const ext1 = makePBR(PBR_BASE + "Bricks029_Color.jpg", PBR_BASE + "Bricks029_Normal.jpg", 3, 2, { color: 0x9c7b68 });
    const woodW = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 2, { color: 0x4d2e1e });
    const floorW = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 4, 4, { color: 0x6b4c35 });
    makeBox(15.4, 0.18, 17.4, floorW, 30, 0.11, -17, false);
    makeBox(16.0, 0.3, 18.0, ext1, 30, 4.40, -17, false, null, true);
    makeBox(16.0, 12.0, 18.0, makePBR(TEX_BASE + "facade_1.png", TEX_BASE + "facade_1_normal.png", 3, 2, { emissiveMap: TEX_BASE + "facade_1_emission.png", emissiveIntensity: 0.6 }), 30, 10.56, -17, false, "Prédio Music Box");
    makeBox(0.35, 4.22, 18.0, woodW, 37.9, 2.13, -17, true, null, true);
    makeBox(15.4, 4.22, 0.35, woodW, 30, 2.13, -25.9, true, null, true);
    makeBox(15.4, 4.22, 0.35, woodW, 30, 2.13, -8.1, true, null, true);
    makeBox(0.35, 4.22, 7.0, ext1, 22.1, 2.13, -22.5, true, null, true);
    makeBox(0.35, 4.22, 7.0, ext1, 22.1, 2.13, -11.5, true, null, true);
    makeBox(0.35, 1.24, 4.0, ext1, 22.1, 3.62, -17.0, false, null, true);
    makeBox(0.25, 0.7, 5.2, new THREE.MeshBasicMaterial({ color: 0xff6b35 }), 21.85, 3.85, -17.0, false, "Néon Music Box");
    makeBox(1.1, 1.15, 8.5, woodW, 32.8, 0.58, -17.0, true, "Balcão Music Box");

    const mbL = new THREE.PointLight(0xffa652, 2.0, 15, 1.8); mbL.position.set(30.0, 3.6, -17.0); scene.add(mbL);
    const mbExt = new THREE.PointLight(0xff7733, 2.0, 18, 1.8); mbExt.position.set(20.5, 3.7, -17.0); scene.add(mbExt);

    const tMat = new THREE.MeshStandardMaterial({ color: 0x22252c, metalness: 0.65, roughness: 0.35 });
    const uMat = makePBR(PBR_BASE + "Fabric032_Color.jpg", PBR_BASE + "Fabric032_Normal.jpg", 2, 2, { color: 0x8f1d22 });
    [-22.5, -19.5, -14.2, -11.0].forEach((tz, i) => {
      const g = new THREE.Group();
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.06, 14), tMat); top.position.y = 0.78; g.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.78, 8), tMat); leg.position.y = 0.39; g.add(leg);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.45, 12), uMat); umb.position.y = 2.45; g.add(umb);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), tMat); pole.position.y = 1.2; g.add(pole);
      g.position.set(17.8, 0.16, tz); scene.add(g);
      addCollider(17.1, 18.5, tz - 0.7, tz + 0.7, 0, 2.5);
      registerEditable(g, `Mesa Esplanada ${i + 1}`, "esplanada", "#8f1d22");
    });

    // Bares extra
    [
      { name: "Café Saldanha", x: 30, z: 12, color: 0xf2b705, st: 2 },
      { name: "Taberna da República", x: -31, z: -34, color: 0x38bdf8, st: 3 },
      { name: "Bar do Arco", x: 30, z: -62, color: 0x2ed573, st: 1 }
    ].forEach(b => {
      const m = makePBR(TEX_BASE + `facade_${b.st}.png`, TEX_BASE + `facade_${b.st}_normal.png`, 3, 3, { emissiveMap: TEX_BASE + `facade_${b.st}_emission.png`, emissiveIntensity: 0.75 });
      makeBox(16, 15, 16, m, b.x, 7.52, b.z, true, b.name, true);
      makeBox(0.25, 0.6, 4.2, new THREE.MeshBasicMaterial({ color: b.color }), b.x > 0 ? 21.8 : -22.8, 3.6, b.z, false);
    });

    // 2. Discoteca «Elecuente» (zero faces coplanares entre chão, pista, palco, paredes e teto!)
    const darkClub = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 3, 2, { color: 0x1e1928, roughness: 0.85 });
    const ext2 = makePBR(TEX_BASE + "facade_2.png", TEX_BASE + "facade_2_normal.png", 3, 3, { color: 0x453b52, emissiveMap: TEX_BASE + "facade_2_emission.png", emissiveIntensity: 0.45 });
    makeBox(19.2, 0.18, 25.2, new THREE.MeshStandardMaterial({ color: 0x16141f, roughness: 0.4 }), -32, 0.11, -63, false);
    makeBox(20.0, 0.35, 26.0, darkClub, -32, 5.205, -63, false, null, true);
    makeBox(20.0, 12.0, 26.0, ext2, -32, 11.40, -63, false, "Prédio Elecuente");
    makeBox(0.4, 5.0, 26.0, darkClub, -41.8, 2.52, -63, true, null, true);
    makeBox(19.2, 5.0, 0.4, darkClub, -32, 2.52, -75.8, true, null, true);
    makeBox(19.2, 5.0, 0.4, darkClub, -32, 2.52, -50.2, true, null, true);
    makeBox(0.4, 5.0, 11.0, ext2, -22.2, 2.52, -70.5, true, null, true);
    makeBox(0.4, 5.0, 11.0, ext2, -22.2, 2.52, -55.5, true, null, true);
    makeBox(0.4, 1.4, 4.0, ext2, -22.2, 4.32, -63.0, false, null, true);
    makeBox(0.28, 0.85, 6.4, new THREE.MeshBasicMaterial({ color: 0xc850ff }), -21.85, 4.2, -63.0, false, "Néon Elecuente");
    const entL = new THREE.PointLight(0xc850ff, 2.4, 22, 1.8); entL.position.set(-20.2, 3.8, -63.0); scene.add(entL);

    const tL = new THREE.MeshStandardMaterial({ color: 0x261f35, roughness: 0.35, metalness: 0.25 });
    const tD = new THREE.MeshStandardMaterial({ color: 0x0d0b14, roughness: 0.35, metalness: 0.25 });
    for (let ix = 0; ix < 6; ix++) {
      for (let iz = 0; iz < 8; iz++) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), (ix + iz) % 2 === 0 ? tL : tD);
        m.rotation.x = -Math.PI / 2; m.position.set(-24.5 - ix * 2.0, 0.24, -56 - iz * 2.0); scene.add(m);
      }
    }
    makeBox(5.2, 0.44, 11.5, new THREE.MeshStandardMaterial({ color: 0x1a1626, roughness: 0.5 }), -38.6, 0.43, -63.0, false, "Palco DJ Elecuente");
    makeBox(1.0, 1.1, 3.2, new THREE.MeshStandardMaterial({ color: 0x0d0e14, emissive: 0xec4899, emissiveIntensity: 0.6 }), -37.2, 1.21, -63.0, true, "Mesa DJ Elecuente");
    createRedObjectArrow(-36.5, 2.6, -63.0);

    [0xc850ff, 0xec4899, 0x38bdf8].forEach((col, i) => {
      const pl = new THREE.PointLight(col, 2.2, 20, 1.8);
      pl.position.set(-30 - i * 3.5, 4.6, -63 + (i - 1) * 5.2);
      scene.add(pl);
      clubSpotlights.push(pl);
    });

    // 3. Garagem do Videoclip (Betão PBR + PORTA METÁLICA FOTOGRÁFICA REAL!)
    const conc = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 4, 2, { color: 0x525660, roughness: 0.92 });
    const ext3 = makePBR(PBR_BASE + "Facade005_Color.jpg", PBR_BASE + "Facade005_Normal.jpg", 3, 2, { color: 0x999895 });
    makeBox(19.2, 0.14, 19.2, makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 3, 3, { roughness: 0.58 }), 32, 0.09, -102, false);
    makeBox(20.0, 0.35, 20.0, conc, 32, 4.805, -102, false, null, true);
    makeBox(20.0, 10.0, 20.0, ext3, 32, 10.0, -102, false, "Prédio Garagem Videoclip");
    makeBox(0.4, 4.6, 20.0, conc, 41.8, 2.32, -102, true, null, true);
    makeBox(19.2, 4.6, 0.4, conc, 32, 2.32, -111.8, true, null, true);
    makeBox(19.2, 4.6, 0.4, conc, 32, 2.32, -92.2, true, null, true);
    makeBox(0.4, 4.6, 7.0, ext3, 22.2, 2.32, -108.5, true, null, true);
    makeBox(0.4, 4.6, 7.0, ext3, 22.2, 2.32, -95.5, true, null, true);
    makeBox(0.4, 0.9, 6.2, ext3, 22.2, 4.17, -102.0, false, null, true);

    // PORTA AUTOMÁTICA COM TEXTURA REAL DE PORTÃO DE GARAGEM (DE20F1GarageDoor00001.jpg!)
    const doorMat = makePBR(PBR_BASE + "DE20F1GarageDoor00001.jpg", PBR_BASE + "CorrugatedSteel005_Normal.jpg", 1, 1, { metalness: 0.5, roughness: 0.48 });
    garageDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.85, 6.0), doorMat);
    garageDoorMesh.position.set(22.2, 1.92, -102.0);
    scene.add(garageDoorMesh);
    registerEditable(garageDoorMesh, "Porta Automática Garagem", "garagem", "#666c75");

    const spot1 = new THREE.SpotLight(0xffffff, 4.2, 24, Math.PI / 3.4, 0.45, 1.2);
    spot1.position.set(32, 4.5, -102); spot1.target.position.set(32, 0, -102);
    scene.add(spot1); scene.add(spot1.target);
    const halo = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.8, 32), new THREE.MeshBasicMaterial({ color: 0xf2b705, side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2; halo.position.set(32, 0.19, -102); scene.add(halo);

    const camMat = new THREE.MeshStandardMaterial({ color: 0x16171d, metalness: 0.75, roughness: 0.3 });
    makeBox(0.45, 0.32, 0.65, camMat, 36.2, 1.55, -106.2, false, "Câmara de Cinema");
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.42, 1.45, 6), camMat);
    tr.position.set(36.2, 0.72, -106.2); scene.add(tr);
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

  const signifierRings = [];
  function createSignifierRing(x, y, z, colorHex = 0xf2b705, radius = 0.72) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false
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
    blueCylinderMarker.position.set(-17.0, 0.95, -4.0);
    scene.add(blueCylinderMarker);

    // Significantes espaciais no chão (Don Norman — Signifiers, sempre elevados acima do piso para zero z-fighting!)
    createSignifierRing(-23.6, 4.245, 10.4, 0xf2b705, 0.72);  // Piano (1.º Direito)
    createSignifierRing(-25.0, 4.225, 0.0,  0xf2b705, 0.78);  // Elevador (Patamar 1.º Direito)
    createSignifierRing(-25.8, 0.205, 0.0,  0xf2b705, 0.78);  // Elevador (Átrio R/C)
    createSignifierRing(-36.2, 0.265, -63.0, 0xec4899, 0.95); // Palco DJ (Elecuente)
  }

  // ---------- CARREGAMENTO DOS MODELOS 3D REAIS DO UTILIZADOR (ZERO PIXELIZAÇÃO!) ----------
  function smoothMaterialsAndNormalize(root, targetHeight, isVehicle = false, targetLen = 4.2, frontRotY = 0) {
    root.traverse(ch => {
      if (ch.isMesh) {
        ch.castShadow = true;
        ch.receiveShadow = true;
        const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
        mats.forEach(m => {
          if (!m) return;
          // Eliminar filtro pixelizado NearestFilter -> filtragem linear suave clássico!
          if (m.map) {
            m.map.magFilter = THREE.LinearFilter;
            m.map.minFilter = THREE.LinearMipmapLinearFilter;
            m.map.anisotropy = 8;
            m.map.needsUpdate = true;
          }
          if (m.roughness !== undefined) m.roughness = isVehicle ? Math.min(0.42, m.roughness) : Math.max(0.52, m.roughness);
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
      // Alinhar frente (faróis / guiador) de TODOS os veículos exatamente para +Z!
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
      root.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(root);
      const center = new THREE.Vector3();
      box2.getCenter(center);
      root.position.set(-center.x, -box2.min.y, -center.z);
    }
    return wrap;
  }

  function loadGLTFAsync(url) {
    return new Promise((resolve) => {
      gltfLoader.load(url, gltf => resolve(gltf), undefined, () => resolve(null));
    });
  }

  async function preloadAllRealModels() {
    UIShell.setLoading("A carregar personagens e frota 3D do Saldanha...");
    const track = (p, label) => p.then(r => { window.LoadingScreen?.step(`A carregar ${label}...`); return r; });
    const [emmet, denise, monza, carB, carS, carH, moto, bici, scoot] = await Promise.all([
      track(loadGLTFAsync(BASE_CHAR_DIR + "personagem_m_andar.glb"), "Protagonista 3D"),
      track(loadGLTFAsync(BASE_CHAR_DIR + "personagem_f_base.glb"), "Habitantes 3D"),
      track(loadGLTFAsync(VEH_BASE + "monza_sle_84_low_poly.glb"), "Monza SL/E 84"),
      track(loadGLTFAsync(VEH_BASE + "car_blender.glb"), "Táxi de Lisboa"),
      track(loadGLTFAsync(VEH_BASE + "car.gltf"), "Sedan Urbano"),
      track(loadGLTFAsync(VEH_BASE + "car_hatchback.gltf"), "Hatchback Saldanha"),
      track(loadGLTFAsync(VEH_BASE + "motorbike_blender.glb"), "Motas 3D"),
      track(loadGLTFAsync(VEH_BASE + "bicycle_blender.glb"), "Bicicletas 3D"),
      track(loadGLTFAsync(VEH_BASE + "scooter_blender.glb"), "Trotinetes 3D")
    ]);

    if (emmet) templates.emmet = { scene: emmet.scene, clips: emmet.animations || [] };
    if (denise) templates.denise = { scene: denise.scene, clips: denise.animations || [] };
    // Monza, car_blender, mota, bicicleta e trotinete têm frente nativa em -Z -> Math.PI alinha tudo a +Z!
    if (monza) templates.monza = smoothMaterialsAndNormalize(monza.scene, 1.4, true, 4.28, Math.PI);
    if (carB) templates.carBlender = smoothMaterialsAndNormalize(carB.scene, 1.4, true, 4.25, Math.PI);
    if (carS) templates.carSedan = smoothMaterialsAndNormalize(carS.scene, 1.4, true, 4.2, 0);
    if (carH) templates.carHatch = smoothMaterialsAndNormalize(carH.scene, 1.4, true, 3.95, 0);
    if (moto) templates.motorbike = smoothMaterialsAndNormalize(moto.scene, 1.1, true, 2.15, Math.PI);
    if (bici) templates.bicycle = smoothMaterialsAndNormalize(bici.scene, 1.05, true, 1.78, Math.PI);
    if (scoot) templates.scooter = smoothMaterialsAndNormalize(scoot.scene, 1.15, true, 1.18, Math.PI);

    spawnPlayer(state.protagonist);
    spawnWorldNPCs();
    populateVehicles();
    UIShell.setLoading(null);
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

  // Instancia uma personagem REAL estilo clássico urbano (Emmet com skeleton/walk ou Denise Robinson!)
  function createBaseCharInstance(useDenise = false, tintHex = null, height = 1.8, volX = 1.0, volZ = 1.0, tintStrength = 0.28) {
    const src = (useDenise && templates.denise) ? templates.denise : (templates.emmet || templates.denise);
    if (!src) {
      const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.75, 12), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
      fb.position.y = 0.88;
      return { root: fb, mixer: null, walkAction: null, armatureNode: null, isRigged: false };
    }

    const cloned = (THREE.SkeletonUtils && src.clips.length > 0)
      ? THREE.SkeletonUtils.clone(src.scene)
      : src.scene.clone(true);

    let armatureNode = null;
    cloned.traverse(ch => {
      const nm = (ch.name || "").toLowerCase();
      if (nm.includes("emmet_rig") || nm.includes("armature")) {
        armatureNode = ch;
        ch.position.x = 0;
        ch.position.z = 0;
      }
      if (ch.isMesh) {
        ch.castShadow = true;
        ch.receiveShadow = true;
        if (ch.material) {
          ch.material = ch.material.clone();
          if (ch.material.map) {
            ch.material.map.magFilter = THREE.LinearFilter;
            ch.material.map.minFilter = THREE.LinearMipmapLinearFilter;
            ch.material.map.anisotropy = 8;
            ch.material.map.needsUpdate = true;
          }
          if (tintHex && ch.material.color) {
            const c = new THREE.Color(tintHex);
            ch.material.color.lerp(c, tintStrength);
          }
          if (ch.material.roughness !== undefined) ch.material.roughness = 0.62;
        }
      }
    });

    // Normalizar altura exata e assentar pés em y = 0 (centro X=0, Z=0)
    const wrap = smoothMaterialsAndNormalize(cloned, height, false);
    // Aplicar volume corporal (X/Z) no wrap interior, deixando poseGroup livre para crouch/lean!
    wrap.scale.set(volX, 1.0, volZ);
    // Tanto emmet_andar.glb como personagem_f_base.glb têm frente nativa em +Z!
    wrap.rotation.y = 0;
    const poseGroup = new THREE.Group();
    poseGroup.add(wrap);

    let mixer = null, walkAction = null;
    const rig = window.PlayerLocomotion
      ? window.PlayerLocomotion.captureRigThree(cloned, 0, true)
      : null;
    if (src.clips.length > 0) {
      const cleanClips = stripRootMotionClips(src.clips);
      mixer = new THREE.AnimationMixer(cloned);
      walkAction = mixer.clipAction(cleanClips[0]); // 01_andar sem root-motion Z!
      walkAction.play();
      walkAction.time = 0;
      walkAction.timeScale = 0;
    }
    return { root: poseGroup, mixer, walkAction, armatureNode, rig, isRigged: !!walkAction };
  }

  function spawnPlayer(protag) {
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
    const useDenise = (protag.id === "samuka");
    const tint = protag.id === "nero" ? null : protag.accent;
    const inst = createBaseCharInstance(useDenise, tint, useDenise ? 1.76 : 1.82);
    player.model = inst.root;
    player.mixer = inst.mixer;
    player.walkAction = inst.walkAction;
    player.armatureNode = inst.armatureNode;
    player.rig = inst.rig;
    player.isEmmet = !useDenise;
    player.loco.yaw = player.yaw;
    player.loco.vx = 0; player.loco.vz = 0; player.loco.speed = 0; player.loco.walkWeight = 0;
    player.group.add(inst.root);
  }

  function spawnWorldNPCs() {
    // NPCs de Missão com perfis únicos de cor, volume corporal e altura!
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
      const g = new THREE.Group();
      g.position.set(sp.x, 0.18, sp.z);
      g.rotation.y = sp.yaw;
      scene.add(g);
      const inst = createBaseCharInstance(sp.denise, prof.tint, prof.height, prof.volX, prof.volZ, prof.tintStrength);
      g.add(inst.root);
      missionNpcs[sp.key] = { ...sp, group: g, mixer: inst.mixer, walkAction: inst.walkAction };
    });

    // 20 Peões Lisboetas no Saldanha + 10 no Bairro Alto + 10 na Pink Street & Cais do Sodré!
    const pushPed = (idx, namePrefix, px, pz, patrolAxis, minP, maxP, dirInit) => {
      const gy = getTerrainBaseNoBridge(pz) + 0.16;
      const g = new THREE.Group();
      g.position.set(px, gy, pz);
      scene.add(g);
      const isFem = (idx % 2 === 1);
      const v = window.NPCVariants.getVariant(idx, isFem);
      const inst = createBaseCharInstance(isFem, v.tint, v.height, v.volX, v.volZ, v.tintStrength);
      if (inst.walkAction) inst.walkAction.timeScale = 1.05 * v.speedMult;
      g.add(inst.root);
      npcs.push({
        name: `${isFem ? "Lisboeta" : namePrefix} #${idx + 1} (${v.volumeLabel})`,
        group: g, model: inst.root, pos: g.position,
        patrolAxis, minP, maxP,
        dir: dirInit,
        speed: (1.38 + (idx % 4) * 0.16) * v.speedMult,
        mixer: inst.mixer, walkAction: inst.walkAction,
        phase: idx * 1.1, flinchTimer: 0, talkCooldown: 4 + Math.random() * 14, activeAI: false
      });
    };

    for (let i = 0; i < 20; i++) {
      const side = i % 2 === 0 ? -15.5 : 15.5;
      pushPed(i, "Saldanha", side + (Math.random() - 0.5) * 2.2, -118 + i * 11.4, "z", -125, 115, i % 2 === 0 ? 1 : -1);
    }
    // Bairro Alto (ruas estreitas no patamar +8m)
    const baSpots = [
      [-15, 360], [-15, 430], [-15, 490], [22, 465], [22, 515],
      [62, 340], [62, 415], [-52, 410], [-54, 574], [48, 566]
    ];
    baSpots.forEach(([bx, bz], i) => {
      pushPed(20 + i, "Bairro Alto", bx, bz, i >= 8 ? "x" : "z", i >= 8 ? bx - 22 : bz - 36, i >= 8 ? bx + 22 : bz + 36, i % 2 === 0 ? 1 : -1);
    });
    // Pink Street (Rua Nova do Carvalho) & Cais do Sodré
    const psSpots = [
      [-45, 760], [-24, 768], [-8, 774], [10, 779], [28, 783],
      [-60, 898], [-22, 898], [16, 898], [46, 896], [85, 898]
    ];
    psSpots.forEach(([px, pz], i) => {
      pushPed(30 + i, "Cais", px, pz, "x", px - 26, px + 26, i % 2 === 0 ? 1 : -1);
    });

    // Público dinâmico da Discoteca Elecuente com variantes distintas de cor, volume e altura!
    for (let d = 0; d < 14; d++) {
      const g = new THREE.Group();
      const spotX = -25.5 - (d % 4) * 2.4;
      const spotZ = -56.5 - Math.floor(d / 4) * 3.6;
      const activeInit = d < state.elecuenteCrowdTarget;
      g.position.set(activeInit ? spotX : -20.0, 0.2, activeInit ? spotZ : -63.0);
      g.visible = activeInit;
      scene.add(g);
      const isFem = (((d % 4) + Math.floor(d / 4)) % 2 === 0);
      const v = window.NPCVariants.getVariant(d + 25, isFem);
      const inst = createBaseCharInstance(isFem, v.tint, v.height, v.volX, v.volZ, v.tintStrength);
      g.add(inst.root);
      clubDancers.push({
        group: g, model: inst.root, homeX: spotX, homeZ: spotZ,
        mixer: inst.mixer, walkAction: inst.walkAction, phase: d * 0.8
      });
    }
  }

  // ---------- FROTA 100% MODELOS 3D BLENDER REAIS ----------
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

  function createVehicleEntity(opts) {
    const g = new THREE.Group();
    const bodyHolder = new THREE.Group();
    g.add(bodyHolder);

    let tpl = null;
    if (opts.kind === "monza") tpl = templates.monza || templates.carBlender;
    else if (opts.kind === "taxi") tpl = templates.carBlender || templates.carSedan || templates.monza;
    else if (opts.kind === "coupe") tpl = templates.carHatch || templates.carBlender || templates.monza;
    else if (opts.kind === "sedan") tpl = templates.carSedan || templates.carBlender || templates.monza;
    else if (opts.kind === "mota") tpl = templates.motorbike;
    else if (opts.kind === "bicicleta") tpl = templates.bicycle;
    else if (opts.kind === "trotinete") tpl = templates.scooter;

    if (tpl) {
      const clone = tpl.clone(true);
      tintVehicleModel(clone, opts.colorHex, opts.kind === "taxi");
      bodyHolder.add(clone);
      // Sinal luminoso amarelo real no tejadilho do Táxi de Lisboa!
      if (opts.kind === "taxi") {
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(0.58, 0.2, 0.24),
          new THREE.MeshBasicMaterial({ color: 0xf2b705 })
        );
        sign.position.set(0, 1.56, 0.0);
        bodyHolder.add(sign);
      }
    }

    const groundY = getTerrainHeight(opts.x, opts.z) + (Math.abs(opts.x) >= 11.0 && Math.abs(opts.x) <= 22.0 && opts.z < 215 ? 0.18 : 0.05);
    g.position.set(opts.x, groundY, opts.z);
    g.rotation.y = opts.yaw || 0;
    scene.add(g);

    const isTwo = (opts.kind === "mota" || opts.kind === "bicicleta" || opts.kind === "trotinete");

    // Faróis difusos com degradê, reflexo no asfalto e farolins traseiros/travão PRESOS a bodyHolder!
    const noseZ = opts.kind === "trotinete" ? 0.56 : (opts.kind === "bicicleta" ? 0.84 : (opts.kind === "mota" ? 1.02 : 2.02));
    const tailZ = opts.kind === "trotinete" ? -0.52 : (opts.kind === "bicicleta" ? -0.82 : (opts.kind === "mota" ? -0.98 : -2.02));
    const lightY = isTwo ? (opts.kind === "trotinete" ? 0.92 : 0.78) : 0.68;
    const headXs = isTwo ? [0] : [-0.62, 0.62];
    const headMat = new THREE.MeshBasicMaterial({ color: 0xffecc7 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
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
    const beamGeo = new THREE.ConeGeometry(isTwo ? 1.55 : 2.05, isTwo ? 7.5 : 11.5, 18, 1, true);
    beamGeo.rotateX(-Math.PI / 2);
    headXs.forEach(hx => {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(isTwo ? 0.16 : 0.28, 0.12, 0.06), headMat);
      lens.position.set(hx, lightY, noseZ);
      bodyHolder.add(lens);
      const hHalo = new THREE.Sprite(headHaloMat);
      hHalo.position.set(hx, lightY, noseZ + 0.08);
      hHalo.scale.set(isTwo ? 0.9 : 1.25, isTwo ? 0.9 : 1.25, 1);
      bodyHolder.add(hHalo);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(hx, lightY - 0.14, noseZ + (isTwo ? 3.75 : 5.75));
      beam.rotation.x = 0.06;
      bodyHolder.add(beam);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(isTwo ? 0.14 : 0.30, 0.12, 0.06), tailMat);
      tail.position.set(hx, lightY + 0.04, tailZ);
      bodyHolder.add(tail);
      const tHalo = new THREE.Sprite(tailHaloMat);
      tHalo.position.set(hx, lightY + 0.04, tailZ - 0.08);
      tHalo.scale.set(isTwo ? 0.7 : 1.05, isTwo ? 0.7 : 1.05, 1);
      bodyHolder.add(tHalo);
    });
    const roadGlow = new THREE.Mesh(new THREE.PlaneGeometry(isTwo ? 3.8 : 5.6, isTwo ? 8.0 : 12.5), roadGlowMat);
    roadGlow.rotation.x = -Math.PI / 2;
    roadGlow.position.set(0, 0.06, noseZ + (isTwo ? 3.8 : 5.8));
    bodyHolder.add(roadGlow);

    const v = {
      id: "veh_" + vehicles.length,
      name: opts.name || "Monza SL/E 84",
      kind: opts.kind,
      group: g,
      bodyHolder,
      pos: g.position,
      yaw: opts.yaw || 0,
      speed: opts.ai ? (opts.cruiseSpeed || 11.5) : 0,
      roll: 0,
      pitch: 0,
      maxSpeed: opts.kind === "trotinete" ? 10 : opts.kind === "bicicleta" ? 13 : opts.kind === "mota" ? 28 : 26,
      accel: isTwo ? 14 : 12.5,
      radius: isTwo ? 0.85 : 1.9,
      noseZ, lightY, beamMat, tailMat, roadGlowMat, headHaloMat, tailHaloMat,
      ai: !!opts.ai,
      aiAxis: opts.aiAxis || "z",
      dirZ: opts.dirZ || 1,
      dirX: opts.dirX || 0,
      cruiseSpeed: opts.cruiseSpeed || 11.5,
      honkCooldown: 0
    };
    vehicles.push(v);
    registerEditable(g, v.name, "veiculo", opts.colorHex || "#cccccc");
    return v;
  }

  function populateVehicles() {
    // Monza SL/E 84 real + Táxi de Lisboa real prontos no sentido certo de cada faixa da avenida!
    createVehicleEntity({ kind: "monza", name: "Monza SL/E 84 (Clássico)", x: -12.8, z: 12.5, yaw: 0, ai: false, colorHex: null });
    createVehicleEntity({ kind: "taxi", name: "Táxi de Lisboa (Preto & Verde)", x: 12.8, z: -29.0, yaw: Math.PI, ai: false, colorHex: "#14161b" });

    // Tráfego 4 faixas em loop determinístico de 20 minutos (12 veículos 3D reais!)
    const lanes = [
      { x: -8.2, dirZ: 1, yaw: 0 }, { x: -3.0, dirZ: 1, yaw: 0 },
      { x: 3.0,  dirZ: -1, yaw: Math.PI }, { x: 8.2,  dirZ: -1, yaw: Math.PI }
    ];
    const palette = [
      { kind: "monza", name: "Monza SL/E 84", color: null },
      { kind: "taxi",  name: "Táxi Lisboa",   color: "#121418" },
      { kind: "coupe", name: "Hatchback Saldanha", color: "#b92b27" },
      { kind: "sedan", name: "Sedan Prata",   color: "#9aa3b2" },
      { kind: "monza", name: "Monza Azul",    color: "#294f7a" },
      { kind: "coupe", name: "Coupe Ouro",    color: "#d49a1a" }
    ];
    for (let i = 0; i < 12; i++) {
      const ln = lanes[i % 4], sp = palette[i % palette.length];
      createVehicleEntity({ kind: sp.kind, name: sp.name, colorHex: sp.color, x: ln.x, z: -145 + i * 24, yaw: ln.yaw, dirZ: ln.dirZ, ai: true, cruiseSpeed: 9.5 + (i % 3) * 2.2 });
    }

    // 4 Motas 3D reais + Bicicletas + Trotinetes no Saldanha + Frota pronta no Bairro Alto & Pink Street / Cais do Sodré!
    [
      // Saldanha
      { kind: "mota", name: "Mota Urbana Vermelha", x: -13.8, z: -22, yaw: 0.4, colorHex: "#dc2626" },
      { kind: "mota", name: "Mota Café Racer Preta", x: 13.8, z: -5, yaw: -0.6, colorHex: "#1e293b" },
      { kind: "mota", name: "Mota Desportiva Azul", x: -13.8, z: -52, yaw: 0.2, colorHex: "#2563eb" },
      { kind: "mota", name: "Mota Amarela", x: 13.8, z: -85, yaw: -0.3, colorHex: "#eab308" },
      { kind: "bicicleta", name: "Bicicleta Lisboa Verde", x: -14.8, z: -8.5, yaw: 0.9, colorHex: "#16a34a" },
      { kind: "bicicleta", name: "Bicicleta Urbana Azul", x: 14.5, z: -42, yaw: -1.1, colorHex: "#0ea5e9" },
      { kind: "trotinete", name: "Trotinete Verde-Água", x: -14.2, z: 4.0, yaw: 0.3, colorHex: "#2dd4bf" },
      { kind: "trotinete", name: "Trotinete Branca", x: 14.4, z: -15.0, yaw: -0.5, colorHex: "#f8fafc" },
      { kind: "trotinete", name: "Trotinete Laranja", x: -14.0, z: -69.0, yaw: 0.7, colorHex: "#fb923c" },
      // Bairro Alto (+8m)
      { kind: "taxi", name: "Táxi do Bairro Alto", x: 64.0, z: 282.0, yaw: Math.PI, colorHex: "#14161b" },
      { kind: "mota", name: "Mota Bairro Alto", x: -20.0, z: 576.0, yaw: 0.2, colorHex: "#dc2626" },
      { kind: "trotinete", name: "Trotinete Bairro Alto", x: -10.5, z: 458.0, yaw: -0.4, colorHex: "#2dd4bf" },
      // Pink Street & Cais do Sodré (frente ribeirinha + Ponte 25 de Abril)
      { kind: "monza", name: "Monza Cais do Sodré", x: -24.0, z: 894.0, yaw: Math.PI * 0.5, colorHex: "#294f7a" },
      { kind: "taxi", name: "Táxi Cais do Sodré", x: 16.0, z: 894.0, yaw: -Math.PI * 0.5, colorHex: "#14161b" },
      { kind: "mota", name: "Mota Pink Street", x: -26.0, z: 774.0, yaw: 1.3, colorHex: "#ec4899" },
      { kind: "bicicleta", name: "Bicicleta Ribeirinha", x: 12.0, z: 912.0, yaw: -0.8, colorHex: "#16a34a" }
    ].forEach(e => createVehicleEntity({ ...e, ai: false }));

    // Trânsito contínuo na Avenida 24 de Julho / Cais do Sodré (eixo X, z = 882 / 888)
    [
      { kind: "taxi", name: "Táxi 24 de Julho", x: -120, z: 882, yaw: Math.PI * 0.5, dirX: 1, colorHex: "#121418" },
      { kind: "monza", name: "Monza Ribeirinho", x: 40, z: 882, yaw: Math.PI * 0.5, dirX: 1, colorHex: null },
      { kind: "sedan", name: "Sedan Tejo", x: 110, z: 888, yaw: -Math.PI * 0.5, dirX: -1, colorHex: "#9aa3b2" },
      { kind: "coupe", name: "Coupe Cais", x: -50, z: 888, yaw: -Math.PI * 0.5, dirX: -1, colorHex: "#b92b27" }
    ].forEach(c => createVehicleEntity({ ...c, ai: true, aiAxis: "x", cruiseSpeed: 10.5 }));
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
    if (window.AudioEngine) window.AudioEngine.playVoiceBlip(shot.speaker === "Protagonista" ? 210 : 175);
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
      window.Rhythm5Lane.open({
        mode: "piano",
        onFinish: (res) => { if (res.completed) UIShell.showFeedback(`Ensaio concluído (${res.score} pts)`, "ok", false); }
      });
      return;
    }
    if (p.y > 3.2 && Math.hypot(p.x - (-31.2), p.z - 5.2) < 2.6 && bedroomLampLight) {
      state.bedroomLightOn = !state.bedroomLightOn;
      bedroomLampLight.intensity = state.bedroomLightOn ? 1.55 : 0.0;
      if (window.AudioEngine?.playToggle) window.AudioEngine.playToggle(state.bedroomLightOn);
      UIShell.showFeedback(state.bedroomLightOn ? "💡 Candeeiro aceso" : "💡 Candeeiro apagado", "info", false);
      return;
    }
    if (Math.hypot(p.x - (-36.5), p.z - (-63.0)) < 4.2) {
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
    if (Math.hypot(p.x - 41.5, p.z - 906.0) < 4.2) {
      window.Rhythm5Lane.open({
        mode: "pinkstreet",
        onFinish: (res) => {
          if (res.completed) {
            state.money += 75;
            UIShell.showFeedback(`Atuação Clube Pink Street: +€75 (${res.score} pts)`, "ok", false);
          }
        }
      });
      return;
    }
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
    // Conversação direta com NPC próximo [E] (único momento fora de cutscenes em que saem frases feitas!)
    let nearestNpc = null, bestNpcD = 2.9;
    for (const npc of npcs) {
      if (!npc.group.visible) continue;
      const d = Math.hypot(npc.pos.x - p.x, npc.pos.z - p.z);
      if (d < bestNpcD && Math.abs(p.y - npc.pos.y) < 1.8) { bestNpcD = d; nearestNpc = npc; }
    }
    if (nearestNpc) {
      nearestNpc.talkPauseTimer = 3.2;
      nearestNpc.group.rotation.y = Math.atan2(p.x - nearestNpc.pos.x, p.z - nearestNpc.pos.z);
      if (window.AudioEngine?.playVoiceBlip) window.AudioEngine.playVoiceBlip(185);
      UIShell.showNpcChatter(nearestNpc.name, window.FrasesFeitas.randomAmbient());
    }
  }

  function isHumanSpotClear(x, z, ignoreVeh = null) {
    const r = 0.44;
    const baseY = getTerrainHeight(x, z);
    const nearCols = queryCollidersNear(x, z, r + 1.5);
    for (let i = 0; i < nearCols.length; i++) {
      const c = nearCols[i];
      if (c.maxY <= baseY + 0.35 || c.minY > baseY + 1.85) continue;
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return false;
    }
    for (let i = 0; i < vehicles.length; i++) {
      const v2 = vehicles[i];
      if (v2 === ignoreVeh) continue;
      if (Math.abs(v2.pos.y - baseY) > 2.2) continue;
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

  function handleVehicleToggleF() {
    if (state.cutscene || window.Rhythm5Lane.isActive() || UIShell.isPaused()) return;
    if (state.vehicleMount && (state.vehicleMount.phase === "approach" || state.vehicleMount.phase === "entering" || state.vehicleMount.phase === "exiting")) return;
    if (state.drivingVehicle) {
      const v = state.drivingVehicle;
      const pick = window.PlayerLocomotion.pickClearVehicleSide(v, player.pos, isHumanSpotClear, true);
      if (!pick.ok) {
        UIShell.showFeedback("Sem espaço livre para sair — afasta o veículo dos obstáculos.", "warn", false);
        return;
      }
      v.speed *= 0.25;
      state.vehicleMount = { phase: "exiting", t: 0, approachTime: 0, side: pick.side, vehicle: v, steer: 0, pedalPhase: 0 };
      return;
    }
    let nearest = null, bestD = 4.4;
    for (const v of vehicles) {
      const d = Math.hypot(v.pos.x - player.pos.x, v.pos.z - player.pos.z);
      if (d < bestD && Math.abs(player.pos.y - v.pos.y) < 1.8) { bestD = d; nearest = v; }
    }
    if (nearest) {
      const pick = window.PlayerLocomotion.pickClearVehicleSide(nearest, player.pos, isHumanSpotClear, false);
      if (!pick.ok) {
        UIShell.showFeedback("As portas deste veículo estão bloqueadas por obstáculos.", "warn", false);
        return;
      }
      if (nearest.ai) nearest.ai = false;
      const dDoor = Math.hypot(player.pos.x - pick.doorWorld.x, player.pos.z - pick.doorWorld.z);
      state.drivingVehicle = nearest;
      state.vehicleMount = {
        phase: dDoor > 0.45 ? "approach" : "entering",
        t: 0, approachTime: 0, side: pick.side, vehicle: nearest, steer: 0, pedalPhase: 0
      };
      carCamYawOff = 0; carCamPitch = 0.24; carCamIdleTimer = 0;
      player.group.visible = true;
      document.getElementById("hud-speedo")?.classList.add("visible");
      document.getElementById("speedo-veh").textContent = nearest.name;
      document.getElementById("hud-item-icon").textContent = nearest.kind === "mota" ? "🏍" : nearest.kind === "trotinete" ? "🛴" : nearest.kind === "bicicleta" ? "🚲" : "🚗";
      document.getElementById("hud-item-label").textContent = nearest.kind;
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
      const dx = npc.pos.x - player.pos.x, dz = npc.pos.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.4 && (dx * fwdX + dz * fwdZ) / (dist || 1) > 0.2) {
        npc.flinchTimer = 1.6;
      }
    }
  }

  // ---------- FÍSICA, COLISÕES ESPACIAIS (GRELHA O(1)) & CÂMARA ANTI-CLIPPING REAL ----------
  function resolveCollisions(pos, radius) {
    // Limites geográficos naturais: Península de Lisboa + Corredor Ponte 25 de Abril + Margem Sul
    pos.z = Math.max(-206, Math.min(1183, pos.z));
    if (pos.z > 922 && pos.z < 1136) {
      // Sobre a Ponte 25 de Abril (guarda-corpos metálicos em x = ±6.3m)
      pos.x = Math.max(-5.8 + radius, Math.min(5.8 - radius, pos.x));
    } else if (pos.z >= 1136) {
      // Cais / Miradouro da Margem Sul
      pos.x = Math.max(-72.5 + radius, Math.min(72.5 - radius, pos.x));
    } else {
      const hw = getPeninsulaHalfWidth(pos.z) - radius - 1.2;
      pos.x = Math.max(-hw, Math.min(hw, pos.x));
      // Na orla do Cais Sul (z = 922), só avança para a ponte se alinhado com a rampa (|x| <= 6.2)
      if (pos.z > 921 && Math.abs(pos.x) > 6.2) pos.z = 921;
    }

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
  }

  function getFloorHeightAt(x, z, currentY) {
    // Interiores elevados do Prédio Saldanha (1.º Direito + Escada em Caracol)
    if (x >= -38.2 && x <= -22.0 && z >= 3.6 && z <= 24.2 && currentY >= 2.8) return 4.2;
    if (x >= -25.6 && x <= -22.0 && z >= -4.2 && z <= 4.2 && currentY >= 2.8) return 4.2;
    const rSpiral = Math.hypot(x - (-28.0), z);
    if (rSpiral >= 1.5 && rSpiral <= 3.7 && x <= -24.1 && x >= -32.2 && Math.abs(z) <= 3.9) {
      let ang = Math.atan2(z, x - (-28.0));
      if (ang < 0) ang += Math.PI * 2;
      const t = Math.max(0, Math.min(1, (ang - Math.PI * 0.16) / (Math.PI * 1.68)));
      const targetH = t * 4.2;
      if (Math.abs(targetH - currentY) < 1.35) return targetH;
      return currentY > 2.2 ? 4.2 : 0.18;
    }
    // Palco DJ Elecuente (Saldanha)
    if (x <= -35.8 && x >= -41.5 && z >= -69 && z <= -57) return 0.65;
    // Palco DJ Clube Pink Street
    if (x >= 41.6 && x <= 46.8 && z >= 900.8 && z <= 911.2) return 0.62;
    // Interior Tasca de Fado (Bairro Alto)
    if (x >= -61.8 && x <= -46.2 && z >= 555.0 && z <= 569.0) return 8.20;
    // Passeios da Avenida da República (Saldanha)
    if (z >= -196 && z <= 215 && Math.abs(x) >= 11 && Math.abs(x) <= 22) return 0.18;
    return getTerrainHeight(x, z) + 0.05;
  }

  // Teste exato de segmento de raio contra caixa AABB expandida (garante que a câmara NUNCA entra em nenhum objeto!)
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

    // Camada 1: Feixe de 5 raios (centro + esquerda/direita/cima/baixo) contra paredes heróis e setores OSM próximos!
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
    const offsets = [
      [0, 0], [0.26, 0], [-0.26, 0], [0, 0.22], [0, -0.22]
    ];
    for (const [rx, ry] of offsets) {
      const origin = pivot.clone().addScaledVector(right, rx).addScaledVector(camUp, ry);
      camRay.set(origin, dir);
      camRay.far = best;
      const hits = camRay.intersectObjects(nearMeshes, false);
      if (hits.length > 0 && hits[0].distance < best) {
        best = Math.max(0.55, hits[0].distance - 0.38);
      }
    }

    // Camada 2: Teste exato contra os colliders AABB próximos (grelha espacial O(1)!)
    const pad = 0.36;
    const nearCols = queryCollidersNear(pivot.x, pivot.z, maxLen + 4);
    for (let i = 0; i < nearCols.length; i++) {
      const t = raySegmentBoxDist(pivot.x, pivot.y, pivot.z, dir.x, dir.y, dir.z, best, nearCols[i], pad);
      if (t < best) best = Math.max(0.55, t - 0.08);
    }

    // Camada 3: Evitar entrar dentro de carros estacionados/trânsito quando a pé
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
      player.pos.set(-28.0, state.elevatorY + 0.16, 0);
      if (Math.abs(diff) < 0.05) {
        state.elevatorY = state.elevatorTargetY;
        state.elevatorMoving = false;
        player.pos.set(-25.4, state.elevatorY + 0.16, 0);
      }
      player.group.position.copy(player.pos);
      return;
    }

    // Locomoção orgânica urbano (SA Swagger + IV Peso/Inércia + V Camadas Esqueléticas)
    const canvasEl = renderer ? renderer.domElement : null;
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
      hasSkeletalWalk: !!player.walkAction,
      hasFullRig,
      mouseActive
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

    // 1. Repor ossos -> 2. Atualizar clip sem congelar a meio do passo -> 3. Camadas procedurais urbano nos ossos!
    if (player.rig) window.PlayerLocomotion.resetRigThree(player.rig);
    if (player.walkAction) {
      player.walkAction.timeScale = player.loco.animSpeed;
    }
    if (player.mixer) player.mixer.update(dt);
    if (player.rig) window.PlayerLocomotion.applyProceduralRigThree(player.rig, player.loco, THREE);
    if (player.armatureNode) {
      player.armatureNode.position.x = 0;
      player.armatureNode.position.z = 0;
    }
    if (player.model) {
      player.model.position.set(0, player.loco.bodyOffsetY, 0);
      player.model.rotation.set(player.loco.bodyPitch, player.loco.bodyYawOffset, player.loco.bodyRoll);
      player.model.scale.set(1, player.loco.bodyScaleY, 1);
    }

    player.group.position.copy(player.pos);
    player.group.rotation.y = player.yaw;

    // Câmara 3.ª pessoa (íman de retorno após 3s + micro-lag orgânico + Escudo Anti-Clipping!)
    if (!mouseDragging) {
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

    const inApt = player.pos.y >= 3.2 && player.pos.x < -21.8;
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
    if (safeDist < smoothCamDist) smoothCamDist = safeDist; // Pull-IN imediato -> ZERO atravessamento!
    else smoothCamDist += (safeDist - smoothCamDist) * Math.min(1, dt * 6.5);

    const finalCamPos = clampCameraBounds(pivot.clone().addScaledVector(dir, smoothCamDist), fy, inApt);
    camera.position.copy(finalCamPos);
    camera.lookAt(pivot);
  }

  function updateVehicles(dt) {
    state.trafficLoopTime = (state.trafficLoopTime + dt) % 1200;
    if (!state.drivingVehicle && carHeadlight) carHeadlight.intensity = 0;

    for (const v of vehicles) {
      if (v === state.drivingVehicle) {
        if (!state.vehicleMount) state.vehicleMount = { phase: "driving", t: 1, approachTime: 0, side: 1, vehicle: v, steer: 0, pedalPhase: 0 };
        const vm = state.vehicleMount;
        const spec = window.PlayerLocomotion.getVehicleSeatSpec(v.kind);
        const side = (vm.side === -1) ? -1 : 1;

        let throttle = 0, steerIn = 0;
        if (vm.phase === "driving") {
          if (keys.KeyW || keys.ArrowUp) throttle += 1;
          if (keys.KeyS || keys.ArrowDown) throttle -= 1;
          if (keys.KeyA || keys.ArrowLeft) steerIn += 1;
          if (keys.KeyD || keys.ArrowRight) steerIn -= 1;
        }
        const hb = vm.phase === "driving" && !!keys.Space;

        if (vm.phase === "approach") {
          v.speed *= Math.pow(0.12, dt);
          vm.approachTime = (vm.approachTime || 0) + dt;
          const doorPt = window.PlayerLocomotion.vehicleLocalToWorld(v, spec.doorX * side, 0, spec.doorZ);
          const dx = doorPt.x - player.pos.x, dz = doorPt.z - player.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.36 || vm.approachTime > 1.15) {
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
            player.pos.y = Math.max(0.04, getFloorHeightAt(player.pos.x, player.pos.z, player.pos.y));
            player.yaw = Math.atan2(dx, dz);
            if (player.group) {
              player.group.visible = true;
              player.group.position.copy(player.pos);
              player.group.rotation.y = player.yaw;
            }
            if (player.walkAction) player.walkAction.timeScale = 1.4;
            if (player.mixer) player.mixer.update(dt);
          }
        } else if (vm.phase === "entering") {
          vm.t = Math.min(1, vm.t + dt / spec.enterDur);
          v.speed *= Math.pow(0.15, dt);
          if (vm.t >= 1) vm.phase = "driving";
        } else if (vm.phase === "exiting") {
          vm.t = Math.min(1, vm.t + dt / spec.exitDur);
          v.speed *= Math.pow(0.08, dt);
        } else {
          if (throttle > 0) v.speed += v.accel * dt;
          else if (throttle < 0) v.speed -= (v.speed > 0.5 ? 24 : 9) * dt;
          else v.speed *= Math.pow(0.45, dt);
          if (hb) v.speed *= Math.pow(0.28, dt);
          v.speed = Math.max(-9, Math.min(v.maxSpeed, v.speed));

          const tf = Math.min(1, Math.abs(v.speed) / 4.5) * (v.speed >= 0 ? 1 : -1);
          const dm = hb ? 1.55 : 1.0;
          v.yaw += steerIn * 2.15 * dm * tf * dt;
        }

        vm.steer += (steerIn - vm.steer) * Math.min(1, dt * 10);
        vm.pedalPhase = (vm.pedalPhase + v.speed * dt * 2.6) % (Math.PI * 2);

        const mountPose = window.PlayerLocomotion.computeVehicleMountPose({
          phase: vm.phase === "approach" ? "entering" : vm.phase,
          t: vm.phase === "approach" ? 0 : vm.t,
          kind: v.kind, side, steer: vm.steer, speed: v.speed, pedalPhase: vm.pedalPhase
        });

        const fwdX = Math.sin(v.yaw), fwdZ = Math.cos(v.yaw);
        const yAhead = getTerrainHeight(v.pos.x + fwdX * 1.6, v.pos.z + fwdZ * 1.6);
        const yBehind = getTerrainHeight(v.pos.x - fwdX * 1.6, v.pos.z - fwdZ * 1.6);
        const slopePitch = -Math.atan2(yAhead - yBehind, 3.2);
        const tRoll = -steerIn * Math.min(v.kind === "mota" ? 0.24 : 0.11, Math.abs(v.speed) * (v.kind === "mota" ? 0.012 : 0.0055)) * (hb ? 1.55 : 1.0) + (vm.phase === "approach" ? 0 : mountPose.mountRoll);
        const tPitch = slopePitch - throttle * 0.045;
        v.roll += (tRoll - v.roll) * Math.min(1, dt * 9);
        v.pitch += (tPitch - v.pitch) * Math.min(1, dt * 9);
        v.bodyHolder.rotation.z = v.roll;
        v.bodyHolder.rotation.x = v.pitch;

        v.pos.x += fwdX * v.speed * dt;
        v.pos.z += fwdZ * v.speed * dt;
        const px = v.pos.x, pz = v.pos.z;
        resolveCollisions(v.pos, v.radius * 0.85);
        if (Math.hypot(v.pos.x - px, v.pos.z - pz) > 0.05) v.speed *= -0.25;
        v.pos.y = getTerrainHeight(v.pos.x, v.pos.z) + 0.05;

        v.group.rotation.y = v.yaw;

        if (vm.phase !== "approach") {
          const wPos = window.PlayerLocomotion.vehicleLocalToWorld(v, mountPose.localX, mountPose.localY, mountPose.localZ);
          player.pos.set(wPos.x, wPos.y, wPos.z);
          if (player.group) {
            player.group.visible = true;
            player.group.position.set(wPos.x, wPos.y, wPos.z);
            player.group.rotation.y = v.yaw + mountPose.localYaw;
          }
          if (player.model) {
            player.model.position.set(0, 0, 0);
            player.model.rotation.set(0, 0, mountPose.leanRoll * 0.35);
            player.model.scale.set(1, 1, 1);
          }
          if (player.walkAction) player.walkAction.timeScale = 0;
          if (player.rig) {
            window.PlayerLocomotion.applyVehiclePoseThree(player.rig, {
              phase: vm.phase, t: vm.t, kind: v.kind, side, steer: vm.steer, speed: v.speed, pedalPhase: vm.pedalPhase
            }, THREE);
          }
        }

        if (vm.phase === "exiting" && vm.t >= 1) {
          const exitPt = window.PlayerLocomotion.vehicleLocalToWorld(v, (spec.doorX + 0.28) * side, 0, spec.doorZ);
          player.pos.set(exitPt.x, Math.max(0.06, getFloorHeightAt(exitPt.x, exitPt.z, 0.2)), exitPt.z);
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
          if (v.tailMat) v.tailMat.color.set(0x7f1d1d);
          document.getElementById("hud-speedo")?.classList.remove("visible");
          document.getElementById("hud-item-icon").textContent = "✊";
          document.getElementById("hud-item-label").textContent = "Punho";
          continue;
        }

        const braking = (throttle < 0 || hb);
        if (v.beamMat) v.beamMat.opacity = 0.24;
        if (v.roadGlowMat) v.roadGlowMat.opacity = 0.24;
        if (v.headHaloMat) v.headHaloMat.opacity = 0.44;
        if (v.tailHaloMat) v.tailHaloMat.opacity = braking ? 0.56 : 0.24;
        if (v.tailMat) v.tailMat.color.set(braking ? 0xff2a3c : 0x991b1b);
        if (carHeadlight) {
          const nz = v.noseZ || 1.95;
          const ly = v.pos.y + (v.lightY || 0.72) + 0.22;
          carHeadlight.intensity = 2.05;
          carHeadlight.position.set(v.pos.x + Math.sin(v.yaw) * nz, ly, v.pos.z + Math.cos(v.yaw) * nz);
          carHeadlight.target.position.set(v.pos.x + Math.sin(v.yaw) * (nz + 18), Math.max(0.05, ly - 0.55 - v.pitch * 8), v.pos.z + Math.cos(v.yaw) * (nz + 18));
          carHeadlight.target.updateMatrixWorld();
        }

        const kmh = Math.abs(v.speed) * 3.6;
        const se = document.getElementById("speedo-val");
        if (se) se.textContent = `${Math.round(kmh)} km/h`;
        camera.fov += ((62 + Math.min(17, kmh * 0.18)) - camera.fov) * dt * 5;
        camera.updateProjectionMatrix();

        // Íman quase instantâneo no carro: assim que largas o rato, alinha logo atrás do veículo!
        if (!mouseDragging) {
          carCamIdleTimer += dt;
          if (carCamIdleTimer >= CAR_CAM_MAGNET_DELAY) {
            const mag = 1 - Math.exp(-11.0 * dt);
            carCamYawOff = window.PlayerLocomotion.wrapAngle(carCamYawOff - window.PlayerLocomotion.wrapAngle(carCamYawOff) * mag);
            carCamPitch += (0.24 - carCamPitch) * mag;
          }
        }
        const orbitYaw = v.yaw + Math.PI + carCamYawOff;
        const baseCarDist = (v.radius < 1.2) ? Math.min(carCamDist, 5.2) : carCamDist;
        const carPivot = new THREE.Vector3(v.pos.x, v.pos.y + 1.42, v.pos.z);
        const carDir = new THREE.Vector3(
          Math.sin(orbitYaw) * Math.cos(carCamPitch),
          Math.sin(carCamPitch),
          Math.cos(orbitYaw) * Math.cos(carCamPitch)
        ).normalize();
        const safeCarDist = computeSafeCameraDist(carPivot, carDir, baseCarDist, v);
        if (safeCarDist < smoothCarCamDist) smoothCarCamDist = safeCarDist;
        else smoothCarCamDist += (safeCarDist - smoothCarCamDist) * Math.min(1, dt * 5.5);
        const carCamPos = clampCameraBounds(carPivot.clone().addScaledVector(carDir, smoothCarCamDist), v.pos.y, false);
        camera.position.copy(carCamPos);
        const lookAhead = Math.max(0, Math.cos(carCamYawOff)) * 2.8;
        camera.lookAt(v.pos.x + Math.sin(v.yaw) * lookAhead, v.pos.y + 1.18, v.pos.z + Math.cos(v.yaw) * lookAhead);
      } else if (v.ai) {
        let blocked = false;
        const isAxisX = v.aiAxis === "x";
        const lookX = isAxisX ? v.pos.x + v.dirX * 6.5 : v.pos.x;
        const lookZ = isAxisX ? v.pos.z : v.pos.z + v.dirZ * 6.5;
        if (Math.hypot(player.pos.x - lookX, player.pos.z - lookZ) < 4.5 && Math.abs(player.pos.y - v.pos.y) < 2.0) {
          blocked = true;
          if (v.honkCooldown <= 0) {
            v.honkCooldown = 4.0;
            if (window.AudioEngine) window.AudioEngine.playHorn(v.kind);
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
        v.speed += ((blocked ? 0 : v.cruiseSpeed) - v.speed) * Math.min(1, dt * 4.5);
        if (isAxisX) {
          v.pos.x += v.dirX * v.speed * dt;
          if (v.pos.x > 165 && v.dirX > 0) v.pos.x = -165;
          if (v.pos.x < -165 && v.dirX < 0) v.pos.x = 165;
        } else {
          v.pos.z += v.dirZ * v.speed * dt;
          if (v.pos.z > 205 && v.dirZ > 0) v.pos.z = -180;
          if (v.pos.z < -180 && v.dirZ < 0) v.pos.z = 205;
        }
        v.pos.y = getTerrainHeight(v.pos.x, v.pos.z) + 0.05;
        v.group.rotation.y = v.yaw;
      }
    }
  }

  function updateNPCs(dt, elapsed) {
    for (const k in missionNpcs) {
      if (missionNpcs[k].mixer) missionNpcs[k].mixer.update(dt);
    }
    for (const npc of npcs) {
      const dist = Math.hypot(npc.pos.x - player.pos.x, npc.pos.z - player.pos.z);
      npc.activeAI = dist <= state.npcRadius;
      npc.group.visible = dist <= state.lodDistance;
      if (!npc.activeAI) continue;
      if (npc.flinchTimer > 0) {
        npc.flinchTimer -= dt;
        if (npc.walkAction) npc.walkAction.timeScale = 0;
        npc.model.rotation.z = Math.sin(elapsed * 22) * 0.14;
      } else if (npc.talkPauseTimer > 0) {
        npc.talkPauseTimer -= dt;
        npc.model.rotation.z = 0;
        if (npc.walkAction) npc.walkAction.timeScale = 0;
      } else {
        npc.model.rotation.z = 0;
        if (npc.patrolAxis === "x") {
          npc.pos.x += npc.dir * npc.speed * dt;
          if (npc.pos.x > (npc.maxP ?? 95)) npc.dir = -1;
          if (npc.pos.x < (npc.minP ?? -95)) npc.dir = 1;
          npc.group.rotation.y = npc.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        } else {
          npc.pos.z += npc.dir * npc.speed * dt;
          if (npc.pos.z > (npc.maxP ?? 115)) npc.dir = -1;
          if (npc.pos.z < (npc.minP ?? -125)) npc.dir = 1;
          npc.group.rotation.y = npc.dir > 0 ? 0 : Math.PI;
        }
        npc.pos.y = getTerrainBaseNoBridge(npc.pos.z) + 0.16;
        if (npc.walkAction) npc.walkAction.timeScale = 1.0;
        else npc.model.position.y = Math.abs(Math.sin(elapsed * 7 + npc.phase)) * 0.05;
      }
      if (npc.mixer) npc.mixer.update(dt);
    }

    clubDancers.forEach((d, idx) => {
      const want = idx < state.elecuenteCrowdTarget;
      const tx = want ? d.homeX : -20.5, tz = want ? d.homeZ : -63.0;
      const dx = tx - d.group.position.x, dz = tz - d.group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.35) {
        d.group.visible = true;
        d.group.position.x += (dx / dist) * 2.2 * dt;
        d.group.position.z += (dz / dist) * 2.2 * dt;
        d.group.rotation.y = Math.atan2(dx, dz);
        if (d.walkAction) d.walkAction.timeScale = 1.0;
      } else {
        d.group.visible = want;
        if (want) {
          d.group.rotation.y = -Math.PI * 0.5;
          if (d.walkAction) d.walkAction.timeScale = 0.65;
          d.model.position.y = Math.abs(Math.sin(elapsed * 5.2 + d.phase)) * 0.08;
        }
      }
      if (d.group.visible && d.mixer) d.mixer.update(dt);
    });
  }

  function updateEnvironmentAndTriggers(dt, elapsed) {
    const inApt = player.pos.y >= 3.2 && player.pos.x < -21.8 && player.pos.z > 3.2 && player.pos.z < 26;
    const inMB = player.pos.x > 22.0 && player.pos.x < 38.2 && player.pos.z > -26.2 && player.pos.z < -7.8;
    const inEL = player.pos.x < -22.0 && player.pos.x > -42.2 && player.pos.z > -76.2 && player.pos.z < -49.8;
    const inG = player.pos.x > 22.0 && player.pos.x < 42.2 && player.pos.z > -112.2 && player.pos.z < -91.8;
    const inTasca = player.pos.x > -62.0 && player.pos.x < -46.0 && player.pos.z > 554.8 && player.pos.z < 569.2;
    const inPinkClub = player.pos.x > 26.4 && player.pos.x < 47.6 && player.pos.z > 896.4 && player.pos.z < 915.6;
    const indoors = inApt || inMB || inEL || inG || inTasca || inPinkClub;

    hemiLight.intensity += (Math.max(0.02, (indoors ? 0.03 : 0.24) + state.ambientBoost) - hemiLight.intensity) * Math.min(1, dt * 5);
    moonLight.intensity += (Math.max(0.0, (indoors ? 0.01 : 0.36) + state.ambientBoost * 0.6) - moonLight.intensity) * Math.min(1, dt * 5);

    const zEl = document.getElementById("hud-zone");
    if (zEl) {
      const pz = player.pos.z, px = player.pos.x;
      zEl.textContent = inApt ? "1.º Direito · Prédio Saldanha"
        : inMB ? "Bar «Music Box»"
        : inEL ? "Discoteca «Elecuente»"
        : inG ? "Garagem do Videoclip"
        : inTasca ? "Tasca de Fado · Bairro Alto"
        : inPinkClub ? "Clube Pink Street"
        : pz >= 1135 ? "Margem Sul · Miradouro do Tejo"
        : (pz >= 895 && Math.abs(px) <= 10) ? "Ponte 25 de Abril · Tejo"
        : pz >= 865 ? "Cais do Sodré · Av. 24 de Julho"
        : (pz >= 738 && pz <= 800 && px >= -88 && px <= 72) ? "Pink Street · Rua Nova do Carvalho"
        : pz >= 640 ? "Cais do Sodré · Lisboa"
        : pz >= 560 ? "Descida para o Cais do Sodré"
        : pz >= 280 ? "Bairro Alto · Lisboa"
        : pz >= 200 ? "Subida para o Bairro Alto"
        : Math.hypot(px, pz - 72) < 28 ? "Praça Duque de Saldanha"
        : "Avenida da República · Saldanha";
    }

    if (ceilingFanBlades) ceilingFanBlades.rotation.y += dt * 3.4;

    const bass = window.AudioEngine ? window.AudioEngine.getBassLevel() : 0;
    clubSpotlights.forEach((pl, i) => {
      pl.intensity = 1.6 + bass * 4.5 + Math.sin(elapsed * 4 + i * 2.1) * 0.4;
      if (i < 3) pl.position.z = -63 + Math.sin(elapsed * (1.2 + i * 0.4) + i) * 7.5;
      else pl.position.z = 906 + Math.sin(elapsed * (1.3 + (i - 3) * 0.45) + i) * 5.2;
    });

    if (garageDoorMesh) {
      const ref = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
      const dg = Math.hypot(ref.x - 22.5, ref.z - (-102.0));
      const wantOpen = dg < 11.5 || inG;
      if (wantOpen !== state.garageWasOpen) {
        state.garageWasOpen = wantOpen;
        if (window.AudioEngine && dg < 22) window.AudioEngine.playDoorMotor();
      }
      state.garageOpenAmt += ((wantOpen ? 1 : 0) - state.garageOpenAmt) * Math.min(1, dt * 3.2);
      garageDoorMesh.position.y = 1.92 + state.garageOpenAmt * 3.45;
    }

    if (waterMesh) waterMesh.position.y = -2.2 + Math.sin(elapsed * 1.1) * 0.08;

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
      const pulse = 1.0 + Math.sin(elapsed * (2.6 + near * 2.0) + i) * (0.06 + near * 0.08);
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
      sec.group.visible = d <= state.lodDistance + 145;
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
    if (Math.hypot(p.x - 41.5, p.z - 906.0) < 4.2) { UIShell.setPrompt("[E] Subir ao Palco DJ · Clube Pink Street (5 Pistas)"); return; }
    const m = getActiveMission();
    if (m && state.missionPhase === "wait_start" && Math.hypot(p.x - m.startPos.x, p.z - m.startPos.z) < 3.6) {
      UIShell.setPrompt(`[E] Falar com ${m.startNpcName} — Iniciar Missão ${m.id}`); return;
    }
    if (m && m.id === 1 && state.missionPhase === "goto_target" && Math.hypot(p.x - m.targetPos.x, p.z - m.targetPos.z) < 4.2) {
      UIShell.setPrompt("[E] Falar com o Gerente do Bar «Music Box»"); return;
    }
    for (const v of vehicles) {
      if (Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 3.8 && Math.abs(p.y - v.pos.y) < 1.8) {
        UIShell.setPrompt(`[F] Entrar em ${v.name}`); return;
      }
    }
    for (const npc of npcs) {
      if (npc.group.visible && Math.hypot(npc.pos.x - p.x, npc.pos.z - p.z) < 2.9 && Math.abs(p.y - npc.pos.y) < 1.8) {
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
        if (["monza", "taxi", "mota", "trotinete", "bicicleta"].includes(kind)) {
          createVehicleEntity({ kind, name: `Novo ${kind}`, x: sx, z: sz, yaw: player.yaw, ai: false, colorHex: kind === "trotinete" ? "#2dd4bf" : "#f2b705" });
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
          casa:        { x: -25.4, y: 4.2,  z: 7.6,   yaw: 0.4,  camYaw: 2.65 },
          musicbox:    { x: 19.5,  y: 0.18, z: -17.0, yaw: 1.57, camYaw: -1.57 },
          elecuente:   { x: -19.5, y: 0.18, z: -63.0, yaw: -1.57, camYaw: 1.57 },
          garagem:     { x: 18.0,  y: 0.18, z: -102.0, yaw: 1.57, camYaw: -1.57 },
          rotunda:     { x: 0.0,   y: 0.18, z: 48.0,  yaw: 0.0,  camYaw: Math.PI },
          bairro_alto: { x: -14.6, y: 8.12, z: 454.5, yaw: 0.0,  camYaw: Math.PI },
          pink_street: { x: -24.0, y: 0.12, z: 775.5, yaw: 1.15, camYaw: -1.99 },
          ponte:       { x: 0.0,   y: 0.12, z: 892.0, yaw: 0.0,  camYaw: Math.PI }
        };
        const sp = spots[dest];
        if (!sp) return;
        if (state.drivingVehicle) handleVehicleToggleF();
        player.pos.set(sp.x, sp.y, sp.z); player.vel.set(0, 0, 0);
        if (sp.yaw !== undefined) { player.yaw = sp.yaw; player.loco.yaw = sp.yaw; }
        player.loco.vx = 0; player.loco.vz = 0; player.loco.speed = 0;
        if (sp.camYaw !== undefined) camYaw = sp.camYaw;
        state.elevatorFloor = (sp.z < 30 && sp.y > 2) ? 1 : 0; state.elevatorY = state.elevatorFloor ? 4.2 : 0;
      },
      adjustLighting(delta) { state.ambientBoost = Math.max(-0.18, Math.min(0.45, state.ambientBoost + delta)); },
      exportCustomizations() { return { version: "A-ThreeJS-Saldanha", exportedAt: new Date().toISOString(), objects: editableObjects.slice(-40).map(serializeEd) }; }
    };
  }

  // ---------- INIT ----------
  async function init() {
    UIShell.mount({
      version: "A",
      engineLabel: "Saldanha, Lisboa",
      onStoryStart: (storyId) => {
        const p = window.MissionsData.PROTAGONISTS.find(x => x.id === storyId) || window.MissionsData.PROTAGONISTS[0];
        state.protagonist = p;
        state.started = true;
        spawnPlayer(p);
        UIShell.refreshBriefing(state.missionId);
      },
      onGraphicsChange: (cfg) => {
        state.lodDistance = cfg.lod; state.npcRadius = cfg.npcRadius; state.shadows = cfg.shadows;
        if (renderer) { renderer.setPixelRatio(Math.min(2, window.devicePixelRatio * cfg.res)); renderer.shadowMap.enabled = cfg.shadows; }
        if (scene?.fog) scene.fog.far = Math.max(220, cfg.lod + 110);
      }
    });

    // Re-anexar ecrã de loading acima do start-screen após UIShell.mount()
    window.LoadingScreen?.mount({
      subtitle: "«Ódio Puro no Meu Peito» · Saldanha, Lisboa",
      status: "A preparar o 1.º Direito e a Avenida da República...",
      totalSteps: 10,
      basePct: 20
    });

    // Criar WebGL + Casa 1.º Direito SINCRONAMENTE antes de qualquer await (evita corrida em ligações web!)
    window.FiltersSystem.loadSaved("noite_sodio_quente");
    UIShell.syncFilterUI();

    const canvas = document.getElementById("game-canvas");
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "default" });
    } catch (_) {
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "low-power" });
      } catch (e2) {
        window.LoadingScreen?.finish("Erro WebGL no browser.");
        UIShell.setLoading("Erro WebGL no browser — fecha outros separadores 3D e recarrega (F5).");
        console.error("WebGL init falhou:", e2);
        return;
      }
    }
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      UIShell.setLoading("A recuperar placa gráfica (WebGL)... aguarda 1s ou recarrega [F5].");
    }, false);
    canvas.addEventListener("webglcontextrestored", () => {
      UIShell.setLoading(null);
      if (renderer && canvas) renderer.setSize(canvas.clientWidth || 800, canvas.clientHeight || 600, false);
    }, false);

    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setSize(canvas.clientWidth || 800, canvas.clientHeight || 600, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090c16);
    scene.fog = new THREE.Fog(0x10121f, 44, 310);

    camera = new THREE.PerspectiveCamera(60, 4 / 3, 0.15, 1750);
    gltfLoader = new THREE.GLTFLoader();
    texLoader = new THREE.TextureLoader();

    hemiLight = new THREE.HemisphereLight(0x4b6296, 0x2a1f18, 0.30);
    scene.add(hemiLight);
    moonLight = new THREE.DirectionalLight(0xffd29e, 0.32);
    moonLight.position.set(45, 78, -40);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    scene.add(moonLight);

    carHeadlight = new THREE.SpotLight(0xffecc2, 0, 48, Math.PI / 2.8, 0.96, 1.65);
    scene.add(carHeadlight); scene.add(carHeadlight.target);

    buildSkyAndPeninsula();
    buildPredioSaldanha();
    buildVenues();
    buildDistrictLandmarksAndBridge();
    createBlueMissionCylinder();

    const editorAdapter = buildEditorAdapter();
    window.EditorAICore.init(editorAdapter);
    window.__STORY_MAP_DEBUG__ = {
      teleport: (d) => editorAdapter.teleport(d),
      getState: () => ({
        x: Number(player.pos.x.toFixed(2)),
        y: Number(player.pos.y.toFixed(2)),
        z: Number(player.pos.z.toFixed(2)),
        sectors: osmSectorGroups.length,
        colliders: colliders.length,
        vehicles: vehicles.length,
        npcs: npcs.length,
        audit: window.SurfaceLayers ? window.SurfaceLayers.getAuditReport() : null
      })
    };
    setupInputListeners(canvas);
    animate();

    // Carregamentos assíncronos em paralelo (NUNCA bloqueiam o 1.º Direito nem o clique inicial!)
    window.LoadingScreen?.setProgress(20, "A carregar península de Lisboa (OSM) e modelos 3D...");
    window.AudioEngine.loadPlaylist().catch(() => {});
    buildStreetSignsAndGraffiti();
    const osmPromise = loadLisboaHistoriaOSM().finally(() => window.LoadingScreen?.step("Mapa contínuo de Lisboa carregado..."));
    const modelsPromise = preloadAllRealModels();
    const urlParams = new URLSearchParams(window.location.search);
    const autoTab = urlParams.get("tab") || null;

    // Entrar diretamente no jogo como Nero Dancho sem ecrã intermédio explicativo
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

  // ---------- PLACAS DA RUA (PENNY) & GRAFITIS URBANOS (WHITE) ----------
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
      cv.width = opts.cw || 512;
      cv.height = opts.ch || 256;
      drawFn(cv.getContext("2d"), cv.width, cv.height);
      const tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: !!opts.transparent,
        roughness: opts.roughness ?? 0.78,
        metalness: 0.05,
        emissive: new THREE.Color(opts.emissive || 0x111111),
        emissiveMap: opts.emissiveMap ? tex : null,
        emissiveIntensity: opts.emissiveIntensity ?? 0.25,
        polygonOffset: true,
        polygonOffsetFactor: -2
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(opts.x, opts.y, opts.z);
      mesh.rotation.y = opts.ry || 0;
      scene.add(mesh);
      return mesh;
    };

    const drawStreetPlaque = (title, sub) => (ctx, W, H) => {
      ctx.fillStyle = "#e8e4d8";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#1a2e52";
      ctx.lineWidth = 14;
      ctx.strokeRect(12, 12, W - 24, H - 24);
      ctx.strokeStyle = "#2b4a7a";
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, W - 48, H - 48);
      ctx.fillStyle = "#101824";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '46px "AlbumPlacasRua", Georgia, serif';
      ctx.fillText(title, W / 2, H * 0.44);
      if (sub) {
        ctx.font = '24px "AlbumPlacasRua", Georgia, serif';
        ctx.fillStyle = "#2b3b54";
        ctx.fillText(sub, W / 2, H * 0.76);
      }
    };

    [
      { t: "AV. DA REPÚBLICA", s: "SALDANHA · LISBOA", x: -21.70, y: 3.55, z: -1.6, ry: Math.PI / 2 },
      { t: "TRAV. MUSIC BOX",  s: "BAIRRO SALDANHA",   x: 21.82,  y: 3.50, z: -8.6, ry: -Math.PI / 2 },
      { t: "RUA DA ELECUENTE", s: "ZONA NOTURNA",      x: -21.70, y: 3.55, z: -51.4, ry: Math.PI / 2 }
    ].forEach(p => makeTextPlane(1.75, 0.72, drawStreetPlaque(p.t, p.s), { x: p.x, y: p.y, z: p.z, ry: p.ry, cw: 512, ch: 210, emissive: 0x262622, emissiveMap: true, emissiveIntensity: 0.28 }));

    const postMat = new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.7, roughness: 0.35 });
    const addSignPost = (title, sub, x, z, ry = Math.PI) => {
      const gy = getTerrainBaseNoBridge(z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.6, 8), postMat);
      post.position.set(x, gy + 1.8, z);
      scene.add(post);
      makeTextPlane(1.85, 0.74, drawStreetPlaque(title, sub), {
        x: x + Math.sin(ry) * 0.08, y: gy + 3.25, z: z + Math.cos(ry) * 0.08, ry,
        cw: 512, ch: 210, emissive: 0x262622, emissiveMap: true, emissiveIntensity: 0.32
      });
    };
    addSignPost("PR. DUQUE SALDANHA", "ROTUNDA · BAIRRO ALTO ↓", 12.6, 54.0, Math.PI);
    addSignPost("BAIRRO ALTO ↑", "SALDANHA ↓ · CALÇADA", 10.5, 222.0, Math.PI);
    addSignPost("RUA DA BARROCA", "BAIRRO ALTO · LISBOA", -8.5, 452.0, Math.PI);
    addSignPost("TASCA DE FADO", "BAIRRO ALTO · MIRADOURO", -45.5, 570.0, 0);
    addSignPost("PINK STREET", "RUA NOVA DO CARVALHO", -20.5, 770.0, Math.PI * 0.5);
    addSignPost("CAIS DO SODRÉ", "AV. 24 DE JULHO · TEJO", 24.5, 892.0, Math.PI);
    addSignPost("PONTE 25 DE ABRIL", "ESTUÁRIO DO TEJO ↓", 8.2, 895.0, Math.PI);

    const drawGraffiti = (text, fill, glow) => (ctx, W, H) => {
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.04);
      ctx.font = '96px "AlbumGrafiti", Impact, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#06070a";
      ctx.shadowColor = glow;
      ctx.shadowBlur = 14;
      ctx.strokeText(text, 0, 0);
      ctx.fillStyle = fill;
      ctx.fillText(text, 0, 0);
      ctx.restore();
    };

    [
      { text: "ODIO PURO",       fill: "#f5f5f5", glow: "#ec4899", x: 21.82,  y: 2.35, z: -93.8, ry: -Math.PI / 2, w: 3.4, h: 1.35 },
      { text: "NO MEU PEITO",    fill: "#f2b705", glow: "#c850ff", x: -21.70, y: 2.30, z: -72.2, ry: Math.PI / 2,  w: 3.8, h: 1.35 },
      { text: "SALDANHA 1º DTO", fill: "#ffffff", glow: "#f2b705", x: -21.70, y: 1.95, z: 19.6,  ry: Math.PI / 2,  w: 3.6, h: 1.25 }
    ].forEach(g => makeTextPlane(g.w, g.h, drawGraffiti(g.text, g.fill, g.glow), {
      x: g.x, y: g.y, z: g.z, ry: g.ry, cw: 768, ch: 256, transparent: true, roughness: 0.9, emissive: 0x333333, emissiveMap: true, emissiveIntensity: 0.25
    }));
  }

  function setupInputListeners(canvas) {
    const syncViewportSize = () => {
      if (!renderer || !canvas) return;
      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 600;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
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
      if (UIShell.isLiveEditor()) { selectEditableByClick(e.clientX, e.clientY); return; }
      if (!state.started || UIShell.isPaused() || state.cutscene || window.Rhythm5Lane.isActive()) return;
      if (e.button === 0) {
        if (state.drivingVehicle) {
          mouseDragging = true; lastMouseX = e.clientX; lastMouseY = e.clientY;
        } else {
          triggerPunchCombo();
          if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
        }
      } else if (e.button === 2) {
        mouseDragging = true; lastMouseX = e.clientX; lastMouseY = e.clientY;
      }
    });
    window.addEventListener("mouseup", () => { mouseDragging = false; });
    window.addEventListener("mousemove", (e) => {
      if (!state.started || UIShell.isPaused() || state.cutscene) return;
      let dx = 0, dy = 0;
      if (document.pointerLockElement === canvas) {
        dx = e.movementX * 0.0028;
        dy = e.movementY * 0.0022;
      } else if (mouseDragging) {
        dx = (e.clientX - lastMouseX) * 0.004;
        dy = (e.clientY - lastMouseY) * 0.003;
        lastMouseX = e.clientX; lastMouseY = e.clientY;
      } else {
        return;
      }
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
      camera.position.set(Math.sin(elapsed * 0.14) * 38, 17, -18 + Math.cos(elapsed * 0.14) * 44);
      camera.lookAt(0, 4, -22);
      renderer.render(scene, camera);
      return;
    }

    if (!UIShell.isPaused() || UIShell.isLiveEditor()) {
      if (state.cutscene) {
        updateCutscene(dt);
      } else if (!window.Rhythm5Lane.isActive()) {
        if (!UIShell.isLiveEditor()) {
          if (!state.drivingVehicle) updatePlayerOnFoot(dt, elapsed);
          updateVehicles(dt);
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

      if (window.AudioEngine) window.AudioEngine.updateSpatial(player.pos, state.drivingVehicle ? state.drivingVehicle.speed : null, state.drivingVehicle ? state.drivingVehicle.kind : "car");
      UIShell.drawRadar(player.pos, state.drivingVehicle ? (state.drivingVehicle.yaw + Math.PI) : camYaw, getRadarTarget(), vehicles.map(v => ({ x: v.pos.x, z: v.pos.z })));
    }

    renderer.render(scene, camera);
  }

  window.addEventListener("DOMContentLoaded", init);
})();
