import { BLOCK_COUNT, place, type GameEngine } from '../core/GameEngine.js'
import { buildings, events } from '../data/GameContent.js'
import { read, write } from '../core/SaveManager.js'

const districts = ['İskele','Çarşı','Hanlar','Atölyeler','Yokuş','Son Durak']
const district = (zone:number) => Math.floor(zone * districts.length / BLOCK_COUNT)
const grams = [110,250,350,500,100,320,650,90,70,410,260,2100,1700,1400,1800,560]

export function weight(bag:number[]) {
  return (bag.reduce((sum,n,i)=>sum+n*(grams[i]??0),0)/1000).toLocaleString('tr-TR',{maximumFractionDigits:2})
}

export class Notebook {
  page: 'map'|'journal'|'' = ''
  private data = {seed:0,seen:0,target:-1,day:0,cash:0,rep:0}
  private player?: GameEngine['p']

  observe(g:GameEngine) {
    const p=g.p
    if(!p || ['MENU','ORIGIN_SELECT','SETTINGS','STORIES'].includes(g.state)) return
    let changed=false
    if(this.player!==p){
      this.player=p
      const blank={seed:p.seed,seen:0,target:-1,day:0,cash:0,rep:0}
      const data=read('notebook',blank)
      this.data=data.seed===p.seed && Number.isInteger(data.target) && data.target>=-1 && data.target<14 ? data : blank
      if(this.data.target>=BLOCK_COUNT)this.data.target-=BLOCK_COUNT
      this.data.seen=(this.data.seen|(this.data.seen>>>BLOCK_COUNT))&((1<<BLOCK_COUNT)-1)
      changed=true
    }
    const d=this.data
    if(d.day!==p.day){
      d.day=p.day
      d.cash=p.cash-p.earned
      d.rep=p.rep
      changed=true
    }
    if(!(d.seen & (1<<g.zone))){
      d.seen |= 1<<g.zone
      changed=true
    }
    if(changed)write('notebook',d)
  }

  mark(zone:number){
    this.data.target=this.data.target===zone?-1:zone
    write('notebook',this.data)
  }

  name(zone:number){return districts[district(zone)]}
  route(g:GameEngine){
    const i=this.data.target
    if(i<0)return g.route
    const delta=i*12-g.p.x
    return (Math.abs(delta)<1.55?'◆ Buradasın':delta<0?'← Hedef':'Hedef →')+' · '+(i+1)+'. blok'
  }

  map(g:GameEngine,button:(label:string,click:()=>void,cls:string)=>string){
    return '<p>Bir durağı işaretle. İşareti kaldırmak için aynı durağa tekrar dokun.</p>'+
      districts.map((name,j)=>{
        let stops=''
        for(let i=0;i<BLOCK_COUNT;i++){
          if(district(i)!==j)continue
          const visited=this.data.seen & (1<<i)
          const shop=place(i,g.p.seed)
          const label=(this.data.target===i?'⚑ ':'')+(i+1)+' · '+(visited||g.destination===shop?buildings[shop]:'Keşfedilmedi')
          stops+=button(label+(i===g.zone?'<small>Buradasın</small>':''),()=>this.mark(i),this.data.target===i?'gold':'')
        }
        return '<div class="district"><b>'+name+'</b><div class="row">'+stops+'</div></div>'
      }).join('')
  }

  journal(g:GameEngine,summary=false){
    const p=g.p
    const notes=Array.from({length:Math.min(events.length,p.event)},(_,i)=>events[(p.seed+p.day*4+i)%events.length][0])
    const delivery=p.delivery===-2?'Paketi teslim ettim.':p.delivery<0?'Bugün bir esnafa yardım teklif edebilirim.':g.route+' · 21.50’ye kadar'
    const loss=Math.max(0,Math.round(this.data.cash+p.earned-p.cash))
    const rep=p.rep-this.data.rep
    return `<div class="diary"><strong>${summary?'Günün hesabı':'Gün '+p.day+' · Yapılacaklar'}</strong>
      <p>${summary?'Kazanç +₺'+p.earned+' · Gider ve kayıp −₺'+loss:delivery}</p>
      <p>İtibar ${p.rep} (${rep>=0?'+':''}${rep}) · ${p.dog?'Dostum yanımda.':p.met?'Sokak köpeğiyle tanıştım.':'Henüz yalnızım.'}</p>
      <strong>Bugün olanlar</strong>
      ${notes.map(line=>'<p>'+line+'</p>').join('')||'<p>Şimdilik sokaklar sakin.</p>'}</div>`
  }
}
