import {StreetLife,Traffic,waitForBus,WALKER_COUNT,HELP_RANGE} from '../graphics/Traffic.js'
﻿import {buildings,events,items,nights} from '../data/GameContent.js'
import {read,write,runStatus,retryWrites,storageOK} from './SaveManager.js'
import {districts,DISTRICT_SIZE,BLOCK_COUNT,isStop,STREET_END} from '../data/StreetLayout.js'
export type State='MENU'|'ORIGIN_SELECT'|'PLAYING'|'BUILDING_MODAL'|'MINIGAME'|'NIGHT_EVENT'|'DAY_SUMMARY'|'GAME_OVER'|'VICTORY'|'PAUSED'|'BAG'|'SKILLS'|'STORIES'|'SETTINGS'
export const clamp=(n:number,max=100)=>Math.min(max,Math.max(0,n))
export {districts,DISTRICT_SIZE,BLOCK_COUNT,isStop,STREET_END}
export const districtOf=(zone:number)=>Math.floor(zone/DISTRICT_SIZE)
export const FARE=6
export const block=(x:number)=>clamp(Math.round(x/12),BLOCK_COUNT-1)
export function place(i:number,seed:number){return (i*(seed%2?3:5)+seed)%7}
export function clock(t:number){return [Math.floor(t/60),Math.floor(t%60)].map(x=>String(x).padStart(2,'0')).join(':')}
export const FIXED_DT=1/60
export const districtAt=(x:number)=>districtOf(block(x))
const fronts=[0,1,0,-1,0,1]
const weights=[.12,.3,.4,.9,.15,.6,.8,.1,.1,.45,.5,2,3,1.5,2,.6]
const newMini=(type=-1)=>({type,time:0,hits:0,last:-1,combo:0,target:0})
type Ending='room'|'shop'|'kitchen'
function fresh(origin=0,seed=1){
 const bag=items.map(()=>0)
 bag[0]=2;bag[7]=bag[8]=1;bag[13]=+(origin===0);bag[14]=+(origin===1);bag[15]=+(origin===2)
 return {version:3,firstNight:false,meals:0,endless:false,completed:false,mini:newMini(),catDecision:0,asked:Array<boolean>(WALKER_COUNT).fill(false),visited:Array<boolean>(BLOCK_COUNT).fill(false),spent:0,relationships:buildings.map(()=>0),relationshipBase:buildings.map(()=>0),
 laleTrust:-1,laleBreakfast:false,windbreak:false,
 shared:Array<boolean>(WALKER_COUNT).fill(false),journal:Array<string>(8).fill(''),durability:items.map(()=>100),discovered:[true,false,false,false,false,false],target:-1,
 delivery:-1,origin,seed,day:1,time:360,x:0,cash:origin?30:60,docs:origin===2?25:origin===3?0:8,stats:[18,75,70,85,origin===3?100:80],bag,
 wet:[0,0,0,0],worn:[true,true,true,origin===2],blanket:origin===2,dog:false,rep:0,job:false,sick:false,shift:false,free:false,pet:0,heat:false,umbrella:false,radio:false,tea:false,
 xp:[0,0,0,0],base:[0,0,0,0],earned:0,searched:Array<boolean>(BLOCK_COUNT).fill(false),event:0,card:0,met:false,summary:'',ended:false}
}
function validRun(p:ReturnType<typeof fresh>){
 const count=(n:number)=>Number.isSafeInteger(n)&&n>=0
 const percent=(n:number)=>n>=0&&n<=100
 const m=p.mini
 if(![-1,0,9,10,11,12].includes(m.type)||m.time<0||m.time>=(m.type?8:12)||
    !Number.isInteger(m.last)||m.last< -1||m.last>Math.floor(m.time/(m.type?1:1.2))||
    !count(m.hits)||m.hits>m.last+1||!count(m.combo)||m.combo>m.hits||
    (m.type>=0&&(p.ended||p.time>=1320)))return false
 return count(p.meals)&&(!p.completed||p.endless)&&p.version===3&&Number.isInteger(p.delivery)&&p.delivery>=-2&&p.delivery<=6&&
   [0,1,2].includes(p.catDecision)&&count(p.seed)&&p.seed>0&&p.seed<=99999&&count(p.origin)&&p.origin<4&&
   [-1,0,1,2,3].includes(p.laleTrust)&&(p.laleTrust===-1||!!p.catDecision)&&
   (p.laleTrust!==0||p.catDecision===2)&&(!p.laleBreakfast||p.catDecision===1&&p.laleTrust>=1)&&
   count(p.day)&&p.day>0&&p.x>=-5&&p.x<=STREET_END&&p.time>=360&&(p.ended?p.time===1380:p.time<=1320)&&
   count(p.event)&&p.event<=4&&count(p.card)&&p.card<nights.length&&percent(p.docs)&&
   [p.cash,p.earned,p.spent,p.rep,...p.bag].every(count)&&
   [p.stats,p.wet,p.xp,p.base,p.relationships,p.relationshipBase,p.durability].every(a=>a.every(percent))&&
   Number.isInteger(p.target)&&p.target>=-1&&p.target<BLOCK_COUNT
}
export type Action=[string,()=>void,string?]
export class GameEngine{
 state:State='MENU'
 p=fresh()
 meta=read('meta',{best:0,wins:0,shop:0,kitchen:0,stories:nights.map(()=>false),dog:false,quality:1,mute:false,music:true})
 saved=read('run',fresh(0,0))
 unreadable=runStatus!=='missing'&&!validRun(this.saved)
 get backup(){
   if(!this.unreadable||this.state!=='MENU')return
   const copy=read('backup',fresh(0,0))
   if(validRun(copy))return copy
 }
 restoreBackup(){
   const copy=this.backup
   if(!copy)return
   this.reloadSave()
   if(!this.unreadable)return
   write('run',copy)
   this.reloadSave()
 }
 reloadSave(){
   this.saved=read('run',fresh(0,0))
   this.unreadable=runStatus!=='missing'&&!validRun(this.saved)
   if(this.unreadable)this.saved=fresh(0,0)
   this.revision++
 }
 retrySave(){
   if(retryWrites())this.tell('İlerleme kaydedildi.')
   this.revision++
 }
 // Only explicit view choices persist. A failed WebGL setup never changes the default.
 pixel=read('pixelMode',true)
 zoom=Math.max(0,Math.min(2,Math.round(read('streetZoom',1))))
 walkingTo:number|null=null
 private approaching:number|null=null
 helperId=-1
 aidReply=''
 get helper(){
   return this.street.closest(this.p.x,this.p.asked,HELP_RANGE)
 }
 walkerName(id:number){
   const names=['Sevgi','Mert','Aslı','Ferhat','Emine','Esra','Hasan','Yusuf','Gül','Elif','Eren','Can',
     'Orhan','İpek','Pınar','Ozan','Ece','Zeki','Sevim','Bora','Emre','Melek','Derya','Nuri',
     'Aylin','Erdem','Yasemin','Onur','Ömer','Yeşim','Uğur','Deniz','Murat','İrem','Selin','Kemal']
   return names[id]
 }
 get helperName(){return this.walkerName(this.helperId)}
 requestHelp(id?:number){
   if(this.state!=='PLAYING'||this.p.ended||this.p.time>=1320)return
   const person=id===undefined?this.street.closest(this.p.x,this.p.asked):this.street.walkers[id]
   if(!person||person.crossing||person.depth){this.tell('Şu an konuşabileceğin biri yok. Daha sonra tekrar dene.');return}
   if(Math.abs(person.x-this.p.x)>HELP_RANGE){
     this.walkTo(person.x)
     this.approaching=person.id
     return
   }
   this.helperId=person.id
   person.pause=Math.max(person.pause,1.6)
   person.moving=false
   this.aidReply=''
   this.aidReceipt=''
   this.suggestedBlock=-1
   this.panel='aid'
   this.go('BUILDING_MODAL')
 }
 private conversationPartner(panel='aid'){
   const p=this.p,w=this.street.walkers[this.helperId]
   if(this.state!=='BUILDING_MODAL'||this.panel!==panel||!w||w.crossing||w.depth||
      Math.abs(w.x-p.x)>HELP_RANGE||p.ended||p.time>=1320)return
   return w
 }
 private finishConversation(reply:string,receipt:string,minutes:number){
   this.aidReply=reply
   this.aidReceipt=receipt
   this.record(this.helperName+' · '+receipt)
   this.panel='aidResult'
   this.revision++
   this.advance(minutes)
   this.save()
   return true
 }
 get spareFood(){return this.p.bag.findIndex((n,i)=>i<3&&n>0)}
 shareFood(){
   const w=this.conversationPartner(),p=this.p,item=this.spareFood
   if(!w||p.shared[w.id]||item<0)return false
   p.bag[item]--
   p.shared[w.id]=true
   p.meals++
   this.stat(2,3)
   this.sound('tap')
   return this.finishConversation('Sağ ol, ben de henüz bir şey yememiştim.','Bir '+items[item].toLocaleLowerCase('tr-TR')+' paylaştın.',2)
 }
 suggestedBlock=-1
 askDirections(kind:number){
   if(!this.conversationPartner('aidDirections')||!Number.isInteger(kind)||kind<0||kind>=buildings.length)return false
   const p=this.p
   let nearest=-1
   for(let i=0;i<BLOCK_COUNT;i++){
     if(place(i,p.seed)===kind&&(nearest<0||Math.abs(i*12-p.x)<Math.abs(nearest*12-p.x)))nearest=i
   }
   if(nearest<0)return false
   const dx=nearest*12-p.x
   const nearby=Math.abs(dx)<1.55
   const way=nearby?'Hemen şu kapı.':(dx<0?'Sola':'Sağa')+' doğru '+Math.round(Math.abs(dx))+' metre yürü. '+(nearest+1)+'. blokta.'
   const hours=kind===2?' Satış 20.00’de bitiyor.':kind===0?' Giriş 17.00 ile 21.00 arasında.':''
   this.suggestedBlock=nearest
   p.target=nearest
   return this.finishConversation(way+hours,buildings[kind]+' · '+districts[districtOf(nearest)]+' · '+(nearest+1)+'. blok haritada işaretlendi.',1)
 }
 askFor(kind:'money'|'food'){
   const p=this.p,w=this.conversationPartner()
   if(!w||p.asked[w.id]||!['food','money'].includes(kind))return false
   // A passer-by's circumstances are stable for the day, including after reloading.
   const ticket=(p.seed*37+p.day*61+w.id*73)%101
   const busy=(p.time<540||p.time>1020&&p.time<1140)&&w.pace>1.3
   const chance=(kind==='food'?64:43)+(this.weather?5:0)+Math.min(10,p.rep)-(busy?17:0)
   const accepts=ticket<chance
   const amount=3+(ticket+w.id)%10
   const item=(w.id+p.day)%2
   if(accepts&&kind==='money'&&!this.money(amount))return false
   p.asked[w.id]=true
   if(accepts&&kind==='food'){
     p.bag[item]++
     this.sound('tap')
     this.aidReply=item?'Fırından yeni çıktım. Bir ekmek de sana vereyim.':'Fazladan bir simidim var. Afiyet olsun.'
   }else if(accepts){
     this.aidReply='Yanımda ₺'+amount+' var. Umarım işine yarar.'
   }else{
     this.aidReply=busy?'Kusura bakma, işe geç kalıyorum.':kind==='food'?'Yanımda yiyecek yok, üzgünüm.':'Bugün ben de zor durumdayım. Kusura bakma.'
   }
   const receipt=accepts?(kind==='money'?'₺'+amount+' aldın.':'Çantana bir '+items[item].toLocaleLowerCase('tr-TR')+' eklendi.'):'Yardım edemedi.'
   return this.finishConversation(this.aidReply,receipt,2)
 }
 aidReceipt=''
 pan=0
 running=false
 walkTo(x:number){
   if(this.state!=='PLAYING'||!Number.isFinite(x))return
   this.approaching=null
   this.walkingTo=Math.max(-5,Math.min(STREET_END,x))
 }
 stopWalking(){
   this.approaching=null
   if(this.walkingTo!==null)this.speed=0
   this.walkingTo=null
 }
 sideView=read('sideView',false)
 private accumulator=0
 get interpolation(){return this.state==='PLAYING'?clamp(this.accumulator/FIXED_DT,1):1}
 private autosave=0
 constructor(){
   if(!validRun(this.saved))this.saved=fresh(0,0)
   for(const k of ['best','wins','quality'] as const){
     if(!Number.isSafeInteger(this.meta[k])||this.meta[k]<0||(k==='quality'&&this.meta[k]>2))this.meta[k]=k==='quality'?1:0
   }
 }
 get district(){return districtAt(this.p.x)}
 get weight(){return this.p.bag.reduce((sum,n,i)=>sum+n*(weights[i] ?? 0.25),0)}
 get capacity(){return 12+this.level(2)*2}
 markTarget(zone:number){
   if(!Number.isInteger(zone)||zone< -1||zone>=BLOCK_COUNT)return
   this.p.target=zone;this.revision++;this.save()
 }
 private record(text:string){
   this.p.journal.shift()
   this.p.journal.push(clock(this.p.time)+' · '+text)
 }
 private bond(i:number,delta:number){
   const r=this.p.relationships,old=r[i]
   r[i]=clamp(old+delta)
   if(old<3&&r[i]>=3){this.stat(2,6);this.record(buildings[i]+' çevresinde artık sana güveniyorlar.')}
 }
 private wear(i:number,amount:number){
   const p=this.p
   if(!p.bag[i])return
   p.durability[i]=clamp(p.durability[i]-amount)
   if(p.durability[i]>0)return
   p.bag[i]--;p.durability[i]=100
   if(!p.bag[i]){
     if(i===9)p.umbrella=false
     if(i===12)p.heat=false
   }
   if(i===11)p.bag[14]++
   const text=items[i]+' kullanılamaz hâle geldi.'
   this.record(text);this.tell(text)
 }
 street=new StreetLife()
 traffic=new Traffic()
 private syncService(){
   const stop=this.district*DISTRICT_SIZE+(this.zone%DISTRICT_SIZE>=2?3:0)
   this.traffic.service(this.p.time,stop*12-3.9)
 }
 get busWait(){return waitForBus(this.p.time)}
 travelTime(zone:number){return this.busWait+4+Math.abs(this.zone-zone)*2}
 ride(zone:number){
   const p=this.p
   const boarding=this.state==='BUILDING_MODAL'&&this.panel==='bus'&&this.site==='bus'
   if((this.state!=='PAUSED'&&!boarding)||!isStop(this.zone)||!isStop(zone)||this.zone===zone)return false
   const minutes=this.travelTime(zone)
   if(p.ended||p.time+minutes>1320||!this.money(-FARE))return false
   const wait=this.busWait
   if(wait)this.advance(wait)
   if(!p.stats[2])return true
   p.x=zone*12
   p.visited[zone]=true
   p.discovered[this.district]=true
   const message=districts[this.district]+' · '+(zone+1)+'. blok'
   this.record('Otobüs · '+message)
   this.go('PLAYING')
   this.advance(minutes-wait,true)
   this.syncService()
   if(this.p.time<1320&&this.p.stats[2]>0)this.tell(message+' · '+Math.ceil(minutes)+' dk')
   this.save()
   return true
 }
 get offer(){return (this.building+1+(this.p.day+this.p.seed)%6)%7}
 get destination(){
   const from=this.p.delivery
   return from<0 ? -1 : (from+1+(this.p.day+this.p.seed)%6)%7
 }
 get route(){
   const i=this.p.target
   if(i<0)return this.deliveryRoute
   const d=i*12-this.p.x
   const label=this.p.visited[i]?buildings[place(i,this.p.seed)]:districts[districtOf(i)]
   return (Math.abs(d)<1.55?'◆ Hedef':d<0?'← Hedef':'Hedef →')+' · '+(i+1)+'. blok · '+label
 }
 get deliveryRoute(){
   const target=this.destination
   if(target<0)return ''
   let delta=Infinity
   for(let i=0;i<BLOCK_COUNT;i++){
     const d=i*12-this.p.x
     if(place(i,this.p.seed)===target && Math.abs(d)<Math.abs(delta))delta=d
   }
   return (Math.abs(delta)<1.55?'◆ Teslim et':delta<0?'← Teslimat':'Teslimat →')+' · '+buildings[target]
 }
 axis=0;speed=0;notice='';noticeTime=0;glow=0;panel='';revision=0
 get mini(){return this.p.mini}
 sound=(name:string)=>{}
 get zone(){return block(this.p.x)}
 get offset(){return this.p.x-this.zone*12}
 get building(){return place(this.zone,this.p.seed)}
 // Aynı kayıt ve saat her zaman aynı hava cephesini verir.
 get winter(){return Math.min(5,Math.max(0,this.p.day-2))}
 get campCold(){
   const p=this.p
   const frost=this.winter*5
   const wall=p.windbreak?10:0
   const tea=p.laleTrust===3?7:0
   const blanket=p.blanket&&p.worn[3]?Math.round(8*(1-p.wet[3]/100)):0
   const loss=Math.max(0,frost-wall-tea-blanket)
   return {loss,wall,tea,blanket}
 }
 get winterNote(){
   const {loss,wall,tea,blanket}=this.campCold
   return (this.winter?'Kampta don nedeniyle ek sıcaklık kaybı: '+loss+' puan. ':'')+
     (wall?'Rüzgârlık +10. ':'Tamir tezgâhında 1 ahşap ve 1 bantla rüzgârlık yap. ')+
     (tea?'Lale’nin sıcak çayı +7. ':'Lale’nin güvenini 3’e çıkar. ')+
     (blanket?'Battaniye +'+blanket+'.':'Kuru battaniyeni giy.')
 }
 get weather(){
   if(this.p.firstNight)return 1
   const {seed,day,time}=this.p
   const base=(seed+day*3)%4
   const front=Math.floor((time-360)/180)
   const shift=fronts[front]??0
   const next=base+shift*((seed+day)%2?1:-1)
   const forecast=next>3?2:Math.abs(next)
   return this.winter>=3&&time>=1020?Math.max(2,forecast):forecast
 }
 get wind(){return (this.exposed?1.45:1)*(1+this.weather*.35+.25*Math.sin(this.p.time/38))}
 get exposed(){return this.district===0 || this.district===4}
 get feelsLike(){return this.temp-(this.exposed?3:0)-Math.floor(Math.max(...this.p.wet)/20)}
 get temp(){return [7,3,0,-5][this.weather]-Math.floor(Math.abs(this.p.time-810)/120)-2*this.winter}
 get shelter(){const n=this.p.seed;return [n%4,(n%4+1+Math.floor(n/4)%3)%4]}
 get canContinue(){return validRun(this.saved)}
 level(i:number){return Math.floor(this.p.xp[i]/20)}
 xp(i:number,n:number){const p=this.p;p.xp[i]=clamp(p.xp[i]+n*(i===0&&!p.origin?1.25:i===3&&p.origin===3 ? 0.75:1))}
 stat(i:number,n:number){this.p.stats[i]=clamp(this.p.stats[i]+n,i===2&&!this.p.origin&&this.p.day<=3?80:100)}
 money(n:number){
   if(!Number.isSafeInteger(n)||!Number.isSafeInteger(this.p.cash+n)||this.p.cash+n<0)return false
   this.p.cash+=n
   if(n>0){this.sound('coin');this.p.earned+=n}
   else this.p.spent-=n
   return true
 }
 tell(s:string,warm=false){this.notice=s;this.noticeTime=4;if(warm)this.glow=2}
 save(){
   write('meta',this.meta)
   if(this.p.seed&&!['MENU','ORIGIN_SELECT','SETTINGS','STORIES','GAME_OVER','VICTORY'].includes(this.state)){
     this.saved=structuredClone(this.p)
     write('run',this.saved)
     this.autosave=0
   }
   return storageOK
 }
 go(s:State){this.stopWalking();this.running=false;this.state=s;this.revision++;this.speed=this.axis=0;if(s==='PLAYING'){this.p.visited[this.zone]=true;this.panel='';this.save()}}
 waking=false
 start(origin:number,opening:'night'|'morning'='night'){
 if(!Number.isInteger(origin)||origin<0||origin>=4)return
 this.accumulator=this.autosave=0
 this.unreadable=false
 this.street=new StreetLife();this.traffic=new Traffic()
 this.waking=opening==='night'
 // Çift tohumda place adımı 5. İlk iki kapı fırın (2) ve barınak (0).
 const seed=this.waking?2+14*Math.floor(Math.random()*7143):1+Math.floor(Math.random()*99999)
 this.p=fresh(origin,seed)
 if(this.waking)Object.assign(this.p,{firstNight:true,time:1170,cash:3,event:3})
 this.syncService()
 if(!this.waking)this.p.cash+=Math.min(50,this.meta.best*5)
 if(this.meta.wins)this.p.bag[2]++
 this.noticeTime=0
 this.go('PLAYING')
 }
 resume(){
   if(!this.canContinue)return
   this.accumulator=this.autosave=0
   this.street=new StreetLife();this.traffic=new Traffic()
   this.p=structuredClone(this.saved)
   this.waking=false
   this.noticeTime=0
   this.syncService()
   this.p.discovered[this.district]=true
   this.go(this.p.ended?'DAY_SUMMARY':this.p.time>=1320?'NIGHT_EVENT':this.mini.type>=0?'MINIGAME':'PLAYING')
 }
 checkpoint(){
   if(this.state==='PLAYING')this.go('PAUSED')
   if(['PAUSED','MINIGAME','BAG','SKILLS','BUILDING_MODAL','NIGHT_EVENT','DAY_SUMMARY'].includes(this.state))this.save()
 }
 ending:Ending='room'
 get paths(){
   const p=this.p
   return [
     {id:'room',name:'Kendi odam',action:'Anahtarı teslim al · ₺1.500',cost:1500,
       progress:'₺'+p.cash+'/1.500 · Evrak '+Math.floor(p.docs)+'/100 · '+(p.job?'Düzenli iş':this.level(0)===5?'Usta zanaatkâr':'Düzenli iş veya 5. seviye zanaat gerekli'),
       ready:p.cash>=1500&&p.docs>=100&&(p.job||this.level(0)===5)},
     {id:'shop',name:'Mahalle tamircisi',action:'Tamir dükkânı aç · ₺1.000',cost:1000,
       progress:'₺'+p.cash+'/1.000 · Zanaat '+this.level(0)+'/3 · İtibar '+p.rep+'/4',
       ready:p.cash>=1000&&this.level(0)>=3&&p.rep>=4},
     {id:'kitchen',name:'Mahalle sofrası',action:'Mahalle sofrasını kur · Ücretsiz',cost:0,
       progress:'Paylaşılan öğün '+p.meals+'/6 · İtibar '+p.rep+'/3',
       ready:p.meals>=6&&p.rep>=3}
   ] as const
 }
 toggleEndless(){
   const p=this.p
   if(this.state==='VICTORY')p.completed=true
   else if(this.state!=='PAUSED'||p.completed)return
   p.endless=!p.endless
   this.go('PLAYING')
   this.tell(p.endless?'Sonsuz mod · Umudunu koru.':'Hikâyeye döndün. Final için emlakçıya uğra.',true)
 }
 finish(win:boolean){
 this.meta.best=Math.max(this.meta.best,this.p.day)
 if(win){
   this.meta.wins++
   if(this.ending!=='room')this.meta[this.ending]++
 }
 this.go(win?'VICTORY':'GAME_OVER');this.saved=fresh(0,0);write('run');write('meta',this.meta)
 }
 advance(minutes:number,indoors=false){
 if(!Number.isFinite(minutes)||minutes<=0||this.p.ended||this.p.time>=1320)return
 minutes=Math.min(minutes,1320-this.p.time)
 // Uzun eylemlerde açlık ve soğuk cezalarını yalnızca eşik aşıldıktan sonra uygula.
 while(minutes>0){
   const step=Math.min(5,minutes)
   this.advanceNeeds(step,indoors)
   if(this.state==='GAME_OVER'||this.p.time>=1320)break
   minutes-=step
 }
 }
 private advanceNeeds(minutes:number,indoors:boolean){
 const p=this.p,s=p.stats,l=this.level(2),v=minutes/60
 p.time=Math.min(1320,p.time+minutes)
 let insulation=0
 p.worn.forEach((on,i)=>{if(on){
 p.wet[i]=clamp(p.wet[i]+v*(indoors?-17:this.weather?(3+this.weather*2)*(p.umbrella ? 0.18:1):-4))
 insulation+=[.29,.13,.12,.18][i]*(1-p.wet[i]/130)
 }})
 this.stat(0,v*(l>=3?3.6:4.5));this.stat(1,-v*2.8)
 if(indoors)this.stat(3,v*5)
 else this.stat(3,-v*(7-this.feelsLike*.35)*(1-insulation)*(p.origin===1?1.25:1)*(l>=4 ? 0.8:1)*(p.heat ? 0.55:1))
 if(s[3]<10)p.sick=true
 this.stat(2,-v*(1.2+(s[0]>=98?14:0)+(s[3]<10?12:0)+(p.sick?3:0)+(s[4]<2?4:0))*(p.dog ? 0.65:1))
 if(!indoors&&p.umbrella&&this.weather)this.wear(9,v*4)
 if(p.heat)this.wear(12,v*6)
 if(!s[2])return this.finish(false)
 while(p.event<4&&p.time>=540+p.event*240){
 const [text,k,n]=events[(p.seed+p.day*4+p.event++)%events.length]
 if(k===5)this.money(n);else if(k===6)p.docs=clamp(p.docs+n);else this.stat(k,n)
 this.record(text);this.tell(text,k===0?n<0:n>0)
 if(!s[2])return this.finish(false)
 }
 if(p.time>=1320){
 p.card=!p.dog&&p.day<=3?0:1+(p.seed+p.day*7)%(nights.length-1)
 p.met=true;this.meta.stories[p.card]=true;this.go('NIGHT_EVENT');this.save()
 }
 }
 rest(safe:boolean,result:string){
 const p=this.p
 if(p.ended)return
 if(p.delivery>=0)this.bond(p.delivery,-1)
 if(safe)this.bond(0,1)
 // Aynı gecenin kaydını açmak kayıp riskini yeniden belirlemez.
 const risk=((p.seed*48271+p.day*69621)%100003)/100003
 const theft=!safe&&!p.dog&&risk<.35?Math.min(35,p.cash):0
 const cold=safe?0:this.campCold.loss
 this.money(-theft);this.stat(4,safe?90:60);this.stat(0,safe?-35:12);this.stat(3,(safe?60:-8-cold)+(this.level(2)>=5?15:0))
 if(safe){p.wet.fill(0);this.stat(2,this.shelter.includes(3)?-4:12);if(this.shelter.includes(1))this.stat(1,75)}
 if(!p.stats[2])return this.finish(false)
 p.summary=result+(p.delivery===-2?' · Teslimat tamamlandı.':p.delivery>=0?' · Paket zamanında teslim edilemedi.':'')+(theft?' · Gece ₺'+theft+' kaybettin.':p.dog?' · Dostun nöbet tuttu.':'')
 if(this.winter)p.summary+=' · '+(safe?'Barınak seni dondan korudu.':this.winterNote)
 else if(p.day===2)p.summary+=' · Kış geliyor. Yarın hava soğuyacak. Barınağa 17.00–21.00 arasında gir.'
 const changes=p.relationships.flatMap((n,i)=>{
   const delta=n-p.relationshipBase[i]
   return delta?[buildings[i]+' '+(delta>0?'+':'')+delta]:[]
 })
 p.summary+=' · Gelir ₺'+p.earned+' · Gider ₺'+p.spent
 if(changes.length)p.summary+=' · Güven '+changes.join(', ')
 const recent=p.journal.filter(Boolean).slice(-2)
 if(recent.length)p.summary+=' · '+recent.join(' · ')
 if(p.firstNight){
   const bonus=Math.min(50,this.meta.best*5)
   if(bonus){p.cash+=bonus;p.summary+=' · Kalıcı bonus ₺'+bonus}
   p.firstNight=false
 }
 p.time=1380;p.ended=true;this.meta.best=Math.max(this.meta.best,p.day);this.go('DAY_SUMMARY');this.save()
 }
 morning(){
 const p=this.p
 if(!p.ended)return
 p.asked.fill(false)
 p.shared.fill(false)
 p.relationshipBase=p.relationships.slice();p.spent=0;p.journal.fill('');p.summary=''
 p.laleBreakfast=false
 if(p.catDecision&&p.laleTrust===-1){
   p.laleBreakfast=p.catDecision===1
   p.laleTrust=p.laleBreakfast?1:0
   const news=p.laleBreakfast?'Lale İskele’de ilk kapıya senin için simit bıraktı. Öğleden önce al.':'Tekir gece kendi dönmüş. Lale İskele’de ilk kapıda.'
   p.journal[p.journal.length-1]='06.00 · '+news
   this.tell(news,true)
 }
 p.day++;p.delivery=-1;p.time=360;p.ended=p.shift=p.free=p.tea=false;p.pet=p.earned=p.event=0;p.base=p.xp.slice();p.searched.fill(false);this.go('PLAYING')
 }
 tick(dt:number){
   if(!Number.isFinite(dt)||dt<=0)return
   this.accumulator+=Math.min(dt,.05)
   while(this.accumulator+1e-10>=FIXED_DT){
     this.accumulator-=FIXED_DT
     const before=this.state
     this.step(FIXED_DT)
     if(this.state!==before){this.accumulator=0;break}
   }
 }
 private step(dt:number){
 this.noticeTime-=dt;this.glow=Math.max(0,this.glow-dt)
 if(this.state==='MINIGAME'){
 const m=this.mini;m.time+=dt
 if(m.time+1e-9>=(m.type?8:12)){
 const ok=m.type?m.hits>=3:m.hits>0
 if(m.type&&ok){this.p.bag[m.type]++;if(m.type===11&&this.p.bag[14])this.p.bag[14]--;this.xp(0,20)}
 if(!m.type){this.xp(1,m.hits*2);this.wear(11,10)}
 this.tell(m.type?(ok?items[m.type]+' onarıldı.':'Onarım tutmadı. Parçalar kullanıldı.'):m.hits+' doğru nota',ok)
 this.p.mini=newMini()
 this.go('PLAYING');this.advance(m.type?40:30);this.save()
 }
 return
 }
 if(this.state!=='PLAYING')return
 const p=this.p
 const load=Math.min(1,Math.max(0,this.weight/this.capacity-1))
 const manual=Number.isFinite(this.axis)?Math.max(-1,Math.min(1,this.axis)):0
 if(manual)this.stopWalking()
 if(this.approaching!==null){
   const w=this.street.walkers[this.approaching]
   if(!w||w.crossing||w.depth){
     this.stopWalking()
     this.tell('Yaya uzaklaştı. Başka birine yaklaşabilirsin.')
   }else if(Math.abs(w.x-p.x)<2){
     this.requestHelp(w.id)
     return
   }else this.walkingTo=w.x
 }
 const remaining=this.walkingTo===null?0:this.walkingTo-p.x
 const direction=manual||Math.sign(remaining)
 const fast=this.running&&p.stats[4]>12
 const footing=(1-this.traffic.wetness*(this.temp<=0?.16:.06))*(p.stats[3]<20 ? 0.82:1)*(p.sick ? 0.9:1)
 const topSpeed=(p.stats[4]<5?1.7:fast?7.3:4.6)*(1-.25*load)*footing
 const desired=this.walkingTo===null?topSpeed:Math.min(topSpeed,Math.abs(remaining)*12+.35)
 this.speed+=(direction*desired-this.speed)*(direction?.24:.43)
 const previous=p.x
 p.x=clamp(p.x+5+this.speed*dt,STREET_END+5)-5
 if(this.walkingTo!==null&&(Math.abs(remaining)<.04||remaining*(this.walkingTo-p.x)<=0)){
   p.x=this.walkingTo
   this.stopWalking()
 }
 if(p.x===previous && (p.x===-5||p.x===STREET_END))this.speed=0
 p.visited[this.zone]=true
 if(!p.discovered[this.district]){
   p.discovered[this.district]=true
   this.record('Yeni bir mahalle keşfettin.');this.stat(2,3)
 }
 if(Math.abs(p.x-previous)>2*dt){this.stat(4,-dt*(1+load)*(fast?2:1)*(this.level(2) ? 0.8:1)*(p.sick?1.5:1));this.xp(2,dt*.5)}
 else if(!p.sick)this.stat(4,dt*.25)
 this.advance(dt/60)
 this.traffic.step(dt,p.x,40,p.time,this.weather,this.sound,this.street.walkers,!this.exposed,this.temp<=0)
 this.syncService()
 this.street.update(dt,p.x,p.catDecision,this.weather,this.traffic.cars)
 this.autosave+=dt
 if(this.autosave>=10&&this.state==='PLAYING'){this.autosave=0;this.save()}
 }
 launch(type:number){
 if(![0,9,10,11,12].includes(type)||this.state==='MINIGAME'||this.p.ended)return
 this.p.mini=newMini(type);this.go('MINIGAME');this.save()}
 get cursor(){return (this.mini.time%(this.mini.type?1:1.2))/(this.mini.type?1:1.2)}
 get width(){return this.mini.type?(this.level(0)>=2 ? 0.22:.15):(this.level(1)>=2 ? 0.2:.14)}
 tap(){
 if(this.state!=='MINIGAME')return
 const m=this.mini,id=Math.floor(m.time/(m.type?1:1.2))
 if(m.last===id)return
 m.last=id
 if(Math.abs(this.cursor-.5)>this.width){m.combo=0;this.sound('miss');this.save();return}
 m.hits++;m.combo++;this.glow=.5;this.sound(m.type?'tap':'guitar')
 if(!m.type){const l=this.level(1),n=Math.floor((5+(l?2:0)+(l>=5?5:0)+m.combo)*(this.p.origin===1?1.5:1));this.money(n);this.stat(2,l>=3?2:1);this.tell('+₺'+n+'  ×'+m.combo,true)}
 this.save()
 }
 get atStop(){return this.p.catDecision===1&&this.p.laleTrust===-1}
 get breakfastReady(){return this.p.laleBreakfast&&this.p.time<720}
 get floristX(){return this.atStop?-4.6:1}
 get markerX(){
   if(this.floristHere)return this.floristX
   if(this.site==='door')return this.zone*12
   if(this.site==='bin'&&!this.p.searched[this.zone])return this.zone*12-3.4
   if(['fire','work','bench'].includes(this.site))return this.zone*12+2.6
   return null
 }
 get floristHere(){return this.zone===0 && (this.atStop?this.site==='stop':this.site==='door')}
 get catNote(){
   const trust=this.p.laleTrust
   if(trust>=0){
     const next=['Tekir gece kendi döndü. Lale’yle kayıp ilanlarını topla.',
       'Lale’ye çiçekleri sularken yardım et.','Lale tezgâhını sana emanet etmek istiyor.',
       'Lale’nin tezgâhına baktım. Artık mahallede beni tanıyorlar.'][trust]
     return 'İskele · İlk kapı · Güven '+trust+'/3. '+(this.breakfastReady?'Simitini 12.00’den önce al. ':'')+next
   }
   return ['Çiçekçi Lale, Tekir’i arıyor. İskele’de ilk kapıya git.',
     'Tekir’in yerini söyledim. Lale şimdi İskele’de ilk kapının solundaki durakta. Yarın sabah ilk kapıya uğra.',
     'Tekir’in yerini söylemedim. Lale İskele’de ilk kapıda bekliyor. Yarın yine uğra.'][this.p.catDecision]
 }
 get site(){
   if(this.atStop&&this.p.x< -3.6)return 'stop'
   if(isStop(this.zone)&&this.offset< -4.35)return 'bus'
   return Math.abs(this.offset)<1.55?'door':this.offset< -2.1?'bin':this.offset>2.1?['fire','bench','work'][this.zone%3]:''
 }
 companionActions():Action[]{
   const p=this.p,a:Action[]=[]
   if(p.bag[11])a.push(['Müzik yap',()=>{this.stat(4,this.level(1)>=4?-4:-10);this.launch(0)}])
   if(p.dog)a.push(['Dostunu sev',()=>{
     if(p.time>=p.pet){p.pet=p.time+90;this.stat(2,8);this.tell('♥ Dostun kuyruğunu salladı.',true);this.sound('guitar')}
     else this.tell('Dostun yanında güvende.')
     this.go('PLAYING')
   }])
   return a
 }
 nearby():Action[]{
 const p=this.p,a:Action[]=[]
 const open=(id:string)=>{this.panel=id;this.go('BUILDING_MODAL')}
 if(this.site==='stop')a.push(['Lale ile konuş',()=>open('cat')])
 if(this.site==='bus')a.push(['Otobüs seferleri',()=>open('bus')])
 if(this.site==='door')a.push([this.destination===this.building?'Teslim et':'Konuş',()=>open('door')])

 if(this.site==='bin'&&!p.searched[this.zone])a.push(['İNCELE',()=>{
 p.searched[this.zone]=true;const i=3+(this.zone+p.day)%4;p.bag[i]++;p.bag[5]++;p.bag[6]++;this.stat(1,-4);this.xp(2,3);this.tell('Elektronik hurda, ahşap ve '+items[i].toLocaleLowerCase('tr')+' buldun.');this.advance(12);this.save()}])
 if(this.site==='fire')a.push(['ISIN',()=>{p.wet.fill(0);this.stat(3,45);this.tell('Giysilerin kurudu.',true);this.advance(25,true);this.save()}])
 if(this.site==='bench')a.push(['DİNLEN',()=>open('bench')])
 if(this.site==='work')a.push(['TAMİR ET',()=>open('work')])
 if(!a.length)a.push(...this.companionActions())
 const revision=this.revision,zone=this.zone,site=this.site
 return a.map(([name,act]):Action=>[name,()=>{
   if(this.state!=='PLAYING'||revision!==this.revision||p!==this.p||zone!==this.zone||site!==this.site)return
   this.revision++;act()
 }])
 }
 choices():Action[]{
 const p=this.p,b=p.bag,s=p.stats,h=p.time/60,a:Action[]=[]
 const indoors=this.panel==='door'||this.panel==='delivery'
 const revision=this.revision
 const add=(name:string,mins:number,fn:()=>void,reason='')=>a.push([name+(mins?' · '+mins+' dk':''),()=>{
 if(reason || revision!==this.revision || p!==this.p || (this.state!=='BUILDING_MODAL'&&this.state!=='BAG'))return
 this.record(name)
 fn()
 if(this.state==='BUILDING_MODAL'||this.state==='BAG'){
   this.go('PLAYING')
   if(mins>0){this.advance(mins,indoors);this.save()}
 }
 },reason])
 const price=(n:number)=>p.cash<n?'Bakiye yetersiz':''
 if(this.state==='NIGHT_EVENT'){
 nights[p.card].slice(2).forEach((c,i)=>{
 if(typeof c==='string')return
 const [name,hope,heat,cash,docs]=c,dog=!p.card&&!i,food=b.findIndex((v,j)=>j<3&&v>0)
 const reason=dog&&food<0?'Yiyecek kalmadı':price(-cash)
 const plus=(n:number)=>n>0?'+'+n:String(n)
 a.push([name+'  ·  ♥ '+plus(hope)+'   ♨ '+plus(heat)+(cash?'   ₺ '+plus(cash):'')+(docs?'   ▤ +'+docs:'')+(dog?'   −1 öğün':''),()=>{
 if(reason||revision!==this.revision||this.state!=='NIGHT_EVENT'||p!==this.p||p.cash+cash<0||dog&&!b[food])return
 if(dog){b[food]--;p.dog=this.meta.dog=true}
 this.stat(2,hope);this.stat(3,heat);this.money(cash);p.docs=clamp(p.docs+docs);this.rest(false,name)
 },reason])
 });return a
 }
 if(this.panel==='cat'){
   if(!p.catDecision&&this.floristHere){
     for(const [i,label] of ['Tekir durağın altında. Gel, sana göstereyim.','Şimdilik yerini söylemeyeyim. Burada bekler misin?'].entries()){
       add(label,0,()=>{
         p.catDecision=i+1
         this.tell('✓ Deftere eklendi. '+this.catNote,true)
       })
     }
   }else if(this.floristHere&&p.laleTrust>=0){
     if(this.breakfastReady)add('Lale’nin simidini al · +1 simit',0,()=>{
       p.laleBreakfast=false;b[0]++;this.tell('Lale’nin bıraktığı simit çantanda.',true)
     })
     const task=(label:string,minutes:number,effort:number,message:string)=>add(label+' · −'+effort+' dayanıklılık',minutes,()=>{
       p.laleTrust++
       this.stat(4,-effort)
       if(p.laleTrust===3){this.money(45);p.rep++}
       this.tell(message,true)
     },p.time+minutes>1200?'Dükkân 20.00’de kapanıyor':s[4]<effort?'Dinlenmen gerek':'')
     if(p.laleTrust===0)task('İlanları topla · +1 güven',20,4,'Lale gülümsedi. “Şu saksılara da el atar mısın?”')
     if(p.laleTrust===1)task('Çiçekleri sula · +1 güven',15,3,'Lale artık tezgâhı sana emanet edebilir.')
     if(p.laleTrust===2)task('Tezgâha bak · +₺45, +1 itibar, +1 güven',45,10,'Lale ücretini verdi. Mahallede adın duyuluyor.')
   }
   return a
 }
 if(this.panel==='bench'){
 for(const n of [30,120,240])add('Dinlen',n,()=>this.stat(4,n/2+(this.level(2)>=2?10:0)))
 return a
 }
 if(this.panel==='work'){
 if(p.day>=2&&!p.windbreak){
   add('Kampa rüzgârlık yap · 1 ahşap + 1 bant · Kışın her gece +10 sıcaklık koruması',30,()=>{
     b[6]--;b[7]--;p.windbreak=true
     this.tell('Rüzgârlık hazır. Kampta kışın daha az üşüyeceksin.',true)
   },!b[6]||!b[7]?'Parça eksik':p.time>1290?'22.00’ye kadar yetişmez':'')
 }
 for(let i=9;i<=12;i++){
 const gear=i===11&&b[14],tape=this.level(0)<4&&!b[13],wire=!this.level(0)
 add(items[i]+' · Elektronik'+(gear?'':' + ahşap')+(tape?' + bant':'')+(wire?' + tel':''),0,()=>{
 b[5]--;if(!gear)b[6]--;if(tape)b[7]--;if(wire)b[8]--;this.launch(i)
 },!b[5]||!gear&&!b[6]||tape&&!b[7]||wire&&!b[8]?'Parça eksik':'')
 }return a
 }
 if(this.panel==='delivery'){
   if(p.delivery===-1){
     add('Paketi al · Bugün 22.00’ye kadar',5,()=>{
       p.delivery=this.building
       this.tell(this.deliveryRoute,true)
     },p.time>=1305?'Bugün artık çok geç':'')
   }else if(this.destination===this.building){
     const deliver=(reward:string,fn:()=>void)=>add(reward,10,()=>{
       this.bond(p.delivery,1);this.bond(this.building,1)
       p.delivery=-2
       p.rep++
       fn()
       this.tell('Paket teslim edildi. İtibarın 1 arttı.',true)
     },p.time>1310?'Teslim için 10 dakika gerekiyor':'')
     deliver('Yevmiye al · +₺65',()=>this.money(65))
     deliver('Evrak desteği iste · +15 evrak',()=>{p.docs=clamp(p.docs+15)})
     deliver('Erzak al · 2 çorba ve 1 ekmek',()=>{b[2]+=2;b[1]++})
   }
   return a
 }
 switch(this.building){
 case 0:{
 const t=this.shelter
 add('Gecele ve çorba iç',0,()=>this.rest(true,'Barınakta sıcak bir gece'),h<17||h>=21?'Giriş 17.00–21.00':p.dog&&!t.includes(0)?'Bu barınak hayvan kabul etmiyor':t.includes(2)&&s[1]<40?'Denetim için 40 hijyen gerekli':'')
 break}
 case 1:{
 const l=this.level(3)
 add('Ders çalış · +'+(l?15:12)+' evrak'+(p.origin===3?' × 0,75':''),l>=3?45:60,()=>{this.bond(1,1);this.xp(3,12);p.docs=clamp(p.docs+(l?15:12)*(p.origin===3 ? 0.75:1));this.stat(3,22);if(l===5)this.stat(2,5)},s[1]<35?'Önce klinikteki lavaboya uğrar mısın? En az 35 hijyen gerekiyor.':'');break}
 case 2:
 ;[8,12,18].forEach((base,i)=>{
 const cost=base-(p.relationships[2]>=3?2:0)
 add(items[i]+' · ₺'+cost,5,()=>{this.money(-cost);b[i]++},h>=20?'Satış 20.00’de biter':price(cost))})
 add('Tepsi taşı · +₺35, +1 itibar',50,()=>{this.bond(2,1);this.money(35);p.rep++;this.stat(4,-12);this.xp(2,8)},s[4]<12?'Dinlenmen gerek':h>=20?'Mesai bitti':'')
 add('Artan çorbayı al',5,()=>{b[2]++;p.free=true},p.free?'Bugünkü payını aldın':p.rep<2?'2 itibar gerekli':h<20||h>=21?'20.00–21.00 arasında':'');break
 case 3:{
 const value=[18,9,28,12].reduce((n,v,i)=>n+b[i+3]*v,0)
 add('Tüm hurdayı sat · ₺'+value,10,()=>{this.bond(3,1);b.fill(0,3,7);this.money(value)},value?'':'Hurda yok')
 add('1 hurda karşılığında bant ve tel al',5,()=>{b[b.findIndex((v,i)=>i>=3&&i<=6&&v>0)]--;b[7]++;b[8]++},value?'':'Hurda yok')
 for(let i=9;i<=12;i++)if(b[i]){
 const n=Math.max(1,Math.round((115+(i-9)*25+(this.level(0)>=3?25:0))*p.durability[i]/100))
 add(items[i]+' sat · ₺'+n,5,()=>{this.money(n);p.durability[i]=100;if(!--b[i]){if(i===9)p.umbrella=false;if(i===12)p.heat=false}})
 }break}
 case 4:
 add('Umumi lavaboda yıkan',20,()=>this.stat(1,70))
 add('Tedavi ol · ₺20',30,()=>{this.bond(4,1);this.money(-20);p.sick=false;this.stat(4,70);this.stat(3,45)},price(20));break
 case 5:{
 const l=this.level(3),discount=(p.origin===2?10:0)+(l>=2?5:0)
 const req=(d:number,y:number)=>s[1]<y||p.docs<d-discount?y+' hijyen ve '+(d-discount)+' evrak gerekli':''
 add('Düzenli işe başvur',25,()=>{p.job=true;this.stat(2,15)},p.job?'İşe alındın':req(75,60)||(!p.shift&&!p.rep?'Önce yevmiye al veya esnafa yardım et':''))
 const wage=(p.job?420:p.origin===3?225:180)+(l>=4?40:0)
 add((p.job?'Vardiya':'Yevmiye')+' · ₺'+wage,240,()=>{this.bond(5,1);this.money(wage);p.shift=true;p.rep++;this.stat(4,-30);this.xp(2,18)},p.shift?'Günde bir vardiya':h>=18?'Vardiya için geç oldu':s[4]<30?'30 dayanıklılık gerekli':req(25,45))
 if(!p.blanket)add('Destek battaniyesi al',10,()=>{p.blanket=true;p.worn[3]=true})
 break}
 case 6:
   if(!p.endless)for(const path of this.paths){
     add(path.action,0,()=>{
       if(!this.paths.some(route=>route.id===path.id&&route.ready)||p.endless||!this.money(-path.cost))return
       this.ending=path.id
       this.finish(true)
     },path.ready?'':path.progress)
   }
   break
 }
 if(this.panel==='door'&&this.weather&&p.time<1300){
   add('Saçağın altında bekle',20,()=>{
     this.stat(4,6)
     this.tell('Biraz soluklandın. Giysilerin kurumaya başladı.')
   })
 }
 return a
 }
 use(i:number,dog=false){
 const p=this.p,b=p.bag;if(!Number.isInteger(i)||i<0||i>=b.length||!b[i]||p.ended)return
 if(i<3){b[i]--;if(dog){p.dog=this.meta.dog=true;this.stat(2,8)}else{this.stat(0,-[25,40,48][i]);if(i===2)this.stat(3,22)}}
 if(i===9)p.umbrella=!p.umbrella
 if(i===10){this.stat(2,14);b[i]--;this.sound('guitar')}
 if(i===12)p.heat=!p.heat
 if(i===15&&!p.tea){p.tea=true;this.stat(3,25)}
 this.revision++;this.save()
 }
}
