"""
Palco Diagnóstico Lado-a-Lado v6 (Fase A — ZERO alterações nos GLBs ou em web/!):
Coloca na mesma cena Blender 5.3.1 EEVEE (mesma escala, luz e câmara):
  1. REF 1: personagem_m_andar.glb (Emmet_Skin original)
  2. REF 2: personagem_f_base.glb (original escalada p/ 1.78m)
  3. Aprovado: Nero v3 (congelado)
  4. Aprovado: Santana v2 (congelado)
  5. Atual: Delyk v5
  6. Atual: DJ Samuka v5
  7. Atual: Yuri NR5 v5

Gera e copia para ART_DIR:
  • checkpoint_v6_comparacao_lado_a_lado.jpg (7 cols × 5 rows)
  • checkpoint_v6_diagnostico_malha_sombras.jpg (7 cols × 3 rows)
"""
import hashlib
import math
import os
import shutil
import sys
import bpy
from mathutils import Vector

user_site = os.path.expanduser(r"~\AppData\Roaming\Python\Python313\site-packages")
if os.path.isdir(user_site) and user_site not in sys.path:
    sys.path.append(user_site)

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT_ROOT = r"T:\Games-reprosit-rio\tools\personagens_video\out"
FROZEN = os.path.join(OUT_ROOT, "_frozen_approved")
BASE_DIR = r"T:\Games-reprosit-rio\web\assets\characters\base"
ART_DIR = r"C:\Users\Tomas\.gemini\antigravity\brain\cda5d2f1-2c31-4b55-af27-cb7d4439ed4f"

MODELS = [
    ("m_andar",   os.path.join(BASE_DIR, "personagem_m_andar.glb"), "1. REF m_andar",    (130, 200, 255)),
    ("f_base",    os.path.join(BASE_DIR, "personagem_f_base.glb"),  "2. REF f_base",     (130, 200, 255)),
    ("nero_v3",   os.path.join(FROZEN,   "nero_real_v3.glb"),       "3. NERO v3 (OK)",   (110, 235, 160)),
    ("santana",   os.path.join(FROZEN,   "santana_real_v2.glb"),    "4. SANTANA v2 (OK)",(110, 235, 160)),
    ("delyk_v5",  os.path.join(OUT_ROOT, "delyk",  "delyk_real.glb"),  "5. DELYK v5",    (250, 210, 95)),
    ("samuka_v5", os.path.join(OUT_ROOT, "samuka", "samuka_real.glb"), "6. SAMUKA v5",   (250, 210, 95)),
    ("yuri_v5",   os.path.join(OUT_ROOT, "yuri",   "yuri_real.glb"),   "7. YURI v5",     (250, 210, 95)),
]


