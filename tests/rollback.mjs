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

const [original, candidate] = process.argv.slice(2)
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
  const upgraded = new Map(memory)
  const after = await boot(candidate, false, upgraded)
  const resumed = new after.GameEngine()
  assert.ok(resumed.canContinue)
  assert.deepEqual(resumed.saved, game.p)
  resumed.resume()
  assert.equal(resumed.state, 'PLAYING')
  assert.equal(resumed.catNote, game.catNote)
  resumed.markTarget(4)
  assert.equal(new after.GameEngine().saved.target, 4)
  const rollback = await boot(original, false, new Map(upgraded))
  const returned = new rollback.GameEngine()
  assert.deepEqual(returned.saved, resumed.p)
  returned.resume()
  returned.markTarget(5)
  assert.equal(new rollback.GameEngine().saved.target, 5)
  const clean = await boot(original, false, new Map())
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
  const upgraded = new Map(memory)
  const after = await boot(candidate, true, upgraded)
  assert.deepEqual(after.SaveManager.read().state, game.getState())
  const resumed = after.SaveManager.restoreOrFresh().engine
  assert.deepEqual(resumed.getState(), game.getState())
  resumed.stepSimulation(1, false)
  assert.ok(after.SaveManager.write(resumed.getState()).ok)
  assert.deepEqual(after.SaveManager.read().state, resumed.getState())
  assert.notDeepEqual(resumed.getState(), game.getState())
  const rollback = await boot(original, true, new Map(upgraded))
  assert.deepEqual(rollback.SaveManager.read().state, resumed.getState())
  const returned = rollback.SaveManager.restoreOrFresh().engine
  returned.stepSimulation(1, false)
  assert.ok(rollback.SaveManager.write(returned.getState()).ok)
  assert.deepEqual(rollback.SaveManager.read().state, returned.getState())
  const damaged = new Map(upgraded)
  damaged.set('sokakta_hayatta_kalma_save_v2', '{')
  const backup = await boot(original, true, damaged)
  assert.ok(backup.SaveManager.read().usedBackup)
  assert.deepEqual(backup.SaveManager.read().state, game.getState())
  const clean = await boot(original, true, new Map())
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
