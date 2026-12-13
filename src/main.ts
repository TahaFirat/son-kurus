import { storageOK } from './core/SaveManager.js'
import { PixelStreet } from './graphics/PixelStreet.js'
import { block, GameEngine } from './core/GameEngine.js'
import { ProceduralAudio } from './audio/ProceduralAudio.js'
import type { Scene25D } from './graphics/Scene25D.js'
import { UIManager } from './ui/UIManager.js'


const app = document.getElementById('stage') as HTMLElement
const notice = document.getElementById('notice') as HTMLElement

const engine = new GameEngine()
const audio = new ProceduralAudio()
const ui = new UIManager(engine, undefined, audio, notice)
let scene: Scene25D | PixelStreet = new PixelStreet(app,engine.pixel)
ui.streetPoint=fraction=>scene.worldX(fraction)
ui.walkerAt=(x,y)=>scene instanceof PixelStreet?scene.walkerAt(x,y,engine):undefined
if(!engine.pixel) app.classList.add('warming')
let closed = false
let loading = false

async function enable3D() {
  if (loading || engine.pixel) return
  loading = true
  let candidate: Scene25D | undefined
  try {
    if (!window.WebGL2RenderingContext) throw new Error()
    const { Scene25D } = await import('./graphics/Scene25D.js')
    if (closed || engine.pixel) return
    const view = candidate = new Scene25D(app)
    view.quality = engine.meta.quality
    view.resize()
    view.renderer.domElement.addEventListener('webglcontextlost', () => {
      if (closed || scene !== view) return
      engine.pixel = true
      engine.revision++
      engine.tell('3B bağlantısı kesildi. Piksel görünümünde devam edebilirsin.')
    }, {once:true})
    view.still=motion.matches
    view.update(0, engine)
    scene.dispose()
    scene = view
    paceLow=paceHigh=0
    frames=fpsClock=0
    last=performance.now()
    debug.engine = 'three_webgl'
    debug.webglActive = true
  } catch {
    candidate?.dispose()
    engine.pixel = true
    engine.revision++
    engine.tell("3B açılamadı. Piksel görünümü etkin.")
    for (const canvas of app.querySelectorAll('canvas')) {
      if (canvas !== scene.renderer?.domElement && (!(scene instanceof PixelStreet) || canvas !== scene.canvas)) canvas.remove()
    }
  } finally {
    app.classList.remove('warming')
    loading = false
  }
}

engine.sound = (name: string) => {
  if(name==='driveLeft'||name==='driveRight')ui.traffic(name)
  audio.play(name)
}
audio.music = engine.meta.music
audio.muted = engine.meta.mute
scene.quality = engine.meta.quality

const unlock = () => {
  if (closed || document.hidden) return
  if (!audio.unlock()) return
  mixKey=''
  rain=-1
  audio.setMusic(engine.meta.music)
}
window.addEventListener('pointerdown', unlock)
window.addEventListener('keydown', unlock)

