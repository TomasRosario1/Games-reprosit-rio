/* ============================================================================
   ÁLBUM EXPERIMENTAL — FÍSICA DE CONES, PILARETES E POSTES DESTRUTÍVEIS
   - Objetos leves (cones, pilaretes, caixotes, placas): derrubáveis com
     impulso real 3D, salto, rotação, ressalto no chão e deslizamento!
   - Postes (candeeiros de iluminação & semáforos): destruição PROGRESSIVA
     e POR PARTES:
       Estágio 0: Intacto (luz estável)
       Estágio 1: Empenado/inclinado + faíscas + lâmpada a piscar (toque leve)
       Estágio 2: Cabeça/lanterna ou caixa de semáforo parte-se e cai como peça
                  3D independente + luz apaga + fuste muito dobrado (toque médio)
       Estágio 3: Colapso total por partes — coto metálico partido fica preso no
                  chão com faíscas elétricas, fuste inferior e fuste superior/braço
                  (e lanterna se ainda ligada) soltam-se em 3 peças 3D independentes!
   ============================================================================ */
window.DestructibleProps = (() => {
  const GRAVITY = 18.5;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function createSystem(THREE, parentScene, getGroundY, fx) {
    const propsGroup = new THREE.Group();
    propsGroup.name = "ExteriorDestructibleProps";
    parentScene.add(propsGroup);
    const scene = propsGroup;
    const groundFn = typeof getGroundY === "function" ? getGroundY : () => 0;
    const knockables = [];
    const poles = [];
    const debris = [];
    const sparks = [];
    const MAX_DEBRIS = 48;
    const MAX_SPARKS = 90;

    // Geometria e materiais partilhados para faíscas elétricas e cotos rasgados
    const sparkGeo = new THREE.BoxGeometry(0.055, 0.055, 0.24);
    const sparkMatGold = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    const sparkMatCyan = new THREE.MeshBasicMaterial({ color: 0x93e5ff });
    const tornMetalMat = new THREE.MeshStandardMaterial({ color: 0x3b404a, roughness: 0.45, metalness: 0.85 });
    const darkBulbMat = new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.55, metalness: 0.25 });

    function burstSparks(x, y, z, count = 14) {
      for (let i = 0; i < count; i++) {
        if (sparks.length >= MAX_SPARKS) {
          const old = sparks.shift();
          scene.remove(old.mesh);
        }
        const m = new THREE.Mesh(sparkGeo, i % 3 === 0 ? sparkMatCyan : sparkMatGold);
        m.position.set(x, y, z);
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.2 + Math.random() * 7.8;
        const vx = Math.cos(ang) * spd;
        const vy = 1.6 + Math.random() * 5.6;
        const vz = Math.sin(ang) * spd;
        m.lookAt(x + vx, y + vy, z + vz);
        scene.add(m);
        sparks.push({ mesh: m, vx, vy, vz, life: 0, maxLife: 0.28 + Math.random() * 0.42 });
      }
    }

    // Destaca uma peça filha de um poste para o mundo como corpo rígido independente 3D!
    function detachToWorldDebris(obj, vx, vy, vz, avx, avy, avz, restOffsetY = 0.14, hitRadius = 0.45, ownerPole = null) {
      if (!obj || !obj.parent) return null;
      obj.updateMatrixWorld(true);
      const worldPos = new THREE.Vector3();
      const worldQuat = new THREE.Quaternion();
      const worldScale = new THREE.Vector3();
      obj.matrixWorld.decompose(worldPos, worldQuat, worldScale);

      obj.parent.remove(obj);
      obj.position.copy(worldPos);
      obj.quaternion.copy(worldQuat);
      obj.scale.copy(worldScale);
      scene.add(obj);

      if (debris.length >= MAX_DEBRIS) {
        const oldest = debris.shift();
        if (oldest && oldest.mesh && oldest.mesh.parent) oldest.mesh.parent.remove(oldest.mesh);
      }

      const item = {
        mesh: obj,
        ownerPole,
        vx, vy, vz,
        avx, avy, avz,
        restOffsetY,
        hitRadius,
        sleeping: false,
        bounces: 0,
        age: 0,
        cooldown: 0.25
      };
      debris.push(item);
      return item;
    }

    // Testa colisão entre a OBB de um veículo (ou jogador a pé) e um círculo (x, z, r)
    function hitByVehicle(v, px, pz, pr) {
      if (!v || !v.pos) return null;
      const dx = px - v.pos.x;
      const dz = pz - v.pos.z;
      const maxReach = (v.halfL || 2.1) + (v.halfW || 0.95) + pr + 0.4;
      if (dx * dx + dz * dz > maxReach * maxReach) return null;

      const sY = Math.sin(v.yaw || 0);
      const cY = Math.cos(v.yaw || 0);
      // Coordenadas locais do objeto no referencial do carro (+Z = frente, +X = esquerda)
      const locZ = dx * sY + dz * cY;
      const locX = dx * cY - dz * sY;
      const hw = (v.halfW || 0.92) + pr;
      const hl = (v.halfL || 2.08) + pr;
      if (Math.abs(locX) > hw || Math.abs(locZ) > hl) return null;

      const vx = v.vx || 0;
      const vz = v.vz || 0;
      const speed = Math.hypot(vx, vz);
      if (speed < 0.45) return null;

      // Direção combinada: velocidade do carro + empurrão para fora do chassis (evita objeto entrar no capô!)
      let outX = dx;
      let outZ = dz;
      const outLen = Math.hypot(outX, outZ) || 1;
      outX /= outLen;
      outZ /= outLen;

      const dirX = (vx / speed) * 0.72 + outX * 0.55;
      const dirZ = (vz / speed) * 0.72 + outZ * 0.55;
      const dLen = Math.hypot(dirX, dirZ) || 1;
      return {
        speed,
        nx: dirX / dLen,
        nz: dirZ / dLen,
        carVx: vx,
        carVz: vz,
        sideSign: locX >= 0 ? 1 : -1
      };
    }

    // ---------- A. REGISTO DE OBJETOS LEVES DERRUBÁVEIS (CONES, PILARETES, CAIXOTES, PLACAS) ----------
    function registerKnockable(mesh, opts = {}) {
      if (!mesh) return null;
      const basePos = mesh.position.clone();
      const item = {
        mesh,
        kind: opts.kind || "cone",
        radius: opts.radius || 0.34,
        height: opts.height || 0.78,
        mass: opts.mass || 0.35,            // cone=0.30, caixote=0.80, pilarete=1.45
        restOffsetY: opts.restOffsetY || 0.16,
        sparkOnHit: !!opts.sparkOnHit,
        knocked: false,
        sleeping: true,
        vx: 0, vy: 0, vz: 0,
        avx: 0, avy: 0, avz: 0,
        bounces: 0,
        cooldown: 0,
        origPos: basePos,
        origQuat: mesh.quaternion.clone()
      };
      knockables.push(item);
      return item;
    }

    // ---------- B. REGISTO E CONSTRUÇÃO DE POSTES DESTRUTÍVEIS PROGRESSIVAMENTE POR PARTES ----------
    function registerProgressivePole(opts) {
      const snapPart = (obj) => obj ? {
        obj,
        parent: obj.parent,
        pos: obj.position.clone(),
        quat: obj.quaternion.clone(),
        scale: obj.scale.clone()
      } : null;
      const pole = {
        root: opts.root,
        x: opts.x,
        y: opts.y ?? groundFn(opts.x, opts.z),
        z: opts.z,
        radius: opts.radius || 0.30,
        height: opts.height || 6.6,
        bendPivot: opts.bendPivot,       // Pivô da base (empena no Estágio 1/2)
        upperPivot: opts.upperPivot,     // Pivô a meia altura (dobra extra + destaca-se no Estágio 3!)
        lowerShaft: opts.lowerShaft,     // Parte inferior do poste (destaca-se no Estágio 3!)
        upperShaft: opts.upperShaft,     // Parte superior + braço (destaca-se no Estágio 3!)
        headGroup: opts.headGroup,       // Lanterna / caixa do semáforo (destaca-se no Estágio 2 ou 3!)
        origParts: [snapPart(opts.lowerShaft), snapPart(opts.upperShaft), snapPart(opts.headGroup)],
        origBulbMats: (opts.bulbMeshes || []).map(m => m ? m.material : null),
        tornCollar: opts.tornCollar || null, // Coto rasgado metálico visível após partir
        lightNodes: opts.lightNodes || [],   // Luzes / halos / feixes / PointLights
        bulbMeshes: opts.bulbMeshes || [],   // Malhas de lâmpada para escurecer ao apagar
        stage: 0,                        // 0=intacto, 1=empenado/pisca, 2=cabeça partida, 3=colapso total
        hp: opts.hp || 100,
        maxHp: opts.hp || 100,
        headDetached: false,
        collapsed: false,
        cooldown: 0,
        damagedAge: 0,
        outOfViewTime: 0,
        // Animação elástica de empeno (Estágios 1 & 2)
        bendAxis: new THREE.Vector3(1, 0, 0),
        bendAngle: 0,
        targetBendAngle: 0,
        upperExtraAngle: 0,
        targetUpperAngle: 0,
        wobbleAmp: 0,
        wobblePhase: 0,
        sparkTimer: 0,
        flickerSeed: Math.random() * 100
      };
      poles.push(pole);
      return pole;
    }

    function setPoleLightsActive(pole, active, intensityScale = 1.0) {
      for (let i = 0; i < pole.lightNodes.length; i++) {
        const ln = pole.lightNodes[i];
        if (!ln) continue;
        ln.visible = !!active;
        if (ln.isLight && ln.userData.baseIntensity !== undefined) {
          ln.intensity = active ? ln.userData.baseIntensity * intensityScale : 0;
        }
      }
      if (!active && pole.bulbMeshes.length) {
        for (let i = 0; i < pole.bulbMeshes.length; i++) {
          if (pole.bulbMeshes[i]) pole.bulbMeshes[i].material = darkBulbMat;
        }
      }
    }

    function detachPoleHead(pole, hit) {
      if (pole.headDetached || !pole.headGroup) return;
      pole.headDetached = true;
      setPoleLightsActive(pole, false, 0);

      const hPos = new THREE.Vector3();
      pole.headGroup.getWorldPosition(hPos);
      burstSparks(hPos.x, hPos.y, hPos.z, 18);

      const spd = clamp(hit.speed * 0.72, 3.5, 16);
      detachToWorldDebris(
        pole.headGroup,
        hit.nx * spd + (Math.random() - 0.5) * 2.4,
        2.4 + clamp(hit.speed * 0.16, 0.5, 4.2),
        hit.nz * spd + (Math.random() - 0.5) * 2.4,
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 9,
        0.20,
        0.38,
        pole
      );
    }

    function collapsePoleFully(pole, hit) {
      if (pole.collapsed) return;
      pole.collapsed = true;
      pole.stage = 3;
      pole.sparkTimer = 2.6; // Curto-circuito no coto partido durante 2.6 segundos!
      if (pole.tornCollar) pole.tornCollar.visible = true;

      // 1. Cabeça / lanterna solta-se (se ainda não caiu no Estágio 2)
      detachPoleHead(pole, hit);

      // 2. Parte superior do poste (+ braço) solta-se como peça independente (voa um pouco mais longe!)
      if (pole.upperShaft) {
        const upPos = new THREE.Vector3();
        pole.upperShaft.getWorldPosition(upPos);
        burstSparks(upPos.x, upPos.y, upPos.z, 12);
        const upSpd = clamp(hit.speed * 0.78, 4.2, 18);
        detachToWorldDebris(
          pole.upperShaft,
          hit.nx * upSpd + (Math.random() - 0.5) * 2.0,
          2.8 + clamp(hit.speed * 0.18, 0.8, 4.8),
          hit.nz * upSpd + (Math.random() - 0.5) * 2.0,
          hit.nz * (4.5 + Math.random() * 3.0),
          (Math.random() - 0.5) * 4.5,
          -hit.nx * (4.5 + Math.random() * 3.0),
          0.16,
          0.55,
          pole
        );
      }

      // 3. Fuste inferior solta-se do coto da base e tomba/rola no sentido do impacto!
      if (pole.lowerShaft) {
        burstSparks(pole.x, pole.y + 0.42, pole.z, 16);
        const lowSpd = clamp(hit.speed * 0.52, 2.8, 12);
        detachToWorldDebris(
          pole.lowerShaft,
          hit.nx * lowSpd,
          1.8 + clamp(hit.speed * 0.12, 0.5, 3.0),
          hit.nz * lowSpd,
          hit.nz * (3.6 + Math.random() * 1.8),
          (Math.random() - 0.5) * 2.2,
          -hit.nx * (3.6 + Math.random() * 1.8),
          0.15,
          0.55,
          pole
        );
      }
    }

    function applyPoleHit(pole, v, hit) {
      if (pole.collapsed || pole.cooldown > 0) return;
      pole.cooldown = 0.42;

      const kmh = hit.speed * 3.6;
      // Eixo de inclinação perpendicular à direção do embate (em Y-up: cross(up, dir) = (dirZ, 0, -dirX))
      pole.bendAxis.set(hit.nz, 0, -hit.nx).normalize();

      // Dano progressivo consoante a velocidade de impacto:
      //  < 24 km/h -> ~36 dmg (Estágio 1: empena e pisca)
      //  24..40 km/h -> ~62 dmg (Estágio 2: lanterna/semáforo parte e cai, poste muito dobrado)
      //  >= 42 km/h -> >= 100 dmg (Estágio 3: colapso imediato nas 3 partes!)
      let dmg = 34;
      if (kmh >= 42) dmg = 105;
      else if (kmh >= 25) dmg = 60;
      else if (kmh >= 12) dmg = 42;
      else dmg = 26;

      pole.hp = Math.max(0, pole.hp - dmg);

      // Resposta física realista no carro (ligeira travagem ao dobrar/partir aço)
      const slowFactor = pole.hp <= 0 ? 0.80 : 0.72;
      if (v.vx !== undefined) {
        v.vx *= slowFactor;
        v.vz *= slowFactor;
        if (v.speed !== undefined) v.speed *= slowFactor;
      }
      if (kmh >= 22 && window.CarPhysicsFX?.applyProgressiveDamage && !v.ai) {
        window.CarPhysicsFX.applyProgressiveDamage(v, hit.speed * 0.42, pole.x, pole.z, -hit.nx, -hit.nz, fx);
      }
      if (window.AudioEngine?.playCollision && !v.ai) {
        window.AudioEngine.playCollision(clamp(hit.speed * 0.055, 0.25, 0.95));
      }

      if (pole.hp <= 15) {
        collapsePoleFully(pole, hit);
      } else if (pole.hp <= 52) {
        // Estágio 2: poste muito inclinado + lanterna/cabeça parte e cai em peça separada!
        pole.stage = Math.max(pole.stage, 2);
        pole.targetBendAngle = clamp(0.62 + (52 - pole.hp) * 0.008, 0.62, 0.86);
        pole.targetUpperAngle = 0.26;
        pole.wobbleAmp = 0.16;
        pole.wobblePhase = 0;
        if (pole.tornCollar) pole.tornCollar.visible = true;
        detachPoleHead(pole, hit);
        burstSparks(pole.x, pole.y + 0.45, pole.z, 12);
      } else {
        // Estágio 1: primeiro toque empena o poste, solta faíscas e faz a lâmpada piscar!
        pole.stage = Math.max(pole.stage, 1);
        pole.targetBendAngle = clamp(0.26 + kmh * 0.006, 0.26, 0.44);
        pole.targetUpperAngle = 0.14;
        pole.wobbleAmp = 0.14;
        pole.wobblePhase = 0;
        burstSparks(pole.x, pole.y + 0.5, pole.z, 10);
        if (pole.headGroup) {
          const hp = new THREE.Vector3();
          pole.headGroup.getWorldPosition(hp);
          burstSparks(hp.x, hp.y, hp.z, 8);
        }
      }
    }

    // ---------- CONSTRUTORES MODULARES PARTILHADOS (CANDEEIROS & SEMÁFOROS EM 3 PARTES!) ----------
    function createModularLampPost(opts) {
      const x = opts.x, z = opts.z;
      const y = opts.y !== undefined ? opts.y : groundFn(x, z);
      const totalH = opts.height || 6.6;
      const armDirX = opts.armDirX || 0;
      const poleMat = opts.poleMat || new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.45, metalness: 0.72 });
      const bulbMat = opts.bulbMat || new THREE.MeshBasicMaterial({ color: 0xffd28a });

      const root = new THREE.Group();
      root.position.set(x, y, z);

      // 1. Coto da base (permanece cravado no passeio/asfalto!)
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.34, 8), poleMat);
      stump.position.y = 0.17;
      stump.castShadow = !!opts.castShadow;
      stump.receiveShadow = true;
      root.add(stump);

      const tornCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.22, 6), tornMetalMat);
      tornCollar.position.y = 0.36;
      tornCollar.visible = false;
      root.add(tornCollar);

      // Pivô de empeno na base (Estágios 1 & 2)
      const bendPivot = new THREE.Group();
      bendPivot.position.y = 0.28;
      root.add(bendPivot);

      // 2. Fuste inferior (peça independente no Estágio 3)
      const lowerH = (totalH - 0.3) * 0.48;
      const lowerShaft = new THREE.Group();
      lowerShaft.position.y = lowerH * 0.5;
      const lowMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.15, lowerH, 8), poleMat);
      lowMesh.castShadow = !!opts.castShadow;
      lowerShaft.add(lowMesh);
      bendPivot.add(lowerShaft);

      // Pivô intermédio (dobra extra no Estágio 1/2)
      const upperPivot = new THREE.Group();
      upperPivot.position.y = lowerH;
      bendPivot.add(upperPivot);

      // 3. Fuste superior + braço metálico (peça independente no Estágio 3)
      const upperH = (totalH - 0.3) * 0.52;
      const upperShaft = new THREE.Group();
      upperShaft.position.y = upperH * 0.5;
      const upMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, upperH, 8), poleMat);
      upMesh.castShadow = !!opts.castShadow;
      upMesh.receiveShadow = true;
      upperShaft.add(upMesh);
      const fixtureGroup = new THREE.Group();
      if (opts.rotY) fixtureGroup.rotation.y = opts.rotY;
      upperShaft.add(fixtureGroup);
      const bx = armDirX * 1.4;
      if (armDirX !== 0) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.10, 0.10), poleMat);
        arm.position.set(armDirX * 0.75, upperH * 0.48, 0);
        arm.castShadow = !!opts.castShadow;
        fixtureGroup.add(arm);
      }
      upperPivot.add(upperShaft);

      // 4. Cabeça / Lanterna / Lâmpada (peça independente logo no Estágio 2!)
      const headGroup = new THREE.Group();
      headGroup.position.set(bx, upperH - 0.04, 0);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.34), poleMat);
      hood.position.y = 0.06;
      hood.castShadow = !!opts.castShadow;
      headGroup.add(hood);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), bulbMat);
      bulb.position.y = -0.06;
      headGroup.add(bulb);
      fixtureGroup.add(headGroup);

      const lightNodes = [];
      if (opts.attachGlare !== false && window.LightGlare) {
        const gl = window.LightGlare.attachLampGlare(THREE, headGroup, { x: 0, y: -0.06, z: 0 }, {
          color: opts.glareColor || 0xffc070,
          haloScale: opts.haloScale || 3.4,
          streakWidth: opts.streakWidth || 6.4,
          streakHeight: opts.streakHeight || 1.45
        });
        if (gl) lightNodes.push(gl);
      } else if (opts.haloMat) {
        const halo = new THREE.Sprite(opts.haloMat);
        halo.position.set(0, -0.06, 0);
        halo.scale.set(2.8, 2.8, 1);
        headGroup.add(halo);
        lightNodes.push(halo);
      }
      if (opts.beamMat) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(3.6, Math.max(4.5, totalH - 0.4), 14, 1, true), opts.beamMat);
        cone.position.set(bx, (totalH - 0.4) * 0.5, 0);
        bendPivot.add(cone);
        lightNodes.push(cone);
      }
      if (opts.poolMat) {
        const pool = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 8.0), opts.poolMat);
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(bx, 0.19, 0);
        root.add(pool);
        lightNodes.push(pool);
      }
      if (opts.withPointLight) {
        const pl = new THREE.PointLight(opts.lightColor || 0xffb566, opts.lightIntensity || 1.45, 42, 1.55);
        pl.userData.baseIntensity = pl.intensity;
        pl.position.set(0, -0.38, 0);
        headGroup.add(pl);
        lightNodes.push(pl);
      }

      scene.add(root);
      const pole = registerProgressivePole({
        root, x, y, z,
        radius: 0.30,
        height: totalH,
        bendPivot, upperPivot,
        lowerShaft, upperShaft, headGroup,
        tornCollar,
        lightNodes,
        bulbMeshes: [bulb]
      });
      return { root, pole };
    }

    function createModularTrafficLight(opts) {
      const x = opts.x, z = opts.z;
      const y = opts.y !== undefined ? opts.y : groundFn(x, z);
      const ironMat = opts.ironMat || new THREE.MeshStandardMaterial({ color: 0x22262f, roughness: 0.5, metalness: 0.7 });
      const redOff = opts.redOff, redOn = opts.redOn, ambOff = opts.ambOff, grnOn = opts.grnOn, grnOff = opts.grnOff;
      const phase = opts.phase || 0;

      const root = new THREE.Group();
      root.position.set(x, y, z);

      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.30, 8), ironMat);
      stump.position.y = 0.15;
      root.add(stump);
      const tornCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.18, 6), tornMetalMat);
      tornCollar.position.y = 0.31;
      tornCollar.visible = false;
      root.add(tornCollar);

      const bendPivot = new THREE.Group();
      bendPivot.position.y = 0.25;
      root.add(bendPivot);

      const lowerShaft = new THREE.Group();
      lowerShaft.position.y = 1.15;
      const tlLow = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 2.3, 6), ironMat);
      tlLow.castShadow = true;
      lowerShaft.add(tlLow);
      bendPivot.add(lowerShaft);

      const upperPivot = new THREE.Group();
      upperPivot.position.y = 2.3;
      bendPivot.add(upperPivot);

      const upperShaft = new THREE.Group();
      upperShaft.position.y = 1.1;
      const tlUp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.2, 6), ironMat);
      tlUp.castShadow = true;
      upperShaft.add(tlUp);
      upperPivot.add(upperShaft);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.85, 0);
      const housingMat = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.72, metalness: 0.28 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.40, 1.02, 0.34), housingMat);
      box.castShadow = true;
      headGroup.add(box);
      const lR = new THREE.Mesh(new THREE.CircleGeometry(0.10, 12), phase === 0 ? redOn : redOff);
      const lA = new THREE.Mesh(new THREE.CircleGeometry(0.10, 12), ambOff);
      const lG = new THREE.Mesh(new THREE.CircleGeometry(0.10, 12), phase === 0 ? grnOff : grnOn);
      lR.position.set(0,  0.29, 0.18);
      lA.position.set(0,  0.00, 0.18);
      lG.position.set(0, -0.29, 0.18);
      headGroup.add(lR, lA, lG);
      // Palas/viseiras metálicas escuras sobre cada lente + face traseira escura limpa
      [0.29, 0.00, -0.29].forEach(ly => {
        const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.11, 10, 1, true, 0, Math.PI), housingMat);
        visor.rotation.x = Math.PI / 2;
        visor.rotation.z = Math.PI / 2;
        visor.position.set(0, ly + 0.02, 0.21);
        headGroup.add(visor);
      });
      upperPivot.add(headGroup);

      scene.add(root);
      const pole = registerProgressivePole({
        root, x, y, z,
        radius: 0.26,
        height: 4.8,
        bendPivot, upperPivot,
        lowerShaft, upperShaft, headGroup,
        tornCollar,
        lightNodes: [lR, lA, lG],
        bulbMeshes: [lR, lA, lG]
      });
      return { root, pole, lR, lG };
    }

    // ---------- C. PASSO DE FÍSICA FRAME A FRAME (CONES, POSTES, PEÇAS SOLTAS & FAÍSCAS) ----------
    function stepBodyPhysics(body, dt, vehicles) {
      if (body.cooldown > 0) body.cooldown -= dt;
      const m = body.mesh;

      // Mesmo depois de derrubado/caído, carros podem voltar a empurrar ou fazer rolar a peça!
      if (body.cooldown <= 0 && vehicles && vehicles.length) {
        for (let vi = 0; vi < vehicles.length; vi++) {
          const v = vehicles[vi];
          const hit = hitByVehicle(v, m.position.x, m.position.z, body.hitRadius || body.radius || 0.32);
          if (hit) {
            const mass = body.mass || 0.7;
            const boost = clamp(1.38 - mass * 0.22, 0.72, 1.42);
            const launchSpd = clamp(hit.speed * boost + 1.8, 2.4, 24);
            body.vx = hit.nx * launchSpd + (Math.random() - 0.5) * 1.4;
            body.vz = hit.nz * launchSpd + (Math.random() - 0.5) * 1.4;
            body.vy = clamp(2.0 + hit.speed * (mass < 0.6 ? 0.32 : 0.18), 1.8, 8.6);
            // Rotação realista à volta do eixo perpendicular ao choque + pião em Y
            const spinMag = clamp(3.5 + hit.speed * (mass < 0.6 ? 0.75 : 0.42), 3.5, 16);
            body.avx = hit.nz * spinMag;
            body.avz = -hit.nx * spinMag;
            body.avy = hit.sideSign * (2.2 + Math.random() * 4.5);
            body.knocked = true;
            body.sleeping = false;
            body.bounces = 0;
            body.cooldown = 0.22;

            // Ligeira resistência no carro consoante o peso do objeto (cone ~0.5%, pilarete ~5%)
            const slow = clamp(1 - mass * 0.032, 0.91, 0.996);
            if (v.vx !== undefined) {
              v.vx *= slow;
              v.vz *= slow;
              if (v.speed !== undefined) v.speed *= slow;
            }
            if (body.sparkOnHit) {
              burstSparks(m.position.x, m.position.y + 0.35, m.position.z, 8);
            }
            if (window.AudioEngine?.playCollision && !v.ai && hit.speed > 2.2) {
              window.AudioEngine.playCollision(clamp(mass * 0.18 + hit.speed * 0.014, 0.08, 0.45));
            }
            break;
          }
        }
      }

      if (body.sleeping) return;

      body.vy -= GRAVITY * dt;
      m.position.x += body.vx * dt;
      m.position.y += body.vy * dt;
      m.position.z += body.vz * dt;

      m.rotation.x += body.avx * dt;
      m.rotation.y += body.avy * dt;
      m.rotation.z += body.avz * dt;

      const gy = groundFn(m.position.x, m.position.z);
      const floorY = gy + (body.restOffsetY || 0.16);
      if (m.position.y <= floorY) {
        m.position.y = floorY;
        if (Math.abs(body.vy) > 1.35 && body.bounces < 4) {
          body.vy = -body.vy * 0.36;
          body.vx *= 0.72;
          body.vz *= 0.72;
          body.avx *= 0.68;
          body.avy *= 0.68;
          body.avz *= 0.68;
          body.bounces++;
        } else {
          body.vy = 0;
          const fric = Math.exp(-5.8 * dt);
          body.vx *= fric;
          body.vz *= fric;
          body.avx *= fric;
          body.avy *= fric;
          body.avz *= fric;

          // Assenta suavemente de lado no chão (eixo vertical do objeto deitado a ~90°!)
          if (Math.hypot(body.vx, body.vz) < 0.45 && Math.hypot(body.avx, body.avz) < 0.85) {
            const targetTiltX = (m.rotation.x >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
            m.rotation.x += (targetTiltX - m.rotation.x) * Math.min(1, dt * 10);
            m.rotation.z *= Math.exp(-7 * dt);
          }

          if (Math.hypot(body.vx, body.vz) < 0.08 && Math.hypot(body.avx, body.avy, body.avz) < 0.12) {
            body.vx = body.vy = body.vz = 0;
            body.avx = body.avy = body.avz = 0;
            body.sleeping = true;
          }
        }
      }
    }

    const _camFwdP = new THREE.Vector3();
    const _toObjP = new THREE.Vector3();
    const _projP = new THREE.Vector3();
    function isOutOfView(camera, x, y, z, minDist = 9.5) {
      if (!camera) return false;
      _toObjP.set(x - camera.position.x, y - camera.position.y, z - camera.position.z);
      const dist = _toObjP.length();
      if (dist < minDist) return false;
      camera.getWorldDirection(_camFwdP);
      if (_camFwdP.dot(_toObjP.divideScalar(dist || 1)) < 0.08) return true;
      _projP.set(x, y, z).project(camera);
      return Math.abs(_projP.x) > 1.15 || Math.abs(_projP.y) > 1.15 || _projP.z > 1.0 || _projP.z < -1.0;
    }

    function resetPoleIntact(p) {
      // Remove peças caídas do chão e repõe o poste intacto no sítio original!
      for (let i = debris.length - 1; i >= 0; i--) {
        if (debris[i].ownerPole === p) {
          if (debris[i].mesh && debris[i].mesh.parent) debris[i].mesh.parent.remove(debris[i].mesh);
          debris.splice(i, 1);
        }
      }
      if (p.bendPivot) p.bendPivot.quaternion.identity();
      if (p.upperPivot) p.upperPivot.quaternion.identity();
      if (p.origParts) {
        for (let i = 0; i < p.origParts.length; i++) {
          const sp = p.origParts[i];
          if (!sp || !sp.obj || !sp.parent) continue;
          if (sp.obj.parent) sp.obj.parent.remove(sp.obj);
          sp.obj.position.copy(sp.pos);
          sp.obj.quaternion.copy(sp.quat);
          sp.obj.scale.copy(sp.scale);
          sp.parent.add(sp.obj);
        }
      }
      if (p.tornCollar) p.tornCollar.visible = false;
      if (p.bulbMeshes && p.origBulbMats) {
        for (let i = 0; i < p.bulbMeshes.length; i++) {
          if (p.bulbMeshes[i] && p.origBulbMats[i]) p.bulbMeshes[i].material = p.origBulbMats[i];
        }
      }
      setPoleLightsActive(p, true, 1.0);
      p.stage = 0;
      p.hp = p.maxHp || 100;
      p.headDetached = false;
      p.collapsed = false;
      p.bendAngle = 0;
      p.targetBendAngle = 0;
      p.upperExtraAngle = 0;
      p.targetUpperAngle = 0;
      p.wobbleAmp = 0;
      p.sparkTimer = 0;
      p.damagedAge = 0;
      p.outOfViewTime = 0;
    }

    function step(dt, vehicles, player, elapsed = 0, camera = null) {
      const safeDt = Math.min(dt, 0.04);
      if (safeDt <= 0.0001) return;
      const cullActive = !!(camera && propsGroup.visible);
      const camX = cullActive ? camera.position.x : 0;
      const camZ = cullActive ? camera.position.z : 0;

      // 1. Cones, pilaretes, caixotes e objetos derrubáveis (voltam ao sítio original quando fora de vista!)
      for (let i = 0; i < knockables.length; i++) {
        const k = knockables[i];
        if (cullActive && k.mesh) {
          const kDist = Math.hypot(k.mesh.position.x - camX, k.mesh.position.z - camZ);
          const showK = kDist <= 95;
          if (k.mesh.visible !== showK) k.mesh.visible = showK;
        }
        if (k.knocked) {
          k.knockedAge = (k.knockedAge || 0) + safeDt;
          if (camera && k.knockedAge > 4.0
            && isOutOfView(camera, k.mesh.position.x, k.mesh.position.y, k.mesh.position.z, 9.5)
            && isOutOfView(camera, k.origPos.x, k.origPos.y, k.origPos.z, 9.5)) {
            k.outOfViewTime = (k.outOfViewTime || 0) + safeDt;
            if (k.outOfViewTime >= 1.5) {
              k.mesh.position.copy(k.origPos);
              k.mesh.quaternion.copy(k.origQuat);
              k.vx = k.vy = k.vz = k.avx = k.avy = k.avz = 0;
              k.knocked = false;
              k.sleeping = true;
              k.knockedAge = 0;
              k.outOfViewTime = 0;
              continue;
            }
          } else {
            k.outOfViewTime = 0;
          }
        }
        // Também podem ser pontapeados/empurrados a pé pelo jogador!
        if (player && player.pos && k.cooldown <= 0 && k.mass <= 1.0) {
          const pdx = k.mesh.position.x - player.pos.x;
          const pdz = k.mesh.position.z - player.pos.z;
          const pDist = Math.hypot(pdx, pdz);
          if (pDist < k.radius + 0.44 && pDist > 0.001) {
            const pSpd = Math.hypot(player.vel?.x || 0, player.vel?.z || 0);
            if (pSpd > 0.6) {
              k.vx = (pdx / pDist) * clamp(pSpd * 1.25, 1.8, 6.5);
              k.vz = (pdz / pDist) * clamp(pSpd * 1.25, 1.8, 6.5);
              k.vy = 1.6 + Math.min(1.6, pSpd * 0.25);
              k.avx = (pdz / pDist) * 5.2;
              k.avz = -(pdx / pDist) * 5.2;
              k.avy = (Math.random() - 0.5) * 4.0;
              k.knocked = true;
              k.sleeping = false;
              k.bounces = 0;
              k.cooldown = 0.30;
            }
          }
        }
        stepBodyPhysics(k, safeDt, vehicles);
      }

      // 2. Postes destrutíveis progressivamente (distance culling + colisão + empeno elástico + piscar + curto-circuito)
      for (let i = 0; i < poles.length; i++) {
        const p = poles[i];
        if (p.cooldown > 0) p.cooldown -= safeDt;
        const pDist = cullActive ? Math.hypot(p.x - camX, p.z - camZ) : 0;
        if (cullActive) {
          const showPole = pDist <= 135;
          if (p.root && p.root.visible !== showPole) p.root.visible = showPole;
          if (!showPole) {
            if (p.lightNodes.length && p.stage === 0) setPoleLightsActive(p, false, 0);
          } else if (p.stage === 0 && !p.headDetached && !p.collapsed && p.lightNodes.length) {
            const wantLights = pDist <= 55;
            if (p.lightNodes[0] && p.lightNodes[0].visible !== wantLights) {
              setPoleLightsActive(p, wantLights, wantLights ? 1.0 : 0);
            }
          }
        }

        if (!p.collapsed && p.cooldown <= 0 && vehicles && vehicles.length) {
          for (let vi = 0; vi < vehicles.length; vi++) {
            const v = vehicles[vi];
            const hit = hitByVehicle(v, p.x, p.z, p.radius);
            if (hit) {
              applyPoleHit(p, v, hit);
              break;
            }
          }
        }

        // Animação de empeno + vibração metálica nos Estágios 1 & 2
        if (!p.collapsed && p.stage > 0 && p.bendPivot) {
          p.bendAngle += (p.targetBendAngle - p.bendAngle) * Math.min(1, safeDt * 12);
          p.upperExtraAngle += (p.targetUpperAngle - p.upperExtraAngle) * Math.min(1, safeDt * 10);
          p.wobblePhase += safeDt * 24;
          p.wobbleAmp *= Math.exp(-3.4 * safeDt);
          const wobble = Math.sin(p.wobblePhase) * p.wobbleAmp;
          p.bendPivot.quaternion.setFromAxisAngle(p.bendAxis, p.bendAngle + wobble);
          if (p.upperPivot) {
            p.upperPivot.quaternion.setFromAxisAngle(p.bendAxis, p.upperExtraAngle + wobble * 0.65);
          }

          // Estágio 1: lâmpada danificada a piscar de forma irregular (apenas dentro de 55m!)
          if (p.stage === 1 && !p.headDetached && p.lightNodes.length) {
            if (cullActive && pDist > 55) {
              setPoleLightsActive(p, false, 0);
            } else {
              const f = Math.sin(elapsed * 23 + p.flickerSeed) * Math.sin(elapsed * 7.3 + p.flickerSeed * 1.7);
              const lit = f > -0.18;
              setPoleLightsActive(p, lit, lit ? 0.85 : 0);
            }
          }
        }

        // Faíscas de curto-circuito no coto rasgado após colapso (Estágio 3)
        if (p.sparkTimer > 0) {
          p.sparkTimer -= safeDt;
          if (Math.random() < safeDt * 7.5) {
            burstSparks(p.x, p.y + 0.36, p.z, 4);
          }
        }

        // Quando o jogador NÃO está a olhar para o poste derrubado/empenado (nem para as suas peças caídas),
        // as peças desaparecem e o poste volta intacto ao mesmo sítio!
        if (p.stage > 0 || p.collapsed) {
          p.damagedAge = (p.damagedAge || 0) + safeDt;
          if (camera && p.damagedAge > 4.0 && isOutOfView(camera, p.x, p.y + 1.5, p.z, 9.5)) {
            let allPiecesHidden = true;
            for (let di = 0; di < debris.length; di++) {
              const d = debris[di];
              if (d.ownerPole === p && !isOutOfView(camera, d.mesh.position.x, d.mesh.position.y, d.mesh.position.z, 8.5)) {
                allPiecesHidden = false;
                break;
              }
            }
            if (allPiecesHidden) {
              p.outOfViewTime = (p.outOfViewTime || 0) + safeDt;
              if (p.outOfViewTime >= 1.5) {
                resetPoleIntact(p);
              }
            } else {
              p.outOfViewTime = 0;
            }
          } else {
            p.outOfViewTime = 0;
          }
        }
      }

      // 3. Peças 3D destacadas dos postes (lanterna, fuste superior, fuste inferior)
      for (let i = 0; i < debris.length; i++) {
        stepBodyPhysics(debris[i], safeDt, vehicles);
      }

      // 4. Partículas de faíscas elétricas
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += safeDt;
        if (s.life >= s.maxLife) {
          scene.remove(s.mesh);
          sparks.splice(i, 1);
          continue;
        }
        s.vy -= GRAVITY * 0.85 * safeDt;
        s.mesh.position.x += s.vx * safeDt;
        s.mesh.position.y += s.vy * safeDt;
        s.mesh.position.z += s.vz * safeDt;
        const gy = groundFn(s.mesh.position.x, s.mesh.position.z);
        if (s.mesh.position.y < gy + 0.04) {
          s.mesh.position.y = gy + 0.04;
          s.vy = Math.abs(s.vy) * 0.42;
          s.vx *= 0.72;
          s.vz *= 0.72;
        }
        s.mesh.scale.setScalar(Math.max(0.15, 1 - s.life / s.maxLife));
      }
    }

    function getStats() {
      return {
        knockables: knockables.length,
        knockedCount: knockables.filter(k => k.knocked).length,
        poles: poles.length,
        bentPoles: poles.filter(p => p.stage === 1 || p.stage === 2).length,
        collapsedPoles: poles.filter(p => p.collapsed).length,
        detachedParts: debris.length
      };
    }

    return {
      registerKnockable,
      registerProgressivePole,
      createModularLampPost,
      createModularTrafficLight,
      burstSparks,
      step,
      getStats,
      setVisible(v) { propsGroup.visible = !!v; }
    };
  }

  return { createSystem };
})();
