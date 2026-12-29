"""
Re-varredura total dos vídeos de Delyk Desosa, DJ Samuka e YuriNR5 (v4 — 100% OpenCV 5.1 puro):
- Sem Haar cascade (cv2 5.1): gera uma folha de contacto de TODOS os momentos do vídeo (passo 2s)
  para inspeção visual direta **e** mede nitidez/luz/flash/equilíbrio L/R na janela da cabeça
  (detetada por máscara de pele + fallback central) em passo fino de 0.5s!
- Grava:
  • out/v4_timeline_<id>.jpg      (toda a linha temporal do vídeo, 1 frame a cada 2.0 s!)
  • out/v4_rescan_candidates.jpg  (top 10 momentos mais nítidos e equilibrados por membro!)
  • out/v4_rescan_meta.json
"""
import json
import os
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

VID_DIR = r"T:\video odio no peito"
OUT_ROOT = r"T:\Games-reprosit-rio\tools\personagens_video\out"

TARGETS = [
    ("delyk",  "3. DELYK DESOSA", os.path.join(VID_DIR, "Delyk Desosa.mp4"),      (0.18, 0.10, 0.82, 0.42)),
    ("samuka", "4. DJ SAMUKA",    os.path.join(VID_DIR, "Samuka sem oculos.mp4"), (0.10, 0.08, 0.88, 0.45)),
    ("yuri",   "5. YURI NR5",     os.path.join(VID_DIR, "yuri.mp4"),              (0.14, 0.05, 0.86, 0.38)),
]


