import {buildings,events,items,nights,traits} from '../data/GameContent'
import {read,write} from './SaveManager'
export type State='MENU'|'ORIGIN_SELECT'|'PLAYING'|'BUILDING_MODAL'|'MINIGAME'|'NIGHT_EVENT'|'DAY_SUMMARY'|'GAME_OVER'|'VICTORY'|'PAUSED'|'BAG'|'SKILLS'|'STORIES'|'SETTINGS'
export const clamp=(n:number,max=100)=>Math.min(max,Math.max(0,n))
export const block=(x:number)=>clamp(Math.round(x/12),13)
export function place(i:number,seed:number){return (i*(seed%2?3:5)+seed)%7}
export function clock(t:number){return [Math.floor(t/60),Math.floor(t%60)].map(x=>String(x).padStart(2,'0')).join(':')}
function fresh(origin=0,seed=1){
 const bag=items.map(()=>0)
 bag[0]=2;bag[7]=bag[8]=1;bag[13]=+(origin===0);bag[14]=+(origin===1);bag[15]=+(origin===2)
 return {delivery:-1,origin,seed,day:1,time:360,x:0,cash:origin?30:60,docs:origin===2?25:origin===3?0:8,stats:[18,75,70,85,origin===3?100:80],bag,
 wet:[0,0,0,0],worn:[true,true,true,origin===2],blanket:origin===2,dog:false,rep:0,job:false,sick:false,shift:false,free:false,pet:0,heat:false,umbrella:false,radio:false,tea:false,
 xp:[0,0,0,0],base:[0,0,0,0],earned:0,searched:Array<boolean>(14).fill(false),event:0,card:0,met:false,summary:'',ended:false}
}
export type Action=[string,()=>void,string?]
export class GameEngine{
 state:State='MENU'
 p=fresh()
 meta=read('meta',{best:0,wins:0,stories:nights.map(()=>false),dog:false,quality:1,mute:false,music:true})
 saved=read('run',fresh(0,0))
 pixel=read('pixel',true)
 get offer(){return (this.building+1+(this.p.day+this.p.seed)%6)%7}
 get destination(){
   const from=this.p.delivery
   return from<0 ? -1 : (from+1+(this.p.day+this.p.seed)%6)%7
 }
 get route(){
   const target=this.destination
   if(target<0)return ''
   let delta=Infinity
   for(let i=0;i<14;i++){
     const d=i*12-this.p.x
     if(place(i,this.p.seed)===target && Math.abs(d)<Math.abs(delta))delta=d
   }
   return (Math.abs(delta)<1.55?'◆ Teslim et':delta<0?'← Teslimat':'Teslimat →')+' · '+buildings[target]
 }
 axis=0;speed=0;notice='';noticeTime=0;glow=0;panel='';revision=0
 mini={type:0,time:0,hits:0,last:-1,combo:0,target:0}
 sound=(name:string)=>{}
 get zone(){return block(this.p.x)}
 get offset(){return this.p.x-this.zone*12}
 get building(){return place(this.zone,this.p.seed)}
 get weather(){return (this.p.seed+this.p.day*3)%4}
 get temp(){return [7,3,0,-5][this.weather]-Math.floor(Math.abs(this.p.time-810)/120)}
 get shelter(){const n=this.p.seed;return [n%4,(n%4+1+Math.floor(n/4)%3)%4]}
 get canContinue(){return this.saved.seed>0&&this.saved.origin>=0&&this.saved.origin<4&&Number.isInteger(this.saved.origin)&&this.saved.x>=-5&&this.saved.x<=161}
 level(i:number){return Math.floor(this.p.xp[i]/20)}
 xp(i:number,n:number){const p=this.p;p.xp[i]=clamp(p.xp[i]+n*(i===0&&!p.origin?1.25:i===3&&p.origin===3?.75:1))}
 stat(i:number,n:number){this.p.stats[i]=clamp(this.p.stats[i]+n,i===2&&!this.p.origin&&this.p.day<=3?80:100)}
 money(n:number){this.p.cash+=n;if(n>0){this.sound('coin');this.p.earned+=n}}
 tell(s:string,warm=false){this.notice=s;this.noticeTime=4;if(warm)this.glow=2}
 save(){write('meta',this.meta);if(this.p.seed&&!['MENU','ORIGIN_SELECT','SETTINGS','STORIES','GAME_OVER','VICTORY'].includes(this.state)){this.saved=structuredClone(this.p);write('run',this.saved)}}
 go(s:State){this.state=s;this.revision++;this.speed=this.axis=0;if(s==='PLAYING'){this.panel='';this.save()}}
 start(origin:number){
 this.p=fresh(origin,1+Math.floor(Math.random()*99999))
 this.p.cash+=Math.min(50,this.meta.best*5)
 if(this.meta.wins)this.p.bag[2]++
 this.go('PLAYING');this.tell('Kapıya yaklaş veya soldaki kutudan hurda topla. Çantanda iki simit var.')
 }
 resume(){this.p=structuredClone(this.saved);this.go(this.p.ended?'DAY_SUMMARY':this.p.time>=1320?'NIGHT_EVENT':'PLAYING')}
 finish(win:boolean){
 this.meta.best=Math.max(this.meta.best,this.p.day)
 if(win)this.meta.wins++
 this.go(win?'VICTORY':'GAME_OVER');this.saved=fresh(0,0);write('run');write('meta',this.meta)
 }
 advance(minutes:number){
 const p=this.p,s=p.stats,l=this.level(2),v=minutes/60
 p.time=Math.min(1320,p.time+minutes)
 let insulation=0
 p.worn.forEach((on,i)=>{if(on){
 p.wet[i]=clamp(p.wet[i]+v*(this.weather?(3+this.weather*2)*(p.umbrella?.18:1):-4))
 insulation+=[.29,.13,.12,.18][i]*(1-p.wet[i]/130)
 }})
 this.stat(0,v*(l>=3?3.6:4.5));this.stat(1,-v*2.8)
 this.stat(3,-v*(7-this.temp*.35)*(1-insulation)*(p.origin===1?1.25:1)*(l>=4?.8:1)*(p.heat?.55:1))
 if(s[3]<10)p.sick=true
 this.stat(2,-v*(1.2+(s[0]>=98?14:0)+(s[3]<10?12:0)+(p.sick?3:0)+(s[4]<2?4:0))*(p.dog?.65:1))
 if(!s[2])return this.finish(false)
 if(p.time>=1320){
 p.card=!p.dog&&p.day<=3?0:1+(p.seed+p.day*7)%23
 p.met=true;this.meta.stories[p.card]=true;this.go('NIGHT_EVENT');this.save()
 }else if(p.time>=540+p.event*240&&p.event<4){
 const [text,k,n]=events[(p.seed+p.day*4+p.event++)%events.length]
 if(k===5)this.money(n);else if(k===6)p.docs=clamp(p.docs+n);else this.stat(k,n)
 this.tell(text,n>0)
 }
 }
 rest(safe:boolean,result:string){
 const p=this.p
 const theft=!safe&&!p.dog&&Math.random()<.35?Math.min(35,p.cash):0
 this.money(-theft);this.stat(4,safe?90:60);this.stat(0,safe?-35:12);this.stat(3,(safe?60:-8)+(this.level(2)>=5?15:0))
 if(safe){p.wet.fill(0);this.stat(2,this.shelter.includes(3)?-4:12);if(this.shelter.includes(1))this.stat(1,75)}
 if(!p.stats[2])return this.finish(false)
 p.summary=result+(p.delivery===-2?' · Teslimat tamamlandı.':p.delivery>=0?' · Paket zamanında teslim edilemedi.':'')+(theft?' · Gece ₺'+theft+' kaybettin.':p.dog?' · Dostun nöbet tuttu.':'')
 p.time=1380;p.ended=true;this.meta.best=Math.max(this.meta.best,p.day);this.go('DAY_SUMMARY');this.save()
 }
 morning(){
 const p=this.p;p.day++;p.delivery=-1;p.time=360;p.ended=p.shift=p.free=p.tea=false;p.pet=p.earned=p.event=0;p.base=p.xp.slice();p.searched.fill(false);this.go('PLAYING')
 }
 tick(dt:number){
 this.noticeTime-=dt;this.glow=Math.max(0,this.glow-dt)
 if(this.state==='MINIGAME'){
 const m=this.mini;m.time+=dt
 if(m.time>=(m.type?8:12)){
 const ok=m.type?m.hits>=3:m.hits>0
 if(m.type&&ok){this.p.bag[m.type]++;if(m.type===11&&this.p.bag[14])this.p.bag[14]--;this.xp(0,20)}
 if(!m.type)this.xp(1,m.hits*2)
 this.tell(m.type?(ok?items[m.type]+' onarıldı.':'Onarım tutmadı. Parçalar kullanıldı.'):m.hits+' doğru nota',ok)
 this.go('PLAYING');this.advance(m.type?40:30);this.save()
 }
 return
 }
 if(this.state!=='PLAYING')return
 const p=this.p
 this.speed+=(this.axis*(p.stats[4]<5?1.7:4.6)-this.speed)*.16
 p.x=clamp(p.x+5+this.speed*dt,166)-5
 if(Math.abs(this.speed)>2){this.stat(4,-dt*(this.level(2)?.8:1)*(p.sick?1.5:1));this.xp(2,dt*.5)}
 else if(!p.sick)this.stat(4,dt*.25)
 this.advance(dt*1020/210)
 }
 launch(type:number){this.mini={type,time:0,hits:0,last:-1,combo:0,target:0};this.go('MINIGAME');this.save()}
 get cursor(){return (this.mini.time%(this.mini.type?1:1.2))/(this.mini.type?1:1.2)}
 get width(){return this.mini.type?(this.level(0)>=2?.22:.15):(this.level(1)>=2?.2:.14)}
 tap(){
 const m=this.mini,id=Math.floor(m.time/(m.type?1:1.2))
 if(m.last===id)return
 m.last=id
 if(Math.abs(this.cursor-.5)>this.width){m.combo=0;this.sound('miss');return}
 m.hits++;m.combo++;this.glow=.5;this.sound(m.type?'tap':'guitar')
 if(!m.type){const l=this.level(1),n=Math.floor((5+(l?2:0)+(l>=5?5:0)+m.combo)*(this.p.origin===1?1.5:1));this.money(n);this.stat(2,l>=3?2:1);this.tell('+₺'+n+'  ×'+m.combo,true)}
 }
 get site(){return Math.abs(this.offset)<1.55?'door':this.offset< -2.1?'bin':this.offset>2.1?['fire','bench','work'][this.zone%3]:''}
 nearby():Action[]{
 const p=this.p,a:Action[]=[]
 const open=(id:string)=>{this.panel=id;this.go('BUILDING_MODAL')}
 if(this.site==='door')a.push([this.destination===this.building?'Teslim et':'Konuş',()=>open('door')])
 if(this.site==='bin'&&!p.searched[this.zone])a.push(['İNCELE',()=>{
 p.searched[this.zone]=true;const i=3+(this.zone+p.day)%4;p.bag[i]++;p.bag[5]++;p.bag[6]++;this.stat(1,-4);this.xp(2,3);this.tell('Elektronik hurda, ahşap ve '+items[i].toLocaleLowerCase('tr')+' buldun.');this.advance(12);this.save()}])
 if(this.site==='fire')a.push(['ISIN',()=>{p.wet.fill(0);this.stat(3,45);this.tell('Giysilerin kurudu.',true);this.advance(25);this.save()}])
 if(this.site==='bench')a.push(['DİNLEN',()=>open('bench')])
 if(this.site==='work')a.push(['TAMİR ET',()=>open('work')])
 if(p.bag[11])a.push(['MÜZİK YAP',()=>{this.stat(4,this.level(1)>=4?-4:-10);this.launch(0)}])
 if(p.dog)a.push(['SEV',()=>{if(p.time>=p.pet){p.pet=p.time+90;this.stat(2,8);this.tell('♥  Dostun kuyruğunu salladı.',true);this.sound('guitar')}else this.tell('Dostun yanında güvende.')}])
 return a
 }
 choices():Action[]{
 const p=this.p,b=p.bag,s=p.stats,h=p.time/60,a:Action[]=[]
 const revision=this.revision
 const add=(name:string,mins:number,fn:()=>void,reason='')=>a.push([name+(mins?' · '+mins+' dk':''),()=>{
 if(reason || revision!==this.revision || p!==this.p)return
 fn()
 if(this.state==='BUILDING_MODAL'||this.state==='BAG'){this.go('PLAYING');this.advance(mins);this.save()}
 },reason])
 const price=(n:number)=>p.cash<n?'Bakiye yetersiz':''
 if(this.state==='NIGHT_EVENT'){
 nights[p.card].slice(2).forEach((c,i)=>{
 if(typeof c==='string')return
 const [name,hope,heat,cash,docs]=c,dog=!p.card&&!i,food=b.findIndex((v,j)=>j<3&&v>0)
 const plus=(n:number)=>n>0?'+'+n:String(n)
 a.push([name+'  ·  ♥ '+plus(hope)+'   ♨ '+plus(heat)+(cash?'   ₺ '+plus(cash):'')+(docs?'   ▤ +'+docs:'')+(dog?'   −1 öğün':''),()=>{
 if(dog){b[food]--;p.dog=this.meta.dog=true}
 this.stat(2,hope);this.stat(3,heat);this.money(cash);p.docs=clamp(p.docs+docs);this.rest(false,name)
 },dog&&food<0?'Yiyecek kalmadı':price(-cash)])
 });return a
 }
 if(this.panel==='bench'){
 for(const n of [30,120,240])add('Dinlen',n,()=>this.stat(4,n/2+(this.level(2)>=2?10:0)))
 return a
 }
 if(this.panel==='work'){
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
       this.tell(this.route,true)
     },p.time>=1305?'Bugün artık çok geç':'')
   }else if(this.destination===this.building){
     const deliver=(reward:string,fn:()=>void)=>add(reward,10,()=>{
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
 add('Ders çalış · +'+(l?15:12)+' evrak'+(p.origin===3?' × 0,75':''),l>=3?45:60,()=>{this.xp(3,12);p.docs=clamp(p.docs+(l?15:12)*(p.origin===3?.75:1));this.stat(3,22);if(l===5)this.stat(2,5)},s[1]<35?'Önce klinikteki lavaboya uğrar mısın? En az 35 hijyen gerekiyor.':'');break}
 case 2:
 ;[8,12,18].forEach((cost,i)=>add(items[i]+' · ₺'+cost,5,()=>{this.money(-cost);b[i]++},h>=20?'Satış 20.00’de biter':price(cost)))
 add('Tepsi taşı · +₺35, +1 itibar',50,()=>{this.money(35);p.rep++;this.stat(4,-12);this.xp(2,8)},s[4]<12?'Dinlenmen gerek':h>=20?'Mesai bitti':'')
 add('Artan çorbayı al',5,()=>{b[2]++;p.free=true},p.free?'Bugünkü payını aldın':p.rep<2?'2 itibar gerekli':h<20||h>=21?'20.00–21.00 arasında':'');break
 case 3:{
 const value=[18,9,28,12].reduce((n,v,i)=>n+b[i+3]*v,0)
 add('Tüm hurdayı sat · ₺'+value,10,()=>{b.fill(0,3,7);this.money(value)},value?'':'Hurda yok')
 add('1 hurda karşılığında bant ve tel al',5,()=>{b[b.findIndex((v,i)=>i>=3&&i<=6&&v>0)]--;b[7]++;b[8]++},value?'':'Hurda yok')
 for(let i=9;i<=12;i++)if(b[i]){
 const n=115+(i-9)*25+(this.level(0)>=3?25:0)
 add(items[i]+' sat · ₺'+n,5,()=>{this.money(n);if(!--b[i]){if(i===9)p.umbrella=false;if(i===12)p.heat=false}})
 }break}
 case 4:
 add('Umumi lavaboda yıkan',20,()=>this.stat(1,70))
 add('Tedavi ol · ₺20',30,()=>{this.money(-20);p.sick=false;this.stat(4,70);this.stat(3,45)},price(20));break
 case 5:{
 const l=this.level(3),discount=(p.origin===2?10:0)+(l>=2?5:0)
 const req=(d:number,y:number)=>s[1]<y||p.docs<d-discount?y+' hijyen ve '+(d-discount)+' evrak gerekli':''
 add('Düzenli işe başvur',25,()=>{p.job=true;this.stat(2,15)},p.job?'İşe alındın':req(75,60)||(!p.shift&&!p.rep?'Önce yevmiye al veya esnafa yardım et':''))
 const wage=(p.job?420:p.origin===3?225:180)+(l>=4?40:0)
 add((p.job?'Vardiya':'Yevmiye')+' · ₺'+wage,240,()=>{this.money(wage);p.shift=true;p.rep++;this.stat(4,-30);this.xp(2,18)},p.shift?'Günde bir vardiya':h>=18?'Vardiya için geç oldu':s[4]<30?'30 dayanıklılık gerekli':req(25,45))
 if(!p.blanket)add('Destek battaniyesi al',10,()=>{p.blanket=true;p.worn[3]=true})
 break}
 case 6:add('Anahtarı teslim al · ₺1.500',0,()=>{this.money(-1500);this.finish(true)},price(1500)|| (p.docs<100?'100 evrak gerekli':!p.job&&this.level(0)<5?'Düzenli iş veya usta zanaatkârlık gerekli':''));break
 }
 return a
 }
 use(i:number,dog=false){
 const p=this.p,b=p.bag;if(!b[i])return
 if(i<3){b[i]--;if(dog){p.dog=this.meta.dog=true;this.stat(2,8)}else{this.stat(0,-[25,40,48][i]);if(i===2)this.stat(3,22)}}
 if(i===9)p.umbrella=!p.umbrella
 if(i===10){this.stat(2,14);b[i]--;this.sound('guitar')}
 if(i===12)p.heat=!p.heat
 if(i===15&&!p.tea){p.tea=true;this.stat(3,25)}
 this.revision++;this.save()
 }
}
