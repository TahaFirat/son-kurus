import * as T from 'three'
import { type StreetLife, pawOffset } from './Traffic.js'
import { ModelParts, solid } from './ModelParts.js'

const fur=0xba7647, ink=0x422f2c, cream=0xffe1b7
const coat=new T.Color(fur)

export class Tabby {
  readonly root=new T.Group()
  private torso=new T.Group()
  private head=new T.Group()
  private ears=new T.Group()
  private tail:T.Group[]=[]
  private legs:{upper:T.Mesh,lower:T.Mesh,paw:T.Mesh}[]=[]

  constructor(){
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9})
    const parts=new ModelParts()
    const body=this.torso
    this.root.add(body)
    parts.oval(fur,0,0,0,.259,.123,.113)
    parts.oval(cream,.025,-.057,0,.212,.077,.097)
    parts.oval(fur,-.159,-.002,0,.126,.122,.11)
    parts.oval(fur,.167,.039,0,.112,.142,.105,.41)
    for(let j=-2;j<=2;j++){
      for(const side of [-1,1])parts.oval(ink,j*.066,.064,side*.065,.013,.074,.044,-.14)
    }
    body.add(solid(parts.build(),mat))
    const head=this.head
    head.position.set(.24,.122,0)
    body.add(head)
    parts.oval(fur,0,0,0,.114,.105,.119)
    for(const side of [-1,1]){
      parts.oval(cream,.08,-.031,side*.031,.059,.042,.045)
      parts.oval(0xa6c458,.085,.014,side*.069,.025,.025,.021)
      parts.oval(0x15151b,.106,.015,side*.071,.008,.024,.007)
      parts.oval(cream,.111,.026,side*.074,.004,.005,.005)
      parts.oval(ink,.059,.071,side*.027,.028,.022,.007)
    }
    parts.oval(0x9c5451,.136,-.011,0,.015,.011,.018)
    head.add(solid(parts.build(),mat),this.ears)
    for(const side of [-1,1]){
      parts.add(new T.ConeGeometry(.051,.108,4),ink,0,.094,side*.076,.09,side*.27)
      parts.add(new T.ConeGeometry(.031,.078,4),0xe29f81,.016,.1,side*.076,.09,side*.27)
    }
    this.ears.add(solid(parts.build(),mat))
    let previous=body
    for(let i=0;i<7;i++){
      const link=new T.Group()
      link.position.set(i?0:-.224,i?.059:.022,0)
      parts.oval(i%2?fur:ink,0,.029,0,.029-i*.001,.05,.027-i*.001)
      link.add(solid(parts.build(),mat))
      this.tail.push(link)
      previous.add(link)
      previous=link
    }
    const limb=new T.SphereGeometry(1,8,7)
    const legMat=new T.MeshStandardMaterial({color:coat})
    const sock=new T.MeshStandardMaterial({color:cream})
    for(let i=0;i<4;i++){
      const upper=solid(limb,legMat),lower=solid(limb,legMat),paw=solid(limb,sock)
      paw.scale.set(.049,.025,.032)
      this.root.add(upper,lower,paw)
      this.legs.push({upper,lower,paw})
    }
  }

  update(cat:StreetLife['cats'][number],t:number,still:boolean){
    const pose=cat.activity, moving=pose==='yürüyor', airborne=pose==='sıçrıyor'
    const grooming=pose==='temizleniyor', stretch=pose==='geriniyor'
    const crouch=pose==='çömeliyor'||pose==='iniyor'
    const rest=pose==='dinleniyor'||pose==='sığınıyor'
    const beat=still?0:Math.sin(t*3)
    this.root.position.set(cat.x,cat.lift,.82)
    this.root.scale.x=cat.dir
    const hip=.249+(moving?.015*Math.sin(cat.phase*4*Math.PI):beat*.004)-(crouch?.085:rest?.067:0)
    this.torso.position.y=hip
    this.torso.rotation.z=stretch?-.35:airborne?.14:0
    this.head.rotation.z=grooming?-.69+beat*.19:pose==='dinliyor'?.16:-.06
    this.head.rotation.y=pose==='dinliyor'?-.76:-.23
    this.ears.rotation.x=still?0:.14*Math.sin(t*5.3)
    this.tail.forEach((joint,i)=>{
      joint.rotation.z=i===0?(rest?1.77:1.05):-.24+.105*beat
      joint.rotation.x=still?0:.12*Math.sin(t*2.4-i*.43)
    })
    for(let i=0;i<4;i++){
      const {upper,lower,paw}=this.legs[i]
      const front=i>1, x=front?.166:-.159, z=i%2?.073:-.073
      const offset=moving?pawOffset(cat.phase,i):null
      const px=x+(offset?.x??0)+(stretch&&front?.15:0)
      const py=.025+(offset?.lift??0)+(airborne?.11:grooming&&i===3?.152:0)
      const y=hip+(stretch?-x*.34:0)
      // Equal-length two-bone solution. Only the swing phase moves a planted paw.
      const dx=px-x,dy=py-y,length=Math.max(.001,Math.hypot(dx,dy))
      const bend=(front?-1:1)*Math.sqrt(Math.max(0,.151**2-length*length*.25))
      const kx=(px+x)*.5-dy/length*bend,ky=(py+y)*.5+dx/length*bend
      this.segment(upper,x,y,kx,ky,z,.049)
      this.segment(lower,kx,ky,px,py,z,.032)
      paw.position.set(px+.016,py,z)
    }
  }

  private segment(mesh:T.Mesh,x:number,y:number,ex:number,ey:number,z:number,w:number){
    mesh.position.set((x+ex)*.5,(y+ey)*.5,z)
    mesh.rotation.z=Math.atan2(ey-y,ex-x)
    mesh.scale.set(Math.hypot(ex-x,ey-y)*.62,w,w)
  }
}
