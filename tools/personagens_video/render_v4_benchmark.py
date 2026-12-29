"""
Benchmark visual v4: re-importa os 5 GLBs finais no Blender 5.3.1:
  1. NERO v3 (congelado aprovado)
  2. SANTANA v2 (congelado aprovado)
  3. DELYK DESOSA v4 (zero espelhamento + cotas canónicas)
  4. DJ SAMUKA v4 (zero espelhamento + cotas canónicas)
  5. YURI NR5 v4 (zero espelhamento + cotas canónicas)

Gera:
  • checkpoint_v4_referencias_vs_3.jpg (4 linhas: Frente | Frente c/ linhas-guia | Perfil | 3/4)
  • checkpoint_v4_corpos_5.jpg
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

from PIL import Image, ImageDraw, ImageFont

OUT_ROOT = r"T:\Games-reprosit-rio\tools\personagens_video\out"
FROZEN = os.path.join(OUT_ROOT, "_frozen_approved")
ART_DIR = r"C:\Users\Tomas\.gemini\antigravity\brain\cda5d2f1-2c31-4b55-af27-cb7d4439ed4f"

CHARS = [
    ("nero_real", os.path.join(FROZEN, "nero_real_v3.glb"),         "1. NERO v3 (Aprovado)",   (110, 235, 160)),
    ("santana",   os.path.join(FROZEN, "santana_real_v2.glb"),      "2. SANTANA v2 (Aprovado)",(110, 235, 160)),
    ("delyk",     os.path.join(OUT_ROOT, "delyk", "delyk_real.glb"),"3. DELYK v4 (Novo)",       (250, 210, 95)),
    ("samuka",    os.path.join(OUT_ROOT, "samuka","samuka_real.glb"),"4. DJ SAMUKA v4 (Novo)",  (250, 210, 95)),
    ("yuri",      os.path.join(OUT_ROOT, "yuri",  "yuri_real.glb"), "5. YURI NR5 v4 (Novo)",    (250, 210, 95)),
]


def setup_lights():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("V4World")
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


def draw_guides(im):
    """Desenha linhas-guia horizontais translúcidas (sobrancelhas, pupilas, nariz, boca, queixo) sobre o rosto."""
    ov = im.convert("RGBA")
    g = Image.new("RGBA", ov.size, (0, 0, 0, 0))
    dr = ImageDraw.Draw(g)
    w, h = ov.size
    # Cotas proporcionais ao frame fixo da câmara (head_z + 0.01, lens=74, dist=0.68m)
    for y_frac, col in [
        (0.355, (0, 230, 255, 130)),   # sobrancelhas
        (0.415, (80, 255, 120, 165)),  # pupilas
        (0.515, (255, 220, 60, 130)),  # nariz
        (0.600, (255, 110, 110, 130)), # boca
        (0.715, (200, 150, 255, 120)), # queixo
    ]:
        y = int(h * y_frac)
        dr.line([(0, y), (w, y)], fill=col, width=1)
    # Linha central vertical
    dr.line([(w // 2, 0), (w // 2, h)], fill=(255, 255, 255, 90), width=1)
    return Image.alpha_composite(ov, g).convert("RGB")


def sha256(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()[:12]


def main():
    cw, ch = 360, 420
    bw, bh = 360, 560
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 16)
        font_sm = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 13)
    except Exception:
        font = ImageFont.load_default()
        font_sm = font

    lbl_w = 138
    sheet = Image.new("RGB", (lbl_w + cw * 5 + 60, ch * 4 + 90), (14, 16, 20))
    ds = ImageDraw.Draw(sheet)
    rows = [
        ("FRENTE\n(Rosto)", (220, 226, 236)),
        ("ALINHAMENTO\n(Linhas-guia)", (100, 240, 160)),
        ("PERFIL\n(Lateral)", (220, 226, 236)),
        ("3/4\n(Encaixe)", (240, 210, 110)),
    ]
    for ri, (rt, col_c) in enumerate(rows):
        ry0 = 40 + ri * (ch + 10)
        ds.rectangle([8, ry0, lbl_w - 2, ry0 + ch], fill=(24, 27, 34))
        ds.multiline_text((16, ry0 + ch // 2 - 20), rt, fill=col_c, font=font)

    body_sh = Image.new("RGB", (bw * 5 + 60, bh + 60), (16, 18, 22))
    db = ImageDraw.Draw(body_sh)

    print("=== AUDITORIA BENCHMARK V4 ===")
    for ci, (cid, glb_p, title, tcol) in enumerate(CHARS):
        out_dir = os.path.join(OUT_ROOT, cid)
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
        print(f"  {cid:9s}: {kb:5.1f} KB | total={tris:4d}t (head={head_tris:3d}t) | bones={len(bones)} (neutral={'neutral_bone' in bones}) | acts={acts} | h={h:.3f}m | sha={sha256(glb_p)}")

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

        head_z = 1.565   # altura fixa exata para comparação absoluta de cotas oculares entre os 5!
        mid_z = z_min + h * 0.50

        cam_o.location = Vector((0.004, cy - 0.68, head_z + 0.01)); cam_d.lens = 74
        point_cam(cam_o, (0.004, cy, head_z))
        fp_r = os.path.join(out_dir, "_v4_rosto.png")
        scene.render.filepath = fp_r
        bpy.ops.render.render(write_still=True)

        cam_o.location = Vector((0.004 - 0.90, cy - 0.08, head_z - 0.03)); cam_d.lens = 58
        point_cam(cam_o, (0.004, cy, head_z - 0.03))
        fp_p = os.path.join(out_dir, "_v4_perfil.png")
        scene.render.filepath = fp_p
        bpy.ops.render.render(write_still=True)

        cam_o.location = Vector((0.004 - 0.44, cy - 0.56, head_z + 0.02)); cam_d.lens = 70
        point_cam(cam_o, (0.004, cy, head_z))
        fp_q = os.path.join(out_dir, "_v4_3q.png")
        scene.render.filepath = fp_q
        bpy.ops.render.render(write_still=True)

        scene.render.resolution_x = bw
        scene.render.resolution_y = bh
        cam_o.location = Vector((cx, cy - 3.05, mid_z + 0.03)); cam_d.lens = 52
        point_cam(cam_o, (cx, cy, mid_z))
        fp_f = os.path.join(out_dir, "_v4_frente.png")
        scene.render.filepath = fp_f
        bpy.ops.render.render(write_still=True)

        x0 = lbl_w + 8 + ci * (cw + 10)
        ds.rectangle([x0, 8, x0 + cw, 34], fill=(28, 32, 40))
        ds.text((x0 + 6, 12), f"{title} ({kb:.0f}KB)", fill=tcol, font=font_sm)

        im_r = Image.open(fp_r).convert("RGB")
        im_g = draw_guides(im_r)
        im_p = Image.open(fp_p).convert("RGB")
        im_q = Image.open(fp_q).convert("RGB")
        for ri, im in enumerate((im_r, im_g, im_p, im_q)):
            sheet.paste(im, (x0, 40 + ri * (ch + 10)))

        bx0 = 10 + ci * (bw + 10)
        db.rectangle([bx0, 10, bx0 + bw, 38], fill=(28, 32, 40))
        db.text((bx0 + 8, 14), f"{title}  ({kb:.0f} KB · {tris}t)", fill=tcol, font=font_sm)
        body_sh.paste(Image.open(fp_f).convert("RGB"), (bx0, 42))

    # Desenhar linhas-guia transversais de ponta a ponta na linha 2 para provar alinhamento entre os 5!
    ry_g = 40 + 1 * (ch + 10)
    for y_frac, col in [(0.355, (0, 230, 255)), (0.415, (80, 255, 120)), (0.515, (255, 220, 60)), (0.600, (255, 110, 110)), (0.715, (200, 150, 255))]:
        yy = ry_g + int(ch * y_frac)
        ds.line([(lbl_w + 8, yy), (sheet.width - 8, yy)], fill=col, width=1)

    p1 = os.path.join(OUT_ROOT, "checkpoint_v4_referencias_vs_3.jpg")
    p2 = os.path.join(OUT_ROOT, "checkpoint_v4_corpos_5.jpg")
    sheet.save(p1, quality=92)
    body_sh.save(p2, quality=92)
    print(f"Saved {p1}\nSaved {p2}")
    if os.path.isdir(ART_DIR):
        shutil.copy2(p1, os.path.join(ART_DIR, "checkpoint_v4_referencias_vs_3.jpg"))
        shutil.copy2(p2, os.path.join(ART_DIR, "checkpoint_v4_corpos_5.jpg"))


if __name__ == "__main__":
    main()
