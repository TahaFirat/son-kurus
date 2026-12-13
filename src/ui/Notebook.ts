import { clock, BLOCK_COUNT, districts, districtOf, isStop, FARE, place, type GameEngine } from '../core/GameEngine.js'
import { buildings, events } from '../data/GameContent.js'
import { read, write } from '../core/SaveManager.js'

export class Notebook {
  page: 'map'|'journal'|'' = ''
  private data = {seed:0,day:0,cash:0,rep:0}
  private player?: GameEngine['p']

  observe(g:GameEngine) {
    const p=g.p
    if(!p || ['MENU','ORIGIN_SELECT','SETTINGS','STORIES'].includes(g.state)) return
    let changed=false
    if(this.player!==p){
      this.player=p
      const blank={seed:p.seed,day:0,cash:0,rep:0}
      const data=read('notebook',blank)
      this.data=data.seed===p.seed?data:blank
      changed=true
    }
    const d=this.data
    if(d.day!==p.day){
      d.day=p.day
      d.cash=p.cash-p.earned
      d.rep=p.rep
      changed=true
    }
    if(changed)write('notebook',d)
  }

  name(zone:number){return districts[districtOf(zone)]}

  mapDistrict=-1
  map(g:GameEngine,button:(label:string,click:()=>void,cls:string,reason?:string)=>string){
    const p=g.p
    const boarding=isStop(g.zone)
    const active=this.mapDistrict<0?g.district:this.mapDistrict
    const ticket='Bilet ₺'+FARE+' · Bakiye ₺'+p.cash
    const hint=!boarding?'Otobüs için bir durağa yürü.':
      p.cash<FARE?ticket+' · ₺'+(FARE-p.cash)+' eksik':
      p.time+g.busWait+8>1320?'Seferler bitti. Yürüyerek devam edebilirsin.':
      ticket+(g.busWait?' · '+Math.ceil(g.busWait)+' dk sonra':' · Kapılar açık')
    const tabs=districts.map((name,j)=>button(
      '<i aria-hidden="true">'+(j===g.district?'◆':j+1)+'</i> '+name,
      ()=>{this.mapDistrict=j;g.revision++},j===active?'selected':''
    )).join('')
    const cancel=p.target<0?'':button('Hedefi kaldır',()=>{g.markTarget(-1);g.stopWalking()},'cancelRoute')
    const areas=districts.map((name,j)=>{
      let stops=''
      for(let i=0;i<BLOCK_COUNT;i++){
        if(districtOf(i)!==j)continue
        const shop=place(i,p.seed)
        const selected=p.target===i
        const label=(selected?'⚑ ':'')+(i+1)+' · '+(p.visited[i]||g.destination===shop?buildings[shop]:'Keşfedilmedi')
        const metres=Math.round(i*12-p.x)
        const info=[i===g.zone?'Buradasın':(metres<0?'← ':'→ ')+Math.abs(metres)+' m',isStop(i)?'Durak':''].filter(Boolean).join(' · ')
        const mark=button(label+'<small>'+info+'</small>',()=>{
          g.markTarget(i)
          g.go('PLAYING')
          g.walkTo(i*12)
        },'blockPin'+(selected?' gold':'')+(i===g.zone?' here':''))
        const mins=g.travelTime(i)
        const ride=boarding&&isStop(i)&&g.zone!==i&&p.cash>=FARE&&p.time+mins<=1320?
          button('Bin · '+clock(p.time+mins)+' varış',()=>g.ride(i),'ride'):''
        stops+='<div class="stop'+(isStop(i)?' station':'')+'">'+mark+ride+'</div>'
      }
      return '<section class="district zone'+j+'"'+(j===active?'':' hidden')+'><div class="skyline" aria-hidden="true"><i></i><b>'+name+'</b></div><div class="stops">'+stops+'</div></section>'
    }).join('')
    return '<div class="mapInfo"><strong>'+this.name(g.zone)+' · '+(g.zone+1)+'. blok</strong><small>'+hint+'</small></div>'+
      '<nav class="districtTabs" aria-label="Mahalle seç">'+tabs+'</nav>'+areas+
      '<div class="mapFoot"><small>Yürümek için bir blok seç. ◆ Konumun</small>'+cancel+'</div>'
  }
  selected=-1
  scroll=0
  tasks(g:GameEngine,button:(label:string,click:()=>void,cls:string)=>string){
    const p=g.p
    const tasks=[
      {title:'Tekir nerede?',done:!!p.catDecision,text:g.catNote},
      {title:'Esnafın paketi',done:p.delivery===-2,text:p.delivery===-2?'Paketi teslim ettim.':p.delivery<0?'Bir kapıda esnafa yardım teklif et.':g.deliveryRoute+' · En geç 21.50'},
      {title:p.endless?'Sonsuz mod':'Yeni Bir Hayat',done:false,text:p.endless?'Gün sınırı yok. Umudun tükenirse yolculuğun biter.':'Emlakçıda bir final seç. Tamir yaparak zanaatını geliştir, çalışarak itibar kazan veya H ile yayalara yemek ver.'}
    ]
    if(p.laleTrust>=0){
      tasks[0]={title:'Çiçekçi Lale · Güven '+p.laleTrust+'/3',done:p.laleTrust===3&&!g.breakfastReady,text:g.catNote}
    }
    if(p.day>=2)tasks.unshift({title:'Kış Geliyor',done:false,
      text:'3. günden 7. güne kadar hava her gün 2 °C daha soğur. Barınak 17.00–21.00 arasında giriş alır ve seni dondan korur. '+g.winterNote})
    tasks.sort((a,b)=>Number(a.done)-Number(b.done))
    const active=this.selected<0?0:this.selected
    const list=tasks.map((t,i)=>button((t.done?'✓ Tamamlandı · ':'')+t.title,()=>{
      this.selected=i
      g.revision++
    },i===active?'gold selected':'')).join('')
    const task=tasks[active]
    const back=button('← Adımlara dön',()=>{this.selected=-1;g.revision++},'taskBack')
    return `<div class="tasks ${this.selected<0?'list':'detail'}"><div class="taskList">${list}</div>
      <article>${back}<h3>${task.title}</h3><strong>${task.done?'✓ Tamamlandı':'Devam ediyor'}</strong><p>${task.text}</p></article></div>`
  }

  journal(g:GameEngine,summary=false){
    const p=g.p
    const notes=Array.from({length:Math.min(events.length,p.event)},(_,i)=>events[(p.seed+p.day*4+i)%events.length][0])
    const delivery=p.delivery===-2?'Paketi teslim ettim.':p.delivery<0?'Bugün bir esnafa yardım teklif edebilirim.':g.deliveryRoute+' · 21.50’ye kadar'
    const loss=Math.max(0,Math.round(this.data.cash+p.earned-p.cash))
    const rep=p.rep-this.data.rep
    return `<div class="diary"><strong>${summary?'Günün hesabı':'Gün '+p.day+' · Yapılacaklar'}</strong>
      <p>${summary?'Kazanç +₺'+p.earned+' · Gider ve kayıp −₺'+loss:delivery}</p>
      <p>İtibar ${p.rep} (${rep>=0?'+':''}${rep}) · ${p.dog?'Dostum yanımda.':p.met?'Sokak köpeğiyle tanıştım.':'Henüz yalnızım.'}</p>
      <strong>Bugün olanlar</strong>
      ${p.journal.filter(Boolean).reverse().map(line=>'<p>'+line.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</p>').join('')}
      ${notes.map(line=>'<p>'+line+'</p>').join('')||'<p>Şimdilik sokaklar sakin.</p>'}</div>`
  }
}
