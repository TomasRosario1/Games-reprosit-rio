"""
Gera texturas do corpo (<id>_body_1024.png/.jpg), cabeça 3D (<id>_head_1024.png/.jpg)
e texturas de acessórios para Santana, Delyk Desosa, DJ Samuka e YuriNR5.
"""
import json
import os
import sys
import cv2
import numpy as np
from PIL import Image

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_ROOT = os.path.join(SCRIPT_DIR, "out")
BASE_GLB = r"T:\Games-reprosit-rio\web\assets\characters\base\personagem_m_andar.glb"
BASE_TEX = os.path.join(OUT_ROOT, "nero_real", "base_tex_extracted.png")

sys.path.insert(0, SCRIPT_DIR)
from inspect_glb_uv import load_glb_mesh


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


def tint_with_folds(base_rgb, target_rgb, min_luma, max_luma, fold_strength=0.42):
    """Recolore preservando as dobras estruturais clássicas do vestuário de Emmet_Skin."""
    b = base_rgb.astype(np.float32)
    b_lum = 0.299 * b[:, :, 0] + 0.587 * b[:, :, 1] + 0.114 * b[:, :, 2]
    valid = b_lum > 10
    b_med = float(np.median(b_lum[valid])) if valid.any() else 64.0
    rel = np.clip((b_lum / max(b_med, 12.0) - 1.0) * fold_strength + 1.0, 0.65, 1.32)

    tgt = np.array(target_rgb, dtype=np.float32)
    t_lum = max(float(0.299 * tgt[0] + 0.587 * tgt[1] + 0.114 * tgt[2]), 8.0)
    # Normalizar cor e escalar luminância para intervalo legível à noite
    chroma = tgt / t_lum
    out_lum = np.clip(t_lum * rel, min_luma, max_luma)
    out = np.clip(out_lum[:, :, None] * chroma[None, None, :], 0, 255)
    # Leve micro-textura orgânica de tecido
    rng = np.random.default_rng(7)
    out = np.clip(out + rng.normal(0.0, 1.6, out.shape), 0, 255).astype(np.uint8)
    return out


def transfer_skin_tone(base_patch_rgb, target_rgb, preserve_detail=0.68):
    b = base_patch_rgb.astype(np.float32) / 255.0
    luma = 0.299 * b[:, :, 0] + 0.587 * b[:, :, 1] + 0.114 * b[:, :, 2]
    med = max(float(np.median(luma[luma > 0.08])) if (luma > 0.08).any() else 0.4, 0.1)
    rel = np.clip((luma / med - 1.0) * preserve_detail + 1.0, 0.40, 1.44)
    tgt = np.array(target_rgb, dtype=np.float32)[None, None, :]
    return np.clip(tgt * rel[:, :, None], 0, 255).astype(np.uint8)


