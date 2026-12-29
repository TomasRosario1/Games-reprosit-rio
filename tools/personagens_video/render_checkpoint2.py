"""
Auditoria e Renderização do Checkpoint Visual 2 a partir do `nero_real.glb` RE-IMPORTADO:
1. Limpa a cena e importa `out/nero_real/nero_real.glb` (prova fiel do que o Three.js vai carregar!).
2. Imprime auditoria de sub-malhas, vértices, triângulos, ossos (21), animações (`01_andar`) e peso em KB.
3. Renderiza 2 folhas em BLENDER_EEVEE:
   - `checkpoint2_nero_3d.jpg`: Rosto + Hairline + Brinco | Frente Corpo Inteiro | Perfil + Rastas | Costas
   - `checkpoint2_teste_rotacao.jpg`: osso `head` rodado +28°, -28° e inclinado -18° (prova skinning 100% rígido!).
"""
import math
import os
import shutil
import sys
import bpy
from mathutils import Vector, Euler

user_site = os.path.expanduser(r"~\AppData\Roaming\Python\Python313\site-packages")
if os.path.isdir(user_site) and user_site not in sys.path:
    sys.path.append(user_site)

from PIL import Image, ImageDraw, ImageFont

OUT_DIR = r"T:\Games-reprosit-rio\tools\personagens_video\out\nero_real"
GLB_PATH = os.path.join(OUT_DIR, "nero_real.glb")
ART_DIR = r"C:\Users\Tomas\.gemini\antigravity\brain\cda5d2f1-2c31-4b55-af27-cb7d4439ed4f"


def setup_lights():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("CP2World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.16, 0.17, 0.21, 1.0)
        bg.inputs[1].default_value = 1.05

    lights = [
        ("Key",  2.8, (1.00, 0.96, 0.90), (52, 8, -28)),
        ("Fill", 1.5, (0.86, 0.91, 1.00), (58, 0, 140)),
        ("Rim",  1.1, (1.00, 0.92, 0.80), (68, 0, 180)),
    ]
    for name, energy, col, rot_deg in lights:
        ld = bpy.data.lights.new(name, type="SUN")
        ld.energy = energy
        ld.color = col
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)


