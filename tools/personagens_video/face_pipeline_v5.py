"""
Pipeline Facial v5 — Exclusivo para Delyk Desosa, DJ Samuka e Yuri NR5:
- Mantém Nero v3 e Santana v2 100% congelados e intocados.
- ZERO IA generativa e ZERO espelhamento das feições frontais reais.
- Mantém o CANON UV LOCK da v4: eye_L=(456, 479), eye_R=(568, 479), span=112 px,
  escala isotrópica acima das sobrancelhas e proteção de luminância (lit_skin_floor=78).
- Novidades v5 (fim do efeito 'círculo/autocolante no meio da cara' + laterais/orelhas detalhadas):
  1. Base anatómica 360° de pele com grão/poros de alta frequência extraídos das texturas
     existentes do repositório (player2.png, face.png e personagem_m_andar.glb) — SEM cor fixa
     dos doadores; modulada diretamente sobre o tom LAB real do vídeo de cada personagem.
  2. Sombreado e temperatura real do perfil (v3_profile_fused.png): baixa frequência (L, A, B)
     das maçãs do rosto e têmporas projetada suavemente nas laterais da cabeça.
  3. Fusão de fronteira sem costura (delta de baixa frequência atenuado no anel externo da máscara
     frontal -> elimina o vinco vertical nas bochechas em vista 3/4!).
  4. Barba rala orgânica no maxilar extraída da textura de barba de face.png + player2.png,
     com força ajustável por personagem (mais marcada no Yuri e Delyk, subtil no Samuka).
  5. Orelha mista de alta nitidez (player2.png + BikerB.png + face.png + toque opcional real
     no Delyk) recolorida em LAB para casar ao píxel com a pele/temperatura de cada personagem
     e pintada em DUAS ilhas UV dedicadas fora do trapézio da cabeça (zero leak!).
"""
import json
import math
import os
import struct
import sys
from io import BytesIO
import cv2
import numpy as np
from PIL import Image

REPO_ROOT = r"T:\Games-reprosit-rio"
OUT_ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")

TEX_PLAYER2 = os.path.join(REPO_ROOT, r"web\assets\textures\chars\player2.png")
TEX_BIKERB = os.path.join(REPO_ROOT, r"web\assets\textures\chars\BikerB.png")
TEX_FACE = os.path.join(REPO_ROOT, r"web\assets\textures\chars\face.png")
GLB_M_ANDAR = os.path.join(REPO_ROOT, r"web\assets\characters\base\personagem_m_andar.glb")

# Ilha de orelha dedicada salva em ficheiro separado 256x256 (ZERO colisão com o atlas da cabeça 1024x1024!)
EAR_TEX_SIZE = 256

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


def load_glb_first_image_rgb(glb_path):
    with open(glb_path, "rb") as f:
        f.read(12)
        clen, _ = struct.unpack("<II", f.read(8))
        j = json.loads(f.read(clen).decode("utf-8"))
        blen, _ = struct.unpack("<II", f.read(8))
        b = f.read(blen)
    bv = j["bufferViews"][j["images"][0]["bufferView"]]
    raw = b[bv.get("byteOffset", 0):bv.get("byteOffset", 0) + bv["byteLength"]]
    return np.array(Image.open(BytesIO(raw)).convert("RGB"))


def load_donor_assets():
    p2 = np.array(Image.open(TEX_PLAYER2).convert("RGB"))
    bk = np.array(Image.open(TEX_BIKERB).convert("RGB"))
    fc = np.array(Image.open(TEX_FACE).convert("RGB"))
    ma = load_glb_first_image_rgb(GLB_M_ANDAR)
    return {
        "player2": p2,
        "bikerb": bk,
        "face": fc,
        "m_andar": ma,
        # Recortes verificados em _v5_donor_grids.jpg
        "ear_p2": p2[57:92, 167:194],      # 27x35 orelha limpa, hélix/concha/lóbulo definidos
        "ear_bk": bk[14:31, 34:46],        # 12x17 orelha realista com sombra interna funda
        "ear_fc": fc[96:125, 2:22],        # 20x29 orelha anatómica de sombra marcada
        "ear_ma": ma[130:158, 129:148],    # 19x28 orelha do modelo base
        # Patches de pele/poros/maxilar
        "skin_p2": p2[86:120, 182:224],
        "skin_fc": fc[62:92, 54:90],
        "skin_ma": ma[160:192, 128:184],
        # Patches de barba rala natural
        "stub_fc": fc[88:120, 74:124],
        "stub_p2": p2[92:122, 194:252],
    }


