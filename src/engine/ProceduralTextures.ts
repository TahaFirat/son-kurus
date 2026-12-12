import * as THREE from 'three';

export function createCheckeredTileTexture(
  colorA = '#f4ead8',
  colorB = '#e2d2b8',
  grout = '#b9a68b',
  repeatX = 10,
  repeatY = 8,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 256, 256);

  const half = 128;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(c * half + 3, r * half + 3, half - 6, half - 6);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(c * half + 5, r * half + 5, half - 10, 8);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

export function createWoodPlankTexture(repeatX = 6, repeatY = 6): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const tones = ['#b9804e', '#a97142', '#c58c58', '#9c6639'];
  const plankH = 64;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = tones[i % tones.length]!;
    ctx.fillRect(0, i * plankH, 256, plankH - 2);
    ctx.fillStyle = '#5c3a1e';
    ctx.fillRect(0, (i + 1) * plankH - 2, 256, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}
