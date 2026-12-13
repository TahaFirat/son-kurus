import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

registerHooks({
  resolve(name, context, next) {
    if (context.parentURL?.endsWith('.ts') && name.startsWith('.')) name = name.replace(/\.js$/, '.ts')
    return next(name, context)
  }
})
const { GameEngine } = await import('../src/core/GameEngine.ts')
const { UIManager } = await import('../src/ui/UIManager.ts')
const key = 'sonkurus.1.run'
const memory = new Map()
Object.defineProperty(globalThis, 'localStorage', {value: {
  getItem: k => memory.get(k) ?? null,
  setItem: (k, v) => memory.set(k, v),
  removeItem: k => memory.delete(k)
}})

function profile() {
  memory.clear()
  globalThis.window = new EventTarget()
  const nodes = new Map()
  globalThis.document = {getElementById(id) {
    if (!nodes.has(id)) nodes.set(id, Object.assign(new EventTarget(), {style: {}, classList: {add() {}}}))
    return nodes.get(id)
  }}
  const game = new GameEngine()
  assert.equal(game.canContinue, false)
  game.start(0)
  return game
}

function encounter(onReady) {
  const game = profile()
  const ui = new UIManager(game)
  game.nearby()[0][1]()
  ui.sync()
  assert.match(ui.app.innerHTML, /Çiçekçi Lale/)
  ui.talk('cat')
  assert.equal(game.p.catDecision, 0)
  assert.equal(game.choices().length, 2)
  onReady?.(ui)
  return game
}

const results = {}
function check(id, run) {
  try {
    results[id] = {status: 'passed', observed: run()}
  } catch (error) {
    // Never serialize assertion arguments, saved data or exception messages.
    results[id] = {status: 'failed', observed: error instanceof assert.AssertionError
      ? 'Beklenen durum sağlanmadı.' : 'Senaryo yürütülürken hata oluştu.'}
    process.exitCode = 1
  }
}

