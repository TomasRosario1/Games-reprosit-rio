"""
Fase 3 — Construtor Híbrido 3D do Nero no Blender 5.3.1 (headless):
1. Importa personagem_m_andar.glb e ativa pose_position = 'REST'.
2. Remove os 130 triângulos do boné vermelho original, fecha/arredonda a calote craniana
   e a testa descoberta (com UV limpo de pele na testa e raiz escura no topo).
3. Afina subtilmente a largura do nariz (~10%) e maxilares/queixo (~8%) para o rosto real do Nero.
4. Cria sub-malha separada `Nero_Hair_Dreadlocks` (~800–1.050 tris, 100% rígida no osso `head`):
   - Camada 1: base craniana entrançada com hairline reta limpa acima da testa e contorno
               que deixa as orelhas/brinco 100% visíveis.
   - Camada 2: 14 rastas laterais (7 Esq + 7 Dir) contornando atrás/lado das orelhas até aos ombros.
   - Camada 3: 20 rastas traseiras (2 níveis: nuca + coroa) em cascata até à gola do casaco.
5. Cria sub-malhas híbridas da roupa:
   - `Nero_Jacket_Lapels`: gola levantada + lapelas abertas de cabedal preto (pesos transferidos).
   - `Nero_Scarf`: 2 faixas verticais de cachecol preto + etiqueta cinzenta #8f949a (pesos transferidos).
6. Restaura `pose_position = 'POSE'`, guarda `nero_real.blend` e exporta `nero_real.glb` (JPEG q=88).
"""
import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Matrix

BASE_GLB = r"T:\Games-reprosit-rio\web\assets\characters\base\personagem_m_andar.glb"
OUT_DIR = r"T:\Games-reprosit-rio\tools\personagens_video\out\nero_real"
ATLAS_PNG = os.path.join(OUT_DIR, "nero_real_1024.png")
HAIR_PNG = os.path.join(OUT_DIR, "hair_dreadlocks_512.png")
SCARF_PNG = os.path.join(OUT_DIR, "scarf_nero_256.png")
OUT_BLEND = os.path.join(OUT_DIR, "nero_real.blend")
OUT_GLB = os.path.join(OUT_DIR, "nero_real.glb")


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


def make_leather_material(name, atlas_img_path):
    return make_lambert_material(name, atlas_img_path, roughness=0.78, spec=0.14)


