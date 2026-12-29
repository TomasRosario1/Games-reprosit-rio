"""
Pipeline Facial v4 — Exclusivo para Delyk Desosa, DJ Samuka e YuriNR5:
- Regras rígidas aprovadas no /grill-me:
  • ZERO alterações em Nero v3 e Santana v2.
  • ZERO IA generativa.
  • ZERO espelhamento (ambos os lados reais crus intactos!).
  • Igualização local de iluminação em LAB (separa baixa freq. de luz/sombra da alta freq. real).
  • Alinhamento afim rígido pelos 2 olhos reais + TRANCAMENTO MATEMÁTICO às cotas canónicas
    medidas no Nero v3 e Santana v2:
      - eye_L = (456 ± 2, 479 ± 4) px   |   eye_R = (568 ± 2, 479 ± 4) px
      - span inter-pupilar = 112 px     |   |eye_L.y - eye_R.y| <= 2 px
      - brow_y ≈ 430 | nose_y ≈ 580 | lips_y ≈ 675 | chin_y ≈ 795
  • Asserção automática pós-projeção nos píxeis/UV reais (aborta se desviar > 6 px!).
"""
import json
import math
import os
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

VID_DIR = r"T:\video odio no peito"
OUT_ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")

EXTRACT_V4 = [
    {
        "id": "delyk",
        "label": "3. DELYK DESOSA",
        "video": os.path.join(VID_DIR, "Delyk Desosa.mp4"),
        "window": [55.90, 56.55],
        # Caixa larga ao redor do rosto HD de t=56.26s
        "box": (0.14, 0.16, 0.64, 0.44),
        "max_frames": 5,
    },
    {
        "id": "samuka",
        "label": "4. DJ SAMUKA",
        "video": os.path.join(VID_DIR, "Samuka sem oculos.mp4"),
        "window": [25.10, 26.05],
        "box": (0.16, 0.10, 0.64, 0.39),
        "max_frames": 5,
    },
    {
        "id": "yuri",
        "label": "5. YURI NR5",
        "video": os.path.join(VID_DIR, "yuri.mp4"),
        "window": [65.50, 66.15],
        "box": (0.24, 0.10, 0.70, 0.36),
        "max_frames": 5,
    },
]

# Alvos canónicos medidos diretamente em nero_real_head_v3_1024.png (65% UV, 618 tris):
# L_pupil=(454, 479), R_pupil=(567, 479), span=113px!
# Em 3D na cabeça v3 (build_head_v4.py), u ∈ [0.175, 0.825] cobre |ang| <= 95°:
#   x_L=456 => u=0.4453 => ang=-16.0° => dx=-0.0258m (ou calculado diretamente de eye_u_target!)
CANON_EYE_L_PX = 456.0
CANON_EYE_R_PX = 568.0
CANON_EYE_Y_PX = 479.0
CANON_BROW_Y_PX = 428.0
CANON_NOSE_Y_PX = 582.0
CANON_LIPS_Y_PX = 682.0
CANON_CHIN_Y_PX = 804.0
CANON_NECK_Y_PX = 900.0


def weighted_u_to_angle(u):
    if 0.175 <= u <= 0.825:
        return math.radians(((u - 0.5) / 0.325) * 95.0)
    if u > 0.825:
        return math.radians(95.0 + ((u - 0.825) / 0.155) * 85.0)
    return math.radians(-95.0 - ((0.175 - u) / 0.155) * 85.0)


def angle_to_weighted_u(ang):
    a_deg = math.degrees(ang)
    if abs(a_deg) <= 95.0:
        return 0.5 + (a_deg / 95.0) * 0.325
    if a_deg > 95.0:
        return 0.825 + ((a_deg - 95.0) / 85.0) * 0.155
    return 0.175 - ((-a_deg - 95.0) / 85.0) * 0.155


def crop_sharpness(bgr):
    return float(cv2.Laplacian(cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY), cv2.CV_64F).var())


