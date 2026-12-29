"""
Gera texturas dedicadas para as sub-malhas híbridas do Nero:
- hair_dreadlocks_512.jpg (512x512, textura entrançada diagonal amostrada das rastas reais de Nerovideo2.mp4)
- scarf_nero_256.jpg (256x256, tecido preto mate + etiqueta retangular cinzenta #8f949a)
"""
import os
import cv2
import numpy as np
from PIL import Image

OUT_DIR = r"T:\Games-reprosit-rio\tools\personagens_video\out\nero_real"


def generate_hair_texture():
    # Amostrar cor real escura das rastas (sem contaminação amarela dos candeeiros!)
    base_col = np.array([28.0, 24.0, 23.0], dtype=np.float32)
    p_path = os.path.join(OUT_DIR, "frame_perfil.png")
    if os.path.exists(p_path):
        im = cv2.imread(p_path)
        if im is not None:
            rgb = cv2.cvtColor(im, cv2.COLOR_BGR2RGB).astype(np.float32)
            h, w = rgb.shape[:2]
            crop = rgb[int(h * 0.14):int(h * 0.24), int(w * 0.30):int(w * 0.40)]
            luma = 0.299 * crop[:, :, 0] + 0.587 * crop[:, :, 1] + 0.114 * crop[:, :, 2]
            sat = (crop.max(axis=2) - crop.min(axis=2)) / np.maximum(crop.max(axis=2), 1.0)
            dark = crop[(luma < 45.0) & (sat < 0.35)]
            if len(dark) > 80:
                med = np.median(dark, axis=0)
                # Neutralizar qualquer leve calor amarelo para preto-castanho natural
                m_avg = float(med.mean())
                base_col = np.clip(med * 0.45 + np.array([m_avg * 1.05, m_avg * 0.96, m_avg * 0.94]) * 0.55, [22, 19, 19], [36, 31, 30])
    print("Hair base RGB (neutralized):", base_col.round(1))

    S = 512
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    u = xx / S * (2.0 * np.pi)
    v = yy / S * (2.0 * np.pi)

    # Trança orgânica subtil em tom preto-carvão real (sem padrão de cestaria castanho artificial!)
    base_col = np.array([22.0, 20.0, 21.0], dtype=np.float32)
    twist1 = np.sin(u * 3.0 + v * 10.0) * 0.5 + 0.5
    twist2 = np.sin(u * -2.0 + v * 12.0 + 1.8) * 0.5 + 0.5
    braid = np.maximum(twist1, twist2)
    # Ranhuras longitudinais finas e irregulares de cabelo real
    strands = np.sin(u * 22.0 + np.sin(v * 5.0) * 2.1) * 0.5 + 0.5
    rng = np.random.default_rng(101)
    grain = rng.normal(0.0, 0.14, (S, S)).astype(np.float32)
    grain = cv2.GaussianBlur(grain, (5, 5), 1.3)

    height = np.clip(braid * 0.38 + strands * 0.34 + 0.28 + grain, 0.0, 1.0)
    shade = 0.72 + height * 0.78
    tex = np.clip(base_col[None, None, :] * shade[:, :, None], 10, 48).astype(np.uint8)
    hi = np.clip((height - 0.78) * 2.4, 0.0, 1.0)
    tex = np.clip(tex.astype(np.float32) + hi[:, :, None] * np.array([7.0, 6.0, 6.0])[None, None, :], 0, 255).astype(np.uint8)

    png_path = os.path.join(OUT_DIR, "hair_dreadlocks_512.png")
    jpg_path = os.path.join(OUT_DIR, "hair_dreadlocks_512.jpg")
    Image.fromarray(tex).save(png_path)
    Image.fromarray(tex).save(jpg_path, quality=88, optimize=True)
    print(f"Saved {jpg_path} ({os.path.getsize(jpg_path)/1024:.1f} KB)")


def generate_scarf_texture():
    S = 256
    rng = np.random.default_rng(202)
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    # Trama mate fina de lã/algodão preto
    weave = (np.sin(xx * 1.45) * 0.5 + 0.5) * 0.45 + (np.sin(yy * 1.90) * 0.5 + 0.5) * 0.55
    noise = rng.normal(0.0, 2.2, (S, S)).astype(np.float32)
    luma = np.clip(22.0 + weave * 9.0 + noise, 14.0, 38.0)
    tex = np.stack([luma * 0.97, luma * 0.99, luma * 1.04], axis=2)

    # Metade direita (U > 0.50) reservada para o painel direito do cachecol:
    # Etiqueta/faixa cinzenta (#8f949a) fiel ao Nerovideo2.mp4 perto da ponta inferior!
    # Em UV do painel direito: x_px ∈ [134, 250], y_px ∈ [156, 232] (no topo=ombro, baixo=ponta!)
    patch = tex[154:232, 134:250]
    p_l = np.clip(142.0 + (weave[154:232, 134:250] - 0.5) * 14.0 + noise[154:232, 134:250], 118, 168)
    tex[154:232, 134:250] = np.stack([p_l * 0.98, p_l * 1.00, p_l * 1.03], axis=2)
    # Pequena risca escura estilizada na etiqueta cinzenta (detalhe real do vídeo!)
    tex[154:232, 186:192] *= 0.65
    tex[170:176, 134:250] *= 0.72
    # Costura fina preta em volta da etiqueta
    tex[152:155, 132:252] = [20, 21, 24]
    tex[231:234, 132:252] = [20, 21, 24]

    # Detalhe subtil branco/cinzento pequeno acima da etiqueta (parecido com o "J" / borda no vídeo)
    tex[132:144, 224:229] = [148, 152, 158]
    tex[142:146, 216:229] = [148, 152, 158]

    tex_u8 = np.clip(tex, 0, 255).astype(np.uint8)
    png_path = os.path.join(OUT_DIR, "scarf_nero_256.png")
    jpg_path = os.path.join(OUT_DIR, "scarf_nero_256.jpg")
    Image.fromarray(tex_u8).save(png_path)
    Image.fromarray(tex_u8).save(jpg_path, quality=90, optimize=True)
    print(f"Saved {jpg_path} ({os.path.getsize(jpg_path)/1024:.1f} KB)")


if __name__ == "__main__":
    generate_hair_texture()
    generate_scarf_texture()
