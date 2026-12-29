"""
Constrói o atlas fotográfico 1024x1024 (nero_real_1024.png + .jpg) mapeado exatamente
nas 7 ilhas UV reais de personagem_m_andar.glb (Emmet_Skin) a partir dos fotogramas
corrigidos de Nerovideo2.mp4 + frame_rosto_source.png (Nerovideo1.mp4).

Usa warp piecewise-affine (Delaunay) para a cara real do Nero sobre a ilha UV espelhada,
transferência de tom de pele exata para as mãos/pescoço, texturas reais de cabedal preto,
calças pretas, botas pretas e T-shirt branca limpa na abertura do peito, além de dilatação
UV (padding) contra linhas pretas nos mipmaps.
"""
import json
import os
import shutil
import sys
import cv2
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inspect_glb_uv import load_glb_mesh


def transfer_skin_tone(base_patch_rgb, target_rgb, preserve_detail=0.65):
    """Recolore uma região de pele preservando sombras/poros/unhas/linhas da palma."""
    b = base_patch_rgb.astype(np.float32) / 255.0
    luma = 0.299 * b[:, :, 0] + 0.587 * b[:, :, 1] + 0.114 * b[:, :, 2]
    med = max(float(np.median(luma[luma > 0.08])) if (luma > 0.08).any() else 0.4, 0.1)
    rel = np.clip((luma / med - 1.0) * preserve_detail + 1.0, 0.35, 1.48)
    tgt = np.array(target_rgb, dtype=np.float32)[None, None, :]
    out = np.clip(tgt * rel[:, :, None], 0, 255).astype(np.uint8)
    return out


def sample_tileable_patch(bgr, y0, y1, x0, x1, out_w, out_h):
    """Recorta e espelha suavemente um patch de tecido/cabedal para evitar costuras."""
    crop = bgr[y0:y1, x0:x1]
    if crop.size == 0:
        return np.full((out_h, out_w, 3), 38, dtype=np.uint8)
    rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
    # Resize mantendo textura real
    resized = cv2.resize(rgb, (out_w, out_h), interpolation=cv2.INTER_CUBIC)
    return resized


def match_leather_range(fabric_rgb, base_rgb, min_luma=22, max_luma=88, fold_strength=0.45):
    """Aplica o cabedal preto real mantendo dobras estruturais sutis para leitura 3D noturna."""
    f = fabric_rgb.astype(np.float32)
    f_luma = 0.299 * f[:, :, 0] + 0.587 * f[:, :, 1] + 0.114 * f[:, :, 2]
    # Normalizar intervalo de luminância do cabedal (evita preto chapado #000 e reflexo cinza morto)
    p5, p95 = np.percentile(f_luma, [5, 95])
    span = max(p95 - p5, 18.0)
    f_norm = np.clip((f_luma - p5) / span, 0.0, 1.0)
    target_luma = min_luma + f_norm * (max_luma - min_luma)

    # Dobras estruturais do vestuário original (preserva o ar clássico de 2004!)
    b = base_rgb.astype(np.float32)
    b_luma = 0.299 * b[:, :, 0] + 0.587 * b[:, :, 1] + 0.114 * b[:, :, 2]
    b_valid = b_luma > 10
    b_med = float(np.median(b_luma[b_valid])) if b_valid.any() else 64.0
    b_rel = np.clip((b_luma / max(b_med, 12.0) - 1.0) * fold_strength + 1.0, 0.58, 1.38)

    final_luma = np.clip(target_luma * b_rel, min_luma * 0.7, max_luma * 1.15)
    # Cabedal preto com ligeiríssimo subtom neutro-frio (fica lindo à luz quente da rua no jogo!)
    tint = np.array([0.96, 0.97, 1.02], dtype=np.float32)[None, None, :]
    out = np.clip(final_luma[:, :, None] * tint, 0, 255).astype(np.uint8)
    return out


