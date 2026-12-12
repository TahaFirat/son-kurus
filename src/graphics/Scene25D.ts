import * as THREE from 'three'
import { makeTexture, wetPavement, wetAsphalt, brickWall, plasterWall, wetWood, rustyMetal, wetCardboard, signTexture, windowGlow, glowSprite } from './ProceduralTextures'

export interface SceneHost {
  p: {
    x: number
    time: number
    day: number
    stats: number[]
    seed: number
    dog: boolean
    weather: number
    wet: number[]
  }
  state: string
  zone: number
  offset: number
  building: number
  weather: number
  temp: number
  glow: number
}

const BUILDING_NAMES = ['KÜTÜPHANE', 'BARINAK', 'FIRIN', 'GERİ DÖNÜŞÜM', 'HALK KLİNİĞİ', 'SOSYAL DESTEK', 'EMLAK & KİRALIK']
const BLOCK = 12
const VISIBLE = 3

interface Chunk {
  group: THREE.Group
  index: number
}

export class Scene25D {
  readonly renderer: THREE.WebGLRenderer
  readonly scene: THREE.Scene
  readonly camera: THREE.PerspectiveCamera
  quality = 1
  entityCount = 0
  pedestrianCount = 0

  private host: HTMLElement
  private clock = new THREE.Clock()
  private chunks = new Map<number, Chunk>()
  private player!: THREE.Group
  private dog!: THREE.Group
  private fire!: THREE.Group
  private fireLight!: THREE.PointLight
  private hemi!: THREE.HemisphereLight
  private key!: THREE.DirectionalLight
  private rim!: THREE.DirectionalLight
  private sky!: THREE.Mesh
  private rain!: THREE.Points
  private rainVel!: Float32Array
  private puddles: THREE.Mesh[] = []
  private pedestrians: THREE.Group[] = []
  private lampLights: THREE.PointLight[] = []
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

    this.camera = new THREE.PerspectiveCamera(28, this.aspect, 0.1, 120)
    this.camera.position.set(0, 2.35, 13.5)
    this.camera.lookAt(0, 1.6, 0)

    this.glowTex = makeTexture(glowSprite())
    this.rainTex = makeTexture(glowSprite(64))

    this.buildLights()
    this.buildSky()
    this.buildGround()
    this.buildPlayer()
    this.buildDog()
    this.buildFire()
    this.buildRain()
    this.buildPedestrians()

    this.resizeObs = new ResizeObserver(() => this.resize())
    this.resizeObs.observe(host)
    this.resize()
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

  private buildLights() {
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
    const geo = this.track(new THREE.PlaneGeometry(220, 90))
    const mat = this.track(new THREE.MeshBasicMaterial({ color: 0x16283a, fog: false }))
    this.sky = new THREE.Mesh(geo, mat)
    this.sky.position.set(0, 16, -34)
    this.scene.add(this.sky)
  }

