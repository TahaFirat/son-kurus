import {StreetLife,Traffic,waitForBus,WALKER_COUNT,HELP_RANGE} from '../graphics/Traffic.js'
import {StreetEcosystem,type ActorCallbacks,type ActorInput} from './StreetActors.js'
import {Neighbourhood,encounters} from './Neighbourhood.js'
import {newFriends,validFriends,remember,nextVisit,visitStory,resolveVisit} from './Friends.js'
import {homeJourney} from './HomeJourney.js'
import {dailyEvent,dailyTask,settleDay,applyMorning,morningNews} from './Daily.js'
import {Activities,anchors,validLayout,shopBlocks,shopX,pierX} from './Activities.js'
import {PERKS,MAX_ACTIVE_PERKS,evaluatePerkUnlocks,sanitizePerkList,type PerkId} from './Perks.js'
import {furnishings} from '../data/GameContent.js'
import {buildings,businesses,cityMoods,dailyGigTemplates,events,healthLabels,housingTiers,items,jobTiers,MAX_RENTALS,nights,postures,RENTAL_COST,RENTAL_DAILY_INCOME,seasonNames,shiftEvents,tiers,wardrobes,weather as weatherNames,weekdays,type BeggingPosture,type CityMoodId,type DailyGig,type HealthState,type SeasonId} from '../data/GameContent.js'
import {read,write,runStatus,retryWrites,storageOK} from './SaveManager.js'
import {districts,DISTRICT_SIZE,BLOCK_COUNT,isStop,STREET_END} from '../data/StreetLayout.js'
export type State='MENU'|'ORIGIN_SELECT'|'PLAYING'|'BUILDING_MODAL'|'MINIGAME'|'NIGHT_EVENT'|'DAY_SUMMARY'|'GAME_OVER'|'VICTORY'|'PAUSED'|'BAG'|'SKILLS'|'CAREER'|'STORIES'|'SETTINGS'
export const clamp=(n:number,max=100)=>Math.min(max,Math.max(0,n))
export {districts,DISTRICT_SIZE,BLOCK_COUNT,isStop,STREET_END}
export const districtOf=(zone:number)=>Math.floor(zone/DISTRICT_SIZE)
export const FARE=6
export const block=(x:number)=>clamp(Math.round(x/12),BLOCK_COUNT-1)
export function place(i:number,seed:number){return (i*(seed%2?3:5)+seed)%7}
export function clock(t:number){const h=Math.floor(t/60),m=Math.floor(t%60);return (h<10?'0':'')+h+':'+(m<10?'0':'')+m}
export const FIXED_DT=1/60
export const districtAt=(x:number)=>districtOf(block(x))
export function streetCart(zone:number,minutes:number){
 if(zone<0||zone>=BLOCK_COUNT||![0,2].includes(zone%DISTRICT_SIZE)||minutes>=1260)return
 const morning=minutes<900
 return {food:morning?'Simit':'Kestane',drink:morning?'Çay':'Salep',price:morning?6:9,
   name:['Rıza','Seher','Yusuf','Ayten','Ali','Melek'][districtOf(zone)]}
}
const fronts=[0,1,0,-1,0,1]
const weights=[.12,.3,.4,.9,.15,.6,.8,.1,.1,.45,.5,2,3,1.5,2,.6,.5,.08,.15,.22,.25,.35,.15,2.2,1.4,0]
const newMini=(type=-1)=>({type,time:0,hits:0,last:-1,combo:0,target:0})
export type Ending='room'|'shop'|'kitchen'|'summit'
export interface FloatingPopup{id:number;text:string;positive:boolean;x:number;age:number}
function fresh(origin=0,seed=1){
 const bag=items.map(()=>0)
 bag[0]=2;bag[7]=bag[8]=1;bag[13]=+(origin===0);bag[14]=+(origin===1);bag[15]=+(origin===2);bag[19]=1
 return {version:3,firstNight:false,meals:0,endless:false,completed:false,mini:newMini(),catDecision:0,asked:Array<boolean>(WALKER_COUNT).fill(false),visited:Array<boolean>(BLOCK_COUNT).fill(false),spent:0,relationships:buildings.map(()=>0),relationshipBase:buildings.map(()=>0),
 laleTrust:-1,laleBreakfast:false,windbreak:false,broadcast:'',airDay:0,cartShifts:0,encounters:0,fileRound:0,donated:false,
 homeZone:-1,furniture:0,orders:0,orderDay:0,projects:0,
 promiseId:0,previousTask:0,goodwill:0,caughtToday:0,changeToday:0,
 friends:newFriends(),lastVisit:0,
 layout:anchors.slice(),depths:anchors.map(()=>0),duties:[0,0,0],sales:[0,0,0],fish:[0,0,0],
 bank:0,stash:0,housing:0,wardrobe:0,businesses:businesses.map(()=>0),rentals:0,begging:false,posture:'sit' as BeggingPosture,zabitaHeat:0,rentDebt:0,
 streetSleep:false,cardboardCover:false,
 health:'healthy' as HealthState,healthTimer:0,cardboardWet:0,gearCond:[100,100,100,100],bakeryDebt:0,debtDays:0,staff:businesses.map(()=>0),dailyBizReport:'',
 warmBuff:0,restedBuff:0,forecastNote:'',
 jobTier:0,crime:0,dogHunger:20,dogBond:0,dogScavengeDay:0,gigsDone:0,traysToday:0,promotedDay:0,perks:[] as PerkId[],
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
   count(p.bank)&&count(p.stash)&&[0,1,2,3,4].includes(p.housing)&&[0,1,2].includes(p.wardrobe)&&
   count(p.furniture)&&p.furniture<2**furnishings.length&&count(p.orders)&&count(p.orderDay)&&p.orderDay<=p.day&&count(p.projects)&&
   validLayout(p.layout)&&p.depths.length===6&&p.depths.every((d,i)=>Number.isInteger(d)&&d>=-8&&d<=(i===5?4:9))&&
   p.sales.length===3&&p.sales.every(n=>count(n)&&n<=6)&&p.duties.length===3&&p.duties.every(n=>count(n)&&n<=2)&&
   p.fish.length===3&&p.fish.every(count)&&
   validFriends(p.friends,p.day)&&count(p.lastVisit)&&p.lastVisit<=p.day&&
   count(p.promiseId)&&p.promiseId<=10&&count(Math.abs(p.previousTask))&&Math.abs(p.previousTask)<=10&&
   count(p.goodwill)&&p.goodwill<p.day&&count(p.caughtToday)&&count(p.changeToday)&&
   (p.homeZone===-1?p.housing!==4&&!p.furniture&&!p.orders&&!p.orderDay&&!p.projects:
     count(p.homeZone)&&p.homeZone<BLOCK_COUNT&&(p.housing===4||p.housing===3)&&place(p.homeZone,p.seed)===6)&&
   Array.isArray(p.businesses)&&p.businesses.length===businesses.length&&p.businesses.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=3)&&
   count(p.rentals)&&p.rentals<=MAX_RENTALS&&['sit','sign','tissue','water'].includes(p.posture)&&
   percent(p.zabitaHeat)&&count(p.rentDebt)&&
   ['healthy','cold','flu','poisoned','hypothermia'].includes(p.health)&&
   Number.isFinite(p.healthTimer)&&p.healthTimer>=0&&percent(p.cardboardWet)&&
   Array.isArray(p.gearCond)&&p.gearCond.length===4&&p.gearCond.every(percent)&&
   count(p.bakeryDebt)&&count(p.debtDays)&&
   Array.isArray(p.staff)&&p.staff.length===businesses.length&&p.staff.every(n=>n===0||n===1)&&
   typeof p.dailyBizReport==='string'&&
   Number.isFinite(p.warmBuff)&&p.warmBuff>=0&&p.warmBuff<=180&&
   Number.isFinite(p.restedBuff)&&p.restedBuff>=0&&p.restedBuff<=360&&
   typeof p.forecastNote==='string'&&
   (p.jobTier===undefined||(Number.isInteger(p.jobTier)&&p.jobTier>=0&&p.jobTier<=4))&&
   (p.crime===undefined||percent(p.crime))&&
   (p.dogHunger===undefined||percent(p.dogHunger))&&
   (p.dogBond===undefined||(Number.isInteger(p.dogBond)&&p.dogBond>=0&&p.dogBond<=5))&&
   (p.dogScavengeDay===undefined||count(p.dogScavengeDay))&&
   (p.gigsDone===undefined||count(p.gigsDone))&&
   (p.traysToday===undefined||count(p.traysToday))&&
   (p.promotedDay===undefined||count(p.promotedDay))&&
   (p.perks===undefined||(Array.isArray(p.perks)&&p.perks.length<=MAX_ACTIVE_PERKS))&&
   count(p.day)&&p.day>0&&p.x>=-5&&p.x<=STREET_END&&p.time>=360&&(p.ended?p.time===1380:p.time<=1320)&&
   count(p.event)&&p.event<=4&&count(p.card)&&p.card<nights.length&&percent(p.docs)&&
   [p.cash,p.earned,p.spent,p.rep,...p.bag].every(count)&&
   [p.stats,p.wet,p.xp,p.base,p.relationships,p.relationshipBase,p.durability].every(a=>a.every(percent))&&
   count(p.fileRound)&&p.fileRound<=3&&count(p.encounters)&&p.encounters<2**encounters.length&&count(p.cartShifts)&&p.cartShifts<2**districts.length&&
   /^[AB]{0,3}$/.test(p.broadcast)&&count(p.airDay)&&
   (p.broadcast.length<2?p.airDay===0:p.airDay>=2&&p.airDay<=p.day+(p.broadcast.length===2?1:0))&&
   Number.isInteger(p.target)&&p.target>=-1&&p.target<BLOCK_COUNT
}
export type Action=[string,()=>void,string?]
export class GameEngine{
 state:State='MENU'
 p=fresh()
 meta=read('meta',{best:0,wins:0,shop:0,kitchen:0,summit:0,totalEarned:0,daysSurvived:0,bestWorth:0,fishCaught:0,mealsShared:0,shiftsWorked:0,stories:nights.map(()=>false),dog:false,quality:2,mute:false,music:true,perks:[] as PerkId[],loadout:[] as PerkId[]})
 saved=read('run',fresh(0,0))
 unreadable=runStatus!=='missing'&&!validRun(this.saved)
 floatingPopups:FloatingPopup[]=[]
 private popupSeq=1
 private begCooldown=new Map<number,number>()
 private lastTier=0
 begCallCooldown=0
 private begStreak=0
 get beggingStreak(){return this.begStreak}
 shopReceipt=''
 private shiftEventIndex=-1
 miniFeedback:''|'hit'|'miss'=''
 miniFeedbackSeq=0
 get shiftEvent(){return this.panel==='shiftEvent'&&this.shiftEventIndex>=0?shiftEvents[this.shiftEventIndex]:undefined}
 resolveShiftEvent(choiceIdx:0|1){
   const ev=this.shiftEvent,p=this.p
   if(!ev||this.state!=='BUILDING_MODAL')return false
   const opt=ev.options[choiceIdx]
   if(!opt)return false
   if(opt.cash&&opt.cash<0&&p.cash<-opt.cash){this.tell('Bakiye yetersiz.');return false}
   if(opt.cash)this.money(opt.cash)
   if(opt.rep)p.rep+=opt.rep
   if(opt.hope)this.stat(2,opt.hope)
   if(opt.stamina)this.stat(4,opt.stamina)
   if(opt.docs)p.docs=clamp(p.docs+opt.docs)
   if(opt.crime)this.addCrime(opt.crime)
   if(opt.xpSlot!==undefined&&opt.xp)this.xp(opt.xpSlot,opt.xp)
   if(opt.bagItem!==undefined&&opt.bagQty){
     p.bag[opt.bagItem]+=opt.bagQty
     if(opt.bagItem===16&&opt.bagQty===3)p.bag[17]+=3
   }
   this.record('Vardiya olayı · '+ev.title+' · '+opt.label)
   this.tell(ev.title+': '+opt.label+' ('+opt.detail+')',!opt.crime)
   this.shiftEventIndex=-1
   this.panel='door'
   this.checkTierUp();this.checkPerks()
   this.go('PLAYING')
   this.save()
   return true
 }
 get begOpportunity(){
   const p=this.p
   if(!p.begging||this.begCallCooldown>0)return false
   return this.street.walkers.some(w=>!w.crossing&&!w.depth&&!this.begCooldown.has(w.id)&&Math.abs(w.x-p.x)<=4.2)
 }
 private promiseCelebratedDay=0
 private checkDailyCelebration(){
   const p=this.p
   if(!p.promiseId||this.promiseCelebratedDay===p.day||this.p.ended)return
   const task=dailyTask(this)
   if(task?.done){
     this.promiseCelebratedDay=p.day
     this.stat(2,4)
     this.sound('win')
     this.pushPopup('✓ Günün sözü tamam! +4 umut',true)
     this.tell('✓ Bugünkü sözün tamamlandı ('+task.name+')! +4 umut · Yarın sabah ödülün seni bekliyor.',true)
     this.revision++
   }
 }
 /** Roguelite Ayrıcalık (Perk) Sistemi — CHANGE tarzı kalıcı açılış + 4 aktif slot */
 hasPerk(id:PerkId){return Array.isArray(this.p.perks)&&this.p.perks.includes(id)}
 get unlockedPerks():PerkId[]{return sanitizePerkList(this.meta.perks)}
 get activeLoadout():PerkId[]{
   const unlocked=this.unlockedPerks
   return sanitizePerkList(this.meta.loadout,MAX_ACTIVE_PERKS).filter(id=>unlocked.includes(id))
 }
 toggleLoadoutPerk(id:PerkId){
   const unlocked=this.unlockedPerks
   if(!unlocked.includes(id))return false
   const next=this.activeLoadout.slice()
   const idx=next.indexOf(id)
   if(idx>=0)next.splice(idx,1)
   else{
     if(next.length>=MAX_ACTIVE_PERKS)return false
     next.push(id)
   }
   this.meta.loadout=next
   write('meta',this.meta)
   this.revision++
   return true
 }
 toggleRunPerk(id:PerkId){
   if(!this.unlockedPerks.includes(id))return false
   if(!Array.isArray(this.p.perks))this.p.perks=[]
   const idx=this.p.perks.indexOf(id)
   if(idx>=0)this.p.perks.splice(idx,1)
   else{
     if(this.p.perks.length>=MAX_ACTIVE_PERKS)return false
     this.p.perks.push(id)
   }
   this.toggleLoadoutPerk(id)
   this.save()
   return true
 }
 checkPerks(){
   if(!this.p.seed||this.p.firstNight)return []
   const newly=evaluatePerkUnlocks(this)
   if(newly.length){
     write('meta',this.meta)
     for(const perk of newly){
       this.sound('win')
       this.pushPopup('★ Ayrıcalık: '+perk.name,true)
       this.record('Yeni ayrıcalık açıldı: '+perk.name+' ('+perk.effect+')')
       this.tell('★ Yeni Ayrıcalık Açıldı: '+perk.name+'! Yetenekler’den kuşanabilirsin.',true)
     }
     this.revision++
   }
   return newly
 }
 /** Barınak İkametgâhı: Barınak güveni 3+ olunca öncelikli yatak & evrak indirimi */
 get hasResidency(){return this.p.relationships[0]>=3}
 /** 4 kademeli iş merdiveni (0: Gündelikçi .. 4: Semt Yöneticisi) */
 get currentJobTier(){return Math.max(this.p.jobTier??0,this.p.job?2:0)}
 get busFare(){return this.hasPerk('istanbul_gezgin')?3:FARE}
 /** Sicil puanı ekleme (temiz_sicil ayrıcalığı yarıya indirir) */
 addCrime(amount:number){
   if(amount<=0)return
   const delta=this.hasPerk('temiz_sicil')?Math.max(1,Math.round(amount*0.5)):amount
   this.p.crime=clamp((this.p.crime??0)+delta)
 }
 /** Günlük Mahalle İlan Panosu (her gün 3 deterministik iş fırsatı, günde max 2 ilan) */
 get todayGigs():(DailyGig&{slot:number,done:boolean})[]{
   const p=this.p,total=dailyGigTemplates.length
   const picked:number[]=[]
   for(let slot=0;slot<3;slot++){
     let idx=(p.seed*13+p.day*7+slot*3)%total
     while(picked.includes(idx))idx=(idx+1)%total
     picked.push(idx)
   }
   const mask=p.gigsDone??0
   return picked.map((idx,slot)=>({...dailyGigTemplates[idx],slot,done:!!(mask&(1<<slot))}))
 }
 get gigsRemaining(){
   const mask=this.p.gigsDone??0
   const count=((mask&1)?1:0)+((mask&2)?1:0)+((mask&4)?1:0)
   return Math.max(0,2-count)
 }
 doGig(slot:number){
   const gig=this.todayGigs[slot],p=this.p
   if(!gig||gig.done||this.gigsRemaining<=0||p.ended||p.time+gig.minutes>=1320)return false
   if(p.stats[4]<gig.stamina||p.stats[1]<gig.reqHygiene||p.docs<gig.reqDocs)return false
   p.gigsDone=(p.gigsDone??0)|(1<<slot)
   const nightBonus=this.hasPerk('gece_kusu')&&p.time>=1140?18:0
   const cleanBonus=this.cityMood==='inspection'&&(p.crime??0)===0?25:0
   const pay=gig.pay+nightBonus+cleanBonus
   this.money(pay)
   this.stat(4,-gig.stamina)
   if(gig.hygieneCost)this.stat(1,-gig.hygieneCost)
   if(gig.repGain)p.rep+=gig.repGain
   if(gig.docsGain)p.docs=clamp(p.docs+gig.docsGain)
   this.xp(gig.xpSlot,10)
   this.bond(5,1)
   this.record('İlan · '+gig.title+' · +₺'+pay)
   this.pushPopup('İlan +₺'+pay,true)
   this.tell(gig.title+' tamamlandı! +₺'+pay+(gig.repGain?' · +1 itibar':'')+(gig.docsGain?' · +'+gig.docsGain+' evrak':''),true)
   this.advance(gig.minutes,false)
   if(this.state==='BUILDING_MODAL')this.go('PLAYING')
   this.checkTierUp();this.checkPerks()
   this.revision++;this.save()
   return true
 }
 /** Kademeli iş başvurusu / terfi (1: Çırak .. 4: Semt Yöneticisi) — günde en fazla 1 terfi & gerçek iş deneyimi */
 applyJobTier(targetTier:1|2|3|4){
   const p=this.p,spec=jobTiers[targetTier]
   if(!spec||this.currentJobTier>=targetTier)return false
   if(p.health==='flu'||p.health==='hypothermia')return false
   if(targetTier>=3&&(p.promotedDay??0)===p.day)return false
   const shifts=this.meta.shiftsWorked??0
   if(targetTier===3&&shifts<2)return false
   if(targetTier===4&&(shifts<4||p.housing<2))return false
   const needDocs=Math.max(0,spec.reqDocs-this.jobDiscount)
   if(p.docs<needDocs||p.stats[1]<spec.reqHygiene||p.rep<spec.reqRep||p.wardrobe<spec.reqWardrobe||(p.crime??0)>spec.maxCrime)return false
   p.jobTier=targetTier
   p.promotedDay=p.day
   if(targetTier>=2)p.job=true
   if((p.crime??0)===0)p.rep++
   this.stat(2,10+targetTier*3)
   this.sound('win')
   this.record('Yeni iş kademesi: '+spec.name+' (₺'+spec.wage+'/vardiya)')
   this.tell('Tebrikler! '+spec.name+' olarak işe başladın (₺'+spec.wage+'/vardiya).',true)
   this.checkTierUp();this.checkPerks()
   this.revision++;this.save()
   return true
 }
 /** Kamu Hizmeti ile Adli Sicil / Zabıta Kaydını temizleme */
 clearCrime(){
   const p=this.p
   if((p.crime??0)<=0||p.ended||p.time+40>=1320||p.stats[4]<8)return false
   p.crime=Math.max(0,(p.crime??0)-35)
   this.stat(4,-8)
   const clean=p.crime===0
   if(clean)p.rep++
   this.sound('coin')
   this.record('Kamu hizmeti · Sicil %'+p.crime)
   this.tell(clean?'Sicilin tamamen temizlendi! (+1 itibar)':'Kamu hizmeti yaptın; sicil %'+p.crime+' seviyesine indi.',true)
   this.advance(40,false)
   if(this.state==='BUILDING_MODAL')this.go('PLAYING')
   this.checkPerks()
   this.revision++;this.save()
   return true
 }
 pushPopup(text:string,positive=true,x=this.p.x){
   this.floatingPopups.push({id:this.popupSeq++,text,positive,x,age:0})
   if(this.floatingPopups.length>8)this.floatingPopups.shift()
 }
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
 exportSave(){
   const run=this.canContinue?this.saved:this.p.seed?this.p:null
   return JSON.stringify({version:1,exportedAt:new Date().toISOString(),run,meta:this.meta},null,2)
 }
 importSave(text:string):{ok:boolean;message:string}{
   if(typeof text!=='string'||!text.trim()||text.length>262144)return {ok:false,message:'Geçersiz veya çok büyük yedek dosyası.'}
   let data:Record<string,unknown>
   try{ data=JSON.parse(text) }catch{ return {ok:false,message:'JSON dosyası okunamadı.'} }
   if(!data||typeof data!=='object'||Array.isArray(data))return {ok:false,message:'Yedek biçimi geçersiz.'}
   const rawRun=data.run
   if(rawRun!==null&&rawRun!==undefined){
     if(typeof rawRun!=='object'||Array.isArray(rawRun))return {ok:false,message:'Oyun kaydı geçersiz.'}
     const merged={...fresh(0,0),...(rawRun as Record<string,unknown>)} as ReturnType<typeof fresh>
     if(!validRun(merged))return {ok:false,message:'Kayıt bütünlük doğrulamasından geçemedi.'}
     write('run',merged)
     this.saved=structuredClone(merged)
     this.unreadable=false
   }
   const rawMeta=data.meta as Record<string,unknown>|undefined
   if(rawMeta&&typeof rawMeta==='object'&&!Array.isArray(rawMeta)){
     for(const k of ['best','wins','shop','kitchen','summit','totalEarned','daysSurvived','bestWorth','fishCaught','mealsShared','shiftsWorked'] as const){
       const v=rawMeta[k]
       if(typeof v==='number'&&Number.isSafeInteger(v)&&v>=0)this.meta[k]=Math.max(this.meta[k]??0,v)
     }
     if(typeof rawMeta.dog==='boolean'&&rawMeta.dog)this.meta.dog=true
     const rawStories=rawMeta.stories
     if(Array.isArray(rawStories)&&rawStories.length===nights.length){
       this.meta.stories=this.meta.stories.map((seen,i)=>seen||rawStories[i]===true)
     }
     if(Array.isArray(rawMeta.perks)){
       this.meta.perks=sanitizePerkList([...(this.meta.perks??[]),...rawMeta.perks])
     }
     if(Array.isArray(rawMeta.loadout)){
       this.meta.loadout=sanitizePerkList(rawMeta.loadout,MAX_ACTIVE_PERKS)
     }
     write('meta',this.meta)
   }
   this.revision++
   return {ok:true,message:this.canContinue?'Yedek başarıyla yüklendi (Gün '+this.saved.day+').':'Kalıcı kazanımlar yüklendi.'}
 }
 // Oyun yalnızca saf HD piksel art görünümüyle çalışır.
 readonly pixel=true
 zoom=Math.max(0,Math.min(2,Math.round(read('streetZoom',1))))
 walkingTo:number|null=null
 private approaching:number|null=null
 helperId=-1
 aidReply=''
 get visitor(){
   const visit=this.neighbourhood.visit
   if(!visit||this.p.lastVisit===this.p.day||this.p.ended||this.p.time>=1320)return
   const w=this.street.walkers[visit.id]
   if(!w.crossing&&!w.depth&&Math.abs(w.x-this.p.x)<=HELP_RANGE)return w
 }
 get reunion(){
   const visit=this.neighbourhood.visit
   if(visit&&this.visitor&&this.panel==='reunion'&&this.state==='BUILDING_MODAL'&&visit.id===this.helperId)
     return visitStory(this,visit.source)
 }
 answerVisit(pass=false){
   const visit=this.neighbourhood.visit,story=this.reunion,w=this.visitor
   if(!visit||!story||!w||pass&&story.relay||nextVisit(this)?.source!==visit.source)return false
   resolveVisit(this,visit.source,visit.id,pass)
   this.neighbourhood.visit=undefined
   w.holdUntil=this.street.time+1.5;w.socialAfter=w.holdUntil+6
   const receipt=this.helperName+' · '+(pass?'Payını bir başkasına bıraktın.':story.benefit)
   this.record(receipt);this.tell(receipt,true)
   this.ecosystem.pushBubble(w.x,pass?'Ona senin adını söyleyeceğim.':'İyi ki varsın!','warm',3)
   this.checkTierUp();this.checkPerks();this.go('PLAYING')
   return true
 }
 get helper(){
   return this.visitor??this.street.closest(this.p.x,this.p.asked,HELP_RANGE)
 }
 walkerName(id:number){
   const names=['Sevgi','Mert','Aslı','Ferhat','Emine','Esra','Hasan','Yusuf','Gül','Elif','Eren','Can',
     'Orhan','İpek','Pınar','Ozan','Ece','Zeki','Sevim','Bora','Emre','Melek','Derya','Nuri',
     'Aylin','Erdem','Yasemin','Onur','Ömer','Yeşim','Uğur','Deniz','Murat','İrem','Selin','Kemal']
   return names[id]
 }
 get helperName(){return this.walkerName(this.helperId)}
 get encounter(){
   const e=this.neighbourhood.incident
   if(!e||e.end<=this.street.time||Math.abs(e.actor.x-this.p.x)>7||this.p.time>=1310)return
   return {...encounters[e.index],...e}
 }
 encounterActions():Action[]{
   const e=this.encounter,p=this.p
   if(!e||this.panel!=='encounter'||this.state!=='BUILDING_MODAL')return []
   const cost=e.item<0?'₺6':items[e.item]
   const missing=e.item<0?p.cash<6:!p.bag[e.item]
   const choose=(choice:number)=>()=>{
     if(this.state!=='BUILDING_MODAL'||this.panel!=='encounter'||this.encounter?.actor!==e.actor||
       this.neighbourhood.incident?.end!==e.end||choice===1&&(e.item<0?p.cash<6:!p.bag[e.item]))return
     const help=choice!==2,extra=choice===1
     if(extra){
       if(e.item<0)this.money(-6)
       else p.bag[e.item]--
     }
     p.encounters|=1<<e.index
     const friendKind=e.index<5?e.index+1:e.index+4
     remember(this,e.actor.id,friendKind,help?(extra?2:1):-1)
     if(help){p.rep+=extra?2:1;this.stat(2,(extra?6:3)+(this.hasPerk('mahalle_sevgisi')?2:0))}
     this.neighbourhood.finish(this,help?e.reply:'Ben hallederim.')
     const result=help?(extra?e.extra:e.help)+' · +'+(extra?2:1)+' itibar':'Yoluna devam ettin.'
     this.record(e.title+' · '+result)
     this.tell(result,help)
     this.go('PLAYING')
     if(help){this.advance(extra?2:e.minutes);this.save()}
   }
   return [[e.help+' · '+e.minutes+' dk · +1 itibar, +3 umut',choose(0)],
     [e.extra+' · '+cost+' · 2 dk · +2 itibar, +6 umut',choose(1),missing?cost+' gerekli':''],
     ['Yoluma devam et',choose(2)]]
 }
 requestHelp(id?:number){
   if(this.state!=='PLAYING'||this.p.ended||this.p.time>=1320)return
   const e=this.encounter
   if(id===undefined&&this.visitor)id=this.visitor.id
   if(e&&(id===undefined||id===e.actor.id))id=e.actor.id
   const person=id===undefined?this.street.closest(this.p.x,this.p.asked):this.street.walkers[id]
   if(!person||person.crossing||person.depth){this.tell('Şu an konuşabileceğin biri yok. Daha sonra tekrar dene.');return}
   if(Math.abs(person.x-this.p.x)>HELP_RANGE){
     this.walkTo(person.x)
     this.approaching=person.id
     return
   }
   this.helperId=person.id
   if(this.visitor===person){this.panel='reunion';this.go('BUILDING_MODAL');return}
   if(e&&e.actor===person){this.panel='encounter';this.go('BUILDING_MODAL');return}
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
   remember(this,w.id,item+6,1)
   p.meals++
   this.meta.mealsShared=(this.meta.mealsShared??0)+1
   this.stat(2,3+(this.hasPerk('comert_kalp')?4:0))
   this.sound('tap')
   this.checkPerks()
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
   const chance=(kind==='food'?64:43)+(this.weather?5:0)+Math.min(10,p.rep)-(busy?17:0)+p.friends[w.id].trust*8+(this.hasPerk('mahalle_sevgisi')?18:0)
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
 guided=false
 get journey(){return homeJourney(this)}
 acceptDaily(id:number){
   if(this.state!=='BUILDING_MODAL'||this.panel!=='daily'||this.p.firstNight||this.p.promiseId||
      !dailyEvent(this).ids.includes(id)||this.p.ended)return false
   this.p.promiseId=id
   this.sound('mail')
   this.record('Bugünkü sözüm · '+dailyTask(this)!.name)
   this.go('PLAYING')
   return true
 }
 get reelRadius(){return this.p.previousTask===1?.23:.16}
 fileReceipt=''
 get fileTask(){
   const p=this.p
   if(this.state!=='BUILDING_MODAL'||this.panel!=='files'||this.site!=='door'||this.building!==1||
      p.fileRound>=3||p.stats[1]<35||p.docs>=100||p.time+12>=1320)return
   const seed=(p.seed*113+p.day*67+p.fileRound*149)%900
   const district=districts[seed%6],serial=100+seed
   const code=district+' · '+serial
   const options=[code,districts[(seed+1)%6]+' · '+serial,district+' · '+(serial+(serial%10===9?-1:1))]
   const offset=Math.floor(seed/7)%3
   return {code,round:p.fileRound,options:options.map((_,i)=>options[(i+offset)%3])}
 }
 stampFile(round:number,index:number){
   const task=this.fileTask,p=this.p
   if(!task||round!==task.round||!Number.isInteger(index)||!task.options[index])return
   const correct=task.options[index]===task.code
   const before=p.docs
   p.fileRound++
   p.docs=clamp(p.docs+(correct?10:3)*(p.origin===3?.75:1)*(this.hasPerk('azimli_ogrenci')?1.25:1))
   const gained=p.docs-before
   this.xp(3,correct?6:2)
   if(correct)this.bond(1,1)
   this.stat(3,6)
   this.advance(12,true)
   if(this.state!=='BUILDING_MODAL')return
   this.fileReceipt=(correct?'Onaylandı':'Düzeltildi')+' · +'+gained.toLocaleString('tr-TR')+' evrak'
   this.record(this.fileReceipt)
   this.sound(correct?'coin':'miss')
   if(!this.fileTask){
     this.tell(this.fileReceipt+' · Toplam '+Math.floor(p.docs)+'/100',true)
     this.go('PLAYING')
   }else{this.revision++;this.save()}
 }
 get jobDiscount(){return (this.p.origin===2?10:0)+(this.level(3)>=2?5:0)+(this.p.wardrobe>=1?5:0)+(this.hasResidency?10:0)+(this.hasPerk('ikamet_guvencesi')?8:0)}
 get districtEconomy(){
   return [
     {note:'Vapur iskelesi · Canlı sokak satışı',foodDelta:0,scrapMult:1,shiftBonus:0,begBonus:0.06},
     {note:'Kalabalık çarşı · Yüksek yaya trafiği',foodDelta:0,scrapMult:1,shiftBonus:0,begBonus:0.08},
     {note:'Ticaret merkezi · İş Ofisi +₺25 vardiya primi',foodDelta:0,scrapMult:1,shiftBonus:25,begBonus:0.04},
     {note:'Sanayi bölgesi · Depoda hurda +%15 değerli',foodDelta:0,scrapMult:1.15,shiftBonus:15,begBonus:0},
     {note:'Mahalle içi · Fırın erzakları −₺1 ucuz',foodDelta:-1,scrapMult:1,shiftBonus:0,begBonus:0},
     {note:'Çevre semti · Fırın erzakları −₺2, depoda +%5 hurda',foodDelta:-2,scrapMult:1.05,shiftBonus:0,begBonus:-0.02}
   ][this.district]
 }
 get wage(){
   const p=this.p,tier=this.currentJobTier
   const base=tier===0?(p.origin===3?225:180):jobTiers[tier].wage
   const moodBonus=this.cityMood==='inspection'&&(p.crime??0)===0?25:0
   const weekendBonus=p.day>=6&&this.isWeekend?25:0
   return Math.round((base+(this.level(3)>=4?40:0))*(p.wardrobe===2?1.15:1))+(p.previousTask===4?80:0)+this.districtEconomy.shiftBonus+moodBonus+weekendBonus
 }
 followJourney(){
   if(this.p.endless||this.state!=='PLAYING'&&!(this.state==='BUILDING_MODAL'&&this.panel==='journey'))return
   const goal=this.journey
   if(this.hasHome){this.returnHome();return}
   this.p.streetSleep=this.p.begging=false
   if(goal.here){this.panel='door';this.go('BUILDING_MODAL');return}
   this.go('PLAYING')
   this.walkTo(goal.zone*12)
   this.guided=true
 }
 walkTo(x:number){
   if(this.state!=='PLAYING'||!Number.isFinite(x))return
   this.destinationVenue=null
   this.walkingHome=false
   this.guided=false
   this.approaching=null
   this.walkingTo=Math.max(-5,Math.min(STREET_END,x))
 }
 stopWalking(){
   this.destinationVenue=null
   this.walkingHome=false
   this.guided=false
   this.approaching=null
   if(this.walkingTo!==null)this.speed=0
   this.walkingTo=null
 }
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
 get capacity(){return 12+this.level(2)*2+(this.p.bag[25]>0?20:0)}
 get isLitSpot(){return Math.abs(this.offset)<3.6||this.offset>4.2||this.nearLitFire}
 get hungerTier(){const h=this.p.stats[0];return h>=90?3:h>=70?2:h>=40?1:0}
 get rushHour(){const t=this.p.time;return (t>=450&&t<=570)||(t>=1050&&t<=1170)}
 get appearance(){
   const p=this.p
   const wetPen=Math.max(...p.wet)>60?15:Math.max(...p.wet)>35?6:0
   const healthPen=p.health==='healthy'?0:p.health==='cold'?8:22
   const wardBonus=p.wardrobe===2?28:p.wardrobe===1?15:0
   const shoePen=p.gearCond[1]<35?8:0
   return Math.round(clamp(p.stats[1]*0.72+wardBonus-wetPen-healthPen-shoePen))
 }
 get scrapPrices(){
   const base=[18,9,28,12]
   const h=(k:number)=>((this.p.seed*17+this.p.day*31+k*13)%9)
   const mults=base.map((_,k)=>{const v=h(k);return v<=1?0.8:v>=7?1.35:1})
   const areaMult=this.districtEconomy.scrapMult*(this.hasPerk('hurda_sarrafi')?1.2:1)*(this.cityMood==='inflation'?1.2:1)
   const prices=base.map((b,k)=>Math.max(4,Math.round(b*mults[k]*areaMult)))
   const trends=mults.map(m=>m>1?1:m<1?-1:0)
   return {prices,trends}
 }
 get shelterFull(){
   const p=this.p
   if(p.firstNight||p.rep>=3||p.relationships[0]>=2||p.time<1170||this.hasPerk('barinak_mudavimi'))return false
   if(this.temp>2&&this.winter<2)return false
   return (p.seed+p.day*11)%3===0
 }
 setHealth(next:HealthState){
   this.p.health=next
   this.p.sick=next!=='healthy'
   this.p.healthTimer=0
 }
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
 neighbourhood=new Neighbourhood()
 traffic=new Traffic()
 ecosystem=new StreetEcosystem()
 rummageTimer=0
 rummageDuration=1.25
 private heldActionAxis=0
 get binPosition(){return this.zone*12-(isStop(this.zone)?69:this.zone%5===2?56:47)/14}
 private beginStreetAction(){
   this.stopWalking()
   this.speed=0
   this.heldActionAxis=Math.sign(this.axis)
   this.rummageTimer=this.warmTimer=0
 }
 warmTimer=0
 private syncService(){
   const stop=this.district*DISTRICT_SIZE+(this.zone%DISTRICT_SIZE>=2?3:0)
   this.traffic.service(this.p.time,stop*12-3.9)
 }
 get busWait(){return waitForBus(this.p.time)}
 travelTime(zone:number){return this.busWait+4+Math.abs(this.zone-zone)*2}
 ride(zone:number){
   const p=this.p
   if(this.state!=='PAUSED'||!isStop(this.zone)||!isStop(zone)||this.zone===zone)return false
   const minutes=this.travelTime(zone)
   if(p.ended||p.time+minutes>1320||!this.money(-this.busFare))return false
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
 get transmission(){
   const p=this.p,path=p.broadcast
   if(p.firstNight)return
   const bread=path.startsWith('A')
   const station=path.length===0?1:path.length===1?(bread?2:3):0
   let zone=-1
   for(let i=0;i<BLOCK_COUNT;i++){
     if(place(i,p.seed)===station&&(zone<0||Math.abs(i*12-p.x)<Math.abs(zone*12-p.x)))zone=i
   }
   const here=this.site==='door'&&this.building===station
   const complete=path.length===3
   const waiting=p.day<p.airDay
   const title=['Boş bir kaset',bread?'Ekmek sırası':'Kırık anten','İlk yayın',path[2]==='A'?'Sabah sofrası':'Vardiya hattı'][path.length]
   const story=[
     'Kütüphaneci Nevin eski bir teybi masaya bırakıyor. “Vapur düdüğünden sonra on dakikamız var. Mahalle radyosunda ilk kimin sesini duyalım?”',
     bread?'Fırında İlyas, askıdaki son ekmeği ikiye bölüyor. “Her sabah sıraya girenler var. Sesimi kaydet, ama kimsenin adını okuma.”':
       'Depoda Sevim bir avuç bakır teli çözüyor. “Yevmiye haberleri bize gelene kadar iş bitiyor. Şu anteni çatıya çıkarırsak bütün yokuş duyar.”',
     (path[1]==='A'?'Gece boyunca hazırladığın kayıt tertemiz.':'Bantta hâlâ vapur sesi var. Nevin gülüyor. “Böyle kalsın.”')+
       (bread?' İlyas mikrofona eğiliyor.':' Sevim frekansı ayarlıyor.')+' Barınakta herkes susuyor. Her sabah hangi duyuruyu yapacaksın?',
     path[2]==='A'?'“İki tas daha var!” Artık sabahları çorba dağıtılan yerleri sen duyuruyorsun. İlk tası sana ayırıyorlar.':
       '“İskeleye iki kişi lazım!” Sabahları iş ilanlarını okuyorsun. Esnaf her yayın için sana küçük bir ücret ödüyor.'
   ][path.length]
   const options=[
     [{label:'Fırındaki askıda ekmek',cost:10,gain:'+4 umut'},{label:'Depodaki gündelikçiler',cost:10,gain:'+4 evrak'}],
     [{label:bread?'Fırın çıkışında röportaj yap':'Anteni onarıp sesleri kaydet',cost:45,gain:'+2 itibar · +10 '+(bread?'müzik':'zanaat')},
      {label:'Kısa bir anons kaydet',cost:10,gain:'₺12 kayıt ücreti'}],
     [{label:'Çorba noktalarını duyur',cost:20,gain:'Her sabah −15 açlık · +5 sıcaklık'},
      {label:'İş ilanlarını oku',cost:20,gain:'Her sabah +₺8'}]
   ][path.length]??[]
   return {title,story,options,zone,station,here,complete,waiting,
     benefit:path[2]==='A'?'Her sabah −15 açlık · +5 sıcaklık':'Her sabah +₺8',
     location:buildings[station]+' · '+districts[districtOf(zone)]+' · '+(zone+1)+'. blok'}
 }
 broadcastChoice(index:number){
   const p=this.p,t=this.transmission,option=t?.options[index]
   if(this.state!=='BUILDING_MODAL'||this.panel!=='broadcast'||!t?.here||t.waiting||!option||
     !Number.isInteger(index)||p.time+option.cost>=1320)return
   this.advance(option.cost,true)
   if(this.state!=='BUILDING_MODAL')return
   if(!p.broadcast){
     if(index===0)this.stat(2,4)
     else p.docs=clamp(p.docs+4)
   }else if(p.broadcast.length===1){
     if(index===0){p.rep+=2;this.xp(p.broadcast==='A'?1:0,10)}
     else this.money(12)
     p.airDay=p.day+1
   }
   this.bond(t.station,1)
   p.broadcast+=index===0?'A':'B'
   if(p.target===this.zone)p.target=-1
   this.record('İskele FM · '+option.label+' · '+option.gain)
   this.sound('guitar')
   this.panel='broadcastResult'
   this.revision++
   this.save()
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
 // The simulation owns footfalls so sound and both renderers agree at every frame rate.
 steps=0
 private resetStride(){this.steps=0;this.heldActionAxis=0}
 get mini(){return this.p.mini}
 sound=(name:string)=>{}
 get zone(){return block(this.p.x)}
 get offset(){return this.p.x-this.zone*12}
 get building(){return place(this.zone,this.p.seed)}
 // 4 Mevsim İstanbul Döngüsü: Gün 1-2 Sonbahar, Gün 3-12 Sert Kış, Gün 13+ İlkbahar->Yaz->Sonbahar->Kış (her biri 7 gün)!
 get season():SeasonId{
   if(this.p.day<=2)return 'autumn'
   if(this.p.day<=12)return 'winter'
   const idx=Math.floor((this.p.day-13)/7)%4
   return (['spring','summer','autumn','winter'] as const)[idx]
 }
 get seasonLabel(){return seasonNames[this.season]}
 /** Hafta içi / Hafta sonu İstanbul ritmi (Pzt..Paz) */
 get dayOfWeek(){return (Math.max(1,this.p.day)-1)%7}
 get weekdayLabel(){return weekdays[this.dayOfWeek]}
 get isWeekend(){return this.dayOfWeek>=5}
 /** Günlük İstanbul Şehir Gündemi (Gün 2+): makroekonomik ve sosyal varyasyonlar */
 get cityMood():CityMoodId{
   if(this.p.firstNight||this.p.day<=1)return 'normal'
   const pool:readonly CityMoodId[]=['normal','market','inflation','lodos','inspection','solidarity']
   return pool[(this.p.seed*7+this.p.day*5)%pool.length]
 }
 get cityMoodInfo(){return cityMoods[this.cityMood]}
 get daysUntilBill(){return 5-(this.p.day%5||5)}
 get winter(){
   if(this.p.day<=12)return Math.min(5,Math.max(0,this.p.day-2))
   return this.season==='winter'?4:this.season==='autumn'?1:0
 }
 get campCold(){
   const p=this.p
   const frost=Math.round(this.winter*5*(this.hasPerk('kis_kurdu')?0.7:1))
   const wall=p.windbreak?10:0
   const tea=p.laleTrust===3?7:0
   const blanket=p.blanket&&p.worn[3]?Math.round(8*(1-p.wet[3]/100)):0
   const sleepBag=p.bag[24]>0?12:0
   const loss=Math.max(0,frost-wall-tea-blanket-sleepBag)
   return {loss,wall,tea,blanket,sleepBag}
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
   if(this.p.day>=13){
     if(this.season==='summer')return forecast===1&&(seed+day)%3===0?1:0
     if(this.season==='spring'||this.season==='autumn')return Math.min(1,forecast)
   }
   return this.winter>=3&&time>=1020?Math.max(2,forecast):forecast
 }
 get wind(){return (this.exposed?1.45:1)*(this.cityMood==='lodos'?1.35:1)*(1+this.weather*.35+.25*Math.sin(this.p.time/38))}
 get exposed(){return this.district===0 || this.district===4}
 get warmDoorway(){return this.building===2&&this.p.time<1200&&Math.abs(this.offset)<2.2}
 get feelsLike(){return this.temp-(this.exposed?3:0)-(this.cityMood==='lodos'?2:0)-Math.floor(Math.max(...this.p.wet)/20)+(this.warmDoorway?3:0)}
 /** Yarın için gerçek deterministik hava durumu & hurda borsası radyo bülteni */
 tomorrowForecast(){
   const p=this.p,nextDay=p.day+1
   const nextSeason:SeasonId=nextDay<=2?'autumn':nextDay<=12?'winter':(['spring','summer','autumn','winter'] as const)[Math.floor((nextDay-13)/7)%4]
   const nextWinter=nextDay<=12?Math.min(5,Math.max(0,nextDay-2)):nextSeason==='winter'?4:nextSeason==='autumn'?1:0
   const base=(p.seed+nextDay*3)%4
   const nextW=nextDay>=13&&(nextSeason==='summer'||nextSeason==='spring'||nextSeason==='autumn')?Math.min(1,base):nextWinter>=3?Math.max(2,base):base
   const nextTemp=nextDay>=13&&nextSeason==='summer'?22-nextW*4:nextDay>=13&&nextSeason==='spring'?13-nextW*3:nextDay>=13&&nextSeason==='autumn'?9-nextW*3:[7,3,0,-5][nextW]-2*nextWinter
   const nextMood=(['normal','market','inflation','lodos','inspection','solidarity'] as const)[(p.seed*7+nextDay*5)%6]
   const h=(k:number)=>((p.seed*17+nextDay*31+k*13)%9)
   const hotIdx=[0,1,2,3].find(k=>h(k)>=7)??-1
   const marketText=hotIdx>=0?items[hotIdx+3]+' +%35!':cityMoods[nextMood].name
   return 'İstanbul Radyosu: Yarın '+seasonNames[nextSeason]+' · '+weatherNames[nextW]+' ('+nextTemp+'°C) · '+marketText
 }
 get temp(){
   if(this.p.day>=13){
     if(this.season==='summer')return 24-this.weather*4-Math.floor(Math.abs(this.p.time-840)/150)
     if(this.season==='spring')return 14-this.weather*3-Math.floor(Math.abs(this.p.time-810)/140)
     if(this.season==='autumn')return 10-this.weather*3-Math.floor(Math.abs(this.p.time-810)/130)
   }
   return [7,3,0,-5][this.weather]-Math.floor(Math.abs(this.p.time-810)/120)-2*this.winter
 }
 get shelter(){const n=this.p.seed;return [n%4,(n%4+1+Math.floor(n/4)%3)%4]}
 get canContinue(){return validRun(this.saved)}
 level(i:number){return Math.floor(this.p.xp[i]/20)}
 xp(i:number,n:number){const p=this.p;p.xp[i]=clamp(p.xp[i]+n*(i===0&&!p.origin?1.25:i===3&&p.origin===3 ? 0.75:1))}
 stat(i:number,n:number){this.p.stats[i]=clamp(this.p.stats[i]+n,i===2&&!this.p.origin&&this.p.day<=3?80:100)}
 money(n:number){
   if(!Number.isSafeInteger(n)||!Number.isSafeInteger(this.p.cash+n)||this.p.cash+n<0)return false
   this.p.cash+=n
   if(n>0){this.sound(n>=50?'coinBig':'coin');this.p.earned+=n;this.meta.totalEarned=(this.meta.totalEarned??0)+n}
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
 go(s:State){
   if(s!=='BUILDING_MODAL'){this.shopReceipt='';this.shiftEventIndex=-1}
   if(s==='BUILDING_MODAL'&&this.state!=='BUILDING_MODAL')this.shopReceipt=''
   this.activities.target=undefined;this.activities.dx=this.activities.dy=0
   this.activities.moving=false;this.activities.phase=0
   this.activities.x=120;this.activities.y=94
   this.stopWalking();this.running=false;this.state=s;this.revision++;this.speed=this.axis=0
   if(s==='PLAYING'){this.p.visited[this.zone]=true;this.panel='';this.save()}
 }
 waking=false
 start(origin:number,opening:'night'|'morning'='night'){
 if(!Number.isInteger(origin)||origin<0||origin>=4)return
 this.accumulator=this.autosave=0
 this.unreadable=false
 this.floatingPopups=[]
 this.begCooldown.clear()
 this.lastTier=0
 this.begCallCooldown=0
 this.begStreak=0
 this.promiseCelebratedDay=0
 this.street=new StreetLife();this.traffic=new Traffic();this.ecosystem.reset(0)
 this.neighbourhood=new Neighbourhood()
 this.rummageTimer=this.warmTimer=0
 this.waking=opening==='night'
 // Çift tohumda place adımı 5. İlk iki kapı fırın (2) ve barınak (0).
 const seed=this.waking?2+14*Math.floor(Math.random()*7143):1+Math.floor(Math.random()*99999)
 this.p=fresh(origin,seed)
 this.p.perks=this.activeLoadout.slice()
 this.resetStride()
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
   this.floatingPopups=[]
   this.begCooldown.clear()
   this.begCallCooldown=0
   this.begStreak=0
   this.street=new StreetLife();this.traffic=new Traffic()
   this.neighbourhood=new Neighbourhood()
   this.p=structuredClone(this.saved)
   if(this.p.jobTier===undefined)this.p.jobTier=this.p.job?2:0
   if(this.p.crime===undefined)this.p.crime=0
   if(this.p.dogHunger===undefined)this.p.dogHunger=20
   if(this.p.dogBond===undefined)this.p.dogBond=0
   if(this.p.dogScavengeDay===undefined)this.p.dogScavengeDay=0
   if(this.p.gigsDone===undefined)this.p.gigsDone=0
   if(this.p.traysToday===undefined)this.p.traysToday=0
   if(this.p.promotedDay===undefined)this.p.promotedDay=0
   if(!Array.isArray(this.p.perks))this.p.perks=[]
   this.promiseCelebratedDay=dailyTask(this)?.done?this.p.day:0
   this.resetStride()
   this.ecosystem.reset(this.weather>=2?0.45:this.winter>=3?0.18:0)
   this.neighbourhood.arrangeVisit(this)
   this.rummageTimer=this.warmTimer=0
   this.lastTier=this.tier
   this.waking=false
   this.noticeTime=0
   this.syncService()
   this.p.discovered[this.district]=true
   this.go(this.p.ended?'DAY_SUMMARY':this.p.time>=1320?'NIGHT_EVENT':this.mini.type>=0?'MINIGAME':'PLAYING')
 }
 checkpoint(){
   if(this.state==='PLAYING')this.go('PAUSED')
   if(['PAUSED','MINIGAME','BAG','SKILLS','CAREER','BUILDING_MODAL','NIGHT_EVENT','DAY_SUMMARY'].includes(this.state))this.save()
 }
 activities=new Activities()
 destinationVenue:number|null=null
 get storeId(){return shopBlocks.indexOf(this.zone)}
 // The home is the hub. A direct trip skips street navigation, but still advances needs.
 tripMinutes(id:number|'home'){
   const zone=id==='home'?this.p.homeZone:id===-1?0:shopBlocks[id]
   return 5+2*Math.abs(this.zone-zone)
 }
 directTrip(id:number|'home'){
   const p=this.p,a=this.activities
   if(!this.hasHome||this.state!=='BUILDING_MODAL'||p.ended)return false
   if(id==='home'){
     if(!(this.panel==='store'&&!a.inService||this.panel==='fishing'&&a.fishing==='idle'))return false
   }else if(!this.indoorsAtHome||!(id===-1||Number.isInteger(id)&&id>=0&&p.businesses[id]))return false
   const minutes=this.tripMinutes(id)
   if(p.time+minutes>=1320)return false
   this.advance(minutes)
   if(this.state!=='BUILDING_MODAL')return false
   p.x=id==='home'?p.homeZone*12:id===-1?pierX:shopX(id)
   p.visited[this.zone]=true
   p.discovered[this.district]=true
   this.syncService()
   this.go('PLAYING')
   if(id==='home')this.returnHome()
   else a.enter(this,id)
   return true
 }
 visitVenue(id:number){
   if(!Number.isInteger(id)||id< -1||id>2||id>=0&&!this.p.businesses[id]||
     !(this.state==='PLAYING'||this.indoorsAtHome||this.state==='PAUSED'))return
   this.p.begging=this.p.streetSleep=false
   this.go('PLAYING')
   this.walkTo(id===-1?pierX:shopX(id));this.destinationVenue=id
 }
 walkingHome=false
 homeMessage=''
 get hasHome(){return this.p.homeZone>=0}
 get indoorsAtHome(){
   return this.hasHome&&this.state==='BUILDING_MODAL'&&this.panel==='home'&&this.zone===this.p.homeZone&&this.site==='door'
 }
 returnHome(){
   if(!this.hasHome||!(this.state==='PLAYING'||this.state==='BUILDING_MODAL'&&['journey','door'].includes(this.panel)))return
   this.p.streetSleep=this.p.begging=false
   this.homeMessage=''
   if(this.zone===this.p.homeZone&&this.site==='door'){
     this.panel='home';this.go('BUILDING_MODAL');this.save();return
   }
   this.go('PLAYING');this.walkTo(this.p.homeZone*12)
   this.guided=this.walkingHome=true
 }
 furnished(id:number){return !!(this.p.furniture&(1<<id))}
 buyFurniture(id:number){
   const item=furnishings[id]
   if(!this.indoorsAtHome||!Number.isInteger(id)||!item||this.furnished(id)||!this.spend(item.cost))return false
   this.p.furniture|=1<<id
   this.activities.moveItem(this,id,this.p.layout[id],this.p.depths[id],true)
   this.homeMessage=item.name+' yerleştirildi · '+item.perk
   this.record(this.homeMessage);this.sound('coin');this.revision++;this.save()
   return true
 }
 get homeOrder(){
   const p=this.p,stage=p.businesses.reduce((a,b)=>a+b,0)
   const jobs=['Lale’nin çiçek paketleri','Kütüphanenin arşiv kutuları','Fırının menü kartları','İskele pazarının etiketleri']
   return {name:jobs[(p.day+p.seed)%jobs.length],pay:140+(this.furnished(1)?100:0)+stage*35+(p.previousTask===7?100:0),
     reason:p.orderDay===p.day?'Bugünkü siparişi teslim ettin':p.time+90>=1320?'Yeni sipariş yarın':'',minutes:90}
 }
 specialOrder(kind:'fish'|'shop'){
   const p=this.p,fish=p.fish.findIndex(n=>n>0),sales=p.sales.reduce((a,b)=>a+b,0)
   const meal=kind==='fish',minutes=meal?45:60
   const missing=meal?(!this.furnished(2)?'Ocak al':fish<0?'1 balık tut':''):
     (!this.furnished(1)?'Masa al':sales<2?'Bugün '+sales+'/2 müşteriye hizmet verdin':'')
   return {name:meal?'İskele için balık ekmek':'Esnafın hesap defteri',minutes,fish,
     pay:this.homeOrder.pay+(meal?85:135),reason:p.orderDay===p.day?'Bugünkü siparişi teslim ettin':
       p.time+minutes>=1320?'Süre yetmiyor':missing}
 }
 fulfillOrder(kind:'regular'|'fish'|'shop'='regular'){
   if(!['regular','fish','shop'].includes(kind))return false
   const p=this.p,o=kind==='regular'?this.homeOrder:this.specialOrder(kind)
   if(!this.indoorsAtHome||o.reason)return false
   this.advance(o.minutes,true)
   if(!this.indoorsAtHome)return false
   if(kind==='fish')p.fish[p.fish.findIndex(n=>n>0)]--
   p.orderDay=p.day;p.orders++;p.rep++
   this.money(o.pay);this.xp(0,this.furnished(4)?9:4)
   this.homeMessage=o.name+' · +₺'+o.pay+' · +1 itibar'
   this.record(this.homeMessage);this.revision++;this.save()
   return true
 }
 get project(){
   const n=this.p.projects
   return {name:['Mahalle kütüphanesi','Sokak hayvanları yuvası','Ücretsiz aşevi','Çıraklık bursu'][n%4],
     cost:2500+1000*n,orders:3*(n+1)}
 }
 fundProject(){
   const p=this.p,project=this.project
   if(!this.indoorsAtHome||p.housing!==3||this.ownedBusinesses<2||p.orders<project.orders||!this.spend(project.cost))return false
   p.projects++;p.rep+=3;this.stat(2,12)
   this.homeMessage=project.name+' tamamlandı · +3 itibar'
   this.record(this.homeMessage);this.sound('win');this.revision++;this.save()
   return true
 }
 sleepAtHome(){
   if(!this.indoorsAtHome)return
   this.rest(true,housingTiers[this.p.housing].name+' · Evde huzurlu bir gece')
 }
 get spendable(){return this.p.cash+this.p.bank}
 get ownedBusinesses(){return this.p.businesses.filter(lvl=>lvl>0).length}
 businessDailyProfit(id:number){
   const p=this.p,b=businesses[id],lvl=p.businesses[id]
   if(!b||!lvl)return 0
   const suitBonus=p.wardrobe===2?1.15:1
   const staffBonus=p.staff[id]&&p.duties[id]===0?1.22:1
   const perkBonus=this.hasPerk('mahalle_esnafi')?1.18:1
   // Hava, mevsim, şehir gündemi, zanaat ve itibar dinamik ciro çarpanı + çalışan maaş gideri
   let market=1
   if(id===0)market=1+this.level(0)*0.06
   else if(id===1)market=(this.weather>=1||this.temp<=3?1.22:this.season==='summer'?1.16:0.95)*(this.cityMood==='market'?1.18:1)*(this.isWeekend?1.16:1)
   else if(id===2)market=1+Math.min(0.22,p.rep*0.025)
   const gross=Math.round(b.profits[lvl-1]*suitBonus*staffBonus*perkBonus*market)
   const payroll=p.staff[id]?35:0
   return Math.max(Math.round(b.profits[lvl-1]*0.85),gross-payroll)
 }
 /** Kademeli banka getirisi: ilk ₺5.000 için %3 (%4,5 Hesap Uzmanı), ₺5.000 üstü için %1 (%1,5) */
 bankInterest(balance=this.p.bank){
   if(balance<=0)return 0
   const baseRate=this.hasPerk('hesap_uzmani')?0.045:0.03
   const highRate=this.hasPerk('hesap_uzmani')?0.015:0.01
   const low=Math.min(balance,5000)
   const high=Math.max(0,balance-5000)
   return Math.floor(low*baseRate+high*highRate)
 }
 get dailyPassiveIncome(){
   const p=this.p
   const biz=businesses.reduce((sum,_,i)=>sum+this.businessDailyProfit(i),0)
   const rent=p.rentals*RENTAL_DAILY_INCOME
   const interest=this.bankInterest(p.bank)
   return biz+rent+interest
 }
 hireStaff(id:number){
   const p=this.p,biz=businesses[id]
   if(!biz||!p.businesses[id]||p.staff[id]||!this.spend(120))return false
   p.staff[id]=1
   p.rep++
   this.stat(2,8)
   this.sound('win')
   this.tell(biz.name+' için eski bir sokak dostunu işe aldın! (+%22 kâr, +1 itibar)',true)
   this.record(biz.name+' işletmesine çalışan aldın.')
   this.checkTierUp()
   this.revision++;this.save()
   return true
 }
 payBakeryDebt(){
   const p=this.p
   if(p.bakeryDebt<=0)return false
   const paid=Math.min(p.bakeryDebt,this.spendable)
   if(paid<=0||!this.spend(paid))return false
   p.bakeryDebt-=paid
   if(p.bakeryDebt===0){
     p.debtDays=0
     this.bond(2,1)
     this.sound('win')
     this.tell('Fırın veresiye borcunun tamamını ödedin! Esnaf güvenin arttı.',true)
     this.record('Fırın veresiye borcunu kapattın.')
   }else{
     this.sound('coin')
     this.tell('Veresiyeden ₺'+paid+' ödedin. Kalan borç: ₺'+p.bakeryDebt+'.')
   }
   this.revision++;this.save()
   return true
 }
 payRentDebt(){
   const p=this.p
   const owe=p.rentDebt*housingTiers[2].dailyRent
   if(owe<=0||!this.spend(owe))return false
   p.rentDebt=0
   this.sound('coin')
   this.tell('Geciken ₺'+owe+' kira borcu ödendi. Ev güvende!',true)
   this.record('Kira borcunu ödedin.')
   this.revision++;this.save()
   return true
 }
 repairGear(slot:number){
   const p=this.p
   if(slot<0||slot>3||p.gearCond[slot]>=95||p.bag[7]<1)return false
   p.bag[7]--
   p.gearCond[slot]=clamp(p.gearCond[slot]+65)
   this.sound('repair')
   this.tell('Kıyafet bantla sağlamlaştırıldı. Su ve soğuk koruması geri geldi.',true)
   this.revision++;this.save()
   return true
 }
 heatStaleFood(){
   const p=this.p
   if(this.state!=='PLAYING'||p.ended||p.time>=1320||!this.nearLitFire||p.bag[20]<1)return false
   p.begging=false
   p.streetSleep=false
   p.bag[20]--
   this.beginStreetAction()
   this.warmTimer=1.6
   this.stat(0,-32)
   this.stat(3,14)
   p.warmBuff=Math.min(120,p.warmBuff+45)
   this.sound('fire')
   this.pushPopup('Sıcak yemek · 45 dk koruma!',true)
   this.tell('Bayat yemeği varil ateşinde ısıtıp güvenle yedin; 45 dk içten ısınma koruması kazandın.',true)
   this.advance(8)
   if(this.state!=='PLAYING')return true
   this.revision++;this.save()
   return true
 }
 get netWorth(){
   const p=this.p
   let equity=p.cash+p.bank+p.stash+p.rentals*RENTAL_COST+(p.housing===3?15000:p.housing===4?1500:0)
   businesses.forEach((b,i)=>{for(let l=0;l<p.businesses[i];l++)equity+=b.costs[l]})
   return equity
 }
 get tier(){
   const p=this.p
   if(p.housing===3&&this.netWorth>=25000&&this.ownedBusinesses>=2&&p.rep>=10)return 5
   if(this.ownedBusinesses>=2||p.rentals>=1||this.netWorth>=8000)return 4
   if(this.ownedBusinesses>=1||this.netWorth>=2500)return 3
   if(p.housing>=2||p.job||p.bank>=300)return 2
   if(p.earned>=40||p.cash+p.bank+p.stash>=100||p.wardrobe>=1||p.rep>=1)return 1
   return 0
 }
 private checkTierUp(){
   this.meta.bestWorth=Math.max(this.meta.bestWorth??0,this.netWorth)
   const current=this.tier
   if(current>this.lastTier){
     this.lastTier=current
     this.sound('win')
     const [name,subtitle]=tiers[current]
     this.tell('Yeni Basamak · '+name+' — '+subtitle,true)
     this.record('Yeni yaşam basamağı: '+name)
   }
 }
 spend(amount:number){
   if(!Number.isSafeInteger(amount)||amount<0||this.spendable<amount)return false
   const fromCash=Math.min(this.p.cash,amount)
   this.p.cash-=fromCash
   this.p.bank-=amount-fromCash
   this.p.spent+=amount
   return true
 }
 stashCash(amount:number){
   const n=Math.min(this.p.cash,Math.max(0,Math.floor(amount)))
   if(n<=0)return false
   this.p.cash-=n
   this.p.stash+=n
   this.sound('tap')
   this.tell('₺'+n+' güvenli zulaya saklandı.')
   this.revision++
   this.save()
   return true
 }
 retrieveStash(){
   if(this.p.stash<=0)return false
   const n=this.p.stash
   this.p.cash+=n
   this.p.stash=0
   this.sound('coin')
   this.tell('Zuladan ₺'+n+' aldın.')
   this.revision++
   this.save()
   return true
 }
 bankDeposit(amount:number){
   if(this.p.docs<20){this.tell('Banka hesabı açmak için en az 20 evrak gerekir (Kütüphane’de tamamla).');return false}
   const n=Math.min(this.p.cash,Math.max(0,Math.floor(amount)))
   if(n<=0)return false
   this.p.cash-=n
   this.p.bank+=n
   this.sound('coin')
   this.tell('Bankaya ₺'+n+' yatırıldı. İlk ₺5.000 için %3, üstü için %1 günlük getiri işler.',true)
   this.record('Bankaya ₺'+n+' yatırdın.')
   this.checkTierUp()
   this.revision++
   this.save()
   return true
 }
 bankWithdraw(amount:number){
   const n=Math.min(this.p.bank,Math.max(0,Math.floor(amount)))
   if(n<=0)return false
   this.p.bank-=n
   this.p.cash+=n
   this.sound('tap')
   this.tell('Bankadan ₺'+n+' çektin.')
   this.revision++
   this.save()
   return true
 }
 buyWardrobe(level:1|2){
   const w=wardrobes[level]
   if(!w||this.p.wardrobe>=level||!this.spend(w.cost))return false
   this.p.wardrobe=level
   this.stat(2,level===2?12:6)
   if(level===2)this.p.rep++
   this.sound('win')
   this.tell(w.name+' giyindin. Görünümün ve özgüvenin yenilendi.',true)
   this.record(w.name+' satın aldın.')
   this.checkTierUp()
   this.revision++
   this.save()
   return true
 }
 rentInn(){
   const inn=housingTiers[1]
   if(this.p.housing>=1||!this.spend(inn.deposit))return false
   this.p.housing=1
   this.stat(2,6)
   this.sound('tap')
   this.tell('Bu gece için pansiyon odası tuttun. 22.00’de güvenle uyuyabilirsin.',true)
   this.record('Pansiyon odası kiraladın.')
   this.revision++
   this.save()
   return true
 }
 rentApartment(){
   const apt=housingTiers[2]
   if(this.p.housing>=2||!this.spend(apt.deposit))return false
   this.p.housing=2
   this.p.rentDebt=0
   this.stat(2,14)
   this.sound('win')
   this.tell('Kiralık dairenin anahtarını aldın! Günlük kira ₺'+apt.dailyRent+'.',true)
   this.record('Kiralık daireye taşındın.')
   this.checkTierUp()
   this.revision++
   this.save()
   return true
 }
 buyResidence(){
   const res=housingTiers[3]
   if(this.p.housing===3||!this.spend(res.deposit))return false
   this.p.housing=3
   if(this.p.homeZone<0){
     let best=-1
     for(let i=0;i<BLOCK_COUNT;i++){
       if(place(i,this.p.seed)===6&&(best<0||Math.abs(i*12-this.p.x)<Math.abs(best*12-this.p.x)))best=i
     }
     if(best>=0)this.p.homeZone=best
   }
   this.p.rentDebt=0
   this.p.rep+=3
   this.stat(2,25)
   this.sound('win')
   this.tell('Boğaz Rezidansı artık senin! Sokaktan zirveye uzanan yeni bir dönem.',true)
   this.record('Boğaz Rezidansı’nı satın aldın!')
   this.checkTierUp()
   this.revision++
   this.save()
   return true
 }
 investBusiness(id:number){
   const biz=businesses[id]
   if(!biz)return false
   const lvl=this.p.businesses[id]
   if(lvl>=3)return false
   if(id===2&&this.p.housing<2)return false
   const cost=biz.costs[lvl]
   const needRep=lvl===0?biz.reqRep:Math.max(biz.reqRep,lvl===1?5:9)
   if(this.p.rep<needRep||this.p.docs<biz.reqDocs||!this.spend(cost))return false
   this.p.businesses[id]=lvl+1
   this.p.rep+=lvl===0?2:1
   this.stat(2,10)
   this.sound('win')
   const profit=biz.profits[lvl]
   this.tell(biz.name+' · Seviye '+(lvl+1)+' aktif! Günlük net gelir ₺'+profit+'.',true)
   this.record(biz.name+(lvl===0?' açtın!':' seviye '+(lvl+1)+' oldu.'))
   this.checkTierUp()
   this.revision++
   this.save()
   return true
 }
 buyRental(){
   if(this.p.rentals>=MAX_RENTALS||!this.spend(RENTAL_COST))return false
   this.p.rentals++
   this.p.rep++
   this.stat(2,8)
   this.sound('win')
   this.tell('Yatırım dairesi #'+this.p.rentals+' alındı! Günlük +₺'+RENTAL_DAILY_INCOME+' kira.',true)
   this.record('Yatırım dairesi satın aldın.')
   this.checkTierUp()
   this.revision++
   this.save()
   return true
 }
 donateCommunity(){
   if(this.p.donated||!this.spend(250))return false
   this.p.donated=true
   this.p.rep+=2
   this.p.meals+=2
   this.stat(2,10)
   this.sound('win')
   this.tell('Mahalle sofrasına bağış yaptın. +2 itibar, +2 öğün.',true)
   this.record('Mahalle sofrasına ₺250 bağışladın.')
   this.checkTierUp()
   this.revision++
   this.save()
   return true
 }
 toggleBegging(){
   if(this.state!=='PLAYING'||this.p.ended||this.p.time>=1320)return false
   const p=this.p
   if(p.begging){
     p.begging=false
     this.tell('Sokakta beklemeyi bıraktın.')
     this.revision++
     return false
   }
   this.stopWalking()
   if(p.streetSleep)p.streetSleep=false
   const current=postures.find(item=>item.id===p.posture)
   if(current?.item!==undefined&&!p.bag[current.item])p.posture='sit'
   p.begging=true
   this.begStreak=0
   this.begCallCooldown=0
   const label=postures.find(item=>item.id===p.posture)!.name
   this.tell(label+' başladı. [E] ile seslenebilir veya geçen yayaları bekleyebilirsin.',true)
   this.revision++
   this.save()
   return true
 }
 /** Dilencilik / sokak satışı sırasında aktif olarak yayalara seslenme (E tuşu) */
 callOut(){
   if(this.state!=='PLAYING'||!this.p.begging||this.p.ended||this.p.time>=1320)return false
   if(this.begCallCooldown>0){
     this.tell('Biraz soluklan ('+Math.ceil(this.begCallCooldown)+' sn).')
     return false
   }
   const p=this.p
   this.begCallCooldown=this.hasPerk('ses_sanati')?2.0:3.5
   const callHeat=(this.district<=2?4:2.5)*(this.hasPerk('ses_sanati')?0.65:1)*(this.hasPerk('temiz_sicil')?0.65:1)
   p.zabitaHeat=clamp(p.zabitaHeat+callHeat)
   const lines:Record<BeggingPosture,string>={
     sit:'İyi akşamlar, bir destek olur musunuz?',
     sign:'Bir ekmek parası, Allah razı olsun!',
     tissue:'Taze mendil! Yağmurda lazım olur!',
     water:'Buz gibi su! Taze su var!'
   }
   this.ecosystem.pushBubble(p.x,lines[p.posture],'warm',2.0)
   this.sound('tap')
   const candidate=this.street.walkers
     .filter(w=>!w.crossing&&!w.depth&&!this.begCooldown.has(w.id)&&Math.abs(w.x-p.x)<=5.2)
     .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]
   if(!candidate){
     this.tell('Seslendin ama yakında ilgilenen yaya yok.')
     this.revision++
     return true
   }
   const spotOn=Math.abs(candidate.x-p.x)<=4.2
   if(spotOn)this.pushPopup('★ Tam zamanında seslendin!',true,p.x)
   this.engageBegWalker(candidate,spotOn?0.34:0.16)
   this.revision++
   return true
 }
 private engageBegWalker(w:{id:number,x:number},bonusChance=0){
   const p=this.p
   this.begCooldown.set(w.id,13)
   const roll=((p.seed*29+p.day*53+Math.floor(p.time*10)+w.id*97+(bonusChance>0?19:0))%100)/100
   const isSelling=p.posture==='tissue'||p.posture==='water'
   let base=p.posture==='sit'?.28:p.posture==='sign'?.40:p.posture==='tissue'?.48:.44
   if(!isSelling&&p.wardrobe===2){
     base*=0.35
     if(w.id%3===0)this.ecosystem.pushBubble(w.x,'Takım elbiseyle dilenmek mi?','neutral',2.1)
   }
   let mod=this.districtEconomy.begBonus+(this.rushHour?.12:0)+(this.isWeekend?.07:0)+Math.min(.09,p.rep*.01)+bonusChance
   if(this.cityMood==='market')mod+=0.14
   if(this.cityMood==='solidarity')mod+=0.08
   if(this.season==='spring')mod+=0.04
   if(this.season==='summer'&&p.posture==='water')mod+=0.24
   if(this.cityMood==='lodos'&&this.district===0&&p.posture==='tissue')mod+=0.14
   if(this.hasPerk('guler_yuz')&&p.stats[1]>=70)mod+=0.28
   if(p.dog&&(p.dogHunger??0)<70)mod+=(p.dogBond??0)*0.025
   if(this.weather>=1){
     if(p.posture==='water')mod-=0.22
     else if(p.posture==='tissue')mod+=0.20
     else mod+=0.06
   }else if(p.posture==='water'){
     mod+=0.10
   }
   const app=this.appearance
   if(app<30)mod-=0.13
   else if(app>=65&&isSelling)mod+=0.11
   if(p.health==='flu'||p.health==='poisoned')mod-=0.15
   if(roll<Math.max(0.06,base+mod)){
     let gain=0
     let tag='Bağış'
     if(p.posture==='tissue'&&p.bag[17]>0){
       p.bag[17]--
       gain=Math.round((20+(w.id+p.day)%13)*(this.weather>=1?1.3:1))
       tag='Mendil'
       if(w.id%4===0)this.stat(2,1)
     }else if(p.posture==='water'&&p.bag[16]>0){
       p.bag[16]--
       gain=16+(w.id+p.day)%9+(this.season==='summer'?6:0)
       tag=this.season==='summer'?'Buz gibi su':'Su'
     }else if(p.posture==='sign'){
       gain=8+(w.id*3+p.day)%11
       tag='Destek'
     }else{
       gain=5+(w.id+p.day)%9
       tag='Bozukluk'
     }
     if(this.hasPerk('gece_kusu')&&p.time>=1140)gain+=4
     if(this.money(gain)){
       this.begStreak++
       this.ecosystem.spawnCoinArc(w.x,p.x,gain)
       this.pushPopup('+₺'+gain+' · '+tag,true,w.x)
       if(this.begStreak>0&&this.begStreak%3===0){
         this.money(6)
         this.stat(2,1)
         this.pushPopup('Bereketli seri! +₺6 bahşiş',true,p.x)
       }
       this.checkTierUp()
       this.revision++
     }
     return true
   }
   this.begStreak=0
   if(bonusChance>0||w.id%4===0){
     const declines=['Bozuk yok kusura bakma','Kolay gelsin kardeşim','Acelem var!','Başka zaman artık']
     this.ecosystem.pushBubble(w.x,declines[(w.id+p.day)%declines.length],'neutral',1.9)
   }
   return false
 }
 cyclePosture(){
   const p=this.p
   const idx=postures.findIndex(item=>item.id===p.posture)
   for(let step=1;step<=postures.length;step++){
     const next=postures[(idx+step)%postures.length]
     if(next.item===undefined||p.bag[next.item]>0){
       p.posture=next.id
       this.tell('Sokak duruşu: '+next.name)
       this.revision++
       return next.id
     }
   }
   p.posture='sit'
   this.revision++
   return 'sit'
 }
 private stepBegging(dt:number){
   const p=this.p
   for(const [id,ttl] of this.begCooldown){
     if(ttl<=dt)this.begCooldown.delete(id)
     else this.begCooldown.set(id,ttl-dt)
   }
   for(let i=this.floatingPopups.length-1;i>=0;i--){
     this.floatingPopups[i].age+=dt
     if(this.floatingPopups[i].age>2.1)this.floatingPopups.splice(i,1)
   }
   if(this.begCallCooldown>0)this.begCallCooldown=Math.max(0,this.begCallCooldown-dt)
   if(!p.begging){
     p.zabitaHeat=Math.max(0,p.zabitaHeat-dt*1.1)
     return
   }
   const busy=this.district<=2
   const posture=postures.find(item=>item.id===p.posture)
   if(posture?.item!==undefined&&!p.bag[posture.item]){
     p.posture='sit'
     this.tell('Stok bitti, sessiz oturuşa geçildi.')
     this.revision++
   }
   const cartPenalty=p.bag[25]>0?1.2:1
   const moodHeat=this.cityMood==='inspection'?1.3:1
   const heatRate=(p.posture==='sit'?.45:p.posture==='sign'?1.05:1.3)*cartPenalty*moodHeat*(this.hasPerk('temiz_sicil')?0.65:1)
   p.zabitaHeat=clamp(p.zabitaHeat+dt*(busy?heatRate:heatRate*.5))
   if(p.zabitaHeat>=100){
     p.begging=false
     p.zabitaHeat=32
     const fine=Math.min(Math.floor(p.cash*.2),45)
     if(fine>0)this.money(-fine)
     this.addCrime(14)
     this.sound('warn')
     this.pushPopup(fine?'Zabıta −₺'+fine:'Zabıta uyarısı!',false)
     this.tell('Zabıta denetimi! '+(fine?'Cebindeki nakitten ₺'+fine+' ceza kesildi. ':'')+'Bir süre başka bir noktaya geç.')
     this.record('Zabıta denetimine denk geldin.')
     this.revision++
     this.save()
     return
   }
   for(const w of this.street.walkers){
     if(w.crossing>0||w.depth>0||this.begCooldown.has(w.id))continue
     if(Math.abs(w.x-p.x)>2.45)continue
     this.engageBegWalker(w,0)
   }
 }
 /** Park bankı üzerinde yatma kontrolü (yerden yüksek: zemin soğuğunu %60 keser!) */
 get onBench(){return this.site==='bench'}
 /** Karton/tulum/park bankı üstünde 45 dakikalık hızlı taktiksel kestirme (E tuşu) */
 napStreet(){
   if(this.state!=='PLAYING'||!this.p.streetSleep||this.p.ended||this.p.time>=1320)return false
   const p=this.p
   const mins=Math.min(45,1320-p.time)
   if(mins<=0)return false
   const hasSleepBag=p.bag[24]>0
   const hasTarp=p.bag[21]>0
   const bench=this.onBench
   const cap=hasSleepBag?92:bench?84:76
   const staminaGain=hasSleepBag?36:bench?32:p.cardboardCover?28:18
   if(p.stats[4]<cap)p.stats[4]=Math.min(cap,p.stats[4]+staminaGain)
   if(this.nearLitFire){
     this.stat(3,hasSleepBag?22:16)
     p.wet.forEach((v,idx)=>{p.wet[idx]=Math.max(0,v-28)})
     p.cardboardWet=Math.max(0,p.cardboardWet-35)
   }else{
     const coldMult=hasSleepBag?0.35:bench?(p.cardboardCover?0.55:0.85):p.cardboardCover?0.85:1.5
     const coldDrop=Math.max(0,(12-this.feelsLike)*coldMult)
     this.stat(3,-coldDrop)
     if(this.weather>=1&&!this.sheltered&&p.cardboardCover&&!hasSleepBag){
       p.cardboardWet=clamp(p.cardboardWet+(hasTarp?12:38))
       if(p.cardboardWet>=100){
         if(p.bag[19]>0)p.bag[19]--
         p.cardboardWet=0
         p.cardboardCover=p.blanket||p.bag[19]>0
       }
     }
   }
   this.sound('sleep')
   this.advance(mins,false)
   if(this.state!=='PLAYING')return true
   if(p.stats[3]<24&&p.health==='healthy')this.setHealth('cold')
   this.tell((bench?'Bankta ':'')+mins+' dk kestirdin. Dayanıklılık '+Math.round(p.stats[4])+', sıcaklık '+Math.round(p.stats[3])+'.',this.nearLitFire||hasSleepBag||bench)
   this.revision++
   this.save()
   return true
 }
 /** Sokak köşesinde veya park bankında karton/uyku tulumu serip uzanma / uyuma (G tuşu) */
 toggleStreetSleep(){
   if(this.state!=='PLAYING'||this.p.ended||this.p.time>=1320)return false
   const p=this.p
   if(p.streetSleep){
     p.streetSleep=false
     p.cardboardCover=false
     this.tell('Yattığın yerden kalktın.')
     this.revision++
     return false
   }
   this.stopWalking()
   p.begging=false
   p.streetSleep=true
   const hasSleepBag=p.bag[24]>0
   const hasCover=hasSleepBag||(p.bag[19]>0)||p.blanket
   p.cardboardCover=hasCover
   const bench=this.onBench
   this.sound('stoke')
   const zoneNote=bench?'Bank yerden yüksek olduğu için ıslak zemin soğuğunu %60 keser!':this.isLitSpot?'Işıklı alandasın (hırsız zor gelir ama zabıta uyandırabilir).':'Karanlık köşedesin (zabıta görmez ama yankesiciye dikkat!).'
   const tempWarn=this.feelsLike<=2&&!this.nearLitFire&&!hasSleepBag?' Hava '+this.feelsLike+'°C — ateş veya sığınak olmadan hızla üşürsün!':''
   const spotLead=bench?(hasSleepBag?'Park bankında uyku tulumuna girdin. ':hasCover?'Park bankına karton/battaniye serip uzandın. ':'Park bankına uzandın. ')
     :(hasSleepBag?'Uyku tulumuna girdin. ':hasCover?'Köşeye karton serip örtündün. ':'Kartonun yok! Çıplak betonda soğuk hızla işler. ')
   this.tell(spotLead+zoneNote+tempWarn,(hasCover||bench)&&!tempWarn)
   this.revision++
   this.save()
   return true
 }
 /** Semt ve bina türüne duyarlı çöp karıştırma (deep=false: Hızlı güvenli | deep=true: Derin karıştırma, 2x ganimet + kesik/kirlenme riski) */
 rummageBin(deep=false){
   if(this.state!=='PLAYING'||this.p.ended||this.p.time>=1320)return false
   const p=this.p
   const atBin=this.site==='bin'||(this.site==='bus'&&isStop(this.zone))
   if(!atBin){
     const dx=this.binPosition-p.x
     this.sound('tap')
     this.tell('Çöp kutusu bu bloğun '+(dx<0?'solunda':'sağında')+' ('+Math.max(1,Math.round(Math.abs(dx)))+' m).')
     return false
   }
   if(p.searched[this.zone]){
     this.tell('Bu çöp kutusunu bugün zaten inceledin.')
     return false
   }
   p.begging=false
   p.streetSleep=false
   p.searched[this.zone]=true
   this.beginStreetAction()
   this.rummageTimer=this.rummageDuration=deep?1.8:1.25
   const binX=this.binPosition
   this.ecosystem.spawnRummageScraps(binX)
   this.sound('rummage')
   const bKind=this.building,area=this.district
   const hasGloves=p.bag[22]>0
   const found:string[]=['Karton']
   p.bag[19]++ // Karton her çöpte bulunur
   // Bina ve semte özgü gerçekçi çöp havuzu
   if(bKind===2){
     p.bag[4]++;found.push('Kâğıt')
     p.bag[20]++;found.push('Bayat yemek')
   }else if(area===3||bKind===3){
     p.bag[3]++;p.bag[5]++;found.push('Metal','Elektronik')
     if(deep){p.bag[8]++;found.push('Tel')}
   }else if(area===1||area===2){
     p.bag[4]++;p.bag[6]++;found.push('Kâğıt','Ahşap')
     if(deep&&!p.bag[21]){p.bag[21]++;found.push('Muşamba örtü')}
   }else if(area===5){
     p.bag[5]++;p.bag[16]++;found.push('Elektronik','Su şişesi')
   }else{
     const scrapIdx=(this.zone+p.day)%2===0?3:4
     p.bag[scrapIdx]++;p.bag[5]++;p.bag[6]++
     found.push(items[scrapIdx],'Elektronik','Ahşap')
   }
   const roll=(p.seed+this.zone*17+p.day*11)%100
   let bonus=''
   if(deep){
     // Derin karıştırma ekstra değerli hurda/bozukluk ve nadir sürpriz buluntular verir
     p.bag[3+(this.zone+1)%4]++
     if(roll<38){
       const coins=5+(this.zone%8)
       this.money(coins)
       bonus+=' + ₺'+coins
     }else if(roll<62){
       p.bag[7]++;found.push('Bant')
     }else if(roll<82){
       const jack=(this.zone+p.day)%4
       const hizliBonus=this.hasPerk('hizli_el')?12:0
       if(jack===0){this.money(32+hizliBonus);bonus+=' + Eski kol saati (₺'+(32+hizliBonus)+')';this.pushPopup('★ Eski kol saati! +₺'+(32+hizliBonus),true,binX)}
       else if(jack===1){p.bag[3]+=2;if(hizliBonus)this.money(hizliBonus);found.push('2× Bakır kablo');this.pushPopup('★ Bakır kablo! +2 Metal',true,binX)}
       else if(jack===2){this.money(22+hizliBonus);bonus+=' + Unutulmuş bozukluk (₺'+(22+hizliBonus)+')';this.pushPopup('★ Bozukluk kesesi! +₺'+(22+hizliBonus),true,binX)}
       else{p.bag[2]++;if(hizliBonus)this.money(hizliBonus);found.push('Konserve çorba');this.pushPopup('★ Kapalı konserve çorba!',true,binX)}
     }
     // Cam / tıbbi atık kesik riski (İş eldiveni %100 korur!)
     const cutThreshold=bKind===4?32:18
     if(!hasGloves&&roll<cutThreshold){
       this.stat(4,-10);this.stat(2,-4)
       this.sound('warn')
       bonus+=' (Cam elini kesti!)'
       this.record('Çöp karıştırırken cam elini kesti.')
     }
   }else if(roll<22){
     const coins=3+(this.zone%5)
     this.money(coins)
     bonus+=' + ₺'+coins
   }
   const hyLoss=Math.round((deep?(hasGloves?4:9):(hasGloves?1:3))*(deep&&this.hasPerk('hizli_el')?0.55:1))
   this.stat(1,-hyLoss)
   this.xp(2,deep?5:3)
   if(!deep){
     const popTxt=found.length>3?found.slice(0,2).join(', ')+' +'+(found.length-2):found.join(', ')
     this.pushPopup('+'+popTxt,true,binX)
   }
   this.tell((deep?'Derin karıştırma: ':'Hızlı arama: ')+found.join(', ')+bonus+'.'+(hasGloves?' (Eldiven korudu)':''),!bonus.includes('kesti'))
   this.advance(deep?18:10)
   if(this.state!=='PLAYING')return true
   this.revision++
   this.save()
   return true
 }
 /** En yakın varil ateşinde ısınma veya kömür/ahşap/karton/kâğıtla ateşi harlama (T tuşu) */
 tendFire(){
   if(this.state!=='PLAYING'||this.p.ended||this.p.time>=1320)return false
   const p=this.p
   if(this.site!=='fire'){
     let bestDist=Infinity
     for(let z=0;z<BLOCK_COUNT;z+=3){
       const d=z*12+2.6-p.x
       if(Math.abs(d)<Math.abs(bestDist))bestDist=d
     }
     this.sound('tap')
     this.tell('En yakın varil ateşi '+(bestDist<0?'← ':'→ ')+Math.max(1,Math.round(Math.abs(bestDist)))+' m ileride.')
     return false
   }
   p.begging=false
   p.streetSleep=false
   const fuel=this.ecosystem.getFuel(this.zone)
   // Yakıt önceliği: Kömür (23) -> Ahşap (6) -> Karton (19) -> Kâğıt (4)
   const burnIdx=p.bag[23]>0?23:p.bag[6]>0?6:p.bag[19]>0?19:p.bag[4]>0?4:-1
   const fireX=this.zone*12+2.6
   if(fuel<35&&burnIdx<0){
     this.tell('Varil sönmek üzere! Çöpten karton/odun bul veya depodan kömür al.')
     return false
   }
   let stoked=false
   if(fuel<65&&burnIdx>=0){
     p.bag[burnIdx]--
     const power=burnIdx===23?95:burnIdx===6?58:burnIdx===19?45:28
     this.ecosystem.stokeBarrel(this.zone,power,burnIdx===23)
     stoked=true
     this.sound('stoke')
     this.pushPopup((burnIdx===23?'Kömür koru harlandı!':'Ateş harlandı')+' · −1 '+items[burnIdx],true,fireX)
   }else{
     this.sound('fire')
   }
   this.beginStreetAction()
   this.warmTimer=2.4
   p.wet.fill(0)
   p.cardboardWet=0
   this.stat(3,stoked?52:45)
   if(!stoked)this.pushPopup('+45 Sıcaklık · Kurudun!',true,fireX)
   if(p.health==='hypothermia'&&p.stats[3]>=35)this.setHealth('cold')
   this.tell(stoked?'Ateşi besledin; ellerin ısındı ve giysilerin tamamen kurudu.':'Varil ateşinde ısındın, giysilerin kurudu.',true)
   this.advance(25,true)
   if(this.state!=='PLAYING')return true
   this.revision++
   this.save()
   return true
 }
 get nearLitFire(){
   if(this.zone%3!==0)return false
   return Math.abs(this.offset-2.6)<3.4&&this.ecosystem.getFuel(this.zone)>8
 }
 get sheltered(){
   return Math.abs(this.offset)<1.95||this.site==='bus'
 }
 ending:Ending='room'
 get paths(){
   const p=this.p
   const worth=this.netWorth
   const owned=this.ownedBusinesses
   return [
     {id:'room',name:'Kendi odam',action:'Anahtarı teslim al · ₺1.500',cost:1500,
       progress:'₺'+p.cash+'/1.500 · Evrak '+Math.floor(p.docs)+'/100 · '+(p.job?'Düzenli iş':this.level(0)===5?'Usta zanaatkâr':'Düzenli iş veya 5. seviye zanaat gerekli'),
       ready:!this.hasHome&&p.cash>=1500&&p.docs>=100&&(p.job||this.level(0)===5)},
     {id:'shop',name:'Mahalle tamircisi',action:'Tamir dükkânı aç · ₺1.000',cost:1000,
       progress:'₺'+this.spendable+'/1.000 · Zanaat '+this.level(0)+'/3 · İtibar '+p.rep+'/4',
       ready:this.spendable>=1000&&this.level(0)>=3&&p.rep>=4},
     {id:'kitchen',name:'Mahalle sofrası',action:'Mahalle sofrasını kur · Ücretsiz',cost:0,
       progress:'Paylaşılan öğün '+p.meals+'/6 · İtibar '+p.rep+'/3',
       ready:p.meals>=6&&p.rep>=3},
     {id:'summit',name:'İstanbul’un Zirvesi',action:'Zirveye ulaş · İmparatorluk tacı',cost:0,
       progress:'Servet ₺'+worth.toLocaleString('tr-TR')+'/25.000 · İşletme '+owned+'/2 · '+(p.housing===3?'Boğaz Rezidansı ✓':'Boğaz Rezidansı gerekli')+' · İtibar '+p.rep+'/10',
       ready:worth>=25000&&owned>=2&&p.housing===3&&p.rep>=10}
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
 this.meta.bestWorth=Math.max(this.meta.bestWorth??0,this.netWorth)
 if(win){
   this.meta.wins++
   if(this.ending!=='room')this.meta[this.ending]++
 }
 this.sound(win?'win':'lose')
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
 const rainShield=(p.umbrella?0.18:1)*(p.bag[21]>0?0.65:1)*(this.sheltered&&!indoors?0.15:1)*(this.hasPerk('kuru_adim')?0.65:1)
 p.worn.forEach((on,i)=>{if(on){
 const shoeWearMult=i===1&&p.gearCond[1]<40?1.8:1
 p.wet[i]=clamp(p.wet[i]+v*(indoors?-17:this.weather?(3+this.weather*2)*rainShield*shoeWearMult:-4))
 if(!indoors&&this.weather&&i<3)p.gearCond[i]=clamp(p.gearCond[i]-v*1.4*(this.hasPerk('kuru_adim')?0.65:1))
 const condFactor=0.45+0.55*(p.gearCond[i]/100)
 insulation+=[.29,.13,.12,.18][i]*condFactor*(1-p.wet[i]/130)
 }})
 if(p.bag[22]>0)insulation+=0.06
 const maxWet=Math.max(...p.wet)
 // Aşamalı açlık ve susuzluk/enerji kaybı
 const heatMult=this.season==='summer'&&!indoors&&!p.umbrella?1.15:1
 this.stat(0,v*(l>=3?3.6:4.5)*(this.hasPerk('demir_mide')?0.82:1));this.stat(1,-v*2.8*heatMult)
 if(this.season==='summer'&&!indoors&&!p.umbrella)this.stat(4,-v*2.2)
 const insulationBonus=p.wardrobe===2?.14:p.wardrobe===1?.18:0
 const coldResist=(p.health==='cold'||p.health==='flu'?1.18:1)*(p.warmBuff>0?0.62:1)*(this.hasPerk('kis_kurdu')?0.70:1)
 if(p.warmBuff>0)p.warmBuff=Math.max(0,p.warmBuff-minutes)
 if(p.restedBuff>0)p.restedBuff=Math.max(0,p.restedBuff-minutes)
 const wetConductiveChill=!indoors&&maxWet>65?(maxWet-65)*0.08:0
 if(indoors)this.stat(3,v*5)
 else this.stat(3,-v*((7-this.feelsLike*.35)*(1-Math.min(.88,insulation+insulationBonus))+wetConductiveChill)*coldResist*(p.origin===1?1.25:1)*(l>=4 ? 0.8:1)*(p.heat ? 0.55:1))
 // Aşamalı sağlık & hastalık fiziği (Sağlıklı -> Üşütme -> Ağır Grip / Hipotermi / Gıda Zehirlenmesi)
 if(s[3]<=10){
   if(p.health!=='hypothermia')this.setHealth('hypothermia')
 }else if(p.health==='hypothermia'&&s[3]>=35){
   this.setHealth('cold')
 }else if(p.health==='healthy'&&s[3]<22&&maxWet>55){
   this.setHealth('cold')
   this.tell('Islak ve soğukta üşüttün! Sıcak çorba içip kurulanırsan geçer.')
 }else if(p.health==='cold'){
   if(s[3]>=72&&maxWet<20){
     p.healthTimer+=v
     if(p.healthTimer>=3.5){this.setHealth('healthy');this.tell('Sıcak ve kuru kaldığın için üşütmen geçti!',true)}
   }else if(s[3]<18){
     p.healthTimer+=v
     if(p.healthTimer>=2){this.setHealth('flu');this.tell('Üşütmen ağır gribe çevirdi! Halk Kliniği’nde tedavi olmalısın.')}
   }
 }else if(p.health==='poisoned'){
   p.healthTimer+=v
   this.stat(0,v*4);this.stat(4,-v*7);this.stat(1,-v*3.5)
   if(p.healthTimer>=5){this.setHealth('healthy');this.tell('Miden toparlandı, gıda zehirlenmesi geçti.',true)}
 }
 if(p.health==='flu'){
   this.stat(4,-v*3.5)
   if(s[4]>70)s[4]=70
 }
 p.sick=p.health!=='healthy'
 // 4 kademeli açlık + hastalık umut etkisi
 const hungerHope=s[0]>=98?14:s[0]>=90?8:s[0]>=75?2:0
 if(s[0]>=90)this.stat(4,-v*5)
 const healthHope=p.health==='hypothermia'?12:p.health==='flu'?4:p.health==='poisoned'?3:p.health==='cold'?1.5:0
 const crisisGuard=this.hasPerk('kriz_direnci')&&s[2]<35?0.55:1
 this.stat(2,-v*(1.2+hungerHope+(s[3]<10?12:0)+healthHope+(s[4]<2?4:0))*(p.dog ? 0.65:1)*crisisGuard)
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
 const isClinic=safe&&result.startsWith('Klinik')
 const isSoupShop=safe&&result.startsWith('Gece çorbacısı')
 const isHome=safe&&p.housing>=1&&!isClinic&&!isSoupShop&&!result.startsWith('Barınak')
 const isShelter=safe&&!isClinic&&!isSoupShop&&!isHome
 if(isShelter)this.bond(0,1)
 else if(isSoupShop)this.bond(2,1)
 else if(isClinic)this.bond(4,1)
 // Aynı gecenin kaydını açmak kayıp riskini yeniden belirlemez.
 const risk=((p.seed*48271+p.day*69621)%100003)/100003
 const theft=!safe&&!p.dog&&risk<.35?Math.min(35,p.cash):0
 const cold=safe?0:this.campCold.loss
 const hungerDelta=isClinic?5:isSoupShop?-15:safe?-35:12
 this.money(-theft);this.stat(4,safe?90:60);this.stat(0,hungerDelta);this.stat(3,(safe?60:-8-cold)+(this.level(2)>=5?15:0))
 if(safe){
   p.wet.fill(0)
   p.cardboardWet=0
   p.restedBuff=240
   if(p.health==='cold'||p.health==='hypothermia'||p.health==='poisoned')this.setHealth('healthy')
   if(isHome){
     this.stat(2,p.housing===3?22:14)
     this.stat(1,85)
   }else if(isClinic){
     this.stat(2,4)
   }else if(isSoupShop){
     this.stat(2,8)
   }else{
     this.stat(2,this.shelter.includes(3)?-4:12)
     if(this.shelter.includes(1))this.stat(1,75)
   }
 }
 if(!p.stats[2])return this.finish(false)
 p.summary=result+(p.delivery===-2?' · Teslimat tamamlandı.':p.delivery>=0?' · Paket zamanında teslim edilemedi.':'')+(theft?' · Gece ₺'+theft+' kaybettin.':p.dog?' · Dostun nöbet tuttu.':'')
 if(this.winter)p.summary+=' · '+(safe?(isHome?'Evde sıcak kaldın.':isClinic?'Klinik seni dondan korudu.':isSoupShop?'Gece çorbacısı seni dondan korudu.':'Barınak seni dondan korudu.'):this.winterNote)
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
   if(bonus){this.money(bonus);p.summary+=' · Kalıcı bonus ₺'+bonus}
   p.firstNight=false
 }
 this.sound('sleep')
 p.time=1380;p.ended=true;this.meta.best=Math.max(this.meta.best,p.day);this.meta.bestWorth=Math.max(this.meta.bestWorth??0,this.netWorth);this.go('DAY_SUMMARY');this.save()
 }
 morning(){
 const p=this.p
 if(!p.ended)return
 settleDay(this)
 p.cartShifts=0
 p.encounters=0
 p.fileRound=0
 p.sales.fill(0)
 this.street=new StreetLife()
 this.neighbourhood=new Neighbourhood()
 p.asked.fill(false)
 p.shared.fill(false)
 p.relationshipBase=p.relationships.slice();p.spent=0;p.journal.fill('');p.summary=''
 p.begging=false
 p.streetSleep=false
 p.cardboardCover=false
 p.zabitaHeat=Math.max(0,p.zabitaHeat-35)
 const passive=this.dailyPassiveIncome
 if(passive>0){
   p.bank+=passive
   this.meta.totalEarned=(this.meta.totalEarned??0)+passive
   const parts=businesses.map((b,i)=>p.businesses[i]?b.name+': +₺'+this.businessDailyProfit(i):'').filter(Boolean)
   if(p.rentals>0)parts.push('Kira ('+p.rentals+'): +₺'+(p.rentals*RENTAL_DAILY_INCOME))
   const bankInt=this.bankInterest(p.bank-passive)
   if(bankInt>0)parts.push('Faiz: +₺'+bankInt)
   p.dailyBizReport=parts.join(' · ')
   const incomeNote='İşletme, kira ve banka getirisi: +₺'+passive.toLocaleString('tr-TR')
   p.journal[p.journal.length-1]='06.00 · '+incomeNote
   this.tell(incomeNote,true)
 }else{
   p.dailyBizReport=''
 }
 // Sokak zulası yüksek nakit riski (> ₺250 tutulduğunda düşük keşfedilme riski — 20 evrakla banka hesabı önerilir!)
 if(p.stash>250&&(p.seed+p.day*13)%7===0){
   const lost=Math.max(15,Math.round((p.stash-250)*0.2))
   p.stash=Math.max(250,p.stash-lost)
   this.tell('Sokaktaki zuladan ₺'+lost+' eksilmiş! Büyük birikimi Banka Hesabına (20 evrak) aktar.')
   this.record('Sokak zulasından ₺'+lost+' kayboldu.')
 }
 // Esnaf veresiye borcu takibi (3 gün ödenmezse güven sıfırlanır)
 if(p.bakeryDebt>0){
   p.debtDays++
   if(p.debtDays>=3){
     p.relationships[2]=0
     p.rep=Math.max(0,p.rep-1)
     p.debtDays=0
     this.tell('Fırın veresiye borcu 3 gündür ödenmedi! Fırıncı güvenini kaybetti.')
     this.record('Fırın veresiyesi geciktiği için güven düştü.')
   }
 }else{
   p.debtDays=0
 }
 if(p.housing===2){
   const rent=housingTiers[2].dailyRent
   if(this.spend(rent)){
     p.rentDebt=0
   }else{
     p.rentDebt++
     if(p.rentDebt>=2){
       p.housing=0
       p.rentDebt=0
       this.tell('Kira iki gün ödenemediği için daireden ayrılmak zorunda kaldın.')
     }else{
       this.tell('Bugünkü ₺'+rent+' kira ödenemedi. Yarın ödemezsen evi kaybedebilirsin.')
     }
   }
 }else if(p.housing===1){
   p.housing=0
 }
 p.laleBreakfast=false
 if(p.catDecision&&p.laleTrust===-1){
   p.laleBreakfast=p.catDecision===1
   p.laleTrust=p.laleBreakfast?1:0
   const news=p.laleBreakfast?'Lale İskele’de ilk kapıya senin için simit bıraktı. Öğleden önce al.':'Tekir gece kendi dönmüş. Lale İskele’de ilk kapıda.'
   p.journal[p.journal.length-1]='06.00 · '+news
   this.tell(news,true)
 }
 p.day++;this.meta.daysSurvived=(this.meta.daysSurvived??0)+1;p.delivery=-1;p.time=360;p.ended=p.shift=p.free=p.tea=p.donated=false;p.pet=p.event=0;p.gigsDone=0;p.traysToday=0;p.earned=passive;p.base=p.xp.slice();p.searched.fill(false);this.begCallCooldown=0;this.begStreak=0;this.promiseCelebratedDay=0
 // 5 günde bir gerçekçi elektrik/doğalgaz/aidat faturası ve kademeli işletme belediye vergisi
 if(p.day>=5&&p.day%5===0){
   const housingBill=p.housing===3?380:p.housing===4?95:0
   const bizDaily=businesses.reduce((sum,_,i)=>sum+this.businessDailyProfit(i),0)
   const bizTax=Math.max(p.businesses.reduce((sum,lvl)=>sum+lvl*85,0),Math.round(bizDaily*0.65))
   const totalBill=housingBill+bizTax
   if(totalBill>0){
     if(this.spend(totalBill)){
       const note='Fatura & vergi günü: −₺'+totalBill.toLocaleString('tr-TR')
       this.record(note)
       p.dailyBizReport=(p.dailyBizReport?p.dailyBizReport+' · ':'')+note
     }else{
       const paid=Math.min(this.spendable,totalBill)
       if(paid>0)this.spend(paid)
       p.rep=Math.max(0,p.rep-1)
       const note='Fatura/vergi (₺'+totalBill+') tam ödenemedi! (−1 itibar)'
       this.record(note);this.tell(note)
     }
   }
 }
 // İşletme sahipleri için gerçek hayat sürprizleri (Gün 3+, her 3 günde bir)
 if(p.day>=3&&this.ownedBusinesses>0&&(p.seed+p.day)%3===0){
   const evIdx=(p.seed*3+p.day*7)%5
   if(evIdx===0){
     const cost=Math.min(this.spendable,140)
     if(cost>0)this.spend(cost)
     this.record('İşletme bakımı · Elektrik tesisatı onarıldı (−₺'+cost+')')
   }else if(evIdx===1){
     p.bank+=180;p.rep++
     this.record('Mahalle gazetesi işletmeni övdü! (+₺180 & +1 itibar)')
   }else if(evIdx===2){
     p.bank+=130
     this.record('Toptancı erken ödeme indirimi yaptı (+₺130)')
   }else if(evIdx===3){
     const cost=Math.min(this.spendable,110)
     if(cost>0)this.spend(cost)
     this.record('Rüzgârda dükkân tentesi tamir edildi (−₺'+cost+')')
   }else{
     p.bank+=150;this.stat(2,3)
     this.record('Eski bir sokak dostun müşteri getirdi (+₺150, +3 umut)')
   }
 }
 // Günlük şehir gündemini günlüğe yaz ve özel günlerde oyuncuyu uyar
 if(this.cityMood!=='normal'){
   this.record('Şehir gündemi · '+this.cityMoodInfo.name)
   if(!passive)this.tell('★ '+this.cityMoodInfo.name+' — '+this.cityMoodInfo.desc,true)
 }
 if(p.dog){
   p.dogHunger=clamp((p.dogHunger??0)+(this.hasPerk('sadik_yoldas')?16:28))
   if(p.dogHunger>=85)this.tell('Dostun acıktı! Çantandan bir simit veya ekmek paylaş.')
 }
 this.ecosystem.reset(this.weather>=2?0.45:this.winter>=3?0.18:0)
 if(this.hasHome){
   if(this.furnished(0))p.restedBuff=360
   if(this.furnished(2))this.stat(0,-20)
   if(this.furnished(3))this.stat(2,5)
   if(this.furnished(5))p.warmBuff=Math.max(p.warmBuff,90)
 }
 if(p.broadcast.length===3){
   if(p.broadcast[2]==='A'){this.stat(0,-15);this.stat(3,5)}
   else this.money(8)
   this.record('İskele FM · '+this.transmission!.benefit)
 }else if(p.airDay===p.day){
   this.record('İskele FM · Barınakta ilk yayın hazır.')
   this.tell('İskele FM · İlk yayın için barınağa uğra.',true)
 }
 applyMorning(this)
 if(!p.stats[2])return this.finish(false)
 this.neighbourhood.arrangeVisit(this)
 const news=morningNews(this)
 if(news){this.record(news);this.tell(news,this.p.previousTask>0)}
 this.checkTierUp();this.checkPerks();this.go('PLAYING')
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
 private readonly ecoInput:ActorInput={
   dt:0,playerX:0,playerSpeed:0,playerCash:0,hasDog:false,
   begging:false,sleeping:false,sheltered:false,isLitSpot:true,zabitaHeat:0,
   minutes:0,weather:0,temp:10,wetness:0,winter:0,cars:[],walkers:[]
 }
 private readonly ecoCallbacks:ActorCallbacks={
   onOfficerApproach:(ox,wasSleeping)=>{
     this.sound('whistle')
     this.pushPopup('Zabıta yaklaşıyor!',false,ox)
     this.tell(wasSleeping?'⚠ Zabıta fenerle yaklaşıyor! [G] ile kalkıp uzaklaşırsan ceza yemezsin!':'⚠ Zabıta devriyesi yaklaştı! [B] ile toplanıp uzaklaşırsan kurtulursun!')
     this.revision++
   },
   onThiefNear:(tx)=>{
     this.sound('alert')
     this.pushPopup('⚠ Şüpheli ayak sesi!',false,tx)
     this.tell(this.p.streetSleep?'⚠ Karanlıkta biri yaklaşıyor! Hemen [G] ile kalkıp hareket et!':'⚠ Yakında yankesici dolaşıyor! Hareket et veya ışıklı alana geç!')
     this.revision++
   },
   onOfficerWarn:(ox,wasSleeping)=>{
     const p=this.p
     this.sound('whistle')
     if(wasSleeping){
       p.streetSleep=false;p.cardboardCover=false
       this.pushPopup('Zabıta uyandırdı!',false,ox)
       this.tell('Gece bekçisi fenerle uyandırdı: "Dükkân önünde yatmak yasak, geç başka köşeye!"')
     }else{
       p.begging=false
       const fine=p.zabitaHeat>=85?Math.min(Math.floor(p.cash*.2),40):0
       if(fine>0){this.money(-fine);this.addCrime(12)}
       p.zabitaHeat=Math.max(15,p.zabitaHeat-45)
       this.pushPopup(fine?'Zabıta −₺'+fine:'Zabıta uyarısı!',false,ox)
       this.tell('Zabıta devriyesi yaklaştı! '+(fine?'₺'+fine+' ceza kesildi. ':'')+'Bir süre başka blokta bekle.')
     }
     this.record('Zabıta devriyesi uyardı.')
     this.revision++;this.save()
   },
   onThiefSteal:(tx)=>{
     const p=this.p
     this.sound('alert')
     p.streetSleep=false;p.cardboardCover=false
     const stolen=Math.min(p.cash,14+(p.day*7)%18)
     if(stolen>0){
       this.money(-stolen)
       this.stat(2,-5)
       if(!p.stats[2]){this.finish(false);return}
       this.pushPopup('Yankesici −₺'+stolen+'!',false,tx)
       this.tell('Dalgın anında bir yankesici cebinden ₺'+stolen+' kaptı! Paranı zulaya veya bankaya koy.')
       this.record('Yankesici ₺'+stolen+' çaldı.')
     }else{
       this.pushPopup('Yankesici boş döndü!',true,tx)
       this.tell('Bir yankesici cebini yokladı ama nakit bulamayıp kaçtı.')
     }
     this.revision++;this.save()
   },
   onThiefScared:(tx,byDog)=>{
     this.sound('tap')
     this.pushPopup(byDog?'Dostun hırsızı kovaladı!':'Yankesici kaçtı!',true,tx)
     this.tell(byDog?'Sadık dostun hırlayarak yaklaşan yankesiciyi kaçırdı!':'Hareketlenince yaklaşan yankesici telaşla kaçtı.',true)
     this.revision++
   },
   onCarSplash:(cx)=>{
     const p=this.p
     this.sound('splash')
     p.wet[0]=clamp(p.wet[0]+10)
     p.wet[1]=clamp(p.wet[1]+16)
     this.stat(1,-3);this.stat(3,-2)
     this.pushPopup('Araç su sıçrattı!',false,cx)
     this.tell('Hızlı geçen araç su birikintisinden üstüne çamur sıçrattı! Yağmurda saçak altına çekil.')
     this.revision++
   }
 }
 private step(dt:number){
 this.noticeTime-=dt;this.glow=Math.max(0,this.glow-dt)
 if(this.state==='BUILDING_MODAL'){this.activities.tick(this,dt);return}
 if(this.state==='MINIGAME'){
 const m=this.mini;m.time+=dt
 if(m.time+1e-9>=(m.type?8:12)){
 const ok=m.type?m.hits>=3:m.hits>0
 const extra=m.type&&ok?Math.max(0,m.hits-3):0
 const extraPay=extra*(this.hasPerk('usta_tamirci')?14:8)
 if(m.type&&ok){
   this.p.bag[m.type]++
   if(m.type===11&&this.p.bag[14])this.p.bag[14]--
   this.xp(0,20+extra*4)
   if(extra>0)this.money(extraPay)
 }
 if(!m.type){this.xp(1,m.hits*2);this.wear(11,10)}
 this.tell(m.type?(ok?items[m.type]+' onarıldı.'+(extra?' Ustalık bonusu: +₺'+extraPay+' & +'+(extra*4)+' XP!':''):'Onarım tutmadı. Parçalar kullanıldı.'):m.hits+' doğru nota',ok)
 this.p.mini=newMini()
 this.go('PLAYING');this.advance(m.type?40:30);this.save()
 }
 return
 }
 if(this.state!=='PLAYING')return
 const p=this.p
 const load=Math.min(1,Math.max(0,this.weight/this.capacity-1))
 const input=Number.isFinite(this.axis)?Math.max(-1,Math.min(1,this.axis)):0
 // A held direction from the approach must not cancel F/T on the very next tick.
 if(Math.sign(input)!==this.heldActionAxis||!(this.rummageTimer||this.warmTimer))this.heldActionAxis=0
 const manual=this.heldActionAxis?0:input
 if(manual)this.stopWalking()
 if(p.begging&&(manual||this.walkingTo!==null)){p.begging=false;this.revision++}
 if(p.streetSleep&&(manual||this.walkingTo!==null)){p.streetSleep=false;p.cardboardCover=false;this.revision++}
 this.rummageTimer=Math.max(0,this.rummageTimer-dt)
 this.warmTimer=Math.max(0,this.warmTimer-dt)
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
 if(direction||p.streetSleep||p.begging)this.rummageTimer=this.warmTimer=0
 const fast=this.running&&p.stats[4]>12&&!(p.bag[25]>0&&this.weight>14)
 const hungerSpeed=this.hungerTier>=3?0.72:this.hungerTier===2?0.84:1
 const healthSpeed=p.health==='hypothermia'?0.6:p.health==='flu'?0.76:p.health==='cold'||p.health==='poisoned'?0.9:1
 const footing=(1-this.traffic.wetness*(this.temp<=0?.16:.06))*(p.stats[3]<20 ? 0.82:1)*healthSpeed*hungerSpeed
 const autoBrisk=this.walkingTo!==null&&!fast&&p.stats[4]>=15
 const speedPerk=this.hasPerk('istanbul_gezgin')?1.10:1
 const topSpeed=(p.stats[4]<5?1.7:fast?8.4:autoBrisk?6.4:5.3)*(1-.25*load)*footing*speedPerk
 const desired=this.walkingTo===null?topSpeed:Math.min(topSpeed,Math.abs(remaining)*12+.35)
 this.speed+=(direction*desired-this.speed)*(direction?.34:.45)
 const previous=p.x
 p.x=clamp(p.x+5+this.speed*dt,STREET_END+5)-5
 if(this.walkingTo!==null&&(Math.abs(remaining)<.04||remaining*(this.walkingTo-p.x)<=0)){
   p.x=this.walkingTo
   const guided=this.guided,home=this.walkingHome,venue=this.destinationVenue
   this.stopWalking()
   if(venue!==null){
     this.activities.enter(this,venue);this.save();return
   }
   if(guided&&this.site==='door'){
     p.visited[this.zone]=true
     this.panel=home?'home':'door';this.go('BUILDING_MODAL');this.save();return
   }
 }
 if(p.x===previous && (p.x===-5||p.x===STREET_END))this.speed=0
 if(Math.abs(this.speed)>.12&&!p.begging&&!p.streetSleep){
   const step=Math.floor(this.steps)
   this.steps+=Math.abs(p.x-previous)/1.2
   if(Math.floor(this.steps)>step)this.sound('step')
 }
 p.visited[this.zone]=true
 if(!p.discovered[this.district]){
   p.discovered[this.district]=true
   this.record('Yeni bir mahalle keşfettin.');this.stat(2,3)
 }
 if(Math.abs(p.x-previous)>2*dt){
   const hungerEffort=this.hungerTier>=1?1.25:1
   const restedMult=p.restedBuff>0?0.85:1
   this.stat(4,-dt*(1+load)*(fast?2:1)*hungerEffort*restedMult*(this.level(2) ? 0.8:1)*(p.sick?1.5:1))
   this.xp(2,dt*.5)
   if(this.weather>=1&&p.worn[1]){
     p.gearCond[1]=clamp(p.gearCond[1]-dt*0.08)
     if(fast&&!this.sheltered&&p.gearCond[1]<45){
       const prevBootWet=p.wet[1]
       p.wet[1]=clamp(p.wet[1]+dt*4.5)
       if(prevBootWet<75&&p.wet[1]>=75){
         this.pushPopup('Ayakkabın su aldı!',false)
         this.tell('Yıpranmış ayakkabın su birikintisinde su aldı! Tezgâhta bantla yamala veya ateşte kurut.')
       }
     }
   }
 }
 else if(p.streetSleep){
   // GERÇEK DÜNYA TERMAL FİZİĞİ: Hava sıcaklığı (feelsLike), ıslak zemin soğuğu, karton ıslanması/parçalanması, uyku tulumu & varil yakıtı!
   const hasSleepBag=p.bag[24]>0
   const hasTarp=p.bag[21]>0
   const exposedRain=this.weather>=1&&!this.sheltered
   if(p.cardboardCover&&!hasSleepBag){
     if(exposedRain){
       const prevWet=p.cardboardWet
       const soakRate=(this.weather>=2?9:13)*(hasTarp?0.25:1)
       p.cardboardWet=clamp(p.cardboardWet+dt*soakRate)
       if(prevWet<60&&p.cardboardWet>=60){
         this.pushPopup('Karton ıslandı!',false)
         this.tell('Karton yağmurdan hamurlaşmaya başladı — soğuğu artık kesmiyor!')
       }
       if(p.cardboardWet>=100){
         if(p.bag[19]>0)p.bag[19]--
         p.cardboardWet=0
         p.cardboardCover=p.blanket||p.bag[19]>0
         this.pushPopup('Karton parçalandı!',false)
         this.tell('Islak karton dağıldı! Kuru bir saçak altı, ateş veya uyku tulumu bul.')
         this.revision++
       }
     }else if(p.cardboardWet>0){
       p.cardboardWet=Math.max(0,p.cardboardWet-dt*(this.nearLitFire?16:2))
     }
   }
   const wetGround=this.traffic.wetness>0.25||this.ecosystem.snowDepth>0.15
   const baseGround=(wetGround?2.6:1.3)*(this.onBench?0.40:1)
   const groundMit=hasSleepBag?0.85:p.cardboardCover?0.58*(1-p.cardboardWet/115):0
   const groundLoss=baseGround*(1-groundMit)
   const coldSev=Math.max(0.2,(15-this.feelsLike)*0.16)
   const maxWet=Math.max(...p.wet)
   const soakChill=maxWet>60?(maxWet-60)*0.035:0
   let coverIns=0
   if(p.worn[0])coverIns+=0.15*(0.45+0.55*p.gearCond[0]/100)*(1-p.wet[0]/125)
   if(p.worn[2])coverIns+=0.08*(1-p.wet[2]/125)
   if(p.blanket&&p.worn[3])coverIns+=0.24*(1-p.wet[3]/125)
   if(hasSleepBag)coverIns+=0.34
   else if(p.cardboardCover)coverIns+=0.16*(1-p.cardboardWet/105)
   if(p.bag[22]>0)coverIns+=0.05
   coverIns=Math.min(0.84,Math.max(0,coverIns))
   const fireFuel=this.nearLitFire?this.ecosystem.getFuel(this.zone)/100:0
   const fireWarm=fireFuel>0.08?0.9+fireFuel*2.9:0
   const nearCat=this.street.cats.some(c=>Math.abs(c.x-p.x)<3.2)
   const catWarm=nearCat?0.35:0
   const sleepQuality=(hasSleepBag?4.5:p.cardboardCover?(p.cardboardWet>60?2.3:3.8):2.0)+(this.onBench?0.8:0)
   const sleepCap=hasSleepBag?90:this.onBench?82:72
   if(p.stats[4]<sleepCap)p.stats[4]=Math.min(sleepCap,p.stats[4]+dt*sleepQuality)
   this.stat(3,dt*(fireWarm+catWarm-(coldSev+groundLoss+soakChill)*(1-coverIns)))
   if(wetGround&&!hasSleepBag&&!hasTarp&&!this.nearLitFire){
     p.wet[0]=clamp(p.wet[0]+dt*(p.cardboardCover?0.65:2.2))
   }
   if(nearCat)this.stat(2,dt*0.35)
   if(p.stats[3]<26&&p.health==='healthy'){
     this.setHealth('cold')
     this.pushPopup('Üşütmeye başladın!',false)
     this.tell('Soğuk zeminde uzun süre yattın — üşüttün! Ateş veya sıcak çorba bul.')
   }
   if(p.stats[3]<=10&&p.health!=='hypothermia'){
     this.setHealth('hypothermia')
     this.pushPopup('⚠ Hipotermi!',false)
     this.tell('Vücut ısın kritik seviyede! Hemen kalkıp ateş veya sıcak bir mekân bul!')
   }
 }
 else if(!p.sick)this.stat(4,dt*.25)
 if(this.nearLitFire&&!p.streetSleep){
   this.stat(3,dt*0.85)
   p.wet.forEach((v,idx)=>{p.wet[idx]=Math.max(0,v-dt*2.0)})
   if(p.cardboardWet>0)p.cardboardWet=Math.max(0,p.cardboardWet-dt*4)
 }
 this.advance((p.streetSleep?dt*6:dt)/60,false)
 this.traffic.step(dt,p.x,40,p.time,this.weather,this.sound,this.street.walkers,!this.exposed,this.temp<=0)
 this.syncService()
 this.street.update(dt,p.x,p.catDecision,this.weather,this.traffic.cars)
 this.neighbourhood.update(this)
 const ei=this.ecoInput
 ei.dt=dt;ei.playerX=p.x;ei.playerSpeed=this.speed;ei.playerCash=p.cash;ei.hasDog=p.dog
 ei.begging=p.begging;ei.sleeping=p.streetSleep;ei.sheltered=this.sheltered;ei.isLitSpot=this.isLitSpot;ei.zabitaHeat=p.zabitaHeat
 ei.minutes=p.time;ei.weather=this.weather;ei.temp=this.temp;ei.wetness=this.traffic.wetness
 ei.winter=this.winter;ei.cars=this.traffic.cars;ei.walkers=this.street.walkers
 this.ecosystem.update(ei,this.ecoCallbacks)
 this.stepBegging(dt)
 this.checkDailyCelebration()
 this.autosave+=dt
 if(this.autosave>=10&&this.state==='PLAYING'){this.autosave=0;this.save()}
 }
 launch(type:number){
 if(![0,9,10,11,12].includes(type)||this.state==='MINIGAME'||this.p.ended)return
 this.p.mini=newMini(type);this.go('MINIGAME');this.save()}
 get cursor(){return (this.mini.time%(this.mini.type?1:1.2))/(this.mini.type?1:1.2)}
 get width(){
   const base=this.mini.type?(this.level(0)>=2 ? 0.22:.15)*(this.hasPerk('usta_tamirci')?1.18:1):(this.level(1)>=2 ? 0.2:.14)
   return base*(this.p.restedBuff>0?1.1:1)*(this.hungerTier>=2?0.88:1)
 }
 tap(){
 if(this.state!=='MINIGAME')return
 const m=this.mini,id=Math.floor(m.time/(m.type?1:1.2))
 if(m.last===id)return
 m.last=id
 if(Math.abs(this.cursor-.5)>this.width){m.combo=0;this.miniFeedback='miss';this.miniFeedbackSeq++;this.sound('miss');this.save();return}
 m.hits++;m.combo++;this.glow=.5;this.miniFeedback='hit';this.miniFeedbackSeq++;this.sound(m.type?'repair':'guitar')
 if(!m.type){
   const l=this.level(1),crowdBonus=m.combo>=3?3:0
   const n=Math.floor((5+(l?2:0)+(l>=5?5:0)+m.combo+crowdBonus)*(this.p.origin===1?1.5:1))
   this.money(n);this.stat(2,l>=3?2:1)
   this.tell((crowdBonus?'♪ Alkış! ':'')+'+₺'+n+'  ×'+m.combo,true)
 }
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
 cartAt(zone:number){return streetCart(zone,this.p.time)}
 shopAt(zone:number){return place(zone,this.p.seed)}
 get cart(){return this.cartAt(this.zone)}
 get cartWorked(){return !!(this.p.cartShifts & (1<<this.district))}
 private shiftRound=0
 private shiftCorrect=0
 private tips=0
 get order(){
   const cart=this.cart
   if(!cart||this.panel!=='serve'||this.state!=='BUILDING_MODAL'||this.site!=='cart'||!this.cartWorked||this.shiftRound>=3)return
   const n=this.p.seed+this.p.day*5+this.zone*7+this.shiftRound*11
   const food=1+n%2, drink=1+Math.floor(n/3)%2
   const paid=food*cart.price+drink*4<20?20:50
   const change=paid-food*cart.price-drink*4
   const amounts=[change,change+4,change>=3?change-3:change+7]
   const offset=(n+Math.floor(n/5))%3
   return {food,drink,paid,change,round:this.shiftRound,tips:this.tips,
     options:amounts.map((_,i)=>amounts[(i+offset)%3])}
 }
 startCart(){
   if(this.state!=='BUILDING_MODAL'||this.panel!=='cart'||this.site!=='cart'||this.cartWorked||this.p.time>1240)return
   this.p.cartShifts|=1<<this.district
   this.shiftRound=this.shiftCorrect=this.tips=0
   this.panel='serve'
   this.revision++
   this.save()
 }
 serve(round:number,amount:number){
   const order=this.order
   if(!order||round!==order.round||!order.options.includes(amount))return
   const correct=amount===order.change
   const tipBonus=correct?((this.hasPerk('hesap_uzmani')?3:0)+(this.cityMood==='market'?2:0)):0
   const tipEarned=correct?4+tipBonus:0
   if(correct){this.tips+=tipEarned;this.shiftCorrect++;this.p.changeToday++}
   this.money(4+tipEarned)
   this.sound(correct?'coin':'miss')
   this.shiftRound++
   this.revision++
   const note=correct?'Doğru · ₺4 ücret + ₺'+tipEarned+' bahşiş':'Para üstü ₺'+order.change+' olacaktı · ₺4 ücret'
   this.record(note)
   this.advance(6)
   if(this.state!=='BUILDING_MODAL')return
   if(this.shiftRound===3){
     const perfect=this.shiftCorrect===3
     if(perfect)this.p.rep++
     const result='Tezgâh · ₺'+(12+this.tips)+' kazandın'+(perfect?' · +1 itibar':'')
     this.record(result)
     this.pushPopup('Tezgâh +₺'+(12+this.tips),true)
     this.tell(note+' · '+result,true)
     this.go('PLAYING')
   }else this.save()
 }
 get site(){
   if(this.zone===0&&this.offset>=4)return 'pier'
   if(this.offset>=4&&this.storeId>=0&&this.p.businesses[this.storeId])return 'store'
   if(this.atStop&&this.p.x< -3.6)return 'stop'
   if(isStop(this.zone)&&this.offset< -4.35)return 'bus'
   if(this.offset<=-1.55&&this.offset>=-3&&this.cart)return 'cart'
   return Math.abs(this.offset)<1.55?'door':this.offset< -2.1?'bin':this.offset>2.1?['fire','bench','work'][this.zone%3]:''
 }
 companionActions():Action[]{
   const p=this.p,a:Action[]=[]
   if(p.bag[11])a.push(['Müzik yap',()=>{this.stat(4,this.level(1)>=4?-4:-10);this.launch(0)}])
   if(p.dog)a.push(['Dostunu sev'+(p.dogBond>=1&&p.dogScavengeDay!==p.day&&(p.dogHunger??0)<80?' & koklat':''),()=>{
     if(p.dogBond>=1&&p.dogScavengeDay!==p.day&&(p.dogHunger??0)<80){
       p.dogScavengeDay=p.day
       const baseFind=14+((p.seed+p.day*11+p.dogBond*5)%15)
       const find=Math.round(baseFind*(this.hasPerk('sadik_yoldas')?1.5:1))
       this.money(find)
       this.stat(2,6)
       this.sound('coin')
       this.pushPopup('♥ Dostun +₺'+find+' koklayıp buldu!',true)
       this.tell('♥ Dostun kaldırım kenarında unutulmuş ₺'+find+' koklayıp sana getirdi!',true)
       this.record('Sadık dostun sokakta ₺'+find+' buldu.')
       this.save()
     }else if(p.time>=p.pet){p.pet=p.time+90;this.stat(2,8);this.tell('♥ Dostun kuyruğunu salladı.',true);this.sound('guitar')}
     else this.tell('Dostun yanında güvende (Tokluk %'+(100-(p.dogHunger??0))+' · Bağ '+p.dogBond+'/5).')
     this.go('PLAYING')
   }])
   return a
 }
 nearby():Action[]{
 const p=this.p,a:Action[]=[]
 const open=(id:string)=>{this.panel=id;this.go('BUILDING_MODAL')}
 if(p.begging)a.push([this.begCallCooldown>0?'Seslen ('+Math.ceil(this.begCallCooldown)+' sn)':'Seslen / Teklif et',()=>this.callOut()])
 if(p.streetSleep)a.push(['45 dk kestir',()=>this.napStreet()])
 if(this.site==='pier')a.push(['Balık tut',()=>this.activities.enter(this,-1)])
 if(this.site==='store')a.push(['Dükkânıma gir',()=>this.activities.enter(this,this.storeId)])
 if(this.site==='stop')a.push(['Lale ile konuş',()=>open('cat')])
 if(this.site==='bus'){
   a.push(['Haritayı aç',()=>{this.panel='map';this.go('PAUSED')}])
   if(!p.searched[this.zone])a.push(['Çöpü incele',()=>open('bin')])
 }
 if(this.site==='door'){
   if(p.homeZone===this.zone&&this.destination!==this.building)a.push(['Evime gir',()=>this.returnHome()])
   else a.push([this.destination===this.building?'Teslim et':'Konuş',()=>open('door')])
 }
 if(this.site==='cart')a.push([this.cart!.food+' tezgâhı',()=>open('cart')])

 if(this.site==='bin'&&!p.searched[this.zone])a.push(['Çöpü incele',()=>open('bin')])
 if(this.site==='fire'){
   const fuel=this.ecosystem.getFuel(this.zone)
   const burnIdx=p.bag[23]>0?23:p.bag[6]>0?6:p.bag[19]>0?19:p.bag[4]>0?4:-1
   a.push([fuel<65&&burnIdx>=0?'Ateşi besle (−1 '+items[burnIdx]+') & ısın':'Ateşte ısın',()=>this.tendFire()])
   if(this.nearLitFire&&p.bag[20]>0)a.push(['Bayat yemeği ısıt & ye',()=>this.heatStaleFood()])
 }
 if(this.site==='bench')a.push(['Bankta dinlen',()=>open('bench')])
 if(this.site==='work')a.push(['Tamir tezgâhı',()=>open('work')])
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
 const add=(name:string,mins:number,fn:()=>void,reason='',keepOpen=false)=>a.push([name+(mins?' · '+mins+' dk':''),()=>{
 if(reason || revision!==this.revision || p!==this.p || (this.state!=='BUILDING_MODAL'&&this.state!=='BAG'))return
 this.record(name)
 fn()
 if(this.indoorsAtHome)return
 if(this.state==='BUILDING_MODAL'||this.state==='BAG'){
   if(keepOpen){
     this.shopReceipt='✓ '+name+' · Nakit ₺'+p.cash.toLocaleString('tr-TR')
     if(mins>0)this.advance(mins,indoors)
     if(this.state==='BUILDING_MODAL'){this.revision++;this.save()}
   }else{
     if(this.panel!=='shiftEvent')this.go('PLAYING')
     if(mins>0){this.advance(mins,indoors);this.save()}
     if(this.panel==='shiftEvent')this.revision++
   }
 }
 },reason])
 const price=(n:number)=>p.cash<n?'Bakiye yetersiz':''
 if(this.panel==='cart'&&this.site==='cart'&&this.cart){
   const cart=this.cart
   add(cart.drink+' iç · ₺4 · 45 dk soğuk koruması',3,()=>{
     this.money(-4);this.stat(3,12);p.warmBuff=Math.max(p.warmBuff,48);this.sound('eat');this.tell('İçin ısındı · +12 sıcaklık',true)
   },price(4))
   const meal=cart.price===6?22:32
   add(cart.food+' ye · ₺'+cart.price+' · −'+meal+' açlık',4,()=>{
     this.money(-cart.price);this.stat(0,-meal);this.sound('eat');this.tell(cart.food+' yedin.',true)
   },price(cart.price))
   a.push(['Kasaya geç · 18 dk · ₺12–24',()=>this.startCart(),this.cartWorked?'Bugün bu mahallede çalıştın':p.time>1240?'Kapanışa az kaldı':''])
   return a
 }
 if(this.state==='NIGHT_EVENT'){
 if(p.housing>=1){
   const home=housingTiers[p.housing]
   a.push(['Evine dön ve güvenle uyu · '+home.name+' · Tam sıcaklık & duş',()=>{
     if(revision!==this.revision||this.state!=='NIGHT_EVENT'||p!==this.p)return
     this.rest(true,home.name+' · Huzurlu bir gece')
   }])
 }else if((p.crime??0)>=25){
   a.push(['Zabıta noktasına teslim ol · Sicil −%50 · Sıcak ve güvenli gece',()=>{
     if(revision!==this.revision||this.state!=='NIGHT_EVENT'||p!==this.p)return
     p.crime=Math.max(0,(p.crime??0)-50)
     this.rest(true,'Zabıta noktasında güvenli bir gece · Sicil hafifledi')
   }])
 }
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
 if(this.panel==='bin'){
   add('Hızlı göz at · Güvenli, düşük kirlenme',0,()=>{this.go('PLAYING');this.rummageBin(false)})
   add('Derin karıştır · 2× hurda'+(b[22]?' (Eldivenli güvenli)':' · Kesik & kirlenme riski'),0,()=>{this.go('PLAYING');this.rummageBin(true)})
   return a
 }
 if(this.panel==='bench'){
 add('Banka uzan & yat · Yerden yüksek (%60 daha az soğuk)',0,()=>{this.go('PLAYING');this.toggleStreetSleep()})
 add('Kısa soluklan · +25 dayanıklılık',30,()=>this.stat(4,25+(this.level(2)>=2?10:0)))
 add('Gazete oku & dinlen · +45 dayanıklılık, +3 umut',60,()=>{this.stat(4,45+(this.level(2)>=2?10:0));this.stat(2,3)})
 add('Uzun mola · +80 dayanıklılık',120,()=>this.stat(4,80+(this.level(2)>=2?10:0)))
 return a
 }
 if(this.panel==='work'){
 const wornSlot=p.gearCond.findIndex((c,idx)=>idx<3&&c<80)
 if(wornSlot>=0){
   add('Yıpranan '+['paltoyu','ayakkabıyı','bereyi'][wornSlot]+' yamala · 1 bant (+%65 kondisyon)',15,()=>{this.repairGear(wornSlot)},!b[7]?'1 bant gerekli':'')
 }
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
 const closeH=this.hasPerk('barinak_mudavimi')?21.5:21
 const fullReason=this.shelterFull?'Kış yoğunluğu: Yataklar doldu (19.30 öncesi gel veya 3 itibar)':''
 add('Gecele ve çorba iç',0,()=>{p.journal[p.journal.length-1]=clock(p.time)+' · Barınakta sıcak çorba içip geceledin.';this.rest(true,'Barınakta sıcak bir gece')},h<17||h>=closeH?'Giriş 17.00–'+(closeH>21?'21.30':'21.00'):fullReason?fullReason:p.dog&&!t.includes(0)?'Bu barınak hayvan kabul etmiyor':t.includes(2)&&s[1]<40?'Denetim için 40 hijyen gerekli':'')
 if((this.hasResidency||this.hasPerk('barinak_mudavimi'))&&!p.free&&h<12){
   add('İkametgâh sabah simidi · Ücretsiz',3,()=>{b[0]++;p.free=true;this.tell('Barınak ikametgâhı sayesinde taze sabah simidini aldın!',true)})
 }
 if(h<17&&p.shift)add('Akşamı bekle · 17.00’ye kadar dinlen',Math.ceil(1020-p.time),()=>this.stat(4,25))
 if(s[4]<30)add('Kısa mola · +40 dayanıklılık',45,()=>this.stat(4,40),h>=closeH?'Barınak kapandı':'')
 break}
 case 1:{
 const l=this.level(3)
 const studMult=(p.origin===3?0.75:1)*(this.hasPerk('azimli_ogrenci')?1.25:1)
 if(p.fileRound<3&&p.docs<100)a.push(['Evrak masası · '+(3-p.fileRound)+' dosya · 12 dk/dosya',()=>{
   if(this.state!=='BUILDING_MODAL'||this.panel!=='door'||this.revision!==revision||this.building!==1||
     this.site!=='door'||p.stats[1]<35||p.time+12>=1320)return
   this.fileReceipt='';this.panel='files';this.revision++
 },s[1]<35?'35 hijyen gerekli':p.time+12>=1320?'Yarın tekrar gel':''])
 add('Ders çalış · +'+Math.round((l?15:12)*(this.hasPerk('azimli_ogrenci')?1.25:1))+' evrak'+(p.origin===3?' × 0,75':''),l>=3?45:60,()=>{this.bond(1,1);this.xp(3,12);p.docs=clamp(p.docs+(l?15:12)*studMult);this.stat(3,22);if(l===5)this.stat(2,5);this.checkPerks()},s[1]<35?'Önce klinikteki lavaboya uğrar mısın? En az 35 hijyen gerekiyor.':'')
 if(p.docs<90)add('Yoğun etüt · +'+Math.round((l?30:24)*(this.hasPerk('azimli_ogrenci')?1.25:1))+' evrak'+(p.origin===3?' × 0,75':''),l>=3?80:95,()=>{this.bond(1,1);this.xp(3,22);p.docs=clamp(p.docs+(l?30:24)*studMult);this.stat(3,30);this.stat(4,-6);if(l===5)this.stat(2,6);this.checkPerks()},s[1]<35?'En az 35 hijyen gerekli':p.time+(l>=3?80:95)>=1320?'Bugün için geç oldu':s[4]<12?'Biraz dinlenmen gerek':'');break}
 case 2:{
 const closingSale=h>=19&&h<20
 const areaDelta=this.districtEconomy.foodDelta+(this.cityMood==='inflation'?2:this.cityMood==='solidarity'?-2:0)
 ;[8,12,18].forEach((base,i)=>{
 const eveDisc=closingSale&&i<2?2:0
 const cost=Math.max(3,base+areaDelta-(p.relationships[2]>=3?2:0)-eveDisc)
 add(items[i]+(eveDisc?' (Akşam indirimi)':'')+' · ₺'+cost,5,()=>{this.money(-cost);b[i]++},h>=20?'Satış 20.00’de biter':price(cost),true)})
 const trayPay=35+(this.hasPerk('gece_kusu')&&p.time>=1140?18:0)
 const traysLeft=Math.max(0,3-(p.traysToday??0))
 const firstTray=!(p.traysToday??0)
 add('Tepsi taşı · +₺'+trayPay+(firstTray?', +1 itibar':'')+(traysLeft<3?' ('+traysLeft+'/3)':''),50,()=>{this.bond(2,1);this.money(trayPay);if(firstTray)p.rep++;p.traysToday=(p.traysToday??0)+1;this.stat(4,-12);this.xp(2,8);this.pushPopup('Tepsi +₺'+trayPay,true);this.tell('Sıcak tepsileri taşıdın · +₺'+trayPay+(firstTray?' · +1 itibar':''),true);this.checkTierUp();this.checkPerks()},traysLeft<=0?'Bugünkü fırın tepsileri bitti (günde 3 kez)':s[4]<12?'Dinlenmen gerek':h>=20?'Mesai bitti':this.hungerTier>=3?'Açlıktan başın dönüyor, önce bir şey ye':'')
 add('Artan çorbayı al',5,()=>{b[2]++;p.free=true},p.free?'Bugünkü payını aldın':p.rep<2?'2 itibar gerekli':h<20||h>=21?'20.00–21.00 arasında':'',true)
 const breadUnit=Math.max(3,12+areaDelta-(p.relationships[2]>=3?2:0)-(closingSale?2:0))
 const soupUnit=Math.max(3,18+areaDelta-(p.relationships[2]>=3?2:0))
 const bundleCost=Math.max(12,breadUnit*2+soupUnit-4)
 add('Erzak paketi (2 Ekmek + 1 Çorba) · ₺'+bundleCost,6,()=>{this.money(-bundleCost);b[1]+=2;b[2]++},h>=20?'Satış 20.00’de biter':price(bundleCost),true)
 add('Su şişesi (sokakta sat / iç) · ₺5',2,()=>{this.money(-5);b[16]++},h>=20?'Satış 20.00’de biter':price(5),true)
 add('Mendil paketi (3 adet, satışlık) · ₺15',2,()=>{this.money(-15);b[17]+=3},h>=20?'Satış 20.00’de biter':price(15),true)
 add('Satış stoku (3 Su + 3 Mendil) · ₺26',4,()=>{this.money(-26);b[16]+=3;b[17]+=3},h>=20?'Satış 20.00’de biter':price(26),true)
 if(!b[18])add('Karton tabela hazırla · ₺6',5,()=>{this.money(-6);b[18]++},h>=20?'Satış 20.00’de biter':price(6),true)
 const creditLimit=this.hasPerk('mahalle_esnafi')?90:60
 if(p.relationships[2]>=2||p.rep>=2){
   add('Veresiye ekmek + çorba · +₺26 borç',5,()=>{b[1]++;b[2]++;p.bakeryDebt+=26;this.tell('Fırıncı deftere ₺26 yazdı. 3 gün içinde ödemeyi unutma.',true);this.record('Fırından ₺26 veresiye erzak aldın.')},h>=20?'Satış 20.00’de biter':p.bakeryDebt+26>creditLimit?'Veresiye limiti (₺'+creditLimit+') doldu':'',true)
 }
 if(p.bakeryDebt>0){
   add('Veresiye borcunu öde · ₺'+p.bakeryDebt,2,()=>this.payBakeryDebt(),this.spendable<=0?'Ödeme için bakiye yok':'',true)
 }
 if(h>=20&&h<22){
   add('Gece çorbacısında sabaha kadar otur · ₺18',0,()=>{this.money(-18);this.stat(0,-20);this.rest(true,'Gece çorbacısında sıcak bir gece')},price(18))
 }
 break}
 case 3:{
 const {prices,trends}=this.scrapPrices
 const value=prices.reduce((n,pr,i)=>n+b[i+3]*pr,0)
 const hotIdx=trends.indexOf(1)
 const hotNote=hotIdx>=0?' ('+items[hotIdx+3]+' ↑)':''
 add('Tüm hurdayı sat · ₺'+value+hotNote,10,()=>{this.bond(3,1);b.fill(0,3,7);this.money(value)},value?'':'Hurda yok',true)
 const cheapestScrap=[3,4,5,6].filter(i=>b[i]>0).sort((x,y)=>prices[x-3]-prices[y-3])[0]??-1
 add('1 hurda karşılığında bant ve tel al'+(cheapestScrap>=0?' ('+items[cheapestScrap]+')':''),5,()=>{if(cheapestScrap>=0){b[cheapestScrap]--;b[7]++;b[8]++}},cheapestScrap>=0?'':'Hurda yok',true)
 add('Kömür torbası (2× uzun yanan ateş) · ₺22',3,()=>{this.money(-22);b[23]++},price(22),true)
 if(!b[21])add('Muşamba örtü (kartonu yağmurdan korur) · ₺28',3,()=>{this.money(-28);b[21]++},price(28),true)
 if(!b[22])add('İş eldiveni (çöpte sıfır kesik & sıcak el) · ₺35',3,()=>{this.money(-35);b[22]++},price(35),true)
 if(!b[25])add('Çekçek arabası (+20 kg taşıma) · ₺140',5,()=>{this.spend(140);b[25]++;this.tell('Çekçek araban hazır! Artık 32 kg’a kadar hurda taşıyabilirsin.',true)},this.spendable<140?'Bakiye yetersiz':'',true)
 if(!b[24])add('Uyku tulumu (don gecesi koruması) · ₺165',5,()=>{this.spend(165);b[24]++;this.tell('Su geçirmez uyku tulumu aldın! Soğuk gecelerde çok daha güvendesin.',true)},this.spendable<165?'Bakiye yetersiz':'',true)
 for(let i=9;i<=12;i++)if(b[i]){
 const n=Math.max(1,Math.round((115+(i-9)*25+(this.level(0)>=3?25:0))*p.durability[i]/100))
 add(items[i]+' sat · ₺'+n,5,()=>{this.money(n);p.durability[i]=100;if(!--b[i]){if(i===9)p.umbrella=false;if(i===12)p.heat=false}},'',true)
 }break}
 case 4:
 add('Umumi lavaboda yıkan',20,()=>this.stat(1,70))
 if(h<20&&(this.shelterFull||p.dog&&!this.shelter.includes(0)))add('Akşamı bekle · 20.00’ye kadar dinlen',Math.ceil(1200-p.time),()=>this.stat(4,25))
 const clinicFee=this.cityMood==='solidarity'?10:20
 add('Tedavi ol ('+healthLabels[p.health]+') · ₺'+clinicFee,30,()=>{this.bond(4,1);this.money(-clinicFee);this.setHealth('healthy');this.stat(4,70);this.stat(3,45)},price(clinicFee))
 if(p.health!=='healthy'&&p.cash<20&&p.rep>=2){
   add('Acil dayanışma tedavisi · Ücretsiz',30,()=>{this.setHealth('healthy');this.stat(4,55);this.stat(3,40);this.tell('Nöbetçi hemşire seni ücretsiz tedavi etti.',true)})
 }
 if(h>=20&&h<22){
   add('Acil bekleme salonunda geceyi geçir · Ücretsiz',0,()=>{this.rest(true,'Klinik bekleme salonunda kuru bir gece')},s[1]<30?'Güvenlik için en az 30 hijyen gerekli':'')
 }
 break
 case 5:{
 const discount=this.jobDiscount
 const req=(d:number,y:number)=>s[1]<y||p.docs<d-discount?y+' hijyen ve '+Math.max(0,d-discount)+' evrak gerekli':''
 const illReason=p.health==='flu'||p.health==='hypothermia'?'Önce klinikte iyileşmen gerek':''
 const jTier=this.currentJobTier
 add('Düzenli işe başvur',25,()=>{p.job=true;if(p.jobTier<2)p.jobTier=2;this.stat(2,15);this.checkTierUp();this.checkPerks()},p.job?'İşe alındın':illReason||req(75,60)||(!p.shift&&!p.rep?'Önce yevmiye al veya esnafa yardım et':''))
 if(jTier===0){
   const t1=jobTiers[1]
   const r1=illReason||req(t1.reqDocs,t1.reqHygiene)||((p.crime??0)>t1.maxCrime?'Sicil %'+t1.maxCrime+' altı gerekli':'')
   add('Çıraklık işine başvur ('+t1.name+' · ₺'+t1.wage+')',20,()=>this.applyJobTier(1),r1)
 }else if(jTier===2||jTier===3){
   const nextId=(jTier+1) as 3|4
   const nextSpec=jobTiers[nextId]
   const shifts=this.meta.shiftsWorked??0
   const shiftReq=nextId===3?2:4
   const rN=illReason||((p.promotedDay??0)===p.day?'Günde bir kez terfi edilebilir':'')||(shifts<shiftReq?'En az '+shiftReq+' vardiya tecrübesi gerekli ('+shifts+'/'+shiftReq+')':'')||(nextId===4&&p.housing<2?'Kiralık daire veya kendi evin gerekli':'')||req(nextSpec.reqDocs,nextSpec.reqHygiene)||(p.rep<nextSpec.reqRep?nextSpec.reqRep+' itibar gerekli':'')||(p.wardrobe<nextSpec.reqWardrobe?wardrobes[nextSpec.reqWardrobe].name+' gerekli':'')||((p.crime??0)>nextSpec.maxCrime?(nextSpec.maxCrime===0?'Temiz sicil (%0) gerekli':'Sicil %'+nextSpec.maxCrime+' altı gerekli'):'')
   add('Terfi et: '+nextSpec.name+' · ₺'+nextSpec.wage,25,()=>this.applyJobTier(nextId),rN)
 }
 const wage=this.wage
 add((p.job?'Vardiya':'Yevmiye')+' ('+jobTiers[jTier].name+') · ₺'+wage,240,()=>{this.bond(5,1);this.money(wage);p.shift=true;p.rep++;this.meta.shiftsWorked=(this.meta.shiftsWorked??0)+1;this.stat(4,-30);this.xp(2,18);this.pushPopup('Vardiya +₺'+wage,true);this.checkTierUp();this.checkPerks();this.shiftEventIndex=(p.seed*5+p.day*3+(this.meta.shiftsWorked??0))%shiftEvents.length;this.panel='shiftEvent'},p.shift?'Günde bir vardiya':illReason?illReason:h>=18?'Vardiya için geç oldu':s[4]<30?'30 dayanıklılık gerekli':req(25,45))
 a.push(['Günlük ilan panosu · '+this.gigsRemaining+'/2 hak kaldı',()=>{
   if(this.state!=='BUILDING_MODAL'||this.panel!=='door'||this.revision!==revision||this.building!==5)return
   this.panel='gigs';this.revision++
 },this.gigsRemaining<=0?'Bugünkü ilan hakkın doldu':''])
 if((p.crime??0)>0){
   add('Kamu hizmeti (40 dk · Sicil −%35)',0,()=>this.clearCrime(),s[4]<8?'8 dayanıklılık gerekli':p.time+40>=1320?'Yarın tekrar gel':'')
 }
 if(p.cash>=50)add('Bankaya ₺'+Math.min(p.cash,Math.max(50,Math.floor(p.cash/2)))+' yatır · %'+(this.hasPerk('hesap_uzmani')?'4,5':'3')+' günlük getiri',5,()=>this.bankDeposit(Math.min(p.cash,Math.max(50,Math.floor(p.cash/2)))),p.docs<20?'Banka hesabı için 20 evrak gerekli':'')
 if(p.cash>=100)add('Bankaya tümünü yatır · ₺'+p.cash.toLocaleString('tr-TR'),5,()=>this.bankDeposit(p.cash),p.docs<20?'Banka hesabı için 20 evrak gerekli':'')
 if(p.bank>0)add('Bankadan ₺'+Math.min(p.bank,200)+' çek',5,()=>this.bankWithdraw(Math.min(p.bank,200)))
 if(p.bank>200)add('Bankadan tümünü çek · ₺'+p.bank.toLocaleString('tr-TR'),5,()=>this.bankWithdraw(p.bank))
 if(p.wardrobe<1)add(wardrobes[1].name+' al · ₺'+wardrobes[1].cost,10,()=>this.buyWardrobe(1),this.spendable<wardrobes[1].cost?'Bakiye yetersiz':'')
 else if(p.wardrobe<2)add(wardrobes[2].name+' al · ₺'+wardrobes[2].cost,10,()=>this.buyWardrobe(2),this.spendable<wardrobes[2].cost?'Bakiye yetersiz':'')
 if(!p.blanket)add('Destek battaniyesi al',10,()=>{p.blanket=true;p.worn[3]=true})
 break}
 case 6:
   if(this.hasHome)a.push(['Evime dön',()=>this.returnHome()])
   if((p.housing===1||p.housing===2)&&h>=18)add('Evine dön ve uyu · '+housingTiers[p.housing].name,0,()=>this.rest(true,housingTiers[p.housing].name+' · Huzurlu bir gece'))
   if(!p.endless)for(const path of this.paths){
     if(path.id==='room'&&this.hasHome)continue
     add(path.action,0,()=>{
       if(!this.paths.some(route=>route.id===path.id&&route.ready)||p.endless)return
       const paid=path.id==='shop'?this.spend(path.cost):this.money(-path.cost)
       if(!paid)return
       this.ending=path.id
       if(path.id==='room'){
         p.homeZone=this.zone
         if(p.housing!==3)p.housing=4
         p.rentDebt=0
         this.meta.wins++
         this.homeMessage='Anahtar sende! Burası artık senin. Kira ödemeyeceksin.'
         this.record('Kendi odamın anahtarını aldım.')
         this.sound('win');this.panel='home';this.go('BUILDING_MODAL');this.save()
         return
       }
       this.finish(true)
     },path.ready?'':path.progress)
   }
   if(p.housing<1)add('Pansiyon odası (1 gece) · ₺'+housingTiers[1].deposit,5,()=>this.rentInn(),this.spendable<housingTiers[1].deposit?'Bakiye yetersiz':'')
   if(p.housing<2)add('Kiralık daireye taşın · Depozito ₺'+housingTiers[2].deposit+' (₺75/gün)',15,()=>this.rentApartment(),this.spendable<housingTiers[2].deposit?'Bakiye yetersiz':(!p.job&&p.docs<30&&p.rep<2)?'Düzenli iş, 30 evrak veya 2 itibar gerekli':'')
   if(p.housing!==3)add('Boğaz Rezidansı satın al · ₺'+housingTiers[3].deposit.toLocaleString('tr-TR'),20,()=>this.buyResidence(),this.spendable<housingTiers[3].deposit?'Bakiye yetersiz':this.ownedBusinesses<1?'Önce en az 1 işletme kur':'')
   businesses.forEach((biz,idx)=>{
     const lvl=p.businesses[idx]
     if(lvl>=3)return
     const cost=biz.costs[lvl],nextProfit=biz.profits[lvl]
     const why=idx===2&&p.housing<2?'Ticaret ofisi için önce kiralık veya kendi evin olmalı':this.spendable<cost?'Bakiye yetersiz (₺'+cost.toLocaleString('tr-TR')+')':p.rep<biz.reqRep?biz.reqRep+' itibar gerekli':p.docs<biz.reqDocs?biz.reqDocs+' evrak gerekli':''
     add((lvl===0?'İşletme aç: ':'Geliştir (Sv.'+(lvl+1)+'): ')+biz.name+' · ₺'+cost.toLocaleString('tr-TR')+' (+₺'+nextProfit+'/gün)',20,()=>this.investBusiness(idx),why)
   })
   if(p.rentals<MAX_RENTALS)add('Yatırım dairesi al ('+(p.rentals+1)+'/'+MAX_RENTALS+') · ₺'+RENTAL_COST.toLocaleString('tr-TR')+' (+₺'+RENTAL_DAILY_INCOME+'/gün)',15,()=>this.buyRental(),this.spendable<RENTAL_COST?'Bakiye yetersiz':'')
   add('Mahalle sofrasına bağış · ₺250 (+2 itibar, +2 öğün)',5,()=>this.donateCommunity(),p.donated?'Günde bir kez bağış yapılabilir':this.spendable<250?'Bakiye yetersiz':'')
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
 if(i<3){
   if(dog&&p.dog&&p.time<p.pet){this.tell('Dostun şu an tok.');this.revision++;return}
   b[i]--
   if(dog){
     const adopted=!p.dog
     p.dog=this.meta.dog=true
     p.pet=p.time+90
     p.dogHunger=Math.max(0,(p.dogHunger??20)-55)
     p.dogBond=Math.min(5,(p.dogBond??0)+1)
     this.stat(2,8)
     this.sound('guitar')
     this.tell(adopted?'♥ Sokak köpeği artık senin sadık dostun! (Bağ 1/5)':'♥ Dostun afiyetle yedi · Bağ '+p.dogBond+'/5 (Tokluk %'+(100-p.dogHunger)+').',true)
     this.checkPerks()
   }
   else{
     this.stat(0,-[25,40,48][i])
     this.sound('eat')
     if(i===2){
       this.stat(3,22)
       p.warmBuff=Math.min(120,p.warmBuff+60)
       if(p.health==='cold')p.healthTimer+=1.6
       if(p.health==='hypothermia'&&p.stats[3]>=35)this.setHealth('cold')
     }
   }
 }
 if(i===9)p.umbrella=!p.umbrella
 if(i===10){
   // El Radyosu: tek kullanımlık değil (%25 pil tüketir) — İstanbul Hava & Hurda Borsası yayını verir!
   const bulletin=this.tomorrowForecast()
   p.forecastNote=bulletin
   this.stat(2,10)
   this.sound('guitar')
   this.tell(bulletin,true)
   this.record(bulletin)
   this.wear(10,25)
 }
 if(i===12)p.heat=!p.heat
 if(i===15){
   if(p.tea){
     this.tell('Termosu bugün zaten içtin; yarın sabah yeniden dolacak.')
   }else{
     p.tea=true;this.stat(3,25)
     this.sound('eat')
     p.warmBuff=Math.min(120,p.warmBuff+50)
     if(p.health==='cold')p.healthTimer+=1.4
     if(p.health==='hypothermia'&&p.stats[3]>=35)this.setHealth('cold')
     this.tell('Sıcak termos çayından içtin · +25 sıcaklık ve 50 dk koruma.',true)
   }
 }
 if(i===16){
   b[16]--;this.stat(4,this.season==='summer'?26:18);this.stat(2,4)
   this.sound('eat')
   if(p.health==='poisoned'){p.healthTimer+=2.5;this.tell('Su içtin, miden biraz rahatladı.',true)}
   else this.tell(this.season==='summer'?'Yaz sıcağında buz gibi su içtin, serinledin!':'Su içtin, dinçleştin.',this.season==='summer')
 }
 if(i===20){
   // Çiğ bayat yemek: %35 deterministik gıda zehirlenmesi riski!
   b[20]--
   this.stat(0,-28);this.stat(2,-3)
   if(!p.stats[2])return this.finish(false)
   const poisonRoll=(p.seed*19+p.day*23+Math.floor(p.time))%100
   const poisonLimit=this.hasPerk('demir_mide')?18:35
   if(poisonRoll<poisonLimit){
     this.setHealth('poisoned')
     this.sound('warn')
     this.tell('Bayat yemek mideni bozdu — gıda zehirlenmesi! Su iç veya kliniğe git.')
     this.record('Bayat yemekten zehirlendin.')
   }else{
     this.tell('Bayat yemeği yedin, açlığın bastırıldı (ateşte ısıtmak daha güvenlidir).')
   }
 }
 this.revision++;this.save()
 }
}
