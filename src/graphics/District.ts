import * as T from 'three'
import { BLOCK_COUNT, isStop, place } from '../core/GameEngine.js'
import { buildings } from '../data/GameContent.js'
import { brickWall, plasterWall, makeTexture, signTexture, windowGlow } from './ProceduralTextures.js'

const paint = [0x31868a,0x576ba1,0xbc5134,0x527a62,0x348190,0x865578,0x96603e]
const accents = ['#96ffdd','#acdfff','#ffce79','#b5f5ad','#a2fafa','#ffbed7','#ffe19b']
const iron = 0x182739, ivory = 0xffdfac, oak = 0x9a5734

// One draw per finish, including the small fittings and shop displays.
class Batch {
  private transforms: T.Matrix4[] = []
  private colors: T.Color[] = []
  add(x:number,y:number,z:number,w:number,h:number,d:number,color:number,tilt=0) {
    this.transforms.push(new T.Matrix4().makeRotationX(tilt).scale(new T.Vector3(w,h,d)).setPosition(x,y,z))
    this.colors.push(new T.Color(color))
  }
  flush(group:T.Group, material:T.Material, shadows=true) {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(),material,this.colors.length)
    this.transforms.forEach((matrix,i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,this.colors[i])
    })
    mesh.castShadow = mesh.receiveShadow = shadows
    group.add(mesh)
  }
}

export class District {
  private walls = [brickWall(256),plasterWall(256)].map(c =>
    new T.MeshStandardMaterial({map:makeTexture(c,3,2),roughness:.86}))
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

  block(index:number,seed:number) {
    const group = new T.Group()
    group.position.x = index*12
    const kind = place(index+7,seed)
    const color = paint[kind]
    const solid = new Batch(), panes = new Batch(), lamps = new Batch()
    const box = solid.add.bind(solid)
    const wall = new T.Mesh(new T.BoxGeometry(10.6,8,3),this.walls[kind%2])
    wall.position.set(0,4,-2.95)
    wall.receiveShadow = wall.castShadow = true
    group.add(wall)

    // Recessed entrance, brass fittings and a projecting illuminated fascia.
    box(0,1.38,-1.38,10.6,2.76,.18,color)
    box(0,1.27,-1.23,1.8,2.54,.2,iron)
    panes.add(0,1.62,-1.11,1.3,1.46,.05,0xadceea)
    box(0,.45,-1.12,1.3,.58,.08,oak)
    lamps.add(.58,1.05,-1,.055,.38,.07,ivory)
    box(0,.08,-.97,2.1,.16,.84,0x82919b)
    box(0,3.19,-1.2,10.9,.94,.57,iron)
    if (!this.signs.has(kind)) this.signs.set(kind,new T.MeshBasicMaterial({
      map:makeTexture(signTexture(buildings[kind],accents[kind],'#10222c')),toneMapped:false
    }))
    const sign = new T.Mesh(new T.PlaneGeometry(4.45,.91),this.signs.get(kind)!)
    sign.position.set(0,3.19,-.9)
    if(index>=0 && index<BLOCK_COUNT) group.add(sign)
    else sign.geometry.dispose()
    for(const side of [-1,1]){
      const x = side*3.04
      lamps.add(side*3.72,3.2,-.9,2.42,.038,.05,0xffcb82)
      box(x,1.46,-1.23,3.72,2.22,.19,iron)
      panes.add(x,1.48,-1.11,3.46,1.96,.04,kind===4?0xa6edff:0xffe3bb)
      for(const dx of [-1.15,0,1.15]) box(x+dx,1.45,-.99,.07,2.02,.1,iron)
      box(x,2.11,-.98,3.51,.08,.1,iron)
      box(x,.46,-.95,3.83,.14,.56,ivory)
      for(let j=0;j<11;j++){
        const col = j%2 ? ivory : color
        box(x+(j-5)*.35,2.6,-.72,.35,.07,1.14,col,.26)
        box(x+(j-5)*.35,2.36,-.17,.35,.22,.07,col)
      }
      for(let row=0;row<2;row++){
        const y=.63+row*.58
        box(x,y,-.91,3.42,.07,.28,oak)
        for(let j=0;j<12;j++){
          const h = kind===2 ? .16 : .15+((j*7+kind+row)%5)*.055
          box(x+(j-5.5)*.27,y+h/2+.04,-.89,kind===1 ? .14 : .23,h,.19,
            kind===2?0xe79039:[iron,color,oak,ivory][(j+row+kind)%4])
        }
      }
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
      panes.add(x,4.83,-1.24,1.35,1.8,.08,(j+kind)%3?0xffe4bc:0x345171)
      box(x,3.92,-1,1.84,.12,.9,ivory)
      box(x,4.59,-.59,1.83,.07,.07,iron)
      for(let k=-4;k<=4;k++) box(x+k*.21,4.26,-.59,.034,.66,.034,iron)
    }
    // Street lanterns, hanging festoon cables and distant apartment lights.
    box(4.59,1.79,.62,.092,3.58,.092,iron)
    box(4.59,.28,.62,.26,.56,.26,iron)
    box(4.59,3.55,.62,.53,.11,.53,iron)
    lamps.add(4.59,3.82,.62,.34,.46,.34,0xffdc90)
    box(4.59,4.1,.62,.61,.12,.61,iron)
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
    box(6,4,-8,4,8,3,0x243853)
    for(let i=0;i<18;i++) lamps.add(5+i%3,.8+Math.floor(i/3)*1.15,-6.45,.47,.6,.1,i%4?0x436482:0xf8b673)
    // Sort bins, benches and repair stations by their actual interaction zones.
    box(-3.5,.45,.54,1.12,.85,.83,0x345860)
    box(-3.5,.91,.54,1.24,.12,.92,iron)
    for(let i=-2;i<=2;i++) box(-3.5+i*.19,.45,.98,.044,.68,.05,0x5c8686)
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
      for(let j=0;j<9;j++) box(-4.9,.01,4.1+j*.58,1.9,.035,.29,0xb8b6a9)
    }
    solid.flush(group,this.fittings)
    panes.flush(group,this.glass,false)
    lamps.flush(group,this.light,false)
    return group
  }

  release(group:T.Group) {
    group.traverse(o=>{
      if(o instanceof T.InstancedMesh) o.dispose()
      if(o instanceof T.Mesh) o.geometry.dispose()
    })
    group.removeFromParent()
  }

  dispose() {
    for(const mat of [...this.walls,...this.signs.values(),this.glass,this.fittings,this.light]){
      mat.map?.dispose()
      mat.dispose()
    }
    this.halo.dispose()
    this.pool.dispose()
  }
}
