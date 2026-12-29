"""
Pipeline Facial v3 (100% Python/OpenCV fiel — ZERO IA generativa, ZERO espelhamento 50/50 cego):
- Subcomando `extract`:
  1. Extrai os melhores frames ao nível dos olhos (Frente + Perfil) de todos os 5 personagens.
  2. Alinha 5–6 frames via ECC (fallback phaseCorrelate / melhor frame único se não convergir)
     e aplica mediana aparada para eliminar ruído ISO noturno mantendo os traços reais.
  3. Neutraliza dominante amarela/flash localizada em LAB (ex.: reflexo amarelo nas bochechas),
     aplica separação de frequências (pele limpa + poros/olhos/barba nítidos) e guarda:
       • out/<id>/v3_front_fused.png
       • out/<id>/v3_profile_fused.png
       • out/v3_fused_preview.jpg
       • out/v3_face_grids.jpg       (grelhas 10/20px para ler 20+ marcos faciais reais!)
       • out/v3_profile_grids.jpg    (grelhas 10/20px para o perfil!)

- Subcomando `project <landmarks_json> <head_geom_v3_json> <out_png> <out_jpg>`:
  1. Warp piecewise-affine (Delaunay) usando os 20+ pontos anatómicos REAIS da cara completa
     (sem espelhamento 50/50 cego!) diretamente sobre o UV frontal ponderado (65% da largura 1024x1024).
  2. Projeção multi-ângulo real do PERFIL nas laterais (±X: orelha, brinco, mandíbula, costeletas)
     misturada por normal de superfície 3D (smoothstep).
  3. Fusão suave contínua com o tom de pele natural (zero borda retangular na testa ou bochechas!),
     topo polar selado e dilatação UV de 14 px.
"""
import json
import math
import os
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

VID_DIR = r"T:\video odio no peito"
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_ROOT = os.path.join(SCRIPT_DIR, "out")

EXTRACT_CFG = [
    {
        "id": "nero_real",
        "label": "1. NERO",
        "front_video": os.path.join(VID_DIR, "Nerovideo1.mp4"),
        "front_window": [78.4, 79.2],
        "front_box": (0.36, 0.28, 0.80, 0.50),
        "profile_video": os.path.join(VID_DIR, "Nerovideo2.mp4"),
        "profile_window": [4.3, 4.9],
        "profile_box": (0.28, 0.14, 0.68, 0.34),
    },
    {
        "id": "santana",
        "label": "2. SANTANA",
        "front_video": os.path.join(VID_DIR, "Santana.mp4"),
        "front_window": [62.8, 63.7],
        "front_box": (0.30, 0.04, 0.72, 0.24),
        "profile_video": os.path.join(VID_DIR, "Santana.mp4"),
        "profile_window": [4.5, 5.1],
        "profile_box": (0.30, 0.05, 0.72, 0.24),
    },
    {
        "id": "delyk",
        "label": "3. DELYK DESOSA",
        "front_video": os.path.join(VID_DIR, "Delyk Desosa.mp4"),
        "front_window": [10.0, 11.2],
        "front_box": (0.30, 0.17, 0.68, 0.37),
        "profile_video": os.path.join(VID_DIR, "Delyk Desosa.mp4"),
        "profile_window": [17.0, 18.6],
        "profile_box": (0.25, 0.14, 0.66, 0.34),
    },
    {
        "id": "samuka",
        "label": "4. DJ SAMUKA",
        "front_video": os.path.join(VID_DIR, "Samuka sem oculos.mp4"),
        "front_window": [63.3, 64.1],
        "front_box": (0.26, 0.12, 0.68, 0.36),
        "profile_video": os.path.join(VID_DIR, "Samuka sem oculos.mp4"),
        "profile_window": [27.7, 28.6],
        "profile_box": (0.26, 0.10, 0.68, 0.32),
    },
    {
        "id": "yuri",
        "label": "5. YURI NR5",
        "front_video": os.path.join(VID_DIR, "yuri.mp4"),
        "front_window": [7.2, 8.1],
        "front_box": (0.28, 0.07, 0.68, 0.29),
        "profile_video": os.path.join(VID_DIR, "yuri.mp4"),
        "profile_window": [9.4, 10.6],
        "profile_box": (0.26, 0.07, 0.70, 0.29),
    },
]


def crop_sharpness(bgr, box):
    h, w = bgr.shape[:2]
    x0, y0, x1, y1 = int(w * box[0]), int(h * box[1]), int(w * box[2]), int(h * box[3])
    roi = bgr[y0:y1, x0:x1]
    gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


