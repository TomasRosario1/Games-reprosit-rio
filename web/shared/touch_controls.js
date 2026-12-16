/* ============================================================================
   TOUCH_CONTROLS.JS — Controlos Táteis Completos para Android & Ecrãs Táteis
   - Só ativa em ecrãs táteis / Android App / ?touch=1 (zero alterações no PC!)
   - Modos automáticos: A Pé (Joystick + Câmara + Ações), Condução (Volante +
     Pedais + Drift + Buzina + Rádio + Sair), 5 Pistas Multi-Toque e Cutscenes
   ============================================================================ */
window.TouchControls = (() => {
  "use strict";

  const RHYTHM_LANES = [
    { key: "KeyF", label: "F", color: "#EF4444" },
    { key: "KeyG", label: "G", color: "#F59E0B" },
    { key: "KeyH", label: "H", color: "#22C55E" },
    { key: "KeyJ", label: "J", color: "#0EA5E9" },
    { key: "KeyK", label: "K", color: "#C04CFD" }
  ];

  let activeMode = false;
  let mounted = false;
  let opts = null;
  let rootEl = null;
  let lastViewMode = "";
  let lastSkipTs = 0;

  let footLayerEl = null;
  let driveLayerEl = null;
  let rhythmLayerEl = null;
  let cutsceneLayerEl = null;
  let pauseBtnEl = null;
  let lookPadEl = null;

  // Joystick virtual a pé
  let joyZoneEl = null;
  let joyBaseEl = null;
  let joyKnobEl = null;
  let joyTouchId = null;
  let joySprintHeld = false;

  // Câmara toque no lado direito
  let lookTouchId = null;
  let lookLastX = 0;
  let lookLastY = 0;

  // Direção condução
  let steerPadEl = null;
  let steerThumbEl = null;
  let steerLeftIconEl = null;
  let steerRightIconEl = null;
  let steerTouchId = null;

  // Botões com destaque contextual / estado
  let btnInteractEl = null;
  let btnCarEl = null;
  let btnCrouchEl = null;
  let btnDriveInteractEl = null;

  // Multi-toque 5 pistas
  let rhythmCols = [];
  const rhythmTouches = new Map();
  let audioUnlocked = false;

  // Rastreio de botões hold (acelerador, travão, drift, saltar)
  const heldKeyMap = new Map();

  // Preferências dinâmicas da variante Telefone (Tátil)
  const touchCfg = {
    mode: "auto",
    sensitivity: 1.0,
    scale: "normal",
    opacity: 0.85,
    steerStyle: "slide"
  };

  function applyVisualConfig() {
    if (!rootEl) return;
    const scaleNum = touchCfg.scale === "compact" ? 0.84 : (touchCfg.scale === "large" ? 1.18 : 1.0);
    rootEl.style.setProperty("--tc-scale", String(scaleNum));
    rootEl.style.setProperty("--tc-opacity", String(clamp(Number(touchCfg.opacity) || 0.85, 0.35, 1.0)));
    rootEl.classList.remove("tc-scale-compact", "tc-scale-normal", "tc-scale-large");
    rootEl.classList.add("tc-scale-" + (touchCfg.scale || "normal"));
  }

  function isTouchDevice() {
    try {
      const qs = new URLSearchParams(window.location.search || "");
      if (qs.get("touch") === "1") return true;
    } catch (_) {}
    if (typeof window.AndroidApp !== "undefined" || window.__ANDROID_APP__ === true) return true;
    const ua = navigator.userAgent || "";
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
    if (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1) return true;
    if (window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches) {
      return (navigator.maxTouchPoints || 0) > 0;
    }
    return false;
  }

  function unlockAudioOnce() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try {
      window.AudioEngine?.ensureInit?.();
    } catch (_) {}
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function resetJoystick() {
    joyTouchId = null;
    joySprintHeld = false;
    if (opts && opts.keys) {
      opts.keys._joyF = 0;
      opts.keys._joyR = 0;
      opts.keys.ShiftLeft = false;
    }
    if (joyKnobEl) joyKnobEl.style.transform = "translate(-50%, -50%)";
    if (joyBaseEl) joyBaseEl.classList.remove("active", "sprinting");
  }

  function resetSteering() {
    steerTouchId = null;
    if (opts && opts.keys) {
      opts.keys._touchSteer = 0;
    }
    if (steerThumbEl) steerThumbEl.style.left = "50%";
    if (steerLeftIconEl) steerLeftIconEl.classList.remove("active");
    if (steerRightIconEl) steerRightIconEl.classList.remove("active");
    if (steerPadEl) steerPadEl.classList.remove("active");
  }

  function resetLook() {
    lookTouchId = null;
    if (opts?.setTouchLookActive) opts.setTouchLookActive(false);
  }

  function resetHeldKeys() {
    if (opts && opts.keys) {
      for (const keyCode of heldKeyMap.values()) {
        opts.keys[keyCode] = false;
      }
      opts.keys.KeyW = false;
      opts.keys.KeyS = false;
      opts.keys.KeyA = false;
      opts.keys.KeyD = false;
      opts.keys.Space = false;
      opts.keys.ShiftLeft = false;
    }
    heldKeyMap.clear();
    if (rootEl) {
      rootEl.querySelectorAll(".tc-pressed").forEach(el => el.classList.remove("tc-pressed"));
    }
  }

  function resetRhythmTouches() {
    rhythmTouches.clear();
    for (let i = 0; i < rhythmCols.length; i++) {
      rhythmCols[i]?.classList.remove("pressed");
    }
  }

  function releaseAll() {
    resetJoystick();
    resetSteering();
    resetLook();
    resetHeldKeys();
    resetRhythmTouches();
  }

  function updateJoystickFromClient(clientX, clientY) {
    if (!joyBaseEl || !opts?.keys) return;
    const rect = joyBaseEl.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(28, rect.width * 0.44);
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR && dist > 0.001) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    const nx = dx / maxR;
    const ny = dy / maxR;
    const mag = Math.min(1, dist / maxR);

    if (joyKnobEl) {
      joyKnobEl.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;
    }
    joyBaseEl.classList.add("active");

    if (mag < 0.11) {
      opts.keys._joyF = 0;
      opts.keys._joyR = 0;
      opts.keys.ShiftLeft = false;
      joySprintHeld = false;
      joyBaseEl.classList.remove("sprinting");
    } else {
      opts.keys._joyR = clamp(nx, -1, 1);
      opts.keys._joyF = clamp(-ny, -1, 1);
      joySprintHeld = mag > 0.78;
      opts.keys.ShiftLeft = joySprintHeld;
      joyBaseEl.classList.toggle("sprinting", joySprintHeld);
    }
  }

  function updateSteerFromClient(clientX) {
    if (!steerPadEl || !opts?.keys) return;
    const rect = steerPadEl.getBoundingClientRect();
    const raw = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    let steer = clamp(raw * 1.25, -1, 1);
    if (touchCfg.steerStyle === "buttons") {
      steer = raw < -0.18 ? -1 : (raw > 0.18 ? 1 : 0);
    } else if (Math.abs(steer) < 0.08) {
      steer = 0;
    }
    if (touchCfg.steerStyle === "inverted") {
      steer = -steer;
    }
    opts.keys._touchSteer = steer;
    if (steerThumbEl) {
      steerThumbEl.style.left = `${(50 + clamp(raw, -1, 1) * 38).toFixed(1)}%`;
    }
    steerPadEl.classList.add("active");
    if (steerLeftIconEl) steerLeftIconEl.classList.toggle("active", steer < -0.12);
    if (steerRightIconEl) steerRightIconEl.classList.toggle("active", steer > 0.12);
  }

  function updateRhythmHighlights() {
    const activeLanes = new Set(rhythmTouches.values());
    for (let i = 0; i < rhythmCols.length; i++) {
      rhythmCols[i]?.classList.toggle("pressed", activeLanes.has(i));
    }
  }

  function bindHoldButton(el, keyCode) {
    if (!el) return;
    const press = (e) => {
      if (e.cancelable) e.preventDefault();
      unlockAudioOnce();
      el.classList.add("tc-pressed");
      if (e.changedTouches) {
        for (let i = 0; i < e.changedTouches.length; i++) {
          heldKeyMap.set(e.changedTouches[i].identifier, keyCode);
        }
      } else {
        heldKeyMap.set("mouse_" + keyCode, keyCode);
      }
      if (opts?.keys) opts.keys[keyCode] = true;
    };
    const release = (e) => {
      if (e.cancelable) e.preventDefault();
      if (e.changedTouches) {
        for (let i = 0; i < e.changedTouches.length; i++) {
          heldKeyMap.delete(e.changedTouches[i].identifier);
        }
      } else {
        heldKeyMap.delete("mouse_" + keyCode);
      }
      let stillHeld = false;
      for (const kc of heldKeyMap.values()) {
        if (kc === keyCode) { stillHeld = true; break; }
      }
      if (!stillHeld) {
        el.classList.remove("tc-pressed");
        if (opts?.keys) opts.keys[keyCode] = false;
      }
    };
    el.addEventListener("touchstart", press, { passive: false });
    el.addEventListener("touchend", release, { passive: false });
    el.addEventListener("touchcancel", release, { passive: false });
    el.addEventListener("mousedown", press);
    el.addEventListener("mouseup", release);
    el.addEventListener("mouseleave", release);
  }

  function bindTapButton(el, cb) {
    if (!el || !cb) return;
    let lastTap = 0;
    const fire = (e) => {
      if (e.cancelable) e.preventDefault();
      unlockAudioOnce();
      const now = performance.now();
      if (now - lastTap < 140) return;
      lastTap = now;
      el.classList.add("tc-pressed");
      setTimeout(() => el.classList.remove("tc-pressed"), 140);
      cb();
    };
    el.addEventListener("touchstart", fire, { passive: false });
    el.addEventListener("mousedown", fire);
  }

  function buildDOM() {
    if (rootEl) return;
    const host = document.getElementById("viewport-4x3") || document.body;
    rootEl = document.createElement("div");
    rootEl.id = "touch-controls-root";
    rootEl.setAttribute("aria-hidden", "true");

    rootEl.innerHTML = `
      <button id="tc-btn-pause" class="tc-btn tc-btn-pause" type="button" aria-label="Pausa">☰</button>
      <div id="tc-look-pad" class="tc-look-pad"></div>

      <!-- CAMADA A PÉ -->
      <div id="tc-foot-layer" class="tc-layer">
        <div id="tc-joy-zone" class="tc-joy-zone">
          <div id="tc-joy-base" class="tc-joy-base">
            <div class="tc-joy-sprint-ring"><span>CORRER</span></div>
            <div id="tc-joy-knob" class="tc-joy-knob"></div>
          </div>
        </div>
        <div class="tc-foot-actions">
          <button id="tc-btn-interact" class="tc-btn tc-btn-round tc-btn-interact" type="button">E</button>
          <button id="tc-btn-car" class="tc-btn tc-btn-round tc-btn-car" type="button">F</button>
          <button id="tc-btn-crouch" class="tc-btn tc-btn-round tc-btn-crouch" type="button">AGACHAR</button>
          <button id="tc-btn-jump" class="tc-btn tc-btn-round tc-btn-jump" type="button">SALTAR</button>
          <button id="tc-btn-punch" class="tc-btn tc-btn-round tc-btn-punch" type="button">SOCO</button>
        </div>
      </div>

      <!-- CAMADA CONDUÇÃO -->
      <div id="tc-drive-layer" class="tc-layer">
        <div id="tc-steer-group" class="tc-steer-group">
          <div id="tc-steer-pad" class="tc-steer-pad">
            <span id="tc-steer-left" class="tc-steer-arrow">◀</span>
            <div id="tc-steer-thumb" class="tc-steer-thumb"></div>
            <span id="tc-steer-right" class="tc-steer-arrow">▶</span>
          </div>
        </div>
        <div class="tc-drive-top-actions">
          <button id="tc-btn-drive-interact" class="tc-btn tc-btn-pill tc-btn-interact" type="button">E · REPARAR</button>
          <button id="tc-btn-horn" class="tc-btn tc-btn-pill" type="button">BUZINA H</button>
          <button id="tc-btn-radio" class="tc-btn tc-btn-pill" type="button">RÁDIO R</button>
          <button id="tc-btn-exit-car" class="tc-btn tc-btn-pill tc-btn-car" type="button">SAIR F</button>
        </div>
        <div class="tc-pedals">
          <button id="tc-btn-drift" class="tc-btn tc-pedal tc-pedal-drift" type="button">DRIFT</button>
          <button id="tc-pedal-brake" class="tc-btn tc-pedal tc-pedal-brake" type="button">TRAVAR<br><small>R</small></button>
          <button id="tc-pedal-gas" class="tc-btn tc-pedal tc-pedal-gas" type="button">ACELERAR</button>
        </div>
      </div>

      <!-- CAMADA 5 PISTAS MULTI-TOQUE (PIANO & ELECUENTE) -->
      <div id="tc-rhythm-pads" class="tc-rhythm-pads"></div>

      <!-- CAMADA CUTSCENE -->
      <div id="tc-cutscene-bar" class="tc-cutscene-bar">
        <button id="tc-cutscene-skip" class="tc-btn tc-btn-skip" type="button">SALTAR CENA ⏭</button>
      </div>
    `;

    host.appendChild(rootEl);

    pauseBtnEl = document.getElementById("tc-btn-pause");
    lookPadEl = document.getElementById("tc-look-pad");
    footLayerEl = document.getElementById("tc-foot-layer");
    driveLayerEl = document.getElementById("tc-drive-layer");
    rhythmLayerEl = document.getElementById("tc-rhythm-pads");
    cutsceneLayerEl = document.getElementById("tc-cutscene-bar");

    joyZoneEl = document.getElementById("tc-joy-zone");
    joyBaseEl = document.getElementById("tc-joy-base");
    joyKnobEl = document.getElementById("tc-joy-knob");

    steerPadEl = document.getElementById("tc-steer-pad");
    steerThumbEl = document.getElementById("tc-steer-thumb");
    steerLeftIconEl = document.getElementById("tc-steer-left");
    steerRightIconEl = document.getElementById("tc-steer-right");

    btnInteractEl = document.getElementById("tc-btn-interact");
    btnCarEl = document.getElementById("tc-btn-car");
    btnCrouchEl = document.getElementById("tc-btn-crouch");
    btnDriveInteractEl = document.getElementById("tc-btn-drive-interact");

    // Construir as 5 colunas multi-toque (F / G / H / J / K)
    rhythmCols = [];
    RHYTHM_LANES.forEach((lane, idx) => {
      const col = document.createElement("div");
      col.className = "tc-rhythm-col";
      col.style.setProperty("--lane-color", lane.color);
      col.dataset.laneIdx = String(idx);
      col.innerHTML = `<span class="tc-rhythm-key">${lane.label}</span>`;
      rhythmLayerEl.appendChild(col);
      rhythmCols.push(col);
    });

    bindEvents();
  }

  function bindEvents() {
    window.addEventListener("touchstart", unlockAudioOnce, { once: true, passive: true });
    window.addEventListener("blur", releaseAll);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) releaseAll();
    });

    // Joystick virtual
    const onJoyStart = (e) => {
      if (e.cancelable) e.preventDefault();
      unlockAudioOnce();
      const t = e.changedTouches ? e.changedTouches[0] : e;
      joyTouchId = e.changedTouches ? t.identifier : "mouse";
      updateJoystickFromClient(t.clientX, t.clientY);
    };
    const onJoyMove = (e) => {
      if (joyTouchId === null) return;
      if (e.changedTouches) {
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === joyTouchId) {
            if (e.cancelable) e.preventDefault();
            updateJoystickFromClient(t.clientX, t.clientY);
            break;
          }
        }
      } else if (joyTouchId === "mouse") {
        updateJoystickFromClient(e.clientX, e.clientY);
      }
    };
    const onJoyEnd = (e) => {
      if (joyTouchId === null) return;
      if (e.changedTouches) {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === joyTouchId) {
            if (e.cancelable) e.preventDefault();
            resetJoystick();
            break;
          }
        }
      } else if (joyTouchId === "mouse") {
        resetJoystick();
      }
    };
    joyZoneEl.addEventListener("touchstart", onJoyStart, { passive: false });
    joyZoneEl.addEventListener("touchmove", onJoyMove, { passive: false });
    joyZoneEl.addEventListener("touchend", onJoyEnd, { passive: false });
    joyZoneEl.addEventListener("touchcancel", onJoyEnd, { passive: false });
    joyZoneEl.addEventListener("mousedown", onJoyStart);
    window.addEventListener("mousemove", onJoyMove);
    window.addEventListener("mouseup", onJoyEnd);

    // Zona de direção no carro
    const onSteerStart = (e) => {
      if (e.cancelable) e.preventDefault();
      unlockAudioOnce();
      const t = e.changedTouches ? e.changedTouches[0] : e;
      steerTouchId = e.changedTouches ? t.identifier : "mouse";
      updateSteerFromClient(t.clientX);
    };
    const onSteerMove = (e) => {
      if (steerTouchId === null) return;
      if (e.changedTouches) {
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === steerTouchId) {
            if (e.cancelable) e.preventDefault();
            updateSteerFromClient(t.clientX);
            break;
          }
        }
      } else if (steerTouchId === "mouse") {
        updateSteerFromClient(e.clientX);
      }
    };
    const onSteerEnd = (e) => {
      if (steerTouchId === null) return;
      if (e.changedTouches) {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === steerTouchId) {
            if (e.cancelable) e.preventDefault();
            resetSteering();
            break;
          }
        }
      } else if (steerTouchId === "mouse") {
        resetSteering();
      }
    };
    steerPadEl.addEventListener("touchstart", onSteerStart, { passive: false });
    steerPadEl.addEventListener("touchmove", onSteerMove, { passive: false });
    steerPadEl.addEventListener("touchend", onSteerEnd, { passive: false });
    steerPadEl.addEventListener("touchcancel", onSteerEnd, { passive: false });
    steerPadEl.addEventListener("mousedown", onSteerStart);
    window.addEventListener("mousemove", onSteerMove);
    window.addEventListener("mouseup", onSteerEnd);

    // Arraste na metade direita para rodar câmara
    lookPadEl.addEventListener("touchstart", (e) => {
      if (e.cancelable) e.preventDefault();
      unlockAudioOnce();
      if (lookTouchId !== null) return;
      const t = e.changedTouches[0];
      lookTouchId = t.identifier;
      lookLastX = t.clientX;
      lookLastY = t.clientY;
      opts?.setTouchLookActive?.(true);
    }, { passive: false });
    lookPadEl.addEventListener("touchmove", (e) => {
      if (lookTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === lookTouchId) {
          if (e.cancelable) e.preventDefault();
          const dx = t.clientX - lookLastX;
          const dy = t.clientY - lookLastY;
          lookLastX = t.clientX;
          lookLastY = t.clientY;
          const sens = clamp(Number(touchCfg.sensitivity) || 1.0, 0.4, 2.0);
          opts?.applyLookDelta?.(dx * 0.0052 * sens, dy * 0.0040 * sens);
          break;
        }
      }
    }, { passive: false });
    const onLookEnd = (e) => {
      if (lookTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === lookTouchId) {
          resetLook();
          break;
        }
      }
    };
    lookPadEl.addEventListener("touchend", onLookEnd, { passive: false });
    lookPadEl.addEventListener("touchcancel", onLookEnd, { passive: false });

    // Botões táteis a pé
    bindTapButton(pauseBtnEl, () => opts?.onPause?.());
    bindTapButton(btnInteractEl, () => opts?.onInteract?.());
    bindTapButton(btnCarEl, () => opts?.onVehicleToggle?.());
    bindTapButton(document.getElementById("tc-btn-punch"), () => opts?.onPunch?.());
    bindTapButton(btnCrouchEl, () => opts?.onCrouch?.());
    bindHoldButton(document.getElementById("tc-btn-jump"), "Space");

    // Botões táteis condução
    bindHoldButton(document.getElementById("tc-pedal-gas"), "KeyW");
    bindHoldButton(document.getElementById("tc-pedal-brake"), "KeyS");
    bindHoldButton(document.getElementById("tc-btn-drift"), "Space");
    bindTapButton(document.getElementById("tc-btn-horn"), () => opts?.onHorn?.());
    bindTapButton(document.getElementById("tc-btn-radio"), () => opts?.onRadio?.());
    bindTapButton(document.getElementById("tc-btn-exit-car"), () => opts?.onVehicleToggle?.());
    bindTapButton(btnDriveInteractEl, () => opts?.onInteract?.());

    // Cutscene skip
    const skipBtn = document.getElementById("tc-cutscene-skip");
    const fireSkip = (e) => {
      if (e.cancelable) e.preventDefault();
      const now = performance.now();
      if (now - lastSkipTs < 250) return;
      lastSkipTs = now;
      opts?.onSkipCutscene?.();
    };
    skipBtn?.addEventListener("touchstart", fireSkip, { passive: false });
    skipBtn?.addEventListener("click", fireSkip);

    // 5 Pistas multi-toque (F / G / H / J / K)
    const resolveLaneIdx = (clientX) => {
      const rect = rhythmLayerEl.getBoundingClientRect();
      const rel = (clientX - rect.left) / Math.max(1, rect.width);
      return clamp(Math.floor(rel * 5), 0, 4);
    };
    rhythmLayerEl.addEventListener("touchstart", (e) => {
      if (e.cancelable) e.preventDefault();
      unlockAudioOnce();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        const laneIdx = resolveLaneIdx(t.clientX);
        rhythmTouches.set(t.identifier, laneIdx);
        opts?.onRhythmLane?.(RHYTHM_LANES[laneIdx].key);
      }
      updateRhythmHighlights();
    }, { passive: false });
    const onRhythmEnd = (e) => {
      if (e.cancelable) e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        rhythmTouches.delete(e.changedTouches[i].identifier);
      }
      updateRhythmHighlights();
    };
    rhythmLayerEl.addEventListener("touchend", onRhythmEnd, { passive: false });
    rhythmLayerEl.addEventListener("touchcancel", onRhythmEnd, { passive: false });
    rhythmLayerEl.addEventListener("mousedown", (e) => {
      unlockAudioOnce();
      const laneIdx = resolveLaneIdx(e.clientX);
      rhythmTouches.set("mouse", laneIdx);
      updateRhythmHighlights();
      opts?.onRhythmLane?.(RHYTHM_LANES[laneIdx].key);
    });
    window.addEventListener("mouseup", () => {
      if (rhythmTouches.delete("mouse")) updateRhythmHighlights();
    });
  }

  function resolveActiveState() {
    if (touchCfg.mode === "on") return true;
    if (touchCfg.mode === "off") return false;
    return isTouchDevice();
  }

  function applyConfig(cfg = {}) {
    if (!cfg || typeof cfg !== "object") return activeMode;
    if (cfg.mode !== undefined) touchCfg.mode = ["auto", "on", "off"].includes(cfg.mode) ? cfg.mode : "auto";
    if (cfg.sensitivity !== undefined) touchCfg.sensitivity = clamp(Number(cfg.sensitivity) || 1.0, 0.4, 2.0);
    if (cfg.scale !== undefined) touchCfg.scale = ["compact", "normal", "large"].includes(cfg.scale) ? cfg.scale : "normal";
    if (cfg.opacity !== undefined) touchCfg.opacity = clamp(Number(cfg.opacity) || 0.85, 0.35, 1.0);
    if (cfg.steerStyle !== undefined) touchCfg.steerStyle = ["slide", "buttons", "inverted"].includes(cfg.steerStyle) ? cfg.steerStyle : "slide";

    const nextActive = resolveActiveState();
    if (!opts) {
      activeMode = nextActive;
      return activeMode;
    }
    if (nextActive) {
      activeMode = true;
      document.documentElement.classList.add("mobile-adaptive");
      document.body.classList.add("touch-controls-enabled");
      if (!mounted) {
        buildDOM();
        mounted = true;
      }
      applyVisualConfig();
      sync();
    } else {
      releaseAll();
      activeMode = false;
      lastViewMode = "";
      document.body.classList.remove("touch-controls-enabled");
      if (rootEl) rootEl.classList.remove("visible");
    }
    return activeMode;
  }

  function mount(config) {
    opts = config || {};
    if (!resolveActiveState()) {
      activeMode = false;
      return false;
    }
    activeMode = true;
    document.documentElement.classList.add("mobile-adaptive");
    document.body.classList.add("touch-controls-enabled");
    if (!mounted) {
      buildDOM();
      mounted = true;
    }
    applyVisualConfig();
    sync();
    return true;
  }

  function sync() {
    if (!activeMode || !mounted || !rootEl || !opts) return;

    const started = !!opts.isStarted?.();
    const paused = !!opts.isPaused?.();
    const shopOpen = !!opts.isShopOpen?.();
    const rhythmAct = !!opts.isRhythmActive?.();
    const rhythmPlay = !!opts.isRhythmPlaying?.();
    const cutscene = !!opts.isCutscene?.();
    const driving = !!opts.isDriving?.();

    let nextMode = "foot";
    if (!started || paused || shopOpen || (rhythmAct && !rhythmPlay)) {
      nextMode = "hidden";
    } else if (cutscene) {
      nextMode = "cutscene";
    } else if (rhythmPlay) {
      nextMode = "rhythm";
    } else if (driving) {
      nextMode = "drive";
    }

    if (nextMode !== lastViewMode) {
      releaseAll();
      lastViewMode = nextMode;
      rootEl.classList.toggle("visible", nextMode !== "hidden");
      if (pauseBtnEl) pauseBtnEl.style.display = (nextMode === "foot" || nextMode === "drive") ? "flex" : "none";
      if (lookPadEl) lookPadEl.style.display = (nextMode === "foot" || nextMode === "drive") ? "block" : "none";
      if (footLayerEl) footLayerEl.classList.toggle("active", nextMode === "foot");
      if (driveLayerEl) driveLayerEl.classList.toggle("active", nextMode === "drive");
      if (rhythmLayerEl) rhythmLayerEl.classList.toggle("active", nextMode === "rhythm");
      if (cutsceneLayerEl) cutsceneLayerEl.classList.toggle("active", nextMode === "cutscene");
    }

    if (nextMode === "foot") {
      const hasPrompt = !!opts.hasInteractPrompt?.();
      const nearCar = !!opts.hasNearCar?.();
      const crouching = !!opts.isCrouching?.();
      btnInteractEl?.classList.toggle("highlight", hasPrompt);
      btnCarEl?.classList.toggle("highlight", nearCar);
      btnCrouchEl?.classList.toggle("active", crouching);
    } else if (nextMode === "drive") {
      const hasPrompt = !!opts.hasInteractPrompt?.();
      if (btnDriveInteractEl) {
        btnDriveInteractEl.style.display = hasPrompt ? "inline-flex" : "none";
        btnDriveInteractEl.classList.toggle("highlight", hasPrompt);
      }
    }
  }

  return {
    isTouchDevice,
    isTouchMode: () => activeMode,
    applyConfig,
    mount,
    sync,
    releaseAll
  };
})();