check('T01', () => {
  for (let i = 0; i < 2; i++) {
    const game = encounter()
    assert.equal(game.p.journal.filter(Boolean).length, 0)
    game.choices()[0][1]()
    assert.ok(memory.has(key))
  }
  return 'İki temiz profilde de Lale iki seçenek sundu. Defter başlangıçta boştu.'
})
check('T02', () => {
  for (const branch of [0, 1]) {
    let ui
    const game = encounter(view => { ui = view })
    const options = game.choices()
    const before = structuredClone(game.p)
    const buttons = [...ui.app.innerHTML.matchAll(/data-i="(\d+)"[^>]*><span>(Tekir durağın|Şimdilik)/g)]
    const button = {dataset:{i:buttons[branch][1]}, classList:{contains:()=>false},
      closest:selector=>selector.includes('.answers') ? button : null}
    ui.app.closest = selector => selector==='button' ? button : button.closest(selector)
    ui.app.dispatchEvent(Object.assign(new Event('click'), {detail:1}))
    const after = structuredClone(game.p)
    ui.app.dispatchEvent(Object.assign(new Event('click'), {detail:2}))
    for (const code of ['Space','KeyE','Enter']) {
      const event = Object.assign(new Event('keydown',{cancelable:true}),{code})
      window.dispatchEvent(event)
      assert.ok(event.defaultPrevented)
    }
    assert.deepEqual(after, {...before, catDecision:branch+1, journal:after.journal})
    options[branch][1]()
    options[1 - branch][1]()
    assert.deepEqual(game.p, after)
    assert.equal(game.p.catDecision, branch + 1)
    assert.equal(game.p.journal.filter(Boolean).length, 1)
    assert.equal(game.state, 'PLAYING')
  }
  return 'İki dalda da çift tıklama, art arda onay ve eski seçenek çağrıları tek karar ve tek defter girdisi üretti. Sokak açık kaldı.'
})
check('T03', () => {
  for (const branch of [0, 1]) {
    const game = encounter()
    game.choices()[branch][1]()
    const ui = new UIManager(game)
    ui.openPage('journal')
    ui.sync()
    const completed = ui.app.innerHTML.match(/data-i="(\d+)"[^>]*><span>✓ Tamamlandı · Tekir/)
    assert.ok(completed)
    ui.handlers[Number(completed[1])]()
    ui.sync()
    assert.ok(ui.app.innerHTML.includes(game.catNote))
    assert.match(game.catNote, branch ? /kapıda/ : /durakta/)
    game.go('PLAYING')
    game.p.x = branch ? 1 : -4.6
    assert.ok(game.floristHere)
    game.nearby()[0][1]()
    ui.talk('cat')
    assert.match(ui.app.innerHTML, branch ? /Burada beklememi/ : /durağı tarif ettin/)
  }
  return 'Yer söylendiğinde Lale durakta, söylenmediğinde kapıdaydı. Defter ve ikinci konuşma iki konumla da eşleşti.'
})
check('T04', () => {
  for (const branch of [0, 1]) {
    const game = encounter()
    game.choices()[branch][1]()
    game.p.x = 12
    game.go('PLAYING')
    const saved = JSON.parse(memory.get(key))
    const next = new GameEngine()
    next.resume()
    assert.deepEqual(next.p, saved)
    assert.deepEqual(saved, game.p)
    next.p.x = next.floristX
    next.nearby()[0][1]()
    assert.equal(next.state, 'BUILDING_MODAL')
    new UIManager(next).talk('cat')
    assert.deepEqual(next.choices(), [])
  }
  return 'Yeni motor örneğinde iki dalın da konum, saat, karar, defter ve çantası korundu. Lale ile karar tekrarlanmadan konuşuldu.'
})
check('T05', () => {
  encounter().choices()[0][1]()
  const good = memory.get(key)
  const missing = JSON.parse(good)
  delete missing.cash
  for (const bad of ['{', JSON.stringify(missing), JSON.stringify({...JSON.parse(good), catDecision:3})]) {
    memory.set(key, bad)
    const game = new GameEngine()
    game.resume()
    assert.ok(game.unreadable && !game.canContinue)
    assert.equal(game.state, 'MENU')
    const ui = new UIManager(game)
    assert.match(ui.app.innerHTML, /Yeniden dene/)
    assert.equal(memory.get(key), bad)
    const restore = ui.app.innerHTML.match(/data-i="(\d+)"[^>]*><span>Yedeği geri yükle/)
    assert.ok(restore)
    ui.handlers[Number(restore[1])]()
    game.resume()
    assert.deepEqual(game.p, JSON.parse(good))
  }
  memory.set(key, '{')
  memory.set('sonkurus.1.backup', JSON.stringify({...JSON.parse(good), cash:-1}))
  const broken = new GameEngine()
  assert.doesNotMatch(new UIManager(broken).app.innerHTML, /Yedeği geri yükle/)
  broken.restoreBackup()
  assert.equal(memory.get(key), '{')
  return 'Okunamayan ve bakiyesi eksik kopyalar korunarak yeniden deneme sunuldu. Sağlam kopyada ilk karar geri geldi.'
})
check('T06', () => {
  const game = profile()
  const ui = new UIManager(game)
  ui.keys.add('KeyD')
  ui.input()
  assert.equal(game.axis, 1)
  window.dispatchEvent(new Event('blur'))
  assert.equal(game.state, 'PAUSED')
  game.go('PLAYING')
  ui.input()
  assert.equal(game.axis, 0)
  const pad = {axes:[1], buttons:[{pressed:true}]}
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
  ui.resetControls()
  ui.input()
  assert.equal(game.axis,0)
  assert.equal(game.state,'PLAYING')
  pad.axes[0]=0
  pad.buttons[0].pressed=false
  ui.input()
  pad.axes[0]=1
  ui.input()
  assert.equal(game.axis,1)
  game.tick(.05)
  assert.ok(game.speed>0)
  delete navigator.getGamepads
  ui.pointer = 3
  ui.stick = 1
  ui.input()
  assert.equal(game.axis, 1)
  ui.app.dispatchEvent(Object.assign(new Event('pointercancel'), {pointerId: 3}))
  ui.input()
  assert.equal(game.axis, 0)
  assert.equal(game.speed,0)
  const x=game.p.x
  game.tick(.05)
  assert.equal(game.p.x,x)
  return 'Yapay odak kaybı ve dokunma iptali olaylarının her birinden sonra hareket ekseni 1’den 0’a döndü.'
})
console.log(JSON.stringify(results))
