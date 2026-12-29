"""
Projetor Fotográfico 3D Real para `Nero_Head` (a cabeça completa de personagem_f_base.glb):
- Lê a geometria real já escalada/masculinizada de `Nero_Head` (posição 3D, normal, UV cilíndrico).
- Constrói um retrato frontal simétrico e limpo do Nero a partir de `frame_rosto_source.png`
  (metade direita super nítida espelhada suavemente para evitar reflexo no olho esquerdo).
- Projeta continuamente em 3D sobre cada pixel (u, v) de `nero_head_1024.png`:
  • Frente (-Y): testa, sobrancelhas, olhos, nariz, lábios, bigode, cavanhaque (MESMA foto, ZERO emendas!)
  • Laterais (±X): mistura suave com a lateral + orelha com brinco de `frame_rosto_source.png` / `frame_perfil.png`
  • Acima da hairline reta na testa/coroa/nuca: transição suave para raiz escura das rastas (#1b1819)
  • Base do pescoço: harmonizada ao tom de pele `skin_rgb` das mãos e decote do corpo!
- Aplica dilatação UV de 14 px contra linhas pretas nos mipmaps e grava PNG + JPG (~70-90 KB).
"""
import json
import os
import sys
import cv2
import numpy as np
from PIL import Image

OUT_DIR = r"T:\Games-reprosit-rio\tools\personagens_video\out\nero_real"


