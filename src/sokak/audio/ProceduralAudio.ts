import { type WeatherCondition } from '../data/WorldData.js';

/**
 * Harici ses dosyasına ihtiyaç duymayan Web Audio API prosedürel ses motoru:
 * - Yağmur / Rüzgar filtrelenmiş gürültü katmanı
 * - Karton kutuya düşen metal bozuk para sesi
 * - Zabıta düdüğü
 * - Hipotermi (< 34.5°C) boğuk kalp atışı
 * - Araç geçişi düşük frekanslı motor uğultusu
 */
export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambientGain: GainNode | null = null;
  private weatherFilter: BiquadFilterNode | null = null;
  private heartbeatTimer = 0;

  public setHidden(hidden: boolean): void {
    if (!this.ctx) return;
    if (hidden || this.muted) void this.ctx.suspend().catch(() => {});
    else void this.ctx.resume().catch(() => {});
  }

  public unlock(): void {
    if (this.ctx) {
      if (!this.muted && this.ctx.state === 'suspended') {
        this.setHidden(document.hidden);
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.setupAmbientNoise();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.setHidden(document.hidden);
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.muted ? 0 : 0.035, this.ctx.currentTime, 0.1);
    }
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private setupAmbientNoise(): void {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Pembe gürültü (Pink noise) üretimi - rüzgar ve yağmur için doğal doku
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
      b6 = white * 0.115926;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    this.weatherFilter = this.ctx.createBiquadFilter();
    this.weatherFilter.type = 'bandpass';
    this.weatherFilter.frequency.value = 550;
    this.weatherFilter.Q.value = 0.7;

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = this.muted ? 0 : 0.03;

    noise.connect(this.weatherFilter);
    this.weatherFilter.connect(this.ambientGain);
    this.ambientGain.connect(this.ctx.destination);
    noise.start();
  }

  public updateFrame(dt: number, weather: WeatherCondition, coreTempC: number, sheltered: boolean): void {
    if (!this.ctx || this.muted) return;

    if (this.weatherFilter && this.ambientGain) {
      let targetFreq = 380;
      let targetVol = 0.022;
      if (weather === 'rain') {
        targetFreq = sheltered ? 620 : 1250;
        targetVol = sheltered ? 0.038 : 0.065;
      } else if (weather === 'snow') {
        targetFreq = 320;
        targetVol = 0.032;
      }
      this.weatherFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.25);
      this.ambientGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.25);
    }

    // Hipotermi kalp atışı uyarısı
    if (coreTempC < 34.5) {
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.heartbeatTimer = coreTempC < 32.0 ? 1.35 : 0.95; // Orta hipotermide bradikardi (yavaşlama)
        this.playHeartbeat();
      }
    }
  }

  public playCoinClink(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [2450, 3280];
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      gain.gain.setValueAtTime(0.08, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.19);
    });
  }

  public playZabitaWhistle(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2850, now);

    lfo.frequency.setValueAtTime(38, now); // Düdük bilyesi trili
    lfoGain.gain.setValueAtTime(160, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.43);
    osc.stop(now + 0.43);
  }

  public playCarPassby(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.linearRampToValueAtTime(64, now + 0.7);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 190;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.03, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.76);
  }

  private playHeartbeat(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.18].forEach((offset, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 0 ? 62 : 52, now + offset);
      gain.gain.setValueAtTime(0.12, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  }
}
