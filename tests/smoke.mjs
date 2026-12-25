import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'

registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && specifier.endsWith('.js')) specifier = specifier.slice(0, -3) + '.ts'
    return next(specifier, context)
  }
})
const { GameEngine,BLOCK_COUNT } = await import('../src/core/GameEngine.ts')
const { UIManager } = await import('../src/ui/UIManager.ts')
const elements = new Map()
globalThis.window = new EventTarget()
globalThis.document = {
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, Object.assign(new EventTarget(), { style: {} }))
    return elements.get(id)
  }
}
const game = new GameEngine()
game.p = undefined
const ui = new UIManager(game)
assert.match(ui.app.innerHTML, /Yeni Oyun/)
assert.doesNotMatch(ui.app.innerHTML, /Sokakta Hayatta Kalma|sokakta-hayatta-kalma/)
game.go('ORIGIN_SELECT')
ui.sync()
assert.match(ui.app.innerHTML, /Nereden/)
game.start(0,'morning')
ui.update()
assert.equal(elements.get('cash').textContent, '₺60')
let padCalls=0
Object.defineProperty(navigator,'getGamepads',{configurable:true,value(){
  padCalls++
  throw new DOMException('','SecurityError')
}})
ui.keys.add('KeyA')
ui.input()
ui.input()
assert.equal(game.axis,-1)
assert.equal(padCalls,1)
ui.keys.clear()
delete navigator.getGamepads
ui.stick = 1
ui.input()
assert.equal(game.axis, 1)
ui.release()
ui.input()
assert.equal(game.axis, 0)
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
assert.doesNotMatch(html, /id="rotate"/)
assert.match(html, /id="stage".*<\/div>\s*<main id="app"/)
assert.match(html, /<main[^>]*>[\s\S]*YENİ BİR BAŞLANGIÇ/)
assert.match(html, /<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["'][^"']+["'])/i)
assert.match(html, /<script\b[^>]*\bsrc=["'][^"']+["']/i)

