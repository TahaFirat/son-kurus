import * as T from 'three'
import { BLOCK_COUNT, isStop, place } from '../core/GameEngine.js'
import { buildings } from '../data/GameContent.js'
import { ShopWindows } from './ShopWindow.js'
import { brickWall, plasterWall, makeTexture, signTexture, windowGlow } from './ProceduralTextures.js'

const paint = [0x236464,0x374e66,0xa74026,0x3c665d,0x246e75,0x723744,0x744332]
const accents = ['#96ffdd','#acdfff','#ffce79','#b5f5ad','#a2fafa','#ffbed7','#ffe19b']
const iron = 0x182739, ivory = 0xffdfac, oak = 0x9a5734
const quarters = [
  {wall:0xffead2,trim:0x287e84,brick:false,height:7.4},
  {wall:0xf4d4ac,trim:0x9e403b,brick:true,height:9.6},
  {wall:0xe2c290,trim:0x6b4232,brick:false,height:7.9},
  {wall:0xcebdba,trim:0x44627c,brick:true,height:6.4},
  {wall:0xf1ddca,trim:0x58734c,brick:false,height:10.4},
  {wall:0xb4c2d0,trim:0x495574,brick:true,height:11.2}
]

// One draw per finish, including the small fittings and shop displays.
class Batch {
  private transforms: T.Matrix4[] = []
  private colors: T.Color[] = []
  add(x:number,y:number,z:number,w:number,h:number,d:number,color:number,tilt=0) {
    this.transforms.push(new T.Matrix4().makeRotationX(tilt).scale(new T.Vector3(w,h,d)).setPosition(x,y,z))
    this.colors.push(new T.Color(color))
  }
  flush(group:T.Group, material:T.Material, shadows=true,geometry:T.BufferGeometry=new T.BoxGeometry()) {
    const mesh = new T.InstancedMesh(geometry,material,this.colors.length)
    this.transforms.forEach((matrix,i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,this.colors[i])
    })
    mesh.castShadow = mesh.receiveShadow = shadows
    group.add(mesh)
  }
}

export class District {
  private windows=new ShopWindows()
  private botany=new T.MeshStandardMaterial({roughness:.88})
  private surfaces = [brickWall(256),plasterWall(256)].map(c=>makeTexture(c,3,2))
  private walls = quarters.map(({wall,brick})=>{
    const map=this.surfaces[brick?0:1]
    return new T.MeshStandardMaterial({map,color:wall,bumpMap:map,bumpScale:.08,roughness:.87})
  })
  private flags = new Set<T.Mesh<T.PlaneGeometry,T.MeshStandardMaterial>>()
  private cloth = quarters.map(q=>new T.MeshStandardMaterial({color:q.trim,side:T.DoubleSide}))
  private fittings = new T.MeshStandardMaterial({roughness:.62})
  private light = new T.MeshBasicMaterial({toneMapped:false})
  private glass = new T.MeshBasicMaterial({map:makeTexture(windowGlow()),toneMapped:false})
  private signs = new Map<number,T.MeshBasicMaterial>()
  private halo: T.SpriteMaterial
  private pool: T.MeshBasicMaterial

  constructor(glow:T.Texture) {
    const options = {map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}
    this.halo = new T.SpriteMaterial({...options,opacity:.52})
    this.pool = new T.MeshBasicMaterial({...options,opacity:.26})
  }

  illuminate(night:number,wind:number,time:number){
    this.windows.illuminate(night)
    this.halo.opacity=.12+.54*night
    this.pool.opacity=.06+.31*night
    this.glass.color.setScalar(.73+1.03*night)
    this.light.color.setScalar(1.36+1.95*night)
    for(const flag of this.flags){
      const pos=flag.geometry.getAttribute('position')
      for(let i=0;i<pos.count;i++){
        const u=i%13/12
        const wave=Math.sin(7*u-time*wind*2.8+flag.position.x)
        pos.setXYZ(i,-u*(.68+wind*.07),-.44*Math.floor(i/13)-.15*u+.04*u*wave,u*.13*wave)
      }
      pos.needsUpdate=true
      flag.geometry.computeVertexNormals()
    }
  }

