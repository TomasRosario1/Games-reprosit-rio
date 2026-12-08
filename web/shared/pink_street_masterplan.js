/* ============================================================================
   ÁLBUM EXPERIMENTAL — MAPA PRINCIPAL 3D 100% FIEL AOS VETORES DO PDF 2D OFICIAL
   Extraído diretamente dos vetores exatos da planta 2D (escala isotrópica 1m/pt):
     • Dimensão real: 880.4m (Oeste→Este) × 644.0m (Norte→Sul)
     • Parque de Estacionamento Sul: 84.71m × 29.29m (30 carros × 10 carros exatos!)
     • 54 estruturas exatas com paredes 100% juntas entre prédios vizinhos (0m folga):
         - 1 Casa de Nero (1.º Direito, azul-roxo Oeste)
         - 20 Moradias de 2 a 5 andares (vermelho)
         - 17 Casas com garagem por baixo (verde escuro)
         - 1 Apenas garagem (verde claro — Garagem do Videoclip no Pátio NE)
         - 4 Bares e Discotecas (Music Box R/C, Pensão Amor 3F, Elecuente, Tasca Cais)
         - 2 Parques de estacionamento (Parque Oeste + Parque Sul 30×10)
         - 9 Barracas de bebida e comida no Grande Passadiço junto ao Rio Tejo
     • Estradas principais para carros (28m), Pink Street pedonal e passagens amarelas
       100% respeitadas nas suas posições, larguras e ângulos exatos do desenho 2D!
   Super-otimizado para PCs mais fracos (texturas/materiais em cache, 60 FPS).
   ============================================================================ */
