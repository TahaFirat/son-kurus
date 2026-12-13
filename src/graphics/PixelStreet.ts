import {pawOffset,type Vehicle} from './Traffic.js'
﻿import type { PixelScreen } from './PixelScreen.js'
import { BLOCK_COUNT, districtOf, districts, isStop, place, type GameEngine } from '../core/GameEngine.js'
import { buildings } from '../data/GameContent.js'

const ink='#16172e', slate='#373453', cream='#ffe6ad', gold='#ffae57'
const trim=['#478f88','#6375a7','#bd5444','#448073','#3d939e','#9c5878','#bd7746']
const facades=[
  ['#34465e','#46627a','#2c5366'],['#7f4448','#925638','#793c4d'],
  ['#654758','#90614e','#725751'],['#34434f','#3f5054','#49566a'],
  ['#4c536d','#57415d','#34635d'],['#374062','#3c4d6d','#534971']
]
const streetNames=districts.map(name=>name.toLocaleUpperCase('tr-TR'))
const districtTrim=['#75dbd5','#ffbd6f','#f0ba8c','#e9984c','#95c88d','#a69adc']
const hash=(n:number)=>Math.abs(Math.sin(n*315.79)*1738)%1
const round=Math.round


export class PixelStreet {
  readonly canvas=document.createElement('canvas')
  private c=this.canvas.getContext('2d',{alpha:false})!
  private observer=new ResizeObserver(()=>this.resize())
  private time=0
  private axis=1
  private phase=0
  private camera=0
  private drops=Array.from({length:290},(_,i)=>[hash(i+17),hash(i+571),hash(i+309)])
  private screen?:PixelScreen
  private disposed=false
  get renderer(){return this.screen?.renderer}
  still=false
  reduced=false
  quality=1
  entityCount=1
  pedestrianCount=2