def remove_cap_and_refine_face(mesh_obj):
    """Remove os triângulos do boné, fecha o crânio/testa e afina subtilmente nariz/maxilar."""
    mw = mesh_obj.matrix_world
    mw_inv = mw.inverted()
    head_vg = mesh_obj.vertex_groups.get("head")
    if head_vg is None:
        head_vg = mesh_obj.vertex_groups.new(name="head")
    head_vg_idx = head_vg.index

    # Guardar nome exato do UVMap original (CRÍTICO: nunca criar um 2º UVMap.001!)
    orig_uv_name = mesh_obj.data.uv_layers[0].name if mesh_obj.data.uv_layers else "UVMap"
    prev_verts_count_before = len(mesh_obj.data.vertices)
    bm = bmesh.new()
    bm.from_mesh(mesh_obj.data)
    bm.faces.ensure_lookup_table()
    bm.verts.ensure_lookup_table()
    uv_layer = bm.loops.layers.uv.get(orig_uv_name) or bm.loops.layers.uv.verify()

    # 1. Remover as faces do boné + a seta/beirada frontal residual da pala (em Z > 1.626 e Y < -0.082)!
    #    (Agora temos `Nero_Forehead_Skull` em pele por baixo para fechar 100% da testa!)
    cap_faces = []
    for f in bm.faces:
        us = [l[uv_layer].uv.x for l in f.loops]
        vs = [l[uv_layer].uv.y for l in f.loops]
        zs = [(mw @ v.co).z for v in f.verts]
        ys = [(mw @ v.co).y for v in f.verts]
        avg_u = sum(us) / len(us)
        avg_v = sum(vs) / len(vs)
        is_cap_uv = (0.65 < avg_u < 0.96 and avg_v < 0.18 and max(zs) > 1.56)
        is_visor_piece = (avg_u > 0.65 and avg_v < 0.21 and min(zs) > 1.640 and min(ys) < -0.075)
        if is_cap_uv or is_visor_piece:
            cap_faces.append(f)

    print(f"Removing {len(cap_faces)} cap faces...")
    bmesh.ops.delete(bm, geom=cap_faces, context="FACES")

    loose = [v for v in bm.verts if len(v.link_faces) == 0]
    if loose:
        bmesh.ops.delete(bm, geom=loose, context="VERTS")

    # 2. Afinação facial subtil (simétrica em torno de cx = 0.002):
    #    - Estreitar nariz (~10% em X) e maxilares/bochechas inferiores (~8% em X)
    bm.verts.ensure_lookup_table()
    head_cx = 0.002
    tuned = 0
    for v in bm.verts:
        w = mw @ v.co
        if 1.510 < w.z < 1.642 and w.y < -0.045 and abs(w.x - head_cx) < 0.095:
            dx = w.x - head_cx
            scale_x = 1.0
            if 1.572 < w.z < 1.622 and w.y < -0.090 and abs(dx) < 0.045:
                t = 1.0 - abs(dx) / 0.045
                scale_x = min(scale_x, 1.0 - 0.11 * t)
            if 1.520 < w.z < 1.592 and w.y < -0.050:
                tz = max(0.0, min(1.0, 1.0 - abs(w.z - 1.556) / 0.038))
                ty = max(0.0, min(1.0, (-0.050 - w.y) / 0.055))
                scale_x = min(scale_x, 1.0 - 0.085 * tz * ty)
            if scale_x < 0.999:
                w.x = head_cx + dx * scale_x
                v.co = mw_inv @ w
                tuned += 1
    print(f"Tuned {tuned} facial vertices (slimmer nose & jaw).")

    # Aplicar alterações ao corpo SEM mexer nos nomes de UV layers nem chamar recalc_face_normals no corpo inteiro!
    bm.to_mesh(mesh_obj.data)
    bm.free()

    # Remover qualquer UV layer extra acidental (manter SÓ `orig_uv_name` ativo para render!)
    while len(mesh_obj.data.uv_layers) > 1:
        mesh_obj.data.uv_layers.remove(mesh_obj.data.uv_layers[-1])
    mesh_obj.data.uv_layers[0].active = True
    mesh_obj.data.uv_layers[0].active_render = True

    # Garantir que nenhum vértice do corpo fica sem peso (elimina neutral_bone!)
    for v in mesh_obj.data.vertices:
        if sum(g.weight for g in v.groups) < 0.001:
            head_vg.add([v.index], 1.0, "REPLACE")
    mesh_obj.data.update()


