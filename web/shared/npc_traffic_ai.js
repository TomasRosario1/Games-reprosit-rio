/* ============================================================================
   NPC TRAFFIC, PARKING LOT & DRIVER-PEDESTRIAN LIFECYCLE AI (NOVO MAPA PRINCIPAL)
   Circuito fechado de estradas do Masterplan 2D→3D (840m × 860m):
     • Av. Sul (junto ao Parque Sul 30×10 e Passadiço das 9 Barracas)
     • Ligação Vertical Este (Tasca do Cais)
     • Rua Centro-Sul & Rua Diagonal Interior (junto à Pensão Amor)
     • Ligação Vertical Oeste (mesmo à porta da Casa de Nero 1.º Direito)
     • Curva Noroeste (junto ao Parque Oeste) & Rua Norte (acesso Garagem)
   Otimizado para PCs mais fracos (LOD de pose/rodas à distância, 0 teletransportes).
   ============================================================================ */
window.NPCTrafficAI = (() => {
  "use strict";

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  // ============================================================================
  // 1. REDE RODOVIÁRIA CONTÍNUA & FECHADA (8.80m 2v + 2×1.85m pial = 12.50m; Av. Ribeira 10.65m 4v + 1.85m pial = 12.50m · MÃO DIREITA!)
  // ============================================================================
  const ROAD_NODES = {
    // Avenida Ribeira das Naus (4 VIAS = 10.65m · Z = 124.68) — Sentido Este (+X: Via 3 Z=126.01 + Via 4 Z=128.67)
    av_e_w0:      { x: -260.00, z: 126.01, spd: 12.2, next: ["av_e_w1"] },
    av_e_w1:      { x: -130.00, z: 126.01, spd: 12.8, next: ["av_e_mid"] },
    av_e_mid:     { x: -10.00,  z: 126.01, spd: 12.5, next: ["av_e_e1"] },
    av_e_e1:      { x: 105.00,  z: 126.01, spd: 11.8, next: ["av_e_end"] },
    av_e_end:     { x: 190.72,  z: 126.01, spd: 8.4,  next: ["east_n_mid"] },

    av_e2_w0:     { x: -260.00, z: 128.67, spd: 11.0, next: ["av_e2_w1"] },
    av_e2_w1:     { x: -130.00, z: 128.67, spd: 11.5, next: ["av_e2_mid"] },
    av_e2_mid:    { x: 15.00,   z: 128.67, spd: 11.2, next: ["av_e2_e1"] },
    av_e2_e1:     { x: 125.00,  z: 128.67, spd: 10.8, next: ["av_e2_end"] },
    av_e2_end:    { x: 190.72,  z: 128.67, spd: 8.2,  next: ["east_n_mid"] },

    // Rua Bernardino Costa (2 VIAS · 8.80m · X = 188.57) — Sentido Norte (mão direita: X = +190.72)
    east_n_mid:   { x: 190.72,  z: 90.00,  spd: 9.8,  next: ["east_n_top"] },
    east_n_top:   { x: 190.72,  z: 57.10,  spd: 8.4,  next: ["cs_w_e0", "boavista_e_east"] },
    boavista_e_east: { x: 238.69, z: 56.74, spd: 8.4, next: ["el_ccw_s"] },

    // Anel Este (Calçada do Ferragial · 2 VIAS · 8.80m) — Sentido Anti-Horário (Mão Direita Exterior!)
    el_ccw_s:     { x: 281.90,  z: 27.87,  spd: 9.2,  next: ["el_ccw_se"] },
    el_ccw_se:    { x: 325.71,  z: -3.98,  spd: 7.6,  next: ["el_ccw_e"] },
    el_ccw_e:     { x: 285.47,  z: -64.20, spd: 9.2,  next: ["el_ccw_ne"] },
    el_ccw_ne:    { x: 242.26,  z: -125.02,spd: 7.6,  next: ["el_ccw_nw"] },
    el_ccw_nw:    { x: 185.77,  z: -87.28, spd: 9.2,  next: ["north_w_e0"] },

    // Rua da Boavista (2 VIAS · 8.80m · Z = 54.95) — Sentido Oeste (mão direita: Z = +52.80)
    cs_w_e0:      { x: 165.00,  z: 52.80,  spd: 11.0, next: ["cs_w_mid"] },
    cs_w_mid:     { x: 85.00,   z: 52.80,  spd: 11.5, next: ["cs_w_diag"] },
    cs_w_diag:    { x: 5.38,    z: 53.23,  spd: 9.4,  next: ["cs_w_w1", "diag_nw_1"] },
    cs_w_w1:      { x: -135.00, z: 52.80,  spd: 11.5, next: ["cs_w_rem", "cs_w_end"] },
    cs_w_rem:     { x: -264.30, z: 52.80,  spd: 8.8,  next: ["west_inner_s"] },
    cs_w_end:     { x: -368.50, z: 52.80,  spd: 8.6,  next: ["west_s_turn"] },

    // Travessa do Corpo Santo Diagonal (2 VIAS · 8.80m) — Sentido Noroeste ((5.38,53.23) -> (-132.23,-49.47))
    diag_nw_1:    { x: -63.43,  z: 1.88,   spd: 9.4,  next: ["diag_nw_2", "carv_w_e"] },
    diag_nw_2:    { x: -132.23, z: -49.47, spd: 8.8,  next: ["north_w_w1"] },

    // Rua Nova do Carvalho (Oeste) (2 VIAS · 8.80m · Z = 1.15) — Sentido Oeste (Z=-1.00) & Sentido Este (Z=+3.30)
    carv_w_e:     { x: -72.00,  z: -1.00,  spd: 9.0,  next: ["carv_w_mid"] },
    carv_w_mid:   { x: -215.00, z: -1.00,  spd: 10.6, next: ["carv_w_w"] },
    carv_w_w:     { x: -368.50, z: -1.00,  spd: 8.4,  next: ["west_s_home"] },

    carv_e_w:     { x: -364.20, z: 3.30,   spd: 8.8,  next: ["carv_e_mid"] },
    carv_e_mid:   { x: -215.00, z: 3.30,   spd: 10.6, next: ["carv_e_end"] },
    carv_e_end:   { x: -69.50,  z: 3.30,   spd: 8.6,  next: ["diag_se_2", "diag_nw_2"] },

    // Rua de São Paulo (2 VIAS · 8.80m · Z = -47.75) — Sentido Oeste (mão direita: Z = -49.90)
    north_w_e0:   { x: 129.29,  z: -49.54, spd: 10.0, next: ["north_w_mid"] },
    north_w_mid:  { x: -60.00,  z: -49.90, spd: 11.4, next: ["north_w_w1"] },
    north_w_w1:   { x: -308.19, z: -49.54, spd: 9.2,  next: ["nw_curve_s"] },
    nw_curve_s:   { x: -337.86, z: -29.92, spd: 8.2,  next: ["west_s_n"] },

    // Rua do Alecrim · Casa de Nero (2 VIAS · 8.80m · X = -366.35) — Sentido Sul (mão direita: X = -368.50)
    west_s_n:     { x: -368.50, z: -9.50,  spd: 9.6,  next: ["west_s_home", "carv_w_w"] },
    west_s_home:  { x: -368.50, z: 32.00,  spd: 10.0, next: ["west_s_turn"] },
    west_s_turn:  { x: -368.50, z: 126.01, spd: 8.4,  next: ["av_e_w0", "av_e2_w0"] },

    // Rua dos Remolares & Rua do Alecrim — Sentido Norte (mão direita: X = -260.00 / -364.20)
    west_inner_s: { x: -264.30, z: 90.00,  spd: 9.2,  next: ["west_inner_s2"] },
    west_inner_s2:{ x: -264.30, z: 126.01, spd: 8.4,  next: ["av_e_w0", "av_e2_w0"] },

    west_n_s:     { x: -260.00, z: 90.00,  spd: 9.6,  next: ["west_inner_n"] },
    west_inner_n: { x: -260.00, z: 57.10,  spd: 8.8,  next: ["cs_e_w0"] },

    west_n_alec:  { x: -364.20, z: 120.68, spd: 8.8,  next: ["west_n_home"] },
    west_n_home:  { x: -364.20, z: 57.10,  spd: 9.8,  next: ["cs_e_w0", "west_n_0"] },
    west_n_0:     { x: -364.20, z: 3.30,   spd: 9.4,  next: ["carv_e_w", "west_n_top"] },
    west_n_top:   { x: -365.16, z: -6.71,  spd: 8.6,  next: ["nw_curve_n"] },
    nw_curve_n:   { x: -335.49, z: -26.33, spd: 8.2,  next: ["north_e_w0"] },

    // Rua de São Paulo (2 VIAS · 8.80m · Z = -47.75) — Sentido Este (mão direita: Z = -45.60) + Anel Este Horário
    north_e_w0:   { x: -305.81, z: -45.96, spd: 10.0, next: ["north_e_diag"] },
    north_e_diag: { x: -134.81, z: -46.03, spd: 9.6,  next: ["diag_se_1", "north_e_mid"] },
    north_e_mid:  { x: 18.00,   z: -45.60, spd: 11.2, next: ["north_e_end"] },
    north_e_end:  { x: 131.67,  z: -45.96, spd: 8.6,  next: ["el_cw_nw"] },
    el_cw_nw:     { x: 188.16,  z: -83.70, spd: 9.2,  next: ["el_cw_ne"] },
    el_cw_ne:     { x: 241.66,  z: -122.04,spd: 7.6,  next: ["el_cw_e"] },
    el_cw_e:      { x: 281.90,  z: -61.82, spd: 9.2,  next: ["el_cw_se"] },
    el_cw_se:     { x: 322.13,  z: -1.60,  spd: 7.6,  next: ["el_cw_s"] },
    el_cw_s:      { x: 279.52,  z: 24.29,  spd: 9.2,  next: ["el_cw_exit"] },
    el_cw_exit:   { x: 236.31,  z: 52.80,  spd: 8.4,  next: ["cs_w_e0", "boavista_w_south"] },
    boavista_w_south: { x: 186.42, z: 57.10, spd: 8.4, next: ["east_s_mid"] },

    // Travessa do Corpo Santo Diagonal (2 VIAS · 8.80m) — Sentido Sudeste ((-134.81,-46.03) -> (2.80,56.67))
    diag_se_1:    { x: -66.00,  z: 5.32,   spd: 9.6,  next: ["diag_se_2"] },
    diag_se_2:    { x: 2.80,    z: 56.67,  spd: 8.8,  next: ["cs_e_mid"] },

    // Rua da Boavista (2 VIAS · 8.80m · Z = 54.95) — Sentido Este (mão direita: Z = +57.10)
    cs_e_w0:      { x: -160.00, z: 57.10,  spd: 11.5, next: ["cs_e_mid"] },
    cs_e_mid:     { x: 40.00,   z: 57.10,  spd: 11.2, next: ["cs_e_end"] },
    cs_e_end:     { x: 186.42,  z: 57.10,  spd: 8.6,  next: ["east_s_mid", "boavista_e_east"] },

    // Rua Bernardino Costa (2 VIAS · 8.80m · X = 188.57) — Sentido Sul (mão direita: X = +186.42)
    east_s_mid:   { x: 186.42,  z: 92.00,  spd: 9.6,  next: ["east_s_turn1", "east_s_turn2"] },
    east_s_turn1: { x: 186.42,  z: 120.68, spd: 8.2,  next: ["av_w_e0"] },
    east_s_turn2: { x: 186.42,  z: 123.34, spd: 8.2,  next: ["av_w2_e0"] },

    // Avenida Ribeira das Naus (4 VIAS = 10.65m · Z = 124.68) — Sentido Oeste (-X: Via 1 Z=120.68 + Via 2 Z=123.34)
    av_w_e0:      { x: 165.00,  z: 120.68, spd: 10.6, next: ["av_w_park"] },
    av_w_park:    { x: 98.00,   z: 120.68, spd: 9.4,  next: ["av_w_mid"], isParkGateApproachW: true },
    av_w_mid:     { x: -40.00,  z: 120.68, spd: 11.5, next: ["av_w_w1"] },
    av_w_w1:      { x: -165.00, z: 120.68, spd: 11.5, next: ["av_w_end", "west_n_alec"] },
    av_w_end:     { x: -260.00, z: 120.68, spd: 8.4,  next: ["west_n_s"] },

    av_w2_e0:     { x: 165.00,  z: 123.34, spd: 12.0, next: ["av_w2_mid"] },
    av_w2_mid:    { x: 10.00,   z: 123.34, spd: 12.6, next: ["av_w2_w1"] },
    av_w2_w1:     { x: -165.00, z: 123.34, spd: 12.2, next: ["av_w2_end", "west_n_alec"] },
    av_w2_end:    { x: -260.00, z: 123.34, spd: 8.4,  next: ["west_n_s"] }
  };

  // ============================================================================
  // 2. LUGARES DE ESTACIONAMENTO (PARQUE SUL 30×10 · CANCELAS ENTRADA X=82.25 / SAÍDA X=75.05)
  // ============================================================================
  function createParkingBays() {
    const bays = [];

    // A. PARQUE DE ESTACIONAMENTO SUL (X: +36.29..+121.00, Z: +89.40..+117.50 · ENTRADA X=82.25 / SAÍDA X=75.05!)
    [48, 58, 68, 88, 98, 108].forEach((bx, i) => {
      bays.push({
        id: `park_s_${i + 1}`,
        lot: "south_park",
        x: bx, z: 111.2, yaw: 0,
        approachTriggerNode: "av_w_park",
        approachTriggerNodeW: "av_w_park",
        approachPath: [
          { x: 82.25, z: 120.2, spd: 5.5 },
          { x: 82.25, z: 113.0, spd: 4.6 },
          { x: 82.25, z: 103.4, spd: 4.4 },
          { x: bx,    z: 103.4, spd: 4.2 },
          { x: bx,    z: 108.0, spd: 3.0 },
          { x: bx,    z: 111.2, spd: 2.2 }
        ],
        unparkReversePt: { x: bx, z: 103.4 },
        exitPath: [
          { x: 75.05, z: 103.4, spd: 4.4 },
          { x: 75.05, z: 115.0, spd: 4.8 },
          { x: 65.00, z: 120.68,spd: 7.0 }
        ],
        exitRoadNode: "av_w_mid",
        pedExitNode: "park_s_gate",
        occupant: null
      });
    });

    // Fila interior Norte do Parque Sul (Z = 95.4, frente para Norte)
    [52, 68, 90, 104].forEach((bx, i) => {
      bays.push({
        id: `park_n_${i + 1}`,
        lot: "south_park",
        x: bx, z: 95.4, yaw: Math.PI,
        approachTriggerNode: "av_w_park",
        approachTriggerNodeW: "av_w_park",
        approachPath: [
          { x: 82.25, z: 120.2, spd: 5.5 },
          { x: 82.25, z: 103.4, spd: 4.6 },
          { x: bx,    z: 103.4, spd: 4.2 },
          { x: bx,    z: 98.4,  spd: 3.0 },
          { x: bx,    z: 95.4,  spd: 2.2 }
        ],
        unparkReversePt: { x: bx, z: 103.4 },
        exitPath: [
          { x: 75.05, z: 103.4, spd: 4.4 },
          { x: 75.05, z: 115.0, spd: 4.8 },
          { x: 65.00, z: 120.68,spd: 7.0 }
        ],
        exitRoadNode: "av_w_mid",
        pedExitNode: "park_s_gate",
        occupant: null
      });
    });

    // B. PARQUE DE ESTACIONAMENTO OESTE (poly [[-425.31,-54],[-425.31,-13.17],[-372.60,-13.17],[-311.08,-54]])
    // Metade Oeste reservada a carros estacionados; metade Este livre para os 4 lugares AI + corredor x=-374!
    [
      { id: "park_w_1", x: -386.0, z: -22.5, yaw: Math.PI * 0.5 },
      { id: "park_w_2", x: -386.0, z: -30.5, yaw: Math.PI * 0.5 },
      { id: "park_w_3", x: -364.0, z: -36.5, yaw: -Math.PI * 0.5 },
      { id: "park_w_4", x: -355.0, z: -44.0, yaw: -Math.PI * 0.5 }
    ].forEach(wb => {
      bays.push({
        id: wb.id,
        lot: "west_park",
        x: wb.x, z: wb.z, yaw: wb.yaw,
        approachTriggerNode: "nw_curve_s",
        approachTriggerNodeW: "nw_curve_n",
        approachPath: [
          { x: -358.0, z: -22.0, spd: 5.0 },
          { x: -374.0, z: -24.0, spd: 4.5 },
          { x: -374.0, z: wb.z,  spd: 4.0 },
          { x: wb.x,   z: wb.z,  spd: 2.2 }
        ],
        unparkReversePt: { x: -374.0, z: wb.z },
        exitPath: [
          { x: -374.0, z: -20.0, spd: 4.4 },
          { x: -366.5, z: -13.0, spd: 4.8 },
          { x: -368.5, z: -6.0,  spd: 6.8 }
        ],
        exitRoadNode: "west_s_n",
        pedExitNode: "park_w_gate",
        occupant: null
      });
    });

    return bays;
  }

  // ============================================================================
  // 3. REDE PEDONAL DE PASSEIOS EXATA (2 PARQUES -> PASSADIÇO -> PINK STREET -> CASA DE NERO -> BARES)
  // ============================================================================
  const PED_NODES = {
    park_s_gate:  { x: 78.65,  z: 118.4, links: ["passadico_c", "trav_s_e"] },
    park_w_gate:  { x: -372.0, z: -13.0, links: ["alecrim_n", "carv_ped_w"] },
    alecrim_n:    { x: -371.4, z: 22.0,  links: ["park_w_gate", "alecrim_home"], poi: "Rua do Alecrim Norte" },
    alecrim_home: { x: -371.4, z: 54.0,  links: ["alecrim_n", "passadico_w"], poi: "Rua do Alecrim · Casa de Nero" },
    carv_ped_w:   { x: -245.0, z: 6.5,   links: ["park_w_gate", "ps_w"], poi: "Rua Nova do Carvalho Oeste" },
    passadico_c:  { x: 78.65,  z: 150.0, links: ["park_s_gate", "passadico_w", "passadico_e"], poi: "Passadiço do Tejo" },
    passadico_w:  { x: -120.0, z: 150.0, links: ["passadico_c", "alecrim_home"], poi: "Barracas Ribeirinhas Oeste" },
    passadico_e:  { x: 185.0,  z: 150.0, links: ["passadico_c", "tasca_front"], poi: "Barracas Ribeirinhas Este" },
    tasca_front:  { x: 193.9,  z: 112.0, links: ["passadico_e"], poi: "Tasca do Cais" },
    trav_s_e:     { x: 32.54,  z: 88.0,  links: ["park_s_gate", "cs_ped_mid"] },
    cs_ped_mid:   { x: 32.54,  z: 28.0,  links: ["trav_s_e", "ps_mid", "ps_w"] },
    ps_w:         { x: -19.0,  z: -1.35, links: ["cs_ped_mid", "ps_mid", "carv_ped_w"], poi: "Esplanada Music Box" },
    ps_mid:       { x: 78.0,   z: -1.35, links: ["cs_ped_mid", "ps_w", "ps_e"], poi: "Pink Street" },
    ps_e:         { x: 196.0,  z: -1.35, links: ["ps_mid"], poi: "Entrada Elecuente" }
  };

  const CITY_POIS = Object.keys(PED_NODES).filter(k => !!PED_NODES[k].poi);

  function findPedPath(startKey, goalKey) {
    if (!PED_NODES[startKey] || !PED_NODES[goalKey]) return [];
    if (startKey === goalKey) return [PED_NODES[goalKey]];
    const queue = [[startKey]];
    const visited = new Set([startKey]);
    while (queue.length > 0) {
      const path = queue.shift();
      const cur = path[path.length - 1];
      const links = PED_NODES[cur].links || [];
      for (let i = 0; i < links.length; i++) {
        const nxt = links[i];
        if (visited.has(nxt)) continue;
        const np = path.concat(nxt);
        if (nxt === goalKey) return np.map(k => ({ ...PED_NODES[k], key: k }));
        visited.add(nxt);
        queue.push(np);
      }
    }
    return [PED_NODES[goalKey]];
  }

  function nearestPedNodeKey(x, z) {
    let best = "park_s_gate", bestD = 1e9;
    for (const k in PED_NODES) {
      const n = PED_NODES[k];
      const d = Math.hypot(n.x - x, n.z - z);
      if (d < bestD) { bestD = d; best = k; }
    }
    return best;
  }

  // ============================================================================
  // 4. CONTROLADOR PRINCIPAL DE TRÁFEGO, ESTACIONAMENTO & CONDUTORES NPC
  // ============================================================================
  function createManager(env) {
    const {
      THREE, vehicles, npcs, player,
      getCarGroundY, getNPCGroundY, isHumanSpotClear,
      resolveCollisions, showNpcChatter
    } = env;

    const bays = createParkingBays();
    const agents = [];
    let trafficClock = 0;
    let recycleTimer = 0;
    const MAX_PER_LOT = 2;
    const PARKING_STATES = new Set(["parking_in", "exiting_car", "walking_city", "lingering", "returning_to_car", "unparking"]);

    // Índice pré-calculado de nós de estrada com direção exata da faixa (usado pelo Anel de Tráfego GTA!)
    const NODE_LIST = Object.keys(ROAD_NODES).map(key => {
      const n = ROAD_NODES[key];
      const nextKey = (n.next && n.next[0]) ? n.next[0] : key;
      const nn = ROAD_NODES[nextKey] || n;
      const yaw = (nn !== n) ? Math.atan2(nn.x - n.x, nn.z - n.z) : 0;
      return { key, x: n.x, z: n.z, spd: n.spd || 10.5, nextKey, yaw };
    });

    function countAgentsInLot(lotName) {
      let c = 0;
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        if (a.bay && a.bay.lot === lotName && PARKING_STATES.has(a.state)) c++;
      }
      return c;
    }

    function isNodeSpotFree(nx, nz, ignoreCar, minVehGap = 16.0) {
      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        if (!v || v === ignoreCar || !v.pos) continue;
        if (Math.hypot(v.pos.x - nx, v.pos.z - nz) < minVehGap) return false;
      }
      return true;
    }

    function getCameraForwardXZ(camera) {
      if (!camera || !camera.getWorldDirection || !THREE?.Vector3) return null;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const len = Math.hypot(dir.x, dir.z);
      if (len < 0.05) return null;
      return { x: dir.x / len, z: dir.z / len };
    }

    function placeAgentAtRingNode(ag, refPos, camFwd, minR, maxR, preferOffscreen = true) {
      const car = ag.car;
      if (!car || !refPos) return false;
      let bestNode = null;
      let bestScore = -1e9;
      for (let i = 0; i < NODE_LIST.length; i++) {
        const nd = NODE_LIST[i];
        const dx = nd.x - refPos.x, dz = nd.z - refPos.z;
        const d = Math.hypot(dx, dz);
        if (d < minR || d > maxR) continue;
        if (!isNodeSpotFree(nd.x, nd.z, car, 16.0)) continue;
        let score = 100 - Math.abs(d - ((minR + maxR) * 0.5)) + (Math.random() * 22);
        if (preferOffscreen && camFwd) {
          const dot = (dx * camFwd.x + dz * camFwd.z) / Math.max(1, d);
          if (dot > 0.55) score -= 55; // prefere entrar fora do centro da câmara
        }
        if (score > bestScore) { bestScore = score; bestNode = nd; }
      }
      if (!bestNode) return false;
      const gy = getCarGroundY(bestNode.x, bestNode.z);
      car.pos.set(bestNode.x, gy, bestNode.z);
      car.yaw = bestNode.yaw;
      car.speed = bestNode.spd * 0.88;
      car.vx = Math.sin(car.yaw) * car.speed;
      car.vz = Math.cos(car.yaw) * car.speed;
      if (car.group) {
        car.group.position.copy(car.pos);
        car.group.rotation.y = car.yaw;
        car.group.visible = !car._trafficCulled;
      }
      ag.nodeKey = bestNode.nextKey;
      ag.plannedNextKey = pickPlannedNext(bestNode.nextKey);
      ag.forcedBlinker = null;
      ag.waitBlockedTimer = 0;
      ag.pedYieldTimer = 0;
      setCarLights(car, true, false);
      if (ag.npc) {
        ag.npc.inCar = true;
        poseNPCInCar(ag.npc, car, "driving", 1, 1, 0);
      }
      return true;
    }

    function recycleDistantTraffic(refPos, camera = null) {
      if (!refPos) return;
      const camFwd = getCameraForwardXZ(camera);
      for (let i = 0; i < agents.length; i++) {
        const ag = agents[i];
        const car = ag.car;
        if (!car || ag.state !== "cruising" || car.policePursuit || car._trafficCulled) continue;
        if (car.knockVelTimer > 0) continue;
        const d = Math.hypot(car.pos.x - refPos.x, car.pos.z - refPos.z);
        const stuckFar = ag.waitBlockedTimer > 7.5 && d > 48;
        if (d > 135 || stuckFar) {
          placeAgentAtRingNode(ag, refPos, camFwd, 46, 112, true);
        }
      }
    }

    function seedAroundPlayer(refPos, camera = null) {
      if (!refPos) return;
      const camFwd = getCameraForwardXZ(camera);
      let moved = 0;
      for (let i = 0; i < agents.length && moved < 9; i++) {
        const ag = agents[i];
        const car = ag.car;
        if (!car || ag.state !== "cruising" || car.policePursuit || car._trafficCulled) continue;
        const d = Math.hypot(car.pos.x - refPos.x, car.pos.z - refPos.z);
        if (d > 115) {
          if (placeAgentAtRingNode(ag, refPos, camFwd, 38, 108, false)) moved++;
        }
      }
    }

    // Semáforos e prioridades nos 4 cruzamentos principais (Av. Ribeira das Naus x Rua da Boavista)
    const INTERSECTIONS = [
      { id: "naus_w", x: -262.15, z: 124.68 },
      { id: "naus_e", x: 188.57,  z: 124.68 },
      { id: "boav_w", x: -262.15, z: 54.95 },
      { id: "boav_e", x: 188.57,  z: 54.95 }
    ];

    function getTrafficLightState(t = trafficClock) {
      const cyc = ((t % 18.0) + 18.0) % 18.0;
      if (cyc < 7.5)  return { ew: "green",  ns: "red",    phase: cyc };
      if (cyc < 9.0)  return { ew: "yellow", ns: "red",    phase: cyc };
      if (cyc < 16.5) return { ew: "red",    ns: "green",  phase: cyc };
      return { ew: "red", ns: "yellow", phase: cyc };
    }

    function pickPlannedNext(nodeKey) {
      const n = ROAD_NODES[nodeKey];
      const lst = (n && n.next && n.next.length) ? n.next : ["av_e_w0"];
      return lst.length === 1 ? lst[0] : lst[Math.floor(Math.random() * lst.length)];
    }

    function setCarLights(car, on, braking = false) {
      if (!car) return;
      const alive = (car.health === undefined || car.health > 0.5);
      const active = on && alive;
      const bothHeadBroken = !!(car.headBrokenL && car.headBrokenR);
      const h = (active && !bothHeadBroken) ? 1 : 0;
      if (car.headMat) { car.headMat.color.set(0xffecc7); car.headMat.opacity = 0.92 * h; }
      if (car.beamMat) car.beamMat.opacity = 0.16 * h;
      if (car.roadGlowMat) car.roadGlowMat.opacity = 0.14 * h;
      if (car.headHaloMat) car.headHaloMat.opacity = 0.34 * h;
      if (car.tailMat) {
        car.tailMat.color.set(braking ? 0xff2a3c : 0xcc1f2a);
        car.tailMat.opacity = active ? (braking ? 0.98 : 0.88) : 0;
      }
      if (car.tailHaloMat) car.tailHaloMat.opacity = active ? (braking ? 0.48 : 0.20) : 0;
    }

    function pickFreeBay(preferParkingLot = true, onlyAtNode = null) {
      let candidates = bays.filter(b => !b.occupant);
      if (onlyAtNode) {
        candidates = candidates.filter(b => b.approachTriggerNode === onlyAtNode || b.approachTriggerNodeW === onlyAtNode);
      }
      if (candidates.length === 0) return null;

      candidates = candidates.filter(b => {
        if (b.lot && countAgentsInLot(b.lot) >= MAX_PER_LOT) return false;
        for (let i = 0; i < vehicles.length; i++) {
          const v = vehicles[i];
          if (Math.hypot(v.pos.x - b.x, v.pos.z - b.z) < 3.2) return false;
        }
        return true;
      });
      if (candidates.length === 0) return null;

      const lotBays = candidates.filter(b => b.lot === "south_park" || b.lot === "west_park");
      const streetBays = candidates.filter(b => b.lot === "street");

      if (preferParkingLot && lotBays.length > 0 && (streetBays.length === 0 || Math.random() < 0.85)) {
        return lotBays[Math.floor(Math.random() * lotBays.length)];
      }
      if (streetBays.length > 0 && Math.random() < 0.35) {
        return streetBays[Math.floor(Math.random() * streetBays.length)];
      }
      if (lotBays.length > 0) return lotBays[Math.floor(Math.random() * lotBays.length)];
      return candidates[Math.floor(Math.random() * candidates.length)];
    }

    function poseNPCInCar(npc, car, phase, t, side, steer) {
      if (!npc || !car || !window.PlayerLocomotion) return;
      const vState = { phase, t, vehicle: car, side, steer: steer || 0, speed: car.speed || 0 };
      const mp = window.PlayerLocomotion.computeVehicleMountPose(vState);
      const wp = window.PlayerLocomotion.vehicleLocalToWorld(car, mp.localX, mp.localY, mp.localZ);
      npc.pos.set(wp.x, wp.y, wp.z);
      npc.group.position.set(wp.x, wp.y, wp.z);
      npc.group.rotation.y = car.yaw + mp.localYaw;
      npc.group.visible = true;
      if (npc.model) {
        npc.model.position.set(0, 0, 0);
        npc.model.rotation.set(phase === "driving" ? (car.pitch || 0) * 0.35 : 0, 0, 0);
        npc.model.scale.set(1, 1, 1);
      }
      if (npc.rig && npc.rig.hasBones) {
        window.PlayerLocomotion.applyVehiclePoseThree(npc.rig, vState, THREE);
      }
      if (window.PlayerLocomotion.enforceHeadInsideCabinThree) {
        window.PlayerLocomotion.enforceHeadInsideCabinThree(npc.group, npc.rig, car, THREE, mp.insideWeight);
        npc.pos.copy(npc.group.position);
      }
    }

    function releaseNPCToStreet(npc, car, side, shoutLine = null) {
      if (!npc) return;
      const spec = window.PlayerLocomotion.getVehicleSeatSpec(car);
      const exitPt = car
        ? window.PlayerLocomotion.vehicleLocalToWorld(car, (spec.doorX + 0.28) * side, 0, spec.doorZ)
        : { x: npc.pos.x, z: npc.pos.z };
      npc.pos.set(exitPt.x, getNPCGroundY(exitPt.x, exitPt.z), exitPt.z);
      if (resolveCollisions) resolveCollisions(npc.pos, 0.42);
      if (npc.rig) window.PlayerLocomotion.resetRigThree(npc.rig);
      if (npc.model) {
        npc.model.position.set(0, 0, 0);
        npc.model.rotation.set(0, 0, 0);
        npc.model.scale.set(1, 1, 1);
      }
      npc.group.position.copy(npc.pos);
      npc.group.visible = true;
      npc.inCar = false;
      if (shoutLine && showNpcChatter) showNpcChatter(npc.name, shoutLine);
    }

    function registerDriverCar(opts) {
      const { car, npc, startMode = "cruising", startNode = "av_e_w0", parkBayId = null, wantParkDelay = 24, walkStayTime = 24 } = opts;
      const agent = {
        id: agents.length + 1,
        car,
        npc,
        state: startMode,
        nodeKey: startNode,
        pathQueue: [],
        pathIdx: 0,
        bay: null,
        wantParkTimer: wantParkDelay,
        stayTimer: walkStayTime,
        mountT: 0,
        mountSide: 1,
        steerSmoothed: 0,
        waitBlockedTimer: 0,
        pedYieldTimer: 0,
        pedPath: [],
        pedIdx: 0,
        pedGoalKey: null
      };

      car.ai = true;
      car.aiAgent = agent;
      npc.driverAgent = agent;
      npc.mode = "driver_ai";

      if (startMode === "walking_city" || startMode === "returning_to_car") {
        const bay = bays.find(b => b.id === parkBayId && !b.occupant) || pickFreeBay(true);
        if (bay) {
          bay.occupant = agent;
          agent.bay = bay;
          car.pos.set(bay.x, getCarGroundY(bay.x, bay.z), bay.z);
          car.yaw = bay.yaw;
          car.speed = 0; car.vx = 0; car.vz = 0;
          car.group.rotation.y = car.yaw;
          setCarLights(car, false, false);

          const startPoi = CITY_POIS[agent.id % CITY_POIS.length];
          const pNode = PED_NODES[startPoi] || PED_NODES.passadico_c;
          npc.pos.set(pNode.x, getNPCGroundY(pNode.x, pNode.z), pNode.z);
          npc.group.position.copy(npc.pos);
          npc.inCar = false;

          if (startMode === "returning_to_car") {
            agent.pedPath = findPedPath(startPoi, bay.pedExitNode || "park_s_gate");
            if (bay.lot === "south_park") {
              agent.pedPath.push({ x: 83.4, z: 111.2, key: "park_inside_gate" });
              agent.pedPath.push({ x: bay.x, z: 111.2, key: "bay_aisle" });
            }
            const doorPt = window.PlayerLocomotion.vehicleLocalToWorld(car, 1.48, 0, -0.10);
            agent.pedPath.push({ x: doorPt.x, z: doorPt.z, key: "car_door" });
            agent.pedIdx = 0;
            if (npc.setAnim) npc.setAnim("walk", 1.0);
          } else {
            const nextPoi = CITY_POIS[(agent.id + 2) % CITY_POIS.length];
            agent.pedGoalKey = nextPoi;
            agent.pedPath = findPedPath(startPoi, nextPoi);
            agent.pedIdx = 0;
            if (npc.setAnim) npc.setAnim("walk", 1.0);
          }
        } else {
          agent.state = "cruising";
        }
      } else if (startMode === "parking_in") {
        const bay = bays.find(b => b.id === parkBayId && !b.occupant) || pickFreeBay(true);
        if (bay) {
          bay.occupant = agent;
          agent.bay = bay;
          agent.pathQueue = bay.approachPath.slice();
          agent.pathIdx = 0;
          const p0 = agent.pathQueue[0];
          car.pos.set(opts.startX !== undefined ? opts.startX : 102.0, getCarGroundY(p0.x, p0.z), opts.startZ !== undefined ? opts.startZ : 131.38);
          car.yaw = Math.atan2(p0.x - car.pos.x, p0.z - car.pos.z);
          car.speed = 6.5;
          car.group.rotation.y = car.yaw;
        } else {
          agent.state = "cruising";
        }
      }

      if (agent.state === "cruising" || agent.state === "parking_in") {
        const nd = ROAD_NODES[startNode] || ROAD_NODES.av_e_w0;
        if (car.pos.x === 0 && car.pos.z === 0) {
          car.pos.set(nd.x, getCarGroundY(nd.x, nd.z), nd.z);
        }
        npc.inCar = true;
        setCarLights(car, true, false);
        poseNPCInCar(npc, car, "driving", 1, 1, 0);
      }

      agents.push(agent);
      return agent;
    }

    function onPlayerTakeCar(car) {
      const agent = car?.aiAgent;
      if (!agent) return;
      if (agent.bay && agent.bay.occupant === agent) {
        agent.bay.occupant = null;
        agent.bay = null;
      }
      const npc = agent.npc;
      const wasInside = (agent.state === "cruising" || agent.state === "parking_in" || agent.state === "unparking" || agent.state === "entering_car" || agent.state === "exiting_car");

      if (npc) {
        if (wasInside) {
          const pick = window.PlayerLocomotion.pickClearVehicleSide(car, null, isHumanSpotClear, true);
          const side = pick.ok ? pick.side : -1;
          releaseNPCToStreet(npc, car, side, "Ei! Isso é o meu carro!! Estás maluco?!");
          npc.fleeTimer = 4.0;
        } else if (Math.hypot(npc.pos.x - car.pos.x, npc.pos.z - car.pos.z) < 20) {
          if (showNpcChatter) showNpcChatter(npc.name, "Eh pá! Levaram-me o carro do parque!!");
        }
        agent.state = "foot_only";
        const curKey = nearestPedNodeKey(npc.pos.x, npc.pos.z);
        const destKey = CITY_POIS[Math.floor(Math.random() * CITY_POIS.length)];
        agent.pedPath = findPedPath(curKey, destKey);
        agent.pedIdx = 0;
        agent.stayTimer = 14 + Math.random() * 14;
      }
      car.ai = false;
      car.aiAgent = null;
      agent.car = null;
    }

    function computeTrafficObstacleScale(agent, targetSpd, reversing) {
      const car = agent.car;
      const fwdSign = reversing ? -1 : 1;
      const fx = Math.sin(car.yaw) * fwdSign;
      const fz = Math.cos(car.yaw) * fwdSign;
      const lx = Math.cos(car.yaw);
      const lz = -Math.sin(car.yaw);

      let maxSpd = targetSpd;
      let blockedByPlayer = false;

      if (player && player.pos && Math.abs(player.pos.y - car.pos.y) < 2.0) {
        const dx = player.pos.x - car.pos.x, dz = player.pos.z - car.pos.z;
        const ahead = dx * fx + dz * fz;
        const lat = Math.abs(dx * lx + dz * lz);
        if (ahead > 1.4 && ahead < 8.5 && lat < 1.85) {
          maxSpd = Math.min(maxSpd, ahead < 4.4 ? 0 : (ahead - 4.4) * 1.4);
          if (ahead < 5.5) blockedByPlayer = true;
        }
      }

      for (let i = 0; i < vehicles.length; i++) {
        const o = vehicles[i];
        if (o === car || !o.group?.visible || Math.abs(o.pos.y - car.pos.y) > 2.0) continue;
        const dx = o.pos.x - car.pos.x, dz = o.pos.z - car.pos.z;
        if (Math.abs(dx) > 14 || Math.abs(dz) > 14) continue;
        const ahead = dx * fx + dz * fz;
        const lat = Math.abs(dx * lx + dz * lz);
        const isParked = !o.aiAgent && Math.abs(o.speed || 0) < 0.4;
        const safeLat = reversing ? 1.55 : (isParked ? 1.48 : 1.85);
        const lookDist = reversing ? 5.6 : 10.2;
        if (ahead > 1.8 && ahead < lookDist && lat < safeLat) {
          const otherAgent = o.aiAgent;
          if (isParked && agent.waitBlockedTimer > 3.0) continue;
          if (otherAgent && agent.waitBlockedTimer > 4.2 && agent.id < otherAgent.id) continue;
          const stopAt = reversing ? 3.5 : 5.4;
          const s = ahead <= stopAt ? 0 : ((ahead - stopAt) / (lookDist - stopAt)) * targetSpd;
          if (s < maxSpd) maxSpd = s;
        }
      }

      let blockedByPed = false;
      if (!reversing && player && Math.hypot(car.pos.x - player.pos.x, car.pos.z - player.pos.z) < 95) {
        for (let i = 0; i < npcs.length; i++) {
          const n = npcs[i];
          if (!n || n === agent.npc || n.inCar || !n.group?.visible) continue;
          if (Math.abs(n.pos.y - car.pos.y) > 1.8) continue;
          const dx = n.pos.x - car.pos.x, dz = n.pos.z - car.pos.z;
          if (Math.abs(dx) > 7.5 || Math.abs(dz) > 7.5) continue;
          const ahead = dx * fx + dz * fz;
          const lat = Math.abs(dx * lx + dz * lz);
          if (ahead > 1.6 && ahead < 5.6 && lat < 1.22) {
            blockedByPed = true;
            if ((agent.pedYieldTimer || 0) > 2.2 && (lat > 0.78 || ahead > 3.1)) {
              maxSpd = Math.min(maxSpd, 2.2);
            } else {
              maxSpd = Math.min(maxSpd, ahead < 3.4 ? 0 : (ahead - 3.4) * 1.15);
            }
          }
        }
      }
      // Respeitar semáforos e cedência de prioridade nos cruzamentos (Av. Ribeira das Naus & Rua da Boavista)
      if (!reversing && !car.sirenOn && !car.policePursuit) {
        const light = getTrafficLightState(trafficClock);
        const isEW = Math.abs(fx) >= Math.abs(fz);
        const mySignal = isEW ? light.ew : light.ns;
        for (let ii = 0; ii < INTERSECTIONS.length; ii++) {
          const inter = INTERSECTIONS[ii];
          const idx = inter.x - car.pos.x, idz = inter.z - car.pos.z;
          const iAhead = idx * fx + idz * fz;
          const iLat = Math.abs(idx * lx + idz * lz);
          // Só trava ANTES da linha de paragem (se já entrou na caixa do cruzamento, deixa desimpedir)
          if (iAhead > 5.8 && iAhead < 19.5 && iLat < 6.4) {
            if (mySignal === "red" || mySignal === "yellow") {
              maxSpd = Math.min(maxSpd, iAhead < 9.6 ? 0 : (iAhead - 9.6) * 1.15);
            }
            // Cedência de passagem se houver veículo ortogonal a atravessar o cruzamento
            for (let vi = 0; vi < vehicles.length; vi++) {
              const ov = vehicles[vi];
              if (!ov || ov === car || Math.abs(ov.speed || 0) < 0.7) continue;
              if (Math.hypot(ov.pos.x - inter.x, ov.pos.z - inter.z) < 8.8) {
                const oFx = Math.sin(ov.yaw || 0), oFz = Math.cos(ov.yaw || 0);
                if (Math.abs(fx * oFx + fz * oFz) < 0.52) {
                  maxSpd = Math.min(maxSpd, iAhead < 9.0 ? 0 : (iAhead - 9.0) * 1.1);
                  break;
                }
              }
            }
          }
        }
      }

      return { maxSpd, blockedByPlayer, blockedByPed };
    }

    function steerCarToward(agent, tx, tz, desiredSpd, dt, reversing = false) {
      const car = agent.car;
      const dx = tx - car.pos.x;
      const dz = tz - car.pos.z;
      const dist = Math.hypot(dx, dz);
      const distPlayer = player ? Math.hypot(car.pos.x - player.pos.x, car.pos.z - player.pos.z) : 0;

      const obs = computeTrafficObstacleScale(agent, desiredSpd, reversing);
      const hpScale = 0.4 + 0.6 * ((car.health !== undefined ? car.health : 100) / 100);
      let targetSpd = obs.maxSpd * hpScale;
      if (dist < 4.5) targetSpd = Math.min(targetSpd, Math.max(2.2, dist * 1.35));

      const signedTarget = reversing ? -targetSpd : targetSpd;
      const prevSpd = car.speed || 0;
      const accelRate = Math.abs(signedTarget) < Math.abs(prevSpd) ? 7.5 : 3.8;
      car.speed = prevSpd + (signedTarget - prevSpd) * Math.min(1, dt * accelRate);
      const aiALong = clamp((car.speed - prevSpd) / Math.max(dt, 0.016), -14, 12);

      if (obs.blockedByPed) agent.pedYieldTimer = (agent.pedYieldTimer || 0) + dt;
      else agent.pedYieldTimer = Math.max(0, (agent.pedYieldTimer || 0) - dt * 2.5);

      if (Math.abs(car.speed) < 0.25 && desiredSpd > 0.5) {
        agent.waitBlockedTimer += dt;
        if (obs.blockedByPlayer && car.honkCooldown <= 0) {
          car.honkCooldown = 4.2;
          if (window.AudioEngine?.playHorn) window.AudioEngine.playHorn("sedan");
        }
      } else {
        agent.waitBlockedTimer = Math.max(0, agent.waitBlockedTimer - dt * 2);
      }
      if (car.honkCooldown > 0) car.honkCooldown -= dt;

      const desiredYaw = reversing ? wrapAngle(Math.atan2(dx, dz) + Math.PI) : Math.atan2(dx, dz);
      const yawErr = wrapAngle(desiredYaw - car.yaw);
      if (agent.forcedBlinker) {
        car.blinker = agent.forcedBlinker;
      } else if (reversing) {
        car.blinker = "hazard";
      } else if (Math.abs(yawErr) > 0.26) {
        car.blinker = yawErr > 0 ? "left" : "right";
      } else {
        car.blinker = null;
      }
      const steerTarget = clamp(yawErr * 1.6, -0.58, 0.58);
      agent.steerSmoothed += (steerTarget - agent.steerSmoothed) * Math.min(1, dt * 8);

      const turnSpeed = clamp(Math.abs(car.speed) / 2.2, 0.15, 1.0) * (reversing ? 2.4 : 3.2);
      const yawDelta = clamp(yawErr, -turnSpeed * dt, turnSpeed * dt);
      car.yaw = wrapAngle(car.yaw + yawDelta);

      car.vx = Math.sin(car.yaw) * car.speed;
      car.vz = Math.cos(car.yaw) * car.speed;
      car.pos.x += car.vx * dt;
      car.pos.z += car.vz * dt;
      const gy = getCarGroundY(car.pos.x, car.pos.z);
      car.pos.y += (gy - car.pos.y) * Math.min(1, dt * 12);
      car.group.rotation.y = car.yaw;

      // LOD de PC fraco: se o carro AI está >115m de distância, salta atualização pesada de rodas/bonecos!
      if (distPlayer < 115) {
        const targetPitch = clamp(-aiALong * 0.0048, -0.065, 0.065);
        car.roll = 0;
        car.pitch = (car.pitch || 0) + (targetPitch - (car.pitch || 0)) * Math.min(1, dt * 8);
        if (car.bodyHolder) {
          car.bodyHolder.rotation.z = 0;
          car.bodyHolder.rotation.x = car.pitch;
        }
        if (car.wheelRigs) {
          const wr = car.wheelRadius || 0.33;
          const updateWheelLOD = window.CarPhysicsFX && window.CarPhysicsFX.updateWheelSpinVisual;
          for (let w = 0; w < 4; w++) {
            const rig = car.wheelRigs[w];
            if (!rig) continue;
            if (updateWheelLOD) updateWheelLOD(car, w, car.speed || 0, false, dt);
            else {
              car.wheelSpin[w] = ((car.wheelSpin[w] || 0) + (car.speed / wr) * dt) % (Math.PI * 2);
              rig.spinGroup.rotation.x = car.wheelSpin[w];
            }
            if (w < 2) rig.steerGroup.rotation.y = reversing ? -agent.steerSmoothed * 0.75 : agent.steerSmoothed * 0.85;
          }
        }
        const braking = (obs.maxSpd < targetSpd * 0.55) || (Math.abs(car.speed) < 0.8 && !reversing);
        setCarLights(car, true, braking);
        if (agent.npc) poseNPCInCar(agent.npc, car, "driving", 1, 1, agent.steerSmoothed * 1.4);
      } else if (agent.npc) {
        agent.npc.group.visible = false;
      }

      return dist;
    }

    function pushPedAroundVehicles(npc, skipCar = null) {
      if (!npc || !vehicles) return;
      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        if (!v || v === skipCar || !v.pos) continue;
        if (Math.abs(npc.pos.y - v.pos.y) > 1.8) continue;
        const dx = npc.pos.x - v.pos.x, dz = npc.pos.z - v.pos.z;
        const hw = (v.halfW || 0.96) + 0.42, hl = (v.halfL || 2.18) + 0.42;
        const maxR = Math.hypot(hw, hl);
        if (dx * dx + dz * dz > maxR * maxR) continue;
        const sY = Math.sin(v.yaw || 0), cY = Math.cos(v.yaw || 0);
        const locX = dx * cY - dz * sY, locZ = dx * sY + dz * cY;
        if (Math.abs(locX) < hw && Math.abs(locZ) < hl) {
          const penX = hw - Math.abs(locX), penZ = hl - Math.abs(locZ);
          let nLocX = locX, nLocZ = locZ;
          if (penX < penZ) nLocX = (locX >= 0 ? hw : -hw);
          else nLocZ = (locZ >= 0 ? hl : -hl);
          npc.pos.x = v.pos.x + cY * nLocX + sY * nLocZ;
          npc.pos.z = v.pos.z - sY * nLocX + cY * nLocZ;
        }
      }
    }

    function stepPedestrianPath(agent, dt) {
      const npc = agent.npc;
      if (!npc || npc.knockState || npc.flinchTimer > 0 || npc.confrontTimer > 0 || npc.talkPauseTimer > 0) return false;
      const pt = agent.pedPath[agent.pedIdx];
      if (!pt) return true;

      const dx = pt.x - npc.pos.x, dz = pt.z - npc.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.1) {
        agent.pedIdx++;
        return agent.pedIdx >= agent.pedPath.length;
      }

      const fleeMult = npc.fleeTimer > 0 ? 1.85 : 1.0;
      if (npc.fleeTimer > 0) npc.fleeTimer -= dt;
      const spd = (npc.speed || 1.45) * fleeMult;
      npc.pos.x += (dx / dist) * spd * dt;
      npc.pos.z += (dz / dist) * spd * dt;
      if (player && Math.hypot(npc.pos.x - player.pos.x, npc.pos.z - player.pos.z) < 75) {
        const skipOwnCar = (agent.state === "returning_to_car" && agent.car && Math.hypot(npc.pos.x - agent.car.pos.x, npc.pos.z - agent.car.pos.z) < 2.8) ? agent.car : null;
        pushPedAroundVehicles(npc, skipOwnCar);
      }
      npc.pos.y = getNPCGroundY(npc.pos.x, npc.pos.z);
      npc.group.position.copy(npc.pos);
      npc.group.rotation.y = Math.atan2(dx, dz);
      if (npc.setAnim) npc.setAnim(fleeMult > 1.2 ? "run" : "walk", (npc.animSpeed || 1.0) * (fleeMult > 1.2 ? 1.15 : 1.0));
      return false;
    }

    function update(dt, elapsedSec = null, camera = null) {
      const safeDt = Math.min(dt, 0.05);
      trafficClock = (elapsedSec !== null && isFinite(elapsedSec)) ? elapsedSec : (trafficClock + safeDt);
      recycleTimer += safeDt;
      if (recycleTimer >= 0.65) {
        recycleTimer = 0;
        if (player && player.pos) recycleDistantTraffic(player.pos, camera);
      }

      for (let i = 0; i < agents.length; i++) {
        const ag = agents[i];
        const car = ag.car;
        const npc = ag.npc;

        if (car && car.policePursuit) {
          ag.forcedBlinker = null;
          continue;
        }

        if (car && (car.health !== undefined && car.health < 35) && (ag.state === "cruising" || ag.state === "parking_in" || ag.state === "unparking")) {
          if (ag.bay && ag.bay.occupant === ag) { ag.bay.occupant = null; ag.bay = null; }
          car.speed = 0; car.vx = 0; car.vz = 0;
          setCarLights(car, false, false);
          if (npc) {
            const pick = window.PlayerLocomotion.pickClearVehicleSide(car, null, isHumanSpotClear, true);
            releaseNPCToStreet(npc, car, pick.ok ? pick.side : 1, "O meu carro foi à vida... tenho de ir a pé!");
            const curK = nearestPedNodeKey(npc.pos.x, npc.pos.z);
            ag.pedPath = findPedPath(curK, CITY_POIS[ag.id % CITY_POIS.length]);
            ag.pedIdx = 0;
            ag.state = "foot_only";
          }
          car.ai = false;
          car.aiAgent = null;
          ag.car = null;
          continue;
        }

        if (car && car.knockVelTimer > 0) {
          if (npc && npc.inCar) poseNPCInCar(npc, car, "driving", 1, 1, 0);
          continue;
        }

        if (ag.state === "cruising" && car) {
          if (ag.wantParkTimer > 0) ag.wantParkTimer -= safeDt;
          const nd = ROAD_NODES[ag.nodeKey];
          if (!nd) { ag.nodeKey = "av_e_w0"; ag.plannedNextKey = null; continue; }

          if (!ag.plannedNextKey || !(nd.next && nd.next.includes(ag.plannedNextKey))) {
            ag.plannedNextKey = pickPlannedNext(ag.nodeKey);
          }

          // Pisca antecipado antes da entrada do Parque Sul ou em curvas acentuadas
          const dPre = Math.hypot(nd.x - car.pos.x, nd.z - car.pos.z);
          if (nd.isParkGateApproachW && ag.wantParkTimer <= 0 && dPre < 26) {
            ag.forcedBlinker = "right";
          } else if (dPre < 19 && ag.plannedNextKey && ROAD_NODES[ag.plannedNextKey]) {
            const nxNd = ROAD_NODES[ag.plannedNextKey];
            const turnYaw = Math.atan2(nxNd.x - nd.x, nxNd.z - nd.z);
            const turnDelta = wrapAngle(turnYaw - car.yaw);
            ag.forcedBlinker = Math.abs(turnDelta) > 0.38 ? (turnDelta > 0 ? "left" : "right") : null;
          } else {
            ag.forcedBlinker = null;
          }

          const dist = steerCarToward(ag, nd.x, nd.z, nd.spd || 11.0, safeDt, false);
          if (dist < 3.4) {
            if (ag.wantParkTimer <= 0) {
              const bay = pickFreeBay(true, ag.nodeKey);
              if (bay) {
                bay.occupant = ag;
                ag.bay = bay;
                ag.pathQueue = bay.approachPath.slice();
                ag.pathIdx = 0;
                ag.plannedNextKey = null;
                ag.forcedBlinker = "right";
                ag.state = "parking_in";
                continue;
              }
            }
            const nextKey = ag.plannedNextKey || pickPlannedNext(ag.nodeKey);
            ag.nodeKey = nextKey;
            ag.plannedNextKey = pickPlannedNext(nextKey);
          }
          continue;
        }

        if (ag.state === "parking_in" && car) {
          ag.forcedBlinker = "right";
          const wp = ag.pathQueue[ag.pathIdx];
          if (!wp) {
            ag.forcedBlinker = null;
            car.blinker = null;
            car.speed *= Math.pow(0.05, safeDt);
            car.vx = 0; car.vz = 0;
            if (ag.bay) {
              car.yaw = wrapAngle(car.yaw + wrapAngle(ag.bay.yaw - car.yaw) * Math.min(1, safeDt * 6));
              car.group.rotation.y = car.yaw;
            }
            setCarLights(car, false, false);
            const pick = window.PlayerLocomotion.pickClearVehicleSide(car, null, isHumanSpotClear, true);
            ag.mountSide = pick.ok ? pick.side : 1;
            ag.mountT = 0;
            ag.state = "exiting_car";
            continue;
          }
          const dist = steerCarToward(ag, wp.x, wp.z, wp.spd || 4.5, safeDt, false);
          if (dist < (ag.pathIdx === ag.pathQueue.length - 1 ? 0.75 : 2.0)) ag.pathIdx++;
          continue;
        }

        if (ag.state === "exiting_car" && car && npc) {
          const spec = window.PlayerLocomotion.getVehicleSeatSpec(car);
          ag.mountT = Math.min(1, ag.mountT + safeDt / (spec.exitDur || 0.62));
          car.speed = 0; car.vx = 0; car.vz = 0;
          setCarLights(car, false, false);
          poseNPCInCar(npc, car, "exiting", ag.mountT, ag.mountSide, 0);
          if (ag.mountT >= 1) {
            releaseNPCToStreet(npc, car, ag.mountSide, null);
            const startPedKey = (ag.bay && ag.bay.pedExitNode) ? ag.bay.pedExitNode : nearestPedNodeKey(npc.pos.x, npc.pos.z);
            const destPoi = CITY_POIS[Math.floor(Math.random() * CITY_POIS.length)];
            ag.pedGoalKey = destPoi;
            const path = [];
            if (ag.bay && ag.bay.lot === "south_park") {
              path.push({ x: ag.bay.x, z: 111.2, key: "bay_aisle" });
              path.push({ x: 83.4, z: 111.2, key: "park_inside_gate" });
            } else if (ag.bay && ag.bay.lot === "west_park") {
              path.push({ x: -374.0, z: ag.bay.z, key: "park_w_aisle" });
              path.push({ x: -372.0, z: -13.0, key: "park_w_gate" });
            }
            ag.pedPath = path.concat(findPedPath(startPedKey, destPoi));
            ag.pedIdx = 0;
            ag.stayTimer = 18 + Math.random() * 24;
            ag.state = "walking_city";
          }
          continue;
        }

        if (ag.state === "walking_city" && npc) {
          const arrived = stepPedestrianPath(ag, safeDt);
          if (arrived) {
            ag.state = "lingering";
            if (npc.setAnim) npc.setAnim(Math.random() < 0.4 ? "talk" : "idle", 0.95);
          }
          continue;
        }

        if (ag.state === "lingering" && npc) {
          if (npc.knockState || npc.flinchTimer > 0 || npc.confrontTimer > 0 || npc.talkPauseTimer > 0) continue;
          ag.stayTimer -= safeDt;
          if (ag.stayTimer <= 0) {
            if (car && ag.bay && Math.hypot(car.pos.x - ag.bay.x, car.pos.z - ag.bay.z) < 4.5 && (car.health === undefined || car.health >= 35)) {
              const curKey = ag.pedGoalKey || nearestPedNodeKey(npc.pos.x, npc.pos.z);
              const gateKey = ag.bay.pedExitNode || "park_s_gate";
              const backPath = findPedPath(curKey, gateKey);
              if (ag.bay.lot === "south_park") {
                backPath.push({ x: 83.4, z: 111.2, key: "park_inside_gate" });
                backPath.push({ x: ag.bay.x, z: 111.2, key: "bay_aisle" });
              } else if (ag.bay.lot === "west_park") {
                backPath.push({ x: -372.0, z: -13.0, key: "park_w_gate" });
                backPath.push({ x: -374.0, z: ag.bay.z, key: "park_w_aisle" });
              }
              const doorPt = window.PlayerLocomotion.vehicleLocalToWorld(car, 1.48, 0, -0.10);
              backPath.push({ x: doorPt.x, z: doorPt.z, key: "car_door" });
              ag.pedPath = backPath;
              ag.pedIdx = 0;
              ag.state = "returning_to_car";
            } else {
              const curKey = nearestPedNodeKey(npc.pos.x, npc.pos.z);
              const nextPoi = CITY_POIS[Math.floor(Math.random() * CITY_POIS.length)];
              ag.pedGoalKey = nextPoi;
              ag.pedPath = findPedPath(curKey, nextPoi);
              ag.pedIdx = 0;
              ag.stayTimer = 16 + Math.random() * 18;
              ag.state = "walking_city";
            }
          }
          continue;
        }

        if (ag.state === "returning_to_car" && npc) {
          if (!car || (car.health !== undefined && car.health < 35)) { ag.state = "foot_only"; continue; }
          const arrived = stepPedestrianPath(ag, safeDt);
          if (arrived || Math.hypot(npc.pos.x - car.pos.x, npc.pos.z - car.pos.z) < 2.2) {
            const pick = window.PlayerLocomotion.pickClearVehicleSide(car, npc.pos, isHumanSpotClear, false);
            ag.mountSide = pick.ok ? pick.side : 1;
            ag.mountT = 0;
            npc.inCar = true;
            ag.state = "entering_car";
          }
          continue;
        }

        if (ag.state === "entering_car" && car && npc) {
          const spec = window.PlayerLocomotion.getVehicleSeatSpec(car);
          ag.mountT = Math.min(1, ag.mountT + safeDt / (spec.enterDur || 0.78));
          poseNPCInCar(npc, car, "entering", ag.mountT, ag.mountSide, 0);
          if (ag.mountT >= 1) {
            setCarLights(car, true, false);
            if (ag.bay) {
              ag.unparkPhase = ag.bay.unparkReversePt ? "reverse" : "forward";
              ag.pathQueue = ag.bay.exitPath.slice();
              ag.pathIdx = 0;
              ag.state = "unparking";
            } else {
              ag.state = "cruising";
              ag.nodeKey = "av_w_mid";
            }
          }
          continue;
        }

        if (ag.state === "unparking" && car) {
          if (ag.unparkPhase === "reverse" && ag.bay && ag.bay.unparkReversePt) {
            ag.forcedBlinker = "hazard";
            const rp = ag.bay.unparkReversePt;
            const d = steerCarToward(ag, rp.x, rp.z, 3.6, safeDt, true);
            if (d < 1.2) {
              ag.unparkPhase = "forward";
              if (ag.bay.occupant === ag) ag.bay.occupant = null;
            }
            continue;
          }
          ag.forcedBlinker = "right";
          const wp = ag.pathQueue[ag.pathIdx];
          if (!wp) {
            ag.forcedBlinker = null;
            car.blinker = null;
            if (ag.bay && ag.bay.occupant === ag) ag.bay.occupant = null;
            ag.nodeKey = (ag.bay && ag.bay.exitRoadNode) ? ag.bay.exitRoadNode : "av_w_mid";
            ag.bay = null;
            ag.wantParkTimer = 28 + Math.random() * 40;
            ag.state = "cruising";
            continue;
          }
          const d = steerCarToward(ag, wp.x, wp.z, wp.spd || 5.4, safeDt, false);
          if (d < 2.1) ag.pathIdx++;
          continue;
        }

        if (ag.state === "foot_only" && npc) {
          const arrived = stepPedestrianPath(ag, safeDt);
          if (arrived) {
            ag.stayTimer -= safeDt;
            if (npc.setAnim) npc.setAnim("idle", 1.0);
            if (ag.stayTimer <= 0) {
              const curK = nearestPedNodeKey(npc.pos.x, npc.pos.z);
              const nextPoi = CITY_POIS[Math.floor(Math.random() * CITY_POIS.length)];
              ag.pedPath = findPedPath(curK, nextPoi);
              ag.pedIdx = 0;
              ag.stayTimer = 12 + Math.random() * 14;
            }
          }
        }
      }
    }

    function getStats(refPos = null) {
      const counts = {};
      let cruising = 0, parked = 0, nearby120m = 0;
      const pRef = refPos || (player && player.pos ? player.pos : null);
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        counts[a.state] = (counts[a.state] || 0) + 1;
        if (a.state === "cruising" && a.car && !a.car._trafficCulled) cruising++;
        if (PARKING_STATES.has(a.state)) parked++;
        if (pRef && a.car && !a.car._trafficCulled && Math.hypot(a.car.pos.x - pRef.x, a.car.pos.z - pRef.z) <= 120) {
          nearby120m++;
        }
      }
      return { totalAgents: agents.length, cruising, parked, nearby120m, counts };
    }

    return { ROAD_NODES, PED_NODES, INTERSECTIONS, bays, agents, registerDriverCar, onPlayerTakeCar, getTrafficLightState, seedAroundPlayer, update, getStats };
  }

  return { createManager };
})();
