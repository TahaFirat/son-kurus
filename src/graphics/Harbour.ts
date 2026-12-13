import * as T from 'three'
import { daylight } from '../world/Daylight.js'

const vertex = `
  varying vec3 world;
  void main(){
    world = (modelMatrix * vec4(position,1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
  }
`
const noise = `
  float hash(vec2 p){
    vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
    q += dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float grain(vec2 p){
    vec2 i=floor(p), u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
      mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
  }
`
const sky = `
  varying vec3 world;
  uniform vec3 zenith, horizon, sun;
  uniform float drift, light, cloud;
  ${noise}
  void main(){
    vec3 d = normalize(world-cameraPosition);
    float h = max(d.y,0.);
    vec3 c = mix(horizon,zenith,smoothstep(-.03,.41,h));
    vec2 p=d.xz/(h+.15)*1.4+vec2(drift*.008,0.);
    float n = grain(p)*.56 + grain(p*2.37)*.28 + grain(p*5.8)*.16;
    float veil = smoothstep(.37,.71,n+cloud*.15);
    float r = length(sun-d);
    c += vec3(1.,.53,.21)*(.12/(.06+r)+2.1*(1.-smoothstep(.023,.026,r)))*light;
    c = mix(c,horizon*(.53+.49*n),veil*smoothstep(.0,.09,h));
    gl_FragColor = vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
const water = `
  varying vec3 world;
  uniform vec3 horizon, zenith;
  uniform float drift;
  ${noise}
  void main(){
    vec2 p=world.xz*vec2(.95,6.);
    float w=grain(p+drift*.55)*.65+grain(p*2.1-drift*.74)*.35;
    vec3 c=mix(zenith*vec3(.35,.63,.71),horizon,smoothstep(.3,1.,w));
    c+=vec3(1.,.78,.48)*smoothstep(.79,.95,w);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// Instanced silhouettes keep the skyline, railings and ferry to a few draw calls.
function blocks(parent:T.Object3D, material:T.Material) {
  const parts:{matrix:T.Matrix4,color:T.Color}[]=[]
  return {
    box(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
      parts.push({matrix:new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),color:new T.Color(c)})
    },
    finish(){
      const mesh=new T.InstancedMesh(new T.BoxGeometry(),material,parts.length)
      parts.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
      parent.add(mesh)
    }
  }
}

