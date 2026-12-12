import * as THREE from 'three'
import { GameEngine } from './core/GameEngine'
import { ProceduralAudio } from './audio/ProceduralAudio'
import { Scene25D } from './graphics/Scene25D'
import { UIManager } from './ui/UIManager'
import './styles/ui.css'

const app = document.getElementById('app') as HTMLElement
const notice = document.getElementById('notice') as HTMLElement
const rotate = document.getElementById('rotate') as HTMLElement

const engine = new GameEngine()
const audio = new ProceduralAudio()
const scene = new Scene25D(app)
const ui = new UIManager(engine, scene, audio, notice)

engine.sound = (name: string) => audio.play(name)
audio.music = engine.meta.music
audio.muted = engine.meta.mute
scene.quality = engine.meta.quality

const unlock = () => {
  audio.unlock()
  audio.music = engine.meta.music
  window.removeEventListener('pointerdown', unlock)
  window.removeEventListener('keydown', unlock)
}
window.addEventListener('pointerdown', unlock)
window.addEventListener('keydown', unlock)

const keys = new Set<string>()
const KEYMAP: Record<string, string> = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'action', KeyE: 'action',
  KeyF: 'interact', Enter: 'interact',
  Escape: 'pause', KeyP: 'pause',
  KeyB: 'bag', KeyK: 'skills', KeyM: 'mute'
}

window.addEventListener('keydown', (e) => {
  const k = KEYMAP[e.code]
  if (!k) return
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  if (keys.has(k)) return
  keys.add(k)
  ui.press(k)
})
window.addEventListener('keyup', (e) => {
  const k = KEYMAP[e.code]
  if (k) keys.delete(k)
})
window.addEventListener('blur', () => keys.clear())

/* ---------- Yönlendirme (portre / yatay) ---------- */
let portrait = false
const syncOrientation = () => {
  const w = window.innerWidth
  const h = window.innerHeight
  portrait = h > w * 1.02
  rotate.classList.toggle('show', portrait)
  document.body.classList.toggle('portrait', portrait)
  // Yön değişiminde tuşlar takılı kalmasın
  keys.clear()
  ui.release()
  scene.resize()
}
window.addEventListener('resize', syncOrientation)
window.addEventListener('orientationchange', () => setTimeout(syncOrientation, 120))
if (screen.orientation) {
  screen.orientation.addEventListener('change', () => setTimeout(syncOrientation, 120))
}
syncOrientation()

/* ---------- Görünürlük: sekme arkaplana düşünce duraklat ---------- */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    keys.clear()
    ui.release()
    if (engine.state === 'PLAYING') engine.go('PAUSED')
  }
})

/* ---------- Test kancası ---------- */
const debug = {
  state: 'MENU',
  engine: 'three_webgl',
  webglActive: true,
  drawCalls: 0,
  triangles: 0,
  glbModelsLoaded: 0,
  entities: 0,
  customers: 0,
  score: 0,
  coins: 0,
  lives: 0,
  day: 1,
  fps: 60,
  portrait: false,
  playerPos: { x: 0, y: 0, z: 0 }
}
;(window as unknown as { __GAME_DEBUG__: typeof debug }).__GAME_DEBUG__ = debug

let last = performance.now()
let acc = 0
let frames = 0
let fpsClock = 0
const FIXED = 1 / 60

function frame(now: number) {
  requestAnimationFrame(frame)
  const raw = (now - last) / 1000
  last = now
  // Sekme geri geldiğinde dev sıçramayı engelle
  const dt = Math.min(Math.max(raw, 0), 0.05)

  const axis = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0)
  engine.axis = axis || ui.touchAxis

  acc += dt
  let guard = 0
  while (acc >= FIXED && guard++ < 5) {
    engine.tick(FIXED)
    acc -= FIXED
  }
  if (guard >= 5) acc = 0

  scene.update(dt, engine)
  ui.sync()

  frames++
  fpsClock += dt
  if (fpsClock >= 0.5) {
    debug.fps = Math.round(frames / fpsClock)
    frames = 0
    fpsClock = 0
  }

  const info = scene.renderer.info.render
  const p = engine.p
  debug.state = engine.state
  debug.drawCalls = info.calls
  debug.triangles = info.triangles
  debug.entities = scene.entityCount
  debug.customers = scene.pedestrianCount
  debug.portrait = portrait
  if (p) {
    debug.score = p.earned
    debug.coins = p.cash
    debug.lives = Math.round(p.stats[2])
    debug.day = p.day
    debug.playerPos = { x: p.x, y: 0, z: 0 }
  }
}

requestAnimationFrame(frame)

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    scene.dispose()
    audio.dispose()
  })
}

export { engine, scene, ui, audio, THREE }
