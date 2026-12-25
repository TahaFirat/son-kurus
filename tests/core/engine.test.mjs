import {test, beforeEach} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'

registerHooks({
  resolve(specifier,context,next){
    if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && specifier.endsWith('.js')) specifier = specifier.slice(0, -3) + '.ts'
    return next(specifier, context)
  }
})
const {GameEngine,place,FIXED_DT,BLOCK_COUNT,STREET_END}=await import('../../src/core/GameEngine.ts')
const storage=new Map()
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key)??null,
  setItem:(key,value)=>storage.set(key,value),
  removeItem:key=>storage.delete(key)
}})
beforeEach(()=>storage.clear())
function game(){
  const g=new GameEngine()
  g.start(2,'morning')
  g.p.seed=12
  g.save()
  return g
}
test('Kış 3. günde başlar, 7. günde sabitlenir ve akşam kar getirir',()=>{
  const g=game()
  for(const day of [2,3,4,5,6,7,12]){
    Object.assign(g.p,{day,seed:40-day*3,time:360})
    assert.equal(g.temp,4-2*Math.min(5,day-2))
    if(day>=5){
      g.p.time=1020
      assert.ok(g.weather>=2)
    }
  }
})
test('Eski kayıtta rüzgârlık yoktur, yapım bir kez ücretlenir ve kayıtla döner',()=>{
  const g=game()
  const raw=JSON.parse(storage.get('sonkurus.1.run'))
  delete raw.windbreak
  raw.day=2
  storage.set('sonkurus.1.run',JSON.stringify(raw))
  const loaded=new GameEngine()
  loaded.resume()
  assert.equal(loaded.p.windbreak,false)
  visit(loaded,0,'work')
  const build=()=>loaded.choices().find(([name])=>name.includes('rüzgârlık'))
  assert.ok(build()[2])
  build()[1]()
  assert.equal(loaded.p.time,360)
  loaded.p.bag[6]=1
  const act=build()[1]
  act();act()
  const back=new GameEngine()
  back.resume()
  assert.deepEqual([back.p.windbreak,back.p.time,...back.p.bag.slice(6,8)],[true,390,0,0])
  visit(back,0,'work')
  assert.ok(!back.choices().some(([name])=>name.includes('rüzgârlık')))
})
test('Don kaybı rüzgârlık, Lale ve kuru battaniye ile azalır, barınakta uygulanmaz',()=>{
  const g=game(),p=g.p
  p.day=7
  p.worn[3]=false
  assert.equal(g.campCold.loss,25)
  p.windbreak=true
  assert.equal(g.campCold.loss,15)
  p.catDecision=1;p.laleTrust=3
  assert.equal(g.campCold.loss,8)
  p.worn[3]=true;p.wet[3]=50
  assert.equal(g.campCold.loss,4)
  p.wet[3]=0
  assert.equal(g.campCold.loss,0)
  g.rest(false,'Kamp')
  assert.equal(p.stats[3],77)
  const cold=game()
  cold.p.day=7;cold.p.worn[3]=false
  cold.rest(false,'Kamp')
  assert.equal(cold.p.stats[3],52)
  const safe=game()
  safe.p.day=7;safe.p.stats[3]=20
  safe.rest(true,'Barınak')
  assert.equal(safe.p.stats[3],80)
})
function visit(g,building,panel='door'){
  const zone=Array.from({length:BLOCK_COUNT},(_,i)=>i).find(i=>place(i,g.p.seed)===building)
  assert.notEqual(zone,undefined)
  g.p.x=zone*12
  g.panel=panel
  g.go('BUILDING_MODAL')
}
test('İlk Gece her geçmişte yağmurlu İskele’de başlar ve barınakta biter',()=>{
  for(let origin=0;origin<4;origin++){
    const g=new GameEngine()
    g.meta.best=2
    g.start(origin)
    g.tick(.05)
    assert.deepEqual([g.zone,g.building,g.weather,g.p.cash,g.p.event],[0,2,1,3,3])
    assert.equal(g.noticeTime<=0,true)
    const loaded=new GameEngine()
    loaded.resume()
    assert.equal(loaded.p.firstNight,true)
    assert.equal(loaded.p.time,1170)
    assert.equal(loaded.weather,1)
    loaded.walkTo(12)
    for(let frame=0;frame<100&&loaded.walkingTo!==null;frame++)loaded.tick(.05)
    assert.equal(loaded.building,0)
    loaded.nearby()[0][1]()
    const stay=loaded.choices().find(([title])=>title.startsWith('Gecele'))
    assert.ok(stay&&!stay[2])
    stay[1]()
    assert.equal(loaded.state,'DAY_SUMMARY')
    assert.equal(loaded.p.firstNight,false)
    assert.equal(loaded.p.cash,13)
    loaded.morning()
    assert.deepEqual([loaded.p.day,loaded.p.time],[2,360])
  }
})
test('Eski sabah kaydı yeni açılışa taşınmaz',()=>{
  const g=game()
  const old={...g.p}
  delete old.firstNight
  storage.set('sonkurus.1.run',JSON.stringify(old))
  const loaded=new GameEngine()
  loaded.resume()
  assert.equal(loaded.state,'PLAYING')
  assert.deepEqual(loaded.p,{...old,firstNight:false})
})
test('Tamir kesilince parçalar ikinci kez harcanmaz, ürün bir kez verilir',()=>{
  const g=game()
  g.p.bag[5]=g.p.bag[6]=1
  g.panel='work'
  g.go('BUILDING_MODAL')
  g.choices()[0][1]()
  assert.equal(g.state,'MINIGAME')
  for(let i=0;i<30;i++)g.tick(FIXED_DT)
  g.tap()
  const next=new GameEngine()
  next.resume()
  assert.equal(next.state,'MINIGAME')
  assert.deepEqual(next.mini,g.mini)
  next.tap()
  assert.equal(next.mini.hits,1)
  for(let i=1;i<=450;i++){
    next.tick(FIXED_DT)
    if(i===60||i===120)next.tap()
  }
  const done=new GameEngine()
  done.resume()
  assert.equal(done.state,'PLAYING')
  assert.deepEqual(done.p.bag.slice(5,10),[0,0,0,0,1])
  assert.equal(done.p.time,400)
})
test('Sekme kapanırken konum, müzik süresi ve kazanç korunur',()=>{
  const g=game()
  g.axis=1
  g.tick(.05)
  g.checkpoint()
  assert.equal(g.state,'PAUSED')
  const next=new GameEngine()
  next.resume()
  assert.ok(next.p.x>0)
  assert.equal(next.p.x,g.p.x)
  next.launch(0)
  for(let i=0;i<36;i++)next.tick(FIXED_DT)
  next.tap()
  next.tick(.05)
  next.checkpoint()
  const back=new GameEngine()
  back.resume()
  assert.equal(back.state,'MINIGAME')
  assert.deepEqual(back.mini,next.mini)
  back.tap()
  assert.equal(back.p.cash,next.p.cash)
  assert.equal(back.mini.hits,1)
})
test('Eski kayıt mini oyun olmadan açılır, hatalı isabet sayısı kaydı bozmaz',()=>{
  const old=game().p
  delete old.mini
  const key='sonkurus.1.run'
  storage.set(key,JSON.stringify(old))
  const next=new GameEngine()
  next.resume()
  assert.equal(next.state,'PLAYING')
  next.launch(9)
  next.mini.hits=99
  const bad=JSON.stringify(next.p)
  storage.set(key,bad)
  const broken=new GameEngine()
  broken.checkpoint()
  assert.ok(broken.unreadable&&!broken.canContinue)
  assert.equal(storage.get(key),bad)
})
test('Eski kayıtta eşya, öykü ve bakiye korunur',()=>{
  const g=game()
  const old=structuredClone(g.p)
  for(const k of ['delivery','version','relationships','relationshipBase','spent','journal','durability','target','discovered'])delete old[k]
  old.bag=old.bag.slice(0,16)
  storage.set('sonkurus.1.run',JSON.stringify(old))
  const meta=structuredClone(g.meta)
  meta.stories=meta.stories.slice(0,24)
  meta.stories[3]=true
  storage.set('sonkurus.1.meta',JSON.stringify(meta))
  const h=new GameEngine()
  assert.ok(h.canContinue)
  h.resume()
  assert.equal(h.meta.stories[3],true)
  assert.equal(h.p.cash,old.cash)
  assert.deepEqual(h.p.bag.slice(0,16),old.bag)
  assert.equal(h.p.delivery,-1)
  assert.equal(h.p.durability[9],100)
  assert.equal(h.p.spent,0)
})
test('Bozuk kayıtlar oyun durumunu değiştirmez',()=>{
  const g=game()
  for(const patch of [{seed:-1},{card:9999},{bag:[]},{delivery:8},{cash:-1},{time:9999},{version:5},{stats:[0,0,101,0,0]}]){
    storage.set('sonkurus.1.run',JSON.stringify({...g.p,...patch}))
    const h=new GameEngine()
    assert.equal(h.canContinue,false)
    h.resume()
    assert.equal(h.state,'MENU')
  }
})
test('Sabit adım, takılma sınırı ve mahalle keşfi',()=>{
  const a=game(),b=game()
  a.axis=b.axis=1
  for(let i=0;i<600;i++)a.tick(1/30)
  for(let i=0;i<2400;i++)b.tick(1/120)
  assert.deepEqual(a.p,b.p)
  assert.ok(a.p.discovered[1])
  a.tick(10)
  for(let i=0;i<3;i++)b.tick(FIXED_DT)
  assert.deepEqual(a.p,b.p)
  a.markTarget(BLOCK_COUNT-1)
  assert.match(a.route,/→/)
})
test('Fırın güveni kalıcı indirim sağlar ve günlük hesap sıfırlanır',()=>{
  const g=game()
  for(let i=0;i<3;i++){
    visit(g,2)
    const work=g.choices()[3][1]
    work();work()
  }
  assert.equal(g.p.earned,105)
  assert.equal(g.p.relationships[2],3)
  visit(g,2)
  g.choices()[0][1]()
  assert.equal(g.p.spent,6)
  assert.equal(g.p.cash,129)
  g.rest(true,'Barınak')
  assert.match(g.p.summary,/Gider ₺6/)
  const h=new GameEngine()
  h.resume()
  assert.equal(h.state,'DAY_SUMMARY')
  h.morning();h.morning()
  assert.equal(h.p.day,2)
  assert.equal(h.p.spent+h.p.earned,0)
  assert.equal(h.p.relationships[2],3)
})
test('Paket ödülü bir kez verilir, iki tarafın güveni artar',()=>{
  const g=game()
  visit(g,3,'delivery')
  g.choices()[0][1]()
  const target=g.destination
  visit(g,target,'delivery')
  const rewards=g.choices()
  rewards[0][1]();rewards[1][1]()
  assert.equal(g.p.delivery,-2)
  assert.equal(g.p.earned,65)
  assert.equal(g.p.docs,25)
  assert.equal(g.p.relationships[3],1)
  assert.equal(g.p.relationships[target],1)
})
test('Gece seçimi yiyeceksiz çalışmaz ve iki kez kullanılamaz',()=>{
  const g=game()
  g.p.bag.fill(0)
  g.advance(960)
  assert.equal(g.state,'NIGHT_EVENT')
  assert.equal(g.p.event,4)
  g.choices()[0][1]()
  assert.equal(g.p.dog,false)
  g.p.bag[0]=2
  const feed=g.choices()[0][1]
  feed();feed()
  assert.equal(g.p.bag[0],1)
  assert.equal(g.p.dog,true)
  assert.equal(g.state,'DAY_SUMMARY')
})
test('Yük hareketi yavaşlatır, tükenen soba kapanır',()=>{
  const a=game(),b=game()
  a.p.bag[3]=50
  a.axis=b.axis=1
  a.tick(.05);b.tick(.05)
  assert.ok(a.p.x<b.p.x)
  a.p.bag[12]=1
  a.p.durability[12]=1
  a.use(12)
  a.advance(15)
  assert.equal(a.p.heat,false)
  assert.equal(a.p.bag[12],0)
})
test('Yetersiz bakiye ve eski eylem bir alışverişi tekrarlayamaz',()=>{
  const g=game()
  g.p.cash=8
  visit(g,2)
  const options=g.choices()
  options[2][1]()
  assert.equal(g.p.cash,8)
  options[0][1]();options[0][1]()
  assert.equal(g.p.cash,0)
  assert.equal(g.p.bag[0],3)
  assert.equal(g.money(-1),false)
})
test('Umut bittiğinde kayıt silinir, yeni oyunda zaman ilerler',()=>{
  const g=game()
  g.p.stats[2]=0.01
  g.advance(5)
  assert.equal(g.state,'GAME_OVER')
  assert.equal(new GameEngine().canContinue,false)
  g.start(1)
  g.tick(FIXED_DT)
  assert.ok(g.p.time>360)
})
test('Oda anahtarı bir kez alınır, ev ve oyun kaydı korunur',()=>{
  const g=game()
  Object.assign(g.p,{job:true,cash:1500,docs:100})
  visit(g,6)
  const rent=g.choices()[0][1]
  rent();rent()
  assert.equal(g.indoorsAtHome,true)
  assert.equal(g.p.cash,0)
  const h=new GameEngine()
  assert.equal(h.meta.wins,1)
  assert.equal(h.canContinue,true)
  h.resume()
  assert.ok(h.hasHome)
  h.returnHome()
  assert.ok(h.indoorsAtHome)
  assert.ok(!h.paths[0].ready)
})
test('Dükkân için zanaat gerekir, sonsuz devamda ikinci zafer alınamaz',()=>{
  const g=game()
  Object.assign(g.p,{cash:1100,rep:4})
  visit(g,6)
  g.choices()[1][1]()
  assert.equal(g.p.cash,1100)
  g.p.xp[0]=60
  const open=g.choices()[1][1]
  open();open()
  assert.equal(g.state,'VICTORY')
  assert.equal(g.ending,'shop')
  assert.equal(g.p.cash,100)
  g.toggleEndless()
  const h=new GameEngine()
  h.resume()
  assert.equal(h.meta.shop,1)
  assert.equal(h.meta.wins,1)
  assert.equal(h.p.cash,100)
  h.go('PAUSED')
  h.toggleEndless()
  assert.ok(h.p.endless)
  visit(h,6)
  assert.ok(!h.choices().some(([name])=>name.includes('Anahtar')))
})
test('Eski kayıtla başlayan oyuncu son öğünü paylaşınca ücretsiz sofra kurabilir',()=>{
  const g=game()
  const raw=JSON.parse(storage.get('sonkurus.1.run'))
  for(const key of ['endless','completed','meals'])delete raw[key]
  raw.shared.fill(true,1,6)
  raw.rep=3
  storage.set('sonkurus.1.run',JSON.stringify(raw))
  const h=new GameEngine()
  h.resume()
  assert.equal(h.paths[2].ready,false)
  h.requestHelp(0)
  assert.ok(h.shareFood())
  assert.equal(h.saved.meals,6)
  const cash=h.p.cash
  visit(h,6)
  h.choices()[2][1]()
  assert.equal(h.state,'VICTORY')
  assert.equal(h.ending,'kitchen')
  assert.equal(h.p.cash,cash)
  assert.equal(new GameEngine().meta.kitchen,1)
})
test('Final öncesi sonsuz mod kaydedilir ve hikâyeye dönülebilir',()=>{
  const g=game()
  g.go('PAUSED')
  g.toggleEndless()
  const h=new GameEngine()
  h.resume()
  assert.ok(h.p.endless)
  h.go('PAUSED')
  h.toggleEndless()
  assert.equal(h.saved.endless,false)
  assert.equal(h.meta.wins,0)
})
test('Gitar son kullanımdan sonra tamir edilebilir hâle gelir',()=>{
  const g=game()
  g.p.bag[11]=1
  g.p.durability[11]=10
  g.launch(0)
  for(let i=0;i<720;i++)g.tick(FIXED_DT)
  assert.equal(g.state,'PLAYING')
  assert.equal(g.p.bag[11],0)
  assert.equal(g.p.bag[14],1)
})