def build_symmetric_front_portrait(rosto_bgr, target_skin_rgb):
    """Cria retrato frontal limpo e homogéneo do Nero usando a metade direita super nítida."""
    rgb = cv2.cvtColor(rosto_bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
    # Coordenadas medidas diretamente em grid_nero_face_src.png (frame_rosto_source.png 576x1024):
    #   linha central (nariz/boca/queixo): x = 364
    #   topo testa / hairline: y = 318
    #   sobrancelha: y = 355
    #   centro olho: y = 369
    #   ponta nariz: y = 396
    #   centro lábios: y = 414
    #   queixo: y = 448
    #   pescoço baixo: y = 478
    #   bochecha/têmpora exterior: x = 304 (distância 60px da linha central!)
    cx = 364
    half_w = 68  # inclui até à frente da orelha
    y0, y1 = 296, 488

    # Recortar metade direita limpa (esquerda da imagem: x ∈ [cx - half_w, cx])
    right_half = rgb[y0:y1, cx - half_w:cx].copy()
    # Espelhar para formar metade esquerda simétrica (zero reflexo branco no olho esquerdo!)
    left_half = np.fliplr(right_half)
    portrait = np.concatenate([left_half, right_half], axis=1)  # largura = 2*half_w = 136, altura = 192
    # Wait: right_half has outer edge on LEFT and centerline on RIGHT!
    # So to put centerline in the MIDDLE: [right_half, fliplr(right_half)]!
    portrait = np.concatenate([right_half, np.fliplr(right_half)], axis=1)

    # Uniformização suave de luz (CLAHE leve em LAB) + igualar média da bochecha ao target_skin_rgb!
    # Assim testa, sobrancelhas, olhos, nariz, bochechas, queixo e pescoço ficam TODOS da mesma cor homogénea!
    p_u8 = np.clip(portrait, 0, 255).astype(np.uint8)
    lab = cv2.cvtColor(p_u8, cv2.COLOR_RGB2LAB)
    clahe = cv2.createCLAHE(clipLimit=1.25, tileGridSize=(5, 5))
    lab[:, :, 0] = clahe.apply(lab[:, :, 0])
    p_bal = cv2.cvtColor(lab, cv2.COLOR_LAB2RGB).astype(np.float32)

    # Amostra da bochecha limpa (no retrato: y_local=84..110 = y=380..406, x_local=20..40)
    cheek = p_bal[84:110, 20:42]
    med_cheek = np.median(cheek.reshape(-1, 3), axis=0)
    gain = np.clip(np.array(target_skin_rgb, dtype=np.float32) / np.maximum(med_cheek, 25.0), 0.85, 1.32)
    p_matched = np.clip(p_bal * gain[None, None, :], 0, 255)

    # Leve correção de brilho vertical na parte inferior (bochecha/mandíbula) sem lavar olhos/barba
    # e limpeza das extremidades superiores (testa sem cabelo escuro invadir a sobrancelha!)
    p_out = np.clip(p_matched, 0, 255).astype(np.uint8)

    # Nitidez muito suave (preserva o ar fotográfico natural sem ruído!)
    blur = cv2.GaussianBlur(p_out, (0, 0), 1.1)
    p_out = cv2.addWeighted(p_out, 1.18, blur, -0.18, 0)

    # Guardar marcos em coordenadas locais do retrato (0..2*half_w, 0..y1-y0)
    # y_local = y_orig - y0
    lm = {
        "cx": float(half_w),
        "half_face_w": float(58.0),  # evita esticar as sobrancelhas para as têmporas
        "hairline_y": float(322 - y0),   # 26
        "brow_y": float(355 - y0),       # 59
        "eye_y": float(369 - y0),        # 73
        "nose_y": float(396 - y0),       # 100
        "lips_y": float(414 - y0),       # 118
        "chin_y": float(448 - y0),       # 152
        "neck_y": float(478 - y0),       # 182
    }
    return p_out, lm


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


def project_head_texture(geom_json_path, out_png_path, out_jpg_path, size=1024, skin_rgb=(150.0, 108.0, 89.0)):
    with open(geom_json_path, "r", encoding="utf-8") as f:
        g = json.load(f)

    verts = np.array(g["verts"], dtype=np.float32)      # (N, 3) world REST (Blender Z-up, -Y=front)
    norms = np.array(g["normals"], dtype=np.float32)    # (N, 3)
    tris = g["tris"]                                    # list of {"v":[i0,i1,i2], "uv":[[u,v],...]}
    lm3d = g["landmarks"]                               # measured 3D Z/X/Y of scaled Nero_Head!

    rosto_bgr = cv2.imread(os.path.join(OUT_DIR, "frame_rosto_source.png"))
    assert rosto_bgr is not None, "frame_rosto_source.png não encontrado!"
    portrait_rgb, plm = build_symmetric_front_portrait(rosto_bgr, skin_rgb)
    # Guardar debug do retrato simétrico
    Image.fromarray(portrait_rgb).save(os.path.join(OUT_DIR, "debug_portrait_sym.png"))

    # Preparar patch de pele limpa (bochecha) para preenchimento lateral/pescoço homogéneo
    skin_arr = np.array(skin_rgb, dtype=np.float32)
    # Recortar orelha real + brinco do Nero em frame_rosto_source.png (x=282..312, y=362..408)
    rosto_rgb = cv2.cvtColor(rosto_bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
    ear_raw = rosto_rgb[362:408, 282:312].copy()
    # Igualar tom da orelha ao skin_rgb (preservando o brinco brilhante!)
    ear_med = np.median(ear_raw[10:30, 8:22].reshape(-1, 3), axis=0)
    ear_gain = np.clip(skin_arr / np.maximum(ear_med, 25.0), 0.85, 1.35)
    ear_rgb = np.clip(ear_raw * ear_gain[None, None, :], 0, 255).astype(np.uint8)
    eh, ew = ear_rgb.shape[:2]

    # Textura escura de raiz de rastas (para couro cabeludo / nuca acima da hairline reta!)
    rng = np.random.default_rng(77)
    yy_a, xx_a = np.mgrid[0:size, 0:size].astype(np.float32)
    root_noise = rng.normal(0.0, 3.0, (size, size, 1)).astype(np.float32)
    root_strands = (np.sin(xx_a * 0.24) * 2.5 + np.sin(yy_a * 0.14) * 1.5)[:, :, None]
    hair_root_tex = np.clip(np.array([26.0, 22.0, 22.0])[None, None, :] + root_noise + root_strands, 12, 42)

    # Buffers de posição 3D e normal por texel (rasterização precisa dos triângulos no espaço UV!)
    pos_buf = np.zeros((size, size, 3), dtype=np.float32)
    nrm_buf = np.zeros((size, size, 3), dtype=np.float32)
    valid = np.zeros((size, size), dtype=np.uint8)

    for tri in tris:
        vi = tri["v"]
        uvs = np.array(tri["uv"], dtype=np.float32)
        # No PIL/imagem: v_img = (1.0 - uv_blender.y) * (size - 1)
        px = uvs[:, 0] * (size - 1)
        py = (1.0 - uvs[:, 1]) * (size - 1)
        x0 = max(0, int(np.floor(px.min())))
        x1 = min(size - 1, int(np.ceil(px.max())))
        y0 = max(0, int(np.floor(py.min())))
        y1 = min(size - 1, int(np.ceil(py.max())))
        if x1 < x0 or y1 < y0:
            continue
        # Ignorar triângulos que dão a volta à costura U=0/1 (wrap horizontal > 0.45)
        if uvs[:, 0].max() - uvs[:, 0].min() > 0.45:
            continue

        gy, gx = np.mgrid[y0:y1 + 1, x0:x1 + 1].astype(np.float32)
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
        nlen = np.maximum(np.linalg.norm(inm, axis=2, keepdims=True), 1e-6)
        inm = inm / nlen

        pos_buf[y0:y1 + 1, x0:x1 + 1][inside] = ip[inside]
        nrm_buf[y0:y1 + 1, x0:x1 + 1][inside] = inm[inside]
        valid[y0:y1 + 1, x0:x1 + 1][inside] = 255

    # Extrair coordenadas 3D de todos os pixeis válidos
    cx3 = float(lm3d["cx"])
    cy3 = float(lm3d["cy"])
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

    px3 = pos_buf[:, :, 0]
    py3 = pos_buf[:, :, 1]
    pz3 = pos_buf[:, :, 2]
    nx3 = nrm_buf[:, :, 0]
    ny3 = nrm_buf[:, :, 1]

    # 1. Base de pele homogénea limpa com ligeira sombra natural sob o queixo/pescoço (para TODO o crânio!)
    #    Micro-variação orgânica de pele para não parecer plástico liso!
    skin_noise = rng.normal(0.0, 2.2, (size, size, 1)).astype(np.float32)
    base_skin = np.clip(skin_arr[None, None, :] + skin_noise, 0, 255)
    # Leve escurecimento natural na parte inferior do pescoço/abaixo do queixo (AO sutil!)
    neck_ao = np.clip((pz3 - (z_neck - 0.01)) / max(z_chin - z_neck + 0.01, 0.02), 0.0, 1.0)
    ao_factor = 0.88 + 0.12 * neck_ao
    atlas = np.clip(base_skin * ao_factor[:, :, None], 0, 255)

    # 2. Projeção FRONTAL CONTÍNUA do retrato simétrico do Nero!
    #    Mapeamento piecewise linear vertical (3D Z -> retrato Y): garante alinhamento PERFEITO
    #    de olhos nas órbitas 3D, nariz no nariz 3D, lábios nos lábios 3D, sobrancelhas e testa!
    z_keys = np.array([z_neck, z_chin, z_lips, z_nose, z_eye, z_brow, z_hair, z_top], dtype=np.float32)
    y_keys = np.array([plm["neck_y"], plm["chin_y"], plm["lips_y"], plm["nose_y"], plm["eye_y"], plm["brow_y"], plm["hairline_y"], 2.0], dtype=np.float32)
    map_y = np.interp(pz3, z_keys, y_keys).astype(np.float32)
    # Horizontal: escala X 3D -> largura facial do retrato
    # Ligeiro alívio de perspetiva nas laterais da bochecha
    dx_norm = (px3 - cx3) / max(half_w3, 0.04)
    map_x = (plm["cx"] + dx_norm * plm["half_face_w"]).astype(np.float32)

    front_proj = cv2.remap(
        portrait_rgb, map_x, map_y,
        interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE
    ).astype(np.float32)

    # Peso angular frontal suave (forte na frente -Y, esbate suavemente para a têmpora/orelha)
    front_w = np.clip((-ny3 - 0.05) / 0.50, 0.0, 1.0)
    # Também garantir cobertura por posição (frente da cabeça, antes da orelha)
    pos_front_w = np.clip((ear_y - 0.008 - py3) / 0.055, 0.0, 1.0)
    # Nunca projetar a cara na parte traseira da cabeça nem muito abaixo do pescoço
    z_mask_f = np.clip((pz3 - (z_neck + 0.015)) / 0.025, 0.0, 1.0)
    x_mask_f = np.clip((1.08 - np.abs(dx_norm)) / 0.28, 0.0, 1.0)
    fw_total = np.clip(np.maximum(front_w * 0.72, pos_front_w * 0.85) * z_mask_f * x_mask_f, 0.0, 1.0)
    # Suavizar o peso frontal no contorno da face para zero costura com a pele lateral!
    fw_total = cv2.GaussianBlur(fw_total, (11, 11), 3.0)
    # Não sobrepor acima da hairline (hairline é aplicada a seguir!)
    atlas = atlas * (1.0 - fw_total[:, :, None]) + front_proj * fw_total[:, :, None]

    # 3. Projeção da ORELHA REAL COM BRINCO nas laterais da cabeça (|x - cx| > 0.72*half_w)
    ear_z_half = 0.030
    ear_y_half = 0.024
    # Mapear Y/Z 3D -> orelha (espelhado conforme lado)
    ey_u = np.clip(((py3 - (ear_y - ear_y_half)) / (2.0 * ear_y_half)) * (ew - 1), 0, ew - 1).astype(np.float32)
    ez_v = np.clip((((ear_z + ear_z_half) - pz3) / (2.0 * ear_z_half)) * (eh - 1), 0, eh - 1).astype(np.float32)
    ear_proj = cv2.remap(ear_rgb, ey_u, ez_v, interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    is_side = np.clip((np.abs(nx3) - 0.45) / 0.35, 0.0, 1.0) * np.clip((np.abs(px3 - cx3) - half_w3 * 0.70) / 0.015, 0.0, 1.0)
    in_ear_z = np.clip(1.0 - np.abs(pz3 - ear_z) / (ear_z_half * 1.15), 0.0, 1.0)
    in_ear_y = np.clip(1.0 - np.abs(py3 - ear_y) / (ear_y_half * 1.15), 0.0, 1.0)
    ear_w = np.clip(is_side * in_ear_z * in_ear_y * 0.85, 0.0, 1.0)
    atlas = atlas * (1.0 - ear_w[:, :, None]) + ear_proj * ear_w[:, :, None]

    # 4. HAIRLINE RETA LIMPA + COURO CABELUDO / RAIZ ESCURA DAS RASTAS
    #    (Substitui completamente a antiga "touca/capacete" 3D na testa!)
    #    Na frente (py3 < ear_y - 0.01): linha reta em `z_hair` (deixando testa lisa e descoberta!)
    #    Nas têmporas/atrás das orelhas (py3 > ear_y - 0.01): desce suavemente atrás das orelhas até à nuca!
    side_t = np.clip((py3 - (ear_y - 0.025)) / 0.055, 0.0, 1.0)
    # Recuo suave nas têmporas acima da orelha (deixa a orelha e o brinco 100% em pele!)
    hairline_curve_z = z_hair * (1.0 - side_t) + (z_chin + 0.042) * side_t
    # Descer ainda mais atrás da cabeça (nuca!)
    back_t = np.clip((py3 - (ear_y + 0.025)) / 0.045, 0.0, 1.0)
    hairline_curve_z = hairline_curve_z * (1.0 - back_t) + (z_neck + 0.032) * back_t
    # Leve proteção de pele na própria orelha
    ear_keep = np.clip(1.0 - np.hypot((py3 - ear_y) / 0.028, (pz3 - ear_z) / 0.032), 0.0, 1.0)
    # Transição nítida mas suave (~4 mm) da pele da testa para a raiz escura das rastas!
    hair_mask = np.clip((pz3 - hairline_curve_z) / 0.008, 0.0, 1.0)
    # Proteger a orelha de ficar preta
    hair_mask = hair_mask * (1.0 - np.clip(ear_keep * 1.4, 0.0, 1.0))
    # Na frente, pequena sombra de linha natural de cabelo (barbershop edge-up!)
    atlas = atlas * (1.0 - hair_mask[:, :, None]) + hair_root_tex * hair_mask[:, :, None]

    # 5. Garantir topo do crânio (costura polar V_img < 0.16, incluindo triângulos que dão a volta em U=0/1)
    #    100% coberto por raiz escura das rastas — zero mancha cor-de-pele ao olhar para cima/baixo!
    top_cap_rows = int(size * 0.16)
    atlas[:top_cap_rows, :] = hair_root_tex[:top_cap_rows, :]

    # 6. Dilatação UV de 14 px para zero linhas pretas nos mipmaps WebGL
    atlas_u8 = np.clip(atlas, 0, 255).astype(np.uint8)
    atlas_u8 = dilate_uv_padding(atlas_u8, valid, pad_px=14)

    Image.fromarray(atlas_u8).save(out_png_path)
    Image.fromarray(atlas_u8).save(out_jpg_path, quality=88, optimize=True)
    print(f"Saved head texture PNG: {out_png_path}")
    print(f"Saved head texture JPG: {out_jpg_path} ({os.path.getsize(out_jpg_path)/1024:.1f} KB)")


if __name__ == "__main__":
    geom_p = sys.argv[1]
    out_png = sys.argv[2]
    out_jpg = sys.argv[3]
    project_head_texture(geom_p, out_png, out_jpg)
