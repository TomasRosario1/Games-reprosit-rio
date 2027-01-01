"""
Construtor da cabeça v5 (EXCLUSIVO para Delyk Desosa, DJ Samuka e Yuri NR5):
- Reutiliza a malha simétrica de 618 tris (SIMPLE + Smooth 0.22 + symmetrize -X + Decimate simétrico)
- ADICIONA duas conchas de orelha 3D discretas e simétricas (+24 tris/orelha -> ~666 tris total!)
  com UV dedicado nas duas ilhas superiores livres do atlas 1024x1024 (sem esticamento nem leak!)
- Invoca face_pipeline_v5.py project (zero espelhamento frontal, textura 360° dos doadores
  + temperatura/sombras reais do perfil + barba rala no maxilar + orelhas mistas em LAB!)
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
PIPE_V5_PY = os.path.join(SCRIPT_DIR, "face_pipeline_v5.py")
BLENDER_PY = r"C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe"

# As orelhas 3D usam material dedicado ({id}_ear_v5_256.png, 256x256) com UV [0..1] completo — zero colisão!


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
    bsdf.inputs["Roughness"].default_value = 0.91
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.06
    img = bpy.data.images.load(img_path, check_existing=True)
    tex_n = nt.nodes.new("ShaderNodeTexImage")
    tex_n.image = img
    nt.links.new(tex_n.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out_n.inputs["Surface"])
    return mat


def add_sculpted_ear_shells(bm, uv_layer, cx, ear_y, ear_z, outset_m=0.012, base_half_x=0.069, scale_ear=1.0):
    """
    Adiciona duas conchas de orelha 3D discretas (24 tris/orelha = 48 tris total) diretamente no bmesh:
      - 8 vértices na base fundidos dentro da lateral do crânio (zero fresta!)
      - 8 vértices na hélix externa (silhueta anatómica inclinada ~14° para trás)
      - 1 vértice central recuado formando a cavidade da concha (sombra 3D real sob luz lateral!)
    UVs mapeados diretamente nas ilhas dedicadas EAR_UV_RECT_R / EAR_UV_RECT_L (110x150 px).
    """
    # (dy_rel_front_neg, dz_rel_up_pos, out_factor) — frente/trágus à esquerda (-Y), hélix atrás (+Y)
    loop_pts = [
        (-0.0105,  0.0205, 0.52),  # topo frente (mais arredondado!)
        ( 0.0010,  0.0255, 0.86),  # topo hélix
        ( 0.0130,  0.0170, 1.02),  # trás superior
        ( 0.0145,  0.0005, 0.92),  # trás meio
        ( 0.0110, -0.0145, 0.72),  # trás inferior
        ( 0.0015, -0.0245, 0.48),  # lóbulo fundo
        (-0.0085, -0.0185, 0.34),  # lóbulo frente
        (-0.0120,  0.0020, 0.42),  # trágus / meio frente
    ]
    n_pts = len(loop_pts)
    dy_min, dy_max = -0.016 * scale_ear, 0.019 * scale_ear
    dz_min, dz_max = -0.029 * scale_ear, 0.030 * scale_ear
    size = 1023.0

    def map_ear_uv(dy_val, dz_val, side):
        # u_local: 0 = frente/trágus (-Y), 1 = hélix traseira (+Y) — mesma orientação para AMBAS as orelhas!
        u_loc = max(0.03, min(0.97, (dy_val - dy_min) / max(dy_max - dy_min, 1e-4)))
        v_loc = max(0.03, min(0.97, (dz_val - dz_min) / max(dz_max - dz_min, 1e-4)))
        return (u_loc, v_loc)

    tilt = math.radians(14.0)
    ct, st = math.cos(tilt), math.sin(tilt)
    ear_vert_indices = []
    for side in (1.0, -1.0):
        base_vs = []
        rim_vs = []
        rim_uvs = []
        base_uvs = []
        for dy0, dz0, out_f in loop_pts:
            # Rotação ligeira para trás (+Y no topo)
            dy = (dy0 * ct + dz0 * st) * scale_ear
            dz = (-dy0 * st + dz0 * ct) * scale_ear
            xb = cx + side * base_half_x
            xr = cx + side * (base_half_x + 0.005 + outset_m * out_f)
            # Base ligeiramente mais estreita em Y/Z para ligar suave ao crânio
            bv = bm.verts.new((xb, ear_y + dy * 0.90, ear_z + dz * 0.92))
            rv = bm.verts.new((xr, ear_y + dy, ear_z + dz))
            base_vs.append(bv)
            rim_vs.append(rv)
            base_uvs.append(map_ear_uv(dy * 0.90, dz * 0.92, side))
            rim_uvs.append(map_ear_uv(dy, dz, side))

        cv = bm.verts.new((cx + side * (base_half_x + 0.005 + outset_m * 0.22), ear_y + 0.001 * scale_ear, ear_z + 0.001 * scale_ear))
        c_uv = map_ear_uv(0.001 * scale_ear, 0.001 * scale_ear, side)

        created_faces = []
        for i in range(n_pts):
            ni = (i + 1) % n_pts
            if side > 0:
                f1 = bm.faces.new((base_vs[i], base_vs[ni], rim_vs[ni]))
                f2 = bm.faces.new((base_vs[i], rim_vs[ni], rim_vs[i]))
                f3 = bm.faces.new((rim_vs[i], rim_vs[ni], cv))
                f_uvs = [
                    (base_uvs[i], base_uvs[ni], rim_uvs[ni]),
                    (base_uvs[i], rim_uvs[ni], rim_uvs[i]),
                    (rim_uvs[i], rim_uvs[ni], c_uv),
                ]
            else:
                f1 = bm.faces.new((base_vs[ni], base_vs[i], rim_vs[ni]))
                f2 = bm.faces.new((rim_vs[ni], base_vs[i], rim_vs[i]))
                f3 = bm.faces.new((rim_vs[ni], rim_vs[i], cv))
                f_uvs = [
                    (base_uvs[ni], base_uvs[i], rim_uvs[ni]),
                    (rim_uvs[ni], base_uvs[i], rim_uvs[i]),
                    (rim_uvs[ni], rim_uvs[i], c_uv),
                ]
            for f, uvs in zip((f1, f2, f3), f_uvs):
                f.smooth = True
                f.material_index = 1
                for lp, uv in zip(f.loops, uvs):
                    lp[uv_layer].uv = uv
                created_faces.append(f)

        # Garantir normais apontando para fora do centro da cabeça (+X / -X)!
        bmesh.ops.recalc_face_normals(bm, faces=created_faces)
        avg_nx = sum(f.normal.x for f in created_faces) / len(created_faces)
        if avg_nx * side < 0.0:
            bmesh.ops.reverse_faces(bm, faces=created_faces)

        ear_vert_indices.extend(v for v in base_vs + rim_vs + [cv])
    return ear_vert_indices


def build_head_v5(arm_obj, body_obj, char_id, mesh_prefix):
    out_dir = os.path.join(OUT_ROOT, char_id)
    os.makedirs(out_dir, exist_ok=True)
    spec_json = os.path.join(SCRIPT_DIR, "manifests", f"v5_spec_{char_id}.json")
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

    ear_y_eff = float(spec.get("ear_y_world", target_cy + (0.218 - 0.06) * SCALE))
    ear_z_eff = float(spec.get("ear_z_world", fz(10.340)))
    ear_outset = float(spec.get("ear_outset_m", 0.012))
    ear_scale = float(spec.get("ear_scale", 1.0))

    lm = {
        "cx": target_cx, "cy": target_cy, "half_width": 0.080,
        "neck_z": z_min_h, "chin_z": z_chin, "lips_z": z_lips,
        "nose_z": z_nose, "eye_z": z_eye, "brow_z": z_brow,
        "hairline_z": z_hair, "top_z": z_max_h,
        "ear_z": ear_z_eff, "ear_y": ear_y_eff,
    }
    geom_json = os.path.join(out_dir, "_head_geom_v5.json")
    head_png = os.path.join(out_dir, f"{char_id}_head_v5_1024.png")
    head_jpg = os.path.join(out_dir, f"{char_id}_head_v5_1024.jpg")
    # Exportar apenas a cabeça base para rasterização UV (antes de acrescentar as ilhas das orelhas 3D!)
    with open(geom_json, "w", encoding="utf-8") as f:
        json.dump({
            "verts": [[float(v.co.x), float(v.co.y), float(v.co.z)] for v in bm.verts],
            "normals": [[float(v.normal.x), float(v.normal.y), float(v.normal.z)] for v in bm.verts],
            "tris": geom_tris,
            "landmarks": lm,
        }, f)

    subprocess.run([BLENDER_PY, PIPE_V5_PY, "project", spec_json, geom_json, head_png, head_jpg], check=True)

    # Adicionar as duas conchas de orelha 3D discretas (com UV dedicado nas ilhas EAR_UV_RECT_R/L!)
    add_sculpted_ear_shells(
        bm, uv_layer,
        cx=target_cx, ear_y=ear_y_eff, ear_z=ear_z_eff,
        outset_m=ear_outset, base_half_x=float(spec.get("ear_base_half_x", 0.068)),
        scale_ear=ear_scale,
    )
    bm.normal_update()

    ear_png = os.path.join(out_dir, f"{char_id}_ear_v5_256.png")
    tmp_obj.data.materials.clear()
    tmp_obj.data.materials.append(make_head_material(f"Mat_{mesh_prefix}_Head", head_png))
    tmp_obj.data.materials.append(make_head_material(f"Mat_{mesh_prefix}_Ear", ear_png))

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
    print(f"[{char_id}] Built {mesh_prefix}_Head v5: {len(tmp_obj.data.vertices)} verts | {h_tris} tris (3D EARS + 360 TEXTURE)")
    return tmp_obj, lm
