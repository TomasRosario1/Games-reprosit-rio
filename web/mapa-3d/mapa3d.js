/* ============================================================================
   ÁLBUM EXPERIMENTAL — CENA JOGÁVEL DO NOVO MAPA 3D (PLANTA 2D -> 3D)
   Permite andar a pé, conduzir carros, alternar para Vista Aérea 3D [C]
   e testar cada rua, prédio, garagem, parque e barraca do novo mapa!
   ============================================================================ */
(function () {
  "use strict";

  const canvas = document.getElementById("c3d");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: false });
  renderer.setPixelRatio(Math.min(1.2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x6d8eb5);
  scene.fog = new THREE.Fog(0x7c9bc0, 260, 1150);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.25, 1600);

  const hemi = new THREE.HemisphereLight(0xdce8ff, 0x3b332c, 0.82);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 0.88);
  sun.position.set(70, 110, 55);
  scene.add(sun);

  const mp = window.PinkStreetMasterplan.buildMasterplan3D(THREE, scene, { isNight: false });
  const carFX = window.CarPhysicsFX ? window.CarPhysicsFX.createWorldFX(THREE, scene, () => 0.05) : null;

  // Jogador simples 3D (Nero)
  const playerGroup = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.92, 0.28), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }));
  body.position.y = 1.02;
  playerGroup.add(body);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.24), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 }));
  legs.position.y = 0.31;
  playerGroup.add(legs);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: 0xe6bfa0, roughness: 0.6 }));
  head.position.y = 1.66;
  playerGroup.add(head);
  scene.add(playerGroup);

  const player = {
    pos: new THREE.Vector3(mp.spawnPlayer.x, 0.05, mp.spawnPlayer.z),
    vel: new THREE.Vector3(),
    yaw: Math.PI / 2,
    grounded: true
  };

  // 3 carros jogáveis estacionados nos parques/avenida
  const vehicles = [];
  if (window.CarPhysicsFX?.buildSculptedCarModel) {
    mp.spawnCars.forEach((sc) => {
      const grp = new THREE.Group();
      const bodyHolder = new THREE.Group();
      grp.add(bodyHolder);
      const modelRoot = window.CarPhysicsFX.buildSculptedCarModel(THREE, sc.kind === "monza" ? "sedan" : sc.kind, sc.colorHex);
      bodyHolder.add(modelRoot);
      const box = new THREE.Box3().setFromObject(modelRoot);
      const size = box.getSize(new THREE.Vector3());
      grp.position.set(sc.x, 0.05, sc.z);
      grp.rotation.y = sc.yaw;
      scene.add(grp);
      const v = {
        kind: sc.kind, name: sc.name, group: grp, bodyHolder, modelRoot,
        pos: grp.position, yaw: sc.yaw, speed: 0, vx: 0, vz: 0
      };
      window.CarPhysicsFX.initCarDynamicState(v, box, size, sc.colorHex, THREE);
      vehicles.push(v);
    });
  }

  let driving = null;
  let camMode = 0; // 0 = 3ª Pessoa, 1 = Vista Aérea 3D (Planta de Cima), 2 = Voo Livre
  let isNight = false;
  let camYaw = -Math.PI / 2, camPitch = 0.28;
  let dragging = false, lastMX = 0, lastMY = 0;
  const freeCamPos = new THREE.Vector3(0, 145, 30);
  const keys = {};

  function resolvePlayerCollisions(pos) {
    pos.x = Math.max(mp.bounds.minX, Math.min(mp.bounds.maxX, pos.x));
    pos.z = Math.max(mp.bounds.minZ, Math.min(mp.bounds.maxZ, pos.z));
    const r = 0.45;
    for (let i = 0; i < mp.colliders.length; i++) {
      const c = mp.colliders[i];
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
    hemi.intensity = night ? 0.34 : 0.82;
    sun.intensity = night ? 0.28 : 0.88;
    document.getElementById("btn-light").textContent = night ? "[L] Luz: Noite" : "[L] Luz: Dia";
  }

  function cycleCam() {
    camMode = (camMode + 1) % 3;
    const names = ["3.ª Pessoa", "Vista Aérea 3D", "Voo Livre"];
    document.getElementById("btn-cam").textContent = `[C] Câmara: ${names[camMode]}`;
    if (camMode === 2) freeCamPos.set(player.pos.x, 42, player.pos.z + 36);
  }

  function teleportTo(id) {
    const spots = {
      hero:  { x: window.PinkStreetMasterplan.toX(0.074), z: window.PinkStreetMasterplan.toZ(0.56) },
      pink:  { x: window.PinkStreetMasterplan.toX(0.55),  z: window.PinkStreetMasterplan.toZ(0.47) },
      patio: { x: window.PinkStreetMasterplan.toX(0.75),  z: window.PinkStreetMasterplan.toZ(0.32) },
      cais:  { x: window.PinkStreetMasterplan.toX(0.48),  z: window.PinkStreetMasterplan.toZ(0.82) },
      park:  { x: window.PinkStreetMasterplan.toX(0.615), z: window.PinkStreetMasterplan.toZ(0.656) }
    };
    const s = spots[id];
    if (!s) return;
    if (driving) { driving.pos.set(s.x, 0.05, s.z); driving.vx = 0; driving.vz = 0; driving.speed = 0; }
    else { player.pos.set(s.x, 0.05, s.z); player.vel.set(0, 0, 0); }
    if (camMode === 1) { camMode = 0; document.getElementById("btn-cam").textContent = "[C] Câmara: 3.ª Pessoa"; }
  }

  function toggleVehicle() {
    if (driving) {
      player.pos.set(driving.pos.x + 2.1, 0.05, driving.pos.z);
      playerGroup.visible = true;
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
      playerGroup.visible = false;
      document.getElementById("m-speed").style.display = "block";
      document.getElementById("m-veh").textContent = best.name;
    }
  }

  // Eventos UI & Teclado
  document.querySelectorAll("[data-tp]").forEach(b => b.addEventListener("click", () => teleportTo(b.dataset.tp)));
  document.getElementById("btn-cam").addEventListener("click", cycleCam);
  document.getElementById("btn-light").addEventListener("click", () => setDayNight(!isNight));

  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (e.code === "KeyC") cycleCam();
    if (e.code === "KeyL") setDayNight(!isNight);
    if (e.code === "KeyF") toggleVehicle();
    if (e.code === "Digit1") teleportTo("hero");
    if (e.code === "Digit2") teleportTo("pink");
    if (e.code === "Digit3") teleportTo("patio");
    if (e.code === "Digit4") teleportTo("cais");
    if (e.code === "Digit5") teleportTo("park");
  });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });
  canvas.addEventListener("mousedown", (e) => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; });
  window.addEventListener("mouseup", () => { dragging = false; });
  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    camYaw -= (e.clientX - lastMX) * 0.0055;
    camPitch = Math.max(-0.2, Math.min(1.25, camPitch + (e.clientY - lastMY) * 0.0045));
    lastMX = e.clientX; lastMY = e.clientY;
  });
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  // Loop principal 60 FPS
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
      // Voo livre (velocidade adaptada à escala real de 840m x 860m)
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
      window.CarPhysicsFX.stepVehicle(driving, { throttle: thr, brake: brk, steer: st, handbrake: hb }, dt, carFX, () => 0.05, elapsed);
      window.CarPhysicsFX.resolveCarWorldCollisions(driving, queryCollidersNear, carFX, null);
      window.CarPhysicsFX.resolveCarVsCarCollisions(driving, vehicles, carFX, null);
      driving.pos.x = Math.max(mp.bounds.minX, Math.min(mp.bounds.maxX, driving.pos.x));
      driving.pos.z = Math.max(mp.bounds.minZ, Math.min(mp.bounds.maxZ, driving.pos.z));
      driving.group.rotation.y = driving.yaw;
      player.pos.copy(driving.pos);
      document.getElementById("m-kmh").textContent = `${Math.round(Math.hypot(driving.vx, driving.vz) * 3.8)} km/h · M${(driving.gear || 0) + 1}`;
    } else {
      // Andar a pé
      const spd = (keys.ShiftLeft ? 9.5 : 5.2);
      const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
      const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
      let mx = 0, mz = 0;
      if (keys.KeyW) { mx += fx; mz += fz; }
      if (keys.KeyS) { mx -= fx; mz -= fz; }
      if (keys.KeyA) { mx -= rx; mz -= rz; }
      if (keys.KeyD) { mx += rx; mz += rz; }
      const ml = Math.hypot(mx, mz);
      if (ml > 0.01) {
        player.pos.x += (mx / ml) * spd * dt;
        player.pos.z += (mz / ml) * spd * dt;
        player.yaw = Math.atan2(mx, mz);
      }
      if (keys.Space && player.grounded) { player.vel.y = 7.2; player.grounded = false; }
      player.vel.y -= 18 * dt;
      player.pos.y += player.vel.y * dt;
      if (player.pos.y <= 0.05) { player.pos.y = 0.05; player.vel.y = 0; player.grounded = true; }
      resolvePlayerCollisions(player.pos);
      playerGroup.position.copy(player.pos);
      playerGroup.rotation.y = player.yaw;
    }

    if (carFX) carFX.update(dt, camera);
    for (let i = 0; i < vehicles.length; i++) {
      window.CarPhysicsFX?.updateCarVisualEffects(vehicles[i], dt, elapsed, carFX);
    }

    // Atualizar câmara (3.ª pessoa ou Vista Aérea 3D tipo planta!)
    if (camMode === 1) {
      camera.position.set(0, 760, 70);
      camera.lookAt(0, 0, 20);
    } else if (camMode === 0) {
      const target = driving ? driving.pos : player.pos;
      const dist = driving ? 8.5 : 5.6;
      const hOff = driving ? 3.2 : 2.3;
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
      camera.lookAt(target.x, target.y + 1.3, target.z);
    }

    // Coordenadas X/Y/Z + local mais próximo + prompt [F] carro
    const cp = camMode === 2 ? freeCamPos : (driving ? driving.pos : player.pos);
    document.getElementById("m-coords").textContent = `X ${cp.x.toFixed(1)} · Y ${cp.y.toFixed(1)} · Z ${cp.z.toFixed(1)}`;
    let nearL = null, nearD = 1e9;
    for (let i = 0; i < mp.landmarks.length; i++) {
      const l = mp.landmarks[i];
      const d = Math.hypot(l.x - cp.x, l.z - cp.z);
      if (d < nearD) { nearD = d; nearL = l; }
    }
    if (nearL) document.getElementById("m-place").textContent = `${nearL.label}${nearL.floors > 0 ? ` (${nearL.floors}F)` : ""}`;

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
