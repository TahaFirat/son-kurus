import { Resident } from './Resident.js'
import { Tabby } from './Tabby.js'
import { Fleet } from './Fleet.js'
import { FLEET_SIZE, WALKER_COUNT, type Traffic,type StreetLife } from './Traffic.js'
import { BLOCK_COUNT, STREET_END } from '../core/GameEngine.js'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { loadStudioModel, getLoadedGlbModelCount } from '../engine/AssetLoader.js'
import { makeTexture, rustyMetal, glowSprite, rainStreak, snowFlake } from './ProceduralTextures.js'
import { Harbour } from './Harbour.js'
import { StreetCamera } from './StreetCamera.js'
import { StreetSurface } from './StreetSurface.js'
import { District } from './District.js'
import { ContactShadows } from './ContactShadows.js'

export interface SceneHost {
  p: {
    x: number
    time: number
    day: number
    stats: number[]
    seed: number
    dog: boolean
    umbrella:boolean
    wet: number[]
  }
  sound:(name:string)=>void
  state: string
  traffic:Traffic
  street:StreetLife
  floristX:number
  markerX:number|null
  helper?:{id:number}
  zone: number
  speed: number
  offset: number
  building: number
  interpolation:number
  zoom:number
  pan:number
  sideView:boolean
  wind:number
  weather: number
  temp: number
  glow: number
}

const BLOCK = 12
const midStreet=(BLOCK_COUNT-1)*BLOCK/2
const span=BLOCK_COUNT*BLOCK+64
const VISIBLE = 2
const PLAYER_LANE=1.97

interface Chunk {
  group: THREE.Group
  index: number
}

export class Scene25D {
  readonly renderer: THREE.WebGLRenderer
  readonly scene: THREE.Scene
  private cameras=new StreetCamera()
  private currentCamera:THREE.Camera=this.cameras.perspective
  worldX(fraction:number){
    const point=new THREE.Vector3(0,0,PLAYER_LANE)
    point.x=this.camX
    point.project(this.currentCamera)
    point.x=fraction*2-1
    point.unproject(this.currentCamera)
    return point.x
  }
  private harbour:Harbour
  private ground:StreetSurface
  private contacts:ContactShadows
  still=false
  reduced=false
  private florist=new Resident(1)
  private marker=new THREE.Group()
  private talkHint!:THREE.Sprite
  quality = 1
  entityCount = 0
  pedestrianCount = 0

  private host: HTMLElement
  private cat=new Tabby()
  private fleet:Fleet
  private elapsed = 0
  private readonly hdr:boolean
  private wasMenu?:boolean
  private district: District
  private seed = -1
  private lastZone = -1
  private snowTex = makeTexture(snowFlake())
  private pavementLight = new THREE.PointLight(0xffbb72, 7, 6)
  private shopLight = new THREE.PointLight(0xffc080, 4, 5)
  private facing = .4
  private warmSun=new THREE.Color(0xffe4bc)
  private duskSun=new THREE.Color(0xff9959)
  private chunks = new Map<number, Chunk>()
  private player=new Resident(0)
  private dog!: THREE.Group
  private fire!: THREE.Group
  private sparks!: THREE.Points
  private fireLight!: THREE.PointLight
  private hemi!: THREE.HemisphereLight
  private key!: THREE.DirectionalLight
  private rim!: THREE.DirectionalLight
  private rain!: THREE.Points
  private rainVel!: Float32Array
  private pedestrians=new Array<Resident|undefined>(WALKER_COUNT)
  private disposables: Array<{ dispose: () => void }> = []
  private walkPhase = 0
  private camX = 0
  private resizeObs: ResizeObserver
  private glowTex: THREE.Texture
  private rainTex: THREE.Texture

