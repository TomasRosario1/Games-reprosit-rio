"""
Extrai os melhores fotogramas (Frente, Perfil, Costas e Close-up Facial) para os 4 restantes
membros da banda:
- santana  : Santana.mp4
- delyk    : Delyk Desosa.mp4
- samuka   : Samuka sem oculos.mp4 (cara limpa sem reflexo) + Samuka com oculos.mp4 (roupa/capuz/óculos)
- yuri     : yuri.mp4

Gera também duas folhas de diagnóstico em tools/personagens_video/out/:
- band_extracted_angles.jpg (grelha 4x3: Frente, Perfil, Costas de cada membro)
- band_face_grids.jpg       (grelha 2x2: Close-up facial ampliado com coordenadas (x,y)!)
"""
import json
import os
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

VID_DIR = r"T:\video odio no peito"
OUT_ROOT = r"T:\Games-reprosit-rio\tools\personagens_video\out"

MEMBERS = [
    {
        "id": "santana",
        "label": "SANTANA",
        "body_video": os.path.join(VID_DIR, "Santana.mp4"),
        "face_video": os.path.join(VID_DIR, "Santana.mp4"),
        "windows": {
            "frente": [0.0, 1.8],
            "perfil": [3.2, 5.4],
            "costas": [7.0, 10.5],
        },
        "face_window": [0.0, 2.0],
        "face_crop_box": (0.28, 0.05, 0.68, 0.23),  # (x0, y0, x1, y1) frac
    },
    {
        "id": "delyk",
        "label": "DELYK DESOSA",
        "body_video": os.path.join(VID_DIR, "Delyk Desosa.mp4"),
        "face_video": os.path.join(VID_DIR, "Delyk Desosa.mp4"),
        "windows": {
            "frente": [7.0, 10.0],
            "perfil": [0.5, 2.5],
            "costas": [13.5, 22.0],
        },
        "face_window": [7.0, 10.2],
        "face_crop_box": (0.30, 0.16, 0.68, 0.38),
    },
    {
        "id": "samuka",
        "label": "DJ SAMUKA",
        "body_video": os.path.join(VID_DIR, "Samuka com oculos.mp4"),
        "face_video": os.path.join(VID_DIR, "Samuka sem oculos.mp4"),
        "windows": {
            "frente": [0.0, 1.8],
            "perfil": [3.2, 5.4],
            "costas": [7.0, 10.5],
        },
        "face_window": [0.0, 2.2],
        "face_crop_box": (0.24, 0.30, 0.68, 0.50),
    },
    {
        "id": "yuri",
        "label": "YURI NR5",
        "body_video": os.path.join(VID_DIR, "yuri.mp4"),
        "face_video": os.path.join(VID_DIR, "yuri.mp4"),
        "windows": {
            "frente": [6.8, 9.6],
            "perfil": [4.5, 6.8],
            "costas": [11.2, 15.0],
        },
        "face_window": [6.5, 9.2],
        "face_crop_box": (0.30, 0.06, 0.68, 0.26),
    },
]


def sharpness(bgr, box=(0.10, 0.72, 0.22, 0.78)):
    h, w = bgr.shape[:2]
    y0, y1, x0, x1 = box
    roi = bgr[int(h * y0):int(h * y1), int(w * x0):int(w * x1)]
    gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


def pick_best(cap, fps, t0, t1, roi_box=(0.10, 0.72, 0.22, 0.78), step=2):
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    f0 = max(0, int(t0 * fps))
    f1 = min(total - 1, int(t1 * fps))
    best_sc = -1.0
    best_fr = None
    best_t = t0
    cap.set(cv2.CAP_PROP_POS_FRAMES, f0)
    for fi in range(f0, f1 + 1):
        ok, fr = cap.read()
        if not ok:
            break
        if (fi - f0) % step != 0:
            continue
        sc = sharpness(fr, roi_box)
        if sc > best_sc:
            best_sc = sc
            best_fr = fr.copy()
            best_t = fi / fps
    return best_fr, best_t, best_sc


def soft_night_clean(bgr):
    """Correção muito suave para vídeo noturno (sem estourar a pele!)."""
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
    norm = np.clip(rgb / 255.0, 0.0, 1.0)
    rgb = (np.power(norm, 0.96) * 255.0).astype(np.uint8)
    out = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    return cv2.bilateralFilter(out, d=5, sigmaColor=10, sigmaSpace=10)


