// ============================================================================
// MISSION_RUNTIME.JS — Missões, Auto-Save, Compras (Bares/Roulottes/Esquina),
// Reparação de Veículos na Garagem & Prompts Contextuais
// ============================================================================
window.GameMissionRuntime = (function () {
  "use strict";

  const SAVE_KEY = "album_exp_save_v1";

  // Preços e artigos para balcões (UI mostra nome, ícone monocromático e preço)
  const PUNHO_ITEM = { id: "punho", name: "Punho", icon: "../assets/textures/hud_punho.png", qty: 1 };

  const DRINK_CATALOG = [
    { id: "agua",         name: "Água com Gás",   price: 2, hp: 14, stam: 28, icon: "../assets/textures/icons/hud_agua.svg" },
    { id: "cerveja_fino", name: "Cerveja/Fino",   price: 2, hp: 12, stam: 18, icon: "../assets/textures/icons/hud_cerveja_fino.svg" },
    { id: "ginjinha",     name: "Ginjinha",       price: 3, hp: 16, stam: 20, icon: "../assets/textures/icons/hud_ginjinha.svg" },
    { id: "cidra",        name: "Cidra",          price: 3, hp: 14, stam: 20, icon: "../assets/textures/icons/hud_cidra.svg" },
    { id: "bagaco",       name: "Shot de Bagaço", price: 3, hp: 15, stam: 18, icon: "../assets/textures/icons/hud_bagaco.svg" },
    { id: "vinho",        name: "Vinho da Casa",  price: 4, hp: 22, stam: 22, icon: "../assets/textures/icons/hud_vinho.svg" },
    { id: "preta",        name: "Cerveja Preta",  price: 4, hp: 20, stam: 25, icon: "../assets/textures/icons/hud_preta.svg" },
    { id: "gin_tonico",   name: "Gin Tónico",     price: 7, hp: 30, stam: 34, icon: "../assets/textures/icons/hud_gin_tonico.svg" },
    { id: "whisky",       name: "Whisky Novo",    price: 8, hp: 36, stam: 40, icon: "../assets/textures/icons/hud_whisky.svg" }
  ];

  const FOOD_ROULOTTE_CATALOG = [
    { id: "fartura",      name: "Fartura",        price: 2, hp: 18, stam: 25, icon: "../assets/textures/icons/hud_fartura.svg" },
    { id: "agua",         name: "Água com Gás",   price: 2, hp: 14, stam: 28, icon: "../assets/textures/icons/hud_agua.svg" },
    { id: "cerveja_fino", name: "Cerveja/Fino",   price: 2, hp: 12, stam: 18, icon: "../assets/textures/icons/hud_cerveja_fino.svg" },
    { id: "ginjinha",     name: "Ginjinha",       price: 3, hp: 16, stam: 20, icon: "../assets/textures/icons/hud_ginjinha.svg" },
    { id: "bifana",       name: "Bifana no Pão",  price: 4, hp: 36, stam: 35, icon: "../assets/textures/icons/hud_bifana.svg" },
    { id: "cachorro",     name: "Cachorro",       price: 4, hp: 32, stam: 30, icon: "../assets/textures/icons/hud_cachorro.svg" },
    { id: "vinho",        name: "Vinho da Casa",  price: 4, hp: 22, stam: 22, icon: "../assets/textures/icons/hud_vinho.svg" },
    { id: "prego",        name: "Prego no Pão",   price: 5, hp: 46, stam: 40, icon: "../assets/textures/icons/hud_prego.svg" }
  ];

  const DEALER_CATALOG = [
    { id: "erva",      name: "Erva",     price: 15, vibe: true, dur: 28, speedMult: 1.06, fovDelta: -2.0, hp: 5,  stam: 35,  icon: "../assets/textures/icons/hud_erva.svg" },
    { id: "haxixe",    name: "Haxixe",   price: 20, vibe: true, dur: 32, speedMult: 1.04, fovDelta: -3.0, hp: 8,  stam: 40,  icon: "../assets/textures/icons/hud_haxixe.svg" },
    { id: "pastilha",  name: "Pastilha", price: 25, vibe: true, dur: 35, speedMult: 1.16, fovDelta:  4.5, hp: 0,  stam: 85,  icon: "../assets/textures/icons/hud_pastilha.svg" },
    { id: "po",        name: "Pó",       price: 45, vibe: true, dur: 30, speedMult: 1.24, fovDelta:  6.0, hp: 0,  stam: 100, icon: "../assets/textures/icons/hud_po.svg" }
  ];

  function normalizeItemId(id) {
    if (id === "imperial" || id === "fino") return "cerveja_fino";
    return id;
  }

  function findCatalogItem(id) {
    const nid = normalizeItemId(id);
    return DRINK_CATALOG.find(x => x.id === nid)
      || FOOD_ROULOTTE_CATALOG.find(x => x.id === nid)
      || DEALER_CATALOG.find(x => x.id === nid)
      || null;
  }

  function ensureInventoryState(ctx) {
    const st = ctx?.state;
    if (!st) return;
    if (!Array.isArray(st.inventory)) st.inventory = [];
    if (!st.equippedItemId) st.equippedItemId = "punho";
  }

  function syncEquippedHUD(ctx) {
    ensureInventoryState(ctx);
    const st = ctx?.state;
    if (!st) return;
    const inv = st.inventory;
    let cur = null;
    if (st.equippedItemId && st.equippedItemId !== "punho") {
      cur = inv.find(x => x && x.id === st.equippedItemId && x.qty > 0) || null;
      if (!cur) st.equippedItemId = "punho";
    }
    const payload = cur
      ? { id: cur.id, name: cur.name, icon: cur.icon, qty: cur.qty }
      : { ...PUNHO_ITEM };
    window.UIShell?.setEquippedItem?.(payload);
  }

  function addItemToInventory(ctx, item) {
    ensureInventoryState(ctx);
    const st = ctx.state;
    const cid = normalizeItemId(item.id);
    const cat = findCatalogItem(cid) || item;
    let entry = st.inventory.find(x => x && x.id === cid);
    if (entry) {
      entry.qty = (entry.qty || 0) + 1;
      entry.name = cat.name;
      entry.icon = cat.icon;
      entry.hp = cat.hp || 0;
      entry.stam = cat.stam || 0;
    } else {
      entry = {
        id: cid,
        name: cat.name,
        icon: cat.icon,
        hp: cat.hp || 0,
        stam: cat.stam || 0,
        qty: 1
      };
      st.inventory.push(entry);
    }
    st.equippedItemId = cid;
    syncEquippedHUD(ctx);
    return entry;
  }

  function cycleEquippedItem(ctx, dir = 1) {
    ensureInventoryState(ctx);
    const st = ctx.state;
    const activeInv = st.inventory.filter(x => x && x.qty > 0);
    if (activeInv.length === 0) {
      st.equippedItemId = "punho";
      syncEquippedHUD(ctx);
      return PUNHO_ITEM;
    }
    const slots = [PUNHO_ITEM, ...activeInv];
    const curIdx = Math.max(0, slots.findIndex(s => s.id === st.equippedItemId));
    const step = dir < 0 ? -1 : 1;
    const next = slots[(curIdx + step + slots.length) % slots.length];
    st.equippedItemId = next.id;
    syncEquippedHUD(ctx);
    window.AudioEngine?.playToggle?.(true);
    window.UIShell?.showFeedback?.(
      `Na mão: ${next.name}${next.id !== "punho" ? " (×" + next.qty + ")" : ""}`,
      "info",
      false
    );
    return next;
  }

  function useEquippedItem(ctx) {
    ensureInventoryState(ctx);
    const st = ctx.state;
    if (!st.equippedItemId || st.equippedItemId === "punho") return false;
    const idx = st.inventory.findIndex(x => x && x.id === st.equippedItemId && x.qty > 0);
    if (idx < 0) {
      st.equippedItemId = "punho";
      syncEquippedHUD(ctx);
      return false;
    }
    const item = st.inventory[idx];
    const hpGain = item.hp || 12;
    const stamGain = item.stam || 16;
    st.health = Math.min(100, (st.health || 0) + hpGain);
    st.stamina = Math.min(100, (st.stamina || 0) + stamGain);
    item.qty -= 1;
    if (item.qty <= 0) {
      st.inventory.splice(idx, 1);
      st.equippedItemId = "punho";
    }
    syncEquippedHUD(ctx);
    window.AudioEngine?.playToggle?.(true);
    window.UIShell?.showFeedback?.(`${item.name} consumido · +${hpGain} Vida`, "ok", false);
    saveGame(ctx, "item");
    return true;
  }

  function getActiveMission(ctx) {
    return window.MissionsData.MISSIONS.find(m => m.id === ctx.state.missionId) || null;
  }

  function getRadarTarget(ctx) {
    const m = getActiveMission(ctx);
    if (!m) return null;
    const ph = ctx.state.missionPhase;
    if (m.id === 1) {
      if (ph === "wait_start") return { ...m.startPos, letter: m.startLetter || "A", isStart: true };
      if (ph === "talk_manager") return { ...m.managerPos, letter: m.managerLetter || "T", isStart: false };
      return { ...m.targetPos, letter: m.targetLetter || "M", isStart: false };
    }
    if (m.id === 2) {
      if (ph === "wait_beggar") return null; // Obriga a ajudar primeiro o Mendigo (? ciano)
      if (ph === "wait_start") return { ...m.startPos, letter: m.startLetter || "T", isStart: true };
      if (ph === "talk_bouncer") return { ...m.bouncerPos, letter: m.bouncerLetter || "E", isStart: false };
      if (ph === "inspect_cctv") {
        if (ctx.refs.activeLocation === "cctv_room" && m.cctvMonitorsPos) return { ...m.cctvMonitorsPos, letter: "C", isStart: false };
        if (m.cctvDoorPos) return { ...m.cctvDoorPos, letter: "C", isStart: false };
      }
      return { ...m.targetPos, letter: m.targetLetter || "E", isStart: false };
    }
    if (m.id === 3) {
      if (ph === "wait_start") return { ...m.startPos, letter: m.startLetter || "H", isStart: true };
      if (ph === "drive_to_manager") return { ...m.managerBarPos, letter: m.managerLetter || "T", isStart: false };
      if (ph === "chase_to_forest") {
        return window.GameStoryExpansion?.getChaseRadarTarget?.(ctx) || { ...m.forestPos, letter: m.targetLetter || "F", isStart: false };
      }
      return { ...m.forestPos, letter: m.targetLetter || "F", isStart: false };
    }
    return { ...m.targetPos, letter: m.targetLetter || "M", isStart: false };
  }

  function saveGame(ctx, reason = "auto") {
    const { state, refs, player } = ctx;
    if (!state.started) return false;
    try {
      const payload = {
        version: 1,
        reason,
        money: Math.max(0, Math.round(state.money || 0)),
        health: Math.max(10, Math.round(state.health || 100)),
        stamina: Math.max(0, Math.round(state.stamina || 100)),
        missionId: state.missionId || 1,
        missionPhase: state.missionPhase || "wait_start",
        elecuenteCompleted: !!state.elecuenteCompleted,
        cctvRevealSeen: !!state.cctvRevealSeen,
        cctvDiscovered: !!state.cctvDiscovered,
        sideBeggarPhase: state.sideBeggarPhase || "idle",
        sideGaragePhase: state.sideGaragePhase || "idle",
        hasVipBracelet: !!state.hasVipBracelet,
        foundQrIds: Array.isArray(state.foundQrIds) ? state.foundQrIds.slice() : [],
        radioEasterFound: !!state.radioEasterFound,
        activeLocation: refs.activeLocation || "exterior",
        elevatorFloor: state.elevatorFloor || 0,
        playerPos: {
          x: Number(player.pos.x.toFixed(2)),
          y: Number(player.pos.y.toFixed(2)),
          z: Number(player.pos.z.toFixed(2))
        },
        playerYaw: Number((player.yaw || 0).toFixed(3)),
        inventory: Array.isArray(state.inventory)
          ? state.inventory.filter(x => x && x.qty > 0).map(x => ({ id: x.id, qty: x.qty }))
          : [],
        equippedItemId: state.equippedItemId || "punho",
        editorMode: !!window.UIShell?.isSavedAsEditor?.(),
        savedAt: Date.now()
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      window.UIShell?.showAutoSave?.("GUARDADO");
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadSavedGame(ctx) {
    const { state, refs, player } = ctx;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object") return false;
      if (Number.isFinite(data.money)) state.money = Math.max(0, Math.round(data.money));
      if (Number.isFinite(data.health)) state.health = Math.max(20, Math.min(100, data.health));
      if (Number.isFinite(data.stamina)) state.stamina = Math.max(10, Math.min(100, data.stamina));
      if (Number.isFinite(data.missionId)) state.missionId = Math.max(1, Math.min(4, data.missionId));
      if (typeof data.missionPhase === "string") state.missionPhase = data.missionPhase;
      if (typeof data.elecuenteCompleted === "boolean") state.elecuenteCompleted = data.elecuenteCompleted;
      state.cctvRevealSeen = !!data.cctvRevealSeen;
      state.cctvDiscovered = !!data.cctvDiscovered;
      state.sideBeggarPhase = typeof data.sideBeggarPhase === "string" ? data.sideBeggarPhase : "idle";
      state.sideGaragePhase = typeof data.sideGaragePhase === "string" ? data.sideGaragePhase : "idle";
      state.hasVipBracelet = !!data.hasVipBracelet;
      if (state.missionId === 2 && state.missionPhase === "wait_beggar" && state.hasVipBracelet) {
        state.missionPhase = "wait_start";
      }
      state.foundQrIds = Array.isArray(data.foundQrIds) ? data.foundQrIds.slice() : [];
      state.radioEasterFound = !!data.radioEasterFound;

      const homeX = -24.30 + (ctx.HOME_OX ?? -350.62);
      const homeY = 4.2;
      const homeZ = 8.30 + (ctx.HOME_OZ ?? 50.0);
      const homeYaw = Math.PI;
      player.pos.set(homeX, homeY, homeZ);
      player.vel.set(0, 0, 0);
      player.yaw = homeYaw;
      if (player.loco) player.loco.yaw = homeYaw;
      refs.camYaw = 0.0;
      refs.camPitch = 0.16;
      state.elevatorFloor = 1;
      state.elevatorY = 4.2;
      if (refs.elevatorCabin) refs.elevatorCabin.position.y = 4.2;
      if (player.group) {
        player.group.position.copy(player.pos);
        player.group.rotation.y = player.yaw;
      }
      ctx.setActiveLocation?.("hero_house");
      if (data.editorMode === true && window.UIShell?.setEditorMode) {
        let edPref = null;
        try { edPref = localStorage.getItem("album_exp_editor_saved_v1"); } catch (_) {}
        if (edPref !== "0") {
          window.UIShell.setEditorMode(true, { silent: true, skipSaveCallback: true });
        }
      }
      state.inventory = [];
      if (Array.isArray(data.inventory)) {
        data.inventory.forEach(saved => {
          if (!saved || !saved.id || !(saved.qty > 0)) return;
          const nid = normalizeItemId(saved.id);
          const cat = findCatalogItem(nid);
          if (!cat) return;
          const ex = state.inventory.find(x => x.id === nid);
          if (ex) { ex.qty += Math.max(1, Math.round(saved.qty)); return; }
          state.inventory.push({
            id: cat.id,
            name: cat.name,
            icon: cat.icon,
            hp: cat.hp || 0,
            stam: cat.stam || 0,
            qty: Math.max(1, Math.round(saved.qty))
          });
        });
      }
      state.equippedItemId = normalizeItemId(data.equippedItemId || "punho");
      syncEquippedHUD(ctx);
      window.GameStoryExpansion?.syncState?.(ctx);
      window.UIShell?.refreshBriefing?.(state.missionId <= 3 ? state.missionId : 0);
      return true;
    } catch (_) {
      return false;
    }
  }

  function completeCurrentMission(ctx) {
    const { state } = ctx;
    const m = getActiveMission(ctx);
    if (!m) return;
    state.money += m.reward;
    if (m.id === 2) state.elecuenteCompleted = true;
    window.UIShell.showMissionPassed(m.reward);
    state.missionId++;
    if (state.missionId === 2) {
      state.missionPhase = state.hasVipBracelet ? "wait_start" : "wait_beggar";
      if (!state.hasVipBracelet) {
        window.UIShell.showMissionToast?.(
          "Missão 2 Bloqueada",
          "Ajuda primeiro o Mendigo (?) na Pink Street para ganhar a Pulseira VIP do 2.º Piso do Elocuente!"
        );
      }
    } else {
      state.missionPhase = state.missionId <= 3 ? "wait_start" : "done_all";
    }
    window.GameStoryExpansion?.syncState?.(ctx);
    window.UIShell.refreshBriefing(state.missionId <= 3 ? state.missionId : 0);
    saveGame(ctx, "mission");
  }

  function distPointToSegment2D(px, pz, ax, az, bx, bz) {
    const abx = bx - ax, abz = bz - az;
    const len2 = abx * abx + abz * abz;
    const t = len2 > 1e-6 ? Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / len2)) : 0;
    const cx = ax + abx * t, cz = az + abz * t;
    return { dist: Math.hypot(px - cx, pz - cz), x: cx, z: cz };
  }

  function findNearestHeroDoor(ctx) {
    const { refs, player } = ctx;
    if (refs.activeLocation !== "hero_house") return null;
    const doors = refs.heroDoors || [];
    const p = player.pos;
    let best = null, bestD = 2.05;
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      if (Math.abs(p.y - d.y) > 1.6) continue;
      const dist = Math.hypot(p.x - d.x, p.z - d.z);
      if (dist < bestD) { bestD = dist; best = { door: d, dist }; }
    }
    return best;
  }

  function findNearestBedroomSwitch(ctx) {
    const { refs, player } = ctx;
    if (refs.activeLocation !== "hero_house") return null;
    const list = refs.bedroomLights || [];
    const p = player.pos;
    if (p.y < 2.8 || p.y > 7.2) return null;
    let best = null, bestD = 1.95;
    for (let i = 0; i < list.length; i++) {
      const sw = list[i];
      const dist = Math.hypot(p.x - sw.x, p.z - sw.z);
      if (dist < bestD) { bestD = dist; best = { sw, dist }; }
    }
    return best;
  }

  function findNearbyShopCounter(ctx) {
    const { player, refs, state } = ctx;
    const p = player.pos;

    if (refs.activeLocation !== "exterior") {
      const bars = refs.barCounters || [];
      for (let i = 0; i < bars.length; i++) {
        const b = bars[i];
        if (b.locId !== refs.activeLocation) continue;
        if (b.minY !== undefined && p.y < b.minY) continue;
        if (b.maxY !== undefined && p.y > b.maxY) continue;
        if (b.id === "musicbox" && state.missionId === 1 && state.missionPhase === "goto_target") {
          const m1 = getActiveMission(ctx);
          if (m1 && Math.hypot(p.x - m1.targetPos.x, p.z - m1.targetPos.z) < 2.5) return null;
        }
        let dist = Math.hypot(p.x - b.x, p.z - b.z);
        let ax = b.x, az = b.z;
        if (Array.isArray(b.segments) && b.segments.length > 0) {
          for (let si = 0; si < b.segments.length; si++) {
            const seg = b.segments[si];
            const res = distPointToSegment2D(p.x, p.z, seg[0].x, seg[0].z, seg[1].x, seg[1].z);
            if (res.dist < dist) { dist = res.dist; ax = res.x; az = res.z; }
          }
        }
        if (dist < (b.radius || 2.9)) {
          const isVipElocuente = b.id === "elocuente_vip" && !!state.hasVipBracelet;
          return {
            kind: "bar",
            title: isVipElocuente ? "Bar VIP · 2.º Piso Elocuente (€0)" : (b.title || "Balcão"),
            prompt: isVipElocuente
              ? "[E] Bar VIP Elocuente (Bebidas €0 c/ Pulseira)"
              : `[E] Comprar Bebidas (${b.label || "Balcão"})`,
            pos: { x: ax, y: (b.y !== undefined ? b.y : p.y) + 1.0, z: az },
            catalog: isVipElocuente ? DRINK_CATALOG.map(d => ({ ...d, price: 0 })) : DRINK_CATALOG
          };
        }
      }
      return null;
    }

    // Roulottes do Passadiço do Tejo (bebidas & comida)
    const roulottes = refs.roulotteCounters || [];
    for (let i = 0; i < roulottes.length; i++) {
      const r = roulottes[i];
      if (Math.hypot(p.x - r.serviceX, p.z - r.serviceZ) < 4.0) {
        const isFood = r.category === "comida";
        return {
          kind: "roulotte",
          title: r.label || "Roulotte Ribeirinha",
          prompt: `[E] ${isFood ? "Roulotte · Comida & Bebidas" : "Roulotte · Bebidas"}`,
          pos: { x: r.serviceX, y: 1.25, z: r.serviceZ },
          catalog: isFood ? FOOD_ROULOTTE_CATALOG : DRINK_CATALOG
        };
      }
    }

    // Vendedores de Esquina (2 cantos discretos na cidade)
    const dealers = refs.cornerDealers || [];
    for (let i = 0; i < dealers.length; i++) {
      const d = dealers[i];
      if (Math.hypot(p.x - d.x, p.z - d.z) < 3.2 && Math.abs(p.y - (d.y || 0.14)) < 1.8) {
        return {
          kind: "dealer",
          title: d.title || "Esquina da Noite",
          prompt: "[E] Falar com Contacto da Esquina",
          pos: { x: d.x, y: (d.y || 0.14) + 1.45, z: d.z },
          catalog: DEALER_CATALOG
        };
      }
    }

    return null;
  }

  function findGarageRepairCandidate(ctx) {
    const { refs, state, player } = ctx;
    if (refs.activeLocation !== "exterior" || !refs.garageRepairCenter) return null;
    const refPos = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
    const gc = refs.garageRepairCenter;
    if (Math.hypot(refPos.x - gc.x, refPos.z - gc.z) > 12.0) return null;
    const veh = state.drivingVehicle || ctx.findNearestDrivableVehicle?.(6.5);
    if (!veh || (veh.health === undefined || veh.health >= 99)) return null;
    const cost = Math.max(10, Math.min(50, Math.round((100 - Math.max(0, veh.health)) * 0.5)));
    return { vehicle: veh, cost };
  }

  function openShopForTarget(ctx, target) {
    const { state, vehicles, player } = ctx;
    if (!target || !window.UIShell?.openShop) return;
    const uiItems = target.catalog.map(item => ({ id: item.id, name: item.name, price: item.price, icon: item.icon }));
    window.UIShell.openShop({
      title: target.title,
      money: state.money,
      items: uiItems,
      onBuy: (picked) => {
        const full = target.catalog.find(x => x.id === picked.id);
        if (!full) return;
        if (state.money < full.price) {
          window.UIShell.showFeedback(`Dinheiro insuficiente (€${full.price})`, "warn", false);
          return;
        }
        state.money -= full.price;
        window.UIShell.updateShopMoney(state.money);
        if (full.vibe) {
          if (full.hp) state.health = Math.min(100, state.health + full.hp);
          if (full.stam) state.stamina = Math.min(100, state.stamina + full.stam);
          state.substanceEffect = {
            id: full.id,
            name: full.name,
            timer: full.dur || 28,
            speedMult: full.speedMult || 1.1,
            fovDelta: full.fovDelta || 2.5
          };
          // Patrulha da PSP próxima repara na compra de esquina
          for (let i = 0; i < vehicles.length; i++) {
            const v = vehicles[i];
            if (v && v.kind === "police" && v.health > 10 && Math.hypot(v.pos.x - player.pos.x, v.pos.z - player.pos.z) < 34) {
              ctx.addWanted?.(1, "Transação avistada pela PSP");
              break;
            }
          }
          window.AudioEngine?.playCashRegister?.();
          window.UIShell.showFeedback(`${full.name} · -€${full.price}`, "ok", false);
        } else {
          addItemToInventory(ctx, full);
          window.AudioEngine?.playCashRegister?.();
          window.UIShell.showFeedback(`${full.name} na mão (-€${full.price}) · Clique/[G] usar · [Q] trocar`, "ok", false);
        }
        saveGame(ctx, "shop");
      }
    });
  }

  function applyGarageRepair(ctx, cand) {
    const { state, refs } = ctx;
    if (!cand || !cand.vehicle) return;
    if (state.money < cand.cost) {
      window.UIShell.showFeedback(`Reparação custa €${cand.cost} (saldo insuficiente)`, "warn", false);
      return;
    }
    state.money -= cand.cost;
    window.CarPhysicsFX?.repairVehicle?.(cand.vehicle, refs.carFX);
    window.AudioEngine?.playCashRegister?.();
    window.UIShell.showFeedback(`🔧 ${cand.vehicle.name} reparado (-€${cand.cost})`, "ok", false);
    saveGame(ctx, "repair");
  }

  function handleInteractE(ctx) {
    const { state, player, refs, HOME_OX, HOME_OZ, elToWorld, npcs } = ctx;
    if (state.cutscene || window.Rhythm5Lane.isActive() || window.UIShell.isPaused() || window.UIShell.isShopOpen?.()) return;

    // Permitir reparar na Garagem do Videoclip mesmo sentado ao volante
    if (state.drivingVehicle) {
      const rep = findGarageRepairCandidate(ctx);
      if (rep) applyGarageRepair(ctx, rep);
      return;
    }

    const p = player.pos;

    // 1. Elevador central da Casa de Nero (Seletor rápido de 3 pisos: R/C · 1.º Direito · 2.º Andar)
    if (refs.activeLocation === "hero_house" && Math.hypot(p.x - (-28.0 + HOME_OX), p.z - HOME_OZ) < 3.5 && p.y < 10.5) {
      if (state.elevatorMoving) {
        window.UIShell.showFeedback("🛗 Elevador em movimento...", "warn", false);
        return;
      }
      const goFloor = (floorIdx) => {
        if (floorIdx === state.elevatorFloor) {
          window.UIShell.showFeedback("Já estás neste piso.", "info", false);
          return;
        }
        state.elevatorFloor = floorIdx;
        state.elevatorTargetY = floorIdx === 2 ? 8.4 : (floorIdx === 1 ? 4.2 : 0.0);
        state.elevatorMoving = true;
        player.pos.set(-28.0 + HOME_OX, state.elevatorY + 0.16, HOME_OZ);
        window.AudioEngine?.playElevatorBell?.();
        window.AudioEngine?.playElevatorHum?.(true);
        const fName = floorIdx === 2 ? "2.º Andar" : (floorIdx === 1 ? "1.º Direito · Casa de Nero" : "R/C · Rua");
        window.UIShell.showFeedback(`🛗 A ir para: ${fName}`, "info", false);
      };
      if (window.UIShell?.openElevatorMenu) {
        window.UIShell.openElevatorMenu(state.elevatorFloor, goFloor);
      } else {
        goFloor((state.elevatorFloor + 1) % 3);
      }
      return;
    }

    // 2. Piano Vertical (nova Sala do 1.º Direito · T4)
    if (refs.activeLocation === "hero_house" && p.y > 3.2 && p.y < 7.0 && Math.hypot(p.x - (-41.6 + HOME_OX), p.z - (9.5 + HOME_OZ)) < 2.8) {
      window.Rhythm5Lane.open({
        mode: "piano",
        onFinish: (res) => {
          if (res.completed) {
            window.UIShell.showFeedback(`Ensaio concluído (${res.score} pts)`, "ok", false);
            saveGame(ctx, "piano");
          }
        }
      });
      return;
    }

    // 3. Portas Articuladas & Interruptores de Luz dos 4 Quartos (escolhe o mais próximo!)
    const nearDoor = findNearestHeroDoor(ctx);
    const nearSw = findNearestBedroomSwitch(ctx);
    if (nearDoor || nearSw) {
      if (nearSw && (!nearDoor || nearSw.dist <= nearDoor.dist)) {
        const sw = nearSw.sw;
        sw.on = !sw.on;
        sw.light.intensity = sw.on ? 1.55 : 0.0;
        if (sw.led && sw.led.material) sw.led.material.color.setHex(sw.on ? 0x22cc66 : 0x993322);
        window.AudioEngine?.playToggle?.(sw.on);
        window.UIShell.showFeedback(sw.on ? `💡 Luz acesa (${sw.roomName})` : `💡 Luz apagada (${sw.roomName})`, "info", false);
        return;
      }
      if (nearDoor) {
        const d = nearDoor.door;
        d.open = !d.open;
        if (d.collider) d.collider.disabled = d.open;
        window.AudioEngine?.playToggle?.(d.open);
        return;
      }
    }

    // 4. Palco DJ da Discoteca «Elocuente» (2.º Piso VIP y>=3.8) ou Palco do «Music Box»
    const djPosVip = elToWorld(1.2, -1.0);
    const inElocVipStage = refs.activeLocation === "elecuente" && p.y >= 3.8 && Math.hypot(p.x - djPosVip.x, p.z - djPosVip.z) < 4.5;
    const inMusicBoxStage = refs.activeLocation === "musicbox" && Math.hypot(p.x - (-12.8), p.z - (-12.2)) < 3.6;

    if (inMusicBoxStage) {
      const m1Active = state.missionId === 1 && state.missionPhase === "goto_target";
      window.Rhythm5Lane.open({
        mode: "musicbox",
        lockedDifficulty: m1Active ? "facil" : null,
        onFinish: (res) => {
          if (res.completed) {
            if (m1Active) {
              completeCurrentMission(ctx);
            } else {
              state.money += 45;
              window.UIShell.showFeedback(`Atuação no Music Box: +€45 (${res.score} pts)`, "ok", false);
              saveGame(ctx, "musicbox");
            }
          }
        }
      });
      return;
    }

    if (inElocVipStage) {
      const m = getActiveMission(ctx);
      const launchElocShow = () => {
        window.Rhythm5Lane.open({
          mode: "elecuente",
          onCrowdChange: (c) => { state.elecuenteCrowdTarget = c; },
          onFinish: (res) => {
            if (res.completed) {
              state.elecuenteCompleted = true;
              if (state.missionId === 2 && state.missionPhase === "goto_target") {
                state.missionPhase = "inspect_cctv";
                const cctvPortal = ctx.doorPortals?.find(d => d.id === "cctv_room");
                if (cctvPortal?.extCone) cctvPortal.extCone.visible = true;
                window.UIShell?.refreshBriefing?.(2);
                window.UIShell?.showMissionToast?.(
                  "Porta «VIGILÂNCIA · CÂMARAS» Aberta!",
                  "No fundo do 2.º Piso VIP abriu-se a porta das câmaras — entra para investigar!"
                );
                saveGame(ctx, "m2_cctv_unlocked");
              } else {
                state.money += 60;
                window.UIShell.showFeedback(`Atuação Elocuente 2.º Piso VIP: +€60 (${res.score} pts)`, "ok", false);
                saveGame(ctx, "elecuente");
              }
            }
          }
        });
      };
      if (m && m.id === 2 && state.missionPhase === "goto_target" && m.cutscenePigFlash) {
        ctx.startCutscene(m.cutscenePigFlash, djPosVip, launchElocShow);
      } else {
        launchElocShow();
      }
      return;
    }

    // 4b. Conjunto de 6 Monitores Modernos da Sala de Vigilância (CCTV) — revela o plano do Manager e desbloqueia M3!
    if (refs.activeLocation === "cctv_room" && (state.cctvViewMode || Math.hypot(p.x - 222.0, p.z - (-15.20)) < 2.6)) {
      if (state.cctvViewMode) {
        state.cctvViewMode = false;
        window.AudioEngine?.playUiClick?.();
        return;
      }
      const m2 = getActiveMission(ctx);
      if (m2 && m2.id === 2 && state.missionPhase === "inspect_cctv") {
        state.cctvDiscovered = true;
        if (m2.cutsceneCctvDesk) {
          ctx.startCutscene(m2.cutsceneCctvDesk, { x: 222.0, y: 80.16, z: -16.57 }, () => completeCurrentMission(ctx));
        } else {
          completeCurrentMission(ctx);
        }
      } else {
        state.cctvViewMode = true;
        window.AudioEngine?.playUiClick?.();
      }
      return;
    }

    // 5. Missões ativas (M1 · M2 · M3)
    const m = getActiveMission(ctx);
    if (m) {
      if (state.missionPhase === "wait_start" && Math.hypot(p.x - m.startPos.x, p.z - m.startPos.z) < 3.6) {
        const allowHere = m.id !== 2 || refs.activeLocation === "tasca";
        if (allowHere) {
          ctx.startCutscene(m.cutsceneStart, m.startPos, () => {
            if (m.id === 1) state.missionPhase = "talk_manager";
            else if (m.id === 2) state.missionPhase = "talk_bouncer";
            else if (m.id === 3) state.missionPhase = "drive_to_manager";
            window.GameStoryExpansion?.syncState?.(ctx);
            window.UIShell.showMissionTitleCorner(m.title);
            window.UIShell.refreshBriefing(m.id);
            saveGame(ctx, "mission_start");
          });
          return;
        }
      }
      if (m.id === 1 && state.missionPhase === "talk_manager" && refs.activeLocation === "tasca" && Math.hypot(p.x - m.managerPos.x, p.z - m.managerPos.z) < 3.8) {
        ctx.startCutscene(m.cutsceneManager, m.managerPos, () => {
          state.missionPhase = "goto_target";
          window.UIShell.showMissionTitleCorner(m.title);
          window.UIShell.refreshBriefing(m.id);
          saveGame(ctx, "m1_manager");
        });
        return;
      }
      if (m.id === 2 && state.missionPhase === "talk_bouncer" && refs.activeLocation === "exterior" && Math.hypot(p.x - m.bouncerPos.x, p.z - m.bouncerPos.z) < 3.8) {
        ctx.startCutscene(m.cutsceneBouncer, m.bouncerPos, () => {
          state.missionPhase = "goto_target";
          window.UIShell.refreshBriefing(m.id);
          saveGame(ctx, "m2_bouncer");
        });
        return;
      }
    }

    // 5b. Expansão de História (Side Quest Casa do Mendigo, Cartazes QR, Parede & Rádio Portátil)
    if (window.GameStoryExpansion?.handleInteractE?.(ctx)) {
      return;
    }

    // 6. Reparação de veículo na Garagem (a pé ao lado do carro)
    const repairCand = findGarageRepairCandidate(ctx);
    if (repairCand) {
      applyGarageRepair(ctx, repairCand);
      return;
    }

    // 7. Balcões de Bares / Roulottes / Vendedores de Esquina
    const shopTarget = findNearbyShopCounter(ctx);
    if (shopTarget) {
      openShopForTarget(ctx, shopTarget);
      return;
    }

    // 8. Conversação direta com NPC próximo
    let nearestNpc = null, bestNpcD = 3.0;
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (!npc.group.visible || npc.inCar) continue;
      const d = Math.hypot(npc.pos.x - p.x, npc.pos.z - p.z);
      if (d < bestNpcD && Math.abs(p.y - npc.pos.y) < 1.8) {
        bestNpcD = d;
        nearestNpc = npc;
      }
    }
    if (nearestNpc) {
      nearestNpc.talkPauseTimer = 3.6;
      nearestNpc.group.rotation.y = Math.atan2(p.x - nearestNpc.pos.x, p.z - nearestNpc.pos.z);
      if (nearestNpc.setAnim) nearestNpc.setAnim("talk", 1.0);
      window.AudioEngine?.playVoiceBlip?.(185);
      const chatMode = (state.elecuenteCompleted && Math.random() < 0.6) ? "fame" : "ambient";
      const line = window.FrasesFeitas?.randomByGroup
        ? window.FrasesFeitas.randomByGroup(nearestNpc.groupId, chatMode)
        : (window.FrasesFeitas?.randomAmbient?.() || "Boa noite por Lisboa.");
      window.UIShell.showNpcChatter(nearestNpc.name, line);
    }
  }

  function projectWorldPrompt(ctx, worldPos) {
    const { THREE, camera } = ctx;
    if (!worldPos || !camera || !THREE) return null;
    const v = new THREE.Vector3(worldPos.x, worldPos.y, worldPos.z);
    v.project(camera);
    if (v.z > 1.0 || v.z < -1.0) return null;
    return {
      nx: v.x * 0.5 + 0.5,
      ny: -v.y * 0.5 + 0.5
    };
  }

  function updatePrompts(ctx) {
    const { state, player, refs, HOME_OX, HOME_OZ, elToWorld, npcs } = ctx;
    if (!state.started || state.cutscene || window.Rhythm5Lane.isActive() || window.UIShell.isPaused() || window.UIShell.isShopOpen?.() || window.UIShell.isElevatorMenuOpen?.()) {
      window.UIShell.setPrompt("");
      return;
    }
    if (state.drivingVehicle) {
      const rep = findGarageRepairCandidate(ctx);
      if (rep) {
        window.UIShell.setPrompt(
          `[E] Reparar ${rep.vehicle.name} (€${rep.cost}) · [R] Rádio · [F] Sair`,
          projectWorldPrompt(ctx, { x: rep.vehicle.pos.x, y: rep.vehicle.pos.y + 1.25, z: rep.vehicle.pos.z })
        );
      } else {
        window.UIShell.setPrompt("[W/S] Acelerar · [A/D] Virar · [Espaço] Drift · [H] Buzina · [R] Rádio · [F] Sair", null);
      }
      return;
    }

    const p = player.pos;
    if (refs.activeLocation === "hero_house" && Math.hypot(p.x - (-28.0 + HOME_OX), p.z - HOME_OZ) < 3.5 && p.y < 10.5) {
      const py = state.elevatorFloor === 2 ? 8.4 : (state.elevatorFloor === 1 ? 4.2 : 0.2);
      window.UIShell.setPrompt(
        "[E] Elevador Central (Escolher Piso)",
        projectWorldPrompt(ctx, { x: -25.4 + HOME_OX, y: py + 1.35, z: HOME_OZ })
      );
      return;
    }
    if (refs.activeLocation === "hero_house" && p.y > 3.2 && p.y < 7.0 && Math.hypot(p.x - (-41.6 + HOME_OX), p.z - (9.5 + HOME_OZ)) < 2.8) {
      window.UIShell.setPrompt(
        "[E] Treinar no Piano Vertical (5 Pistas)",
        projectWorldPrompt(ctx, { x: -41.1 + HOME_OX, y: 5.15, z: 9.5 + HOME_OZ })
      );
      return;
    }
    const nearDoor = findNearestHeroDoor(ctx);
    const nearSw = findNearestBedroomSwitch(ctx);
    if (nearDoor || nearSw) {
      if (nearSw && (!nearDoor || nearSw.dist <= nearDoor.dist)) {
        const sw = nearSw.sw;
        window.UIShell.setPrompt(
          sw.on ? `[E] Apagar Luz (${sw.roomName})` : `[E] Acender Luz (${sw.roomName})`,
          projectWorldPrompt(ctx, { x: sw.x, y: 5.45, z: sw.z })
        );
        return;
      }
      if (nearDoor) {
        const d = nearDoor.door;
        window.UIShell.setPrompt(
          d.open ? `[E] Fechar ${d.label}` : `[E] Abrir ${d.label}`,
          projectWorldPrompt(ctx, { x: d.x, y: d.y + 1.15, z: d.z })
        );
        return;
      }
    }
    const djPromptPos = elToWorld(1.2, -1.0);
    if (refs.activeLocation === "elecuente" && p.y >= 3.8 && Math.hypot(p.x - djPromptPos.x, p.z - djPromptPos.z) < 4.5) {
      window.UIShell.setPrompt(
        "[E] Subir ao Palco VIP do «Elocuente» (2.º Piso · 5 Pistas)",
        projectWorldPrompt(ctx, { x: djPromptPos.x, y: 6.1, z: djPromptPos.z })
      );
      return;
    }
    if (refs.activeLocation === "musicbox" && Math.hypot(p.x - (-12.8), p.z - (-12.2)) < 3.6) {
      const m1A = state.missionId === 1 && state.missionPhase === "goto_target";
      window.UIShell.setPrompt(
        m1A ? "[E] Atuação de Estreia no «Music Box» (5 Pistas · Modo Fácil)" : "[E] Tocar no Palco do «Music Box» (5 Pistas)",
        projectWorldPrompt(ctx, { x: -12.8, y: 1.55, z: -12.2 })
      );
      return;
    }

    if (refs.activeLocation === "cctv_room" && state.cctvViewMode) {
      window.UIShell.setPrompt("[E] Voltar", null);
      return;
    }
    if (refs.activeLocation === "cctv_room" && Math.hypot(p.x - 222.0, p.z - (-15.20)) < 2.6) {
      window.UIShell.setPrompt(
        "[E] Ver Conjunto de Monitores",
        projectWorldPrompt(ctx, { x: 222.0, y: 81.52, z: -16.50 })
      );
      return;
    }

    const m = getActiveMission(ctx);
    const startLoc = m && m.id === 2 ? "tasca" : "exterior";
    if (m && state.missionPhase === "wait_start" && refs.activeLocation === startLoc && Math.hypot(p.x - m.startPos.x, p.z - m.startPos.z) < 3.6) {
      window.UIShell.setPrompt(
        `[E] Falar com ${m.startNpcName} — Missão ${m.id}`,
        projectWorldPrompt(ctx, { x: m.startPos.x, y: (m.startPos.y || 0.14) + 1.45, z: m.startPos.z })
      );
      return;
    }
    if (m && m.id === 1 && state.missionPhase === "talk_manager" && refs.activeLocation === "tasca" && Math.hypot(p.x - m.managerPos.x, p.z - m.managerPos.z) < 3.8) {
      window.UIShell.setPrompt(
        "[E] Falar com o Manager da Noite (Tasca do Cais)",
        projectWorldPrompt(ctx, { x: m.managerPos.x, y: (m.managerPos.y || 0.16) + 1.45, z: m.managerPos.z })
      );
      return;
    }
    if (m && m.id === 2 && state.missionPhase === "talk_bouncer" && refs.activeLocation === "exterior" && Math.hypot(p.x - m.bouncerPos.x, p.z - m.bouncerPos.z) < 3.8) {
      window.UIShell.setPrompt(
        "[E] Falar com o Segurança do «Elocuente»",
        projectWorldPrompt(ctx, { x: m.bouncerPos.x, y: (m.bouncerPos.y || 0.14) + 1.45, z: m.bouncerPos.z })
      );
      return;
    }

    const storyPrompt = window.GameStoryExpansion?.getPrompt?.(ctx);
    if (storyPrompt) {
      const spText = typeof storyPrompt === "string" ? storyPrompt : storyPrompt.text;
      const spAnchor = (storyPrompt && typeof storyPrompt === "object" && storyPrompt.pos) ? projectWorldPrompt(ctx, storyPrompt.pos) : null;
      window.UIShell.setPrompt(spText, spAnchor);
      return;
    }

    const repairCand = findGarageRepairCandidate(ctx);
    if (repairCand) {
      window.UIShell.setPrompt(
        `[E] Reparar ${repairCand.vehicle.name} (€${repairCand.cost})`,
        projectWorldPrompt(ctx, { x: repairCand.vehicle.pos.x, y: repairCand.vehicle.pos.y + 1.15, z: repairCand.vehicle.pos.z })
      );
      return;
    }

    const shopTarget = findNearbyShopCounter(ctx);
    if (shopTarget) {
      window.UIShell.setPrompt(shopTarget.prompt, projectWorldPrompt(ctx, shopTarget.pos));
      return;
    }

    const nearVeh = ctx.findNearestDrivableVehicle?.(4.2);
    if (nearVeh) {
      window.UIShell.setPrompt(
        `[F] Entrar em ${nearVeh.name}`,
        projectWorldPrompt(ctx, { x: nearVeh.pos.x, y: nearVeh.pos.y + 1.15, z: nearVeh.pos.z })
      );
      return;
    }

    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (npc.group.visible && Math.hypot(npc.pos.x - p.x, npc.pos.z - p.z) < 3.0 && Math.abs(p.y - npc.pos.y) < 1.8) {
        window.UIShell.setPrompt(
          `[E] Falar com ${npc.name}`,
          projectWorldPrompt(ctx, { x: npc.pos.x, y: npc.pos.y + 1.45, z: npc.pos.z })
        );
        return;
      }
    }
    window.UIShell.setPrompt("");
  }

  function updateEnvironmentAndTriggers(ctx, dt, elapsed) {
    const {
      refs, state, player, vehicles, doorPortals,
      redArrows, signifierRings, osmBuildingMeshes, osmSectorGroups, clubSpotlights,
      HOME_OX, HOME_OZ, elToWorld, worldToEl, garToWorld, worldToGar,
      hemiLight, moonLight
    } = ctx;

    ctx.updateDynamicLightPool?.(player.pos);

    const inApt = player.pos.y >= 3.2 && player.pos.x < (-21.8 + HOME_OX) && player.pos.z > (HOME_OZ - 5) && player.pos.z < (HOME_OZ + 26);
    const inMB  = player.pos.x > -28.0 && player.pos.x < -10.0 && player.pos.z > -21.6 && player.pos.z < -5.7;
    const elL   = worldToEl(player.pos.x, player.pos.z);
    const inEL  = elL.x > -23.9 && elL.x < 4.0 && Math.abs(elL.z) < 14.0;
    const garL  = worldToGar(player.pos.x, player.pos.z);
    const inG   = garL.x > 6.0 && garL.x < 32.3 && garL.z > -22.0 && garL.z < -0.7;
    const inPA  = player.pos.x > -131.0 && player.pos.x < -18.8 && player.pos.z > 6.1 && player.pos.z < 52.4;
    const inTC  = player.pos.x > 208.3 && player.pos.x < 261.0 && player.pos.z > 52.4 && player.pos.z < 178.0;
    const indoors = inApt || inMB || inEL || inG || refs.activeLocation !== "exterior";

    hemiLight.intensity += (Math.max(0.03, (indoors ? 0.04 : 0.48) + state.ambientBoost) - hemiLight.intensity) * Math.min(1, dt * 5);
    moonLight.intensity += (Math.max(0.0, (indoors ? 0.01 : 0.56) + state.ambientBoost * 0.6) - moonLight.intensity) * Math.min(1, dt * 5);

    if (window.FiltersSystem?.setDynamicAtmosphere) {
      const pz = player.pos.z, px = player.pos.x;
      const envZone = inApt ? "casa"
        : inMB ? "music_box"
        : inEL ? "elecuente"
        : inG  ? "garagem"
        : (inPA || (pz >= -6.5 && pz <= 6.5 && px >= -72 && px <= 214)) ? "pink_street"
        : inTC ? "bairro_alto"
        : pz >= 141 ? "tejo"
        : "rua";
      window.FiltersSystem.setDynamicAtmosphere(envZone, 23.0);
    }

    const zEl = document.getElementById("hud-zone");
    if (zEl) {
      const pz = player.pos.z, px = player.pos.x;
      if (inApt) zEl.textContent = "1.º Direito · Rua do Alecrim, N.º 14";
      else if (inMB || refs.activeLocation === "musicbox") zEl.textContent = "Bar «Music Box» (R/C · Palco) · Pink Street";
      else if (inEL || refs.activeLocation === "elecuente") {
        zEl.textContent = player.pos.y >= 3.8
          ? "Discoteca «Elocuente» · 2.º Piso VIP"
          : "Discoteca «Elocuente» · 1.º Andar";
      }
      else if (refs.activeLocation === "pensao") zEl.textContent = "Pensão Amor · Rua do Alecrim, N.º 19";
      else if (refs.activeLocation === "tasca") zEl.textContent = state.missionId === 3 ? "Tasca do Cais · Bar Vazio!" : "Tasca do Cais · Bar do Manager";
      else if (refs.activeLocation === "beggar_house") zEl.textContent = "Casa do Mendigo · Av. Ribeira das Naus, N.º 31";
      else if (inG) zEl.textContent = "Garagem do Videoclip · Pátio Nordeste";
      else if (inPA) zEl.textContent = "Pensão Amor · Beco das Apostas";
      else if (inTC) zEl.textContent = "Tasca do Cais · Esplanada do Tejo";
      else if (pz >= 141) zEl.textContent = "Passadiço & Parque Sul · Rio Tejo";
      else if (px < -350 && pz < 118) zEl.textContent = "Rua do Alecrim · Prédio de Nero";
      else {
        const stName = (window.PinkStreetMasterplan?.getStreetName)
          ? window.PinkStreetMasterplan.getStreetName(px, pz)
          : "Pink Street · Cais do Sodré, Lisboa";
        let nearDoor = null, nearDD = 11.5;
        const mpDoors = refs.masterplanDoors || [];
        for (let di = 0; di < mpDoors.length; di++) {
          const d = Math.hypot(mpDoors[di].x - px, mpDoors[di].z - pz);
          if (d < nearDD) { nearDD = d; nearDoor = mpDoors[di]; }
        }
        zEl.textContent = nearDoor ? `${stName} · N.º ${nearDoor.num}` : stName;
      }
    }

    const isExt = refs.activeLocation === "exterior";
    if (refs.activeLocation === "hero_house" && refs.ceilingFanBlades) refs.ceilingFanBlades.rotation.y += dt * 3.4;

    if (refs.activeLocation === "elecuente" && clubSpotlights) {
      const bass = window.AudioEngine ? window.AudioEngine.getBassLevel() : 0;
      clubSpotlights.forEach((pl, i) => {
        pl.intensity = 1.6 + bass * 4.5 + Math.sin(elapsed * 4 + i * 2.1) * 0.4;
        const lx = pl.userData.elLocalX !== undefined ? pl.userData.elLocalX : (-16 + i * 5);
        const lz = Math.sin(elapsed * (1.2 + i * 0.4) + i) * 7.5;
        const wp = elToWorld(lx, lz);
        pl.position.set(wp.x, 4.6, wp.z);
      });
    }

    if (isExt) {
      if (refs.garageDoorMesh) {
        const ref = state.drivingVehicle ? state.drivingVehicle.pos : player.pos;
        const garDoorW = garToWorld(32.10, -11.35);
        const dg = Math.hypot(ref.x - garDoorW.x, ref.z - garDoorW.z);
        const wantOpen = dg < 14.5 || inG;
        if (wantOpen !== state.garageWasOpen) {
          state.garageWasOpen = wantOpen;
          if (window.AudioEngine && dg < 26) window.AudioEngine.playDoorMotor();
        }
        state.garageOpenAmt += ((wantOpen ? 1 : 0) - state.garageOpenAmt) * Math.min(1, dt * 4.6);
        const shutterRemain = Math.max(0.06, 1 - state.garageOpenAmt * 0.94);
        refs.garageDoorMesh.scale.y = shutterRemain;
        refs.garageDoorMesh.position.y = 3.84 - 1.92 * shutterRemain;
      }

      if (refs.waterMesh) refs.waterMesh.position.y = -1.85 + Math.sin(elapsed * 1.1) * 0.08;
      if (refs.masterplanUpdateWaterfront) {
        const gateActors = [player.pos];
        for (let vi = 0; vi < vehicles.length; vi++) gateActors.push(vehicles[vi].pos);
        refs.masterplanUpdateWaterfront(elapsed, dt, gateActors);
      }
    }

    const m = getActiveMission(ctx);
    const sq = window.MissionsData?.BEGGAR_SIDE_QUEST;
    const inMusic = !!(window.Rhythm5Lane?.isActive?.() || window.Rhythm5Lane?.isPlaying?.());
    const blueCylinderMarker = refs.blueCylinderMarker;
    const goldTargetMarker = refs.goldTargetMarker;
    const goldNpcArrow = refs.goldNpcArrow;

    // Determinar o ÚNICO alvo de missão ativo neste local (regra estrita: APENAS cilindro vermelho GTA SA à volta do NPC/local, sem seta!)
    let activeMissionMark = null;
    if (!inMusic) {
      if (m && state.missionPhase === "wait_start") {
        const startLoc = m.id === 2 ? "tasca" : "exterior";
        if (refs.activeLocation === startLoc) activeMissionMark = m.startPos;
      } else if (m && m.id === 1) {
        if (state.missionPhase === "talk_manager" && refs.activeLocation === "tasca") activeMissionMark = m.managerPos;
        else if (state.missionPhase === "goto_target" && refs.activeLocation === "musicbox") activeMissionMark = m.targetPos;
      } else if (m && m.id === 2) {
        if (state.missionPhase === "talk_bouncer" && refs.activeLocation === "exterior") activeMissionMark = m.bouncerPos;
        else if (state.missionPhase === "goto_target" && refs.activeLocation === "elecuente") activeMissionMark = m.targetPos;
        else if (state.missionPhase === "inspect_cctv") {
          if (refs.activeLocation === "elecuente" && m.cctvDoorPos) activeMissionMark = m.cctvDoorPos;
          else if (refs.activeLocation === "cctv_room" && m.cctvMonitorsPos) activeMissionMark = m.cctvMonitorsPos;
        }
        else if (state.missionPhase === "wait_beggar" && refs.activeLocation === "exterior" && sq) activeMissionMark = sq.initialPos;
      }
      if (!activeMissionMark && refs.activeLocation === "beggar_house" && sq && state.sideBeggarPhase !== "done") {
        activeMissionMark = sq.wallInspectPos;
      }
    }

    if (blueCylinderMarker) {
      if (activeMissionMark) {
        const ty = activeMissionMark.y !== undefined ? activeMissionMark.y : ctx.getNPCGroundY(activeMissionMark.x, activeMissionMark.z);
        blueCylinderMarker.visible = true;
        blueCylinderMarker.position.set(activeMissionMark.x, ty + 0.96, activeMissionMark.z);
        const pulse = 1.0 + Math.sin(elapsed * 3.2) * 0.14;
        blueCylinderMarker.scale.set(pulse, 1, pulse);
      } else {
        blueCylinderMarker.visible = false;
      }
    }

    if (goldTargetMarker) goldTargetMarker.visible = false;
    if (goldNpcArrow) goldNpcArrow.visible = false;

    redArrows.forEach((arr, i) => {
      if (inMusic) { arr.visible = false; return; }
      if (!arr.visible) return;
      arr.position.y = (arr.userData.baseY || 2.2) + Math.sin(elapsed * 3.2 + i) * 0.16;
      arr.rotation.y = elapsed * 1.9;
    });

    // Círculos azuis no chão (objetos utilizáveis / pós-missão) — ocultos durante música ou quando há seta/cilindro de missão no mesmo ponto!
    signifierRings.forEach((ring, i) => {
      const sameLoc = !ring.userData?.locId || ring.userData.locId === refs.activeLocation;
      const overlappedByMission = !!(activeMissionMark && sameLoc && Math.hypot(ring.userData.baseX - activeMissionMark.x, ring.userData.baseZ - activeMissionMark.z) < 2.8);
      if (inMusic || !sameLoc || overlappedByMission) {
        ring.visible = false;
        return;
      }
      ring.visible = true;
      const d = Math.hypot(player.pos.x - ring.userData.baseX, player.pos.z - ring.userData.baseZ);
      const near = Math.max(0, Math.min(1, 1 - (d - 2) / 14));
      const pulse = 1.0 + Math.sin(elapsed * 2.6 + i) * (0.06 + near * 0.08);
      ring.scale.set(pulse, pulse, 1);
      ring.material.opacity = 0.28 + near * 0.48;
    });
    doorPortals.forEach((p, i) => {
      [p.extCone, p.intCone].forEach(c => {
        if (!c || !c.visible) return;
        c.position.y = (c.userData.baseY || 0.14) + Math.sin(elapsed * 3.0 + i) * 0.12;
        if (c.children[0]) c.children[0].rotation.y = elapsed * 2.2 + i;
      });
    });

    // Marcadores de pista 3D tratados por story_expansion.js & musicbox/elocuente stage

    if (isExt) {
      for (let i = 0; i < osmBuildingMeshes.length; i++) {
        const bm = osmBuildingMeshes[i];
        const d = Math.hypot(bm.position.x - player.pos.x, bm.position.z - player.pos.z);
        bm.visible = d <= state.lodDistance + 85;
      }
      for (let i = 0; i < osmSectorGroups.length; i++) {
        const sec = osmSectorGroups[i];
        const d = Math.hypot(sec.cx - player.pos.x, sec.cz - player.pos.z);
        sec.group.visible = d <= state.lodDistance + 160;
      }
    }
  }

  return {
    SAVE_KEY,
    DRINK_CATALOG,
    FOOD_ROULOTTE_CATALOG,
    DEALER_CATALOG,
    getActiveMission,
    getRadarTarget,
    saveGame,
    loadSavedGame,
    completeCurrentMission,
    handleInteractE,
    updatePrompts,
    updateEnvironmentAndTriggers,
    syncEquippedHUD,
    cycleEquippedItem,
    useEquippedItem,
    addItemToInventory
  };
})();
