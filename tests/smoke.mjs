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
const { GameEngine: StreetGame } = await import('../src/sokak/core/GameEngine.ts')
const { SaveManager } = await import('../src/sokak/core/SaveManager.ts')
const { buildSpotDialogue } = await import('../src/sokak/data/GameContent.ts')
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
assert.match(ui.app.innerHTML, /Sokakta Hayatta Kalma/)
game.go('ORIGIN_SELECT')
ui.sync()
assert.match(ui.app.innerHTML, /Nereden/)
game.start(0)
ui.update()
assert.equal(elements.get('cash').textContent, '₺60')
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
const { StreetView } = await import('../src/graphics/StreetView.ts')
globalThis.ResizeObserver = class { observe() {} disconnect() {} }
globalThis.devicePixelRatio = 2
for (const [clientWidth,clientHeight] of [[390,844],[1440,900]]) {
  const labels = []
  const context = {
    setTransform(){},createLinearGradient:()=>({addColorStop(){}}),
    fillRect(){},beginPath(){},arc(){},fill(){},save(){},restore(){},
    translate(){},scale(){},fillText(text){labels.push(text)}
  }
  document.createElement = () => ({clientWidth,clientHeight,getContext:()=>context,remove(){}})
  const view = new StreetView({append(){}})
  view.update(0,game)
  assert.equal(view.canvas.width,clientWidth*2)
  assert.ok(labels.length && labels.every(Boolean))
  view.dispose()
}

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

const { District } = await import('../src/graphics/District.ts')
const { place } = await import('../src/core/GameEngine.ts')
const { buildings } = await import('../src/data/GameContent.ts')
const THREE = await import('three')
const gradient = {addColorStop(){}}
document.createElement = () => {
  const canvas = {getContext:()=>context}
  const context = {
    fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},
    createRadialGradient:()=>gradient,createLinearGradient:()=>gradient,
    getImageData:()=>({data:new Uint8ClampedArray(4)}),putImageData(){},
    fillText(text){canvas.label=text}
  }
  return canvas
}
const district = new District(new THREE.Texture())
{
  const { StreetScene } = await import('../src/sokak/graphics/StreetScene.ts')
  const { NEIGHBORHOODS } = await import('../src/sokak/data/WorldData.ts')
  const scene = new THREE.Scene()
  const street = new StreetScene(scene)
  const engine = new StreetGame()
  assert.equal(Object.keys(NEIGHBORHOODS).length, 4)
  for (const area of Object.values(NEIGHBORHOODS)) {
    engine.travelToNeighborhood(area.id)
    street.buildNeighborhood(area, false)
    street.updateNightLighting(22)
    for (const spot of area.spots) {
      Object.assign(engine.getState(), {playerX:spot.x, playerZ:spot.z})
      assert.equal(engine.findNearestSpot(), spot)
      assert.ok(buildSpotDialogue(engine, spot).choices.length)
      if (spot.shelteredRoof) assert.ok(street.sampleMicroclimate(spot.x,spot.z).sheltered)
      street.updateTargetHighlight(spot, 1)
    }
    scene.updateMatrixWorld()
    scene.traverse(obj => assert.ok(obj.matrixWorld.elements.every(Number.isFinite)))
  }
}
for(const seed of [1,2]){
  for(let i=0;i<BLOCK_COUNT;i++){
    const block = district.block(i,seed)
    assert.equal(block.position.x,i*12)
    const sign = block.children.find(o=>o.material?.map?.image?.label)
    assert.equal(sign.material.map.image.label,buildings[place(i,seed)])
    const batches = block.children.filter(o=>o.isInstancedMesh)
    assert.equal(batches.length,3)
    assert.ok(batches.reduce((n,b)=>n+b.count,0)>200)
    for(const batch of batches) {
      batch.computeBoundingSphere()
      assert.ok(Number.isFinite(batch.boundingSphere.radius))
    }
    district.release(block)
  }
}
district.dispose()

const memory = new Map()
globalThis.localStorage = {
  getItem:key=>memory.get(key)??null,
  setItem:(key,value)=>memory.set(key,value),
  removeItem:key=>memory.delete(key)
}
{
  const street = new StreetGame()
  const state = street.getState()
  const p = state.physiology
  state.weather = 'rain'
  const wet = p.wetnessPct
  street.stepSimulation(0.75, false)
  assert.ok(p.wetnessPct > wet)
  state.isShelteredUnderRoof = true
  const soaked = p.wetnessPct
  street.stepSimulation(0.25, false)
  assert.ok(p.wetnessPct < soaked)
  p.coreTempC = 35
  street.stepSimulation(0.01, false)
  assert.ok(state.isShivering)
  p.caloriesKcal = 240
  street.stepSimulation(0.01, false)
  assert.ok(!state.isShivering)
  state.inventory.hasEmptyBottle = true
  const cash = street.getSpendableCash()
  street.useFountain('refill')
  street.useFountain('wash')
  assert.equal(state.inventory.filledWaterBottles, 1)
  assert.equal(street.getSpendableCash(), cash)
  assert.ok(p.hygienePct <= 55)
  state.economy.cardboardKg = 7.8
  street.scavengeSpot('spot_meydan_cop')
  assert.ok(street.getCurrentCarryKg() <= 8)
  assert.match(street.scavengeSpot('spot_meydan_cop'), /kapasiten dolu/)
  street.travelToNeighborhood('altgecit_barinak')
  const shelter = street.getCurrentNeighborhood().spots.find(s => s.kind === 'shelter')
  for (const hour of [18,19,20.99,21,21.25]) {
    state.hourFloat = hour
    assert.equal(buildSpotDialogue(street, shelter).choices[0].disabled, hour < 19 || hour >= 21)
  }
  assert.ok(SaveManager.write(state).ok)
  assert.deepEqual(SaveManager.read().state, state)
  const key = 'sokakta_hayatta_kalma_save_v2'
  street.sleepInMunicipalShelter()
  assert.equal(state.day, 2)
  assert.ok(SaveManager.write(state).ok)
  memory.set(key, '{')
  assert.ok(SaveManager.read().usedBackup)
  assert.equal(SaveManager.read().state.day, 1)
  state.hourFloat = 21.5
  street.workDishwasherShift()
  assert.equal(state.day, 3)
  assert.equal(state.hourFloat, 0.5)
  assert.equal(state.flags.workedShiftToday, false)
  state.economy.pocketCashTL = 90
  state.economy.hiddenCashTL = 50
  state.isBegging = true
  const random = Math.random
  try {
    Math.random = () => 0
    street.stepSimulation(0.15, false)
  } finally {
    Math.random = random
  }
  assert.equal(state.economy.pocketCashTL, 0)
  assert.equal(state.economy.hiddenCashTL, 50)
  assert.ok(SaveManager.write(state).ok)
  memory.set(key, '{')
  assert.equal(SaveManager.read().state.day, 1)
}
for(let start=0;start<7;start++){
  memory.clear()
  const job = new GameEngine()
  job.start(0)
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

// Kararı arayüzden ver, kayıt dönüşünde defteri ve konuşmayı karşılaştır.
for(const branch of [0,1]){
  globalThis.window=new EventTarget()
  elements.clear()
  memory.clear()
  const run=new GameEngine()
  run.start(0)
  const view=new UIManager(run)
  view.app.classList={add(){}}
  view.keys.add('KeyD')
  run.nearby()[0][1]()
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
