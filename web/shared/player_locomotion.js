/* ============================================================================
   urbano LOCOMOTION & PROCEDURAL RIG ENGINE v2 — INSPIRADO EM física urbana orgânica
   Pesquisa aplicada diretamente na física e nos ossos reais dos modelos (.glb):
     1. Peso & Inércia (clássico Euphoria / clássico RAGE):
        • Curva de aceleração orgânica com antecipação no arranque (push-off)
        • Desaceleração com passos de assentamento (settle steps) e inclinação atrás
        • Molas físicas de 2.ª ordem (Hooke spring-damper) com massa e assentamento real
        • Raio de viragem dinâmico por velocidade + Pivot de 180° com pé plantado
        • Fadiga / respiração ofegante pós-sprint (peito sobe e desce com mais intensidade)
     2. Camadas Esqueléticas Procedurais (elimina o tronco rígido dos clips .glb!):
        • Pelvis: balanço lateral de ancas (swagger clássico) + queda vertical a cada passada
        • Spine + Chest: contra-rotação dos ombros, lag/lead nas curvas, postura por andamento
          (Walk relaxado ligeiramente recuado · Jog atlético · Sprint agressivo · Travagem atrás)
        • Neck + Head: olhar procedural urbano (antecipa curvas, segue câmara, olha a rua em idle)
        • Braços: relaxados no idle (sem congelar a meio do passo!), bombeamento de cotovelos
          em sprint e reflexo de equilíbrio (Euphoria) em travagens 180° e saltos
        • Pernas: agachamento real dobrando joelhos, absorção elástica na aterragem e salto!
     3. 100% centrado no pivô (X=0, Z=0) — compatível com Three.js e Babylon.js!
   ============================================================================ */
