"""
Extrai os 4 melhores ângulos (mais nítidos via variância do Laplaciano) de Nerovideo2.mp4
+ closeup frontal de alta nitidez de Nerovideo1.mp4 (se configurado),
aplica correção suave de cor noturna (sem estourar a pele!) e gera checkpoint1_frames_corrigidos.jpg.
"""
import json
import os
import shutil
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def rotate_if_needed(img, rotation):
    if rotation == "90_cw":
        return cv2.rotate(img, cv2.ROTATE_90_CLOCKWISE)
    if rotation == "90_ccw":
        return cv2.rotate(img, cv2.ROTATE_90_COUNTERCLOCKWISE)
    if rotation == "180":
        return cv2.rotate(img, cv2.ROTATE_180)
    return img


def sharpness_score(bgr, roi_box=(0.08, 0.72, 0.22, 0.78)):
    h, w = bgr.shape[:2]
    y0, y1, x0, x1 = roi_box
    roi = bgr[int(h * y0):int(h * y1), int(w * x0):int(w * x1)]
    gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


def pick_best_frame(cap, fps, start_s, end_s, rotation, step=1, roi_box=(0.08, 0.72, 0.22, 0.78)):
    start_f = max(0, int(start_s * fps))
    end_f = int(end_s * fps)
    best_score = -1.0
    best_frame = None
    best_t = start_s
    cap.set(cv2.CAP_PROP_POS_FRAMES, start_f)
    for fi in range(start_f, end_f + 1):
        ok, frame = cap.read()
        if not ok:
            break
        if (fi - start_f) % step != 0:
            continue
        frame = rotate_if_needed(frame, rotation)
        sc = sharpness_score(frame, roi_box)
        if sc > best_score:
            best_score = sc
            best_frame = frame.copy()
            best_t = fi / fps
    return best_frame, best_t, best_score


def estimate_wb_gains(frente_bgr, cfg):
    """Balanço de brancos suave relativo (remove leve cast amarelo sem estourar exposição)."""
    h, w = frente_bgr.shape[:2]
    # Procurar zonas brancas (T-shirt branca ou passadeira branca) sem incluir o fundo amarelo
    roi = frente_bgr[int(h * 0.24):int(h * 0.50), int(w * 0.18):int(w * 0.65)]
    rgb = cv2.cvtColor(roi, cv2.COLOR_BGR2RGB).astype(np.float32)
    luma = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    sat = (rgb.max(axis=2) - rgb.min(axis=2)) / np.maximum(rgb.max(axis=2), 1.0)
    # T-shirt branca: luma alta e baixa saturação (não amarela)
    mask = (luma > 155) & (sat < 0.22)
    if mask.sum() < 40:
        return np.array([1.0, 1.0, 1.0], dtype=np.float32), [0.0, 0.0, 0.0]
    sample = np.median(rgb[mask], axis=0)
    # Normalizar só cromaticidade (preserva luminância média → ZERO risco de queimar a cara!)
    avg = float(sample.mean())
    raw_gains = avg / np.maximum(sample, 40.0)
    strength = float(cfg.get("amber_strength", 0.25))
    max_g = float(cfg.get("max_wb_gain", 1.10))
    gains = 1.0 + (raw_gains - 1.0) * strength
    gains = np.clip(gains, 1.0 / max_g, max_g)
    return gains, sample.tolist()


