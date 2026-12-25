import { measureMicroText, microPixelText, streetLettering } from './StreetLettering.js'
import { pawOffset, vehicleHalfWidth, type Vehicle, type Walker } from './Traffic.js'
import { CROSSING_OFFSET, hasCrossing } from '../data/StreetLayout.js'
import type { EmberSource3D, PixelScreen, PointLight3D } from './PixelScreen.js'
import { StreetSprites } from './StreetSprites.js'
import { idleFrame,heelLift,sleepFrame } from './PlayerPose.js'
import { BLOCK_COUNT, districtOf, isStop, place, streetCart, type GameEngine } from '../core/GameEngine.js'
import { buildings } from '../data/GameContent.js'
import { shopBlocks } from '../core/Activities.js'
import {
  BAYER, complexions, copper, cream, deep, districtTrim, facades, gold,
  hash, ink, round, shopTrim, slate, streetNames, vehicleRoof, warm
} from './PixelPalette.js'

const MENU_STATES = new Set(['MENU', 'ORIGIN_SELECT', 'SETTINGS', 'STORIES'])
const FOCUS_STATES = new Set(['NIGHT_EVENT', 'DAY_SUMMARY', 'VICTORY', 'GAME_OVER'])
const PAUSED_STATES = new Set(['PAUSED', 'BAG', 'SKILLS', 'CAREER'])
const SHADOW_HEX = ['#090a1a18', '#090a1a28', '#090a1a38', '#090a1a4a', '#090a1a5c', '#090a1a6e', '#090a1a80']

export class PixelStreet {
  readonly canvas = document.createElement('canvas')
  private c = this.canvas.getContext('2d', { alpha: false })!
  private reflectCanvas?: HTMLCanvasElement
  private reflectCtx?: CanvasRenderingContext2D | null
  private lightCanvas?: HTMLCanvasElement
  private lightCtx?: CanvasRenderingContext2D | null
  private normalCanvas?: HTMLCanvasElement
  private normalCtx?: CanvasRenderingContext2D | null
  private canCache = false
  private lightScale = 0.25
  private nColorCache = new Map<number, string>()
  private glowStamps = new Map<string, HTMLCanvasElement>()
  private ditherCache = new Map<string, HTMLCanvasElement>()
  private skyCache?: { key: string; canvas: HTMLCanvasElement }
  private celestialCache = new Map<string, HTMLCanvasElement>()
  private cloudCache = new Map<number, HTMLCanvasElement>()
  private waterfrontCache = new Map<number, {
    bridgeCol: HTMLCanvasElement
    bridgeNorm: HTMLCanvasElement
    markCol: HTMLCanvasElement
    markNorm: HTMLCanvasElement
  }>()
  private bakingCache = false
  private staticKey = ''
  private staticDirty = true
  private pavingCache?: {
    wetCol: HTMLCanvasElement
    wetNorm: HTMLCanvasElement
    dryCol: HTMLCanvasElement
    dryNorm: HTMLCanvasElement
    grain: HTMLCanvasElement
  }
  private shopCache = new Map<string, {
    col: HTMLCanvasElement
    norm: HTMLCanvasElement
    lights: Array<[number, number, number, string, number]>
  }>()
  private captureLights?: Array<[number, number, number, string, number]>
  private normFlipX = 1
  private lights3D: PointLight3D[] = []
  private embers3D: EmberSource3D[] = []
  private sprites = new StreetSprites(() => { this.shopCache.clear(); this.staticDirty = true })
  private observer = new ResizeObserver(() => this.resize())
  private time = 0
  private axis = 1
  private phase = 0
  private strideLean=0
  private playerYOff=12
  private lastFoot=0
  private footDust:{x:number;age:number;dir:number;wet:boolean;snow:boolean}[]=[]
  private rewardAge=2
  private rewardKind=''
  private lastPlayer?:GameEngine['p']
  private lastDocs=0
  private lastIncome=0
  private hadJob=false
  private menuTaxi: Vehicle = {
    active: true, direction: 1, x: 0, velocity: 5.5, distance: 0, type: 'taxi', paint: '#f5b73b',
    length: 4.3, passed: false, cruise: 5.5, load: 0, door: false
  }
  private dogX = NaN
  private dogCycle = 0
  private dogDir = 1
  private ground = 0
  private visible: Walker[] = []
  private camera = 0
  private camFrac = 0
  private walkBias = 0
  private lookAhead = 0
  private zoom = 1
  private wasMenu?: boolean
  private center = 0
  private lastW = 0
  private lastH = 0
  private onWinResize = () => this.resize()

  worldX(fraction: number) {
    return (fraction * this.canvas.width - this.center) / 14
  }

  private drops = Array.from({ length: 340 }, (_, i) => [hash(i + 17), hash(i + 571), hash(i + 309)])
  private splashes = Array.from({ length: 44 }, (_, i) => [hash(i * 7 + 3), hash(i * 11 + 19), hash(i * 13 + 5)])
  private screen?: PixelScreen
  private disposed = false
  get renderer() { return this.screen?.renderer }
  get webglActive() { return !!this.screen }
  get softwareRenderer() { return !!this.screen?.softwareRenderer }
  still = false
  reduced = false
  quality = 2
  entityCount = 1
  pedestrianCount = 2

  constructor(host: HTMLElement, accelerate = false) {
    this.canvas.style.imageRendering = 'pixelated'
    host.append(this.canvas)
    try {
      this.canCache = typeof this.c.drawImage === 'function'
      if (accelerate) {
        const rc = document.createElement('canvas')
        if (rc && typeof rc.getContext === 'function') {
          const rctx = rc.getContext('2d', { alpha: false })
          if (rctx && typeof (rctx as CanvasRenderingContext2D).drawImage === 'function') {
            this.reflectCanvas = rc
            this.reflectCtx = rctx
          }
        }
        const lc = document.createElement('canvas')
        if (lc && typeof lc.getContext === 'function') {
          const lctx = lc.getContext('2d', { alpha: false })
          if (lctx && typeof (lctx as CanvasRenderingContext2D).createRadialGradient === 'function') {
            this.lightCanvas = lc
            this.lightCtx = lctx
          }
        }
        const nc = document.createElement('canvas')
        if (nc && typeof nc.getContext === 'function') {
          const nctx = nc.getContext('2d', { alpha: false })
          if (nctx && typeof (nctx as CanvasRenderingContext2D).drawImage === 'function') {
            this.normalCanvas = nc
            this.normalCtx = nctx
          }
        }
      }
    } catch { /* minimal test stub */ }
    this.observer.observe(host)
    window.addEventListener('resize', this.onWinResize)
    if (accelerate && typeof window !== 'undefined' && 'WebGL2RenderingContext' in window) void this.attachScreen(host)
    this.resize()
  }