test('Eski 14 bloklu kayıtta koordinat, arama ve hedef korunur',()=>{
  const g=game()
  const old=structuredClone(g.p)
  old.version=2
  delete old.visited
  old.x=12*12+.75
  old.target=13
  old.searched=Array(14).fill(false)
  old.searched[12]=true
  storage.set('sonkurus.1.run',JSON.stringify(old))
  const h=new GameEngine()
  h.resume()
  assert.equal(h.building,place(12,old.seed))
  assert.equal(h.p.x,old.x)
  assert.equal(h.p.target,13)
  assert.equal(h.p.searched[12],true)
  assert.equal(new Set(h.p.searched.map((_,i)=>place(i,h.p.seed))).size,7)
  h.p.x=STREET_END-5
  h.axis=1
  for(let i=0;i<600;i++)h.tick(FIXED_DT)
  assert.equal(h.p.x,STREET_END)
  assert.equal(h.speed,0)
})
test('Kar altında dışarıda ıslanılır, içeride giysiler kurur',()=>{
  const indoors=game(),outside=game()
  for(const g of [indoors,outside])g.p.wet.fill(20)
  indoors.advance(60,true)
  outside.advance(60)
  assert.ok(indoors.p.wet[0]<20 && outside.p.wet[0]>20)
  assert.ok(indoors.p.stats[3]>outside.p.stats[3])
  const weather=outside.weather
  outside.advance(181)
  assert.notEqual(outside.weather,weather)
})
const {Traffic}=await import('../../src/graphics/Traffic.ts')
test('İki yönlü trafikte araçlar çakışmaz, yoğun saatte daha fazla araç geçer',()=>{
  function simulate(hour){
    let n=12345
    const traffic=new Traffic(()=>((n=n*16807%2147483647)/2147483647))
    const passes=[],types=new Set()
    for(let frame=0;frame<3600;frame++){
      traffic.step(1/30,20+10*Math.sin(frame/100),22,hour*60,1,s=>passes.push(s))
      const active=traffic.cars.filter(v=>v.active)
      for(const v of active){
        types.add(v.type)
        for(const other of active){
          if(other===v||other.direction!==v.direction)continue
          assert.ok(Math.abs(v.x-other.x)*14>Math.round(v.length*9)+Math.round(other.length*9))
        }
      }
    }
    assert.equal(new Set(passes).size,2)
    assert.deepEqual(types,new Set(['car','taxi','van','bus','minibus']))
    return passes.length
  }
  assert.ok(simulate(8)>simulate(21))
})

test('Altı mahallede beşer blok ve ikişer durak var',async()=>{
  const {districts,districtOf,isStop}=await import('../../src/core/GameEngine.ts')
  assert.equal(BLOCK_COUNT,30)
  assert.equal(districts.length,6)
  const zones=Array.from({length:BLOCK_COUNT},(_,i)=>i)
  districts.forEach((_,j)=>{
    const area=zones.filter(i=>districtOf(i)===j)
    assert.equal(area.length,5)
    assert.equal(area.filter(isStop).length,2)
    assert.equal(new Set(area.map(i=>place(i,12))).size,5)
  })
})

test('Otobüs ücreti ve süre bir kez işlenir, harita hedefi kayıtta kalır',async()=>{
  const {Notebook}=await import('../../src/ui/Notebook.ts')
  const g=game()
  const book=new Notebook()
  const buttons=[]
  const add=(label,click)=>{buttons.push({label,click});return label}
  g.go('PAUSED')
  book.map(g,add)
  buttons.find(b=>b.label.startsWith('30 ·')).click()
  assert.equal(g.p.target,29)
  assert.match(g.route,/30. blok/)
  g.go('PAUSED')
  const before=g.p.cash
  assert.equal(g.ride(29),false)
  assert.equal(g.ride(28),true)
  assert.equal(g.ride(0),false)
  assert.equal(g.p.cash,before-6)
  assert.equal(g.p.time,420)
  const h=new GameEngine()
  h.resume()
  assert.equal(h.zone,28)
  assert.equal(h.p.target,29)
  assert.equal(h.p.visited[28],true)
  h.go('PAUSED')
  h.p.cash=0
  assert.equal(h.ride(0),false)
  assert.equal(h.zone,28)
})

test('Eski defterin işareti ve keşifleri bir kez taşınır',()=>{
  const old=structuredClone(game().p)
  old.version=2
  old.searched=Array(7).fill(false)
  delete old.visited
  storage.set('sonkurus.1.run',JSON.stringify(old))
  storage.set('sonkurus.1.notebook',JSON.stringify({seed:old.seed,target:6,seen:65,cash:0,day:1,rep:0}))
  const g=new GameEngine()
  g.resume()
  assert.equal(g.p.target,6)
  assert.ok(g.p.visited[6])
  g.markTarget(-1)
  assert.equal(new GameEngine().saved.target,-1)
})

for(const branch of [1,2])test('Lale ertesi sabah kararı hatırlar ve tezgâhı bir defa emanet eder · '+branch,()=>{
  let g=game()
  function visitLale(){
    g.nearby()[0][1]()
    g.panel='cat'
    return g.choices()
  }
  visitLale()[branch-1][1]()
  g.rest(true,'Gece')
  g=new GameEngine()
  g.resume()
  g.morning()
  assert.equal(g.floristX,1)
  assert.equal(g.breakfastReady,branch===1)
  const bag=g.p.bag[0]
  const first=visitLale()[0]
  assert.match(first[0],branch===1?/simidini/:/İlanları/)
  first[1]();first[1]()
  g=new GameEngine()
  g.resume()
  assert.equal(g.p.bag[0],bag+(branch===1?1:0))
  assert.equal(g.p.laleTrust,1)
  assert.equal(g.breakfastReady,false)
  const water=visitLale()
  assert.equal(water.length,1)
  assert.match(water[0][0],/Çiçekleri sula/)
  water[0][1]()
  const cash=g.p.cash,rep=g.p.rep
  const stall=visitLale()[0]
  assert.match(stall[0],/Tezgâha bak/)
  stall[1]();stall[1]()
  assert.deepEqual([g.p.laleTrust,g.p.cash,g.p.rep,g.p.time],[3,cash+45,rep+1,branch===1?420:440])
  g.rest(true,'Gece')
  g.morning()
  assert.deepEqual(visitLale(),[])
})
test('Eski Tekir kaydında simit yalnızca ilk sabah ve öğlene kadar alınabilir',()=>{
  let g=game()
  const old={...g.p,catDecision:1}
  delete old.laleTrust
  delete old.laleBreakfast
  storage.set('sonkurus.1.run',JSON.stringify(old))
  g=new GameEngine()
  g.resume()
  g.rest(true,'Gece')
  g.morning()
  assert.ok(g.breakfastReady)
  g.p.time=720
  assert.equal(g.breakfastReady,false)
  g.rest(true,'Gece')
  g.morning()
  assert.equal(g.breakfastReady,false)
})
for(const branch of [1,2])test('Tekir kararı yalnız bir kez uygulanır ve sokağa yansır · '+branch,()=>{
  const g=game()
  g.p.x=0
  g.nearby()[0][1]()
  g.panel='cat'
  const choices=g.choices()
  const time=g.p.time
  g.tick(.05)
  assert.equal(g.p.time,time)
  choices[branch-1][1]()
  choices[2-branch][1]()
  assert.equal(g.p.catDecision,branch)
  assert.equal(g.p.journal.filter(Boolean).length,1)
  g.p.x=12
  g.save()
  const next=new GameEngine()
  next.resume()
  assert.equal(next.p.x,12)
  assert.equal(next.p.catDecision,branch)
  assert.equal(next.catNote,g.catNote)
  assert.equal(next.floristX,branch===1?-4.6:1)
  next.p.x=next.floristX
  assert.ok(next.floristHere)
  next.nearby()[0][1]()
  if(branch===2)next.panel='cat'
  assert.equal(next.panel,'cat')
  assert.deepEqual(next.choices(),[])
})

test('Okunamayan kayıt korunur ve eski sağlam kopya yeniden denenebilir',()=>{
  const key='sonkurus.1.run'
  const g=game()
  g.save()
  const legacy=JSON.parse(storage.get(key))
  delete legacy.catDecision
  for(const bad of ['{',JSON.stringify({...legacy,catDecision:5}),JSON.stringify({...legacy,stats:[]})]){
    storage.set(key,bad)
    const next=new GameEngine()
    assert.ok(next.unreadable)
    next.resume()
    assert.equal(next.state,'MENU')
    assert.equal(storage.get(key),bad)
    storage.set(key,JSON.stringify(legacy))
    next.reloadSave()
    assert.ok(next.canContinue&&!next.unreadable)
    assert.equal(next.saved.catDecision,0)
  }
})

test('Yazma hatasından sonra son ilerleme yeniden kaydedilir',()=>{
  const g=game()
  const write=localStorage.setItem
  try{
    localStorage.setItem=()=>{throw new Error()}
    g.p.cash=222
    assert.equal(g.save(),false)
    g.p.cash=333
    assert.equal(g.save(),false)
  }finally{localStorage.setItem=write}
  g.retrySave()
  assert.equal(new GameEngine().saved.cash,333)
})

test('Gerçek zamanlı yürüyüş ve sefer sonucu 30, 60 ve 120 FPS’de aynı',()=>{
  const runs=[30,60,120].map(fps=>{
    const g=game()
    for(let i=0;i<fps*15;i++)g.tick(1/fps)
    assert.ok(Math.abs(g.p.time-360.25)<1e-8)
    assert.ok(Math.abs(g.busWait-9.75)<1e-8)
    g.go('PAUSED')
    assert.ok(g.ride(3))
    assert.ok(Math.abs(g.p.time-380)<1e-8)
    return [g.p.time,g.p.cash,g.p.stats,g.p.wet,g.p.x]
  })
  assert.deepEqual(runs[0],runs[1])
  assert.deepEqual(runs[1],runs[2])
})

test('Sefer aracı durakta kapıyı açar, hareket edince kapatır',()=>{
  const traffic=new Traffic()
  const bus=traffic.cars.at(-1)
  traffic.service(369.95,-4)
  assert.ok(bus.active&&bus.x< -4&&bus.velocity>0)
  traffic.service(370,-4)
  assert.equal(bus.velocity,0)
  assert.equal(bus.door,true)
  traffic.service(370.25,-4)
  assert.ok(!bus.door&&bus.x> -4&&bus.velocity>0)
  traffic.service(1320,-4)
  assert.equal(bus.active,false)
})

test('Durak, yaya ve kedi durumu görünüm değişiminden etkilenmez',()=>{
  const g=game()
  g.tick(.05)
  const before=structuredClone([g.street,g.traffic.cars])
  g.go('PAUSED')
  g.tick(.05)
  assert.deepEqual(structuredClone([g.street,g.traffic.cars]),before)
})

test('Oyun yalnızca HD piksel görünümünde çalışır ve kamera mesafesi kalıcıdır',()=>{
  const fresh=new GameEngine()
  assert.equal(fresh.pixel,true)
  assert.equal(fresh.zoom,1)
  storage.set('sonkurus.1.pixelMode','false')
  storage.set('sonkurus.1.streetZoom','9')
  const restored=new GameEngine()
  assert.equal(restored.pixel,true)
  assert.equal(restored.zoom,2)
})

