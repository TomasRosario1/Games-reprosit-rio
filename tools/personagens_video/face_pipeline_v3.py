"""
Pipeline Facial v3.7 (100% Python/OpenCV fiel — ZERO IA generativa):
- Usa os 5 frames multi-frame fundidos ao nível dos olhos (`v3_front_fused.png` + `v3_profile_fused.png`).
- Retificação afim exata centrada na PONTE DO NARIZ (zero efeito ciclope / monocelha no Nero 3/4!).
- Hairline masculina equilibrada (`z_hair - 0.014m` — acaba com testa demasiado alta!).
- Malha v3 `SIMPLE Subsurf + Smooth leve` (~618 tris, 100% simétrica, mandíbula/queixo/nariz firmes!)
  com UV frontal ponderado (65% da largura 1024x1024 para cara + orelhas).
- Santana & Samuka: 100% ambos os lados reais sem espelhamento.
- Delyk: remove faixa amarela da lâmpada lateral na bochecha esquerda + equilibra luz.
- Yuri: levanta sombra do capuz sobre o olho/têmpora direita + remove cordões brancos do pescoço.
- Nero: corrige o lado 3/4 encurtado (3.2:1 com flare de candeeiro) centrando exatamente na ponte do nariz
  e preserva a orelha real + brinco de prata de `v3_profile_fused.png`!
"""
import json
import math
import os
import sys
import cv2
import numpy as np
from PIL import Image

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_ROOT = os.path.join(SCRIPT_DIR, "out")

