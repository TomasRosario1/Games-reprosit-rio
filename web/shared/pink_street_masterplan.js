/* ============================================================================
   ÁLBUM EXPERIMENTAL — NOVO MAPA 3D FIEL À PLANTA 2D OFICIAL
   Conversão 1-para-1 do estudo 2D (37 casas, 2 parques de estacionamento,
   4 bares/discotecas, 1 garagem dedicada, 9 barracas no passadiço, Pink Street
   pedonal estreita, passagens amarelas em calçada e sistema fechado de estradas).
   Estética 3D clássica de baixa resolução do início dos anos 2000.
   ============================================================================ */
window.PinkStreetMasterplan = (function () {
  "use strict";

  // Escala real urbana calibrada pelo Parque de Estacionamento Sul:
  //   Parque Sul (Δnx=0.094, Δny=0.052) -> ~79m largura (30 carros lado a lado x 2.63m)
  //   x ~45m profundidade (10 carros verticalmente x 4.5m)!
  // X: -420..+420 (840m Oeste->Este), Z: -430..+430 (860m Norte->Sul)
  const WORLD_W = 840;
  const WORLD_D = 860;
  const toX = (nx) => -WORLD_W * 0.5 + nx * WORLD_W;
  const toZ = (ny) => -WORLD_D * 0.5 + ny * WORLD_D;

  // Helpers para construir polígonos 2D (em metros [x, z]) a partir de retângulos ou polígonos normalizados
  const rectN = (x1, y1, x2, y2) => [
    [toX(x1), toZ(y1)],
    [toX(x2), toZ(y1)],
    [toX(x2), toZ(y2)],
    [toX(x1), toZ(y2)]
  ];
  const polyN = (pts) => pts.map(([nx, ny]) => [toX(nx), toZ(ny)]);

  // Helper para rodar um retângulo em torno de um pivô normalizado (para o Pátio Nordeste inclinado!)
  function rotRectN(cx, cy, w, h, deg) {
    const a = (deg * Math.PI) / 180;
    const ca = Math.cos(a), sa = Math.sin(a);
    const hw = w * 0.5, hh = h * 0.5;
    const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
    return corners.map(([lx, ly]) => {
      const rx = cx + (lx * ca - ly * sa);
      const ry = cy + (lx * sa + ly * ca) * (WORLD_W / WORLD_D);
      return [toX(rx), toZ(ry)];
    });
  }

  // ============================================================================
  // DADOS CANÓNICOS DO MAPA (53 ESTRUTURAS EXATAS DA PLANTA 2D)
  // Tipos:
  //   hero_house   = Casa do personagem principal (1)
  //   house        = Casa / moradia 2 a 5 andares (20)
  //   house_garage = Casa com garagem por baixo (16)
  //   garage_only  = Apenas garagem (1)
  //   bar          = Bares e Discotecas (4)
  //   parking      = Parque de estacionamento (2)
  //   kiosk        = Barracas de bebida e comida no passadiço (9)
  // ============================================================================
  const BUILDINGS = [
    // --- 1. CASA DO PERSONAGEM PRINCIPAL (Azul-roxo, extremidade Oeste, 4F) ---
    { id: "hero_house", type: "hero_house", floors: 4, label: "Casa de Nero (1.º Direito)", poly: rectN(0.005, 0.455, 0.058, 0.675), color: 0x3b4886 },

    // --- 2. PARQUES DE ESTACIONAMENTO (Turquesa · 2 parques) ---
    { id: "park_west",  type: "parking", floors: 0, label: "Parque de Estacionamento (Oeste)", poly: polyN([[0.005, 0.392], [0.132, 0.392], [0.068, 0.450], [0.005, 0.450]]) },
    { id: "park_south", type: "parking", floors: 0, label: "Parque de Estacionamento Sul (30×10 carros)", poly: rectN(0.568, 0.630, 0.662, 0.682) },

    // --- 3. CASAS COM GARAGEM POR BAIXO (Verde escuro · 16 blocos) ---
    // Canto Noroeste (6 blocos à volta do U amarelo pedonal)
    { id: "hg_nw_1", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-1", poly: rectN(0.068, 0.145, 0.128, 0.365), color: 0x8b7e5c },
    { id: "hg_nw_2", type: "house_garage", floors: 5, label: "Moradia c/ Garagem NW-2", poly: rectN(0.130, 0.088, 0.252, 0.185), color: 0x9c8b68 },
    { id: "hg_nw_3", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-3", poly: rectN(0.254, 0.088, 0.375, 0.185), color: 0x7c8a6b },
    { id: "hg_nw_4", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-4", poly: rectN(0.377, 0.145, 0.435, 0.365), color: 0x8b7e5c },
    { id: "hg_nw_5", type: "house_garage", floors: 3, label: "Moradia c/ Garagem NW-5", poly: rectN(0.168, 0.238, 0.252, 0.365), color: 0xa09170 },
    { id: "hg_nw_6", type: "house_garage", floors: 3, label: "Moradia c/ Garagem NW-6", poly: rectN(0.254, 0.238, 0.336, 0.365), color: 0x899476 },
    // Paredão Centro-Norte (1 bloco entre os 2 vermelhos)
    { id: "hg_nc_1", type: "house_garage", floors: 4, label: "Prédio c/ Garagem Norte", poly: rectN(0.518, 0.245, 0.602, 0.365), color: 0x8b836b },
    // Pátio Nordeste (4 blocos exteriores inclinados ~-34°)
    { id: "hg_ne_1", type: "house_garage", floors: 4, label: "Casa c/ Garagem Pátio NE-1", poly: rotRectN(0.735, 0.095, 0.125, 0.056, -34), color: 0x968562 },
    { id: "hg_ne_2", type: "house_garage", floors: 5, label: "Casa c/ Garagem Pátio NE-2", poly: rotRectN(0.808, 0.162, 0.056, 0.082, -34), color: 0x82785c },
    { id: "hg_ne_3", type: "house_garage", floors: 4, label: "Casa c/ Garagem Pátio NE-3", poly: rotRectN(0.858, 0.258, 0.056, 0.082, -34), color: 0x9b8c6e },
    { id: "hg_ne_4", type: "house_garage", floors: 3, label: "Casa c/ Garagem Pátio NE-4", poly: rotRectN(0.914, 0.354, 0.056, 0.082, -34), color: 0x7c8668 },
    // Fila Sul — metade Norte dos 5 quarteirões junto à rua Centro-Sul (5 blocos)
    { id: "hg_s_1",  type: "house_garage", floors: 3, label: "Casa c/ Garagem Sul-1", poly: rectN(0.156, 0.592, 0.250, 0.633), color: 0x8c8266 },
    { id: "hg_s_2",  type: "house_garage", floors: 4, label: "Casa c/ Garagem Sul-2", poly: rectN(0.282, 0.592, 0.382, 0.633), color: 0x9c8965 },
    { id: "hg_s_3",  type: "house_garage", floors: 3, label: "Casa c/ Garagem Sul-3", poly: rectN(0.416, 0.592, 0.532, 0.633), color: 0x838a72 },
    { id: "hg_s_4",  type: "house_garage", floors: 4, label: "Casa c/ Garagem Sul-4", poly: rectN(0.568, 0.592, 0.662, 0.633), color: 0x948060 },
    { id: "hg_s_5",  type: "house_garage", floors: 3, label: "Casa c/ Garagem Sul-5", poly: rectN(0.700, 0.592, 0.762, 0.633), color: 0x8c8266 },

    // --- 4. APENAS GARAGEM (Verde claro · 1 bloco grande inclinado na entrada do Pátio NE) ---
    { id: "garage_main", type: "garage_only", floors: 1, label: "Garagem do Videoclip / Banda", poly: rotRectN(0.678, 0.242, 0.068, 0.145, -34), color: 0x5c7a62 },

    // --- 5. BARES E DISCOTECAS (Laranja · 4 blocos) ---
    { id: "bar_musicbox",  type: "bar", floors: 1, label: "Bar Music Box (R/C)",       poly: polyN([[0.380, 0.398], [0.530, 0.398], [0.530, 0.448], [0.430, 0.448]]), color: 0xb8401e },
    { id: "bar_pensao",    type: "bar", floors: 3, label: "Pensão Amor (3 Andares)",   poly: polyN([[0.354, 0.492], [0.415, 0.492], [0.482, 0.550], [0.354, 0.550]]), color: 0x9c2848 },
    { id: "bar_elecuente", type: "bar", floors: 2, label: "Discoteca Elecuente",       poly: rotRectN(0.794, 0.445, 0.048, 0.140, -34), color: 0x6d28a8 },
    { id: "bar_tasca",     type: "bar", floors: 1, label: "Tasca do Cais (R/C)",       poly: rectN(0.794, 0.555, 0.854, 0.712), color: 0x0f766e },

    // --- 6. CASAS / MORADIAS DE 2 A 5 ANDARES (Vermelho · 20 blocos) ---
    // Extremidade Oeste (3 blocos: topo, fundo, vertical estreito)
    { id: "h_w_1",  type: "house", floors: 3, label: "Moradia Oeste-N",       poly: rectN(0.005, 0.345, 0.090, 0.390), color: 0xb85a48 },
    { id: "h_w_2",  type: "house", floors: 4, label: "Moradia Oeste-S",       poly: rectN(0.005, 0.678, 0.122, 0.720), color: 0xa64d3e },
    { id: "h_w_3",  type: "house", floors: 3, label: "Casa Estreita Oeste",   poly: rectN(0.090, 0.492, 0.118, 0.625), color: 0xc46b50 },
    // Paredão Centro-Norte (2 blocos vermelhos)
    { id: "h_nc_1", type: "house", floors: 5, label: "Prédio Pombalino N-1",  poly: rectN(0.436, 0.245, 0.516, 0.365), color: 0xb55745 },
    { id: "h_nc_2", type: "house", floors: 4, label: "Prédio Pombalino N-2",  poly: polyN([[0.604, 0.245], [0.652, 0.245], [0.695, 0.365], [0.604, 0.365]]), color: 0xc26c52 },
    // Interior do Pátio Nordeste (2 blocos inclinados)
    { id: "h_ne_1", type: "house", floors: 3, label: "Casa Interior Pátio N", poly: rotRectN(0.752, 0.245, 0.044, 0.072, -34), color: 0xb05343 },
    { id: "h_ne_2", type: "house", floors: 3, label: "Casa Interior Pátio S", poly: rotRectN(0.818, 0.365, 0.044, 0.072, -34), color: 0xbf634d },
    // Faixa Central acima da Pink Street / diagonal (4 blocos)
    { id: "h_c_1",  type: "house", floors: 3, label: "Moradia Centro-NW",     poly: polyN([[0.188, 0.398], [0.258, 0.398], [0.258, 0.448], [0.125, 0.448]]), color: 0xc46b50 },
    { id: "h_c_2",  type: "house", floors: 4, label: "Moradia Diagonal-NW",   poly: polyN([[0.260, 0.398], [0.320, 0.398], [0.372, 0.448], [0.260, 0.448]]), color: 0xab4e3f },
    { id: "h_c_3",  type: "house", floors: 5, label: "Prédio Pink Street N1", poly: rectN(0.568, 0.398, 0.662, 0.448), color: 0xbc5e48 },
    { id: "h_c_4",  type: "house", floors: 3, label: "Casa Pink Street N2",   poly: polyN([[0.700, 0.398], [0.730, 0.398], [0.760, 0.448], [0.700, 0.448]]), color: 0xc97356 },
    // Faixa Central abaixo do beco amarelo / Pink Street (5 blocos)
    { id: "h_c_5",  type: "house", floors: 4, label: "Prédio Centro-SW1",     poly: rectN(0.120, 0.492, 0.268, 0.550), color: 0xb35543 },
    { id: "h_c_6",  type: "house", floors: 2, label: "Moradia Centro-SW2",    poly: rectN(0.270, 0.492, 0.352, 0.550), color: 0xc77054 },
    { id: "h_c_7",  type: "house", floors: 3, label: "Casa Triângulo Sul",    poly: polyN([[0.484, 0.492], [0.530, 0.492], [0.530, 0.550]]), color: 0xa84c3d },
    { id: "h_c_8",  type: "house", floors: 4, label: "Prédio Pink Street S1", poly: rectN(0.568, 0.492, 0.662, 0.550), color: 0xb85a48 },
    { id: "h_c_9",  type: "house", floors: 5, label: "Prédio Pink Street S2", poly: polyN([[0.700, 0.492], [0.785, 0.492], [0.818, 0.550], [0.700, 0.550]]), color: 0xc4694f },
    // Fila Sul — metade inferior dos blocos junto à Av. 24 de Julho (4 blocos vermelhos)
    { id: "h_s_1",  type: "house", floors: 4, label: "Prédio Cais-1",         poly: rectN(0.156, 0.635, 0.250, 0.680), color: 0xba5c49 },
    { id: "h_s_2",  type: "house", floors: 3, label: "Prédio Cais-2",         poly: rectN(0.282, 0.635, 0.382, 0.680), color: 0xc87255 },
    { id: "h_s_3",  type: "house", floors: 5, label: "Prédio Cais-3",         poly: rectN(0.416, 0.635, 0.532, 0.680), color: 0xa64c3e },
    { id: "h_s_4",  type: "house", floors: 2, label: "Moradia Cais-5",        poly: rectN(0.700, 0.635, 0.762, 0.680), color: 0xbf634d },

    // --- 7. BARRACAS DE BEBIDA E COMIDA NO PASSADIÇO (Azul · 9 barracas exatas!) ---
    { id: "k_1", type: "kiosk", floors: 1, label: "Barraca Cerveja Artesanal", poly: rectN(0.125, 0.785, 0.188, 0.822) },
    { id: "k_2", type: "kiosk", floors: 1, label: "Barraca Bifanas & Pregos",  poly: rectN(0.195, 0.785, 0.258, 0.822) },
    { id: "k_3", type: "kiosk", floors: 1, label: "Barraca Caipirinhas",       poly: rectN(0.268, 0.785, 0.330, 0.822) },
    { id: "k_4", type: "kiosk", floors: 1, label: "Quiosque do Cais (Sul)",    poly: rectN(0.340, 0.825, 0.372, 0.905) },
    { id: "k_5", type: "kiosk", floors: 1, label: "Barraca Gin & Tónica",      poly: rectN(0.410, 0.758, 0.472, 0.795) },
    { id: "k_6", type: "kiosk", floors: 1, label: "Barraca do Tejo",           poly: rectN(0.445, 0.830, 0.508, 0.868) },
    { id: "k_7", type: "kiosk", floors: 1, label: "Quiosque Imperial",         poly: rectN(0.562, 0.766, 0.625, 0.804) },
    { id: "k_8", type: "kiosk", floors: 1, label: "Barraca Mojito & Sumos",    poly: rectN(0.640, 0.766, 0.702, 0.804) },
    { id: "k_9", type: "kiosk", floors: 1, label: "Barraca Petiscos do Rio",   poly: rectN(0.720, 0.766, 0.784, 0.804) }
  ];

  // ============================================================================
  // TEXTURAS CLÁSSICAS DE BAIXA RESOLUÇÃO (ESTILO ANOS 2000)
  // ============================================================================
  function makeFacadeTexture(THREE, baseHex, hasGarageGround, isNight = false) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const col = new THREE.Color(baseHex);
    ctx.fillStyle = `#${col.getHexString()}`;
    ctx.fillRect(0, 0, 128, 128);

    // Reboco urbano subtil + desgaste na base
    for (let y = 0; y < 128; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.03)";
      ctx.fillRect(0, y, 128, 4);
    }
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(0, 118, 128, 10);

    // Janelas clássicas (3 colunas x 2 linhas por tile)
    for (let row = 0; row < 2; row++) {
      for (let colIdx = 0; colIdx < 3; colIdx++) {
        const wx = 12 + colIdx * 40;
        const wy = 14 + row * 56;
        // Moldura de cantaria clara
        ctx.fillStyle = "rgba(235,230,218,0.85)";
        ctx.fillRect(wx - 3, wy - 3, 26, 36);
        // Vidro (aceso quente ou escuro)
        const lit = ((row * 3 + colIdx) % 2 === 0);
        ctx.fillStyle = lit ? (isNight ? "#ffd27d" : "#7c94ad") : "#1a2230";
        ctx.fillRect(wx, wy, 20, 30);
        // Travessa da janela
        ctx.fillStyle = "rgba(220,215,205,0.7)";
        ctx.fillRect(wx + 9, wy, 2, 30);
        ctx.fillRect(wx, wy + 14, 20, 2);
      }
    }

    if (hasGarageGround) {
      // Portão metálico de garagem no rés-do-chão (ripas horizontais)
      ctx.fillStyle = "#374151";
      ctx.fillRect(14, 72, 100, 56);
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 3;
      ctx.strokeRect(14, 72, 100, 56);
      ctx.fillStyle = "#4b5563";
      for (let gy = 78; gy < 124; gy += 6) {
        ctx.fillRect(18, gy, 92, 3);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 2;
    return tex;
  }

  function makeSignTexture(THREE, title, bgHex, fgHex) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 112;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 112);
    ctx.strokeStyle = fgHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 502, 102);
    ctx.fillStyle = fgHex;
    ctx.font = "bold 40px Helvetica, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 256, 58);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeAsphaltTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#2b2f38";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 650; i++) {
      const v = 32 + ((i * 37) % 28);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect((i * 53) % 128, (i * 29) % 128, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 18);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeCalcadaTexture(THREE, tintHex) {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    const ctx = c.getContext("2d");
    ctx.fillStyle = tintHex;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        if (((x + y) / 8) % 2 === 0) ctx.fillRect(x, y, 7, 7);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Extrusão vertical limpa de um polígono 2D [[x, z], ...] em Y=[y0..y0+h]
  function createExtrudedPolygonMesh(THREE, polyXZ, height, y0, mat) {
    const shape = new THREE.Shape();
    // Em Shape (x, y) rodado -PI/2 em X -> (x, 0, -y), logo passamos (x, -z)!
    shape.moveTo(polyXZ[0][0], -polyXZ[0][1]);
    for (let i = 1; i < polyXZ.length; i++) {
      shape.lineTo(polyXZ[i][0], -polyXZ[i][1]);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = y0;
    mesh.receiveShadow = true;
    return mesh;
  }

  function createFlatPolygonMesh(THREE, polyXZ, y, mat) {
    const shape = new THREE.Shape();
    shape.moveTo(polyXZ[0][0], -polyXZ[0][1]);
    for (let i = 1; i < polyXZ.length; i++) {
      shape.lineTo(polyXZ[i][0], -polyXZ[i][1]);
    }
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = y;
    mesh.receiveShadow = true;
    return mesh;
  }

  function polyCenterAndBounds(poly) {
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9, sx = 0, sz = 0;
    for (let i = 0; i < poly.length; i++) {
      const [x, z] = poly[i];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      sx += x; sz += z;
    }
    return { cx: sx / poly.length, cz: sz / poly.length, minX, maxX, minZ, maxZ, w: maxX - minX, d: maxZ - minZ };
  }

  // ============================================================================
  // CONSTRUTOR 3D COMPLETO DO NOVO MAPA (RETORNA COLISORES, LOCAIS E REFERÊNCIAS)
  // ============================================================================
  function buildMasterplan3D(THREE, scene, opts = {}) {
    const colliders = [];
    const landmarks = [];
    const root = new THREE.Group();
    root.name = "PinkStreetMasterplan3D";
    scene.add(root);

    const isNight = !!opts.isNight;
    const asphaltTex = makeAsphaltTexture(THREE);
    const boardwalkTex = makeCalcadaTexture(THREE, "#c5a474");
    const yellowPedTex = makeCalcadaTexture(THREE, "#d4c37a");
    const pinkTex = makeCalcadaTexture(THREE, "#cc4b89");

    // 1. Base geral urbana + Rio Tejo a Sul (escala real 840m x 860m)
    const baseGround = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, 1400),
      new THREE.MeshStandardMaterial({ color: 0x3b404c, roughness: 0.94 })
    );
    baseGround.rotation.x = -Math.PI / 2;
    baseGround.position.set(0, -0.06, 0);
    root.add(baseGround);

    const waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1600, 520),
      new THREE.MeshStandardMaterial({ color: 0x16446e, roughness: 0.28, metalness: 0.35 })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(0, -0.85, toZ(1.0) + 240);
    root.add(waterMesh);

    // 2. Grande Passadiço ao pé do Rio (Bege — toda a frente Sul!)
    const boardwalkMat = new THREE.MeshStandardMaterial({ map: boardwalkTex, roughness: 0.88 });
    const boardwalkPoly = polyN([[0.0, 0.725], [0.86, 0.725], [1.0, 0.99], [0.0, 0.99]]);
    root.add(createFlatPolygonMesh(THREE, boardwalkPoly, 0.02, boardwalkMat));
    // Muro baixo / guarda ribeirinha junto à água
    const railWall = new THREE.Mesh(
      new THREE.BoxGeometry(WORLD_W, 0.95, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x9aa3b2, roughness: 0.82 })
    );
    railWall.position.set(0, 0.48, toZ(0.985));
    root.add(railWall);
    colliders.push({ minX: -WORLD_W * 0.52, maxX: WORLD_W * 0.52, minZ: toZ(0.975), maxZ: toZ(1.02), minY: 0, maxY: 4 });

    // 3. Sistema Fechado de Estradas para Carros (Cinzento escuro — y = 0.04)
    const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.90 });
    const roadPolys = [
      rectN(0.060, 0.680, 0.794, 0.725), // Avenida Sul (junto ao passadiço)
      rectN(0.065, 0.552, 0.794, 0.592), // Rua paralela Centro-Sul
      rectN(0.090, 0.365, 0.715, 0.398), // Rua paralela Norte
      rectN(0.058, 0.450, 0.090, 0.685), // Ligação vertical Oeste (junto à casa do personagem)
      polyN([[0.058, 0.450], [0.132, 0.365], [0.185, 0.398], [0.090, 0.488]]), // Curva NW junto ao parque Oeste
      rectN(0.762, 0.552, 0.794, 0.725), // Ligação vertical Este (fecha o circuito!)
      polyN([[0.320, 0.365], [0.380, 0.398], [0.530, 0.552], [0.482, 0.552]]), // Rua DIAGONAL interior
      rectN(0.205, 0.448, 0.435, 0.492), // Ligação horizontal interior Oeste-Centro
      rotRectN(0.745, 0.328, 0.145, 0.042, -34) // Ramal inclinado que entra no Pátio Nordeste!
    ];
    roadPolys.forEach(rp => root.add(createFlatPolygonMesh(THREE, rp, 0.04, roadMat)));

    // 4. Passagens para Pedestres em Calçada (Amarelo no 2D — y = 0.065)
    const pedMat = new THREE.MeshStandardMaterial({ map: yellowPedTex, roughness: 0.86 });
    const pedPolys = [
      // U grande no canto Noroeste
      rectN(0.128, 0.185, 0.168, 0.365),
      rectN(0.128, 0.185, 0.377, 0.238),
      rectN(0.336, 0.185, 0.377, 0.365),
      // Beco pedonal curto a Oeste
      rectN(0.090, 0.448, 0.205, 0.492),
      // 2 travessas verticais a cruzar a Pink Street
      rectN(0.530, 0.398, 0.568, 0.552),
      rectN(0.662, 0.398, 0.700, 0.552),
      // 4 travessas verticais na fila Sul
      rectN(0.250, 0.592, 0.282, 0.680),
      rectN(0.382, 0.592, 0.416, 0.680),
      rectN(0.532, 0.592, 0.568, 0.680),
      rectN(0.662, 0.592, 0.700, 0.680),
      // Corredor em L dentro do Pátio Nordeste (inclinado -34°)
      rotRectN(0.752, 0.165, 0.088, 0.036, -34),
      rotRectN(0.835, 0.288, 0.036, 0.220, -34)
    ];
    pedPolys.forEach(pp => root.add(createFlatPolygonMesh(THREE, pp, 0.065, pedMat)));

    // 5. PINK STREET para Pedestres (Rosa vibrante — y = 0.08, com guarda-chuvas coloridos!)
    const pinkMat = new THREE.MeshStandardMaterial({ map: pinkTex, roughness: 0.80 });
    root.add(createFlatPolygonMesh(THREE, rectN(0.430, 0.448, 0.780, 0.492), 0.08, pinkMat));

    const umbColors = [0xffd23f, 0x38bdf8, 0xf472b6, 0x4ade80, 0xfb923c, 0xc084fc];
    const umbGeo = new THREE.ConeGeometry(0.95, 0.42, 8);
    for (let u = 0; u < 14; u++) {
      const ux = toX(0.445 + u * 0.0235);
      const uz = toZ(0.470) + (u % 2 === 0 ? -1.1 : 1.1);
      const um = new THREE.Mesh(umbGeo, new THREE.MeshStandardMaterial({ color: umbColors[u % umbColors.length], roughness: 0.6, side: THREE.DoubleSide }));
      um.position.set(ux, 5.4 + (u % 3) * 0.22, uz);
      root.add(um);
    }

    // 6. Construir todas as 53 estruturas 3D (Edifícios, Garagens, Bares, Parques e Barracas!)
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x5c362c, roughness: 0.88 });
    const parkMat = new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.90 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const kioskBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.65 });
    const awningMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.55 });

    for (let i = 0; i < BUILDINGS.length; i++) {
      const b = BUILDINGS[i];
      const info = polyCenterAndBounds(b.poly);
      landmarks.push({ id: b.id, type: b.type, label: b.label, floors: b.floors, x: info.cx, z: info.cz, w: info.w, d: info.d });

      if (b.type === "parking") {
        // Parque de estacionamento com grelha real de lugares (no Parque Sul: 30 lateralmente x 10 verticalmente!)
        root.add(createFlatPolygonMesh(THREE, b.poly, 0.055, parkMat));
        const cols = (b.id === "park_south") ? 30 : Math.max(4, Math.floor(info.w / 2.8));
        const rows = (b.id === "park_south") ? 10 : Math.max(3, Math.floor(info.d / 4.8));
        const colStep = info.w / cols;
        const rowStep = info.d / rows;
        // Linhas verticais (30 colunas = 30 carros lado a lado lateralmente!)
        for (let k = 0; k <= cols; k++) {
          const bx = info.minX + k * colStep;
          const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, info.d * 0.96), stripeMat);
          line.rotation.x = -Math.PI / 2;
          line.position.set(bx, 0.068, info.cz);
          root.add(line);
        }
        // Linhas horizontais (10 filas = 10 carros verticalmente!)
        for (let r = 0; r <= rows; r++) {
          const bz = info.minZ + r * rowStep;
          const hLine = new THREE.Mesh(new THREE.PlaneGeometry(info.w * 0.98, 0.14), stripeMat);
          hLine.rotation.x = -Math.PI / 2;
          hLine.position.set(info.cx, 0.068, bz);
          root.add(hLine);
        }
        continue;
      }

      if (b.type === "kiosk") {
        // Barraca de bebida e comida no Passadiço (balcão + cobertura + toldo azul!)
        const kH = 2.7;
        root.add(createExtrudedPolygonMesh(THREE, b.poly, kH, 0.02, kioskBodyMat));
        root.add(createExtrudedPolygonMesh(THREE, b.poly, 0.35, kH + 0.02, awningMat));
        colliders.push({ minX: info.minX, maxX: info.maxX, minZ: info.minZ, maxZ: info.maxZ, minY: 0, maxY: kH + 0.5 });
        continue;
      }

      // Altura fiel aos andares: R/C = 4.0m, 2F = 7.2m, 3F = 10.4m, 4F = 13.6m, 5F = 16.8m
      const h = b.type === "garage_only" ? 4.4 : (b.floors <= 1 ? 4.0 : (0.8 + b.floors * 3.2));
      const hasGarage = (b.type === "house_garage" || b.type === "garage_only");
      const tex = makeFacadeTexture(THREE, b.color || 0xb55745, hasGarage, isNight);
      // Em ExtrudeGeometry os UVs das paredes estão em metros reais (1 unidade = 1m):
      // 0.16 repetições/m -> 1 tile (2 andares x 3 janelas) cobre ~6.25m à escala humana real!
      tex.repeat.set(0.16, 0.16);

      const wallMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 });
      const bMesh = createExtrudedPolygonMesh(THREE, b.poly, h, 0.0, [roofMat, wallMat]);
      root.add(bMesh);

      // Letreiro luminoso nos 4 Bares/Discotecas + Casa do Personagem Principal + Garagem Principal
      if (b.type === "bar" || b.type === "hero_house" || b.type === "garage_only") {
        const bgCol = b.type === "hero_house" ? "#1e293b" : (b.type === "garage_only" ? "#14532d" : "#111827");
        const fgCol = b.type === "hero_house" ? "#f2b705" : (b.id === "bar_elecuente" ? "#d8b4fe" : "#fb923c");
        const signMat = new THREE.MeshBasicMaterial({ map: makeSignTexture(THREE, b.label.toUpperCase(), bgCol, fgCol), side: THREE.DoubleSide });
        const signW = Math.min(9.5, Math.max(4.6, info.w * 0.72));
        const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(signW, 1.45), signMat);
        signMesh.position.set(info.cx, h + 1.0, info.cz);
        root.add(signMesh);
      }

      // Colisor AABB para andar e conduzir com segurança
      colliders.push({ minX: info.minX, maxX: info.maxX, minZ: info.minZ, maxZ: info.maxZ, minY: 0, maxY: h + 1 });
    }

    // 7. Candeeiros urbanos destrutíveis progressivamente por partes (ao longo das estradas e passadiço!)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1f242e, roughness: 0.5, metalness: 0.7 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe09e });
    const lampCoords = [
      [toX(0.18), toZ(0.38)], [toX(0.35), toZ(0.38)], [toX(0.55), toZ(0.38)], [toX(0.70), toZ(0.38)],
      [toX(0.18), toZ(0.70)], [toX(0.38), toZ(0.70)], [toX(0.58), toZ(0.70)], [toX(0.76), toZ(0.70)],
      [toX(0.22), toZ(0.75)], [toX(0.48), toZ(0.75)], [toX(0.70), toZ(0.75)]
    ];
    for (let i = 0; i < lampCoords.length; i++) {
      const [lx, lz] = lampCoords[i];
      if (opts.propsFX && opts.propsFX.createModularLampPost) {
        opts.propsFX.createModularLampPost({ x: lx, y: 0.04, z: lz, height: 6.2, armDirX: 0, poleMat, bulbMat, withPointLight: false });
      } else {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5.8, 6), poleMat);
        mast.position.set(lx, 2.9, lz);
        root.add(mast);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), bulbMat);
        lamp.position.set(lx, 5.9, lz);
        root.add(lamp);
      }
    }

    return {
      root,
      colliders,
      landmarks,
      buildings: BUILDINGS,
      spawnPlayer: { x: toX(0.074), y: 0.05, z: toZ(0.56) }, // Mesmo à porta da Casa do Personagem Principal!
      spawnCars: [
        { kind: "monza",  name: "Monza SL/E 84",    x: toX(0.050), z: toZ(0.425), yaw: Math.PI / 2, colorHex: "#8b1e24" },
        { kind: "police", name: "Polícia PSP",      x: toX(0.615), z: toZ(0.658), yaw: Math.PI,     colorHex: "#f2f4f8" },
        { kind: "sedan",  name: "Sedan Clássico",   x: toX(0.320), z: toZ(0.702), yaw: Math.PI / 2, colorHex: "#294f7a" }
      ],
      bounds: { minX: -WORLD_W * 0.495, maxX: WORLD_W * 0.495, minZ: -WORLD_D * 0.495, maxZ: WORLD_D * 0.49 }
    };
  }

  return {
    BUILDINGS,
    buildMasterplan3D,
    toX,
    toZ
  };
})();