test('Haritadan yürüyüş tam kapıda durur, otobüs bileti harcamaz',async()=>{
  const {Notebook}=await import('../../src/ui/Notebook.ts')
  const g=game(),book=new Notebook(),buttons=[]
  const cash=g.p.cash
  g.go('PAUSED')
  const html=book.map(g,(label,click)=>{buttons.push({label,click});return label})
  assert.equal((html.match(/<section class="district /g)||[]).length,6)
  buttons.find(b=>b.label.startsWith('3 ·')).click()
  assert.equal(g.walkingTo,24)
  for(let i=0;i<600;i++)g.tick(FIXED_DT)
  assert.equal(g.p.x,24)
  assert.equal(g.site,'door')
  assert.equal(g.p.target,2)
  assert.equal(g.walkingTo,null)
  assert.equal(g.speed,0)
  assert.equal(g.p.cash,cash)
})

test('Elle yön verme, duraklatma ve cadde sınırları otomatik yürüyüşü yönetir',()=>{
  const g=game()
  g.walkTo(Number.NaN)
  assert.equal(g.walkingTo,null)
  g.walkTo(STREET_END+300)
  assert.equal(g.walkingTo,STREET_END)
  g.tick(.05)
  g.axis=-1
  g.tick(.05)
  assert.equal(g.walkingTo,null)
  assert.ok(g.speed<0)
  g.walkTo(-90)
  assert.equal(g.walkingTo,-5)
  g.go('PAUSED')
  assert.equal(g.walkingTo,null)
  g.walkTo(50)
  assert.equal(g.walkingTo,null)
})

test('Koşu hız ve dayanıklılık arasında seçim sunar',()=>{
  const walk=game(),run=game()
  walk.axis=run.axis=1
  run.running=true
  for(let i=0;i<60;i++){walk.tick(FIXED_DT);run.tick(FIXED_DT)}
  assert.ok(run.p.x>walk.p.x+1)
  assert.ok(run.p.stats[4]<walk.p.stats[4])
})

test('Bir yayadan alınan para tek kez yazılır ve konuşma yeniden yüklemede hatırlanır',()=>{
  const g=game()
  g.p.seed=2
  const {cash,time}=g.p
  g.requestHelp()
  assert.equal(g.panel,'aid')
  assert.equal(g.helperId,0)
  assert.equal(g.askFor('money'),true)
  assert.equal(g.panel,'aidResult')
  assert.ok(g.p.cash>cash)
  assert.equal(g.p.earned,g.p.cash-cash)
  assert.equal(g.p.time,time+2)
  const result=structuredClone(g.p)
  assert.equal(g.askFor('money'),false)
  assert.deepEqual(g.p,result)
  const again=new GameEngine()
  again.resume()
  assert.deepEqual(again.p.asked,result.asked)
  assert.equal(again.p.cash,g.p.cash)
  assert.notEqual(again.helper?.id,0)
  assert.ok(again.p.journal.some(entry=>entry.includes(g.helperName)))
})

test('Yiyecek yardımı, ret, günlük sınır ve yeni gün',()=>{
  const g=game()
  g.p.seed=2
  const {cash,bag}=structuredClone(g.p)
  g.requestHelp()
  assert.equal(g.askFor('food'),true)
  assert.equal(g.p.cash,cash)
  assert.equal(g.p.bag[1],bag[1]+1)
  assert.equal(g.p.asked[0],true)
  g.p.ended=true
  g.morning()
  assert.ok(g.p.asked.every(asked=>!asked))
  const no=game()
  no.p.seed=1
  const before=structuredClone(no.p)
  no.requestHelp()
  assert.equal(no.askFor('food'),true)
  assert.deepEqual(no.p.bag,before.bag)
  assert.equal(no.p.cash,before.cash)
  assert.equal(no.p.asked[0],true)
  assert.match(no.aidReceipt,/edemedi/)
})

test('Yoldan geçenler yalnızca kaldırımda ve konuşma mesafesinde yardım edebilir',()=>{
  const g=game()
  const first=g.street.walkers[0]
  first.crossing=2
  assert.equal(g.helper,undefined)
  g.requestHelp()
  assert.equal(g.state,'PLAYING')
  assert.equal(g.walkingTo,10)
  assert.equal(g.askFor('food'),false)
  for(let i=0;i<500&&g.state==='PLAYING';i++)g.tick(FIXED_DT)
  assert.equal(g.state,'BUILDING_MODAL')
  assert.equal(g.panel,'aid')
  const person=g.street.walkers[g.helperId]
  assert.ok(Math.abs(person.x-g.p.x)<=3.2)
  person.x+=12
  assert.equal(g.askFor('money'),false)
  assert.ok(g.p.asked.every(asked=>!asked))
})

test('Eski kayıt yardım geçmişi olmadan açılır, hatalı geçmiş reddedilir',()=>{
  const g=game()
  const old=structuredClone(g.p)
  delete old.asked
  delete old.shared
  const key='sonkurus.1.run'
  storage.set(key,JSON.stringify(old))
  const loaded=new GameEngine()
  assert.ok(loaded.canContinue)
  assert.equal(loaded.saved.asked.length,g.street.walkers.length)
  assert.deepEqual(loaded.saved.shared,g.p.shared)
  assert.equal(loaded.saved.cash,old.cash)
  old.asked=['evet']
  storage.set(key,JSON.stringify(old))
  assert.equal(new GameEngine().canContinue,false)
})

test('Yaya akışı iki yönde mesafeyi korur ve yalnız işaretli geçitte yola çıkar',async()=>{
  const {hasCrossing,CROSSING_OFFSET}=await import('../../src/data/StreetLayout.ts')
  const {street}=game(),positions=street.walkers.map(w=>w.x)
  let crossed=false,turned=false
  for(let frame=0;frame<60*160;frame++){
    street.update(FIXED_DT,50,0,1,[])
    for(const w of street.walkers){
      assert.ok(Math.abs(w.x-positions[w.id])<.04)
      positions[w.id]=w.x
      assert.ok(w.x>=-5&&w.x<=STREET_END)
      if(w.crossing){
        crossed=true
        assert.ok(hasCrossing(w.stop-1))
        assert.equal(w.x,(w.stop-1)*12+CROSSING_OFFSET)
      }else assert.equal(w.depth,0)
      if(w.id===35&&w.dir<0)turned=true
    }
    if(frame%30===0)for(const dir of [-1,1]){
      const row=street.walkers.filter(w=>w.dir===dir).sort((a,b)=>a.x-b.x)
      for(let i=1;i<row.length;i++)assert.ok(row[i].x-row[i-1].x>=2.34)
    }
  }
  assert.ok(turned&&crossed)
})

test('Yaklaşırken başka bir yaya araya girse bile seçtiğin kişiyle konuşursun',()=>{
  const g=game()
  const target=g.street.walkers[1]
  target.pause=10
  const other=g.street.walkers[2]
  other.x=8.1
  other.pause=10
  g.requestHelp(1)
  for(let i=0;i<210&&g.state==='PLAYING';i++)g.tick(FIXED_DT)
  assert.equal(g.helperId,target.id)
  assert.equal(g.panel,'aid')
  assert.equal(g.walkingTo,null)
  assert.equal(target.moving,false)
  assert.equal(g.speed,0)
})

test('Yiyecek paylaşımı öğün tüketir, yardım isteme hakkını korur ve gün başında sıfırlanır',()=>{
  const g=game(),{time}=g.p,food=g.p.bag[0]
  g.requestHelp(0)
  assert.equal(g.shareFood(),true)
  assert.equal(g.p.bag[0],food-1)
  assert.equal(g.p.time,time+2)
  assert.equal(g.p.asked[0],false)
  assert.equal(g.shareFood(),false)
  const loaded=new GameEngine()
  loaded.resume()
  loaded.requestHelp(0)
  assert.equal(loaded.shareFood(),false)
  assert.equal(loaded.askFor('money'),true)
  loaded.p.ended=true
  loaded.morning()
  assert.ok(!loaded.p.shared.some(Boolean))
  loaded.p.bag.fill(0,0,3)
  loaded.requestHelp(0)
  assert.equal(loaded.shareFood(),false)
})

test('Yol tarifi en yakın doğru kapıyı işaretler, yanlış istek ve tekrar işlem yapmaz',()=>{
  const g=game(),{time}=g.p
  g.requestHelp(0)
  g.panel='aidDirections'
  assert.equal(g.askDirections(-1),false)
  assert.equal(g.askDirections(4),true)
  const target=g.p.target
  assert.equal(place(target,g.p.seed),4)
  assert.equal(g.saved.target,target)
  assert.equal(g.p.time,time+1)
  assert.ok(target<7)
  assert.equal(g.askDirections(1),false)
  assert.ok(g.p.asked.every(v=>!v))
})

test('Durak tabelasından haritaya geçip yolculuk yapmak bilet ücretini ve süreyi yalnız bir kez uygular',()=>{
  const g=game()
  g.p.x=-5
  const {cash,time}=g.p,minutes=g.travelTime(3)
  assert.equal(g.site,'bus')
  g.nearby()[0][1]()
  assert.equal(g.state,'PAUSED')
  assert.equal(g.panel,'map')
  assert.equal(g.ride(1),false)
  assert.equal(g.ride(3),true)
  assert.equal(g.p.cash,cash-6)
  assert.equal(g.p.time,time+minutes)
  assert.equal(g.zone,3)
  assert.equal(g.ride(0),false)
})

test('Müzik, ortam seviyesinden bağımsızdır ve bekleyen notalar sekme dönüşünde yığılmaz',async()=>{
  const {ProceduralAudio}=await import('../../src/audio/ProceduralAudio.ts')
  const audio=new ProceduralAudio()
  const ctx={currentTime:1,state:'running'}
  const channel=()=>({gain:{setTargetAtTime(value){this.value=value}}})
  audio.ctx=ctx
  audio.musicGain=channel()
  audio.ambient=channel()
  audio.setMix([0,35,45,60],false)
  assert.equal(audio.ambient.gain.value,0)
  assert.equal(audio.musicGain.gain.value,.6)
  audio.setMix([80,35,45,60],true)
  assert.ok(audio.musicGain.gain.value<.6)
  const notes=[]
  audio.note=(pitch,when)=>notes.push([pitch,when])
  let tick
  const original=globalThis.window
  try{
    globalThis.window={setTimeout(fn){tick=fn;return 1}}
    audio.startMusic()
    assert.equal(notes.length,2)
    assert.ok(notes.every(([pitch,t])=>pitch>0&&t>ctx.currentTime))
    audio.setMusic(false)
    ctx.currentTime+=60
    tick()
    assert.equal(audio.musicGain.gain.value,0)
    assert.equal(notes.length,2)
    audio.setMusic(true)
    tick()
    assert.equal(notes.length,3)
    assert.ok(notes.at(-1)[1]>ctx.currentTime)
    const count=mode=>{
      notes.length=0
      audio.soundscape=mode
      for(let i=0;i<96;i++){
        audio.step=i
        audio.scheduleBeat(i,i%6)
      }
      return notes.length
    }
    assert.ok(count('day')>count('night'))
    assert.notEqual(count('night'),count('rain'))
  }finally{
    if(original===undefined)delete globalThis.window
    else globalThis.window=original
  }
})

test('Dilencilikten Zirveye: sokak satışı, banka faizi, konut, işletme ve Zirve finali',()=>{
  const g=game()
  // 1. Sokakta mendil satışı & duruş değişimi
  g.p.bag[17]=3
  g.p.bag[18]=1
  assert.equal(g.cyclePosture(),'sign')
  assert.equal(g.cyclePosture(),'tissue')
  assert.equal(g.toggleBegging(),true)
  assert.equal(g.p.begging,true)
  // Hareket edince sokak beklemesi otomatik kapanır
  g.axis=1
  g.tick(FIXED_DT)
  assert.equal(g.p.begging,false)
  g.axis=0

  // 2. Zula ve banka mevduatı
  g.p.cash=500
  assert.equal(g.stashCash(100),true)
  assert.equal(g.p.stash,100)
  assert.equal(g.retrieveStash(),true)
  assert.equal(g.bankDeposit(400),true)
  assert.equal(g.p.bank,400)
  assert.equal(g.tier,2)

  // 3. Kıyafet, kiralık daire, işletmeler ve yatırım daireleri
  g.p.bank=35000
  g.p.rep=12
  g.p.docs=85
  assert.equal(g.buyWardrobe(1),true)
  assert.equal(g.buyWardrobe(2),true)
  assert.equal(g.p.wardrobe,2)
  assert.equal(g.rentApartment(),true)
  assert.equal(g.p.housing,2)
  assert.equal(g.investBusiness(0),true)
  assert.equal(g.investBusiness(1),true)
  assert.equal(g.buyRental(),true)
  assert.ok(g.dailyPassiveIncome>1000)

  // Sabah pasif gelir banka hesabına yatar, kiralık daire kirası düşer
  const bankBefore=g.p.bank+g.p.cash
  const expectedPassive=g.dailyPassiveIncome
  g.rest(true,'Dairede uyku')
  assert.equal(g.p.stats[1],100)
  g.morning()
  assert.equal(g.p.bank+g.p.cash,bankBefore+expectedPassive-75)

  // 4. Boğaz Rezidansı ve İstanbul’un Zirvesi finali
  assert.equal(g.buyResidence(),true)
  assert.equal(g.p.housing,3)
  assert.equal(g.tier,5)
  const summit=g.paths.find(p=>p.id==='summit')
  assert.ok(summit&&summit.ready)

  // Kayıt ve geri yükleme yeni tüm alanları korur
  const reloaded=new GameEngine()
  reloaded.resume()
  assert.equal(reloaded.p.housing,3)
  assert.equal(reloaded.p.wardrobe,2)
  assert.equal(reloaded.ownedBusinesses,2)
  assert.equal(reloaded.p.rentals,1)
})

test('Gerçek dünya sokağı: çöp karıştırma, kartonla uyuma, varil ateşi besleme, kar ve aktörler',()=>{
  const g=game()
  g.p.time=600
  g.p.x=-3.2 // Blok 0 çöp kutusu önü
  const kartonBefore=g.p.bag[19]
  assert.equal(g.rummageBin(),true)
  assert.equal(g.p.bag[19],kartonBefore+1)
  assert.equal(g.p.searched[0],true)
  assert.equal(g.rummageBin(),false) // günde bir kez

  // Varil ateşi yakıt tüketimi ve besleme
  g.p.x=2.6 // Blok 0 varil önü
  g.ecosystem.barrelFuel.set(0,40)
  g.p.wet=[55,40,30,0]
  assert.equal(g.tendFire(),true)
  assert.ok(g.ecosystem.getFuel(0)>80)
  assert.deepEqual(g.p.wet,[0,0,0,0])

  // Sokakta karton serip uyuma ve hareketle uyanma
  g.p.stats[4]=45
  assert.equal(g.toggleStreetSleep(),true)
  assert.equal(g.p.streetSleep,true)
  assert.equal(g.p.cardboardCover,true)
  for(let i=0;i<120;i++)g.tick(FIXED_DT)
  assert.ok(g.p.stats[4]>45)
  g.axis=1
  g.tick(FIXED_DT)
  assert.equal(g.p.streetSleep,false)
  g.axis=0

  // Kışta kar birikimi ve karda yürürken ayak izi oluşumu
  g.p.day=7;g.p.time=1080;g.p.firstNight=false
  g.ecosystem.reset(0.25)
  g.axis=1
  for(let i=0;i<180;i++)g.tick(FIXED_DT)
  assert.ok(g.ecosystem.snowDepth>=0.25)
  assert.ok(g.ecosystem.footprints.length>0)
  g.axis=0
})

test('Faz 1: Soğuk yağmurda kartonda yatmak üşütür, kartonu ıslatıp parçalar; muşamba/tulum/kömür korur',()=>{
  // 1. Yağmurlu soğuk havada ateşsiz kartonla uyumak ısı kaybettirir ve kartonu ıslatıp parçalar
  const coldRun=game()
  coldRun.p.day=5;coldRun.p.time=1080;coldRun.p.firstNight=false
  coldRun.p.x=6 // Blok 0-1 arası karanlık, saçaksız ve ateşsiz açık kaldırım
  coldRun.p.worn=[true,true,true,false];coldRun.p.blanket=false
  coldRun.p.bag[19]=1;coldRun.p.stats[3]=60
  coldRun.traffic.wetness=0.8
  assert.equal(coldRun.sheltered,false)
  assert.equal(coldRun.nearLitFire,false)
  const tempBefore=coldRun.p.stats[3]
  coldRun.toggleStreetSleep()
  for(let i=0;i<60*12;i++)coldRun.tick(FIXED_DT) // 12 saniye yağmur/karda uyku
  assert.ok(coldRun.p.stats[3]<tempBefore-5,'Soğuk yağmurda açıkta kartonda yatınca vücut ısısı belirgin düşmeli')
  assert.equal(coldRun.p.bag[19],0,'Yağmur altında muşambasız karton ıslanıp parçalanmalı')

  // 2. Muşamba karton ıslanmasını %75 azaltır; Uyku Tulumu soğuk kaybını büyük ölçüde keser
  const bagRun=game()
  bagRun.p.day=5;bagRun.p.time=1080;bagRun.p.firstNight=false
  bagRun.p.x=6;bagRun.p.bag[24]=1;bagRun.p.stats[3]=60
  bagRun.traffic.wetness=0.8
  bagRun.toggleStreetSleep()
  for(let i=0;i<60*6;i++)bagRun.tick(FIXED_DT)
  assert.ok(bagRun.p.stats[3]>coldRun.p.stats[3],'Uyku tulumu kartondan çok daha fazla ısı korumalı')

  // 3. Çıplak beton kartondan daha hızlı üşütür
  const bare=game(),card=game()
  for(const r of [bare,card]){
    r.p.day=5;r.p.time=1080;r.p.firstNight=false;r.p.x=6;r.p.worn=[true,true,true,false];r.p.blanket=false;r.p.stats[3]=60;r.traffic.wetness=0.8
  }
  bare.p.bag[19]=0;card.p.bag[19]=1
  bare.toggleStreetSleep();card.toggleStreetSleep()
  for(let i=0;i<180;i++){bare.tick(FIXED_DT);card.tick(FIXED_DT)}
  assert.ok(bare.p.stats[3]<card.p.stats[3],'Çıplak ıslak betonda yatmak kartondan daha hızlı üşütmeli')

  // 4. Kömür torbası varil ateşini +95 yakıt ve yavaş yanma koruyla besler
  const fire=game()
  fire.p.x=2.6;fire.p.bag[23]=1
  fire.ecosystem.barrelFuel.set(0,30)
  assert.equal(fire.tendFire(),true)
  assert.equal(fire.p.bag[23],0)
  assert.equal(fire.ecosystem.hasCoal(0),true)
  assert.equal(fire.ecosystem.getFuel(0),100)
})

test('Faz 2: Aşamalı açlık, bayat yemek zehirlenmesi vs ateşte ısıtma, derin çöp, eldiven, çekçek ve hurda borsası',()=>{
  // 1. Ağır açlık yürüyüş hızını düşürür
  const fed=game(),starving=game()
  fed.p.stats[0]=10;starving.p.stats[0]=92
  fed.axis=starving.axis=1
  for(let i=0;i<60;i++){fed.tick(FIXED_DT);starving.tick(FIXED_DT)}
  assert.ok(starving.p.x<fed.p.x-0.5,'Açlık krizi yürüyüşü yavaşlatmalı')

  // 2. Bayat yemek fırın çöpünden çıkar; ateşte ısıtılınca güvenle yenir, çiğ yenince zehirlenebilir
  const g=game()
  const bakeryZone=Array.from({length:BLOCK_COUNT},(_,i)=>i).find(i=>place(i,g.p.seed)===2)
  g.p.x=bakeryZone*12-3.2
  assert.equal(g.rummageBin(false),true)
  assert.ok(g.p.bag[20]>=1,'Fırın çöpünden bayat yemek çıkmalı')
  // Varil başında bayat yemeği güvenle ısıtıp yeme
  g.p.x=2.6;g.p.stats[0]=60
  g.ecosystem.barrelFuel.set(0,80)
  assert.equal(g.heatStaleFood(),true)
  assert.equal(g.p.health,'healthy')
  assert.ok(g.p.stats[0]<35)

  // 3. İş eldiveni derin çöp karıştırmada hijyen kaybını azaltır ve kesik riskini sıfırlar
  const bareBin=game(),gloveBin=game()
  bareBin.p.x=-3.2;gloveBin.p.x=-3.2
  gloveBin.p.bag[22]=1
  const hyBefore=bareBin.p.stats[1]
  bareBin.rummageBin(true);gloveBin.rummageBin(true)
  assert.ok(gloveBin.p.stats[1]>bareBin.p.stats[1],'Eldiven derin çöp hijyen kaybını azaltmalı')

  // 4. Çekçek arabası kapasiteyi +20 kg artırır ve ağır yükte koşuyu kapatır
  const cart=game()
  const baseCap=cart.capacity
  cart.p.bag[25]=1
  assert.equal(cart.capacity,baseCap+20)

  // 5. Kıyafet yama ve günlük hurda borsası çalışır
  cart.p.gearCond[1]=30;cart.p.bag[7]=1
  assert.equal(cart.repairGear(1),true)
  assert.equal(cart.p.gearCond[1],95)
  assert.equal(cart.scrapPrices.prices.length,4)
})

test('Faz 3 & 4: Işık/karanlık, esnaf veresiyesi, gece çorbacısı, 20 evrak banka şartı ve çalışan işe alma',()=>{
  const g=game()
  // 1. Işıklı vs karanlık konum ayrımı
  g.p.x=0 // Kapı önü ışıklı
  assert.equal(g.isLitSpot,true)
  g.p.x=6 // İki bina arası karanlık gölge
  assert.equal(g.isLitSpot,false)

  // 2. Banka hesabı 20 evrak olmadan reddedilir, 20+ evrakta açılır
  g.p.cash=200;g.p.docs=10
  assert.equal(g.bankDeposit(100),false)
  g.p.docs=20
  assert.equal(g.bankDeposit(100),true)
  assert.equal(g.p.bank,100)

  // 3. Fırın veresiyesi güven >= 2 ile açılır ve ödeme güveni artırır
  g.p.relationships[2]=2;g.p.cash=50
  visit(g,2)
  const credit=g.choices().find(([label])=>label.includes('Veresiye ekmek'))
  assert.ok(credit&&!credit[2])
  credit[1]()
  assert.equal(g.p.bakeryDebt,26)
  assert.equal(g.payBakeryDebt(),true)
  assert.equal(g.p.bakeryDebt,0)
  assert.equal(g.p.relationships[2],3)

  // 4. Gece 20:00–22:00 arası Gece Çorbacısı ve Klinik Acil Bekleme sığınakları açılır
  g.p.time=1230;g.p.cash=30
  visit(g,2)
  assert.ok(g.choices().some(([label])=>label.includes('Gece çorbacısında')))
  visit(g,4)
  assert.ok(g.choices().some(([label])=>label.includes('Acil bekleme salonunda')))

  // 5. İşletmeye sokak dostu işe alma kârı ve itibarı artırır
  g.p.bank=5000;g.p.rep=4;g.p.docs=50
  assert.equal(g.investBusiness(0),true)
  const profitBefore=g.businessDailyProfit(0)
  const repBefore=g.p.rep
  assert.equal(g.hireStaff(0),true)
  assert.ok(g.businessDailyProfit(0)>profitBefore)
  assert.equal(g.p.rep,repBefore+1)

  // 6. Yeni tüm alanlar kayıt & geri yüklemede korunur
  const reloaded=new GameEngine()
  reloaded.resume()
  assert.equal(reloaded.p.staff[0],1)
  assert.equal(reloaded.p.bakeryDebt,0)
  assert.equal(reloaded.p.health,'healthy')
})

test('Derin gerçekçilik: sıcak içecek koruması, dinç uyku, çalışan İstanbul radyosu, fırın sıcaklığı ve piksel harita',async()=>{
  const g=game()
  // 1. Sıcak çorba 60 dk warmBuff verir ve soğuk kaybını azaltır
  g.p.bag[2]=1
  g.use(2)
  assert.equal(g.p.warmBuff,60)

  // 2. El Radyosu tek seferde yok olmaz (%25 pil tüketir) ve yarınki hava+hurda tahminini yayınlar
  g.p.bag[10]=1;g.p.durability[10]=100
  g.use(10)
  assert.equal(g.p.bag[10],1)
  assert.equal(g.p.durability[10],75)
  assert.match(g.p.forecastNote,/İstanbul Radyosu: Yarın/)

  // 3. Fırın kapısı önü açık saatlerde +3°C mikroiklim ısısı sağlar
  const bakeryZone=Array.from({length:BLOCK_COUNT},(_,i)=>i).find(i=>place(i,g.p.seed)===2)
  g.p.x=bakeryZone*12;g.p.time=600
  assert.equal(g.warmDoorway,true)
  const warmFeel=g.feelsLike
  g.p.x=bakeryZone*12+5
  assert.equal(g.warmDoorway,false)
  assert.equal(warmFeel,g.feelsLike+3)

  // 4. Sokakta karton uykusu dinlenme tavanını 72 ile sınırlar; güvenli gece uykusu Dinç (240 dk) bonusu verir
  g.p.stats[4]=71
  g.toggleStreetSleep()
  for(let i=0;i<120;i++)g.tick(FIXED_DT)
  assert.ok(g.p.stats[4]<=72)
  g.rest(true,'Barınak')
  assert.equal(g.p.restedBuff,240)

  // 5. Piksel İstanbul harita modülü eksiksiz SVG üretir
  const {istanbulTransitMap,districtPanorama}=await import('../../src/ui/PixelMapArt.ts')
  assert.match(istanbulTransitMap(g,0),/<svg class="pixelTransitMap"/)
  assert.match(districtPanorama(0,1,true),/<svg class="districtArt"/)
})

test('Fırın 19.00–20.00 akşam çıkışı indirimi ve yıpranmış ayakkabıyla yağmurda su alma fiziği',()=>{
  const g=game()
  const bakeryZone=Array.from({length:BLOCK_COUNT},(_,i)=>i).find(i=>place(i,g.p.seed)===2)
  g.p.x=bakeryZone*12
  g.p.time=1150 // 19:10
  g.panel='door'
  g.go('BUILDING_MODAL')
  const eveChoices=g.choices()
  assert.match(eveChoices[0][0],/Simit \(Akşam indirimi\) · ₺6/)
  assert.match(eveChoices[1][0],/Ekmek \(Akşam indirimi\) · ₺10/)
  g.go('PLAYING')

  // Yağmurlu tohum bul ve yıpranmış ayakkabıyla koşarken su alma uyarısını doğrula
  for(let s=1;s<80;s++){
    g.p.seed=s
    if(g.weather>=1)break
  }
  assert.ok(g.weather>=1)
  g.p.x=bakeryZone*12+5 // saçak dışı açık kaldırım
  g.p.gearCond[1]=30
  g.p.wet[1]=72
  g.axis=1
  g.running=true
  for(let i=0;i<90;i++)g.tick(FIXED_DT)
  assert.ok(g.p.wet[1]>=75)
  assert.ok(g.floatingPopups.some(p=>p.text.includes('Ayakkabın su aldı')))
})

test('İskele FM · sekiz seçim yolu, kayıt, ertesi gün ve tek seferlik sabah getirisi',()=>{
  for(let route=0;route<8;route++){
    let g=game()
    for(let step=0;step<3;step++){
      const t=g.transmission
      assert.equal(t.station,[1,route&1?3:2,0][step])
      g.p.x=t.zone*12
      g.panel='broadcast'
      g.go('BUILDING_MODAL')
      const i=(route>>step)&1, time=g.p.time
      g.broadcastChoice(i)
      g.broadcastChoice(i)
      assert.equal(g.p.time,time+t.options[i].cost)
      assert.equal(g.p.broadcast.length,step+1)
      const copy=new GameEngine()
      copy.resume()
      assert.equal(copy.p.broadcast,g.p.broadcast)
      g=copy
      if(step===1){
        assert.equal(g.transmission.waiting,true)
        g.p.x=g.transmission.zone*12
        g.panel='broadcast'
        g.go('BUILDING_MODAL')
        g.broadcastChoice(1)
        assert.equal(g.p.broadcast.length,2)
        g.rest(true,'test')
        g.morning()
        assert.equal(g.transmission.waiting,false)
      }
    }
    assert.ok(g.transmission.complete)
    g.rest(true,'test')
    g.p.stats[0]=50
    const cash=g.p.cash
    g.morning()
    g.morning()
    assert.equal(g.p.cash,cash+(route&4?8:0))
    assert.equal(g.p.stats[0],route&4?50:35)
  }
})

test('İskele FM · eski kayıt, ilk gece, yanlış adres ve kapanış saati',()=>{
  const g=game(), key='sonkurus.1.run', old=JSON.parse(storage.get(key))
  delete old.broadcast
  delete old.airDay
  storage.set(key,JSON.stringify(old))
  const copy=new GameEngine()
  assert.ok(copy.canContinue)
  copy.resume()
  assert.equal(copy.p.broadcast,'')
  copy.panel='broadcast'
  copy.go('BUILDING_MODAL')
  copy.broadcastChoice(0)
  assert.equal(copy.p.broadcast,'')
  copy.p.x=copy.transmission.zone*12
  copy.p.time=1310
  copy.broadcastChoice(0)
  assert.equal(copy.p.broadcast,'')
  copy.start(1,'night')
  assert.equal(copy.transmission,undefined)
})

test('Seyyar tezgâh · saatler, komşu etkileşimler ve sıcak içecek',()=>{
  const g=game()
  for(const [x,site] of [[20.7,'bin'],[21.5,'cart'],[24,'door']]){
    g.p.x=x
    assert.equal(g.site,site)
  }
  g.p.x=21.5
  assert.equal(g.cart.food,'Simit')
  g.p.time=900
  g.p.event=2
  assert.equal(g.cart.food,'Kestane')
  g.nearby()[0][1]()
  const cash=g.p.cash,drink=g.choices()[0][1]
  drink();drink()
  assert.equal(g.p.cash,cash-4)
  assert.equal(g.p.warmBuff,45)
  g.p.time=1260
  assert.equal(g.cart,undefined)
  assert.equal(g.site,'bin')
})

test('Seyyar tezgâh · adil ücret, çift tıklama, mahalle ve gün sınırı',()=>{
  const g=game()
  g.p.x=21.5
  g.nearby()[0][1]()
  const cash=g.p.cash,rep=g.p.rep
  g.startCart()
  for(let i=0;i<3;i++){
    const o=g.order
    const change=o.paid-o.food*6-o.drink*4
    assert.equal(new Set(o.options).size,3)
    assert.ok(o.options.includes(change))
    g.serve(i,change)
    g.serve(i,change)
  }
  assert.equal(g.p.cash,cash+24)
  assert.equal(g.p.rep,rep+1)
  assert.equal(g.p.time,378)
  assert.equal(g.state,'PLAYING')
  const copy=new GameEngine()
  copy.resume()
  copy.p.x=-2.5
  assert.ok(copy.cartWorked)
  copy.p.x=57.5
  assert.ok(!copy.cartWorked)
  copy.rest(true,'test')
  copy.morning()
  assert.equal(copy.p.cartShifts,0)
})

test('Mahalle · iki yaya karşılıklı durur, sırayla konuşur ve ayrılır',()=>{
  const g=game(),s=g.street,n=g.neighbourhood
  const [a,b]=s.walkers
  Object.assign(a,{x:1,dir:1,pause:0})
  Object.assign(b,{x:3,dir:-1})
  s.time=1
  n.update(g)
  assert.equal(n.scene.partner,b)
  assert.equal(a.look,1)
  assert.equal(b.look,-1)
  assert.equal(g.ecosystem.bubbles.at(-1).x,1)
  s.time=3.4
  n.update(g)
  assert.equal(g.ecosystem.bubbles.at(-1).x,3)
  s.time=5.8
  n.update(g)
  assert.equal(n.scene,undefined)
  assert.ok(a.holdUntil<s.time&&b.holdUntil<s.time)
})

test('Mahalle · müşteri tek ödeme yapar ve ürünü alır',()=>{
  const g=game(),w=g.street.walkers[0],cash=w.wallet
  for(const time of [1,2,3,4,5]){
    g.street.time=time
    g.neighbourhood.update(g)
  }
  assert.equal(w.carrying,'Çay')
  assert.equal(w.wallet,cash-4)
  assert.equal(g.p.cash,30)
})

test('Mahalle · beş olayda kaynak, itibar, kayıt ve ikinci tıklama',()=>{
  for(let index=0;index<5;index++){
    const g=game()
    g.p.encounters=31^(1<<index)
    g.street.time=7
    g.neighbourhood.update(g)
    const e=g.encounter
    assert.equal(e.index,index)
    g.requestHelp()
    assert.equal(g.panel,'encounter')
    if(e.item<0)g.p.cash=0
    else g.p.bag[e.item]=0
    g.encounterActions()[1][1]()
    assert.equal(g.p.rep,0)
    if(e.item<0)g.p.cash=6
    else g.p.bag[e.item]=1
    const act=g.encounterActions()[1][1]
    act();act()
    assert.equal(e.item<0?g.p.cash:g.p.bag[e.item],0)
    assert.equal(g.p.rep,2)
    assert.equal(g.encounter,undefined)
    assert.equal(g.p.time,362)
    const copy=new GameEngine()
    copy.resume()
    assert.equal(copy.p.encounters,31)
  }
})

test('Mahalle · süre dolduğunda geçiş serbest, otomatik ödeme yok',()=>{
  const g=game()
  g.street.time=7
  g.neighbourhood.update(g)
  const {end,actor}=g.encounter
  g.street.time=end+.2
  g.neighbourhood.update(g)
  assert.equal(g.encounter,undefined)
  assert.equal(g.p.rep,0)
  assert.equal(g.p.cash,30)
  assert.ok(actor.holdUntil<=g.street.time+1)
})

test('Anahtar · dört başlangıçtan tabelayı takip ederek kendi odana ulaşılır',()=>{
  for(let origin=0;origin<4;origin++){
    storage.clear()
    const g=new GameEngine()
    g.start(origin)
    g.p.seed=2+14*origin
    const trace=[]
    for(let turn=0;turn<90 && !g.hasHome;turn++){
      if(g.state==='DAY_SUMMARY'){g.morning();continue}
      if(g.shiftEvent){g.resolveShiftEvent(1);continue}
      if(g.fileTask){
        const t=g.fileTask
        g.stampFile(t.round,t.options.indexOf(t.code))
        continue
      }
      assert.equal(g.state,'PLAYING',trace.join(' / '))
      const j=g.journey
      trace.push(g.p.day+' '+j.title)
      g.followJourney()
      for(let f=0;f<3000&&g.state==='PLAYING';f++)g.tick(FIXED_DT)
      assert.equal(g.panel,'door',trace.join(' / '))
      const act=g.choices().find(([name,,reason])=>name.startsWith(g.journey.action)&&!reason)
      assert.ok(act,trace.join(' / '))
      act[1]()
    }
    assert.ok(g.indoorsAtHome,trace.join(' / '))
    assert.equal(g.ending,'room')
  }
})

test('Evrak masası · yanlış dosya, tek işlem, kayıt ve günlük sınır',()=>{
  const g=game()
  g.p.x=24
  g.panel='door';g.go('BUILDING_MODAL')
  g.choices().find(([name])=>name.startsWith('Evrak masası'))[1]()
  const t=g.fileTask,wrong=t.options.findIndex(s=>s!==t.code)
  g.stampFile(0,wrong);g.stampFile(0,wrong)
  assert.equal(g.p.docs,28)
  assert.equal(g.p.time,372)
  const copy=new GameEngine()
  copy.resume()
  assert.equal(copy.p.fileRound,1)
  copy.panel='files';copy.go('BUILDING_MODAL')
  for(let i=1;i<=2;i++)copy.stampFile(i,copy.fileTask.options.indexOf(copy.fileTask.code))
  assert.equal(copy.p.docs,48)
  assert.equal(copy.fileTask,undefined)
  copy.rest(true,'test');copy.morning()
  assert.equal(copy.p.fileRound,0)
})

test('Ev · sıfır nakitle sipariş, eşya, çalışan, şube ve mahalle projesi',()=>{
  const g=game()
  Object.assign(g.p,{job:true,cash:1500,docs:100})
  visit(g,6)
  g.choices()[0][1]()
  assert.ok(g.indoorsAtHome)
  assert.equal(g.buyFurniture(0),false)
  assert.ok(g.fulfillOrder())
  assert.equal(g.fulfillOrder(),false)
  assert.ok(g.buyFurniture(0))
  assert.equal(g.buyFurniture(0),false)
  assert.equal(g.journey.title,'Çalışma masası al')
  for(let day=0;day<60&&g.p.projects===0;day++){
    g.sleepAtHome()
    assert.equal(g.state,'DAY_SUMMARY')
    g.morning()
    assert.ok(g.canContinue)
    assert.equal(g.p.housing===4||g.p.housing===3,true)
    g.returnHome()
    assert.ok(g.fulfillOrder())
    if(!g.furnished(1))g.buyFurniture(1)
    else if(!g.ownedBusinesses)g.investBusiness(0)
    else if(!g.p.staff[0])g.hireStaff(0)
    else if(g.p.businesses[0]<2)g.investBusiness(0)
    else if(g.p.furniture!==63){for(let i=2;i<6;i++)g.buyFurniture(i)}
    else if(g.ownedBusinesses<2)g.investBusiness(1)
    else if(g.p.businesses[0]<3)g.investBusiness(0)
    else if(g.p.housing!==3){if(g.spendable>=15000)g.buyResidence()}
    else g.fundProject()
  }
  assert.equal(g.p.projects,1)
  const h=new GameEngine()
  h.resume()
  assert.equal(h.p.projects,1)
  assert.equal(h.p.furniture,63)
  assert.equal(h.p.staff[0],1)
  assert.equal(h.p.housing,3)
  assert.equal(h.ownedBusinesses,2)
  assert.equal(h.journey.title,'Sokak hayvanları yuvası')
  h.p.x+=10
  h.returnHome()
  for(let i=0;i<600&&h.state==='PLAYING';i++)h.tick(FIXED_DT)
  assert.ok(h.indoorsAtHome)
})

test('Ev · önceki sürümün kaydı ve geçersiz mobilya kontrolü',()=>{
  game()
  const key='sonkurus.1.run',raw=JSON.parse(storage.get(key))
  for(const field of ['homeZone','furniture','orders','orderDay','projects'])delete raw[field]
  storage.set(key,JSON.stringify(raw))
  assert.ok(new GameEngine().canContinue)
  raw.furniture=64
  storage.set(key,JSON.stringify(raw))
  assert.equal(new GameEngine().canContinue,false)
})

const {recall,friendNotes}=await import('../../src/core/Friends.ts')
const nextMorning=g=>{g.rest(true,'test');g.morning()}
test('Tanıdıklar · aynı kişi geri gelir, erteleme ve kayıt sonrası bir kez yardım eder',()=>{
  const g=game()
  g.requestHelp(0)
  assert.ok(g.shareFood())
  assert.equal(g.p.friends[0].due,3)
  nextMorning(g)
  assert.equal(g.visitor,undefined)
  assert.match(recall(g,0),/simidini/)
  nextMorning(g)
  assert.equal(g.visitor.id,0)
  g.requestHelp();assert.equal(g.panel,'reunion')
  g.go('PLAYING')
  const h=new GameEngine();h.resume()
  h.requestHelp()
  assert.equal(h.helperName,'Sevgi')
  assert.match(h.reunion.reply,/simidini/)
  const before=h.p.bag[0]
  assert.ok(h.answerVisit())
  assert.equal(h.answerVisit(),false)
  assert.equal(h.p.bag[0],before+2)
  const copy=new GameEngine();copy.resume()
  assert.equal(copy.visitor,undefined)
  assert.ok(friendNotes(copy)[0].includes('Sana yardım etti'))
  nextMorning(copy)
  assert.equal(copy.visitor,undefined)
})
test('Tanıdıklar · payını verince başka biri iki gün sonra aracı kişinin adını hatırlar',()=>{
  const g=game()
  g.requestHelp(0);g.shareFood()
  nextMorning(g);nextMorning(g)
  g.requestHelp()
  const food=g.p.bag[0]
  assert.ok(g.answerVisit(true))
  assert.equal(g.p.bag[0],food)
  nextMorning(g)
  assert.equal(g.visitor,undefined)
  nextMorning(g)
  const other=g.visitor.id,rep=g.p.rep
  assert.notEqual(other,0)
  g.requestHelp()
  assert.match(g.reunion.reply,/Sevgi/)
  assert.equal(g.answerVisit(true),false)
  assert.ok(g.answerVisit())
  assert.equal(g.p.rep,rep+2)
  assert.match(recall(g,other),/Sevgi/)
  assert.equal(g.p.friends[other].trust,1)
  assert.ok(g.canContinue)
})
test('Tanıdıklar · olay tercihi ile yoluna devam etmek farklı iz bırakır',()=>{
  for(const choice of [1,2]){
    const g=game()
    g.p.encounters=29;g.street.time=7
    g.neighbourhood.update(g)
    const id=g.encounter.actor.id
    g.requestHelp();g.encounterActions()[choice][1]()
    nextMorning(g);nextMorning(g)
    if(choice===2){
      assert.equal(g.p.friends[id].trust,-1)
      assert.equal(g.visitor,undefined)
    }else{
      assert.equal(g.visitor.id,id)
      const cash=g.p.cash
      g.requestHelp();assert.match(g.reunion.reply,/vapura/)
      g.answerVisit();assert.equal(g.p.cash,cash+30)
    }
  }
})
test('Tanıdıklar · eski kayıtlar açılır, geçersiz ziyaret yüklenmez',()=>{
  const g=game(),key='sonkurus.1.run',save=JSON.parse(storage.get(key))
  delete save.friends;delete save.lastVisit
  storage.set(key,JSON.stringify(save))
  const h=new GameEngine();h.resume()
  assert.equal(h.state,'PLAYING')
  assert.equal(h.p.friends.length,36)
  g.p.friends[0].stage='waiting'
  g.save()
  assert.equal(new GameEngine().canContinue,false)
})
const {dailyEvent,dailyTask,morningNews}=await import('../../src/core/Daily.ts')
function promise(g,id){
  g.panel='daily';g.go('BUILDING_MODAL')
  return g.acceptDaily(id)
}
test('Mahalle postası · 12 farklı gün, söz kaydı, kaçırılan görev ve dinlenmeyle sıfırlama',()=>{
  const g=game()
  assert.equal(new Set(Array.from({length:12},(_,i)=>dailyEvent(g,i+1).title)).size,12)
  assert.equal(promise(g,8),false)
  assert.ok(promise(g,1))
  assert.equal(promise(g,2),false)
  g.p.caughtToday=1
  g.rest(true,'test')
  const h=new GameEngine();h.resume()
  assert.ok(dailyTask(h).done)
  h.morning()
  assert.equal(h.reelRadius,.23)
  assert.equal(h.p.goodwill,1)
  assert.equal(h.p.caughtToday,0)
  assert.ok(morningNews(h).includes('misina'))
  assert.ok(promise(h,3))
  h.rest(true,'test')
  const hope=h.p.stats[2]
  h.morning()
  assert.equal(h.p.goodwill,0)
  assert.equal(h.p.stats[2],hope-4)
  assert.equal(h.reelRadius,.16)
  h.morning()
  assert.equal(h.p.stats[2],hope-4)
  assert.ok(h.canContinue)
})
test('Mahalle postası · ertesi sabah ödemesi tek seferlik, eski kayıtta söz yok',()=>{
  const g=game(),p=g.p
  p.day=5;p.goodwill=2
  assert.ok(promise(g,3))
  p.searched[0]=p.searched[1]=true
  g.rest(true,'test')
  const cash=p.cash,rep=p.rep
  g.morning();g.morning()
  assert.equal(p.cash,cash+55)
  assert.equal(p.rep,rep+1)
  const key='sonkurus.1.run',save=JSON.parse(storage.get(key))
  for(const k of ['previousTask','promiseId','caughtToday','changeToday','goodwill'])delete save[k]
  storage.set(key,JSON.stringify(save))
  const h=new GameEngine();h.resume()
  assert.equal(h.p.day,6)
  assert.equal(h.p.goodwill,0)
})
test('Yürümek bekleyen eylemi keser, normal sıcaklıkta titreme karesi yok',async()=>{
  const {idleFrame}=await import('../../src/graphics/PlayerPose.ts')
  for(let i=0;i<150;i++){
    assert.equal(idleFrame(80,i/12,false),0)
    assert.equal(idleFrame(45,i/12,true),0)
    assert.ok(idleFrame(35,i/12,false)>0)
    assert.ok(idleFrame(20,i/12,false)>=3)
  }
  const g=game()
  g.warmTimer=g.rummageTimer=1;g.axis=1;g.tick(FIXED_DT)
  assert.equal(g.rummageTimer+g.warmTimer,0)
})
test('Adım sesi ve yürüyüş mesafesi kare hızından bağımsız, ışınlanma sessiz',()=>{
  const counts=[]
  for(const hz of [20,30,60,120]){
    const g=game()
    let n=0
    g.sound=key=>{if(key==='step')n++}
    g.axis=1
    for(let i=0;i<hz*2;i++)g.tick(1/hz)
    assert.equal(n,Math.floor(g.steps))
    assert.ok(n>=6)
    counts.push(n)
    g.axis=0;g.speed=0;g.p.x=170
    g.tick(.05)
    assert.equal(n,counts.at(-1))
  }
  assert.equal(new Set(counts).size,1)
})
test('Dükkânda duvara dayanınca yürüyüş durur ve iki ayak aynı anda havaya kalkmaz',async()=>{
  const {heelLift,sleepFrame}=await import('../../src/graphics/PlayerPose.ts')
  const g=game(),a=g.activities
  g.p.businesses[0]=1;g.p.x=196.7;a.enter(g,0)
  a.dx=1
  for(let i=0;i<180;i++)g.tick(FIXED_DT)
  assert.equal(a.x,246)
  assert.equal(a.moving,false)
  const phase=a.phase
  g.tick(.05)
  assert.equal(a.phase,phase)
  a.dx=-1;g.tick(.05)
  assert.ok(a.moving&&a.phase!==phase)
  for(let k=0;k<180;k++)assert.equal(heelLift(k*.1,1)*heelLift(k*.1,-1),0)
  assert.equal(sleepFrame(80,false),4)
  assert.equal(sleepFrame(80,true),3)
  assert.equal(sleepFrame(20,true),2)
})
test('Sokak eylemleri · basılı yön tuşu aramayı kesmez, yeni hareket keser',()=>{
  const g=game()
  g.p.x=68.6;g.axis=1
  assert.ok(g.rummageBin(true))
  for(let n=0;n<35;n++)g.tick(FIXED_DT)
  assert.ok(g.rummageTimer>1)
  assert.equal(g.p.x,68.6)
  g.axis=0;g.tick(FIXED_DT)
  g.axis=1;g.tick(FIXED_DT)
  assert.equal(g.rummageTimer,0)
  g.p.x=74.6;g.walkTo(90)
  assert.ok(g.tendFire())
  g.tick(FIXED_DT)
  assert.equal(g.walkingTo,null)
  assert.ok(g.warmTimer>1)
})
test('Evden doğrudan yolculuk ve günde bir özel sipariş',()=>{
  const g=game(),p=g.p,a=g.activities
  Object.assign(p,{job:true,cash:4000,docs:100})
  visit(g,6)
  g.choices()[0][1]()
  assert.ok(g.indoorsAtHome)
  assert.equal(g.directTrip(0),false)
  assert.ok(g.buyFurniture(2))
  assert.equal(g.fulfillOrder('fish'),false)
  const arrival=p.time+g.tripMinutes(-1)
  assert.ok(g.directTrip(-1))
  assert.equal(p.time,arrival)
  assert.equal(g.panel,'fishing')
  a.cast(g)
  assert.equal(g.directTrip('home'),false)
  a.cast(g)
  p.fish=[0,1,1]
  assert.ok(g.directTrip('home'))
  const cash=p.cash,pay=g.specialOrder('fish').pay
  assert.ok(g.fulfillOrder('fish'))
  assert.deepEqual(p.fish,[0,0,1])
  assert.equal(p.cash,cash+pay)
  assert.equal(g.fulfillOrder(),false)
  assert.equal(g.fulfillOrder('fish'),false)
  g.sleepAtHome();g.morning();g.returnHome()
  assert.ok(g.buyFurniture(1))
  p.businesses[0]=1
  assert.ok(g.directTrip(0))
  assert.equal(g.panel,'store')
  p.sales[0]=1
  assert.ok(g.specialOrder('shop').reason)
  p.sales[0]=2
  assert.ok(g.directTrip('home'))
  assert.ok(g.fulfillOrder('shop'))
  assert.equal(p.orders,2)
  p.time=1319
  assert.equal(g.directTrip(0),false)
  assert.ok(g.indoorsAtHome)
})

test('İskele · erken çekme, kaçan balık, iki sarma ve tek satış',()=>{
  const g=game(),a=g.activities
  g.visitVenue(-1)
  const frames=n=>{for(let i=0;i<n;i++)g.tick(FIXED_DT)}
  frames(160)
  assert.equal(g.panel,'fishing')
  a.cast(g);a.cast(g)
  assert.equal(a.fishing,'idle')
  a.cast(g);frames(400)
  assert.equal(a.fishing,'idle')
  assert.equal(g.p.fish.reduce((x,y)=>x+y),0)
  a.cast(g)
  while(a.fishing==='wait')frames(1)
  a.cast(g)
  for(let i=0;i<2;i++){
    assert.equal(a.fishing,'reel')
    for(let n=0;n<150&&Math.abs(a.cursor-a.sweet)>.10;n++)frames(1)
    a.cast(g)
  }
  assert.equal(g.p.fish[a.species],1)
  const h=new GameEngine();h.resume()
  assert.equal(h.p.fish[a.species],1)
  const cash=g.p.cash
  a.sellFish(g);a.sellFish(g)
  assert.equal(g.p.cash,cash+[24,48,85][a.species])
})

test('Dükkân · üç sektör, yanlış ürün, müşteri limiti ve görevler',()=>{
  for(let id=0;id<3;id++){
    const g=game(),a=g.activities
    g.p.businesses[id]=1
    g.p.x=[192,12,132][id];g.p.cash=400
    g.visitVenue(id)
    const frames=()=>{for(let i=0;i<190;i++)g.tick(FIXED_DT)}
    frames()
    assert.equal(g.panel,'store')
    const visitStation=i=>{a.approach(i);frames()}
    visitStation(4)
    assert.ok(g.p.staff[id])
    const base=g.businessDailyProfit(id)
    visitStation(4)
    assert.ok(g.businessDailyProfit(id)<base)
    assert.equal(a.customer(g).duration,10)
    const pay=a.customer(g).pay
    visitStation(4)
    assert.equal(a.customer(g).pay,pay+40)
    const cash=g.p.cash
    for(let j=0;j<4;j++){
      visitStation(0);visitStation(1+(a.pending+1)%3)
      assert.equal(a.carried,-1)
      visitStation(1+a.pending);visitStation(0)
    }
    visitStation(0)
    assert.equal(g.p.cash,cash+4*(pay+40))
    assert.equal(a.pending,-1)
    assert.equal(g.p.sales[id],4)
    assert.ok(g.canContinue)
  }
})

test('Denetim düzeltmeleri: ev sonrası Zirve erişimi, doğrudan rezidans girişi, sabah pasif bilanço, kapanış saatleri ve günlük bağış sınırı',()=>{
  // 1. Kendi odasını alan oyuncu netWorth kaybetmez ve Zirve finaline hâlâ ulaşabilir
  const g=game()
  Object.assign(g.p,{job:true,cash:1500,docs:100,bank:30000,rep:12})
  const worthBefore=g.netWorth
  visit(g,6)
  g.choices()[0][1]() // Kendi odam
  assert.ok(g.hasHome)
  assert.equal(g.netWorth,worthBefore,'Kendi odam bedeli netWorth toplamında korunmalı')
  assert.ok(g.investBusiness(0))
  assert.ok(g.investBusiness(1))
  assert.ok(g.buyResidence())
  g.go('PLAYING')
  visit(g,6)
  const summitBtn=g.choices().find(([label])=>label.includes('Zirveye ulaş'))
  assert.ok(summitBtn&&!summitBtn[2],'Ev sahibi olduktan sonra da İstanbul’un Zirvesi finali açılmalı')
  summitBtn[1]()
  assert.equal(g.state,'VICTORY')
  assert.equal(g.ending,'summit')

  // 2. Doğrudan Boğaz Rezidansı alan oyuncu da eve girebilmeli (homeZone atanmalı)
  const res=game()
  Object.assign(res.p,{bank:25000,rep:6,docs:40})
  assert.ok(res.investBusiness(0))
  assert.ok(res.buyResidence())
  assert.ok(res.hasHome,'Doğrudan rezidans alınca homeZone atanmalı')
  assert.equal(place(res.p.homeZone,res.p.seed),6)
  const reloadedRes=new GameEngine()
  assert.ok(reloadedRes.canContinue)

  // 3. Sabah pasif geliri p.earned içinde korunur ve günlük bağış günde 1 kez yapılır
  const eco=game()
  Object.assign(eco.p,{bank:6000,rep:6,docs:40})
  assert.ok(eco.investBusiness(0))
  assert.ok(eco.donateCommunity())
  assert.equal(eco.donateCommunity(),false,'Aynı gün ikinci kez bağış yapılamamalı')
  const expectedPassive=eco.dailyPassiveIncome
  eco.rest(true,'test')
  eco.morning()
  assert.equal(eco.p.earned,expectedPassive,'Sabah pasif geliri günlük kazançta korunmalı')
  assert.ok(eco.donateCommunity(),'Yeni günde bağış hakkı yenilenmeli')

  // 4. Başarısız günlük söz umudu 0'a indirirse sabah doğrudan GAME_OVER olmalı
  const lowHope=game()
  lowHope.p.promiseId=3
  lowHope.rest(true,'test')
  lowHope.p.stats[2]=3
  lowHope.morning()
  assert.equal(lowHope.state,'GAME_OVER')

  // 5. Fırın veresiyesi 20:00 sonrası ve Barınak kısa mola 21:00 sonrası kapalı olmalı
  const hours=game()
  hours.p.relationships[2]=3
  hours.p.time=1215 // 20:15
  visit(hours,2)
  const creditAfterClose=hours.choices().find(([label])=>label.includes('Veresiye ekmek'))
  assert.ok(creditAfterClose&&creditAfterClose[2],'20:00 sonrası veresiye kapalı olmalı')
  hours.go('PLAYING')
  hours.p.time=1270 // 21:10
  hours.p.stats[4]=15
  visit(hours,0)
  const restAfterClose=hours.choices().find(([label])=>label.includes('Kısa mola'))
  assert.ok(restAfterClose&&restAfterClose[2],'21:00 sonrası barınak kısa mola kapalı olmalı')

  // 6. Klinik ve Gece Çorbacısı uykusu Barınak güveni/çorbası vermez; zehirlenme güvenli uykuda iyileşir
  const clinic=game()
  clinic.p.day=5
  clinic.p.stats[0]=50
  clinic.setHealth('poisoned')
  clinic.rest(true,'Klinik bekleme salonunda kuru bir gece')
  assert.equal(clinic.p.relationships[0],0,'Klinik uykusu Barınak güveni artırmamalı')
  assert.equal(clinic.p.relationships[4],1,'Klinik uykusu Klinik güveni artırmalı')
  assert.equal(clinic.p.stats[0],55,'Klinik bekleme salonu bedava çorba vermemeli')
  assert.equal(clinic.p.health,'healthy','Güvenli gece uykusu gıda zehirlenmesini iyileştirmeli')
  assert.match(clinic.p.summary,/Klinik seni dondan korudu/)

  // 7. Depo takası en ucuz hurdayı kullanır
  const scrap=game()
  scrap.p.bag[3]=1;scrap.p.bag[4]=2;scrap.p.bag[5]=1 // Metal, Kâğıt, Elektronik
  visit(scrap,3)
  const barter=scrap.choices().find(([label])=>label.includes('1 hurda karşılığında bant ve tel'))
  assert.ok(barter&&!barter[2])
  barter[1]()
  assert.equal(scrap.p.bag[3],1,'Metal yerine daha ucuz hurda takas edilmeli')
  assert.equal(scrap.p.bag[4],1,'Kâğıt tüketilmeli')
  assert.equal(scrap.p.bag[5],1,'Elektronik hurda korunmalı')

  // 8. Çiğ bayat yemek umudu 0'a indirirse hemen GAME_OVER olur; köpek besleme bekleme süresine uyar
  const rawStale=game()
  rawStale.p.bag[20]=1;rawStale.p.stats[2]=2
  rawStale.use(20)
  assert.equal(rawStale.state,'GAME_OVER')

  const doggy=game()
  doggy.p.dog=true;doggy.p.bag[0]=3;doggy.p.stats[2]=40
  doggy.use(0,true)
  assert.equal(doggy.p.bag[0],2)
  assert.equal(doggy.p.stats[2],48)
  doggy.use(0,true) // hemen tekrar besleme engellenmeli, simit harcanmamalı
  assert.equal(doggy.p.bag[0],2)
  assert.equal(doggy.p.stats[2],48)

  // 9. Kiralık daire sahibi 18:00 sonrası Emlak Ofisi'nden uyuyabilir ve homeJourney barınağa yönlendirmez
  const tenant=game()
  tenant.p.cash=800;tenant.p.docs=40;tenant.p.time=1140
  assert.ok(tenant.rentApartment())
  assert.match(tenant.journey.title,/Kiralık Daire/)
  visit(tenant,6)
  const sleepApt=tenant.choices().find(([label])=>label.includes('Evine dön ve uyu'))
  assert.ok(sleepApt&&!sleepApt[2],'Kiracı 18:00 sonrası evinde uyuyabilmeli')

  // 10. Durak yanındaki çöp kutusu F ile aranabilir ve İş Ofisi tüm nakdi tek tıkla bankaya yatırır
  const busBin=game()
  busBin.p.x=-4.8 // Block 0 durak (isStop(0)===true, site==='bus')
  assert.equal(busBin.site,'bus')
  assert.ok(busBin.nearby().some(([label])=>label==='Çöpü incele'))
  assert.equal(busBin.rummageBin(false),true)
  busBin.p.cash=300;busBin.p.docs=25
  visit(busBin,5)
  const depAll=busBin.choices().find(([label])=>label.includes('Bankaya tümünü yatır'))
  assert.ok(depAll&&!depAll[2])
  depAll[1]()
  assert.equal(busBin.p.cash,0)
  assert.equal(busBin.p.bank,300)

  // 11. Semt ekonomisi, genişletilmiş 2. gün sokak olayları, JSON yedekleme ve zafer/kayıp sesleri
  const dist=game()
  dist.p.x=0 // İskele
  const baseWage=dist.wage
  const baseScrap=dist.scrapPrices.prices[0]
  dist.p.x=10*12 // Hanlar (district 2)
  assert.equal(dist.wage,baseWage+25,'Hanlar vardiya primi +₺25 olmalı')
  dist.p.x=15*12 // Atölyeler (district 3)
  assert.ok(dist.scrapPrices.prices[0]>baseScrap,'Atölyeler hurda fiyatı daha yüksek olmalı')
  dist.p.x=25*12 // Son Durak (district 5)
  assert.equal(dist.districtEconomy.foodDelta,-2,'Son Durak fırın indirimi −₺2 olmalı')

  const exp=game()
  exp.p.day=2;exp.p.encounters=31 // 0..4 tamamlandı, 2. günde 5..8 açılır
  exp.street.time=7
  exp.neighbourhood.update(exp)
  assert.ok(exp.encounter&&exp.encounter.index>=5,'2. günde yeni sokak olayları açılmalı')
  exp.requestHelp()
  exp.encounterActions()[0][1]()
  assert.ok(exp.canContinue,'Yeni olay kaydı validRun ve validFriends doğrulamasından geçmeli')

  const exported=exp.exportSave()
  const bad=exp.importSave('{bozuk')
  assert.equal(bad.ok,false)
  const freshInst=new GameEngine()
  const ok=freshInst.importSave(exported)
  assert.equal(ok.ok,true)
  assert.equal(freshInst.saved.day,2)

  const sfx=[]
  const fin=game()
  fin.sound=n=>sfx.push(n)
  fin.finish(false)
  assert.ok(sfx.includes('lose'),'Kayıp ekranında lose sesi çalmalı')
  const finWin=game()
  finWin.sound=n=>sfx.push(n)
  finWin.finish(true)
  assert.ok(sfx.includes('win'),'Zafer ekranında win sesi çalmalı')
})

test('Varil ateşi yakıt eşiği, öncelik sırası, bayat yemek ısıtma ve termos geri bildirimi tutarlıdır',()=>{
  const g=game()
  g.p.x=2.6 // Block 0 varil ateşi
  assert.equal(g.site,'fire')

  // 1. Yakıt >= 65 iken kömür/odun harcanmaz ve etiket sadece ısınmayı gösterir
  g.p.bag[23]=1;g.p.bag[6]=1;g.p.bag[19]=1;g.p.bag[4]=1
  g.p.wet=[60,70,40,30];g.p.stats[3]=30
  g.ecosystem.barrelFuel.set(0,72)
  assert.equal(g.nearby()[0][0],'Ateşte ısın')
  assert.equal(g.tendFire(),true)
  assert.equal(g.p.bag[23],1,'Yakıt >= 65 iken kömür harcanmamalı')
  assert.equal(g.p.bag[6],1,'Yakıt >= 65 iken ahşap harcanmamalı')
  assert.deepEqual(g.p.wet,[0,0,0,0],'Ateşte giysiler tamamen kurumalı')
  assert.ok(g.warmTimer>2,'Isınma animasyonu en az 2 sn sürmeli')
  g.axis=1;g.tick(FIXED_DT);g.axis=0
  assert.equal(g.warmTimer,0,'Yürümeye başlayınca ısınma animasyonu hemen iptal olmalı')

  // 2. Yakıt < 65 iken etiket harcanacak yakıtı açıkça yazar ve öncelik sırasıyla tüketir: Kömür -> Ahşap -> Karton -> Kâğıt
  g.p.x=2.6
  for(const [idx,name] of [[23,'Kömür torbası'],[6,'Ahşap'],[19,'Karton'],[4,'Kâğıt']]){
    g.ecosystem.barrelFuel.set(0,50)
    assert.equal(g.nearby()[0][0],'Ateşi besle (−1 '+name+') & ısın')
    assert.equal(g.tendFire(),true)
    assert.equal(g.p.bag[idx],0,name+' tüketilmeli')
  }

  // 3. Yakıt < 35 ve çantada yakıt yokken ateş beslenemez ve zaman harcanmaz
  g.ecosystem.barrelFuel.set(0,20)
  const tBefore=g.p.time
  assert.equal(g.tendFire(),false)
  assert.equal(g.p.time,tBefore,'Sönük ateşte yakıt yoksa zaman ilerlememeli')

  // 4. Bayat yemek ısıtma yalnızca PLAYING durumunda ve yanan ateşte çalışır, ısınma animasyonunu tetikler
  g.ecosystem.barrelFuel.set(0,60)
  g.p.bag[20]=2;g.p.begging=true;g.p.stats[0]=50
  assert.equal(g.heatStaleFood(),true)
  assert.equal(g.p.bag[20],1)
  assert.equal(g.p.begging,false)
  assert.ok(g.warmTimer>1)
  g.go('PAUSED')
  assert.equal(g.heatStaleFood(),false,'Duraklatılmış oyunda yemek ısıtılamamalı')
  g.go('PLAYING')

  // 5. Termos ilk içişte ısıtır, aynı gün ikinci içişte net mesaj verir ve yeni günde yenilenir
  g.p.bag[15]=1;g.p.tea=false;g.p.stats[3]=40
  g.use(15)
  assert.equal(g.p.tea,true)
  assert.equal(g.p.stats[3],65)
  assert.match(g.notice,/termos/i)
  g.use(15)
  assert.equal(g.p.stats[3],65,'Termos aynı gün ikinci kez sıcaklık vermemeli')
  assert.match(g.notice,/zaten içtin/i)
  g.rest(true,'Barınakta sıcak bir gece')
  g.morning()
  assert.equal(g.p.tea,false,'Sabah termos yeniden dolmalı')
  g.p.stats[3]=40
  g.use(15)
  assert.equal(g.p.stats[3],65)
})

test('Kapsamlı oyun mantığı doğrulaması: tüm başlangıçlar, hayatta kalma fiziği, ekonomi, emlak ve değişmezler',()=>{
  const validHealth=new Set(['healthy','cold','flu','hypothermia','poisoned'])
  function assertInvariants(g,ctx){
    const p=g.p
    for(let i=0;i<5;i++){
      assert.ok(Number.isFinite(p.stats[i])&&p.stats[i]>=0&&p.stats[i]<=100,ctx+': stat['+i+']='+p.stats[i])
    }
    for(let i=0;i<4;i++){
      assert.ok(Number.isFinite(p.wet[i])&&p.wet[i]>=0&&p.wet[i]<=100,ctx+': wet['+i+']='+p.wet[i])
      assert.ok(Number.isFinite(p.gearCond[i])&&p.gearCond[i]>=0&&p.gearCond[i]<=100,ctx+': gearCond['+i+']='+p.gearCond[i])
    }
    assert.ok(Number.isFinite(p.cardboardWet)&&p.cardboardWet>=0&&p.cardboardWet<=100,ctx+': cardboardWet')
    assert.ok(Number.isFinite(p.zabitaHeat)&&p.zabitaHeat>=0&&p.zabitaHeat<=100,ctx+': zabitaHeat')
    assert.ok(Number.isFinite(p.docs)&&p.docs>=0&&p.docs<=100,ctx+': docs')
    for(const key of ['cash','bank','stash','bakeryDebt','rep','day']){
      assert.ok(Number.isInteger(p[key])&&p[key]>=0,ctx+': '+key+'='+p[key])
    }
    p.bag.forEach((n,idx)=>assert.ok(Number.isInteger(n)&&n>=0,ctx+': bag['+idx+']='+n))
    assert.ok(p.x>=-5&&p.x<=STREET_END,ctx+': x='+p.x)
    assert.ok(validHealth.has(p.health)&&p.sick===(p.health!=='healthy'),ctx+': health='+p.health)
    assert.ok(Number.isFinite(g.netWorth)&&g.netWorth>=p.cash+p.bank+p.stash,ctx+': netWorth')
    assert.ok(Number.isFinite(g.weight)&&g.weight>=0&&g.capacity>0,ctx+': weight/capacity')
    assert.ok(Number.isFinite(g.feelsLike)&&Number.isFinite(g.temp)&&Number.isFinite(g.appearance),ctx+': env')
  }

  // 1. Dört geçmişte 3 günlük karma simülasyon (yürüme, çöp, dilencilik, zabıta, sokak uykusu, kayıt round-trip)
  for(let origin=0;origin<4;origin++){
    storage.clear()
    const g=new GameEngine()
    g.start(origin,'morning')
    g.p.seed=10+origin*7
    assertInvariants(g,'origin '+origin+' start')
    for(let day=1;day<=3;day++){
      // Semt gezisi + çöp araması (ilk kez true, ikinci kez aynı kutu false)
      g.p.x=day*24-3.4
      assert.equal(g.rummageBin(day===2),true)
      assert.equal(g.rummageBin(false),false)
      assertInvariants(g,'origin '+origin+' day '+day+' bin')

      // Dilencilik + stok bitince sit'e düşüş + zabıta denetimi ceza sınırı
      g.p.bag[17]=1;g.p.posture='tissue'
      assert.equal(g.toggleBegging(),true)
      g.p.bag[17]=0
      g.tick(FIXED_DT)
      assert.equal(g.p.posture,'sit','Stok bitince duruş sit olmalı')
      g.p.cash=500;g.p.zabitaHeat=99.9
      for(let k=0;k<30&&g.p.begging;k++)g.tick(FIXED_DT)
      assert.equal(g.p.begging,false,'Zabıta 100 olunca dilencilik durmalı')
      assert.ok(g.p.cash>=455,'Zabıta cezası ₺45 sınırını aşmamalı')
      assertInvariants(g,'origin '+origin+' day '+day+' beg')

      // Kısa sokak yürüyüşü & JSON yedekleme/yükleme bütünlüğü
      g.axis=1
      for(let f=0;f<30&&g.state==='PLAYING';f++)g.tick(FIXED_DT)
      g.axis=0
      const blob=g.exportSave()
      const clone=new GameEngine()
      assert.equal(clone.importSave(blob).ok,true)
      clone.resume()
      assertInvariants(clone,'origin '+origin+' day '+day+' reload')

      if(g.state==='PLAYING'){
        g.rest(true,'Barınakta sıcak bir gece')
      }
      if(g.state==='DAY_SUMMARY')g.morning()
      assertInvariants(g,'origin '+origin+' day '+day+' morning')
    }
  }

  // 2. Sokak uykusu termal fiziği: yağmurda ıslanan karton parçalanır, uyku tulumu & yanan ateş soğuğu keser
  const thermal=game()
  thermal.p.day=7;thermal.p.time=1080 // Kış akşamı (soğuk & kar/yağmur)
  thermal.p.x=4.5 // saçak dışı açık alan
  thermal.p.bag[19]=1;thermal.p.worn=[true,true,true,false];thermal.p.stats[3]=65
  assert.equal(thermal.toggleStreetSleep(),true)
  assert.equal(thermal.p.cardboardCover,true)
  for(let f=0;f<900&&thermal.p.bag[19]>0&&thermal.state==='PLAYING';f++)thermal.tick(FIXED_DT)
  assert.equal(thermal.p.bag[19],0,'Yağmur/karda korumasız karton zamanla ıslanıp parçalanmalı')
  assertInvariants(thermal,'thermal cardboard soak')

  const warmBag=game()
  warmBag.p.day=7;warmBag.p.time=1080;warmBag.p.event=3;warmBag.p.x=2.6
  warmBag.ecosystem.barrelFuel.set(0,90)
  warmBag.p.bag[24]=1;warmBag.p.stats[3]=45
  assert.equal(warmBag.toggleStreetSleep(),true)
  for(let f=0;f<120&&warmBag.state==='PLAYING';f++)warmBag.tick(FIXED_DT)
  assert.ok(warmBag.p.stats[3]>45,'Yanan ateş + uyku tulumu kışın soğukta ısıyı artırmalı')
  assertInvariants(warmBag,'thermal sleeping bag + fire')

  // 3. Ekonomi, borç, kira tahliyesi, banka faizi, işletme + çalışan ve tüm 4 finalin kilitsiz erişilebilirliği
  const eco=game()
  eco.p.cash=600;eco.p.docs=15
  assert.equal(eco.bankDeposit(200),false,'20 evraktan önce banka açılmamalı')
  eco.p.docs=25
  assert.equal(eco.bankDeposit(400),true)
  assert.equal(eco.p.bank,400)
  assert.equal(eco.p.cash,200)
  eco.rest(true,'Barınakta sıcak bir gece');eco.morning()
  assert.equal(eco.p.bank,412,'Banka %3 günlük getiri işlemeli (400 -> 412)')
  assertInvariants(eco,'bank interest')

  // Kira iki gün ödenmezse tahliye
  const evict=game()
  evict.p.cash=800;evict.p.docs=40
  assert.equal(evict.rentApartment(),true)
  evict.p.cash=0;evict.p.bank=0
  evict.rest(true,'Kiralık Daire · Huzurlu bir gece');evict.morning()
  assert.equal(evict.p.housing,2,'İlk gecikmede hemen tahliye olmamalı')
  assert.equal(evict.p.rentDebt,1)
  evict.rest(true,'Kiralık Daire · Huzurlu bir gece');evict.morning()
  assert.equal(evict.p.housing,0,'İkinci gün de kira ödenmezse daireden tahliye edilmeli')
  assertInvariants(evict,'eviction')

  // 3 gün ödenmeyen fırın veresiyesi güveni sıfırlar
  const debt=game()
  debt.p.relationships[2]=3;debt.p.bakeryDebt=26;debt.p.rep=2
  for(let d=0;d<3;d++){debt.rest(true,'Barınakta sıcak bir gece');debt.morning()}
  assert.equal(debt.p.relationships[2],0,'3 gün ödenmeyen veresiye fırın güvenini sıfırlamalı')
  assert.equal(debt.p.rep,1)
  assertInvariants(debt,'bakery debt default')

  // Mahalle tamircisi (shop) ve Mahalle sofrası (kitchen) finalleri + sonsuz mod geçişi
  const shop=game()
  Object.assign(shop.p,{bank:1200,rep:5});shop.p.xp[0]=999
  visit(shop,6)
  const shopBtn=shop.choices().find(([l])=>l.includes('Tamir dükkânı aç'))
  assert.ok(shopBtn&&!shopBtn[2])
  shopBtn[1]()
  assert.equal(shop.state,'VICTORY')
  assert.equal(shop.ending,'shop')
  shop.toggleEndless()
  assert.equal(shop.state,'PLAYING')
  assert.equal(shop.p.endless,true)
  assertInvariants(shop,'shop victory + endless')

  const kitchen=game()
  Object.assign(kitchen.p,{meals:6,rep:3})
  visit(kitchen,6)
  const kitchenBtn=kitchen.choices().find(([l])=>l.includes('Mahalle sofrasını kur'))
  assert.ok(kitchenBtn&&!kitchenBtn[2])
  kitchenBtn[1]()
  assert.equal(kitchen.state,'VICTORY')
  assert.equal(kitchen.ending,'kitchen')
  assertInvariants(kitchen,'kitchen victory')
})

test('Oyun akışı iyileştirmeleri: aktif seslenme, sokak kestirmesi, paket alım, yoğun etüt, tamir ustalık bonusu ve anında söz kutlaması',()=>{
  // 1. Dilencilik sırasında [E] Seslen/Teklif et çalışır ve bekleme süresine uyar
  const g=game()
  g.p.x=0;g.p.cash=50
  assert.equal(g.toggleBegging(),true)
  assert.equal(g.nearby()[0][0],'Seslen / Teklif et')
  const heat0=g.p.zabitaHeat
  assert.equal(g.callOut(),true)
  assert.ok(g.p.zabitaHeat>heat0,'Seslenmek zabıta riskini biraz artırmalı')
  assert.ok(g.begCallCooldown>3)
  assert.equal(g.callOut(),false,'Bekleme süresi dolmadan tekrar seslenilememeli')
  for(let i=0;i<240;i++)g.tick(FIXED_DT)
  assert.equal(g.begCallCooldown,0)

  // 2. Sokakta yatarken 45 dk taktiksel kestirme çalışır ve yanan ateş yanında ısıtır/kurutur
  const nap=game()
  nap.p.x=2.6;nap.ecosystem.barrelFuel.set(0,85)
  nap.p.stats[4]=30;nap.p.stats[3]=50;nap.p.wet=[40,40,0,0]
  assert.equal(nap.toggleStreetSleep(),true)
  assert.equal(nap.nearby()[0][0],'45 dk kestir')
  const t0=nap.p.time
  assert.equal(nap.napStreet(),true)
  assert.equal(nap.p.time,t0+45)
  assert.ok(nap.p.stats[4]>50,'Kestirme dayanıklılık kazandırmalı')
  assert.ok(nap.p.stats[3]>50,'Ateş yanında kestirme ısıtmalı')
  assert.ok(nap.p.wet[0]<40,'Ateş yanında giysiler kurumalı')

  // 3. Fırın erzak paketi, satış stoku ve Kütüphane yoğun etüt tek tıkla çalışır
  const shop=game()
  shop.p.cash=120
  visit(shop,2)
  const bundle=shop.choices().find(([l])=>l.startsWith('Erzak paketi'))
  assert.ok(bundle&&!bundle[2])
  bundle[1]()
  assert.equal(shop.p.bag[1],2)
  assert.equal(shop.p.bag[2],1)
  visit(shop,2)
  const stock=shop.choices().find(([l])=>l.startsWith('Satış stoku'))
  assert.ok(stock&&!stock[2])
  stock[1]()
  assert.equal(shop.p.bag[16],3)
  assert.equal(shop.p.bag[17],3)
  visit(shop,1)
  const intensive=shop.choices().find(([l])=>l.startsWith('Yoğun etüt'))
  assert.ok(intensive&&!intensive[2])
  const docs0=shop.p.docs
  intensive[1]()
  assert.equal(shop.p.docs,docs0+24,'Yoğun etüt tek seferde +24 evrak vermeli')

  // 4. Tamir mini oyununda 3 isabet üstü her isabet ustalık bonusu (+₺8 & +4 XP) verir
  const rep=game()
  rep.p.bag[5]=1;rep.p.bag[6]=1;rep.p.cash=10
  rep.launch(9)
  for(let beat=0;beat<5;beat++){
    for(let f=0;f<30;f++)rep.tick(FIXED_DT)
    rep.tap()
    for(let f=0;f<30;f++)rep.tick(FIXED_DT)
  }
  for(let f=0;f<200&&rep.state==='MINIGAME';f++)rep.tick(FIXED_DT)
  assert.equal(rep.state,'PLAYING')
  assert.equal(rep.p.bag[9],1)
  assert.equal(rep.p.cash,26,'5 isabette 2 ekstra isabet × ₺8 = +₺16 ustalık bonusu vermeli')
  assert.equal(rep.p.xp[0],28,'5 isabette 20 + 2×4 = 28 zanaat XP vermeli')

  // 5. Günün sözü tamamlandığı anda tek seferlik +4 umut ve kutlama verir
  const prom=game()
  prom.p.promiseId=3 // 2 çöp kutusu incele
  prom.p.stats[2]=60
  prom.p.x=-3.2;assert.equal(prom.rummageBin(false),true)
  prom.p.x=12-3.2;assert.equal(prom.rummageBin(false),true)
  prom.tick(FIXED_DT)
  const hopeAfter=prom.p.stats[2]
  assert.ok(hopeAfter>62,'Günün sözü bitince anında +4 umut verilmeli')
  prom.tick(FIXED_DT)
  assert.ok(prom.p.stats[2]<=hopeAfter,'Kutlama aynı gün ikinci kez tetiklenmemeli')

  // 6. Balıkçılıkta 2. sarmada hata misinayı hemen koparmaz, direnişle 1. sarmaya döner
  const fish=game()
  fish.visitVenue(-1)
  for(let i=0;i<160;i++)fish.tick(FIXED_DT)
  const a=fish.activities
  a.cast(fish)
  while(a.fishing==='wait')fish.tick(FIXED_DT)
  a.cast(fish) // bite -> reel
  for(let i=0;i<150&&Math.abs(a.cursor-a.sweet)>0.08;i++)fish.tick(FIXED_DT)
  a.cast(fish) // hit 1
  assert.equal(a.hits,1)
  for(let i=0;i<150&&Math.abs(a.cursor-a.sweet)<0.35;i++)fish.tick(FIXED_DT)
  a.cast(fish) // miss at hits=1 -> drops to hits=0, stays in reel!
  assert.equal(a.fishing,'reel')
  assert.equal(a.hits,0)
})

test('CHANGE++ çekirdek sistemleri: 20 roguelite ayrıcalık, 4 kademeli iş, ikametgâh, sicil, köpek bakımı ve günlük ilan panosu',()=>{
  // 1. Roguelite Ayrıcalıklar: kalıcı açılış, max 4 slot loadout, yeni koşuya taşınma ve gerçek mekanik etkileri
  const g=game()
  g.p.earned=150;g.p.bank=400;g.p.discovered=[true,true,true,true,false,false];g.p.docs=60;g.p.rep=5
  const newly=g.checkPerks()
  assert.ok(newly.length>=4,'En az 4 ayrıcalık açılmalı')
  assert.ok(g.unlockedPerks.includes('hesap_uzmani'))
  assert.ok(g.unlockedPerks.includes('istanbul_gezgin'))
  assert.ok(g.unlockedPerks.includes('azimli_ogrenci'))
  assert.ok(g.unlockedPerks.includes('mahalle_sevgisi'))
  assert.equal(g.toggleLoadoutPerk('hesap_uzmani'),true)
  assert.equal(g.toggleLoadoutPerk('istanbul_gezgin'),true)
  assert.equal(g.toggleLoadoutPerk('azimli_ogrenci'),true)
  assert.equal(g.toggleLoadoutPerk('mahalle_sevgisi'),true)
  // 5. ayrıcalık slot sınırı nedeniyle engellenmeli
  assert.equal(g.toggleLoadoutPerk('guler_yuz'),false,'En fazla 4 ayrıcalık kuşanılabilmeli')

  // Yeni koşu seçili 4 ayrıcalıkla başlar
  g.start(0,'morning')
  assert.equal(g.p.perks.length,4)
  assert.equal(g.busFare,3,'İstanbul Gezgini otobüs biletini ₺3 yapmalı')
  g.p.bank=400
  assert.equal(g.dailyPassiveIncome,18,'Hesap Uzmanı %4.5 banka faizi (400*0.045=18) vermeli')

  // 2. 4 Kademeli İş Merdiveni + Gerçekçi Tecrübe/Günlük Terfi Sınırı + Sicil Engeli + Kamu Hizmeti
  const job=game()
  job.p.docs=35;job.p.stats[1]=60
  assert.equal(job.applyJobTier(1),true)
  assert.equal(job.currentJobTier,1)
  assert.equal(job.wage,280)
  // Aynı gün ikinci terfi + yetersiz vardiya engellenmeli
  job.p.docs=95;job.p.stats[1]=85;job.p.rep=6;job.p.wardrobe=2;job.p.crime=35
  assert.equal(job.applyJobTier(3),false,'Aynı gün terfi / düşük vardiya / yüksek sicil engellemeli')
  job.p.day=2;job.meta.shiftsWorked=2
  assert.equal(job.applyJobTier(3),false,'Yüksek sicil (%35 > %20) Teknisyen terfisini engellemeli')
  assert.equal(job.clearCrime(),true,'Kamu hizmeti sicili temizlemeli')
  assert.equal(job.p.crime,0)
  assert.equal(job.applyJobTier(3),true)
  assert.equal(job.wage,Math.round(580*1.15)+(job.cityMood==='inspection'?25:0),'Teknisyen takım elbise ile +15% maaş almalı')
  job.p.docs=100;job.p.day=3;job.meta.shiftsWorked=4
  assert.equal(job.applyJobTier(4),false,'Semt Yöneticisi için kalıcı ev/kiralık daire gerekli')
  job.p.housing=2
  assert.equal(job.applyJobTier(4),true)
  assert.equal(job.wage,Math.round(760*1.15)+(job.cityMood==='inspection'?25:0),'Semt Yöneticisi takım elbise ile +15% maaş almalı')

  // 3. Barınak İkametgâhı: -10 evrak indirimi, yer garantisi ve sabah bedava simit
  const res=game()
  const baseDisc=res.jobDiscount
  res.p.relationships[0]=3
  assert.equal(res.hasResidency,true)
  assert.equal(res.jobDiscount,baseDisc+10)
  assert.equal(res.shelterFull,false)
  visit(res,0)
  const freeSimit=res.choices().find(([l])=>l.includes('İkametgâh sabah simidi'))
  assert.ok(freeSimit&&!freeSimit[2])
  const simitBefore=res.p.bag[0]
  freeSimit[1]()
  assert.equal(res.p.bag[0],simitBefore+1)

  // 4. Sadık Dost Bakım, Bağ ve Sokakta Hazine Koklama
  const dogRun=game()
  dogRun.p.bag[0]=2
  dogRun.use(0,true) // sahiplen + bağ 1
  assert.equal(dogRun.p.dog,true)
  assert.equal(dogRun.p.dogBond,1)
  assert.equal(dogRun.p.dogHunger,0)
  const cashBeforeDog=dogRun.p.cash
  const petAct=dogRun.companionActions().find(([l])=>l.includes('Dostunu sev'))
  assert.ok(petAct)
  petAct[1]()
  assert.ok(dogRun.p.cash>cashBeforeDog,'Bağ ≥ 1 olan köpek günde 1 kez sokakta para koklayıp bulmalı')
  dogRun.rest(true,'Barınakta sıcak bir gece');dogRun.morning()
  assert.equal(dogRun.p.dogHunger,28,'Sabah köpeğin açlığı artmalı')

  // 5. Günlük Mahalle İlan Panosu: 3 ilan, günde max 2 hak, ertesi sabah sıfırlanır
  const gigRun=game()
  gigRun.p.docs=40;gigRun.p.stats[1]=80;gigRun.p.stats[4]=100
  assert.equal(gigRun.todayGigs.length,3)
  assert.equal(gigRun.gigsRemaining,2)
  assert.equal(gigRun.doGig(0),true)
  assert.equal(gigRun.doGig(0),false,'Aynı ilan iki kez yapılamamalı')
  assert.equal(gigRun.doGig(1),true)
  assert.equal(gigRun.gigsRemaining,0)
  assert.equal(gigRun.doGig(2),false,'Günde en fazla 2 ilan yapılabilmeli')
  gigRun.rest(true,'Barınakta sıcak bir gece');gigRun.morning()
  assert.equal(gigRun.gigsRemaining,2,'Yeni günde ilan hakkı yenilenmeli')

  // 6. Eski v3 kayıt uyumluluğu (yeni alanlar olmadan açılabilmeli)
  const legacy=game()
  const raw=JSON.parse(storage.get('sonkurus.1.run'))
  for(const k of ['jobTier','crime','dogHunger','dogBond','dogScavengeDay','gigsDone','perks'])delete raw[k]
  storage.set('sonkurus.1.run',JSON.stringify(raw))
  const loaded=new GameEngine()
  assert.equal(loaded.canContinue,true,'Eski kayıt yeni alanlar olmadan geçerli olmalı')
  loaded.resume()
  assert.equal(loaded.p.crime,0)
  assert.equal(loaded.p.jobTier,0)
  assert.deepEqual(loaded.p.perks,[])

  // 7. Park bankında yatma (onBench): yerden yüksek zemin koruması + bank menüsünden yatma
  const benchG=game()
  benchG.p.x=12+2.6 // Blok 1 (zone % 3 === 1 -> park bankı)
  assert.equal(benchG.site,'bench')
  assert.equal(benchG.onBench,true)
  benchG.p.day=6;benchG.p.stats[3]=60;benchG.p.stats[4]=40
  assert.equal(benchG.toggleStreetSleep(),true)
  assert.match(benchG.notice,/bank/i)
  assert.equal(benchG.napStreet(),true)
  assert.ok(benchG.p.stats[4]>65,'Bankta kestirme dayanıklılığı hızla toplamalı')

  // 8. 4 Mevsim İstanbul döngüsü (Gün 13+ İlkbahar->Yaz->Sonbahar->Kış), Fırın 3 tepsi sınırı ve 5 günlük fatura/vergi
  const sea=game()
  sea.p.day=1;assert.equal(sea.season,'autumn')
  sea.p.day=6;assert.equal(sea.season,'winter')
  sea.p.day=14;assert.equal(sea.season,'spring');assert.ok(sea.temp>=6)
  sea.p.day=21;assert.equal(sea.season,'summer');assert.ok(sea.temp>=16)
  sea.p.day=28;assert.equal(sea.season,'autumn')
  sea.p.day=35;assert.equal(sea.season,'winter')

  const trayCap=game()
  for(let k=0;k<3;k++){
    visit(trayCap,2)
    const b=trayCap.choices().find(([l,,r])=>l.startsWith('Tepsi taşı')&&!r)
    assert.ok(b,'İlk 3 tepsi açık olmalı')
    b[1]()
  }
  visit(trayCap,2)
  const fourth=trayCap.choices().find(([l])=>l.startsWith('Tepsi taşı'))
  assert.ok(fourth&&fourth[2],'4. tepsi aynı gün kilitli olmalı')
  assert.equal(trayCap.p.rep,1,'Sadece günün ilk fırın tepsisi +1 itibar vermeli')

  const billG=game()
  billG.p.day=4;billG.p.housing=4;billG.p.bank=500;billG.p.cash=0;billG.p.businesses[0]=1
  billG.rest(true,'Evde huzurlu bir gece')
  billG.morning() // Gün 5 -> ₺95 ev + işletme vergisi kesilir
  assert.ok(billG.p.dailyBizReport.includes('Fatura & vergi günü'),'5. günde fatura & vergi işlenmeli')

  // 9. Kademeli banka faizi (₺5.000 üstü %1, Hesap Uzmanı %1,5) ve hafta sonu ritmi (Cmt/Paz)
  billG.p.perks=[]
  assert.equal(billG.bankInterest(400),12)
  assert.equal(billG.bankInterest(10000),200,'₺5.000 için %3 (150) + kalan ₺5.000 için %1 (50) = ₺200')
  billG.p.perks=['hesap_uzmani']
  assert.equal(billG.bankInterest(10000),300,'Hesap Uzmanı: ₺5.000×%4,5 (225) + ₺5.000×%1,5 (75) = ₺300')
  billG.p.day=1;assert.equal(billG.weekdayLabel,'Pzt');assert.equal(billG.isWeekend,false)
  billG.p.day=6;assert.equal(billG.weekdayLabel,'Cmt');assert.equal(billG.isWeekend,true)
  billG.p.day=7;assert.equal(billG.weekdayLabel,'Paz');assert.equal(billG.isWeekend,true)

  // 10. Dükkânda kalma (keepOpen + canlı fiş), Vardiya İş Yeri Olayı (shiftEvent) ve aktif dilenme fırsatı
  const shopKeep=game()
  shopKeep.p.cash=50
  visit(shopKeep,2)
  shopKeep.choices()[0][1]() // Simit al
  assert.equal(shopKeep.state,'BUILDING_MODAL','Fırın alışverişi oyuncuyu sokağa atmamalı')
  assert.ok(shopKeep.shopReceipt.includes('Simit'),'Canlı fiş bildirimi dolmalı')
  shopKeep.choices()[1][1]() // İkinci alışveriş aynı ziyarette yapılabilmeli
  assert.equal(shopKeep.state,'BUILDING_MODAL')

  const sh=game()
  sh.p.docs=40;sh.p.stats[1]=70;sh.p.stats[4]=80
  visit(sh,5)
  const shBtn=sh.choices().find(([l,,r])=>l.startsWith('Yevmiye')&&!r)
  assert.ok(shBtn)
  shBtn[1]()
  assert.equal(sh.state,'BUILDING_MODAL','Vardiya sonrası iş yeri olay kartı açılmalı')
  assert.ok(sh.shiftEvent,'shiftEvent dolu olmalı')
  assert.equal(sh.resolveShiftEvent(1),true)
  assert.equal(sh.state,'PLAYING')
})
