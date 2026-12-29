/* ============================================================================
   EXPANSÃO DE HISTÓRIA: BANDA REAL (4 + 1 YURINR5), CARTAZES QR PATROCINADOS,
   FESTA VIP NO 2.º PISO DO «ELOCUENTE», CASA DO MENDIGO & PERSEGUIÇÃO M3 À MATA
   ============================================================================ */
window.GameStoryExpansion = (() => {
  // ---------------- GERADOR QR CODE OFFLINE (ISO/IEC 18004 · Byte Mode ECC-L) ----------------
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(ecLen) {
    let poly = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const res = new Uint8Array(data.length + ecLen);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], coef);
      }
    }
    return res.slice(data.length);
  }

  function computeFormatBitsL(maskIdx) {
    const data5 = (1 << 3) | (maskIdx & 7);
    let rem = data5 << 10;
    for (let bit = 14; bit >= 10; bit--) {
      if ((rem >> bit) & 1) rem ^= (0x537 << (bit - 10));
    }
    return ((data5 << 10) | rem) ^ 0x5412;
  }

  function encodeQrMatrix(text) {
    const utf8 = typeof TextEncoder !== "undefined"
      ? Array.from(new TextEncoder().encode(String(text || "")))
      : String(text || "").split("").map(c => c.charCodeAt(0) & 0xff);

    const ver = utf8.length <= 53 ? 3 : 4;
    const size = ver === 3 ? 29 : 33;
    const dataCap = ver === 3 ? 55 : 80;
    const ecLen = ver === 3 ? 15 : 20;
    const bytes = utf8.slice(0, dataCap - 2);

    const bits = [];
    const pushBits = (val, n) => {
      for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);
    for (let i = 0; i < 4 && bits.length < dataCap * 8; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let k = 0; k < 8; k++) v = (v << 1) | (bits[i + k] || 0);
      dataBytes.push(v);
    }
    const padSeq = [0xec, 0x11];
    let pi = 0;
    while (dataBytes.length < dataCap) dataBytes.push(padSeq[pi++ % 2]);

    const ecBytes = rsEncode(dataBytes, ecLen);
    const allBytes = dataBytes.concat(Array.from(ecBytes));
    const streamBits = [];
    for (const b of allBytes) {
      for (let k = 7; k >= 0; k--) streamBits.push((b >> k) & 1);
    }

    const mat = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const reserved = Array.from({ length: size }, () => new Uint8Array(size));
    const setRes = (r, c, v) => {
      if (r < 0 || c < 0 || r >= size || c >= size) return;
      mat[r][c] = v ? 1 : 0;
      reserved[r][c] = 1;
    };
    const placeFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr, c = c0 + dc;
          if (r < 0 || c < 0 || r >= size || c >= size) continue;
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inBox && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setRes(r, c, dark ? 1 : 0);
        }
      }
    };
    placeFinder(0, 0);
    placeFinder(0, size - 7);
    placeFinder(size - 7, 0);

    const alignCoord = ver === 3 ? 22 : 26;
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
        setRes(alignCoord + dr, alignCoord + dc, dark ? 1 : 0);
      }
    }
    for (let i = 8; i < size - 8; i++) {
      if (!reserved[6][i]) setRes(6, i, i % 2 === 0 ? 1 : 0);
      if (!reserved[i][6]) setRes(i, 6, i % 2 === 0 ? 1 : 0);
    }
    setRes(4 * ver + 9, 8, 1);
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        if (!reserved[8][i]) reserved[8][i] = 1;
        if (!reserved[i][8]) reserved[i][8] = 1;
      }
    }
    for (let i = 0; i < 8; i++) {
      reserved[8][size - 1 - i] = 1;
      if (i < 7) reserved[size - 1 - i][8] = 1;
    }

    let bitIdx = 0;
    let upward = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const r = upward ? (size - 1 - step) : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!reserved[r][c]) mat[r][c] = bitIdx < streamBits.length ? streamBits[bitIdx++] : 0;
        }
      }
      upward = !upward;
    }

    const maskFn = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (_r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    ];
    const writeFormat = (grid, maskIdx) => {
      const fmt = computeFormatBitsL(maskIdx);
      const b = (i) => (fmt >> i) & 1;
      [0, 1, 2, 3, 4, 5, 7, 8].forEach((col, i) => { grid[8][col] = b(14 - i); });
      [7, 5, 4, 3, 2, 1, 0].forEach((row, i) => { grid[row][8] = b(6 - i); });
      for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = b(14 - i);
      for (let i = 0; i < 8; i++) grid[8][size - 8 + i] = b(7 - i);
    };
    const evalPenalty = (grid) => {
      let score = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (grid[r][c] === grid[r][c - 1]) { run++; if (run === 5) score += 3; else if (run > 5) score += 1; } else run = 1;
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (grid[r][c] === grid[r - 1][c]) { run++; if (run === 5) score += 3; else if (run > 5) score += 1; } else run = 1;
        }
      }
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v = grid[r][c];
          if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
        }
      }
      return score;
    };

    let bestGrid = null, bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const g = mat.map((row, r) => row.map((v, c) => (!reserved[r][c] && maskFn[m](r, c)) ? (v ^ 1) : v));
      writeFormat(g, m);
      const sc = evalPenalty(g);
      if (sc < bestScore) { bestScore = sc; bestGrid = g; }
    }
    return bestGrid;
  }

  function makeQrCanvas(url, caption = "@odiopuronomeupeito", headerTitle = "ÓDIO PURO NO MEU PEITO", badge = "INSTAGRAM OFICIAL", sponsored = true) {
    const grid = encodeQrMatrix(url);
    const n = grid.length;
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = 640;
    const g = cv.getContext("2d");

    g.fillStyle = sponsored ? "#f5ebd4" : "#e7e5e4";
    g.fillRect(0, 0, 512, 640);
    g.fillStyle = sponsored ? "#18100d" : "#111218";
    g.fillRect(16, 16, 480, 98);
    g.strokeStyle = sponsored ? "#f2b705" : "#c7332e";
    g.lineWidth = sponsored ? 8 : 6;
    g.strokeRect(16, 16, 480, 608);

    g.fillStyle = sponsored ? "#f2b705" : "#f8fafc";
    g.font = "bold 25px Helvetica, Arial, sans-serif";
    g.textAlign = "center";
    g.fillText(headerTitle, 256, 52);
    g.fillStyle = sponsored ? "#fef08a" : "#cbd5e1";
    g.font = "bold 17px Helvetica, Arial, sans-serif";
    g.fillText(badge, 256, 86);

    const boxSize = 376;
    const boxX = (512 - boxSize) / 2;
    const boxY = 132;
    g.fillStyle = "#ffffff";
    g.fillRect(boxX, boxY, boxSize, boxSize);

    const quiet = 4;
    const cell = boxSize / (n + quiet * 2);
    g.fillStyle = "#000000";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) {
          g.fillRect(Math.floor(boxX + (c + quiet) * cell), Math.floor(boxY + (r + quiet) * cell), Math.ceil(cell), Math.ceil(cell));
        }
      }
    }

    g.fillStyle = "#111218";
    g.font = "bold 28px Helvetica, Arial, sans-serif";
    g.fillText(caption, 256, 548);
    g.fillStyle = "#4b5563";
    g.font = "16px Helvetica, Arial, sans-serif";
    g.fillText("Aponta a câmara ou carrega em E para ampliar", 256, 586);
    return cv;
  }

  // ---------------- 10 CARTAZES QR (6× GRUPO PATROCINADO · 2× NERO · 1× DELYK · 1× SANTANA) ----------------
  const QR_POSTER_SPOTS = [
    { id: "qr_grp_1",  accKey: "group",   name: "Pink Street · Cartaz Oficial Grupo",   x: -52.0,  z: 2.0,    ry: 0.9 },
    { id: "qr_grp_2",  accKey: "group",   name: "Bar «Music Box» · Cartaz Oficial",     x: -22.5,  z: -3.8,   ry: 0 },
    { id: "qr_grp_3",  accKey: "group",   name: "Entrada «Elocuente» · Patrocinado",    x: 204.5,  z: -5.5,   ry: -0.95 },
    { id: "qr_grp_4",  accKey: "group",   name: "Tasca do Cais · Passadiço Tejo",       x: 225.0,  z: 120.0,  ry: -Math.PI * 0.5 },
    { id: "qr_grp_5",  accKey: "group",   name: "Parque Sul · Cartaz Patrocinado",      x: 70.0,   z: 121.0,  ry: 0 },
    { id: "qr_grp_6",  accKey: "group",   name: "Trilho Mata Nordeste · Cartaz Grupo",  x: 256.5,  z: -133.5, ry: -0.8 },
    { id: "qr_nero_1", accKey: "nero",    name: "Casa de Nero (Rua do Alecrim)",        x: -372.5, z: 54.0,   ry: Math.PI * 0.5 },
    { id: "qr_nero_2", accKey: "nero",    name: "Garagem do Videoclip · Pátio NE",      x: 158.0,  z: -165.0, ry: -0.45 },
    { id: "qr_delyk",  accKey: "delyk",   name: "Esplanada Pensão Amor · Delyk",        x: -74.0,  z: 22.5,   ry: 0.45 },
    { id: "qr_sant",   accKey: "santana", name: "Rua da Boavista · Santana",            x: 36.0,   z: 60.5,   ry: Math.PI }
  ];

  // ---------------- ROTA DA PERSEGUIÇÃO EM TEMPO REAL (M3 · TASCA DO CAIS → MATA NORDESTE) ----------------
  const CHASE_WAYPOINTS = [
    { x: 190.72, z: 112.0 },
    { x: 190.72, z: 90.0 },
    { x: 190.72, z: 57.10 },
    { x: 238.69, z: 56.74 },
    { x: 281.90, z: 27.87 },
    { x: 325.71, z: -3.98 },
    { x: 285.47, z: -64.20 },
    { x: 242.26, z: -125.02 },
    { x: 253.96, z: -136.63 },
    { x: 276.00, z: -149.00 },
    { x: 298.00, z: -160.00 }
  ];

  const rt = {
    initialized: false,
    posterTexMap: {},
    posters: [],
    storyEntities: [],
    beggarNpc: null,
    noteMesh: null,
    houseDoorArrow: null,
    wallRing: null,
    tascaManagerNpc: null,
    bouncerNpc: null,
    musicBoxBand: [],
    elocuenteBand: [],
    vipGroup: null,
    vipRopeMesh: null,
    vipLights: [],
    vipDancers: [],
    pigStalkerVip: null,
    pigMaskVip: null,
    m3HomeGroup: null,
    m3ForestRunners: [],
    carCrewProxies: [],
    attachedCar: null,
    chaseCar: null,
    chasePigDriver: null,
    chasePigMask: null,
    barEscapePig: null,
    chaseWpIdx: 0,
    chaseCompleted: false,
    stakeoutTimer: 0,
    pigFlashTimer: 0
  };

  function getSideQuestData() { return window.MissionsData?.BEGGAR_SIDE_QUEST || null; }
  function getGarageSQData() { return window.MissionsData?.GARAGE_SIDE_QUEST || null; }
  function getAccount(accKey) {
    const map = window.MissionsData?.ARTIST_INSTAGRAMS;
    if (map && map[accKey]) return map[accKey];
    return window.MissionsData?.ARTIST_INSTAGRAM || {
      id: "group",
      handle: "@odiopuronomeupeito",
      url: "https://www.instagram.com/odiopuronomeupeito/",
      caption: "ÓDIO PURO NO MEU PEITO",
      badge: "OFICIAL",
      sponsored: true
    };
  }

  function createPigMaskMesh(THREE) {
    const g = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4a5b2, roughness: 0.62, metalness: 0.05 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.45 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const face = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
    face.scale.set(1.05, 1.08, 0.88);
    g.add(face);

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.11, 14), skinMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.02, 0.13);
    g.add(snout);

    [-0.024, 0.024].forEach(nx => {
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.016, 10), darkMat);
      hole.rotation.x = Math.PI / 2;
      hole.position.set(nx, -0.018, 0.184);
      g.add(hole);
    });

    [-0.052, 0.052].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
      eye.position.set(ex, 0.045, 0.118);
      g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.010, 6, 6), darkMat);
      pupil.position.set(ex, 0.045, 0.136);
      g.add(pupil);
    });

    [-1, 1].forEach(side => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.115, 6), skinMat);
      ear.position.set(side * 0.11, 0.135, 0.02);
      ear.rotation.z = -side * 0.58;
      ear.rotation.x = 0.42;
      g.add(ear);
    });

    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.014, 6, 18), darkMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.y = 0.01;
    g.add(strap);

    g.visible = false;
    return g;
  }

  function makeStoryNpc(ctx, opts) {
    const { THREE, createHumanInstance } = ctx;
    const modelId = opts.modelId ?? 4;
    const inst = createHumanInstance ? createHumanInstance(modelId) : null;
    const g = new THREE.Group();
    g.position.set(opts.x || 0, opts.y || 0, opts.z || 0);
    g.rotation.y = opts.yaw || 0;

    let root = null, mixer = null, setAnim = null;
    if (inst) {
      root = inst.root;
      mixer = inst.mixer;
      setAnim = inst.setAnim;
      g.add(root);
      if (setAnim) setAnim(opts.anim || "idle", opts.animSpeed || 1.0);
    } else {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 1.48, 10),
        new THREE.MeshStandardMaterial({ color: opts.fallbackColor || 0x374151, roughness: 0.78 })
      );
      body.position.y = 0.74;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xd1a384, roughness: 0.65 })
      );
      head.position.y = 1.62;
      g.add(body, head);
      root = body;
    }

    if (opts.parent) opts.parent.add(g);
    const ent = {
      group: g,
      model: root,
      modelId,
      mixer,
      actions: inst?.actions || {},
      setAnim,
      isExact: !!inst?.isExact,
      mode: opts.anim || "idle",
      baseYaw: opts.yaw || 0,
      phase: Math.random() * Math.PI * 2,
      animSpeed: opts.animSpeed || 1.0
    };
    rt.storyEntities.push(ent);
    return ent;
  }

  function buildChaseVehicleMesh(THREE) {
    const g = new THREE.Group();
    const carBody = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.35, metalness: 0.55 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, transparent: true, opacity: 0.42, roughness: 0.2 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.8 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 4.35), bodyMat);
    chassis.position.y = 0.48;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.52, 2.05), bodyMat);
    cabin.position.set(0, 0.96, -0.15);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 1.85), glassMat);
    windshield.position.set(0, 0.95, -0.15);
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xff2222 }));
    tailL.position.set(0, 0.56, -2.18);
    const headL = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    headL.position.set(0, 0.52, 2.18);
    carBody.add(chassis, cabin, windshield, tailL, headL);

    [[-0.88, 1.32], [0.88, 1.32], [-0.88, -1.32], [0.88, -1.32]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.32, wz);
      carBody.add(w);
    });

    // Motorista de Cabeça de Porco sentado lá dentro
    const driver = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.55, 8), bodyMat);
    torso.position.y = 0.68;
    const pig = createPigMaskMesh(THREE);
    pig.visible = true;
    pig.position.set(0, 1.02, 0.02);
    pig.scale.set(1.12, 1.12, 1.12);
    driver.add(torso, pig);
    driver.position.set(-0.36, 0, 0.15);
    carBody.add(driver);

    g.add(carBody);
    g.visible = false;
    return { car: g, driver, pig };
  }

  function initWorld(ctx) {
    if (rt.initialized) {
      syncState(ctx);
      return;
    }
    const { THREE, scene, state, refs, locationGroups, getNPCGroundY, elToWorld } = ctx;
    if (!THREE || !scene) return;
    rt.initialized = true;

    const extParent = refs?.exteriorShellGroup || scene;
    const sq = getSideQuestData();

    // 1. 10 Cartazes QR Reais (6x @odiopuronomeupeito patrocinado, 2x @nerodancho, 1x @delykdesosa, 1x @santanaslimane)
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1c202a, metalness: 0.65, roughness: 0.4 });
    const frameStdMat = new THREE.MeshStandardMaterial({ color: 0xc7332e, roughness: 0.45, metalness: 0.2 });
    const frameGoldMat = new THREE.MeshStandardMaterial({ color: 0xf2b705, emissive: 0x5c3e04, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.45 });

    const getTexForAcc = (accKey) => {
      if (rt.posterTexMap[accKey]) return rt.posterTexMap[accKey];
      const acc = getAccount(accKey);
      const cv = makeQrCanvas(acc.url, acc.handle, acc.caption, acc.badge, !!acc.sponsored);
      const tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      rt.posterTexMap[accKey] = tex;
      return tex;
    };

    rt.posters = QR_POSTER_SPOTS.map((sp, idx) => {
      const acc = getAccount(sp.accKey);
      const tex = getTexForAcc(sp.accKey);
      const posterMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.72,
        emissive: new THREE.Color(acc.sponsored ? 0x33260f : 0x1e1b18),
        emissiveMap: tex,
        emissiveIntensity: acc.sponsored ? 0.36 : 0.25,
        polygonOffset: true,
        polygonOffsetFactor: -2
      });
      const gy = getNPCGroundY ? getNPCGroundY(sp.x, sp.z) : 0.14;
      const g = new THREE.Group();
      g.position.set(sp.x, gy, sp.z);
      g.rotation.y = sp.ry || 0;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.35, 8), postMat);
      pole.position.y = 1.175;
      g.add(pole);

      const scaleW = acc.sponsored ? 1.02 : 0.90;
      const scaleH = acc.sponsored ? 1.24 : 1.12;
      const board = new THREE.Mesh(new THREE.BoxGeometry(scaleW, scaleH, 0.08), acc.sponsored ? frameGoldMat : frameStdMat);
      board.position.set(0, 1.65, 0);
      g.add(board);

      const faceF = new THREE.Mesh(new THREE.PlaneGeometry(scaleW - 0.08, scaleH - 0.09), posterMat);
      faceF.position.set(0, 1.65, 0.048);
      const faceB = new THREE.Mesh(new THREE.PlaneGeometry(scaleW - 0.08, scaleH - 0.09), posterMat);
      faceB.position.set(0, 1.65, -0.048);
      faceB.rotation.y = Math.PI;
      g.add(faceF, faceB);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.64, 22), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      g.add(ring);

      extParent.add(g);
      return { ...sp, acc, index: idx + 1, y: gy, group: g, ring, ringMat };
    });

    // 2. NPC do Mendigo + Papel 4105 + Portal N.º 31
    if (sq) {
      rt.beggarNpc = makeStoryNpc(ctx, {
        x: sq.initialPos.x, y: sq.initialPos.y, z: sq.initialPos.z, yaw: sq.initialPos.yaw,
        modelId: 12, anim: "idle", fallbackColor: 0x5c5346, parent: extParent
      });

      const noteG = new THREE.Group();
      noteG.position.set(sq.notePos.x, sq.notePos.y + 0.05, sq.notePos.z);
      const paper = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.015, 0.20),
        new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xf2b705, emissiveIntensity: 0.45, roughness: 0.6 })
      );
      paper.rotation.y = 0.38;
      const noteRing = new THREE.Mesh(
        new THREE.RingGeometry(0.35, 0.52, 24),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
      );
      noteRing.rotation.x = -Math.PI / 2;
      noteRing.position.y = -0.02;
      noteG.add(paper, noteRing);
      noteG.visible = false;
      extParent.add(noteG);
      rt.noteMesh = noteG;

      const doorMarker = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.78, 24),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })
      );
      doorMarker.rotation.x = -Math.PI / 2;
      doorMarker.position.set(sq.doorPos.x, 0.22, sq.doorPos.z + 0.65);
      doorMarker.visible = false;
      extParent.add(doorMarker);
      rt.houseDoorArrow = doorMarker;

      if (locationGroups.beggar_house) {
        const wallRing = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 0.75, 24),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
        );
        wallRing.rotation.x = -Math.PI / 2;
        wallRing.position.set(sq.wallInspectPos.x, 60.22, sq.wallInspectPos.z);
        wallRing.visible = (state?.sideBeggarPhase === "done");
        locationGroups.beggar_house.add(wallRing);
        rt.wallRing = wallRing;

        const yuriRing = new THREE.Mesh(
          new THREE.RingGeometry(0.45, 0.62, 22),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
        );
        yuriRing.rotation.x = -Math.PI / 2;
        yuriRing.position.set(sq.yuriInspectPos.x, 60.22, sq.yuriInspectPos.z);
        locationGroups.beggar_house.add(yuriRing);
      }
    }

    // 3. Manager na Tasca do Cais (M1 & M2) + Segurança do «Elocuente» (M2)
    if (locationGroups.tasca) {
      rt.tascaManagerNpc = makeStoryNpc(ctx, {
        x: 205.5, y: 0.16, z: 110.2, yaw: -Math.PI * 0.5,
        modelId: 4, anim: "talk", fallbackColor: 0x991b1b, parent: locationGroups.tasca
      });
    }
    rt.bouncerNpc = makeStoryNpc(ctx, {
      x: 202.2, y: getNPCGroundY ? getNPCGroundY(202.2, -6.5) : 0.14, z: -6.5, yaw: -Math.PI * 0.55,
      modelId: 2, anim: "idle", fallbackColor: 0x111827, parent: extParent
    });

    // 4. Banda no Palco do Music Box (M1: Santana, Delyk Desosa, DJ Samuka + YuriNR5)
    if (locationGroups.musicbox) {
      [
        { x: -12.1, z: -14.2, modelId: 3 },
        { x: -12.1, z: -13.0, modelId: 7 },
        { x: -12.1, z: -11.4, modelId: 8 },
        { x: -12.5, z: -10.2, modelId: 13 }
      ].forEach(sp => {
        rt.musicBoxBand.push(makeStoryNpc(ctx, {
          x: sp.x, y: 0.54, z: sp.z, yaw: -Math.PI * 0.5,
          modelId: sp.modelId, anim: "dance", animSpeed: 0.9, parent: locationGroups.musicbox
        }));
      });
    }

    // 5. FESTA VIP NO 2.º PISO DO «ELOCUENTE» (Pulseira VIP) + BANDA NO PALCO VIP + PORCO NAS SOMBRAS
    if (locationGroups.elecuente && elToWorld) {
      // Barreira/cordão VIP no fundo da escada (visível enquanto não tiver Pulseira VIP)
      const ropePos = elToWorld(-16.1, 11.4);
      const rope = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.95, 2.8),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0x7f1d1d, emissiveIntensity: 0.35 })
      );
      rope.position.set(ropePos.x, 0.72, ropePos.z);
      rope.rotation.y = 0.589049;
      locationGroups.elecuente.add(rope);
      rt.vipRopeMesh = rope;

      const vipG = new THREE.Group();
      [
        { col: 0xec4899, lx: -16.0, lz: -5.5 },
        { col: 0x38bdf8, lx:  -7.5, lz:  3.0 },
        { col: 0xf2b705, lx:  -6.0, lz: -8.0 }
      ].forEach(ld => {
        const wp = elToWorld(ld.lx, ld.lz);
        const pl = new THREE.PointLight(ld.col, 2.4, 22, 1.5);
        pl.position.set(wp.x, 8.3, wp.z);
        pl.visible = false;
        vipG.add(pl);
        rt.vipLights.push(pl);
      });

      [
        { lx: -16.5, lz: -5.2, m: 5 },  { lx: -14.2, lz: 2.4,  m: 9 },
        { lx: -11.0, lz: -6.4, m: 15 }, { lx: -9.8,  lz: 4.1,  m: 18 },
        { lx: -7.5,  lz: -3.2, m: 10 }, { lx: -6.5,  lz: 1.5,  m: 14 },
        { lx: -13.2, lz: -1.4, m: 11 }, { lx: -8.4,  lz: -7.1, m: 19 }
      ].forEach((ds, idx) => {
        const wp = elToWorld(ds.lx, ds.lz);
        rt.vipDancers.push(makeStoryNpc(ctx, {
          x: wp.x, y: 4.65, z: wp.z, yaw: idx * 0.9,
          modelId: ds.m, anim: "dance", animSpeed: 1.18, parent: vipG
        }));
      });
      locationGroups.elecuente.add(vipG);
      rt.vipGroup = vipG;

      // Banda completa no Palco VIP do 2.º Piso (y = 5.10)
      [
        { lx: 1.8, lz: -4.6, modelId: 3 },
        { lx: 1.8, lz: -2.4, modelId: 7 },
        { lx: 1.8, lz:  1.6, modelId: 8 },
        { lx: 1.4, lz:  3.8, modelId: 13 }
      ].forEach(ss => {
        const wp = elToWorld(ss.lx, ss.lz);
        rt.elocuenteBand.push(makeStoryNpc(ctx, {
          x: wp.x, y: 5.10, z: wp.z, yaw: -Math.PI * 0.5,
          modelId: ss.modelId, anim: "dance", animSpeed: 0.95, parent: locationGroups.elecuente
        }));
      });

      // Homem de Cabeça de Porco escondido no canto escuro atrás do braço Norte do balcão VIP (revelado de relance em M2!)
      const pCorner = elToWorld(-21.2, -11.4);
      const pigVip = makeStoryNpc(ctx, {
        x: pCorner.x, y: 4.65, z: pCorner.z, yaw: 0.85,
        modelId: 4, anim: "idle", fallbackColor: 0x090a0f, parent: locationGroups.elecuente
      });
      const pmVip = createPigMaskMesh(THREE);
      pmVip.position.set(0, 1.59, 0.03);
      pigVip.group.add(pmVip);
      pigVip.group.visible = false;
      rt.pigStalkerVip = pigVip;
      rt.pigMaskVip = pmVip;
    }

    // 6. M3: Grupo à Porta de Casa + Proxies no Carro + Carro de Fuga do Porco + Corrida na Mata NE
    const m3g = new THREE.Group();
    [
      { dx: -1.4, dz: -1.0, m: 3,  yaw: 0.8 },
      { dx:  1.4, dz: -0.9, m: 7,  yaw: -0.7 },
      { dx: -1.1, dz:  1.5, m: 8,  yaw: 2.3 },
      { dx:  1.2, dz:  1.6, m: 13, yaw: -2.4 }
    ].forEach(sp => {
      makeStoryNpc(ctx, {
        x: -371.5 + sp.dx, y: 0.14, z: 48.0 + sp.dz, yaw: sp.yaw,
        modelId: sp.m, anim: "talk", parent: m3g
      });
    });
    m3g.visible = false;
    extParent.add(m3g);
    rt.m3HomeGroup = m3g;

    // 4 passageiros do grupo que entram visivelmente no carro durante a viagem M3 & perseguição
    const crewMatColors = [0x991b1b, 0x1e40af, 0x065f46, 0x7e22ce];
    [
      { sx:  0.38, sy: 0.42, sz:  0.14 },
      { sx: -0.38, sy: 0.42, sz: -0.62 },
      { sx:  0.00, sy: 0.42, sz: -0.62 },
      { sx:  0.38, sy: 0.42, sz: -0.62 }
    ].forEach((seat, idx) => {
      const pg = new THREE.Group();
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 0.44, 8),
        new THREE.MeshStandardMaterial({ color: crewMatColors[idx], roughness: 0.72 })
      );
      torso.position.y = 0.22;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.125, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xc69473, roughness: 0.65 })
      );
      head.position.y = 0.54;
      pg.add(torso, head);
      pg.position.set(seat.sx, seat.sy, seat.sz);
      rt.carCrewProxies.push(pg);
    });

    const chaseBuilt = buildChaseVehicleMesh(THREE);
    extParent.add(chaseBuilt.car);
    rt.chaseCar = chaseBuilt.car;
    rt.chasePigDriver = chaseBuilt.driver;
    rt.chasePigMask = chaseBuilt.pig;

    // Manager de Cabeça de Porco a sair a correr da Tasca na cutscene M3
    const escPig = makeStoryNpc(ctx, {
      x: 193.0, y: 0.14, z: 110.2, yaw: -Math.PI * 0.5,
      modelId: 4, anim: "run", animSpeed: 1.4, fallbackColor: 0x090a0f, parent: extParent
    });
    const escMask = createPigMaskMesh(THREE);
    escMask.visible = true;
    escMask.position.set(0, 1.59, 0.03);
    escPig.group.add(escMask);
    escPig.group.visible = false;
    rt.barEscapePig = escPig;

    // Grupo a correr para dentro da Mata Nordeste na cutscene final M3
    [1, 3, 7, 8, 13].forEach((mid, idx) => {
      const rEnt = makeStoryNpc(ctx, {
        x: 288.0 + (idx - 2) * 1.4,
        y: getNPCGroundY ? getNPCGroundY(288.0, -155.0) : 0.4,
        z: -155.0 + (idx % 2) * 1.2,
        yaw: 1.05,
        modelId: mid,
        anim: "run",
        animSpeed: 1.35,
        parent: extParent
      });
      rEnt.group.visible = false;
      rt.m3ForestRunners.push(rEnt);
    });

    syncState(ctx);
  }

  function detachCarCrew() {
    rt.carCrewProxies.forEach(p => { if (p.parent) p.parent.remove(p); });
    rt.attachedCar = null;
  }

  function syncState(ctx) {
    const { state, refs } = ctx;
    if (!state || !rt.initialized) return;
    const sq = getSideQuestData();
    const phase = state.sideBeggarPhase || "idle";
    const foundSet = new Set(state.foundQrIds || []);

    rt.posters.forEach(p => {
      if (p.ringMat) {
        p.ringMat.color.setHex(foundSet.has(p.id) ? 0x2ed573 : (p.acc?.sponsored ? 0xf2b705 : 0x38bdf8));
      }
    });

    if (rt.beggarNpc && sq) {
      if (phase === "idle") {
        rt.beggarNpc.group.visible = true;
        rt.beggarNpc.group.position.set(sq.initialPos.x, sq.initialPos.y, sq.initialPos.z);
        rt.beggarNpc.group.rotation.y = sq.initialPos.yaw;
      } else if (phase === "stakeout") {
        rt.beggarNpc.group.visible = true;
        rt.beggarNpc.group.position.set(sq.restPos.x, sq.restPos.y, sq.restPos.z);
        rt.beggarNpc.group.rotation.y = sq.restPos.yaw;
      } else {
        rt.beggarNpc.group.visible = false;
      }
    }
    if (rt.noteMesh) rt.noteMesh.visible = (phase === "note_dropped");
    if (rt.houseDoorArrow) rt.houseDoorArrow.visible = (phase === "have_code");
    if (rt.wallRing) rt.wallRing.visible = (phase === "done");

    const bhPortal = ctx.doorPortals?.find(d => d.id === "beggar_house");
    if (bhPortal && bhPortal.extCone) {
      bhPortal.extCone.visible = (refs?.activeLocation === "exterior") && (phase === "unlocked_house" || phase === "done");
    }

    // Manager na Tasca do Cais visível em M1 e M2 (bar vazio durante M3!)
    if (rt.tascaManagerNpc) {
      rt.tascaManagerNpc.group.visible = (state.missionId <= 2);
    }

    // Festa VIP no 2.º Piso do «Elocuente»
    const vipActive = !!state.hasVipBracelet;
    const inEloc = (refs?.activeLocation === "elecuente");
    if (rt.vipRopeMesh) rt.vipRopeMesh.visible = !vipActive;
    if (rt.vipGroup) rt.vipGroup.visible = vipActive;
    rt.vipLights.forEach(pl => { pl.visible = vipActive && inEloc; });

    // Banda no palco do Music Box em M1 e no 2.º Piso do Elocuente em M2+
    rt.musicBoxBand.forEach(ent => { ent.group.visible = (state.missionId === 1); });
    rt.elocuenteBand.forEach(ent => { ent.group.visible = vipActive || state.missionId >= 2; });

    // M3 Grupo à porta de casa + Carro de Fuga
    if (rt.m3HomeGroup) {
      rt.m3HomeGroup.visible = (state.missionId === 3 && state.missionPhase === "wait_start");
    }
    if (state.missionId !== 3 || (state.missionPhase !== "drive_to_manager" && state.missionPhase !== "chase_to_forest")) {
      detachCarCrew();
    }
    if (rt.chaseCar && (state.missionId !== 3 || state.missionPhase !== "chase_to_forest")) {
      rt.chaseCar.visible = false;
    }
  }

  function triggerPigLightning(ctx, durationMs = 450) {
    rt.pigFlashTimer = Math.max(rt.pigFlashTimer, (durationMs || 450) / 1000);
    window.AudioEngine?.playThunderFlash?.();
    window.UIShell?.triggerLightningFlash?.(durationMs);
  }

  function onBandRadioTuned(ctx, station) {
    const { state } = ctx;
    if (!state || !station?.isBandEasterEgg) return;
    if (!state.radioEasterFound) {
      state.radioEasterFound = true;
      window.UIShell?.showMissionToast?.(
        "Easter Egg Descoberto · 107.9 FM",
        "Sintonizaste a Rádio Pirata com as faixas de «Ódio Puro no Meu Peito»!"
      );
      ctx.saveGame?.();
    }
  }

  function getSideRadarTarget(ctx) {
    const { state } = ctx;
    const sq = getSideQuestData();
    const gsq = getGarageSQData();
    if (!state) return null;
    if (sq) {
      const p = state.sideBeggarPhase || "idle";
      if (p === "idle") return { x: sq.initialPos.x, z: sq.initialPos.z, letter: "?" };
      if (p === "stakeout") return { x: sq.stakeoutCenter.x, z: sq.stakeoutCenter.z, letter: "?" };
      if (p === "note_dropped") return { x: sq.notePos.x, z: sq.notePos.z, letter: "?" };
      if (p === "have_code") return { x: sq.doorPos.x, z: sq.doorPos.z, letter: "?" };
      if (p === "unlocked_house") return { x: sq.wallInspectPos.x, z: sq.wallInspectPos.z, letter: "?" };
    }
    if (gsq && state.sideGaragePhase === "active") {
      return { x: gsq.targetPos.x, z: gsq.targetPos.z, letter: "G" };
    }
    return null;
  }

  function getChaseRadarTarget(ctx) {
    const { state } = ctx;
    if (!state || state.missionId !== 3 || state.missionPhase !== "chase_to_forest") return null;
    if (rt.chaseCar && rt.chaseCar.visible) {
      return { x: rt.chaseCar.position.x, z: rt.chaseCar.position.z, letter: "F" };
    }
    return null;
  }

  function getPrompt(ctx) {
    const { player, state, refs } = ctx;
    if (!player || !state || !refs) return null;
    const loc = refs.activeLocation;
    if (loc !== "exterior" && loc !== "beggar_house" && loc !== "elecuente" && loc !== "tasca") return null;
    const sq = getSideQuestData();
    const gsq = getGarageSQData();
    const px = player.pos.x, pz = player.pos.z;
    const phase = state.sideBeggarPhase || "idle";

    if (loc === "exterior" && sq && !state.drivingVehicle) {
      if (phase === "idle" && Math.hypot(px - sq.initialPos.x, pz - sq.initialPos.z) < 3.4) {
        return { text: "[E] Ajudar Mendigo da Rua (Pulseira VIP)", pos: { x: sq.initialPos.x, y: (sq.initialPos.y || 0.14) + 1.4, z: sq.initialPos.z } };
      }
      if (phase === "stakeout" && Math.hypot(px - sq.stakeoutCenter.x, pz - sq.stakeoutCenter.z) < sq.stakeoutRadius) {
        return { text: "Entra num carro (Tecla F) aqui perto para vigiar o Mendigo discreto", pos: { x: sq.restPos.x, y: (sq.restPos.y || 0.14) + 1.35, z: sq.restPos.z } };
      }
      if (phase === "note_dropped" && Math.hypot(px - sq.notePos.x, pz - sq.notePos.z) < 3.2) {
        return { text: "[E] Apanhar papel caído com código", pos: { x: sq.notePos.x, y: (sq.notePos.y || 0.14) + 0.5, z: sq.notePos.z } };
      }
      if (phase === "have_code" && Math.hypot(px - sq.doorPos.x, pz - sq.doorPos.z) < 3.4) {
        return { text: "[E] Inserir código na porta N.º 31 (Casa do Mendigo)", pos: { x: sq.doorPos.x, y: (sq.doorPos.y || 0.14) + 1.35, z: sq.doorPos.z } };
      }
    }

    if (loc === "exterior" && gsq && !state.drivingVehicle && (state.sideGaragePhase || "idle") === "idle") {
      if (Math.hypot(px - gsq.startPos.x, pz - gsq.startPos.z) < 3.6) {
        return { text: "[E] Realizador da Garagem · Missão Secundária (€400)", pos: { x: gsq.startPos.x, y: (gsq.startPos.y || 0.14) + 1.45, z: gsq.startPos.z } };
      }
    }

    if (loc === "exterior" && !state.drivingVehicle) {
      for (const sp of rt.posters) {
        if (Math.hypot(px - sp.x, pz - sp.z) < 3.0) {
          return { text: `[E] Ver Cartaz QR · ${sp.acc.handle} (${sp.index}/${rt.posters.length})`, pos: { x: sp.x, y: (sp.y || 0.14) + 1.5, z: sp.z } };
        }
      }
    }

    if (loc === "beggar_house" && sq && !state.drivingVehicle) {
      if (Math.hypot(px - sq.wallInspectPos.x, pz - sq.wallInspectPos.z) < 3.4) {
        return {
          text: phase === "done"
            ? "[E] Rever Parede de Investigação (4 + 1 YuriNR5)"
            : "[E] Examinar Parede de Investigação",
          pos: { x: sq.wallInspectPos.x, y: 61.6, z: sq.wallInspectPos.z - 1.2 }
        };
      }
      if (Math.hypot(px - sq.yuriInspectPos.x, pz - sq.yuriInspectPos.z) < 2.6) {
        return { text: "[E] Examinar Vinis e CDs da Banda (Pele & Osso, Visão, dD, Sem Graça)", pos: { x: sq.yuriInspectPos.x, y: 60.8, z: sq.yuriInspectPos.z } };
      }
      if (Math.hypot(px - 152.2, pz - 110.2) < 2.6) {
        return { text: "[E] Sintonizar Rádio Portátil · 107.9 FM (Banda)", pos: { x: 152.2, y: 61.1, z: 110.2 } };
      }
    }

    return null;
  }

  function handleInteractE(ctx) {
    const { player, state, refs } = ctx;
    if (!player || !state || !refs || state.drivingVehicle) return false;
    const loc = refs.activeLocation;
    if (loc !== "exterior" && loc !== "beggar_house" && loc !== "elecuente" && loc !== "tasca") return false;
    const sq = getSideQuestData();
    const gsq = getGarageSQData();
    const px = player.pos.x, pz = player.pos.z;
    const phase = state.sideBeggarPhase || "idle";

    if (loc === "exterior" && sq) {
      if (phase === "idle" && Math.hypot(px - sq.initialPos.x, pz - sq.initialPos.z) < 3.4) {
        state.hasVipBracelet = true;
        state.sideBeggarPhase = "stakeout";
        rt.stakeoutTimer = 0;
        if (state.missionId === 2 && state.missionPhase === "wait_beggar") {
          state.missionPhase = "wait_start";
        }
        syncState(ctx);
        window.AudioEngine?.playUiClick?.();
        window.UIShell?.refreshBriefing?.(state.missionId);
        window.UIShell?.showMissionToast?.(
          "Pulseira VIP Desbloqueada!",
          "2.º Piso VIP do «Elocuente» aberto (€0). Já podes ir ao Manager para M2 ou seguir o Mendigo (?)."
        );
        ctx.startCutscene?.(sq.cutsceneHelp, sq.initialPos, () => ctx.saveGame?.());
        return true;
      }

      if (phase === "note_dropped" && Math.hypot(px - sq.notePos.x, pz - sq.notePos.z) < 3.2) {
        state.sideBeggarPhase = "have_code";
        syncState(ctx);
        window.AudioEngine?.playKeypadBeep?.("key");
        window.UIShell?.showMissionToast?.(
          "Código Anotado: 4105",
          "O papel tem o código 4105. Aproxima-te da porta N.º 31 para destrancar!"
        );
        ctx.saveGame?.();
        return true;
      }

      if (phase === "have_code" && Math.hypot(px - sq.doorPos.x, pz - sq.doorPos.z) < 3.4) {
        window.UIShell?.openKeypad?.({
          title: "Porta N.º 31 · Av. Ribeira das Naus",
          hint: `Papel do Mendigo: ${sq.code}`,
          expected: sq.code,
          onSuccess: () => {
            state.sideBeggarPhase = "unlocked_house";
            syncState(ctx);
            window.AudioEngine?.playKeypadBeep?.("ok");
            window.UIShell?.showMissionToast?.("Porta Destrancada!", "Entraste na Casa do Mendigo!");
            ctx.saveGame?.();
            const bhPortal = ctx.doorPortals?.find(d => d.id === "beggar_house");
            if (bhPortal) {
              if (bhPortal.extCone) bhPortal.extCone.visible = true;
              ctx.startDoorTransition?.(bhPortal, true);
            }
          }
        });
        return true;
      }

      if (gsq && (state.sideGaragePhase || "idle") === "idle" && Math.hypot(px - gsq.startPos.x, pz - gsq.startPos.z) < 3.6) {
        ctx.startCutscene?.(gsq.cutsceneStart, gsq.startPos, () => {
          state.sideGaragePhase = "active";
          window.UIShell?.showMissionToast?.("Missão Secundária · Garagem", "Estaciona qualquer carro sob os holofotes (€400).");
          ctx.saveGame?.();
        });
        return true;
      }

      for (const sp of rt.posters) {
        if (Math.hypot(px - sp.x, pz - sp.z) < 3.0) {
          if (!Array.isArray(state.foundQrIds)) state.foundQrIds = [];
          const isNew = !state.foundQrIds.includes(sp.id);
          if (isNew) state.foundQrIds.push(sp.id);
          syncState(ctx);
          window.AudioEngine?.playUiClick?.();
          const acc = sp.acc;
          const qrCanvas = makeQrCanvas(acc.url, acc.handle, acc.caption, acc.badge, !!acc.sponsored);
          window.UIShell?.openQrPoster?.({
            dataUrl: qrCanvas.toDataURL("image/png"),
            handle: acc.handle,
            url: acc.url,
            spotName: sp.name,
            foundCount: state.foundQrIds.length,
            totalCount: rt.posters.length
          });
          if (isNew) ctx.saveGame?.();
          return true;
        }
      }
    }

    if (loc === "beggar_house" && sq) {
      if (Math.hypot(px - sq.wallInspectPos.x, pz - sq.wallInspectPos.z) < 3.4) {
        ctx.startCutscene?.(sq.cutsceneWall, sq.wallInspectPos, () => {
          if (state.sideBeggarPhase !== "done") {
            state.sideBeggarPhase = "done";
            state.money = (state.money || 0) + (sq.rewardHouse || 250);
            syncState(ctx);
            window.UIShell?.showMissionToast?.(
              "Casa do Mendigo Concluída!",
              `+${sq.rewardHouse || 250}€ · Santana, Nero Dancho, Delyk Desosa, DJ Samuka & YuriNR5!`
            );
            ctx.saveGame?.();
          }
        });
        return true;
      }
      if (Math.hypot(px - sq.yuriInspectPos.x, pz - sq.yuriInspectPos.z) < 2.6) {
        window.AudioEngine?.playUiClick?.();
        window.UIShell?.showNpcChatter?.(
          "Nero Dancho",
          "Estão aqui os nossos vinis e CDs todos: «Pele & Osso» do YuriNR5, «Visão» do Santana, «Sem Graça», «dD» do Delyk, os beats do DJ Samuka... e um papel a dizer «São Paulo - Lisboa»."
        );
        return true;
      }
      if (Math.hypot(px - 152.2, pz - 110.2) < 2.6) {
        const ae = window.AudioEngine;
        if (ae && ae.getCarRadioStations) {
          const stations = ae.getCarRadioStations() || [];
          const idx = stations.findIndex(s => s.isBandEasterEgg);
          if (idx >= 0) {
            const st = ae.setCarRadioStation?.(idx);
            window.UIShell?.showRadioBanner?.(st?.name, st?.currentBandTrack || st?.sub);
            onBandRadioTuned(ctx, st);
          }
        }
        return true;
      }
    }

    return false;
  }

  function finishForestChase(ctx, m3) {
    if (rt.chaseCompleted) return;
    rt.chaseCompleted = true;
    const { state, player } = ctx;
    detachCarCrew();
    window.UIShell?.setStakeoutProgress?.(null);

    if (state.drivingVehicle) {
      const dv = state.drivingVehicle;
      dv.speed = 0; dv.vx = 0; dv.vz = 0;
      state.drivingVehicle = null;
      state.vehicleMount = null;
      document.getElementById("hud-speedo")?.classList.remove("visible");
      window.AudioEngine?.setCarRadioActive?.(false);
    }

    const fy = ctx.getNPCGroundY ? ctx.getNPCGroundY(290.0, -156.0) : 0.4;
    player.pos.set(290.0, fy, -156.0);
    if (player.group) {
      player.group.visible = true;
      player.group.position.copy(player.pos);
    }
    rt.m3ForestRunners.forEach((ent, i) => {
      const ry = ctx.getNPCGroundY ? ctx.getNPCGroundY(288.0 + (i - 2) * 1.4, -155.0) : fy;
      ent.group.position.set(288.0 + (i - 2) * 1.4, ry, -155.0 + (i % 2) * 1.2);
      ent.group.rotation.y = 1.05;
      ent.group.visible = true;
      if (ent.setAnim) ent.setAnim("run", 1.35);
    });

    ctx.startCutscene?.(m3.cutsceneForestRun, { x: 298.0, y: fy, z: -160.0 }, () => {
      rt.m3ForestRunners.forEach(ent => { ent.group.visible = false; });
      if (rt.chaseCar) rt.chaseCar.visible = false;
      window.UIShell?.openVideoclipCut?.(() => {
        ctx.completeCurrentMission?.();
        ctx.seedTrafficNearPlayer?.();
      });
    });
  }

  function update(ctx, dt, elapsed) {
    const { state, refs, player } = ctx;
    if (!rt.initialized || !state || !refs) return;
    const sq = getSideQuestData();
    const gsq = getGarageSQData();
    const loc = refs.activeLocation;
    if (loc !== "exterior" && loc !== "beggar_house" && loc !== "elecuente" && loc !== "tasca") return;

    if (rt.wallRing && loc === "beggar_house") {
      rt.wallRing.visible = (state.sideBeggarPhase === "done");
    }
    rt.posters.forEach((p, i) => {
      if (p.ring) {
        const s = 1 + Math.sin(elapsed * 3.1 + i) * 0.08;
        p.ring.scale.set(s, s, 1);
      }
    });
    if (rt.noteMesh && rt.noteMesh.visible) {
      rt.noteMesh.children[0].position.y = Math.sin(elapsed * 4.2) * 0.03;
    }

    // Side Quest 1: Vigia no carro (Av. Ribeira das Naus)
    let hudBusy = false;
    if (loc === "exterior" && sq && state.sideBeggarPhase === "stakeout" && !state.cutscene) {
      const refPos = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
      const d = Math.hypot(refPos.x - sq.stakeoutCenter.x, refPos.z - sq.stakeoutCenter.z);
      if (state.drivingVehicle && d <= sq.stakeoutRadius) {
        rt.stakeoutTimer += dt;
        const pct = Math.min(100, Math.round((rt.stakeoutTimer / sq.stakeoutDuration) * 100));
        window.UIShell?.setStakeoutProgress?.(pct, "A vigiar o Mendigo de carro (Av. Ribeira das Naus)");
        hudBusy = true;
        if (rt.stakeoutTimer >= sq.stakeoutDuration) {
          rt.stakeoutTimer = 0;
          state.sideBeggarPhase = "note_dropped";
          syncState(ctx);
          ctx.startCutscene?.(sq.cutsceneStakeout, sq.restPos, () => ctx.saveGame?.());
        }
      } else {
        rt.stakeoutTimer = Math.max(0, rt.stakeoutTimer - dt * 0.5);
      }
    }

    // Side Quest 2: Garagem do Videoclip (€400)
    if (loc === "exterior" && gsq && state.sideGaragePhase === "active" && state.drivingVehicle && !state.cutscene) {
      const v = state.drivingVehicle;
      if (Math.hypot(v.pos.x - gsq.targetPos.x, v.pos.z - gsq.targetPos.z) < 4.5 && Math.abs(v.speed) < 6.0) {
        v.speed = 0;
        ctx.startCutscene?.(gsq.cutsceneEnd, gsq.targetPos, () => {
          state.sideGaragePhase = "done";
          state.money = (state.money || 0) + (gsq.reward || 400);
          window.UIShell?.showMissionToast?.("Garagem do Videoclip!", `+€${gsq.reward || 400} ganho pelas tomadas de carro.`);
          ctx.saveGame?.();
        });
      }
    }

    // M3: Transporte real do grupo dentro do carro + Encontro na Tasca do Cais + Perseguição até à Mata NE
    const m3 = window.MissionsData?.MISSIONS?.find(m => m.id === 3);
    if (m3 && state.missionId === 3 && loc === "exterior") {
      if (state.missionPhase === "drive_to_manager" || state.missionPhase === "chase_to_forest") {
        if (state.drivingVehicle && rt.attachedCar !== state.drivingVehicle) {
          detachCarCrew();
          rt.carCrewProxies.forEach(p => state.drivingVehicle.group.add(p));
          rt.attachedCar = state.drivingVehicle;
        } else if (!state.drivingVehicle && rt.attachedCar) {
          detachCarCrew();
        }
      }

      if (state.missionPhase === "drive_to_manager" && !state.cutscene) {
        const refPos = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
        const dBar = Math.hypot(refPos.x - m3.managerBarPos.x, refPos.z - m3.managerBarPos.z);
        window.UIShell?.setStakeoutProgress?.(
          Math.max(5, Math.min(100, Math.round(100 - Math.min(100, (dBar / 450) * 100)))),
          `Com o grupo rumo à Tasca do Cais (${Math.round(dBar)}m)`
        );
        hudBusy = true;
        if (dBar < 16.0) {
          if (state.drivingVehicle) {
            state.drivingVehicle.speed = 0;
            state.drivingVehicle.vx = 0;
            state.drivingVehicle.vz = 0;
          }
          rt.chaseCompleted = false;
          rt.chaseWpIdx = 0;
          if (ctx.locationGroups?.tasca) ctx.locationGroups.tasca.visible = true;
          if (rt.barEscapePig) {
            rt.barEscapePig.group.position.set(194.2, 0.14, 110.2);
            rt.barEscapePig.group.visible = true;
          }
          if (rt.chaseCar) {
            rt.chaseCar.position.set(190.72, 0.06, 112.0);
            rt.chaseCar.rotation.y = Math.PI;
            rt.chaseCar.visible = true;
          }
          ctx.startCutscene?.(m3.cutsceneBarEmpty, m3.managerBarPos, () => {
            if (ctx.locationGroups?.tasca) ctx.locationGroups.tasca.visible = (ctx.refs?.activeLocation === "tasca");
            if (rt.barEscapePig) rt.barEscapePig.group.visible = false;
            state.missionPhase = "chase_to_forest";
            syncState(ctx);
            window.UIShell?.refreshBriefing?.(3);
            window.UIShell?.showMissionToast?.(
              "Perseguição Iniciada!",
              "Segue o carro preto do Manager (Cabeça de Porco) até à Mata Nordeste!"
            );
            ctx.saveGame?.();
          });
        }
      } else if (state.missionPhase === "chase_to_forest" && !state.cutscene && rt.chaseCar) {
        rt.chaseCar.visible = true;
        const wp = CHASE_WAYPOINTS[Math.min(rt.chaseWpIdx, CHASE_WAYPOINTS.length - 1)];
        const cx = rt.chaseCar.position.x, cz = rt.chaseCar.position.z;
        const dx = wp.x - cx, dz = wp.z - cz;
        const dWp = Math.hypot(dx, dz);
        const refPos = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
        const dPlayer = Math.hypot(refPos.x - cx, refPos.z - cz);
        const dForest = Math.hypot(refPos.x - m3.forestPos.x, refPos.z - m3.forestPos.z);

        // Rubber-banding justo para perseguição cinematográfica jogável
        let spd = dPlayer > 65 ? 8.5 : (dPlayer < 22 ? 18.0 : 13.8);
        if (rt.chaseWpIdx >= CHASE_WAYPOINTS.length - 1 && dWp < 3.0) spd = 0;
        if (spd > 0 && dWp > 0.5) {
          const step = Math.min(dWp, spd * dt);
          rt.chaseCar.position.x += (dx / dWp) * step;
          rt.chaseCar.position.z += (dz / dWp) * step;
          const cy = ctx.getCarGroundY ? ctx.getCarGroundY(rt.chaseCar.position.x, rt.chaseCar.position.z) : 0.06;
          rt.chaseCar.position.y = cy;
          rt.chaseCar.rotation.y = Math.atan2(dx, dz);
        }
        if (dWp < 4.0 && rt.chaseWpIdx < CHASE_WAYPOINTS.length - 1) {
          rt.chaseWpIdx++;
        }

        const progPct = Math.round((rt.chaseWpIdx / (CHASE_WAYPOINTS.length - 1)) * 100);
        window.UIShell?.setStakeoutProgress?.(progPct, `Persegue o Carro do Porco (${Math.round(dPlayer)}m) · Mata NE`);
        hudBusy = true;

        if ((rt.chaseWpIdx >= CHASE_WAYPOINTS.length - 2 && dForest < 30.0) || dForest < 18.0) {
          finishForestChase(ctx, m3);
        }
      }
    }

    if (!hudBusy) window.UIShell?.setStakeoutProgress?.(null);

    if (state.cutscene && state.missionId === 3 && rt.barEscapePig?.group?.visible) {
      rt.barEscapePig.group.position.x -= 1.8 * dt;
      if (rt.barEscapePig.mixer) rt.barEscapePig.mixer.update(dt);
    }

    // Animação dos corredores na cutscene final M3 rumo à Mata
    if (state.cutscene && state.cutscene.shots && state.missionId === 3 && rt.m3ForestRunners[0]?.group?.visible) {
      rt.m3ForestRunners.forEach((rEnt, idx) => {
        rEnt.group.position.x += Math.sin(1.05) * 4.2 * dt;
        rEnt.group.position.z += Math.cos(1.05) * 4.2 * dt;
        if (ctx.getNPCGroundY) rEnt.group.position.y = ctx.getNPCGroundY(rEnt.group.position.x, rEnt.group.position.z);
        if (rEnt.mixer) rEnt.mixer.update(dt);
        else if (rEnt.model) rEnt.model.position.y = Math.abs(Math.sin(elapsed * 11 + idx)) * 0.08;
      });
    }

    // Relâmpago da Máscara de Porco (M2 2.º Piso VIP + M3 Bar Vazio / Mata)
    if (rt.pigFlashTimer > 0) {
      rt.pigFlashTimer = Math.max(0, rt.pigFlashTimer - dt);
      const flashOn = rt.pigFlashTimer > 0;
      if (rt.pigStalkerVip) rt.pigStalkerVip.group.visible = flashOn && (loc === "elecuente");
      if (rt.pigMaskVip) rt.pigMaskVip.visible = flashOn;
    } else {
      if (rt.pigStalkerVip && rt.pigStalkerVip.group.visible) rt.pigStalkerVip.group.visible = false;
      if (rt.pigMaskVip && rt.pigMaskVip.visible) rt.pigMaskVip.visible = false;
    }

    // Luzes pulsantes da Festa VIP no 2.º Piso do «Elocuente»
    if (loc === "elecuente" && state.hasVipBracelet && rt.vipLights.length > 0) {
      rt.vipLights.forEach((pl, i) => {
        pl.visible = true;
        pl.intensity = 1.8 + Math.sin(elapsed * (5.2 + i * 1.4) + i * 2.0) * 1.2;
      });
    } else if (rt.vipLights.length > 0 && rt.vipLights[0].visible) {
      rt.vipLights.forEach(pl => { pl.visible = false; });
    }

    // Animar todos os NPCs autónomos da expansão quando visíveis
    const isChainVisible = (obj) => {
      for (let cur = obj; cur; cur = cur.parent) if (!cur.visible) return false;
      return true;
    };
    for (let i = 0; i < rt.storyEntities.length; i++) {
      const ent = rt.storyEntities[i];
      if (!ent || !ent.group || !isChainVisible(ent.group)) continue;
      if (ent.mixer) ent.mixer.update(dt);
      if (ent.mode === "dance" && ent.model) {
        const beatPh = elapsed * 6.8 + (ent.phase || 0);
        ent.model.rotation.z = Math.sin(beatPh * 0.5) * 0.04;
        ent.model.position.y = Math.abs(Math.sin(beatPh)) * 0.015;
      }
    }
  }

  return {
    initWorld,
    syncState,
    update,
    handleInteractE,
    getPrompt,
    getSideRadarTarget,
    getChaseRadarTarget,
    triggerPigLightning,
    onBandRadioTuned,
    getStoryEntities: () => rt.storyEntities,
    makeQrCanvas,
    QR_POSTER_SPOTS
  };
})();
