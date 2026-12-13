import * as T from 'three'
import { ModelParts,solid } from './ModelParts.js'

const skin=[0xd8a078,0xeab790,0xa46c52,0xc88c69]
const jackets=[0x1d6470,0xc9753e,0x485776,0x73526a,0x52644a,0x905045,0x526773,0x756550]
const dark=0x292431,leather=0x49352f, brass=0xe7b367
const scarves=[0xe9a33f,0x91475c,0x738c96,0xd39776]

export class Resident {
  readonly root=new T.Group()
  private upper=new T.Group()
  private arms:T.Mesh[]=[]
  private legs:{thigh:T.Mesh,calf:T.Mesh}[]=[]
  private umbrella=new T.Group()
  private mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8})
  private head:T.Mesh
  private clothes:T.Mesh

  constructor(id:number){
    const player=id===0,florist=id===1
    const s=skin[id%4], jacket=jackets[id%jackets.length], scarf=scarves[id%4]
    const cap=player?0xad432b:florist?0x6e3847:leather
    const parts=new ModelParts()
    const bake=()=>solid(parts.build(),this.mat)
    const upper=this.upper
    upper.position.y=.87
    this.root.add(upper)
    parts.oval(jacket,0,.255,0,.246,.354,.164)
    parts.box(jacket,0,.124,0,.463,.397,.317,.097)
    parts.box(dark,0,-.055,0,.453,.058,.307,.026)
    parts.box(s,0,.579,0,.142,.176,.146,.05)
    parts.oval(scarf,0,.548,0,.221,.072,.197)
    parts.box(scarf,-.089,.381,.17,.109,.316,.04,.016,-.11)
    for(let j=0;j<4;j++)parts.oval(brass,.028,.04+.117*j,.157,.014,.014,.014)
    if(player){
      parts.box(leather,0,.266,-.212,.379,.464,.211,.072)
      parts.box(0x775039,0,.347,-.309,.365,.17,.07,.032)
      for(const side of [-1,1]){
        parts.oval(leather,side*.167,.325,.103,.032,.254,.042)
        parts.box(0x194854,side*.147,.087,.152,.141,.094,.04,.015)
        parts.box(brass,side*.112,.301,-.356,.039,.056,.018)
      }
    }
    if(florist){
      parts.box(0x536f61,0,.046,.166,.393,.48,.047,.023)
      for(let i=0;i<9;i++){
        const x=.07+.057*(i%3),y=.265+.046*Math.floor(i/3)
        parts.box(0x447047,x,.166,.284,.011,.31,.016,0,(i-4)*.06)
        parts.oval([0xec5978,0xe6a548,0xffd9cc][i%3],x,y,.287,.054,.049,.055)
      }
    }
    this.clothes=bake()
    upper.add(this.clothes)

    parts.oval(s,0,0,0,.137,.178,.145)
    parts.oval(s,0,-.075,.026,.111,.105,.11)
    parts.oval(s,0,-.014,.143,.024,.034,.031)
    parts.oval(0x90514d,0,-.079,.134,.039,.008,.007)
    parts.oval(leather,0,.046,-.038,.142,.157,.126)
    for(const side of [-1,1]){
      parts.oval(s,side*.133,-.012,0,.023,.041,.024)
      parts.oval(dark,side*.052,.013,.134,.014,.017,.009)
      parts.oval(leather,side*.055,.048,.135,.031,.007,.009,side*.09)
      if(florist)parts.oval(cap,side*.125,-.045,-.058,.046,.178,.101)
    }
    parts.oval(cap,0,.116,-.011,.158,.117,.167)
    if(player||florist){
      parts.oval(cap,0,.076,0,.17,.046,.17)
      parts.box(brass,.079,.076,.146,.041,.034,.017,.006)
    }
    if(florist)parts.oval(cap,0,.1,-.157,.093,.088,.074)
    if(player)parts.oval(leather,0,-.132,.078,.089,.048,.038)
    this.head=bake()
    this.head.position.y=.745
    upper.add(this.head)

    for(const side of [-1,1]){
      parts.oval(jacket,0,-.153,0,.086,.214,.103)
      parts.oval(jacket,0,-.406,.047,.074,.175,.084,-.01,-.22)
      parts.oval(leather,0,-.568,.095,.061,.081,.068)
      const arm=bake()
      arm.position.set(side*.252,.489,0)
      upper.add(arm)
      this.arms.push(arm)

      parts.oval(0x303948,0,-.185,0,.103,.268,.118)
      const thigh=bake()
      thigh.position.set(side*.113,.864,0)
      this.root.add(thigh)
      parts.oval(0x293342,0,-.155,0,.082,.217,.089)
      parts.box(leather,0,-.349,.033,.164,.162,.244,.046)
      parts.oval(leather,0,-.38,.109,.085,.066,.133)
      parts.box(0x1b1b27,0,-.435,.066,.183,.044,.338,.019)
      const calf=bake()
      calf.position.y=-.411
      thigh.add(calf)
      this.legs.push({thigh,calf})
    }
    if(!florist){
      parts.add(new T.CylinderGeometry(.012,.012,1.08,6),0x82848a,.255,.69,.25)
      parts.add(new T.ConeGeometry(.687,.225,12),player?0xca7243:jacket,.255,1.27,.25)
      parts.oval(dark,.255,1.391,.25,.021,.043,.021)
      this.umbrella.add(bake())
      upper.add(this.umbrella)
    }
    this.umbrella.visible=false
    if(!player)this.root.scale.setScalar(florist?.96:.89+(id%4)*.036)
  }

  pose(phase:number,pace:number,t:number,rain:boolean,wet=0){
    this.umbrella.visible=rain
    const swing=Math.sin(phase)*pace
    this.upper.position.y=.87+.023*Math.abs(swing)+Math.sin(t*2.4)*.005
    this.upper.rotation.y=swing*.091
    this.upper.rotation.x=pace*.054
    this.head.rotation.y=Math.sin(t*1.14)*.08
    this.head.rotation.x=rain?.05:.022*Math.sin(t*1.65)
    this.mat.color.setScalar(1-.28*wet)
    for(let i=0;i<2;i++){
      const step=i?swing:-swing
      const bend=Math.max(0,Math.cos(phase)*(i?1:-1))*pace
      const {thigh,calf}=this.legs[i]
      thigh.rotation.x=step*.52-bend*.27
      calf.rotation.x=.035+bend*.77
      thigh.position.y=.864-.068*step*step
      this.arms[i].rotation.x=rain&&i===1?-1.1:-step*.41
    }
  }
}
