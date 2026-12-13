import {streetLettering} from './StreetLettering.js'
import {pawOffset,vehicleHalfWidth,type Vehicle,type Walker} from './Traffic.js'
import {CROSSING_OFFSET,hasCrossing} from '../data/StreetLayout.js'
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
const vehicleRoof:Record<Vehicle['type'],number>={car:32,taxi:32,van:40,minibus:44,bus:51}


export class PixelStreet {
  readonly canvas=document.createElement('canvas')
  private c=this.canvas.getContext('2d',{alpha:false})!
  private observer=new ResizeObserver(()=>this.resize())
  private time=0
  private axis=1
  private phase=0
  private menuTaxi:Vehicle={
    active:true,direction:1,x:0,velocity:6,distance:0,type:'taxi',paint:'#ffb934',
    length:4.3,passed:false,cruise:6,load:0,door:false
  }
  private dogX=NaN
  private dogDir=1
  private ground=0
  private visible:Walker[]=[]
  private camera=0
  private lookAhead=0
  private zoom=1
  private wasMenu?:boolean
  private center=0
  worldX(fraction:number){
    return (fraction*this.canvas.width-this.center)/14
  }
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
    const desired=[330,249,195][this.zoom]
    const step=Math.max(1,round(h*ratio/desired))
    const logical=round(h*ratio/step)
    const height=Math.abs(logical-desired)<desired*.085?logical:desired
    this.canvas.height=Math.max(height,Math.ceil([205,160,126][this.zoom]*h/Math.max(1,w)))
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
  private waterfront(w:number,y:number){
    const b=this.rect.bind(this)
    const x=round(w*.405-this.camera*.062)
    const night='#493657', mid='#70455e', edge='#cd7c71'
    // Galata, stepped roof and timber viewing gallery across the water.
    b(x-8,y-42,17,45,night)
    b(x-7,y-42,10,43,mid)
    for(let i=0;i<18;i++)b(x-10+Math.floor(i*.55),y-47-i,21-2*Math.floor(i*.55),1,night)
    b(x,y-69,1,6,night)
    b(x,y-70,1,1,cream)
    b(x-11,y-47,23,6,night)
    for(let i=-3;i<=3;i++){
      b(x+i*3-1,y-46,2,3,i%2?gold:cream)
      b(x+i*3,y-40,1,5,edge)
    }
    b(x-11,y-41,23,1,edge)
    for(let i=0;i<4;i++)for(let j=-1;j<2;j++)b(x+j*5,y-32+i*7,2,3,i%2?'#f0a476':night)
    const d=x-72
    b(d-19,y-18,39,19,night)
    for(let i=0;i<12;i++){
      const r=round(Math.sqrt(144-i*i))
      b(d-r,y-19-i,r*2,1,night)
      b(d-r,y-19-i,1,1,edge)
    }
    b(d,y-34,1,6,night)
    for(const k of [-22,22]){
      b(d+k,y-42,3,45,night)
      b(d+k-1,y-39,5,2,mid)
      b(d+k+1,y-51,1,9,night)
      b(d+k,y-38,3,1,gold)
    }
    for(let i=0;i<9;i++)b(d-17+i*4,y-13,2,5,hash(i)<.6?gold:mid)
  }

  private tree(x:number,y:number,seed:number){
    const b=this.rect.bind(this)
    const palette=seed%3===1?['#522e48','#913c43','#c85436','#ee8343','#ffbf56']:
      ['#172835','#1e4345','#276059','#4a906a','#92b563']
    b(x-5,y-30,7,35,ink)
    b(x-4,y-28,4,31,'#734054')
    b(x-3,y-24,1,24,'#ac6459')
    for(let i=0;i<10;i++){
      b(x-4-i,y-20-i*2,4,5,ink)
      b(x+i,y-14-i*2,3,5,ink)
    }
    for(let j=0;j<22;j++){
      const a=x+round(hash(j+seed*7)*20)-10,z=y-24-round(hash(j*3+7)*13)
      const r=5+round(hash(j+14)*6)
      for(let v=-r;v<=r;v++){
        const n=round(Math.sqrt(r*r-v*v))
        b(a-n,z+v,n*2+1,1,palette[v< -r*.62?3:v<0?2:v<r*.7?1:0])
      }
      for(let k=0;k<10;k++)b(a-r*.7+hash(k+j)*r*1.4,z-r*.6+hash(k*8+j)*r,2+k%3,1,palette[k%5])
    }
    b(x-10,y-6,18,11,ink)
    b(x-9,y-4,16,7,'#9b5153')
    b(x-10,y-6,18,2,'#d5815a')
    b(x-8,y-4,3,7,'#c76c52')
  }

