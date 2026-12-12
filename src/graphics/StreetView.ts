import { place, type GameEngine } from '../core/GameEngine.js'
import { buildings } from '../data/GameContent.js'

export class StreetView {
  readonly canvas = document.createElement('canvas')
  private ctx = this.canvas.getContext('2d')!
  private observer = new ResizeObserver(() => this.resize())
  private lastX = NaN
  private seed = -1
  quality = 1
  entityCount = 1
  pedestrianCount = 0

  constructor(host: HTMLElement) {
    host.append(this.canvas)
    this.observer.observe(host)
    this.resize()
  }

  resize() {
    const scale = Math.min(devicePixelRatio, this.quality ? 2 : 1)
    this.canvas.width = this.canvas.clientWidth * scale
    this.canvas.height = this.canvas.clientHeight * scale
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0)
    this.lastX = NaN
  }

  update(_dt: number, game: GameEngine) {
    const { x, seed } = game.p
    if (x === this.lastX && seed === this.seed) return
    this.lastX = x
    this.seed = seed
    const c = this.ctx
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight
    const ground = h * .71, unit = Math.min(48, w / 11)
    const sky = c.createLinearGradient(0, 0, 0, ground)
    sky.addColorStop(0, '#10233e')
    sky.addColorStop(.62, '#89596a')
    sky.addColorStop(1, '#ffc478')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffe5af'
    c.beginPath()
    c.arc(w * .72, h * .21, Math.min(w,h)*.065, 0, Math.PI*2)
    c.fill()
    const rect = (color:string,a:number,b:number,d:number,e:number) => {
      c.fillStyle = color
      c.fillRect(a,b,d,e)
    }
    for(let i=-2;i<w/70+2;i++){
      const left = i*70 - (x*6)%70
      const top = h*(.25 + .11*Math.sin(i*37))
      rect('#293347',left,top,71,ground-top)
      for(let j=0;j<5;j++) rect('#b58464',left+10+j*12,top+15,5,10)
    }
    rect('#192737',0,ground,w,h-ground)
    rect('#62717c',0,ground,w,4)
    for(let i=0;i<14;i++){
      const center = w/2 + (12*i-x)*unit
      if(center < -6*unit || center > w+6*unit) continue
      const top = ground - Math.min(h*.36,300)
      rect('#304454',center-5*unit,top,10*unit,ground-top)
      rect('#101d2c',center-5.2*unit,top,10.4*unit,42)
      c.fillStyle='#ffda9e'
      c.textAlign='center'
      c.font='bold 15px system-ui'
      c.fillText(buildings[place(i,seed)],center,top+26,9*unit)
      rect('#142331',center-unit,top+50,2*unit,ground-top-50)
      for(const side of [-1,1]){
        const left = center+side*3*unit-unit
        rect('#e1a768',left,top+54,2*unit,ground-top-82)
        rect('#263947',left+unit,top+54,4,ground-top-82)
      }
    }
    c.save()
    c.translate(w/2,ground+18)
    c.scale(Math.min(1,h/580),Math.min(1,h/580))
    rect('#0c1625',-16,-41,12,41)
    rect('#0c1625',4,-41,12,41)
    rect('#bd6339',-21,-86,42,55)
    rect('#edb582',-13,-111,26,24)
    rect('#192535',-16,-118,32,13)
    rect('#ffd078',-22,-88,44,9)
    c.restore()
  }

  dispose() {
    this.observer.disconnect()
    this.canvas.remove()
  }
}