def add_dread_tube(bm, uv_layer, points_world, radii, mw_inv, sides=5, u_seed=0.0):
    """Adiciona uma mecha de rasta orgânica (tubo de 5 lados com ponta afunilada fechada)."""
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
            ang = (2.0 * math.pi * s) / sides + u_seed * 0.5
            offset = (binorm * math.cos(ang) + norm * math.sin(ang)) * r
            co_local = mw_inv @ (pt + offset)
            ring.append(bm.verts.new(co_local))
        rings.append(ring)

    # Faces laterais
    for i in range(n_pts - 1):
        v0 = i / max(1, n_pts - 1)
        v1 = (i + 1) / max(1, n_pts - 1)
        for s in range(sides):
            sn = (s + 1) % sides
            u0 = u_seed + s / sides
            u1 = u_seed + (s + 1) / sides
            f = bm.faces.new([rings[i][s], rings[i][sn], rings[i + 1][sn], rings[i + 1][s]])
            f.smooth = True
            uvs = [(u0, v0 * 2.2), (u1, v0 * 2.2), (u1, v1 * 2.2), (u0, v1 * 2.2)]
            for l, uv in zip(f.loops, uvs):
                l[uv_layer].uv = uv

    # Fechar ponta inferior arredondada
    tip_dir = (points_world[-1] - points_world[-2]).normalized()
    tip_v = bm.verts.new(mw_inv @ (points_world[-1] + tip_dir * radii[-1] * 0.85))
    for s in range(sides):
        sn = (s + 1) % sides
        f = bm.faces.new([rings[-1][s], rings[-1][sn], tip_v])
        f.smooth = True
        for l in f.loops:
            l[uv_layer].uv = (u_seed + 0.5, 2.3)

    # Fechar raiz
    try:
        rf = bm.faces.new(list(reversed(rings[0])))
        for l in rf.loops:
            l[uv_layer].uv = (u_seed + 0.25, 0.0)
    except ValueError:
        pass


def build_forehead_skull(arm_obj, body_obj, body_mat):
    """
    Constrói uma testa + calote craniana fechada em pele real do Nero (100% rígida no osso `head`),
    eliminando completamente qualquer fenda entre as sobrancelhas e a hairline das rastas!
    """
    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=1.0)
    for v in bm.verts:
        sx, sy, sz = v.co.x, v.co.y, v.co.z
        # Elipsoide anatómico justo atrás da linha das sobrancelhas (nunca tapa os olhos!)
        wx = 0.002 + sx * 0.070
        wy = -0.012 + sy * (0.080 if sy < 0 else 0.092)
        wz = 1.658 + sz * 0.064
        if sy < -0.20 and wz < 1.634:
            wz = 1.634
        if wz < 1.596:
            wz = 1.596
        v.co = mw_inv @ Vector((wx, wy, wz))

    # Mapear para o tom de pele exato e suave da bochecha/testa do Nero no atlas
    for f in bm.faces:
        f.smooth = True
        for l in f.loops:
            l[uv_layer].uv = (0.76, 0.28)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Nero_Forehead_Skull")
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new("Nero_Forehead_Skull", me)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = mw.copy()
    obj.data.materials.append(body_mat)

    vg = obj.vertex_groups.new(name="head")
    vg.add(list(range(len(me.vertices))), 1.0, "REPLACE")
    obj.parent = arm_obj
    obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()
    mod = obj.modifiers.new("Armature", type="ARMATURE")
    mod.object = arm_obj
    print(f"Built Nero_Forehead_Skull: {len(me.vertices)} verts, {len(me.polygons)} polys")
    return obj


