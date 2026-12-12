import * as THREE from 'three'
import { GameEngine } from './core/GameEngine'
import { ProceduralAudio } from './audio/ProceduralAudio'
import { Scene25D } from './graphics/Scene25D'
import { UIManager } from './ui/UIManager'
import './styles/ui.css'

const app = document.getElementById('stage') as HTMLElement
const notice = document.getElementById('notice') as HTMLElement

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

function resetInput() {
  ui.keys.clear()
  ui.release()
}
window.addEventListener('resize', resetInput)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    resetInput()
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
  animation = requestAnimationFrame(frame)
  const raw = (now - last) / 1000
  last = now
  // Sekme geri geldiğinde dev sıçramayı engelle
  const dt = Math.min(Math.max(raw, 0), 0.05)

  ui.input()
  audio.music = engine.meta.music
  audio.muted = engine.meta.mute
  if (scene.quality !== engine.meta.quality) {
    scene.quality = engine.meta.quality
    scene.resize()
  }

  acc += dt
  let guard = 0
  while (acc >= FIXED && guard++ < 5) {
    engine.tick(FIXED)
    acc -= FIXED
  }
  if (guard >= 5) acc = 0

  scene.update(dt, engine)
  ui.update(scene)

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
  debug.portrait = innerHeight > innerWidth
  if (p) {
    debug.score = p.earned
    debug.coins = p.cash
    debug.lives = Math.round(p.stats[2])
    debug.day = p.day
    debug.playerPos = { x: p.x, y: 0, z: 0 }
  }
}

let animation = requestAnimationFrame(frame)

window.addEventListener('pagehide', event => {
  if (event.persisted) return
  cancelAnimationFrame(animation)
  scene.dispose()
  audio.dispose()
})

export { engine, scene, ui, audio, THREE }