function resetInput() {
  ui.resetControls()
}
window.addEventListener('resize', resetInput)
window.addEventListener('blur', resetInput)
document.addEventListener('visibilitychange', () => {
  audio.setHidden(document.hidden)
  last = performance.now()
  frames = fpsClock = 0
  if (document.hidden) {
    resetInput()
    engine.checkpoint()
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
  portrait: false,
  playerPos: { x: 0, y: 0, z: 0 }
}
;(window as unknown as { __GAME_DEBUG__: typeof debug }).__GAME_DEBUG__ = debug

let last = performance.now()

let frames = 0
let fpsClock = 0
let paceLow=0, paceHigh=0


const motion=matchMedia('(prefers-reduced-motion: reduce)')
let mixKey=''
let rain = -1
let distance = 0
let previous = engine.state
function frame(now: number) {
  animation = requestAnimationFrame(frame)
  const raw = (now - last) / 1000
  last = now
  if(document.hidden)return
  // Sekme geri geldiğinde dev sıçramayı engelle
  const dt = Math.min(Math.max(raw, 0), 0.05)

  ui.input()
  if(audio.muted!==engine.meta.mute || audio.music!==engine.meta.music){
    audio.setMuted(engine.meta.mute)
    audio.setMusic(engine.meta.music)
    rain=-1
  }
  const speaking=engine.state==='BUILDING_MODAL'
  const menu=['MENU','SETTINGS','STORIES','ORIGIN_SELECT'].includes(engine.state)
  audio.soundscape=menu?'day':engine.weather?'rain':
    engine.state==='NIGHT_EVENT'||engine.p.time>=1140||engine.p.time<360?'night':'day'
  const mix=ui.mix.join(',')+speaking
  if(mix!==mixKey){audio.setMix(ui.mix,speaking);mixKey=mix}
  const level=menu?0:[0,1,.45,.15][engine.weather]
  if(level!==rain){
    audio.setRain(level)
    rain=level
  }
  if(engine.state!==previous){
    if(engine.state==='NIGHT_EVENT')audio.play('ferry')
    if(engine.state==='BUILDING_MODAL'&&engine.panel==='door')audio.play('door')
    previous=engine.state
  }
  distance+=Math.abs(engine.speed)*dt
  if(distance>=1.4){audio.play('step');distance%=1.4}
  if (scene.quality !== engine.meta.quality) {
    scene.quality = engine.meta.quality
    scene.resize()
  }

  engine.tick(dt)

  if(engine.pixel && !(scene instanceof PixelStreet)){
    scene.dispose()
    scene = new PixelStreet(app,!engine.notice.startsWith('3B'))
    scene.quality = engine.meta.quality
    scene.resize()
    debug.engine='canvas2d'
    debug.webglActive=false
  }else if(!engine.pixel && scene instanceof PixelStreet && !loading){
    void enable3D()
  }
  audio.updateTraffic(engine.traffic,engine.p.x,engine.speed,engine.state==='PLAYING'||speaking,speaking&&engine.panel==='door')
  scene.still=motion.matches
  if(!loading || engine.pixel || !(scene instanceof PixelStreet)) scene.update(dt, engine)
  ui.update()

  frames++
  fpsClock += raw
  if (fpsClock >= 0.5) {
    debug.fps = Math.round(frames / fpsClock)
    // Tek yavaş karede aynayı kapatıp açmak görüntünün parlamasına yol açar.
    paceLow=debug.fps<30 ? paceLow+1 : 0
    paceHigh=debug.fps>48 ? paceHigh+1 : 0
    if(motion.matches || paceLow>=3) scene.reduced=true
    else if(paceHigh>=8) scene.reduced=false
    frames = 0
    fpsClock = 0
  }

  const info = scene.renderer?.info.render
  // Piksel görünümü de WebGL ile ölçeklenebilir.
  debug.view = scene instanceof PixelStreet ? 'pixel' : 'scene25d'
  debug.projection = scene instanceof PixelStreet?'pixel':engine.sideView?'orthographic':'perspective'
  debug.webglActive = !!info
  debug.engine = info ? 'three_webgl' : 'canvas2d'
  const p = engine.p
  debug.state = engine.state
  debug.site = engine.site
  debug.panel = engine.state==='BUILDING_MODAL'?engine.panel:''
  const saved = engine.saved
  const checkpoint = debug.checkpoint
  checkpoint.status = !storageOK?'pending':engine.unreadable?'invalid':saved.seed?'saved':'missing'
  const persisted = checkpoint.status==='saved'
  checkpoint.day = persisted?saved.day:0
  checkpoint.minutes = persisted?Math.floor(saved.time):0
  checkpoint.block = persisted?block(saved.x)+1:0
  checkpoint.catDecision = persisted?saved.catDecision:0
  debug.drawCalls = info?.calls ?? 0
  debug.triangles = info?.triangles ?? 0
  debug.modelStatus = scene instanceof PixelStreet ? 'inactive' : scene.modelStatus
  debug.glbModelsLoaded = scene instanceof PixelStreet ? 0 : scene.glbModelsLoaded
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
void enable3D()

window.addEventListener('pagehide', event => {
  resetInput()
  if(!document.hidden)engine.checkpoint()
  if (event.persisted) return
  closed = true
  cancelAnimationFrame(animation)
  scene.dispose()
  audio.dispose()
})

export { engine, scene, ui, audio }
