"""
Construtor da cabeça v4 (EXCLUSIVO para Delyk Desosa, DJ Samuka e YuriNR5):
- Malha v3 simétrica de 618 tris (SIMPLE + Smooth 0.22 + symmetrize X + Decimate simétrico)
- UV frontal ponderado (65% da largura 1024x1024 dedicada à cara + orelhas)
- Invoca face_pipeline_v4.py project (ZERO espelhamento, LAB local, cotas canónicas Nero v3!)
- Mantém 21 ossos exatos (ZERO neutral_bone) e acessórios nas posições atuais!
"""
import json
import math
import os
import subprocess
import bpy
import bmesh
from mathutils import Vector

SCRIPT_DIR = r"T:\Games-reprosit-rio\tools\personagens_video"
OUT_ROOT = os.path.join(SCRIPT_DIR, "out")
HEAD_SRC_GLB = r"T:\Games-reprosit-rio\web\assets\characters\base\personagem_f_base.glb"
PIPE_V4_PY = os.path.join(SCRIPT_DIR, "face_pipeline_v4.py")
BLENDER_PY = r"C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe"


def angle_to_weighted_u(ang):
    a_deg = math.degrees(ang)
    if abs(a_deg) <= 95.0:
        return 0.5 + (a_deg / 95.0) * 0.325
    if a_deg > 95.0:
        return 0.825 + ((a_deg - 95.0) / 85.0) * 0.155
    return 0.175 - ((-a_deg - 95.0) / 85.0) * 0.155


def make_head_material(name, img_path):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.92
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.06
    img = bpy.data.images.load(img_path, check_existing=True)
    tex_n = nt.nodes.new("ShaderNodeTexImage")
    tex_n.image = img
    nt.links.new(tex_n.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out_n.inputs["Surface"])
    return mat


