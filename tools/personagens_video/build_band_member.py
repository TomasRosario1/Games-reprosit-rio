"""
Construtor Modular Blender 5.3.1 (headless) para qualquer membro da banda definido por manifesto JSON:
- Reutiliza a arquitetura v2 comprovada no Nero (Emmet_Skin sem cabeça antiga + gola suavizada
  + cabeça completa fechada de personagem_f_base.glb + remove_doubles + projeção 3D real 1024x1024).
- Constrói acessórios modulares por manifesto:
  • curls_short      (Santana: cabelo encaracolado escuro curto/médio)
  • hood_down_navy   (Santana: capuz azul-marinho caído atrás)
  • beanie_black     (Delyk: gorro preto justo)
  • back_locks       (Delyk: mechas curtas/médias atrás até ao pescoço)
  • hood_down_white  (Delyk: capuz branco/creme caído atrás)
  • silver_chain     (Delyk: corrente prateada comprida com pendente 3D)
  • hood_up_black    (Samuka: capuz preto levantado)
  • glasses_rect     (Samuka: óculos retangulares finos 3D sobre os olhos limpos!)
  • hood_up_olive    (YuriNR5: capuz verde-azeitona levantado)
  • crossbody_bag    (YuriNR5: alça diagonal + mala castanha xadrez na anca esquerda!)
- Garante sempre 21 ossos exatos (ZERO neutral_bone) e animação `01_andar` intacta!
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

SCRIPT_DIR = r"T:\Games-reprosit-rio\tools\personagens_video"
OUT_ROOT = os.path.join(SCRIPT_DIR, "out")
ACC_DIR = os.path.join(OUT_ROOT, "_shared_acc")
BASE_GLB = r"T:\Games-reprosit-rio\web\assets\characters\base\personagem_m_andar.glb"
HEAD_SRC_GLB = r"T:\Games-reprosit-rio\web\assets\characters\base\personagem_f_base.glb"
ASSETS_PY = os.path.join(SCRIPT_DIR, "build_band_assets.py")
BLENDER_PY = r"C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe"


def make_mat(name, img_path=None, color=(0.8, 0.8, 0.8, 1.0), roughness=0.92, spec=0.07, metallic=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = spec
    if img_path:
        img = bpy.data.images.load(img_path, check_existing=True)
        tex_n = nt.nodes.new("ShaderNodeTexImage")
        tex_n.image = img
        nt.links.new(tex_n.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = color
    if alpha < 0.99:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
    nt.links.new(bsdf.outputs["BSDF"], out_n.inputs["Surface"])
    return mat


def prepare_body_mesh(body_obj):
    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    orig_uv_name = body_obj.data.uv_layers[0].name if body_obj.data.uv_layers else "UVMap"
    bm = bmesh.new()
    bm.from_mesh(body_obj.data)
    bm.faces.ensure_lookup_table()
    uv_layer = bm.loops.layers.uv.get(orig_uv_name) or bm.loops.layers.uv.verify()

    drop = []
    for f in bm.faces:
        us = [l[uv_layer].uv.x for l in f.loops]
        vs = [l[uv_layer].uv.y for l in f.loops]
        zs = [(mw @ v.co).z for v in f.verts]
        avg_u, avg_v, avg_z = sum(us) / len(us), sum(vs) / len(vs), sum(zs) / len(zs)
        is_head = (avg_u > 0.495 and avg_v < 0.505 and avg_z > 1.38)
        is_pocket = (0.54 < avg_u < 0.68 and avg_v < 0.21 and avg_z < 1.35)
        is_high = (avg_z > 1.468 and max(zs) > 1.495)
        if (is_head and not is_pocket) or is_high:
            drop.append(f)
    bmesh.ops.delete(bm, geom=drop, context="FACES")
    loose = [v for v in bm.verts if len(v.link_faces) == 0]
    if loose:
        bmesh.ops.delete(bm, geom=loose, context="VERTS")

    # Suavizar gola pontiaguda frontal/traseira para perfil limpo
    for v in bm.verts:
        w = mw @ v.co
        if 1.36 < w.z < 1.49 and w.y < -0.082 and abs(w.x) < 0.14 and w.z > 1.405:
            w.y = max(w.y, -0.098)
            if w.z > 1.438:
                w.z = 1.438 + (w.z - 1.438) * 0.45
            v.co = mw_inv @ w
        if 1.425 < w.z < 1.495 and abs(w.x) < 0.12 and w.y > 0.055:
            w.z = min(w.z, 1.452)
            v.co = mw_inv @ w

    bm.to_mesh(body_obj.data)
    bm.free()
    while len(body_obj.data.uv_layers) > 1:
        body_obj.data.uv_layers.remove(body_obj.data.uv_layers[-1])
    body_obj.data.uv_layers[0].active = True
    body_obj.data.uv_layers[0].active_render = True
    body_obj.data.update()


def build_head(arm_obj, body_obj, manifest, manifest_path, reuse_existing_tex=False):
    mid = manifest["id"]
    prefix = manifest["mesh_prefix"]
    out_dir = os.path.join(OUT_ROOT, mid)
    geom_json = os.path.join(out_dir, "_head_geom.json")
    head_png = os.path.join(out_dir, f"{mid}_head_1024.png")

    existing = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=HEAD_SRC_GLB)
    new_objs = [o for o in bpy.data.objects if o not in existing]
    src_mesh = [o for o in new_objs if o.type == "MESH"][0]
    src_mw = src_mesh.matrix_world.copy()

    bm_src = bmesh.new()
    bm_src.from_mesh(src_mesh.data)
    for v in bm_src.verts:
        v.co = src_mw @ v.co
    for o in new_objs:
        bpy.data.objects.remove(o, do_unlink=True)

    cx_f = -0.098
    drop_f = [
        f for f in bm_src.faces
        if min(v.co.z for v in f.verts) < 9.30
        or max(v.co.y for v in f.verts) > 0.725
        or max(abs(v.co.x - cx_f) for v in f.verts) > 0.70
    ]
    bmesh.ops.delete(bm_src, geom=drop_f, context="FACES")
    loose = [v for v in bm_src.verts if len(v.link_faces) == 0]
    if loose:
        bmesh.ops.delete(bm_src, geom=loose, context="VERTS")

    bm_src.edges.ensure_lookup_table()
    nape_e = [e for e in bm_src.edges if e.is_boundary and all(v.co.z > 9.50 and v.co.y > 0.25 for v in e.verts)]
    if nape_e:
        try:
            bmesh.ops.holes_fill(bm_src, edges=nape_e, sides=24)
        except Exception:
            pass
    # Soldar seam vertical central da cara (elimina linha de luz no meio do nariz!)
    bmesh.ops.remove_doubles(bm_src, verts=bm_src.verts, dist=0.015)

    SCALE = 0.148
    src_base_z = 9.34
    target_cx = 0.004
    target_cy = -0.044
    target_base_z = 1.440

    for v in bm_src.verts:
        lx = (v.co.x - cx_f) * SCALE
        ly = (v.co.y - 0.06) * SCALE
        lz = (v.co.z - src_base_z) * SCALE
        if 0.035 < lz < 0.125 and ly < 0.01:
            tz = max(0.0, min(1.0, 1.0 - abs(lz - 0.078) / 0.048))
            lx *= (1.0 + 0.075 * tz)
        if 0.105 < lz < 0.155 and ly < -0.078:
            ly -= 0.003
        v.co = Vector((target_cx + lx, target_cy + ly, target_base_z + lz))

    bmesh.ops.triangulate(bm_src, faces=[f for f in bm_src.faces if len(f.verts) > 4])
    bmesh.ops.recalc_face_normals(bm_src, faces=bm_src.faces)

    uv_layer = bm_src.loops.layers.uv.verify()
    bm_src.verts.ensure_lookup_table()
    zs_all = [v.co.z for v in bm_src.verts]
    z_min_h, z_max_h = min(zs_all), max(zs_all)
    for f in bm_src.faces:
        f.smooth = True
    bm_src.normal_update()

    geom_tris = []
    for f in bm_src.faces:
        lus, lvs = [], []
        for l in f.loops:
            p = l.vert.co
            ang = math.atan2(p.x - target_cx, -(p.y - (target_cy + 0.012)))
            lus.append(0.5 + ang / (2.0 * math.pi))
            lvs.append(0.04 + ((p.z - z_min_h) / max(z_max_h - z_min_h, 0.01)) * 0.92)
        if max(lus) - min(lus) > 0.5:
            lus = [u + 1.0 if u < 0.5 else u for u in lus]
            if max(lus) > 1.0:
                lus = [u - 1.0 if u > 0.5 else u for u in lus]
        for l, u, v in zip(f.loops, lus, lvs):
            l[uv_layer].uv = (max(0.015, min(0.985, u)), max(0.015, min(0.985, v)))
        if len(f.verts) == 3:
            geom_tris.append({"v": [l.vert.index for l in f.loops], "uv": [[float(l[uv_layer].uv.x), float(l[uv_layer].uv.y)] for l in f.loops]})

    def fz(rz):
        return target_base_z + (rz - src_base_z) * SCALE

    lm = {
        "cx": target_cx, "cy": target_cy, "half_width": 0.080,
        "neck_z": z_min_h, "chin_z": fz(9.635), "lips_z": fz(9.885),
        "nose_z": fz(10.114), "eye_z": fz(10.335), "brow_z": fz(10.480),
        "hairline_z": fz(10.745), "top_z": z_max_h,
        "ear_z": fz(10.340), "ear_y": target_cy + (0.218 - 0.06) * SCALE,
    }
    with open(geom_json, "w", encoding="utf-8") as f:
        json.dump({
            "verts": [[float(v.co.x), float(v.co.y), float(v.co.z)] for v in bm_src.verts],
            "normals": [[float(v.normal.x), float(v.normal.y), float(v.normal.z)] for v in bm_src.verts],
            "tris": geom_tris, "landmarks": lm,
        }, f)

    if not reuse_existing_tex:
        subprocess.run([BLENDER_PY, ASSETS_PY, "head", manifest_path, geom_json], check=True)
    else:
        print(f"[{mid}] Reusing frozen v2 head texture: {head_png}")

    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    for v in bm_src.verts:
        v.co = mw_inv @ v.co
    me = bpy.data.meshes.new(f"{prefix}_Head")
    bm_src.to_mesh(me)
    bm_src.free()

    obj = bpy.data.objects.new(f"{prefix}_Head", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = mw.copy()
    obj.data.materials.append(make_mat(f"Mat_{prefix}_Head", head_png, roughness=0.92, spec=0.07))

    vg_c = obj.vertex_groups.new(name="chest")
    vg_n = obj.vertex_groups.new(name="neck")
    vg_h = obj.vertex_groups.new(name="head")
    for v in me.vertices:
        wz = (mw @ v.co).z
        if wz <= 1.468:
            vg_c.add([v.index], 0.18, "REPLACE")
            vg_n.add([v.index], 0.82, "REPLACE")
        elif wz < 1.515:
            t = (wz - 1.468) / (1.515 - 1.468)
            vg_n.add([v.index], 1.0 - t, "REPLACE")
            vg_h.add([v.index], t, "REPLACE")
        else:
            vg_h.add([v.index], 1.0, "REPLACE")

    obj.parent = arm_obj
    obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()
    obj.modifiers.new("Armature", type="ARMATURE").object = arm_obj
    return obj, lm


def bind_rigid_head(obj, arm_obj, mw):
    obj.matrix_world = mw.copy()
    vg = obj.vertex_groups.new(name="head")
    vg.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
    obj.parent = arm_obj
    obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()
    obj.modifiers.new("Armature", type="ARMATURE").object = arm_obj


def transfer_body_weights(obj, body_obj, arm_obj, mw):
    obj.matrix_world = mw.copy()
    obj.parent = arm_obj
    obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()
    for bn in ("pelvis", "spine", "chest", "neck", "clavicle.L", "clavicle.R"):
        if bn not in obj.vertex_groups:
            obj.vertex_groups.new(name=bn)
    dt = obj.modifiers.new("DataTransfer", type="DATA_TRANSFER")
    dt.object = body_obj
    dt.use_vert_data = True
    dt.data_types_verts = {"VGROUP_WEIGHTS"}
    dt.vert_mapping = "POLYINTERP_NEAREST"
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=dt.name)
    cv = obj.vertex_groups.get("chest")
    for v in obj.data.vertices:
        if sum(g.weight for g in v.groups) < 0.01:
            cv.add([v.index], 1.0, "REPLACE")
    obj.modifiers.new("Armature", type="ARMATURE").object = arm_obj


def add_tube(bm, uv_layer, pts, rads, mw_inv, sides=4, u_seed=0.0):
    rings = []
    n = len(pts)
    for i, pt in enumerate(pts):
        t = (pts[1] - pts[0]).normalized() if i == 0 else ((pts[-1] - pts[-2]).normalized() if i == n - 1 else (pts[i + 1] - pts[i - 1]).normalized())
        ref = Vector((0, 1, 0)) if abs(t.y) < 0.85 else Vector((1, 0, 0))
        b = t.cross(ref).normalized()
        nr = b.cross(t).normalized()
        ring = [bm.verts.new(mw_inv @ (pt + (b * math.cos(2 * math.pi * s / sides + u_seed) + nr * math.sin(2 * math.pi * s / sides + u_seed)) * rads[i])) for s in range(sides)]
        rings.append(ring)
    for i in range(n - 1):
        for s in range(sides):
            sn = (s + 1) % sides
            f = bm.faces.new([rings[i][s], rings[i][sn], rings[i + 1][sn], rings[i + 1][s]])
            f.smooth = True
            for l, uv in zip(f.loops, [(u_seed + s / sides, i / n * 2), (u_seed + (s + 1) / sides, i / n * 2), (u_seed + (s + 1) / sides, (i + 1) / n * 2), (u_seed + s / sides, (i + 1) / n * 2)]):
                l[uv_layer].uv = uv
    tip_v = bm.verts.new(mw_inv @ (pts[-1] + (pts[-1] - pts[-2]).normalized() * rads[-1] * 0.7))
    for s in range(sides):
        f = bm.faces.new([rings[-1][s], rings[-1][(s + 1) % sides], tip_v])
        f.smooth = True
        for l in f.loops:
            l[uv_layer].uv = (0.5, 1.0)


def ray_front_y(body_obj, wx, wz, fallback=-0.165):
    mw = body_obj.matrix_world
    mwi = mw.inverted()
    ok, loc, _, _ = body_obj.ray_cast(mwi @ Vector((wx, -0.60, wz)), (mwi.to_3x3() @ Vector((0, 1, 0))).normalized(), distance=0.90)
    return (mw @ loc).y if ok else fallback


def add_accessory_curls(arm_obj, body_obj, lm, prefix):
    """Santana: calote cheia e densa de cabelo encaracolado escuro + tufos colados ao crânio (zero pompons soltos!)."""
    mw = body_obj.matrix_world
    mwi = mw.inverted()
    rng = random.Random(11)
    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.verify()
    cx, cy, z_hair, z_top, ear_y = lm["cx"], lm["cy"], lm["hairline_z"], lm["top_z"], lm["ear_y"]

    # 1. Calote base contínua de caracóis (elimina quaisquer espaços entre cachos!)
    u_s, v_s = 16, 8
    rings = []
    for vi in range(v_s + 1):
        tv = vi / v_s
        phi = tv * (math.pi * 0.62)
        ring = []
        for ui in range(u_s):
            th = 2.0 * math.pi * ui / u_s
            sx, sy, sz = math.sin(phi) * math.cos(th), math.sin(phi) * math.sin(th), math.cos(phi)
            # Relevo orgânico irregular de cabelo encaracolado
            bump = 1.0 + 0.06 * math.sin(ui * 3.1 + vi * 2.3) + 0.04 * math.cos(ui * 5.2 - vi * 1.7)
            wx = cx + sx * 0.088 * bump
            wy = cy + 0.015 + sy * (0.092 if sy < 0 else 0.106) * bump
            wz = (z_hair - 0.004) + sz * 0.084 * bump
            if sy < -0.22 and wz < z_hair + 0.004:
                wz = z_hair + 0.004
            if abs(sx) > 0.66 and -0.35 < sy < 0.18 and wz < z_hair - 0.028:
                wz = z_hair - 0.028
            ring.append((bm.verts.new(mwi @ Vector((wx, wy, wz))), ui / u_s, tv))
        rings.append(ring)
    for vi in range(v_s):
        for ui in range(u_s):
            un = (ui + 1) % u_s
            f = bm.faces.new([rings[vi][ui][0], rings[vi][un][0], rings[vi + 1][un][0], rings[vi + 1][ui][0]])
            f.smooth = True
            for l, (_, u, v) in zip(f.loops, [rings[vi][ui], rings[vi][un], rings[vi + 1][un], rings[vi + 1][ui]]):
                l[uv_l].uv = (u * 3.0, v * 2.5)

    # 2. 48 pequenos cachos rentes à superfície da calote (dá textura volumétrica natural!)
    for i in range(48):
        th = rng.uniform(0.0, 2.0 * math.pi)
        phi = rng.uniform(0.05, 0.60 * math.pi)
        sx, sy, sz = math.sin(phi) * math.cos(th), math.sin(phi) * math.sin(th), math.cos(phi)
        wx = cx + sx * 0.086
        wy = cy + 0.015 + sy * (0.090 if sy < 0 else 0.104)
        wz = (z_hair - 0.004) + sz * 0.082
        if sy < -0.20 and wz < z_hair + 0.006:
            continue
        if abs(sx) > 0.66 and -0.35 < sy < 0.18 and wz < z_hair - 0.020:
            continue
        rad = rng.uniform(0.014, 0.020)
        bm_s = bmesh.new()
        bmesh.ops.create_icosphere(bm_s, subdivisions=1, radius=rad)
        for v in bm_s.verts:
            v.co = mwi @ (Vector((wx, wy, wz)) + Vector((v.co.x, v.co.y, v.co.z * 0.88)))
        suv = bm_s.loops.layers.uv.verify()
        for f in bm_s.faces:
            f.smooth = True
            for l in f.loops:
                l[suv].uv = (rng.random(), rng.random())
        tmp = bpy.data.meshes.new("_curl")
        bm_s.to_mesh(tmp); bm_s.free()
        bm.from_mesh(tmp); bpy.data.meshes.remove(tmp)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(f"{prefix}_Hair_Curls")
    bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new(f"{prefix}_Hair_Curls", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(make_mat(f"Mat_{prefix}_Curls", os.path.join(ACC_DIR, "hair_curls_256.png"), roughness=0.95, spec=0.05))
    bind_rigid_head(obj, arm_obj, mw)


def add_accessory_beanie(arm_obj, body_obj, lm, prefix):
    """Delyk Desosa: gorro/touca preta 100% justa e arredondada ao crânio (zero abas abertas!)."""
    mw = body_obj.matrix_world
    mwi = mw.inverted()
    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.verify()
    cx, cy, z_hair, z_top = lm["cx"], lm["cy"], lm["hairline_z"], lm["top_z"]
    u_s, v_s = 18, 9
    rings = []
    for vi in range(v_s + 1):
        tv = vi / v_s
        phi = tv * (math.pi * 0.50)
        ring = []
        for ui in range(u_s):
            th = 2.0 * math.pi * ui / u_s
            sx, sy, sz = math.sin(phi) * math.cos(th), math.sin(phi) * math.sin(th), math.cos(phi)
            # Curva justa e ligeiramente recolhida na borda inferior (silhueta real de gorro!)
            rim_tuck = 1.0 - (0.06 * max(0.0, (tv - 0.72) / 0.28))
            wx = cx + sx * 0.084 * rim_tuck
            wy = cy + 0.014 + sy * (0.088 if sy < 0 else 0.100) * rim_tuck
            wz = (z_hair - 0.008) + sz * 0.078
            if sy < -0.25 and wz < z_hair - 0.006:
                wz = z_hair - 0.006
            ring.append((bm.verts.new(mwi @ Vector((wx, wy, wz))), ui / u_s, tv))
        rings.append(ring)
    for vi in range(v_s):
        for ui in range(u_s):
            un = (ui + 1) % u_s
            f = bm.faces.new([rings[vi][ui][0], rings[vi][un][0], rings[vi + 1][un][0], rings[vi + 1][ui][0]])
            f.smooth = True
            for l, (_, u, v) in zip(f.loops, [rings[vi][ui], rings[vi][un], rings[vi + 1][un], rings[vi + 1][ui]]):
                l[uv_l].uv = (u * 2.0, v * 1.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(f"{prefix}_Beanie")
    bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new(f"{prefix}_Beanie", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(make_mat(f"Mat_{prefix}_Beanie", os.path.join(ACC_DIR, "beanie_rib_256.png"), roughness=0.94, spec=0.05))
    bind_rigid_head(obj, arm_obj, mw)


def add_accessory_back_locks(arm_obj, body_obj, lm, prefix):
    """Delyk Desosa: rastas/mechas curtas escuras saindo por baixo do gorro atrás até à nuca."""
    mw = body_obj.matrix_world
    mwi = mw.inverted()
    rng = random.Random(22)
    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.verify()
    cx, cy, z_hair = lm["cx"], lm["cy"], lm["hairline_z"]
    for i in range(14):
        u_t = (i / 13.0) * 2.0 - 1.0
        ang = u_t * 1.25
        rx, ry = 0.068 * math.sin(ang), 0.078 * math.cos(ang)
        z0 = z_hair - 0.022
        zt = 1.488 + 0.024 * abs(u_t) + rng.uniform(-0.012, 0.010)
        rad = rng.uniform(0.010, 0.0125)
        pts = [
            Vector((cx + rx, cy + ry, z0)),
            Vector((cx + rx * 1.15, cy + ry + 0.018, (z0 + zt) * 0.5)),
            Vector((cx + rx * 1.28, cy + ry + 0.036, zt)),
        ]
        add_tube(bm, uv_l, pts, [rad, rad * 1.02, rad * 0.85], mwi, sides=4, u_seed=rng.random())
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(f"{prefix}_Back_Locks")
    bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new(f"{prefix}_Back_Locks", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(make_mat(f"Mat_{prefix}_Locks", os.path.join(OUT_ROOT, "nero_real", "hair_dreadlocks_512.png"), roughness=0.92, spec=0.05))
    bind_rigid_head(obj, arm_obj, mw)


def add_accessory_hood_down(arm_obj, body_obj, prefix, tex_file):
    """Capuz caído atrás sobre os ombros/nuca (Santana azul-marinho, Delyk branco)."""
    mw = body_obj.matrix_world
    mwi = mw.inverted()
    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.verify()
    # Arco de tecido drapeado atrás da gola
    rows, cols = 6, 10
    grid = []
    for r in range(rows + 1):
        tr = r / rows
        row = []
        for c in range(cols + 1):
            tc = c / cols
            ang = (tc * 2.0 - 1.0) * 1.15
            wx = 0.004 + math.sin(ang) * (0.115 * (1.0 - tr * 0.35))
            wy = 0.052 + math.cos(ang) * 0.058 + 0.068 * math.sin(tr * math.pi * 0.85)
            wz = 1.466 - tr * 0.145 + 0.022 * math.cos(ang)
            row.append((bm.verts.new(mwi @ Vector((wx, wy, wz))), tc, tr))
        grid.append(row)
    for r in range(rows):
        for c in range(cols):
            f = bm.faces.new([grid[r][c][0], grid[r][c + 1][0], grid[r + 1][c + 1][0], grid[r + 1][c][0]])
            f.smooth = True
            for l, (_, u, v) in zip(f.loops, [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]]):
                l[uv_l].uv = (u, v)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(f"{prefix}_Hood_Down")
    bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new(f"{prefix}_Hood_Down", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(make_mat(f"Mat_{prefix}_HoodDown", os.path.join(ACC_DIR, tex_file), roughness=0.92, spec=0.06))
    transfer_body_weights(obj, body_obj, arm_obj, mw)


def add_accessory_silver_chain(arm_obj, body_obj, prefix):
    """Delyk Desosa: corrente prateada em V sobre a T-shirt preta + pendente 3D."""
    mw = body_obj.matrix_world
    mwi = mw.inverted()
    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.verify()
    pts = []
    segs = 14
    for i in range(segs + 1):
        t = (i / segs) * 2.0 - 1.0  # -1..+1
        wx = 0.004 + t * 0.066
        wz = 1.240 + (t * t) * 0.195
        wy = ray_front_y(body_obj, wx, wz, -0.155) - 0.016
        pts.append(Vector((wx, wy, wz)))
    add_tube(bm, uv_l, pts, [0.0045] * len(pts), mwi, sides=4)
    # Pendente prateado no centro
    py = ray_front_y(body_obj, 0.004, 1.218, -0.155) - 0.019
    bm_p = bmesh.new()
    bmesh.ops.create_cube(bm_p, size=1.0)
    for v in bm_p.verts:
        v.co = mwi @ Vector((0.004 + v.co.x * 0.018, py + v.co.y * 0.008, 1.218 + v.co.z * 0.032))
    tmp = bpy.data.meshes.new("_pend")
    bm_p.to_mesh(tmp); bm_p.free()
    bm.from_mesh(tmp); bpy.data.meshes.remove(tmp)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(f"{prefix}_Chain")
    bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new(f"{prefix}_Chain", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(make_mat(f"Mat_{prefix}_Chain", color=(0.82, 0.85, 0.89, 1.0), roughness=0.28, spec=0.65, metallic=0.85))
    transfer_body_weights(obj, body_obj, arm_obj, mw)


def add_accessory_hood_up(arm_obj, body_obj, lm, prefix, tex_file):
    """Capuz levantado anatómico em cúpula esférica suave (zero aspeto de balde/cilindro reto!)."""
    mw = body_obj.matrix_world
    mwi = mw.inverted()
    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.verify()
    cx, cy, z_top, z_neck = lm["cx"], lm["cy"], lm["top_z"], lm["neck_z"]
    cz_hood = 1.608

    # Gerar cúpula esférica em volta da cabeça (sem aresta frontal reta!), aberta apenas para o rosto (-Y)
    u_seg, v_seg = 18, 11
    grid = []
    for vi in range(v_seg + 1):
        tv = vi / v_seg  # 0 = topo/coroa do capuz, 1 = base junto aos ombros/gola
        phi = tv * (math.pi * 0.80)
        row = []
        for ui in range(u_seg + 1):
            tu = ui / u_seg
            # ang = 0 => +Y (costas!), ±0.66*pi => contorna exatamente as bochechas deixando a cara descoberta!
            ang = (tu * 2.0 - 1.0) * (math.pi * 0.66)
            sx = math.sin(phi) * math.sin(ang)
            sy = math.sin(phi) * math.cos(ang)
            sz = math.cos(phi)

            # Volume realista de capuz (arredondado em cima, ligeiro pano caído atrás!)
            rx = 0.098
            ry_back = 0.126
            ry_front = 0.098
            rz = 0.124
            wx = cx + sx * rx
            wy = cy + 0.020 + sy * (ry_back if sy > 0 else ry_front)
            wz = cz_hood + sz * rz
            # Drape suave para os ombros na parte inferior
            if tv > 0.72:
                drape = (tv - 0.72) / 0.28
                wz = max(z_neck - 0.008, wz - drape * 0.028)
                wy += drape * 0.012
                wx += math.sin(ang) * drape * 0.018
            row.append((bm.verts.new(mwi @ Vector((wx, wy, wz))), tu, tv))
        grid.append(row)

    for vi in range(v_seg):
        for ui in range(u_seg):
            f = bm.faces.new([grid[vi][ui][0], grid[vi][ui + 1][0], grid[vi + 1][ui + 1][0], grid[vi + 1][ui][0]])
            f.smooth = True
            for l, (_, u, v) in zip(f.loops, [grid[vi][ui], grid[vi][ui + 1], grid[vi + 1][ui + 1], grid[vi + 1][ui]]):
                l[uv_l].uv = (u * 1.5, v * 1.5)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(f"{prefix}_Hood_Up")
    bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new(f"{prefix}_Hood_Up", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(make_mat(f"Mat_{prefix}_HoodUp", os.path.join(ACC_DIR, tex_file), roughness=0.90, spec=0.07))
    sol = obj.modifiers.new("Solidify", type="SOLIDIFY")
    sol.thickness = 0.007
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=sol.name)

    obj.matrix_world = mw.copy()
    vg_h = obj.vertex_groups.new(name="head")
    vg_n = obj.vertex_groups.new(name="neck")
    vg_c = obj.vertex_groups.new(name="chest")
    for v in obj.data.vertices:
        wz = (mw @ v.co).z
        if wz >= 1.52:
            vg_h.add([v.index], 1.0, "REPLACE")
        elif wz >= 1.468:
            t = (wz - 1.468) / (1.52 - 1.468)
            vg_h.add([v.index], t, "REPLACE")
            vg_n.add([v.index], 1.0 - t, "REPLACE")
        else:
            vg_n.add([v.index], 0.65, "REPLACE")
            vg_c.add([v.index], 0.35, "REPLACE")
    obj.parent = arm_obj
    obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()
    obj.modifiers.new("Armature", type="ARMATURE").object = arm_obj


def add_accessory_glasses(arm_obj, body_obj, lm, prefix):
    """DJ Samuka: óculos retangulares finos 3D apoiados exatamente sobre os olhos e ponte do nariz!"""
    mw = body_obj.matrix_world
    mwi = mw.inverted()
    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.verify()
    cx = lm["cx"]
    ez = lm["eye_z"] + 0.006
    fy = lm["cy"] - 0.100
    ear_y = lm["ear_y"] + 0.006

    for side in (-1.0, 1.0):
        lx_in = cx + side * 0.009
        lx_out = cx + side * 0.048
        lz_top = ez + 0.013
        lz_bot = ez - 0.012
        loop = [
            Vector((lx_in, fy, lz_top)),
            Vector((lx_out, fy + 0.005, lz_top)),
            Vector((lx_out, fy + 0.005, lz_bot)),
            Vector((lx_in, fy, lz_bot)),
            Vector((lx_in, fy, lz_top)),
        ]
        add_tube(bm, uv_l, loop, [0.0024] * len(loop), mwi, sides=4)
        arm_pts = [Vector((lx_out, fy + 0.005, ez + 0.005)), Vector((cx + side * 0.072, ear_y, ez + 0.006))]
        add_tube(bm, uv_l, arm_pts, [0.0022, 0.0020], mwi, sides=4)
    bridge = [Vector((cx - 0.009, fy - 0.002, ez + 0.004)), Vector((cx + 0.009, fy - 0.002, ez + 0.004))]
    add_tube(bm, uv_l, bridge, [0.0024, 0.0024], mwi, sides=4)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(f"{prefix}_Glasses")
    bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new(f"{prefix}_Glasses", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(make_mat(f"Mat_{prefix}_Glasses", color=(0.14, 0.14, 0.16, 1.0), roughness=0.30, spec=0.6, metallic=0.65))
    bind_rigid_head(obj, arm_obj, mw)


def add_accessory_crossbody_bag(arm_obj, body_obj, prefix):
    """YuriNR5: alça diagonal do ombro direito ao quadril esquerdo + mala xadrez castanha!"""
    mw = body_obj.matrix_world
    mwi = mw.inverted()
    bm_bag = bmesh.new()
    uv_b = bm_bag.loops.layers.uv.verify()

    # Mala mensageiro castanha xadrez pousada atrás/ao lado da anca esquerda (-X ou +X conforme yuri.mp4 00:12!)
    bm_box = bmesh.new()
    bmesh.ops.create_cube(bm_box, size=1.0)
    b_uv = bm_box.loops.layers.uv.verify()
    bag_center = Vector((-0.175, 0.145, 0.960))
    for v in bm_box.verts:
        # 26 cm larg x 9 cm prof x 24 cm alt
        lx = v.co.x * 0.24
        ly = v.co.y * 0.088
        lz = v.co.z * 0.22
        # Ligeira rotação encostada à anca
        ang = math.radians(-22)
        rx = lx * math.cos(ang) - ly * math.sin(ang)
        ry = lx * math.sin(ang) + ly * math.cos(ang)
        v.co = mwi @ (bag_center + Vector((rx, ry, lz)))
    for f in bm_box.faces:
        for l, uv in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
            l[b_uv].uv = uv
    tmp = bpy.data.meshes.new("_ybag")
    bm_box.to_mesh(tmp); bm_box.free()
    bm_bag.from_mesh(tmp); bpy.data.meshes.remove(tmp)
    bmesh.ops.recalc_face_normals(bm_bag, faces=bm_bag.faces)
    me_b = bpy.data.meshes.new(f"{prefix}_Crossbody_Bag")
    bm_bag.to_mesh(me_b); bm_bag.free()
    bag_obj = bpy.data.objects.new(f"{prefix}_Crossbody_Bag", me_b)
    bpy.context.scene.collection.objects.link(bag_obj)
    bag_obj.data.materials.append(make_mat(f"Mat_{prefix}_Bag", os.path.join(ACC_DIR, "bag_yuri_256.png"), roughness=0.88, spec=0.06))
    transfer_body_weights(bag_obj, body_obj, arm_obj, mw)

    # Alça preta diagonal (ombro direito +X -> frente peito -> anca esquerda -X -> costas)
    bm_s = bmesh.new()
    s_uv = bm_s.loops.layers.uv.verify()
    pts_front = [
        Vector(( 0.112, -0.015, 1.442)),
        Vector(( 0.068, -0.160, 1.320)),
        Vector(( 0.000, -0.170, 1.190)),
        Vector((-0.090, -0.156, 1.072)),
        Vector((-0.162, -0.025, 1.015)),
        Vector((-0.185,  0.115, 1.020)),
    ]
    pts_back = [
        Vector(( 0.118,  0.000, 1.448)),
        Vector(( 0.068,  0.155, 1.310)),
        Vector((-0.045,  0.168, 1.145)),
        Vector((-0.150,  0.150, 1.035)),
    ]
    add_tube(bm_s, s_uv, pts_front, [0.012] * len(pts_front), mwi, sides=4)
    add_tube(bm_s, s_uv, pts_back, [0.012] * len(pts_back), mwi, sides=4)
    bmesh.ops.recalc_face_normals(bm_s, faces=bm_s.faces)
    me_s = bpy.data.meshes.new(f"{prefix}_Bag_Strap")
    bm_s.to_mesh(me_s); bm_s.free()
    strap_obj = bpy.data.objects.new(f"{prefix}_Bag_Strap", me_s)
    bpy.context.scene.collection.objects.link(strap_obj)
    strap_obj.data.materials.append(make_mat(f"Mat_{prefix}_Strap", color=(0.09, 0.08, 0.08, 1.0), roughness=0.86, spec=0.06))
    transfer_body_weights(strap_obj, body_obj, arm_obj, mw)


def build_member(manifest_path, head_mode="v3"):
    with open(manifest_path, "r", encoding="utf-8") as f:
        m = json.load(f)
    mid = m["id"]
    prefix = m["mesh_prefix"]
    out_dir = os.path.join(OUT_ROOT, mid)
    os.makedirs(out_dir, exist_ok=True)
    print(f"\n================ BUILDING {m['name'].upper()} ({mid}, head_mode={head_mode}) ================")

    # 1. Gerar body atlas 1024x1024 (ou reutilizar congelado em v2-frozen)
    if head_mode != "v2-frozen":
        subprocess.run([BLENDER_PY, ASSETS_PY, "body", manifest_path], check=True)
    else:
        print(f"[{mid}] Reusing frozen v2 body atlas.")

    # 2. Preparar cena Blender em REST POSE
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=BASE_GLB)
    arm_obj = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
    body_obj = [o for o in bpy.data.objects if o.type == "MESH" and len(o.data.vertices) > 200][0]
    for o in list(bpy.data.objects):
        if o.type == "MESH" and o != body_obj and o.name.lower().startswith("icosphere"):
            bpy.data.objects.remove(o, do_unlink=True)
    arm_obj.data.pose_position = "REST"
    bpy.context.view_layer.update()

    body_png = os.path.join(out_dir, f"{mid}_body_1024.png")
    body_obj.data.materials.clear()
    body_obj.data.materials.append(make_mat(f"Mat_{prefix}_Body", body_png, roughness=0.92, spec=0.08))

    prepare_body_mesh(body_obj)

    # 2. Selecionar construtor da cabeça (v2-frozen / v3 / v4)
    if SCRIPT_DIR not in sys.path:
        sys.path.insert(0, SCRIPT_DIR)
    if head_mode == "v2-frozen":
        head_obj, lm = build_head(arm_obj, body_obj, m, manifest_path, reuse_existing_tex=True)
    elif head_mode == "v5":
        from build_head_v5 import build_head_v5
        head_obj, lm = build_head_v5(arm_obj, body_obj, mid, prefix)
    elif head_mode == "v4":
        from build_head_v4 import build_head_v4
        head_obj, lm = build_head_v4(arm_obj, body_obj, mid, prefix)
    else:
        from build_head_v3 import build_head_v3
        head_obj, lm = build_head_v3(arm_obj, body_obj, mid, prefix)

    # 3. Acessórios 3D específicos
    for acc in m.get("accessories", []):
        if acc == "curls_short":
            add_accessory_curls(arm_obj, body_obj, lm, prefix)
        elif acc == "beanie_black":
            add_accessory_beanie(arm_obj, body_obj, lm, prefix)
        elif acc == "back_locks":
            add_accessory_back_locks(arm_obj, body_obj, lm, prefix)
        elif acc == "hood_down_navy":
            add_accessory_hood_down(arm_obj, body_obj, prefix, "hood_navy_256.png")
        elif acc == "hood_down_white":
            add_accessory_hood_down(arm_obj, body_obj, prefix, "hood_white_256.png")
        elif acc == "silver_chain":
            add_accessory_silver_chain(arm_obj, body_obj, prefix)
        elif acc == "hood_up_black":
            add_accessory_hood_up(arm_obj, body_obj, lm, prefix, "hood_black_256.png")
        elif acc == "hood_up_olive":
            add_accessory_hood_up(arm_obj, body_obj, lm, prefix, "hood_olive_256.png")
        elif acc == "glasses_rect":
            add_accessory_glasses(arm_obj, body_obj, lm, prefix)
        elif acc == "crossbody_bag":
            add_accessory_crossbody_bag(arm_obj, body_obj, prefix)

    # 4. Restaurar POSE, guardar .blend e exportar .glb
    arm_obj.data.pose_position = "POSE"
    bpy.context.view_layer.update()
    blend_p = os.path.join(out_dir, f"{mid}_real.blend")
    glb_p = os.path.join(out_dir, f"{mid}_real.glb")
    bpy.ops.wm.save_as_mainfile(filepath=blend_p)
    bpy.ops.export_scene.gltf(
        filepath=glb_p, export_format="GLB", export_image_format="JPEG",
        export_image_quality=88, export_skins=True, export_animations=True,
        export_apply=False, export_yup=True,
    )
    print(f"[{mid}] Exported {glb_p} ({os.path.getsize(glb_p)/1024:.1f} KB)")


def main():
    argv = sys.argv
    head_mode = "v3"
    targets = []
    if "--" in argv:
        extra = argv[argv.index("--") + 1:]
        i = 0
        while i < len(extra):
            if extra[i] == "--head-mode" and i + 1 < len(extra):
                head_mode = extra[i + 1]
                i += 2
            else:
                targets.append(extra[i])
                i += 1
    if not targets:
        targets = [
            os.path.join(SCRIPT_DIR, "manifests", f"manifest_{x}.json")
            for x in ("santana", "delyk", "samuka", "yuri")
        ]
    for mp in targets:
        build_member(mp, head_mode=head_mode)


if __name__ == "__main__":
    main()
