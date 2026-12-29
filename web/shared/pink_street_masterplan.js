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
         - 4 Bares e Discotecas (Music Box R/C, Pensão Amor 3F, Elocuente, Tasca Cais)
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

  // Geometria Road-First (auditada com 0 invasões, 0 sobreposições, 0 rachas entre prédios e 0 becos/obstáculos!):
  //   • Estradas Principais para Carros = 12.50m total fachada-a-fachada com piais (5 carros lado a lado: 8.80m rodagem 2 vias + 2×1.85m pial; Av. Ribeira = 10.65m 4 vias + 1.85m pial Norte)
  //   • Ruas pedonais amarelas & Pink Street = 7.50m livres de fachada a fachada (3 carros lado a lado!)
  const BOARDWALK_POLY = [[-372.60, 130.00], [-406.30, 208.84], [330.90, 208.84], [266.80, 130.00]];

  // Sistema de coordenadas do Vale & Mata Nordeste (exatamente à frente de Pátio NE / hg_46..hg_45)
  const FO_OX = 295.0, FO_OZ = -140.0;
  const FO_NX = 0.8315, FO_NZ = -0.5556; // eixo +u para Nordeste (vale adentro)
  const FO_TX = 0.5556, FO_TZ = 0.8315;  // eixo +v transversal (NW -> SE)

  function forestUV(x, z) {
    const dx = x - FO_OX, dz = z - FO_OZ;
    return { u: dx * FO_NX + dz * FO_NZ, v: dx * FO_TX + dz * FO_TZ };
  }

  function forestXZ(u, v) {
    return [FO_OX + u * FO_NX + v * FO_TX, FO_OZ + u * FO_NZ + v * FO_TZ];
  }

  function forestStartU(v) {
    if (v <= -109) return -2.5;
    if (v <= -102) {
      const t = (v + 109) / 7;
      return -2.5 - t * 42.7;
    }
    if (v <= 42) return -45.2;
    if (v <= 49) {
      const t = (v - 42) / 7;
      return -45.2 + t * 49.7;
    }
    if (v <= 118) return 4.5;
    if (v <= 134) {
      const t = (v - 118) / 16;
      return 4.5 + t * 6.0;
    }
    return 10.5;
  }

  function getForestTerrainY(x, z) {
    const { u, v } = forestUV(x, z);
    const startU = forestStartU(v);
    const du = u - startU;
    if (du <= 0 || v < -225 || v > 205) return 0;
    const t = Math.min(1, du / 340);
    const valleyDist = Math.abs(v + 12);
    const baseClimb = Math.pow(t, 1.32) * 64.0;
    const ridgeWall = Math.pow(t, 0.92) * Math.pow(Math.min(1, valleyDist / 145), 1.45) * 58.0;
    const edgeSmooth = Math.min(1, du / 40);
    const undul = edgeSmooth * (Math.sin(u * 0.036 + v * 0.024) * 4.2 + Math.cos(u * 0.068 - v * 0.049) * 2.1);
    let flankFade = 1.0;
    if (v > 165) flankFade *= Math.max(0, 1 - (v - 165) / 40);
    if (v < -185) flankFade *= Math.max(0, 1 - (-185 - v) / 40);
    return Math.max(0, (baseClimb + ridgeWall + undul) * flankFade);
  }

  const FOREST_VALLEY_POLY = [
    forestXZ(-2.5, -205),
    forestXZ(-2.5, -109),
    forestXZ(-45.2, -102),
    forestXZ(-45.2, 42),
    forestXZ(4.5, 49),
    forestXZ(4.5, 118),
    forestXZ(10.5, 134),
    forestXZ(10.5, 185),
    forestXZ(320, 185),
    forestXZ(320, -205)
  ];

  const BUILDINGS = [
    // --- 7 ZONAS DE ROULOTTES DE COMIDA & BEBIDA NO PASSADIÇO (5 arquétipos distintos: 3 bebida + 2 comida!) ---
    { id: "k_1", type: "kiosk", floors: 1, label: "Zona Roulottes · Cais Poente",   roulottes: ["drink_imperial", "food_bifanas"],  poly: [[-327.8, 189.45], [-274.4, 189.45], [-274.4, 165.50], [-327.8, 165.50]] },
    { id: "k_8", type: "kiosk", floors: 1, label: "Zona Roulottes · Gin & Petiscos",roulottes: ["drink_gin", "food_petiscos"],      poly: [[-266.31, 189.45], [-212.91, 189.45], [-212.91, 165.50], [-266.31, 165.50]] },
    { id: "k_2", type: "kiosk", floors: 1, label: "Zona Roulottes · Bifanas & Mojito",roulottes: ["food_bifanas", "drink_cocktail"],poly: [[-202.43, 189.45], [-149.03, 189.45], [-149.03, 165.50], [-202.43, 165.50]] },
    { id: "k_3", type: "kiosk", floors: 1, label: "Zona Roulottes · Caipirinha & Burger",roulottes: ["drink_cocktail", "food_petiscos"],poly: [[-77.6, 184.30], [-24.21, 184.30], [-24.21, 160.35], [-77.6, 160.35]] },
    { id: "k_6", type: "kiosk", floors: 1, label: "Zona Roulottes · Imperial & Bifana",roulottes: ["drink_imperial", "food_bifanas"],poly: [[55.75, 189.89], [109.15, 189.89], [109.15, 165.93], [55.75, 165.93]] },
    { id: "k_5", type: "kiosk", floors: 1, label: "Zona Roulottes · Gin & Petiscos",roulottes: ["drink_gin", "food_petiscos"],      poly: [[125.22, 189.89], [178.62, 189.89], [178.62, 165.93], [125.22, 165.93]] },
    { id: "k_4", type: "kiosk", floors: 1, label: "Zona Roulottes · Petiscos & Imperial",roulottes: ["food_petiscos", "drink_imperial"],poly: [[197.09, 191.49], [250.49, 191.49], [250.49, 167.53], [197.09, 167.53]] },

    // --- 1 CASA DO PERSONAGEM PRINCIPAL (Azul-roxo Oeste · 12.50m c/ piais livre à frente na Rua do Alecrim!) ---
    { id: "hero_house", type: "hero_house", floors: 4, label: "Casa de Nero (1.º Direito)", color: 0x3b4886, street: "RUA DO ALECRIM", doorEdge: 1, doorNums: [16, 14, 12], doorTs: [0.19, 0.512, 0.80], poly: [[-425.31, 117.50], [-372.60, 117.50], [-372.60, -13.17], [-425.31, -13.17]] },
    // Casa de canto Oeste (fecha o canto da cidade atrás do Parque Oeste, encostada à Casa de Nero e a h_32!)
    { id: "h_west_corner", type: "house", floors: 4, label: "Moradia Canto Oeste", color: 0xb85a48, street: "RUA DO ALECRIM", doorEdge: 1, doorNums: [2], doorTs: [0.50], poly: [[-461.12, -13.17], [-425.31, -13.17], [-425.31, -54.00], [-461.12, -54.00]] },

    // --- 2 PARQUES DE ESTACIONAMENTO (Turquesa) ---
    { id: "park_west",  type: "parking", floors: 0, slanted: true, label: "Parque de Estacionamento Oeste", poly: [[-425.31, -54.00], [-425.31, -13.17], [-372.60, -13.17], [-311.08, -54.00]] },
    { id: "park_south", type: "parking", floors: 0, label: "Parque de Estacionamento Sul (30×10)", poly: [[36.29, 117.50], [121.00, 117.50], [121.00, 89.40], [36.29, 89.40]] },

    // --- 4 BARES E DISCOTECAS (Laranja — alinhados pelas fachadas das ruas e 0m sobreposição!) ---
    { id: "bar_musicbox",  type: "bar", floors: 1, slanted: true, label: "Bar Music Box (R/C)",     color: 0xb8401e, street: "RUA NOVA DO CARVALHO", doorEdge: 2, doorNums: [24], doorTs: [0.478], poly: [[28.79, -41.50], [-111.40, -41.50], [-62.89, -5.10], [28.79, -5.10]] },
    { id: "bar_pensao",    type: "bar", floors: 3, slanted: true, label: "Pensão Amor (3 Andares)", color: 0x9c2848, street: "RUA NOVA DO CARVALHO", doorEdge: 0, doorNums: [], doorTs: [], poly: [[-17.77, 48.70], [-73.00, 7.40], [-131.16, 7.40], [-131.16, 48.70]] },
    { id: "bar_elecuente", type: "bar", floors: 2, slanted: true, label: "Discoteca Elocuente",     color: 0x6d28a8, street: "RUA NOVA DO CARVALHO", doorEdge: 2, doorNums: [58], doorTs: [0.5453], poly: [[275.44, 22.08], [201.91, -87.96], [162.10, -61.36], [235.63, 48.68]] },
    { id: "bar_tasca",     type: "bar", floors: 1, label: "Tasca do Cais (R/C)",                    color: 0x0f766e, street: "RUA BERNARDINO COSTA", doorEdge: 3, doorNums: [], doorTs: [], poly: [[194.82, 159.20], [247.45, 159.20], [247.45, 61.20], [194.82, 61.20]] },

    // --- 1 APENAS GARAGEM (Verde claro — SEM porta de prédio / SEM número, entrada automóvel pelo Pátio NE!) ---
    { id: "garage_main", type: "garage_only", floors: 1, slanted: true, label: "Garagem do Videoclip", color: 0x5c7a62, poly: [[196.24, -99.20], [116.97, -217.84], [63.26, -181.95], [142.53, -63.32]] },

    // --- 17 CASAS COM GARAGEM POR BAIXO (Verde escuro — TODAS encostadas parede-a-parede e alinhadas por fila!) ---
    // Fila Sul (5 blocos 100% alinhados entre Z = 61.20 e Z = 89.40, travessas pedonais = 7.50m = 3 carros!)
    { id: "hg_20", type: "house_garage", floors: 4, label: "Moradia c/ Garagem Sul-1", color: 0x7c8a6b, street: "RUA DA BOAVISTA", doorEdge: 2, doorNums: [5, 3],     doorTs: [0.28, 0.72], poly: [[-255.90, 89.40], [-171.18, 89.40], [-171.18, 61.20], [-255.90, 61.20]] },
    { id: "hg_18", type: "house_garage", floors: 3, label: "Moradia c/ Garagem Sul-2", color: 0x8b7e5c, street: "RUA DA BOAVISTA", doorEdge: 2, doorNums: [11, 9],    doorTs: [0.28, 0.72], poly: [[-163.68, 89.40], [-78.97, 89.40], [-78.97, 61.20], [-163.68, 61.20]] },
    { id: "hg_16", type: "house_garage", floors: 4, label: "Moradia c/ Garagem Sul-3", color: 0x9c8b68, street: "RUA DA BOAVISTA", doorEdge: 2, doorNums: [19, 17, 15], doorTs: [0.20, 0.50, 0.80], poly: [[-71.47, 89.40], [28.79, 89.40], [28.79, 61.20], [-71.47, 61.20]] },
    { id: "hg_14", type: "house_garage", floors: 5, label: "Moradia c/ Garagem Sul-4", color: 0x7c8a6b, street: "RUA DA BOAVISTA", doorEdge: 2, doorNums: [25, 23],   doorTs: [0.28, 0.72], poly: [[36.29, 89.40], [121.00, 89.40], [121.00, 61.20], [36.29, 61.20]] },
    { id: "hg_22", type: "house_garage", floors: 3, label: "Moradia c/ Garagem Sul-5", color: 0x9c8b68, street: "RUA DA BOAVISTA", doorEdge: 2, doorNums: [29],       doorTs: [0.50], poly: [[128.50, 89.40], [182.32, 89.40], [182.32, 61.20], [128.50, 61.20]] },
    // Bairro Noroeste (6 blocos 100% alinhados na fachada Sul Z = -54.00 + Travessa de São Paulo 7.50m!)
    { id: "hg_26", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-1",  color: 0x7c8a6b, street: "RUA DE SÃO PAULO", doorEdge: 0, doorNums: [2],      doorTs: [0.50], poly: [[-415.50, -54.00], [-359.43, -54.00], [-359.43, -194.31], [-415.50, -194.31]] },
    { id: "hg_31", type: "house_garage", floors: 5, label: "Moradia c/ Garagem NW-2",  color: 0x9c8b68, street: "TRAVESSA DE SÃO PAULO", doorEdge: 0, doorNums: [2, 4], doorTs: [0.28, 0.72], poly: [[-359.43, -132.13], [-253.40, -132.13], [-253.40, -199.96], [-359.43, -199.96]] },
    { id: "hg_30", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-3",  color: 0x8b7e5c, street: "TRAVESSA DE SÃO PAULO", doorEdge: 0, doorNums: [6, 8], doorTs: [0.28, 0.72], poly: [[-253.40, -132.13], [-147.40, -132.13], [-147.40, -199.96], [-253.40, -199.96]] },
    { id: "hg_27", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-4",  color: 0x8b7e5c, street: "RUA DE SÃO PAULO", doorEdge: 0, doorNums: [18],     doorTs: [0.50], poly: [[-147.40, -54.00], [-94.70, -54.00], [-94.70, -194.31], [-147.40, -194.31]] },
    { id: "hg_29", type: "house_garage", floors: 3, label: "Moradia c/ Garagem NW-5",  color: 0x7c8a6b, street: "RUA DE SÃO PAULO", doorEdge: 0, doorNums: [6, 8],   doorTs: [0.28, 0.72], poly: [[-351.93, -54.00], [-253.40, -54.00], [-253.40, -124.63], [-351.93, -124.63]] },
    { id: "hg_28", type: "house_garage", floors: 3, label: "Moradia c/ Garagem NW-6",  color: 0x9c8b68, street: "RUA DE SÃO PAULO", doorEdge: 0, doorNums: [12, 14], doorTs: [0.28, 0.72], poly: [[-253.40, -54.00], [-154.90, -54.00], [-154.90, -124.63], [-253.40, -124.63]] },
    // Paredão Centro-Norte (encostado entre h_36 e h_38, EXATAMENTE na linha Z = -54.00!)
    { id: "hg_37", type: "house_garage", floors: 4, label: "Prédio c/ Garagem Norte",  color: 0x9c8b68, street: "RUA DE SÃO PAULO", doorEdge: 0, doorNums: [28, 30], doorTs: [0.28, 0.72], poly: [[-19.20, -54.00], [57.74, -54.00], [57.74, -124.00], [-19.20, -124.00]] },
    // Pátio Nordeste & Anel Este (acesso aberto à mata NE no lugar dos antigos lotes NE-2 e NE-3!)
    { id: "hg_46", type: "house_garage", floors: 4, slanted: true, label: "Casa c/ Garagem NE-1", color: 0x9c8b68, street: "PÁTIO DO CORPO SANTO", doorEdge: 3, doorNums: [2, 4], doorTs: [0.24, 0.50], poly: [[229.90, -225.66], [200.36, -269.87], [118.68, -215.29], [148.22, -171.08]] },
    { id: "hg_44", type: "house_garage", floors: 5, slanted: true, label: "Casa c/ Garagem NE-4", color: 0x7c8a6b, street: "CALÇADA DO FERRAGIAL", doorEdge: 2, doorNums: [14, 16], doorTs: [0.30, 0.72], poly: [[365.36, -38.23], [321.69, -103.59], [281.87, -76.98], [325.54, -11.63]] },
    { id: "hg_45", type: "house_garage", floors: 3, slanted: true, label: "Casa c/ Garagem NE-5", color: 0x8b7e5c, street: "CALÇADA DO FERRAGIAL", doorEdge: 1, doorNums: [18, 20], doorTs: [0.32, 0.72], poly: [[406.23, 12.81], [377.09, -30.80], [282.39, 32.48], [311.53, 76.09]] },

    // --- 20 CASAS / MORADIAS DE 2 A 5 ANDARES (Vermelho — 100% alinhadas por fila e 0m invasão em estradas!) ---
    // Extremidade Oeste (quarteirão SW fecha a Rua do Alecrim, Rua da Boavista, Rua dos Remolares e Av. Ribeira das Naus!)
    { id: "h_32", type: "house", floors: 3, label: "Moradia Oeste-N",       color: 0xa64d3e, street: "RUA DO ALECRIM",       doorEdge: 0, doorNums: [4, 6],   doorTs: [0.14, 0.32], poly: [[-496.19, -54.00], [-415.50, -54.00], [-415.50, -83.50], [-496.19, -83.50]] },
    { id: "h_24", type: "house", floors: 4, label: "Moradia Oeste-S",       color: 0xb85a48, street: "AV. RIBEIRA DAS NAUS", doorEdge: 0, doorNums: [1, 3],   doorTs: [0.28, 0.72], poly: [[-360.10, 117.50], [-268.40, 117.50], [-268.40, 61.20], [-360.10, 61.20]] },
    { id: "h_33", type: "house", floors: 3, label: "Casa Estreita Oeste",   color: 0xb85a48, street: "RUA DO ALECRIM",       doorEdge: 3, doorNums: [11, 15], doorTs: [0.28, 0.72], poly: [[-360.10, 48.70], [-336.47, 48.70], [-336.47, 7.40], [-360.10, 7.40]] },
    // Paredão Centro-Norte (h_36, hg_37 e h_38 na EXATA MESMA fachada Z = -54.00!)
    { id: "h_36", type: "house", floors: 5, label: "Prédio Pombalino N-1",  color: 0xb85a48, street: "RUA DE SÃO PAULO",     doorEdge: 0, doorNums: [22, 24], doorTs: [0.28, 0.72], poly: [[-94.70, -54.00], [-19.20, -54.00], [-19.20, -124.00], [-94.70, -124.00]] },
    { id: "h_38", type: "house", floors: 4, slanted: true, label: "Prédio Pombalino N-2", color: 0xa64d3e, street: "RUA DE SÃO PAULO", doorEdge: 0, doorNums: [34, 36], doorTs: [0.28, 0.72], poly: [[57.74, -54.00], [119.50, -54.00], [119.50, -59.50], [88.75, -124.00], [57.74, -124.00]] },
    // Interior do Pátio Nordeste (encostadas ao circuito exterior NE, 0m sobreposição!)
    { id: "h_41", type: "house", floors: 3, slanted: true, label: "Casa Interior Pátio N", color: 0xa64d3e, street: "PÁTIO DO CORPO SANTO", doorEdge: 0, doorNums: [5, 3], doorTs: [0.30, 0.70], poly: [[231.20, -122.57], [192.21, -180.92], [157.25, -157.56], [196.24, -99.20]] },
    { id: "h_40", type: "house", floors: 3, slanted: true, label: "Casa Interior Pátio S", color: 0xc46b50, street: "CALÇADA DO FERRAGIAL", doorEdge: 0, doorNums: [11, 9], doorTs: [0.30, 0.70], poly: [[280.90, -55.94], [241.72, -114.56], [201.91, -87.96], [241.09, -29.33]] },
    { id: "h_42", type: "house", floors: 4, slanted: true, label: "Prédio Vermelho Anel Este", color: 0xb85a48, street: "CALÇADA DO FERRAGIAL", doorEdge: 0, doorNums: [15, 13], doorTs: [0.30, 0.70], poly: [[315.25, -4.53], [280.90, -55.94], [241.09, -29.33], [275.44, 22.08]] },
    // Faixa Central Norte (Z = -41.50..-5.10, cantos alinhados à estrada 12.50m!)
    { id: "h_53", type: "house", floors: 3, slanted: true, label: "Moradia Centro-NW",     color: 0xa64d3e, street: "RUA NOVA DO CARVALHO", doorEdge: 0, doorNums: [4, 6],   doorTs: [0.28, 0.72], poly: [[-302.50, -5.10], [-198.91, -5.10], [-198.91, -41.50], [-247.00, -41.50]] },
    { id: "h_52", type: "house", floors: 4, slanted: true, label: "Moradia Diagonal-NW",   color: 0xc46b50, street: "RUA NOVA DO CARVALHO", doorEdge: 3, doorNums: [10, 12], doorTs: [0.28, 0.72], poly: [[-88.50, -5.10], [-137.00, -41.50], [-198.91, -41.50], [-198.91, -5.10]] },
    { id: "h_13", type: "house", floors: 5, label: "Prédio Pink Street N1", color: 0xc46b50, street: "RUA NOVA DO CARVALHO", doorEdge: 0, doorNums: [32, 34], doorTs: [0.28, 0.72], poly: [[36.29, -5.10], [121.00, -5.10], [121.00, -41.50], [36.29, -41.50]] },
    { id: "h_48", type: "house", floors: 3, slanted: true, label: "Casa Pink Street N2",   color: 0xb85a48, street: "RUA NOVA DO CARVALHO", doorEdge: 2, doorNums: [40],     doorTs: [0.46], poly: [[175.37, -41.50], [128.50, -41.50], [128.50, -5.10], [199.70, -5.10]] },
    // Faixa Central Sul (West Z = 7.40..48.70 p/ estrada 12.50m; East Pink Street Z = 2.40..48.70 p/ 7.50m exatos!)
    { id: "h_34", type: "house", floors: 4, label: "Prédio Centro-SW1",     color: 0xc46b50, street: "RUA DA BOAVISTA",      doorEdge: 0, doorNums: [2, 4, 6], doorTs: [0.20, 0.50, 0.80], poly: [[-336.47, 48.70], [-205.10, 48.70], [-205.10, 7.40], [-336.47, 7.40]] },
    { id: "h_35", type: "house", floors: 2, label: "Moradia Centro-SW2",    color: 0xa64d3e, street: "RUA DA BOAVISTA",      doorEdge: 0, doorNums: [8, 10],   doorTs: [0.28, 0.72], poly: [[-205.10, 48.70], [-131.16, 48.70], [-131.16, 7.40], [-205.10, 7.40]] },
    { id: "h_50", type: "house", floors: 3, slanted: true, label: "Casa Triângulo Sul",    color: 0xa64d3e, street: "RUA NOVA DO CARVALHO", doorEdge: 1, doorNums: [25], doorTs: [0.45], poly: [[28.79, 48.70], [28.79, 2.40], [-33.00, 2.40]] },
    { id: "h_12", type: "house", floors: 4, label: "Prédio Pink Street S1", color: 0xb85a48, street: "RUA NOVA DO CARVALHO", doorEdge: 2, doorNums: [33, 31],  doorTs: [0.28, 0.72], poly: [[36.29, 48.70], [121.00, 48.70], [121.00, 2.40], [36.29, 2.40]] },
    { id: "h_11", type: "house", floors: 5, slanted: true, label: "Prédio Pink Street S2", color: 0xa64d3e, street: "RUA NOVA DO CARVALHO", doorEdge: 2, doorNums: [41, 39], doorTs: [0.28, 0.72], poly: [[128.50, 48.70], [235.62, 48.70], [204.68, 2.40], [128.50, 2.40]] },
    // Fila Sul (4 blocos vermelhos 100% alinhados Z = 89.40..117.50, colados às costas das casas com garagem!)
    { id: "h_21", type: "house", floors: 4, label: "Prédio Cais-1",         color: 0xb85a48, street: "AV. RIBEIRA DAS NAUS", doorEdge: 0, doorNums: [5, 7],       doorTs: [0.28, 0.72], poly: [[-255.90, 117.50], [-171.18, 117.50], [-171.18, 89.40], [-255.90, 89.40]] },
    { id: "h_19", type: "house", floors: 3, label: "Prédio Cais-2",         color: 0xc46b50, street: "AV. RIBEIRA DAS NAUS", doorEdge: 0, doorNums: [11, 13],     doorTs: [0.28, 0.72], poly: [[-163.68, 117.50], [-78.97, 117.50], [-78.97, 89.40], [-163.68, 89.40]] },
    { id: "h_17", type: "house", floors: 5, label: "Prédio Cais-3",         color: 0xa64d3e, street: "AV. RIBEIRA DAS NAUS", doorEdge: 0, doorNums: [17, 19, 21], doorTs: [0.20, 0.50, 0.80], poly: [[-71.47, 117.50], [28.79, 117.50], [28.79, 89.40], [-71.47, 89.40]] },
    { id: "h_23", type: "house", floors: 2, label: "Moradia Cais-5",        color: 0xa64d3e, street: "AV. RIBEIRA DAS NAUS", doorEdge: 0, doorNums: [31],         doorTs: [0.50], poly: [[128.50, 117.50], [182.32, 117.50], [182.32, 89.40], [128.50, 89.40]] }
  ];

  // Rede viária contínua e fechada (ZERO becos sem saída · 5 carros lado a lado com pial = 12.50m!):
  //   • Estradas 2 vias = 8.80m asfalto + 2 × 1.85m piais = 12.50m de fachada a fachada!
  //   • Av. Ribeira das Naus = 10.65m asfalto (4 vias) + 1.85m pial Norte = 12.50m!
  const ROAD_STROKES = [
    { width: 8.80,  closed: false, segLanes: [2],          segY: [0.044],                      pts: [[-133.52, -47.75], [4.09, 54.95]] },
    { width: 8.80,  closed: false, segLanes: [2],          segY: [0.042],                      pts: [[-366.35, 1.15], [-68.00, 1.15]] },
    { width: 8.80,  closed: false, segLanes: [2, 2, 2, 2], segY: [0.056, 0.046, 0.050, 0.046], pts: [[-307.00, -47.75], [130.48, -47.75], [243.45, -123.23], [323.92, -2.79], [237.50, 54.95]] },
    { width: 10.65, closed: false, segLanes: [4],          segY: [0.058],                      pts: [[-366.35, 124.68], [188.57, 124.68]] },
    { width: 8.80,  closed: false, segLanes: [2],          segY: [0.056],                      pts: [[-366.35, 54.95], [237.50, 54.95]] },
    { width: 8.80,  closed: false, segLanes: [2],          segY: [0.050],                      pts: [[188.57, 54.95], [188.57, 124.68]] },
    { width: 8.80,  closed: false, segLanes: [2],          segY: [0.050],                      pts: [[-262.15, 54.95], [-262.15, 124.68]] },
    { width: 8.80,  closed: false, segLanes: [2, 2],       segY: [0.046, 0.050],               pts: [[-307.00, -47.75], [-366.35, -8.50], [-366.35, 124.68]] }
  ];

  // Tampas lisas de asfalto em TODOS os cruzamentos/curvas reais (4.40m nas estradas 2v · 5.33m na Av. Ribeira!)
  const ROAD_JUNCTIONS = [
    [-307.00, -47.75], [-366.35, -8.50], [-366.35, 1.15], [-366.35, 54.95],
    [-262.15, 54.95], [188.57, 54.95], [237.50, 54.95], [130.48, -47.75],
    [243.45, -123.23], [323.92, -2.79], [-133.52, -47.75], [-68.00, 1.15], [4.09, 54.95]
  ];
  const ROAD_JUNCTIONS_4LANE = [
    [-366.35, 124.68], [-262.15, 124.68], [188.57, 124.68]
  ];

  // Ruas a amarelo e Pink Street = 7.50m EXATOS de fachada a fachada (3 carros lado a lado!)
  const PED_STROKES = [
    { width: 7.50, closed: false, pts: [[150.30, -167.96], [188.38, -193.40], [237.79, -119.45]] },
    { width: 7.50, closed: false, pts: [[-355.68, -54.00], [-355.68, -128.38], [-151.15, -128.38], [-151.15, -47.75]] },
    { width: 7.50, closed: false, pts: [[-167.43, 54.95], [-167.43, 124.68]] },
    { width: 7.50, closed: false, pts: [[-75.22, 54.95], [-75.22, 124.68]] },
    { width: 7.50, closed: false, pts: [[32.54, 54.95], [32.54, 124.68]] },
    { width: 7.50, closed: false, pts: [[124.75, 54.95], [124.75, 124.68]] },
    { width: 7.50, closed: false, pts: [[32.54, -47.75], [32.54, 54.95]] },
    { width: 7.50, closed: false, pts: [[124.75, -47.75], [124.75, 54.95]] }
  ];

  const PINK_STROKES = [
    // Pink Street pedonal = 7.50m (3 carros lado a lado!), por baixo da estrada diagonal (y = 0.034 < 0.044)!
    { width: 7.50, closed: false, pts: [[-71.00, -1.35], [202.20, -1.35]] }
  ];

  // ============================================================================
  // RUAS OFICIAIS DE LISBOA (CAIS DO SODRÉ / PINK STREET) & PLACAS TOPONÍMICAS
  // ============================================================================
  const STREET_DEFS = [
    { id: "av_ribeira",  name: "AV. RIBEIRA DAS NAUS",   sub: "4 VIAS · CAIS DO SODRÉ" },
    { id: "pink_st",     name: "RUA NOVA DO CARVALHO",   sub: "PINK STREET · PEDONAL" },
    { id: "alecrim",     name: "RUA DO ALECRIM",         sub: "CAIS DO SODRÉ" },
    { id: "sao_paulo",   name: "RUA DE SÃO PAULO",       sub: "BAIRRO NORTE" },
    { id: "boavista",    name: "RUA DA BOAVISTA",        sub: "CENTRO-SUL" },
    { id: "bernardino",  name: "RUA BERNARDINO COSTA",   sub: "CAIS DO SODRÉ" },
    { id: "remolares",   name: "RUA DOS REMOLARES",      sub: "ZONA OESTE" },
    { id: "corpo_santo", name: "TRAVESSA DO CORPO SANTO",sub: "LIGAÇÃO CENTRAL" },
    { id: "ferragial",   name: "CALÇADA DO FERRAGIAL",   sub: "ACESSO PÁTIO NE" },
    { id: "patio_ne",    name: "PÁTIO DO CORPO SANTO",   sub: "PÁTIO NORDESTE" },
    { id: "trav_sp",     name: "TRAVESSA DE SÃO PAULO",  sub: "ZONA PEDONAL NORTE" },
    { id: "largo_cais",  name: "LARGO DO CAIS DO SODRÉ", sub: "PASSADIÇO · RIO TEJO" }
  ];

  // Placas toponímicas lisboetas fixadas diretamente nas esquinas exatas dos prédios (sem flutuar!)
  const STREET_SIGN_PLACEMENTS = [
    // Av. Ribeira das Naus (4 vias junto ao Cais Sul)
    { streetId: "av_ribeira",  buildingId: "h_24",         edge: 0, t: 0.92 },
    { streetId: "av_ribeira",  buildingId: "h_21",         edge: 0, t: 0.08 },
    { streetId: "av_ribeira",  buildingId: "h_17",         edge: 0, t: 0.07 },
    { streetId: "av_ribeira",  buildingId: "h_17",         edge: 0, t: 0.93 },
    { streetId: "av_ribeira",  buildingId: "h_23",         edge: 0, t: 0.88 },
    // Rua Nova do Carvalho (Pink Street)
    { streetId: "pink_st",     buildingId: "h_52",         edge: 3, t: 0.92 },
    { streetId: "pink_st",     buildingId: "bar_pensao",   edge: 1, t: 0.12 },
    { streetId: "pink_st",     buildingId: "h_13",         edge: 0, t: 0.08 },
    { streetId: "pink_st",     buildingId: "h_12",         edge: 2, t: 0.08 },
    { streetId: "pink_st",     buildingId: "h_11",         edge: 2, t: 0.10 },
    // Rua do Alecrim (Oeste / Casa de Nero)
    { streetId: "alecrim",     buildingId: "h_32",         edge: 0, t: 0.15 },
    { streetId: "alecrim",     buildingId: "hero_house",   edge: 1, t: 0.65 },
    { streetId: "alecrim",     buildingId: "h_33",         edge: 3, t: 0.08 },
    // Rua de São Paulo (Estrada Norte)
    { streetId: "sao_paulo",   buildingId: "hg_26",        edge: 0, t: 0.88 },
    { streetId: "sao_paulo",   buildingId: "hg_28",        edge: 0, t: 0.90 },
    { streetId: "sao_paulo",   buildingId: "h_36",         edge: 0, t: 0.08 },
    { streetId: "sao_paulo",   buildingId: "h_38",         edge: 0, t: 0.90 },
    // Rua da Boavista (Estrada Centro-Sul)
    { streetId: "boavista",    buildingId: "h_34",         edge: 0, t: 0.06 },
    { streetId: "boavista",    buildingId: "hg_20",        edge: 2, t: 0.92 },
    { streetId: "boavista",    buildingId: "hg_16",        edge: 2, t: 0.06 },
    { streetId: "boavista",    buildingId: "h_11",         edge: 0, t: 0.72 },
    { streetId: "boavista",    buildingId: "hg_22",        edge: 2, t: 0.12 },
    // Rua Bernardino Costa (Estrada Este)
    { streetId: "bernardino",  buildingId: "bar_tasca",    edge: 3, t: 0.08 },
    { streetId: "bernardino",  buildingId: "bar_tasca",    edge: 3, t: 0.88 },
    { streetId: "bernardino",  buildingId: "hg_22",        edge: 1, t: 0.78 },
    // Rua dos Remolares (Estrada Oeste Interior)
    { streetId: "remolares",   buildingId: "hg_20",        edge: 3, t: 0.22 },
    { streetId: "remolares",   buildingId: "h_21",         edge: 3, t: 0.78 },
    // Travessa do Corpo Santo (Diagonal Central)
    { streetId: "corpo_santo", buildingId: "bar_musicbox", edge: 1, t: 0.30 },
    { streetId: "corpo_santo", buildingId: "h_50",         edge: 2, t: 0.70 },
    // Calçada do Ferragial (Estrada Diagonal NE / Anel Este)
    { streetId: "ferragial",   buildingId: "h_40",         edge: 1, t: 0.50 },
    { streetId: "ferragial",   buildingId: "hg_45",        edge: 1, t: 0.12 },
    // Pátio do Corpo Santo (Pátio NE)
    { streetId: "patio_ne",    buildingId: "h_41",         edge: 0, t: 0.12 },
    { streetId: "patio_ne",    buildingId: "hg_44",        edge: 2, t: 0.86 },
    // Travessa de São Paulo (Pedonal NW)
    { streetId: "trav_sp",     buildingId: "hg_31",        edge: 0, t: 0.10 },
    { streetId: "trav_sp",     buildingId: "hg_30",        edge: 0, t: 0.90 },
    // Largo do Cais do Sodré (frente ribeirinha)
    { streetId: "largo_cais",  buildingId: "h_19",         edge: 0, t: 0.90 }
  ];

  function getStreetName(px, pz) {
    if (px >= 36.0 && px <= 121.3 && pz >= 89.2 && pz <= 117.7) return "Parque de Estacionamento Sul (30×10)";
    if (px >= -425.5 && px <= -310.8 && pz >= -54.2 && pz <= -13.0) return "Parque de Estacionamento Oeste";
    if (pz >= 130.0) return "Largo do Cais do Sodré · Passadiço & Tejo";
    if (pz >= 117.5 && pz <= 130.2 && px >= -372 && px <= 195) return "Av. Ribeira das Naus (4 Vias) · Cais do Sodré";
    if (px >= -65 && px <= 203 && pz >= -5.3 && pz <= 2.6) return "Rua Nova do Carvalho · Pink Street";
    if (px >= -373 && px <= -359 && pz >= -14 && pz <= 126) return "Rua do Alecrim · Casa de Nero";
    if (px >= -269 && px <= -255 && pz >= 53 && pz <= 128) return "Rua dos Remolares · Cais do Sodré";
    if (px >= 182 && px <= 196 && pz >= 53 && pz <= 128) return "Rua Bernardino Costa · Cais do Sodré";
    if (pz >= 48.5 && pz <= 61.5 && px >= -372 && px <= 248) return "Rua da Boavista · Centro-Sul";
    if (pz >= -54.2 && pz <= -41.3 && px >= -312 && px <= 138) return "Rua de São Paulo · Bairro Norte";
    if (px >= -360 && px <= -147 && pz >= -133 && pz <= -123) return "Travessa de São Paulo · Pedonal";
    if (px >= 122 && pz <= 60) {
      const dDiag = Math.abs((pz - (-47.75)) + 0.668 * (px - 130.48));
      if (dDiag < 14 && px <= 250 && pz >= -130) return "Calçada do Ferragial · Acesso NE";
      const dRet = Math.abs((pz - 54.95) + 0.668 * (px - 237.50));
      if (dRet < 14 && px >= 230) return "Calçada do Ferragial · Anel Este";
      return "Pátio do Corpo Santo · Garagem NE";
    }
    if (px >= -140 && px <= 10 && pz >= -49 && pz <= 56) {
      const t = ((px + 133.52) * 137.61 + (pz + 47.75) * 102.70) / (137.61 * 137.61 + 102.70 * 102.70);
      if (t >= 0 && t <= 1) {
        const cx = -133.52 + t * 137.61, cz = -47.75 + t * 102.70;
        if (Math.hypot(px - cx, pz - cz) <= 13) return "Travessa do Corpo Santo";
      }
    }
    if (pz >= -5.3 && pz <= 7.6 && px >= -372 && px < -65) return "Rua Nova do Carvalho (Oeste)";
    return "Pink Street & Cais do Sodré · Lisboa";
  }

  // ============================================================================
  // TEXTURAS CLÁSSICAS DE BAIXA RESOLUÇÃO (EM CACHE PARTILHADA — 60 FPS!)
  // ============================================================================
  function makeFacadeTexture(THREE, baseHex, hasGarageGround, isNight = false, variant = 0) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    const col = new THREE.Color(baseHex);
    const vMode = ((variant % 4) + 4) % 4;

    if (vMode === 0) {
      // Variante 0: Azulejo pombalino azul & branco clássico PS2
      ctx.fillStyle = "#e0e7ef";
      ctx.fillRect(0, 0, 256, 256);
      for (let ty = 0; ty < 256; ty += 32) {
        for (let tx = 0; tx < 256; tx += 32) {
          const alt = ((tx + ty) / 32) % 2 === 0;
          ctx.fillStyle = alt ? "rgba(38,88,150,0.58)" : "rgba(74,126,184,0.34)";
          ctx.beginPath(); ctx.moveTo(tx + 16, ty + 4); ctx.lineTo(tx + 28, ty + 16); ctx.lineTo(tx + 16, ty + 28); ctx.lineTo(tx + 4, ty + 16); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#f1f5fa";
          ctx.fillRect(tx + 12, ty + 12, 8, 8);
          ctx.fillStyle = "rgba(30,68,120,0.45)";
          ctx.fillRect(tx + 2, ty + 2, 5, 5); ctx.fillRect(tx + 25, ty + 2, 5, 5);
          ctx.fillRect(tx + 2, ty + 25, 5, 5); ctx.fillRect(tx + 25, ty + 25, 5, 5);
          ctx.strokeStyle = "rgba(0,0,0,0.20)"; ctx.lineWidth = 1; ctx.strokeRect(tx + 0.5, ty + 0.5, 31, 31);
        }
      }
    } else if (vMode === 1) {
      // Variante 1: Azulejo amarelo ocre & verde-azeitona pombalino
      ctx.fillStyle = "#dcc470";
      ctx.fillRect(0, 0, 256, 256);
      for (let ty = 0; ty < 256; ty += 32) {
        for (let tx = 0; tx < 256; tx += 32) {
          const alt = ((tx + ty) / 32) % 2 === 0;
          ctx.fillStyle = alt ? "rgba(56,94,62,0.52)" : "rgba(182,126,42,0.30)";
          ctx.fillRect(tx + 5, ty + 5, 22, 22);
          ctx.fillStyle = "rgba(245,238,210,0.35)";
          ctx.fillRect(tx + 11, ty + 11, 10, 10);
          ctx.strokeStyle = "rgba(24,30,22,0.22)"; ctx.lineWidth = 1; ctx.strokeRect(tx + 0.5, ty + 0.5, 31, 31);
        }
      }
      ctx.fillStyle = "rgba(38,52,36,0.32)";
      ctx.fillRect(0, 122, 256, 10);
    } else {
      // Variantes 2 e 3: Reboco pombalino PS2 com grão, manchas subtis e desgaste
      ctx.fillStyle = `#${col.getHexString()}`;
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 8) {
        ctx.fillStyle = y % 16 === 0 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.04)";
        ctx.fillRect(0, y, 256, 4);
      }
      for (let i = 0; i < 420; i++) {
        const px = (i * 73) % 256, py = (i * 41) % 256;
        ctx.fillStyle = (i % 2 === 0) ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.05)";
        ctx.fillRect(px, py, 6, 4);
      }
    }

    // Baked AO vertical PS2: sombra de cornija no topo + humidade na base
    const topAO = ctx.createLinearGradient(0, 0, 0, 32);
    topAO.addColorStop(0, "rgba(12,10,8,0.42)");
    topAO.addColorStop(1, "rgba(12,10,8,0)");
    ctx.fillStyle = topAO; ctx.fillRect(0, 0, 256, 32);
    const botAO = ctx.createLinearGradient(0, 196, 0, 232);
    botAO.addColorStop(0, "rgba(12,10,8,0)");
    botAO.addColorStop(1, "rgba(12,10,8,0.34)");
    ctx.fillStyle = botAO; ctx.fillRect(0, 196, 256, 36);

    // Soco / rodapé em cantaria de pedra lavrada no piso térreo
    ctx.fillStyle = "#8a8478";
    ctx.fillRect(0, 228, 256, 28);
    ctx.strokeStyle = "rgba(18,16,14,0.45)"; ctx.lineWidth = 2;
    for (let sx = 0; sx < 256; sx += 42) ctx.strokeRect(sx, 228, 42, 28);
    ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.fillRect(0, 228, 256, 3);

    for (let row = 0; row < 2; row++) {
      for (let colIdx = 0; colIdx < 3; colIdx++) {
        const wx = 24 + colIdx * 80;
        const wy = 28 + row * 110;
        // Sombra pintada da ombreira e peitoril (truque clássico PS2)
        ctx.fillStyle = "rgba(0,0,0,0.32)";
        ctx.fillRect(wx - 4, wy + 68, 48, 8);
        ctx.fillStyle = "rgba(232,226,214,0.92)";
        ctx.fillRect(wx - 6, wy - 6, 52, 72);
        ctx.strokeStyle = "rgba(20,18,16,0.48)"; ctx.lineWidth = 2;
        ctx.strokeRect(wx - 6, wy - 6, 52, 72);
        const lit = ((row * 3 + colIdx + vMode) % 2 === 0);
        ctx.fillStyle = lit ? (isNight ? "#ffd27d" : "#7c94ad") : "#1a2230";
        ctx.fillRect(wx, wy, 40, 60);
        ctx.fillStyle = "rgba(220,215,205,0.78)";
        ctx.fillRect(wx + 18, wy, 4, 60);
        ctx.fillRect(wx, wy + 28, 40, 4);

        if (vMode === 2 && row === 0) {
          ctx.fillStyle = "#181a1f";
          ctx.fillRect(wx - 8, wy + 50, 56, 4);
          ctx.fillRect(wx - 8, wy + 62, 56, 4);
          for (let bx = wx - 6; bx <= wx + 44; bx += 8) ctx.fillRect(bx, wy + 50, 2, 14);
        }
      }
    }

    if (hasGarageGround) {
      ctx.fillStyle = "#374151";
      ctx.fillRect(28, 144, 200, 112);
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 5;
      ctx.strokeRect(28, 144, 200, 112);
      ctx.fillStyle = "#4b5563";
      for (let gy = 156; gy < 248; gy += 12) ctx.fillRect(36, gy, 184, 5);
    } else if (vMode === 3) {
      // Montra de café / taberna anos 2000 no R/C com toldo às riscas
      ctx.fillStyle = "#1f2530";
      ctx.fillRect(16, 140, 224, 108);
      ctx.fillStyle = isNight ? "#eab36b" : "#3a546d";
      ctx.fillRect(28, 156, 88, 84);
      ctx.fillRect(132, 156, 96, 84);
      ctx.fillStyle = "#5a422c";
      ctx.fillRect(28, 192, 88, 48);
      for (let sx = 16; sx < 240; sx += 24) {
        ctx.fillStyle = ((sx / 24) | 0) % 2 === 0 ? "#8e1c24" : "#f1eadb";
        ctx.fillRect(sx, 128, 12, 20);
        ctx.fillStyle = "#f1eadb";
        ctx.fillRect(sx + 12, 128, 12, 20);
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
    if (window.PS2TextureLib) {
      const t = window.PS2TextureLib.getTex("ps2_asphalt_worn", 0.14, 0.14, { ground: true });
      if (t) return t;
    }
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

    // 1. Base de asfalto urbano PS2 clássico (grão contrastado + bandas de rodagem + fissuras subtis)
    ctx.fillStyle = "#2b2f38";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 6200; i++) {
      const v = 28 + ((i * 37) % 34);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect((i * 73) % W, (i * 41) % H, (i % 4 === 0 ? 3 : 2), 2);
    }
    ctx.fillStyle = "rgba(10,12,16,0.22)";
    ctx.fillRect(92, 0, 54, H); ctx.fillRect(366, 0, 54, H);
    ctx.strokeStyle = "rgba(10,12,16,0.38)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(62, 160); ctx.lineTo(38, 320); ctx.lineTo(54, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(442, 0); ctx.lineTo(426, 210); ctx.lineTo(458, 390); ctx.lineTo(440, H); ctx.stroke();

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
      // Av. Ribeira das Naus = 10.65 m livres em 4 vias de rodagem (pial Norte 1.85 m à parte = 12.50 m = 5 carros!)
      ctx.fillStyle = "rgba(0,0,0,0.11)";
      [64, 192, 320, 448].forEach(lx => ctx.fillRect(lx - 24, 0, 48, H));

      // Linhas guia laterais brancas contínuas das 4 vias
      ctx.fillStyle = "rgba(236, 240, 246, 0.88)";
      ctx.fillRect(8, 0, 7, H);
      ctx.fillRect(W - 15, 0, 7, H);

      // Dupla linha contínua amarela ao centro (x = 256) separando os 2 sentidos opostos!
      ctx.fillStyle = "#e8b828";
      ctx.fillRect(247, 0, 6, H);
      ctx.fillRect(259, 0, 6, H);

      // Linhas descontínuas brancas separando as 2 faixas de cada sentido
      ctx.fillStyle = "rgba(236, 240, 246, 0.86)";
      for (let y = 16; y < H; y += 128) {
        ctx.fillRect(126, y, 6, 70);
        ctx.fillRect(380, y, 6, 70);
      }

      // Setas pintadas em mão direita portuguesa nas 4 vias
      drawRoadArrow(64,  256, false);
      drawRoadArrow(192, 256, false);
      drawRoadArrow(320, 256, true);
      drawRoadArrow(448, 256, true);
    } else {
      // Estradas de 2 vias = 8.80 m livres (+ 2 × 1.85 m piais = 12.50 m = EXATAMENTE 5 carros de parede a parede, ZERO obstáculos!)
      ctx.fillStyle = "rgba(0,0,0,0.11)";
      [128, 384].forEach(lx => ctx.fillRect(lx - 32, 0, 64, H));

      // Linhas guia laterais brancas contínuas encostadas aos lancis dos dois piais
      ctx.fillStyle = "rgba(236, 240, 246, 0.88)";
      ctx.fillRect(10, 0, 7, H);
      ctx.fillRect(W - 17, 0, 7, H);

      // Linha divisória central amarela descontínua separando os 2 sentidos!
      ctx.fillStyle = "#e8b828";
      for (let y = 16; y < H; y += 128) {
        ctx.fillRect(252, y, 8, 72);
      }

      // Setas pintadas em mão direita portuguesa centradas em cada via (±2.15 m do eixo)
      drawRoadArrow(128, 256, false);
      drawRoadArrow(384, 256, true);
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

  // Textura 1024×512 de alta nitidez para o Parque de Estacionamento Sul (30 lugares de largura, corredores, setas e P no chão!)
  function makeParkingGridTexture(THREE, cols, rows) {
    const W = 1024, H = 512;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");

    // 1. Asfalto escuro de estacionamento + grão subtil
    ctx.fillStyle = "#232833";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 4200; i++) {
      const v = 28 + ((i * 31) % 22);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect((i * 83) % W, (i * 47) % H, 2, 2);
    }

    const padX = 14, padY = 12;
    const usableW = W - padX * 2;
    const cw = usableW / cols;

    // 4 filas reais de lugares marcados (Norte, Meio-Norte, Meio-Sul, Sul) + 2 corredores largos de circulação!
    // (Escala real 30 lugares em largura; total visual inequívoco com batentes, lugares azuis e entradas abertas a Sul!)
    const bayH = 88;
    const rowTops = [padY, padY + bayH + 74, padY + bayH * 2 + 74, H - padY - bayH];
    const aisleCenters = [padY + bayH + 37, padY + bayH * 3 + 74 + 37];

    // Corredores de circulação ligeiramente mais escuros (marcas de pneus)
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    aisleCenters.forEach(ay => ctx.fillRect(padX, ay - 26, usableW, 52));

    // Contorno exterior branco com aberturas largas de ENTRADA / SAÍDA no lado Sul (bottom)
    ctx.strokeStyle = "rgba(238, 242, 248, 0.92)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(padX, H - padY); ctx.lineTo(padX, padY); ctx.lineTo(W - padX, padY); ctx.lineTo(W - padX, H - padY);
    ctx.stroke();

    // Desenhar cada fila de lugares de estacionamento (30 colunas!)
    for (let r = 0; r < rowTops.length; r++) {
      const ry = rowTops[r];
      const openBottom = (r === 0 || r === 2); // Abre para o corredor abaixo
      const openTop = (r === 1 || r === 3);    // Abre para o corredor acima
      for (let i = 0; i < cols; i++) {
        // Na fila Sul (junto à Avenida Sul), deixar abertura central larga em X=102 (colunas 13..16) + acessos laterais!
        if (r === 3 && (i === 4 || i === 5 || (i >= 13 && i <= 16) || i === 24 || i === 25)) continue;
        const bx = padX + i * cw;

        // 4 lugares prioritários azuis junto à entrada principal central
        if (r === 3 && (i === 11 || i === 12 || i === 17 || i === 18)) {
          ctx.fillStyle = "rgba(29, 78, 216, 0.52)";
          ctx.fillRect(bx + 3, ry + 3, cw - 6, bayH - 6);
        }

        // Linhas laterais brancas de cada lugar
        ctx.fillStyle = "rgba(236, 242, 248, 0.90)";
        ctx.fillRect(Math.round(bx), ry, 3, bayH);
        if (i === cols - 1) ctx.fillRect(Math.round(bx + cw) - 3, ry, 3, bayH);

        // Linha de fundo do lugar (costas) + barra batente de roda subtil
        const backY = openBottom ? ry : (ry + bayH - 4);
        ctx.fillRect(Math.round(bx), backY, Math.ceil(cw), 4);
        const stopY = openBottom ? (ry + 14) : (ry + bayH - 18);
        ctx.fillStyle = "rgba(210, 216, 224, 0.50)";
        ctx.fillRect(Math.round(bx + cw * 0.2), stopY, Math.round(cw * 0.6), 4);
      }
    }

    // Marcações no chão dos corredores: "P" branco pintado + setas de circulação nos corredores e entradas!
    const drawGroundP = (cx, cy) => {
      ctx.save();
      ctx.fillStyle = "rgba(16, 78, 168, 0.85)";
      ctx.fillRect(cx - 24, cy - 22, 48, 44);
      ctx.strokeStyle = "rgba(242, 246, 252, 0.92)";
      ctx.lineWidth = 3;
      ctx.strokeRect(cx - 24, cy - 22, 48, 44);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 32px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("P", cx, cy + 2);
      ctx.restore();
    };
    const drawFloorArrow = (cx, cy, angleRad) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angleRad);
      ctx.fillStyle = "rgba(236, 242, 248, 0.82)";
      ctx.fillRect(-3.5, -4, 7, 26);
      ctx.beginPath();
      ctx.moveTo(0, -20); ctx.lineTo(11, -3); ctx.lineTo(-11, -3); ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // P pintado no pavimento na entrada principal central (X=102), acessos laterais e centro dos corredores
    drawGroundP(W * 0.5, H - padY - bayH * 0.5);
    drawGroundP(padX + 5 * cw, H - padY - bayH * 0.5);
    drawGroundP(padX + 25 * cw, H - padY - bayH * 0.5);
    drawGroundP(W * 0.5, aisleCenters[0]);
    drawGroundP(W * 0.5, aisleCenters[1]);
    // Setas direcionais nos corredores
    [W * 0.22, W * 0.78].forEach(ax => {
      drawFloorArrow(ax, aisleCenters[0], Math.PI * 0.5);
      drawFloorArrow(ax, aisleCenters[1], -Math.PI * 0.5);
    });
    // Setas de entrada (direita / Este X=105.6 -> Norte) e saída (esquerda / Oeste X=98.4 -> Sul) alinhadas às cancelas!
    drawFloorArrow(W * 0.5 + 36, H - padY - bayH - 18, 0);
    drawFloorArrow(W * 0.5 - 36, H - padY - bayH - 18, Math.PI);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // Textura repetível 512×512 de lugares de estacionamento pintados no chão para parques trapezoidais (Parque Oeste!)
  function makeParkingBayTileTexture(THREE) {
    const W = 512, H = 512;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#232833";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) {
      const v = 28 + ((i * 37) % 20);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect((i * 73) % W, (i * 41) % H, 2, 2);
    }

    // 4 lugares na fila de cima (y: 0..165), corredor largo central (y: 165..347), 4 lugares na fila de baixo (y: 347..512)
    const bays = 4;
    const bw = W / bays;
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.fillRect(0, 195, W, 122);

    ctx.fillStyle = "rgba(236, 242, 248, 0.90)";
    // Linha dorsal topo e fundo
    ctx.fillRect(0, 0, W, 6);
    ctx.fillRect(0, H - 6, W, 6);
    for (let i = 0; i < bays; i++) {
      const x = Math.round(i * bw);
      ctx.fillRect(x, 0, 6, 168);
      ctx.fillRect(x, H - 168, 6, 168);
      // Batente de roda subtil em cada lugar
      ctx.fillStyle = "rgba(205, 214, 224, 0.45)";
      ctx.fillRect(x + 26, 24, bw - 52, 7);
      ctx.fillRect(x + 26, H - 31, bw - 52, 7);
      ctx.fillStyle = "rgba(236, 242, 248, 0.90)";
    }

    // Sinalização "P" pintada no corredor central
    ctx.fillStyle = "rgba(16, 78, 168, 0.80)";
    ctx.fillRect(W * 0.5 - 32, H * 0.5 - 30, 64, 60);
    ctx.strokeStyle = "rgba(242, 246, 252, 0.92)";
    ctx.lineWidth = 4;
    ctx.strokeRect(W * 0.5 - 32, H * 0.5 - 30, 64, 60);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 44px Helvetica, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", W * 0.5, H * 0.5 + 3);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // Sinal Rodoviário Oficial Quadrado Azul com "P" branco (Sinal H1a — Estacionamento!)
  function makeParkingSignTexture(THREE) {
    const S = 256;
    const c = document.createElement("canvas");
    c.width = S; c.height = S;
    const ctx = c.getContext("2d");

    // Fundo azul rodoviário oficial
    ctx.fillStyle = "#0e4ea8";
    ctx.fillRect(0, 0, S, S);
    // Moldura branca interior com cantos limpos (código da estrada português)
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, S - 28, S - 28);
    // Letra "P" maiúscula bold centrada de alta visibilidade
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 172px Helvetica, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", S * 0.5 + 4, S * 0.54);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // Polígono plano com UVs reais em metros (sem distorção para parques trapezoidais com lugares pintados!)
  function createPlanarUVPolygonMesh(THREE, polyXZ, y, mat, tileW, tileD) {
    const info = polyCenterAndBounds(polyXZ);
    const shape = new THREE.Shape();
    shape.moveTo(polyXZ[0][0], -polyXZ[0][1]);
    for (let i = 1; i < polyXZ.length; i++) shape.lineTo(polyXZ[i][0], -polyXZ[i][1]);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const posAttr = geo.attributes.position;
    const uvs = new Float32Array(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) {
      uvs[i * 2]     = (posAttr.getX(i) - info.minX) / tileW;
      uvs[i * 2 + 1] = (posAttr.getZ(i) - info.minZ) / tileD;
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = y;
    mesh.receiveShadow = true;
    return mesh;
  }

  // Coloca os sinais quadrados azuis "P" em postes metálicos nas entradas de todos os parques de estacionamento!
  function buildParkingSigns(THREE, root, colliders, isNight) {
    const pTex = makeParkingSignTexture(THREE);
    const signFaceMat = new THREE.MeshStandardMaterial({
      map: pTex,
      roughness: 0.35,
      metalness: 0.12,
      emissive: isNight ? new THREE.Color(0x1b468f) : new THREE.Color(0x000000),
      emissiveMap: isNight ? pTex : null,
      emissiveIntensity: isNight ? 0.55 : 0.0
    });
    const signEdgeMat = window.PS2TextureLib
      ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0xdbe3ee, repX: 1, repY: 1 })
      : new THREE.MeshStandardMaterial({ color: 0xdbe3ee, roughness: 0.45, metalness: 0.45 });
    const poleMat = window.PS2TextureLib
      ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0x9aa4b4, repX: 1, repY: 3 })
      : new THREE.MeshStandardMaterial({ color: 0x8b95a5, roughness: 0.42, metalness: 0.72 });
    const signMats = [signEdgeMat, signEdgeMat, signEdgeMat, signEdgeMat, signFaceMat, signFaceMat];
    const plateGeo = new THREE.BoxGeometry(1.18, 1.18, 0.06);
    const poleGeo = new THREE.CylinderGeometry(0.055, 0.065, 3.65, 8);
    const baseGeo = new THREE.CylinderGeometry(0.16, 0.19, 0.16, 8);

    // 5 sinais quadrados "P" auditados 100% fora das estradas (3 no Parque Sul + 2 no Parque Oeste!)
    const placements = [
      { x: 39.2,    z: 118.3,  ry: 0.0 },            // Parque Sul — Entrada Oeste (pial)
      { x: 71.2,    z: 118.3,  ry: 0.0 },            // Parque Sul — Entrada Principal (lado esquerdo de X=78.65)
      { x: 118.2,   z: 118.3,  ry: 0.0 },            // Parque Sul — Entrada Este (pial)
      { x: -367.24, z: -15.77, ry: Math.PI * 0.38 }, // Parque Oeste — Entrada Sul (pial Rua do Alecrim)
      { x: -315.56, z: -50.07, ry: Math.PI * 0.62 }  // Parque Oeste — Entrada Norte (pial Rua de São Paulo)
    ];

    for (let i = 0; i < placements.length; i++) {
      const p = placements[i];
      const g = new THREE.Group();
      g.name = `ParkingSign_P_${i + 1}`;
      g.position.set(p.x, 0.05, p.z);
      g.rotation.y = p.ry;

      const base = new THREE.Mesh(baseGeo, poleMat);
      base.position.y = 0.08;
      g.add(base);

      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 1.82;
      g.add(pole);

      const plate = new THREE.Mesh(plateGeo, signMats);
      plate.position.y = 3.35;
      g.add(plate);

      root.add(g);
      colliders.push({ minX: p.x - 0.18, maxX: p.x + 0.18, minZ: p.z - 0.18, maxZ: p.z + 0.18, minY: 0, maxY: 3.9 });
    }
  }

  // Textura riscada vermelho e branco para as barras das cancelas dos parques de estacionamento!
  function makeBarrierStripeTexture(THREE) {
    const W = 256, H = 32;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = (i % 2 === 0) ? "#dc2626" : "#f8fafc";
      ctx.fillRect(i * 16, 0, 16, H);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 2;
    return tex;
  }

  // Muros sólidos perimetrais + ilhas centrais + cancelas automáticas de ENTRADA e SAÍDA nos dois parques (Sul & Oeste!)
  function buildParkingWallsAndBarriers(THREE, root, colliders, isNight) {
    const wallMat = window.PS2TextureLib
      ? window.PS2TextureLib.mat("ps2_concrete_weathered", { color: isNight ? 0x868b94 : 0xa6abb3, repX: 4, repY: 1 })
      : new THREE.MeshStandardMaterial({ color: isNight ? 0x676b73 : 0x8b8f96, roughness: 0.90 });
    const capMat = window.PS2TextureLib
      ? window.PS2TextureLib.mat("ps2_stone_masonry", { color: isNight ? 0xb4b8c0 : 0xcbd0d6, repX: 6, repY: 1 })
      : new THREE.MeshStandardMaterial({ color: isNight ? 0x9498a0 : 0xb8bcc2, roughness: 0.80 });
    const islandMat = window.PS2TextureLib
      ? window.PS2TextureLib.mat("ps2_concrete_weathered", { color: 0x505662, repX: 2, repY: 1 })
      : new THREE.MeshStandardMaterial({ color: 0x383e48, roughness: 0.85 });
    const housingMat = window.PS2TextureLib
      ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0xeab308, repX: 1, repY: 1 })
      : new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42, metalness: 0.25 });
    const darkMetalMat = window.PS2TextureLib
      ? window.PS2TextureLib.mat("ps2_metal_painted", { color: 0x2d333f, repX: 1, repY: 1 })
      : new THREE.MeshStandardMaterial({ color: 0x1f242d, roughness: 0.45, metalness: 0.70 });
    const stripeMat = new THREE.MeshStandardMaterial({
      map: makeBarrierStripeTexture(THREE),
      roughness: 0.38,
      emissive: isNight ? new THREE.Color(0x281010) : new THREE.Color(0x000000),
      emissiveIntensity: isNight ? 0.35 : 0.0
    });
    const entrySignMat = new THREE.MeshBasicMaterial({ map: makeSignTexture(THREE, "ENTRADA", "#14532d", "#ffffff"), side: THREE.DoubleSide });
    const exitSignMat = new THREE.MeshBasicMaterial({ map: makeSignTexture(THREE, "SAÍDA", "#1e3a8a", "#ffffff"), side: THREE.DoubleSide });

    const barriers = [];

    // Helper: muro sólido de betão com remate superior em pedra + colisor físico (suporta muros retos e diagonais!)
    const addParkWall = (ax, az, bx, bz, height = 1.08, thick = 0.52) => {
      const dx = bx - ax, dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 0.4) return;
      const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
      const yaw = Math.atan2(dx, dz);

      const body = new THREE.Mesh(new THREE.BoxGeometry(thick, height, len), wallMat);
      body.position.set(mx, height * 0.5, mz);
      body.rotation.y = yaw;
      body.receiveShadow = true;
      root.add(body);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(thick + 0.12, 0.12, len + 0.08), capMat);
      cap.position.set(mx, height + 0.05, mz);
      cap.rotation.y = yaw;
      root.add(cap);

      const hw = thick * 0.5 + 0.10;
      const nx = (-dz / len) * hw, nz = (dx / len) * hw;
      const poly = [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]];
      const bi = polyCenterAndBounds(poly);
      colliders.push({ minX: bi.minX, maxX: bi.maxX, minZ: bi.minZ, maxZ: bi.maxZ, minY: 0, maxY: height + 0.6, poly });
    };

    const addPier = (px, pz) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.42, 0.76), wallMat);
      pier.position.set(px, 0.71, pz);
      root.add(pier);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.88), capMat);
      cap.position.set(px, 1.48, pz);
      root.add(cap);
    };

    // Helper: conjunto duplo de Cancelas (ENTRADA + SAÍDA) com ilha central e braços animados (0° -> 82°)
    // A -> B percorre o vão total de abertura (~12.8m) ao longo da frente do parque (dir = unit(B-A))!
    const addDualBarrierGate = (ax, az, bx, bz, labelPrefix) => {
      const dx = bx - ax, dz = bz - az;
      const span = Math.hypot(dx, dz);
      const tx = dx / span, tz = dz / span;
      const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
      const yaw = Math.atan2(dx, dz); // local +Z aponta de A para B!

      addPier(ax, az);
      addPier(bx, bz);

      // Ilha central de betão (separa a faixa SAÍDA da faixa ENTRADA)
      const island = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 1.85), islandMat);
      island.position.set(mx, 0.12, mz);
      island.rotation.y = yaw;
      root.add(island);
      colliders.push({ minX: mx - 0.65, maxX: mx + 0.65, minZ: mz - 0.65, maxZ: mz + 0.65, minY: 0, maxY: 1.8 });

      const makeOneBarrier = (sideSign, isEntry) => {
        // sideSign = -1 -> braço estende-se de centro para A; +1 -> braço estende-se de centro para B
        const pedOff = sideSign * 0.62;
        const px = mx + tx * pedOff;
        const pz = mz + tz * pedOff;
        const laneHalf = Math.max(2.4, (span * 0.5) - 0.95);
        const gateCenterX = mx + tx * (sideSign * (span * 0.27));
        const gateCenterZ = mz + tz * (sideSign * (span * 0.27));

        const g = new THREE.Group();
        g.name = `${labelPrefix}_${isEntry ? "Entrada" : "Saida"}`;
        g.position.set(px, 0.06, pz);
        g.rotation.y = yaw;

        // Caixa / pilarete amarelo da cancela
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.16, 0.50), darkMetalMat);
        plinth.position.y = 0.08; g.add(plinth);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.12, 0.42), housingMat);
        box.position.y = 0.66; g.add(box);
        const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), darkMetalMat);
        topCap.position.y = 1.24; g.add(topCap);

        // LED de estado (Vermelho fechado -> Verde aberto!)
        const ledMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), ledMat);
        led.position.set(0, 1.33, 0); g.add(led);

        // Mini placa ENTRADA / SAÍDA no topo da caixa
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.26), isEntry ? entrySignMat : exitSignMat);
        pl.position.set(0, 1.56, sideSign * 0.10);
        pl.rotation.y = Math.PI * 0.5;
        g.add(pl);

        // Braço pivô da cancela (roda em X para levantar suavemente de 0° horizontal até 82° vertical!)
        const pivot = new THREE.Group();
        pivot.position.set(0, 0.96, 0);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, laneHalf), stripeMat);
        arm.position.set(0, 0, sideSign * (laneHalf * 0.5));
        pivot.add(arm);
        const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 8), darkMetalMat);
        hinge.rotation.z = Math.PI * 0.5;
        pivot.add(hinge);
        g.add(pivot);

        root.add(g);
        barriers.push({
          pivot,
          ledMat,
          sideSign,
          cx: gateCenterX,
          cz: gateCenterZ,
          openAmt: 0
        });
      };

      // Lado A (-1) = SAÍDA (esquerda ao olhar de fora), Lado B (+1) = ENTRADA (direita ao olhar de fora — mão direita!)
      makeOneBarrier(-1, false);
      makeOneBarrier(+1, true);
    };

    // === 1. MURO E CANCELAS DO PARQUE DE ESTACIONAMENTO SUL (X: 36.29..121.00, Z: 89.40..117.50) ===
    addParkWall(36.29, 89.40, 36.29, 117.50);    // Muro Oeste
    addParkWall(121.00, 89.40, 121.00, 117.50);  // Muro Este
    addParkWall(36.29, 117.50, 72.25, 117.50);   // Muro Sul (troço Poente)
    addParkWall(85.05, 117.50, 121.00, 117.50);  // Muro Sul (troço Nascente)
    // Portão central (X = 72.25..85.05): SAÍDA à esquerda (X ≈ 75.05) e ENTRADA à direita (X ≈ 82.25)!
    addDualBarrierGate(72.25, 117.50, 85.05, 117.50, "Cancela_ParqueSul");

    // === 2. MURO E CANCELAS DO PARQUE DE ESTACIONAMENTO OESTE (aberto X=-359.43..-351.93 para Travessa de São Paulo!) ===
    addParkWall(-351.93, -54.00, -311.08, -54.00);
    const wA = [-372.60, -13.17], wB = [-311.08, -54.00];
    const wLerp = (t) => [wA[0] + (wB[0] - wA[0]) * t, wA[1] + (wB[1] - wA[1]) * t];
    const gStart = wLerp(0.41);
    const gEnd   = wLerp(0.57);
    addParkWall(wA[0], wA[1], gStart[0], gStart[1]);
    addParkWall(gEnd[0], gEnd[1], wB[0], wB[1]);
    addDualBarrierGate(gStart[0], gStart[1], gEnd[0], gEnd[1], "Cancela_ParqueOeste");

    const updateBarriers = (dt, actors) => {
      const step = Math.min(0.1, dt || 0.016);
      for (let i = 0; i < barriers.length; i++) {
        const b = barriers[i];
        let wantOpen = false;
        if (actors && actors.length) {
          for (let j = 0; j < actors.length; j++) {
            const a = actors[j];
            if (!a) continue;
            const d = Math.hypot(a.x - b.cx, a.z - b.cz);
            if (d < 11.0) { wantOpen = true; break; }
          }
        }
        const target = wantOpen ? 1.0 : 0.0;
        b.openAmt += (target - b.openAmt) * Math.min(1, step * 6.5);
        // Rotação X: sideSign=+1 (braço em +Z) levanta com -angle; sideSign=-1 (braço em -Z) levanta com +angle!
        b.pivot.rotation.x = -b.sideSign * (b.openAmt * 1.43);
        b.ledMat.color.setHex(b.openAmt > 0.35 ? 0x22c55e : 0xef4444);
      }
    };

    return { updateBarriers };
  }

  // Textura clássica de porta de prédio lisboeta (madeira dupla almofadada + bandeira envidraçada c/ grade + ferragens latão)
  function makeDoorLeafTexture(THREE, isNight = false) {
    const W = 256, H = 384;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");

    // Fundo escuro de madeira envernizada lisboeta
    ctx.fillStyle = "#3a2217";
    ctx.fillRect(0, 0, W, H);
    // Veio subtil vertical
    for (let x = 0; x < W; x += 6) {
      ctx.fillStyle = (x % 12 === 0) ? "rgba(0,0,0,0.09)" : "rgba(255,220,180,0.03)";
      ctx.fillRect(x, 0, 3, H);
    }

    // Bandeira superior envidraçada (vidro + gradeamento de ferro forjado)
    ctx.fillStyle = "#1b1410";
    ctx.fillRect(14, 14, W - 28, 76);
    ctx.fillStyle = isNight ? "#e8b45a" : "#6c87a3";
    ctx.fillRect(22, 22, W - 44, 60);
    // Reflexo subtil no vidro
    ctx.fillStyle = isNight ? "rgba(255,240,195,0.28)" : "rgba(255,255,255,0.22)";
    ctx.fillRect(28, 26, W - 56, 16);
    // Gradeamento de ferro na bandeira
    ctx.fillStyle = "#171a21";
    for (let gx = 48; gx < W - 36; gx += 32) ctx.fillRect(gx, 22, 4, 60);
    ctx.fillRect(22, 49, W - 44, 4);

    // Travessa de madeira sob a bandeira
    ctx.fillStyle = "#26150d";
    ctx.fillRect(0, 94, W, 14);

    // Duas folhas de porta (Esquerda e Direita) com almofadas rebaixadas
    const drawLeafPanels = (lx, lw) => {
      ctx.fillStyle = "#4d2d1e";
      ctx.fillRect(lx, 112, lw, H - 122);
      // Moldura superior
      ctx.fillStyle = "#2e1a11";
      ctx.fillRect(lx + 12, 128, lw - 24, 114);
      ctx.fillStyle = "#5c3725";
      ctx.fillRect(lx + 18, 134, lw - 36, 102);
      ctx.strokeStyle = "rgba(20,10,5,0.55)";
      ctx.lineWidth = 3;
      ctx.strokeRect(lx + 18, 134, lw - 36, 102);
      // Moldura inferior
      ctx.fillStyle = "#2e1a11";
      ctx.fillRect(lx + 12, 258, lw - 24, 86);
      ctx.fillStyle = "#5c3725";
      ctx.fillRect(lx + 18, 264, lw - 36, 74);
      ctx.strokeRect(lx + 18, 264, lw - 36, 74);
    };
    drawLeafPanels(10, 112);
    drawLeafPanels(134, 112);

    // Batente central vertical
    ctx.fillStyle = "#24130b";
    ctx.fillRect(122, 108, 12, H - 108);

    // Rodapé metálico em latão escovado na base da porta
    ctx.fillStyle = "#8d7236";
    ctx.fillRect(10, H - 22, W - 20, 18);
    ctx.fillStyle = "#bda052";
    ctx.fillRect(10, H - 22, W - 20, 4);

    // Puxadores / batentes em latão dourado nas duas folhas
    [104, 152].forEach(hx => {
      ctx.fillStyle = "#d4af37";
      ctx.beginPath(); ctx.arc(hx, 232, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#8a6d1c"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#f2d26b";
      ctx.fillRect(hx - 3, 240, 6, 18);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 2;
    return tex;
  }

  // Atlas único 1024×512 (8×8 = 64 placas) com TODOS os números de polícia em azulejo lisboeta (1 único draw call!)
  function makeDoorNumberAtlas(THREE) {
    const W = 1024, H = 512, COLS = 8, ROWS = 8;
    const cw = W / COLS, ch = H / ROWS; // 128×64
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#f8f6ef";
    ctx.fillRect(0, 0, W, H);

    for (let idx = 0; idx < COLS * ROWS; idx++) {
      const num = idx + 1;
      const col = idx % COLS;
      const row = Math.floor(idx / COLS);
      const x = col * cw, y = row * ch;

      // Fundo cerâmica branca ligeiramente quente
      ctx.fillStyle = "#f7f4ea";
      ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
      // Moldura exterior azul-cobalto lisboeta
      ctx.strokeStyle = "#173f8f";
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 6, y + 6, cw - 12, ch - 12);
      // Filete interior fino
      ctx.strokeStyle = "#2b5cb8";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 11, y + 11, cw - 22, ch - 22);
      // Quatro pontinhos decorativos nos cantos
      ctx.fillStyle = "#173f8f";
      [[x + 15, y + 15], [x + cw - 15, y + 15], [x + 15, y + ch - 15], [x + cw - 15, y + ch - 15]].forEach(([dx, dy]) => {
        ctx.beginPath(); ctx.arc(dx, dy, 2.2, 0, Math.PI * 2); ctx.fill();
      });
      // Número grande e super legível
      ctx.fillStyle = "#10285c";
      ctx.font = "bold 36px Georgia, 'Times New Roman', serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(num), x + cw * 0.5, y + ch * 0.54);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return { tex, cols: COLS, rows: ROWS, w: W, h: H };
  }

  // Atlas único 1024×1024 (2×6 = 12 placas) com TODAS as placas toponímicas das ruas de Lisboa (1 único draw call!)
  function makeStreetSignAtlas(THREE) {
    const W = 1024, H = 1024, COLS = 2, ROWS = 6;
    const cw = W / COLS, ch = H / ROWS; // 512×170.66
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#efe9da";
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < STREET_DEFS.length && i < COLS * ROWS; i++) {
      const st = STREET_DEFS[i];
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const x = col * cw, y = row * ch;

      // Lápide calcária creme típica das esquinas de Lisboa
      ctx.fillStyle = "#f2ede0";
      ctx.fillRect(x + 4, y + 4, cw - 8, ch - 8);
      // Moldura exterior escura gravada
      ctx.strokeStyle = "#1f2735";
      ctx.lineWidth = 6;
      ctx.strokeRect(x + 10, y + 10, cw - 20, ch - 20);
      // Linha interior elegante
      ctx.strokeStyle = "#525d70";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 19, y + 19, cw - 38, ch - 38);
      // Rosetas nos 4 cantos (detalhe tradicional de placa lisboeta)
      ctx.fillStyle = "#1f2735";
      [[x + 28, y + 28], [x + cw - 28, y + 28], [x + 28, y + ch - 28], [x + cw - 28, y + ch - 28]].forEach(([rx, ry]) => {
        ctx.beginPath(); ctx.arc(rx, ry, 4.5, 0, Math.PI * 2); ctx.fill();
      });
      // Nome oficial da Rua
      ctx.fillStyle = "#141c2b";
      ctx.font = "bold 32px Georgia, 'Times New Roman', serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(st.name, x + cw * 0.5, y + ch * 0.42, cw - 68);
      // Linha divisória fina
      ctx.fillStyle = "rgba(31,39,53,0.35)";
      ctx.fillRect(x + 90, y + ch * 0.61, cw - 180, 2);
      // Subtítulo / Zona
      ctx.fillStyle = "#2b4570";
      ctx.font = "bold 19px Georgia, 'Times New Roman', serif";
      ctx.fillText(st.sub, x + cw * 0.5, y + ch * 0.76, cw - 72);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return { tex, cols: COLS, rows: ROWS, w: W, h: H };
  }

  // Constrói TODAS as portas 3D de prédios (exceto a garagem), números de polícia e placas de ruas em APENAS 4 draw calls!
  function buildDoorsNumbersAndStreets(THREE, root, skipSet, isNight) {
    const newBuf = () => ({ pos: [], norm: [], uv: [], idx: [] });
    const stoneBuf = newBuf();     // Molduras de cantaria + degrau das portas (1 draw call)
    const doorWoodBuf = newBuf();  // Portas de madeira clássicas (porta_madeira_1.png)
    const doorBlueBuf = newBuf();  // Portas de madeira azul (porta_azul.png)
    const doorGlassBuf = newBuf(); // Portas envidraçadas de bar/loja (porta_vidro.png)
    const doorMetalBuf = newBuf(); // Portas metálicas (porta_metal_1.png)
    const gate1Buf = newBuf();     // Portões de ferro ondulado claros (portao_1.png)
    const gate2Buf = newBuf();     // Portões de grade/esteira escura (portao_2.png)
    const numBuf = newBuf();       // Placas de números de polícia em azulejo (1 draw call)
    const streetBuf = newBuf();    // Placas toponímicas das ruas nas esquinas (1 draw call)

    // Empurra um retângulo virado para fora ao longo de normal (nx, 0, nz), com direita R = (nz, 0, -nx)!
    const pushQuad = (buf, cx, cy, cz, nx, nz, w, h, u0, v0, u1, v1) => {
      const rx = nz, rz = -nx;
      const hw = w * 0.5, hh = h * 0.5;
      const base = buf.pos.length / 3;
      buf.pos.push(
        cx - rx * hw, cy - hh, cz - rz * hw,
        cx + rx * hw, cy - hh, cz + rz * hw,
        cx + rx * hw, cy + hh, cz + rz * hw,
        cx - rx * hw, cy + hh, cz - rz * hw
      );
      buf.norm.push(nx, 0, nz,  nx, 0, nz,  nx, 0, nz,  nx, 0, nz);
      buf.uv.push(u0, v0,  u1, v0,  u1, v1,  u0, v1);
      buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };

    // Empurra um paralelepípedo 3D orientado à fachada (para cantaria, ombreiras, padieira, degrau e folha de porta)
    const pushOrientedBox = (buf, cx, cy, cz, nx, nz, w, h, d) => {
      const rx = nz, rz = -nx;
      const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
      const addFace = (p0, p1, p2, p3, fnx, fny, fnz) => {
        const base = buf.pos.length / 3;
        buf.pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
        buf.norm.push(fnx, fny, fnz, fnx, fny, fnz, fnx, fny, fnz, fnx, fny, fnz);
        buf.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
        buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      };
      const pt = (sx, sy, sn) => [
        cx + rx * (sx * hw) + nx * (sn * hd),
        cy + sy * hh,
        cz + rz * (sx * hw) + nz * (sn * hd)
      ];
      // Frente (+N), Trás (-N), Direita (+R), Esquerda (-R), Topo (+Y)
      addFace(pt(-1, -1,  1), pt( 1, -1,  1), pt( 1,  1,  1), pt(-1,  1,  1),  nx,  0,  nz);
      addFace(pt( 1, -1,  1), pt( 1, -1, -1), pt( 1,  1, -1), pt( 1,  1,  1),  rx,  0,  rz);
      addFace(pt(-1, -1, -1), pt(-1, -1,  1), pt(-1,  1,  1), pt(-1,  1, -1), -rx,  0, -rz);
      addFace(pt(-1,  1,  1), pt( 1,  1,  1), pt( 1,  1, -1), pt(-1,  1, -1),   0,  1,   0);
    };

    const makeMeshFromBuf = (buf, mat, name) => {
      if (buf.idx.length === 0) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(buf.pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(buf.norm, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(buf.uv, 2));
      geo.setIndex(buf.idx);
      const m = new THREE.Mesh(geo, mat);
      m.name = name;
      m.receiveShadow = true;
      root.add(m);
      return m;
    };

    // Calcula ponto (px, pz), normal exterior garantida (nx, nz) e comprimento da aresta de um polígono
    const getEdgePose = (poly, edgeIdx, t) => {
      const n = poly.length;
      const a = poly[edgeIdx % n];
      const b = poly[(edgeIdx + 1) % n];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz) || 1;
      const px = a[0] + dx * t;
      const pz = a[1] + dz * t;
      let nx = -dz / len, nz = dx / len;
      if (pointInPolygon2D(px + nx * 0.25, pz + nz * 0.25, poly)) {
        nx = -nx; nz = -nz;
      }
      return { px, pz, nx, nz, tx: dx / len, tz: dz / len, len };
    };

    const numAtlas = makeDoorNumberAtlas(THREE);
    const streetAtlas = makeStreetSignAtlas(THREE);
    const pushAtlasTile = (buf, atlas, tileIdx, cx, cy, cz, nx, nz, w, h) => {
      const col = tileIdx % atlas.cols;
      const row = Math.floor(tileIdx / atlas.cols);
      const padU = 2 / atlas.w, padV = 2 / atlas.h;
      const u0 = (col / atlas.cols) + padU;
      const u1 = ((col + 1) / atlas.cols) - padU;
      const vTop = 1.0 - (row / atlas.rows) - padV;
      const vBot = 1.0 - ((row + 1) / atlas.rows) + padV;
      pushQuad(buf, cx, cy, cz, nx, nz, w, h, u0, vBot, u1, vTop);
    };

    const buildingMap = new Map();
    const doorInfos = [];
    for (let i = 0; i < BUILDINGS.length; i++) {
      const b = BUILDINGS[i];
      buildingMap.set(b.id, b);
      // Portas e números em TODOS os prédios EXCEPTO a garagem (garage_only), parques e barracas!
      if (b.type === "garage_only" || b.type === "parking" || b.type === "kiosk") continue;
      if (b.doorEdge === undefined || !b.doorNums || !b.doorTs) continue;

      const isBar = (b.type === "bar");
      const doorW = isBar ? 2.30 : 1.78;
      const doorH = isBar ? 2.82 : 2.66;
      const isSkippedHero = skipSet.has(b.id);

      for (let di = 0; di < b.doorNums.length; di++) {
        const num = b.doorNums[di];
        const t = b.doorTs[di];
        const pose = getEdgePose(b.poly, b.doorEdge, t);
        const rx = pose.nz, rz = -pose.nx;

        // Nas entradas visitáveis abertas do jogo principal (Casa de Nero N.º 14, Music Box N.º 24, Elecuente N.º 58),
        // mantemos o vão 100% livre para entrar a pé e fixamos apenas a placa de número ao lado da porta!
        const isWalkableOpening = isSkippedHero && (
          (b.id === "hero_house" && num === 14) ||
          b.id === "bar_musicbox" ||
          b.id === "bar_elecuente"
        );

        if (isWalkableOpening) {
          // Deslocamento lateral limpo para a parede sólida mesmo ao lado do vão aberto (sem tocar nas placas existentes!)
          const sideShift = b.id === "hero_house" ? -2.35 : (b.id === "bar_musicbox" ? -3.10 : -3.65);
          const offOut = b.id === "bar_musicbox" ? 0.24 : 0.14;
          const qx = pose.px + rx * sideShift + pose.nx * offOut;
          const qz = pose.pz + rz * sideShift + pose.nz * offOut;
          const qy = 2.55;
          pushOrientedBox(stoneBuf, qx - pose.nx * 0.03, qy, qz - pose.nz * 0.03, pose.nx, pose.nz, 0.78, 0.46, 0.05);
          pushAtlasTile(numBuf, numAtlas, Math.max(0, Math.min(63, num - 1)), qx, qy, qz, pose.nx, pose.nz, 0.72, 0.40);
        } else {
          // Porta 3D completa com ombreiras e padieira em cantaria, degrau de granito e folha de madeira lisboeta!
          const frameT = 0.18;
          const frameD = 0.14;
          const stepH = 0.14;
          const px = pose.px, pz = pose.pz, nx = pose.nx, nz = pose.nz;

          // Degrau / soleira em pedra
          pushOrientedBox(stoneBuf, px + nx * 0.16, stepH * 0.5, pz + nz * 0.16, nx, nz, doorW + frameT * 2 + 0.18, stepH, 0.34);
          // Ombreira esquerda e direita
          const sideOff = doorW * 0.5 + frameT * 0.5;
          pushOrientedBox(stoneBuf, px - rx * sideOff + nx * (frameD * 0.5), stepH + doorH * 0.5, pz - rz * sideOff + nz * (frameD * 0.5), nx, nz, frameT, doorH, frameD);
          pushOrientedBox(stoneBuf, px + rx * sideOff + nx * (frameD * 0.5), stepH + doorH * 0.5, pz + rz * sideOff + nz * (frameD * 0.5), nx, nz, frameT, doorH, frameD);
          // Padieira superior em cantaria
          pushOrientedBox(stoneBuf, px + nx * (frameD * 0.55), stepH + doorH + frameT * 0.55, pz + nz * (frameD * 0.55), nx, nz, doorW + frameT * 2 + 0.12, frameT * 1.1, frameD + 0.04);

          // Folha de porta / portão com textura real do utilizador (0.075m fora da parede, zero z-fighting!)
          let targetDoorBuf = doorWoodBuf;
          if (isBar) {
            targetDoorBuf = ((i + di) % 2 === 0) ? doorGlassBuf : doorWoodBuf;
          } else {
            const pick = (i + di) % 5;
            targetDoorBuf = pick === 0 ? doorWoodBuf
              : (pick === 1 ? doorBlueBuf
              : (pick === 2 ? doorMetalBuf
              : (pick === 3 ? gate1Buf : gate2Buf)));
          }
          pushQuad(targetDoorBuf, px + nx * 0.075, stepH + doorH * 0.5, pz + nz * 0.075, nx, nz, doorW, doorH, 0, 0, 1, 1);

          // Placa de número de polícia em azulejo lisboeta centrada logo acima da padieira!
          const numY = stepH + doorH + frameT + 0.30;
          pushOrientedBox(stoneBuf, px + nx * 0.06, numY, pz + nz * 0.06, nx, nz, 0.74, 0.44, 0.05);
          pushAtlasTile(numBuf, numAtlas, Math.max(0, Math.min(63, num - 1)), px + nx * 0.092, numY, pz + nz * 0.092, nx, nz, 0.68, 0.38);
        }

        doorInfos.push({ buildingId: b.id, street: b.street, num, x: pose.px, z: pose.pz, nx: pose.nx, nz: pose.nz });
      }
    }

    // Placas Toponímicas de Ruas fixadas nas esquinas dos prédios (1 único draw call para todas as 36 placas!)
    const streetIdxById = new Map();
    STREET_DEFS.forEach((s, idx) => streetIdxById.set(s.id, idx));
    for (let si = 0; si < STREET_SIGN_PLACEMENTS.length; si++) {
      const sp = STREET_SIGN_PLACEMENTS[si];
      const b = buildingMap.get(sp.buildingId);
      const stIdx = streetIdxById.get(sp.streetId);
      if (!b || stIdx === undefined) continue;
      const pose = getEdgePose(b.poly, sp.edge, sp.t);
      const signY = b.floors <= 1 ? 3.25 : 3.65;
      const outDist = (b.id === "bar_musicbox" && skipSet.has("bar_musicbox")) ? 0.12 : 0.11;
      // Moldura fina de pedra/ferro por trás da placa toponímica
      pushOrientedBox(stoneBuf, pose.px + pose.nx * (outDist - 0.03), signY, pose.pz + pose.nz * (outDist - 0.03), pose.nx, pose.nz, 2.24, 0.88, 0.05);
      pushAtlasTile(streetBuf, streetAtlas, stIdx, pose.px + pose.nx * outDist, signY, pose.pz + pose.nz * outDist, pose.nx, pose.nz, 2.16, 0.80);
    }

    // Materiais partilhados com as texturas reais de portas e portões do utilizador (draw calls mínimos!)
    const texLoader = new THREE.TextureLoader();
    const loadDoorTex = (file) => {
      const t = texLoader.load(`../assets/textures/doors/${file}`);
      t.encoding = THREE.sRGBEncoding;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      return t;
    };
    const makeDoorMat = (file, opts = {}) => new THREE.MeshStandardMaterial({
      map: loadDoorTex(file),
      roughness: opts.roughness !== undefined ? opts.roughness : 0.68,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.08,
      emissive: isNight ? new THREE.Color(opts.emissive || 0x1c1814) : new THREE.Color(0x000000),
      emissiveIntensity: isNight ? (opts.emissiveIntensity !== undefined ? opts.emissiveIntensity : 0.25) : 0.0
    });

    const stoneMat = window.PS2TextureLib
      ? window.PS2TextureLib.mat("ps2_stone_masonry", { color: 0xd6cfc0, repX: 1, repY: 2 })
      : new THREE.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 0.86 });
    const doorWoodMat  = makeDoorMat("porta_madeira_1.png", { roughness: 0.72, metalness: 0.04, emissive: 0x24190c, emissiveIntensity: 0.28 });
    const doorBlueMat  = makeDoorMat("porta_azul.png",      { roughness: 0.70, metalness: 0.05, emissive: 0x142230, emissiveIntensity: 0.26 });
    const doorGlassMat = makeDoorMat("porta_vidro.png",     { roughness: 0.36, metalness: 0.14, emissive: 0x3b2a14, emissiveIntensity: 0.42 });
    const doorMetalMat = makeDoorMat("porta_metal_1.png",   { roughness: 0.48, metalness: 0.42, emissive: 0x1e2228, emissiveIntensity: 0.22 });
    const gate1Mat     = makeDoorMat("portao_1.png",        { roughness: 0.50, metalness: 0.46, emissive: 0x222528, emissiveIntensity: 0.22 });
    const gate2Mat     = makeDoorMat("portao_2.png",        { roughness: 0.54, metalness: 0.48, emissive: 0x1d1f24, emissiveIntensity: 0.20 });
    const numMat = new THREE.MeshStandardMaterial({
      map: numAtlas.tex,
      roughness: 0.42,
      emissive: isNight ? new THREE.Color(0x3a404f) : new THREE.Color(0x000000),
      emissiveMap: isNight ? numAtlas.tex : null,
      emissiveIntensity: isNight ? 0.45 : 0.0
    });
    const streetMat = new THREE.MeshStandardMaterial({
      map: streetAtlas.tex,
      roughness: 0.55,
      emissive: isNight ? new THREE.Color(0x3a3e46) : new THREE.Color(0x000000),
      emissiveMap: isNight ? streetAtlas.tex : null,
      emissiveIntensity: isNight ? 0.45 : 0.0
    });

    makeMeshFromBuf(stoneBuf, stoneMat, "Masterplan_DoorStoneFrames");
    makeMeshFromBuf(doorWoodBuf,  doorWoodMat,  "Masterplan_DoorsWood");
    makeMeshFromBuf(doorBlueBuf,  doorBlueMat,  "Masterplan_DoorsBlue");
    makeMeshFromBuf(doorGlassBuf, doorGlassMat, "Masterplan_DoorsGlass");
    makeMeshFromBuf(doorMetalBuf, doorMetalMat, "Masterplan_DoorsMetal");
    makeMeshFromBuf(gate1Buf,     gate1Mat,     "Masterplan_Gates1");
    makeMeshFromBuf(gate2Buf,     gate2Mat,     "Masterplan_Gates2");
    makeMeshFromBuf(numBuf, numMat, "Masterplan_HouseNumbers");
    makeMeshFromBuf(streetBuf, streetMat, "Masterplan_StreetSigns");

    return doorInfos;
  }

  // ============================================================================
  // PASSEIOS (PEAL = 2.80m = 4 BONECOS DE LARGURA) + LANCIL DE GRANITO +
  // LINHAS DE ESTACIONAMENTO PARALELO À FRENTE DAS CASAS (APENAS 3 DRAW CALLS!)
  // ============================================================================
  function makeSidewalkCalcadaTexture(THREE) {
    if (window.PS2TextureLib) {
      const t = window.PS2TextureLib.getTex("calcada", 0.34, 0.34, { ground: true });
      if (t) return t;
    }
    const c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#cbc6ba";
    ctx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        const alt = ((x / 8 + y / 8) % 2 === 0);
        ctx.fillStyle = alt ? "#d7d2c6" : "#b5b0a4";
        ctx.fillRect(x, y, 7, 7);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 2;
    return tex;
  }

  function buildSidewalksAndStreetParking(THREE, root, isNight) {
    const SIDEWALK_W = 1.85; // Passeio elevado (pial) nos 2 lados das estradas de 8.80m (= 12.50m = 5 carros!) e lado Norte da Av. Ribeira (10.65m + 1.85m = 12.50m!)
    const CURB_W = 0.22;     // Lancil de granito no bordo exterior do passeio
    const SIDEWALK_H = 0.14; // Passeio elevado 14cm (alinhado com as soleiras das portas!)
    const PARK_W = 1.95;
    const PARK_BAY_LEN = 6.2;
    const LINE_W = 0.14;
    const LINE_Y = 0.072;

    const newBuf = () => ({ pos: [], norm: [], uv: [], idx: [] });
    const swBuf = newBuf();    // Passeio em calçada portuguesa (1 draw call)
    const curbBuf = newBuf();  // Lancis de granito (1 draw call)
    const parkBuf = newBuf();  // Linhas brancas de estacionamento à frente das casas (1 draw call)
    const sidewalkZones = [];  // Registos ligeiros para os pés do jogador/NPCs subirem ao passeio (y = 0.14)

    const pushTopQuad = (buf, p0, p1, p2, p3, y, uvScale = 0.35) => {
      // p0..p3 em XZ: verificar orientação para normal +Y!
      const ux = p1[0] - p0[0], uz = p1[1] - p0[1];
      const vx = p3[0] - p0[0], vz = p3[1] - p0[1];
      const crossY = uz * vx - ux * vz; // (u × v).y = uz*vx - ux*vz
      const a = p0, b = crossY >= 0 ? p1 : p3, c = p2, d = crossY >= 0 ? p3 : p1;
      const base = buf.pos.length / 3;
      buf.pos.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], d[0], y, d[1]);
      buf.norm.push(0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0);
      buf.uv.push(a[0] * uvScale, a[1] * uvScale, b[0] * uvScale, b[1] * uvScale, c[0] * uvScale, c[1] * uvScale, d[0] * uvScale, d[1] * uvScale);
      buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };

    const pushStripBox = (buf, ax, az, bx, bz, nx, nz, d0, d1, yBot, yTop, uvScale = 0.35) => {
      const q0 = [ax + nx * d0, az + nz * d0];
      const q1 = [bx + nx * d0, bz + nz * d0];
      const q2 = [bx + nx * d1, bz + nz * d1];
      const q3 = [ax + nx * d1, az + nz * d1];
      pushTopQuad(buf, q0, q1, q2, q3, yTop, uvScale);

      // Face vertical exterior (voltada para a rua ao longo de +N) + topos laterais
      const addSide = (pA, pB, fnx, fnz) => {
        const base = buf.pos.length / 3;
        const dx = pB[0] - pA[0], dz = pB[1] - pA[1];
        const l = Math.hypot(dx, dz) || 1;
        // Verificar se (pB - pA) × (0,1,0) aponta para (fnx, fnz): (pB-pA)×U = (-dz, 0, dx)
        const dot = (-dz) * fnx + dx * fnz;
        const s0 = dot >= 0 ? pA : pB;
        const s1 = dot >= 0 ? pB : pA;
        buf.pos.push(s0[0], yBot, s0[1], s1[0], yBot, s1[1], s1[0], yTop, s1[1], s0[0], yTop, s0[1]);
        buf.norm.push(fnx, 0, fnz, fnx, 0, fnz, fnx, 0, fnz, fnx, 0, fnz);
        buf.uv.push(0, 0, l * uvScale, 0, l * uvScale, (yTop - yBot) * uvScale, 0, (yTop - yBot) * uvScale);
        buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      };
      addSide(q3, q2, nx, nz);
      const tx = (bx - ax) / (Math.hypot(bx - ax, bz - az) || 1);
      const tz = (bz - az) / (Math.hypot(bx - ax, bz - az) || 1);
      addSide(q0, q3, -tx, -tz);
      addSide(q1, q2, tx, tz);
      return [q0, q1, q2, q3];
    };

    const pushFlatRect = (buf, ax, az, bx, bz, nx, nz, d0, d1, y) => {
      const q0 = [ax + nx * d0, az + nz * d0];
      const q1 = [bx + nx * d0, bz + nz * d0];
      const q2 = [bx + nx * d1, bz + nz * d1];
      const q3 = [ax + nx * d1, az + nz * d1];
      pushTopQuad(buf, q0, q1, q2, q3, y, 1.0);
    };

    // Testa se o ponto (px, pz) está livre de qualquer outro prédio sólido
    const solidPolys = BUILDINGS.filter(b => b.type !== "parking" && b.type !== "kiosk").map(b => ({ id: b.id, poly: b.poly }));
    const isClearOfBuildings = (px, pz, ignoreId) => {
      for (let i = 0; i < solidPolys.length; i++) {
        if (solidPolys[i].id === ignoreId) continue;
        if (pointInPolygon2D(px, pz, solidPolys[i].poly)) return false;
      }
      return true;
    };

    const addFrontage = (b, edgeIdx, t0, t1, withParking) => {
      const n = b.poly.length;
      const pA = b.poly[edgeIdx % n];
      const pB = b.poly[(edgeIdx + 1) % n];
      const dx = pB[0] - pA[0], dz = pB[1] - pA[1];
      const fullLen = Math.hypot(dx, dz);
      if (fullLen < 6.0) return;
      const tx = dx / fullLen, tz = dz / fullLen;
      let nx = -tz, nz = tx;
      const midX = pA[0] + dx * ((t0 + t1) * 0.5);
      const midZ = pA[1] + dz * ((t0 + t1) * 0.5);
      if (pointInPolygon2D(midX + nx * 0.25, midZ + nz * 0.25, b.poly)) { nx = -nx; nz = -nz; }

      // Verifica se há espaço aberto à frente da fachada (não colide com outro prédio!)
      if (!isClearOfBuildings(midX + nx * 1.5, midZ + nz * 1.5, b.id)) return;

      const s0 = Math.max(0.35, t0 * fullLen);
      const s1 = Math.min(fullLen - 0.35, t1 * fullLen);
      const segLen = s1 - s0;
      if (segLen < 5.0) return;

      const ax = pA[0] + tx * s0, az = pA[1] + tz * s0;
      const bx = pA[0] + tx * s1, bz = pA[1] + tz * s1;

      // 1. Passeio elevado em calçada portuguesa (largura útil 2.56m + lancil 0.24m = 2.80m exatos = 4 bonecos!)
      pushStripBox(swBuf, ax, az, bx, bz, nx, nz, 0.0, SIDEWALK_W - CURB_W, 0.02, SIDEWALK_H, 0.42);
      // 2. Lancil de granito no bordo do passeio (d = 2.56m .. 2.80m, ligeiramente destacado 1.5cm)
      pushStripBox(curbBuf, ax, az, bx, bz, nx, nz, SIDEWALK_W - CURB_W, SIDEWALK_W, 0.02, SIDEWALK_H + 0.015, 0.35);

      const zonePoly = [
        [ax, az], [bx, bz],
        [bx + nx * SIDEWALK_W, bz + nz * SIDEWALK_W],
        [ax + nx * SIDEWALK_W, az + nz * SIDEWALK_W]
      ];
      const zb = polyCenterAndBounds(zonePoly);
      sidewalkZones.push({ minX: zb.minX, maxX: zb.maxX, minZ: zb.minZ, maxZ: zb.maxZ, poly: zonePoly });

      // 3. Linhas de estacionamento paralelo à frente de casa (logo após o passeio: d = 2.80m .. 5.15m!)
      if (!withParking || segLen < 8.5) return;
      if (!isClearOfBuildings(midX + nx * (SIDEWALK_W + PARK_W + 0.5), midZ + nz * (SIDEWALK_W + PARK_W + 0.5), b.id)) return;

      const parkPad = 2.2;
      const pSpan = segLen - parkPad * 2;
      const numBays = Math.floor(pSpan / PARK_BAY_LEN);
      if (numBays < 1) return;
      const bayLen = pSpan / numBays;
      const dInner = SIDEWALK_W + 0.14;
      const dOuter = SIDEWALK_W + PARK_W;

      for (let bi = 0; bi < numBays; bi++) {
        const u0 = s0 + parkPad + bi * bayLen;
        const u1 = u0 + bayLen;
        const bAx = pA[0] + tx * u0, bAz = pA[1] + tz * u0;
        const bBx = pA[0] + tx * u1, bBz = pA[1] + tz * u1;

        // Linha exterior paralela à estrada (em 2 traços limpos estilo marcação de estacionamento lisboeta!)
        const m0 = u0 + 0.35, m1 = u0 + bayLen * 0.44;
        const m2 = u0 + bayLen * 0.56, m3 = u1 - 0.35;
        pushFlatRect(parkBuf, pA[0] + tx * m0, pA[1] + tz * m0, pA[0] + tx * m1, pA[1] + tz * m1, nx, nz, dOuter - LINE_W, dOuter, LINE_Y);
        pushFlatRect(parkBuf, pA[0] + tx * m2, pA[1] + tz * m2, pA[0] + tx * m3, pA[1] + tz * m3, nx, nz, dOuter - LINE_W, dOuter, LINE_Y);

        // Linha transversal inicial do lugar (perpendicular ao lancil do passeio!)
        pushFlatRect(parkBuf, bAx - tx * (LINE_W * 0.5), bAz - tz * (LINE_W * 0.5), bAx + tx * (LINE_W * 0.5), bAz + tz * (LINE_W * 0.5), nx, nz, dInner, dOuter, LINE_Y);
        // Linha transversal final no último lugar da fila
        if (bi === numBays - 1) {
          pushFlatRect(parkBuf, bBx - tx * (LINE_W * 0.5), bBz - tz * (LINE_W * 0.5), bBx + tx * (LINE_W * 0.5), bBz + tz * (LINE_W * 0.5), nx, nz, dInner, dOuter, LINE_Y);
        }
      }
    };

    const buildingById = new Map();
    for (let i = 0; i < BUILDINGS.length; i++) {
      const b = BUILDINGS[i];
      buildingById.set(b.id, b);
      if (b.type === "garage_only" || b.type === "parking" || b.type === "kiosk") continue;
      if (b.doorEdge === undefined) continue;

      // Passeios (piais de 1.85m) APENAS nas fachadas voltadas a estradas de carros (12.50m total)!
      // Nas ruas pedonais a amarelo (7.50m) e na Pink Street (7.50m), os 7.50m (3 carros!) ficam 100% livres de fachada a fachada!
      const isPedFrontDoor = (
        b.id === "h_west_corner" ||
        b.id === "hg_31" || b.id === "hg_30" ||
        b.id === "hg_46" || b.id === "h_41" ||
        b.id === "bar_musicbox" || b.id === "h_13" || b.id === "h_48" ||
        b.id === "h_50" || b.id === "h_12" || b.id === "h_11" || b.id === "bar_elecuente"
      );
      if (isPedFrontDoor) continue;
      addFrontage(b, b.doorEdge, 0.0, 1.0, false);
    }

    // Fachadas secundárias voltadas às estradas de carros de 8.80m + 2×1.85m piais (0 obstáculos/baías na faixa de rodagem!)
    const extraRoadFronts = [
      { id: "h_12",         edge: 0, t0: 0.0, t1: 1.0 },  // Rua da Boavista
      { id: "h_11",         edge: 0, t0: 0.0, t1: 0.85 }, // Rua da Boavista
      { id: "bar_pensao",   edge: 3, t0: 0.0, t1: 0.90 }, // Rua da Boavista
      { id: "bar_pensao",   edge: 0, t0: 0.0, t1: 1.0 },  // Travessa do Corpo Santo
      { id: "h_50",         edge: 2, t0: 0.0, t1: 1.0 },  // Travessa do Corpo Santo / Boavista
      { id: "h_13",         edge: 2, t0: 0.0, t1: 1.0 },  // Rua de São Paulo
      { id: "h_48",         edge: 0, t0: 0.0, t1: 1.0 },  // Rua de São Paulo
      { id: "bar_musicbox", edge: 0, t0: 0.0, t1: 0.88 }, // Rua de São Paulo
      { id: "bar_musicbox", edge: 1, t0: 0.0, t1: 1.0 },  // Travessa do Corpo Santo
      { id: "h_53",         edge: 2, t0: 0.0, t1: 0.90 }, // Rua de São Paulo
      { id: "h_52",         edge: 1, t0: 0.0, t1: 0.90 }, // Rua de São Paulo
      { id: "h_52",         edge: 0, t0: 0.0, t1: 1.0 },  // Travessa do Corpo Santo
      { id: "h_33",         edge: 0, t0: 0.0, t1: 1.0 },  // Rua da Boavista
      { id: "h_33",         edge: 2, t0: 0.0, t1: 1.0 },  // Rua Nova do Carvalho (Oeste)
      { id: "h_34",         edge: 2, t0: 0.0, t1: 1.0 },  // Rua Nova do Carvalho (Oeste)
      { id: "h_35",         edge: 2, t0: 0.0, t1: 1.0 },  // Rua Nova do Carvalho (Oeste)
      { id: "h_24",         edge: 1, t0: 0.0, t1: 1.0 },  // Rua dos Remolares
      { id: "h_24",         edge: 2, t0: 0.0, t1: 1.0 },  // Rua da Boavista
      { id: "h_24",         edge: 3, t0: 0.0, t1: 1.0 },  // Rua do Alecrim
      { id: "hg_20",        edge: 3, t0: 0.0, t1: 1.0 },  // Rua dos Remolares
      { id: "h_21",         edge: 3, t0: 0.0, t1: 1.0 },  // Rua dos Remolares
      { id: "hg_22",        edge: 1, t0: 0.0, t1: 1.0 },  // Rua Bernardino Costa
      { id: "h_23",         edge: 1, t0: 0.0, t1: 1.0 },  // Rua Bernardino Costa
      { id: "bar_tasca",    edge: 2, t0: 0.0, t1: 0.80 }, // Rua da Boavista (Este)
      { id: "h_40",         edge: 1, t0: 0.0, t1: 1.0 },  // Calçada do Ferragial
      { id: "h_41",         edge: 3, t0: 0.0, t1: 1.0 },  // Calçada do Ferragial
      { id: "bar_elecuente",edge: 1, t0: 0.0, t1: 1.0 },  // Calçada do Ferragial
      { id: "bar_elecuente",edge: 3, t0: 0.0, t1: 1.0 },  // Anel Este Sul
      { id: "hg_44",        edge: 2, t0: 0.0, t1: 1.0 }   // Anel Este
    ];
    for (let i = 0; i < extraRoadFronts.length; i++) {
      const ef = extraRoadFronts[i];
      const b = buildingById.get(ef.id);
      if (b) addFrontage(b, ef.edge, ef.t0, ef.t1, false);
    }

    const buildMerged = (buf, mat, name) => {
      if (buf.idx.length === 0) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(buf.pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(buf.norm, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(buf.uv, 2));
      geo.setIndex(buf.idx);
      const m = new THREE.Mesh(geo, mat);
      m.name = name;
      m.receiveShadow = true;
      root.add(m);
    };

    const swMat = window.PS2TextureLib
      ? window.PS2TextureLib.mat("calcada", { color: isNight ? 0xbbb6aa : 0xe4dfd4, repX: 0.34, repY: 0.34, ground: true })
      : new THREE.MeshStandardMaterial({
          map: makeSidewalkCalcadaTexture(THREE),
          color: isNight ? 0x9ea0a6 : 0xdad6cc,
          roughness: 0.88
        });
    const curbMat = window.PS2TextureLib
      ? window.PS2TextureLib.mat("ps2_stone_masonry", { color: isNight ? 0x9e9a92 : 0xbdb7ad, repX: 0.24, repY: 0.24 })
      : new THREE.MeshStandardMaterial({ color: isNight ? 0x7a7c82 : 0x9fa1a6, roughness: 0.82 });
    const parkLineMat = new THREE.MeshBasicMaterial({ color: 0xeaf0f7 });

    buildMerged(swBuf, swMat, "Masterplan_Sidewalks");
    buildMerged(curbBuf, curbMat, "Masterplan_SidewalkCurbs");
    buildMerged(parkBuf, parkLineMat, "Masterplan_StreetParkingLines");

    const getSidewalkY = (px, pz) => {
      for (let i = 0; i < sidewalkZones.length; i++) {
        const z = sidewalkZones[i];
        if (px < z.minX || px > z.maxX || pz < z.minZ || pz > z.maxZ) continue;
        if (pointInPolygon2D(px, pz, z.poly)) return SIDEWALK_H;
      }
      return 0;
    };

    return { getSidewalkY, sidewalkCount: sidewalkZones.length };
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
    mesh.castShadow = true;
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

  function addMarkedRoadRibbon(THREE, parent, stroke, defaultY, mat2Lane, mat4Lane) {
    const pts = stroke.pts;
    const hw = stroke.width * 0.5;
    const count = stroke.closed ? pts.length : pts.length - 1;
    const segLanes = stroke.segLanes || [];
    const segY = stroke.segY || [];
    for (let i = 0; i < count; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const lanes = segLanes[i] || 2;
      const y = segY[i] !== undefined ? segY[i] : defaultY;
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
  // MATA & VALE ALTO ARBORIZADO A NORDESTE (ATRÁS DAS CASAS DE PÁTIO NE)
  // ============================================================================
  function makeForestGroundTexture(THREE) {
    const S = 256;
    const c = document.createElement("canvas");
    c.width = S; c.height = S;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#5b6953";
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) {
      const h = (i * 2654435761) >>> 0;
      const x = h % S;
      const y = ((h >>> 8) % S);
      const r = 4 + (h % 14);
      const dark = (i % 3) === 0;
      ctx.fillStyle = dark ? "rgba(26, 40, 24, 0.28)" : (i % 2 === 0 ? "rgba(96, 118, 72, 0.22)" : "rgba(74, 62, 46, 0.20)");
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(22, 22);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  function makeCrossedTreeCardGeometry(THREE) {
    const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
    const pos = [];
    const norm = [];
    const uv = [];
    const idx = [];
    let vOff = 0;
    for (let i = 0; i < angles.length; i++) {
      const ca = Math.cos(angles[i]) * 0.5;
      const sa = Math.sin(angles[i]) * 0.5;
      const nx = -Math.sin(angles[i]);
      const nz = Math.cos(angles[i]);
      pos.push(-ca, 0, -sa,  ca, 0, sa,  ca, 1, sa,  -ca, 1, -sa);
      norm.push(nx, 0.2, nz,  nx, 0.2, nz,  nx, 0.2, nz,  nx, 0.2, nz);
      uv.push(0, 0,  1, 0,  1, 1,  0, 1);
      idx.push(vOff, vOff + 1, vOff + 2,  vOff, vOff + 2, vOff + 3);
      vOff += 4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  }

  function buildNortheastForestValley(THREE, root, colliders, isNight) {
    const forestGroup = new THREE.Group();
    forestGroup.name = "NortheastForestValley";
    root.add(forestGroup);

    // 1. Malha esculpida do vale alto que sobe atrás das casas NE (54 x 48 vértices em (u, v))
    const segU = 54, segV = 48;
    const cols = segV + 1, rows = segU + 1;
    const positions = new Float32Array(rows * cols * 3);
    const colors = new Float32Array(rows * cols * 3);
    const uvs = new Float32Array(rows * cols * 2);
    const indices = [];

    const cEdge = new THREE.Color(0x284527);
    const cMid = new THREE.Color(0x1b3621);
    const cTrail = new THREE.Color(0x554938);
    const cRock = new THREE.Color(0x4a524b);
    const tmpCol = new THREE.Color();

    for (let iu = 0; iu < rows; iu++) {
      const tu = iu / segU;
      for (let iv = 0; iv < cols; iv++) {
        const tv = iv / segV;
        const v = -228 + tv * 436; // [-228 .. +208]
        const sU = forestStartU(v);
        const u = (sU - 1.5) + tu * (352 - (sU - 1.5));
        const xz = forestXZ(u, v);
        const wx = xz[0], wz = xz[1];
        const du = u - sU;
        let y = du <= 0 ? -0.08 : getForestTerrainY(wx, wz);

        // Saia suave nos limites longínquos para fechar visualmente contra água/horizonte
        if (iu === segU) y = -6.0;
        else if (iv === 0 || iv === segV) y = -3.5;

        const vi = (iu * cols + iv);
        positions[vi * 3] = wx;
        positions[vi * 3 + 1] = y;
        positions[vi * 3 + 2] = wz;
        uvs[vi * 2] = tu * 16;
        uvs[vi * 2 + 1] = tv * 18;

        const trailCenterV = -12 + Math.sin((u + 45.2) * 0.032) * 14;
        const onTrail = u < 185 && du > 0.5 && Math.abs(v - trailCenterV) < 5.5;
        if (onTrail) {
          tmpCol.copy(cTrail).lerp(cEdge, Math.max(0, (Math.abs(v - trailCenterV) - 2.0) / 3.5));
        } else if (y > 68) {
          tmpCol.copy(cMid).lerp(cRock, Math.min(1, (y - 68) / 42));
        } else {
          tmpCol.copy(cEdge).lerp(cMid, Math.min(1, Math.max(0, du) / 140));
        }
        colors[vi * 3] = tmpCol.r;
        colors[vi * 3 + 1] = tmpCol.g;
        colors[vi * 3 + 2] = tmpCol.b;
      }
    }

    for (let iu = 0; iu < segU; iu++) {
      for (let iv = 0; iv < segV; iv++) {
        const a = iu * cols + iv;
        const b = (iu + 1) * cols + iv;
        const c = (iu + 1) * cols + (iv + 1);
        const d = iu * cols + (iv + 1);
        indices.push(a, b, d,  b, c, d);
      }
    }

    const terrGeo = new THREE.BufferGeometry();
    terrGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    terrGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    terrGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    terrGeo.setIndex(indices);
    terrGeo.computeVertexNormals();

    const terrMat = new THREE.MeshStandardMaterial({
      map: makeForestGroundTexture(THREE),
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.02,
      emissive: isNight ? new THREE.Color(0x09160d) : new THREE.Color(0x000000),
      emissiveIntensity: isNight ? 0.34 : 0.0
    });
    const terrMesh = new THREE.Mesh(terrGeo, terrMat);
    terrMesh.receiveShadow = true;
    forestGroup.add(terrMesh);

    // 2. População de árvores em 3 arquétipos (folhosas clássicas com textura arbaro + pinheiros em camadas + carvalhos de copa cheia)
    let seed = 19840517;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const broadList = [];
    const pineList = [];
    const oakList = [];
    const bushList = [];
    const rockList = [];

    const isClearOfBuildings = (wx, wz) => {
      for (let bi = 0; bi < BUILDINGS.length; bi++) {
        const b = BUILDINGS[bi];
        if (!b.poly) continue;
        if (
          pointInPolygon2D(wx, wz, b.poly) ||
          pointInPolygon2D(wx + 3.0, wz, b.poly) ||
          pointInPolygon2D(wx - 3.0, wz, b.poly) ||
          pointInPolygon2D(wx, wz + 3.0, b.poly) ||
          pointInPolygon2D(wx, wz - 3.0, b.poly)
        ) return false;
      }
      return true;
    };

    // Orla imediata densa ("começo da mata") + subida completa do vale arborizado
    for (let n = 0; n < 560; n++) {
      const isForeground = n < 155;
      const v = isForeground ? (-168 + rand() * 340) : (-195 + rand() * 370);
      const sU = forestStartU(v);
      const u = isForeground
        ? (sU + 3.5 + rand() * 52.0)
        : (sU + 8.0 + Math.pow(rand(), 0.92) * 312.0);
      const trailCenterV = -12 + Math.sin((u + 45.2) * 0.032) * 14;
      if (u < 185 && Math.abs(v - trailCenterV) < 5.5) continue;

      const xz = forestXZ(u, v);
      const wx = xz[0], wz = xz[1];
      if (!isClearOfBuildings(wx, wz)) continue;
      const wy = getForestTerrainY(wx, wz);
      if (wy < -0.2) continue;

      const roll = rand();
      const du = u - sU;
      const hScale = du < 45 ? (12.0 + rand() * 7.5) : (14.5 + rand() * 11.5);
      const yaw = rand() * Math.PI * 2;
      const item = { x: wx, y: wy - 0.35, z: wz, h: hScale, w: hScale * (0.62 + rand() * 0.24), yaw, tint: 0.78 + rand() * 0.34, u, du };

      if (roll < 0.45 && broadList.length < 185) broadList.push(item);
      else if (roll < 0.84 && pineList.length < 165) pineList.push(item);
      else if (oakList.length < 60) oakList.push(item);

      if (du < 180 && wx <= 510 && wz >= -360) {
        colliders.push({ minX: wx - 0.42, maxX: wx + 0.42, minZ: wz - 0.42, maxZ: wz + 0.42, minY: wy - 0.5, maxY: wy + 6.0 });
      }
    }

    for (let b = 0; b < 110; b++) {
      const v = -180 + rand() * 345;
      const sU = forestStartU(v);
      const u = sU + 2.5 + rand() * 145;
      const trailCenterV = -12 + Math.sin((u + 45.2) * 0.032) * 14;
      if (u < 185 && Math.abs(v - trailCenterV) < 4.5) continue;
      const xz = forestXZ(u, v);
      const wx = xz[0], wz = xz[1];
      if (!isClearOfBuildings(wx, wz)) continue;
      const wy = getForestTerrainY(wx, wz);
      if (wy < 0) continue;
      bushList.push({ x: wx, y: wy, z: wz, s: 1.4 + rand() * 2.1, yaw: rand() * Math.PI * 2, tint: 0.75 + rand() * 0.35 });
    }

    for (let r = 0; r < 55; r++) {
      const v = -185 + rand() * 355;
      const sU = forestStartU(v);
      const u = sU + 12 + rand() * 280;
      const xz = forestXZ(u, v);
      const wx = xz[0], wz = xz[1];
      if (!isClearOfBuildings(wx, wz)) continue;
      const wy = getForestTerrainY(wx, wz);
      if (wy < 1.5) continue;
      rockList.push({ x: wx, y: wy - 0.3, z: wz, sx: 1.8 + rand() * 3.4, sy: 1.1 + rand() * 2.2, sz: 1.6 + rand() * 3.0, yaw: rand() * Math.PI * 2 });
    }

    const dummy = new THREE.Object3D();
    const instColor = new THREE.Color();
    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x3b2a1e,
      roughness: 0.94,
      emissive: isNight ? new THREE.Color(0x100a06) : new THREE.Color(0x000000),
      emissiveIntensity: isNight ? 0.25 : 0.0
    });
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.36, 1.0, 6);
    trunkGeo.translate(0, 0.5, 0);

    // Arquétipo 1: Folhosas clássicas com cartões cruzados 3D (textura arbaro_tree_broad_leaved.png)
    if (broadList.length > 0) {
      const treeCardTex = new THREE.TextureLoader().load("../assets/textures/pbr/arbaro_tree_broad_leaved.png");
      treeCardTex.encoding = THREE.sRGBEncoding;
      treeCardTex.anisotropy = 2;

      const cardGeo = makeCrossedTreeCardGeometry(THREE);
      const cardMat = new THREE.MeshStandardMaterial({
        map: treeCardTex,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
        roughness: 0.88,
        color: isNight ? 0x92b596 : 0xffffff,
        emissive: isNight ? new THREE.Color(0x0c2212) : new THREE.Color(0x000000),
        emissiveIntensity: isNight ? 0.36 : 0.0
      });
      const broadCards = new THREE.InstancedMesh(cardGeo, cardMat, broadList.length);
      broadCards.castShadow = true;
      broadCards.receiveShadow = true;

      const broadTrunks = new THREE.InstancedMesh(trunkGeo, barkMat, broadList.length);
      broadTrunks.castShadow = true;
      broadTrunks.receiveShadow = true;

      for (let i = 0; i < broadList.length; i++) {
        const it = broadList[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.yaw, 0);
        dummy.scale.set(it.w, it.h, it.w);
        dummy.updateMatrix();
        broadCards.setMatrixAt(i, dummy.matrix);
        instColor.setRGB(it.tint * 0.92, it.tint, it.tint * 0.88);
        broadCards.setColorAt(i, instColor);

        dummy.scale.set(it.w * 0.14, it.h * 0.42, it.w * 0.14);
        dummy.updateMatrix();
        broadTrunks.setMatrixAt(i, dummy.matrix);
      }
      broadCards.instanceMatrix.needsUpdate = true;
      if (broadCards.instanceColor) broadCards.instanceColor.needsUpdate = true;
      broadTrunks.instanceMatrix.needsUpdate = true;
      forestGroup.add(broadCards);
      forestGroup.add(broadTrunks);
    }

    // Arquétipo 2: Pinheiros altos em 3 camadas cónicas para o vale e cumeadas
    if (pineList.length > 0) {
      const pineMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.90,
        emissive: isNight ? new THREE.Color(0x0a1c10) : new THREE.Color(0x000000),
        emissiveIntensity: isNight ? 0.34 : 0.0
      });
      const coneGeo = new THREE.ConeGeometry(1.0, 1.0, 7);
      coneGeo.translate(0, 0.5, 0);

      const pineTrunks = new THREE.InstancedMesh(trunkGeo, barkMat, pineList.length);
      pineTrunks.castShadow = true;
      const pineTier1 = new THREE.InstancedMesh(coneGeo, pineMat, pineList.length);
      const pineTier2 = new THREE.InstancedMesh(coneGeo, pineMat, pineList.length);
      const pineTier3 = new THREE.InstancedMesh(coneGeo, pineMat, pineList.length);
      pineTier1.castShadow = true;
      pineTier2.castShadow = true;
      pineTier3.castShadow = true;

      for (let i = 0; i < pineList.length; i++) {
        const it = pineList[i];
        const baseR = it.h * 0.25;
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.yaw, 0);
        dummy.scale.set(it.h * 0.055, it.h * 0.46, it.h * 0.055);
        dummy.updateMatrix();
        pineTrunks.setMatrixAt(i, dummy.matrix);

        instColor.setRGB(0.11 * it.tint, 0.26 * it.tint, 0.15 * it.tint);

        dummy.position.set(it.x, it.y + it.h * 0.28, it.z);
        dummy.scale.set(baseR, it.h * 0.38, baseR);
        dummy.updateMatrix();
        pineTier1.setMatrixAt(i, dummy.matrix);
        pineTier1.setColorAt(i, instColor);

        dummy.position.set(it.x, it.y + it.h * 0.50, it.z);
        dummy.scale.set(baseR * 0.76, it.h * 0.34, baseR * 0.76);
        dummy.updateMatrix();
        pineTier2.setMatrixAt(i, dummy.matrix);
        pineTier2.setColorAt(i, instColor);

        dummy.position.set(it.x, it.y + it.h * 0.72, it.z);
        dummy.scale.set(baseR * 0.48, it.h * 0.28, baseR * 0.48);
        dummy.updateMatrix();
        pineTier3.setMatrixAt(i, dummy.matrix);
        pineTier3.setColorAt(i, instColor);
      }
      pineTrunks.instanceMatrix.needsUpdate = true;
      [pineTier1, pineTier2, pineTier3].forEach(m => {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        forestGroup.add(m);
      });
      forestGroup.add(pineTrunks);
    }

    // Arquétipo 3: Carvalhos / sobreiros de copa arredondada
    if (oakList.length > 0) {
      const oakMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.90,
        emissive: isNight ? new THREE.Color(0x0c2111) : new THREE.Color(0x000000),
        emissiveIntensity: isNight ? 0.32 : 0.0
      });
      const crownGeo = new THREE.DodecahedronGeometry(1.0, 0);
      const oakTrunks = new THREE.InstancedMesh(trunkGeo, barkMat, oakList.length);
      const oakCrownsA = new THREE.InstancedMesh(crownGeo, oakMat, oakList.length);
      const oakCrownsB = new THREE.InstancedMesh(crownGeo, oakMat, oakList.length);
      oakTrunks.castShadow = true;
      oakCrownsA.castShadow = true;
      oakCrownsB.castShadow = true;

      for (let i = 0; i < oakList.length; i++) {
        const it = oakList[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.yaw, 0);
        dummy.scale.set(it.h * 0.07, it.h * 0.50, it.h * 0.07);
        dummy.updateMatrix();
        oakTrunks.setMatrixAt(i, dummy.matrix);

        instColor.setRGB(0.14 * it.tint, 0.30 * it.tint, 0.14 * it.tint);
        dummy.position.set(it.x, it.y + it.h * 0.64, it.z);
        dummy.scale.set(it.h * 0.34, it.h * 0.26, it.h * 0.32);
        dummy.updateMatrix();
        oakCrownsA.setMatrixAt(i, dummy.matrix);
        oakCrownsA.setColorAt(i, instColor);

        dummy.position.set(it.x + Math.cos(it.yaw) * it.h * 0.12, it.y + it.h * 0.72, it.z + Math.sin(it.yaw) * it.h * 0.12);
        dummy.scale.set(it.h * 0.24, it.h * 0.21, it.h * 0.24);
        dummy.updateMatrix();
        oakCrownsB.setMatrixAt(i, dummy.matrix);
        oakCrownsB.setColorAt(i, instColor);
      }
      oakTrunks.instanceMatrix.needsUpdate = true;
      oakCrownsA.instanceMatrix.needsUpdate = true;
      oakCrownsB.instanceMatrix.needsUpdate = true;
      if (oakCrownsA.instanceColor) oakCrownsA.instanceColor.needsUpdate = true;
      if (oakCrownsB.instanceColor) oakCrownsB.instanceColor.needsUpdate = true;
      forestGroup.add(oakTrunks);
      forestGroup.add(oakCrownsA);
      forestGroup.add(oakCrownsB);
    }

    // 3. Arbustos rasteiros da orla da mata + afloramentos rochosos no vale
    if (bushList.length > 0) {
      const bushGeo = new THREE.DodecahedronGeometry(1.0, 0);
      const bushMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.94,
        emissive: isNight ? new THREE.Color(0x0b1c0e) : new THREE.Color(0x000000),
        emissiveIntensity: isNight ? 0.30 : 0.0
      });
      const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushList.length);
      bushes.castShadow = true;
      bushes.receiveShadow = true;
      for (let i = 0; i < bushList.length; i++) {
        const b = bushList[i];
        dummy.position.set(b.x, b.y + b.s * 0.38, b.z);
        dummy.rotation.set(0, b.yaw, 0);
        dummy.scale.set(b.s, b.s * 0.62, b.s * 0.92);
        dummy.updateMatrix();
        bushes.setMatrixAt(i, dummy.matrix);
        instColor.setRGB(0.14 * b.tint, 0.28 * b.tint, 0.13 * b.tint);
        bushes.setColorAt(i, instColor);
      }
      bushes.instanceMatrix.needsUpdate = true;
      if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
      forestGroup.add(bushes);
    }

    if (rockList.length > 0) {
      const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
      const rockMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x4b514c : 0x6a7068, roughness: 0.96 });
      const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockList.length);
      rocks.castShadow = true;
      rocks.receiveShadow = true;
      for (let i = 0; i < rockList.length; i++) {
        const r = rockList[i];
        dummy.position.set(r.x, r.y + r.sy * 0.3, r.z);
        dummy.rotation.set(0.2, r.yaw, 0.15);
        dummy.scale.set(r.sx, r.sy, r.sz);
        dummy.updateMatrix();
        rocks.setMatrixAt(i, dummy.matrix);
      }
      rocks.instanceMatrix.needsUpdate = true;
      forestGroup.add(rocks);
    }
  }

  // ============================================================================
  // PENÍNSULA DO CAIS DO SODRÉ, BARREIRA DO CAIS, RIO TEJO, CACILHEIRO,
  // PONTE 25 DE ABRIL E CRISTO REI (RECUPERADOS E ADAPTADOS À ESCALA 880×644m!)
  // ============================================================================
  function buildPeninsulaAndTejoHorizon(THREE, root, colliders, boardwalkTex, isNight) {
    const L = window.PS2TextureLib;
    const quayStoneMat = L ? L.mat("ps2_stone_masonry", { color: isNight ? 0x7d786e : 0x9e988c, repX: 14, repY: 2 }) : new THREE.MeshStandardMaterial({ color: isNight ? 0x56544f : 0x7b7870, roughness: 0.92 });
    const parapetMat = L ? L.mat("ps2_stone_masonry", { color: isNight ? 0xa6a094 : 0xc0b9ad, repX: 4, repY: 1 }) : new THREE.MeshStandardMaterial({ color: isNight ? 0x7e7b74 : 0x99958c, roughness: 0.86 });
    const railIronMat = L ? L.mat("ps2_metal_painted", { color: 0x28303c, repX: 1, repY: 2 }) : new THREE.MeshStandardMaterial({ color: 0x1a1f28, metalness: 0.78, roughness: 0.34 });
    const benchWoodMat = L ? L.mat("ps2_wood_furniture", { color: 0x7c5232, repX: 2, repY: 1 }) : new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.80 });
    const northWallMat = L ? L.mat("ps2_concrete_weathered", { color: isNight ? 0x6a6660 : 0x89857d, repX: 48, repY: 1 }) : new THREE.MeshStandardMaterial({ color: isNight ? 0x4b4844 : 0x6b6760, roughness: 0.94 });

    // 1. Plataforma urbana exata da Península (X ∈ [-496..+396], Z ∈ [-302..+130.0] — NUNCA tapa o Rio Tejo!)
    const baseGround = new THREE.Mesh(
      new THREE.PlaneGeometry(896, 434),
      L ? L.mat("ps2_asphalt_worn", { color: isNight ? 0x3b414d : 0x545b69, repX: 90, repY: 45, ground: true })
        : new THREE.MeshStandardMaterial({ color: isNight ? 0x262b36 : 0x3b404c, roughness: 0.94 })
    );
    baseGround.rotation.x = -Math.PI / 2;
    baseGround.position.set(-50.0, -0.05, -87.0);
    baseGround.receiveShadow = true;
    root.add(baseGround);

    // 2. Grande Estuário do Rio Tejo com textura real P1140080E_Water.jpg animada!
    const waterTex = L ? L.getTex("water", 85, 65, { ground: true }) : null;
    const waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3800, 2800),
      waterTex
        ? new THREE.MeshLambertMaterial({
            map: waterTex,
            color: isNight ? 0x205482 : 0x2b6ea6,
            emissive: isNight ? new THREE.Color(0x0b2442) : new THREE.Color(0x041224),
            emissiveIntensity: isNight ? 0.52 : 0.15,
            fog: false
          })
        : new THREE.MeshStandardMaterial({
            color: isNight ? 0x13385d : 0x185080,
            emissive: isNight ? new THREE.Color(0x0b2442) : new THREE.Color(0x041224),
            emissiveIntensity: isNight ? 0.62 : 0.15,
            roughness: 0.24,
            metalness: 0.45,
            fog: false
          })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(0, -1.85, 580);
    root.add(waterMesh);

    // Helper para adicionar muralha costeira + murete físico com colisor (incluindo flancos diagonais!)
    const addCoastalEdge = (ax, az, bx, bz, withCollider = true) => {
      const dx = bx - ax, dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 0.5) return;
      const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
      const yaw = Math.atan2(dx, dz);

      const seawall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.4, len + 0.8), quayStoneMat);
      seawall.position.set(mx, -2.2, mz);
      seawall.rotation.y = yaw;
      root.add(seawall);

      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.96, len + 0.4), parapetMat);
      parapet.position.set(mx, 0.48, mz);
      parapet.rotation.y = yaw;
      parapet.castShadow = true;
      parapet.receiveShadow = true;
      root.add(parapet);

      if (withCollider) {
        const hw = 0.65;
        const nx = (-dz / len) * hw, nz = (dx / len) * hw;
        const poly = [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]];
        const bi = polyCenterAndBounds(poly);
        colliders.push({ minX: bi.minX, maxX: bi.maxX, minZ: bi.minZ, maxZ: bi.maxZ, minY: 0, maxY: 4.0, poly });
      }
    };

    // 3. Grande Passadiço Ribeirinho (Trapézio exato do PDF sobre o Rio Tejo!)
    const boardwalkMat = L
      ? new THREE.MeshLambertMaterial({ map: boardwalkTex, color: 0xc8a97e })
      : new THREE.MeshStandardMaterial({ map: boardwalkTex, roughness: 0.88 });
    root.add(createFlatPolygonMesh(THREE, BOARDWALK_POLY, 0.02, boardwalkMat));

    // Muralha do Cais Sul (Z = 208.84 — metade do passadiço original!) com Cais das Colunas no centro (X ∈ [-12..+12])!
    addCoastalEdge(-406.30, 208.84, -12.0, 208.84, true);
    addCoastalEdge(12.0, 208.84, 330.90, 208.84, true);
    // Muralha submersa contínua sob o Cais das Colunas
    const colSeawall = new THREE.Mesh(new THREE.BoxGeometry(26.0, 4.4, 1.4), quayStoneMat);
    colSeawall.position.set(0, -2.2, 209.24);
    root.add(colSeawall);

    // Gradeamento em ferro forjado + 2 Colunas monumentais + escadaria de pedra do Cais das Colunas (X = -12..+12)
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.10, 0.12), railIronMat);
    topRail.position.set(0, 1.06, 208.84); root.add(topRail);
    const midRail = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.07, 0.09), railIronMat);
    midRail.position.set(0, 0.58, 208.84); root.add(midRail);
    const railBarGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.06, 6);
    for (let rx = -11.0; rx <= 11.0; rx += 1.0) {
      const bar = new THREE.Mesh(railBarGeo, railIronMat);
      bar.position.set(rx, 0.53, 208.84);
      root.add(bar);
    }
    colliders.push({ minX: -12.4, maxX: 12.4, minZ: 208.14, maxZ: 210.24, minY: 0, maxY: 4.0 });
    // 2 Colunas clássicas do Cais das Colunas + 5 degraus a descer para o Rio Tejo!
    const colGeo = new THREE.CylinderGeometry(0.50, 0.58, 4.6, 12);
    const colCapGeo = new THREE.BoxGeometry(1.45, 0.36, 1.45);
    [-11.8, 11.8].forEach(cx => {
      const col = new THREE.Mesh(colGeo, parapetMat); col.position.set(cx, 2.3, 209.44); col.castShadow = true; col.receiveShadow = true; root.add(col);
      const cap = new THREE.Mesh(colCapGeo, parapetMat); cap.position.set(cx, 4.72, 209.44); cap.castShadow = true; root.add(cap);
    });
    for (let st = 0; st < 5; st++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.42, 1.1), quayStoneMat);
      step.position.set(0, -0.18 - st * 0.40, 209.84 + st * 1.0);
      root.add(step);
    }

    // Cabeços de amarração em ferro fundido + bancos ribeirinhos ao longo do Cais (Z = 207.34 / 203.04)
    const moorGeo = new THREE.CylinderGeometry(0.24, 0.30, 0.62, 8);
    const moorCapGeo = new THREE.CylinderGeometry(0.32, 0.25, 0.14, 8);
    for (let mx = -360; mx <= 300; mx += 60) {
      if (Math.abs(mx) < 18) continue;
      const b1 = new THREE.Mesh(moorGeo, railIronMat); b1.position.set(mx, 0.32, 207.34); b1.castShadow = true; root.add(b1);
      const b2 = new THREE.Mesh(moorCapGeo, railIronMat); b2.position.set(mx, 0.66, 207.34); b2.castShadow = true; root.add(b2);
    }
    const benchSeatGeo = new THREE.BoxGeometry(2.4, 0.10, 0.56);
    const benchBackGeo = new THREE.BoxGeometry(2.4, 0.46, 0.08);
    const benchLegGeo = new THREE.BoxGeometry(0.10, 0.48, 0.52);
    [-300, -220, -140, -70, -30, 30, 70, 140, 220, 280].forEach(bx => {
      const bg = new THREE.Group();
      bg.position.set(bx, 0.04, 203.04);
      const seat = new THREE.Mesh(benchSeatGeo, benchWoodMat); seat.position.y = 0.48; seat.castShadow = true; seat.receiveShadow = true; bg.add(seat);
      const back = new THREE.Mesh(benchBackGeo, benchWoodMat); back.position.set(0, 0.74, -0.24); back.rotation.x = -0.15; back.castShadow = true; bg.add(back);
      [-0.95, 0.95].forEach(lx => { const lg = new THREE.Mesh(benchLegGeo, railIronMat); lg.position.set(lx, 0.24, 0); lg.castShadow = true; bg.add(lg); });
      root.add(bg);
    });

    // Flancos costeiros diagonais do Passadiço + fecho costeiro Oeste/Este da Península sobre o Tejo!
    addCoastalEdge(-372.6, 130.0, -406.30, 208.84, true); // Flanco Oeste Passadiço
    addCoastalEdge(266.8,  130.0,  330.90, 208.84, true); // Flanco Este Passadiço
    addCoastalEdge(-496.0, 130.3, -372.6, 130.3, true);  // Fecho Sul-Oeste
    addCoastalEdge(266.8,  130.3,  396.0, 130.3, true);  // Fecho Sul-Este
    addCoastalEdge(-496.0, -302.0, -496.0, 130.3, true); // Orla costeira Poente da Península
    addCoastalEdge(396.0,   58.0,  396.0, 130.3, true); // Orla costeira Sudeste (termina antes da mata NE!)

    // 4. Fecho Urbano da Encosta Norte (abre-se a Este no Vale & Mata Nordeste!)
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(716, 5.2, 1.8), northWallMat);
    northWall.position.set(-140.0, 2.6, -302.0);
    root.add(northWall);
    colliders.push({ minX: -500, maxX: 218, minZ: -308.0, maxZ: -300.6, minY: 0, maxY: 6.0 });

    const northHill = new THREE.Mesh(
      new THREE.BoxGeometry(740, 54, 120),
      new THREE.MeshStandardMaterial({ color: isNight ? 0x1b2029 : 0x3b443b, roughness: 0.96, fog: false })
    );
    northHill.position.set(-220, 22, -372);
    northHill.rotation.x = 0.16;
    root.add(northHill);

    // 5. CACILHEIRO LARANJA ILUMINADO NO RIO TEJO (desliza suavemente em frente ao Cais!)
    const cacilheiroGroup = new THREE.Group();
    cacilheiroGroup.name = "Cacilheiro_Tejo";
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xd96b1f, roughness: 0.52, metalness: 0.22, fog: false });
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0xe8ebf0, roughness: 0.45, fog: false });
    const winGlow = new THREE.MeshBasicMaterial({ color: 0xffe09e, fog: false });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(30.0, 2.8, 8.8), hullMat); hull.position.y = 0.8; cacilheiroGroup.add(hull);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(21.0, 3.0, 7.2), cabinMat); cabin.position.y = 3.6; cacilheiroGroup.add(cabin);
    const wheelh = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.1, 5.4), cabinMat); wheelh.position.set(0, 6.0, 0); cacilheiroGroup.add(wheelh);
    [-3.66, 3.66].forEach(wz => {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(18.0, 1.05), winGlow);
      strip.position.set(0, 3.7, wz);
      if (wz < 0) strip.rotation.y = Math.PI;
      cacilheiroGroup.add(strip);
    });
    const navG = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e, fog: false }));
    navG.position.set(14.5, 2.8, 4.1); cacilheiroGroup.add(navG);
    const navR = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444, fog: false }));
    navR.position.set(14.5, 2.8, -4.1); cacilheiroGroup.add(navR);
    cacilheiroGroup.position.set(-140, -1.7, 315);
    root.add(cacilheiroGroup);

    // 6. PONTE 25 DE ABRIL COMPLETA — TEXTURAS PS2 CLÁSSICAS (aço rebitado + treliça «X» + betão + asfalto!)
    const bridgeRed = L
      ? L.mat("ps2_bridge_steel", { color: 0xb8382c, repX: 96, repY: 1, emissive: isNight ? 0x3a0d0a : 0x000000, emissiveIntensity: isNight ? 0.42 : 0.0, fog: false })
      : new THREE.MeshStandardMaterial({
          color: 0x992820,
          emissive: isNight ? new THREE.Color(0x3a0d0a) : new THREE.Color(0x000000),
          emissiveIntensity: isNight ? 0.45 : 0.0,
          metalness: 0.48,
          roughness: 0.46,
          fog: false
        });
    const bridgeTowerMat = L
      ? L.mat("ps2_bridge_steel", { color: 0xbd3a2d, repX: 1.5, repY: 18, emissive: isNight ? 0x3a0d0a : 0x000000, emissiveIntensity: isNight ? 0.42 : 0.0, fog: false })
      : bridgeRed;
    const bridgeBarMat = L
      ? L.mat("ps2_bridge_steel", { color: 0xad3327, repX: 4, repY: 1, emissive: isNight ? 0x350c09 : 0x000000, emissiveIntensity: isNight ? 0.40 : 0.0, fog: false })
      : bridgeRed;
    const bridgeCableMat = L
      ? L.mat("ps2_metal_painted", { color: 0xa62e24, repX: 1, repY: 6, emissive: isNight ? 0x320a08 : 0x000000, emissiveIntensity: isNight ? 0.38 : 0.0, fog: false })
      : bridgeRed;
    const bridgeTrussMat = L
      ? L.mat("ps2_bridge_truss", { color: 0x9c281f, repX: 115, repY: 1, emissive: isNight ? 0x2a0907 : 0x000000, emissiveIntensity: isNight ? 0.35 : 0.0, fog: false })
      : new THREE.MeshStandardMaterial({
          color: 0x6f1c16,
          emissive: isNight ? new THREE.Color(0x280806) : new THREE.Color(0x000000),
          emissiveIntensity: isNight ? 0.35 : 0.0,
          metalness: 0.55,
          roughness: 0.52,
          fog: false
        });
    const brPierMat = L
      ? L.mat("ps2_concrete_weathered", { color: 0x91969e, repX: 2, repY: 5, fog: false })
      : new THREE.MeshStandardMaterial({ color: 0x6c7078, roughness: 0.90, fog: false });
    const brDeckRoadMat = L
      ? L.mat("ps2_asphalt_worn", { color: 0x565a62, repX: 2, repY: 110, fog: false, ground: true })
      : null;
    const brLightMat = new THREE.MeshBasicMaterial({ color: 0xffd280, fog: false });
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2233, fog: false });

    // Linha contínua exata: Norte (-485, -390) -> Sul Almada (-240, +940) | Centro (-362.5, +275.0), comprimento 1360 m!
    const brGroup = new THREE.Group();
    brGroup.name = "Ponte_25_de_Abril";
    brGroup.position.set(-362.5, 0, 275.0);
    brGroup.rotation.y = Math.atan2(245.0, 1330.0); // +0.18218 rad (+10.44°)

    const deckLen = 1360;
    const deckY = 34.0;
    // Tabuleiro principal superior (rodoviário) + viga metálica inferior (ferroviária) + guardas laterais
    const deck = new THREE.Mesh(new THREE.BoxGeometry(16.0, 2.2, deckLen), bridgeRed);
    deck.position.set(0, deckY + 1.1, 0);
    brGroup.add(deck);
    if (brDeckRoadMat) {
      const deckRoad = new THREE.Mesh(new THREE.PlaneGeometry(15.2, deckLen), brDeckRoadMat);
      deckRoad.rotation.x = -Math.PI / 2;
      deckRoad.position.set(0, deckY + 2.24, 0);
      brGroup.add(deckRoad);
    }
    const trussDeck = new THREE.Mesh(new THREE.BoxGeometry(14.2, 3.8, deckLen), bridgeTrussMat);
    trussDeck.position.set(0, deckY - 1.9, 0);
    brGroup.add(trussDeck);
    [-7.8, 7.8].forEach(gx => {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.3, deckLen), bridgeRed);
      guard.position.set(gx, deckY + 2.6, 0);
      brGroup.add(guard);
    });

    // Luzes de sódio ao longo de TODO o tabuleiro (da Margem Sul sobre o Tejo e sobre os prédios até ao Norte!)
    const deckLightGeo = new THREE.BoxGeometry(1.1, 0.9, 2.8);
    for (let lz = -650; lz <= 650; lz += 32) {
      const lm = new THREE.Mesh(deckLightGeo, brLightMat);
      lm.position.set(0, deckY + 3.4, lz);
      brGroup.add(lm);
    }

    // 2 Torres Monumentais Vermelhas sobre o Rio Tejo (local Z = +168 [Norte] e +473 [Sul], 124 m de altura!)
    const tNorthZ = 168.0;
    const tSouthZ = 473.0;
    const towerMidZ = (tNorthZ + tSouthZ) * 0.5;
    const towerHalfSpan = (tSouthZ - tNorthZ) * 0.5;
    const towerTopY = 124.0;
    [tNorthZ, tSouthZ].forEach(tz => {
      [-9.2, 9.2].forEach(tx => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(3.5, towerTopY + 8, 3.8), bridgeTowerMat);
        leg.position.set(tx, (towerTopY - 6) * 0.5, tz);
        brGroup.add(leg);
        const bc = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 8), beaconMat);
        bc.position.set(tx, towerTopY + 2.2, tz);
        brGroup.add(bc);
      });
      [54, 86, 118].forEach(ty => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(21.4, 3.2, 2.8), bridgeBarMat);
        bar.position.set(0, ty, tz);
        brGroup.add(bar);
      });
      const pier = new THREE.Mesh(new THREE.BoxGeometry(28.0, 14.0, 14.0), brPierMat);
      pier.position.set(0, -1.5, tz);
      brGroup.add(pier);
    });

    // Cabos parabólicos de suspensão + pendurais verticais no vão sobre o Tejo (local Z = +46 .. +670!)
    const anchorNorthZ = 46.0;  // Amarração Norte junto ao bordo do Rio Tejo (antes do Viaduto de Alcântara)
    const anchorSouthZ = 670.0; // Amarração Sul na encosta de Almada
    const cableY = (z) => {
      if (z < tNorthZ) {
        const t = Math.max(0, Math.min(1, (z - anchorNorthZ) / (tNorthZ - anchorNorthZ)));
        return deckY + 2.5 + (towerTopY - deckY - 4.5) * Math.pow(t, 1.45);
      }
      if (z > tSouthZ) {
        const t = Math.max(0, Math.min(1, (anchorSouthZ - z) / (anchorSouthZ - tSouthZ)));
        return deckY + 2.5 + (towerTopY - deckY - 4.5) * Math.pow(t, 1.45);
      }
      const norm = (z - towerMidZ) / towerHalfSpan;
      return (deckY + 12.0) + (towerTopY - deckY - 14.0) * (norm * norm);
    };
    const addBridgeBeam = (ax, ay, az, bx, by, bz, r) => {
      const vA = new THREE.Vector3(ax, ay, az), vB = new THREE.Vector3(bx, by, bz);
      const len = vA.distanceTo(vB);
      if (len < 0.2) return;
      const m = new THREE.Mesh(new THREE.BoxGeometry(r, r, len), bridgeCableMat);
      m.position.copy(vA).add(vB).multiplyScalar(0.5);
      m.lookAt(vB);
      brGroup.add(m);
    };
    for (const side of [-9.0, 9.0]) {
      for (let z = anchorNorthZ; z < anchorSouthZ; z += 22) {
        const zN = Math.min(anchorSouthZ, z + 22);
        addBridgeBeam(side, cableY(z), z, side, cableY(zN), zN, 1.05);
        const cy = cableY(z);
        const drop = cy - deckY;
        if (drop > 2.2 && Math.abs(z - tNorthZ) > 9 && Math.abs(z - tSouthZ) > 9) {
          const susp = new THREE.Mesh(new THREE.BoxGeometry(0.32, drop, 0.32), bridgeCableMat);
          susp.position.set(side, deckY + drop * 0.5, z);
          brGroup.add(susp);
        }
      }
    }

    // Pilares monumentais de betão do Viaduto Norte (estilo Alcântara — auditados 100% fora das estradas!)
    // + Encontros de betão nas encostas Sul (Almada) e Norte (Lisboa) para a ponte parecer 100% completa!
    const anchorBlockN = new THREE.Mesh(new THREE.BoxGeometry(22.0, 38.0, 14.0), brPierMat);
    anchorBlockN.position.set(0, 16.0, anchorNorthZ);
    brGroup.add(anchorBlockN);

    const viaductPierZs = [-149.0, -244.0, -356.0, -447.0, -549.0, -641.0];
    viaductPierZs.forEach(pz => {
      [-5.6, 5.6].forEach(px => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(2.6, deckY - 1.5, 4.2), brPierMat);
        col.position.set(px, (deckY - 1.5) * 0.5 - 1.0, pz);
        brGroup.add(col);
      });
      const capBeam = new THREE.Mesh(new THREE.BoxGeometry(16.2, 2.8, 4.6), brPierMat);
      capBeam.position.set(0, deckY - 3.6, pz);
      brGroup.add(capBeam);
    });

    // Encontros maciços de betão nas extremidades Norte (-676) e Sul (+676) embutidos nas encostas!
    [-676.0, 676.0].forEach(az => {
      const abut = new THREE.Mesh(new THREE.BoxGeometry(24.0, 42.0, 18.0), brPierMat);
      abut.position.set(0, 18.0, az);
      brGroup.add(abut);
    });
    root.add(brGroup);

    // 7. MARGEM SUL (ALMADA) + COLINA & CRISTO REI ILUMINADO EM FRENTE AO CAIS!
    const almadaMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0x18211c : 0x2f4332,
      roughness: 0.96,
      fog: false
    });
    const crMat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd0,
      emissive: new THREE.Color(isNight ? 0xffe4b3 : 0x302818),
      emissiveIntensity: isNight ? 0.52 : 0.10,
      roughness: 0.65,
      fog: false
    });

    // Encosta contínua da Margem Sul ao fundo do estuário (recebe a Ponte 25 de Abril a Sul!) + luzinhas de Almada
    const southBank = new THREE.Mesh(new THREE.BoxGeometry(2400, 56, 180), almadaMat);
    southBank.position.set(0, 22, 920);
    root.add(southBank);
    const almadaDotGeo = new THREE.BoxGeometry(2.6, 1.6, 1.6);
    for (let ax = -760; ax <= 760; ax += 38) {
      const dot = new THREE.Mesh(almadaDotGeo, brLightMat);
      dot.position.set(ax, 3.5 + ((Math.abs(ax) * 7) % 14), 838);
      root.add(dot);
    }

    // Colina de Almada & Santuário Monumental do Cristo Rei (visível da Av. Sul e do Passadiço!)
    const crGroup = new THREE.Group();
    crGroup.name = "Cristo_Rei_Almada";
    crGroup.position.set(110, 0, 785);
    const hill = new THREE.Mesh(new THREE.ConeGeometry(210, 62, 12), almadaMat);
    hill.position.y = 26; crGroup.add(hill);
    // Pedestal monumental de 4 pilares inclinados/retos + arco superior
    [[-6.0, -6.0], [6.0, -6.0], [-6.0, 6.0], [6.0, 6.0]].forEach(([cx, cz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(3.6, 58, 3.6), crMat);
      leg.position.set(cx, 74, cz);
      crGroup.add(leg);
    });
    const archCross = new THREE.Mesh(new THREE.BoxGeometry(15.6, 4.2, 15.6), crMat);
    archCross.position.y = 104; crGroup.add(archCross);
    const plat = new THREE.Mesh(new THREE.BoxGeometry(18.5, 4.5, 18.5), crMat);
    plat.position.y = 107; crGroup.add(plat);
    // Estátua do Cristo Rei com braços abertos voltada para Lisboa (-Z)!
    const body = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.8, 28, 10), crMat);
    body.position.y = 123; crGroup.add(body);
    const arms = new THREE.Mesh(new THREE.BoxGeometry(29.0, 3.2, 2.8), crMat);
    arms.position.y = 131; crGroup.add(arms);
    const head = new THREE.Mesh(new THREE.SphereGeometry(2.9, 10, 10), crMat);
    head.position.y = 139; crGroup.add(head);
    root.add(crGroup);

    const updateWaterfront = (elapsed) => {
      const t = elapsed || 0;
      const pulse = (Math.sin(t * 2.8) > 0.15) ? 0xff2233 : 0x4a0b10;
      beaconMat.color.setHex(pulse);
      if (waterTex) {
        waterTex.offset.x = (t * 0.008) % 1;
        waterTex.offset.y = (t * 0.005) % 1;
      }
      const cx = Math.sin(t * 0.032) * 320;
      cacilheiroGroup.position.x = cx;
      cacilheiroGroup.position.y = -1.70 + Math.sin(t * 1.5) * 0.10;
      cacilheiroGroup.rotation.y = Math.cos(t * 0.032) >= 0 ? 0 : Math.PI;
    };

    return { waterMesh, updateWaterfront };
  }

  // ============================================================================
  // 5 ROULOTTES DISTINTAS DE COMIDA & BEBIDA NO PASSADIÇO (3 BEBIDA + 2 COMIDA!)
  // ============================================================================
  const ROULOTTE_STYLES = {
    drink_imperial: {
      category: "bebida",
      sign: "IMPERIAL · CERVEJA ARTESANAL",
      signBg: "#451a03",
      signFg: "#fbbf24",
      upperHex: 0xf5efe0,
      lowerHex: 0xb45309,
      trimHex: 0xd97706,
      stripeA: "#b45309",
      stripeB: "#fef3c7",
      counterHex: 0x784822,
      glowHex: 0xffc864,
      seatKind: "barrels"
    },
    drink_cocktail: {
      category: "bebida",
      sign: "CAIPIRINHAS · MOJITOS · SANGRIA",
      signBg: "#064e3b",
      signFg: "#6ee7b7",
      upperHex: 0x06b6d4,
      lowerHex: 0x0f766e,
      trimHex: 0xa3e635,
      stripeA: "#059669",
      stripeB: "#ffffff",
      counterHex: 0x8d6334,
      glowHex: 0x67e8f9,
      seatKind: "stools"
    },
    drink_gin: {
      category: "bebida",
      sign: "GIN TÓNICO · VINHO DO TEJO",
      signBg: "#0f172a",
      signFg: "#f59e0b",
      upperHex: 0x1e293b,
      lowerHex: 0xb87333,
      trimHex: 0xd4944e,
      stripeA: "#1e293b",
      stripeB: "#e2e8f0",
      counterHex: 0x3b2618,
      glowHex: 0xfbbf24,
      seatKind: "wine_barrels"
    },
    food_bifanas: {
      category: "comida",
      sign: "BIFANAS · PREGOS · CACHORROS",
      signBg: "#7f1d1d",
      signFg: "#fde047",
      upperHex: 0xf8fafc,
      lowerHex: 0xb91c1c,
      trimHex: 0xdc2626,
      stripeA: "#dc2626",
      stripeB: "#ffffff",
      counterHex: 0x94a3b8,
      glowHex: 0xffe4a8,
      seatKind: "picnic"
    },
    food_petiscos: {
      category: "comida",
      sign: "PETISCOS · BURGERS · FARTURAS",
      signBg: "#18181b",
      signFg: "#facc15",
      upperHex: 0xeab308,
      lowerHex: 0x1f2937,
      trimHex: 0xfacc15,
      stripeA: "#ca8a04",
      stripeB: "#18181b",
      counterHex: 0x6b4423,
      glowHex: 0xfde047,
      seatKind: "crates"
    }
  };

  function makeAwningStripeTexture(THREE, colA, colB) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 64;
    const ctx = c.getContext("2d");
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = (i % 2 === 0) ? colA : colB;
      ctx.fillRect(i * 16, 0, 16, 64);
    }
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.fillRect(0, 56, 128, 8);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(3, 1);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeDeckWoodTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#6c523b";
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) {
      ctx.fillStyle = (y % 32 === 0) ? "#755a41" : "#654c36";
      ctx.fillRect(0, y + 1, 128, 14);
      ctx.fillStyle = "#413022";
      ctx.fillRect(0, y, 128, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 4);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createBoardwalkRoulotteSystem(THREE, root, colliders, isNight) {
    const deckMat = new THREE.MeshStandardMaterial({ map: makeDeckWoodTexture(THREE), roughness: 0.90 });
    const curbBlueMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.72 });
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.65, metalness: 0.55 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.92 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.75 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.25, metalness: 0.85 });
    const darkIntMat = new THREE.MeshStandardMaterial({ color: 0x17181d, roughness: 0.92 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c502c, roughness: 0.84 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.35, metalness: 0.72 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a024, roughness: 0.30, metalness: 0.80 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: isNight ? 0xffe49e : 0xfef3c7 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.8 });

    // Geometrias partilhadas para manter 60–144 FPS
    const upperHullGeo = new THREE.BoxGeometry(10.6, 1.55, 3.36);
    const lowerSkirtGeo = new THREE.BoxGeometry(10.7, 1.15, 3.44);
    const roofCapGeo = new THREE.BoxGeometry(10.9, 0.22, 3.56);
    const windowAlcoveGeo = new THREE.BoxGeometry(5.8, 1.15, 0.45);
    const counterGeo = new THREE.BoxGeometry(6.1, 0.14, 0.62);
    const lightStripGeo = new THREE.BoxGeometry(5.6, 0.08, 0.12);
    const hatchGeo = new THREE.BoxGeometry(5.85, 1.24, 0.07);
    const strutGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.12, 6);
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14);
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.30, 10);
    const fenderGeo = new THREE.BoxGeometry(1.08, 0.20, 0.36);
    const hitchBeamGeo = new THREE.BoxGeometry(1.55, 0.10, 0.10);
    const hitchLegGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.45, 6);
    const fasciaBoardGeo = new THREE.BoxGeometry(5.6, 0.95, 0.16);
    const fasciaFaceGeo = new THREE.PlaneGeometry(5.48, 0.86);

    const barrelGeo = new THREE.CylinderGeometry(0.36, 0.34, 1.02, 12);
    const tabletopGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.06, 12);
    const stoolSeatGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.07, 10);
    const stoolLegGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.72, 6);
    const picnicTopGeo = new THREE.BoxGeometry(2.1, 0.08, 0.92);
    const picnicBenchGeo = new THREE.BoxGeometry(2.1, 0.06, 0.34);
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.075, 3.85, 8);
    const bulbGeo = new THREE.SphereGeometry(0.085, 6, 6);

    const styleMatCache = new Map();
    const getStyleMats = (styleKey) => {
      if (styleMatCache.has(styleKey)) return styleMatCache.get(styleKey);
      const st = ROULOTTE_STYLES[styleKey] || ROULOTTE_STYLES.drink_imperial;
      const signTex = makeSignTexture(THREE, st.sign, st.signBg, st.signFg);
      const awningTex = makeAwningStripeTexture(THREE, st.stripeA, st.stripeB);
      const mats = {
        st,
        upperMat: new THREE.MeshStandardMaterial({ color: st.upperHex, roughness: 0.48 }),
        lowerMat: new THREE.MeshStandardMaterial({ color: st.lowerHex, roughness: 0.56 }),
        trimMat: new THREE.MeshStandardMaterial({ color: st.trimHex, roughness: 0.38, metalness: 0.35 }),
        counterMat: new THREE.MeshStandardMaterial({ color: st.counterHex, roughness: 0.65 }),
        awningMat: new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.72 }),
        glowMat: new THREE.MeshBasicMaterial({ color: st.glowHex }),
        signMat: new THREE.MeshStandardMaterial({
          map: signTex,
          roughness: 0.4,
          emissive: new THREE.Color(st.signBg),
          emissiveMap: signTex,
          emissiveIntensity: isNight ? 0.85 : 0.28
        })
      };
      styleMatCache.set(styleKey, mats);
      return mats;
    };

    const spawnPropBarrels = (parent, x, z, isCopper) => {
      const b = new THREE.Mesh(barrelGeo, woodMat); b.position.set(x, 0.51, z); parent.add(b);
      const top = new THREE.Mesh(tabletopGeo, isCopper ? copperMat : woodMat); top.position.set(x, 1.04, z); parent.add(top);
    };

    const spawnPropPicnic = (parent, x, z, umbrellaMat) => {
      const top = new THREE.Mesh(picnicTopGeo, woodMat); top.position.set(x, 0.76, z); parent.add(top);
      [-0.68, 0.68].forEach(dz => {
        const b = new THREE.Mesh(picnicBenchGeo, woodMat); b.position.set(x, 0.44, z + dz); parent.add(b);
      });
      [-0.78, 0.78].forEach(lx => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.74, 1.56), chassisMat);
        leg.position.set(x + lx, 0.37, z);
        parent.add(leg);
      });
      if (umbrellaMat) {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.55, 6), chromeMat);
        mast.position.set(x, 1.32, z); parent.add(mast);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.58, 8), umbrellaMat);
        cone.position.set(x, 2.65, z); parent.add(cone);
      }
    };

    const spawnRoulotte = (styleKey, rx, rz, rotY) => {
      const m = getStyleMats(styleKey);
      const st = m.st;
      const g = new THREE.Group();
      g.name = `Roulotte_${styleKey}`;
      g.position.set(rx, 0.06, rz);
      g.rotation.y = rotY;

      // Chassis e suspensão
      const base = new THREE.Mesh(lowerSkirtGeo, m.lowerMat); base.position.y = 0.99; base.castShadow = true; g.add(base);
      const upper = new THREE.Mesh(upperHullGeo, m.upperMat); upper.position.y = 2.34; upper.castShadow = true; g.add(upper);
      const roof = new THREE.Mesh(roofCapGeo, m.trimMat); roof.position.y = 3.22; g.add(roof);

      // Rodas + guarda-lamas em ambos os lados
      [-0.75, 0.75].forEach(wx => {
        [-1.70, 1.70].forEach(wz => {
          const wh = new THREE.Mesh(wheelGeo, tireMat);
          wh.rotation.x = Math.PI * 0.5;
          wh.position.set(wx, 0.42, wz);
          g.add(wh);
          const rm = new THREE.Mesh(rimGeo, rimMat);
          rm.rotation.x = Math.PI * 0.5;
          rm.position.set(wx, 0.42, wz);
          g.add(rm);
        });
      });
      [-1.70, 1.70].forEach(wz => {
        const fd = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.16, 0.34), chassisMat);
        fd.position.set(0, 0.86, wz); g.add(fd);
      });

      // Lança / engate de reboque à frente (+X)
      const beamL = new THREE.Mesh(hitchBeamGeo, chassisMat);
      beamL.position.set(5.92, 0.46, -0.32); beamL.rotation.y = 0.24; g.add(beamL);
      const beamR = new THREE.Mesh(hitchBeamGeo, chassisMat);
      beamR.position.set(5.92, 0.46, 0.32); beamR.rotation.y = -0.24; g.add(beamR);
      const jLeg = new THREE.Mesh(hitchLegGeo, chromeMat);
      jLeg.position.set(6.48, 0.24, 0); g.add(jLeg);

      // Nicho escuro da janela de atendimento (voltado a +Z) + balcão exterior + luz quente
      const alcove = new THREE.Mesh(windowAlcoveGeo, darkIntMat);
      alcove.position.set(0, 1.88, 1.54); g.add(alcove);
      const counter = new THREE.Mesh(counterGeo, m.counterMat);
      counter.position.set(0, 1.24, 1.84); g.add(counter);
      const strip = new THREE.Mesh(lightStripGeo, m.glowMat);
      strip.position.set(0, 2.48, 1.62); g.add(strip);

      // Toldo / tampa articulada listrada aberta para +Z (~54°) com 2 hastes de suporte
      const hatchPivot = new THREE.Group();
      hatchPivot.position.set(0, 2.54, 1.72);
      hatchPivot.rotation.x = -0.96;
      const hatchMesh = new THREE.Mesh(hatchGeo, m.awningMat);
      hatchMesh.position.set(0, -0.62, 0);
      hatchPivot.add(hatchMesh);
      g.add(hatchPivot);
      [-2.75, 2.75].forEach(sx => {
        const strut = new THREE.Mesh(strutGeo, chromeMat);
        strut.position.set(sx, 1.98, 2.15);
        strut.rotation.x = 0.65;
        g.add(strut);
      });

      // Letreiro luminoso no tejadilho (legível pelo lado de atendimento +Z e verso escuro)
      const fascia = new THREE.Mesh(fasciaBoardGeo, chassisMat);
      fascia.position.set(0, 3.78, 1.25); g.add(fascia);
      const faceF = new THREE.Mesh(fasciaFaceGeo, m.signMat);
      faceF.position.set(0, 3.78, 1.34); g.add(faceF);
      const faceB = new THREE.Mesh(fasciaFaceGeo, m.signMat);
      faceB.position.set(0, 3.78, 1.16); faceB.rotation.y = Math.PI; g.add(faceB);

      // Pormenores exclusivos de cada um dos 5 arquétipos (3 Bebida + 2 Comida)
      if (styleKey === "drink_imperial") {
        // 3 torneiras de cerveja douradas ao balcão + 2 barris metálicos ao lado da lança + barris de madeira fora
        [-0.7, 0, 0.7].forEach(tx => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.44, 8), brassMat);
          col.position.set(tx, 1.50, 1.84); g.add(col);
          const spout = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.14), brassMat);
          spout.position.set(tx, 1.66, 1.90); g.add(spout);
        });
        [5.6, 6.2].forEach(kx => {
          const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.64, 10), chromeMat);
          keg.position.set(kx, 0.34, 1.35); g.add(keg);
        });
        spawnPropBarrels(g, -2.5, 3.75, false);
        spawnPropBarrels(g, 2.5, 3.75, false);
      } else if (styleKey === "drink_cocktail") {
        // 6 garrafas coloridas + balde de gelo prateado + bancos altos coloridos
        const botCols = [0x22c55e, 0xfacc15, 0xef4444, 0xf97316, 0x38bdf8, 0xa855f7];
        botCols.forEach((hex, idx) => {
          const bm = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.25 });
          const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.28, 7), bm);
          bt.position.set(-1.5 + idx * 0.35, 1.44, 1.80);
          g.add(bt);
        });
        const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.26, 10), chromeMat);
        bucket.position.set(1.45, 1.44, 1.85); g.add(bucket);
        [-2.0, 0, 2.0].forEach(sx => {
          const stSeat = new THREE.Mesh(stoolSeatGeo, m.upperMat); stSeat.position.set(sx, 0.74, 2.75); g.add(stSeat);
          const stLeg = new THREE.Mesh(stoolLegGeo, chromeMat); stLeg.position.set(sx, 0.36, 2.75); g.add(stLeg);
        });
      } else if (styleKey === "drink_gin") {
        // Prateleira traseira iluminada âmbar + friso em cobre + cavalete de giz + mesas barril com tampo cobre
        const rack = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.10, 0.25), brassMat);
        rack.position.set(0, 1.72, 1.44); g.add(rack);
        for (let bi = 0; bi < 7; bi++) {
          const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.30, 7), copperMat);
          bt.position.set(-1.8 + bi * 0.60, 1.92, 1.44); g.add(bt);
        }
        const easel = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.10), darkIntMat);
        easel.position.set(-4.1, 0.60, 2.45); easel.rotation.y = 0.35; easel.rotation.x = -0.15; g.add(easel);
        spawnPropBarrels(g, -2.2, 3.85, true);
        spawnPropBarrels(g, 2.2, 3.85, true);
      } else if (styleKey === "food_bifanas") {
        // Chaminé cromada de exaustor no teto + chapa quente + dispensadores ketchup/mostarda + mesas picnic
        const hood = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.34, 0.85), chromeMat);
        hood.position.set(-1.2, 3.48, -0.35); g.add(hood);
        const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 1.25, 10), chromeMat);
        chim.position.set(-1.2, 4.15, -0.35); g.add(chim);
        const grill = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.42), chassisMat);
        grill.position.set(-0.9, 1.36, 1.82); g.add(grill);
        const redBot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 6), m.lowerMat);
        redBot.position.set(1.3, 1.42, 1.86); g.add(redBot);
        const yelBot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
        yelBot.position.set(1.5, 1.42, 1.86); g.add(yelBot);
        spawnPropPicnic(g, -2.2, 4.1, m.awningMat);
        spawnPropPicnic(g, 2.2, 4.1, m.awningMat);
      } else {
        // food_petiscos: 2 chaminés duplas no tejadilho + vitrina aquecida + caixotes madeira + mesa sombreada
        [-1.8, 1.2].forEach(vx => {
          const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.88, 10), chromeMat);
          stack.position.set(vx, 3.74, -0.2); g.add(stack);
        });
        const vitrine = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.48, 0.40), m.glowMat);
        vitrine.position.set(-1.1, 1.54, 1.84); g.add(vitrine);
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.85), woodMat);
        crate.position.set(5.7, 0.36, -1.25); g.add(crate);
        spawnPropPicnic(g, 0, 4.1, m.awningMat);
      }

      root.add(g);
      colliders.push({
        minX: rx - 5.45, maxX: rx + 5.45,
        minZ: rz - 1.80, maxZ: rz + 1.80,
        minY: 0, maxY: 3.6
      });
    };

    const roulotteCounters = [];

    const addZone = (b, info) => {
      // Plataforma de madeira sobre o passadiço com rebordo azul costeiro (caminhável sem colisor gigante!)
      root.add(createExtrudedPolygonMesh(THREE, b.poly, 0.05, 0.02, deckMat));
      const cThick = 0.28, cH = 0.09, cY = 0.065;
      const edgeN = new THREE.Mesh(new THREE.BoxGeometry(info.w, cH, cThick), curbBlueMat);
      edgeN.position.set(info.cx, cY, info.minZ + cThick * 0.5); root.add(edgeN);
      const edgeS = new THREE.Mesh(new THREE.BoxGeometry(info.w, cH, cThick), curbBlueMat);
      edgeS.position.set(info.cx, cY, info.maxZ - cThick * 0.5); root.add(edgeS);
      const edgeW = new THREE.Mesh(new THREE.BoxGeometry(cThick, cH, info.d), curbBlueMat);
      edgeW.position.set(info.minX + cThick * 0.5, cY, info.cz); root.add(edgeW);
      const edgeE = new THREE.Mesh(new THREE.BoxGeometry(cThick, cH, info.d), curbBlueMat);
      edgeE.position.set(info.maxX - cThick * 0.5, cY, info.cz); root.add(edgeE);

      const pair = b.roulottes || ["drink_imperial", "food_bifanas"];
      spawnRoulotte(pair[0], info.cx - 13.5, info.cz - 2.4, Math.PI);
      spawnRoulotte(pair[1], info.cx + 13.5, info.cz + 2.4, 0);
      [
        { styleKey: pair[0], cx: info.cx - 13.5, cz: info.cz - 2.4, dirZ: -1, rotY: Math.PI },
        { styleKey: pair[1], cx: info.cx + 13.5, cz: info.cz + 2.4, dirZ: 1, rotY: 0 }
      ].forEach(entry => {
        const st = ROULOTTE_STYLES[entry.styleKey] || ROULOTTE_STYLES.drink_imperial;
        roulotteCounters.push({
          id: `${b.id}_${entry.styleKey}_${roulotteCounters.length + 1}`,
          zoneId: b.id,
          styleKey: entry.styleKey,
          category: st.category || "bebida",
          label: st.sign || "Roulotte Ribeirinha",
          cx: entry.cx,
          cz: entry.cz,
          dirZ: entry.dirZ,
          rotY: entry.rotY,
          serviceX: entry.cx,
          serviceZ: entry.cz + entry.dirZ * 2.45,
          staffX: entry.cx,
          staffZ: entry.cz + entry.dirZ * 1.15
        });
      });

      // Postes centrais com grinalda de lâmpadas quentes sobre o pátio entre as 2 roulottes
      [-7.2, 7.2].forEach(px => {
        const post = new THREE.Mesh(poleGeo, woodMat);
        post.position.set(info.cx + px, 1.95, info.cz);
        root.add(post);
      });
      const wire = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.03, 0.03), cableMat);
      wire.position.set(info.cx, 3.78, info.cz); root.add(wire);
      for (let bi = -5; bi <= 5; bi += 2) {
        const bl = new THREE.Mesh(bulbGeo, bulbMat);
        bl.position.set(info.cx + bi * 1.15, 3.68, info.cz);
        root.add(bl);
      }
      const midMat = getStyleMats(pair[0]).awningMat;
      spawnPropPicnic(root, info.cx - 2.6, info.cz, midMat);
      spawnPropPicnic(root, info.cx + 2.6, info.cz, null);
    };

    return { addZone, roulotteCounters };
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
    const boardwalkTex = (window.PS2TextureLib && window.PS2TextureLib.getTex("ps2_boardwalk_planks", 0.24, 0.24, { ground: true })) || makeCalcadaTexture(THREE, "#b89668");
    const yellowPedTex = (window.PS2TextureLib && window.PS2TextureLib.getTex("calcada", 0.24, 0.24, { ground: true })) || makeCalcadaTexture(THREE, "#c7b670");
    const pinkTex = (window.PS2TextureLib && window.PS2TextureLib.getTex("pink_paving", 0.24, 0.24, { ground: true })) || makeCalcadaTexture(THREE, "#cc4b89");

    const facadeMatCache = new Map();
    const getFacadeMat = (hex, hasGarage, variant = 0) => {
      const vMode = ((variant % 4) + 4) % 4;
      const key = `${hex}_${hasGarage ? 1 : 0}_${isNight ? 1 : 0}_${vMode}`;
      if (facadeMatCache.has(key)) return facadeMatCache.get(key);
      const tex = makeFacadeTexture(THREE, hex, hasGarage, isNight, vMode);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.80,
        emissive: isNight ? new THREE.Color(0x281e12) : new THREE.Color(0x000000),
        emissiveIntensity: isNight ? 0.25 : 0.0
      });
      facadeMatCache.set(key, mat);
      return mat;
    };

    // 1 & 2. Península cercada pelo Rio Tejo, Grande Passadiço, Barreira do Cais / Cais das Colunas,
    //        Cacilheiro animado, Ponte 25 de Abril e Cristo Rei na Margem Sul!
    const wf = buildPeninsulaAndTejoHorizon(THREE, root, colliders, boardwalkTex, isNight);
    const waterMesh = wf.waterMesh;
    const updateWaterfront = wf.updateWaterfront;

    // 2B. Começo da Mata & Vale Alto Arborizado a Nordeste (exatamente à frente das casas de Pátio NE!)
    buildNortheastForestValley(THREE, root, colliders, isNight);

    // 3. Passagens para Pedestres em Calçada (Amarelo — y = 0.026, por baixo da Pink Street e das estradas!)
    const pedMat = window.PS2TextureLib
      ? new THREE.MeshLambertMaterial({ map: yellowPedTex, color: 0xd6c484 })
      : new THREE.MeshStandardMaterial({ map: yellowPedTex, roughness: 0.86 });
    PED_STROKES.forEach(s => addStrokeRibbon(THREE, root, s, 0.026, pedMat));

    // 4. Estradas Principais para Carros (8.80m 2v + 2×1.85m pial = 12.50m; Av. Ribeira = 10.65m 4v + 1.85m pial = 12.50m!)
    const road2Mat = new THREE.MeshStandardMaterial({ map: makeMarkedRoadTexture(THREE, 2), roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const road4Mat = new THREE.MeshStandardMaterial({ map: makeMarkedRoadTexture(THREE, 4), roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const junctionMat = window.PS2TextureLib
      ? new THREE.MeshLambertMaterial({ map: asphaltTex, color: 0x5c606a, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
      : new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.90, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    ROAD_STROKES.forEach(s => addMarkedRoadRibbon(THREE, root, s, 0.052, road2Mat, road4Mat));
    // Tampas lisas de asfalto em todos os cruzamentos/curvas reais (raio 4.40m / 5.33m!)
    const jCapGeo = new THREE.CircleGeometry(4.40, 16);
    jCapGeo.rotateX(-Math.PI / 2);
    for (let ji = 0; ji < ROAD_JUNCTIONS.length; ji++) {
      const [jx, jz] = ROAD_JUNCTIONS[ji];
      const jc = new THREE.Mesh(jCapGeo, junctionMat);
      jc.position.set(jx, 0.062, jz);
      jc.receiveShadow = true;
      root.add(jc);
    }
    const jCap4Geo = new THREE.CircleGeometry(5.33, 16);
    jCap4Geo.rotateX(-Math.PI / 2);
    for (let ji = 0; ji < ROAD_JUNCTIONS_4LANE.length; ji++) {
      const [jx, jz] = ROAD_JUNCTIONS_4LANE[ji];
      const jc = new THREE.Mesh(jCap4Geo, junctionMat);
      jc.position.set(jx, 0.063, jz);
      jc.receiveShadow = true;
      root.add(jc);
    }

    // 5. PINK STREET para Pedestres (7.50m exatos de fachada a fachada = 3 carros lado a lado, y = 0.034 < estradas 0.042..0.058!)
    const pinkMat = window.PS2TextureLib
      ? new THREE.MeshLambertMaterial({
          map: pinkTex,
          color: 0xdc5c98,
          emissive: isNight ? new THREE.Color(0x3a0f24) : new THREE.Color(0x000000),
          emissiveIntensity: isNight ? 0.22 : 0
        })
      : new THREE.MeshStandardMaterial({
          map: pinkTex,
          roughness: 0.78,
          emissive: isNight ? new THREE.Color(0x3a0f24) : new THREE.Color(0x000000),
          emissiveIntensity: isNight ? 0.22 : 0
        });
    PINK_STROKES.forEach(s => addStrokeRibbon(THREE, root, s, 0.034, pinkMat));

    const umbColors = [0xffd23f, 0x38bdf8, 0xf472b6, 0x4ade80, 0xfb923c, 0xc084fc];
    const umbMats = umbColors.map(col => new THREE.MeshStandardMaterial({
      color: col,
      emissive: isNight ? new THREE.Color(col) : new THREE.Color(0x000000),
      emissiveIntensity: isNight ? 0.18 : 0,
      roughness: 0.6,
      side: THREE.DoubleSide
    }));
    const umbGeo = new THREE.ConeGeometry(1.15, 0.46, 8);
    for (let u = 0; u < 17; u++) {
      const ux = -48.0 + u * 14.5;
      const uz = -1.35 + (u % 2 === 0 ? -1.6 : 1.6);
      const um = new THREE.Mesh(umbGeo, umbMats[u % umbMats.length]);
      um.position.set(ux, 5.4 + (u % 3) * 0.22, uz);
      um.castShadow = true;
      root.add(um);
    }

    // Pinos físicos anti-carros auditados 100% fora de todas as estradas de carros (>= 6.3m dos eixos viários!)
    const bollardCoords = [];
    // 1. Entrada Oeste da Pink Street — rente ao bordo Este da Travessa do Corpo Santo + fecho Sul até h_50
    for (let wi = 0; wi <= 7; wi++) {
      const wt = wi / 7;
      bollardCoords.push([-62.5 + wt * 10.5, -4.6 + wt * 6.6]);
    }
    for (let bx = -50.8; bx <= -33.5; bx += 1.55) bollardCoords.push([bx, 2.1]);
    // 2 & 3. Travessa Pedonal C1 (X = 29.5..35.6, Norte Z = -4.8 e Sul Z = +2.1)
    for (let bx = 29.5; bx <= 35.6; bx += 1.50) {
      bollardCoords.push([bx, -4.8]);
      bollardCoords.push([bx,  2.1]);
    }
    // 4 & 5. Travessa Pedonal C2 (X = 121.7..127.8, Norte Z = -4.8 e Sul Z = +2.1)
    for (let bx = 121.7; bx <= 127.8; bx += 1.50) {
      bollardCoords.push([bx, -4.8]);
      bollardCoords.push([bx,  2.1]);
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
    bollardBodyInst.castShadow = true;
    bollardBodyInst.receiveShadow = true;
    root.add(bollardBodyInst);
    root.add(bollardBandInst);

    // 6. Todas as 54 estruturas 3D (Edifícios encostados parede-a-parede, Parques, Barracas!)
    const roofHouseMat = new THREE.MeshStandardMaterial({ color: 0x7a3d2d, roughness: 0.88 });
    const roofGarageHouseMat = new THREE.MeshStandardMaterial({ color: 0x5f553c, roughness: 0.88 });
    const roofBarMat = new THREE.MeshStandardMaterial({ color: 0x5c362c, roughness: 0.86 });
    const roofHeroMat = new THREE.MeshStandardMaterial({ color: 0x3b446e, roughness: 0.85 });
    const roofGarageOnlyMat = new THREE.MeshStandardMaterial({ color: 0x4b6351, roughness: 0.86 });
    const roofMat = roofBarMat;
    const parkWestMat = new THREE.MeshStandardMaterial({
      map: makeParkingBayTileTexture(THREE),
      roughness: 0.88
    });
    const roulotteSys = createBoardwalkRoulotteSystem(THREE, root, colliders, isNight);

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
          psPlane.position.set(info.cx, 0.068, info.cz);
          psPlane.receiveShadow = true;
          root.add(psPlane);
        } else {
          // Parque Oeste com lugares de estacionamento pintados no chão (escala real 11.5m x 15.0m por bloco de 8 lugares!)
          root.add(createPlanarUVPolygonMesh(THREE, b.poly, 0.066, parkWestMat, 11.5, 15.0));
        }
        continue;
      }

      if (skipSet.has(b.id)) {
        // Alas laterais 100% coladas à silhueta Road-First à volta dos interiores visitáveis (0 rachas!)
        if (b.id === "hero_house") {
          const heroMat = getFacadeMat(0x3b4886, false);
          // Interior 1.º Direito (HOME_OX = -350.62, HOME_OZ = 50.0): ocupa X ∈ [-388.62..-372.60], Z ∈ [39.9..74.1]
          const wings = [
            [[-425.31, 39.9], [-372.60, 39.9], [-372.60, -13.17], [-425.31, -13.17]],
            [[-425.31, 117.50], [-372.60, 117.50], [-372.60, 74.1], [-425.31, 74.1]],
            [[-425.31, 74.1], [-388.62, 74.1], [-388.62, 39.9], [-425.31, 39.9]]
          ];
          wings.forEach(wp => {
            const wm = createExtrudedPolygonMesh(THREE, wp, 13.6, 0.0, [roofMat, heroMat]);
            root.add(wm);
            buildingMeshes.push(wm);
            const wi = polyCenterAndBounds(wp);
            colliders.push({ minX: wi.minX, maxX: wi.maxX, minZ: wi.minZ, maxZ: wi.maxZ, minY: 0, maxY: 14.5 });
          });
        } else if (b.id === "bar_musicbox") {
          // Alas R/C apenas (4.4 m) à volta do interior visitável (-28..-10, -20.6..-5.1)!
          const mbMat = getFacadeMat(0xb8401e, false);
          const wings = [
            [[-62.89, -5.10], [-28.0, -5.10], [-28.0, -41.50], [-111.40, -41.50]],
            [[-10.0, -5.10], [28.79, -5.10], [28.79, -41.50], [-10.0, -41.50]],
            [[-28.0, -20.60], [-10.0, -20.60], [-10.0, -41.50], [-28.0, -41.50]]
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
        } else if (b.id === "bar_pensao") {
          // Pensão Amor: edifício de 3 andares (10.4m) com R/C recortado na fachada diagonal NE (18m × 14m) para bar habitável!
          const paMat = getFacadeMat(b.color || 0x9c2848, false);
          const upperPa = createExtrudedPolygonMesh(THREE, b.poly, 6.0, 4.4, [roofBarMat, paMat]);
          root.add(upperPa);
          buildingMeshes.push(upperPa);
          const paWings = [
            // Ala SE (entre vértice P0 e recorte frontal-SE A..D..E_s)
            [[-17.77, 48.70], [-47.01, 26.83], [-55.39, 38.04], [-63.36, 48.70]],
            // Ala NW (entre recorte frontal-NW B..C e vértice P1..P2)
            [[-61.43, 16.05], [-73.00, 7.40], [-131.16, 7.40], [-69.81, 27.26]],
            // Ala SW Traseira (fecha o polígono atrás do salão C..D..E_s..P3..P2)
            [[-69.81, 27.26], [-131.16, 7.40], [-131.16, 48.70], [-63.36, 48.70], [-55.39, 38.04]]
          ];
          paWings.forEach(wp => {
            const wm = createExtrudedPolygonMesh(THREE, wp, 4.4, 0.0, [roofBarMat, paMat]);
            root.add(wm);
            buildingMeshes.push(wm);
            const wi = polyCenterAndBounds(wp);
            colliders.push({
              minX: wi.minX, maxX: wi.maxX, minZ: wi.minZ, maxZ: wi.maxZ,
              minY: 0, maxY: 5.0,
              poly: wp
            });
          });
        } else if (b.id === "bar_tasca") {
          // Tasca do Cais (R/C): recorte de 18m × 20m na fachada Oeste (Z ∈ [100.20..120.20]) para interior explorável!
          const tsMat = getFacadeMat(b.color || 0x0f766e, false);
          const tsWings = [
            // Ala Norte (Z: 61.20..100.20)
            [[194.82, 100.20], [247.45, 100.20], [247.45, 61.20], [194.82, 61.20]],
            // Ala Sul (Z: 120.20..159.20)
            [[194.82, 159.20], [247.45, 159.20], [247.45, 120.20], [194.82, 120.20]],
            // Ala Este Traseira (X: 212.82..247.45, Z: 100.20..120.20)
            [[212.82, 120.20], [247.45, 120.20], [247.45, 100.20], [212.82, 100.20]]
          ];
          tsWings.forEach(wp => {
            const wm = createExtrudedPolygonMesh(THREE, wp, 4.4, 0.0, [roofBarMat, tsMat]);
            root.add(wm);
            buildingMeshes.push(wm);
            const wi = polyCenterAndBounds(wp);
            colliders.push({
              minX: wi.minX, maxX: wi.maxX, minZ: wi.minZ, maxZ: wi.maxZ,
              minY: 0, maxY: 5.0
            });
          });
        }
        continue;
      }

      if (b.type === "kiosk") {
        roulotteSys.addZone(b, info);
        continue;
      }

      const h = b.type === "garage_only" ? 4.8 : (b.floors <= 1 ? 4.4 : (0.8 + b.floors * 3.2));
      const hasGarage = (b.type === "house_garage" || b.type === "garage_only");
      const variant = hasGarage ? 2 : (i % 4);
      const wallMat = getFacadeMat(b.color || 0xb85a48, hasGarage, variant);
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

    // 6B. Portas 3D em TODOS os prédios (exceto a garagem), números de polícia em azulejo e placas de ruas (4 draw calls!)
    const doors = buildDoorsNumbersAndStreets(THREE, root, skipSet, isNight);

    // 6C. Sinais rodoviários quadrados azuis com "P" + muros perimetrais + cancelas automáticas (ENTRADA/SAÍDA)!
    buildParkingSigns(THREE, root, colliders, isNight);
    const barrierSys = buildParkingWallsAndBarriers(THREE, root, colliders, isNight);

    // 6E. Semáforos nos passeios dos 4 cruzamentos (Av. Ribeira das Naus & Rua da Boavista)
    const tlPoleMat = new THREE.MeshStandardMaterial({ color: 0x1c2028, roughness: 0.55, metalness: 0.65 });
    const tlBoxMat = new THREE.MeshStandardMaterial({ color: 0x12141a, roughness: 0.7 });
    const tlNodes = [
      { x: -269.2, z: 131.5 }, // Av. Ribeira das Naus x Rua do Alecrim (SW passadiço)
      { x: 181.5,  z: 131.5 }, // Av. Ribeira das Naus x Leste (SW passadiço)
      { x: -255.0, z: 49.2 },  // Rua da Boavista x Oeste (NE passeio)
      { x: 181.8,  z: 49.2 }   // Rua da Boavista x Leste (NW passeio)
    ];
    const ewMats = {
      red:    new THREE.MeshBasicMaterial({ color: 0x3b0909 }),
      yellow: new THREE.MeshBasicMaterial({ color: 0x3b2c06 }),
      green:  new THREE.MeshBasicMaterial({ color: 0x22ff66 })
    };
    const nsMats = {
      red:    new THREE.MeshBasicMaterial({ color: 0xff2b2b }),
      yellow: new THREE.MeshBasicMaterial({ color: 0x3b2c06 }),
      green:  new THREE.MeshBasicMaterial({ color: 0x093b1a })
    };
    const postGeoTL = new THREE.CylinderGeometry(0.11, 0.14, 4.6, 8);
    const boxGeoTL = new THREE.BoxGeometry(0.36, 0.96, 0.36);
    const lensGeoTL = new THREE.SphereGeometry(0.095, 8, 8);
    tlNodes.forEach(p => {
      const grp = new THREE.Group();
      grp.position.set(p.x, 0, p.z);
      const post = new THREE.Mesh(postGeoTL, tlPoleMat);
      post.position.y = 2.3;
      post.castShadow = true;
      grp.add(post);

      // Caixa orientada Este-Oeste (luzes nos lados +X/-X)
      const ewHead = new THREE.Mesh(boxGeoTL, tlBoxMat);
      ewHead.position.set(0.32, 4.2, 0);
      ewHead.castShadow = true;
      grp.add(ewHead);
      ["red", "yellow", "green"].forEach((c, idx) => {
        const yOff = 4.48 - idx * 0.28;
        const l1 = new THREE.Mesh(lensGeoTL, ewMats[c]); l1.position.set(0.51, yOff, 0); grp.add(l1);
        const l2 = new THREE.Mesh(lensGeoTL, ewMats[c]); l2.position.set(0.13, yOff, 0); grp.add(l2);
      });

      // Caixa orientada Norte-Sul (luzes nos lados +Z/-Z)
      const nsHead = new THREE.Mesh(boxGeoTL, tlBoxMat);
      nsHead.position.set(-0.32, 3.85, 0);
      grp.add(nsHead);
      ["red", "yellow", "green"].forEach((c, idx) => {
        const yOff = 4.13 - idx * 0.28;
        const l1 = new THREE.Mesh(lensGeoTL, nsMats[c]); l1.position.set(-0.32, yOff, 0.19); grp.add(l1);
        const l2 = new THREE.Mesh(lensGeoTL, nsMats[c]); l2.position.set(-0.32, yOff, -0.19); grp.add(l2);
      });

      root.add(grp);
    });

    const updateTrafficLights = (sigState) => {
      if (!sigState) return;
      ewMats.red.color.setHex(sigState.ew === "red" ? 0xff2b2b : 0x3b0909);
      ewMats.yellow.color.setHex(sigState.ew === "yellow" ? 0xffc414 : 0x3b2c06);
      ewMats.green.color.setHex(sigState.ew === "green" ? 0x22ff66 : 0x093b1a);
      nsMats.red.color.setHex(sigState.ns === "red" ? 0xff2b2b : 0x3b0909);
      nsMats.yellow.color.setHex(sigState.ns === "yellow" ? 0xffc414 : 0x3b2c06);
      nsMats.green.color.setHex(sigState.ns === "green" ? 0x22ff66 : 0x093b1a);
    };

    const setWetness = (wet01) => {
      const w = Math.max(0, Math.min(1, wet01 || 0));
      road2Mat.roughness = 0.88 - w * 0.56; road2Mat.metalness = w * 0.28;
      road4Mat.roughness = 0.88 - w * 0.56; road4Mat.metalness = w * 0.28;
      junctionMat.roughness = 0.90 - w * 0.58; junctionMat.metalness = w * 0.28;
      pedMat.roughness = 0.86 - w * 0.44; pedMat.metalness = w * 0.16;
      pinkMat.roughness = 0.78 - w * 0.48; pinkMat.metalness = w * 0.24;
    };

    const updateWaterfrontAll = (elapsed, dt, gateActors) => {
      updateWaterfront(elapsed);
      barrierSys.updateBarriers(dt, gateActors);
    };

    // 6D. Passeios (peal = 2.80m = 4 bonecos) em calçada com lancil + linhas de estacionamento à frente das casas (3 draw calls!)
    const swInfo = buildSidewalksAndStreetParking(THREE, root, isNight);
    const getSidewalkY = swInfo.getSidewalkY;

    // 7. Postes de iluminação urbana em AMBOS os lados de todas as ruas, espaçados regularmente (0 obstáculos na via!)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1f242e, roughness: 0.5, metalness: 0.7 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe09e });
    const lampPositions = [];
    const placedLampCoords = [];

    const distToSeg2D = (px, pz, ax, az, bx, bz) => {
      const dx = bx - ax, dz = bz - az;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
      let t = ((px - ax) * dx + (pz - az) * dz) / lenSq;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
    };

    const blockedDoors = [
      [-372.6, 50.0],  // Casa de Nero
      [-19.0,  -5.1],  // Music Box
      [202.3,  -27.8], // Elecuente
      [-54.2,  21.4],  // Pensão Amor
      [195.0,  110.2], // Tasca do Cais
      [164.0,  -144.0] // Garagem
    ];

    const canPlaceLamp = (lx, lz) => {
      // 1. Não colidir com edifícios (excluindo parques)
      for (let bi = 0; bi < BUILDINGS.length; bi++) {
        const b = BUILDINGS[bi];
        if (b.type === "parking") continue;
        if (
          pointInPolygon2D(lx, lz, b.poly) ||
          pointInPolygon2D(lx + 0.35, lz, b.poly) ||
          pointInPolygon2D(lx - 0.35, lz, b.poly) ||
          pointInPolygon2D(lx, lz + 0.35, b.poly) ||
          pointInPolygon2D(lx, lz - 0.35, b.poly)
        ) return false;
      }
      // 2. Nunca invadir a faixa de rodagem
      for (let si = 0; si < ROAD_STROKES.length; si++) {
        const st = ROAD_STROKES[si];
        const minClear = st.width * 0.5 + 0.45;
        for (let pi = 0; pi < st.pts.length - 1; pi++) {
          const a = st.pts[pi], b = st.pts[pi + 1];
          if (distToSeg2D(lx, lz, a[0], a[1], b[0], b[1]) < minClear) return false;
        }
      }
      // 3. Manter cruzamentos livres
      for (let ji = 0; ji < ROAD_JUNCTIONS.length; ji++) {
        if (Math.hypot(lx - ROAD_JUNCTIONS[ji][0], lz - ROAD_JUNCTIONS[ji][1]) < 5.6) return false;
      }
      for (let ji = 0; ji < ROAD_JUNCTIONS_4LANE.length; ji++) {
        if (Math.hypot(lx - ROAD_JUNCTIONS_4LANE[ji][0], lz - ROAD_JUNCTIONS_4LANE[ji][1]) < 6.6) return false;
      }
      // 4. Portas visitáveis, semáforos e entrada Parque Sul
      for (let di = 0; di < blockedDoors.length; di++) {
        if (Math.hypot(lx - blockedDoors[di][0], lz - blockedDoors[di][1]) < 4.8) return false;
      }
      if (lx >= 38 && lx <= 64 && lz >= 114 && lz <= 122) return false;
      for (let ti = 0; ti < tlNodes.length; ti++) {
        if (Math.hypot(lx - tlNodes[ti].x, lz - tlNodes[ti].z) < 4.0) return false;
      }
      // 5. Espaçamento mínimo entre postes vizinhos
      for (let li = 0; li < placedLampCoords.length; li++) {
        if (Math.hypot(lx - placedLampCoords[li][0], lz - placedLampCoords[li][1]) < 11.5) return false;
      }
      return true;
    };

    const trySpawnLamp = (lx, lz, inX, inZ) => {
      if (!canPlaceLamp(lx, lz)) return;
      placedLampCoords.push([lx, lz]);
      const rotY = Math.atan2(-inZ, inX);
      const sy = getSidewalkY(lx, lz);
      const baseY = sy > 0.01 ? sy - 0.02 : 0.04;
      if (opts.propsFX && opts.propsFX.createModularLampPost) {
        opts.propsFX.createModularLampPost({
          x: lx, y: baseY, z: lz,
          height: 6.4, armDirX: 1, rotY,
          poleMat, bulbMat,
          castShadow: true,
          withPointLight: false
        });
      } else {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 6.0, 6), poleMat);
        mast.position.set(lx, baseY + 3.0, lz);
        mast.castShadow = true;
        root.add(mast);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), bulbMat);
        lamp.position.set(lx + inX * 1.1, baseY + 6.1, lz + inZ * 1.1);
        root.add(lamp);
      }
      lampPositions.push({ x: lx + inX * 1.2, y: baseY + 6.1, z: lz + inZ * 1.2 });
    };

    // A. Estradas de carros (ambos os lados, a cada 26m!)
    for (let si = 0; si < ROAD_STROKES.length; si++) {
      const st = ROAD_STROKES[si];
      const offset = st.width * 0.5 + 0.78;
      for (let pi = 0; pi < st.pts.length - 1; pi++) {
        const a = st.pts[pi], b = st.pts[pi + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len < 16) continue;
        const tx = dx / len, tz = dz / len;
        const nx = -tz, nz = tx;
        for (let d = 13.0; d <= len - 13.0; d += 26.0) {
          const cx = a[0] + tx * d, cz = a[1] + tz * d;
          trySpawnLamp(cx + nx * offset, cz + nz * offset, -nx, -nz);
          trySpawnLamp(cx - nx * offset, cz - nz * offset,  nx,  nz);
        }
      }
    }

    // B. Pink Street & Travessas a amarelo (dois lados em alternância para manter os 3 carros livres!)
    for (let pi = 0; pi < PINK_STROKES.length; pi++) {
      const st = PINK_STROKES[pi];
      const a = st.pts[0], b = st.pts[1];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      const tx = dx / len, tz = dz / len;
      const nx = -tz, nz = tx;
      let alt = 0;
      for (let d = 12.0; d <= len - 12.0; d += 22.0) {
        const s = (alt++ % 2 === 0) ? 1 : -1;
        const cx = a[0] + tx * d, cz = a[1] + tz * d;
        trySpawnLamp(cx + nx * 3.25 * s, cz + nz * 3.25 * s, -nx * s, -nz * s);
      }
    }
    for (let si = 0; si < PED_STROKES.length; si++) {
      const st = PED_STROKES[si];
      for (let pi = 0; pi < st.pts.length - 1; pi++) {
        const a = st.pts[pi], b = st.pts[pi + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len < 18) continue;
        const tx = dx / len, tz = dz / len;
        const nx = -tz, nz = tx;
        let alt = pi;
        for (let d = 14.0; d <= len - 14.0; d += 28.0) {
          const s = (alt++ % 2 === 0) ? 1 : -1;
          const cx = a[0] + tx * d, cz = a[1] + tz * d;
          trySpawnLamp(cx + nx * 3.25 * s, cz + nz * 3.25 * s, -nx * s, -nz * s);
        }
      }
    }

    // C. Passadiço Ribeirinho (Sul junto ao Rio Tejo, a cada 32m!)
    for (let rx = -320; rx <= 260; rx += 32.0) {
      if (Math.abs(rx) < 18) continue;
      trySpawnLamp(rx, 199.5, 0, -1);
    }

    return {
      root,
      waterMesh,
      updateWaterfront: updateWaterfrontAll,
      updateTrafficLights,
      setWetness,
      lampPositions,
      roulotteCounters: roulotteSys.roulotteCounters,
      getSidewalkY,
      getForestTerrainY,
      colliders,
      landmarks,
      buildingMeshes,
      buildings: BUILDINGS,
      doors,
      streets: STREET_DEFS,
      spawnPlayer: skipSet.has("hero_house")
        ? { x: -375.42, y: 4.2, z: 56.4 }
        : { x: -371.5, y: 0.14, z: 50.0 },
      spawnCars: [
        { kind: "monza",  name: "Monza SL/E 84",  x: -368.5, z: 58.0,  yaw: 0,           colorHex: "#8b1e24" },
        { kind: "police", name: "Polícia PSP",    x: 68.0,   z: 111.2, yaw: Math.PI,     colorHex: "#f2f4f8" },
        { kind: "sedan",  name: "Sedan Clássico", x: 98.0,   z: 111.2, yaw: Math.PI,     colorHex: "#294f7a" }
      ],
      bounds: { minX: -494, maxX: 394, minZ: -300, maxZ: 208 }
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
    FOREST_VALLEY_POLY,
    ROULOTTE_STYLES,
    STREET_DEFS,
    STREET_SIGN_PLACEMENTS,
    getStreetName,
    getForestTerrainY,
    buildMasterplan3D,
    resolveCircleAgainstPoly
  };
})();
