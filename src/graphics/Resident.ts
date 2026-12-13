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
  private scarf:T.Mesh
  private idle:number

  constructor(id:number){
    const player=id===0,florist=id===1
    this.idle=id*2.41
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
    parts.oval(scarf,-.029,.493,.032,.193,.045,.185,-.17)
    for(const side of [-1,1]){
      parts.box(dark,.018*side,.214,.161,.005,.432,.007)
      parts.box(jacket,.177*side,.21,.122,.117,.063,.09,.014,-.23*side)
      parts.box(leather,.161*side,-.05,.131,.032,.08,.034,.009)
    }
    for(let j=0;j<4;j++)parts.oval(brass,.028,.04+.117*j,.157,.014,.014,.014)
    if(player){
      parts.box(leather,0,.266,-.212,.379,.464,.211,.072)
      parts.box(0x775039,0,.347,-.309,.365,.17,.07,.032)
      parts.box(0x926445,0,.131,-.321,.279,.154,.055,.027)
      parts.box(brass,0,.177,-.351,.236,.009,.006)
      parts.box(0xb68b5a,0,.358,-.35,.108,.053,.011,.005)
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
    upper.add(bake())
    parts.box(scarf,0,-.146,0,.111,.303,.042,.015)
    for(const y of [-.19,-.226])parts.box(0xffdda7,0,y,.022,.11,.014,.004)
    for(let k=-2;k<=2;k++)parts.box(scarf,k*.021,-.311,.003,.011,.047,.018)
    this.scarf=bake()
    this.scarf.position.set(-.1,.524,.181)
    upper.add(this.scarf)

    parts.oval(s,0,0,0,.137,.178,.145)
    parts.oval(s,0,-.075,.026,.111,.105,.11)
    parts.oval(s,0,-.014,.143,.024,.034,.031)
    parts.oval(0x90514d,0,-.079,.134,.039,.008,.007)
    parts.oval(leather,0,.046,-.038,.142,.157,.126)
    for(const side of [-1,1]){
      parts.oval(s,side*.133,-.012,0,.023,.041,.024)
      parts.oval(dark,side*.052,.013,.134,.014,.017,.009)
      parts.oval(0xffefd7,side*.052-.004,.02,.143,.004,.004,.002)
      parts.oval(leather,side*.055,.048,.135,.031,.007,.009,side*.09)
      if(florist)parts.oval(cap,side*.125,-.045,-.058,.046,.178,.101)
    }
    parts.oval(cap,0,.116,-.011,.158,.117,.167)
    if(player||florist){
      parts.oval(cap,0,.076,0,.17,.046,.17)
      parts.box(brass,.079,.076,.146,.041,.034,.017,.006)
      for(let j=0;j<18;j++){
        const a=j*Math.PI/9
        parts.oval(cap,Math.sin(a)*.163,.078,Math.cos(a)*.163,.009,.035,.009)
      }
    }else if(id%2===0){
      for(let k=-2;k<=2;k++)parts.oval(cap,k*.049,.103,.081,.063,.069,.061)
    }else{
      parts.oval(cap,0,.08,.119,.146,.019,.109)
    }
    if(florist)parts.oval(cap,0,.1,-.157,.093,.088,.074)
    if(player)parts.oval(leather,0,-.132,.078,.089,.048,.038)
    this.head=bake()
    this.head.position.y=.745
    upper.add(this.head)

    for(const side of [-1,1]){
      parts.oval(jacket,0,-.153,0,.086,.214,.103)
      parts.oval(jacket,0,-.406,.047,.074,.175,.084,-.01,-.22)
      parts.oval(dark,0,-.509,.073,.071,.053,.083)
      if(player)parts.box(0xc48b4a,side*.081,-.161,0,.02,.077,.086,.009)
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
      for(let k=0;k<3;k++)parts.box(0xbe9a71,0,-.347+.022*k,.172-k*.014,.106,.008,.011)
      parts.box(0x1b1b27,0,-.435,.066,.183,.044,.338,.019)
      const calf=bake()
      calf.position.y=-.411
      thigh.add(calf)
      this.legs.push({thigh,calf})
    }
    if(!florist){
      const canopy=player?0xc65c34:jacket
      parts.add(new T.CylinderGeometry(.012,.012,1.28,8),0x82848a,.255,.735,.463)
      parts.add(new T.CylinderGeometry(.021,.021,.17,8),leather,.255,.148,.463)
      for(let k=0;k<10;k++){
        const a=k*Math.PI/5
        const panel=new T.SphereGeometry(1,4,5,a,Math.PI/5,0,1.38).scale(.706,.31,.706)
        parts.add(panel,k%2?canopy:0x374e59,.255,1.085,.463)
        parts.oval(brass,.255-Math.cos(a)*.695,1.14,.463+Math.sin(a)*.695,.017,.017,.017)
      }
      parts.oval(dark,.255,1.403,.463,.021,.043,.021)
      this.umbrella.add(bake())
      upper.add(this.umbrella)
    }
    this.umbrella.visible=false
    if(!player)this.root.scale.setScalar(florist?.96:.89+(id%4)*.036)
  }

  pose(phase:number,pace:number,t:number,rain:boolean,wet=0){
    this.umbrella.visible=rain
    const swing=Math.sin(phase)*pace
    const beat=t+this.idle
    this.upper.position.y=.87+.023*Math.abs(swing)+Math.sin(beat*2.4)*.005
    this.upper.rotation.y=swing*.091
    this.upper.rotation.x=pace*.054
    this.head.rotation.y=Math.sin(beat*1.14)*.08
    this.head.rotation.x=rain?.05:.022*Math.sin(beat*1.65)
    this.scarf.rotation.z=-.13+.061*Math.sin(beat*3.6)+swing*.12
    this.scarf.rotation.x=-.073-.09*pace
    this.mat.color.setScalar(1-.28*wet)
    for(let i=0;i<2;i++){
      const step=i?swing:-swing
      const bend=Math.max(0,Math.cos(phase)*(i?1:-1))*pace
      const {thigh,calf}=this.legs[i]
      thigh.rotation.x=step*.52-bend*.27
      calf.rotation.x=.035+bend*.77
      thigh.position.y=.864-.068*step*step
      this.arms[i].rotation.x=rain&&i===1?-.79:-step*.41
    }
  }
}
