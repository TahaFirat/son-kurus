import { Notebook } from './Notebook.js'
import {recall} from '../core/Friends.js'
import { dailyEvent,dailyTask,morningNews } from '../core/Daily.js'
import { dialogue, portrait } from './Dialogue.js'
import { apartment } from './Apartment.js'
import { pierArt,storeArt } from './Venues.js'
import { anchors,roles,products,fishNames,prices } from '../core/Activities.js'
import { furnishings } from '../data/GameContent.js'
import { gearIcon, itemIcon, journeyVignette, originArt, pixelIcon, titleCrest, weatherIcon, type PixelIcon } from './PixelArtUI.js'
import { isStop, clock, GameEngine, type Action, type State } from '../core/GameEngine.js'
import { MAX_ACTIVE_PERKS, PERKS, PERK_CATEGORIES, perkById, type PerkCategory } from '../core/Perks.js'
import { buildings, businesses, gear, healthLabels, housingTiers, items, jobTiers, MAX_RENTALS, nights, origins, postures, RENTAL_COST, RENTAL_DAILY_INCOME, skills, stats, tiers, traits, wardrobes, weather } from '../data/GameContent.js'
import { storageOK, write, read } from '../core/SaveManager.js'

type Icon = PixelIcon
function icon(k: Icon) {
  return pixelIcon(k)
}
const $ = (id: string) => document.getElementById(id)!
const sign = (n: number) => Math.round(n).toLocaleString('tr-TR')

export class UIManager {
  book = new Notebook()
  private pauseTab: 'main' | 'audio' | 'goals' | 'help' = 'main'
  private careerTab: 'overview' | 'market' | 'empire' = 'overview'
  private lastCash = -1
  private lastMiniSeq = 0
  private lastWeather = -1
  private lastNight = -1
  private saveNote = ''
  private domCache = new Map<string, HTMLElement>()
  private askLabelEl?: HTMLElement | null
  private askBtnEl?: HTMLElement | null
  private walkLabelEl?: HTMLElement | null
  private hasGamepad = true
  private lastHudAt = -Infinity
  private lastHudRev = -1
  private lastHudZone = -1
  private lastHudSite = ''
  private el(id: string) {
    let node = this.domCache.get(id)
    if (!node) {
      node = $(id)
      if (node) this.domCache.set(id, node)
    }
    return node
  }
  private returnIndex = ''
  private lastChoice = -Infinity
  private get confirming() { return performance.now() - this.lastChoice < 280 }
  private reveal = read('reveal', false)
  private line?: { node: HTMLElement; text: string; start: number }
  private completeLine() {
    if (!this.line) return false
    this.line.node.textContent = this.line.text
    this.line = undefined
    return true
  }
  private showReply(reply: HTMLElement) {
    this.g.sound('voice')
    const text = reply.textContent || ''
    reply.removeAttribute('aria-live')
    const spoken = document.createElement('span')
    spoken.className = 'sr-only'
    spoken.textContent = text
    const visible = document.createElement('span')
    visible.setAttribute('aria-hidden', 'true')
    visible.textContent = text
    reply.replaceChildren(spoken, visible)
    if (this.reveal && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.line = { node: visible, text, start: performance.now() }
      visible.textContent = ''
    }
  }
  private neutral = false
  mix = [...read('mix', [65, 75, 70]), read('musicLevel', 55)].map(v => Math.max(0, Math.min(100, v)))
  joySize = Math.max(0, Math.min(3, Math.round(Number(read('joySize', 1)) || 1)))
  private applyJoyScale() {
    if (typeof document === 'undefined' || !document.documentElement?.style?.setProperty) return
    const scale = [0.85, 1.08, 1.32, 1.6][this.joySize] ?? 1.08
    document.documentElement.style.setProperty('--joy-scale', String(scale))
  }
  private get isTouch() {
    return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
  }
  private controlSettings() {
    const labels = ['Küçük', 'Orta', 'Büyük', 'Dev']
    const zooms = ['Uzak', 'Orta', 'Yakın']
    return '<div class="joySizeGroup"><small>Dokunmatik Joystick Boyutu</small><div class="row joySizeRow">' +
      labels.map((lbl, idx) =>
        this.btn(lbl, () => {
          this.joySize = idx
          write('joySize', idx)
          this.applyJoyScale()
          this.g.revision++
        }, undefined, this.joySize === idx ? 'selected' : '')
      ).join('') + '</div></div>' +
      '<div class="joySizeGroup"><small>Kamera Mesafesi</small><div class="row zoomSettingRow">' +
      zooms.map((lbl, idx) =>
        this.btn(lbl, () => {
          this.g.zoom = idx
          write('streetZoom', idx)
          this.updateZoom()
          this.g.revision++
        }, undefined, this.g.zoom === idx ? 'selected' : '')
      ).join('') + '</div></div>'
  }
  resetControls() {
    this.g.activities.dx=this.g.activities.dy=0
    this.grab=undefined
    this.g.axis = this.g.speed = 0
    this.g.running = false
    this.g.pan = 0
    this.scout = undefined
    this.pad = true
    this.hasGamepad = true
    this.keys.clear()
    this.release()
    this.neutral = true
  }
  private newGame() {
    this.ask = this.g.canContinue || this.g.unreadable
    this.g.go('ORIGIN_SELECT')
  }
  openPage(page: 'map' | 'journal') {
    if (page === 'map') this.book.mapDistrict = this.g.district
    this.book.page = page
    if (page === 'journal') this.book.selected = -1
    this.g.go('PAUSED')
  }
  g: GameEngine
  app = $('app')
  last = ''
  handlers: (() => void)[] = []
  keys = new Set<string>()
  stick = 0
  pointer = -1
  pad = false
  ask = false
  actionKey = ''
  base = 0
  audio?: unknown
  noticeEl?: HTMLElement