  block(index:number,seed:number) {
    const group = new T.Group()
    group.position.x = index*12
    if(index<0)return group
    const district=Math.min(5,Math.floor(index/5))
    const {trim,height}=quarters[district]
    const kind = place(index,seed)
    const color = paint[kind]
    const solid = new Batch(), panes = new Batch(), lamps = new Batch(), plants=new Batch()
    const box = solid.add.bind(solid)
    const top=height+(index%3)*.38
    const wall = new T.Mesh(new T.BoxGeometry(10.6,top,3),this.walls[district])
    wall.position.set(0,top/2,-2.95)
    wall.receiveShadow = wall.castShadow = true
    group.add(wall)
    box(0,top,-2.86,10.93,.22,3.75,trim)
    box(0,top-.18,-1.39,10.85,.11,.47,ivory)
    for(const side of [-1,1]){
      for(let i=0;i<Math.floor((top-3.8)/.38);i++)
        box(side*5.09,3.93+i*.38,-1.39,i%2?.41:.57,.35,.23,0xd2b796)
      box(side*5.25,1.35,-1.19,.27,2.7,.32,trim)
      box(side*5.25,.25,-1.16,.36,.5,.42,iron)
      box(side*5.25,2.59,-1.14,.43,.17,.46,ivory)
    }
    box(4.5,top+.45,-2.5,.67,1.23,.57,0x674234)
    for(let y=6.94;y<top-.6;y+=2.04)for(let j=-2;j<=2;j++){
      const x=j*2.08
      box(x,y,-1.41,1.48,1.69,.2,trim)
      panes.add(x,y,-1.28,1.27,1.48,.06,(index+j)%3===0?ivory:0x597488)
      box(x,y-.81,-1.18,1.7,.09,.46,ivory)
    }
    const flag=new T.Mesh(new T.PlaneGeometry(1,.44,12,1),this.cloth[district])
    flag.position.set(-4.74,4.63,.01)
    flag.frustumCulled=false
    group.add(flag)
    this.flags.add(flag)
    box(-4.74,4.2,0,.045,1.08,.045,iron)
    box(-4.74,3.71,-.67,.066,.07,1.44,iron)

    // Recessed entrance, brass fittings and a projecting illuminated fascia.
    box(0,1.38,-1.38,10.6,2.76,.18,color)
    box(0,1.27,-1.23,1.8,2.54,.2,iron)
    panes.add(0,1.62,-1.11,1.3,1.46,.05,0xadceea)
    box(0,.45,-1.12,1.3,.58,.08,oak)
    for(const side of [-1,1]){
      box(side*.725,1.3,-1.068,.113,2.42,.09,oak)
      box(side*.55,1.04,-1.035,.13,.47,.047,0x593e28)
      box(side*.98,1.99,-1.06,.13,.44,.23,iron)
      lamps.add(side*.98,1.99,-.922,.11,.29,.08,0xffdb9b)
    }
    for(const y of [.82,2.01,2.42])box(0,y,-1.058,1.42,.079,.069,oak)
    box(0,1.29,-1.047,.05,2.24,.048,oak)
    lamps.add(.58,1.05,-1,.055,.38,.07,ivory)
    box(0,.08,-.97,2.1,.16,.84,0x82919b)
    box(0,3.19,-1.2,10.9,.94,.57,iron)
    for(const y of [2.76,3.61])box(0,y,-.89,10.88,.043,.095,0xc59965)
    if (!this.signs.has(kind)) this.signs.set(kind,new T.MeshBasicMaterial({
      map:makeTexture(signTexture(buildings[kind],accents[kind],'#10222c')),toneMapped:false
    }))
    const sign = new T.Mesh(new T.PlaneGeometry(5.68,.81),this.signs.get(kind)!)
    sign.position.set(0,3.19,-.889)
    if(index>=0 && index<BLOCK_COUNT) group.add(sign)
    else sign.geometry.dispose()
    this.windows.add(group,kind)
    for(const side of [-1,1]){
      const x = side*3.04
      lamps.add(side*4.07,3.2,-.9,1.75,.028,.05,0xffcb82)
      for(const step of [-1,1])box(side*4.07,3.2+step*.071,-.89,1.44,.017,.038,0xc59965)
      box(x,1.46,-1.23,3.72,2.22,.19,iron)
      for(const dx of [-.73,.73]) box(x+dx,1.45,-1.018,.049,2.02,.097,iron)
      box(x,2.11,-.98,3.51,.08,.1,iron)
      box(x,.46,-.95,3.83,.14,.56,ivory)
      for(let j=0;j<11;j++){
        const col = district===3?trim:j%2&&kind!==1 ? ivory : color
        box(x+(j-5)*.35,2.6,-.72,.35,.07,1.14,col,.26)
        box(x+(j-5)*.35,2.36,-.17,.35,.22,.07,col)
      }
      lamps.add(x,2.385,-.61,3.14,.028,.063,kind===4?0xcbffff:0xffc268)
      box(x,.21,-1.03,3.61,.37,.1,trim)
      for(let j=-1;j<=1;j++)box(x+1.15*j,.21,-.97,1.06,.25,.053,color)
      if(kind===4){
        lamps.add(x,1.66,-.68,.64,.16,.06,0xff5851)
        lamps.add(x,1.66,-.68,.16,.64,.06,0xff5851)
      }
      box(side*5.11,2.82,-1.24,.14,5.64,.18,iron)
      const pool = new T.Mesh(new T.PlaneGeometry(4,5.6),this.pool)
      pool.rotation.x = -Math.PI/2
      pool.position.set(x,.018,1.45)
      group.add(pool)
    }
    for(let j=-2;j<=2;j++){
      const x=j*2.08
      box(x,4.83,-1.39,1.57,2,.24,iron)
      for(const side of [-1,1]){
        box(x+side*.9,4.94,-1.19,.28,1.72,.12,trim)
        for(let s=0;s<10;s++)box(x+side*.9,4.26+s*.15,-1.121,.26,.042,.04,iron)
      }
      panes.add(x,4.83,-1.24,1.35,1.8,.08,(j+kind)%3?0xffe4bc:0x345171)
      box(x,3.92,-1,1.84,.12,.9,ivory)
      box(x,4.59,-.59,1.83,.07,.07,iron)
      for(let k=-4;k<=4;k++) box(x+k*.21,4.26,-.59,.034,.66,.034,iron)
      if((index+j)%2===0&&district!==3){
        box(x,4.19,-.5,1.2,.19,.22,0x9d543c)
        for(let k=-4;k<=4;k++){
          plants.add(x+k*.125,4.32,-.49,.12,.17+Math.sin(k)*.09,.15,k%2?0x578143:0x305a4d,k*.92)
          plants.add(x+k*.125,4.43+Math.sin(k)*.05,-.38,.056,.067,.06,k%2?0xef6858:ivory)
        }
      }
    }
    // Street lanterns, hanging festoon cables and distant apartment lights.
    box(4.59,1.79,.62,.092,3.58,.092,iron)
    box(4.59,.28,.62,.26,.56,.26,iron)
    box(4.59,3.55,.62,.53,.11,.53,iron)
    lamps.add(4.59,3.82,.62,.34,.46,.34,0xffdc90)
    box(4.59,4.1,.62,.61,.12,.61,iron)
    for(const dx of [-.18,.18])for(const dz of [-.18,.18])box(4.59+dx,3.82,.62+dz,.027,.47,.027,iron)
    box(4.59,4.2,.62,.35,.092,.35,iron)
    box(4.59,4.29,.62,.09,.14,.09,0xc4823a)
    const halo = new T.Sprite(this.halo)
    halo.position.set(4.59,3.82,.88)
    halo.scale.setScalar(2.9)
    group.add(halo)
    const points:T.Vector3[]=[]
    for(let i=0;i<=32;i++){
      const v=new T.Vector3(4.59-i*.375,4.12-.56*Math.sin(i*Math.PI/32),.62)
      points.push(v)
      if(i%2) lamps.add(v.x,v.y-.055,v.z,.065,.11,.065,i%4===1?0xffcf78:0xffebc4)
    }
    const cable=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),32,.014,4),this.fittings)
    group.add(cable)
    if(district!==0){
      box(6,4,-8,4,8,3,0x243853)
      for(let i=0;i<18;i++) lamps.add(5+i%3,.8+Math.floor(i/3)*1.15,-6.45,.47,.6,.1,i%4?0x436482:0xf8b673)
    }
    if(district===3){
      for(let i=0;i<2;i++){
        box(4.56-i*.4,4.6,-.33,.14,2.03,.15,0x859ba2)
        box(4.56-i*.4,5.6,-.33,.22,.12,.24,iron)
      }
      for(let k=0;k<8;k++)box(-2.7+k*.24,.07,1.33,.19,.14,.2,k%2?iron:0xd79f3e)
    }else if(district===1||district===2){
      for(let k=0;k<5;k++){
        box(1.76+k*.37,.27,.62,.35,.52,.42,oak)
        for(let j=0;j<4;j++)box(1.66+k*.37+j%2*.16,.57,.5+Math.floor(j/2)*.19,.15,.12,.14,[0xd8a649,0x88a447,0xc65338][k%3])
      }
    }else{
      const x=district===4?1.94:5.29
      box(x,.29,.09,.76,.58,.76,0x735548)
      box(x,1.33,.09,.16,2.16,.17,oak)
      for(let k=0;k<105;k++){
        const r=.66*Math.sqrt(k/105),v=Math.cos(k*53)
        const green=[0x224e39,0x598341,0x376f43,0x86a44f][k%4]
        plants.add(x+Math.sin(k*2.4)*r,2.58+(.92-r*.72)*v,.09+Math.cos(k*2.4)*r,
          .12+.07*Math.cos(k),.21,.17,k%13?green:0xda842c,k*.4)
      }
    }
    // Sort bins, benches and repair stations by their actual interaction zones.
    box(-3.18,.45,1.22,.88,.85,.7,0x345860)
    box(-3.18,.91,1.22,.99,.12,.79,iron)
    for(let i=-2;i<=2;i++) box(-3.18+i*.15,.45,1.58,.044,.68,.05,0x5c8686)
    if(index%3){
      const h=index%3===1 ? .48 : .88
      for(const dx of [-.81,.81]) box(3+dx,h/2,-.26,.1,h,.56,iron)
      for(let i=0;i<4;i++) box(3,h,-.55+i*.19,2.1,.1,.17,oak)
      if(index%3===1){
        for(const dx of [-.81,.81]) box(3+dx,.78,-.56,.09,.7,.09,iron)
        for(let i=0;i<3;i++) box(3,.76+i*.16,-.55,2.1,.13,.08,oak)
      } else {
        box(3.56,1.12,-.26,.65,.38,.41,0xb43929)
        box(3.56,1.3,-.26,.68,.075,.44,iron)
      }
    }
    if(isStop(index)){
      box(-4.9,1.25,.7,.08,2.5,.08,iron)
      box(-4.9,2.5,.7,.85,.84,.1,0x285892)
      lamps.add(-4.9,2.5,.77,.56,.4,.04,ivory)
      box(-4.9,2.55,.8,.45,.16,.04,iron)
      box(-4.3,2.22,-.13,2.06,.092,1.24,trim,.08)
      lamps.add(-4.3,2.16,.31,1.75,.032,.055,ivory)
      for(const dx of [-.89,.89])box(-4.3+dx,1.1,-.56,.068,2.21,.068,iron)
    }
    if(index%5===2){
      for(let j=0;j<11;j++)box(0,-.083,3.96+j*.58,1.97,.012,.28,0xb8b6a9)
    }
    solid.flush(group,this.fittings)
    panes.flush(group,this.glass,false)
    lamps.flush(group,this.light,false)
    plants.flush(group,this.botany,true,new T.IcosahedronGeometry(1,0))
    return group
  }

  release(group:T.Group) {
    for(const flag of this.flags)if(flag.parent===group)this.flags.delete(flag)
    group.traverse(o=>{
      if(o instanceof T.InstancedMesh) o.dispose()
      if(o instanceof T.Mesh) o.geometry.dispose()
    })
    group.removeFromParent()
  }

  dispose() {
    this.windows.dispose()
    this.botany.dispose()
    this.flags.clear()
    this.cloth.forEach(m=>m.dispose())
    for(const mat of [...this.walls,...this.signs.values(),this.glass,this.fittings,this.light]){
      mat.map?.dispose()
      mat.dispose()
    }
    this.halo.dispose()
    this.pool.dispose()
  }
}