def warp_face_piecewise(src_rgb, src_pts, dst_pts, dst_w, dst_h):
    """Warp suave de triângulos (Delaunay) da cara real do Nero para a ilha UV Emmet_Skin."""
    rect = (0, 0, dst_w, dst_h)
    subdiv = cv2.Subdiv2D(rect)
    dst_pts_clamped = [(float(np.clip(x, 0, dst_w - 1)), float(np.clip(y, 0, dst_h - 1))) for (x, y) in dst_pts]
    for pt in dst_pts_clamped:
        subdiv.insert(pt)

    def find_idx(x, y):
        d = [((x - px) ** 2 + (y - py) ** 2, i) for i, (px, py) in enumerate(dst_pts_clamped)]
        return min(d, key=lambda t: t[0])[1]

    tri_list = subdiv.getTriangleList()
    out = np.zeros((dst_h, dst_w, 3), dtype=np.uint8)
    filled = np.zeros((dst_h, dst_w), dtype=np.uint8)

    for t in tri_list:
        i0 = find_idx(t[0], t[1])
        i1 = find_idx(t[2], t[3])
        i2 = find_idx(t[4], t[5])
        if len({i0, i1, i2}) < 3:
            continue
        t_src = np.float32([src_pts[i0], src_pts[i1], src_pts[i2]])
        t_dst = np.float32([dst_pts_clamped[i0], dst_pts_clamped[i1], dst_pts_clamped[i2]])

        r1 = cv2.boundingRect(t_src)
        r2 = cv2.boundingRect(t_dst)
        if r1[2] <= 0 or r1[3] <= 0 or r2[2] <= 0 or r2[3] <= 0:
            continue
        # Clamping ao src_rgb
        x1, y1, w1, h1 = r1
        x1c = max(0, x1); y1c = max(0, y1)
        x1e = min(src_rgb.shape[1], x1 + w1); y1e = min(src_rgb.shape[0], y1 + h1)
        if x1e <= x1c or y1e <= y1c:
            continue
        src_crop = src_rgb[y1c:y1e, x1c:x1e]
        t_src_c = t_src - np.float32([x1c, y1c])
        t_dst_c = t_dst - np.float32([r2[0], r2[1]])

        M = cv2.getAffineTransform(t_src_c, t_dst_c)
        warped = cv2.warpAffine(
            src_crop, M, (r2[2], r2[3]),
            flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101
        )
        mask = np.zeros((r2[3], r2[2]), dtype=np.uint8)
        cv2.fillConvexPoly(mask, np.int32(np.round(t_dst_c)), 255, cv2.LINE_AA)
        # Colar apenas onde o triângulo cobre
        roi = out[r2[1]:r2[1] + r2[3], r2[0]:r2[0] + r2[2]]
        m_bool = mask > 0
        roi[m_bool] = warped[m_bool]
        froi = filled[r2[1]:r2[1] + r2[3], r2[0]:r2[0] + r2[2]]
        froi[m_bool] = 255

    return out, filled


def build_uv_occupancy_mask(glb_path, size):
    """Rasteriza os triângulos reais do GLB no espaço UV para dilatação/padding exato."""
    _, _, _, uv, idx, _ = load_glb_mesh(glb_path)
    mask = np.zeros((size, size), dtype=np.uint8)
    for tri in idx:
        pts = np.array([[uv[i, 0] * (size - 1), uv[i, 1] * (size - 1)] for i in tri], dtype=np.int32)
        cv2.fillConvexPoly(mask, pts, 255)
    return mask


def dilate_uv_padding(atlas_rgb, valid_mask, pad_px=12):
    """Dilata as cores para fora das ilhas UV evitando costuras pretas em mipmaps WebGL."""
    out = atlas_rgb.copy()
    mask = (valid_mask > 0).astype(np.uint8)
    kernel = np.ones((3, 3), np.uint8)
    for _ in range(pad_px):
        # Encontrar anel exterior de 1px
        dil = cv2.dilate(mask, kernel, iterations=1)
        ring = (dil == 1) & (mask == 0)
        if not ring.any():
            break
        # Média dos vizinhos válidos via box blur normalizado
        sum_col = cv2.blur(out.astype(np.float32) * mask[:, :, None], (3, 3))
        sum_wt = cv2.blur(mask.astype(np.float32), (3, 3))
        valid_ring = ring & (sum_wt > 1e-4)
        out[valid_ring] = np.clip(sum_col[valid_ring] / sum_wt[valid_ring, None], 0, 255).astype(np.uint8)
        mask[valid_ring] = 1
    return out


