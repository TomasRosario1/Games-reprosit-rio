/* ============================================================================
   VARIANTES DE PERSONAGENS SOBRE OS MODELOS HUMANOS 3D REAIS (person_00..19.glb)
   - Zero caixas / zero geometria blocada: usa exclusivamente os humanos 3D
     esculpidos e animados do jogo.
   - 11 arquétipos × 3 variantes de cor = 33 personagens únicos com tinta suave
     por 4 zonas anatómicas (sapatos, calças, camisa e rosto/pele) preservando
     o sombreado e as pregas reais do modelo 3D.
   ============================================================================ */
window.CustomTextureChars = (() => {
  "use strict";

  const ARCHETYPES = [
    {
      id: "biker_b",
      baseModelId: 0,
      label: "Motard Cobra",
      groupId: "chunga",
      height: 1.84,
      variants: [
        { label: "Couro Original",    face: "#d9a98c", shirt: "#2b2f33", pants: "#1f252c", shoes: "#202022" },
        { label: "Casaco Bordô",      face: "#b67c5a", shirt: "#7a2330", pants: "#2b3a4a", shoes: "#4d3524" },
        { label: "Tropa & Ganga",     face: "#e3bfa5", shirt: "#4c5f42", pants: "#2d4c73", shoes: "#c8b28e" }
      ]
    },
    {
      id: "bodyg1",
      baseModelId: 1,
      label: "Segurança Azul",
      groupId: "chunga",
      height: 1.92,
      variants: [
        { label: "Azul Noturno",      face: "#8b5c42", shirt: "#243044", pants: "#1b2533", shoes: "#dcdcdc" },
        { label: "Preto Tático",      face: "#c99672", shirt: "#25262a", pants: "#383634", shoes: "#1f2023" },
        { label: "Verde Lisboa",      face: "#68422f", shirt: "#2d5244", pants: "#27313d", shoes: "#d4c3a3" }
      ]
    },
    {
      id: "bodyg2",
      baseModelId: 2,
      label: "Segurança Castanho",
      groupId: "chunga",
      height: 1.90,
      variants: [
        { label: "Castanho Classic",  face: "#9b6b52", shirt: "#4e3428", pants: "#1d2228", shoes: "#c99d59" },
        { label: "Cinza Urbano",      face: "#dfb394", shirt: "#555c66", pants: "#26384d", shoes: "#2c2f34" },
        { label: "Mostarda & Preto",  face: "#6d4531", shirt: "#9d7329", pants: "#1c1f24", shoes: "#e2e2e0" }
      ]
    },
    {
      id: "face_classic",
      baseModelId: 3,
      label: "Morador da Baixa",
      groupId: "normal",
      height: 1.78,
      variants: [
        { label: "Azul Ganga",        face: "#8d5b42", shirt: "#356199", pants: "#28303b", shoes: "#d9d9d9" },
        { label: "Branco Verão",      face: "#cf9e7e", shirt: "#d8d4cc", pants: "#6a5a46", shoes: "#5a3c28" },
        { label: "Terracota",         face: "#6a422d", shirt: "#b85c3d", pants: "#1f242c", shoes: "#b89c68" }
      ]
    },
    {
      id: "head8bit",
      baseModelId: 4,
      label: "Veterano do Cais",
      groupId: "normal",
      height: 1.80,
      variants: [
        { label: "Verde Tropa",       face: "#7c5138", shirt: "#4a6345", pants: "#2e3136", shoes: "#c8a165" },
        { label: "Azul Marinho",      face: "#bd8968", shirt: "#284066", pants: "#8e8370", shoes: "#22252a" },
        { label: "Bordô Noite",       face: "#593827", shirt: "#732c3d", pants: "#1e2a38", shoes: "#e0e0e0" }
      ]
    },
    {
      id: "omoboat",
      baseModelId: 5,
      label: "Homem do Tejo",
      groupId: "normal",
      height: 1.76,
      variants: [
        { label: "Preto & Xadrez",    face: "#d4a482", shirt: "#2b2f35", pants: "#6a7b7e", shoes: "#c6ccd1" },
        { label: "Azul Cais",         face: "#b07855", shirt: "#295580", pants: "#4a4339", shoes: "#d5c7a8" },
        { label: "Cobre & Ganga",     face: "#e3bc9d", shirt: "#9d5736", pants: "#2d4563", shoes: "#24262b" }
      ]
    },
    {
      id: "player2",
      baseModelId: 6,
      label: "Executivo Azul",
      groupId: "beto",
      height: 1.82,
      variants: [
        { label: "Fato Azul",         face: "#cf9e79", shirt: "#526996", pants: "#2b3038", shoes: "#1e1f22" },
        { label: "Fato Bege",         face: "#9f6f51", shirt: "#bda888", pants: "#3e4d5e", shoes: "#5d3b26" },
        { label: "Fato Verde",        face: "#e1b898", shirt: "#386b58", pants: "#252930", shoes: "#4b4b4f" }
      ]
    },
    {
      id: "player4",
      baseModelId: 7,
      label: "Xadrez Vermelho",
      groupId: "indie",
      height: 1.79,
      variants: [
        { label: "Bordô & Tartan",    face: "#cf9d78", shirt: "#8d2838", pants: "#9e2b2b", shoes: "#c9beb4" },
        { label: "Mostarda & Azul",   face: "#a47052", shirt: "#c49430", pants: "#2b4a70", shoes: "#302b28" },
        { label: "Petróleo & Cinza",  face: "#e5bea0", shirt: "#28666e", pants: "#4d535c", shoes: "#dcdcdc" }
      ]
    },
    {
      id: "player7",
      baseModelId: 8,
      label: "Mascarado Hóquei",
      groupId: "alternativo",
      height: 1.86,
      variants: [
        { label: "Fato Verde Sálvia", face: "#e3d6b8", shirt: "#5e766b", pants: "#4e645b", shoes: "#d6d4cc" },
        { label: "Fato Laranja",      face: "#d4c3b4", shirt: "#c26430", pants: "#383d46", shoes: "#222428" },
        { label: "Fato Roxo Noite",   face: "#cfd9de", shirt: "#5b3b75", pants: "#262c38", shoes: "#c8b58a" }
      ]
    },
    {
      id: "player9",
      baseModelId: 9,
      label: "Fato Riscas",
      groupId: "beto",
      height: 1.83,
      variants: [
        { label: "Grafite Riscas",    face: "#cf9e7a", shirt: "#3e4248", pants: "#33373d", shoes: "#202226" },
        { label: "Azul Petróleo",     face: "#9e6d50", shirt: "#284c66", pants: "#22364a", shoes: "#6e472c" },
        { label: "Ameixa & Preto",    face: "#e4be9e", shirt: "#633852", pants: "#24262b", shoes: "#c9c4ba" }
      ]
    },
    {
      id: "poolplayer",
      baseModelId: 12,
      label: "Hoodie da Esquina",
      groupId: "emo",
      height: 1.77,
      variants: [
        { label: "Hoodie Marinho",    face: "#7c5138", shirt: "#222952", pants: "#26303d", shoes: "#d4ab62" },
        { label: "Hoodie Rosa Club",  face: "#c99674", shirt: "#a33d6e", pants: "#1f242c", shoes: "#e5e5e5" },
        { label: "Hoodie Musgo",      face: "#5a3a29", shirt: "#3e6145", pants: "#635a4b", shoes: "#b85c38" }
      ]
    }
  ];

  // Shader leve de 4 zonas anatómicas (partilha o mesmo programa GPU entre todos os 33 humanos!)
  function applyVariantToHuman(THREE, inst, charIdx, variantIdx = 0) {
    if (!inst) return;
    const obj = inst.root || inst.model;
    if (!obj) return;
    const arch = ARCHETYPES[charIdx % ARCHETYPES.length];
    const vIdx = ((variantIdx % arch.variants.length) + arch.variants.length) % arch.variants.length;
    const variant = arch.variants[vIdx];

    const shoeCol = new THREE.Color(variant.shoes);
    const pantCol = new THREE.Color(variant.pants);
    const shirtCol = new THREE.Color(variant.shirt);
    const faceCol = new THREE.Color(variant.face);

    obj.traverse(ch => {
      if (!ch.isMesh || !ch.geometry || !ch.material || Array.isArray(ch.material)) return;
      if (!ch.material.isMeshStandardMaterial && !ch.material.isMeshLambertMaterial) return;
      if (!ch.geometry.boundingBox) ch.geometry.computeBoundingBox();
      const bb = ch.geometry.boundingBox;
      const minY = bb ? bb.min.y : 0.0;
      const maxY = bb ? bb.max.y : 1.8;

      const mat = ch.material.clone();
      mat.customProgramCacheKey = () => "custom_4zone_ped_v1";
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uMinY = { value: minY };
        shader.uniforms.uMaxY = { value: maxY };
        shader.uniforms.uShoeCol = { value: shoeCol };
        shader.uniforms.uPantCol = { value: pantCol };
        shader.uniforms.uShirtCol = { value: shirtCol };
        shader.uniforms.uFaceCol = { value: faceCol };

        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\nuniform float uMinY;\nuniform float uMaxY;\nvarying float vNormH;"
          )
          .replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvNormH = clamp((position.y - uMinY) / max(0.001, uMaxY - uMinY), 0.0, 1.0);"
          );

        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\nuniform vec3 uShoeCol;\nuniform vec3 uPantCol;\nuniform vec3 uShirtCol;\nuniform vec3 uFaceCol;\nvarying float vNormH;"
          )
          .replace(
            "#include <map_fragment>",
            `#include <map_fragment>
            {
              vec3 zCol = mix(uShoeCol, uPantCol, smoothstep(0.08, 0.13, vNormH));
              zCol = mix(zCol, uShirtCol, smoothstep(0.46, 0.52, vNormH));
              zCol = mix(zCol, uFaceCol, smoothstep(0.79, 0.86, vNormH));
              float zLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
              float zStrength = vNormH > 0.82 ? 0.42 : 0.68;
              vec3 zTinted = zCol * clamp(zLum * 1.95 + 0.14, 0.25, 1.55);
              diffuseColor.rgb = mix(diffuseColor.rgb, zTinted, zStrength);
            }`
          );
      };
      mat.needsUpdate = true;
      ch.material = mat;
    });
  }

  return {
    ARCHETYPES,
    applyVariantToHuman,
    getTotalCount: () => ARCHETYPES.reduce((acc, a) => acc + a.variants.length, 0)
  };
})();