  constructor(host:HTMLElement,accelerate=true){
    this.canvas.style.imageRendering='pixelated'
    host.append(this.canvas)
    this.observer.observe(host)
    if(accelerate&&window.WebGL2RenderingContext)void this.attachScreen(host)
    this.resize()
  }
  private async attachScreen(host:HTMLElement){
    try {
      const { PixelScreen }=await import('./PixelScreen.js')
      if(this.disposed)return
      const context=document.createElement('canvas').getContext('webgl2',{alpha:false,antialias:false})
      if(!context)return
      this.screen=new PixelScreen(this.canvas,context)
      this.screen.renderer.domElement.addEventListener('webglcontextlost',()=>{
        if(this.disposed)return
        this.canvas.style.visibility='visible'
        this.screen?.dispose()
        this.screen=undefined
      },{once:true})
      host.prepend(this.screen.renderer.domElement)
      this.canvas.style.visibility='hidden'
    } catch {
      // WebGL kullanılamıyorsa aynı sahneyi doğrudan tuvalde göster.
      this.screen?.dispose()
      this.screen=undefined
    }
    this.resize()
  }
  resize(){
    const {clientHeight:h,clientWidth:w}=this.canvas
    const ratio=Math.min(3,devicePixelRatio||1)
    const step=Math.max(1,round(h*ratio/([208,256,312][this.quality]||256)))
    this.canvas.height=Math.max(172,round(h*ratio/step),Math.ceil(152*h/Math.max(1,w)))
    this.canvas.width=Math.max(1,round(this.canvas.height*w/Math.max(1,h)))
    this.c.imageSmoothingEnabled=false
    this.screen?.resize(w,h)
  }
  private rect(x:number,y:number,w:number,h:number,color:string){
    this.c.fillStyle=color
    this.c.fillRect(round(x),round(y),w,h)
  }
  private glow(x:number,y:number,r:number){
    if(this.reduced&&r<30)return
    const c=this.c,g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'#ffb44861')
    g.addColorStop(1,'#ff853000')
    c.fillStyle=g
    c.fillRect(x-r,y-r,r*2,r*2)
  }
  private shop(x:number,y:number,i:number,kind:number,night:boolean){
    const b=this.rect.bind(this),accent=trim[kind],c=this.c
    const area=districtOf(i)
    const top=y-105-Math.floor(hash(i)*21)
    const detail=districtTrim[area]
    if(area===0){
      b(x+44,top-25,1,25,ink)
      b(x+33,top-19,23,1,ink)
      b(x+45,top-24,10,5,'#c2524e')
    }else if(area===1||area===2){
      for(let j=0;j<9;j++)b(x-78+j*8,top-j*2-2,156-j*16,2,j%2?'#7f3d46':'#a85945')
    }else if(area===3){
      for(let j=0;j<3;j++)for(let k=0;k<13;k++)b(x-77+j*52+k*4,top-k-1,4,k+1,slate)
      for(let j=0;j<6;j++)b(x+49,top-36+j*6,9,6,j%2?'#733849':'#c49981')
    }else if(area===4){
      for(let j=0;j<5;j++)b(x+28+j*7,top-6-j%3*3,9,10,'#305449')
    }else{
      b(x-38,top-9,76,9,ink)
      for(let j=0;j<9;j++)b(x-33+j*8,top-7,5,5,j%3?slate:gold)
    }
    b(x-78,top,156,y-top,ink)
    b(x-76,top+4,152,y-top-4,facades[area][i%3])
    b(x-76,top+3,152,2,detail)
    b(x-59,top-11,12,12,ink)
    b(x-61,top-12,16,3,'#554059')
    for(let j=0;j<115;j++) b(x-75+hash(j+31)*142,top+4+hash(j+11)*(y-top-6),7,2,'#473957')
    for(let j=-2;j<=2;j++){
      const a=x+j*28,lit=hash(i*11+j)>(night ? .28 : .57)
      b(a-10,y-99,21,29,ink)
      b(a-8,y-97,17,24,lit?'#da785a':'#4d6084')
      b(a-7,y-96,14,17,lit?cream:'#6687a7')
      b(a-1,y-97,2,25,ink)
      b(a-9,y-90,19,2,ink)
      b(a-12,y-73,25,4,ink)
      b(a-12,y-73,25,1,'#977083')
      if(area===2||area===4||kind===0){
        b(a-12,y-83,25,2,ink)
        for(let k=0;k<7;k++)b(a-12+k*4,y-82,1,10,ink)
        b(a-6,y-76,9,4,'#aa5946')
        b(a-7,y-79,11,3,'#508668')
      }
      if(lit)this.glow(a,y-87,18)
    }
    b(x-79,y-69,158,69,ink)
    b(x-76,y-66,152,62,accent)
    b(x-73,y-64,146,16,ink)
    b(x-70,y-62,140,1,accent)
    c.font='bold 9px monospace'
    c.textAlign='center'
    c.fillStyle=cream
    b(x-70+Math.floor((this.time*21+i*8)%132),y-62,8,1,cream)
    c.fillStyle=Math.sin(this.time*3+i)>.96?gold:cream
    c.fillText(buildings[kind],x,y-52,134)
    b(x-15,y-47,30,47,ink)
    b(x-12,y-43,24,42,'#644055')
    b(x-9,y-40,18,23,'#f39256')
    b(x-8,y-38,16,15,cream)
    b(x-1,y-40,2,23,ink)
    b(x-9,y-30,18,2,ink)
    b(x+8,y-15,2,4,cream)
    for(const side of [-1,1]){
      const l=x+side*44-25
      b(l,y-43,51,36,ink)
      b(l+2,y-40,47,29,'#da7856')
      b(l+3,y-36,45,21,'#ffcb72')
      for(let row=0;row<2;row++){
        const base=y-12-row*10
        b(l+2,base,47,2,'#673645')
        for(let k=0;k<10;k++){
          const h=kind===2?3:3+Math.floor(hash(row*19+k)*5)
          b(l+4+k*4,base-h,3,h,kind===2?'#b65c33':[accent,'#854254',slate][(k+row)%3])
        }
      }
      b(l+24,y-39,2,29,ink)
      b(l-2,y-9,55,3,ink)
      if(kind===1||kind===4||kind===5){
        b(l-2,y-46,55,4,ink)
        b(l,y-42,51,2,cream)
      }else if(kind===3){
        for(let k=0;k<10;k++)b(l,y-43+k*3,50,2,slate)
      }else for(let k=0;k<11;k++){
        b(l-2+k*5,y-46,5,8,k%2?accent:cream)
        b(l-2+k*5,y-38,5,2,k%2?'#442c48':'#f0aa78')
      }
      if(kind===4){b(l+19,y-30,12,4,'#c43543');b(l+23,y-34,4,12,'#c43543')}
      this.glow(l+25,y-25,27)
      for(let k=0;k<36;k++)b(l+hash(k)*46,y+12+hash(k+7)*43,3+k%8,1,k%3?'#eb875744':'#ffc97955')
    }
    if(kind===0||kind===2||kind===6)for(let k=-84;k<84;k++){
      const z=y-76-Math.floor(12*(k/84)**2)
      b(x+k,z,1,1,ink)
      if(k%14===0){b(x+k,z,1,3,ink);b(x+k-1,z+3,3,3,cream);this.glow(x+k,z+4,8)}
    }
    b(x+65,y-58,3,62,ink)
    b(x+62,y-1,9,5,ink)
    b(x+61,y-66,11,13,ink)
    b(x+63,y-64,7,8,cream)
    b(x+59,y-68,15,3,ink)
    this.glow(x+66,y-60,24)
    if(isStop(i)){
      // Durak tabelası, bank ve geçit aynı dünya koordinatında.
      b(x-74,y-32,2,39,ink)
      b(x-82,y-36,21,17,ink)
      b(x-81,y-35,19,15,'#33619c')
      b(x-78,y-33,13,10,cream)
      b(x-76,y-31,9,4,slate)
      for(const k of [0,8])b(x-77+k,y-24,3,3,ink)
      b(x-69,y-5,13,3,detail)
      b(x-67,y-2,2,7,ink)
      b(x-59,y-2,2,7,ink)
      const height=this.canvas.height-y-17
      for(let k=0;k<8;k++)b(x-70-k,y+18+k*height/8,25+k*2,Math.max(2,Math.floor(height/14)),'#e2dfce77')
    }
    const street=streetNames[area]
    const plaque=street.length*5+9
    b(x+66-plaque,y-49,plaque,11,ink)
    b(x+67-plaque,y-48,plaque-2,9,detail)
    c.font='bold 7px monospace'
    c.fillStyle=ink
    c.fillText(street,x+66-round(plaque/2),y-41,plaque-4)
    b(x-56,y-12,18,17,ink)
    b(x-54,y-8,14,11,'#357079')
    b(x-57,y-13,20,3,'#568a86')
    if(i%3===0){
      b(x+30,y-10,14,16,ink)
      b(x+31,y-9,12,13,'#904544')
      for(let k=0;k<5;k++)b(x+31+k*2,y-10,3,-4-round(3*Math.sin(k+this.time*9)),k%2?gold:cream)
      this.glow(x+37,y-16,24)
    }else{
      const h=i%3===1?5:10
      for(const d of [29,51])b(x+d,y-h,3,h+5,ink)
      b(x+26,y-h,31,4,'#b16b44')
      b(x+26,y-h+3,31,2,ink)
      if(h===5)b(x+26,y-h-6,31,5,'#79424a')
      else b(x+41,y-h-6,12,6,'#c84b42')
    }
  }
  private person(x:number,y:number,dir:number,step:number,coat:string,variant=0){
    const c=this.c,b=this.rect.bind(this)
    c.save()
    c.translate(round(x),round(y))
    c.scale(dir,1)
    b(-10,-1,21,2,'#110f24aa')
    for(const s of [-1,1]){
      const dx=s*(3+round(step*2))
      b(dx-2,-10,4,9,ink)
      b(dx-2,-3,6,3,'#271c32')
      b(dx-2,-1,6,1,'#985749')
    }
    c.translate(0,-round(Math.abs(step)))
    b(-7,-21,14,14,ink)
    b(-6,-20,12,11,coat)
    b(-9,-18,5,10,'#633949')
    b(-9,-18,5,2,'#bc7955')
    b(-6,-30,13,11,ink)
    b(-3,-28,9,8,'#e99562')
    b(0,-27,6,6,'#ffc488')
    b(4,-26,1,2,ink)
    if(variant){
      const hair=['#402b39','#6c4351','#b58762','#28273c'][variant%4]
      b(-6,-30,13,5,hair)
      b(-6,-27,4,variant%3?6:11,hair)
      if(variant%2)b(-7,-31,14,3,slate)
    }else{
    b(-6,-32,12,5,'#ae3b38')
    b(-3,-34,7,2,'#db5840')
    b(-7,-29,15,3,'#fa7844')
    b(-7,-21,14,3,gold)
    b(-9,-19,5,2,gold)
    }
    b(-3-round(step*3),-17,5,8,'#263752')
    b(-3-round(step*3),-10,5,2,'#c27e55')
    c.restore()
  }
  private harbour(w:number,y:number){
    const b=this.rect.bind(this), t=this.time
    b(0,y,w,155,'#38617a')
    for(let i=0;i<w;i++){
      b((hash(i)*w+t*3)%w,y+hash(i+3)*65,2+i%9,1,i%4?'#97cfda66':'#ffbb7577')
    }
    const x=((w*.42+t*5-this.camera*.18)%(w+72)+w+72)%(w+72)-36
    b(x-25,y+14,55,4,ink)
    b(x-21,y+18,46,3,'#a54b4a')
    b(x-18,y+6,39,8,cream)
    b(x-10,y+1,25,5,cream)
    b(x-10,y-6,5,8,ink)
    b(x-10,y-5,5,3,'#de5946')
    b(x+7,y-9,1,10,ink)
    b(x+2,y-8,5,3,'#d54a48')
    for(let i=0;i<9;i++)b(x-16+i*4,y+8,2,3,slate)
    for(let i=0;i<14;i++)b(x-21+hash(i)*35,y+22+i,4+i%6,1,'#ffcb8966')
    for(let i=0;i<7;i++){
      const a=(w*.42+i*14+t*8)%(w+10),z=y-40+Math.sin(i+t)*5+i%3*4
      b(a,z,2,1,ink)
      for(const side of [-1,1])b(a+side*2,z+round(Math.sin(t*5+i)),2,1,ink)
    }
  }
  private vehicle(v:Vehicle,center:number,ground:number,night:boolean,wet:boolean){
    const b=this.rect.bind(this),c=this.c
    const minibus=v.type==='minibus',bus=v.type==='bus'||minibus,van=v.type==='van',taxi=v.type==='taxi'
    const l=round(v.length*7), roof=minibus?23:bus?29:van?24:19
    c.save()
    c.translate(round(center+v.x*14),ground)
    c.scale(v.direction,1)
    b(-l+1,-3,l*2,5,'#111429cc')
    if(wet){
      for(let j=0;j<6;j++){
        b(-l+round(hash(j)*12),3+j*2,l*2-14,1,v.paint+'44')
        b(l-6+Math.sin(this.time*8+j)*3,3+j*2,8,1,'#ffdd9366')
      }
    }
    const rear=bus||van?l-2:l-9,front=bus?l-3:l-12
    b(-rear,-roof,rear+front,roof-5,ink)
    b(-rear+2,-roof+1,rear+front-4,roof-7,v.paint)
    if(!bus){
      for(let k=0;k<5;k++)b(front-2+k,-roof+2+k*2,4,roof-8-k*2,ink)
    }
    const windows=minibus?5:bus?9:van?1:2
    const start=van?0:-rear+4
    const pane=Math.floor((front-start-1)/windows)
    for(let j=0;j<windows;j++){
      const x=start+j*pane
      b(x,-roof+3,pane-2,roof-13,night&&bus?'#eca467':'#354660')
      b(x+1,-roof+3,pane-4,2,'#91b4c5')
      if(j%2===0||j===windows-1)b(x+2,-15,4,5,ink)
    }
    if(minibus){b(-10,-roof-3,20,4,ink);b(-8,-roof-2,16,2,gold)}
    if(taxi){b(-6,-roof-4,12,4,ink);b(-5,-roof-3,10,3,cream)}
    b(-l,-11,l*2,9,ink)
    b(-l+1,-12,l*2-3,8,v.paint)
    b(-l+2,-12,l*2-5,1,'#fff5d580')
    if(bus||van)b(-l+1,-9,l*2-3,2,cream)
    if(taxi)for(let k=-11;k<12;k+=4)b(k,-9,2,2,ink)
    b(l-6,-10,6,3,cream)
    b(-l,-10,4,3,'#ff5055')
    for(const side of [-1,1]){
      const x=side*(l-10)
      b(x-5,-8,10,7,ink)
      b(x-4,-9,8,9,ink)
      b(x-3,-7,6,5,'#63647a')
      b(x-1+Math.sin(v.distance/.339)*1.5,-6+Math.cos(v.distance/.339),2,2,cream)
    }
    if(v.door){
      b(l-24,-roof+3,10,roof-5,ink)
      b(l-23,-6,8,2,gold)
    }
    if(night||wet){
      this.glow(l,-9,16)
      for(let k=0;k<6;k++)b(l+k*6,-9,6,3+k,night?'#ffe8aa42':'#ffe8aa1f')
    }
    c.restore()
  }
  private cat(g:GameEngine,center:number,y:number){
    const b=this.rect.bind(this),c=this.c
    for(const cat of g.street.cats){
      const x=center+round(cat.x*14)
      if(x< -20||x>this.canvas.width+20)continue
      c.save()
      c.translate(x,y-round(cat.lift*14))
      c.scale(cat.dir,1)
      const groom=cat.activity==='temizleniyor',stretch=cat.activity==='geriniyor'
      const nod=groom?round(1+Math.sin(g.street.time*6)):stretch?2:0
      b(-6,-8,11,5,ink)
      b(3,-12+nod,6,6,ink)
      for(const i of [3,7])b(i,-14+nod,2,2,ink)
      b(7,-10+nod,1,1,gold)
      b(-7,-11+round(Math.sin(g.street.time*4)),2,6,ink)
      for(let i=0;i<4;i++){
        const step=cat.activity==='yürüyor'?pawOffset(cat.phase,i):{x:0,lift:0}
        const paw=groom&&i===3
        b((i<2?-5:2)+round(step.x*14)+(stretch&&i>1?3:0),paw?-6:-4,2,paw?2:4-round(step.lift*14),ink)
      }
      c.restore()
    }
  }
  update(dt:number,g:GameEngine){
    if(g.state==='PAUSED'||g.state==='BAG'||g.state==='SKILLS'||this.still&&g.state!=='PLAYING')dt=0
    this.time+=dt
    const {width:w,height:h}=this.canvas,p=g.p,c=this.c,b=this.rect.bind(this)
    const menu=g.state==='MENU',night=!menu&&(p.time>=1170||p.time<360)
    const y=round(h*.73),target=p.x*14-(menu?(w>h?w*.21:0)+Math.sin(this.time*.22)*9:g.state==='NIGHT_EVENT'?w*.19:0)
    if(this.still||!dt||Math.abs(this.camera-target)>90)this.camera=target
    this.camera+=(target-this.camera)*Math.min(1,dt*10)
    const center=round(w/2-this.camera)
    const sky=c.createLinearGradient(0,0,0,y)
    const palette=night?['#141936','#724868']:menu||p.time>=990?['#453e78','#ff885b']:p.time<650?['#5363a1','#f8ad86']:['#38658a','#94c7cb']
    sky.addColorStop(0,palette[0])
    sky.addColorStop(.58,palette[1])
    sky.addColorStop(1,'#ffc78a')
    c.fillStyle=sky
    c.fillRect(0,0,w,h)
    if(night)for(let j=0;j<61;j++) b(hash(j)*w,hash(j+90)*y*.58,1,1,'#ffdfaa88')
    const progress=menu ? 0.77:Math.min(1,Math.max(0,(p.time-360)/810))
    const portraitMenu=menu&&w<h
    const sun=round(w*(portraitMenu ? .24 : night ? .77 : .1+.8*progress))
    const sunY=portraitMenu ? h*.052 : h*(night ? .14 : .24-.16*Math.sin(progress*Math.PI))
    const radius=portraitMenu ? Math.min(10,Math.floor(h*.032)) : 13
    for(let j=-radius;j<=radius;j++){
      const r=round(Math.sqrt(radius*radius-j*j))
      b(sun-r,sunY+j,r*2,1,night?'#d4e3fc':cream)
    }
    this.glow(sun,sunY,portraitMenu?19:36)
    for(let j=0;j<6;j++){
      const x=((hash(j+3)*w+this.time*(2+g.weather*2)-this.camera*.08+w)%(w+100))-50
      const top=y*(.06+.26*hash(j+12))
      for(let k=0;k<4;k++)b(x+8*k,top-3*k,62-14*k,4,g.weather?'#56577688':'#ffe1c755')
    }
    for(let layer=1;layer<=2;layer++){
      const scroll=this.camera*layer*.18
      for(let i=Math.floor(scroll/25)-1;i<Math.ceil((scroll+w)/25);i++){
        const x=i*25-scroll,top=round(y*(.3+layer*.12+hash(i+layer*13)*.26))
        b(x,top,26,y-top,layer===1?'#624369':'#332f52')
        b(x+6,top-8,3,9,slate)
        for(let k=0;k<16;k++)if(hash(k+i)>.4)b(x+3+k%4*6,top+5+Math.floor(k/4)*7,3,3,'#ffab6855')
      }
    }
    if(menu||g.district===0||g.state==='NIGHT_EVENT'||g.state==='DAY_SUMMARY')this.harbour(w,y-54)
    if(g.state==='NIGHT_EVENT'||g.state==='DAY_SUMMARY'){
      // Köprü altındaki kampın arkasından son vapur geçer.
      for(let i=0;i<w;i+=94){
        b(i,round(y*.44),94,7,ink)
        b(i+4,round(y*.44),8,round(y*.56),ink)
        b(i+2,round(y*.44)-9,2,10,ink)
        b(i+1,round(y*.44)-11,4,4,cream)
        this.glow(i+3,y*.44-9,14)
      }
    }
    b(0,y,w,h-y,'#49405c')
    b(0,y+16,w,h,'#24243f')
    b(0,y+15,w,2,'#80617a')
    for(let i=-1;i<w/20+1;i++)b(i*20+center%20,y+11,1,5,ink)
    const first=Math.floor(-center/168),last=Math.ceil((w-center)/168)
    const camp=g.state==='NIGHT_EVENT'||g.state==='DAY_SUMMARY'
    if(camp){
      const fire=center+p.x*14+23
      b(fire-10,y-3,21,6,ink)
      for(let i=0;i<7;i++)b(fire-8+i*2,y-3,3,-8-round(5*Math.sin(this.time*8+i)),i%2?gold:cream)
      this.glow(fire,y-8,38)
    }
    for(let i=first;!camp&&i<=last;i++){
      if(i>=0&&i<BLOCK_COUNT)this.shop(center+i*168,y,i,place(i,p.seed),night)
    }
    if(!camp){
      // Kıyı korkulukları yürünebilir caddenin sınırını gösterir.
      for(const dir of [-1,1]){
        const edge=center+(dir<0?-81:(BLOCK_COUNT-1)*168+81)
        for(let k=0;k<6;k++){
          const a=edge+dir*k*14
          b(a,y-17,3,26,ink)
          b(a,y-17,3,2,gold)
          if(k<5){
            b(a+(dir<0?-14:0),y-14,16,2,ink)
            b(a+(dir<0?-14:0),y-4,16,2,ink)
          }
        }
      }
    }
    this.pedestrianCount=0
    for(let j=0;!camp&&j<g.street.walkers.length;j++){
      const walker=g.street.walkers[j]
      const x=round(walker.x*14)+center
      if(x< -24||x>w+24)continue
      this.pedestrianCount++
      const ground=y+2+round(walker.depth*(h-y-8))
      this.person(x,ground,walker.dir,walker.pause>0?0:Math.sin(walker.phase),trim[(j+3)%7],j+1)
      if(g.weather && j%2===0){
        b(x+6,ground-37,1,22,ink)
        for(let k=0;k<4;k++)b(x-6-k*3,ground-38+k*2,12+k*6,2,j%4?slate:'#813750')
      }
    }
    if(Math.abs(g.speed)>.1)this.axis=Math.sign(g.speed)
    this.phase+=Math.abs(g.speed)*dt*2.7
    if(!camp&&!menu){
      const x=center+round(g.floristX*14)
      this.person(x,y+4,1,0,'#c58549',6)

      if(g.markerX!==null){
        const x=center+round(g.markerX*14)
        for(let k=0;k<6;k++){
          b(x-6+k,y-42+k,13-2*k,1,ink)
          if(k>0&&k<5)b(x-5+k,y-42+k,11-2*k,1,'#ffd166')
        }
      }
    }
    const px=center+p.x*14
    this.person(px,y+10,this.axis,Math.abs(g.speed)>.1?Math.sin(this.phase):0,'#36777c')
    if(p.dog){
      const x=px-this.axis*19
      b(x-6,y+1,13,7,'#b36a43')
      b(x+this.axis*5-3,y-4,7,8,'#eb9955')
      b(x+this.axis*5,y-5,3,4,ink)
      for(const d of [-4,3])b(x+d,y+7,3,3,ink)
    }
    if(p.umbrella){
      b(px+7,y-33,1,23,ink)
      for(let i=0;i<5;i++)b(px-8-i*3,y-34+i*2,16+i*6,2,'#bc4857')
    }
    if(!camp){
      this.cat(g,center,y+6)
      const road=h-y-16
      for(let i=-1;i<=w/52;i++)b(i*52+center%52,y+16+road*.5,24,1,'#c1a68177')
      for(const dir of [-1,1]){
        const ground=Math.min(h-2,round(y+16+road*(dir<0 ? 0.48:.89)))
        for(const v of g.traffic.cars)if(v.active&&v.direction===dir){
          this.vehicle(v,center,v===g.traffic.cars.at(-1)?y+34:ground,night||menu,g.traffic.wetness>.1||menu)
        }
      }
    }
    if(!menu){
      const dusk=Math.max(0,Math.min(1,(p.time-1035)/135,(p.time-360)/60))
      if(dusk>0){
        c.fillStyle='rgba(22,25,71,'+(.24*dusk)+')'
        c.fillRect(0,0,w,h)
      }
    }
    if(menu||g.weather){
      const snow=!menu&&g.weather>=2
      const count=Math.min(this.drops.length,Math.floor(w*h*(this.reduced?0.5:this.quality+1)/1100))
      for(let i=0;i<count;i++){
        const [u,v,z]=this.drops[i]
        b(((u*w-this.time*g.wind*(10+z*14)-this.camera*(.18+z*.32))%w+w)%w,(v*h+this.time*(snow?14:86)*(1+z))%h,1,snow?1:5,snow?'#fff6dfba':'#b4d7ff66')
      }
    }
    this.screen?.draw(dt,['NIGHT_EVENT','DAY_SUMMARY','VICTORY','GAME_OVER'].includes(g.state))
    this.entityCount=camp?3:last-first+this.pedestrianCount+4
  }
  dispose(){this.disposed=true;this.screen?.dispose();this.observer.disconnect();this.canvas.remove()}
}