def sha12(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for ch in iter(lambda: f.read(65536), b""):
            h.update(ch)
    return h.hexdigest()[:12]


def setup_world(bg_val=(0.17, 0.18, 0.22, 1.0), strength=1.0):
    scene = bpy.context.scene
    w = bpy.data.worlds.new("DiagWorld")
    scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = bg_val
        bg.inputs[1].default_value = strength


def add_sun(name, energy, col, rot_deg):
    ld = bpy.data.lights.new(name, type="SUN")
    ld.energy = energy
    ld.color = col
    lo = bpy.data.objects.new(name, ld)
    bpy.context.scene.collection.objects.link(lo)
    lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    return lo


def clear_lights():
    for o in list(bpy.data.objects):
        if o.type == "LIGHT":
            bpy.data.objects.remove(o, do_unlink=True)


def set_3pt_lights():
    clear_lights()
    setup_world((0.17, 0.18, 0.22, 1.0), 1.05)
    add_sun("Key",  2.7, (1.00, 0.96, 0.91), (50, 8, -26))
    add_sun("Fill", 1.5, (0.86, 0.91, 1.00), (58, 0, 140))
    add_sun("Rim",  1.0, (1.00, 0.93, 0.82), (68, 0, 180))


def set_hard_side_light():
    clear_lights()
    # Fundo escuro neutro e 1 só sol lateral duro (75°!) p/ expor arestas/normais/orelhas!
    setup_world((0.04, 0.045, 0.055, 1.0), 0.35)
    add_sun("HardSide", 4.2, (1.00, 0.97, 0.92), (76, 0, -78))


def point_cam(cam_obj, target):
    cam_obj.rotation_euler = (Vector(target) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()


def get_bsdf_stats(mat):
    if not mat or not mat.use_nodes:
        return (-1.0, -1.0, "no_nodes")
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not bsdf:
        em = next((n for n in mat.node_tree.nodes if n.type == "EMISSION"), None)
        return (-1.0, -1.0, "emission" if em else "other")
    r = float(bsdf.inputs["Roughness"].default_value)
    s = float(bsdf.inputs["Specular IOR Level"].default_value) if "Specular IOR Level" in bsdf.inputs else -1.0
    return (r, s, "principled")


def convert_materials_to_unlit(meshes):
    """Substitui cada material por Emission ligando a textura/cor base -> ALBEDO PURO sem luz 3D!"""
    saved = []
    for o in meshes:
        orig_mats = list(o.data.materials)
        saved.append((o, orig_mats))
        new_mats = []
        for mat in orig_mats:
            if not mat or not mat.use_nodes:
                new_mats.append(mat)
                continue
            nt = mat.node_tree
            tex_img = None
            base_col = (0.7, 0.7, 0.7, 1.0)
            for n in nt.nodes:
                if n.type == "TEX_IMAGE" and n.image:
                    tex_img = n.image
                    break
            bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf and not tex_img:
                base_col = tuple(bsdf.inputs["Base Color"].default_value)
            nm = bpy.data.materials.new(f"Unlit_{mat.name}")
            nm.use_nodes = True
            nt2 = nm.node_tree
            nt2.nodes.clear()
            out_n = nt2.nodes.new("ShaderNodeOutputMaterial")
            em = nt2.nodes.new("ShaderNodeEmission")
            em.inputs["Strength"].default_value = 1.0
            if tex_img:
                tn = nt2.nodes.new("ShaderNodeTexImage")
                tn.image = tex_img
                nt2.links.new(tn.outputs["Color"], em.inputs["Color"])
            else:
                em.inputs["Color"].default_value = base_col
            nt2.links.new(em.outputs["Emission"], out_n.inputs["Surface"])
            new_mats.append(nm)
        o.data.materials.clear()
        for nm in new_mats:
            o.data.materials.append(nm)
    return saved


def restore_materials(saved):
    for o, orig_mats in saved:
        o.data.materials.clear()
        for m in orig_mats:
            o.data.materials.append(m)


def make_clay_material():
    m = bpy.data.materials.new("DiagClay")
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.64, 0.64, 0.66, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.85
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.12
    return m


def make_wire_material():
    m = bpy.data.materials.new("DiagWire")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (0.04, 0.05, 0.08, 1.0)
    nt.links.new(em.outputs["Emission"], out_n.inputs["Surface"])
    return m


def make_normal_material():
    m = bpy.data.materials.new("DiagNormal")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new("ShaderNodeOutputMaterial")
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    vm = nt.nodes.new("ShaderNodeVectorMath")
    vm.operation = "MULTIPLY_ADD"
    vm.inputs[1].default_value = (0.5, 0.5, 0.5)
    vm.inputs[2].default_value = (0.5, 0.5, 0.5)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = 1.0
    nt.links.new(geo.outputs["Normal"], vm.inputs[0])
    nt.links.new(vm.outputs["Vector"], em.inputs["Color"])
    nt.links.new(em.outputs["Emission"], out_n.inputs["Surface"])
    return m


def load_and_normalize(cid, glb_p):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    bpy.ops.import_scene.gltf(filepath=glb_p)
    meshes = [o for o in scene.objects if o.type == "MESH" and "icosphere" not in o.name.lower()]
    bpy.context.view_layer.update()

    # Normalizar f_base (vem em ~11.16 unidades!) para ~1.78m com pés em Z=0!
    if cid == "f_base":
        zs_all = [(o.matrix_world @ v.co).z for o in meshes for v in o.data.vertices]
        h_raw = max(zs_all) - min(zs_all)
        sc = 1.78 / h_raw
        z_min = min(zs_all)
        for o in meshes:
            # Aplicar em vertices/parenting root via matriz global de escala limpa
            for p in bpy.context.scene.objects:
                if p.parent is None:
                    p.scale = (p.scale.x * sc, p.scale.y * sc, p.scale.z * sc)
                    p.location.z -= z_min * sc
                    break
        bpy.context.view_layer.update()

    # Encontrar centro e bounding box EXATA da cabeça
    head_objs = [o for o in meshes if "Head" in o.name]
    if head_objs:
        hvs = [o.matrix_world @ v.co for o in head_objs for v in o.data.vertices]
        head_tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in head_objs)
        hmat = head_objs[0].data.materials[0] if head_objs[0].data.materials else None
    else:
        zs_all = [(o.matrix_world @ v.co).z for o in meshes for v in o.data.vertices]
        z_cut = max(zs_all) - 0.255
        hvs = [o.matrix_world @ v.co for o in meshes for v in o.data.vertices
               if (o.matrix_world @ v.co).z > z_cut and abs((o.matrix_world @ v.co).x) < 0.20]
        # Estimar triângulos da cabeça (faces com todos os vértices na cabeça)
        head_tris = 0
        for o in meshes:
            for p in o.data.polygons:
                if all((o.matrix_world @ o.data.vertices[vi].co).z > z_cut and abs((o.matrix_world @ o.data.vertices[vi].co).x) < 0.20 for vi in p.vertices):
                    head_tris += len(p.vertices) - 2
        hmat = meshes[0].data.materials[0] if meshes[0].data.materials else None

    xs, ys, zs = [v.x for v in hvs], [v.y for v in hvs], [v.z for v in hvs]
    hw, hd, hh = max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)
    cx = 0.5 * (min(xs) + max(xs))
    cy = 0.5 * (min(ys) + max(ys))
    cz = 0.5 * (min(zs) + max(zs))
    rough, spec, sh_kind = get_bsdf_stats(hmat)
    stats = {
        "w": hw, "d": hd, "h": hh, "hd_ratio": hh / max(hd, 1e-4),
        "head_tris": head_tris, "rough": rough, "spec": spec, "shader": sh_kind,
        "sha": sha12(glb_p),
        "cx": cx, "cy": cy, "cz": cz,
        "y_front": min(ys), "y_back": max(ys), "z_bot": min(zs), "z_top": max(zs),
    }
    return meshes, stats


