"""
Fase 3 (v2) — Construtor Híbrido 3D do Nero no Blender 5.3.1 (headless):
1. Importa personagem_m_andar.glb (corpo + 21 ossos + animação 01_andar) em REST POSE.
2. Remove toda a cabeça cortada antiga de Emmet_Skin (Z > 1.456) e suaviza a ponta
   espetada da gola do casaco no perfil.
3. Transplanta a cabeça COMPLETA E FECHADA de personagem_f_base.glb (remove rabo-de-cavalo
   atrás, fecha nuca, escala/alinha ao pescoço, masculiniza suavemente mandíbula/queixo),
   aplica UV cilíndrico contínuo e gera `nero_head_1024.png` via projeção 3D real!
4. Constrói `Nero_Hair_Dreadlocks` (~36 rastas individuais, SEM touca/capacete na testa,
   100% rígidas no osso `head`) saindo diretamente do couro cabeludo atrás da hairline reta.
5. Constrói `Nero_Scarf` (cachecol preto + etiqueta cinzenta + "J") e `Nero_Jacket_Lapels`.
6. Restaura POSE, guarda `nero_real.blend` e exporta `nero_real.glb` (21 ossos exatos!).
"""
import json
import math
import os
import random
import subprocess
import sys
import bpy
import bmesh
from mathutils import Vector

BASE_GLB = r"T:\Games-reprosit-rio\web\assets\characters\base\personagem_m_andar.glb"
HEAD_SRC_GLB = r"T:\Games-reprosit-rio\web\assets\characters\base\personagem_f_base.glb"
SCRIPT_DIR = r"T:\Games-reprosit-rio\tools\personagens_video"
OUT_DIR = os.path.join(SCRIPT_DIR, "out", "nero_real")
ATLAS_PNG = os.path.join(OUT_DIR, "nero_real_1024.png")
HEAD_PNG = os.path.join(OUT_DIR, "nero_head_1024.png")
HEAD_JPG = os.path.join(OUT_DIR, "nero_head_1024.jpg")
HEAD_GEOM_JSON = os.path.join(OUT_DIR, "_nero_head_geom.json")
HAIR_PNG = os.path.join(OUT_DIR, "hair_dreadlocks_512.png")
SCARF_PNG = os.path.join(OUT_DIR, "scarf_nero_256.png")
OUT_BLEND = os.path.join(OUT_DIR, "nero_real.blend")
OUT_GLB = os.path.join(OUT_DIR, "nero_real.glb")
PROJECTOR_PY = os.path.join(SCRIPT_DIR, "projetar_cabeca_nero.py")
BLENDER_PY = r"C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe"


def make_lambert_material(name, img_path, roughness=0.92, spec=0.08):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = spec
    img = bpy.data.images.load(img_path, check_existing=True)
    tex_n = nt.nodes.new("ShaderNodeTexImage")
    tex_n.image = img
    nt.links.new(tex_n.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out_n.inputs["Surface"])
    return mat


def prepare_body_mesh(body_obj):
    """Remove a cabeça antiga cortada de Emmet_Skin e suaviza a ponta frontal da gola."""
    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    orig_uv_name = body_obj.data.uv_layers[0].name if body_obj.data.uv_layers else "UVMap"

    bm = bmesh.new()
    bm.from_mesh(body_obj.data)
    bm.faces.ensure_lookup_table()
    uv_layer = bm.loops.layers.uv.get(orig_uv_name) or bm.loops.layers.uv.verify()

    # Remover TODAS as faces pertencentes à cabeça antiga (ilha da cara/orelha/olho/dentes/boné + topo Y/Z > 1.462)
    drop = []
    for f in bm.faces:
        us = [l[uv_layer].uv.x for l in f.loops]
        vs = [l[uv_layer].uv.y for l in f.loops]
        zs = [(mw @ v.co).z for v in f.verts]
        avg_u = sum(us) / len(us)
        avg_v = sum(vs) / len(vs)
        avg_z = sum(zs) / len(zs)
        # Ilhas faciais originais (no Blender: v < 0.50 e u > 0.49) ou vértices claramente acima do pescoço
        is_head_island = (avg_u > 0.495 and avg_v < 0.505 and avg_z > 1.38)
        # Também excluir a ilha do bolso (u 0.55..0.67, v 0.0..0.19) que está abaixo de Z=1.35!
        is_pocket = (0.54 < avg_u < 0.68 and avg_v < 0.21 and avg_z < 1.35)
        is_high_head = (avg_z > 1.468 and max(zs) > 1.495)
        if (is_head_island and not is_pocket) or is_high_head:
            drop.append(f)

    print(f"Removing {len(drop)} old head/cap faces from Emmet_Skin...")
    bmesh.ops.delete(bm, geom=drop, context="FACES")

    loose = [v for v in bm.verts if len(v.link_faces) == 0]
    if loose:
        bmesh.ops.delete(bm, geom=loose, context="VERTS")

    # Suavizar a ponta espetada da gola do casaco vista de perfil (Z ∈ [1.38, 1.49], Y < -0.085, |X| < 0.14)
    collar_fixed = 0
    for v in bm.verts:
        w = mw @ v.co
        if 1.36 < w.z < 1.49 and w.y < -0.082 and abs(w.x) < 0.14:
            # Recolher suavemente a ponta frontal para ficar mais encostada ao pescoço/T-shirt
            if w.z > 1.405:
                w.y = max(w.y, -0.098)
                if w.z > 1.438:
                    w.z = 1.438 + (w.z - 1.438) * 0.45
                v.co = mw_inv @ w
                collar_fixed += 1
        # Recolher também a gola pontiaguda de cima do ombro/nuca se sobressair muito para trás
        if 1.425 < w.z < 1.495 and abs(w.x) < 0.12 and w.y > 0.055:
            w.z = min(w.z, 1.452)
            v.co = mw_inv @ w
            collar_fixed += 1
    print(f"Smoothed {collar_fixed} sharp collar vertices.")

    bm.to_mesh(body_obj.data)
    bm.free()
    while len(body_obj.data.uv_layers) > 1:
        body_obj.data.uv_layers.remove(body_obj.data.uv_layers[-1])
    body_obj.data.uv_layers[0].active = True
    body_obj.data.uv_layers[0].active_render = True
    body_obj.data.update()


