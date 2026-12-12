import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'

registerHooks({
  resolve(specifier, context, next) {
    return next(specifier.startsWith('.') && !specifier.endsWith('.ts') ? specifier + '.ts' : specifier, context)
  }
})
const { GameEngine } = await import('../src/core/GameEngine.ts')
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
const html = readFileSync('index.html', 'utf8')
assert.doesNotMatch(html, /id="rotate"/)
assert.match(html, /id="stage".*<\/div>\s*<main id="app"/)
