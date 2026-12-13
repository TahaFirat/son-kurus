import * as T from 'three'
import { FLEET_SIZE, type Traffic, type VehicleType } from './Traffic.js'
import { ModelParts, solid } from './ModelParts.js'
import type { ContactShadows } from './ContactShadows.js'

const white=0xffffff,black=0x151c25,chrome=0xb1babd,glass=0x293e4e

function vehicleBody(type:VehicleType,length:number){
  const bus=type==='bus'||type==='minibus', tall=bus||type==='van'
  const roof=type==='bus'?2.58:tall?2.1:1.47
  const half=length*.5, width=type==='bus'?1.08:.9
  const paint=new ModelParts(), finish=new ModelParts(), lights=new ModelParts()
  paint.box(white,0,.62,0,length,.7,width*2,.16)
  finish.box(black,0,.28,0,length-.14,.12,width*2-.04,.046)
  finish.box(black,half-.017,.57,0,.06,.27,width*1.16,.025)
  for(let i=0;i<3;i++)finish.box(chrome,half+.016,.49+i*.067,0,.012,.014,width)
  for(const sign of [-1,1]){
    finish.box(0xece6d2,sign*half,.38,0,.055,.115,.48,.01)
    finish.box(black,sign*(half+.032),.38,0,.008,.04,.28)
    lights.box(0xffefcd,half-.062,.754,sign*(width-.25),.16,.134,.4,.048)
    lights.box(0xff2e17,-half+.04,.74,sign*(width-.24),.126,.158,.4,.032)
    finish.box(black,0,.42,sign*width,length-.45,.053,.025)
    finish.box(chrome,0,.88,sign*width,length-.57,.025,.023)
    finish.box(black,half-(bus?.21:1.1),1.13,sign*(width+.045),.23,.13,.19,.05)
    for(const end of [-1,1]){
      const x=end*(half-(bus?1.35:.78))
      finish.add(new T.CylinderGeometry(.377,.377,.045,22),black,x,.335,sign*(width-.02),0,Math.PI/2)
    }
  }
  if(tall){
    const cabin=bus?length-.15:1.49
    const back=half-cabin-.08
    finish.box(glass,back+cabin/2,(roof+.84)*.5,0,cabin,roof-.94,width*2-.085,.12)
    paint.box(white,0,roof-.076,0,length-.16,.15,width*2-.086,.065)
    if(!bus)paint.box(white,-.78,(roof+.81)/2,0,length-1.73,roof-.91,width*2-.078,.12)
    for(const sign of [-1,1]){
      const count=bus?Math.floor(length*1.36):2
      for(let j=0;j<=count;j++)finish.box(black,back+.12+(cabin-.24)*j/count,(roof+.9)/2,sign*(width-.038),.06,roof-1,.05)
      finish.box(chrome,0,.68,sign*width,length-.18,.09,.032)
      if(bus)finish.box(black,0,1.17,sign*(width-.044),cabin,.37,.055)
    }
    if(bus){
      finish.box(black,half-.079,roof-.29,0,.05,.26,1.56)
      lights.box(0xffbf57,half-.05,roof-.27,0,.02,.071,.86)
      finish.box(chrome,-.49,roof+.042,0,1.55,.14,1.21,.06)
    }
  }else{
    // Tapered glazing, windscreen, rear pillars and a thin roof lip.
    finish.box(glass,-.24,1.15,0,1.97,.54,1.57,.111)
    paint.box(white,-.24,roof-.052,0,1.89,.112,1.61,.055)
    for(const sign of [-1,1]){
      const x=-.24+sign*1.11
      finish.box(glass,x,1.14,0,.145,.762,1.54,.04,sign*.79)
      for(const side of [-1,1]){
        paint.box(white,x,1.14,side*.761,.092,.75,.056,0,sign*.79)
        finish.box(black,-.28,1.146,side*.79,.103,.49,.031)
        finish.box(chrome,-.58+sign*.51,.794,side*.904,.19,.039,.028)
        if(type==='taxi')for(let j=0;j<6;j++)finish.box(black,sign*(.07+j*.135),.584,side*.901,.078,.076,.014)
      }
    }
    if(type==='taxi'){
      lights.box(0xffdb76,-.14,1.56,0,.42,.17,.28,.025)
      for(const side of [-1,1])finish.box(black,-.14,1.55,side*.14,.29,.06,.028)
    }
  }
  return {paint:paint.build(),finish:finish.build(),lights:lights.build(),width,axle:half-(bus?1.35:.78)}
}