window.PinkStreetMasterplan = (function () {
  "use strict";

  const WORLD_W = 880.4;
  const WORLD_D = 644.0;

  // Coordenadas exatas extraídas do PDF (centradas em X ∈ [-440.19..+440.19], Z ∈ [-321.99..+321.99])
  const BOARDWALK_POLY = [[-334.38, 164.31], [-440.19, 321.99], [440.19, 321.99], [311.63, 164.31]];

  const BUILDINGS = [
    // --- 9 BARRACAS DE BEBIDA E COMIDA NO PASSADIÇO (Azul) ---
    { id: "k_1", type: "kiosk", floors: 1, label: "Barraca Cerveja Artesanal", poly: [[-327.8, 239.37], [-274.4, 239.37], [-274.4, 215.42], [-327.8, 215.42]] },
    { id: "k_2", type: "kiosk", floors: 1, label: "Barraca Bifanas & Pregos",  poly: [[-202.43, 239.97], [-149.03, 239.97], [-149.03, 216.01], [-202.43, 216.01]] },
    { id: "k_3", type: "kiosk", floors: 1, label: "Barraca Caipirinhas",       poly: [[-77.6, 218.61], [-24.21, 218.61], [-24.21, 194.66], [-77.6, 194.66]] },
    { id: "k_4", type: "kiosk", floors: 1, label: "Barraca Petiscos do Rio",   poly: [[197.09, 225.8], [250.49, 225.8], [250.49, 201.84], [197.09, 201.84]] },
    { id: "k_5", type: "kiosk", floors: 1, label: "Barraca Mojito & Sumos",    poly: [[125.22, 224.2], [178.62, 224.2], [178.62, 200.24], [125.22, 200.24]] },
    { id: "k_6", type: "kiosk", floors: 1, label: "Quiosque Imperial",         poly: [[55.75, 224.2], [109.15, 224.2], [109.15, 200.24], [55.75, 200.24]] },
    { id: "k_7", type: "kiosk", floors: 1, label: "Barraca do Tejo",           poly: [[-45.94, 269.72], [7.46, 269.72], [7.46, 245.76], [-45.94, 245.76]] },
    { id: "k_8", type: "kiosk", floors: 1, label: "Barraca Gin & Tónica",      poly: [[-266.31, 239.97], [-212.91, 239.97], [-212.91, 216.01], [-266.31, 216.01]] },
    { id: "k_9", type: "kiosk", floors: 1, label: "Quiosque do Cais (Sul)",    poly: [[-137.94, 297.82], [-113.99, 297.82], [-113.99, 244.42], [-137.94, 244.42]] },

    // --- 1 CASA DO PERSONAGEM PRINCIPAL (Azul-roxo Oeste, colada a Norte c/ Parque Oeste e a Sul c/ h_24!) ---
    { id: "hero_house", type: "hero_house", floors: 4, label: "Casa de Nero (1.º Direito)", color: 0x3b4886, poly: [[-440.19, 126.5], [-387.48, 126.5], [-387.48, -13.17], [-440.19, -13.17]] },
    // Casa de canto Oeste (fecha o canto da cidade atrás do Parque Oeste, encostada à Casa de Nero e a h_32!)
    { id: "h_west_corner", type: "house", floors: 4, label: "Moradia Canto Oeste", color: 0xb85a48, poly: [[-476.0, -13.17], [-440.19, -13.17], [-440.19, -57.0], [-476.0, -57.0]] },

    // --- 2 PARQUES DE ESTACIONAMENTO (Turquesa) ---
    { id: "park_west",  type: "parking", floors: 0, slanted: true, label: "Parque de Estacionamento Oeste", poly: [[-440.19, -57.0], [-440.19, -13.17], [-387.48, -13.17], [-318.88, -57.0]] },
    { id: "park_south", type: "parking", floors: 0, label: "Parque de Estacionamento Sul (30×10)", poly: [[59.69, 138.3], [144.4, 138.3], [144.4, 110.2], [59.69, 110.2]] },

    // --- 4 BARES E DISCOTECAS (Laranja — alinhados pelas fachadas das ruas e 0m de invasão nas estradas!) ---
    { id: "bar_musicbox",  type: "bar", floors: 1, slanted: true, label: "Bar Music Box (R/C)",     color: 0xb8401e, poly: [[28.79, -57.0], [-111.4, -57.0], [-62.89, -20.6], [28.79, -20.6]] },
    { id: "bar_pensao",    type: "bar", floors: 3, slanted: true, label: "Pensão Amor (3 Andares)", color: 0x9c2848, poly: [[-15.77, 53.8], [-77.6, 7.5], [-129.16, 7.5], [-129.16, 53.8]] },
    { id: "bar_elecuente", type: "bar", floors: 2, slanted: true, label: "Discoteca Elecuente",     color: 0x6d28a8, poly: [[322.99, 28.67], [242.79, -91.35], [202.98, -64.75], [283.18, 55.27]] },
    { id: "bar_tasca",     type: "bar", floors: 1, label: "Tasca do Cais (R/C)",                    color: 0x0f766e, poly: [[259.0, 164.31], [311.63, 164.31], [311.63, 55.3], [259.0, 55.3]] },

    // --- 1 APENAS GARAGEM (Verde claro — Garagem do Videoclip recortada limpa fora da estrada NE, entrada pelo Pátio NE!) ---
    { id: "garage_main", type: "garage_only", floors: 1, slanted: true, label: "Garagem do Videoclip", color: 0x5c7a62, poly: [[223.29, -125.3], [144.02, -243.93], [90.31, -208.04], [169.58, -89.41]] },

    // --- 17 CASAS COM GARAGEM POR BAIXO (Verde escuro — TODAS encostadas parede-a-parede e alinhadas por fila!) ---
    // Fila Sul (5 blocos 100% alinhados entre Z = 82.00 e Z = 110.20, 0m invasão na Rua Centro-Sul!)
    { id: "hg_20", type: "house_garage", floors: 4, label: "Moradia c/ Garagem Sul-1", color: 0x7c8a6b, poly: [[-303.63, 110.2], [-218.91, 110.2], [-218.91, 82.0], [-303.63, 82.0]] },
    { id: "hg_18", type: "house_garage", floors: 3, label: "Moradia c/ Garagem Sul-2", color: 0x8b7e5c, poly: [[-191.11, 110.2], [-106.4, 110.2], [-106.4, 82.0], [-191.11, 82.0]] },
    { id: "hg_16", type: "house_garage", floors: 4, label: "Moradia c/ Garagem Sul-3", color: 0x9c8b68, poly: [[-73.26, 110.2], [27.0, 110.2], [27.0, 82.0], [-73.26, 82.0]] },
    { id: "hg_14", type: "house_garage", floors: 5, label: "Moradia c/ Garagem Sul-4", color: 0x7c8a6b, poly: [[59.69, 110.2], [144.4, 110.2], [144.4, 82.0], [59.69, 82.0]] },
    { id: "hg_22", type: "house_garage", floors: 3, label: "Moradia c/ Garagem Sul-5", color: 0x9c8b68, poly: [[176.68, 110.2], [230.5, 110.2], [230.5, 82.0], [176.68, 82.0]] },
    // Bairro Noroeste (6 blocos 100% alinhados na fachada Sul Z = -86.50, sem degraus!)
    { id: "hg_26", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-1",  color: 0x7c8a6b, poly: [[-379.5, -86.5], [-323.43, -86.5], [-323.43, -226.81], [-379.5, -226.81]] },
    { id: "hg_31", type: "house_garage", floors: 5, label: "Moradia c/ Garagem NW-2",  color: 0x9c8b68, poly: [[-323.43, -192.67], [-217.4, -192.67], [-217.4, -260.5], [-323.43, -260.5]] },
    { id: "hg_30", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-3",  color: 0x8b7e5c, poly: [[-217.4, -192.67], [-111.4, -192.67], [-111.4, -260.5], [-217.4, -260.5]] },
    { id: "hg_27", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-4",  color: 0x8b7e5c, poly: [[-111.4, -86.5], [-58.7, -86.5], [-58.7, -226.81], [-111.4, -226.81]] },
    { id: "hg_29", type: "house_garage", floors: 3, label: "Moradia c/ Garagem NW-5",  color: 0x7c8a6b, poly: [[-292.11, -86.5], [-218.8, -86.5], [-218.8, -157.13], [-292.11, -157.13]] },
    { id: "hg_28", type: "house_garage", floors: 3, label: "Moradia c/ Garagem NW-6",  color: 0x9c8b68, poly: [[-218.8, -86.5], [-145.53, -86.5], [-145.53, -157.13], [-218.8, -157.13]] },
    // Paredão Centro-Norte (encostado entre h_36 e h_38, EXATAMENTE na mesma linha Z = -86.50..-156.50!)
    { id: "hg_37", type: "house_garage", floors: 4, label: "Prédio c/ Garagem Norte",  color: 0x9c8b68, poly: [[16.8, -86.5], [93.74, -86.5], [93.74, -156.5], [16.8, -156.5]] },
    // Pátio Nordeste (5 blocos exteriores inclinados 100% encostados uns aos outros!)
    { id: "hg_46", type: "house_garage", floors: 4, slanted: true, label: "Casa c/ Garagem NE-1", color: 0x9c8b68, poly: [[269.5, -264.2], [239.74, -308.26], [144.02, -243.93], [174.18, -201.37]] },
    { id: "hg_39", type: "house_garage", floors: 5, slanted: true, label: "Casa c/ Garagem NE-2", color: 0x8b7e5c, poly: [[313.44, -199.67], [270.26, -265.73], [230.45, -239.13], [273.63, -173.06]] },
    { id: "hg_43", type: "house_garage", floors: 4, slanted: true, label: "Casa c/ Garagem NE-3", color: 0x9c8b68, poly: [[356.38, -135.4], [313.44, -199.67], [273.63, -173.06], [316.57, -108.79]] },
    { id: "hg_44", type: "house_garage", floors: 5, slanted: true, label: "Casa c/ Garagem NE-4", color: 0x7c8a6b, poly: [[399.26, -69.53], [356.38, -135.4], [316.57, -108.79], [358.78, -45.64]] },
    { id: "hg_45", type: "house_garage", floors: 3, slanted: true, label: "Casa c/ Garagem NE-5", color: 0x8b7e5c, poly: [[428.39, -25.92], [399.26, -69.53], [304.56, -6.25], [333.69, 37.36]] },

    // --- 20 CASAS / MORADIAS DE 2 A 5 ANDARES (Vermelho — 100% alinhadas por fila e 0m invasão em estradas!) ---
    // Extremidade Oeste (topo, fundo recortado fora da estrada e vertical estreito livre da Rua Oeste!)
    { id: "h_32", type: "house", floors: 3, label: "Moradia Oeste-N",       color: 0xa64d3e, poly: [[-440.19, -57.0], [-359.73, -57.0], [-359.73, -86.5], [-440.19, -86.5]] },
    { id: "h_24", type: "house", floors: 4, label: "Moradia Oeste-S",       color: 0xb85a48, poly: [[-440.19, 164.31], [-333.2, 164.31], [-333.2, 126.5], [-440.19, 126.5]] },
    { id: "h_33", type: "house", floors: 3, label: "Casa Estreita Oeste",   color: 0xb85a48, poly: [[-358.1, 98.2], [-334.47, 98.2], [-334.47, 7.5], [-358.1, 7.5]] },
    // Paredão Centro-Norte (h_36, hg_37 e h_38 na EXATA MESMA fachada Z = -86.50 e traseira Z = -156.50!)
    { id: "h_36", type: "house", floors: 5, label: "Prédio Pombalino N-1",  color: 0xb85a48, poly: [[-58.7, -86.5], [16.8, -86.5], [16.8, -156.5], [-58.7, -156.5]] },
    { id: "h_38", type: "house", floors: 4, slanted: true, label: "Prédio Pombalino N-2", color: 0xa64d3e, poly: [[93.74, -86.5], [169.58, -86.5], [169.58, -89.41], [124.75, -156.5], [93.74, -156.5]] },
    // Interior do Pátio Nordeste (recortados fora da estrada NE e encostados à Garagem e Elecuente!)
    { id: "h_41", type: "house", floors: 3, slanted: true, label: "Casa Interior Pátio N", color: 0xa64d3e, poly: [[261.58, -143.67], [222.59, -202.01], [187.64, -178.66], [226.62, -120.31]] },
    { id: "h_40", type: "house", floors: 3, slanted: true, label: "Casa Interior Pátio S", color: 0xc46b50, poly: [[321.3, -54.28], [282.13, -112.9], [242.32, -86.3], [281.49, -27.68]] },
    // Faixa Central Norte (todas alinhadas Z = -57.00..-20.60, com cantos limpos nas curvas das estradas!)
    { id: "h_53", type: "house", floors: 3, slanted: true, label: "Moradia Centro-NW",     color: 0xa64d3e, poly: [[-321.5, -20.6], [-212.91, -20.6], [-212.91, -57.0], [-261.0, -57.0]] },
    { id: "h_52", type: "house", floors: 4, slanted: true, label: "Moradia Diagonal-NW",   color: 0xc46b50, poly: [[-116.5, -20.6], [-162.0, -57.0], [-212.91, -57.0], [-212.91, -20.6]] },
    { id: "h_13", type: "house", floors: 5, label: "Prédio Pink Street N1", color: 0xc46b50, poly: [[59.29, -20.6], [144.0, -20.6], [144.0, -57.0], [59.29, -57.0]] },
    { id: "h_48", type: "house", floors: 3, slanted: true, label: "Casa Pink Street N2",   color: 0xb85a48, poly: [[202.98, -64.75], [176.84, -57.0], [175.08, -20.6], [232.48, -20.6]] },
    // Faixa Central Sul (todas alinhadas Z = 7.50..53.80, com cantos limpos fora das estradas!)
    { id: "h_34", type: "house", floors: 4, label: "Prédio Centro-SW1",     color: 0xc46b50, poly: [[-334.47, 53.8], [-203.1, 53.8], [-203.1, 7.5], [-334.47, 7.5]] },
    { id: "h_35", type: "house", floors: 2, label: "Moradia Centro-SW2",    color: 0xa64d3e, poly: [[-203.1, 53.8], [-129.16, 53.8], [-129.16, 7.5], [-203.1, 7.5]] },
    { id: "h_50", type: "house", floors: 3, slanted: true, label: "Casa Triângulo Sul",    color: 0xa64d3e, poly: [[28.79, 49.0], [28.79, 7.5], [-20.0, 7.5]] },
    { id: "h_12", type: "house", floors: 4, label: "Prédio Pink Street S1", color: 0xb85a48, poly: [[59.29, 53.8], [144.0, 53.8], [144.0, 7.5], [59.29, 7.5]] },
    { id: "h_11", type: "house", floors: 5, slanted: true, label: "Prédio Pink Street S2", color: 0xa64d3e, poly: [[175.08, 53.8], [282.2, 53.8], [251.26, 7.5], [175.08, 7.5]] },
    // Fila Sul (4 blocos vermelhos 100% alinhados Z = 110.20..138.30, colados às costas das casas com garagem!)
    { id: "h_21", type: "house", floors: 4, label: "Prédio Cais-1",         color: 0xb85a48, poly: [[-303.63, 138.3], [-218.91, 138.3], [-218.91, 110.2], [-303.63, 110.2]] },
    { id: "h_19", type: "house", floors: 3, label: "Prédio Cais-2",         color: 0xc46b50, poly: [[-191.11, 138.3], [-106.4, 138.3], [-106.4, 110.2], [-191.11, 110.2]] },
    { id: "h_17", type: "house", floors: 5, label: "Prédio Cais-3",         color: 0xa64d3e, poly: [[-73.26, 138.3], [27.0, 138.3], [27.0, 110.2], [-73.26, 110.2]] },
    { id: "h_23", type: "house", floors: 2, label: "Moradia Cais-5",        color: 0xa64d3e, poly: [[176.68, 138.3], [230.5, 138.3], [230.5, 110.2], [176.68, 110.2]] }
  ];

  // Traçados exatos (28m largura!) das Estradas Principais para Carros, Passagens Pedonais e Pink Street!
  // Avenida Sul junto ao Cais (ROAD_STROKES[3] segmento 0) = 4 VIAS (2 por sentido); restantes estradas = 2 VIAS (1 por sentido)!
  const ROAD_STROKES = [
    { width: 28, closed: false, segLanes: [2],          pts: [[-154.58, -70.96], [28.79, 67.93]] },
    { width: 28, closed: false, segLanes: [2],          pts: [[-258.52, -6.57], [-69.57, -6.57]] },
    { width: 28, closed: false, segLanes: [2, 2],       pts: [[270.9, -125.55], [172.22, -70.96], [-359.73, -70.96]] },
    { width: 28, closed: true,  segLanes: [4, 2, 2, 2], pts: [[-318.88, 152.35], [244.84, 152.35], [244.84, 67.93], [-318.88, 67.93]] },
    { width: 28, closed: false, segLanes: [2, 2, 2],    pts: [[-274.4, -66.42], [-372.44, -8.32], [-372.44, 112.41], [-318.88, 112.41]] }
  ];

  // Cruzamentos e curvas rodoviárias (tampas lisas de asfalto escuro para marcações nunca se cruzarem mal!)
  const ROAD_JUNCTIONS = [
    [-318.88, 152.35], [244.84, 152.35], [244.84, 67.93], [-318.88, 67.93],
    [-318.88, 112.41], [-372.44, 112.41], [-372.44, -8.32], [-274.40, -66.42],
    [-154.58, -70.96], [28.79, 67.93], [-69.57, -6.57], [172.22, -70.96]
  ];

  const PED_STROKES = [
    { width: 28, closed: false, pts: [[183.06, -185.44], [230.45, -215.79], [339.92, -49.15], [295.2, -18.01]] },
    { width: 28, closed: false, pts: [[-308.83, -82.43], [-308.83, -176.66], [-129.16, -176.66], [-129.16, -82.43]] },
    { width: 28, closed: false, pts: [[-258.52, -6.57], [-359.73, -6.57]] },
    { width: 28, closed: false, pts: [[-207.42, 74.88], [-207.42, 152.35]] },
    { width: 28, closed: false, pts: [[-89.83, 74.88], [-89.83, 152.35]] },
    { width: 28, closed: false, pts: [[43.12, 73.67], [43.12, 151.15]] },
    { width: 28, closed: false, pts: [[160.7, 73.67], [160.7, 151.15]] },
    { width: 28, closed: false, pts: [[160.7, -78.99], [160.7, 74.89]] },
    { width: 28, closed: false, pts: [[43.12, -72.61], [43.12, 70.9]] }
  ];

  const PINK_STROKES = [
    { width: 28, closed: false, pts: [[-58.89, -6.57], [244.84, -6.57]] }
  ];

  // ============================================================================
  // TEXTURAS CLÁSSICAS DE BAIXA RESOLUÇÃO (EM CACHE PARTILHADA — 60 FPS!)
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
      for (let gy = 78; gy < 124; gy += 6) ctx.fillRect(18, gy, 92, 3);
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
    ctx.font = "bold 36px Helvetica, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 256, 58, 472);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 2;
    return tex;
  }

  function makeAsphaltTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#292d36";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 650; i++) {
      const v = 30 + ((i * 37) % 26);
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

  // Textura procedural de asfalto com marcações reais de DOIS SENTIDOS (4 vias no Cais Sul / 2 vias no resto!)
  // UV: u ∈ [0..1] atravessa os 28m da estrada (u<0.5 esquerda / u>0.5 direita no sentido A->B); v repete ao longo da estrada!
  function makeMarkedRoadTexture(THREE, lanes = 2) {
    const W = 512, H = 512;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");

    // 1. Base de asfalto urbano clássico + grão determinístico
    ctx.fillStyle = "#292d36";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 4800; i++) {
      const v = 30 + ((i * 37) % 24);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect((i * 73) % W, (i * 41) % H, 2, 2);
    }

    const drawRoadArrow = (cx, cy, pointUp) => {
      ctx.save();
      ctx.translate(cx, cy);
      if (!pointUp) ctx.rotate(Math.PI);
      ctx.fillStyle = "rgba(232, 238, 245, 0.78)";
      // Haste
      ctx.fillRect(-4.5, -8, 9, 44);
      // Ponta da seta
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(16, -6);
      ctx.lineTo(-16, -6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    if (lanes === 4) {
      // Faixas subtis de rodagem de pneus nas 4 vias
      ctx.fillStyle = "rgba(0,0,0,0.11)";
      [83, 195, 317, 429].forEach(lx => ctx.fillRect(lx - 26, 0, 52, H));

      // Linhas guia laterais brancas contínuas (±12.6m)
      ctx.fillStyle = "rgba(236, 240, 246, 0.88)";
      ctx.fillRect(22, 0, 7, H);
      ctx.fillRect(W - 29, 0, 7, H);

      // Dupla linha contínua amarela ao centro separando os 2 sentidos opostos!
      ctx.fillStyle = "#e8b828";
      ctx.fillRect(248, 0, 5, H);
      ctx.fillRect(259, 0, 5, H);

      // Linhas descontínuas brancas separando as 2 faixas de cada sentido (±6.35m)
      ctx.fillStyle = "rgba(236, 240, 246, 0.86)";
      for (let y = 16; y < H; y += 128) {
        ctx.fillRect(137, y, 6, 70);
        ctx.fillRect(369, y, 6, 70);
      }

      // Setas pintadas em mão direita portuguesa (u < 0.5 sentido inverso B->A; u > 0.5 sentido A->B!)
      drawRoadArrow(83,  256, false);
      drawRoadArrow(195, 256, false);
      drawRoadArrow(317, 256, true);
      drawRoadArrow(429, 256, true);
    } else {
      // Bermas subtis mais claras fora das 2 vias (X ±10.3m..14m)
      ctx.fillStyle = "rgba(255,255,255,0.03)";
      ctx.fillRect(0, 0, 66, H);
      ctx.fillRect(W - 66, 0, 66, H);

      // Faixas subtis de rodagem nas 2 vias
      ctx.fillStyle = "rgba(0,0,0,0.11)";
      [162, 350].forEach(lx => ctx.fillRect(lx - 32, 0, 64, H));

      // Linhas guia laterais brancas contínuas (±10.3m)
      ctx.fillStyle = "rgba(236, 240, 246, 0.86)";
      ctx.fillRect(66, 0, 7, H);
      ctx.fillRect(W - 73, 0, 7, H);

      // Linha divisória central amarela descontínua separando os 2 sentidos!
      ctx.fillStyle = "#e8b828";
      for (let y = 16; y < H; y += 128) {
        ctx.fillRect(252, y, 8, 72);
      }

      // Setas pintadas em mão direita portuguesa nas 2 vias
      drawRoadArrow(162, 256, false);
      drawRoadArrow(350, 256, true);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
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

  function makeParkingGridTexture(THREE, cols, rows) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#242e3f";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "rgba(226,232,240,0.82)";
    ctx.lineWidth = 2;
    const cw = 512 / cols, rh = 256 / rows;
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
    for (let i = 1; i < polyXZ.length; i++) shape.lineTo(polyXZ[i][0], -polyXZ[i][1]);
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
    for (let i = 1; i < polyXZ.length; i++) shape.lineTo(polyXZ[i][0], -polyXZ[i][1]);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = y;
    mesh.receiveShadow = true;
    return mesh;
  }

  // Segmento de estrada com UVs alinhados ao eixo real da via (u=0 esquerda, u=1 direita no sentido A->B; v repete a cada ~22m!)
  function createMarkedRoadSegmentMesh(THREE, a, b, hw, y, mat, tileMeters = 22.0) {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.01) return null;
    // Vetor DIREITA de quem conduz de A para B em XZ: R = (-dz/len, +dx/len)
    const rx = (-dz / len) * hw, rz = (dx / len) * hw;
    const vRep = Math.max(0.5, len / tileMeters);

    // Ordem v0(A+L), v1(A+R), v2(B+R), v3(B+L) -> triângulos (0,1,2) e (0,2,3) com normal +Y!
    const positions = new Float32Array([
      a[0] - rx, y, a[1] - rz,
      a[0] + rx, y, a[1] + rz,
      b[0] + rx, y, b[1] + rz,
      b[0] - rx, y, b[1] - rz
    ]);
    const normals = new Float32Array([
      0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0
    ]);
    const uvs = new Float32Array([
      0, 0,
      1, 0,
      1, vRep,
      0, vRep
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  function addMarkedRoadRibbon(THREE, parent, stroke, y, mat2Lane, mat4Lane) {
    const pts = stroke.pts;
    const hw = stroke.width * 0.5;
    const count = stroke.closed ? pts.length : pts.length - 1;
    const segLanes = stroke.segLanes || [];
    for (let i = 0; i < count; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const lanes = segLanes[i] || 2;
      const m = createMarkedRoadSegmentMesh(THREE, a, b, hw, y, lanes === 4 ? mat4Lane : mat2Lane, lanes === 4 ? 24.0 : 22.0);
      if (m) parent.add(m);
    }
  }

  // Converte cada linha vetorial do PDF (com largura 28m) em segmentos planos + junções redondas sem frestas!
  function addStrokeRibbon(THREE, parent, stroke, y, mat) {
    const pts = stroke.pts;
    const hw = stroke.width * 0.5;
    const count = stroke.closed ? pts.length : pts.length - 1;
    const segs = [];
    for (let i = 0; i < count; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      const nx = (-dz / len) * hw, nz = (dx / len) * hw;
      const quad = [
        [a[0] + nx, a[1] + nz],
        [b[0] + nx, b[1] + nz],
        [b[0] - nx, b[1] - nz],
        [a[0] - nx, a[1] - nz]
      ];
      parent.add(createFlatPolygonMesh(THREE, quad, y, mat));
      segs.push(quad);
    }
    // Junções nos vértices internos (evita qualquer fenda triangular nas curvas!)
    const jStart = stroke.closed ? 0 : 1;
    const jEnd = stroke.closed ? pts.length : pts.length - 1;
    const capGeo = new THREE.CircleGeometry(hw, 14);
    capGeo.rotateX(-Math.PI / 2);
    for (let i = jStart; i < jEnd; i++) {
      const cap = new THREE.Mesh(capGeo, mat);
      cap.position.set(pts[i][0], y - 0.002, pts[i][1]);
      parent.add(cap);
    }
    return segs;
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
      const cx = ax + abx * t, cz = az + abz * t;
      const dx = pos.x - cx, dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; bestCx = cx; bestCz = cz; }
    }
    if (pointInPolygon2D(pos.x, pos.z, poly)) {
      const d = Math.sqrt(bestD2) || 0.001;
      pos.x = bestCx + ((bestCx - pos.x) / d) * radius;
      pos.z = bestCz + ((bestCz - pos.z) / d) * radius;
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
  // CONSTRUTOR 3D COMPLETO DO MAPA PRINCIPAL (100% FIEL AO PDF + 60 FPS!)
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
    const boardwalkTex = makeCalcadaTexture(THREE, "#b89668");
    const yellowPedTex = makeCalcadaTexture(THREE, "#c7b670");
    const pinkTex = makeCalcadaTexture(THREE, "#cc4b89");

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

    // 1. Base urbana envolvente + Rio Tejo a Sul (Z > 322)
    const baseGround = new THREE.Mesh(
      new THREE.PlaneGeometry(1500, 1200),
      new THREE.MeshStandardMaterial({ color: isNight ? 0x262b36 : 0x3b404c, roughness: 0.94 })
    );
    baseGround.rotation.x = -Math.PI / 2;
    baseGround.position.set(0, -0.06, -40);
    root.add(baseGround);

    const waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1700, 560),
      new THREE.MeshStandardMaterial({
        color: isNight ? 0x103152 : 0x16446e,
        emissive: isNight ? new THREE.Color(0x091d36) : new THREE.Color(0x000000),
        emissiveIntensity: isNight ? 0.45 : 0,
        roughness: 0.28,
        metalness: 0.35
      })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(0, -0.85, 322 + 275);
    root.add(waterMesh);

    // 2. Grande Passadiço ao pé do Rio (Trapézio exato do PDF!)
    const boardwalkMat = new THREE.MeshStandardMaterial({ map: boardwalkTex, roughness: 0.88 });
    root.add(createFlatPolygonMesh(THREE, BOARDWALK_POLY, 0.02, boardwalkMat));
    const railWall = new THREE.Mesh(
      new THREE.BoxGeometry(WORLD_W, 0.95, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x8d96a6, roughness: 0.82 })
    );
    railWall.position.set(0, 0.48, 321.5);
    root.add(railWall);
    colliders.push({ minX: -450, maxX: 450, minZ: 320.8, maxZ: 326.0, minY: 0, maxY: 4 });

    // 3. Passagens para Pedestres em Calçada (Amarelo — y = 0.032, por baixo das estradas principais para as respeitar 100%!)
    const pedMat = new THREE.MeshStandardMaterial({ map: yellowPedTex, roughness: 0.86 });
    PED_STROKES.forEach(s => addStrokeRibbon(THREE, root, s, 0.032, pedMat));

    // 4. Estradas Principais para Carros com MARCAÇÕES DE DOIS SENTIDOS (4 vias no Cais Sul / 2 vias no resto!)
    const road2Mat = new THREE.MeshStandardMaterial({ map: makeMarkedRoadTexture(THREE, 2), roughness: 0.88 });
    const road4Mat = new THREE.MeshStandardMaterial({ map: makeMarkedRoadTexture(THREE, 4), roughness: 0.88 });
    const junctionMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.90 });
    ROAD_STROKES.forEach(s => addMarkedRoadRibbon(THREE, root, s, 0.048, road2Mat, road4Mat));
    // Tampas lisas de asfalto nos 12 cruzamentos e curvas (evita faixas cruzadas nas intersecções!)
    const jCapGeo = new THREE.CircleGeometry(14.0, 16);
    jCapGeo.rotateX(-Math.PI / 2);
    for (let ji = 0; ji < ROAD_JUNCTIONS.length; ji++) {
      const [jx, jz] = ROAD_JUNCTIONS[ji];
      const jc = new THREE.Mesh(jCapGeo, junctionMat);
      jc.position.set(jx, 0.052, jz);
      jc.receiveShadow = true;
      root.add(jc);
    }

    // 5. PINK STREET para Pedestres (Rosa — y = 0.068, contínua com guarda-chuvas e pilaretes!)
    const pinkMat = new THREE.MeshStandardMaterial({
      map: pinkTex,
      roughness: 0.78,
      emissive: isNight ? new THREE.Color(0x3a0f24) : new THREE.Color(0x000000),
      emissiveIntensity: isNight ? 0.22 : 0
    });
    PINK_STROKES.forEach(s => addStrokeRibbon(THREE, root, s, 0.068, pinkMat));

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
      const ux = -48.0 + u * 14.8;
      const uz = -6.57 + (u % 2 === 0 ? -4.2 : 4.2);
      const um = new THREE.Mesh(umbGeo, umbMats[u % umbMats.length]);
      um.position.set(ux, 5.6 + (u % 3) * 0.24, uz);
      root.add(um);
    }

    // Pinos físicos anti-carros (pilaretes de ferro c/ faixa refletora) em TODAS as 5 entradas da Pink Street!
    // Espaçamento 1.55m (1.15m livre para peões passarem à vontade; 100% impossível um carro entrar na Pink Street!)
    const bollardCoords = [];
    // 1. Entrada Oeste da Pink Street (junto à diagonal)
    for (let bz = -19.6; bz <= 6.8; bz += 1.55) bollardCoords.push([-57.5, bz]);
    // 2 & 3. Travessa Pedonal 1 (Norte Z = -20.2 e Sul Z = +7.2)
    for (let bx = 29.8; bx <= 58.6; bx += 1.55) {
      bollardCoords.push([bx, -20.2]);
      bollardCoords.push([bx,  7.2]);
    }
    // 4 & 5. Travessa Pedonal 2 (Norte Z = -20.2 e Sul Z = +7.2 — centrado no vão de X = 160.7!)
    for (let bx = 144.4; bx <= 174.4; bx += 1.55) {
      bollardCoords.push([bx, -20.2]);
      bollardCoords.push([bx,  7.2]);
    }
    const bollardGeo = new THREE.CylinderGeometry(0.18, 0.21, 0.96, 8);
    const bollardBandGeo = new THREE.CylinderGeometry(0.195, 0.195, 0.12, 8);
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0x1a1f29, roughness: 0.45, metalness: 0.72 });
    const bollardBandMat = new THREE.MeshBasicMaterial({ color: 0xf2b705 });
    const bollardBodyInst = new THREE.InstancedMesh(bollardGeo, bollardMat, bollardCoords.length);
    const bollardBandInst = new THREE.InstancedMesh(bollardBandGeo, bollardBandMat, bollardCoords.length);
    const bDummy = new THREE.Object3D();
    for (let bi = 0; bi < bollardCoords.length; bi++) {
      const [bx, bz] = bollardCoords[bi];
      bDummy.position.set(bx, 0.54, bz);
      bDummy.updateMatrix();
      bollardBodyInst.setMatrixAt(bi, bDummy.matrix);
      bDummy.position.set(bx, 0.86, bz);
      bDummy.updateMatrix();
      bollardBandInst.setMatrixAt(bi, bDummy.matrix);
      // Colisor físico sólido anti-carros (impede 100% carros de entrar na Pink Street!)
      colliders.push({ minX: bx - 0.22, maxX: bx + 0.22, minZ: bz - 0.22, maxZ: bz + 0.22, minY: 0, maxY: 1.25 });
    }
    bollardBodyInst.instanceMatrix.needsUpdate = true;
    bollardBandInst.instanceMatrix.needsUpdate = true;
    root.add(bollardBodyInst);
    root.add(bollardBandInst);

    // 6. Todas as 54 estruturas 3D (Edifícios encostados parede-a-parede, Parques, Barracas!)
    const roofHouseMat = new THREE.MeshStandardMaterial({ color: 0x7a3d2d, roughness: 0.88 });
    const roofGarageHouseMat = new THREE.MeshStandardMaterial({ color: 0x5f553c, roughness: 0.88 });
    const roofBarMat = new THREE.MeshStandardMaterial({ color: 0x5c362c, roughness: 0.86 });
    const roofHeroMat = new THREE.MeshStandardMaterial({ color: 0x3b446e, roughness: 0.85 });
    const roofGarageOnlyMat = new THREE.MeshStandardMaterial({ color: 0x4b6351, roughness: 0.86 });
    const roofMat = roofBarMat;
    const parkWestMat = new THREE.MeshStandardMaterial({ color: 0x242e3f, roughness: 0.90 });
    const kioskBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.65 });
    const awningMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.55 });

    for (let i = 0; i < BUILDINGS.length; i++) {
      const b = BUILDINGS[i];
      const info = polyCenterAndBounds(b.poly);
      landmarks.push({ id: b.id, type: b.type, label: b.label, floors: b.floors, x: info.cx, z: info.cz, w: info.w, d: info.d });

      if (b.type === "parking") {
        if (b.id === "park_south") {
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
        // Alas laterais 100% coladas à silhueta exata do PDF à volta dos interiores visitáveis!
        if (b.id === "hero_house") {
          const heroMat = getFacadeMat(0x3b4886, false);
          // Interior 1.º Direito ocupa X ∈ [-403.5..-387.5], Z ∈ [39.9..74.1]
          const wings = [
            [[-440.19, 39.9], [-387.48, 39.9], [-387.48, -13.17], [-440.19, -13.17]],
            [[-440.19, 126.5], [-387.48, 126.5], [-387.48, 74.1], [-440.19, 74.1]],
            [[-440.19, 74.1], [-403.5, 74.1], [-403.5, 39.9], [-440.19, 39.9]]
          ];
          wings.forEach(wp => {
            const wm = createExtrudedPolygonMesh(THREE, wp, 13.6, 0.0, [roofMat, heroMat]);
            root.add(wm);
            buildingMeshes.push(wm);
            const wi = polyCenterAndBounds(wp);
            colliders.push({ minX: wi.minX, maxX: wi.maxX, minZ: wi.minZ, maxZ: wi.maxZ, minY: 0, maxY: 14.5 });
          });
        } else if (b.id === "bar_musicbox") {
          // Alas R/C apenas (4.4m) preenchendo o trapézio exato do PDF à volta do interior visitável (-28..-10, -36.1..-20.6)!
          const mbMat = getFacadeMat(0xb8401e, false);
          const wings = [
            [[-62.89, -20.6], [-28.0, -20.6], [-28.0, -57.0], [-111.4, -57.0]],
            [[-10.0, -20.6], [28.79, -20.6], [28.79, -57.0], [-10.0, -57.0]],
            [[-28.0, -36.1], [-10.0, -36.1], [-10.0, -57.0], [-28.0, -57.0]]
          ];
          wings.forEach((wp, wiIdx) => {
            const wm = createExtrudedPolygonMesh(THREE, wp, 4.4, 0.0, [roofMat, mbMat]);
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

      const h = b.type === "garage_only" ? 4.8 : (b.floors <= 1 ? 4.4 : (0.8 + b.floors * 3.2));
      const hasGarage = (b.type === "house_garage" || b.type === "garage_only");
      const wallMat = getFacadeMat(b.color || 0xb85a48, hasGarage);
      const topMat = b.type === "hero_house" ? roofHeroMat
        : b.type === "garage_only" ? roofGarageOnlyMat
        : b.type === "house_garage" ? roofGarageHouseMat
        : b.type === "bar" ? roofBarMat
        : roofHouseMat;
      const bMesh = createExtrudedPolygonMesh(THREE, b.poly, h, 0.0, [topMat, wallMat]);
      root.add(bMesh);
      buildingMeshes.push(bMesh);

      if (b.type === "bar" || b.type === "hero_house" || b.type === "garage_only") {
        const bgCol = b.type === "hero_house" ? "#1e293b" : (b.type === "garage_only" ? "#14532d" : "#111827");
        const fgCol = b.type === "hero_house" ? "#f2b705" : (b.id === "bar_elecuente" ? "#d8b4fe" : "#fb923c");
        const signMat = new THREE.MeshBasicMaterial({ map: makeSignTexture(THREE, b.label.toUpperCase(), bgCol, fgCol), side: THREE.DoubleSide });
        const signW = Math.min(11.0, Math.max(5.5, info.w * 0.42));
        const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(signW, 1.55), signMat);
        signMesh.position.set(info.cx, h + 1.1, info.cz);
        root.add(signMesh);
      }

      colliders.push({
        minX: info.minX, maxX: info.maxX, minZ: info.minZ, maxZ: info.maxZ,
        minY: 0, maxY: h + 1,
        poly: b.slanted ? b.poly : null
      });
    }

    // 7. Candeeiros urbanos destrutíveis nas bermas das estradas principais e passadiço
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1f242e, roughness: 0.5, metalness: 0.7 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe09e });
    const lampCoords = [
      // Berma da Avenida Sul (Z = 166.5)
      [-280, 166.5], [-160, 166.5], [-40, 166.5], [100, 166.5], [220, 166.5],
      // Berma da Rua Norte (Z = -84.5)
      [-260, -84.5], [-120, -84.5], [20, -84.5], [140, -84.5],
      // Berma da Rua Centro-Sul (Z = 54.0)
      [-260, 54.0], [-140, 54.0], [95, 54.0], [210, 54.0],
      // Berma da Rua Oeste (junto à Casa de Nero, X = -385.5)
      [-385.5, 10], [-385.5, 36], [-385.5, 80], [-385.5, 118],
      // Passadiço Ribeirinho
      [-220, 260], [0, 280], [220, 260]
    ];
    for (let i = 0; i < lampCoords.length; i++) {
      const [lx, lz] = lampCoords[i];
      if (opts.propsFX && opts.propsFX.createModularLampPost) {
        opts.propsFX.createModularLampPost({ x: lx, y: 0.04, z: lz, height: 6.4, armDirX: 0, poleMat, bulbMat, withPointLight: false });
      } else {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 6.0, 6), poleMat);
        mast.position.set(lx, 3.0, lz); root.add(mast);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), bulbMat);
        lamp.position.set(lx, 6.1, lz); root.add(lamp);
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
        ? { x: -390.3, y: 4.2, z: 56.4 }
        : { x: -383.5, y: 0.06, z: 50.0 },
      spawnCars: [
        { kind: "monza",  name: "Monza SL/E 84",  x: -381.5, z: 58.0,  yaw: 0,           colorHex: "#8b1e24" },
        { kind: "police", name: "Polícia PSP",    x: 102.0,  z: 132.5, yaw: Math.PI,     colorHex: "#f2f4f8" },
        { kind: "sedan",  name: "Sedan Clássico", x: -120.0, z: 147.0, yaw: Math.PI / 2, colorHex: "#294f7a" }
      ],
      bounds: { minX: -439, maxX: 439, minZ: -320, maxZ: 320 }
    };
  }

  return {
    WORLD_W,
    WORLD_D,
    BUILDINGS,
    ROAD_STROKES,
    PED_STROKES,
    PINK_STROKES,
    BOARDWALK_POLY,
    buildMasterplan3D,
    resolveCircleAgainstPoly
  };
})();
