// idle_shiver: 0 relaxed, 1–2 folded arms, 3–5 hands to face.
export function idleFrame(warmth:number,time:number,still:boolean){
  if(warmth>=45)return 0
  if(warmth>=28)return still?1:[1,2][Math.floor(time*1.4)%2]
  return still?4:[3,4,5,4][Math.floor(time*3)%4]
}

// One leg swings while its opposite is planted. At rest both heels touch the ground.
export function heelLift(phase:number,side:number){
  return Math.max(0,Math.cos(phase)*side)
}

export function sleepFrame(warmth:number,covered:boolean){
  if(covered)return warmth<35?2:3
  return warmth<28?1:warmth<45?0:4
}
