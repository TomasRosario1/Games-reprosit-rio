"""
Script Blender 5.x (headless) para sanity-check do Checkpoint Visual 1:
Importa personagem_m_andar.glb SEM alterar a malha, substitui apenas a textura
pelo novo atlas nero_real_1024.png e renderiza 4 vistas (Rosto, Frente, 3/4, Costas)
numa única folha checkpoint1_teste_rosto_3d.jpg usando iluminação difusa suave.
"""
import math
import os
import sys
import bpy
from mathutils import Vector

# Adicionar user site-packages caso queiramos PIL para compor a grelha
user_site = os.path.expanduser(r"~\AppData\Roaming\Python\Python313\site-packages")
if os.path.isdir(user_site) and user_site not in sys.path:
    sys.path.append(user_site)

from PIL import Image, ImageDraw, ImageFont

OUT_DIR = r"T:\Games-reprosit-rio\tools\personagens_video\out\nero_real"
BASE_GLB = r"T:\Games-reprosit-rio\web\assets\characters\base\personagem_m_andar.glb"
ATLAS_PNG = os.path.join(OUT_DIR, "nero_real_1024.png")
ART_DIR = r"C:\Users\Tomas\.gemini\antigravity\brain\cda5d2f1-2c31-4b55-af27-cb7d4439ed4f"


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_world_and_lights():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("PreviewWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.14, 0.15, 0.19, 1.0)
        bg.inputs[1].default_value = 1.0

    # Key light frontal quente suave (equivalente ao candeeiro da Pink Street)
    key_data = bpy.data.lights.new("KeyLight", type="SUN")
    key_data.energy = 2.6
    key_data.color = (1.0, 0.96, 0.90)
    key_obj = bpy.data.objects.new("KeyLight", key_data)
    scene.collection.objects.link(key_obj)
    key_obj.rotation_euler = (math.radians(52), math.radians(10), math.radians(-28))

    # Fill light fria para ver perfeitamente o lado e as costas
    fill_data = bpy.data.lights.new("FillLight", type="SUN")
    fill_data.energy = 1.35
    fill_data.color = (0.85, 0.90, 1.0)
    fill_obj = bpy.data.objects.new("FillLight", fill_data)
    scene.collection.objects.link(fill_obj)
    fill_obj.rotation_euler = (math.radians(60), math.radians(0), math.radians(145))

    # Rim light suave atrás
    rim_data = bpy.data.lights.new("RimLight", type="SUN")
    rim_data.energy = 0.9
    rim_data.color = (1.0, 0.92, 0.80)
    rim_obj = bpy.data.objects.new("RimLight", rim_data)
    scene.collection.objects.link(rim_obj)
    rim_obj.rotation_euler = (math.radians(70), math.radians(0), math.radians(180))


def apply_atlas(img_path):
    tex_img = bpy.data.images.load(img_path, check_existing=True)
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        for slot in obj.material_slots:
            mat = slot.material
            if not mat:
                continue
            mat.use_nodes = True
            nt = mat.node_tree
            nt.nodes.clear()
            out_n = nt.nodes.new("ShaderNodeOutputMaterial")
            bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
            bsdf.inputs["Roughness"].default_value = 0.92
            if "Specular IOR Level" in bsdf.inputs:
                bsdf.inputs["Specular IOR Level"].default_value = 0.12
            tex_n = nt.nodes.new("ShaderNodeTexImage")
            tex_n.image = tex_img
            nt.links.new(tex_n.outputs["Color"], bsdf.inputs["Base Color"])
            nt.links.new(bsdf.outputs["BSDF"], out_n.inputs["Surface"])


def point_camera_at(cam_obj, target):
    direction = Vector(target) - cam_obj.location
    rot_quat = direction.to_track_quat("-Z", "Y")
    cam_obj.rotation_euler = rot_quat.to_euler()


def main():
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=BASE_GLB)
    setup_world_and_lights()
    apply_atlas(ATLAS_PNG)

    # Descobrir bounding box real APENAS da malha da personagem (ignorar helpers/armature!)
    bpy.context.view_layer.update()
    all_pts = []
    for obj in bpy.data.objects:
        if obj.type == "MESH" and obj.name.lower() != "icosphere" and len(obj.data.vertices) > 200:
            for c in obj.bound_box:
                all_pts.append(obj.matrix_world @ Vector(c))
    xs = [p.x for p in all_pts]
    ys = [p.y for p in all_pts]
    zs = [p.z for p in all_pts]
    cx = (min(xs) + max(xs)) * 0.5
    cy = (min(ys) + max(ys)) * 0.5
    z_min, z_max = min(zs), max(zs)
    h = z_max - z_min
    print(f"Character mesh bounds X=[{min(xs):.3f},{max(xs):.3f}] Y=[{min(ys):.3f},{max(ys):.3f}] Z=[{z_min:.3f},{z_max:.3f}] h={h:.3f}")

    # No glTF importer do Blender, +Z do glTF vira -Y no Blender (frente = -Y!)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 560
    scene.render.resolution_y = 680
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "Standard"
    scene.eevee.taa_render_samples = 16

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 58
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    head_z = z_min + h * 0.905
    mid_z = z_min + h * 0.50

    views = [
        ("rosto",  "1. ROSTO DE PERTO (UV REAL)", (cx, cy - 0.62, head_z + 0.01), (cx, cy, head_z), 78),
        ("frente", "2. FRENTE CORPO INTEIRO",     (cx, cy - 3.05, mid_z + 0.03),  (cx, cy, mid_z),  52),
        ("tq",     "3. 3/4 FRENTE",               (cx + 1.95, cy - 2.35, mid_z + 0.06), (cx, cy, mid_z), 52),
        ("costas", "4. COSTAS",                   (cx, cy + 3.05, mid_z + 0.03),  (cx, cy, mid_z),  52),
    ]

    rendered = []
    for key, title, loc, tgt, lens in views:
        cam_obj.location = Vector(loc)
        cam_data.lens = lens
        point_camera_at(cam_obj, tgt)
        fp = os.path.join(OUT_DIR, f"_cp1_{key}.png")
        scene.render.filepath = fp
        bpy.ops.render.render(write_still=True)
        rendered.append((title, fp))

    # Montar grelha 2x2 final
    tw, th = 560, 680
    sheet = Image.new("RGB", (tw * 2 + 30, th * 2 + 90), (16, 18, 22))
    draw = ImageDraw.Draw(sheet)
    try:
        font_sm = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 17)
    except Exception:
        font_sm = ImageFont.load_default()
    for i, (title, fp) in enumerate(rendered):
        col, row = i % 2, i // 2
        x0 = 10 + col * (tw + 10)
        y0 = 10 + row * (th + 40)
        im = Image.open(fp).convert("RGB")
        draw.rectangle([x0, y0, x0 + tw, y0 + 28], fill=(28, 32, 40))
        draw.text((x0 + 12, y0 + 5), title, fill=(242, 245, 248), font=font_sm)
        sheet.paste(im, (x0, y0 + 28))

    out_jpg = os.path.join(OUT_DIR, "checkpoint1_teste_rosto_3d.jpg")
    sheet.save(out_jpg, quality=92)
    if os.path.isdir(ART_DIR):
        import shutil
        shutil.copy2(out_jpg, os.path.join(ART_DIR, "checkpoint1_teste_rosto_3d.jpg"))
    print(f"Saved: {out_jpg}")


if __name__ == "__main__":
    main()
