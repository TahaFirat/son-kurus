import type { GameEngine } from './GameEngine.js'
import { furnishings } from '../data/GameContent.js'

export const anchors=[40,178,228,80,58,129]
const halves=[33,27,18,8,16,63]
export const shopBlocks=[16,1,11]
export const products=[['Radyo','Saat','Telefon'],['Çay','Simit','Kahve'],['Kontrat','Tapu','Plan']]
export const crew=['Sevgi','Hasan','İpek']
export const roles=['Üretim','Servis','Satış']
export const fishNames=['İstavrit','Çinekop','Levrek']
export const prices=[24,48,85]
export const pierX=4.8
export const shopX=(id:number)=>shopBlocks[id]*12+4.7
export function validLayout(layout:number[]){
  return layout.length===6&&layout.every((x,i)=>Number.isInteger(x)&&x>=halves[i]+2&&x<=254-halves[i])
}
export class Activities{
  x=120;y=94;dx=0;dy=0;dir=1;phase=0
  target?:{x:number,y:number,action?:number}
  shop=-1
  pending=-1
  carried=-1
  note=''
  fishing:'idle'|'wait'|'bite'|'reel'='idle'
  time=0;hits=0;species=0
  get cursor(){return .5+.49*Math.sin(this.time*(3+this.species*.55))}
  get sweet(){return this.hits?.34:.66}
  moving=false
  pierTime=0
  castAt=0
  walk(x:number,y:number,action?:number){
    this.target={x:Math.max(10,Math.min(246,x)),y:Math.max(80,Math.min(106,y)),action}
  }
  enter(g:GameEngine,id:number){
    if(g.state!=='PLAYING'||(id===-1?g.site!=='pier':g.site!=='store'||g.storeId!==id))return
    this.shop=id;this.pending=this.carried=-1;this.note='';this.fishing='idle';this.time=0
    g.p.streetSleep=g.p.begging=false
    g.panel=id===-1?'fishing':'store'
    g.go('BUILDING_MODAL')
  }
  tick(g:GameEngine,dt:number){
    if(g.panel==='fishing'){
      this.pierTime+=dt
      if(this.fishing==='idle')return
      this.time+=dt
      if(this.fishing==='wait'&&this.time>=0){
        this.fishing='bite';g.sound('bite')
        this.note=this.species===2?'Büyük balık vurdu! (Levrek · ₺85) Şimdi çek!':this.species===1?'Güçlü vuruş! (Çinekop · ₺48) Şimdi çek!':'Şamandıra battı! Şimdi çek!'
        g.revision++
      }else if((this.fishing==='bite'&&this.time>2.4)||(this.fishing==='reel'&&this.time>12)){
        this.fishing='idle';g.sound('miss');this.note='Balık kaçtı. Yeniden dene.';g.revision++
      }
      return
    }
    if(!g.indoorsAtHome&&g.panel!=='store')return
    const dest=this.target
    const vx=dest?dest.x-this.x:this.dx,vy=dest?dest.y-this.y:this.dy
    const d=Math.hypot(vx,vy*2)
    this.moving=false
    if(d){
      const x=this.x,y=this.y
      const step=dest?Math.min(d,dt*150):dt*150
      this.x=Math.max(10,Math.min(246,this.x+vx*step/d))
      this.y=Math.max(80,Math.min(106,this.y+vy*step/d))
      if(Math.abs(vx)>.1)this.dir=Math.sign(vx)
      const travel=Math.hypot(this.x-x,(this.y-y)*2)
      this.moving=travel>.001
      this.phase=(this.phase+travel*.19)%(Math.PI*2)
    }
    if(dest&&d<=dt*150){
      this.target=undefined
      if(dest.action!==undefined)this.interact(g,dest.action)
    }
  }
  moveItem(g:GameEngine,i:number,x:number,y:number,install=false){
    if(!g.indoorsAtHome||!Number.isInteger(i)||!furnishings[i]||!g.furnished(i)||!Number.isFinite(x+y))return
    const p=g.p
    const px=Math.round(Math.max(halves[i]+2,Math.min(254-halves[i],x)))
    // A wall shelf and a floor rug have their own depth, independent of the furniture row.
    const row=[0,1,2,3].filter(k=>g.furnished(k))
    p.layout[i]=px
    if(row.includes(i)){
      row.sort((a,b)=>p.layout[a]-p.layout[b])
      let edge=2
      for(const k of row){p.layout[k]=Math.max(edge+halves[k],p.layout[k]);edge=p.layout[k]+halves[k]+1}
      edge=254
      for(const k of row.reverse()){p.layout[k]=Math.min(edge-halves[k],p.layout[k]);edge=p.layout[k]-halves[k]-1}
    }
    p.depths[i]=Math.round(Math.max(-8,Math.min(i===5?4:9,y)))
    if(install)return
    g.homeMessage=furnishings[i].name+' taşındı.';g.sound('tap');g.revision++;g.save()
  }
  readonly stations=[30,91,144,195,229]
  approach(i:number){
    // Stop beside the customer or employee so both faces stay visible.
    this.walk(this.stations[i]+(i===0?18:i===4?-13:0),94,i)
  }
  nearest(g:GameEngine){
    const home=g.indoorsAtHome
    const points=home?g.p.layout:this.stations
    let best=-1,d=19
    points.forEach((x,i)=>{
      if(home&&!g.furnished(i))return
      const gap=Math.abs(this.x-x)
      if(gap<d){best=i;d=gap}
    })
    return best
  }
  get inService(){return this.pending>=0}
  customer(g:GameEngine){
    const p=g.p,i=this.shop,n=p.sales[i]
    return {name:g.walkerName((p.seed+p.day+i*3+n*5)%36),item:(p.seed+p.day+i+n)%3,
      remaining:3+p.businesses[i]-n,pay:45+(i+1)*20+p.businesses[i]*15+(p.staff[i]&&p.duties[i]===2?40:0)+(p.previousTask===8?25:0),
      duration:p.staff[i]&&p.duties[i]===1?10:25}
  }
  interact(g:GameEngine,i=this.nearest(g)){
    if(g.state!=='BUILDING_MODAL'||!Number.isInteger(i))return
    const p=g.p
    if(g.indoorsAtHome){
      if(!furnishings[i]||!g.furnished(i)||Math.abs(this.x-p.layout[i])>19)return
      if(i===1){
        if(!g.specialOrder('shop').reason||!g.specialOrder('fish').reason)g.homeMessage='Özel siparişin var. Evim sekmesinden bugünün işini seç.'
        else if(!g.fulfillOrder())g.homeMessage=g.homeOrder.reason
      }
      else if(i===0)g.homeMessage='Yatağın hazır. Uyumak için “Günü bitir ve uyu”yu seç.'
      else if(i===2){
        const fish=p.fish.findIndex(n=>n>0)
        if(fish<0)g.homeMessage='İskele’de balık tut, burada pişir.'
        else if(p.time>=1305)g.homeMessage='Yemek için çok geç.'
        else{
          p.fish[fish]--;g.stat(0,-45);g.stat(3,18);g.sound('eat');g.advance(15,true)
          if(!g.indoorsAtHome)return
          g.homeMessage=fishNames[fish]+' pişirdin · −45 açlık, +18 sıcaklık'
        }
      }else if(p.time<1290){
        g.advance(30,true)
        if(!g.indoorsAtHome)return
        if(i===3){g.stat(2,4);g.sound('mail')}
        if(i===4){g.xp(3,5);g.sound('mail')}
        if(i===5){g.stat(4,16);g.sound('sleep')}
        const deskNotes=['Mektup yazdın, için ferahladı · +4 umut','Defterine yarının planını not ettin · +4 umut','Eski bir dosta selam yazdın · +4 umut']
        const bookNotes=['Kitap okudun · +5 eğitim','İktisat ve esnaf notlarına çalıştın · +5 eğitim','İstanbul tarihinden bir bölüm okudun · +5 eğitim']
        const restNotes=['Kilimde uzanıp soluklandın · +16 dayanıklılık','Sıcak çay eşliğinde dinlendin · +16 dayanıklılık']
        const idx=(p.day+Math.floor(p.time/30))%3
        g.homeMessage=i===3?deskNotes[idx]:i===4?bookNotes[idx]:restNotes[idx%2]
      }else g.homeMessage='Gün bitiyor. Yarın tekrar dene.'
      g.revision++;g.save();return
    }
    const id=this.shop
    if(g.panel!=='store'||id<0||!p.businesses[id]||!Number.isFinite(this.stations[i])||Math.abs(this.x-this.stations[i])>19)return
    const c=this.customer(g),names=products[id]
    if(i===4){
      if(!p.staff[id]){
        this.note=g.hireStaff(id)?crew[id]+' ekibe katıldı.':'İşe almak için ₺120 gerekiyor.'
      }else{
        p.duties[id]=(p.duties[id]+1)%3
        g.sound('voice')
        const quips=[
          '“Tezgâhı çekip çeviriyorum, günlük kâr +%22 artacak!”',
          '“Malzemeleri hazır tutuyorum, servis 10 dakikaya indi!”',
          '“Müşterilere özel ilgileniyorum, satış başı +₺40 geliyor!”'
        ]
        this.note=crew[id]+' · '+roles[p.duties[id]]+' — '+quips[p.duties[id]]
      }
    }else if(c.remaining<=0||p.time+c.duration>=1320)this.note='Bugünlük kapattık. Yarın yeni müşteriler gelecek.'
    else if(i===0){
      if(!this.inService){this.pending=c.item;g.sound('voice');this.note=c.name+' · “Bir '+names[c.item].toLocaleLowerCase('tr-TR')+' lütfen.”'}
      else if(this.carried!==this.pending)this.note='Önce '+names[c.item]+' hazırla.'
      else{
        g.advance(c.duration,true)
        if(g.state!=='BUILDING_MODAL')return
        p.sales[id]++;g.money(c.pay);p.rep++
        this.note=c.name+' · “Elinize sağlık, teşekkürler!” +₺'+c.pay+' · +1 itibar'
        this.pending=this.carried=-1
      }
    }else if(!this.inService)this.note='Önce müşterinin ne istediğini sor.'
    else if(i-1!==this.pending){g.sound('miss');this.note='Müşteri '+names[this.pending]+' istiyor.'}
    else{this.carried=this.pending;g.sound('repair');this.note=names[this.pending]+' hazır! Müşteriye götür.'}
    g.revision++;g.save()
  }
  cast(g:GameEngine){
    if(g.state!=='BUILDING_MODAL'||g.panel!=='fishing'||g.site!=='pier')return
    const p=g.p
    if(this.fishing==='idle'){
      if(p.time>=1300||p.stats[4]<4){this.note='20 dakika ve 4 dayanıklılık gerekli.';g.revision++;return}
      g.advance(20);if(g.state!=='BUILDING_MODAL')return
      g.stat(4,-4);g.sound('splash');this.time=-1.0-Math.random()*1.4;this.fishing='wait';this.hits=0;this.castAt=this.pierTime
      const roll=Math.random()
      this.species=roll<.48?0:roll<.82?1:2
      this.note='';g.save()
    }else if(this.fishing==='wait'){
      this.fishing='idle';this.note='Erken çektin. Şamandıra batınca çek.'
    }else if(this.fishing==='bite'){
      this.time=0;this.fishing='reel';g.sound('tap')
    }else if(Math.abs(this.cursor-this.sweet)<=g.reelRadius){
      if(++this.hits===2){
        p.fish[this.species]++;p.caughtToday++;g.meta.fishCaught=(g.meta.fishCaught??0)+1;this.fishing='idle';g.sound('coin');g.stat(2,3)
        this.note=fishNames[this.species]+' tuttun! +3 umut · ₺'+prices[this.species]
        g.save()
      }else{g.sound('tap');this.note='İlk sarma tamam! Bir kez daha yeşil aralıkta sar.'}
    }else if(this.hits===1){
      this.hits=0;this.time=0;g.sound('warn');this.note='Balık direndi! Misina gerildi, yeniden sar!'
    }else{this.fishing='idle';this.note='Misina koptu. Yeşil aralıkta sar.'}
    g.revision++
  }
  sellFish(g:GameEngine){
    if(g.state!=='BUILDING_MODAL'||g.panel!=='fishing'||this.fishing!=='idle')return
    const total=g.p.fish.reduce((s,n,i)=>s+n*prices[i],0)
    if(!total||!g.money(total))return
    this.note='Balıkçıya sattın · +₺'+total;g.p.fish.fill(0);g.revision++;g.save()
  }
}
