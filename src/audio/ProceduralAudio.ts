import type { Traffic } from '../graphics/Traffic.js'
type Ctx = AudioContext

type VoiceKind = 'piano' | 'oud' | 'pad' | 'ney'

export interface AmbienceState {
  weather: number
  wind: number
  exposed: boolean
  indoors: boolean
  sheltered?: boolean
  nearFire: boolean
  tier: number
  wet: boolean
  menu: boolean
}

// 24 ölçülük 6/8 İstanbul Film Müziği Süiti (Re Minör / Nihavend & Hüseyni geçişli)
// [bas, akor1, akor2, akor3, ana melodi, yanıt melodi] — 0 sus işaretidir.
const score = [
  // Bölüm A — Yağmurlu İskele (Melankolik, nefes alan)
  [38, 57, 62, 65, 69, 72], [38, 53, 57, 62, 69, 0],
  [34, 53, 58, 62, 67, 69], [33, 52, 57, 61, 64, 0],
  [31, 53, 58, 62, 65, 67], [38, 53, 57, 62, 64, 65],
  [34, 53, 57, 62, 62, 0], [33, 52, 57, 61, 64, 0],
  // Bölüm B — Umut & Çarşı Sabahı (Sıcak Fa Majör / Si Bemol açılımı)
  [41, 57, 60, 65, 72, 74], [36, 55, 60, 64, 72, 69],
  [34, 53, 58, 62, 70, 69], [38, 57, 62, 65, 69, 0],
  [31, 55, 58, 62, 67, 70], [36, 55, 60, 64, 69, 67],
  [41, 57, 60, 65, 65, 0], [33, 55, 57, 61, 64, 0],
  // Bölüm C — Zirveye Doğru (Geniş armonili İstanbul teması)
  [38, 57, 62, 69, 74, 76], [34, 53, 58, 65, 74, 72],
  [36, 55, 60, 67, 72, 69], [41, 57, 60, 65, 69, 0],
  [31, 53, 58, 65, 67, 69], [33, 52, 57, 64, 69, 64],
  [38, 53, 57, 62, 62, 0], [38, 52, 57, 62, 0, 0]
] as const

export type Soundscape = 'day' | 'night' | 'rain'

export class ProceduralAudio {
  private ctx: Ctx | null = null
  private ambient: GainNode | null = null
  private master: GainNode | null = null
  private musicGain: GainNode | null = null
  private reverbNode: ConvolverNode | null = null
  private reverbSend: GainNode | null = null
  private rainGain: GainNode | null = null
  private patterGain: GainNode | null = null
  private windGain: GainNode | null = null
  private rainFilter: BiquadFilterNode | null = null
  private rainSource: AudioBufferSourceNode | null = null
  private patterSource: AudioBufferSourceNode | null = null
  private windSource: AudioBufferSourceNode | null = null
  private noiseBuf: AudioBuffer | null = null
  private whiteBuf: AudioBuffer | null = null
  private musicTimer: number | null = null
  private guitarStep = -1
  private step = 0
  private levels = [0.65, 0.75, 0.7, 0.62]
  private conversation = false
  private hidden = false
  private ambienceClock = 0
  private ferryTimer = 14
  private gullTimer = 7
  private thunderTimer = 22
  private fireTimer = 0.2
  private wetFootsteps = false

  soundscape: Soundscape = 'day'
  tier = 0
  muted = false
  music = true
  private lastCutoff = -1
  private windModTimer = 0
  private lastTrafficAt = -1
  private lastTrafficActive = false

  setMix(values: number[], conversation: boolean) {
    this.levels = this.levels.map((old, i) => (Number.isFinite(values[i]) ? Math.max(0, Math.min(1, values[i] / 100)) : old))
    this.conversation = conversation
    if (this.ambient && this.ctx) {
      this.ambient.gain.setTargetAtTime(this.levels[0] * (conversation ? 0.32 : 1), this.ctx.currentTime, 0.16)
    }
    this.setMusic(this.music)
  }

  setHidden(hidden: boolean) {
    this.hidden = hidden
    const ctx = this.ctx
    if (!ctx || ctx.state === 'closed') return
    if (hidden) void ctx.suspend().catch(() => {})
    else if (!this.muted) void ctx.resume().catch(() => {})
  }

