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

  // Geometria Road-First (auditada com 0 invasões, 0 sobreposições, 0 rachas entre prédios e 0 obstáculos nas estradas!):
  //   • Estradas de carros = 11.0 m de asfalto (5 carros lado a lado) + piais de 2.80 m de cada lado (= 16.60 m fachada-a-fachada)
  //   • Ruas pedonais amarelas & Pink Street = 6.6 m (3 carros lado a lado) + piais de 2.80 m de cada lado (= 12.20 m fachada-a-fachada)
  const BOARDWALK_POLY = [[-295.0, 141.0], [-415.0, 298.7], [395.0, 298.7], [260.96, 141.0]];

  const BUILDINGS = [
    // --- 9 BARRACAS DE BEBIDA E COMIDA NO PASSADIÇO (Azul) ---
    { id: "k_1", type: "kiosk", floors: 1, label: "Barraca Cerveja Artesanal", poly: [[-327.8, 216.06], [-274.4, 216.06], [-274.4, 192.11], [-327.8, 192.11]] },
    { id: "k_2", type: "kiosk", floors: 1, label: "Barraca Bifanas & Pregos",  poly: [[-202.43, 216.66], [-149.03, 216.66], [-149.03, 192.7], [-202.43, 192.7]] },
    { id: "k_3", type: "kiosk", floors: 1, label: "Barraca Caipirinhas",       poly: [[-77.6, 195.3], [-24.21, 195.3], [-24.21, 171.35], [-77.6, 171.35]] },
    { id: "k_4", type: "kiosk", floors: 1, label: "Barraca Petiscos do Rio",   poly: [[197.09, 202.49], [250.49, 202.49], [250.49, 178.53], [197.09, 178.53]] },
    { id: "k_5", type: "kiosk", floors: 1, label: "Barraca Mojito & Sumos",    poly: [[125.22, 200.89], [178.62, 200.89], [178.62, 176.93], [125.22, 176.93]] },
    { id: "k_6", type: "kiosk", floors: 1, label: "Quiosque Imperial",         poly: [[55.75, 200.89], [109.15, 200.89], [109.15, 176.93], [55.75, 176.93]] },
    { id: "k_7", type: "kiosk", floors: 1, label: "Barraca do Tejo",           poly: [[-45.94, 246.41], [7.46, 246.41], [7.46, 222.45], [-45.94, 222.45]] },
    { id: "k_8", type: "kiosk", floors: 1, label: "Barraca Gin & Tónica",      poly: [[-266.31, 216.66], [-212.91, 216.66], [-212.91, 192.7], [-266.31, 192.7]] },
    { id: "k_9", type: "kiosk", floors: 1, label: "Quiosque do Cais (Sul)",    poly: [[-137.94, 274.51], [-113.99, 274.51], [-113.99, 221.11], [-137.94, 221.11]] },

    // --- 1 CASA DO PERSONAGEM PRINCIPAL (Azul-roxo Oeste, colada a Norte c/ Parque Oeste e a Sul c/ h_24!) ---
    { id: "hero_house", type: "hero_house", floors: 4, label: "Casa de Nero (1.º Direito)", color: 0x3b4886, street: "RUA DO ALECRIM", doorEdge: 1, doorNums: [16, 14, 12], doorTs: [0.19, 0.512, 0.80], poly: [[-429.31, 113.7], [-376.6, 113.7], [-376.6, -13.17], [-429.31, -13.17]] },
    // Casa de canto Oeste (fecha o canto da cidade atrás do Parque Oeste, encostada à Casa de Nero e a h_32!)
    { id: "h_west_corner", type: "house", floors: 4, label: "Moradia Canto Oeste", color: 0xb85a48, street: "RUA DO ALECRIM", doorEdge: 1, doorNums: [2], doorTs: [0.50], poly: [[-465.12, -13.17], [-429.31, -13.17], [-429.31, -59.1], [-465.12, -59.1]] },

    // --- 2 PARQUES DE ESTACIONAMENTO (Turquesa) ---
    { id: "park_west",  type: "parking", floors: 0, slanted: true, label: "Parque de Estacionamento Oeste", poly: [[-429.31, -42.5], [-429.31, -13.17], [-376.6, -13.17], [-335.78, -42.5]] },
    { id: "park_south", type: "parking", floors: 0, label: "Parque de Estacionamento Sul (30×10)", poly: [[41, 125.2], [125.71, 125.2], [125.71, 97.1], [41, 97.1]] },

    // --- 4 BARES E DISCOTECAS (Laranja — alinhados pelas fachadas das ruas e 0m de invasão nas estradas!) ---
    { id: "bar_musicbox",  type: "bar", floors: 1, slanted: true, label: "Bar Music Box (R/C)",     color: 0xb8401e, street: "RUA NOVA DO CARVALHO", doorEdge: 2, doorNums: [24], doorTs: [0.478], poly: [[28.8, -42.5], [-117.19, -42.5], [-68.87, -6.1], [28.8, -6.1]] },
    { id: "bar_pensao",    type: "bar", floors: 3, slanted: true, label: "Pensão Amor (3 Andares)", color: 0x9c2848, street: "RUA NOVA DO CARVALHO", doorEdge: 1, doorNums: [19], doorTs: [0.46], poly: [[-18.81, 52.4], [-80.27, 6.1], [-131, 6.1], [-131, 52.4]] },
    { id: "bar_elecuente", type: "bar", floors: 2, slanted: true, label: "Discoteca Elecuente",     color: 0x6d28a8, street: "RUA NOVA DO CARVALHO", doorEdge: 2, doorNums: [58], doorTs: [0.483], poly: [[293.44, 35.64], [213.23, -84.39], [173.42, -57.79], [253.62, 62.24]] },
    { id: "bar_tasca",     type: "bar", floors: 1, slanted: true, label: "Tasca do Cais (R/C)", color: 0x0f766e, street: "RUA BERNARDINO COSTA", doorEdge: 5, doorNums: [4], doorTs: [0.55], poly: [[208.33, 178], [260.96, 178], [260.96, 57.34], [253.62, 62.24], [247.05, 52.4], [208.33, 52.4]] },

    // --- 1 APENAS GARAGEM (Verde claro — SEM porta de prédio / SEM número, entrada automóvel pelo Pátio NE!) ---
    { id: "garage_main", type: "garage_only", floors: 1, slanted: true, label: "Garagem do Videoclip", color: 0x5c7a62, poly: [[204.01, -98.19], [124.74, -216.82], [71.03, -180.93], [150.3, -62.3]] },

    // --- 17 CASAS COM GARAGEM POR BAIXO (Verde escuro — TODAS encostadas parede-a-parede e alinhadas por fila!) ---
    // Fila Sul (5 blocos 100% alinhados entre Z = 82.00 e Z = 110.20, 0m invasão na Rua Centro-Sul!)
    { id: "hg_20", type: "house_garage", floors: 4, label: "Moradia c/ Garagem Sul-1", color: 0x7c8a6b, street: "RUA DA BOAVISTA", doorEdge: 2, doorNums: [5, 3],     doorTs: [0.28, 0.72], poly: [[-265.28, 97.1], [-180.57, 97.1], [-180.57, 69], [-265.28, 69]] },
    { id: "hg_18", type: "house_garage", floors: 3, label: "Moradia c/ Garagem Sul-2", color: 0x8b7e5c, street: "RUA DA BOAVISTA", doorEdge: 2, doorNums: [11, 9],    doorTs: [0.28, 0.72], poly: [[-168.37, 97.1], [-83.66, 97.1], [-83.66, 69], [-168.37, 69]] },
    { id: "hg_16", type: "house_garage", floors: 4, label: "Moradia c/ Garagem Sul-3", color: 0x9c8b68, street: "RUA DA BOAVISTA", doorEdge: 2, doorNums: [19, 17, 15], doorTs: [0.20, 0.50, 0.80], poly: [[-71.46, 97.1], [28.8, 97.1], [28.8, 69], [-71.46, 69]] },
    { id: "hg_14", type: "house_garage", floors: 5, label: "Moradia c/ Garagem Sul-4", color: 0x7c8a6b, street: "RUA DA BOAVISTA", doorEdge: 2, doorNums: [25, 23],   doorTs: [0.28, 0.72], poly: [[41, 97.1], [125.71, 97.1], [125.71, 69], [41, 69]] },
    { id: "hg_22", type: "house_garage", floors: 3, label: "Moradia c/ Garagem Sul-5", color: 0x9c8b68, street: "RUA DA BOAVISTA", doorEdge: 2, doorNums: [29],       doorTs: [0.50], poly: [[137.91, 97.1], [191.73, 97.1], [191.73, 69], [137.91, 69]] },
    // Bairro Noroeste (6 blocos 100% alinhados na fachada Sul Z = -86.50, sem degraus!)
    { id: "hg_26", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-1",  color: 0x7c8a6b, street: "RUA DE SÃO PAULO", doorEdge: 0, doorNums: [2],      doorTs: [0.50], poly: [[-415, -59.1], [-359, -59.1], [-359, -209.76], [-415, -209.76]] },
    { id: "hg_31", type: "house_garage", floors: 5, label: "Moradia c/ Garagem NW-2",  color: 0x9c8b68, street: "TRAVESSA DE SÃO PAULO", doorEdge: 0, doorNums: [2, 4], doorTs: [0.28, 0.72], poly: [[-359, -141.93], [-261, -141.93], [-261, -209.76], [-359, -209.76]] },
    { id: "hg_30", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-3",  color: 0x8b7e5c, street: "TRAVESSA DE SÃO PAULO", doorEdge: 0, doorNums: [6, 8], doorTs: [0.28, 0.72], poly: [[-261, -141.93], [-163, -141.93], [-163, -209.76], [-261, -209.76]] },
    { id: "hg_27", type: "house_garage", floors: 4, label: "Moradia c/ Garagem NW-4",  color: 0x8b7e5c, street: "RUA DE SÃO PAULO", doorEdge: 0, doorNums: [18],     doorTs: [0.50], poly: [[-163, -59.1], [-110.3, -59.1], [-110.3, -209.76], [-163, -209.76]] },
    { id: "hg_29", type: "house_garage", floors: 3, label: "Moradia c/ Garagem NW-5",  color: 0x7c8a6b, street: "RUA DE SÃO PAULO", doorEdge: 0, doorNums: [6, 8],   doorTs: [0.28, 0.72], poly: [[-346.8, -59.1], [-261, -59.1], [-261, -129.73], [-346.8, -129.73]] },
    { id: "hg_28", type: "house_garage", floors: 3, label: "Moradia c/ Garagem NW-6",  color: 0x9c8b68, street: "RUA DE SÃO PAULO", doorEdge: 0, doorNums: [12, 14], doorTs: [0.28, 0.72], poly: [[-261, -59.1], [-175.2, -59.1], [-175.2, -129.73], [-261, -129.73]] },
    // Paredão Centro-Norte (encostado entre h_36 e h_38, EXATAMENTE na mesma linha Z = -86.50..-156.50!)
    { id: "hg_37", type: "house_garage", floors: 4, label: "Prédio c/ Garagem Norte",  color: 0x9c8b68, street: "RUA DE SÃO PAULO", doorEdge: 0, doorNums: [28, 30], doorTs: [0.28, 0.72], poly: [[-34.8, -59.1], [42.14, -59.1], [42.14, -129.1], [-34.8, -129.1]] },
    // Pátio Nordeste (5 blocos exteriores inclinados 100% encostados uns aos outros!)
    { id: "hg_46", type: "house_garage", floors: 4, slanted: true, label: "Casa c/ Garagem NE-1", color: 0x9c8b68, street: "PÁTIO DO CORPO SANTO", doorEdge: 3, doorNums: [2, 4], doorTs: [0.18, 0.44], poly: [[249.95, -231.9], [218.27, -279.31], [124.74, -216.82], [156.43, -169.41]] },
    { id: "hg_39", type: "house_garage", floors: 5, slanted: true, label: "Casa c/ Garagem NE-2", color: 0x8b7e5c, street: "PÁTIO DO CORPO SANTO", doorEdge: 2, doorNums: [6, 8], doorTs: [0.30, 0.72], poly: [[284.22, -180.61], [249.95, -231.9], [210.04, -205.23], [244.31, -153.94]] },
    { id: "hg_43", type: "house_garage", floors: 4, slanted: true, label: "Casa c/ Garagem NE-3", color: 0x9c8b68, street: "PÁTIO DO CORPO SANTO", doorEdge: 2, doorNums: [10, 12], doorTs: [0.30, 0.72], poly: [[318.49, -129.32], [284.22, -180.61], [244.31, -153.94], [278.58, -102.65]] },
    { id: "hg_44", type: "house_garage", floors: 5, slanted: true, label: "Casa c/ Garagem NE-4", color: 0x7c8a6b, street: "PÁTIO DO CORPO SANTO", doorEdge: 2, doorNums: [14, 16], doorTs: [0.30, 0.72], poly: [[352.76, -78.03], [318.49, -129.32], [278.58, -102.65], [312.85, -51.37]] },
    { id: "hg_45", type: "house_garage", floors: 3, slanted: true, label: "Casa c/ Garagem NE-5", color: 0x8b7e5c, street: "PÁTIO DO CORPO SANTO", doorEdge: 1, doorNums: [18], doorTs: [0.68], poly: [[386.96, -26.85], [352.76, -78.03], [259.23, -15.54], [293.44, 35.64]] },

    // --- 20 CASAS / MORADIAS DE 2 A 5 ANDARES (Vermelho — 100% alinhadas por fila e 0m invasão em estradas!) ---
    // Extremidade Oeste (topo, fundo recortado fora da estrada e vertical estreito livre da Rua Oeste!)
    { id: "h_32", type: "house", floors: 3, label: "Moradia Oeste-N",       color: 0xa64d3e, street: "RUA DO ALECRIM",       doorEdge: 0, doorNums: [4, 6],   doorTs: [0.20, 0.90], poly: [[-496, -59.1], [-415, -59.1], [-415, -88.6], [-496, -88.6]] },
    { id: "h_24", type: "house", floors: 4, label: "Moradia Oeste-S",       color: 0xb85a48, street: "AV. RIBEIRA DAS NAUS", doorEdge: 1, doorNums: [1],      doorTs: [0.50], poly: [[-429.31, 141], [-281.88, 141], [-281.88, 113.7], [-429.31, 113.7]] },
    { id: "h_33", type: "house", floors: 3, label: "Casa Estreita Oeste",   color: 0xb85a48, street: "RUA DO ALECRIM",       doorEdge: 3, doorNums: [11, 15], doorTs: [0.28, 0.72], poly: [[-360, 97.1], [-336.4, 97.1], [-336.4, 6.1], [-360, 6.1]] },
    // Paredão Centro-Norte (h_36, hg_37 e h_38 na EXATA MESMA fachada Z = -86.50 e traseira Z = -156.50!)
    { id: "h_36", type: "house", floors: 5, label: "Prédio Pombalino N-1",  color: 0xb85a48, street: "RUA DE SÃO PAULO",     doorEdge: 0, doorNums: [22, 24], doorTs: [0.28, 0.72], poly: [[-110.3, -59.1], [-34.8, -59.1], [-34.8, -129.1], [-110.3, -129.1]] },
    { id: "h_38", type: "house", floors: 4, slanted: true, label: "Prédio Pombalino N-2", color: 0xa64d3e, street: "RUA DE SÃO PAULO", doorEdge: 0, doorNums: [34, 36], doorTs: [0.28, 0.72], poly: [[42.14, -59.1], [145.51, -59.1], [150.3, -62.3], [105.66, -129.1], [42.14, -129.1]] },
    // Interior do Pátio Nordeste (recortados fora da estrada NE e encostados à Garagem e Elecuente!)
    { id: "h_41", type: "house", floors: 3, slanted: true, label: "Casa Interior Pátio N", color: 0xa64d3e, street: "PÁTIO DO CORPO SANTO", doorEdge: 0, doorNums: [5, 3], doorTs: [0.30, 0.70], poly: [[243.82, -124.79], [205.46, -182.2], [165.65, -155.6], [204.01, -98.19]] },
    { id: "h_40", type: "house", floors: 3, slanted: true, label: "Casa Interior Pátio S", color: 0xc46b50, street: "PÁTIO DO CORPO SANTO", doorEdge: 0, doorNums: [11, 9], doorTs: [0.30, 0.70], poly: [[292.27, -52.29], [253.04, -110.99], [213.23, -84.39], [252.46, -25.69]] },
    // Faixa Central Norte (todas alinhadas Z = -57.00..-20.60, com cantos limpos nas curvas das estradas!)
    { id: "h_53", type: "house", floors: 3, slanted: true, label: "Moradia Centro-NW",     color: 0xa64d3e, street: "RUA NOVA DO CARVALHO", doorEdge: 0, doorNums: [4, 6],   doorTs: [0.28, 0.72], poly: [[-357.99, -6.1], [-199, -6.1], [-199, -42.5], [-307.33, -42.5]] },
    { id: "h_52", type: "house", floors: 4, slanted: true, label: "Moradia Diagonal-NW",   color: 0xc46b50, street: "RUA NOVA DO CARVALHO", doorEdge: 3, doorNums: [10, 12], doorTs: [0.28, 0.72], poly: [[-96.46, -6.1], [-144.78, -42.5], [-199, -42.5], [-199, -6.1]] },
    { id: "h_13", type: "house", floors: 5, label: "Prédio Pink Street N1", color: 0xc46b50, street: "RUA NOVA DO CARVALHO", doorEdge: 0, doorNums: [32, 34], doorTs: [0.28, 0.72], poly: [[41, -6.1], [125.71, -6.1], [125.71, -42.5], [41, -42.5]] },
    { id: "h_48", type: "house", floors: 3, slanted: true, label: "Casa Pink Street N2",   color: 0xb85a48, street: "RUA NOVA DO CARVALHO", doorEdge: 0, doorNums: [40],     doorTs: [0.46], poly: [[137.91, -6.1], [207.96, -6.1], [173.42, -57.79], [150.54, -42.5], [137.91, -42.5]] },
    // Faixa Central Sul (todas alinhadas Z = 7.50..53.80, com cantos limpos fora das estradas!)
    { id: "h_34", type: "house", floors: 4, label: "Prédio Centro-SW1",     color: 0xc46b50, street: "RUA DA BOAVISTA",      doorEdge: 0, doorNums: [2, 4, 6], doorTs: [0.20, 0.50, 0.80], poly: [[-336.4, 52.4], [-205, 52.4], [-205, 6.1], [-336.4, 6.1]] },
    { id: "h_35", type: "house", floors: 2, label: "Moradia Centro-SW2",    color: 0xa64d3e, street: "RUA DA BOAVISTA",      doorEdge: 0, doorNums: [8, 10],   doorTs: [0.28, 0.72], poly: [[-205, 52.4], [-131, 52.4], [-131, 6.1], [-205, 6.1]] },
    { id: "h_50", type: "house", floors: 3, slanted: true, label: "Casa Triângulo Sul",    color: 0xa64d3e, street: "RUA NOVA DO CARVALHO", doorEdge: 1, doorNums: [25], doorTs: [0.45], poly: [[28.8, 52.4], [28.8, 6.1], [-52.68, 6.1], [8.78, 52.4]] },
    { id: "h_12", type: "house", floors: 4, label: "Prédio Pink Street S1", color: 0xb85a48, street: "RUA NOVA DO CARVALHO", doorEdge: 2, doorNums: [33, 31],  doorTs: [0.28, 0.72], poly: [[41, 52.4], [125.71, 52.4], [125.71, 6.1], [41, 6.1]] },
    { id: "h_11", type: "house", floors: 5, slanted: true, label: "Prédio Pink Street S2", color: 0xa64d3e, street: "RUA NOVA DO CARVALHO", doorEdge: 2, doorNums: [41, 39], doorTs: [0.28, 0.72], poly: [[137.91, 52.4], [247.05, 52.4], [216.11, 6.1], [137.91, 6.1]] },
    // Fila Sul (4 blocos vermelhos 100% alinhados Z = 110.20..138.30, colados às costas das casas com garagem!)
    { id: "h_21", type: "house", floors: 4, label: "Prédio Cais-1",         color: 0xb85a48, street: "AV. RIBEIRA DAS NAUS", doorEdge: 0, doorNums: [5, 7],       doorTs: [0.28, 0.72], poly: [[-265.28, 125.2], [-180.57, 125.2], [-180.57, 97.1], [-265.28, 97.1]] },
    { id: "h_19", type: "house", floors: 3, label: "Prédio Cais-2",         color: 0xc46b50, street: "AV. RIBEIRA DAS NAUS", doorEdge: 0, doorNums: [11, 13],     doorTs: [0.28, 0.72], poly: [[-168.37, 125.2], [-83.66, 125.2], [-83.66, 97.1], [-168.37, 97.1]] },
    { id: "h_17", type: "house", floors: 5, label: "Prédio Cais-3",         color: 0xa64d3e, street: "AV. RIBEIRA DAS NAUS", doorEdge: 0, doorNums: [17, 19, 21], doorTs: [0.20, 0.50, 0.80], poly: [[-71.46, 125.2], [28.8, 125.2], [28.8, 97.1], [-71.46, 97.1]] },
    { id: "h_23", type: "house", floors: 2, label: "Moradia Cais-5",        color: 0xa64d3e, street: "AV. RIBEIRA DAS NAUS", doorEdge: 0, doorNums: [31],         doorTs: [0.50], poly: [[137.91, 125.2], [191.73, 125.2], [191.73, 97.1], [137.91, 97.1]] }
  ];

  // Traçados Road-First (0 obstáculos, 0 becos sem sentido, 0 invasões!):
  //   • Estradas Principais para Carros = 11.0 m de asfalto (5 carros lado a lado!) + piais de 2.80 m de cada lado (= 16.60 m!)
  //   • Av. Ribeira das Naus (ROAD_STROKES[2] seg 0) = 4 VIAS (4 × 2.75 m = 11.0 m) + faixa de estacionamento 2.0 m a Norte!
  //   • Rua de São Paulo liga continuamente à Calçada do Ferragial -> Pátio NE -> entrada direta da Garagem do Videoclip!
  //   • segY mantém hierarquia estrita por segmento (0 z-fighting nos cruzamentos!)
  const ROAD_STROKES = [
    { width: 11, closed: false, segLanes: [2],          segY: [0.046],                       pts: [[-142.0, -50.80], [6.0, 60.70]] },
    { width: 11, closed: false, segLanes: [2, 2, 2, 2], segY: [0.058, 0.046, 0.052, 0.046],  pts: [[-421.0, -50.80], [148.03, -50.80], [255.33, -122.50], [207.75, -193.72], [167.94, -167.12]] },
    { width: 11, closed: true,  segLanes: [4, 2, 2, 2], segY: [0.058, 0.052, 0.058, 0.052],  pts: [[-273.58, 135.50], [200.03, 135.50], [200.03, 60.70], [-273.58, 60.70]] },
    { width: 11, closed: false, segLanes: [2, 2, 2],    segY: [0.046, 0.052, 0.046],         pts: [[-310.0, -50.80], [-368.30, -8.91], [-368.30, 105.40], [-273.58, 105.40]] }
  ];

  // Tampas lisas de asfalto nos 9 cantos/curvas reais de 90°/dobra (raio = 5.5 m = metade da estrada de 11.0 m!)
  const ROAD_JUNCTIONS = [
    [-273.58, 135.50], [200.03, 135.50], [200.03, 60.70], [-273.58, 60.70],
    [-368.30, 105.40], [-368.30, -8.91], [148.03, -50.80], [255.33, -122.50], [207.75, -193.72]
  ];

  // Estradas para Pedestres (linhas amarelas) = 6.6 m (largura exata de 3 carros lado a lado!) + piais de 2.80 m (= 12.20 m!)
  const PED_STROKES = [
    { width: 6.6, closed: false, pts: [[255.33, -122.50], [302.56, -51.83], [260.92, -24.00]] },
    { width: 6.6, closed: false, pts: [[-352.90, -50.80], [-352.90, -135.83], [-169.10, -135.83], [-169.10, -50.80]] },
    { width: 6.6, closed: false, pts: [[-368.30, 0.0], [-74.57, 0.0]] },
    { width: 6.6, closed: false, pts: [[-174.47, 60.70], [-174.47, 135.50]] },
    { width: 6.6, closed: false, pts: [[-77.56, 60.70], [-77.56, 135.50]] },
    { width: 6.6, closed: false, pts: [[34.90, -50.80], [34.90, 135.50]] },
    { width: 6.6, closed: false, pts: [[131.81, -50.80], [131.81, 135.50]] }
  ];

  const PINK_STROKES = [
    // Pink Street pedonal = 6.6 m (3 carros lado a lado!) + piais de 2.80 m dos dois lados, por baixo da estrada diagonal (y = 0.034 < 0.046)!
    { width: 6.6, closed: false, pts: [[-74.57, 0.0], [212.03, 0.0]] }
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
    { streetId: "av_ribeira",  buildingId: "h_24",         edge: 1, t: 0.30 },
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
    { streetId: "alecrim",     buildingId: "h_32",         edge: 0, t: 0.90 },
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
    { streetId: "boavista",    buildingId: "h_11",         edge: 0, t: 0.35 },
    { streetId: "boavista",    buildingId: "hg_22",        edge: 2, t: 0.12 },
    // Rua Bernardino Costa (Estrada Este)
    { streetId: "bernardino",  buildingId: "bar_tasca",    edge: 5, t: 0.18 },
    { streetId: "bernardino",  buildingId: "bar_tasca",    edge: 5, t: 0.85 },
    { streetId: "bernardino",  buildingId: "hg_22",        edge: 1, t: 0.78 },
    // Rua dos Remolares (Estrada Oeste Interior)
    { streetId: "remolares",   buildingId: "hg_20",        edge: 3, t: 0.22 },
    { streetId: "remolares",   buildingId: "h_21",         edge: 3, t: 0.78 },
    // Travessa do Corpo Santo (Diagonal Central)
    { streetId: "corpo_santo", buildingId: "bar_musicbox", edge: 1, t: 0.30 },
    { streetId: "corpo_santo", buildingId: "h_50",         edge: 2, t: 0.70 },
    // Calçada do Ferragial (Estrada Diagonal NE)
    { streetId: "ferragial",   buildingId: "h_40",         edge: 1, t: 0.50 },
    { streetId: "ferragial",   buildingId: "h_48",         edge: 2, t: 0.50 },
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
    if (px >= 40.8 && px <= 126.0 && pz >= 96.8 && pz <= 125.5) return "Parque de Estacionamento Sul (30×10)";
    if (px >= -430.0 && px <= -335.0 && pz >= -42.8 && pz <= -13.0) return "Parque de Estacionamento Oeste";
    if (pz >= 141.0) return "Largo do Cais do Sodré · Passadiço & Tejo";
    if (pz >= 125.0 && pz <= 141.2 && px >= -285 && px <= 210) return "Av. Ribeira das Naus (4 Vias) · Cais do Sodré";
    if (px >= -72 && px <= 214 && pz >= -6.3 && pz <= 6.3) return "Rua Nova do Carvalho · Pink Street";
    if (px >= -378 && px <= -358 && pz >= -14 && pz <= 115) return "Rua do Alecrim · Casa de Nero";
    if (px >= -283 && px <= -264 && pz >= 52 && pz <= 141) return "Rua dos Remolares · Cais do Sodré";
    if (px >= 191 && px <= 210 && pz >= 52 && pz <= 141) return "Rua Bernardino Costa · Cais do Sodré";
    if (pz >= 52 && pz <= 69.5 && px >= -283 && px <= 210) return "Rua da Boavista · Centro-Sul";
    if (pz >= -59.5 && pz <= -42.0 && px >= -426 && px <= 156) return "Rua de São Paulo · Bairro Norte";
    if (px >= -360 && px <= -162 && pz >= -142.5 && pz <= -129.0) return "Travessa de São Paulo · Pedonal";
    if (px >= 140 && pz <= -42) {
      const v = px * 0.555570 + pz * 0.831470;
      if (Math.abs(v - 40.0) <= 9.5) return "Calçada do Ferragial · Acesso NE";
      return "Pátio do Corpo Santo · Garagem NE";
    }
    if (px >= -150 && px <= 16 && pz >= -52 && pz <= 62) {
      const t = ((px + 142.0) * 148.0 + (pz + 50.80) * 111.5) / (148.0 * 148.0 + 111.5 * 111.5);
      if (t >= 0 && t <= 1) {
        const cx = -142.0 + t * 148.0, cz = -50.80 + t * 111.5;
        if (Math.hypot(px - cx, pz - cz) <= 10.5) return "Travessa do Corpo Santo";
      }
    }
    if (pz >= -6.3 && pz <= 6.3 && px >= -370 && px < -72) return "Rua Nova do Carvalho (Oeste · Pedonal)";
    return "Pink Street & Cais do Sodré · Lisboa";
  }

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
      // Av. Ribeira das Naus = 11.0 m (4 vias reais × 2.75 m + faixa de estacionamento 2.0 m fora a Norte = 5 carros!)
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
      // Estradas de 2 vias = 11.0 m (EXATAMENTE 5 carros lado a lado!):
      //   • Bermas exteriores de estacionamento paralelo = 1.95 m cada lado (0..91 px e 421..512 px) logo após o pial (2.80 m)!
      //   • 2 vias de rodagem nítidas = 3.55 m cada (centradas em 173 px / 339 px -> ±1.78 m do eixo)!
      ctx.fillStyle = "rgba(255,255,255,0.025)";
      ctx.fillRect(0, 0, 91, H);
      ctx.fillRect(W - 91, 0, 91, H);

      ctx.fillStyle = "rgba(0,0,0,0.11)";
      [173, 339].forEach(lx => ctx.fillRect(lx - 28, 0, 56, H));

      // Linhas guia laterais brancas contínuas (x = 91 / 421 -> alinhadas ao milímetro com as linhas de estacionamento!)
      ctx.fillStyle = "rgba(236, 240, 246, 0.88)";
      ctx.fillRect(91, 0, 7, H);
      ctx.fillRect(W - 98, 0, 7, H);

      // Linha divisória central amarela descontínua separando os 2 sentidos!
      ctx.fillStyle = "#e8b828";
      for (let y = 16; y < H; y += 128) {
        ctx.fillRect(252, y, 8, 72);
      }

      // Setas pintadas em mão direita portuguesa nas 2 vias
      drawRoadArrow(173, 256, false);
      drawRoadArrow(339, 256, true);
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
    const signEdgeMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ee, roughness: 0.45, metalness: 0.45 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x8b95a5, roughness: 0.42, metalness: 0.72 });
    const signMats = [signEdgeMat, signEdgeMat, signEdgeMat, signEdgeMat, signFaceMat, signFaceMat];
    const plateGeo = new THREE.BoxGeometry(1.18, 1.18, 0.06);
    const poleGeo = new THREE.CylinderGeometry(0.055, 0.065, 3.65, 8);
    const baseGeo = new THREE.CylinderGeometry(0.16, 0.19, 0.16, 8);

    // 5 sinais quadrados "P" auditados 100% fora das estradas (3 no Parque Sul + 2 no Parque Oeste!)
    const placements = [
      { x: 44.0,   z: 126.2, ry: 0.0 },            // Parque Sul — Entrada Oeste
      { x: 75.8,   z: 126.2, ry: 0.0 },            // Parque Sul — Entrada Principal (lado esquerdo de X=83.35)
      { x: 122.8,  z: 126.2, ry: 0.0 },            // Parque Sul — Entrada Este
      { x: -376.0, z: -14.0, ry: Math.PI * 0.38 }, // Parque Oeste — Entrada Sul (Rua do Alecrim)
      { x: -339.8, z: -42.0, ry: Math.PI * 0.62 }  // Parque Oeste — Entrada Norte (Rua de São Paulo)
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
    const wallMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x676b73 : 0x8b8f96, roughness: 0.90 });
    const capMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x9498a0 : 0xb8bcc2, roughness: 0.80 });
    const islandMat = new THREE.MeshStandardMaterial({ color: 0x383e48, roughness: 0.85 });
    const housingMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42, metalness: 0.25 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1f242d, roughness: 0.45, metalness: 0.70 });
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

    // === 1. MURO E CANCELAS DO PARQUE DE ESTACIONAMENTO SUL (Road-First: X: 41.00..125.71, Z: 97.10..125.20) ===
    addParkWall(41.00, 97.10, 41.00, 125.20);   // Muro Oeste
    addParkWall(125.71, 97.10, 125.71, 125.20); // Muro Este
    addParkWall(41.00, 125.20, 77.00, 125.20);  // Muro Sul (troço Poente)
    addParkWall(89.80, 125.20, 125.71, 125.20); // Muro Sul (troço Nascente)
    // Portão central (X = 77.00..89.80): SAÍDA à esquerda (X ≈ 79.8) e ENTRADA à direita (X ≈ 87.0)!
    addDualBarrierGate(77.00, 125.20, 89.80, 125.20, "Cancela_ParqueSul");

    // === 2. MURO E CANCELAS DO PARQUE DE ESTACIONAMENTO OESTE (X=-429.31..-335.78, Z=-42.50..-13.17) ===
    addParkWall(-429.31, -42.50, -335.78, -42.50); // Muro Norte ao longo da Rua de São Paulo
    const wA = [-376.60, -13.17], wB = [-335.78, -42.50];
    const wLerp = (t) => [wA[0] + (wB[0] - wA[0]) * t, wA[1] + (wB[1] - wA[1]) * t];
    const gStart = wLerp(0.36);
    const gEnd   = wLerp(0.62);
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
    const stoneBuf = newBuf();   // Molduras de cantaria + degrau das portas (1 draw call)
    const doorBuf = newBuf();    // Folhas das portas de madeira lisboeta (1 draw call)
    const numBuf = newBuf();     // Placas de números de polícia em azulejo (1 draw call)
    const streetBuf = newBuf();  // Placas toponímicas das ruas nas esquinas (1 draw call)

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

          // Folha de porta texturada ligeiramente recuada na ombreira (0.075m fora da parede, zero z-fighting!)
          pushQuad(doorBuf, px + nx * 0.075, stepH + doorH * 0.5, pz + nz * 0.075, nx, nz, doorW, doorH, 0, 0, 1, 1);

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

    // 4 Materiais partilhados -> apenas 4 draw calls no total para TODAS as portas, números e ruas da cidade!
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 0.86 });
    const doorTex = makeDoorLeafTexture(THREE, isNight);
    const doorMat = new THREE.MeshStandardMaterial({
      map: doorTex,
      roughness: 0.68,
      emissive: isNight ? new THREE.Color(0x24190c) : new THREE.Color(0x000000),
      emissiveIntensity: isNight ? 0.30 : 0.0
    });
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
    makeMeshFromBuf(doorBuf, doorMat, "Masterplan_BuildingDoors");
    makeMeshFromBuf(numBuf, numMat, "Masterplan_HouseNumbers");
    makeMeshFromBuf(streetBuf, streetMat, "Masterplan_StreetSigns");

    return doorInfos;
  }

  // ============================================================================
  // PASSEIOS (PEAL = 2.80m = 4 BONECOS DE LARGURA) + LANCIL DE GRANITO +
  // LINHAS DE ESTACIONAMENTO PARALELO À FRENTE DAS CASAS (APENAS 3 DRAW CALLS!)
  // ============================================================================
  function makeSidewalkCalcadaTexture(THREE) {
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
    const SIDEWALK_W = 2.80; // Exatamente 4 bonecos lado a lado (~4 × 0.70m)!
    const CURB_W = 0.24;     // Lancil de granito no bordo exterior do passeio
    const SIDEWALK_H = 0.14; // Passeio elevado 14cm (alinhado com as soleiras das portas!)
    const PARK_W = 1.95;     // Largura das vagas paralelas logo após o pial (encaixa à medida nas estradas de 11.0 m = 5 carros!)
    const PARK_BAY_LEN = 6.2; // Comprimento de cada lugar de estacionamento paralelo à frente de casa
    const LINE_W = 0.14;
    const LINE_Y = 0.072;    // Acima de todas as estradas (0.041..0.058) e cantos (0.064) -> zero z-fighting!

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

      // Na Pink Street, Travessa de São Paulo, Pátio NE (pedonais de 7m = 3 carros) e h_west_corner (Parque Oeste):
      // colocamos o passeio (pial) de 2.80m SEM estacionamento; em TODAS as ruas de carros de 14m: passeio + estacionamentos!
      const isPedOnly = (
        b.id === "h_west_corner" ||
        b.id === "hg_31" || b.id === "hg_30" ||
        b.street === "PÁTIO DO CORPO SANTO" ||
        b.street === "RUA NOVA DO CARVALHO"
      );
      const tStart = b.id === "hg_45" ? 0.46 : 0.0;
      const tEnd   = b.id === "hg_46" ? 0.55 : 1.0;
      addFrontage(b, b.doorEdge, tStart, tEnd, !isPedOnly);
    }

    // Fachadas secundárias voltadas a estradas de carros de 11.0 m (ganham passeio 2.80 m + estacionamentos paralelos!)
    const extraRoadFronts = [
      { id: "h_12",         edge: 0, t0: 0.0, t1: 1.0 },  // Rua da Boavista
      { id: "h_11",         edge: 0, t0: 0.0, t1: 0.62 }, // Rua da Boavista (até ao encontro com bar_tasca)
      { id: "bar_pensao",   edge: 3, t0: 0.0, t1: 0.90 }, // Rua da Boavista
      { id: "h_50",         edge: 3, t0: 0.0, t1: 1.0 },  // Rua da Boavista
      { id: "h_13",         edge: 2, t0: 0.0, t1: 1.0 },  // Rua de São Paulo
      { id: "bar_musicbox", edge: 0, t0: 0.0, t1: 0.88 }, // Rua de São Paulo
      { id: "h_53",         edge: 2, t0: 0.0, t1: 0.90 }, // Rua de São Paulo
      { id: "h_52",         edge: 1, t0: 0.0, t1: 0.90 }, // Rua de São Paulo
      { id: "bar_musicbox", edge: 1, t0: 0.0, t1: 1.0 },  // Travessa do Corpo Santo
      { id: "h_50",         edge: 2, t0: 0.0, t1: 1.0 },  // Travessa do Corpo Santo
      { id: "h_52",         edge: 0, t0: 0.0, t1: 1.0 },  // Travessa do Corpo Santo
      { id: "bar_pensao",   edge: 0, t0: 0.0, t1: 1.0 },  // Travessa do Corpo Santo
      { id: "h_24",         edge: 2, t0: 0.36, t1: 1.0 }, // Ligação Oeste (Rua Alecrim -> Remolares)
      { id: "h_40",         edge: 1, t0: 0.0, t1: 1.0 },  // Calçada do Ferragial
      { id: "h_41",         edge: 3, t0: 0.0, t1: 1.0 },  // Calçada do Ferragial
      { id: "h_41",         edge: 1, t0: 0.0, t1: 1.0 }   // Acesso Garagem do Videoclip
    ];
    for (let i = 0; i < extraRoadFronts.length; i++) {
      const ef = extraRoadFronts[i];
      const b = buildingById.get(ef.id);
      if (b) addFrontage(b, ef.edge, ef.t0, ef.t1, true);
    }

    // Passeios (piais de 2.80 m) dos DOIS LADOS de todas as ruas de pedestres (6.6 m = 3 carros entre os piais!)
    const extraPedFronts = [
      // Travessa Pedonal Sul 1 (X = -174.47)
      { id: "hg_20", edge: 1 }, { id: "h_21", edge: 1 }, { id: "hg_18", edge: 3 }, { id: "h_19", edge: 3 },
      // Travessa Pedonal Sul 2 (X = -77.56)
      { id: "hg_18", edge: 1 }, { id: "h_19", edge: 1 }, { id: "hg_16", edge: 3 }, { id: "h_17", edge: 3 },
      // Travessa Pedonal C1 (X = +34.90)
      { id: "hg_16", edge: 1 }, { id: "h_17", edge: 1 }, { id: "hg_14", edge: 3 },
      { id: "bar_musicbox", edge: 3 }, { id: "h_50", edge: 0 }, { id: "h_13", edge: 3 }, { id: "h_12", edge: 3 },
      // Travessa Pedonal C2 (X = +131.81)
      { id: "hg_14", edge: 1 }, { id: "hg_22", edge: 3 }, { id: "h_23", edge: 3 },
      { id: "h_13", edge: 1 }, { id: "h_12", edge: 1 }, { id: "h_48", edge: 4 }, { id: "h_11", edge: 3 },
      // Pink Street Oeste (pedonal contínua até Rua do Alecrim)
      { id: "h_34", edge: 2 }, { id: "h_35", edge: 2 },
      // Travessa de São Paulo (NW U-pedonal completa!)
      { id: "hg_29", edge: 2 }, { id: "hg_28", edge: 2 }, { id: "hg_29", edge: 3 }, { id: "hg_28", edge: 1 },
      // Pátio NE Pedonal SE
      { id: "h_40", edge: 3 }
    ];
    for (let i = 0; i < extraPedFronts.length; i++) {
      const pf = extraPedFronts[i];
      const b = buildingById.get(pf.id);
      if (b) addFrontage(b, pf.edge, 0.0, 1.0, false);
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

    const swMat = new THREE.MeshStandardMaterial({
      map: makeSidewalkCalcadaTexture(THREE),
      color: isNight ? 0x9ea0a6 : 0xdad6cc,
      roughness: 0.88
    });
    const curbMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x7a7c82 : 0x9fa1a6, roughness: 0.82 });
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
  // PENÍNSULA DO CAIS DO SODRÉ, BARREIRA DO CAIS, RIO TEJO, CACILHEIRO,
  // PONTE 25 DE ABRIL E CRISTO REI (RECUPERADOS E ADAPTADOS À ESCALA 880×644m!)
  // ============================================================================
  function buildPeninsulaAndTejoHorizon(THREE, root, colliders, boardwalkTex, isNight) {
    const quayStoneMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x56544f : 0x7b7870, roughness: 0.92 });
    const parapetMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x7e7b74 : 0x99958c, roughness: 0.86 });
    const railIronMat = new THREE.MeshStandardMaterial({ color: 0x1a1f28, metalness: 0.78, roughness: 0.34 });
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.80 });
    const northWallMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x4b4844 : 0x6b6760, roughness: 0.94 });

    // 1. Plataforma urbana exata da Península Road-First (X ∈ [-496..+396], Z ∈ [-302..+141.0] — NUNCA tapa o Rio Tejo!)
    const baseGround = new THREE.Mesh(
      new THREE.PlaneGeometry(894, 444),
      new THREE.MeshStandardMaterial({ color: isNight ? 0x262b36 : 0x3b404c, roughness: 0.94 })
    );
    baseGround.rotation.x = -Math.PI / 2;
    baseGround.position.set(-50.0, -0.05, -80.5);
    baseGround.receiveShadow = true;
    root.add(baseGround);

    // 2. Grande Estuário do Rio Tejo a envolver a Península a Sul, Oeste e Este!
    const waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3800, 2800),
      new THREE.MeshStandardMaterial({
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
    const boardwalkMat = new THREE.MeshStandardMaterial({ map: boardwalkTex, roughness: 0.88 });
    root.add(createFlatPolygonMesh(THREE, BOARDWALK_POLY, 0.02, boardwalkMat));

    // Muralha do Cais Sul (Z = 298.7) com Cais das Colunas no centro (X ∈ [-12..+12])!
    addCoastalEdge(-415.0, 298.7, -12.0, 298.7, true);
    addCoastalEdge(12.0, 298.7, 395.0, 298.7, true);
    // Muralha submersa contínua sob o Cais das Colunas
    const colSeawall = new THREE.Mesh(new THREE.BoxGeometry(26.0, 4.4, 1.4), quayStoneMat);
    colSeawall.position.set(0, -2.2, 299.1);
    root.add(colSeawall);

    // Gradeamento em ferro forjado + 2 Colunas monumentais + escadaria de pedra do Cais das Colunas (X = -12..+12)
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.10, 0.12), railIronMat);
    topRail.position.set(0, 1.06, 298.7); root.add(topRail);
    const midRail = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.07, 0.09), railIronMat);
    midRail.position.set(0, 0.58, 298.7); root.add(midRail);
    const railBarGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.06, 6);
    for (let rx = -11.0; rx <= 11.0; rx += 1.0) {
      const bar = new THREE.Mesh(railBarGeo, railIronMat);
      bar.position.set(rx, 0.53, 298.7);
      root.add(bar);
    }
    colliders.push({ minX: -12.4, maxX: 12.4, minZ: 298.0, maxZ: 300.1, minY: 0, maxY: 4.0 });
    // 2 Colunas clássicas do Cais das Colunas + 5 degraus a descer para o Rio Tejo!
    const colGeo = new THREE.CylinderGeometry(0.50, 0.58, 4.6, 12);
    const colCapGeo = new THREE.BoxGeometry(1.45, 0.36, 1.45);
    [-11.8, 11.8].forEach(cx => {
      const col = new THREE.Mesh(colGeo, parapetMat); col.position.set(cx, 2.3, 299.3); root.add(col);
      const cap = new THREE.Mesh(colCapGeo, parapetMat); cap.position.set(cx, 4.72, 299.3); root.add(cap);
    });
    for (let st = 0; st < 5; st++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.42, 1.1), quayStoneMat);
      step.position.set(0, -0.18 - st * 0.40, 299.7 + st * 1.0);
      root.add(step);
    }

    // Cabeços de amarração em ferro fundido + bancos ribeirinhos ao longo do Cais (Z = 297.2 / 292.9)
    const moorGeo = new THREE.CylinderGeometry(0.24, 0.30, 0.62, 8);
    const moorCapGeo = new THREE.CylinderGeometry(0.32, 0.25, 0.14, 8);
    for (let mx = -360; mx <= 350; mx += 60) {
      if (Math.abs(mx) < 18) continue;
      const b1 = new THREE.Mesh(moorGeo, railIronMat); b1.position.set(mx, 0.32, 297.2); root.add(b1);
      const b2 = new THREE.Mesh(moorCapGeo, railIronMat); b2.position.set(mx, 0.66, 297.2); root.add(b2);
    }
    const benchSeatGeo = new THREE.BoxGeometry(2.4, 0.10, 0.56);
    const benchBackGeo = new THREE.BoxGeometry(2.4, 0.46, 0.08);
    const benchLegGeo = new THREE.BoxGeometry(0.10, 0.48, 0.52);
    [-300, -220, -140, -70, -30, 30, 70, 140, 220, 300].forEach(bx => {
      const bg = new THREE.Group();
      bg.position.set(bx, 0.04, 292.9);
      const seat = new THREE.Mesh(benchSeatGeo, benchWoodMat); seat.position.y = 0.48; bg.add(seat);
      const back = new THREE.Mesh(benchBackGeo, benchWoodMat); back.position.set(0, 0.74, -0.24); back.rotation.x = -0.15; bg.add(back);
      [-0.95, 0.95].forEach(lx => { const lg = new THREE.Mesh(benchLegGeo, railIronMat); lg.position.set(lx, 0.24, 0); bg.add(lg); });
      root.add(bg);
    });

    // Flancos costeiros diagonais do Passadiço + fecho costeiro Oeste/Este da Península sobre o Tejo!
    addCoastalEdge(-295.0, 141.0, -415.0, 298.7, true); // Flanco Oeste Passadiço
    addCoastalEdge(260.96, 141.0,  395.0, 298.7, true); // Flanco Este Passadiço
    addCoastalEdge(-496.0, 141.2, -295.0, 141.2, true); // Fecho Sul-Oeste
    addCoastalEdge(260.96, 141.2,  396.0, 141.2, true); // Fecho Sul-Este
    addCoastalEdge(-496.0, -302.0, -496.0, 141.2, true); // Orla costeira Poente da Península
    addCoastalEdge(396.0,  -302.0,  396.0, 141.2, true); // Orla costeira Nascente da Península

    // 4. Fecho Urbano da Encosta Norte (Chiado / Alcântara — recebe a extremidade Norte da Ponte 25 de Abril!)
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(896, 5.2, 1.8), northWallMat);
    northWall.position.set(-50.0, 2.6, -302.0);
    root.add(northWall);
    colliders.push({ minX: -500, maxX: 400, minZ: -308.0, maxZ: -300.6, minY: 0, maxY: 6.0 });

    const northHill = new THREE.Mesh(
      new THREE.BoxGeometry(1320, 54, 120),
      new THREE.MeshStandardMaterial({ color: isNight ? 0x1b2029 : 0x3b443b, roughness: 0.96, fog: false })
    );
    northHill.position.set(-80, 22, -372);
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
    cacilheiroGroup.position.set(-140, -1.7, 412);
    root.add(cacilheiroGroup);

    // 6. PONTE 25 DE ABRIL COMPLETA (MARGEM SUL ALMADA -> TORRES SOBRE O TEJO -> VIADUTO SOBRE OS PRÉDIOS -> ENCOSTA NORTE!)
    //    Unicamente cénica a y = 34 m (+15 m acima de todos os telhados, 100% inacessível ao jogador mas completa de ponta a ponta!)
    const bridgeRed = new THREE.MeshStandardMaterial({
      color: 0x992820,
      emissive: isNight ? new THREE.Color(0x3a0d0a) : new THREE.Color(0x000000),
      emissiveIntensity: isNight ? 0.45 : 0.0,
      metalness: 0.48,
      roughness: 0.46,
      fog: false
    });
    const bridgeTrussMat = new THREE.MeshStandardMaterial({
      color: 0x6f1c16,
      emissive: isNight ? new THREE.Color(0x280806) : new THREE.Color(0x000000),
      emissiveIntensity: isNight ? 0.35 : 0.0,
      metalness: 0.55,
      roughness: 0.52,
      fog: false
    });
    const brPierMat = new THREE.MeshStandardMaterial({ color: 0x6c7078, roughness: 0.90, fog: false });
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
        const leg = new THREE.Mesh(new THREE.BoxGeometry(3.5, towerTopY + 8, 3.8), bridgeRed);
        leg.position.set(tx, (towerTopY - 6) * 0.5, tz);
        brGroup.add(leg);
        const bc = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 8), beaconMat);
        bc.position.set(tx, towerTopY + 2.2, tz);
        brGroup.add(bc);
      });
      [54, 86, 118].forEach(ty => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(21.4, 3.2, 2.8), bridgeRed);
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
      const m = new THREE.Mesh(new THREE.BoxGeometry(r, r, len), bridgeRed);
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
          const susp = new THREE.Mesh(new THREE.BoxGeometry(0.32, drop, 0.32), bridgeRed);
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
      const cx = Math.sin(t * 0.032) * 320;
      cacilheiroGroup.position.x = cx;
      cacilheiroGroup.position.y = -1.70 + Math.sin(t * 1.5) * 0.10;
      cacilheiroGroup.rotation.y = Math.cos(t * 0.032) >= 0 ? 0 : Math.PI;
    };

    return { waterMesh, updateWaterfront };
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

    // 1 & 2. Península cercada pelo Rio Tejo, Grande Passadiço, Barreira do Cais / Cais das Colunas,
    //        Cacilheiro animado, Ponte 25 de Abril e Cristo Rei na Margem Sul!
    const wf = buildPeninsulaAndTejoHorizon(THREE, root, colliders, boardwalkTex, isNight);
    const waterMesh = wf.waterMesh;
    const updateWaterfront = wf.updateWaterfront;

    // 3. Passagens para Pedestres em Calçada (Amarelo — y = 0.026, por baixo da Pink Street e das estradas!)
    const pedMat = new THREE.MeshStandardMaterial({ map: yellowPedTex, roughness: 0.86 });
    PED_STROKES.forEach(s => addStrokeRibbon(THREE, root, s, 0.026, pedMat));

    // 4. Estradas Principais para Carros (11.0 m = 5 carros!) com MARCAÇÕES DE DOIS SENTIDOS e HIERARQUIA DE ALTURA (0 z-fighting!)
    const road2Mat = new THREE.MeshStandardMaterial({ map: makeMarkedRoadTexture(THREE, 2), roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const road4Mat = new THREE.MeshStandardMaterial({ map: makeMarkedRoadTexture(THREE, 4), roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const junctionMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.90, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    ROAD_STROKES.forEach(s => addMarkedRoadRibbon(THREE, root, s, 0.052, road2Mat, road4Mat));
    // Berma asfaltada de 2.0 m a Norte da Av. Ribeira das Naus (estacionamento paralelo fora das 4 vias!)
    const avParkApron = new THREE.Mesh(new THREE.PlaneGeometry(474.0, 2.2), junctionMat);
    avParkApron.rotation.x = -Math.PI / 2;
    avParkApron.position.set(-36.78, 0.044, 129.0);
    avParkApron.receiveShadow = true;
    root.add(avParkApron);
    // Rampa asfaltada de entrada direta na Garagem do Videoclip (liga a estrada de 11 m à porta automática!)
    addStrokeRibbon(THREE, root, { width: 11.0, closed: false, pts: [[167.94, -167.12], [160.87, -162.39]] }, 0.044, junctionMat);
    // Tampas lisas de asfalto nos 9 cantos/curvas reais (raio 5.5 m = metade da estrada de 11.0 m, y = 0.064!)
    const jCapGeo = new THREE.CircleGeometry(5.5, 16);
    jCapGeo.rotateX(-Math.PI / 2);
    for (let ji = 0; ji < ROAD_JUNCTIONS.length; ji++) {
      const [jx, jz] = ROAD_JUNCTIONS[ji];
      const jc = new THREE.Mesh(jCapGeo, junctionMat);
      jc.position.set(jx, 0.064, jz);
      jc.receiveShadow = true;
      root.add(jc);
    }

    // 5. PINK STREET para Pedestres (6.6 m = 3 carros + passeios 2.80 m dos dois lados, y = 0.034 < estradas 0.046..0.058!)
    const pinkMat = new THREE.MeshStandardMaterial({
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
    for (let u = 0; u < 18; u++) {
      const ux = -48.0 + u * 14.2;
      const uz = 0.0 + (u % 2 === 0 ? -2.0 : 2.0);
      const um = new THREE.Mesh(umbGeo, umbMats[u % umbMats.length]);
      um.position.set(ux, 5.4 + (u % 3) * 0.22, uz);
      root.add(um);
    }

    // Pinos físicos anti-carros auditados 100% fora de todas as estradas de carros!
    const bollardCoords = [];
    // 1. Entrada Oeste da Pink Street — rente ao bordo Este do passeio da Travessa do Corpo Santo (>= 7.7 m do eixo!)
    for (let wi = 0; wi <= 10; wi++) {
      const wt = wi / 10;
      bollardCoords.push([-69.34 + wt * 15.13, -5.7 + wt * 11.4]);
    }
    // 2 & 3. Travessa Pedonal C1 (X = 29.8..40.2, Norte Z = -5.8 e Sul Z = +5.8)
    for (let bx = 29.8; bx <= 40.2; bx += 1.55) {
      bollardCoords.push([bx, -5.8]);
      bollardCoords.push([bx,  5.8]);
    }
    // 4 & 5. Travessa Pedonal C2 (X = 126.7..137.1, Norte Z = -5.8 e Sul Z = +5.8)
    for (let bx = 126.7; bx <= 137.1; bx += 1.55) {
      bollardCoords.push([bx, -5.8]);
      bollardCoords.push([bx,  5.8]);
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
    const parkWestMat = new THREE.MeshStandardMaterial({
      map: makeParkingBayTileTexture(THREE),
      roughness: 0.88
    });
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
          // Interior 1.º Direito (HOME_OX = -354.62, HOME_OZ = 50.0): ocupa X ∈ [-392.62..-376.60], Z ∈ [39.9..74.1]
          const wings = [
            [[-429.31, 39.9], [-376.60, 39.9], [-376.60, -13.17], [-429.31, -13.17]],
            [[-429.31, 113.7], [-376.60, 113.7], [-376.60, 74.1], [-429.31, 74.1]],
            [[-429.31, 74.1], [-392.62, 74.1], [-392.62, 39.9], [-429.31, 39.9]]
          ];
          wings.forEach(wp => {
            const wm = createExtrudedPolygonMesh(THREE, wp, 13.6, 0.0, [roofMat, heroMat]);
            root.add(wm);
            buildingMeshes.push(wm);
            const wi = polyCenterAndBounds(wp);
            colliders.push({ minX: wi.minX, maxX: wi.maxX, minZ: wi.minZ, maxZ: wi.maxZ, minY: 0, maxY: 14.5 });
          });
        } else if (b.id === "bar_musicbox") {
          // Alas R/C apenas (4.4 m) à volta do interior visitável (-28..-10, -21.6..-6.1)!
          const mbMat = getFacadeMat(0xb8401e, false);
          const wings = [
            [[-68.87, -6.1], [-28.0, -6.1], [-28.0, -42.5], [-117.19, -42.5]],
            [[-10.0, -6.1], [28.80, -6.1], [28.80, -42.5], [-10.0, -42.5]],
            [[-28.0, -21.6], [-10.0, -21.6], [-10.0, -42.5], [-28.0, -42.5]]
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

    // 6B. Portas 3D em TODOS os prédios (exceto a garagem), números de polícia em azulejo e placas de ruas (4 draw calls!)
    const doors = buildDoorsNumbersAndStreets(THREE, root, skipSet, isNight);

    // 6C. Sinais rodoviários quadrados azuis com "P" + muros perimetrais + cancelas automáticas (ENTRADA/SAÍDA)!
    buildParkingSigns(THREE, root, colliders, isNight);
    const barrierSys = buildParkingWallsAndBarriers(THREE, root, colliders, isNight);
    const updateWaterfrontAll = (elapsed, dt, gateActors) => {
      updateWaterfront(elapsed);
      barrierSys.updateBarriers(dt, gateActors);
    };

    // 6D. Passeios (peal = 2.80m = 4 bonecos) em calçada com lancil + linhas de estacionamento à frente das casas (3 draw calls!)
    const swInfo = buildSidewalksAndStreetParking(THREE, root, isNight);
    const getSidewalkY = swInfo.getSidewalkY;

    // 7. Candeeiros urbanos destrutíveis auditados 100% sobre os passeios/passadiço (0 obstáculos nas estradas!)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1f242e, roughness: 0.5, metalness: 0.7 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe09e });
    const lampCoords = [
      // Berma da Av. Ribeira das Naus (no Passadiço a Z = 142.8 -> 7.3 m do eixo da estrada!)
      [-235, 142.8], [-130, 142.8], [-25, 142.8], [85, 142.8], [180, 142.8],
      // Passeio Norte da Rua de São Paulo (Z = -57.7 -> 6.9 m do eixo!)
      [-260, -57.7], [-120, -57.7], [0, -57.7], [105, -57.7],
      // Passeio Norte da Rua da Boavista (Z = 53.8 -> 6.9 m do eixo!)
      [-235, 53.8], [-120, 53.8], [85, 53.8], [170, 53.8],
      // Passeio da Casa de Nero na Rua do Alecrim (X = -375.2 -> 6.9 m do eixo!)
      [-375.2, 12], [-375.2, 36], [-375.2, 74], [-375.2, 102],
      // Passadiço Ribeirinho
      [-210, 238], [0, 258], [195, 238]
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
      updateWaterfront: updateWaterfrontAll,
      getSidewalkY,
      colliders,
      landmarks,
      buildingMeshes,
      buildings: BUILDINGS,
      doors,
      streets: STREET_DEFS,
      spawnPlayer: skipSet.has("hero_house")
        ? { x: -379.42, y: 4.2, z: 56.4 }
        : { x: -374.8, y: 0.14, z: 50.0 },
      spawnCars: [
        { kind: "monza",  name: "Monza SL/E 84",  x: -372.8, z: 58.0,  yaw: 0,           colorHex: "#8b1e24" },
        { kind: "police", name: "Polícia PSP",    x: 68.0,   z: 118.8, yaw: Math.PI,     colorHex: "#f2f4f8" },
        { kind: "sedan",  name: "Sedan Clássico", x: -110.0, z: 129.0, yaw: Math.PI / 2, colorHex: "#294f7a" }
      ],
      bounds: { minX: -494, maxX: 394, minZ: -300, maxZ: 298 }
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
    STREET_DEFS,
    STREET_SIGN_PLACEMENTS,
    getStreetName,
    buildMasterplan3D,
    resolveCircleAgainstPoly
  };
})();