def correct_night_frame(bgr, wb_gains, cfg):
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
    rgb = np.clip(rgb * wb_gains[None, None, :], 0, 255)
    # Gamma muito suave só nas sombras (preserva pele e destaques!)
    gamma = float(cfg.get("shadow_lift_gamma", 0.96))
    norm = np.clip(rgb / 255.0, 0.0, 1.0)
    rgb = (np.power(norm, gamma) * 255.0).astype(np.float32)
    bgr_c = cv2.cvtColor(np.clip(rgb, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
    bgr_c = cv2.bilateralFilter(bgr_c, d=5, sigmaColor=12, sigmaSpace=12)
    sat_scale = float(cfg.get("skin_saturation_scale", 0.98))
    if abs(sat_scale - 1.0) > 1e-3:
        hsv = cv2.cvtColor(bgr_c, cv2.COLOR_BGR2HSV).astype(np.float32)
        hsv[:, :, 1] = np.clip(hsv[:, :, 1] * sat_scale, 0, 255)
        bgr_c = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
    return bgr_c


def main():
    manifest_path = sys.argv[1] if len(sys.argv) > 1 else r"T:\Games-reprosit-rio\tools\personagens_video\manifest_nero.json"
    with open(manifest_path, "r", encoding="utf-8") as f:
        m = json.load(f)

    out_dir = m["out_dir"]
    os.makedirs(out_dir, exist_ok=True)
    art_dir = m.get("artifact_dir")
    rot = m.get("rotation", "none")
    cfg = m.get("night_color_correction", {})

    cap = cv2.VideoCapture(m["video_primary"])
    if not cap.isOpened():
        raise RuntimeError(f"Não foi possível abrir o vídeo: {m['video_primary']}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    vw = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    vh = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    dur = total_frames / fps
    print(f"Video primary: {vw}x{vh} | {fps:.2f} fps | {dur:.2f}s")

    windows = m["angle_windows_sec"]
    picked = {}
    for label, (t0, t1) in windows.items():
        t1_c = min(t1, max(t0 + 0.1, dur - 0.1))
        fr, bt, sc = pick_best_frame(cap, fps, t0, t1_c, rot, step=1)
        picked[label] = (fr, bt, sc)
        print(f"  {label:14s}: best t={bt:.2f}s | sharpness={sc:.1f}")
    cap.release()

    # Extrair também closeup frontal do rosto de face_closeup_source (Nerovideo1) se definido
    closeup_src = m.get("face_closeup_source")
    closeup_fr = None
    closeup_t = None
    if closeup_src and os.path.exists(closeup_src["video"]):
        cap2 = cv2.VideoCapture(closeup_src["video"])
        fps2 = cap2.get(cv2.CAP_PROP_FPS) or 30.0
        dur2 = int(cap2.get(cv2.CAP_PROP_FRAME_COUNT)) / fps2
        t0, t1 = closeup_src["window_sec"]
        t1_c = min(t1, max(t0 + 0.1, dur2 - 0.1))
        cfr, ct, csc = pick_best_frame(
            cap2, fps2, t0, t1_c, closeup_src.get("rotation", "none"),
            step=1, roi_box=(0.15, 0.55, 0.25, 0.75)
        )
        cap2.release()
        if cfr is not None:
            closeup_fr = cfr
            closeup_t = ct
            print(f"  face_closeup  : best t={ct:.2f}s | sharpness={csc:.1f} (from secondary video)")

    wb_gains, shirt_sample = estimate_wb_gains(picked["frente"][0], cfg)
    print(f"WB chromaticity sample (RGB): {[round(x,1) for x in shirt_sample]} -> gains: {[round(float(x),3) for x in wb_gains]}")

    corrected = {}
    for label, (fr, bt, sc) in picked.items():
        corr = correct_night_frame(fr, wb_gains, cfg)
        corrected[label] = (corr, bt, sc)
        cv2.imwrite(os.path.join(out_dir, f"frame_{label}.png"), corr)
        cv2.imwrite(os.path.join(out_dir, f"frame_{label}_raw.png"), fr)

    if closeup_fr is not None:
        wb_c, c_sample = estimate_wb_gains(closeup_fr, cfg)
        corr_c = correct_night_frame(closeup_fr, wb_c, cfg)
        cv2.imwrite(os.path.join(out_dir, "frame_rosto_source.png"), corr_c)
        cv2.imwrite(os.path.join(out_dir, "frame_rosto_source_raw.png"), closeup_fr)
        print(f"Saved frame_rosto_source.png (WB sample {[round(x,1) for x in c_sample]}, gains {[round(float(x),3) for x in wb_c]})")

    # Gerar folha de contacto 2x2 (checkpoint1_frames_corrigidos.jpg)
    tw, th = 480, 720
    sheet = Image.new("RGB", (tw * 2 + 30, th * 2 + 90), (18, 20, 24))
    draw = ImageDraw.Draw(sheet)
    order = [
        ("frente", "1. FRENTE"),
        ("tres_quartos", "2. 3/4 FRENTE"),
        ("perfil", "3. PERFIL"),
        ("costas", "4. COSTAS"),
    ]
    try:
        font_sm = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 16)
    except Exception:
        font_sm = ImageFont.load_default()

    for idx, (key, title) in enumerate(order):
        col = idx % 2
        row = idx // 2
        x0 = 10 + col * (tw + 10)
        y0 = 10 + row * (th + 40)
        bgr, bt, sc = corrected[key]
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        im = Image.fromarray(rgb)
        im.thumbnail((tw, th), Image.LANCZOS)
        ox = x0 + (tw - im.width) // 2
        oy = y0 + 28 + (th - im.height) // 2
        sheet.paste(im, (ox, oy))
        draw.rectangle([x0, y0, x0 + tw, y0 + 26], fill=(28, 32, 38))
        draw.text((x0 + 10, y0 + 4), f"{title}  ({bt:.2f}s | nitidez {sc:.0f})", fill=(240, 244, 248), font=font_sm)

    sheet_path = os.path.join(out_dir, "checkpoint1_frames_corrigidos.jpg")
    sheet.save(sheet_path, quality=92)
    print(f"Saved: {sheet_path}")

    meta = {
        "wb_gains": [float(x) for x in wb_gains],
        "shirt_sample_rgb": shirt_sample,
        "frames": {k: {"time_s": float(v[1]), "sharpness": float(v[2])} for k, v in corrected.items()},
        "size": [int(vw), int(vh)],
    }
    with open(os.path.join(out_dir, "frames_meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    if art_dir and os.path.isdir(art_dir):
        shutil.copy2(sheet_path, os.path.join(art_dir, "checkpoint1_frames_corrigidos.jpg"))


if __name__ == "__main__":
    main()