  private async attachScreen(host: HTMLElement) {
    try {
      const { PixelScreen } = await import('./PixelScreen.js')
      if (this.disposed) return
      const context = document.createElement('canvas').getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: 'default'
      })
      if (!context || !this.lightCanvas) return
      this.screen = new PixelScreen(this.canvas, this.lightCanvas, context, this.normalCanvas)
      this.shopCache.clear()
      this.pavingCache = undefined
      this.waterfrontCache.clear()
      this.staticDirty = true
      this.screen.renderer.domElement.addEventListener('webglcontextlost', () => {
        if (this.disposed) return
        this.canvas.style.visibility = 'visible'
        this.screen?.dispose()
        this.screen = undefined
        this.staticDirty = true
      }, { once: true })
      host.prepend(this.screen.renderer.domElement)
      this.canvas.style.visibility = 'hidden'
    } catch {
      this.screen?.dispose()
      this.screen = undefined
    }
    this.resize()
  }

  resize() {
    const h = this.canvas.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 900)
    const w = this.canvas.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1440)
    this.lastW = w
    this.lastH = h
    this.staticDirty = true
    const ratio = Math.min(3, (typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1) || 1)
    // Yüksek okunabilirlikli, tam katlı HD piksel art mantıksal çözünürlüğü (zoom: Uzak / Orta / Yakın)
    const desired = [296, 224, 176][this.zoom] ?? 224
    const step = Math.max(1, round((h * ratio) / desired))
    const logical = round((h * ratio) / step)
    const height = Math.abs(logical - desired) < desired * 0.09 ? logical : desired
    this.canvas.height = Math.max(height, Math.ceil(([192, 152, 120][this.zoom] ?? 152) * h / Math.max(1, w)))
    this.canvas.width = Math.max(1, round((this.canvas.height * w) / Math.max(1, h)))
    this.c.imageSmoothingEnabled = false
    if (this.reflectCanvas) {
      this.reflectCanvas.width = this.canvas.width
      this.reflectCanvas.height = Math.max(64, Math.min(130, this.canvas.height))
    }
    if (this.lightCanvas) {
      // Işık haritası LinearFilter ile yumuşak yayıldığı için 1/4 çözünürlükte 16× daha hızlı çizilir & GPU'ya yüklenir!
      this.lightCanvas.width = Math.max(16, round(this.canvas.width * this.lightScale))
      this.lightCanvas.height = Math.max(16, round(this.canvas.height * this.lightScale))
    }
    if (this.normalCanvas && this.normalCtx) {
      this.normalCanvas.width = this.canvas.width
      this.normalCanvas.height = this.canvas.height
      this.normalCtx.imageSmoothingEnabled = false
    }
    this.screen?.resize(w, h, this.quality)
  }

  private readonly b = (x: number, y: number, w: number, h: number, color: string) => {
    this.c.fillStyle = color
    this.c.fillRect(round(x), round(y), round(w), round(h))
  }

  private rect(x: number, y: number, w: number, h: number, color: string) {
    this.c.fillStyle = color
    this.c.fillRect(round(x), round(y), round(w), round(h))
  }

  /** G-Buffer piksel normal + materyal/speküler/su maskesi damgalama (sıfır-tahsisli önbellekli RGB) */
  private nRect(x: number, y: number, w: number, h: number, nx: number, ny: number, spec: number) {
    if (!this.screen && !this.bakingCache) return
    const nc = this.normalCtx
    if (!nc) return
    const rw = round(w), rh = round(h)
    if (rw <= 0 || rh <= 0) return
    const r = Math.max(0, Math.min(255, round(128 + nx * this.normFlipX * 127))) & 252
    const g = Math.max(0, Math.min(255, round(128 + ny * 127))) & 252
    const b = Math.max(0, Math.min(255, round(spec * 255))) & 252
    const key = (r << 16) | (g << 8) | b
    let css = this.nColorCache.get(key)
    if (!css) {
      css = `rgb(${r},${g},${b})`
      this.nColorCache.set(key, css)
    }
    nc.fillStyle = css
    nc.fillRect(round(x), round(y), rw, rh)
  }

  /** Otomatik 4-kenar 3B piksel pah (bevel) normal kabartması */
  private nBevel(x: number, y: number, w: number, h: number, spec: number, strength = 0.64, faceNy = 0.08) {
    if ((!this.screen && !this.bakingCache) || !this.normalCtx) return
    const rx = round(x), ry = round(y), rw = round(w), rh = round(h)
    if (rw <= 0 || rh <= 0) return
    this.nRect(rx, ry, rw, rh, 0, faceNy, spec)
    if (rw >= 3) {
      this.nRect(rx, ry, 1, rh, -strength, faceNy, spec)
      this.nRect(rx + rw - 1, ry, 1, rh, strength, faceNy, spec)
    }
    if (rh >= 3) {
      this.nRect(rx, ry, rw, 1, 0, strength, Math.min(0.7, spec + 0.08))
      this.nRect(rx, ry + rh - 1, rw, 1, 0, -strength * 0.72, spec * 0.85)
    }
  }

  /** Silindirik 3B normal damgası (kule, direk, demir varil, ağaç gövdesi, karakter gövdesi) */
  private nCylinder(x: number, y: number, w: number, h: number, spec: number, ny = 0.1) {
    if ((!this.screen && !this.bakingCache) || !this.normalCtx) return
    const rx = round(x), ry = round(y), rw = round(w), rh = round(h)
    if (rw <= 1 || rh <= 0) return
    const step = rw > 18 ? 2 : 1
    for (let dx = 0; dx < rw; dx += step) {
      const nx = ((dx + step * 0.5) / rw) * 2 - 1
      this.nRect(rx + dx, ry, Math.min(step, rw - dx), rh, nx * 0.78, ny, spec)
    }
  }

  private saveTransform(x: number, y: number, scaleX = 1) {
    const rx = round(x), ry = round(y)
    this.c.save()
    this.c.translate(rx, ry)
    this.c.scale(scaleX, 1)
    if (this.screen && this.normalCtx) {
      this.normalCtx.save()
      this.normalCtx.translate(rx, ry)
      this.normalCtx.scale(scaleX, 1)
    }
    this.normFlipX = scaleX < 0 ? -1 : 1
  }

  private shiftTransform(dx: number, dy: number) {
    this.c.translate(dx, dy)
    if (this.screen && this.normalCtx) this.normalCtx.translate(dx, dy)
  }

  private restoreTransform() {
    this.c.restore()
    if (this.screen && this.normalCtx) this.normalCtx.restore()
    this.normFlipX = 1
  }

  /** Sahne piksel koordinatından WebGL2 noktasal/konik ışık kaynağı kaydet */
  private pushLight3D(px: number, py: number, z: number, radiusPx: number, r: number, g: number, b: number, cone = 0) {
    if (!this.screen) return
    const w = this.canvas.width, h = this.canvas.height
    if (!w || !h) return
    if (px < -radiusPx || px > w + radiusPx || py < -radiusPx || py > h + radiusPx) return
    this.lights3D.push({
      x: px / w,
      y: 1 - py / h,
      z,
      radius: radiusPx / h,
      r,
      g,
      b,
      cone
    })
  }

  /** Kaldırıma ağırlıkla oturan 3 katmanlı eliptik piksel temas gölgesi (+ isteğe bağlı sıcak ateş zemin yansıması) */
  private drawGroundShadow(cx: number, footY: number, rx: number, warmPower = 0) {
    const b = this.b
    const r = Math.max(4, round(rx))
    const x = round(cx), y = round(footY)
    if (warmPower > 0.05) {
      const wr = round(r * 2.1)
      b(x - wr, y - 2, wr * 2, 4, warmPower > 0.45 ? '#ff913026' : '#ff913018')
      b(x - round(wr * 0.72), y - 1, round(wr * 1.44), 2, warmPower > 0.45 ? '#ffc4592c' : '#ffc4591c')
    }
    const core = Math.max(3, round(r * 0.68))
    const feather = Math.max(3, round(r * 0.58))
    b(x - r, y - 1, r * 2, 2, '#090b1774')
    b(x - core, y - 1, core * 2, 1, '#060812cc')
    b(x - feather, y + 1, feather * 2, 1, '#090b1738')
  }

  /** Kaldırım üzerinde en yakın sokak lambası, varil ateşi ve geçen araç farına göre uzayıp dönen gerçek 2.5D piksel gölgesi! */
  private drawCastShadow(screenX: number, footY: number, widthPx: number, heightPx: number, center: number, g: GameEngine, night: boolean, menu: boolean) {
    if (this.reduced || this.quality === 0) return
    const b = this.b
    const worldX = (screenX - center) / 14
    const zone = Math.max(0, Math.min(BLOCK_COUNT - 1, round(worldX / 12)))

    // Baskın yakın ışık kaynağını bul (önce yanan varil, sonra geçen araç farı, sonra sokak lambası)
    let lightX = center + zone * 168 + 77
    let lightStrength = night || menu ? 0.42 : 0.22
    if (!menu && zone % 3 === 0 && g.ecosystem.getFuel(zone) > 12) {
      const barrelX = center + zone * 168 + 36
      if (Math.abs(screenX - barrelX) < 76) {
        lightX = barrelX
        lightStrength = 0.50
      }
    }
    if (!menu) {
      for (const car of g.traffic.cars) {
        if (!car.active) continue
        const headX = center + car.x * 14 + car.direction * vehicleHalfWidth(car.length)
        const dist = (screenX - headX) * car.direction
        if (dist > -14 && dist < 115) {
          lightX = headX - car.direction * 12
          lightStrength = Math.max(lightStrength, night ? 0.56 : 0.34)
          break
        }
      }
    }

    const dx = screenX - lightX
    const skew = Math.max(-16, Math.min(16, dx * 0.24))
    const stretch = 1 + Math.min(0.65, Math.abs(dx) / 140)
    const sw = Math.max(6, round(widthPx * stretch))
    const layers = Math.max(2, Math.min(4, round(heightPx / 9)))
    for (let s = 0; s < layers; s++) {
      const frac = (s + 1) / layers
      const ox = round(skew * frac)
      const lw = Math.max(4, round(sw * (1 - frac * 0.28)))
      const idx = Math.max(0, Math.min(SHADOW_HEX.length - 1, round(lightStrength * (1 - frac * 0.52) * 10)))
      b(screenX - round(lw / 2) + ox, footY + s, lw, 1, SHADOW_HEX[idx])
    }
  }

  /** Önceden pişirilmiş 64×64 radyal ışık damgası (kare başına 0 createRadialGradient çağrısı!) */
  private getGlowStamp(color: string) {
    let stamp = this.glowStamps.get(color)
    if (stamp) return stamp
    stamp = document.createElement('canvas')
    stamp.width = 64
    stamp.height = 64
    const sc = stamp.getContext('2d')!
    const g = sc.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, color + 'ff')
    g.addColorStop(0.46, color + '6b')
    g.addColorStop(1, color + '00')
    sc.fillStyle = g
    sc.fillRect(0, 0, 64, 64)
    this.glowStamps.set(color, stamp)
    return stamp
  }

  private glow(x: number, y: number, r: number, color = '#ffb44e', alpha = 0.34) {
    if (this.captureLights) {
      this.captureLights.push([x, y, r, color, alpha])
      return
    }
    if (this.reduced && r < 26) return
    const gx = round(x), gy = round(y), gr = Math.max(2, round(r))
    if (this.canCache) {
      const stamp = this.getGlowStamp(color)
      // Three.js HD-2D aktifken tüm parlama/ışık WebGL2 ışık haritasından gelir — ana tuvalde 0 fazla çizim!
      if (!this.screen) {
        const c = this.c
        const prev = c.globalAlpha
        c.globalAlpha = Math.max(0, Math.min(1, alpha))
        c.drawImage(stamp, gx - gr, gy - gr, gr * 2, gr * 2)
        c.globalAlpha = prev
      }
      const lc = this.screen ? this.lightCtx : null
      if (lc) {
        const s = this.lightScale
        const lr = gr * 1.10 * s
        const lx = gx * s, ly = gy * s
        lc.globalAlpha = Math.min(0.52, alpha * 1.05)
        lc.drawImage(stamp, lx - lr, ly - lr, lr * 2, lr * 2)
        lc.globalAlpha = 1
      }
      return
    }
    const c = this.c
    const g = c.createRadialGradient(gx, gy, 0, gx, gy, gr)
    const hexAlpha = Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, '0')
    g.addColorStop(0, color + hexAlpha)
    g.addColorStop(0.45, color + Math.round(alpha * 0.42 * 255).toString(16).padStart(2, '0'))
    g.addColorStop(1, color + '00')
    c.fillStyle = g
    c.fillRect(gx - gr, gy - gr, gr * 2, gr * 2)
  }

  /** Önbellekli Bayer dithering gökyüzü geçiş şeridi (1.300 fillRect yerine ~8 drawImage!) */
  private ditherBand(w: number, yStart: number, bandH: number, colorA: string, colorB: string) {
    if (this.canCache) {
      const key = `${bandH}|${colorA}|${colorB}`
      let tile = this.ditherCache.get(key)
      if (!tile) {
        tile = document.createElement('canvas')
        tile.width = 64
        tile.height = bandH
        const tc = tile.getContext('2d', { alpha: false })!
        for (let dy = 0; dy < bandH; dy += 2) {
          const ratio = dy / Math.max(1, bandH)
          const row = BAYER[(dy >> 1) & 3]
          for (let x = 0; x < 64; x += 2) {
            tc.fillStyle = ratio * 16 > row[(x >> 1) & 3] ? colorB : colorA
            tc.fillRect(x, dy, 2, 2)
          }
        }
        this.ditherCache.set(key, tile)
      }
      const sy = round(yStart)
      for (let x = 0; x < w; x += 64) this.c.drawImage(tile, x, sy)
      return
    }
    const b = this.b
    const step = 2
    for (let dy = 0; dy < bandH; dy += step) {
      const ratio = dy / Math.max(1, bandH)
      const row = BAYER[(dy >> 1) & 3]
      for (let x = 0; x < w; x += step) {
        if (ratio * 16 > row[(x >> 1) & 3]) b(x, yStart + dy, step, step, colorB)
        else b(x, yStart + dy, step, step, colorA)
      }
    }
  }

  /** Önbellekli 4 tonlu İstanbul piksel bulutu (360 fillRect yerine 6 drawImage!) */
  private getCloudSprite(storm: boolean, night: boolean) {
    const key = storm ? 2 : night ? 1 : 0
    let tile = this.cloudCache.get(key)
    if (tile) return tile
    tile = document.createElement('canvas')
    tile.width = 76
    tile.height = 30
    const tc = tile.getContext('2d')!
    const prevC = this.c
    this.c = tc
    this.paintCloud(36, 22, 1, storm, night)
    this.c = prevC
    this.cloudCache.set(key, tile)
    return tile
  }

  private paintCloud(cx: number, cy: number, scale: number, storm: boolean, night: boolean) {
    const b = this.b
    const deepC = storm ? '#1b2033dd' : night ? '#1b1f38cc' : '#523e57bb'
    const base = storm ? '#282f47dd' : night ? '#272c4acc' : '#70516abb'
    const mid = storm ? '#3c4663cc' : night ? '#3f476cbb' : '#b27a72aa'
    const rim = storm ? '#667494aa' : night ? '#7e8bb399' : '#f2c8a2bb'
    const puffs = [
      [-22, 3, 6], [-13, -2, 9], [-2, -5, 11], [10, -3, 9], [20, 1, 7], [28, 3, 5]
    ]
    for (const [ox, oy, rad] of puffs) {
      const r = Math.max(3, round(rad * scale))
      const px = round(cx + ox * scale), py = round(cy + oy * scale)
      for (let dy = -r; dy <= round(r * 0.44); dy++) {
        const span = round(Math.sqrt(Math.max(0, r * r - dy * dy)))
        const t = (dy + r) / Math.max(1, r * 1.44)
        const col = t > 0.78 ? deepC : t > 0.50 ? base : t > 0.22 ? mid : rim
        b(px - span, py + dy, span * 2, 1, col)
        if (Math.abs(t - 0.50) < 0.08 && span > 4) {
          for (let dx = -span + 2; dx < span - 2; dx += 3) b(px + dx, py + dy, 1, 1, mid)
        }
        if (dy <= -r * 0.55 && span > 3) {
          b(px - span + 2, py + dy, round(span * 0.85), 1, rim)
        }
      }
    }
    b(round(cx - 26 * scale), round(cy + 4 * scale), round(58 * scale), 2, deepC)
  }

  private drawCloud(cx: number, cy: number, scale: number, storm: boolean, night: boolean) {
    if (this.canCache) {
      const sprite = this.getCloudSprite(storm, night)
      this.c.drawImage(
        sprite,
        round(cx - 36 * scale),
        round(cy - 22 * scale),
        round(76 * scale),
        round(30 * scale)
      )
      return
    }
    this.paintCloud(cx, cy, scale, storm, night)
  }

  /** Boğaz Köprüsü, Süleymaniye Camii ve Galata Kulesi önbellekli İstanbul silüeti */
  private getWaterfrontCache(night: boolean) {
    const key = night ? 1 : 0
    let entry = this.waterfrontCache.get(key)
    if (entry) return entry
    const silDark = night ? '#181a33' : '#3b2f52'
    const silMid = night ? '#282a4a' : '#5e4263'
    const silRim = night ? '#69597d' : '#d48772'

    const bridgeCol = document.createElement('canvas')
    const bridgeNorm = document.createElement('canvas')
    bridgeCol.width = bridgeNorm.width = 144
    bridgeCol.height = bridgeNorm.height = 56
    const markCol = document.createElement('canvas')
    const markNorm = document.createElement('canvas')
    markCol.width = markNorm.width = 116
    markCol.height = markNorm.height = 82

    const prevC = this.c, prevN = this.normalCtx, prevBake = this.bakingCache
    this.bakingCache = true
    const b = this.b

    // 1. Boğaz Asma Köprüsü (origin: bx = 72, y = 52)
    this.c = bridgeCol.getContext('2d')!
    this.normalCtx = bridgeNorm.getContext('2d')!
    const bx = 72, by = 52
    for (const tx of [bx - 36, bx + 36]) {
      b(tx - 2, by - 48, 5, 50, silDark)
      b(tx - 1, by - 48, 2, 50, silMid)
      this.nCylinder(tx - 2, by - 48, 5, 50, 0.22)
      b(tx - 4, by - 38, 9, 2, silDark)
      b(tx - 4, by - 26, 9, 2, silDark)
      b(tx - 4, by - 15, 9, 2, silDark)
    }
    b(bx - 68, by - 14, 136, 2, silDark)
    this.nRect(bx - 68, by - 14, 136, 2, 0, 0.35, 0.18)
    for (let i = -64; i <= 64; i += 2) {
      const f = i < -36 ? (i + 64) / 28 : i > 36 ? (64 - i) / 28 : Math.abs(i) / 36
      const cy = round(by - 16 - 30 * f * f)
      b(bx + i, cy, 2, 1, silRim)
      if (i % 5 === 0) {
        b(bx + i, cy, 1, by - 14 - cy, silMid)
        b(bx + i, by - 15, 1, 1, warm)
      }
    }

    // 2. Büyük İstanbul Camii + Galata Kulesi (origin: x = 70, y = 78)
    this.c = markCol.getContext('2d')!
    this.normalCtx = markNorm.getContext('2d')!
    const ox = 70, oy = 78
    const d = ox - 34
    b(d - 24, oy - 19, 49, 21, silDark)
    b(d - 21, oy - 19, 32, 19, silMid)
    this.nBevel(d - 24, oy - 19, 49, 21, 0.22, 0.45)
    for (const side of [-14, 14]) {
      for (let i = 0; i < 8; i++) {
        const r = round(Math.sqrt(64 - i * i))
        b(d + side - r, oy - 19 - i, r * 2, 1, silDark)
        b(d + side - r, oy - 19 - i, 2, 1, silRim)
      }
      this.nCylinder(d + side - 8, oy - 27, 16, 8, 0.28, 0.45)
    }
    b(d - 13, oy - 24, 27, 6, silMid)
    for (let i = 0; i < 14; i++) {
      const r = round(Math.sqrt(196 - i * i))
      b(d - r, oy - 24 - i, r * 2, 1, silDark)
      b(d - r + 1, oy - 24 - i, Math.max(1, round(r * 0.65)), 1, silMid)
      b(d - r, oy - 24 - i, 1, 1, silRim)
    }
    this.nCylinder(d - 14, oy - 38, 28, 14, 0.32, 0.55)
    b(d, oy - 42, 1, 5, silDark)
    b(d, oy - 43, 1, 1, gold)
    for (const [k, tall] of [[-28, 48], [28, 48], [-21, 39], [21, 39]] as const) {
      b(d + k, oy - tall, 3, tall + 2, silDark)
      b(d + k, oy - tall, 1, tall + 2, silRim)
      this.nCylinder(d + k, oy - tall - 9, 3, tall + 11, 0.25)
      b(d + k + 1, oy - tall - 9, 1, 9, silDark)
      for (const s of [round(tall * 0.58), round(tall * 0.8)]) {
        b(d + k - 1, oy - s, 5, 2, silMid)
        b(d + k, oy - s, 3, 1, warm)
      }
    }
    for (let i = 0; i < 11; i++) {
      b(d - 21 + i * 4, oy - 14, 2, 5, hash(i + 2) < 0.72 ? gold : silDark)
    }
    const gx = ox + 22
    b(gx - 9, oy - 45, 19, 47, silDark)
    b(gx - 8, oy - 45, 11, 45, silMid)
    b(gx - 8, oy - 45, 2, 45, silRim)
    this.nCylinder(gx - 9, oy - 45, 19, 47, 0.26)
    b(gx - 11, oy - 49, 23, 6, silDark)
    for (let i = 0; i < 20; i++) {
      const shrink = Math.floor(i * 0.55)
      b(gx - 10 + shrink, oy - 50 - i, 21 - 2 * shrink, 1, silDark)
      b(gx - 9 + shrink, oy - 50 - i, Math.max(1, 7 - shrink), 1, silMid)
    }
    this.nCylinder(gx - 9, oy - 70, 18, 22, 0.34, 0.45)
    b(gx, oy - 75, 1, 6, silDark)
    b(gx, oy - 76, 1, 1, cream)
    for (let i = -3; i <= 3; i++) {
      b(gx + i * 3 - 1, oy - 48, 2, 3, i % 2 ? gold : cream)
      b(gx + i * 3, oy - 43, 1, 4, silRim)
    }
    b(gx - 11, oy - 43, 23, 1, silRim)
    for (let i = 0; i < 4; i++) {
      for (let j = -1; j < 2; j++) b(gx + j * 5, oy - 34 + i * 8, 2, 4, (i + j) % 2 === 0 ? '#f0a770' : silDark)
    }

    this.c = prevC
    this.normalCtx = prevN
    this.bakingCache = prevBake
    entry = { bridgeCol, bridgeNorm, markCol, markNorm }
    this.waterfrontCache.set(key, entry)
    return entry
  }

  /** Boğaz Köprüsü, Süleymaniye tarzı büyük cami, Galata Kulesi ve tepeli İstanbul silüeti */
  private waterfront(w: number, y: number, night: boolean) {
    const b = this.b
    const cam = this.camera * 0.095
    const x = round(w * 0.48 - cam)
    const silDark = night ? '#181a33' : '#3b2f52'
    const silRim = night ? '#69597d' : '#d48772'
    const bx = x - 88

    if (this.canCache) {
      const wf = this.getWaterfrontCache(night)
      this.c.drawImage(wf.bridgeCol, bx - 72, round(y) - 52)
      if (this.screen && this.normalCtx) this.normalCtx.drawImage(wf.bridgeNorm, bx - 72, round(y) - 52)
      for (const tx of [bx - 36, bx + 36]) {
        if (Math.sin(this.time * 2.8 + tx) > -0.2) {
          b(tx, y - 50, 2, 2, '#ff594a')
          this.glow(tx + 1, y - 49, 7, '#ff594a', 0.35)
        }
      }
      for (let i = -3; i < Math.ceil(w / 14) + 3; i++) {
        const hx = i * 14 - round(cam % 14)
        const hillH = 8 + round(Math.sin(i * 0.34) * 7 + hash(i + 40) * 11)
        b(hx, y - hillH, 15, hillH + 2, silDark)
        b(hx, y - hillH, 15, 1, silRim)
        this.nRect(hx, y - hillH, 15, hillH + 2, 0, 0.25, 0.12)
        for (let k = 0; k < 4; k++) {
          if (hash(i * 19 + k) > (night ? 0.32 : 0.62)) {
            b(hx + 2 + (k % 3) * 4, y - hillH + 3 + Math.floor(k / 2) * 3, 2, 1, k % 2 ? warm : '#f09e66')
          }
        }
      }
      this.c.drawImage(wf.markCol, x - 70, round(y) - 78)
      if (this.screen && this.normalCtx) this.normalCtx.drawImage(wf.markNorm, x - 70, round(y) - 78)
      this.glow(x + 22, y - 46, 22, '#ffbe66', 0.22)
      return
    }

    const silMid = night ? '#282a4a' : '#5e4263'
    // Fallback (minimal Node stub)
    for (const tx of [bx - 36, bx + 36]) {
      b(tx - 2, y - 48, 5, 50, silDark)
      b(tx - 1, y - 48, 2, 50, silMid)
    }
    b(bx - 68, y - 14, 136, 2, silDark)
    for (let i = -3; i < Math.ceil(w / 14) + 3; i++) {
      const hx = i * 14 - round(cam % 14)
      const hillH = 8 + round(Math.sin(i * 0.34) * 7 + hash(i + 40) * 11)
      b(hx, y - hillH, 15, hillH + 2, silDark)
    }
    const gx = x + 22
    b(gx - 9, y - 45, 19, 47, silDark)
    this.glow(gx, y - 46, 22, '#ffbe66', 0.22)
  }

  /** Zengin çok tonlu, doğal gölgeli İstanbul çınar/ıhlamur ağacı */
  private tree(x: number, y: number, seed: number) {
    const b = this.b
    const autumn = seed % 3 === 1
    const pal = autumn
      ? ['#3b2135', '#75343c', '#ab4c33', '#dc7d3e', '#f5b856']
      : ['#13232e', '#1c3b3e', '#28564e', '#467d5c', '#82aa63']
    const sway = this.still ? 0 : Math.sin(this.time * 1.4 + seed * 2.1) * 1.2

    // Taş ağaç havuzu
    b(x - 11, y - 6, 22, 10, ink)
    b(x - 10, y - 5, 20, 8, '#695c66')
    b(x - 11, y - 6, 22, 2, '#9a8a90')
    b(x - 9, y - 3, 5, 6, '#84747c')
    this.nBevel(x - 11, y - 6, 22, 10, 0.26, 0.65)

    // Kıvrımlı gövde ve dallar
    b(x - 4, y - 34, 8, 30, ink)
    b(x - 3, y - 33, 5, 29, '#5c3c3a')
    b(x - 2, y - 30, 2, 25, '#8a5d52')
    this.nCylinder(x - 4, y - 34, 8, 30, 0.16)
    b(x - 8, y - 28, 5, 3, '#5c3c3a')
    b(x + 3, y - 24, 6, 3, '#5c3c3a')

    // Çok katmanlı organik yaprak kümeleri (ışık üst-soldan gelir)
    const clusters = [
      [-11, -35, 9], [10, -33, 9], [0, -45, 11], [-7, -42, 9], [8, -41, 8],
      [-13, -29, 7], [13, -27, 7], [0, -34, 10]
    ]
    for (let j = 0; j < clusters.length; j++) {
      const [cx, cy, r] = clusters[j]
      const ax = round(x + cx + sway * (j < 5 ? 1 : 0.5))
      const az = round(y + cy)
      this.nBevel(ax - r, az - r, r * 2, r * 2, 0.14, 0.55, 0.32)
      for (let v = -r; v <= r; v++) {
        const span = round(Math.sqrt(r * r - v * v))
        const tone = v < -r * 0.55 ? 3 : v < 0 ? 2 : v < r * 0.55 ? 1 : 0
        b(ax - span, az + v, span * 2 + 1, 1, pal[tone])
        // Üst sol yaprak parlaklığı
        if (v < -r * 0.25 && span > 3) b(ax - span + 1, az + v, round(span * 0.7), 1, pal[v < -r * 0.65 ? 4 : 3])
      }
      // Yaprak içi mikro piksel dokusu
      for (let k = 0; k < 6; k++) {
        const lx = ax - r * 0.6 + hash(k * 7 + j + seed) * r * 1.2
        const ly = az - r * 0.5 + hash(k * 13 + j) * r * 0.9
        b(lx, ly, 2, 1, pal[(k + 2) % 5])
      }
    }
  }

  /** Önbellekli Arnavut kaldırımı (renk + 3B normal şeridi) ve asfalt tanecik karosu */
  private ensurePavingCache() {
    if (this.pavingCache) return this.pavingCache
    const bakeSidewalk = (wet: boolean) => {
      const col = document.createElement('canvas')
      const norm = document.createElement('canvas')
      col.width = norm.width = 96
      col.height = norm.height = 15
      const cc = col.getContext('2d', { alpha: false })!
      const nc = norm.getContext('2d', { alpha: false })!
      cc.fillStyle = wet ? '#252638' : '#3a3548'
      cc.fillRect(0, 0, 96, 15)
      const prevC = this.c, prevN = this.normalCtx, prevBake = this.bakingCache
      this.c = cc
      this.normalCtx = nc
      this.bakingCache = true
      for (let row = 0; row < 3; row++) {
        const off = (row * 8) % 16
        for (let i = -1; i < 7; i++) {
          const x = i * 16 + off, z = row * 5
          const tone = (i + row) % 3 === 0 ? (wet ? '#33344a' : '#4a455c') : (wet ? '#3e3d54' : '#585168')
          this.rect(x, z, 15, 4, tone)
          this.rect(x, z, 15, 1, wet ? '#6c6882' : '#7b7186')
          this.rect(x, z + 3, 15, 1, '#1d1c2e')
          this.nBevel(x, z, 15, 4, wet ? 0.60 : 0.26, 0.48, 0.40)
          if (wet && hash(i * 5 + row) > 0.55) this.rect(x + 2, z + 1, 5 + (Math.abs(i) % 6), 1, '#9fb6d144')
        }
      }
      this.c = prevC
      this.normalCtx = prevN
      this.bakingCache = prevBake
      return { col, norm }
    }
    const wPair = bakeSidewalk(true)
    const dPair = bakeSidewalk(false)
    const grain = document.createElement('canvas')
    grain.width = 128
    grain.height = 64
    const gc = grain.getContext('2d')!
    for (let i = 0; i < 180; i++) {
      gc.fillStyle = i % 4 ? '#6b68852b' : '#080b184d'
      gc.fillRect(round(hash(i + 30) * 124), round(hash(i * 7 + 36) * 63), 1 + (i % 4), 1)
    }
    this.pavingCache = { wetCol: wPair.col, wetNorm: wPair.norm, dryCol: dPair.col, dryNorm: dPair.norm, grain }
    return this.pavingCache
  }

  /** Islak Arnavut kaldırımı / andezit taşları ve yağışlı asfalt dokusu */
  private paving(w: number, y: number, center: number, wet: boolean) {
    const b = this.b
    // Zemin temel G-Buffer normalleri (kaldırım = taş speküler, ıslak asfalt = 3B su kırılması!)
    this.nRect(0, y, w, 16, 0, 0.42, wet ? 0.56 : 0.24)
    this.nRect(0, y + 16, w, Math.max(1, this.canvas.height - y - 16), 0, 0.32, wet ? 0.78 : 0.22)
    if (this.canCache) {
      const pc = this.ensurePavingCache()
      const swCol = wet ? pc.wetCol : pc.dryCol
      const swNorm = wet ? pc.wetNorm : pc.dryNorm
      const swOff = ((round(center) % 96) + 96) % 96
      for (let x = swOff - 96; x < w; x += 96) {
        this.c.drawImage(swCol, x, y)
        if (this.screen && this.normalCtx) this.normalCtx.drawImage(swNorm, x, y)
      }
      const gOff = ((round(center) % 128) + 128) % 128
      for (let gx = gOff - 128; gx < w; gx += 128) {
        for (let gy = y + 20; gy < this.canvas.height; gy += 64) {
          this.c.drawImage(pc.grain, gx, gy)
        }
      }
    } else {
      for (let row = 0; row < 3; row++) {
        const offset = ((center + row * 8) % 16 + 16) % 16
        for (let i = -2; i < w / 16 + 2; i++) {
          const x = i * 16 + offset, z = y + row * 5
          const tone = (i + row) % 3 === 0 ? (wet ? '#33344a' : '#4a455c') : (wet ? '#3e3d54' : '#585168')
          b(x, z, 15, 4, tone)
          b(x, z, 15, 1, wet ? '#6c6882' : '#7b7186')
          b(x, z + 3, 15, 1, '#1d1c2e')
          if (wet && hash(i * 5 + row) > 0.55) b(x + 2, z + 1, 5 + (i % 6), 1, '#9fb6d144')
        }
      }
      for (let i = 0; i < w * 1.1; i++) {
        const x = ((hash(i + 30) * w + center) % w + w) % w
        const z = y + 20 + hash(i * 7 + 36) * Math.max(1, this.canvas.height - y - 20)
        b(x, z, 1 + (i % 4), 1, i % 4 ? '#6b68852b' : '#080b184d')
      }
    }
    if (wet) {
      const roadH = Math.max(18, this.canvas.height - y - 22)
      for (let p = -1; p < Math.ceil(w / 92) + 1; p++) {
        const px = p * 92 + ((center % 92) + 92) % 92 - 20
        const py = y + 26 + round(hash(p + 19) * Math.max(6, roadH - 18))
        const pw = 24 + (Math.abs(p) % 3) * 8
        const ph = 5 + (Math.abs(p) % 2) * 2
        // Koyu ayna su birikintisi + Three.js su dalgası kırılma maskesi (spec=0.96 -> tam ayna su!)
        b(px + 2, py, pw - 4, ph, '#0f1629aa')
        b(px, py + 1, pw, ph - 2, '#131d33aa')
        b(px + 3, py, pw - 6, 1, '#7ea0c438')
        b(px + 5, py + 2, round(pw * 0.45), 1, '#ffcf8042')
        this.nRect(px, py, pw, ph, 0, 0.65, 0.96)
        // Su birikintisi içinde genişleyen yağmur halkası
        if (!this.reduced) {
          const ring = (this.time * 2.6 + hash(p * 7 + 3) * 5) % 1
          const rad = 1 + round(ring * 5)
          const rcx = px + round(pw * 0.55), rcy = py + round(ph * 0.5)
          if (ring < 0.72) {
            b(rcx - rad, rcy, 1, 1, '#d4e8ff77')
            b(rcx + rad, rcy, 1, 1, '#d4e8ff77')
            if (rad > 2) {
              b(rcx - rad + 2, rcy - 1, rad * 2 - 4, 1, '#b8d6f544')
              b(rcx - rad + 2, rcy + 1, rad * 2 - 4, 1, '#b8d6f544')
            }
          }
        }
      }
    }
  }

  /** 7 tamamen özgün mimarili İstanbul binası — statik cephe/normal önbelleği + canlı dinamik katman! */
  private shop(
    x: number,
    y: number,
    i: number,
    kind: number,
    night: boolean,
    showDistrict: boolean,
    fuel = 82,
    snow = 0,
    binSearched: boolean|'active' = false,
    minutes = 720,
    disturbed = false,
    menu = false
  ) {
    const snowBucket = snow > 0.55 ? 3 : snow > 0.25 ? 2 : snow > 0.08 ? 1 : 0
    const shutterMode = menu ? 0
      : kind === 2 ? (minutes >= 1320 ? 2 : minutes >= 1200 ? 1 : 0)
      : kind === 0 ? (minutes >= 1260 ? 2 : 0)
      : (minutes >= 1320 ? 2 : 0)

    if (this.canCache) {
      const key = `${i}|${kind}|${night ? 1 : 0}|${snowBucket}|${binSearched}|${shutterMode}|${menu ? 1 : 0}`
      let entry = this.shopCache.get(key)
      if (entry) {
        // LRU dokunuşu: aktif bloklar önbellekte sıcak kalır
        this.shopCache.delete(key)
        this.shopCache.set(key, entry)
      } else {
        const col = document.createElement('canvas')
        const norm = document.createElement('canvas')
        col.width = norm.width = 196
        col.height = norm.height = 188
        const cc = col.getContext('2d')!
        const nc = norm.getContext('2d')!
        cc.imageSmoothingEnabled = false
        nc.imageSmoothingEnabled = false
        const lights: Array<[number, number, number, string, number]> = []
        const prevC = this.c, prevN = this.normalCtx, prevStill = this.still, prevBake = this.bakingCache
        this.c = cc
        this.normalCtx = nc
        this.still = true
        this.bakingCache = true
        this.captureLights = lights
        this.renderShopBase(96, 176, i, kind, night, snow, binSearched, shutterMode, minutes, menu)
        this.captureLights = undefined
        this.c = prevC
        this.normalCtx = prevN
        this.still = prevStill
        this.bakingCache = prevBake
        if (this.shopCache.size >= 28) {
          const firstKey = this.shopCache.keys().next().value
          if (firstKey !== undefined) this.shopCache.delete(firstKey)
        }
        entry = { col, norm, lights }
        this.shopCache.set(key, entry)
      }
      const dx = round(x - 96), dy = round(y - 176)
      this.c.drawImage(entry.col, dx, dy)
      if (this.screen && this.normalCtx) this.normalCtx.drawImage(entry.norm, dx, dy)
      for (const [lx, ly, r, colHex, a] of entry.lights) {
        this.glow(dx + lx, dy + ly, r, colHex, a)
      }
    } else {
      this.renderShopBase(x, y, i, kind, night, snow, binSearched, shutterMode, minutes, menu)
    }

    this.renderShopDynamic(x, y, i, kind, night, showDistrict, fuel, minutes, disturbed, menu)
  }

  private renderShopBase(
    x: number,
    y: number,
    i: number,
    kind: number,
    night: boolean,
    snow: number,
    binSearched: boolean|'active',
    shutterMode: number,
    minutes: number,
    menu: boolean
  ) {
    const b = this.b, c = this.c
    const [accent, accentDark, accentHi] = shopTrim[kind]
    const area = districtOf(i)
    const [wallCol, wallDark, wallHi] = facades[area][i % 3]
    const top = y - [118, 130, 122, 136, 124][(i + kind) % 5]
    const detail = districtTrim[area]

    // 1. Bina arası derinlikli arka sokak duvarı (artık kopuk boşluk yok!)
    if (i < BLOCK_COUNT - 1) {
      b(x + 78, y - 82, 14, 82, '#1c1e34')
      this.nRect(x + 78, y - 82, 14, 82, 0, -0.1, 0.14)
      b(x + 79, y - 54, 12, 4, ink)
      b(x + 83, y - 50, 4, 3, warm)
      this.glow(x + 85, y - 48, 12, '#ffbe62', 0.22)
    }

    // 2. Her binaya özgün İstanbul çatısı ve silüet çeşitliliği (asla tekdüze düz dam değil!)
    const roofStyle = (i + kind) % 4
    if (area === 3) {
      // Atölyeler — testere dişli sanayi çatısı & baca
      for (let j = 0; j < 3; j++) {
        for (let k = 0; k < 12; k++) b(x - 77 + j * 52 + k * 4, top - k - 1, 4, k + 1, slate)
        this.nRect(x - 77 + j * 52, top - 13, 48, 13, -0.45, 0.55, 0.30)
      }
      for (let j = 0; j < 6; j++) b(x + 48, top - 34 + j * 6, 9, 6, j % 2 ? '#6e3744' : '#b8917d')
      this.nCylinder(x + 48, top - 34, 9, 36, 0.26)
    } else if (area === 5) {
      // Son Durak — modern çatı katı terası
      b(x - 42, top - 10, 84, 10, ink)
      this.nBevel(x - 42, top - 10, 84, 10, 0.34, 0.55)
      for (let j = 0; j < 9; j++) b(x - 37 + j * 9, top - 8, 6, 5, j % 3 ? slate : warm)
    } else if (roofStyle === 1 || area === 1 || area === 2) {
      // Kiremitli eğimli tarihi İstanbul çatısı
      for (let j = 0; j < 8; j++) {
        b(x - 78 + j * 8, top - j * 2 - 2, 156 - j * 16, 2, j % 2 ? '#783a3f' : '#9c5242')
      }
      b(x - 20, top - 18, 40, 2, '#b86843')
      this.nRect(x - 78, top - 18, 78, 18, -0.35, 0.62, 0.34)
      this.nRect(x, top - 18, 78, 18, 0.35, 0.62, 0.34)
    } else if (roofStyle === 2) {
      // Osmanlı taş alınlık (stepped pediment) & çatı kornişi
      b(x - 79, top - 4, 158, 4, ink)
      b(x - 77, top - 3, 154, 2, wallHi)
      b(x - 30, top - 11, 60, 8, ink)
      b(x - 28, top - 10, 56, 7, wallCol)
      b(x - 20, top - 15, 40, 5, ink)
      b(x - 18, top - 14, 36, 4, wallHi)
      b(x - 6, top - 11, 12, 4, detail)
      this.nBevel(x - 30, top - 15, 60, 15, 0.32, 0.68)
    } else if (roofStyle === 3) {
      // Teras korkuluğu + su deposu / çanak anten
      b(x - 79, top - 3, 158, 3, accentDark)
      for (let k = -72; k <= 72; k += 8) b(x + k, top - 9, 2, 6, ink)
      b(x - 74, top - 9, 148, 2, ink)
      b(x + 34, top - 18, 16, 12, ink)
      b(x + 35, top - 17, 14, 10, '#4a5a6e')
      b(x + 36, top - 16, 4, 8, '#6c8096')
      this.nCylinder(x + 34, top - 18, 16, 12, 0.56)
    } else {
      // İskele ahşap korniş & denizci bayrak direği (veya Yokuş sarmaşıkları)
      b(x - 79, top - 3, 158, 3, accentDark)
      if (area === 4) {
        for (let j = 0; j < 5; j++) b(x + 26 + j * 8, top - 6 - (j % 3) * 3, 10, 10, '#2a4d42')
      } else {
        b(x + 48, top - 22, 1, 22, ink)
        b(x + 49, top - 21, 10, 5, '#b84844')
        b(x + 49, top - 21, 10, 1, '#de6f64')
      }
    }

    // 3. Üst kat bina gövdesi + taş/tuğla örgüsü + G-Buffer 3B taş cephe normalleri
    b(x - 78, top, 156, y - top, ink)
    b(x - 76, top + 4, 152, y - top - 4, wallCol)
    this.nBevel(x - 78, top, 156, y - top, 0.25, 0.58)
    b(x - 76, top + 2, 152, 2, detail)
    b(x - 76, top + 4, 152, 4, '#14152888')
    // Yan taş köşe sütunları (quoining — 3B kabartmalı kesme taşlar!)
    for (const side of [-1, 1]) {
      const a = x + side * 73
      b(a, top + 4, 3, y - top - 4, wallDark)
      for (let k = 0; k < 5; k++) {
        const qx = a - (side > 0 ? 2 : 0), qy = top + 10 + k * 10
        b(qx, qy, 5, 4, wallHi)
        b(qx, qy + 4, 5, 1, wallDark)
        this.nBevel(qx, qy, 5, 5, 0.34, 0.78)
      }
    }
    // Temiz mimari taş kat silmeleri, sıva aşınması ve sakin duvar derinliği
    b(x - 76, top + 24, 152, 2, wallDark + '99')
    b(x - 76, top + 26, 152, 1, wallHi + '44')
    this.nRect(x - 76, top + 24, 152, 2, 0, 0.72, 0.32)
    b(x - 76, y - 72, 152, 3, wallDark + 'aa')
    b(x - 76, y - 73, 152, 1, wallHi + '55')
    this.nRect(x - 76, y - 73, 152, 2, 0, 0.76, 0.34)
    // Yaşanmış İstanbul sıvası: ince tuğla/taş doku lekeleri ve yağmur suyu izleri
    for (let m = 0; m < 10; m++) {
      const mx = x - 68 + round(hash(i * 31 + m * 7) * 130)
      const my = top + 10 + round(hash(i * 17 + m * 13) * Math.max(12, y - top - 88))
      b(mx, my, 4 + (m % 4) * 2, 1, m % 2 ? wallDark + '55' : wallHi + '38')
      if (m % 3 === 0) b(mx + 1, my + 1, 1, 5 + (m % 4), '#11142430')
    }
    b(x - 76, top + 6, 4, y - top - 76, '#14152844')
    b(x + 72, top + 6, 4, y - top - 76, '#14152855')
    // Dikey dökme demir yağmur oluğu borusu & kelepçeleri (sol kenar)
    b(x - 76, top + 4, 3, y - top - 8, ink)
    b(x - 75, top + 4, 1, y - top - 8, '#5f7087')
    this.nCylinder(x - 76, top + 4, 3, y - top - 8, 0.54)
    for (let k = top + 14; k < y - 12; k += 18) b(x - 77, k, 5, 2, '#3a4659')
    // Bazı binalarda otantik dış cephe klima ünitesi
    if ((i + kind) % 2 === 1) {
      const ax = x + 42, ay = y - 109
      b(ax, ay, 16, 10, ink)
      b(ax + 1, ay + 1, 14, 8, '#b8c4cf')
      b(ax + 1, ay + 7, 14, 2, '#7d8a96')
      this.nBevel(ax, ay, 16, 10, 0.52, 0.72)
      b(ax + 3, ay + 2, 6, 5, '#2b3442')
      b(ax + 11, ay + 3, 3, 1, '#536275')
      b(ax + 11, ay + 5, 3, 1, '#536275')
    }
    // Binalar arası sarkan İstanbul elektrik telleri (güvercin dinamik katmanda çizilir)
    if (i < BLOCK_COUNT - 1) {
      for (let k = 0; k < 20; k++) {
        const sag = round(Math.sin((k / 19) * Math.PI) * 5)
        b(x + 76 + k, top + 12 + sag, 1, 1, '#0e101f99')
        b(x + 76 + k, top + 16 + sag, 1, 1, '#0e101f66')
      }
    }
    // Baca (duman dinamik katmanda çizilir)
    b(x - 60, top - 12, 12, 12, ink)
    b(x - 59, top - 11, 9, 10, wallDark)
    b(x - 62, top - 13, 16, 3, '#5c4b5f')
    this.nBevel(x - 60, top - 13, 14, 13, 0.28, 0.65)

    // 4. Üst kat pencereleri + Çarşı/Hanlar/Yokuş'ta cumbalı ahşap çıkma
    const hasCumba = area === 2 || area === 4
    if (hasCumba) {
      b(x - 24, y - 102, 49, 34, ink)
      b(x - 22, y - 100, 45, 30, accentDark)
      b(x - 25, y - 103, 51, 3, detail)
      b(x - 25, y - 70, 51, 3, '#8b7375')
      this.nBevel(x - 24, y - 102, 49, 34, 0.32, 0.78)
    }
    const winInk = '#232742'
    for (let j = -2; j <= 2; j++) {
      const a = x + j * 28
      const lit = (night && kind === 2) || hash(i * 11 + j + 3) > (night ? 0.26 : 0.56)
      b(a - 10, y - 99, 21, 29, winInk)
      b(a - 8, y - 97, 17, 24, lit ? '#d97a4f' : '#3a4c6e')
      b(a - 7, y - 96, 14, 18, lit ? cream : '#567496')
      // Gömme pencere nişi normalleri + parlak cam speküleri
      this.nRect(a - 8, y - 97, 17, 24, 0, 0.05, 0.62)
      this.nRect(a - 10, y - 99, 2, 29, 0.65, 0, 0.35)
      this.nRect(a + 9, y - 99, 2, 29, -0.65, 0, 0.35)
      this.nRect(a - 12, y - 73, 25, 3, 0, 0.78, 0.40)
      // Tül perde silüeti
      const fabric = ['#78333c','#335563','#644353','#754f37'][(i+j+6)%4]
      const curtain = 2 + (i*3+j+2)%4
      for (let side=0;side<2;side++) {
        const edge = side ? a+9 : a-8
        for(let row=0;row<4;row++){
          const fold = curtain + (row===0?2:row===1?0:row===2?-1:1)
          const start = side ? edge-fold : edge
          b(start,y-97+row*6,fold,6,fabric)
          b(start+1,y-97+row*6,1,6,lit?'#ffb57866':'#889cb433')
        }
      }
      b(a-8,y-97,17,2,'#1e1b3455')
      b(a-8,y-76,17,2,'#29203988')
      if (lit) {
        b(a - 8, y - 97, 3, 22, '#994c3899')
        b(a + 6, y - 97, 3, 22, '#994c3899')
      }
      b(a - 1, y - 97, 2, 25, winInk)
      b(a - 9, y - 89, 19, 2, winInk)
      b(a - 12, y - 73, 25, 4, winInk)
      b(a - 12, y - 73, 25, 1, '#9d828a')
      b(a - 11, y - 101, 23, 2, '#9e7d7e')
      // Ferforje balkon & çiçek saksıları
      if (j === 0 && (area === 2 || area === 4 || kind === 0)) {
        b(a - 12, y - 83, 25, 2, winInk)
        for (let k = 0; k < 7; k++) b(a - 12 + k * 4, y - 82, 1, 10, winInk)
        b(a - 6, y - 76, 11, 4, '#9e5340')
        b(a - 7, y - 79, 13, 3, '#3c7356')
        for (let m = 0; m < 5; m++) b(a - 6 + m * 3, y - 80 - (m % 2), 2, 2, m % 2 ? '#e8685c' : cream)
      }
      if (lit) this.glow(a, y - 86, 13, '#e8a85a', 0.11)
    }

    // 5. Zemin kat özgün cephe & tabela çerçevesi
    b(x - 79, y - 69, 158, 69, ink)
    b(x - 76, y - 66, 152, 66, accent)
    b(x - 76, y - 66, 152, 3, accentHi)
    b(x - 76, y - 6, 152, 6, accentDark)
    this.nBevel(x - 76, y - 66, 152, 66, 0.32, 0.62)
    // Tabela kasası (pirinç kenarlı koyu emaye + kaz boynu tabela lambaları)
    b(x - 73, y - 64, 146, 17, '#111622')
    b(x - 72, y - 63, 144, 1, '#c99b52')
    b(x - 72, y - 48, 144, 1, '#75562c')
    this.nBevel(x - 73, y - 64, 146, 17, 0.48, 0.70)
    for (const sx of [x - 69, x + 68]) {
      b(sx, y - 61, 2, 2, gold)
      b(sx, y - 51, 2, 2, gold)
    }
    // İki küçük kaz boynu (gooseneck) tabela lambası
    for (const lx of [x - 42, x + 40]) {
      b(lx, y - 68, 2, 4, '#242b3d')
      b(lx - 1, y - 65, 4, 2, '#141926')
      b(lx, y - 63, 2, 1, night ? '#f2d088' : '#7a879c')
    }
    c.font = '700 10px "Pixelify Sans", monospace'
    c.textAlign = 'center'
    c.fillStyle = cream
    streetLettering(c, buildings[kind], x, y - 52, 134)

    // Giriş kapısı (bina türüne göre ahşap kemerli, cam kurumsal veya taş kapı)
    b(x - 15, y - 46, 30, 46, ink)
    b(x - 13, y - 44, 26, 44, kind === 4 || kind === 5 ? '#2a3d4d' : '#5e3b2e')
    this.nBevel(x - 14, y - 45, 28, 45, 0.36, 0.68)
    b(x - 10, y - 40, 20, 24, kind === 4 ? '#88d6dc' : '#f29e57')
    b(x - 9, y - 39, 18, 17, kind === 4 ? '#d8fafc' : cream)
    this.nRect(x - 10, y - 40, 20, 24, 0, 0.06, 0.64)
    b(x - 1, y - 40, 2, 24, ink)
    b(x - 10, y - 29, 20, 2, ink)
    b(x + 8, y - 16, 2, 4, gold)
    // Kapı basamağı ve giriş duvar fenerleri
    b(x - 17, y - 2, 34, 3, '#7b7482')
    this.nBevel(x - 17, y - 2, 34, 3, 0.42, 0.75, 0.55)
    for (const side of [-1, 1]) {
      b(x + side * 16 - 1, y - 37, 3, 6, ink)
      b(x + side * 16, y - 36, 1, 4, cream)
      this.glow(x + side * 16, y - 34, 9, '#ebb463', 0.14)
    }

    // 6. Sol ve Sağ Vitrin — HER İKİSİ DE FARKLI CANLI İÇ MEKÂN & SAAT DUYARLI İSTANBUL KEPENKLERİ!
    for (const side of [-1, 1]) {
      const l = x + side * 45 - 25
      b(l, y - 43, 51, 37, ink)
      b(l + 2, y - 40, 47, 31, kind === 4 ? '#2b5e66' : '#854632')
      b(l + 3, y - 38, 45, 25, kind === 4 ? '#7cc8cc' : '#d6834e')
      this.nRect(l + 2, y - 40, 47, 31, 0, 0.08, 0.66)
      // Sıcak iç sarkıt lamba
      b(l + 24, y - 40, 2, 6, ink)
      b(l + 21, y - 34, 8, 3, '#2d242a')
      b(l + 23, y - 31, 4, 2, cream)

      if (kind === 2 && side === 1) {
        // FIRIN SAĞ: Kızgın Taş Fırın Kemeri (alev ve kürek dinamik katmanda!)
        b(l + 6, y - 28, 39, 18, '#6e3a2c')
        b(l + 13, y - 24, 25, 14, '#291514')
        b(l + 16, y - 22, 19, 11, '#e86826')
        if (shutterMode === 0 || menu) {
          b(l + 7, y - 26, 6, 15, '#f2eee6')
          b(l + 8, y - 31, 5, 5, '#e0986c')
          b(l + 7, y - 34, 6, 3, '#ffffff')
        } else if (shutterMode === 1) {
          b(l + 8, y - 19, 11, 8, '#b86c43')
          b(l + 9, y - 20, 9, 2, '#ffd478')
        }
      } else if (kind === 0 && side === -1) {
        b(l + 6, y - 16, 39, 6, '#59362c')
        b(l + 14, y - 22, 14, 7, '#a8b6c2')
        b(l + 16, y - 23, 10, 2, gold)
        b(l + 32, y - 20, 8, 4, cream)
      } else if (kind === 0 && side === 1) {
        b(l + 6, y - 34, 14, 24, '#3a2b36')
        b(l + 8, y - 30, 10, 3, '#6e8c8e')
        b(l + 8, y - 21, 10, 3, '#c48f5a')
        b(l + 24, y - 16, 20, 4, '#6e4230')
        b(l + 26, y - 12, 2, 4, ink)
        b(l + 40, y - 12, 2, 4, ink)
        b(l + 28, y - 19, 5, 3, cream)
        b(l + 36, y - 19, 5, 3, cream)
      } else if (kind === 5 && side === -1) {
        b(l + 9, y - 34, 18, 24, '#243546')
        b(l + 12, y - 30, 12, 9, '#72e3de')
        b(l + 13, y - 28, 7, 2, '#d8fffb')
        b(l + 13, y - 18, 8, 2, ink)
        b(l + 31, y - 26, 13, 16, '#382a2a')
        b(l + 33, y - 24, 9, 6, cream)
      } else if (kind === 5 && side === 1) {
        b(l + 34, y - 36, 7, 7, ink)
        b(l + 35, y - 35, 5, 5, cream)
        b(l + 37, y - 34, 1, 2, ink)
        b(l + 6, y - 18, 38, 8, '#4a323b')
        b(l + 6, y - 18, 38, 2, '#734d59')
        b(l + 12, y - 28, 12, 9, '#233245')
        b(l + 13, y - 27, 10, 7, '#75e6d8')
        b(l + 16, y - 19, 4, 2, ink)
        b(l + 32, y - 24, 7, 3, '#338a5e')
        b(l + 34, y - 21, 3, 3, gold)
      } else if (kind === 3 && side === -1) {
        b(l + 8, y - 18, 16, 8, '#384b52')
        b(l + 12, y - 30, 8, 12, '#4c636b')
        b(l + 13, y - 29, 6, 5, cream)
        b(l + 28, y - 19, 15, 9, '#7a4b36')
        b(l + 30, y - 22, 9, 4, '#b8764c')
        b(l + 34, y - 17, 6, 3, '#729099')
      } else if (kind === 3 && side === 1) {
        // DEPO SAĞ: İstifli ahşap kasalar & alet panosu
        b(l + 6, y - 35, 22, 12, '#303b42')
        for (let k = 0; k < 4; k++) b(l + 8 + k * 5, y - 33, 2, 7, '#a8b8c2')
        b(l + 8, y - 18, 15, 8, '#875b3e')
        b(l + 25, y - 22, 17, 12, '#6e4933')
        b(l + 27, y - 20, 13, 2, '#a3724e')
        b(l + 14, y - 25, 11, 7, '#9c6c46')
      } else if (kind === 6 && side === -1) {
        // EMLAK SOL: Işıklı ilan portföy kartları
        for (let r = 0; r < 2; r++) {
          for (let k = 0; k < 3; k++) {
            b(l + 6 + k * 14, y - 33 + r * 11, 11, 9, cream)
            b(l + 7 + k * 14, y - 32 + r * 11, 9, 4, k % 2 ? '#4d7c99' : '#966248')
          }
        }
      } else if (kind === 6 && side === 1) {
        // EMLAK SAĞ: Çerçeveli Boğaz tablosu & pirinç lambalı yatırım masası
        b(l + 10, y - 36, 26, 13, '#4f3326')
        b(l + 12, y - 34, 22, 9, '#2e587a')
        b(l + 12, y - 29, 22, 4, '#e0985c')
        b(l + 8, y - 17, 34, 7, '#5c3b2c')
        b(l + 28, y - 22, 8, 5, gold)
      } else {
        // Raflar: Fırın solda altın simitler, Kütüphanede kitaplar + okuyan silüet, Klinikte ecza dolabı
        for (let row = 0; row < 2; row++) {
          const base = y - 13 - row * 10
          b(l + 4, base, 43, 2, '#5c3336')
          for (let k = 0; k < 9; k++) {
            const h = kind === 2 ? 4 : 4 + Math.floor(hash(row * 19 + k + kind) * 5)
            const col = kind === 2 ? '#e69435' : kind === 4 ? '#eaf4f2' : [accentHi, '#b05548', '#527894', gold][(k + row) % 4]
            b(l + 5 + k * 4.5, base - h, 3, h, col)
            if (kind === 2) b(l + 6 + k * 4.5, base - h, 1, 1, cream)
          }
        }
        if (kind === 1 && side === 1 && minutes < 1230) {
          // Kütüphanede yeşil masa lambası altında ders çalışan okuyucu silüeti
          b(l + 30, y - 22, 8, 9, '#232842')
          b(l + 32, y - 26, 4, 4, '#d9966b')
          b(l + 23, y - 19, 6, 3, '#2e8f62')
        }
      }

      // Cam diyagonal parlama ve doğrama
      for (let j = 0; j < 11; j++) {
        b(l + 7 + j, y - 36 + j * 2, 2, 2, '#fff9d638')
        b(l + 12 + j, y - 36 + j * 2, 1, 2, '#fff9d622')
      }
      b(l + 25, y - 40, 2, 31, ink)

      // SAAT DUYARLI GERÇEKÇİ OLUKLU METAL İSTANBUL DÜKKÂN KEPENKLERİ!
      // (Banka 7/24 ATM'si, Halk Kliniği Acil, Barınak ve açık saatlerdeki esnaf hariç kapanışta iner)
      let shutterRatio = 0
      if (!menu) {
        if (kind === 2) {
          if (shutterMode === 2) shutterRatio = 0.82
          else if (shutterMode === 1 && side === -1) shutterRatio = 0.56
        } else if ((kind === 1 || kind === 3 || kind === 6) && shutterMode === 2) {
          shutterRatio = 0.86
        } else if (kind === 5 && side === 1 && shutterMode === 2) {
          shutterRatio = 0.84
        }
      }
      if (shutterRatio > 0) {
        const shH = round(31 * shutterRatio)
        b(l + 2, y - 40, 47, shH, '#252b3d')
        for (let sr = 0; sr < shH; sr += 3) {
          b(l + 2, y - 40 + sr, 47, 1, '#414b66')
          b(l + 2, y - 39 + sr, 47, 1, '#171b29')
          this.nRect(l + 2, y - 40 + sr, 47, 2, 0, 0.62, 0.52)
        }
        b(l + 2, y - 40 + shH - 2, 47, 2, '#5d6a87') // kepenk etek kilidi profili
      }

      b(l - 2, y - 9, 55, 3, ink)
      b(l - 1, y - 9, 53, 1, '#a68d8c')

      // Bina türüne özgü tente / kepenk / saçak + 3B eğimli normal haritası
      if (kind === 1 || kind === 4 || kind === 5) {
        b(l - 2, y - 46, 55, 5, ink)
        b(l, y - 45, 51, 3, accentDark)
        b(l, y - 42, 51, 2, cream)
        this.nBevel(l - 2, y - 46, 55, 5, 0.36, 0.68, 0.58)
      } else if (kind === 3) {
        for (let k = 0; k < 5; k++) b(l + 1, y - 43 + k * 2, 49, 1, slate)
        this.nRect(l, y - 44, 51, 9, 0, 0.65, 0.48)
      } else {
        for (let k = 0; k < 11; k++) {
          b(l - 2 + k * 5, y - 46, 5, 8, k % 2 ? accent : cream)
          b(l - 2 + k * 5, y - 38, 5, 2, k % 2 ? accentDark : '#e6a573')
        }
        this.nRect(l - 2, y - 46, 55, 8, 0, 0.66, 0.24)
        this.nRect(l - 2, y - 38, 55, 2, 0, -0.35, 0.20)
      }
      if (kind === 4) {
        b(l + 19, y - 30, 12, 4, '#d93845')
        b(l + 23, y - 34, 4, 12, '#d93845')
      }
      // Tente üstü dinamik kar birikimi ve sarkıt buzlar
      if (snow > 0.08) {
        const sh = snow > 0.55 ? 3 : snow > 0.25 ? 2 : 1
        b(l - 1, y - 46 - sh, 53, sh, '#e6f0fa')
        b(l, y - 46 - sh, 51, 1, '#ffffff')
        if (snow > 0.4) {
          for (let ic = 0; ic < 5; ic++) b(l + 4 + ic * 11, y - 36, 1, 2 + (ic % 2), '#c8e4ffaa')
        }
      }
      const glowScale = shutterRatio > 0.7 ? 0.35 : 1
      this.glow(l + 25, y - 24, night && kind === 2 ? 28 : 20, kind === 4 ? '#80cfd4' : '#e8a85a', (night ? 0.19 : 0.09) * glowScale)
    }
    // Çatı üstü kademeli kar örtüsü
    if (snow > 0.08) {
      const sh = snow > 0.6 ? 4 : snow > 0.28 ? 3 : 2
      b(x - 77, top - sh, 154, sh, '#dce8f7')
      b(x - 75, top - sh, 150, 1, '#ffffff')
    }

    // 7. Sıcak ampul dizisi (festoon lights)
    if (kind === 0 || kind === 2 || kind === 6) {
      for (let k = -84; k < 84; k++) {
        const z = y - 74 - Math.floor(11 * (k / 84) ** 2)
        b(x + k, z, 1, 1, ink)
        if (k % 14 === 0) {
          b(x + k, z, 1, 3, ink)
          b(x + k - 1, z + 3, 3, 3, cream)
          if (k % 28 === 0) this.glow(x + k, z + 4, 9, '#f0be6a', 0.14)
        }
      }
    }

    // 8. Ferforje sokak lambası direği & fener gövdesi (hacimsel koni dinamik katmanda)
    b(x + 76, y - 59, 3, 63, ink)
    b(x + 77, y - 59, 1, 61, '#4c576e')
    this.nCylinder(x + 76, y - 59, 3, 63, 0.58)
    b(x + 73, y - 3, 9, 7, ink)
    b(x + 72, y - 67, 11, 13, ink)
    b(x + 74, y - 65, 7, 8, '#f5dea6')
    b(x + 75, y - 64, 5, 5, '#fff4cf')
    b(x + 70, y - 69, 15, 3, ink)
    this.glow(x + 77, y - 61, 19, '#edb968', 0.21)

    // 9. Ağaç veya modern camlı İETT otobüs durağı (seyyar tezgâhla çakışmayacak net yerleşim!)
    if (!isStop(i) && area !== 3) this.tree(x - 71, y, i)
    if (isStop(i)) {
      const hasCartHere = i % 5 === 0
      const shelterX = hasCartHere ? x - 58 : x - 44
      const shelterScale = hasCartHere ? 0.68 : 0.82
      this.drawGroundShadow(shelterX, y + 6, round(24 * shelterScale))
      this.drawGroundShadow(x - 81, y + 6, 7)
      const drewShelter = this.sprites.drawSingle(c, this.sprites.props.bus_shelter, shelterX, y + 6, 1, shelterScale)
      const drewSign = this.sprites.drawSingle(c, this.sprites.props.bus_sign, x - 81, y + 6, 1, 0.88)
      if (drewShelter) {
        const sw = round(58 * shelterScale)
        this.nBevel(shelterX - round(sw / 2), y + 2 - round(44 * shelterScale), sw, round(44 * shelterScale), 0.56, 0.52)
      } else {
        b(shelterX - 18, y - 30, 34, 3, ink)
        b(shelterX - 17, y - 29, 32, 2, '#3a546e')
        b(shelterX - 15, y - 27, 28, 1, cream)
        b(shelterX - 16, y - 27, 2, 32, ink)
        b(shelterX + 14, y - 27, 2, 32, ink)
        b(shelterX - 14, y - 26, 28, 26, '#8ac6df22')
        this.nBevel(shelterX - 16, y - 29, 32, 32, 0.62, 0.55)
        b(shelterX - 14, y - 5, 26, 3, '#966143')
        b(shelterX - 12, y - 2, 2, 6, ink)
        b(shelterX + 8, y - 2, 2, 6, ink)
      }
      if (drewSign) {
        this.nBevel(x - 87, y - 34, 16, 18, 0.46, 0.68)
      } else {
        b(x - 77, y - 33, 2, 41, ink)
        b(x - 83, y - 38, 14, 17, ink)
        b(x - 82, y - 37, 12, 11, '#204d85')
        b(x - 82, y - 26, 12, 4, gold)
        b(x - 80, y - 35, 8, 7, cream)
        b(x - 78, y - 34, 4, 5, '#204d85')
        this.nBevel(x - 83, y - 38, 14, 17, 0.48, 0.72)
      }
    }

    // 10. Belediye yeşil çöp konteyneri/kutusu + dökme demir varil / ahşap sokak bankı / tezgâh (semt tabelası dinamik katmanda!)
    const useDumpster = !isStop(i)
    const hasCartBesideBin = !isStop(i) && i % 5 === 2
    const binX = isStop(i) ? x - 69 : hasCartBesideBin ? x - 56 : x - 47
    const binScale = isStop(i) ? 0.80 : hasCartBesideBin ? 0.86 : 0.96
    const binSprite = useDumpster
      ? (binSearched ? this.sprites.props.dumpster_closed : this.sprites.props.dumpster_open)
      : (binSearched ? this.sprites.props.bin_closed : this.sprites.props.bin_overflow)
    if (binSearched==='active') {
      // rummage_trash already contains the entire container and its lid.
    } else {
      this.drawGroundShadow(binX, y + 7, round((useDumpster ? 16 : 9) * binScale))
      if (this.sprites.drawSingle(c, binSprite, binX, y + 7, 1, binScale)) {
        const bw = round((useDumpster ? 34 : 18) * binScale), bh = round((useDumpster ? 26 : 20) * binScale)
        this.nBevel(binX - round(bw / 2), y + 7 - bh, bw, bh, 0.36, 0.62)
        if (snow > 0.15) b(binX - round(bw / 2) + 2, y + 6 - bh, bw - 4, snow > 0.5 ? 2 : 1, '#ebf4fc')
      } else {
        b(x - 56, y - 10, 18, 17, ink)
        b(x - 54, y - 7, 14, 12, '#27784e')
        b(x - 54, y - 7, 4, 12, '#3d9e68')
        b(x - 54, y - 5, 14, 1, '#68cc93')
        b(x - 49, y - 3, 4, 4, '#a6f2be')
        b(x - 48, y - 2, 2, 2, '#27784e')
        b(x - 57, y - 11, 20, 3, ink)
        b(x - 56, y - 10, 18, 2, '#47ad74')
        this.nCylinder(x - 55, y - 10, 16, 16, 0.44)
        if (!binSearched) {
          b(x - 54, y - 16, 8, 5, ink)
          b(x - 53, y - 15, 6, 4, '#d6a063')
          b(x - 52, y - 15, 4, 2, '#f2c88d')
          b(x - 44, y - 15, 4, 4, ink)
          b(x - 43, y - 14, 2, 3, '#7ae8d5')
        }
        if (snow > 0.15) b(x - 56, y - 12, 18, snow > 0.5 ? 2 : 1, '#ebf4fc')
      }
    }

    if (i % 3 === 0) {
      // Sprite hazırsa 5 aşamalı ateş varili dinamik katmanda çizilir; hazır değilse yedek varil
      if (!this.sprites.fireBarrel.ready) {
        this.drawGroundShadow(x + 36, y + 7, 10)
        b(x + 28, y - 11, 17, 18, ink)
        b(x + 29, y - 10, 15, 15, '#2b3142')
        b(x + 30, y - 10, 4, 15, '#4b5570')
        b(x + 29, y - 6, 15, 2, '#171b29')
        b(x + 29, y - 1, 15, 2, '#171b29')
        this.nCylinder(x + 28, y - 11, 17, 18, 0.58)
      }
    } else if (i % 3 === 1) {
      // 3 durumlu sokak bankı (boş / kartonlu / battaniyeli)
      const benchSprite = night && (kind === 0 || i % 6 === 1)
        ? this.sprites.props.bench_blanket
        : (i % 6 === 4 ? this.sprites.props.bench_cardboard : this.sprites.props.bench_empty)
      this.drawGroundShadow(x + 42, y + 7, 18)
      if (this.sprites.drawSingle(c, benchSprite, x + 42, y + 7)) {
        this.nBevel(x + 24, y - 16, 36, 22, 0.28, 0.58, 0.45)
        if (snow > 0.18) b(x + 26, y - 17, 32, snow > 0.5 ? 2 : 1, '#ebf4fc')
      } else {
        for (const d of [29, 51]) b(x + d, y - 3, 3, 10, ink)
        b(x + 26, y - 3, 31, 4, '#9c5e3c')
        b(x + 26, y - 3, 31, 1, '#c98558')
        b(x + 26, y, 31, 2, ink)
        b(x + 26, y - 9, 31, 5, '#6e3d3f')
        this.nBevel(x + 26, y - 9, 31, 11, 0.28, 0.60)
      }
    } else {
      const h = 10
      this.drawGroundShadow(x + 41, y + 7, 16)
      for (const d of [29, 51]) b(x + d, y - h + 2, 3, h + 5, ink)
      b(x + 26, y - h + 2, 31, 4, '#9c5e3c')
      b(x + 26, y - h + 2, 31, 1, '#c98558')
      b(x + 26, y - h + 5, 31, 2, ink)
      this.nBevel(x + 26, y - h + 2, 31, 5, 0.30, 0.65, 0.55)
      if (snow > 0.15) b(x + 26, y - h + 1, 31, snow > 0.5 ? 2 : 1, '#ebf4fc')
      b(x + 41, y - h - 4, 12, 6, '#b84038')
      b(x + 43, y - h - 3, 8, 1, '#e87860')
      this.nBevel(x + 41, y - h - 4, 12, 6, 0.52, 0.72)
    }
  }

  /** Her karede yalnız canlı hareketli bina mikro-detayları (~20 hafif çağrı) */
  /** Sabit metal varil ağzından yükselen canlı, çok katmanlı, dans eden piksel alev, kor yansıması ve kıvılcımlar */
  private barrelFlames(cx: number, rim: number, power: number, seed: number) {
    if (power <= 0.04 || cx < -32 || cx > this.canvas.width + 32) return
    const b = this.b
    // 16 FPS piksel sanatı ritmiyle net ve akıcı dans eden ateş (varilin metal gövdesi asla kıpırdamaz!)
    const t = this.still ? seed : Math.floor(this.time * 16) / 16 + seed * 1.73
    const wind = Math.sin(t * 2.8) * 1.85 + Math.cos(t * 5.7) * 0.85
    const surge = 0.5 + 0.5 * Math.sin(t * 9.6)

    // 1. Varilin sabit metal gövdesinde dans eden sıcak alev yansıması (gövde sabit, ışık üstünde gezer!)
    const reflX = cx + round(wind * 0.9)
    const lipCol = surge > 0.52 ? '#ffd26eaa' : '#ff943888'
    b(cx - 6, rim + 1, 13, 1, lipCol)
    b(reflX - 4, rim + 2, 8, 2, surge > 0.5 ? '#ff9d3b66' : '#e85f2448')
    b(reflX - 3, rim + 7, 6, 1, surge > 0.45 ? '#ffb84d48' : '#d95b2430')
    b(reflX - 2, rim + 13, 5, 1, surge > 0.55 ? '#ff8e3038' : '#c7481c22')

    // 2. Varil ağzının içine gömülü yanan odunlar & nefes alan kor yatağı
    b(cx - 5, rim, 11, 2, '#241210')
    b(cx - 4, rim, 9, 1, power > 0.25 ? '#e0421b' : '#8f2918')
    b(cx - 3 + (surge > 0.5 ? 0 : 1), rim - 1, 6, 1, power > 0.40 ? '#ffb545' : '#d9481e')
    b(cx - 1 + round(Math.sin(t * 14) * 1.2), rim - 1, 3, 1, '#fff8c7')

    // 3. Kaldırımda dans eden sıcak ateş havuzu (karı eriten sıcak turuncu yansıma)
    const poolR = round(12 + power * 10 + surge * 3)
    const footY = rim + 21
    b(cx - poolR, footY - 1, poolR * 2, 3, surge > 0.5 ? '#ff822436' : '#e8661c28')
    b(cx - round(poolR * 0.62), footY, round(poolR * 1.24), 2, surge > 0.5 ? '#ffc95c48' : '#ff9f3834')

    // 4. 5 ayrık, zıt fazlı, S-dalgasıyla güçlü salınan alev dili (tek sabit üçgen değil, gerçek dans eden ateş!)
    const tongues: readonly [number, number, number, number, number][] = [
      // [xOff, baseH, maxR, speed, phaseOff]
      [-4.2, 8.5, 1.6, 11.2, 0.0],
      [4.2, 8.5, 1.6, 10.6, 3.1],
      [-2.0, 11.5, 1.9, 9.4, 1.5],
      [2.0, 11.0, 1.8, 10.1, 4.6],
      [0.0, 15.5, 2.3, 8.6, 0.8]
    ]
    for (const [ox, baseH, maxR, spd, pOff] of tongues) {
      const ph = t * spd + pOff
      const waveH = 3.2 * Math.sin(ph) + 1.8 * Math.cos(ph * 1.65)
      const h = Math.max(3, round(2 + power * Math.max(3, baseH + waveH)))
      for (let j = 0; j < h; j++) {
        const v = j / h
        // Güçlü S-kıvrımı: alev uçları rüzgârla sola-sağa belirgin kırılır!
        const sCurve = Math.sin(ph - v * 6.8) * (1.1 + v * 2.5)
        const x = cx + round(ox * (1 - v * 0.45) + v * wind * 1.35 + sCurve)
        const r = Math.max(0, round(maxR * (1 - v * 0.94)))
        const col = v > 0.82 ? '#b82516' : v > 0.62 ? '#eb4b1c' : v > 0.34 ? '#ff8f24' : '#ffd24c'
        b(x - r, rim - 1 - j, 2 * r + 1, 1, col)
        if (r >= 1 && v < 0.58) {
          b(x - r + 1, rim - 1 - j, Math.max(1, r * 2 - 1), 1, v < 0.24 ? '#fffee0' : '#ffea75')
        }
      }
      // Alev tepesinden kopup yükselen bağımsız küçük alev dilleri (detached licks!)
      if (!this.still && power > 0.35) {
        const pop = (t * (1.8 + spd * 0.08) + pOff * 0.37) % 1
        if (pop < 0.52) {
          const u = pop / 0.52
          const tipX = cx + round(ox * 0.55 + wind * (1.2 + u * 1.4) + Math.sin(ph - 5.5) * 2.2)
          const tipY = rim - 2 - h - round(u * 5)
          b(tipX, tipY, u < 0.35 ? 2 : 1, u < 0.45 ? 2 : 1, u < 0.32 ? '#ffae33' : u < 0.7 ? '#e6421b' : '#991e14aa')
        }
      }
    }

    if (this.still) return
    // 5. Ateş üstünden incecik kıvrılarak yükselen sıcak duman izi
    for (let sm = 0; sm < 3; sm++) {
      const age = (t * 0.48 + sm * 0.33) % 1
      const sx = cx + round(wind * (1.6 + age * 4.0) + Math.sin(age * 6.5 + sm * 2.1) * 2.2)
      const sy = rim - round(13 * power + age * 18)
      b(sx, sy, age > 0.5 ? 3 : 2, 2, age < 0.4 ? '#382a2e38' : '#52495922')
    }
    // 6. Canlı helezonik yükselen kor kıvılcımları (her yakınlaştırmada belirgin)
    const sparkCount = Math.max(4, round(11 * power))
    for (let k = 0; k < sparkCount; k++) {
      const age = (t * (0.82 + 0.09 * k) + k * 0.371) % 1
      const x = cx + round(6.5 * Math.sin(7.3 * k + age * 4.8) + age * wind * 3.1)
      const sy = rim - round(5 + age * (20 + 18 * power))
      const hot = age < 0.34
      b(x, sy, hot ? 2 : 1, hot ? 2 : 1, hot ? '#fff8b8' : age < 0.68 ? '#ff9933' : '#e6522277')
    }
  }
  private renderShopDynamic(
    x: number,
    y: number,
    i: number,
    kind: number,
    night: boolean,
    showDistrict: boolean,
    fuel: number,
    minutes: number,
    disturbed: boolean,
    menu: boolean
  ) {
    const b = this.b
    const top = y - [118, 130, 122, 136, 124][(i + kind) % 5]

    // Semt tabelası: blok geçişlerinde önbellek yeniden pişirilmesin diye hafif dinamik katmanda çizilir!
    if (showDistrict) {
      const area = districtOf(i)
      const detail = districtTrim[area]
      const street = streetNames[area], plaque = street.length * 6 + 10
      const px = x + 71 - plaque
      const py = top + 4
      b(px, py, plaque, 12, ink)
      b(px + 1, py + 1, plaque - 2, 10, '#193b6b')
      b(px + 2, py + 2, plaque - 4, 8, detail)
      this.nBevel(px, py, plaque, 12, 0.48, 0.75)
      this.c.fillStyle = ink
      streetLettering(this.c, street, px + round(plaque / 2), py + 9, plaque - 4)
    }

    // Hareketli silüetler pencere pervazının arkasında kalır.
    if (!this.reduced) {
      for (const j of [-1,1,2]) {
        if (!(night && kind === 2) && hash(i*11+j+3) <= (night ? .26 : .56)) continue
        const phase = this.still ? 2 : (this.time*.65+i*1.7+j+5)%12
        if (phase>6) continue
        const a=x+j*28, dx=round(Math.sin(phase*1.05-1.57)*5)
        const shadow='#492937be'
        const rise=round(Math.min(1,phase,6-phase)*4)
        const head=y-83-rise
        b(a+dx-2,head,4,5,shadow)
        b(a+dx-3,head+5,6,y-74-head-5,shadow)
        b(a-1,y-87,2,13,'#232742')
      }
    }
    // Klima fanı
    if ((i + kind) % 2 === 1) {
      const spin = this.still?0:Math.floor(this.time * 8) % 2
      b(x + 46 + spin, y - 106, 4 - spin, 3, '#536275')
    }
    // Elektrik teli güvercini
    if (i < BLOCK_COUNT - 1 && i % 2 === 0) {
      if(disturbed&&!this.still&&this.time-this.wireStart[i]>2.2)this.wireStart[i]=this.time
      const fly=(this.time-this.wireStart[i])/1.6
      if (fly<1 && !this.still) {
        const bx = x + 84 + round(Math.sin(fly * Math.PI*2) * 13)
        const by = top + 13 - round(Math.sin(fly*Math.PI) * 19)
        const flap = round(Math.sin(this.time * 18 + i) * 1.5)
        b(bx, by, 3, 2, '#7a879c')
        b(bx - 2, by + flap, 2, 1, '#aebcd1')
        b(bx + 3, by + flap, 2, 1, '#aebcd1')
      } else {
        const peck = !this.still && Math.sin(this.time * 3.5 + i) > 0.75 ? 1 : 0
        b(x + 84, top + 13, 3, 2, ink)
        b(x + 85, top + 12 + peck, 2, 1, '#687387')
      }
    }
    // Fırın baca dumanı & sıcak kapı buharı
    if (kind === 2 && !this.reduced) {
      for (let j = 0; j < 6; j++) {
        const age = (j * 1.5 + this.time * 1.6) % 9
        const sx = x - 55 + age * age * 0.28 + Math.sin(age * 2.1) * 2
        const sy = top - 15 - age * 3.2
        b(sx, sy, 4 + round(age * 0.9), 3 + round(age * 0.35), age < 4 ? '#ffdfb848' : '#d6d4e622')
      }
    }
    if ((kind === 0 || (kind === 2 && minutes < 1320)) && !this.reduced) {
      for (let st = 0; st < 3; st++) {
        const age = (this.time * 0.9 + st * 0.33 + i * 0.2) % 1
        b(x - 4 + st * 4 + round(Math.sin(age * 6 + st) * 1.5), y - 16 - round(age * 16), 2, 2, age < 0.5 ? '#ffefd644' : '#ffefd61f')
      }
    }
    // Canlı iç vitrin animasyonları & 3B ışıklar
    const rWin = x + 20, lWin = x - 70
    if (kind === 2) {
      if (menu || minutes < 1320) {
        const flick = round(Math.sin(this.time * 8 + i) * 1.5)
        b(rWin + 19, y - 19 + flick, 13, 8 - flick, '#ffbf47')
        b(rWin + 22, y - 16 + flick, 7, 5 - flick, '#fff5c4')
        if (menu || minutes < 1200) {
          const peel = !this.still ? round(Math.sin(this.time * 2.6 + i) * 3) : 0
          b(rWin + 11, y - 21, 12 + peel, 2, '#8c5535')
          b(rWin + 21 + peel, y - 22, 5, 2, '#f0a846')
        }
        this.glow(rWin + 24, y - 16, 46, '#ff9c38', night ? 0.34 : 0.22)
        this.glow(x, y + 4, 34, '#ffb54d', night ? 0.22 : 0.12)
        this.pushLight3D(rWin + 25, y - 18, 0.12, 76, 1.05, 0.56, 0.22, 0)
      }
    } else if (kind === 0) {
      if (!this.reduced) {
        b(lWin + 18, y - 29 + round(Math.sin(this.time * 3)), 2, 4, '#ffffff55')
        b(rWin + 30, y - 23 + round(Math.sin(this.time * 3.4)), 1, 3, '#ffffff55')
      }
      if (night || menu) {
        this.glow(x, y - 14, 48, '#ffb34d', 0.24)
        this.glow(x, y + 5, 32, '#ffa844', 0.18)
        this.pushLight3D(x, y - 18, 0.13, 72, 0.94, 0.56, 0.24, 0)
      }
    } else if (kind === 1 || kind === 6) {
      if (night || menu) {
        this.glow(x, y - 16, 42, '#ffbc5e', 0.20)
        this.pushLight3D(x, y - 20, 0.13, 62, 0.84, 0.54, 0.24, 0)
      }
    } else if (kind === 5) {
      b(lWin + 22, y - 18, 2, 2, Math.sin(this.time * 5) > 0 ? '#5cf29b' : '#267852')
      if (night) this.pushLight3D(lWin + 18, y - 25, 0.10, 32, 0.22, 0.58, 0.62, 0)
    } else if (kind === 3 && (menu || (minutes >= 385 && minutes < 1245))) {
      b(lWin + 15 + round(Math.sin(this.time * 2.2 + i)), y - 27, 1, 2, '#d93845')
    } else if (kind === 4 && night && Math.sin(this.time * 3.2) > 0) {
      for (const lx of [lWin, rWin]) {
        b(lx + 19, y - 30, 12, 4, '#ff4d5a')
        b(lx + 23, y - 34, 4, 12, '#ff4d5a')
      }
    }
    // Tente yağmur damlaları
    if (!this.reduced) {
      for (const side of [-1, 1]) {
        const dripAge = (this.time * 1.9 + i * 0.7 + side * 0.4) % 1
        b(x + side * 44 + (side > 0 ? 12 : -14), y - 37 + round(dripAge * 36), 1, 2, '#c8e4ff66')
      }
    }
    // Sokak lambası sıcak sodyum ışığı ve kaldırımda bal-altın ışık havuzu
    if (night) {
      this.glow(x + 77, y - 56, 22, '#ffd07a', 0.22)
      this.glow(x + 77, y + 6, 30, '#ffb44d', 0.18)
      this.pushLight3D(x + 77, y - 60, 0.18, 82, 0.94, 0.68, 0.34, -2)
      if (!this.screen) {
        const c = this.c
        for (let step = 0; step < 6; step++) {
          const spread = 6 + step * 3.6
          c.fillStyle = `rgba(242,196,120,${((1 - step / 6) * 0.055).toFixed(3)})`
          c.fillRect(round(x + 77 - spread), round(y - 54 + step * 10), round(spread * 2), 10)
        }
      }
    }
    // Kış gecelerinde rögar kapağından yükselen ince buhar (her 4. blokta)
    if (i % 4 === 1 && !this.reduced) {
      const mx = x + 60
      for (let st = 0; st < 3; st++) {
        const age = (this.time * 0.65 + st * 0.33 + i) % 1
        const sx = mx + round(Math.sin(age * 5.2 + st) * 2.2)
        const sy = y + 17 - round(age * 14)
        b(sx, sy, 2 + (age > 0.5 ? 1 : 0), 2, age < 0.45 ? '#c6d6e82b' : '#c6d6e814')
      }
    }
    // Yaya geçidi
    if (hasCrossing(i)) {
      const height = Math.max(10, this.canvas.height - y - 17)
      for (let k = 0; k < 8; k++) {
        b(x + CROSSING_OFFSET * 14 - 12 - k, y + 18 + (k * height) / 8, 25 + k * 2, Math.max(2, Math.floor(height / 14)), '#dfdacc70')
      }
    }
    // Sabit demir varil gövdesi (kare 0: asla kıpırdamaz/renk değiştirmez!) + canlı hareketli ateş, kor & kıvılcımlar!
    if (i % 3 === 0) {
      const power = Math.max(0, Math.min(1, fuel / 100))
      const barrelY = y + 7
      this.drawGroundShadow(x + 36, barrelY, 10, power)
      const drewBarrel = this.sprites.drawStripFrame(this.c, this.sprites.fireBarrel, 0, x + 36, barrelY)
      if (drewBarrel) {
        this.nCylinder(x + 29, barrelY - 22, 14, 22, 0.48)
      } else {
        b(x + 28, barrelY - 20, 17, 20, ink)
        b(x + 29, barrelY - 19, 15, 18, '#6e3b30')
        b(x + 30, barrelY - 19, 4, 18, '#965442')
        b(x + 29, barrelY - 13, 15, 2, '#3b1f1b')
        b(x + 29, barrelY - 6, 15, 2, '#3b1f1b')
        this.nCylinder(x + 28, barrelY - 20, 17, 20, 0.54)
      }
      if (power > 0.04) {
        // Yanan varil etrafında karı eriten koyu sıcak zemin halkası
        b(x + 25, barrelY - 1, 23, 3, '#261a1c55')
        this.barrelFlames(x + 36, barrelY - 21, power, i)
        const flick = this.still ? 1 : 0.88 + 0.12 * Math.sin(this.time * 14.5 + i) + 0.06 * Math.cos(this.time * 23.1 + i * 2)
        // Çift katmanlı sıcak ateş halesi (geniş amber ortam yıkaması + parlak turuncu-altın çekirdek)
        this.glow(x + 36, barrelY - 24, round(28 + power * 36), '#ff7820', (0.24 + power * 0.22) * flick)
        this.glow(x + 36, barrelY - 28, round(13 + power * 15), '#ffc254', (0.30 + power * 0.22) * flick)
        this.glow(x + 36, barrelY + 1, round(18 + power * 18), '#ff9234', (0.20 + power * 0.18) * flick)
        this.pushLight3D(x + 36, barrelY - 26, 0.12, (56 + power * 52) * flick, 1.18 * power * flick, 0.58 * power * flick, 0.20 * power, 0)
        if (this.embers3D.length < 4 && x + 36 >= -10 && x + 36 <= this.canvas.width + 10) {
          this.embers3D.push({
            x: (x + 36) / Math.max(1, this.canvas.width),
            y: 1 - (barrelY - 28) / Math.max(1, this.canvas.height),
            power
          })
        }
      } else {
        const age = (this.time * 0.9) % 1
        b(x + 35 + Math.sin(age * 4) * 2, barrelY - 23 - age * 10, 3, 2, '#8b95a644')
      }
    }
  }

  /**
   * 7 yüksek detaylı piksel art animasyon şeridiyle canlı oyuncu çizimi:
   * yürüyüş, soğukta titreme/ellere üfleme, dilenme, ateş başında ısınma, çöp karıştırma ve çalışma.
   */
  private streetMotion(g:GameEngine,dt:number,center:number,feet:number,wet:boolean){
    const p=g.p,b=this.b,stride=Math.floor(this.phase/Math.PI)
    if(this.lastPlayer!==p){
      this.lastPlayer=p;this.rewardAge=2;this.footDust.length=0;this.strideLean=0
    }else if(g.state==='PLAYING'&&(p.docs>this.lastDocs||p.earned>this.lastIncome||p.job&&!this.hadJob)){
      this.rewardAge=0
      this.rewardKind=p.job&&!this.hadJob?'job':p.earned>this.lastIncome?'pay':'paper'
    }
    this.lastDocs=p.docs;this.lastIncome=p.earned;this.hadJob=p.job
    this.rewardAge+=dt
    const speed=Math.abs(g.speed)
    this.strideLean+=(Math.min(1,speed/7)*Math.sign(g.speed)-this.strideLean)*Math.min(1,dt*11)
    if(stride!==this.lastFoot&&speed>1.6&&!p.streetSleep&&!p.begging){
      this.footDust.push({x:p.x*14-this.axis*4,age:0,dir:this.axis,wet,snow:g.weather>=2})
    }
    this.lastFoot=stride
    for(let i=this.footDust.length-1;i>=0;i--){
      const f=this.footDust[i]
      f.age+=dt
      if(f.age>.42){this.footDust.splice(i,1);continue}
      const u=f.age/.42,x=center+round(f.x)
      if(f.wet&&!f.snow){
        b(x-3-u*5,feet,3,1,'#accfea99');b(x+u*5,feet,3,1,'#accfea88')
      }
      for(let k=0;k<4;k++){
        const a=x-f.dir*(k+2)*u*3,z=feet-4*u*(1-u)*(k+2)*(f.wet?1.4:.8)
        b(a,z,u<.45?2:1,1,f.snow?'#eaf3ffbc':f.wet?'#add4edde':'#d9aa8366')
      }
    }
  }
  private rewardBurst(x:number,y:number){
    const t=this.rewardAge/1.25
    if(t>=1)return
    const b=this.b
    for(let k=-1;k<=1;k++){
      const u=t-Math.abs(k)*.09
      if(u<0||u>.88)continue
      const a=x+k*(6+18*u),z=y-23-35*u*(1.65-u)+Math.abs(k)*4
      if(this.rewardKind==='pay'){
        const r=1+round(3*Math.abs(Math.cos(u*10+k)))
        b(a-r,z-4,r*2,8,'#a45b26');b(a-r,z-4,r*2,6,gold);b(a-r,z-3,r,3,cream)
      }else{
        b(a-5,z-6,11,13,ink);b(a-4,z-5,9,11,'#f4dfb9')
        b(a-3,z-4,7,2,this.rewardKind==='job'?'#397d69':'#ab4d3e')
        b(a-3,z,6,1,slate);b(a-3,z+2,4,1,slate)
      }
      const sx=a+6,sy=z-6
      b(sx-2,sy,5,1,cream);b(sx,sy-2,1,5,cream)
    }
  }
  private drawPlayerSprite(x: number, y: number, g: GameEngine, menu: boolean, physio: number): boolean {
    const sp = this.sprites.player
    if (!sp.walk.ready && !(g.rummageTimer>0&&sp.rummage_trash.ready)) return false
    const p = g.p, b = this.b
    const soaked = (physio & 1) !== 0
    const dir = this.axis || 1

    let strip = sp.walk
    let frame = 0
    let drawDir = dir
    let pose: 'walk' | 'idle' | 'beg' | 'warm' | 'rummage' = 'idle'

    if (!menu && g.rummageTimer > 0 && sp.rummage_trash.ready) {
      pose = 'rummage'
      strip = sp.rummage_trash
      const sequence=g.rummageDuration>1.5?[0,1,2,1,2,3,2,1,2,3,4]:[0,1,2,1,2,3,4]
      const progress=1-g.rummageTimer/g.rummageDuration
      frame=this.still?2:sequence[Math.max(0,Math.min(sequence.length-1,Math.floor(progress*sequence.length)))]
      drawDir=g.binPosition>=p.x?1:-1
      // The player's boots are twelve pixels behind the combined strip pivot.
      x+=drawDir*12
    } else if (!menu && p.begging) {
      pose = 'beg'
      const posture = p.posture ?? 'sit'
      if ((posture === 'sit' || posture === 'sign') && sp.begging.ready) {
        strip = sp.begging
        const gotCoin = g.ecosystem.coinArcs.length > 0
        if (gotCoin) frame = !this.still && Math.floor(this.time * 5.5) % 2 === 0 ? 3 : 4
        else if (g.helper) frame = this.still ? 2 : [1, 2, 2, 1][Math.floor(this.time * 2.4) % 4]
        else frame = this.still ? 1 : [1,1,2,2,1,1,0,0][Math.floor(this.time * 1.5) % 8]
        if (posture === 'sign') {
          const sx = x + dir * 18
          this.drawGroundShadow(sx, y, 6)
          b(sx - 6, y - 15, 12, 9, ink)
          b(sx - 5, y - 14, 10, 7, '#b8895c')
          b(sx - 4, y - 12, 8, 1, '#3b2518')
          b(sx - 4, y - 10, 6, 1, '#3b2518')
        }
      } else if (sp.idle_shiver.ready) {
        strip = sp.idle_shiver
        frame = 0
      }
    } else if (!menu && Math.abs(g.speed)<=.12 && (g.warmTimer > 0 || (g.nearLitFire && p.stats[3]<45)) && sp.warm_fire.ready) {
      pose = 'warm'
      strip = sp.warm_fire
      const barrelWorldX = g.zone * 12 + 2.6
      drawDir = barrelWorldX >= p.x ? 1 : -1
      if (g.warmTimer > 0) {
        // Ellerini ateşe uzatıp geri çekerek ovuşturma döngüsü (kare 0-1: eller yakın, 2-4: eller ateşe uzanır)
        frame = this.still ? 3 : [2, 3, 4, 2, 1, 0, 1, 2][Math.floor(this.time * 4.2) % 8]
      } else {
        frame = this.still ? 1 : [0, 1, 2, 3, 2, 1][Math.floor(this.time * 2.8) % 6]
      }
    } else if (!menu && Math.abs(g.speed) > 0.12) {
      pose = 'walk'
      const fast = Math.abs(g.speed) > 5.2
      if (!menu && (p.wardrobe ?? 0) >= 1 && sp.work_upgraded.ready) {
        strip = sp.work_upgraded
        frame = 3 + Math.floor(g.steps * (fast ? 2.1 : 2.5)) % 3
      } else {
        strip = sp.walk
        // 1 tam yürüyüş döngüsü (6 kare) = 2 adım: normal yürüyüşte 1:1 ayak senkronu, koşuda net atletik tempo!
        frame = Math.floor(g.steps * (fast ? 2.4 : 3.0)) % strip.frames
      }
    } else if (!menu && p.wardrobe>=1 && sp.work_upgraded.ready) {
      if (p.stats[3] < 28 && sp.idle_shiver.ready) {
        strip = sp.idle_shiver
        frame = idleFrame(p.stats[3], this.time, this.still)
      } else {
        strip=sp.work_upgraded
        // The first three frames show tools, not an idle cycle.
        frame=5
      }
    } else if (sp.idle_shiver.ready) {
      strip = sp.idle_shiver
      frame = idleFrame(menu?100:p.stats[3],this.time,this.still)
    } else {
      strip = sp.walk
      frame = 0
    }

    // Poza özel, ayak tabanına tam hizalı 3 katmanlı eliptik temas gölgesi (havada kalma hissi sıfır!)
    if (pose === 'rummage') {
      this.drawGroundShadow(x - drawDir * 12, y, 8)
      this.drawGroundShadow(x + drawDir * 6, y, 15)
    } else if (pose === 'beg' && strip === sp.begging) {
      this.drawGroundShadow(x, y, 17, g.nearLitFire ? 0.45 : 0)
    } else if (pose === 'warm') {
      this.drawGroundShadow(x, y, 9, 0.7)
    } else if (pose === 'walk') {
      this.drawGroundShadow(x, y, 7.5 + Math.abs(Math.sin(this.phase)) * 1.5)
    } else {
      this.drawGroundShadow(x, y, 7.5, !menu && g.nearLitFire ? 0.35 : 0)
    }

    const speed = Math.abs(g.speed)
    const sprinting = !menu && !this.still && pose === 'walk' && speed > 5.2
    // Ayak adımına kilitli keskin 1px dikey ritim (koşuda hafif dinamik adım sekmesi, piksel bozucu yamultma yok!)
    const strideBob = !menu && !this.still && pose === 'walk'
      ? (sprinting ? (frame % 3 === 1 ? -2 : frame % 3 === 2 ? -1 : 0) : (frame % 3 === 1 ? -1 : 0))
      : 0
    const idleBreath = !this.still && (pose === 'idle' || pose === 'beg' || pose === 'warm')
      ? (Math.sin(this.time * (pose === 'warm' ? 4.4 : 2.5)) > 0.42 ? -1 : 0)
      : 0
    const warmMotion = !menu && !this.still && pose === 'warm' ? round(Math.sin(this.time * 6.5) * 1.2) : 0
    const rummageShake = !menu && !this.still && pose === 'rummage' && (frame === 1 || frame === 2)
      ? round(Math.sin(this.time * 26) * 0.65) : 0
    if (sprinting) {
      // Hızlı koşuda piksel hizalı hız çizgileri ve topuk tozu (pikselleri bozmayan net silüet)
      const pulse = Math.floor(this.time * 14) % 3
      const tailX = x - drawDir * 10
      b(tailX - drawDir * (pulse * 2), y - 28, 5, 1, '#fff2c766')
      b(tailX - drawDir * (2 + ((pulse + 1) % 3) * 2), y - 18, 7, 1, '#dbe6f555')
      b(tailX - drawDir * (1 + ((pulse + 2) % 3) * 2), y - 9, 4, 1, '#f0d8b055')
      if (frame === 1 || frame === 4) {
        b(x - drawDir * 8, y - 2, 2, 2, '#d8ccb888')
        b(x - drawDir * 11, y - 4, 2, 1, '#d8ccb855')
      }
    }
    this.c.save()
    this.c.translate(x + rummageShake + (sprinting && strideBob === -2 ? drawDir : 0), y + strideBob)
    let drawn = false
    if (idleBreath !== 0 && strip.ready && strip.img && typeof this.c.drawImage === 'function') {
      // İki parçalı nefes animasyonu: ayaklar/alt taban 100% yere sabit kalır, yalnız gövde/omuz 1px nefes alır!
      const idx = ((frame % strip.frames) + strip.frames) % strip.frames
      const splitH = pose === 'beg' ? 14 : pose === 'warm' ? 12 : 20
      const topH = strip.fh - splitH
      const pad = strip.framePads?.[idx] ?? strip.footPad
      const ox = -Math.round(strip.fw / 2)
      const oy = pad - strip.fh
      this.c.imageSmoothingEnabled = false
      if (drawDir < 0) this.c.scale(-1, 1)
      // Alt yarı (botlar/dizler/karton) sabit
      this.c.drawImage(strip.img, idx * strip.fw, topH, strip.fw, splitH, ox, oy + topH, strip.fw, splitH)
      // Üst yarı (omuz/baş/sırt çantası) nefesle 1px kalkıp iner
      this.c.drawImage(strip.img, idx * strip.fw, 0, strip.fw, topH, ox, oy + idleBreath, strip.fw, topH)
      drawn = true
    } else {
      drawn = this.sprites.drawStripFrame(this.c, strip, frame, 0, 0, drawDir)
    }
    this.c.restore()
    if (!drawn) return false

    // Dururken doğal göz kırpma + yakın ateşten gelen sıcak yan parıltı!
    if (pose === 'idle' && !this.still) {
      if ((this.time % 3.8) > 3.66) {
        b(x + drawDir * 1, y - 34 + idleBreath, 3, 1, '#5e3b2e')
      }
      if (!menu && g.nearLitFire) {
        const fireSide = g.zone * 12 + 2.6 >= p.x ? 1 : -1
        const glowPulse = Math.sin(this.time * 13.5) > 0 ? '#ffc96677' : '#ff94384e'
        b(x + fireSide * 5, y - 34 + idleBreath, 2, 18, glowPulse)
        b(x + fireSide * 4, y - 37 + idleBreath, 2, 4, '#ffdf8855')
      }
    }

    // Ateş başında ısınma canlılığı: avuç/yüz/kapüşonda dans eden ateş yansıması ve yükselen sıcak kıvılcımlar!
    if (pose === 'warm') {
      const pulse = this.still ? 0.6 : 0.5 + 0.5 * Math.sin(this.time * 13.5)
      const handX = x + drawDir * 10
      const handY = y - 16 + warmMotion
      b(handX, handY, 3, 2, pulse > 0.5 ? '#ffe799cc' : '#ffaa48aa')
      b(x + drawDir * 5, y - 28, 2, 14, pulse > 0.45 ? '#ffc25c6e' : '#ff8c384a')
      b(x + drawDir * 3, y - 30, 3, 5, pulse > 0.5 ? '#ffdf8855' : '#ff9f4438')
      if (!this.still && g.warmTimer > 0) {
        for (let k = 0; k < 3; k++) {
          const age = (this.time * 1.25 + k * 0.33) % 1
          const wx = x + drawDir * (12 + round(Math.sin(age * 6 + k * 2) * 2))
          const wy = y - 14 - round(age * 14)
          b(wx, wy, 1, age < 0.4 ? 2 : 1, age < 0.45 ? '#ffe89c99' : '#ff9a3d55')
        }
      }
    }

    // Çöp karıştırma canlılığı: karıştırırken uçuşan tozlar ve buluntu anında (kare 3–4) parıltı yıldızı!
    if (pose === 'rummage' && !this.still) {
      const binEdgeX = x + drawDir * 6
      if (frame === 1 || frame === 2) {
        for (let k = 0; k < 3; k++) {
          const age = (this.time * 2.4 + k * 0.34) % 1
          const dx = binEdgeX + round(Math.cos(k * 2.4 + age * 4) * 6)
          const dy = y - 22 - round(Math.sin(age * Math.PI) * 9)
          b(dx, dy, 1, 1, k % 2 ? '#d9c7a3aa' : '#8ea894aa')
        }
      } else if (frame >= 3) {
        const gx = x + drawDir * 3, gy = y - 34 + round(Math.sin(this.time * 10))
        const bright = Math.sin(this.time * 16) > 0
        b(gx - 2, gy, 5, 1, bright ? '#fff4bd' : '#ffd166')
        b(gx, gy - 2, 1, 5, bright ? '#fff4bd' : '#ffd166')
      }
    }

    // Dilenme canlılığı: madeni para düştüğünde teneke kupa üstünde altın parıltı!
    if (pose === 'beg' && !this.still && g.ecosystem.coinArcs.length > 0) {
      const mx = x + drawDir * 10, my = y - 20 - round((this.time * 8) % 4)
      b(mx - 1, my, 3, 1, '#fff3b8')
      b(mx, my - 1, 1, 3, '#ffd257')
    }

    // Terzi Takım Elbise (wardrobe === 2): lacivert ceket klapası, beyaz gömlek + bordo kravat ve deri evrak çantası
    if (!menu && p.wardrobe === 2 && !p.begging && g.rummageTimer <= 0 && g.warmTimer <= 0) {
      b(x - 4, y - 27 + strideBob, 8, 12, '#1c2b47')
      b(x - 1, y - 27 + strideBob, 3, 5, '#f2ede2')
      b(x, y - 25 + strideBob, 1, 6, '#992c38')
      const bx = x + drawDir * 6
      const sway = speed > 0.12 ? round(Math.sin(this.phase) * 2) : 0
      b(bx - 4 + sway, y - 15 + strideBob, 8, 7, ink)
      b(bx - 3 + sway, y - 14 + strideBob, 6, 5, '#4f3224')
      b(bx - 1 + sway, y - 16 + strideBob, 3, 2, '#6e4733')
      b(bx - 1 + sway, y - 13 + strideBob, 2, 1, gold)
    }
    if(!menu&&p.begging&&(p.posture==='water'||p.posture==='tissue')){
      const bottle=p.posture==='water',sx=x+dir*9
      const holdBob = this.still ? 0 : round(Math.sin(this.time * 2.6) * 0.6)
      b(sx-3,y-23+holdBob,7,8,ink)
      b(sx-2,y-22+holdBob,5,6,bottle?'#58afd7':'#f1d1af')
      b(sx-1,y-21+holdBob,1,4,cream)
      b(sx-1,y-25+holdBob,3,3,bottle?'#20558a':cream)
      b(sx-2,y-16+holdBob,4,2,'#d49665')
    }

    // 3B silindirik normal damgası: sokak lambası, far ve varil ateşi sprite'ı gerçekçi aydınlatır!
    const h = (!menu && (p.begging || pose === 'warm')) ? 32 : 41
    this.nCylinder(x - 8, y - h, 16, h, soaked ? 0.56 : 0.24, 0.22)
    if(!menu && !p.begging && g.rummageTimer<=0 && pose !== 'warm' && p.warmBuff>0 && speed<.15){
      const cupLift=this.still?0:round(7*Math.max(0,Math.sin(this.time*1.8))**5)
      const cx=x+drawDir*7,cy=y-20-cupLift
      b(cx-2,cy,5,6,ink);b(cx-1,cy+1,3,4,'#eac690')
      b(cx-2,cy+1,5,1,cream);b(cx-1,cy+4,3,2,'#996044')
      b(cx,cy-2-round(this.time*4)%4,1,2,'#fef0d688')
    }
    if (soaked && !this.still) {
      const drip = (this.time * 2.6) % 1
      const dx = x + (drip < 0.5 ? -5 : 4)
      if (drip < 0.85) {
        b(dx, y - 10 + round((drip / 0.85) * 9), 1, 2, '#bde0ff99')
      } else {
        b(dx - 1, y - 1, 3, 1, '#cce8ff77')
      }
    }
    return true
  }

  /**
   * Zengin gölgeli, G-Buffer 3B normalli HD piksel art karakter çizimi.
   * physio bayrakları: bit 0 = sırılsıklam palto & damlayan su, bit 1 = elde dumanı tüten sıcak çay/çorba bardağı, bit 2 = bitkin omuz düşüklüğü.
   */
  person(
    x: number,
    y: number,
    dir: number,
    step: number,
    coat: string,
    variant = 0,
    flowers = false,
    wardrobe = 0,
    begging = false,
    posture: 'sit' | 'sign' | 'tissue' | 'water' = 'sit',
    physio = 0,
    gait?:number
  ) {
    const b = this.b
    const isPlayer = variant === 0
    const soaked = (physio & 1) !== 0
    const warmCup = (physio & 2) !== 0
    const speaking = (physio & 8) !== 0
    const [neck,skin,lightSkin,beard]=complexions[variant%4]
    const weary = (physio & 4) !== 0
    const crouch = isPlayer && begging && (posture === 'sit' || posture === 'sign')
    const vending = isPlayer && begging && (posture === 'tissue' || posture === 'water')

    const activeCoat = isPlayer
      ? (wardrobe === 2 ? '#1e2c44' : wardrobe === 1 ? '#7d624c' : soaked ? '#1f676e' : '#2e8f94')
      : coat
    const coatHi = isPlayer && wardrobe === 2 ? '#45608c' : isPlayer && wardrobe === 1 ? '#ad8e72' : isPlayer ? (soaked ? '#8ce3eb' : '#5ec9cc') : '#ffffff2c'
    const coatSpec = soaked ? 0.64 : 0.26

    this.saveTransform(x, y, dir)

    // Gerçekçi 3 katmanlı eliptik zemin temas gölgesi (adım genişliğiyle uyumlu)
    this.drawGroundShadow(0, 0, crouch ? 13 : 7 + Math.abs(step) * 1.4)

    if (crouch) {
      // Karton altlık + kaldırıma bağdaş/diz çökmüş belirgin oturuş
      b(-12, -2, 24, 3, ink)
      b(-11, -2, 22, 2, '#8c6340')
      b(-10, -2, 20, 1, '#b8895c')
      this.shiftTransform(0, 9)
    } else {
      // Arka kol salınımı (yürürken derinlik ve doğal karşı kol hareketi!)
      const backArm = 1 + round(step * 3.4)
      b(backArm - 1, -22, 4, 10, ink)
      b(backArm, -21, 2, 7, '#1d2438')
      b(backArm, -14, 2, 2, '#ba7a52')

      // Doğal 6-fazlı yürüyüş bacakları, diz kırılması ve botlar
      for (const s of [-1, 1]) {
        const stride = s * step
        const dx = round(s * 1.6 + stride * 4.2)
        const knee = round(s * 1.1 + stride * 2.0)
        const rise = gait===undefined?0:round(heelLift(gait,s)*2.5)
        const trouser = s === -1
          ? (isPlayer && wardrobe === 2 ? '#192033' : '#26293d')
          : (isPlayer && wardrobe === 2 ? '#27324d' : '#3a405c')
        // Üst bacak / kalça
        b(knee - 2, -14, 5, 7, ink)
        b(knee - 1, -13, 3, 5, trouser)
        // Alt bacak & diz
        b(dx - 2, -9 - rise, 5, 6, ink)
        b(dx - 1, -8 - rise, 3, 5, trouser)
        // Bot & topuk
        b(dx - 2, -3 - rise, 7, 3, '#17131f')
        b(dx - 1, -3 - rise, 4, 2, isPlayer && wardrobe === 2 ? '#2c2530' : s === 1 ? '#7d4a38' : '#5c3629')
        b(dx + 3, -2 - rise, 2, 1, isPlayer && wardrobe === 2 ? '#4d4654' : '#a86b49')
        this.nCylinder(dx - 2, -12 - rise, 5, 10, coatSpec)
      }
      if(gait!==undefined)this.shiftTransform(0,-round(Math.cos(gait)**2*1.15))
    }

    // Yumuşak nefes alma hareketi + bitkinlikte hafif omuz çökmesi + palto eteği salınımı
    const breathe = (!this.still && gait===undefined ? round(Math.sin(this.time * 2.4 + variant * 1.9) * 0.6) : 0) + (weary && !crouch ? 1 : 0)
    const hemSway = crouch ? 0 : round(-step * 1.2)

    // Omuzdan bele oturan, etek ucu yürüyüşle salınan gerçekçi palto silüeti + 3B silindirik normal
    const coatH = crouch ? 13 : 16
    b(-5, -26 + breathe, 11, 5, ink)
    b(-6, -22 + breathe, 13, coatH - 3, ink)
    b(-6 + hemSway, -13 + breathe, 13, 4, ink)
    b(-4, -25 + breathe, 9, 4, activeCoat)
    b(-5, -22 + breathe, 11, coatH - 5, activeCoat)
    b(-5 + hemSway, -13 + breathe, 11, 3, activeCoat)
    b(-5, -23 + breathe, 2, coatH - 4, '#0c122170')
    b(3, -24 + breathe, 2, coatH - 6, coatHi)
    // Omuz dikişi vurgusu
    b(-3, -25 + breathe, 6, 1, coatHi)
    this.nCylinder(-6, -26 + breathe, 12, coatH + 1, coatSpec, 0.24)
    if (soaked && !this.still) {
      const drip = (this.time * 2.6 + variant) % 1
      b(drip < 0.5 ? -4 : 3, -9 + round(drip * 8), 1, 2, '#bde0ff99')
    }
    // Yaka, klapa ve düğme/kravat detayı
    if (isPlayer && wardrobe === 2) {
      b(0, -25 + breathe, 4, 5, '#ede7dc')
      b(1, -23 + breathe, 2, 7, '#8f2c38')
      b(-1, -25 + breathe, 1, 4, '#395075')
    } else {
      b(2, -24 + breathe, 2, 11, '#0d142636')
      for (let i = 0; i < 3; i++) b(3, -21 + breathe + i * 3, 1, 1, '#d9aa59')
    }

    if (crouch) {
      b(-5, -14, 13, 5, ink)
      b(-4, -13, 10, 3, isPlayer && wardrobe === 2 ? '#20283d' : '#3a3f5c')
      b(4, -13, 3, 2, '#565d82')
      b(3, -11, 7, 3, '#1f1826')
      b(4, -11, 4, 2, '#8c513e')
    }

    // Sırt çantası (oyuncu sokak kademesi + öğrenci yayalar)
    if ((isPlayer && wardrobe === 0) || (!isPlayer && variant % 5 === 2)) {
      b(-9, -23 + breathe, 5, 11, ink)
      b(-8, -22 + breathe, 3, 9, isPlayer ? '#78463a' : '#375366')
      b(-8, -21 + breathe, 3, 3, isPlayer ? '#ab6d4a' : '#537b91')
      b(-7, -18 + breathe, 1, 2, '#e8d7b8')
    }

    // Gerçekçi oranlı, çenesi inceltilmiş baş, boyun gölgesi ve ifadeli profil yüz
    const headDrop = weary ? 1 : 0
    const blink = !this.still && ((this.time * 1.1 + variant * 1.7) % 5.5) > 5.35
    b(-2, -28 + breathe, 5, 4, neck)
    b(-4, -36 + breathe + headDrop, 8, 7, ink)
    b(-3, -34 + breathe + headDrop, 8, 6, ink)
    b(-3, -35 + breathe + headDrop, 7, 6, skin)
    b(-1, -34 + breathe + headDrop, 5, 6, lightSkin)
    b(-2,-32+breathe,2,3,neck)
    b(-1,-31+breathe,1,1,skin)
    // Kaş gölgesi + göz + burun ucu + çene gölgesi
    b(2, -33 + breathe + headDrop, 2, 1, '#8c533c')
    b(2, -32 + breathe + headDrop, 1, blink || weary ? 1 : 2, ink)
    b(4, -31 + breathe + headDrop, 2, 1, skin)
    b(0,-28+breathe,4,1,neck)
    if(variant%5===1){
      b(-1,-30+breathe,2,3,beard)
      b(0,-28+breathe,4,2,beard)
    }
    if(variant%5===3){
      b(-1,-33+breathe,6,1,ink);b(1,-32+breathe,4,2,'#7299aa')
      b(3,-32+breathe,1,1,cream)
    }
    b(2,-29+breathe,2,speaking&&Math.sin(this.time*16)>0?2:1,beard)
    this.nCylinder(-4, -36 + breathe + headDrop, 9, 9, 0.22, 0.40)

    if (variant) {
      const hair = ['#352430', '#593742', '#9c7252', '#202233'][variant % 4]
      const hairHi = ['#543c4b', '#805360', '#c29772', '#3f435e'][variant % 4]
      b(-4, -36 + breathe, 9, 3, hair)
      b(-3, -36 + breathe, 4, 1, hairHi)
      b(-5, -34 + breathe, 3, variant % 3 ? 6 : 10, hair)
      if (variant % 6 === 1 || variant % 6 === 5) {
        // Kasketli İstanbul beyefendisi / yaşlı komşu
        b(-5, -38 + breathe, 10, 3, variant % 6 === 5 ? '#47434d' : '#2a3747')
        b(-4, -38 + breathe, 5, 1, variant % 6 === 5 ? '#75707d' : '#50647d')
        b(-5, -36 + breathe, 11, 2, ink)
      } else if (variant % 6 === 2) {
        // Yün bereli genç
        b(-4, -38 + breathe, 8, 3, '#753543')
        b(-3, -38 + breathe, 4, 1, '#a85362')
      } else if (variant % 6 === 3 && !flowers) {
        // Dalgalı uzun saçlı kadın
        b(-5, -36 + breathe, 9, 3, hair)
        b(-6, -33 + breathe, 4, 9, hair)
      } else if (!flowers) {
        // Gümüş kır saç
        b(-4, -36 + breathe, 9, 3, '#bfb4aa')
        b(-5, -33 + breathe, 3, 5, '#94837d')
      }
      if (variant % 2) {
        b(-5, -26 + breathe, 10, 2, variant % 4 === 1 ? '#d9a456' : '#639e96')
        b(-4, -24 + breathe, 3, 5, variant % 4 === 1 ? '#995238' : '#326663')
      }
    } else {
      // Oyuncu başı: Kademe 0 eskitilmiş kiremit-kızıl örgü bere + hardal atkı, Kademe 1-2 taralı saç
      if (wardrobe === 0) {
        b(-5, -34 + breathe, 3, 5, '#4d2e2e')
        b(-4, -39 + breathe, 9, 4, ink)
        b(-3, -39 + breathe, 7, 4, '#c44237')
        b(-2, -39 + breathe, 4, 2, '#e6754e')
        b(-5, -36 + breathe, 10, 2, ink)
        b(-4, -36 + breathe, 8, 2, '#e8894f')
      } else {
        b(-4, -37 + breathe, 9, 4, '#362620')
        b(-5, -34 + breathe, 3, 5, '#362620')
        b(-2, -37 + breathe, 5, 1, '#63483c')
      }
      if (wardrobe < 2) {
        b(-5, -26 + breathe, 10, 3, wardrobe === 1 ? '#baa388' : '#cf7429')
        b(-4, -26 + breathe, 8, 2, wardrobe === 1 ? '#e0d3bf' : '#eab852')
        for (let k = 0; k < 5; k++) {
          const dy = round(Math.sin(this.time * 4.6 - k * 0.65) * 1.0)
          b(-5 - k, -25 + breathe + dy, 1, 3, wardrobe === 1 ? '#c7b59e' : k === 3 ? '#cf6c29' : '#e6b24c')
        }
      }
    }

    // Kol ve aksesuar (evrak çantası / çiçek buketi / mendil tepsisi / su / bozuk para kupası & tabela)
    if (crouch) {
      // Öne uzatılmış kol + kaldırımda duran bozuk para kupası (Sessiz Oturuş / Karton Tabela)
      b(0, -20, 8, 4, ink)
      b(1, -19, 5, 2, activeCoat)
      b(6, -19, 3, 2, '#e39666')
      // Kaldırımda parlayan madeni para kupası
      b(10, -14, 6, 5, ink)
      b(11, -13, 4, 4, '#e0d6c8')
      b(11, -14, 4, 1, gold)
      b(12, -13, 1, 1, cream)
    } else {
      const gesture=speaking||warmCup
      const arm = vending || gesture ? 3 : -2 - round(step * 4)
      const elbow = -3-round(step*2)
      const wristY=gesture?-17-round(Math.sin(this.time*4)): -13-round(Math.abs(step)*2)
      for(let n=0;n<6;n++){
        const a=round(-3+(elbow+3)*n/5),z=-23+n+breathe
        b(a-1,z,5,3,ink);b(a,z,3,2,activeCoat);b(a,z,1,1,coatHi)
      }
      for(let n=0;n<6;n++){
        const a=round(elbow+(arm-elbow)*n/5),z=round(-18+(wristY+18)*n/5)
        b(a-1,z,5,3,ink);b(a,z,3,2,activeCoat);b(a,z,1,1,'#18152955')
      }
      b(arm,wristY,3,2,skin)
      if(gesture)b(arm+2,wristY-1,2,2,lightSkin)
      if (isPlayer && wardrobe === 2 && !begging && !warmCup) {
        // Deri evrak çantası
        b(arm - 2, -12, 8, 7, ink)
        b(arm - 1, -11, 6, 5, '#4f3224')
        b(arm + 1, -10, 2, 1, gold)
      } else if (!isPlayer && !flowers && !gesture && variant % 6 === 1) {
        // İstanbul esnaf/market beyaz alışveriş poşeti (yürürken sallanır!)
        b(arm - 1, -11, 5, 7, '#d8e2eb')
        b(arm, -10, 3, 5, '#f2f7fc')
        b(arm, -12, 3, 1, '#b0c0d0')
      } else if (!isPlayer && !flowers && !gesture && variant % 6 === 4) {
        // Omuzdan askılı kahverengi evrak çantası
        b(arm - 2, -12, 7, 6, ink)
        b(arm - 1, -11, 5, 4, '#6b422e')
      } else if (!isPlayer && !flowers && !gesture && variant % 6 === 5) {
        // Yaşlı mahalle sakininin ahşap bastonu
        b(arm + 2, -13, 2, 13, '#5c3b28')
        b(arm + 1, -14, 4, 2, '#8a593c')
      }
      if (warmCup && !begging) {
        // Çay / çorba içtikten hemen sonra elde dumanı tüten sıcak karton bardak!
        b(5, -18, 4, 5, ink)
        b(6, -17, 2, 3, '#f5ebd6')
        b(6, -16, 2, 1, '#d97642')
        if (!this.still) {
          const st = round((this.time * 2.4) % 3)
          b(6 + (st % 2), -20 - st, 1, 2, '#fff4e088')
        }
      }
    }
    if (flowers) {
      b(5, -20, 3, 8, '#285e50')
      for (let j = 0; j < 3; j++) {
        b(4 + j * 2, -22 + (j % 2) * 2, 3, 3, j === 1 ? cream : '#d94865')
        b(5 + j * 2, -21 + (j % 2) * 2, 1, 1, gold)
      }
    }
    if (isPlayer && begging && posture === 'sign') {
      // Karton tabela (önünde, kupanın hemen yanında)
      b(16, -18, 12, 9, ink)
      b(17, -17, 10, 7, '#ba8c5e')
      b(18, -15, 8, 1, '#3b2518')
      b(18, -13, 6, 1, '#3b2518')
    }
    if (vending) {
      // Mendil tepsisi veya su şişeleri
      b(5, -16, 10, 3, '#6e492e')
      for (let k = 0; k < 3; k++) {
        b(6 + k * 3, -19, 2, 3, posture === 'tissue' ? '#f2f6fa' : '#73cbf0')
      }
    }

    this.restoreTransform()
  }

  private feet(w: Walker) {
    const lane = this.ground + 5 + w.lane * 4
    return round(lane + (this.canvas.height - 3 - lane) * w.depth)
  }

  walkerAt(horizontal: number, vertical: number, g: GameEngine) {
    const x = this.worldX(horizontal), y = vertical * this.canvas.height
    for (let i = this.visible.length - 1; i >= 0; i--) {
      const w = this.visible[i], dy = this.feet(w) - y
      if (!w.crossing && Math.abs(w.x - x) * 14 <= 9 && dy >= 0 && dy <= (g.helper === w ? 51 : 35)) return w.id
    }
  }

  private umbrella(x: number, y: number, dir: number, color: string) {
    const b = this.b
    b(x + 6 * dir, y - 41, 1, 26, ink)
    b(x + 5 * dir - 1, y - 16, 3, 2, '#c47c50')
    b(x - 1, y - 46, 2, 4, ink)
    for (let k = 0; k < 5; k++) {
      const r = [5, 10, 13, 15, 17][k], top = y - 44 + 2 * k
      b(x - r, top, r * 2, 3, ink)
      b(x - r + 1, top + 1, r * 2 - 2, 2, color)
      b(x - 2 - k, top + 1, 4 + 2 * k, 2, '#ffffff24')
      b(x + r - 5, top + 1, 4, 2, '#1f183344')
    }
    // Şemsiye kubbesi 3B ıslak kumaş normali (üstten düşen sokak lambası ışığını parlatır!)
    this.nCylinder(x - 16, y - 44, 32, 10, 0.58, 0.65)
    b(x - 17, y - 34, 34, 1, ink)
    for (const d of [-16, -6, 5, 15]) b(x + d, y - 33, 2, 1, ink)
    if (!this.still && !this.reduced) {
      const drip = (this.time * 2.8 + (x & 31) * 0.13) % 1
      b(x + (drip < 0.5 ? -15 : 14), y - 32 + round(drip * 26), 1, 2, '#cce4ff55')
    }
  }

  private vendor(x:number,y:number,i:number,g:GameEngine,night:boolean) {
    const cart=streetCart(i,g.p.time)
    if(!cart)return
    const b=this.b, tea=cart.price===6
    const red=tea?'#b43032':'#16716e', dark=tea?'#671e2b':'#124449'
    const t=this.still?0:this.time
    const cy = y + 6
    this.drawGroundShadow(x, cy, 15)
    // Satıcı tezgâhın hemen arkasında kaldırıma basarak durur
    this.person(x+2,cy-1,g.p.x<i*12-1.8?-1:1,0,dark,5+i)
    b(x-3,cy-36,10,4,red); b(x-4,cy-33,12,2,dark)
    b(x-2,cy-23,8,8,'#edcf9f')
    for(const dx of [-8,7]){
      b(x+dx-3,cy-4,6,5,ink); b(x+dx-2,cy-5,4,7,ink)
      b(x+dx-1,cy-3,2,3,'#9c8990')
      b(x+dx,cy-27,1,16,'#ecae67')
    }
    b(x-12,cy-14,24,9,ink); b(x-11,cy-13,22,7,dark)
    b(x-10,cy-12,20,5,red); b(x-12,cy-15,24,2,'#ffda89')
    b(x-9,cy-24,18,9,'#291e26b0')
    for(let n=0;n<6;n++){
      const sx=x-8+n%3*5, sy=cy-18-Math.floor(n/3)*3
      b(sx,sy,4,3,tea?'#d87827':'#a54b2c');b(sx+1,sy,2,1,tea?'#ffda84':'#f1924a')
      if(tea)b(sx+1,sy+1,2,1,'#6a311f')
    }
    b(x-8,cy-23,1,6,'#ffeab972');b(x+6,cy-22,1,5,'#ffeab972')
    b(x-13,cy-20,5,5,'#a76736');b(x-12,cy-21,3,2,'#ffc56b');b(x-12,cy-19,1,3,cream)
    for(let k=0;k<5;k++){
      const u=(t*.63+k/5)%1
      b(x-11+round(2*Math.sin(7*u)+u*g.wind*2.5),cy-22-u*14,2,2,u<.4?'#fff5dbb0':'#fff5db55')
    }
    b(x-12,cy-29,24,5,ink)
    for(let n=0;n<6;n++){
      const a=x-11+n*4
      b(a,cy-29,4,5,n%2?'#ffdfab':red)
      b(a,cy-24,4,2,n%2?'#c9976e':dark)
    }
    b(x-9,cy-31,18,2,dark); b(x-5,cy-32,10,1,gold)
    b(x-10,cy-12,20,5,dark)
    microPixelText(this.c,tea?'SİMİT':'KÖZ',x,cy-12,cream)
    this.nBevel(x-11,cy-14,22,8,.4,.5)
    if(night){
      this.glow(x,cy-20,20,'#ffb950',.38)
      this.pushLight3D(x,cy-20,.16,28,.85,.42,.15,0)
    }
  }

  private flights = new Float32Array(BLOCK_COUNT)
  private wireStart = new Float64Array(BLOCK_COUNT).fill(-10)
  private pigeons(center:number,y:number,i:number,g:GameEngine,dt:number) {
    if(this.reduced || i%3===1)return
    const home=i*12+1.6, near=Math.abs(g.p.x-home)<2.3
    const flight=this.flights[i]=this.still?0:Math.max(0,Math.min(1,this.flights[i]+dt*(near?1.35:-.72)))
    const b=this.b
    for(let k=0;k<3;k++){
      const u=Math.max(0,Math.min(1,flight*1.22-k*.1))
      const perch = center+i*168+[56,-28,110][k]
      const groundX=center+round(home*14)+k*9
      const dir=(perch<groundX?-1:1)*(near||u===0?1:-1)
      const x=round(groundX+(perch-groundX)*u)
      const base=y+10-k%2*3, foot=base-round((base-y+73)*u+14*Math.sin(Math.PI*u))
      const beat=this.still?0:Math.sin(this.time*(u?19:4)+i+k*2)
      if(!u)b(x-3,base,8,1,'#16162e88')
      b(x-3,foot-3,7,3,ink);b(x-2,foot-3,5,2,k===1?'#ddd2ba':'#8496b3')
      const head=foot-5+(!u&&beat>.45?2:0)
      b(x+dir*3-1,head,3,3,'#284056');b(x+dir*3,head+1,1,1,cream)
      b(x+dir*5,head+2,1,1,gold)
      if(u>0&&u<1){
        const flap=round(beat*4)
        for(let n=0;n<3;n++)b(x-dir*n*2-1,foot-3+round(flap*(n+1)/3),3,2,n===2?ink:'#a1b0c7')
      }
    }
  }

  private pedestrian(w: Walker, g: GameEngine) {
    const x = this.center + round(w.x * 14), y = this.feet(w)
    const talking = g.state === 'BUILDING_MODAL' && (g.panel.startsWith('aid')||g.panel==='encounter'||g.panel==='reunion') && g.helperId === w.id
    const scene=g.neighbourhood.scene, event=g.neighbourhood.incident
    const speaking=talking||event?.actor===w||(scene?.replyAt===Infinity?scene.partner:scene?.actor)===w
    const cup=w.carrying==='Çay'||w.carrying==='Salep'
    const dir = talking||event?.actor===w ? Math.sign(g.p.x - w.x) || w.dir : w.look||w.dir
    const night = g.p.time >= 1170 || g.p.time < 360
    if (!w.crossing) this.drawCastShadow(x, y, 16, 34, this.center, g, night, false)
    const step = !talking && w.moving ? Math.sin(w.phase) : 0
    const height=[1,.94,1.06,.98,1.03][w.id%5]
    this.c.save();this.normalCtx?.save()
    for(const ctx of [this.c,this.normalCtx])if(ctx){
      ctx.translate(x,y);ctx.scale(w.id%3===1?.91:1,height);ctx.translate(-x,-y)
    }
    this.person(x, y, dir, step, shopTrim[(w.id + 3) % 7][0], w.id + 1, false, 0, false, 'sit',
      (cup?2:0)|(speaking?8:0)|(g.weather===1&&w.id%3===0?1:0),!talking&&w.moving?w.phase:undefined)
    this.c.restore();this.normalCtx?.restore()
    if(!cup&&(w.carrying||w.id%4===1)){
      const bx=x+dir*(6-round(step*3)), by=y-12-round(Math.abs(step))
      this.rect(bx-2,by-2,5,4,ink); this.rect(bx-1,by-1,3,2,'#caa580')
      this.rect(bx-4,by,9,8,'#87442f');this.rect(bx-3,by,6,7,'#d1985f')
      this.rect(bx-2,by+2,4,2,'#993d37')
      if(w.carrying==='Ekmek'){this.rect(bx-2,by-5,3,6,'#c57e39');this.rect(bx-1,by-5,1,4,cream)}
    } else if(w.id%4===2){
      const bx=x-dir*8
      this.rect(bx-3,y-22,7,13,ink);this.rect(bx-2,y-21,5,10,'#457279')
      this.rect(bx-2,y-16,5,2,'#a4c8ba')
    }
    if (g.weather && w.id % 3 !== 0) {
      const umbColors = ['#45486b', '#8a354d', '#2e665e', '#9c6b30', '#3b5878']
      this.umbrella(x, y, dir, umbColors[w.id % umbColors.length])
    }
    // Islak kaldırımda yürüyen yayaların ayak bileğinde sıçrayan su damlacıkları
    if (!this.still && w.moving && (g.weather === 1 || g.traffic.wetness > 0.35) && Math.abs(step) > 0.86) {
      this.rect(x - dir * 4, y - 2, 2, 1, '#cbe3fa88')
      this.rect(x + dir * 5, y - 1, 1, 1, '#cbe3fa66')
    }
  }

  private hint(g: GameEngine, px: number) {
    const b = this.b, helper = g.helper
    if(helper&&helper===g.visitor){
      const x=this.center+round(helper.x*14),y=this.ground-62+(this.still?0:round(Math.sin(this.time*4)))
      b(x-7,y-2,15,13,ink)
      b(x-5,y,4,2,'#8df2c6');b(x+2,y,4,2,'#8df2c6')
      for(let j=0;j<6;j++)b(x-5+j,y+2+j,11-j*2,1,'#8df2c6')
      return
    }
    const event=g.encounter
    if(event){
      const ex=Math.max(9,Math.min(this.canvas.width-10,this.center+round(event.actor.x*14)))
      const ey=this.ground-75+round(Math.sin(this.time*4))
      b(ex-5,ey,11,13,ink);b(ex-4,ey+1,9,11,'#ffb655')
      b(ex-1,ey+2,3,5,ink);b(ex-1,ey+9,3,2,ink)
      return
    }
    const x = this.center + round((helper?.x ?? 0) * 14)
    const marker = g.markerX
    const bob = round(Math.sin(this.time * 4.5) * 1.5)
    if (marker !== null && (!helper || Math.abs(helper.x - marker) > 1.55)) {
      const point = this.center + round(marker * 14)
      for (let k = 0; k < 6; k++) {
        b(point - 5 + k, this.ground - 47 + bob + k, 11 - 2 * k, 1, ink)
        if (k > 0 && k < 5) b(point - 4 + k, this.ground - 47 + bob + k, 9 - 2 * k, 1, '#ffd166')
      }
    }
    if (!helper) return
    const top = this.ground - 56 + bob
    b(x - 8, top, 17, 10, ink)
    b(x - 7, top + 1, 15, 8, '#6bd4b4')
    b(x - 6, top + 1, 13, 1, '#c9f7e8')
    const tail = x + (px < x ? -3 : 3)
    b(tail - 2, top + 9, 4, 3, ink)
    b(tail - 1, top + 9, 2, 2, '#6bd4b4')
    for (let dot = -1; dot <= 1; dot++) b(x + dot * 4 - 1, top + 4, 2, 2, ink)
  }

  private companion(worldX: number, y: number, dt: number,withCart:boolean) {
    const b = this.b
    const separation=withCart?39:16
    if (!Number.isFinite(this.dogX) || Math.abs(this.dogX - worldX) > 100) {
      this.dogX = worldX - this.axis * separation
      this.dogDir=this.axis
      this.dogCycle=0
    }
    const gap = worldX - this.dogX
    if (Math.abs(gap) > separation) this.dogDir = Math.sign(gap)
    const move = Math.max(0, Math.abs(gap) - separation)
    const travel=Math.min(move,dt*105)
    this.dogX += Math.sign(gap) * travel
    this.dogCycle=(this.dogCycle+travel/17)%1
    const x = this.center + round(this.dogX)
    const wag = this.still?0:round(Math.sin(this.time * 9))
    const trotBob = !this.still && travel > 0.05 ? -round(Math.abs(Math.sin(this.dogCycle * Math.PI * 2)) * 1.1) : 0
    this.drawGroundShadow(x, y + 11, 8)
    for(let i=0;i<4;i++){
      const paw=travel>0?pawOffset(this.dogCycle,i):{x:0,lift:0}
      const dx=x+this.dogDir*((i<2?-4:3)+round(paw.x*20))
      const lift=round(paw.lift*22)
      b(dx-1,y+7+trotBob,2,4-lift,i%2?'#73462e':ink)
      b(dx-1,y+10-lift+trotBob,3,1,ink)
    }
    b(x - 7, y + 1 + trotBob, 15, 8, ink)
    b(x - 6, y + 2 + trotBob, 13, 6, '#a6653d')
    b(x - 5, y + 2 + trotBob, 9, 2, '#d48d57')
    b(x - this.dogDir * 8, y + wag + trotBob, 3, 3, '#a6653d')
    b(x + this.dogDir * 5 - 3, y - 4 + trotBob, 8, 8, ink)
    b(x + this.dogDir * 5 - 2, y - 3 + trotBob, 6, 6, '#e09555')
    b(x + this.dogDir * 5, y - 5 + trotBob, 3, 3, '#543528')
    b(x + this.dogDir * 5 + (this.dogDir > 0 ? 2 : 0), y - 2 + trotBob, 1, 1, ink)
    b(x + this.dogDir * 4 - 1, y + 2 + trotBob, 4, 1, '#c94338') // kırmızı tasma
  }

  /** Boğaz suları, yakamoz, dumanlı Şehir Hatları vapuru ve martılar */
  private harbour(w: number, y: number, night: boolean) {
    const b = this.b, t = this.time
    this.waterfront(w, y, night)

    // Çok bantlı koyu Boğaz suyu + Three.js canlı 3B su dalgası kırılma maskesi (spec=0.88)
    b(0, y, w, 160, night ? '#1c344a' : '#2c536d')
    b(0, y, w, 14, night ? '#264259' : '#3a6680')
    this.nRect(0, y, w, 84, 0, 0.52, 0.88)
    // Yakamoz (güneş/ay yansıması)
    for (let j = 0; j < 56; j++) {
      const x = w * 0.54 + Math.sin(j * 3.7 + t * 2.1) * (4 + j * 0.22)
      b(x - j * 0.26, y + j, 5 + round(hash(j + 8) * j * 0.55), 1, j % 3 ? '#ffbc7555' : '#ffe39a88')
    }
    // Hareketli su dalgacıkları ve karşı kıyı ışık şeritleri (2× adımlı hızlı geçiş)
    for (let i = 0; i < w; i += 2) {
      const wx = ((hash(i) * w + t * 3.2 - this.camera * 0.12) % w + w) % w
      b(wx, y + hash(i + 3) * 68, 2 + (i % 10), 1, i % 4 ? '#8ac0d144' : '#ffbb7555')
    }

    // Klasik İstanbul Şehir Hatları Vapuru (kavisli gövde, iki kat, dumanlı çift baca)
    const x = ((w * 0.49 + t * 4.5 - this.camera * 0.18) % (w + 90) + w + 90) % (w + 90) - 45
    // Beyaz köpük izi
    for (let i = 0; i < 6; i++) b(x - 28 - i * 5, y + 18 + (i % 2), 4, 1, '#e8f4fa55')
    b(x - 27, y + 14, 59, 4, ink)
    b(x - 23, y + 18, 50, 3, '#a8423b') // kırmızı su kesimi
    b(x - 21, y + 6, 44, 8, '#f5e8cc')
    b(x - 19, y + 5, 42, 1, '#ffffffaa')
    b(x - 11, y + 1, 26, 5, '#f5e8cc')
    this.nBevel(x - 23, y + 1, 48, 19, 0.38, 0.58)
    // İki sarı-siyah baca + yükselen piksel dumanı
    for (const fx of [-10, -2]) {
      b(x + fx, y - 6, 5, 8, ink)
      b(x + fx + 1, y - 4, 3, 5, '#e09a38')
      b(x + fx + 1, y - 5, 3, 2, ink)
    }
    if (!this.reduced) {
      for (let s = 0; s < 5; s++) {
        const age = (t * 0.8 + s * 0.2) % 1
        b(x - 9 - age * 14, y - 8 - age * 10, 3 + round(age * 4), 2 + round(age * 2), '#dbe2eb33')
      }
    }
    b(x + 9, y - 10, 1, 11, ink)
    b(x + 4, y - 9, 5, 3, '#cf4442')
    for (let i = 0; i < 10; i++) b(x - 18 + i * 4, y + 8, 2, 3, i % 3 ? warm : slate)
    for (let i = 0; i < 16; i++) b(x - 22 + hash(i) * 40, y + 22 + i, 4 + (i % 7), 1, '#ffcb8955')

    // Martılar
    for (let i = 0; i < 8; i++) {
      const a = (w * 0.38 + i * 16 + t * 7.5) % (w + 16) - 8
      const z = y - 42 + Math.sin(i + t * 1.2) * 5 + (i % 3) * 4
      const flap = round(Math.sin(t * 5.2 + i))
      b(a, z, 2, 1, '#fff2d8')
      for (const side of [-1, 1]) b(a + side * 2, z + flap, 2, 1, '#fff2d8')
    }
  }

  /** Zengin gölgeli, 3B far/fren hüzmeli, yağmur silecekli & kar örtülü İstanbul araçları */
  private vehicle(v: Vehicle, center: number, ground: number, night: boolean, wet: boolean, weather = 0, snow = 0) {
    const b = this.b
    const bus = v.type === 'bus' || v.type === 'minibus', van = v.type === 'van', taxi = v.type === 'taxi'
    const l = vehicleHalfWidth(v.length), roof = vehicleRoof[v.type], x = round(center + v.x * 14)
    if (x + l + 44 < 0 || x - l - 44 > this.canvas.width) return
    const braking = v.velocity < (v.cruise || 6) * 0.86 || (v.door && v.velocity < 1)
    const wagon=v.type==='car'&&['#699888','#564d75','#e1d6bd'].includes(v.paint)
    const lampPass=1-Math.abs(((v.x+600)%12)-6)/6

    this.saveTransform(x, ground, v.direction)
    const paint = v.paint, shade = '#120e286e', shine = '#fff5d488'

    // Temas gölgesi & ıslak asfaltta ölçülü, gerçekçi kırıklı boya/far/fren yansıması
    b(-l + 1, -4, l * 2, 6, '#080a16d8')
    b(-l + 6, -2, l * 2 - 12, 4, '#080a1688')
    if (wet) {
      for (let j = 0; j < 6; j++) {
        const drift = round(Math.sin(this.time * 5.2 + j * 1.3) * 1.6)
        b(-l + 8 + drift, 2 + j * 2, l * 2 - 18, 1, paint + '26')
        if (j < 4) b(l - 5 + drift, 2 + j * 2, 6 - j, 1, '#f0d29044')
        if (j < 4) b(-l + drift, 2 + j * 2, braking ? 6 : 4, 1, braking ? '#e0352e5e' : '#b8383436')
      }
    }

    const glass = bus && night ? '#bd7c5a' : night ? '#3c5678' : '#355f7d'
    const rider = (a: number, z: number) => {
      const coat=shopTrim[Math.abs(a)%7]
      b(a, z, 5, 6, ink)
      b(a+1,z-1,3,1,ink)
      b(a + 1, z + 2, 4, 4, night?'#c4865c':'#a97460')
      b(a+4,z+2,1,1,ink)
      b(a+2,z+5,2,2,'#925952')
      b(a - 1, z + 6, 7, 4, coat[0])
      b(a - 2, z + 7, 3, 3, coat[1])
      b(a+2,z+6,3,1,coat[2])
    }

    if (bus || van) {
      const edge = van ? l - 10 : l - 1
      b(-l, -roof + 3, l + edge, roof - 10, ink)
      b(-l + 3, -roof, l + edge - 6, 5, ink)
      b(-l + 2, -roof + 3, l + edge - 5, roof - 12, paint)
      b(-l + 4, -roof + 2, l + edge - 8, 2, cream)
      b(-l + 3, -roof + 4, l + edge - 6, 1, shine)
      this.nBevel(-l + 2, -roof + 2, l + edge - 5, roof - 12, 0.64, 0.72, 0.25)
      if (snow > 0.16) b(-l + 4, -roof - 1, l + edge - 8, snow > 0.5 ? 2 : 1, '#eef5fc')
      b(-l + 2, -roof + 6, l + edge - 5, roof - 23, ink)
      const count = van ? 1 : v.type === 'bus' ? 8 : 6
      const start = van ? edge - 20 : -l + 5
      const pane = Math.floor((edge - start - 3) / count)
      if (van) {
        b(-l + 4, -roof + 6, l + start - 6, roof - 22, paint)
        b(-l + 7, -roof + 9, l + start - 12, roof - 28, shade)
        b(-l + 8, -roof + 10, l + start - 14, roof - 30, paint)
      }
      for (let j = 0; j < count; j++) {
        const a = start + j * pane
        b(a, -roof + 8, pane - 2, roof - 27, glass)
        b(a, -roof + 8, pane - 2, 3, shine)
        this.nRect(a, -roof + 8, pane - 2, roof - 27, 0.15, 0.35, 0.70)
        if (j % 3 !== 1 || j === count - 1) rider(a + 3, -29-(bus&&j%2?2:0))
        b(a,-roof+11,pane-2,2,'#17213455')
        b(a,-roof+14,pane-2,1,'#bce3f044')
        if(bus&&j<count-1){
          b(a+pane-5,-roof+12,1,roof-31,'#c9ab6c')
          b(a+3,-roof+12,1,3,ink);b(a+2,-roof+15,3,1,cream)
        }
        if(j===count-1){
          b(a+8,-24,4,1,'#d18b6a'); b(a+11,-25,1,5,ink)
        }
        for(let n=0;n<4;n++)b(a+pane-5-n,-roof+12+n*2,2,2,'#bbdaef33')
        b(a + 1, -roof + 9, 2, roof - 29, '#b4e4f438')
      }
      if (bus) {
        b(-l+4,-roof+5,l*2-9,1,'#dceaf0')
        b(-l+6,-roof+6,l*2-13,1,'#7b8e9c')
        for(let i=0;i<6;i++)b(-l+16+i*4,-roof-1,2,2,'#566176')
        b(edge-1,-roof+12,5,1,ink);b(edge+2,-roof+12,3,6,ink)
        b(edge+3,-roof+13,1,3,'#9fb9c6')
        b(-l + 14, -roof - 2, 27, 3, ink)
        b(-l + 16, -roof - 2, 23, 1, '#8c9ba8')
        b(edge - 12, -roof + 4, 10, 3, '#ffca66')
        for (const a of [-l + 14, l - 30]) {
          b(a, -roof + 7, 14, roof - 25, ink)
          if (!v.door) for (const k of [2, 8]) b(a + k, -roof + 9, 4, roof - 27, glass)
          else b(a + 1, -roof + 9, 12, 2, gold)
        }
      } else {
        b(-l+6,-roof+10,2,roof-29,shine)
        b(-9,-roof+7,1,roof-24,shade)
        for(let n=0;n<3;n++)b(-l+10,-roof+11+n*3,17,1,'#171e333f')
        for (let j = 0; j < 7; j++) b(edge - 3 + j, -roof + 4 + 2 * j, 4, roof - 18 - 2 * j, ink)
      }
    } else {
      for (let j = 0; j < 8; j++) {
        const a = wagon?-29-Math.floor(j*.65):-18-Math.floor(j*1.8), z = -roof + j * 2
        const span=10+j*2-a
        b(a, z, span, 2, ink)
        if (j > 0) b(a + 2, z, span-4, 2, paint)
        if (j > 1) {
          b(a + 5, z, span-9, 2, glass)
          b(a + 8, z, 3, 2, '#99c4d4')
          b(a + 11, z, 2, 2, '#7398b5')
        }
      }
      this.nBevel(-24, -roof, 42, roof - 16, 0.68, 0.70, 0.52)
      b(-16, -roof + 2, 24, 1, shine)
      if (snow > 0.16) {
        b(-16, -roof - 1, 23, snow > 0.5 ? 2 : 1, '#eef5fc')
        b(16, -19, l - 19, 1, '#e6f0fa')
      }
      // Yağmurda çalışan ön cam sileceği mikro animasyonu!
      if (weather === 1 && !this.still) {
        const wipe = round(Math.sin(this.time * 9 + v.x) * 3)
        b(12 + wipe, -roof + 7, 1, 7, '#192233')
      }
      rider(5, -27)
      b(10,-21,5,1,'#d39774');b(14,-22,1,5,ink)
      if(wagon){
        b(-21,-27,2,10,ink)
        b(-27,-roof-2,31,1,ink)
        b(-25,-roof-1,3,1,slate);b(0,-roof-1,3,1,slate)
      }
      b(-15,-23,4,5,'#1e2c42')
      for(let j=0;j<5;j++)b(9+j*2,-26+j*2,2,2,'#d9f1ff66')
      b(-l+2,-20,9,3,ink);b(-l+3,-19,9,2,paint)
      b(20,-20,l-25,3,ink);b(21,-19,l-25,2,paint)
      b(21,-19,l-27,1,shine)
      b(-5, -roof + 3, 3, 13, ink)
      b(-15, -roof + 4, 24, 1, '#8faabd')
      b(16, -20, 7, 4, ink)
      b(17, -20, 5, 2, paint)
      if (taxi) {
        b(-10, -roof - 4, 14, 5, ink)
        b(-8, -roof - 3, 10, 3, '#ffe794')
        for (let j = 0; j < 3; j++) b(-7 + j * 3, -roof - 2, 1, 2, ink)
      }
    }

    b(-l, -18, l * 2 - 2, 13, ink)
    b(-l + 2, -17, l * 2 - 3, 10, paint)
    b(-l + 2, -17, l * 2 - 5, 1, shine)
    b(-l + 1, -10, l * 2 - 3, 3, shade)
    b(-l + 2, -7, l * 2 - 4, 1, '#8b8a9e')
    this.nBevel(-l + 1, -18, l * 2 - 3, 12, 0.66, 0.74, 0.28)
    b(-l+3,-16,l*2-7,2,'#fff7de26')
    b(-l+2,-11,l*2-4,1,'#130f2538')
    b(-l+2,-8,l*2-6,1,'#13192f95')
    if(!this.reduced){
      const glint=round((lampPass*2-1)*(l-12))
      for(let j=0;j<3;j++)b(glint-j*2,-16+j*2,7,2,night?'#ffd69d38':'#e1f2ff26')
    }
    if (bus) {
      b(-l + 30, -15, l * 2 - 61, 3, cream)
      for (const a of [-l + 14, l - 30]) {
        b(a, -18, 14, 13, ink)
        if (!v.door) for (const k of [2, 8]) b(a + k, -18, 4, 9, glass)
        else for (let i = 0; i < 3; i++) b(a + 1, -7 - i * 3, 12, 1, i ? slate : gold)
      }
    } else {
      b(-4, -16, 1, 10, shade)
      b(15,-17,1,8,shade);b(-20,-16,1,7,shade)
      b(-18,-9,33,1,'#d4e1f346')
      if(van)b(-10,-17,1,9,shade)
      for (const a of [-19, -1]) b(a, -15, 5, 2, ink)
      if (taxi) for (let k = -18; k < 17; k += 4) b(k, -13, 2, 2, ink)
    }

    for(const side of [-1,1]){
      b(side*(l-8),-10,3,1,'#ffac4e')
      if(bus||van)b(side*(l-7),-roof+3,3,1,night?'#ffce62':'#d5903f')
    }
    // Gerçekçi far merceği, fren lambası, plaka ve krom tampon detayı
    b(l - 6, -15, 6, 4, '#242938')
    b(l - 5, -14, 5, 2, '#f2e0ad')
    b(l - 3, -14, 3, 1, '#fff6d8')
    b(-l, -16, 5, braking ? 5 : 4, '#241822')
    b(-l, -15, braking ? 4 : 3, braking ? 4 : 3, braking ? '#e6332c' : '#b83533')
    b(-l, -14, braking ? 3 : 2, 2, braking ? '#ff9d78' : '#e06c58')
    b(-l, -8, 6, 2, '#7d8a99')
    b(l - 6, -8, 6, 2, '#7d8a99')
    b(l - 5, -10, 4, 2, '#dce4ed')
    b(l - 5, -10, 1, 2, '#285ca8')
    if(bus&&v.velocity<.3&&Math.floor(this.time*2.5)%2){
      b(-l,-13,5,3,'#ffb442');b(l-5,-13,5,3,'#ffb442')
    }

    // Dönen tekerlekler ve çift aks ıslak yol su spreyi
    for (const side of [-1, 1]) {
      const axle = side * (l - (bus ? 30 : 13))
      b(axle - 9, -11, 18, 6, shade)
      b(axle - 6, -15, 12, 2, shade)
      b(axle - 4, -16, 8, 1, shine)
      b(axle - 8, -11, 16, 8, ink)
      b(axle - 6, -14, 12, 13, ink)
      b(axle - 4, -15, 8, 15, ink)
      b(axle - 5, -10, 10, 6, '#69758a')
      b(axle - 3, -12, 6, 10, '#69758a')
      b(axle - 3, -10, 6, 6, slate)
      b(axle-3,-12,6,1,'#c9d5df')
      b(axle-5,-10,1,5,'#a3b6c8')
      for(let spoke=0;spoke<5;spoke++){
        const angle=-v.distance/.5+spoke*Math.PI*.4
        b(axle-1+Math.sin(angle)*3,-8+Math.cos(angle)*3,2,2,v.velocity>9?'#8593a8':'#c6ced6')
      }
      b(axle - 1, -8, 2, 2, cream)
      this.nCylinder(axle - 6, -13, 12, 12, 0.38)
      if (wet && v.velocity > 2) {
        for (let s = 0; s < 4; s++) {
          b(axle - 9 - s * 3, -3 - ((s + round(this.time * 20)) % 4), 2, 1, s < 2 ? '#c7e0f555' : '#96bad833')
        }
      }
    }

    // Gerçekçi, abartısız far & fren ışığı: yapay parlak üçgen yerine ıslak asfalta oturan ince kırıklı yol parıltısı!
    if (night || wet) {
      this.glow(l + 1, -13, 10, '#f2d088', night ? 0.16 : 0.09)
      this.glow(-l - 1, -13, braking ? 10 : 7, '#d9362e', braking ? 0.22 : 0.11)
      for (let j = 0; j < 6; j++) {
        const reach = l + 3 + j * 5
        const fade = night ? (wet ? 0.22 : 0.14) : 0.08
        const aHex = Math.round(Math.max(6, fade * (1 - j / 6.8) * 255)).toString(16).padStart(2, '0')
        b(reach, -2 + (j % 2), 4 + (j % 2), 1, '#f0d8a0' + aHex)
        if (wet && j < 4) b(reach + 2, 1 + j, 3, 1, '#e8ca8a' + Math.round(Math.max(4, fade * 0.65 * (1 - j / 5) * 255)).toString(16).padStart(2, '0'))
      }
    }
    this.restoreTransform()

    if(bus){
      const ledX=x+v.direction*2,ledY=ground-roof+6
      b(ledX-17,ledY,35,10,'#0e1420')
      b(ledX-16,ledY,33,1,'#69717a')
      microPixelText(this.c,v.type==='minibus'?'ÇARŞI':v.direction<0?'İSKELE':'YOKUŞ',ledX,ledY+3,'#ffd475')
    }
    if (night || wet) {
      const headWorldX = x + v.direction * (l + 2)
      const tailWorldX = x - v.direction * (l + 1)
      this.pushLight3D(headWorldX, ground - 11, 0.08, night ? 56 : 34, 0.72, 0.64, 0.46, v.direction)
      this.pushLight3D(
        tailWorldX,
        ground - 13,
        0.07,
        braking ? 28 : 16,
        braking ? 0.72 : 0.42,
        braking ? 0.15 : 0.09,
        0.08,
        0
      )
    }
  }

  /** Zengin tekir kürk desenli, canlı piksel kedi */
  private cat(g: GameEngine, center: number, y: number, bowlSide=0) {
    const b = this.b, c = this.c
    const coats: [string, string, string, string][] = [
      ['#cc7b42', '#633522', '#f7dfc0', '#a8d95b'], // 0 Tekir turuncu
      ['#26293b', '#141524', '#f2f0eb', '#ffd466'], // 1 Smokin siyah-beyaz
      ['#ebe3d5', '#b86238', '#332c38', '#8ad96c'], // 2 Sarman / üç renkli
      ['#6e7787', '#3f4654', '#dce2eb', '#ffd066'], // 3 Duman gri
      ['#d69e63', '#8c5a32', '#fff2db', '#9cd459'], // 4 Bal sarısı
      ['#2f2730', '#18141c', '#d9a45b', '#f2c85b']  // 5 Kara kedi
    ]
    g.street.cats.forEach((cat, idx) => {
      if(bowlSide&&idx!==3)return
      const [fur, stripe, belly, eyeCol] = coats[idx % coats.length]
      const x = bowlSide?center:center + round(cat.x * 14)
      if (x < -22 || x > this.canvas.width + 22) return
      const curled = !bowlSide&&(cat.activity === 'sığınıyor' || (g.p.streetSleep && Math.abs(cat.x - g.p.x) < 3.2))
      const air=bowlSide?0:round(cat.lift*14)
      const tuck=air?2:!bowlSide&&(cat.activity==='çömeliyor'||cat.activity==='iniyor')?1:0
      this.drawGroundShadow(x, y, Math.max(4, 6.5 - air * 0.4))
      this.saveTransform(x, y-air+(air?0:tuck), bowlSide||cat.dir)
      this.nCylinder(-6, -10, 12, 9, 0.20, 0.35)
      if (curled) {
        // Yağmurda saçak altına veya uyuyan oyuncunun kartonuna kıvrılmış kedi topağı!
        b(-7, -7, 14, 7, ink)
        b(-6, -6, 12, 5, fur)
        b(-4, -6, 2, 3, stripe)
        b(0, -6, 2, 3, stripe)
        b(2, -9, 6, 5, ink)
        b(3, -8, 4, 3, fur)
        b(3, -10, 2, 2, stripe)
        b(6, -10, 2, 2, stripe)
        b(5, -7, 2, 1, ink) // kapalı uyuyan gözler
        b(-5, -2, 10, 1, belly)
      } else {
        const groom = !bowlSide&&cat.activity === 'temizleniyor', stretch = !bowlSide&&cat.activity === 'geriniyor'
        const nod = bowlSide?3+round(Math.sin(this.time*4)):groom ? round(1 + Math.sin(g.street.time * 6)) : stretch ? 2 : 0
        b(-7, -9, 13, 6, ink)
        b(-6, -8, 11, 5, fur)
        b(-4, -8, 2, 3, stripe)
        b(0, -8, 2, 3, stripe)
        b(-5, -4, 9, 1, belly)
        b(3, -13 + nod, 7, 7, ink)
        b(4, -12 + nod, 5, 5, fur)
        b(6, -10 + nod, 3, 2, belly)
        for (const i of [4, 7]) b(i, -15 + nod, 2, 2, stripe)
        b(7, -11 + nod, 1, 1, eyeCol)
        const tw = round(Math.sin(g.street.time * 4.2 + idx))
        b(-8, -13 + tw, 2, 6, ink)
        b(-8, -12 + tw, 1, 5, fur)
        b(-9, -14 + tw, 2, 2, stripe)
        for (let i = 0; i < 4; i++) {
          const step = !bowlSide&&cat.activity === 'yürüyor' ? pawOffset(cat.phase, i) : { x: 0, lift: 0 }
          const paw = groom && i === 3
          const lx = (i < 2 ? -5 : 2) + round(step.x * 14) + (stretch && i > 1 ? 3 : 0)
          const lh = paw ? 2 : Math.max(1, 4 - tuck - round(step.lift * 14))
          b(lx, paw ? -6 : -4, 2, lh, fur)
          b(lx, paw ? -5 : -4 + lh - 1, 2, 1, belly)
        }
      }
      this.restoreTransform()
    })
  }

  /** Kaldırım köşesinde karton/uyku tulumu serip uyuyan oyuncu (zemin hizalı gölge, nefes alma, titreme & Z z) */
  private drawSleepingPlayer(px: number, y: number, g: GameEngine, onBench = false) {
    const b = this.b, p = g.p
    const hasSleepBag = p.bag[24] > 0
    const hasTarp = p.bag[21] > 0
    const soggy = !hasSleepBag && p.cardboardWet >= 55
    const freezing = p.stats[3]<28&&!g.nearLitFire&&!hasSleepBag
    // Gerçekçi aralıklı üşüme ürpertisi + sakin uyku nefesi (göğüs 1px inip kalkar!)
    const shiverWave = !this.still && freezing && Math.sin(this.time * 2.2) > 0.2 ? Math.sin(this.time * 30) * 0.85 : 0
    const shiver = round(shiverWave)
    const breathY = !this.still && Math.sin(this.time * 2.1) > 0.35 ? -1 : 0
    const sleepStrip = this.sprites.player.sleep_cardboard
    const matY = onBench ? y - 6 : y + 1
    if (sleepStrip.ready) {
      if (!onBench) this.drawGroundShadow(px, matY, 22, g.nearLitFire ? 0.5 : 0)
      else b(px - 17, matY, 34, 2, '#14152888')
      const covered = hasSleepBag || p.blanket || p.cardboardCover
      const frame=sleepFrame(p.stats[3],covered)
      this.sprites.drawStripFrame(this.c, sleepStrip, frame, px + shiver, matY + breathY, this.axis)
      this.nBevel(px - 20, matY - 14 + breathY, 40, 14, hasSleepBag || hasTarp ? 0.56 : soggy ? 0.48 : 0.24, 0.58, 0.46)
      // Yavaş uyku nefesi göğüs kabarma vurgusu + ateş başında sıcak ışık kenarı
      if (!this.still && Math.sin(this.time * 2.1) > 0.25) {
        b(px - 6 + shiver, matY - 12 + breathY, 11, 1, g.nearLitFire ? '#ffbe6b55' : '#e6eef833')
      }
      if (hasTarp) {
        b(px - 15 + shiver, matY - 14 + breathY, 24, 2, '#3d8ec4bb')
        b(px - 14 + shiver, matY - 14 + breathY, 22, 1, '#78c9f5aa')
      }
    } else {
      // Yedek prosedürel uyku çizimi
      b(px - 21, y - 1, 42, 3, freezing ? '#8ad8ff44' : '#ffd26b38')
      b(px - 19, y - 3, 38, 4, ink)
      b(px - 18, y - 2, 36, 2, soggy ? '#594230' : '#a8764a')
      b(px - 17, y - 2, 34, 1, soggy ? '#755942' : '#dbab79')
      this.nBevel(px - 16, y - 12, 34, 11, hasSleepBag || hasTarp ? 0.56 : soggy ? 0.50 : 0.24, 0.62, 0.48)
      b(px - 16, y - 9, 8, 7, ink)
      b(px - 15, y - 8, 6, 5, '#8a4c40')
      b(px - 15, y - 8, 6, 2, '#bd7254')
      b(px - 13 + shiver, y - 13, 10, 9, ink)
      b(px - 12 + shiver, y - 12, 8, 7, '#f0a675')
      b(px - 13 + shiver, y - 13, 5, 9, '#d94538')
      b(px - 12 + shiver, y - 12, 3, 7, '#ff8552')
      b(px - 7 + shiver, y - 9, 2, 1, ink)
      if (hasSleepBag) {
        b(px - 5 + shiver, y - 12, 23, 10, ink)
        b(px - 4 + shiver, y - 11, 21, 8, '#2c755d')
        b(px - 4 + shiver, y - 11, 21, 2, '#54bd97')
        b(px - 4 + shiver, y - 7, 21, 1, gold)
      } else if (p.cardboardCover) {
        const col = p.blanket ? '#4e788c' : soggy ? '#634835' : '#c79663'
        const hi = p.blanket ? '#7eb2c7' : soggy ? '#806149' : '#f2ca94'
        const stripe = p.blanket ? '#2b4757' : soggy ? '#3b291e' : '#8a5f38'
        b(px - 5 + shiver, y - 12, 22, 10, ink)
        b(px - 4 + shiver, y - 11, 20, 8, col)
        b(px - 4 + shiver, y - 11, 20, 2, hi)
        for (let k = 0; k < 4; k++) b(px - 1 + k * 5 + shiver, y - 10, 1, 6, stripe)
        if (hasTarp) {
          b(px - 5 + shiver, y - 13, 22, 2, '#3d8ec4')
          b(px - 4 + shiver, y - 13, 20, 1, '#78c9f5')
        }
      } else {
        b(px - 5 + shiver, y - 11, 18, 9, ink)
        b(px - 4 + shiver, y - 10, 16, 7, '#2e8f94')
        b(px - 4 + shiver, y - 10, 16, 2, '#5ec9cc')
      }
      b(px + 13, y - 7, 5, 5, ink)
      b(px + 14, y - 6, 3, 3, '#8c5240')
    }
    // Koyu dış hatlı 'Z z' uyku harfleri (bankta veya kartonda her zaman canlı yükselir!)
    for (const [off, sc] of [[0, 1], [0.5, 0]] as const) {
      const zAge = this.still ? (sc ? 0.35 : 0.78) : (this.time * 0.65 + off) % 1
      const zx = px + this.axis*10 + (this.still ? (sc ? 0 : 7) : round(Math.sin(zAge * 5 + off * 4) * 3))
      const zy = matY - 19 - round(zAge * 14)
      if (sc) {
        b(zx - 1, zy - 1, 6, 6, ink)
        b(zx, zy, 4, 1, freezing ? '#9cd9ff' : '#ffe89c')
        b(zx + 2, zy + 1, 1, 1, freezing ? '#9cd9ff' : '#ffe89c')
        b(zx + 1, zy + 2, 1, 1, freezing ? '#9cd9ff' : '#ffe89c')
        b(zx, zy + 3, 4, 1, freezing ? '#9cd9ff' : '#ffe89c')
      } else {
        b(zx - 1, zy - 1, 5, 5, ink)
        b(zx, zy, 3, 1, '#9cf0d6')
        b(zx + 1, zy + 1, 1, 1, '#9cf0d6')
        b(zx, zy + 2, 3, 1, '#9cf0d6')
      }
    }
  }

  /** Hurdacı Çekçek Arabası (oyuncu satın aldığında arkasında hurda yüklü el arabası sürer!) */
  private drawPullCart(px: number, y: number, dir: number, loaded: boolean) {
    const b = this.b
    const cx = px - dir * 18
    // Çekme kolu
    b(dir > 0 ? cx + 7 : px + 2, y - 13, Math.abs(px - cx) - 7, 2, ink)
    b(dir > 0 ? cx + 7 : px + 2, y - 13, Math.abs(px - cx) - 7, 1, '#9eb0c2')
    // Sepet gövdesi
    b(cx - 9, y - 16, 18, 12, ink)
    b(cx - 8, y - 15, 16, 10, '#364d63')
    b(cx - 8, y - 15, 16, 2, '#5c7c99')
    this.nBevel(cx - 9, y - (loaded ? 21 : 16), 18, loaded ? 17 : 12, 0.45, 0.65)
    // İçindeki karton & hurda yığını
    b(cx - 7, y - (loaded ? 21 : 18), 7, loaded ? 6 : 3, '#c79663')
    b(cx - 6, y - (loaded ? 21 : 18), 5, 1, '#f2ca94')
    b(cx + 1, y - (loaded ? 20 : 17), 6, loaded ? 5 : 2, '#79a89a')
    // İki tekerlek
    for (const wx of [cx - 5, cx + 4]) {
      b(wx - 2, y - 5, 5, 5, ink)
      b(wx - 1, y - 4, 3, 3, '#8c99ad')
      b(wx, y - 3, 1, 1, gold)
      const angle=(cx-this.center)*.4
      b(wx+round(Math.cos(angle)),y-3+round(Math.sin(angle)),1,1,cream)
    }
  }

  /** Devriye gezen Zabıta / Gece Bekçisi (üniforma, şapka, Three.js 3B gece el feneri hüzmesi!) */
  private drawOfficer(off: GameEngine['ecosystem']['officers'][number], center: number, y: number, g: GameEngine, night: boolean) {
    const b = this.b, c = this.c
    const x = center + round(off.x * 14)
    if (x < -42 || x > this.canvas.width + 42) return
    this.drawCastShadow(x, y, 16, 35, center, g, night, false)
    const step = off.state === 'warn' ? 0 : Math.sin(off.phase)
    this.saveTransform(x, y, off.dir)
    if (off.flashlight) {
      for (let k = 0; k < 14; k++) {
        const len = 8 + k * 3
        const spread = 2 + k * 0.9
        const alpha = (1 - k / 14) * 0.11
        c.fillStyle = `rgba(255,246,204,${alpha.toFixed(3)})`
        c.fillRect(len, round(-18 - spread * 0.45), 4, round(spread * 2))
      }
    }
    this.drawGroundShadow(0, 0, 7.5 + Math.abs(step) * 1.2)
    // Bacaklar & siyah botlar
    for (const s of [-1, 1]) {
      const dx = round(s * (2 + step * 3.5))
      const lift=off.state==='warn'?0:round(heelLift(off.phase,s)*2)
      b(dx - 2, -11, 5, 10-lift, ink)
      b(dx - 1, -10, 3, 7-lift, '#1d2740')
      b(dx - 2, -3-lift, 6, 3, '#111420')
    }
    // Koyu lacivert üniforma + fosforlu turkuaz şerit + 3B silindirik normal
    b(-6, -26, 13, 16, ink)
    b(-5, -25, 11, 14, '#1f2e4f')
    b(-5, -20, 11, 2, '#6ae3d0')
    b(3, -23, 2, 2, gold)
    this.nCylinder(-6, -26, 13, 16, 0.38, 0.25)
    // Baş + beyaz tepeli zabıta şapkası + altın kokart
    b(-5, -35, 10, 10, ink)
    b(-4, -34, 8, 8, '#e8a278')
    b(2, -31, 1, 2, ink)
    b(-6, -38, 12, 4, ink)
    b(-5, -38, 10, 2, '#eef4fc')
    b(-5, -36, 10, 1, '#1c2a4a')
    b(0, -37, 2, 2, gold)
    b(-5, -35, 13, 2, ink)
    this.nCylinder(-5, -38, 11, 13, 0.34, 0.42)
    // El feneri tutan kol
    b(2, -21, 7, 4, ink)
    b(3, -20, 5, 2, '#1f2e4f')
    b(7, -20, 3, 2, off.flashlight ? '#fff6c4' : '#4a5a70')
    if (off.state === 'warn') {
      b(8, -32, 3, 1, '#ffcf66')
      b(10, -34, 3, 1, '#ffcf66')
      b(10, -30, 3, 1, '#ffcf66')
    }
    this.restoreTransform()
    if (off.flashlight) {
      this.pushLight3D(x + off.dir * 9, y - 19, 0.11, 82, 1.0, 0.94, 0.72, off.dir)
    }
  }

  /** Karanlıkta yaklaşan Yankesici / Hırsız (kapüşonlu silüet + tehlike ! uyarısı) */
  private drawThief(th: GameEngine['ecosystem']['thief'], center: number, y: number) {
    if (!th.active) return
    const b = this.b
    const x = center + round(th.x * 14)
    if (x < -28 || x > this.canvas.width + 28) return
    const step = th.state === 'lurk' ? 0 : Math.sin(th.phase)
    this.saveTransform(x, y, th.dir)
    this.drawGroundShadow(0, 0, 7 + Math.abs(step) * 1.2)
    this.nCylinder(-6, -34, 12, 26, 0.24, 0.25)
    for (const s of [-1, 1]) {
      const dx = round(s * (2 + step * 4))
      const lift=th.state==='lurk'?0:round(heelLift(th.phase,s)*3)
      b(dx - 2, -10, 4, 9-lift, ink)
      b(dx - 1, -9, 2, 7-lift, '#222436')
      b(dx-2,-2-lift,5,2,ink)
    }
    // Eğik koyu kapüşonlu ceket + belirgin koyu kırmızı yaka şeridi
    b(-6, -24, 13, 15, ink)
    b(-5, -23, 11, 13, '#2b2838')
    b(-5, -23, 3, 11, '#181624')
    b(-4, -23, 9, 2, '#b33645')
    // Kapüşon & yüz maskesi/atkı
    b(-5, -34, 11, 11, ink)
    b(-4, -33, 9, 9, '#2b2838')
    b(-4, -33, 2, 8, '#8f2936')
    b(1, -31, 4, 4, '#c78c68')
    b(3, -30, 1, 1, ink)
    b(0, -28, 5, 3, '#171521') // ağız üstü siyah boyunluk
    // Kırmızı-altın tehlike '!' uyarısı
    if (th.state === 'stalk' && th.alert > 0.25) {
      const pulse = Math.sin(this.time * 12) > 0
      b(-2, -46, 5, 10, ink)
      b(-1, -45, 3, 5, pulse ? '#ff6454' : '#ffbd4a')
      b(-1, -39, 3, 2, pulse ? '#ff6454' : '#ffbd4a')
    }
    this.restoreTransform()
  }

  /** Soğuk havada (<= 4°C) ağızdan yükselen piksel nefes buharı */
  private drawBreath(x: number, y: number, dir: number, phaseOffset: number) {
    if(this.still)return
    const cycle = (this.time * 0.45 + phaseOffset) % 1
    if (cycle > 0.42) return
    const t = cycle / 0.42
    const bx = round(x + dir * (6 + t * 8))
    const by = round(y - 29 - t * 6)
    const size = t < 0.5 ? 2 : 3
    this.rect(bx, by, size, 2, t < 0.6 ? '#eef6ff66' : '#eef6ff2e')
  }

  /** Dünya içi diegetik sokak efektleri: madeni para arkı, araç su sıçratması, çöp parçaları, konuşma balonları ve nesne ipucu */
  private drawStreetEvents(g: GameEngine, center: number, y: number) {
    const b = this.b, c = this.c, eco = g.ecosystem
    // 1. Karda birikmiş ayak izleri
    if (eco.snowDepth >= 0.14) {
      for (const fp of eco.footprints) {
        const fx = center + round(fp.x * 14)
        if (fx < -4 || fx > this.canvas.width + 4) continue
        const alpha = Math.max(0.15, 1 - fp.age / fp.maxAge) * 0.55
        c.fillStyle = `rgba(38,52,78,${alpha.toFixed(2)})`
        c.fillRect(fx - 2, round(y + fp.yOff), 4, 2)
      }
    }
    // 2. Araç su sıçrama yayları
    for (const sp of eco.splashes) {
      const sx = center + round(sp.x * 14)
      const t = sp.age / sp.maxAge
      for (let k = 0; k < 7; k++) {
        const arcX = sx + sp.dir * round((k - 3) * 4 + t * 14)
        const arcY = y + 18 - round(Math.sin(Math.min(1, t * 1.25) * Math.PI) * (10 + (k % 3) * 6) * sp.intensity)
        b(arcX, arcY, 2, 2, k % 2 ? '#d6ecffaa' : '#96c2e699')
      }
    }
    // 3. Çöp karıştırma parçacıkları
    for (const sc of eco.scraps) {
      const sx = center + round(sc.x * 14)
      const sy = y - 13 - round((sc.vy+4.75*sc.age)*sc.age*18)
      const edge=Math.sin(sc.age*16+sc.vx)>0
      b(sx, sy, edge?3:1, edge?1:3, sc.color)
    }
    // 4. Hayırsever yayadan kupaya uçan altın madeni para arkı!
    for (const coin of eco.coinArcs) {
      const t = Math.min(1, coin.age / coin.duration)
      const cx = center + round((coin.fromX + (coin.toX - coin.fromX) * t) * 14)
      const cy = y - 12 - round(Math.sin(t * Math.PI) * 18)
      b(cx - 1, cy - 1, 4, 4, ink)
      b(cx, cy, 2, 2, '#ffe073')
      b(cx, cy, 1, 1, '#ffffff')
    }
    // 5. Canlı sokak konuşma balonları — üst üste binmez ve dükkân tabelalarını (y-64..y-48) asla örtmez!
    const activePromptX = g.state === 'PLAYING' && !g.p.streetSleep && !g.p.begging
      ? (g.site === 'door' ? center + round(g.zone * 12 * 14) : g.site === 'fire' ? center + round((g.zone * 12 + 2.6) * 14) : g.site === 'cart' ? center + g.zone * 168 - 26 : -9999)
      : -9999
    const placedBubbles: Array<[number, number]> = []
    for (let bi = eco.bubbles.length - 1; bi >= 0; bi--) {
      const bub = eco.bubbles[bi]
      const bx = center + round(bub.x * 14)
      if (bx < 14 || bx > this.canvas.width - 14) continue
      const rise = round((bub.age / bub.maxAge) * 2)
      const textW = measureMicroText(bub.text)
      const bw = Math.min(138, textW + 8)
      const left = Math.max(2, Math.min(this.canvas.width - bw - 2, bx - round(bw / 2)))
      const right = left + bw
      if (placedBubbles.some(([pl, pr]) => left < pr + 8 && right > pl - 8)) continue
      placedBubbles.push([left, right])
      const hitsPrompt = Math.abs(bx - activePromptX) < bw * 0.55 + 22
      // Normalde tabelanın hemen altında (y-43), aktif etkileşim etiketiyle çakışırsa tabelanın temiz üstünde (y-77)!
      const by = y - (hitsPrompt ? 77 : 43) - rise
      const mid = left + round(bw / 2)
      const border = bub.tone === 'warn' ? '#e87362' : bub.tone === 'warm' ? '#d4a253' : bub.tone === 'cold' ? '#7bbbd9' : '#6f82a3'
      const textCol = bub.tone === 'warn' ? '#ffb8ab' : bub.tone === 'warm' ? '#f5dca4' : bub.tone === 'cold' ? '#cce8f7' : '#f0e6d2'
      b(left - 1, by - 1, bw + 2, 13, '#090b14')
      b(left, by, bw, 11, '#121723')
      b(left, by, bw, 1, border)
      b(left, by + 10, bw, 1, '#263047')
      this.nRect(left - 1, by - 1, bw + 2, 14, 0, 0, 0.012)
      // Konuşma balonu piksel kuyruğu
      b(mid - 2, by + 11, 5, 2, '#090b14')
      b(mid - 1, by + 11, 3, 1, '#121723')
      microPixelText(c, bub.text, mid, by + 3, textCol)
    }
    // 6. Nesne üstü keskin piksel etkileşim ipucu ([F] ÇÖP / [T] ISIN / [E] GİR — tabelaları asla örtmez!)
    if (g.state === 'PLAYING' && !g.p.streetSleep && !g.p.begging) {
      const bob = round(Math.sin(this.time * 4.5) * 1.4)
      let prompt = ''
      let px = 0
      let by = y - (g.p.umbrella && g.weather ? 58 : 44) + bob
      const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
      if ((g.site === 'bin' || (g.site === 'bus' && isStop(g.zone))) && !g.p.searched[g.zone]) { prompt = touch ? 'ÇÖP' : 'E / F · ÇÖP'; px = center + round(g.binPosition * 14) }
      else if (g.site === 'pier' || g.site === 'store') { prompt = g.site === 'pier' ? (touch ? 'BALIK' : 'E · BALIK') : (touch ? 'DÜKKÂN' : 'E · DÜKKÂN'); px = center + g.zone * 168 + 82; by = y - 76 + bob }
      else if (g.site === 'fire' && !g.warmTimer) { prompt = g.ecosystem.getFuel(g.zone) < 65 && (g.p.bag[23] || g.p.bag[6] || g.p.bag[19] || g.p.bag[4]) ? (touch ? 'BESLE' : 'T · BESLE') : (touch ? 'ISIN' : 'T · ISIN'); px = center + round((g.zone * 12 + 2.6) * 14) }
      else if (g.site === 'bench') { prompt = touch ? 'BANK' : 'E · BANK / G · YAT'; px = center + g.zone * 168 + 42 }
      else if (g.site === 'door') {
        const laleMeeting = g.floristHere && (!g.p.catDecision || g.breakfastReady) && g.destination !== g.building
        prompt = g.p.homeZone === g.zone && g.destination !== g.building ? (touch ? 'EVİM' : 'E · EVİM') : laleMeeting ? (touch ? 'LALE / GİR' : 'E · LALE / GİR') : (touch ? 'GİR' : 'E · GİR')
        px = center + round((g.zone * 12) * 14)
        by = y - (g.p.umbrella && g.weather ? 78 : 44) + bob
      }
      else if (g.site === 'cart') { prompt = touch ? 'TEZGÂH' : 'E · TEZGÂH'; px = center + g.zone * 168 - 26 }
      if (prompt) {
        const bw = measureMicroText(prompt) + 10
        const left = px - round(bw / 2)
        b(left - 1, by - 1, bw + 2, 13, '#090b14')
        b(left, by, bw, 11, '#141926')
        b(left, by, bw, 1, '#d9aa59')
        b(left, by + 10, bw, 1, '#6e4c21')
        b(left, by, 1, 1, '#f7e5b8')
        b(left + bw - 1, by, 1, 1, '#f7e5b8')
        this.nRect(left - 1, by - 1, bw + 2, 13, 0, 0, 0.012)
        microPixelText(c, prompt, px, by + 3, '#f2e4c4')
      }
    }
  }

  /**
   * Gerçek zamanlı ıslak kaldırım ve asfalt yansıması:
   * Tek geçişli, düşük maliyetli piksel dalgalı zemin yansıması (Düşük kalitede otomatik atlanır).
   */
  private drawWetReflections(_w: number, _y: number, _h: number, _wet: boolean) {
    // Dalgalanma yapan çok satırlı zemin yansıması kaldırıldı: temiz, sabit ve düşük maliyetli saf piksel sokak!
  }

  private drawSky(w: number, h: number, y: number, palette: readonly [string, string, string]) {
    if (this.canCache) {
      const key = `${y}|${palette[0]}|${palette[1]}|${palette[2]}`
      if (!this.skyCache || this.skyCache.key !== key) {
        const sc = document.createElement('canvas')
        sc.width = 1
        sc.height = Math.max(1, y)
        const sctx = sc.getContext('2d', { alpha: false })!
        const grad = sctx.createLinearGradient(0, 0, 0, sc.height)
        grad.addColorStop(0, palette[0])
        grad.addColorStop(0.56, palette[1])
        grad.addColorStop(1, palette[2])
        sctx.fillStyle = grad
        sctx.fillRect(0, 0, 1, sc.height)
        this.skyCache = { key, canvas: sc }
      }
      this.c.drawImage(this.skyCache.canvas, 0, 0, w, Math.max(1, y))
      return
    }
    const sky = this.c.createLinearGradient(0, 0, 0, y)
    sky.addColorStop(0, palette[0])
    sky.addColorStop(0.56, palette[1])
    sky.addColorStop(1, palette[2])
    this.c.fillStyle = sky
    this.c.fillRect(0, 0, w, h)
  }

  private drawCelestial(sun: number, sunY: number, radius: number, night: boolean) {
    if (this.canCache) {
      const key = `${night ? 1 : 0}|${radius}`
      let sprite = this.celestialCache.get(key)
      if (!sprite) {
        const pad = radius + 2
        sprite = document.createElement('canvas')
        sprite.width = sprite.height = pad * 2
        const sc = sprite.getContext('2d')!
        const prevC = this.c
        this.c = sc
        for (let j = -radius; j <= radius; j++) {
          const r = round(Math.sqrt(radius * radius - j * j))
          this.b(pad - r, pad + j, r * 2, 1, night ? '#cfdced' : '#f7dfa8')
          if (night && r > 2) this.b(pad - r, pad + j, Math.max(1, round(r * 0.7)), 1, '#e8f1fc')
        }
        if (night && radius >= 10) {
          this.b(pad - 3, pad - 3, 4, 3, '#b2c2d9')
          this.b(pad + 2, pad + 1, 4, 4, '#a6b7d0')
          this.b(pad - 5, pad + 3, 3, 2, '#b2c2d9')
          this.b(pad + 4, pad - 4, 2, 2, '#b2c2d9')
        }
        this.c = prevC
        this.celestialCache.set(key, sprite)
      }
      const pad = radius + 2
      this.c.drawImage(sprite, round(sun - pad), round(sunY - pad))
      return
    }
    for (let j = -radius; j <= radius; j++) {
      const r = round(Math.sqrt(radius * radius - j * j))
      this.b(sun - r, sunY + j, r * 2, 1, night ? '#cfdced' : '#f7dfa8')
    }
  }

  private drawDistrictLandmark(x: number, y: number, i: number, night: boolean) {
    const b = this.b, c = this.c
    const dist = Math.floor(i / 5)
    const sx = x - 82
    // Semt sınırı giriş tabelası (her 5 blokta bir semt değişimi net olarak hissedilir!)
    if (i % 5 === 0) {
      const names = ['İSKELE', 'ÇARŞI', 'HANLAR', 'ATÖLYELER', 'PARKLAR', 'SAHİL']
      const tones = ['#195a66', '#8a342c', '#5b4338', '#424c5c', '#295e42', '#1e5b78']
      const trims = ['#6dd4c9', '#f2b857', '#d9a468', '#eb9c44', '#86d99c', '#82d8f0']
      const title = names[dist] ?? 'SEMT'
      const plateW = Math.max(38, title.length * 4 + 12)
      const px = round(sx - plateW / 2)
      // Dökme demir direk + pirinç tepe topuzu
      b(sx - 2, y - 60, 4, 62, ink)
      b(sx - 1, y - 59, 2, 60, '#5a505c')
      b(sx - 1, y - 59, 1, 60, '#8d808f')
      b(sx - 2, y - 62, 4, 2, gold)
      // Semt tabelası
      b(px - 1, y - 57, plateW + 2, 13, ink)
      b(px, y - 56, plateW, 11, tones[dist] ?? '#2b3248')
      b(px, y - 56, plateW, 1, trims[dist] ?? gold)
      b(px, y - 46, plateW, 1, ink)
      microPixelText(c, title, sx, y - 53, cream)
      // Tabela altı sıcak fener (gece parlar!)
      b(sx - 3, y - 43, 6, 5, ink)
      b(sx - 2, y - 42, 4, 3, night ? '#ffe388' : '#d1bf99')
      if (night) this.glow(sx, y - 40, 26, '#ffb95c', 0.24)
    }
    // Semte özgü sokak atmosferi & mimari dokular (sonsuz tekrar hissini kırar!)
    if (dist === 0) {
      // İskele: rıhtım palamar babası ve halat
      b(sx - 5, y - 9, 10, 10, ink)
      b(sx - 4, y - 8, 8, 8, '#384659')
      b(sx - 6, y - 10, 12, 3, '#d99e3e')
      b(sx - 4, y - 5, 8, 2, '#c29963')
    } else if (dist === 1) {
      // Çarşı: cadde üstü sıcak renkli pazar fenerleri
      const swing = this.still ? 0 : round(Math.sin(this.time * 2.4 + i) * 0.8)
      for (let k = 0; k < 4; k++) {
        const lx = x - 62 + k * 40
        const ly = y - 86 + (k === 1 || k === 2 ? 3 : 0) + swing
        b(lx, ly - 2, 1, 2, ink)
        b(lx - 2, ly, 5, 5, ink)
        b(lx - 1, ly + 1, 3, 3, k % 2 ? '#e35542' : '#f2b857')
        if (night) this.glow(lx, ly + 2, 14, k % 2 ? '#ff7c52' : '#ffd26b', 0.16)
      }
    } else if (dist === 2) {
      // Hanlar: taş sütun kaidesi ve kemer feneri
      b(sx - 4, y - 22, 8, 23, ink)
      b(sx - 3, y - 21, 6, 21, '#7a685c')
      b(sx - 3, y - 21, 2, 21, '#a69182')
      b(sx - 5, y - 24, 10, 3, '#54463e')
    } else if (dist === 3) {
      // Atölyeler: sanayi ahşap kasa yığını ve sarı ikaz şeridi
      b(sx - 7, y - 13, 14, 14, ink)
      b(sx - 6, y - 12, 12, 12, '#8c5d3b')
      b(sx - 5, y - 11, 10, 2, '#ba8456')
      b(sx - 6, y - 6, 12, 1, '#543522')
      b(sx - 3, y - 19, 8, 6, ink)
      b(sx - 2, y - 18, 6, 5, '#4c5969')
      b(sx - 1, y - 17, 4, 1, '#eb9c44')
    } else if (dist === 4) {
      // Parklar: katmanlı servi ağacı & dökme demir park feneri
      b(sx - 2, y - 16, 4, 17, '#4f3328')
      b(sx - 7, y - 34, 14, 20, '#1e4a35')
      b(sx - 5, y - 42, 10, 12, '#2d6b4a')
      b(sx - 3, y - 46, 6, 6, '#4d9464')
      b(sx - 4, y - 32, 3, 6, '#3e8058')
    } else {
      // Sahil: Boğaz kenarı turkuaz ferforje korkuluk & deniz feneri direği
      b(sx - 10, y - 12, 20, 2, '#2b6b78')
      b(sx - 10, y - 11, 20, 1, '#68b8c2')
      for (let k = -8; k <= 8; k += 4) b(sx + k, y - 10, 1, 10, '#224a59')
      b(sx - 10, y - 2, 20, 3, '#6b6570')
    }
  }

  update(dt: number, g: GameEngine) {
    if (this.zoom !== g.zoom) { this.zoom = g.zoom; this.resize() }
    const paused = PAUSED_STATES.has(g.state)
    const staticFrame = paused || (this.still && g.state !== 'PLAYING')
    if (staticFrame) dt = 0
    this.time += dt

    const { width: w, height: h } = this.canvas, p = g.p, c = this.c, b = this.b
    const menu = MENU_STATES.has(g.state)
    const night = !menu && (p.time >= 1170 || p.time < 360)
    const focus = FOCUS_STATES.has(g.state)
    const coldMood = menu ? 0 : p.health === 'hypothermia' ? 1 : g.feelsLike <= 0 ? Math.min(0.85, (1 - g.feelsLike) * 0.14) : 0
    const warmMood = menu ? 0.16 : g.warmTimer > 0 ? 1.0 : g.nearLitFire ? 0.88 : g.warmDoorway ? 0.48 : p.warmBuff > 0 ? 0.32 : 0
    const fatigueMood = menu ? 0 : Math.max(p.stats[2] < 25 ? (25 - p.stats[2]) / 25 : 0, p.stats[4] < 16 ? (16 - p.stats[4]) / 16 : 0)

    // Mola / Çanta / Kariyer / Harita açıkken veya statik karede sahne değişmediyse %0 CPU ve %0 GPU harca!
    if (staticFrame) {
      const nextStaticKey = `${w}|${h}|${g.state}|${g.revision}|${this.zoom}|${this.quality}|${this.reduced ? 1 : 0}|${round(this.camera)}`
      if (!this.staticDirty && this.staticKey === nextStaticKey && (!this.screen || this.screen.settled(focus, coldMood, warmMood, fatigueMood))) {
        return
      }
      this.staticKey = nextStaticKey
      this.staticDirty = false
    } else {
      this.staticKey = ''
      this.staticDirty = false
    }

    const portraitMenu = menu && w < h
    const y = menu ? round(h * (portraitMenu ? 0.56 : 0.70)) : Math.min(h - 68, round(h * (w < h ? 0.66 : 0.65)))

    // Sinematik Yatay Ölü Bölgeli (Deadzone) + Kalıcı İleri Bakışlı (Rule-of-Thirds) + Alt-Piksel Akıcı Kamera!
    const playerPx = (p.x-(1-g.interpolation)*g.speed/60)*14
    const framing = Math.max(0, w * 0.5 - 24)
    const campOffset = g.state === 'NIGHT_EVENT' ? w * 0.19 : 0
    const menuTarget = -(portraitMenu ? Math.min(w * 0.15, Math.max(0, w * 0.5 - 72)) : w * 0.27)
    const instantSnap = this.still || (!dt && !paused) || menu !== this.wasMenu

    if (instantSnap) {
      this.walkBias = 0
      this.lookAhead = 0
      this.camera = menu ? menuTarget : playerPx + Math.max(-framing, Math.min(framing, g.pan * w)) - campOffset
      this.camFrac = 0
    } else if (menu) {
      this.walkBias = 0
      this.lookAhead = 0
      this.camera += (menuTarget - this.camera) * (1 - Math.exp(-dt * 5))
      this.camFrac = 0
    } else {
      if (Math.abs(g.speed) > 0.25) {
        const dir = Math.sign(g.speed)
        this.walkBias += (dir - this.walkBias) * (1 - Math.exp(-dt * 2.8))
      }
      const maxLead = Math.min(44, w * 0.11)
      const targetLead = g.pan ? 0 : this.walkBias * maxLead
      this.lookAhead += (targetLead - this.lookAhead) * (1 - Math.exp(-dt * 2.2))

      const focusX = playerPx + Math.max(-framing, Math.min(framing, this.lookAhead + g.pan * w)) - campOffset
      const err = focusX - this.camera
      const deadzone = g.pan || g.state === 'NIGHT_EVENT' ? 0 : Math.min(40, Math.max(20, w * 0.10))

      if (Math.abs(err) > Math.max(115, w * 0.65)) {
        this.camera = focusX
      } else if (Math.abs(err) > deadzone) {
        const excess = err - Math.sign(err) * deadzone
        this.camera += excess * (1 - Math.exp(-dt * (g.pan ? 18 : 4.2)))
      }
      this.camera = Math.max(playerPx - framing, Math.min(playerPx + framing, this.camera))
    }
    this.wasMenu = menu
    const rawCenter = w / 2 - this.camera
    const center = (this.center = round(rawCenter))
    this.camFrac = menu || this.still || !dt ? 0 : rawCenter - center

    // Her kare başında dinamik 2B WebGL2 ışık haritasını, G-Buffer piksel normal haritasını ve 3B ışık dizilerini sıfırla
    this.lights3D.length = 0
    this.embers3D.length = 0
    if (this.screen) {
      if (this.lightCtx && this.lightCanvas) {
        this.lightCtx.globalCompositeOperation = 'source-over'
        this.lightCtx.fillStyle = '#000000'
        this.lightCtx.fillRect(0, 0, this.lightCanvas.width, this.lightCanvas.height)
        this.lightCtx.globalCompositeOperation = 'lighter'
      }
      if (this.normalCtx && this.normalCanvas) {
        // B=0 -> gökyüzü (God-Ray ışık huzmesi geçirgenliği için!)
        this.normalCtx.fillStyle = 'rgb(128,128,0)'
        this.normalCtx.fillRect(0, 0, this.normalCanvas.width, this.normalCanvas.height)
      }
    }

    // 1. Önbellekli çok katmanlı Bayer-dithered İstanbul gökyüzü
    const palette: readonly [string, string, string] = night
      ? ['#0e132b', '#2c254a', '#5c3c5c']
      : menu || p.time >= 990
        ? ['#24264e', '#824664', '#eb9362']
        : p.time < 650
          ? ['#344678', '#98667d', '#f2b184']
          : ['#264f73', '#568ba8', '#c6d6c8']
    this.drawSky(w, h, y, palette)
    // Ufukta yumuşak Bayer dither katmanı
    if (!this.reduced && this.quality > 0) this.ditherBand(w, round(y * 0.45), 10, palette[0], palette[1])

    // Yıldızlar (0.02× çok uzak gökyüzü derinlik paralaksı)
    if (night) {
      const starCount = this.quality === 0 || this.reduced ? 36 : 72
      for (let j = 0; j < starCount; j++) {
        const sx = ((hash(j) * w - this.camera * 0.018) % w + w) % w, sz = hash(j + 90) * y * 0.56
        b(sx, sz, 1, 1, '#f2d9a870')
        if (j % 11 === 0 && Math.sin(this.time * 1.6 + j) > 0.22) {
          b(sx - 1, sz, 3, 1, '#fff0c858')
          b(sx, sz - 1, 1, 3, '#fff0c858')
        }
      }
    }

    // Güneş veya Kraterli / Gölgeli İstanbul Dolunayı (önbellekli tek çizim!)
    const progress = menu ? 0.78 : Math.min(1, Math.max(0, (p.time - 360) / 810))
    const sunBase = w * (portraitMenu ? 0.24 : menu ? 0.54 : night ? 0.68 : 0.32 + 0.36 * progress)
    const sun = round(sunBase - (menu ? 0 : (this.camera % (w * 8)) * 0.015))
    const sunY = portraitMenu ? h * 0.055 : h * (night ? 0.13 : 0.23 - 0.15 * Math.sin(progress * Math.PI))
    const radius = portraitMenu ? Math.min(10, Math.floor(h * 0.032)) : menu ? 15 : 12
    this.drawCelestial(sun, sunY, radius, night)
    this.glow(sun, sunY, portraitMenu ? 18 : menu ? 46 : 30, night ? '#8eb0e0' : '#eba45c', 0.16)

    // 4 tonlu Bayer-dither'lı İstanbul bulutları (0.05× paralaks)
    for (let j = 0; j < 6; j++) {
      const cx = ((hash(j + 3) * w + this.time * (1.2 + g.weather * 1.4) - this.camera * 0.05 + w) % (w + 140)) - 70
      const cy = y * (0.10 + 0.23 * hash(j + 12))
      const sc = 0.72 + hash(j + 27) * 0.52
      this.drawCloud(cx, cy, sc, g.weather > 0, night)
    }

    // Uzak & Orta Mesafe İstanbul Apartman Katmanları (0.16× uzak silüet + 0.29× orta mahalle çatıları!)
    for (let layer = 1; layer <= 2; layer++) {
      const rate = layer === 1 ? 0.16 : 0.29
      const stepW = layer === 1 ? 26 : 34
      const scroll = this.camera * rate
      for (let i = Math.floor(scroll / stepW) - 1; i < Math.ceil((scroll + w) / stepW); i++) {
        const bx = i * stepW - scroll
        const top = round(y * (layer === 1 ? 0.34 + hash(i + 13) * 0.22 : 0.48 + hash(i + 37) * 0.20))
        const bodyCol = layer === 1 ? (night ? '#1c2038' : '#3d3352') : (night ? '#15192c' : '#26243d')
        const rimCol = layer === 1 ? (night ? '#2c3354' : '#5e4b6b') : (night ? '#272e4a' : '#3d3a59')
        b(bx, top, stepW + 1, y - top, bodyCol)
        b(bx, top, stepW + 1, 1, rimCol)
        this.nBevel(bx, top, stepW + 1, y - top, 0.12, 0.30)
        const roofKind = Math.abs(i) % 4
        if (roofKind === 1) {
          b(bx + 3, top - 3, stepW - 6, 3, bodyCol)
          b(bx + 7, top - 5, stepW - 14, 2, rimCol)
        } else if (roofKind === 2) {
          b(bx + 5, top - 7, 4, 7, bodyCol)
          b(bx + 14, top - 11, 1, 11, rimCol)
          b(bx + 12, top - 9, 5, 1, rimCol)
        } else if (roofKind === 3) {
          b(bx + stepW - 11, top - 6, 7, 6, rimCol)
        }
        const cols = layer === 1 ? 4 : 5
        for (let k = 0; k < cols * 4; k++) {
          if (hash(k + i * 7 + layer * 31) > (night ? 0.56 : 0.72)) {
            const wx = bx + 3 + (k % cols) * 6
            const wy = top + 5 + Math.floor(k / cols) * 7
            if (wy < y - 8) b(wx, wy, 2, 3, (k + i) % 5 === 0 ? '#85adc444' : '#e09a5850')
          }
        }
      }
    }

    if (menu || g.district === 0 || g.state === 'NIGHT_EVENT' || g.state === 'DAY_SUMMARY') {
      this.harbour(w, y - 54, night)
    }

    if (g.state === 'NIGHT_EVENT' || g.state === 'DAY_SUMMARY') {
      // Kemerli tarihi İstanbul taş köprü viyadüğü & sokak lambaları
      const bridgeY = round(y * 0.42)
      b(0, bridgeY, w, 9, ink)
      b(0, bridgeY + 1, w, 2, '#3c405c')
      b(0, bridgeY + 7, w, 2, '#1f2238')
      for (let i = -1; i < w / 86 + 1; i++) {
        const sx = i * 86 + ((round(center * 0.25) % 86) + 86) % 86
        // Taş kemer ayağı & kemer boşluğu çerçevesi
        b(sx, bridgeY + 7, 12, y - bridgeY, ink)
        b(sx + 2, bridgeY + 9, 4, y - bridgeY - 2, '#2a2e47')
        b(sx + 12, bridgeY + 9, 10, 4, ink)
        b(sx + 76, bridgeY + 9, 10, 4, ink)
        // Köprü üstü sarı sodyum lambası
        b(sx + 5, bridgeY - 12, 2, 13, ink)
        b(sx + 3, bridgeY - 15, 6, 4, ink)
        b(sx + 4, bridgeY - 14, 4, 2, cream)
        this.glow(sx + 6, bridgeY - 12, 24, '#ffca75', 0.34)
      }
    }

    // 2. Zemin tabanı (kaldırım + asfalt)
    const wet = menu || g.traffic.wetness > 0.1 || g.weather === 1
    b(0, y, w, h - y, wet ? '#36344a' : '#4a435c')
    b(0, y + 16, w, h, wet ? '#192134' : '#232c42')
    b(0, y + 17, w, 5, '#111626')
    b(0, y + 22, w, 1, '#5d5970')
    this.paving(w, y, center, wet)

    // 3. Binalar ve kamp alanı
    const first = Math.floor(-center / 168), last = Math.ceil((w - center) / 168)
    const camp = g.state === 'NIGHT_EVENT' || g.state === 'DAY_SUMMARY'
    if (camp) {
      const fire = center + p.x * 14 + 23
      if (p.windbreak) {
        for (let i = 0; i < 10; i++) {
          const fx = fire - 66 + i * 7, top = y - 30 + (i % 3)
          b(fx, top, 7, y - top, ink)
          b(fx + 1, top + 1, 6, y - top - 2, i % 2 ? '#764658' : '#925968')
          b(fx + 2, top + 4, 1, 18, '#59364a')
          if (g.winter >= 3) b(fx, top - 1, 7, 2, '#dce7f5')
        }
        b(fire - 66, y - 9, 70, 4, '#be805c')
      }
      // Köprü altı kamp yatağı ve varil ateşi — zemin temas gölgeleriyle kaldırıma tam oturur
      const campBed = p.blanket || p.bag[24] > 0
        ? this.sprites.props.bed_blanket
        : p.bag[19] > 1 ? this.sprites.props.bed_thick : this.sprites.props.bed_cardboard
      this.drawGroundShadow(fire - 32, y + 8, 20, 0.4)
      this.sprites.drawSingle(c, campBed, fire - 32, y + 8)
      this.drawGroundShadow(fire, y + 8, 10, 0.92)
      const campFireDrawn = this.sprites.drawStripFrame(c, this.sprites.fireBarrel, 0, fire, y + 8)
      if (!campFireDrawn) {
        b(fire - 10, y - 12, 21, 20, ink)
        b(fire - 9, y - 11, 19, 18, '#6e3b30')
      }
      this.barrelFlames(round(fire), y - 13, 0.92, 0)
      const campFlick = this.still ? 1 : 0.89 + 0.11 * Math.sin(this.time * 14.2) + 0.05 * Math.cos(this.time * 22.7)
      this.glow(fire, y - 16, 62, '#ff7820', 0.42 * campFlick)
      this.glow(fire, y - 20, 26, '#ffc254', 0.46 * campFlick)
      this.glow(fire, y + 6, 36, '#ff9234', 0.34 * campFlick)
      this.pushLight3D(fire, y - 16, 0.12, 108 * campFlick, 1.20 * campFlick, 0.58 * campFlick, 0.20, 0)
      if (w > 0 && h > 0) this.embers3D.push({ x: fire / w, y: 1 - (y - 18) / h, power: 0.92 })
    }

    const snowDepth = menu ? 0 : g.ecosystem.snowDepth
    for (let i = first; !camp && i <= last; i++) {
      if (i >= 0 && i < BLOCK_COUNT) {
        const wireWorldX = i * 12 + 6
        const disturbed = !menu && (
          (Math.abs(g.speed) > 4.8 && Math.abs(p.x - wireWorldX) < 5) ||
          g.traffic.cars.some(v => v.active && v.velocity > 5.5 && Math.abs(v.x - wireWorldX) < 5.5)
        )
        this.shop(
          center + i * 168,
          y,
          i,
          menu && i === 0 ? 2 : place(i, p.seed),
          night || menu,
          menu ? i === 0 && center + 69 < w : i === g.zone,
          menu ? 85 : g.ecosystem.getFuel(i),
          snowDepth,
          !menu&&i===g.zone&&g.rummageTimer>0&&this.sprites.player.rummage_trash.ready?'active':!menu&&!!p.searched[i],
          menu ? 1185 : p.time,
          disturbed,
          menu
        )
        if (!menu) this.drawDistrictLandmark(center + i * 168, y, i, night)
      }
    }

    if (!camp) {
      for (const dir of [-1, 1]) {
        const edge = center + (dir < 0 ? -81 : (BLOCK_COUNT - 1) * 168 + 81)
        const barrierSprite = this.sprites.props.barrier
        if (barrierSprite.ready) {
          for (let k = 0; k < 3; k++) {
            const bx = edge + dir * (16 + k * 34)
            this.drawGroundShadow(bx, y + 7, 15)
            this.sprites.drawSingle(c, barrierSprite, bx, y + 7, dir)
            this.nBevel(bx - 16, y - 17, 32, 22, 0.45, 0.55)
          }
        } else {
          for (let k = 0; k < 6; k++) {
            const a = edge + dir * k * 14
            b(a, y - 17, 3, 26, ink)
            b(a, y - 17, 3, 2, gold)
            if (k < 5) {
              b(a + (dir < 0 ? -14 : 0), y - 14, 16, 2, ink)
              b(a + (dir < 0 ? -14 : 0), y - 4, 16, 2, ink)
            }
          }
        }
      }
    }

    if(!camp&&!menu)for(let i=first;i<=last;i++)this.vendor(center+i*168-26,y,i,g,night)
    if(!camp&&!menu)for(let i=first;i<=last;i++){
      const id=shopBlocks.indexOf(i)
      if(i!==0&&!(id>=0&&p.businesses[id]))continue
      // İki bina arasındaki yan geçitte temiz yerleşim (vitrin ve sokak lambasıyla çakışmaz!)
      const sx=center+i*168+82
      b(sx-1,y-43,3,44,ink);b(sx,y-41,1,40,'#ad8260')
      b(sx-15,y-50,30,11,ink);b(sx-14,y-49,28,9,i===0?'#18676e':'#873832')
      b(sx-14,y-49,28,1,gold)
      microPixelText(c,i===0?'BALIK':['ATÖLYE','KAHVE','OFİS'][id],sx,y-47,cream)
      if(i===0){
        b(sx-8,y-14,17,3,'#5c3c28');b(sx-7,y-11,2,11,'#4a2f1e');b(sx+6,y-11,2,11,'#4a2f1e')
        b(sx-5,y-7,10,8,'#233345');b(sx-4,y-6,8,6,'#5195ad')
        for(let j=0;j<18;j++)b(sx+1+Math.floor(j*.45),y-6-j,1,2,'#e1b476')
        b(sx+9,y-23,1,13,'#ddd6b6');b(sx+8,y-11,3,4,'#dd5645')
      }else{
        b(sx-8,y-34,17,34,ink);b(sx-6,y-32,13,30,night?'#e2a75e':'#51717c')
        b(sx-6,y-15,13,2,ink);b(sx+4,y-17,2,5,gold)
      }
    }
    if(!camp&&!menu&&g.hasHome&&p.homeZone>=first&&p.homeZone<=last){
      const hx=center+p.homeZone*168,hy=y-79+(this.still?0:round(Math.sin(this.time*3)*1.4))
      b(hx-16,hy,33,12,ink);b(hx-15,hy+1,31,10,'#225453')
      b(hx-14,hy+2,29,1,gold)
      microPixelText(c,'EVİM',hx,hy+5,cream)
      for(let j=0;j<4;j++)b(hx-3+j,hy+12+j,7-j*2,1,gold)
      if(night)this.glow(hx,hy+6,20,'#ffb753',.18)
    }
    // 4. GERÇEK ZAMANLI ISLAK KALDIRIM & ASFALT YANSIMASI (binalar, vitrinler, lambalar, ateş!)
    this.drawWetReflections(w, y, h, wet)

    // Yansıma üstünde keskin kaldırım bordürü (3B üst pah normali!), mazgallar, şerit çizgisi ve kış karı
    b(0, y + 15, w, 2, '#7d687d')
    this.nRect(0, y + 15, w, 2, 0, 0.82, wet ? 0.62 : 0.34)
    for (let j = -1; j < w / 64 + 1; j++) {
      const a = j * 64 + (center % 64)
      b(a, y + 28, 30, 1, '#f0b26c66')
      if (j % 3 === 0) {
        b(a, y + 18, 19, 4, ink)
        for (let k = 0; k < 6; k++) b(a + 1 + k * 3, y + 19, 1, 2, '#696275')
      }
    }
    if (!menu && (g.winter >= 3 || snowDepth > 0.1)) {
      const depth = Math.max(g.winter >= 3 ? 0.35 : 0, snowDepth)
      // Kaldırımda gerçek biriken kar tabakası (yanan varillerin etrafında Arnavut kaldırımını ortaya çıkaran doğal erime!)
      if (depth > 0.25) {
        const snowCol = depth > 0.6 ? '#d9e7f5a6' : '#c6daee60'
        const melts: [number, number][] = []
        for (let i = first; !camp && i <= last; i++) {
          if (i >= 0 && i < BLOCK_COUNT && i % 3 === 0 && g.ecosystem.getFuel(i) > 15) {
            const fx = center + i * 168 + 36
            melts.push([fx - 20, fx + 20])
          }
        }
        let cursor = 0
        for (const [m0, m1] of melts) {
          if (m0 > cursor) b(cursor, y, m0 - cursor, 15, snowCol)
          // Doğal kademeli ıslak erime kenarı (alttaki Arnavut kaldırımı görünür kalır!)
          b(m0, y, 40, 2, '#c6daee38')
          b(m0 + 3, y + 2, 34, 11, '#261e2a2e')
          b(m0, y + 13, 40, 2, '#c6daee38')
          cursor = Math.max(cursor, m1)
        }
        if (cursor < w) b(cursor, y, w - cursor, 15, snowCol)
      }
      b(0, y + 15, w, 2, '#a8bddb')
      for (let i = -1; i < w / 28 + 1; i++) {
        const sx = i * 28 + (center % 28)
        b(sx, y + 14, 19, depth > 0.55 ? 3 : 2, '#dce7f5')
        b(sx + 4, y + 13, 9, 1, '#f5f7fa')
      }
    }
    for (let i = -1; i < w / 20 + 1; i++) b(i * 20 + (center % 20), y + 11, 1, 5, ink)

    // 5. Yayalar, Lale, kedi, köpek ve oyuncu (kıyafet evrimi & dilencilik pozuyla!)
    this.ground = y
    const visible = this.visible
    visible.length = 0
    if (!camp && !menu) {
      const flower = center + round(g.floristX * 14)
      this.drawCastShadow(flower, y + 8, 16, 34, center, g, night, false)
      this.person(flower, y + 8, p.x < g.floristX ? -1 : 1, 0, '#c96872', 6, true)
      for (const walker of g.street.walkers) {
        const wx = round(walker.x * 14) + center
        if (wx >= -24 && wx <= w + 24) visible.push(walker)
      }
      visible.sort((a, b) => this.feet(a) - this.feet(b) || a.id - b.id)
    }
    this.pedestrianCount = visible.length
    let next = 0
    const drawThrough = (depth: number) => {
      while (next < visible.length && this.feet(visible[next]) <= depth) this.pedestrian(visible[next++], g)
    }

    if (Math.abs(g.speed) > 0.1) this.axis = Math.sign(g.speed)
    this.phase=g.steps*Math.PI
    const warmingPose = !menu && !camp && !p.begging && !p.streetSleep && Math.abs(g.speed) <= 0.12 && (g.warmTimer > 0 || (g.nearLitFire && p.stats[3] < 45))
    let px = center + round(menu ? (portraitMenu ? -14 : -29) : playerPx)
    if (warmingPose) {
      const barrel = center + g.zone * 168 + 36
      this.axis = g.offset <= 2.6 ? 1 : -1
      if (g.warmTimer > 0 || Math.abs(px - barrel) < 16) px = barrel - this.axis * 17
    } else if (!menu && !camp && g.rummageTimer > 0 && this.sprites.player.rummage_trash.ready) {
      this.axis = g.binPosition >= p.x ? 1 : -1
      px = center + round(g.binPosition * 14) - this.axis * 19
    }
    const targetFeetOff = !menu && !camp && g.rummageTimer > 0 ? 7
      : warmingPose ? 8
      : !menu && !camp && p.begging ? 11
      : 12
    if (this.still || !dt || menu || camp) this.playerYOff = targetFeetOff
    else this.playerYOff += (targetFeetOff - this.playerYOff) * Math.min(1, dt * 14)
    const feet = y + round(this.playerYOff)
    // Gerçek 2.5D derinlik sıralaması: oyuncunun arkasındaki yayalar önce, önündeki şerittekiler sonra çizilir
    drawThrough(feet)
    if(!camp&&!menu)for(let i=Math.max(0,first);i<=Math.min(last,BLOCK_COUNT-1);i++)this.pigeons(center,y,i,g,dt)
    if (!menu && g.walkingTo !== null) {
      const point = Math.max(8, Math.min(w - 8, center + g.walkingTo * 14))
      if(g.guided){
        const dir=Math.sign(point-px)
        for(let k=0;k<3;k++){
          const d=14+k*11+(this.still?0:round((this.time*18)%11))
          if(d>Math.abs(point-px)-5)continue
          for(let n=-3;n<=3;n++)b(px+dir*(d-Math.abs(n)),y+9+n,2,1,k===0?cream:gold)
        }
      }
      for (let i = 0; i < 5; i++) {
        b(point - i, y + 13 - i, 2 * i + 1, 1, ink)
        if (i > 0) b(point - i + 1, y + 13 - i, 2 * i - 1, 1, '#80efbe')
      }
    }
    if (!camp && !menu && g.breakfastReady) {
      const sx = center - 16
      b(sx - 1, y + 9, 13, 4, ink)
      b(sx, y + 9, 11, 3, '#fff1cc')
      b(sx + 1, y + 5, 9, 6, '#99451d')
      b(sx + 2, y + 4, 7, 6, '#ffa841')
      b(sx + 4, y + 6, 3, 2, ink)
    }
    if (!camp) this.cat(g, center, y + 10)
    if (!camp && !menu) {
      for (const off of g.ecosystem.officers) this.drawOfficer(off, center, y + 10, g, night)
      this.drawThief(g.ecosystem.thief, center, y + 10)
    }
    if (!menu && p.dog) this.companion(playerPx, y + 2, dt,p.bag[25]>0)
    else this.dogX = NaN

    if(!menu&&!camp&&!this.still)this.streetMotion(g,dt,center,feet,wet)
    if (!menu && p.bag[25] > 0) this.drawPullCart(px, feet, this.axis, g.weight > 5)
    if (!menu && p.streetSleep) {
      const sleepingOnBench = !camp && g.onBench
      const sleepX = sleepingOnBench ? center + g.zone * 168 + 42 : px
      const sleepY = sleepingOnBench ? y + 7 : feet
      this.drawSleepingPlayer(sleepX, sleepY, g, sleepingOnBench)
    } else {
      this.drawCastShadow(px, feet, 18, !menu && p.begging ? 22 : 35, center, g, night, menu)
      const shiverWave = !menu && !this.still && p.stats[3]<22 && Math.abs(g.speed)<=.12 && !p.begging && !g.warmTimer && !g.rummageTimer && Math.sin(this.time * 2.4) > 0.15
      const shiverX = shiverWave ? round(Math.sin(this.time * 28) * 0.75) : 0
      const actionStep = g.rummageTimer > 0 ? Math.sin(this.time * 16) * 0.45 : Math.abs(g.speed) > 0.1 ? Math.sin(this.phase) : 0
      const playerPhysio = menu ? 0 : (
        (Math.max(...p.wet) >= 55 ? 1 : 0) |
        (p.warmBuff > 90 && Math.abs(g.speed) < 2.2 ? 2 : 0) |
        (p.stats[4] < 18 || g.hungerTier >= 3 || p.health === 'flu' ? 4 : 0)
      )
      const drewPlayer = this.drawPlayerSprite(px + shiverX, feet, g, menu, playerPhysio)
      if (!drewPlayer) {
        this.person(
          px + shiverX,
          feet,
          this.axis,
          actionStep,
          '#2c6e75',
          0,
          false,
          menu ? 0 : (p.wardrobe ?? 0),
          !menu && !!p.begging,
          p.posture ?? 'sit',
          playerPhysio,Math.abs(g.speed)>.12?this.phase:undefined
        )
      }
      // Ateş başında ellerini ısıtma parıltısı
      if (!menu && g.warmTimer > 0) {
        this.glow(px + this.axis * 8, feet - 16, 14, '#e8983c', 0.25)
      }
      if (!menu && g.temp <= 4 && !p.begging && !g.rummageTimer) this.drawBreath(px, feet+(warmingPose?4:-4), this.axis, 0)
    }
    if (!menu && p.umbrella && g.weather && !p.begging && !p.streetSleep && !warmingPose && !g.rummageTimer) this.umbrella(px, feet - 3, this.axis, '#b04250')
    drawThrough(y + 12)
    if(!menu&&!camp&&!this.still&&g.state==='PLAYING')this.rewardBurst(px,feet)
    if (!camp && !menu && g.temp <= 4) {
      for (const wkr of visible) {
        if (wkr.id % 2 === 0 && !wkr.crossing) this.drawBreath(center + round(wkr.x * 14), this.feet(wkr), wkr.dir, wkr.id * 0.37)
      }
    }

    const event=g.neighbourhood.incident
    if(!menu&&!camp&&event){
      const x=center+round(event.actor.x*14),side=event.actor.x<p.x?-1:1
      if(event.index===0){
        const roll=this.still?1:Math.min(1,(22-event.end+g.street.time)*.65)
        for(let i=0;i<4;i++){
          const a=x+side*(8+i*6*roll),z=y+10+(i%2)*2-round(5*Math.sin(roll*Math.PI))
          b(a,y+11+(i%2)*2,4,1,'#090b1777')
          b(a,z,4,3,'#bd5323');b(a,z-1,3,3,'#f79b32');b(a+1,z-1,1,1,'#ffda73')
        }
      }else if(event.index===2){
        this.drawGroundShadow(x+side*14,y+11,6)
        b(x+side*14-6,y+8,13,4,ink);b(x+side*14-5,y+9,11,2,'#cb533a')
        this.cat(g,x+side*26,y+11,-side)
      }else if(event.index===4){
        const a=x+side*11
        this.drawGroundShadow(a,y+11,6)
        b(a-5,y+4,11,8,ink);b(a-4,y+5,9,6,'#58929c');b(a-3,y+6,7,1,cream)
      }else{
        // Havada duran kopuk kâğıt yerine yayanın başının üstünde kuyruklu çağrı balonu!
        const ay=this.feet(event.actor)-47+(this.still?0:round(Math.sin(this.time*3.2)))
        b(x-6,ay-6,13,12,ink);b(x-5,ay-5,11,10,cream)
        b(x-4,ay-4,9,2,event.index===3?'#b23945':'#377d92')
        b(x-4,ay-1,7,1,slate);b(x-4,ay+1,5,1,slate)
        b(x-2,ay+6,5,2,ink);b(x-1,ay+6,3,1,cream)
      }
    }
    // 6. Şeritlere ayrılmış araç trafiği (çakışmasız durak, uzak şerit, yakın şerit)
    if (!camp) {
      const road = h - y - 16
      for (let i = -1; i <= w / 52; i++) b(i * 52 + (center % 52), y + 16 + road * 0.5, 24, 1, '#c4ab8666')
      if (menu) {
        const taxi = this.menuTaxi
        const start = w * (portraitMenu ? 0.53 : 0.68)
        taxi.distance = this.still ? 0 : this.time * taxi.velocity
        taxi.x = ((start + 70 + taxi.distance * 14) % (w + 295) - 70) / 14
        this.vehicle(taxi, 0, Math.min(h - 5, y + (portraitMenu ? 58 : 64)), true, true, 1, 0)
      }
      const cars = g.traffic.cars
      const stopY = Math.min(h - 14, y + Math.max(54,Math.min(63,round(road * 0.62))))
      const farY = Math.min(h - 12, Math.max(stopY + 4, round(y + 16 + road * 0.58)))
      const nearY = Math.min(h - 4, Math.max(farY + 10, round(y + 16 + road * 0.90)))
      const service = cars[cars.length - 1]
      if (!menu && service.active) {
        drawThrough(stopY)
        this.vehicle(service, center, stopY, night, wet, g.weather, snowDepth)
      }
      for (const dir of [-1, 1]) {
        const laneY = dir < 0 ? farY : nearY
        drawThrough(laneY)
        for (const v of cars) {
          if (!menu && v !== service && v.active && v.direction === dir) {
            this.vehicle(v, center, laneY, night, wet, g.weather, snowDepth)
          }
        }
      }
      // Ön plan derinlik paralaksı (1.28×): ince tramvay üst teli + izolatörler + dökme demir kenar baba direkleri
      const fgOff = ((round(-this.camera * 1.28) % 132) + 132) % 132
      b(0, 7, w, 1, '#090b1644')
      for (let fx = fgOff - 132; fx < w + 40; fx += 132) {
        b(fx + 20, 5, 2, 4, '#0d102077')
        b(fx, h - 12, 5, 12, '#090b14dd')
        b(fx + 1, h - 11, 2, 10, '#2a3147bb')
        b(fx + 1, h - 10, 3, 1, '#cfa05577')
        b(fx, h - 12, 5, 1, '#4c577588')
      }
      drawThrough(h)
      if (g.state === 'PLAYING') this.hint(g, px)
      if (!menu) this.drawStreetEvents(g, center, y)
    }

    // 7. Akşam atmosfer tonu + iki katmanlı yağmur / sıçrama halkaları / kar
    if (!menu) {
      const dusk = Math.max(0, Math.min(1, (p.time - 1035) / 135, (p.time - 360) / 60))
      if (dusk > 0) {
        c.fillStyle = 'rgba(18,22,58,' + (0.10 * dusk) + ')'
        c.fillRect(0, 0, w, h)
      }
    }
    const rainActive = menu || g.weather > 0
    if (rainActive) {
      const snow = !menu && g.weather >= 2
      const density = menu ? 0.35 : g.weather === 3 ? 1.15 : 0.7
      const count = Math.min(110, Math.floor((w * h * density * (this.reduced ? 0.5 : 0.7 + this.quality * 0.35)) / 1400))
      for (let i = 0; i < count; i++) {
        const [u, v, z] = this.drops[i]
        const rx = ((u * w - this.time * g.wind * (11 + z * 15) - this.camera * (0.18 + z * 0.34)) % w + w) % w
        const ry = (v * h + this.time * (snow ? 15 : 94) * (1 + z)) % h
        const size = snow && z > 0.85 ? 2 : 1
        if (snow) {
          b(rx, ry, size, size, '#fff8e6c4')
        } else {
          const len = z > 0.55 ? 5 : 3
          b(rx, ry, 1, len, z > 0.6 ? '#cce2ff5e' : '#9cc2eb3a')
        }
      }
    }

    // Saf WebGL2 Çok Geçişli Normal + Hacimsel God-Ray + Parçacık & Su Kırılması Kompozisyonu
    const ambient: [number, number, number] = menu
      ? [0.78, 0.76, 0.86]
      : night
        ? [0.64, 0.65, 0.82]
        : p.time >= 990
          ? [0.89, 0.79, 0.84]
          : p.time < 600
            ? [0.90, 0.85, 0.89]
            : [0.96, 0.96, 0.99]
    const nightLevel = menu ? 0.82 : night ? 1 : p.time >= 990 ? Math.min(1, (p.time - 990) / 180) : p.time < 450 ? (450 - p.time) / 90 : 0.08
    const sunColor: [number, number, number] = night
      ? [0.55, 0.72, 1.0]
      : menu || p.time >= 990
        ? [1.0, 0.64, 0.38]
        : [1.0, 0.84, 0.60]

    // En yakın ve görsel etkisi en yüksek ışıkları önceliklendir: sıcak varil/ocak ışıkları her zaman ilk sırada!
    if (this.lights3D.length > 12) {
      this.lights3D.sort((a, bL) => {
        const warmA = a.cone === 0 && a.r > a.b * 1.6 ? 0.58 : Math.abs(a.cone) === 1 ? 0.28 : a.cone === -2 ? 0.18 : 0.10
        const warmB = bL.cone === 0 && bL.r > bL.b * 1.6 ? 0.58 : Math.abs(bL.cone) === 1 ? 0.28 : bL.cone === -2 ? 0.18 : 0.10
        return (Math.abs(a.x - 0.5) - warmA) - (Math.abs(bL.x - 0.5) - warmB)
      })
    }

    this.screen?.draw(staticFrame ? 0.05 : dt, {
      focus,
      ambient,
      cold: coldMood,
      warm: warmMood,
      fatigue: fatigueMood,
      time: this.time,
      quality: this.quality,
      reduced: this.reduced || this.still,
      weather: menu ? 1 : g.weather,
      wind: menu ? 0.65 : g.wind,
      wetness: menu ? 0.85 : Math.max(g.traffic.wetness, g.weather === 1 ? 0.75 : 0),
      night: nightLevel,
      cameraX: this.camera,
      camFrac: this.camFrac,
      groundUvY: 1 - y / Math.max(1, h),
      sunUv: [sun / Math.max(1, w), 1 - sunY / Math.max(1, h)],
      sunColor,
      lights: this.lights3D,
      embers: this.embers3D
    })
    this.entityCount = camp ? 3 : last - first + this.pedestrianCount + 4
  }

  dispose() {
    this.disposed = true
    window.removeEventListener('resize', this.onWinResize)
    this.shopCache.clear()
    this.glowStamps.clear()
    this.ditherCache.clear()
    this.celestialCache.clear()
    this.cloudCache.clear()
    this.waterfrontCache.clear()
    this.skyCache = undefined
    this.nColorCache.clear()
    this.screen?.dispose()
    this.observer.disconnect()
    this.canvas.remove()
  }
}