def measure_skin_rgb(manifest, out_dir):
    # Permite skin_rgb calibrado opcional no manifesto para evitar cast amarelo/roxo noturno
    if "skin_rgb_override" in manifest:
        return np.array(manifest["skin_rgb_override"], dtype=np.float32)
    f_bgr = cv2.imread(os.path.join(out_dir, "frame_rosto_source.png"))
    f_rgb = cv2.cvtColor(f_bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
    y0, y1, x0, x1 = manifest["face"]["cheek_box"]
    cheek = f_rgb[y0:y1, x0:x1]
    med = np.median(cheek.reshape(-1, 3), axis=0)
    # Clamping suave sem distorcer o canal azul (elimina tom roxo/amarelo!)
    skin = np.clip(med * np.array([1.03, 1.04, 1.06]), 62, 218)
    return skin


def build_body_atlas(manifest):
    mid = manifest["id"]
    out_dir = os.path.join(OUT_ROOT, mid)
    os.makedirs(out_dir, exist_ok=True)
    S = 1024
    of = manifest["outfit"]
    skin_rgb = measure_skin_rgb(manifest, out_dir)
    print(f"[{mid}] Measured skin RGB: {skin_rgb.round(1)}")

    base_rgb = np.array(Image.open(BASE_TEX).convert("RGB").resize((S, S), Image.BICUBIC), dtype=np.uint8)
    atlas = np.zeros((S, S, 3), dtype=np.uint8)

    # 1. CASACO (topo-esquerda: x 0..740, y 0..456)
    j_rgb = of["jacket_rgb"]
    j_min, j_max = of["jacket_min"], of["jacket_max"]
    atlas[0:456, 0:740] = tint_with_folds(base_rgb[0:456, 0:740], j_rgb, j_min, j_max, 0.44)
    # Gola horizontal interna
    atlas[456:502, 448:636] = tint_with_folds(base_rgb[456:502, 448:636], j_rgb, j_min, j_max, 0.35)
    # Bolso do casaco (x 552..690, y 805..1012)
    atlas[805:1012, 552:690] = tint_with_folds(base_rgb[805:1012, 552:690], j_rgb, j_min, j_max, 0.40)
    # Mangas do casaco (baixo-esquerda: x 0..552, y 742..1024)
    atlas[742:1024, 0:552] = tint_with_folds(base_rgb[742:1024, 0:552], j_rgb, j_min, j_max, 0.44)

    # Detalhes especiais por fato:
    if of["jacket_style"] == "olive_tracksuit":
        # YuriNR5: riscas/fechos brancos verticais no peito + risca branca central nas costas!
        # Costas: centro vertical x ≈ 545..556, y 35..445
        atlas[35:445, 545:556] = [218, 220, 214]
        # Frente (lados da abertura): duas linhas brancas finas de fecho dos bolsos verticais
        atlas[140:340, 88:96] = [220, 222, 216]
        atlas[140:340, 252:260] = [220, 222, 216]
        # Linha fina nas mangas
        atlas[868:878, 30:510] = [214, 216, 210]

    # 2. FAIXA CENTRAL DO PEITO (T-shirt / fecho do fato de treino!)
    chest_roi = base_rgb[0:460, 118:220].astype(np.float32)
    cr, cg, cb = chest_roi[:, :, 0], chest_roi[:, :, 1], chest_roi[:, :, 2]
    xs_rel = np.arange(118, 220)[None, :]
    ys_rel = np.arange(0, 460)[:, None]
    half_w = 8.0 + (ys_rel / 460.0) * 28.0
    in_strip = np.abs(xs_rel - 166.0) <= half_w
    b_raw = in_strip & (cr > cg * 1.15) & (cr > cb * 1.15)
    b_clean = cv2.morphologyEx(b_raw.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)) > 0
    b_clean = b_clean & in_strip & (ys_rel <= 448)

    s_rgb = np.array(of["shirt_rgb"], dtype=np.float32)
    sub_out = atlas[0:460, 118:220]
    shirt_patch = tint_with_folds(base_rgb[0:460, 118:220], s_rgb, max(14, int(s_rgb.mean() * 0.65)), min(240, int(s_rgb.mean() * 1.25) + 12), 0.25)
    sub_out[b_clean] = shirt_patch[b_clean]

    if of["shirt_style"] == "striped_graphic":
        # DJ Samuka: T-shirt preta com riscas horizontais brancas no peito (fiel a Samuka com oculos.mp4!)
        for ry in range(170, 390, 34):
            stripe = b_clean & (ys_rel >= ry) & (ys_rel < ry + 15)
            sub_out[stripe] = [212, 214, 218]
    elif of["shirt_style"] == "tracksuit_zip":
        # YuriNR5: fecho branco central contínuo!
        zip_m = b_clean & (np.abs(xs_rel - 166.0) <= 5.0)
        sub_out[zip_m] = [226, 228, 222]

    # Gola limpa no decote (sem manchas castanhas serrilhadas!)
    if of["shirt_style"] != "tracksuit_zip":
        neck_dx = (xs_rel - 168.0) / 30.0
        col_y = 408.0 + 18.0 * np.clip(neck_dx * neck_dx, 0.0, 1.0)
        neck_arc = b_clean & (ys_rel > col_y)
        sub_out[neck_arc] = np.clip(skin_rgb * np.array([0.96, 0.94, 0.93]), 0, 255).astype(np.uint8)

    # 3. CALÇAS (topo-direita: x 740..1024, y 0..456)
    p_rgb = of["pants_rgb"]
    p_lum = int(0.299 * p_rgb[0] + 0.587 * p_rgb[1] + 0.114 * p_rgb[2])
    atlas[0:456, 740:1024] = tint_with_folds(
        base_rgb[0:456, 740:1024], p_rgb, max(16, int(p_lum * 0.58)), min(155, int(p_lum * 1.48)), 0.50
    )
    if of["pants_style"] == "blue_jeans":
        # Costura/lavagem subtil de ganga azul
        rng = np.random.default_rng(19)
        fade = (np.sin(np.linspace(0, np.pi, 284))[None, :] * 18.0)[:, :, None]
        atlas[0:456, 740:1024] = np.clip(atlas[0:456, 740:1024].astype(np.float32) + fade * np.array([0.7, 0.85, 1.05]), 0, 255).astype(np.uint8)
    elif of["pants_style"] == "olive_track_pants":
        # Risca branca lateral nas calças de fato de treino
        atlas[0:448, 876:884] = [216, 218, 212]
    elif of["pants_style"] == "charcoal_jeans_belt":
        # Cinto preto com fivela prateada na cintura (lembra: UV invertido => cintura em baixo y≈406..444!)
        atlas[408:446, 740:1024] = [18, 19, 22]
        atlas[412:440, 868:904] = [178, 184, 192]

    # 4. MÃOS (x 0..256, y 458..790) — mascaradas contra sangramento nos ombros!
    hands_base = base_rgb[458:790, 0:256]
    hands_out = transfer_skin_tone(hands_base, skin_rgb, 0.70)
    palm_tint = np.clip(skin_rgb * np.array([1.12, 1.03, 1.00]), 0, 255)
    palm_out = transfer_skin_tone(hands_base[150:, :], palm_tint, 0.75)
    hands_out[150:, :] = (hands_out[150:, :].astype(np.float32) * 0.30 + palm_out.astype(np.float32) * 0.70).astype(np.uint8)
    atlas[458:790, 0:256] = hands_out

    _, _, _, _uv, _idx, _ = load_glb_mesh(BASE_GLB)
    _hand_mask = np.zeros((S, S), dtype=np.uint8)
    for tri in _idx:
        if _uv[tri, 0].max() < 0.26 and _uv[tri, 1].min() > 0.435 and _uv[tri, 1].max() < 0.79:
            pts = np.array([[_uv[i, 0] * (S - 1), _uv[i, 1] * (S - 1)] for i in tri], dtype=np.int32)
            cv2.fillConvexPoly(_hand_mask, pts, 255)
    strip = atlas[440:462, 0:256]
    strip[_hand_mask[440:462, 0:256] == 0] = np.array(j_rgb, dtype=np.uint8)

    # 5. BOTAS / TÉNIS (centro: x 256..512, y 488..756)
    smin, smax = of["shoes_range"]
    sh_rgb = np.array(of["shoes_rgb"], dtype=np.float32)
    shoe_base = base_rgb[488:756, 256:512].astype(np.float32)
    shoe_l = 0.299 * shoe_base[:, :, 0] + 0.587 * shoe_base[:, :, 1] + 0.114 * shoe_base[:, :, 2]
    shoe_norm = np.clip((shoe_l - 25.0) / 210.0, 0.0, 1.0)
    out_l = smin + shoe_norm * (smax - smin)
    s_mean = max(float(sh_rgb.mean()), 10.0)
    atlas[488:756, 256:512] = np.clip(out_l[:, :, None] * (sh_rgb / s_mean)[None, None, :], 0, 255).astype(np.uint8)

    # 6. Padding UV 14px + guardar
    uv_mask = np.zeros((S, S), dtype=np.uint8)
    for tri in _idx:
        pts = np.array([[_uv[i, 0] * (S - 1), _uv[i, 1] * (S - 1)] for i in tri], dtype=np.int32)
        cv2.fillConvexPoly(uv_mask, pts, 255)
    atlas = dilate_uv_padding(atlas, uv_mask, pad_px=14)

    png_p = os.path.join(out_dir, f"{mid}_body_1024.png")
    jpg_p = os.path.join(out_dir, f"{mid}_body_1024.jpg")
    Image.fromarray(atlas).save(png_p)
    Image.fromarray(atlas).save(jpg_p, quality=88, optimize=True)
    print(f"[{mid}] Saved body atlas: {jpg_p} ({os.path.getsize(jpg_p)/1024:.1f} KB)")
    return skin_rgb