def build_transplanted_head(arm_obj, body_obj):
    """
    Importa personagem_f_base.glb, isola a cabeça completa fechada, remove o rabo-de-cavalo,
    fecha a nuca, escala/alinha ao pescoço do corpo, masculiniza suavemente maxilar/queixo,
    cria UV cilíndrico contínuo e projeta a foto real do Nero (`nero_head_1024.png`).
    """
    existing = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=HEAD_SRC_GLB)
    new_objs = [o for o in bpy.data.objects if o not in existing]
    src_mesh = [o for o in new_objs if o.type == "MESH"][0]
    src_mw = src_mesh.matrix_world.copy()

    # Copiar só os vértices/faces da cabeça + pescoço para um bmesh novo em coordenadas world originais
    bm_src = bmesh.new()
    bm_src.from_mesh(src_mesh.data)
    for v in bm_src.verts:
        v.co = src_mw @ v.co

    # Remover todas as instâncias importadas da menina de bandana (mantemos só a cabeça limpa!)
    for o in new_objs:
        bpy.data.objects.remove(o, do_unlink=True)

    # Isolar cabeça + pescoço (Z >= 9.32 e |x - (-0.098)| < 0.72) e apagar o rabo-de-cavalo atrás (Y > 0.72)!
    cx_f = -0.098
    drop_f = []
    for f in bm_src.faces:
        # Manter só faces totalmente dentro da cabeça/pescoço (exclui ombros, braços, corpo e rabo-de-cavalo!)
        pts = [v.co for v in f.verts]
        min_z = min(p.z for p in pts)
        max_y = max(p.y for p in pts)
        max_dx = max(abs(p.x - cx_f) for p in pts)
        if min_z < 9.30 or max_y > 0.725 or max_dx > 0.70:
            drop_f.append(f)

    bmesh.ops.delete(bm_src, geom=drop_f, context="FACES")
    loose = [v for v in bm_src.verts if len(v.link_faces) == 0]
    if loose:
        bmesh.ops.delete(bm_src, geom=loose, context="VERTS")

    # Fechar suavemente a abertura da nuca onde estava o rabo-de-cavalo (Z > 9.55, Y > 0.45)!
    bm_src.edges.ensure_lookup_table()
    nape_edges = [
        e for e in bm_src.edges
        if e.is_boundary and all(v.co.z > 9.50 and v.co.y > 0.25 for v in e.verts)
    ]
    if nape_edges:
        print(f"Closing ponytail hole on nape ({len(nape_edges)} boundary edges)...")
        try:
            bmesh.ops.holes_fill(bm_src, edges=nape_edges, sides=24)
        except Exception as exc:
            print("holes_fill fallback:", exc)
        # Se ainda houver arestas abertas na nuca, fechar com contextual_create
        nape_edges2 = [e for e in bm_src.edges if e.is_boundary and all(v.co.z > 9.52 and v.co.y > 0.30 for v in e.verts)]
        if nape_edges2:
            try:
                bmesh.ops.contextual_create(bm_src, geom=nape_edges2)
            except Exception:
                pass

    # Soldar seam vertical central da cara (personagem_f_base.glb vem com arestas divididas no eixo X=0!)
    # Isso ELIMINA 100% a linha de sombra vertical no meio do nariz e da testa!
    bmesh.ops.remove_doubles(bm_src, verts=bm_src.verts, dist=0.015)

    # Escalar e alinhar com precisão sobre o pescoço de Emmet_Skin!
    SCALE = 0.148
    src_base_z = 9.34
    target_cx = 0.004
    target_cy = -0.044
    target_base_z = 1.440  # encaixa ~2,2 cm dentro do decote da T-shirt branca (zero fresta preta!)

    for v in bm_src.verts:
        lx = (v.co.x - cx_f) * SCALE
        ly = (v.co.y - 0.06) * SCALE
        lz = (v.co.z - src_base_z) * SCALE

        # Masculinização subtil e contínua para o rosto do Nero:
        # 1. Alargar ligeiramente mandíbula/base do queixo (+7% em X entre lz=0.05..0.115)
        if 0.035 < lz < 0.125 and ly < 0.01:
            tz = 1.0 - abs(lz - 0.078) / 0.048
            tz = max(0.0, min(1.0, tz))
            lx *= (1.0 + 0.08 * tz)
        # 2. Reforçar ligeiramente a ponte/largura nasal (+5% à frente)
        if 0.105 < lz < 0.155 and ly < -0.078:
            ly -= 0.003

        v.co = Vector((target_cx + lx, target_cy + ly, target_base_z + lz))

    # Triangular eventuais n-gons da nuca fechada para exportação GLB limpa
    bmesh.ops.triangulate(bm_src, faces=[f for f in bm_src.faces if len(f.verts) > 4])
    bmesh.ops.recalc_face_normals(bm_src, faces=bm_src.faces)

    # Criar UV cilíndrico contínuo (U = 0.50 no centro FRONTAL -Y; costura em U=0/1 ATRÁS +Y sob as rastas!)
    uv_layer = bm_src.loops.layers.uv.verify()
    bm_src.verts.ensure_lookup_table()
    zs_all = [v.co.z for v in bm_src.verts]
    z_min_h, z_max_h = min(zs_all), max(zs_all)
    print(f"Nero_Head bounds: Z=[{z_min_h:.3f},{z_max_h:.3f}] (h={z_max_h-z_min_h:.3f}m) | verts={len(bm_src.verts)} faces={len(bm_src.faces)}")

    # Calcular normais suaves dos vértices para projeção 3D
    for f in bm_src.faces:
        f.smooth = True
    bm_src.normal_update()

    # Guardar geometria + marcos 3D exatos para o projetor fotográfico `projetar_cabeca_nero.py`
    # Nota: em UV cilíndrico, se um triângulo atravessa a costura de trás (+Y), fazemos unwrap por loop
    geom_tris = []
    for f in bm_src.faces:
        loop_us = []
        loop_vs = []
        for l in f.loops:
            p = l.vert.co
            dx = p.x - target_cx
            dy = p.y - (target_cy + 0.012)
            # ang = 0 em -Y (frente!), +pi/-pi em +Y (costas!)
            ang = math.atan2(dx, -dy)  # [-pi, +pi]
            u = 0.5 + ang / (2.0 * math.pi)
            v = (p.z - z_min_h) / max(z_max_h - z_min_h, 0.01)
            # Pequena margem vertical [0.04, 0.96] para padding limpo
            v = 0.04 + v * 0.92
            loop_us.append(u)
            loop_vs.append(v)
        # Corrigir costura na nuca (se max-min > 0.5, empurrar os <0.5 para +1.0 ou clamp local)
        if max(loop_us) - min(loop_us) > 0.5:
            loop_us = [u + 1.0 if u < 0.5 else u for u in loop_us]
            # Se passar 1.0, manter dentro do intervalo seguro empurrando para [0.02..0.98]
            if max(loop_us) > 1.0:
                loop_us = [u - 1.0 if u > 0.5 else u for u in loop_us]
        for l, u, v in zip(f.loops, loop_us, loop_vs):
            l[uv_layer].uv = (max(0.015, min(0.985, u)), max(0.015, min(0.985, v)))

        if len(f.verts) == 3:
            geom_tris.append({
                "v": [l.vert.index for l in f.loops],
                "uv": [[float(l[uv_layer].uv.x), float(l[uv_layer].uv.y)] for l in f.loops],
            })
        elif len(f.verts) == 4:
            ls = list(f.loops)
            geom_tris.append({"v": [ls[0].vert.index, ls[1].vert.index, ls[2].vert.index],
                              "uv": [[float(ls[0][uv_layer].uv.x), float(ls[0][uv_layer].uv.y)],
                                     [float(ls[1][uv_layer].uv.x), float(ls[1][uv_layer].uv.y)],
                                     [float(ls[2][uv_layer].uv.x), float(ls[2][uv_layer].uv.y)]]})
            geom_tris.append({"v": [ls[0].vert.index, ls[2].vert.index, ls[3].vert.index],
                              "uv": [[float(ls[0][uv_layer].uv.x), float(ls[0][uv_layer].uv.y)],
                                     [float(ls[2][uv_layer].uv.x), float(ls[2][uv_layer].uv.y)],
                                     [float(ls[3][uv_layer].uv.x), float(ls[3][uv_layer].uv.y)]]})

    # Marcos 3D exatos na escala final (alinhados com as medições de personagem_f_base.glb!)
    def fz(raw_z):
        return target_base_z + (raw_z - src_base_z) * SCALE

    landmarks = {
        "cx": target_cx,
        "cy": target_cy,
        "half_width": 0.080,       # meia largura entre orelhas (0.54 * 0.148 ≈ 0.080)
        "neck_z": z_min_h,
        "chin_z": fz(9.635),       # ~1.496
        "lips_z": fz(9.885),       # ~1.533
        "nose_z": fz(10.114),      # ~1.567
        "eye_z": fz(10.335),       # ~1.599
        "brow_z": fz(10.480),      # ~1.621
        "hairline_z": fz(10.745),  # ~1.660 (testa lisa e descoberta!)
        "top_z": z_max_h,          # ~1.725
        "ear_z": fz(10.340),       # ~1.600
        "ear_y": target_cy + (0.218 - 0.06) * SCALE,  # ~-0.021
    }
    print("Head 3D landmarks:", {k: round(v, 3) for k, v in landmarks.items()})

    geom_payload = {
        "verts": [[float(v.co.x), float(v.co.y), float(v.co.z)] for v in bm_src.verts],
        "normals": [[float(v.normal.x), float(v.normal.y), float(v.normal.z)] for v in bm_src.verts],
        "tris": geom_tris,
        "landmarks": landmarks,
    }
    with open(HEAD_GEOM_JSON, "w", encoding="utf-8") as f:
        json.dump(geom_payload, f)

    # Executar o projetor fotográfico 3D real em Python externo (cv2/PIL)
    subprocess.run([BLENDER_PY, PROJECTOR_PY, HEAD_GEOM_JSON, HEAD_PNG, HEAD_JPG], check=True)

    # Criar objeto final Nero_Head no espaço local da armature/corpo
    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    for v in bm_src.verts:
        v.co = mw_inv @ v.co

    me = bpy.data.meshes.new("Nero_Head")
    bm_src.to_mesh(me)
    bm_src.free()

    obj = bpy.data.objects.new("Nero_Head", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = mw.copy()

    head_mat = make_lambert_material("Mat_Nero_Head", HEAD_PNG, roughness=0.92, spec=0.07)
    obj.data.materials.append(head_mat)

    # Skinning limpo: pescoço em gradiente suave neck -> head, cabeça inteira 100% head!
    vg_chest = obj.vertex_groups.new(name="chest")
    vg_neck = obj.vertex_groups.new(name="neck")
    vg_head = obj.vertex_groups.new(name="head")
    for v in me.vertices:
        wz = (mw @ v.co).z
        if wz <= 1.468:
            vg_chest.add([v.index], 0.18, "REPLACE")
            vg_neck.add([v.index], 0.82, "REPLACE")
        elif wz < 1.515:
            t = (wz - 1.468) / (1.515 - 1.468)
            vg_neck.add([v.index], 1.0 - t, "REPLACE")
            vg_head.add([v.index], t, "REPLACE")
        else:
            vg_head.add([v.index], 1.0, "REPLACE")

    obj.parent = arm_obj
    obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()
    mod = obj.modifiers.new("Armature", type="ARMATURE")
    mod.object = arm_obj
    print(f"Built Nero_Head: {len(me.vertices)} verts, {len(me.polygons)} polys")
    return obj, landmarks


def add_dread_tube(bm, uv_layer, points_world, radii, mw_inv, sides=4, u_seed=0.0):
    rings = []
    n_pts = len(points_world)
    for i, pt in enumerate(points_world):
        if i == 0:
            tangent = (points_world[1] - points_world[0]).normalized()
        elif i == n_pts - 1:
            tangent = (points_world[-1] - points_world[-2]).normalized()
        else:
            tangent = (points_world[i + 1] - points_world[i - 1]).normalized()
        ref = Vector((0.0, 1.0, 0.0)) if abs(tangent.y) < 0.85 else Vector((1.0, 0.0, 0.0))
        binorm = tangent.cross(ref).normalized()
        norm = binorm.cross(tangent).normalized()
        r = radii[i]
        ring = []
        for s in range(sides):
            ang = (2.0 * math.pi * s) / sides + u_seed * 0.6
            offset = (binorm * math.cos(ang) + norm * math.sin(ang)) * r
            ring.append(bm.verts.new(mw_inv @ (pt + offset)))
        rings.append(ring)

    for i in range(n_pts - 1):
        v0 = i / max(1, n_pts - 1)
        v1 = (i + 1) / max(1, n_pts - 1)
        for s in range(sides):
            sn = (s + 1) % sides
            u0 = u_seed + s / sides
            u1 = u_seed + (s + 1) / sides
            f = bm.faces.new([rings[i][s], rings[i][sn], rings[i + 1][sn], rings[i + 1][s]])
            f.smooth = True
            for l, uv in zip(f.loops, [(u0, v0 * 2.2), (u1, v0 * 2.2), (u1, v1 * 2.2), (u0, v1 * 2.2)]):
                l[uv_layer].uv = uv

    tip_dir = (points_world[-1] - points_world[-2]).normalized()
    tip_v = bm.verts.new(mw_inv @ (points_world[-1] + tip_dir * radii[-1] * 0.78))
    for s in range(sides):
        sn = (s + 1) % sides
        f = bm.faces.new([rings[-1][s], rings[-1][sn], tip_v])
        f.smooth = True
        for l in f.loops:
            l[uv_layer].uv = (u_seed + 0.5, 2.3)

    try:
        rf = bm.faces.new(list(reversed(rings[0])))
        for l in rf.loops:
            l[uv_layer].uv = (u_seed + 0.25, 0.0)
    except ValueError:
        pass


def build_hair_dreadlocks(arm_obj, body_obj, hair_mat, lm):
    """
    Constrói `Nero_Hair_Dreadlocks` (~36 rastas individuais, SEM touca/capacete na testa!)
    saindo diretamente do couro cabeludo logo atrás da hairline reta pintada em `Nero_Head`.
    100% rígido no osso `head`.
    """
    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    rng = random.Random(2029)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    cx = lm["cx"]
    cy = lm["cy"]
    z_hair = lm["hairline_z"]   # ~1.660
    z_top = lm["top_z"]         # ~1.725
    ear_y = lm["ear_y"]         # ~-0.021

    # --- 1. Rastas de TOPO/COROA (8 mechas em arco parabólico SUAVE, raízes embutidas no crânio!) ---
    #    Zero cantos retos, zero "parede quadrada" — curva orgânica contínua da raiz até ao ombro!
    for i in range(8):
        u_t = (i / 7.0) * 2.0 - 1.0  # -1..+1
        rx = u_t * 0.050
        p0 = Vector((cx + rx * 0.85, cy - 0.036 + 0.022 * (u_t ** 2), z_hair + 0.018 + 0.020 * (1.0 - u_t ** 2)))
        p1 = Vector((cx + rx * 1.15, cy + 0.008, z_top + 0.002 - 0.008 * (u_t ** 2)))
        p2 = Vector((cx + rx * 1.42 + u_t * 0.018, cy + 0.072, z_top - 0.042))
        p3 = Vector((cx + rx * 1.56 + u_t * 0.028, cy + 0.106, 1.462 + 0.022 * abs(u_t) + rng.uniform(-0.010, 0.010)))
        rad = rng.uniform(0.0112, 0.0134)
        pts, rads = [], []
        segs = 6
        for s in range(segs + 1):
            t = s / segs
            mt = 1.0 - t
            # Curva Bézier cúbica suave (zero quina!)
            pt = (mt**3) * p0 + 3*(mt**2)*t * p1 + 3*mt*(t**2) * p2 + (t**3) * p3
            pts.append(pt)
            rads.append(rad * (0.90 + 0.14 * math.sin(t * math.pi) - 0.16 * (t ** 2)))
        add_dread_tube(bm, uv_layer, pts, rads, mw_inv, sides=5, u_seed=rng.random())

    # --- 2. Rastas LATERAIS (7 Esq + 7 Dir) — contornam ATRÁS da orelha (rosto/brinco livres!) ---
    side_specs = [
        # (y_root_off, z_root, x_extra, z_tip, radius)
        (-0.032, z_hair + 0.024, 0.038, 1.500, 0.0110),
        (-0.014, z_hair + 0.036, 0.046, 1.476, 0.0118),
        ( 0.006, z_hair + 0.042, 0.050, 1.462, 0.0122),
        ( 0.026, z_hair + 0.038, 0.052, 1.456, 0.0120),
        ( 0.046, z_hair + 0.030, 0.048, 1.458, 0.0118),
        (-0.006, z_hair - 0.006, 0.032, 1.494, 0.0108),
        ( 0.034, z_hair - 0.002, 0.042, 1.472, 0.0114),
    ]
    for side in (-1.0, 1.0):
        for (yr, zr, x_ext, zt, rad) in side_specs:
            pts = []
            rads = []
            segs = 4
            wob = rng.uniform(-0.004, 0.004)
            for s in range(segs + 1):
                t = s / segs
                z = zr * (1.0 - t) + zt * t
                # Raiz bem embutida dentro do crânio (0.042) -> transição orgânica suave!
                arch_x = 0.044 + (x_ext + 0.022 * math.sin(t * math.pi * 0.72)) * (t ** 0.70)
                x = cx + side * (arch_x + wob * math.sin(t * math.pi))
                y = cy + yr + 0.032 * math.sin(t * math.pi * 0.8) + 0.016 * (t ** 1.25)
                if 1.54 < z < 1.62 and y < ear_y + 0.008:
                    y = ear_y + 0.008
                pts.append(Vector((x, y, z)))
                rads.append(rad * (0.90 + 0.14 * math.sin(t * math.pi) - 0.16 * (t ** 2)))
            add_dread_tube(bm, uv_layer, pts, rads, mw_inv, sides=5, u_seed=rng.random())

    # --- 3. Cascata TRASEIRA (8 coroa + 6 nuca) até à gola das costas ---
    for i in range(8):
        u_t = (i / 7.0) * 2.0 - 1.0
        ang = u_t * 1.12
        rx = 0.052 * math.sin(ang)
        ry = 0.052 * math.cos(ang)
        z0 = z_top - 0.014 - 0.012 * (u_t ** 2)
        zt = 1.448 + 0.018 * abs(u_t) + rng.uniform(-0.012, 0.012)
        rad = rng.uniform(0.0114, 0.0132)
        pts = []
        rads = []
        segs = 4
        for s in range(segs + 1):
            t = s / segs
            z = z0 * (1.0 - t) + zt * t
            ot = t ** 0.75
            x = cx + rx * (1.0 + 0.88 * ot)
            y = cy + ry + 0.068 * ot + 0.014 * math.sin(t * math.pi)
            pts.append(Vector((x, y, z)))
            rads.append(rad * (0.98 + 0.08 * math.sin(t * math.pi) - 0.16 * (t ** 2)))
        add_dread_tube(bm, uv_layer, pts, rads, mw_inv, sides=4, u_seed=rng.random())

    for i in range(6):
        u_t = (i / 5.0) * 2.0 - 1.0
        ang = u_t * 0.96
        rx = 0.050 * math.sin(ang)
        ry = 0.066 * math.cos(ang)
        z0 = z_hair - 0.016
        zt = 1.444 + 0.016 * abs(u_t) + rng.uniform(-0.010, 0.010)
        rad = rng.uniform(0.0108, 0.0126)
        pts = []
        rads = []
        segs = 3
        for s in range(segs + 1):
            t = s / segs
            z = z0 * (1.0 - t) + zt * t
            x = cx + rx * (1.0 + 0.55 * t)
            y = cy + ry + 0.036 * (t ** 0.9)
            pts.append(Vector((x, y, z)))
            rads.append(rad * (1.0 - 0.14 * t))
        add_dread_tube(bm, uv_layer, pts, rads, mw_inv, sides=4, u_seed=rng.random())

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Nero_Hair_Dreadlocks")
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new("Nero_Hair_Dreadlocks", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = mw.copy()
    obj.data.materials.append(hair_mat)

    vg = obj.vertex_groups.new(name="head")
    vg.add(list(range(len(me.vertices))), 1.0, "REPLACE")
    obj.parent = arm_obj
    obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()
    mod = obj.modifiers.new("Armature", type="ARMATURE")
    mod.object = arm_obj
    print(f"Built Nero_Hair_Dreadlocks: {len(me.vertices)} verts, {len(me.polygons)} polys")
    return obj


def ray_front_surface_y(body_obj, wx, wz, fallback_y=-0.165):
    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    orig_l = mw_inv @ Vector((wx, -0.60, wz))
    dir_l = (mw_inv.to_3x3() @ Vector((0.0, 1.0, 0.0))).normalized()
    ok, loc_l, _, _ = body_obj.ray_cast(orig_l, dir_l, distance=0.90)
    if ok:
        return (mw @ loc_l).y
    return fallback_y


def transfer_weights_from_body(target_obj, body_obj, arm_obj):
    target_obj.parent = arm_obj
    target_obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()
    for bname in ("spine", "chest", "neck", "clavicle.L", "clavicle.R"):
        if bname not in target_obj.vertex_groups:
            target_obj.vertex_groups.new(name=bname)
    dt = target_obj.modifiers.new("DataTransfer", type="DATA_TRANSFER")
    dt.object = body_obj
    dt.use_vert_data = True
    dt.data_types_verts = {"VGROUP_WEIGHTS"}
    dt.vert_mapping = "POLYINTERP_NEAREST"
    bpy.ops.object.select_all(action="DESELECT")
    target_obj.select_set(True)
    bpy.context.view_layer.objects.active = target_obj
    bpy.ops.object.modifier_apply(modifier=dt.name)

    chest_vg = target_obj.vertex_groups.get("chest")
    for v in target_obj.data.vertices:
        if sum(g.weight for g in v.groups) < 0.01:
            chest_vg.add([v.index], 1.0, "REPLACE")

    arm_mod = target_obj.modifiers.new("Armature", type="ARMATURE")
    arm_mod.object = arm_obj


def build_scarf(arm_obj, body_obj, scarf_mat):
    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    panels = [
        (-0.046, 0.056, 1.442, 0.995, 0.04, 0.44),
        ( 0.048, 0.058, 1.442, 0.975, 0.52, 0.98),
    ]
    rows = 10
    thickness = 0.008
    for (xc, width, z_top, z_bot, u0, u1) in panels:
        front_grid, back_grid = [], []
        for r in range(rows + 1):
            t = r / rows
            z = z_top * (1.0 - t) + z_bot * t
            w_cur = width * (0.94 + 0.14 * t)
            x_shift = xc * (0.92 + 0.18 * math.sin(t * math.pi * 0.6))
            row_f, row_b = [], []
            for c_i, c_frac in enumerate((-0.5, 0.0, 0.5)):
                wx = x_shift + c_frac * w_cur
                surf_y = ray_front_surface_y(body_obj, wx, z, fallback_y=-0.160)
                fy = surf_y - 0.015 - 0.004 * (1.0 - abs(c_frac) * 2.0)
                by = fy + thickness
                row_f.append((bm.verts.new(mw_inv @ Vector((wx, fy, z))), u0 + (u1 - u0) * (c_i / 2.0), 1.0 - t))
                row_b.append((bm.verts.new(mw_inv @ Vector((wx, by, z))), u0 + (u1 - u0) * (c_i / 2.0), 1.0 - t))
            front_grid.append(row_f)
            back_grid.append(row_b)

        for r in range(rows):
            for c in range(2):
                f = bm.faces.new([front_grid[r][c][0], front_grid[r][c + 1][0], front_grid[r + 1][c + 1][0], front_grid[r + 1][c][0]])
                f.smooth = True
                for l, (_, u, v) in zip(f.loops, [front_grid[r][c], front_grid[r][c + 1], front_grid[r + 1][c + 1], front_grid[r + 1][c]]):
                    l[uv_layer].uv = (u, v)
                fb = bm.faces.new([back_grid[r][c + 1][0], back_grid[r][c][0], back_grid[r + 1][c][0], back_grid[r + 1][c + 1][0]])
                fb.smooth = True
                for l in fb.loops:
                    l[uv_layer].uv = (0.15, 0.5)
            for side_c, rev in ((0, True), (2, False)):
                verts = [front_grid[r][side_c][0], back_grid[r][side_c][0], back_grid[r + 1][side_c][0], front_grid[r + 1][side_c][0]]
                if rev:
                    verts.reverse()
                fe = bm.faces.new(verts)
                fe.smooth = True
                for l in fe.loops:
                    l[uv_layer].uv = (0.15, 0.5)

    n_col = 8
    col_top, col_bot = [], []
    for i in range(n_col + 1):
        ang = -0.45 * math.pi + (i / n_col) * (0.90 * math.pi)
        wx = 0.002 + math.sin(ang) * 0.068
        wy = -0.010 + math.cos(ang) * 0.072
        col_top.append(bm.verts.new(mw_inv @ Vector((wx, wy, 1.442))))
        col_bot.append(bm.verts.new(mw_inv @ Vector((wx, wy, 1.414))))
    for i in range(n_col):
        f = bm.faces.new([col_top[i], col_top[i + 1], col_bot[i + 1], col_bot[i]])
        f.smooth = True
        for l in f.loops:
            l[uv_layer].uv = (0.20, 0.50)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Nero_Scarf")
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new("Nero_Scarf", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = mw.copy()
    obj.data.materials.append(scarf_mat)
    transfer_weights_from_body(obj, body_obj, arm_obj)
    print(f"Built Nero_Scarf: {len(me.vertices)} verts, {len(me.polygons)} polys")
    return obj


def build_jacket_lapels(arm_obj, body_obj, leather_mat):
    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()
    uv_u0, uv_u1, uv_v0, uv_v1 = 0.44, 0.62, 0.66, 0.88
    rows = 8
    thickness = 0.010

    for side in (-1.0, 1.0):
        outer_f, inner_f, outer_b, inner_b = [], [], [], []
        for r in range(rows + 1):
            t = r / rows
            z = 1.446 * (1.0 - t) + 1.015 * t
            x_in = side * (0.080 + 0.018 * t)
            x_out = side * (0.128 + 0.024 * t)
            yi = ray_front_surface_y(body_obj, x_in, z, fallback_y=-0.160) - 0.012
            yo = ray_front_surface_y(body_obj, x_out, z, fallback_y=-0.152) - 0.010
            inner_f.append(bm.verts.new(mw_inv @ Vector((x_in, yi, z))))
            outer_f.append(bm.verts.new(mw_inv @ Vector((x_out, yo, z))))
            inner_b.append(bm.verts.new(mw_inv @ Vector((x_in, yi + thickness, z))))
            outer_b.append(bm.verts.new(mw_inv @ Vector((x_out, yo + thickness, z))))

        for r in range(rows):
            v0 = uv_v0 + (uv_v1 - uv_v0) * (1.0 - r / rows)
            v1 = uv_v0 + (uv_v1 - uv_v0) * (1.0 - (r + 1) / rows)
            if side > 0:
                f = bm.faces.new([inner_f[r], outer_f[r], outer_f[r + 1], inner_f[r + 1]])
                fe = bm.faces.new([inner_b[r], inner_f[r], inner_f[r + 1], inner_b[r + 1]])
            else:
                f = bm.faces.new([outer_f[r], inner_f[r], inner_f[r + 1], outer_f[r + 1]])
                fe = bm.faces.new([inner_f[r], inner_b[r], inner_b[r + 1], inner_f[r + 1]])
            f.smooth = True
            fe.smooth = True
            for l, uv in zip(f.loops, [(uv_u0, v0), (uv_u1, v0), (uv_u1, v1), (uv_u0, v1)]):
                l[uv_layer].uv = uv
            for l in fe.loops:
                l[uv_layer].uv = (uv_u0, v0)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Nero_Jacket_Lapels")
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new("Nero_Jacket_Lapels", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = mw.copy()
    obj.data.materials.append(leather_mat)
    transfer_weights_from_body(obj, body_obj, arm_obj)
    print(f"Built Nero_Jacket_Lapels: {len(me.vertices)} verts, {len(me.polygons)} polys")
    return obj


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=BASE_GLB)

    arm_obj = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
    body_obj = [o for o in bpy.data.objects if o.type == "MESH" and len(o.data.vertices) > 200][0]
    for o in list(bpy.data.objects):
        if o.type == "MESH" and o != body_obj and o.name.lower().startswith("icosphere"):
            bpy.data.objects.remove(o, do_unlink=True)

    arm_obj.data.pose_position = "REST"
    bpy.context.view_layer.update()

    body_mat = make_lambert_material("Mat_Nero_Body", ATLAS_PNG, roughness=0.92, spec=0.08)
    body_obj.data.materials.clear()
    body_obj.data.materials.append(body_mat)

    hair_mat = make_lambert_material("Mat_Nero_Hair", HAIR_PNG, roughness=0.92, spec=0.06)
    scarf_mat = make_lambert_material("Mat_Nero_Scarf", SCARF_PNG, roughness=0.94, spec=0.05)
    leather_mat = make_lambert_material("Mat_Nero_Lapels", ATLAS_PNG, roughness=0.78, spec=0.14)

    # 1. Preparar corpo (remover cabeça antiga cortada + suavizar gola no perfil)
    prepare_body_mesh(body_obj)

    # 2. Transplantar cabeça completa v3 (Subsurf ~620 tris + masculinização + UV 65% frontal + multi-ângulo!)
    import sys as _sys
    if SCRIPT_DIR not in _sys.path:
        _sys.path.insert(0, SCRIPT_DIR)
    from build_head_v3 import build_head_v3
    head_obj, landmarks = build_head_v3(arm_obj, body_obj, "nero_real", "Nero")

    # 3. Rastas 3D direto do couro cabeludo (SEM touca/capacete!)
    build_hair_dreadlocks(arm_obj, body_obj, hair_mat, landmarks)

    # 4. Roupa híbrida
    build_scarf(arm_obj, body_obj, scarf_mat)
    build_jacket_lapels(arm_obj, body_obj, leather_mat)

    # 5. Restaurar POSE e exportar
    arm_obj.data.pose_position = "POSE"
    bpy.context.view_layer.update()

    total_tris = 0
    for o in bpy.data.objects:
        if o.type == "MESH":
            t = sum(len(p.vertices) - 2 for p in o.data.polygons)
            total_tris += t
            print(f"  FINAL MESH {o.name:24s}: {len(o.data.vertices):4d} verts | {t:4d} tris")
    print(f"  TOTAL TRIS: {total_tris}")

    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print(f"Saved BLEND: {OUT_BLEND}")

    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_image_format="JPEG",
        export_image_quality=88,
        export_skins=True,
        export_animations=True,
        export_apply=False,
        export_yup=True,
    )
    print(f"Exported GLB: {OUT_GLB} ({os.path.getsize(OUT_GLB)/1024:.1f} KB)")


if __name__ == "__main__":
    main()
