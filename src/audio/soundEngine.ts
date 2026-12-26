class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;
  private beatTimer = 0;
  private beatStep = 0;

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 0.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  tickMusic(dt: number, intensity: number) {
    const ctx = this.ready();
    if (!ctx || intensity <= 0) return;
    const bpm = intensity >= 2 ? 136 : 118;
    const stepDur = 60 / bpm / 2;
    this.beatTimer += dt;
    if (this.beatTimer < stepDur) return;
    this.beatTimer -= stepDur;

    const now = ctx.currentTime;
    const s = this.beatStep % 8;
    this.beatStep++;

    // Subtle taiko pulse
    if (s === 0 || s === 3 || s === 6 || (intensity >= 2 && s === 4)) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = s === 0 ? 78 : s === 4 ? 92 : 68;
      osc.frequency.setValueAtTime(baseFreq * 1.6, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.14);
      gain.gain.setValueAtTime(s === 0 ? 0.065 : 0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    // Subtle pentatonic shamisen pluck
    const notes = intensity >= 2 ? [220, 261.6, 293.7, 329.6, 392, 440] : [196, 220, 261.6, 293.7, 329.6];
    if (s === 0 || s === 2 || s === 5 || (intensity >= 2 && s === 7)) {
      const freq = notes[(this.beatStep + s) % notes.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.12);
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.018, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }
  }

  playSlash(heavy = false) {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = heavy ? 1.8 : 2.5;
    filter.frequency.setValueAtTime(heavy ? 1200 : 2100, now);
    filter.frequency.exponentialRampToValueAtTime(heavy ? 220 : 420, now + (heavy ? 0.18 : 0.11));
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.18 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.2 : 0.12));
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.22);
  }

  playHit(crit = false) {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = crit ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(crit ? 420 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(crit ? 70 : 52, now + (crit ? 0.14 : 0.08));
    gain.gain.setValueAtTime(crit ? 0.18 : 0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (crit ? 0.15 : 0.09));
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
    if (crit) {
      const ping = ctx.createOscillator();
      const pg = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(980, now);
      ping.frequency.exponentialRampToValueAtTime(1650, now + 0.08);
      pg.gain.setValueAtTime(0.09, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      ping.connect(pg).connect(ctx.destination);
      ping.start(now);
      ping.stop(now + 0.11);
    }
  }

  playKunaiThrow() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playDash(perfect = false) {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.09);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(perfect ? 0.19 : 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.12);

    if (perfect) {
      // Kawarimi crisp chime + wood pop
      [523, 784, 1046].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.03);
        g.gain.setValueAtTime(0.11, now + idx * 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.16);
        osc.connect(g).connect(ctx.destination);
        osc.start(now + idx * 0.03);
        osc.stop(now + idx * 0.03 + 0.18);
      });
    }
  }

  playElement(element: 'katon' | 'raiton' | 'futon' | 'suiton' | 'doton') {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (element === 'raiton') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(900, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.12);
      g.gain.setValueAtTime(0.075, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (element === 'katon') {
      this.playNoiseBurst(0.16, 480, 140, 0.11);
    } else if (element === 'suiton') {
      this.playNoiseBurst(0.14, 1800, 420, 0.09);
    } else if (element === 'doton') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      g.gain.setValueAtTime(0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    } else {
      this.playNoiseBurst(0.1, 2600, 900, 0.07);
    }
  }

  private playNoiseBurst(dur: number, fStart: number, fEnd: number, vol: number) {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(fStart, now);
    filter.frequency.exponentialRampToValueAtTime(fEnd, now + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  playDeflect() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1600, now);
    osc.frequency.exponentialRampToValueAtTime(2400, now + 0.08);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playOmegaRelease() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [220, 440, 660, 880].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + i * 0.025);
      osc.frequency.exponentialRampToValueAtTime(f * 1.35, now + 0.25);
      g.gain.setValueAtTime(0.055, now + i * 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.025);
      osc.stop(now + 0.32);
    });
  }

  playBoonReveal(isDuo = false) {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = isDuo ? [293.7, 369.9, 440, 587.3, 739.9, 880] : [261.6, 329.6, 392, 523.3];
    chord.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = isDuo ? 'sawtooth' : 'triangle';
      const delay = i * (isDuo ? 0.045 : 0.05);
      osc.frequency.setValueAtTime(f, now + delay);
      g.gain.setValueAtTime(isDuo ? 0.06 : 0.075, now + delay);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.55);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = isDuo ? 2200 : 1400;
      osc.connect(filter).connect(g).connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.6);
    });
  }

  playBossRoar() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.65);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + 0.65);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    osc.connect(filter).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.75);
  }

  playPickup() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.3, 880].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.045);
      g.gain.setValueAtTime(0.08, now + i * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.14);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.15);
    });
  }

  playPlayerHurt() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playDeathDefiance() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoiseBurst(0.25, 800, 200, 0.2);
    [220, 330, 440, 659.3].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + 0.15 + i * 0.07);
      g.gain.setValueAtTime(0.11, now + 0.15 + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + 0.15 + i * 0.07);
      osc.stop(now + 0.7);
    });
  }
}

export const sound = new SoundEngine();