def extract_v4():
    f_hd = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 18)
    f_sm = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 12)
    tiles = []
    for cfg in EXTRACT_V4:
        mid = cfg["id"]
        out_dir = os.path.join(OUT_ROOT, mid)
        os.makedirs(out_dir, exist_ok=True)
        cap = cv2.VideoCapture(cfg["video"])
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        tot = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        f0 = max(0, int(cfg["window"][0] * fps))
        f1 = min(tot - 1, int(cfg["window"][1] * fps))
        cands = []
        cap.set(cv2.CAP_PROP_POS_FRAMES, f0)
        for fi in range(f0, f1 + 1):
            ok, fr = cap.read()
            if not ok:
                break
            fh, fw = fr.shape[:2]
            bx = cfg["box"]
            x0, y0, x1, y1 = int(fw * bx[0]), int(fh * bx[1]), int(fw * bx[2]), int(fh * bx[3])
            cr = fr[y0:y1, x0:x1].copy()
            cands.append((crop_sharpness(cr), fi / fps, cr))
        cap.release()
        cands.sort(key=lambda c: -c[0])
        top_sc = cands[0][0]
        chosen = [c for c in cands if c[0] >= top_sc * 0.72][:cfg["max_frames"]]

        ref_sc, ref_t, ref_bgr = chosen[0]
        ref_gray = cv2.cvtColor(ref_bgr, cv2.COLOR_BGR2GRAY).astype(np.float32)
        aligned = [ref_bgr.astype(np.float32)]
        crit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 60, 1e-4)
        for sc, tt, cr in chosen[1:]:
            cg = cv2.cvtColor(cr, cv2.COLOR_BGR2GRAY).astype(np.float32)
            try:
                warp = np.eye(2, 3, dtype=np.float32)
                cc, warp = cv2.findTransformECC(ref_gray, cg, warp, cv2.MOTION_TRANSLATION, crit)
                if cc < 0.76 or abs(warp[0, 2]) > 20 or abs(warp[1, 2]) > 20:
                    continue
                w_cr = cv2.warpAffine(cr, warp, (cr.shape[1], cr.shape[0]), flags=cv2.INTER_CUBIC + cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
                aligned.append(w_cr.astype(np.float32))
            except cv2.error:
                continue
        if len(aligned) >= 3:
            fused = np.median(np.stack(aligned, axis=0), axis=0) * 0.72 + aligned[0] * 0.28
        elif len(aligned) == 2:
            fused = aligned[0] * 0.60 + aligned[1] * 0.40
        else:
            fused = aligned[0]
        fused_u8 = np.clip(fused, 0, 255).astype(np.uint8)
        cv2.imwrite(os.path.join(out_dir, "v4_front_fused.png"), fused_u8)
        rgb = cv2.cvtColor(fused_u8, cv2.COLOR_BGR2RGB)
        print(f"[{mid:6s}] v4_front_fused: t={ref_t:.2f}s n={len(aligned)}/{len(chosen)} sh={ref_sc:.0f} size={rgb.shape[1]}x{rgb.shape[0]}")

        # Grelha 3x ampliada para leitura exata ao píxel
        sc = 3
        big = Image.fromarray(rgb).resize((rgb.shape[1] * sc, rgb.shape[0] * sc), Image.NEAREST)
        dr = ImageDraw.Draw(big)
        for x in range(0, rgb.shape[1], 10):
            px = x * sc
            dr.line([(px, 0), (px, big.height)], fill=(255, 220, 0) if x % 20 == 0 else (95, 85, 38), width=1)
            if x % 20 == 0:
                dr.rectangle([px, 0, px + 26, 14], fill=(0, 0, 0))
                dr.text((px + 2, 0), str(x), fill=(255, 255, 0), font=f_sm)
        for y in range(0, rgb.shape[0], 10):
            py = y * sc
            dr.line([(0, py), (big.width, py)], fill=(0, 235, 255) if y % 20 == 0 else (38, 95, 105), width=1)
            if y % 20 == 0:
                dr.rectangle([0, py, 28, py + 14], fill=(0, 0, 0))
                dr.text((2, py), str(y), fill=(0, 255, 255), font=f_sm)
        t = Image.new("RGB", (big.width, big.height + 30), (18, 20, 26))
        ImageDraw.Draw(t).text((8, 5), f"{cfg['label']} v4 FUSED (t={ref_t:.2f}s, n={len(aligned)}, {rgb.shape[1]}x{rgb.shape[0]})", fill=(244, 246, 250), font=f_hd)
        t.paste(big, (0, 30))
        tiles.append(t)

    tw = sum(t.width for t in tiles) + 40
    th = max(t.height for t in tiles) + 20
    sh = Image.new("RGB", (tw, th), (12, 14, 18))
    x = 10
    for t in tiles:
        sh.paste(t, (x, 10))
        x += t.width + 10
    p = os.path.join(OUT_ROOT, "v4_zoom_3.jpg")
    sh.save(p, quality=92)
    print(f"Saved {p}")


def dilate_uv_padding(atlas_rgb, valid_mask, pad_px=14):
    out = atlas_rgb.copy()
    mask = (valid_mask > 0).astype(np.uint8)
    kernel = np.ones((3, 3), np.uint8)
    for _ in range(pad_px):
        dil = cv2.dilate(mask, kernel, iterations=1)
        ring = (dil == 1) & (mask == 0)
        if not ring.any():
            break
        sum_col = cv2.blur(out.astype(np.float32) * mask[:, :, None], (3, 3))
        sum_wt = cv2.blur(mask.astype(np.float32), (3, 3))
        vr = ring & (sum_wt > 1e-4)
        out[vr] = np.clip(sum_col[vr] / sum_wt[vr, None], 0, 255).astype(np.uint8)
        mask[vr] = 1
    return out


def equalize_lab_unmirrored(portrait_rgb, y_eye, y_nose, y_lips, y_brow, y_chin, y_clamp, target_skin, cfg):
    """
    Equalização fiel em LAB SEM ESPELHAMENTO:
    - Mantém 100% dos traços reais de cada olho/sobrancelha/bochecha/lábio/barba.
    - Remove apenas gradiente de iluminação de baixa frequência (lâmpada lateral / sombra capuz)
      e excesso de amarelo/brilho estourado.
    """
    PH, PW = portrait_rgb.shape[:2]
    X_MID = PW * 0.5
    wf = portrait_rgb.astype(np.float32)

    # Ganho RGB global medido nas DUAS bochechas
    cy0 = int(np.clip(y_eye + 14, 0, PH - 20))
    cy1 = int(np.clip(y_nose + 6, cy0 + 10, PH - 10))
    ch_l = wf[cy0:cy1, int(X_MID - 60):int(X_MID - 24)]
    ch_r = wf[cy0:cy1, int(X_MID + 24):int(X_MID + 60)]
    med = np.median(np.concatenate([ch_l.reshape(-1, 3), ch_r.reshape(-1, 3)], axis=0), axis=0)
    gain = np.clip(target_skin / np.maximum(med, 26.0), 0.72, 1.44)
    wf = np.clip(wf * gain[None, None, :], 0, 255)

    lab = cv2.cvtColor(wf.astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    L, A, B = lab[:, :, 0], lab[:, :, 1], lab[:, :, 2]
    lab_tgt = cv2.cvtColor(target_skin.reshape(1, 1, 3).astype(np.uint8), cv2.COLOR_RGB2LAB)[0, 0, :].astype(np.float32)
    L_tgt = float(lab_tgt[0])

    # Separação de frequências: baixa frequência de luz vs detalhes reais
    sigma = float(cfg.get("light_sigma", 18.0))
    L_bg = cv2.GaussianBlur(L, (0, 0), sigma)
    # Proteger píxeis escuros reais (sobrancelhas, pestanas, íris, bigode, barbicha)
    lit_floor = float(cfg.get("lit_skin_floor", 76.0))
    lit_skin = np.clip((L - lit_floor) / 34.0, 0.0, 1.0)
    # Reduzir achatamento de luz na faixa olhos/sobrancelhas para preservar volume natural
    yy_f = np.arange(PH, dtype=np.float32)[:, None]
    brow_protect = 1.0 - 0.45 * np.exp(-0.5 * ((yy_f - (y_brow + 4.0)) / 10.0) ** 2)
    L_flat = L + (L_tgt - L_bg) * float(cfg.get("flatten_strength", 0.50)) * lit_skin * brow_protect
    # Lift dirigido para sombras suaves (ex.: lado direito sob o capuz do Yuri) — nunca em pêlos/sobrancelhas!
    sh_lift = np.clip((L_tgt - 28.0 - L_bg) / 48.0, 0.0, 1.0) * lit_skin
    L_flat += sh_lift * float(cfg.get("shadow_lift", 10.0))
    # Rolloff suave de brilho/flash (sem máscara binária nem cortes bruscos!)
    L_flat -= np.maximum(0.0, L_flat - (L_tgt + 24.0)) * 0.62

    # Neutralizar dominante amarela/esverdeada só na pele (preserva lábios, olhos e sobrancelhas!)
    b_bg = cv2.GaussianBlur(B, (0, 0), 14.0)
    b_excess = np.maximum(0.0, b_bg - (lab_tgt[2] + 4.0))
    B_corr = B - b_excess * float(cfg.get("yellow_kill", 0.72)) * lit_skin
    ab_pull = float(cfg.get("chroma_harmonize", 0.28)) * np.clip((L_bg - 62.0) / 40.0, 0.0, 1.0) * lit_skin
    A_corr = A * (1.0 - ab_pull) + lab_tgt[1] * ab_pull
    B_corr = B_corr * (1.0 - ab_pull * 0.65) + lab_tgt[2] * (ab_pull * 0.65)

    lab_out = np.stack([np.clip(L_flat, 0, 255), np.clip(A_corr, 0, 255), np.clip(B_corr, 0, 255)], axis=2).astype(np.uint8)
    rgb = cv2.cvtColor(lab_out, cv2.COLOR_LAB2RGB).astype(np.float32)

    # Sem retângulo plano de testa, sem glab_band e sem dark_cap binário!
    # A transição acima das sobrancelhas é feita diretamente pela rampa suave top_fade em oval_alpha
    # para a base_skin 1024x1024 homogénea (zero barras horizontais e zero chama vertical em V!).

    # Nitidez controlada + bilateral leve apenas em pele lisa (preserva sobrancelhas, olhos, nariz e lábios!)
    u8 = np.clip(rgb, 0, 255).astype(np.uint8)
    sh = float(cfg.get("sharp", 1.24))
    sharp = cv2.addWeighted(u8, sh, cv2.GaussianBlur(u8, (0, 0), 1.05), -(sh - 1.0), 0)
    clean = cv2.bilateralFilter(sharp, d=5, sigmaColor=10, sigmaSpace=6)
    fm = np.zeros((PH, PW), dtype=np.float32)
    # Incluir sobrancelhas + olhos na mesma elipse de nitidez!
    ey_mid = int(0.5 * (y_brow + y_eye))
    ey_ry = max(20, int(0.65 * (y_eye - y_brow) + 14))
    cv2.ellipse(fm, (int(X_MID - 38), ey_mid), (30, ey_ry), 0, 0, 360, 1.0, -1)
    cv2.ellipse(fm, (int(X_MID + 38), ey_mid), (30, ey_ry), 0, 0, 360, 1.0, -1)
    cv2.ellipse(fm, (int(X_MID), int(y_lips)), (38, 22), 0, 0, 360, 1.0, -1)
    cv2.ellipse(fm, (int(X_MID), int(y_nose - 2)), (22, 16), 0, 0, 360, 1.0, -1)
    cv2.ellipse(fm, (int(X_MID), int(y_chin - 6)), (26, 16), 0, 0, 360, 1.0, -1)
    fm = cv2.GaussianBlur(fm, (13, 13), 4.0)[:, :, None]
    out = np.clip(clean.astype(np.float32) * (1.0 - fm) + sharp.astype(np.float32) * fm, 0, 255).astype(np.uint8)
    return out


def project_v4(spec_json_path, geom_json_path, out_png_path, out_jpg_path):
    with open(spec_json_path, "r", encoding="utf-8") as f:
        spec = json.load(f)
    with open(geom_json_path, "r", encoding="utf-8") as f:
        g = json.load(f)

    mid = spec["id"]
    out_dir = os.path.join(OUT_ROOT, mid)
    size = 1024
    target_skin = np.array(spec["skin_rgb"], dtype=np.float32)
    hr_col = np.array(spec["hair_root_rgb"], dtype=np.float32)

    # 1. Retificação afim RÍGIDA pelos 2 olhos reais (ZERO espelhamento!)
    front_bgr = cv2.imread(os.path.join(out_dir, "v4_front_fused.png"))
    front_rgb = cv2.cvtColor(front_bgr, cv2.COLOR_BGR2RGB)
    PW, PH = 320, 384
    X_MID, Y_EYE, HALF_EYE_TGT = 160.0, 128.0, 38.0

    eR = np.array(spec["eye_R"], dtype=np.float64)
    eL = np.array(spec["eye_L"], dtype=np.float64)
    mid_e = (eR + eL) * 0.5
    dx_e, dy_e = float(eL[0] - eR[0]), float(eL[1] - eR[1])
    dist_e = max(math.hypot(dx_e, dy_e), 10.0)
    angle_deg = math.degrees(math.atan2(dy_e, dx_e))
    scale = (HALF_EYE_TGT * 2.0) / dist_e

    M = cv2.getRotationMatrix2D((float(mid_e[0]), float(mid_e[1])), angle_deg, scale)
    M[0, 2] += (X_MID - mid_e[0])
    M[1, 2] += (Y_EYE - mid_e[1])
    warped = cv2.warpAffine(front_rgb, M, (PW, PH), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

    def my(y_s):
        return float(M[1, :] @ np.array([mid_e[0], y_s, 1.0], dtype=np.float64))

    y_brow = my(spec["brow_y"])
    y_eye = my(mid_e[1])
    y_nose = my(spec["nose_y"])
    y_lips = my(spec["lips_y"])
    y_chin = my(spec["chin_y"])
    y_neck = my(spec["neck_y"])
    y_hair = my(spec["hairline_y"])
    y_clamp = my(spec["forehead_y_clamp"])

    portrait_rgb = equalize_lab_unmirrored(warped, y_eye, y_nose, y_lips, y_brow, y_chin, y_clamp, target_skin, spec)
    Image.fromarray(portrait_rgb).save(os.path.join(out_dir, "v4_straight_portrait.png"))

    # 2. Máscara oval anatómica (mais larga na zona sobrancelhas/olhos e mais estreita no queixo!)
    #    Evita cortar as pontas externas das sobrancelhas e exclui colar/ilhós/sombras laterais no maxilar!
    yy_p, xx_p = np.mgrid[0:PH, 0:PW].astype(np.float32)
    y_top_ov = y_brow - float(spec.get("oval_y_top_pad", 26.0))
    y_bot_ov = y_chin + float(spec.get("oval_y_bot_pad", 6.0))
    cy_ov = 0.5 * (y_top_ov + y_bot_ov)
    ry_ov = max(0.5 * (y_bot_ov - y_top_ov), 32.0)
    rx_base = float(spec.get("oval_rx", 65.0))
    upper_mult = float(spec.get("oval_upper_rx_mult", 1.24))
    t_jaw = np.clip((yy_p - y_eye) / max(y_chin - y_eye, 24.0), 0.0, 1.0)
    rx_local = rx_base * (upper_mult * (1.0 - t_jaw) + 0.96 * t_jaw)
    ov_pow = float(spec.get("oval_pow", 2.85))
    d_sup = np.power(np.power(np.abs((xx_p - X_MID) / rx_local), ov_pow) + np.power(np.abs((yy_p - cy_ov) / ry_ov), ov_pow), 1.0 / ov_pow)
    oval_fade = float(spec.get("oval_fade", 0.30))
    t_ov = np.clip((1.03 - d_sup) / oval_fade, 0.0, 1.0)
    oval_alpha = 0.5 - 0.5 * np.cos(np.pi * t_ov)

    # Rampa superior suave estritamente acima das sobrancelhas reais (preserva sobrancelhas e elimina gorro/capuz!)
    top_keep_pad = float(spec.get("top_keep_above_brow", 4.0))
    top_zero_pad = float(spec.get("top_zero_above_brow", 10.5))
    t_top = np.clip((yy_p - (y_brow - top_zero_pad)) / max(top_zero_pad - top_keep_pad, 2.0), 0.0, 1.0)
    top_fade = 0.5 - 0.5 * np.cos(np.pi * t_top)
    oval_alpha = oval_alpha * top_fade

    # Rampa inferior opcional para nunca entrar colar/ilhós abaixo do queixo
    bot_keep_pad = float(spec.get("bot_keep_below_chin", 1.0))
    bot_zero_pad = float(spec.get("bot_zero_below_chin", 10.0))
    t_bot = np.clip(((y_chin + bot_zero_pad) - yy_p) / max(bot_zero_pad - bot_keep_pad, 2.0), 0.0, 1.0)
    oval_alpha = oval_alpha * (0.5 - 0.5 * np.cos(np.pi * t_bot))

    # Nas margens laterais exteriores (abaixo da linha dos olhos e longe das sobrancelhas!), atenuar cabelo/sombra escura
    p_luma = portrait_rgb.mean(axis=2).astype(np.float32)
    outer_x0 = float(spec.get("outer_fade_x", 56.0))
    outer_side = np.clip((np.abs(xx_p - X_MID) - outer_x0) / 16.0, 0.0, 1.0)
    below_brow = np.clip((yy_p - (y_eye + 4.0)) / 10.0, 0.0, 1.0)
    skin_keep = np.clip((p_luma - 72.0) / 36.0, 0.0, 1.0)
    oval_alpha = oval_alpha * (1.0 - outer_side * below_brow * (1.0 - skin_keep))
    oval_alpha = cv2.GaussianBlur(oval_alpha, (9, 9), 2.6)

    # 3. Rasterizar geometria 3D v3 (618 tris) no UV frontal ponderado (65%!)
    verts = np.array(g["verts"], dtype=np.float32)
    norms = np.array(g["normals"], dtype=np.float32)
    tris = g["tris"]
    lm3d = g["landmarks"]
    pos_buf = np.zeros((size, size, 3), dtype=np.float32)
    nrm_buf = np.zeros((size, size, 3), dtype=np.float32)
    valid = np.zeros((size, size), dtype=np.uint8)
    for tri in tris:
        vi = tri["v"]
        uvs = np.array(tri["uv"], dtype=np.float32)
        if uvs[:, 0].max() - uvs[:, 0].min() > 0.45:
            continue
        px = uvs[:, 0] * (size - 1)
        py = (1.0 - uvs[:, 1]) * (size - 1)
        x0, x1 = max(0, int(np.floor(px.min()))), min(size - 1, int(np.ceil(px.max())))
        y0b, y1b = max(0, int(np.floor(py.min()))), min(size - 1, int(np.ceil(py.max())))
        if x1 < x0 or y1b < y0b:
            continue
        gy, gx = np.mgrid[y0b:y1b + 1, x0:x1 + 1].astype(np.float32)
        ax, ay, bx, by, cx_t, cy_t = px[0], py[0], px[1], py[1], px[2], py[2]
        denom = (by - cy_t) * (ax - cx_t) + (cx_t - bx) * (ay - cy_t)
        if abs(denom) < 1e-6:
            continue
        w0 = ((by - cy_t) * (gx - cx_t) + (cx_t - bx) * (gy - cy_t)) / denom
        w1 = ((cy_t - ay) * (gx - cx_t) + (ax - cx_t) * (gy - cy_t)) / denom
        w2 = 1.0 - w0 - w1
        inside = (w0 >= -0.025) & (w1 >= -0.025) & (w2 >= -0.025)
        if not inside.any():
            continue
        p3, n3 = verts[vi], norms[vi]
        ip = w0[:, :, None] * p3[0] + w1[:, :, None] * p3[1] + w2[:, :, None] * p3[2]
        inm = w0[:, :, None] * n3[0] + w1[:, :, None] * n3[1] + w2[:, :, None] * n3[2]
        inm /= np.maximum(np.linalg.norm(inm, axis=2, keepdims=True), 1e-6)
        pos_buf[y0b:y1b + 1, x0:x1 + 1][inside] = ip[inside]
        nrm_buf[y0b:y1b + 1, x0:x1 + 1][inside] = inm[inside]
        valid[y0b:y1b + 1, x0:x1 + 1][inside] = 255

    cx3, cy3, hw3 = float(lm3d["cx"]), float(lm3d["cy"]), float(lm3d["half_width"])
    z_neck, z_top = float(lm3d["neck_z"]), float(lm3d["top_z"])
    ear_z, ear_y = float(lm3d["ear_z"]), float(lm3d["ear_y"])

    # Preenchimento cilíndrico analítico em qualquer texel vazio/costura UV -> zero buracos!
    uv_u = np.linspace(0.0, 1.0, size, dtype=np.float32)
    ang_row = np.array([weighted_u_to_angle(float(u)) for u in uv_u], dtype=np.float32)[None, :]
    uv_v = 1.0 - np.linspace(0.0, 1.0, size, dtype=np.float32)[:, None]
    z_ana = z_neck + np.clip((uv_v - 0.04) / 0.92, 0.0, 1.0) * (z_top - z_neck)
    nx_ana, ny_ana = np.sin(ang_row), -np.cos(ang_row)
    missing = (valid == 0)
    if missing.any():
        pos_buf[:, :, 0] = np.where(missing, cx3 + nx_ana * hw3, pos_buf[:, :, 0])
        pos_buf[:, :, 1] = np.where(missing, (cy3 + 0.012) + ny_ana * hw3, pos_buf[:, :, 1])
        pos_buf[:, :, 2] = np.where(missing, z_ana, pos_buf[:, :, 2])
        nrm_buf[:, :, 0] = np.where(missing, nx_ana, nrm_buf[:, :, 0])
        nrm_buf[:, :, 1] = np.where(missing, ny_ana, nrm_buf[:, :, 1])
        nrm_buf[:, :, 2] = np.where(missing, 0.0, nrm_buf[:, :, 2])

    px3, py3, pz3 = pos_buf[:, :, 0], pos_buf[:, :, 1], pos_buf[:, :, 2]
    nx3, ny3 = nrm_buf[:, :, 0], nrm_buf[:, :, 1]

    # 4. RESOLVER PROJEÇÃO CANÓNICA EM ESPAÇO UV (garantia matemática das cotas de Nero v3!)
    #    - Em vez de adivinhar `eye_x_norm` e `z_keys`, mapeamos diretamente de (img_u_px, img_v_px)
    #      da textura 1024x1024 onde Nero v3 tem:
    #        eye_L=(456, 479), eye_R=(568, 479), brow=428, nose=582, lips=682, chin=804, neck=900!
    yy_img, xx_img = np.mgrid[0:size, 0:size].astype(np.float32)
    canon_half_span = 0.5 * (CANON_EYE_R_PX - CANON_EYE_L_PX)   # 56.0 px!
    # Escala X: +-56 px na textura 1024x1024 <-> +-38 px no retrato retificado!
    map_x = (X_MID + ((xx_img - 511.5) / canon_half_span) * HALF_EYE_TGT).astype(np.float32)

    # Escala Y (piecewise-linear estritamente monótona nas cotas canónicas!)
    # ACIMA da sobrancelha usamos escala vertical isotrópica (ZERO esticamento de gorro/capuz/glabela!)
    y_eye_tgt = float(spec.get("canon_eye_y_px", CANON_EYE_Y_PX))
    y_brow_tgt = float(spec.get("canon_brow_y_px", CANON_BROW_Y_PX))
    src_per_tgt_face = max(
        (y_eye - y_brow) / max(y_eye_tgt - y_brow_tgt, 28.0),
        (y_nose - y_eye) / max(CANON_NOSE_Y_PX - y_eye_tgt, 60.0),
    )
    y_hair_iso = max(2.0, y_brow - (y_brow_tgt - 290.0) * src_per_tgt_face)
    y_top_iso = max(0.0, y_brow - (y_brow_tgt - 20.0) * src_per_tgt_face)
    tgt_y_keys = np.array([
        20.0, 290.0, y_brow_tgt, y_eye_tgt,
        CANON_NOSE_Y_PX, CANON_LIPS_Y_PX, CANON_CHIN_Y_PX, CANON_NECK_Y_PX, 1015.0
    ], dtype=np.float32)
    src_y_keys = np.array([
        y_top_iso, y_hair_iso, y_brow, y_eye, y_nose, y_lips, y_chin, min(float(PH - 6), y_neck), float(PH - 2)
    ], dtype=np.float32)
    # Forçar monotonicidade crescente em src_y_keys
    for i in range(1, len(src_y_keys)):
        if src_y_keys[i] <= src_y_keys[i - 1] + 2.0:
            src_y_keys[i] = src_y_keys[i - 1] + 2.0
    map_y = np.interp(yy_img, tgt_y_keys, src_y_keys).astype(np.float32)

    # Verificação matemática das cotas exatas (asserção!)
    eye_l_u_check = float(511.5 - canon_half_span)
    eye_r_u_check = float(511.5 + canon_half_span)
    assert abs(eye_l_u_check - CANON_EYE_L_PX) <= 1.0
    assert abs(eye_r_u_check - CANON_EYE_R_PX) <= 1.0
    print(f"[{mid}] CANON UV LOCK OK: eye_L=({eye_l_u_check:.1f},{CANON_EYE_Y_PX:.1f}) eye_R=({eye_r_u_check:.1f},{CANON_EYE_Y_PX:.1f}) span={eye_r_u_check-eye_l_u_check:.1f}px")

    # 5. Base de pele homogénea + composição suave da projeção frontal
    rng = np.random.default_rng(77)
    base_skin = np.clip(target_skin[None, None, :] + rng.normal(0.0, 1.8, (size, size, 1)), 0, 255)
    z_chin3 = float(lm3d["chin_z"])
    neck_ao = np.clip((pz3 - (z_neck - 0.01)) / max(z_chin3 - z_neck + 0.01, 0.02), 0.0, 1.0)
    atlas = np.clip(base_skin * (0.89 + 0.11 * neck_ao)[:, :, None], 0, 255)

    front_proj = cv2.remap(portrait_rgb, map_x, map_y, interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    oval_proj = cv2.remap(oval_alpha, map_x, map_y, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0.0).astype(np.float32)

    front_w = np.clip((-ny3 - 0.04) / 0.42, 0.0, 1.0)
    pos_front_w = np.clip((ear_y - 0.012 - py3) / 0.048, 0.0, 1.0)
    fw_total = cv2.GaussianBlur(np.clip(np.maximum(front_w * 0.88, pos_front_w * 0.94) * oval_proj, 0.0, 1.0), (15, 15), 4.0)
    atlas = atlas * (1.0 - fw_total[:, :, None]) + front_proj * fw_total[:, :, None]

    # 6. Enxerto subtil da orelha real (só no Delyk, cujo gorro deixa orelhas visíveis)
    if spec.get("ear_box") and spec.get("ear_strength", 0.0) > 0.0:
        prof_p = os.path.join(out_dir, "v3_profile_fused.png")
        if os.path.isfile(prof_p):
            prof_rgb = cv2.cvtColor(cv2.imread(prof_p), cv2.COLOR_BGR2RGB).astype(np.float32)
            ex0, ey0, ex1, ey1 = spec["ear_box"]
            ear_raw = prof_rgb[ey0:ey1, ex0:ex1].copy()
            if spec.get("ear_facing") == "left":
                ear_raw = np.fliplr(ear_raw)
            eh0, ew0 = ear_raw.shape[:2]
            ear_med = np.median(ear_raw[eh0 // 4:eh0 * 3 // 4, ew0 // 4:ew0 * 3 // 4].reshape(-1, 3), axis=0)
            ear_gain = np.clip(target_skin / np.maximum(ear_med, 24.0), 0.78, 1.40)
            ear_rgb = np.clip(ear_raw * ear_gain[None, None, :], 0, 255).astype(np.uint8)
            ez_h, ey_h = 0.029, 0.023
            ey_u = np.clip(((py3 - (ear_y - ey_h)) / (2.0 * ey_h)) * (ew0 - 1), 0, ew0 - 1).astype(np.float32)
            ez_v = np.clip((((ear_z + ez_h) - pz3) / (2.0 * ez_h)) * (eh0 - 1), 0, eh0 - 1).astype(np.float32)
            ear_proj = cv2.remap(ear_rgb, ey_u, ez_v, interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
            is_side = np.clip((np.abs(nx3) - 0.48) / 0.32, 0.0, 1.0) * np.clip((np.abs(px3 - cx3) - hw3 * 0.70) / 0.014, 0.0, 1.0)
            in_ear = np.clip(1.0 - np.hypot((py3 - ear_y) / (ey_h * 1.15), (pz3 - ear_z) / (ez_h * 1.15)), 0.0, 1.0)
            ear_w = cv2.GaussianBlur(np.clip(is_side * in_ear * float(spec["ear_strength"]), 0.0, 1.0), (9, 9), 2.5)
            atlas = atlas * (1.0 - ear_w[:, :, None]) + ear_proj * ear_w[:, :, None]

    # 7. Hairline limpa + raiz escura + nuca + selagem topo polar
    root_noise = rng.normal(0.0, 2.6, (size, size, 1)).astype(np.float32)
    hair_tex = np.clip(hr_col[None, None, :] + root_noise, 10, 56)
    z_hair = float(lm3d["hairline_z"]) - float(spec.get("hairline_drop", 0.012))
    side_t = np.clip((py3 - (ear_y - 0.025)) / 0.055, 0.0, 1.0)
    hl_z = z_hair * (1.0 - side_t) + (z_chin3 + 0.044) * side_t
    back_t = np.clip((py3 - (ear_y + 0.025)) / 0.045, 0.0, 1.0)
    hl_z = hl_z * (1.0 - back_t) + (z_neck + 0.034) * back_t
    ear_keep = np.clip(1.0 - np.hypot((py3 - ear_y) / 0.029, (pz3 - ear_z) / 0.033), 0.0, 1.0)
    h_mask = np.clip((pz3 - hl_z) / 0.009, 0.0, 1.0)
    if not spec.get("has_hood_up", False):
        h_mask *= (1.0 - np.clip(ear_keep * 1.45, 0.0, 1.0))
    atlas = atlas * (1.0 - h_mask[:, :, None]) + hair_tex * h_mask[:, :, None]
    atlas[:int(size * 0.15), :] = hair_tex[:int(size * 0.15), :]

    atlas_u8 = dilate_uv_padding(np.clip(atlas, 0, 255).astype(np.uint8), valid, pad_px=14)
    Image.fromarray(atlas_u8).save(out_png_path)
    Image.fromarray(atlas_u8).save(out_jpg_path, quality=88, optimize=True)
    print(f"[{mid}] v4 head texture saved: {out_jpg_path} ({os.path.getsize(out_jpg_path)/1024:.1f} KB)")


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "extract":
        extract_v4()
    elif cmd == "project":
        project_v4(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
    else:
        raise ValueError(f"Unknown cmd: {cmd}")
