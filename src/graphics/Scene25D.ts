import { FLEET_SIZE,type Traffic,type StreetLife } from './Traffic.js'
import { BLOCK_COUNT, STREET_END } from '../core/GameEngine.js'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { loadStudioModel, getLoadedGlbModelCount } from '../engine/AssetLoader.js'
import { makeTexture, wetPavement, wetAsphalt, rustyMetal, glowSprite, rainStreak, snowFlake } from './ProceduralTextures.js'
import { District } from './District.js'

export interface SceneHost {
  p: {
    x: number
    time: number
    day: number
    stats: number[]
    seed: number
    dog: boolean
    wet: number[]
  }
  sound:(name:string)=>void
  state: string
  traffic:Traffic
  street:StreetLife
  floristX:number
  markerX:number|null
  zone: number
  speed: number
  offset: number
  building: number
  wind:number
  weather: number
  temp: number
  glow: number
}

const BLOCK = 12
const midStreet=(BLOCK_COUNT-1)*BLOCK/2
const span=BLOCK_COUNT*BLOCK+64
const VISIBLE = 2

interface Chunk {
  group: THREE.Group
  index: number
}

export class Scene25D {
  readonly renderer: THREE.WebGLRenderer
  readonly scene: THREE.Scene
  readonly camera: THREE.OrthographicCamera
  still=false
  reduced=false
  private florist=new THREE.Group()
  private marker=new THREE.Group()
  quality = 1
  entityCount = 0
  pedestrianCount = 0

  private host: HTMLElement
  private cat=new THREE.Group()
  private tail=new THREE.Group()
  private legs:THREE.Group[]=[]
  private vehicles: THREE.Group[] = []
  private elapsed = 0
  private district: District
  private seed = -1
  private lastZone = -1
  private snowTex = makeTexture(snowFlake())
  private pavementLight = new THREE.PointLight(0xffbb72, 7, 6)
  private shopLight = new THREE.PointLight(0xffc080, 4, 5)
  private facing = .4
  private chunks = new Map<number, Chunk>()
  private player!: THREE.Group
  private dog!: THREE.Group
  private fire!: THREE.Group
  private sparks!: THREE.Points
  private fireLight!: THREE.PointLight
  private hemi!: THREE.HemisphereLight
  private key!: THREE.DirectionalLight
  private rim!: THREE.DirectionalLight
  private sky!: THREE.Mesh
  private rain!: THREE.Points
  private rainVel!: Float32Array
  private puddles: THREE.Mesh[] = []
  private pedestrians: THREE.Group[] = []
  private disposables: Array<{ dispose: () => void }> = []
  private walkPhase = 0
  private camX = 0
  private targetFov = 28
  private resizeObs: ResizeObserver
  private glowTex: THREE.Texture
  private rainTex: THREE.Texture

