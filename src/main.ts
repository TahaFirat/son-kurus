import { storageOK } from './core/SaveManager.js'
import { PixelStreet } from './graphics/PixelStreet.js'
import { block, GameEngine } from './core/GameEngine.js'
import { ProceduralAudio } from './audio/ProceduralAudio.js'
import { UIManager } from './ui/UIManager.js'

const app = document.getElementById('stage') as HTMLElement
const notice = document.getElementById('notice') as HTMLElement
const popups = document.getElementById('popups') as HTMLElement | null

const engine = new GameEngine()
const audio = new ProceduralAudio()
const ui = new UIManager(engine, audio, notice)
const scene = new PixelStreet(app, false)
ui.streetPoint = fraction => scene.worldX(fraction)
ui.walkerAt = (x, y) => scene.walkerAt(x, y, engine)
let closed = false

engine.sound = (name: string) => {
  if (name === 'driveLeft' || name === 'driveRight') ui.traffic(name)
  audio.play(name)
}
audio.music = engine.meta.music
audio.muted = engine.meta.mute
// Her cihazda birebir aynı, sade, akıcı ve sabit piksel görünümü (grafik kalitesi değişmez)
scene.quality = 1
scene.reduced = false

const unlock = () => {
  if (closed || document.hidden) return
  if (!audio.unlock()) return
  lastMix0 = -1
  rain = -1
  audio.setMusic(engine.meta.music)
}
window.addEventListener('pointerdown', unlock)
window.addEventListener('keydown', unlock)

const MENU_STATES = new Set(['MENU', 'ORIGIN_SELECT', 'SETTINGS', 'STORIES'])
let viewW = innerWidth
let viewH = innerHeight

function resetInput() {
  ui.resetControls()
}
window.addEventListener('resize', () => {
  viewW = innerWidth
  viewH = innerHeight
  modalPainted = false
  resetInput()
})
window.addEventListener('blur', resetInput)
document.addEventListener('visibilitychange', () => {
  audio.setHidden(document.hidden)
  last = performance.now()
  frames = fpsClock = 0
  if (document.hidden) {
    resetInput()
    engine.checkpoint()
    if (animation) {
      cancelAnimationFrame(animation)
      animation = 0
    }
  } else if (!closed && !animation) {
    animation = requestAnimationFrame(frame)
  }
})

/* ---------- Test kancası ---------- */
const debug = {
  release: document.querySelector<HTMLMetaElement>('meta[name="game-release"]')?.content ?? 'dev',
  checkpoint: { status: 'missing', day: 0, minutes: 0, block: 0, catDecision: 0 },
  site: '',
  panel: '',
  view: 'pixel',
  state: 'MENU',
  engine: 'canvas2d',
  webglActive: false,
  drawCalls: 0,
  triangles: 0,
  projection: 'pixel',
  modelStatus: 'inactive',
  glbModelsLoaded: 0,
  entities: 0,
  customers: 0,
  score: 0,
  coins: 0,
  lives: 0,
  day: 1,
  fps: 60,
  frameMs: 0,
  effectiveQuality: 1,
  portrait: false,
  playerPos: { x: 0, y: 0, z: 0 }
}
;(window as unknown as { __GAME_DEBUG__: typeof debug }).__GAME_DEBUG__ = debug

let last = performance.now()
let lastRender = 0
let frames = 0
let fpsClock = 0
let workSum = 0
let modalPainted = false

let lastMix0 = -1, lastMix1 = -1, lastMix2 = -1, lastMix3 = -1
let lastSpeaking = false
let rain = -1
let previous = engine.state
let lastRev = -1

const popupNodes = new Map<number, HTMLElement>()
const activePopupIds = new Set<number>()
function syncPopups() {
  if (!popups) return
  if (engine.state !== 'PLAYING' || !engine.floatingPopups.length) {
    if (popupNodes.size) {
      popupNodes.clear()
      popups.replaceChildren()
    }
    return
  }
  activePopupIds.clear()
  for (const pop of engine.floatingPopups) activePopupIds.add(pop.id)
  for (const [id, node] of popupNodes) {
    if (!activePopupIds.has(id)) {
      node.remove()
      popupNodes.delete(id)
    }
  }
  const baseTop = engine.warmTimer || engine.rummageTimer ? 41 : viewW < 680 ? 58 : 54
  for (const pop of engine.floatingPopups) {
    let el = popupNodes.get(pop.id)
    if (!el) {
      el = document.createElement('div')
      el.className = 'floatPop' + (pop.positive ? '' : ' warn')
      el.textContent = pop.text
      el.style.left = '50%'
      el.style.top = baseTop + '%'
      el.style.willChange = 'transform, opacity'
      popups.appendChild(el)
      popupNodes.set(pop.id, el)
    }
    const progress = Math.min(1, pop.age / 2.1)
    const offsetPx = Math.max(-180, Math.min(180, (pop.x - engine.p.x) * 38))
    const liftPx = -progress * viewH * 0.09
    el.style.transform = `translate3d(calc(-50% + ${offsetPx.toFixed(0)}px), ${liftPx.toFixed(1)}px, 0)`
    el.style.opacity = (Math.max(0, 1 - Math.max(0, progress - 0.55) / 0.45)).toFixed(2)
  }
}

