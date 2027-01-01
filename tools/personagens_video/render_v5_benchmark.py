"""
Benchmark visual v5 (Blender 5.3.1 headless):
  1. NERO v3 (congelado aprovado)
  2. SANTANA v2 (congelado aprovado)
  3. DELYK DESOSA v5 (laterais 360° + orelhas 3D + barba rala)
  4. DJ SAMUKA v5 (laterais 360° + orelhas 3D + barba rala leve)
  5. YURI NR5 v5 (laterais 360° + orelhas 3D + barba rala)

Gera e copia para ART_DIR:
  • checkpoint_v5_referencias_vs_3.jpg (5 cols x 4 rows: Frente | Alinhamento | Perfil | 3/4)
  • checkpoint_v5_orelhas_laterais_3.jpg (Antes v4 vs Depois v5 em Perfil e 3/4 c/ zoom!)
  • checkpoint_v5_corpos_5.jpg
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
FROZEN_V4 = os.path.join(OUT_ROOT, "_frozen_v4")
ART_DIR = r"C:\Users\Tomas\.gemini\antigravity\brain\cda5d2f1-2c31-4b55-af27-cb7d4439ed4f"

CHARS = [
    ("nero_real", os.path.join(FROZEN, "nero_real_v3.glb"),         "1. NERO v3 (Aprovado)",   (110, 235, 160)),
    ("santana",   os.path.join(FROZEN, "santana_real_v2.glb"),      "2. SANTANA v2 (Aprovado)",(110, 235, 160)),
    ("delyk",     os.path.join(OUT_ROOT, "delyk", "delyk_real.glb"),"3. DELYK v5 (Novo)",       (250, 210, 95)),
    ("samuka",    os.path.join(OUT_ROOT, "samuka","samuka_real.glb"),"4. DJ SAMUKA v5 (Novo)",  (250, 210, 95)),
    ("yuri",      os.path.join(OUT_ROOT, "yuri",  "yuri_real.glb"), "5. YURI NR5 v5 (Novo)",    (250, 210, 95)),
]


def setup_lights():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("V5World")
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
    ov = im.convert("RGBA")
    g = Image.new("RGBA", ov.size, (0, 0, 0, 0))
    dr = ImageDraw.Draw(g)
    w, h = ov.size
    for y_frac, col in [
        (0.355, (0, 230, 255, 130)),
        (0.415, (80, 255, 120, 165)),
        (0.515, (255, 220, 60, 130)),
        (0.600, (255, 110, 110, 130)),
        (0.715, (200, 150, 255, 120)),
    ]:
        y = int(h * y_frac)
        dr.line([(0, y), (w, y)], fill=col, width=1)
    dr.line([(w // 2, 0), (w // 2, h)], fill=(255, 255, 255, 90), width=1)
    return Image.alpha_composite(ov, g).convert("RGB")


def sha256(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()[:12]


def render_glb_views(glb_path, out_prefix, cw=360, ch=420, bw=360, bh=560, full_body=True, ear_zoom=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    setup_lights()
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    bpy.ops.import_scene.gltf(filepath=glb_path)

    # Ignorar o objeto auxiliar Icosphere criado pelo importador glTF do Blender 5.3 para display de ossos!
    meshes = [o for o in scene.objects if o.type == "MESH" and "icosphere" not in o.name.lower()]
    arms = [o for o in scene.objects if o.type == "ARMATURE"]
    bpy.context.view_layer.update()

    all_zs, all_ys, all_xs = [], [], []
    head_z = 1.59
    total_tris, head_tris = 0, 0
    for m in meshes:
        nt = sum(len(p.vertices) - 2 for p in m.data.polygons)
        total_tris += nt
        if "Head" in m.name:
            head_tris = nt
            hz = [(m.matrix_world @ v.co).z for v in m.data.vertices]
            head_z = 0.5 * (min(hz) + max(hz))
        for v in m.data.vertices:
            w = m.matrix_world @ v.co
            all_xs.append(w.x); all_ys.append(w.y); all_zs.append(w.z)
    h_tot = max(all_zs) - min(all_zs)
    cx = 0.5 * (min(all_xs) + max(all_xs))
    cy = 0.5 * (min(all_ys) + max(all_ys))
    bones = len(arms[0].data.bones) if arms else 0
    has_neutral = any("neutral" in b.name.lower() for b in arms[0].data.bones) if arms else False
    acts = [a.name for a in bpy.data.actions]

    cd = bpy.data.cameras.new("Cam")
    cam = bpy.data.objects.new("Cam", cd)
    scene.collection.objects.link(cam)
    scene.camera = cam

    paths = {}
    scene.render.resolution_x = cw
    scene.render.resolution_y = ch
    cd.lens = 74
    views = [
        ("rosto",  (cx, cy - 0.68, head_z + 0.01), (cx, cy, head_z + 0.005)),
        ("perfil", (cx + 0.68, cy, head_z + 0.01), (cx, cy, head_z + 0.005)),
        ("3q",     (cx + 0.44, cy - 0.53, head_z + 0.025), (cx, cy, head_z + 0.005)),
    ]
    if ear_zoom:
        views = [
            ("ez_perfil", (cx + 0.44, cy - 0.02, head_z + 0.01), (cx, cy - 0.02, head_z + 0.005)),
            ("ez_3q",     (cx + 0.36, cy - 0.31, head_z + 0.015), (cx + 0.01, cy - 0.04, head_z)),
        ]
    for vn, loc, tgt in views:
        cam.location = loc
        point_cam(cam, tgt)
        p = f"{out_prefix}_{vn}.png"
        scene.render.filepath = p
        bpy.ops.render.render(write_still=True)
        paths[vn] = p

    if full_body:
        scene.render.resolution_x = bw
        scene.render.resolution_y = bh
        cd.lens = 50
        cam.location = (cx, cy - 2.95, 0.5 * (min(all_zs) + max(all_zs)) + 0.04)
        point_cam(cam, (cx, cy, 0.5 * (min(all_zs) + max(all_zs))))
        p_fr = f"{out_prefix}_frente.png"
        scene.render.filepath = p_fr
        bpy.ops.render.render(write_still=True)
        paths["frente"] = p_fr

    stats = {
        "kb": os.path.getsize(glb_path) / 1024.0,
        "total_tris": total_tris, "head_tris": head_tris,
        "bones": bones, "neutral": has_neutral, "acts": acts,
        "h": h_tot, "sha": sha256(glb_path),
    }
    return paths, stats


def main():
    cw, ch = 360, 420
    bw, bh = 360, 560
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 16)
        font_sm = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 13)
    except Exception:
        font = ImageFont.load_default()
        font_sm = font

    # 1. Folha 5x4 principal
    lbl_w = 138
    sheet = Image.new("RGB", (lbl_w + cw * 5 + 60, ch * 4 + 90), (14, 16, 20))
    ds = ImageDraw.Draw(sheet)
    rows = [
        ("FRENTE\n(Rosto)", (220, 226, 236)),
        ("ALINHAMENTO\n(Linhas-guia)", (100, 240, 160)),
        ("PERFIL\n(Orelha 3D)", (220, 226, 236)),
        ("3/4\n(Laterais)", (240, 210, 110)),
    ]
    for ri, (rt, col_c) in enumerate(rows):
        ry0 = 40 + ri * (ch + 10)
        ds.rectangle([8, ry0, lbl_w - 2, ry0 + ch], fill=(24, 27, 34))
        ds.multiline_text((16, ry0 + ch // 2 - 20), rt, fill=col_c, font=font)

    body_sh = Image.new("RGB", (bw * 5 + 60, bh + 60), (16, 18, 22))
    db = ImageDraw.Draw(body_sh)

    for ci, (cid, glb_p, label, hcol) in enumerate(CHARS):
        out_pref = os.path.join(OUT_ROOT, cid, "_v5")
        paths, st = render_glb_views(glb_p, out_pref, cw=cw, ch=ch, bw=bw, bh=bh, full_body=True, ear_zoom=False)
        print(f"  {cid:9s}: {st['kb']:5.1f} KB | total={st['total_tris']}t (head={st['head_tris']}t) | bones={st['bones']} (neutral={st['neutral']}) | acts={st['acts']} | h={st['h']:.3f}m | sha={st['sha']}")
        x0 = lbl_w + 10 + ci * (cw + 10)
        ds.text((x0 + 6, 10), f"{label} ({st['kb']:.0f}KB)", fill=hcol, font=font_sm)
        im_r = Image.open(paths["rosto"]).convert("RGB")
        im_p = Image.open(paths["perfil"]).convert("RGB")
        im_q = Image.open(paths["3q"]).convert("RGB")
        sheet.paste(im_r, (x0, 40))
        sheet.paste(draw_guides(im_r), (x0, 40 + ch + 10))
        sheet.paste(im_p, (x0, 40 + (ch + 10) * 2))
        sheet.paste(im_q, (x0, 40 + (ch + 10) * 3))

        bx0 = 10 + ci * (bw + 10)
        db.text((bx0 + 6, 12), f"{label} ({st['kb']:.0f} KB · {st['total_tris']}t)", fill=hcol, font=font_sm)
        body_sh.paste(Image.open(paths["frente"]).convert("RGB"), (bx0, 42))

    # 2. Folha dedicada: Antes (v4) vs Depois (v5) com zoom nas ORELHAS e LATERAIS!
    ew, eh = 340, 380
    ear_sh = Image.new("RGB", (lbl_w + ew * 6 + 70, eh * 2 + 86), (14, 16, 20))
    de = ImageDraw.Draw(ear_sh)
    for ri, (rt, col_c) in enumerate([("PERFIL ZOOM\n(Orelha)", (220, 226, 236)), ("3/4 ZOOM\n(Bochecha/Orelha)", (240, 210, 110))]):
        ry0 = 46 + ri * (eh + 10)
        de.rectangle([8, ry0, lbl_w - 2, ry0 + eh], fill=(24, 27, 34))
        de.multiline_text((14, ry0 + eh // 2 - 20), rt, fill=col_c, font=font)

    col_idx = 0
    for cid, title in [("delyk", "DELYK"), ("samuka", "DJ SAMUKA"), ("yuri", "YURI NR5")]:
        v4_p = os.path.join(FROZEN_V4, f"{cid}_real_v4.glb")
        v5_p = os.path.join(OUT_ROOT, cid, f"{cid}_real.glb")
        for tag, glb_p, col_t in [("ANTES (v4)", v4_p, (195, 165, 165)), ("DEPOIS (v5)", v5_p, (110, 240, 160))]:
            pref = os.path.join(OUT_ROOT, cid, f"_cmp_{'v4' if 'ANTES' in tag else 'v5'}")
            paths, _ = render_glb_views(glb_p, pref, cw=ew, ch=eh, full_body=False, ear_zoom=True)
            x0 = lbl_w + 10 + col_idx * (ew + 10)
            de.text((x0 + 6, 14), f"{title} · {tag}", fill=col_t, font=font_sm)
            ear_sh.paste(Image.open(paths["ez_perfil"]).convert("RGB"), (x0, 46))
            ear_sh.paste(Image.open(paths["ez_3q"]).convert("RGB"), (x0, 46 + eh + 10))
            col_idx += 1

    out_ref = os.path.join(OUT_ROOT, "checkpoint_v5_referencias_vs_3.jpg")
    out_ear = os.path.join(OUT_ROOT, "checkpoint_v5_orelhas_laterais_3.jpg")
    out_bod = os.path.join(OUT_ROOT, "checkpoint_v5_corpos_5.jpg")
    sheet.save(out_ref, quality=92)
    ear_sh.save(out_ear, quality=92)
    body_sh.save(out_bod, quality=92)
    for src in (out_ref, out_ear, out_bod):
        shutil.copy2(src, os.path.join(ART_DIR, os.path.basename(src)))
    print(f"Saved {out_ref}\nSaved {out_ear}\nSaved {out_bod}")


if __name__ == "__main__":
    main()
