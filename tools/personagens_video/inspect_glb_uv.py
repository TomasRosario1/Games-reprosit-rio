"""
Inspeciona o GLB base (personagem_m_andar.glb) sem precisar do Blender:
- Lê POSITION, NORMAL, TEXCOORD_0 e indices diretamente do binário GLB.
- Descobre orientação 3D (eixo frontal, faixas Y/X/Z de cada ilha UV).
- Rasteriza um mapa de debug UV (debug_uv_wireframe_1024.png) sobreposto à textura original
  e grava um JSON com as métricas geométricas exatas da malha e da cara.
"""
import json
import os
import struct
import sys
import numpy as np
from PIL import Image, ImageDraw


def load_glb_mesh(glb_path):
    with open(glb_path, "rb") as f:
        data = f.read()
    magic, version, total_len = struct.unpack_from("<III", data, 0)
    assert magic == 0x46546C67, "Ficheiro GLB inválido"
    json_len, json_type = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20:20 + json_len].decode("utf-8"))
    bin_off = 20 + json_len + 8
    bin_data = data[bin_off:]

    def read_accessor(acc_idx):
        acc = gltf["accessors"][acc_idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        offset = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        count = acc["count"]
        comp_type = acc["componentType"]
        acc_type = acc["type"]
        n_comp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc_type]
        dtype_map = {
            5120: np.int8,
            5121: np.uint8,
            5122: np.int16,
            5123: np.uint16,
            5125: np.uint32,
            5126: np.float32,
        }
        dt = dtype_map[comp_type]
        stride = bv.get("byteStride", 0)
        itemsize = np.dtype(dt).itemsize * n_comp
        if stride and stride != itemsize:
            arr = np.empty((count, n_comp), dtype=dt)
            for i in range(count):
                arr[i] = np.frombuffer(bin_data, dtype=dt, count=n_comp, offset=offset + i * stride)
        else:
            arr = np.frombuffer(bin_data, dtype=dt, count=count * n_comp, offset=offset).copy()
            if n_comp > 1:
                arr = arr.reshape((count, n_comp))
        return arr

    prim = gltf["meshes"][0]["primitives"][0]
    pos = read_accessor(prim["attributes"]["POSITION"]).astype(np.float32)
    nrm = read_accessor(prim["attributes"]["NORMAL"]).astype(np.float32)
    uv = read_accessor(prim["attributes"]["TEXCOORD_0"]).astype(np.float32)
    idx = read_accessor(prim["indices"]).astype(np.int32).reshape((-1, 3))

    # Extrair imagem embutida se existir
    tex_bytes = None
    if gltf.get("images"):
        img_bv = gltf["bufferViews"][gltf["images"][0]["bufferView"]]
        off = img_bv.get("byteOffset", 0)
        tex_bytes = bin_data[off:off + img_bv["byteLength"]]

    return gltf, pos, nrm, uv, idx, tex_bytes


