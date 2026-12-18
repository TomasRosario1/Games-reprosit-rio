/* ============================================================================
   EXPANSÃO DE HISTÓRIA, SIDE QUEST «CASA DO MENDIGO», MÁSCARA DE PORCO & QR CODE
   - Side Quest 3 Fases: Ajudar Mendigo -> Pulseira VIP (Pensão Amor) ->
     Vigiar de carro (Av. Ribeira das Naus) -> Apanhar código (4105) -> Casa do Mendigo
   - Main Quest M2 (Banda 4 + 1 Yuri NR5 na Elecuente), M4 (Executivo da Label + Relâmpago
     com Máscara de Porco 3D), M5 (Grupo na Mata NE + Gravação Videoclip + Porco nas árvores)
   - Easter Eggs: Cartazes com QR Code escaneável real (Instagram do artista) + 107.9 FM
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
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  function computeFormatBitsL(maskIdx) {
    const data5 = (1 << 3) | (maskIdx & 7); // ECC L = 01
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

    // Versão 3-L (29×29, 55 dados + 15 ECC, até 53 bytes) ou Versão 4-L (33×33, 80 dados + 20 ECC, até 78 bytes)
    const ver = utf8.length <= 53 ? 3 : 4;
    const size = ver === 3 ? 29 : 33;
    const dataCap = ver === 3 ? 55 : 80;
    const ecLen = ver === 3 ? 15 : 20;
    const bytes = utf8.slice(0, dataCap - 2);

    const bits = [];
    const pushBits = (val, n) => {
      for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4); // Modo Byte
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
    while (dataBytes.length < dataCap) {
      dataBytes.push(padSeq[pi++ % 2]);
    }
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
          const dark = inBox && (
            dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
          );
          setRes(r, c, dark ? 1 : 0);
        }
      }
    };

    placeFinder(0, 0);
    placeFinder(0, size - 7);
    placeFinder(size - 7, 0);

    // Alignment pattern (V3: 22, V4: 26)
    const alignCoord = ver === 3 ? 22 : 26;
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
        setRes(alignCoord + dr, alignCoord + dc, dark ? 1 : 0);
      }
    }

    // Timing patterns + Dark Module
    for (let i = 8; i < size - 8; i++) {
      if (!reserved[6][i]) setRes(6, i, i % 2 === 0 ? 1 : 0);
      if (!reserved[i][6]) setRes(i, 6, i % 2 === 0 ? 1 : 0);
    }
    setRes(4 * ver + 9, 8, 1);

    // Reservar zonas de informação de formato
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

    // Preencher bits de dados em ziguezague
    let bitIdx = 0;
    let upward = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const r = upward ? (size - 1 - step) : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!reserved[r][c]) {
            const b = bitIdx < streamBits.length ? streamBits[bitIdx++] : 0;
            mat[r][c] = b;
          }
        }
      }
      upward = !upward;
    }

    // Escolher melhor máscara (avaliar as 8 máscaras padrão para máxima legibilidade na câmara)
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
      // Top-left strip
      const cA = [0, 1, 2, 3, 4, 5, 7, 8];
      cA.forEach((col, i) => { grid[8][col] = b(14 - i); });
      const rA = [7, 5, 4, 3, 2, 1, 0];
      rA.forEach((row, i) => { grid[row][8] = b(6 - i); });
      // Bottom-left + Top-right strip
      for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = b(14 - i);
      for (let i = 0; i < 8; i++) grid[8][size - 8 + i] = b(7 - i);
    };

    const evalPenalty = (grid) => {
      let score = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (grid[r][c] === grid[r][c - 1]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (grid[r][c] === grid[r - 1][c]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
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

    let bestGrid = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const g = mat.map((row, r) => row.map((v, c) => (!reserved[r][c] && maskFn[m](r, c)) ? (v ^ 1) : v));
      writeFormat(g, m);
      const sc = evalPenalty(g);
      if (sc < bestScore) {
        bestScore = sc;
        bestGrid = g;
      }
    }
    return bestGrid;
  }

  function makeQrCanvas(url, caption = "@odiopuronomeupeito") {
    const grid = encodeQrMatrix(url);
    const n = grid.length;
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = 640;
    const g = cv.getContext("2d");

    // Fundo estilo cartaz urbano / papel gasto da cena punk-rap de Lisboa
    g.fillStyle = "#efe9db";
    g.fillRect(0, 0, 512, 640);
    g.fillStyle = "#111218";
    g.fillRect(16, 16, 480, 96);
    g.strokeStyle = "#c7332e";
    g.lineWidth = 6;
    g.strokeRect(16, 16, 480, 608);

    g.fillStyle = "#f2b705";
    g.font = "bold 28px Helvetica, Arial, sans-serif";
    g.textAlign = "center";
    g.fillText("ÓDIO PURO NO MEU PEITO", 256, 54);
    g.fillStyle = "#f4f4f6";
    g.font = "bold 19px Helvetica, Arial, sans-serif";
    g.fillText("INSTAGRAM OFICIAL DO ARTISTA", 256, 88);

    // Zona limpa QR com quiet-zone branca de 4 módulos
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
          g.fillRect(
            Math.floor(boxX + (c + quiet) * cell),
            Math.floor(boxY + (r + quiet) * cell),
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
    }

    g.fillStyle = "#111218";
    g.font = "bold 26px Helvetica, Arial, sans-serif";
    g.fillText(caption, 256, 548);
    g.fillStyle = "#4b5563";
    g.font = "16px Helvetica, Arial, sans-serif";
    g.fillText("Aponta a câmara ou carrega em E para ampliar", 256, 586);
    return cv;
  }

  // ---------------- CARTAZES QR ESPALHADOS NO MAPA (EASTER EGG) ----------------
  const QR_POSTER_SPOTS = [
    { id: "qr_nero",      name: "Passeio · Casa de Nero (Oeste)",    x: -372.5, z: 54.0,   ry: Math.PI * 0.5 },
    { id: "qr_pink_w",    name: "Entrada Oeste da Pink Street",      x: -52.0,  z: 2.0,    ry: Math.PI * 0.35 },
    { id: "qr_musicbox",  name: "Porta do Bar «Music Box»",          x: -22.5,  z: -3.8,   ry: 0 },
    { id: "qr_pensao",    name: "Esplanada · Pensão Amor",           x: -74.0,  z: 22.5,   ry: 0.45 },
    { id: "qr_elecuente", name: "Entrada Discoteca «Elecuente»",     x: 204.5,  z: -5.5,   ry: -0.95 },
    { id: "qr_cais",      name: "Tasca do Cais / Passadiço Tejo",    x: 225.0,  z: 120.0,  ry: -Math.PI * 0.5 },
    { id: "qr_garagem",   name: "Pátio Nordeste · Garagem Videoclip",x: 158.0,  z: -165.0, ry: -0.45 },
    { id: "qr_mata",      name: "Trilho da Mata Nordeste",           x: 256.5,  z: -133.5, ry: -0.8 }
  ];

  // ---------------- ESTADO RUNTIME INTERNO ----------------
  const rt = {
    initialized: false,
    posterTex: null,
    posters: [],
    storyEntities: [],
    beggarNpc: null,
    noteMesh: null,
    houseDoorArrow: null,
    wallInspectMesh: null,
    beggarRadioMesh: null,
    vipGroup: null,
    vipLights: [],
    vipDancers: [],
    elecuenteBand: [],
    m4Group: null,
    m4PigMask: null,
    m4ExecNpc: null,
    m5Group: null,
    m5PigMask: null,
    m5Lights: [],
    stakeoutTimer: 0,
    pigFlashTimer: 0,
    lastFoundBeepTs: 0
  };

  function getSideQuestData() {
    return window.MissionsData?.BEGGAR_SIDE_QUEST || null;
  }

  function getInstData() {
    return window.MissionsData?.ARTIST_INSTAGRAM || {
      handle: "@odiopuronomeupeito",
      url: "https://www.instagram.com/odiopuronomeupeito/"
    };
  }

  // Máscara de Porco 3D estilizada (focinho rosa pálido, narinas pretas, orelhas caídas, fita escura)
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
    g.position.set(opts.x, opts.y, opts.z);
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
    return ent;
  }

  // Constrói todos os props de história, cartazes QR, festa VIP e NPCs da expansão
  function initWorld(ctx) {
    if (rt.initialized) {
      syncState(ctx);
      return;
    }
    const { THREE, scene, refs, locationGroups, getNPCGroundY, elToWorld, paToWorld } = ctx;
    if (!THREE || !scene) return;
    rt.initialized = true;

    const extParent = refs?.exteriorShellGroup || scene;
    const insta = getInstData();
    const sq = getSideQuestData();

    // 1. Cartazes QR do Instagram espalhados pelo mapa (mupis de rua com polygonOffset anti-z-fighting)
    const qrCv = makeQrCanvas(insta.url, insta.handle);
    const qrTex = new THREE.CanvasTexture(qrCv);
    qrTex.encoding = THREE.sRGBEncoding;
    rt.posterTex = qrTex;

    const postMat = new THREE.MeshStandardMaterial({ color: 0x1c202a, metalness: 0.65, roughness: 0.4 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.45, metalness: 0.2 });
    const posterMat = new THREE.MeshStandardMaterial({
      map: qrTex,
      roughness: 0.72,
      emissive: new THREE.Color(0x221d14),
      emissiveMap: qrTex,
      emissiveIntensity: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });

    rt.posters = QR_POSTER_SPOTS.map((sp, idx) => {
      const gy = getNPCGroundY ? getNPCGroundY(sp.x, sp.z) : 0.14;
      const g = new THREE.Group();
      g.position.set(sp.x, gy, sp.z);
      g.rotation.y = sp.ry || 0;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.35, 8), postMat);
      pole.position.y = 1.175;
      g.add(pole);

      const board = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.14, 0.08), frameMat);
      board.position.set(0, 1.62, 0);
      g.add(board);

      const faceF = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.05), posterMat);
      faceF.position.set(0, 1.62, 0.048); // >= 0.04m da caixa para zero z-fighting!
      g.add(faceF);

      const faceB = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.05), posterMat);
      faceB.position.set(0, 1.62, -0.048);
      faceB.rotation.y = Math.PI;
      g.add(faceB);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 22), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      g.add(ring);

      extParent.add(g);
      return { ...sp, index: idx + 1, y: gy, group: g, ring, ringMat };
    });

    // 2. NPC do Mendigo + Papel com Código (4105) + Indicador da Parede na Casa do Mendigo
    if (sq) {
      const bEnt = makeStoryNpc(ctx, {
        x: sq.initialPos.x,
        y: sq.initialPos.y,
        z: sq.initialPos.z,
        yaw: sq.initialPos.yaw,
        modelId: 12,
        anim: "idle",
        fallbackColor: 0x5c5346,
        parent: extParent
      });
      rt.storyEntities.push(bEnt);
      rt.beggarNpc = bEnt;

      // Papel dobrado caído no passeio com código
      const noteG = new THREE.Group();
      noteG.position.set(sq.notePos.x, sq.notePos.y + 0.05, sq.notePos.z);
      const paper = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.015, 0.20),
        new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xf2b705, emissiveIntensity: 0.45, roughness: 0.6 })
      );
      paper.rotation.y = 0.38;
      noteG.add(paper);
      const noteRing = new THREE.Mesh(
        new THREE.RingGeometry(0.35, 0.52, 24),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
      );
      noteRing.rotation.x = -Math.PI / 2;
      noteRing.position.y = -0.02;
      noteG.add(noteRing);
      noteG.visible = false;
      extParent.add(noteG);
      rt.noteMesh = noteG;

      // Aro azul/ciano na porta N.º 31 (Av. Ribeira das Naus)
      const doorMarker = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.78, 24),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })
      );
      doorMarker.rotation.x = -Math.PI / 2;
      doorMarker.position.set(sq.doorPos.x, 0.22, sq.doorPos.z + 0.65);
      doorMarker.visible = false;
      extParent.add(doorMarker);
      rt.houseDoorArrow = doorMarker;

      // Aro dourado frente à Parede de Investigação + Rádio Portátil dentro de beggar_house
      const bhGroup = locationGroups.beggar_house;
      if (bhGroup) {
        const wallRing = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 0.75, 24),
          new THREE.MeshBasicMaterial({ color: 0xf2b705, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
        );
        wallRing.rotation.x = -Math.PI / 2;
        wallRing.position.set(sq.wallInspectPos.x, 60.22, sq.wallInspectPos.z);
        bhGroup.add(wallRing);
        rt.wallInspectMesh = wallRing;
      }
    }

    // 3. Festa VIP na Pensão Amor (desbloqueada com a Pulseira VIP do Mendigo)
    if (locationGroups.pensao && paToWorld) {
      const vipG = new THREE.Group();
      const lightDefs = [
        { col: 0xec4899, lx: -2.0, lz: -1.8 },
        { col: 0x38bdf8, lx:  2.2, lz: -0.5 },
        { col: 0xf2b705, lx:  0.0, lz:  2.4 }
      ];
      lightDefs.forEach(ld => {
        const wp = paToWorld(ld.lx, ld.lz);
        const pl = new THREE.PointLight(ld.col, 2.2, 16, 1.6);
        pl.position.set(wp.x, 3.1, wp.z);
        pl.visible = false;
        vipG.add(pl);
        rt.vipLights.push(pl);
      });

      const dancerSpots = [
        { lx: -2.4, lz: -1.4, modelId: 5,  yaw: 0.6 },
        { lx: -0.6, lz:  2.2, modelId: 9,  yaw: 2.1 },
        { lx:  1.9, lz: -1.2, modelId: 15, yaw: -1.2 },
        { lx:  2.2, lz:  2.1, modelId: 18, yaw: -2.4 }
      ];
      dancerSpots.forEach(ds => {
        const wp = paToWorld(ds.lx, ds.lz);
        const dEnt = makeStoryNpc(ctx, {
          x: wp.x,
          y: 0.22,
          z: wp.z,
          yaw: ds.yaw,
          modelId: ds.modelId,
          anim: "dance",
          animSpeed: 1.15,
          fallbackColor: 0xec4899,
          parent: vipG
        });
        dEnt.locId = "pensao";
        rt.storyEntities.push(dEnt);
        rt.vipDancers.push(dEnt);
      });

      vipG.visible = false;
      locationGroups.pensao.add(vipG);
      rt.vipGroup = vipG;
    }

    // 4. Restantes 4 Membros da Banda no Palco da Elecuente (M2 com o grupo: 4 + 1 Yuri NR5)
    if (locationGroups.elecuente && elToWorld) {
      const stageSpots = [
        { name: "Tiago «Riffs» Silva",   lx: 1.8, lz: -4.2, modelId: 3 },
        { name: "Duarte «Grave» Mendes", lx: 1.8, lz: -2.0, modelId: 7 },
        { name: "Kiko «Bombo» Ferreira", lx: 1.8, lz:  2.4, modelId: 8 },
        { name: "Yuri NR5",              lx: 1.4, lz:  4.6, modelId: 13 }
      ];
      stageSpots.forEach(ss => {
        const wp = elToWorld(ss.lx, ss.lz);
        const ent = makeStoryNpc(ctx, {
          x: wp.x,
          y: 0.65,
          z: wp.z,
          yaw: -Math.PI * 0.5,
          modelId: ss.modelId,
          anim: "dance",
          animSpeed: 0.9,
          fallbackColor: 0x6d28d9,
          parent: locationGroups.elecuente
        });
        rt.storyEntities.push(ent);
        rt.elecuenteBand.push(ent);
      });
    }

    // 5. Cena M4 — Tiago (início M4) + Executivo da Label + Guarda-costas + Saco de Dinheiro + Máscara de Porco (oculta até relâmpago)
    const m4 = window.MissionsData?.MISSIONS?.find(m => m.id === 4);
    if (m4) {
      const m4g = new THREE.Group();
      const sgy = getNPCGroundY ? getNPCGroundY(m4.startPos.x, m4.startPos.z) : 0.14;
      const tiagoStart = makeStoryNpc(ctx, {
        x: m4.startPos.x,
        y: sgy,
        z: m4.startPos.z,
        yaw: -0.9,
        modelId: 3,
        anim: "talk",
        fallbackColor: 0xc7332e,
        parent: m4g
      });
      rt.storyEntities.push(tiagoStart);

      const gy = getNPCGroundY ? getNPCGroundY(m4.targetPos.x, m4.targetPos.z) : 0.14;
      const execEnt = makeStoryNpc(ctx, {
        x: m4.targetPos.x,
        y: gy,
        z: m4.targetPos.z,
        yaw: 0.65,
        modelId: 4,
        anim: "idle",
        fallbackColor: 0x111827,
        parent: m4g
      });
      rt.storyEntities.push(execEnt);
      rt.m4ExecNpc = execEnt;

      const pigM4 = createPigMaskMesh(THREE);
      pigM4.position.set(0, 1.59, 0.03);
      execEnt.group.add(pigM4);
      rt.m4PigMask = pigM4;

      // Saco de dinheiro aos pés do Executivo
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.34, 0.42),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xf2b705, emissiveIntensity: 0.25, roughness: 0.55 })
      );
      bag.position.set(m4.targetPos.x + 0.72, gy + 0.17, m4.targetPos.z + 0.45);
      bag.rotation.y = -0.4;
      m4g.add(bag);

      // 2 Seguranças da Label
      [{ dx: -1.6, dz: -0.9, m: 6 }, { dx: 1.5, dz: -1.1, m: 16 }].forEach(gd => {
        const gEnt = makeStoryNpc(ctx, {
          x: m4.targetPos.x + gd.dx,
          y: gy,
          z: m4.targetPos.z + gd.dz,
          yaw: 0.5,
          modelId: gd.m,
          anim: "idle",
          fallbackColor: 0x1f2937,
          parent: m4g
        });
        rt.storyEntities.push(gEnt);
      });

      m4g.visible = false;
      extParent.add(m4g);
      rt.m4Group = m4g;
    }

    // 6. Cena M5 — Grupo inteiro junto à Mata NE + Equipamento de Videoclip + Porco entre as árvores
    const m5 = window.MissionsData?.MISSIONS?.find(m => m.id === 5);
    if (m5) {
      const m5g = new THREE.Group();
      // Grupo na entrada (letra V)
      const sy = getNPCGroundY ? getNPCGroundY(m5.startPos.x, m5.startPos.z) : 0.14;
      [
        { dx: -1.5, dz:  0.8, m: 3,  y: -0.8 },
        { dx: -0.4, dz: -1.2, m: 7,  y: -1.1 },
        { dx:  1.4, dz: -0.6, m: 8,  y: -2.0 },
        { dx:  1.8, dz:  1.0, m: 13, y: -2.4 }
      ].forEach(sp => {
        const bEnt = makeStoryNpc(ctx, {
          x: m5.startPos.x + sp.dx,
          y: sy,
          z: m5.startPos.z + sp.dz,
          yaw: sp.y,
          modelId: sp.m,
          anim: "talk",
          fallbackColor: 0x3b82f6,
          parent: m5g
        });
        rt.storyEntities.push(bEnt);
      });

      // Set de gravação na clareira da Mata (letra F)
      const ty = getNPCGroundY ? getNPCGroundY(m5.targetPos.x, m5.targetPos.z) : m5.targetPos.y;
      [
        { dx: -2.4, dz:  1.6, m: 3,  y: 0.9 },
        { dx:  2.2, dz:  1.5, m: 7,  y: -0.8 },
        { dx: -1.8, dz: -1.4, m: 8,  y: 0.4 },
        { dx:  0.2, dz: -1.8, m: 13, y: 0.1 }
      ].forEach(sp => {
        const cy = getNPCGroundY ? getNPCGroundY(m5.targetPos.x + sp.dx, m5.targetPos.z + sp.dz) : ty;
        const cEnt = makeStoryNpc(ctx, {
          x: m5.targetPos.x + sp.dx,
          y: cy,
          z: m5.targetPos.z + sp.dz,
          yaw: sp.y,
          modelId: sp.m,
          anim: "idle",
          fallbackColor: 0xef4444,
          parent: m5g
        });
        rt.storyEntities.push(cEnt);
      });

      // Câmara de cinema em tripé + dois holofotes de rodagem
      const camHead = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.34, 0.65),
        new THREE.MeshStandardMaterial({ color: 0x111318, metalness: 0.6, roughness: 0.35 })
      );
      camHead.position.set(m5.targetPos.x - 1.2, ty + 1.48, m5.targetPos.z + 3.1);
      m5g.add(camHead);
      const camLeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.42, 1.42, 6),
        new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.6 })
      );
      camLeg.position.set(m5.targetPos.x - 1.2, ty + 0.71, m5.targetPos.z + 3.1);
      m5g.add(camLeg);

      const spotL1 = new THREE.PointLight(0xfff1cc, 2.6, 22, 1.5);
      spotL1.position.set(m5.targetPos.x - 3.0, ty + 3.2, m5.targetPos.z + 2.8);
      m5g.add(spotL1);
      rt.m5Lights.push(spotL1);

      // Figura escura da Label com a máscara de porco escondida entre as árvores da mata
      const stalkX = 315.5, stalkZ = -173.5;
      const stalkY = getNPCGroundY ? getNPCGroundY(stalkX, stalkZ) : ty + 0.8;
      const stalker = makeStoryNpc(ctx, {
        x: stalkX,
        y: stalkY,
        z: stalkZ,
        yaw: 2.35,
        modelId: 4,
        anim: "idle",
        fallbackColor: 0x090a0f,
        parent: m5g
      });
      rt.storyEntities.push(stalker);

      const pigM5 = createPigMaskMesh(THREE);
      pigM5.position.set(0, 1.59, 0.03);
      stalker.group.add(pigM5);
      rt.m5PigMask = pigM5;

      const flashSpot = new THREE.PointLight(0xdbeafe, 4.5, 28, 1.2);
      flashSpot.position.set(stalkX - 1.2, stalkY + 2.8, stalkZ + 1.5);
      flashSpot.visible = false;
      m5g.add(flashSpot);
      rt.m5Lights.push(flashSpot);

      m5g.visible = false;
      extParent.add(m5g);
      rt.m5Group = m5g;
    }

    syncState(ctx);
  }

  function syncState(ctx) {
    const { state, refs } = ctx;
    if (!state || !rt.initialized) return;
    const sq = getSideQuestData();
    const phase = state.sideBeggarPhase || "idle";
    const foundSet = new Set(state.foundQrIds || []);

    // Atualizar anéis dos cartazes QR (azul antes de encontrar, verde depois)
    rt.posters.forEach(p => {
      if (p.ringMat) p.ringMat.color.setHex(foundSet.has(p.id) ? 0x2ed573 : 0x38bdf8);
    });

    // Posição & visibilidade do Mendigo consoante fase da Side Quest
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

    // Festa VIP da Pensão Amor
    const isPensao = (refs?.activeLocation === "pensao");
    const vipActive = !!state.hasVipBracelet;
    if (rt.vipGroup) rt.vipGroup.visible = vipActive;
    rt.vipLights.forEach(pl => { pl.visible = vipActive && isPensao; });

    // Grupos M4 / M5 no exterior
    if (rt.m4Group) rt.m4Group.visible = (state.missionId === 4);
    if (rt.m5Group) rt.m5Group.visible = (state.missionId >= 5);

    // Sincronizar visibilidade do portal exterior da Casa do Mendigo (N.º 31)
    const bhPortal = ctx.doorPortals?.find(d => d.id === "beggar_house");
    if (bhPortal && bhPortal.extCone) {
      bhPortal.extCone.visible = (refs?.activeLocation === "exterior") && (phase === "unlocked_house" || phase === "done");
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
        "Sintonizaste a Rádio Pirata a passar as faixas de «Ódio Puro no Meu Peito»!"
      );
      ctx.saveGame?.();
    }
  }

  function getSideRadarTarget(ctx) {
    const { state } = ctx;
    const sq = getSideQuestData();
    if (!state || !sq) return null;
    const p = state.sideBeggarPhase || "idle";
    if (p === "idle") return { x: sq.initialPos.x, z: sq.initialPos.z, letter: "?" };
    if (p === "stakeout") return { x: sq.stakeoutCenter.x, z: sq.stakeoutCenter.z, letter: "?" };
    if (p === "note_dropped") return { x: sq.notePos.x, z: sq.notePos.z, letter: "?" };
    if (p === "have_code") return { x: sq.doorPos.x, z: sq.doorPos.z, letter: "?" };
    if (p === "unlocked_house") return { x: sq.wallInspectPos.x, z: sq.wallInspectPos.z, letter: "?" };
    return null;
  }

  function getPrompt(ctx) {
    const { player, state, refs } = ctx;
    if (!player || !state || !refs) return null;
    const loc = refs.activeLocation;
    const sq = getSideQuestData();
    const px = player.pos.x, pz = player.pos.z;
    const phase = state.sideBeggarPhase || "idle";

    if (loc === "exterior" && sq && !state.drivingVehicle) {
      if (phase === "idle" && Math.hypot(px - sq.initialPos.x, pz - sq.initialPos.z) < 3.4) {
        return "[E] Ajudar Mendigo da Rua";
      }
      if (phase === "stakeout") {
        const dStake = Math.hypot(px - sq.stakeoutCenter.x, pz - sq.stakeoutCenter.z);
        if (dStake < sq.stakeoutRadius) {
          return "Entra num carro (Tecla F) aqui perto para vigiar o Mendigo sem dar nas vistas";
        }
      }
      if (phase === "note_dropped" && Math.hypot(px - sq.notePos.x, pz - sq.notePos.z) < 3.2) {
        return "[E] Apanhar papel caído com código";
      }
      if (phase === "have_code" && Math.hypot(px - sq.doorPos.x, pz - sq.doorPos.z) < 3.4) {
        return "[E] Inserir código na porta N.º 31 (Casa do Mendigo)";
      }
    }

    if (loc === "exterior" && !state.drivingVehicle) {
      for (const sp of rt.posters) {
        if (Math.hypot(px - sp.x, pz - sp.z) < 3.0) {
          return `[E] Ver Cartaz QR · Instagram (${sp.index}/${rt.posters.length})`;
        }
      }
    }

    if (loc === "beggar_house" && sq && !state.drivingVehicle) {
      if (Math.hypot(px - sq.wallInspectPos.x, pz - sq.wallInspectPos.z) < 3.4) {
        return phase === "done"
          ? "[E] Rever Parede de Investigação da Banda"
          : "[E] Examinar Parede de Investigação";
      }
      if (Math.hypot(px - 152.2, pz - 110.2) < 2.6) {
        return "[E] Sintonizar Rádio Portátil · 107.9 FM (Banda)";
      }
    }

    return null;
  }

  function handleInteractE(ctx) {
    const { player, state, refs } = ctx;
    if (!player || !state || !refs || state.drivingVehicle) return false;
    const loc = refs.activeLocation;
    const sq = getSideQuestData();
    const px = player.pos.x, pz = player.pos.z;
    const phase = state.sideBeggarPhase || "idle";

    if (loc === "exterior" && sq) {
      // Fase 0: Ajudar o Mendigo -> ganha Pulseira VIP e começa vigia de carro
      if (phase === "idle" && Math.hypot(px - sq.initialPos.x, pz - sq.initialPos.z) < 3.4) {
        state.hasVipBracelet = true;
        state.sideBeggarPhase = "stakeout";
        rt.stakeoutTimer = 0;
        syncState(ctx);
        window.AudioEngine?.playUiClick?.();
        window.UIShell?.showMissionToast?.(
          "Pulseira VIP Desbloqueada!",
          "Festa na Pensão Amor ativada (bebidas €0). Segue o ? ciano e vigia o mendigo num carro!"
        );
        ctx.startCutscene?.(sq.cutsceneHelp, sq.initialPos, () => {
          ctx.saveGame?.();
        });
        return true;
      }

      // Fase 2: Apanhar o papel caído com o código 4105
      if (phase === "note_dropped" && Math.hypot(px - sq.notePos.x, pz - sq.notePos.z) < 3.2) {
        state.sideBeggarPhase = "have_code";
        syncState(ctx);
        window.AudioEngine?.playKeypadBeep?.("key");
        window.UIShell?.showMissionToast?.(
          "Código Anotado: 4105",
          "O papel tem o código 4105 rabiscado. Aproxima-te da porta N.º 31 para destrancar!"
        );
        ctx.saveGame?.();
        return true;
      }

      // Fase 3: Inserir o código no teclado da porta N.º 31
      if (phase === "have_code" && Math.hypot(px - sq.doorPos.x, pz - sq.doorPos.z) < 3.4) {
        window.UIShell?.openKeypad?.({
          title: "Porta N.º 31 · Av. Ribeira das Naus",
          hint: `Papel do Mendigo: ${sq.code}`,
          expected: sq.code,
          onSuccess: () => {
            state.sideBeggarPhase = "unlocked_house";
            syncState(ctx);
            window.AudioEngine?.playKeypadBeep?.("ok");
            window.UIShell?.showMissionToast?.(
              "Porta Destrancada!",
              "Entraste na Casa do Mendigo. Examina a parede de investigação lá dentro!"
            );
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

      // Cartazes QR do Instagram espalhados pelo mapa
      for (const sp of rt.posters) {
        if (Math.hypot(px - sp.x, pz - sp.z) < 3.0) {
          if (!Array.isArray(state.foundQrIds)) state.foundQrIds = [];
          const isNew = !state.foundQrIds.includes(sp.id);
          if (isNew) state.foundQrIds.push(sp.id);
          syncState(ctx);
          window.AudioEngine?.playUiClick?.();
          const insta = getInstData();
          const qrCanvas = makeQrCanvas(insta.url, insta.handle);
          window.UIShell?.openQrPoster?.({
            dataUrl: qrCanvas.toDataURL("image/png"),
            handle: insta.handle,
            url: insta.url,
            spotName: sp.name,
            foundCount: state.foundQrIds.length,
            totalCount: rt.posters.length
          });
          if (isNew) ctx.saveGame?.();
          return true;
        }
      }
    }

    // Interior: Casa do Mendigo -> Parede de Investigação & Rádio Portátil
    if (loc === "beggar_house" && sq) {
      if (Math.hypot(px - sq.wallInspectPos.x, pz - sq.wallInspectPos.z) < 3.4) {
        ctx.startCutscene?.(sq.cutsceneWall, sq.wallInspectPos, () => {
          if (state.sideBeggarPhase !== "done") {
            state.sideBeggarPhase = "done";
            state.money = (state.money || 0) + (sq.rewardHouse || 250);
            syncState(ctx);
            window.UIShell?.showMissionToast?.(
              "Casa do Mendigo Concluída!",
              `+${sq.rewardHouse || 250}€ · Descobriste o plano da Label contra os 4 + 1 Yuri NR5!`
            );
            ctx.saveGame?.();
          }
        });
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

  function update(ctx, dt, elapsed) {
    const { state, refs, player } = ctx;
    if (!rt.initialized || !state || !refs) return;
    const sq = getSideQuestData();
    const loc = refs.activeLocation;

    // 1. Animação do anel dos cartazes QR e do papel caído
    rt.posters.forEach((p, i) => {
      if (p.ring) {
        const s = 1 + Math.sin(elapsed * 3.1 + i) * 0.08;
        p.ring.scale.set(s, s, 1);
      }
    });
    if (rt.noteMesh && rt.noteMesh.visible) {
      rt.noteMesh.children[0].position.y = Math.sin(elapsed * 4.2) * 0.03;
    }

    // 2. Vigia no Carro (Fase 1 da Side Quest «Casa do Mendigo»)
    if (loc === "exterior" && sq && state.sideBeggarPhase === "stakeout" && !state.cutscene) {
      const refPos = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
      const d = Math.hypot(refPos.x - sq.stakeoutCenter.x, refPos.z - sq.stakeoutCenter.z);
      if (state.drivingVehicle && d <= sq.stakeoutRadius) {
        rt.stakeoutTimer += dt;
        const pct = Math.min(100, Math.round((rt.stakeoutTimer / sq.stakeoutDuration) * 100));
        window.UIShell?.setStakeoutProgress?.(pct, "A vigiar o Mendigo de carro (Av. Ribeira das Naus)");
        if (rt.stakeoutTimer >= sq.stakeoutDuration) {
          rt.stakeoutTimer = 0;
          window.UIShell?.setStakeoutProgress?.(null);
          state.sideBeggarPhase = "note_dropped";
          syncState(ctx);
          ctx.startCutscene?.(sq.cutsceneStakeout, sq.restPos, () => {
            ctx.saveGame?.();
          });
        }
      } else {
        rt.stakeoutTimer = Math.max(0, rt.stakeoutTimer - dt * 0.5);
        window.UIShell?.setStakeoutProgress?.(null);
      }
    } else {
      window.UIShell?.setStakeoutProgress?.(null);
    }

    // 3. Relâmpago da Máscara de Porco (M4 & M5)
    if (rt.pigFlashTimer > 0) {
      rt.pigFlashTimer = Math.max(0, rt.pigFlashTimer - dt);
      const flashOn = rt.pigFlashTimer > 0;
      if (rt.m4PigMask) rt.m4PigMask.visible = flashOn;
      if (rt.m5PigMask) rt.m5PigMask.visible = flashOn;
      if (rt.m5Lights[1]) rt.m5Lights[1].visible = flashOn;
    } else {
      if (rt.m4PigMask && rt.m4PigMask.visible) rt.m4PigMask.visible = false;
      if (rt.m5PigMask && rt.m5PigMask.visible) rt.m5PigMask.visible = false;
      if (rt.m5Lights[1] && rt.m5Lights[1].visible) rt.m5Lights[1].visible = false;
    }

    // 4. Luzes pulsantes da Festa VIP na Pensão Amor
    if (loc === "pensao" && state.hasVipBracelet && rt.vipLights.length > 0) {
      rt.vipLights.forEach((pl, i) => {
        pl.visible = true;
        pl.intensity = 1.6 + Math.sin(elapsed * (5.2 + i * 1.4) + i * 2.0) * 1.1;
      });
    } else if (rt.vipLights.length > 0 && rt.vipLights[0].visible) {
      rt.vipLights.forEach(pl => { pl.visible = false; });
    }

    // 5. Animação autónoma dos NPCs/Banda/VIP desta expansão (sem poluir ctx.npcs/ctx.clubDancers)
    const isParentChainVisible = (obj) => {
      for (let cur = obj; cur; cur = cur.parent) {
        if (!cur.visible) return false;
      }
      return true;
    };
    for (let i = 0; i < rt.storyEntities.length; i++) {
      const ent = rt.storyEntities[i];
      if (!ent || !ent.group || !isParentChainVisible(ent.group)) continue;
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
    triggerPigLightning,
    onBandRadioTuned,
    getStoryEntities: () => rt.storyEntities,
    makeQrCanvas,
    QR_POSTER_SPOTS
  };
})();
