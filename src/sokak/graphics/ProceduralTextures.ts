import * as THREE from 'three';

/**
 * Tüm sahne dokularını keskin piksel ızgarasında (NearestFilter, mipmap kapalı)
 * üreten prosedürel piksel-art doku fabrikası.
 */
export class ProceduralTextures {
  private static cache = new Map<string, THREE.Texture>();
  private static toonGradient: THREE.DataTexture | null = null;

  public static getToonGradient(): THREE.DataTexture {
    if (this.toonGradient) return this.toonGradient;
    // 4 basamaklı keskin piksel ışık geçişi
    const colors = new Uint8Array([52, 118, 192, 255]);
    const tex = new THREE.DataTexture(colors, colors.length, 1, THREE.RedFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    this.toonGradient = tex;
    return tex;
  }

  private static finalizePixelTexture(
    canvas: HTMLCanvasElement,
    repeatX = 1,
    repeatY = 1
  ): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    if (repeatX > 1 || repeatY > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    tex.needsUpdate = true;
    return tex;
  }

  public static getSidewalkTexture(repeatX = 24, repeatY = 4): THREE.Texture {
    const key = `sidewalk_${repeatX}_${repeatY}`;
    const hit = this.cache.get(key);
    if (hit) return hit;

    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#565e68';
    ctx.fillRect(0, 0, 16, 16);

    // Kaldırım karo derzleri
    ctx.fillStyle = '#3b424a';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(8, 0, 1, 16);
    ctx.fillRect(0, 8, 16, 1);

    // Piksel taş dokusu varyasyonu
    ctx.fillStyle = '#656e7a';
    ctx.fillRect(2, 2, 2, 1);
    ctx.fillRect(11, 10, 2, 1);
    ctx.fillStyle = '#484f58';
    ctx.fillRect(5, 12, 1, 2);
    ctx.fillRect(13, 4, 1, 1);

    const tex = this.finalizePixelTexture(c, repeatX, repeatY);
    this.cache.set(key, tex);
    return tex;
  }

  public static getAsphaltTexture(repeatX = 20, repeatY = 2): THREE.Texture {
    const key = `asphalt_${repeatX}_${repeatY}`;
    const hit = this.cache.get(key);
    if (hit) return hit;

    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#252930';
    ctx.fillRect(0, 0, 32, 32);

    // Piksel çakıl gürültüsü
    const tones = ['#1e2228', '#2d323b', '#333944'];
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = tones[i % tones.length];
      const px = (i * 13) % 32;
      const py = (i * 19) % 32;
      ctx.fillRect(px, py, 1, 1);
    }

    // Orta kesikli şerit çizgisi
    ctx.fillStyle = '#c9b458';
    ctx.fillRect(4, 15, 14, 2);

    const tex = this.finalizePixelTexture(c, repeatX, repeatY);
    this.cache.set(key, tex);
    return tex;
  }

  public static getBuildingFacadeTexture(baseHex: string, nightLit: boolean): THREE.Texture {
    const key = `facade_${baseHex}_${nightLit ? 'n' : 'd'}`;
    const hit = this.cache.get(key);
    if (hit) return hit;

    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 48;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 32, 48);

    // Yatay kat silmeleri ve tuğla piksel izleri
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 16, 32, 2);
    ctx.fillRect(0, 32, 32, 2);

    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 2; y < 46; y += 4) {
      for (let x = (y % 8 === 0 ? 0 : 3); x < 30; x += 6) {
        ctx.fillRect(x, y, 3, 1);
      }
    }

    // Üst kat pencereleri (2x2 kat penceresi)
    const winPositions = [
      [5, 4], [19, 4],
      [5, 20], [19, 20]
    ];
    winPositions.forEach(([wx, wy], idx) => {
      ctx.fillStyle = '#1b222c';
      ctx.fillRect(wx - 1, wy - 1, 10, 10);
      const warmWindow = nightLit && idx % 2 === 0;
      ctx.fillStyle = warmWindow ? '#ffcf70' : '#35485c';
      ctx.fillRect(wx, wy, 8, 8);
      // Pencere doğrama artısı
      ctx.fillStyle = '#1b222c';
      ctx.fillRect(wx + 3, wy, 2, 8);
      ctx.fillRect(wx, wy + 3, 8, 2);
    });

    const tex = this.finalizePixelTexture(c, 1, 1);
    this.cache.set(key, tex);
    return tex;
  }

  public static getCardboardTexture(): THREE.Texture {
    const key = 'cardboard_tex';
    const hit = this.cache.get(key);
    if (hit) return hit;

    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#9c734b';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#7f5a36';
    for (let y = 0; y < 16; y += 2) {
      ctx.fillRect(0, y, 16, 1);
    }
    ctx.fillStyle = '#b5895d';
    ctx.fillRect(2, 3, 4, 2);
    const tex = this.finalizePixelTexture(c, 1, 1);
    this.cache.set(key, tex);
    return tex;
  }

  public static createPixelSignTexture(label: string, accentHex: number): THREE.Texture {
    const key = `sign:${accentHex}:${label}`;
    const cached = this.cache.get(key);
    if (cached) return cached;
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 24;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const hexStr = `#${accentHex.toString(16).padStart(6, '0')}`;
    ctx.fillStyle = '#121921';
    ctx.fillRect(0, 0, 96, 24);

    ctx.fillStyle = hexStr;
    ctx.fillRect(2, 2, 92, 20);

    ctx.fillStyle = '#141b22';
    ctx.fillRect(4, 4, 88, 16);

    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.slice(0, 13), 48, 12);

    const texture = this.finalizePixelTexture(c, 1, 1);
    this.cache.set(key, texture);
    return texture;
  }
}
