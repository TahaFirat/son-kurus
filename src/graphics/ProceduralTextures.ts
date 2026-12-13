import * as THREE from 'three'

export type Quality = 0 | 1 | 2

const box = new THREE.BoxGeometry()
export const ball = new THREE.SphereGeometry(.5, 16, 12)
export const tube = new THREE.CylinderGeometry(.5, .5, 1, 16)

export function part(parent: THREE.Object3D, material: THREE.Material,
  x: number, y: number, z: number, w: number, h: number, d: number,
  geometry: THREE.BufferGeometry = box) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  mesh.castShadow = mesh.receiveShadow = !material.transparent
  parent.add(mesh)
  return mesh
}

const surfaces = {
  pas: rustyMetal, ahşap: wetWood, taş: wetPavement, asfalt: wetAsphalt,
  sıva: plasterWall, tuğla: brickWall, karton: wetCardboard
}
const maps = new Map<string, THREE.Texture>()
const paints = new Map<string, THREE.MeshStandardMaterial>()

export function paint(color: string, surface?: keyof typeof surfaces) {
  const key = color + (surface ?? '')
  const existing = paints.get(key)
  if (existing) return existing
  if (surface && !maps.has(surface)) maps.set(surface, makeTexture(surfaces[surface]()))
  const material = new THREE.MeshStandardMaterial({ color, map: maps.get(surface ?? '') ?? null })
  paints.set(key, material)
  return material
}

export function lit(color: string) {
  return new THREE.MeshBasicMaterial({ color })
}

export function sign(text: string, background: string) {
  return new THREE.MeshBasicMaterial({ map: makeTexture(signTexture(text, '#fff1bc', background)) })
}

export function halo() {
  return makeTexture(glowSprite())
}

export function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function batch(group: THREE.Group) {
  const sets = new Map<string, THREE.Mesh[]>()
  for (const mesh of group.children) {
    if (!(mesh instanceof THREE.Mesh) || mesh instanceof THREE.InstancedMesh ||
        Array.isArray(mesh.material) || mesh.material.transparent) continue
    const key = mesh.geometry.id + '/' + mesh.material.id
    const set = sets.get(key) ?? []
    set.push(mesh)
    sets.set(key, set)
  }
  for (const set of sets.values()) {
    if (set.length < 2) continue
    const first = set[0]
    const instances = new THREE.InstancedMesh(first.geometry, first.material, set.length)
    instances.castShadow = first.castShadow
    instances.receiveShadow = first.receiveShadow
    set.forEach((mesh, index) => {
      mesh.updateMatrix()
      instances.setMatrixAt(index, mesh.matrix)
      group.remove(mesh)
    })
    group.add(instances)
  }
}

type Ctx = CanvasRenderingContext2D

function canvas(size: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d') as Ctx
  return [c, ctx]
}

function noise(ctx: Ctx, size: number, amount: number, alpha: number) {
  const img = ctx.getImageData(0, 0, size, size)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amount
    d[i] = Math.max(0, Math.min(255, d[i] + n))
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n))
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n))
    d[i + 3] = Math.max(d[i + 3], alpha)
  }
  ctx.putImageData(img, 0, 0)
}

function finish(c: HTMLCanvasElement, repeat = 1): HTMLCanvasElement {
  void repeat
  return c
}

