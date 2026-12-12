import * as THREE from 'three';

/**
 * RenderPixelatedPass sonrasında çalışan özel Pixel-Art Post-Processing Shader:
 * 1. Düşük çözünürlüklü sanal piksel ızgarasında 4x4 Bayer sıralı dithering uygular.
 * 2. Renk geçişlerini kısıtlı sokak paletine kuantize ederek gerçek 16-bit piksel dokusu korur.
 * 3. Fizyolojik duruma göre (hipotermi uColdFactor ve açlık uStarvingFactor) dithered buz/solma geri bildirimi verir.
 */
export const HopePostShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uPixelSize: { value: 4.0 },
    uColdFactor: { value: 0.0 },     // 0..1 (T_core < 35.5°C olduğunda yükselir)
    uStarvingFactor: { value: 0.0 }, // 0..1 (kcal < 400 olduğunda yükselir)
    uColorLevels: { value: 20.0 }    // Kanal başına piksel renk basamağı
  },

  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,

  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uPixelSize;
    uniform float uColdFactor;
    uniform float uStarvingFactor;
    uniform float uColorLevels;
    varying vec2 vUv;

    // Standart 4x4 Bayer sıralı dithering eşik fonksiyonu (-0.5 .. +0.5)
    float bayer4x4(vec2 cell) {
      int x = int(mod(cell.x, 4.0));
      int y = int(mod(cell.y, 4.0));
      int idx = x + y * 4;
      float val = 0.0;
      if (idx == 0) val = 0.0;
      else if (idx == 1) val = 8.0;
      else if (idx == 2) val = 2.0;
      else if (idx == 3) val = 10.0;
      else if (idx == 4) val = 12.0;
      else if (idx == 5) val = 4.0;
      else if (idx == 6) val = 14.0;
      else if (idx == 7) val = 6.0;
      else if (idx == 8) val = 3.0;
      else if (idx == 9) val = 11.0;
      else if (idx == 10) val = 1.0;
      else if (idx == 11) val = 9.0;
      else if (idx == 12) val = 15.0;
      else if (idx == 13) val = 7.0;
      else if (idx == 14) val = 13.0;
      else val = 5.0;
      return (val / 16.0) - 0.5;
    }

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;

      // Sanal düşük çözünürlüklü piksel koordinatı
      vec2 pixelCoord = floor((vUv * uResolution) / max(1.0, uPixelSize));
      float dither = bayer4x4(pixelCoord);

      // Açlık ve tükenmişlik durumunda hafif desatürasyon
      if (uStarvingFactor > 0.01) {
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(col, vec3(luma) * 0.92, uStarvingFactor * 0.55);
      }

      // Hipotermi: ekran kenarlarında Bayer-dithered buz mavisi kırağı vinyeti
      if (uColdFactor > 0.01) {
        vec2 centered = vUv - 0.5;
        float edgeDist = length(centered * vec2(1.15, 1.35));
        float frostMask = smoothstep(0.32, 0.78, edgeDist + dither * 0.12) * uColdFactor;
        vec3 frostColor = vec3(0.36, 0.68, 0.88);
        col = mix(col, frostColor, clamp(frostMask * 0.65, 0.0, 0.72));
      }

      // Bayer dithering + renk paleti kuantizasyonu (yumuşak gradyanları piksel noktalamaya çevirir)
      col += dither * (1.0 / uColorLevels);
      col = floor(clamp(col, 0.0, 1.0) * uColorLevels + 0.5) / uColorLevels;

      gl_FragColor = vec4(col, 1.0);
    }
  `
};