def main():
    manifest_path = sys.argv[1] if len(sys.argv) > 1 else r"T:\Games-reprosit-rio\tools\personagens_video\manifest_nero.json"
    with open(manifest_path, "r", encoding="utf-8") as f:
        m = json.load(f)
    out_dir = m["out_dir"]
    os.makedirs(out_dir, exist_ok=True)
    size = m.get("atlas_size", 1024)

    gltf, pos, nrm, uv, idx, tex_bytes = load_glb_mesh(m["base_glb"])
    base_tex_path = os.path.join(out_dir, "base_tex_extracted.png")
    if tex_bytes:
        with open(base_tex_path, "wb") as f:
            f.write(tex_bytes)
    else:
        base_tex_path = m["base_texture_fallback"]

    print(f"Verts: {len(pos)} | Tris: {len(idx)}")
    print(f"Pos min: {pos.min(axis=0).round(4)} | max: {pos.max(axis=0).round(4)}")
    print(f"UV  min: {uv.min(axis=0).round(4)} | max: {uv.max(axis=0).round(4)}")

    # Analisar cabeças/regiões (glTF: Y up, Z front/back)
    head_mask = pos[:, 1] > 1.44
    print(f"Head verts (Y>1.44): {head_mask.sum()} | X=[{pos[head_mask,0].min():.3f},{pos[head_mask,0].max():.3f}] Y=[{pos[head_mask,1].min():.3f},{pos[head_mask,1].max():.3f}] Z=[{pos[head_mask,2].min():.3f},{pos[head_mask,2].max():.3f}]")
    face_uv_mask = (uv[:, 0] > 0.50) & (uv[:, 0] < 1.0) & (uv[:, 1] > 0.48) & (uv[:, 1] < 0.90)
    print(f"Face region verts (image coords U>0.5, V_img 0.48..0.90): {face_uv_mask.sum()}")
    if face_uv_mask.any():
        fz = pos[face_uv_mask, 2]
        print(f"  Face 3D Z range: [{fz.min():.4f}, {fz.max():.4f}] | mean Z={fz.mean():.4f}")
        fn = nrm[face_uv_mask, 2]
        print(f"  Face normal Z mean={fn.mean():.4f} (positive => +Z is FRONT)")
        fy = pos[face_uv_mask, 1]
        print(f"  Face 3D Y range: [{fy.min():.4f}, {fy.max():.4f}]")
        fx = pos[face_uv_mask, 0]
        print(f"  Face 3D X range: [{fx.min():.4f}, {fx.max():.4f}]")

    # Encontrar exatamente a ilha do boné (vermelho) na textura original
    img = Image.open(base_tex_path).convert("RGB")
    arr = np.array(img, dtype=np.float32)
    # Testar V flip: glTF TEXCOORD_0 v=0 é TOPO da imagem (PIL)!
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    red_cap = (r > 70) & (r > g * 1.45) & (r > b * 1.45) & (np.arange(arr.shape[0])[:, None] > arr.shape[0] * 0.78)
    ys, xs = np.where(red_cap)
    if len(xs):
        print(f"Red cap pixels in image: x=[{xs.min()/arr.shape[1]:.3f},{xs.max()/arr.shape[1]:.3f}] y=[{ys.min()/arr.shape[0]:.3f},{ys.max()/arr.shape[0]:.3f}]")
        u_vert = np.clip((uv[:, 0] * arr.shape[1]).astype(int), 0, arr.shape[1] - 1)
        v_vert = np.clip((uv[:, 1] * arr.shape[0]).astype(int), 0, arr.shape[0] - 1)
        cap_v_check = red_cap[v_vert, u_vert]
        print(f"Cap verts matched (v=top-down): {cap_v_check.sum()} | Y range: {pos[cap_v_check,1].min():.3f}..{pos[cap_v_check,1].max():.3f}" if cap_v_check.any() else "Cap verts matched (v=top-down): 0")
        v_vert_flip = np.clip(((1.0 - uv[:, 1]) * arr.shape[0]).astype(int), 0, arr.shape[0] - 1)
        cap_vf_check = red_cap[v_vert_flip, u_vert]
        print(f"Cap verts matched (v=bottom-up): {cap_vf_check.sum()} | Y range: {pos[cap_vf_check,1].min():.3f}..{pos[cap_vf_check,1].max():.3f}" if cap_vf_check.any() else "Cap verts matched (v=bottom-up): 0")

    # Resumo de todas as ilhas em coords de imagem (v=top-down)
    print("\nRegion stats (UV top-down, matches PIL image Y/H):")
    regions = {
        "jacket_torso": (0.0, 0.72, 0.0, 0.49),
        "pants":        (0.72, 1.0, 0.0, 0.45),
        "hands":        (0.0, 0.25, 0.43, 0.74),
        "shoes":        (0.25, 0.50, 0.47, 0.74),
        "sleeves":      (0.0, 0.55, 0.72, 1.0),
        "face_neck":    (0.50, 1.0, 0.50, 0.89),
        "cap_corner":   (0.65, 0.96, 0.82, 1.0),
    }
    for name, (u0, u1, v0, v1) in regions.items():
        rm = (uv[:, 0] >= u0) & (uv[:, 0] <= u1) & (uv[:, 1] >= v0) & (uv[:, 1] <= v1)
        if rm.any():
            p = pos[rm]
            print(f"  {name:14s}: {rm.sum():4d} verts | X=[{p[:,0].min():+.3f},{p[:,0].max():+.3f}] Y=[{p[:,1].min():+.3f},{p[:,1].max():+.3f}] Z=[{p[:,2].min():+.3f},{p[:,2].max():+.3f}]")

    # Desenhar wireframe UV sobreposto à textura ampliada
    dbg = img.resize((size, size), Image.NEAREST).convert("RGB")
    draw = ImageDraw.Draw(dbg)
    for tri in idx:
        pts = [(float(uv[i, 0]) * size, float(uv[i, 1]) * size) for i in tri]
        # Cor por região Y média (cabeça ciano, tronco verde, calças amarelo, mãos magenta, pés branco)
        ym = float(pos[tri, 1].mean())
        if ym > 1.48:
            col = (0, 255, 255)
        elif ym > 0.90:
            col = (80, 255, 100)
        elif ym > 0.12:
            col = (255, 220, 60)
        else:
            col = (255, 120, 255)
        draw.line([pts[0], pts[1], pts[2], pts[0]], fill=col, width=1)
    dbg_path = os.path.join(out_dir, "debug_uv_wireframe_1024.png")
    dbg.save(dbg_path)
    print(f"\nSaved UV debug map: {dbg_path}")

    # Exportar mapa de olhos/boca/nariz dentro da ilha da cara
    face_pts = []
    for tri in idx:
        u_m = uv[tri, 0].mean()
        v_m = uv[tri, 1].mean()
        y_m = pos[tri, 1].mean()
        z_m = pos[tri, 2].mean()
        if u_m > 0.50 and v_m > 0.48 and y_m > 1.42 and z_m > 0.0:
            face_pts.append((float(u_m), float(v_m), float(pos[tri, 0].mean()), float(y_m), float(z_m)))
    if face_pts:
        fa = np.array(face_pts)
        # Pontos extremos de +Z (nariz), topo (testa), baixo (queixo)
        nose_i = fa[:, 4].argmax()
        print(f"Frontmost face tri (likely nose tip): uv=({fa[nose_i,0]:.3f},{fa[nose_i,1]:.3f}) xyz=({fa[nose_i,2]:.3f},{fa[nose_i,3]:.3f},{fa[nose_i,4]:.3f})")
        # Listar centro da cara (|x| < 0.04) por faixas de Y
        mid = fa[np.abs(fa[:, 2]) < 0.035]
        if len(mid):
            mid = mid[np.argsort(-mid[:, 3])]
            print("Centerline face tris (top -> bottom, top 10):")
            for row in mid[:10]:
                print(f"  uv=({row[0]:.3f},{row[1]:.3f})  x={row[2]:+.3f} y={row[3]:.3f} z={row[4]:+.3f}")


if __name__ == "__main__":
    main()
