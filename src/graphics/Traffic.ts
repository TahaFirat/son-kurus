export type VehicleType='car'|'taxi'|'van'|'bus'|'minibus'
export interface Vehicle {
  active:boolean
  direction:number
  x:number
  velocity:number
  type:VehicleType
  paint:string
  length:number
  passed:boolean
}
const paints=['#b74847','#4d8198','#699888','#e1d6bd','#564d75','#a86645']

// Coordinates are world metres, independent of the camera and render resolution.
export class Traffic {
  readonly cars:Vehicle[]=Array.from({length:8},(_,i)=>({
    active:false,direction:i%2?1:-1,x:0,velocity:0,type:'car',paint:'',length:4,passed:false
  }))
  private wait=[.25,2.2]
  private random:()=>number
  constructor(random=Math.random){this.random=random}

  step(dt:number,center:number,radius:number,minutes:number,weather:number,pass:(sound:string)=>void){
    const rush=(minutes>=420&&minutes<555)||(minutes>=990&&minutes<1140)
    const factor=minutes>=1200?1.85:rush ? 0.64:1
    for(const vehicle of this.cars){
      if(!vehicle.active)continue
      const dir=vehicle.direction
      vehicle.x+=vehicle.velocity*dir*dt
      const offset=(vehicle.x-center)*dir
      if(!vehicle.passed && offset>=-6){
        vehicle.passed=true
        if(offset<1)pass(dir>0?'driveRight':'driveLeft')
      }
      if(offset>radius+vehicle.length || offset< -radius-45)vehicle.active=false
    }
    for(let lane=0;lane<2;lane++){
      this.wait[lane]-=dt
      if(this.wait[lane]>0)continue
      const dir=lane?1:-1
      const slot=this.cars.find(v=>!v.active&&v.direction===dir)
      if(!slot)continue
      const x=center-dir*(radius+5)
      const roll=this.random()
      const type=roll<.11?'bus':roll<.24?'minibus':roll<.42?'taxi':roll<.58?'van':'car'
      const length=type==='bus'?7.5:type==='minibus'?5.7:type==='van'?5.1:4.3
      let speed=(10+this.random()*5)*(type==='bus' ? 0.8:1)*(1-weather*.06)
      let clear=true
      for(const v of this.cars){
        if(!v.active || v.direction!==dir)continue
        if((v.x-x)*dir<(length+v.length)/2+4)clear=false
        speed=Math.min(speed,v.velocity)
      }
      if(!clear){this.wait[lane]=.35;continue}
      slot.x=x
      slot.active=true
      slot.passed=false
      slot.velocity=speed
      slot.length=length
      slot.type=type
      slot.paint=type==='taxi'?'#ffc442':type==='bus'?'#319090':type==='minibus'?'#5688da':paints[Math.floor(this.random()*paints.length)]
      this.wait[lane]=(2.2+this.random()*5.4)*factor
    }
  }
}
