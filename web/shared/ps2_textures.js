/* ============================================================================
   PS2 TEXTURE LIB — Biblioteca Central de Texturas Estilo PS2 Clássico (GTA SA)
   Unifica as 14 texturas editáveis em assets/textures/ps2/ + texturas reais já
   existentes, permitindo tintagem por cor (map × color) em MeshLambertMaterial
   com cache partilhado e custo VRAM controlado (<= 55 MB total mobile).
   ============================================================================ */
window.PS2TextureLib = (() => {
  const TEX_BASE = "../assets/textures/";
  const PBR_BASE = "../assets/textures/pbr/";
  const PS2_BASE = "../assets/textures/ps2/";

  const MAP_URLS = {
    // 14 novas texturas PS2 clássicas editáveis (256-512 px)
    ps2_bridge_steel:       PS2_BASE + "ps2_bridge_steel.jpg",
    ps2_bridge_truss:       PS2_BASE + "ps2_bridge_truss.jpg",
    ps2_concrete_weathered: PS2_BASE + "ps2_concrete_weathered.jpg",
    ps2_asphalt_worn:       PS2_BASE + "ps2_asphalt_worn.jpg",
    ps2_boardwalk_planks:   PS2_BASE + "ps2_boardwalk_planks.jpg",
    ps2_lisbon_plaster:     PS2_BASE + "ps2_lisbon_plaster.jpg",
    ps2_azulejo_pombalino:  PS2_BASE + "ps2_azulejo_pombalino.jpg",
    ps2_stone_masonry:      PS2_BASE + "ps2_stone_masonry.jpg",
    ps2_metal_painted:      PS2_BASE + "ps2_metal_painted.jpg",
    ps2_wood_furniture:     PS2_BASE + "ps2_wood_furniture.jpg",
    ps2_office_carpet:      PS2_BASE + "ps2_office_carpet.jpg",
    ps2_ceiling_tiles:      PS2_BASE + "ps2_ceiling_tiles.jpg",
    ps2_fabric_upholstery:  PS2_BASE + "ps2_fabric_upholstery.jpg",
    ps2_ceramic_gloss:      PS2_BASE + "ps2_ceramic_gloss.jpg",

    // Texturas reais já existentes no projeto (reaproveitadas sem VRAM extra)
    wood:        PBR_BASE + "Wood026_Color.jpg",
    concrete:    PBR_BASE + "Concrete034_Color.jpg",
    bricks:      PBR_BASE + "Bricks029_Color.jpg",
    marble:      PBR_BASE + "Marble001_Color.jpg",
    tiles:       PBR_BASE + "Tiles036_Color.jpg",
    fabric:      PBR_BASE + "Fabric023_Color.jpg",
    fabric2:     PBR_BASE + "Fabric032_Color.jpg",
    steel:       PBR_BASE + "CorrugatedSteel005_Color.jpg",
    water:       PBR_BASE + "P1140080E_Water.jpg",
    roof:        PBR_BASE + "RoofingTiles003_Color.jpg",
    azulejo:     TEX_BASE + "azulejo_blue.png",
    calcada:     TEX_BASE + "calcada_lisbon.png",
    pink_paving: TEX_BASE + "pink_paving.png",
    asphalt:     TEX_BASE + "street_asphalt.png",
    plaster:     TEX_BASE + "plaster_plain.png",
    wood_floor:  TEX_BASE + "wood_floor.png",
    wood_door:   TEX_BASE + "wood_door.png"
  };

  let loader = null;
  const baseTexCache = new Map();
  const clonedTexCache = new Map();
  const autoTexCache = new Map();

  function getLoader() {
    if (!loader && typeof THREE !== "undefined") {
      loader = new THREE.TextureLoader();
    }
    return loader;
  }

  function getTex(key, repX = 1, repY = 1, opts = {}) {
    if (typeof THREE === "undefined") return null;
    const url = MAP_URLS[key] || key;
    if (!url) return null;
    const isGround = !!opts.ground;
    const aniso = opts.anisotropy || (isGround ? 4 : 1);
    const ck = `${url}|${repX}|${repY}|${aniso}|${isGround ? 1 : 0}`;
    if (clonedTexCache.has(ck)) return clonedTexCache.get(ck);

    const ldr = getLoader();
    if (!ldr) return null;
    let base = baseTexCache.get(url);
    if (!base) {
      base = ldr.load(url);
      base.wrapS = THREE.RepeatWrapping;
      base.wrapT = THREE.RepeatWrapping;
      base.encoding = THREE.sRGBEncoding;
      baseTexCache.set(url, base);
    }
    const t = (repX === 1 && repY === 1 && !baseTexCache.get(url + "|u"))
      ? (baseTexCache.set(url + "|u", true), base)
      : base.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    t.repeat.set(repX, repY);
    t.anisotropy = aniso;
    t.name = `${key}${isGround ? "_ground_floor" : ""}`;
    t.needsUpdate = true;
    clonedTexCache.set(ck, t);
    return t;
  }

  function mat(key, opts = {}) {
    const repX = opts.repX !== undefined ? opts.repX : 1;
    const repY = opts.repY !== undefined ? opts.repY : 1;
    const tex = getTex(key, repX, repY, { ground: !!opts.ground, anisotropy: opts.anisotropy });
    const mOpts = {
      color: opts.color !== undefined ? opts.color : 0xffffff,
      map: tex || null
    };
    if (opts.emissive !== undefined) mOpts.emissive = new THREE.Color(opts.emissive);
    if (opts.emissiveIntensity !== undefined) mOpts.emissiveIntensity = opts.emissiveIntensity;
    if (opts.transparent) { mOpts.transparent = true; mOpts.opacity = opts.opacity !== undefined ? opts.opacity : 1; }
    else if (opts.opacity !== undefined && opts.opacity < 1) { mOpts.transparent = true; mOpts.opacity = opts.opacity; }
    if (opts.alphaTest) mOpts.alphaTest = opts.alphaTest;
    if (opts.side !== undefined) mOpts.side = opts.side;
    if (opts.fog !== undefined) mOpts.fog = opts.fog;
    if (opts.depthWrite !== undefined) mOpts.depthWrite = opts.depthWrite;
    if (opts.polygonOffset) {
      mOpts.polygonOffset = true;
      mOpts.polygonOffsetFactor = opts.polygonOffsetFactor || -1;
      mOpts.polygonOffsetUnits = opts.polygonOffsetUnits || -1;
    }
    const m = new THREE.MeshLambertMaterial(mOpts);
    if (opts.name) m.name = opts.name;
    else m.name = `ps2_${key}${opts.ground ? "_floor" : ""}`;
    return m;
  }

  function pickAutoKey(lamMat, meshName) {
    const txt = `${meshName || ""} ${lamMat.name || ""}`.toLowerCase();
    if (/metal|steel|iron|ferro|pole|poste|rail|corrim|lamp|cancela|locker|cacifo|srv|serv|elev|frame|trim|chrome|brass|lat[aã]o|alumin|pipe|tubo/.test(txt)) {
      return "ps2_metal_painted";
    }
    if (/wood|madeira|desk|secret|mesa|table|chair|cadeir|door|porta|bench|banco|shelf|estant|balc|counter|piano|crate|caix/.test(txt)) {
      return "ps2_wood_furniture";
    }
    if (/sofa|couch|bed|cama|mattress|colch|fabric|tecid|rug|tapet|curtain|cortin|carpet|alcatif|pillow|almofad|blanket/.test(txt)) {
      return "ps2_fabric_upholstery";
    }
    if (/stone|pedra|curb|lancil|wall|muro|concrete|bet[aã]o|pier|pilar|stair|escad|cais|quay|parapet/.test(txt)) {
      return "ps2_stone_masonry";
    }
    if (/ceil|teto|plaster|reboc|facade|fachad/.test(txt)) {
      return "ps2_lisbon_plaster";
    }
    if (/porc|ceramic|sink|lavat|fridge|frigor|stove|fog|cup|mug|ch[aá]v|print|impress|plastic|pl[aá]st|tub|banheir/.test(txt)) {
      return "ps2_ceramic_gloss";
    }
    // Heurística por cor base para qualquer bloco sem nome
    const c = lamMat.color;
    if (c) {
      const lum = c.r * 0.299 + c.g * 0.587 + c.b * 0.114;
      const sat = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
      if (lum > 0.72 && sat < 0.14) return "ps2_ceramic_gloss";
      if (sat > 0.18 && c.r > c.b && lum < 0.55) return "ps2_wood_furniture";
      if (lum < 0.34) return "ps2_metal_painted";
    }
    return "ps2_lisbon_plaster";
  }

  function applyAutoGrain(lamMat, meshName = "") {
    if (!lamMat || !lamMat.isMeshLambertMaterial) return lamMat;
    if (lamMat.map || lamMat.emissiveMap || lamMat.vertexColors || lamMat.skinning) return lamMat;
    if (lamMat.userData && lamMat.userData.noAutoTex) return lamMat;
    // Ignorar vidros translúcidos e luzes/néons puros
    if (lamMat.transparent && lamMat.opacity < 0.85) return lamMat;
    if (lamMat.emissive) {
      const eInt = lamMat.emissiveIntensity !== undefined ? lamMat.emissiveIntensity : 1;
      const eLum = (lamMat.emissive.r * 0.299 + lamMat.emissive.g * 0.587 + lamMat.emissive.b * 0.114) * eInt;
      if (eLum > 0.25) return lamMat;
    }
    const key = pickAutoKey(lamMat, meshName);
    let tex = autoTexCache.get(key);
    if (!tex) {
      tex = getTex(key, 1, 1, { ground: false, anisotropy: 1 });
      autoTexCache.set(key, tex);
    }
    if (tex) {
      lamMat.map = tex;
      lamMat.needsUpdate = true;
    }
    return lamMat;
  }

  return { MAP_URLS, getTex, mat, applyAutoGrain };
})();
