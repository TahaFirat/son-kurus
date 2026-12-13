import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/** Bake a rigid assembly into one vertex-coloured buffer, keeping joints separate. */
export class ModelParts {
  private pieces:T.BufferGeometry[]=[]

  add(geometry:T.BufferGeometry,color:number,x:number,y:number,z:number,rz=0,rx=0){
    const g=geometry.index?geometry.toNonIndexed():geometry
    if(g!==geometry)geometry.dispose()
    g.deleteAttribute('uv')
    g.rotateX(rx).rotateZ(rz).translate(x,y,z)
    const count=g.getAttribute('position').count
    const colors=new T.BufferAttribute(new Float32Array(count*3),3)
    const c=new T.Color(color)
    for(let i=0;i<count;i++)colors.setXYZ(i,c.r,c.g,c.b)
    g.setAttribute('color',colors)
    this.pieces.push(g)
  }

  box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,r=0,rz=0){
    this.add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),color,x,y,z,rz)
  }

  oval(color:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0){
    this.add(new T.SphereGeometry(1,12,9).scale(w,h,d),color,x,y,z,rz,rx)
  }

  build(){
    const buffer=mergeGeometries(this.pieces)
    this.pieces.forEach(piece=>piece.dispose())
    this.pieces.length=0
    return buffer
  }
}

export function solid(buffer:T.BufferGeometry,mat:T.Material){
  const mesh=new T.Mesh(buffer,mat)
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}