  private buildGround() {
    const pavement = makeTexture(wetPavement(), 8, 2)
    const asphalt = makeTexture(wetAsphalt(), 10, 2)
    const bump = makeTexture(wetPavement(), 8, 2)

    const walkGeo = this.track(new THREE.PlaneGeometry(220, 7))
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
    walk.position.set(0, 0, 0)
    walk.receiveShadow = true
    this.scene.add(walk)

    const roadGeo = this.track(new THREE.PlaneGeometry(220, 9))
    const roadMat = this.track(
      new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.14, metalness: 0.2, color: 0x8b949c })
    )
    const road = new THREE.Mesh(roadGeo, roadMat)
    road.rotation.x = -Math.PI / 2
    road.position.set(0, -0.02, 7.6)
    road.receiveShadow = true
    this.scene.add(road)

    const curbGeo = this.track(new THREE.BoxGeometry(220, 0.22, 0.5))
    const curbMat = this.track(new THREE.MeshStandardMaterial({ color: 0x6d757c, roughness: 0.5, metalness: 0.1 }))
    const curb = new THREE.Mesh(curbGeo, curbMat)
    curb.position.set(0, 0.1, 3.6)
    curb.castShadow = true
    curb.receiveShadow = true
    this.scene.add(curb)

    for (let i = 0; i < 14; i++) {
      const geo = this.track(new THREE.CircleGeometry(0.7 + Math.random() * 1.5, 20))
      const mat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x2f3d4a, roughness: 0.05, metalness: 0.55, transparent: true, opacity: 0.72 })
      )
      const p = new THREE.Mesh(geo, mat)
      p.rotation.x = -Math.PI / 2
      p.position.set(-30 + i * 4.6 + Math.random() * 2, 0.012, -1.6 + Math.random() * 3.4)
      this.puddles.push(p)
      this.scene.add(p)
    }
  }

  private buildPlayer() {
    const g = new THREE.Group()
    const coatMat = this.track(new THREE.MeshStandardMaterial({ color: 0x3f4a58, roughness: 0.82, metalness: 0.05 }))
    const patchMat = this.track(new THREE.MeshStandardMaterial({ color: 0x6d5a3f, roughness: 0.9 }))
    const skinMat = this.track(new THREE.MeshStandardMaterial({ color: 0xd9a97e, roughness: 0.7 }))
    const hatMat = this.track(new THREE.MeshStandardMaterial({ color: 0x8c3b34, roughness: 0.85 }))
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
    armL.position.set(-0.34, 1.05, 0)
    armL.castShadow = true
    const armR = armL.clone()
    armR.position.x = 0.34
    g.add(armL, armR)

    const legGeo = this.track(new THREE.CapsuleGeometry(0.09, 0.5, 4, 10))
    const legL = new THREE.Mesh(legGeo, coatMat)
    legL.position.set(-0.13, 0.42, 0)
    legL.castShadow = true
    const legR = legL.clone()
    legR.position.x = 0.13
    g.add(legL, legR)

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
      g.position.set(-24 + i * 9 + Math.random() * 4, 0, -1.4 + Math.random() * 2.6)
      g.userData = { dir: Math.random() > 0.5 ? 1 : -1, speed: 0.7 + Math.random() * 0.7 }
      this.pedestrians.push(g)
      this.scene.add(g)
    }
    this.pedestrianCount = this.pedestrians.length
  }

  private buildChunk(index: number): Chunk {
    const group = new THREE.Group()
    const x = index * BLOCK
    const kind = ((index % 7) + 7) % 7
    const name = BUILDING_NAMES[kind]

    const facadeMat = this.track(
      new THREE.MeshStandardMaterial({
        map: makeTexture(kind % 2 ? brickWall() : plasterWall(), 2, 2),
        roughness: 0.78,
        metalness: 0.06,
        color: 0xb9b2a8
      })
    )
    const body = new THREE.Mesh(this.track(new THREE.BoxGeometry(9.4, 7.2, 2.4)), facadeMat)
    body.position.set(x, 3.6, -2.6)
    body.castShadow = true
    body.receiveShadow = true
    group.add(body)

    const trimMat = this.track(new THREE.MeshStandardMaterial({ color: 0x2b333c, roughness: 0.6, metalness: 0.3 }))
    const cornice = new THREE.Mesh(this.track(new THREE.BoxGeometry(9.8, 0.34, 2.8)), trimMat)
    cornice.position.set(x, 7.3, -2.6)
    cornice.castShadow = true
    group.add(cornice)

    const doorMat = this.track(new THREE.MeshStandardMaterial({ color: 0x2a1f18, roughness: 0.7, metalness: 0.2 }))
    const door = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.5, 2.5, 0.16)), doorMat)
    door.position.set(x, 1.25, -1.36)
    group.add(door)

    const glowMat = this.track(
      new THREE.MeshStandardMaterial({
        map: makeTexture(windowGlow()),
        emissive: new THREE.Color(0xffb457),
        emissiveIntensity: 1.5,
        emissiveMap: makeTexture(windowGlow()),
        roughness: 0.4
      })
    )
    for (let w = 0; w < 3; w++) {
      const win = new THREE.Mesh(this.track(new THREE.PlaneGeometry(1.5, 1.5)), glowMat)
      win.position.set(x - 3 + w * 3, 4.6, -1.38)
      group.add(win)
    }

    const signMat = this.track(
      new THREE.MeshStandardMaterial({
        map: makeTexture(signTexture(name)),
        emissive: new THREE.Color(0xffc978),
        emissiveIntensity: 1.1,
        emissiveMap: makeTexture(signTexture(name)),
        roughness: 0.5
      })
    )
    const sign = new THREE.Mesh(this.track(new THREE.PlaneGeometry(5.4, 1.35)), signMat)
    sign.position.set(x, 6.1, -1.34)
    group.add(sign)

    const light = new THREE.PointLight(0xffb457, 2.4, 9, 2)
    light.position.set(x, 2.6, -0.6)
    group.add(light)
    this.lampLights.push(light)

    const lampPost = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.07, 0.09, 4.2, 8)), trimMat)
    lampPost.position.set(x + 4.4, 2.1, 1.6)
    lampPost.castShadow = true
    group.add(lampPost)

    const lampHead = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.2, 12, 10)),
      this.track(new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffc978, emissiveIntensity: 2.4 }))
    )
    lampHead.position.set(x + 4.4, 4.25, 1.6)
    group.add(lampHead)

    const halo = new THREE.Sprite(
      this.track(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffc978, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
    )
    halo.scale.set(4.2, 4.2, 1)
    halo.position.set(x + 4.4, 4.25, 1.6)
    group.add(halo)

    const binMat = this.track(new THREE.MeshStandardMaterial({ map: makeTexture(wetCardboard()), roughness: 0.9 }))
    const bin = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.9, 1.1, 0.9)), binMat)
    bin.position.set(x - 3.4, 0.55, 1.5)
    bin.castShadow = true
    bin.receiveShadow = true
    group.add(bin)

    const benchMat = this.track(new THREE.MeshStandardMaterial({ map: makeTexture(wetWood()), roughness: 0.85 }))
    const bench = new THREE.Mesh(this.track(new THREE.BoxGeometry(2.2, 0.16, 0.6)), benchMat)
    bench.position.set(x + 2.2, 0.5, 1.9)
    bench.castShadow = true
    group.add(bench)
    for (const dx of [-0.85, 0.85]) {
      const leg = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.12, 0.5, 0.5)), benchMat)
      leg.position.set(x + 2.2 + dx, 0.25, 1.9)
      group.add(leg)
    }

    this.scene.add(group)
    return { group, index }
  }

  private syncChunks(zone: number) {
    const needed = new Set<number>()
    for (let i = zone - 1; i <= zone + VISIBLE - 1; i++) needed.add(i)
    for (const [idx, chunk] of this.chunks) {
      if (!needed.has(idx)) {
        this.scene.remove(chunk.group)
        chunk.group.traverse((o) => {
          const m = o as THREE.Mesh
          if (m.geometry) m.geometry.dispose()
        })
        this.chunks.delete(idx)
      }
    }
    for (const idx of needed) {
      if (!this.chunks.has(idx)) this.chunks.set(idx, this.buildChunk(idx))
    }
  }

  private resize() {
    const w = this.host.clientWidth || window.innerWidth
    const h = this.host.clientHeight || window.innerHeight
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.quality === 0 ? 1 : 2))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = Math.max(0.4, w / Math.max(1, h))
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
    void this.clock
    const p = host.p
    const hour = p.time / 60
    const zone = host.zone
    this.syncChunks(zone)

    const targetX = p.x
    this.camX += (targetX - this.camX) * Math.min(1, dt * 3.2)
    const focus = host.state === 'NIGHT_EVENT' || host.state === 'BUILDING_MODAL'
    this.targetFov += ((focus ? 24 : 28) - this.targetFov) * Math.min(1, dt * 2.4)
    this.camera.fov = this.targetFov
    this.camera.position.set(this.camX, 2.35, 13.5)
    this.camera.lookAt(this.camX, 1.6, 0)
    this.camera.updateProjectionMatrix()

    const sky = this.skyColor(hour)
    ;(this.sky.material as THREE.MeshBasicMaterial).color.copy(sky)
    ;(this.scene.background as THREE.Color).copy(sky)
    ;(this.scene.fog as THREE.FogExp2).color.copy(sky)

    const night = hour < 7 || hour > 18 ? 1 : 0.35
    this.hemi.intensity = 0.55 + (1 - night) * 0.5
    this.key.intensity = 0.6 + (1 - night) * 1.1
    this.rim.intensity = 0.35 + night * 0.4
    this.key.position.set(this.camX + 6, 12, 8)
    this.key.target.position.set(this.camX, 0, 0)
    this.key.target.updateMatrixWorld()

    const moving = Math.abs(host.offset) < 5
    this.walkPhase += dt * (moving ? 7 : 1.4)
    const swing = Math.sin(this.walkPhase) * (moving ? 0.5 : 0.06)
    const ud = this.player.userData as Record<string, THREE.Mesh>
    ud.legL.rotation.x = swing
    ud.legR.rotation.x = -swing
    ud.armL.rotation.x = -swing * 0.8
    ud.armR.rotation.x = swing * 0.8
    this.player.position.set(p.x, Math.abs(Math.sin(this.walkPhase)) * (moving ? 0.045 : 0.012), 0)
    this.player.rotation.z = Math.sin(this.walkPhase * 0.5) * 0.02

    this.dog.visible = p.dog
    if (p.dog) {
      const dogTarget = p.x - 1.1
      this.dog.position.x += (dogTarget - this.dog.position.x) * Math.min(1, dt * 4)
      this.dog.position.z = 0.7
      const dud = this.dog.userData as Record<string, THREE.Mesh>
      dud.tail.rotation.y = Math.sin(this.walkPhase * 2.4) * 0.6
      dud.head.rotation.y = Math.sin(this.walkPhase * 0.7) * 0.2
    }

    const fireX = zone * BLOCK + 2.6
    this.fire.position.x = fireX
    const flicker = 0.85 + Math.sin(this.walkPhase * 3.1) * 0.12 + Math.random() * 0.06
    this.fireLight.intensity = 2.6 * flicker
    const fud = this.fire.userData as Record<string, THREE.Mesh | THREE.Sprite>
    ;(fud.flame as THREE.Mesh).scale.set(1, flicker, 1)
    ;(fud.halo as THREE.Sprite).scale.setScalar(3.2 * flicker)

    for (const ped of this.pedestrians) {
      const d = ped.userData as { dir: number; speed: number }
      ped.position.x += d.dir * d.speed * dt
      if (ped.position.x > this.camX + 26) ped.position.x = this.camX - 26
      if (ped.position.x < this.camX - 26) ped.position.x = this.camX + 26
      ped.position.y = Math.abs(Math.sin(this.walkPhase * 1.6 + ped.position.x)) * 0.03
    }

    const rainOn = host.weather >= 1
    this.rain.visible = rainOn
    if (rainOn) {
      const pos = this.rain.geometry.getAttribute('position') as THREE.BufferAttribute
      const arr = pos.array as Float32Array
      for (let i = 0; i < this.rainVel.length; i++) {
        arr[i * 3 + 1] -= this.rainVel[i] * dt
        arr[i * 3] -= dt * 2.2
        if (arr[i * 3 + 1] < 0) {
          arr[i * 3 + 1] = 16 + Math.random() * 4
          arr[i * 3] = this.camX + (Math.random() - 0.5) * 60
          arr[i * 3 + 2] = (Math.random() - 0.5) * 26
        }
      }
      pos.needsUpdate = true
    }

    const wetness = Math.min(1, (p.wet[0] + p.wet[1] + p.wet[2]) / 220 + (rainOn ? 0.35 : 0))
    for (const pud of this.puddles) {
      const mat = pud.material as THREE.MeshStandardMaterial
      mat.opacity = 0.35 + wetness * 0.5
    }

    this.entityCount = 1 + (p.dog ? 1 : 0) + this.pedestrians.length + this.chunks.size * 3
    this.renderer.render(this.scene, this.camera)
    void dt
  }

  dispose() {
    this.resizeObs.disconnect()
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