def build_head_v4(arm_obj, body_obj, char_id, mesh_prefix):
    out_dir = os.path.join(OUT_ROOT, char_id)
    os.makedirs(out_dir, exist_ok=True)
    spec_json = os.path.join(SCRIPT_DIR, "manifests", f"v4_spec_{char_id}.json")
    with open(spec_json, "r", encoding="utf-8") as f:
        spec = json.load(f)
    sc = spec.get("mesh_sculpt", {})
    jaw_scale = float(sc.get("jaw_scale", 0.075))
    brow_push = float(sc.get("brow_push", 0.0012)) * 0.45
    chin_push = float(sc.get("chin_push", 0.0026))
    nose_push = float(sc.get("nose_push", 0.0018)) * 0.55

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
    bmesh.ops.remove_doubles(bm_src, verts=bm_src.verts, dist=0.015)

    SCALE = 0.148
    src_base_z = 9.34
    target_cx = 0.004
    target_cy = -0.044
    target_base_z = 1.440

    def fz(rz):
        return target_base_z + (rz - src_base_z) * SCALE

    for v in bm_src.verts:
        v.co = Vector(((v.co.x - cx_f) * SCALE, (v.co.y - 0.06) * SCALE, (v.co.z - src_base_z) * SCALE))

    bmesh.ops.symmetrize(bm_src, input=bm_src.verts[:] + bm_src.edges[:] + bm_src.faces[:], direction="-X", dist=0.002)
    bmesh.ops.recalc_face_normals(bm_src, faces=bm_src.faces)
    tmp_me = bpy.data.meshes.new(f"{mesh_prefix}_Head")
    bm_src.to_mesh(tmp_me)
    bm_src.free()
    tmp_obj = bpy.data.objects.new(f"{mesh_prefix}_Head", tmp_me)
    bpy.context.scene.collection.objects.link(tmp_obj)

    sub = tmp_obj.modifiers.new("Subsurf", type="SUBSURF")
    sub.subdivision_type = "SIMPLE"
    sub.levels = 1
    sub.render_levels = 1
    bpy.ops.object.select_all(action="DESELECT")
    tmp_obj.select_set(True)
    bpy.context.view_layer.objects.active = tmp_obj
    bpy.ops.object.modifier_apply(modifier=sub.name)

    sm = tmp_obj.modifiers.new("Smooth", type="SMOOTH")
    sm.factor = 0.22
    sm.iterations = 1
    bpy.ops.object.modifier_apply(modifier=sm.name)

    cur_tris = sum(len(p.vertices) - 2 for p in tmp_obj.data.polygons)
    if cur_tris > 660:
        dec = tmp_obj.modifiers.new("Decimate", type="DECIMATE")
        dec.ratio = 620.0 / float(cur_tris)
        if hasattr(dec, "use_symmetry"):
            dec.use_symmetry = True
            dec.symmetry_axis = "X"
        bpy.ops.object.modifier_apply(modifier=dec.name)

    bm = bmesh.new()
    bm.from_mesh(tmp_obj.data)
    bmesh.ops.symmetrize(bm, input=bm.verts[:] + bm.edges[:] + bm.faces[:], direction="-X", dist=0.001)
    for v in bm.verts:
        v.co += Vector((target_cx, target_cy, target_base_z))
    bm.verts.ensure_lookup_table()

    z_brow, z_eye, z_nose, z_lips, z_chin, z_hair = fz(10.480), fz(10.335), fz(10.114), fz(9.885), fz(9.635), fz(10.745)
    for v in bm.verts:
        p = v.co
        dx, dy, z = p.x - target_cx, p.y - target_cy, p.z
        if z_chin - 0.015 < z < z_nose + 0.010 and dy < 0.015:
            tz = max(0.0, min(1.0, 1.0 - abs(z - (z_chin + 0.036)) / 0.052))
            p.x = target_cx + dx * (1.0 + jaw_scale * tz)
        if abs(z - z_brow) < 0.022 and dy < -0.040 and abs(dx) < 0.052:
            p.y -= brow_push * (1.0 - abs(z - z_brow) / 0.022) * (1.0 - abs(dx) / 0.052)
        if z_nose - 0.014 < z < z_eye + 0.020 and dy < -0.068 and abs(dx) < 0.024:
            p.y -= nose_push * (1.0 - abs(dx) / 0.024)
        if abs(z - z_chin) < 0.024 and dy < -0.030 and abs(dx) < 0.034:
            p.y -= chin_push * (1.0 - abs(z - z_chin) / 0.024) * (1.0 - abs(dx) / 0.034)

    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    bm.faces.ensure_lookup_table()
    bm.faces.index_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = True
    bm.normal_update()

    uv_layer = bm.loops.layers.uv.verify()
    zs_all = [v.co.z for v in bm.verts]
    z_min_h, z_max_h = min(zs_all), max(zs_all)
    geom_tris = []
    for f in bm.faces:
        lus, lvs = [], []
        for l in f.loops:
            p = l.vert.co
            ang = math.atan2(p.x - target_cx, -(p.y - (target_cy + 0.012)))
            lus.append(angle_to_weighted_u(ang))
            lvs.append(0.04 + ((p.z - z_min_h) / max(z_max_h - z_min_h, 0.01)) * 0.92)
        if max(lus) - min(lus) > 0.5:
            if sum(1 for u in lus if u >= 0.5) >= 2:
                lus = [u + 1.0 if u < 0.5 else u for u in lus]
            else:
                lus = [u - 1.0 if u >= 0.5 else u for u in lus]
        for l, u, v in zip(f.loops, lus, lvs):
            l[uv_layer].uv = (max(0.008, min(0.992, u)), max(0.015, min(0.985, v)))
        if len(f.verts) == 3:
            geom_tris.append({
                "v": [l.vert.index for l in f.loops],
                "uv": [[float(l[uv_layer].uv.x), float(l[uv_layer].uv.y)] for l in f.loops],
            })

    lm = {
        "cx": target_cx, "cy": target_cy, "half_width": 0.080,
        "neck_z": z_min_h, "chin_z": z_chin, "lips_z": z_lips,
        "nose_z": z_nose, "eye_z": z_eye, "brow_z": z_brow,
        "hairline_z": z_hair, "top_z": z_max_h,
        "ear_z": fz(10.340), "ear_y": target_cy + (0.218 - 0.06) * SCALE,
    }
    geom_json = os.path.join(out_dir, "_head_geom_v4.json")
    head_png = os.path.join(out_dir, f"{char_id}_head_v4_1024.png")
    head_jpg = os.path.join(out_dir, f"{char_id}_head_v4_1024.jpg")
    with open(geom_json, "w", encoding="utf-8") as f:
        json.dump({
            "verts": [[float(v.co.x), float(v.co.y), float(v.co.z)] for v in bm.verts],
            "normals": [[float(v.normal.x), float(v.normal.y), float(v.normal.z)] for v in bm.verts],
            "tris": geom_tris,
            "landmarks": lm,
        }, f)

    subprocess.run([BLENDER_PY, PIPE_V4_PY, "project", spec_json, geom_json, head_png, head_jpg], check=True)

    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    for v in bm.verts:
        v.co = mw_inv @ v.co
    bm.to_mesh(tmp_obj.data)
    bm.free()
    tmp_obj.data.update()
    tmp_obj.matrix_world = mw.copy()

    while len(tmp_obj.data.uv_layers) > 1:
        tmp_obj.data.uv_layers.remove(tmp_obj.data.uv_layers[-1])
    tmp_obj.data.uv_layers[0].active = True
    tmp_obj.data.uv_layers[0].active_render = True
    tmp_obj.data.materials.clear()
    tmp_obj.data.materials.append(make_head_material(f"Mat_{mesh_prefix}_Head", head_png))

    vg_c = tmp_obj.vertex_groups.new(name="chest")
    vg_n = tmp_obj.vertex_groups.new(name="neck")
    vg_h = tmp_obj.vertex_groups.new(name="head")
    for v in tmp_obj.data.vertices:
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

    tmp_obj.parent = arm_obj
    tmp_obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()
    tmp_obj.modifiers.new("Armature", type="ARMATURE").object = arm_obj

    h_tris = sum(len(p.vertices) - 2 for p in tmp_obj.data.polygons)
    print(f"[{char_id}] Built {mesh_prefix}_Head v4: {len(tmp_obj.data.vertices)} verts | {h_tris} tris (UNMIRRORED CANON LOCK)")
    return tmp_obj, lm
