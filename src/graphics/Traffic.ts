export type VehicleType='car'|'taxi'|'van'|'bus'|'minibus'
import {BLOCK_COUNT,CROSSING_OFFSET,hasCrossing} from '../data/StreetLayout.js'
export interface Vehicle {
  active:boolean
  direction:number
  x:number
  velocity:number
  distance:number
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
// Görünür yarı genişlik (piksel). Konumlar 1 metre = 14 piksel ile çizilir.
export const vehicleHalfWidth=(length:number)=>Math.round(length*9)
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
    if(!v.active||Math.abs(minutes-this.lastService)>1||Math.abs(stop-this.stop)>=24)this.stop=stop
    this.lastService=minutes
    v.active=minutes<1320&&Math.abs(seconds)<10
    v.direction=1
    v.type='bus'
    v.paint='#319090'
    v.length=7.5
    v.velocity=Math.min(11,Math.abs(seconds)*2)
    v.load=seconds>0?1:0
    const displacement=Math.sign(seconds)*(Math.min(5.5,Math.abs(seconds))**2+11*Math.max(0,Math.abs(seconds)-5.5))
    v.x=this.stop+displacement
    v.distance=displacement+80
    v.door=v.active&&phase<dwell
  }

  readonly cars:Vehicle[]=Array.from({length:FLEET_SIZE},(_,i)=>({
    active:false,direction:i%2?1:-1,x:0,velocity:0,distance:0,type:'car',paint:'',length:4,passed:false,cruise:0,load:0,door:false
  }))
  private wait=[.25,2.2]
  private random:()=>number
  constructor(random=Math.random){this.random=random}

  reset(minutes:number,wetness:number){
    for(const v of this.cars)v.active=false
    this.lastTime=minutes
    this.wetness=wetness
    this.wait=[.25,2.2]
  }

  step(dt:number,center:number,radius:number,minutes:number,weather:number,pass:(sound:string)=>void,walkers?:StreetLife['walkers'],shade=false,cold=false){
    if(Math.abs(minutes-this.lastTime)>1){
      this.reset(minutes,weather?.6:0)
    }
    this.lastTime=minutes
    this.wetness=Math.max(0,Math.min(1,this.wetness+dt*(weather ? .025 : shade?-.002:-.006)))
    const rush=(minutes>=420&&minutes<555)||(minutes>=990&&minutes<1140)
    const factor=minutes>=1200?1.85:rush ? 0.64:1
    for(const vehicle of this.cars){
      if(!vehicle.active||vehicle===this.cars[SERVICE])continue
      const dir=vehicle.direction
      const [accel,brake,headway]=handling[vehicle.type]
      const grip=brake*(1-(cold?.51:.36)*this.wetness)
      let gap=Infinity
      for(const other of this.cars){
        if(!other.active||other===this.cars[SERVICE]||other.direction!==dir)continue
        const ahead=(other.x-vehicle.x)*dir
        // Ön plandaki araçların ekrandaki genişliğini de takip mesafesine kat.
        if(ahead>0)gap=Math.min(gap,ahead-(vehicleHalfWidth(vehicle.length)+vehicleHalfWidth(other.length))/14)
      }
      // Aynı yönde giden durak otobüsüyle görsel çakışmayı önle.
      const svc=this.cars[SERVICE]
      if(svc.active&&dir===svc.direction&&vehicle.type==='bus'){
        const ahead=(svc.x-vehicle.x)*dir
        if(ahead>0&&ahead<vehicle.length+svc.length)gap=Math.min(gap,ahead-(vehicleHalfWidth(vehicle.length)+vehicleHalfWidth(svc.length))/14-1.5)
      }
      if(walkers)for(const w of walkers){
        if(w.crossing<=0)continue
        const ahead=(w.x-vehicle.x)*dir
        if(ahead>0)gap=Math.min(gap,ahead-vehicleHalfWidth(vehicle.length)/14)
      }
      const safe=Math.max(0,gap-1)
      const target=Math.min(vehicle.cruise,safe/headway,Math.sqrt(2*grip*safe))
      const change=Math.max(-grip*dt,Math.min(accel*dt,target-vehicle.velocity))
      vehicle.load=Math.max(0,change/(accel*dt||1))
      vehicle.velocity=Math.min(vehicle.velocity+change,safe/(dt||1))
      vehicle.x+=vehicle.velocity*dir*dt
      vehicle.distance+=vehicle.velocity*dt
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
      slot.distance=0
      slot.load=0
      slot.length=length
      slot.type=type
      slot.paint=type==='taxi'?'#ffc442':type==='bus'?'#319090':type==='minibus'?'#5688da':paints[Math.floor(this.random()*paints.length)]
      this.wait[lane]=(2.2+this.random()*5.4)*factor
    }
  }
}

export const STRIDE=.46
export function pawOffset(phase:number,leg:number){
  const u=(phase+([0,.5,.65,.15][leg]))%1
  if(u<.54)return {x:(.27-u)*STRIDE,lift:0}
  const t=(u-.54)/.46
  return {x:(-.27+.54*t*t*(3-2*t))*STRIDE,lift:.082*Math.sin(Math.PI*t)}
}