FACE_SPEC = {
    "nero_real": {
        "skin_rgb": [152, 110, 88],
        "hair_root_rgb": [24, 21, 22],
        "has_hood_up": False,
        # Alinhado exatamente na ponte do nariz (x=152, y=83) -> olhos abertos e proporcionais!
        "anchor_x": 152.0,
        "anchor_y": 83.0,
        "half_eye_src": 23.0,
        "rot_deg": 0.0,
        "brow_y": 65.0,
        "nose_y": 109.0,
        "lips_y": 131.0,
        "chin_y": 162.0,
        "neck_y": 186.0,
        "hairline_y": 36.0,
        "forehead_y_clamp": 44.0,
        "ear_box": [104, 42, 132, 80],
        "ear_facing": "right",
        "ear_strength": 0.88,
        "flatten_strength": 0.36,
        "yellow_kill": 0.30,
        "sharp": 1.30,
        "eye_x_norm": 0.44,               # alinha olhos + sobrancelhas largos (adeus efeito ciclope!)
        "oval_rx": 96.0,
        "oval_y_top_pad": 32.0,
        "oval_y_bot_pad": 18.0,
        "clean_fh_bias": 0.55,
        "hairline_drop": 0.015,
        "mirror_mode": "left_to_right",
        "mirror_blend_start": 0.0,
        "mirror_blend_w": 10.0,
    },
    "santana": {
        "skin_rgb": [186, 134, 96],
        "hair_root_rgb": [24, 21, 22],
        "has_hood_up": False,
        "anchor_x": 162.5,
        "anchor_y": 93.0,                 # desce os olhos ligeiramente para o centro da órbita!
        "half_eye_src": 18.5,             # proporção ocular mais elegante e natural
        "rot_deg": 1.7,
        "brow_y": 79.0,
        "nose_y": 117.0,
        "lips_y": 135.0,
        "chin_y": 172.0,
        "neck_y": 193.0,
        "hairline_y": 58.0,
        "forehead_y_clamp": 66.0,
        "ear_box": [146, 92, 174, 136],
        "ear_facing": "right",
        "ear_strength": 0.88,
        "flatten_strength": 0.32,
        "yellow_kill": 0.25,
        "sharp": 1.32,
        "eye_x_norm": 0.32,
        "oval_rx": 94.0,
        "oval_y_top_pad": 30.0,
        "oval_y_bot_pad": 18.0,
        "clean_fh_bias": 0.55,
        "hairline_drop": 0.014,
        "mirror_mode": None,
    },
    "delyk": {
        "skin_rgb": [178, 132, 104],
        "hair_root_rgb": [22, 22, 25],
        "has_hood_up": False,
        "anchor_x": 120.5,
        "anchor_y": 75.0,                 # centro exato das pupilas reais!
        "half_eye_src": 16.0,
        "rot_deg": 1.5,
        "brow_y": 63.0,
        "nose_y": 92.0,
        "lips_y": 106.0,
        "chin_y": 131.0,
        "neck_y": 149.0,
        "hairline_y": 56.0,
        "forehead_y_clamp": 62.0,
        "ear_box": [134, 62, 152, 88],
        "ear_facing": "left",
        "ear_strength": 0.55,
        "flatten_strength": 0.48,
        "yellow_kill": 0.72,
        "sharp": 1.34,
        "eye_x_norm": 0.34,
        "oval_rx": 86.0,
        "oval_y_top_pad": 24.0,
        "oval_y_bot_pad": 14.0,
        "clean_fh_bias": 0.65,
        "hairline_drop": 0.014,
        "mirror_mode": "right_to_left",
        "mirror_blend_start": 0.0,
        "mirror_blend_w": 12.0,
    },
    "samuka": {
        "skin_rgb": [172, 130, 106],
        "hair_root_rgb": [20, 22, 26],
        "has_hood_up": True,
        "anchor_x": 104.0,
        "anchor_y": 110.5,
        "half_eye_src": 19.0,
        "rot_deg": -1.5,
        "brow_y": 97.0,
        "nose_y": 141.0,
        "lips_y": 163.0,
        "chin_y": 194.0,
        "neck_y": 212.0,
        "hairline_y": 84.0,
        "forehead_y_clamp": 95.0,
        "ear_box": None,
        "ear_facing": "left",
        "ear_strength": 0.0,
        "flatten_strength": 0.54,
        "yellow_kill": 0.35,
        "sharp": 1.38,
        "eye_x_norm": 0.34,               # olhos bem centrados nas lentes dos óculos 3D!
        "oval_rx": 86.0,
        "oval_y_top_pad": 22.0,
        "oval_y_bot_pad": 14.0,
        "clean_fh_bias": 0.78,
        "hairline_drop": 0.010,
        "mirror_mode": None,
    },
    "yuri": {
        "skin_rgb": [180, 130, 102],
        "hair_root_rgb": [36, 40, 30],
        "has_hood_up": True,
        "anchor_x": 123.0,
        "anchor_y": 47.5,
        "half_eye_src": 15.0,
        "rot_deg": -1.5,
        "brow_y": 39.0,
        "nose_y": 67.0,
        "lips_y": 82.0,
        "chin_y": 105.0,
        "neck_y": 119.0,
        "hairline_y": 33.0,
        "forehead_y_clamp": 42.0,         # limpa pico de sombra no centro da testa!
        "ear_box": None,
        "ear_facing": "left",
        "ear_strength": 0.0,
        "flatten_strength": 0.54,
        "yellow_kill": 0.40,
        "sharp": 1.34,
        "eye_x_norm": 0.42,               # mesma largura heroica/reta do Nero v3.8!
        "oval_rx": 88.0,
        "oval_y_top_pad": 16.0,
        "oval_y_bot_pad": 6.0,
        "clean_fh_bias": 0.76,
        "hairline_drop": 0.010,
        "mirror_mode": "left_to_right",
        "mirror_blend_start": 0.0,
        "mirror_blend_w": 12.0,
    },
}


def weighted_u_to_angle(u):
    if 0.175 <= u <= 0.825:
        return math.radians(((u - 0.5) / 0.325) * 95.0)
    if u > 0.825:
        return math.radians(95.0 + ((u - 0.825) / 0.155) * 85.0)
    return math.radians(-95.0 - ((0.175 - u) / 0.155) * 85.0)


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


