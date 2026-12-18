// Procedural Web Audio SFX Synthesizer for Elemental Tactics

const SoundFX = {
  ctx: null,
  enabled: true,

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  },

  tone(freq, duration = 0.08, type = 'triangle', gainVal = 0.08, delay = 0, endFreq = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch (e) {}
  },

  select() {
    this.tone(520, 0.06, 'triangle', 0.07, 0, 680);
  },

  cancel() {
    this.tone(360, 0.07, 'sine', 0.06, 0, 220);
  },

  move() {
    this.tone(240, 0.05, 'triangle', 0.05, 0);
    this.tone(300, 0.05, 'triangle', 0.05, 0.05);
  },

  attack(isCrit = false) {
    this.tone(isCrit ? 220 : 170, 0.12, 'sawtooth', isCrit ? 0.11 : 0.08, 0, 65);
    this.tone(isCrit ? 760 : 480, 0.09, 'square', 0.06, 0.03, 180);
  },

  heal() {
    this.tone(523.25, 0.09, 'sine', 0.07, 0);
    this.tone(659.25, 0.09, 'sine', 0.07, 0.07);
    this.tone(783.99, 0.14, 'sine', 0.08, 0.14);
  },

  buff() {
    this.tone(440, 0.08, 'triangle', 0.07, 0);
    this.tone(554.37, 0.08, 'triangle', 0.07, 0.06);
    this.tone(659.25, 0.12, 'triangle', 0.08, 0.12);
  },

  burst() {
    this.tone(330, 0.09, 'square', 0.07, 0);
    this.tone(440, 0.09, 'square', 0.07, 0.06);
    this.tone(660, 0.12, 'square', 0.08, 0.12);
    this.tone(880, 0.22, 'sawtooth', 0.09, 0.18, 440);
  },

  phase(isPlayer) {
    if (isPlayer) {
      this.tone(392, 0.1, 'triangle', 0.08, 0);
      this.tone(523.25, 0.18, 'triangle', 0.09, 0.09);
    } else {
      this.tone(293.66, 0.12, 'sawtooth', 0.06, 0);
      this.tone(220, 0.2, 'sawtooth', 0.07, 0.11);
    }
  },

  victory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
      this.tone(n, idx === 3 ? 0.35 : 0.11, 'triangle', 0.09, idx * 0.1);
    });
  },

  defeat() {
    [392, 349.23, 311.13, 261.63].forEach((n, idx) => {
      this.tone(n, idx === 3 ? 0.4 : 0.14, 'sawtooth', 0.07, idx * 0.13);
    });
  }
};