export class Harbour {
  private uniforms = {
    zenith:{value:new T.Color()}, horizon:{value:new T.Color()}, sun:{value:new T.Vector3()},
    drift:{value:0}, light:{value:0}, cloud:{value:0}
  }
  private dome = new T.Mesh(new T.SphereGeometry(96,32,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:this.uniforms,vertexShader:vertex,fragmentShader:sky
  }))
  private ferry = new T.Group()
  private coast = new T.Group()
  private windows = new T.MeshBasicMaterial()
  private birds = new T.Group()
  private colors = [0x162945,0x4c92c6,0x885e86,0x465565,0x746686,0xe9f3ff,0xffa269,0x9ba9b3].map(c=>new T.Color(c))
  private sea = new T.Mesh(new T.PlaneGeometry(480,82),new T.ShaderMaterial({
    uniforms:this.uniforms,vertexShader:vertex,fragmentShader:water
  }))

  constructor(scene:T.Scene){
    this.dome.renderOrder=-10
    this.dome.frustumCulled=false
    this.sea.rotation.x=-Math.PI/2
    this.sea.position.set(174,-.44,-44.5)
    scene.add(this.dome,this.sea,this.coast)
    const shore=blocks(this.coast,new T.MeshStandardMaterial({roughness:.9}))
    const lit=blocks(this.coast,this.windows)
    for(let i=0;i<52;i++){
      const x=i*2.1-77, h=2.5+Math.sin(i*.31)*1.6+(i*13%19)*.25
      shore.box(x,h/2-.55,-46,2.15,h,3,[0x405976,0x768699,0x99796c][i%3])
      for(let k=0;k<5;k++) lit.box(x+(k%2-.5)*.7,h-1.4-Math.floor(k/2)*.85,-44.44,.22,.34,.05,k%3?0xffcc85:0x456680)
    }
    for(const x of [-28,-20]){
      const tower=new T.Mesh(new T.CylinderGeometry(.24,.48,10,10),new T.MeshStandardMaterial({color:0x837f80}))
      tower.position.set(x,4.5,-38)
      const tip=new T.Mesh(new T.ConeGeometry(.32,2.5,10),tower.material)
      tip.position.set(x,10.7,-38)
      this.coast.add(tower,tip)
      shore.box(x,7.3,-38,.93,.32,.93,0x4b5a68)
    }
    const roof=new T.Mesh(new T.SphereGeometry(3.05,18,10),new T.MeshStandardMaterial({color:0x426373}))
    roof.position.set(-24,4.5,-38)
    this.coast.add(roof)
    shore.box(-24,1.95,-38,6,5,5.9,0xad9484)
    for(let j=0;j<19;j++)shore.box(-5.55-j*.95,.45,-2.75,.065,.98,.065,0x283845)
    for(const y of [.32,.94])shore.box(-14.1,y,-2.75,17.4,.06,.07,0x415160)
    shore.finish()
    lit.finish()
    const deck=blocks(this.ferry,new T.MeshStandardMaterial({roughness:.51,metalness:.17}))
    deck.box(0,.06,0,9,.81,2.45,0x1b3546)
    deck.box(0,.45,0,9.2,.12,2.5,0xb94932)
    deck.box(0,1,0,7.9,1,2.1,0xffefca)
    deck.box(0,1.54,0,8.8,.12,2.35,0xffefca)
    deck.box(1.45,1.99,0,3.8,.86,1.8,0xffefca)
    deck.box(1.45,2.12,.92,3.6,.39,.07,0x213c53)
    for(let j=0;j<13;j++)deck.box(.57*(j-6),1.1,1.06,.44,.46,.05,0x254752)
    for(const x of [-2,-.85]){
      deck.box(x,2.18,0,.58,1.22,.68,0xd69134)
      deck.box(x,2.8,0,.62,.27,.72,0x252932)
    }
    deck.box(2.8,3,0,.038,1.38,.038,0x211f23)
    deck.finish()
    const wings=new T.BufferGeometry().setFromPoints([
      new T.Vector3(-.34,.11,0),new T.Vector3(-.16,.13,0),new T.Vector3(0,0,0),
      new T.Vector3(.16,.13,0),new T.Vector3(.34,.11,0)
    ])
    const gull=new T.LineBasicMaterial({color:0xfff5d6})
    for(let j=0;j<7;j++)this.birds.add(new T.Line(wings,gull))
    this.coast.add(this.ferry,this.birds)
  }

  update(dt:number, x:number, day:number, minutes:number, wind:number, weather:number){
    const u=this.uniforms, c=this.colors
    const sun=daylight(day,minutes)
    const clouds=weather===0?.08:weather===1?.67:.52
    u.drift.value+=dt*wind
    const t=u.drift.value
    u.cloud.value=clouds
    u.light.value=sun.light*(1-clouds)
    u.zenith.value.copy(c[0]).lerp(c[1],sun.light).lerp(c[2],sun.dusk*.55).lerp(c[3],clouds)
    u.horizon.value.copy(c[4]).lerp(c[5],sun.light).lerp(c[6],sun.dusk*.86).lerp(c[7],clouds)
    u.sun.value.set(-.83*Math.cos(Math.PI*sun.arc),sun.elevation,-.81).normalize()
    this.dome.position.x=x
    this.coast.visible=x<63
    this.windows.color.setScalar(1-.8*sun.light)
    this.ferry.position.set(-16+Math.sin(t*.023)*8,-.34+.06*Math.sin(t*1.7),-17)
    this.ferry.rotation.z=.014*Math.cos(t*.94)
    this.birds.children.forEach((bird,i)=>{
      bird.position.set(-12+i*.8+Math.sin(t*.12+i*.33)*6,4.2+Math.cos(i*7+t*.51),-8-i*.42)
      bird.scale.y=Math.sin(t*3.1+i)
    })
    return { ...sun, horizon:u.horizon.value, clouds }
  }
}
