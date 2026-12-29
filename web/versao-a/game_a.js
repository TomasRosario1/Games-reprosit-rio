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
       • Bar «Music Box» + Esplanada + Palco (Missão 1)
       • Discoteca «Elocuente» 2 Pisos VIP com público dinâmico (Missão 2)
       • Garagem do Videoclip com portão automático (Side Quest + Reparações)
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
  const SLANT_YAW = 0.589049; // +33.75° exato do PDF (Discoteca Elocuente & Garagem do Pátio NE)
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
    wantedLevel: 0,
    wantedDecayTimer: 0,
    bustTimer: 0,
    elecuenteCompleted: false,
    cctvRevealSeen: false,
    cctvDiscovered: false,
    cctvViewMode: false,
    sideBeggarPhase: "idle",
    sideGaragePhase: "idle",
    hasVipBracelet: false,
    foundQrIds: [],
    radioEasterFound: false,
    substanceEffect: null,
    inventory: [],
    equippedItemId: "punho",
    rainEnabled: false,
    _fameChatterCooldown: 0,
    _saveLoaded: false,
    mouseSens: 1.0,
    invertY: false,
    invertX: false,
    pcLayout: "classic",
    padSens: 1.0,
    padDeadzone: 0.15,
    padInvertY: false,
    padLayout: "standard",
    padVibration: true,
    touchMode: "auto",
    touchSens: 1.0,
    touchSteer: "slide",
    touchScale: "normal",
    touchOpacity: 0.85,
    currentFps: 60,
    baseFov: 60,
    fpsLimit: 0,
    baseResScale: 0.9,
    dynamicResScale: 1.0,
    preset: "med",
    trafficDensity: 1.0,
    lightingQuality: "med",
    waterReflect: "med",
    fogDensity: "normal",
    anisotropy: 4,
    shadowQuality: "off",
    aaMode: "smooth"
  };

  const keys = {};
  // Câmara inicial dentro do Quarto 4 (Nero) olhando para Norte / porta às escuras
  let camYaw = 0.0;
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
  let touchLookActive = false;
  let lastMouseX = 0, lastMouseY = 0;

  let renderer, scene, camera, gltfLoader, texLoader;
  let hemiLight, moonLight, waterMesh, carHeadlight;
  let exteriorRoot = null;
  let exteriorShellGroup = null;
  let defaultAddTarget = null;
  let activeColliderLocId = "exterior";
  let activeLocation = "hero_house";
  const locationGroups = {};
  const locationLights = {};
  const exteriorLights = [];
  const doorPortals = [];
  let doorCooldown = 0;
  let masterplanDoors = [];
  let masterplanUpdateWaterfront = null;
  let masterplanGetSidewalkY = null;
  let masterplanGetForestY = null;
  let masterplanUpdateTrafficLights = null;
  let masterplanSetWetness = null;
  let roulotteCounters = [];
  let masterplanLampPositions = [];
  let barCounters = [];
  let cornerDealers = [];
  let garageRepairCenter = null;
  let rainSystem = null;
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
    loco: window.PlayerLocomotion.createController(Math.PI),
    pos: new THREE.Vector3(-24.30 + HOME_OX, 4.2, 8.30 + HOME_OZ),
    vel: new THREE.Vector3(),
    yaw: Math.PI,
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
  let bedroomLights = [];
  let heroDoors = [];
  let cctvVideoController = null;
  const redArrows = [];
  const signifierRings = [];

  // ---------- TEXTURAS FOTORREALISTAS PBR + TAPETE PERSA DETALHADO ----------
  let trackingHomeTextures = false;
  const homeTexturePromises = [];
  function loadImgTex(fullPath, repX = 1, repY = 1, isColor = true) {
    const key = `${fullPath}_${repX}_${repY}_${isColor}`;
    if (texCache[key]) return texCache[key];
    let resolveTex;
    const ready = new Promise((resolve) => { resolveTex = resolve; });
    const tryLoad = (attempt = 0) => {
      const url = attempt > 0 ? `${fullPath}${fullPath.includes("?") ? "&" : "?"}r=${attempt}` : fullPath;
      return texLoader.load(
        url,
        (loaded) => {
          if (attempt > 0 && loaded && loaded.image) {
            t.image = loaded.image;
            t.needsUpdate = true;
          }
          resolveTex(true);
        },
        undefined,
        () => {
          if (attempt < 2) {
            setTimeout(() => tryLoad(attempt + 1), 220);
          } else {
            resolveTex(false);
          }
        }
      );
    };
    const t = tryLoad(0);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    if (isColor) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 1;
    texCache[key] = t;
    if (trackingHomeTextures) homeTexturePromises.push(ready);
    return t;
  }

  // Converte materiais PBR pesados (MeshStandardMaterial) para MeshLambertMaterial suave estilo GTA SA Mobile
  const GROUND_ANISO_RE = /road|asphalt|estrada|pave|calcada|pink|ground|sidewalk|street|floor|chao|passeio|faixa/i;
  function getTargetAnisoForMat(mat, meshName = "") {
    const label = `${meshName || ""} ${mat?.name || ""} ${mat?.map?.name || ""}`;
    if (GROUND_ANISO_RE.test(label)) {
      return Math.min(renderer?.capabilities?.getMaxAnisotropy?.() || 4, 4);
    }
    return 1;
  }

  function toLambertMaterial(mat, isSkinned = false, meshName = "", skipAutoGrain = false) {
    if (!mat) return mat;
    if (Array.isArray(mat)) return mat.map(m => toLambertMaterial(m, isSkinned, meshName, skipAutoGrain));
    const targetAniso = getTargetAnisoForMat(mat, meshName);
    if (mat.isMeshLambertMaterial || mat.isMeshBasicMaterial || mat.isShaderMaterial || mat.isPointsMaterial || mat.isSpriteMaterial) {
      if (mat.map && mat.map.anisotropy !== targetAniso) { mat.map.anisotropy = targetAniso; mat.map.needsUpdate = true; }
      return mat;
    }
    if (!mat.isMeshStandardMaterial) return mat;
    if (mat.map && mat.map.anisotropy !== targetAniso) { mat.map.anisotropy = targetAniso; mat.map.needsUpdate = true; }
    const opts = {
      color: mat.color ? mat.color.clone() : new THREE.Color(0xffffff),
      map: mat.map || null,
      emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
      emissiveMap: mat.emissiveMap || null,
      emissiveIntensity: mat.emissiveIntensity !== undefined ? mat.emissiveIntensity : 1,
      transparent: !!mat.transparent,
      opacity: mat.opacity !== undefined ? mat.opacity : 1,
      alphaTest: mat.alphaTest || 0,
      side: mat.side !== undefined ? mat.side : THREE.FrontSide,
      depthWrite: mat.depthWrite !== undefined ? mat.depthWrite : true,
      depthTest: mat.depthTest !== undefined ? mat.depthTest : true,
      polygonOffset: !!mat.polygonOffset,
      polygonOffsetFactor: mat.polygonOffsetFactor || 0,
      polygonOffsetUnits: mat.polygonOffsetUnits || 0,
      vertexColors: !!mat.vertexColors,
      skinning: !!isSkinned || !!mat.skinning,
      morphTargets: !!mat.morphTargets,
      fog: mat.fog !== undefined ? mat.fog : true
    };
    const lam = new THREE.MeshLambertMaterial(opts);
    if (mat.name) lam.name = mat.name;
    if (!skipAutoGrain && !isSkinned && !lam.map && !lam.emissiveMap && window.PS2TextureLib?.applyAutoGrain) {
      window.PS2TextureLib.applyAutoGrain(lam, meshName);
    }
    return lam;
  }

  function convertSceneToLambert(root) {
    if (!root) return;
    const cache = new Map();
    root.traverse(ch => {
      if (!ch.isMesh || !ch.material) return;
      const isSk = !!ch.isSkinnedMesh;
      if (Array.isArray(ch.material)) {
        ch.material = ch.material.map(m => {
          if (!m) return m;
          const k = m.uuid + (isSk ? "_sk" : "");
          if (!cache.has(k)) cache.set(k, toLambertMaterial(m, isSk, ch.name));
          return cache.get(k);
        });
      } else {
        const k = ch.material.uuid + (isSk ? "_sk" : "");
        if (!cache.has(k)) cache.set(k, toLambertMaterial(ch.material, isSk, ch.name));
        ch.material = cache.get(k);
      }
    });
  }

  // Sombra de contacto falsa estilo GTA SA (1 textura radial + 1 geometria partilhadas = quase custo zero!)
  let blobShadowTex = null;
  let blobShadowGeo = null;
  let blobShadowMat = null;
  function attachBlobShadow(parent, width, depth, yOffset = 0.03) {
    if (!parent || !THREE) return null;
    if (!blobShadowTex) {
      const c = document.createElement("canvas");
      c.width = 64; c.height = 64;
      const g = c.getContext("2d");
      const gr = g.createRadialGradient(32, 32, 6, 32, 32, 31);
      gr.addColorStop(0, "rgba(0,0,0,0.82)");
      gr.addColorStop(0.55, "rgba(0,0,0,0.46)");
      gr.addColorStop(1, "rgba(0,0,0,0.0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      blobShadowTex = new THREE.CanvasTexture(c);
    }
    if (!blobShadowGeo) {
      blobShadowGeo = new THREE.PlaneGeometry(1, 1);
      blobShadowGeo.rotateX(-Math.PI / 2);
    }
    if (!blobShadowMat) {
      blobShadowMat = new THREE.MeshBasicMaterial({
        map: blobShadowTex,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
    }
    const s = new THREE.Mesh(blobShadowGeo, blobShadowMat);
    s.scale.set(width, 1, depth);
    s.position.y = yOffset;
    s.renderOrder = 1;
    s.userData.noMerge = true;
    parent.add(s);
    return s;
  }

  // Fusão estática espacial por material (140m × 140m) para derrubar draw calls na rua preservando frustum culling!
  const EXT_SKIP_NAME_RE = /Cacilheiro|Gate|Cancela|Barreira|GarageDoor|Water|Tejo|Portal|Ring|Marker|TrafficLight|Semaforo|Beacon|DoorPivot|Lamp/i;
  function hasSkipAncestor(obj, stopAt, re) {
    let cur = obj;
    while (cur && cur !== stopAt) {
      if (cur.name && re.test(cur.name)) return true;
      cur = cur.parent;
    }
    return false;
  }

  function copyAttrFloats(attr, dst, dstVertOff, itemSize) {
    if (!attr || !dst) return;
    if (!attr.isInterleavedBufferAttribute && attr.array && attr.array.length === attr.count * itemSize) {
      dst.set(attr.array, dstVertOff * itemSize);
      return;
    }
    const base = dstVertOff * itemSize;
    for (let vi = 0; vi < attr.count; vi++) {
      const o = base + vi * itemSize;
      dst[o] = attr.getX(vi);
      if (itemSize >= 2) dst[o + 1] = attr.getY(vi);
      if (itemSize >= 3) dst[o + 2] = attr.getZ(vi);
    }
  }

  function mergeBucketsIntoGroup(group, buckets, opts = {}) {
    const invGroup = new THREE.Matrix4().copy(group.matrixWorld).invert();
    const relMat = new THREE.Matrix4();
    const toRemove = [];
    const camWallSet = opts.camWallSet || null;
    const prefix = opts.prefix || "MergedExt_";

    buckets.forEach(({ mat, meshes, hasCamWall }) => {
      if (meshes.length < 2) return;
      const geos = [];
      let totalVerts = 0;
      const useColors = !!mat.vertexColors && meshes.every(m => !!m.geometry.getAttribute("color"));
      if (mat.vertexColors && !useColors) return;

      for (let i = 0; i < meshes.length; i++) {
        const m = meshes[i];
        let g = null;
        try {
          g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
          relMat.multiplyMatrices(invGroup, m.matrixWorld);
          g.applyMatrix4(relMat);
        } catch (err) {
          if (g) g.dispose();
          continue;
        }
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
      const colArr = useColors ? new Float32Array(totalVerts * 3) : null;
      let off = 0;
      for (let i = 0; i < geos.length; i++) {
        const g = geos[i];
        const pAttr = g.getAttribute("position");
        const nAttr = g.getAttribute("normal");
        const uAttr = g.getAttribute("uv");
        copyAttrFloats(pAttr, posArr, off, 3);
        copyAttrFloats(nAttr, normArr, off, 3);
        copyAttrFloats(uAttr, uvArr, off, 2);
        if (colArr) copyAttrFloats(g.getAttribute("color"), colArr, off, 3);
        off += pAttr.count;
        g.dispose();
      }
      const mergedGeo = new THREE.BufferGeometry();
      mergedGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
      mergedGeo.setAttribute("normal", new THREE.BufferAttribute(normArr, 3));
      mergedGeo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
      if (colArr) mergedGeo.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
      mergedGeo.computeBoundingBox();
      mergedGeo.computeBoundingSphere();

      const mergedMesh = new THREE.Mesh(mergedGeo, mat);
      mergedMesh.name = `${prefix}${mat.uuid.slice(0, 6)}`;
      mergedMesh.receiveShadow = false;
      mergedMesh.castShadow = false;
      if (hasCamWall && camWallSet) {
        const bb = mergedGeo.boundingBox;
        if (bb) {
          mergedMesh.userData._cx = (bb.min.x + bb.max.x) * 0.5;
          mergedMesh.userData._cz = (bb.min.z + bb.max.z) * 0.5;
          mergedMesh.userData._rad = Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 0.5 + 8;
        }
        cameraWallMeshes.push(mergedMesh);
      }
      group.add(mergedMesh);
    });

    for (let i = 0; i < toRemove.length; i++) {
      const m = toRemove[i];
      if (m.parent) m.parent.remove(m);
    }
  }

  function optimizeStaticExteriorGroup(group, skipObjs = []) {
    if (!group) return;
    group.updateMatrixWorld(true);
    const skipSet = new Set();
    skipObjs.forEach(o => { if (o) o.traverse(ch => skipSet.add(ch)); });
    const camWallSet = new Set(cameraWallMeshes);
    const buckets = new Map();
    const CELL_SIZE = 140;
    const tmpCenter = new THREE.Vector3();
    const tmpBox = new THREE.Box3();

    group.traverse(ch => {
      if (!ch.isMesh || skipSet.has(ch)) return;
      if (ch.isSkinnedMesh || ch.isInstancedMesh || Array.isArray(ch.material)) return;
      if (!ch.geometry || !ch.material || ch.morphTargetInfluences) return;
      if (ch.userData?.noMerge || ch.userData?.animated || ch.userData?.editable) return;
      if (hasSkipAncestor(ch, group, EXT_SKIP_NAME_RE)) return;

      if (!ch.geometry.boundingBox) ch.geometry.computeBoundingBox();
      tmpBox.copy(ch.geometry.boundingBox).applyMatrix4(ch.matrixWorld);
      tmpBox.getCenter(tmpCenter);
      const cellX = Math.floor(tmpCenter.x / CELL_SIZE);
      const cellZ = Math.floor(tmpCenter.z / CELL_SIZE);
      const key = `${ch.material.uuid}_${cellX}_${cellZ}`;
      if (!buckets.has(key)) buckets.set(key, { mat: ch.material, meshes: [], hasCamWall: false });
      const b = buckets.get(key);
      b.meshes.push(ch);
      if (camWallSet.has(ch)) b.hasCamWall = true;
    });

    mergeBucketsIntoGroup(group, buckets, { camWallSet, prefix: "MergedExt_" });
  }

  // Fusão das peças estáticas internas dos veículos (.GLB pesados como car_blender.glb com 36 malhas!)
  const VEH_SKIP_PART_RE = /wheel|roda|tire|pneu|rim|jante|porta|door|hood|capot|trunk|mala|bumper|para|glass|vidro|window|windshield|light|farol/i;
  function mergeStaticVehicleParts(root) {
    if (!root) return;
    root.updateMatrixWorld(true);
    const buckets = new Map();
    root.traverse(ch => {
      if (!ch.isMesh || ch.isSkinnedMesh || ch.isInstancedMesh || Array.isArray(ch.material)) return;
      if (!ch.geometry || !ch.material || ch.morphTargetInfluences) return;
      if (hasSkipAncestor(ch, root, VEH_SKIP_PART_RE)) return;
      const key = ch.material.uuid;
      if (!buckets.has(key)) buckets.set(key, { mat: ch.material, meshes: [], hasCamWall: false });
      buckets.get(key).meshes.push(ch);
    });
    mergeBucketsIntoGroup(root, buckets, { prefix: "MergedCar_" });
  }

  function makePBR(colorPath, normalPath, repX = 1, repY = 1, extra = {}) {
    const opts = {
      map: loadImgTex(colorPath, repX, repY, true),
      color: extra.color !== undefined ? extra.color : 0xffffff
    };
    if (extra.emissiveMap) {
      opts.emissiveMap = loadImgTex(extra.emissiveMap, repX, repY, true);
      opts.emissive = new THREE.Color(extra.emissiveColor || 0xffc670);
      opts.emissiveIntensity = extra.emissiveIntensity !== undefined ? extra.emissiveIntensity : 0.88;
    }
    if (extra.side) opts.side = extra.side;
    if (extra.transparent) { opts.transparent = true; opts.alphaTest = extra.alphaTest || 0; }
    return new THREE.MeshLambertMaterial(opts);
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

  function resolveLocIdForCollider() {
    if (activeColliderLocId) return activeColliderLocId;
    if (defaultAddTarget) {
      for (const k in locationGroups) {
        if (locationGroups[k] === defaultAddTarget) return k;
      }
    }
    return "exterior";
  }

  function addCollider(minX, maxX, minZ, maxZ, minY = -2, maxY = 30, poly = null, explicitLocId = null) {
    const locId = explicitLocId || resolveLocIdForCollider();
    const c = { minX, maxX, minZ, maxZ, minY, maxY, poly, locId, disabled: false };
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
    return c;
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

  // ---------- CONTEXTO PARTILHADO PARA OS MÓDULOS DE VERSÃO A & CHUVA NOTURNA ----------
  const gameCtx = {
    THREE,
    TEX_BASE,
    PBR_BASE,
    HOME_OX,
    HOME_OZ,
    SLANT_YAW,
    EL_CX,
    EL_CZ,
    elToWorld,
    worldToEl,
    GAR_CX,
    GAR_CZ,
    garToWorld,
    worldToGar,
    PA_CX,
    PA_CZ,
    PA_YAW,
    paToWorld,
    worldToPa,
    HUMAN_CATALOG,
    state,
    player,
    vehicles,
    npcs,
    missionNpcs,
    clubDancers,
    clubSpotlights,
    locationGroups,
    locationLights,
    exteriorLights,
    doorPortals,
    redArrows,
    signifierRings,
    cameraWallMeshes,
    osmBuildingMeshes,
    osmSectorGroups,
    get scene() { return scene; },
    get camera() { return camera; },
    get hemiLight() { return hemiLight; },
    get moonLight() { return moonLight; },
    get masterplanGetSidewalkY() { return masterplanGetSidewalkY; },
    get masterplanGetForestY() { return masterplanGetForestY; },
    makeBox,
    addCollider,
    makePBR,
    loadImgTex,
    createPersianRugTexture,
    createLisbonGlassDoorTexture,
    registerEditable,
    createRedObjectArrow,
    createHumanInstance,
    attachBlobShadow,
    queryCollidersNear,
    resolveCollisions,
    getCarGroundY,
    updateDynamicLightPool,
    setActiveLocation,
    startDoorTransition,
    startCutscene,
    completeCurrentMission,
    findNearestDrivableVehicle,
    handleVehicleToggleF,
    getNPCGroundY,
    addWanted: (delta = 1, reason = "") => window.GameWorldNPCs?.addWanted?.(gameCtx, delta, reason),
    saveGame: (reason = "auto") => window.GameMissionRuntime?.saveGame?.(gameCtx, reason),
    seedTrafficNearPlayer: () => ensureVehiclesPopulatedAndSeeded(true),
    onLocationChanged: (targetLoc, prevLoc, entering) => {
      ensureVehiclesPopulatedAndSeeded(targetLoc === "exterior");
      window.GameMissionRuntime?.saveGame?.(gameCtx, entering ? ("enter_" + targetLoc) : ("exit_" + prevLoc));
    },
    refs: {
      get activeLocation() { return activeLocation; },
      set activeLocation(v) { activeLocation = v; },
      get propsFX() { return propsFX; },
      get doorCooldown() { return doorCooldown; },
      set doorCooldown(v) { doorCooldown = v; },
      get defaultAddTarget() { return defaultAddTarget; },
      set defaultAddTarget(v) { defaultAddTarget = v; },
      get activeColliderLocId() { return activeColliderLocId; },
      set activeColliderLocId(v) { activeColliderLocId = v; },
      get heroDoors() { return heroDoors; },
      set heroDoors(v) { heroDoors = v; },
      get bedroomLights() { return bedroomLights; },
      set bedroomLights(v) { bedroomLights = v; },
      get cctvVideoController() { return cctvVideoController; },
      set cctvVideoController(v) { cctvVideoController = v; },
      get exteriorRoot() { return exteriorRoot; },
      set exteriorRoot(v) { exteriorRoot = v; },
      get exteriorShellGroup() { return exteriorShellGroup; },
      set exteriorShellGroup(v) { exteriorShellGroup = v; },
      get camYaw() { return camYaw; },
      set camYaw(v) { camYaw = v; },
      get camPitch() { return camPitch; },
      set camPitch(v) { camPitch = v; },
      get elevatorCabin() { return elevatorCabin; },
      set elevatorCabin(v) { elevatorCabin = v; },
      get ceilingFanBlades() { return ceilingFanBlades; },
      set ceilingFanBlades(v) { ceilingFanBlades = v; },
      get garageDoorMesh() { return garageDoorMesh; },
      set garageDoorMesh(v) { garageDoorMesh = v; },
      get bedroomLampLight() { return bedroomLampLight; },
      set bedroomLampLight(v) { bedroomLampLight = v; },
      get blueCylinderMarker() { return blueCylinderMarker; },
      set blueCylinderMarker(v) { blueCylinderMarker = v; },
      get goldTargetMarker() { return goldTargetMarker; },
      set goldTargetMarker(v) { goldTargetMarker = v; },
      get goldNpcArrow() { return goldNpcArrow; },
      set goldNpcArrow(v) { goldNpcArrow = v; },
      get waterMesh() { return waterMesh; },
      set waterMesh(v) { waterMesh = v; },
      get masterplanUpdateWaterfront() { return masterplanUpdateWaterfront; },
      set masterplanUpdateWaterfront(v) { masterplanUpdateWaterfront = v; },
      get masterplanDoors() { return masterplanDoors; },
      set masterplanDoors(v) { masterplanDoors = v; },
      get masterplanUpdateTrafficLights() { return masterplanUpdateTrafficLights; },
      set masterplanUpdateTrafficLights(v) { masterplanUpdateTrafficLights = v; },
      get masterplanSetWetness() { return masterplanSetWetness; },
      set masterplanSetWetness(v) { masterplanSetWetness = v; },
      get roulotteCounters() { return roulotteCounters; },
      set roulotteCounters(v) { roulotteCounters = v; },
      get barCounters() { return barCounters; },
      set barCounters(v) { barCounters = v; },
      get cornerDealers() { return cornerDealers; },
      set cornerDealers(v) { cornerDealers = v; },
      get garageRepairCenter() { return garageRepairCenter; },
      set garageRepairCenter(v) { garageRepairCenter = v; },
      get carFX() { return carFX; },
      set carFX(v) { carFX = v; },
      get trafficAI() { return trafficAI; },
      set trafficAI(v) { trafficAI = v; }
    }
  };

  function buildRainSystem() {
    if (!scene || rainSystem) return;
    const count = 520;
    const coords = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      coords[i * 3]     = (Math.random() - 0.5) * 56;
      coords[i * 3 + 1] = Math.random() * 26;
      coords[i * 3 + 2] = (Math.random() - 0.5) * 56;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(coords, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xaad4ff,
      size: 0.14,
      transparent: true,
      opacity: 0.52,
      depthWrite: false
    });
    rainSystem = new THREE.Points(geo, mat);
    rainSystem.frustumCulled = false;
    rainSystem.visible = false;
    scene.add(rainSystem);
  }

  function updateRainSystem(dt) {
    if (!rainSystem) return;
    if (!state.rainEnabled || activeLocation !== "exterior") {
      rainSystem.visible = false;
      return;
    }
    rainSystem.visible = true;
    const ref = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
    rainSystem.position.set(ref.x, 0, ref.z);
    const posAttr = rainSystem.geometry.attributes.position;
    const arr = posAttr.array;
    for (let i = 1; i < arr.length; i += 3) {
      arr[i] -= 19.5 * dt;
      if (arr[i] < 0) arr[i] += 26;
    }
    posAttr.needsUpdate = true;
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
    //    Os edifícios heróis visitáveis (Casa de Nero, Music Box R/C, Elocuente e Garagem)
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
      ["hero_house", "musicbox", "pensao", "elecuente", "tasca", "beggar_house", "cctv_room"].forEach(id => {
        const grp = new THREE.Group();
        scene.add(grp);
        locationGroups[id] = grp;
        locationLights[id] = [];
      });
      waterMesh = mp.waterMesh || null;
      masterplanDoors = mp.doors || [];
      masterplanUpdateWaterfront = mp.updateWaterfront || null;
      masterplanGetSidewalkY = mp.getSidewalkY || null;
      masterplanGetForestY = mp.getForestTerrainY || null;
      masterplanUpdateTrafficLights = mp.updateTrafficLights || null;
      masterplanSetWetness = mp.setWetness || null;
      roulotteCounters = mp.roulotteCounters || [];
      masterplanLampPositions = mp.lampPositions || [];
      if (state.rainEnabled && masterplanSetWetness) masterplanSetWetness(1.0);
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
    buildRainSystem();
  }

  // ---------- INTERIORES, VENUES & PORTAIS DE PORTA (interiors.js) ----------
  function buildPredioPinkStreet() { window.GameInteriors?.buildPredioPinkStreet?.(gameCtx); }
  function buildVenues() { window.GameInteriors?.buildVenues?.(gameCtx); }
  function buildDoorPortals() { window.GameInteriors?.buildDoorPortals?.(gameCtx); }
  function setActiveLocation(locId) { window.GameInteriors?.setActiveLocation?.(gameCtx, locId); }
  function startDoorTransition(portal, entering) { window.GameInteriors?.startDoorTransition?.(gameCtx, portal, entering); }
  function updateDoorTransition(dt) { return window.GameInteriors?.updateDoorTransition?.(gameCtx, dt) || false; }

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
    // Cilindro vermelho estilo GTA SA para sinalizar missões ativas (início e objetivo)
    const canvas = document.createElement("canvas");
    canvas.width = 64; canvas.height = 128;
    const c = canvas.getContext("2d");
    const grad = c.createLinearGradient(0, 128, 0, 0);
    grad.addColorStop(0.0, "rgba(235, 30, 42, 0.94)");
    grad.addColorStop(0.45, "rgba(235, 30, 42, 0.48)");
    grad.addColorStop(1.0, "rgba(235, 30, 42, 0.0)");
    c.fillStyle = grad; c.fillRect(0, 0, 64, 128);
    const tex = new THREE.CanvasTexture(canvas);
    blueCylinderMarker = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 1.95, 24, 1, true),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    blueCylinderMarker.position.set(-371.5, 1.06, 44.0);
    scene.add(blueCylinderMarker);

    // Segundo cilindro vermelho GTA SA (objetivo de missão)
    goldTargetMarker = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.22, 2.05, 24, 1, true),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    goldTargetMarker.visible = false;
    scene.add(goldTargetMarker);

    // Seta vermelha flutuante apontando para o local/NPC da missão ativa (GTA SA)
    goldNpcArrow = new THREE.Group();
    const gArrMat = new THREE.MeshBasicMaterial({ color: 0xef232d });
    const gCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 8), gArrMat);
    gCone.rotation.x = Math.PI; gCone.position.y = -0.16; goldNpcArrow.add(gCone);
    const gStem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.36, 8), gArrMat);
    gStem.position.y = 0.24; goldNpcArrow.add(gStem);
    goldNpcArrow.visible = false;
    scene.add(goldNpcArrow);

    // Círculos AZUIS no chão para objetos utilizáveis / pós-missão (sem seta; zero z-fighting!)
    createSignifierRing(-41.90 + HOME_OX, 4.245, 9.50 + HOME_OZ, 0x38bdf8, 0.72, "hero_house"); // Piano (1.º Direito · Sala)
    createSignifierRing(-25.0 + HOME_OX,  8.425, HOME_OZ,        0x38bdf8, 0.78, "hero_house"); // Elevador (2.º Andar)
    createSignifierRing(-25.0 + HOME_OX,  4.225, HOME_OZ,        0x38bdf8, 0.78, "hero_house"); // Elevador (1.º Andar)
    createSignifierRing(-25.8 + HOME_OX,  0.205, HOME_OZ,        0x38bdf8, 0.78, "hero_house"); // Elevador (Átrio R/C)
    createSignifierRing(-12.8,           0.555, -12.2,          0x38bdf8, 0.92, "musicbox");   // Palco Music Box (M1 -> azul após missão)
    const djRingW = elToWorld(1.2, -1.0);
    createSignifierRing(djRingW.x,       5.12,  djRingW.z,      0x38bdf8, 0.95, "elecuente");  // Palco VIP 2.º Piso (Elocuente -> azul após missão)
    createSignifierRing(222.0,           80.20, -15.20,         0x38bdf8, 0.85, "cctv_room");  // Conjunto de monitores CCTV (azul após descoberta)
  }

  // ---------- CARREGAMENTO DOS 20 MODELOS HUMANOS REAIS (person_00..19.glb) + FROTA 3D ----------
  function smoothMaterialsAndNormalize(root, targetHeight, isVehicle = false, targetLen = 4.2, frontRotY = 0) {
    const disposedTex = new Set();
    const matCache = new Map();
    root.traverse(ch => {
      if (ch.isMesh) {
        ch.castShadow = true;
        ch.receiveShadow = true;
        const isSk = !!ch.isSkinnedMesh;
        const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
        const nextMats = mats.map(m => {
          if (!m) return m;
          const k = m.uuid + (isSk ? "_sk" : "");
          if (matCache.has(k)) return matCache.get(k);
          if (m.isMeshStandardMaterial) {
            ["normalMap", "roughnessMap", "metalnessMap", "aoMap", "bumpMap", "displacementMap"].forEach(prop => {
              const dm = m[prop];
              if (dm) {
                if (!disposedTex.has(dm.uuid) && typeof dm.dispose === "function") {
                  disposedTex.add(dm.uuid);
                  dm.dispose();
                }
                m[prop] = null;
              }
            });
          }
          if (m.map) {
            m.map.magFilter = THREE.LinearFilter;
            m.map.minFilter = THREE.LinearMipmapLinearFilter;
            m.map.anisotropy = 1;
            m.map.needsUpdate = true;
          }
          const conv = toLambertMaterial(m, isSk, ch.name, true);
          if (conv.map && conv.map.anisotropy !== 1) conv.map.anisotropy = 1;
          matCache.set(k, conv);
          return conv;
        });
        ch.material = Array.isArray(ch.material) ? nextMats : nextMats[0];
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

  async function loadGLTFAsync(url, retries = 3) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const reqUrl = attempt > 0 ? `${url}${url.includes("?") ? "&" : "?"}r=${attempt}` : url;
      const gltf = await new Promise((resolve) => {
        gltfLoader.load(reqUrl, g => resolve(g), undefined, () => resolve(null));
      });
      if (gltf) return gltf;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    }
    return null;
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
          ch.material = toLambertMaterial(ch.material.clone(), ch.isSkinnedMesh, "", true);
          if (ch.material.map) {
            ch.material.map.magFilter = THREE.LinearFilter;
            ch.material.map.minFilter = THREE.LinearMipmapLinearFilter;
            ch.material.map.anisotropy = 1;
            ch.material.map.needsUpdate = true;
          }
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
    if (ent.customCharIdx !== undefined && window.CustomTextureChars?.applyVariantToHuman) {
      window.CustomTextureChars.applyVariantToHuman(THREE, inst, ent.customCharIdx, ent.customVariantIdx || 0);
    }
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
      for (const se of (window.GameStoryExpansion?.getStoryEntities?.() || [])) upgradeEntityHumanModel(se, se.mode || "idle");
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
          ch.material = toLambertMaterial(ch.material.clone(), ch.isSkinnedMesh, ch.name, true);
          if (ch.material.map) {
            const maxAniso = renderer?.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
            ch.material.map.magFilter = THREE.LinearFilter;
            ch.material.map.minFilter = THREE.LinearMipmapLinearFilter;
            ch.material.map.anisotropy = Math.min(4, maxAniso || 4);
            ch.material.map.needsUpdate = true;
          }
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
    const track = (p, label) => p.then(r => { window.LoadingScreen?.step(`A carregar ${label}...`); return r; });
    // Prioridade máxima: garantir o protagonista humano real (nunca cilindro)
    let protag = await track(loadGLTFAsync(BASE_CHAR_DIR + "nero_real.glb?v=1", 4), "Nero Dancho 3D");
    if (!protag) protag = await loadGLTFAsync(BASE_CHAR_DIR + "personagem_m_andar.glb", 3);
    if (!protag) protag = await loadGLTFAsync(BASE_CHAR_DIR + "personagem_m_rigged.glb", 3);
    if (!protag) protag = await loadGLTFAsync(HUMAN_CHAR_DIR + "person_00.glb", 3);
    if (protag) templates.protag = { scene: protag.scene, clips: protag.animations || [] };

    // Carregar peões iniciais em lote suave para não saturar o servidor local
    await Promise.all([
      track(loadHumanGLB(0), "Habitantes Pink Street (1/6)"),
      loadHumanGLB(1),
      loadHumanGLB(4),
      track(loadHumanGLB(10), "Habitantes Pink Street (4/6)"),
      loadHumanGLB(11),
      loadHumanGLB(14)
    ]);

    // Carregar veículos base em lote separado
    const [monza, carB, carS, carH] = await Promise.all([
      track(loadGLTFAsync(VEH_BASE + "monza_sle_84.glb"), "Monza SL/E 84"),
      track(loadGLTFAsync(VEH_BASE + "car_blender.glb"), "Táxi de Lisboa"),
      track(loadGLTFAsync(VEH_BASE + "car.gltf"), "Sedan Urbano"),
      track(loadGLTFAsync(VEH_BASE + "car_hatchback.gltf"), "Hatchback Cais")
    ]);

    if (monza) {
      templates.monza = smoothMaterialsAndNormalize(monza.scene, 1.4, true, 4.28, Math.PI);
      try { mergeStaticVehicleParts(templates.monza); } catch (err) { console.warn("[MergeFallback monza]", err); }
    }
    if (carB) {
      templates.carBlender = smoothMaterialsAndNormalize(carB.scene, 1.4, true, 4.25, Math.PI);
      try { mergeStaticVehicleParts(templates.carBlender); } catch (err) { console.warn("[MergeFallback carBlender]", err); }
    }
    if (carS) templates.carSedan = smoothMaterialsAndNormalize(carS.scene, 1.4, true, 4.2, 0);
    if (carH) templates.carHatch = smoothMaterialsAndNormalize(carH.scene, 1.4, true, 3.95, 0);

    try { spawnPlayer(state.protagonist); } catch (err) { console.error("[spawnPlayer]", err); }
    try { spawnWorldNPCs(); } catch (err) { console.error("[spawnWorldNPCs]", err); }
    try { window.GameStoryExpansion?.initWorld?.(gameCtx); } catch (err) { console.error("[StoryExpansion.initWorld]", err); }
    try { populateVehicles(); } catch (err) { console.error("[populateVehicles]", err); }
    try { setActiveLocation("hero_house"); } catch (err) { console.error("[setActiveLocation]", err); }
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
    if (!player.blobShadow) player.blobShadow = attachBlobShadow(player.group, 0.82, 0.82, 0.025);
    player.group.add(inst.root);
  }

  // ---------- POVOAMENTO, GRUPO URBANO & SISTEMA PSP (world_npcs.js) ----------
  function getNPCGroundY(x, z) { return window.GameWorldNPCs ? window.GameWorldNPCs.getNPCGroundY(gameCtx, x, z) : 0.05; }
  function spawnWorldNPCs() { window.GameWorldNPCs?.spawnWorldNPCs?.(gameCtx); }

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
    if (masterplanGetForestY) {
      const fy = masterplanGetForestY(x, z);
      if (fy > 0.06) return fy + 0.06;
    }
    return 0.06;
  }

  // Silhueta automóvel LOD1 estilo GTA SA (1 única malha / 1 Draw Call, ~80 triângulos para carros distantes!)
  function createVehicleLod1Mesh(vSize, colorHex, isTaxi = false) {
    const w = Math.max(1.5, Math.min(2.2, vSize.x || 1.8));
    const h = Math.max(1.15, Math.min(2.0, vSize.y || 1.4));
    const l = Math.max(3.3, Math.min(5.0, vSize.z || 4.2));
    const hw = w * 0.5, hl = l * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-hl, h * 0.16);
    shape.lineTo(hl, h * 0.16);
    shape.lineTo(hl, h * 0.44);
    shape.lineTo(hl * 0.88, h * 0.55);
    shape.lineTo(hl * 0.44, h * 0.58);
    shape.lineTo(hl * 0.18, h * 0.98);
    shape.lineTo(-hl * 0.46, h * 0.98);
    shape.lineTo(-hl * 0.72, h * 0.59);
    shape.lineTo(-hl, h * 0.56);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false, curveSegments: 1 });
    geo.translate(0, 0, -hw);
    geo.rotateY(-Math.PI * 0.5);
    geo.computeVertexNormals();
    const col = isTaxi ? 0x164a2e : (colorHex ? new THREE.Color(colorHex).getHex() : 0x5c6670);
    const mat = new THREE.MeshLambertMaterial({ color: col });
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    m.userData.isLod1 = true;
    return m;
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
      else if (kind === "taxi") tpl = (opts.ai && templates.carSedan) ? templates.carSedan : (templates.carBlender || templates.carSedan || templates.monza);
      else if (kind === "hatch" || kind === "coupe") tpl = templates.carHatch || templates.carBlender || templates.monza;
      else tpl = templates.carSedan || templates.carBlender || templates.monza;
      if (tpl) {
        const clone = tpl.clone(true);
        tintVehicleModel(clone, opts.colorHex, kind === "taxi");
        bodyHolder.add(clone);
        cloneRef = clone;
      }
    }

    if (cloneRef) {
      cloneRef.traverse(ch => {
        if (ch.isMesh && !ch.material?.transparent) {
          ch.castShadow = true;
          ch.receiveShadow = true;
        }
      });
    }

    const groundY = getCarGroundY(opts.x, opts.z);
    g.position.set(opts.x, groundY, opts.z);
    g.rotation.y = opts.yaw || 0;
    g.visible = !opts.streetStream;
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
    const lightParts = [];
    const initLightVis = !!opts.ai;

    headXs.forEach(hx => {
      const fHit = probeLocalSurface(hx, frontYBase, true, vBox.max.z * 0.94);
      const rHit = probeLocalSurface(hx, rearYBase, false, vBox.min.z * 0.94);
      noseZ = fHit.z;
      lightY = fHit.y;

      const lens = new THREE.Mesh(new THREE.BoxGeometry(lensW, lensH, 0.014), headMat);
      lens.position.set(hx, fHit.y, fHit.z); lens.visible = initLightVis; bodyHolder.add(lens); headLensMeshes.push(lens); lightParts.push(lens);
      const hHalo = new THREE.Sprite(headHaloMat);
      hHalo.position.set(hx, fHit.y, fHit.z + 0.025); hHalo.scale.set(1.08, 1.08, 1); hHalo.visible = initLightVis; bodyHolder.add(hHalo); headHaloSprites.push(hHalo); lightParts.push(hHalo);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(hx, fHit.y - 0.12, fHit.z + 5.75); beam.rotation.x = 0.06; beam.visible = initLightVis; bodyHolder.add(beam); lightParts.push(beam);

      const tail = new THREE.Mesh(new THREE.BoxGeometry(lensW * 0.92, lensH * 0.92, 0.014), tailMat);
      tail.position.set(hx, rHit.y, rHit.z); tail.visible = initLightVis; bodyHolder.add(tail); tailLensMeshes.push(tail); lightParts.push(tail);
      const tHalo = new THREE.Sprite(tailHaloMat);
      tHalo.position.set(hx, rHit.y, rHit.z - 0.025); tHalo.scale.set(0.90, 0.90, 1); tHalo.visible = initLightVis; bodyHolder.add(tHalo); lightParts.push(tHalo);
    });
    const roadGlow = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 12.2), roadGlowMat);
    roadGlow.rotation.x = -Math.PI / 2;
    roadGlow.position.set(0, 0.06, noseZ + 5.8);
    roadGlow.visible = initLightVis;
    bodyHolder.add(roadGlow);
    lightParts.push(roadGlow);

    // Sombra de contacto GTA SA sob o carro + malha LOD1 (1 draw call à distância)
    attachBlobShadow(g, vSize.x * 1.12, vSize.z * 1.06, 0.035);
    const lod1Mesh = createVehicleLod1Mesh(vSize, opts.colorHex, kind === "taxi");
    bodyHolder.add(lod1Mesh);

    const v = {
      id: "veh_" + vehicles.length,
      name: opts.name || (window.CarPhysicsFX?.getTune(kind).label || "Monza SL/E 84"),
      kind,
      group: g, bodyHolder, modelRoot: cloneRef, lod1Mesh, pos: g.position,
      yaw: opts.yaw || 0,
      speed: opts.ai ? (opts.cruiseSpeed || 11.0) : 0,
      roll: 0, pitch: 0,
      maxSpeed: 28, accel: 12.5, radius: 1.9,
      noseZ, lightY, headMat, beamMat, tailMat, roadGlowMat, headHaloMat, tailHaloMat,
      headLensMeshes, headHaloSprites, tailLensMeshes, lightParts,
      ai: !!opts.ai,
      streetStream: !!opts.streetStream,
      isHomeDoorCar: !!opts.isHomeDoorCar,
      hasAlarm: !!opts.hasAlarm,
      alarmTimer: 0,
      alarmPulseAcc: 0,
      _wasDriven: false,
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

  // Garante que existe SEMPRE um carro estacionado mesmo à porta da Casa de Nero ao sair de casa
  function ensureHomeDoorCar() {
    const DOOR_X = -370.35, DOOR_Z = 53.6;
    let homeCar = vehicles.find(v => v && v.isHomeDoorCar) || null;
    if (!homeCar) {
      homeCar = createVehicleEntity({
        kind: "monza",
        name: "Monza SL/E 84 (Clássico)",
        x: DOOR_X,
        z: DOOR_Z,
        yaw: 0,
        colorHex: null,
        ai: false,
        isHomeDoorCar: true
      });
      return homeCar;
    }
    if (homeCar === state.drivingVehicle) return homeCar;
    const dist = Math.hypot(homeCar.pos.x - DOOR_X, homeCar.pos.z - DOOR_Z);
    const dmg = homeCar.health !== undefined ? homeCar.health : 100;
    if (dist > 12 || dmg < 35) {
      const gy = getCarGroundY(DOOR_X, DOOR_Z);
      homeCar.pos.set(DOOR_X, gy, DOOR_Z);
      homeCar.yaw = 0;
      homeCar.speed = 0;
      homeCar.vx = 0;
      homeCar.vz = 0;
      homeCar.angVelY = 0;
      homeCar.roll = 0;
      homeCar.pitch = 0;
      homeCar.knockVelTimer = 0;
      homeCar.health = 100;
      if (homeCar.group) {
        homeCar.group.rotation.set(0, 0, 0);
        homeCar.group.visible = true;
      }
      if (homeCar.modelRoot) homeCar.modelRoot.visible = true;
      if (homeCar.lod1Mesh) homeCar.lod1Mesh.visible = false;
    } else if (homeCar.group) {
      homeCar.group.visible = true;
      if (homeCar.modelRoot) homeCar.modelRoot.visible = true;
      if (homeCar.lod1Mesh) homeCar.lod1Mesh.visible = false;
    }
    return homeCar;
  }

  function ensureVehiclesPopulatedAndSeeded(seedNow = false) {
    if (vehicles.length <= 1) {
      try { populateVehicles(); } catch (err) { console.error("[populateVehicles recovery]", err); }
    }
    try { ensureHomeDoorCar(); } catch (err) { console.warn("[ensureHomeDoorCar]", err); }
    if (seedNow && activeLocation === "exterior") {
      trafficAI?.seedAroundPlayer?.(player.pos, camera);
    }
  }

  function populateVehicles() {
    if (vehicles.length > 5 && trafficAI) return;
    // 1. 6 Carros Livres Estacionados Conduzíveis ([F]) na Casa de Nero, Parques e Pátio NE (0 carros a tapar faixas!)
    const hatchGar = garToWorld(42.0, -16.69);
    [
      { kind: "monza",   name: "Monza SL/E 84 (Clássico)",       x: -370.35,    z: 53.6,       yaw: 0,                          colorHex: null, isHomeDoorCar: true },
      { kind: "compact", name: "Compacto Citadino (Parque O.)",  x: -385.0,     z: -34.0,      yaw: Math.PI * 0.5,              colorHex: "#d4a020" },
      { kind: "police",  name: "Polícia Municipal PSP Lisboa",   x: 92.0,       z: 111.2,      yaw: Math.PI,                    colorHex: "#f2f4f8" },
      { kind: "taxi",    name: "Táxi de Lisboa (Parque Sul)",    x: 98.0,       z: 111.2,      yaw: Math.PI,                    colorHex: "#14161b" },
      { kind: "hatch",   name: "Hatchback Vermelho Videoclip",   x: hatchGar.x, z: hatchGar.z, yaw: SLANT_YAW - Math.PI * 0.5,  colorHex: "#b92b27" },
      { kind: "wagon",   name: "Carrinha Familiar Prata",        x: 62.0,       z: 95.4,       yaw: 0,                          colorHex: "#9aa4b2" }
    ].forEach(e => { try { createVehicleEntity({ ...e, ai: false }); } catch (err) { console.warn("[VehSpawn park]", e.name, err); } });

    try { ensureHomeDoorCar(); } catch (err) { console.warn("[VehSpawn home]", err); }

    // 1B. Pelo menos 1 carro conduzível por rua (bermas seguras fora das faixas AI + streaming por proximidade!)
    [
      { kind: "hatch",   name: "Hatchback · Rua do Alecrim Norte",     x: -362.35, z: -4.0,  yaw: 0,               colorHex: "#c0392b" },
      { kind: "sedan",   name: "Sedan · Rua do Alecrim Este (Sul)",    x: -362.35, z: 82.0,  yaw: 0,               colorHex: "#2563eb" },
      { kind: "sedan",   name: "Sedan · Av. Ribeira das Naus Oeste",    x: -210.0, z: 130.75, yaw: Math.PI * 0.5,   colorHex: "#34495e" },
      { kind: "hatch",   name: "Hatchback · Av. Ribeira das Naus",      x: -35.0,  z: 130.75, yaw: Math.PI * 0.5,   colorHex: "#d97706" },
      { kind: "compact", name: "Compacto · Av. Ribeira das Naus Este",  x: 142.0,  z: 130.75, yaw: Math.PI * 0.5,   colorHex: "#2563eb" },
      { kind: "wagon",   name: "Carrinha · Rua Bernardino Costa",       x: 184.57, z: 86.0,   yaw: Math.PI,         colorHex: "#64748b" },
      { kind: "suv",     name: "SUV · Calçada do Ferragial",            x: 276.0,  z: 22.0,   yaw: -0.6,            colorHex: "#1e3a5f" },
      { kind: "sedan",   name: "Sedan · Anel Nordeste",                 x: 280.0,  z: -60.0,  yaw: 0.45,            colorHex: "#4b5563" },
      { kind: "compact", name: "Compacto · Rua da Boavista Oeste",      x: -165.0, z: 58.95,  yaw: -Math.PI * 0.5,  colorHex: "#b45309" },
      { kind: "sedan",   name: "Sedan · Rua da Boavista Este",          x: 120.0,  z: 58.95,  yaw: -Math.PI * 0.5,  colorHex: "#374151" },
      { kind: "hatch",   name: "Hatchback · Travessa do Corpo Santo",   x: -64.0,  z: 3.5,    yaw: -0.75,           colorHex: "#7c2d12" },
      { kind: "pickup",  name: "Pickup · Rua Nova do Carvalho Oeste",   x: -195.0, z: 5.15,   yaw: Math.PI * 0.5,   colorHex: "#7f1d1d" },
      { kind: "wagon",   name: "Carrinha · Rua de São Paulo Oeste",     x: -200.0, z: -43.75, yaw: Math.PI * 0.5,   colorHex: "#0f766e" },
      { kind: "sedan",   name: "Sedan · Rua de São Paulo Este",         x: 45.0,   z: -43.75, yaw: Math.PI * 0.5,   colorHex: "#1f2937" },
      { kind: "compact", name: "Compacto · Rua dos Remolares",          x: -258.15, z: 88.0,  yaw: 0,               colorHex: "#9333ea" },
      // 15 Carros estacionados equilibrados nos 2 parques (8 Parque Sul + 7 Parque Oeste — corredor AI livre!)
      { kind: "sedan",   name: "Sedan · Parque Sul (1)",                x: 41.5,   z: 111.2, yaw: 0,               colorHex: "#475569" },
      { kind: "hatch",   name: "Hatchback · Parque Sul (2)",            x: 45.0,   z: 111.2, yaw: 0,               colorHex: "#b91c1c", hasAlarm: true },
      { kind: "compact", name: "Compacto · Parque Sul (3)",             x: 63.0,   z: 111.2, yaw: 0,               colorHex: "#d97706" },
      { kind: "pickup",  name: "Pickup · Parque Sul (4)",               x: 113.5,  z: 111.2, yaw: 0,               colorHex: "#7c2d12", hasAlarm: true },
      { kind: "sedan",   name: "Sedan · Parque Sul Norte (5)",          x: 41.5,   z: 95.4,  yaw: Math.PI,         colorHex: "#1f2937" },
      { kind: "compact", name: "Compacto · Parque Sul Norte (6)",       x: 46.5,   z: 95.4,  yaw: Math.PI,         colorHex: "#2563eb" },
      { kind: "hatch",   name: "Hatchback · Parque Sul Norte (7)",      x: 76.0,   z: 95.4,  yaw: Math.PI,         colorHex: "#0f766e" },
      { kind: "suv",     name: "SUV · Parque Sul Norte (8)",            x: 112.5,  z: 95.4,  yaw: Math.PI,         colorHex: "#3f3f46", hasAlarm: true },
      { kind: "hatch",   name: "Hatchback · Parque Oeste (1)",          x: -416.0, z: -22.0, yaw: Math.PI * 0.5,   colorHex: "#991b1b" },
      { kind: "sedan",   name: "Sedan · Parque Oeste (2)",              x: -416.0, z: -32.0, yaw: Math.PI * 0.5,   colorHex: "#1d4ed8", hasAlarm: true },
      { kind: "wagon",   name: "Carrinha · Parque Oeste (3)",           x: -416.0, z: -42.0, yaw: Math.PI * 0.5,   colorHex: "#4b5563" },
      { kind: "compact", name: "Compacto · Parque Oeste (4)",           x: -404.0, z: -22.0, yaw: Math.PI * 0.5,   colorHex: "#ca8a04" },
      { kind: "suv",     name: "SUV · Parque Oeste (5)",                x: -404.0, z: -42.0, yaw: Math.PI * 0.5,   colorHex: "#1e3a5f", hasAlarm: true },
      { kind: "pickup",  name: "Pickup · Parque Oeste (6)",             x: -395.0, z: -22.0, yaw: Math.PI * 0.5,   colorHex: "#7c2d12" },
      { kind: "sedan",   name: "Sedan · Parque Oeste (7)",              x: -395.0, z: -42.0, yaw: Math.PI * 0.5,   colorHex: "#334155" },
      // Carros estacionados à porta das casas pela cidade (nas bermas seguras, ~30% com alarme GTA SA!)
      { kind: "sedan",   name: "Sedan · Vizinho Casa de Nero (Sul)",    x: -370.35, z: 72.0,  yaw: 0,               colorHex: "#334155", hasAlarm: true },
      { kind: "hatch",   name: "Hatchback · Vizinho Casa de Nero (Norte)", x: -370.35, z: 24.0, yaw: 0,             colorHex: "#0f766e" },
      { kind: "compact", name: "Compacto · Vizinho Casa de Nero (S2)",  x: -370.35, z: 96.0,  yaw: 0,               colorHex: "#9333ea" },
      { kind: "wagon",   name: "Carrinha · Casas Rua da Boavista (O)",  x: -205.0,  z: 58.95, yaw: -Math.PI * 0.5,  colorHex: "#475569" },
      { kind: "sedan",   name: "Sedan · Casas Rua da Boavista (C)",     x: -75.0,   z: 58.95, yaw: -Math.PI * 0.5,  colorHex: "#1e40af", hasAlarm: true },
      { kind: "compact", name: "Compacto · Casas Rua da Boavista (E)",  x: 15.0,    z: 58.95, yaw: -Math.PI * 0.5,  colorHex: "#dc2626" },
      { kind: "hatch",   name: "Hatchback · Casas Rua da Boavista (E2)", x: 85.0,   z: 58.95, yaw: -Math.PI * 0.5,  colorHex: "#0284c7" },
      { kind: "sedan",   name: "Sedan · Casas Rua de São Paulo (O)",    x: -250.0,  z: -43.75, yaw: Math.PI * 0.5,  colorHex: "#374151" },
      { kind: "wagon",   name: "Carrinha · Casas Rua de São Paulo (C)", x: -95.0,   z: -43.75, yaw: Math.PI * 0.5,  colorHex: "#1e40af", hasAlarm: true },
      { kind: "compact", name: "Compacto · Casas Rua de São Paulo (C2)", x: -20.0,  z: -43.75, yaw: Math.PI * 0.5,  colorHex: "#16a34a" },
      { kind: "hatch",   name: "Hatchback · Casas Rua de São Paulo (E)", x: 105.0,  z: -43.75, yaw: Math.PI * 0.5,  colorHex: "#6d28d9" },
      { kind: "compact", name: "Compacto · Casas Bernardino Costa",     x: 184.57,  z: 102.0, yaw: Math.PI,         colorHex: "#ea580c", hasAlarm: true },
      { kind: "sedan",   name: "Sedan · Casas Bernardino Costa (N)",    x: 184.57,  z: 74.0,  yaw: Math.PI,         colorHex: "#4b5563" },
      { kind: "hatch",   name: "Hatchback · Casas Rua dos Remolares",   x: -258.15, z: 72.0,  yaw: 0,               colorHex: "#be123c" },
      { kind: "sedan",   name: "Sedan · Casas Bairro Noroeste",         x: -362.35, z: -90.0, yaw: Math.PI * 0.5,   colorHex: "#1f2937", hasAlarm: true },
      { kind: "sedan",   name: "Sedan · Casas Av. Ribeira (Oeste)",     x: -295.0,  z: 118.65, yaw: Math.PI * 0.5,  colorHex: "#374151" },
      { kind: "wagon",   name: "Carrinha · Casas Av. Ribeira (Centro)", x: -115.0,  z: 118.65, yaw: Math.PI * 0.5,  colorHex: "#57534e" },
      { kind: "hatch",   name: "Hatchback · Casas Av. Ribeira (Este)",  x: 20.0,    z: 118.65, yaw: Math.PI * 0.5,  colorHex: "#0369a1", hasAlarm: true }
    ].forEach(e => { try { createVehicleEntity({ ...e, ai: false, streetStream: true }); } catch (err) { console.warn("[VehSpawn street]", e.name, err); } });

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
      attachBlobShadow(g, 0.82, 0.82, 0.025);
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

    // 16 Carros vivos (frota lisboeta anos 2000 equilibrada + Anel GTA + 2 parques vivos Sul & Oeste!)
    const driverSpecs = [
      { kind: "compact", name: "Compacto Casa de Nero (Sul)",    color: "#c83834", modelId: 12, startMode: "cruising",   startNode: "west_s_home",  x: -368.50, z: 18.0,   yaw: 0,              wantParkDelay: 55 },
      { kind: "sedan",   name: "Sedan Casa de Nero (Norte)",     color: "#2563eb", modelId: 6,  startMode: "cruising",   startNode: "west_n_home",  x: -364.20, z: 82.0,   yaw: Math.PI,        wantParkDelay: 70 },
      { kind: "taxi",    name: "Táxi Avenida Sul (Via 3)",       color: "#121418", modelId: 0,  startMode: "cruising",   startNode: "av_e_mid",     x: -110.00, z: 126.01, yaw: Math.PI * 0.5,  wantParkDelay: 60 },
      { kind: "police",  name: "Patrulha PSP Cais (Via 2)",      color: "#f2f4f8", modelId: 2,  startMode: "cruising",   startNode: "av_w2_mid",    x: 150.00,  z: 123.34, yaw: -Math.PI * 0.5, wantParkDelay: 95 },
      { kind: "hatch",   name: "Hatchback Av. Ribeira (Este)",   color: "#e11d48", modelId: 3,  startMode: "cruising",   startNode: "av_e2_mid",    x: -165.00, z: 128.67, yaw: Math.PI * 0.5,  wantParkDelay: 75 },
      { kind: "suv",     name: "SUV Rua da Boavista",            color: "#223452", modelId: 15, startMode: "cruising",   startNode: "cs_w_diag",    x: 105.00,  z: 52.80,  yaw: -Math.PI * 0.5, wantParkDelay: 55 },
      { kind: "hatch",   name: "Hatchback Carvalho Oeste",       color: "#d49a1a", modelId: 10, startMode: "cruising",   startNode: "carv_e_mid",   x: -280.00, z: 3.30,   yaw: Math.PI * 0.5,  wantParkDelay: 65 },
      { kind: "sedan",   name: "Sedan Rua de São Paulo",         color: "#2c4c7e", modelId: 14, startMode: "cruising",   startNode: "north_w_mid",  x: -40.00,  z: -49.90, yaw: -Math.PI * 0.5, wantParkDelay: 80 },
      { kind: "pickup",  name: "Pickup Anel Este",               color: "#7c1f28", modelId: 4,  startMode: "cruising",   startNode: "el_cw_ne",     x: 188.16,  z: -83.70, yaw: Math.PI * 0.35, wantParkDelay: 85 },
      { kind: "wagon",   name: "Carrinha Bernardino Costa",      color: "#64748b", modelId: 7,  startMode: "cruising",   startNode: "east_n_mid",   x: 190.72,  z: 88.0,   yaw: Math.PI,        wantParkDelay: 70 },
      { kind: "compact", name: "Compacto Rua dos Remolares",     color: "#0f766e", modelId: 9,  startMode: "cruising",   startNode: "west_inner_s", x: -264.30, z: 92.0,   yaw: 0,              wantParkDelay: 65 },
      { kind: "taxi",    name: "Táxi Lisboa · Rua da Boavista",  color: "#121418", modelId: 5,  startMode: "cruising",   startNode: "cs_e_mid",     x: -60.00,  z: 57.10,  yaw: Math.PI * 0.5,  wantParkDelay: 75 },
      { kind: "hatch",   name: "Hatchback São Paulo Este",       color: "#0284c7", modelId: 11, startMode: "cruising",   startNode: "north_e_mid",  x: -10.00,  z: -45.60, yaw: Math.PI * 0.5,  wantParkDelay: 80 },
      { kind: "wagon",   name: "Carrinha Corpo Santo",           color: "#475569", modelId: 13, startMode: "cruising",   startNode: "diag_se_2",    x: -52.00,  z: 18.00,  yaw: 0.72,           wantParkDelay: 70 },
      { kind: "sedan",   name: "Sedan Azul Parque Sul",          color: "#294f7a", modelId: 1,  startMode: "parking_in", parkBayId: "park_s_2", startX: 98.0,   startZ: 120.68 },
      { kind: "compact", name: "Compacto Prata Parque Oeste",    color: "#94a3b8", modelId: 8,  startMode: "parking_in", parkBayId: "park_w_1", startX: -348.0, startZ: -20.0 }
    ];

    driverSpecs.forEach(sp => {
      try {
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
      } catch (err) {
        console.warn("[VehSpawn AI]", sp.name, err);
      }
    });
  }

  // ---------- CUTSCENES, MISSÕES & INTERAÇÃO (cutscenes.js + mission_runtime.js) ----------
  function getActiveMission() { return window.GameMissionRuntime ? window.GameMissionRuntime.getActiveMission(gameCtx) : null; }
  function getRadarTarget() { return window.GameMissionRuntime ? window.GameMissionRuntime.getRadarTarget(gameCtx) : null; }
  function startCutscene(csDef, anchorPos, onDone) { window.GameCutscenes?.startCutscene?.(gameCtx, csDef, anchorPos, onDone); }
  function applyCutsceneShot(idx) { window.GameCutscenes?.applyCutsceneShot?.(gameCtx, idx); }
  function endCutscene() { window.GameCutscenes?.endCutscene?.(gameCtx); }
  function updateCutscene(dt) { window.GameCutscenes?.updateCutscene?.(gameCtx, dt); }
  function completeCurrentMission() { window.GameMissionRuntime?.completeCurrentMission?.(gameCtx); }
  function handleInteractE() { window.GameMissionRuntime?.handleInteractE?.(gameCtx); }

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
      if (!v || !v.pos || !v.group || !v.group.visible) continue;
      const d = Math.hypot(v.pos.x - player.pos.x, v.pos.z - player.pos.z);
      if (d < bestD && Math.abs(player.pos.y - v.pos.y) < 1.8) {
        bestD = d;
        nearest = v;
      }
    }
    return nearest;
  }

  const onRadioStatus = (st) => {
    if (!st) return;
    UIShell.updateSpeedoRadio?.(st.name);
  };

  function handleVehicleToggleF() {
    if (state.cutscene || window.Rhythm5Lane.isActive() || UIShell.isPaused() || UIShell.isShopOpen?.()) return;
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
      nearest.blinker = null;
      const firstSteal = !nearest._wasDriven;
      nearest._wasDriven = true;
      if (firstSteal && !nearest.isHomeDoorCar && (nearest.hasAlarm || nearest.kind === "police")) {
        nearest.alarmTimer = 6.0;
        nearest.alarmPulseAcc = 0;
        nearest.blinker = "hazard";
        window.AudioEngine?.playCarAlarmPulse?.();
        UIShell.showFeedback(
          nearest.kind === "police" ? "🚨 Viatura da PSP roubada! Alerta ativado!" : "🚨 Alarme disparado! A PSP foi alertada!",
          "warn",
          true
        );
        gameCtx.addWanted(1, nearest.kind === "police" ? "Roubo de patrulha PSP" : "Alarme de carro estacionado");
      }
      const dDoor = Math.hypot(player.pos.x - pick.doorWorld.x, player.pos.z - pick.doorWorld.z);
      state.drivingVehicle = nearest;
      state.vehicleMount = {
        phase: dDoor > 0.45 ? "approach" : "entering",
        t: 0, approachTime: 0, side: pick.side, vehicle: nearest, steer: 0
      };
      if (dDoor <= 0.45 && window.AudioEngine?.playCarDoor) window.AudioEngine.playCarDoor();
      window.AudioEngine?.setCarRadioActive?.(true, onRadioStatus);
      const curRadio = window.AudioEngine?.getCarRadioStation?.();
      if (curRadio) {
        UIShell.updateSpeedoRadio?.(curRadio.name);
        if (curRadio.id !== "off") UIShell.showRadioBanner?.(curRadio.name, curRadio.sub);
      }
      carCamYawOff = 0; carCamPitch = 0.24; carCamIdleTimer = 0;
      player.group.visible = true;
      document.getElementById("hud-speedo")?.classList.add("visible");
      document.getElementById("speedo-veh").textContent = nearest.name;
    }
  }

  function triggerPunchCombo() { window.GameWorldNPCs?.triggerPunchCombo?.(gameCtx); }

  // ---------- FÍSICA, COLISÕES ESPACIAIS (GRELHA O(1) + POLÍGONOS EXATOS) & CÂMARA LEVE ----------
  function resolveCollisions(pos, radius) {
    // Limites exatos da Península Road-First + acesso aberto à Mata Nordeste
    const inForestAccess = (pos.x > 210 && pos.z < -40);
    pos.x = Math.max(-494 + radius, Math.min((inForestAccess ? 510 : 394) - radius, pos.x));
    pos.z = Math.max((inForestAccess ? -360 : -302) + radius, Math.min(298 - radius, pos.z));

    const nearCols = queryCollidersNear(pos.x, pos.z, radius + 1.5);
    for (let i = 0; i < nearCols.length; i++) {
      const c = nearCols[i];
      if (c.disabled) continue;
      if (c.locId && c.locId !== activeLocation) continue;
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
    if (activeLocation === "beggar_house") return 60.16;
    if (activeLocation === "cctv_room") return 80.16;
    // Interiores elevados da Casa de Nero (R/C + 1.º Direito T4 + 2.º Andar + Elevador 3 Pisos + Escada Quadrada)
    const lx = x - HOME_OX;
    const lz = z - HOME_OZ;
    if (activeLocation === "hero_house") {
      // Cabine do Elevador Central (-28.0 ± 1.2, ±1.25)
      if (lx >= -29.2 && lx <= -26.8 && Math.abs(lz) <= 1.25) {
        if (state.elevatorMoving) return state.elevatorY + 0.16;
        return state.elevatorFloor === 2 ? 8.4 : (state.elevatorFloor === 1 ? 4.2 : 0.18);
      }
      // 2.º Andar · Patamar PT2 (y = 8.4)
      if (lx >= -26.05 && lx <= -21.9 && lz >= -4.2 && lz <= 4.0 && currentY >= 6.8) return 8.4;
      // 1.º Direito · Novo T4 Expandido (x = -46.75..-21.85, z = 0.65..11.7, y = 4.2)
      if (lx >= -46.75 && lx <= -21.85 && lz >= 0.65 && lz <= 11.7 && currentY >= 2.8 && currentY < 7.2) return 4.2;
      // 1.º Direito · Patamar PT (y = 4.2)
      if (lx >= -26.05 && lx <= -21.9 && lz >= -4.2 && lz <= 4.0 && currentY >= 2.8 && currentY < 6.8) return 4.2;
      // Escada Quadrada (7.5×7.3 m à volta do elevador — sentido SE → S → O → N → NE, 2 lances)
      const inSquareOuter = lx >= -31.85 && lx <= -24.15 && lz >= -3.75 && lz <= 3.75;
      const inShaft = lx > -29.15 && lx < -26.85 && lz > -1.15 && lz < 1.15;
      if (inSquareOuter && !inShaft) {
        let ang = Math.atan2(lz, lx - (-28.0));
        if (ang < 0) ang += Math.PI * 2;
        const angStart = Math.PI * 0.22;
        const angSpan = Math.PI * 1.56;
        const t = Math.max(0, Math.min(1, (ang - angStart) / angSpan));
        const h1 = 0.18 + t * 4.02;
        const h2 = 4.20 + t * 4.20;
        const d1 = Math.abs(h1 - currentY);
        const d2 = Math.abs(h2 - currentY);
        if (d2 <= d1 && d2 < 1.55) return h2;
        if (d1 < 1.55) return h1;
        return currentY >= 6.8 ? 8.4 : (currentY >= 2.4 ? 4.2 : 0.18);
      }
      // Átrio R/C da Casa de Nero
      if (lx >= -33.9 && lx <= -21.9 && Math.abs(lz) <= 4.2 && currentY < 2.2) return 0.18;
      return currentY >= 6.8 ? 8.4 : (currentY >= 2.8 ? 4.2 : 0.18);
    }
    // Discoteca Elocuente (2 Pisos VIP — R/C 0.22 + Escada Luminosa + 2.º Piso 4.65 + Palco VIP 5.10)
    const el = worldToEl(x, z);
    if (el.x >= -16.2 && el.x <= -3.6 && el.z >= 9.6 && el.z <= 13.4 && (state.hasVipBracelet || currentY > 2.2)) {
      const st = Math.max(0, Math.min(1, (el.x - (-16.0)) / 12.0));
      return 0.22 + st * 4.43;
    }
    if (currentY >= 3.0 && activeLocation === "elecuente") {
      if (el.x >= -1.6 && el.x <= 4.0 && el.z >= -7.8 && el.z <= 5.8) return 5.10;
      if (el.x >= -23.8 && el.x <= 3.9 && Math.abs(el.z) <= 13.8) return 4.65;
    }
    if (el.x >= -23.8 && el.x <= 3.9 && Math.abs(el.z) <= 13.8) return 0.22;
    // Bar Music Box (R/C + Palco M1) e Garagem do Videoclip (Pátio NE)
    if (x >= -14.5 && x <= -10.8 && z >= -15.3 && z <= -9.1) return 0.54;
    if (x >= -27.9 && x <= -10.1 && z >= -21.5 && z <= -5.8) return 0.20;
    const gr = worldToGar(x, z);
    if (gr.x >= 6.0 && gr.x <= 32.3 && gr.z >= -22.0 && gr.z <= -0.7) return 0.16;
    if (masterplanGetSidewalkY) { const swy = masterplanGetSidewalkY(x, z); if (swy > 0) return swy; }
    if (masterplanGetForestY) { const fy = masterplanGetForestY(x, z); if (fy > 0.06) return fy + 0.06; }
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
      if (!m || !m.parent) continue; // Ignora malhas já fundidas/removidas do interior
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
      if (nearCols[i].disabled) continue;
      if (nearCols[i].locId && nearCols[i].locId !== activeLocation) continue;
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
    if (activeLocation === "hero_house") {
      if (player.pos.y >= 6.8) { if (pos.y > 11.75) pos.y = 11.75; }
      else if (player.pos.y >= 2.8) { if (pos.y > 7.55) pos.y = 7.55; }
      else { if (pos.y > 3.65) pos.y = 3.65; }
    } else if (inApt && pos.y > 7.55) {
      pos.y = 7.55;
    }
    if (activeLocation === "beggar_house" && pos.y > 63.4) pos.y = 63.4;
    if (activeLocation === "cctv_room" && pos.y > 82.9) pos.y = 82.9;
    if (activeLocation === "elecuente") {
      if (player.pos.y < 3.0 && pos.y > 4.25) pos.y = 4.25;
      else if (player.pos.y >= 3.0 && pos.y > 8.95) pos.y = 8.95;
    }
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
        window.AudioEngine?.playElevatorHum?.(false);
        window.AudioEngine?.playElevatorBell?.();
      }
      player.group.position.copy(player.pos);
      return;
    }

    const canvasEl = renderer ? renderer.domElement : null;
    const mouseActive = mouseDragging || touchLookActive || (document.pointerLockElement === canvasEl);
    const hasFullRig = !!(player.rig && player.rig.hasBones);
    const res = window.PlayerLocomotion.step(player.loco, {
      keys, camYaw, grounded: player.grounded, stamina: state.stamina,
      dt, elapsed, allowCrouch: true, hasSkeletalWalk: !!player.walkAction, hasFullRig, mouseActive
    });

    const spdBoost = state.substanceEffect?.speedMult || 1.0;
    state.stamina = res.stamina;
    state.idleSeconds = player.loco.idleSeconds;
    player.pos.x += res.dx * spdBoost;
    player.pos.z += res.dz * spdBoost;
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
    if (activeLocation === "elecuente" && !state.hasVipBracelet) {
      const elR = worldToEl(player.pos.x, player.pos.z);
      if (elR.x > -16.1 && elR.z > 9.4) {
        const back = elToWorld(-16.4, elR.z);
        player.pos.x = back.x;
        player.pos.z = back.z;
        UIShell.showFeedback("🔒 2.º Piso VIP exclusivo — ajuda primeiro o Mendigo (?) na Pink Street!", "warn", false);
      }
    }
    const fy = getFloorHeightAt(player.pos.x, player.pos.z, player.pos.y);
    if (player.pos.y <= fy) { player.pos.y = fy; player.vel.y = 0; player.grounded = true; }

    // Verificar cones amarelos invertidos à entrada/saída dos espaços visitáveis
    if (doorCooldown > 0) doorCooldown = Math.max(0, doorCooldown - dt);
    if (doorCooldown <= 0 && !state.doorTransition && !state.cutscene && !window.Rhythm5Lane.isActive()) {
      for (let i = 0; i < doorPortals.length; i++) {
        const dp = doorPortals[i];
        if (activeLocation === (dp.parentLoc || "exterior") && dp.extCone?.visible) {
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
    const fovBoost = state.substanceEffect?.fovDelta || 0;
    camera.fov += ((((state.baseFov || 60) + (res.sprinting ? 6 : 0)) + fovBoost) - camera.fov) * dt * 5.2;
    camera.updateProjectionMatrix();

    const inApt = activeLocation === "hero_house" && player.pos.y >= 2.8;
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
          if (Math.abs(keys._touchSteer || 0) > 0.02) {
            steerIn = Math.max(-1, Math.min(1, steerIn - keys._touchSteer));
          }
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

          const prevHp = v.health;
          const policeHpBefore = [];
          for (let pi = 0; pi < vehicles.length; pi++) {
            const pv = vehicles[pi];
            if (pv && pv !== v && pv.kind === "police") policeHpBefore.push({ v: pv, hp: pv.health });
          }

          // Colisões progressivas OBB/SAT contra o mundo, outros carros e peões!
          window.CarPhysicsFX.resolveCarWorldCollisions(v, queryCollidersNear, carFX, notifyCarMsg);
          window.CarPhysicsFX.resolveCarVsCarCollisions(v, vehicles, carFX, notifyCarMsg);
          if (carFX && prevHp - v.health > 0.8) {
            carFX.addShake?.(Math.min(0.42, (prevHp - v.health) * 0.016 + 0.08));
          }
          for (let pi = 0; pi < policeHpBefore.length; pi++) {
            if (policeHpBefore[pi].hp - policeHpBefore[pi].v.health > 0.5) {
              window.GameWorldNPCs?.addWanted?.(gameCtx, 1, "Embate em viatura da PSP");
              break;
            }
          }
          window.CarPhysicsFX.checkCarVsPedestrians(v, npcs, carFX, (npc) => {
            window.GameWorldNPCs?.addWanted?.(gameCtx, 1, "Atropelamento na via pública");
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
          window.GameMissionRuntime?.syncEquippedHUD?.(gameCtx);
          window.AudioEngine?.setCarRadioActive?.(false);
          UIShell.updateSpeedoRadio?.("");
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

        camera.fov += (((state.baseFov || 60) + 2 + Math.min(17, kmh * 0.18)) - camera.fov) * dt * 5;
        camera.updateProjectionMatrix();

        if (!mouseDragging && !touchLookActive) {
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

      if (v.alarmTimer > 0) {
        v.alarmTimer = Math.max(0, v.alarmTimer - dt);
        v.alarmPulseAcc = (v.alarmPulseAcc || 0) - dt;
        v.blinker = "hazard";
        if (v.alarmPulseAcc <= 0) {
          v.alarmPulseAcc = 0.55;
          window.AudioEngine?.playCarAlarmPulse?.();
        }
        if (v.alarmTimer <= 0 && v.blinker === "hazard") v.blinker = null;
      }
      if (window.CarPhysicsFX) {
        window.CarPhysicsFX.updateCarVisualEffects(v, dt, elapsed, carFX);
      }
      const isDrivenLod = (v === state.drivingVehicle);
      const refPosLod = camera ? camera.position : player.pos;
      const distToCam = Math.hypot(v.pos.x - refPosLod.x, v.pos.z - refPosLod.z);
      const isMobLod = typeof document !== "undefined" && document.documentElement.classList.contains("mobile-adaptive");
      const lod1Dist = isMobLod ? 40 : 56;
      const cullDist = (v.streetStream && !v._wasDriven)
        ? (isMobLod ? 88 : 112)
        : (isMobLod ? 126 : 145);
      if (isDrivenLod) {
        if (v.group) v.group.visible = true;
        if (v.modelRoot) v.modelRoot.visible = true;
        if (v.lod1Mesh) v.lod1Mesh.visible = false;
      } else if (!v._trafficCulled) {
        const inRange = distToCam <= cullDist;
        if (v.group && v.group.visible !== inRange) v.group.visible = inRange;
        if (inRange) {
          const useLod1 = distToCam > lod1Dist && !!v.lod1Mesh && !!v.modelRoot;
          if (v.modelRoot && v.modelRoot.visible === useLod1) v.modelRoot.visible = !useLod1;
          if (v.lod1Mesh && v.lod1Mesh.visible !== useLod1) v.lod1Mesh.visible = useLod1;
        }
      }
      if (v.lightParts && v.lightParts.length) {
        const distToPlayer = Math.hypot(v.pos.x - player.pos.x, v.pos.z - player.pos.z);
        const showLights = isDrivenLod || (v.group?.visible && !!v.headMat && v.headMat.opacity > 0.02 && distToPlayer < 75);
        for (let li = 0; li < v.lightParts.length; li++) {
          if (v.lightParts[li].visible !== showLights) v.lightParts[li].visible = showLights;
        }
      }
    }

    // Atualizar IA completa de trânsito, anel GTA, semáforos, 2 parques e condutores NPC!
    if (trafficAI) trafficAI.update(dt, elapsed, camera);
    if (masterplanUpdateTrafficLights && trafficAI?.getTrafficLightState) {
      masterplanUpdateTrafficLights(trafficAI.getTrafficLightState(elapsed));
    }

    if (carFX) carFX.update(dt, camera);
    if (propsFX) propsFX.step(dt, vehicles, state.drivingVehicle ? null : player, elapsed, camera);
  }

  function updateNPCs(dt, elapsed) { window.GameWorldNPCs?.updateNPCs?.(gameCtx, dt, elapsed); }

  // Pool fixo de 4 PointLights reais (converte 35+ PointLights da cena em 4 luzes mais próximas -> +85% FPS em portáteis!)
  const POOL_LIGHT_COUNT = 6;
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
      if (bedroomLights.some(bl => bl.light === obj)) return;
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
    for (let i = 0; i < masterplanLampPositions.length; i++) {
      const lp = masterplanLampPositions[i];
      const vSrc = { visible: true, intensity: 1.55 };
      exteriorLights.push(vSrc);
      virtualLights.push({
        x: lp.x, y: lp.y, z: lp.z,
        color: 0xffc470,
        intensity: 1.55,
        distance: 22,
        decay: 1.8,
        src: vSrc
      });
    }
    while (pooledLights.length < POOL_LIGHT_COUNT) {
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
    const maxActive = activeLocation === "exterior" ? POOL_LIGHT_COUNT : 2;
    const best = new Array(POOL_LIGHT_COUNT).fill(null);
    const bestD2 = new Array(POOL_LIGHT_COUNT).fill(1e9);

    for (let i = 0; i < virtualLights.length; i++) {
      const vl = virtualLights[i];
      if (!vl.src.visible || vl.src.intensity <= 0.02) continue;
      const dx = vl.x - px, dy = (vl.y - py) * 2.2, dz = vl.z - pz;
      const d2 = dx * dx + dy * dy + dz * dz;
      const maxR = vl.distance + 14;
      if (d2 > maxR * maxR) continue;
      for (let k = 0; k < maxActive; k++) {
        if (d2 < bestD2[k]) {
          for (let j = maxActive - 1; j > k; j--) { best[j] = best[j - 1]; bestD2[j] = bestD2[j - 1]; }
          best[k] = vl; bestD2[k] = d2;
          break;
        }
      }
    }

    for (let k = 0; k < POOL_LIGHT_COUNT; k++) {
      const pl = pooledLights[k];
      const vl = k < maxActive ? best[k] : null;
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

  function updateEnvironmentAndTriggers(dt, elapsed) { window.GameMissionRuntime?.updateEnvironmentAndTriggers?.(gameCtx, dt, elapsed); }
  function updatePrompts() { window.GameMissionRuntime?.updatePrompts?.(gameCtx); }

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
          casa:        { x: -24.30 + HOME_OX, y: 4.2,  z: 8.30 + HOME_OZ, yaw: Math.PI, camYaw: 0.0 },
          cctv:        { x: 222.0,           y: 80.16, z: -11.80,         yaw: Math.PI, camYaw: 0.0 },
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
        setActiveLocation(dest === "casa" ? "hero_house" : (dest === "cctv" ? "cctv_room" : "exterior"));
        player.pos.set(sp.x, sp.y, sp.z); player.vel.set(0, 0, 0);
        if (dest !== "casa" && dest !== "cctv") ensureVehiclesPopulatedAndSeeded(true);
        if (sp.yaw !== undefined) { player.yaw = sp.yaw; player.loco.yaw = sp.yaw; }
        player.loco.vx = 0; player.loco.vz = 0; player.loco.speed = 0;
        if (sp.camYaw !== undefined) camYaw = sp.camYaw;
        camIdleTimer = 0;
        state.elevatorFloor = sp.y >= 6.5 ? 2 : ((sp.y > 2) ? 1 : 0);
        state.elevatorY = state.elevatorFloor === 2 ? 8.4 : (state.elevatorFloor === 1 ? 4.2 : 0.0);
        if (elevatorCabin) elevatorCabin.position.y = state.elevatorY;
      },
      jumpToMission(key) {
        if (state.drivingVehicle) handleVehicleToggleF();
        state.cutscene = null;
        state.doorTransition = null;
        const sq = window.MissionsData?.BEGGAR_SIDE_QUEST;
        const gsq = window.MissionsData?.GARAGE_SIDE_QUEST;
        let loc = "exterior", tx = -371.5, ty = 0.14, tz = 41.2, yaw = 0, cYaw = Math.PI, label = "";
        if (key === "m1") {
          state.missionId = 1; state.missionPhase = "wait_start";
          loc = "exterior"; tx = -371.5; ty = 0.14; tz = 41.2; yaw = 0; cYaw = Math.PI;
          label = "Missão 1 · Primeira Noite (Music Box)";
        } else if (key === "m2") {
          state.hasVipBracelet = true;
          state.missionId = 2; state.missionPhase = "wait_start";
          loc = "tasca"; tx = 202.0; ty = 0.16; tz = 110.2; yaw = Math.PI * 0.5; cYaw = -Math.PI * 0.5;
          label = "Missão 2 · Festa VIP (Elocuente)";
        } else if (key === "m3") {
          state.hasVipBracelet = true;
          state.missionId = 3; state.missionPhase = "wait_start";
          loc = "exterior"; tx = -371.5; ty = 0.14; tz = 44.8; yaw = 0; cYaw = Math.PI;
          label = "Missão 3 · A Fuga do Porco (Rumo à Mata)";
        } else if (key === "sq_beggar" && sq) {
          state.sideBeggarPhase = "idle";
          loc = "exterior"; tx = sq.initialPos.x; ty = sq.initialPos.y || 0.14; tz = sq.initialPos.z + 2.5; yaw = Math.PI; cYaw = 0;
          label = "Secundária · Mendigo (Pulseira VIP)";
        } else if (key === "sq_beggar_house") {
          state.hasVipBracelet = true;
          state.sideBeggarPhase = "unlocked_house";
          loc = "beggar_house"; tx = 155.41; ty = 60.16; tz = 115.0; yaw = Math.PI; cYaw = 0;
          label = "Secundária · Casa do Mendigo (N.º 31)";
        } else if (key === "sq_garage" && gsq) {
          state.sideGaragePhase = "idle";
          loc = "exterior"; tx = gsq.startPos.x + 2.5; ty = gsq.startPos.y || 0.14; tz = gsq.startPos.z; yaw = -Math.PI * 0.5; cYaw = Math.PI * 0.5;
          label = "Secundária · Garagem do Videoclip";
        } else {
          return;
        }
        setActiveLocation(loc);
        player.pos.set(tx, ty, tz); player.vel.set(0, 0, 0);
        if (loc === "exterior" || key === "m1" || key === "m3") ensureVehiclesPopulatedAndSeeded(loc === "exterior");
        player.yaw = yaw; player.loco.yaw = yaw;
        player.loco.vx = 0; player.loco.vz = 0; player.loco.speed = 0;
        camYaw = cYaw;
        camIdleTimer = 0;
        state.elevatorFloor = (loc === "hero_house" && ty >= 6.5) ? 2 : ((loc === "hero_house" && ty > 2) ? 1 : 0);
        state.elevatorY = state.elevatorFloor === 2 ? 8.4 : (state.elevatorFloor === 1 ? 4.2 : 0.0);
        if (elevatorCabin) elevatorCabin.position.y = state.elevatorY;
        window.GameStoryExpansion?.syncState?.(gameCtx);
        UIShell.refreshBriefing(state.missionId <= 3 ? state.missionId : 0);
        UIShell.showMissionToast?.("Viagem entre Missões", `${label} pronta — aproxima-te e carrega [E].`);
      },
      adjustLighting(delta) { state.ambientBoost = Math.max(-0.18, Math.min(0.45, state.ambientBoost + delta)); },
      exportCustomizations() { return { version: "A-ThreeJS-PinkStreet", exportedAt: new Date().toISOString(), objects: editableObjects.slice(-40).map(serializeEd) }; }
    };
  }

  // ---------- INIT ----------
  async function init() {
    const requestGamePointerLock = (el) => {
      if (window.TouchControls?.isTouchMode?.() || window.TouchControls?.isTouchDevice?.()) return;
      const target = el || (renderer ? renderer.domElement : document.getElementById("game-canvas"));
      if (!target || document.pointerLockElement === target) return;
      try {
        const res = target.requestPointerLock?.();
        if (res && typeof res.catch === "function") res.catch(() => {});
      } catch (_) {}
    };

    const tryRestoreSavedGame = () => {
      if (state._saveLoaded) return;
      state._saveLoaded = true;
      if (window.GameMissionRuntime?.loadSavedGame?.(gameCtx)) {
        UIShell.setWantedLevel?.(state.wantedLevel || 0, false);
        UIShell.showFeedback("Progresso anterior restaurado", "info", false);
      }
    };

    UIShell.mount({
      version: "A",
      engineLabel: "Pink Street, Lisboa",
      onStoryStart: (storyId) => {
        const p = window.MissionsData.PROTAGONISTS.find(x => x.id === storyId) || window.MissionsData.PROTAGONISTS[0];
        state.protagonist = p;
        state.started = true;
        spawnPlayer(p);
        tryRestoreSavedGame();
        ensureVehiclesPopulatedAndSeeded(activeLocation === "exterior");
        window.GameMissionRuntime?.syncEquippedHUD?.(gameCtx);
        UIShell.refreshBriefing(state.missionId <= 3 ? state.missionId : 0);
        requestGamePointerLock();
      },
      onResume: () => {
        if (state.started && !state.cutscene && !window.Rhythm5Lane.isActive()) {
          requestGamePointerLock();
        }
      },
      onEditorModeSave: () => {
        if (state.started) window.GameMissionRuntime?.saveGame?.(gameCtx, "editor_mode");
      },
      onGraphicsChange: (cfg) => {
        state.lodDistance = cfg.lod; state.npcRadius = cfg.npcRadius; state.shadows = cfg.shadows;
        if (cfg.mouseSens !== undefined) state.mouseSens = Number(cfg.mouseSens) || 1.0;
        if (cfg.invertY !== undefined) state.invertY = !!cfg.invertY;
        if (cfg.invertX !== undefined) state.invertX = !!cfg.invertX;
        if (cfg.pcLayout !== undefined) state.pcLayout = cfg.pcLayout;
        if (cfg.padSens !== undefined) state.padSens = Number(cfg.padSens) || 1.0;
        if (cfg.padDeadzone !== undefined) state.padDeadzone = Math.max(0.05, Math.min(0.4, Number(cfg.padDeadzone) || 0.15));
        if (cfg.padInvertY !== undefined) state.padInvertY = !!cfg.padInvertY;
        if (cfg.padLayout !== undefined) state.padLayout = cfg.padLayout;
        if (cfg.padVibration !== undefined) state.padVibration = cfg.padVibration !== false;
        if (cfg.touchMode !== undefined) state.touchMode = cfg.touchMode;
        if (cfg.touchSens !== undefined) state.touchSens = Number(cfg.touchSens) || 1.0;
        if (cfg.touchSteer !== undefined) state.touchSteer = cfg.touchSteer;
        if (cfg.touchScale !== undefined) state.touchScale = cfg.touchScale;
        if (cfg.touchOpacity !== undefined) state.touchOpacity = Number(cfg.touchOpacity) || 0.85;
        window.TouchControls?.applyConfig?.({
          mode: state.touchMode,
          sensitivity: state.touchSens,
          scale: state.touchScale,
          opacity: state.touchOpacity,
          steerStyle: state.touchSteer
        });
        if (cfg.fov !== undefined) state.baseFov = Math.max(50, Math.min(105, Number(cfg.fov) || 60));
        if (cfg.fpsLimit !== undefined) state.fpsLimit = Number(cfg.fpsLimit || 0);
        if (cfg.lightingQuality !== undefined) state.lightingQuality = cfg.lightingQuality;
        if (cfg.waterReflect !== undefined) state.waterReflect = cfg.waterReflect;
        if (cfg.fogDensity !== undefined) state.fogDensity = cfg.fogDensity;
        if (cfg.aaMode !== undefined) state.aaMode = cfg.aaMode;

        if (cfg.rain !== undefined) {
          state.rainEnabled = !!cfg.rain;
          window.AudioEngine?.setRainLevel?.(state.rainEnabled ? 1.0 : 0.0);
        }
        const wetTarget = state.rainEnabled ? 1.0 : (state.waterReflect === "high" ? 0.24 : (state.waterReflect === "med" ? 0.10 : 0.0));
        masterplanSetWetness?.(wetTarget);

        if (waterMesh && waterMesh.material) {
          if (waterMesh.material.roughness !== undefined) {
            waterMesh.material.roughness = state.waterReflect === "high" ? 0.12 : (state.waterReflect === "med" ? 0.28 : 0.55);
          }
          if (waterMesh.material.shininess !== undefined) {
            waterMesh.material.shininess = state.waterReflect === "high" ? 110 : (state.waterReflect === "med" ? 55 : 15);
          }
        }

        if (cfg.trafficDensity !== undefined) {
          state.trafficDensity = Math.max(0.2, Math.min(1.0, Number(cfg.trafficDensity) || 1.0));
          const isMobGfx = document.documentElement.classList.contains("mobile-adaptive");
          const aiCars = vehicles.filter(v => (v.ai || v.aiAgent) && v !== state.drivingVehicle);
          const minRoadCars = Math.min(aiCars.length, isMobGfx ? 12 : 14);
          const keep = Math.max(minRoadCars, Math.round(aiCars.length * state.trafficDensity));
          aiCars.forEach((v, idx) => {
            const vis = idx < keep;
            v._trafficCulled = !vis;
            if (v.group) v.group.visible = vis;
          });
        }

        if (cfg.showBarriers !== undefined) {
          showInvisibleBarriers = !!cfg.showBarriers;
          if (invisibleBarrierGroup) invisibleBarrierGroup.visible = showInvisibleBarriers;
        }

        if (renderer) {
          const isMob = document.documentElement.classList.contains("mobile-adaptive");
          const maxPR = isMob ? 0.85 : 1.0;
          if (cfg.preset) state.preset = cfg.preset;
          if (cfg.res !== undefined) { state.baseResScale = Number(cfg.res) || 0.9; state.dynamicResScale = 1.0; }
          renderer.setPixelRatio(Math.min(maxPR, (window.devicePixelRatio || 1) * (state.baseResScale || 0.9) * (state.dynamicResScale || 1.0)));
          if (renderer.domElement) {
            renderer.domElement.style.imageRendering = state.aaMode === "off" ? "pixelated" : "auto";
          }
          renderer.toneMapping = THREE.NoToneMapping;

          const sq = cfg.shadowQuality || (cfg.shadows ? "med" : "off");
          const shOn = sq !== "off";
          if (state.shadowQuality !== sq) {
            state.shadowQuality = sq;
            renderer.shadowMap.enabled = shOn;
            renderer.shadowMap.type = sq === "low" ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
            if (moonLight) {
              moonLight.castShadow = shOn;
              const sz = sq === "high" ? 2048 : (sq === "med" ? 1024 : 512);
              if (moonLight.shadow.mapSize.x !== sz) {
                moonLight.shadow.mapSize.set(sz, sz);
                if (moonLight.shadow.map) {
                  moonLight.shadow.map.dispose();
                  moonLight.shadow.map = null;
                }
              }
            }
            renderer.shadowMap.needsUpdate = true;
          }

          if (cfg.anisotropy !== undefined && Number(cfg.anisotropy) !== state.anisotropy && scene) {
            const targetAniso = Math.min(renderer.capabilities?.getMaxAnisotropy?.() || 8, Math.max(1, Number(cfg.anisotropy) || 4));
            state.anisotropy = Number(cfg.anisotropy) || 4;
            scene.traverse((obj) => {
              const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
              for (const m of mats) {
                const isGround = GROUND_ANISO_RE.test(`${obj.name || ""} ${m?.name || ""} ${m?.map?.name || ""}`);
                const aVal = isGround ? Math.max(targetAniso, Math.min(renderer.capabilities?.getMaxAnisotropy?.() || 4, 4)) : 1;
                if (m.map && m.map.anisotropy !== aVal) { m.map.anisotropy = aVal; m.map.needsUpdate = true; }
                if (m.bumpMap && m.bumpMap.anisotropy !== aVal) { m.bumpMap.anisotropy = aVal; m.bumpMap.needsUpdate = true; }
              }
            });
          }
        }

        if (hemiLight) hemiLight.intensity = state.lightingQuality === "high" ? 0.66 : (state.lightingQuality === "low" ? 0.46 : 0.56);
        if (moonLight) moonLight.intensity = state.lightingQuality === "high" ? 0.68 : (state.lightingQuality === "low" ? 0.48 : 0.58);

        if (camera) {
          camera.far = Math.max(2100, cfg.lod + 1150);
          camera.fov = state.baseFov || 60;
          camera.updateProjectionMatrix();
        }
        if (scene?.fog) {
          const lod = Math.max(80, Number(cfg.lod) || state.lodDistance || 165);
          scene.fog.color.setHex(0x0b101d);
          scene.fog.near = Math.max(24, Math.round(lod * 0.28));
          scene.fog.far = Math.max(105, Math.round(lod + 68));
        }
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

    const isMobInit = document.documentElement.classList.contains("mobile-adaptive");
    renderer.setPixelRatio(Math.min(isMobInit ? 0.85 : 1.0, window.devicePixelRatio || 1));
    renderer.setSize(canvas.clientWidth || 800, canvas.clientHeight || 600, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    // Detetar nome real da GPU WebGL (útil para confirmar hardware vs SwiftShader/CPU)
    try {
      const glCtx = renderer.getContext();
      const dbg = glCtx.getExtension("WEBGL_debug_renderer_info");
      state.gpuName = dbg ? String(glCtx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "") : String(glCtx.getParameter(glCtx.RENDERER) || "");
    } catch (_) {
      state.gpuName = "Desconhecida";
    }

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b101d);
    scene.fog = new THREE.Fog(0x0b101d, 46, 233);

    camera = new THREE.PerspectiveCamera(60, 4 / 3, 0.35, 2100);
    gltfLoader = new THREE.GLTFLoader();
    texLoader = new THREE.TextureLoader();

    hemiLight = new THREE.HemisphereLight(0x6d84c4, 0x3b2d22, 0.56);
    scene.add(hemiLight);
    moonLight = new THREE.DirectionalLight(0xffd8aa, 0.58);
    moonLight.position.set(48, 78, -38);
    moonLight.castShadow = false;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.left = -64;
    moonLight.shadow.camera.right = 64;
    moonLight.shadow.camera.top = 64;
    moonLight.shadow.camera.bottom = -64;
    moonLight.shadow.camera.near = 10;
    moonLight.shadow.camera.far = 260;
    moonLight.shadow.bias = -0.0005;
    moonLight.shadow.normalBias = 0.04;
    scene.add(moonLight);
    scene.add(moonLight.target);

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
    trackingHomeTextures = true;
    buildPredioPinkStreet();
    trackingHomeTextures = false;
    buildVenues();
    convertSceneToLambert(scene);
    try { optimizeStaticExteriorGroup(exteriorRoot, [waterMesh]); } catch (err) { console.warn("[MergeFallback exteriorRoot]", err); }
    try { optimizeStaticExteriorGroup(exteriorShellGroup, [garageDoorMesh]); } catch (err) { console.warn("[MergeFallback exteriorShellGroup]", err); }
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
        wantedLevel: state.wantedLevel || 0,
        rainEnabled: !!state.rainEnabled,
        audit: window.SurfaceLayers ? window.SurfaceLayers.getAuditReport() : null
      })
    };
    setupInputListeners(canvas);
    animate();

    window.LoadingScreen?.setProgress(22, "A carregar casa, texturas e Nero Dancho 3D...");
    const playlistPromise = window.AudioEngine.loadPlaylist().catch(() => {});
    buildStreetSignsAndGraffiti();
    const modelsPromise = preloadAllRealModels().catch(err => console.error("[preloadAllRealModels]", err));
    const homeTexPromise = Promise.race([
      Promise.all(homeTexturePromises),
      new Promise(resolve => setTimeout(resolve, 25000))
    ]);
    const urlParams = new URLSearchParams(window.location.search);
    const autoTab = urlParams.get("tab") || null;

    const startElInit = document.getElementById("start-screen");
    if (startElInit) { startElInit.classList.add("hidden"); startElInit.style.display = "none"; }

    Promise.all([modelsPromise, playlistPromise, homeTexPromise]).finally(() => {
      if (!state.started) {
        document.getElementById("hud-layer")?.classList.add("visible");
        state.protagonist = window.MissionsData.PROTAGONISTS[0];
        spawnPlayer(state.protagonist);
        tryRestoreSavedGame();
        ensureVehiclesPopulatedAndSeeded(activeLocation === "exterior");
        window.GameMissionRuntime?.syncEquippedHUD?.(gameCtx);
        UIShell.refreshBriefing(state.missionId <= 3 ? state.missionId : 0);
        try {
          renderer.compile(scene, camera);
          renderer.render(scene, camera);
        } catch (_) {}
        state.started = true;
        if (autoTab) UIShell.setPause(true, autoTab, false);
      }
      UIShell.setLoading(null);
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
      (exteriorShellGroup || scene).add(mesh);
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
      { t: "ELOCUENTE CLUB",    s: "EXTREMO ESTE PINK ST.",  x: elPlaque.x, y: 3.45, z: elPlaque.z, ry: -Math.PI / 2 + SLANT_YAW }
    ].forEach(p => makeTextPlane(1.85, 0.76, drawStreetPlaque(p.t, p.s), { x: p.x, y: p.y, z: p.z, ry: p.ry, cw: 512, ch: 210, emissive: 0x262622, emissiveMap: true, emissiveIntensity: 0.28 }));

    const postMat = new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.7, roughness: 0.35 });
    const addSignPost = (title, sub, x, z, ry = Math.PI) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.6, 8), postMat);
      post.position.set(x, 1.8, z); (exteriorShellGroup || scene).add(post);
      const backPlate = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.78, 0.06), postMat);
      backPlate.position.set(x, 3.25, z); backPlate.rotation.y = ry; (exteriorShellGroup || scene).add(backPlate);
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
      if (window.TouchControls?.isTouchMode?.()) return;
      if (document.pointerLockElement === canvas) return;
      try {
        const res = canvas.requestPointerLock?.();
        if (res && typeof res.catch === "function") res.catch(() => {});
      } catch (_) {}
    };

    window.TouchControls?.mount?.({
      keys,
      applyLookDelta: (dx, dy) => {
        if (!state.started || UIShell.isPaused() || UIShell.isShopOpen?.() || state.cutscene || window.Rhythm5Lane.isActive()) return;
        const sdx = Math.max(-0.28, Math.min(0.28, dx * (state.invertX ? -1 : 1)));
        const sdy = Math.max(-0.22, Math.min(0.22, dy * (state.invertY ? -1 : 1)));
        if (state.drivingVehicle) {
          carCamYawOff = window.PlayerLocomotion.wrapAngle(carCamYawOff - sdx);
          carCamPitch = Math.max(-0.08, Math.min(0.85, carCamPitch + sdy));
          carCamIdleTimer = 0;
        } else {
          camYaw = window.PlayerLocomotion.wrapAngle(camYaw - sdx);
          camPitch = Math.max(-0.18, Math.min(0.75, camPitch + sdy));
          camIdleTimer = 0;
        }
      },
      setTouchLookActive: (a) => { touchLookActive = !!a; },
      isStarted: () => !!state.started,
      isDriving: () => !!state.drivingVehicle,
      isCutscene: () => !!state.cutscene,
      isPaused: () => !!UIShell.isPaused(),
      isShopOpen: () => !!UIShell.isShopOpen?.(),
      isRhythmPlaying: () => !!(window.Rhythm5Lane?.isPlaying?.()),
      isRhythmActive: () => !!(window.Rhythm5Lane?.isActive?.()),
      hasInteractPrompt: () => {
        const el = document.getElementById("interaction-prompt");
        if (!el || !el.classList.contains("visible")) return false;
        const raw = el.dataset.rawPrompt || el.textContent || "";
        return raw.includes("[E]") || raw.includes("Interagir") || raw.includes("E ");
      },
      hasNearCar: () => !state.drivingVehicle && !!findNearestDrivableVehicle(4.2),
      isCrouching: () => !!(player.loco && player.loco.crouching),
      onInteract: () => {
        window.AudioEngine?.ensureInit?.();
        handleInteractE();
      },
      onVehicleToggle: () => {
        window.AudioEngine?.ensureInit?.();
        handleVehicleToggleF();
      },
      onPunch: () => {
        window.AudioEngine?.ensureInit?.();
        triggerPunchCombo();
      },
      onCrouch: () => {
        if (state.started && !state.drivingVehicle && !UIShell.isPaused() && !UIShell.isShopOpen?.()) {
          window.PlayerLocomotion.toggleCrouch(player.loco);
          const cr = !!(player.loco && player.loco.crouching);
          window.AudioEngine?.playToggle?.(cr);
          UIShell.showFeedback(cr ? "Modo Furtivo (Agachado)" : "De Pé", "info", false);
        }
      },
      onPause: () => {
        if (state.started) UIShell.setPause(!UIShell.isPaused());
      },
      onHorn: () => {
        if (state.drivingVehicle) {
          window.AudioEngine?.ensureInit?.();
          window.AudioEngine?.playHorn?.();
          window.GameWorldNPCs?.triggerHornReaction?.(gameCtx, state.drivingVehicle.pos, state.drivingVehicle.yaw);
        }
      },
      onRadio: () => {
        if (state.drivingVehicle && !state.cutscene && !window.Rhythm5Lane.isActive()) {
          window.AudioEngine?.ensureInit?.();
          const st = window.AudioEngine?.cycleCarRadio?.(onRadioStatus);
          if (st) {
            UIShell.showRadioBanner?.(st.name, st.sub);
            UIShell.updateSpeedoRadio?.(st.name);
            if (st.isBandEasterEgg) window.GameStoryExpansion?.onBandRadioTuned?.(gameCtx, st);
          }
        }
      },
      onSkipCutscene: () => {
        if (state.cutscene) endCutscene();
      },
      onRhythmLane: (code) => {
        if (window.Rhythm5Lane?.handleKeyDown) window.Rhythm5Lane.handleKeyDown(code);
      }
    });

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
      if (e.code === "Escape" && UIShell.isOverlayModalOpen?.()) {
        UIShell.closeShop?.();
        UIShell.closeKeypad?.();
        UIShell.closeQrPoster?.();
        return;
      }
      if (e.code === "Escape" && state.cctvViewMode) {
        state.cctvViewMode = false;
        return;
      }
      if (e.code === "Escape" && state.started) { UIShell.setPause(!UIShell.isPaused()); return; }
      if (e.code === "F10" && state.started) {
        e.preventDefault();
        if (UIShell.isEditorMode?.()) {
          UIShell.setPause(!UIShell.isPaused() || !UIShell.isLiveEditor(), "editor", true);
        } else {
          UIShell.setPause(true, "editor", false);
        }
        return;
      }
      if (e.code === "KeyM" && state.started && !UIShell.isPaused()) { UIShell.setPause(true, "musicas", false); return; }
      if (UIShell.isPaused() || UIShell.isOverlayModalOpen?.()) return;
      if (state.started && !UIShell.isPaused() && !UIShell.isOverlayModalOpen?.() && !state.cutscene && !window.Rhythm5Lane.isActive() && ["KeyW", "KeyA", "KeyS", "KeyD", "KeyE", "KeyF"].includes(e.code)) {
        UIShell.setKeyboardActive?.();
        if (["KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) lockPointer();
      }
      if (e.code === "KeyE" || (state.pcLayout === "arrows" && e.code === "Enter")) {
        if (window.AudioEngine?.ensureInit) window.AudioEngine.ensureInit();
        handleInteractE();
      }
      if (e.code === "KeyF") handleVehicleToggleF();
      if (e.code === "KeyQ" && !e.repeat && state.started && !state.cutscene && !window.Rhythm5Lane.isActive()) {
        window.GameMissionRuntime?.cycleEquippedItem?.(gameCtx);
      }
      if (e.code === "KeyG" && !e.repeat && state.started && !state.cutscene && !window.Rhythm5Lane.isActive()) {
        window.GameMissionRuntime?.useEquippedItem?.(gameCtx);
      }
      if ((e.code === "KeyC" || (state.pcLayout === "arrows" && (e.code === "ControlRight" || e.code === "Numpad0"))) && !e.repeat && state.started && !state.drivingVehicle && !UIShell.isPaused()) {
        window.PlayerLocomotion.toggleCrouch(player.loco);
        const cr = !!(player.loco && player.loco.crouching);
        if (window.AudioEngine?.playToggle) window.AudioEngine.playToggle(cr);
        UIShell.showFeedback(cr ? "Modo Furtivo (Agachado)" : "De Pé", "info", false);
      }
      if (e.code === "KeyH" && state.drivingVehicle) {
        window.AudioEngine?.ensureInit?.();
        window.AudioEngine?.playHorn?.();
        window.GameWorldNPCs?.triggerHornReaction?.(gameCtx, state.drivingVehicle.pos, state.drivingVehicle.yaw);
      }
      if (e.code === "KeyR" && !e.repeat && state.drivingVehicle && !state.cutscene && !window.Rhythm5Lane.isActive()) {
        window.AudioEngine?.ensureInit?.();
        const st = window.AudioEngine?.cycleCarRadio?.(onRadioStatus);
        if (st) {
          UIShell.showRadioBanner?.(st.name, st.sub);
          UIShell.updateSpeedoRadio?.(st.name);
          if (st.isBandEasterEgg) window.GameStoryExpansion?.onBandRadioTuned?.(gameCtx, st);
        }
      }
    });
    window.addEventListener("keyup", (e) => { setKeyFlag(e, false); });
    document.getElementById("cutscene-skip-btn")?.addEventListener("click", endCutscene);
    document.getElementById("hud-item-box")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (state.started && !UIShell.isPaused() && !UIShell.isOverlayModalOpen?.() && !state.cutscene && !window.Rhythm5Lane.isActive()) {
        window.GameMissionRuntime?.cycleEquippedItem?.(gameCtx);
      }
    });

    canvas.addEventListener("mousedown", (e) => {
      if (UIShell.isLiveEditor()) { selectEditableByClick(e.clientX, e.clientY); return; }
      if (!state.started || UIShell.isPaused() || UIShell.isOverlayModalOpen?.() || state.cutscene || window.Rhythm5Lane.isActive()) return;
      if (e.button === 0) {
        if (document.pointerLockElement !== canvas) {
          lockPointer();
          mouseDragging = true; lastMouseX = e.clientX; lastMouseY = e.clientY;
          return;
        }
        if (!state.drivingVehicle) {
          if (state.equippedItemId && state.equippedItemId !== "punho") {
            window.GameMissionRuntime?.useEquippedItem?.(gameCtx);
          } else {
            triggerPunchCombo();
          }
        }
      } else if (e.button === 2) {
        lockPointer();
        mouseDragging = true; lastMouseX = e.clientX; lastMouseY = e.clientY;
      }
    });
    window.addEventListener("mouseup", () => { mouseDragging = false; });
    window.addEventListener("mousemove", (e) => {
      if (!state.started || UIShell.isPaused() || UIShell.isShopOpen?.() || state.cutscene || window.Rhythm5Lane.isActive()) return;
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

  const gpState = {
    connected: false,
    prevBtns: [],
    activeAxes: false,
    navCooldown: 0,
    held: { Space: false, ShiftLeft: false, KeyW: false, KeyS: false }
  };

  function releaseGamepadHeld() {
    for (const k of Object.keys(gpState.held)) {
      if (gpState.held[k]) {
        keys[k] = false;
        gpState.held[k] = false;
      }
    }
    if (gpState.activeAxes) {
      keys._joyF = 0;
      keys._joyR = 0;
      keys._touchSteer = 0;
      gpState.activeAxes = false;
    }
  }

  function applyDeadzone(raw, dz) {
    const abs = Math.abs(raw || 0);
    if (abs <= dz) return 0;
    const norm = (abs - dz) / Math.max(0.05, 1 - dz);
    return (raw < 0 ? -1 : 1) * Math.min(1, norm);
  }

  function pollGamepadInput(dt) {
    if (!navigator.getGamepads) return;
    let pad = UIShell.findActiveGamepad ? UIShell.findActiveGamepad() : null;
    if (!pad) {
      try {
        const pads = navigator.getGamepads();
        for (let i = 0; i < pads.length; i++) {
          if (pads[i] && pads[i].connected && (pads[i].buttons?.length || 0) >= 4) { pad = pads[i]; break; }
        }
      } catch (_) { return; }
    }

    if (!pad) {
      if (gpState.connected) {
        releaseGamepadHeld();
        gpState.prevBtns = [];
        gpState.connected = false;
        UIShell.setGamepadActive?.(false, "", state.padLayout || "std", false);
      }
      return;
    }
    const wasConnected = gpState.connected;
    gpState.connected = true;
    const anyPadActivity = (pad.buttons || []).some(b => b && (b.pressed || b.value > 0.3)) ||
      (pad.axes || []).some(a => Math.abs(a || 0) > 0.25);
    UIShell.setGamepadActive?.(true, pad.id || "", state.padLayout || "std", anyPadActivity || !wasConnected);

    const btnDown = (idx) => {
      const b = pad.buttons && pad.buttons[idx];
      return !!(b && (b.pressed || b.value > 0.45));
    };
    const justPressed = (idx) => btnDown(idx) && !gpState.prevBtns[idx];
    const saveBtns = () => {
      const len = pad.buttons ? pad.buttons.length : 0;
      for (let i = 0; i < len; i++) gpState.prevBtns[i] = btnDown(i);
    };

    if (gpState.navCooldown > 0) gpState.navCooldown = Math.max(0, gpState.navCooldown - dt);

    const overlayOpenNow = !!UIShell.isOverlayModalOpen?.();
    const pausedNow = !!UIShell.isPaused();
    const rhythmActiveNow = !!window.Rhythm5Lane?.isActive?.();
    const rhythmPlayingNow = !!window.Rhythm5Lane?.isPlaying?.();
    const rhythmSetupNow = rhythmActiveNow && !rhythmPlayingNow;

    if (justPressed(9) && state.started) {
      if (state.cctvViewMode) state.cctvViewMode = false;
      else if (rhythmPlayingNow) window.Rhythm5Lane.close(true);
      else if (overlayOpenNow) UIShell.handleGamepadMenu?.("cancel");
      else if (rhythmSetupNow) window.Rhythm5Lane.handleKeyDown("Enter");
      else UIShell.setPause(!pausedNow);
      saveBtns();
      return;
    }

    if (overlayOpenNow || pausedNow || rhythmSetupNow) {
      const axX = pad.axes && pad.axes.length > 0 ? pad.axes[0] : 0;
      const axY = pad.axes && pad.axes.length > 1 ? pad.axes[1] : 0;
      const dUp = btnDown(12) || axY < -0.4;
      const dDown = btnDown(13) || axY > 0.4;
      const dLeft = btnDown(14) || axX < -0.4;
      const dRight = btnDown(15) || axX > 0.4;
      const anyDir = dUp || dDown || dLeft || dRight;
      const fireDir = anyDir && gpState.navCooldown <= 0;
      if (fireDir) gpState.navCooldown = 0.22;
      if (!anyDir) gpState.navCooldown = 0;

      if (rhythmSetupNow) {
        if (fireDir) {
          if (dUp) window.Rhythm5Lane.handleKeyDown("ArrowUp");
          else if (dDown) window.Rhythm5Lane.handleKeyDown("ArrowDown");
          else if (dLeft) window.Rhythm5Lane.handleKeyDown("ArrowLeft");
          else if (dRight) window.Rhythm5Lane.handleKeyDown("ArrowRight");
        } else if (justPressed(0)) {
          window.Rhythm5Lane.handleKeyDown("Enter");
        } else if (justPressed(1)) {
          window.Rhythm5Lane.handleKeyDown("Backspace");
        }
      } else if (UIShell.handleGamepadMenu) {
        if (fireDir) {
          if (dUp) UIShell.handleGamepadMenu("up");
          else if (dDown) UIShell.handleGamepadMenu("down");
          else if (dLeft) UIShell.handleGamepadMenu("left");
          else if (dRight) UIShell.handleGamepadMenu("right");
        } else if (justPressed(4)) {
          UIShell.handleGamepadMenu("tabPrev");
        } else if (justPressed(5)) {
          UIShell.handleGamepadMenu("tabNext");
        } else if (justPressed(3)) {
          UIShell.handleGamepadMenu("subtab");
        } else if (justPressed(0)) {
          UIShell.handleGamepadMenu("confirm");
        } else if (justPressed(1)) {
          UIShell.handleGamepadMenu("cancel");
        }
      }
      releaseGamepadHeld();
      saveBtns();
      return;
    }

    const paused = !!UIShell.isOverlayModalOpen?.();
    if (!state.started || paused) {
      releaseGamepadHeld();
      saveBtns();
      return;
    }

    if (state.cctvViewMode) {
      if (justPressed(1) || justPressed(2) || justPressed(3)) state.cctvViewMode = false;
      releaseGamepadHeld();
      saveBtns();
      return;
    }

    if (state.cutscene) {
      if (justPressed(0) || justPressed(1)) endCutscene();
      releaseGamepadHeld();
      saveBtns();
      return;
    }

    if (rhythmPlayingNow) {
      if (justPressed(1)) {
        window.Rhythm5Lane.close(true);
        releaseGamepadHeld();
        saveBtns();
        return;
      }
      const laneBtns = [
        [4, "KeyF"],
        [6, "KeyG"],
        [0, "KeyH"],
        [7, "KeyJ"],
        [5, "KeyK"]
      ];
      for (let i = 0; i < laneBtns.length; i++) {
        if (justPressed(laneBtns[i][0])) window.Rhythm5Lane.handleKeyDown(laneBtns[i][1]);
      }
      releaseGamepadHeld();
      saveBtns();
      return;
    }

    const dz = Math.max(0.05, Math.min(0.4, Number(state.padDeadzone) || 0.15));
    const southpaw = state.padLayout === "southpaw";
    const alt = state.padLayout === "alt";
    const lx = applyDeadzone(pad.axes[southpaw ? 2 : 0], dz);
    const ly = applyDeadzone(pad.axes[southpaw ? 3 : 1], dz);
    const rx = applyDeadzone(pad.axes[southpaw ? 0 : 2], dz);
    const ry = applyDeadzone(pad.axes[southpaw ? 1 : 3], dz);

    const camSens = (Number(state.padSens) || 1.0) * 2.4 * dt;
    if (Math.abs(rx) > 0.01 || Math.abs(ry) > 0.01) {
      const ySign = state.padInvertY ? -1 : 1;
      if (state.drivingVehicle) {
        carCamYawOff = window.PlayerLocomotion.wrapAngle(carCamYawOff - rx * camSens);
        carCamPitch = Math.max(-0.08, Math.min(0.85, carCamPitch + ry * camSens * 0.72 * ySign));
        carCamIdleTimer = 0;
      } else {
        camYaw = window.PlayerLocomotion.wrapAngle(camYaw - rx * camSens);
        camPitch = Math.max(-0.18, Math.min(0.75, camPitch + ry * camSens * 0.72 * ySign));
        camIdleTimer = 0;
      }
    }

    const idxJump = alt ? 1 : 0;
    const idxCrouch = alt ? 0 : 1;
    const idxInteract = alt ? 3 : 2;
    const idxVehicle = alt ? 2 : 3;
    const idxRadio = alt ? 6 : 4;
    const idxActionR = alt ? 7 : 5;
    const idxBrake = alt ? 4 : 6;
    const idxGas = alt ? 5 : 7;

    const setPadKey = (keyName, on) => {
      if (on) {
        keys[keyName] = true;
        gpState.held[keyName] = true;
      } else if (gpState.held[keyName]) {
        keys[keyName] = false;
        gpState.held[keyName] = false;
      }
    };

    if (justPressed(idxInteract)) {
      window.AudioEngine?.ensureInit?.();
      handleInteractE();
    }
    if (justPressed(idxVehicle)) {
      window.AudioEngine?.ensureInit?.();
      handleVehicleToggleF();
    }

    if (state.drivingVehicle) {
      if (Math.abs(lx) > 0.01) {
        keys._touchSteer = lx;
        gpState.activeAxes = true;
      } else if (gpState.activeAxes) {
        keys._touchSteer = 0;
        gpState.activeAxes = false;
      }
      keys._joyF = 0;
      keys._joyR = 0;
      setPadKey("KeyW", btnDown(idxGas));
      setPadKey("KeyS", btnDown(idxBrake));
      setPadKey("Space", btnDown(idxJump));
      setPadKey("ShiftLeft", false);
      if (justPressed(idxActionR)) {
        window.AudioEngine?.ensureInit?.();
        window.AudioEngine?.playHorn?.();
        window.GameWorldNPCs?.triggerHornReaction?.(gameCtx, state.drivingVehicle.pos, state.drivingVehicle.yaw);
      }
      if (justPressed(idxRadio)) {
        window.AudioEngine?.ensureInit?.();
        const st = window.AudioEngine?.cycleCarRadio?.(onRadioStatus);
        if (st) {
          UIShell.showRadioBanner?.(st.name, st.sub);
          UIShell.updateSpeedoRadio?.(st.name);
        }
      }
    } else {
      if (Math.abs(lx) > 0.01 || Math.abs(ly) > 0.01) {
        keys._joyR = lx;
        keys._joyF = -ly;
        gpState.activeAxes = true;
      } else if (gpState.activeAxes) {
        keys._joyR = 0;
        keys._joyF = 0;
        gpState.activeAxes = false;
      }
      keys._touchSteer = 0;
      setPadKey("KeyW", false);
      setPadKey("KeyS", false);
      setPadKey("Space", btnDown(idxJump));
      setPadKey("ShiftLeft", btnDown(idxGas) || btnDown(10));
      if (justPressed(idxCrouch)) {
        window.PlayerLocomotion.toggleCrouch(player.loco);
        const cr = !!(player.loco && player.loco.crouching);
        window.AudioEngine?.playToggle?.(cr);
        UIShell.showFeedback(cr ? "Modo Furtivo (Agachado)" : "De Pé", "info", false);
      }
      if (justPressed(idxActionR)) {
        window.AudioEngine?.ensureInit?.();
        triggerPunchCombo();
        if (state.padVibration && pad.vibrationActuator?.playEffect) {
          try { pad.vibrationActuator.playEffect("dual-rumble", { duration: 75, weakMagnitude: 0.25, strongMagnitude: 0.15 }); } catch (_) {}
        }
      }
      // Inventário a pé nas setas ◄ / ► do comando (D-Pad) + usar/beber (▲ ou LB/L1)
      if (justPressed(14)) window.GameMissionRuntime?.cycleEquippedItem?.(gameCtx, -1);
      if (justPressed(15)) window.GameMissionRuntime?.cycleEquippedItem?.(gameCtx, 1);
      if (justPressed(12) || justPressed(idxRadio)) window.GameMissionRuntime?.useEquippedItem?.(gameCtx);
    }

    saveBtns();
  }

  let lastTs = performance.now(), fpsFrames = 0, fpsAcc = 0, lastSnapTs = 0, lastFrameRenderTs = 0, lastRadarTs = 0, lastDynResTs = 0;
  function animate(now = performance.now()) {
    requestAnimationFrame(animate);
    if (state.fpsLimit > 0 && (now - lastFrameRenderTs) < (1000 / state.fpsLimit) - 1.5) return;
    lastFrameRenderTs = now;
    const rawDt = Math.max(0.0001, (now - lastTs) / 1000);
    const realDt = Math.min(0.20, rawDt); // mantém velocidade real até 5 FPS (zero câmara lenta!)
    const dt = Math.min(0.06, rawDt);     // passo seguro para timers/UI/cutscenes
    lastTs = now;
    const elapsed = now * 0.001;
    pollGamepadInput(dt);

    fpsFrames++; fpsAcc += rawDt;
    if (fpsAcc >= 0.6) {
      state.currentFps = Math.round(fpsFrames / fpsAcc);
      const el = document.getElementById("hud-fps");
      if (el) el.textContent = `${state.currentFps} FPS`;
      fpsFrames = 0; fpsAcc = 0;
      // Resolução dinâmica (apenas em telemóvel ou preset Baixo) para estabilidade térmica
      const isMobDyn = document.documentElement.classList.contains("mobile-adaptive") || state.preset === "low";
      if (isMobDyn && state.started && !UIShell.isPaused() && renderer && (now - lastDynResTs) > 1500) {
        lastDynResTs = now;
        const prevDyn = state.dynamicResScale || 1.0;
        let nextDyn = prevDyn;
        if (state.currentFps > 0 && state.currentFps < 24 && prevDyn > 0.72) nextDyn = Math.max(0.72, prevDyn - 0.06);
        else if (state.currentFps > 34 && prevDyn < 1.0) nextDyn = Math.min(1.0, prevDyn + 0.04);
        if (nextDyn !== prevDyn) {
          state.dynamicResScale = nextDyn;
          const maxPR = document.documentElement.classList.contains("mobile-adaptive") ? 0.85 : 1.0;
          renderer.setPixelRatio(Math.min(maxPR, (window.devicePixelRatio || 1) * (state.baseResScale || 0.9) * nextDyn));
        }
      }
    }

    if (!state.started) {
      window.TouchControls?.sync?.();
      camera.position.set(Math.sin(elapsed * 0.14) * 34, 15, Math.cos(elapsed * 0.14) * 38);
      camera.lookAt(0, 3, 0);
      renderer.render(scene, camera);
      return;
    }

    const shopOpen = !!UIShell.isOverlayModalOpen?.();
    const hideCursor = state.started && !UIShell.isPaused() && !shopOpen && !state.cutscene && !window.Rhythm5Lane.isActive() && !window.TouchControls?.isTouchMode?.();
    if (renderer && renderer.domElement) {
      renderer.domElement.classList.toggle("gameplay-cursor-hidden", hideCursor);
    }

    const elevOpen = !!(UIShell.isElevatorMenuOpen && UIShell.isElevatorMenuOpen());
    if ((!UIShell.isPaused() && !shopOpen && !elevOpen) || UIShell.isLiveEditor()) {
      if (state.doorTransition) {
        updateDoorTransition(dt);
      } else if (state.cutscene) {
        updateCutscene(dt);
      } else if (window.Rhythm5Lane && window.Rhythm5Lane.isPlaying && window.Rhythm5Lane.isPlaying()) {
        // Camada 1 — StageCamera independente da jogabilidade (alterna 4 planos suaves: pan, orbit, zoom, close-up!)
        const rMode = window.Rhythm5Lane.getMode ? window.Rhythm5Lane.getMode() : "piano";
        const anchor = rMode === "elecuente"
          ? elToWorld(1.2, -1.0)
          : (rMode === "musicbox" ? { x: -12.8, z: -12.2 } : { x: -41.1 + HOME_OX, z: 9.5 + HOME_OZ });
        const baseY = rMode === "elecuente" ? 5.10 : (rMode === "musicbox" ? 0.54 : 4.2);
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
      } else if (activeLocation === "cctv_room" && state.cctvViewMode) {
        // Vista fixa apenas do conjunto de 6 monitores modernos widescreen (2×3) colados na secretária
        camera.position.set(222.0, 81.56, -14.32);
        camera.lookAt(222.0, 81.52, -16.57);
      } else if (!window.Rhythm5Lane.isActive()) {
        if (!UIShell.isLiveEditor()) {
          const physSteps = Math.max(1, Math.min(5, Math.ceil(realDt / 0.033)));
          const physDt = realDt / physSteps;
          for (let ps = 0; ps < physSteps; ps++) {
            if (!state.drivingVehicle) updatePlayerOnFoot(physDt, elapsed);
            if (activeLocation === "exterior") updateVehicles(physDt, elapsed);
          }
        }
        updateNPCs(Math.min(0.12, rawDt), elapsed);
      }
      if (activeLocation === "hero_house" && heroDoors.length > 0) {
        for (let i = 0; i < heroDoors.length; i++) {
          const hd = heroDoors[i];
          if (!hd.pivot) continue;
          const targetRot = hd.open ? hd.openAngle : 0;
          hd.pivot.rotation.y += (targetRot - hd.pivot.rotation.y) * Math.min(1, dt * 8.5);
        }
      }
      if (activeLocation === "cctv_room" && cctvVideoController?.update) {
        cctvVideoController.update(elapsed);
      }
      updateEnvironmentAndTriggers(dt, elapsed);
      window.GameStoryExpansion?.update?.(gameCtx, dt, elapsed);
      updatePrompts();

      if (moonLight && moonLight.castShadow) {
        const refP = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
        const sx = Math.round(refP.x / 2) * 2;
        const sz = Math.round(refP.z / 2) * 2;
        if (moonLight.target.position.x !== sx || moonLight.target.position.z !== sz) {
          moonLight.target.position.set(sx, 0, sz);
          moonLight.position.set(sx + 48, 78, sz - 38);
        }
      }

      if (state.punchCooldown > 0) state.punchCooldown -= dt;
      if (state.fightTimer > 0) {
        state.fightTimer -= dt;
        if (state.fightTimer <= 0) UIShell.setFightCrosshair(false);
      }
      if (state.substanceEffect) {
        state.substanceEffect.timer -= dt;
        if (state.substanceEffect.timer <= 0) state.substanceEffect = null;
      }
      updateRainSystem(dt);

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
        if (activeLocation === "beggar_house") locName = "Casa do Mendigo · N.º 31";
        else if (activeLocation === "cctv_room") locName = "Sala de Vigilância · Câmaras";
        else if (activeLocation === "hero_house") locName = cp.y >= 6.8 ? "2.º Andar (Prédio de Nero)" : (cp.y > 2.8 ? "1.º Direito · T4 (Casa de Nero)" : "Átrio R/C (Prédio de Nero)");
        else if (cp.x > -28.5 && cp.x < -9.5 && cp.z > -21.8 && cp.z < -5.6) locName = "Bar Music Box (R/C)";
        else if (Math.abs(cpPa.x) < 8.8 && Math.abs(cpPa.z) < 6.8) locName = "Pensão Amor (Bar)";
        else if (cp.x > 194.8 && cp.x < 212.8 && cp.z > 100.2 && cp.z < 120.2) locName = "Tasca do Cais (Bar)";
        else if (cpEl.x > -24.5 && cpEl.x < 4.5 && Math.abs(cpEl.z) < 14.5) locName = cp.y >= 3.8 ? "Discoteca Elocuente (2.º Piso VIP)" : "Discoteca Elocuente";
        else if (cpGar.x > 6.0 && cpGar.x < 32.5 && cpGar.z > -22.2 && cpGar.z < -0.5) locName = "Garagem Videoclip";
        else if (cp.x >= 40.8 && cp.x <= 126.0 && cp.z >= 96.8 && cp.z <= 125.5) locName = "Parque Sul (30×10)";
        else if (cp.x >= -430 && cp.x <= -335 && cp.z >= -42.8 && cp.z <= -13) locName = "Parque Oeste";
        else if (cp.z >= 130.0) locName = "Passadiço / Rio Tejo";
        else if (cp.z >= 125.0) locName = "Av. Ribeira das Naus";
        else if (cp.x >= -72 && cp.x <= 214 && cp.z >= -6.3 && cp.z <= 6.3) locName = "Pink Street";
        else if (masterplanGetForestY && masterplanGetForestY(cp.x, cp.z) > 0.15) locName = "Mata & Vale Nordeste";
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
            trafficInfo: trafficAI?.getStats ? trafficAI.getStats(player.pos) : null,
            npcCount: npcs.length,
            fps: state.currentFps || 0,
            frameMs: Number((rawDt * 1000).toFixed(1)),
            drawCalls: renderer?.info?.render?.calls || 0,
            triangles: renderer?.info?.render?.triangles || 0,
            effResPct: Math.round((state.baseResScale || 0.9) * (state.dynamicResScale || 1.0) * 100),
            gpuName: state.gpuName || "—",
            elapsed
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
          } : null,
          activeLocation,
          !!state.rainEnabled
        );
      }
      // O minimapa acompanha SEMPRE a orientação do corpo do personagem/veículo (NÃO a câmara!) — limitado a ~16 Hz para poupar CPU/Canvas!
      if (now - lastRadarTs >= 60 || UIShell.isPaused()) {
        lastRadarTs = now;
        const bodyYaw = state.drivingVehicle ? state.drivingVehicle.yaw : player.yaw;
        const sideTarget = window.GameStoryExpansion?.getSideRadarTarget?.(gameCtx) || null;
        const radarVehs = activeLocation === "exterior"
          ? vehicles.filter(v => !v._trafficCulled).map(v => ({ x: v.pos.x, z: v.pos.z }))
          : [];
        UIShell.drawRadar(player.pos, bodyYaw, getRadarTarget(), radarVehs, [], sideTarget, activeLocation);
      }
    }
    window.TouchControls?.sync?.();

    if (activeLocation === "exterior" && window.LightGlare) window.LightGlare.update(camera, elapsed);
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