export const WALKER_COUNT=36
export const HELP_RANGE=3.2
const WALKER_SPACE=2.35
const laneFor=(dir:number)=>dir>0?0:1
export type Walker=StreetLife['walkers'][number]
export class StreetLife {
  readonly cats=Array.from({length:6},(_,i)=>({
    x:i*60-3.95,home:i*60-3.95,dir:1,phase:0,lift:0,activity:'dinleniyor',jump:0,
    jumpStart:0,landing:0,hunger:.16,curiosity:.4+i*.06
  }))
  readonly walkers=Array.from({length:WALKER_COUNT},(_,id)=>{
    const dir=id%2||id===0?1:-1,x=id===0?-2:id*10
    return {id,x,dir,lane:laneFor(dir),crossing:0,depth:0,pace:1+id%5*.14,phase:id,
      pause:id===0?4:0,target:x,stop:-1,moving:false,waited:0,
      holdUntil:0,socialAfter:0,look:0,carrying:'',wallet:14+id%5*4}
  })
  time=0

  closest(x:number,asked:readonly boolean[],range=Infinity){
    let distance=range,nearest
    for(const w of this.walkers){
      if(w.crossing>0||w.depth>0||asked[w.id])continue
      const gap=Math.abs(w.x-x)
      if(gap<=distance){nearest=w;distance=gap}
    }
    return nearest
  }

  private chooseStop(w:Walker,cars:Vehicle[]){
    const current=w.stop<0?Math.round(w.x/12):w.stop
    if(w.dir>0&&w.stop>=0&&hasCrossing(current)){
      const busy=cars.some(v=>v.active&&Math.abs(w.x-v.x)<v.length/2+2+v.velocity*v.velocity/5)
      if(busy&&w.waited<4){
        w.waited+=.5
        w.pause=.5
        return
      }
      if(!busy)w.crossing=6
      w.waited=0
    }
    if(current+w.dir<0||current+w.dir>=BLOCK_COUNT){
      if(this.walkers.some(o=>o.dir!==w.dir&&Math.abs(o.x-w.x)<WALKER_SPACE))return
      w.dir=-w.dir
    }
    // İki yönde yürüyenler farklı vitrinlerde durur.
    w.pause=w.stop<0||w.crossing?0:.8+(w.id+current)%4*.55
    w.stop=current+w.dir
    const offset=w.stop===0?-2.35:w.stop===BLOCK_COUNT-1?3:
      hasCrossing(w.stop)&&w.dir>0?CROSSING_OFFSET:w.dir*(1.4+w.id%3*.42)
    w.target=w.stop*12+offset
  }

  private stepWalker(w:Walker,dt:number,player:number,weather:number,cars:Vehicle[]){
    w.moving=false
    if(this.time<w.holdUntil)return
    w.look=0
    if(w.crossing>0){
      w.crossing=Math.max(0,w.crossing-dt)
      w.depth=1-Math.abs(w.crossing/3-1)
      w.phase+=dt*6
      w.moving=true
      return
    }
    const turn=laneFor(w.dir)-w.lane
    w.lane+=Math.sign(turn)*Math.min(Math.abs(turn),dt*1.7)
    if(w.pause>0){
      w.pause=Math.max(0,w.pause-dt)
      if(w.waited||Math.abs(w.x-player)>1.3)return
      w.pause=0
    }
    if(w.target===w.x){
      this.chooseStop(w,cars)
      return
    }
    const distance=Math.abs(w.target-w.x)
    let step=Math.min(distance,w.pace*dt*(weather===1?1.08:weather>=2?.84:1))
    for(const other of this.walkers){
      if(other.dir!==w.dir)continue
      const ahead=(other.x-w.x)*w.dir
      if(ahead>0)step=Math.min(step,ahead-WALKER_SPACE)
    }
    if(step<=1e-8)return
    w.x=step===distance?w.target:w.x+w.dir*step
    w.phase+=step*4.1
    w.moving=true
  }

  update(dt:number,player:number,trust:number,weather:number,cars:Vehicle[]){
    this.time+=dt
    for(const w of this.walkers)this.stepWalker(w,dt,player,weather,cars)
    for(const cat of this.cats){
      const noise=cars.find(v=>v.active&&v.velocity>5&&Math.abs(v.x-cat.x)<5)
      const cycle=(this.time+cat.home+4)%24
      const near=Math.abs(player-cat.home)<5
      cat.hunger=Math.min(1,cat.hunger+dt/120)
      const follows=near&&trust===1&&cat.home<0
      const target=weather?cat.home:follows?Math.max(-4.68,player-.8):cat.home+(cycle<10?1.95+cat.curiosity:0)
      const delta=target-cat.x
      if(cat.jump>0){
        cat.jump=Math.max(0,cat.jump-dt)
        const u=1-cat.jump/.6
        const air=Math.min(1,Math.max(0,(u-.2)/.62))
        cat.x=cat.jumpStart+(cat.landing-cat.jumpStart)*air
        cat.activity=u<.2?'çömeliyor':u<.82?'sıçrıyor':'iniyor'
        cat.lift=1.32*air*(1-air)
      }else if(noise){
        cat.dir=Math.sign(noise.x-cat.x)||1
        cat.activity='dinliyor'
      }else if(Math.abs(delta)>.12){
        cat.dir=Math.sign(delta)
        cat.activity='yürüyor'
        const landing=cat.x+cat.dir*.91
        if(!weather&&Math.abs(delta)>1.4&&Math.abs(cat.x-cat.home)<.1&&cycle<1&&
          landing>=-4.75&&Math.abs(landing-cat.home)<3){
          cat.jumpStart=cat.x
          cat.landing=landing
          cat.jump=.6
          cat.activity='çömeliyor'
        }else{
          const step=Math.min(.92+cat.hunger*.53,Math.abs(delta)+.4)*dt
          cat.x+=cat.dir*step
          cat.phase=(cat.phase+step/STRIDE)%1
        }
      }else cat.activity=weather?'sığınıyor':cycle<14?'temizleniyor':cycle<17?'geriniyor':'dinleniyor'
    }
  }
}