def point_cam(cam_obj, target):
    d = Vector(target) - cam_obj.location
    cam_obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=GLB_PATH)
    setup_lights()

    # Remover eventuais icospheres de custom bone shapes da contagem
    meshes = [o for o in bpy.data.objects if o.type == "MESH" and not o.name.lower().startswith("icosphere")]
    arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    arm = arms[0] if arms else None

    print("=== AUDITORIA nero_real.glb (RE-IMPORTADO) ===")
    print(f"File size: {os.path.getsize(GLB_PATH)/1024:.1f} KB")
    print(f"Armatures: {len(arms)} | Bones: {len(arm.data.bones) if arm else 0}")
    print(f"Actions: {[a.name for a in bpy.data.actions]}")
    total_v, total_t = 0, 0
    for m in meshes:
        v = len(m.data.vertices)
        t = sum(len(p.vertices) - 2 for p in m.data.polygons)
        total_v += v
        total_t += t
        print(f"  SUBMESH {m.name:24s}: {v:4d} verts | {t:4d} tris | mats={[s.material.name for s in m.material_slots if s.material]}")
    print(f"TOTAL: {total_v} verts | {total_t} tris")

    # Bounds só das malhas do Nero
    bpy.context.view_layer.update()
    pts = [m.matrix_world @ Vector(c) for m in meshes for c in m.bound_box]
    xs, ys, zs = [p.x for p in pts], [p.y for p in pts], [p.z for p in pts]
    cx, cy = (min(xs) + max(xs)) * 0.5, (min(ys) + max(ys)) * 0.5
    z_min, z_max = min(zs), max(zs)
    h = z_max - z_min
    print(f"Bounds: X=[{min(xs):.3f},{max(xs):.3f}] Y=[{min(ys):.3f},{max(ys):.3f}] Z=[{z_min:.3f},{z_max:.3f}] h={h:.3f}")

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 560
    scene.render.resolution_y = 680
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "Standard"
    scene.eevee.taa_render_samples = 16

    cam_d = bpy.data.cameras.new("CP2Cam")
    cam_o = bpy.data.objects.new("CP2Cam", cam_d)
    scene.collection.objects.link(cam_o)
    scene.camera = cam_o

    head_z = z_min + h * 0.905
    mid_z = z_min + h * 0.50

    views = [
        ("rosto",  "1. ROSTO + HAIRLINE + BRINCO", (cx, cy - 0.66, head_z + 0.01), (cx, cy, head_z), 74),
        ("frente", "2. FRENTE CORPO INTEIRO",      (cx, cy - 3.05, mid_z + 0.03),  (cx, cy, mid_z),  52),
        ("perfil", "3. PERFIL + RASTAS + ORELHA",  (cx - 0.80, cy - 0.08, head_z - 0.05), (cx, cy, head_z - 0.06), 62),
        ("costas", "4. COSTAS + CASCATA RASTAS",   (cx, cy + 3.05, mid_z + 0.05),  (cx, cy, mid_z + 0.06), 52),
    ]

    rendered = []
    for k, title, loc, tgt, lens in views:
        cam_o.location = Vector(loc)
        cam_d.lens = lens
        point_cam(cam_o, tgt)
        fp = os.path.join(OUT_DIR, f"_cp2_{k}.png")
        scene.render.filepath = fp
        bpy.ops.render.render(write_still=True)
        rendered.append((title, fp))

    try:
        font_sm = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 17)
    except Exception:
        font_sm = ImageFont.load_default()

    tw, th = 560, 680
    sheet = Image.new("RGB", (tw * 2 + 30, th * 2 + 90), (16, 18, 22))
    draw = ImageDraw.Draw(sheet)
    for i, (title, fp) in enumerate(rendered):
        col, row = i % 2, i // 2
        x0, y0 = 10 + col * (tw + 10), 10 + row * (th + 40)
        draw.rectangle([x0, y0, x0 + tw, y0 + 28], fill=(28, 32, 40))
        draw.text((x0 + 12, y0 + 5), title, fill=(242, 245, 248), font=font_sm)
        sheet.paste(Image.open(fp).convert("RGB"), (x0, y0 + 28))
    cp2_path = os.path.join(OUT_DIR, "checkpoint2_v2_nero_3d.jpg")
    sheet.save(cp2_path, quality=92)
    print(f"Saved: {cp2_path}")

    # Teste de rotação do osso `head` (prova que o cabelo acompanha 100% sem fendas nem esticamento!)
    rot_rendered = []
    if arm and arm.pose and "head" in arm.pose.bones:
        # Limpar temporariamente a ação ativa para que a rotação manual da pose prevaleça no render!
        if arm.animation_data:
            arm.animation_data.action = None
        arm.data.pose_position = "POSE"
        hb = arm.pose.bones["head"]
        hb.rotation_mode = "XYZ"
        poses = [
            ("esq",  "CABECA +28 GRAUS (ESQ)",   Euler((0.0, 0.0, math.radians(28)), "XYZ")),
            ("dir",  "CABECA -28 GRAUS (DIR)",   Euler((0.0, 0.0, math.radians(-28)), "XYZ")),
            ("baixo","CABECA -18 GRAUS (BAIXO)", Euler((math.radians(18), 0.0, 0.0), "XYZ")),
        ]
        # Câmara 3/4 superior para ver testa, hairline e folga sobre a gola do casaco
        cam_o.location = Vector((cx + 0.50, cy - 0.85, head_z + 0.04))
        cam_d.lens = 64
        point_cam(cam_o, (cx, cy, head_z - 0.05))
        for k, title, eul in poses:
            hb.rotation_euler = eul
            bpy.context.view_layer.update()
            fp = os.path.join(OUT_DIR, f"_cp2_rot_{k}.png")
            scene.render.filepath = fp
            bpy.ops.render.render(write_still=True)
            rot_rendered.append((title, fp))

    sheet_r = Image.new("RGB", (tw * 3 + 40, th + 50), (16, 18, 22))
    draw_r = ImageDraw.Draw(sheet_r)
    for i, (title, fp) in enumerate(rot_rendered):
        x0, y0 = 10 + i * (tw + 10), 10
        draw_r.rectangle([x0, y0, x0 + tw, y0 + 28], fill=(28, 32, 40))
        draw_r.text((x0 + 12, y0 + 5), title, fill=(242, 245, 248), font=font_sm)
        sheet_r.paste(Image.open(fp).convert("RGB"), (x0, y0 + 28))
    cp2_rot_path = os.path.join(OUT_DIR, "checkpoint2_v2_teste_rotacao.jpg")
    sheet_r.save(cp2_rot_path, quality=92)
    print(f"Saved: {cp2_rot_path}")

    if os.path.isdir(ART_DIR):
        shutil.copy2(cp2_path, os.path.join(ART_DIR, "checkpoint2_v2_nero_3d.jpg"))
        shutil.copy2(cp2_rot_path, os.path.join(ART_DIR, "checkpoint2_v2_teste_rotacao.jpg"))
        if os.path.exists(os.path.join(OUT_DIR, "nero_head_1024.jpg")):
            shutil.copy2(os.path.join(OUT_DIR, "nero_head_1024.jpg"), os.path.join(ART_DIR, "nero_head_1024.jpg"))


if __name__ == "__main__":
    main()