def measure_albedo_lab(png_path):
    """Mede tom médio e desvio (contraste) de pele no centro do rosto (albedo puro!)."""
    bgr = cv2.imread(png_path)
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    h, w = rgb.shape[:2]
    crop = rgb[int(h * 0.34):int(h * 0.62), int(w * 0.34):int(w * 0.66)]
    lab = cv2.cvtColor(crop, cv2.COLOR_RGB2LAB).astype(np.float32)
    # Filtrar fundo cinzento/cabelo preto muito escuro (só pele!)
    L, A, B = lab[:, :, 0], lab[:, :, 1], lab[:, :, 2]
    mask = (L > 55) & (L < 225) & (A > 125)
    if mask.sum() < 100:
        mask = (L > 50) & (L < 230)
    return float(np.median(L[mask])), float(np.std(L[mask])), float(np.median(A[mask])), float(np.median(B[mask]))


def add_ruler(im):
    ov = im.convert("RGBA")
    g = Image.new("RGBA", ov.size, (0, 0, 0, 0))
    dr = ImageDraw.Draw(g)
    w, h = ov.size
    for yf, col in [
        (0.24, (255, 255, 255, 80)),   # topo aproximado
        (0.37, (0, 230, 255, 110)),    # sobrancelha
        (0.43, (80, 255, 120, 145)),   # olhos
        (0.53, (255, 220, 60, 110)),   # nariz
        (0.62, (255, 110, 110, 110)),  # boca
        (0.73, (200, 150, 255, 110)),  # queixo
    ]:
        y = int(h * yf)
        dr.line([(0, y), (w, y)], fill=col, width=1)
    dr.line([(w // 2, 0), (w // 2, h)], fill=(255, 255, 255, 70), width=1)
    return Image.alpha_composite(ov, g).convert("RGB")


def main():
    cw, ch = 300, 340
    lbl_w = 138
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 14)
        font_sm = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 12)
    except Exception:
        font = ImageFont.load_default()
        font_sm = font

    sh1 = Image.new("RGB", (lbl_w + cw * 7 + 80, ch * 5 + 100), (14, 16, 20))
    d1 = ImageDraw.Draw(sh1)
    rows1 = [
        ("FRENTE\n(Luz 3 pts)", (220, 226, 236)),
        ("3/4\n(Luz 3 pts)", (240, 210, 110)),
        ("PERFIL\n(Luz 3 pts)", (220, 226, 236)),
        ("ALBEDO PURO\n(Sem Luz 3D)", (120, 225, 255)),
        ("LUZ LATERAL\nDURA (75°)", (255, 140, 120)),
    ]
    for ri, (rt, cc) in enumerate(rows1):
        ry0 = 42 + ri * (ch + 10)
        d1.rectangle([8, ry0, lbl_w - 2, ry0 + ch], fill=(24, 27, 34))
        d1.multiline_text((14, ry0 + ch // 2 - 18), rt, fill=cc, font=font)

    sh2 = Image.new("RGB", (lbl_w + cw * 7 + 80, ch * 3 + 80), (14, 16, 20))
    d2 = ImageDraw.Draw(sh2)
    rows2 = [
        ("CLAY 3/4\n(Sem Textura)", (220, 226, 236)),
        ("WIREFRAME\n(Polígonos)", (110, 240, 160)),
        ("NORMAIS RGB\n(Arestas)", (255, 180, 110)),
    ]
    for ri, (rt, cc) in enumerate(rows2):
        ry0 = 42 + ri * (ch + 10)
        d2.rectangle([8, ry0, lbl_w - 2, ry0 + ch], fill=(24, 27, 34))
        d2.multiline_text((14, ry0 + ch // 2 - 18), rt, fill=cc, font=font)

    tmp_dir = os.path.join(OUT_ROOT, "_v6_diag_tmp")
    os.makedirs(tmp_dir, exist_ok=True)
    print("\n=== AUDITORIA LADO-A-LADO v6 (FASE A) ===")
    print(f"{'Modelo':10s} | {'W(m)':>5s} {'D(m)':>5s} {'H(m)':>5s} {'H/D':>5s} | {'HeadT':>5s} | {'Shader':10s} {'Rgh':>4s} {'Spc':>4s} | {'L_med':>5s} {'L_std':>5s} {'A':>5s} {'B':>5s} | SHA12")
    print("-" * 112)

    for ci, (cid, glb_p, label, hcol) in enumerate(MODELS):
        meshes, st = load_and_normalize(cid, glb_p)
        scene = bpy.context.scene
        cd = bpy.data.cameras.new("Cam")
        cam = bpy.data.objects.new("Cam", cd)
        scene.collection.objects.link(cam)
        scene.camera = cam
        scene.render.resolution_x = cw
        scene.render.resolution_y = ch
        cd.lens = 78

        cx, cy, cz = st["cx"], st["cy"], st["cz"]
        # Enquadramento normalizado pela altura da face (distância fixa = comparação justa!)
        loc_f = (cx, cy - 0.72, cz + 0.008)
        loc_q = (cx + 0.48, cy - 0.54, cz + 0.022)
        loc_p = (cx + 0.72, cy, cz + 0.008)
        tgt = (cx, cy, cz + 0.002)

        def snap(tag, loc):
            cam.location = loc
            point_cam(cam, tgt)
            p = os.path.join(tmp_dir, f"{cid}_{tag}.png")
            scene.render.filepath = p
            bpy.ops.render.render(write_still=True)
            return p

        # 1. Luz 3 pontos: Frente, 3/4, Perfil
        set_3pt_lights()
        pf = snap("frente", loc_f)
        pq = snap("3q", loc_q)
        pp = snap("perfil", loc_p)

        # 2. Albedo Puro (Emission, sem luz 3D!)
        clear_lights()
        setup_world((0.18, 0.19, 0.23, 1.0), 1.0)
        saved_mats = convert_materials_to_unlit(meshes)
        pa = snap("albedo", loc_f)
        restore_materials(saved_mats)

        # 3. Luz lateral dura 75° (3/4!)
        set_hard_side_light()
        ph = snap("hardsun", loc_q)

        # 4. Clay 3/4
        set_3pt_lights()
        clay_m = make_clay_material()
        saved_clay = []
        for o in meshes:
            saved_clay.append((o, list(o.data.materials)))
            o.data.materials.clear()
            o.data.materials.append(clay_m)
        pc = snap("clay", loc_q)

        # 5. Wireframe 3/4 (duplicata com modificador WIREFRAME sobre Clay!)
        wire_m = make_wire_material()
        w_dups = []
        for o in meshes:
            dup = o.copy()
            dup.data = o.data.copy()
            dup.data.materials.clear()
            dup.data.materials.append(wire_m)
            # Remover armature modifiers para ficar alinhado à pose exata do render estático
            wm = dup.modifiers.new("DiagWire", type="WIREFRAME")
            wm.thickness = 0.00085
            wm.use_replace = True
            wm.offset = 1.0
            scene.collection.objects.link(dup)
            w_dups.append(dup)
        pw = snap("wire", loc_q)
        for dup in w_dups:
            bpy.data.objects.remove(dup, do_unlink=True)

        # 6. Normais RGB 3/4
        clear_lights()
        setup_world((0.08, 0.08, 0.10, 1.0), 1.0)
        nrm_m = make_normal_material()
        for o in meshes:
            o.data.materials.clear()
            o.data.materials.append(nrm_m)
        pn = snap("norm", loc_q)
        restore_materials(saved_clay)

        L_med, L_std, A_med, B_med = measure_albedo_lab(pa)
        print(f"{cid:10s} | {st['w']:5.3f} {st['d']:5.3f} {st['h']:5.3f} {st['hd_ratio']:5.2f} | {st['head_tris']:5d} | {st['shader']:10s} {st['rough']:4.2f} {st['spec']:4.2f} | {L_med:5.1f} {L_std:5.1f} {A_med:5.1f} {B_med:5.1f} | {st['sha']}")

        x0 = lbl_w + 10 + ci * (cw + 10)
        hdr = f"{label}"
        d1.text((x0 + 6, 12), hdr, fill=hcol, font=font_sm)
        d1.text((x0 + 6, 26), f"W{st['w']*100:.1f} D{st['d']*100:.1f} H{st['h']*100:.1f}cm", fill=(175, 182, 196), font=font_sm)
        sh1.paste(add_ruler(Image.open(pf).convert("RGB")), (x0, 42))
        sh1.paste(Image.open(pq).convert("RGB"), (x0, 42 + (ch + 10)))
        sh1.paste(Image.open(pp).convert("RGB"), (x0, 42 + (ch + 10) * 2))
        sh1.paste(Image.open(pa).convert("RGB"), (x0, 42 + (ch + 10) * 3))
        sh1.paste(Image.open(ph).convert("RGB"), (x0, 42 + (ch + 10) * 4))

        d2.text((x0 + 6, 12), hdr, fill=hcol, font=font_sm)
        d2.text((x0 + 6, 26), f"head={st['head_tris']}t · {st['shader']}", fill=(175, 182, 196), font=font_sm)
        sh2.paste(Image.open(pc).convert("RGB"), (x0, 42))
        sh2.paste(Image.open(pw).convert("RGB"), (x0, 42 + (ch + 10)))
        sh2.paste(Image.open(pn).convert("RGB"), (x0, 42 + (ch + 10) * 2))

    out1 = os.path.join(OUT_ROOT, "checkpoint_v6_comparacao_lado_a_lado.jpg")
    out2 = os.path.join(OUT_ROOT, "checkpoint_v6_diagnostico_malha_sombras.jpg")
    sh1.save(out1, quality=92)
    sh2.save(out2, quality=92)
    for src in (out1, out2):
        shutil.copy2(src, os.path.join(ART_DIR, os.path.basename(src)))
    print(f"\nSaved {out1}\nSaved {out2}")


if __name__ == "__main__":
    main()
