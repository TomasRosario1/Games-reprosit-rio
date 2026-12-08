/* ============================================================================
   ÁLBUM EXPERIMENTAL — MAPA PRINCIPAL 3D OFICIAL FIEL À PLANTA 2D
   Conversão 1-para-1 do estudo 2D calibrado à escala real (840m × 860m):
     • 37 casas (1 Casa de Nero 1.º Direito + 20 moradias 2–5F + 16 c/ garagem)
     • 2 parques de estacionamento (Parque Sul 30×10 = 300 carros + Parque Oeste)
     • 4 bares/discotecas (Music Box R/C, Pensão Amor 3F, Elecuente, Tasca Cais)
     • 1 garagem dedicada (Garagem do Videoclip)
     • 9 barracas de bebida e comida no Grande Passadiço junto ao Rio Tejo
     • Pink Street pedonal estreita (com guarda-chuvas e pilaretes)
     • Passagens pedonais em calçada amarela + sistema fechado de estradas
   Super-otimizado para PCs mais fracos (texturas/materiais partilhados, linhas
   de parque em textura única, polígonos de colisão exatos e zero luzes extras).
   Estética 3D clássica de baixa resolução do início dos anos 2000.
   ============================================================================ */
window.PinkStreetMasterplan = (function () {
  "use strict";

  // Escala real urbana calibrada pelo Parque de Estacionamento Sul:
  //   Parque Sul (Δnx=0.094, Δny=0.052) -> ~79m largura (30 carros lado a lado × 2.63m)
  //   × ~45m profundidade (10 carros verticalmente × 4.5m) = 300 lugares!
  // X: -420..+420 (840m Oeste->Este), Z: -430..+430 (860m Norte->Sul)
  const WORLD_W = 840;
  const WORLD_D = 860;
  const toX = (nx) => -WORLD_W * 0.5 + nx * WORLD_W;
  const toZ = (ny) => -WORLD_D * 0.5 + ny * WORLD_D;

  const rectN = (x1, y1, x2, y2) => [
    [toX(x1), toZ(y1)],
    [toX(x2), toZ(y1)],
    [toX(x2), toZ(y2)],
    [toX(x1), toZ(y2)]
  ];
  const polyN = (pts) => pts.map(([nx, ny]) => [toX(nx), toZ(ny)]);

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
  // ============================================================================
  const BUILDINGS = [
    // --- 1. CASA DO PERSONAGEM PRINCIPAL (Azul-roxo, extremidade Oeste, 4F) ---
    { id: "hero_house", type: "hero_house", floors: 4, label: "Casa de Nero (1.º Direito)", poly: rectN(0.005, 0.455, 0.058, 0.675), color: 0x3b4886 },

    // --- 2. PARQUES DE ESTACIONAMENTO (Turquesa · 2 parques) ---
    { id: "park_west",  type: "parking", floors: 0, label: "Parque de Estacionamento (Oeste)", poly: polyN([[0.005, 0.392], [0.132, 0.392], [0.068, 0.450], [0.005, 0.450]]) },
    { id: "park_south", type: "parking", floors: 0, label: "Parque de Estacionamento Sul (30×10 carros)", poly: rectN(0.568, 0.630, 0.662, 0.682) },

    // --- 3. CASAS COM GARAGEM POR BAIXO (Verde escuro · 16 blocos) ---
    { id: "hg_nw_1", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-1", poly: rectN(0.068, 0.145, 0.128, 0.365), color: 0x8b7e5c },
    { id: "hg_nw_2", type: "house_garage", floors: 5, label: "Moradia c/ Garagem NW-2", poly: rectN(0.130, 0.088, 0.252, 0.185), color: 0x9c8b68 },
    { id: "hg_nw_3", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-3", poly: rectN(0.254, 0.088, 0.375, 0.185), color: 0x7c8a6b },
    { id: "hg_nw_4", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-4", poly: rectN(0.377, 0.145, 0.435, 0.365), color: 0x8b7e5c },
    { id: "hg_nw_5", type: "house_garage", floors: 3, label: "Moradia c/ Garagem NW-5", poly: rectN(0.168, 0.238, 0.252, 0.365), color: 0x9c8b68 },
    { id: "hg_nw_6", type: "house_garage", floors: 3, label: "Moradia c/ Garagem NW-6", poly: rectN(0.254, 0.238, 0.336, 0.365), color: 0x7c8a6b },
    { id: "hg_nc_1", type: "house_garage", floors: 4, label: "Prédio c/ Garagem Norte", poly: rectN(0.518, 0.245, 0.602, 0.365), color: 0x8b7e5c },
    { id: "hg_ne_1", type: "house_garage", floors: 4, slanted: true, label: "Casa c/ Garagem Pátio NE-1", poly: rotRectN(0.735, 0.095, 0.125, 0.056, -34), color: 0x9c8b68 },
    { id: "hg_ne_2", type: "house_garage", floors: 5, slanted: true, label: "Casa c/ Garagem Pátio NE-2", poly: rotRectN(0.808, 0.162, 0.056, 0.082, -34), color: 0x8b7e5c },
    { id: "hg_ne_3", type: "house_garage", floors: 4, slanted: true, label: "Casa c/ Garagem Pátio NE-3", poly: rotRectN(0.858, 0.258, 0.056, 0.082, -34), color: 0x9c8b68 },
    { id: "hg_ne_4", type: "house_garage", floors: 3, slanted: true, label: "Casa c/ Garagem Pátio NE-4", poly: rotRectN(0.914, 0.354, 0.056, 0.082, -34), color: 0x7c8a6b },
    { id: "hg_s_1",  type: "house_garage", floors: 3, label: "Casa c/ Garagem Sul-1", poly: rectN(0.156, 0.592, 0.250, 0.633), color: 0x8b7e5c },
    { id: "hg_s_2",  type: "house_garage", floors: 4, label: "Casa c/ Garagem Sul-2", poly: rectN(0.282, 0.592, 0.382, 0.633), color: 0x9c8b68 },
    { id: "hg_s_3",  type: "house_garage", floors: 3, label: "Casa c/ Garagem Sul-3", poly: rectN(0.416, 0.592, 0.532, 0.633), color: 0x7c8a6b },
    { id: "hg_s_4",  type: "house_garage", floors: 4, label: "Casa c/ Garagem Sul-4", poly: rectN(0.568, 0.592, 0.662, 0.633), color: 0x9c8b68 },
    { id: "hg_s_5",  type: "house_garage", floors: 3, label: "Casa c/ Garagem Sul-5", poly: rectN(0.700, 0.592, 0.762, 0.633), color: 0x8b7e5c },

    // --- 4. APENAS GARAGEM (Verde claro · 1 bloco na entrada do Pátio NE) ---
    { id: "garage_main", type: "garage_only", floors: 1, slanted: true, label: "Garagem do Videoclip", poly: rotRectN(0.678, 0.242, 0.068, 0.145, -34), color: 0x5c7a62 },

    // --- 5. BARES E DISCOTECAS (Laranja · 4 blocos) ---
    { id: "bar_musicbox",  type: "bar", floors: 1, slanted: true, label: "Bar Music Box (R/C)",     poly: polyN([[0.380, 0.398], [0.530, 0.398], [0.530, 0.448], [0.430, 0.448]]), color: 0xb8401e },
    { id: "bar_pensao",    type: "bar", floors: 3, slanted: true, label: "Pensão Amor (3 Andares)", poly: polyN([[0.354, 0.492], [0.415, 0.492], [0.482, 0.550], [0.354, 0.550]]), color: 0x9c2848 },
    { id: "bar_elecuente", type: "bar", floors: 2, slanted: true, label: "Discoteca Elecuente",     poly: rotRectN(0.794, 0.445, 0.048, 0.140, -34), color: 0x6d28a8 },
    { id: "bar_tasca",     type: "bar", floors: 1, label: "Tasca do Cais (R/C)",                    poly: rectN(0.794, 0.555, 0.854, 0.712), color: 0x0f766e },

    // --- 6. CASAS / MORADIAS DE 2 A 5 ANDARES (Vermelho · 20 blocos) ---
    { id: "h_w_1",  type: "house", floors: 3, label: "Moradia Oeste-N",     poly: rectN(0.005, 0.345, 0.090, 0.390), color: 0xb85a48 },
    { id: "h_w_2",  type: "house", floors: 4, label: "Moradia Oeste-S",     poly: rectN(0.005, 0.678, 0.122, 0.720), color: 0xa64d3e },
    { id: "h_w_3",  type: "house", floors: 3, label: "Casa Estreita Oeste", poly: rectN(0.090, 0.492, 0.118, 0.625), color: 0xc46b50 },
    { id: "h_nc_1", type: "house", floors: 5, label: "Prédio Pombalino N-1", poly: rectN(0.436, 0.245, 0.516, 0.365), color: 0xb85a48 },
    { id: "h_nc_2", type: "house", floors: 4, slanted: true, label: "Prédio Pombalino N-2", poly: polyN([[0.604, 0.245], [0.652, 0.245], [0.695, 0.365], [0.604, 0.365]]), color: 0xc46b50 },
    { id: "h_ne_1", type: "house", floors: 3, slanted: true, label: "Casa Interior Pátio N", poly: rotRectN(0.752, 0.245, 0.044, 0.072, -34), color: 0xb85a48 },
    { id: "h_ne_2", type: "house", floors: 3, slanted: true, label: "Casa Interior Pátio S", poly: rotRectN(0.818, 0.365, 0.044, 0.072, -34), color: 0xc46b50 },
    { id: "h_c_1",  type: "house", floors: 3, slanted: true, label: "Moradia Centro-NW",     poly: polyN([[0.188, 0.398], [0.258, 0.398], [0.258, 0.448], [0.125, 0.448]]), color: 0xc46b50 },
    { id: "h_c_2",  type: "house", floors: 4, slanted: true, label: "Moradia Diagonal-NW",   poly: polyN([[0.260, 0.398], [0.320, 0.398], [0.372, 0.448], [0.260, 0.448]]), color: 0xa64d3e },
    { id: "h_c_3",  type: "house", floors: 5, label: "Prédio Pink Street N1", poly: rectN(0.568, 0.398, 0.662, 0.448), color: 0xb85a48 },
    { id: "h_c_4",  type: "house", floors: 3, slanted: true, label: "Casa Pink Street N2",   poly: polyN([[0.700, 0.398], [0.730, 0.398], [0.760, 0.448], [0.700, 0.448]]), color: 0xc46b50 },
    { id: "h_c_5",  type: "house", floors: 4, label: "Prédio Centro-SW1",     poly: rectN(0.120, 0.492, 0.268, 0.550), color: 0xb85a48 },
    { id: "h_c_6",  type: "house", floors: 2, label: "Moradia Centro-SW2",    poly: rectN(0.270, 0.492, 0.352, 0.550), color: 0xc46b50 },
    { id: "h_c_7",  type: "house", floors: 3, slanted: true, label: "Casa Triângulo Sul",    poly: polyN([[0.484, 0.492], [0.530, 0.492], [0.530, 0.550]]), color: 0xa64d3e },
    { id: "h_c_8",  type: "house", floors: 4, label: "Prédio Pink Street S1", poly: rectN(0.568, 0.492, 0.662, 0.550), color: 0xb85a48 },
    { id: "h_c_9",  type: "house", floors: 5, slanted: true, label: "Prédio Pink Street S2", poly: polyN([[0.700, 0.492], [0.785, 0.492], [0.818, 0.550], [0.700, 0.550]]), color: 0xc46b50 },
    { id: "h_s_1",  type: "house", floors: 4, label: "Prédio Cais-1",         poly: rectN(0.156, 0.635, 0.250, 0.680), color: 0xb85a48 },
    { id: "h_s_2",  type: "house", floors: 3, label: "Prédio Cais-2",         poly: rectN(0.282, 0.635, 0.382, 0.680), color: 0xc46b50 },
    { id: "h_s_3",  type: "house", floors: 5, label: "Prédio Cais-3",         poly: rectN(0.416, 0.635, 0.532, 0.680), color: 0xa64d3e },
    { id: "h_s_4",  type: "house", floors: 2, label: "Moradia Cais-5",        poly: rectN(0.700, 0.635, 0.762, 0.680), color: 0xc46b50 },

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

  // Metadados geométricos partilhados com o Radar Circular (ui_shell.js) — fonte única da verdade!
  const ROAD_POLYS = [
    rectN(0.060, 0.680, 0.794, 0.725), // Avenida Sul (junto ao passadiço)
    rectN(0.065, 0.552, 0.794, 0.592), // Rua paralela Centro-Sul
    rectN(0.090, 0.365, 0.715, 0.398), // Rua paralela Norte
    rectN(0.058, 0.450, 0.090, 0.685), // Ligação vertical Oeste (frente à Casa de Nero)
    polyN([[0.058, 0.450], [0.132, 0.365], [0.185, 0.398], [0.090, 0.488]]), // Curva NW junto ao Parque Oeste
    rectN(0.762, 0.552, 0.794, 0.725), // Ligação vertical Este (fecha o circuito!)
    polyN([[0.320, 0.365], [0.380, 0.398], [0.530, 0.552], [0.482, 0.552]]), // Rua DIAGONAL interior
    rectN(0.205, 0.448, 0.435, 0.492), // Ligação horizontal interior Oeste-Centro
    rotRectN(0.745, 0.328, 0.145, 0.042, -34), // Ramal inclinado que entra no Pátio Nordeste!
    // Acesso suave em asfalto até ao portão da Garagem do Videoclip (+166, -194)
    polyN([[0.680, 0.270], [0.718, 0.270], [0.724, 0.382], [0.686, 0.382]])
  ];

  const PED_POLYS = [
    rectN(0.128, 0.185, 0.168, 0.365),
    rectN(0.128, 0.185, 0.377, 0.238),
    rectN(0.336, 0.185, 0.377, 0.365),
    rectN(0.090, 0.448, 0.205, 0.492),
    rectN(0.530, 0.398, 0.568, 0.552),
    rectN(0.662, 0.398, 0.700, 0.552),
    rectN(0.250, 0.592, 0.282, 0.680),
    rectN(0.382, 0.592, 0.416, 0.680),
    rectN(0.532, 0.592, 0.568, 0.680),
    rectN(0.662, 0.592, 0.700, 0.680),
    rotRectN(0.752, 0.165, 0.088, 0.036, -34),
    rotRectN(0.835, 0.288, 0.036, 0.220, -34)
  ];

  const PINK_POLY = rectN(0.430, 0.448, 0.780, 0.492);
  const BOARDWALK_POLY = polyN([[0.0, 0.725], [0.86, 0.725], [1.0, 0.99], [0.0, 0.99]]);

  // ============================================================================
  // TEXTURAS CLÁSSICAS DE BAIXA RESOLUÇÃO (PARTILHADAS EM CACHE — 0 LAG!)
  // ============================================================================
  function makeFacadeTexture(THREE, baseHex, hasGarageGround, isNight = false) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const col = new THREE.Color(baseHex);
    ctx.fillStyle = `#${col.getHexString()}`;
    ctx.fillRect(0, 0, 128, 128);

    for (let y = 0; y < 128; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.03)";
      ctx.fillRect(0, y, 128, 4);
    }
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(0, 118, 128, 10);

    for (let row = 0; row < 2; row++) {
      for (let colIdx = 0; colIdx < 3; colIdx++) {
        const wx = 12 + colIdx * 40;
        const wy = 14 + row * 56;
        ctx.fillStyle = "rgba(235,230,218,0.85)";
        ctx.fillRect(wx - 3, wy - 3, 26, 36);
        const lit = ((row * 3 + colIdx) % 2 === 0);
        ctx.fillStyle = lit ? (isNight ? "#ffd27d" : "#7c94ad") : "#1a2230";
        ctx.fillRect(wx, wy, 20, 30);
        ctx.fillStyle = "rgba(220,215,205,0.7)";
        ctx.fillRect(wx + 9, wy, 2, 30);
        ctx.fillRect(wx, wy + 14, 20, 2);
      }
    }

    if (hasGarageGround) {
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
    tex.repeat.set(0.16, 0.16);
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
    ctx.font = "bold 38px Helvetica, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 256, 58);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 2;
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
    tex.repeat.set(0.12, 0.12);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 2;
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
    tex.repeat.set(0.22, 0.22);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 2;
    return tex;
  }

  // Textura única para TODA a grelha 30×10 do Parque Sul (1 único draw call em vez de 42!)
  function makeParkingGridTexture(THREE, cols, rows) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#242e3f";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "rgba(226,232,240,0.82)";
    ctx.lineWidth = 2;
    const cw = 512 / cols;
    const rh = 256 / rows;
    for (let i = 0; i <= cols; i++) {
      const x = Math.round(i * cw) + 0.5;
      ctx.beginPath(); ctx.moveTo(x, 2); ctx.lineTo(x, 254); ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      const y = Math.round(r * rh) + 0.5;
      ctx.beginPath(); ctx.moveTo(2, y); ctx.lineTo(510, y); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 2;
    return tex;
  }

  function createExtrudedPolygonMesh(THREE, polyXZ, height, y0, mat) {
    const shape = new THREE.Shape();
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

  // Teste exato de distância/empurrão contra polígono 2D (evita cantos invisíveis em prédios inclinados!)
  function pointInPolygon2D(px, pz, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][1];
      const xj = poly[j][0], zj = poly[j][1];
      const intersect = ((zi > pz) !== (zj > pz)) && (px < ((xj - xi) * (pz - zi)) / ((zj - zi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function resolveCircleAgainstPoly(pos, radius, poly) {
    let bestD2 = 1e18, bestCx = pos.x, bestCz = pos.z;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const ax = poly[j][0], az = poly[j][1];
      const bx = poly[i][0], bz = poly[i][1];
      const abx = bx - ax, abz = bz - az;
      const len2 = abx * abx + abz * abz || 1e-9;
      let t = ((pos.x - ax) * abx + (pos.z - az) * abz) / len2;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const cx = ax + abx * t;
      const cz = az + abz * t;
      const dx = pos.x - cx, dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; bestCx = cx; bestCz = cz; }
    }
    const inside = pointInPolygon2D(pos.x, pos.z, poly);
    if (inside) {
      const d = Math.sqrt(bestD2) || 0.001;
      const nx = (bestCx - pos.x) / d;
      const nz = (bestCz - pos.z) / d;
      pos.x = bestCx + nx * radius;
      pos.z = bestCz + nz * radius;
      return true;
    }
    if (bestD2 < radius * radius) {
      const d = Math.sqrt(bestD2) || 0.001;
      pos.x = bestCx + ((pos.x - bestCx) / d) * radius;
      pos.z = bestCz + ((pos.z - bestCz) / d) * radius;
      return true;
    }
    return false;
  }

  // ============================================================================
  // CONSTRUTOR 3D COMPLETO DO MAPA PRINCIPAL (OTIMIZADO PARA PCs MAIS FRACOS!)
  // ============================================================================
  function buildMasterplan3D(THREE, scene, opts = {}) {
    const colliders = [];
    const landmarks = [];
    const buildingMeshes = [];
    const skipSet = new Set(opts.skipIds || []);
    const root = new THREE.Group();
    root.name = "PinkStreetMasterplan3D";
    scene.add(root);

    const isNight = !!opts.isNight;
    const asphaltTex = makeAsphaltTexture(THREE);
    const boardwalkTex = makeCalcadaTexture(THREE, "#b59568");
    const yellowPedTex = makeCalcadaTexture(THREE, "#c7b670");
    const pinkTex = makeCalcadaTexture(THREE, "#cc4b89");

    // Cache de materiais partilhados (poupa ~80% VRAM e chamadas WebGL!)
    const facadeMatCache = new Map();
    const getFacadeMat = (hex, hasGarage) => {
      const key = `${hex}_${hasGarage ? 1 : 0}_${isNight ? 1 : 0}`;
      if (facadeMatCache.has(key)) return facadeMatCache.get(key);
      const tex = makeFacadeTexture(THREE, hex, hasGarage, isNight);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.80,
        emissive: isNight ? new THREE.Color(0x281e12) : new THREE.Color(0x000000),
        emissiveIntensity: isNight ? 0.25 : 0.0
      });
      facadeMatCache.set(key, mat);
      return mat;
    };

    // 1. Base geral urbana + Rio Tejo a Sul
    const baseGround = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, 1400),
      new THREE.MeshStandardMaterial({ color: isNight ? 0x262b36 : 0x3b404c, roughness: 0.94 })
    );
    baseGround.rotation.x = -Math.PI / 2;
    baseGround.position.set(0, -0.06, 0);
    root.add(baseGround);

    const waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1600, 560),
      new THREE.MeshStandardMaterial({
        color: isNight ? 0x103152 : 0x16446e,
        emissive: isNight ? new THREE.Color(0x091d36) : new THREE.Color(0x000000),
        emissiveIntensity: isNight ? 0.45 : 0,
        roughness: 0.28,
        metalness: 0.35
      })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(0, -0.85, toZ(1.0) + 250);
    root.add(waterMesh);

    // 2. Grande Passadiço ao pé do Rio (Bege — frente Sul com 9 barracas!)
    const boardwalkMat = new THREE.MeshStandardMaterial({ map: boardwalkTex, roughness: 0.88 });
    root.add(createFlatPolygonMesh(THREE, BOARDWALK_POLY, 0.02, boardwalkMat));
    const railWall = new THREE.Mesh(
      new THREE.BoxGeometry(WORLD_W, 0.95, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x8d96a6, roughness: 0.82 })
    );
    railWall.position.set(0, 0.48, toZ(0.985));
    root.add(railWall);
    colliders.push({ minX: -WORLD_W * 0.52, maxX: WORLD_W * 0.52, minZ: toZ(0.975), maxZ: toZ(1.02), minY: 0, maxY: 4 });

    // 3. Sistema Fechado de Estradas para Carros (y = 0.04)
    const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.90 });
    ROAD_POLYS.forEach(rp => root.add(createFlatPolygonMesh(THREE, rp, 0.04, roadMat)));

    // 4. Passagens para Pedestres em Calçada (y = 0.065)
    const pedMat = new THREE.MeshStandardMaterial({ map: yellowPedTex, roughness: 0.86 });
    PED_POLYS.forEach(pp => root.add(createFlatPolygonMesh(THREE, pp, 0.065, pedMat)));

    // 5. PINK STREET para Pedestres (y = 0.08, guarda-chuvas coloridos + pilaretes nos extremos!)
    const pinkMat = new THREE.MeshStandardMaterial({
      map: pinkTex,
      roughness: 0.78,
      emissive: isNight ? new THREE.Color(0x3a0f24) : new THREE.Color(0x000000),
      emissiveIntensity: isNight ? 0.22 : 0
    });
    root.add(createFlatPolygonMesh(THREE, PINK_POLY, 0.08, pinkMat));

    const umbColors = [0xffd23f, 0x38bdf8, 0xf472b6, 0x4ade80, 0xfb923c, 0xc084fc];
    const umbMats = umbColors.map(col => new THREE.MeshStandardMaterial({
      color: col,
      emissive: isNight ? new THREE.Color(col) : new THREE.Color(0x000000),
      emissiveIntensity: isNight ? 0.18 : 0,
      roughness: 0.6,
      side: THREE.DoubleSide
    }));
    const umbGeo = new THREE.ConeGeometry(1.15, 0.46, 8);
    for (let u = 0; u < 20; u++) {
      const ux = toX(0.440 + u * 0.0172);
      const uz = toZ(0.470) + (u % 2 === 0 ? -4.2 : 4.2);
      const um = new THREE.Mesh(umbGeo, umbMats[u % umbMats.length]);
      um.position.set(ux, 5.6 + (u % 3) * 0.24, uz);
      root.add(um);
    }

    // Pilaretes discretos nas entradas da Pink Street (impedem carros de invadir a rua pedonal, mas peões passam livres!)
    const bollardGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.85, 6);
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0x1f242e, roughness: 0.5, metalness: 0.65 });
    [toX(0.432), toX(0.776)].forEach(bx => {
      [-38, -32, -26, -20, -14].forEach(bz => {
        const bm = new THREE.Mesh(bollardGeo, bollardMat);
        bm.position.set(bx, 0.48, bz);
        root.add(bm);
      });
    });

    // 6. Construir todas as 53 estruturas 3D (partilhando materiais + 1 textura de grelha por parque!)
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x5c362c, roughness: 0.88 });
    const parkWestMat = new THREE.MeshStandardMaterial({ color: 0x242e3f, roughness: 0.90 });
    const kioskBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.65 });
    const awningMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.55 });

    for (let i = 0; i < BUILDINGS.length; i++) {
      const b = BUILDINGS[i];
      const info = polyCenterAndBounds(b.poly);
      landmarks.push({ id: b.id, type: b.type, label: b.label, floors: b.floors, x: info.cx, z: info.cz, w: info.w, d: info.d });

      if (b.type === "parking") {
        if (b.id === "park_south") {
          // 1 ÚNICO MESH com textura 30×10 = 300 lugares perfeitos (poupa 41 draw calls!)
          const psMat = new THREE.MeshStandardMaterial({
            map: makeParkingGridTexture(THREE, 30, 10),
            roughness: 0.88
          });
          const psPlane = new THREE.Mesh(new THREE.PlaneGeometry(info.w, info.d), psMat);
          psPlane.rotation.x = -Math.PI / 2;
          psPlane.position.set(info.cx, 0.06, info.cz);
          psPlane.receiveShadow = true;
          root.add(psPlane);
        } else {
          root.add(createFlatPolygonMesh(THREE, b.poly, 0.055, parkWestMat));
        }
        continue;
      }

      if (skipSet.has(b.id)) {
        // Alas laterais de enquadramento para manter a silhueta exata da planta 2D à volta dos interiores visitáveis!
        if (b.id === "hero_house") {
          const heroMat = getFacadeMat(0x3b4886, false);
          const wings = [
            [[info.minX, info.minZ], [info.maxX, info.minZ], [info.maxX, 44.4], [info.minX, 44.4]],
            [[info.minX, 79.6], [info.maxX, 79.6], [info.maxX, info.maxZ], [info.minX, info.maxZ]],
            [[info.minX, 44.4], [-388.4, 44.4], [-388.4, 79.6], [info.minX, 79.6]]
          ];
          wings.forEach(wp => {
            const wm = createExtrudedPolygonMesh(THREE, wp, 13.6, 0.0, [roofMat, heroMat]);
            root.add(wm);
            buildingMeshes.push(wm);
            const wi = polyCenterAndBounds(wp);
            colliders.push({ minX: wi.minX, maxX: wi.maxX, minZ: wi.minZ, maxZ: wi.maxZ, minY: 0, maxY: 14.5 });
          });
        } else if (b.id === "bar_musicbox") {
          // Alas R/C apenas (4.2m altura — 1 piso!) ladeando o interior visitável do Bar Music Box (-28..-10, -61..-45)
          const mbMat = getFacadeMat(0xb8401e, false);
          const wings = [
            [[-100.8, -87.7], [-28.2, -87.7], [-28.2, -44.8], [-58.8, -44.8]],
            [[-9.8, -87.7], [25.2, -87.7], [25.2, -44.8], [-9.8, -44.8]],
            [[-28.2, -87.7], [-9.8, -87.7], [-9.8, -61.2], [-28.2, -61.2]]
          ];
          wings.forEach((wp, wiIdx) => {
            const wm = createExtrudedPolygonMesh(THREE, wp, 4.3, 0.0, [roofMat, mbMat]);
            root.add(wm);
            buildingMeshes.push(wm);
            const wi = polyCenterAndBounds(wp);
            colliders.push({
              minX: wi.minX, maxX: wi.maxX, minZ: wi.minZ, maxZ: wi.maxZ,
              minY: 0, maxY: 5.0,
              poly: wiIdx === 0 ? wp : null
            });
          });
        }
        continue;
      }

      if (b.type === "kiosk") {
        const kH = 2.7;
        root.add(createExtrudedPolygonMesh(THREE, b.poly, kH, 0.02, kioskBodyMat));
        root.add(createExtrudedPolygonMesh(THREE, b.poly, 0.35, kH + 0.02, awningMat));
        colliders.push({ minX: info.minX, maxX: info.maxX, minZ: info.minZ, maxZ: info.maxZ, minY: 0, maxY: kH + 0.5 });
        continue;
      }

      const h = b.type === "garage_only" ? 4.4 : (b.floors <= 1 ? 4.2 : (0.8 + b.floors * 3.2));
      const hasGarage = (b.type === "house_garage" || b.type === "garage_only");
      const wallMat = getFacadeMat(b.color || 0xb85a48, hasGarage);
      const bMesh = createExtrudedPolygonMesh(THREE, b.poly, h, 0.0, [roofMat, wallMat]);
      root.add(bMesh);
      buildingMeshes.push(bMesh);

      if (b.type === "bar" || b.type === "hero_house" || b.type === "garage_only") {
        const bgCol = b.type === "hero_house" ? "#1e293b" : (b.type === "garage_only" ? "#14532d" : "#111827");
        const fgCol = b.type === "hero_house" ? "#f2b705" : (b.id === "bar_elecuente" ? "#d8b4fe" : "#fb923c");
        const signMat = new THREE.MeshBasicMaterial({ map: makeSignTexture(THREE, b.label.toUpperCase(), bgCol, fgCol), side: THREE.DoubleSide });
        const signW = Math.min(11.0, Math.max(5.5, info.w * 0.45));
        const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(signW, 1.6), signMat);
        signMesh.position.set(info.cx, h + 1.1, info.cz);
        root.add(signMesh);
      }

      colliders.push({
        minX: info.minX, maxX: info.maxX, minZ: info.minZ, maxZ: info.maxZ,
        minY: 0, maxY: h + 1,
        poly: b.slanted ? b.poly : null
      });
    }

    // 7. Candeeiros urbanos destrutíveis progressivamente por partes (sem PointLights pesadas!)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1f242e, roughness: 0.5, metalness: 0.7 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe09e });
    const lampCoords = [
      // Rua Norte
      [toX(0.18), toZ(0.372)], [toX(0.35), toZ(0.372)], [toX(0.55), toZ(0.372)], [toX(0.70), toZ(0.372)],
      // Rua Centro-Sul
      [toX(0.14), toZ(0.572)], [toX(0.34), toZ(0.572)], [toX(0.56), toZ(0.572)], [toX(0.74), toZ(0.572)],
      // Avenida Sul & Passadiço
      [toX(0.16), toZ(0.728)], [toX(0.36), toZ(0.728)], [toX(0.56), toZ(0.728)], [toX(0.76), toZ(0.728)],
      [toX(0.22), toZ(0.84)],  [toX(0.48), toZ(0.84)],  [toX(0.72), toZ(0.84)],
      // Rua Oeste (junto à Casa de Nero)
      [-368.5, 18], [-368.5, 42], [-368.5, 86], [-368.5, 128]
    ];
    for (let i = 0; i < lampCoords.length; i++) {
      const [lx, lz] = lampCoords[i];
      if (opts.propsFX && opts.propsFX.createModularLampPost) {
        opts.propsFX.createModularLampPost({ x: lx, y: 0.04, z: lz, height: 6.4, armDirX: 0, poleMat, bulbMat, withPointLight: false });
      } else {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 6.0, 6), poleMat);
        mast.position.set(lx, 3.0, lz);
        root.add(mast);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), bulbMat);
        lamp.position.set(lx, 6.1, lz);
        root.add(lamp);
      }
    }

    return {
      root,
      waterMesh,
      colliders,
      landmarks,
      buildingMeshes,
      buildings: BUILDINGS,
      spawnPlayer: skipSet.has("hero_house")
        ? { x: -374.8, y: 4.2, z: 61.4 }
        : { x: toX(0.074), y: 0.05, z: toZ(0.56) }, // Sala 1.º Direito no jogo principal / porta da rua na vista rápida!
      spawnCars: [
        { kind: "monza",  name: "Monza SL/E 84",  x: -363.5, z: 63.0,  yaw: 0,           colorHex: "#8b1e24" },
        { kind: "police", name: "Polícia PSP",    x: 96.6,   z: 148.0, yaw: Math.PI,     colorHex: "#f2f4f8" },
        { kind: "sedan",  name: "Sedan Clássico", x: -150.0, z: 166.0, yaw: Math.PI / 2, colorHex: "#294f7a" }
      ],
      bounds: { minX: -WORLD_W * 0.495, maxX: WORLD_W * 0.495, minZ: -WORLD_D * 0.495, maxZ: WORLD_D * 0.49 }
    };
  }

  return {
    WORLD_W,
    WORLD_D,
    BUILDINGS,
    ROAD_POLYS,
    PED_POLYS,
    PINK_POLY,
    BOARDWALK_POLY,
    buildMasterplan3D,
    resolveCircleAgainstPoly,
    toX,
    toZ
  };
})();
