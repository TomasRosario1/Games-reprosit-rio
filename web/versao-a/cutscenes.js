// ============================================================================
// CUTSCENES.JS — Realizador Cinematográfico e Diálogos em Cutscene
// ============================================================================
window.GameCutscenes = (function () {
  "use strict";

  function startCutscene(ctx, csDef, anchorPos, onDone) {
    const { THREE, state, player } = ctx;
    if (!csDef || !Array.isArray(csDef.shots) || !csDef.shots.length) {
      if (onDone) onDone();
      return;
    }
    if (window.UIShell?.isShopOpen?.()) window.UIShell.closeShop(true);
    state.cutscene = {
      shots: csDef.shots,
      idx: 0,
      timer: 0,
      anchor: anchorPos ? new THREE.Vector3(anchorPos.x, anchorPos.y || 0, anchorPos.z) : player.pos.clone(),
      onDone
    };
    document.getElementById("cutscene-layer")?.classList.add("active");
    document.getElementById("hud-layer")?.classList.remove("visible");
    applyCutsceneShot(ctx, 0);
  }

  function applyCutsceneShot(ctx, idx) {
    const { state } = ctx;
    const cs = state.cutscene;
    if (!cs) return;
    const shot = cs.shots[idx];
    if (!shot) {
      endCutscene(ctx);
      return;
    }
    const sub = document.getElementById("cutscene-subtitle");
    if (sub) sub.textContent = `${shot.speaker}: ${shot.text}`;
    if (shot.pigFlash) {
      window.GameStoryExpansion?.triggerPigLightning?.(ctx, shot.pigFlashMs || 450);
    }
    if (window.AudioEngine) {
      window.AudioEngine.playVoiceBlip?.(shot.speaker === "Nero Dancho" ? 210 : 175);
      window.AudioEngine.playCutsceneVoiceStatic?.();
    }
  }

  function endCutscene(ctx) {
    const { state } = ctx;
    const cs = state.cutscene;
    state.cutscene = null;
    document.getElementById("cutscene-layer")?.classList.remove("active");
    document.getElementById("hud-layer")?.classList.add("visible");
    if (cs && cs.onDone) cs.onDone();
  }

  function updateCutscene(ctx, dt) {
    const { state, camera } = ctx;
    const cs = state.cutscene;
    if (!cs) return;
    cs.timer += dt;
    const shot = cs.shots[cs.idx];
    if (!shot) {
      endCutscene(ctx);
      return;
    }
    const drift = Math.sin(cs.timer * 0.55) * 0.25;
    if (shot.camPos && shot.lookPos) {
      camera.position.set(shot.camPos.x + drift, shot.camPos.y, shot.camPos.z);
      camera.lookAt(shot.lookPos.x, shot.lookPos.y, shot.lookPos.z);
    } else if (shot.camOffset && shot.lookOffset) {
      const a = cs.anchor;
      camera.position.set(a.x + shot.camOffset.x + drift, a.y + shot.camOffset.y, a.z + shot.camOffset.z);
      camera.lookAt(a.x + shot.lookOffset.x, a.y + shot.lookOffset.y, a.z + shot.lookOffset.z);
    } else {
      camera.position.set(
        cs.anchor.x + Math.sin(cs.idx * 1.4) * 3.8 + drift,
        cs.anchor.y + 2.2,
        cs.anchor.z + Math.cos(cs.idx * 1.4) * 3.8
      );
      camera.lookAt(cs.anchor.x, cs.anchor.y + 1.4, cs.anchor.z);
    }
    if (cs.timer >= shot.dur) {
      cs.idx++;
      cs.timer = 0;
      applyCutsceneShot(ctx, cs.idx);
    }
  }

  return {
    startCutscene,
    applyCutsceneShot,
    endCutscene,
    updateCutscene
  };
})();