def build_hair_dreadlocks(arm_obj, body_obj, hair_mat):
    """
    Constrói `Nero_Hair_Dreadlocks` em 3 camadas orgânicas (100% rígida no osso `head`):
    - Camada 1: calote craniana entrançada com hairline reta limpa acima da testa e contorno
                atrás/acima das orelhas (orelhas e brinco 100% visíveis!).
    - Camada 2: 14 rastas laterais (7 Esq + 7 Dir) caindo pelos lados até aos ombros/gola.
    - Camada 3: 22 rastas traseiras em 2 níveis (nuca + coroa) até ao topo da gola do casaco.
    """
    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    rng = random.Random(2026)

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    # Centro real do crânio (ligeiramente recuado para deixar a testa limpa e descoberta!)
    cx = 0.002
    cy = 0.002
    cz = 1.652

    # --- CAMADA 1: Calote craniana entrançada com hairline reta limpa na testa (otimizada: 14×7) ---
    u_seg, v_seg = 14, 7
    cap_verts = []
    for vi in range(v_seg + 1):
        t_v = vi / v_seg
        phi = t_v * (math.pi * 0.58)
        ring = []
        for ui in range(u_seg):
            theta = (2.0 * math.pi * ui) / u_seg  # -pi/2 = -Y (frente!), +pi/2 = +Y (costas!)
            sx = math.sin(phi) * math.cos(theta)
            sy = math.sin(phi) * math.sin(theta)
            sz = math.cos(phi)

            rx = 0.088
            ry_back = 0.102
            ry_front = 0.088
            rz = 0.088
            wx = cx + sx * rx
            wy = cy + sy * (ry_front if sy < 0 else ry_back)
            wz = cz + sz * rz

            # Hairline reta bem definida ACIMA das sobrancelhas (testa proporcional de 2-3 cm!)
            if sy < -0.10:
                front_w = min(1.0, (-sy - 0.10) / 0.45)
                hairline_z = 1.656
                if wz < hairline_z:
                    wz = hairline_z + (wz - hairline_z) * (1.0 - 0.96 * front_w)
                if wy < -0.052 and wz < 1.670:
                    wy = max(wy, -0.088)

            # Afastar sobre as orelhas (orelhas + brinco 100% visíveis!)
            if abs(sx) > 0.65 and -0.35 < sy < 0.16 and wz < 1.628:
                wz = 1.628

            # Descer suavemente atrás na nuca
            if sy > 0.32 and t_v > 0.62:
                wz -= (t_v - 0.62) * 0.14
                wy += (t_v - 0.62) * 0.012

            v = bm.verts.new(mw_inv @ Vector((wx, wy, wz)))
            ring.append((v, ui / u_seg, t_v))
        cap_verts.append(ring)

    for vi in range(v_seg):
        for ui in range(u_seg):
            un = (ui + 1) % u_seg
            v00, u00, tv00 = cap_verts[vi][ui]
            v01, u01, tv01 = cap_verts[vi][un]
            v11, u11, tv11 = cap_verts[vi + 1][un]
            v10, u10, tv10 = cap_verts[vi + 1][ui]
            f = bm.faces.new([v00, v01, v11, v10])
            f.smooth = True
            for l, uv in zip(f.loops, [(u00 * 3.0, tv00 * 2.0), (u01 * 3.0, tv01 * 2.0), (u11 * 3.0, tv11 * 2.0), (u10 * 3.0, tv10 * 2.0)]):
                l[uv_layer].uv = uv

    # --- CAMADA 2: Rastas laterais (6 Esq + 6 Dir) — RAÍZES EMBUTIDAS dentro da calote (zero pontas a espetar!) ---
    side_specs = [
        # (x_root, y_root, z_root, x_tip_extra, z_tip, radius, y_sway)
        (0.056, -0.022, 1.704, 0.044, 1.492, 0.0112, -0.010),
        (0.064, -0.008, 1.706, 0.048, 1.474, 0.0120,  0.002),
        (0.068,  0.010, 1.704, 0.050, 1.462, 0.0124,  0.014),
        (0.066,  0.030, 1.700, 0.050, 1.456, 0.0122,  0.022),
        (0.062,  0.048, 1.692, 0.046, 1.460, 0.0118,  0.026),
        (0.070,  0.004, 1.656, 0.032, 1.484, 0.0110,  0.016),
    ]
    for side in (-1.0, 1.0):
        for (xr, y0, z0, x_ext, zt, rad, ysw) in side_specs:
            pts = []
            rads = []
            segs = 4
            wob = rng.uniform(-0.004, 0.004)
            for s in range(segs + 1):
                t = s / segs
                z = z0 * (1.0 - t) + zt * t
                # Começa DENTRO da calote (xr≈0.056..0.070), sai em arco natural e pousa junto ao ombro!
                x_arch = xr + (x_ext + 0.016 * math.sin(t * math.pi * 0.7)) * (t ** 0.85)
                x = cx + side * (x_arch + wob * math.sin(t * math.pi))
                y = y0 + ysw * t + 0.020 * math.sin(t * math.pi * 0.8) + 0.010 * (t ** 2)
                if 1.54 < z < 1.62 and y < -0.016:
                    y = -0.016
                pts.append(Vector((x, y, z)))
                rads.append(rad * (0.95 + 0.08 * math.sin(t * math.pi) - 0.16 * (t ** 2)))
            add_dread_tube(bm, uv_layer, pts, rads, mw_inv, sides=4, u_seed=rng.random())

    # --- CAMADA 3: Rastas traseiras (2 níveis: 10 coroa + 8 nuca) — raízes embutidas na calote! ---
    n_crown = 10
    for i in range(n_crown):
        u_t = (i / (n_crown - 1)) * 2.0 - 1.0
        ang = u_t * 1.15
        rx_r = 0.056 * math.sin(ang)
        ry_r = 0.058 * math.cos(ang)
        z0 = 1.706 - 0.014 * (u_t ** 2)
        zt = 1.448 + 0.016 * abs(u_t) + rng.uniform(-0.012, 0.012)
        rad = rng.uniform(0.0112, 0.0132)
        sway_x = rng.uniform(-0.007, 0.007)
        pts = []
        rads = []
        segs = 4
        for s in range(segs + 1):
            t = s / segs
            z = z0 * (1.0 - t) + zt * t
            # Sai em curva suave da calote para trás, caindo em cascata sobre a gola do casaco
            out_t = t ** 0.78
            x = cx + rx_r * (1.0 + 0.92 * out_t) + sway_x * math.sin(t * math.pi)
            y = cy + ry_r + (0.068 * out_t) + 0.016 * math.sin(t * math.pi)
            pts.append(Vector((x, y, z)))
            rads.append(rad * (0.98 + 0.08 * math.sin(t * math.pi) - 0.16 * (t ** 2)))
        add_dread_tube(bm, uv_layer, pts, rads, mw_inv, sides=4, u_seed=rng.random())

    n_nape = 8
    for i in range(n_nape):
        u_t = (i / (n_nape - 1)) * 2.0 - 1.0
        ang = u_t * 1.00
        rx_r = 0.056 * math.sin(ang)
        ry_r = 0.072 * math.cos(ang)
        z0 = 1.648 - 0.010 * (u_t ** 2)
        zt = 1.444 + 0.018 * abs(u_t) + rng.uniform(-0.010, 0.010)
        rad = rng.uniform(0.0108, 0.0126)
        pts = []
        rads = []
        segs = 3
        for s in range(segs + 1):
            t = s / segs
            z = z0 * (1.0 - t) + zt * t
            x = cx + rx_r * (1.0 + 0.56 * t)
            y = cy + ry_r + 0.036 * (t ** 0.9)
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

    # Skinning 100% rígido no osso `head` (zero esticamento!)
    vg = obj.vertex_groups.new(name="head")
    vg.add(list(range(len(me.vertices))), 1.0, "REPLACE")
    obj.parent = arm_obj
    obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()
    mod = obj.modifiers.new("Armature", type="ARMATURE")
    mod.object = arm_obj
    print(f"Built Nero_Hair_Dreadlocks: {len(me.vertices)} verts, {len(me.polygons)} polys")
    return obj


