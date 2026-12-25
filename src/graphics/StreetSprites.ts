/**
 * Son Kuruş — Yüksek Detaylı Piksel Sanatı Sprite Atlası & Asenkron Yükleyici.
 * Oyuncu animasyon şeritleri (7 şerit / 38 kare) ve sokak nesneleri (21 sprite)
 * tarayıcıda önbellekli yüklenir; Node test ortamında sessizce prosedürel yedeğe düşer.
 */

export interface SpriteStrip {
  readonly img: HTMLImageElement | null
  ready: boolean
  readonly frames: number
  readonly fw: number
  readonly fh: number
  /** Görsel alt kenarındaki şeffaf boşluğu dengelemek için taban telafisi */
  readonly footPad: number
  /** Kare bazlı taban telafisi (örn. ateş varili 4. karesindeki +1px kaymayı sabitler) */
  readonly framePads?: readonly number[]
}

export interface SpriteSingle {
  readonly img: HTMLImageElement | null
  ready: boolean
  readonly w: number
  readonly h: number
  readonly footPad: number
}

export type PlayerAnimKey =
  | 'walk'
  | 'idle_shiver'
  | 'begging'
  | 'sleep_cardboard'
  | 'warm_fire'
  | 'rummage_trash'
  | 'work_upgraded'

export type PropSpriteKey =
  | 'dumpster_closed'
  | 'dumpster_open'
  | 'bin_closed'
  | 'bin_overflow'
  | 'bench_empty'
  | 'bench_cardboard'
  | 'bench_blanket'
  | 'bus_shelter'
  | 'bus_sign'
  | 'barrier'
  | 'bed_cardboard'
  | 'bed_thick'
  | 'bed_blanket'

const BASE = './assets/sprites/'

export class StreetSprites {
  readonly player: Record<PlayerAnimKey, SpriteStrip>
  readonly fireBarrel: SpriteStrip
  readonly props: Record<PropSpriteKey, SpriteSingle>
  private onPropLoaded?: () => void

  constructor(onPropLoaded?: () => void) {
    this.onPropLoaded = onPropLoaded

    this.player = {
      walk: this.loadStrip('player/walk.png', 6, 50, 50, 1, false),
      idle_shiver: this.loadStrip('player/idle_shiver.png', 6, 50, 50, 1, false),
      begging: this.loadStrip('player/begging.png', 5, 50, 50, 1, false),
      sleep_cardboard: this.loadStrip('player/sleep_cardboard.png', 5, 56, 36, 1, false),
      warm_fire: this.loadStrip('player/warm_fire.png', 5, 50, 50, 1, false),
      rummage_trash: this.loadStrip('player/rummage_trash.png', 5, 50, 50, 1, false),
      work_upgraded: this.loadStrip('player/work_upgraded.png', 6, 50, 50, 1, false)
    }

    this.fireBarrel = this.loadStrip('props/fire_barrel.png', 5, 24, 38, 1, true, [1, 1, 1, 1, 2])

    this.props = {
      dumpster_closed: this.loadSingle('props/dumpster_closed.png', 36, 36, 1, true),
      dumpster_open: this.loadSingle('props/dumpster_open.png', 36, 36, 1, true),
      bin_closed: this.loadSingle('props/bin_closed.png', 22, 28, 1, true),
      bin_overflow: this.loadSingle('props/bin_overflow.png', 22, 28, 1, true),
      bench_empty: this.loadSingle('props/bench_empty.png', 40, 26, 1, true),
      bench_cardboard: this.loadSingle('props/bench_cardboard.png', 40, 26, 1, true),
      bench_blanket: this.loadSingle('props/bench_blanket.png', 40, 26, 1, true),
      bus_shelter: this.loadSingle('props/bus_shelter.png', 58, 48, 1, true),
      bus_sign: this.loadSingle('props/bus_sign.png', 20, 44, 1, true),
      barrier: this.loadSingle('props/barrier.png', 36, 27, 1, true),
      bed_cardboard: this.loadSingle('props/bed_cardboard.png', 42, 28, 1, false),
      bed_thick: this.loadSingle('props/bed_thick.png', 42, 28, 1, false),
      bed_blanket: this.loadSingle('props/bed_blanket.png', 42, 28, 1, false)
    }
  }

  private loadStrip(rel: string, frames: number, fw: number, fh: number, footPad: number, notify: boolean, framePads?: readonly number[]): SpriteStrip {
    const entry: SpriteStrip = { img: null, ready: false, frames, fw, fh, footPad, framePads }
    if (typeof Image === 'undefined') return entry
    const img = new Image()
    img.decoding = 'async'
    ;(entry as { img: HTMLImageElement }).img = img
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        entry.ready = true
        if (notify) this.onPropLoaded?.()
      }
    }
    img.src = BASE + rel
    return entry
  }

  private loadSingle(rel: string, w: number, h: number, footPad: number, notify: boolean): SpriteSingle {
    const entry: SpriteSingle = { img: null, ready: false, w, h, footPad }
    if (typeof Image === 'undefined') return entry
    const img = new Image()
    img.decoding = 'async'
    ;(entry as { img: HTMLImageElement }).img = img
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        entry.ready = true
        if (notify) this.onPropLoaded?.()
      }
    }
    img.src = BASE + rel
    return entry
  }

  /** Şeritten tek kareyi alt-orta dayanak noktasına (cx, bottomY) hizalayarak çizer */
  drawStripFrame(
    ctx: CanvasRenderingContext2D,
    strip: SpriteStrip,
    frameIndex: number,
    cx: number,
    bottomY: number,
    flipX = 1,
    scale = 1
  ): boolean {
    if (!strip.ready || !strip.img || typeof ctx.drawImage !== 'function') return false
    const idx = ((frameIndex % strip.frames) + strip.frames) % strip.frames
    const dw = Math.round(strip.fw * scale)
    const dh = Math.round(strip.fh * scale)
    const padPx = strip.framePads?.[idx] ?? strip.footPad
    const pad = Math.round(padPx * scale)
    const dx = Math.round(cx)
    const dy = Math.round(bottomY + pad)
    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.translate(dx, dy)
    if (flipX < 0) ctx.scale(-1, 1)
    ctx.drawImage(strip.img, idx * strip.fw, 0, strip.fw, strip.fh, -Math.round(dw / 2), -dh, dw, dh)
    ctx.restore()
    return true
  }

  /** Tekil nesne sprite'ını alt-orta dayanak noktasına (cx, bottomY) çizer */
  drawSingle(
    ctx: CanvasRenderingContext2D,
    sprite: SpriteSingle,
    cx: number,
    bottomY: number,
    flipX = 1,
    scale = 1
  ): boolean {
    if (!sprite.ready || !sprite.img || typeof ctx.drawImage !== 'function') return false
    const dw = Math.round(sprite.w * scale)
    const dh = Math.round(sprite.h * scale)
    const pad = Math.round(sprite.footPad * scale)
    const dx = Math.round(cx)
    const dy = Math.round(bottomY + pad)
    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.translate(dx, dy)
    if (flipX < 0) ctx.scale(-1, 1)
    ctx.drawImage(sprite.img, 0, 0, sprite.w, sprite.h, -Math.round(dw / 2), -dh, dw, dh)
    ctx.restore()
    return true
  }
}