def detect_skin_face_box(bgr, search_box):
    """Encontra o centro/largura aproximado da cara usando tom de pele em YCrCb dentro de search_box."""
    fh, fw = bgr.shape[:2]
    sx0, sy0, sx1, sy1 = int(fw * search_box[0]), int(fh * search_box[1]), int(fw * search_box[2]), int(fh * search_box[3])
    roi = bgr[sy0:sy1, sx0:sx1]
    ycrcb = cv2.cvtColor(roi, cv2.COLOR_BGR2YCrCb)
    # Limites amplos de pele humana sob luz noturna
    mask = cv2.inRange(ycrcb, np.array([30, 128, 76]), np.array([245, 178, 132]))
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lbl, stats, cents = cv2.connectedComponentsWithStats(mask)
    if n <= 1:
        return None
    # Maior blob com área razoável
    best_i = max(range(1, n), key=lambda i: stats[i, cv2.CC_STAT_AREA])
    area = int(stats[best_i, cv2.CC_STAT_AREA])
    if area < 1200:
        return None
    bx, by, bw, bh = stats[best_i, cv2.CC_STAT_LEFT], stats[best_i, cv2.CC_STAT_TOP], stats[best_i, cv2.CC_STAT_WIDTH], stats[best_i, cv2.CC_STAT_HEIGHT]
    if bw < 36 or bh < 36:
        return None
    cx, cy = sx0 + bx + bw // 2, sy0 + by + bh // 2
    # Recorte quadrado folgado centrado na pele (mostra cara + gorro/capuz + queixo!)
    side = int(max(bw, bh) * 1.45)
    side = max(140, min(side, 320))
    x0 = max(0, cx - side // 2)
    y0 = max(0, cy - int(side * 0.48))
    x1 = min(fw, x0 + side)
    y1 = min(fh, y0 + side)
    x0 = max(0, x1 - side)
    y0 = max(0, y1 - side)
    return (x0, y0, x1, y1), (sx0 + bx, sy0 + by, sx0 + bx + bw, sy0 + by + bh), area


def score_skin_crop(bgr, skin_box):
    x0, y0, x1, y1 = skin_box
    roi = bgr[y0:y1, x0:x1]
    h, w = roi.shape[:2]
    gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
    sharp = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    lab = cv2.cvtColor(roi, cv2.COLOR_BGR2LAB).astype(np.float32)
    L, B = lab[:, :, 0], lab[:, :, 2]
    mid = w // 2
    l_l = L[int(h * 0.2):int(h * 0.8), :mid]
    l_r = L[int(h * 0.2):int(h * 0.8), mid:]
    lr_diff = float(abs(np.median(l_l) - np.median(l_r))) if l_l.size and l_r.size else 40.0
    b_l = B[int(h * 0.2):int(h * 0.8), :mid]
    b_r = B[int(h * 0.2):int(h * 0.8), mid:]
    b_diff = float(abs(np.median(b_l) - np.median(b_r))) if b_l.size and b_r.size else 20.0
    flash_pct = float((L > 222.0).mean()) * 100.0
    eye_med = float(np.median(L[int(h * 0.15):int(h * 0.50), :]))
    aspect = w / max(float(h), 1.0)
    # Cara frontal tem proporção w/h ~ 0.65..1.05
    asp_pen = max(0.0, abs(aspect - 0.78) - 0.18) * 60.0
    total = min(sharp, 260.0) * 0.40 + min(w, 130) * 0.65 - lr_diff * 2.1 - b_diff * 2.4 - flash_pct * 4.5 - max(0.0, 74.0 - eye_med) * 1.2 - asp_pen
    return {
        "total": round(total, 1), "sharp": round(sharp, 0),
        "lr": round(lr_diff, 1), "b": round(b_diff, 1),
        "flash": round(flash_pct, 1), "w": int(w), "h": int(h),
    }


def main():
    try:
        f_hd = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 17)
        f_sm = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 11)
    except Exception:
        f_hd = ImageFont.load_default()
        f_sm = f_hd

    tw, th = 176, 200
    cand_sheet = Image.new("RGB", (10 * (tw + 6) + 12, len(TARGETS) * (th + 54) + 12), (14, 16, 20))
    dc = ImageDraw.Draw(cand_sheet)
    meta = {}

    for ri, (mid, label, vpath, sbox) in enumerate(TARGETS):
        cap = cv2.VideoCapture(vpath)
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        tot = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        dur = tot / fps

        # 1. Timeline visual completa (cada 2.0s) recortada na metade superior onde está a cabeça
        tl_tiles = []
        for t in np.arange(0.0, dur, 2.0):
            fi = min(tot - 1, int(t * fps))
            cap.set(cv2.CAP_PROP_POS_FRAMES, fi)
            ok, fr = cap.read()
            if not ok:
                break
            fh, fw = fr.shape[:2]
            top = fr[0:int(fh * 0.56), :]
            rgb = cv2.cvtColor(top, cv2.COLOR_BGR2RGB)
            im = Image.fromarray(rgb)
            im.thumbnail((148, 128), Image.LANCZOS)
            tile = Image.new("RGB", (152, 148), (20, 23, 30))
            tile.paste(im, ((152 - im.width) // 2, 2))
            ImageDraw.Draw(tile).text((6, 131), f"{t:4.1f}s", fill=(140, 230, 180), font=f_sm)
            tl_tiles.append(tile)
        cols_tl = 7
        rows_tl = (len(tl_tiles) + cols_tl - 1) // cols_tl
        tl_img = Image.new("RGB", (cols_tl * 156 + 8, rows_tl * 152 + 34), (12, 14, 18))
        ImageDraw.Draw(tl_img).text((10, 7), f"{label} — TIMELINE COMPLETA (0..{dur:.1f}s, passo 2s)", fill=(244, 246, 250), font=f_hd)
        for i, tile in enumerate(tl_tiles):
            tl_img.paste(tile, (6 + (i % cols_tl) * 156, 30 + (i // cols_tl) * 152))
        tl_p = os.path.join(OUT_ROOT, f"v4_timeline_{mid}.jpg")
        tl_img.save(tl_p, quality=88)

        # 2. Scan fino cada 0.5s pontuando nitidez + equilíbrio L/R + baixo amarelo + tamanho
        cands = []
        step = max(1, int(fps * 0.5))
        for fi in range(0, tot, step):
            cap.set(cv2.CAP_PROP_POS_FRAMES, fi)
            ok, fr = cap.read()
            if not ok:
                break
            det = detect_skin_face_box(fr, sbox)
            if det is None:
                continue
            crop_box, skin_box, area = det
            sc = score_skin_crop(fr, skin_box)
            x0, y0, x1, y1 = crop_box
            cands.append({
                "t": round(fi / fps, 2),
                "crop_box": list(crop_box),
                "skin_box": list(skin_box),
                "metrics": sc,
                "crop": fr[y0:y1, x0:x1].copy(),
            })
        cap.release()
        cands.sort(key=lambda c: -c["metrics"]["total"])
        picked = []
        for c in cands:
            if all(abs(c["t"] - p["t"]) >= 1.8 for p in picked):
                picked.append(c)
            if len(picked) >= 10:
                break
        meta[mid] = [{k: v for k, v in p.items() if k != "crop"} for p in picked]
        print(f"[{mid:6s}] timeline={len(tl_tiles)} tiles -> {tl_p} | cands={len(cands)} picked={len(picked)}")
        for i, p in enumerate(picked[:5]):
            mm = p["metrics"]
            print(f"  #{i+1} t={p['t']:5.2f}s sc={mm['total']:5.1f} w={mm['w']:3d}x{mm['h']:3d} lr={mm['lr']:4.1f} b={mm['b']:3.1f} fl={mm['flash']:3.1f}% sh={mm['sharp']:.0f}")

        yh = 8 + ri * (th + 54)
        dc.rectangle([6, yh, cand_sheet.width - 6, yh + 26], fill=(28, 32, 42))
        dc.text((14, yh + 3), f"{label} — TOP 10 FRONTAIS EQUILIBRADOS (sem espelhamento)", fill=(244, 246, 250), font=f_hd)
        for ci, p in enumerate(picked):
            x0 = 6 + ci * (tw + 6)
            y0 = yh + 30
            rgb = cv2.cvtColor(p["crop"], cv2.COLOR_BGR2RGB)
            im = Image.fromarray(rgb)
            im.thumbnail((tw, th - 26), Image.LANCZOS)
            cand_sheet.paste(im, (x0 + (tw - im.width) // 2, y0 + (th - 26 - im.height) // 2))
            mm = p["metrics"]
            dc.rectangle([x0, y0 + th - 26, x0 + tw, y0 + th + 16], fill=(22, 25, 32))
            dc.text((x0 + 3, y0 + th - 24), f"#{ci+1} t={p['t']:.1f}s {mm['w']}x{mm['h']}", fill=(120, 235, 160), font=f_sm)
            dc.text((x0 + 3, y0 + th - 8),  f"lr={mm['lr']:.0f} b={mm['b']:.0f} fl={mm['flash']:.0f} sh={mm['sharp']:.0f}", fill=(220, 224, 230), font=f_sm)

    p_cand = os.path.join(OUT_ROOT, "v4_rescan_candidates.jpg")
    cand_sheet.save(p_cand, quality=92)
    with open(os.path.join(OUT_ROOT, "v4_rescan_meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)
    print(f"Saved {p_cand}")


if __name__ == "__main__":
    main()