def sample_top_frames(video_path, t0, t1, box, max_frames=6):
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open {video_path}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    tot = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    f0 = max(0, int(t0 * fps))
    f1 = min(tot - 1, int(t1 * fps))
    cands = []
    cap.set(cv2.CAP_PROP_POS_FRAMES, f0)
    for fi in range(f0, f1 + 1):
        ok, fr = cap.read()
        if not ok:
            break
        sc = crop_sharpness(fr, box)
        cands.append((sc, fi / fps, fr.copy()))
    cap.release()
    cands.sort(key=lambda x: -x[0])
    # Selecionar até max_frames (mais nítidos, com mínimo de qualidade relativa >= 68% do topo)
    if not cands:
        raise RuntimeError(f"No frames in {video_path} [{t0},{t1}]")
    top_sc = cands[0][0]
    chosen = [c for c in cands if c[0] >= top_sc * 0.68][:max_frames]
    return chosen


def align_and_fuse_frames(chosen, box):
    """Alinha os crops escolhidos com ECC (fallback phaseCorrelate) e calcula mediana aparada."""
    ref_sc, ref_t, ref_bgr = chosen[0]
    h, w = ref_bgr.shape[:2]
    x0, y0, x1, y1 = int(w * box[0]), int(h * box[1]), int(w * box[2]), int(h * box[3])
    ref_crop = ref_bgr[y0:y1, x0:x1]
    ref_gray = cv2.cvtColor(ref_crop, cv2.COLOR_BGR2GRAY).astype(np.float32)

    aligned = [ref_crop.astype(np.float32)]
    crit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 60, 1e-4)

    for sc, tt, fr in chosen[1:]:
        cur_crop = fr[y0:y1, x0:x1]
        cur_gray = cv2.cvtColor(cur_crop, cv2.COLOR_BGR2GRAY).astype(np.float32)
        try:
            warp = np.eye(2, 3, dtype=np.float32)
            cc, warp = cv2.findTransformECC(ref_gray, cur_gray, warp, cv2.MOTION_TRANSLATION, crit)
            tx, ty = float(warp[0, 2]), float(warp[1, 2])
            if cc < 0.72 or abs(tx) > 22 or abs(ty) > 22:
                continue
            warped = cv2.warpAffine(
                cur_crop, warp, (cur_crop.shape[1], cur_crop.shape[0]),
                flags=cv2.INTER_CUBIC + cv2.WARP_INVERSE_MAP,
                borderMode=cv2.BORDER_REPLICATE,
            )
            aligned.append(warped.astype(np.float32))
        except cv2.error:
            try:
                shift, resp = cv2.phaseCorrelate(ref_gray, cur_gray)
                if resp > 0.35 and abs(shift[0]) < 18 and abs(shift[1]) < 18:
                    M = np.float32([[1, 0, -shift[0]], [0, 1, -shift[1]]])
                    warped = cv2.warpAffine(cur_crop, M, (cur_crop.shape[1], cur_crop.shape[0]), borderMode=cv2.BORDER_REPLICATE)
                    aligned.append(warped.astype(np.float32))
            except Exception:
                continue

    if len(aligned) >= 3:
        stack = np.stack(aligned, axis=0)
        # Misturar 75% mediana multi-frame (mata ruído) + 25% âncora mais nítida (mantém detalhe fino dos olhos!)
        fused = np.median(stack, axis=0) * 0.75 + aligned[0] * 0.25
    elif len(aligned) == 2:
        fused = aligned[0] * 0.60 + aligned[1] * 0.40
    else:
        fused = aligned[0]
    return np.clip(fused, 0, 255).astype(np.uint8), len(aligned), ref_t, ref_sc, (x0, y0, x1, y1)


