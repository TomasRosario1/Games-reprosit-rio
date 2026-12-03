/* ============================================================================
   ÁLBUM EXPERIMENTAL — SÍTIO DE TESTES (SANDBOX 3D COMPLETO)
   - Zona 1: TODOS os 20 carros e variantes 3D 100% conduzíveis [F]
             (modelos reais .glb/.gltf + frota esculpida de passageiros com
             física de derrapagem Pacejka, skidmarks, fumo de pneus, 4 rodas
             animadas e colisão progressiva com queda de peças!)
   - Zona 2: TODOS os 48 personagens e variantes (clássico reais + Protagonistas +
             Peões + Catálogo completo person_00..19.glb) vestíveis/jogáveis [E]
   - Zona 3: TODOS os 29 objetos, mobília, luzes, palcos, portões e marcadores do jogo
   - Zona 4: TODAS as 26 fachadas, telhados, pavimentos e texturas PBR reais
   - Zona 5: Pista oval de testes + lombas de suspensão + slalom
   - Câmara 3.ª Pessoa com Escudo Anti-Clipping em 3 Camadas + Modo Livre [C]
   - Iluminação Dia Claro / Estúdio / Noite Lisboa [L] + Animações [V] + 22 Filtros [T]
   ============================================================================ */
(() => {
  "use strict";

  const TEX_BASE = "../assets/textures/";
  const PBR_BASE = "../assets/textures/pbr/";
  const CHAR_BASE = "../assets/characters/";
  const BASE_CHAR_DIR = "../assets/characters/base/";
  const VEH_BASE = "../assets/vehicles/";

  const LIGHT_MODES = [
    { id: "day",    label: "Dia Claro",    bg: 0x6ea0d4, fog: 0x7ba9d6, fogNear: 150, fogFar: 480, hemiSky: 0xdcecff, hemiGnd: 0x5c5852, hemiInt: 0.95, sunCol: 0xfff5e4, sunInt: 1.15, fillInt: 0.42, exposure: 1.05, nightEmissive: 0.25 },
    { id: "studio", label: "Estúdio",      bg: 0x1e222e, fog: 0x1e222e, fogNear: 140, fogFar: 460, hemiSky: 0xeef3ff, hemiGnd: 0x454a5a, hemiInt: 0.88, sunCol: 0xffffff, sunInt: 0.92, fillInt: 0.55, exposure: 1.00, nightEmissive: 0.55 },
    { id: "night",  label: "Noite Lisboa", bg: 0x090c16, fog: 0x101322, fogNear: 75,  fogFar: 320, hemiSky: 0x445a90, hemiGnd: 0x261a14, hemiInt: 0.32, sunCol: 0xffc888, sunInt: 0.42, fillInt: 0.14, exposure: 0.96, nightEmissive: 1.00 }
  ];

  const ANIM_MODES = [
    { id: "walk",  label: "Andar" },
    { id: "idle",  label: "Parado" },
    { id: "run",   label: "Correr" },
    { id: "dance", label: "Dançar" }
  ];

  const FILTER_CYCLE = [
    "clean_raw", "noite_sodio_quente", "noite_azul_humida", "neon_tropical", "cinza_urbano", "hd_bloom",
    "retro_1998", "retro_dither", "tv_480i", "crt_tubo", "vhs_2002",
    "lisbon_gold", "lisbon_rain", "samuka_pink", "nero_red", "delyk_blue",
    "santana_grn", "noir_pb", "film_35mm", "nitido_2000", "arcade_neon", "cctv_cam"
  ];

  // Parâmetros canónicos do Super-Oval de Alta Velocidade (Zona 6 · Curvas Inclinadas · ~740m/volta!)
  const OVAL = {
    cx: 260,
    cz: 17,
    halfS: 78,
    rad: 68,
    halfW: 12.5,
    bankH: 4.8
  };

  const ZONES = {
    center:     { x: 0,    y: 0.05, z: 4,    yaw: Math.PI,     camYaw: 0.0,           label: "Praça Central do Showroom" },
    vehicles:   { x: 0,    y: 0.05, z: -9,   yaw: Math.PI,     camYaw: 0.0,           label: "Zona 1 · Carros & Variantes (20)" },
    characters: { x: 26,   y: 0.05, z: 7.5,  yaw: 0,           camYaw: Math.PI,       label: "Zona 2 · Personagens & Variantes (48)" },
    objects:    { x: -28,  y: 0.05, z: 7.5,  yaw: 0,           camYaw: Math.PI,       label: "Zona 3 · Objetos, Mobília & Props (29)" },
    materials:  { x: 0,    y: 0.05, z: 61.5, yaw: 0,           camYaw: Math.PI,       label: "Zona 4 · Fachadas & Materiais PBR (26)" },
    track:      { x: -72,  y: 0.05, z: -57,  yaw: Math.PI / 2, camYaw: -Math.PI / 2,  label: "Zona 5 · Pista de Testes Automóvel (Viragem, Altos & Baixos)" },
    oval:       { x: 192,  y: 0.05, z: 33,   yaw: Math.PI,     camYaw: 0.0,           label: "Zona 6 · Oval de Alta Velocidade (Curvas Inclinadas · 740m)" }
  };

  const ovalLapState = {
    maxKmh: 0,
    laps: 0,
    lapStartTs: 0,
    lastLapSec: 0,
    bestLapSec: 0,
    passedHalf: false,
    prevZ: 33
  };

  const state = {
    lightIdx: 0,
    animIdx: 0,
    filterIdx: 0,
    freeCam: false,
    wideMode: false,
    drivingVehicle: null,
    vehicleMount: null,
    garageOpen: false,
    garageAmt: 0,
    activeCharName: "Nero Dancho (Emmet)",
    punchStep: 0,
    punchCooldown: 0
  };

  const keys = {};
  let camYaw = 0.0;
  let camPitch = 0.18;
  let camDist = 4.6;
  let smoothCamDist = 4.6;
  let smoothCarCamDist = 7.4;
  let carCamYawOff = 0.0;
  let carCamPitch = 0.22;
  let carCamDist = 7.4;
  let camIdleTimer = 0;
  let carCamIdleTimer = 0;
  const CAM_MAGNET_DELAY = 3.0;
  const CAR_CAM_MAGNET_DELAY = 0.18;
  let mouseDragging = false;
  let lastMouseX = 0, lastMouseY = 0;

  let renderer, scene, camera, gltfLoader, texLoader;
  let hemiLight, sunLight, fillLight, carHeadlight;
  const zoneLights = [];
  const emissiveMaterials = [];
  const texCache = {};
  const colliders = [];
  const cameraWallMeshes = [];
  const exhibits = [];       // { x, z, tag, name, meta }
  const vehicles = [];
  const displayChars = [];   // { name, file, variant, x, z, modelKey, tintHex, height, root, mixer, actions, activeAction, clips, facingOffset }
  const animatedMixers = [];

  let ceilingFanBlades = null;
  let garageDoorMesh = null;
  let blueCylinderMarker = null;
  let redArrowMesh = null;
  let sbCarFX = null;
  let sbPropsFX = null;
  let sbDamageNotice = "";
  let sbDamageNoticeTimer = 0;

  const templates = {
    emmet: null,
    emmetRigged: null,
    emmetStatic: null,
    denise: null,
    monza: null,
    carBlender: null,
    carSedan: null,
    carHatch: null,
    persons: {} // person_00 .. person_19
  };

  const player = {
    group: null,
    model: null,
    mixer: null,
    actions: {},
    activeAction: null,
    armatureNode: null,
    loco: window.PlayerLocomotion.createController(Math.PI),
    facingOffset: 0,
    pos: new THREE.Vector3(0, 0.05, 4),
    vel: new THREE.Vector3(),
    yaw: Math.PI,
    grounded: true
  };

  const freeCamPos = new THREE.Vector3(0, 18, 22);

  // ---------- UTILITÁRIOS TEXTURA, PLACAS & COLISÃO ----------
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
    t.anisotropy = 8;
    texCache[key] = t;
    return t;
  }

  function makePBR(colorPath, normalPath, repX = 1, repY = 1, extra = {}) {
    const opts = {
      map: loadImgTex(colorPath, repX, repY, true),
      roughness: extra.roughness !== undefined ? extra.roughness : 0.78,
      metalness: extra.metalness !== undefined ? extra.metalness : 0.08,
      color: extra.color !== undefined ? extra.color : 0xffffff
    };
    if (normalPath) {
      opts.normalMap = loadImgTex(normalPath, repX, repY, false);
      opts.normalScale = new THREE.Vector2(extra.normalScale || 0.85, extra.normalScale || 0.85);
    }
    if (extra.emissiveMap) {
      opts.emissiveMap = loadImgTex(extra.emissiveMap, repX, repY, true);
      opts.emissive = new THREE.Color(extra.emissiveColor || 0xffc670);
      opts.emissiveIntensity = extra.emissiveIntensity !== undefined ? extra.emissiveIntensity : 0.45;
    }
    if (extra.transparent) {
      opts.transparent = true;
      opts.alphaTest = extra.alphaTest || 0;
    }
    if (extra.side) opts.side = extra.side;
    const mat = new THREE.MeshStandardMaterial(opts);
    if (extra.emissiveMap) emissiveMaterials.push(mat);
    return mat;
  }

  function addCollider(minX, maxX, minZ, maxZ, minY = -1, maxY = 12) {
    colliders.push({ minX, maxX, minZ, maxZ, minY, maxY });
  }

  function addBox(w, h, d, mat, x, y, z, collide = false, camBlock = false) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = h > 0.25 && h < 12;
    m.receiveShadow = true;
    scene.add(m);
    if (collide) addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y - h / 2, y + h / 2);
    if (camBlock || collide || h >= 0.4) cameraWallMeshes.push(m);
    return m;
  }

  function createLabelTexture(title, subtitle = "", accent = "#f2b705", w = 512, h = 148) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(8, 10, 16, 0.94)";
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(0, 0, w, 10);
    g.strokeStyle = "rgba(255,255,255,0.22)";
    g.lineWidth = 4;
    g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = "#ffffff";
    g.font = "400 32px 'Helvetica Neue', Helvetica, Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(title.slice(0, w >= 700 ? 48 : 34), w / 2, subtitle ? 56 : 78);
    if (subtitle) {
      g.fillStyle = accent;
      g.font = "400 22px 'Helvetica Neue', Helvetica, Arial, sans-serif";
      g.fillText(subtitle.slice(0, w >= 700 ? 64 : 44), w / 2, 106);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // Placa de exposição inclinada à frente de cada veículo/personagem/objeto
  function placePlaque(x, z, rotY, title, subtitle, accent = "#f2b705", width = 2.0) {
    const g = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e222b, metalness: 0.6, roughness: 0.4 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.72, 8), postMat);
    post.position.y = 0.36;
    g.add(post);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(width, width * 0.31),
      new THREE.MeshBasicMaterial({ map: createLabelTexture(title, subtitle, accent), side: THREE.DoubleSide })
    );
    board.position.set(0, 0.78, 0.04);
    board.rotation.x = -0.35;
    g.add(board);
    g.position.set(x, 0.02, z);
    g.rotation.y = rotY;
    scene.add(g);
    return g;
  }

  // Pórtico elevado para identificar cada zona ao longe
  function buildZoneArch(x, z, rotY, title, subtitle, accentHex) {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x1b1f29, metalness: 0.72, roughness: 0.35 });
    const barMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(accentHex) });
    [-4.4, 4.4].forEach(px => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.6, 0.28), metal);
      col.position.set(px, 2.3, 0);
      g.add(col);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.2, 0.32), barMat);
      strip.position.set(px, 2.3, 0);
      g.add(strip);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.28, 0.35), metal);
    beam.position.set(0, 4.55, 0);
    g.add(beam);

    const signMat = new THREE.MeshBasicMaterial({
      map: createLabelTexture(title, subtitle, accentHex, 768, 180),
      side: THREE.DoubleSide
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.95), signMat);
    sign.position.set(0, 3.6, 0.19);
    g.add(sign);
    const signBack = sign.clone();
    signBack.position.z = -0.19;
    signBack.rotation.y = Math.PI;
    g.add(signBack);

    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
  }

  // ---------- TEXTURAS PROCEDURAIS DO JOGO (TAPETE PERSA + PORTA VIDRO) ----------
  function createPersianRugTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#4d0f15"; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#b58b38"; g.lineWidth = 18; g.strokeRect(22, 22, 468, 468);
    g.strokeStyle = "#16243d"; g.lineWidth = 28; g.strokeRect(48, 48, 416, 416);
    g.strokeStyle = "#c89f48"; g.lineWidth = 6;  g.strokeRect(70, 70, 372, 372);
    g.fillStyle = "#6e161d"; g.fillRect(76, 76, 360, 360);
    g.save();
    g.translate(256, 256); g.rotate(Math.PI / 4);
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
    tex.anisotropy = 8;
    return tex;
  }

  function createLisbonGlassDoorTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#ded9ce"; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = "#b5aea0"; g.lineWidth = 10; g.strokeRect(10, 10, 236, 492);
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 2; col++) {
        const x = 32 + col * 102, y = 32 + row * 62;
        const gr = g.createLinearGradient(x, y, x + 86, y + 52);
        gr.addColorStop(0, "#aebfc4"); gr.addColorStop(1, "#7b8d94");
        g.fillStyle = gr; g.fillRect(x, y, 86, 50);
        g.strokeStyle = "#eae5da"; g.lineWidth = 5; g.strokeRect(x, y, 86, 50);
      }
    }
    g.strokeStyle = "#bcb5a6"; g.lineWidth = 6; g.strokeRect(32, 362, 192, 118);
    g.fillStyle = "#c89e3c"; g.fillRect(216, 260, 18, 42);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // ---------- CHÃO, PISTA OVAL DE TESTES & LOMBAS DE SUSPENSÃO ----------
  function buildArenaAndTestTrack() {
    // Base exterior ampla cobrindo Arena Principal + Super-Oval de Alta Velocidade (Zona 6!)
    const outerFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(1100, 900),
      makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 72, 60, { color: 0x3b404c, roughness: 0.92 })
    );
    outerFloor.rotation.x = -Math.PI / 2;
    outerFloor.position.set(140, -0.05, 17);
    outerFloor.receiveShadow = true;
    scene.add(outerFloor);

    // Piso central do Sítio de Testes (Calçada + Betão limpo de exposição)
    const yard = new THREE.Mesh(
      new THREE.PlaneGeometry(148, 134),
      makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 24, 22, { color: 0x8e939e, roughness: 0.85 })
    );
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(0, 0.0, 17);
    yard.receiveShadow = true;
    scene.add(yard);

    // Praça Central em Calçada Portuguesa (separada 6 cm do piso central — zero z-fighting!)
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(8.8, 9.2, 0.06, 36),
      makePBR(TEX_BASE + "calcada_lisbon.png", TEX_BASE + "calcada_lisbon_normal.png", 6, 6, { roughness: 0.85 })
    );
    plaza.position.set(0, 0.04, 2);
    plaza.receiveShadow = true;
    scene.add(plaza);

    // Tapetes de setor no chão (3 cm acima do piso central — nunca coplanares!)
    const sectorPads = [
      { x: 0,   z: -24, w: 108, d: 34, col: 0x2a2f3a }, // Zona 1: Veículos
      { x: 38,  z: 31,  w: 58,  d: 52, col: 0x2d2436 }, // Zona 2: Personagens
      { x: -40, z: 33,  w: 58,  d: 52, col: 0x25302c }, // Zona 3: Objetos
      { x: 0,   z: 69.5,w: 112, d: 18, col: 0x2b2824 }  // Zona 4: Materiais
    ];
    sectorPads.forEach(p => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(p.w, p.d),
        new THREE.MeshStandardMaterial({ color: p.col, roughness: 0.88 })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(p.x, 0.03, p.z);
      m.receiveShadow = true;
      scene.add(m);
    });

    // Pista de Condução Perimetral em Asfalto Real — retas laterais cortadas a 134 m para ZERO sobreposição nos 4 cantos!
    const asphaltMat = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 24, 2, { color: 0xc5cad2, roughness: 0.64 });
    const asphaltSide = makePBR(PBR_BASE + "Asphalt010_Color.png", PBR_BASE + "Asphalt010_Normal.jpg", 2, 20, { color: 0xc5cad2, roughness: 0.64 });
    const trackPieces = [
      { w: 184, d: 14, x: 0,   z: -57, mat: asphaltMat },
      { w: 184, d: 14, x: 0,   z: 91,  mat: asphaltMat },
      { w: 14,  d: 134,x: -85, z: 17,  mat: asphaltSide },
      { w: 14,  d: 134,x: 85,  z: 17,  mat: asphaltSide }
    ];
    trackPieces.forEach(tp => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(tp.w, tp.d), tp.mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(tp.x, 0.04, tp.z);
      m.receiveShadow = true;
      scene.add(m);
    });

    // Linhas tracejadas amarelas apenas nas secções planas (evita atravessar lombas/rampas 3D!)
    const yMat = new THREE.MeshBasicMaterial({ color: 0xf2b705 });
    for (let x = -78; x <= 78; x += 8) {
      const dashN = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.25), yMat);
      dashN.rotation.x = -Math.PI / 2; dashN.position.set(x, 0.08, -57); scene.add(dashN);
    }
    for (let z = -48; z <= 84; z += 8) {
      const dashW = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 4.2), yMat);
      dashW.rotation.x = -Math.PI / 2; dashW.position.set(-85, 0.08, z); scene.add(dashW);
    }

    // =========================================================================
    // ZONA 5 · PISTA COMPLETA DE TESTES AUTOMÓVEL (VIRAGEM, ALTOS & BAIXOS,
    //          COSTELA DE VACA, RAMPAS DE SALTO E SKIDPAD!)
    // =========================================================================
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xff5a1f, roughness: 0.45 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const curbRedMat = new THREE.MeshStandardMaterial({ color: 0xd92638, roughness: 0.65 });
    const curbWhtMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
    const rampTrimMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.80, metalness: 0.15 });
    const chevYellowMat = new THREE.MeshBasicMaterial({ color: 0xf2b705 });

    const placeCone = (cx, cz, scale = 1.0) => {
      const cg = new THREE.Group();
      const gy = getSandboxGroundY(cx, cz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.54 * scale, 0.05, 0.54 * scale), coneMat);
      base.position.y = 0.025; cg.add(base);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26 * scale, 0.72 * scale, 10), coneMat);
      cone.position.y = 0.38 * scale; cg.add(cone);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * scale, 0.18 * scale, 0.14 * scale, 10), stripeMat);
      band.position.y = 0.46 * scale; cg.add(band);
      cg.position.set(cx, gy, cz);
      scene.add(cg);
      if (sbPropsFX) {
        sbPropsFX.registerKnockable(cg, {
          kind: "cone",
          radius: 0.32 * scale,
          height: 0.74 * scale,
          mass: 0.30 * scale,
          restOffsetY: 0.24 * scale
        });
      }
      return cg;
    };

    const ironBollardMat = new THREE.MeshStandardMaterial({ color: 0x1d2129, roughness: 0.42, metalness: 0.78 });
    const brassTopMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.85 });
    const placeBollard = (bx, bz) => {
      const bg = new THREE.Group();
      const gy = getSandboxGroundY(bx, bz);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.84, 8), ironBollardMat);
      shaft.position.y = 0.42; bg.add(shaft);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), brassTopMat);
      cap.position.y = 0.86; bg.add(cap);
      bg.position.set(bx, gy, bz);
      scene.add(bg);
      if (sbPropsFX) {
        sbPropsFX.registerKnockable(bg, {
          kind: "bollard",
          radius: 0.22,
          height: 0.90,
          mass: 1.35,
          restOffsetY: 0.12,
          sparkOnHit: true
        });
      }
      return bg;
    };

    const trackPoleMat = new THREE.MeshStandardMaterial({ color: 0x262b34, roughness: 0.44, metalness: 0.74 });
    const trackBulbMat = new THREE.MeshBasicMaterial({ color: 0xffd584 });
    const placeDestructibleLamp = (lx, lz, armDirX = 0) => {
      if (!sbPropsFX) return;
      sbPropsFX.createModularLampPost({
        x: lx, z: lz,
        y: getSandboxGroundY(lx, lz),
        height: 6.2,
        armDirX,
        poleMat: trackPoleMat,
        bulbMat: trackBulbMat,
        castShadow: true,
        attachGlare: false
      });
    };

    const placeCurbStrip = (x0, z0, count, stepX, stepZ, w, d) => {
      for (let i = 0; i < count; i++) {
        const cx = x0 + i * stepX;
        const cz = z0 + i * stepZ;
        const gy = getSandboxGroundY(cx, cz);
        const cm = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), i % 2 === 0 ? curbRedMat : curbWhtMat);
        cm.position.set(cx, gy + 0.04, cz);
        scene.add(cm);
      }
    };

    // Helper para gerar malha 3D esculpida fiel ao milímetro a getSandboxGroundY(x, z)!
    const buildSculptedRoadStrip = (cx, cz, widthX, depthZ, segX, segZ, mat, highlightChevrons = false) => {
      const geo = new THREE.PlaneGeometry(widthX, depthZ, segX, segZ);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i);
        const wx = cx + lx;
        const wz = cz + lz;
        const h = getSandboxGroundY(wx, wz);
        pos.setY(i, h + 0.015);
        // Sombreado de altura subtil + faixas visuais nas cristas das lombas e rampas para leitura imediata!
        const lift = Math.max(0, h - 0.045);
        let r = 0.72, g = 0.75, b = 0.80;
        if (highlightChevrons && lift > 0.18) {
          const band = (Math.floor((wx + wz) * 0.75) & 1) === 0;
          if (lift > 1.35) {
            r = band ? 0.98 : 0.30; g = band ? 0.74 : 0.32; b = band ? 0.14 : 0.38;
          } else if (lift > 0.45) {
            r = band ? 0.90 : 0.62; g = band ? 0.78 : 0.66; b = band ? 0.45 : 0.72;
          } else {
            r = band ? 0.95 : 0.55; g = band ? 0.80 : 0.58; b = band ? 0.25 : 0.64;
          }
        }
        colors[i * 3] = r; colors[i * 3 + 1] = g; colors[i * 3 + 2] = b;
      }
      geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const sMat = mat.clone();
      sMat.vertexColors = true;
      const mesh = new THREE.Mesh(geo, sMat);
      mesh.position.set(cx, 0, cz);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);
    };

    // 5.1 Pórtico de Partida da Zona 5 (Reta Norte, x = -62, z = -57, virado para Este +X)
    buildZoneArch(-62, -57, Math.PI / 2, "ZONA 5 · PISTA DE TESTES AUTOMÓVEL", "Slalom · Altos & Baixos · Costela de Vaca · Rampas · Viragem", "#ff5a1f");

    // 5.2 RETA NORTE (x = -46..+50, z = -57): SLALOM DE VIRAGEM RÁPIDA + CORRETORES VERMELHO/BRANCO
    for (let i = 0; i < 9; i++) {
      const sx = -46 + i * 12;
      const sz = i % 2 === 0 ? -53.8 : -60.2;
      placeCone(sx, sz, 1.05);
      placeCone(sx, sz + (i % 2 === 0 ? -1.4 : 1.4), 0.85);
      placeCurbStrip(sx - 1.6, i % 2 === 0 ? -50.6 : -63.4, 3, 1.6, 0, 1.5, 0.75);
    }
    placePlaque(-48, -64.2, 0, "1. SLALOM DE VIRAGEM", "Cones derrubáveis + postes destrutíveis por partes!", "#ff5a1f", 2.35);
    exhibits.push({ x: -58, z: -57, tag: "ZONA 5 · PISTA DE TESTES", name: "Partida · Slalom & Objetos Destrutíveis", meta: "Entra num carro [F]: derruba cones/pilaretes e testa a destruição progressiva dos postes!" });

    // Postes de iluminação destrutíveis por partes + pilaretes de ferro nas bermas da Pista Automóvel!
    [-34, -10, 14, 38, 62].forEach(lx => placeDestructibleLamp(lx, -50.2, 0));
    [-22, 2, 26, 50].forEach(lx => placeDestructibleLamp(lx, -63.6, 0));
    [-38, -28, -18, 22, 32].forEach(bx => placeBollard(bx, -51.4));
    [77.8, 92.2].forEach(lx => {
      [-28, 8, 44].forEach(lz => placeDestructibleLamp(lx, lz, lx < 85 ? 1 : -1));
    });
    [-77.8, -92.2].forEach(lx => {
      [56, 20, -24].forEach(lz => placeDestructibleLamp(lx, lz, lx > -85 ? -1 : 1));
    });

    // Corretores nas 4 curvas largas do circuito
    placeCurbStrip(78, -63.4, 7, 1.8, 0, 1.7, 0.8);
    placeCurbStrip(78, 97.4,  7, 1.8, 0, 1.7, 0.8);
    placeCurbStrip(-90, 97.4, 7, 1.8, 0, 1.7, 0.8);
    placeCurbStrip(-90, -63.4,7, 1.8, 0, 1.7, 0.8);

    // 5.3 RETA ESTE (x = +85, z = -44..+74): ALTOS E BAIXOS — LOMBAS EM SÉRIE + MONTANHA-RUSSA DE SUSPENSÃO!
    buildSculptedRoadStrip(85, 15, 13.6, 120, 14, 170, asphaltSide, true);
    placePlaque(76.2, -36, Math.PI / 2, "2A. LOMBAS DE SUSPENSÃO", "6 lombas sequenciais · observa as 4 rodas!", "#f2b705", 2.35);
    placePlaque(76.2, 10,  Math.PI / 2, "2B. ALTOS & BAIXOS", "3 grandes colinas de 1.55m · acelera para saltar!", "#ff5a1f", 2.45);
    exhibits.push({ x: 85, z: 16, tag: "ZONA 5 · SUSPENSÃO", name: "Altos & Baixos · Montanha-Russa", meta: "6 lombas rápidas + 3 grandes ondulações de 1.55m para testar curso de suspensão e saltos." });

    // 5.4 RETA SUL (z = +91, x = +66..-64): COSTELA DE VACA (ESQ/DIR) + RAMPA MESA + SALTO LIVRE!
    buildSculptedRoadStrip(1, 91, 136, 13.6, 180, 16, asphaltMat, true);
    // Pilares de apoio sólidos sob a mesa elevada (x = -12..0, altura 2.1m) para aspeto de pista real!
    addBox(12.2, 2.05, 11.4, rampTrimMat, -6, 1.02, 91, false, false);
    addBox(6.0, 1.55, 11.4, rampTrimMat, -50, 0.78, 91, false, false);
    placePlaque(46, 82.8, Math.PI, "3A. COSTELA DE VACA", "Lombas alternadas Esq/Dir · articulação independente!", "#2ed573", 2.45);
    placePlaque(4,  82.8, Math.PI, "3B. RAMPA MESA (2.1m)", "Sobe devagar ou acelera a fundo para voar!", "#f2b705", 2.45);
    placePlaque(-46,82.8, Math.PI, "3C. SALTO LIVRE (1.75m)", "Lançamento e aterragem com compressão de molas!", "#ff5a1f", 2.45);
    exhibits.push({ x: -6, z: 91, tag: "ZONA 5 · RAMPAS & SALTOS", name: "Rampa Mesa + Costela de Vaca", meta: "Lombas alternadas esquerda/direita + rampa mesa de 2.1m + rampa de salto de 1.75m." });

    // 5.5 RETA OESTE (x = -85, z = +70..-36): CHICANE EM «S» + CÍRCULO DE VIRAGEM / SKIDPAD!
    // Chicane em S com 6 portões de cones + corretores
    [
      { z: 62, xOff: -3.2 },
      { z: 50, xOff:  3.2 },
      { z: 38, xOff: -3.2 },
      { z: 26, xOff:  3.2 },
      { z: 14, xOff: -2.8 }
    ].forEach((ch, idx) => {
      placeCone(-85 + ch.xOff, ch.z, 1.05);
      placeCurbStrip(-85 + (ch.xOff > 0 ? 6.1 : -6.1), ch.z - 1.6, 3, 0, 1.6, 0.75, 1.5);
    });
    // Anéis concêntricos de teste de viragem e travão de mão (z = -16, x = -85)
    [4.4, 6.2].forEach((rad, idx) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(rad - 0.14, rad + 0.14, 40),
        idx === 0 ? chevYellowMat : stripeMat
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(-85, 0.085, -16);
      scene.add(ring);
    });
    placeCone(-85, -16, 1.25);
    placePlaque(-76.2, 42, -Math.PI / 2, "4A. CHICANE EM «S»", "Mudanças rápidas de direção com aderência total", "#38bdf8", 2.35);
    placePlaque(-76.2, -16,-Math.PI / 2, "4B. CÍRCULO DE VIRAGEM", "Curvas apertadas + teste de Travão de Mão [Espaço]", "#f2b705", 2.45);
    exhibits.push({ x: -85, z: -16, tag: "ZONA 5 · VIRAGEM & DRIFT", name: "Chicane em «S» & Círculo de Viragem", meta: "Testa curvas apertadas sem derrapar ou segura [Espaço] para fazer piões!" });

    // Muretes de limite exteriores (evita sair do mapa + testam anti-clipping da câmara!)
    const railMat = new THREE.MeshStandardMaterial({ color: 0x303642, roughness: 0.7, metalness: 0.35 });
    addBox(196, 1.1, 0.6, railMat, 0, 0.55, -66, true, true);
    addBox(196, 1.1, 0.6, railMat, 0, 0.55, 100, true, true);
    addBox(0.6, 1.1, 166, railMat, -94, 0.55, 17, true, true);
    addBox(0.6, 1.1, 166, railMat, 94, 0.55, 17, true, true);

    // 4 Pórticos elevados das zonas principais
    buildZoneArch(0,   -7.5, 0,            "ZONA 1 · CARROS & VARIANTES", "20 Carros Conduzíveis · Drift, Skidmarks & Dano Progressivo [F]", "#f2b705");
    buildZoneArch(11.5, 19,  -Math.PI / 2, "ZONA 2 · PERSONAGENS & VARIANTES", "48 Modelos Intercalados (H · M) · Tecla [E] para Usar", "#ec4899");
    buildZoneArch(-11.5,19,  Math.PI / 2,  "ZONA 3 · OBJETOS, MOBÍLIA & PROPS", "29 Peças do 1.º Direito, Rua, Bares, Elecuente & Garagem", "#2ed573");
    buildZoneArch(0,   55.5, Math.PI,      "ZONA 4 · FACHADAS & MATERIAIS PBR", "26 Texturas Reais de Lisboa & CC0 · Tecla [L] Dia/Noite", "#38bdf8");

    // 4 Luzes de apoio para o modo Noite Lisboa
    [
      { x: 0,   z: -24, col: 0xffb35c },
      { x: 38,  z: 28,  col: 0xf9a8d4 },
      { x: -38, z: 32,  col: 0xffe0a8 },
      { x: 0,   z: 68,  col: 0x9bd4ff }
    ].forEach(lp => {
      const pl = new THREE.PointLight(lp.col, 0.0, 75, 1.4);
      pl.position.set(lp.x, 12, lp.z);
      scene.add(pl);
      zoneLights.push(pl);
    });

    // =========================================================================
    // ZONA 6 · SUPER-OVAL DE ALTA VELOCIDADE (CURVAS INCLINADAS · 740m / VOLTA!)
    //   2 retas longas de 156m + 2 grandes curvas semicirculares inclinadas (até
    //   4.8m de elevação no muro exterior), muro de proteção contínuo 360°,
    //   relvado central, via das boxes com cones derrubáveis, bancada e pórtico!
    // =========================================================================
    buildBankedSpeedwayOval(asphaltMat, placeCone, placeDestructibleLamp);
  }

  function buildBankedSpeedwayOval(asphaltMat, placeCone, placeDestructibleLamp) {
    const { cx, cz, halfS, rad, halfW } = OVAL;
    const N_RING = 160;
    const N_RAD = 10;
    const L_S = halfS * 2;
    const L_C = Math.PI * rad;
    const PERIM = 2 * L_S + 2 * L_C;

    // Amostragem paramétrica contínua ao longo de todo o anel (sentido horário em topo -> West -Z -> North -> East +Z -> South!)
    const sampleSpine = (sDist) => {
      const s = ((sDist % PERIM) + PERIM) % PERIM;
      if (s < L_S) {
        // Reta Oeste (Meta / Partida): z vai de cz+halfS até cz-halfS, normal exterior = (-1, 0)
        return { sx: cx, sz: cz + halfS - s, nx: -1, nz: 0, isWest: true };
      } else if (s < L_S + L_C) {
        // Curva Norte (semicírculo centrado em (cx, cz - halfS), ângulo PI -> 0)
        const ang = Math.PI - ((s - L_S) / L_C) * Math.PI;
        return { sx: cx, sz: cz - halfS, nx: Math.cos(ang), nz: -Math.sin(ang), isWest: false };
      } else if (s < 2 * L_S + L_C) {
        // Reta Este (Reta Oposta): z vai de cz-halfS até cz+halfS, normal exterior = (+1, 0)
        return { sx: cx, sz: cz - halfS + (s - L_S - L_C), nx: 1, nz: 0, isWest: false };
      } else {
        // Curva Sul (semicírculo centrado em (cx, cz + halfS), ângulo 0 -> PI)
        const ang = ((s - 2 * L_S - L_C) / L_C) * Math.PI;
        return { sx: cx, sz: cz + halfS, nx: Math.cos(ang), nz: Math.sin(ang), isWest: false };
      }
    };

    // 1. Relvado central do estádio (cota y = 0.015, sempre abaixo da pista 0.045 -> ZERO z-fighting!)
    const turfMat = new THREE.MeshStandardMaterial({ color: 0x2e5a32, roughness: 0.94 });
    const turfShape = new THREE.Shape();
    const innerR = rad - halfW + 0.6;
    turfShape.absarc(0, halfS, innerR, 0, Math.PI, false);
    turfShape.absarc(0, -halfS, innerR, Math.PI, Math.PI * 2, false);
    const turfGeo = new THREE.ShapeGeometry(turfShape, 48);
    turfGeo.rotateX(Math.PI / 2);
    const turfMesh = new THREE.Mesh(turfGeo, turfMat);
    turfMesh.position.set(cx, 0.015, cz);
    turfMesh.receiveShadow = true;
    scene.add(turfMesh);

    // 2. Superfície 3D esculpida do Super-Oval (fiel ao milímetro a getSandboxGroundY!)
    const vCols = N_RAD + 1;
    const vCount = (N_RING + 1) * vCols;
    const positions = new Float32Array(vCount * 3);
    const uvs = new Float32Array(vCount * 2);
    const colors = new Float32Array(vCount * 3);
    const indices = [];

    for (let i = 0; i <= N_RING; i++) {
      const sp = sampleSpine((i / N_RING) * PERIM);
      for (let j = 0; j <= N_RAD; j++) {
        const u = j / N_RAD; // 0 = linha amarela interior, 1 = muro exterior
        const dr = -halfW + u * (halfW * 2);
        const rHere = rad + dr;
        const wx = sp.sx + sp.nx * rHere;
        const wz = sp.sz + sp.nz * rHere;
        const wy = getSandboxGroundY(wx, wz) + 0.008;

        const idx = i * vCols + j;
        positions[idx * 3]     = wx;
        positions[idx * 3 + 1] = wy;
        positions[idx * 3 + 2] = wz;
        uvs[idx * 2]     = u * 3.0;
        uvs[idx * 2 + 1] = (i / N_RING) * 46.0;

        // Pintura da pista por cor de vértice (ZERO sobreposição / zero z-fighting!)
        let cr = 0.56, cg = 0.59, cb = 0.64;
        // Faixa central de borracha mais escura na trajetória ideal de velocidade
        if (u >= 0.25 && u <= 0.75) { cr = 0.44; cg = 0.47; cb = 0.52; }
        // Linha amarela dupla interior (apron)
        if (j === 0) { cr = 0.96; cg = 0.74; cb = 0.08; }
        // Linha branca exterior junto ao muro
        else if (j === N_RAD) { cr = 0.94; cg = 0.96; cb = 0.98; }
        // Tracejado branco de divisão de faixas (centro)
        else if (j === Math.floor(N_RAD / 2) && (i % 4 < 2)) { cr = 0.88; cg = 0.90; cb = 0.94; }

        // Linha de Meta / Partida em xadrez preto & branco na reta Oeste (z ~ 17)
        if (sp.isWest && Math.abs(wz - cz) < 2.6) {
          const chk = ((i + j) & 1) === 0;
          cr = chk ? 0.96 : 0.08;
          cg = chk ? 0.96 : 0.09;
          cb = chk ? 0.96 : 0.11;
        }
        colors[idx * 3] = cr; colors[idx * 3 + 1] = cg; colors[idx * 3 + 2] = cb;
      }
    }

    for (let i = 0; i < N_RING; i++) {
      for (let j = 0; j < N_RAD; j++) {
        const a = i * vCols + j;
        const b = (i + 1) * vCols + j;
        const c = i * vCols + (j + 1);
        const d = (i + 1) * vCols + (j + 1);
        indices.push(a, b, c, b, d, c);
      }
    }

    const ovalGeo = new THREE.BufferGeometry();
    ovalGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    ovalGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    ovalGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    ovalGeo.setIndex(indices);
    ovalGeo.computeVertexNormals();

    const ovalMat = asphaltMat.clone();
    ovalMat.vertexColors = true;
    const ovalMesh = new THREE.Mesh(ovalGeo, ovalMat);
    ovalMesh.receiveShadow = true;
    scene.add(ovalMesh);

    // 3. Muro de retenção exterior contínuo 360° (com base sólida até ao chão y=0 + faixa vermelha/branca!)
    const wPos = [];
    const wCol = [];
    const wIdx = [];
    const wallR = rad + halfW + 0.12;
    const wallOuterR = wallR + 0.95;

    for (let i = 0; i <= N_RING; i++) {
      const sp = sampleSpine((i / N_RING) * PERIM);
      const ix = sp.sx + sp.nx * wallR;
      const iz = sp.sz + sp.nz * wallR;
      const ox = sp.sx + sp.nx * wallOuterR;
      const oz = sp.sz + sp.nz * wallOuterR;
      const trackTopY = getSandboxGroundY(ix, iz);
      const wallTopY = trackTopY + 1.55;
      const isBand = (i % 6 < 3);

      // 4 vértices por anel: 0=base interna (y=0), 1=topo interno, 2=topo externo, 3=base externa (y=0)
      wPos.push(
        ix, 0, iz,
        ix, wallTopY, iz,
        ox, wallTopY, oz,
        ox, 0, oz
      );
      const topR = isBand ? 0.90 : 0.92;
      const topG = isBand ? 0.18 : 0.94;
      const topB = isBand ? 0.22 : 0.96;
      wCol.push(
        0.58, 0.60, 0.64,
        topR, topG, topB,
        topR * 0.9, topG * 0.9, topB * 0.9,
        0.46, 0.48, 0.52
      );
    }
    for (let i = 0; i < N_RING; i++) {
      const r0 = i * 4;
      const r1 = (i + 1) * 4;
      // Face interior (virada para os carros)
      wIdx.push(r0 + 0, r1 + 0, r0 + 1, r1 + 0, r1 + 1, r0 + 1);
      // Topo do muro
      wIdx.push(r0 + 1, r1 + 1, r0 + 2, r1 + 1, r1 + 2, r0 + 2);
      // Face exterior (apoio estrutural até ao chão sob as curvas inclinadas!)
      wIdx.push(r0 + 2, r1 + 2, r0 + 3, r1 + 2, r1 + 3, r0 + 3);
    }
    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute("position", new THREE.Float32BufferAttribute(wPos, 3));
    wallGeo.setAttribute("color", new THREE.Float32BufferAttribute(wCol, 3));
    wallGeo.setIndex(wIdx);
    wallGeo.computeVertexNormals();
    const wallMesh = new THREE.Mesh(
      wallGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.12, side: THREE.DoubleSide })
    );
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    scene.add(wallMesh);

    // 4. Pórtico de Meta / Partida sobre a reta Oeste (x = 192, z = 17, largura 26m!)
    const gantry = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x1a1e28, metalness: 0.76, roughness: 0.34 });
    const accMat = new THREE.MeshBasicMaterial({ color: 0xf2b705 });
    [-13.4, 13.4].forEach(px => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 7.6, 0.65), metal);
      col.position.set(px, 3.8, 0);
      gantry.add(col);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.16, 7.2, 0.72), accMat);
      st.position.set(px, 3.8, 0);
      gantry.add(st);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(27.6, 0.55, 0.65), metal);
    beam.position.set(0, 7.4, 0);
    gantry.add(beam);
    const signMat = new THREE.MeshBasicMaterial({
      map: createLabelTexture("ZONA 6 · OVAL DE VELOCIDADE", "740m · Curvas Inclinadas · Acelera em 5.ª a Fundo!", "#f2b705", 1024, 180),
      side: THREE.DoubleSide
    });
    const signF = new THREE.Mesh(new THREE.PlaneGeometry(18.0, 2.6), signMat);
    signF.position.set(0, 6.2, 0.36);
    gantry.add(signF);
    const signB = signF.clone();
    signB.position.z = -0.36;
    signB.rotation.y = Math.PI;
    gantry.add(signB);
    gantry.position.set(cx - rad, 0, cz);
    scene.add(gantry);

    // 5. Via das Boxes interior + cones derrubáveis + postes de iluminação destrutíveis + bancada do estádio!
    const pitMat = new THREE.MeshStandardMaterial({ color: 0x4b515d, roughness: 0.84 });
    const pitApron = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 92), pitMat);
    pitApron.rotation.x = -Math.PI / 2;
    pitApron.position.set(cx - rad + halfW + 5.6, 0.032, cz);
    pitApron.receiveShadow = true;
    scene.add(pitApron);

    for (let pz = cz - 40; pz <= cz + 40; pz += 10) {
      placeCone(cx - rad + halfW + 1.4, pz, 1.0);
    }
    [cz - 44, cz - 14, cz + 14, cz + 44].forEach(lz => {
      placeDestructibleLamp(cx - rad + halfW + 9.2, lz, -1);
      placeDestructibleLamp(cx + rad - halfW - 4.5, lz, 1);
    });

    // Bancada Principal exterior ao lado da Reta da Meta (x = 165, z = 17)
    const standMat = new THREE.MeshStandardMaterial({ color: 0x262c38, roughness: 0.78, metalness: 0.2 });
    const seatRowMat = new THREE.MeshStandardMaterial({ color: 0xd92638, roughness: 0.65 });
    for (let tier = 0; tier < 6; tier++) {
      const stepX = cx - rad - halfW - 5.5 - tier * 1.45;
      const stepY = 0.7 + tier * 0.85;
      const rowMesh = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.65, 84), tier % 2 === 0 ? standMat : seatRowMat);
      rowMesh.position.set(stepX, stepY, cz);
      scene.add(rowMesh);
    }
    const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.35, 86), standMat);
    roofMesh.position.set(cx - rad - halfW - 9.0, 8.2, cz);
    roofMesh.rotation.z = -0.14;
    scene.add(roofMesh);

    // 4 Torres de holofotes do Estádio Oval
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, metalness: 0.65, roughness: 0.4 });
    const floodBulb = new THREE.MeshBasicMaterial({ color: 0xfff4d4 });
    [
      [cx - 32, cz - 62], [cx + 32, cz - 62],
      [cx - 32, cz + 62], [cx + 32, cz + 62]
    ].forEach(([tx, tz]) => {
      const tMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 22, 8), towerMat);
      tMesh.position.set(tx, 11, tz);
      scene.add(tMesh);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.4, 0.6), floodBulb);
      bank.position.set(tx, 21.8, tz);
      bank.lookAt(cx, 6, tz < cz ? cz - 95 : cz + 95);
      scene.add(bank);
    });

    exhibits.push({
      x: cx - rad, z: cz + 14,
      tag: "ZONA 6 · OVAL DE ALTA VELOCIDADE",
      name: "Super-Oval · Curvas Inclinadas (740m)",
      meta: "Entra num carro [F] (ou pressiona [6] já dentro de qualquer carro!) para testar velocidade máxima nas curvas inclinadas!"
    });
  }

  // ---------- ZONA 3: TODOS OS 29 OBJETOS, MOBÍLIA, LUZES & MARCADORES ----------
  function buildAllObjectsZone() {
    const woodReal = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 2, 2, { color: 0x7a5436, roughness: 0.56 });
    const darkTrim = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 1, 1, { color: 0x3b2416, roughness: 0.52 });
    const parquet = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 3, 3, { color: 0x9b7048, roughness: 0.48 });
    const greenFabric = makePBR(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 3, 2, { color: 0x2d6644, roughness: 0.88 });
    const sheetMat = makePBR(PBR_BASE + "Fabric023_Color.jpg", PBR_BASE + "Fabric023_Normal.jpg", 2, 2, { color: 0xc4bdb2, roughness: 0.9 });
    const glassDoorMat = new THREE.MeshStandardMaterial({ map: createLisbonGlassDoorTexture(), roughness: 0.42 });
    const azulejo = makePBR(TEX_BASE + "azulejo_blue.png", TEX_BASE + "azulejo_blue_normal.png", 3, 2, { roughness: 0.38 });
    const marbleStone = makePBR(PBR_BASE + "Marble001_Color.jpg", PBR_BASE + "Marble001_Normal.jpg", 2, 3, { color: 0xe6e0d4, roughness: 0.5 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.22 });
    const pianoBlack = new THREE.MeshStandardMaterial({ color: 0x101116, roughness: 0.18, metalness: 0.42 });

    const registerObj = (x, z, title, sub, meta) => {
      placePlaque(x, z - 2.6, Math.PI, title, sub, "#2ed573", 2.15);
      exhibits.push({ x, z, tag: "ZONA 3 · OBJETO / MOBÍLIA", name: title, meta: `${sub} — ${meta}` });
    };

    // --- ROW 3A (z = 14): Sala & Piano do 1.º Direito ---
    const rA = 14;
    // 1. Piano Vertical Preto + 3 Cadeiras Verde-Menta + Velas + Candeeiro
    {
      const x = -16, z = rA;
      const g = new THREE.Group();
      const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.34, 1.58), pianoBlack); pBody.position.set(0, 0.67, 0); g.add(pBody);
      const pKeys = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 1.36), new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.25 })); pKeys.position.set(-0.36, 0.76, 0); g.add(pKeys);
      for (let k = -0.58; k <= 0.58; k += 0.12) {
        const bk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.04), pianoBlack); bk.position.set(-0.32, 0.82, k); g.add(bk);
      }
      [-0.1, 0.1].forEach(pz => {
        const pedM = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.05), brassMat); pedM.position.set(-0.35, 0.08, pz); g.add(pedM);
      });
      const candleMat = new THREE.MeshStandardMaterial({ color: 0xfff8e8, emissive: 0xffc970, emissiveIntensity: 0.9 });
      [-0.95, 0.95].forEach(cz => {
        const h = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.06, 8), brassMat); h.position.set(0.16, 1.52, cz); g.add(h);
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.24, 8), candleMat); c.position.set(0.16, 1.66, cz); g.add(c);
      });
      const pLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0xb8bdc6, metalness: 0.85, roughness: 0.22, emissive: 0xffdfa8, emissiveIntensity: 0.6 }));
      pLamp.position.set(-0.08, 2.1, 0); g.add(pLamp);
      const mintWood = new THREE.MeshStandardMaterial({ color: 0x7cb89a, roughness: 0.58 });
      [[-1.08, 0], [-1.08, -0.8], [-1.08, 0.8]].forEach(([cx, cz]) => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.44), mintWood); seat.position.set(cx, 0.46, cz); g.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.44), mintWood); back.position.set(cx - 0.19, 0.72, cz); g.add(back);
        [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 6), mintWood); leg.position.set(cx + lx, 0.23, cz + lz); g.add(leg);
        });
      });
      g.rotation.y = Math.PI / 2;
      g.position.set(x, 0.02, z);
      scene.add(g);
      addCollider(x - 1.2, x + 1.2, z - 1.0, z + 1.0, 0, 2.2);
      registerObj(x, z, "Piano Vertical + 3 Cadeiras", "1.º Direito · Sala [Tecla E toca nota]", "Piano preto brilhante, pedais latão, castiçais com velas, candeeiro metálico e 3 cadeiras verde-menta.");
    }

    // 2. Sofá Verde-Floresta
    {
      const x = -23, z = rA;
      const g = new THREE.Group();
      const sBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.38, 0.88), woodReal); sBase.position.set(0, 0.19, 0); g.add(sBase);
      [-0.68, 0, 0.68].forEach(ax => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.18, 0.72), greenFabric); seat.position.set(ax, 0.45, 0.05); g.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.52, 0.2), greenFabric); back.position.set(ax, 0.76, -0.28); back.rotation.x = -0.14; g.add(back);
      });
      [-1.08, 1.08].forEach(ax => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.88), woodReal); arm.position.set(ax, 0.46, 0); g.add(arm);
      });
      g.rotation.y = Math.PI;
      g.position.set(x, 0.02, z);
      scene.add(g);
      addCollider(x - 1.2, x + 1.2, z - 0.6, z + 0.6, 0, 1.2);
      registerObj(x, z, "Sofá Verde-Floresta", "1.º Direito · Wood026 + Fabric023", "Estrutura em madeira real e 6 almofadas revestidas a tecido PBR verde-floresta.");
    }

    // 3. Mesa de Centro de Vidro
    {
      const x = -30, z = rA;
      const g = new THREE.Group();
      [[-0.56, -0.3], [0.56, -0.3], [-0.56, 0.3], [0.56, 0.3]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.42, 8), darkTrim); leg.position.set(lx, 0.21, lz); g.add(leg);
      });
      const tf = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.74), darkTrim); tf.position.y = 0.42; g.add(tf);
      const tg = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.03, 0.62), new THREE.MeshStandardMaterial({ color: 0xaad8ec, transparent: true, opacity: 0.48, roughness: 0.08, metalness: 0.2 }));
      tg.position.y = 0.455; g.add(tg);
      g.position.set(x, 0.02, z);
      scene.add(g);
      addCollider(x - 0.7, x + 0.7, z - 0.45, z + 0.45, 0, 0.6);
      registerObj(x, z, "Mesa de Centro Vidro", "1.º Direito · Madeira + Vidro", "4 pés torneados, moldura em madeira escura e tampo de vidro translúcido.");
    }

    // 4. Tapete Persa Procedural
    {
      const x = -37, z = rA;
      const rugMat = new THREE.MeshStandardMaterial({
        map: createPersianRugTexture(),
        normalMap: loadImgTex(PBR_BASE + "Fabric032_Normal.jpg", 3, 4, false),
        roughness: 0.94
      });
      addBox(3.4, 0.04, 4.2, rugMat, x, 0.04, z, false, false);
      registerObj(x, z, "Tapete Persa Clássico", "1.º Direito · Bordô/Ouro + Fabric032", "Padrão persa bordô, medalhão ouro/azul-noite e normal map de tecido entrançado.");
    }

    // 5. Louceiro Clássico Escuro
    {
      const x = -44, z = rA;
      addBox(1.9, 2.25, 0.58, darkTrim, x, 1.14, z, true, true);
      addBox(1.55, 1.0, 0.06, new THREE.MeshStandardMaterial({ color: 0x6f8d9c, transparent: true, opacity: 0.4, roughness: 0.1 }), x, 1.62, z - 0.31, false, false);
      registerObj(x, z, "Louceiro Clássico", "1.º Direito · Madeira Escura + Vidro", "Armário alto de sala lisboeta com cristaleira translúcida.");
    }

    // 6. Candeeiro de Pé Carmim + Lustre Cristal Vintage
    {
      const x = -51, z = rA;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.16, 1.68, 10), darkTrim); pole.position.set(x - 0.7, 0.86, z); scene.add(pole);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 0.4, 14), new THREE.MeshStandardMaterial({ color: 0x991820, emissive: 0xd9382e, emissiveIntensity: 0.85 }));
      shade.position.set(x - 0.7, 1.74, z); scene.add(shade);
      // Suporte + Lustre de Cristal
      addBox(0.1, 2.9, 0.1, darkTrim, x + 0.9, 1.45, z, false, false);
      addBox(0.9, 0.1, 0.1, darkTrim, x + 0.5, 2.85, z, false, false);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffc66e, emissiveIntensity: 0.9, roughness: 0.18 }));
      crystal.position.set(x + 0.4, 2.45, z); scene.add(crystal);
      registerObj(x, z, "Candeeiro Carmim & Lustre", "1.º Direito · Sala & Corredor", "Abajur carmim da sala junto ao lustre de cristal octaedral vintage do corredor.");
    }

    // 7. Ventoinha de Teto Dourada (em rotação!)
    {
      const x = -58, z = rA;
      addBox(0.12, 3.0, 0.12, darkTrim, x, 1.5, z + 0.9, false, false);
      addBox(0.12, 0.12, 1.0, darkTrim, x, 2.95, z + 0.45, false, false);
      ceilingFanBlades = new THREE.Group();
      ceilingFanBlades.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 12), brassMat));
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 0.18), darkTrim);
        blade.rotation.y = (i * Math.PI) / 2;
        blade.position.set(Math.cos((i * Math.PI) / 2) * 0.55, 0, Math.sin((i * Math.PI) / 2) * 0.55);
        ceilingFanBlades.add(blade);
      }
      ceilingFanBlades.position.set(x, 2.75, z);
      scene.add(ceilingFanBlades);
      registerObj(x, z, "Ventoinha de Teto Cozinha", "1.º Direito · Latão + 4 Pás Animadas", "Ventoinha giratória montada na cozinha do apartamento.");
    }

    // --- ROW 3B (z = 27): Cozinha, WC, Quartos, Portas, Elevador, Escada, Janela ---
    const rB = 27;
    // 8. Armários Cozinha + Granito Preto
    {
      const x = -16, z = rB;
      addBox(3.4, 0.9, 0.78, darkTrim, x, 0.47, z, true, true);
      addBox(3.48, 0.08, 0.84, new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.2, metalness: 0.25 }), x, 0.96, z, false, false);
      registerObj(x, z, "Bancada Cozinha Granito", "1.º Direito · Wood026 + Granito", "Armários de madeira escura e tampo de granito preto polido.");
    }
    // 9. Banheira WC + Azulejo Azul
    {
      const x = -23, z = rB;
      addBox(2.6, 0.08, 1.8, azulejo, x, 0.05, z, false, false);
      addBox(1.8, 0.55, 0.85, new THREE.MeshStandardMaterial({ color: 0xeef2f5, roughness: 0.2 }), x, 0.34, z, true, true);
      registerObj(x, z, "Banheira & Azulejo Azul", "1.º Direito · Casa de Banho", "Banheira cerâmica sobre mosaico de azulejo azul tradicional de Lisboa.");
    }
    // 10. Cama Quarto T7
    {
      const x = -30, z = rB;
      addBox(2.0, 0.5, 1.25, darkTrim, x, 0.27, z, true, true);
      addBox(1.9, 0.18, 1.15, sheetMat, x, 0.58, z, false, false);
      registerObj(x, z, "Cama Quarto T7", "1.º Direito · 7 Quartos", "Estrutura em madeira escura e lençol em tecido PBR Fabric023.");
    }
    // 11. Porta Lisboeta Branca c/ 10 Vidros Martelados
    {
      const x = -37, z = rB;
      addBox(1.1, 2.35, 0.08, glassDoorMat, x, 1.2, z, true, true);
      addBox(1.35, 0.14, 0.22, darkTrim, x, 2.42, z, false, false);
      registerObj(x, z, "Porta Lisboeta 10 Vidros", "1.º Direito · Baseada nas Fotos Reais", "Porta interior clássica branca com 10 quadrados de vidro martelado e puxador dourado.");
    }
    // 12. Cabine do Elevador Central
    {
      const x = -44, z = rB;
      const g = new THREE.Group();
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x261d17, metalness: 0.65, roughness: 0.38 });
      [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].forEach(([dx, dz]) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.8, 0.12), ironMat); col.position.set(dx, 1.4, dz); g.add(col);
      });
      const cf = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 2.1), parquet); cf.position.y = 0.07; g.add(cf);
      const cc = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 2.1), darkTrim); cc.position.y = 2.65; g.add(cc);
      const cb = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.55, 0.1), woodReal); cb.position.set(0, 1.35, 1.0); g.add(cb);
      const cl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.55, 2.1), woodReal); cl.position.set(-1.0, 1.35, 0); g.add(cl);
      const cr = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.55, 2.1), woodReal); cr.position.set(1.0, 1.35, 0); g.add(cr);
      g.position.set(x, 0.02, z);
      scene.add(g);
      addCollider(x - 1.15, x + 1.15, z - 1.15, z + 1.15, 0, 2.8);
      cameraWallMeshes.push(cb, cl, cr, cc);
      registerObj(x, z, "Cabine Elevador Central", "Prédio Pink Street · R/C ↔ 1.º Dir", "Cabine em madeira + gaiola de ferro posicionada no olho da escada em caracol.");
    }
    // 13. Troço de Escada em Caracol
    {
      const x = -51, z = rB;
      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        const ang = t * Math.PI * 1.15;
        const tread = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.62), woodReal);
        tread.position.set(x + Math.cos(ang) * 1.4, 0.15 + t * 2.1, z + Math.sin(ang) * 1.4);
        tread.rotation.y = -ang;
        scene.add(tread);
      }
      registerObj(x, z, "Escada em Caracol", "Prédio Pink Street · Degraus Madeira", "Troço helicoidal que envolve o elevador central do prédio.");
    }
    // 14. Janela Panorâmica da Sala
    {
      const x = -58, z = rB;
      addBox(3.4, 0.12, 0.16, darkTrim, x, 0.7, z, false, false);
      addBox(3.4, 0.12, 0.16, darkTrim, x, 2.5, z, false, false);
      addBox(0.12, 1.9, 0.16, darkTrim, x - 1.65, 1.6, z, false, false);
      addBox(0.12, 1.9, 0.16, darkTrim, x + 1.65, 1.6, z, false, false);
      addBox(0.08, 1.8, 0.16, darkTrim, x, 1.6, z, false, false);
      addBox(3.25, 1.75, 0.04, new THREE.MeshStandardMaterial({ color: 0x8bb9d9, transparent: true, opacity: 0.34, roughness: 0.1 }), x, 1.6, z, false, false);
      registerObj(x, z, "Janela Panorâmica Sala", "1.º Direito · Vista Av. República", "Caixilho de madeira escura com vidro azulado semi-transparente.");
    }

    // --- ROW 3C (z = 40): Rua, Bares, Discoteca & Iluminação ---
    const rC = 40;
    // 15. Candeeiro de Sódio Avenida + Feixe Volumétrico
    {
      const x = -15, z = rC;
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e222a, metalness: 0.72, roughness: 0.35 });
      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffc366 });
      const beamMat = new THREE.MeshBasicMaterial({ color: 0xffa445, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 6.2, 8), poleMat); pole.position.y = 3.1; g.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.1), poleMat); arm.position.set(0.75, 6.05, 0); g.add(arm);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), bulbMat); bulb.position.set(1.4, 5.92, 0); g.add(bulb);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.8, 5.8, 14, 1, true), beamMat); cone.position.set(1.4, 3.0, 0); g.add(cone);
      g.position.set(x, 0.02, z); scene.add(g);
      registerObj(x, z, "Candeeiro de Sódio", "Av. 24 de Julho · Feixe Volumétrico", "Poste metálico com lâmpada âmbar de sódio e cone de luz volumétrica.");
    }
    // 16. Holofote de Estúdio (Mini-Blender)
    {
      const x = -22, z = rC;
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 4.0, 8), new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.6 })); pole.position.y = 2.0; g.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.45), new THREE.MeshStandardMaterial({ color: 0x16181f, emissive: 0xffffff, emissiveIntensity: 0.6 })); head.position.y = 4.1; g.add(head);
      g.position.set(x, 0.02, z); scene.add(g);
      registerObj(x, z, "Holofote de Estúdio", "Mini-Blender · Spawn de Luz", "Holofote branco de alta potência criável via F10 / Assistente IA.");
    }
    // 17. Árvore da Avenida (Folhagem Real)
    {
      const x = -29, z = rC;
      const trunkMat = makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 1, 3, { color: 0x5c4635, roughness: 0.95 });
      const leafMat = new THREE.MeshStandardMaterial({ map: loadImgTex(PBR_BASE + "arbaro_tree_broad_leaved.png", 1, 1, true), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.85 });
      const tg = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 3.6, 8), trunkMat); tr.position.y = 1.8; tg.add(tr);
      for (let a = 0; a < 3; a++) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), leafMat); pl.position.y = 4.5; pl.rotation.y = (a * Math.PI) / 3; tg.add(pl);
      }
      tg.position.set(x, 0.02, z); scene.add(tg);
      addCollider(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 4);
      registerObj(x, z, "Árvore Real Avenida", "arbaro_tree_broad_leaved.png", "Árvore com textura fotográfica de folhagem e tronco PBR Wood026.");
    }
    // 18. Árvore Cónica (Variante Mini-Blender)
    {
      const x = -36, z = rC;
      const m = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.6, 10), new THREE.MeshStandardMaterial({ color: 0x2f6b3c, roughness: 0.78 }));
      m.position.set(x, 1.82, z); scene.add(m);
      registerObj(x, z, "Árvore Cónica (Variante)", "Mini-Blender · Spawn Rápido", "Variante estilizada criada pelo comando «arvore» do Mini-Blender.");
    }
    // 19. Mesa Esplanada Music Box
    {
      const x = -43, z = rC;
      const tMat = new THREE.MeshStandardMaterial({ color: 0x22252c, metalness: 0.65, roughness: 0.35 });
      const uMat = makePBR(PBR_BASE + "Fabric032_Color.jpg", PBR_BASE + "Fabric032_Normal.jpg", 2, 2, { color: 0x8f1d22 });
      const g = new THREE.Group();
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.06, 14), tMat); top.position.y = 0.78; g.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.78, 8), tMat); leg.position.y = 0.39; g.add(leg);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.45, 12), uMat); umb.position.y = 2.45; g.add(umb);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), tMat); pole.position.y = 1.2; g.add(pole);
      g.position.set(x, 0.02, z); scene.add(g);
      addCollider(x - 0.65, x + 0.65, z - 0.65, z + 0.65, 0, 2.5);
      registerObj(x, z, "Mesa Esplanada Music Box", "Bar Music Box · Chapéu Bordô", "Mesa metálica de esplanada com guarda-sol em tecido bordô Fabric032.");
    }
    // 20. Balcão Music Box
    {
      const x = -50, z = rC;
      addBox(3.6, 1.15, 1.0, makePBR(PBR_BASE + "Wood026_Color.jpg", PBR_BASE + "Wood026_Normal.jpg", 3, 1, { color: 0x4d2e1e }), x, 0.6, z, true, true);
      registerObj(x, z, "Balcão Bar Music Box", "Missão 1 · Interior Bar", "Balcão em madeira escura onde está o Gerente do Music Box.");
    }
    // 21. Banco de Calçada
    {
      const x = -57, z = rC;
      addBox(1.8, 0.55, 0.65, woodReal, x, 0.3, z, true, true);
      addBox(1.8, 0.45, 0.12, darkTrim, x, 0.72, z + 0.28, false, false);
      registerObj(x, z, "Banco de Calçada", "Mobiliário Urbano · Mini-Blender", "Banco ribeirinho do Cais do Sodré e Av. 24 de Julho.");
    }
    // 22. Palco + Mesa DJ Néon Rosa + Pista Xadrez (Elecuente)
    {
      const x = -64, z = rC;
      const tL = new THREE.MeshStandardMaterial({ color: 0x261f35, roughness: 0.35, metalness: 0.25 });
      const tD = new THREE.MeshStandardMaterial({ color: 0x0d0b14, roughness: 0.35, metalness: 0.25 });
      for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 2; iz++) {
        const tl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), (ix + iz) % 2 === 0 ? tL : tD);
        tl.rotation.x = -Math.PI / 2; tl.position.set(x - 0.7 + ix * 1.4, 0.04, z - 0.7 + iz * 1.4); scene.add(tl);
      }
      addBox(3.2, 0.5, 2.2, new THREE.MeshStandardMaterial({ color: 0x1a1626, roughness: 0.5 }), x, 0.26, z + 0.6, false, false);
      addBox(2.4, 1.0, 0.85, new THREE.MeshStandardMaterial({ color: 0x0d0e14, emissive: 0xec4899, emissiveIntensity: 0.75 }), x, 1.0, z + 0.5, true, true);
      registerObj(x, z, "Palco DJ + Pista Elecuente", "Missão 2 · Palco 5 Pistas", "Palco da Discoteca Elecuente, mesa DJ com brilho rosa e pavimento xadrez.");
    }

    // --- ROW 3D (z = 53): 5 Néons, Portão Garagem, Câmara Cinema, Monumento Duque Terceira, Passadeira, Marcadores ---
    const rD = 53;
    // 23. Todas as 5 Variantes de Néons dos Bares da Pink Street
    {
      const x = -16, z = rD;
      const neons = [
        { c: 0xff6b35, y: 0.6 }, // Music Box
        { c: 0xc850ff, y: 1.2 }, // Elecuente
        { c: 0xec4899, y: 1.8 }, // Pensão Amor
        { c: 0xf59e0b, y: 2.4 }, // Tasca do Cais
        { c: 0x2ed573, y: 3.0 }  // Bar do Cais
      ];
      addBox(3.6, 3.4, 0.25, new THREE.MeshStandardMaterial({ color: 0x15171e }), x, 1.72, z + 0.2, true, true);
      neons.forEach(n => addBox(3.1, 0.36, 0.16, new THREE.MeshBasicMaterial({ color: n.c }), x, n.y, z, false, false));
      registerObj(x, z, "5 Variantes de Néon", "Music Box · Elecuente · Pensão Amor", "Laranja (Music Box), Roxo (Elecuente), Rosa (Pensão Amor), Âmbar (Tasca) e Verde (Bar do Cais).");
    }
    // 24. Portão Automático de Garagem (INTERATIVO COM TECLA E!)
    {
      const x = -25, z = rD;
      const conc = makePBR(PBR_BASE + "Concrete034_Color.jpg", PBR_BASE + "Concrete034_Normal.jpg", 2, 2, { color: 0x565b66 });
      addBox(0.4, 4.1, 0.5, conc, x - 2.3, 2.05, z, true, true);
      addBox(0.4, 4.1, 0.5, conc, x + 2.3, 2.05, z, true, true);
      addBox(5.0, 0.5, 0.5, conc, x, 4.1, z, false, true);
      const doorMat = makePBR(PBR_BASE + "DE20F1GarageDoor00001.jpg", PBR_BASE + "CorrugatedSteel005_Normal.jpg", 1, 1, { metalness: 0.5, roughness: 0.45 });
      garageDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.6, 0.22), doorMat);
      garageDoorMesh.position.set(x, 1.82, z);
      scene.add(garageDoorMesh);
      cameraWallMeshes.push(garageDoorMesh);
      registerObj(x, z, "Portão Automático Garagem", "Missão 3 · [Tecla E Abrir/Fechar]", "Textura fotográfica real DE20F1GarageDoor00001 + normal CorrugatedSteel005.");
    }
    // 25. Câmara de Cinema em Tripé + Halo Amarelo
    {
      const x = -34, z = rD;
      const camMat = new THREE.MeshStandardMaterial({ color: 0x16171d, metalness: 0.75, roughness: 0.3 });
      addBox(0.45, 0.32, 0.65, camMat, x, 1.55, z, false, false);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.42, 1.45, 6), camMat); tr.position.set(x, 0.72, z); scene.add(tr);
      const halo = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.72, 32), new THREE.MeshBasicMaterial({ color: 0xf2b705, side: THREE.DoubleSide }));
      halo.rotation.x = -Math.PI / 2; halo.position.set(x, 0.05, z); scene.add(halo);
      registerObj(x, z, "Câmara Cinema + Halo", "Garagem Videoclip · Missão 3", "Câmara de rodagem sobre tripé e anel luminoso de estacionamento.");
    }
    // 26. Estátua & Pedestal Praça do Duque da Terceira (Escala 0.45x para inspeção)
    {
      const x = -43, z = rD;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 4.0, 16), marbleStone); ped.position.set(x, 2.02, z); scene.add(ped);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.8, 12), new THREE.MeshStandardMaterial({ color: 0x3b4a42, metalness: 0.65, roughness: 0.35 }));
      st.position.set(x, 4.9, z); scene.add(st);
      addCollider(x - 1.5, x + 1.5, z - 1.5, z + 1.5, 0, 5.5);
      cameraWallMeshes.push(ped);
      registerObj(x, z, "Monumento Duque Terceira", "Cais do Sodré · Mármore + Bronze", "Pedestal em Marble001 e estátua em bronze oxidado (escala de exposição).");
    }
    // 27. Passadeira Zebra Fotográfica
    {
      const x = -51, z = rD;
      const zMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 2.8), new THREE.MeshBasicMaterial({ map: loadImgTex(PBR_BASE + "road_marking_crossing.png", 3, 1, true), transparent: true }));
      zMesh.rotation.x = -Math.PI / 2; zMesh.position.set(x, 0.05, z); scene.add(zMesh);
      registerObj(x, z, "Passadeira Fotográfica", "road_marking_crossing.png", "Marcação rodoviária usada nos cruzamentos da Av. 24 de Julho.");
    }
    // 28. Marcador Cilindro Azul de Missão urbano
    {
      const x = -58, z = rD;
      const canvas = document.createElement("canvas");
      canvas.width = 64; canvas.height = 128;
      const c = canvas.getContext("2d");
      const grad = c.createLinearGradient(0, 128, 0, 0);
      grad.addColorStop(0.0, "rgba(30, 165, 255, 0.92)");
      grad.addColorStop(0.45, "rgba(56, 189, 248, 0.45)");
      grad.addColorStop(1.0, "rgba(56, 189, 248, 0.0)");
      c.fillStyle = grad; c.fillRect(0, 0, 64, 128);
      blueCylinderMarker = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.1, 1.85, 28, 1, true),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
      );
      blueCylinderMarker.position.set(x, 0.95, z);
      scene.add(blueCylinderMarker);
      registerObj(x, z, "Marcador Azul Missão", "Ponto de Início de Missão", "Cilindro holográfico pulsante que assinala pontos de início de missão.");
    }
    // 29. Seta Vermelha Rotativa 3D
    {
      const x = -64, z = rD;
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: 0xff2e44 });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.56, 8), mat); cone.rotation.x = Math.PI; cone.position.y = -0.16; g.add(cone);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 8), mat); stem.position.y = 0.26; g.add(stem);
      g.position.set(x, 1.8, z); scene.add(g);
      redArrowMesh = g;
      registerObj(x, z, "Seta Vermelha 3D", "Marcador Interativo · Piano & Palco", "Indicador flutuante acima de objetos interativos importantes.");
    }
  }

  // ---------- ZONA 4: TODAS AS 26 FACHADAS, PAREDES & MATERIAIS PBR ----------
  function buildAllMaterialsZone() {
    const row1 = [
      { name: "Fachada Lisboa 0",     sub: "facade_0 + normal + emissão", c: TEX_BASE + "facade_0.png", n: TEX_BASE + "facade_0_normal.png", e: TEX_BASE + "facade_0_emission.png" },
      { name: "Fachada Lisboa 1",     sub: "facade_1 + normal + emissão", c: TEX_BASE + "facade_1.png", n: TEX_BASE + "facade_1_normal.png", e: TEX_BASE + "facade_1_emission.png" },
      { name: "Fachada Lisboa 2",     sub: "facade_2 + normal + emissão", c: TEX_BASE + "facade_2.png", n: TEX_BASE + "facade_2_normal.png", e: TEX_BASE + "facade_2_emission.png" },
      { name: "Fachada Lisboa 3",     sub: "facade_3 + normal + emissão", c: TEX_BASE + "facade_3.png", n: TEX_BASE + "facade_3_normal.png", e: TEX_BASE + "facade_3_emission.png" },
      { name: "Fachada CC0 005",      sub: "Facade005_Color + Normal",    c: PBR_BASE + "Facade005_Color.jpg", n: PBR_BASE + "Facade005_Normal.jpg" },
      { name: "Fachada Transp. 005",  sub: "Facade005_Color_Transparent", c: PBR_BASE + "Facade005_Color_Transparent.png", n: PBR_BASE + "Facade005_Normal.jpg", tr: true },
      { name: "Tijolo Music Box",     sub: "Bricks029 PBR",               c: PBR_BASE + "Bricks029_Color.jpg", n: PBR_BASE + "Bricks029_Normal.jpg" },
      { name: "Betão Garagem",        sub: "Concrete034 PBR",             c: PBR_BASE + "Concrete034_Color.jpg", n: PBR_BASE + "Concrete034_Normal.jpg" },
      { name: "Aço Ondulado",         sub: "CorrugatedSteel005 PBR",      c: PBR_BASE + "CorrugatedSteel005_Color.jpg", n: PBR_BASE + "CorrugatedSteel005_Normal.jpg", met: 0.65, rough: 0.4 },
      { name: "Portão Garagem Real",  sub: "DE20F1GarageDoor00001.jpg",   c: PBR_BASE + "DE20F1GarageDoor00001.jpg", n: PBR_BASE + "CorrugatedSteel005_Normal.jpg" },
      { name: "Estuque Liso Lisboa",  sub: "plaster_plain + normal",      c: TEX_BASE + "plaster_plain.png", n: TEX_BASE + "plaster_plain_normal.png" },
      { name: "Azulejo Azul Lisboa",  sub: "azulejo_blue + normal",       c: TEX_BASE + "azulejo_blue.png", n: TEX_BASE + "azulejo_blue_normal.png", rough: 0.35 },
      { name: "Mármore Lisboa",       sub: "Marble001 PBR",               c: PBR_BASE + "Marble001_Color.jpg", n: PBR_BASE + "Marble001_Normal.jpg", rough: 0.32 }
    ];

    const row2 = [
      { name: "Mosaico Cozinha",      sub: "Tiles036 PBR",                c: PBR_BASE + "Tiles036_Color.jpg", n: PBR_BASE + "Tiles036_Normal.jpg", rough: 0.48 },
      { name: "Madeira PBR Wood026",  sub: "Wood026 (Taco & Mobília)",    c: PBR_BASE + "Wood026_Color.jpg", n: PBR_BASE + "Wood026_Normal.jpg", rough: 0.52 },
      { name: "Taco Madeira Lisboa",  sub: "wood_floor + normal",         c: TEX_BASE + "wood_floor.png", n: TEX_BASE + "wood_floor_normal.png" },
      { name: "Porta Madeira Lisboa", sub: "wood_door + normal",          c: TEX_BASE + "wood_door.png", n: TEX_BASE + "wood_door_normal.png" },
      { name: "Tecido PBR 023",       sub: "Fabric023 (Sofá & Camas)",    c: PBR_BASE + "Fabric023_Color.jpg", n: PBR_BASE + "Fabric023_Normal.jpg", rough: 0.9 },
      { name: "Tecido PBR 032",       sub: "Fabric032 (Tapete & Espl.)",  c: PBR_BASE + "Fabric032_Color.jpg", n: PBR_BASE + "Fabric032_Normal.jpg", rough: 0.9 },
      { name: "Asfalto CC0 010",      sub: "Asphalt010 (Avenida)",        c: PBR_BASE + "Asphalt010_Color.png", n: PBR_BASE + "Asphalt010_Normal.jpg", rough: 0.65 },
      { name: "Asfalto Rua Lisboa",   sub: "street_asphalt + normal",     c: TEX_BASE + "street_asphalt.png", n: TEX_BASE + "street_asphalt_normal.png" },
      { name: "Calçada Portuguesa",   sub: "calcada_lisbon + normal",     c: TEX_BASE + "calcada_lisbon.png", n: TEX_BASE + "calcada_lisbon_normal.png" },
      { name: "Pavimento Rosa",       sub: "pink_paving + normal",        c: TEX_BASE + "pink_paving.png", n: TEX_BASE + "pink_paving_normal.png" },
      { name: "Telha CC0 003",        sub: "RoofingTiles003 PBR",         c: PBR_BASE + "RoofingTiles003_Color.jpg", n: PBR_BASE + "RoofingTiles003_Normal.jpg" },
      { name: "Telhado Terracota",    sub: "roof_terracotta + normal",    c: TEX_BASE + "roof_terracotta.png", n: TEX_BASE + "roof_terracotta_normal.png" },
      { name: "Água Oceânica Tejo",   sub: "P1140080E_Water.jpg",         c: PBR_BASE + "P1140080E_Water.jpg", n: null, rough: 0.22, met: 0.55 }
    ];

    const placeRow = (items, zPos, rotPlaque) => {
      items.forEach((it, idx) => {
        const x = -48 + idx * 8;
        const mat = makePBR(it.c, it.n, 1, 1, {
          emissiveMap: it.e || null,
          roughness: it.rough !== undefined ? it.rough : 0.78,
          metalness: it.met !== undefined ? it.met : 0.08,
          transparent: !!it.tr
        });
        addBox(3.4, 3.4, 0.36, mat, x, 1.72, zPos, true, true);
        placePlaque(x, zPos + (rotPlaque === Math.PI ? -1.4 : 1.4), rotPlaque, it.name, it.sub, "#38bdf8", 2.0);
        exhibits.push({ x, z: zPos, tag: "ZONA 4 · MATERIAL PBR / FACHADA", name: it.name, meta: `${it.sub} — Alterna [L] Dia/Noite para ver emissão e relevo normal.` });
      });
    };

    placeRow(row1, 64.5, Math.PI);
    placeRow(row2, 74.5, 0);
  }

  // ---------- NORMALIZAÇÃO & CARREGAMENTO DE MODELOS 3D ----------
  function smoothAndNormalize(root, targetHeight, isVehicle = false, targetLen = 4.2, frontRotY = 0) {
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
            m.map.anisotropy = 8;
            m.map.needsUpdate = true;
          }
          if (m.roughness !== undefined) m.roughness = isVehicle ? Math.min(0.42, m.roughness) : Math.max(0.5, m.roughness);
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
      root.scale.multiplyScalar(targetLen / maxD);
      if (size.x > size.z * 1.15) root.rotation.y += Math.PI / 2;
      if (frontRotY) root.rotation.y += frontRotY;
      root.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(root);
      const center = new THREE.Vector3();
      box2.getCenter(center);
      root.position.set(-center.x, -box2.min.y, -center.z);
    } else {
      const h = size.y || 1.8;
      root.scale.multiplyScalar(targetHeight / h);
      root.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(root);
      const center = new THREE.Vector3();
      box2.getCenter(center);
      root.position.set(-center.x, -box2.min.y, -center.z);
    }
    return wrap;
  }

  function loadGLTFAsync(url) {
    return new Promise(resolve => {
      gltfLoader.load(url, gltf => resolve(gltf), undefined, () => resolve(null));
    });
  }

  // ---------- ZONA 1: TODOS OS 23 VEÍCULOS E VARIANTES ----------
  let _diffuseBeamTex = null;
  let _diffuseHaloTex = null;

  function getDiffuseBeamTex() {
    if (_diffuseBeamTex) return _diffuseBeamTex;
    const c = document.createElement("canvas");
    c.width = 128; c.height = 256;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.00, "rgba(255,255,255,0.62)");
    grad.addColorStop(0.22, "rgba(255,255,255,0.34)");
    grad.addColorStop(0.58, "rgba(255,255,255,0.11)");
    grad.addColorStop(0.86, "rgba(255,255,255,0.025)");
    grad.addColorStop(1.00, "rgba(255,255,255,0.0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 256);
    _diffuseBeamTex = new THREE.CanvasTexture(c);
    return _diffuseBeamTex;
  }

  function getDiffuseHaloTex() {
    if (_diffuseHaloTex) return _diffuseHaloTex;
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0.00, "rgba(255,255,255,0.65)");
    grad.addColorStop(0.32, "rgba(255,255,255,0.28)");
    grad.addColorStop(0.68, "rgba(255,255,255,0.07)");
    grad.addColorStop(1.00, "rgba(255,255,255,0.0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    _diffuseHaloTex = new THREE.CanvasTexture(c);
    return _diffuseHaloTex;
  }

  function tintVehicleModel(clone, hex, isTaxi = false) {
    clone.traverse(ch => {
      if (ch.isMesh && ch.material) {
        const nm = (ch.name + " " + (ch.material.name || "")).toLowerCase();
        // Vidros semi-transparentes para que o condutor seja sempre visível dentro do carro!
        if (nm.includes("glass") || nm.includes("window") || nm.includes("windshield") || nm.includes("vidro")) {
          ch.material = ch.material.clone();
          ch.material.transparent = true;
          ch.material.opacity = 0.36;
          ch.material.depthWrite = false;
          ch.material.side = THREE.DoubleSide;
          if (ch.material.color) ch.material.color.set("#7aa4c4");
          return;
        }
        if (!hex && !isTaxi) return;
        ch.material = ch.material.clone();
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

  function buildAllVehiclesZone() {
    const carRow = [
      { kind: "monza", name: "Monza SL/E 84 (Original)",      sub: "monza_sle_84.glb",           colorHex: null },
      { kind: "monza", name: "Monza SL/E 84 (Azul Noite)",    sub: "Variante #294f7a",           colorHex: "#294f7a" },
      { kind: "monza", name: "Monza SL/E 84 (Bordô Nero)",    sub: "Variante #8b1e24",           colorHex: "#8b1e24" },
      { kind: "taxi",  name: "Táxi Lisboa (Preto & Verde)",   sub: "car_blender.glb + Luminoso", colorHex: "#14161b" },
      { kind: "sedan", name: "Carro Blender (Original)",      sub: "car_blender.glb",            colorHex: null, useCarB: true },
      { kind: "sedan", name: "Carro Blender (Ouro Cais)",     sub: "Variante #f2b705",           colorHex: "#f2b705", useCarB: true },
      { kind: "sedan", name: "Sedan Urbano (Original)",       sub: "car.gltf",                   colorHex: null },
      { kind: "sedan", name: "Sedan Urbano (Prata)",          sub: "Variante #9aa3b2",           colorHex: "#9aa3b2" },
      { kind: "coupe", name: "Hatchback (Original)",          sub: "car_hatchback.gltf",         colorHex: null },
      { kind: "coupe", name: "Hatchback Cais (Verm.)",        sub: "Variante #b92b27",           colorHex: "#b92b27" },
      { kind: "coupe", name: "Hatchback Coupe (Ouro)",        sub: "Variante #d49a1a",           colorHex: "#d49a1a" }
    ];

    // 2.ª fila: Frota esculpida inspirada no Generic Passenger Car Pack (Comrade1280) com 4 rodas independentes!
    const sculptedRow = [
      { kind: "compact", name: "Compacto Citadino (Amarelo)", sub: "Frota Passageiros · 4 Rodas", colorHex: "#e6b422" },
      { kind: "compact", name: "Compacto Citadino (Verde)",   sub: "Frota Passageiros · 4 Rodas", colorHex: "#2d7d4f" },
      { kind: "wagon",   name: "Carrinha Familiar (Prata)",   sub: "Frota Passageiros · 4 Rodas", colorHex: "#9aa5b4" },
      { kind: "wagon",   name: "Carrinha Familiar (Azul)",    sub: "Frota Passageiros · 4 Rodas", colorHex: "#2c5482" },
      { kind: "suv",     name: "SUV Urbano (Preto)",          sub: "Frota Passageiros · 4 Rodas", colorHex: "#242830" },
      { kind: "suv",     name: "SUV Urbano (Cinza Pedra)",    sub: "Frota Passageiros · 4 Rodas", colorHex: "#6f7882" },
      { kind: "pickup",  name: "Pickup de Carga (Bordô)",     sub: "Frota Passageiros · 4 Rodas", colorHex: "#7b2626" },
      { kind: "pickup",  name: "Pickup de Carga (Branca)",    sub: "Frota Passageiros · 4 Rodas", colorHex: "#d6dce2" },
      { kind: "police",  name: "Polícia Municipal PSP",       sub: "Pirilampo & Para-choques",    colorHex: "#f2f4f8" }
    ];

    const bayLineMat = new THREE.MeshBasicMaterial({ color: 0xf2b705 });

    const spawnBayVehicle = (spec, x, z, bayW, bayD, initYaw = 0, skipBayLines = false) => {
      if (!skipBayLines) {
        // Marcação de baía de estacionamento no chão
        const lineL = new THREE.Mesh(new THREE.PlaneGeometry(0.12, bayD), bayLineMat);
        lineL.rotation.x = -Math.PI / 2; lineL.position.set(x - bayW / 2, 0.03, z); scene.add(lineL);
        const lineR = lineL.clone(); lineR.position.x = x + bayW / 2; scene.add(lineR);
      }

      const g = new THREE.Group();
      const bodyHolder = new THREE.Group();
      g.add(bodyHolder);

      const tune = window.CarPhysicsFX.getTune(spec.kind);
      let modelRoot = null;
      if (tune.isSculpted) {
        modelRoot = window.CarPhysicsFX.buildSculptedCarModel(THREE, spec.kind, spec.colorHex);
      } else {
        let tpl = null;
        if (spec.kind === "monza") tpl = templates.monza;
        else if (spec.kind === "taxi" || spec.useCarB) tpl = templates.carBlender || templates.monza;
        else if (spec.kind === "sedan") tpl = templates.carSedan || templates.carBlender;
        else if (spec.kind === "coupe") tpl = templates.carHatch || templates.carBlender;
        if (tpl) {
          modelRoot = tpl.clone(true);
          tintVehicleModel(modelRoot, spec.colorHex, spec.kind === "taxi");
        }
      }
      if (modelRoot) bodyHolder.add(modelRoot);

      // Medir bounding box exata em espaço local (ANTES de mover g para (x, y, z)!)
      // Garante faróis, farolins e peças destacáveis 100% colados à carroçaria!
      g.position.set(0, 0, 0);
      g.rotation.set(0, 0, 0);
      g.updateMatrixWorld(true);
      const vBox = new THREE.Box3().setFromObject(bodyHolder);
      const vSize = vBox.getSize(new THREE.Vector3());
      if (vSize.x < 0.5 || !isFinite(vSize.x)) {
        vBox.min.set(-0.90, 0.0, -2.10);
        vBox.max.set(0.90, 1.42, 2.10);
        vSize.set(1.80, 1.42, 4.20);
      }

      g.position.set(x, 0.045, z);
      g.rotation.y = 0; // Frente virada para o visitante (+Z)
      scene.add(g);

      const fz = vBox.max.z - 0.02;
      const rz = vBox.min.z + 0.02;
      const fy = vBox.min.y + vSize.y * 0.42;
      const ry = vBox.min.y + vSize.y * 0.46;
      const xs = [-vSize.x * 0.34, vSize.x * 0.34];

      const hlMat = new THREE.MeshBasicMaterial({ color: 0x998c6e });
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xffebc2, map: getDiffuseBeamTex(), transparent: true, opacity: 0.0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      });
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xffe6b3, map: getDiffuseHaloTex(), transparent: true, opacity: 0.0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      });
      const poolMat = new THREE.MeshBasicMaterial({
        color: 0xffe5b2, map: getDiffuseHaloTex(), transparent: true, opacity: 0.0,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      const tlMat = new THREE.MeshBasicMaterial({ color: 0x4a0d12 });

      const beamLen = 9.4;
      const headLensMeshes = [];
      const headHaloSprites = [];
      const tailLensMeshes = [];

      xs.forEach(lx => {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.05), hlMat);
        lens.position.set(lx, fy, fz);
        bodyHolder.add(lens);
        headLensMeshes.push(lens);

        const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), haloMat);
        halo.position.set(lx, fy, fz + 0.05);
        bodyHolder.add(halo);
        headHaloSprites.push(halo);

        const beamGeo = new THREE.CylinderGeometry(0.21, 2.05, beamLen, 14, 1, true);
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.rotation.x = -Math.PI / 2 + 0.06;
        beam.position.set(lx, fy - 0.12, fz + beamLen * 0.5);
        bodyHolder.add(beam);

        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.05), tlMat);
        tail.position.set(lx, ry, rz);
        bodyHolder.add(tail);
        tailLensMeshes.push(tail);
      });

      const poolMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 11.2), poolMat);
      poolMesh.rotation.x = -Math.PI / 2;
      poolMesh.position.set(0, 0.05, fz + 5.8);
      bodyHolder.add(poolMesh);

      const v = {
        id: `sb_car_${vehicles.length}`,
        name: spec.name,
        sub: spec.sub,
        kind: spec.kind,
        group: g,
        bodyHolder,
        modelRoot,
        pos: g.position,
        homeX: x,
        homeZ: z,
        yaw: initYaw,
        speed: 0,
        roll: 0,
        pitch: 0,
        steer: 0,
        braking: false,
        maxSpeed: tune.vmax,
        accel: tune.accel,
        radius: 1.95,
        lights: { hlMat, beamMat, haloMat, poolMat, tlMat },
        headLensMeshes,
        headHaloSprites,
        tailLensMeshes
      };
      window.CarPhysicsFX.initCarDynamicState(v, vBox, vSize, spec.colorHex || "#6b7280", THREE);
      g.rotation.y = initYaw;
      vehicles.push(v);

      if (!skipBayLines) {
        placePlaque(x, z + 3.4, 0, spec.name, spec.sub, "#f2b705", 2.25);
        exhibits.push({ x, z, tag: "ZONA 1 · CARRO CONDUZÍVEL [F]", name: spec.name, meta: `${spec.sub} — Carrega em [F] para testar direção, rodas 3D, drift e dano progressivo!` });
      }
    };

    carRow.forEach((sp, i) => spawnBayVehicle(sp, -45 + i * 9, -16, 4.2, 6.0));
    sculptedRow.forEach((sp, i) => spawnBayVehicle(sp, -36 + i * 9, -33, 4.2, 6.0));

    // 2 Carros prontos à partida da Zona 5 (Pista de Testes Automóvel) virados direto para o Slalom & Altos e Baixos!
    spawnBayVehicle(
      { kind: "monza", name: "Monza SL/E 84 (Pista de Testes)", sub: "Pronto na Partida · Zona 5", colorHex: "#8b1e24" },
      -76, -54.4, 4.2, 6.0, Math.PI / 2, true
    );
    spawnBayVehicle(
      { kind: "police", name: "Polícia Municipal PSP (Pista)", sub: "Pronto na Partida · Zona 5", colorHex: "#f2f4f8" },
      -76, -59.8, 4.2, 6.0, Math.PI / 2, true
    );

    // 3 Carros alinhados na Grelha de Partida da Zona 6 (Super-Oval de Alta Velocidade, virados a Norte para a Curva 1!)
    spawnBayVehicle(
      { kind: "police", name: "Polícia PSP (Oval · Top Speed)", sub: "Grelha de Partida · Zona 6", colorHex: "#f2f4f8" },
      OVAL.cx - OVAL.rad - 3.6, OVAL.cz + 10, 4.2, 6.0, Math.PI, true
    );
    spawnBayVehicle(
      { kind: "monza", name: "Monza SL/E 84 (Oval Velocidade)", sub: "Grelha de Partida · Zona 6", colorHex: "#8b1e24" },
      OVAL.cx - OVAL.rad + 3.6, OVAL.cz + 13, 4.2, 6.0, Math.PI, true
    );
    spawnBayVehicle(
      { kind: "sedan", name: "Sedan Clássico (Oval Velocidade)", sub: "Grelha de Partida · Zona 6", colorHex: "#294f7a" },
      OVAL.cx - OVAL.rad - 3.6, OVAL.cz + 19, 4.2, 6.0, Math.PI, true
    );
  }

  // ---------- ZONA 2: TODOS OS 43 PERSONAGENS & VARIANTES ----------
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

  function instantiateCharacter(modelKey, tintHex = null, height = 1.8, volX = 1.0, volZ = 1.0, tintStrength = 0.34) {
    let src = null;
    // Padronizar TODOS os modelos com frente local em +Z:
    // • personagem_m_andar, personagem_m_rigged, personagem_m_estatico, personagem_f_base -> frente nativa = +Z (0)
    // • person_00..19 -> frente nativa = -Z (Math.PI para alinhar a +Z)
    let facingOffset = 0;
    if (modelKey === "emmet") { src = templates.emmet; facingOffset = 0; }
    else if (modelKey === "emmetRigged") { src = templates.emmetRigged; facingOffset = 0; }
    else if (modelKey === "emmetStatic") { src = templates.emmetStatic; facingOffset = 0; }
    else if (modelKey === "denise") { src = templates.denise; facingOffset = 0; }
    else if (templates.persons[modelKey]) { src = templates.persons[modelKey]; facingOffset = Math.PI; }

    if (!src) {
      const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, height, 10), new THREE.MeshStandardMaterial({ color: 0xec4899 }));
      fb.position.y = height / 2;
      return { root: fb, mixer: null, actions: {}, activeAction: null, armatureNode: null, facingOffset: 0 };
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
        ch.castShadow = false;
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
            ch.material.color.lerp(new THREE.Color(tintHex), tintStrength);
          }
          if (ch.material.roughness !== undefined) ch.material.roughness = 0.6;
        }
      }
    });

    const wrap = smoothAndNormalize(cloned, height, false);
    wrap.scale.set(volX, 1.0, volZ);
    wrap.rotation.y = facingOffset;
    // poseHolder neutro orientado a +Z para que bodyPitch/bodyRoll inclinem sempre na direção frontal certa!
    const poseHolder = new THREE.Group();
    poseHolder.add(wrap);

    let mixer = null;
    const actions = {};
    let activeAction = null;
    // Capturar rig esquelético na pose neutra (antes do mixer alterar os ossos!) para camadas procedurais urbano
    const hasMultiClips = src.clips.some(cl => {
      const k = (cl.name || "").toLowerCase();
      return k === "idle" || k === "run";
    });
    const rig = window.PlayerLocomotion
      ? window.PlayerLocomotion.captureRigThree(cloned, facingOffset, !hasMultiClips)
      : null;

    if (src.clips.length > 0) {
      const cleanClips = stripRootMotionClips(src.clips);
      mixer = new THREE.AnimationMixer(cloned);
      cleanClips.forEach(cl => {
        const key = (cl.name || "anim").toLowerCase();
        actions[key] = mixer.clipAction(cl);
      });
      activeAction = actions["walk"] || actions["01_andar"] || Object.values(actions)[0];
      if (activeAction) activeAction.play();
    }
    return { root: poseHolder, mixer, actions, activeAction, armatureNode, facingOffset, rig };
  }

  function applyCharAnimMode(entry, modeId) {
    if (!entry.mixer || !entry.actions) return;
    const keysList = Object.keys(entry.actions);
    if (!keysList.length) return;
    let chosen = null;
    if (modeId === "idle") {
      chosen = entry.actions["idle"] || null;
      if (!chosen) {
        // Para emmet_andar que só tem 1 clip: pausar na pose neutra
        const first = entry.actions[keysList[0]];
        if (entry.activeAction && entry.activeAction !== first) entry.activeAction.stop();
        first.play();
        first.timeScale = 0;
        entry.activeAction = first;
        return;
      }
    } else if (modeId === "walk") {
      chosen = entry.actions["walk"] || entry.actions["01_andar"] || entry.actions[keysList[0]];
    } else if (modeId === "run") {
      chosen = entry.actions["run"] || entry.actions["walk"] || entry.actions[keysList[0]];
    } else if (modeId === "dance") {
      chosen = entry.actions["dance"] || entry.actions["talk"] || entry.actions[keysList[0]];
    }
    if (chosen) {
      if (entry.activeAction && entry.activeAction !== chosen) entry.activeAction.stop();
      chosen.reset().play();
      chosen.timeScale = (modeId === "run" && !entry.actions["run"]) ? 1.75 : (modeId === "dance" && !entry.actions["dance"] ? 1.35 : 1.0);
      entry.activeAction = chosen;
    }
  }

  function addCharacterShowcase(spec, x, z) {
    // Pedestal circular limpo
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.05, 0.1, 20),
      new THREE.MeshStandardMaterial({ color: 0x1b1e28, metalness: 0.4, roughness: 0.6 })
    );
    plinth.position.set(x, 0.05, z);
    scene.add(plinth);
    const rim = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1.04, 24),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(spec.accent || "#ec4899"), side: THREE.DoubleSide })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(x, 0.11, z);
    scene.add(rim);

    const g = new THREE.Group();
    g.position.set(x, 0.1, z);
    // Agora TODOS os 43 modelos têm frente +Z -> Math.PI aponta TODOS de frente para o corredor (-Z)!
    g.rotation.y = Math.PI;
    scene.add(g);

    const inst = instantiateCharacter(spec.modelKey, spec.tintHex, spec.height || 1.8, spec.volX || 1.0, spec.volZ || 1.0, spec.tintStrength || 0.34);
    g.add(inst.root);
    if (inst.mixer) animatedMixers.push({ mixer: inst.mixer, armatureNode: inst.armatureNode, x, z });

    const entry = {
      ...spec,
      x, z,
      group: g,
      root: inst.root,
      mixer: inst.mixer,
      actions: inst.actions,
      activeAction: inst.activeAction,
      facingOffset: inst.facingOffset
    };
    applyCharAnimMode(entry, ANIM_MODES[state.animIdx].id);
    displayChars.push(entry);

    placePlaque(x, z - 1.55, Math.PI, spec.name, spec.sub, spec.accent || "#ec4899", 1.85);
    exhibits.push({ x, z, tag: "ZONA 2 · PERSONAGEM [E PARA JOGAR]", name: spec.name, meta: `${spec.sub} — Carrega em [E] para controlar este personagem!` });
  }

  function buildBaseCharactersRows() {
    const MP = window.NPCVariants.MISSION_PROFILES;
    // ROW 2A (z = 13): 16 personagens principais e contactos 100% intercalados (Homem · Mulher · Homem · Mulher)
    const baseRow = [
      { name: "Nero Dancho",            sub: "Homem · personagem_m_andar.glb · 1.82m", modelKey: "emmet",       tintHex: null,      height: 1.82, volX: 1.00, volZ: 1.00, accent: "#C7332E" },
      { name: "DJ Samuka",              sub: "Mulher · Protagonista Rosa · 1.76m",     modelKey: "denise",      tintHex: "#EC4899", height: 1.76, volX: 1.00, volZ: 1.00, accent: "#EC4899" },
      { name: "Delyk Desosa",           sub: "Homem · personagem_m_andar.glb · #2980AD", modelKey: "emmet",     tintHex: "#2980AD", height: 1.82, volX: 1.00, volZ: 1.00, accent: "#2980AD" },
      { name: "Amigo da Esquina",       sub: `Mulher · Missão 1 · ${MP.m1_start.label}`, modelKey: "denise",    tintHex: MP.m1_start.tint, tintStrength: MP.m1_start.tintStrength, height: MP.m1_start.height, volX: MP.m1_start.volX, volZ: MP.m1_start.volZ, accent: "#f9a8d4" },
      { name: "Santana",                sub: "Homem · personagem_m_andar.glb · #338F52", modelKey: "emmet",     tintHex: "#338F52", height: 1.82, volX: 1.00, volZ: 1.00, accent: "#338F52" },
      { name: "Promotor da Noite",      sub: `Mulher · Missão 2 · ${MP.m2_promotor.label}`, modelKey: "denise", tintHex: MP.m2_promotor.tint, tintStrength: MP.m2_promotor.tintStrength, height: MP.m2_promotor.height, volX: MP.m2_promotor.volX, volZ: MP.m2_promotor.volZ, accent: "#c026d3" },
      { name: "Gerente Music Box",      sub: `Homem · Missão 1 · ${MP.m1_gerente.label}`, modelKey: "emmet",    tintHex: MP.m1_gerente.tint, tintStrength: MP.m1_gerente.tintStrength, height: MP.m1_gerente.height, volX: MP.m1_gerente.volX, volZ: MP.m1_gerente.volZ, accent: "#f2b705" },
      { name: "Modelo Feminino Base",   sub: "Mulher · personagem_f_base.glb",         modelKey: "denise",      tintHex: null,      height: 1.76, volX: 1.00, volZ: 1.00, accent: "#f472b6" },
      { name: "Porteiro Elecuente",     sub: `Homem · Missão 2 · ${MP.m2_porteiro.label}`, modelKey: "emmet",   tintHex: MP.m2_porteiro.tint, tintStrength: MP.m2_porteiro.tintStrength, height: MP.m2_porteiro.height, volX: MP.m2_porteiro.volX, volZ: MP.m2_porteiro.volZ, accent: "#94a3b8" },
      { name: "Bailarina Elecuente",    sub: "Mulher · Pista Néon · 1.68m",            modelKey: "denise",      tintHex: "#9b4dca", tintStrength: 0.48, height: 1.68, volX: 0.94, volZ: 0.96, accent: "#c084fc" },
      { name: "Realizador Videoclip",   sub: `Homem · Missão 3 · ${MP.m3_realizador.label}`, modelKey: "emmet", tintHex: MP.m3_realizador.tint, tintStrength: MP.m3_realizador.tintStrength, height: MP.m3_realizador.height, volX: MP.m3_realizador.volX, volZ: MP.m3_realizador.volZ, accent: "#7a9e7e" },
      { name: "Lisboeta Pink Street",   sub: "Mulher · Pink Street · 1.73m",           modelKey: "denise",      tintHex: "#28a8a8", tintStrength: 0.46, height: 1.73, volX: 1.00, volZ: 1.00, accent: "#2dd4bf" },
      { name: "Modelo Rigged Base",     sub: "Homem · personagem_m_rigged.glb · 1.82m", modelKey: "emmetRigged", tintHex: null,     height: 1.82, volX: 1.00, volZ: 1.00, accent: "#f2b705" },
      { name: "Lisboeta Music Box",     sub: "Mulher · Esplanada Noite · 1.77m",       modelKey: "denise",      tintHex: "#e0a82e", tintStrength: 0.45, height: 1.77, volX: 1.06, volZ: 1.04, accent: "#fbbf24" },
      { name: "Modelo Estático Base",   sub: "Homem · personagem_m_estatico.glb",      modelKey: "emmetStatic", tintHex: null,      height: 1.82, volX: 1.00, volZ: 1.00, accent: "#f2b705" },
      { name: "Figuração Videoclip",    sub: "Mulher · Garagem Clip · 1.70m",          modelKey: "denise",      tintHex: "#b84a62", tintStrength: 0.46, height: 1.70, volX: 0.98, volZ: 0.98, accent: "#fb7185" }
    ];
    baseRow.forEach((sp, i) => addCharacterShowcase(sp, 13.0 + i * 3.45, 13));

    // ROW 2B (z = 25): 12 Variantes explícitas de COR + VOLUME CORPORAL + ALTURA (Magro 1.56m até Gigante Largo 1.98m!)
    window.NPCVariants.SHOWCASE_PEDS.forEach((sp, i) => {
      addCharacterShowcase(sp, 14 + i * 4.2, 25);
    });
  }

  async function loadCatalog20Characters() {
    const loadEl = document.getElementById("sb-loading");
    try {
      const res = await fetch(CHAR_BASE + "catalog.json");
      if (!res.ok) return;
      const catalog = await res.json();
      let done = 0;

      // Carregar em lotes de 4 para manter 60 FPS durante o streaming!
      for (let i = 0; i < catalog.length; i += 4) {
        const batch = catalog.slice(i, i + 4);
        await Promise.all(batch.map(async (item) => {
          const idStr = String(item.id).padStart(2, "0");
          const key = `person_${idStr}`;
          const gltf = await loadGLTFAsync(`${CHAR_BASE}${key}.glb`);
          if (gltf) {
            templates.persons[key] = { scene: gltf.scene, clips: gltf.animations || [] };
            // Intercalar 1-a-1 Homens (00..09) e Mulheres (10..19) nas duas filas (z=37 e z=49)!
            const isFem = item.gender === "female" || item.id >= 10;
            const localIdx = isFem ? (item.id - 10) : item.id; // 0..9 dentro do género
            const isSecondRow = localIdx >= 5;
            const col = (localIdx % 5) * 2 + (isFem ? 1 : 0); // H nas colunas pares (0,2,4,6,8), M nas ímpares (1,3,5,7,9)!
            const x = 14 + col * 4.8;
            const z = isSecondRow ? 49 : 37;
            addCharacterShowcase({
              name: `${item.name} (#${idStr})`,
              sub: `${key}.glb · ${isFem ? "Mulher" : "Homem"} · ${item.style} · ${item.height}m`,
              modelKey: key,
              tintHex: null,
              height: item.height || 1.76,
              accent: isFem ? "#f472b6" : "#60a5fa"
            }, x, z);
          }
          done++;
          window.LoadingScreen?.step(`Personagem ${done}/${catalog.length}`);
          if (loadEl) loadEl.textContent = `Catálogo 20 personagens (.glb): ${done}/${catalog.length}...`;
        }));
      }
    } catch (e) {
      console.warn("Catálogo 20 aviso:", e);
    } finally {
      if (loadEl) loadEl.classList.add("hidden");
      window.LoadingScreen?.finish();
    }
  }

  // ---------- JOGADOR (VESTIR QUALQUER PERSONAGEM COM TECLA E) ----------
  function setPlayerCharacter(modelKey, tintHex, height, displayName, volX = 1.0, volZ = 1.0, tintStrength = 0.34) {
    if (!player.group) {
      player.group = new THREE.Group();
      player.group.position.copy(player.pos);
      scene.add(player.group);
    }
    if (player.model) {
      player.group.remove(player.model);
      player.model = null;
    }
    const inst = instantiateCharacter(modelKey, tintHex, height || 1.82, volX, volZ, tintStrength);
    player.model = inst.root;
    player.mixer = inst.mixer;
    player.actions = inst.actions;
    player.activeAction = inst.activeAction;
    player.armatureNode = inst.armatureNode;
    player.facingOffset = inst.facingOffset;
    player.rig = inst.rig;
    if (player.actions && player.actions["idle"]) {
      if (player.activeAction && player.activeAction !== player.actions["idle"]) player.activeAction.stop();
      player.activeAction = player.actions["idle"];
      player.activeAction.reset().play();
      player.activeAction.timeScale = 1.0;
    } else if (player.activeAction) {
      player.activeAction.timeScale = 0;
    }
    player.loco.yaw = player.yaw;
    player.loco.vx = 0; player.loco.vz = 0; player.loco.speed = 0; player.loco.walkWeight = 0;
    player.group.add(inst.root);

    state.activeCharName = displayName;
    const badge = document.getElementById("sb-player-badge");
    if (badge) badge.textContent = `Jogador: ${displayName}`;
  }

  // ---------- ESCUDO ANTI-CLIPPING DA CÂMARA (3 CAMADAS — IGUAL AO JOGO!) ----------
  const camRaycaster = new THREE.Raycaster();
  const _rayDir = new THREE.Vector3();
  const _rayRight = new THREE.Vector3();
  const _rayUp = new THREE.Vector3();
  const _rayOrigin = new THREE.Vector3();
  const _rayTo = new THREE.Vector3();
  const _worldUp = new THREE.Vector3(0, 1, 0);

  function raySegmentAABB(ox, oy, oz, dx, dy, dz, maxT, b) {
    let tmin = 0.0, tmax = maxT;
    const axes = [[ox, dx, b.minX, b.maxX], [oy, dy, b.minY, b.maxY], [oz, dz, b.minZ, b.maxZ]];
    for (let i = 0; i < 3; i++) {
      const o = axes[i][0], d = axes[i][1], lo = axes[i][2], hi = axes[i][3];
      if (Math.abs(d) < 1e-6) {
        if (o < lo || o > hi) return maxT;
      } else {
        let t1 = (lo - o) / d, t2 = (hi - o) / d;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return maxT;
      }
    }
    return tmin > 0.05 ? tmin : maxT;
  }

  function computeSafeCameraDist(target, desiredPos, minD = 0.72, ignoreVeh = null) {
    _rayDir.subVectors(desiredPos, target);
    const maxDist = _rayDir.length();
    if (maxDist < 0.05) return minD;
    _rayDir.multiplyScalar(1 / maxDist);

    _rayRight.crossVectors(_rayDir, _worldUp);
    if (_rayRight.lengthSq() < 1e-4) _rayRight.set(1, 0, 0);
    else _rayRight.normalize();
    _rayUp.crossVectors(_rayRight, _rayDir).normalize();

    let bestDist = maxDist;
    const whiskerOffsets = [[0, 0], [0.26, 0], [-0.26, 0], [0, 0.22], [0, -0.22]];
    for (let i = 0; i < whiskerOffsets.length; i++) {
      const ox = whiskerOffsets[i][0], oy = whiskerOffsets[i][1];
      _rayOrigin.copy(target).addScaledVector(_rayRight, ox).addScaledVector(_rayUp, oy);
      _rayTo.copy(desiredPos).addScaledVector(_rayRight, ox).addScaledVector(_rayUp, oy);
      const segDir = _rayTo.sub(_rayOrigin);
      const segLen = segDir.length();
      if (segLen < 0.05) continue;
      segDir.multiplyScalar(1 / segLen);
      camRaycaster.set(_rayOrigin, segDir);
      camRaycaster.near = 0.08;
      camRaycaster.far = segLen;
      const hits = camRaycaster.intersectObjects(cameraWallMeshes, false);
      if (hits.length > 0) bestDist = Math.min(bestDist, Math.max(minD, hits[0].distance - 0.36));
    }

    const pad = 0.36;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const hitT = raySegmentAABB(target.x, target.y, target.z, _rayDir.x, _rayDir.y, _rayDir.z, bestDist, {
        minX: c.minX - pad, maxX: c.maxX + pad, minY: c.minY - 0.2, maxY: c.maxY + 0.2, minZ: c.minZ - pad, maxZ: c.maxZ + pad
      });
      if (hitT < bestDist) bestDist = Math.max(minD, hitT - 0.14);
    }

    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (v === ignoreVeh) continue;
      const vr = (v.radius || 1.6) + 0.25;
      const hitT = raySegmentAABB(target.x, target.y, target.z, _rayDir.x, _rayDir.y, _rayDir.z, bestDist, {
        minX: v.pos.x - vr, maxX: v.pos.x + vr, minY: v.pos.y - 0.1, maxY: v.pos.y + 1.9, minZ: v.pos.z - vr, maxZ: v.pos.z + vr
      });
      if (hitT < bestDist) bestDist = Math.max(minD, hitT - 0.14);
    }
    return bestDist;
  }

  // ---------- FÍSICA JOGADOR & VEÍCULOS ----------
  function resolveCollisions(pos, radius) {
    if (pos.x <= 130) {
      pos.x = Math.max(-92, Math.min(92, pos.x));
      pos.z = Math.max(-64, Math.min(98, pos.z));
    } else {
      const zSpine = Math.max(OVAL.cz - OVAL.halfS, Math.min(OVAL.cz + OVAL.halfS, pos.z));
      const dx = pos.x - OVAL.cx, dz = pos.z - zSpine;
      const dist = Math.hypot(dx, dz) || 1;
      const maxR = OVAL.rad + OVAL.halfW - 0.55;
      if (dist > maxR) {
        pos.x = OVAL.cx + (dx / dist) * maxR;
        pos.z = zSpine + (dz / dist) * maxR;
      }
    }
    for (const c of colliders) {
      if (pos.y + 1.6 < c.minY || pos.y > c.maxY) continue;
      const nearX = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const nearZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - nearX, dz = pos.z - nearZ;
      const d2 = dx * dx + dz * dz;
      if (d2 < radius * radius) {
        const d = Math.sqrt(d2) || 0.0001;
        pos.x += (dx / d) * (radius - d);
        pos.z += (dz / d) * (radius - d);
      }
    }
  }

  function updatePlayerOnFoot(dt, elapsed) {
    const hasWalkClip = !!(player.actions && (player.actions["walk"] || player.actions["01_andar"]));
    const hasFullRig = !!(player.rig && player.rig.hasBones);
    const res = window.PlayerLocomotion.step(player.loco, {
      keys,
      camYaw,
      grounded: player.grounded,
      stamina: 100,
      dt,
      elapsed,
      allowCrouch: true,
      hasSkeletalWalk: hasWalkClip,
      hasFullRig,
      mouseActive: mouseDragging
    });

    player.pos.x += res.dx;
    player.pos.z += res.dz;
    player.yaw = player.loco.yaw;
    if (!mouseDragging) {
      camYaw += player.loco.camAutoYawDelta;
      camIdleTimer += dt;
      if (camIdleTimer >= CAM_MAGNET_DELAY) {
        const targetYaw = player.yaw + Math.PI;
        let diff = targetYaw - camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const pull = 1 - Math.exp(-3.4 * dt);
        camYaw += diff * pull;
        camPitch += (0.18 - camPitch) * pull;
      }
    } else {
      camIdleTimer = 0;
    }

    if (res.jumpImpulse > 0) {
      player.vel.y = res.jumpImpulse;
      player.grounded = false;
    }
    player.vel.y -= 17.5 * dt;
    player.pos.y += player.vel.y * dt;
    const footGy = getSandboxGroundY(player.pos.x, player.pos.z);
    if (player.pos.y <= footGy) {
      player.pos.y = footGy;
      player.vel.y = 0;
      player.grounded = true;
    }
    resolveCollisions(player.pos, 0.42);

    // 1. Repor pose neutra antes do mixer -> 2. Crossfade suave -> 3. Camadas procedurais urbano nos ossos reais!
    if (player.rig) window.PlayerLocomotion.resetRigThree(player.rig);
    if (player.mixer) {
      const m = res.mode;
      const hasMulti = !!(player.actions && (player.actions["idle"] || player.actions["run"]));
      let targetAction = null;
      if (hasMulti) {
        if (m === "jump") targetAction = player.actions["jump"] || player.actions["fall"] || player.actions["walk"];
        else if (m === "land") targetAction = player.actions["land"] || player.actions["idle"] || player.actions["walk"];
        else if (m === "crouch") targetAction = player.actions["crouch"] || player.actions["walk"];
        else if (m === "crouch_idle") targetAction = player.actions["crouch_idle"] || player.actions["idle"];
        else if (m === "sprint") targetAction = player.actions["run"] || player.actions["walk"];
        else if (m === "jog") targetAction = (player.loco.speed > 3.55 && player.actions["run"]) ? player.actions["run"] : (player.actions["walk"] || player.actions["01_andar"]);
        else if (m === "walk" || m === "skid") targetAction = player.actions["walk"] || player.actions["01_andar"];
        else targetAction = player.actions["idle"] || player.activeAction;

        if (targetAction && targetAction !== player.activeAction) {
          const prev = player.activeAction;
          const warp = (prev === player.actions["walk"] && targetAction === player.actions["run"])
                    || (prev === player.actions["run"] && targetAction === player.actions["walk"]);
          const fadeDur = (m === "jump" || m === "land") ? 0.12 : 0.24;
          targetAction.reset();
          targetAction.enabled = true;
          targetAction.setEffectiveWeight(1);
          targetAction.play();
          if (prev) prev.crossFadeTo(targetAction, fadeDur, warp);
          player.activeAction = targetAction;
        }
        if (player.activeAction) {
          if (player.activeAction === player.actions["idle"] || player.activeAction === player.actions["crouch_idle"]) {
            player.activeAction.timeScale = 1.0;
          } else if (player.activeAction === player.actions["run"]) {
            player.activeAction.timeScale = Math.max(0.72, player.loco.speed / 3.9);
          } else {
            player.activeAction.timeScale = res.moving ? Math.max(0.55, player.loco.speed / 1.95) : 0.85;
          }
        }
      } else if (player.activeAction) {
        // Modelo de 1 clip (Emmet): NUNCA congela a meio do passo! Mantém ritmo suave enquanto walkWeight funde para o idle!
        player.activeAction.timeScale = player.loco.animSpeed;
      }
      player.mixer.update(dt);
    }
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
    if (player.group) {
      player.group.position.copy(player.pos);
      player.group.rotation.y = player.yaw;
    }

    // Câmara 3.ª Pessoa urbano (com micro-lag de peso orgânico + Escudo Anti-Clipping imediato!)
    camera.fov += ((res.sprinting ? 66 : 60) - camera.fov) * dt * 5.2;
    camera.updateProjectionMatrix();
    const target = new THREE.Vector3(
      player.pos.x + player.loco.camTargetOffX,
      player.pos.y + (1.50 - player.loco.crouchAmt * 0.34) + player.loco.camTargetOffY,
      player.pos.z + player.loco.camTargetOffZ
    );
    const effDist = camDist + player.loco.camDistExtra;
    const desiredPos = new THREE.Vector3(
      target.x + Math.sin(camYaw) * Math.cos(camPitch) * effDist,
      target.y + Math.sin(camPitch) * effDist,
      target.z + Math.cos(camYaw) * Math.cos(camPitch) * effDist
    );
    const safeDist = computeSafeCameraDist(target, desiredPos, 0.72, null);
    if (safeDist < smoothCamDist) smoothCamDist = safeDist;
    else smoothCamDist += (safeDist - smoothCamDist) * Math.min(1, dt * 6.5);

    const dir = desiredPos.sub(target).normalize();
    camera.position.copy(target).addScaledVector(dir, smoothCamDist);
    camera.position.y = Math.max(0.35, camera.position.y);
    camera.lookAt(target);
  }

  function getSandboxGroundY(x, z) {
    const BASE_Y = 0.045;
    const smooth01 = (t) => {
      const c = t < 0 ? 0 : (t > 1 ? 1 : t);
      return c * c * (3 - 2 * c);
    };
    const roadMask = (distFromCenter, halfW = 6.7, fade = 1.3) => {
      const a = Math.abs(distFromCenter);
      if (a >= halfW) return 0;
      if (a <= halfW - fade) return 1;
      return smooth01((halfW - a) / fade);
    };

    let h = 0;

    // 1. RETA ESTE (x ~ 85): Altos & Baixos — 6 lombas de suspensão + 3 grandes colinas (1.55m)!
    const mEast = roadMask(x - 85, 6.7, 1.3);
    if (mEast > 0) {
      if (z >= -40 && z <= -10) {
        // 6 lombas sequenciais de 0.38m (comprimento de onda 5m)
        const bump = 0.38 * 0.5 * (1 - Math.cos(2 * Math.PI * (z + 40) / 5.0));
        h = Math.max(h, bump * mEast);
      } else if (z >= -4 && z <= 68) {
        // 3 grandes ondulações / montanha-russa de 1.55m (comprimento de onda 24m)
        const hill = 1.55 * 0.5 * (1 - Math.cos(2 * Math.PI * (z + 4) / 24.0));
        h = Math.max(h, hill * mEast);
      }
    }

    // 2. RETA SUL (z ~ 91): Costela de Vaca alternada Esq/Dir + Rampa Mesa (2.1m) + Salto Livre (1.75m)!
    const mSouth = roadMask(z - 91, 6.7, 1.3);
    if (mSouth > 0) {
      if (x >= 20 && x <= 64) {
        // 3A. Costela de Vaca (lombas alternadas esquerda/direita para articulação independente da suspensão!)
        const sideA = smooth01((91.0 - z) / 1.1) * roadMask(z - 88.2, 3.4, 0.9); // faixa norte da reta sul
        const sideB = smooth01((z - 91.0) / 1.1) * roadMask(z - 93.8, 3.4, 0.9); // faixa sul da reta sul
        let bumpA = 0, bumpB = 0;
        for (let bx = 28; bx <= 60; bx += 8) {
          const dA = Math.abs(x - bx);
          if (dA < 2.4) bumpA = Math.max(bumpA, 0.34 * 0.5 * (1 + Math.cos(Math.PI * dA / 2.4)));
        }
        for (let bx = 24; bx <= 56; bx += 8) {
          const dB = Math.abs(x - bx);
          if (dB < 2.4) bumpB = Math.max(bumpB, 0.34 * 0.5 * (1 + Math.cos(Math.PI * dB / 2.4)));
        }
        h = Math.max(h, Math.max(bumpA * sideA, bumpB * sideB) * mSouth);
      } else if (x >= -26 && x <= 12) {
        // 3B. Rampa Mesa (2.10m) — sobe suave, mesa plana 12m, desce suave
        let ramp = 0;
        if (x >= 0) ramp = 2.10 * smooth01((12 - x) / 12);
        else if (x >= -12) ramp = 2.10;
        else ramp = 2.10 * smooth01((x + 26) / 14);
        h = Math.max(h, ramp * mSouth);
      } else if (x >= -58 && x <= -36) {
        // 3C. Rampa de Salto Livre (1.75m) — rampa progressiva + queda rápida para aterragem!
        let jump = 0;
        if (x >= -50) {
          const u = (-36 - x) / 14;
          jump = 1.75 * Math.pow(Math.max(0, Math.min(1, u)), 1.35);
        } else {
          jump = 1.75 * smooth01((x + 58) / 8);
        }
        h = Math.max(h, jump * mSouth);
      }
    }

    // 3. ZONA 6 · SUPER-OVAL DE ALTA VELOCIDADE (Curvas Inclinadas até 4.8m — 0° nas retas, ~11°–15° nas curvas!)
    if (x > OVAL.cx - 108 && x < OVAL.cx + 108 && z > OVAL.cz - 185 && z < OVAL.cz + 185) {
      const zSpine = Math.max(OVAL.cz - OVAL.halfS, Math.min(OVAL.cz + OVAL.halfS, z));
      const dist = Math.hypot(x - OVAL.cx, z - zSpine);
      const dr = dist - OVAL.rad;
      if (dr > -OVAL.halfW && dr <= OVAL.halfW + 3.0) {
        const absZOff = Math.abs(z - OVAL.cz);
        const bankBlend = smooth01((absZOff - (OVAL.halfS - 18)) / 36);
        if (bankBlend > 0) {
          const u = Math.max(0, Math.min(1, (dr + OVAL.halfW) / (OVAL.halfW * 2)));
          h = Math.max(h, OVAL.bankH * bankBlend * Math.pow(u, 1.28));
        }
      }
    }

    return BASE_Y + h;
  }

  // Contenção contínua e suave no muro exterior 360° do Super-Oval (desliza com faíscas sem prender o carro!)
  function resolveOvalWallConstraint(v) {
    if (v.pos.x <= 130) {
      v.pos.x = Math.max(-91.5, Math.min(91.5, v.pos.x));
      v.pos.z = Math.max(-63.5, Math.min(97.5, v.pos.z));
      return;
    }
    const zSpine = Math.max(OVAL.cz - OVAL.halfS, Math.min(OVAL.cz + OVAL.halfS, v.pos.z));
    const dx = v.pos.x - OVAL.cx;
    const dz = v.pos.z - zSpine;
    const dist = Math.hypot(dx, dz) || 1;
    const maxR = OVAL.rad + OVAL.halfW - 1.15;
    if (dist > maxR) {
      const nx = dx / dist;
      const nz = dz / dist;
      v.pos.x = OVAL.cx + nx * maxR;
      v.pos.z = zSpine + nz * maxR;
      const vOut = (v.vx || 0) * nx + (v.vz || 0) * nz;
      if (vOut > 0) {
        // Anula só a componente perpendicular ao muro e preserva 93% da velocidade tangencial de corrida!
        v.vx = (v.vx - nx * vOut * 1.12) * 0.96;
        v.vz = (v.vz - nz * vOut * 1.12) * 0.96;
        v.speed = v.vx * Math.sin(v.yaw) + v.vz * Math.cos(v.yaw);
        if (vOut > 2.2 && sbCarFX) {
          sbCarFX.burstSparks(v.pos.x + nx * 0.9, v.pos.y + 0.65, v.pos.z + nz * 0.9, -nx, -nz, 8);
        }
      }
    }
  }

  function queryCollidersNear(x, z, r) {
    const out = [];
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (x + r >= c.minX && x - r <= c.maxX && z + r >= c.minZ && z - r <= c.maxZ) out.push(c);
    }
    return out;
  }

  function notifySandbox(msg) {
    sbDamageNotice = msg;
    sbDamageNoticeTimer = 3.2;
  }

  function updateSandboxSpeedoHUD(v) {
    const kmh = Math.round(Math.hypot(v.vx || 0, v.vz || 0) * 3.8);
    const sv = document.getElementById("sb-speedo-val");
    if (sv) sv.textContent = `${kmh} km/h`;
    const sg = document.getElementById("sb-speedo-gear");
    if (sg) {
      if (v.health <= 0.5) { sg.textContent = "X"; sg.style.background = "#ef4444"; sg.style.color = "#fff"; sg.style.transform = "scale(1)"; }
      else if (v.speed < -0.5) { sg.textContent = "R"; sg.style.background = "#f97316"; sg.style.color = "#06070b"; sg.style.transform = "scale(1)"; }
      else {
        sg.textContent = String((v.gear || 0) + 1);
        const shiftFlash = (v.shiftTimer || 0) > 0.04;
        sg.style.background = shiftFlash ? "#ffffff" : "#f2b705";
        sg.style.color = "#06070b";
        sg.style.transform = shiftFlash ? "scale(1.18)" : "scale(1)";
      }
    }
    const hp = Math.round(v.health !== undefined ? v.health : 100);
    const fill = document.getElementById("sb-speedo-dmg-fill");
    const txt = document.getElementById("sb-speedo-dmg-txt");
    if (fill) {
      fill.style.width = `${hp}%`;
      fill.style.backgroundColor = hp > 60 ? "#2ed573" : (hp > 30 ? "#f59e0b" : "#ef4444");
    }
    if (txt) {
      txt.textContent = hp <= 0 ? "AVARIADO" : `${hp}%`;
      txt.style.color = hp <= 30 ? "#fca5a5" : "#cbd5e1";
    }
  }

  function isHumanSpotClear(x, z, ignoreVeh = null) {
    const radius = 0.44;
    if (x <= 130) {
      if (x < -91 || x > 91 || z < -63 || z > 97) return false;
    } else {
      const zSpine = Math.max(OVAL.cz - OVAL.halfS, Math.min(OVAL.cz + OVAL.halfS, z));
      const dist = Math.hypot(x - OVAL.cx, z - zSpine);
      if (dist > OVAL.rad + OVAL.halfW - 0.5) return false;
    }
    for (const c of colliders) {
      if (c.maxY <= 0.35 || c.minY > 1.85) continue;
      if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) return false;
    }
    for (const v of vehicles) {
      if (v === ignoreVeh) continue;
      const halfW = (v.halfW || 1.02) + radius;
      const halfL = (v.halfL || 2.15) + radius;
      const dx = x - v.pos.x, dz = z - v.pos.z;
      const s = Math.sin(-v.yaw), c = Math.cos(-v.yaw);
      const localX = dx * c - dz * s;
      const localZ = dx * s + dz * c;
      if (Math.abs(localX) < halfW && Math.abs(localZ) < halfL) return false;
    }
    return true;
  }

  function updateVehicleLights(v, active) {
    if (!v || !v.lights) return;
    const isNight = LIGHT_MODES[state.lightIdx].id === "night";
    const bothBroken = v.headBrokenL && v.headBrokenR;
    const on = active && isNight && !bothBroken && v.health > 0.5;
    const L = v.lights;
    L.hlMat.color.setHex((active && !bothBroken) ? (isNight ? 0xfff4d8 : 0xede2c4) : 0x706650);
    L.beamMat.opacity = on ? 0.24 : ((active && !bothBroken) ? 0.04 : 0.0);
    L.haloMat.opacity = on ? 0.34 : ((active && !bothBroken) ? 0.08 : 0.0);
    L.poolMat.opacity = on ? 0.22 : 0.0;
    L.tlMat.color.setHex(v.braking ? 0xff2a3c : (active ? 0xb81e28 : 0x420b10));
  }

  function updateDriving(dt, elapsed) {
    const v = state.drivingVehicle;
    if (!v) return;
    if (!state.vehicleMount) state.vehicleMount = { phase: "driving", t: 1, approachTime: 0, side: 1, vehicle: v, steer: 0 };
    const vm = state.vehicleMount;
    const spec = window.PlayerLocomotion.getVehicleSeatSpec(v);
    const side = (vm.side === -1) ? -1 : 1;
    let throttle = 0, brake = 0, steer = 0, handbrake = false;

    if (vm.phase === "approach") {
      v.vx *= Math.pow(0.15, dt); v.vz *= Math.pow(0.15, dt); v.speed *= Math.pow(0.15, dt);
      v.braking = false;
      vm.approachTime = (vm.approachTime || 0) + dt;
      const doorPt = window.PlayerLocomotion.vehicleLocalToWorld(v, spec.doorX * side, 0, spec.doorZ);
      const dx = doorPt.x - player.pos.x, dz = doorPt.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.36 || vm.approachTime > 1.25) {
        vm.phase = "entering";
        vm.t = 0;
        if (window.AudioEngine?.playCarDoor) window.AudioEngine.playCarDoor();
      } else {
        const stepDist = Math.min(dist, 3.8 * dt);
        player.pos.x += (dx / dist) * stepDist;
        player.pos.z += (dz / dist) * stepDist;
        resolveCollisions(player.pos, 0.42);
        const relX = player.pos.x - v.pos.x, relZ = player.pos.z - v.pos.z;
        const cY = Math.cos(-v.yaw), sY = Math.sin(-v.yaw);
        const lx = relX * cY - relZ * sY, lz = relX * sY + relZ * cY;
        const hw = (v.halfW || 1.0) + 0.16, hl = (v.halfL || 2.15) + 0.12;
        if (Math.abs(lx) < hw && Math.abs(lz) < hl) {
          const pushed = window.PlayerLocomotion.vehicleLocalToWorld(v, side * hw, 0, lz);
          player.pos.x = pushed.x; player.pos.z = pushed.z;
        }
        player.pos.y = getSandboxGroundY(player.pos.x, player.pos.z);
        player.yaw = Math.atan2(dx, dz);
        if (player.rig) window.PlayerLocomotion.resetRigThree(player.rig);
        if (player.mixer) {
          if (player.activeAction) player.activeAction.timeScale = 1.2;
          player.mixer.update(dt);
        }
        if (player.armatureNode) { player.armatureNode.position.x = 0; player.armatureNode.position.z = 0; }
        if (player.model) { player.model.position.set(0, 0, 0); player.model.rotation.set(0, 0, 0); player.model.scale.set(1, 1, 1); }
        if (player.group) { player.group.visible = true; player.group.position.copy(player.pos); player.group.rotation.y = player.yaw; }
      }
      updateVehicleLights(v, false);
      if (window.AudioEngine) window.AudioEngine.updateVehicleSound(null, null);
    } else {
      if (vm.phase === "entering") {
        vm.t = Math.min(1, vm.t + dt / spec.enterDur);
        v.vx *= Math.pow(0.15, dt); v.vz *= Math.pow(0.15, dt); v.speed *= Math.pow(0.15, dt);
        v.braking = false;
        if (vm.t >= 1) vm.phase = "driving";
      } else if (vm.phase === "exiting") {
        vm.t = Math.min(1, vm.t + dt / spec.exitDur);
        v.vx *= Math.pow(0.08, dt); v.vz *= Math.pow(0.08, dt); v.speed *= Math.pow(0.08, dt);
        v.braking = false;
      } else {
        throttle = (keys["KeyW"] || keys["ArrowUp"]) ? 1 : 0;
        brake = (keys["KeyS"] || keys["ArrowDown"]) ? 1 : 0;
        steer = (keys["KeyA"] || keys["ArrowLeft"] ? 1 : 0) - (keys["KeyD"] || keys["ArrowRight"] ? 1 : 0);
        handbrake = !!keys["Space"];
        v.steer = steer;
      }

      if (vm.phase === "driving") {
        const res = window.CarPhysicsFX.stepDrivenCar(
          v,
          { throttle, brake, steer, handbrake },
          dt,
          sbCarFX,
          getSandboxGroundY,
          elapsed
        );
        v.braking = res.brakingNow || handbrake;
        window.CarPhysicsFX.resolveCarWorldCollisions(v, queryCollidersNear, sbCarFX, notifySandbox);
        window.CarPhysicsFX.resolveCarVsCarCollisions(v, vehicles, sbCarFX, notifySandbox);
        // Manter dentro do perímetro da Arena Sandbox OU do muro exterior 360° do Super-Oval!
        resolveOvalWallConstraint(v);

        // Telemetria ao vivo de Velocidade Máxima & Cronómetro de Volta no Super-Oval (Zona 6)
        if (v.pos.x > 130) {
          const curKmh = Math.round(Math.hypot(v.vx || 0, v.vz || 0) * 3.8);
          if (curKmh > ovalLapState.maxKmh) ovalLapState.maxKmh = curKmh;
          if (v.pos.x > OVAL.cx + 20) ovalLapState.passedHalf = true;
          // Cruzamento da Meta na Reta Oeste (x < 215, sentido Norte z <= cz)
          if (v.pos.x < OVAL.cx - 35 && ovalLapState.prevZ > OVAL.cz && v.pos.z <= OVAL.cz) {
            const nowSec = performance.now() * 0.001;
            if (ovalLapState.passedHalf && ovalLapState.lapStartTs > 0) {
              const lapSec = nowSec - ovalLapState.lapStartTs;
              if (lapSec > 8) {
                ovalLapState.laps++;
                ovalLapState.lastLapSec = lapSec;
                if (!ovalLapState.bestLapSec || lapSec < ovalLapState.bestLapSec) ovalLapState.bestLapSec = lapSec;
                notifySandbox(`🏁 Volta ${ovalLapState.laps}: ${lapSec.toFixed(1)}s · Máx ${ovalLapState.maxKmh} km/h!`);
              }
            }
            ovalLapState.lapStartTs = nowSec;
            ovalLapState.passedHalf = false;
          }
          ovalLapState.prevZ = v.pos.z;
        }
      }

      vm.steer += (steer - vm.steer) * Math.min(1, dt * 10);
      const vState = { phase: vm.phase, t: vm.t, kind: v.kind, vehicle: v, side, steer: vm.steer, speed: v.speed };
      const mountPose = window.PlayerLocomotion.computeVehicleMountPose(vState);

      v.group.rotation.y = v.yaw;
      if (vm.phase !== "driving") {
        v.roll = 0;
        v.pitch *= Math.max(0, 1 - dt * 8);
        v.heave = (v.heave || 0) * Math.max(0, 1 - dt * 10);
        v.bodyHolder.rotation.z = 0;
        v.bodyHolder.rotation.x = v.pitch;
        v.bodyHolder.position.y = v.heave;
      }

      const wPos = window.PlayerLocomotion.vehicleLocalToWorld(v, mountPose.localX, mountPose.localY + (v.heave || 0) * 0.5, mountPose.localZ);
      player.pos.set(wPos.x, wPos.y, wPos.z);
      player.yaw = v.yaw + mountPose.localYaw;
      if (player.rig) {
        window.PlayerLocomotion.applyVehiclePoseThree(player.rig, vState, THREE);
      }
      if (player.armatureNode) { player.armatureNode.position.x = 0; player.armatureNode.position.z = 0; }
      if (player.model) {
        player.model.position.set(0, 0, 0);
        // Condutor sentado acompanha apenas o pitch de aceleração/travagem (zero inclinação lateral!)
        if (vm.phase === "driving") {
          player.model.rotation.set((v.pitch || 0) * 0.35, 0, 0);
        } else {
          player.model.rotation.set(0, 0, 0);
        }
        player.model.scale.set(1, 1, 1);
      }
      if (player.group) {
        player.group.visible = true;
        player.group.position.set(wPos.x, wPos.y, wPos.z);
        player.group.rotation.y = player.yaw;
        // GARANTIA ABSOLUTA: cabeça do personagem NUNCA sai acima do tejadilho do carro!
        window.PlayerLocomotion.enforceHeadInsideCabinThree(player.group, player.rig, v, THREE, mountPose.insideWeight);
      }
      updateVehicleLights(v, vm.phase === "driving" || (vm.phase === "entering" && vm.t > 0.65));
      if (window.AudioEngine) {
        if (vm.phase === "driving") {
          window.AudioEngine.updateVehicleSound(v.speed, {
            rpm: v.rpm,
            skid: v.skid,
            health: v.health,
            sputter: v.sputterActive,
            gear: v.gear,
            shifting: !!v.shifting,
            throttle: v.throttle || 0,
            downshiftBlip: (v.downshiftBlipTimer || 0) > 0
          });
        } else {
          window.AudioEngine.updateVehicleSound(null, null);
        }
      }

      if (vm.phase === "exiting" && vm.t >= 1) {
        const exitPt = window.PlayerLocomotion.vehicleLocalToWorld(v, (spec.doorX + 0.28) * side, 0, spec.doorZ);
        player.pos.set(exitPt.x, getSandboxGroundY(exitPt.x, exitPt.z), exitPt.z);
        resolveCollisions(player.pos, 0.44);
        player.yaw = v.yaw - Math.PI * 0.5 * side;
        player.loco.yaw = player.yaw;
        if (player.rig) window.PlayerLocomotion.resetRigThree(player.rig);
        if (player.model) { player.model.position.set(0, 0, 0); player.model.rotation.set(0, 0, 0); player.model.scale.set(1, 1, 1); }
        if (player.group) { player.group.visible = true; player.group.position.copy(player.pos); player.group.rotation.y = player.yaw; }
        camYaw = player.yaw + Math.PI;
        camIdleTimer = 0;
        updateVehicleLights(v, false);
        state.drivingVehicle = null;
        state.vehicleMount = null;
        if (carHeadlight) carHeadlight.intensity = 0;
        camera.fov = 60; camera.updateProjectionMatrix();
        document.getElementById("sb-speedo")?.classList.remove("visible");
        return;
      }
    }

    updateSandboxSpeedoHUD(v);

    if (carHeadlight) {
      const isNight = LIGHT_MODES[state.lightIdx].id === "night";
      const isDriven = !vm || vm.phase === "driving";
      const bothBroken = v.headBrokenL && v.headBrokenR;
      carHeadlight.intensity = (isNight && isDriven && !bothBroken && v.health > 0.5) ? 2.0 : 0;
      const fDist = (v.halfL || 2.1) + 0.05;
      carHeadlight.position.set(v.pos.x + Math.sin(v.yaw) * fDist, v.pos.y + 0.88, v.pos.z + Math.cos(v.yaw) * fDist);
      carHeadlight.target.position.set(v.pos.x + Math.sin(v.yaw) * 19, Math.max(0.05, v.pos.y - v.pitch * 9), v.pos.z + Math.cos(v.yaw) * 19);
      carHeadlight.target.updateMatrixWorld();
    }

    if (!state.freeCam) {
      if (!mouseDragging) {
        carCamIdleTimer += dt;
        if (carCamIdleTimer >= CAR_CAM_MAGNET_DELAY) {
          let diff = -carCamYawOff;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const pull = 1 - Math.exp(-11.0 * dt);
          carCamYawOff += diff * pull;
          carCamPitch += (0.22 - carCamPitch) * pull;
        }
      } else {
        carCamIdleTimer = 0;
      }

      const orbitYaw = v.yaw + Math.PI + carCamYawOff;
      const shake = sbCarFX ? sbCarFX.getShakeOffset(elapsed) : { x: 0, y: 0, z: 0 };
      const target = new THREE.Vector3(v.pos.x + shake.x, v.pos.y + 1.38 + shake.y, v.pos.z + shake.z);
      const desiredPos = new THREE.Vector3(
        target.x + Math.sin(orbitYaw) * Math.cos(carCamPitch) * carCamDist,
        target.y + Math.sin(carCamPitch) * carCamDist,
        target.z + Math.cos(orbitYaw) * Math.cos(carCamPitch) * carCamDist
      );
      const safeDist = computeSafeCameraDist(target, desiredPos, 1.8, v);
      if (safeDist < smoothCarCamDist) smoothCarCamDist = safeDist;
      else smoothCarCamDist += (safeDist - smoothCarCamDist) * Math.min(1, dt * 6.5);
      const dir = desiredPos.sub(target).normalize();
      camera.position.copy(target).addScaledVector(dir, smoothCarCamDist);
      camera.position.y = Math.max(0.55, camera.position.y);
      const lookAhead = Math.max(0, Math.cos(carCamYawOff)) * 2.2;
      camera.lookAt(v.pos.x + Math.sin(v.yaw) * lookAhead, v.pos.y + 1.15, v.pos.z + Math.cos(v.yaw) * lookAhead);
      camera.fov = 60 + Math.min(14, Math.hypot(v.vx || 0, v.vz || 0) * 0.52);
      camera.updateProjectionMatrix();
    }
  }

  function updateFreeCam(dt) {
    const fwd = new THREE.Vector3(-Math.sin(camYaw) * Math.cos(camPitch), -Math.sin(camPitch), -Math.cos(camYaw) * Math.cos(camPitch));
    const rgt = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
    const spd = (keys["ShiftLeft"] || keys["ShiftRight"]) ? 28 : 13;
    if (keys["KeyW"] || keys["ArrowUp"]) freeCamPos.addScaledVector(fwd, spd * dt);
    if (keys["KeyS"] || keys["ArrowDown"]) freeCamPos.addScaledVector(fwd, -spd * dt);
    if (keys["KeyD"] || keys["ArrowRight"]) freeCamPos.addScaledVector(rgt, spd * dt);
    if (keys["KeyA"] || keys["ArrowLeft"]) freeCamPos.addScaledVector(rgt, -spd * dt);
    if (keys["Space"] || keys["KeyQ"]) freeCamPos.y += spd * 0.65 * dt;
    if (keys["ControlLeft"] || keys["KeyZ"]) freeCamPos.y = Math.max(0.6, freeCamPos.y - spd * 0.65 * dt);
    camera.position.copy(freeCamPos);
    camera.lookAt(freeCamPos.clone().add(fwd));
  }

  // ---------- INTERAÇÕES [E], [F], ZONAS & CONTROLOS ----------
  function teleportZone(zoneId) {
    const z = ZONES[zoneId];
    if (!z) return;

    // Se já estiveres a conduzir QUALQUER carro e carregares em [6] Oval Velocidade (ou [5] Pista),
    // teleporta o teu próprio carro diretamente para a linha de partida para testares a sua velocidade!
    if (state.drivingVehicle && (zoneId === "oval" || zoneId === "track")) {
      const v = state.drivingVehicle;
      const startX = zoneId === "oval" ? (OVAL.cx - OVAL.rad) : -72;
      const startZ = zoneId === "oval" ? (OVAL.cz + 6) : -57;
      const startYaw = zoneId === "oval" ? Math.PI : Math.PI / 2;
      const gy = getSandboxGroundY(startX, startZ);
      v.pos.set(startX, gy, startZ);
      v.vx = 0; v.vy = 0; v.vz = 0; v.speed = 0; v.angVelY = 0;
      v.yaw = startYaw; v.gear = 0; v.rpm = 0.16; v.airborne = false;
      v.groundPitch = 0; v.groundRoll = 0; v.pitch = 0; v.heave = 0;
      v.group.rotation.y = startYaw;
      carCamYawOff = 0;
      if (zoneId === "oval") {
        ovalLapState.maxKmh = 0;
        ovalLapState.lapStartTs = 0;
        ovalLapState.passedHalf = false;
        ovalLapState.prevZ = startZ;
      }
      document.querySelectorAll("[data-zone]").forEach(b => b.classList.toggle("active", b.dataset.zone === zoneId));
      document.getElementById("sb-ins-tag").textContent = "TELEPORTE COM VEÍCULO";
      document.getElementById("sb-ins-name").textContent = z.label;
      document.getElementById("sb-ins-meta").textContent = `${v.name} pronto na linha de partida! Segura [W] a fundo para testar velocidade máxima!`;
      return;
    }

    if (state.drivingVehicle) {
      updateVehicleLights(state.drivingVehicle, false);
      state.drivingVehicle.speed = 0;
      state.drivingVehicle = null;
      state.vehicleMount = null;
      if (carHeadlight) carHeadlight.intensity = 0;
      if (player.group) player.group.visible = true;
      if (window.AudioEngine) window.AudioEngine.updateVehicleSound(null, null);
      camera.fov = 60; camera.updateProjectionMatrix();
      document.getElementById("sb-speedo")?.classList.remove("visible");
    }
    if (zoneId === "oval") {
      ovalLapState.maxKmh = 0;
      ovalLapState.lapStartTs = 0;
      ovalLapState.passedHalf = false;
      ovalLapState.prevZ = z.z;
    }
    player.pos.set(z.x, z.y, z.z);
    player.vel.set(0, 0, 0);
    player.yaw = z.yaw;
    player.loco.yaw = z.yaw;
    player.loco.vx = 0; player.loco.vz = 0; player.loco.speed = 0;
    camYaw = z.camYaw;
    camPitch = 0.16;
    freeCamPos.set(z.x, 12, z.z + 10);
    document.querySelectorAll("[data-zone]").forEach(b => b.classList.toggle("active", b.dataset.zone === zoneId));
    document.getElementById("sb-ins-tag").textContent = "TELEPORTE DE ZONA";
    document.getElementById("sb-ins-name").textContent = z.label;
  }

  function toggleVehicleF() {
    if (state.vehicleMount && (state.vehicleMount.phase === "approach" || state.vehicleMount.phase === "entering" || state.vehicleMount.phase === "exiting")) return;
    if (state.drivingVehicle) {
      const v = state.drivingVehicle;
      const pick = window.PlayerLocomotion.pickClearVehicleSide(v, player.pos, isHumanSpotClear, true);
      if (!pick.ok) {
        const pr = document.getElementById("sb-prompt");
        if (pr) { pr.textContent = "Saída bloqueada por obstáculos! Afasta o carro."; pr.classList.add("visible"); }
        return;
      }
      v.speed *= 0.25; v.vx *= 0.25; v.vz *= 0.25;
      state.vehicleMount = { phase: "exiting", t: 0, approachTime: 0, side: pick.side, vehicle: v, steer: 0 };
      if (player.group) player.group.visible = true;
      if (window.AudioEngine?.playCarDoor) window.AudioEngine.playCarDoor();
      return;
    }
    let nearest = null, bestD = 4.6;
    for (const v of vehicles) {
      const d = Math.hypot(v.pos.x - player.pos.x, v.pos.z - player.pos.z);
      if (d < bestD) { bestD = d; nearest = v; }
    }
    if (nearest) {
      const pick = window.PlayerLocomotion.pickClearVehicleSide(nearest, player.pos, isHumanSpotClear, false);
      if (!pick.ok) {
        const pr = document.getElementById("sb-prompt");
        if (pr) { pr.textContent = "Entrada bloqueada por obstáculos! Aproxima-te pelo outro lado."; pr.classList.add("visible"); }
        return;
      }
      const distToDoor = Math.hypot(pick.doorWorld.x - player.pos.x, pick.doorWorld.z - player.pos.z);
      state.drivingVehicle = nearest;
      carCamYawOff = 0;
      carCamPitch = 0.22;
      carCamDist = 7.4;
      carCamIdleTimer = 0;
      state.vehicleMount = {
        phase: distToDoor > 0.45 ? "approach" : "entering",
        t: 0,
        approachTime: 0,
        side: pick.side,
        vehicle: nearest,
        steer: 0
      };
      if (player.group) player.group.visible = true;
      document.getElementById("sb-speedo")?.classList.add("visible");
      document.getElementById("sb-speedo-veh").textContent = nearest.name;
      updateSandboxSpeedoHUD(nearest);
      if (window.AudioEngine) {
        window.AudioEngine.ensureInit();
        if (distToDoor <= 0.45 && window.AudioEngine.playCarDoor) window.AudioEngine.playCarDoor();
      }
    }
  }

  function handleInteractE() {
    if (state.drivingVehicle) return;
    const p = player.pos;
    // 1. Verificar personagem mais próximo para vestir/usar!
    let bestC = null, bestCD = 3.2;
    for (const c of displayChars) {
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < bestCD) { bestCD = d; bestC = c; }
    }
    if (bestC) {
      setPlayerCharacter(bestC.modelKey, bestC.tintHex, bestC.height, bestC.name, bestC.volX || 1.0, bestC.volZ || 1.0, bestC.tintStrength || 0.34);
      document.getElementById("sb-ins-tag").textContent = "PERSONAGEM EQUIPADO!";
      document.getElementById("sb-ins-name").textContent = bestC.name;
      document.getElementById("sb-ins-meta").textContent = `Agora estás a jogar com ${bestC.name} (${bestC.sub}). Testa andar (WASD), correr (Shift) e saltar (Espaço)!`;
      return;
    }
    // 2. Portão automático de garagem (x=-25, z=53)
    if (Math.hypot(p.x - (-25), p.z - 53) < 5.0) {
      state.garageOpen = !state.garageOpen;
      if (window.AudioEngine) window.AudioEngine.playGarageServo();
      return;
    }
    // 3. Piano vertical (x=-16, z=14)
    if (Math.hypot(p.x - (-16), p.z - 14) < 3.5) {
      if (window.AudioEngine) {
        window.AudioEngine.ensureInit();
        window.AudioEngine.playVoiceBlip(261.6);
        setTimeout(() => window.AudioEngine.playVoiceBlip(329.6), 90);
        setTimeout(() => window.AudioEngine.playVoiceBlip(392.0), 180);
      }
    }
  }

  function applyLightMode(idx) {
    state.lightIdx = idx % LIGHT_MODES.length;
    const m = LIGHT_MODES[state.lightIdx];
    scene.background = new THREE.Color(m.bg);
    scene.fog = new THREE.Fog(m.fog, m.fogNear, m.fogFar);
    hemiLight.color.setHex(m.hemiSky);
    hemiLight.groundColor.setHex(m.hemiGnd);
    hemiLight.intensity = m.hemiInt;
    sunLight.color.setHex(m.sunCol);
    sunLight.intensity = m.sunInt;
    fillLight.intensity = m.fillInt;
    renderer.toneMappingExposure = m.exposure;
    zoneLights.forEach(pl => { pl.intensity = m.id === "night" ? 2.4 : 0.0; });
    emissiveMaterials.forEach(mat => { mat.emissiveIntensity = m.nightEmissive; });
    const btn = document.getElementById("btn-light");
    if (btn) btn.textContent = `Luz: ${m.label} [L]`;
  }

  function cycleAnimMode() {
    state.animIdx = (state.animIdx + 1) % ANIM_MODES.length;
    const mode = ANIM_MODES[state.animIdx];
    displayChars.forEach(entry => applyCharAnimMode(entry, mode.id));
    const btn = document.getElementById("btn-anim");
    if (btn) btn.textContent = `Anim: ${mode.label} [V]`;
  }

  function cycleFilterMode() {
    state.filterIdx = (state.filterIdx + 1) % FILTER_CYCLE.length;
    const fid = FILTER_CYCLE[state.filterIdx];
    const preset = window.FiltersSystem ? window.FiltersSystem.selectPreset(fid, false) : null;
    const btn = document.getElementById("btn-filter");
    if (btn) btn.textContent = `Filtro: ${preset ? preset.name.slice(0, 16) : "Limpo"} [T]`;
  }

  function updateInspectorAndPrompt() {
    const p = player.pos;
    const pr = document.getElementById("sb-prompt");
    if (state.drivingVehicle) {
      const dv = state.drivingVehicle;
      if (dv.pos.x > 130) {
        const curKmh = Math.round(Math.hypot(dv.vx || 0, dv.vz || 0) * 3.8);
        const lapStr = ovalLapState.lastLapSec > 0 ? ` · Última volta: ${ovalLapState.lastLapSec.toFixed(1)}s` : "";
        const bestStr = ovalLapState.bestLapSec > 0 ? ` · Melhor: ${ovalLapState.bestLapSec.toFixed(1)}s` : "";
        document.getElementById("sb-ins-tag").textContent = "ZONA 6 · SUPER-OVAL DE VELOCIDADE";
        document.getElementById("sb-ins-name").textContent = `${dv.name} · Máx ${ovalLapState.maxKmh} km/h`;
        document.getElementById("sb-ins-meta").textContent = `Atual: ${curKmh} km/h · Mudança ${(dv.gear || 0) + 1} · Voltas: ${ovalLapState.laps}${lapStr}${bestStr}`;
      } else if (window.CarPhysicsFX?.getPartsSummary) {
        // Estado de cada peça da carroçaria (amolgadelas e peças que saltaram)
        document.getElementById("sb-ins-tag").textContent = `CARROÇARIA POR PEÇAS · ${Math.round(dv.health ?? 100)}% · ${dv.dentCount || 0} amolgadelas`;
        document.getElementById("sb-ins-name").textContent = dv.name;
        document.getElementById("sb-ins-meta").textContent = window.CarPhysicsFX.getPartsSummary(dv) || "Sem peças destacáveis";
      }
      if (pr) {
        if (sbDamageNoticeTimer > 0 && sbDamageNotice) {
          pr.textContent = sbDamageNotice;
        } else {
          pr.textContent = `[F] Sair de ${dv.name} · [Espaço] Travão de Mão (Drift) · [H] Buzina · [6] Oval Velocidade`;
        }
        pr.classList.add("visible");
      }
      return;
    }

    let promptText = "";
    // Veículo próximo
    for (const v of vehicles) {
      if (Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 4.4) { promptText = `[F] Conduzir ${v.name}`; break; }
    }
    // Personagem próximo
    if (!promptText) {
      for (const c of displayChars) {
        if (Math.hypot(c.x - p.x, c.z - p.z) < 3.1) { promptText = `[E] Jogar com ${c.name}`; break; }
      }
    }
    if (!promptText && Math.hypot(p.x - (-25), p.z - 53) < 4.8) promptText = `[E] ${state.garageOpen ? "Fechar" : "Abrir"} Portão Automático de Garagem`;
    if (!promptText && Math.hypot(p.x - (-16), p.z - 14) < 3.4) promptText = "[E] Testar Som do Piano Vertical";

    if (pr) {
      pr.textContent = promptText;
      pr.classList.toggle("visible", !!promptText);
    }

    // Inspector automático do item mais próximo
    let bestEx = null, bestD = 7.5;
    for (const ex of exhibits) {
      const d = Math.hypot(ex.x - p.x, ex.z - p.z);
      if (d < bestD) { bestD = d; bestEx = ex; }
    }
    if (bestEx) {
      document.getElementById("sb-ins-tag").textContent = bestEx.tag;
      document.getElementById("sb-ins-name").textContent = bestEx.name;
      document.getElementById("sb-ins-meta").textContent = bestEx.meta;
    }
  }

  // ---------- INIT & LOOP ----------
  async function init() {
    window.LoadingScreen?.mount({ totalSteps: 28, subtitle: "Álbum Experimental · Sítio de Testes" });
    let canvas = document.getElementById("game-canvas");
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "default", failIfMajorPerformanceCaveat: false });
    } catch (_) {
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: false });
      } catch (e2) {
        const fresh = document.createElement("canvas");
        fresh.id = "game-canvas";
        fresh.tabIndex = 0;
        if (canvas && canvas.parentNode) canvas.parentNode.replaceChild(fresh, canvas);
        canvas = fresh;
        const glOpts = { antialias: false, alpha: false, depth: true, stencil: false, failIfMajorPerformanceCaveat: false };
        const gl = canvas.getContext("webgl2", glOpts)
          || canvas.getContext("webgl", glOpts)
          || canvas.getContext("experimental-webgl", glOpts)
          || canvas.getContext("webgl")
          || canvas.getContext("experimental-webgl");
        if (!gl) {
          window.LoadingScreen?.finish("Erro WebGL no browser.");
          const el = document.getElementById("sb-loading");
          if (el) { el.textContent = "WebGL bloqueado no browser — ativa «Aceleração Gráfica» em Definições → Sistema e reinicia o browser."; el.classList.remove("hidden"); }
          console.error("Sandbox WebGL init falhou:", e2);
          return;
        }
        renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false });
      }
    }
    const releaseSandboxGL = () => {
      try {
        const gl = renderer?.getContext?.();
        renderer?.dispose?.();
        gl?.getExtension?.("WEBGL_lose_context")?.loseContext?.();
      } catch (_) {}
    };
    window.addEventListener("pagehide", releaseSandboxGL);
    window.addEventListener("beforeunload", releaseSandboxGL);
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      const el = document.getElementById("sb-loading");
      if (el) { el.textContent = "A recuperar WebGL... recarrega [F5] se necessário."; el.classList.remove("hidden"); }
    }, false);
    canvas.addEventListener("webglcontextrestored", () => {
      document.getElementById("sb-loading")?.classList.add("hidden");
      if (renderer && canvas) renderer.setSize(canvas.clientWidth || 800, canvas.clientHeight || 600, false);
    }, false);
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setSize(canvas.clientWidth || 800, canvas.clientHeight || 600, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = false; // Showroom 60 FPS garantido com 23 veículos + 43 personagens + 29 objetos!

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, 4 / 3, 0.15, 520);
    gltfLoader = new THREE.GLTFLoader();
    texLoader = new THREE.TextureLoader();

    hemiLight = new THREE.HemisphereLight(0xdcecff, 0x5c5852, 0.95);
    scene.add(hemiLight);
    sunLight = new THREE.DirectionalLight(0xfff5e4, 1.15);
    sunLight.position.set(55, 85, 40);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.left = -95; sunLight.shadow.camera.right = 95;
    sunLight.shadow.camera.top = 95; sunLight.shadow.camera.bottom = -95;
    scene.add(sunLight);

    fillLight = new THREE.DirectionalLight(0xa8c8ff, 0.42);
    fillLight.position.set(-60, 40, -50);
    scene.add(fillLight);

    carHeadlight = new THREE.SpotLight(0xfff1d0, 0, 48, Math.PI / 2.5, 0.96, 1.35);
    scene.add(carHeadlight); scene.add(carHeadlight.target);

    if (window.FiltersSystem) window.FiltersSystem.selectPreset("clean_raw", false);
    if (window.CarPhysicsFX) sbCarFX = window.CarPhysicsFX.createWorldFX(THREE, scene, getSandboxGroundY);
    if (window.DestructibleProps) {
      sbPropsFX = window.DestructibleProps.createSystem(THREE, scene, getSandboxGroundY, sbCarFX);
      window.__SANDBOX_PROPS_STATS__ = () => sbPropsFX.getStats();
    }

    buildArenaAndTestTrack();
    buildAllObjectsZone();
    buildAllMaterialsZone();
    applyLightMode(0);
    bindInputs(canvas);

    // 1. Carregar primeiro os 4 ficheiros base de personagem + 4 modelos reais de carros!
    const trackGLTF = (url, label) => loadGLTFAsync(url).then(res => { window.LoadingScreen?.step(label); return res; });
    const [emmet, emmetRig, emmetSt, denise, monza, carB, carS, carH] = await Promise.all([
      trackGLTF(BASE_CHAR_DIR + "personagem_m_andar.glb", "Personagem Masculino"),
      trackGLTF(BASE_CHAR_DIR + "personagem_m_rigged.glb", "Rig Masculino"),
      trackGLTF(BASE_CHAR_DIR + "personagem_m_estatico.glb", "Modelo Base"),
      trackGLTF(BASE_CHAR_DIR + "personagem_f_base.glb", "Personagem Feminino"),
      trackGLTF(VEH_BASE + "monza_sle_84.glb", "Monza SL/E 84"),
      trackGLTF(VEH_BASE + "car_blender.glb", "Táxi de Lisboa"),
      trackGLTF(VEH_BASE + "car.gltf", "Sedan Urbano"),
      trackGLTF(VEH_BASE + "car_hatchback.gltf", "Hatchback Cais")
    ]);

    if (emmet) templates.emmet = { scene: emmet.scene, clips: emmet.animations || [] };
    if (emmetRig) templates.emmetRigged = { scene: emmetRig.scene, clips: emmetRig.animations || [] };
    if (emmetSt) templates.emmetStatic = { scene: emmetSt.scene, clips: emmetSt.animations || [] };
    if (denise) templates.denise = { scene: denise.scene, clips: denise.animations || [] };
    if (monza) templates.monza = smoothAndNormalize(monza.scene, 1.4, true, 4.28, Math.PI);
    if (carB) templates.carBlender = smoothAndNormalize(carB.scene, 1.4, true, 4.25, Math.PI);
    if (carS) templates.carSedan = smoothAndNormalize(carS.scene, 1.4, true, 4.20, 0);
    if (carH) templates.carHatch = smoothAndNormalize(carH.scene, 1.4, true, 3.95, 0);

    buildAllVehiclesZone();
    buildBaseCharactersRows();
    setPlayerCharacter("emmet", null, 1.82, "Nero Dancho");

    animate();

    // 2. Carregar em segundo plano os 20 modelos person_00..19.glb do catálogo!
    loadCatalog20Characters();
  }

  function bindInputs(canvas) {
    const syncSize = () => {
      const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", syncSize);
    if (window.ResizeObserver) new ResizeObserver(syncSize).observe(canvas);
    syncSize();

    document.querySelectorAll("[data-zone]").forEach(b => b.addEventListener("click", () => teleportZone(b.dataset.zone)));
    document.getElementById("btn-light")?.addEventListener("click", () => applyLightMode(state.lightIdx + 1));
    document.getElementById("btn-anim")?.addEventListener("click", cycleAnimMode);
    document.getElementById("btn-filter")?.addEventListener("click", cycleFilterMode);
    document.getElementById("btn-cam")?.addEventListener("click", () => {
      state.freeCam = !state.freeCam;
      if (state.freeCam) freeCamPos.set(player.pos.x, player.pos.y + 8, player.pos.z + 10);
      document.getElementById("btn-cam").textContent = `Câmara: ${state.freeCam ? "Livre [C]" : "3.ª Pessoa [C]"}`;
      document.getElementById("btn-cam").classList.toggle("active", state.freeCam);
    });
    document.getElementById("btn-aspect")?.addEventListener("click", () => {
      state.wideMode = !state.wideMode;
      document.getElementById("viewport-4x3")?.classList.toggle("wide-mode", state.wideMode);
      document.getElementById("btn-aspect").textContent = state.wideMode ? "Ecrã Largo" : "4:3 Clássico";
      setTimeout(syncSize, 20);
    });

    window.addEventListener("keydown", e => {
      keys[e.code] = true;
      if (e.code === "KeyF") toggleVehicleF();
      if (e.code === "KeyE") handleInteractE();
      if ((e.code === "KeyX" || (e.code === "ControlLeft" && !state.freeCam)) && !e.repeat && !state.drivingVehicle) {
        window.PlayerLocomotion.toggleCrouch(player.loco);
      }
      if (e.code === "KeyL") applyLightMode(state.lightIdx + 1);
      if (e.code === "KeyV") cycleAnimMode();
      if (e.code === "KeyT") cycleFilterMode();
      if (e.code === "KeyC") document.getElementById("btn-cam")?.click();
      if (e.code === "KeyH" && state.drivingVehicle && window.AudioEngine) window.AudioEngine.playHorn(state.drivingVehicle.kind);
      if (e.code === "Digit0") teleportZone("center");
      if (e.code === "Digit1") teleportZone("vehicles");
      if (e.code === "Digit2") teleportZone("characters");
      if (e.code === "Digit3") teleportZone("objects");
      if (e.code === "Digit4") teleportZone("materials");
      if (e.code === "Digit5") teleportZone("track");
      if (e.code === "Digit6") teleportZone("oval");
    });
    window.addEventListener("keyup", e => { keys[e.code] = false; });

    canvas.addEventListener("mousedown", e => {
      if (e.button === 0 || e.button === 2) {
        mouseDragging = true; lastMouseX = e.clientX; lastMouseY = e.clientY;
        if (state.drivingVehicle && !state.freeCam) carCamIdleTimer = 0;
        else camIdleTimer = 0;
      }
    });
    window.addEventListener("mouseup", () => { mouseDragging = false; });
    window.addEventListener("mousemove", e => {
      if (!mouseDragging) return;
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      lastMouseX = e.clientX; lastMouseY = e.clientY;
      if (state.drivingVehicle && !state.freeCam) {
        carCamYawOff -= dx * 0.0045;
        carCamPitch = Math.max(-0.08, Math.min(0.85, carCamPitch + dy * 0.0035));
        carCamIdleTimer = 0;
      } else {
        camYaw -= dx * 0.0045;
        camPitch = Math.max(-0.22, Math.min(1.1, camPitch + dy * 0.0035));
        camIdleTimer = 0;
      }
    });
    canvas.addEventListener("wheel", e => {
      if (state.drivingVehicle && !state.freeCam) {
        carCamDist = Math.max(3.2, Math.min(12.0, carCamDist + Math.sign(e.deltaY) * 0.5));
        carCamIdleTimer = 0;
      } else {
        camDist = Math.max(2.0, Math.min(12.0, camDist + Math.sign(e.deltaY) * 0.5));
      }
    }, { passive: true });
    canvas.addEventListener("contextmenu", e => e.preventDefault());
  }

  let lastTs = performance.now(), fpsFrames = 0, fpsAcc = 0;
  function animate(now = performance.now()) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    const elapsed = now * 0.001;

    fpsFrames++; fpsAcc += dt;
    if (fpsAcc >= 0.6) {
      const el = document.getElementById("sb-fps");
      if (el) el.textContent = `${Math.round(fpsFrames / fpsAcc)} FPS`;
      fpsFrames = 0; fpsAcc = 0;
    }

    if (sbDamageNoticeTimer > 0) sbDamageNoticeTimer = Math.max(0, sbDamageNoticeTimer - dt);

    if (state.freeCam) {
      updateFreeCam(dt);
    } else if (state.drivingVehicle) {
      updateDriving(dt, elapsed);
    } else {
      updatePlayerOnFoot(dt, elapsed);
      if (window.AudioEngine) window.AudioEngine.updateVehicleSound(null, null);
    }

    // Atualizar efeitos mundiais de carros (skidmarks, fumo, fogo, faíscas, peças 3D no chão) + carros empurrados
    if (sbCarFX) sbCarFX.update(dt);
    if (sbPropsFX) sbPropsFX.step(dt, vehicles, state.drivingVehicle ? null : player, elapsed);
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (v !== state.drivingVehicle && v.knockVelTimer > 0) {
        v.knockVelTimer = Math.max(0, v.knockVelTimer - dt);
        const damp = Math.exp(-3.8 * dt);
        v.vx *= damp; v.vz *= damp; v.angVelY *= damp;
        v.pos.x += v.vx * dt;
        v.pos.z += v.vz * dt;
        resolveOvalWallConstraint(v);
        v.yaw += v.angVelY * dt;
        v.group.rotation.y = v.yaw;
      }
      if (window.CarPhysicsFX) window.CarPhysicsFX.updateCarVisualEffects(v, dt, elapsed, sbCarFX);
    }

    // Atualizar animações dos objetos & personagens em exposição (culling > 44m + bloqueio root-motion!)
    for (let i = 0; i < animatedMixers.length; i++) {
      const am = animatedMixers[i];
      if (Math.hypot(am.x - camera.position.x, am.z - camera.position.z) < 46) {
        am.mixer.update(dt);
        if (am.armatureNode) { am.armatureNode.position.x = 0; am.armatureNode.position.z = 0; }
      }
    }
    if (ceilingFanBlades) ceilingFanBlades.rotation.y += dt * 4.5;
    if (garageDoorMesh) {
      const targetAmt = state.garageOpen ? 1 : 0;
      state.garageAmt += (targetAmt - state.garageAmt) * Math.min(1, dt * 3.0);
      garageDoorMesh.position.y = 1.82 + state.garageAmt * 3.1;
    }
    if (blueCylinderMarker) {
      const p = 1.0 + Math.sin(elapsed * 3.2) * 0.14;
      blueCylinderMarker.scale.set(p, 1.0 + Math.sin(elapsed * 2.4) * 0.08, p);
    }
    if (redArrowMesh) {
      redArrowMesh.rotation.y = elapsed * 2.6;
      redArrowMesh.position.y = 1.8 + Math.sin(elapsed * 3.5) * 0.14;
    }

    updateInspectorAndPrompt();
    renderer.render(scene, camera);
  }

  window.addEventListener("DOMContentLoaded", init);
})();
