// ============================================================================
// WORLD_NPCS.JS — População de Rua, Bares, Roulottes, Esquinas,
// Reações dos 6 Grupos Urbanos (Buzina, Combate Chunga, Fama) & Sistema PSP
// ============================================================================
window.GameWorldNPCs = (function () {
  "use strict";

  function getNPCGroundY(ctx, x, z) {
    const { HOME_OX, HOME_OZ, masterplanGetSidewalkY, masterplanGetForestY, worldToEl, worldToGar } = ctx;
    if (x > (-38.2 + HOME_OX) && x < (-21.8 + HOME_OX) && z > (HOME_OZ - 5) && z < (HOME_OZ + 26)) return 0.16;
    if (x >= -27.9 && x <= -10.1 && z >= -20.6 && z <= -5.0) return 0.20;
    if (worldToEl) {
      const el = worldToEl(x, z);
      if (el.x >= -23.8 && el.x <= 3.9 && Math.abs(el.z) <= 13.8) return 0.22;
    }
    if (worldToGar) {
      const gr = worldToGar(x, z);
      if (gr.x >= 6.0 && gr.x <= 32.3 && gr.z >= -22.0 && gr.z <= -0.7) return 0.16;
    }
    if (masterplanGetSidewalkY) {
      const swy = masterplanGetSidewalkY(x, z);
      if (swy > 0) return swy;
    }
    if (masterplanGetForestY) {
      const fy = masterplanGetForestY(x, z);
      if (fy > 0.06) return fy + 0.06;
    }
    if (z >= 130.0) return 0.03;
    return 0.05;
  }

  function spawnWorldNPCs(ctx) {
    const {
      THREE, scene, state, refs, npcs, missionNpcs, clubDancers,
      locationGroups, HUMAN_CATALOG,
      SLANT_YAW, PA_YAW, paToWorld, elToWorld, garToWorld,
      createHumanInstance,
      attachBlobShadow
    } = ctx;

    // 1. 5 NPCs de Missão
    const elPorteiro = elToWorld(-26.5, 4.0);
    const garRealizador = garToWorld(36.5, -16.69);
    const mSpecs = [
      { key: "m1_start",      locId: "exterior", name: "Amigo da Esquina",     modelId: 4, x: -371.5,          z: 44.0,            yaw: Math.PI * 0.5 },
      { key: "m1_gerente",    locId: "musicbox", name: "Gerente do Music Box", modelId: 1, x: -19.0,           z: -14.7,           yaw: 0 },
      { key: "m2_promotor",   locId: "exterior", name: "Contacto da Noite",    modelId: 5, x: 78.0,            z: -1.35,           yaw: -Math.PI * 0.5 },
      { key: "m2_porteiro",   locId: "exterior", name: "Porteiro Elocuente",   modelId: 2, x: elPorteiro.x,    z: elPorteiro.z,    yaw: -Math.PI * 0.5 + SLANT_YAW },
      { key: "m3_realizador", locId: "exterior", name: "Realizador Videoclip", modelId: 9, x: garRealizador.x, z: garRealizador.z, yaw: Math.PI * 0.5 + SLANT_YAW }
    ];
    mSpecs.forEach(sp => {
      const g = new THREE.Group();
      g.position.set(sp.x, getNPCGroundY(ctx, sp.x, sp.z), sp.z);
      g.rotation.y = sp.yaw;
      if (attachBlobShadow) attachBlobShadow(g, 0.82, 0.82, 0.025);
      scene.add(g);
      const inst = createHumanInstance(sp.modelId);
      inst.setAnim("idle", 1.0);
      g.add(inst.root);
      missionNpcs[sp.key] = {
        ...sp, group: g, model: inst.root, mixer: inst.mixer, actions: inst.actions,
        setAnim: inst.setAnim, isExact: inst.isExact, animSpeed: 1.0
      };
    });

    const addStreetNPC = (cfg) => {
      const isCustom = cfg.customCharIdx !== undefined && window.CustomTextureChars;
      const cArch = isCustom ? window.CustomTextureChars.ARCHETYPES[cfg.customCharIdx % window.CustomTextureChars.ARCHETYPES.length] : null;
      const cVar = cArch ? cArch.variants[(cfg.customVariantIdx || 0) % cArch.variants.length] : null;
      const meta = isCustom ? { style: cArch.groupId || "normal", label: `${cArch.label} (${cVar.label})` } : HUMAN_CATALOG[cfg.modelId % 20];
      const grp = window.NPCVariants?.getGroup
        ? window.NPCVariants.getGroup(meta.style)
        : { id: "normal", label: meta.style, speedMult: 1.0, reactMode: "startled" };
      const g = new THREE.Group();
      const startX = cfg.ax !== undefined ? cfg.ax : cfg.x;
      const startZ = cfg.az !== undefined ? cfg.az : cfg.z;
      const yBase = cfg.y !== undefined ? cfg.y : getNPCGroundY(ctx, startX, startZ);
      g.position.set(startX, yBase, startZ);
      if (cfg.yaw !== undefined) g.rotation.y = cfg.yaw;
      if (attachBlobShadow) attachBlobShadow(g, 0.82, 0.82, 0.025);
      scene.add(g);
      const inst = createHumanInstance(isCustom ? cArch.baseModelId : cfg.modelId, isCustom ? cArch.height : null);
      if (isCustom && window.CustomTextureChars.applyVariantToHuman) {
        window.CustomTextureChars.applyVariantToHuman(THREE, inst, cfg.customCharIdx, cfg.customVariantIdx || 0);
      }
      const startAnim = cfg.mode === "walk" ? "walk" : (cfg.mode === "talk" ? "talk" : "idle");
      const speed = (cfg.speed || (1.35 + ((cfg.modelId || 0) % 4) * 0.14)) * (grp.speedMult || 1.0);
      inst.setAnim(startAnim, cfg.mode === "walk" ? speed / 1.52 : 1.0);
      g.add(inst.root);
      const rec = {
        name: cfg.name || `${meta.style} · ${meta.label}`,
        locId: cfg.locId || "exterior",
        role: cfg.role || "ped",
        groupId: grp.id,
        groupLabel: grp.label,
        behavior: grp,
        modelId: isCustom ? cArch.baseModelId : cfg.modelId,
        customCharIdx: isCustom ? cfg.customCharIdx : undefined,
        customVariantIdx: isCustom ? (cfg.customVariantIdx || 0) : undefined,
        mode: cfg.mode || "walk",
        group: g,
        model: inst.root,
        pos: g.position,
        ax: startX,
        az: startZ,
        bx: cfg.bx !== undefined ? cfg.bx : startX,
        bz: cfg.bz !== undefined ? cfg.bz : startZ,
        t: cfg.tInit !== undefined ? cfg.tInit : Math.random(),
        dir: cfg.dir || 1,
        speed,
        animSpeed: cfg.mode === "walk" ? speed / 1.52 : 1.0,
        baseYaw: cfg.yaw || 0,
        mixer: inst.mixer,
        actions: inst.actions,
        setAnim: inst.setAnim,
        isExact: inst.isExact,
        hp: 100,
        hostile: false,
        attackCooldown: 0,
        flinchTimer: 0,
        fleeTimer: 0,
        confrontTimer: 0,
        talkPauseTimer: 0,
        activeAI: false
      };
      npcs.push(rec);
      return rec;
    };

    // 2. Peões a caminhar na Pink Street, Passadiço, Piais & Travessas
    const walkers = [
      { modelId: 10, ax: -46,    az: -2.6,    bx: 30,     bz: -2.6,    tInit: 0.20, dir: 1 },
      { modelId: 3,  ax: -35,    az:  0.6,    bx: 85,     bz:  0.6,    tInit: 0.55, dir: -1 },
      { modelId: 13, ax: 15,     az: -2.2,    bx: 135,    bz: -2.2,    tInit: 0.35, dir: 1 },
      { modelId: 6,  ax: 55,     az:  0.4,    bx: 192,    bz:  0.4,    tInit: 0.72, dir: -1 },
      { modelId: 16, ax: 95,     az: -1.4,    bx: 195,    bz: -1.4,    tInit: 0.45, dir: 1 },
      { modelId: 7,  ax: -50,    az: -0.2,    bx: 115,    bz: -0.2,    tInit: 0.85, dir: -1 },
      { modelId: 12, ax: -290,   az: 150,     bx: -80,    bz: 150,     tInit: 0.30, dir: 1 },
      { modelId: 15, ax: -60,    az: 146,     bx: 140,    bz: 146,     tInit: 0.60, dir: -1 },
      { modelId: 17, ax: 60,     az: 152,     bx: 190,    bz: 152,     tInit: 0.25, dir: 1 },
      { modelId: 4,  ax: -90,    az: 197.5,   bx: 180,    bz: 197.5,   tInit: 0.70, dir: -1 },
      { modelId: 18, ax: -371.6, az: 41,      bx: -371.6, bz: 73,      tInit: 0.42, dir: 1 },
      { modelId: 8,  ax: -325,   az: 6.5,     bx: -215,   bz: 6.5,     tInit: 0.50, dir: 1 },
      { modelId: 11, ax: 32.54,  az: -40,     bx: 32.54,  bz: 45,      tInit: 0.30, dir: 1 },
      { modelId: 19, ax: 124.75, az: -40,     bx: 124.75, bz: 45,      tInit: 0.65, dir: -1 },
      { modelId: 0,  ax: -340,   az: -128.38, bx: -165,   bz: -128.38, tInit: 0.40, dir: 1 },
      { modelId: 14, ax: 192,    az: -188,    bx: 230,    bz: -130,    tInit: 0.50, dir: -1 }
    ];
    walkers.forEach(w => addStreetNPC({ ...w, mode: "walk" }));

    // 3. Pares a conversar junto aos bares e esplanadas
    const elChatA = elToWorld(-26.5, -5.5);
    const elChatB = elToWorld(-27.7, -4.7);
    const socialPairs = [
      { mA: 14, xA: -21.5,     zA: -3.2,      mB: 8,  xB: -20.2,     zB: -3.6 },
      { mA: 15, xA: 52.0,      zA: -2.2,      mB: 0,  xB: 53.3,      zB: -1.8 },
      { mA: 13, xA: elChatA.x, zA: elChatA.z, mB: 3,  xB: elChatB.x, zB: elChatB.z },
      { mA: 11, xA: -102.0,    zA: 6.4,       mB: 5,  xB: -100.7,    zB: 6.1 },
      { mA: 18, xA: 193.9,     zA: 106.0,     mB: 9,  xB: 193.9,     zB: 107.3 },
      { mA: 19, xA: 82.0,      zA: 150.0,     mB: 6,  xB: 83.3,      zB: 149.5 }
    ];
    socialPairs.forEach(pr => {
      const yawA = Math.atan2(pr.xB - pr.xA, pr.zB - pr.zA);
      const yawB = Math.atan2(pr.xA - pr.xB, pr.zA - pr.zB);
      addStreetNPC({ modelId: pr.mA, x: pr.xA, z: pr.zA, yaw: yawA, mode: "talk" });
      addStreetNPC({ modelId: pr.mB, x: pr.xB, z: pr.zB, yaw: yawB, mode: "talk" });
    });

    // 4. Barmen, Empregados & Seguranças + Clientes nos Interiores
    const elSeg = elToWorld(-26.5, -4.0);
    const elBarmanPt = elToWorld(-12.0, -11.5);
    const elVipBarmanPt = elToWorld(-20.4, -2.0);
    const paBarmanPt = paToWorld(0, -5.5);

    addStreetNPC({ name: "Barman · Music Box",     locId: "musicbox",  role: "staff", modelId: 0,  x: -19.0,           z: -18.6,           y: 0.20, yaw: 0,                         mode: "idle" });
    addStreetNPC({ name: "Barman · Pensão Amor",   locId: "pensao",    role: "staff", modelId: 2,  x: paBarmanPt.x,    z: paBarmanPt.z,    y: 0.18, yaw: PA_YAW,                    mode: "idle" });
    addStreetNPC({ name: "Barman · Elocuente",     locId: "elecuente", role: "staff", modelId: 5,  x: elBarmanPt.x,    z: elBarmanPt.z,    y: 0.22, yaw: SLANT_YAW,                 mode: "idle" });
    addStreetNPC({ name: "Barman VIP · Elocuente", locId: "elecuente", role: "staff", modelId: 16, x: elVipBarmanPt.x, z: elVipBarmanPt.z, y: 4.65, yaw: Math.PI * 0.5 + SLANT_YAW, mode: "idle" });
    addStreetNPC({ name: "Taberneiro · Tasca",     locId: "tasca",     role: "staff", modelId: 4,  x: 211.0,           z: 110.2,           y: 0.16, yaw: -Math.PI * 0.5,            mode: "idle" });
    addStreetNPC({ name: "Segurança · Elocuente",  locId: "exterior",  role: "guard", modelId: 2,  x: elSeg.x,         z: elSeg.z,                  yaw: -Math.PI * 0.5 + SLANT_YAW, mode: "idle" });
    addStreetNPC({ name: "Taberneiro · Tasca Cais",locId: "exterior",  role: "staff", modelId: 7,  x: 193.9,           z: 112.0,                    yaw: -Math.PI * 0.5,            mode: "idle" });

    // Clientes dentro do Music Box (3 — fora das 9 mesas novas)
    [
      { modelId: 8,  x: -15.4, z: -11.4, yaw: -1.1 },
      { modelId: 14, x: -16.6, z: -10.8, yaw: 2.1 },
      { modelId: 11, x: -21.2, z: -13.8, yaw: 0.5 }
    ].forEach(c => addStreetNPC({ locId: "musicbox", role: "client", y: 0.20, mode: "talk", ...c }));

    // Clientes dentro da Pensão Amor (3 — no corredor/passadeira livre)
    const paC1 = paToWorld(-2.0, -3.2);
    const paC2 = paToWorld( 2.0, -3.2);
    const paC3 = paToWorld(-1.5,  2.2);
    [
      { modelId: 3,  x: paC1.x, z: paC1.z, yaw: PA_YAW + Math.PI },
      { modelId: 13, x: paC2.x, z: paC2.z, yaw: PA_YAW + Math.PI - 0.3 },
      { modelId: 19, x: paC3.x, z: paC3.z, yaw: PA_YAW + 0.6 }
    ].forEach(c => addStreetNPC({ locId: "pensao", role: "client", y: 0.18, mode: "talk", ...c }));

    // Clientes dentro da Tasca do Cais (4 — livres das 13 mesas)
    [
      { modelId: 12, x: 207.8, z: 107.8, yaw: Math.PI * 0.5 },
      { modelId: 17, x: 207.8, z: 112.4, yaw: Math.PI * 0.5 },
      { modelId: 9,  x: 201.4, z: 109.2, yaw: 0.15 },
      { modelId: 15, x: 203.2, z: 111.4, yaw: Math.PI }
    ].forEach(c => addStreetNPC({ locId: "tasca", role: "client", y: 0.16, mode: "talk", ...c }));

    // 5. População das Roulottes do Passadiço (1 Empregado ao balcão + 3 Clientes em frente em cada roulotte!)
    const roulottes = refs.roulotteCounters || [];
    roulottes.forEach((r, idx) => {
      const faceOutYaw = r.dirZ > 0 ? 0 : Math.PI;
      const faceCounterYaw = r.dirZ > 0 ? Math.PI : 0;
      addStreetNPC({
        name: `Empregado · ${r.label.split("·")[0].trim()}`,
        locId: "exterior",
        role: "staff",
        modelId: (idx * 3 + 7) % 20,
        x: r.staffX,
        z: r.staffZ,
        y: 0.24,
        yaw: faceOutYaw,
        mode: "idle"
      });
      [-1.7, 0.0, 1.7].forEach((ox, ci) => {
        addStreetNPC({
          locId: "exterior",
          role: "client",
          modelId: (idx * 5 + ci * 3 + 2) % 20,
          x: r.serviceX + ox,
          z: r.serviceZ + r.dirZ * (0.95 + (ci % 2) * 0.45),
          y: 0.14,
          yaw: faceCounterYaw + (ci - 1) * 0.25,
          mode: "talk"
        });
      });
    });

    // 6. 2 Vendedores de Esquina (cantos pedonais discretos)
    refs.cornerDealers = [
      { id: "corner_east",  title: "Esquina · Cais",        label: "Contacto da Esquina", x: 122.4, y: 0.14, z: 46.6,  yaw: Math.PI * 0.85, modelId: 16, name: "Tipo da Esquina (Cais)" },
      { id: "corner_alley", title: "Esquina · Pink Street", label: "Contacto da Esquina", x: 34.5,  y: 0.14, z: -39.5, yaw: 0.25,           modelId: 6,  name: "Contacto da Esquina (Pink St.)" }
    ];
    refs.cornerDealers.forEach(d => {
      addStreetNPC({
        name: d.name,
        locId: "exterior",
        role: "dealer",
        modelId: d.modelId,
        x: d.x,
        z: d.z,
        yaw: d.yaw,
        mode: "idle"
      });
    });

    // 6B. 33 Personagens Customizados (11 texturas reais do utilizador × 3 variantes de cor cada!)
    if (window.CustomTextureChars && window.CustomTextureChars.ARCHETYPES) {
      const customZones = [
        // Junto ao prédio de Nero (para ver imediatamente ao sair à rua)
        { x: -371.4, z: 46.5, mode: "talk", yaw: Math.PI * 0.5 },
        { x: -371.4, z: 53.5, mode: "idle", yaw: Math.PI * 0.65 },
        { x: -371.4, z: 58.2, mode: "talk", yaw: -Math.PI * 0.5 },
        // Pink Street (caminhando e conversando nos passeios)
        { ax: -54, az: -3.2, bx: 18, bz: -3.2, mode: "walk" },
        { ax: -42, az: 2.8,  bx: 35, bz: 2.8,  mode: "walk" },
        { ax: -22, az: -1.8, bx: 68, bz: -1.8, mode: "walk" },
        { ax: 8,   az: 3.1,  bx: 96, bz: 3.1,  mode: "walk" },
        { ax: 44,  az: -2.9, bx: 138, bz: -2.9, mode: "walk" },
        { ax: 72,  az: 2.4,  bx: 165, bz: 2.4,  mode: "walk" },
        { x: -12,  z: -3.5,  mode: "talk", yaw: 0.4 },
        { x: 26,   z: 3.4,   mode: "idle", yaw: -0.9 },
        { x: 60,   z: -3.4,  mode: "talk", yaw: 1.2 },
        { x: 92,   z: 3.5,   mode: "talk", yaw: -1.4 },
        { x: 118,  z: -2.5,  mode: "idle", yaw: 2.2 },
        { x: 148,  z: 2.9,   mode: "talk", yaw: 0.6 },
        // Passadiço & Tejo
        { ax: -220, az: 148.0, bx: -110, bz: 148.0, mode: "walk" },
        { ax: -90,  az: 151.0, bx: 30,   bz: 151.0, mode: "walk" },
        { ax: 40,   az: 147.5, bx: 165,  bz: 147.5, mode: "walk" },
        // Ruas transversais e praças
        { ax: 32.54,  az: -26, bx: 32.54,  bz: 36, mode: "walk" },
        { ax: 124.75, az: -28, bx: 124.75, bz: 34, mode: "walk" },
        { x: -348, z: -12.0, mode: "idle", yaw: 0.0 },
        { x: -322, z: 6.5,   mode: "talk", yaw: Math.PI * 0.5 },
        { x: -255, z: 6.5,   mode: "talk", yaw: -Math.PI * 0.5 },
        { x: -185, z: 6.5,   mode: "idle", yaw: 0.2 },
        { x: 175,  z: -2.2,  mode: "talk", yaw: -1.2 },
        { x: 185,  z: 2.4,   mode: "idle", yaw: 1.5 },
        { x: -64,  z: 2.6,   mode: "talk", yaw: 0.9 },
        { x: -371.4, z: 62.5, mode: "idle", yaw: Math.PI * 0.5 },
        { x: -371.4, z: 42.0, mode: "talk", yaw: Math.PI * 0.4 },
        { ax: -155, az: 149.2, bx: -25, bz: 149.2, mode: "walk" },
        { ax: 15,   az: 148.5, bx: 135, bz: 148.5, mode: "walk" },
        { x: 106,  z: -3.4,  mode: "talk", yaw: -0.7 },
        { x: 158,  z: -3.2,  mode: "idle", yaw: 2.5 }
      ];
      let slot = 0;
      window.CustomTextureChars.ARCHETYPES.forEach((arch, ci) => {
        arch.variants.forEach((v, vi) => {
          const zCfg = customZones[slot % customZones.length];
          slot++;
          addStreetNPC({
            ...zCfg,
            name: `${arch.label} (${v.label})`,
            locId: "exterior",
            role: "ped",
            modelId: (ci * 3 + vi) % 20,
            customCharIdx: ci,
            customVariantIdx: vi,
            tInit: ((slot * 0.17) % 0.9) + 0.05,
            dir: (slot % 2 === 0) ? 1 : -1
          });
        });
      });
    }

    // 7. 12 Dançarinos dinâmicos dentro da Discoteca «Elocuente» (R/C)
    const elDoorSpawn = elToWorld(-26.5, 0);
    for (let d = 0; d < 12; d++) {
      const g = new THREE.Group();
      const spot = elToWorld(-14.5 + (d % 4) * 3.0, -6.5 + Math.floor(d / 4) * 4.5);
      const activeInit = d < state.elecuenteCrowdTarget;
      g.position.set(activeInit ? spot.x : elDoorSpawn.x, 0.22, activeInit ? spot.z : elDoorSpawn.z);
      g.visible = activeInit;
      if (attachBlobShadow) attachBlobShadow(g, 0.80, 0.80, 0.025);
      (locationGroups.elecuente || scene).add(g);
      const modelId = (d * 3 + 1) % 20;
      const danceProfile = window.NpcVariants?.pickPartyDanceProfile
        ? window.NpcVariants.pickPartyDanceProfile()
        : { id: "shy_dancing_1", bpm: 132, animSpeed: 0.78, swayAmp: 0.036, bounceAmp: 0.014, yawAmp: 0.07 };
      const inst = createHumanInstance(modelId);
      inst.setAnim("dance", danceProfile.animSpeed);
      g.add(inst.root);
      clubDancers.push({
        modelId, group: g, model: inst.root, homeX: spot.x, homeZ: spot.z,
        mixer: inst.mixer, actions: inst.actions, setAnim: inst.setAnim, isExact: inst.isExact,
        danceProfile, animSpeed: danceProfile.animSpeed, phase: d * 0.8
      });
    }
  }

  function addWanted(ctx, delta = 1, reason = "") {
    const { state } = ctx;
    const prev = state.wantedLevel || 0;
    const next = Math.max(0, Math.min(5, prev + delta));
    state.wantedLevel = next;
    state.wantedDecayTimer = 28.0;
    window.UIShell?.setWantedLevel?.(next, next >= 1);
    if (next > prev && reason) {
      window.UIShell?.showFeedback?.(`🚓 Atenção PSP (${next}★): ${reason}`, "warn", false);
    }
  }

  function handlePlayerKO(ctx) {
    const { state, refs, player, vehicles } = ctx;
    if (window.UIShell?.isShopOpen?.()) window.UIShell.closeShop(true);
    const fine = Math.min(state.money, 25);
    state.money = Math.max(0, state.money - fine);
    state.health = 100;
    state.stamina = 100;
    state.wantedLevel = 0;
    state.bustTimer = 0;
    state.substanceEffect = null;

    if (state.drivingVehicle) {
      const dv = state.drivingVehicle;
      dv.speed = 0; dv.vx = 0; dv.vz = 0;
      state.drivingVehicle = null;
      state.vehicleMount = null;
      document.getElementById("hud-speedo")?.classList.remove("visible");
      window.GameMissionRuntime?.syncEquippedHUD?.(ctx);
      window.AudioEngine?.setCarRadioActive?.(false);
      window.UIShell?.updateSpeedoRadio?.("");
    }
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (v && v.kind === "police") {
        v.policePursuit = false;
        v.sirenOn = false;
      }
    }
    window.AudioEngine?.setSirenLevel?.(0);
    window.UIShell?.setWantedLevel?.(0, false);

    ctx.setActiveLocation?.("exterior");
    state.elevatorFloor = 0;
    state.elevatorY = 0;
    if (refs.elevatorCabin) refs.elevatorCabin.position.y = 0;
    player.pos.set(-370.0, 0.14, 50.0);
    player.vel.set(0, 0, 0);
    player.yaw = Math.PI * 0.5;
    if (player.loco) player.loco.yaw = player.yaw;
    refs.camYaw = player.yaw + Math.PI;
    refs.camPitch = 0.16;
    if (player.group) {
      player.group.position.copy(player.pos);
      player.group.rotation.y = player.yaw;
    }
    for (let i = 0; i < ctx.npcs.length; i++) {
      ctx.npcs[i].hostile = false;
      ctx.npcs[i].confrontTimer = 0;
    }
    window.UIShell?.showFeedback(`Ficaste inconsciente · Tratamento médico (-€${fine})`, "warn", true);
    ctx.saveGame?.("ko");
  }

  function handlePSPBust(ctx) {
    const { state, refs, player, vehicles } = ctx;
    if (window.UIShell?.isShopOpen?.()) window.UIShell.closeShop(true);
    const fine = Math.min(state.money, 15 + (state.wantedLevel || 1) * 10);
    state.money = Math.max(0, state.money - fine);
    state.health = 100;
    state.stamina = 100;
    state.wantedLevel = 0;
    state.bustTimer = 0;
    state.substanceEffect = null;

    if (state.drivingVehicle) {
      const dv = state.drivingVehicle;
      dv.speed = 0; dv.vx = 0; dv.vz = 0;
      state.drivingVehicle = null;
      state.vehicleMount = null;
      document.getElementById("hud-speedo")?.classList.remove("visible");
      window.GameMissionRuntime?.syncEquippedHUD?.(ctx);
      window.AudioEngine?.setCarRadioActive?.(false);
      window.UIShell?.updateSpeedoRadio?.("");
    }
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (v && v.kind === "police") {
        v.policePursuit = false;
        v.sirenOn = false;
        v.speed = 0;
        v.vx = 0;
        v.vz = 0;
      }
    }
    window.AudioEngine?.setSirenLevel?.(0);
    window.UIShell?.setWantedLevel?.(0, false);

    ctx.setActiveLocation?.("exterior");
    state.elevatorFloor = 0;
    state.elevatorY = 0;
    if (refs.elevatorCabin) refs.elevatorCabin.position.y = 0;
    player.pos.set(-370.0, 0.14, 50.0);
    player.vel.set(0, 0, 0);
    player.yaw = Math.PI * 0.5;
    if (player.loco) player.loco.yaw = player.yaw;
    refs.camYaw = player.yaw + Math.PI;
    refs.camPitch = 0.16;
    if (player.group) {
      player.group.position.copy(player.pos);
      player.group.rotation.y = player.yaw;
    }
    for (let i = 0; i < ctx.npcs.length; i++) {
      ctx.npcs[i].hostile = false;
      ctx.npcs[i].confrontTimer = 0;
    }
    window.UIShell?.showFeedback(`🚓 Detido pela PSP · Coima de €${fine}`, "warn", true);
    ctx.saveGame?.("psp_bust");
  }

  function triggerHornReaction(ctx, carPos, carYaw) {
    const { npcs, refs } = ctx;
    if (!carPos || refs.activeLocation !== "exterior") return;
    const fwdX = Math.sin(carYaw || 0), fwdZ = Math.cos(carYaw || 0);
    const rightX = Math.cos(carYaw || 0), rightZ = -Math.sin(carYaw || 0);
    let spoken = false;

    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (!npc || npc.inCar || npc.locId !== "exterior" || npc.knockState || npc.role === "staff") continue;
      const dx = npc.pos.x - carPos.x, dz = npc.pos.z - carPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 18.0 || dist < 0.2) continue;

      const lat = dx * rightX + dz * rightZ;
      const sideSign = lat >= 0 ? 1 : -1;
      const pushX = rightX * sideSign * 2.2 + (dx / dist) * 1.4;
      const pushZ = rightZ * sideSign * 2.2 + (dz / dist) * 1.4;
      npc.pos.x += pushX * 0.25;
      npc.pos.z += pushZ * 0.25;
      if (npc.mode === "walk") {
        const segDx = npc.bx - npc.ax, segDz = npc.bz - npc.az;
        npc.dir = ((pushX * segDx + pushZ * segDz) >= 0) ? 1 : -1;
      } else {
        npc.group.rotation.y = Math.atan2(carPos.x - npc.pos.x, carPos.z - npc.pos.z);
      }

      if (npc.behavior?.reactMode === "confront") {
        npc.confrontTimer = Math.max(npc.confrontTimer || 0, 2.5);
        npc.flinchTimer = 0.2;
      } else {
        npc.fleeTimer = Math.max(npc.fleeTimer || 0, 2.8);
        npc.flinchTimer = 0.4;
        if (npc.setAnim) npc.setAnim("run", 1.15);
      }

      if (!spoken && dist < 13.5) {
        spoken = true;
        const hLine = window.FrasesFeitas?.randomByGroup
          ? window.FrasesFeitas.randomByGroup(npc.groupId, "horn")
          : "Ui! Atenção à estrada!";
        if (hLine) window.UIShell?.showNpcChatter?.(npc.name, hLine);
      }
    }
  }

  function triggerPunchCombo(ctx) {
    const { state, player, npcs } = ctx;
    if (!state.started || state.cutscene || state.drivingVehicle || window.UIShell.isPaused() || window.Rhythm5Lane.isActive()) return;
    if (state.punchCooldown > 0) return;

    state.punchStep = (state.punchStep % 4) + 1;
    state.punchCooldown = 0.28;
    state.fightTimer = 2.6;
    state.idleSeconds = 0;
    window.UIShell.setFightCrosshair(true);
    window.AudioEngine?.playPunch?.();
    window.PlayerLocomotion.triggerMeleeLunge(player.loco, state.punchStep);

    const fwdX = Math.sin(player.yaw), fwdZ = Math.cos(player.yaw);
    let hitSomeone = false;

    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (npc.inCar || !npc.group.visible || npc.knockState) continue;
      const dx = npc.pos.x - player.pos.x, dz = npc.pos.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.45 && (dx * fwdX + dz * fwdZ) / (dist || 1) > 0.2) {
        hitSomeone = true;
        const rm = npc.behavior?.reactMode || "startled";
        npc.flinchTimer = rm === "confront" ? 0.55 : 1.4;
        npc.hp = (npc.hp !== undefined ? npc.hp : 100) - 34;

        if (npc.hp <= 0) {
          npc.hostile = false;
          npc.confrontTimer = 0;
          npc.knockState = {
            vx: fwdX * 3.8, vy: 1.9, vz: fwdZ * 3.8,
            timer: 0, phase: "air", downDuration: 15.0
          };
          addWanted(ctx, 1, "Agressão grave na rua");
        } else if (rm === "confront") {
          npc.hostile = true;
          npc.confrontTimer = 16.0;
          npc.attackCooldown = 0.65;
          if (npc.setAnim) npc.setAnim("flinch", 1.0);
          npc.group.rotation.y = Math.atan2(player.pos.x - npc.pos.x, player.pos.z - npc.pos.z);

          // Chungas próximos juntam-se à confusão
          for (let j = 0; j < npcs.length; j++) {
            const ally = npcs[j];
            if (ally !== npc && ally.group.visible && !ally.inCar && !ally.knockState && ally.behavior?.reactMode === "confront") {
              if (Math.hypot(ally.pos.x - npc.pos.x, ally.pos.z - npc.pos.z) < 9.5) {
                ally.hostile = true;
                ally.confrontTimer = 14.0;
                ally.attackCooldown = 0.8 + Math.random() * 0.4;
              }
            }
          }
        } else {
          npc.fleeTimer = 4.2;
          if (npc.setAnim) npc.setAnim("flinch", 1.0);
          const segDx = npc.bx - npc.ax, segDz = npc.bz - npc.az;
          npc.dir = ((dx * segDx + dz * segDz) >= 0) ? 1 : -1;
          if (rm === "call_police" || Math.random() < 0.45) {
            addWanted(ctx, 1, "Distúrbios na via pública");
          }
        }

        const cLine = window.FrasesFeitas?.randomByGroup
          ? window.FrasesFeitas.randomByGroup(npc.groupId, "combat")
          : window.FrasesFeitas?.randomCombat?.();
        if (cLine) window.UIShell.showNpcChatter(npc.name, cLine);
      }
    }
    if (hitSomeone) ctx.refs.carFX?.addShake?.(0.14);
  }

  function updateWantedSystem(ctx, dt, elapsed) {
    const { state, refs, player, vehicles, queryCollidersNear, getCarGroundY } = ctx;
    const wl = state.wantedLevel || 0;

    if (wl <= 0) {
      window.UIShell?.setWantedLevel?.(0, false);
      window.AudioEngine?.setSirenLevel?.(0);
      for (let i = 0; i < vehicles.length; i++) {
        if (vehicles[i]?.kind === "police") {
          vehicles[i].policePursuit = false;
          vehicles[i].sirenOn = false;
        }
      }
      return;
    }

    if (refs.activeLocation !== "exterior") {
      state.wantedDecayTimer -= dt;
      window.AudioEngine?.setSirenLevel?.(0.12);
      if (state.wantedDecayTimer <= 0) {
        state.wantedLevel = Math.max(0, wl - 1);
        state.wantedDecayTimer = 26.0;
        window.UIShell?.setWantedLevel?.(state.wantedLevel, false);
      }
      return;
    }

    const targetMaxCopCars = wl >= 3 ? 2 : 1;
    const cops = [];
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (!v || v.kind !== "police" || v === state.drivingVehicle || v.health <= 15) {
        if (v && v.kind === "police") {
          v.policePursuit = false;
          v.sirenOn = false;
        }
        continue;
      }
      const d = Math.hypot(v.pos.x - player.pos.x, v.pos.z - player.pos.z);
      cops.push({ v, d });
    }
    cops.sort((a, b) => a.d - b.d);

    let minCopDist = 999;
    for (let i = 0; i < cops.length; i++) {
      const { v, d } = cops[i];
      if (i < targetMaxCopCars) {
        v.policePursuit = true;
        v.sirenOn = true;
        if (d < minCopDist) minCopDist = d;

        // Perseguição ativa da viatura PSP em direção ao jogador
        const tx = player.pos.x, tz = player.pos.z;
        const dx = tx - v.pos.x, dz = tz - v.pos.z;
        const dist = Math.hypot(dx, dz) || 1;
        const stopDist = state.drivingVehicle ? 4.4 : 3.2;
        const wantSpd = dist > stopDist ? Math.min(20, 10.5 + wl * 1.8) : 0;
        v.speed += (wantSpd - (v.speed || 0)) * Math.min(1, dt * 4.2);

        const desiredYaw = Math.atan2(dx, dz);
        const yawErr = window.PlayerLocomotion.wrapAngle(desiredYaw - (v.yaw || 0));
        const maxTurn = 2.6 * dt;
        v.yaw = window.PlayerLocomotion.wrapAngle((v.yaw || 0) + Math.max(-maxTurn, Math.min(maxTurn, yawErr)));
        v.vx = Math.sin(v.yaw) * v.speed;
        v.vz = Math.cos(v.yaw) * v.speed;
        v.pos.x += v.vx * dt;
        v.pos.z += v.vz * dt;
        v.pos.y = getCarGroundY(v.pos.x, v.pos.z);
        v.group.rotation.y = v.yaw;

        if (window.CarPhysicsFX) {
          window.CarPhysicsFX.resolveCarWorldCollisions(v, queryCollidersNear, refs.carFX, null);
        }
      } else {
        v.policePursuit = false;
        v.sirenOn = false;
      }
    }

    const sirenAmp = cops.length ? Math.max(0.14, Math.min(1.0, 1.15 - minCopDist / 85)) : 0.1;
    window.AudioEngine?.setSirenLevel?.(sirenAmp);
    window.UIShell?.setWantedLevel?.(wl, minCopDist < 65);

    const arrestRadius = state.drivingVehicle && Math.abs(state.drivingVehicle.speed) < 1.8 ? 6.2 : 4.2;
    if (minCopDist < arrestRadius) {
      state.bustTimer = (state.bustTimer || 0) + dt;
      if (state.bustTimer >= 2.2) {
        handlePSPBust(ctx);
        return;
      }
    } else {
      state.bustTimer = Math.max(0, (state.bustTimer || 0) - dt * 1.5);
    }

    if (minCopDist > 55) {
      state.wantedDecayTimer -= dt;
      if (state.wantedDecayTimer <= 0) {
        state.wantedLevel = Math.max(0, wl - 1);
        state.wantedDecayTimer = 26.0;
        window.UIShell?.setWantedLevel?.(state.wantedLevel, state.wantedLevel > 0);
      }
    } else {
      state.wantedDecayTimer = 26.0;
    }
  }

  function updateNPCs(ctx, dt, elapsed) {
    const {
      state, refs, player, npcs, missionNpcs, clubDancers, vehicles,
      SLANT_YAW, resolveCollisions
    } = ctx;

    for (const k in missionNpcs) {
      const mn = missionNpcs[k];
      const mLoc = mn.locId || "exterior";
      const vis = (mLoc === refs.activeLocation);
      if (mn.group) mn.group.visible = vis;
      if (vis && mn.mixer) {
        const md = mn.group ? Math.hypot(mn.group.position.x - player.pos.x, mn.group.position.z - player.pos.z) : 0;
        const mStep = md < 16 ? 1 : (md < 30 ? 2 : 4);
        mn._animAccum = (mn._animAccum || 0) + dt;
        mn._animTick = ((mn._animTick || 0) + 1) % mStep;
        if (mn._animTick === 0) { mn.mixer.update(mn._animAccum); mn._animAccum = 0; }
      }
    }

    if (state._fameChatterCooldown > 0) state._fameChatterCooldown -= dt;

    // Orçamento inteligente estilo GTA SA Mobile: mostra/anima apenas os peões mais próximos
    const isMobBudget = typeof document !== "undefined" && document.documentElement.classList.contains("mobile-adaptive");
    const maxVisPeds = refs.activeLocation === "exterior" ? (isMobBudget ? 18 : 28) : 40;
    const maxPedDist = refs.activeLocation === "exterior" ? Math.min(state.lodDistance || 140, isMobBudget ? 42 : 62) : 45;
    let visAllowed = null;
    if (refs.activeLocation === "exterior") {
      const cands = [];
      for (let ni = 0; ni < npcs.length; ni++) {
        const npc = npcs[ni];
        if ((npc.locId || "exterior") !== "exterior") continue;
        if (npc.hostile || npc.knockState || npc.mode === "driver_ai") continue;
        const d = Math.hypot(npc.pos.x - player.pos.x, npc.pos.z - player.pos.z);
        if (d <= maxPedDist) cands.push({ npc, d });
      }
      if (cands.length > maxVisPeds) {
        cands.sort((a, b) => a.d - b.d);
        visAllowed = new Set();
        for (let k = 0; k < maxVisPeds; k++) visAllowed.add(cands[k].npc);
      }
    }

    for (let ni = 0; ni < npcs.length; ni++) {
      const npc = npcs[ni];
      const nLoc = npc.locId || "exterior";
      if (nLoc !== refs.activeLocation || (nLoc === "tasca" && state.missionId === 3)) {
        if (npc.group && npc.group.visible) npc.group.visible = false;
        continue;
      }
      const dist = Math.hypot(npc.pos.x - player.pos.x, npc.pos.z - player.pos.z);
      const mustShow = npc.hostile || npc.knockState || npc.mode === "driver_ai";
      const withinBudget = !visAllowed || mustShow || visAllowed.has(npc);
      const shouldShow = withinBudget && dist <= maxPedDist;
      if (npc.group && npc.group.visible !== shouldShow) npc.group.visible = shouldShow;
      npc.activeAI = shouldShow && dist <= state.npcRadius;

      if (npc.mode === "driver_ai" && npc.inCar) continue;
      if (!npc.activeAI && !npc.knockState && !npc.hostile && npc.mode !== "driver_ai") continue;

      if (window.CarPhysicsFX && window.CarPhysicsFX.stepKnockedPedestrian(npc, dt, (x, z) => getNPCGroundY(ctx, x, z), resolveCollisions)) {
        if (npc.mixer) {
          npc._animAccum = (npc._animAccum || 0) + dt;
          const stepEvery = dist < 16 ? 1 : (dist < 32 ? 2 : 4);
          npc._animTick = ((npc._animTick || 0) + 1) % stepEvery;
          if (npc._animTick === 0) {
            npc.mixer.update(npc._animAccum);
            npc._animAccum = 0;
          }
        }
        continue;
      }

      if (npc.attackCooldown > 0) npc.attackCooldown -= dt;

      // Combate físico hostil (Chungas provocados perseguem e atacam Nero!)
      if (npc.hostile && npc.confrontTimer > 0 && !npc.knockState) {
        npc.confrontTimer -= dt;
        if (dist > 26 || state.drivingVehicle) {
          npc.hostile = false;
          npc.confrontTimer = 0;
        } else {
          npc.group.rotation.y = Math.atan2(player.pos.x - npc.pos.x, player.pos.z - npc.pos.z);
          if (npc.flinchTimer > 0) {
            npc.flinchTimer -= dt;
            if (npc.setAnim) npc.setAnim("flinch", 1.0);
          } else if (dist > 1.55) {
            const chaseSpd = 3.35;
            npc.pos.x += ((player.pos.x - npc.pos.x) / dist) * chaseSpd * dt;
            npc.pos.z += ((player.pos.z - npc.pos.z) / dist) * chaseSpd * dt;
            resolveCollisions(npc.pos, 0.42);
            npc.pos.y = getNPCGroundY(ctx, npc.pos.x, npc.pos.z);
            npc.group.position.copy(npc.pos);
            if (npc.setAnim) npc.setAnim("run", 1.15);
          } else {
            if (npc.setAnim) npc.setAnim("talk", 1.25);
            if (npc.attackCooldown <= 0 && !state.cutscene && !window.Rhythm5Lane.isActive()) {
              npc.attackCooldown = 1.15;
              state.health = Math.max(0, state.health - 9);
              window.AudioEngine?.playPunch?.();
              refs.carFX?.addShake?.(0.24);
              if (state.health <= 0) {
                handlePlayerKO(ctx);
                return;
              }
            }
          }
          if (npc.mixer) npc.mixer.update(dt);
          continue;
        }
      }

      if (npc.flinchTimer > 0) {
        npc.flinchTimer -= dt;
        if (npc.setAnim) npc.setAnim("flinch", 1.0);
      } else if (npc.confrontTimer > 0) {
        npc.confrontTimer -= dt;
        npc.group.rotation.y = Math.atan2(player.pos.x - npc.pos.x, player.pos.z - npc.pos.z);
        if (npc.setAnim) npc.setAnim("talk", 1.15);
      } else if (npc.talkPauseTimer > 0) {
        npc.talkPauseTimer -= dt;
        if (npc.setAnim) npc.setAnim("talk", 1.0);
      } else if (npc.mode === "driver_ai") {
        // Movimento controlado por trafficAI
      } else if (npc.mode === "walk") {
        const dx = npc.bx - npc.ax, dz = npc.bz - npc.az;
        const segLen = Math.hypot(dx, dz) || 1;
        const fleeMult = npc.fleeTimer > 0 ? 1.85 : 1.0;
        if (npc.fleeTimer > 0) npc.fleeTimer -= dt;
        npc.t += (npc.dir * npc.speed * fleeMult * dt) / segLen;
        if (npc.t >= 1) { npc.t = 1; npc.dir = -1; }
        else if (npc.t <= 0) { npc.t = 0; npc.dir = 1; }
        npc.pos.x = npc.ax + dx * npc.t;
        npc.pos.z = npc.az + dz * npc.t;

        for (let vi = 0; vi < vehicles.length; vi++) {
          const v = vehicles[vi];
          if (!v || !v.pos || Math.abs(npc.pos.y - v.pos.y) > 1.8) continue;
          const vdx = npc.pos.x - v.pos.x, vdz = npc.pos.z - v.pos.z;
          const hw = (v.halfW || 0.96) + 0.42, hl = (v.halfL || 2.18) + 0.42;
          const maxR = Math.hypot(hw, hl);
          if (vdx * vdx + vdz * vdz > maxR * maxR) continue;
          const sY = Math.sin(v.yaw || 0), cY = Math.cos(v.yaw || 0);
          const locX = vdx * cY - vdz * sY;
          const locZ = vdx * sY + vdz * cY;
          if (Math.abs(locX) < hw && Math.abs(locZ) < hl) {
            const penX = hw - Math.abs(locX), penZ = hl - Math.abs(locZ);
            let nLocX = locX, nLocZ = locZ;
            if (penX < penZ) nLocX = locX >= 0 ? hw : -hw;
            else nLocZ = locZ >= 0 ? hl : -hl;
            npc.pos.x = v.pos.x + cY * nLocX + sY * nLocZ;
            npc.pos.z = v.pos.z - sY * nLocX + cY * nLocZ;
          }
        }
        npc.pos.y = getNPCGroundY(ctx, npc.pos.x, npc.pos.z);
        npc.group.position.copy(npc.pos);
        npc.group.rotation.y = Math.atan2(dx * npc.dir, dz * npc.dir);
        if (npc.setAnim) npc.setAnim(fleeMult > 1.2 ? "run" : "walk", npc.animSpeed * (fleeMult > 1.2 ? 1.15 : 1.0));
      } else if (npc.mode === "talk") {
        npc.group.rotation.y = npc.baseYaw;
        if (npc.setAnim) npc.setAnim("talk", 0.92);
      } else {
        npc.group.rotation.y = npc.baseYaw;
        if (npc.setAnim) npc.setAnim("idle", 1.0);
      }

      // Reconhecimento espontâneo nas ruas após concerto no Elocuente
      if (state.elecuenteCompleted && !state.cutscene && !window.UIShell.isPaused() && (state._fameChatterCooldown || 0) <= 0) {
        if (nLoc === "exterior" && npc.role === "ped" && dist < 8.5 && dist > 2.0 && Math.random() < 0.008) {
          state._fameChatterCooldown = 16.0;
          npc.talkPauseTimer = 2.8;
          npc.group.rotation.y = Math.atan2(player.pos.x - npc.pos.x, player.pos.z - npc.pos.z);
          const fLine = window.FrasesFeitas?.randomByGroup
            ? window.FrasesFeitas.randomByGroup(npc.groupId, "fame")
            : "Grande concerto no Elocuente, Nero!";
          if (fLine) window.UIShell?.showNpcChatter?.(npc.name, fLine);
        }
      }

      if (npc.mixer) {
        npc._animAccum = (npc._animAccum || 0) + dt;
        const stepEvery = dist < 16 ? 1 : (dist < 32 ? 2 : 4);
        npc._animTick = ((npc._animTick || 0) + 1) % stepEvery;
        if (npc._animTick === 0) {
          npc.mixer.update(npc._animAccum);
          npc._animAccum = 0;
        }
      }
    }

    if (refs.activeLocation === "elecuente") {
      clubDancers.forEach((d, idx) => {
        const shouldDance = idx < state.elecuenteCrowdTarget;
        if (shouldDance) {
          d.group.visible = true;
          d.group.position.x += (d.homeX - d.group.position.x) * Math.min(1, dt * 1.6);
          d.group.position.z += (d.homeZ - d.group.position.z) * Math.min(1, dt * 1.6);
          const dHome = Math.hypot(d.homeX - d.group.position.x, d.homeZ - d.group.position.z);
          if (dHome > 0.35) {
            d.group.rotation.y = Math.atan2(d.homeX - d.group.position.x, d.homeZ - d.group.position.z);
            if (d.setAnim) d.setAnim("walk", 1.15);
          } else {
            const dp = d.danceProfile || {};
            const beatPh = elapsed * ((dp.bpm || 132) / 60) * Math.PI + d.phase;
            d.group.rotation.y = Math.PI * 0.5 + SLANT_YAW + Math.sin(beatPh * 0.5) * (dp.yawAmp || 0.07);
            if (d.model) {
              d.model.rotation.z = Math.sin(beatPh * 0.5) * (dp.swayAmp || 0.036);
              d.model.position.y = Math.abs(Math.sin(beatPh)) * (dp.bounceAmp || 0.014);
            }
            if (d.setAnim) d.setAnim("dance", d.animSpeed);
          }
        } else {
          d.group.visible = false;
        }
        if (d.group.visible && d.mixer) {
          const dd = Math.hypot(d.group.position.x - player.pos.x, d.group.position.z - player.pos.z);
          const dStep = dd < 14 ? 1 : (dd < 26 ? 2 : 4);
          d._animAccum = (d._animAccum || 0) + dt;
          d._animTick = ((d._animTick || 0) + 1) % dStep;
          if (d._animTick === 0) { d.mixer.update(d._animAccum); d._animAccum = 0; }
        }
      });
    } else {
      for (let di = 0; di < clubDancers.length; di++) clubDancers[di].group.visible = false;
    }

    updateWantedSystem(ctx, dt, elapsed);
  }

  return {
    getNPCGroundY,
    spawnWorldNPCs,
    addWanted,
    handlePlayerKO,
    handlePSPBust,
    triggerHornReaction,
    triggerPunchCombo,
    updateNPCs
  };
})();