def main():
    os.makedirs(OUT_ROOT, exist_ok=True)
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 18)
        font_sm = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 13)
    except Exception:
        font = ImageFont.load_default()
        font_sm = font

    # Folha 4x3 de ângulos extraídos
    tw, th = 260, 440
    angles_sheet = Image.new("RGB", (tw * 3 + 40, th * 4 + 130), (16, 18, 22))
    da = ImageDraw.Draw(angles_sheet)

    # Folha 2x2 de grelhas faciais
    gw, gh = 640, 560
    face_sheet = Image.new("RGB", (gw * 2 + 30, gh * 2 + 90), (16, 18, 22))
    df = ImageDraw.Draw(face_sheet)

    for mi, m in enumerate(MEMBERS):
        out_dir = os.path.join(OUT_ROOT, m["id"])
        os.makedirs(out_dir, exist_ok=True)

        cap_b = cv2.VideoCapture(m["body_video"])
        fps_b = cap_b.get(cv2.CAP_PROP_FPS) or 30.0
        nb = int(cap_b.get(cv2.CAP_PROP_FRAME_COUNT))
        wb, hb = int(cap_b.get(3)), int(cap_b.get(4))
        dur_b = nb / fps_b
        print(f"\n=== {m['label']} === body: {wb}x{hb} {fps_b:.2f}fps {dur_b:.1f}s")

        picked = {}
        for ai, key in enumerate(("frente", "perfil", "costas")):
            t0, t1 = m["windows"][key]
            t1_c = min(t1, max(t0 + 0.2, dur_b - 0.1))
            if t0 >= dur_b - 0.2:
                t0 = max(0.0, dur_b * 0.65)
                t1_c = dur_b - 0.1
            fr, bt, sc = pick_best(cap_b, fps_b, t0, t1_c, step=2)
            corr = soft_night_clean(fr)
            picked[key] = (corr, bt, sc)
            cv2.imwrite(os.path.join(out_dir, f"frame_{key}.png"), corr)
            cv2.imwrite(os.path.join(out_dir, f"frame_{key}_raw.png"), fr)
            print(f"  {key:8s}: t={bt:.2f}s sharpness={sc:.1f}")

            im = Image.fromarray(cv2.cvtColor(corr, cv2.COLOR_BGR2RGB))
            im.thumbnail((tw, th), Image.LANCZOS)
            x0 = 10 + ai * (tw + 10)
            y0 = 10 + mi * (th + 30)
            da.rectangle([x0, y0, x0 + tw, y0 + 24], fill=(28, 32, 40))
            da.text((x0 + 8, y0 + 3), f"{m['label']} · {key.upper()} ({bt:.1f}s)", fill=(242, 245, 248), font=font_sm)
            angles_sheet.paste(im, (x0 + (tw - im.width) // 2, y0 + 26))
        cap_b.release()

        # Extrair cara frontal mais nítida de face_video (e procurar também closeup no final se vídeo > 20s)
        cap_f = cv2.VideoCapture(m["face_video"])
        fps_f = cap_f.get(cv2.CAP_PROP_FPS) or 30.0
        dur_f = int(cap_f.get(cv2.CAP_PROP_FRAME_COUNT)) / fps_f
        ft0, ft1 = m["face_window"]
        ft1 = min(ft1, max(ft0 + 0.2, dur_f - 0.1))
        f_fr, f_bt, f_sc = pick_best(cap_f, fps_f, ft0, ft1, roi_box=(0.12, 0.44, 0.26, 0.74), step=1)
        cap_f.release()
        f_corr = soft_night_clean(f_fr)
        cv2.imwrite(os.path.join(out_dir, "frame_rosto_source.png"), f_corr)
        cv2.imwrite(os.path.join(out_dir, "frame_rosto_source_raw.png"), f_fr)
        fh, fw = f_corr.shape[:2]
        print(f"  face_src: t={f_bt:.2f}s sharpness={f_sc:.1f} size={fw}x{fh} ({os.path.basename(m['face_video'])})")

        # Construir grelha facial ampliada com coordenadas exatas da imagem original (fw x fh)
        bx0, by0, bx1, by1 = m["face_crop_box"]
        x0p, y0p = int(fw * bx0), int(fh * by0)
        x1p, y1p = int(fw * bx1), int(fh * by1)
        crop_rgb = cv2.cvtColor(f_corr[y0p:y1p, x0p:x1p], cv2.COLOR_BGR2RGB)
        im_c = Image.fromarray(crop_rgb)
        cw_o, ch_o = im_c.size
        scale = min((gw - 20) / cw_o, (gh - 40) / ch_o)
        nw, nh = int(cw_o * scale), int(ch_o * scale)
        im_big = im_c.resize((nw, nh), Image.LANCZOS)
        dg = ImageDraw.Draw(im_big)
        for x in range((x0p // 10) * 10, x1p + 1, 10):
            if x < x0p:
                continue
            px = int((x - x0p) * scale)
            col = (255, 220, 0) if x % 20 == 0 else (110, 100, 40)
            dg.line([(px, 0), (px, nh)], fill=col, width=1)
            if x % 20 == 0:
                dg.text((px + 2, 2), str(x), fill=(255, 255, 0), font=font_sm)
        for y in range((y0p // 10) * 10, y1p + 1, 10):
            if y < y0p:
                continue
            py = int((y - y0p) * scale)
            col = (255, 220, 0) if y % 20 == 0 else (110, 100, 40)
            dg.line([(0, py), (nw, py)], fill=col, width=1)
            if y % 20 == 0:
                dg.text((2, py + 2), str(y), fill=(255, 255, 0), font=font_sm)

        col_i = mi % 2
        row_i = mi // 2
        sx0 = 10 + col_i * (gw + 10)
        sy0 = 10 + row_i * (gh + 36)
        df.rectangle([sx0, sy0, sx0 + gw, sy0 + 28], fill=(28, 32, 40))
        df.text((sx0 + 10, sy0 + 4), f"{mi+1}. {m['label']}  ({os.path.basename(m['face_video'])} t={f_bt:.2f}s)", fill=(242, 245, 248), font=font)
        face_sheet.paste(im_big, (sx0 + (gw - nw) // 2, sy0 + 32 + (gh - 36 - nh) // 2))

        meta = {
            "id": m["id"],
            "label": m["label"],
            "video_size": [fw, fh],
            "face_time_s": float(f_bt),
            "angles": {k: {"time_s": float(v[1]), "sharpness": float(v[2])} for k, v in picked.items()},
        }
        with open(os.path.join(out_dir, "frames_meta.json"), "w", encoding="utf-8") as f:
            json.dump(meta, f, indent=2)

    p1 = os.path.join(OUT_ROOT, "band_extracted_angles.jpg")
    p2 = os.path.join(OUT_ROOT, "band_face_grids.jpg")
    angles_sheet.save(p1, quality=90)
    face_sheet.save(p2, quality=92)
    print(f"\nSaved: {p1}")
    print(f"Saved: {p2}")


if __name__ == "__main__":
    main()