def main():
    manifest_path = sys.argv[1] if len(sys.argv) > 1 else r"T:\Games-reprosit-rio\tools\personagens_video\manifest_nero.json"
    with open(manifest_path, "r", encoding="utf-8") as f:
        m = json.load(f)

    out_dir = m["out_dir"]
    art_dir = m.get("artifact_dir")
    S = int(m.get("atlas_size", 1024))
    cfg = m.get("night_color_correction", {})

    # 1. Carregar base original ampliada (referência estrutural e máscaras UV)
    base_path = os.path.join(out_dir, "base_tex_extracted.png")
    if not os.path.exists(base_path):
        base_path = m["base_texture_fallback"]
    base_pil = Image.open(base_path).convert("RGB").resize((S, S), Image.BICUBIC)
    base_rgb = np.array(base_pil, dtype=np.uint8)
    atlas = np.zeros((S, S, 3), dtype=np.uint8)

    # 2. Carregar fotogramas corrigidos de Nerovideo2 / Nerovideo1
    fr_rosto = cv2.imread(os.path.join(out_dir, "frame_rosto_source.png"))
    fr_34 = cv2.imread(os.path.join(out_dir, "frame_tres_quartos.png"))
    fr_costas = cv2.imread(os.path.join(out_dir, "frame_costas.png"))
    fr_perfil = cv2.imread(os.path.join(out_dir, "frame_perfil.png"))
    assert fr_rosto is not None and fr_34 is not None and fr_costas is not None, "Frames em falta!"

    rosto_rgb = cv2.cvtColor(fr_rosto, cv2.COLOR_BGR2RGB)
    # Medir tom de pele real do Nero na bochecha direita limpa (frame_rosto_source: x=318..338, y=382..406)
    cheek_sample = rosto_rgb[380:406, 316:336]
    skin_rgb = np.median(cheek_sample.reshape(-1, 3), axis=0)
    # Pequena correção natural alinhada exatamente à pele do vídeo (evita laranja/vermelho excessivo)
    skin_rgb = np.clip(skin_rgb * np.array([1.10, 1.09, 1.06]), 0, 255)
    print(f"Measured Nero skin tone RGB: {[round(float(x),1) for x in skin_rgb]}")

    # 3. ILHA 1: CASACO DE CABEDAL PRETO (topo-esquerda: x 0..740, y 0..456)
    #    Amostras reais do cabedal preto das costas e frente de Nerovideo2.mp4
    ch_c, cw_c = fr_costas.shape[:2]
    jacket_back_sample = sample_tileable_patch(fr_costas, int(ch_c * 0.28), int(ch_c * 0.56), int(cw_c * 0.22), int(cw_c * 0.72), 380, 456)
    # Inverter verticalmente porque na ilha UV a barra inferior do casaco fica no TOPO (y=0)!
    jacket_back_sample = np.flipud(jacket_back_sample)

    f34_h, f34_w = fr_34.shape[:2]
    jacket_front_sample = sample_tileable_patch(fr_34, int(f34_h * 0.28), int(f34_h * 0.54), int(f34_w * 0.28), int(f34_w * 0.44), 360, 456)
    jacket_front_sample = np.flipud(jacket_front_sample)

    jacket_full_sample = np.concatenate([jacket_front_sample, jacket_back_sample], axis=1)  # 740 x 456
    base_jacket = base_rgb[0:456, 0:740]
    jacket_out = match_leather_range(
        jacket_full_sample, base_jacket,
        min_luma=int(cfg.get("leather_min_luma", 20)),
        max_luma=min(int(cfg.get("leather_max_luma", 74)), 74),
        fold_strength=0.45,
    )
    atlas[0:456, 0:740] = jacket_out

    # Gola/faixa interna horizontal (x 448..636, y 456..502)
    collar_sample = sample_tileable_patch(fr_costas, int(ch_c * 0.26), int(ch_c * 0.34), int(cw_c * 0.30), int(cw_c * 0.65), 188, 46)
    atlas[456:502, 448:636] = match_leather_range(
        collar_sample, base_rgb[456:502, 448:636], min_luma=20, max_luma=72, fold_strength=0.35
    )

    # 3b. FAIXA DA T-SHIRT BRANCA (abertura central do peito, onde no original é camisola bordô!)
    #     No wireframe UV: x ≈ 132..204, y ≈ 10..448 (atenção: y=0..65 é zona inferior/pele; acima fica a T-shirt!)
    t_h, t_w = fr_rosto.shape[:2]
    tshirt_patch = rosto_rgb[int(t_h * 0.48):int(t_h * 0.56), int(t_w * 0.56):int(t_w * 0.65)]
    if tshirt_patch.size:
        t_med = np.median(tshirt_patch.reshape(-1, 3), axis=0)
        white_base = np.clip(np.array([224, 224, 222]) * 0.7 + t_med * 0.3, 195, 240)
    else:
        white_base = np.array([222, 222, 220], dtype=np.float32)
    # Detetar a ilha exata da camisa bordô original (zero vazamento para o cabedal preto!)
    # e desenhar gola redonda limpa entre a T-shirt branca e a pele do pescoço.
    chest_roi = base_rgb[0:460, 118:220].astype(np.float32)
    cr, cg, cb = chest_roi[:, :, 0], chest_roi[:, :, 1], chest_roi[:, :, 2]
    xs_rel = np.arange(118, 220)[None, :]
    ys_rel = np.arange(0, 460)[:, None]
    # Faixa triangular exata no wireframe UV: mais estreita em cima (barra) e limpa até ao decote (y≈408)
    half_w = 8.0 + (ys_rel / 460.0) * 28.0
    in_strip = np.abs(xs_rel - 166.0) <= half_w
    # Máscara base estrita da camisola bordô (exclui quaisquer pontinhos nas lapelas!)
    burgundy_raw = in_strip & (cr > cg * 1.15) & (cr > cb * 1.15)
    # Preencher só o interior da faixa central (sem furos) e erodir 1px nas bordas
    burgundy_clean = cv2.morphologyEx(burgundy_raw.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)) > 0
    burgundy_clean = burgundy_clean & in_strip & (ys_rel <= 448)
    # Sombra suave vertical de algodão branco
    t_luma = 0.299 * cr + 0.587 * cg + 0.114 * cb
    t_med_l = max(float(np.median(t_luma[burgundy_clean])) if burgundy_clean.any() else 60.0, 20.0)
    t_rel = np.clip((t_luma / t_med_l - 1.0) * 0.18 + 1.0, 0.88, 1.05)
    tshirt_col = np.clip(white_base[None, None, :] * t_rel[:, :, None], 192, 240).astype(np.uint8)
    sub_out = atlas[0:460, 118:220]
    sub_out[burgundy_clean] = tshirt_col[burgundy_clean]
    # Curva geométrica limpa de gola redonda (pele acima de y=408 em arco suave!)
    neck_dx = (xs_rel - 168.0) / 30.0
    collar_curve_y = 408.0 + 18.0 * np.clip(neck_dx * neck_dx, 0.0, 1.0)
    neck_arc = burgundy_clean & (ys_rel > collar_curve_y)
    # Pequena orla sombreada (gola da T-shirt, 4px)
    collar_rib = burgundy_clean & (ys_rel > collar_curve_y - 5.0) & (ys_rel <= collar_curve_y)
    sub_out[collar_rib] = np.clip(sub_out[collar_rib].astype(np.float32) * 0.84, 0, 255).astype(np.uint8)
    if neck_arc.any():
        # Pele lisa e limpa no pescoço/decote (sem manchas castanhas serrilhadas!)
        neck_smooth = np.clip(skin_rgb[None, None, :] * np.array([0.96, 0.94, 0.93])[None, None, :], 0, 255).astype(np.uint8)
        sub_out[neck_arc] = neck_smooth

    # Também limpar eventual vestígio de camisola bordô na borda da ilha do pescoço (y 830..900, x 680..910 — não confundir com boné)

    # 4. ILHA 2: CALÇAS PRETAS LARGAS (topo-direita: x 740..1024, y 0..456)
    pants_sample = sample_tileable_patch(fr_34, int(f34_h * 0.60), int(f34_h * 0.84), int(f34_w * 0.34), int(f34_w * 0.56), 284, 456)
    pants_sample = np.flipud(pants_sample)
    atlas[0:456, 740:1024] = match_leather_range(
        pants_sample, base_rgb[0:456, 740:1024],
        min_luma=int(cfg.get("pants_min_luma", 18)),
        max_luma=int(cfg.get("pants_max_luma", 58)),
        fold_strength=0.48,
    )

    # 5. ILHA 3: MÃOS (meio-esquerda: x 0..256, y 458..790) — começa APÓS a borda do casaco (y=456)
    #    para zero sangramento cor-de-pele nos ombros/costuras do casaco!
    hands_base = base_rgb[458:790, 0:256]
    hands_out = transfer_skin_tone(hands_base, skin_rgb, preserve_detail=0.72)
    palm_tint = np.clip(skin_rgb * np.array([1.14, 1.04, 1.00]), 0, 255)
    palm_out = transfer_skin_tone(hands_base[150:, :], palm_tint, preserve_detail=0.78)
    hands_out[150:, :] = (hands_out[150:, :].astype(np.float32) * 0.30 + palm_out.astype(np.float32) * 0.70).astype(np.uint8)
    atlas[458:790, 0:256] = hands_out
    # Garantir também que qualquer píxel da borda inferior do casaco (y 440..458, x 0..256) é cabedal preto se pertencer ao casaco
    _, _, _, _uv_h, _idx_h, _ = load_glb_mesh(m["base_glb"])
    _hand_tri_mask = np.zeros((S, S), dtype=np.uint8)
    for _tri in _idx_h:
        if _uv_h[_tri, 0].max() < 0.26 and _uv_h[_tri, 1].min() > 0.435 and _uv_h[_tri, 1].max() < 0.79:
            _pts = np.array([[_uv_h[i, 0] * (S - 1), _uv_h[i, 1] * (S - 1)] for i in _tri], dtype=np.int32)
            cv2.fillConvexPoly(_hand_tri_mask, _pts, 255)
    # Restaurar preto nas bordas do casaco entre y=440 e y=462 que não pertençam aos triângulos da mão
    _strip = atlas[440:462, 0:256]
    _not_hand = _hand_tri_mask[440:462, 0:256] == 0
    _strip[_not_hand] = np.array([34, 35, 38], dtype=np.uint8)

    # 6. ILHA 4: BOTAS / TÉNIS PRETOS (centro: x 256..512, y 488..756)
    shoe_base = base_rgb[488:756, 256:512].astype(np.float32)
    shoe_l = 0.299 * shoe_base[:, :, 0] + 0.587 * shoe_base[:, :, 1] + 0.114 * shoe_base[:, :, 2]
    # Manter atacadores e costuras visíveis, mas transformar o branco/creme em couro/borracha preta!
    shoe_norm = np.clip((shoe_l - 25.0) / 210.0, 0.0, 1.0)
    shoe_dark = 18.0 + shoe_norm * 54.0
    atlas[488:756, 256:512] = np.clip(
        shoe_dark[:, :, None] * np.array([0.97, 0.97, 1.00])[None, None, :], 0, 255
    ).astype(np.uint8)

    # 7. ILHA 5: MANGAS DE CABEDAL PRETO (baixo-esquerda: x 0..552, y 742..1024)
    sleeve_sample = sample_tileable_patch(fr_costas, int(ch_c * 0.32), int(ch_c * 0.62), int(cw_c * 0.18), int(cw_c * 0.38), 552, 282)
    sleeve_sample = np.rot90(sleeve_sample, k=1)
    sleeve_sample = cv2.resize(sleeve_sample, (552, 282), interpolation=cv2.INTER_CUBIC)
    atlas[742:1024, 0:552] = match_leather_range(
        sleeve_sample, base_rgb[742:1024, 0:552],
        min_luma=int(cfg.get("leather_min_luma", 20)),
        max_luma=int(cfg.get("leather_max_luma", 88)),
        fold_strength=0.46,
    )

    # 8. BOLSO DO CABEDAL (baixo-centro-direita: x 552..690, y 810..1000)
    pocket_sample = sample_tileable_patch(fr_34, int(f34_h * 0.42), int(f34_h * 0.56), int(f34_w * 0.24), int(f34_w * 0.34), 138, 190)
    atlas[810:1000, 552:690] = match_leather_range(
        pocket_sample, base_rgb[810:1000, 552:690], min_luma=20, max_luma=82, fold_strength=0.45
    )

    # 9. ILHA 6: ROSTO REAL DO NERO (warp Delaunay direto para Emmet_Skin!) + PESCOÇO + ORELHA + OLHO + DENTES
    #    Primeiro preencher toda a ilha de rosto/pescoço com tom de pele base harmonizado do Nero
    face_roi_base = base_rgb[500:910, 512:1024]
    atlas[500:910, 512:1024] = transfer_skin_tone(face_roi_base, skin_rgb, preserve_detail=0.58)

    #    Warp exato da METADE DIREITA limpa do rosto do Nero (de frame_rosto_source.png)
    #    Nota: em frame_rosto_source.png (576x1024), a linha central da face está em x≈364;
    #    a testa fica em y≈318, o olho em y≈369, nariz em y≈396, boca em y≈414, queixo em y≈450.
    #    No UV Emmet_Skin (1024x1024): linha central da face em x=1022, TESTA em y=882 (EM BAIXO!),
    #    SOBRANCELHA em y=824, OLHO em y=792, NARIZ em y=746, LÁBIOS em y=684, QUEIXO em y=612 (EM CIMA!)!
    #    Preenchimento de 21 pares de pontos (src -> dst):
    src_pts = [
        # Linha central da cara (vertical no vídeo) -> aresta direita do UV (x=1022)
        (364, 314),  # topo testa
        (364, 344),  # meio testa
        (364, 360),  # entre sobrancelhas
        (364, 376),  # ponte nariz
        (366, 396),  # ponta nariz
        (364, 405),  # filtro nasal (acima lábio)
        (364, 415),  # centro lábios
        (364, 429),  # dobra queixo
        (362, 449),  # ponta queixo
        # Sobrancelha & olho (lado direito do Nero = esquerda na foto!)
        (352, 355),  # sobrancelha interior
        (336, 354),  # sobrancelha arco
        (318, 357),  # sobrancelha exterior
        (350, 370),  # canto interior olho
        (337, 369),  # pupila / centro olho
        (325, 369),  # canto exterior olho
        # Asa nariz / bochecha / boca
        (349, 394),  # asa nariz
        (338, 414),  # canto boca
        (320, 394),  # maçã do rosto / bochecha
        (308, 366),  # têmpora
        (315, 425),  # mandíbula
        (334, 445),  # lateral queixo / cavanhaque
        # Extensão limpa até o pescoço/borda da ilha
        (305, 330),  # lado testa
        (312, 456),  # pescoço superior
        (326, 476),  # pescoço baixo
        (356, 478),  # centro pescoço baixo
        (300, 396),  # frente orelha
    ]
    dst_pts = [
        # Linha central no UV (x=1022, de baixo=testa para cima=queixo!) — subida ~14..18px para encaixar sob a pálpebra
        (1022, 900),  # topo testa
        (1022, 866),  # meio testa
        (1022, 842),  # entre sobrancelhas
        (1022, 810),  # ponte nariz
        (1022, 758),  # ponta nariz
        (1022, 728),  # filtro nasal
        (1022, 696),  # centro lábios
        (1022, 656),  # dobra queixo
        (1022, 608),  # ponta queixo
        # Sobrancelha & olho estreitados e alinhados exatamente à cavidade ocular 3D
        (978, 842),   # sobrancelha interior
        (928, 846),   # sobrancelha arco
        (880, 840),   # sobrancelha exterior
        (976, 806),   # canto interior olho
        (932, 806),   # pupila / centro olho
        (890, 804),   # canto exterior olho
        # Asa nariz / bochecha / boca estreitados para proporções esguias do Nero
        (968, 754),   # asa nariz
        (948, 694),   # canto boca
        (878, 754),   # maçã do rosto / bochecha
        (816, 812),   # têmpora
        (824, 652),   # mandíbula
        (912, 608),   # lateral queixo / cavanhaque
        # Extensão testa/pescoço (baixa até y=540..570 para eliminar o cavanhaque antigo!)
        (792, 872),   # lado testa
        (736, 570),   # pescoço superior
        (686, 652),   # pescoço baixo
        (770, 540),   # centro pescoço baixo
        (774, 742),   # frente orelha
    ]

    # Uniformizar luminosidade local (CLAHE suave no canal L em LAB) + igualar média de bochecha ao skin_rgb
    # para remover sombras noturnas escuras na parte inferior da cara preservando olhos/sobrancelhas/barba!
    lab = cv2.cvtColor(rosto_rgb, cv2.COLOR_RGB2LAB)
    clahe = cv2.createCLAHE(clipLimit=1.4, tileGridSize=(6, 6))
    lab[:, :, 0] = clahe.apply(lab[:, :, 0])
    rosto_bal = cv2.cvtColor(lab, cv2.COLOR_LAB2RGB).astype(np.float32)
    cheek_bal = np.median(rosto_bal[380:406, 316:336].reshape(-1, 3), axis=0)
    rosto_gain = np.clip(skin_rgb / np.maximum(cheek_bal, 25.0), 0.85, 1.30)
    src_face_boost = np.clip(rosto_bal * rosto_gain[None, None, :] + 3.0, 0, 255).astype(np.uint8)
    # Leve aumento de nitidez (unsharp mask muito sutil)
    blur = cv2.GaussianBlur(src_face_boost, (0, 0), 1.3)
    src_face_boost = cv2.addWeighted(src_face_boost, 1.24, blur, -0.24, 0)

    warped_face, face_mask = warp_face_piecewise(src_face_boost, src_pts, dst_pts, S, S)
    # Feather suave na borda da projeção para fundir sem costura com o pescoço/laterais
    f_alpha = cv2.GaussianBlur(face_mask.astype(np.float32) / 255.0, (21, 21), 7.0)
    core_mask = cv2.erode(face_mask, np.ones((19, 19), np.uint8)) > 0
    f_alpha[core_mask] = 1.0
    # Preservar dentes (x < 768, y < 555), olho interno e orelha — permitir queixo/pescoço até y=515!
    f_alpha[:, :752] = 0.0
    f_alpha[:515, :] = 0.0
    f_alpha[:558, :772] = 0.0
    atlas = (
        atlas.astype(np.float32) * (1.0 - f_alpha[:, :, None])
        + warped_face.astype(np.float32) * f_alpha[:, :, None]
    ).astype(np.uint8)

    # Garantir limpeza suave sob o queixo/mandíbula (onde transparecia a sombra do cavanhaque antigo)
    chin_y0, chin_y1 = 550, 628
    chin_x0, chin_x1 = 760, 1024
    chin_patch = atlas[chin_y0:chin_y1, chin_x0:chin_x1].astype(np.float32)
    ch_lum = 0.299 * chin_patch[:, :, 0] + 0.587 * chin_patch[:, :, 1] + 0.114 * chin_patch[:, :, 2]
    # Apenas suavizar manchas excessivamente escuras fora da barba central estreita do Nero (x < 945 ou y < 582)
    _yy_c, _xx_c = np.mgrid[chin_y0:chin_y1, chin_x0:chin_x1]
    clean_zone = ((_xx_c < 948) | (_yy_c < 582)) & (ch_lum < 95.0)
    if clean_zone.any():
        target_ch = np.clip(skin_rgb[None, None, :] * np.array([0.86, 0.85, 0.85])[None, None, :], 0, 255)
        w_c = np.clip((95.0 - ch_lum) / 50.0, 0.0, 1.0) * 0.72
        w_c[~clean_zone] = 0.0
        atlas[chin_y0:chin_y1, chin_x0:chin_x1] = np.clip(
            chin_patch * (1.0 - w_c[:, :, None]) + target_ch * w_c[:, :, None], 0, 255
        ).astype(np.uint8)

    # Barba/pescoço lateral: remover grisalho residual da textura original com pele limpa + sombra de barba escura natural
    neck_clean_y0, neck_clean_y1 = 640, 800
    neck_clean_x0, neck_clean_x1 = 512, 745
    neck_side_base = base_rgb[neck_clean_y0:neck_clean_y1, neck_clean_x0:neck_clean_x1].astype(np.float32)
    ns_lum = 0.299 * neck_side_base[:, :, 0] + 0.587 * neck_side_base[:, :, 1] + 0.114 * neck_side_base[:, :, 2]
    # Escurecer suavemente só a borda esquerda/traseira do pescoço (onde entram as rastas)
    hair_dark = np.array([26, 22, 21], dtype=np.float32)
    x_grad = np.clip((145.0 - np.arange(neck_clean_x1 - neck_clean_x0)[None, :]) / 120.0, 0.0, 1.0)
    hair_edge = np.clip((92.0 - ns_lum) / 68.0, 0.0, 1.0) * x_grad * 0.65
    # Suavizar o grão áspero da barba grisalha original no pescoço
    smooth_skin = cv2.GaussianBlur(atlas[neck_clean_y0:neck_clean_y1, neck_clean_x0:neck_clean_x1], (15, 15), 5.0).astype(np.float32)
    skin_blend = 0.62
    neck_mixed = atlas[neck_clean_y0:neck_clean_y1, neck_clean_x0:neck_clean_x1].astype(np.float32) * (1.0 - skin_blend) + smooth_skin * skin_blend
    atlas[neck_clean_y0:neck_clean_y1, neck_clean_x0:neck_clean_x1] = np.clip(
        neck_mixed * (1.0 - hair_edge[:, :, None]) + hair_dark[None, None, :] * hair_edge[:, :, None],
        0, 255
    ).astype(np.uint8)

    # 9b. ORELHA COM BRINCO (x 512..598, y 512..648) — realçada a partir da orelha real do Nero!
    ear_crop = src_face_boost[362:408, 282:312]
    if ear_crop.size:
        ear_rs = cv2.resize(ear_crop, (86, 136), interpolation=cv2.INTER_CUBIC)
        ear_base = atlas[512:648, 512:598]
        # Misturar estrutura anatómica da orelha com o brinco brilhante do Nero
        atlas[512:648, 512:598] = np.clip(
            ear_base.astype(np.float32) * 0.35 + ear_rs.astype(np.float32) * 0.65,
            0, 255
        ).astype(np.uint8)

    # 9c. DENTES (x 608..768, y 500..550) — preservar dentes naturais limpos!
    atlas[500:550, 608:768] = base_rgb[500:550, 608:768]

    # 9d. OLHO INTERNO / ÍRIS (x 598..680, y 558..636) — íris castanho-escura real do Nero
    eye_base = base_rgb[558:636, 598:680].astype(np.float32)
    ey_h, ey_w = eye_base.shape[:2]
    yy, xx = np.mgrid[0:ey_h, 0:ey_w]
    dist_pupil = np.hypot(xx - ey_w * 0.48, yy - ey_h * 0.48)
    iris = (dist_pupil < 22) & (dist_pupil >= 9)
    pupil = dist_pupil < 9
    eye_out = eye_base.copy()
    eye_out[iris] = np.array([58, 36, 24], dtype=np.float32)
    eye_out[pupil] = np.array([12, 10, 10], dtype=np.float32)
    atlas[558:636, 598:680] = np.clip(eye_out, 0, 255).astype(np.uint8)

    # 10. BOLSO DO CABEDAL (OBRIGATORIAMENTE APÓS a ilha do rosto/pescoço para não ficar cor de pele!)
    #     No wireframe UV: x 552..690, y 805..1012
    pocket_sample = sample_tileable_patch(fr_34, int(f34_h * 0.42), int(f34_h * 0.56), int(f34_w * 0.24), int(f34_w * 0.34), 138, 207)
    atlas[805:1012, 552:690] = match_leather_range(
        pocket_sample, base_rgb[805:1012, 552:690], min_luma=20, max_luma=80, fold_strength=0.45
    )

    # 10b. ILHA 7: ANTIGO BONÉ VERMELHO (canto baixo-direita: x 682..948, y 840..1024)
    #     Substituir 100% por textura escura de raiz de cabelo/trança (zero vermelho!)
    cap_zone_mask = np.zeros((S, S), dtype=bool)
    br_r = base_rgb[:, :, 0].astype(np.float32)
    br_g = base_rgb[:, :, 1].astype(np.float32)
    br_b = base_rgb[:, :, 2].astype(np.float32)
    cap_red = (br_r > 48) & (br_r > br_g * 1.35) & (br_r > br_b * 1.35)
    cap_red[:820, :] = False
    cap_red[:, :670] = False
    cap_zone_mask = cv2.dilate(cap_red.astype(np.uint8), np.ones((19, 19), np.uint8)) > 0
    cap_zone_mask[:832, :] = False
    cap_zone_mask[:, :675] = False
    # Gerar textura orgânica entrançada escura (rastas / couro cabeludo)
    rng = np.random.default_rng(42)
    noise = rng.normal(0, 5.5, (S, S, 1)).astype(np.float32)
    stripes = (np.sin(np.arange(S)[None, :] * 0.45) * 3.5 + np.sin(np.arange(S)[:, None] * 0.12) * 2.5)[:, :, None]
    dread_tex = np.clip(np.array([24, 21, 22], dtype=np.float32)[None, None, :] + noise + stripes, 12, 42).astype(np.uint8)
    atlas[cap_zone_mask] = dread_tex[cap_zone_mask]

    # 11. DILATAÇÃO UV (padding 14 px) — zero linhas pretas nos mipmaps WebGL!
    uv_mask = build_uv_occupancy_mask(m["base_glb"], S)
    # Garantir que as ilhas desenhadas também contam
    valid_mask = (uv_mask > 0).astype(np.uint8) * 255
    atlas_padded = dilate_uv_padding(atlas, valid_mask, pad_px=14)

    # 12. Guardar PNG (sem perdas, para Blender) e JPG (leve, para WebGL)
    png_path = os.path.join(out_dir, "nero_real_1024.png")
    jpg_path = os.path.join(out_dir, "nero_real_1024.jpg")
    Image.fromarray(atlas_padded).save(png_path)
    q = int(m.get("jpeg_quality", 88))
    Image.fromarray(atlas_padded).save(jpg_path, quality=q, optimize=True)
    jpg_kb = os.path.getsize(jpg_path) / 1024.0
    print(f"Saved atlas PNG: {png_path}")
    print(f"Saved atlas JPG: {jpg_path} ({jpg_kb:.1f} KB, q={q})")

    # Guardar também imagem comparativa lado-a-lado do warp facial para debug rápido
    dbg_face = Image.fromarray(atlas_padded[500:910, 512:1024])
    dbg_face.save(os.path.join(out_dir, "debug_nero_face_island.png"))

    if art_dir and os.path.isdir(art_dir):
        shutil.copy2(jpg_path, os.path.join(art_dir, "nero_real_1024.jpg"))


if __name__ == "__main__":
    main()