  constructor(game: GameEngine, audio?: unknown, notice?: HTMLElement) {
    this.g = game
    this.audio = audio
    this.noticeEl = notice
    this.app.tabIndex = -1
    this.applyJoyScale()
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('gamepadconnected', () => { this.hasGamepad = true })
      window.addEventListener('gamepaddisconnected', () => {
        try { this.hasGamepad = !!navigator.getGamepads?.().some(Boolean) } catch { this.hasGamepad = false }
      })
    }
    this.app.addEventListener('input', e => {
      const slider = e.target as HTMLInputElement
      if (slider.dataset.channel === undefined) return
      const channel = Number(slider.dataset.channel)
      if (!Number.isInteger(channel) || channel < 0 || channel >= this.mix.length || !Number.isFinite(slider.valueAsNumber)) return
      this.mix[channel] = Math.max(0, Math.min(100, slider.valueAsNumber))
      if (channel === 3) write('musicLevel', this.mix[3])
      else write('mix', this.mix.slice(0, 3))
      const value = slider.nextElementSibling
      if (value) value.textContent = '%' + this.mix[channel]
    })
    this.app.addEventListener('wheel', e => {
      if (game.state !== 'PLAYING' || e.ctrlKey || !e.deltaY) return
      e.preventDefault()
      if (performance.now() - this.zoomTime < 175) return
      this.zoomTime = performance.now()
      this.changeZoom(e.deltaY < 0 ? 1 : -1)
    }, { passive: false })
    this.app.addEventListener('click', e => {
      const btn = (e.target as Element).closest('button')
      if (!btn && game.state === 'PLAYING' && e.target === this.app && this.streetPoint) {
        if (this.suppressTap) { this.suppressTap = false; return }
        const fraction = e.clientX / Math.max(1, innerWidth)
        const person = this.walkerAt?.(fraction, e.clientY / Math.max(1, innerHeight))
        if (person !== undefined) {
          game.requestHelp(person)
          this.sync()
          return
        }
        const x = this.streetPoint(fraction)
        const door = Math.round(x / 12) * 12
        game.walkTo(Math.abs(x - door) < 1.3 ? door : x)
        return
      }
      if ((e.target as Element).closest('.reply,.answers') && this.completeLine()) { this.lastChoice = performance.now(); return }
      if (btn && !btn.disabled) {
        if (this.confirming && (btn.closest('.answers,.night_event,#actions') || e.detail > 1)) return
        const answer = btn.closest('.answers')
        if (btn.closest('.night_event') || (answer && (!btn.classList.contains('quest') || e.detail > 0))) this.lastChoice = performance.now()
        if (game.state === 'PLAYING' || game.state === 'MENU') this.returnIndex = btn.dataset.i ?? ''
        game.sound('tap')
        this.handlers[Number(btn.dataset.i)]?.()
        this.sync()
      }
    })
    window.addEventListener('keydown', e => {
      if(game.state==='BUILDING_MODAL'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
        const a=game.activities
        if((game.indoorsAtHome||game.panel==='store')&&['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyE'].includes(e.code)){
          e.preventDefault()
          if(e.code==='KeyE'){if(!e.repeat){a.interact(game);this.sync()}}
          else {this.keys.add(e.code);a.target=undefined}
          return
        }
        if(game.panel==='fishing'&&['Space','KeyE'].includes(e.code)){
          e.preventDefault()
          if(!e.repeat){a.cast(game);this.sync()}
          return
        }
      }
      if (e.repeat) { if (['Space', 'Enter', 'KeyE', 'NumpadEnter'].includes(e.code)) e.preventDefault(); return }
      if (['Space', 'Enter', 'KeyE', 'NumpadEnter'].includes(e.code)) {
        if (this.confirming) { e.preventDefault(); return }
        if (this.completeLine()) { this.lastChoice = performance.now(); e.preventDefault(); return }
      }
      if (e.code === 'Tab' && game.state !== 'PLAYING') {
        const controls = [...this.app.querySelectorAll<HTMLElement>('button:enabled,input,summary')].filter(el => el.getClientRects().length)
        const next = controls.indexOf(document.activeElement as HTMLElement) + (e.shiftKey ? -1 : 1)
        if (next < 0 || next >= controls.length) { e.preventDefault(); controls[e.shiftKey ? controls.length - 1 : 0]?.focus() }
        return
      }
      if (game.state === 'MINIGAME' && ['Space', 'Enter'].includes(e.code)) { e.preventDefault(); game.tap(); return }
      if (e.code === 'Space' && (e.target as Element)?.closest?.('button,summary')) return
      if (game.state === 'PLAYING') {
        if(e.code==='KeyP'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){game.visitVenue(-1);this.sync();return}
        if (['Equal', 'NumpadAdd', 'Minus', 'NumpadSubtract', 'Digit0'].includes(e.code) && !e.ctrlKey && !e.metaKey) {
          e.preventDefault()
          this.changeZoom(e.code === 'Digit0' ? 0 : ['Equal', 'NumpadAdd'].includes(e.code) ? 1 : -1)
          return
        }
        if (e.code === 'KeyB' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); game.toggleBegging(); this.sync(); return }
        if (e.code === 'KeyC' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); game.cyclePosture(); this.sync(); return }
        if (e.code === 'KeyG' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); game.toggleStreetSleep(); this.sync(); return }
        if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); game.rummageBin(e.shiftKey); this.sync(); return }
        if (e.code === 'KeyT' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); game.tendFire(); this.sync(); return }
        if (e.code === 'KeyK' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); game.go('CAREER'); this.sync(); return }
        if (e.code === 'KeyI' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); game.go('BAG'); this.sync(); return }
        if (e.code === 'Escape' && game.walkingTo !== null) { game.stopWalking(); return }
        if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') e.preventDefault()
        this.keys.add(e.code)
        this.returnIndex = ''
      }
      if (e.code === 'Escape' && this.book.page === 'journal' && this.book.selected >= 0 && innerWidth < 768) {
        this.book.selected = -1; game.revision++; this.sync(); return
      }
      if (game.state === 'PAUSED' && ((e.code === 'KeyM' && this.book.page === 'map') || (e.code === 'KeyJ' && this.book.page === 'journal'))) {
        game.go('PLAYING'); this.sync(); return
      }
      if (game.state === 'CAREER' && e.code === 'KeyK') {
        game.go('PLAYING'); this.sync(); return
      }
      if (game.state === 'BAG' && e.code === 'KeyI') {
        game.go('PLAYING'); this.sync(); return
      }
      if (game.state === 'BUILDING_MODAL' && game.panel === 'journey' && e.code === 'KeyQ') {
        game.go('PLAYING'); this.sync(); return
      }
      if(game.state==='PLAYING'&&!game.p.endless&&e.code==='KeyQ'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
        game.panel='journey';game.go('BUILDING_MODAL');this.sync();return
      }
      if (game.state === 'PLAYING' && e.code === 'KeyH' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        game.requestHelp()
        this.sync()
        return
      }
      if (game.state === 'PLAYING' && ['KeyM', 'KeyJ'].includes(e.code)) {
        this.openPage(e.code === 'KeyM' ? 'map' : 'journal')
        this.sync()
        return
      }
      if (game.state === 'BUILDING_MODAL') {
        if (e.code === 'Escape' && ['advice', 'delivery', 'cat', 'gigs'].includes(game.panel)) {
          if (game.site === 'stop') { game.go('PLAYING'); this.sync(); return }
          this.talk('door')
          return
        }
        if (/^Digit[1-9]$/.test(e.code)) {
          const choice = this.app.querySelectorAll<HTMLButtonElement>('.answers button')[Number(e.key) - 1]
          choice?.click()
          return
        }
      }
      if (e.code === 'Escape' && ['ORIGIN_SELECT', 'SETTINGS', 'STORIES'].includes(game.state)) {
        game.go('MENU'); this.sync(); return
      }
      if (e.code === 'Escape') {
        if (game.state === 'PLAYING') game.go('PAUSED')
        else if (['PAUSED', 'BAG', 'SKILLS', 'CAREER', 'BUILDING_MODAL'].includes(game.state)) game.go('PLAYING')
      }
      if (e.code === 'Space' || e.code === 'KeyE' || (!e.code && e.key?.toLowerCase() === 'e')) {
        e.preventDefault()
        if (game.state === 'PLAYING') game.nearby()[0]?.[1]()
        else if (game.state === 'MENU') { if (game.unreadable) this.newGame(); else if (game.canContinue) game.resume(); else game.start(0) }
      }
      this.sync()
    })
    window.addEventListener('keyup', e => this.keys.delete(e.code))
    window.addEventListener('blur', () => { this.resetControls(); if (game.state === 'PLAYING') game.go('PAUSED') })
    this.app.addEventListener('pointerdown', e => {
      const target = e.target as Element
      const svg=target.closest<SVGSVGElement>('.interactive svg.apartment')
      if(svg&&e.isPrimary&&e.button===0){
        const point=this.point(svg,e)
        if(!point)return
        const item=target.closest<SVGGElement>('[data-point]')
        this.grab={svg,item,id:e.pointerId,x:point.x,y:point.y,active:false}
        svg.setPointerCapture(e.pointerId)
        e.preventDefault();return
      }
      if (target === this.app && game.state === 'PLAYING' && e.button === 0 && e.isPrimary) {
        this.suppressTap = false
        this.scout = { id: e.pointerId, x: e.clientX, moved: false }
        this.app.setPointerCapture(e.pointerId)
      }
      if (target.closest('#stick')) { this.pointer = e.pointerId; $('stick').setPointerCapture(e.pointerId); this.drag(e) }
      if (target.closest('#tap')) { e.preventDefault(); if (!this.confirming) game.tap() }
    })
    this.app.addEventListener('pointermove', e => {
      const grab=this.grab
      if(grab&&grab.id===e.pointerId&&grab.item&&game.indoorsAtHome){
        const point=this.point(grab.svg,e)
        if(!point)return
        const dx=point.x-grab.x,dy=point.y-grab.y,i=Number(grab.item.dataset.point)
        if(Math.hypot(dx,dy)>2)grab.active=true
        if(grab.active){
          grab.item.setAttribute('transform','translate('+(game.p.layout[i]-anchors[i]+dx)+' '+Math.max(-8,Math.min(i===5?4:9,game.p.depths[i]+dy))+')')
          grab.item.classList.add('grabbed')
        }
        return
      }
      const drag = this.scout
      if (drag && e.pointerId === drag.id) {
        const dx = drag.x - e.clientX
        if (Math.abs(dx) > 7) drag.moved = true
        if (drag.moved) game.pan = Math.max(-0.48, Math.min(0.48, dx / Math.max(innerWidth, 1)))
      } else this.drag(e)
    })
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.app.addEventListener(k, e => {
        const id = (e as PointerEvent).pointerId
        const grab=this.grab
        if(grab&&id===grab.id){
          this.grab=undefined
          const point=this.point(grab.svg,e as PointerEvent)
          if(k==='pointerup'&&point){
            const i=grab.item?Number(grab.item.dataset.point):undefined
            if(grab.active&&i!==undefined)game.activities.moveItem(game,i,game.p.layout[i]+point.x-grab.x,game.p.depths[i]+point.y-grab.y)
            else if(i!==undefined){
              if(game.indoorsAtHome)game.activities.walk(game.p.layout[i],94,i)
              else game.activities.approach(i)
            }
            else game.activities.walk(point.x,point.y)
          }else if(grab.active)game.revision++
          this.sync();return
        }
        if (this.scout?.id === id) {
          this.suppressTap = this.scout.moved
          this.scout = undefined
          game.pan = 0
        }
        if (id !== this.pointer) return
        this.release()
        if (k !== 'pointerup') game.speed = game.axis = 0
      })
    }
    this.sync()
  }

  streetPoint?: (fraction: number) => number
  walkerAt?: (x: number, y: number) => number | undefined
  private zoomTime = -Infinity
  private scout?: { id: number; x: number; moved: boolean }
  private suppressTap = false
  private changeZoom(change: number) {
    const g = this.g
    g.zoom = change ? Math.max(0, Math.min(2, g.zoom + change)) : 1
    write('streetZoom', g.zoom)
    this.updateZoom()
  }
  private updateZoom() {
    const label = $('zoomLabel')
    if (label) label.textContent = ['Uzak', 'Orta', 'Yakın'][this.g.zoom]
    const out = $('zoomOut') as HTMLButtonElement | null, into = $('zoomIn') as HTMLButtonElement | null
    if (out) out.disabled = this.g.zoom === 0
    if (into) into.disabled = this.g.zoom === 2
  }
  release() {
    this.pointer = -1
    this.stick = 0
    if ($('thumb')) $('thumb').style.transform = ''
    $('stick')?.classList?.remove?.('left', 'right', 'dragging')
  }
  drag(e: PointerEvent) {
    const stickEl = $('stick')
    if (e.pointerId !== this.pointer || !stickEl) return
    const r = stickEl.getBoundingClientRect()
    this.stick = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width * 0.34)))
    if ($('thumb')) $('thumb').style.transform = 'translateX(' + this.stick * r.width * 0.3 + 'px)'
    stickEl.classList?.add?.('dragging')
    stickEl.classList?.toggle?.('left', this.stick < -0.18)
    stickEl.classList?.toggle?.('right', this.stick > 0.18)
  }
  input() {
    const g = this.g
    let cp: Gamepad | null | undefined
    if (this.hasGamepad && !this.padBlocked) {
      try {
        const pads = navigator.getGamepads?.()
        cp = pads?.[0]
        if (!cp && (!pads || !pads.some(Boolean))) this.hasGamepad = false
      } catch { this.padBlocked = true }
    }
    const a = cp?.axes[0] || 0
    const press = !!cp?.buttons[0]?.pressed
    if (press && !this.pad && !this.confirming) { if (g.state === 'PLAYING') g.nearby()[0]?.[1](); else if (g.state === 'MINIGAME') g.tap() }
    this.pad = press
    const down = (a: string, b: string) => +(this.keys.has(a) || this.keys.has(b))
    if (Math.abs(a) <= 0.16) this.neutral = false
    g.running = g.state === 'PLAYING' && (!!down('ShiftLeft', 'ShiftRight') || Math.abs(this.stick) > 0.62 || !!cp?.buttons[1]?.pressed)
    g.axis = g.state !== 'PLAYING' ? 0 : this.stick || down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') || (!this.neutral && Math.abs(a) > 0.16 ? a : 0)
  }
  private padBlocked = false
  private grab?:{svg:SVGSVGElement,item:SVGGElement|null,id:number,x:number,y:number,active:boolean}
  private point(svg:SVGSVGElement,e:PointerEvent){
    const matrix=svg.getScreenCTM()
    return matrix?new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()):undefined
  }
  private animateVenue(){
    const g=this.g,a=g.activities
    if(g.state!=='BUILDING_MODAL')return
    const reduced=false
    if(g.panel==='fishing'){
      const cursor=this.app.querySelector?.<HTMLElement>('.lineTrack i')
      if(cursor)cursor.style.left=a.cursor*100+'%'
      const t=reduced?0:a.pierTime
      const set=(selector:string,key:string,value:string)=>this.app.querySelector?.(selector)?.setAttribute(key,value)
      set('.ferry','transform','translate('+Math.round((t*10+88)%310-130)+' 0)')
      set('.cloudA','transform','translate('+Math.round((t*3.2)%270-30)+' 0)')
      set('.cloudB','transform','translate('+Math.round((t*2.1+60)%270-40)+' 0)')
      set('.waveA','transform','translate('+Math.round((t*9)%26-13)+' 0)')
      set('.waveB','transform','translate('+Math.round(-((t*6)%28))+' 0)')
      const g1x=Math.round((t*18+20)%284-16), g1y=Math.round(11+Math.sin(t*3.4)*3)
      const g2x=Math.round((t*13+150)%284-16), g2y=Math.round(20+Math.cos(t*2.8)*2.5)
      set('.gull1','transform','translate('+g1x+' '+g1y+')')
      set('.gull2','transform','translate('+g2x+' '+g2y+')')
      const flap1=Math.sin(t*8)>0?'M0 2L3 0L6 2L9 0L12 2':'M0 0L3 3L6 1L9 3L12 0'
      const flap2=Math.cos(t*7.2)>0?'M0 2L2 0L4 2L6 0L8 2':'M0 0L2 2L4 1L6 2L8 0'
      set('.gull1 .wing','d',flap1)
      set('.gull2 .wing','d',flap2)
      if(a.fishing==='idle'){
        const sway=Math.round(Math.sin(t*1.8)*1.5)
        const d='M54 57 Q74 '+(36+sway)+' 96 '+(22+sway)
        set('.rod','d',d);set('.rodHi','d',d)
        return
      }
      const cast=reduced?1:Math.min(1,(a.pierTime-a.castAt)/.42)
      const fighting=a.fishing==='reel'
      const biting=a.fishing==='bite'
      const fightJitter=fighting?Math.sin(t*26)*4.2:0
      const pull=fighting?(a.hits?52:26)+Math.round(Math.sin(t*14)*6):0
      const x=Math.round(96+74*cast-pull+fightJitter*.5)
      const wave=Math.round(Math.sin(t*5.5)*1.6)
      const plunge=biting?Math.round(7+Math.abs(Math.sin(t*18))*5):0
      const y=Math.round(22+cast*59-40*Math.sin(cast*Math.PI))+wave+plunge+(fighting?Math.round(Math.sin(t*19)*3):0)
      const bend=fighting?17+Math.round(Math.sin(t*22)*3):biting?13+Math.round(Math.sin(t*16)*2):Math.round(9*Math.sin(cast*Math.PI))
      const tipX=96+Math.round(bend*.45), tipY=22+bend
      const ctrlX=76+Math.round(bend*.2), ctrlY=34+Math.round(bend*.15)
      const rodD='M54 57 Q'+ctrlX+' '+ctrlY+' '+tipX+' '+tipY
      set('.rod','d',rodD);set('.rodHi','d',rodD)
      const sagX=Math.round((tipX+x)/2), sagY=fighting||biting?Math.round((tipY+y)/2+2):Math.round((tipY+y)/2+11)
      set('.fishingLine','d','M'+tipX+' '+tipY+' Q'+sagX+' '+sagY+' '+x+' '+y)
      set('.bobber','transform','translate('+x+' '+y+') rotate('+(biting?18:fighting?-16:Math.round(Math.sin(t*4)*6))+')')
      const ripScale=cast<0.95?0:biting?1.25+Math.abs(Math.sin(t*16))*.55:fighting?1.1+Math.abs(Math.sin(t*20))*.45:0.75+Math.abs(Math.sin(t*3.5))*.35
      set('.ripple','transform','translate('+x+' '+(83+wave)+') scale('+ripScale.toFixed(2)+' 1)')
      const splashActive=(cast>0.85&&cast<1)||biting||fighting
      set('.splashSpray','opacity',splashActive?'0.95':'0')
      const spY=Math.round(82-Math.abs(Math.sin(t*18))*(biting?5:fighting?7:4))
      set('.splashSpray','transform','translate('+x+' '+spY+') scale('+(fighting?1.15:0.95)+')')
      if(fighting){
        const leapCycle=(t*2.1)%1
        const leapH=6+Math.round(Math.abs(Math.sin(leapCycle*Math.PI))*18)
        const tilt=Math.round((0.5-leapCycle)*68)
        set('.fishJump','opacity','1')
        set('.fishJump','transform','translate('+(x+8)+' '+(82-leapH)+') rotate('+tilt+')')
      }else if(biting){
        const bobTail=Math.round(Math.abs(Math.sin(t*14))*7)
        set('.fishJump','opacity','0.92')
        set('.fishJump','transform','translate('+(x+7)+' '+(81-bobTail)+') rotate(-32)')
      }else{
        set('.fishJump','opacity','0')
      }
      return
    }
    if(!g.indoorsAtHome&&g.panel!=='store')return
    const down=(key:string,key2:string)=>Number(this.keys.has(key)||this.keys.has(key2))
    a.dx=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
    a.dy=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
    const actor=this.app.querySelector?.<SVGGElement>('.interactive .walker')
    if(!actor)return
    actor.setAttribute('transform','translate('+Math.round(a.x)+' '+Math.round(a.y)+') scale('+a.dir+' 1) translate(-120 -94)')
    actor.querySelectorAll<SVGGElement>('[data-hip]').forEach((leg,i)=>{
      const phase=a.phase+i*Math.PI
      const swing=a.moving&&!reduced?Math.round(Math.sin(phase)*24):0
      const rise=a.moving&&!reduced?Math.round(Math.max(0,Math.cos(phase))*2):0
      leg.setAttribute('transform','translate(0 '+(-rise)+') rotate('+swing+' '+leg.dataset.hip+')')
    })
    actor.classList.toggle('moving',a.moving)
    const nearest=a.nearest(g)
    for(const station of this.app.querySelectorAll<SVGGElement>('.interactive [data-point]')){
      station.classList.toggle('closeBy',Number(station.dataset.point)===nearest)
    }
  }
  private zoomButton(closer: boolean) {
    const i = this.handlers.push(() => this.changeZoom(closer ? 1 : -1)) - 1
    return `<button id="${closer ? 'zoomIn' : 'zoomOut'}" data-i="${i}" aria-label="${closer ? 'Yakınlaştır' : 'Uzaklaştır'}">${closer ? '+' : '−'}</button>`
  }
  btn(label: string, fn: () => void, k?: Icon, cls = '', reason = '') {
    const i = this.handlers.push(fn) - 1
    const tooltip = cls === 'square' && /^[\p{L} &]+$/u.test(label) ? ` title="${label}"` : ''
    return `<button data-i="${i}" class="${cls}"${tooltip} ${cls.includes('selected') ? 'aria-current="step"' : ''} ${reason ? 'disabled' : ''}>${k ? icon(k) : ''}<span>${label}${reason ? '<small>' + reason + '</small>' : ''}</span></button>`
  }
  private choiceIcon(label: string): Icon | undefined {
    const l = label.toLocaleLowerCase('tr-TR')
    if (l.includes('simit') || l.includes('ekmek') || l.includes('çorba') || l.includes('erzak') || l.includes('yemek') || l.includes('balık')) return 'food'
    if (l.includes('su ') || l.includes('yıkan') || l.includes('duş')) return 'water'
    if (l.includes('kömür') || l.includes('ateş') || l.includes('ısın') || l.includes('soba') || l.includes('çay') || l.includes('salep')) return 'heat'
    if (l.includes('tedavi') || l.includes('klinik') || l.includes('bağış') || l.includes('paylaş') || l.includes('dost')) return 'heart'
    if (l.includes('vardiya') || l.includes('yevmiye') || l.includes('tepsi') || l.includes('sat') || l.includes('banka') || l.includes('veresiye') || l.includes('borç')) return 'coin'
    if (l.includes('ders') || l.includes('etüt') || l.includes('evrak') || l.includes('ilan') || l.includes('dosya')) return 'book'
    if (l.includes('anahtar') || l.includes('oda') || l.includes('daire') || l.includes('rezidans') || l.includes('pansiyon') || l.includes('barınak') || l.includes('gecele')) return 'home'
    if (l.includes('mola') || l.includes('dinlen') || l.includes('yat') || l.includes('uyku') || l.includes('kestir')) return 'sleep'
    if (l.includes('hurda') || l.includes('tamir') || l.includes('bant') || l.includes('eldiven') || l.includes('muşamba') || l.includes('çekçek') || l.includes('rüzgârlık')) return 'bag'
    if (l.includes('terfi') || l.includes('zirve') || l.includes('işletme') || l.includes('dükkân')) return 'career'
    return undefined
  }
  private choiceItemSprite(label: string): string {
    const l = label.toLocaleLowerCase('tr-TR')
    if (l.startsWith('simit')) return itemIcon(0)
    if (l.startsWith('ekmek')) return itemIcon(1)
    if (l.startsWith('çorba') || l.startsWith('artan çorba') || l.startsWith('erzak paketi')) return itemIcon(2)
    if (l.startsWith('su şişesi') || l.startsWith('satış stoku')) return itemIcon(16)
    if (l.startsWith('mendil')) return itemIcon(17)
    if (l.startsWith('karton tabela')) return itemIcon(18)
    if (l.startsWith('kömür')) return itemIcon(23)
    if (l.startsWith('muşamba')) return itemIcon(21)
    if (l.startsWith('iş eldiveni')) return itemIcon(22)
    if (l.startsWith('uyku tulumu')) return itemIcon(24)
    if (l.startsWith('çekçek')) return itemIcon(25)
    if (l.includes('bant ve tel')) return itemIcon(7)
    if (l.startsWith('şemsiye')) return itemIcon(9)
    if (l.startsWith('el radyosu')) return itemIcon(10)
    if (l.startsWith('gitar')) return itemIcon(11)
    if (l.startsWith('ısıtıcı soba')) return itemIcon(12)
    return ''
  }
  actions(a: Action[], cls = '') {
    return a.map(([n, f, r]) => {
      if (cls === 'round') return this.btn(n, f, undefined, cls, r)
      const sprite = this.choiceItemSprite(n)
      if (sprite) {
        const i = this.handlers.push(f) - 1
        return `<button data-i="${i}" class="${cls}" ${r ? 'disabled' : ''}>${sprite}<span>${n}${r ? '<small>' + r + '</small>' : ''}</span></button>`
      }
      return this.btn(n, f, this.choiceIcon(n), cls, r)
    }).join('')
  }
  private audioControls() {
    const g = this.g, m = g.meta
    const toggle = (key: 'mute' | 'music') => () => { m[key] = !m[key]; write('meta', m); g.revision++ }
    const sliders = ['Ortam', 'Konuşma', 'Efektler', 'Müzik']
    return '<div class="row audioSwitch">' +
      this.btn(m.mute ? 'Ses · Kapalı' : 'Ses · Açık', toggle('mute'), m.mute ? 'mute' : 'sound', m.mute ? '' : 'toggleOn') +
      this.btn('Müzik · ' + (m.music ? 'Açık' : 'Kapalı'), toggle('music'), 'music', m.music ? 'toggleOn' : '') + '</div>' +
      [3, 0, 1, 2].map(i => `<label class="mix">${sliders[i]}<input type="range" min="0" max="100" data-channel="${i}" value="${this.mix[i]}"><span>%${this.mix[i]}</span></label>`).join('')
  }
  sound() { return this.btn(this.g.meta.mute ? 'Sesi aç' : 'Sesi kapat', () => { this.g.meta.mute = !this.g.meta.mute; write('meta', this.g.meta); this.g.revision++ }, this.g.meta.mute ? 'mute' : 'sound', 'square') }
  talk(topic: string) {
    this.g.panel = topic
    this.g.revision++
    this.sync()
    this.app.querySelector?.('.panel')?.scrollTo(0, 0)
  }
  private radioCard(expanded = false) {
    const g = this.g, t = g.transmission
    if (!t) return ''
    const p = g.p
    const status = t.complete ? t.benefit : (t.waiting ? 'Yarın · ' : '') + t.location
    const go = () => {
      if (t.here) { g.panel = 'broadcast'; g.go('BUILDING_MODAL') }
      else { g.markTarget(t.zone); g.go('PLAYING'); g.walkTo(t.zone * 12) }
    }
    const link = t.complete || t.waiting || (expanded && t.here) ? '' :
      this.btn(t.here ? 'Konuş' : 'Yürü · ' + Math.ceil(Math.abs(p.x - t.zone * 12)) + ' m', go, t.here ? 'chat' : 'map', 'fmGo')
    const dial = `<svg aria-hidden="true" viewBox="0 0 64 48" shape-rendering="crispEdges">
      <path stroke="#ffe4ac" stroke-width="2" d="M11 16L45 2"/>
      <path fill="#a64c35" d="M2 14h60v32H2z"/><path fill="#f8b45e" d="M2 12h60v30H2z"/>
      <path fill="#35283a" d="M6 16h52v22H6z"/><path fill="#81ddc5" d="M32 19h23v7H32z"/>
      <path stroke="#ed6841" stroke-width="2" d="M47 18v9"/>
      <path stroke="#de8766" stroke-width="2" d="M10 20h17m-17 4h17m-17 4h17m-17 4h17"/>
      <circle cx="36" cy="32" r="3" fill="#f4d799"/><circle cx="51" cy="32" r="3" fill="#f4d799"/>
    </svg>`
    return `<div class="fmCard">${dial}<div><strong>İSKELE FM · ${t.complete ? 'YAYINDA' : (p.broadcast.length + 1) + '/3'}</strong>
      <b>${t.title}</b><small>${status}</small></div>${link}</div>`
  }
  private keyArt(){
    return '<svg class="homeKey" aria-hidden="true" viewBox="0 0 40 24" shape-rendering="crispEdges"><path fill="#9c532b" d="M1 6h4V2h11v4h4v5h19v11h-5v-5h-5v4h-5v-5h-5v3h-4v3H5v-4H1z"/><path fill="#ffca64" d="M1 5h4V1h11v4h4v4h19v10h-5v-5h-5v4h-5v-4h-5v3h-4v3H5v-4H1z"/><path fill="#ffe8aa" d="M5 2h10v2H5zM19 9h20v2H19z"/><path fill="#272338" d="M6 7h8v7H6z"/></svg>'
  }
  private dailyBody(){
    const g=this.g,p=g.p,event=dailyEvent(g),active=dailyTask(g),news=morningNews(g)
    const choices=event.ids.map(id=>{
      const t=dailyTask(g,id)!
      return this.btn(t.name+' · '+t.progress+'<small>'+t.hint+'</small><em>Yarın · '+t.benefit+'</em>',()=>g.acceptDaily(id),undefined,'dailyChoice')
    }).join('')
    return '<div class="bulletin"><div class="roomInfo"><span>Gün '+p.day+'</span><span>Mahalle güveni · '+p.goodwill+'</span></div>'+
      (news?'<div class="roomMessage">Dünden · '+news+'</div>':'')+
      '<h3>'+event.title+'</h3><p>'+event.story+'</p>'+
      (active?'<div class="roomGoal"><b>'+active.name+' · '+active.progress+'</b><small>'+(active.done?'Sözünü tuttun.':active.hint)+'</small><em>Yarın · '+active.benefit+'</em></div>':
      '<small>Bir söz seç. Bugün yaptıkların da sayılır.</small><div class="answers">'+choices+'</div>')+
      '<small>Sözünü tutarsan +1 güven, her 3 güvene +1 itibar. Yarım kalırsa −1 güven ve −4 umut. Seçmeden geçebilirsin.</small></div>'+
      '<div class="modalFooter">'+this.btn('Sokağa dön',()=>g.go('PLAYING'),'back','exit')+'</div>'
  }
  private roomTab='room'
  private tripButton(id:number|'home',label:string){
    const g=this.g,minutes=g.tripMinutes(id)
    return this.btn(label+' · '+minutes+' dk',()=>g.directTrip(id),'arrow','visitShop',
      g.p.time+minutes>=1320?'Yarın yola çık':'')
  }
  private roomBody(){
    const g=this.g,p=g.p,j=g.journey,order=g.homeOrder
    const cash=(n:number)=>'₺'+n.toLocaleString('tr-TR')
    const short=(cost:number)=>g.spendable<cost?cash(cost-g.spendable)+' eksik':''
    const tabs=[['room','Evim'],['goods','Eşya al'],['biz','İşlerim']].map(([id,title])=>
      this.btn(title,()=>{this.roomTab=id;g.homeMessage='';g.revision++},undefined,this.roomTab===id?'selected':'')).join('')
    const spend=(label:string,cost:number,fn:()=>boolean,reason='')=>this.btn(label+' · '+cash(cost),()=>{
      const prevMsg=g.homeMessage
      if(g.indoorsAtHome&&fn()&&g.homeMessage===prevMsg)g.homeMessage=label+' · '+cash(cost)+' ödendi.'
    },undefined,'roomBuy',reason||short(cost))
    let body=''
    if(this.roomTab==='room'){
      const jobs=(['fish','shop'] as const).map(kind=>{
        if(kind==='shop'?!g.ownedBusinesses:!g.furnished(2))return ''
        const o=g.specialOrder(kind)
        const cost=kind==='fish'&&o.fish>=0?' · −1 '+fishNames[o.fish]:''
        return this.btn(o.name+'<small>'+o.minutes+' dk · +'+cash(o.pay)+cost+'</small>',
          ()=>g.fulfillOrder(kind),undefined,'specialOrder',o.reason)
      }).join('')
      const routes=p.businesses.map((level,i)=>level?this.tripButton(i,['Atölyem','Kahvecim','Ofisim'][i]):'').join('')
      body=(p.orderDay===p.day?'<div class="roomMessage">✓ Bugünün işi tamam. Yeni siparişler yarın.</div>':
        '<small>Günde bir sipariş seç · +1 itibar</small><div class="roomJobs">'+
        this.btn(order.name+'<small>'+order.minutes+' dk · +'+cash(order.pay)+'</small>',()=>g.fulfillOrder(),'bag','roomOrder',order.reason)+jobs+'</div>')+
        '<div class="roomJobs">'+routes+this.tripButton(-1,'İskele')+this.btn('Günü bitir ve uyu<small>Sabah 06.00’da uyan</small>',()=>g.sleepAtHome(),'moon','roomSleep')+'</div>'+
        (p.dailyBizReport?'<p class="receipt">Sabah hesabına yatan · '+p.dailyBizReport+'</p>':'')
    }else if(this.roomTab==='goods'){
      body='<div class="roomGoods">'+furnishings.map((item,i)=>{
        const label=item.name+'<small>'+item.perk+'</small>'
        return g.furnished(i)?'<div class="roomOwned">✓ '+label+'</div>':
          this.btn(item.name+' · '+cash(item.cost)+'<small>'+item.perk+'</small>',()=>g.buyFurniture(i),undefined,'roomBuy item'+i,short(item.cost))
      }).join('')+'</div>'
    }else{
      body='<div class="roomFirms">'+businesses.map((biz,i)=>{
        const level=p.businesses[i],cost=biz.costs[level]
        const reason=p.rep<biz.reqRep?biz.reqRep+' itibar gerekli':p.docs<biz.reqDocs?biz.reqDocs+' evrak gerekli':''
        return '<article><b>'+biz.name+'</b><small>'+biz.district+' · '+(level?'Sv. '+level+'/3 · '+cash(g.businessDailyProfit(i))+'/gün':'Başlangıç kârı '+cash(biz.profits[0])+'/gün')+'</small>'+
          (level<3?spend(level?'Geliştir':'İşletme aç',cost,()=>g.investBusiness(i),reason):'<small>✓ En yüksek seviye</small>')+
          (level?this.tripButton(i,'Dükkâna git'):'')+
          (level&&!p.staff[i]?spend('Çalışan al (+%22)',120,()=>g.hireStaff(i)):p.staff[i]?'<small>✓ Çalışan · '+roles[p.duties[i]]+'</small>':'')+'</article>'
      }).join('')+'</div>'
      if(p.housing!==3)body+=spend('Boğaz Rezidansı’na taşın',15000,()=>g.buyResidence(),g.ownedBusinesses?'':'Önce bir işletme kur')
      else if(g.ownedBusinesses>=2)body+=spend(g.project.name+' · '+p.orders+'/'+g.project.orders+' sipariş',g.project.cost,()=>g.fundProject(),p.orders<g.project.orders?'Siparişleri tamamla':'')
    }
    return '<div class="roomInfo"><span>Gün '+p.day+' · '+clock(p.time)+'</span><span>Nakit + banka '+cash(g.spendable)+'</span><span>Gelir '+cash(g.dailyPassiveIncome)+'/gün</span></div>'+
      '<div class="interactive">'+apartment(g)+'</div><small class="roomPrompt">'+(this.isTouch?'Yürümek için zemine dokun. Eşyayı sürükle veya kullanmak için üzerine dokun.':'Zemine dokun veya WASD ile yürü. Eşyayı sürükle, kullanmak için dokun ya da yanında E’ye bas.')+'</small><div class="roomGoal"><b>Hedef '+j.chapter+' · '+j.title+'</b><small>'+j.detail+'</small></div>'+
      (g.homeMessage?'<div class="roomMessage" role="status">'+g.homeMessage+'</div>':'')+
      '<nav class="tabBar roomTabs">'+tabs+'</nav>'+body+
      '<div class="row">'+this.btn('Emlak ofisi',()=>this.talk('door'),'home')+this.btn('Sokağa çık',()=>g.go('PLAYING'),'back','exit')+'</div>'
  }
  private journeyBody(){
    const g=this.g,p=g.p,j=g.journey
    const steps=j.steps.map((s,i)=>'<li class="'+(s.done?'reached':j.chapter===i+1?'current':'')+'"><i>'+(s.done?'✓':i+1)+'</i>'+s.label+'</li>').join('')
    if(g.hasHome)return '<div class="homeHero">'+this.keyArt()+'<div><small>YENİ HAYAT · '+j.chapter+'/'+j.steps.length+'</small><b>'+j.title+'</b></div></div><p>'+j.detail+'</p>'+
      '<div class="answers">'+this.btn(j.here?'Evime gir':'Evime yürü · '+j.metres+' m',()=>g.returnHome(),'home','gold')+'</div>'+
      '<div class="homeLedger"><b>₺'+g.spendable+' kullanılabilir</b><b>'+p.projects+' proje</b></div><ol class="homeSteps">'+steps+'</ol>'
    return '<div class="homeHero">'+this.keyArt()+'<div><small>ANA HİKÂYE · '+j.chapter+'/6</small><b>'+j.title+'</b></div></div>'+
      '<p>'+j.detail+'</p><div class="answers">'+this.btn(j.here?j.place+' · İçeri gir':j.place+' · '+j.metres+' m yürü',()=>g.followJourney(),'arrow','gold')+
      '</div><div class="homeLedger"><b>Evrak '+Math.floor(p.docs)+'/100</b><b>₺'+p.cash+' / 1.500</b></div>'+
      '<ol class="homeSteps">'+steps+'</ol><small>Diğer finalleri Mola menüsündeki Hedefler sekmesinden görebilirsin.</small>'
  }
  conversation() {
    const g = this.g, p = g.p
    const back = this.btn('Diğer konular', () => this.talk('door'), 'back')
    let sideTalk = ''
    let answers = ''
    if (g.panel === 'cat') {
      answers += this.actions(g.choices())
      if (g.site === 'door') answers += back
    } else if (g.panel === 'door') {
      let talkBtns = ''
      const fm = g.transmission
      if (fm?.here && !fm.complete && !fm.waiting) talkBtns += this.btn('İskele FM · ' + fm.title, () => this.talk('broadcast'), 'music', 'quest')
      if (g.floristHere) talkBtns += this.btn(g.breakfastReady ? 'Lale’nin simidi · 12.00’ye kadar' : p.catDecision ? 'Lale’ye uğra' : 'Çiçekçi Lale · Tekir nerede?', () => this.talk('cat'), 'book', 'quest')
      if (p.delivery === -1 || g.destination === g.building) {
        talkBtns += this.btn(p.delivery < 0 ? 'Bugün yardıma ihtiyacın var mı?' : 'Paketi teslim etmek istiyorum', () => this.talk('delivery'), 'bag', 'quest')
      }
      const choices=g.choices(),j=g.journey
      const next=!p.endless&&j.here?choices.find(([text,,reason])=>!reason&&text.startsWith(j.action)):undefined
      if(next) answers+='<div class="choiceTag">ANA HİKÂYE · '+j.chapter+'/6</div>'+this.actions([next],'gold homeAction')
      const actionBtns = this.actions(choices.filter(a=>a!==next))
      const adviceBtn = this.btn('Ne önerirsin?', () => this.talk('advice'), 'chat')
      const receiptHtml = g.shopReceipt ? '<p class="receipt shopReceipt" role="status">' + g.shopReceipt + '</p>' : ''
      if (receiptHtml) answers += receiptHtml
      if (talkBtns) sideTalk += '<div class="choiceTag">GÖREV &amp; SOHBET</div><div class="sideTalkBtns">' + talkBtns + adviceBtn + '</div>'
      else sideTalk += '<div class="sideTalkBtns">' + adviceBtn + '</div>'
      const isStall = g.building === 2 || g.building === 3
      if (actionBtns) answers += '<div class="choiceTag">İŞLEM &amp; ALIŞVERİŞ</div>' + (isStall ? '<div class="shopGrid">' + actionBtns + '</div>' : actionBtns)
    } else {
      if (g.panel === 'delivery') answers += this.actions(g.choices())
      answers += back
    }
    return '<div class="dialogSplit"><div class="dialogCol">' + dialogue(g) + sideTalk + '</div><div class="answers">' + answers + '</div></div>'
  }

  private careerBody() {
    const g = this.g, p = g.p, currentTier = g.tier
    const ladder = tiers.map(([name, subtitle], i) =>
      `<div class="tierStep ${i < currentTier ? 'done' : i === currentTier ? 'current' : ''}"><span>${i + 1}</span><div><b>${name}</b><small>${subtitle}</small></div></div>`
    ).join('')

    const stashAmt = Math.min(p.cash, Math.max(20, Math.floor(p.cash / 2)))
    const stashRow = '<div class="row">' +
      this.btn(p.cash < 10 ? 'Zulaya nakit sakla' : 'Zulaya ₺' + stashAmt + ' sakla', () => g.stashCash(stashAmt), 'key', '', p.cash < 10 ? 'En az ₺10 nakit gerekir' : '') +
      this.btn('Zuladan al (₺' + sign(p.stash) + ')', () => g.retrieveStash(), 'coin', '', p.stash <= 0 ? 'Zula boş' : '') + '</div>'

    const { prices, trends } = g.scrapPrices
    const scrapBoard = '<div class="marketBoard">' + [0, 1, 2, 3].map(idx => {
      const tr = trends[idx]
      const cls = tr > 0 ? 'up' : tr < 0 ? 'down' : ''
      const sym = tr > 0 ? '↑' : tr < 0 ? '↓' : '•'
      return `<span class="marketChip ${cls}">${items[idx + 3]} <b>₺${prices[idx]} ${sym}</b></span>`
    }).join('') + '</div>'

    const debtButtons = (p.bakeryDebt > 0 || p.rentDebt > 0)
      ? '<h3>Aktif Borçlar</h3><div class="row">' +
        (p.bakeryDebt > 0 ? this.btn('Fırın veresiyesini öde · ₺' + p.bakeryDebt, () => g.payBakeryDebt(), 'coin', '', g.spendable <= 0 ? 'Bakiye yok' : '') : '') +
        (p.rentDebt > 0 ? this.btn('Geciken kirayı öde · ₺' + (p.rentDebt * housingTiers[2].dailyRent), () => g.payRentDebt(), 'home', '', g.spendable < p.rentDebt * housingTiers[2].dailyRent ? 'Bakiye yetersiz' : '') : '') +
        '</div>'
      : ''

    const bizCards = businesses.map((biz, i) => {
      const lvl = p.businesses[i]
      const profit = g.businessDailyProfit(i)
      const factor = i === 0 ? 'Zanaat bonusu' : i === 1 ? (g.weather >= 1 || g.temp <= 3 ? 'Soğuk/Yağmur +%25' : 'Sakin hava') : 'İtibar bonusu'
      const nextCost = lvl < 3 ? biz.costs[lvl] : 0
      const investReason = lvl >= 3 ? '' : i === 2 && p.housing < 2 ? 'Önce kiralık veya kendi evin olmalı' : g.spendable < nextCost ? 'Bakiye yetersiz (₺' + sign(nextCost) + ')' : p.rep < biz.reqRep ? biz.reqRep + ' itibar gerekli' : p.docs < biz.reqDocs ? biz.reqDocs + ' evrak gerekli' : ''
      const investBtn = lvl < 3
        ? this.btn((lvl === 0 ? 'İşletme aç' : 'Geliştir (Sv.' + (lvl + 1) + ')') + ' · ₺' + sign(nextCost), () => g.investBusiness(i), 'coin', 'gold', investReason)
        : '<small>✓ En yüksek seviye</small>'
      const hireBtn = lvl > 0 && !p.staff[i]
        ? this.btn('Sokak dostunu işe al · ₺120 (+%22 kâr, +1 itibar)', () => g.hireStaff(i), 'heart', '', g.spendable < 120 ? 'Bakiye yetersiz' : '')
        : ''
      return `<article><b>${biz.name} · ${lvl ? 'Seviye ' + lvl + '/3' : 'Henüz açılmadı'}</b>
        <small>${biz.district} · ${lvl ? 'Bugünkü tahmini kâr: +₺' + sign(profit) + ' (' + factor + (p.staff[i] ? ' · Çalışan aktif' : '') + ')' : 'Başlangıç kârı: +₺' + sign(biz.profits[0]) + '/gün'}</small><div class="row">${investBtn}${hireBtn}</div></article>`
    }).join('')
    const rentalBtn = p.rentals < MAX_RENTALS
      ? this.btn('Yatırım dairesi al (' + (p.rentals + 1) + '/' + MAX_RENTALS + ') · ₺' + sign(RENTAL_COST) + ' (+₺' + RENTAL_DAILY_INCOME + '/gün)', () => g.buyRental(), 'home', '', g.spendable < RENTAL_COST ? 'Bakiye yetersiz' : '')
      : '<small>✓ Tüm yatırım daireleri alındı</small>'

    const jTierSpec = jobTiers[g.currentJobTier]
    const activePerkChips = (p.perks ?? []).map(id => {
      const pk = perkById(id)
      return pk ? `<span class="perkPill active">★ ${pk.name}</span>` : ''
    }).join('')
    const statusGrid = `<div class="wealthGrid">
        <article class="kpiCard goldTone"><div class="kpiHead">${icon('career')}<small>İş Kademesi</small></div><strong>${jTierSpec.name}</strong><small>Vardiya: ₺${sign(g.wage)} · Sv.${g.currentJobTier}/4</small></article>
        <article class="kpiCard tealTone"><div class="kpiHead">${icon('home')}<small>Barınak İkametgâhı</small></div><strong>${g.hasResidency ? '✓ İkametgâhlı' : 'Güven ' + p.relationships[0] + '/3'}</strong><small>${g.hasResidency ? '−10 evrak · Öncelikli yatak & sabah simidi' : '3 gece barınakta kalınca açılır'}</small></article>
        <article class="kpiCard ${(p.crime ?? 0) === 0 ? 'mintTone' : 'brickTone'}"><div class="kpiHead">${icon('key')}<small>Sicil & Asayiş</small></div><strong>${(p.crime ?? 0) === 0 ? '✓ Temiz Sicil' : 'Kayıt %' + Math.round(p.crime)}</strong><small>${(p.crime ?? 0) === 0 ? 'Tüm terfiler açık' : 'İş Ofisi’nde kamu hizmeti ile temizle'}</small></article>
        <article class="kpiCard goldTone"><div class="kpiHead">${icon('heart')}<small>${p.dog ? 'Sadık Dost' : 'Ayrıcalıklar'}</small></div><strong>${p.dog ? 'Bağ ' + (p.dogBond ?? 0) + '/5 · %' + Math.round(100 - (p.dogHunger ?? 0)) + ' tok' : g.unlockedPerks.length + '/' + PERKS.length + ' açık'}</strong><small>${p.dog ? 'Çantadan besle · Sokakta koklat' : (p.perks?.length ?? 0) + '/' + MAX_ACTIVE_PERKS + ' aktif ayrıcalık'}</small></article>
      </div>`

    const careerTabs: ['overview' | 'market' | 'empire', string][] = [
      ['overview', 'Genel & Basamaklar'],
      ['market', 'Borsa & Zula'],
      ['empire', 'İşletmeler (' + g.ownedBusinesses + '/3)']
    ]
    const tabNav = '<nav class="tabBar careerTabs" aria-label="Kariyer sekmeleri">' +
      careerTabs.map(([id, label]) => this.btn(label, () => { this.careerTab = id; g.revision++ }, undefined, this.careerTab === id ? 'selected' : '')).join('') +
      '</nav>'

    const topKpis = `<div class="wealthGrid careerKpis">
        <article class="kpiCard goldTone"><div class="kpiHead">${icon('coin')}<small>Toplam Servet</small></div><strong>₺${sign(g.netWorth)}</strong><small>Nakit ₺${sign(p.cash)} · Zula ₺${sign(p.stash)}</small></article>
        <article class="kpiCard tealTone"><div class="kpiHead">${icon('book')}<small>Banka Hesabı</small></div><strong>₺${sign(p.bank)}</strong><small>${p.docs < 20 ? 'Açılış: 20 evrak (' + Math.floor(p.docs) + '/20)' : '₺5b’ye %' + (g.hasPerk('hesap_uzmani') ? '4,5' : '3') + ', üstü %' + (g.hasPerk('hesap_uzmani') ? '1,5' : '1')}</small></article>
        <article class="kpiCard mintTone"><div class="kpiHead">${icon('career')}<small>Günlük Pasif Gelir</small></div><strong>+₺${sign(g.dailyPassiveIncome)}</strong><small>${g.ownedBusinesses} işletme · ${p.rentals} kira dairesi</small></article>
        <article class="kpiCard brickTone"><div class="kpiHead">${icon('heart')}<small>Görünüm & Sağlık</small></div><strong>${g.appearance}/100 · ${healthLabels[p.health]}</strong><small>${housingTiers[p.housing].name} · ${wardrobes[p.wardrobe].name}</small></article>
      </div>`

    const cityBanner = `<div class="cityBanner"><span><b>${g.weekdayLabel} · ${g.seasonLabel} · ${g.cityMoodInfo.name}</b> — ${g.cityMoodInfo.desc}${g.isWeekend ? ' · Hafta sonu: sokak cömertliği & kahveci cirosu yüksek!' : ''} · Fatura/vergi gününe ${g.daysUntilBill} gün</span></div>`

    let body = ''
    if (this.careerTab === 'overview') {
      body = statusGrid +
        `<div class="row perkBarRow">${activePerkChips || '<small>Henüz kuşanılmış ayrıcalık yok (' + g.unlockedPerks.length + '/' + PERKS.length + ' açık)</small>'}${this.btn('Ayrıcalıklar (' + (p.perks?.length ?? 0) + '/' + MAX_ACTIVE_PERKS + ')', () => g.go('SKILLS'), 'skill')}</div>` +
        '<h3>Dilencilikten Zirveye · Basamaklar</h3><div class="tierLadder">' + ladder + '</div>'
    } else if (this.careerTab === 'market') {
      body = (p.dailyBizReport ? '<p class="summaryBanner">Sabah Bilançosu · ' + p.dailyBizReport + '</p>' : '') +
        (p.forecastNote ? '<p class="frostNote inlineNote">' + icon('radio') + '<span>' + p.forecastNote + '</span></p>' : '') +
        debtButtons +
        '<h3>Günlük Hurda Borsası (Geri Dönüşüm Deposu)</h3>' + scrapBoard +
        '<h3>Sokak Güvenliği & Zula</h3><small>Cebindeki nakit gece kampında, yankesicide veya zabıta denetiminde risk altındadır. Zula sokakta gizli koruma sağlar; Banka Hesabı (20 evrak) paranı %100 korur ve faiz kazandırır.</small>' +
        stashRow
    } else {
      body = '<h3>İşletmeler & Emlak (' + g.ownedBusinesses + '/3 İşletme · ' + p.rentals + '/' + MAX_RENTALS + ' Yatırım Dairesi)</h3>' +
        '<div class="bizList">' + bizCards + '</div>' +
        '<article class="kpiCard goldTone"><b>Yatırım Daireleri · ' + p.rentals + '/' + MAX_RENTALS + '</b><small>' + (p.rentals ? 'Günlük kira geliri: +₺' + sign(p.rentals * RENTAL_DAILY_INCOME) : 'Düzenli pasif kira geliri için yatırım dairesi alabilirsin.') + '</small>' + rentalBtn + '</article>' +
        '<small>Banka işlemleri ve giyim için İş Ofisi’ne, konut ve finaller için Emlak & Yatırım Ofisi’ne uğra.</small>'
    }

    return topKpis + cityBanner + tabNav + '<div class="tabBody">' + body + '</div>'
  }

  sync() {
    const g = this.g, p = g.p, s = g.state, m = g.meta, key = s + g.revision
    if(!p||!g.indoorsAtHome)this.roomTab='room'
    if (s !== 'PLAYING') g.waking = false
    this.book.observe(g)
    if (s !== 'PAUSED') { this.book.page = ''; this.book.selected = -1; this.pauseTab = 'main' }
    else if (g.panel === 'map' && !this.book.page) {
      this.book.page = 'map'
      this.book.mapDistrict = g.district
    }
    if (s === 'ORIGIN_SELECT') this.book.scroll = 0
    if (this.last === key) return
    const old = this.app.querySelector?.<HTMLElement>('.journal .panel')
    if (old && (!old.querySelector('.tasks.detail') || innerWidth >= 768)) this.book.scroll = old.scrollTop
    const previous = this.app.className
    if (previous !== s.toLowerCase()) this.resetControls()
    const focused = (document.activeElement as HTMLElement | undefined)?.dataset?.i
    this.line = undefined
    this.last = key; this.handlers = []; this.release()
    if (!p && !['MENU', 'ORIGIN_SELECT', 'STORIES', 'SETTINGS'].includes(s)) { this.app.innerHTML = ''; return }
    const nav = (st: State) => () => g.go(st)
    const close = this.btn('Kapat', nav(['ORIGIN_SELECT', 'SETTINGS', 'STORIES'].includes(s) ? 'MENU' : 'PLAYING'), 'close', 'square closeBtn')
    const panel = (title: string, body: string, right = false, exit = true) => `<section role="dialog" aria-modal="true" aria-label="${title}" class="glass panel ${right ? 'drawer' : ''}"><header><h2>${title}</h2>${exit ? close : ''}</header>${body}</section>`
    const primary = (label: string, fn: () => void) => this.btn(label, fn, 'arrow', 'gold')
    const goal = () => g.hasHome ? '<h3>Yeni hayat · '+g.journey.title+'</h3><p>'+g.journey.detail+'</p>' : p.endless ? '<p>Sonsuz mod · Umudunu koru. Gün sınırı yok.</p>' :
      '<h3>Yeni Bir Hayat · Hedefler</h3><div class="goalsList">' + g.paths.map(path => '<article><b>' + (path.ready ? '✓ ' : '') + path.name + '</b><small>' + path.progress + '</small></article>').join('') + '</div>'
    const modes = () => goal() + '<div class="modalFooter"><div class="row">' + (p.completed ? '' : this.btn(p.endless ? 'Hikâyeye dön' : 'Sonsuz moda geç', () => g.toggleEndless(), 'arrow')) + primary('Haritada hedef seç', () => this.openPage('map')) + '</div></div>'
    let html = ''
    this.app.className = s.toLowerCase()

    switch (s) {
      case 'MENU': {
        const backup = g.backup
        const resume = g.canContinue ? this.btn('Devam Et<small>Gün ' + g.saved.day + ' · ' + clock(g.saved.time) + '</small>', () => g.resume(), 'play', 'gold') : ''
        const start = this.btn('Yeni Oyun', () => this.newGame(), resume ? 'arrow' : 'play', resume ? 'newRun' : 'gold')
        html = `<div class="brand"><div class="titleArt titlePlaque">
          <div class="eyebrow">İSTANBUL YAŞAM SİMÜLASYONU</div>
          <h1 class="wordmark">SON <em>KURUŞ</em></h1>
          ${titleCrest()}
          <div class="subtitle">YENİ BİR BAŞLANGIÇ · DİLENCİLİKTEN ZİRVEYE</div></div>
          <nav aria-label="Ana menü">${g.unreadable ? '<p role="alert">Kayıt açılamadı. Yeniden dene.</p>' + this.btn('Yeniden dene', () => g.reloadSave()) + (backup ? this.btn('Yedeği geri yükle · Gün ' + backup.day + ' · ' + clock(backup.time), () => g.restoreBackup()) : '') : ''}
          ${resume}${start}
          ${this.btn('Hikâyeler', nav('STORIES'), 'book')}
          ${this.btn('Ayarlar', nav('SETTINGS'), 'settings')}</nav>
          <small class="shortcut"><kbd>BOŞLUK</kbd> ${g.unreadable ? 'Yeni oyun onayı' : g.canContinue ? 'Kayda dön' : 'Yolculuğa başla'}</small>
        </div><div class="corner">${this.sound()}</div>`
        break
      }
      case 'ORIGIN_SELECT': {
        const unlocked = g.unlockedPerks
        const loadout = g.activeLoadout
        const perkPicker = !this.ask && unlocked.length > 0
          ? `<div class="loadoutBox"><div class="loadoutHead"><b>Kalıcı Ayrıcalıklar · ${loadout.length}/${MAX_ACTIVE_PERKS} Seçili</b><small>Yeni yolculuğa seçtiğin ayrıcalıklarla başlarsın</small></div><div class="perkChipGrid">` +
            unlocked.map(id => {
              const pk = perkById(id)!
              const on = loadout.includes(id)
              return this.btn((on ? '✓ ' : '') + pk.name + '<small>' + pk.effect + '</small>', () => g.toggleLoadoutPerk(id), undefined, on ? 'perkChip selected' : 'perkChip', !on && loadout.length >= MAX_ACTIVE_PERKS ? 'En fazla 4' : '')
            }).join('') + '</div></div>'
          : ''
        const originTags: [string, string, string][] = [
          ['+25% Zanaat', 'Alet Çantası', '−3 gün umut 80'],
          ['+50% Bahşiş', 'Kırık Gitar', '−25% soğuk direnci'],
          ['25 Evrak · −10 eşik', 'Termos & Battaniye', 'İş deneyimi yok'],
          ['+25% Yevmiye', 'Tam Dayanıklılık', '−25% evrak hızı']
        ]
        html = panel('Nereden başlıyorsun?', this.ask
          ? `<div class="journeyBanner">${journeyVignette()}<div><strong>Yeni Bir Sayfa</strong><small>İstanbul'da her gece sıfırdan başlayabilirsin.</small></div></div><p class="confirmNote">Yeni bir yolculuk mevcut gün kaydının üzerine yazacak. Kalıcı kazanımların, ayrıcalıkların ve gece defterin korunur.</p>` + primary('Karakter seçimine geç', () => { this.ask = false; g.revision++ }) + (g.canContinue ? this.btn('Kayda dön', () => g.resume(), 'back') : this.btn('Vazgeç', nav('MENU'), 'back'))
          : '<div class="homeHero parchmentCard">'+this.keyArt()+'<div><b>Kendi odamın anahtarı</b><small>Bu gece barınağa yetiş. Sonra iş bul, evraklarını tamamla ve ₺1.500 biriktir.</small></div></div><div class="grid originGrid">' + origins.map(([name, text], i) => {
              const [pro1, pro2, con] = originTags[i]
              return this.btn(`${originArt(i)}<div class="originBody"><b>${name}</b><small>${text}</small><div class="originTags"><span class="tagPro">${pro1}</span><span class="tagGear">${pro2}</span><span class="tagCon">${con}</span></div></div>`, () => g.start(i), undefined, 'origin origin-' + i)
            }).join('') + '</div>' + perkPicker)
        break
      }
      case 'STORIES': {
        const seenStories = m.stories.filter(Boolean).length
        const badges = [
          ['İlk Yevmiye', (m.shiftsWorked ?? 0) >= 1, 'İş Ofisi’nde ilk vardiyayı tamamla'],
          ['Kış Savaşçısı', m.best >= 5, 'En az 5. güne kadar hayatta kal'],
          ['Kıyı Balıkçısı', (m.fishCaught ?? 0) >= 3, 'İskele’de toplam 3 balık tut'],
          ['Paylaşımcı', (m.mealsShared ?? 0) >= 3, 'Sokakta 3 kez yiyecek paylaş'],
          ['Sadık Dost', m.dog, 'Sokak köpeğiyle dost ol'],
          ['Kendi Anahtarım', m.wins >= 1, 'İlk kez kendi odana veya finale ulaş'],
          ['İstanbul’un Zirvesi', (m.summit ?? 0) >= 1, 'Boğaz Rezidansı ve Zirve finali'],
          ['Gece Hikâyecisi', seenStories >= 8, 'En az 8 gece hikâyesi keşfet']
        ] as const
        const statCards = `<div class="wealthGrid">
          <article class="kpiCard tealTone"><div class="kpiHead">${icon('moon')}<small>En Uzun Yolculuk</small></div><strong>${m.best} gün</strong><small>Toplam ${m.daysSurvived ?? 0} gün tamamlandı</small></article>
          <article class="kpiCard goldTone"><div class="kpiHead">${icon('coin')}<small>En Yüksek Servet</small></div><strong>₺${sign(m.bestWorth ?? 0)}</strong><small>Toplam kazanç ₺${sign(m.totalEarned ?? 0)}</small></article>
          <article class="kpiCard mintTone"><div class="kpiHead">${icon('career')}<small>Kazanılan Finaller</small></div><strong>${m.wins}</strong><small>Zirve ${m.summit ?? 0} · Dükkân ${m.shop} · Sofra ${m.kitchen}</small></article>
          <article class="kpiCard brickTone"><div class="kpiHead">${icon('bolt')}<small>Sokak Emekleri</small></div><strong>${m.shiftsWorked ?? 0} vardiya</strong><small>${m.fishCaught ?? 0} balık · ${m.mealsShared ?? 0} paylaşım</small></article>
        </div>`
        const achieveGrid = '<div class="achieveGrid">' + badges.map(([name, unlocked, desc]) =>
          `<div class="achieveCard ${unlocked ? 'done' : ''}"><span>${unlocked ? '★' : '🔒'}</span><div><b>${name}</b><small>${desc}</small></div></div>`
        ).join('') + '</div>'
        const diaryEntries = nights.map(([name, text], i) => m.stories[i] ? '<details><summary>' + name + '</summary><p>' + text + '</p></details>' : '').join('')
        const emptyDiary = '<div class="parchmentCard emptyDiary"><b>Gece Defteri Henüz Boş</b><small>İstanbul’da 22.00’den sonra yaşadığın her gece hikâyesi burada kalıcı olarak saklanır.</small></div>'
        html = panel('Hikâyeler ve Başarımlar', statCards + '<h3>Başarımlar · ' + badges.filter(b => b[1]).length + '/' + badges.length + '</h3>' + achieveGrid + `<h3>Gece defteri · ${seenStories}/24</h3>` + (seenStories ? diaryEntries : emptyDiary))
        break
      }
      case 'SETTINGS': {
        const exportBackup = () => {
          const json = g.exportSave()
          try {
            const blob = new Blob([json], { type: 'application/json' })
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = 'son-kurus-yedek.json'
            link.click()
            setTimeout(() => URL.revokeObjectURL(url), 1000)
            this.saveNote = 'Yedek dosyası indirildi (son-kurus-yedek.json).'
          } catch {
            this.saveNote = 'Yedek oluşturuldu.'
          }
          g.revision++
        }
        const importBackup = () => {
          const input = document.createElement('input')
          input.type = 'file'
          input.accept = '.json,application/json'
          input.onchange = () => {
            const file = input.files?.[0]
            if (!file) return
            file.text().then(text => {
              const res = g.importSave(text)
              this.saveNote = res.message
              this.sync()
            }).catch(() => {
              this.saveNote = 'Dosya okunamadı.'
              g.revision++; this.sync()
            })
          }
          input.click()
        }
        html = panel('Ayarlar',
          '<div class="settingsGroup"><h3>Kontroller</h3>' + this.controlSettings() + '</div>' +
          '<div class="settingsGroup"><h3>Ses Ayarları</h3>' + this.audioControls() + '</div>' +
          '<div class="settingsGroup"><h3>Diyalog</h3>' +
          this.btn('Diyalog · ' + (this.reveal ? 'Harf harf' : 'Anında'), () => { this.reveal = !this.reveal; write('reveal', this.reveal); g.revision++ }, 'eye', this.reveal ? 'toggleOn' : '') + '</div>' +
          '<div class="settingsGroup"><h3>Kayıt Yedekleme (.json)</h3><div class="row">' +
          this.btn('Kaydı dışa aktar', exportBackup, 'book') +
          this.btn('Kaydı içe aktar', importBackup, 'arrow') + '</div></div>' +
          (this.saveNote ? '<p class="receipt" role="status">' + this.saveNote + '</p>' : ''))
        break
      }
      case 'PLAYING': {
        if (!p) { html = ''; break }
        if (g.waking) this.app.classList.add('waking')
        const activePosture = postures.find(item => item.id === p.posture) ?? postures[0]
        const hasAltPosture = postures.some(item => item.item !== undefined && p.bag[item.item] > 0)
        const begBtn = this.btn(
          p.begging ? 'Durdur' : (activePosture.id === 'sit' ? 'Dilen <kbd class="kbdHint">B</kbd>' : activePosture.name + ' <kbd class="kbdHint">B</kbd>'),
          () => g.toggleBegging(),
          'coin',
          p.begging ? 'begActive' : 'begIdle'
        )
        const postureBtn = hasAltPosture && p.begging ? this.btn('Duruş <kbd class="kbdHint">C</kbd>', () => g.cyclePosture(), 'settings', 'postureBtn') : ''
        const sleepBtn = this.btn(
          p.streetSleep ? 'Kalk <kbd class="kbdHint">G</kbd>' : (g.onBench ? 'Bankta Yat <kbd class="kbdHint">G</kbd>' : p.bag[24] > 0 ? 'Tulumla Yat <kbd class="kbdHint">G</kbd>' : p.bag[19] > 0 || p.blanket ? 'Kartonla Yat <kbd class="kbdHint">G</kbd>' : 'Köşede Yat <kbd class="kbdHint">G</kbd>'),
          () => g.toggleStreetSleep(),
          'sleep',
          p.streetSleep ? 'sleepActive' : 'sleepBtn'
        )
        const hudLabels = ['Tokluk', ...stats.slice(1)]
        html = `<aside class="glass stats" aria-label="Karakter durumu">
          <div class="placeHead"><strong id="place"></strong><span id="tierBadge" class="tierPill"></span></div>
          ${hudLabels.map((n, i) => `<div class="statRow" id="sr${i}" style="--bar:${['#f2a359', '#67c8f0', '#f07b7e', '#f2bd4e', '#76d49f'][i]}">${icon((['food', 'water', 'heart', 'heat', 'bolt'] as Icon[])[i])}<span>${n}</span><meter aria-label="${n}" id="m${i}" max="100"></meter><b id="v${i}"></b></div>`).join('')}
          <small id="status"></small></aside>
        <aside class="corner">
          <div class="glass clock"><span class="dayIcon" id="dayIcon" aria-hidden="true">${icon(p.time >= 1140 || p.time < 360 ? 'moon' : 'sun')}</span><strong id="clock"></strong><small class="clockSub"><span id="weatherIcon">${weatherIcon(g.weather)}</span><span id="weather"></span> <span id="savedAt" role="status"></span></small></div>
          <div class="row topNav">
            <div class="glass money">${icon('coin')}<b id="cash"></b><small id="bankSmall"></small></div>
            ${this.btn('Çanta', nav('BAG'), 'bag', 'navPill')}
            ${this.btn('Kariyer', nav('CAREER'), 'career', 'navPill mobHide')}
            ${this.btn('Harita', () => this.openPage('map'), 'map', 'navPill')}
            ${this.btn('Günlük', () => this.openPage('journal'), 'book', 'navPill mobHide')}
            ${g.hasHome?this.btn('Evim',()=>g.returnHome(),'home','navPill homeAccess'):''}
            <span class="mobHide">${this.sound()}</span>
            ${this.btn('Menü', nav('PAUSED'), 'pause', 'navPill menuPill')}
          </div>
        </aside>
        <div id="saveError" hidden><span role="alert">İlerleme kaydedilemedi.</span>${this.btn('Yeniden dene', () => g.retrySave())}</div>
        <div id="traffic" aria-hidden="true"></div>
        <div class="missionStack">
        ${p.endless?'':this.btn(this.keyArt()+'<span><small id="homeTitle">KENDİ ODAMIN ANAHTARI</small><b id="homeNext"></b></span><i>›</i>',()=>{g.panel='journey';g.go('BUILDING_MODAL')},undefined,'homeHud')}
        <div class="missionSubRow">
        ${p.firstNight?'':this.btn('<b id="dailyLabel">Günün olayı</b> ›',()=>{g.panel='daily';g.go('BUILDING_MODAL')},undefined,'dailyHud')}
        ${!p.firstNight&&g.cityMood!=='normal'?this.btn('★ '+g.cityMoodInfo.name,nav('CAREER'),undefined,'moodHud'):''}
        </div>
        <div id="route" role="status"></div></div>
        <div id="stick"><i id="thumb"></i></div>
        <div id="zoomControls" aria-label="Kamera mesafesi">${this.zoomButton(false)}<span id="zoomLabel"></span>${this.zoomButton(true)}</div>
        <div id="controls"><span><kbd>A</kbd><kbd>D</kbd> Yürü</span><span><kbd>E</kbd> Etkileşim</span><span><kbd>B</kbd> Dilen</span><span><kbd>G</kbd> Yat</span><span><kbd>F</kbd> Çöp</span><span><kbd>T</kbd> Ateş</span></div>
        ${g.waking ? this.btn('<small>KENDİ ODAMIN ANAHTARI · 1/6</small>Barınağa yürü · 12 m<small>İlk gece · 21.00’den önce içeri gir</small>', () => g.followJourney(), 'moon', 'nightGoal') : ''}
        <div id="begMonitor" hidden><div class="begMonRow"><span id="begStreakLbl">★ Seri 0/3 (+₺6)</span><span id="begHeatLbl">Zabıta %0</span></div><meter id="begHeatBar" max="100" value="0"></meter><small id="begOppLbl"></small></div>
        <div id="actionDock">
          <div id="walk" hidden>${this.btn('Dur', () => g.stopWalking(), 'pause')}</div>
          <div id="ask" hidden>${this.btn('Konuş', () => g.requestHelp(), 'chat')}</div>
          <div id="streetTools">${begBtn}${postureBtn}${sleepBtn}</div>
          <div id="actions" aria-live="polite"></div>
        </div>`
        this.actionKey = ''
        this.lastWeather = -1
        this.lastNight = -1
        this.base = this.handlers.length
        break
      }
      case 'CAREER':
        html = panel('Dilencilikten Zirveye · Kariyer', this.careerBody(), false)
        break
      case 'PAUSED': {
        if (this.book.page === 'map') {
          this.app.classList.add('atlas')
          html = panel('Mahalle haritası', this.radioCard() + this.book.map(g, (label, click, cls, reason) => this.btn(label, click, undefined, cls, reason)))
          break
        }
        if (this.book.page === 'journal') {
          this.app.classList.add('journal')
          html = panel('Görev günlüğü', this.radioCard() + this.book.tasks(g, (n, f, c) => this.btn(n, f, undefined, c)) + this.book.journal(g) + modes())
          break
        }
        if (!p) { html = panel('Mola', primary('Devam et', nav('PLAYING')) + this.btn('Ana menü', nav('MENU'), 'home')); break }
        const tabs: ['main' | 'audio' | 'goals' | 'help', string][] = [
          ['main', 'Özet'], ['audio', 'Ses & Kontrol'], ['goals', 'Hedefler'], ['help', 'Yardım']
        ]
        const tabBar = '<nav class="tabBar" aria-label="Mola sekmeleri">' +
          tabs.map(([id, label]) => this.btn(label, () => { this.pauseTab = id; g.revision++ }, undefined, this.pauseTab === id ? 'selected' : '')).join('') +
          '</nav>'
        let tabBody = ''
        if (this.pauseTab === 'main') {
          tabBody = '<div class="saveLine">' + this.book.name(g.zone) + ' · Gün ' + p.day + ' (' + g.weekdayLabel + ' · ' + g.seasonLabel + ') · ' + clock(p.time) + '<small>' + (storageOK ? '✓ Kaydedildi · ' + clock(g.saved.time) : 'Kayıt bekliyor') + '</small></div>' +
            `<div class="wealthGrid pauseSnapshot">
              <article class="kpiCard goldTone"><div class="kpiHead">${icon('coin')}<small>Nakit & Banka</small></div><strong>₺${sign(p.cash)}</strong><small>${p.bank > 0 ? 'Banka ₺' + sign(p.bank) : 'Zula ₺' + sign(p.stash)}</small></article>
              <article class="kpiCard tealTone"><div class="kpiHead">${icon('career')}<small>Yaşam & Gündem</small></div><strong>${tiers[g.tier][0]} · ${healthLabels[p.health]}</strong><small>${g.cityMoodInfo.name}</small></article>
            </div>` +
            '<div class="pauseGrid">' +
            this.btn('Kariyer', nav('CAREER'), 'career', 'tileBtn') +
            this.btn('Yetenekler', nav('SKILLS'), 'skill', 'tileBtn') +
            this.btn('Harita', () => this.openPage('map'), 'map', 'tileBtn') +
            this.btn('Günlük', () => this.openPage('journal'), 'book', 'tileBtn') +
            '</div>'
        } else if (this.pauseTab === 'audio') {
          tabBody = '<div class="settingsGroup"><h3>Kontroller</h3>' + this.controlSettings() + '</div>' +
            '<div class="settingsGroup"><h3>Ses Ayarları</h3>' + this.audioControls() + '</div>'
        } else if (this.pauseTab === 'goals') {
          tabBody = '<div class="goalsList">' + goal() + '</div>' +
            (p.completed ? '' : this.btn(p.endless ? 'Hikâye moduna dön' : 'Sonsuz moda geç', () => g.toggleEndless(), 'arrow'))
        } else {
          tabBody = '<div class="helpBox"><p>Gerçek bir İstanbul sokağındasın: yağmurda araçlar su sıçratabilir, karda ayak izin kalır, gece yankesiciler ve zabıta devriyeleri sokakta gezer.</p>' +
            (this.isTouch
              ? '<div class="keyGrid">' +
                '<div><b>Joystick / Dokun:</b> Sol alttaki joystick ile veya doğrudan sokağa dokunarak yürü</div>' +
                '<div><b>Sarı Düğme:</b> Kapıdan gir, çöp karıştır, varilde ısın veya konuş</div>' +
                '<div><b>Dilen &amp; Yat:</b> Sokakta bahşiş topla veya karton/bankta dinlen</div>' +
                '<div><b>Ayarlar:</b> Ses &amp; Kontrol sekmesinden joystick boyutunu ve kamerayı ayarla</div>' +
                '</div></div>'
              : '<div class="keyGrid">' +
                '<div><kbd>A</kbd><kbd>D</kbd> Yürü / <kbd>Shift</kbd> Koş</div>' +
                '<div><kbd>E</kbd> Kapı & Etkileşim</div>' +
                '<div><kbd>B</kbd> Dilen / Sat · <kbd>C</kbd> Duruş</div>' +
                '<div><kbd>G</kbd> Köşede Kartonla Yat</div>' +
                '<div><kbd>F</kbd> Çöp Kutusu Karıştır</div>' +
                '<div><kbd>T</kbd> Varil Ateşinde Isın / Besle</div>' +
                '<div><kbd>H</kbd> Yayayla Konuş</div>' +
                '<div><kbd>K</kbd> Kariyer · <kbd>I</kbd> Çanta · <kbd>M</kbd> Harita · <kbd>J</kbd> Günlük</div>' +
                '<div><kbd>Q</kbd> Ana Hikâye · <kbd>P</kbd> İskele</div>' +
                '</div></div>')
        }
        html = panel('Mola',
          tabBar + '<div class="tabBody">' + tabBody + '</div>' +
          '<div class="pauseFooter">' +
          primary('Devam et', nav('PLAYING')) +
          this.btn('Kaydet ve ana menüye dön', () => { if (g.save()) g.go('MENU'); else g.go('PLAYING') }, 'home') +
          '</div>')
        break
      }
      case 'BUILDING_MODAL': {
        if(g.panel==='daily'){
          html=panel('Mahalle postası',this.dailyBody())
          break
        }
        if(g.panel==='store'){
          const a=g.activities,id=a.shop,c=a.customer(g)
          const open=c.remaining>0&&p.time+c.duration<1320
          const instruction=!open?'Bugünlük kapattık.':a.carried>=0?'Hazır · '+products[id][a.carried]+' → '+c.name:a.inService?c.name+' → '+products[id][a.pending]:c.name+' bekliyor · Müşteriye dokun'
          html=panel(businesses[id].name,'<div class="roomInfo"><span>'+clock(p.time)+' · ₺'+p.cash+'</span><span>'+c.remaining+' müşteri · ₺'+c.pay+' / '+c.duration+' dk</span></div>'+
            '<div class="interactive">'+storeArt(g)+'</div><div class="roomGoal"><b>'+instruction+'</b><small>'+(this.isTouch?'Hizmet vermek için tezgâha veya müşteriye dokun.':'Tezgâha veya kişiye dokun. Klavyede WASD ile yürü, E ile etkileşime gir.')+'</small></div>'+
            '<div class="roomMessage" role="status">'+(a.note||'Solda müşteriler, ortada ürünler, sağda çalışan noktası.')+'</div>'+
            '<small>'+(p.staff[id]?'Görevi değiştirmek için çalışana dokun. Üretim günlük kâra %22 ekler, servis süreyi 10 dakikaya indirir, satış müşteri başına ₺40 ekler.':'Sağdaki işe alım noktasından ₺120 karşılığında çalışan alabilirsin.')+'</small>'+
            (g.hasHome&&!a.inService?this.tripButton('home','Eve dön'):'')+
            this.btn('Sokağa çık',nav('PLAYING'),'back','exit'))
          break
        }
        if(g.panel==='fishing'){
          const a=g.activities,f=a.fishing
          const total=p.fish.reduce((n,v,i)=>n+v*prices[i],0)
          const prompt=f==='wait'?'Şamandırayı izle…':f==='bite'?'Balık vurdu! Şimdi çek!':f==='reel'?'Yeşildeyken sar · '+a.hits+'/2':'Oltayı at · 20 dk · 4 day.'
          const castReason = f === 'idle' && (p.time >= 1300 || p.stats[4] < 4) ? '20 dk ve 4 dayanıklılık gerekli' : ''
          const track = f === 'reel'
            ? '<div class="lineTrack"><b style="left:'+((a.sweet-g.reelRadius)*100)+'%;width:'+(200*g.reelRadius)+'%"></b><i></i></div>'
            : ''
          const bagChips = '<div class="fishBag">' + fishNames.map((n,i)=>'<span>'+n+' <b>×'+p.fish[i]+'</b></span>').join('') + '</div>'
          const actionRow = '<div class="fishingActions">' +
            (total&&f==='idle'?this.btn('Sat · ₺'+total,()=>a.sellFish(g),'coin','gold'):'') +
            (g.hasHome&&f==='idle'?this.tripButton('home','Eve dön'):'') +
            this.btn('Sokağa dön',nav('PLAYING'),'back','exit') +
            '</div>'
          html=panel('İskele · Balık tut',
            '<div class="fishingLayout">'+
              '<div class="fishingStage">'+pierArt(g)+track+'</div>'+
              '<div class="fishingSide">'+
                '<div class="roomInfo"><span>'+clock(p.time)+' · ₺'+p.cash+'</span><span>Day. '+Math.floor(p.stats[4])+'/100</span></div>'+
                this.btn(prompt,()=>a.cast(g),undefined,'castLine '+(f==='bite'||f==='reel'?'gold':''),castReason)+
                '<div class="roomMessage" role="status">'+(a.note||(this.isTouch?'Şamandıra batınca çek, sonra yeşil aralıkta iki kez sar.':'Şamandıra batınca çek. Ardından yeşil aralıkta iki kez sar.'))+'</div>'+
                bagChips+
                actionRow+
              '</div>'+
            '</div>')
          break
        }
        if(g.indoorsAtHome){
          this.app.classList.add('atHome')
          html=panel(p.housing===3?'Boğaz Rezidansı':'Evim · '+this.book.name(p.homeZone),this.roomBody())
          break
        }
        if(g.panel==='journey'){
          html=panel(g.hasHome?'Yeni hayat':'Kendi odamın anahtarı',this.journeyBody())
          break
        }
        if (g.panel === 'gigs') {
          const gigs = g.todayGigs
          const rows = gigs.map(gig => {
            const reason = gig.done ? 'Tamamlandı ✓'
              : g.gigsRemaining <= 0 ? 'Bugünkü 2 ilan hakkın doldu'
                : p.time + gig.minutes >= 1320 ? '22.00’ye kadar yetişmez'
                  : p.stats[4] < gig.stamina ? gig.stamina + ' dayanıklılık gerekli'
                    : p.stats[1] < gig.reqHygiene ? gig.reqHygiene + ' hijyen gerekli'
                      : p.docs < gig.reqDocs ? gig.reqDocs + ' evrak gerekli'
                        : ''
            const bonus = g.hasPerk('gece_kusu') && p.time >= 1140 ? 18 : 0
            const rewardLine = '+₺' + (gig.pay + bonus) + (gig.repGain ? ' · +1 itibar' : '') + (gig.docsGain ? ' · +' + gig.docsGain + ' evrak' : '')
            return `<article class="gigCard ${gig.done ? 'done' : ''}"><div><b>${gig.title}</b><small>${gig.desc}</small><small class="gigMeta">${gig.minutes} dk · −${gig.stamina} dayanıklılık · ${rewardLine}</small></div>` +
              this.btn(gig.done ? 'Yapıldı' : 'İşi al · +₺' + (gig.pay + bonus), () => g.doGig(gig.slot), 'coin', gig.done ? '' : 'gold', reason) + '</article>'
          }).join('')
          html = panel('Günlük Mahalle İlan Panosu',
            '<div class="ledger">' + clock(p.time) + ' · Kalan ilan hakkı: ' + g.gigsRemaining + '/2 · Dayanıklılık ' + sign(p.stats[4]) + '/100</div>' +
            '<p>Her gün semtten üç farklı geçici iş düşer. Gündüz vardiyana ek gelir, itibar ve evrak kazanabilirsin.</p>' +
            '<div class="gigList">' + rows + '</div>' +
            '<div class="modalFooter">' + this.btn('İş ofisine dön', () => this.talk('door'), 'back') + this.btn('Sokağa dön', nav('PLAYING'), 'back', 'exit') + '</div>', true)
          break
        }
        const shiftEv = g.shiftEvent
        if (shiftEv) {
          const opts = shiftEv.options.map((opt, idx) =>
            this.btn(opt.label + '<small>' + opt.detail + '</small>', () => g.resolveShiftEvent(idx as 0 | 1), idx === 0 ? 'bolt' : 'heart', idx === 0 ? 'gold' : '')
          ).join('')
          html = panel('İş Yeri Olayı · ' + shiftEv.title,
            `<div class="parchmentCard shiftCard"><small>VARDİYA KARARI</small><b>${shiftEv.title}</b><p>${shiftEv.story}</p></div>` +
            `<div class="answers">${opts}</div>`,
            false, false)
          break
        }
        const file=g.fileTask
        if(file){
          const receipt=g.fileReceipt?'<div class="fileSeal">'+g.fileReceipt+'</div>':''
          const options=file.options.map((label,i)=>this.btn(label,()=>g.stampFile(file.round,i),'book','fileChoice')).join('')
          html=panel('Evrak masası', '<div class="ledger">Dosya '+(file.round+1)+'/3 · '+clock(p.time)+' · '+Math.floor(p.docs)+'/100 evrak</div>'+
            '<p>Mahalle adı ve numarası fişle aynı olan dosyayı seç. Her dosya 12 dakika sürer.</p>'+
            '<div class="fileTicket"><small>İSTANBUL · ARŞİV FİŞİ</small><b>'+file.code+'</b>'+receipt+'</div>'+
            '<div class="answers fileChoices">'+options+'</div><small>Doğru eşleşme +'+(p.origin===3?'7,5':'10')+' evrak. Hatalı dosyayı görevli düzeltir, +'+(p.origin===3?'2,25':'3')+' evrak alırsın.</small>')
          break
        }
        const meeting=g.reunion
        if(meeting){
          const source=g.neighbourhood.visit!.source
          const context=meeting.relay?g.walkerName(source)+' aracılığıyla':meeting.days+' gün önce · '+meeting.label
          html=panel(meeting.relay?'İyilik elden ele':'Yine karşılaştık',
            '<div class="speech">'+portrait(g.helperId%7)+'<div><strong>'+g.helperName+'</strong><small>'+context+'</small></div></div>'+
            '<p class="reunionStory">“'+meeting.reply+'”</p><div class="answers">'+
            this.btn((meeting.relay?'Tanıştığımıza sevindim':'Teşekkür ederim')+' · '+meeting.benefit,()=>g.answerVisit(),'heart','gold acceptVisit')+
            (meeting.relay?'':this.btn('Payımı ihtiyacı olan birine ver',()=>g.answerVisit(true),'chat','passVisit'))+
            '</div>'+this.btn('Sonra konuşalım',nav('PLAYING'),'back','exit'))
          break
        }
        const incident = g.encounter
        if (g.panel === 'encounter' && incident) {
          const who = g.walkerName(incident.actor.id)
          html = panel(incident.title, '<div class="speech">' + portrait(incident.actor.id%7) +
            '<div><strong>' + who + '</strong><small>' + this.book.name(g.zone) + ' · ' + clock(p.time) +
            '</small></div></div><p>“' + incident.call + '”</p><p>' + incident.story +
            '</p><div class="answers">' + this.actions(g.encounterActions()) + '</div>')
          break
        }
        if (g.cart && (g.panel === 'cart' || g.panel === 'serve')) {
          const cart = g.cart, order = g.order
          const menu = '<div class="cartMenu"><b>' + cart.food + ' ₺' + cart.price + '</b><b>' + cart.drink + ' ₺4</b></div>'
          const body = order
            ? '<small>Müşteri ' + (order.round + 1) + '/3 · Bahşiş ₺' + order.tips + '</small>' +
              (order.round ? '<p class="receipt">' + p.journal.at(-1) + '</p>' : '') +
              '<p>“' + order.food + ' ' + cart.food.toLocaleLowerCase('tr-TR') + ', ' + order.drink + ' ' + cart.drink.toLocaleLowerCase('tr-TR') + ' lütfen. Buyur, ₺' + order.paid + '.”</p>' +
              '<b>Ne kadar para üstü vereceksin?</b><div class="answers changeDue">' +
              order.options.map((amount,i) => this.btn((this.isTouch ? '' : '<kbd>' + (i + 1) + '</kbd> ') + '₺' + amount, () => g.serve(order.round,amount))).join('') +
              '</div><small>Şimdi ayrılırsan bu mahalledeki vardiyan biter.</small>'
            : '<p>' + (p.time < 900 ? '“Simitler biraz önce fırından çıktı. Çay da demli.”' : '“Kestane kebap! Salebi de sıcak tutuyorum.”') +
              '</p><small>Üç müşteriye para üstü ver. Müşteri başına ₺4, doğru hesapla ₺4 daha kazan. Üçü de doğruysa +1 itibar. Her mahallede günde bir vardiya.</small>' +
              '<div class="answers">' + this.actions(g.choices()) + '</div>'
          html = panel(cart.name + ' · Seyyar tezgâh', '<div class="ledger">' + clock(p.time) + ' · Nakit ₺' + p.cash + ' · Kapanış 21.00</div>' + menu + body +
            this.btn('Sokağa dön', nav('PLAYING'), 'back', 'exit'))
          break
        }
        const fm = g.transmission
        if (fm && (g.panel === 'broadcast' || g.panel === 'broadcastResult')) {
          const result = g.panel === 'broadcastResult'
          const receipt = result ? '<p class="receipt" role="status">' + p.journal.at(-1) + '</p>' : ''
          const text = fm.waiting ? 'Nevin kaseti cebine koyuyor. “Yarın sabah barınakta buluşalım. Mikrofon sende.”'
            : result && !fm.complete ? 'Nevin sana boş kaseti uzatıyor. “Kaydı bugün yetiştiremezsen yarın da olur.”' : fm.story
          const choices = result ? '' : fm.options.map((o, i) => this.btn(o.label + ' · ' + o.cost + ' dk<small>' + o.gain + '</small>',
            () => g.broadcastChoice(i), 'music', 'quest', p.time + o.cost >= 1320 ? 'Yarın tekrar gel · 22.00’de kapanıyor' : '')).join('')
          html = panel('Mahalle radyosu', receipt + this.radioCard(true) + '<p>' + text + '</p><div class="answers">' + choices + '</div>' +
            this.btn('Sokağa dön', nav('PLAYING'), 'back', 'exit'))
          break
        }
        if (g.panel === 'aid' || g.panel === 'aidResult') {
          const result = g.panel === 'aidResult'
          const asked = p.asked[g.helperId], shared = p.shared[g.helperId], food = g.spareFood
          const intro = '<div class="speech">' + portrait(g.helperId % 7) + '<div><strong>' + g.helperName + '</strong><small>' + this.book.name(g.zone) + ' · ' + clock(p.time) + '</small></div></div>'
          const response = result ? g.aidReply : recall(g,g.helperId)||(asked || shared ? 'Yine karşılaştık. Nasılsın?' : 'Merhaba, bir şey mi soracaktın?')
          const target = g.suggestedBlock
          const follow = target >= 0 && Math.abs(p.x - target * 12) >= 1.55
            ? primary('Tarif edilen yere yürü', () => { g.go('PLAYING'); g.walkTo(target * 12) }) : ''
          const shareReason = shared ? 'Bugün paylaştın' : food < 0 ? 'Çantanda yiyecek yok' : ''
          const body = result
            ? '<p class="receipt" role="status">' + g.aidReceipt + '</p>' + follow + this.btn('Sokağa dön', nav('PLAYING'), 'back', follow ? 'exit' : 'gold')
            : '<small>' + (asked ? 'Bugün bu kişiden yardım istedin.' : 'Aynı kişiden günde bir kez yardım isteyebilirsin.') + '</small><div class="answers streetTalk">' +
              (asked ? '' : this.btn('Bozuk paranız var mı? · 2 dk', () => g.askFor('money'), 'coin') +
                this.btn('Yiyecek bir şeyiniz var mı? · 2 dk', () => g.askFor('food'), 'food')) +
              this.btn((food < 0 ? 'Yiyecek' : items[food]) + ' paylaş · 2 dk', () => g.shareFood(), 'heart', '', shareReason) +
              this.btn('Yol tarifi sor', () => this.talk('aidDirections'), 'map', 'quest') +
              '</div>' + this.btn('Sokağa dön', nav('PLAYING'), 'back', 'exit')
          html = panel('Sokak sohbeti', intro + '<p class="reply">' + response + '</p>' + body)
          break
        }
        if (g.panel === 'aidDirections') {
          const places = ['Barınak', 'Kütüphane', 'Fırın', 'Geri dönüşüm deposu', 'Halk kliniği', 'İş & Banka ofisi', 'Emlak & Yatırım ofisi']
          const rows = places.map((name, i) => this.btn(name, () => g.askDirections(i), 'map')).join('')
          html = panel('Yol tarifi', '<p>' + g.helperName + ' en yakın yeri haritanda işaretleyecek. Bu konuşma 1 dakika sürer.</p><div class="answers streetTalk">' + rows + '</div>' + this.btn('Sohbete dön', () => this.talk('aid'), 'back', 'exit'))
          break
        }
        const local = ['door', 'advice', 'delivery', 'cat'].includes(g.panel)
        const title = g.panel === 'cat' ? (p.laleTrust < 0 ? 'Tekir nerede?' : 'Çiçekçi Lale · Güven ' + p.laleTrust + '/3') : g.panel === 'bin' ? 'Çöp Kutusu · ' + buildings[g.building] : g.panel === 'work' ? 'Tamir Tezgâhı' : g.panel === 'bench' ? 'Park Bankı' : buildings[g.building]
        const info = '<div class="ledger">' + clock(p.time) + ' · Nakit ₺' + sign(p.cash) + (p.bank ? ' · Banka ₺' + sign(p.bank) : '') + ' · ' + sign(p.docs) + ' evrak · ' + p.rep + ' itibar</div>'
        const binNote = g.building === 2 ? 'Fırın çöpü: karton, kâğıt ve bayat yemek (ateşte ısıtırsan güvenli!).' : g.district === 3 || g.building === 3 ? 'Sanayi çöpü: metal, elektronik hurda ve bakır tel çıkabilir.' : g.building === 4 ? 'Klinik yanı: eldivensiz derin karıştırmada yüksek kesik riski!' : 'Hızlı arama güvenlidir; derin karıştırma 2× hurda verir ama kirletir.'
        const extra = g.panel === 'bin' ? '<small>' + binNote + '</small>' : g.panel === 'door' && !g.building ? '<small>' + g.shelter.map(i => traits[i]).join(' · ') + (g.hasResidency ? ' · ✓ İkametgâhlı (−10 evrak & yer garantisi)' : ' · Güven ' + p.relationships[0] + '/3') + (g.shelterFull ? ' · Kış yoğunluğu: Yataklar doldu!' : '') + '</small>' : g.panel === 'door' && g.building === 6 ? (p.endless ? goal() : '<small>Pansiyondan Boğaz Rezidansı’na, ilk dükkândan İstanbul’un Zirvesi’ne yatırım yap.</small>') : ''
        html = panel(title, info + extra + (local ? this.conversation() : '<div class="answers">' + this.actions(g.choices()) + '</div>') + '<div class="modalFooter">' + this.btn('Sokağa dön', nav('PLAYING'), 'back', 'exit') + '</div>', true)
        break
      }
      case 'SKILLS': {
        const skillIcons: Icon[] = ['tool', 'music', 'bolt', 'book']
        const skillHtml = skills.map(([n, ...list], i) => {
          const lvl = g.level(i)
          return `<article class="skillCard"><div class="skillHead">${icon(skillIcons[i])}<div><b>${n}</b><small>${sign(p.xp[i])} / 100 deneyim</small></div><span class="lvlBadge">Sv.${lvl}/5</span></div><meter max="100" value="${p.xp[i]}"></meter><div class="milestones">${list.map((a, k) => '<small class="' + (k < lvl ? 'done' : 'locked') + '"><i>' + (k < lvl ? '✓' : k + 1) + '</i> ' + a + '</small>').join('')}</div></article>`
        }).join('')
        const unlocked = g.unlockedPerks
        const equipped = p.perks ?? []
        const cats: PerkCategory[] = ['street', 'survival', 'career', 'social']
        const perkSections = cats.map(cat => {
          const cards = PERKS.filter(pk => pk.category === cat).map(pk => {
            const isOpen = unlocked.includes(pk.id)
            const isOn = equipped.includes(pk.id)
            const toggleBtn = isOpen
              ? this.btn(isOn ? '✓ Aktif (Çıkar)' : 'Kuşan', () => g.toggleRunPerk(pk.id), undefined, isOn ? 'selected' : '', !isOn && equipped.length >= MAX_ACTIVE_PERKS ? 'En fazla 4 aktif' : '')
              : `<span class="perkLock">🔒 ${pk.unlockHint}</span>`
            return `<article class="perkCard ${isOn ? 'active' : isOpen ? 'unlocked' : 'locked'}"><div><b>${isOn ? '★ ' : ''}${pk.name}</b><small>${pk.effect}</small></div>${toggleBtn}</article>`
          }).join('')
          return `<div class="perkCatBlock"><h4>${PERK_CATEGORIES[cat]}</h4><div class="perkGrid">${cards}</div></div>`
        }).join('')
        html = panel('Yetenekler ve Ayrıcalıklar',
          skillHtml +
          `<div class="perkSectionHead"><h3>Kalıcı Ayrıcalıklar · ${unlocked.length}/${PERKS.length} Açık · ${equipped.length}/${MAX_ACTIVE_PERKS} Kuşanılı</h3>` +
          '<small>Oyun başarılarıyla kalıcı ayrıcalıklar açılır; aynı anda en fazla 4 ayrıcalık kuşanabilirsin.</small></div>' +
          perkSections, false)
        break
      }
      case 'BAG': {
        const gearCards = gear.map((n, i) => {
          if (i === 3 && !p.blanket) return ''
          const wetPct = sign(p.wet[i])
          const condPct = sign(p.gearCond[i])
          const worn = p.worn[i]
          const condColor = p.gearCond[i] < 35 ? '#eb8878' : p.gearCond[i] < 65 ? '#f2a359' : '#76d49f'
          return `<article class="gearCard ${worn ? 'worn' : ''}">
            <div class="gearTop">${gearIcon(i)}<div><b>${n}</b><small class="${p.wet[i] < 5 ? 'gearDry' : ''}">${p.wet[i] < 5 ? 'Kuru ✓' : '%' + wetPct + ' ıslak'}${p.gearCond[i] < 45 ? ' · Yıprandı' : ''}</small></div></div>
            <div class="gearMetrics">
              <div class="gearBar"><span>Sağlamlık</span><meter max="100" value="${p.gearCond[i]}" style="--bar:${condColor}"></meter><b>%${condPct}</b></div>
              ${p.wet[i] > 0 ? `<div class="gearBar"><span>Islaklık</span><meter max="100" value="${p.wet[i]}" style="--bar:#67c8f0"></meter><b>%${wetPct}</b></div>` : ''}
            </div>
            ${this.btn(worn ? 'Giyili · Çıkar' : 'Giy', () => { p.worn[i] = !p.worn[i]; g.revision++; g.save() }, undefined, worn ? 'quest' : '')}
          </article>`
        }).join('')
        const bagSlots = items.map((n, i) => {
          if (!p.bag[i]) return ''
          const actBtn = [0, 1, 2, 9, 10, 12, 15, 16].includes(i)
            ? this.btn(i === 9 && p.umbrella || i === 12 && p.heat ? 'Kapat' : i === 10 ? 'Dinle' : i === 16 ? 'İç' : 'Kullan', () => g.use(i), undefined, i < 3 || i === 16 ? 'gold' : 'quest', i === 15 && p.tea ? 'Boş' : '')
            : i === 20
              ? this.btn('Çiğ ye (%35 risk)', () => g.use(20)) + (g.nearLitFire ? this.btn('Ateşte ısıt & ye', () => { g.go('PLAYING'); g.heatStaleFood() }, 'heat', 'quest') : '')
              : i === 19 || i === 24
                ? this.btn(p.streetSleep ? 'Yattığın yerden kalk' : (i === 24 ? 'Tulumla yat' : 'Kartonla yat'), () => { g.go('PLAYING'); g.toggleStreetSleep() }, 'sleep', 'quest')
                : ''
          const dogBtn = i < 3 && (p.met || p.dog) ? this.btn('Köpeğe ver', () => g.use(i, true)) : ''
          const hintText = i === 21 ? 'Yağmurda karton ve giysileri %75 korur'
            : i === 22 ? 'Derin çöpte sıfır kesik & soğuk koruması'
            : i === 23 ? 'Varil ateşinde 2× uzun yanar'
            : i === 25 ? '+20 kg hurda taşıma kapasitesi aktif'
            : 'Zanaat / satış malzemesi'
          const actionsHtml = actBtn || dogBtn ? `<div class="row">${actBtn}${dogBtn}</div>` : `<small class="itemHint">${hintText}</small>`
          return `<article class="itemCard"><div class="itemHead">${itemIcon(i)}<b>${n}</b><span class="qtyBadge">×${p.bag[i]}</span></div>${actionsHtml}</article>`
        }).join('')
        html = panel('Çanta ve Kıyafet', this.actions(g.companionActions()) +
          '<h3>Katmanlar · ' + wardrobes[p.wardrobe].name + '</h3><div class="gearGrid' + (p.blanket ? '' : ' threeCol') + '">' + gearCards + '</div>' +
          '<h3>Taşıdıkların · ' + g.weight.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' / ' + g.capacity + ' kg</h3><small>' + (g.weight > g.capacity ? 'Fazla yük yürüyüşünü yavaşlatıyor. ' : '') + 'Dayanıklılık · ' + sign(p.stats[4]) + '/100</small><div class="slots">' +
          bagSlots + '</div>', false)
        break
      }
      case 'MINIGAME':
        html = `<section class="glass mini" id="miniStage"><h2>${g.mini.type ? items[g.mini.type] + ' · 3 isabet gerekiyor' : 'Sokak Müziği'}</h2><div class="miniMeta"><span id="miniCombo" class="perkPill">SERİ ×0</span><span id="miniDots" class="miniDots"></span></div><p id="result"></p><button id="tap" aria-label="Ritmi yakala"><i style="width:${g.width * 200}%"></i><b id="cursor">♪</b></button><small>${this.isTouch ? 'İbre altın bölgeye girdiğinde düğmeye dokun.' : 'Halka altın bölgeye girdiğinde dokun veya Boşluk tuşuna bas.'}</small></section>`
        break
      case 'NIGHT_EVENT':
        html = panel('GECE KARARI', `<div class="nightArt">${icon(p.card ? 'moon' : 'heart')}<small>${p.housing >= 1 ? housingTiers[p.housing].name.toUpperCase() + ' · 22.00' : 'KÖPRÜ ALTI KAMPI · 22.00'}</small></div><h3>${nights[p.card][0]}</h3><p>${nights[p.card][1]}</p>${g.winter && !p.housing ? `<p class="frostNote">Don uyarısı · ${g.winterNote}</p>` : ''}<small>♥ Umut &nbsp; ♨ Sıcaklık &nbsp; ▤ Evrak &nbsp; ₺${sign(p.cash)}</small>` + this.actions(g.choices()) + '<small>' + (p.housing >= 1 ? 'Sıcak evine dönüp güvenle uyuyabilir ya da gece hikâyesine katılabilirsin.' : p.dog ? 'Dostun eşyalarını koruyor.' : 'Yalnız uyursan %35 olasılıkla en fazla ₺35 kaybedersin.') + '</small>', true, false)
        break
      case 'DAY_SUMMARY': {
        const statIcons: Icon[] = ['food', 'water', 'heart', 'heat', 'bolt']
        const statColors = ['#f2a359', '#67c8f0', '#f07b7e', '#f2bd4e', '#76d49f']
        const summaryLabels = ['Tokluk', ...stats.slice(1)]
        const statGrid = '<div class="summaryStats">' + summaryLabels.map((n, i) => {
          const val = i === 0 ? Math.max(0, 100 - Math.round(p.stats[0])) : Math.round(p.stats[i])
          return `<div class="sumStat" style="--bar:${statColors[i]}"><div class="sumStatHead">${icon(statIcons[i])}<span>${n}</span><b>${val}</b></div><meter max="100" value="${val}"></meter></div>`
        }).join('') + '</div>'
        const xpPills = '<div class="xpPills">' + skills.map(([n], i) => {
          const gain = Math.round(p.xp[i] - p.base[i])
          return `<span class="xpPill ${gain > 0 ? 'gained' : ''}">${n} <b>+${gain}</b></span>`
        }).join('') + '</div>'
        const kpiStrip = `<div class="summaryKpi">
          <article><small>Günlük Kazanç</small><strong class="pos">+₺${sign(p.earned)}</strong></article>
          <article><small>Gider / Kayıp</small><strong class="neg">−₺${sign(p.spent)}</strong></article>
          <article><small>Toplam Servet</small><strong>₺${sign(g.netWorth)}</strong></article>
        </div>`
        const logLines = p.journal.filter(Boolean).slice(-5).reverse()
        const highlights = logLines.length
          ? '<ul class="summaryLog">' + logLines.map(line => '<li>' + line.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') + '</li>').join('') + '</ul>'
          : '<p class="summaryEmpty">Sakin bir gün geçti.</p>'
        const promise=dailyTask(g)
        const tomorrowTip = g.tomorrowForecast()
        html = panel('Gün ' + p.day + ' Özeti · 23:00',
          '<p id="summary" class="summaryBanner"></p>' +
          `<div class="parchmentCard tomorrowPost"><small>İSTANBUL POSTASI · GÜN ${p.day + 1} ÖNİZLEMESİ</small><b>${tomorrowTip}</b></div>` +
          (promise?'<div class="roomGoal"><b>'+promise.name+' · '+promise.progress+'</b><small>Yarın · '+(promise.done?promise.benefit+' ve +1 güven':'Söz yarım kaldı. −4 umut ve −1 güven')+'</small></div>':'')+
          (p.endless?'':'<div class="homeHero parchmentCard">'+this.keyArt()+'<div><small>'+(g.hasHome?'YENİ HAYAT':'KENDİ ODAMIN ANAHTARI')+' · '+g.journey.chapter+'/'+g.journey.steps.length+'</small><b>'+g.journey.steps[g.journey.chapter-1].label+'</b><small>'+(g.hasHome?g.journey.detail:Math.floor(p.docs)+'/100 evrak · ₺'+p.cash+' / 1.500')+'</small></div></div>')+
          kpiStrip +
          '<h3>Vücut & Ruh Hâli</h3>' + statGrid +
          '<h3>Kazanılan Deneyim</h3>' + xpPills +
          '<h3>Bugünün Öne Çıkanları</h3>' + highlights +
          '<div class="pauseFooter">' + primary('Sabaha Uyan · Gün ' + (p.day + 1), () => g.morning()) + '</div>',
          false,
          false
        )
        break
      }
      case 'VICTORY':
      case 'GAME_OVER': {
        const story = {
          room: 'Anahtar ilk dönüşte takıldı. Sonra kapı açıldı. Paltomu astım. ' + (p.dog ? 'Dostum pencerenin altına kıvrıldı. ' : '') + 'Yıllar sonra ilk kez bir formdaki adres satırını boş bırakmayacağım.',
          shop: 'Kepengi ilk kez ben kaldırdım. Lale, yıllardır susan radyosunu getirdi. Öğleye doğru bütün sokak aynı şarkıyı dinliyordu.',
          kitchen: 'Kapının önüne iki masa çıkardım. Biri ekmek getirdi, biri bir tencere çorba. Akşam olunca yarının menüsünü birlikte yazdık.',
          summit: 'Boğaz’a bakan terasta elinde sıcak çay, aşağıda ışıklar içinde uzanan yağmurlu İskele’ye bakıyorsun. Cebinde üç lirayla başladığın o akşamdan bugün kendi işletmelerine, evine ve koca bir mahallenin saygısına ulaştın.'
        }
        const victory = s === 'VICTORY'
        html = panel(
          victory ? 'Yeni Bir Hayat · ' + g.paths.find(path => path.id === g.ending)!.name : 'Yolun sonu',
          (victory&&g.ending==='room'?'<div class="keyWon">'+this.keyArt()+'</div>':'')+'<p>' + (victory ? story[g.ending] : 'Gün ' + p.day + ' · Umudun tükendi. Gece defterin ve yaşadıkların bir sonraki yolculuğa kalacak.') + '</p><p>Kalıcı başlangıç desteği · ₺' + Math.min(50, m.best * 5) + (m.wins ? ' ve bir sıcak çorba' : '') + '</p>' + (victory ? '<small>Hikâyen tamamlandı. Aynı gün ve kalan varlıklarınla devam edebilirsin.</small>' + primary('Sonsuz modda devam et', () => g.toggleEndless()) : '') + primary('Yeniden başla', nav('ORIGIN_SELECT')) + this.btn('Ana menü', nav('MENU'), 'home'),
          false,
          false
        )
        break
      }
    }

    this.domCache.clear()
    this.askLabelEl = undefined
    this.askBtnEl = undefined
    this.walkLabelEl = undefined
    this.lastHudRev = -1
    this.lastHudAt = -Infinity
    this.app.innerHTML = html
    if (this.noticeEl?.nodeType === 1) (s === 'PLAYING' ? this.app : document.body).append(this.noticeEl)
    if (s === 'PLAYING') this.updateZoom()
    if (s === 'SETTINGS') {
      const release = document.querySelector?.<HTMLMetaElement>('meta[name="game-release"]')
      if (release) {
        const label = document.createElement('small')
        label.textContent = 'Sürüm · ' + release.content
        this.app.querySelector('.panel')?.append(label)
      }
    }
    const reply = this.app.querySelector?.<HTMLElement>('.reply')
    if (reply) this.showReply(reply)
    if (s === 'DAY_SUMMARY' && $('summary')) {
      const beforeMoney = p.summary.split(' · Gelir ₺')[0] || p.summary
      const trustMatch = p.summary.match(/Güven [^·]+/)
      const bonusMatch = p.summary.match(/Kalıcı bonus ₺\d+/)
      const parts = [beforeMoney, trustMatch?.[0] ?? '', bonusMatch?.[0] ?? '']
        .filter(Boolean)
        .map(seg => seg.trim().replace(/\b([A-ZÇĞİÖŞÜ]{3,})\b/g, w => w[0] + w.slice(1).toLocaleLowerCase('tr-TR')))
      $('summary').textContent = parts.join(' · ')
    }
    if (!this.app.querySelector) return
    const find = (selector: string) => this.app.querySelector<HTMLElement>(selector)
    const dialog = find('.panel')
    if (dialog && reply) {
      reply.id = 'dialogue-text'
      dialog.setAttribute('aria-describedby', reply.id)
    }
    if (dialog) {
      const journal = this.book.page === 'journal'
      const detail = journal && this.book.selected >= 0 && innerWidth < 768
      const same = previous === this.app.className
      const target = detail ? find('.taskBack') : journal ? find('.taskList .gold') : s === 'BUILDING_MODAL' ? find('.answers button:enabled') : same && focused ? find('button[data-i="' + focused + '"]') : null
      const control = target || find('button:enabled')
      control?.focus({ preventScroll: true })
      if (journal && !detail) {
        dialog.scrollTop = this.book.scroll
        if (this.book.scroll > 0) { dialog.tabIndex = -1; dialog.focus({ preventScroll: true }) }
      } else control?.scrollIntoView({ block: 'nearest' })
    } else if (s === 'PLAYING' || s === 'MENU') {
      const index = previous === this.app.className ? focused : this.returnIndex
      const caller = index ? find('button[data-i="' + index + '"]') : null
      ;(caller || this.app).focus({ preventScroll: true })
      if (s !== 'PLAYING' || this.returnIndex !== String(this.base)) this.returnIndex = ''
    }
  }

  trafficUntil = 0
  traffic(name: string) {
    const caption = $('traffic')
    if (!caption || !this.g.meta.mute) return
    caption.textContent = name === 'driveRight' ? 'Araç →' : '← Araç'
    this.trafficUntil = performance.now() + 1300
  }

  update() {
    this.sync()
    this.animateVenue()
    if (this.line) {
      const { node, text, start } = this.line
      const n = Math.ceil((performance.now() - start) * 0.03)
      if (n >= text.length) this.completeLine()
      else if (node.textContent?.length !== n) node.textContent = text.slice(0, n)
    }
    const g = this.g, p = g.p
    if (!p) return
    const notice = this.noticeEl || $('notice')
    const msg = g.noticeTime > 0 && g.state === 'PLAYING' ? g.notice : ''
    if (notice.textContent !== msg) notice.textContent = msg
    if (g.state === 'MINIGAME') {
      const cur = $('cursor'), res = $('result')
      if (cur) cur.style.left = (g.cursor || 0) * 100 + '%'
      const rem = Math.ceil((g.mini.type ? 8 : 12) - g.mini.time)
      if (res) {
        if (g.mini.type) {
          res.textContent = g.mini.hits >= 3
            ? '✓ Onarım hazır! Bonus isabet (+₺8 & +4 XP): ' + g.mini.hits + ' · ' + rem + ' sn'
            : 'İsabet ' + g.mini.hits + '/3 · ' + rem + ' sn'
        } else {
          res.textContent = (g.mini.combo >= 3 ? '♪ Alkış! +₺3 ekstra · ' : '') + 'İsabet ' + g.mini.hits + ' · ' + rem + ' sn'
        }
      }
      const comboEl = this.el('miniCombo')
      if (comboEl) {
        comboEl.textContent = 'SERİ ×' + g.mini.combo
        comboEl.classList?.toggle?.('hot', g.mini.combo >= 3)
      }
      const dotsEl = this.el('miniDots')
      if (dotsEl && g.mini.type) {
        dotsEl.textContent = [0, 1, 2].map(k => k < g.mini.hits ? '●' : '○').join(' ')
      }
      if (g.miniFeedbackSeq !== this.lastMiniSeq) {
        this.lastMiniSeq = g.miniFeedbackSeq
        const stage = this.el('miniStage')
        if (stage?.classList && g.miniFeedback) {
          const cls = g.miniFeedback === 'hit' ? 'miniHit' : 'miniMiss'
          stage.classList.remove('miniHit', 'miniMiss')
          void stage.offsetWidth
          stage.classList.add(cls)
        }
      }
    }
    if (g.state !== 'PLAYING') return
    if (g.waking && (p.x !== 0 || g.walkingTo !== null || g.axis || !storageOK)) {
      g.waking = false
      this.app.classList.remove('waking')
    }
    if (this.trafficUntil && performance.now() > this.trafficUntil) { this.el('traffic').textContent = ''; this.trafficUntil = 0 }
    const nowMs = performance.now()
    const dirty = g.revision !== this.lastHudRev || g.zone !== this.lastHudZone || g.site !== this.lastHudSite
    if (!dirty && nowMs - this.lastHudAt < 100) return
    this.lastHudAt = nowMs
    this.lastHudRev = g.revision
    this.lastHudZone = g.zone
    this.lastHudSite = g.site

    const saveErr = this.el('saveError')
    if (saveErr && saveErr.hidden !== storageOK) saveErr.hidden = storageOK
    const key = [
      g.zone, g.site, Number(p.searched[g.zone]),
      Number(p.begging), p.begging ? Math.ceil(g.begCallCooldown) : 0, Number(g.begOpportunity), Number(p.streetSleep),
      g.site === 'cart' ? g.cart?.food : '',
      g.site === 'fire' ? Number(g.ecosystem.getFuel(g.zone) < 65) + ':' + (p.bag[23] > 0 ? 23 : p.bag[6] > 0 ? 6 : p.bag[19] > 0 ? 19 : p.bag[4] > 0 ? 4 : 0) + ':' + Number(p.bag[20] > 0 && g.nearLitFire) : '',
      Number(p.bag[11] > 0), Number(p.dog), p.delivery, p.catDecision, Number(g.breakfastReady),
      p.homeZone, g.storeId >= 0 ? p.businesses[g.storeId] : 0
    ].join('|')
    if (this.actionKey !== key) {
      this.actionKey = key
      this.handlers.length = this.base
      const box = this.el('actions'), actions = g.nearby()
      if (g.site === 'door' && !p.begging && !p.streetSleep && actions[0]?.[0] !== 'Evime gir') {
        const firstMeeting = g.floristHere && (!p.catDecision || g.breakfastReady) && g.destination !== g.building
        actions[0][0] += ' · ' + (firstMeeting ? 'Çiçekçi Lale' : buildings[g.building])
      }
      if (box) {
        const primary = actions.slice(0, 1).map(([name, act, reason]): Action => {
          const label = p.begging && g.begOpportunity ? '★ Şimdi seslen! (2×)' : name
          return [label + ' <kbd class="kbdHint">E</kbd>', act, reason]
        })
        const secondary = actions.slice(1, 2)
        box.innerHTML = this.actions(primary, 'round') + this.actions(secondary, 'subAction')
        if (this.returnIndex === String(this.base)) {
          ;(box.querySelector?.('button.round') as HTMLElement | null)?.focus({ preventScroll: true })
          this.returnIndex = ''
        }
      }
    }
    const begMon = this.el('begMonitor')
    if (begMon) {
      begMon.hidden = !p.begging
      if (p.begging) {
        const heat = Math.round(p.zabitaHeat)
        const hb = this.el('begHeatBar') as HTMLMeterElement | null
        if (hb && hb.value !== heat) hb.value = heat
        const hl = this.el('begHeatLbl')
        if (hl) hl.textContent = 'Zabıta %' + heat
        const sl = this.el('begStreakLbl')
        if (sl) sl.textContent = '★ Seri ' + (g.beggingStreak % 3) + '/3 (+₺6)'
        const ol = this.el('begOppLbl')
        if (ol) ol.textContent = g.begOpportunity
          ? (this.isTouch ? '✦ Yaya yakında — Seslen!' : '✦ Yaya yakında — [E] ile seslen!')
          : (this.isTouch ? 'Yayalar yaklaşınca Seslen' : 'Yayalar yaklaşınca [E] ile seslen')
        begMon.classList?.toggle?.('danger', heat >= 65)
        begMon.classList?.toggle?.('opp', g.begOpportunity)
      }
    }
    const put = (id: string, t: string) => { const el = this.el(id); if (el && el.textContent !== t) el.textContent = t }
    p.stats.forEach((v, i) => {
      const n = i === 0 ? Math.max(0, 100 - Math.round(v)) : Math.round(v), bar = this.el('m' + i) as HTMLMeterElement | null
      if (!bar) return
      if (bar.value !== n) bar.value = n
      put('v' + i, String(n))
      const row = this.el('sr' + i)
      if (row?.classList) {
        const danger = n <= 25
        row.classList.toggle('danger', danger)
      }
    })
    const compactScreen = typeof innerWidth === 'number' && (innerWidth < 700 || (typeof innerHeight === 'number' && innerHeight <= 540))
    put('clock', compactScreen ? 'G' + p.day + ' · ' + clock(p.time) + ' · ' + g.temp + '°C' : 'Gün ' + p.day + ' · ' + g.weekdayLabel + ' (' + g.seasonLabel + ') · ' + clock(p.time) + ' · ' + g.temp + '°C')
    const isNightNow = Number(p.time >= 1140 || p.time < 360)
    if (this.lastNight !== isNightNow) {
      this.lastNight = isNightNow
      const di = this.el('dayIcon')
      if (di) di.innerHTML = icon(isNightNow ? 'moon' : 'sun')
    }
    put('place', compactScreen ? this.book.name(g.zone) + ' · ' + ((g.zone % 5) + 1) + '/5' : this.book.name(g.zone) + ' · ' + (g.zone + 1) + '. blok' + (isStop(g.zone) ? ' · Durak' : ''))
    put('tierBadge', tiers[g.tier][0])
    put('weather', weather[g.weather])
    if (this.lastWeather !== g.weather) {
      this.lastWeather = g.weather
      const wi = this.el('weatherIcon')
      if (wi) wi.innerHTML = weatherIcon(g.weather)
    }
    put('savedAt', storageOK && g.saved.seed ? '✓ Kaydedildi' : '')
    const ask = this.el('ask')
    if (ask) {
      const visitor=g.visitor,event = visitor?undefined:g.encounter
      const person = visitor??event?.actor ?? g.helper
      ask.classList?.toggle?.('incident',!!event)
      ask.classList?.toggle?.('returning',!!visitor)
      ask.hidden = g.walkingTo !== null || !person
      if (person) {
        if (this.askLabelEl === undefined) this.askLabelEl = ask.querySelector?.('span') ?? null
        const text = visitor?g.walkerName(visitor.id)+' seni arıyor':event ? 'Müdahale et · ' + Math.ceil(event.end-g.street.time) + ' sn' : g.walkerName(person.id) + ' ile konuş'
        if (this.askLabelEl && this.askLabelEl.textContent !== text) this.askLabelEl.textContent = text
        if (this.askBtnEl === undefined) this.askBtnEl = ask.querySelector?.('button') ?? null
        if (this.askBtnEl && this.askBtnEl.title !== text + ' (H)') this.askBtnEl.title = text + ' (H)'
      }
    }
    const walk = this.el('walk')
    if (walk) {
      walk.hidden = g.walkingTo === null
      if (g.walkingTo !== null) {
        if (this.walkLabelEl === undefined) this.walkLabelEl = walk.querySelector?.('span') ?? null
        const label = Math.ceil(Math.abs(g.walkingTo - p.x)) + ' m · Dur'
        if (this.walkLabelEl && this.walkLabelEl.textContent !== label) this.walkLabelEl.textContent = label
      }
    }
    const route = [g.route, g.deliveryRoute].filter((v, i, a) => v && a.indexOf(v) === i).join(' • ')
    const officerInspecting = g.ecosystem.officers.some(o => o.state === 'inspect')
    const smartGuide = p.health === 'hypothermia'
      ? 'Hipotermi riski! Hemen varil ateşine, sıcak çorbaya veya kapalı mekâna gir.'
      : officerInspecting
        ? 'Zabıta yaklaşıyor! Kalkıp uzaklaşırsan ceza yemezsin.'
        : g.ecosystem.thief.active && g.ecosystem.thief.state === 'stalk'
          ? 'Yakında yankesici var! Hareket et veya ışıklı alana geç.'
          : p.streetSleep && p.cardboardWet >= 60
            ? 'Karton yağmurdan ıslandı! Kalkıp saçak altına veya yanan varile geç.'
            : p.streetSleep
              ? (g.onBench ? 'Park bankında uyuyorsun' : p.bag[24] > 0 ? 'Uyku tulumundasın' : p.cardboardCover ? 'Kartonda uyuyorsun' : 'Çıplak betondasın') + ' · ' + (g.isLitSpot ? 'Işıklı alan' : 'Karanlık köşe')
              : p.health === 'poisoned'
                ? 'Gıda zehirlenmesi · Su içerek rahatla veya Halk Kliniği’ne git'
                : p.health === 'flu'
                  ? 'Ağır grip oldun · Halk Kliniği’nde tedavi ol (₺20)'
                  : g.nearLitFire && p.bag[20] > 0
                    ? 'Varil ateşi yanıyor · Çantadaki bayat yemeği güvenle ısıtıp yiyebilirsin'
                    : p.firstNight && p.time < 1260
                      ? (g.site === 'door' && g.building === 0 ? 'Barınak kapısındasın · İçeri girip geceyi güvenle geçir' : 'Sağa yürüyüp 21:00’den önce Barınağa gir')
                      : p.stats[0] > 70
                        ? 'Açlık sancısı · Yemek ye veya Fırın’dan simit al'
                        : p.stats[3] < 32
                          ? 'Üşüyorsun · Varil ateşinde ısın veya kapalı mekâna gir'
                          : p.stats[4] < 24
                            ? 'Yoruldun · Güvenli ve kuru bir yerde dinlen'
                            : g.winter && !p.housing && p.time >= 1020 && p.time < 1260
                              ? 'Don uyarısı · 19:30’dan önce Barınağa yetiş veya Gece Çorbacısı bul'
                              : p.time >= 1080 && p.housing === 0
                                ? 'Akşam oldu · Barınak, Gece Çorbacısı (₺18) veya Pansiyon bul'
                                : p.cash < 25 && p.time < 1140
                                  ? 'Para kazan · Dilen, çöp karıştır veya Fırın’da çalış'
                                  : p.day === 2 && p.time >= 1020
                                    ? 'Kış yaklaşıyor · Battaniye, uyku tulumu veya rüzgârlık hazırla'
                                    : ''
    const urgent = p.health === 'hypothermia' || officerInspecting || (g.ecosystem.thief.active && g.ecosystem.thief.state === 'stalk')
    if(!p.endless){
      const j=g.journey
      put('homeTitle',(g.hasHome?'YENİ HAYAT':'KENDİ ODAMIN ANAHTARI')+' · '+j.chapter+'/'+j.steps.length)
      put('homeNext',j.title+(j.here?' · Buradasın':(j.zone*12<p.x?' ← ':' → ')+j.metres+' m'))
    }
    put('route',urgent?smartGuide:route||(p.endless||p.streetSleep||p.health!=='healthy'||p.stats[0]>70||p.stats[3]<32||p.stats[4]<24?smartGuide:''))
    if(!p.firstNight){
      const task=dailyTask(g)
      put('dailyLabel',task?(task.done?'✓ ':'')+task.name+' · '+task.progress:'Günün olayı · '+dailyEvent(g).title)
    }
    put('cash', '₺' + sign(p.cash))
    if (this.lastCash >= 0 && this.lastCash !== p.cash) {
      const cashEl = this.el('cash')
      if (cashEl?.classList) {
        const cls = p.cash > this.lastCash ? 'pulseUp' : 'pulseDown'
        cashEl.classList.remove('pulseUp', 'pulseDown')
        void cashEl.offsetWidth
        cashEl.classList.add(cls)
      }
    }
    this.lastCash = p.cash
    put('bankSmall', p.bank > 0 ? ' · Banka ₺' + sign(p.bank) : '')
    let maxWet = 0
    for (let i = 0; i < p.wet.length; i++) if (p.wet[i] > maxWet) maxWet = p.wet[i]
    const begInfo = p.begging
      ? 'Sokakta bekliyor · Seri ' + (g.beggingStreak % 3) + '/3 (+₺6)' + (p.zabitaHeat > 15 ? ' · Zabıta %' + Math.round(p.zabitaHeat) : '')
      : ''
    put('status', [
      p.health !== 'healthy' ? healthLabels[p.health] : '',
      p.streetSleep ? (g.onBench ? 'Bankta uyuyor' : p.bag[24] > 0 ? 'Uyku tulumunda' : p.cardboardCover ? (p.cardboardWet > 20 ? 'Karton %' + Math.round(p.cardboardWet) + ' ıslak' : 'Kartonda uyuyor') : 'Betonda uyuyor') + ' · ' + (g.isLitSpot ? 'Işıklı' : 'Karanlık') : '',
      begInfo,
      g.ecosystem.thief.active && g.ecosystem.thief.state === 'stalk' ? 'Yankesici yakın' : '',
      g.nearLitFire ? 'Varil ısıtıyor' + (g.ecosystem.hasCoal(g.zone) ? ' (Kömür)' : '') : '',
      g.warmDoorway ? 'Fırın sıcaklığı (+3°C)' : '',
      p.warmBuff > 0 ? 'Sıcak koruma (' + Math.ceil(p.warmBuff) + ' dk)' : '',
      p.restedBuff > 0 ? 'Dinç' : '',
      g.ecosystem.snowDepth > 0.2 ? 'Kar tuttu' : '',
      g.exposed && g.weather ? 'Hissedilen\u00A0' + g.feelsLike + '°C (Rüzgâr)' : '',
      g.hungerTier >= 2 ? (g.hungerTier === 3 ? 'Açlık Krizi' : 'Açlık Sancısı') : '',
      p.stats[3] < 25 ? 'Üşüyorsun' : '',
      maxWet > 45 ? 'Islak' : '',
      p.bakeryDebt > 0 ? 'Veresiye ₺' + p.bakeryDebt : '',
      p.rentDebt > 0 ? 'Kira gecikti' : '',
      (p.crime ?? 0) > 0 ? 'Sicil %' + Math.round(p.crime) : '',
      p.dog && (p.dogHunger ?? 0) >= 75 ? 'Dostun acıktı' : ''
    ].filter(Boolean).join(' · '))
  }
}