window.PlayerLocomotion = (() => {
  "use strict";

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  // Mola física de 2.ª ordem (Hooke's Law spring-damper) — massa real com assentamento natural!
  function stepSpring(s, target, stiffness, damping, dt) {
    const stepDt = Math.min(dt, 0.04);
    const force = (target - s.v) * stiffness - s.vel * damping;
    s.vel += force * stepDt;
    s.v += s.vel * stepDt;
    return s.v;
  }

  function makeSpring(v = 0) {
    return { v, vel: 0 };
  }

  function createController(initialYaw = 0) {
    return {
      vx: 0,
      vz: 0,
      prevVx: 0,
      prevVz: 0,
      speed: 0,
      yaw: initialYaw,
      wishYaw: initialYaw,
      turnRate: 0,
      crouching: false,
      crouchAmt: 0,
      skidTimer: 0,
      pivotTimer: 0,
      pivotDir: 1,
      startTimer: 0,
      stopTimer: 0,
      landTimer: 0,
      wasGrounded: true,
      wasMoving: false,
      jumpLeg: 1,
      lungeTimer: 0,
      lungeSide: 1,
      gaitPhase: 0,
      tapBoost: 0,
      lastShiftDown: false,
      lastShiftTapTime: 0,
      idleSeconds: 0,
      exhaustion: 0,
      idleGlanceTimer: 1.8,
      idleGlanceTarget: 0,
      idleGlancePitch: 0,
      walkWeight: 0,
      jogBlend: 0,
      sprintBlend: 0,
      airBlend: 0,
      moveBlend: 0,
      mode: "idle",

      // Molas físicas 2.ª ordem para postura orgânica e peso real (física orgânica)
      pitchS: makeSpring(0),
      rollS: makeSpring(0),
      twistS: makeSpring(0),
      headYawS: makeSpring(0),
      headPitchS: makeSpring(0),
      pelvisDropS: makeSpring(0),
      balanceFlareS: makeSpring(0),
      camLagX: makeSpring(0),
      camLagZ: makeSpring(0),
      camLagY: makeSpring(0),

      // Parâmetros esqueléticos prontos a consumir por Three.js / Babylon.js
      rigPose: {
        pelvisY: 0,
        pelvisPitch: 0,
        pelvisYaw: 0,
        pelvisRoll: 0,
        spinePitch: 0,
        spineYaw: 0,
        spineRoll: 0,
        chestPitch: 0,
        chestYaw: 0,
        chestRoll: 0,
        neckPitch: 0,
        neckYaw: 0,
        headPitch: 0,
        headYaw: 0,
        headRoll: 0,
        breath: 0,
        shoulderLift: 0,
        armTuck: 0,
        elbowBend: 0,
        sprintArmSwing: 0,
        balanceFlare: 0,
        lungeAmt: 0,
        lungeSide: 1,
        crouchKnee: 0,
        landKnee: 0,
        airBlend: 0,
        jumpLeg: 1,
        idleWeight: 1,
        walkWeight: 0,
        gaitPhase: 0,
        elapsed: 0
      },

      // Saídas visuais para o contentor poseHolder (SEMPRE X=0, Z=0 no pivô central!)
      animSpeed: 0,
      bodyOffsetY: 0,
      bodyPitch: 0,
      bodyRoll: 0,
      bodyYawOffset: 0,
      bodyScaleY: 1,
      camAutoYawDelta: 0,
      camTargetOffX: 0,
      camTargetOffY: 0,
      camTargetOffZ: 0,
      camDistExtra: 0
    };
  }

  function toggleCrouch(ctrl) {
    ctrl.crouching = !ctrl.crouching;
  }

  function triggerMeleeLunge(ctrl, stepIdx) {
    ctrl.lungeTimer = 0.28;
    ctrl.lungeSide = stepIdx % 2 === 0 ? 1 : -1;
    ctrl.idleSeconds = 0;
    ctrl.vx += Math.sin(ctrl.yaw) * 2.35;
    ctrl.vz += Math.cos(ctrl.yaw) * 2.35;
  }

  /**
   * Atualiza um frame da física orgânica e das camadas esqueléticas urbano.
   * opts: { keys, camYaw, grounded, stamina, dt, elapsed, allowCrouch, hasSkeletalWalk, hasFullRig, mouseActive }
   */
  function step(ctrl, opts) {
    const {
      keys,
      camYaw,
      grounded,
      dt,
      elapsed,
      allowCrouch = true,
      hasSkeletalWalk = true,
      hasFullRig = hasSkeletalWalk,
      mouseActive = false
    } = opts;
    const safeDt = clamp(dt || 0.016, 0.001, 0.05);
    const t = elapsed !== undefined ? elapsed : (performance.now() * 0.001);
    let stamina = opts.stamina !== undefined ? opts.stamina : 100;

    // Aterragem após salto -> impacto elástico nos joelhos e pelvis (mola de compressão urbano!)
    if (grounded && !ctrl.wasGrounded) {
      ctrl.landTimer = 0.28;
      ctrl.pelvisDropS.vel -= 1.55;
      ctrl.pitchS.vel += 1.45;
      ctrl.camLagY.vel -= 0.75;
    }
    ctrl.wasGrounded = grounded;
    if (ctrl.landTimer > 0) ctrl.landTimer = Math.max(0, ctrl.landTimer - safeDt);
    if (ctrl.skidTimer > 0) ctrl.skidTimer = Math.max(0, ctrl.skidTimer - safeDt);
    if (ctrl.pivotTimer > 0) ctrl.pivotTimer = Math.max(0, ctrl.pivotTimer - safeDt);
    if (ctrl.startTimer > 0) ctrl.startTimer = Math.max(0, ctrl.startTimer - safeDt);
    if (ctrl.stopTimer > 0) ctrl.stopTimer = Math.max(0, ctrl.stopTimer - safeDt);
    if (ctrl.lungeTimer > 0) ctrl.lungeTimer = Math.max(0, ctrl.lungeTimer - safeDt);

    // Input direcional relativo à câmara
    let inF = 0, inR = 0;
    if (keys.KeyW || keys.ArrowUp) inF += 1;
    if (keys.KeyS || keys.ArrowDown) inF -= 1;
    if (keys.KeyD || keys.ArrowRight) inR += 1;
    if (keys.KeyA || keys.ArrowLeft) inR -= 1;
    const hasInput = Math.abs(inF) > 0.01 || Math.abs(inR) > 0.01;

    // Detetor de Tap-Sprint estilo estilo clássico urbano (Shift repetido)
    const shiftDown = !!(keys.ShiftLeft || keys.ShiftRight);
    if (shiftDown && !ctrl.lastShiftDown) {
      if (t - ctrl.lastShiftTapTime < 0.42) {
        ctrl.tapBoost = Math.min(1.0, ctrl.tapBoost + 0.45);
      }
      ctrl.lastShiftTapTime = t;
    }
    ctrl.lastShiftDown = shiftDown;
    ctrl.tapBoost = Math.max(0, ctrl.tapBoost - safeDt * 0.65);

    const walkHold = !!(keys.AltLeft || keys.AltRight);
    if (shiftDown && ctrl.crouching) ctrl.crouching = false;
    if (!allowCrouch) ctrl.crouching = false;

    const wantSprint = hasInput && shiftDown && !walkHold && stamina > 4;
    if (wantSprint) {
      stamina = Math.max(0, stamina - safeDt * (12.5 + ctrl.tapBoost * 5.5));
      ctrl.exhaustion = Math.min(1.0, ctrl.exhaustion + safeDt * 0.22);
    } else {
      stamina = Math.min(100, stamina + safeDt * (hasInput ? 11 : 22));
      ctrl.exhaustion = Math.max(0, ctrl.exhaustion - safeDt * (hasInput ? 0.08 : 0.14));
    }

    // Velocidades calibradas no ponto ideal movimentação urbana orgânica
    let targetSpeed = 0;
    if (hasInput) {
      if (ctrl.crouching) targetSpeed = 1.30;
      else if (walkHold) targetSpeed = 1.55;
      else if (wantSprint) targetSpeed = 6.55 + ctrl.tapBoost * 1.40;
      else targetSpeed = 3.95;
    }

    // Direção desejada no mundo
    let wishX = 0, wishZ = 0;
    if (hasInput) {
      if (!ctrl.wasMoving && ctrl.speed < 0.85) {
        // Arranque com antecipação e transferência de peso para a frente!
        ctrl.startTimer = 0.26;
        ctrl.pitchS.vel += 0.9;
        ctrl.pelvisDropS.vel -= 0.35;
      }
      ctrl.idleSeconds = 0;
      const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
      const rgtX = Math.cos(camYaw), rgtZ = -Math.sin(camYaw);
      wishX = fwdX * inF + rgtX * inR;
      wishZ = fwdZ * inF + rgtZ * inR;
      const wLen = Math.hypot(wishX, wishZ) || 1;
      wishX /= wLen;
      wishZ /= wLen;
      ctrl.wishYaw = Math.atan2(wishX, wishZ);
    } else {
      if (ctrl.wasMoving && ctrl.speed > 1.8) {
        // Paragem orgânica com passo de assentamento (física orgânica)
        ctrl.stopTimer = clamp(ctrl.speed * 0.075, 0.18, 0.42);
      }
      ctrl.idleSeconds += safeDt;
    }
    ctrl.wasMoving = hasInput;

    const curSpd = Math.hypot(ctrl.vx, ctrl.vz);
    let yawDiffToWish = 0;

    // Deteção de inversão de 180° (Plant-and-Pivot física orgânica) e travagem brusca de sprint
    if (grounded && curSpd > 2.4) {
      if (!hasInput && curSpd > 4.4 && ctrl.skidTimer <= 0) {
        ctrl.skidTimer = 0.34;
        ctrl.pitchS.vel -= 1.6;
        ctrl.pelvisDropS.vel -= 0.5;
      } else if (hasInput) {
        const dot = (ctrl.vx * wishX + ctrl.vz * wishZ) / curSpd;
        if (dot < -0.50 && ctrl.pivotTimer <= 0) {
          ctrl.pivotTimer = curSpd > 4.6 ? 0.38 : 0.28;
          ctrl.skidTimer = ctrl.pivotTimer * 0.85;
          ctrl.pivotDir = Math.sign(wrapAngle(ctrl.wishYaw - ctrl.yaw)) || 1;
          ctrl.pitchS.vel -= 1.8;
          ctrl.pelvisDropS.vel -= 0.65;
          ctrl.twistS.vel += ctrl.pivotDir * 3.2;
        }
      }
    }

    // Raio de viragem dinâmico urbano (pesado e fluido — NUNCA gira como um pião rígido!)
    const prevYaw = ctrl.yaw;
    if (hasInput) {
      yawDiffToWish = wrapAngle(ctrl.wishYaw - ctrl.yaw);
      // Curva mais larga em velocidade, mais ágil parado, mas sempre com arco humano
      const baseTurn = !grounded
        ? 2.8
        : (ctrl.pivotTimer > 0.04
          ? 7.8
          : (curSpd > 5.0 ? 4.6 : (curSpd > 2.4 ? 6.4 : 8.4)));
      // Smooth-damp angular proporcional ao ângulo (desacelera suavemente ao alinhar!)
      const desiredAngularVel = clamp(yawDiffToWish * 7.2, -baseTurn, baseTurn);
      ctrl.yaw = wrapAngle(ctrl.yaw + desiredAngularVel * safeDt);
      yawDiffToWish = wrapAngle(ctrl.wishYaw - ctrl.yaw);
    }
    const rawTurnRate = wrapAngle(ctrl.yaw - prevYaw) / safeDt;
    ctrl.turnRate += (rawTurnRate - ctrl.turnRate) * Math.min(1, safeDt * 8.5);

    // Física de aceleração com curva S e conservação de momento (física orgânica)
    ctrl.prevVx = ctrl.vx;
    ctrl.prevVz = ctrl.vz;
    if (grounded) {
      if (hasInput && ctrl.pivotTimer <= 0.14) {
        // Personagem acompanha a direção real do corpo (criando arcos fluidos ao virar!)
        const bodyWeight = clamp(0.65 + (curSpd / 6.5) * 0.25, 0.65, 0.90);
        const dirX = Math.sin(ctrl.yaw) * bodyWeight + wishX * (1 - bodyWeight);
        const dirZ = Math.cos(ctrl.yaw) * bodyWeight + wishZ * (1 - bodyWeight);
        const dLen = Math.hypot(dirX, dirZ) || 1;
        const tvx = (dirX / dLen) * targetSpeed;
        const tvz = (dirZ / dLen) * targetSpeed;

        // Curva de arranque: começa com peso nos primeiros ~0.2s e depois embala com fluidez!
        const speedRatio = clamp(curSpd / Math.max(targetSpeed, 0.5), 0, 1);
        let accelRate;
        if (targetSpeed > curSpd) {
          // Arranque ponderado (5.6) -> aceleração energética (8.2) -> sprint (6.6)
          accelRate = wantSprint
            ? (5.2 + speedRatio * 2.4)
            : (5.6 + Math.sin(speedRatio * Math.PI * 0.75) * 3.0);
        } else {
          // Redução suave de sprint -> jog ou jog -> walk
          accelRate = 6.2;
        }
        const blend = 1 - Math.exp(-accelRate * safeDt);
        ctrl.vx += (tvx - ctrl.vx) * blend;
        ctrl.vz += (tvz - ctrl.vz) * blend;
      } else {
        // Desaceleração com momento real (passos de travagem — não para a seco num frame!)
        const decel = ctrl.pivotTimer > 0
          ? 6.4
          : (ctrl.skidTimer > 0 ? 4.8 : (curSpd > 2.2 ? 6.6 : 8.5));
        const damp = Math.exp(-decel * safeDt);
        ctrl.vx *= damp;
        ctrl.vz *= damp;
        if (Math.hypot(ctrl.vx, ctrl.vz) < 0.05) {
          ctrl.vx = 0;
          ctrl.vz = 0;
        }
      }
    } else {
      // No ar: conserva impulso do salto com ajuste subtil (física orgânica)
      if (hasInput) {
        ctrl.vx += wishX * 3.2 * safeDt;
        ctrl.vz += wishZ * 3.2 * safeDt;
        const airSpd = Math.hypot(ctrl.vx, ctrl.vz);
        const cap = Math.max(4.5, targetSpeed);
        if (airSpd > cap) {
          ctrl.vx *= cap / airSpd;
          ctrl.vz *= cap / airSpd;
        }
      }
    }

    ctrl.speed = Math.hypot(ctrl.vx, ctrl.vz);

    // Vetor de aceleração local (frente/trás e centrífuga lateral) -> alimenta as molas de inclinação!
    const ax = (ctrl.vx - ctrl.prevVx) / safeDt;
    const az = (ctrl.vz - ctrl.prevVz) / safeDt;
    const sinY = Math.sin(ctrl.yaw), cosY = Math.cos(ctrl.yaw);
    const localFwdAcc = clamp(ax * sinY + az * cosY, -14, 14);
    const localLatAcc = clamp(ax * cosY - az * sinY, -14, 14);

    // Salto urbano [Espaço] com pequeno impulso frontal e perna alternada
    let jumpImpulse = 0;
    if (keys.Space && grounded) {
      jumpImpulse = ctrl.speed > 4.5 ? 6.9 : 6.25;
      ctrl.jumpLeg = -ctrl.jumpLeg;
      ctrl.crouching = false;
      ctrl.idleSeconds = 0;
      ctrl.pelvisDropS.vel += 1.2;
      ctrl.pitchS.vel += 0.9;
      if (hasInput) {
        ctrl.vx += sinY * 0.95;
        ctrl.vz += cosY * 0.95;
      }
    }

    // Máquina de estados urbano
    if (!grounded) ctrl.mode = "jump";
    else if (ctrl.landTimer > 0.10) ctrl.mode = "land";
    else if ((ctrl.skidTimer > 0.03 || ctrl.pivotTimer > 0.03) && ctrl.speed > 1.1) ctrl.mode = "skid";
    else if (ctrl.crouching) ctrl.mode = ctrl.speed > 0.14 ? "crouch" : "crouch_idle";
    else if (ctrl.speed < 0.14) ctrl.mode = "idle";
    else if (ctrl.speed < 2.25) ctrl.mode = "walk";
    else if (ctrl.speed < 5.05) ctrl.mode = "jog";
    else ctrl.mode = "sprint";

    // Fase de passada sincronizada com a distância real (zero deslize de pés!)
    if (ctrl.speed > 0.08 && grounded) {
      const freq = ctrl.speed > 5.0 ? 2.15 : (ctrl.speed > 2.3 ? 2.48 : 2.75);
      ctrl.gaitPhase += ctrl.speed * safeDt * freq;
    }

    // Blends suaves entre estados (WalkWeight para modelos de 1 clip como Emmet!)
    const targetMove = (grounded && ctrl.speed > 0.10) ? clamp((ctrl.speed - 0.08) / 1.05, 0, 1) : 0;
    const targetWalkWeight = grounded
      ? clamp(ctrl.speed / 1.15, 0, 1)
      : 0.28;
    const wwRate = targetWalkWeight > ctrl.walkWeight ? 10.5 : 6.2;
    ctrl.walkWeight += (targetWalkWeight - ctrl.walkWeight) * (1 - Math.exp(-wwRate * safeDt));
    ctrl.moveBlend += (targetMove - ctrl.moveBlend) * (1 - Math.exp(-8.5 * safeDt));

    const tJog = grounded ? clamp((ctrl.speed - 1.6) / 2.2, 0, 1) : 0;
    const tSprint = grounded ? clamp((ctrl.speed - 4.4) / 2.0, 0, 1) : 0;
    const tAir = grounded ? 0 : 1;
    ctrl.jogBlend += (tJog - ctrl.jogBlend) * (1 - Math.exp(-7.5 * safeDt));
    ctrl.sprintBlend += (tSprint - ctrl.sprintBlend) * (1 - Math.exp(-6.5 * safeDt));
    ctrl.airBlend += (tAir - ctrl.airBlend) * (1 - Math.exp(-11.0 * safeDt));

    const targetCrouch = ctrl.crouching ? 1.0 : 0.0;
    ctrl.crouchAmt += (targetCrouch - ctrl.crouchAmt) * (1 - Math.exp(-9.5 * safeDt));

    // ---------- OLHAR PROCEDURAL urbano (HEAD LOOK-AT & STREET SCAN) ----------
    if (ctrl.speed < 0.25 && grounded) {
      ctrl.idleGlanceTimer -= safeDt;
      if (ctrl.idleGlanceTimer <= 0) {
        ctrl.idleGlanceTimer = 2.0 + Math.random() * 2.8;
        // 65% olha casualmente para os lados da avenida, 35% volta ao centro
        const r = Math.random();
        if (r < 0.35) {
          ctrl.idleGlanceTarget = 0;
          ctrl.idleGlancePitch = 0.01;
        } else {
          ctrl.idleGlanceTarget = (Math.random() < 0.5 ? -1 : 1) * (0.24 + Math.random() * 0.30);
          ctrl.idleGlancePitch = (Math.random() - 0.45) * 0.14;
        }
      }
    } else {
      ctrl.idleGlanceTimer = 1.6;
      ctrl.idleGlanceTarget = 0;
      ctrl.idleGlancePitch = 0;
    }

    // Em movimento: cabeça antecipa curvas (wishYaw - yaw) + acompanha câmara subtilmente!
    const camLookYaw = wrapAngle(camYaw + Math.PI); // Direção para onde a câmara olha
    const camRelYaw = wrapAngle(camLookYaw - ctrl.yaw);
    let targetHeadYaw = 0;
    let targetHeadPitch = 0;
    if (ctrl.speed > 0.25) {
      const turnLead = clamp(yawDiffToWish * 0.72 + ctrl.turnRate * 0.085, -0.78, 0.78);
      const camBias = Math.abs(camRelYaw) < 1.35 ? camRelYaw * 0.22 : 0;
      targetHeadYaw = clamp(turnLead + camBias, -0.82, 0.82);
      targetHeadPitch = ctrl.sprintBlend * -0.05 + (ctrl.mode === "skid" ? 0.05 : 0);
    } else {
      // Idle: segue ligeiramente a câmara quando olhas à volta + olhares espontâneos pela rua!
      const camFollow = Math.abs(camRelYaw) < 1.35 ? camRelYaw * 0.42 : 0;
      targetHeadYaw = clamp(camFollow + ctrl.idleGlanceTarget * (Math.abs(camRelYaw) < 0.35 ? 1.0 : 0.35), -0.78, 0.78);
      targetHeadPitch = ctrl.idleGlancePitch + Math.sin(t * 1.45) * 0.022;
    }
    stepSpring(ctrl.headYawS, targetHeadYaw, 38, 8.8, safeDt);
    stepSpring(ctrl.headPitchS, targetHeadPitch, 34, 8.4, safeDt);

    // ---------- ALVOS DAS MOLAS CORPORAIS (PITCH · ROLL · TWIST · PELVIS · EQUILÍBRIO) ----------
    let targetPitch = 0;
    let targetRoll = 0;
    let targetTwist = 0;
    let targetPelvisDrop = 0;
    let targetFlare = 0;

    if (!grounded) {
      targetPitch = 0.09;
      targetRoll = ctrl.jumpLeg * 0.06;
      targetFlare = 0.42;
      targetPelvisDrop = 0.03;
    } else if (ctrl.mode === "skid" || ctrl.pivotTimer > 0.03) {
      // Travagem / Pivot 180° estilo clássico: tronco recua contra a inércia, ancas descem, braços equilibram!
      targetPitch = -0.22;
      targetRoll = clamp(-ctrl.turnRate * 0.042, -0.22, 0.22);
      targetTwist = clamp(yawDiffToWish * 0.55, -0.58, 0.58);
      targetPelvisDrop = -0.075;
      targetFlare = 0.52;
    } else if (ctrl.speed > 0.14) {
      // Postura por andamento (clássico Walk ligeiramente recuado -> Jog inclinado -> Sprint agressivo!)
      const walkOnly = clamp(1 - ctrl.jogBlend, 0, 1);
      const gaitPitch = ctrl.crouching
        ? 0.20
        : (-0.042 * walkOnly + 0.12 * ctrl.jogBlend + 0.16 * ctrl.sprintBlend);
      // Inércia longitudinal real: acelerar inclina para a frente, travar inclina para trás!
      const accelPitch = clamp(localFwdAcc * 0.018, -0.14, 0.14);
      targetPitch = gaitPitch + accelPitch;

      // Inclinação centrífuga em curva (física orgânica banking!)
      const speedNorm = clamp(ctrl.speed / 5.5, 0, 1.25);
      const bankFromTurn = -ctrl.turnRate * speedNorm * 0.048;
      const bankFromLat = -localLatAcc * 0.0085;
      targetRoll = clamp(bankFromTurn + bankFromLat, -0.26, 0.26);

      // Torso antecipa/acompanha curvas (lag orgânico entre anca e ombros!)
      targetTwist = clamp(yawDiffToWish * 0.42 + ctrl.turnRate * 0.065, -0.45, 0.45);
      targetFlare = ctrl.stopTimer > 0 ? 0.16 : 0;
    } else if (ctrl.idleSeconds >= 300) {
      // Easter egg: 5 minutos parado -> abanar membros dormentes
      targetRoll = Math.sin(t * 12) * 0.10;
      targetTwist = Math.cos(t * 9) * 0.12;
    } else {
      // Idle vivo urbano: peso oscila devagar entre os pés, sem ficar estátua!
      targetPitch = ctrl.crouching ? 0.18 : (ctrl.stopTimer > 0 ? -0.07 : Math.sin(t * 1.15) * 0.016);
      targetRoll = Math.sin(t * 0.78) * 0.028;
      targetTwist = Math.sin(t * 0.52 + 0.7) * 0.045;
    }

    if (ctrl.crouching) targetPelvisDrop -= 0.24;
    if (ctrl.landTimer > 0) targetPelvisDrop -= 0.095 * Math.sin((ctrl.landTimer / 0.28) * Math.PI);

    stepSpring(ctrl.pitchS, targetPitch, 56, 10.6, safeDt);
    stepSpring(ctrl.rollS, targetRoll, 48, 9.6, safeDt);
    stepSpring(ctrl.twistS, targetTwist, 52, 9.8, safeDt);
    stepSpring(ctrl.pelvisDropS, targetPelvisDrop, 72, 11.8, safeDt);
    stepSpring(ctrl.balanceFlareS, targetFlare, 44, 9.2, safeDt);

    // ---------- RESPIRAÇÃO, HIP SWAY (urbano SWAGGER) & CONTRA-ROTAÇÃO ----------
    const breathFreq = 2.05 + ctrl.exhaustion * 2.85 + ctrl.sprintBlend * 1.6;
    const breathAmp = 1.0 + ctrl.exhaustion * 1.35 + ctrl.sprintBlend * 0.55;
    const breath = Math.sin(t * breathFreq) * breathAmp;

    const strideSin = Math.sin(ctrl.gaitPhase);
    const strideCos = Math.cos(ctrl.gaitPhase);
    const strideAbs = Math.abs(strideSin); // 2 picos por ciclo completo (a cada passada!)
    const walkSwag = clamp(1 - ctrl.sprintBlend * 0.45, 0.55, 1.0) * ctrl.moveBlend;
    const idleWeight = clamp(1 - ctrl.walkWeight, 0, 1);

    // Ancas (Pelvis): balanço lateral + torção da passada + queda vertical a cada apoio do pé!
    const hipRoll = ctrl.moveBlend > 0.05
      ? (strideSin * 0.088 * walkSwag + ctrl.rollS.v * 0.22)
      : (Math.sin(t * 0.78) * 0.036);
    const hipYaw = ctrl.moveBlend > 0.05
      ? (strideCos * (0.105 + ctrl.sprintBlend * 0.045) * ctrl.moveBlend)
      : (Math.sin(t * 0.78 + 0.5) * 0.038);
    const strideBob = ctrl.moveBlend > 0.05
      ? (-Math.abs(strideCos) * (0.024 + ctrl.jogBlend * 0.014 + ctrl.sprintBlend * 0.016) * ctrl.moveBlend)
      : (Math.sin(t * breathFreq) * 0.005);

    // Lunge de combate (combo de socos)
    const lungeK = ctrl.lungeTimer > 0 ? Math.sin((ctrl.lungeTimer / 0.28) * Math.PI) : 0;
    const lungeTwist = ctrl.lungeSide * 0.52 * lungeK;

    // Preencher pacote esquelético completo (lido por applyProceduralRigThree / Babylon!)
    const rp = ctrl.rigPose;
    rp.pelvisY = ctrl.pelvisDropS.v + strideBob;
    rp.pelvisPitch = ctrl.pitchS.v * 0.22 + ctrl.crouchAmt * 0.14;
    rp.pelvisYaw = hipYaw;
    rp.pelvisRoll = hipRoll;

    // Spine (42% da inclinação + contra-rotação suave das ancas + lag de curva)
    rp.spinePitch = ctrl.pitchS.v * 0.44 + ctrl.crouchAmt * 0.26 + breath * 0.016 + lungeK * 0.10;
    rp.spineYaw = -hipYaw * 0.55 + ctrl.twistS.v * 0.42 + lungeTwist * 0.45;
    rp.spineRoll = ctrl.rollS.v * 0.46 - hipRoll * 0.45;

    // Chest (58% da inclinação + contra-rotação dos ombros + shoulder bop clássico + respiração!)
    rp.chestPitch = ctrl.pitchS.v * 0.56 + ctrl.crouchAmt * 0.22 + breath * 0.036 + lungeK * 0.12;
    rp.chestYaw = -hipYaw * 0.75 + ctrl.twistS.v * 0.58 + lungeTwist * 0.65;
    rp.chestRoll = ctrl.rollS.v * 0.54 - hipRoll * 0.35 + strideSin * 0.052 * walkSwag;

    // Neck + Head: compensam inclinação do tronco para manter olhos na rua + olhar procedural!
    const headCounterPitch = -(ctrl.pitchS.v * 0.52 + ctrl.crouchAmt * 0.44);
    rp.neckPitch = headCounterPitch * 0.42 + ctrl.headPitchS.v * 0.38;
    rp.neckYaw = ctrl.headYawS.v * 0.42 - rp.chestYaw * 0.25;
    rp.headPitch = headCounterPitch * 0.58 + ctrl.headPitchS.v * 0.62 - breath * 0.012;
    rp.headYaw = ctrl.headYawS.v * 0.58 - rp.chestYaw * 0.20;
    rp.headRoll = -ctrl.rollS.v * 0.35 + Math.sin(t * 0.78) * 0.022 * idleWeight;

    // Braços & Ombros (caídos naturalmente ao lado do corpo em idle, cotovelos em sprint e reflexo Euphoria!)
    rp.breath = breath;
    rp.shoulderLift = breath * 0.022 + ctrl.exhaustion * 0.025;
    rp.armTuck = idleWeight * 0.34; // Baixa o A-pose de Emmet para braços soltos ao lado dos bolsos!
    rp.elbowBend = idleWeight * 0.22 + ctrl.jogBlend * 0.28 + ctrl.sprintBlend * 0.60 + ctrl.crouchAmt * 0.24;
    rp.sprintArmSwing = strideCos * (ctrl.jogBlend * 0.16 + ctrl.sprintBlend * 0.38);
    rp.balanceFlare = ctrl.balanceFlareS.v;
    rp.lungeAmt = lungeK;
    rp.lungeSide = ctrl.lungeSide;

    // Pernas (agachamento real nos joelhos + absorção de impacto + salto!)
    rp.crouchKnee = ctrl.crouchAmt;
    rp.landKnee = ctrl.landTimer > 0 ? Math.sin((ctrl.landTimer / 0.28) * Math.PI) : 0;
    rp.airBlend = ctrl.airBlend;
    rp.jumpLeg = ctrl.jumpLeg;
    rp.idleWeight = idleWeight;
    rp.walkWeight = ctrl.walkWeight;
    rp.gaitPhase = ctrl.gaitPhase;
    rp.elapsed = t;

    // ---------- POSE DO CONTENTOR EXTERIOR (poseHolder) ----------
    // Se tiver esqueleto completo (Emmet / person_00..19): 85% do movimento vai nos OSSOS reais!
    // Se for malha estática (Denise / Emmet Estático): poseHolder recebe toda a expressão urbano!
    if (hasFullRig) {
      ctrl.bodyPitch = ctrl.pitchS.v * 0.14;
      ctrl.bodyRoll = ctrl.rollS.v * 0.22;
      ctrl.bodyYawOffset = lungeTwist * 0.22;
      ctrl.bodyOffsetY = 0; // Pelvis real já trata do bounce vertical e crouch!
      ctrl.bodyScaleY = 1.0; // NUNCA esmagar malha com esqueleto!
    } else {
      const amp = ctrl.speed > 5.0 ? 1.25 : (ctrl.speed > 2.3 ? 1.0 : 0.72);
      ctrl.bodyPitch = ctrl.pitchS.v * 0.85 + breath * 0.014 * idleWeight;
      ctrl.bodyRoll = ctrl.rollS.v * 0.85 + (ctrl.moveBlend > 0.05 ? strideSin * 0.068 * amp * ctrl.moveBlend : Math.sin(t * 0.78) * 0.024);
      ctrl.bodyYawOffset = ctrl.twistS.v * 0.35 + (ctrl.moveBlend > 0.05 ? strideCos * 0.095 * amp * ctrl.moveBlend : Math.sin(t * 0.55) * 0.03) + lungeTwist * 0.75;
      ctrl.bodyOffsetY = Math.max(0, strideAbs * 0.065 * amp * ctrl.moveBlend) + Math.max(-0.08, ctrl.pelvisDropS.v * 0.25) + breath * 0.008 * idleWeight;
      ctrl.bodyScaleY = 1.0 - ctrl.crouchAmt * 0.22 - rp.landKnee * 0.075 + breath * 0.006 * idleWeight;
    }

    // Velocidade do clip esquelético sincronizada com o chão (mantém passos fluentes ao desacelerar!)
    if (!grounded) {
      ctrl.animSpeed = 0.32;
    } else if (ctrl.walkWeight > 0.03) {
      const baseRate = ctrl.speed > 5.0 ? (ctrl.speed / 2.35) : (ctrl.speed / 2.05);
      ctrl.animSpeed = clamp(baseRate, 0.42, 3.1);
    } else {
      ctrl.animSpeed = 0;
    }

    // ---------- PESO ORGÂNICO DA CÂMARA urbano (MICRO-LAG DE INÉRCIA SEM CLIPPING!) ----------
    // Câmara acompanha arranques/travagens com atraso elástico muito subtil (~0.10–0.22m),
    // dando a sensação imediata de peso física orgânica!
    const tCamLagX = clamp(-ctrl.vx * 0.036, -0.26, 0.26);
    const tCamLagZ = clamp(-ctrl.vz * 0.036, -0.26, 0.26);
    const tCamLagY = clamp(strideBob * 0.55 + ctrl.pelvisDropS.v * 0.35, -0.14, 0.08);
    ctrl.camTargetOffX = stepSpring(ctrl.camLagX, tCamLagX, 42, 11.5, safeDt);
    ctrl.camTargetOffZ = stepSpring(ctrl.camLagZ, tCamLagZ, 42, 11.5, safeDt);
    ctrl.camTargetOffY = stepSpring(ctrl.camLagY, tCamLagY, 55, 12.0, safeDt);
    const wantExtraDist = ctrl.sprintBlend * 0.42 + (ctrl.mode === "skid" ? 0.16 : 0);
    ctrl.camDistExtra += (wantExtraDist - ctrl.camDistExtra) * (1 - Math.exp(-4.5 * safeDt));

    // Auto-follow suave da câmara urbano quando o jogador curva lateralmente sem mexer o rato
    ctrl.camAutoYawDelta = 0;
    if (hasInput && !mouseActive && Math.abs(inR) > 0.1 && inF >= 0 && ctrl.speed > 1.2) {
      ctrl.camAutoYawDelta = -inR * safeDt * 0.72;
    }

    return {
      dx: ctrl.vx * safeDt,
      dz: ctrl.vz * safeDt,
      jumpImpulse,
      stamina,
      moving: ctrl.speed > 0.12 || ctrl.walkWeight > 0.04,
      sprinting: wantSprint,
      mode: ctrl.mode
    };
  }

  // ============================================================================
  // CAMADA ESQUELÉTICA PROCEDURAL — THREE.JS (Sandbox + Versão A)
  // ============================================================================
  const BONE_MAP = {
    "pelvis": "pelvis",
    "spine": "spine",
    "chest": "chest",
    "neck": "neck",
    "head": "head",
    "claviclel": "clavicleL",
    "clavicler": "clavicleR",
    "upperarml": "upperArmL",
    "upperarmr": "upperArmR",
    "forearml": "forearmL",
    "forearmr": "forearmR",
    "handl": "handL",
    "handr": "handR",
    "thighl": "thighL",
    "thighr": "thighR",
    "shinl": "shinL",
    "shinr": "shinR",
    "footl": "footL",
    "footr": "footR"
  };

  function normalizeBoneName(raw) {
    // Suporta Babylon ("upper_arm.L_42") E Three.js r128 GLTFLoader ("upper_armL") sem distinção!
    return (raw || "")
      .toLowerCase()
      .replace(/_\d+$/, "")
      .replace(/[^a-z]/g, "");
  }

  function captureRigThree(rootObj, facingOffset = 0, isSingleClip = true) {
    const bones = {};
    const all = [];
    if (rootObj && rootObj.traverse) {
      rootObj.traverse(ch => {
        if (!ch || (!ch.isBone && ch.type !== "Bone")) return;
        const key = BONE_MAP[normalizeBoneName(ch.name)];
        const entry = {
          node: ch,
          key: key || null,
          restQ: ch.quaternion.clone(),
          restP: ch.position.clone()
        };
        all.push(entry);
        if (key && !bones[key]) bones[key] = entry;
      });
    }
    return {
      hasBones: !!(bones.pelvis && bones.spine && bones.chest),
      isSingleClip: !!isSingleClip,
      frontSign: Math.abs(facingOffset) > 1.5 ? -1 : 1,
      bones,
      all
    };
  }

  function resetRigThree(rig) {
    if (!rig || !rig.hasBones) return;
    for (let i = 0; i < rig.all.length; i++) {
      const b = rig.all[i];
      b.node.quaternion.copy(b.restQ);
      b.node.position.copy(b.restP);
    }
  }

  let _tEuler = null;
  let _tQuat = null;
  function mulEulerThree(node, rx, ry, rz, THREE) {
    if (!node) return;
    if (!_tEuler) { _tEuler = new THREE.Euler(0, 0, 0, "YXZ"); _tQuat = new THREE.Quaternion(); }
    _tEuler.set(rx, ry, rz, "YXZ");
    _tQuat.setFromEuler(_tEuler);
    node.quaternion.multiply(_tQuat);
  }

  function applyProceduralRigThree(rig, ctrl, THREE) {
    if (!rig || !rig.hasBones || !ctrl || !THREE) return;
    const rp = ctrl.rigPose;
    const b = rig.bones;
    const fs = rig.frontSign; // +1 para Emmet (+Z), -1 para person_00..19 (-Z)

    // 1. Para modelos de 1 clip (Emmet): mistura suave entre pose de pé relaxada e o ciclo de andar!
    //    Elimina 100% o congelamento a meio do passo ao parar!
    if (rig.isSingleClip) {
      const w = clamp(rp.walkWeight, 0, 1);
      for (let i = 0; i < rig.all.length; i++) {
        const entry = rig.all[i];
        if (w <= 0.001) {
          entry.node.quaternion.copy(entry.restQ);
        } else if (w < 0.999) {
          // slerp(restQ -> animatedQ, w)
          const animQ = entry.node.quaternion.clone();
          entry.node.quaternion.copy(entry.restQ).slerp(animQ, w);
        }
      }
    }

    // 2. PELVIS — centro de gravidade vivo (bounce das passadas, hip sway clássico, crouch, aterragem!)
    if (b.pelvis) {
      b.pelvis.node.position.y = b.pelvis.restP.y + rp.pelvisY;
      mulEulerThree(b.pelvis.node, rp.pelvisPitch * fs, rp.pelvisYaw, rp.pelvisRoll * fs, THREE);
    }

    // 3. SPINE + CHEST — contra-rotação dos ombros, lag de curva, respiração e postura por andamento!
    if (b.spine) {
      mulEulerThree(b.spine.node, rp.spinePitch * fs, rp.spineYaw, rp.spineRoll * fs, THREE);
    }
    if (b.chest) {
      mulEulerThree(b.chest.node, rp.chestPitch * fs, rp.chestYaw, rp.chestRoll * fs, THREE);
    }

    // 4. NECK + HEAD — olhar procedural urbano (antecipa curvas, segue câmara, olha a rua em idle!)
    if (b.neck) {
      mulEulerThree(b.neck.node, rp.neckPitch * fs, rp.neckYaw, 0, THREE);
    }
    if (b.head) {
      mulEulerThree(b.head.node, rp.headPitch * fs, rp.headYaw, rp.headRoll * fs, THREE);
    }

    // 5. OMBROS & BRAÇOS — respiração, relaxamento em idle, cotovelos em sprint e reflexo de equilíbrio!
    if (b.clavicleL) mulEulerThree(b.clavicleL.node, 0, 0, rp.shoulderLift, THREE);
    if (b.clavicleR) mulEulerThree(b.clavicleR.node, 0, 0, -rp.shoulderLift, THREE);

    if (rig.isSingleClip) {
      // Emmet (eixos verificados: rx=-0.28, rz=+0.34 baixa braço L ao lado do casaco; forearm -X dobra cotovelo!)
      const flare = rp.balanceFlare * 0.30;
      const tuck = rp.armTuck - flare;
      const idleArmPitch = -rp.idleWeight * 0.28;
      const idleAsymL = rp.idleWeight * 0.06 * Math.sin(rp.elapsed * 0.9);
      const idleAsymR = rp.idleWeight * 0.06 * Math.cos(rp.elapsed * 0.85);
      const punchL = rp.lungeSide < 0 ? rp.lungeAmt : 0;
      const punchR = rp.lungeSide > 0 ? rp.lungeAmt : 0;

      if (b.upperArmL) {
        mulEulerThree(
          b.upperArmL.node,
          idleArmPitch - rp.sprintArmSwing - punchL * 0.85 - rp.airBlend * 0.35 + idleAsymL,
          0,
          tuck - punchL * 0.15,
          THREE
        );
      }
      if (b.upperArmR) {
        mulEulerThree(
          b.upperArmR.node,
          idleArmPitch + rp.sprintArmSwing - punchR * 0.85 - rp.airBlend * 0.35 + idleAsymR,
          0,
          -tuck + punchR * 0.15,
          THREE
        );
      }
      if (b.forearmL) {
        const ebL = rp.elbowBend + (rp.idleWeight * 0.04) + rp.balanceFlare * 0.28 + Math.max(0, rp.sprintArmSwing) * 0.45;
        mulEulerThree(b.forearmL.node, -ebL * (1 - punchL * 0.6), 0, 0, THREE);
      }
      if (b.forearmR) {
        const ebR = rp.elbowBend + (rp.idleWeight * 0.10) + rp.balanceFlare * 0.28 + Math.max(0, -rp.sprintArmSwing) * 0.45;
        mulEulerThree(b.forearmR.node, -ebR * (1 - punchR * 0.6), 0, 0, THREE);
      }

      // 6. PERNAS — agachamento real, absorção de aterragem, salto escalonado e postura relaxada em idle!
      const idleSoftL = rp.idleWeight * 0.07;
      const idleSoftR = rp.idleWeight * 0.03;
      const airThighL = rp.airBlend * (rp.jumpLeg > 0 ? 0.52 : -0.18);
      const airThighR = rp.airBlend * (rp.jumpLeg > 0 ? -0.18 : 0.52);
      const airShinL = rp.airBlend * (rp.jumpLeg > 0 ? 0.68 : 0.46);
      const airShinR = rp.airBlend * (rp.jumpLeg > 0 ? 0.46 : 0.68);
      const crouchThigh = rp.crouchKnee * 0.56 + rp.landKnee * 0.36;
      const crouchShin = rp.crouchKnee * 0.96 + rp.landKnee * 0.62;

      if (b.thighL) mulEulerThree(b.thighL.node, -(crouchThigh + airThighL + idleSoftL) * fs, 0, 0, THREE);
      if (b.thighR) mulEulerThree(b.thighR.node, -(crouchThigh + airThighR + idleSoftR) * fs, 0, 0, THREE);
      if (b.shinL) mulEulerThree(b.shinL.node, (crouchShin + airShinL + idleSoftL * 1.4) * fs, 0, 0, THREE);
      if (b.shinR) mulEulerThree(b.shinR.node, (crouchShin + airShinR + idleSoftR * 1.4) * fs, 0, 0, THREE);
    } else {
      // person_00..19 (11 clips completos): adiciona reflexo subtil de equilíbrio nos braços em travagens/saltos!
      const flare = rp.balanceFlare * 0.24;
      if (flare > 0.01) {
        if (b.upperArmL) mulEulerThree(b.upperArmL.node, 0, 0, flare, THREE);
        if (b.upperArmR) mulEulerThree(b.upperArmR.node, 0, 0, -flare, THREE);
      }
    }
  }

  // ============================================================================
  // CAMADA ESQUELÉTICA PROCEDURAL — BABYLON.JS (Versão B)
  // ============================================================================
  // Pose de repouso limpa (pés juntos, pernas direitas) de emmet_andar.glb — evita que o Babylon
  // herde o frame 0 a meio do passo quando carrega o AssetContainer!
  const EMMET_BIND_QUATS = {
    pelvis:    [0, 0, 0, 1],
    spine:     [0, 0, 0, 1],
    chest:     [0, 0, 0, 1],
    neck:      [0.021, 0, 0, 0.9998],
    head:      [-0.021, 0, 0, 0.9998],
    clavicleL: [-0.625, -0.419, -0.419, 0.508],
    upperArmL: [-0.434, -0.334, 0.126, 0.827],
    forearmL:  [-0.042, -0.006, -0.018, 0.999],
    handL:     [-0.003, -0.041, 0.041, 0.998],
    clavicleR: [-0.624, 0.420, 0.420, 0.507],
    upperArmR: [-0.433, 0.335, -0.126, 0.827],
    forearmR:  [-0.042, 0.006, 0.018, 0.999],
    handR:     [-0.003, 0.041, -0.041, 0.998],
    thighL:    [0.9996, 0.018, 0.018, 0.009],
    shinL:     [0.021, 0.002, -0.001, 0.9998],
    footL:     [-0.547, -0.028, 0.006, 0.837],
    thighR:    [0.9996, -0.018, -0.018, 0.009],
    shinR:     [0.021, -0.002, 0.001, 0.9998],
    footR:     [-0.547, 0.028, -0.006, 0.837]
  };

  function captureRigBabylon(rootNode, facingOffset = 0, isSingleClip = true, BABYLON) {
    const bones = {};
    const all = [];
    if (rootNode && rootNode.getChildTransformNodes) {
      const nodes = rootNode.getChildTransformNodes(false);
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const key = BONE_MAP[normalizeBoneName(n.name)];
        if (!key) continue;
        if (!n.rotationQuaternion) {
          n.rotationQuaternion = BABYLON.Quaternion.FromEulerAngles(n.rotation.x, n.rotation.y, n.rotation.z);
        }
        const bindArr = (isSingleClip && EMMET_BIND_QUATS[key]) ? EMMET_BIND_QUATS[key] : null;
        const restQ = bindArr
          ? new BABYLON.Quaternion(bindArr[0], bindArr[1], bindArr[2], bindArr[3]).normalize()
          : n.rotationQuaternion.clone();
        const entry = {
          node: n,
          key,
          restQ,
          restP: n.position.clone()
        };
        all.push(entry);
        if (!bones[key]) bones[key] = entry;
      }
    }
    return {
      hasBones: !!(bones.pelvis && bones.spine && bones.chest),
      isSingleClip: !!isSingleClip,
      frontSign: Math.abs(facingOffset) > 1.5 ? -1 : 1,
      bones,
      all
    };
  }

  function resetRigBabylon(rig) {
    if (!rig || !rig.hasBones) return;
    for (let i = 0; i < rig.all.length; i++) {
      const b = rig.all[i];
      if (b.node.rotationQuaternion) b.node.rotationQuaternion.copyFrom(b.restQ);
      b.node.position.copyFrom(b.restP);
    }
  }

  function mulEulerBabylon(node, rx, ry, rz, BABYLON) {
    if (!node || !node.rotationQuaternion) return;
    // RotationYawPitchRoll(yaw=Y, pitch=X, roll=Z) coincide com Euler "YXZ"!
    const dq = BABYLON.Quaternion.RotationYawPitchRoll(ry, rx, rz);
    node.rotationQuaternion.multiplyInPlace(dq);
  }

  function applyProceduralRigBabylon(rig, ctrl, BABYLON) {
    if (!rig || !rig.hasBones || !ctrl || !BABYLON) return;
    const rp = ctrl.rigPose;
    const b = rig.bones;
    const fs = rig.frontSign;

    if (rig.isSingleClip) {
      const w = clamp(rp.walkWeight, 0, 1);
      for (let i = 0; i < rig.all.length; i++) {
        const entry = rig.all[i];
        if (!entry.node.rotationQuaternion) continue;
        if (w <= 0.001) {
          entry.node.rotationQuaternion.copyFrom(entry.restQ);
        } else if (w < 0.999) {
          BABYLON.Quaternion.SlerpToRef(entry.restQ, entry.node.rotationQuaternion, w, entry.node.rotationQuaternion);
        }
      }
    }

    if (b.pelvis) {
      b.pelvis.node.position.y = b.pelvis.restP.y + rp.pelvisY;
      mulEulerBabylon(b.pelvis.node, rp.pelvisPitch * fs, rp.pelvisYaw, rp.pelvisRoll * fs, BABYLON);
    }
    if (b.spine) {
      mulEulerBabylon(b.spine.node, rp.spinePitch * fs, rp.spineYaw, rp.spineRoll * fs, BABYLON);
    }
    if (b.chest) {
      mulEulerBabylon(b.chest.node, rp.chestPitch * fs, rp.chestYaw, rp.chestRoll * fs, BABYLON);
    }
    if (b.neck) {
      mulEulerBabylon(b.neck.node, rp.neckPitch * fs, rp.neckYaw, 0, BABYLON);
    }
    if (b.head) {
      mulEulerBabylon(b.head.node, rp.headPitch * fs, rp.headYaw, rp.headRoll * fs, BABYLON);
    }

    if (b.clavicleL) mulEulerBabylon(b.clavicleL.node, 0, 0, rp.shoulderLift, BABYLON);
    if (b.clavicleR) mulEulerBabylon(b.clavicleR.node, 0, 0, -rp.shoulderLift, BABYLON);

    if (rig.isSingleClip) {
      const flare = rp.balanceFlare * 0.30;
      const tuck = rp.armTuck - flare;
      const idleArmPitch = -rp.idleWeight * 0.28;
      const idleAsymL = rp.idleWeight * 0.06 * Math.sin(rp.elapsed * 0.9);
      const idleAsymR = rp.idleWeight * 0.06 * Math.cos(rp.elapsed * 0.85);
      const punchL = rp.lungeSide < 0 ? rp.lungeAmt : 0;
      const punchR = rp.lungeSide > 0 ? rp.lungeAmt : 0;

      if (b.upperArmL) {
        mulEulerBabylon(b.upperArmL.node, idleArmPitch - rp.sprintArmSwing - punchL * 0.85 - rp.airBlend * 0.35 + idleAsymL, 0, tuck - punchL * 0.15, BABYLON);
      }
      if (b.upperArmR) {
        mulEulerBabylon(b.upperArmR.node, idleArmPitch + rp.sprintArmSwing - punchR * 0.85 - rp.airBlend * 0.35 + idleAsymR, 0, -tuck + punchR * 0.15, BABYLON);
      }
      if (b.forearmL) {
        const ebL = rp.elbowBend + (rp.idleWeight * 0.04) + rp.balanceFlare * 0.28 + Math.max(0, rp.sprintArmSwing) * 0.45;
        mulEulerBabylon(b.forearmL.node, -ebL * (1 - punchL * 0.6), 0, 0, BABYLON);
      }
      if (b.forearmR) {
        const ebR = rp.elbowBend + (rp.idleWeight * 0.10) + rp.balanceFlare * 0.28 + Math.max(0, -rp.sprintArmSwing) * 0.45;
        mulEulerBabylon(b.forearmR.node, -ebR * (1 - punchR * 0.6), 0, 0, BABYLON);
      }

      const idleSoftL = rp.idleWeight * 0.07;
      const idleSoftR = rp.idleWeight * 0.03;
      const airThighL = rp.airBlend * (rp.jumpLeg > 0 ? 0.52 : -0.18);
      const airThighR = rp.airBlend * (rp.jumpLeg > 0 ? -0.18 : 0.52);
      const airShinL = rp.airBlend * (rp.jumpLeg > 0 ? 0.68 : 0.46);
      const airShinR = rp.airBlend * (rp.jumpLeg > 0 ? 0.46 : 0.68);
      const crouchThigh = rp.crouchKnee * 0.56 + rp.landKnee * 0.36;
      const crouchShin = rp.crouchKnee * 0.96 + rp.landKnee * 0.62;

      if (b.thighL) mulEulerBabylon(b.thighL.node, -(crouchThigh + airThighL + idleSoftL) * fs, 0, 0, BABYLON);
      if (b.thighR) mulEulerBabylon(b.thighR.node, -(crouchThigh + airThighR + idleSoftR) * fs, 0, 0, BABYLON);
      if (b.shinL) mulEulerBabylon(b.shinL.node, (crouchShin + airShinL + idleSoftL * 1.4) * fs, 0, 0, BABYLON);
      if (b.shinR) mulEulerBabylon(b.shinR.node, (crouchShin + airShinR + idleSoftR * 1.4) * fs, 0, 0, BABYLON);
    }
  }

  // ============================================================================
  // SISTEMA DE ENTRADA / CONDUÇÃO / SAÍDA DE VEÍCULOS COM RESPEITO ESPACIAL
  // Mantém a personagem visível dentro/em cima do veículo, verifica obstáculos
  // de ambos os lados antes de entrar/sair e evita atravessar paredes ou carros.
  // ============================================================================
  const VEHICLE_SEAT_SPECS = {
    car: {
      kind: "car",
      seatX: 0.36, seatY: 0.02, seatZ: -0.06,
      doorX: 1.48, doorY: 0.0,  doorZ: -0.06,
      enterDur: 0.82, exitDur: 0.58,
      leanMult: 0.06, mountTilt: 0.03
    },
    mota: {
      kind: "mota",
      seatX: 0.0,  seatY: 0.08, seatZ: -0.22,
      doorX: 0.92, doorY: 0.0,  doorZ: -0.18,
      enterDur: 0.78, exitDur: 0.56,
      leanMult: 0.24, mountTilt: 0.16
    },
    bicicleta: {
      kind: "bicicleta",
      seatX: 0.0,  seatY: 0.14, seatZ: -0.22,
      doorX: 0.84, doorY: 0.0,  doorZ: -0.18,
      enterDur: 0.74, exitDur: 0.52,
      leanMult: 0.20, mountTilt: 0.14
    },
    trotinete: {
      kind: "trotinete",
      seatX: 0.0,  seatY: 0.16, seatZ: -0.16,
      doorX: 0.68, doorY: 0.0,  doorZ: -0.16,
      enterDur: 0.56, exitDur: 0.44,
      leanMult: 0.16, mountTilt: 0.08
    }
  };

  function getVehicleSeatSpec(kind) {
    if (kind === "mota") return VEHICLE_SEAT_SPECS.mota;
    if (kind === "bicicleta") return VEHICLE_SEAT_SPECS.bicicleta;
    if (kind === "trotinete") return VEHICLE_SEAT_SPECS.trotinete;
    return VEHICLE_SEAT_SPECS.car;
  }

  function vehicleLocalToWorld(v, lx, ly, lz) {
    const c = Math.cos(v.yaw), s = Math.sin(v.yaw);
    return {
      x: v.pos.x + c * lx + s * lz,
      y: v.pos.y + ly,
      z: v.pos.z - s * lx + c * lz
    };
  }

  function pickClearVehicleSide(v, playerPos, isSpotClearFn, isExit = false) {
    const spec = getVehicleSeatSpec(v.kind);
    const pad = isExit ? 0.28 : 0.08;
    const leftPt = vehicleLocalToWorld(v, (spec.doorX + pad), 0, spec.doorZ);
    const rightPt = vehicleLocalToWorld(v, -(spec.doorX + pad), 0, spec.doorZ);
    const leftOk = !isSpotClearFn || isSpotClearFn(leftPt.x, leftPt.z, v);
    const rightOk = !isSpotClearFn || isSpotClearFn(rightPt.x, rightPt.z, v);

    if (!leftOk && !rightOk) return { ok: false, side: 1, doorWorld: leftPt };
    if (isExit) return leftOk ? { ok: true, side: 1, doorWorld: leftPt } : { ok: true, side: -1, doorWorld: rightPt };
    if (leftOk && rightOk && playerPos) {
      const dL = Math.hypot(playerPos.x - leftPt.x, playerPos.z - leftPt.z);
      const dR = Math.hypot(playerPos.x - rightPt.x, playerPos.z - rightPt.z);
      if (dR + 0.35 < dL) return { ok: true, side: -1, doorWorld: rightPt };
      return { ok: true, side: 1, doorWorld: leftPt };
    }
    return leftOk ? { ok: true, side: 1, doorWorld: leftPt } : { ok: true, side: -1, doorWorld: rightPt };
  }

  function smoothstep01(t) {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function computeVehicleMountPose(vState) {
    const spec = getVehicleSeatSpec(vState.kind);
    const kind = spec.kind;
    const side = (vState.side === -1) ? -1 : 1;
    const steer = clamp(vState.steer || 0, -1, 1);
    const speed = vState.speed || 0;
    const pedalPhase = vState.pedalPhase || 0;

    let u = 1, isEntering = false, isExiting = false;
    if (vState.phase === "entering") { u = clamp(vState.t || 0, 0, 1); isEntering = true; }
    else if (vState.phase === "exiting") { u = 1 - clamp(vState.t || 0, 0, 1); isExiting = true; }

    const grabP = smoothstep01(u / 0.32);
    const moveP = (kind === "mota" || kind === "bicicleta")
      ? smoothstep01((u - 0.34) / 0.48)
      : smoothstep01((u - 0.28) / 0.54);
    const seatP = smoothstep01((u - 0.44) / 0.50);
    const legSwing = Math.sin(clamp((u - 0.26) / 0.54, 0, 1) * Math.PI);
    const doorDuck = (kind === "car") ? Math.sin(clamp((u - 0.16) / 0.66, 0, 1) * Math.PI) : 0;

    const entryX = spec.doorX * side;
    const localX = entryX + (spec.seatX - entryX) * moveP;
    const localZ = spec.doorZ + (spec.seatZ - spec.doorZ) * moveP;
    const arcLift = (kind === "car") ? 0 : (kind === "trotinete" ? legSwing * 0.14 : legSwing * 0.18);
    const localY = spec.doorY + (spec.seatY - spec.doorY) * moveP + arcLift;
    const localYaw = -Math.PI * 0.5 * side * (1 - smoothstep01((u - 0.24) / 0.56));
    const mountRoll = (isEntering || isExiting) ? Math.sin(clamp(u, 0, 1) * Math.PI) * spec.mountTilt * side : 0;
    const seatedAmt = seatP;
    const leanRoll = (vState.phase === "driving") ? (-steer * Math.min(1, Math.abs(speed) / 10) * spec.leanMult) : 0;

    return {
      spec, kind, side, u, grabP, moveP, seatedAmt, legSwing, doorDuck,
      localX, localY, localZ, localYaw, mountRoll, leanRoll, steer, speed, pedalPhase
    };
  }

  function applyVehiclePoseCommon(rig, vState, mulFn, apiObj, isBabylon) {
    if (!rig || !rig.hasBones || !vState) return;
    const m = computeVehicleMountPose(vState);
    const b = rig.bones;
    const fs = rig.frontSign;
    const isSingle = rig.isSingleClip;
    const side = m.side;

    for (let i = 0; i < rig.all.length; i++) {
      const entry = rig.all[i];
      if (isBabylon) {
        if (entry.node.rotationQuaternion) entry.node.rotationQuaternion.copyFrom(entry.restQ);
        entry.node.position.copyFrom(entry.restP);
      } else {
        entry.node.quaternion.copy(entry.restQ);
        entry.node.position.copy(entry.restP);
      }
    }

    const s = m.seatedAmt;
    const kind = m.kind;
    const steer = m.steer;

    if (b.pelvis) {
      let dropY = 0;
      if (kind === "car") dropY = -0.38 * Math.max(s, m.doorDuck * 0.72);
      else if (kind === "mota") dropY = -0.22 * s + m.legSwing * 0.06;
      else if (kind === "bicicleta") dropY = -0.16 * s + m.legSwing * 0.06;
      else dropY = -0.04 * s;
      b.pelvis.node.position.y = b.pelvis.restP.y + dropY;
      const pelPitch = (kind === "car" ? -0.08 : (kind === "mota" ? 0.16 : (kind === "bicicleta" ? 0.14 : 0.05))) * s;
      mulFn(b.pelvis.node, pelPitch * fs, 0, m.leanRoll * 0.55 * fs, apiObj);
    }

    const trunkPitch = (kind === "car")
      ? (-0.06 * s + m.doorDuck * 0.44)
      : (kind === "mota" ? 0.28 * s : (kind === "bicicleta" ? 0.24 * s : 0.10 * s));
    if (b.spine) mulFn(b.spine.node, trunkPitch * 0.55 * fs, steer * 0.08 * s, m.leanRoll * 0.45 * fs, apiObj);
    if (b.chest) mulFn(b.chest.node, trunkPitch * 0.50 * fs, steer * 0.12 * s, m.leanRoll * 0.35 * fs, apiObj);

    const headYaw = steer * 0.28 * s;
    const headPitch = -trunkPitch * 0.45 - m.doorDuck * 0.18;
    if (b.neck) mulFn(b.neck.node, headPitch * 0.45 * fs, headYaw * 0.45, 0, apiObj);
    if (b.head) mulFn(b.head.node, headPitch * 0.55 * fs, headYaw * 0.55, -m.leanRoll * 0.3 * fs, apiObj);

    const armSign = isSingle ? -1 : -fs;
    const grabL = side > 0 ? m.grabP : 0;
    const grabR = side < 0 ? m.grabP : 0;
    const reachL = (kind === "car")
      ? Math.max(grabL * 0.85, s * 1.05)
      : (kind === "trotinete" ? Math.max(grabL * 0.72, s * 0.88) : Math.max(grabL * 0.92, s * 1.08));
    const reachR = (kind === "car")
      ? Math.max(grabR * 0.85, s * 1.05)
      : (kind === "trotinete" ? Math.max(grabR * 0.72, s * 0.88) : Math.max(grabR * 0.92, s * 1.08));
    const steerArmL = steer * 0.22 * s;
    const steerArmR = -steer * 0.22 * s;
    const armSpread = (kind === "car") ? 0.16 : (kind === "trotinete" ? 0.12 : 0.22);
    const elbowCar = (kind === "car") ? 0.72 : (kind === "trotinete" ? 0.48 : 0.54);

    if (b.upperArmL) mulFn(b.upperArmL.node, armSign * (reachL + steerArmL), 0, (isSingle ? 0.22 - armSpread * s : armSpread * s), apiObj);
    if (b.upperArmR) mulFn(b.upperArmR.node, armSign * (reachR + steerArmR), 0, (isSingle ? -0.22 + armSpread * s : -armSpread * s), apiObj);
    if (b.forearmL) mulFn(b.forearmL.node, -(elbowCar * Math.max(grabL * 0.55, s)), 0, 0, apiObj);
    if (b.forearmR) mulFn(b.forearmR.node, -(elbowCar * Math.max(grabR * 0.55, s)), 0, 0, apiObj);

    const swingL = side < 0 ? m.legSwing : 0;
    const swingR = side > 0 ? m.legSwing : 0;
    let thighL = 0, thighR = 0, shinL = 0, shinR = 0, thighSpreadL = 0, thighSpreadR = 0;

    if (kind === "car") {
      thighL = 1.32 * s + swingL * 0.52 + swingR * 0.22;
      thighR = 1.32 * s + swingR * 0.52 + swingL * 0.22;
      shinL = 1.28 * s; shinR = 1.22 * s;
      thighSpreadL = 0.08 * s; thighSpreadR = -0.08 * s;
    } else if (kind === "mota") {
      thighL = 0.82 * s + swingL * 1.05;
      thighR = 0.82 * s + swingR * 1.05;
      shinL = 0.96 * s + swingL * 0.48;
      shinR = 0.96 * s + swingR * 0.48;
      thighSpreadL = 0.26 * s + swingL * 0.72;
      thighSpreadR = -0.26 * s - swingR * 0.72;
    } else if (kind === "bicicleta") {
      const pedAmt = (vState.phase === "driving") ? Math.min(1, Math.abs(m.speed) / 2.2) : 0;
      const pedL = Math.sin(m.pedalPhase) * 0.42 * pedAmt;
      const pedR = Math.sin(m.pedalPhase + Math.PI) * 0.42 * pedAmt;
      thighL = 0.72 * s + pedL + swingL * 1.02;
      thighR = 0.72 * s + pedR + swingR * 1.02;
      shinL = 0.82 * s - pedL * 0.85 + swingL * 0.45;
      shinR = 0.82 * s - pedR * 0.85 + swingR * 0.45;
      thighSpreadL = 0.18 * s + swingL * 0.68;
      thighSpreadR = -0.18 * s - swingR * 0.68;
    } else {
      thighL = 0.16 * s + swingL * 0.48;
      thighR = 0.22 * s + swingR * 0.48;
      shinL = 0.24 * s + swingL * 0.35;
      shinR = 0.30 * s + swingR * 0.35;
    }

    if (b.thighL) mulFn(b.thighL.node, -thighL * fs, 0, thighSpreadL, apiObj);
    if (b.thighR) mulFn(b.thighR.node, -thighR * fs, 0, thighSpreadR, apiObj);
    if (b.shinL) mulFn(b.shinL.node, shinL * fs, 0, 0, apiObj);
    if (b.shinR) mulFn(b.shinR.node, shinR * fs, 0, 0, apiObj);
  }

  function applyVehiclePoseThree(rig, vState, THREE) {
    applyVehiclePoseCommon(rig, vState, mulEulerThree, THREE, false);
  }

  function applyVehiclePoseBabylon(rig, vState, BABYLON) {
    applyVehiclePoseCommon(rig, vState, mulEulerBabylon, BABYLON, true);
  }

  return {
    createController,
    toggleCrouch,
    triggerMeleeLunge,
    step,
    wrapAngle,
    captureRigThree,
    resetRigThree,
    applyProceduralRigThree,
    captureRigBabylon,
    resetRigBabylon,
    applyProceduralRigBabylon,
    getVehicleSeatSpec,
    vehicleLocalToWorld,
    pickClearVehicleSide,
    computeVehicleMountPose,
    applyVehiclePoseThree,
    applyVehiclePoseBabylon
  };
})();
