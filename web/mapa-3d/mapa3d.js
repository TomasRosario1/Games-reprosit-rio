/* ============================================================================
   ÁLBUM EXPERIMENTAL — NOVO MAPA 3D COM NERO DANCHO (.GLB), CARROS REAIS (.GLB),
   LOCOMOÇÃO ORGÂNICA, ÁUDIO 5 MUDANÇAS, AMOLGADELAS, POSTES DESTRUTÍVEIS E FILTROS!
   ============================================================================ */
(async function () {
  "use strict";

  const BASE_CHAR_DIR = "../assets/characters/base/";
  const VEH_BASE = "../assets/vehicles/";

  const canvas = document.getElementById("c3d");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: false });
  renderer.setPixelRatio(Math.min(1.2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x6d8eb5);
  scene.fog = new THREE.Fog(0x7c9bc0, 260, 1150);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.25, 2200);
  const gltfLoader = new THREE.GLTFLoader();

  const hemi = new THREE.HemisphereLight(0xdce8ff, 0x3b332c, 0.90);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 0.98);
  sun.position.set(120, 180, 95);
  scene.add(sun);

  let mpRef = null;
  const groundY = (x, z) => {
    const sw = (mpRef && mpRef.getSidewalkY && x !== undefined) ? mpRef.getSidewalkY(x, z) : 0;
    return sw > 0 ? sw : 0.05;
  };
  const carFX = window.CarPhysicsFX ? window.CarPhysicsFX.createWorldFX(THREE, scene, groundY) : null;
  const propsFX = window.DestructibleProps ? window.DestructibleProps.createSystem(THREE, scene, groundY, carFX) : null;
  const mp = window.PinkStreetMasterplan.buildMasterplan3D(THREE, scene, { isNight: false, propsFX });
  mpRef = mp;

  // Helpers de carregamento GLB + normalização (idênticos ao Jogo Principal / Sandbox)
  function loadGLTFAsync(url) {
    return new Promise((resolve) => gltfLoader.load(url, resolve, undefined, () => resolve(null)));
  }

  function normalizeModel(rawScene, targetHeight, isVehicle, targetLength, rotY = 0, alreadyCloned = false) {
    const root = new THREE.Group();
    const inner = alreadyCloned ? rawScene : rawScene.clone(true);
    inner.rotation.y = rotY;
    root.add(inner);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const sz = box.getSize(new THREE.Vector3());
    const sc = isVehicle
      ? (targetLength / Math.max(0.1, sz.z))
      : (targetHeight / Math.max(0.1, sz.y));
    inner.scale.setScalar(sc);
    root.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(root);
    const c2 = b2.getCenter(new THREE.Vector3());
    inner.position.set(-c2.x, -b2.min.y, -c2.z);
    return root;
  }

  function stripRootMotion(clips) {
    return (clips || []).map(cl => {
      const c = cl.clone();
      c.tracks = c.tracks.filter(tr => {
        const nm = (tr.name || "").toLowerCase();
        return !(nm.endsWith(".position") && (nm.includes("emmet_rig") || nm.includes("armature") || nm.startsWith("root.")));
      });
      return c;
    });
  }

  // Carregar Nero Dancho (.glb real!) + carros reais (.glb / .gltf)!
  const [neroGltf, monzaGltf, taxiGltf, sedanGltf] = await Promise.all([
    loadGLTFAsync(BASE_CHAR_DIR + "personagem_m_andar.glb"),
    loadGLTFAsync(VEH_BASE + "monza_sle_84.glb"),
    loadGLTFAsync(VEH_BASE + "car_blender.glb"),
    loadGLTFAsync(VEH_BASE + "car.gltf")
  ]);

  // === JOGADOR REAL: NERO DANCHO (.GLB) + LOCOMOÇÃO ORGÂNICA COMPLETA ===
  const player = {
    group: new THREE.Group(),
    model: null,
    mixer: null,
    actions: {},
    activeAction: null,
    armatureNode: null,
    rig: null,
    pos: new THREE.Vector3(mp.spawnPlayer.x, 0.05, mp.spawnPlayer.z),
    vel: new THREE.Vector3(),
    yaw: Math.PI / 2,
    grounded: true,
    loco: window.PlayerLocomotion ? window.PlayerLocomotion.createController(Math.PI / 2) : null
  };
  scene.add(player.group);

  if (neroGltf) {
    const cloned = (THREE.SkeletonUtils && neroGltf.animations?.length)
      ? THREE.SkeletonUtils.clone(neroGltf.scene)
      : neroGltf.scene.clone(true);
    cloned.traverse(ch => {
      const nm = (ch.name || "").toLowerCase();
      if (nm.includes("emmet_rig") || nm.includes("armature")) {
        player.armatureNode = ch;
        ch.position.x = 0; ch.position.z = 0;
      }
      if (ch.isMesh && ch.material) {
        ch.material = ch.material.clone();
        if (ch.material.map) ch.material.map.anisotropy = 2;
      }
    });
    const wrap = normalizeModel(cloned, 1.82, false, 0, 0, true);
    const poseHolder = new THREE.Group();
    poseHolder.add(wrap);
    player.model = poseHolder;
    player.group.add(poseHolder);

    const hasMulti = (neroGltf.animations || []).some(cl => {
      const k = (cl.name || "").toLowerCase();
      return k === "idle" || k === "run";
    });
    if (window.PlayerLocomotion) {
      player.rig = window.PlayerLocomotion.captureRigThree(cloned, 0, !hasMulti);
    }
    if (neroGltf.animations && neroGltf.animations.length > 0) {
      const cleanClips = stripRootMotion(neroGltf.animations);
      player.mixer = new THREE.AnimationMixer(cloned);
      cleanClips.forEach(cl => {
        const k = (cl.name || "anim").toLowerCase();
        player.actions[k] = player.mixer.clipAction(cl);
      });
      player.activeAction = player.actions["idle"] || player.actions["walk"] || player.actions["01_andar"] || Object.values(player.actions)[0];
      if (player.activeAction) player.activeAction.play();
    }
  }

  // === CARROS REAIS (.GLB + POLÍCIA PSP) ESTACIONADOS NOS PARQUES E AVENIDA ===
  const vehicles = [];
  function spawnRealVehicle(spec) {
    const grp = new THREE.Group();
    const bodyHolder = new THREE.Group();
    grp.add(bodyHolder);

    let modelRoot = null;
    if (spec.kind === "monza" && monzaGltf) {
      modelRoot = normalizeModel(monzaGltf.scene, 1.4, true, 4.28, Math.PI);
    } else if (spec.kind === "taxi" && taxiGltf) {
      modelRoot = normalizeModel(taxiGltf.scene, 1.4, true, 4.25, Math.PI);
    } else if (spec.kind === "sedan" && sedanGltf) {
      modelRoot = normalizeModel(sedanGltf.scene, 1.4, true, 4.20, 0);
    } else if (window.CarPhysicsFX?.buildSculptedCarModel) {
      modelRoot = window.CarPhysicsFX.buildSculptedCarModel(THREE, spec.kind, spec.colorHex);
    }
    if (!modelRoot) return;
    bodyHolder.add(modelRoot);
    const box = new THREE.Box3().setFromObject(modelRoot);
    const size = box.getSize(new THREE.Vector3());
    grp.position.set(spec.x, 0.05, spec.z);
    grp.rotation.y = spec.yaw;
    scene.add(grp);

    const v = {
      kind: spec.kind, name: spec.name, group: grp, bodyHolder, modelRoot,
      pos: grp.position, yaw: spec.yaw, speed: 0, vx: 0, vz: 0
    };
    window.CarPhysicsFX?.initCarDynamicState(v, box, size, spec.colorHex || "#8b1e24", THREE);
    vehicles.push(v);
  }

  // 5 carros prontos a conduzir (Casa de Nero, Parque Sul 30x10 e Parque Oeste — 0 obstáculos nas estradas!)
  spawnRealVehicle({ kind: "monza",  name: "Monza SL/E 84",     x: -368.5, z: 58.0,  yaw: 0,           colorHex: "#8b1e24" });
  spawnRealVehicle({ kind: "police", name: "Polícia PSP",       x: 52.0,   z: 111.2, yaw: Math.PI,     colorHex: "#f2f4f8" });
  spawnRealVehicle({ kind: "taxi",   name: "Táxi de Lisboa",    x: 62.0,   z: 111.2, yaw: Math.PI,     colorHex: "#14161b" });
  spawnRealVehicle({ kind: "monza",  name: "Monza SL/E 84",     x: 92.0,   z: 111.2, yaw: Math.PI,     colorHex: "#8b1e24" });
  spawnRealVehicle({ kind: "sedan",  name: "Sedan Clássico",    x: -385.0, z: -34.0, yaw: Math.PI / 2, colorHex: "#294f7a" });

  let driving = null;
  let camMode = 0; // 0 = 3ª Pessoa, 1 = Vista Aérea 3D, 2 = Voo Livre
  let isNight = false;
  let filterIdx = 0;
  const FILTER_IDS = window.FiltersSystem ? window.FiltersSystem.PRESETS.map(p => p.id) : ["none"];
  let camYaw = -Math.PI / 2, camPitch = 0.24;
  let dragging = false, lastMX = 0, lastMY = 0;
  const freeCamPos = new THREE.Vector3(0, 180, 40);
  const keys = {};

  function resolvePlayerCollisions(pos) {
    pos.x = Math.max(mp.bounds.minX, Math.min(mp.bounds.maxX, pos.x));
    pos.z = Math.max(mp.bounds.minZ, Math.min(mp.bounds.maxZ, pos.z));
    const r = 0.44;
    for (let i = 0; i < mp.colliders.length; i++) {
      const c = mp.colliders[i];
      if (c.poly && window.PinkStreetMasterplan?.resolveCircleAgainstPoly) {
        window.PinkStreetMasterplan.resolveCircleAgainstPoly(pos, r, c.poly);
        continue;
      }
      const nx = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const nz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - nx, dz = pos.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        const d = Math.sqrt(d2) || 0.0001;
        pos.x += (dx / d) * (r - d);
        pos.z += (dz / d) * (r - d);
      }
    }
  }

  function queryCollidersNear(x, z, r) {
    const out = [];
    for (let i = 0; i < mp.colliders.length; i++) {
      const c = mp.colliders[i];
      if (x + r >= c.minX && x - r <= c.maxX && z + r >= c.minZ && z - r <= c.maxZ) out.push(c);
    }
    return out;
  }

  function setDayNight(night) {
    isNight = night;
    scene.background.setHex(night ? 0x0b101d : 0x6d8eb5);
    scene.fog.color.setHex(night ? 0x0d1322 : 0x7c9bc0);
    hemi.intensity = night ? 0.36 : 0.90;
    sun.intensity = night ? 0.30 : 0.98;
    document.getElementById("btn-light").textContent = night ? "[L] Luz: Noite" : "[L] Luz: Dia";
  }

  function cycleCam() {
    camMode = (camMode + 1) % 3;
    const names = ["3.ª Pessoa", "Vista Aérea 3D", "Voo Livre"];
    document.getElementById("btn-cam").textContent = `[C] Câmara: ${names[camMode]}`;
    if (camMode === 2) freeCamPos.set(player.pos.x, 75, player.pos.z + 55);
  }

  function cycleFilter() {
    if (!window.FiltersSystem) return;
    filterIdx = (filterIdx + 1) % FILTER_IDS.length;
    const id = FILTER_IDS[filterIdx];
    window.FiltersSystem.apply(id, { canvas, overlay: document.getElementById("filter-overlay") });
    const p = window.FiltersSystem.PRESETS[filterIdx];
    document.getElementById("btn-filter").textContent = `[T] Filtro: ${p ? p.name : id}`;
  }

  function teleportTo(id) {
    const spots = {
      hero:  { x: -371.5, z: 50.0 },
      pink:  { x: 78.0,   z: -1.35 },
      patio: { x: 188.38, z: -193.40 },
      cais:  { x: 20.0,   z: 150.0 },
      park:  { x: 78.65,  z: 103.5 }
    };
    const s = spots[id];
    if (!s) return;
    if (driving) { driving.pos.set(s.x, 0.05, s.z); driving.vx = 0; driving.vz = 0; driving.speed = 0; }
    else { player.pos.set(s.x, 0.05, s.z); player.vel.set(0, 0, 0); }
    if (camMode === 1) { camMode = 0; document.getElementById("btn-cam").textContent = "[C] Câmara: 3.ª Pessoa"; }
  }

  function toggleVehicle() {
    window.AudioEngine?.unlock?.();
    if (driving) {
      const sideX = Math.cos(driving.yaw) * 2.1;
      const sideZ = -Math.sin(driving.yaw) * 2.1;
      player.pos.set(driving.pos.x + sideX, 0.05, driving.pos.z + sideZ);
      player.group.visible = true;
      window.AudioEngine?.playCarDoor?.();
      window.AudioEngine?.updateVehicleSound?.(null, null);
      driving = null;
      document.getElementById("m-speed").style.display = "none";
      return;
    }
    let best = null, bestD = 4.6;
    for (let i = 0; i < vehicles.length; i++) {
      const d = Math.hypot(vehicles[i].pos.x - player.pos.x, vehicles[i].pos.z - player.pos.z);
      if (d < bestD) { bestD = d; best = vehicles[i]; }
    }
    if (best) {
      driving = best;
      window.AudioEngine?.playCarDoor?.();
      document.getElementById("m-speed").style.display = "block";
      document.getElementById("m-veh").textContent = best.name;
    }
  }

  // Eventos UI & Teclado
  document.querySelectorAll("[data-tp]").forEach(b => b.addEventListener("click", () => teleportTo(b.dataset.tp)));
  document.getElementById("btn-cam").addEventListener("click", cycleCam);
  document.getElementById("btn-light").addEventListener("click", () => setDayNight(!isNight));
  document.getElementById("btn-filter").addEventListener("click", cycleFilter);

  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    window.AudioEngine?.unlock?.();
    if (e.code === "KeyC") cycleCam();
    if (e.code === "KeyL") setDayNight(!isNight);
    if (e.code === "KeyT") cycleFilter();
    if (e.code === "KeyF") toggleVehicle();
    if (e.code === "KeyH" && driving) window.AudioEngine?.playHorn?.();
    if (e.code === "Digit1") teleportTo("hero");
    if (e.code === "Digit2") teleportTo("pink");
    if (e.code === "Digit3") teleportTo("patio");
    if (e.code === "Digit4") teleportTo("cais");
    if (e.code === "Digit5") teleportTo("park");
  });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });
  canvas.addEventListener("mousedown", (e) => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; window.AudioEngine?.unlock?.(); });
  window.addEventListener("mouseup", () => { dragging = false; });
  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    camYaw -= (e.clientX - lastMX) * 0.0055;
    camPitch = Math.max(-0.15, Math.min(1.25, camPitch + (e.clientY - lastMY) * 0.0045));
    lastMX = e.clientX; lastMY = e.clientY;
  });
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  // Loop principal
  let prev = performance.now(), fpsFrames = 0, fpsAcc = 0;
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const elapsed = now * 0.001;

    fpsFrames++; fpsAcc += dt;
    if (fpsAcc >= 0.5) {
      document.getElementById("m-fps").textContent = `${Math.round(fpsFrames / fpsAcc)} FPS`;
      fpsFrames = 0; fpsAcc = 0;
    }

    if (camMode === 2) {
      const spd = (keys.ShiftLeft ? 150 : 65) * dt;
      const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
      const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
      if (keys.KeyW) { freeCamPos.x += fx * spd; freeCamPos.z += fz * spd; }
      if (keys.KeyS) { freeCamPos.x -= fx * spd; freeCamPos.z -= fz * spd; }
      if (keys.KeyA) { freeCamPos.x -= rx * spd; freeCamPos.z -= rz * spd; }
      if (keys.KeyD) { freeCamPos.x += rx * spd; freeCamPos.z += rz * spd; }
      if (keys.Space) freeCamPos.y += spd;
      if (keys.ControlLeft) freeCamPos.y = Math.max(4, freeCamPos.y - spd);
      camera.position.copy(freeCamPos);
      camera.lookAt(freeCamPos.x + fx * 20, freeCamPos.y - Math.sin(camPitch) * 24, freeCamPos.z + fz * 20);
    } else if (driving) {
      const thr = keys.KeyW ? 1 : 0;
      const brk = keys.KeyS ? 1 : 0;
      const st = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0);
      const hb = !!keys.Space;
      window.CarPhysicsFX.stepVehicle(driving, { throttle: thr, brake: brk, steer: st, handbrake: hb }, dt, carFX, groundY, elapsed);
      window.CarPhysicsFX.resolveCarWorldCollisions(driving, queryCollidersNear, carFX, null);
      window.CarPhysicsFX.resolveCarVsCarCollisions(driving, vehicles, carFX, null);
      driving.pos.x = Math.max(mp.bounds.minX, Math.min(mp.bounds.maxX, driving.pos.x));
      driving.pos.z = Math.max(mp.bounds.minZ, Math.min(mp.bounds.maxZ, driving.pos.z));
      driving.group.rotation.y = driving.yaw;

      // Posicionar Nero Dancho sentado ao volante dentro do carro!
      if (window.PlayerLocomotion) {
        const vState = { phase: "driving", t: 1, kind: driving.kind, vehicle: driving, side: 1, steer: st, speed: driving.speed };
        const mountPose = window.PlayerLocomotion.computeVehicleMountPose(vState);
        const wPos = window.PlayerLocomotion.vehicleLocalToWorld(driving, mountPose.localX, mountPose.localY + (driving.heave || 0) * 0.5, mountPose.localZ);
        player.pos.set(wPos.x, wPos.y, wPos.z);
        player.yaw = driving.yaw + mountPose.localYaw;
        if (player.rig) window.PlayerLocomotion.applyVehiclePoseThree(player.rig, vState, THREE);
        player.group.visible = true;
        player.group.position.copy(player.pos);
        player.group.rotation.y = player.yaw;
      }

      window.AudioEngine?.updateVehicleSound?.(driving.speed, {
        rpm: driving.rpm, skid: driving.skid, health: driving.health, sputter: driving.sputterActive,
        gear: driving.gear, shifting: !!driving.shifting, throttle: driving.throttle || 0,
        downshiftBlip: (driving.downshiftBlipTimer || 0) > 0
      });

      const kmh = Math.round(Math.hypot(driving.vx, driving.vz) * 3.8);
      document.getElementById("m-kmh").textContent = `${kmh} km/h · M${(driving.gear || 0) + 1}`;
      document.getElementById("m-hp").textContent = `${Math.round(driving.health ?? 100)}% · ${driving.dentCount || 0} amolgadelas`;
    } else if (player.loco && window.PlayerLocomotion) {
      const hasWalk = !!(player.actions["walk"] || player.actions["01_andar"]);
      const res = window.PlayerLocomotion.step(player.loco, {
        keys, camYaw, grounded: player.grounded, stamina: 100, dt, elapsed,
        allowCrouch: true, hasSkeletalWalk: hasWalk, hasFullRig: !!(player.rig && player.rig.hasBones), mouseActive: dragging
      });
      player.pos.x += res.dx;
      player.pos.z += res.dz;
      player.yaw = player.loco.yaw;
      if (!dragging) camYaw += player.loco.camAutoYawDelta;
      if (res.jumpImpulse > 0) { player.vel.y = res.jumpImpulse; player.grounded = false; }
      player.vel.y -= 17.5 * dt;
      player.pos.y += player.vel.y * dt;
      const gy = groundY(player.pos.x, player.pos.z);
      if (player.pos.y <= gy) { player.pos.y = gy; player.vel.y = 0; player.grounded = true; }
      resolvePlayerCollisions(player.pos);

      if (player.rig) window.PlayerLocomotion.resetRigThree(player.rig);
      if (player.mixer) {
        if (player.activeAction) {
          player.activeAction.timeScale = res.moving ? Math.max(0.55, player.loco.speed / 2.2) : 0.0;
        }
        player.mixer.update(dt);
      }
      if (player.armatureNode) { player.armatureNode.position.x = 0; player.armatureNode.position.z = 0; }
      if (player.rig && window.PlayerLocomotion.applyProceduralRigThree) {
        window.PlayerLocomotion.applyProceduralRigThree(player.rig, player.loco, THREE);
      }
      if (player.model) {
        player.model.position.y = player.loco.bobY || 0;
        player.model.rotation.set(player.loco.bodyPitch || 0, 0, player.loco.bodyRoll || 0);
      }
      player.group.position.copy(player.pos);
      player.group.rotation.y = player.yaw;
    }

    if (mp.updateWaterfront) {
      const gateActors = [player.pos];
      for (let vi = 0; vi < vehicles.length; vi++) gateActors.push(vehicles[vi].pos);
      mp.updateWaterfront(elapsed, dt, gateActors);
    }
    if (carFX) carFX.update(dt, camera);
    if (propsFX) propsFX.step(dt, vehicles, driving ? null : player, elapsed, camera);
    for (let i = 0; i < vehicles.length; i++) {
      window.CarPhysicsFX?.updateCarVisualEffects(vehicles[i], dt, elapsed, carFX);
    }

    // Câmara
    if (camMode === 1) {
      camera.position.set(0, 680, 12);
      camera.lookAt(0, 0, 0);
    } else if (camMode === 0) {
      const target = driving ? driving.pos : player.pos;
      const dist = driving ? 8.2 : 4.8;
      const hOff = driving ? 2.9 : 2.1;
      if (driving && !dragging) {
        const wantYaw = driving.yaw + Math.PI;
        let diff = wantYaw - camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        camYaw += diff * Math.min(1, dt * 4.5);
      }
      camera.position.set(
        target.x + Math.sin(camYaw) * dist * Math.cos(camPitch),
        target.y + hOff + Math.sin(camPitch) * dist,
        target.z + Math.cos(camYaw) * dist * Math.cos(camPitch)
      );
      camera.lookAt(target.x, target.y + 1.35, target.z);
    }

    // HUD Coordenadas X/Y/Z + Local mais próximo + Prompt [F]
    const cp = camMode === 2 ? freeCamPos : (driving ? driving.pos : player.pos);
    document.getElementById("m-coords").textContent = `X ${cp.x.toFixed(1)} · Y ${cp.y.toFixed(1)} · Z ${cp.z.toFixed(1)}`;
    let nearL = null, nearD = 1e9;
    for (let i = 0; i < mp.landmarks.length; i++) {
      const l = mp.landmarks[i];
      const d = Math.hypot(l.x - cp.x, l.z - cp.z);
      if (d < nearD) { nearD = d; nearL = l; }
    }
    const stName = window.PinkStreetMasterplan.getStreetName
      ? window.PinkStreetMasterplan.getStreetName(cp.x, cp.z)
      : "";
    let nearDoor = null, nearDD = 18.0;
    if (mp.doors) {
      for (let i = 0; i < mp.doors.length; i++) {
        const d = Math.hypot(mp.doors[i].x - cp.x, mp.doors[i].z - cp.z);
        if (d < nearDD) { nearDD = d; nearDoor = mp.doors[i]; }
      }
    }
    if (stName) {
      document.getElementById("m-place").textContent = nearDoor ? `${stName} · N.º ${nearDoor.num}` : stName;
    } else if (nearL) {
      document.getElementById("m-place").textContent = `${nearL.label}${nearL.floors > 0 ? ` (${nearL.floors}F)` : ""}`;
    }

    const pr = document.getElementById("prompt");
    if (!driving) {
      let nearCar = null;
      for (let i = 0; i < vehicles.length; i++) {
        if (Math.hypot(vehicles[i].pos.x - player.pos.x, vehicles[i].pos.z - player.pos.z) < 4.5) { nearCar = vehicles[i]; break; }
      }
      if (nearCar) { pr.textContent = `[F] Conduzir ${nearCar.name}`; pr.classList.add("visible"); }
      else pr.classList.remove("visible");
    } else {
      pr.classList.remove("visible");
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
