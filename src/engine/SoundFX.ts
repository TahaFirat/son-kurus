class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  muted = false;

  unlock(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctor) this.ctx = new Ctor();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private tone(freq: number, dur: number, type: OscillatorType, gainPeak = 0.14, slideTo?: number): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  playPickup(): void { this.tone(360, 0.09, 'triangle', 0.15, 580); }
  playChop(): void { this.tone(190, 0.06, 'square', 0.12, 95); }
  playServeBell(): void {
    this.tone(1046.5, 0.22, 'sine', 0.16);
    setTimeout(() => this.tone(1318.5, 0.28, 'sine', 0.14), 70);
  }
  playCoin(): void {
    this.tone(987.8, 0.11, 'triangle', 0.14);
    setTimeout(() => this.tone(1318.5, 0.18, 'triangle', 0.14), 80);
  }
  playError(): void { this.tone(150, 0.2, 'sawtooth', 0.12, 95); }
}

export const sfx = new ProceduralSoundEngine();