def ray_front_surface_y(body_obj, wx, wz, fallback_y=-0.165):
    """Mede exatamente a coordenada Y frontal do corpo/casaco em REST via ray_cast."""
    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    orig_w = Vector((wx, -0.60, wz))
    dir_w = Vector((0.0, 1.0, 0.0))
    orig_l = mw_inv @ orig_w
    dir_l = (mw_inv.to_3x3() @ dir_w).normalized()
    ok, loc_l, _, _ = body_obj.ray_cast(orig_l, dir_l, distance=0.90)
    if ok:
        return (mw @ loc_l).y
    return fallback_y


def transfer_weights_from_body(target_obj, body_obj, arm_obj):
    """Parenta à armature e transfere pesos de skinning (`chest`/`spine`/`clavicle`) do corpo."""
    target_obj.parent = arm_obj
    target_obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()
    # Criar previamente os vertex groups relevantes
    for bname in ("spine", "chest", "neck", "clavicle.L", "clavicle.R"):
        if bname not in target_obj.vertex_groups:
            target_obj.vertex_groups.new(name=bname)
    dt = target_obj.modifiers.new("DataTransfer", type="DATA_TRANSFER")
    dt.object = body_obj
    dt.use_vert_data = True
    dt.data_types_verts = {"VGROUP_WEIGHTS"}
    dt.vert_mapping = "POLYINTERP_NEAREST"
    # Aplicar DataTransfer no objeto target
    bpy.ops.object.select_all(action="DESELECT")
    target_obj.select_set(True)
    bpy.context.view_layer.objects.active = target_obj
    bpy.ops.object.modifier_apply(modifier=dt.name)

    # Garantir que nenhum vértice fica sem peso (fallback 100% chest)
    chest_vg = target_obj.vertex_groups.get("chest")
    for v in target_obj.data.vertices:
        if sum(g.weight for g in v.groups) < 0.01:
            chest_vg.add([v.index], 1.0, "REPLACE")

    arm_mod = target_obj.modifiers.new("Armature", type="ARMATURE")
    arm_mod.object = arm_obj


