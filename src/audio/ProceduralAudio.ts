type Ctx = AudioContext

interface Tone {
  freq: number
  type: OscillatorType
  dur: number
  gain: number
  slide?: number
  filter?: number
}

const TONES: Record<string, Tone[]> = {
  voice: [190,245,210].map(freq=>({freq,type:'triangle',dur:.085,gain:.07})),
  ferry: [
    { freq: 147, type: 'triangle', dur: 1.85, gain: 0.085 },
    { freq: 220, type: 'sine', dur: 1.65, gain: 0.06 }
  ],
  coin: [
    { freq: 1180, type: 'triangle', dur: 0.09, gain: 0.16 },
    { freq: 1560, type: 'triangle', dur: 0.14, gain: 0.13, slide: 1.2 }
  ],
  tap: [{ freq: 520, type: 'square', dur: 0.06, gain: 0.1, slide: 1.4 }],
  miss: [{ freq: 180, type: 'sawtooth', dur: 0.16, gain: 0.12, slide: 0.6, filter: 900 }],
  guitar: [
    { freq: 196, type: 'triangle', dur: 0.5, gain: 0.14 },
    { freq: 294, type: 'triangle', dur: 0.45, gain: 0.1 },
    { freq: 392, type: 'sine', dur: 0.6, gain: 0.08 }
  ],
  step: [{ freq: 120, type: 'sine', dur: 0.07, gain: 0.05, slide: 0.7 }],
  door: [{ freq: 240, type: 'sine', dur: 0.22, gain: 0.1, slide: 0.55 }],
  fire: [{ freq: 90, type: 'sawtooth', dur: 0.3, gain: 0.06, filter: 420 }],
  warn: [{ freq: 640, type: 'square', dur: 0.12, gain: 0.1, slide: 1.5 }],
  win: [
    { freq: 392, type: 'triangle', dur: 0.3, gain: 0.14 },
    { freq: 523, type: 'triangle', dur: 0.3, gain: 0.13 },
    { freq: 659, type: 'triangle', dur: 0.5, gain: 0.12 },
    { freq: 784, type: 'sine', dur: 0.7, gain: 0.1 }
  ],
  lose: [
    { freq: 330, type: 'sine', dur: 0.4, gain: 0.12, slide: 0.7 },
    { freq: 220, type: 'sine', dur: 0.7, gain: 0.1, slide: 0.6 }
  ]
}

export class ProceduralAudio {
  private ctx: Ctx | null = null
  private ambient:GainNode|null=null
  private levels=[.8,.8,.8]
  setMix(values:number[],conversation:boolean){
    this.levels=values.map(v=>v/100)
    if(this.ambient&&this.ctx)this.ambient.gain.setTargetAtTime(this.levels[0]*(conversation?.32:1),this.ctx.currentTime,.16)
  }
  private master: GainNode | null = null
  private musicGain: GainNode | null = null
  private rainGain: GainNode | null = null
  private rainSource: AudioBufferSourceNode | null = null
  private musicTimer: number | null = null
  private step = 0
  muted = false
  music = true

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    this.ctx = new AC()
    this.master = this.ctx.createGain()
    this.master.gain.value = this.muted ? 0 : 0.9
    this.master.connect(this.ctx.destination)

    this.ambient=this.ctx.createGain()
    this.ambient.connect(this.master)
    this.musicGain = this.ctx.createGain()
    this.musicGain.gain.value = 0.0
    this.musicGain.connect(this.ambient)

    this.rainGain = this.ctx.createGain()
    this.rainGain.gain.value = 0.0
    this.rainGain.connect(this.ambient)