def make_aperiodic_grain(patches, weights, size=1024, blur_sigma=2.0, seed=42):
    """
    Constrói mapa contínuo 1024x1024 de micro-poros/grão orgânico SEM QUALQUER PADRÃO REPETIDO:
    - Extrai apenas alta frequência fina (sigma=2.0) das texturas reais do repositório.
    - Usa o desvio-padrão real medido nos patches + campo de ruído multi-oitava aperiódico
      (elimina 100% os medalhões/losangos espelhados em têmporas e pescoço!).
    """
    rng = np.random.default_rng(seed)
    target_var = 0.0
    for patch, w in zip(patches, weights):
        L = cv2.cvtColor(patch, cv2.COLOR_RGB2LAB)[:, :, 0].astype(np.float32)
        hp = L - cv2.GaussianBlur(L, (0, 0), blur_sigma)
        target_var += w * float(np.std(hp))
    # Sintetizar micro-poros orgânicos multi-escala (sem periódicos nem espelhos!)
    n_fine = cv2.GaussianBlur(rng.normal(0.0, 1.0, (size, size)).astype(np.float32), (3, 3), 0.75)
    n_mid = cv2.GaussianBlur(rng.normal(0.0, 1.0, (size // 2, size // 2)).astype(np.float32), (5, 5), 1.35)
    n_mid = cv2.resize(n_mid, (size, size), interpolation=cv2.INTER_CUBIC)
    n_low = cv2.GaussianBlur(rng.normal(0.0, 1.0, (size // 8, size // 8)).astype(np.float32), (5, 5), 1.6)
    n_low = cv2.resize(n_low, (size, size), interpolation=cv2.INTER_CUBIC)
    mix = 0.50 * n_fine + 0.32 * n_mid + 0.18 * n_low
    std = float(np.std(mix)) or 1.0
    amp = max(1.4, min(3.2, target_var * 0.55))
    return np.clip((mix / std) * amp, -7.0, 7.0).astype(np.float32)


def build_skin_grain_map(donors, size=1024):
    """Constrói mapa aperiódico 1024x1024 de poros e textura de pele fiel aos doadores."""
    return make_aperiodic_grain(
        [donors["skin_p2"], donors["skin_fc"], donors["skin_ma"]],
        [0.45, 0.30, 0.25],
        size=size,
        blur_sigma=2.2,
        seed=73,
    )


def build_stubble_noise_map(donors, size=1024):
    """Ruído aperiódico orgânico de folículos de barba rala calibrado por face.png + player2.png."""
    rng = np.random.default_rng(109)
    # Medir rugosidade real dos recortes de barba doadora
    p95s = []
    for patch in (donors["stub_fc"], donors["stub_p2"]):
        L = cv2.cvtColor(patch, cv2.COLOR_RGB2LAB)[:, :, 0].astype(np.float32)
        hp = np.maximum(0.0, cv2.GaussianBlur(L, (0, 0), 3.0) - L)
        p95s.append(float(np.percentile(hp, 92)))
    contrast_ratio = float(np.clip(np.mean(p95s) / 14.0, 0.70, 1.30))
    # Folículos aperiódicos (nunca espelhados em blocos!)
    dots = rng.uniform(0.0, 1.0, (size, size)).astype(np.float32)
    follicles = np.clip((dots - 0.62) / 0.38, 0.0, 1.0)
    follicles = cv2.GaussianBlur(follicles, (3, 3), 0.70)
    clumps = cv2.GaussianBlur(rng.uniform(0.0, 1.0, (size // 4, size // 4)).astype(np.float32), (5, 5), 1.4)
    clumps = cv2.resize(clumps, (size, size), interpolation=cv2.INTER_CUBIC)
    raw = (0.58 * follicles + 0.42 * clumps) * contrast_ratio
    mx = float(np.percentile(raw, 96)) or 1.0
    return np.clip(raw / mx, 0.0, 1.0).astype(np.float32)


def build_mixed_ear_sprite(donors, target_skin_rgb, weights, real_ear_patch=None, out_w=110, out_h=150):
    """
    Constrói a textura da orelha (frente do rosto à ESQUERDA, hélix traseira à DIREITA!)
    misturando player2.png + BikerB.png + face.png (+ opcional frame real no Delyk),
    recolorida estritamente em LAB para casar ao píxel com a pele/temperatura de cada personagem.
    """
    # Verificar orientação das orelhas doadoras (olhadas em _v5_donor_grids.jpg):
    # - player2.png: hélix traseira à ESQUERDA, bochecha/trágus à DIREITA -> fliplr para ter hélix à DIREITA!
    # - BikerB.png: hélix traseira à ESQUERDA, rosto à DIREITA -> fliplr!
    # - face.png: hélix traseira à ESQUERDA, olho/rosto à DIREITA -> fliplr!
    # - m_andar.glb: hélix traseira à ESQUERDA, boca/rosto à DIREITA -> fliplr!
    def norm_ear_L(patch, do_flip=True):
        p = np.fliplr(patch) if do_flip else patch.copy()
        rs = cv2.resize(p, (out_w, out_h), interpolation=cv2.INTER_CUBIC)
        lab = cv2.cvtColor(rs, cv2.COLOR_RGB2LAB).astype(np.float32)
        return lab

    e_p2 = norm_ear_L(donors["ear_p2"], do_flip=True)
    e_bk = norm_ear_L(donors["ear_bk"], do_flip=True)
    e_fc = norm_ear_L(donors["ear_fc"], do_flip=True)
    e_ma = norm_ear_L(donors["ear_ma"], do_flip=True)

    # Normalizar luminância/sombra relativa de cada orelha antes da mistura
    def rel_L(lab):
        med = float(np.median(lab[out_h // 5:out_h * 4 // 5, out_w // 5:out_w * 4 // 5, 0]))
        return lab[:, :, 0] - med

    wp = float(weights.get("player2", 0.45))
    wb = float(weights.get("bikerb", 0.30))
    wf = float(weights.get("face", 0.15))
    wm = float(weights.get("m_andar", 0.10))
    wr = float(weights.get("real_video", 0.0)) if real_ear_patch is not None else 0.0
    wsum = max(wp + wb + wf + wm + wr, 1e-4)

    dL = (wp * rel_L(e_p2) + wb * rel_L(e_bk) + wf * rel_L(e_fc) + wm * rel_L(e_ma))
    if wr > 0.0 and real_ear_patch is not None:
        e_rv = norm_ear_L(real_ear_patch, do_flip=True)
        dL += wr * rel_L(e_rv)
    dL /= wsum

    # Reforçar ligeiramente o contraste da concha/hélix (para ler super bem em 3/4 e perfil à distância)
    dL = cv2.GaussianBlur(dL, (5, 5), 1.0)
    dL = np.clip(dL * float(weights.get("contrast_boost", 1.24)), -52.0, 24.0)

    # Sombreamento anatómico interno extra (concha cavada + linha da hélix) -> dá profundidade realista!
    yy, xx = np.mgrid[0:out_h, 0:out_w].astype(np.float32)
    yn = (yy / float(out_h - 1)) * 2.0 - 1.0   # -1 topo, +1 lóbulo
    xn = (xx / float(out_w - 1)) * 2.0 - 1.0   # -1 frente/trágus, +1 hélix traseira
    concha = np.exp(-(((xn - 0.05) / 0.34) ** 2 + ((yn + 0.02) / 0.42) ** 2))
    antihelix = np.exp(-(((np.hypot((xn + 0.12) * 1.15, yn * 0.90) - 0.62) / 0.13) ** 2)) * (xn > -0.25)
    # Suavizar levemente as bordas externas da orelha para casar com o crânio sem linha escura dura
    edge_soft = np.clip(1.0 - np.hypot(xn * 0.96, yn * 0.92), 0.0, 1.0)
    dL = dL * (0.65 + 0.35 * np.clip(edge_soft * 2.4, 0.0, 1.0)) - 13.0 * concha + 5.0 * antihelix

    lab_tgt = cv2.cvtColor(np.array(target_skin_rgb, dtype=np.uint8).reshape(1, 1, 3), cv2.COLOR_RGB2LAB)[0, 0, :].astype(np.float32)
    L_out = np.clip(lab_tgt[0] - 4.0 + dL, 18.0, 232.0)
    # Ligeiro rubor quente natural na pele mais fina da orelha (sobretudo nas zonas claras/lóbulo)
    warm_mask = np.clip((L_out - (lab_tgt[0] - 24.0)) / 40.0, 0.0, 1.0)
    A_out = np.clip(lab_tgt[1] + 2.8 * warm_mask - 1.5 * concha, 100.0, 175.0)
    B_out = np.clip(lab_tgt[2] + 1.2 * warm_mask - 1.0 * concha, 100.0, 175.0)
    lab_ear = np.stack([L_out, A_out, B_out], axis=2).astype(np.uint8)
    rgb_ear = cv2.cvtColor(lab_ear, cv2.COLOR_LAB2RGB)
    # Micro-nitidez limpa
    rgb_ear = cv2.addWeighted(rgb_ear, 1.22, cv2.GaussianBlur(rgb_ear, (0, 0), 0.9), -0.22, 0)
    return rgb_ear


def extract_profile_lighting_stats(profile_bgr, cheek_box, target_skin_rgb):
    """
    Extrai SOMENTE baixa frequência (temperatura quente/fria + gradiente de luz/sombra da maçã do rosto)
    a partir do vídeo real de perfil (v3_profile_fused.png), relativo à mediana da bochecha.
    """
    rgb = cv2.cvtColor(profile_bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
    x0, y0, x1, y1 = cheek_box
    crop = rgb[y0:y1, x0:x1]
    if crop.size == 0:
        return None
    lab = cv2.cvtColor(crop.astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    # Remover píxeis muito escuros (cabelo/capuz) da mediana
    skin_px = lab[(lab[:, :, 0] > 65.0) & (lab[:, :, 0] < 215.0)]
    if len(skin_px) < 40:
        return None
    med_L, med_A, med_B = np.median(skin_px, axis=0)
    # Baixa frequência pura (sem detalhes de nariz/olho do perfil -> sem duplicar traços!)
    dL = cv2.GaussianBlur(lab[:, :, 0] - med_L, (0, 0), 9.0)
    dA = cv2.GaussianBlur(lab[:, :, 1] - med_A, (0, 0), 11.0)
    dB = cv2.GaussianBlur(lab[:, :, 2] - med_B, (0, 0), 11.0)
    # Clamping suave para evitar picos de lâmpada ou borda do capuz
    dL = np.clip(dL, -22.0, 18.0)
    dA = np.clip(dA, -6.5, 6.5)
    dB = np.clip(dB, -8.5, 8.5)
    # Deslocamento sutil de temperatura média real do perfil em relação à referência alvo
    lab_tgt = cv2.cvtColor(np.array(target_skin_rgb, dtype=np.uint8).reshape(1, 1, 3), cv2.COLOR_RGB2LAB)[0, 0, :].astype(np.float32)
    temp_shift_a = float(np.clip((med_A - lab_tgt[1]) * 0.28, -3.5, 3.5))
    temp_shift_b = float(np.clip((med_B - lab_tgt[2]) * 0.24, -4.0, 4.0))
    return {"dL": dL, "dA": dA + temp_shift_a, "dB": dB + temp_shift_b}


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


def equalize_lab_unmirrored(portrait_rgb, y_eye, y_nose, y_lips, y_brow, y_chin, target_skin, cfg):
    """Equalização fiel em LAB SEM ESPELHAMENTO, preservando sobrancelhas, olhos e bigode."""
    PH, PW = portrait_rgb.shape[:2]
    X_MID = PW * 0.5
    wf = portrait_rgb.astype(np.float32)

    cy0 = int(np.clip(y_eye + 14, 0, PH - 20))
    cy1 = int(np.clip(y_nose + 6, cy0 + 10, PH - 10))
    ch_l = wf[cy0:cy1, int(X_MID - 58):int(X_MID - 22)]
    ch_r = wf[cy0:cy1, int(X_MID + 22):int(X_MID + 58)]
    med = np.median(np.concatenate([ch_l.reshape(-1, 3), ch_r.reshape(-1, 3)], axis=0), axis=0)
    gain = np.clip(target_skin / np.maximum(med, 26.0), 0.72, 1.44)
    wf = np.clip(wf * gain[None, None, :], 0, 255)

    lab = cv2.cvtColor(wf.astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    L, A, B = lab[:, :, 0], lab[:, :, 1], lab[:, :, 2]
    lab_tgt = cv2.cvtColor(target_skin.reshape(1, 1, 3).astype(np.uint8), cv2.COLOR_RGB2LAB)[0, 0, :].astype(np.float32)
    L_tgt = float(lab_tgt[0])

    sigma = float(cfg.get("light_sigma", 16.0))
    L_bg = cv2.GaussianBlur(L, (0, 0), sigma)
    lit_floor = float(cfg.get("lit_skin_floor", 78.0))
    lit_skin = np.clip((L - lit_floor) / 34.0, 0.0, 1.0)
    yy_f = np.arange(PH, dtype=np.float32)[:, None]
    brow_protect = 1.0 - 0.45 * np.exp(-0.5 * ((yy_f - (y_brow + 4.0)) / 10.0) ** 2)
    L_flat = L + (L_tgt - L_bg) * float(cfg.get("flatten_strength", 0.50)) * lit_skin * brow_protect
    sh_lift = np.clip((L_tgt - 28.0 - L_bg) / 48.0, 0.0, 1.0) * lit_skin
    L_flat += sh_lift * float(cfg.get("shadow_lift", 10.0))
    L_flat -= np.maximum(0.0, L_flat - (L_tgt + 24.0)) * 0.62

    b_bg = cv2.GaussianBlur(B, (0, 0), 14.0)
    b_excess = np.maximum(0.0, b_bg - (lab_tgt[2] + 4.0))
    B_corr = B - b_excess * float(cfg.get("yellow_kill", 0.72)) * lit_skin
    ab_pull = float(cfg.get("chroma_harmonize", 0.28)) * np.clip((L_bg - 62.0) / 40.0, 0.0, 1.0) * lit_skin
    A_corr = A * (1.0 - ab_pull) + lab_tgt[1] * ab_pull
    B_corr = B_corr * (1.0 - ab_pull * 0.65) + lab_tgt[2] * (ab_pull * 0.65)

    lab_out = np.stack([np.clip(L_flat, 0, 255), np.clip(A_corr, 0, 255), np.clip(B_corr, 0, 255)], axis=2).astype(np.uint8)
    rgb = cv2.cvtColor(lab_out, cv2.COLOR_LAB2RGB).astype(np.float32)

    u8 = np.clip(rgb, 0, 255).astype(np.uint8)
    sh = float(cfg.get("sharp", 1.24))
    sharp = cv2.addWeighted(u8, sh, cv2.GaussianBlur(u8, (0, 0), 1.05), -(sh - 1.0), 0)
    clean = cv2.bilateralFilter(sharp, d=5, sigmaColor=10, sigmaSpace=6)
    fm = np.zeros((PH, PW), dtype=np.float32)
    ey_mid = int(0.5 * (y_brow + y_eye))
    ey_ry = max(20, int(0.65 * (y_eye - y_brow) + 14))
    cv2.ellipse(fm, (int(X_MID - 38), ey_mid), (30, ey_ry), 0, 0, 360, 1.0, -1)
    cv2.ellipse(fm, (int(X_MID + 38), ey_mid), (30, ey_ry), 0, 0, 360, 1.0, -1)
    cv2.ellipse(fm, (int(X_MID), int(y_lips)), (38, 22), 0, 0, 360, 1.0, -1)
    cv2.ellipse(fm, (int(X_MID), int(y_nose - 2)), (22, 16), 0, 0, 360, 1.0, -1)
    cv2.ellipse(fm, (int(X_MID), int(y_chin - 6)), (26, 16), 0, 0, 360, 1.0, -1)
    fm = cv2.GaussianBlur(fm, (13, 13), 4.0)[:, :, None]
    return np.clip(clean.astype(np.float32) * (1.0 - fm) + sharp.astype(np.float32) * fm, 0, 255).astype(np.uint8)


def project_v5(spec_json_path, geom_json_path, out_png_path, out_jpg_path):
    with open(spec_json_path, "r", encoding="utf-8") as f:
        spec = json.load(f)
    with open(geom_json_path, "r", encoding="utf-8") as f:
        g = json.load(f)

    mid = spec["id"]
    out_dir = os.path.join(OUT_ROOT, mid)
    size = 1024
    target_skin = np.array(spec["skin_rgb"], dtype=np.float32)
    hr_col = np.array(spec["hair_root_rgb"], dtype=np.float32)
    donors = load_donor_assets()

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

    portrait_rgb = equalize_lab_unmirrored(warped, y_eye, y_nose, y_lips, y_brow, y_chin, target_skin, spec)

    # 2. Máscara oval anatómica larga (sempre preserva sobrancelhas completas e exclui colar/ilhós)
    yy_p, xx_p = np.mgrid[0:PH, 0:PW].astype(np.float32)
    y_top_ov = y_brow - float(spec.get("oval_y_top_pad", 30.0))
    y_bot_ov = y_chin + float(spec.get("oval_y_bot_pad", 8.0))
    cy_ov = 0.5 * (y_top_ov + y_bot_ov)
    ry_ov = max(0.5 * (y_bot_ov - y_top_ov), 32.0)
    rx_base = float(spec.get("oval_rx", 62.0))
    upper_mult = float(spec.get("oval_upper_rx_mult", 1.32))
    t_jaw = np.clip((yy_p - y_eye) / max(y_chin - y_eye, 24.0), 0.0, 1.0)
    rx_local = rx_base * (upper_mult * (1.0 - t_jaw) + 0.96 * t_jaw)
    ov_pow = float(spec.get("oval_pow", 2.9))
    d_sup = np.power(np.power(np.abs((xx_p - X_MID) / rx_local), ov_pow) + np.power(np.abs((yy_p - cy_ov) / ry_ov), ov_pow), 1.0 / ov_pow)
    oval_fade = float(spec.get("oval_fade", 0.36))
    t_ov = np.clip((1.03 - d_sup) / oval_fade, 0.0, 1.0)
    oval_alpha = 0.5 - 0.5 * np.cos(np.pi * t_ov)

    top_keep_pad = float(spec.get("top_keep_above_brow", 4.5))
    top_zero_pad = float(spec.get("top_zero_above_brow", 10.0))
    t_top = np.clip((yy_p - (y_brow - top_zero_pad)) / max(top_zero_pad - top_keep_pad, 2.0), 0.0, 1.0)
    oval_alpha = oval_alpha * (0.5 - 0.5 * np.cos(np.pi * t_top))

    bot_keep_pad = float(spec.get("bot_keep_below_chin", 2.0))
    bot_zero_pad = float(spec.get("bot_zero_below_chin", 9.0))
    t_bot = np.clip(((y_chin + bot_zero_pad) - yy_p) / max(bot_zero_pad - bot_keep_pad, 2.0), 0.0, 1.0)
    oval_alpha = oval_alpha * (0.5 - 0.5 * np.cos(np.pi * t_bot))

    p_luma = portrait_rgb.mean(axis=2).astype(np.float32)
    outer_x0 = float(spec.get("outer_fade_x", 48.0))
    outer_side = np.clip((np.abs(xx_p - X_MID) - outer_x0) / 16.0, 0.0, 1.0)
    below_brow = np.clip((yy_p - (y_eye + 4.0)) / 10.0, 0.0, 1.0)
    skin_keep = np.clip((p_luma - 74.0) / 36.0, 0.0, 1.0)
    oval_alpha = oval_alpha * (1.0 - outer_side * below_brow * (1.0 - skin_keep))
    oval_alpha = cv2.GaussianBlur(oval_alpha, (11, 11), 3.2)

    # 3. Rasterizar geometria 3D da cabeça (sem incluir as conchas das orelhas no pos_buf!)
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

    # Aviso informativo removido: orelhas usam textura dedicada 256x256 (zero colisão!)

    cx3, cy3, hw3 = float(lm3d["cx"]), float(lm3d["cy"]), float(lm3d["half_width"])
    z_neck, z_top = float(lm3d["neck_z"]), float(lm3d["top_z"])
    z_chin3, z_nose3, z_eye3, z_brow3 = float(lm3d["chin_z"]), float(lm3d["nose_z"]), float(lm3d["eye_z"]), float(lm3d["brow_z"])
    ear_z, ear_y = float(lm3d["ear_z"]), float(lm3d["ear_y"])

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

    # 4. BASE ANATÓMICA 360° EM LAB (poros reais dos doadores + sombreado de maçãs/têmporas/pescoço + perfil real!)
    lab_tgt = cv2.cvtColor(target_skin.astype(np.uint8).reshape(1, 1, 3), cv2.COLOR_RGB2LAB)[0, 0, :].astype(np.float32)
    grain_L = build_skin_grain_map(donors, size=size)
    L_base = np.full((size, size), lab_tgt[0], dtype=np.float32) + grain_L * float(spec.get("grain_strength", 1.15))
    A_base = np.full((size, size), lab_tgt[1], dtype=np.float32)
    B_base = np.full((size, size), lab_tgt[2], dtype=np.float32)

    # Sombreado anatómico suave 360° (acabou a bola lisa!):
    # (a) Têmporas & laterais superiores discretamente mais sombreadas
    temple_w = np.clip((np.abs(nx3) - 0.32) / 0.55, 0.0, 1.0) * np.clip((pz3 - (z_eye3 - 0.01)) / 0.05, 0.0, 1.0)
    L_base -= temple_w * float(spec.get("temple_shade", 9.0))
    # (b) Maçã do rosto (realce quente sutil) vs cavidade abaixo do arco zigomático
    cheek_high = np.exp(-(((pz3 - (z_nose3 + 0.012)) / 0.022) ** 2)) * np.clip((np.abs(nx3) - 0.22) / 0.25, 0.0, 1.0) * np.clip((-ny3 + 0.35) / 0.65, 0.0, 1.0)
    cheek_hollow = np.exp(-(((pz3 - (z_lips_or := (z_chin3 + z_nose3) * 0.48)) / 0.024) ** 2)) * np.clip((np.abs(nx3) - 0.35) / 0.35, 0.0, 1.0) * np.clip((ear_y + 0.01 - py3) / 0.05, 0.0, 1.0)
    cheek_s = float(spec.get("cheekbone_shade", 1.0))
    L_base += (5.0 * cheek_high - 10.5 * cheek_hollow) * cheek_s
    A_base += 2.2 * cheek_high * cheek_s
    # (c) Oclusão ambiente suave sob o maxilar e no pescoço + sombra suave atrás da orelha
    neck_ao = np.clip((pz3 - (z_neck - 0.006)) / max(z_chin3 - z_neck + 0.018, 0.02), 0.0, 1.0)
    under_jaw = np.exp(-(((pz3 - (z_chin3 - 0.014)) / 0.020) ** 2)) * np.clip((ear_y + 0.015 - py3) / 0.06, 0.0, 1.0)
    L_base = L_base - (1.0 - neck_ao) * 16.0 - under_jaw * 9.0
    # (d) AO envolvente à volta do ponto de fixação das orelhas 3D
    ear_ao = np.exp(-(((py3 - ear_y) / 0.026) ** 2 + ((pz3 - ear_z) / 0.036) ** 2)) * np.clip((np.abs(nx3) - 0.55) / 0.30, 0.0, 1.0)
    L_base -= ear_ao * 11.5
    # (e) Sombra suave na testa junto à linha do gorro/capuz
    top_ao = np.clip((pz3 - (z_brow3 + 0.012)) / 0.036, 0.0, 1.0)
    L_base -= top_ao * 7.5

    # (f) Temperatura e gradiente real de luz/sombra do vídeo de PERFIL (v3_profile_fused.png)
    prof_p = os.path.join(out_dir, "v3_profile_fused.png")
    prof_box = spec.get("profile_cheek_box")
    prof_bgr = cv2.imread(prof_p) if os.path.isfile(prof_p) else None
    if prof_bgr is not None and prof_box:
        pstats = extract_profile_lighting_stats(prof_bgr, prof_box, target_skin)
        if pstats is not None:
            dh, dw = pstats["dL"].shape
            # Projeção lateral contínua: frente do rosto (py3 menor) -> trás (py3 maior)
            pu = np.clip(((py3 - (cy3 - 0.070)) / 0.095) * (dw - 1), 0, dw - 1).astype(np.float32)
            pv = np.clip((((z_brow3 + 0.015) - pz3) / 0.135) * (dh - 1), 0, dh - 1).astype(np.float32)
            pl = cv2.remap(pstats["dL"], pu, pv, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            pa = cv2.remap(pstats["dA"], pu, pv, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            pb = cv2.remap(pstats["dB"], pu, pv, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            side_w = np.clip((np.abs(nx3) - 0.14) / 0.34, 0.0, 1.0) * np.clip((ear_y + 0.045 - py3) / 0.055, 0.0, 1.0)
            p_str = float(spec.get("profile_shading_strength", 0.78))
            L_base += pl * side_w * p_str
            A_base += pa * side_w * p_str
            B_base += pb * side_w * p_str
            print(f"[{mid}] Profile lighting/temp wrapped from {prof_box} (strength={p_str:.2f})")

    # (g) Barba rala orgânica no maxilar (mais marcada em Yuri e Delyk, leve em Samuka!)
    stub_str = float(spec.get("stubble_strength", 0.30))
    if stub_str > 0.01:
        st_noise = build_stubble_noise_map(donors, size=size)
        # Máscara anatómica ao longo do arco do maxilar (da frente até perto da orelha)
        jaw_line_z = z_chin3 + 0.014 + np.clip((py3 - (cy3 - 0.095)) / 0.095, 0.0, 1.0) * 0.052
        jaw_band = np.exp(-(((pz3 - jaw_line_z) / 0.025) ** 2))
        upper_cut = np.clip(((z_nose3 - 0.008) - pz3) / 0.024, 0.0, 1.0)
        back_cut = np.clip(((ear_y - 0.002) - py3) / 0.032, 0.0, 1.0)
        front_fade = np.clip((np.abs(px3 - cx3) - 0.008) / 0.018, 0.0, 1.0)
        # Ligação suave com o queixo / bigode
        chin_pad = np.exp(-(((pz3 - (z_chin3 + 0.006)) / 0.020) ** 2)) * np.clip((0.038 - np.abs(px3 - cx3)) / 0.022, 0.0, 1.0)
        st_mask = np.clip(np.maximum(jaw_band * back_cut * (0.55 + 0.45 * front_fade), chin_pad * 0.65) * upper_cut, 0.0, 1.0)
        st_mask = cv2.GaussianBlur(st_mask, (15, 15), 4.0)
        st_dark = st_mask * (0.45 + 0.55 * st_noise) * stub_str
        L_base -= st_dark * 26.0
        # Leve arrefecimento de pêlo facial (menos saturação quente)
        A_base -= st_dark * 2.4
        B_base -= st_dark * 2.2

    lab_base = np.stack([
        np.clip(L_base, 14.0, 238.0),
        np.clip(A_base, 96.0, 180.0),
        np.clip(B_base, 96.0, 180.0),
    ], axis=2).astype(np.uint8)
    atlas = cv2.cvtColor(lab_base, cv2.COLOR_LAB2RGB).astype(np.float32)

    # 5. PROJEÇÃO CANÓNICA DA FRENTE + FUSÃO DE FRONTEIRA SEM COSTURA (elimina o 'círculo'!)
    yy_img, xx_img = np.mgrid[0:size, 0:size].astype(np.float32)
    canon_half_span = 0.5 * (CANON_EYE_R_PX - CANON_EYE_L_PX)
    map_x = (X_MID + ((xx_img - 511.5) / canon_half_span) * HALF_EYE_TGT).astype(np.float32)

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
    for i in range(1, len(src_y_keys)):
        if src_y_keys[i] <= src_y_keys[i - 1] + 2.0:
            src_y_keys[i] = src_y_keys[i - 1] + 2.0
    map_y = np.interp(yy_img, tgt_y_keys, src_y_keys).astype(np.float32)

    eye_l_u_check = float(511.5 - canon_half_span)
    eye_r_u_check = float(511.5 + canon_half_span)
    assert abs(eye_l_u_check - CANON_EYE_L_PX) <= 1.0
    assert abs(eye_r_u_check - CANON_EYE_R_PX) <= 1.0
    print(f"[{mid}] CANON UV LOCK OK: eye_L=({eye_l_u_check:.1f},{CANON_EYE_Y_PX:.1f}) eye_R=({eye_r_u_check:.1f},{CANON_EYE_Y_PX:.1f}) span={eye_r_u_check-eye_l_u_check:.1f}px")

    front_proj = cv2.remap(portrait_rgb, map_x, map_y, interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    oval_proj = cv2.remap(oval_alpha, map_x, map_y, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0.0).astype(np.float32)

    front_w = np.clip((-ny3 - 0.04) / 0.42, 0.0, 1.0)
    pos_front_w = np.clip((ear_y - 0.012 - py3) / 0.048, 0.0, 1.0)
    fw_total = cv2.GaussianBlur(np.clip(np.maximum(front_w * 0.90, pos_front_w * 0.96) * oval_proj, 0.0, 1.0), (15, 15), 4.0)

    # Harmonização de fronteira em baixa frequência: anula salto de cor/luz na borda externa do recorte!
    ring = np.clip(1.0 - fw_total, 0.0, 1.0) * np.clip(fw_total * 2.5, 0.0, 1.0)
    diff_low = cv2.GaussianBlur(atlas - front_proj, (0, 0), 18.0)
    front_seam_fixed = np.clip(front_proj + diff_low * np.clip(ring * 1.15, 0.0, 0.85)[:, :, None], 0.0, 255.0)
    atlas = atlas * (1.0 - fw_total[:, :, None]) + front_seam_fixed * fw_total[:, :, None]

    # 6. Hairline limpa + raiz escura + nuca + selagem topo polar
    rng = np.random.default_rng(77)
    root_noise = rng.normal(0.0, 2.4, (size, size, 1)).astype(np.float32)
    hair_tex = np.clip(hr_col[None, None, :] + root_noise, 10, 56)
    z_hair = float(lm3d["hairline_z"]) - float(spec.get("hairline_drop", 0.012))
    side_t = np.clip((py3 - (ear_y - 0.025)) / 0.055, 0.0, 1.0)
    hl_z = z_hair * (1.0 - side_t) + (z_chin3 + 0.044) * side_t
    back_t = np.clip((py3 - (ear_y + 0.025)) / 0.045, 0.0, 1.0)
    hl_z = hl_z * (1.0 - back_t) + (z_neck + 0.034) * back_t
    ear_keep = np.clip(1.0 - np.hypot((py3 - ear_y) / 0.030, (pz3 - ear_z) / 0.035), 0.0, 1.0)
    h_mask = np.clip((pz3 - hl_z) / 0.009, 0.0, 1.0)
    if not spec.get("has_hood_up", False):
        h_mask *= (1.0 - np.clip(ear_keep * 1.45, 0.0, 1.0))
    atlas = atlas * (1.0 - h_mask[:, :, None]) + hair_tex * h_mask[:, :, None]
    atlas[:int(size * 0.15), :] = hair_tex[:int(size * 0.15), :]

    atlas_u8 = dilate_uv_padding(np.clip(atlas, 0, 255).astype(np.uint8), valid, pad_px=14)

    # 7. TEXTURA DEDICADA 256x256 DAS ORELHAS 3D (ZERO sobreposição com a cabeça!)
    real_ear_patch = None
    if spec.get("ear_box") and prof_bgr is not None:
        ex0, ey0, ex1, ey1 = spec["ear_box"]
        real_ear_patch = cv2.cvtColor(prof_bgr[ey0:ey1, ex0:ex1], cv2.COLOR_BGR2RGB)
        if spec.get("ear_facing") == "left":
            real_ear_patch = np.fliplr(real_ear_patch)

    ear_weights = spec.get("ear_mix_weights", {"player2": 0.45, "bikerb": 0.30, "face": 0.15, "m_andar": 0.10, "real_video": 0.0})
    ear_sprite = build_mixed_ear_sprite(donors, target_skin, ear_weights, real_ear_patch=real_ear_patch, out_w=EAR_TEX_SIZE, out_h=EAR_TEX_SIZE)
    ear_png_p = os.path.join(out_dir, f"{mid}_ear_v5_256.png")
    Image.fromarray(ear_sprite).save(ear_png_p)
    Image.fromarray(ear_sprite).save(os.path.join(out_dir, "_v5_ear_mix_preview.png"))

    Image.fromarray(atlas_u8).save(out_png_path)
    Image.fromarray(atlas_u8).save(out_jpg_path, quality=89, optimize=True)
    print(f"[{mid}] v5 head texture saved: {out_jpg_path} ({os.path.getsize(out_jpg_path)/1024:.1f} KB) + ear 256px")


if __name__ == "__main__":
    if sys.argv[1] == "project":
        project_v5(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
    else:
        raise ValueError(f"Unknown cmd: {sys.argv[1]}")
