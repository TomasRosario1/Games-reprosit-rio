/* ============================================================================
   PERSONAGENS CUSTOMIZADOS A PARTIR DAS TEXTURAS REAIS DO UTILIZADOR
   - 11 texturas reais (BikerB, bodyg1, bodyg2, face, head8bit, omoboat,
     player2, player4, player7, player9, poolplayer)
   - 3 variantes distintas de cor por personagem (rosto/pele, camisa, calças, sapatos)
   - Total: 11 × 3 = 33 personagens 3D articulados com animação procedural
   ============================================================================ */
window.CustomTextureChars = (() => {
  "use strict";

  const TEX_BASE = "../assets/textures/chars/";

  const ARCHETYPES = [
    {
      id: "biker_b",
      file: "BikerB.png",
      label: "Motard Cobra",
      groupId: "chunga",
      height: 1.84,
      crop: {
        face:  { x: 0.50, y: 0.09, w: 0.50, h: 0.25 },
        hair:  { x: 0.00, y: 0.00, w: 0.46, h: 0.22 },
        shirt: { x: 0.00, y: 0.63, w: 0.96, h: 0.36 },
        pants: { x: 0.00, y: 0.24, w: 0.46, h: 0.36 },
        shoes: { x: 0.50, y: 0.46, w: 0.48, h: 0.17 }
      },
      variants: [
        { label: "Couro Original",   face: "#d9a98c", shirt: "#2b2f33", pants: "#1f252c", shoes: "#202022" },
        { label: "Casaco Bordô",     face: "#b67c5a", shirt: "#7a2330", pants: "#2b3a4a", shoes: "#4d3524" },
        { label: "Tropa & Ganga",    face: "#e3bfa5", shirt: "#4c5f42", pants: "#2d4c73", shoes: "#c8b28e" }
      ]
    },
    {
      id: "bodyg1",
      file: "bodyg1.png",
      label: "Segurança Azul",
      groupId: "chunga",
      height: 1.92,
      crop: {
        face:  { x: 0.48, y: 0.74, w: 0.52, h: 0.26 },
        hair:  { x: 0.46, y: 0.65, w: 0.54, h: 0.10 },
        shirt: { x: 0.00, y: 0.02, w: 0.50, h: 0.54 },
        pants: { x: 0.00, y: 0.58, w: 0.44, h: 0.40 },
        shoes: { x: 0.54, y: 0.00, w: 0.46, h: 0.13 }
      },
      variants: [
        { label: "Azul Noturno",     face: "#8b5c42", shirt: "#243044", pants: "#1b2533", shoes: "#dcdcdc" },
        { label: "Preto Tático",     face: "#c99672", shirt: "#25262a", pants: "#383634", shoes: "#1f2023" },
        { label: "Verde Lisboa",     face: "#68422f", shirt: "#2d5244", pants: "#27313d", shoes: "#d4c3a3" }
      ]
    },
    {
      id: "bodyg2",
      file: "bodyg2.png",
      label: "Segurança Castanho",
      groupId: "chunga",
      height: 1.90,
      crop: {
        face:  { x: 0.48, y: 0.74, w: 0.52, h: 0.26 },
        hair:  { x: 0.46, y: 0.65, w: 0.54, h: 0.10 },
        shirt: { x: 0.00, y: 0.02, w: 0.50, h: 0.54 },
        pants: { x: 0.00, y: 0.58, w: 0.44, h: 0.40 },
        shoes: { x: 0.54, y: 0.00, w: 0.46, h: 0.15 }
      },
      variants: [
        { label: "Castanho Classic", face: "#9b6b52", shirt: "#4e3428", pants: "#1d2228", shoes: "#c99d59" },
        { label: "Cinza Urbano",     face: "#dfb394", shirt: "#555c66", pants: "#26384d", shoes: "#2c2f34" },
        { label: "Mostarda & Preto", face: "#6d4531", shirt: "#9d7329", pants: "#1c1f24", shoes: "#e2e2e0" }
      ]
    },
    {
      id: "face_classic",
      file: "face.png",
      label: "Morador da Baixa",
      groupId: "normal",
      height: 1.78,
      crop: {
        face:  { x: 0.44, y: 0.14, w: 0.56, h: 0.78 },
        hair:  { x: 0.00, y: 0.00, w: 0.48, h: 0.42 },
        shirt: null,
        pants: null,
        shoes: null
      },
      variants: [
        { label: "Azul Ganga",       face: "#8d5b42", shirt: "#356199", pants: "#28303b", shoes: "#d9d9d9" },
        { label: "Branco Verão",     face: "#cf9e7e", shirt: "#d8d4cc", pants: "#6a5a46", shoes: "#5a3c28" },
        { label: "Terracota",        face: "#6a422d", shirt: "#b85c3d", pants: "#1f242c", shoes: "#b89c68" }
      ]
    },
    {
      id: "head8bit",
      file: "head8bit.png",
      label: "Veterano do Cais",
      groupId: "normal",
      height: 1.80,
      crop: {
        face:  { x: 0.44, y: 0.18, w: 0.56, h: 0.72 },
        hair:  { x: 0.08, y: 0.08, w: 0.44, h: 0.48 },
        shirt: null,
        pants: null,
        shoes: null
      },
      variants: [
        { label: "Verde Tropa",      face: "#7c5138", shirt: "#4a6345", pants: "#2e3136", shoes: "#c8a165" },
        { label: "Azul Marinho",     face: "#bd8968", shirt: "#284066", pants: "#8e8370", shoes: "#22252a" },
        { label: "Bordô Noite",      face: "#593827", shirt: "#732c3d", pants: "#1e2a38", shoes: "#e0e0e0" }
      ]
    },
    {
      id: "omoboat",
      file: "omoboat.png",
      label: "Homem do Tejo",
      groupId: "normal",
      height: 1.76,
      crop: {
        face:  { x: 0.40, y: 0.04, w: 0.60, h: 0.30 },
        hair:  { x: 0.00, y: 0.00, w: 0.45, h: 0.20 },
        shirt: { x: 0.00, y: 0.38, w: 0.68, h: 0.22 },
        pants: { x: 0.00, y: 0.70, w: 0.76, h: 0.29 },
        shoes: { x: 0.72, y: 0.38, w: 0.28, h: 0.20 }
      },
      variants: [
        { label: "Preto & Xadrez",   face: "#d4a482", shirt: "#2b2f35", pants: "#6a7b7e", shoes: "#c6ccd1" },
        { label: "Azul Cais",        face: "#b07855", shirt: "#295580", pants: "#4a4339", shoes: "#d5c7a8" },
        { label: "Cobre & Ganga",    face: "#e3bc9d", shirt: "#9d5736", pants: "#2d4563", shoes: "#24262b" }
      ]
    },
    {
      id: "player2",
      file: "player2.png",
      label: "Executivo Azul",
      groupId: "beto",
      height: 1.82,
      crop: {
        face:  { x: 0.52, y: 0.06, w: 0.48, h: 0.38 },
        hair:  { x: 0.50, y: 0.00, w: 0.48, h: 0.14 },
        shirt: { x: 0.00, y: 0.46, w: 0.70, h: 0.54 },
        pants: { x: 0.00, y: 0.00, w: 0.20, h: 0.30 },
        shoes: { x: 0.00, y: 0.14, w: 0.20, h: 0.18 }
      },
      variants: [
        { label: "Fato Azul",        face: "#cf9e79", shirt: "#526996", pants: "#2b3038", shoes: "#1e1f22" },
        { label: "Fato Bege",        face: "#9f6f51", shirt: "#bda888", pants: "#3e4d5e", shoes: "#5d3b26" },
        { label: "Fato Verde",       face: "#e1b898", shirt: "#386b58", pants: "#252930", shoes: "#4b4b4f" }
      ]
    },
    {
      id: "player4",
      file: "player4.png",
      label: "Xadrez Vermelho",
      groupId: "indie",
      height: 1.79,
      crop: {
        face:  { x: 0.52, y: 0.06, w: 0.48, h: 0.38 },
        hair:  { x: 0.50, y: 0.00, w: 0.48, h: 0.14 },
        shirt: { x: 0.30, y: 0.50, w: 0.40, h: 0.48 },
        pants: { x: 0.00, y: 0.38, w: 0.29, h: 0.60 },
        shoes: { x: 0.00, y: 0.00, w: 0.29, h: 0.34 }
      },
      variants: [
        { label: "Bordô & Tartan",   face: "#cf9d78", shirt: "#8d2838", pants: "#9e2b2b", shoes: "#c9beb4" },
        { label: "Mostarda & Azul",  face: "#a47052", shirt: "#c49430", pants: "#2b4a70", shoes: "#302b28" },
        { label: "Petroleo & Cinza", face: "#e5bea0", shirt: "#28666e", pants: "#4d535c", shoes: "#dcdcdc" }
      ]
    },
    {
      id: "player7",
      file: "player7.png",
      label: "Mascarado Hóquei",
      groupId: "alternativo",
      height: 1.86,
      crop: {
        face:  { x: 0.52, y: 0.04, w: 0.48, h: 0.42 },
        hair:  { x: 0.50, y: 0.00, w: 0.45, h: 0.14 },
        shirt: { x: 0.30, y: 0.50, w: 0.40, h: 0.48 },
        pants: { x: 0.00, y: 0.38, w: 0.29, h: 0.60 },
        shoes: { x: 0.00, y: 0.00, w: 0.29, h: 0.36 }
      },
      variants: [
        { label: "Fato Verde Sálvia",face: "#e3d6b8", shirt: "#5e766b", pants: "#4e645b", shoes: "#d6d4cc" },
        { label: "Fato Laranja",     face: "#d4c3b4", shirt: "#c26430", pants: "#383d46", shoes: "#222428" },
        { label: "Fato Roxo Noite",  face: "#cfd9de", shirt: "#5b3b75", pants: "#262c38", shoes: "#c8b58a" }
      ]
    },
    {
      id: "player9",
      file: "player9.png",
      label: "Fato Riscas",
      groupId: "beto",
      height: 1.83,
      crop: {
        face:  { x: 0.52, y: 0.06, w: 0.48, h: 0.38 },
        hair:  { x: 0.50, y: 0.00, w: 0.48, h: 0.14 },
        shirt: { x: 0.30, y: 0.50, w: 0.40, h: 0.48 },
        pants: { x: 0.00, y: 0.38, w: 0.29, h: 0.60 },
        shoes: { x: 0.00, y: 0.00, w: 0.29, h: 0.34 }
      },
      variants: [
        { label: "Grafite Riscas",   face: "#cf9e7a", shirt: "#3e4248", pants: "#33373d", shoes: "#202226" },
        { label: "Azul Petróleo",    face: "#9e6d50", shirt: "#284c66", pants: "#22364a", shoes: "#6e472c" },
        { label: "Ameixa & Preto",   face: "#e4be9e", shirt: "#633852", pants: "#24262b", shoes: "#c9c4ba" }
      ]
    },
    {
      id: "poolplayer",
      file: "poolplayer.png",
      label: "Hoodie da Esquina",
      groupId: "emo",
      height: 1.77,
      crop: {
        face:  { x: 0.64, y: 0.06, w: 0.36, h: 0.32 },
        hair:  { x: 0.62, y: 0.00, w: 0.38, h: 0.14 },
        shirt: { x: 0.12, y: 0.52, w: 0.44, h: 0.46 },
        pants: { x: 0.72, y: 0.50, w: 0.28, h: 0.48 },
        shoes: { x: 0.00, y: 0.20, w: 0.29, h: 0.16 }
      },
      variants: [
        { label: "Hoodie Marinho",   face: "#7c5138", shirt: "#222952", pants: "#26303d", shoes: "#d4ab62" },
        { label: "Hoodie Rosa Club", face: "#c99674", shirt: "#a33d6e", pants: "#1f242c", shoes: "#e5e5e5" },
        { label: "Hoodie Musgo",     face: "#5a3a29", shirt: "#3e6145", pants: "#635a4b", shoes: "#b85c38" }
      ]
    }
  ];

  // Cache de imagens base (1 fetch por PNG) e texturas CanvasTexture por (charIdx, variantIdx, part)
  const imgCache = new Map();
  const pendingCallbacks = new Map();
  const texCache = new Map();

  function loadCharImage(file, onReady) {
    const existing = imgCache.get(file);
    if (existing) {
      if (existing.complete && existing.naturalWidth > 0) {
        onReady(existing);
      } else {
        const list = pendingCallbacks.get(file) || [];
        list.push(onReady);
        pendingCallbacks.set(file, list);
      }
      return;
    }

    const list = [onReady];
    pendingCallbacks.set(file, list);

    const startLoad = (attempt = 0) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        imgCache.set(file, img);
        const cbs = pendingCallbacks.get(file) || [];
        pendingCallbacks.delete(file);
        cbs.forEach(fn => { try { fn(img); } catch (_) {} });
      };
      img.onerror = () => {
        if (attempt < 2) {
          setTimeout(() => startLoad(attempt + 1), 300);
        } else {
          pendingCallbacks.delete(file);
        }
      };
      img.src = TEX_BASE + file + (attempt > 0 ? `?r=${attempt}` : "");
    };
    startLoad(0);
  }

  function hexToRgb(hex) {
    const clean = String(hex || "#888888").replace("#", "");
    const n = parseInt(clean, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  // Pinta textura 128×128 preservando detalhe/luminância da foto original e aplicando a cor da variante
  function bakePartCanvas(canvas, img, rect, targetHex, partName) {
    const W = canvas.width, H = canvas.height;
    const ctx = canvas.getContext("2d");
    const tr = hexToRgb(targetHex);

    if (!img || !rect) {
      // Base procedural de tecido (para face.png / head8bit.png que não trazem roupa na folha UV)
      ctx.fillStyle = targetHex;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 0.14;
      for (let y = 0; y < H; y += 4) {
        ctx.fillStyle = (y % 8 === 0) ? "#ffffff" : "#000000";
        ctx.fillRect(0, y, W, 2);
      }
      if (partName === "shirt") {
        ctx.fillStyle = "#111111";
        ctx.globalAlpha = 0.25;
        ctx.fillRect(W * 0.36, 0, W * 0.28, H * 0.14);
      } else if (partName === "pants") {
        ctx.fillStyle = "#000000";
        ctx.globalAlpha = 0.22;
        ctx.fillRect(W * 0.48, 0, 4, H);
        ctx.fillRect(0, 0, W, 10);
      } else if (partName === "shoes") {
        ctx.fillStyle = "#e8e8e8";
        ctx.globalAlpha = 0.72;
        ctx.fillRect(0, H * 0.78, W, H * 0.22);
      }
      ctx.globalAlpha = 1.0;
      return;
    }

    const sx = Math.floor(rect.x * img.naturalWidth);
    const sy = Math.floor(rect.y * img.naturalHeight);
    const sw = Math.max(1, Math.floor(rect.w * img.naturalWidth));
    const sh = Math.max(1, Math.floor(rect.h * img.naturalHeight));

    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);

    // Modulação suave por luminância para manter olhos, barba, cobra, riscas e xadrez bem nítidos
    const idata = ctx.getImageData(0, 0, W, H);
    const d = idata.data;
    const isFace = (partName === "face");
    const isHair = (partName === "hair");
    let sumL = 0, cnt = 0;
    for (let i = 0; i < d.length; i += 16) {
      const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (l > 12) { sumL += l; cnt++; }
    }
    const avgL = Math.max(28, cnt > 0 ? sumL / cnt : 110);
    const blend = isFace ? 0.52 : (isHair ? 0.35 : 0.78);

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      const gain = Math.max(0.28, Math.min(1.65, l / avgL));
      const nr = Math.min(255, tr.r * gain);
      const ng = Math.min(255, tr.g * gain);
      const nb = Math.min(255, tr.b * gain);
      d[i]     = Math.round(r * (1 - blend) + nr * blend);
      d[i + 1] = Math.round(g * (1 - blend) + ng * blend);
      d[i + 2] = Math.round(b * (1 - blend) + nb * blend);
    }
    ctx.putImageData(idata, 0, 0);
  }

  function getPartTexture(THREE, charIdx, variantIdx, partName) {
    const arch = ARCHETYPES[charIdx % ARCHETYPES.length];
    const vIdx = ((variantIdx % arch.variants.length) + arch.variants.length) % arch.variants.length;
    const key = `${arch.id}_${vIdx}_${partName}`;
    if (texCache.has(key)) return texCache.get(key);

    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const variant = arch.variants[vIdx];
    const targetHex = partName === "hair" ? "#261d17" : (variant[partName] || "#777777");
    const rect = arch.crop[partName] || null;

    // Preenchimento imediato enquanto a imagem carrega (evita textura preta no primeiro fotograma)
    bakePartCanvas(canvas, null, null, targetHex, partName);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.needsUpdate = true;
    texCache.set(key, tex);

    if (rect) {
      loadCharImage(arch.file, (img) => {
        bakePartCanvas(canvas, img, rect, targetHex, partName);
        tex.needsUpdate = true;
      });
    }
    return tex;
  }

  function createCustomInstance(THREE, charIdx, variantIdx = 0) {
    const arch = ARCHETYPES[charIdx % ARCHETYPES.length];
    const vIdx = ((variantIdx % arch.variants.length) + arch.variants.length) % arch.variants.length;
    const variant = arch.variants[vIdx];

    const faceTex  = getPartTexture(THREE, charIdx, vIdx, "face");
    const hairTex  = getPartTexture(THREE, charIdx, vIdx, "hair");
    const shirtTex = getPartTexture(THREE, charIdx, vIdx, "shirt");
    const pantsTex = getPartTexture(THREE, charIdx, vIdx, "pants");
    const shoesTex = getPartTexture(THREE, charIdx, vIdx, "shoes");

    const skinMat  = new THREE.MeshStandardMaterial({ color: new THREE.Color(variant.face), roughness: 0.78, metalness: 0.02 });
    const faceMat  = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.72, metalness: 0.02 });
    const hairMat  = new THREE.MeshStandardMaterial({ map: hairTex, roughness: 0.88, metalness: 0.02 });
    const shirtMat = new THREE.MeshStandardMaterial({ map: shirtTex, roughness: 0.80, metalness: 0.04 });
    const pantsMat = new THREE.MeshStandardMaterial({ map: pantsTex, roughness: 0.84, metalness: 0.03 });
    const shoesMat = new THREE.MeshStandardMaterial({ map: shoesTex, roughness: 0.65, metalness: 0.08 });

    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const makeBox = (w, h, d, mat, x, y, z, parent) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    // Pernas (pivô na anca y = 0.88)
    const makeLeg = (sx) => {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 0.115, 0.88, 0);
      body.add(pivot);
      makeBox(0.17, 0.74, 0.17, pantsMat, 0, -0.37, 0, pivot);
      makeBox(0.175, 0.12, 0.255, shoesMat, 0, -0.81, 0.04, pivot);
      return pivot;
    };
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    // Anca e Tronco (peito virado para +Z)
    makeBox(0.42, 0.16, 0.24, pantsMat, 0, 0.90, 0, body);
    const torso = makeBox(0.46, 0.56, 0.26, shirtMat, 0, 1.24, 0, body);

    // Pescoço e Cabeça (frente +Z recebe o recorte real do rosto!)
    makeBox(0.13, 0.11, 0.13, skinMat, 0, 1.56, 0, body);
    const headMats = [skinMat, skinMat, hairMat, skinMat, faceMat, hairMat];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 0.28), headMats);
    head.position.set(0, 1.74, 0);
    head.castShadow = true;
    head.receiveShadow = true;
    body.add(head);

    // Braços (pivô no ombro y = 1.48)
    const makeArm = (sx) => {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 0.295, 1.48, 0);
      body.add(pivot);
      makeBox(0.13, 0.34, 0.13, shirtMat, 0, -0.17, 0, pivot);
      makeBox(0.11, 0.26, 0.11, skinMat, 0, -0.46, 0, pivot);
      return pivot;
    };
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // Normalizar altura total para arch.height (1.76m – 1.92m)
    const sc = arch.height / 1.89;
    root.scale.set(sc, sc, sc);

    let animName = "idle";
    let animSpeed = 1.0;
    let phase = Math.random() * Math.PI * 2;

    const mixer = {
      update(dt) {
        phase += dt * animSpeed;
        if (animName === "walk" || animName === "run") {
          const isRun = animName === "run";
          const freq = isRun ? 10.5 : 6.2;
          const amp = isRun ? 0.68 : 0.42;
          const s = Math.sin(phase * freq);
          legL.rotation.x = s * amp;
          legR.rotation.x = -s * amp;
          armL.rotation.x = -s * (amp * 0.78);
          armR.rotation.x = s * (amp * 0.78);
          body.position.y = Math.abs(Math.cos(phase * freq)) * (isRun ? 0.045 : 0.02);
          torso.rotation.y = s * 0.06;
          head.rotation.set(0, -s * 0.04, 0);
        } else if (animName === "talk") {
          legL.rotation.x *= 0.85;
          legR.rotation.x *= 0.85;
          armL.rotation.x = -0.35 + Math.sin(phase * 4.5) * 0.22;
          armR.rotation.x = -0.45 + Math.cos(phase * 5.2) * 0.25;
          head.rotation.y = Math.sin(phase * 2.4) * 0.14;
          head.rotation.x = Math.sin(phase * 3.1) * 0.06;
          body.position.y = Math.sin(phase * 2.0) * 0.008;
        } else if (animName === "dance") {
          const s = Math.sin(phase * 6.8);
          legL.rotation.x = s * 0.14;
          legR.rotation.x = -s * 0.14;
          armL.rotation.x = -0.65 + Math.sin(phase * 6.8) * 0.45;
          armR.rotation.x = -0.65 - Math.sin(phase * 6.8) * 0.45;
          body.position.y = Math.abs(Math.sin(phase * 6.8)) * 0.04;
          body.rotation.y = Math.sin(phase * 3.4) * 0.16;
        } else if (animName === "flinch") {
          armL.rotation.x = -1.1;
          armR.rotation.x = -0.9;
          torso.rotation.x = -0.22;
          head.rotation.x = -0.18;
        } else {
          legL.rotation.x *= 0.85;
          legR.rotation.x *= 0.85;
          armL.rotation.x = Math.sin(phase * 1.4) * 0.04;
          armR.rotation.x = -Math.sin(phase * 1.4) * 0.04;
          body.position.y = Math.sin(phase * 1.8) * 0.008;
          torso.rotation.x = 0;
          head.rotation.set(0, Math.sin(phase * 0.7) * 0.08, 0);
        }
      }
    };

    const ctrl = {
      root,
      rig: null,
      mixer,
      actions: {},
      currentAnim: animName,
      isExact: true,
      setAnim(name, timeScale = 1.0) {
        animName = name || "idle";
        animSpeed = Math.max(0.25, timeScale || 1.0);
        ctrl.currentAnim = animName;
      }
    };
    return ctrl;
  }

  return {
    ARCHETYPES,
    createCustomInstance,
    getTotalCount: () => ARCHETYPES.reduce((acc, a) => acc + a.variants.length, 0)
  };
})();