    this.startRain()
    this.startMusic()
  }

  private noiseBuffer(seconds = 2): AudioBuffer {
    const ctx = this.ctx as Ctx
    const len = Math.floor(ctx.sampleRate * seconds)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.2
    }
    return buf
  }

  private startRain() {
    const ctx = this.ctx as Ctx
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(3)
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1400
    filter.Q.value = 0.6
    src.connect(filter)
    filter.connect(this.rainGain as GainNode)
    src.start()
    this.rainSource = src
  }

  setRain(level: number) {
    if (!this.ctx || !this.rainGain) return
    const target = this.muted ? 0 : Math.max(0, Math.min(0.16, level * 0.16))
    this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.6)
  }

  private startMusic() {
    if (this.musicTimer !== null) return
    const chords = [
      [196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63],
      [146.83, 185.0, 220.0],
      [164.81, 207.65, 246.94]
    ]
    const tick = () => {
      if (!this.ctx || !this.musicGain) return
      if (this.music && !this.muted) {
        const chord = chords[this.step % chords.length]
        const t = this.ctx.currentTime
        chord.forEach((f, i) => {
          const osc = this.ctx!.createOscillator()
          const g = this.ctx!.createGain()
          osc.type = i === 0 ? 'sine' : 'triangle'
          osc.frequency.value = f
          g.gain.setValueAtTime(0, t)
          g.gain.linearRampToValueAtTime(0.05, t + 0.6)
          g.gain.exponentialRampToValueAtTime(0.0008, t + 3.4)
          osc.connect(g)
          g.connect(this.musicGain as GainNode)
          osc.start(t)
          osc.stop(t + 3.6)
        })
        this.step++
      }
      this.musicTimer = window.setTimeout(tick, 3200)
    }
    this.musicTimer = window.setTimeout(tick, 400)
  }

  setMusic(on: boolean) {
    this.music = on
    if (!this.ctx || !this.musicGain) return
    this.musicGain.gain.setTargetAtTime(on && !this.muted ? 0.5 : 0, this.ctx.currentTime, 0.5)
  }

  setMuted(m: boolean) {
    this.muted = m
    if (!this.ctx || !this.master) return
    this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.15)
  }

  private passBy(direction:number) {
    const ctx=this.ctx
    if(!ctx || !this.master)return
    const now=ctx.currentTime
    const motor=ctx.createOscillator()
    const filter=ctx.createBiquadFilter()
    const volume=ctx.createGain()
    const pan=ctx.createStereoPanner()
    motor.type='sawtooth'
    motor.frequency.setValueAtTime(84,now)
    motor.frequency.linearRampToValueAtTime(76,now+.46)
    motor.frequency.exponentialRampToValueAtTime(48,now+1.45)
    filter.frequency.value=285
    volume.gain.setValueAtTime(.0001,now)
    volume.gain.linearRampToValueAtTime(.052,now+.45)
    volume.gain.exponentialRampToValueAtTime(.0001,now+1.6)
    pan.pan.setValueAtTime(-direction*.8,now)
    pan.pan.linearRampToValueAtTime(direction*.8,now+1.2)
    motor.connect(filter).connect(volume).connect(pan).connect(this.ambient!)
    motor.start(now)
    motor.stop(now+1.65)
  }

  play(name: string) {
    if (!this.ctx || this.muted) return
    if(name==='driveLeft'||name==='driveRight')return this.passBy(name==='driveLeft'?-1:1)
    const volume=this.levels[name==='voice'?1:2]
    if(!volume)return
    const tones = TONES[name]
    if (!tones) return
    const ctx = this.ctx
    const t0 = ctx.currentTime
    tones.forEach((tone, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = tone.type
      const start = t0 + i * 0.055
      osc.frequency.setValueAtTime(tone.freq, start)
      if (tone.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, tone.freq * tone.slide), start + tone.dur)
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(tone.gain*volume, start + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0008, start + tone.dur)
      let node: AudioNode = osc
      if (tone.filter) {
        const f = ctx.createBiquadFilter()
        f.type = 'lowpass'
        f.frequency.value = tone.filter
        osc.connect(f)
        node = f
      }
      node.connect(gain)
      gain.connect(this.master as GainNode)
      osc.start(start)
      osc.stop(start + tone.dur + 0.05)
    })
  }

  dispose() {
    if (this.musicTimer !== null) window.clearTimeout(this.musicTimer)
    this.musicTimer = null
    try {
      this.rainSource?.stop()
    } catch {
      /* zaten durmuş */
    }
    void this.ctx?.close()
    this.ctx = null
  }
}
