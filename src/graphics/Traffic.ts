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
  cruise:number
  load:number
  door:boolean
}
const paints=['#b74847','#4d8198','#699888','#e1d6bd','#564d75','#a86645']

// Coordinates are world metres, independent of the camera and render resolution.
export const FLEET_SIZE=9
const SERVICE=FLEET_SIZE-1
const interval=600
const dwell=12
function servicePhase(minutes:number){
  return Math.round(minutes*60000)% (interval*1000)/1000
}
export function waitForBus(minutes:number){
  const phase=servicePhase(minutes)
  return phase<dwell?0:Math.ceil(minutes/10)*10-minutes
}

const handling={
  car:[3,5,1],taxi:[3.6,5.4,.95],van:[2.2,4.4,1.25],
  minibus:[2,4,1.35],bus:[1.5,3.5,1.6]
}

export class Traffic {
  wetness=0
  private lastTime=-1
  private stop=0
  private lastService=-1
  // The ninth slot uses the dedicated stop lane. Reconstruct it after a time skip.
  service(minutes:number,stop:number){
    const v=this.cars[SERVICE]
    const phase=servicePhase(minutes)
    const seconds=phase>interval/2?phase-interval:Math.max(0,phase-dwell)
    if(!v.active||Math.abs(minutes-this.lastService)>1||Math.abs(stop-this.stop)>48)this.stop=stop
    this.lastService=minutes
    v.active=minutes<1320&&Math.abs(seconds)<10
    v.direction=1
    v.type='bus'
    v.paint='#319090'
    v.length=7.5
    v.velocity=Math.min(11,Math.abs(seconds)*2)
    v.load=seconds>0?1:0
    v.x=this.stop+Math.sign(seconds)*(Math.min(5.5,Math.abs(seconds))**2+11*Math.max(0,Math.abs(seconds)-5.5))
    v.door=v.active&&phase<dwell
  }

  readonly cars:Vehicle[]=Array.from({length:FLEET_SIZE},(_,i)=>({
    active:false,direction:i%2?1:-1,x:0,velocity:0,type:'car',paint:'',length:4,passed:false,cruise:0,load:0,door:false
  }))
  private wait=[.25,2.2]
  private random:()=>number
  constructor(random=Math.random){this.random=random}

  step(dt:number,center:number,radius:number,minutes:number,weather:number,pass:(sound:string)=>void,walkers?:StreetLife['walkers']){
    if(Math.abs(minutes-this.lastTime)>1){
      for(const v of this.cars)v.active=false
      this.wait=[.25,2.2]
      this.wetness=weather ? .6 : 0
    }
    this.lastTime=minutes
    this.wetness=Math.max(0,Math.min(1,this.wetness+dt*(weather ? .025 : -.006)))
    const rush=(minutes>=420&&minutes<555)||(minutes>=990&&minutes<1140)
    const factor=minutes>=1200?1.85:rush ? 0.64:1
    for(const vehicle of this.cars){
      if(!vehicle.active||vehicle===this.cars[SERVICE])continue
      const dir=vehicle.direction
      const [accel,brake,headway]=handling[vehicle.type]
      const grip=brake*(1-.36*this.wetness)
      let gap=Infinity
      for(const other of this.cars){
        if(!other.active||other===this.cars[SERVICE]||other.direction!==dir)continue
        const ahead=(other.x-vehicle.x)*dir
        if(ahead>0)gap=Math.min(gap,ahead-(vehicle.length+other.length)/2)
      }
      if(walkers)for(const w of walkers){
        if(w.crossing<=0)continue
        const ahead=(w.x-vehicle.x)*dir
        if(ahead>0)gap=Math.min(gap,ahead-vehicle.length/2)
      }
      const safe=Math.max(0,gap-1)
      const target=Math.min(vehicle.cruise,safe/headway,Math.sqrt(2*grip*safe))
      const change=Math.max(-grip*dt,Math.min(accel*dt,target-vehicle.velocity))
      vehicle.load=Math.max(0,change/(accel*dt||1))
      vehicle.velocity=Math.min(vehicle.velocity+change,safe/(dt||1))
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
      const slot=this.cars.find(v=>v!==this.cars[SERVICE]&&!v.active&&v.direction===dir)
      if(!slot)continue
      const x=center-dir*(radius+5)
      const roll=this.random()
      const type=roll<.11?'bus':roll<.24?'minibus':roll<.42?'taxi':roll<.58?'van':'car'
      const length=type==='bus'?7.5:type==='minibus'?5.7:type==='van'?5.1:4.3
      let speed=(10+this.random()*5)*(type==='bus' ? 0.8:1)*(1-weather*.06)
      const cruise=speed
      let clear=true
      for(const v of this.cars){
        if(v===this.cars[SERVICE]||!v.active || v.direction!==dir)continue
        if((v.x-x)*dir<(length+v.length)/2+4)clear=false
        speed=Math.min(speed,v.velocity)
      }
      if(!clear){this.wait[lane]=.35;continue}
      slot.x=x
      slot.active=true
      slot.passed=false
      slot.cruise=cruise
      slot.velocity=speed
      slot.length=length
      slot.type=type
      slot.paint=type==='taxi'?'#ffc442':type==='bus'?'#319090':type==='minibus'?'#5688da':paints[Math.floor(this.random()*paints.length)]
      this.wait[lane]=(2.2+this.random()*5.4)*factor
    }
  }
}