def build_head_texture(manifest, geom_json_path, skin_rgb):
    mid = manifest["id"]
    out_dir = os.path.join(OUT_ROOT, mid)
    fc = manifest["face"]
    size = 1024

    with open(geom_json_path, "r", encoding="utf-8") as f:
        g = json.load(f)
    verts = np.array(g["verts"], dtype=np.float32)
    norms = np.array(g["normals"], dtype=np.float32)
    tris = g["tris"]
    lm3d = g["landmarks"]

    rosto_bgr = cv2.imread(os.path.join(out_dir, "frame_rosto_source.png"))
    rgb = cv2.cvtColor(rosto_bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
    cx = int(fc["cx"])
    hw = int(fc["half_w"])
    y0, y1 = int(fc["y0"]), int(fc["y1"])

    if manifest.get("face_mirror_side", "left") == "left":
        half = rgb[y0:y1, cx - hw:cx].copy()
        portrait = np.concatenate([half, np.fliplr(half)], axis=1)
    else:
        half = rgb[y0:y1, cx:cx + hw].copy()
        portrait = np.concatenate([np.fliplr(half), half], axis=1)

    p_u8 = np.clip(portrait, 0, 255).astype(np.uint8)
    # Suavização muito leve só no canal L (evita halos claros/cinzentos em vídeos muito contrastados como Samuka!)
    lab = cv2.cvtColor(p_u8, cv2.COLOR_RGB2LAB)
    l_ch = lab[:, :, 0].astype(np.float32)
    l_eq = cv2.createCLAHE(clipLimit=1.08, tileGridSize=(6, 6)).apply(lab[:, :, 0]).astype(np.float32)
    lab[:, :, 0] = np.clip(l_ch * 0.65 + l_eq * 0.35, 0, 255).astype(np.uint8)
    p_bal = cv2.cvtColor(lab, cv2.COLOR_LAB2RGB).astype(np.float32)

    # Igualar tom médio da bochecha do retrato ao skin_rgb
    eye_yl = int(fc["eye_y"] - y0)
    nose_yl = int(fc["nose_y"] - y0)
    cheek_p = p_bal[max(0, eye_yl + 4):min(p_bal.shape[0], nose_yl + 6), int(hw * 0.25):int(hw * 0.72)]
    med_c = np.median(cheek_p.reshape(-1, 3), axis=0) if cheek_p.size else np.array(skin_rgb)
    gain = np.clip(np.array(skin_rgb, dtype=np.float32) / np.maximum(med_c, 25.0), 0.84, 1.32)
    p_out = np.clip(p_bal * gain[None, None, :], 0, 255).astype(np.uint8)
    blur = cv2.GaussianBlur(p_out, (0, 0), 1.0)
    p_out = cv2.addWeighted(p_out, 1.18, blur, -0.18, 0)

    Image.fromarray(p_out).save(os.path.join(out_dir, "debug_portrait_sym.png"))

    # Rasterizar triângulos 3D da cabeça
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
        x0 = max(0, int(np.floor(px.min())))
        x1 = min(size - 1, int(np.ceil(px.max())))
        y0b = max(0, int(np.floor(py.min())))
        y1b = min(size - 1, int(np.ceil(py.max())))
        if x1 < x0 or y1b < y0b:
            continue
        gy, gx = np.mgrid[y0b:y1b + 1, x0:x1 + 1].astype(np.float32)
        ax, ay = px[0], py[0]
        bx, by = px[1], py[1]
        cx_t, cy_t = px[2], py[2]
        denom = (by - cy_t) * (ax - cx_t) + (cx_t - bx) * (ay - cy_t)
        if abs(denom) < 1e-6:
            continue
        w0 = ((by - cy_t) * (gx - cx_t) + (cx_t - bx) * (gy - cy_t)) / denom
        w1 = ((cy_t - ay) * (gx - cx_t) + (ax - cx_t) * (gy - cy_t)) / denom
        w2 = 1.0 - w0 - w1
        inside = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
        if not inside.any():
            continue
        p3 = verts[vi]
        n3 = norms[vi]
        ip = w0[:, :, None] * p3[0] + w1[:, :, None] * p3[1] + w2[:, :, None] * p3[2]
        inm = w0[:, :, None] * n3[0] + w1[:, :, None] * n3[1] + w2[:, :, None] * n3[2]
        inm /= np.maximum(np.linalg.norm(inm, axis=2, keepdims=True), 1e-6)
        pos_buf[y0b:y1b + 1, x0:x1 + 1][inside] = ip[inside]
        nrm_buf[y0b:y1b + 1, x0:x1 + 1][inside] = inm[inside]
        valid[y0b:y1b + 1, x0:x1 + 1][inside] = 255

    cx3 = float(lm3d["cx"])
    half_w3 = float(lm3d["half_width"])
    z_neck = float(lm3d["neck_z"])
    z_chin = float(lm3d["chin_z"])
    z_lips = float(lm3d["lips_z"])
    z_nose = float(lm3d["nose_z"])
    z_eye = float(lm3d["eye_z"])
    z_brow = float(lm3d["brow_z"])
    z_hair = float(lm3d["hairline_z"])
    z_top = float(lm3d["top_z"])
    ear_z = float(lm3d["ear_z"])
    ear_y = float(lm3d["ear_y"])

    px3, py3, pz3 = pos_buf[:, :, 0], pos_buf[:, :, 1], pos_buf[:, :, 2]
    ny3 = nrm_buf[:, :, 1]

    rng = np.random.default_rng(77)
    base_skin = np.clip(np.array(skin_rgb, dtype=np.float32)[None, None, :] + rng.normal(0.0, 2.0, (size, size, 1)), 0, 255)
    neck_ao = np.clip((pz3 - (z_neck - 0.01)) / max(z_chin - z_neck + 0.01, 0.02), 0.0, 1.0)
    atlas = np.clip(base_skin * (0.90 + 0.10 * neck_ao)[:, :, None], 0, 255)

    # Projeção frontal contínua
    z_keys = np.array([z_neck, z_chin, z_lips, z_nose, z_eye, z_brow, z_hair, z_top], dtype=np.float32)
    y_keys = np.array([
        fc["neck_y"] - y0, fc["chin_y"] - y0, fc["lips_y"] - y0, fc["nose_y"] - y0,
        fc["eye_y"] - y0, fc["brow_y"] - y0, fc["hairline_y"] - y0, 2.0
    ], dtype=np.float32)
    map_y = np.interp(pz3, z_keys, y_keys).astype(np.float32)
    dx_norm = (px3 - cx3) / max(half_w3, 0.04)
    map_x = (float(hw) + dx_norm * float(fc["half_face_w"])).astype(np.float32)
    front_proj = cv2.remap(p_out, map_x, map_y, interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)

    front_w = np.clip((-ny3 - 0.05) / 0.50, 0.0, 1.0)
    pos_front_w = np.clip((ear_y - 0.008 - py3) / 0.055, 0.0, 1.0)
    z_mask_f = np.clip((pz3 - (z_neck + 0.015)) / 0.025, 0.0, 1.0)
    # Fade suave abaixo da hairline para nunca criar borda retangular escura na testa!
    z_mask_top = np.clip((z_hair - 0.002 - pz3) / 0.020, 0.0, 1.0)
    x_mask_f = np.clip((1.00 - np.abs(dx_norm)) / 0.28, 0.0, 1.0)
    fw_total = cv2.GaussianBlur(np.clip(np.maximum(front_w * 0.72, pos_front_w * 0.85) * z_mask_f * z_mask_top * x_mask_f, 0.0, 1.0), (15, 15), 4.5)
    atlas = atlas * (1.0 - fw_total[:, :, None]) + front_proj * fw_total[:, :, None]

    # Hairline reta + raiz escura de cabelo/touca/capuz
    hr_col = np.array(manifest.get("hair_root_rgb", [24, 22, 24]), dtype=np.float32)
    hair_tex = np.clip(hr_col[None, None, :] + rng.normal(0.0, 2.5, (size, size, 1)), 10, 58)
    side_t = np.clip((py3 - (ear_y - 0.025)) / 0.055, 0.0, 1.0)
    hl_z = z_hair * (1.0 - side_t) + (z_chin + 0.044) * side_t
    back_t = np.clip((py3 - (ear_y + 0.025)) / 0.045, 0.0, 1.0)
    hl_z = hl_z * (1.0 - back_t) + (z_neck + 0.036) * back_t
    ear_keep = np.clip(1.0 - np.hypot((py3 - ear_y) / 0.028, (pz3 - ear_z) / 0.032), 0.0, 1.0)
    # Em Samuka/Yuri com capuz levantado, não deixar orelhas de fora claras sob o capuz
    has_hood_up = any("hood_up" in a for a in manifest.get("accessories", []))
    h_mask = np.clip((pz3 - hl_z) / 0.008, 0.0, 1.0)
    if not has_hood_up:
        h_mask *= (1.0 - np.clip(ear_keep * 1.4, 0.0, 1.0))
    atlas = atlas * (1.0 - h_mask[:, :, None]) + hair_tex * h_mask[:, :, None]

    # Selar topo polar (evita mancha cor-de-pele ao inclinar a cabeça!)
    atlas[:int(size * 0.16), :] = hair_tex[:int(size * 0.16), :]
    atlas_u8 = dilate_uv_padding(np.clip(atlas, 0, 255).astype(np.uint8), valid, pad_px=14)

    png_p = os.path.join(out_dir, f"{mid}_head_1024.png")
    jpg_p = os.path.join(out_dir, f"{mid}_head_1024.jpg")
    Image.fromarray(atlas_u8).save(png_p)
    Image.fromarray(atlas_u8).save(jpg_p, quality=88, optimize=True)
    print(f"[{mid}] Saved head texture: {jpg_p} ({os.path.getsize(jpg_p)/1024:.1f} KB)")


def generate_shared_accessory_textures():
    acc_dir = os.path.join(OUT_ROOT, "_shared_acc")
    os.makedirs(acc_dir, exist_ok=True)
    rng = np.random.default_rng(303)

    # 1. Cabelo encaracolado escuro (Santana)
    S = 256
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    curls = np.sin(xx * 0.35 + np.sin(yy * 0.25) * 2.2) * np.cos(yy * 0.35 + np.sin(xx * 0.25) * 2.2)
    shade = 0.72 + (curls * 0.5 + 0.5) * 0.70 + rng.normal(0.0, 0.08, (S, S))
    tex = np.clip(np.array([22, 20, 21])[None, None, :] * shade[:, :, None], 10, 44).astype(np.uint8)
    Image.fromarray(tex).save(os.path.join(acc_dir, "hair_curls_256.png"))

    # 2. Malha canelada preta (gorro Delyk)
    rib = (np.sin(xx * 0.85) * 0.5 + 0.5) * 0.55 + 0.45
    b_tex = np.clip((18.0 + rib * 18.0 + rng.normal(0.0, 1.8, (S, S)))[:, :, None] * np.array([0.96, 0.98, 1.04]), 10, 44).astype(np.uint8)
    Image.fromarray(b_tex).save(os.path.join(acc_dir, "beanie_rib_256.png"))

    # 3. Capuzes em tecido mate (azul-marinho Santana, branco Delyk, preto Samuka, verde-azeitona Yuri)
    for name, col, lo, hi in [
        ("hood_navy_256.png",  [30, 38, 56],    18, 72),
        ("hood_white_256.png", [214, 212, 206], 168, 236),
        ("hood_black_256.png", [28, 30, 35],    16, 54),
        ("hood_olive_256.png", [60, 64, 46],    36, 86),
    ]:
        weave = (np.sin(xx * 1.1) * 0.5 + 0.5) * 0.4 + (np.sin(yy * 1.4) * 0.5 + 0.5) * 0.6
        c = np.array(col, dtype=np.float32)
        h_tex = np.clip(c[None, None, :] * (0.86 + weave * 0.24)[:, :, None] + rng.normal(0.0, 2.0, (S, S, 1)), lo, hi).astype(np.uint8)
        Image.fromarray(h_tex).save(os.path.join(acc_dir, name))

    # 4. Mala xadrez castanha do YuriNR5 (amostra/padrão fiel a yuri.mp4 00:12!)
    sq_x = ((xx // 16) % 2 == 0)
    sq_y = ((yy // 16) % 2 == 0)
    checker = (sq_x ^ sq_y).astype(np.float32)
    c_dark = np.array([62.0, 48.0, 36.0])
    c_light = np.array([116.0, 96.0, 74.0])
    bag = c_dark[None, None, :] * (1.0 - checker[:, :, None]) + c_light[None, None, :] * checker[:, :, None]
    # Leve trama de lona + ruído suave
    bag += rng.normal(0.0, 3.0, (S, S, 1))
    Image.fromarray(np.clip(bag, 20, 170).astype(np.uint8)).save(os.path.join(acc_dir, "bag_yuri_256.png"))
    print("Generated shared accessory textures in", acc_dir)


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "shared"
    if mode == "shared":
        generate_shared_accessory_textures()
    elif mode == "body":
        with open(sys.argv[2], "r", encoding="utf-8") as f:
            m = json.load(f)
        skin = build_body_atlas(m)
        with open(os.path.join(OUT_ROOT, m["id"], "skin_rgb.json"), "w", encoding="utf-8") as f:
            json.dump(skin.tolist(), f)
    elif mode == "head":
        with open(sys.argv[2], "r", encoding="utf-8") as f:
            m = json.load(f)
        with open(os.path.join(OUT_ROOT, m["id"], "skin_rgb.json"), "r", encoding="utf-8") as f:
            skin = json.load(f)
        build_head_texture(m, sys.argv[3], skin)