function wheelGeometry(){
  const parts=new ModelParts()
  for(const [r,d,c] of [[.339,.167,0x111319],[.226,.174,0x677080],[.18,.181,0x232b33],[.071,.199,chrome]]){
    parts.add(new T.CylinderGeometry(r,r,d,24),c,0,0,0,0,Math.PI/2)
  }
  for(let i=0;i<5;i++)parts.box(chrome,0,0,0,.045,.397,.193,0,i*Math.PI/5)
  return parts.build()
}

export class Fleet {
  private bodies=new Map<VehicleType,ReturnType<typeof vehicleBody>>()
  private trim=new T.MeshStandardMaterial({vertexColors:true,metalness:.36,roughness:.31})
  private lens=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  private rubber=new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.7})
  private wheel=wheelGeometry()
  private door=new T.BoxGeometry(.81,1.86,.035)
  private threshold=new T.MeshBasicMaterial({color:0xffba66})
  private beam=new T.MeshBasicMaterial({color:0xffdc99,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  private pool=new T.PlaneGeometry(6.1,2.4)
  private slots=Array.from({length:FLEET_SIZE},()=>({
    type:'' as VehicleType|'',root:new T.Group(),paint:new T.MeshStandardMaterial({metalness:.31,roughness:.26}),
    wheels:[] as T.Mesh[],door:new T.Mesh(this.door,this.threshold),pool:new T.Mesh(this.pool,this.beam)
  }))

  constructor(scene:T.Scene,glow:T.Texture){
    this.beam.map=glow
    for(const slot of this.slots){
      slot.root.visible=false
      scene.add(slot.root)
      slot.pool.rotation.x=-Math.PI/2
      for(let j=0;j<4;j++)slot.wheels.push(solid(this.wheel,this.rubber))
    }
  }

  update(traffic:Traffic,center:number,night:number,alpha:number,contacts:ContactShadows,menu:boolean){
    this.beam.opacity=.18+.66*night
    traffic.cars.forEach((v,i)=>{
      const slot=this.slots[i], root=slot.root
      root.visible=!menu&&v.active&&Math.abs(v.x-center)<23
      if(!root.visible)return
      if(slot.type!==v.type){
        slot.type=v.type
        let model=this.bodies.get(v.type)
        if(!model){
          model=vehicleBody(v.type,v.length)
          this.bodies.set(v.type,model)
        }
        root.clear()
        root.add(solid(model.paint,slot.paint),solid(model.finish,this.trim),new T.Mesh(model.lights,this.lens),slot.pool,slot.door)
        slot.pool.position.set(v.length/2+1.72,.014,0)
        slot.door.position.set(v.length/2-.82,1.17,model.width+.023)
        for(let j=0;j<4;j++){
          const wheel=slot.wheels[j]
          wheel.position.set(j<2?-model.axle:model.axle,.34,(j%2?1:-1)*(model.width-.038))
          root.add(wheel)
        }
      }
      slot.paint.color.set(v.paint)
      slot.door.visible=v.door
      const travel=v.velocity*(1-alpha)/60
      for(const wheel of slot.wheels)wheel.rotation.z=-(v.distance-travel)/.339
      const service=i===FLEET_SIZE-1
      root.position.set(v.x-v.direction*travel,-.092,service?4.79:v.direction>0?6.91:9.2)
      root.rotation.y=v.direction>0?0:Math.PI
      contacts.place(root,v.length*1.54,3.5)
    })
  }

  dispose(){
    for(const model of this.bodies.values()){
      model.paint.dispose()
      model.finish.dispose()
      model.lights.dispose()
    }
    for(const slot of this.slots)slot.paint.dispose()
    for(const resource of [this.wheel,this.door,this.pool,this.rubber,this.trim,this.lens,this.threshold,this.beam])resource.dispose()
  }
}
