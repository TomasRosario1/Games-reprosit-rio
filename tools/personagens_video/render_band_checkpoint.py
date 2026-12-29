"""
Auditoria e Renderização do Checkpoint Visual Conjunto dos 4 restantes membros da banda:
- Re-importa santana_real.glb, delyk_real.glb, samuka_real.glb e yuri_real.glb no Blender 5.3.1.
- Confirma 21 ossos exatos (ZERO neutral_bone), animação `01_andar`, altura, triângulos e KB.
- Renderiza 2 folhas conjuntas (4 colunas: SANTANA | DELYK DESOSA | DJ SAMUKA | YURINR5):
  1. checkpoint_banda_4_frente_rosto.jpg (Close-up do Rosto em cima + Frente Corpo Inteiro em baixo)
  2. checkpoint_banda_4_perfil_costas.jpg (Perfil em cima + Costas em baixo)
"""
import math
import os
import shutil
import sys
import bpy
from mathutils import Vector

user_site = os.path.expanduser(r"~\AppData\Roaming\Python\Python313\site-packages")
if os.path.isdir(user_site) and user_site not in sys.path:
    sys.path.append(user_site)

from PIL import Image, ImageDraw, ImageFont

OUT_ROOT = r"T:\Games-reprosit-rio\tools\personagens_video\out"
ART_DIR = r"C:\Users\Tomas\.gemini\antigravity\brain\cda5d2f1-2c31-4b55-af27-cb7d4439ed4f"

ORDER = [
    ("santana", "1. SANTANA"),
    ("delyk",   "2. DELYK DESOSA"),
    ("samuka",  "3. DJ SAMUKA"),
    ("yuri",    "4. YURI NR5"),
]


def setup_lights():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("BandCPWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.17, 0.18, 0.22, 1.0)
        bg.inputs[1].default_value = 1.08
    for name, energy, col, rot_deg in [
        ("Key",  2.9, (1.00, 0.96, 0.91), (50, 8, -26)),
        ("Fill", 1.5, (0.86, 0.91, 1.00), (58, 0, 140)),
        ("Rim",  1.1, (1.00, 0.93, 0.82), (68, 0, 180)),
    ]:
        ld = bpy.data.lights.new(name, type="SUN")
        ld.energy = energy
        ld.color = col
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)


def point_cam(cam_obj, target):
    cam_obj.rotation_euler = (Vector(target) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()


def main():
    tw, th = 420, 520
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 18)
    except Exception:
        font = ImageFont.load_default()

    sheet_fr = Image.new("RGB", (tw * 4 + 50, th * 2 + 80), (16, 18, 22))
    d_fr = ImageDraw.Draw(sheet_fr)
    sheet_pb = Image.new("RGB", (tw * 4 + 50, th * 2 + 80), (16, 18, 22))
    d_pb = ImageDraw.Draw(sheet_pb)

    print("=== AUDITORIA BANDA (RE-IMPORTADA) ===")
    for col, (mid, title) in enumerate(ORDER):
        out_dir = os.path.join(OUT_ROOT, mid)
        glb_p = os.path.join(out_dir, f"{mid}_real.glb")
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=glb_p)
        setup_lights()

        meshes = [o for o in bpy.data.objects if o.type == "MESH" and not o.name.lower().startswith("icosphere")]
        arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
        arm = arms[0] if arms else None
        bones = [b.name for b in arm.data.bones] if arm else []
        acts = [a.name for a in bpy.data.actions]
        tris = sum(sum(len(p.vertices) - 2 for p in m.data.polygons) for m in meshes)
        kb = os.path.getsize(glb_p) / 1024.0

        bpy.context.view_layer.update()
        pts = [m.matrix_world @ Vector(c) for m in meshes for c in m.bound_box]
        xs, ys, zs = [p.x for p in pts], [p.y for p in pts], [p.z for p in pts]
        cx, cy = (min(xs) + max(xs)) * 0.5, (min(ys) + max(ys)) * 0.5
        z_min, z_max = min(zs), max(zs)
        h = z_max - z_min
        print(f"  {mid:8s}: {kb:5.1f} KB | {tris:4d} tris | bones={len(bones)} (neutral={'neutral_bone' in bones}) | acts={acts} | h={h:.3f}m | meshes={[m.name for m in meshes]}")

        scene = bpy.context.scene
        scene.render.engine = "BLENDER_EEVEE"
        scene.render.resolution_x = tw
        scene.render.resolution_y = th
        scene.render.image_settings.file_format = "PNG"
        scene.view_settings.view_transform = "Standard"
        scene.eevee.taa_render_samples = 16

        cam_d = bpy.data.cameras.new("Cam")
        cam_o = bpy.data.objects.new("Cam", cam_d)
        scene.collection.objects.link(cam_o)
        scene.camera = cam_o

        head_z = z_min + h * 0.895
        mid_z = z_min + h * 0.50

        views = [
            ("rosto",  (cx, cy - 0.68, head_z + 0.01), (cx, cy, head_z), 74),
            ("frente", (cx, cy - 3.05, mid_z + 0.03),  (cx, cy, mid_z),  52),
            ("perfil", (cx - 0.90, cy - 0.08, head_z - 0.05), (cx, cy, head_z - 0.05), 58),
            ("costas", (cx, cy + 3.05, mid_z + 0.04),  (cx, cy, mid_z + 0.04), 52),
        ]
        fps = {}
        for k, loc, tgt, lens in views:
            cam_o.location = Vector(loc)
            cam_d.lens = lens
            point_cam(cam_o, tgt)
            fp = os.path.join(out_dir, f"_cp_{k}.png")
            scene.render.filepath = fp
            bpy.ops.render.render(write_still=True)
            fps[k] = fp

        x0 = 10 + col * (tw + 10)
        # Sheet 1: rosto em cima, frente corpo inteiro em baixo
        d_fr.rectangle([x0, 10, x0 + tw, 36], fill=(28, 32, 40))
        d_fr.text((x0 + 10, 13), f"{title}  ({kb:.0f} KB · {tris} tris)", fill=(242, 245, 248), font=font)
        sheet_fr.paste(Image.open(fps["rosto"]).convert("RGB"), (x0, 38))
        sheet_fr.paste(Image.open(fps["frente"]).convert("RGB"), (x0, 46 + th))

        # Sheet 2: perfil em cima, costas em baixo
        d_pb.rectangle([x0, 10, x0 + tw, 36], fill=(28, 32, 40))
        d_pb.text((x0 + 10, 13), f"{title} · PERFIL / COSTAS", fill=(242, 245, 248), font=font)
        sheet_pb.paste(Image.open(fps["perfil"]).convert("RGB"), (x0, 38))
        sheet_pb.paste(Image.open(fps["costas"]).convert("RGB"), (x0, 46 + th))

    p_fr = os.path.join(OUT_ROOT, "checkpoint_banda_4_frente_rosto.jpg")
    p_pb = os.path.join(OUT_ROOT, "checkpoint_banda_4_perfil_costas.jpg")
    sheet_fr.save(p_fr, quality=92)
    sheet_pb.save(p_pb, quality=92)
    print(f"Saved: {p_fr}")
    print(f"Saved: {p_pb}")

    if os.path.isdir(ART_DIR):
        shutil.copy2(p_fr, os.path.join(ART_DIR, "checkpoint_banda_4_frente_rosto.jpg"))
        shutil.copy2(p_pb, os.path.join(ART_DIR, "checkpoint_banda_4_perfil_costas.jpg"))


if __name__ == "__main__":
    main()
