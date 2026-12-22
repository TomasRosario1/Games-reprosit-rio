# Plano Técnico de Estúdio — Otimização Gráfica para Telemóvel

> Documento vivo de engenharia gráfica e QA para **Álbum Experimental — Pink Street, Lisboa** (`web/` + Android APK).

## 1. Orçamentos e Estado Atual (Medidos no Projeto)

| Métrica | Antes | Estado Atual (após execução) | Alvo Mobile (30–60 FPS) |
| :--- | :---: | :---: | :---: |
| **VRAM texturas raster soltas** | `179,4 MB` (115 fich.) | **`42,2 MB` ativas no APK** (58 texturas ativas ≤ 512 px; 61 mapas PBR mortos excluídos do APK) | `45 – 90 MB` totais |
| **Fusão estática exterior** | Malhas soltas (`2 692` draw calls) | **Chunks `140m × 140m` por material** (`optimizeStaticExteriorGroup`) | `80 – 180` draw calls |
| **Halos de candeeiros** | Todos ativos | **Máx. 8 halos em 55 m** (`visible = false` fora) | `≤ 8` |
| **Postes & semáforos distantes** | Sempre desenhados | **Culled a `> 135 m`** (luzes a `> 55 m`, props a `> 95 m`) | Hidden behind fog |
| **LOD de veículos** | Sempre `LOD0` (`monza` 36k tris / `car_blender` 36 malhas) | **3 níveis:** `LOD0` fundido → `LOD1` silhueta 1 draw call (`> 46 m` mobile) → `Culled` (`> 132 m`); táxi AI usa `car.gltf` leve | `1 – 3` draw calls em tráfego |
| **Animação de NPCs** | 60 Hz em todos | **Escalonada** (`1× / 2× / 4×` por distância) em rua, missão e dançarinos + máx. `18` peões mobile | `15 Hz` longe |
| **Sombra de contacto & estrada** | Sem sombra / estrada borrada | **Blob shadows** partilhadas + **`anisotropy: 4` só no chão** | Custo quase zero |
| **Neblina & LOD** | Editável pelo jogador | **Automática** (`near = lod × 0.28`, `far = lod + 68`, cor `#0b101d`) | Nunca desligável |
| **Física a baixos FPS** | Câmara lenta (`dt` cortado em `0.05 s`) | **Sub-stepping** (`realDt` até `0.20 s`, até 5 sub-passos `≤ 0.033 s`) | Velocidade 100% real |
| **Térmico & Resolução** | Ilimitado | **30 FPS padrão em telemóvel** + resolução dinâmica (`0.72× – 1.0×`) + telemetria real `Resolução Efetiva` | Estabilidade 15 min |
| **Auditoria & CI** | Manual | `scripts/audit_mobile_budgets.ps1` + `.github/workflows/mobile-budget-audit.yml` | Automático |

## 2. O que foi feito nos 7 departamentos

1. **Telemetria Real (`Pausa → Estatísticas → Desempenho`):** FPS real (`rawDt`), `Tempo / Fotograma`, `Draw Calls`, `Triângulos`, `Resolução Efetiva`, `GPU WebGL`.
2. **Cortes de Draw Calls:** fusão espacial exterior (`140m × 140m`), fusão de interiores, fusão de peças estáticas em veículos, limite de 8 halos, culling de faróis apagados (`> 75 m`), postes (`> 135 m`) e veículos (`> 132 m` mobile).
3. **LODs & Assets:** silhueta automóvel `LOD1` (1 draw call, perfil inclinado estilo GTA SA), tráfego AI trocado para `car.gltf` leve, descarte e `.dispose()` de mapas PBR mortos (`normalMap`, `roughnessMap`, `metalnessMap`, `aoMap`, `bumpMap`, `displacementMap`) em `smoothMaterialsAndNormalize`.
4. **Texturas & VRAM:** 28 texturas coloridas redimensionadas para max `512 px` (`1024/768 px` nas capas); `build.gradle` (`Sync`) exclui CSVs LiDAR, `mapa-lidar/`, `mapa-3d/`, `sandbox/` e todos os 61 mapas PBR mortos (`*Normal*`, `*ORM*`, `*Displacement*`, `*_normal*`, `*_rough*`).
5. **Ilusão Visual GTA SA:** `MeshLambertMaterial` suave, `NoToneMapping`, `anisotropy: 4` só no chão/estradas, blob shadows partilhadas, neblina automática presa ao LOD.
6. **CPU, Física & Térmico:** sub-stepping de física, throttling de animação em todos os NPCs/dançarinos/missão, minimapa a ~16 Hz, 30 FPS padrão em telemóvel, resolução dinâmica transparente.
7. **Limitações atuais (sem ferramentas nativas neste PC):** `blender` e `ffmpeg` não estão instalados localmente, pelo que:
   - a decimação definitiva da malha `monza_sle_84.glb` (`36 562` → `~3 500` tris) e o atlas único do `car_blender.glb` devem ser feitos no Blender;
   - a compressão dos 12 MP3 (`33,12 MB` em `musicas/`) para OGG/AAC `96–112 kbps` pode ser feita quando houver `ffmpeg` instalado (reduzindo o APK em ~15–20 MB).
   - para escala comercial máxima, migrar o pipeline final para **Unity 6 URP Mobile** com ASTC + Baked Lightmaps.
