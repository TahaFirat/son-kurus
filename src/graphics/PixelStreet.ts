import type { PixelScreen } from './PixelScreen.js'
import { place, type GameEngine } from '../core/GameEngine.js'
import { buildings } from '../data/GameContent.js'

const ink='#16172e', slate='#373453', cream='#ffe6ad', gold='#ffae57'
const trim=['#478f88','#6375a7','#bd5444','#448073','#3d939e','#9c5878','#bd7746']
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
  quality=1
  entityCount=1
  pedestrianCount=2

  constructor(host:HTMLElement){
    this.canvas.style.imageRendering='pixelated'
    host.append(this.canvas)
    this.observer.observe(host)
    if(window.WebGL2RenderingContext)void this.attachScreen(host)
    this.resize()
  }
  private async attachScreen(host:HTMLElement){
    try {
      const { PixelScreen }=await import('./PixelScreen.js')
      if(this.disposed)return
      const context=document.createElement('canvas').getContext('webgl2',{alpha:false,antialias:false})
      if(!context)return
      this.screen=new PixelScreen(this.canvas,context)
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
    const c=this.c,g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'#ffb44861')
    g.addColorStop(1,'#ff853000')
    c.fillStyle=g
    c.fillRect(x-r,y-r,r*2,r*2)
  }
  private shop(x:number,y:number,i:number,kind:number,night:boolean){
    const b=this.rect.bind(this),accent=trim[kind],c=this.c
    const top=y-105-Math.floor(hash(i)*21)
    b(x-78,top,156,y-top,ink)
    b(x-76,top+4,152,y-top-4,slate)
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
      for(let k=0;k<11;k++){
        b(l-2+k*5,y-46,5,8,k%2?accent:cream)
        b(l-2+k*5,y-38,5,2,k%2?'#442c48':'#f0aa78')
      }
      if(kind===4){b(l+19,y-30,12,4,'#c43543');b(l+23,y-34,4,12,'#c43543')}
      this.glow(l+25,y-25,27)
      for(let k=0;k<36;k++)b(l+hash(k)*46,y+12+hash(k+7)*43,3+k%8,1,k%3?'#eb875744':'#ffc97955')
    }
    for(let k=-84;k<84;k++){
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
  private person(x:number,y:number,dir:number,step:number,coat:string){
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
    b(-6,-32,12,5,'#ae3b38')
    b(-3,-34,7,2,'#db5840')
    b(-7,-29,15,3,'#fa7844')
    b(-7,-21,14,3,gold)
    b(-9,-19,5,2,gold)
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
  private traffic(w:number,y:number){
    const b=this.rect.bind(this),t=this.time
    const x=(t*48+w*.07)%(w+620)-96
    b(x,y,92,26,ink)
    b(x+1,y+1,90,22,'#367e89')
    b(x+1,y+2,90,14,ink)
    for(let i=0;i<10;i++){
      b(x+3+i*9,y+4,6,10,'#f8b470')
      if(i%3)b(x+4+i*9,y+9,4,5,slate)
    }
    b(x+1,y+17,90,2,cream)
    for(const i of [12,72]){
      b(x+i,y+22,9,7,ink)
      b(x+i+2,y+24,5,3,slate)
    }
    b(x+88,y+20,4,3,cream)
    this.glow(x+93,y+22,18)
    const a=w-((t*10+w*.22)%(w+30)),z=y-13
    b(a,z,11,5,ink)
    b(a-2,z-4,6,6,ink)
    b(a-2,z-6,2,2,ink)
    b(a+2,z-6,2,2,ink)
    b(a-1,z-2,1,1,gold)
    b(a+10,z-4+round(Math.sin(t*4)),2,6,ink)
    for(const i of [1,8])b(a+i+round(Math.sin(t*8+i*3)),z+4,2,3,ink)
  }
  update(dt:number,g:GameEngine){
    this.time+=dt
    const {width:w,height:h}=this.canvas,p=g.p,c=this.c,b=this.rect.bind(this)
    const menu=g.state==='MENU',night=!menu&&(p.time>=1170||p.time<360)
    const y=round(h*.73),target=p.x*14-(menu?(w>h?w*.21:0)+Math.sin(this.time*.22)*9:g.state==='NIGHT_EVENT'?w*.19:0)
    if(!dt||Math.abs(this.camera-target)>90)this.camera=target
    this.camera+=(target-this.camera)*Math.min(1,dt*10)
    const center=round(w/2-this.camera)
    const sky=c.createLinearGradient(0,0,0,y)
    const palette=night?['#141936','#724868']:menu||p.time>=990?['#453e78','#ff885b']:p.time<650?['#5363a1','#f8ad86']:['#38658a','#94c7cb']
    sky.addColorStop(0,palette[0])
    sky.addColorStop(.58,palette[1])
    sky.addColorStop(1,'#ffc78a')
    c.fillStyle=sky
    c.fillRect(0,0,w,h)
    for(let j=0;j<61;j++) b(hash(j)*w,hash(j+90)*y*.58,1,1,'#ffdfaa88')
    const sun=round(w*.77)
    for(let j=-13;j<=13;j++){
      const r=round(Math.sqrt(169-j*j))
      b(sun-r,h*.16+j,r*2,1,cream)
    }
    this.glow(sun,h*.16,36)
    for(let layer=1;layer<=2;layer++){
      const scroll=this.camera*layer*.18
      for(let i=Math.floor(scroll/25)-1;i<Math.ceil((scroll+w)/25);i++){
        const x=i*25-scroll,top=round(y*(.3+layer*.12+hash(i+layer*13)*.26))
        b(x,top,26,y-top,layer===1?'#624369':'#332f52')
        b(x+6,top-8,3,9,slate)
        for(let k=0;k<16;k++)if(hash(k+i)>.4)b(x+3+k%4*6,top+5+Math.floor(k/4)*7,3,3,'#ffab6855')
      }
    }
    this.harbour(w,y-54)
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
      if(i>=0&&i<14)this.shop(center+i*168,y,i,place(i,p.seed),night)
    }
    this.pedestrianCount=camp?0:Math.max(2,Math.ceil(w/116))
    for(let j=0;j<this.pedestrianCount;j++){
      const dir=j%2?1:-1
      this.person(((this.time*12*dir+center+j*161)%(w+60)+w+60)%(w+60)-30,y+2,dir,Math.sin(this.time*6+j),[slate,trim[2],trim[5],trim[0]][j%4])
    }
    if(Math.abs(g.speed)>.1)this.axis=Math.sign(g.speed)
    this.phase+=Math.abs(g.speed)*dt*2.7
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
    if(!camp)this.traffic(w,y+22)
    if(menu||g.weather){
      const snow=!menu&&g.weather>=2
      const count=Math.min(this.drops.length,Math.floor(w*h*(this.quality+1)/1100))
      for(let i=0;i<count;i++){
        const [u,v,z]=this.drops[i]
        b(((u*w-this.time*(10+z*14))%w+w)%w,(v*h+this.time*(snow?14:86)*(1+z))%h,1,snow?1:5,snow?'#fff6dfba':'#b4d7ff66')
      }
    }
    this.screen?.draw(dt,['NIGHT_EVENT','DAY_SUMMARY','VICTORY','GAME_OVER'].includes(g.state))
    this.entityCount=camp?3:last-first+this.pedestrianCount+4
  }
  dispose(){this.disposed=true;this.screen?.dispose();this.observer.disconnect();this.canvas.remove()}
}
