import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import ts from 'typescript'

// Read the two production bundles up to the engine boundary, before DOM startup.
// A changed bundle layout must stop the rehearsal rather than fall back to source.
async function boot(root, street, memory) {
  const file = street ? 'sokak.js' : 'game.js'
  const code = await readFile(join(root, 'assets', file), 'utf8')
  const tree = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS)
  const end = tree.statements.find(s => ts.isClassDeclaration(s) &&
    s.name?.text === (street ? 'SaveManager' : 'GameEngine'))
  assert.ok(end)
  const body = tree.statements.filter(s => s.end <= end.end && !ts.isImportDeclaration(s))
    .map(s => s.getText(tree)).join('\n')
  const storage = {
    getItem: key => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, String(value)),
    removeItem: key => memory.delete(key)
  }
  const exports = street ? 'GameEngine, SaveManager' : 'GameEngine'
  return Function('localStorage', '"use strict";\n' + body + '\nreturn {' + exports + '}')(storage)
}

const original = 'dist'
const restored = process.argv[2]
async function pixel(choice) {
  const memory = new Map()
  const before = await boot(original, false, memory)
  const game = new before.GameEngine()
  game.start(2)
  game.panel = 'cat'
  game.go('BUILDING_MODAL')
  game.choices()[choice][1]()
  assert.equal(game.p.catDecision, choice + 1)
  game.markTarget(3)
  assert.ok(game.save())
  const after = await boot(restored, false, new Map(memory))
  const resumed = new after.GameEngine()
  assert.ok(resumed.canContinue)
  assert.deepEqual(resumed.saved, game.p)
  resumed.resume()
  assert.equal(resumed.state, 'PLAYING')
  assert.equal(resumed.catNote, game.catNote)
  resumed.markTarget(4)
  assert.equal(new after.GameEngine().saved.target, 4)
  const clean = await boot(restored, false, new Map())
  const fresh = new clean.GameEngine()
  assert.ok(!fresh.canContinue)
  fresh.start(0)
  assert.equal(fresh.p.catDecision, 0)
}

async function street() {
  const memory = new Map()
  const before = await boot(original, true, memory)
  const game = new before.GameEngine()
  assert.ok(before.SaveManager.write(game.getState()).ok)
  const initial = structuredClone(game.getState())
  game.travelToNeighborhood('altgecit_barinak')
  assert.notEqual(initial.neighborhoodId, game.getState().neighborhoodId)
  assert.ok(before.SaveManager.write(game.getState()).ok)
  const after = await boot(restored, true, new Map(memory))
  assert.deepEqual(after.SaveManager.read().state, game.getState())
  const resumed = after.SaveManager.restoreOrFresh().engine
  assert.deepEqual(resumed.getState(), game.getState())
  resumed.stepSimulation(1, false)
  assert.ok(after.SaveManager.write(resumed.getState()).ok)
  assert.deepEqual(after.SaveManager.read().state, resumed.getState())
  const damaged = new Map(memory)
  damaged.set('sokakta_hayatta_kalma_save_v2', '{')
  const backup = await boot(restored, true, damaged)
  assert.ok(backup.SaveManager.read().usedBackup)
  assert.deepEqual(backup.SaveManager.read().state, initial)
  const clean = await boot(restored, true, new Map())
  assert.equal(clean.SaveManager.read().state, null)
  assert.ok(clean.SaveManager.isValidState(clean.SaveManager.restoreOrFresh().engine.getState()))
}

try {
  await pixel(0)
  await pixel(1)
  await street()
  console.log('T12 OK')
} catch {
  console.error('Kayıt provası başarısız.')
  process.exitCode = 1
}