def faithful_night_restore(bgr):
    """
    Restauração 100% fiel em OpenCV (zero IA generativa):
    1. Neutraliza apenas dominantes excessivas de amarelo/parede em LAB (preserva tom natural!).
    2. Separação de frequências: suaviza manchas/blocos JPEG de baixa frequência mantendo
       sobrancelhas, pestanas, íris, bigode e barba nítidos.
    3. Unsharp mask leve e controlado.
    """
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    L, A, B = lab[:, :, 0], lab[:, :, 1], lab[:, :, 2]

    # 1. Atenuar só picos fortes de amarelo noturno (b* > 152, ex.: parede amarela refletida na bochecha)
    #    mantendo pele quente natural (135..148)!
    yellow_excess = np.maximum(0.0, B - 148.0)
    B = B - yellow_excess * 0.58
    # Atenuar ligeiramente destaques estourados de flash (L > 210)
    hi_excess = np.maximum(0.0, L - 208.0)
    L = L - hi_excess * 0.35
    # Lift suave de sombras profundas (L < 80) sem lavar pretos do cabelo/barba
    sh_boost = np.clip((80.0 - L) / 80.0, 0.0, 1.0) * np.clip((L - 18.0) / 30.0, 0.0, 1.0) * 14.0
    L = np.clip(L + sh_boost, 0, 255)

    lab_c = np.stack([np.clip(L, 0, 255), np.clip(A, 0, 255), np.clip(B, 0, 255)], axis=2).astype(np.uint8)
    rgb = cv2.cvtColor(lab_c, cv2.COLOR_LAB2RGB).astype(np.float32)

    # 2. Separação de frequências: limpa ruído cromático/JPEG na pele mantendo traços faciais!
    low = cv2.bilateralFilter(rgb.astype(np.uint8), d=7, sigmaColor=16, sigmaSpace=10).astype(np.float32)
    high = rgb - cv2.GaussianBlur(rgb, (0, 0), 1.4)
    restored = np.clip(low + high * 1.18, 0, 255).astype(np.uint8)
    return restored


def draw_coord_grid(rgb, step=10, major=20, max_w=540, max_h=540):
    oh, ow = rgb.shape[:2]
    scale = min(max_w / ow, max_h / oh)
    nw, nh = int(ow * scale), int(oh * scale)
    im = Image.fromarray(rgb).resize((nw, nh), Image.LANCZOS)
    dr = ImageDraw.Draw(im)
    try:
        f_sm = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 11)
    except Exception:
        f_sm = ImageFont.load_default()
    for x in range(0, ow, step):
        px = int(x * scale)
        col = (255, 220, 0) if x % major == 0 else (110, 100, 45)
        dr.line([(px, 0), (px, nh)], fill=col, width=1)
        if x % major == 0:
            dr.text((px + 2, 1), str(x), fill=(255, 255, 0), font=f_sm)
    for y in range(0, oh, step):
        py = int(y * scale)
        col = (0, 235, 255) if y % major == 0 else (40, 105, 115)
        dr.line([(0, py), (nw, py)], fill=col, width=1)
        if y % major == 0:
            dr.text((2, py + 1), str(y), fill=(0, 255, 255), font=f_sm)
    return im


