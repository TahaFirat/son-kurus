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
test('Oda koşulları sağlandığında zafer bir kez kaydedilir',()=>{
  const g=game()
  Object.assign(g.p,{job:true,cash:1500,docs:100})
  visit(g,6)
  const rent=g.choices()[0][1]
  rent();rent()
  assert.equal(g.state,'VICTORY')
  assert.equal(g.p.cash,0)
  const h=new GameEngine()
  assert.equal(h.meta.wins,1)
  assert.equal(h.canContinue,false)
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
  g.pixel=!g.pixel
  g.tick(.05)
  assert.deepEqual(structuredClone([g.street,g.traffic.cars]),before)
})

test('İlk görünüm piksel, açık görünüm seçimi ve kamera mesafesi kalıcı',()=>{
  const fresh=new GameEngine()
  assert.equal(fresh.pixel,true)
  assert.equal(fresh.zoom,1)
  storage.set('sonkurus.1.pixelMode','false')
  storage.set('sonkurus.1.streetZoom','9')
  const restored=new GameEngine()
  assert.equal(restored.pixel,false)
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