def build_straight_portrait(front_rgb, spec):
    PW, PH = 320, 384
    X_MID = 160.0
    Y_EYE = 128.0
    HALF_EYE_TGT = 38.0
    EYE_DIST_TGT = HALF_EYE_TGT * 2.0

    ax = float(spec["anchor_x"])
    ay = float(spec["anchor_y"])
    scale = HALF_EYE_TGT / max(float(spec["half_eye_src"]), 6.0)
    M = cv2.getRotationMatrix2D((ax, ay), float(spec["rot_deg"]), scale)
    M[0, 2] += (X_MID - ax)
    M[1, 2] += (Y_EYE - ay)

    warped = cv2.warpAffine(
        front_rgb, M, (PW, PH),
        flags=cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_REPLICATE,
    ).astype(np.float32)

    def map_y(y_src):
        return float(M[1, :] @ np.array([ax, y_src, 1.0], dtype=np.float64))

    y_brow = map_y(spec["brow_y"])
    y_eye = map_y(ay)
    y_nose = map_y(spec["nose_y"])
    y_lips = map_y(spec["lips_y"])
    y_chin = map_y(spec["chin_y"])
    y_neck = map_y(spec["neck_y"])
    y_hair = map_y(spec["hairline_y"])
    y_clamp = map_y(spec["forehead_y_clamp"])

    # Reparar lado danificado (3/4 glare no Nero, lista amarela no Delyk, sombra do capuz no Yuri)
    # ANTES da medição de pele para que o ganho de cor seja 100% homogéneo!
    mm = spec.get("mirror_mode")
    if mm in ("left_to_right", "right_to_left"):
        mir = np.fliplr(warped)
        xx_m = np.arange(PW, dtype=np.float32)[None, :]
        b0 = float(spec.get("mirror_blend_start", 0.0))
        bw = float(spec.get("mirror_blend_w", 14.0))
        if mm == "left_to_right":
            # Esquerda (x < X_MID) é limpa; substitui suavemente para a direita (x > X_MID + b0)
            m_w = np.clip((xx_m - (X_MID + b0)) / bw, 0.0, 1.0)
        else:
            # Direita (x > X_MID) é limpa; substitui suavemente para a esquerda (x < X_MID - b0)
            m_w = np.clip(((X_MID - b0) - xx_m) / bw, 0.0, 1.0)
        m_w = np.broadcast_to(m_w, (PH, PW)).copy()
        m_w = cv2.GaussianBlur(m_w, (13, 13), 4.0)[:, :, None]
        warped = warped * (1.0 - m_w) + mir * m_w

    # Medir cor real nas DUAS bochechas
    cy0 = int(np.clip(y_eye + 14, 0, PH - 20))
    cy1 = int(np.clip(y_nose + 4, cy0 + 10, PH - 10))
    ch_r = warped[cy0:cy1, int(X_MID - 62):int(X_MID - 24)]
    ch_l = warped[cy0:cy1, int(X_MID + 24):int(X_MID + 62)]
    med_cheek = np.median(np.concatenate([ch_r.reshape(-1, 3), ch_l.reshape(-1, 3)], axis=0), axis=0)
    target_skin = np.array(spec["skin_rgb"], dtype=np.float32)
    gain = np.clip(target_skin / np.maximum(med_cheek, 26.0), 0.72, 1.42)
    warped = np.clip(warped * gain[None, None, :], 0, 255)

    # Equalização suave de iluminação + remoção de dominante amarela em LAB
    lab = cv2.cvtColor(warped.astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    L = lab[:, :, 0]
    lab_tgt = cv2.cvtColor(target_skin.reshape(1, 1, 3).astype(np.uint8), cv2.COLOR_RGB2LAB)[0, 0, :].astype(np.float32)
    L_tgt = float(lab_tgt[0])
    L_low = cv2.GaussianBlur(L, (0, 0), 22.0)
    lit_mask = np.clip((L - 38.0) / 36.0, 0.0, 1.0)
    L_corr = L + (L_tgt - L_low) * float(spec["flatten_strength"]) * lit_mask
    L_corr -= np.maximum(0.0, L_corr - (L_tgt + 42.0)) * 0.45
    lab[:, :, 0] = np.clip(L_corr, 0, 255)
    ab_mask = np.clip((L_low - 42.0) / 38.0, 0.0, 1.0) * 0.28
    lab[:, :, 1] = np.clip(lab[:, :, 1] * (1.0 - ab_mask) + lab_tgt[1] * ab_mask, 0, 255)
    lab[:, :, 2] = np.clip(lab[:, :, 2] * (1.0 - ab_mask) + lab_tgt[2] * ab_mask, 0, 255)
    y_ex = np.maximum(0.0, lab[:, :, 2] - (lab_tgt[2] + 4.0))
    lab[:, :, 2] = np.clip(lab[:, :, 2] - y_ex * float(spec.get("yellow_kill", 0.30)), 0, 255)
    p_bal = cv2.cvtColor(lab.astype(np.uint8), cv2.COLOR_LAB2RGB).astype(np.float32)

    # Limpar testa superior acima de `y_clamp` (zero borda escura de gorro/capuz sobre as sobrancelhas!)
    clamp_row = int(np.clip(y_clamp, 12, int(y_brow - 5)))
    if clamp_row > 0:
        yy_f = np.arange(PH, dtype=np.float32)[:, None]
        f_blend = np.clip((float(clamp_row) - yy_f) / 14.0, 0.0, 1.0)[:, :, None]
        s0, s1 = clamp_row, max(clamp_row + 6, int(y_brow - 2))
        fh_patch = p_bal[s0:s1, int(X_MID - 44):int(X_MID + 44)]
        fh_col = np.median(fh_patch.reshape(-1, 3), axis=0) if fh_patch.size else target_skin
        bias = float(spec.get("clean_fh_bias", 0.65))
        clean_fh = target_skin * bias + fh_col * (1.0 - bias)
        p_bal = p_bal * (1.0 - f_blend) + clean_fh[None, None, :] * f_blend

    # Nitidez controlada + suavização leve ISO só fora dos olhos/nariz/boca
    p_u8 = np.clip(p_bal, 0, 255).astype(np.uint8)
    s_amt = float(spec["sharp"])
    p_sharp = cv2.addWeighted(p_u8, s_amt, cv2.GaussianBlur(p_u8, (0, 0), 1.05), -(s_amt - 1.0), 0)
    p_clean = cv2.bilateralFilter(p_sharp, d=5, sigmaColor=10, sigmaSpace=6)
    feat_mask = np.zeros((PH, PW), dtype=np.float32)
    cv2.ellipse(feat_mask, (int(X_MID - 38), int(y_eye)), (24, 18), 0, 0, 360, 1.0, -1)
    cv2.ellipse(feat_mask, (int(X_MID + 38), int(y_eye)), (24, 18), 0, 0, 360, 1.0, -1)
    cv2.ellipse(feat_mask, (int(X_MID), int(y_lips)), (36, 20), 0, 0, 360, 1.0, -1)
    cv2.ellipse(feat_mask, (int(X_MID), int(y_nose - 4)), (19, 15), 0, 0, 360, 1.0, -1)
    feat_mask = cv2.GaussianBlur(feat_mask, (13, 13), 4.0)[:, :, None]
    p_final = np.clip(p_clean.astype(np.float32) * (1.0 - feat_mask) + p_sharp.astype(np.float32) * feat_mask, 0, 255).astype(np.uint8)

    # Máscara superelíptica generosa (sobrancelhas + olhos + cavanhaque 100%, zero paredes/cordões!)
    yy_p, xx_p = np.mgrid[0:PH, 0:PW].astype(np.float32)
    y_top_ov = y_brow - float(spec.get("oval_y_top_pad", 24.0))
    y_bot_ov = y_chin + float(spec.get("oval_y_bot_pad", 12.0))
    cy_ov = 0.5 * (y_top_ov + y_bot_ov)
    ry_ov = max(0.5 * (y_bot_ov - y_top_ov), 32.0)
    rx_ov = float(spec.get("oval_rx", 86.0))
    nx_ov = np.abs((xx_p - X_MID) / rx_ov)
    ny_ov = np.abs((yy_p - cy_ov) / ry_ov)
    d_sup = np.power(np.power(nx_ov, 3.4) + np.power(ny_ov, 3.4), 1.0 / 3.4)
    oval_alpha = cv2.GaussianBlur(np.clip((1.05 - d_sup) / 0.22, 0.0, 1.0), (17, 17), 5.0)

    plm = {
        "cx": X_MID,
        "half_face_w": HALF_EYE_TGT / float(spec.get("eye_x_norm", 0.34)),
        "hairline_y": max(8.0, y_hair),
        "brow_y": y_brow,
        "eye_y": y_eye,
        "nose_y": y_nose,
        "lips_y": y_lips,
        "chin_y": y_chin,
        "neck_y": min(float(PH - 8), y_neck),
    }
    return p_final, oval_alpha, plm


def run_project(lm_json_path, geom_json_path, out_png_path, out_jpg_path):
    with open(lm_json_path, "r", encoding="utf-8") as f:
        lm_data = json.load(f)
    mid = lm_data["id"]
    spec = FACE_SPEC[mid]
    out_dir = os.path.join(OUT_ROOT, mid)
    size = 1024

    with open(geom_json_path, "r", encoding="utf-8") as f:
        g = json.load(f)

    verts = np.array(g["verts"], dtype=np.float32)
    norms = np.array(g["normals"], dtype=np.float32)
    tris = g["tris"]
    lm3d = g["landmarks"]

    front_bgr = cv2.imread(os.path.join(out_dir, "v3_front_fused.png"))
    front_rgb = cv2.cvtColor(front_bgr, cv2.COLOR_BGR2RGB)
    portrait_rgb, oval_alpha, plm = build_straight_portrait(front_rgb, spec)
    Image.fromarray(portrait_rgb).save(os.path.join(out_dir, "v3_straight_portrait.png"))

    skin_arr = np.array(spec["skin_rgb"], dtype=np.float32)
    hr_col = np.array(spec["hair_root_rgb"], dtype=np.float32)

    # 1. Rasterizar os 618 triângulos no UV frontal ponderado (65% frontal!)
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

    cx3, cy3, half_w3 = float(lm3d["cx"]), float(lm3d["cy"]), float(lm3d["half_width"])
    z_neck, z_chin, z_lips = float(lm3d["neck_z"]), float(lm3d["chin_z"]), float(lm3d["lips_z"])
    z_nose, z_eye, z_brow = float(lm3d["nose_z"]), float(lm3d["eye_z"]), float(lm3d["brow_z"])
    z_hair = float(lm3d["hairline_z"]) - float(spec.get("hairline_drop", 0.012))
    z_top = float(lm3d["top_z"])
    ear_z, ear_y = float(lm3d["ear_z"]), float(lm3d["ear_y"])

    # Preenchimento analítico em costuras UV -> ZERO buracos bege!
    uv_u = np.linspace(0.0, 1.0, size, dtype=np.float32)
    ang_row = np.array([weighted_u_to_angle(float(u)) for u in uv_u], dtype=np.float32)[None, :]
    uv_v = 1.0 - np.linspace(0.0, 1.0, size, dtype=np.float32)[:, None]
    z_ana = z_neck + np.clip((uv_v - 0.04) / 0.92, 0.0, 1.0) * (z_top - z_neck)
    nx_ana, ny_ana = np.sin(ang_row), -np.cos(ang_row)
    missing = (valid == 0)
    if missing.any():
        pos_buf[:, :, 0] = np.where(missing, cx3 + nx_ana * half_w3, pos_buf[:, :, 0])
        pos_buf[:, :, 1] = np.where(missing, (cy3 + 0.012) + ny_ana * half_w3, pos_buf[:, :, 1])
        pos_buf[:, :, 2] = np.where(missing, z_ana, pos_buf[:, :, 2])
        nrm_buf[:, :, 0] = np.where(missing, nx_ana, nrm_buf[:, :, 0])
        nrm_buf[:, :, 1] = np.where(missing, ny_ana, nrm_buf[:, :, 1])
        nrm_buf[:, :, 2] = np.where(missing, 0.0, nrm_buf[:, :, 2])

    px3, py3, pz3 = pos_buf[:, :, 0], pos_buf[:, :, 1], pos_buf[:, :, 2]
    nx3, ny3 = nrm_buf[:, :, 0], nrm_buf[:, :, 1]

    rng = np.random.default_rng(77)
    yy_a, xx_a = np.mgrid[0:size, 0:size].astype(np.float32)
    base_skin = np.clip(skin_arr[None, None, :] + rng.normal(0.0, 1.9, (size, size, 1)), 0, 255)
    neck_ao = np.clip((pz3 - (z_neck - 0.01)) / max(z_chin - z_neck + 0.01, 0.02), 0.0, 1.0)
    atlas = np.clip(base_skin * (0.89 + 0.11 * neck_ao)[:, :, None], 0, 255)

    # 2. Projeção frontal contínua 3D
    z_keys = np.array([z_neck, z_chin, z_lips, z_nose, z_eye, z_brow, z_hair, z_top], dtype=np.float32)
    y_keys = np.array([
        plm["neck_y"], plm["chin_y"], plm["lips_y"], plm["nose_y"],
        plm["eye_y"], plm["brow_y"], plm["hairline_y"], 2.0
    ], dtype=np.float32)
    for i in range(1, len(y_keys)):
        if y_keys[i] >= y_keys[i - 1] - 2.0:
            y_keys[i] = y_keys[i - 1] - 2.0

    map_y = np.interp(pz3, z_keys, y_keys).astype(np.float32)
    dx_norm = (px3 - cx3) / max(half_w3, 0.04)
    dx_mapped = np.sign(dx_norm) * np.minimum(np.abs(dx_norm), 0.90)
    map_x = (plm["cx"] + dx_mapped * plm["half_face_w"]).astype(np.float32)

    front_proj = cv2.remap(portrait_rgb, map_x, map_y, interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    oval_proj = cv2.remap(oval_alpha, map_x, map_y, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0.0).astype(np.float32)

    front_w = np.clip((-ny3 - 0.06) / 0.44, 0.0, 1.0)
    pos_front_w = np.clip((ear_y - 0.012 - py3) / 0.048, 0.0, 1.0)
    fw_total = np.clip(np.maximum(front_w * 0.86, pos_front_w * 0.92) * oval_proj, 0.0, 1.0)
    fw_total = cv2.GaussianBlur(fw_total, (15, 15), 4.0)
    atlas = atlas * (1.0 - fw_total[:, :, None]) + front_proj * fw_total[:, :, None]

    # 3. Enxerto limpo da orelha real (+ brinco no Nero / orelha nítida no Santana / lóbulo no Delyk!)
    if spec["ear_box"] is not None and spec["ear_strength"] > 0.0:
        prof_bgr = cv2.imread(os.path.join(out_dir, "v3_profile_fused.png"))
        prof_rgb = cv2.cvtColor(prof_bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
        ex0, ey0, ex1, ey1 = spec["ear_box"]
        ear_raw = prof_rgb[ey0:ey1, ex0:ex1].copy()
        if spec["ear_facing"] == "left":
            ear_raw = np.fliplr(ear_raw)
        eh0, ew0 = ear_raw.shape[:2]
        ear_med = np.median(ear_raw[eh0 // 4:eh0 * 3 // 4, ew0 // 4:ew0 * 3 // 4].reshape(-1, 3), axis=0)
        ear_gain = np.clip(skin_arr / np.maximum(ear_med, 24.0), 0.78, 1.40)
        ear_rgb = np.clip(ear_raw * ear_gain[None, None, :], 0, 255).astype(np.uint8)
        ear_z_half, ear_y_half = 0.029, 0.023
        ey_u = np.clip(((py3 - (ear_y - ear_y_half)) / (2.0 * ear_y_half)) * (ew0 - 1), 0, ew0 - 1).astype(np.float32)
        ez_v = np.clip((((ear_z + ear_z_half) - pz3) / (2.0 * ear_z_half)) * (eh0 - 1), 0, eh0 - 1).astype(np.float32)
        ear_proj = cv2.remap(ear_rgb, ey_u, ez_v, interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
        is_side = np.clip((np.abs(nx3) - 0.48) / 0.32, 0.0, 1.0) * np.clip((np.abs(px3 - cx3) - half_w3 * 0.70) / 0.014, 0.0, 1.0)
        in_ear = np.clip(1.0 - np.hypot((py3 - ear_y) / (ear_y_half * 1.15), (pz3 - ear_z) / (ear_z_half * 1.15)), 0.0, 1.0)
        ear_w = cv2.GaussianBlur(np.clip(is_side * in_ear * float(spec["ear_strength"]), 0.0, 1.0), (9, 9), 2.5)
        atlas = atlas * (1.0 - ear_w[:, :, None]) + ear_proj * ear_w[:, :, None]

    # 4. Hairline reta masculina equilibrada + raiz escura + nuca
    root_noise = rng.normal(0.0, 2.8, (size, size, 1)).astype(np.float32)
    root_strands = (np.sin(xx_a * 0.24) * 2.2 + np.sin(yy_a * 0.14) * 1.3)[:, :, None]
    hair_tex = np.clip(hr_col[None, None, :] + root_noise + root_strands, 10, 56)

    side_t = np.clip((py3 - (ear_y - 0.025)) / 0.055, 0.0, 1.0)
    hl_z = z_hair * (1.0 - side_t) + (z_chin + 0.044) * side_t
    back_t = np.clip((py3 - (ear_y + 0.025)) / 0.045, 0.0, 1.0)
    hl_z = hl_z * (1.0 - back_t) + (z_neck + 0.034) * back_t
    ear_keep = np.clip(1.0 - np.hypot((py3 - ear_y) / 0.029, (pz3 - ear_z) / 0.033), 0.0, 1.0)
    h_mask = np.clip((pz3 - hl_z) / 0.009, 0.0, 1.0)
    if not spec["has_hood_up"]:
        h_mask *= (1.0 - np.clip(ear_keep * 1.45, 0.0, 1.0))
    atlas = atlas * (1.0 - h_mask[:, :, None]) + hair_tex * h_mask[:, :, None]
    atlas[:int(size * 0.15), :] = hair_tex[:int(size * 0.15), :]

    atlas_u8 = dilate_uv_padding(np.clip(atlas, 0, 255).astype(np.uint8), valid, pad_px=14)
    Image.fromarray(atlas_u8).save(out_png_path)
    Image.fromarray(atlas_u8).save(out_jpg_path, quality=88, optimize=True)
    print(f"[{mid}] v3.7 head texture saved: {out_jpg_path} ({os.path.getsize(out_jpg_path)/1024:.1f} KB)")


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "project":
        run_project(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
    else:
        raise ValueError(f"Unknown cmd: {cmd}")
