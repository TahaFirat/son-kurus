import {describe,it} from 'node:test'
import assert from 'node:assert/strict'
import { NEIGHBORHOODS, ITEMS, QUESTS } from '../../src/data/WorldData.ts'

describe('Dünya verileri',()=>{
  it('altı mahalle tanımlı',()=>{
    assert.deepEqual(Object.keys(NEIGHBORHOODS).sort(),['BALAT','KADIKOY','GALATA','BEŞİKTAŞ','ÜSKÜDAR','EYÜP'].sort())
  })
  it('temel ihtiyaç malzemeleri tanımlı',()=>{
    for(const key of ['SIMIT','CORBA','HEATER'])assert.ok(Object.hasOwn(ITEMS,key))
    assert.equal(ITEMS.SIMIT.category,'food')
  })
  it('ilk görev teslimata bağlanıyor',()=>{
    const quest=QUESTS.FIRST_STEP
    assert.ok(quest.title)
    assert.ok(quest.steps.START.nextSteps.includes('DELIVER'))
  })
  it('her mahallenin paleti var',()=>{
    for(const n of Object.values(NEIGHBORHOODS))assert.deepEqual(Object.keys(n.palette).sort(),['accent','primary','secondary'])
  })
})

it('model yolları yalnızca yerel envanterden oluşturulur',async()=>{
  const {modelPath}=await import('../../src/engine/AssetLoader.ts')
  assert.equal(modelPath('bread'),'./assets/models/bread.glb')
  for(const key of ['../bread','%2fbread','/assets/models/bread.glb','https://example.org/bread','unknown']){
    assert.throws(()=>modelPath(key),/Bilinmeyen model/)
  }
})