/** Islak kaldırım taşı: koyu gri bloklar, derz çizgileri, su lekeleri. */
export function wetPavement(size = 512): HTMLCanvasElement {
  const [c, ctx] = canvas(size)
  ctx.fillStyle = '#2b3138'
  ctx.fillRect(0, 0, size, size)
  const rows = 9
  const cols = 6
  const h = size / rows
  const w = size / cols
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const off = y % 2 ? w * 0.5 : 0
      const px = (x * w + off) % size
      const shade = 62 + Math.random() * 23
      ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 9})`
      const slab=ctx.fillStyle
      for(const left of [px,px-size]){
        if(left+w<=0)continue
        ctx.fillStyle=slab
        ctx.fillRect(left+1,y*h+1,w-2,h-2)
        ctx.fillStyle='#d0edff32'
        ctx.fillRect(left+2,y*h+2,w-4,1.5)
        ctx.fillRect(left+2,y*h+2,1,h-4)
        ctx.fillStyle='#0204104a'
        ctx.fillRect(left+2,(y+1)*h-3,w-4,1.4)
      }
    }
  }
  ctx.strokeStyle = 'rgba(12,16,20,.85)'
  ctx.lineWidth = 1.3
  for (let y = 0; y <= rows; y++) {
    ctx.beginPath()
    ctx.moveTo(0, y * h)
    ctx.lineTo(size, y * h)
    ctx.stroke()
  }
  for (let i = 0; i < 26; i++) {
    const r = 12 + Math.random() * 46
    const x=Math.random()*size, y=Math.random()*size
    const g = ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0, 'rgba(120,150,175,.16)')
    g.addColorStop(1, 'rgba(120,150,175,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }
  noise(ctx, size, 26, 255)
  return finish(c)
}

/** Islak asfalt: ince taneli, yağ lekesi ve çatlak detaylı. */
export function wetAsphalt(size = 512): HTMLCanvasElement {
  const [c, ctx] = canvas(size)
  ctx.fillStyle = '#1b2026'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 900; i++) {
    const s = Math.random() * 2.4
    ctx.fillStyle = `rgba(${90 + Math.random() * 60},${95 + Math.random() * 60},${105 + Math.random() * 60},.22)`
    ctx.fillRect(Math.random() * size, Math.random() * size, s, s)
  }
  ctx.strokeStyle = 'rgba(8,10,13,.7)'
  for (let i = 0; i < 7; i++) {
    ctx.lineWidth = 1 + Math.random() * 2
    ctx.beginPath()
    let x = Math.random() * size
    let y = 0
    ctx.moveTo(x, y)
    while (y < size) {
      x += (Math.random() - 0.5) * 34
      y += 18 + Math.random() * 26
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  noise(ctx, size, 20, 255)
  return finish(c)
}

/** Eski tuğla duvar: harç araları ve düzensiz tuğla tonları. */
export function brickWall(size = 512): HTMLCanvasElement {
  const [c, ctx] = canvas(size)
  ctx.fillStyle = '#3a2b25'
  ctx.fillRect(0, 0, size, size)
  const bh = size / 10
  const bw = size / 5
  for (let row = 0; row < 10; row++) {
    const off = row % 2 ? bw / 2 : 0
    for (let col = -1; col < 6; col++) {
      const x = col * bw + off + 3
      const y = row * bh + 3
      const r = 96 + Math.random() * 46
      ctx.fillStyle = `rgb(${r},${r * 0.55},${r * 0.44})`
      ctx.fillRect(x, y, bw - 6, bh - 6)
      ctx.fillStyle = 'rgba(0,0,0,.16)'
      ctx.fillRect(x, y + bh - 9, bw - 6, 3)
    }
  }
  noise(ctx, size, 30, 255)
  return finish(c)
}

/** Dökülmüş sıva: gri-bej, çatlaklı ve rutubet lekeli. */
export function plasterWall(size = 512): HTMLCanvasElement {
  const [c, ctx] = canvas(size)
  ctx.fillStyle = '#5a5a58'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 40; i++) {
    const g = ctx.createRadialGradient(Math.random() * size, Math.random() * size, 0, Math.random() * size, Math.random() * size, 40 + Math.random() * 90)
    g.addColorStop(0, 'rgba(30,34,32,.28)')
    g.addColorStop(1, 'rgba(30,34,32,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }
  ctx.strokeStyle = 'rgba(24,26,26,.55)'
  for (let i = 0; i < 12; i++) {
    ctx.lineWidth = 0.8 + Math.random() * 1.6
    ctx.beginPath()
    let x = Math.random() * size
    let y = Math.random() * size
    ctx.moveTo(x, y)
    for (let s = 0; s < 6; s++) {
      x += (Math.random() - 0.5) * 60
      y += (Math.random() - 0.5) * 60
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  noise(ctx, size, 22, 255)
  return finish(c)
}

/** Islak ahşap: damar çizgileri ve koyu su izleri. */
export function wetWood(size = 512): HTMLCanvasElement {
  const [c, ctx] = canvas(size)
  ctx.fillStyle = '#4a3524'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 90; i++) {
    const y = Math.random() * size
    ctx.strokeStyle = `rgba(${30 + Math.random() * 40},${20 + Math.random() * 26},${12 + Math.random() * 18},.5)`
    ctx.lineWidth = 0.6 + Math.random() * 2.6
    ctx.beginPath()
    ctx.moveTo(0, y)
    for (let x = 0; x <= size; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 4)
    }
    ctx.stroke()
  }
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = 'rgba(14,10,7,.35)'
    ctx.fillRect(0, Math.random() * size, size, 2 + Math.random() * 5)
  }
  noise(ctx, size, 18, 255)
  return finish(c)
}

/** Paslı metal: turuncu-kahve oksit lekeleri. */
export function rustyMetal(size = 512): HTMLCanvasElement {
  const [c, ctx] = canvas(size)
  ctx.fillStyle = '#4a4a4c'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 120; i++) {
    const r = 6 + Math.random() * 40
    const g = ctx.createRadialGradient(Math.random() * size, Math.random() * size, 0, Math.random() * size, Math.random() * size, r)
    g.addColorStop(0, `rgba(${150 + Math.random() * 60},${70 + Math.random() * 40},${24},.55)`)
    g.addColorStop(1, 'rgba(120,60,20,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }
  ctx.strokeStyle = 'rgba(20,20,22,.6)'
  for (let i = 0; i < 20; i++) {
    ctx.lineWidth = 1 + Math.random() * 2
    ctx.beginPath()
    ctx.moveTo(Math.random() * size, 0)
    ctx.lineTo(Math.random() * size, size)
    ctx.stroke()
  }
  noise(ctx, size, 34, 255)
  return finish(c)
}

/** Islak karton: oluklu çizgiler ve bant izleri. */
export function wetCardboard(size = 512): HTMLCanvasElement {
  const [c, ctx] = canvas(size)
  ctx.fillStyle = '#6b5236'
  ctx.fillRect(0, 0, size, size)
  for (let y = 0; y < size; y += 8) {
    ctx.fillStyle = y % 16 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.05)'
    ctx.fillRect(0, y, size, 4)
  }
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = 'rgba(30,22,14,.35)'
    ctx.fillRect(Math.random() * size, Math.random() * size, 40 + Math.random() * 120, 20 + Math.random() * 60)
  }
  noise(ctx, size, 24, 255)
  return finish(c)
}

/** Türkçe tabela dokusu: koyu zemin + sıcak harfler. */
export function signTexture(text: string, accent = '#f0a94b', bg = '#141c24'): HTMLCanvasElement {
  const w = 1024
  const h = 148
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d') as Ctx
  const enamel=ctx.createLinearGradient(0,0,0,h)
  enamel.addColorStop(0,'#283f48')
  enamel.addColorStop(.43,bg)
  enamel.addColorStop(1,'#0a151f')
  ctx.fillStyle = enamel
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = accent
  ctx.lineWidth = 2
  ctx.strokeRect(8,8,w-16,h-16)
  ctx.fillStyle='#ebc283'
  for(const x of [30,w-30])for(const y of [27,h-27]){
    ctx.beginPath()
    ctx.arc(x,y,4,0,Math.PI*2)
    ctx.fill()
  }
  ctx.font = 'bold 90px "Segoe UI", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = accent
  ctx.shadowBlur = 12
  ctx.fillStyle = accent
  ctx.fillText(text, w / 2, h / 2 + 4, w - 90)
  ctx.shadowBlur = 0
  return c
}

/** Emissive pencere dokusu: sıcak iç mekân ışığı. */
export function windowGlow(size = 256): HTMLCanvasElement {
  const [c, ctx] = canvas(size)
  const g = ctx.createLinearGradient(0, 0, 0, size)
  g.addColorStop(0, '#ffd79a')
  g.addColorStop(0.55, '#f0a94b')
  g.addColorStop(1, '#8a5a1e')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  for(const edge of [0,1]){
    ctx.save()
    ctx.translate(size*edge,0)
    if(edge)ctx.scale(-1,1)
    for(let i=0;i<6;i++){
      ctx.fillStyle=i%2?'#693f3680':'#ffedc255'
      ctx.beginPath()
      ctx.moveTo(i*.049*size,0)
      ctx.lineTo((i+1)*.049*size,0)
      ctx.quadraticCurveTo(i*.012*size,size*.56,(i+1)*.035*size,size)
      ctx.lineTo(i*.035*size,size)
      ctx.quadraticCurveTo(i*.012*size,size*.56,i*.049*size,0)
      ctx.fill()
    }
    ctx.restore()
  }
  ctx.fillStyle='#241c20c9'
  ctx.fillRect(size*.485,0,size*.03,size)
  ctx.fillRect(0,size*.32,size,size*.028)
  return finish(c)
}

/** Yumuşak radyal parıltı (sokak lambası halesi). */
export function glowSprite(size = 128): HTMLCanvasElement {
  const [c, ctx] = canvas(size)
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,226,178,1)')
  g.addColorStop(0.35, 'rgba(240,169,75,.55)')
  g.addColorStop(1, 'rgba(240,169,75,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return finish(c)
}

/** Yağmur damlası çizgisi. */
export function rainStreak(size = 64): HTMLCanvasElement {
  const [c, ctx] = canvas(size)
  const g = ctx.createLinearGradient(0, 0, 0, size)
  g.addColorStop(0, 'rgba(190,220,255,0)')
  g.addColorStop(0.5, 'rgba(190,220,255,.85)')
  g.addColorStop(1, 'rgba(190,220,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(size / 2 - 2, 0, 4, size)
  return finish(c)
}

/** Kar tanesi. */
export function snowFlake(size = 64): HTMLCanvasElement {
  const [c, ctx] = canvas(size)
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.5, 'rgba(230,244,255,.6)')
  g.addColorStop(1, 'rgba(230,244,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return finish(c)
}

export function toTexture(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.Texture {
  return makeTexture(c, repeatX, repeatY)
}

export function makeTexture(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.Texture {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeatX, repeatY)
  t.anisotropy = 8
  t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  return t
}

export function makeDataTexture(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.Texture {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeatX, repeatY)
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}