  constructor(host: HTMLElement) {
    this.host = host
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false })
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.hdr=this.renderer.extensions.has('EXT_color_buffer_float')
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight)
    host.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#0d1a26')
    this.scene.fog = new THREE.FogExp2(0x0d1a26, 0.028)

    this.renderer.info.autoReset=false
    this.harbour=new Harbour(this.scene)
    this.ground=new StreetSurface(this.renderer,this.scene,midStreet,span)
    this.contacts=new ContactShadows(this.scene,FLEET_SIZE+5+this.pedestrians.length)

    this.glowTex = makeTexture(glowSprite())
    this.rainTex = makeTexture(rainStreak())
    this.district = new District(this.glowTex)
    this.scene.add(this.shopLight,this.pavementLight)

    this.buildLights()
    this.scene.add(this.player.root,this.florist.root,this.cat.root)
    this.buildEncounter()
    this.buildDog()
    this.buildFire()
    this.buildRain()
    this.fleet=new Fleet(this.scene,this.glowTex)
    void this.loadBin(0)

    this.resizeObs = new ResizeObserver(() => this.resize())
    this.resizeObs.observe(host)
    this.resize()
  }

  modelStatus: 'loading' | 'fallback' | 'ready' = 'loading'
  private retryTimer?: number

  private async loadBin(attempt: number, previous?: THREE.Group) {
    const bin = await loadStudioModel('trashcan', {targetHeight:.86, fallbackColor:0x456663})
    if (this.disposed && !bin.userData.fallback) return
    if (this.disposed || previous) {
      const obsolete = this.disposed ? bin : previous!
      obsolete.removeFromParent()
      obsolete.traverse(obj => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
          obj.material.dispose()
        }
      })
    }
    if (this.disposed) return
    bin.position.set(-4.4,.02,-.23)
    this.scene.add(bin)
    this.modelStatus = bin.userData.fallback ? 'fallback' : 'ready'
    if (this.modelStatus === 'fallback' && attempt < 3) {
      this.retryTimer = window.setTimeout(() => void this.loadBin(attempt + 1, bin), 1500 * 2 ** attempt)
    }
  }

  private get aspect() {
    const w = this.host.clientWidth || window.innerWidth
    const h = this.host.clientHeight || window.innerHeight
    return Math.max(0.4, w / Math.max(1, h))
  }

  private track<T extends { dispose: () => void }>(obj: T): T {
    this.disposables.push(obj)
    return obj
  }

  private disposed = false
  get glbModelsLoaded(){return getLoadedGlbModelCount()}
  private buildLights() {
    const room = new RoomEnvironment()
    const generator = new THREE.PMREMGenerator(this.renderer)
    try {
      this.scene.environment = this.track(generator.fromScene(room)).texture
      this.scene.environmentIntensity = .85
    } finally {
      generator.dispose()
      room.dispose()
    }
    this.hemi = new THREE.HemisphereLight(0xfff5e4, 0x2a2f38, 0.85)
    this.scene.add(this.hemi)

    this.key = new THREE.DirectionalLight(0xfff0dd, 1.5)
    this.key.position.set(6, 12, 8)
    this.key.castShadow = true
    this.key.shadow.mapSize.set(2048, 2048)
    const cam = this.key.shadow.camera as THREE.OrthographicCamera
    cam.left = -14
    cam.right = 14
    cam.top = 14
    cam.bottom = -14
    cam.near = 0.5
    cam.far = 60
    this.key.shadow.bias = -0.0005
    this.key.shadow.normalBias = 0.02
    cam.updateProjectionMatrix()
    this.scene.add(this.key)

    this.rim = new THREE.DirectionalLight(0x93c5fd, 0.55)
    this.rim.position.set(-8, 6, -6)
    this.scene.add(this.rim)
  }

  private buildEncounter(){
    const pointer=new THREE.Mesh(this.track(new THREE.ConeGeometry(.14,.22,4)),this.track(new THREE.MeshBasicMaterial({color:0xffd166})))
    pointer.rotation.z=Math.PI
    this.marker.add(pointer)
    this.marker.position.y=2.16
    this.scene.add(this.marker)
    const bubble=document.createElement('canvas')
    bubble.width=17
    bubble.height=13
    const c=bubble.getContext('2d')!
    c.fillStyle='#151327'
    c.fillRect(0,0,17,10)
    c.fillRect(6,10,5,3)
    c.fillStyle='#90e2c1'
    c.fillRect(1,1,15,8)
    c.fillRect(7,9,3,3)
    c.fillStyle='#151327'
    for(let j=0;j<3;j++)c.fillRect(3+j*4,4,3,2)
    const texture=this.track(new THREE.CanvasTexture(bubble))
    texture.colorSpace=THREE.SRGBColorSpace
    texture.minFilter=texture.magFilter=THREE.NearestFilter
    this.talkHint=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,toneMapped:false,depthWrite:false}))
    this.talkHint.scale.set(.48,.37,1)
    this.scene.add(this.talkHint)
  }

  private buildDog() {
    const g = new THREE.Group()
    const furMat = this.track(new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.92 }))
    const darkMat = this.track(new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 0.9 }))
    const eyeMat=this.track(new THREE.MeshStandardMaterial({color:0x131623,roughness:.23}))

    const body = new THREE.Mesh(this.track(new THREE.CapsuleGeometry(0.16, 0.34, 5, 12)), furMat)
    body.rotation.z = Math.PI / 2
    body.position.y = 0.34
    body.castShadow = true
    g.add(body)

    const head = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.14, 16, 12)), furMat)
    head.position.set(0.3, 0.46, 0)
    head.castShadow = true
    g.add(head)

    const snout=new THREE.Mesh(head.geometry,darkMat)
    snout.position.set(.12,-.032,0)
    snout.scale.set(.59,.43,.5)
    head.add(snout)
    for(const sign of [-1,1]){
      const eye=new THREE.Mesh(head.geometry,eyeMat)
      eye.scale.setScalar(.13)
      eye.position.set(.11,.024,sign*.08)
      head.add(eye)
    }
    const collar=new THREE.Mesh(this.track(new THREE.TorusGeometry(.134,.018,6,20)),
      this.track(new THREE.MeshStandardMaterial({color:0xbd4935})))
    collar.position.set(.22,.4,0)
    collar.rotation.y=Math.PI/2
    g.add(collar)

    const earGeo = this.track(new THREE.ConeGeometry(0.06, 0.14, 8))
    const earL = new THREE.Mesh(earGeo, darkMat)
    earL.position.set(-.02,.12,.08)
    const earR = earL.clone()
    earR.position.z = -0.08
    head.add(earL, earR)

    const tail = new THREE.Mesh(this.track(new THREE.CapsuleGeometry(0.035, 0.24, 4, 8)), furMat)
    tail.position.set(-0.3, 0.44, 0)
    tail.rotation.z = -0.7
    g.add(tail)

    const legGeo = this.track(new THREE.CapsuleGeometry(0.045, 0.2, 4, 8))
    const legs=[]
    for (const [x, z] of [[0.16, 0.1], [0.16, -0.1], [-0.16, 0.1], [-0.16, -0.1]]) {
      const leg = new THREE.Mesh(legGeo, darkMat)
      leg.position.set(x, 0.14, z)
      leg.castShadow = true
      g.add(leg)
      legs.push(leg)
    }

    g.userData = { tail, head, legs }
    g.position.set(-1.2, 0, 0.6)
    g.visible = false
    this.dog = g
    this.scene.add(g)
  }

  private buildFire() {
    const g = new THREE.Group()
    const barrelMat = this.track(new THREE.MeshStandardMaterial({ map: makeTexture(rustyMetal(), 1, 1), roughness: 0.72, metalness: 0.6 }))
    const barrel = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.42, 0.38, 0.8, 18, 1, true)), barrelMat)
    barrel.position.y = 0.4
    barrel.castShadow = true
    barrel.receiveShadow = true
    g.add(barrel)

    const flameMat = this.track(
      new THREE.MeshBasicMaterial({ color: 0xffa63d, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    const flame = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.26, 0.7, 12)), flameMat)
    flame.position.y = 0.95
    g.add(flame)

    const halo = new THREE.Sprite(this.track(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffb457, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })))
    halo.scale.set(3.4, 3.4, 1)
    halo.position.y = 1
    g.add(halo)

    this.fireLight = new THREE.PointLight(0xffa64d, 3.2, 12, 2)
    this.fireLight.position.set(0, 1.1, 0)
    this.fireLight.castShadow = false
    g.add(this.fireLight)

    const embers = this.track(new THREE.BufferGeometry())
    embers.setAttribute('position',new THREE.BufferAttribute(new Float32Array(42*3),3))
    this.sparks = new THREE.Points(embers,this.track(new THREE.PointsMaterial({
      color:0xffbf57,size:.049,map:this.glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
    })))
    g.add(this.sparks)
    for(let i=0;i<5;i++){
      const tongue = new THREE.Mesh(this.track(new THREE.ConeGeometry(.118,.43+i*.055,8)),flameMat)
      tongue.position.set(Math.sin(i*2.51)*.21,.03,Math.cos(i*2.51)*.2)
      tongue.rotation.z=Math.sin(i)*.31
      flame.add(tongue)
    }
    g.userData = { flame, halo }
    g.position.set(2.6, 0, 1.2)
    this.fire = g
    this.scene.add(g)
  }

  private buildRain() {
    const count = 1400
    const geo = this.track(new THREE.BufferGeometry())
    const pos = new Float32Array(count * 3)
    this.rainVel = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 60
      pos[i * 3 + 1] = Math.random() * 18
      pos[i * 3 + 2] = (Math.random() - 0.5) * 26
      this.rainVel[i] = 9 + Math.random() * 9
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const mat = this.track(
      new THREE.PointsMaterial({
        map: this.rainTex,
        color: 0xbcd8f5,
        size: 0.16,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true
      })
    )
    this.rain = new THREE.Points(geo, mat)
    this.rain.frustumCulled = false
    this.scene.add(this.rain)
  }

  private syncChunks(zone:number,seed:number) {
    if (zone === this.lastZone && seed === this.seed) return
    for (const [idx, chunk] of this.chunks) {
      if (seed !== this.seed || Math.abs(idx-zone)>VISIBLE) {
        this.district.release(chunk.group)
        this.chunks.delete(idx)
      }
    }
    for(let i=Math.max(-1,zone-VISIBLE);i<=Math.min(BLOCK_COUNT,zone+VISIBLE);i++){
      if(this.chunks.has(i)) continue
      const group=this.district.block(i,seed)
      this.chunks.set(i,{group,index:i})
      this.scene.add(group)
    }
    this.lastZone=zone
    this.seed=seed
  }

  resize() {
    const w = this.host.clientWidth || window.innerWidth
    const h = this.host.clientHeight || window.innerHeight
    this.renderer.shadowMap.enabled = this.quality > 0
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, [1,1.5,2][this.quality] ?? 1.5, Math.sqrt(3600000/(w*h))))
    this.renderer.setSize(w, h, false)
    this.cameras.resize(w,h,this.quality)
    this.ground.resize(w,h,this.quality)
    const resolution=this.quality===2?2048:1024
    if(this.key.shadow.mapSize.width!==resolution){
      this.key.shadow.mapSize.set(resolution,resolution)
      this.key.shadow.map?.dispose()
      this.key.shadow.map=null
    }
  }

  update(dt: number, host: SceneHost) {
    if(this.still&&host.state!=='PLAYING')dt=0
    this.elapsed += dt
    const p = host.p
    const menu = host.state==='MENU'||host.state==='ORIGIN_SELECT'||host.state==='SETTINGS'||host.state==='STORIES'
    const weather = menu ? 1 : host.weather
    const ambientTime=this.still?0:this.elapsed
    // The title shot always faces the ferry pier, including after returning from a later district.
    const zone = menu ? 0 : host.zone
    this.syncChunks(zone,menu?2:p.seed)
    const renderX=menu?-4.46:p.x-(1-host.interpolation)*host.speed/60
    this.pavementLight.position.set(Math.round((renderX-4.59)/12)*12+4.59,3.76,.95)
    this.shopLight.position.set(zone*12,2.54,-.18)

    const lead=(this.still?0:host.speed*.095)+host.pan*Math.min(15,this.aspect*6)
    const margin=this.aspect*2.08
    const targetX=menu?-5.67-Math.min(.78,this.aspect*.34):renderX+THREE.MathUtils.clamp(lead,-margin,margin)
    const cut=menu!==this.wasMenu||Math.abs(this.camX-targetX)>9
    this.wasMenu=menu
    if(this.still||dt===0||cut)this.camX=targetX
    else this.camX+=(targetX-this.camX)*(1-Math.exp(-5.1*dt))
    if(!menu)this.camX=THREE.MathUtils.clamp(this.camX,renderX-margin,renderX+margin)
    const focus=host.state==='NIGHT_EVENT'||host.state==='BUILDING_MODAL'
    const camera=this.currentCamera=this.cameras.frame(this.camX,cut?0:dt,menu,focus,this.still,host.sideView,[1.28,1,.84][host.zoom])
    const sun=this.harbour.update(this.still?0:dt,this.camX,menu?1:p.day,menu?1004:p.time,host.wind,weather,menu)
    const fog=this.scene.fog as THREE.FogExp2
    fog.color.copy(sun.horizon)
    fog.density=.010+sun.clouds*.012+(weather===3?.008:0)
    ;(this.scene.background as THREE.Color).copy(sun.horizon)
    const night=1-sun.light
    this.renderer.toneMappingExposure=1.04+.21*night
    this.scene.environmentIntensity=.28+sun.light*.35
    this.hemi.color.set(0x99bef8).lerp(sun.horizon,.36)
    this.hemi.intensity=1.14+sun.light*1.17
    this.key.color.set(0xa8ceff).lerp(this.warmSun,sun.light).lerp(this.duskSun,sun.dusk*.83)
    this.key.intensity=1.06+(1-sun.clouds)*sun.light*2.68
    this.rim.intensity=1.42+night*.42
    this.key.position.set(this.camX-12*Math.cos(sun.arc*Math.PI),5+10*Math.max(0,sun.elevation),7)
    this.key.target.position.set(this.camX,0,0)
    this.key.target.updateMatrixWorld()
    this.shopLight.intensity=3.2+night*9
    this.pavementLight.intensity=2+night*16
    this.district.illuminate(night,host.wind,ambientTime)
    this.ground.update(menu?.86:host.traffic.wetness,weather===1,ambientTime,
      !host.sideView&&this.quality>0&&!this.reduced)

    const stride = Math.min(1,Math.abs(host.speed)/3.5)
    this.walkPhase += dt * Math.abs(host.speed)*2.6
    if(stride>.04)this.facing=Math.sign(host.speed)*1.37
    const player=this.player.root
    const yaw=menu?-1.02:this.facing
    player.rotation.y+=(yaw-player.rotation.y)*(cut||this.still?1:1-Math.exp(-12*dt))
    // Keep the player's path in front of the bins, benches and lamp posts.
    player.position.set(renderX,0,menu?1.89:PLAYER_LANE)
    this.player.pose(this.walkPhase,stride,ambientTime,!menu&&p.umbrella&&!!weather,menu?.12:Math.max(...p.wet)/100)
    this.florist.root.visible=!menu
    this.florist.root.position.set(host.floristX,0,-.38)
    this.florist.root.rotation.y=THREE.MathUtils.clamp((renderX-host.floristX)*.49,-.68,.68)
    this.florist.pose(0,0,ambientTime+.7,false)
    this.marker.visible=!menu&&host.markerX!==null
    this.marker.position.x=host.markerX??0
    this.dog.visible = !menu&&p.dog
    if (this.dog.visible) {
      const dir=Math.sign(this.facing)
      const dogTarget=renderX-dir*1.04
      this.dog.position.x += (dogTarget - this.dog.position.x)*(cut||this.still?1:1-Math.exp(-6*dt))
      this.dog.scale.x=dir
      this.dog.position.z = PLAYER_LANE+.38
      const dud = this.dog.userData
      dud.tail.rotation.y = Math.sin(ambientTime*7) * 0.6
      dud.head.rotation.y = Math.sin(this.walkPhase * 0.7) * 0.2
      for(let i=0;i<4;i++){
        const gait=this.walkPhase*1.75+(i===0||i===3?0:Math.PI)
        const leg=dud.legs[i]
        leg.rotation.z=Math.sin(gait)*.55*stride
        leg.position.x=(i<2?.16:-.16)+.062*Math.sin(gait)*stride
        leg.position.y=.144+.045*Math.max(0,Math.cos(gait))*stride
      }
    }

    const fireX = Math.round((renderX-2.6)/36)*36+2.6
    this.fire.visible = fireX < STREET_END && fireX>=0
    this.fire.position.x = fireX
    const sparks = this.sparks.geometry.getAttribute('position') as THREE.BufferAttribute
    for(let i=0;i<sparks.count;i++){
      const t=(ambientTime*(.5+i%5*.12)+i*.618)%1
      sparks.setXYZ(i, Math.sin(i*5+t*6)*(.13+t*.24)-t*.19*host.wind,.84+t*(.65+i%6*.21),Math.cos(i*3+t)*.22)
    }
    sparks.needsUpdate=true
    const flicker = this.still?1:0.85 + Math.sin(this.elapsed * 9.1) * 0.12 + Math.random() * 0.06
    this.fireLight.intensity = (this.reduced?1.2:2.6) * flicker
    const fud = this.fire.userData as Record<string, THREE.Mesh | THREE.Sprite>
    ;(fud.flame as THREE.Mesh).scale.set(1, flicker, 1)
    ;(fud.halo as THREE.Sprite).scale.setScalar(3.2 * flicker)

    const cat=host.street.cats[Math.floor(zone/5)]
    this.cat.update(cat,ambientTime,this.still)
    if(menu)this.cat.root.position.set(-5.38,0,2.02)
    let visible=0
    this.talkHint.visible=false
    const helperId=host.state==='PLAYING'?host.helper?.id:undefined
    const radius=Math.max(18,Math.ceil(this.aspect*9+6))
    for(const w of host.street.walkers){
      let ped=this.pedestrians[w.id]
      if(menu||Math.abs(w.x-this.camX)>radius){
        if(ped)ped.root.visible=false
        continue
      }
      if(!ped){
        ped=this.pedestrians[w.id]=new Resident(w.id+2)
        this.scene.add(ped.root)
      }
      visible++
      ped.root.visible=true
      ped.root.rotation.y=w.crossing>0?(w.crossing>3?0:Math.PI):w.dir*Math.PI/2
      const aroundLale=1-THREE.MathUtils.smoothstep(Math.abs(w.x-host.floristX),.2,1.6)
      const z=-.61+10*w.depth+aroundLale*1.7*(1-w.depth)
      ped.root.position.set(w.x,z>3.52?-.095:0,z)
      const umbrella=!!weather&&w.id%3===1
      ped.pose(w.phase,w.pause>0&&!w.crossing?0:.68,ambientTime+w.pace,umbrella)
      if(w.id===helperId){
        this.talkHint.visible=true
        this.talkHint.position.set(w.x,umbrella?2.63:2.16,z+.19)
      }
    }
    this.pedestrianCount=visible

    const snow = weather >= 2
    const rainMat = this.rain.material as THREE.PointsMaterial
    rainMat.map = snow ? this.snowTex : this.rainTex
    rainMat.size = (weather===3?.118:snow?.081:.36)*(host.sideView?42:1)
    this.rainTex.center.set(.5,.5)
    this.rainTex.rotation = -Math.atan(host.wind/13)
    rainMat.opacity = snow ? .8 : .55
    const amount=this.reduced||this.quality===0?560:weather===3?1400:950
    this.rain.geometry.setDrawRange(0,amount)
    const rainOn = weather >= 1
    this.rain.visible = rainOn
    if (rainOn) {
      const pos = this.rain.geometry.getAttribute('position') as THREE.BufferAttribute
      const arr = pos.array as Float32Array
      for (let i = 0; i < amount; i++) {
        arr[i * 3 + 1] -= this.rainVel[i] * (this.still?0:dt) * (snow ? .19 : 1)
        arr[i * 3] -= (this.still?0:dt) * host.wind
        const relocate=cut||Math.abs(arr[i*3]-this.camX)>17
        if (arr[i * 3 + 1] < 0 || relocate) {
          arr[i * 3 + 1] = relocate?Math.random()*9:8+Math.random()*2
          arr[i * 3] = this.camX + (Math.random() - 0.5) * 32
          arr[i * 3 + 2] = Math.random()*11-2
        }
      }
      pos.needsUpdate = true
    }

    this.entityCount=3+Number(p.dog)+this.pedestrianCount+this.chunks.size*3+host.traffic.cars.filter(v=>v.active).length
    this.contacts.begin()
    this.contacts.place(player,1.35,1.12)
    this.contacts.place(this.florist.root,1.1,.94)
    this.contacts.place(this.cat.root,.96,.49)
    this.contacts.place(this.dog,1.26,.62)
    this.contacts.place(this.fire,1.92,1.62)
    for(const ped of this.pedestrians)if(ped?.root.visible)this.contacts.place(ped.root,1.22,.93)
    this.fleet.update(host.traffic,this.camX,night,host.interpolation,this.contacts,menu)
    this.contacts.finish()
    this.renderer.info.reset()
    this.cameras.draw(this.renderer,this.scene,camera,this.hdr&&this.quality>0&&!this.reduced,night)
  }

  dispose() {
    this.disposed = true
    clearTimeout(this.retryTimer)
    this.resizeObs.disconnect()
    for(const chunk of this.chunks.values()) this.district.release(chunk.group)
    this.district.dispose()
    this.fleet.dispose()
    this.cameras.dispose()
    this.ground.dispose()
    this.rainTex.dispose()
    this.snowTex.dispose()
    this.glowTex.dispose()
    this.key.shadow.dispose()
    this.scene.traverse((o) => {
      if(o instanceof THREE.InstancedMesh)o.dispose()
      const m = o as THREE.Mesh
      if (m.geometry) m.geometry.dispose()
      const mat = m.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
      else mat?.dispose()
    })
    this.disposables.forEach((d) => d.dispose())
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