  constructor(host: HTMLElement) {
    this.host = host
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false })
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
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

    this.camera = new THREE.OrthographicCamera(-5,5,4,-4,.1,120)
    this.camera.position.set(0, 2.35, 13.5)
    this.camera.lookAt(0, 1.6, 0)

    this.glowTex = makeTexture(glowSprite())
    this.rainTex = makeTexture(rainStreak())
    this.district = new District(this.glowTex)
    this.scene.add(this.shopLight,this.pavementLight)

    this.buildLights()
    this.buildSky()
    this.buildGround()
    this.buildPlayer()
    this.buildEncounter()
    this.buildDog()
    this.buildFire()
    this.buildRain()
    this.buildPedestrians()
    this.buildVehicles()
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
    this.scene.add(this.key)

    this.rim = new THREE.DirectionalLight(0x93c5fd, 0.55)
    this.rim.position.set(-8, 6, -6)
    this.scene.add(this.rim)
  }

  private buildSky() {
    const geo = this.track(new THREE.PlaneGeometry(span, 90))
    const mat = this.track(new THREE.MeshBasicMaterial({ color: 0x16283a, fog: false }))
    this.sky = new THREE.Mesh(geo, mat)
    this.sky.position.set(midStreet, 16, -34)
    this.scene.add(this.sky)
  }

  private buildGround() {
    const pavement = makeTexture(wetPavement(), span/5, 2)
    const asphalt = makeTexture(wetAsphalt(), span/6, 2)
    const bump = pavement

    const walkGeo = this.track(new THREE.PlaneGeometry(span, 7))
    const walkMat = this.track(
      new THREE.MeshStandardMaterial({
        map: pavement,
        bumpMap: bump,
        bumpScale: 0.06,
        roughness: 0.16,
        metalness: 0.15,
        color: 0x9aa4ad
      })
    )
    const walk = new THREE.Mesh(walkGeo, walkMat)
    walk.rotation.x = -Math.PI / 2
    walk.position.set(midStreet, 0, 0)
    walk.receiveShadow = true
    this.scene.add(walk)

    const roadGeo = this.track(new THREE.PlaneGeometry(span, 9))
    const roadMat = this.track(
      new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.14, metalness: 0.2, color: 0x8b949c })
    )
    const road = new THREE.Mesh(roadGeo, roadMat)
    road.rotation.x = -Math.PI / 2
    road.position.set(midStreet, -0.02, 7.6)
    road.receiveShadow = true
    this.scene.add(road)

    const curbGeo = this.track(new THREE.BoxGeometry(span, 0.22, 0.5))
    const curbMat = this.track(new THREE.MeshStandardMaterial({ color: 0x6d757c, roughness: 0.5, metalness: 0.1 }))
    const curb = new THREE.Mesh(curbGeo, curbMat)
    curb.position.set(midStreet, 0.1, 3.6)
    curb.castShadow = true
    curb.receiveShadow = true
    this.scene.add(curb)

    for (let i = 0; i < BLOCK_COUNT; i++) {
      const geo = this.track(new THREE.CircleGeometry(0.7 + Math.random() * 1.5, 20))
      const mat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x2f3d4a, roughness: 0.05, metalness: 0.55, transparent: true, opacity: 0.72 })
      )
      const p = new THREE.Mesh(geo, mat)
      p.rotation.x = -Math.PI / 2
      p.position.set(i * 12 + Math.random() * 2, 0.012, -1.6 + Math.random() * 3.4)
      p.scale.y = .28
      this.puddles.push(p)
      this.scene.add(p)
    }
  }

  private buildEncounter(){
    const box=this.track(new THREE.BoxGeometry())
    const part=(parent:THREE.Group,color:number,x:number,y:number,z:number,w:number,h:number,d:number)=>{
      const mesh=new THREE.Mesh(box,this.track(new THREE.MeshStandardMaterial({color})))
      mesh.position.set(x,y,z)
      mesh.scale.set(w,h,d)
      parent.add(mesh)
    }
    const ink=0x211d30
    const f=this.florist
    for(const side of [-1,1]){
      part(f,ink,side*.14,.32,0,.19,.64,.24)
      part(f,0xb86a38,side*.33,1,0,.14,.72,.22)
    }
    part(f,0xcb8241,0,.95,0,.54,.91,.37)
    part(f,0xf4be94,0,1.58,0,.39,.4,.4)
    part(f,0x70384c,0,1.8,0,.47,.19,.47)
    part(f,0x70384c,0,1.49,-.2,.46,.54,.16)
    part(f,0xf2c071,.17,1.25,.21,.12,.12,.05)
    const pointer=new THREE.Mesh(this.track(new THREE.ConeGeometry(.14,.22,4)),this.track(new THREE.MeshBasicMaterial({color:0xffd166})))
    pointer.rotation.z=Math.PI
    this.marker.add(pointer)
    this.marker.position.y=2.16
    this.scene.add(this.marker)
    const cat=this.cat
    part(cat,ink,0,.18,0,.44,.28,.24)
    part(cat,ink,.19,.36,0,.23,.21,.24)
    for(const side of [-1,1]){
      part(cat,ink,.2,.5,side*.09,.08,.1,.055)
      part(cat,0xffd166,.31,.38,side*.055,.03,.04,.04)
      for(const depth of [-1,1]){
        const leg=new THREE.Group(),paw=new THREE.Group()
        leg.position.set(side*.15,.16,depth*.08)
        part(leg,ink,0,-.04,0,.065,.09,.065)
        paw.position.y=-.08
        part(paw,ink,.015,-.04,0,.075,.08,.065)
        leg.add(paw)
        this.legs.push(leg)
        cat.add(leg)
      }
    }
    this.tail.position.set(-.23,.18,0)
    part(this.tail,ink,0,.16,0,.06,.35,.06)
    cat.add(this.tail)
    cat.position.set(-3.95,0,.24)
    cat.rotation.y=-.65
    this.scene.add(cat,f)
  }

  private buildPlayer() {
    const g = new THREE.Group()
    const coatMat = this.track(new THREE.MeshStandardMaterial({ color: 0x256071, roughness: 0.82, metalness: 0.05 }))
    const patchMat = this.track(new THREE.MeshStandardMaterial({ color: 0x6d5a3f, roughness: 0.9 }))
    const skinMat = this.track(new THREE.MeshStandardMaterial({ color: 0xd9a97e, roughness: 0.7 }))
    const hatMat = this.track(new THREE.MeshStandardMaterial({ color: 0xc84a27, roughness: 0.85 }))
    const bagMat = this.track(new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.9 }))

    const torso = new THREE.Mesh(this.track(new THREE.CapsuleGeometry(0.3, 0.62, 6, 14)), coatMat)
    torso.position.y = 1.02
    torso.castShadow = true
    g.add(torso)

    const patch = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.22, 0.18, 0.02)), patchMat)
    patch.position.set(0.1, 1.05, 0.3)
    g.add(patch)

    const head = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.21, 20, 16)), skinMat)
    head.position.y = 1.62
    head.castShadow = true
    g.add(head)

    const hat = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.225, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)), hatMat)
    hat.position.y = 1.66
    hat.castShadow = true
    g.add(hat)

    const bag = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.34, 0.42, 0.2)), bagMat)
    bag.position.set(0, 1.1, -0.28)
    bag.castShadow = true
    g.add(bag)

    const armGeo = this.track(new THREE.CapsuleGeometry(0.075, 0.42, 4, 10))
    const armL = new THREE.Mesh(armGeo, coatMat)
    armGeo.translate(0,-.21,0)
    armL.position.set(-0.34, 1.3, 0)
    armL.castShadow = true
    const armR = armL.clone()
    armR.position.x = 0.34
    g.add(armL, armR)

    const legGeo = this.track(new THREE.CapsuleGeometry(0.09, 0.5, 4, 10))
    const legL = new THREE.Mesh(legGeo, coatMat)
    legGeo.translate(0,-.26,0)
    legL.position.set(-0.13, 0.67, 0)
    legL.castShadow = true
    const legR = legL.clone()
    legR.position.x = 0.13
    g.add(legL, legR)

    const leather = this.track(new THREE.MeshStandardMaterial({color:0x311e20}))
    const wool = this.track(new THREE.MeshStandardMaterial({color:0xf4a32f}))
    const detail = (parent:THREE.Object3D,mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>{
      const mesh=new THREE.Mesh(this.track(new THREE.SphereGeometry(1,14,10)),mat)
      mesh.position.set(x,y,z)
      mesh.scale.set(w,h,d)
      mesh.castShadow=true
      parent.add(mesh)
      return mesh
    }
    for(const side of [-1,1]){
      detail(g,leather,side*.077,1.635,.196,.022,.029,.019)
      detail(g,skinMat,side*.203,1.6,0,.046,.058,.04)
      detail(g,bagMat,side*.18,1.14,.219,.038,.31,.049)
      detail(side<0?legL:legR,leather,0,-.586,.055,.117,.092,.173)
      detail(side<0?armL:armR,leather,0,-.525,.012,.083,.099,.085)
    }
    detail(g,skinMat,0,1.585,.207,.04,.038,.043)
    detail(g,hatMat,0,1.704,0,.245,.072,.244)
    detail(g,hatMat,0,1.889,0,.071,.073,.071)
    detail(g,wool,0,1.438,0,.322,.105,.302)
    detail(g,wool,-.118,1.248,.282,.077,.226,.044).rotation.z=-.22
    for(let i=0;i<3;i++) detail(g,wool,0,1.22-i*.14,.302,.024,.024,.02)
    g.userData = { armL, armR, legL, legR, head, torso }
    g.position.set(0, 0, 0)
    this.player = g
    this.scene.add(g)
  }

  private buildDog() {
    const g = new THREE.Group()
    const furMat = this.track(new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.92 }))
    const darkMat = this.track(new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 0.9 }))

    const body = new THREE.Mesh(this.track(new THREE.CapsuleGeometry(0.16, 0.34, 5, 12)), furMat)
    body.rotation.z = Math.PI / 2
    body.position.y = 0.34
    body.castShadow = true
    g.add(body)

    const head = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.14, 16, 12)), furMat)
    head.position.set(0.3, 0.46, 0)
    head.castShadow = true
    g.add(head)

    const snout = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.14, 0.09, 0.1)), darkMat)
    snout.position.set(0.42, 0.42, 0)
    g.add(snout)

    const earGeo = this.track(new THREE.ConeGeometry(0.06, 0.14, 8))
    const earL = new THREE.Mesh(earGeo, darkMat)
    earL.position.set(0.28, 0.58, 0.08)
    const earR = earL.clone()
    earR.position.z = -0.08
    g.add(earL, earR)

    const tail = new THREE.Mesh(this.track(new THREE.CapsuleGeometry(0.035, 0.24, 4, 8)), furMat)
    tail.position.set(-0.3, 0.44, 0)
    tail.rotation.z = -0.7
    g.add(tail)

    const legGeo = this.track(new THREE.CapsuleGeometry(0.045, 0.2, 4, 8))
    for (const [x, z] of [[0.16, 0.1], [0.16, -0.1], [-0.16, 0.1], [-0.16, -0.1]]) {
      const leg = new THREE.Mesh(legGeo, darkMat)
      leg.position.set(x, 0.14, z)
      leg.castShadow = true
      g.add(leg)
    }

    g.userData = { tail, head }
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

  private buildPedestrians() {
    const coatMat = this.track(new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.95 }))
    const umbMat = this.track(new THREE.MeshStandardMaterial({ color: 0x24303c, roughness: 0.8, side: THREE.DoubleSide }))
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group()
      const body = new THREE.Mesh(this.track(new THREE.CapsuleGeometry(0.24, 0.7, 5, 10)), coatMat)
      body.position.y = 1
      body.castShadow = true
      g.add(body)
      const head = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.17, 12, 10)), coatMat)
      head.position.y = 1.55
      g.add(head)
      const umb = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.62, 0.3, 14, 1, true)), umbMat)
      umb.position.y = 1.95
      g.add(umb)
      const stick = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6)), umbMat)
      stick.position.y = 1.5
      g.add(stick)
      const trousers = this.track(new THREE.CapsuleGeometry(.073,.445,4,8))
      trousers.translate(0,-.222,0)
      const left = new THREE.Mesh(trousers,coatMat)
      left.position.set(-.105,.59,0)
      const right = left.clone()
      right.position.x=.105
      g.add(left,right)
      g.position.set(-24+i*9+Math.random()*4,0,-.69)
      g.scale.setScalar(.9+i%3*.04)
      g.userData = { left,right,umb,stick,dir: Math.random() > 0.5 ? 1 : -1, speed: 0.7 + Math.random() * 0.7 }
      this.pedestrians.push(g)
      this.scene.add(g)
    }
    this.pedestrianCount = this.pedestrians.length
  }

  private buildVehicles(){
    const cube=new THREE.BoxGeometry()
    const rubber=new THREE.MeshStandardMaterial({color:0x131727})
    const glass=new THREE.MeshStandardMaterial({color:0x233754,roughness:.18})
    const head=new THREE.MeshBasicMaterial({color:0xffedbd})
    const tail=new THREE.MeshBasicMaterial({color:0xff4135})
    const tire=new THREE.CylinderGeometry(.32,.32,1.89,12)
    for(let i=0;i<FLEET_SIZE;i++){
      const group=new THREE.Group()
      const paint=new THREE.MeshStandardMaterial({roughness:.36,metalness:.24})
      const part=(material:THREE.Material,y:number,w:number,h:number,d:number,x=0)=>{
        const piece=new THREE.Mesh(cube,material)
        piece.position.set(x,y,0)
        piece.scale.set(w,h,d)
        piece.castShadow=true
        group.add(piece)
        return piece
      }
      const body=part(paint,.62,4,.71,1.78)
      const cabin=part(glass,1.17,2.7,.5,1.64,-.19)
      const roof=part(paint,1.45,2.8,.12,1.69,-.19)
      const taxi=part(head,1.59,.55,.16,.5)
      const lights=[part(tail,.7,.08,.18,1.47),part(head,.7,.08,.18,1.47)]
      const wheels=[-1,1].map(()=>{
        const wheel=new THREE.Mesh(tire,rubber)
        wheel.rotation.x=Math.PI/2
        wheel.position.y=.3
        group.add(wheel)
        return wheel
      })
      group.visible=false
      const door=part(glass,.97,.85,1.7,1.81,2.4)
      group.userData={door,body,cabin,roof,taxi,lights,wheels,paint}
      this.vehicles.push(group)
      this.scene.add(group)
    }
  }

  private drive(host:SceneHost){
    host.traffic.cars.forEach((v,i)=>{
      const group=this.vehicles[i]
      group.visible=v.active&&Math.abs(v.x-this.camX)<20
      if(!v.active)return
      const {body,cabin,roof,taxi,lights,wheels,paint}=group.userData
      if(group.userData.color!==v.paint||group.userData.kind!==v.type){
        const tall=v.type==='van'||v.type==='bus'||v.type==='minibus'
        group.userData.color=v.paint
        group.userData.kind=v.type
        paint.color.set(v.paint)
        body.scale.x=v.length
        cabin.scale.x=roof.scale.x=v.length-(tall ? 0.6:1.5)
        cabin.scale.y=tall ? 0.95:.5
        cabin.position.y=.95+cabin.scale.y/2
        roof.position.y=.99+cabin.scale.y
        taxi.visible=v.type==='taxi'
        for(let j=0;j<2;j++){
          lights[j].position.x=(j-.5)*v.length
          wheels[j].position.x=(j-.5)*(v.length-1.55)
        }
      }
      group.userData.door.visible=v.door
      for(const wheel of wheels)wheel.rotation.y=-v.direction*v.x/.32
      group.position.set(v.x,0,i===FLEET_SIZE-1?2.65:v.direction===1?7.1:4.85)
      group.rotation.y=v.direction===1?0:Math.PI
    })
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
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, [1,1.5,2][this.quality] ?? 1.5))
    this.renderer.setSize(w, h, false)

    this.camera.updateProjectionMatrix()
  }

  private skyColor(hour: number): THREE.Color {
    const stops: Array<[number, string]> = [
      [6, '#2b3a4d'],
      [12, '#5c6b78'],
      [18.5, '#3a2f3d'],
      [22, '#0b1522'],
      [24, '#0b1522']
    ]
    let a = stops[0]
    let b = stops[stops.length - 1]
    for (let i = 0; i < stops.length - 1; i++) {
      if (hour >= stops[i][0] && hour <= stops[i + 1][0]) {
        a = stops[i]
        b = stops[i + 1]
        break
      }
    }
    const t = (hour - a[0]) / Math.max(0.001, b[0] - a[0])
    return new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), Math.min(1, Math.max(0, t)))
  }

  update(dt: number, host: SceneHost) {
    if(this.still&&host.state!=='PLAYING')dt=0
    this.elapsed += dt
    const p = host.p
    const hour = p.time / 60
    const zone = host.zone
    this.syncChunks(zone,p.seed)
    this.pavementLight.position.set(Math.round((p.x-4.59)/12)*12+4.59,3.76,.95)
    this.shopLight.position.set(zone*12,2.54,-.18)

    const menu = host.state === 'MENU'
    const targetX = p.x + (menu && this.aspect>1.3 ? -2.1 : host.speed*.09)
    if(this.still){this.camX=p.x;this.targetFov=26}
    else if(Math.abs(this.camX-targetX)>9) this.camX=targetX
    if(!this.still)this.camX += (targetX - this.camX) * Math.min(1, dt * 3.2)
    const focus = host.state === 'NIGHT_EVENT' || host.state === 'BUILDING_MODAL'
    if(!this.still)this.targetFov += ((focus ? 24 : menu ? 28 : 26) - this.targetFov) * Math.min(1, dt * 2.4)
    const halfHeight=this.targetFov/7
    const pixel=2*halfHeight/Math.max(1,this.renderer.domElement.height)
    const snapped=Math.round(this.camX/pixel)*pixel
    this.camera.top=halfHeight
    this.camera.bottom=-halfHeight
    this.camera.right=halfHeight*this.aspect
    this.camera.left=-this.camera.right
    this.camera.position.set(snapped,4.9,13.5)
    this.camera.lookAt(snapped,1.93,0)
    this.camera.updateProjectionMatrix()

    const sky = this.skyColor(hour)
    ;(this.sky.material as THREE.MeshBasicMaterial).color.copy(sky)
    ;(this.scene.background as THREE.Color).copy(sky)
    ;(this.scene.fog as THREE.FogExp2).color.copy(sky)

    const night = hour < 7 || hour > 18 ? 1 : 0.35
    this.hemi.color.set(0xc2dfff)
    this.hemi.intensity = 1.35 + (1 - night) * 1.05
    this.key.color.set(night===1 ? 0xa4caff : 0xffe2ad)
    this.key.intensity = 1.45 + (1 - night) * 1.9
    this.rim.intensity = 2.1 + night
    this.key.position.set(this.camX + 7, 9, 7)
    this.key.target.position.set(this.camX, 0, 0)
    this.key.target.updateMatrixWorld()

    const stride = Math.min(1,Math.abs(host.speed)/3.5)
    this.walkPhase += dt * Math.abs(host.speed)*2.6
    const swing = Math.sin(this.walkPhase)*stride*.58
    if(stride>.04) this.facing=Math.sign(host.speed)*1.24
    this.player.rotation.y += ((menu ? .38 : this.facing)-this.player.rotation.y)*Math.min(1,dt*12)
    const ud = this.player.userData as Record<string, THREE.Mesh>
    ud.legL.rotation.x = swing
    ud.legR.rotation.x = -swing
    ud.armL.rotation.x = -swing * 0.8
    ud.armR.rotation.x = swing * 0.8
    this.player.position.set(p.x, Math.abs(Math.sin(this.walkPhase)) * stride * .055, 0)
    this.player.rotation.z = Math.sin(this.elapsed*2)*.012
    ud.torso.scale.y=1+Math.sin(this.elapsed*2.6)*.01

    this.florist.position.set(host.floristX,0,-.42)
    this.marker.visible=host.markerX!==null
    this.marker.position.x=host.markerX??0
    this.dog.visible = p.dog
    if (p.dog) {
      const dogTarget = p.x - 1.1
      this.dog.position.x += (dogTarget - this.dog.position.x) * Math.min(1, dt * 4)
      this.dog.position.z = 0.7
      const dud = this.dog.userData as Record<string, THREE.Mesh>
      dud.tail.rotation.y = Math.sin(this.walkPhase * 2.4) * 0.6
      dud.head.rotation.y = Math.sin(this.walkPhase * 0.7) * 0.2
    }

    const fireX = Math.round((p.x-2.6)/36)*36+2.6
    this.fire.visible = fireX < STREET_END
    this.fire.position.x = fireX
    const sparks = this.sparks.geometry.getAttribute('position') as THREE.BufferAttribute
    for(let i=0;i<sparks.count;i++){
      const t=(this.elapsed*(.5+i%5*.12)+i*.618)%1
      sparks.setXYZ(i, Math.sin(i*5+t*6)*(.13+t*.24)+t*.25,.84+t*(.65+i%6*.21),Math.cos(i*3+t)*.22)
    }
    sparks.needsUpdate=true
    const flicker = this.still?1:0.85 + Math.sin(this.elapsed * 9.1) * 0.12 + Math.random() * 0.06
    this.fireLight.intensity = (this.reduced?1.2:2.6) * flicker
    const fud = this.fire.userData as Record<string, THREE.Mesh | THREE.Sprite>
    ;(fud.flame as THREE.Mesh).scale.set(1, flicker, 1)
    ;(fud.halo as THREE.Sprite).scale.setScalar(3.2 * flicker)

    const cat=host.street.cats[Math.floor(zone/5)]
    this.cat.position.set(cat.x,cat.lift,.24)
    this.cat.rotation.y=cat.dir===1?-.35:Math.PI+.35
    this.cat.rotation.z=cat.activity==='temizleniyor'?-.15+.1*Math.sin(host.street.time*6):0
    this.legs.forEach((leg,i)=>{
      const swing=cat.activity==='yürüyor'?Math.sin(cat.phase+(i===1||i===2?Math.PI:0)):0
      leg.rotation.z=cat.activity==='geriniyor'&&i>1?.9:swing*.65
      leg.children[1].rotation.z=cat.jump?.8:Math.max(0,-swing)*.6
    })
    this.tail.rotation.z=.4*Math.sin(host.street.time*3)
    let visible=0
    for(const w of host.street.walkers){
      if(Math.abs(w.x-this.camX)>16||visible>=this.pedestrians.length)continue
      const ped=this.pedestrians[visible++]
      ped.visible=true
      const {left,right,umb,stick}=ped.userData
      ped.rotation.y=w.dir*Math.PI/2
      left.rotation.x=w.pause>0?0:.4*Math.sin(w.phase)
      right.rotation.x=-left.rotation.x
      umb.visible=stick.visible=host.weather!==0
      ped.position.z=-.69+9*w.depth
      ped.position.x=w.x
      ped.position.y=Math.abs(left.rotation.x)*.075
    }
    this.pedestrianCount=visible
    while(visible<this.pedestrians.length)this.pedestrians[visible++].visible=false

    const snow = host.weather >= 2
    const rainMat = this.rain.material as THREE.PointsMaterial
    rainMat.map = snow ? this.snowTex : this.rainTex
    rainMat.size = snow ? .089 : .34
    rainMat.opacity = snow ? .8 : .55
    this.rain.geometry.setDrawRange(0,this.reduced||this.quality===0?450:1400)
    const rainOn = host.weather >= 1
    this.rain.visible = rainOn
    if (rainOn) {
      const pos = this.rain.geometry.getAttribute('position') as THREE.BufferAttribute
      const arr = pos.array as Float32Array
      for (let i = 0; i < this.rainVel.length; i++) {
        arr[i * 3 + 1] -= this.rainVel[i] * dt * (snow ? .19 : 1)
        arr[i * 3] -= dt * host.wind
        if (arr[i * 3 + 1] < 0 || Math.abs(arr[i*3]-this.camX)>31) {
          arr[i * 3 + 1] = 16 + Math.random() * 4
          arr[i * 3] = this.camX + (Math.random() - 0.5) * 60
          arr[i * 3 + 2] = (Math.random() - 0.5) * 26
        }
      }
      pos.needsUpdate = true
    }

    const wetness = host.traffic.wetness
    for (const pud of this.puddles) {
      const mat = pud.material as THREE.MeshStandardMaterial
      mat.opacity = 0.35 + wetness * 0.5
    }

    this.entityCount = 1 + (p.dog ? 1 : 0) + this.pedestrians.length + this.chunks.size * 3
    this.drive(host)
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.disposed = true
    clearTimeout(this.retryTimer)
    this.resizeObs.disconnect()
    for(const chunk of this.chunks.values()) this.district.release(chunk.group)
    this.district.dispose()
    this.rainTex.dispose()
    this.snowTex.dispose()
    this.glowTex.dispose()
    this.key.shadow.dispose()
    this.scene.traverse((o) => {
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
