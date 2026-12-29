"""
Re-importa os 5 `.glb` v3 (Nero, Santana, Delyk Desosa, DJ Samuka, YuriNR5) no Blender 5.3.1,
audita ossos (21 exatos, zero neutral_bone), animação `01_andar`, altura, triângulos e KB,
e gera 2 folhas de Checkpoint Visual:
  1. checkpoint_v3_caras_antes_depois.jpg
     (5 colunas: NERO | SANTANA | DELYK | SAMUKA | YURI;
      4 linhas: Antes Frente | Depois Frente | Antes Perfil | Depois Perfil)
  2. checkpoint_v3_corpos_5.jpg
     (os 5 membros de corpo inteiro lado a lado!)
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
BEFORE_DIR = os.path.join(OUT_ROOT, "_before_v2")
ART_DIR = r"C:\Users\Tomas\.gemini\antigravity\brain\cda5d2f1-2c31-4b55-af27-cb7d4439ed4f"

CHARS = [
    ("nero",    "nero_real", "1. NERO"),
    ("santana", "santana",   "2. SANTANA"),
    ("delyk",   "delyk",     "3. DELYK DESOSA"),
    ("samuka",  "samuka",    "4. DJ SAMUKA"),
    ("yuri",    "yuri",      "5. YURI NR5"),
]


def setup_lights():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("V3World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.17, 0.18, 0.22, 1.0)
        bg.inputs[1].default_value = 1.08
    for name, energy, col, rot_deg in [
        ("Key",  2.8, (1.00, 0.96, 0.91), (50, 8, -26)),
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
    cw, ch = 360, 420
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 17)
        font_lbl = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 14)
    except Exception:
        font = ImageFont.load_default()
        font_lbl = font

    # Folha 4 linhas x 5 colunas (Antes Frente / Depois Frente / Antes Perfil / Depois Perfil)
    lbl_w = 136
    sheet_ba = Image.new("RGB", (lbl_w + cw * 5 + 60, ch * 4 + 90), (14, 16, 20))
    dba = ImageDraw.Draw(sheet_ba)

    row_labels = [
        ("ANTES\n(v2 Frente)", (220, 140, 120)),
        ("DEPOIS\n(v3 Frente)", (110, 235, 150)),
        ("ANTES\n(v2 Perfil)", (220, 140, 120)),
        ("DEPOIS\n(v3 Perfil)", (110, 235, 150)),
    ]
    for ri, (rt, col_c) in enumerate(row_labels):
        ry0 = 40 + ri * (ch + 10)
        dba.rectangle([8, ry0, lbl_w - 2, ry0 + ch], fill=(24, 27, 34))
        dba.multiline_text((18, ry0 + ch // 2 - 20), rt, fill=col_c, font=font)

    # Folha corpos inteiros 5 colunas
    bw, bh = 360, 560
    sheet_body = Image.new("RGB", (bw * 5 + 60, bh + 60), (16, 18, 22))
    dbody = ImageDraw.Draw(sheet_body)

    print("=== AUDITORIA V3 (5 PERSONAGENS RE-IMPORTADOS) ===")
    for ci, (short_id, folder, title) in enumerate(CHARS):
        out_dir = os.path.join(OUT_ROOT, folder)
        glb_name = "nero_real.glb" if folder == "nero_real" else f"{folder}_real.glb"
        glb_p = os.path.join(out_dir, glb_name)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=glb_p)
        setup_lights()

        meshes = [o for o in bpy.data.objects if o.type == "MESH" and not o.name.lower().startswith("icosphere")]
        arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
        arm = arms[0] if arms else None
        bones = [b.name for b in arm.data.bones] if arm else []
        acts = [a.name for a in bpy.data.actions]
        tris = sum(sum(len(p.vertices) - 2 for p in m.data.polygons) for m in meshes)
        head_tris = sum(sum(len(p.vertices) - 2 for p in m.data.polygons) for m in meshes if "head" in m.name.lower())
        kb = os.path.getsize(glb_p) / 1024.0

        bpy.context.view_layer.update()
        pts = [m.matrix_world @ Vector(c) for m in meshes for c in m.bound_box]
        xs, ys, zs = [p.x for p in pts], [p.y for p in pts], [p.z for p in pts]
        cx, cy = (min(xs) + max(xs)) * 0.5, (min(ys) + max(ys)) * 0.5
        z_min, z_max = min(zs), max(zs)
        h = z_max - z_min
        print(f"  {folder:9s}: {kb:5.1f} KB | total={tris:4d} tris (head={head_tris:3d}) | bones={len(bones)} (neutral={'neutral_bone' in bones}) | acts={acts} | h={h:.3f}m")

        scene = bpy.context.scene
        scene.render.engine = "BLENDER_EEVEE"
        scene.render.resolution_x = cw
        scene.render.resolution_y = ch
        scene.render.image_settings.file_format = "PNG"
        scene.view_settings.view_transform = "Standard"
        scene.eevee.taa_render_samples = 16

        cam_d = bpy.data.cameras.new("Cam")
        cam_o = bpy.data.objects.new("Cam", cam_d)
        scene.collection.objects.link(cam_o)
        scene.camera = cam_o

        head_z = z_min + h * 0.895
        mid_z = z_min + h * 0.50

        # Render rosto, perfil e corpo inteiro
        cam_o.location = Vector((cx, cy - 0.68, head_z + 0.01)); cam_d.lens = 74
        point_cam(cam_o, (cx, cy, head_z))
        fp_r = os.path.join(out_dir, "_v3_rosto.png")
        scene.render.filepath = fp_r
        bpy.ops.render.render(write_still=True)

        cam_o.location = Vector((cx - 0.90, cy - 0.08, head_z - 0.05)); cam_d.lens = 58
        point_cam(cam_o, (cx, cy, head_z - 0.05))
        fp_p = os.path.join(out_dir, "_v3_perfil.png")
        scene.render.filepath = fp_p
        bpy.ops.render.render(write_still=True)

        scene.render.resolution_x = bw
        scene.render.resolution_y = bh
        cam_o.location = Vector((cx, cy - 3.05, mid_z + 0.03)); cam_d.lens = 52
        point_cam(cam_o, (cx, cy, mid_z))
        fp_f = os.path.join(out_dir, "_v3_frente.png")
        scene.render.filepath = fp_f
        bpy.ops.render.render(write_still=True)

        x0 = lbl_w + 8 + ci * (cw + 10)
        dba.rectangle([x0, 8, x0 + cw, 34], fill=(28, 32, 40))
        dba.text((x0 + 8, 12), f"{title} ({kb:.0f} KB · {tris}t)", fill=(244, 246, 250), font=font_lbl)

        # Colar Antes/Depois
        before_r = Image.open(os.path.join(BEFORE_DIR, f"{short_id}_rosto.png")).convert("RGB").resize((cw, ch), Image.LANCZOS)
        after_r = Image.open(fp_r).convert("RGB")
        before_p = Image.open(os.path.join(BEFORE_DIR, f"{short_id}_perfil.png")).convert("RGB").resize((cw, ch), Image.LANCZOS)
        after_p = Image.open(fp_p).convert("RGB")

        for ri, im in enumerate((before_r, after_r, before_p, after_p)):
            ry0 = 40 + ri * (ch + 10)
            sheet_ba.paste(im, (x0, ry0))

        bx0 = 10 + ci * (bw + 10)
        dbody.rectangle([bx0, 10, bx0 + bw, 38], fill=(28, 32, 40))
        dbody.text((bx0 + 10, 14), f"{title}  ({kb:.0f} KB · {tris} tris)", fill=(244, 246, 250), font=font_lbl)
        sheet_body.paste(Image.open(fp_f).convert("RGB"), (bx0, 42))

    p_ba = os.path.join(OUT_ROOT, "checkpoint_v3_caras_antes_depois.jpg")
    p_bd = os.path.join(OUT_ROOT, "checkpoint_v3_corpos_5.jpg")
    sheet_ba.save(p_ba, quality=92)
    sheet_body.save(p_bd, quality=92)
    print(f"Saved: {p_ba}\nSaved: {p_bd}")

    if os.path.isdir(ART_DIR):
        shutil.copy2(p_ba, os.path.join(ART_DIR, "checkpoint_v3_caras_antes_depois.jpg"))
        shutil.copy2(p_bd, os.path.join(ART_DIR, "checkpoint_v3_corpos_5.jpg"))


if __name__ == "__main__":
    main()
