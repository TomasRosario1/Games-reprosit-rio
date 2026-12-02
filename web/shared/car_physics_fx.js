/* ============================================================================
   CAR PHYSICS, PROGRESSIVE DAMAGE, SKIDMARKS, TIRE SMOKE & PED HIT ENGINE
   Motor automóvel dedicado exclusivamente a carros:
     - Física 2D de derrapagem (Pacejka lateral slip + travão de mão), caixa
       automática de 5 velocidades, suspensão 4 cantos, marcas de pneu no
       asfalto (skidmarks), fumo dos pneus, colisão OBB/SAT carro-mundo e
       carro-carro, dano progressivo com fumo/fogo no capô e física de
       atropelamento de peões com queda e recuperação!
     - Frota 100% carros de passageiros (Monza, Táxi, Sedan, Hatchback,
       Compacto, Carrinha, SUV, Pickup, Polícia) com rodas 3D independentes
       que viram e giram + peças destacáveis em colisão!
   ============================================================================ */
window.CarPhysicsFX = (() => {
  "use strict";

  const G = 9.81;
  const GEAR_FRAC = [0.22, 0.40, 0.58, 0.78, 1.04];

  const CAR_TUNES = {
    monza:   { label: "Monza SL/E 84",          vmax: 30, accel: 12.8, grip: 1.12, mass: 1180, len: 4.30, isSculpted: false },
    taxi:    { label: "Táxi de Lisboa",         vmax: 28, accel: 11.8, grip: 1.10, mass: 1320, len: 4.26, isSculpted: false },
    sedan:   { label: "Sedan Clássico",         vmax: 29, accel: 12.0, grip: 1.10, mass: 1340, len: 4.22, isSculpted: false },
    hatch:   { label: "Hatchback Urbano",       vmax: 27, accel: 11.6, grip: 1.12, mass: 1120, len: 3.96, isSculpted: false },
    coupe:   { label: "Hatchback Urbano",       vmax: 27, accel: 11.6, grip: 1.12, mass: 1120, len: 3.96, isSculpted: false },
    compact: { label: "Compacto Citadino",      vmax: 25, accel: 11.2, grip: 1.14, mass: 1020, len: 3.74, isSculpted: true },
    wagon:   { label: "Carrinha Familiar",      vmax: 27, accel: 11.0, grip: 1.08, mass: 1460, len: 4.54, isSculpted: true },
    suv:     { label: "SUV Urbano",             vmax: 26, accel: 10.6, grip: 1.04, mass: 1780, len: 4.48, isSculpted: true },
    pickup:  { label: "Pickup de Carga",        vmax: 25, accel: 10.4, grip: 1.02, mass: 1860, len: 4.68, isSculpted: true },
    police:  { label: "Polícia Municipal PSP",  vmax: 33, accel: 14.2, grip: 1.16, mass: 1480, len: 4.44, isSculpted: true }
  };

  function getTune(kind) {
    return CAR_TUNES[kind] || CAR_TUNES.sedan;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function gripCurve(x) { return Math.sin(1.5 * Math.atan(1.8 * x)); }

  // ============================================================================
  // 1. MODELOS 3D ESCULPIDOS (GENERIC PASSENGER CAR PACK · COMRADE1280 STYLE)
  //    Silhueta real extrudida, vidros transparentes, interior com bancos/volante
  //    e 4 rodas independentes que viram e rodam!
  // ============================================================================
  const SCULPT_PROFILES = {
    compact: {
      w: 1.68, wheelR: 0.30, wheelW: 0.21, frontAxleZ: 1.14, rearAxleZ: -1.16, rideY: 0.20,
      roofH: 1.38, cabinZ0: -0.96, cabinZ1: 0.62,
      // Perfil lateral (z, y) de trás para a frente (sentido +Z)
      pts: [[-1.84, 0.22], [-1.86, 0.72], [-1.52, 1.36], [-0.28, 1.38], [0.46, 1.32], [1.02, 0.86], [1.80, 0.74], [1.86, 0.44], [1.82, 0.22]]
    },
    wagon: {
      w: 1.78, wheelR: 0.33, wheelW: 0.23, frontAxleZ: 1.38, rearAxleZ: -1.36, rideY: 0.22,
      roofH: 1.44, cabinZ0: -1.55, cabinZ1: 0.76,
      pts: [[-2.24, 0.24], [-2.26, 0.84], [-1.96, 1.42], [-0.15, 1.44], [0.68, 1.40], [1.34, 0.90], [2.18, 0.78], [2.25, 0.46], [2.20, 0.24]]
    },
    suv: {
      w: 1.92, wheelR: 0.39, wheelW: 0.27, frontAxleZ: 1.36, rearAxleZ: -1.34, rideY: 0.30,
      roofH: 1.74, cabinZ0: -1.48, cabinZ1: 0.78,
      pts: [[-2.20, 0.32], [-2.22, 1.02], [-1.96, 1.72], [0.64, 1.74], [1.26, 1.12], [2.16, 1.02], [2.22, 0.56], [2.16, 0.32]]
    },
    pickup: {
      w: 1.92, wheelR: 0.39, wheelW: 0.27, frontAxleZ: 1.44, rearAxleZ: -1.42, rideY: 0.30,
      roofH: 1.72, cabinZ0: -0.42, cabinZ1: 0.86, isPickup: true,
      pts: [[-2.32, 0.32], [-2.34, 1.02], [-0.52, 1.02], [-0.46, 1.70], [0.76, 1.72], [1.34, 1.10], [2.24, 1.02], [2.32, 0.56], [2.26, 0.32]]
    },
    police: {
      w: 1.82, wheelR: 0.33, wheelW: 0.23, frontAxleZ: 1.36, rearAxleZ: -1.34, rideY: 0.22,
      roofH: 1.44, cabinZ0: -1.04, cabinZ1: 0.72, isPolice: true,
      pts: [[-2.18, 0.24], [-2.20, 0.80], [-1.52, 0.86], [-1.06, 1.42], [0.58, 1.44], [1.24, 0.88], [2.14, 0.76], [2.20, 0.44], [2.14, 0.24]]
    }
  };

  function makeWheelAssembly(THREE, radius, width) {
    const steerGroup = new THREE.Group();
    const spinGroup = new THREE.Group();
    steerGroup.add(spinGroup);

    const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.86, metalness: 0.08 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8cdd6, roughness: 0.28, metalness: 0.78 });
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x2a2d35, roughness: 0.4, metalness: 0.6 });

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.014, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    spinGroup.add(rim);

    // Raios visíveis na jante para se notar perfeitamente o rodar da roda!
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.022, radius * 1.12, 0.036), hubMat);
      spoke.rotation.x = (s * Math.PI) / 3;
      spinGroup.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, width + 0.026, 8), hubMat);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(hub);

    return { steerGroup, spinGroup, baseY: radius };
  }

  function buildSculptedCarModel(THREE, kind, paintHex) {
    const prof = SCULPT_PROFILES[kind] || SCULPT_PROFILES.compact;
    const root = new THREE.Group();
    const bodyCol = prof.isPolice ? 0xf2f4f8 : new THREE.Color(paintHex || "#3b6ea5").getHex();

    const paintMat = new THREE.MeshStandardMaterial({
      color: bodyCol, roughness: 0.34, metalness: 0.26
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 0.68, metalness: 0.25 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd0d5de, roughness: 0.22, metalness: 0.85 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1b2c3d, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.38, depthWrite: false
    });
    const interiorMat = new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.88 });
    const headOpticMat = new THREE.MeshStandardMaterial({ color: 0xdfe6ee, roughness: 0.2, metalness: 0.3 });
    const tailOpticMat = new THREE.MeshStandardMaterial({ color: 0x6e141a, roughness: 0.28, metalness: 0.2 });

    // 1. Carroçaria inferior (beltline para baixo) extrudida com chanfro suave
    const hw = prof.w * 0.5;
    const lowerBeltY = prof.rideY + (prof.roofH - prof.rideY) * 0.52;
    const lowShape = new THREE.Shape();
    const minZ = Math.min(...prof.pts.map(p => p[0]));
    const maxZ = Math.max(...prof.pts.map(p => p[0]));
    lowShape.moveTo(minZ + 0.06, prof.rideY);
    lowShape.lineTo(maxZ - 0.06, prof.rideY);
    lowShape.lineTo(maxZ, prof.rideY + 0.24);
    lowShape.lineTo(maxZ - 0.08, lowerBeltY - 0.04);
    lowShape.lineTo(prof.cabinZ1 + 0.38, lowerBeltY + 0.02);
    lowShape.lineTo(prof.cabinZ0 - 0.22, lowerBeltY + 0.02);
    lowShape.lineTo(minZ + 0.04, lowerBeltY - 0.02);
    lowShape.lineTo(minZ, prof.rideY + 0.24);
    lowShape.closePath();

    const lowGeo = new THREE.ExtrudeGeometry(lowShape, {
      depth: prof.w - 0.12,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2
    });
    // ExtrudeGeometry está no plano XY com profundidade em +Z; rodamos +90° em Y para alinhar +Z para a frente!
    lowGeo.translate(0, 0, -(prof.w - 0.12) * 0.5);
    lowGeo.rotateY(-Math.PI / 2);
    const lowMesh = new THREE.Mesh(lowGeo, paintMat);
    lowMesh.name = "body_lower";
    lowMesh.castShadow = true;
    lowMesh.receiveShadow = true;
    root.add(lowMesh);

    // 2. Cabine superior (tejadilho + pilares sólidos + janelas transparentes para ver o Nero lá dentro!)
    const cabW = prof.w - 0.22;
    const cabH = prof.roofH - lowerBeltY;
    const cabLen = prof.cabinZ1 - prof.cabinZ0;
    const cabMidZ = (prof.cabinZ0 + prof.cabinZ1) * 0.5;

    // Tejadilho sólido pintado
    const roofLen = Math.max(0.75, cabLen - 0.42);
    const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.10, 0.085, roofLen), paintMat);
    roofMesh.position.set(0, prof.roofH - 0.045, cabMidZ - 0.04);
    roofMesh.name = "body_roof";
    roofMesh.castShadow = true;
    root.add(roofMesh);

    // 6 Pilares (A, B, C) a segurar o tejadilho
    const pillarZ = [prof.cabinZ1 - 0.26, cabMidZ, prof.cabinZ0 + 0.22];
    const pillarTilt = [-0.34, 0.0, prof.isPickup ? 0.04 : 0.24];
    pillarZ.forEach((pz, pi) => {
      [-1, 1].forEach(side => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.075, cabH + 0.06, 0.11), paintMat);
        pil.position.set(side * (cabW * 0.47), lowerBeltY + cabH * 0.49, pz);
        pil.rotation.x = pillarTilt[pi];
        pil.rotation.z = side * 0.10;
        root.add(pil);
      });
    });

    // Vidros (pára-brisas inclinado, vidro traseiro e vidros laterais transparentes!)
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(cabW - 0.16, cabH * 1.15), glassMat);
    ws.position.set(0, lowerBeltY + cabH * 0.48, prof.cabinZ1 - 0.18);
    ws.rotation.x = -0.52;
    ws.material.side = THREE.DoubleSide;
    root.add(ws);

    const rw = new THREE.Mesh(new THREE.PlaneGeometry(cabW - 0.18, cabH * 1.06), glassMat);
    rw.position.set(0, lowerBeltY + cabH * 0.48, prof.cabinZ0 + 0.16);
    rw.rotation.x = prof.isPickup ? 0.08 : 0.42;
    rw.rotation.y = Math.PI;
    root.add(rw);

    [-1, 1].forEach(side => {
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(cabLen - 0.36, cabH * 0.84), glassMat);
      sw.position.set(side * (cabW * 0.48), lowerBeltY + cabH * 0.48, cabMidZ - 0.02);
      sw.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      root.add(sw);
    });

    // Interior real visível através dos vidros (chão, tablier, volante à esquerda e 2 bancos!)
    const dash = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.16, 0.24, 0.36), interiorMat);
    dash.position.set(0, lowerBeltY - 0.02, prof.cabinZ1 - 0.22);
    root.add(dash);
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 8, 16), trimMat);
    wheelRim.position.set(cabW * 0.24, lowerBeltY + 0.04, prof.cabinZ1 - 0.46);
    wheelRim.rotation.x = 0.35;
    root.add(wheelRim);
    [-1, 1].forEach(side => {
      const seatB = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.48), interiorMat);
      seatB.position.set(side * (cabW * 0.23), prof.rideY + 0.26, cabMidZ - 0.06);
      root.add(seatB);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.12), interiorMat);
      seatBack.position.set(side * (cabW * 0.23), prof.rideY + 0.56, cabMidZ - 0.28);
      seatBack.rotation.x = -0.16;
      root.add(seatBack);
    });

    // Caixa de carga da Pickup
    if (prof.isPickup) {
      const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(prof.w - 0.24, 0.08, 1.72), trimMat);
      bedFloor.position.set(0, lowerBeltY - 0.12, -1.42);
      root.add(bedFloor);
      [-1, 1].forEach(side => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 1.82), paintMat);
        rail.position.set(side * (hw - 0.08), lowerBeltY + 0.05, -1.40);
        root.add(rail);
      });
    }

    // Faixa azul Polícia de Lisboa + Grelha + Pushbar dianteiro!
    if (prof.isPolice) {
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x0f4fa8, roughness: 0.36, metalness: 0.25 });
      [-1, 1].forEach(side => {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, maxZ - minZ - 0.4), blueMat);
        stripe.position.set(side * (hw + 0.005), prof.rideY + 0.34, 0);
        root.add(stripe);
      });
      const pushBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.10), trimMat);
      pushBar.position.set(0, prof.rideY + 0.28, maxZ + 0.08);
      root.add(pushBar);
    } else if (kind === "suv" || kind === "wagon") {
      // Barras de tejadilho discretas
      [-1, 1].forEach(side => {
        const rr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, roofLen * 0.85), trimMat);
        rr.position.set(side * (cabW * 0.38), prof.roofH + 0.03, cabMidZ - 0.04);
        root.add(rr);
      });
    }

    // Grelha dianteira e óticas embutidas na carroçaria
    const grille = new THREE.Mesh(new THREE.BoxGeometry(prof.w * 0.44, 0.16, 0.04), trimMat);
    grille.position.set(0, lowerBeltY - 0.16, maxZ + 0.01);
    root.add(grille);
    [-1, 1].forEach(side => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.04), headOpticMat);
      hl.position.set(side * (prof.w * 0.33), lowerBeltY - 0.14, maxZ + 0.008);
      root.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.04), tailOpticMat);
      tl.position.set(side * (prof.w * 0.33), lowerBeltY - 0.10, minZ - 0.008);
      root.add(tl);
    });

    // 3. 4 Rodas 3D independentes (FL, FR, RL, RR — em espaço local: +X = esquerda, +Z = frente!)
    const wheelTrackX = hw - prof.wheelW * 0.38;
    const wheelCoords = [
      { x:  wheelTrackX, z: prof.frontAxleZ, front: true,  left: true  }, // 0 FL
      { x: -wheelTrackX, z: prof.frontAxleZ, front: true,  left: false }, // 1 FR
      { x:  wheelTrackX, z: prof.rearAxleZ,  front: false, left: true  }, // 2 RL
      { x: -wheelTrackX, z: prof.rearAxleZ,  front: false, left: false }  // 3 RR
    ];
    const wheelRigs = [];
    wheelCoords.forEach(wc => {
      const wa = makeWheelAssembly(THREE, prof.wheelR, prof.wheelW);
      wa.steerGroup.position.set(wc.x, prof.wheelR, wc.z);
      root.add(wa.steerGroup);
      wheelRigs.push({ ...wa, ...wc, radius: prof.wheelR });
    });

    root.userData.wheelRigs = wheelRigs;
    root.userData.wheelRadius = prof.wheelR;
    root.userData.cabinRoofY = prof.roofH - 0.08;
    root.userData.isPolice = !!prof.isPolice;
    return root;
  }

  // ============================================================================
  // 2. PEÇAS DESTACÁVEIS EM COLISÃO PROGRESSIVA (COLADAS À MALHA 3D DO CARRO!)
  // ============================================================================
  function sampleDominantBodyColor(modelRoot, fallbackHex, THREE) {
    if (modelRoot && modelRoot.traverse) {
      let bestColor = null, bestScore = -1;
      modelRoot.traverse(ch => {
        if (!ch.isMesh || !ch.material) return;
        const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
        for (let i = 0; i < mats.length; i++) {
          const m = mats[i];
          if (!m || !m.color || m.transparent) continue;
          const nm = ((ch.name || "") + " " + (m.name || "")).toLowerCase();
          if (nm.includes("wheel") || nm.includes("tire") || nm.includes("glass") || nm.includes("window") || nm.includes("light") || nm.includes("interior")) continue;
          const lum = m.color.r * 0.299 + m.color.g * 0.587 + m.color.b * 0.114;
          const sat = Math.max(m.color.r, m.color.g, m.color.b) - Math.min(m.color.r, m.color.g, m.color.b);
          const score = (nm.includes("body") || nm.includes("paint") ? 3 : 0) + sat * 2 + (lum > 0.08 && lum < 0.95 ? 1 : 0);
          if (score > bestScore) { bestScore = score; bestColor = m.color.getHex(); }
        }
      });
      if (bestColor !== null) return bestColor;
    }
    return new THREE.Color(fallbackHex || "#383c46").getHex();
  }

  function attachBreakableParts(THREE, v, vBox, vSize, paintHex) {
    const parts = {};
    const tn = getTune(v.kind);
    const isSculpted = !!tn.isSculpted;
    const prof = isSculpted ? (SCULPT_PROFILES[v.kind] || SCULPT_PROFILES.compact) : null;
    const paintCol = v.kind === "police"
      ? 0xf2f4f8
      : (v.kind === "taxi" ? 0x161920 : sampleDominantBodyColor(v.modelRoot, paintHex, THREE));
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.72, metalness: 0.25 });
    const panelMat = new THREE.MeshStandardMaterial({ color: paintCol, roughness: 0.36, metalness: 0.24 });
    const plateMat = new THREE.MeshBasicMaterial({ color: 0xeef2f6 });

    const addPart = (key, mesh, x, y, z, meta = {}) => {
      const holder = new THREE.Group();
      holder.position.set(x, y, z);
      holder.add(mesh);
      // Em modelos GLB/GLTF reais, painéis de capô/portas/bagageira só aparecem quando
      // empenam ("loose") ou voam ("detached") para nunca tapar a carroçaria original!
      if (meta.revealOnDamage) holder.visible = false;
      v.bodyHolder.add(holder);
      parts[key] = {
        key,
        holder,
        mesh,
        state: "intact", // "intact" | "loose" | "detached"
        basePos: new THREE.Vector3(x, y, z),
        baseRot: new THREE.Euler(0, 0, 0),
        ...meta
      };
    };

    // Para-choques dianteiro (encostado rente à frente)
    const fbGrp = new THREE.Group();
    const fbBar = new THREE.Mesh(new THREE.BoxGeometry(vSize.x * 0.86, 0.14, 0.09), trimMat);
    fbGrp.add(fbBar);
    const fbPlate = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.09, 0.02), plateMat);
    fbPlate.position.set(0, 0, 0.05);
    fbGrp.add(fbPlate);
    addPart("frontBumper", fbGrp, 0, vBox.min.y + 0.26, vBox.max.z + 0.005, {
      zone: "front", looseAt: 84, detachAt: 70, label: "Para-choques dianteiro"
    });

    // Para-choques traseiro (encostado rente atrás)
    const rbGrp = new THREE.Group();
    const rbBar = new THREE.Mesh(new THREE.BoxGeometry(vSize.x * 0.86, 0.14, 0.09), trimMat);
    rbGrp.add(rbBar);
    const rbPlate = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.09, 0.02), plateMat);
    rbPlate.position.set(0, 0, -0.05);
    rbGrp.add(rbPlate);
    addPart("rearBumper", rbGrp, 0, vBox.min.y + 0.27, vBox.min.z - 0.005, {
      zone: "rear", looseAt: 80, detachAt: 64, label: "Para-choques traseiro"
    });

    // Espelhos retrovisores laterais (cor exata da carroçaria — saltam logo em raspões!)
    const mirY = prof ? (prof.rideY + (prof.roofH - prof.rideY) * 0.54) : (vBox.min.y + vSize.y * 0.56);
    const mirZ = prof ? (prof.cabinZ1 - 0.22) : (vSize.z * 0.10);
    [-1, 1].forEach(side => {
      const mg = new THREE.Group();
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 0.045), trimMat);
      arm.position.set(side * 0.035, 0, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.065), panelMat);
      cap.position.set(side * 0.095, 0.01, -0.015);
      mg.add(arm); mg.add(cap);
      addPart(side > 0 ? "mirrorL" : "mirrorR", mg, side * (vSize.x * 0.46), mirY, mirZ, {
        zone: side > 0 ? "left" : "right", looseAt: 92, detachAt: 84, label: "Espelho retrovisor"
      });
    });

    // Painel do Capô (rente nos esculpidos; aparece ao empenar/voar nos GLB reais!)
    const hoodW = vSize.x * 0.72;
    const hoodL = vSize.z * 0.24;
    const hoodY = prof ? (prof.rideY + (prof.roofH - prof.rideY) * 0.51) : (vBox.min.y + vSize.y * 0.52);
    const hoodPivot = new THREE.Group();
    const hoodPlate = new THREE.Mesh(new THREE.BoxGeometry(hoodW, 0.032, hoodL), panelMat);
    hoodPlate.position.set(0, 0, hoodL * 0.5);
    hoodPivot.add(hoodPlate);
    addPart("hood", hoodPivot, 0, hoodY, vBox.max.z - hoodL - 0.08, {
      zone: "front", looseAt: 58, detachAt: 34, isHood: true, revealOnDamage: !isSculpted, label: "Capô"
    });

    // Painéis laterais / portas (só visíveis enquanto intactas se forem puxadores rentes nos esculpidos;
    // nos GLB reais ficam ocultos até empenarem ou voarem em colisão forte!)
    [-1, 1].forEach(side => {
      const doorP = new THREE.Group();
      const dMesh = new THREE.Mesh(new THREE.BoxGeometry(0.024, vSize.y * 0.30, vSize.z * 0.25), panelMat);
      dMesh.position.set(0, 0, -vSize.z * 0.125);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.032, 0.11), trimMat);
      handle.position.set(side * 0.018, 0.07, -vSize.z * 0.19);
      doorP.add(dMesh); doorP.add(handle);
      const doorX = side * (vSize.x * 0.492);
      const doorY = prof ? (prof.rideY + (prof.roofH - prof.rideY) * 0.28) : (vBox.min.y + vSize.y * 0.36);
      addPart(side > 0 ? "doorL" : "doorR", doorP, doorX, doorY, vSize.z * 0.14, {
        zone: side > 0 ? "left" : "right", looseAt: 48, detachAt: 26, isDoor: true, side, revealOnDamage: !isSculpted, label: "Porta lateral"
      });
    });

    // Tampa de bagageira / porta traseira
    const trunkL = vSize.z * 0.15;
    const trunkY = prof ? (prof.rideY + (prof.roofH - prof.rideY) * 0.51) : (vBox.min.y + vSize.y * 0.54);
    const trunkPivot = new THREE.Group();
    const trunkMesh = new THREE.Mesh(new THREE.BoxGeometry(vSize.x * 0.72, 0.035, trunkL), panelMat);
    trunkMesh.position.set(0, 0, -trunkL * 0.5);
    trunkPivot.add(trunkMesh);
    addPart("trunk", trunkPivot, 0, trunkY, vBox.min.z + trunkL + 0.06, {
      zone: "rear", looseAt: 46, detachAt: 24, isTrunk: true, revealOnDamage: !isSculpted || !!prof?.isPickup, label: "Bagageira"
    });

    // Barra de luzes Polícia (com strobes animados) ou placa TÁXI destacável no tejadilho!
    if (v.kind === "police") {
      const barGrp = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.26), trimMat);
      barGrp.add(base);
      const redMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
      const blueMat = new THREE.MeshBasicMaterial({ color: 0x2288ff });
      const redBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.24), redMat);
      redBox.position.set(0.24, 0.06, 0);
      const blueBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.24), blueMat);
      blueBox.position.set(-0.24, 0.06, 0);
      barGrp.add(redBox); barGrp.add(blueBox);
      v.policeStrobe = { redMat, blueMat };
      addPart("roofSign", barGrp, 0, vBox.max.y + 0.03, -0.10, {
        zone: "any", looseAt: 45, detachAt: 18, label: "Pirilampo da Polícia"
      });
    } else if (v.kind === "taxi") {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.19, 0.22),
        new THREE.MeshBasicMaterial({ color: 0xf2b705 })
      );
      addPart("roofSign", sign, 0, vBox.max.y + 0.10, -0.06, {
        zone: "any", looseAt: 48, detachAt: 20, label: "Luminoso TÁXI"
      });
    }

    v.breakableParts = parts;
  }

  // ============================================================================
  // 3. GESTOR DE EFEITOS MUNDIAIS (MARCAS DE PNEU, FUMO, FAÍSCAS, VIDRO E PEÇAS!)
  // ============================================================================
  function createPuffTexture(THREE, mode = "smoke") {
    const cv = document.createElement("canvas");
    cv.width = 64; cv.height = 64;
    const ctx = cv.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    if (mode === "spark") {
      g.addColorStop(0.0, "rgba(255,250,210,1.0)");
      g.addColorStop(0.35, "rgba(255,175,60,0.92)");
      g.addColorStop(1.0, "rgba(255,80,10,0.0)");
    } else if (mode === "fire") {
      g.addColorStop(0.0, "rgba(255,245,170,0.95)");
      g.addColorStop(0.45, "rgba(255,115,25,0.75)");
      g.addColorStop(1.0, "rgba(180,25,5,0.0)");
    } else if (mode === "glass") {
      g.addColorStop(0.0, "rgba(230,248,255,0.95)");
      g.addColorStop(0.65, "rgba(170,220,245,0.7)");
      g.addColorStop(1.0, "rgba(140,200,235,0.0)");
    } else {
      g.addColorStop(0.0, "rgba(255,255,255,0.82)");
      g.addColorStop(0.50, "rgba(225,228,234,0.42)");
      g.addColorStop(1.0, "rgba(200,205,212,0.0)");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createWorldFX(THREE, scene, getGroundYFn) {
    const groundAt = getGroundYFn || (() => 0.06);

    // --- A. MARCAS DE PNEU NO ASFALTO (SKIDMARKS EM RING BUFFER DE 2200 SEGMENTOS!) ---
    const MAX_SKIDS = 2200;
    const skidPos = new Float32Array(MAX_SKIDS * 6 * 3);
    const skidCol = new Float32Array(MAX_SKIDS * 6 * 3);
    const skidAges = new Float32Array(MAX_SKIDS);
    const skidActive = new Uint8Array(MAX_SKIDS);
    const skidGeo = new THREE.BufferGeometry();
    skidGeo.setAttribute("position", new THREE.BufferAttribute(skidPos, 3));
    skidGeo.setAttribute("color", new THREE.BufferAttribute(skidCol, 3));
    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x0d0e12,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4
    });
    const skidMesh = new THREE.Mesh(skidGeo, skidMat);
    skidMesh.frustumCulled = false;
    skidMesh.renderOrder = 3;
    scene.add(skidMesh);

    let skidHead = 0;
    let skidDirty = false;
    const skidTrack = new Map(); // key -> { x, y, z, on }

    function addSkid(key, wx, wy, wz, width, on) {
      let tr = skidTrack.get(key);
      if (!on) {
        if (tr) tr.on = false;
        return;
      }
      const py = wy + 0.032;
      if (tr && tr.on) {
        const dx = wx - tr.x, dz = wz - tr.z;
        const dist2 = dx * dx + dz * dz;
        if (dist2 < 0.04) return;
        if (dist2 > 18) {
          tr.x = wx; tr.y = py; tr.z = wz;
          return;
        }
        const len = Math.sqrt(dist2);
        const sx = (-dz / len) * (width * 0.5);
        const sz = (dx / len) * (width * 0.5);

        const idx = skidHead;
        skidHead = (skidHead + 1) % MAX_SKIDS;
        skidAges[idx] = 0;
        skidActive[idx] = 1;

        const base = idx * 18;
        const p0x = tr.x - sx, p0z = tr.z - sz;
        const p1x = tr.x + sx, p1z = tr.z + sz;
        const p2x = wx + sx,   p2z = wz + sz;
        const p3x = wx - sx,   p3z = wz - sz;

        // Tri 1: p0, p3, p2 | Tri 2: p0, p2, p1
        skidPos[base + 0] = p0x; skidPos[base + 1] = tr.y; skidPos[base + 2] = p0z;
        skidPos[base + 3] = p3x; skidPos[base + 4] = py;   skidPos[base + 5] = p3z;
        skidPos[base + 6] = p2x; skidPos[base + 7] = py;   skidPos[base + 8] = p2z;
        skidPos[base + 9] = p0x; skidPos[base + 10] = tr.y; skidPos[base + 11] = p0z;
        skidPos[base + 12] = p2x; skidPos[base + 13] = py;  skidPos[base + 14] = p2z;
        skidPos[base + 15] = p1x; skidPos[base + 16] = tr.y; skidPos[base + 17] = p1z;

        for (let k = 0; k < 18; k++) skidCol[base + k] = 0.08;
        skidDirty = true;
      }
      if (!tr) { tr = { x: wx, y: py, z: wz, on: true }; skidTrack.set(key, tr); }
      else { tr.x = wx; tr.y = py; tr.z = wz; tr.on = true; }
    }

    // --- B. PARTÍCULAS (FUMO DE PNEU, FUMO DO CAPÔ, FOGO, FAÍSCAS, VIDRO) ---
    const texSmoke = createPuffTexture(THREE, "smoke");
    const texSpark = createPuffTexture(THREE, "spark");
    const texFire = createPuffTexture(THREE, "fire");
    const texGlass = createPuffTexture(THREE, "glass");
    const MAX_PARTICLES = 260;
    const particles = [];

    function spawnParticle(cfg) {
      let pt = null;
      if (particles.length < MAX_PARTICLES) {
        const mat = new THREE.SpriteMaterial({
          map: cfg.tex, color: cfg.color, transparent: true, opacity: cfg.alpha0,
          depthWrite: false, blending: cfg.additive ? THREE.AdditiveBlending : THREE.NormalBlending
        });
        const sp = new THREE.Sprite(mat);
        scene.add(sp);
        pt = { sp, mat, active: true };
        particles.push(pt);
      } else {
        // Reutiliza a partícula mais antiga/inativa
        pt = particles.find(p => !p.active) || particles[0];
        pt.mat.map = cfg.tex;
        pt.mat.color.setHex(cfg.color);
        pt.mat.blending = cfg.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
        pt.mat.needsUpdate = true;
        pt.sp.visible = true;
        pt.active = true;
      }
      pt.px = cfg.x; pt.py = cfg.y; pt.pz = cfg.z;
      pt.vx = cfg.vx; pt.vy = cfg.vy; pt.vz = cfg.vz;
      pt.life = cfg.life; pt.maxLife = cfg.life;
      pt.s0 = cfg.s0; pt.s1 = cfg.s1;
      pt.alpha0 = cfg.alpha0;
      pt.grav = cfg.grav || 0;
      pt.drag = cfg.drag || 1.2;
      pt.bounce = !!cfg.bounce;
      pt.sp.position.set(pt.px, pt.py, pt.pz);
      pt.sp.scale.set(pt.s0, pt.s0, 1);
      pt.mat.opacity = pt.alpha0;
    }

    function burstTireSmoke(x, y, z, vx = 0, vz = 0, count = 2) {
      for (let i = 0; i < count; i++) {
        spawnParticle({
          tex: texSmoke, color: 0xd8dde4, alpha0: 0.42, additive: false,
          x: x + (Math.random() - 0.5) * 0.22,
          y: y + 0.08,
          z: z + (Math.random() - 0.5) * 0.22,
          vx: vx * 0.22 + (Math.random() - 0.5) * 0.9,
          vy: 0.55 + Math.random() * 0.75,
          vz: vz * 0.22 + (Math.random() - 0.5) * 0.9,
          s0: 0.36, s1: 1.45 + Math.random() * 0.55,
          life: 0.95 + Math.random() * 0.55,
          grav: -0.25, drag: 1.4
        });
      }
    }

    function burstHoodSmoke(x, y, z, darkLevel = 0.3) {
      // darkLevel: 0 (vapor claro) -> 1 (fumo preto denso)
      const cVal = Math.round(clamp(215 - darkLevel * 185, 22, 220));
      const hex = (cVal << 16) | (cVal << 8) | cVal;
      spawnParticle({
        tex: texSmoke, color: hex, alpha0: 0.36 + darkLevel * 0.34, additive: false,
        x: x + (Math.random() - 0.5) * 0.35,
        y: y + 0.08,
        z: z + (Math.random() - 0.5) * 0.35,
        vx: (Math.random() - 0.5) * 0.65,
        vy: 1.15 + Math.random() * 0.85,
        vz: (Math.random() - 0.5) * 0.65,
        s0: 0.42, s1: 1.75 + darkLevel * 0.85,
        life: 1.4 + Math.random() * 0.9,
        grav: -0.35, drag: 0.8
      });
    }

    function burstHoodFire(x, y, z) {
      spawnParticle({
        tex: texFire, color: 0xff9b35, alpha0: 0.88, additive: true,
        x: x + (Math.random() - 0.5) * 0.30,
        y: y + 0.05,
        z: z + (Math.random() - 0.5) * 0.30,
        vx: (Math.random() - 0.5) * 0.45,
        vy: 1.4 + Math.random() * 1.1,
        vz: (Math.random() - 0.5) * 0.45,
        s0: 0.58, s1: 0.14,
        life: 0.38 + Math.random() * 0.25,
        grav: -0.6, drag: 1.0
      });
    }

    function burstSparks(x, y, z, nx, nz, count = 12) {
      for (let i = 0; i < count; i++) {
        const sp = 2.8 + Math.random() * 7.2;
        spawnParticle({
          tex: texSpark, color: 0xffd27a, alpha0: 0.96, additive: true,
          x, y, z,
          vx: (nx + (Math.random() - 0.5) * 1.3) * sp,
          vy: 1.6 + Math.random() * 4.4,
          vz: (nz + (Math.random() - 0.5) * 1.3) * sp,
          s0: 0.16, s1: 0.04,
          life: 0.28 + Math.random() * 0.34,
          grav: 11.5, drag: 0.7, bounce: true
        });
      }
    }

    function burstGlass(x, y, z, nx, nz, count = 10) {
      for (let i = 0; i < count; i++) {
        const sp = 2.0 + Math.random() * 4.8;
        spawnParticle({
          tex: texGlass, color: 0xdaf2ff, alpha0: 0.85, additive: false,
          x: x + (Math.random() - 0.5) * 0.35,
          y: y + 0.15,
          z: z + (Math.random() - 0.5) * 0.35,
          vx: (nx + (Math.random() - 0.5) * 1.4) * sp,
          vy: 1.8 + Math.random() * 3.2,
          vz: (nz + (Math.random() - 0.5) * 1.4) * sp,
          s0: 0.11, s1: 0.07,
          life: 0.85 + Math.random() * 0.65,
          grav: 13.0, drag: 0.35, bounce: true
        });
      }
    }

    // --- C. PEÇAS 3D DESTACADAS DO CARRO (CAEM E QUICAM NO ASFALTO!) ---
    const MAX_DEBRIS = 45;
    const debrisList = [];

    function spawnDetachedPart(partObj, carVelX, carVelZ, nx, nz, impactSpeed) {
      if (!partObj || partObj.state === "detached") return;
      partObj.state = "detached";
      const holder = partObj.holder;
      holder.updateMatrixWorld(true);
      const wp = new THREE.Vector3();
      const wq = new THREE.Quaternion();
      const ws = new THREE.Vector3();
      holder.matrixWorld.decompose(wp, wq, ws);

      if (holder.parent) holder.parent.remove(holder);
      holder.position.copy(wp);
      holder.quaternion.copy(wq);
      holder.scale.copy(ws);
      scene.add(holder);

      const kick = Math.min(11, 2.6 + impactSpeed * 0.42);
      const deb = {
        obj: holder,
        vx: carVelX * 0.55 + nx * kick + (Math.random() - 0.5) * 2.8,
        vy: 2.2 + Math.min(4.8, impactSpeed * 0.24) + Math.random() * 1.6,
        vz: carVelZ * 0.55 + nz * kick + (Math.random() - 0.5) * 2.8,
        rx: (Math.random() - 0.5) * 8.5,
        ry: (Math.random() - 0.5) * 7.5,
        rz: (Math.random() - 0.5) * 8.5,
        halfH: 0.07,
        age: 0,
        settled: false
      };
      debrisList.push(deb);
      if (debrisList.length > MAX_DEBRIS) {
        const old = debrisList.shift();
        if (old && old.obj && old.obj.parent) old.obj.parent.remove(old.obj);
      }
    }

    // --- D. CAMERA SHAKE DE IMPACTO ---
    let shakeAmt = 0;
    function addShake(amount) { shakeAmt = Math.min(1.4, shakeAmt + amount); }
    function getShakeOffset(elapsed) {
      if (shakeAmt < 0.004) return { x: 0, y: 0, z: 0 };
      const a = shakeAmt * 0.18;
      return {
        x: Math.sin(elapsed * 58) * a,
        y: Math.cos(elapsed * 67) * a * 0.75,
        z: Math.sin(elapsed * 49 + 1.4) * a
      };
    }

    function update(dt) {
      shakeAmt *= Math.exp(-dt * 4.5);
      if (shakeAmt < 0.002) shakeAmt = 0;

      // Fade gradual das marcas de pneu após 50s
      let anySkidChange = skidDirty;
      skidDirty = false;
      for (let i = 0; i < MAX_SKIDS; i++) {
        if (!skidActive[i]) continue;
        skidAges[i] += dt;
        if (skidAges[i] > 140) {
          skidActive[i] = 0;
          const base = i * 18;
          for (let k = 0; k < 18; k++) skidPos[base + k] = 0;
          anySkidChange = true;
        }
      }
      if (anySkidChange) {
        skidGeo.attributes.position.needsUpdate = true;
        skidGeo.attributes.color.needsUpdate = true;
      }

      // Atualizar partículas
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        if (!pt.active) continue;
        pt.life -= dt;
        if (pt.life <= 0) {
          pt.active = false;
          pt.sp.visible = false;
          continue;
        }
        const damp = Math.exp(-pt.drag * dt);
        pt.vy -= pt.grav * dt;
        pt.vx *= damp; pt.vy *= damp; pt.vz *= damp;
        pt.px += pt.vx * dt; pt.py += pt.vy * dt; pt.pz += pt.vz * dt;
        const gy = groundAt(pt.px, pt.pz) + 0.03;
        if (pt.bounce && pt.py < gy && pt.vy < 0) {
          pt.py = gy;
          pt.vy *= -0.35;
          pt.vx *= 0.62; pt.vz *= 0.62;
        }
        const t = 1 - pt.life / pt.maxLife;
        const sc = pt.s0 + (pt.s1 - pt.s0) * t;
        pt.sp.position.set(pt.px, pt.py, pt.pz);
        pt.sp.scale.set(sc, sc, 1);
        const fadeIn = Math.min(1, t / 0.12);
        pt.mat.opacity = pt.alpha0 * fadeIn * (1 - t);
      }

      // Atualizar peças 3D soltas no asfalto
      for (let i = 0; i < debrisList.length; i++) {
        const d = debrisList[i];
        d.age += dt;
        if (d.settled) continue;
        d.vy -= 16.5 * dt;
        d.obj.position.x += d.vx * dt;
        d.obj.position.y += d.vy * dt;
        d.obj.position.z += d.vz * dt;
        d.obj.rotation.x += d.rx * dt;
        d.obj.rotation.y += d.ry * dt;
        d.obj.rotation.z += d.rz * dt;
        const gy = groundAt(d.obj.position.x, d.obj.position.z) + d.halfH;
        if (d.obj.position.y <= gy) {
          d.obj.position.y = gy;
          if (Math.abs(d.vy) > 0.85) {
            d.vy = -d.vy * 0.36;
          } else {
            d.vy = 0;
          }
          d.vx *= 0.72; d.vz *= 0.72;
          d.rx *= 0.55; d.ry *= 0.55; d.rz *= 0.55;
          if (Math.hypot(d.vx, d.vz) < 0.08 && Math.abs(d.vy) < 0.05) {
            d.settled = true;
          }
        }
      }
    }

    return {
      addSkid,
      burstTireSmoke,
      burstHoodSmoke,
      burstHoodFire,
      burstSparks,
      burstGlass,
      spawnDetachedPart,
      addShake,
      getShakeOffset,
      update,
      getStats: () => ({
        skidHead,
        debrisCount: debrisList.length,
        activeParticles: particles.filter(p => p.active).length
      })
    };
  }

  // ============================================================================
  // 4. DANO PROGRESSIVO COM QUEDA DE PEÇAS & DEGRADAÇÃO MECÂNICA
  // ============================================================================
  function initCarDynamicState(v, vBox, vSize, paintHex, THREE) {
    const tn = getTune(v.kind);
    v.vx = 0;
    v.vz = 0;
    v.angVelY = 0;
    v.steerSmoothed = 0;
    v.gear = 0;
    v.shiftTimer = 0;
    v.rpm = 0.16;
    v.skid = 0;
    v.health = 100;
    v.maxHealth = 100;
    v.crashCooldown = 0;
    v.sputterTimer = 0;
    v.sputterActive = false;
    v.damageSteerBias = 0;
    v.smokeTimer = 0;
    v.headBrokenL = false;
    v.headBrokenR = false;
    v.tailBrokenL = false;
    v.tailBrokenR = false;
    v.wheelSpin = [0, 0, 0, 0];
    v.wheelComp = [0, 0, 0, 0];
    v.wheelSlip = [0, 0, 0, 0];
    v.mass = tn.mass;
    v.vmax = tn.vmax;
    v.accel = tn.accel;
    v.grip = tn.grip;
    v.halfW = vSize.x * 0.48;
    v.halfL = vSize.z * 0.49;
    v.radius = Math.max(1.8, vSize.z * 0.46);
    v.vBox = vBox;
    v.vSize = vSize;
    v.cabinRoofY = (v.modelRoot?.userData?.cabinRoofY !== undefined)
      ? v.modelRoot.userData.cabinRoofY
      : (vBox.max.y - 0.10);
    v.wheelRigs = v.modelRoot?.userData?.wheelRigs || null;
    v.wheelRadius = v.modelRoot?.userData?.wheelRadius || 0.33;
    v.wheelOffsets = [
      { x:  v.halfW * 0.84, z:  v.halfL * 0.64 }, // FL
      { x: -v.halfW * 0.84, z:  v.halfL * 0.64 }, // FR
      { x:  v.halfW * 0.84, z: -v.halfL * 0.64 }, // RL
      { x: -v.halfW * 0.84, z: -v.halfL * 0.64 }  // RR
    ];
    // Seat spec calculado diretamente da altura real da cabine (ZERO cabeça fora do tejadilho!)
    v.seatSpec = {
      kind: "car",
      seatX: vSize.x * 0.21,
      seatY: clamp(v.cabinRoofY - 1.50, -0.44, -0.10),
      seatZ: -0.10,
      doorX: vSize.x * 0.5 + 0.56,
      doorY: 0.0,
      doorZ: -0.10,
      roofClearY: v.cabinRoofY,
      enterDur: 0.78,
      exitDur: 0.54,
      leanMult: 0.055,
      mountTilt: 0.025
    };
    attachBreakableParts(THREE, v, vBox, vSize, paintHex);
  }

  function applyProgressiveDamage(v, impactSpeed, hitWorldX, hitWorldZ, nx, nz, fx, onNotify) {
    if (impactSpeed < 2.6 || v.crashCooldown > 0) return 0;
    v.crashCooldown = 0.24;

    // Dano progressivo suave e satisfatório (vários embates degradam o carro passo a passo até 0%)
    const dmg = clamp((impactSpeed - 2.2) * (impactSpeed - 2.2) * 0.52, 4, 34);
    const prevHealth = v.health;
    v.health = Math.max(0, v.health - dmg);

    // Determinar zona local do embate (frente, trás, esquerda, direita)
    const dx = hitWorldX - v.pos.x, dz = hitWorldZ - v.pos.z;
    const cY = Math.cos(-v.yaw), sY = Math.sin(-v.yaw);
    const lx = dx * cY - dz * sY;
    const lz = dx * sY + dz * cY;
    let zone = "front";
    if (Math.abs(lz) >= Math.abs(lx)) zone = lz >= 0 ? "front" : "rear";
    else zone = lx >= 0 ? "left" : "right";

    // Inclinação/puxar subtil na direção devido a eixo empenado em impactos laterais/frontais
    if (v.health < 78) {
      const sideSign = lx >= 0 ? 1 : -1;
      v.damageSteerBias = clamp(v.damageSteerBias + sideSign * (dmg * 0.0028), -0.18, 0.18);
    }

    // Efeitos de colisão imediatos (faíscas + vidro partido + shake + som)
    const intensity = clamp(impactSpeed / 18, 0.25, 1.0);
    if (fx) {
      fx.burstSparks(hitWorldX, v.pos.y + 0.55, hitWorldZ, nx, nz, Math.round(6 + intensity * 18));
      if (impactSpeed > 7.5) fx.burstGlass(hitWorldX, v.pos.y + 0.72, hitWorldZ, nx, nz, Math.round(5 + intensity * 8));
      fx.addShake(intensity * 0.85);
    }
    if (window.AudioEngine?.playCrash) window.AudioEngine.playCrash(intensity);

    // Partir faróis/farolins individualmente em embates frontais/traseiros
    if (zone === "front" && v.health < 70 && !v.headBrokenL && lx >= -0.15) {
      v.headBrokenL = true;
      if (v.headLensMeshes?.[0]) v.headLensMeshes[0].visible = false;
      if (v.headHaloSprites?.[0]) v.headHaloSprites[0].visible = false;
    }
    if (zone === "front" && v.health < 45 && !v.headBrokenR) {
      v.headBrokenR = true;
      if (v.headLensMeshes?.[1]) v.headLensMeshes[1].visible = false;
      if (v.headHaloSprites?.[1]) v.headHaloSprites[1].visible = false;
    }
    if (zone === "rear" && v.health < 62 && !v.tailBrokenL) {
      v.tailBrokenL = true;
      if (v.tailLensMeshes?.[0]) v.tailLensMeshes[0].visible = false;
    }
    if (zone === "rear" && v.health < 36 && !v.tailBrokenR) {
      v.tailBrokenR = true;
      if (v.tailLensMeshes?.[1]) v.tailLensMeshes[1].visible = false;
    }

    // PEÇAS A SOLTAR-SE E A CAIR PROGRESSIVAMENTE!
    let detachedLabel = null;
    if (v.breakableParts) {
      const partKeys = Object.keys(v.breakableParts);
      for (let i = 0; i < partKeys.length; i++) {
        const pt = v.breakableParts[partKeys[i]];
        if (pt.state === "detached") continue;
        const zoneMatch = (pt.zone === "any" || pt.zone === zone);
        const effHealth = zoneMatch ? (v.health - 10) : v.health;

        if (effHealth <= pt.detachAt && (impactSpeed > 4.2 || v.health <= pt.detachAt - 6)) {
          pt.holder.visible = true;
          if (fx) fx.spawnDetachedPart(pt, v.vx, v.vz, nx, nz, impactSpeed);
          if (window.AudioEngine?.playPartBreak) window.AudioEngine.playPartBreak();
          detachedLabel = pt.label;
          break; // Máximo 1 peça grande destacada por embate para progressão realista!
        } else if (pt.state === "intact" && effHealth <= pt.looseAt) {
          pt.state = "loose";
          pt.holder.visible = true;
          if (pt.isHood) {
            pt.holder.rotation.x = -0.17;
          } else if (pt.isTrunk) {
            pt.holder.rotation.x = 0.22;
          } else if (pt.isDoor) {
            pt.holder.rotation.y = pt.side * 0.24;
          } else {
            pt.holder.rotation.z = (Math.random() < 0.5 ? -1 : 1) * 0.11;
            pt.holder.position.y -= 0.05;
          }
        }
      }
    }

    // Amolgadela visual subtil / escurecimento progressivo em direção a sucata
    if (v.health <= 35 && v.bodyHolder) {
      v.damageBodyRoll = clamp((35 - v.health) / 35 * 0.055, 0, 0.065) * (v.damageSteerBias >= 0 ? 1 : -1);
    }

    if (onNotify) {
      if (v.health <= 0 && prevHealth > 0) {
        onNotify("💥 Motor avariado (0%)! Sai do carro [F] e procura outro.", "warn");
      } else if (detachedLabel) {
        onNotify(`🔧 ${detachedLabel} caiu! Estado do carro: ${Math.round(v.health)}%`, "warn");
      } else if (prevHealth >= 40 && v.health < 40) {
        onNotify(`⚠️ Motor danificado (${Math.round(v.health)}%) — perda de potência e fumo!`, "warn");
      }
    }
    return dmg;
  }

  // ============================================================================
  // 5. FÍSICA DE CONDUÇÃO 2D (DERRAPAGEM PACEJKA, 5 VELOCIDADES, SKIDMARKS)
  // ============================================================================
  function lockOf(v, speedAbs) {
    const wb = v.halfL * 1.28;
    const speed2 = v.vx * v.vx + v.vz * v.vz;
    return Math.atan(wb / (3.45 + speed2 / (0.94 * G * v.grip)));
  }

  function stepDrivenCar(v, input, dt, fx, getGroundYFn, elapsed) {
    const safeDt = Math.min(dt, 0.04);
    if (v.crashCooldown > 0) v.crashCooldown -= safeDt;

    const fwdX = Math.sin(v.yaw), fwdZ = Math.cos(v.yaw);
    const leftX = Math.cos(v.yaw), leftZ = -Math.sin(v.yaw); // +X local = esquerda do carro
    const vLong = v.vx * fwdX + v.vz * fwdZ;
    const vLat = v.vx * leftX + v.vz * leftZ;
    const speed2D = Math.hypot(v.vx, v.vz);

    // Degradação progressiva do motor consoante a saúde do carro (100% -> 0%)
    const hpRatio = v.health / 100;
    const dead = v.health <= 0.5;
    const powerMul = dead ? 0 : (0.30 + 0.70 * Math.pow(hpRatio, 0.72));
    const effVmax = v.vmax * (dead ? 0 : (0.36 + 0.64 * Math.pow(hpRatio, 0.62)));

    // Falhas de ignição (sputter) quando o carro está muito danificado (<55%)
    v.sputterActive = false;
    if (!dead && v.health < 55 && input.throttle > 0.1) {
      v.sputterTimer -= safeDt;
      if (v.sputterTimer <= 0) {
        const severity = (55 - v.health) / 55;
        v.sputterTimer = 0.25 + (1 - severity) * 0.95 + Math.random() * 0.45;
        v.sputterHold = 0.08 + severity * 0.16;
      }
      if (v.sputterHold > 0) {
        v.sputterHold -= safeDt;
        v.sputterActive = true;
      }
    }

    const thr = (dead || v.sputterActive) ? 0 : clamp(input.throttle, 0, 1);
    const brk = clamp(input.brake, 0, 1);
    const hb = !!input.handbrake;
    const steerRaw = clamp(input.steer, -1, 1); // +1 esquerda, -1 direita

    // Direção progressiva (suavizada e sensível à velocidade)
    const steerNonLin = steerRaw * (0.55 + 0.45 * Math.abs(steerRaw));
    const fastFactor = clamp((speed2D - 5) / 22, 0, 1);
    const steerRate = Math.abs(steerRaw) < 0.05 ? (12 - 3 * fastFactor) : (16 - 7 * fastFactor);
    v.steerSmoothed += (steerNonLin - v.steerSmoothed) * Math.min(1, steerRate * safeDt);

    // Aplica leve desvio de direção quando o eixo está empenado pelo dano!
    const effSteer = clamp(v.steerSmoothed + (speed2D > 1.5 ? v.damageSteerBias : 0), -1, 1);
    const slide = clamp((Math.abs(vLat) / Math.max(speed2D, 3.0) - 0.08) * 3.0, 0, 1);
    let delta = effSteer * lockOf(v, Math.abs(vLong));
    // Contra-brecagem subtil automática para drifts controláveis e cinematográficos!
    if (vLong > 3.0 && !hb) {
      const beta = Math.atan2(vLat, vLong);
      delta += clamp(-beta * (0.38 + 0.10 * slide), -0.20, 0.20);
      delta = clamp(delta, -0.58, 0.58);
    }

    // Força do motor e travagem (caixa de 5 mudanças!)
    const reversing = (brk > 0.05 && thr < 0.05 && vLong < 0.6 && !hb && !dead);
    const brakingNow = (brk > 0.05 && vLong >= 0.6) || (thr > 0.05 && vLong <= -0.6);

    let aLong = 0;
    if (reversing) {
      const revScale = clamp(1 - (vLong * vLong) / 85, 0, 1);
      aLong = -0.44 * v.accel * brk * revScale * powerMul;
    } else if (thr > 0.05 && vLong > -0.6 && v.shiftTimer <= 0.08) {
      const topScale = clamp(1 - (vLong * vLong) / Math.max(25, effVmax * effVmax), 0, 1);
      const gearBoost = 1 + 0.34 * (1 - v.gear / 4);
      aLong = v.accel * thr * topScale * gearBoost * powerMul;
      const cornerLoad = Math.abs(effSteer) * clamp((speed2D - 4) / 9, 0, 1);
      aLong *= (1 - 0.26 * cornerLoad - 0.14 * slide);
    } else if (brakingNow) {
      aLong = -(vLong >= 0 ? 1 : -1) * Math.max(brk, thr) * 18.5;
    }

    // Forças por eixo (dianteiro com direção + traseiro com tração & travão de mão!)
    const wheelHalfL = v.halfL * 0.64;
    const vLatFront = vLat + v.angVelY * wheelHalfL;
    const vLatRear = vLat - v.angVelY * wheelHalfL;

    // Ângulo de deriva dianteiro e traseiro (Pacejka `gripCurve`!)
    const muF = v.grip * 1.12 * G;
    const muR = (hb ? v.grip * 0.34 : v.grip * 1.04) * G;

    const slipF = (vLatFront - Math.tan(delta) * vLong) / Math.max(Math.abs(vLong), 2.4);
    const slipR = vLatRear / Math.max(Math.abs(vLong), 2.4);
    const xsF = Math.abs(slipF) / 0.18;
    const xsR = Math.abs(slipR) / (hb ? 0.12 : 0.21);

    let latForceF = -Math.sign(slipF) * muF * 0.56 * gripCurve(xsF);
    let latForceR = -Math.sign(slipR) * muR * 0.56 * gripCurve(xsR);
    // Clamping para nunca oscilar a baixa velocidade
    const maxStopF = Math.abs(vLatFront) / Math.max(safeDt, 0.01) * 0.55;
    const maxStopR = Math.abs(vLatRear) / Math.max(safeDt, 0.01) * 0.55;
    latForceF = clamp(latForceF, -maxStopF, maxStopF);
    latForceR = clamp(latForceR, -maxStopR, maxStopR);

    // Travão de mão abranda longitudinalmente e solta a traseira para drift!
    if (hb) {
      const hbDecel = Math.min(Math.abs(vLong) / Math.max(safeDt, 0.01), 7.8);
      aLong -= Math.sign(vLong) * hbDecel;
    }

    // Resistência aerodinâmica + rolamento + travão motor
    const drag = 0.00038 * speed2D * speed2D + (thr < 0.05 && !reversing ? 0.85 : 0.28);
    let newVLong = vLong + aLong * safeDt;
    let newVLat = vLat + (latForceF + latForceR) * safeDt;
    const dragStep = Math.min(Math.abs(newVLong), drag * safeDt);
    newVLong -= Math.sign(newVLong) * dragStep;
    if (Math.abs(newVLong) < 0.06 && thr < 0.05 && !reversing) newVLong = 0;

    // Momento de guinada (yaw torque dos pneus + controlo de drift no travão de mão!)
    const yawAcc = ((latForceF - latForceR) * wheelHalfL) / (v.halfL * 1.15);
    const steerYawBoost = (hb && speed2D > 3.5) ? (effSteer * 3.1 * Math.sign(vLong || 1)) : 0;
    v.angVelY += (yawAcc + steerYawBoost) * safeDt;
    const yawDamp = hb ? 1.85 : (3.6 + 3.2 * slide);
    v.angVelY *= Math.exp(-yawDamp * safeDt);
    // Direção direta fiável a baixa velocidade (estacionamento/manobras suaves!)
    if (speed2D < 4.5 && Math.abs(vLong) > 0.15) {
      const ackermann = (vLong / Math.max(2.2, v.halfL * 1.35)) * Math.tan(delta);
      v.angVelY += (ackermann - v.angVelY) * Math.min(1, safeDt * 9);
    }
    v.angVelY = clamp(v.angVelY, -3.4, 3.4);

    // Integrar orientação e posição no mundo
    v.yaw += v.angVelY * safeDt;
    const nFwdX = Math.sin(v.yaw), nFwdZ = Math.cos(v.yaw);
    const nLeftX = Math.cos(v.yaw), nLeftZ = -Math.sin(v.yaw);
    v.vx = nFwdX * newVLong + nLeftX * newVLat;
    v.vz = nFwdZ * newVLong + nLeftZ * newVLat;
    v.speed = newVLong;

    v.pos.x += v.vx * safeDt;
    v.pos.z += v.vz * safeDt;

    // Caixa automática de 5 velocidades & conta-rotações (RPM)
    const gv = effVmax * GEAR_FRAC[v.gear];
    if (v.shiftTimer > 0) v.shiftTimer -= safeDt;
    if (v.shiftTimer <= 0 && !dead) {
      const vPos = Math.max(0, newVLong);
      if (v.gear < 4 && vPos > gv * 0.92 && thr > 0.1) { v.gear++; v.shiftTimer = 0.20; }
      else if (v.gear > 0 && vPos < effVmax * GEAR_FRAC[v.gear - 1] * 0.74) v.gear--;
    }
    const burnout = (thr > 0.65 && Math.abs(newVLong) < 8.0 && (hb || Math.abs(effSteer) > 0.65) && !dead);
    const curGv = Math.max(3, effVmax * GEAR_FRAC[v.gear]);
    const spdU = reversing ? Math.abs(newVLong) / 9.5 : Math.max(0, newVLong) / curGv;
    let targetRpm = dead ? 0.0 : (0.16 + 0.84 * clamp(Math.max(spdU, v.gear === 0 ? thr * 0.45 : 0), 0, 1.05));
    if (burnout) targetRpm = Math.max(targetRpm, 0.86);
    if (v.shiftTimer > 0) targetRpm *= 0.78;
    v.rpm += (targetRpm - v.rpm) * Math.min(1, (targetRpm > v.rpm ? 9 : 13) * safeDt);

    // Índice de derrapagem dos pneus (0..1) -> alimenta marcas de pneu, fumo e chiar!
    const slipFrontVal = xsF * (speed2D > 2.8 ? 1 : 0) + (brakingNow && speed2D > 7 ? 1.25 : 0);
    const slipRearVal = xsR * (speed2D > 2.4 ? 1 : 0) + (hb && speed2D > 2.2 ? 1.65 : 0) + (burnout ? 1.55 : 0);
    v.wheelSlip[0] = slipFrontVal;
    v.wheelSlip[1] = slipFrontVal;
    v.wheelSlip[2] = slipRearVal;
    v.wheelSlip[3] = slipRearVal;
    const rawSkid = clamp((Math.max(slipFrontVal, slipRearVal) - 0.95) / 0.75, 0, 1);
    v.skid += (rawSkid - v.skid) * Math.min(1, 14 * safeDt);

    // Suspensão dinâmica (pitch em aceleração/travagem, roll centrífugo em curvas, trepidação ao passar em passeios!)
    const targetGy = getGroundYFn ? getGroundYFn(v.pos.x, v.pos.z) : 0.06;
    const prevGy = v.lastGroundY !== undefined ? v.lastGroundY : targetGy;
    const curbBump = (targetGy - prevGy) * 4.5;
    v.lastGroundY = targetGy;
    v.pos.y += (targetGy - v.pos.y) * Math.min(1, safeDt * 14);

    const targetRoll = clamp((-newVLat * 0.020 - effSteer * clamp(speed2D / 18, 0, 1) * 0.065) + (v.damageBodyRoll || 0), -0.14, 0.14);
    const targetPitch = clamp((-aLong * 0.0052) + curbBump * 0.08, -0.09, 0.09);
    v.roll += (targetRoll - v.roll) * Math.min(1, safeDt * 8.5);
    v.pitch += (targetPitch - v.pitch) * Math.min(1, safeDt * 8.5);
    v.bodyHolder.rotation.z = v.roll;
    v.bodyHolder.rotation.x = v.pitch;

    // Animação real das 4 rodas (viragem nas dianteiras, rotação com velocidade/travão/burnout, compressão!)
    const wr = v.wheelRadius || 0.33;
    for (let w = 0; w < 4; w++) {
      const isFront = w < 2;
      const locked = (hb && !isFront) || (brakingNow && speed2D > 8.5);
      const spinRate = locked ? 0 : (burnout && !isFront ? (newVLong + 10) / wr : newVLong / wr);
      v.wheelSpin[w] = (v.wheelSpin[w] + spinRate * safeDt) % (Math.PI * 2);

      const isLeft = (w % 2 === 0);
      const compTarget = clamp((isLeft ? -v.roll : v.roll) * 0.55 + (isFront ? v.pitch : -v.pitch) * 0.45, -0.06, 0.06);
      v.wheelComp[w] += (compTarget - v.wheelComp[w]) * Math.min(1, safeDt * 18);

      if (v.wheelRigs && v.wheelRigs[w]) {
        const rig = v.wheelRigs[w];
        rig.steerGroup.rotation.y = isFront ? delta : 0;
        rig.steerGroup.position.y = rig.baseY + v.wheelComp[w];
        rig.spinGroup.rotation.x = v.wheelSpin[w];
      }
    }

    // Marcas de pneu no chão (skidmarks) + fumo a sair diretamente dos pneus a deslizar!
    if (fx) {
      const cY = Math.cos(v.yaw), sY = Math.sin(v.yaw);
      for (let w = 0; w < 4; w++) {
        const off = v.wheelOffsets[w];
        const wx = v.pos.x + cY * off.x + sY * off.z;
        const wz = v.pos.z - sY * off.x + cY * off.z;
        const wy = getGroundYFn ? getGroundYFn(wx, wz) : v.pos.y;
        const isRear = w >= 2;
        const skidding = (v.wheelSlip[w] > 0.74 && speed2D > 1.8)
          || (hb && isRear && speed2D > 1.6)
          || (brakingNow && speed2D > 5.0)
          || (burnout && isRear);
        fx.addSkid(`${v.id}_w${w}`, wx, wy, wz, 0.27, skidding);
        if (skidding && (v.skid > 0.20 || (hb && isRear && speed2D > 2.2) || burnout) && Math.random() < (0.52 + v.skid * 0.42)) {
          fx.burstTireSmoke(wx, wy, wz, -v.vx, -v.vz, burnout || hb ? 2 : 1);
        }
      }
    }

    // Capô solto abana com o vento da velocidade!
    if (v.breakableParts?.hood && v.breakableParts.hood.state === "loose") {
      v.breakableParts.hood.holder.rotation.x = -0.15 - Math.min(0.24, speed2D * 0.009) - Math.abs(Math.sin(elapsed * 18)) * 0.06;
    }
    if (v.breakableParts?.doorL && v.breakableParts.doorL.state === "loose") {
      v.breakableParts.doorL.holder.rotation.y = 0.22 + Math.sin(elapsed * 5 + v.angVelY) * 0.14;
    }
    if (v.breakableParts?.doorR && v.breakableParts.doorR.state === "loose") {
      v.breakableParts.doorR.holder.rotation.y = -0.22 + Math.sin(elapsed * 5 - v.angVelY) * 0.14;
    }

    return { vLong: newVLong, vLat: newVLat, speed2D, brakingNow, reversing, delta };
  }

  // Atualiza fumo/fogo do capô e pirilampo da polícia em TODOS os carros
  function updateCarVisualEffects(v, dt, elapsed, fx) {
    if (v.policeStrobe && v.breakableParts?.roofSign?.state !== "detached" && v.health > 15) {
      const ph = (elapsed * 3.0) % 1.0;
      const rOn = (ph < 0.16 || (ph > 0.24 && ph < 0.40));
      const bOn = ((ph > 0.50 && ph < 0.66) || (ph > 0.74 && ph < 0.90));
      v.policeStrobe.redMat.color.setHex(rOn ? 0xff2233 : 0x440b10);
      v.policeStrobe.blueMat.color.setHex(bOn ? 0x2299ff : 0x0b2544);
    }

    // Fumo progressivo do motor consoante o dano (<75% vapor claro -> <45% fumo cinza/preto -> <20% fumo preto + chamas!)
    if (fx && v.health < 75) {
      v.smokeTimer = (v.smokeTimer || 0) - dt;
      const interval = v.health < 20 ? 0.065 : (v.health < 45 ? 0.10 : 0.17);
      if (v.smokeTimer <= 0) {
        v.smokeTimer = interval;
        const fwdX = Math.sin(v.yaw), fwdZ = Math.cos(v.yaw);
        const hx = v.pos.x + fwdX * (v.halfL * 0.65);
        const hy = v.pos.y + (v.vSize ? v.vSize.y * 0.62 : 0.85);
        const hz = v.pos.z + fwdZ * (v.halfL * 0.65);
        const darkLevel = clamp((75 - v.health) / 75, 0.08, 1.0);
        fx.burstHoodSmoke(hx, hy, hz, darkLevel);
        if (v.health < 20 && v.health > 0 && Math.random() < 0.6) {
          fx.burstHoodFire(hx, hy, hz);
        }
      }
    }

    // Rodas a rodar nos carros AI simples sem agente de condução próprio
    if (v.ai && !v.aiAgent && v.wheelRigs && Math.abs(v.speed) > 0.1) {
      const wr = v.wheelRadius || 0.33;
      for (let w = 0; w < 4; w++) {
        v.wheelSpin[w] = (v.wheelSpin[w] + (v.speed / wr) * dt) % (Math.PI * 2);
        v.wheelRigs[w].spinGroup.rotation.x = v.wheelSpin[w];
      }
    }
  }

  // ============================================================================
  // 6. COLISÕES OBB/SAT (CARRO-MUNDO & CARRO-CARRO)
  // ============================================================================
  function satOBB(ax, az, afx, afz, alx, alz, ahl, ahw, bx, bz, bfx, bfz, blx, blz, bhl, bhw) {
    const axes = [
      [afx, afz], [alx, alz], [bfx, bfz], [blx, blz]
    ];
    const dx = ax - bx, dz = az - bz;
    let best = 1e9, nx = 1, nz = 0;
    for (let i = 0; i < 4; i++) {
      const ex = axes[i][0], ez = axes[i][1];
      const ra = ahl * Math.abs(afx * ex + afz * ez) + ahw * Math.abs(alx * ex + alz * ez);
      const rb = bhl * Math.abs(bfx * ex + bfz * ez) + bhw * Math.abs(blx * ex + blz * ez);
      const dist = dx * ex + dz * ez;
      const ov = ra + rb - Math.abs(dist);
      if (ov <= 0) return null;
      if (ov < best) {
        best = ov;
        const sgn = dist < 0 ? -1 : 1;
        nx = ex * sgn; nz = ez * sgn;
      }
    }
    return { nx, nz, depth: best };
  }

  function resolveCarWorldCollisions(v, queryCollidersNear, fx, onNotify) {
    const cols = queryCollidersNear(v.pos.x, v.pos.z, v.halfL + v.halfW + 1.8);
    const fxv = Math.sin(v.yaw), fzv = Math.cos(v.yaw);
    const lxv = Math.cos(v.yaw), lzv = -Math.sin(v.yaw);
    const topY = v.pos.y + (v.vSize ? v.vSize.y : 1.45);

    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.maxY < v.pos.y + 0.28 || c.minY > topY) continue;
      const bcx = (c.minX + c.maxX) * 0.5, bcz = (c.minZ + c.maxZ) * 0.5;
      const bhw = (c.maxX - c.minX) * 0.5, bhl = (c.maxZ - c.minZ) * 0.5;
      const hit = satOBB(v.pos.x, v.pos.z, fxv, fzv, lxv, lzv, v.halfL, v.halfW, bcx, bcz, 0, 1, 1, 0, bhl, bhw);
      if (!hit) continue;

      v.pos.x += hit.nx * (hit.depth + 0.015);
      v.pos.z += hit.nz * (hit.depth + 0.015);

      const vn = v.vx * hit.nx + v.vz * hit.nz;
      if (vn < 0) {
        const impactSpd = -vn;
        const hitX = clamp(v.pos.x - hit.nx * v.halfW, c.minX, c.maxX);
        const hitZ = clamp(v.pos.z - hit.nz * v.halfW, c.minZ, c.maxZ);
        const rx = hitX - v.pos.x, rz = hitZ - v.pos.z;
        const rest = 0.22;
        v.vx -= (1 + rest) * vn * hit.nx;
        v.vz -= (1 + rest) * vn * hit.nz;
        // Atrito tangencial na raspagem contra a parede
        const tx = -hit.nz, tz = hit.nx;
        const vt = v.vx * tx + v.vz * tz;
        v.vx -= vt * 0.22 * tx;
        v.vz -= vt * 0.22 * tz;
        // Torque angular realista ao bater de canto
        const torqueSign = rz * hit.nx - rx * hit.nz;
        v.angVelY += clamp(torqueSign * impactSpd * 0.28, -2.5, 2.5);
        v.speed = v.vx * fxv + v.vz * fzv;
        v.pitch = clamp(v.pitch + impactSpd * 0.012, -0.14, 0.14);

        applyProgressiveDamage(v, impactSpd, hitX, hitZ, hit.nx, hit.nz, fx, onNotify);
      }
    }
  }

  function resolveCarVsCarCollisions(activeCar, allVehicles, fx, onNotify) {
    const afx = Math.sin(activeCar.yaw), afz = Math.cos(activeCar.yaw);
    const alx = Math.cos(activeCar.yaw), alz = -Math.sin(activeCar.yaw);

    for (let i = 0; i < allVehicles.length; i++) {
      const other = allVehicles[i];
      if (other === activeCar || Math.abs(other.pos.y - activeCar.pos.y) > 1.5) continue;
      if (Math.abs(other.pos.x - activeCar.pos.x) > 6.5 || Math.abs(other.pos.z - activeCar.pos.z) > 6.5) continue;

      const bfx = Math.sin(other.yaw), bfz = Math.cos(other.yaw);
      const blx = Math.cos(other.yaw), blz = -Math.sin(other.yaw);
      const hit = satOBB(
        activeCar.pos.x, activeCar.pos.z, afx, afz, alx, alz, activeCar.halfL, activeCar.halfW,
        other.pos.x, other.pos.z, bfx, bfz, blx, blz, other.halfL, other.halfW
      );
      if (!hit) continue;

      const ma = activeCar.mass || 1300;
      const mb = other.mass || 1300;
      const tot = ma + mb;
      activeCar.pos.x += hit.nx * (hit.depth + 0.02) * (mb / tot);
      activeCar.pos.z += hit.nz * (hit.depth + 0.02) * (mb / tot);
      other.pos.x -= hit.nx * (hit.depth + 0.02) * (ma / tot);
      other.pos.z -= hit.nz * (hit.depth + 0.02) * (ma / tot);

      const ovx = other.ai ? (other.dirX * other.speed) : (other.vx || 0);
      const ovz = other.ai ? (other.dirZ * other.speed) : (other.vz || 0);
      const rvx = activeCar.vx - ovx;
      const rvz = activeCar.vz - ovz;
      const vn = rvx * hit.nx + rvz * hit.nz;
      if (vn >= 0) continue;

      const impactSpd = -vn;
      const j = -(1.25) * vn / (1 / ma + 1 / mb);
      activeCar.vx += (hit.nx * j) / ma;
      activeCar.vz += (hit.nz * j) / ma;
      other.vx = ovx - (hit.nx * j) / mb;
      other.vz = ovz - (hit.nz * j) / mb;
      other.knockVelTimer = 1.4; // Permite ao carro estacionado/AI deslizar com o embate!
      other.angVelY = (other.angVelY || 0) + (Math.random() - 0.5) * Math.min(2.4, impactSpd * 0.25);

      const hitX = (activeCar.pos.x + other.pos.x) * 0.5;
      const hitZ = (activeCar.pos.z + other.pos.z) * 0.5;
      activeCar.speed = activeCar.vx * afx + activeCar.vz * afz;

      applyProgressiveDamage(activeCar, impactSpd, hitX, hitZ, hit.nx, hit.nz, fx, onNotify);
      applyProgressiveDamage(other, impactSpd * 0.85, hitX, hitZ, -hit.nx, -hit.nz, fx, null);
    }
  }

  // ============================================================================
  // 7. ATROPELAMENTO REALISTA DE PEÕES (IMPACTO, VOO, QUEDA E LEVANTAR!)
  // ============================================================================
  function checkCarVsPedestrians(car, npcs, fx, onHitNPC) {
    const sp = Math.hypot(car.vx || 0, car.vz || 0);
    if (sp < 2.2) return;
    const fxv = Math.sin(car.yaw), fzv = Math.cos(car.yaw);
    const lxv = Math.cos(car.yaw), lzv = -Math.sin(car.yaw);
    const hl = car.halfL + 0.34, hw = car.halfW + 0.32;

    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (!npc || !npc.group || !npc.group.visible || npc.inCar) continue;
      if (npc.knockHitCd > 0 || npc.knockState === "airborne") continue;
      if (Math.abs(npc.pos.y - car.pos.y) > 1.8) continue;

      const dx = npc.pos.x - car.pos.x;
      const dz = npc.pos.z - car.pos.z;
      if (Math.abs(dx) > 5.5 || Math.abs(dz) > 5.5) continue;
      const along = dx * fxv + dz * fzv;
      const lat = dx * lxv + dz * lzv;
      if (Math.abs(along) > hl || Math.abs(lat) > hw) continue;

      // Impacto confirmado! Calcula direção de projeção (para a frente + lado + cima sobre o capô)
      const dirX = car.vx / sp, dirZ = car.vz / sp;
      const sideSign = lat >= 0 ? 1 : -1;
      const launchSpd = clamp(sp * 0.88, 3.2, 16.5);
      npc.knockState = "airborne";
      npc.knockHitCd = 0.75;
      npc.knockVx = dirX * launchSpd + lxv * sideSign * (1.2 + sp * 0.16);
      npc.knockVy = 2.4 + clamp(sp * 0.22, 0.5, 4.4);
      npc.knockVz = dirZ * launchSpd + lzv * sideSign * (1.2 + sp * 0.16);
      npc.knockPitch = 0;
      npc.knockRoll = 0;
      npc.knockPitchVel = (along >= 0 ? -1 : 1) * (4.5 + sp * 0.28);
      npc.knockRollVel = sideSign * (2.6 + Math.random() * 2.5);
      npc.knockDownTimer = clamp(2.4 + sp * 0.12, 2.4, 4.8);
      npc.knockGetupT = 0;
      npc.flinchTimer = 0;
      if (npc.setAnim) npc.setAnim("flinch", 1.15);

      // Leve travagem no carro e som de embate
      car.vx *= 0.96; car.vz *= 0.96;
      car.pitch = clamp(car.pitch + 0.04, -0.12, 0.12);
      if (window.AudioEngine?.playBodyThud) window.AudioEngine.playBodyThud();
      if (fx) fx.addShake(clamp(sp / 28, 0.12, 0.45));

      // Alarme dos peões próximos (fogem assustados ao presenciar um atropelamento!)
      for (let j = 0; j < npcs.length; j++) {
        const other = npcs[j];
        if (other === npc || other.knockState) continue;
        if (Math.hypot(other.pos.x - npc.pos.x, other.pos.z - npc.pos.z) < 15.0) {
          other.fleeTimer = Math.max(other.fleeTimer || 0, 4.5);
        }
      }
      if (onHitNPC) onHitNPC(npc, sp);
    }
  }

  function stepKnockedPedestrian(npc, dt, getGroundYFn, resolveCollisionsFn) {
    if (npc.knockHitCd > 0) npc.knockHitCd -= dt;
    if (!npc.knockState) return false;

    const gy = getGroundYFn ? getGroundYFn(npc.pos.x, npc.pos.z) : 0.08;
    if (npc.knockState === "airborne") {
      npc.knockVy -= 17.5 * dt;
      npc.pos.x += npc.knockVx * dt;
      npc.pos.y += npc.knockVy * dt;
      npc.pos.z += npc.knockVz * dt;
      npc.knockPitch += npc.knockPitchVel * dt;
      npc.knockRoll += npc.knockRollVel * dt;
      if (resolveCollisionsFn) resolveCollisionsFn(npc.pos, 0.42);

      if (npc.pos.y <= gy) {
        npc.pos.y = gy;
        if (Math.abs(npc.knockVy) > 2.2) {
          npc.knockVy = -npc.knockVy * 0.26;
          npc.knockVx *= 0.58; npc.knockVz *= 0.58;
          npc.knockPitchVel *= 0.4; npc.knockRollVel *= 0.4;
          if (window.AudioEngine?.playBodyThud) window.AudioEngine.playBodyThud();
        } else {
          npc.knockVy = 0;
          npc.knockState = "down";
          npc.knockTargetPitch = npc.knockPitch < 0 ? -Math.PI * 0.48 : Math.PI * 0.48;
          npc.knockTargetRoll = clamp(npc.knockRoll, -0.45, 0.45);
        }
      }
      if (npc.model) {
        npc.model.rotation.set(npc.knockPitch, 0, npc.knockRoll);
        npc.model.position.y = Math.abs(Math.sin(npc.knockPitch)) * 0.16;
      }
      return true;
    }

    if (npc.knockState === "down") {
      // Desliza ligeiramente no chão até parar deitado de costas/bruços
      const damp = Math.exp(-5.5 * dt);
      npc.knockVx *= damp; npc.knockVz *= damp;
      npc.pos.x += npc.knockVx * dt;
      npc.pos.z += npc.knockVz * dt;
      npc.pos.y = gy;
      if (resolveCollisionsFn) resolveCollisionsFn(npc.pos, 0.42);
      npc.knockPitch += (npc.knockTargetPitch - npc.knockPitch) * Math.min(1, dt * 8);
      npc.knockRoll += (npc.knockTargetRoll - npc.knockRoll) * Math.min(1, dt * 8);
      if (npc.model) {
        npc.model.rotation.set(npc.knockPitch, 0, npc.knockRoll);
        npc.model.position.y = 0.16;
      }
      npc.knockDownTimer -= dt;
      if (npc.knockDownTimer <= 0) {
        npc.knockState = "getup";
        npc.knockGetupT = 0;
        if (npc.setAnim) npc.setAnim("idle", 1.0);
      }
      return true;
    }

    if (npc.knockState === "getup") {
      npc.knockGetupT = Math.min(1, npc.knockGetupT + dt / 0.85);
      const k = npc.knockGetupT * npc.knockGetupT * (3 - 2 * npc.knockGetupT);
      if (npc.model) {
        npc.model.rotation.set(npc.knockPitch * (1 - k), 0, npc.knockRoll * (1 - k));
        npc.model.position.y = 0.16 * (1 - k);
      }
      if (npc.knockGetupT >= 1) {
        npc.knockState = null;
        if (npc.model) { npc.model.rotation.set(0, 0, 0); npc.model.position.y = 0; }
        npc.fleeTimer = 5.0; // Levanta-se e corre assustado para longe do carro!
        // Atualiza pontos de patrulha se foi projetado para longe
        if (npc.mode === "walk") {
          const dSeg = Math.hypot(npc.bx - npc.ax, npc.bz - npc.az) || 1;
          npc.t = clamp(((npc.pos.x - npc.ax) * (npc.bx - npc.ax) + (npc.pos.z - npc.az) * (npc.bz - npc.az)) / (dSeg * dSeg), 0, 1);
        }
      }
      return true;
    }
    return false;
  }

  return {
    CAR_TUNES,
    getTune,
    buildSculptedCarModel,
    initCarDynamicState,
    createWorldFX,
    stepDrivenCar,
    updateCarVisualEffects,
    resolveCarWorldCollisions,
    resolveCarVsCarCollisions,
    applyProgressiveDamage,
    checkCarVsPedestrians,
    stepKnockedPedestrian
  };
})();