// Keep offline engine checks independent of the running FastAPI preview.
if (process.env.PREVIEW_URL) {
  const base = new URL(process.env.PREVIEW_URL)
  assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname) && base.protocol === 'http:')
  async function get(path, mime) {
    const url = new URL(path, base)
    assert.equal(url.origin, base.origin)
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(5000) })
    assert.equal(response.status, 200, url.pathname)
    assert.match(response.headers.get('content-type') ?? '', mime, url.pathname)
    const body = await response.text()
    assert.ok(body.trim(), `Boş yanıt: ${url.pathname}`)
    return body
  }
  const health = await get('/api/health', /^application\/json\b/i)
  assert.deepEqual(JSON.parse(health), { ok: true })
  const page = await get('/', /^text\/html\b/i)
  const tags = page.match(/<(?:script|link)\b[^>]*>/gi) ?? []
  const scripts = tags.filter(tag => /^<script\b/i.test(tag) && /\bsrc=/i.test(tag))
  const styles = tags.filter(tag => /\brel=["']stylesheet["']/i.test(tag))
  assert.ok(scripts.length && styles.length, 'Önizlemede betik veya stil bağlantısı eksik')
  for (const tag of [...scripts, ...styles]) {
    const path = tag.match(/\s(?:src|href)=["']([^"']+)["']/i)?.[1]
    assert.ok(path, tag)
    const body = await get(path, scripts.includes(tag)
      ? /^(?:text|application)\/(?:java|ecma)script\b/i
      : /^text\/css\b/i)
    assert.doesNotMatch(body, /^\s*</, path)
  }
}

const { place } = await import('../src/core/GameEngine.ts')
const { buildings } = await import('../src/data/GameContent.ts')
globalThis.ResizeObserver = class { observe() {} disconnect() {} }
globalThis.devicePixelRatio = 2

const memory = new Map()
globalThis.localStorage = {
  getItem:key=>memory.get(key)??null,
  setItem:(key,value)=>memory.set(key,value),
  removeItem:key=>memory.delete(key)
}
for(let start=0;start<7;start++){
  memory.clear()
  const job = new GameEngine()
  job.start(0,'morning')
  job.p.seed=7
  job.p.x=start*12
  const client=job.building
  const screen=new UIManager(job)
  job.nearby()[0][1]()
  screen.sync()
  assert.match(screen.app.innerHTML,/class="portrait"/)
  const time=job.p.time
  screen.talk('advice')
  job.tick(.05)
  assert.equal(job.p.time,time)
  screen.talk('delivery')
  const target=job.offer
  assert.notEqual(target,client)
  job.choices()[0][1]()
  const loaded=new GameEngine()
  loaded.resume()
  assert.equal(loaded.destination,target)
  assert.ok(loaded.route.includes(buildings[target]))
  loaded.p.x=12*Array.from({length:7},(_,i)=>i).find(i=>place(i,loaded.p.seed)===target)
  loaded.nearby()[0][1]()
  loaded.panel='delivery'
  const rewards=loaded.choices()
  assert.equal(rewards.length,3)
  const choice=start%3
  rewards[choice][1]()
  rewards[choice][1]()
  assert.equal(loaded.p.rep,1)
  assert.equal(loaded.p.cash,choice===0?125:60)
  assert.equal(loaded.p.docs,choice===1?23:8)
  assert.equal(loaded.p.bag[2],choice===2?2:0)
  assert.equal(loaded.route,'')
  loaded.rest(true,'Barınak')
  loaded.morning()
  assert.equal(loaded.p.delivery,-1)
}
const legacy=JSON.parse(memory.get('sonkurus.1.run'))
delete legacy.delivery
memory.set('sonkurus.1.run',JSON.stringify(legacy))
const restored=new GameEngine()
assert.ok(restored.canContinue)
assert.equal(restored.saved.delivery,-1)
game.go('BAG')
ui.sync()
assert.ok(ui.app.innerHTML.includes(game.weight.toLocaleString('tr-TR',{maximumFractionDigits:2})+' / '+game.capacity+' kg'))
game.go('PLAYING')
const { PixelStreet }=await import('../src/graphics/PixelStreet.ts')
for(const [clientWidth,clientHeight] of [[390,844],[844,390],[1440,900],[1920,1080]]){
  const labels=[]
  const gradient=()=>({addColorStop(){}})
  const ctx={createLinearGradient:gradient,createRadialGradient:gradient,
    fillRect(...args){assert.ok(args.every(Number.isFinite))},
    fillText(t){labels.push(t)},save(){},restore(){},translate(){},scale(){}}
  document.createElement=()=>({style:{},clientWidth,clientHeight,getContext:()=>ctx,remove(){}})
  const pixels=new PixelStreet({append(){}})
  const passing=new GameEngine()
  passing.go('PLAYING')
  const actor=pixels.person.bind(pixels)
  const feet=new Map()
  pixels.person=(x,y,dir,step,coat,variant=0,flowers=false)=>{
    if(variant===1||flowers)feet.set(variant,{x,y})
    actor(x,y,dir,step,coat,variant,flowers)
  }
  for(const zoom of [0,1,2]){
    passing.zoom=zoom
    const heights=new Set()
    for(const x of [-3.5,-2.5,-2,-1.4,0,1,1.5]){
      passing.p.x=x
      feet.clear()
      pixels.update(0,passing)
      const walker=feet.get(1),florist=feet.get(6)
      heights.add([walker.y,florist.y].join(','))
      const fx=walker.x/pixels.canvas.width,fy=(walker.y-16)/pixels.canvas.height
      assert.equal(pixels.walkerAt(fx,fy,passing),0)
      assert.equal(pixels.walkerAt(fx,0,passing),undefined)
    }
    assert.equal(heights.size,1,'Yaklaşmak yayanın veya Lale’nin ayaklarını yerden kesmemeli')
  }
  pixels.person=actor
  const spans=[]
  for(const z of [0,1,2]){
    game.zoom=z
    pixels.update(0,game)
    assert.ok(Math.abs(pixels.worldX(.5)-game.p.x)<.08)
    spans.push(pixels.worldX(1)-pixels.worldX(0))
  }
  assert.ok(spans[0]>spans[1]&&spans[1]>spans[2])
  game.zoom=1
  game.pan=.25
  pixels.update(0,game)
  assert.ok(pixels.worldX(.5)>game.p.x)
  game.pan=0
  const walkers=game.street.walkers
  const original=walkers.map(w=>w.x)
  walkers.forEach((w,i)=>w.x=i%2 ? game.p.x : game.floristX)
  pixels.update(0,game)
  assert.equal(pixels.pedestrianCount,walkers.filter(w=>Math.abs(w.x-game.p.x)*14<=pixels.canvas.width/2+24).length)
  walkers.forEach((w,i)=>w.x=original[i])
  for(const weather of [0,1,2,3]){
    game.p.seed=weather+1
    game.p.dog=game.p.umbrella=true
    pixels.update(1/60,game)
    assert.ok(labels.includes(buildings[game.building]))
  }
  for(let i=0;i<BLOCK_COUNT;i++){
    game.p.x=i*12
    labels.length=0
    pixels.update(0,game)
    assert.ok(labels.includes(buildings[game.building]))
    assert.ok(labels.includes(['İSKELE','ÇARŞI','HANLAR','ATÖLYELER','YOKUŞ','SON DURAK'][game.district]))
  }
  game.p.time=1200
  for(let frame=0;frame<140;frame++)pixels.update(.05,game)
  pixels.dispose()
}

// Eski ses ayarları ve tek harita akışı.
{
  globalThis.window=new EventTarget()
  elements.clear()
  memory.clear()
  memory.set('sonkurus.1.mix','[21,37,80]')
  const run=new GameEngine()
  const view=new UIManager(run)
  view.app.classList={add(){}}
  assert.deepEqual(view.mix,[21,37,80,55])
  run.start(0)
  run.p.x=-5
  run.nearby()[0][1]()
  view.sync()
  assert.match(view.app.innerHTML,/Mahalle haritası/)
  assert.match(view.app.innerHTML,/₺3 eksik/)
  assert.doesNotMatch(view.app.innerHTML,/Otobüs seferleri|Bakiye yetersiz|class="ride"/)
  assert.match(view.app.innerHTML,/blockPin/)
  run.p.cash=10
  run.revision++
  view.sync()
  assert.match(view.app.innerHTML,/class="ride"/)
}

// Kararı arayüzden ver, kayıt dönüşünde defteri ve konuşmayı karşılaştır.
for(const branch of [0,1]){
  globalThis.window=new EventTarget()
  elements.clear()
  memory.clear()
  const run=new GameEngine()
  const view=new UIManager(run)
  view.app.classList={add(){}}
  assert.equal(run.state,'MENU')
  assert.equal(run.canContinue,false)
  assert.equal(memory.has('sonkurus.1.run'),false)
  const key=code=>window.dispatchEvent(Object.assign(new Event('keydown'),{code}))
  key('Space')
  view.update()
  const initial=JSON.parse(memory.get('sonkurus.1.run'))
  assert.deepEqual([initial.day,initial.time,initial.x,initial.cash,initial.catDecision],[1,1170,0,3,0])
  assert.equal(elements.get('savedAt').textContent,'✓ Kaydedildi')
  assert.match(view.app.innerHTML,/Barınağa yürü · 12 m/)
  assert.match(elements.get('actions').innerHTML,/Konuş · Çiçekçi Lale/)
  view.keys.add('KeyD')
  key(branch?'Space':'KeyE')
  assert.equal(run.panel,'door')
  assert.deepEqual(JSON.parse(memory.get('sonkurus.1.run')),initial)
  view.sync()
  assert.equal(view.keys.size,0)
  assert.match(view.app.innerHTML,/Çiçekçi Lale/)
  view.talk('cat')
  const choices=[...view.app.innerHTML.matchAll(/data-i="(\d+)"[^>]*><span>(Tekir durağın|Şimdilik)/g)]
  assert.equal(choices.length,2)
  view.handlers[Number(choices[branch][1])]()
  view.sync()
  const next=new GameEngine()
  next.resume()
  const ui=new UIManager(next)
  ui.openPage('journal')
  ui.sync()
  assert.match(ui.app.innerHTML,/Tamamlandı · Tekir/)
  const completed=ui.app.innerHTML.match(/data-i="(\d+)"[^>]*><span>✓ Tamamlandı · Tekir/)
  assert.ok(completed)
  ui.handlers[Number(completed[1])]()
  ui.sync()
  assert.ok(ui.app.innerHTML.includes(next.catNote))
  const x=next.p.x,time=next.p.time
  next.tick(.05)
  assert.deepEqual([next.p.x,next.p.time],[x,time])
  next.go('PLAYING')
  next.p.x=next.floristX
  next.nearby()[0][1]()
  ui.talk('cat')
  assert.match(ui.app.innerHTML,branch?/Burada beklememi/:/durağı tarif ettin/)
}

// Verify pure Pixel Art mode: zero 3B/3D toggles in Settings or Pause Audio tab
{
  const g = new GameEngine()
  g.start(0, 'morning')
  const view = new UIManager(g)
  g.go('SETTINGS')
  view.sync()
  assert.doesNotMatch(view.app.innerHTML, /3B Sokak|3B Kamera/)
  g.go('PAUSED')
  view.sync()
  assert.doesNotMatch(view.app.innerHTML, /3B Sokak|3B Kamera/)
  console.log('Saf piksel mod + motor duman testi OK')
}