def run_extract():
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 16)
    except Exception:
        font = ImageFont.load_default()

    pw, ph = 260, 260
    prev_sheet = Image.new("RGB", (pw * 5 + 60, ph * 2 + 80), (16, 18, 22))
    dp = ImageDraw.Draw(prev_sheet)

    gw, gh = 540, 540
    fg_sheet = Image.new("RGB", (gw * 3 + 40, gh * 2 + 80), (16, 18, 22))
    dfg = ImageDraw.Draw(fg_sheet)
    pg_sheet = Image.new("RGB", (gw * 3 + 40, gh * 2 + 80), (16, 18, 22))
    dpg = ImageDraw.Draw(pg_sheet)

    for idx, cfg in enumerate(EXTRACT_CFG):
        out_dir = os.path.join(OUT_ROOT, cfg["id"])
        os.makedirs(out_dir, exist_ok=True)

        fc = sample_top_frames(cfg["front_video"], cfg["front_window"][0], cfg["front_window"][1], cfg["front_box"], max_frames=6)
        f_fused_bgr, fn, ft, fsc, fbox = align_and_fuse_frames(fc, cfg["front_box"])
        f_rest_rgb = faithful_night_restore(f_fused_bgr)
        cv2.imwrite(os.path.join(out_dir, "v3_front_fused.png"), cv2.cvtColor(f_rest_rgb, cv2.COLOR_RGB2BGR))

        pc = sample_top_frames(cfg["profile_video"], cfg["profile_window"][0], cfg["profile_window"][1], cfg["profile_box"], max_frames=5)
        p_fused_bgr, pn, pt, psc, pbox = align_and_fuse_frames(pc, cfg["profile_box"])
        p_rest_rgb = faithful_night_restore(p_fused_bgr)
        cv2.imwrite(os.path.join(out_dir, "v3_profile_fused.png"), cv2.cvtColor(p_rest_rgb, cv2.COLOR_RGB2BGR))

        print(f"[{cfg['id']:9s}] FRONT: t={ft:.2f}s n={fn} sc={fsc:.0f} size={f_rest_rgb.shape[1]}x{f_rest_rgb.shape[0]} | PROF: t={pt:.2f}s n={pn} sc={psc:.0f} size={p_rest_rgb.shape[1]}x{p_rest_rgb.shape[0]}")

        # Preview sheet
        x0 = 10 + idx * (pw + 10)
        dp.rectangle([x0, 10, x0 + pw, 34], fill=(28, 32, 40))
        dp.text((x0 + 8, 13), f"{cfg['label']} ({fn}f/{pn}f)", fill=(242, 245, 248), font=font)
        im_f = Image.fromarray(f_rest_rgb); im_f.thumbnail((pw - 4, ph - 4))
        im_p = Image.fromarray(p_rest_rgb); im_p.thumbnail((pw - 4, ph - 4))
        prev_sheet.paste(im_f, (x0 + (pw - im_f.width) // 2, 38 + (ph - im_f.height) // 2))
        prev_sheet.paste(im_p, (x0 + (pw - im_p.width) // 2, 46 + ph + (ph - im_p.height) // 2))

        # Face & profile grids (2x3)
        col, row = idx % 3, idx // 3
        gx0 = 10 + col * (gw + 10)
        gy0 = 10 + row * (gh + 34)
        gf_im = draw_coord_grid(f_rest_rgb, step=10, major=20, max_w=gw, max_h=gh - 6)
        gp_im = draw_coord_grid(p_rest_rgb, step=10, major=20, max_w=gw, max_h=gh - 6)
        dfg.rectangle([gx0, gy0, gx0 + gw, gy0 + 26], fill=(28, 32, 40))
        dfg.text((gx0 + 8, gy0 + 4), f"{cfg['label']} FRENTE ({f_rest_rgb.shape[1]}x{f_rest_rgb.shape[0]}, t={ft:.2f}s)", fill=(242, 245, 248), font=font)
        fg_sheet.paste(gf_im, (gx0 + (gw - gf_im.width) // 2, gy0 + 28 + (gh - gf_im.height) // 2))
        dpg.rectangle([gx0, gy0, gx0 + gw, gy0 + 26], fill=(28, 32, 40))
        dpg.text((gx0 + 8, gy0 + 4), f"{cfg['label']} PERFIL ({p_rest_rgb.shape[1]}x{p_rest_rgb.shape[0]}, t={pt:.2f}s)", fill=(242, 245, 248), font=font)
        pg_sheet.paste(gp_im, (gx0 + (gw - gp_im.width) // 2, gy0 + 28 + (gh - gp_im.height) // 2))

    p_prev = os.path.join(OUT_ROOT, "v3_fused_preview.jpg")
    p_fg = os.path.join(OUT_ROOT, "v3_face_grids.jpg")
    p_pg = os.path.join(OUT_ROOT, "v3_profile_grids.jpg")
    prev_sheet.save(p_prev, quality=92)
    fg_sheet.save(p_fg, quality=92)
    pg_sheet.save(p_pg, quality=92)
    print(f"Saved: {p_prev}\nSaved: {p_fg}\nSaved: {p_pg}")


# ==================== PROJECT MODE (20+ landmarks + multi-view front/profile) ====================

def angle_to_weighted_u(ang):
    """
    UV frontal ponderado:
    - |ang| <= 95° (cara completa + orelhas!) => U ∈ [0.175, 0.825] (65% da largura 1024x1024!)
    - |ang| > 95° (nuca atrás do cabelo/gorro/capuz) => comprimido em [0.02, 0.175] e [0.825, 0.98].
    """
    a_deg = math.degrees(ang)
    if abs(a_deg) <= 95.0:
        return 0.5 + (a_deg / 95.0) * 0.325
    if a_deg > 95.0:
        return 0.825 + ((a_deg - 95.0) / 85.0) * 0.155
    return 0.175 - ((-a_deg - 95.0) / 85.0) * 0.155


def point_3d_to_img_uv(p3, lm3d, size):
    cx = float(lm3d["cx"])
    cy = float(lm3d["cy"]) + 0.012
    z_min = float(lm3d["neck_z"])
    z_max = float(lm3d["top_z"])
    ang = math.atan2(p3[0] - cx, -(p3[1] - cy))
    u = angle_to_weighted_u(ang)
    v = 0.04 + ((p3[2] - z_min) / max(z_max - z_min, 0.01)) * 0.92
    u = max(0.015, min(0.985, u))
    v = max(0.015, min(0.985, v))
    return (u * (size - 1), (1.0 - v) * (size - 1))


def delaunay_warp(src_rgb, src_pts, dst_pts, dst_w, dst_h):
    subdiv = cv2.Subdiv2D((0, 0, dst_w, dst_h))
    dst_clamped = [(float(np.clip(x, 0, dst_w - 1)), float(np.clip(y, 0, dst_h - 1))) for x, y in dst_pts]
    for pt in dst_clamped:
        subdiv.insert(pt)

    def idx_of(x, y):
        return min(range(len(dst_clamped)), key=lambda i: (x - dst_clamped[i][0]) ** 2 + (y - dst_clamped[i][1]) ** 2)

    out = np.zeros((dst_h, dst_w, 3), dtype=np.uint8)
    mask_out = np.zeros((dst_h, dst_w), dtype=np.uint8)
    for t in subdiv.getTriangleList():
        i0, i1, i2 = idx_of(t[0], t[1]), idx_of(t[2], t[3]), idx_of(t[4], t[5])
        if len({i0, i1, i2}) < 3:
            continue
        t_src = np.float32([src_pts[i0], src_pts[i1], src_pts[i2]])
        t_dst = np.float32([dst_clamped[i0], dst_clamped[i1], dst_clamped[i2]])
        r1 = cv2.boundingRect(t_src)
        r2 = cv2.boundingRect(t_dst)
        if r1[2] <= 0 or r1[3] <= 0 or r2[2] <= 0 or r2[3] <= 0:
            continue
        x1c, y1c = max(0, r1[0]), max(0, r1[1])
        x1e, y1e = min(src_rgb.shape[1], r1[0] + r1[2]), min(src_rgb.shape[0], r1[1] + r1[3])
        if x1e <= x1c or y1e <= y1c:
            continue
        crop = src_rgb[y1c:y1e, x1c:x1e]
        M = cv2.getAffineTransform(t_src - np.float32([x1c, y1c]), t_dst - np.float32([r2[0], r2[1]]))
        warped = cv2.warpAffine(crop, M, (r2[2], r2[3]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT_101)
        m = np.zeros((r2[3], r2[2]), dtype=np.uint8)
        cv2.fillConvexPoly(m, np.int32(np.round(t_dst - np.float32([r2[0], r2[1]]))), 255, cv2.LINE_AA)
        mb = m > 0
        out[r2[1]:r2[1] + r2[3], r2[0]:r2[0] + r2[2]][mb] = warped[mb]
        mask_out[r2[1]:r2[1] + r2[3], r2[0]:r2[0] + r2[2]][mb] = 255
    return out, mask_out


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


def match_rgb_to_skin(img_rgb, sample_pts, target_skin, max_gain=1.36):
    h, w = img_rgb.shape[:2]
    samples = []
    for (sx, sy) in sample_pts:
        x0, x1 = max(0, int(sx - 4)), min(w, int(sx + 5))
        y0, y1 = max(0, int(sy - 4)), min(h, int(sy + 5))
        if x1 > x0 and y1 > y0:
            samples.append(img_rgb[y0:y1, x0:x1].reshape(-1, 3))
    if not samples:
        return img_rgb.astype(np.float32)
    med = np.median(np.concatenate(samples, axis=0), axis=0)
    gain = np.clip(np.array(target_skin, dtype=np.float32) / np.maximum(med, 24.0), 1.0 / max_gain, max_gain)
    return np.clip(img_rgb.astype(np.float32) * gain[None, None, :], 0, 255)


def run_project(lm_json_path, geom_json_path, out_png_path, out_jpg_path):
    with open(lm_json_path, "r", encoding="utf-8") as f:
        lm_data = json.load(f)
    with open(geom_json_path, "r", encoding="utf-8") as f:
        g = json.load(f)

    mid = lm_data["id"]
    out_dir = os.path.join(OUT_ROOT, mid)
    size = 1024
    target_skin = np.array(lm_data["skin_rgb_target"], dtype=np.float32)
    hr_col = np.array(lm_data.get("hair_root_rgb", [24, 21, 22]), dtype=np.float32)
    has_hood_up = bool(lm_data.get("has_hood_up", False))

    front_bgr = cv2.imread(os.path.join(out_dir, "v3_front_fused.png"))
    prof_bgr = cv2.imread(os.path.join(out_dir, "v3_profile_fused.png"))
    front_rgb_raw = cv2.cvtColor(front_bgr, cv2.COLOR_BGR2RGB)
    prof_rgb_raw = cv2.cvtColor(prof_bgr, cv2.COLOR_BGR2RGB)

    flm = lm_data["front_landmarks"]
    plm = lm_data["profile_landmarks"]
    lm3d = g["landmarks"]

    # Igualar tom de pele da frente e do perfil ao target_skin (sem espelhamento!)
    front_f = match_rgb_to_skin(front_rgb_raw, [flm["cheek_R"], flm["cheek_L"], flm["forehead_center"]], target_skin, max_gain=1.32)
    prof_f = match_rgb_to_skin(prof_rgb_raw, [plm["cheek"]], target_skin, max_gain=1.38)
    # Pequeno realce de contraste natural nos olhos/sobrancelhas/boca (evita aspeto lavado)
    front_u8 = np.clip(front_f, 0, 255).astype(np.uint8)
    front_sharp = cv2.addWeighted(front_u8, 1.22, cv2.GaussianBlur(front_u8, (0, 0), 1.1), -0.22, 0)
    prof_u8 = np.clip(prof_f, 0, 255).astype(np.uint8)
    prof_sharp = cv2.addWeighted(prof_u8, 1.16, cv2.GaussianBlur(prof_u8, (0, 0), 1.1), -0.16, 0)

    # 1. Rasterizar posição 3D e normal por texel no UV frontal ponderado!
    verts = np.array(g["verts"], dtype=np.float32)
    norms = np.array(g["normals"], dtype=np.float32)
    tris = g["tris"]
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
        inside = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
        if not inside.any():
            continue
        p3, n3 = verts[vi], norms[vi]
        ip = w0[:, :, None] * p3[0] + w1[:, :, None] * p3[1] + w2[:, :, None] * p3[2]
        inm = w0[:, :, None] * n3[0] + w1[:, :, None] * n3[1] + w2[:, :, None] * n3[2]
        inm /= np.maximum(np.linalg.norm(inm, axis=2, keepdims=True), 1e-6)
        pos_buf[y0b:y1b + 1, x0:x1 + 1][inside] = ip[inside]
        nrm_buf[y0b:y1b + 1, x0:x1 + 1][inside] = inm[inside]
        valid[y0b:y1b + 1, x0:x1 + 1][inside] = 255

    # 2. Pares de pontos anatómicos (24 marcos reais -> coordenadas UV 3D exatas da malha v3!)
    cx3 = float(lm3d["cx"])
    cy3 = float(lm3d["cy"])
    hw3 = float(lm3d["half_width"])
    z_neck, z_chin, z_lips = float(lm3d["neck_z"]), float(lm3d["chin_z"]), float(lm3d["lips_z"])
    z_nose, z_eye, z_brow = float(lm3d["nose_z"]), float(lm3d["eye_z"]), float(lm3d["brow_z"])
    z_hair, z_top = float(lm3d["hairline_z"]), float(lm3d["top_z"])
    ear_z, ear_y = float(lm3d["ear_z"]), float(lm3d["ear_y"])

    def dst3(dx_frac, y_off, z_val):
        return point_3d_to_img_uv((cx3 + dx_frac * hw3, cy3 + y_off, z_val), lm3d, size)

    # Nota: olhando o personagem de frente (-Y), a direita da foto é +X do personagem (dx_frac > 0)
    # e a esquerda da foto é -X do personagem (dx_frac < 0)!
    pairs_names = [
        # Sobrancelhas (6)
        ("brow_R_out",   (-0.56, -0.056, z_brow - 0.002)),
        ("brow_R_arch",  (-0.34, -0.068, z_brow + 0.004)),
        ("brow_R_in",    (-0.14, -0.072, z_brow + 0.001)),
        ("brow_L_in",    ( 0.14, -0.072, z_brow + 0.001)),
        ("brow_L_arch",  ( 0.34, -0.068, z_brow + 0.004)),
        ("brow_L_out",   ( 0.56, -0.056, z_brow - 0.002)),
        # Olhos (6)
        ("eye_R_out",    (-0.50, -0.056, z_eye)),
        ("eye_R_pupil",  (-0.32, -0.066, z_eye)),
        ("eye_R_in",     (-0.16, -0.066, z_eye - 0.001)),
        ("eye_L_in",     ( 0.16, -0.066, z_eye - 0.001)),
        ("eye_L_pupil",  ( 0.32, -0.066, z_eye)),
        ("eye_L_out",    ( 0.50, -0.056, z_eye)),
        # Nariz (4)
        ("nose_bridge",  ( 0.00, -0.076, (z_eye + z_nose) * 0.54)),
        ("nose_tip",     ( 0.00, -0.092, z_nose)),
        ("nostril_R",    (-0.19, -0.076, z_nose - 0.003)),
        ("nostril_L",    ( 0.19, -0.076, z_nose - 0.003)),
        # Boca (4)
        ("mouth_R",      (-0.31, -0.064, z_lips)),
        ("lip_top",      ( 0.00, -0.078, z_lips + 0.006)),
        ("lip_bot",      ( 0.00, -0.076, z_lips - 0.009)),
        ("mouth_L",      ( 0.31, -0.064, z_lips)),
        # Contorno, testa, bochechas, mandíbula e queixo (10)
        ("chin_center",  ( 0.00, -0.054, z_chin)),
        ("jaw_R",        (-0.62, -0.026, z_chin + 0.028)),
        ("jaw_L",        ( 0.62, -0.026, z_chin + 0.028)),
        ("cheek_R",      (-0.56, -0.044, (z_eye + z_lips) * 0.48)),
        ("cheek_L",      ( 0.56, -0.044, (z_eye + z_lips) * 0.48)),
        ("temple_R",     (-0.74, -0.024, z_brow + 0.012)),
        ("temple_L",     ( 0.74, -0.024, z_brow + 0.012)),
        ("forehead_c",   ( 0.00, -0.074, (z_brow + z_hair) * 0.50)),
        ("hairline_R",   (-0.58, -0.042, z_hair)),
        ("hairline_c",   ( 0.00, -0.064, z_hair)),
        ("hairline_L",   ( 0.58, -0.042, z_hair)),
        ("neck_c",       ( 0.00, -0.036, z_neck + 0.018)),
        ("neck_R",       (-0.46, -0.020, z_neck + 0.018)),
        ("neck_L",       ( 0.46, -0.020, z_neck + 0.018)),
    ]

    src_pts, dst_pts = [], []
    for key, d_spec in pairs_names:
        if key in flm:
            src_pts.append(tuple(flm[key]))
            dst_pts.append(dst3(*d_spec))

    front_warped, front_mask = delaunay_warp(front_sharp, src_pts, dst_pts, size, size)

    # Base de pele homogénea natural (com leve grão orgânico + AO sutil no pescoço)
    rng = np.random.default_rng(77)
    base_skin = np.clip(target_skin[None, None, :] + rng.normal(0.0, 2.0, (size, size, 1)), 0, 255)
    pz3, py3, px3 = pos_buf[:, :, 2], pos_buf[:, :, 1], pos_buf[:, :, 0]
    nx3, ny3 = nrm_buf[:, :, 0], nrm_buf[:, :, 1]
    neck_ao = np.clip((pz3 - (z_neck - 0.01)) / max(z_chin - z_neck + 0.01, 0.02), 0.0, 1.0)
    atlas = np.clip(base_skin * (0.90 + 0.10 * neck_ao)[:, :, None], 0, 255)

    # Mistura ultra-suave da projeção frontal (ZERO borda retangular!)
    f_alpha = cv2.GaussianBlur(front_mask.astype(np.float32) / 255.0, (31, 31), 11.0)
    f_core = cv2.erode(front_mask, np.ones((27, 27), np.uint8)) > 0
    f_alpha[f_core] = 1.0
    # Reduzir ligeiramente só na extremidade traseira da cabeça
    front_norm_w = np.clip((-ny3 + 0.25) / 0.65, 0.0, 1.0)
    f_alpha = f_alpha * front_norm_w
    atlas = atlas * (1.0 - f_alpha[:, :, None]) + front_warped.astype(np.float32) * f_alpha[:, :, None]

    # 3. Projeção MULTI-ÂNGULO do PERFIL (nas laterais ±X: orelha, brinco, mandíbula, têmpora!)
    facing = plm.get("facing", "right")
    p_img = prof_sharp if facing == "right" else np.fliplr(prof_sharp)
    pw_img = p_img.shape[1]

    def px_flip(pt):
        return (float(pt[0]), float(pt[1])) if facing == "right" else (float(pw_img - 1 - pt[0]), float(pt[1]))

    # Mapear perfil que olha para +X (direita da imagem) para o lado +X da cabeça (ang > 0, U > 0.60)
    # e espelhar automaticamente para o lado -X (ang < 0, U < 0.40)!
    def side_dst(side_sign, y_world, z_world):
        # Na cabeça, frente é -Y, costas é +Y; orelha em ear_y (~-0.021)
        x_w = cx3 + side_sign * hw3 * 0.90
        return point_3d_to_img_uv((x_w, y_world, z_world), lm3d, size)

    prof_src_base = [
        px_flip(plm["nose_tip"]),
        px_flip(plm["eye"]),
        px_flip(plm["lips"]),
        px_flip(plm["chin"]),
        px_flip(plm["cheek"]),
        px_flip(plm["jaw_corner"]),
        px_flip(plm["ear_center"]),
        px_flip(plm["ear_top"]),
        px_flip(plm["ear_bottom"]),
        px_flip(plm["temple"]),
        px_flip(plm["neck"]),
    ]
    for side_sign in (1.0, -1.0):
        # Se side_sign == -1, espelhar horizontalmente o perfil para manter orientação nariz->frente!
        if side_sign > 0:
            s_img = p_img
            s_pts = prof_src_base
        else:
            s_img = np.fliplr(p_img)
            s_pts = [(pw_img - 1 - x, y) for (x, y) in prof_src_base]
        d_pts = [
            side_dst(side_sign, cy3 - 0.086, z_nose),
            side_dst(side_sign, cy3 - 0.068, z_eye),
            side_dst(side_sign, cy3 - 0.072, z_lips),
            side_dst(side_sign, cy3 - 0.056, z_chin),
            side_dst(side_sign, cy3 - 0.036, (z_eye + z_lips) * 0.50),
            side_dst(side_sign, ear_y - 0.008, z_chin + 0.024),
            side_dst(side_sign, ear_y, ear_z),
            side_dst(side_sign, ear_y + 0.002, ear_z + 0.024),
            side_dst(side_sign, ear_y + 0.002, ear_z - 0.022),
            side_dst(side_sign, cy3 - 0.030, z_brow + 0.012),
            side_dst(side_sign, ear_y + 0.006, z_neck + 0.018),
        ]
        pw_rgb, pw_mask = delaunay_warp(s_img, s_pts, d_pts, size, size)
        p_alpha = cv2.GaussianBlur(pw_mask.astype(np.float32) / 255.0, (25, 25), 8.0)
        # Misturar só nas zonas realmente laterais (|nx| > 0.34, longe dos olhos/nariz/boca frontais!)
        side_n_w = np.clip((side_sign * nx3 - 0.32) / 0.45, 0.0, 1.0)
        # Proteger o meio da cara frontal (U ∈ [0.34, 0.66]) para não sobrescrever olhos/boca!
        xx_u = np.linspace(0.0, 1.0, size)[None, :]
        dist_center = np.abs(xx_u - 0.50)
        outside_center = np.clip((dist_center - 0.145) / 0.075, 0.0, 1.0)
        w_blend = np.clip(p_alpha * side_n_w * outside_center * 0.88, 0.0, 1.0)
        atlas = atlas * (1.0 - w_blend[:, :, None]) + pw_rgb.astype(np.float32) * w_blend[:, :, None]

    # 4. Hairline reta suave + couro cabeludo/raiz escura + nuca (sem borda dura!)
    root_noise = rng.normal(0.0, 2.4, (size, size, 1)).astype(np.float32)
    hair_tex = np.clip(hr_col[None, None, :] + root_noise, 10, 56)
    side_t = np.clip((py3 - (ear_y - 0.024)) / 0.055, 0.0, 1.0)
    hl_z = z_hair * (1.0 - side_t) + (z_chin + 0.044) * side_t
    back_t = np.clip((py3 - (ear_y + 0.025)) / 0.045, 0.0, 1.0)
    hl_z = hl_z * (1.0 - back_t) + (z_neck + 0.036) * back_t
    ear_keep = np.clip(1.0 - np.hypot((py3 - ear_y) / 0.029, (pz3 - ear_z) / 0.033), 0.0, 1.0)
    h_mask = np.clip((pz3 - hl_z) / 0.010, 0.0, 1.0)
    if not has_hood_up:
        h_mask *= (1.0 - np.clip(ear_keep * 1.45, 0.0, 1.0))
    atlas = atlas * (1.0 - h_mask[:, :, None]) + hair_tex * h_mask[:, :, None]

    # Selar topo polar (costura V_img < 0.14) — zero mancha cor-de-pele ao olhar para cima/baixo!
    atlas[:int(size * 0.14), :] = hair_tex[:int(size * 0.14), :]

    atlas_u8 = dilate_uv_padding(np.clip(atlas, 0, 255).astype(np.uint8), valid, pad_px=14)
    Image.fromarray(atlas_u8).save(out_png_path)
    Image.fromarray(atlas_u8).save(out_jpg_path, quality=88, optimize=True)
    print(f"[{mid}] v3 head texture saved: {out_jpg_path} ({os.path.getsize(out_jpg_path)/1024:.1f} KB)")


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "extract":
        run_extract()
    elif cmd == "project":
        run_project(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