  private paving(w:number,y:number,center:number){
    const b=this.rect.bind(this)
    for(let row=0;row<3;row++){
      const offset=(center+row*7)%16
      for(let i=-2;i<w/16+1;i++){
        const x=i*16+offset,z=y+row*5
        b(x,z,15,4,row===0?'#483c56':'#594b65')
        b(x,z,15,1,'#756078')
        b(x+2,z+1,hash(i+row)*8+1,1,'#88708163')
      }
    }
    for(let i=0;i<w*1.2;i++){
      const x=(hash(i+30)*w+center%w+w)%w
      const z=y+19+hash(i*7+36)*(this.canvas.height-y-19)
      b(x,z,1+i%4,1,i%4?'#71617d33':'#080d2044')
    }
  }

  private shop(x:number,y:number,i:number,kind:number,night:boolean,showDistrict:boolean){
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
    b(x-76,top+5,152,3,'#19172c95')
    for(const side of [-1,1]){
      const a=x+side*73
      b(a,top+5,3,y-top-5,ink)
      b(a,top+5,1,y-top-5,'#827085')
      for(let k=0;k<4;k++)b(a-1,top+11+k*10,5,2,ink)
    }
    b(x-59,top-11,12,12,ink)
    b(x-61,top-12,16,3,'#554059')
    if(kind===2&&!this.reduced){
      for(let j=0;j<8;j++){
        const age=(j+this.time*1.8)%8
        b(x-55+age*age*.25+Math.sin(age*2)*2,top-15-age*3,4+round(age),3,age<4?'#ffdcb654':'#ffdcb62a')
      }
    }
    for(let j=0;j<115;j++) b(x-75+hash(j+31)*142,top+4+hash(j+11)*(y-top-6),7,2,'#473957')
    for(let j=-2;j<=2;j++){
      const a=x+j*28,lit=(night&&kind===2)||hash(i*11+j)>(night ? .28 : .57)
      b(a-10,y-99,21,29,ink)
      b(a-8,y-97,17,24,lit?'#da785a':'#4d6084')
      b(a-7,y-96,14,17,lit?cream:'#6687a7')
      b(a-1,y-97,2,25,ink)
      b(a-9,y-90,19,2,ink)
      b(a-12,y-73,25,4,ink)
      b(a-12,y-73,25,1,'#977083')
      b(a-11,y-101,23,2,'#9b7175')
      b(a-8,y-97,17,1,lit?'#fff4c3':'#939cbd')
      for(let k=0;k<4;k++){
        b(a+3,y-94+k*4,4,1,'#ffffff35')
        b(a-7,y-88+k*3,2,2,lit?'#ee9959':'#31405d')
      }
      if(area===2||area===4||kind===0){
        b(a-12,y-83,25,2,ink)
        for(let k=0;k<7;k++)b(a-12+k*4,y-82,1,10,ink)
        b(a-6,y-76,9,4,'#aa5946')
        b(a-7,y-79,11,3,'#508668')
        for(let m=0;m<5;m++){
          b(a-7+2*m,y-79-m%3,3,3,m%2?'#25605a':'#5d9461')
          b(a-7+2*m,y-80-m%3,2,2,m%2?'#ed7564':cream)
        }
      }
      if(lit){
        this.glow(a,y-87,18)
        if(night&&j%2===0){
          b(a-7,y-80,5,7,'#63364a')
          b(a-6,y-82,3,3,'#63364a')
        }
      }
    }
    b(x-79,y-69,158,69,ink)
    b(x-76,y-66,152,62,accent)
    b(x-73,y-64,146,16,ink)
    b(x-70,y-64,140,1,accent)
    c.font='700 11px "Pixelify Sans", monospace'
    c.textAlign='center'
    c.fillStyle=cream
    streetLettering(c,buildings[kind],x,y-52,134)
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
      for(let j=0;j<11;j++){
        b(l+8+j,y-34+j,3,1,'#fffad455')
        b(l+13+j,y-34+j,1,1,'#fffad455')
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
      this.glow(l+25,y-25,night&&kind===2?44:27)
      for(let k=0;k<36;k++)b(l+hash(k)*46,y+12+hash(k+7)*43,3+k%8,1,k%3?'#eb875744':'#ffc97955')
    }
    if(kind===0||kind===2||kind===6)for(let k=-84;k<84;k++){
      const z=y-76-Math.floor(12*(k/84)**2)
      b(x+k,z,1,1,ink)
      if(k%14===0){b(x+k,z,1,3,ink);b(x+k-1,z+3,3,3,cream);this.glow(x+k,z+4,8)}
    }
    b(x+76,y-58,3,62,ink)
    b(x+73,y-1,9,5,ink)
    b(x+72,y-66,11,13,ink)
    b(x+74,y-64,7,8,cream)
    b(x+70,y-68,15,3,ink)
    this.glow(x+77,y-60,24)
    if(!isStop(i)&&area!==3)this.tree(x-72,y,i)
    if(isStop(i)){
      b(x-74,y-32,2,39,ink)
      b(x-82,y-36,21,17,ink)
      b(x-81,y-35,19,15,'#33619c')
      b(x-78,y-33,13,10,cream)
      b(x-76,y-31,9,4,slate)
      for(const k of [0,8])b(x-77+k,y-24,3,3,ink)
      b(x-69,y-5,13,3,detail)
      b(x-67,y-2,2,7,ink)
      b(x-59,y-2,2,7,ink)
    }
    if(hasCrossing(i)){
      const height=this.canvas.height-y-17
      for(let k=0;k<8;k++)b(x+CROSSING_OFFSET*14-12-k,y+18+k*height/8,25+k*2,Math.max(2,Math.floor(height/14)),'#e2dfce77')
    }
    if(showDistrict){
      const street=streetNames[area],plaque=street.length*6+9
      b(x+69-plaque,y-89,plaque,16,ink)
      b(x+70-plaque,y-88,plaque-2,13,detail)
      c.fillStyle=ink
      streetLettering(c,street,x+69-round(plaque/2),y-78,plaque-4)
    }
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
  private person(x:number,y:number,dir:number,step:number,coat:string,variant=0,flowers=false){
    const c=this.c,b=this.rect.bind(this)
    c.save()
    c.translate(round(x),round(y))
    c.scale(dir,1)
    b(-10,-1,21,2,'#110f2499')
    b(-7,0,16,2,'#110f2466')
    for(const s of [-1,1]){
      const dx=round(s*(2.5+step*3.5)),rise=round(Math.max(0,-step*s)*2)
      b(s*2-2,-11,5,6,ink)
      b(dx-2,-7-rise,5,6,ink)
      b(dx-1,-7-rise,2,4,s===1?'#474563':'#33354d')
      b(dx-2,-3-rise,7,3,'#271c32')
      b(dx-1,-3-rise,4,2,'#8f5141')
      b(dx+3,-2-rise,2,1,'#d68955')
    }
    c.translate(0,-round(Math.abs(step)))
    b(-7,-21,14,14,ink)
    b(-6,-20,12,11,coat)
    b(-6,-18,2,9,'#14284160')
    b(4,-18,1,8,'#fff09666')
    for(let i=0;i<3;i++)b(3,-16+i*3,1,1,gold)
    b(-9,-18,5,10,'#633949')
    b(-9,-18,5,2,'#bc7955')
    b(-6,-30,13,11,ink)
    b(-3,-28,9,8,'#e99562')
    b(0,-27,6,6,'#ffc488')
    b(4,-26,1,2,ink)
    b(-3,-24,2,2,'#ffb473')
    b(6,-24,1,2,'#f3a269')
    b(2,-22,2,1,'#d5795b')
    if(variant){
      const hair=['#402b39','#6c4351','#b58762','#28273c'][variant%4]
      b(-6,-30,13,5,hair)
      b(-6,-27,4,variant%3?6:11,hair)
      if(variant%3===1){
        b(-6,-32,11,4,coat)
        b(-7,-29,15,2,ink)
        b(-5,-31,6,1,'#ffffff45')
      }else if(variant%3===2){
        b(-6,-31,8,4,hair)
        b(-7,-28,4,8,hair)
        b(1,-26,6,1,ink)
        b(3,-25,3,1,slate)
      }else if(!flowers){
        b(-6,-30,12,3,'#cec1b3')
        b(-6,-27,4,5,'#a78c86')
        b(0,-23,7,3,hair)
      }
      if(variant%2){
        b(-7,-21,14,2,variant%4===1?'#fac872':'#8ed4c0')
        b(-5,-19,3,6,variant%4===1?'#bc6345':'#428583')
      }
    }else{
      b(-11,-19,6,11,ink)
      b(-10,-18,4,9,'#8b4c44')
      b(-10,-17,5,3,'#c57d52')
      b(-8,-15,1,2,cream)
      b(-6,-28,4,6,'#603337')
      b(-6,-32,13,5,ink)
      b(-5,-33,10,6,'#c13f37')
      b(-4,-34,7,2,'#ff7a42')
      b(-3,-33,6,1,'#ff9956')
      b(-8,-30,16,4,ink)
      b(-7,-29,14,2,'#fa7844')
      for(let i=-6;i<6;i+=3)b(i,-29,1,2,'#ac3d39')
      b(-7,-21,14,3,'#dc6927')
      b(-6,-21,13,2,'#ffbb42')
      b(2,-21,4,1,cream)
      for(let k=0;k<7;k++){
        const dy=round(Math.sin(this.time*5-k*.67)*1.2)
        b(-7-k,-20+dy,1,3,k===5?'#da6a34':gold)
      }
    }
    const arm=-3-round(step*3)
    b(arm-1,-17,6,9,ink)
    b(arm,-17,4,6,variant?'#374261':'#276376')
    b(arm,-17,3,1,variant?'#626589':'#62bba5')
    b(arm,-10,4,2,'#d38b57')
    if(flowers){
      b(5,-16,3,7,'#296052')
      for(let j=0;j<3;j++){
        b(4+j*2,-18+j%2*2,3,3,j===1?cream:'#d94966')
        b(5+j*2,-17+j%2*2,1,1,gold)
      }
    }
    c.restore()
  }
  // Kaldırım ve geçit aynı ayak noktasını kullanır. Yalnızca geçitte derinlik değişir.
  private feet(w:Walker){
    const lane=this.ground+5+w.lane*4
    return round(lane+(this.canvas.height-3-lane)*w.depth)
  }
  walkerAt(horizontal:number,vertical:number,g:GameEngine){
    const x=this.worldX(horizontal),y=vertical*this.canvas.height
    for(let i=this.visible.length-1;i>=0;i--){
      const w=this.visible[i],dy=this.feet(w)-y
      if(!w.crossing&&Math.abs(w.x-x)*14<=9&&dy>=0&&dy<=(g.helper===w?51:32))return w.id
    }
  }
  private umbrella(x:number,y:number,dir:number,color:string){
    const b=this.rect.bind(this)
    b(x+6*dir,y-38,1,25,ink)
    b(x+5*dir-1,y-14,3,2,'#c88054')
    b(x-1,y-43,2,4,ink)
    for(let k=0;k<5;k++){
      const r=[5,10,13,15,17][k],top=y-41+2*k
      b(x-r,top,r*2,3,ink)
      b(x-r+1,top+1,r*2-2,2,color)
      b(x-2-k,top+1,4+2*k,2,'#ffffff20')
      b(x+r-5,top+1,4,2,'#251b3744')
    }
    b(x-17,y-31,34,1,ink)
    for(const d of [-16,-6,5,15])b(x+d,y-30,2,1,ink)
  }
  private pedestrian(w:Walker,g:GameEngine){
    const x=this.center+round(w.x*14),y=this.feet(w)
    const talking=g.state==='BUILDING_MODAL'&&g.panel.startsWith('aid')&&g.helperId===w.id
    const dir=talking?Math.sign(g.p.x-w.x)||w.dir:w.dir
    this.person(x,y,dir,!talking&&w.moving?Math.sin(w.phase):0,trim[(w.id+3)%7],w.id+1)
    if(g.weather&&w.id%3===1)this.umbrella(x,y,dir,w.id%2?'#545178':'#973852')
  }
  private hint(g:GameEngine,px:number){
    const b=this.rect.bind(this),helper=g.helper
    const x=this.center+round((helper?.x??0)*14)
    const marker=g.markerX
    if(marker!==null&&(!helper||Math.abs(helper.x-marker)>1.55)){
      const point=this.center+round(marker*14)
      for(let k=0;k<6;k++){
        b(point-5+k,this.ground-44+k,11-2*k,1,ink)
        if(k>0&&k<5)b(point-4+k,this.ground-44+k,9-2*k,1,'#ffd166')
      }
    }
    if(!helper)return
    const top=this.ground-47
    b(x-7,top,15,9,ink)
    b(x-6,top+1,13,7,'#91edc2')
    const tail=x+(px<x?-3:3)
    b(tail-2,top+8,4,3,ink)
    b(tail-1,top+8,2,2,'#91edc2')
    for(let dot=-1;dot<=1;dot++)b(x+dot*4-1,top+4,2,1,ink)
  }
  private companion(worldX:number,y:number,dt:number){
    const b=this.rect.bind(this)
    if(!Number.isFinite(this.dogX)||Math.abs(this.dogX-worldX)>100)this.dogX=worldX-this.axis*20
    const gap=worldX-this.dogX
    if(Math.abs(gap)>16)this.dogDir=Math.sign(gap)
    const move=Math.max(0,Math.abs(gap)-16)
    this.dogX+=Math.sign(gap)*Math.min(move,dt*105)
    const x=this.center+round(this.dogX)
    b(x-6,y+1,13,7,'#b36a43')
    b(x+this.dogDir*5-3,y-4,7,8,'#eb9955')
    b(x+this.dogDir*5,y-5,3,4,ink)
    for(const d of [-4,3])b(x+d,y+7,3,3,ink)
  }

  private harbour(w:number,y:number){
    const b=this.rect.bind(this), t=this.time
    this.waterfront(w,y)
    b(0,y,w,155,'#38617a')
    for(let j=0;j<52;j++){
      const x=w*.54+Math.sin(j*4+t*2)*(4+j*.2)
      b(x-j*.27,y+j,6+round(hash(j+8)*j*.6),1,j%3?'#ffbc7566':'#ffe39a99')
    }
    for(let i=0;i<w;i++){
      b((hash(i)*w+t*3)%w,y+hash(i+3)*65,2+i%9,1,i%4?'#97cfda66':'#ffbb7577')
    }
    const x=((w*.49+t*5-this.camera*.18)%(w+72)+w+72)%(w+72)-36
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
    const bus=v.type==='bus'||v.type==='minibus',van=v.type==='van',taxi=v.type==='taxi'
    // Perspektifte yol kaldırımdan daha yakın. Merkez, trafik simülasyonuna bağlı kalır.
    const l=vehicleHalfWidth(v.length),roof=vehicleRoof[v.type],x=round(center+v.x*14)
    if(x+l+36<0||x-l-36>this.canvas.width)return
    c.save()
    c.translate(x,ground)
    c.scale(v.direction,1)
    const paint=v.paint,shade='#170f335e',shine='#fff4c978'
    b(-l+1,-4,l*2,6,'#0c0f24bb')
    b(-l+7,-2,l*2-14,5,'#0d0e2188')
    if(wet)for(let j=0;j<7;j++){
      const drift=round(Math.sin(this.time*6+j)*3)
      b(-l+7+drift,3+j*2,l*2-18,1,paint+'55')
      b(l-6+drift,3+j*2,7,1,'#ffdd9366')
      b(-l+drift,3+j*2,5,1,'#f8605966')
    }
    const glass=bus&&night?'#bd735f':night?'#476183':'#396686'
    const rider=(a:number,z:number)=>{
      b(a,z,6,6,ink)
      b(a+1,z+2,5,4,'#a56856')
      b(a-2,z+6,10,4,slate)
    }
    if(bus||van){
      const edge=van?l-10:l-1
      b(-l,-roof+3,l+edge,roof-10,ink)
      b(-l+3,-roof,l+edge-6,5,ink)
      b(-l+2,-roof+3,l+edge-5,roof-12,paint)
      b(-l+4,-roof+2,l+edge-8,2,cream)
      b(-l+3,-roof+4,l+edge-6,1,shine)
      b(-l+2,-roof+6,l+edge-5,roof-23,ink)
      const count=van?1:v.type==='bus'?8:6
      const start=van?edge-20:-l+5
      const pane=Math.floor((edge-start-3)/count)
      if(van){
        b(-l+4,-roof+6,l+start-6,roof-22,paint)
        b(-l+7,-roof+9,l+start-12,roof-28,shade)
        b(-l+8,-roof+10,l+start-14,roof-30,paint)
      }
      for(let j=0;j<count;j++){
        const a=start+j*pane
        b(a,-roof+8,pane-2,roof-27,glass)
        b(a,-roof+8,pane-2,3,shine)
        if(j%3!==1||j===count-1)rider(a+3,-29)
        b(a+1,-roof+9,2,roof-29,'#a4def038')
      }
      if(bus){
        b(-l+14,-roof-2,27,3,ink)
        b(-l+16,-roof-2,23,1,'#8796a3')
        for(const a of [-l+14,l-30]){
          b(a,-roof+7,14,roof-25,ink)
          if(!v.door)for(const k of [2,8])b(a+k,-roof+9,4,roof-27,glass)
          else b(a+1,-roof+9,12,2,gold)
        }
      }else{
        for(let j=0;j<7;j++)b(edge-3+j,-roof+4+2*j,4,roof-18-2*j,ink)
      }
    }else{
      // Basamaklı tavan, eğimli ön cam ve iki ayrı yan cam.
      for(let j=0;j<8;j++){
        const a=-19-j*2,z=-roof+j*2
        b(a,z,30+j*4,2,ink)
        if(j>0)b(a+2,z,26+j*4,2,paint)
        if(j>1){
          b(a+5,z,20+j*4,2,glass)
          b(a+8,z,3,2,'#8ebccc')
          b(a+11,z,2,2,'#7194b2')
        }
      }
      b(-16,-roof+2,24,1,shine)
      rider(5,-27)
      b(-5,-roof+3,3,13,ink)
      b(-15,-roof+4,24,1,'#8faabd')
      b(16,-20,7,4,ink)
      b(17,-20,5,2,paint)
      if(taxi){
        b(-10,-roof-4,13,5,ink)
        b(-8,-roof-3,9,3,cream)
        for(let j=0;j<3;j++)b(-7+j*3,-roof-2,1,2,ink)
      }
    }
    b(-l,-18,l*2-2,13,ink)
    b(-l+2,-17,l*2-3,10,paint)
    b(-l+2,-17,l*2-5,1,shine)
    b(-l+1,-10,l*2-3,3,shade)
    b(-l+2,-7,l*2-4,1,'#858193')
    if(bus){
      b(-l+30,-15,l*2-61,3,cream)
      for(const a of [-l+14,l-30]){
        b(a,-18,14,13,ink)
        if(!v.door)for(const k of [2,8])b(a+k,-18,4,9,glass)
        else for(let i=0;i<3;i++)b(a+1,-7-i*3,12,1,i?slate:gold)
      }
    }else{
      b(-4,-16,1,10,shade)
      for(const a of [-19,-1])b(a,-15,5,2,ink)
      if(taxi)for(let k=-18;k<17;k+=4)b(k,-13,2,2,ink)
    }
    b(l-7,-15,7,4,cream)
    b(l-4,-15,4,2,'#fffbdc')
    b(-l,-15,5,5,'#e34b48')
    b(-l,-14,4,2,'#ffa274')
    b(-l,-8,6,2,'#97a4b2')
    b(l-6,-8,6,2,'#97a4b2')
    for(const side of [-1,1]){
      const axle=side*(l-(bus?30:13))
      b(axle-8,-11,16,8,ink)
      b(axle-6,-14,12,13,ink)
      b(axle-4,-15,8,15,ink)
      b(axle-5,-10,10,6,'#788498')
      b(axle-3,-12,6,10,'#788498')
      b(axle-3,-10,6,6,slate)
      b(axle-1+Math.sin(v.distance/.339)*3,-8+Math.cos(v.distance/.339)*3,2,2,cream)
      b(axle-1,-8,2,2,cream)
    }
    if(night||wet){
      this.glow(l,-13,20)
      for(let j=0;j<9;j++)b(l+j*4,-14,4,4+j,night?'#ffe8aa3a':'#ffe8aa19')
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
    if(this.zoom!==g.zoom){this.zoom=g.zoom;this.resize()}
    const paused=g.state==='PAUSED'||g.state==='BAG'||g.state==='SKILLS'
    if(paused||this.still&&g.state!=='PLAYING')dt=0
    this.time+=dt
    const {width:w,height:h}=this.canvas,p=g.p,c=this.c,b=this.rect.bind(this)
    const menu=['MENU','ORIGIN_SELECT','SETTINGS','STORIES'].includes(g.state),night=!menu&&(p.time>=1170||p.time<360)
    const portraitMenu=menu&&w<h
    const y=menu?round(h*(portraitMenu?.57:.716)):Math.min(h-90,round(h*(w<h?.67:.645)))
    const lead=Math.max(-1,Math.min(1,g.speed/4))*Math.min(36,w*.13)
    this.lookAhead+=((this.still||menu?0:lead)-this.lookAhead)*(1-Math.exp(-dt*4.4))
    const framing=Math.max(0,w*.5-22)
    const offset=Math.max(-framing,Math.min(framing,this.lookAhead+g.pan*w))
    const target=menu?-(portraitMenu?Math.min(w*.15,Math.max(0,w*.5-72)):w*.27):p.x*14+offset-(g.state==='NIGHT_EVENT'?w*.19:0)
    const delta=target-this.camera
    if(this.still||(!dt&&!paused)||Math.abs(delta)>Math.max(100,w*.65)||menu!==this.wasMenu)this.camera=target
    else if(Math.abs(delta)>1.1)this.camera+=delta*(1-Math.exp(-dt*(g.pan?22:9)))
    if(!menu)this.camera=Math.max(p.x*14-framing,Math.min(p.x*14+framing,this.camera))
    this.wasMenu=menu
    const center=this.center=round(w/2-this.camera)
    const sky=c.createLinearGradient(0,0,0,y)
    const palette=night?['#141936','#724868']:menu||p.time>=990?['#453e78','#ff885b']:p.time<650?['#5363a1','#f8ad86']:['#38658a','#94c7cb']
    sky.addColorStop(0,palette[0])
    sky.addColorStop(.58,palette[1])
    sky.addColorStop(1,'#ffc78a')
    c.fillStyle=sky
    c.fillRect(0,0,w,h)
    if(night)for(let j=0;j<61;j++){
      const x=hash(j)*w,z=hash(j+90)*y*.58
      b(x,z,1,1,'#ffdfaa88')
      if(j%11===0&&Math.sin(this.time*1.6+j)>.25){
        b(x-1,z,3,1,'#fff5cc70')
        b(x,z-1,1,3,'#fff5cc70')
      }
    }
    const progress=menu ? 0.77:Math.min(1,Math.max(0,(p.time-360)/810))
    const sun=round(w*(portraitMenu ? .24 : menu?.54:night ? .67 : .32+.36*progress))
    const sunY=portraitMenu ? h*.052 : h*(night ? .14 : .24-.16*Math.sin(progress*Math.PI))
    const radius=portraitMenu ? Math.min(10,Math.floor(h*.032)) : menu?17:13
    for(let j=-radius;j<=radius;j++){
      const r=round(Math.sqrt(radius*radius-j*j))
      b(sun-r,sunY+j,r*2,1,night?'#d4e3fc':cream)
    }
    this.glow(sun,sunY,portraitMenu?19:menu?60:36)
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
    b(0,y+16,w,h,'#222c43')
    b(0,y+17,w,6,'#14192d')
    b(0,y+23,w,1,'#696177')
    for(let j=-1;j<w/64+1;j++){
      const a=j*64+center%64
      b(a,y+28,31,1,'#efad6777')
      b(a+1,y+29,30,1,'#efad6733')
      if(j%3===0){
        b(a,y+18,19,5,ink)
        for(let k=0;k<6;k++)b(a+1+k*3,y+19,1,3,'#695e70')
      }
    }
    this.paving(w,y,center)
    b(0,y+15,w,2,'#80617a')
    if(!menu&&g.winter>=3){
      b(0,y+15,w,2,'#a4b9db')
      for(let i=-1;i<w/28+1;i++){
        const x=i*28+center%28
        b(x,y+14,19,2,'#dce7f5')
        b(x+4,y+13,9,1,'#f5f7fa')
      }
    }
    for(let i=-1;i<w/20+1;i++)b(i*20+center%20,y+11,1,5,ink)
    const first=Math.floor(-center/168),last=Math.ceil((w-center)/168)
    const camp=g.state==='NIGHT_EVENT'||g.state==='DAY_SUMMARY'
    if(camp){
      const fire=center+p.x*14+23
      if(p.windbreak){
        for(let i=0;i<10;i++){
          const x=fire-66+i*7,top=y-30+i%3
          b(x,top,7,y-top,ink)
          b(x+1,top+1,6,y-top-2,i%2?'#764658':'#925968')
          b(x+2,top+4,1,18,'#59364a')
          if(g.winter>=3)b(x,top-1,7,2,'#dce7f5')
        }
        b(fire-66,y-9,70,4,'#be805c')
      }
      b(fire-10,y-3,21,6,ink)
      for(let i=0;i<7;i++)b(fire-8+i*2,y-3,3,-8-round(5*Math.sin(this.time*8+i)),i%2?gold:cream)
      this.glow(fire,y-8,38)
    }
    for(let i=first;!camp&&i<=last;i++){
      if(i>=0&&i<BLOCK_COUNT)this.shop(center+i*168,y,i,menu&&i===0?2:place(i,p.seed),night||menu,menu?i===0&&center+69<w:i===g.zone)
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
    this.ground=y
    const visible=this.visible
    visible.length=0
    if(!camp&&!menu){
      const flower=center+round(g.floristX*14)
      this.person(flower,y+3,p.x<g.floristX?-1:1,0,'#c58549',6,true)
      for(const walker of g.street.walkers){
        const x=round(walker.x*14)+center
        if(x>=-24&&x<=w+24)visible.push(walker)
      }
      visible.sort((a,b)=>this.feet(a)-this.feet(b)||a.id-b.id)
    }
    this.pedestrianCount=visible.length
    let next=0
    const drawThrough=(depth:number)=>{
      while(next<visible.length&&this.feet(visible[next])<=depth)this.pedestrian(visible[next++],g)
    }
    drawThrough(y+12)
    if(Math.abs(g.speed)>.1)this.axis=Math.sign(g.speed)
    this.phase+=Math.abs(g.speed)*dt*2.7
    const px=center+round(menu?(portraitMenu?-14:-29):p.x*14)
    if(!menu&&g.walkingTo!==null){
      const point=Math.max(8,Math.min(w-8,center+g.walkingTo*14))
      for(let i=0;i<5;i++){
        b(point-i,y+13-i,2*i+1,1,ink)
        if(i>0)b(point-i+1,y+13-i,2*i-1,1,'#80efbe')
      }
    }
    if(!camp&&!menu&&g.breakfastReady){
      const x=center-16
      b(x-1,y+9,13,4,ink)
      b(x,y+9,11,3,'#fff1cc')
      b(x+1,y+5,9,6,'#99451d')
      b(x+2,y+4,7,6,'#ffa841')
      b(x+4,y+6,3,2,ink)
      for(let i=0;i<3;i++)b(x+3+i*2,y+5+i%2,1,1,'#fff1cc')
    }
    if(!camp)this.cat(g,center,y+10)
    if(!menu&&p.dog)this.companion(p.x*14,y+2,dt)
    else this.dogX=NaN
    const feet=y+12
    this.person(px,feet,this.axis,Math.abs(g.speed)>.1?Math.sin(this.phase):0,'#36777c')
    if(!menu&&p.umbrella&&g.weather)this.umbrella(px,feet,this.axis,'#bc4857')
    if(!camp){
      const road=h-y-16
      for(let i=-1;i<=w/52;i++)b(i*52+center%52,y+16+road*.5,24,1,'#c1a68177')
      if(menu){
        const taxi=this.menuTaxi
        const start=w*(portraitMenu?.53:.68)
        taxi.distance=this.still?0:this.time*taxi.velocity
        taxi.x=((start+70+taxi.distance*14)%(w+295)-70)/14
        this.vehicle(taxi,0,Math.min(h-5,y+(portraitMenu?58:62)),true,true)
      }
      const cars=g.traffic.cars
      // Durak şeridini önce çiz. Araç tavanı, oyuncunun ayak çizgisini geçmez.
      const stopY=y+68,farY=Math.max(stopY+4,round(y+16+road*.55))
      const nearY=Math.min(h-5,Math.max(farY+10,round(y+16+road*.91)))
      const service=cars[cars.length-1],wet=g.traffic.wetness>.1
      if(!menu&&service.active){
        drawThrough(stopY)
        this.vehicle(service,center,stopY,night,wet)
      }
      for(const dir of [-1,1]){
        const ground=dir<0?farY:nearY
        drawThrough(ground)
        for(const v of cars)if(!menu&&v!==service&&v.active&&v.direction===dir){
          this.vehicle(v,center,ground,night,wet)
        }
      }
      drawThrough(h)
      if(g.state==='PLAYING')this.hint(g,px)
    }
    if(!menu){
      const dusk=Math.max(0,Math.min(1,(p.time-1035)/135,(p.time-360)/60))
      if(dusk>0){
        c.fillStyle='rgba(22,25,71,'+(.24*dusk)+')'
        c.fillRect(0,0,w,h)
      }
    }
    if(!menu&&g.weather){
      const snow=g.weather>=2
      const density=g.weather===3?2.2:1
      const count=Math.min(this.drops.length,Math.floor(w*h*density*(this.reduced?0.65:this.quality+1)/1100))
      for(let i=0;i<count;i++){
        const [u,v,z]=this.drops[i]
        const x=((u*w-this.time*g.wind*(10+z*14)-this.camera*(.18+z*.32))%w+w)%w
        const size=snow&&z>.88?2:1
        b(x,(v*h+this.time*(snow?14:86)*(1+z))%h,size,snow?size:5,snow?'#fff6dfba':'#b4d7ff66')
      }
    }
    this.screen?.draw(dt,['NIGHT_EVENT','DAY_SUMMARY','VICTORY','GAME_OVER'].includes(g.state))
    this.entityCount=camp?3:last-first+this.pedestrianCount+4
  }
  dispose(){this.disposed=true;this.screen?.dispose();this.observer.disconnect();this.canvas.remove()}
}
