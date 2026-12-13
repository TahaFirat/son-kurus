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

function encounter() {
  const game = profile()
  const ui = new UIManager(game)
  game.nearby()[0][1]()
  ui.sync()
  assert.match(ui.app.innerHTML, /Çiçekçi Lale/)
  ui.talk('cat')
  assert.equal(game.p.catDecision, 0)
  assert.equal(game.choices().length, 2)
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
    const game = encounter()
    const options = game.choices()
    options[branch][1]()
    const after = structuredClone(game.p)
    options[branch][1]()
    options[1 - branch][1]()
    assert.deepEqual(game.p, after)
    assert.equal(game.p.catDecision, branch + 1)
    assert.equal(game.p.journal.filter(Boolean).length, 1)
    assert.equal(game.state, 'PLAYING')
  }
  return 'Her iki dalda da üç ardışık çağrı tek karar ve tek defter girdisi üretti. Sokak açık kaldı.'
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
    assert.ok(game.save())
    const next = new GameEngine()
    next.resume()
    for (const field of ['x', 'time', 'catDecision', 'journal', 'bag']) assert.deepEqual(next.p[field], game.p[field])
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
  for (const bad of ['{', JSON.stringify(missing)]) {
    memory.set(key, bad)
    const game = new GameEngine()
    game.resume()
    assert.ok(game.unreadable && !game.canContinue)
    assert.equal(game.state, 'MENU')
    assert.match(new UIManager(game).app.innerHTML, /Yeniden dene/)
    assert.equal(memory.get(key), bad)
    memory.set(key, good)
    game.reloadSave()
    game.resume()
    assert.equal(game.p.catDecision, 1)
  }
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
  ui.pointer = 3
  ui.stick = 1
  ui.input()
  assert.equal(game.axis, 1)
  ui.app.dispatchEvent(Object.assign(new Event('pointercancel'), {pointerId: 3}))
  ui.input()
  assert.equal(game.axis, 0)
  return 'Yapay odak kaybı ve dokunma iptali olaylarının her birinden sonra hareket ekseni 1’den 0’a döndü.'
})
console.log(JSON.stringify(results))
