/* ============================================================================
   SETTINGS_PREVIEW.JS — Pré-visualizações Visuais Antes / Depois (Gráficos & Ecrã)
   - Cenários dedicados da Pink Street, Av. 24 de Julho e Rio Tejo (Lisboa)
   - Progressão em tempo real (FOV 50°–105°, Filtragem 1x–16x, AA, Sombras,
     Água, Tráfego, Neblina, Brilho, Radar, Mira, etc.) + Explicação Na Vida Real
   ============================================================================ */
window.SettingsPreview = (() => {
  "use strict";

  const AMBER = "#ffa200";
  const PINK_LIGHT = "#c84f86";
  const PINK_DARK = "#8e315c";
  const INK_DARK = "#06080d";

  function clamp(v, min, max) {
    const n = Number(v);
    if (!Number.isFinite(n)) return min;
    return n < min ? min : (n > max ? max : n);
  }

  function splitCompare(ctx, W, H, leftLabel, rightLabel, drawLeft, drawRight, splitRatio = 0.5) {
    const sx = Math.round(W * splitRatio);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, sx, H);
    ctx.clip();
    drawLeft(ctx, W, H);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(sx, 0, W - sx, H);
    ctx.clip();
    drawRight(ctx, W, H);
    ctx.restore();

    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.fillRect(sx - 1, 0, 2, H);

    drawTag(ctx, 8, 8, leftLabel, "#12151d", "#9a9da3");
    drawTag(ctx, sx + 8, 8, rightLabel, "#1a1406", AMBER);
  }

  function drawTag(ctx, x, y, text, bg = "rgba(0,0,0,0.82)", fg = "#ffffff") {
    ctx.save();
    ctx.font = "bold 10px Helvetica, Arial, sans-serif";
    const w = Math.ceil(ctx.measureText(text).width) + 12;
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, 17);
    ctx.strokeStyle = fg === AMBER ? "rgba(255,162,0,0.65)" : "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 16);
    ctx.fillStyle = fg;
    ctx.fillText(text, x + 6, y + 12);
    ctx.restore();
  }

  function drawPinkStreetBase(ctx, W, H, opt = {}) {
    const skyTop = opt.skyTop || "#090b14";
    const skyBot = opt.skyBot || "#161a29";
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.58);
    g.addColorStop(0, skyTop);
    g.addColorStop(1, skyBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const horizonY = opt.horizonY ?? Math.round(H * 0.52);
    const fovScale = opt.fovScale ?? 1.0; // >1 zooms in (narrower FOV), <1 widens perspective
    const cx = W * 0.5;
    const roadHalfW = Math.round(78 * fovScale);
    const topHalfW = Math.round(18 * fovScale);

    // Edifícios laterais Pink Street
    const bldLeftW = Math.max(24, cx - roadHalfW + 14);
    const bldRightX = Math.min(W - 24, cx + roadHalfW - 14);

    // Prédio esquerdo (vermelho / terroso)
    ctx.fillStyle = "#5c2429";
    ctx.fillRect(0, 22, bldLeftW, horizonY - 22 + 34);
    ctx.fillStyle = "#41171b";
    ctx.fillRect(bldLeftW - 14, 34, 14, horizonY - 34 + 28);

    // Prédio direito (verde / ocre)
    ctx.fillStyle = "#264339";
    ctx.fillRect(bldRightX, 26, W - bldRightX, horizonY - 26 + 34);
    ctx.fillStyle = "#192d26";
    ctx.fillRect(bldRightX, 36, 14, horizonY - 36 + 28);

    // Janelas iluminadas
    if (!opt.noWindows) {
      for (let row = 0; row < 3; row++) {
        const wy = 34 + row * 19;
        for (let c = 0; c < 4; c++) {
          const wxL = 10 + c * 22;
          if (wxL + 10 < bldLeftW - 16) {
            ctx.fillStyle = (row + c) % 2 === 0 ? "#d9a24c" : "#2b1c1f";
            ctx.fillRect(wxL, wy, 10, 12);
          }
          const wxR = bldRightX + 18 + c * 22;
          if (wxR + 10 < W - 4) {
            ctx.fillStyle = (row + c) % 2 === 1 ? "#d9a24c" : "#18231e";
            ctx.fillRect(wxR, wy, 10, 12);
          }
        }
      }
    }

    // Pavimento cor-de-rosa em perspetiva
    ctx.fillStyle = PINK_DARK;
    ctx.beginPath();
    ctx.moveTo(cx - topHalfW, horizonY);
    ctx.lineTo(cx + topHalfW, horizonY);
    ctx.lineTo(cx + roadHalfW, H);
    ctx.lineTo(cx - roadHalfW, H);
    ctx.closePath();
    ctx.fill();

    // Passeios laterais
    ctx.fillStyle = "#2a2d36";
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(cx - roadHalfW, H);
    ctx.lineTo(cx - topHalfW, horizonY);
    ctx.lineTo(0, horizonY + 8);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(W, H);
    ctx.lineTo(cx + roadHalfW, H);
    ctx.lineTo(cx + topHalfW, horizonY);
    ctx.lineTo(W, horizonY + 8);
    ctx.closePath();
    ctx.fill();

    // Xadrez rosa
    if (!opt.flatFloor) {
      const steps = opt.floorSteps || 7;
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const y0 = horizonY + Math.pow(t0, 1.55) * (H - horizonY);
        const y1 = horizonY + Math.pow(t1, 1.55) * (H - horizonY);
        const hw0 = topHalfW + (roadHalfW - topHalfW) * Math.pow(t0, 1.55);
        const hw1 = topHalfW + (roadHalfW - topHalfW) * Math.pow(t1, 1.55);
        if (i % 2 === 0) {
          ctx.fillStyle = PINK_LIGHT;
          ctx.beginPath();
          ctx.moveTo(cx - hw0, y0);
          ctx.lineTo(cx, y0);
          ctx.lineTo(cx, y1);
          ctx.lineTo(cx - hw1, y1);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = PINK_LIGHT;
          ctx.beginPath();
          ctx.moveTo(cx, y0);
          ctx.lineTo(cx + hw0, y0);
          ctx.lineTo(cx + hw1, y1);
          ctx.lineTo(cx, y1);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Guarda-chuvas coloridos suspensos
    if (opt.umbrellas !== false) {
      const colors = ["#ef4444", "#f59e0b", "#0ea5e9", "#ec4899", "#22c55e"];
      const span = Math.max(46, roadHalfW * 0.72);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - span, 36);
      ctx.quadraticCurveTo(cx, 44, cx + span, 36);
      ctx.stroke();
      for (let i = -2; i <= 2; i++) {
        const ux = cx + i * (span * 0.34);
        const uy = 39 + (2 - Math.abs(i)) * 2;
        ctx.fillStyle = colors[(i + 2) % colors.length];
        ctx.beginPath();
        ctx.arc(ux, uy, Math.max(6, 10 * Math.min(1.15, fovScale)), Math.PI, 0);
        ctx.fill();
      }
    }

    // Candeeiros de sódio
    const haloAlpha = opt.haloAlpha ?? 0.32;
    const lx1 = Math.max(16, cx - roadHalfW * 0.76);
    const lx2 = Math.min(W - 16, cx + roadHalfW * 0.76);
    [lx1, lx2].forEach((lx) => {
      ctx.fillStyle = "#1f2430";
      ctx.fillRect(lx - 1.5, horizonY - 26, 3, 52);
      ctx.fillStyle = "#ffe29a";
      ctx.fillRect(lx - 3, horizonY - 27, 6, 3);
      if (haloAlpha > 0.02) {
        const rg = ctx.createRadialGradient(lx, horizonY - 25, 2, lx, horizonY - 25, 28);
        rg.addColorStop(0, `rgba(255, 196, 86, ${haloAlpha})`);
        rg.addColorStop(1, "rgba(255, 162, 0, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(lx, horizonY - 25, 28, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    return { cx, horizonY, roadHalfW, topHalfW };
  }

  function drawMiniCar(ctx, x, y, w, h, bodyCol = "#b83b44", headlights = true) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(x - w * 0.54, y + h * 0.38, w * 1.08, h * 0.28);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(x - w * 0.5, y - h * 0.32, w, h * 0.68);
    ctx.fillStyle = "#222938";
    ctx.fillRect(x - w * 0.36, y - h * 0.58, w * 0.72, h * 0.32);
    ctx.fillStyle = headlights ? "#fef08a" : "#ef4444";
    ctx.fillRect(x - w * 0.44, y - h * 0.14, w * 0.16, h * 0.16);
    ctx.fillRect(x + w * 0.28, y - h * 0.14, w * 0.16, h * 0.16);
    ctx.restore();
  }

  function drawFovPreview(ctx, W, H, cfg) {
    const fov = clamp(cfg.fov ?? 60, 50, 105);
    const sceneH = 130;
    const diagY = 132;
    const diagH = H - diagY;

    // Quanto maior o FOV, mais objetos laterais entram no enquadramento
    const zoomFactor = 60 / fov; // 50° -> 1.2x (apertado), 60° -> 1.0x, 100° -> 0.6x (largo)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, sceneH);
    ctx.clip();

    drawPinkStreetBase(ctx, W, sceneH, {
      horizonY: 66,
      fovScale: zoomFactor,
      haloAlpha: 0.28
    });

    // Objetos laterais extra que só aparecem com FOV mais aberto (>65°)
    const sideShift = 108 * zoomFactor;
    drawMiniCar(ctx, W * 0.5 - sideShift - 24, 98, 28, 18, "#22577a", true);
    drawMiniCar(ctx, W * 0.5 + sideShift + 24, 98, 28, 18, "#2f6b3f", true);

    // Moldura tracejada do FOV padrão (60°) para comparar exatamente o ganho
    if (Math.abs(fov - 60) >= 2) {
      const refW = Math.min(W - 8, Math.round(W * (60 / Math.max(fov, 60))));
      const refH = Math.min(sceneH - 8, Math.round(sceneH * (60 / Math.max(fov, 60))));
      const rx = Math.round((W - refW) * 0.5);
      const ry = Math.round((sceneH - refH) * 0.5);
      ctx.strokeStyle = fov > 60 ? "rgba(255, 255, 255, 0.58)" : "rgba(255, 162, 0, 0.72)";
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.strokeRect(rx + 0.5, ry + 0.5, refW - 1, refH - 1);
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(0,0,0,0.72)";
      ctx.fillRect(rx + 4, ry + 4, 62, 13);
      ctx.fillStyle = "#d4d7de";
      ctx.font = "bold 9px Helvetica, Arial, sans-serif";
      ctx.fillText("60° PADRÃO", rx + 7, ry + 13);
    }

    drawTag(ctx, 8, 8, `ATUAL: ${Math.round(fov)}°`, "#141006", AMBER);
    ctx.restore();

    // Barra divisória + Diagrama geométrico top-down do ângulo
    ctx.fillStyle = "#080a0f";
    ctx.fillRect(0, diagY, W, diagH);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(0, diagY, W, 1);

    const ox = 86;
    const oy = diagY + diagH - 11;
    const radLen = 48;

    const drawCone = (deg, fillCol, strokeCol, dash) => {
      const half = (deg * Math.PI) / 360;
      const a0 = -Math.PI * 0.5 - half;
      const a1 = -Math.PI * 0.5 + half;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.arc(ox, oy, radLen, a0, a1);
      ctx.closePath();
      if (fillCol) {
        ctx.fillStyle = fillCol;
        ctx.fill();
      }
      ctx.setLineDash(dash || []);
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    };

    // Cone de referência 60° + cone atual
    drawCone(60, "rgba(255,255,255,0.06)", "rgba(255,255,255,0.45)", [3, 3]);
    drawCone(fov, "rgba(255,162,0,0.22)", AMBER, []);

    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.arc(ox, oy, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Equivalência ótica real à direita do diagrama
    const lensMm = fov <= 54 ? "≈ 50mm (Teleobj. curta)" : (fov <= 68 ? "≈ 35mm (Natural)" : (fov <= 88 ? "≈ 24mm (Grande-angular)" : "≈ 18mm (Ultra-larga)"));
    const gainPct = Math.round(((fov - 60) / 60) * 100);
    const gainTxt = gainPct === 0 ? "Enquadramento padrão 60°" : (gainPct > 0 ? `+${gainPct}% visão lateral vs 60°` : `${gainPct}% campo lateral vs 60°`);

    ctx.font = "bold 11px Helvetica, Arial, sans-serif";
    ctx.fillStyle = AMBER;
    ctx.fillText(`Ângulo: ${Math.round(fov)}°`, 164, diagY + 20);
    ctx.font = "bold 10px Helvetica, Arial, sans-serif";
    ctx.fillStyle = "#e5e7eb";
    ctx.fillText(gainTxt, 164, diagY + 35);
    ctx.fillStyle = "#8a8d93";
    ctx.fillText(`Lente real: ${lensMm}`, 164, diagY + 50);
  }

  function drawShadowsPreview(ctx, W, H, cfg) {
    const q = cfg.shadowQuality || "off";
    const drawSide = (mode) => (c) => {
      drawPinkStreetBase(c, W, H, { horizonY: 96, haloAlpha: 0.25 });
      const cy = 148;
      // Carro e personagem
      drawMiniCar(c, 224, 146, 54, 30, "#a83640", true);
      // Nero simplificado
      c.fillStyle = "#7a5b3e";
      c.fillRect(128, 126, 12, 22);
      c.fillStyle = "#8a2b2b";
      c.fillRect(130, 118, 8, 8);

      if (mode === "off") return;
      c.save();
      if (mode === "low") {
        // Sombra em blocos pixelizados 512
        c.fillStyle = "rgba(0,0,0,0.52)";
        for (let i = 0; i < 6; i++) {
          c.fillRect(126 + i * 5, cy + i * 3, 14, 4);
          c.fillRect(198 + i * 4, cy + 4 + i * 3, 52, 4);
        }
      } else if (mode === "med") {
        c.fillStyle = "rgba(0,0,0,0.44)";
        c.beginPath();
        c.ellipse(144, cy + 10, 18, 7, 0.25, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(234, cy + 12, 34, 11, 0.2, 0, Math.PI * 2);
        c.fill();
      } else {
        // Alta (2048): penumbra suave + contacto escuro por baixo
        const g1 = c.createRadialGradient(144, cy + 10, 3, 144, cy + 10, 24);
        g1.addColorStop(0, "rgba(0,0,0,0.72)");
        g1.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = g1;
        c.fillRect(118, cy - 2, 54, 26);
        const g2 = c.createRadialGradient(232, cy + 12, 6, 232, cy + 12, 42);
        g2.addColorStop(0, "rgba(0,0,0,0.78)");
        g2.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = g2;
        c.fillRect(186, cy - 4, 94, 34);
      }
      c.restore();
    };
    const lblMap = { off: "ATUAL: DESLIGADO", low: "ATUAL: 512 (BAIXA)", med: "ATUAL: 1024 (MÉDIA)", high: "ATUAL: 2048 (ALTA)" };
    splitCompare(ctx, W, H, "ANTES: SEM SOMBRAS", lblMap[q] || "ATUAL", drawSide("off"), drawSide(q));
  }

  function drawAnisotropyPreview(ctx, W, H, cfg) {
    const aniso = Number(cfg.anisotropy || 4);
    const drawSide = (level) => (c) => {
      c.fillStyle = "#080b12";
      c.fillRect(0, 0, W, H);
      // Perspetiva rasa da rua (mostra muito bem o efeito de 1x vs 8x vs 16x ao longe!)
      const hy = 52;
      c.fillStyle = "#191c24";
      c.fillRect(0, 0, W, hy);
      // Ponte/prédios distantes
      c.fillStyle = "#2d3240";
      c.fillRect(18, 22, 90, 30);
      c.fillRect(240, 20, 96, 32);

      const blurStart = level >= 16 ? 0.88 : (level >= 8 ? 0.68 : (level >= 4 ? 0.44 : 0.22));
      const strips = 36;
      for (let i = 0; i < strips; i++) {
        const t = i / strips; // 0 = fundo distante, 1 = perto
        const y0 = hy + Math.pow(t, 1.8) * (H - hy);
        const y1 = hy + Math.pow((i + 1) / strips, 1.8) * (H - hy);
        const sharp = clamp((t - (1 - blurStart)) * 2.8, 0, 1);
        const hw = 24 + Math.pow(t, 1.55) * 168;

        // Asfalto lateral
        c.fillStyle = "#1d2028";
        c.fillRect(0, y0, W, y1 - y0 + 1);

        // Xadrez cor-de-rosa que borra ao longe em 1x e fica definido em 8x/16x
        const tileColA = sharp < 0.25 ? "#8b4566" : (i % 2 === 0 ? PINK_LIGHT : PINK_DARK);
        const tileColB = sharp < 0.25 ? "#8b4566" : (i % 2 === 0 ? PINK_DARK : PINK_LIGHT);
        c.fillStyle = tileColA;
        c.fillRect(W * 0.5 - hw, y0, hw, y1 - y0 + 1);
        c.fillStyle = tileColB;
        c.fillRect(W * 0.5, y0, hw, y1 - y0 + 1);

        // Linha branca central / marcação de faixa
        if (i % 3 !== 0 && sharp > 0.15) {
          c.fillStyle = `rgba(248, 250, 252, ${0.25 + sharp * 0.65})`;
          c.fillRect(W * 0.5 - 2, y0, 4, y1 - y0 + 1);
        }
      }

      // Marcadores de distância
      c.font = "bold 9px Helvetica, Arial, sans-serif";
      c.fillStyle = "rgba(255,255,255,0.65)";
      c.fillText("40m", 8, hy + 14);
      c.fillText("15m", 8, hy + 46);
      c.fillText("5m", 8, H - 14);
    };
    splitCompare(ctx, W, H, "ANTES: 1× (BORRADO)", `ATUAL: ${aniso}×`, drawSide(1), drawSide(aniso));
  }

  function drawAaPreview(ctx, W, H, cfg) {
    const mode = cfg.aaMode || "smooth";
    const drawSide = (m) => (c) => {
      drawPinkStreetBase(c, W, H, { horizonY: 108, haloAlpha: 0.25 });
      // Cabo aéreo em diagonal e telhado inclinado (onde o serrilhado aparece mais)
      c.save();
      if (m === "off") {
        // Desenhar aresta em degraus pixelizados visíveis
        c.fillStyle = "#f2b705";
        for (let k = 0; k < 28; k++) {
          c.fillRect(28 + k * 9, 44 + k * 4, 9, 5);
        }
        c.fillStyle = "#94a3b8";
        for (let k = 0; k < 22; k++) {
          c.fillRect(60 + k * 10, 128 - k * 3, 10, 4);
        }
      } else {
        c.strokeStyle = "#f2b705";
        c.lineWidth = m === "smooth" ? 3.2 : 2.2;
        c.beginPath();
        c.moveTo(28, 46);
        c.lineTo(280, 156);
        c.stroke();
        c.strokeStyle = "#cbd5e1";
        c.lineWidth = m === "smooth" ? 3 : 2;
        c.beginPath();
        c.moveTo(60, 130);
        c.lineTo(280, 62);
        c.stroke();
      }
      c.restore();
    };
    const rightTag = mode === "off" ? "ATUAL: DESLIGADO" : (mode === "smooth" ? "ATUAL: SUAVE" : "ATUAL: NÍTIDO");
    splitCompare(ctx, W, H, "ANTES: SEM AA", rightTag, drawSide("off"), drawSide(mode));

    // Lupa comparativa em baixo ao centro mostrando pixel-staircase vs smooth
    const lx = Math.round(W * 0.5) - 52;
    const ly = H - 58;
    ctx.fillStyle = "#080b12";
    ctx.fillRect(lx, ly, 104, 48);
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 1;
    ctx.strokeRect(lx + 0.5, ly + 0.5, 103, 47);
    // Esquerda da lupa: degraus
    ctx.fillStyle = "#f2b705";
    for (let i = 0; i < 6; i++) ctx.fillRect(lx + 6 + i * 7, ly + 36 - i * 5, 7, 5);
    // Direita da lupa: linha contínua ou degraus se off
    if (mode === "off") {
      for (let i = 0; i < 6; i++) ctx.fillRect(lx + 56 + i * 7, ly + 36 - i * 5, 7, 5);
    } else {
      ctx.strokeStyle = "#f2b705";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx + 56, ly + 39);
      ctx.lineTo(lx + 96, ly + 11);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(lx + 51, ly, 1, 48);
    ctx.font = "bold 8px Helvetica, Arial, sans-serif";
    ctx.fillStyle = "#9a9da3";
    ctx.fillText("ZOOM ARESTA", lx + 23, ly + 10);
  }

  function drawWaterPreview(ctx, W, H, cfg, t) {
    const q = cfg.waterReflect || "med";
    const drawSide = (mode) => (c) => {
      // Céu do Cais do Sodré + Rio Tejo + Ponte 25 de Abril
      const g = c.createLinearGradient(0, 0, 0, 92);
      g.addColorStop(0, "#05070e");
      g.addColorStop(1, "#121828");
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);

      // Ponte 25 de Abril ao fundo
      c.strokeStyle = "#7a2e2e";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(10, 62);
      c.lineTo(W - 10, 62);
      c.stroke();
      c.fillStyle = "#6e2727";
      c.fillRect(92, 24, 4, 48);
      c.fillRect(256, 24, 4, 48);
      c.strokeStyle = "rgba(180,75,75,0.65)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(94, 24);
      c.quadraticCurveTo(175, 58, 258, 24);
      c.stroke();

      // Candeeiros do passadiço
      const lights = [56, 134, 212, 294];
      lights.forEach((lx) => {
        c.fillStyle = "#ffd670";
        c.fillRect(lx - 2, 68, 4, 3);
        const rg = c.createRadialGradient(lx, 70, 1, lx, 70, 16);
        rg.addColorStop(0, "rgba(255,190,70,0.45)");
        rg.addColorStop(1, "rgba(255,162,0,0)");
        c.fillStyle = rg;
        c.beginPath();
        c.arc(lx, 70, 16, 0, Math.PI * 2);
        c.fill();
      });

      // Passadiço
      c.fillStyle = "#2b211a";
      c.fillRect(0, 78, W, 12);

      // Rio Tejo
      const wg = c.createLinearGradient(0, 90, 0, H);
      wg.addColorStop(0, mode === "low" ? "#0b111b" : "#0d1a2c");
      wg.addColorStop(1, mode === "low" ? "#080c14" : "#07101e");
      c.fillStyle = wg;
      c.fillRect(0, 90, W, H - 90);

      if (mode === "low") {
        c.fillStyle = "rgba(255,255,255,0.04)";
        c.fillRect(0, 118, W, 2);
        c.fillRect(0, 148, W, 2);
        return;
      }

      // Ondas e reflexos partidos das luzes de sódio e dos pilares da ponte
      const count = mode === "high" ? 26 : 12;
      for (let i = 0; i < count; i++) {
        const ry = 94 + (i / count) * (H - 96);
        const wave = Math.sin(t * 2.4 + i * 0.8) * (mode === "high" ? 5 : 2.5);
        lights.forEach((lx, idx) => {
          const wSpan = mode === "high" ? 16 - (i % 5) * 1.6 : 10;
          const alpha = mode === "high" ? (0.48 - i * 0.012) : (0.24 - i * 0.008);
          c.fillStyle = `rgba(255, 190, 74, ${Math.max(0.05, alpha)})`;
          c.fillRect(lx - wSpan * 0.5 + wave * ((idx % 2) ? 1 : -1), ry, wSpan, mode === "high" ? 2.5 : 1.8);
        });
        if (mode === "high") {
          c.fillStyle = "rgba(180, 75, 75, 0.20)";
          c.fillRect(88 + wave, ry, 10, 2);
          c.fillRect(252 - wave, ry, 10, 2);
        }
      }
    };
    const rTag = q === "high" ? "ATUAL: ALTA" : (q === "med" ? "ATUAL: MÉDIA" : "ATUAL: BAIXA");
    splitCompare(ctx, W, H, "ANTES: BAIXA", rTag, drawSide("low"), drawSide(q));
  }

  function drawTrafficPreview(ctx, W, H, cfg) {
    const dens = clamp(cfg.trafficDensity ?? 1.0, 0.2, 1.0);
    // Estrada Av. 24 de Julho com 2+2 vias
    ctx.fillStyle = "#080b13";
    ctx.fillRect(0, 0, W, 70);
    ctx.fillStyle = "#2e2420";
    ctx.fillRect(0, 32, W, 38);
    // Janelas dos edifícios da Av. 24 de Julho
    for (let x = 14; x < W - 14; x += 26) {
      ctx.fillStyle = (x % 52 === 14) ? "#d9a24c" : "#1f1916";
      ctx.fillRect(x, 40, 12, 14);
    }

    // Asfalto
    ctx.fillStyle = "#181b22";
    ctx.fillRect(0, 70, W, H - 70);
    // Linha dupla amarela + marcas brancas
    ctx.fillStyle = "#eab308";
    ctx.fillRect(0, 126, W, 2);
    ctx.fillRect(0, 130, W, 2);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    for (let x = 12; x < W; x += 38) {
      ctx.fillRect(x, 98, 18, 2);
      ctx.fillRect(x + 12, 158, 18, 2);
    }

    const fleet = [
      [54, 86, 36, 18, "#1b4332", true],
      [148, 112, 36, 18, "#b83b44", true],
      [230, 86, 36, 18, "#334155", true],
      [295, 144, 38, 19, "#111827", false],
      [96, 174, 38, 19, "#2563eb", false],
      [205, 172, 38, 19, "#475569", false],
      [318, 110, 34, 17, "#ca8a04", true],
      [38, 144, 36, 18, "#7f1d1d", false],
      [268, 176, 36, 18, "#0f766e", false],
      [112, 84, 34, 17, "#4b5563", true]
    ];
    const showCount = Math.max(2, Math.round(fleet.length * dens));
    for (let i = 0; i < showCount; i++) {
      const [vx, vy, vw, vh, col, hl] = fleet[i];
      drawMiniCar(ctx, vx, vy, vw, vh, col, hl);
    }
    drawTag(ctx, 8, 8, `TRÁFEGO: ${Math.round(dens * 100)}% (${showCount}/10 VEÍCULOS)`, "#141006", AMBER);
  }

  function drawGenericDiffPreview(ctx, W, H, key, cfg, t) {
    if (key === "preset") {
      const p = cfg.preset || "med";
      const drawLow = (c) => drawPinkStreetBase(c, W, H, { horizonY: 96, flatFloor: true, noWindows: true, umbrellas: false, haloAlpha: 0 });
      const drawCur = (c) => {
        const hi = p === "high" || p === "ultra";
        drawPinkStreetBase(c, W, H, { horizonY: 96, haloAlpha: hi ? 0.55 : (p === "low" ? 0.05 : 0.28), umbrellas: p !== "low", noWindows: p === "low", flatFloor: p === "low" });
        if (p !== "low") drawMiniCar(c, 240, 146, 52, 28, "#b83b44", true);
      };
      const names = { low: "ATUAL: BAIXO", med: "ATUAL: MÉDIO", high: "ATUAL: ALTO", ultra: "ATUAL: ULTRA", custom: "ATUAL: PERSONALIZADO" };
      splitCompare(ctx, W, H, "ANTES: BAIXO", names[p] || "ATUAL", drawLow, drawCur);
      return;
    }

    if (key === "res") {
      const res = clamp(cfg.res ?? 0.9, 0.5, 1.5);
      const drawPixelated = (c) => {
        drawPinkStreetBase(c, W, H, { horizonY: 94, haloAlpha: 0.2 });
        c.fillStyle = "rgba(8,10,16,0.38)";
        for (let y = 0; y < H; y += 6) c.fillRect(0, y, W / 2, 2);
        for (let x = 0; x < W / 2; x += 6) c.fillRect(x, 0, 2, H);
      };
      const drawTarget = (c) => {
        drawPinkStreetBase(c, W, H, { horizonY: 94, haloAlpha: 0.35 });
        drawMiniCar(c, 250, 142, 48, 26, "#b83b44", true);
        if (res < 0.75) {
          c.fillStyle = "rgba(0,0,0,0.22)";
          for (let y = 0; y < H; y += 4) c.fillRect(W / 2, y, W / 2, 1);
        }
      };
      splitCompare(ctx, W, H, "ANTES: 50%", `ATUAL: ${Math.round(res * 100)}%`, drawPixelated, drawTarget);
      return;
    }

    if (key === "lighting") {
      const l = cfg.lightingQuality || "med";
      const drawL = (mode) => (c) => drawPinkStreetBase(c, W, H, { horizonY: 96, haloAlpha: mode === "high" ? 0.65 : (mode === "med" ? 0.30 : 0.04) });
      const lbl = l === "high" ? "ATUAL: ALTA" : (l === "med" ? "ATUAL: MÉDIA" : "ATUAL: BAIXA");
      splitCompare(ctx, W, H, "ANTES: BAIXA", lbl, drawL("low"), drawL(l));
      return;
    }

    if (key === "lod") {
      const lod = clamp(cfg.lod ?? 165, 80, 320);
      const pct = (lod - 80) / 240;
      const drawSide = (dPct) => (c) => {
        drawPinkStreetBase(c, W, H, { horizonY: 86, haloAlpha: 0.26 });
        if (dPct > 0.28) {
          // Quarteirão distante
          c.fillStyle = `rgba(52, 60, 82, ${clamp(dPct, 0.25, 0.95)})`;
          c.fillRect(148, 56, 64, 30);
        }
        if (dPct > 0.58) {
          // Ponte 25 de Abril + Cristo Rei no horizonte
          c.strokeStyle = "rgba(180, 72, 72, 0.85)";
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(132, 42);
          c.lineTo(228, 42);
          c.stroke();
          c.fillStyle = "#8a2f2f";
          c.fillRect(156, 20, 3, 28);
          c.fillRect(202, 20, 3, 28);
        }
      };
      splitCompare(ctx, W, H, "ANTES: 80m", `ATUAL: ${Math.round(lod)}m`, drawSide(0.05), drawSide(pct));
      return;
    }

    if (key === "fog") {
      const f = cfg.fogDensity || "normal";
      const drawFog = (mode) => (c) => {
        drawPinkStreetBase(c, W, H, { horizonY: 92, haloAlpha: 0.28 });
        const a = mode === "high" ? 0.62 : (mode === "normal" ? 0.32 : 0.08);
        const fg = c.createLinearGradient(0, 18, 0, H);
        fg.addColorStop(0, `rgba(180, 192, 212, ${a})`);
        fg.addColorStop(0.65, `rgba(160, 174, 196, ${a * 0.6})`);
        fg.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = fg;
        c.fillRect(0, 0, W, H);
      };
      const lbl = f === "high" ? "ATUAL: DENSA" : (f === "normal" ? "ATUAL: NORMAL" : "ATUAL: BAIXA");
      splitCompare(ctx, W, H, "ANTES: BAIXA", lbl, drawFog("low"), drawFog(f));
      return;
    }

    if (key === "npcRadius") {
      const rad = clamp(cfg.npcRadius ?? 38, 20, 100);
      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, 0, W, H);
      // Grelha urbana estilizada da Pink Street
      ctx.fillStyle = "#161a24";
      ctx.fillRect(40, 22, W - 80, H - 44);
      ctx.fillStyle = "#7a2c50";
      ctx.fillRect(60, 86, W - 120, 22);
      const cx = W * 0.5, cy = H * 0.52;
      const rPx = 18 + ((rad - 20) / 80) * 68;
      ctx.fillStyle = "rgba(255, 162, 0, 0.14)";
      ctx.beginPath();
      ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Peões dentro vs fora do raio
      const npcs = [
        [cx - 20, cy - 10], [cx + 24, cy + 14], [cx - 42, cy + 28], [cx + 50, cy - 22],
        [cx - 66, cy - 36], [cx + 76, cy + 32], [cx + 12, cy - 52], [cx - 82, cy + 14]
      ];
      let activeN = 0;
      npcs.forEach(([nx, ny]) => {
        const inside = Math.hypot(nx - cx, ny - cy) <= rPx;
        if (inside) activeN++;
        ctx.fillStyle = inside ? "#22c55e" : "#4b5563";
        ctx.beginPath();
        ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      drawTag(ctx, 8, 8, `RAIO ATIVO: ${Math.round(rad)}m (${activeN}/${npcs.length} PEÕES)`, "#141006", AMBER);
      return;
    }

    if (key === "rain") {
      const on = !!cfg.rain;
      const drawRainSide = (rainOn) => (c) => {
        drawPinkStreetBase(c, W, H, { horizonY: 96, haloAlpha: rainOn ? 0.36 : 0.24 });
        if (!rainOn) return;
        c.fillStyle = "rgba(56, 189, 248, 0.18)";
        c.fillRect(140, 134, 84, 16);
        c.fillRect(188, 162, 72, 14);
        c.strokeStyle = "rgba(186, 230, 253, 0.55)";
        c.lineWidth = 1;
        for (let i = 0; i < 42; i++) {
          const rx = (i * 37 + t * 140) % W;
          const ry = (i * 23 + t * 280) % H;
          c.beginPath();
          c.moveTo(rx, ry);
          c.lineTo(rx - 5, ry + 14);
          c.stroke();
        }
      };
      splitCompare(ctx, W, H, "ANTES: SECO", on ? "ATUAL: CHUVA ON" : "ATUAL: DESLIGADO", drawRainSide(false), drawRainSide(on));
      return;
    }

    if (key === "fpsLimit") {
      const lim = Number(cfg.fpsLimit || 0);
      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, 0, W, H);
      // Duas pistas horizontais comparando 30 FPS vs alvo atual
      const drawLane = (y, label, fpsVal, col) => {
        ctx.fillStyle = "#141822";
        ctx.fillRect(14, y, W - 28, 66);
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.strokeRect(14.5, y + 0.5, W - 29, 65);
        const stepDur = 1 / fpsVal;
        const qt = Math.floor(t / stepDur) * stepDur;
        const pos = 36 + ((qt * 95) % (W - 96));
        drawMiniCar(ctx, pos, y + 36, 40, 22, col, true);
        drawTag(ctx, 20, y + 6, label, "#0a0c12", fpsVal >= 60 ? AMBER : "#9a9da3");
      };
      drawLane(20, "REFERÊNCIA: 30 FPS (33ms/frame)", 30, "#475569");
      const curFps = lim === 30 ? 30 : (lim === 60 ? 60 : 90);
      const curLbl = lim === 30 ? "ATUAL: 30 FPS" : (lim === 60 ? "ATUAL: 60 FPS (16ms)" : "ATUAL: ILIMITADO");
      drawLane(106, curLbl, curFps, "#b83b44");
      return;
    }

    if (key === "barriers") {
      const on = !!cfg.showBarriers;
      const drawB = (show) => (c) => {
        drawPinkStreetBase(c, W, H, { horizonY: 96, haloAlpha: 0.25 });
        if (!show) return;
        c.strokeStyle = "#ef4444";
        c.lineWidth = 2;
        c.strokeRect(48, 108, 66, 62);
        c.strokeRect(244, 108, 68, 62);
      };
      splitCompare(ctx, W, H, "ANTES: OCULTAS", on ? "ATUAL: VISÍVEIS" : "ATUAL: OCULTAS", drawB(false), drawB(on));
      return;
    }

    if (key === "auto") {
      const drawMob = (c) => drawPinkStreetBase(c, W, H, { horizonY: 96, flatFloor: true, haloAlpha: 0.1 });
      const drawPc = (c) => {
        drawPinkStreetBase(c, W, H, { horizonY: 96, haloAlpha: 0.42 });
        drawMiniCar(c, 240, 146, 52, 28, "#b83b44", true);
      };
      splitCompare(ctx, W, H, "TELEMÓVEL (BAIXO)", "PC (EQUILIBRADO)", drawMob, drawPc);
      return;
    }

    // =========================================================================
    // PRÉ-VISUALIZAÇÕES DO SEPARADOR ECRÃ
    // =========================================================================
    if (key === "screenSize" || key === "fullscreen" || key === "resetDisplay") {
      const mode = key === "resetDisplay" ? "4x3" : (cfg.screenSize || "4x3");
      ctx.fillStyle = "#040508";
      ctx.fillRect(0, 0, W, H);
      // Moldura exterior representando o ecrã completo (16:9)
      const mx = 24, my = 18, mw = W - 48, mh = H - 36;
      ctx.fillStyle = "#0e1118";
      ctx.fillRect(mx, my, mw, mh);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);

      let vw = mw, vh = mh;
      if (mode === "4x3") vw = Math.round(mh * (4 / 3));
      else if (mode === "compact") { vw = Math.round(mh * (4 / 3) * 0.82); vh = Math.round(mh * 0.82); }
      else if (mode === "16x9") { vw = mw - 8; vh = Math.round(vw * (9 / 16)); }
      if (key === "fullscreen" && !cfg.fullscreen) { vw = Math.round(mw * 0.86); vh = Math.round(mh * 0.84); }
      const vx = Math.round(W * 0.5 - vw * 0.5);
      const vy = Math.round(H * 0.5 - vh * 0.5);

      ctx.save();
      ctx.beginPath();
      ctx.rect(vx, vy, vw, vh);
      ctx.clip();
      drawPinkStreetBase(ctx, W, H, { horizonY: 96, haloAlpha: 0.3 });
      ctx.restore();
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 2;
      ctx.strokeRect(vx, vy, vw, vh);

      const lbl = key === "fullscreen"
        ? (cfg.fullscreen ? "ECRÃ CHEIO: LIGADO" : "JANELA NORMAL")
        : `FORMATO: ${mode.toUpperCase()}`;
      drawTag(ctx, 8, 8, lbl, "#141006", AMBER);
      return;
    }

    if (key === "brightness") {
      const br = clamp(cfg.screenBrightness ?? 1.0, 0.6, 1.4);
      const drawB = (val) => (c) => {
        drawPinkStreetBase(c, W, H, { horizonY: 96, haloAlpha: 0.28 });
        if (val < 1) {
          c.fillStyle = `rgba(0,0,0,${clamp((1 - val) * 1.4, 0, 0.72)})`;
          c.fillRect(0, 0, W, H);
        } else if (val > 1) {
          c.fillStyle = `rgba(255,255,255,${clamp((val - 1) * 0.75, 0, 0.45)})`;
          c.fillRect(0, 0, W, H);
        }
      };
      splitCompare(ctx, W, H, "ANTES: 100%", `ATUAL: ${Math.round(br * 100)}%`, drawB(1.0), drawB(br));
      return;
    }

    if (key === "crosshair") {
      const m = cfg.crosshairMode || "complex";
      drawPinkStreetBase(ctx, W, H, { horizonY: 96, haloAlpha: 0.28 });
      const cx = W * 0.5, cy = H * 0.52;
      if (m === "complex") {
        ctx.strokeStyle = AMBER;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cx - 2, cy - 2, 4, 4);
        ctx.fillRect(cx - 26, cy - 1, 7, 2);
        ctx.fillRect(cx + 19, cy - 1, 7, 2);
        ctx.fillRect(cx - 1, cy - 26, 2, 7);
        ctx.fillRect(cx - 1, cy + 19, 2, 7);
      } else if (m === "simple") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cx - 2, cy - 2, 4, 4);
      }
      drawTag(ctx, 8, 8, `MIRA: ${m === "complex" ? "COMPLEXA" : (m === "simple" ? "SIMPLES" : "DESLIGADA")}`, "#141006", AMBER);
      return;
    }

    if (key === "radar" || key === "gpsRoute") {
      const drawR = (showR, showGps) => (c) => {
        drawPinkStreetBase(c, W, H, { horizonY: 96, haloAlpha: 0.26 });
        if (!showR) return;
        const rx = 56, ry = H - 48, rr = 34;
        c.fillStyle = "#0b111c";
        c.beginPath();
        c.arc(rx, ry, rr, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "#4b5563";
        c.lineWidth = 3;
        c.stroke();
        if (showGps) {
          c.strokeStyle = "#facc15";
          c.lineWidth = 2.5;
          c.beginPath();
          c.moveTo(rx - 14, ry + 14);
          c.lineTo(rx - 2, ry);
          c.lineTo(rx + 18, ry - 12);
          c.stroke();
        }
        c.fillStyle = AMBER;
        c.fillRect(rx - 3, ry - 3, 6, 6);
      };
      if (key === "radar") {
        const on = cfg.showRadar !== false;
        splitCompare(ctx, W, H, "ANTES: DESLIGADO", on ? "ATUAL: RADAR ON" : "ATUAL: OFF", drawR(false, false), drawR(on, cfg.gpsRoute !== false), 0.38);
      } else {
        const gps = cfg.gpsRoute !== false;
        splitCompare(ctx, W, H, "ANTES: SEM ROTA", gps ? "ATUAL: ROTA GPS" : "ATUAL: OFF", drawR(true, false), drawR(true, gps));
      }
      return;
    }

    if (key === "subs" || key === "hud" || key === "showFps") {
      const drawHudScene = (showSubs, showHud, showFps) => (c) => {
        drawPinkStreetBase(c, W, H, { horizonY: 96, haloAlpha: 0.28 });
        if (showHud) {
          c.fillStyle = "#22c55e";
          c.font = "bold 11px monospace";
          c.fillText("€00000150", W - 76, 36);
          c.fillStyle = "#ef4444";
          c.fillRect(W - 76, 42, 64, 5);
          c.fillStyle = "rgba(0,0,0,0.75)";
          c.fillRect(10, 28, 128, 15);
          c.fillStyle = "#e5e7eb";
          c.font = "bold 8px monospace";
          c.fillText("Pink Street · Lisboa", 14, 38);
        }
        if (showFps) {
          c.fillStyle = "rgba(0,0,0,0.75)";
          c.fillRect(W - 56, 26, 46, 15);
          c.fillStyle = "#4ade80";
          c.font = "bold 9px monospace";
          c.fillText("60 FPS", W - 50, 37);
        }
        if (showSubs) {
          c.fillStyle = "rgba(0,0,0,0.78)";
          c.fillRect(28, H - 30, W - 56, 20);
          c.fillStyle = "#f8fafc";
          c.font = "bold 10px Helvetica, Arial, sans-serif";
          c.fillText("Nero: «Esta noite a Pink Street vai abaixo.»", 62, H - 16);
        }
      };
      if (key === "subs") {
        const on = cfg.subs !== false;
        splitCompare(ctx, W, H, "ANTES: SEM LEGENDAS", on ? "ATUAL: COM LEGENDAS" : "ATUAL: OFF", drawHudScene(false, true, false), drawHudScene(on, true, false));
      } else if (key === "hud") {
        const on = cfg.showHud !== false;
        splitCompare(ctx, W, H, "ANTES: HUD OCULTO", on ? "ATUAL: HUD ATIVO" : "ATUAL: OFF", drawHudScene(false, false, false), drawHudScene(false, on, false));
      } else {
        const on = !!cfg.showFps;
        splitCompare(ctx, W, H, "ANTES: SEM FPS", on ? "ATUAL: 60 FPS" : "ATUAL: OFF", drawHudScene(false, false, false), drawHudScene(false, false, on));
      }
    }
  }

  function getDetails(key, cfg = {}) {
    const fov = Math.round(clamp(cfg.fov ?? 60, 50, 105));
    const res = Math.round(clamp(cfg.res ?? 0.9, 0.5, 1.5) * 100);
    const aniso = Number(cfg.anisotropy || 4);
    const lod = Math.round(clamp(cfg.lod ?? 165, 80, 320));
    const traffic = Math.round(clamp(cfg.trafficDensity ?? 1.0, 0.2, 1.0) * 100);
    const npcRad = Math.round(clamp(cfg.npcRadius ?? 38, 20, 100));
    const bright = Math.round(clamp(cfg.screenBrightness ?? 1.0, 0.6, 1.4) * 100);

    const map = {
      fov: {
        beforeAfter: `60° (padrão) → ${fov}°: ${fov > 60 ? "vês muito mais rua e carros nos lados" : (fov < 60 ? "enquadramento mais fechado e aproximado" : "ângulo original equilibrado")}.`,
        realLife: "Igual a trocar a objetiva de uma câmara: 50° equivale a ~50mm (olho concentrado), 60° a ~35mm e 100° a ~18mm (grande-angular)."
      },
      preset: {
        beforeAfter: `Baixo (sem sombras/halos) → ${cfg.preset === "high" || cfg.preset === "ultra" ? "Alto/Ultra (sombras, reflexos e halos completos)" : (cfg.preset === "low" ? "Baixo (poupança máxima)" : "Médio (equilibrado)")}.`,
        realLife: "Tal como fotografar à noite com exposição limpa: mais detalhe nas fachadas, luzes quentes e reflexos naturais."
      },
      res: {
        beforeAfter: `50% (imagem pixelizada) → ${res}% de escala interna na placa gráfica.`,
        realLife: "Equivale à acuidade visual ou usar óculos graduados: contornos de janelas e letreiros deixam de ficar desfocados."
      },
      shadows: {
        beforeAfter: `Desligado → ${cfg.shadowQuality === "high" ? "2048px (recorte nítido)" : (cfg.shadowQuality === "med" ? "1024px (suave)" : (cfg.shadowQuality === "low" ? "512px (leve)" : "Desligado"))}.`,
        realLife: "À noite sob candeeiros de sódio, carros e pessoas projetam sombras reais que os colam ao chão."
      },
      anisotropy: {
        beforeAfter: `1× (chão borrado ao longe) → ${aniso}× (calçada rosa e faixas nítidas até 40m).`,
        realLife: "Quando olhas ao longo de uma rua quase raso ao chão, os teus olhos continuam a ler a textura da calçada à distância."
      },
      aa: {
        beforeAfter: `Sem suavização (arestas em escada) → ${cfg.aaMode === "smooth" ? "Suave" : (cfg.aaMode === "sharp" ? "Nítido" : "Desligado")}.`,
        realLife: "Remove o efeito de degraus em telhados, cabos de guarda-chuvas e molduras metálicas."
      },
      water: {
        beforeAfter: `Baixa (superfície fosca) → ${cfg.waterReflect === "high" ? "Alta (reflexos vivos e brilho no asfalto)" : (cfg.waterReflect === "med" ? "Média" : "Baixa")}.`,
        realLife: "À noite no Cais do Sodré, a água do Rio Tejo parte os reflexos alaranjados dos candeeiros e dos pilares da ponte."
      },
      lighting: {
        beforeAfter: `Baixa (luz plana) → ${cfg.lightingQuality === "high" ? "Alta (halos quentes e contraste)" : (cfg.lightingQuality === "med" ? "Média" : "Baixa")}.`,
        realLife: "O olho humano nota um halo suave à volta de cada candeeiro devido à humidade do ar junto ao rio."
      },
      lod: {
        beforeAfter: `80m (só o quarteirão próximo) → ${lod}m (edifícios distantes, Tejo e ponte visíveis).`,
        realLife: "Equivale a ter o horizonte limpo até ao outro lado da avenida e conseguir avistar a Ponte 25 de Abril ao fundo."
      },
      fog: {
        beforeAfter: `Baixa (ar limpo) → ${cfg.fogDensity === "high" ? "Densa (neblina fechada)" : (cfg.fogDensity === "normal" ? "Normal" : "Baixa")}.`,
        realLife: "Semelhante ao nevoeiro noturno vindo do Rio Tejo que suaviza os edifícios mais afastados."
      },
      traffic: {
        beforeAfter: `20% (ruas quase vazias) → ${traffic}% de circulação nas avenidas e parque.`,
        realLife: "Passa de uma madrugada calma às 04h00 para o movimento normal noturno junto ao Cais do Sodré."
      },
      npcRadius: {
        beforeAfter: `20m (peões só ao lado) → ${npcRad}m de zona ativa com diálogos e passeios.`,
        realLife: "Como alargar o raio de atenção auditiva e visual ao longo do quarteirão."
      },
      rain: {
        beforeAfter: `Seco → ${cfg.rain ? "Chuva ativa com brilho molhado na calçada" : "Desligado (asfalto seco)"}.`,
        realLife: "Depois de chover em Lisboa, a calçada e o asfalto refletem como um espelho escuro os néons e faróis."
      },
      fpsLimit: {
        beforeAfter: `30 FPS (33ms por imagem) → ${cfg.fpsLimit === 60 ? "60 FPS (dobro da fluidez)" : (cfg.fpsLimit === 30 ? "30 FPS" : "Ilimitado")}.`,
        realLife: "Movimentos de câmara e carros deslizam sem saltos visíveis — como vídeo suave a 60 imagens/s vs 30."
      },
      barriers: {
        beforeAfter: `Ocultas → ${cfg.showBarriers ? "Linhas vermelhas de limite visíveis" : "Invisíveis no mundo"}.`,
        realLife: "Semelhante às fitas de obra que mostram exatamente onde termina a área transitável (Modo Editor)."
      },
      auto: {
        beforeAfter: "Ajusta automaticamente entre perfil leve (Telemóvel) e equilibrado (PC).",
        realLife: "Calibra o esforço gráfico ao equipamento que está a correr o jogo."
      },
      screenSize: {
        beforeAfter: `Formato 4:3 clássico → ${cfg.screenSize === "16x9" ? "16:9 panorâmico" : (cfg.screenSize === "fill" ? "Ecrã inteiro" : (cfg.screenSize === "compact" ? "Compacto 85%" : "4:3 clássico"))}.`,
        realLife: "Alterna entre televisor clássico 4:3 e ecrã panorâmico moderno aproveitando toda a largura."
      },
      fullscreen: {
        beforeAfter: `Em janela → ${cfg.fullscreen ? "Ecrã inteiro sem barras do navegador" : "Em janela normal"}.`,
        realLife: "Remove distrações em redor do jogo ocupando 100% do monitor."
      },
      brightness: {
        beforeAfter: `100% padrão → ${bright}% de luminosidade geral no ecrã.`,
        realLife: "Útil se jogares num quarto escuro (baixar brilho) ou com muita luz solar na janela (subir brilho)."
      },
      subs: {
        beforeAfter: `Sem texto → ${cfg.subs !== false ? "Legendas visíveis na base do ecrã" : "Desligadas"}.`,
        realLife: "Permite acompanhar todas as falas de rua mesmo sem som alto."
      },
      radar: {
        beforeAfter: `Oculto → ${cfg.showRadar !== false ? "Minimapa circular ativo no canto" : "Desligado"}.`,
        realLife: "Funciona como o ecrã de navegação num carro apontando ruas, parques e locais."
      },
      hud: {
        beforeAfter: `Ecrã limpo → ${cfg.showHud !== false ? "Saldo €, saúde e coordenadas visíveis" : "HUD oculto"}.`,
        realLife: "Equivale a esconder o painel de instrumentos para ter uma vista cinematográfica pura."
      },
      crosshair: {
        beforeAfter: `Desligada → ${cfg.crosshairMode === "complex" ? "Mira completa com anel" : (cfg.crosshairMode === "simple" ? "Ponto simples central" : "Desligada")}.`,
        realLife: "Define o ponto exato de foco ao apontar no combate."
      },
      gpsRoute: {
        beforeAfter: `Sem guia → ${cfg.gpsRoute !== false ? "Linha amarela até ao objetivo no radar" : "Desligada"}.`,
        realLife: "Exatamente como a rota traçada num telemóvel quando marcas um destino no mapa."
      },
      showFps: {
        beforeAfter: `Oculto → ${cfg.showFps ? "Contador de FPS em tempo real no topo" : "Oculto"}.`,
        realLife: "Medidor técnico constante da fluidez da imagem por segundo."
      },
      resetDisplay: {
        beforeAfter: "Regressa de imediato a 4:3 Clássico e brilho a 100%.",
        realLife: "Repõe os valores de fábrica da imagem caso tenhas experimentado vários modos."
      }
    };
    return map[key] || { beforeAfter: "", realLife: "" };
  }

  function render(canvas, key, cfg = {}, timeSec = 0) {
    if (!canvas) return getDetails(key, cfg);
    const ctx = canvas.getContext("2d");
    if (!ctx) return getDetails(key, cfg);
    const W = canvas.width || 360;
    const H = canvas.height || 196;
    ctx.clearRect(0, 0, W, H);

    if (key === "fov") drawFovPreview(ctx, W, H, cfg);
    else if (key === "shadows") drawShadowsPreview(ctx, W, H, cfg);
    else if (key === "anisotropy") drawAnisotropyPreview(ctx, W, H, cfg);
    else if (key === "aa") drawAaPreview(ctx, W, H, cfg);
    else if (key === "water") drawWaterPreview(ctx, W, H, cfg, timeSec);
    else if (key === "traffic") drawTrafficPreview(ctx, W, H, cfg);
    else drawGenericDiffPreview(ctx, W, H, key, cfg, timeSec);

    return getDetails(key, cfg);
  }

  function isAnimated(key) {
    return key === "water" || key === "rain" || key === "fpsLimit";
  }

  return {
    render,
    getDetails,
    isAnimated
  };
})();
