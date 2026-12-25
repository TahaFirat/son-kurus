import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { districts, BLOCK_COUNT, DISTRICT_SIZE, isStop } from '../../src/data/StreetLayout.ts'
import { buildings, businesses, events, housingTiers, items, nights, origins, tiers } from '../../src/data/GameContent.ts'

describe('Dünya ve içerik verileri', () => {
  it('altı İstanbul semti ve otuz blok tanımlı', () => {
    assert.deepEqual([...districts], ['İskele', 'Çarşı', 'Hanlar', 'Atölyeler', 'Yokuş', 'Son Durak'])
    assert.equal(BLOCK_COUNT, districts.length * DISTRICT_SIZE)
    const stops = Array.from({ length: BLOCK_COUNT }, (_, i) => i).filter(isStop)
    assert.equal(stops.length, 12)
  })
  it('temel bina, eşya, geçmiş ve konut tanımları eksiksiz', () => {
    assert.equal(buildings.length, 7)
    assert.equal(origins.length, 4)
    assert.equal(housingTiers.length, 5)
    assert.equal(businesses.length, 3)
    assert.equal(tiers.length, 6)
    assert.ok(items.includes('Simit') && items.includes('Çorba') && items.includes('Uyku tulumu'))
  })
  it('olay ve gece kartları geçerli alanlara sahip', () => {
    assert.ok(events.length >= 15)
    assert.equal(nights.length, 24)
    for (const n of nights) {
      assert.ok(typeof n[0] === 'string' && typeof n[1] === 'string')
      assert.equal(n.length, 5)
    }
  })
})