  unlock() {
    if (this.ctx) {
      if (!this.hidden && !this.muted && this.ctx.state === 'suspended') this.setHidden(false)
      return false
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return false
    try {
      this.ctx = new AC()
    } catch {
      return false
    }

    // Sıcak master katı: yumuşak kompresör ile asla bozulma (clipping) olmaz
    const comp = this.ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.knee.value = 18
    comp.ratio.value = 4
    comp.attack.value = 0.015
    comp.release.value = 0.18
    comp.connect(this.ctx.destination)

    this.master = this.ctx.createGain()
    this.master.gain.value = this.muted ? 0 : 0.92
    this.master.connect(comp)

    this.ambient = this.ctx.createGain()
    this.ambient.gain.value = this.levels[0]
    this.ambient.connect(this.master)

    this.musicGain = this.ctx.createGain()
    this.musicGain.gain.value = 0
    this.musicGain.connect(this.master)

    // Algoritmik stereo konvolüsyon yankısı (sıcak akustik salon / İstanbul akşamı yankısı)
    this.reverbNode = this.ctx.createConvolver()
    this.reverbNode.buffer = this.createImpulseResponse(2.3, 2.8)
    this.reverbSend = this.ctx.createGain()
    this.reverbSend.gain.value = 0.36
    const reverbTone = this.ctx.createBiquadFilter()
    reverbTone.type = 'lowpass'
    reverbTone.frequency.value = 3200
    this.musicGain.connect(this.reverbSend)
    this.reverbSend.connect(this.reverbNode)
    this.reverbNode.connect(reverbTone)
    reverbTone.connect(this.master)

    this.noiseBuf = this.createPinkNoiseBuffer(4)
    this.whiteBuf = this.createWhiteNoiseBuffer(3)

    this.rainGain = this.ctx.createGain()
    this.rainGain.gain.value = 0
    this.rainGain.connect(this.ambient)

    this.patterGain = this.ctx.createGain()
    this.patterGain.gain.value = 0
    this.patterGain.connect(this.ambient)

    this.windGain = this.ctx.createGain()
    this.windGain.gain.value = 0
    this.windGain.connect(this.ambient)

    this.startAmbienceBeds()
    this.startMusic()
    return true
  }

  private createImpulseResponse(seconds: number, decay: number): AudioBuffer {
    const ctx = this.ctx as Ctx
    const len = Math.floor(ctx.sampleRate * seconds)
    const buf = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch)
      let lp = 0
      for (let i = 0; i < len; i++) {
        const t = i / len
        const env = Math.pow(1 - t, decay)
        const white = Math.random() * 2 - 1
        lp = lp * 0.62 + white * 0.38
        // İlk 40ms içinde erken yansıma sıcaklığı
        const early = i < ctx.sampleRate * 0.04 ? (i % 347 === 0 ? 0.55 : 0) : 0
        data[i] = (lp * 0.72 + early) * env
      }
    }
    return buf
  }

  private createPinkNoiseBuffer(seconds = 4): AudioBuffer {
    const ctx = this.ctx as Ctx
    const len = Math.floor(ctx.sampleRate * seconds)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99886 * b0 + white * 0.0555179
      b1 = 0.99332 * b1 + white * 0.0750759
      b2 = 0.96900 * b2 + white * 0.1538520
      b3 = 0.86650 * b3 + white * 0.3104856
      b4 = 0.55000 * b4 + white * 0.5329522
      b5 = -0.7616 * b5 - white * 0.0168980
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09
      b6 = white * 0.115926
    }
    return buf
  }

  private createWhiteNoiseBuffer(seconds = 3): AudioBuffer {
    const ctx = this.ctx as Ctx
    const len = Math.floor(ctx.sampleRate * seconds)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    return buf
  }

  private startAmbienceBeds() {
    const ctx = this.ctx as Ctx
    // 1. Genel yağmur uğultusu (pembe gürültü + sıcak alçak geçiren)
    const rain = ctx.createBufferSource()
    rain.buffer = this.noiseBuf!
    rain.loop = true
    const rf = ctx.createBiquadFilter()
    rf.type = 'lowpass'
    rf.frequency.value = 1800
    rain.connect(rf).connect(this.rainGain!)
    rain.start()
    this.rainSource = rain
    this.rainFilter = rf

    // 2. Yakın damla / şemsiye-tente çıtırtı katmanı
    const patter = ctx.createBufferSource()
    patter.buffer = this.whiteBuf!
    patter.loop = true
    const pf = ctx.createBiquadFilter()
    pf.type = 'bandpass'
    pf.frequency.value = 3400
    pf.Q.value = 0.85
    patter.connect(pf).connect(this.patterGain!)
    patter.start(0, 0.7)
    this.patterSource = patter

    // 3. Kıyı & sokak rüzgârı katmanı
    const wind = ctx.createBufferSource()
    wind.buffer = this.noiseBuf!
    wind.loop = true
    const wf = ctx.createBiquadFilter()
    wf.type = 'bandpass'
    wf.frequency.value = 340
    wf.Q.value = 2.4
    wind.connect(wf).connect(this.windGain!)
    wind.start(0, 1.4)
    this.windSource = wind
  }

  setRain(level: number) {
    if (!this.ctx || !this.rainGain || !this.patterGain) return
    const clamped = this.muted ? 0 : Math.max(0, Math.min(1, level))
    this.rainGain.gain.setTargetAtTime(clamped * 0.22, this.ctx.currentTime, 0.65)
    this.patterGain.gain.setTargetAtTime(clamped * 0.048, this.ctx.currentTime, 0.65)
  }

  /** Gerçek dünya çevre olaylarını (vapur, martı, varil ateşi, rüzgâr, gök gürültüsü) günceller. */
  updateAmbience(dt: number, state: AmbienceState) {
    this.tier = state.tier
    this.wetFootsteps = state.wet
    const ctx = this.ctx
    if (!ctx || this.muted || this.hidden || !this.windGain || !this.rainFilter) return
    const now = ctx.currentTime
    this.ambienceClock += dt

    // Bina içi ve saçak altı gerçekçi akustik yalıtımı (yalnız değişince veya 5 Hz'de WebAudio güncelle!)
    const cutoff = state.indoors ? 460 : state.sheltered ? 1050 : 1950
    if (cutoff !== this.lastCutoff) {
      this.lastCutoff = cutoff
      this.rainFilter.frequency.setTargetAtTime(cutoff, now, 0.25)
    }
    this.windModTimer -= dt
    if (this.windModTimer <= 0) {
      this.windModTimer = 0.22
      const shelterWind = state.sheltered ? 0.55 : 1
      const windTarget = state.menu ? 0.04 : (state.indoors ? 0.015 : (state.exposed ? 0.11 : 0.055) * shelterWind * Math.min(2, state.wind * 0.7))
      this.windGain.gain.setTargetAtTime(windTarget * (0.8 + 0.25 * Math.sin(this.ambienceClock * 0.35)), now, 0.4)
    }

    if (state.indoors) return

    // İskele / kıyı semtinde uzak vapur düdüğü ve martılar
    if (state.exposed && !state.menu) {
      this.ferryTimer -= dt
      if (this.ferryTimer <= 0) {
        this.ferryTimer = 26 + Math.random() * 24
        this.playFerryHorn(0.55)
      }
      if (state.weather === 0) {
        this.gullTimer -= dt
        if (this.gullTimer <= 0) {
          this.gullTimer = 9 + Math.random() * 14
          this.playSeagull()
        }
      }
    }

    // Varil ateşi yakınında sıcak odun çıtırtısı
    if (state.nearFire && !state.menu) {
      this.fireTimer -= dt
      if (this.fireTimer <= 0) {
        this.fireTimer = 0.09 + Math.random() * 0.28
        this.playFireCrackle()
      }
    }

    // Sağanak yağmur / fırtınada ara sıra derin gök gürültüsü
    if (state.weather === 1 && !state.menu) {
      this.thunderTimer -= dt
      if (this.thunderTimer <= 0) {
        this.thunderTimer = 28 + Math.random() * 34
        this.playThunder()
      }
    }
  }

  private playFerryHorn(scale = 1) {
    const ctx = this.ctx
    if (!ctx || !this.ambient || this.muted) return
    const t0 = ctx.currentTime
    // İki sesli derin İstanbul vapuru düdüğü (Re + La beşte) + yankı
    for (const [freq, gainVal] of [[138.6, 0.055], [207.7, 0.036], [277.2, 0.018]] as const) {
      const osc = ctx.createOscillator()
      const filt = ctx.createBiquadFilter()
      const amp = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(freq * 0.985, t0)
      osc.frequency.linearRampToValueAtTime(freq, t0 + 0.18)
      osc.frequency.setValueAtTime(freq, t0 + 1.55)
      osc.frequency.linearRampToValueAtTime(freq * 0.97, t0 + 2.2)
      filt.type = 'lowpass'
      filt.frequency.value = 540
      amp.gain.setValueAtTime(0, t0)
      amp.gain.linearRampToValueAtTime(gainVal * scale, t0 + 0.22)
      amp.gain.setTargetAtTime(0.0001, t0 + 1.65, 0.28)
      osc.connect(filt).connect(amp)
      amp.connect(this.ambient)
      if (this.reverbNode) amp.connect(this.reverbNode)
      osc.start(t0)
      osc.stop(t0 + 2.7)
    }
  }

  private playSeagull() {
    const ctx = this.ctx
    if (!ctx || !this.ambient || this.muted) return
    const t0 = ctx.currentTime
    const pan = ctx.createStereoPanner()
    pan.pan.value = -0.8 + Math.random() * 1.4
    pan.connect(this.ambient)
    const calls = 1 + Math.floor(Math.random() * 2)
    for (let i = 0; i < calls; i++) {
      const start = t0 + i * 0.42
      const osc = ctx.createOscillator()
      const filt = ctx.createBiquadFilter()
      const amp = ctx.createGain()
      osc.type = 'triangle'
      const base = 1350 + Math.random() * 320
      osc.frequency.setValueAtTime(base * 0.86, start)
      osc.frequency.exponentialRampToValueAtTime(base * 1.18, start + 0.09)
      osc.frequency.exponentialRampToValueAtTime(base * 0.72, start + 0.32)
      filt.type = 'bandpass'
      filt.frequency.value = base
      filt.Q.value = 3.2
      amp.gain.setValueAtTime(0, start)
      amp.gain.linearRampToValueAtTime(0.022, start + 0.05)
      amp.gain.exponentialRampToValueAtTime(0.0001, start + 0.34)
      osc.connect(filt).connect(amp).connect(pan)
      if (this.reverbNode) amp.connect(this.reverbNode)
      osc.start(start)
      osc.stop(start + 0.36)
    }
  }

  private playFireCrackle() {
    const ctx = this.ctx
    if (!ctx || !this.ambient || !this.whiteBuf || this.muted) return
    const t0 = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.whiteBuf
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 1800 + Math.random() * 2600
    f.Q.value = 4
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0.055 * (0.4 + Math.random() * 0.6), t0)
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.032)
    src.connect(f).connect(amp).connect(this.ambient)
    src.start(t0, Math.random() * 2, 0.038)
  }

  private playThunder() {
    const ctx = this.ctx
    if (!ctx || !this.ambient || !this.noiseBuf || this.muted) return
    const t0 = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuf
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.setValueAtTime(190, t0)
    f.frequency.exponentialRampToValueAtTime(62, t0 + 2.8)
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0, t0)
    amp.gain.linearRampToValueAtTime(0.24, t0 + 0.14)
    amp.gain.exponentialRampToValueAtTime(0.0005, t0 + 3.2)
    src.connect(f).connect(amp).connect(this.ambient)
    src.start(t0, 0, 3.3)
  }

  /**
   * Çoklu akustik enstrüman sentezleyici:
   * - 'piano': Keçeli piyano (harmonik sönüm + çekiç tınısı + alçak geçiren zarf)
   * - 'oud': Sıcak İstanbul udu / akustik gitar (keskin mızrap + ahşap gövde rezonansı)
   * - 'pad': Stereo detuned sıcak yaylı akor pedi
   * - 'ney': Nefesli, yumuşak İstanbul ney ezgisi
   */
  private note(midi: number, when: number, seconds: number, volume: number, soft = false, voice: VoiceKind = 'piano') {
    const ctx = this.ctx
    const out = this.musicGain
    if (!ctx || !out || midi <= 0) return
    const pitch = 440 * 2 ** ((midi - 69) / 12)

    if (voice === 'pad') {
      const filt = ctx.createBiquadFilter()
      filt.type = 'lowpass'
      filt.frequency.setValueAtTime(420, when)
      filt.frequency.linearRampToValueAtTime(980, when + seconds * 0.45)
      filt.frequency.linearRampToValueAtTime(380, when + seconds)
      const amp = ctx.createGain()
      amp.gain.setValueAtTime(0, when)
      amp.gain.linearRampToValueAtTime(volume * 0.72, when + seconds * 0.35)
      amp.gain.exponentialRampToValueAtTime(0.0001, when + seconds + 0.25)
      filt.connect(amp).connect(out)
      for (const detune of [-5, 5]) {
        const osc = ctx.createOscillator()
        osc.type = 'sawtooth'
        osc.frequency.value = pitch
        osc.detune.value = detune
        osc.connect(filt)
        osc.start(when)
        osc.stop(when + seconds + 0.3)
      }
      return
    }

    if (voice === 'ney') {
      const osc = ctx.createOscillator()
      const vib = ctx.createOscillator()
      const vibGain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(pitch * 0.992, when)
      osc.frequency.exponentialRampToValueAtTime(pitch, when + 0.14)
      vib.frequency.value = 4.8
      vibGain.gain.value = pitch * 0.0055
      vib.connect(vibGain).connect(osc.frequency)

      const filt = ctx.createBiquadFilter()
      filt.type = 'bandpass'
      filt.frequency.value = pitch * 1.1
      filt.Q.value = 1.6
      const amp = ctx.createGain()
      amp.gain.setValueAtTime(0, when)
      amp.gain.linearRampToValueAtTime(volume * 0.9, when + 0.22)
      amp.gain.setTargetAtTime(0.0001, when + seconds * 0.72, seconds * 0.22)
      osc.connect(filt).connect(amp).connect(out)
      osc.start(when)
      vib.start(when)
      osc.stop(when + seconds + 0.35)
      vib.stop(when + seconds + 0.35)

      // Hafif nefes üfleme dokusu
      if (this.whiteBuf) {
        const breath = ctx.createBufferSource()
        breath.buffer = this.whiteBuf
        const bf = ctx.createBiquadFilter()
        bf.type = 'bandpass'
        bf.frequency.value = pitch * 2
        bf.Q.value = 6
        const ba = ctx.createGain()
        ba.gain.setValueAtTime(0, when)
        ba.gain.linearRampToValueAtTime(volume * 0.14, when + 0.18)
        ba.gain.exponentialRampToValueAtTime(0.0001, when + seconds * 0.9)
        breath.connect(bf).connect(ba).connect(out)
        breath.start(when, Math.random(), seconds)
      }
      return
    }

    if (voice === 'oud') {
      const filt = ctx.createBiquadFilter()
      filt.type = 'lowpass'
      filt.frequency.setValueAtTime(Math.min(4800, pitch * 7), when)
      filt.frequency.exponentialRampToValueAtTime(Math.max(420, pitch * 1.45), when + seconds * 0.55)
      const body = ctx.createBiquadFilter()
      body.type = 'peaking'
      body.frequency.value = 460
      body.gain.value = 4.5
      const amp = ctx.createGain()
      amp.gain.setValueAtTime(0, when)
      amp.gain.linearRampToValueAtTime(volume * 1.05, when + 0.006)
      amp.gain.exponentialRampToValueAtTime(0.0001, when + seconds)
      filt.connect(body).connect(amp).connect(out)
      for (const [ratio, type] of [[1, 'sawtooth'], [1.003, 'triangle']] as const) {
        const osc = ctx.createOscillator()
        osc.type = type
        osc.frequency.value = pitch * ratio
        osc.connect(filt)
        osc.start(when)
        osc.stop(when + seconds + 0.05)
      }
      return
    }

    // Varsayılan: Sıcak Keçeli Piyano (Felt Piano)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    const bright = soft ? pitch * 2.2 : pitch * 4.4
    lp.frequency.setValueAtTime(Math.min(5200, bright), when)
    lp.frequency.exponentialRampToValueAtTime(Math.max(300, pitch * 1.3), when + seconds * 0.72)

    const env = ctx.createGain()
    const attack = soft ? 0.055 : 0.011
    env.gain.setValueAtTime(0, when)
    env.gain.linearRampToValueAtTime(volume, when + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, when + seconds)
    env.gain.linearRampToValueAtTime(0, when + seconds + 0.03)
    lp.connect(env).connect(out)

    const partials: [number, OscillatorType, number][] = [
      [1, 'triangle', 0.72],
      [2.0015, 'sine', soft ? 0.12 : 0.24],
      [3.004, 'sine', soft ? 0.03 : 0.08]
    ]
    for (const [mult, type, weight] of partials) {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = type
      osc.frequency.value = pitch * mult
      g.gain.value = weight
      osc.connect(g).connect(lp)
      osc.start(when)
      osc.stop(when + seconds + 0.05)
    }

    // Keçeli çekiç dokunuşu (çok hafif 12ms vurgu)
    if (!soft && this.whiteBuf) {
      const hammer = ctx.createBufferSource()
      hammer.buffer = this.whiteBuf
      const hf = ctx.createBiquadFilter()
      hf.type = 'bandpass'
      hf.frequency.value = 1100
      const ha = ctx.createGain()
      ha.gain.setValueAtTime(volume * 0.08, when)
      ha.gain.exponentialRampToValueAtTime(0.0001, when + 0.016)
      hammer.connect(hf).connect(ha).connect(out)
      hammer.start(when, Math.random(), 0.02)
    }
  }

  private scheduleBeat(when: number, beat: number) {
    const bar = Math.floor(this.step / 6) % score.length
    const [bass, low, mid, high, lead, answer] = score[bar]
    const night = this.soundscape === 'night', rain = this.soundscape === 'rain'
    const variation = Math.floor(this.step / (6 * score.length)) % 2
    const rich = this.tier >= 2
    const summit = this.tier >= 4

    if (beat === 0) {
      this.note(bass, when, 2.75, 0.13, true, 'piano')
      this.note(low, when + 0.028, 1.9, 0.068, false, 'piano')
      if (night || rain) this.note(mid, when + 0.05, 2.6, 0.048, true, 'pad')
      if (summit) this.note(high, when + 0.06, 2.8, 0.036, true, 'pad')
    }
    if (beat === 1 && !night) {
      this.note(variation ? high : mid, when, 1.45, 0.058, false, rich ? 'oud' : 'piano')
    }
    if (beat === 2 && lead) {
      const leadVoice: VoiceKind = rain && bar % 4 === 0 ? 'ney' : rich && bar % 2 === 1 ? 'oud' : 'piano'
      this.note(lead, when + 0.012, 2.05, night ? 0.072 : 0.095, leadVoice === 'ney', leadVoice)
    }
    if (beat === 3 && !rain) {
      this.note(high, when, 1.7, 0.05, true, summit ? 'oud' : 'piano')
    }
    if (beat === 4 && answer && !night) {
      this.note(answer, when, 1.5, 0.076, false, rich ? 'oud' : 'piano')
    }
    if (beat === 5 && bar % 2 === 0 && !night) {
      this.note(variation ? mid : low, when, 1.2, 0.04, false, 'piano')
    }
  }

  private startMusic() {
    if (this.musicTimer !== null) return
    let next = 0
    const tick = () => {
      const ctx = this.ctx
      if (!ctx) return
      if (this.music && !this.muted && !this.hidden && this.levels[3] > 0 && ctx.state === 'running') {
        if (next < ctx.currentTime + 0.008) next = ctx.currentTime + 0.035
        while (next < ctx.currentTime + 0.18) {
          this.scheduleBeat(next, this.step % 6)
          this.step++
          next += this.soundscape === 'night' ? 0.39 : this.soundscape === 'rain' ? 0.35 : 0.31
        }
      }
      this.musicTimer = window.setTimeout(tick, 75)
    }
    tick()
  }

  setMusic(on: boolean) {
    this.music = on
    if (!this.ctx || !this.musicGain) return
    const level = on && !this.muted ? this.levels[3] * (this.conversation ? 0.3 : 1) : 0
    this.musicGain.gain.setTargetAtTime(level, this.ctx.currentTime, on ? 0.16 : 0.04)
  }

  setMuted(m: boolean) {
    this.muted = m
    if (!this.ctx || !this.master) return
    const gain = this.master.gain
    gain.cancelScheduledValues(this.ctx.currentTime)
    if (m) gain.setValueAtTime(0, this.ctx.currentTime)
    else {
      if (!this.hidden && this.ctx.state === 'suspended') this.setHidden(false)
      gain.setTargetAtTime(0.92, this.ctx.currentTime, 0.035)
    }
  }

  private motors: ReturnType<ProceduralAudio['createMotor']>[] = []
  private createMotor(ctx: AudioContext) {
    const pan = ctx.createStereoPanner()
    const filter = ctx.createBiquadFilter()
    const volume = ctx.createGain()
    volume.gain.value = 0
    filter.connect(volume).connect(pan).connect(this.ambient!)

    const idle = ctx.createOscillator(), motor = ctx.createOscillator(), sub = ctx.createOscillator()
    idle.type = 'sawtooth'
    motor.type = 'triangle'
    sub.type = 'sine'
    const engineLow = ctx.createBiquadFilter()
    engineLow.type = 'lowpass'
    engineLow.frequency.value = 280
    const load = ctx.createGain()
    idle.connect(engineLow).connect(filter)
    sub.connect(filter)
    motor.connect(load).connect(engineLow)

    const road = ctx.createBufferSource(), tires = ctx.createGain(), spray = ctx.createGain()
    const hiss = ctx.createBiquadFilter()
    hiss.type = 'highpass'
    hiss.frequency.value = 1250
    road.buffer = this.noiseBuf!
    road.loop = true
    road.connect(tires).connect(filter)
    road.connect(hiss).connect(spray).connect(filter)
    idle.start()
    motor.start()
    sub.start()
    road.start(0, Math.random() * 2)
    return { pan, filter, volume, idle, motor, sub, load, tires, spray, road, silent: true }
  }

  private static readonly BASE_PITCH: Record<string, number> = { car: 56, taxi: 64, van: 46, minibus: 42, bus: 34 }

  updateTraffic(traffic: Traffic, x: number, speed: number, active: boolean, indoors: boolean) {
    const ctx = this.ctx
    if (!ctx || !this.noiseBuf) return
    const now = ctx.currentTime
    const live = active && !this.muted
    // 60 Hz AudioParam selini önle: ~15 Hz güncelleme (0.05s setTargetAtTime yumuşatmasıyla tamamen akıcı!)
    if (live === this.lastTrafficActive && now - this.lastTrafficAt < 0.065) return
    this.lastTrafficAt = now
    this.lastTrafficActive = live
    const cars = traffic.cars
    for (let i = 0; i < cars.length; i++) {
      const v = cars[i]
      const distance = v.x - x
      const audible = live && v.active && Math.abs(distance) < 34
      let m = this.motors[i]
      if (!audible) {
        if (m && !m.silent) {
          m.volume.gain.setTargetAtTime(0, now, 0.05)
          m.silent = true
        }
        continue
      }
      if (!m) m = this.motors[i] = this.createMotor(ctx)
      m.silent = false
      m.volume.gain.setTargetAtTime(0.026 / (1 + (distance / 6.5) ** 2), now, 0.05)
      const relative = (v.direction * v.velocity - speed) * Math.tanh(distance / 3)
      const pitch = 343 / (343 + relative)
      const base = ProceduralAudio.BASE_PITCH[v.type] ?? 56
      m.pan.pan.setTargetAtTime(Math.tanh(distance / 7.5), now, 0.05)
      m.filter.frequency.setTargetAtTime(indoors ? 260 : 2200, now, 0.05)
      m.idle.frequency.setTargetAtTime(base * pitch, now, 0.05)
      m.sub.frequency.setTargetAtTime(base * 0.5 * pitch, now, 0.05)
      m.motor.frequency.setTargetAtTime((base * 1.65 + v.velocity * 4.8) * pitch, now, 0.05)
      m.load.gain.setTargetAtTime(0.18 + v.load * 0.72 + v.velocity * 0.024, now, 0.05)
      m.tires.gain.setTargetAtTime(v.velocity * 0.14, now, 0.05)
      m.spray.gain.setTargetAtTime(v.velocity * traffic.wetness * 0.78, now, 0.05)
    }
  }

  play(name: string) {
    if (!this.ctx || this.muted) return
    const volume = this.levels[name === 'voice' ? 1 : 2]
    if (!volume) return
    const ctx = this.ctx
    const t0 = ctx.currentTime

    if (name === 'ferry') {
      this.playFerryHorn(volume)
      return
    }
    if (name === 'step') {
      // Gerçekçi taş/ıslak kaldırım ayak sesi (gürültü darbesi + su sıçraması)
      if (!this.whiteBuf) return
      const src = ctx.createBufferSource()
      src.buffer = this.whiteBuf
      const f = ctx.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.value = this.wetFootsteps ? 1350 + Math.random() * 450 : 620 + Math.random() * 240
      f.Q.value = this.wetFootsteps ? 1.1 : 2.2
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.001, t0)
      g.gain.linearRampToValueAtTime((this.wetFootsteps ? 0.085 : 0.058) * volume, t0 + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (this.wetFootsteps ? 0.095 : 0.062))
      src.connect(f).connect(g).connect(this.master!)
      src.start(t0, Math.random() * 2, 0.11)
      return
    }
    if (name === 'coin' || name === 'coinBig') {
      // Gerçek metalik madeni para / kasa şıngırtısı
      const seq = name === 'coinBig'
        ? ([[2217, 0, 0.22, 0.12], [2794, 0.045, 0.24, 0.11], [3322, 0.09, 0.28, 0.10], [4435, 0.135, 0.22, 0.07]] as const)
        : ([[2480, 0, 0.16, 0.11], [3720, 0.035, 0.2, 0.09], [5160, 0.055, 0.14, 0.05]] as const)
      for (const [freq, delay, dur, amp] of seq) {
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, t0 + delay)
        g.gain.setValueAtTime(0, t0 + delay)
        g.gain.linearRampToValueAtTime(amp * volume, t0 + delay + 0.004)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + dur)
        osc.connect(g).connect(this.master!)
        osc.start(t0 + delay)
        osc.stop(t0 + delay + dur + 0.02)
      }
      return
    }
    if (name === 'guitar') {
      // 4 akorluk dönen İstanbul / Nihavend akustik gitar yürüyüşü
      const chords = [[50, 57, 62, 65], [48, 55, 60, 63], [46, 53, 58, 62], [45, 52, 57, 61]]
      const chord = chords[(this.guitarStep = (this.guitarStep + 1) % chords.length)]
      for (const [i, midi] of chord.entries()) {
        this.note(midi, t0 + i * 0.035, 1.18, 0.11 * volume, false, 'oud')
      }
      return
    }
    if (name === 'bite') {
      // Olta şamandıra şıpırtısı + küçük zil uyarısı
      for (const [freq, delay, dur] of [[1560, 0, 0.14], [2090, 0.06, 0.18]] as const) {
        const osc = ctx.createOscillator(), g = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, t0 + delay)
        g.gain.setValueAtTime(0, t0 + delay)
        g.gain.linearRampToValueAtTime(0.095 * volume, t0 + delay + 0.006)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + dur)
        osc.connect(g).connect(this.master!)
        osc.start(t0 + delay)
        osc.stop(t0 + delay + dur + 0.02)
      }
      return
    }
    if (name === 'fire' && this.noiseBuf) {
      // Sıcak varil alevi harlaması + odun çıtırtıları
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuf
      const f = ctx.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.setValueAtTime(520, t0)
      f.frequency.exponentialRampToValueAtTime(1100, t0 + 0.12)
      f.frequency.exponentialRampToValueAtTime(340, t0 + 0.34)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t0)
      g.gain.linearRampToValueAtTime(0.11 * volume, t0 + 0.05)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36)
      src.connect(f).connect(g).connect(this.master!)
      src.start(t0, Math.random() * 2, 0.38)
      for (let i = 0; i < 3; i++) {
        const s = t0 + 0.05 + i * 0.08
        const pop = ctx.createOscillator(), pg = ctx.createGain()
        pop.type = 'triangle'
        pop.frequency.setValueAtTime(1400 + i * 380, s)
        pop.frequency.exponentialRampToValueAtTime(420, s + 0.025)
        pg.gain.setValueAtTime(0.055 * volume, s)
        pg.gain.exponentialRampToValueAtTime(0.0001, s + 0.03)
        pop.connect(pg).connect(this.master!)
        pop.start(s); pop.stop(s + 0.04)
      }
      return
    }
    if (name === 'win') {
      // Sıcak sinematik piyano + ud yükseliş akoru
      for (const [i, midi] of [62, 66, 69, 74, 78].entries()) {
        this.note(midi, t0 + i * 0.075, 1.8, 0.1 * volume, false, i % 2 ? 'oud' : 'piano')
      }
      return
    }
    if (name === 'door') {
      // Yumuşak ahşap kapı açılış tınısı
      const osc = ctx.createOscillator(), g = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(195, t0)
      osc.frequency.exponentialRampToValueAtTime(98, t0 + 0.18)
      g.gain.setValueAtTime(0, t0)
      g.gain.linearRampToValueAtTime(0.09 * volume, t0 + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2)
      osc.connect(g).connect(this.master!)
      osc.start(t0)
      osc.stop(t0 + 0.22)
      return
    }
    if (name === 'voice') {
      // Yumuşak organik konuşma vurgusu
      const freqs = [210, 255, 225]
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator(), g = ctx.createGain(), filt = ctx.createBiquadFilter()
        osc.type = 'triangle'
        osc.frequency.value = f
        filt.type = 'lowpass'
        filt.frequency.value = 680
        const s = t0 + i * 0.048
        g.gain.setValueAtTime(0, s)
        g.gain.linearRampToValueAtTime(0.045 * volume, s + 0.01)
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.07)
        osc.connect(filt).connect(g).connect(this.master!)
        osc.start(s)
        osc.stop(s + 0.08)
      })
      return
    }

    if (name === 'splash' && this.whiteBuf) {
      // Gerçekçi araç su sıçratması (filtreli beyaz gürültü dalgası)
      const src = ctx.createBufferSource()
      src.buffer = this.whiteBuf
      const f = ctx.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.setValueAtTime(1600, t0)
      f.frequency.exponentialRampToValueAtTime(340, t0 + 0.34)
      f.Q.value = 0.85
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t0)
      g.gain.linearRampToValueAtTime(0.18 * volume, t0 + 0.03)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38)
      src.connect(f).connect(g).connect(this.master!)
      src.start(t0, Math.random() * 2, 0.42)
      return
    }
    if (name === 'rummage' && this.whiteBuf) {
      // Çöp kutusu hışırtı & metal tıkırtısı
      for (let i = 0; i < 3; i++) {
        const s = t0 + i * 0.085
        const src = ctx.createBufferSource()
        src.buffer = this.whiteBuf
        const f = ctx.createBiquadFilter()
        f.type = 'bandpass'
        f.frequency.value = 950 + i * 520
        f.Q.value = 2.4
        const g = ctx.createGain()
        g.gain.setValueAtTime(0.085 * volume, s)
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.07)
        src.connect(f).connect(g).connect(this.master!)
        src.start(s, Math.random() * 2, 0.08)
      }
      return
    }
    if (name === 'whistle') {
      // Zabıta / gece bekçisi çift tonlu titrek düdük
      for (let i = 0; i < 2; i++) {
        const s = t0 + i * 0.16
        const osc = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoG = ctx.createGain(), g = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = 2780
        lfo.frequency.value = 34
        lfoG.gain.value = 110
        lfo.connect(lfoG).connect(osc.frequency)
        g.gain.setValueAtTime(0, s)
        g.gain.linearRampToValueAtTime(0.075 * volume, s + 0.015)
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.14)
        osc.connect(g).connect(this.master!)
        osc.start(s); lfo.start(s)
        osc.stop(s + 0.15); lfo.stop(s + 0.15)
      }
      return
    }
    if (name === 'stoke' && this.noiseBuf) {
      // Karton serme / alev harlama sıcak uğultusu
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuf
      const f = ctx.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.setValueAtTime(420, t0)
      f.frequency.exponentialRampToValueAtTime(1400, t0 + 0.14)
      f.frequency.exponentialRampToValueAtTime(280, t0 + 0.34)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t0)
      g.gain.linearRampToValueAtTime(0.14 * volume, t0 + 0.06)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36)
      src.connect(f).connect(g).connect(this.master!)
      src.start(t0, Math.random() * 2, 0.38)
      return
    }
    if (name === 'alert') {
      // Yankesici / hırsız gerilim uyarısı
      for (const [freq, delay] of [[310, 0], [233, 0.11]] as const) {
        const osc = ctx.createOscillator(), g = ctx.createGain()
        osc.type = 'sawtooth'
        const filt = ctx.createBiquadFilter()
        filt.type = 'lowpass'; filt.frequency.value = 720
        osc.frequency.setValueAtTime(freq, t0 + delay)
        g.gain.setValueAtTime(0, t0 + delay)
        g.gain.linearRampToValueAtTime(0.09 * volume, t0 + delay + 0.01)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + 0.14)
        osc.connect(filt).connect(g).connect(this.master!)
        osc.start(t0 + delay)
        osc.stop(t0 + delay + 0.16)
      }
      return
    }

    if (name === 'eat' && this.whiteBuf) {
      // Sıcak yemek / su yudumu (kısa organik tıkırtı + yumuşak sıcaklık)
      for (let i = 0; i < 2; i++) {
        const s = t0 + i * 0.075
        const src = ctx.createBufferSource()
        src.buffer = this.whiteBuf
        const f = ctx.createBiquadFilter()
        f.type = 'bandpass'; f.frequency.value = 720 + i * 240; f.Q.value = 1.8
        const g = ctx.createGain()
        g.gain.setValueAtTime(0, s)
        g.gain.linearRampToValueAtTime(0.065 * volume, s + 0.012)
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.065)
        src.connect(f).connect(g).connect(this.master!)
        src.start(s, Math.random() * 1.5, 0.08)
      }
      return
    }
    if (name === 'repair') {
      // Alet / yama tamir metalik çift tıklama
      for (const [freq, delay] of [[1120, 0], [1680, 0.065]] as const) {
        const osc = ctx.createOscillator(), g = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(freq, t0 + delay)
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t0 + delay + 0.07)
        g.gain.setValueAtTime(0, t0 + delay)
        g.gain.linearRampToValueAtTime(0.085 * volume, t0 + delay + 0.006)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + 0.08)
        osc.connect(g).connect(this.master!)
        osc.start(t0 + delay)
        osc.stop(t0 + delay + 0.09)
      }
      return
    }
    if (name === 'sleep') {
      // Huzurlu akşam kapanış piyano aralığı
      for (const [i, midi] of [57, 62, 65].entries()) {
        this.note(midi, t0 + i * 0.09, 1.4, 0.075 * volume, false, 'piano')
      }
      return
    }
    if (name === 'mail') {
      // Mahalle postası sıcak zil tınısı
      for (const [i, midi] of [69, 74].entries()) {
        this.note(midi, t0 + i * 0.065, 0.65, 0.08 * volume, false, 'piano')
      }
      return
    }

    // Temiz UI tıklama, uyarı, hata, kayıp efektleri
    const fallback: Record<string, [number, number, number, OscillatorType][]> = {
      tap: [[520, 360, 0.07, 'sine']],
      miss: [[175, 110, 0.15, 'sawtooth']],
      warn: [[587, 659, 0.22, 'triangle']],
      lose: [[330, 220, 0.55, 'sine'], [220, 146, 0.75, 'sine']],
      fire: [[95, 78, 0.25, 'triangle']]
    }
    const seq = fallback[name]
    if (!seq) return
    seq.forEach(([f0, f1, dur, type], i) => {
      const osc = ctx.createOscillator(), g = ctx.createGain()
      osc.type = type
      const s = t0 + i * 0.06
      osc.frequency.setValueAtTime(f0, s)
      osc.frequency.exponentialRampToValueAtTime(f1, s + dur)
      g.gain.setValueAtTime(0, s)
      g.gain.linearRampToValueAtTime(0.075 * volume, s + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, s + dur)
      osc.connect(g).connect(this.master!)
      osc.start(s)
      osc.stop(s + dur + 0.03)
    })
  }

  dispose() {
    if (this.musicTimer !== null) window.clearTimeout(this.musicTimer)
    this.musicTimer = null
    for (const src of [this.rainSource, this.patterSource, this.windSource]) {
      try {
        src?.stop()
      } catch {
        /* zaten durmuş */
      }
    }
    for (const m of this.motors) {
      if (!m) continue
      m.idle.stop()
      m.motor.stop()
      m.sub.stop()
      m.road.stop()
    }
    this.motors = []
    void this.ctx?.close()
    this.ctx = null
  }
}
