/* ============================================================================
   NPC TRAFFIC, PARKING LOT & DRIVER-PEDESTRIAN LIFECYCLE AI
   Rede rodoviária contínua da Pink Street / Cais do Sodré, Lisboa:
     • Carros AI passeiam pela cidade (Av. 24 de Julho 4 faixas, Rua do Alecrim,
       Rotunda Praça Duque da Terceira, Rua de São Paulo) com viragem real de
       rodas, respeito por semáforos, carros à frente e peões.
     • Estacionamento inteligente com forte preferência (~78%) pelo Parque de
       Estacionamento do Cais do Sodré (11 lugares) e ~22% em lugares de rua.
     • Cada carro AI tem um condutor 3D real (person_00..19.glb) com cabeça
       garantidamente 100% dentro da cabine: estaciona, apaga faróis, sai pela
       porta, passeia a pé pelos passeios até à Pink Street / bares / Cais,
       regressa ao carro, entra, faz marcha-atrás para sair do lugar e volta
       a circular pela cidade!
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
  // 1. REDE RODOVIÁRIA LIGADA DA PINK STREET / CAIS DO SODRÉ
  // ============================================================================
  const ROAD_NODES = {
    // Av. 24 de Julho — Faixa Este exterior (z = 85.4, passa à porta do Parque!)
    av_e_w0:    { x: -150, z: 85.4,  spd: 11.5, next: ["av_e_w1"] },
    av_e_w1:    { x: -94,  z: 85.4,  spd: 11.2, next: ["av_e_park"] },
    av_e_park:  { x: -46,  z: 85.4,  spd: 10.0, next: ["av_e_cor"], isParkGateApproach: true },
    av_e_cor:   { x: -18,  z: 85.4,  spd: 10.2, next: ["av_e_praca"], lightStop: { dir: 1, phase: 0 } },
    av_e_praca: { x: 12,   z: 85.4,  spd: 10.5, next: ["av_e_gar", "praca_se"] },
    av_e_gar:   { x: 56,   z: 85.4,  spd: 11.4, next: ["av_e_e1"] },
    av_e_e1:    { x: 114,  z: 85.4,  spd: 11.8, next: ["av_e_end"] },
    av_e_end:   { x: 149,  z: 85.4,  spd: 11.5, next: ["av_w_e0"], tunnelJump: true },

    // Av. 24 de Julho — Faixa Este interior (z = 90.4)
    av2_e_w0:   { x: -150, z: 90.4,  spd: 12.6, next: ["av2_e_cor"] },
    av2_e_cor:  { x: -18,  z: 90.4,  spd: 12.0, next: ["av2_e_pr"], lightStop: { dir: 1, phase: 0 } },
    av2_e_pr:   { x: 22,   z: 90.4,  spd: 12.4, next: ["av2_e_end"] },
    av2_e_end:  { x: 149,  z: 90.4,  spd: 12.5, next: ["av2_w_e0"], tunnelJump: true },

    // Av. 24 de Julho — Faixa Oeste interior (z = 96.8)
    av_w_e0:    { x: 149,  z: 96.8,  spd: 11.5, next: ["av_w_gar"] },
    av_w_gar:   { x: 56,   z: 96.8,  spd: 11.2, next: ["av_w_praca"] },
    av_w_praca: { x: 26,   z: 96.8,  spd: 10.4, next: ["av_w_park", "praca_se"], lightStop: { dir: -1, phase: 1 } },
    av_w_park:  { x: -30,  z: 96.8,  spd: 10.2, next: ["av_w_w1"], isParkGateApproachW: true },
    av_w_w1:    { x: -94,  z: 96.8,  spd: 11.4, next: ["av_w_end"] },
    av_w_end:   { x: -150, z: 96.8,  spd: 11.5, next: ["av_e_w0"], tunnelJump: true },

    // Av. 24 de Julho — Faixa Oeste exterior (z = 102.0)
    av2_w_e0:   { x: 149,  z: 102.0, spd: 12.6, next: ["av2_w_pr"] },
    av2_w_pr:   { x: 26,   z: 102.0, spd: 12.0, next: ["av2_w_end"], lightStop: { dir: -1, phase: 1 } },
    av2_w_end:  { x: -150, z: 102.0, spd: 12.5, next: ["av2_e_w0"], tunnelJump: true },

    // Rotunda Praça do Duque da Terceira (centro 12, 70 · raio 13m) + Rua do Alecrim Norte (x = 15.0)
    praca_se:   { x: 22.8, z: 77.8,  spd: 7.4,  next: ["praca_e"] },
    praca_e:    { x: 24.8, z: 70.0,  spd: 7.2,  next: ["praca_ne"] },
    praca_ne:   { x: 21.5, z: 60.8,  spd: 7.4,  next: ["alec_n_0"] },
    alec_n_0:   { x: 15.0, z: 50.0,  spd: 8.4,  next: ["alec_n_ps"] },
    alec_n_ps:  { x: 15.0, z: 6.0,   spd: 7.6,  next: ["alec_n_sp"] },
    alec_n_sp:  { x: 15.0, z: -40.8, spd: 7.8,  next: ["sp_e_1", "alec_n_top"] },
    alec_n_top: { x: 15.0, z: -87.0, spd: 7.0,  next: ["alec_turn"] },
    alec_turn:  { x: 12.0, z: -93.5, spd: 5.2,  next: ["alec_s_top"] },

    // Rua do Alecrim Sul (x = 9.0) -> Rotunda Oeste -> Av. 24 de Julho
    alec_s_top: { x: 9.0,  z: -87.0, spd: 7.6,  next: ["alec_s_sp"] },
    alec_s_sp:  { x: 9.0,  z: -45.2, spd: 8.2,  next: ["alec_s_ps"] },
    alec_s_ps:  { x: 9.0,  z: 8.0,   spd: 7.6,  next: ["alec_s_0"] },
    alec_s_0:   { x: 9.0,  z: 50.0,  spd: 8.2,  next: ["praca_nw"] },
    praca_nw:   { x: 2.5,  z: 60.8,  spd: 7.2,  next: ["praca_w"] },
    praca_w:    { x: -0.8, z: 70.0,  spd: 7.2,  next: ["praca_sw"] },
    praca_sw:   { x: 1.8,  z: 78.2,  spd: 7.4,  next: ["av_e_praca", "av_w_park"] },

    // Rua de São Paulo Este (z = -40.8 Este / z = -45.2 Oeste)
    sp_e_1:     { x: 64,   z: -40.8, spd: 8.8,  next: ["sp_e_end"] },
    sp_e_end:   { x: 147,  z: -40.8, spd: 8.6,  next: ["sp_w_end"], tunnelJump: true },
    sp_w_end:   { x: 147,  z: -45.2, spd: 8.6,  next: ["sp_w_1"] },
    sp_w_1:     { x: 64,   z: -45.2, spd: 8.8,  next: ["alec_s_sp"] }
  };

  // ============================================================================
  // 2. LUGARES DE ESTACIONAMENTO (11 NO PARQUE CAIS DO SODRÉ + 5 EM RUA)
  // ============================================================================
  function createParkingBays() {
    const bays = [];

    // A. PARQUE DE ESTACIONAMENTO DO CAIS DO SODRÉ — FILA NORTE (7 lugares, frente para Norte!)
    [-50, -46, -42, -38, -34, -30, -26].forEach((bx, i) => {
      bays.push({
        id: `park_n_${i + 1}`,
        lot: "cais_park",
        x: bx, z: 58.2, yaw: Math.PI,
        approachTriggerNode: "av_e_park",
        approachTriggerNodeW: "av_w_park",
        approachPath: [
          { x: -35.2, z: 81.5, spd: 6.2 },
          { x: -35.2, z: 73.5, spd: 5.2 },
          { x: -35.2, z: 66.8, spd: 4.8 },
          { x: bx,    z: 66.8, spd: 4.4 },
          { x: bx,    z: 62.6, spd: 3.2 },
          { x: bx,    z: 58.2, spd: 2.2 }
        ],
        unparkReversePt: { x: bx, z: 66.8 },
        exitPath: [
          { x: -40.8, z: 67.5, spd: 4.5 },
          { x: -40.8, z: 74.5, spd: 4.8 },
          { x: -40.8, z: 81.5, spd: 5.5 },
          { x: -35.5, z: 85.4, spd: 7.5 }
        ],
        exitRoadNode: "av_e_cor",
        pedExitNode: "park_gate_e",
        occupant: null
      });
    });

    // B. PARQUE DE ESTACIONAMENTO DO CAIS DO SODRÉ — FILA SUL-OESTE & SUL-ESTE (4 lugares, frente para Sul!)
    [-50, -46, -30, -26].forEach((bx, i) => {
      bays.push({
        id: `park_s_${i + 1}`,
        lot: "cais_park",
        x: bx, z: 75.2, yaw: 0,
        approachTriggerNode: "av_e_park",
        approachTriggerNodeW: "av_w_park",
        approachPath: [
          { x: -35.2, z: 81.5, spd: 6.2 },
          { x: -35.2, z: 73.5, spd: 5.2 },
          { x: -35.2, z: 66.8, spd: 4.8 },
          { x: bx,    z: 66.8, spd: 4.4 },
          { x: bx,    z: 71.0, spd: 3.2 },
          { x: bx,    z: 75.2, spd: 2.2 }
        ],
        unparkReversePt: { x: bx, z: 66.8 },
        exitPath: [
          { x: -40.8, z: 67.5, spd: 4.5 },
          { x: -40.8, z: 74.5, spd: 4.8 },
          { x: -40.8, z: 81.5, spd: 5.5 },
          { x: -35.5, z: 85.4, spd: 7.5 }
        ],
        exitRoadNode: "av_e_cor",
        pedExitNode: "park_gate_e",
        occupant: null
      });
    });

    // C. 5 LUGARES DE RUA JUNTO AOS PASSEIOS (~22% de escolha dos condutores)
    const streetBays = [
      {
        id: "curb_av24_e1", lot: "street", x: 35.0, z: 82.9, yaw: Math.PI * 0.5,
        approachTriggerNode: "av_e_praca",
        approachPath: [{ x: 26.0, z: 84.5, spd: 6.0 }, { x: 31.0, z: 83.1, spd: 3.8 }, { x: 35.0, z: 82.9, spd: 2.2 }],
        unparkReversePt: null,
        exitPath: [{ x: 43.0, z: 85.4, spd: 6.5 }],
        exitRoadNode: "av_e_gar",
        pedExitNode: "av24_n_e"
      },
      {
        id: "curb_av24_e2", lot: "street", x: 78.0, z: 82.9, yaw: Math.PI * 0.5,
        approachTriggerNode: "av_e_gar",
        approachPath: [{ x: 68.0, z: 84.6, spd: 6.0 }, { x: 73.5, z: 83.1, spd: 3.8 }, { x: 78.0, z: 82.9, spd: 2.2 }],
        unparkReversePt: null,
        exitPath: [{ x: 86.0, z: 85.4, spd: 6.5 }],
        exitRoadNode: "av_e_e1",
        pedExitNode: "av24_n_far"
      },
      {
        id: "curb_av24_w1", lot: "street", x: -80.0, z: 82.9, yaw: Math.PI * 0.5,
        approachTriggerNode: "av_e_w1",
        approachPath: [{ x: -89.0, z: 84.6, spd: 6.0 }, { x: -84.0, z: 83.1, spd: 3.8 }, { x: -80.0, z: 82.9, spd: 2.2 }],
        unparkReversePt: null,
        exitPath: [{ x: -71.0, z: 85.4, spd: 6.5 }],
        exitRoadNode: "av_e_park",
        pedExitNode: "tasca_front"
      },
      {
        id: "curb_alecrim_1", lot: "street", x: 7.4, z: 26.0, yaw: 0,
        approachTriggerNode: "alec_s_ps",
        approachPath: [{ x: 8.6, z: 16.0, spd: 5.5 }, { x: 7.6, z: 22.0, spd: 3.5 }, { x: 7.4, z: 26.0, spd: 2.2 }],
        unparkReversePt: null,
        exitPath: [{ x: 9.0, z: 34.0, spd: 6.0 }],
        exitRoadNode: "alec_s_0",
        pedExitNode: "alec_w_mid"
      },
      {
        id: "curb_sp_1", lot: "street", x: 42.0, z: -39.4, yaw: Math.PI * 0.5,
        approachTriggerNode: "alec_n_sp",
        approachPath: [{ x: 30.0, z: -40.6, spd: 5.8 }, { x: 37.5, z: -39.6, spd: 3.6 }, { x: 42.0, z: -39.4, spd: 2.2 }],
        unparkReversePt: null,
        exitPath: [{ x: 50.0, z: -40.8, spd: 6.2 }],
        exitRoadNode: "sp_e_1",
        pedExitNode: "sp_south_e"
      }
    ];
    streetBays.forEach(sb => bays.push({ ...sb, occupant: null }));
    return bays;
  }

  // ============================================================================
  // 3. REDE PEDONAL DE PASSEIOS (PARQUE -> PINK STREET -> BARES -> CAIS TEJO)
  // ============================================================================
  const PED_NODES = {
    park_aisle_c: { x: -38.0, z: 66.8, links: ["park_gate_e"] },
    park_gate_e:  { x: -21.0, z: 66.0, links: ["park_aisle_c", "corpo_s", "av24_n_cor"] },
    corpo_s:      { x: -18.4, z: 58.0, links: ["park_gate_e", "corpo_m", "av24_n_cor"] },
    corpo_m:      { x: -18.4, z: 34.0, links: ["corpo_s", "corpo_n"] },
    corpo_n:      { x: -18.4, z: 14.0, links: ["corpo_m", "ps_join"] },
    ps_join:      { x: -14.0, z: 2.5,  links: ["corpo_n", "ps_w1", "ps_c", "pensao"], poi: "Pink Street" },
    ps_w1:        { x: -28.0, z: -5.0, links: ["ps_join", "ps_w2"], poi: "Guarda-chuvas Pink Street" },
    ps_w2:        { x: -48.0, z: -16.0,links: ["ps_w1"], poi: "Pink Street Poente" },
    pensao:       { x: -10.0, z: -9.5, links: ["ps_join", "ps_c"], poi: "Pensão Amor" },
    ps_c:         { x: 2.0,   z: 6.2,  links: ["ps_join", "pensao", "ps_alec", "alec_w_mid"], poi: "Centro Pink Street" },
    ps_alec:      { x: 12.0,  z: 7.5,  links: ["ps_c", "musicbox"] },
    musicbox:     { x: 18.6,  z: 5.8,  links: ["ps_alec", "ps_e", "alec_e_n"], poi: "Esplanada Music Box" },
    ps_e:         { x: 38.0,  z: 0.5,  links: ["musicbox"], poi: "Pink Street Nascente" },
    alec_e_n:     { x: 19.2,  z: -14.0,links: ["musicbox", "sp_alec"] },
    sp_alec:      { x: 19.2,  z: -36.5,links: ["alec_e_n", "sp_south_e"] },
    sp_south_e:   { x: 42.0,  z: -36.5,links: ["sp_alec"], poi: "Rua de São Paulo" },
    alec_w_mid:   { x: 4.8,   z: 24.0, links: ["ps_c", "alec_w_s"] },
    alec_w_s:     { x: 4.8,   z: 52.0, links: ["alec_w_mid", "praca_w"] },
    praca_w:      { x: -1.2,  z: 68.0, links: ["alec_w_s", "av24_n_cor", "av24_n_e"], poi: "Praça Duque da Terceira" },
    av24_n_cor:   { x: -14.0, z: 77.5, links: ["park_gate_e", "corpo_s", "praca_w", "tasca_front", "cais_cross"] },
    tasca_front:  { x: -62.0, z: 76.0, links: ["av24_n_cor"], poi: "Tasca do Cais" },
    av24_n_e:     { x: 34.0,  z: 77.5, links: ["praca_w", "av24_n_far"], poi: "Av. 24 de Julho" },
    av24_n_far:   { x: 76.0,  z: 77.5, links: ["av24_n_e"] },
    cais_cross:   { x: -14.0, z: 110.5,links: ["av24_n_cor", "quiosque"] },
    quiosque:     { x: -6.0,  z: 114.5,links: ["cais_cross", "tejo_prom"], poi: "Quiosque do Tejo" },
    tejo_prom:    { x: 20.0,  z: 116.0,links: ["quiosque"], poi: "Cais do Sodré · Tejo" }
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
    let best = "park_gate_e", bestD = 1e9;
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
      resolveCollisions, getTrafficLightPhase, showNpcChatter
    } = env;

    const bays = createParkingBays();
    const agents = []; // { id, car, npc, state, ... }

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

      // Garantir que nenhum outro carro (ex: do jogador) esteja já fisicamente parado em cima desta vaga!
      candidates = candidates.filter(b => {
        for (let i = 0; i < vehicles.length; i++) {
          const v = vehicles[i];
          if (Math.hypot(v.pos.x - b.x, v.pos.z - b.z) < 3.0) return false;
        }
        return true;
      });
      if (candidates.length === 0) return null;

      const lotBays = candidates.filter(b => b.lot === "cais_park");
      const streetBays = candidates.filter(b => b.lot === "street");

      if (preferParkingLot && lotBays.length > 0 && (streetBays.length === 0 || Math.random() < 0.78)) {
        return lotBays[Math.floor(Math.random() * lotBays.length)];
      }
      if (streetBays.length > 0 && Math.random() < 0.35) {
        return streetBays[Math.floor(Math.random() * streetBays.length)];
      }
      if (lotBays.length > 0) return lotBays[Math.floor(Math.random() * lotBays.length)];
      return candidates[Math.floor(Math.random() * candidates.length)];
    }

    // Coloca um NPC sentado ou a entrar/sair no carro com CABEÇA 100% DENTRO DO TEJADILHO!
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
        if (phase === "driving") {
          npc.model.rotation.set((car.pitch || 0) * 0.35, 0, 0);
        } else {
          npc.model.rotation.set(0, 0, 0);
        }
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
      const { car, npc, startMode = "cruising", startNode = "av_e_w0", parkBayId = null, wantParkDelay = 20, walkStayTime = 24 } = opts;
      const agent = {
        id: agents.length + 1,
        car,
        npc,
        state: startMode, // "cruising" | "parking_in" | "exiting_car" | "walking_city" | "lingering" | "returning_to_car" | "entering_car" | "unparking" | "foot_only"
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
        // Carro começa já estacionado numa vaga do Parque e NPC já está na rua a passear ou a regressar!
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
          const pNode = PED_NODES[startPoi] || PED_NODES.ps_c;
          npc.pos.set(pNode.x, getNPCGroundY(pNode.x, pNode.z), pNode.z);
          npc.group.position.copy(npc.pos);
          npc.inCar = false;

          if (startMode === "returning_to_car") {
            agent.pedPath = findPedPath(startPoi, bay.pedExitNode || "park_gate_e");
            if (bay.lot === "cais_park") {
              agent.pedPath.push({ x: -23.5, z: 66.0, key: "park_inside_gate" });
              agent.pedPath.push({ x: bay.x, z: 66.8, key: "bay_aisle" });
            }
            const doorPt = window.PlayerLocomotion.vehicleLocalToWorld(car, 1.48, 0, -0.10);
            agent.pedPath.push({ x: doorPt.x, z: doorPt.z, key: "car_door" });
            agent.pedIdx = 0;
            if (npc.setAnim) npc.setAnim("walk", 1.0);
          } else {
            const nextPoi = CITY_POIS[(agent.id + 3) % CITY_POIS.length];
            agent.pedGoalKey = nextPoi;
            agent.pedPath = findPedPath(startPoi, nextPoi);
            agent.pedIdx = 0;
            if (npc.setAnim) npc.setAnim("walk", 1.0);
          }
        } else {
          agent.state = "cruising";
        }
      } else if (startMode === "parking_in") {
        // Carro começa já a virar para dentro do Parque de Estacionamento (ação imediata ao entrar no jogo!)
        const bay = bays.find(b => b.id === parkBayId && !b.occupant) || pickFreeBay(true);
        if (bay) {
          bay.occupant = agent;
          agent.bay = bay;
          agent.pathQueue = bay.approachPath.slice();
          agent.pathIdx = 0;
          const p0 = agent.pathQueue[0];
          car.pos.set(opts.startX !== undefined ? opts.startX : -45.0, getCarGroundY(p0.x, p0.z), opts.startZ !== undefined ? opts.startZ : 85.4);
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

    // Chamado quando o JOGADOR carrega em [F] para entrar/roubar um carro de um NPC!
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
        } else if (Math.hypot(npc.pos.x - car.pos.x, npc.pos.z - car.pos.z) < 18) {
          if (showNpcChatter) showNpcChatter(npc.name, "Eh pá! Levaram-me o carro do parque!!");
        }
        // O NPC passa a passear permanentemente pela cidade a pé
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

    // Verifica obstáculo à frente do carro AI (jogador, peões, outros carros) + semáforos!
    function computeTrafficObstacleScale(agent, targetSpd, reversing, elapsed) {
      const car = agent.car;
      const fwdSign = reversing ? -1 : 1;
      const fx = Math.sin(car.yaw) * fwdSign;
      const fz = Math.cos(car.yaw) * fwdSign;
      const lx = Math.cos(car.yaw);
      const lz = -Math.sin(car.yaw);

      let maxSpd = targetSpd;
      let blockedByPlayer = false;

      // 1. Semáforos da Av. 24 de Julho (só quando em cruzeiro nas faixas principais)
      if (!reversing && agent.state === "cruising") {
        const nd = ROAD_NODES[agent.nodeKey];
        if (nd && nd.lightStop && getTrafficLightPhase) {
          const ph = getTrafficLightPhase(elapsed);
          const isRed = (ph !== nd.lightStop.phase);
          if (isRed) {
            const distNode = Math.hypot(nd.x - car.pos.x, nd.z - car.pos.z);
            if (distNode > 1.5 && distNode < 11.0) {
              maxSpd = Math.min(maxSpd, distNode < 4.5 ? 0 : (distNode - 4.5) * 0.9);
            }
          }
        }
      }

      // 2. Jogador a pé na frente do carro
      if (player && player.pos && Math.abs(player.pos.y - car.pos.y) < 2.0) {
        const dx = player.pos.x - car.pos.x, dz = player.pos.z - car.pos.z;
        const ahead = dx * fx + dz * fz;
        const lat = Math.abs(dx * lx + dz * lz);
        if (ahead > 1.4 && ahead < 8.5 && lat < 1.85) {
          maxSpd = Math.min(maxSpd, ahead < 4.4 ? 0 : (ahead - 4.4) * 1.4);
          if (ahead < 5.5) blockedByPlayer = true;
        }
      }

      // 3. Outros carros à frente (AI, estacionados ou do jogador!)
      for (let i = 0; i < vehicles.length; i++) {
        const o = vehicles[i];
        if (o === car || Math.abs(o.pos.y - car.pos.y) > 2.0) continue;
        const dx = o.pos.x - car.pos.x, dz = o.pos.z - car.pos.z;
        if (Math.abs(dx) > 14 || Math.abs(dz) > 14) continue;
        const ahead = dx * fx + dz * fz;
        const lat = Math.abs(dx * lx + dz * lz);
        const safeLat = reversing ? 1.85 : 2.15;
        const lookDist = reversing ? 5.6 : 10.2;
        if (ahead > 1.8 && ahead < lookDist && lat < safeLat) {
          // Desempate anti-bloqueio no corredor do parque: o ID mais baixo avança se estiverem frente a frente!
          const otherAgent = o.aiAgent;
          if (otherAgent && agent.waitBlockedTimer > 4.2 && agent.id < otherAgent.id) continue;
          const stopAt = reversing ? 3.5 : 5.4;
          const s = ahead <= stopAt ? 0 : ((ahead - stopAt) / (lookDist - stopAt)) * targetSpd;
          if (s < maxSpd) maxSpd = s;
        }
      }

      // 4. Peões a atravessar mesmo em frente ao carro (com faixa lateral rigorosa + anti-engarrafamento na Rua do Alecrim!)
      let blockedByPed = false;
      if (!reversing) {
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
            // Se o peão estiver parado à margem e já bloqueou o carro > 2.2s, avança devagar para evitar filas!
            if ((agent.pedYieldTimer || 0) > 2.2 && (lat > 0.78 || ahead > 3.1)) {
              maxSpd = Math.min(maxSpd, 2.2);
            } else {
              maxSpd = Math.min(maxSpd, ahead < 3.4 ? 0 : (ahead - 3.4) * 1.15);
            }
          }
        }
      }

      return { maxSpd, blockedByPlayer, blockedByPed };
    }

    // Move o carro AI suavemente em direção a um ponto alvo (frente ou marcha-atrás!)
    function steerCarToward(agent, tx, tz, desiredSpd, dt, reversing = false, elapsed = 0) {
      const car = agent.car;
      const dx = tx - car.pos.x;
      const dz = tz - car.pos.z;
      const dist = Math.hypot(dx, dz);

      const obs = computeTrafficObstacleScale(agent, desiredSpd, reversing, elapsed);
      const hpScale = 0.4 + 0.6 * ((car.health !== undefined ? car.health : 100) / 100);
      let targetSpd = obs.maxSpd * hpScale;
      if (dist < 4.0) targetSpd = Math.min(targetSpd, Math.max(1.8, dist * 1.35));

      const signedTarget = reversing ? -targetSpd : targetSpd;
      const prevSpd = car.speed || 0;
      const accelRate = Math.abs(signedTarget) < Math.abs(prevSpd) ? 7.5 : 3.8;
      car.speed = prevSpd + (signedTarget - prevSpd) * Math.min(1, dt * accelRate);
      const aiALong = clamp((car.speed - prevSpd) / Math.max(dt, 0.016), -14, 12);

      if (obs.blockedByPed) {
        agent.pedYieldTimer = (agent.pedYieldTimer || 0) + dt;
      } else {
        agent.pedYieldTimer = Math.max(0, (agent.pedYieldTimer || 0) - dt * 2.5);
      }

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

      // Ângulo desejado (se marcha-atrás, a traseira aponta para o alvo!)
      const desiredYaw = reversing ? wrapAngle(Math.atan2(dx, dz) + Math.PI) : Math.atan2(dx, dz);
      const yawErr = wrapAngle(desiredYaw - car.yaw);
      const steerTarget = clamp(yawErr * 1.6, -0.58, 0.58);
      agent.steerSmoothed += (steerTarget - agent.steerSmoothed) * Math.min(1, dt * 8);

      const turnSpeed = clamp(Math.abs(car.speed) / 2.2, 0.15, 1.0) * (reversing ? 2.4 : 3.2);
      const maxYawStep = turnSpeed * dt;
      const yawDelta = clamp(yawErr, -maxYawStep, maxYawStep);
      car.yaw = wrapAngle(car.yaw + yawDelta);

      car.vx = Math.sin(car.yaw) * car.speed;
      car.vz = Math.cos(car.yaw) * car.speed;
      car.pos.x += car.vx * dt;
      car.pos.z += car.vz * dt;
      const gy = getCarGroundY(car.pos.x, car.pos.z);
      car.pos.y += (gy - car.pos.y) * Math.min(1, dt * 12);
      car.group.rotation.y = car.yaw;

      // Suspensão longitudinal real (pitch em aceleração/travagem) e carro 100% plano lateralmente (zero roll tipo mota!)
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
          if (updateWheelLOD) {
            updateWheelLOD(car, w, car.speed || 0, false, dt);
          } else {
            car.wheelSpin[w] = ((car.wheelSpin[w] || 0) + (car.speed / wr) * dt) % (Math.PI * 2);
            rig.spinGroup.rotation.x = car.wheelSpin[w];
          }
          if (w < 2) rig.steerGroup.rotation.y = reversing ? -agent.steerSmoothed * 0.75 : agent.steerSmoothed * 0.85;
        }
      }

      const braking = (obs.maxSpd < targetSpd * 0.55) || (Math.abs(car.speed) < 0.8 && !reversing);
      setCarLights(car, true, braking);

      // Condutor acompanha sempre o volante dentro da cabine!
      if (agent.npc) {
        poseNPCInCar(agent.npc, car, "driving", 1, 1, agent.steerSmoothed * 1.4);
      }

      return dist;
    }

    // Empurra suavemente o peão à volta de carros estacionados/parados (ZERO peões a atravessar capôs!)
    function pushPedAroundVehicles(npc, skipCar = null) {
      if (!npc || !vehicles) return;
      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        if (!v || v === skipCar || !v.pos) continue;
        if (Math.abs(npc.pos.y - v.pos.y) > 1.8) continue;
        const dx = npc.pos.x - v.pos.x;
        const dz = npc.pos.z - v.pos.z;
        const hw = (v.halfW || 0.96) + 0.42;
        const hl = (v.halfL || 2.18) + 0.42;
        const maxR = Math.hypot(hw, hl);
        if (dx * dx + dz * dz > maxR * maxR) continue;
        const sY = Math.sin(v.yaw || 0), cY = Math.cos(v.yaw || 0);
        const locX = dx * cY - dz * sY;
        const locZ = dx * sY + dz * cY;
        if (Math.abs(locX) < hw && Math.abs(locZ) < hl) {
          const penX = hw - Math.abs(locX);
          const penZ = hl - Math.abs(locZ);
          let nLocX = locX, nLocZ = locZ;
          if (penX < penZ) nLocX = (locX >= 0 ? hw : -hw);
          else nLocZ = (locZ >= 0 ? hl : -hl);
          npc.pos.x = v.pos.x + cY * nLocX + sY * nLocZ;
          npc.pos.z = v.pos.z - sY * nLocX + cY * nLocZ;
        }
      }
      // Evita atravessar o corpo do jogador (Nero) quando a pé
      if (player && player.pos && !player.inCar && Math.abs(npc.pos.y - player.pos.y) < 1.6) {
        const pdx = npc.pos.x - player.pos.x;
        const pdz = npc.pos.z - player.pos.z;
        const minD = 0.72;
        const d2 = pdx * pdx + pdz * pdz;
        if (d2 > 0.0001 && d2 < minD * minD) {
          const d = Math.sqrt(d2);
          npc.pos.x = player.pos.x + (pdx / d) * minD;
          npc.pos.z = player.pos.z + (pdz / d) * minD;
        }
      }
    }

    // Move o NPC a pé pelos passeios da cidade
    function stepPedestrianPath(agent, dt) {
      const npc = agent.npc;
      if (!npc) return true;
      if (npc.knockState) return false; // Se for atropelado, CarPhysicsFX controla a queda/recuperação!
      if (npc.flinchTimer > 0 || npc.confrontTimer > 0 || npc.talkPauseTimer > 0) return false;

      const pt = agent.pedPath[agent.pedIdx];
      if (!pt) return true;

      const dx = pt.x - npc.pos.x;
      const dz = pt.z - npc.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.75) {
        agent.pedIdx++;
        return agent.pedIdx >= agent.pedPath.length;
      }

      const fleeMult = npc.fleeTimer > 0 ? 1.85 : 1.0;
      if (npc.fleeTimer > 0) npc.fleeTimer -= dt;
      const spd = (npc.speed || 1.45) * fleeMult;
      npc.pos.x += (dx / dist) * spd * dt;
      npc.pos.z += (dz / dist) * spd * dt;
      const skipOwnCar = (agent.state === "returning_to_car" && agent.car && Math.hypot(npc.pos.x - agent.car.pos.x, npc.pos.z - agent.car.pos.z) < 2.8) ? agent.car : null;
      pushPedAroundVehicles(npc, skipOwnCar);
      npc.pos.y = getNPCGroundY(npc.pos.x, npc.pos.z);
      npc.group.position.copy(npc.pos);
      npc.group.rotation.y = Math.atan2(dx, dz);
      if (npc.setAnim) npc.setAnim(fleeMult > 1.2 ? "run" : "walk", (npc.animSpeed || 1.0) * (fleeMult > 1.2 ? 1.15 : 1.0));
      return false;
    }

    function update(dt, elapsed) {
      const safeDt = Math.min(dt, 0.05);

      for (let i = 0; i < agents.length; i++) {
        const ag = agents[i];
        const car = ag.car;
        const npc = ag.npc;

        // Se o carro foi severamente avariado (<35%) enquanto conduzia, o NPC abandona-o e vai a pé!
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

        // Se o carro foi empurrado por uma colisão recente (knockVelTimer > 0), espera estabilizar
        if (car && car.knockVelTimer > 0) {
          if (npc && npc.inCar) poseNPCInCar(npc, car, "driving", 1, 1, 0);
          continue;
        }

        // ---------- ESTADO 1: A PASSEAR DE CARRO PELA CIDADE ----------
        if (ag.state === "cruising" && car) {
          if (ag.wantParkTimer > 0) ag.wantParkTimer -= safeDt;
          const nd = ROAD_NODES[ag.nodeKey];
          if (!nd) { ag.nodeKey = "av_e_w0"; continue; }

          const dist = steerCarToward(ag, nd.x, nd.z, nd.spd || 10.5, safeDt, false, elapsed);
          if (dist < 2.6) {
            // Chegou a um nó da estrada! Quererá estacionar aqui?
            if (ag.wantParkTimer <= 0) {
              const bay = pickFreeBay(true, ag.nodeKey);
              if (bay) {
                bay.occupant = ag;
                ag.bay = bay;
                ag.pathQueue = bay.approachPath.slice();
                ag.pathIdx = 0;
                ag.state = "parking_in";
                continue;
              }
            }

            // Seguir para o próximo nó da rede de ruas
            const nextList = nd.next || ["av_e_w0"];
            let nextKey = nextList[0];
            if (nextList.length > 1) {
              // Se quer estacionar no Parque do Cais, tende a virar na direção da Av. 24 de Julho!
              if (ag.wantParkTimer <= 0 && nextList.includes("av_w_park")) nextKey = "av_w_park";
              else nextKey = nextList[Math.floor(Math.random() * nextList.length)];
            }
            const nextNd = ROAD_NODES[nextKey];
            if (nd.tunnelJump && nextNd) {
              // Passagem suave dentro do portal escuro do túnel sem teleporte visível na rua!
              car.pos.set(nextNd.x, getCarGroundY(nextNd.x, nextNd.z), nextNd.z);
              const afterKey = (nextNd.next && nextNd.next[0]) || nextKey;
              const afterNd = ROAD_NODES[afterKey] || nextNd;
              car.yaw = Math.atan2(afterNd.x - nextNd.x, afterNd.z - nextNd.z);
              car.group.rotation.y = car.yaw;
              ag.nodeKey = afterKey;
            } else {
              ag.nodeKey = nextKey;
            }
          }
          continue;
        }

        // ---------- ESTADO 2: A ENTRAR NO PARQUE / A ESTACIONAR NA VAGA ----------
        if (ag.state === "parking_in" && car) {
          const wp = ag.pathQueue[ag.pathIdx];
          if (!wp) {
            // Alinhar perfeitamente dentro das linhas pintadas da vaga e parar!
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
            if (window.AudioEngine?.playCarDoor && player && Math.hypot(car.pos.x - player.pos.x, car.pos.z - player.pos.z) < 24) {
              window.AudioEngine.playCarDoor();
            }
            continue;
          }
          const dist = steerCarToward(ag, wp.x, wp.z, wp.spd || 4.2, safeDt, false, elapsed);
          if (dist < (ag.pathIdx === ag.pathQueue.length - 1 ? 0.65 : 1.55)) {
            ag.pathIdx++;
          }
          continue;
        }

        // ---------- ESTADO 3: NPC SAI FISICAMENTE DO CARRO ESTACIONADO ----------
        if (ag.state === "exiting_car" && car && npc) {
          const spec = window.PlayerLocomotion.getVehicleSeatSpec(car);
          ag.mountT = Math.min(1, ag.mountT + safeDt / (spec.exitDur || 0.62));
          car.speed = 0; car.vx = 0; car.vz = 0;
          setCarLights(car, false, false);
          poseNPCInCar(npc, car, "exiting", ag.mountT, ag.mountSide, 0);
          if (ag.mountT >= 1) {
            releaseNPCToStreet(npc, car, ag.mountSide, null);
            // Traçar percurso a pé pelos passeios até à Pink Street / bares / Cais!
            const startPedKey = (ag.bay && ag.bay.pedExitNode) ? ag.bay.pedExitNode : nearestPedNodeKey(npc.pos.x, npc.pos.z);
            const destPoi = CITY_POIS[Math.floor(Math.random() * CITY_POIS.length)];
            ag.pedGoalKey = destPoi;
            const path = [];
            if (ag.bay && ag.bay.lot === "cais_park") {
              path.push({ x: ag.bay.x, z: 66.8, key: "bay_aisle" });
              path.push({ x: -23.5, z: 66.0, key: "park_inside_gate" });
            }
            const streetPath = findPedPath(startPedKey, destPoi);
            ag.pedPath = path.concat(streetPath);
            ag.pedIdx = 0;
            ag.stayTimer = 18 + Math.random() * 24;
            ag.state = "walking_city";
          }
          continue;
        }

        // ---------- ESTADO 4: NPC PASSEIA A PÉ PELA PINK STREET / CAIS DO SODRÉ ----------
        if (ag.state === "walking_city" && npc) {
          const arrived = stepPedestrianPath(ag, safeDt);
          if (arrived) {
            ag.state = "lingering";
            if (npc.setAnim) npc.setAnim(Math.random() < 0.4 ? "talk" : "idle", 0.95);
          }
          continue;
        }

        // ---------- ESTADO 5: NPC FICA UM POUCO NA PINK STREET / BAR / QUIOSQUE ----------
        if (ag.state === "lingering" && npc) {
          if (npc.knockState || npc.flinchTimer > 0 || npc.confrontTimer > 0 || npc.talkPauseTimer > 0) continue;
          ag.stayTimer -= safeDt;
          if (ag.stayTimer <= 0) {
            // Verifica se o seu carro ainda está intacto e estacionado na vaga
            if (car && ag.bay && Math.hypot(car.pos.x - ag.bay.x, car.pos.z - ag.bay.z) < 4.5 && (car.health === undefined || car.health >= 35)) {
              const curKey = ag.pedGoalKey || nearestPedNodeKey(npc.pos.x, npc.pos.z);
              const gateKey = ag.bay.pedExitNode || "park_gate_e";
              const backPath = findPedPath(curKey, gateKey);
              if (ag.bay.lot === "cais_park") {
                backPath.push({ x: -23.5, z: 66.0, key: "park_inside_gate" });
                backPath.push({ x: ag.bay.x, z: 66.8, key: "bay_aisle" });
              }
              const doorPt = window.PlayerLocomotion.vehicleLocalToWorld(car, 1.48, 0, -0.10);
              backPath.push({ x: doorPt.x, z: doorPt.z, key: "car_door" });
              ag.pedPath = backPath;
              ag.pedIdx = 0;
              ag.state = "returning_to_car";
            } else {
              // Carro foi roubado/destruído — continua a passear pela cidade!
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

        // ---------- ESTADO 6: NPC REGRESSA AO PARQUE / AO SEU CARRO ----------
        if (ag.state === "returning_to_car" && npc) {
          if (!car || (car.health !== undefined && car.health < 35)) {
            ag.state = "foot_only";
            continue;
          }
          const arrived = stepPedestrianPath(ag, safeDt);
          if (arrived || Math.hypot(npc.pos.x - car.pos.x, npc.pos.z - car.pos.z) < 2.2) {
            const pick = window.PlayerLocomotion.pickClearVehicleSide(car, npc.pos, isHumanSpotClear, false);
            ag.mountSide = pick.ok ? pick.side : 1;
            ag.mountT = 0;
            npc.inCar = true;
            ag.state = "entering_car";
            if (window.AudioEngine?.playCarDoor && player && Math.hypot(car.pos.x - player.pos.x, car.pos.z - player.pos.z) < 24) {
              window.AudioEngine.playCarDoor();
            }
          }
          continue;
        }

        // ---------- ESTADO 7: NPC ENTRA NO CARRO (CABEÇA 100% DENTRO DA CABINE!) ----------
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
              ag.nodeKey = "av_e_cor";
            }
          }
          continue;
        }

        // ---------- ESTADO 8: FAZ MARCHA-ATRÁS DO LUGAR E VOLTA À ESTRADA! ----------
        if (ag.state === "unparking" && car) {
          if (ag.unparkPhase === "reverse" && ag.bay && ag.bay.unparkReversePt) {
            const rp = ag.bay.unparkReversePt;
            const d = steerCarToward(ag, rp.x, rp.z, 3.4, safeDt, true, elapsed);
            if (d < 1.05) {
              ag.unparkPhase = "forward";
              // Liberta a vaga assim que o carro sai completamente para o corredor!
              if (ag.bay.occupant === ag) ag.bay.occupant = null;
            }
            continue;
          }

          const wp = ag.pathQueue[ag.pathIdx];
          if (!wp) {
            if (ag.bay && ag.bay.occupant === ag) ag.bay.occupant = null;
            ag.nodeKey = (ag.bay && ag.bay.exitRoadNode) ? ag.bay.exitRoadNode : "av_e_cor";
            ag.bay = null;
            ag.wantParkTimer = 28 + Math.random() * 40;
            ag.state = "cruising";
            continue;
          }
          const d = steerCarToward(ag, wp.x, wp.z, wp.spd || 5.2, safeDt, false, elapsed);
          if (d < 1.75) ag.pathIdx++;
          continue;
        }

        // ---------- ESTADO EXTRA: A PÉ APÓS O CARRO SER ROUBADO/DESTRUÍDO ----------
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

    function getStats() {
      const counts = {};
      for (let i = 0; i < agents.length; i++) {
        const s = agents[i].state;
        counts[s] = (counts[s] || 0) + 1;
      }
      const occupiedLot = bays.filter(b => b.lot === "cais_park" && b.occupant).length;
      const occupiedStreet = bays.filter(b => b.lot === "street" && b.occupant).length;
      return { totalAgents: agents.length, counts, occupiedLot, totalLot: 11, occupiedStreet, totalStreet: 5 };
    }

    return {
      ROAD_NODES,
      PED_NODES,
      bays,
      agents,
      registerDriverCar,
      onPlayerTakeCar,
      update,
      getStats
    };
  }

  return { createManager };
})();