function frame(now: number) {
  if (closed || document.hidden) { animation = 0; return }
  animation = requestAnimationFrame(frame)
  const workStart = performance.now()
  const raw = (now - last) / 1000
  const st = engine.state
  const inModal = st === 'PAUSED' || st === 'CAREER' || st === 'BAG' || st === 'SKILLS' || st === 'ORIGIN_SELECT' || st === 'SETTINGS' || st === 'STORIES' || st === 'NIGHT_EVENT' || st === 'DAY_SUMMARY' || st === 'VICTORY' || st === 'GAME_OVER' || (st === 'BUILDING_MODAL' && engine.panel !== 'fishing' && engine.panel !== 'store' && !engine.indoorsAtHome)
  const stateChanged = st !== previous || engine.revision !== lastRev
  // 60Hz telefon/tabletlerde tam 60 FPS, 120Hz/144Hz ekranlarda pil koruyan akıcı 60–72 FPS tavanı (13.5 ms)
  if (!stateChanged) {
    if (inModal && modalPainted && now - lastRender < 250) return
    if (!inModal && now - lastRender < 13.5) return
  }
  lastRender = now
  lastRev = engine.revision
  last = now
  const dt = Math.min(Math.max(raw, 0), 0.05)

  ui.input()
  if (audio.muted !== engine.meta.mute || audio.music !== engine.meta.music) {
    audio.setMuted(engine.meta.mute)
    audio.setMusic(engine.meta.music)
    rain = -1
  }
  const speaking = engine.state === 'BUILDING_MODAL'
  const menu = MENU_STATES.has(engine.state)
  audio.soundscape = menu ? 'rain' : engine.weather ? 'rain' :
    engine.state === 'NIGHT_EVENT' || engine.p.time >= 1140 || engine.p.time < 360 ? 'night' : 'day'
  const m = ui.mix
  if (m[0] !== lastMix0 || m[1] !== lastMix1 || m[2] !== lastMix2 || m[3] !== lastMix3 || speaking !== lastSpeaking) {
    audio.setMix(m, speaking)
    lastMix0 = m[0]; lastMix1 = m[1]; lastMix2 = m[2]; lastMix3 = m[3]; lastSpeaking = speaking
  }
  const level = menu ? 0.35 : [0, 1, 0.45, 0.18][engine.weather]
  if (level !== rain) {
    audio.setRain(level)
    rain = level
  }
  if (engine.state !== previous) {
    if (engine.state === 'NIGHT_EVENT') audio.play('ferry')
    if (engine.state === 'BUILDING_MODAL' && engine.panel === 'door') audio.play('door')
    previous = engine.state
    modalPainted = false
  }

  engine.tick(dt)

  const indoors = speaking && engine.panel === 'door'
  audio.updateTraffic(engine.traffic, engine.p.x, engine.speed, engine.state === 'PLAYING' || speaking, indoors)
  audio.updateAmbience(dt, {
    weather: menu ? 1 : engine.weather,
    wind: engine.wind,
    exposed: engine.exposed,
    indoors,
    sheltered: engine.sheltered,
    nearFire: engine.nearLitFire,
    tier: engine.tier,
    wet: engine.traffic.wetness > 0.15,
    menu
  })

  // Tam ekran pencere açıkken arkadaki sokak canvas'ını sürekli yeniden çizme (pil ve ısı %0 yük!)
  scene.still = false
  if (!inModal || !modalPainted || stateChanged) {
    scene.update(dt, engine)
    if (inModal) modalPainted = true
  }
  ui.update()
  syncPopups()

  workSum += performance.now() - workStart
  frames++
  fpsClock += raw
  if (fpsClock >= 0.5) {
    debug.fps = Math.round(frames / fpsClock)
    const avgMs = workSum / Math.max(1, frames)
    debug.frameMs = Math.round(avgMs * 10) / 10
    frames = 0
    fpsClock = 0
    workSum = 0
  }

  const p = engine.p
  debug.state = engine.state
  debug.site = engine.site
  debug.panel = engine.state === 'BUILDING_MODAL' ? engine.panel : ''
  debug.webglActive = scene.webglActive
  debug.engine = scene.webglActive ? 'webgl2' : 'canvas2d'
  debug.effectiveQuality = 1
  const saved = engine.saved
  const checkpoint = debug.checkpoint
  checkpoint.status = !storageOK ? 'pending' : engine.unreadable ? 'invalid' : saved.seed ? 'saved' : 'missing'
  const persisted = checkpoint.status === 'saved'
  checkpoint.day = persisted ? saved.day : 0
  checkpoint.minutes = persisted ? Math.floor(saved.time) : 0
  checkpoint.block = persisted ? block(saved.x) + 1 : 0
  checkpoint.catDecision = persisted ? saved.catDecision : 0
  debug.entities = scene.entityCount
  debug.customers = scene.pedestrianCount
  debug.portrait = viewH > viewW
  if (p) {
    debug.score = p.earned
    debug.coins = p.cash
    debug.lives = Math.round(p.stats[2])
    debug.day = p.day
    debug.playerPos.x = p.x
  }
}

let animation = requestAnimationFrame(frame)

window.addEventListener('pagehide', event => {
  resetInput()
  if (!document.hidden) engine.checkpoint()
  if (event.persisted) return
  closed = true
  cancelAnimationFrame(animation)
  scene.dispose()
  audio.dispose()
})

export { engine, scene, ui, audio }
