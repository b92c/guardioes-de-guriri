class ChiptuneSfx {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'square', delay = 0, gainVal = 0.08) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  }

  collect() {
    this.tone(523.25, 0.08, 'square', 0);
    this.tone(659.25, 0.1, 'square', 0.07);
  }

  recycle() {
    this.tone(440, 0.08, 'triangle', 0);
    this.tone(554.37, 0.08, 'triangle', 0.08);
    this.tone(659.25, 0.14, 'triangle', 0.16);
  }

  levelUp() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone(f, 0.14, 'square', idx * 0.09, 0.09);
    });
  }

  save() {
    this.tone(587.33, 0.1, 'sine', 0, 0.1);
    this.tone(880, 0.18, 'sine', 0.1, 0.1);
  }

  warn() {
    this.tone(240, 0.12, 'sawtooth', 0, 0.06);
  }
}

export const sfx = new ChiptuneSfx();