export class StreetLife {
  readonly cats=Array.from({length:6},(_,i)=>({
    x:i*60-3.95,home:i*60-3.95,dir:1,phase:0,lift:0,activity:'dinleniyor',jump:0
  }))
  readonly walkers=Array.from({length:36},(_,i)=>({
    x:i*10,crossing:0,depth:0,dir:i%2?1:-1,pace:1+i%5*.14,phase:i,pause:0,target:i*10
  }))
  time=0

  update(dt:number,player:number,trust:number,weather:number,cars:Vehicle[]){
    this.time+=dt
    for(const w of this.walkers){
      if(w.crossing>0){
        w.crossing=Math.max(0,w.crossing-dt)
        w.depth=1-Math.abs(w.crossing/3-1)
        w.phase+=dt*6
        continue
      }
      if(w.pause>0){w.pause-=dt;continue}
      if(Math.abs(w.x-w.target)<.03){
        if(w.x>=344)w.dir=-1
        if(w.x<=0)w.dir=1
        if(w.x>1&&Math.round(w.x/12)%5===2){
          const unsafe=cars.some(v=>v.active&&Math.abs(w.x-v.x)<v.length/2+2+v.velocity*v.velocity/5)
          if(unsafe){w.pause=.4;continue}
          w.crossing=6
        }
        w.target=Math.round(w.x/12)*12+w.dir*12
        w.pause=1+w.pace
        continue
      }
      w.x+=w.dir*w.pace*dt
      w.phase+=w.pace*dt*5
    }
    for(const cat of this.cats){
      const noise=cars.find(v=>v.active&&v.velocity>5&&Math.abs(v.x-cat.x)<5)
      const cycle=(this.time+cat.home+4)%24
      const near=Math.abs(player-cat.home)<5
      const target=weather?cat.home:near&&trust===1?player-.8:cat.home+(cycle<10?2.5:0)
      const delta=target-cat.x
      if(cat.jump>0){
        cat.jump=Math.max(0,cat.jump-dt)
        const u=1-cat.jump/.6
        cat.lift=u<.15?-.07:u>.9?-.05:2.4*(u-.15)*(.9-u)
        if(u>.15&&u<.9)cat.x+=cat.dir*2*dt
        if(!cat.jump)cat.lift=0
      }else if(noise){
        cat.dir=Math.sign(noise.x-cat.x)||1
        cat.activity='dinliyor'
      }else if(Math.abs(delta)>.12){
        cat.dir=Math.sign(delta)
        cat.activity='yürüyor'
        if(Math.abs(delta)>1.4&&Math.abs(cat.x-cat.home)<.1&&cycle<1){
          cat.jump=.6
        }else{
          const step=Math.min(1.5,Math.abs(delta)+.4)*dt
          cat.x+=cat.dir*step
          cat.phase+=step*9
        }
      }else cat.activity=cycle<14?'temizleniyor':cycle<17?'geriniyor':'dinleniyor'
    }
  }
}
