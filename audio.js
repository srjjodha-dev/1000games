class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('apex_muted') === 'true';
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('apex_muted', String(this.muted));
    return this.muted;
  }

  tone(freq, duration, type = 'sine', volume = 0.14, slideTo = null) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  coin(combo = 1) {
    const base = 660 + Math.min(combo, 6) * 55;
    this.tone(base, 0.08, 'triangle', 0.14);
    setTimeout(() => this.tone(base * 1.35, 0.12, 'triangle', 0.12), 50);
  }

  powerup() {
    this.tone(440, 0.1, 'sine', 0.14);
    setTimeout(() => this.tone(660, 0.1, 'sine', 0.14), 70);
    setTimeout(() => this.tone(880, 0.16, 'sine', 0.14), 140);
  }

  nitro() {
    this.tone(180, 0.35, 'sawtooth', 0.14, 620);
  }

  nearMiss() {
    this.tone(520, 0.14, 'sine', 0.11, 280);
  }

  jump() {
    this.tone(240, 0.22, 'triangle', 0.14, 580);
  }

  shieldBreak() {
    this.tone(420, 0.18, 'sawtooth', 0.16, 110);
  }

  crash() {
    this.tone(130, 0.42, 'sawtooth', 0.22, 35);
    this.tone(90, 0.35, 'square', 0.16, 28);
  }

  milestone() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.14, 'triangle', 0.12), i * 65);
    });
  }
}

window.sfx = new SoundFX();