def build_scarf(arm_obj, body_obj, scarf_mat):
    """
    Constrói `Nero_Scarf`: dois painéis verticais pretos caídos à frente da T-shirt branca
    com a etiqueta retangular cinzenta (#8f949a) mapeada na ponta inferior direita (fiel ao vídeo!).
    """
    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    # Dois painéis verticais (lado esquerdo do ecrã = -X, lado direito do ecrã = +X no personagem visto de frente!)
    # No Nerovideo2.mp4 a etiqueta cinzenta está na ponta inferior do lado DIREITO do ecrã (ou lado esquerdo do Nero, -X em Blender? Vamos pôr em -X: visto de frente em -Y, +X está à direita do ecrã!)
    panels = [
        # (x_center, width, z_top, z_bot, u0, u1)
        (-0.046, 0.056, 1.448, 0.995, 0.04, 0.44),  # lado esquerdo do ecrã (preto sólido)
        ( 0.048, 0.058, 1.448, 0.975, 0.52, 0.98),  # lado direito do ecrã (com etiqueta cinzenta!)
    ]
    rows = 10
    thickness = 0.008
    for (xc, width, z_top, z_bot, u0, u1) in panels:
        front_grid = []
        back_grid = []
        for r in range(rows + 1):
            t = r / rows  # 0=topo (gola), 1=ponta inferior
            z = z_top * (1.0 - t) + z_bot * t
            # Pequeno estreitamento/movimento orgânico em direção à ponta
            w_cur = width * (0.94 + 0.14 * t)
            x_shift = xc * (0.92 + 0.18 * math.sin(t * math.pi * 0.6))
            row_f = []
            row_b = []
            for c_i, c_frac in enumerate((-0.5, 0.0, 0.5)):
                wx = x_shift + c_frac * w_cur
                surf_y = ray_front_surface_y(body_obj, wx, z, fallback_y=-0.160)
                # Garantir afastamento mínimo limpo sobre a T-shirt branca (evita Z-fighting!)
                fy = surf_y - 0.015 - 0.004 * (1.0 - abs(c_frac) * 2.0)
                by = fy + thickness
                row_f.append((bm.verts.new(mw_inv @ Vector((wx, fy, z))), u0 + (u1 - u0) * (c_i / 2.0), 1.0 - t))
                row_b.append((bm.verts.new(mw_inv @ Vector((wx, by, z))), u0 + (u1 - u0) * (c_i / 2.0), 1.0 - t))
            front_grid.append(row_f)
            back_grid.append(row_b)

        # Faces frente, costas e laterais do cachecol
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
            # Bordas laterais
            for side_c, rev in ((0, True), (2, False)):
                verts = [front_grid[r][side_c][0], back_grid[r][side_c][0], back_grid[r + 1][side_c][0], front_grid[r + 1][side_c][0]]
                if rev:
                    verts.reverse()
                fe = bm.faces.new(verts)
                fe.smooth = True
                for l in fe.loops:
                    l[uv_layer].uv = (0.15, 0.5)

    # Volta discreta do cachecol SÓ ATRÁS do pescoço (cos(ang)>0 => +Y=COSTAS! Zero peça a atravessar a frente!)
    n_col = 8
    col_top, col_bot = [], []
    for i in range(n_col + 1):
        ang = -0.45 * math.pi + (i / n_col) * (0.90 * math.pi)
        wx = 0.002 + math.sin(ang) * 0.068
        wy = -0.010 + math.cos(ang) * 0.072
        col_top.append(bm.verts.new(mw_inv @ Vector((wx, wy, 1.446))))
        col_bot.append(bm.verts.new(mw_inv @ Vector((wx, wy, 1.416))))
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
    """
    Constrói `Nero_Jacket_Lapels`: gola levantada + lapelas subtis de cabedal preto aberto
    contornando o cachecol sobre a T-shirt branca (pesos transferidos do corpo).
    """
    mw = body_obj.matrix_world
    mw_inv = mw.inverted()
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    # Mapear para a zona limpa de cabedal preto no atlas 1024x1024 (costas: u 0.44..0.64, v 0.65..0.88 no Blender!)
    uv_u0, uv_u1, uv_v0, uv_v1 = 0.44, 0.62, 0.66, 0.88
    rows = 8
    thickness = 0.010

    for side in (-1.0, 1.0):
        outer_f, inner_f = [], []
        outer_b, inner_b = [], []
        for r in range(rows + 1):
            t = r / rows
            z = 1.454 * (1.0 - t) + 1.015 * t
            # Contorno aberto das abas do casaco com boa folga ao redor do cachecol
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
    # Remover eventuais helpers de osso invisíveis (icosphere) para manter GLB limpo!
    for o in list(bpy.data.objects):
        if o.type == "MESH" and o != body_obj and o.name.lower().startswith("icosphere"):
            bpy.data.objects.remove(o, do_unlink=True)

    # OBRIGATÓRIO: trabalhar em REST POSE para alinhamento 100% preciso em Three.js!
    arm_obj.data.pose_position = "REST"
    bpy.context.view_layer.update()

    # Aplicar novo atlas 1024x1024 ao corpo principal (mate difuso clássico)
    body_mat = make_lambert_material("Mat_Nero_Body", ATLAS_PNG, roughness=0.92, spec=0.08)
    body_obj.data.materials.clear()
    body_obj.data.materials.append(body_mat)

    hair_mat = make_lambert_material("Mat_Nero_Hair", HAIR_PNG, roughness=0.92, spec=0.06)
    scarf_mat = make_lambert_material("Mat_Nero_Scarf", SCARF_PNG, roughness=0.94, spec=0.05)
    leather_mat = make_leather_material("Mat_Nero_Lapels", ATLAS_PNG)

    # 1. Remover boné + afinar nariz/maxilar
    remove_cap_and_refine_face(body_obj)

    # 1b. Fechar testa + crânio em pele real do Nero (elimina qualquer fenda entre sobrancelhas e rastas!)
    build_forehead_skull(arm_obj, body_obj, body_mat)

    # 2. Sub-malha separada: rastas 3D (100% rígida no osso head)
    build_hair_dreadlocks(arm_obj, body_obj, hair_mat)

    # 3. Sub-malhas híbridas da roupa
    build_scarf(arm_obj, body_obj, scarf_mat)
    build_jacket_lapels(arm_obj, body_obj, leather_mat)

    # 4. Restaurar POSE e gravar .blend editável + exportar .glb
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
