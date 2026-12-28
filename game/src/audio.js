// Synthesized rink sounds: granite clack, brush swish, score chime.
// No audio files, nothing to load.

export class RinkAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.sweepGain = null;
  }

  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.sweepGain) this.sweepGain.gain.value = 0;
    return this.muted;
  }

  clack(force) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(190 + Math.min(320, force * 1.4), t);
    osc.frequency.exponentialRampToValueAtTime(82, t + 0.09);
    gain.gain.setValueAtTime(Math.min(0.5, 0.08 + force / 420), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  setSweeping(on) {
    if (!this.ctx || this.muted) return;
    if (on && !this.sweepGain) {
      const len = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 2600;
      this.sweepGain = this.ctx.createGain();
      this.sweepGain.gain.value = 0.045;
      src.connect(filter).connect(this.sweepGain).connect(this.ctx.destination);
      src.start();
      this.sweepSource = src;
    } else if (!on && this.sweepGain) {
      this.sweepGain.gain.value = 0;
      const src = this.sweepSource;
      setTimeout(() => { try { src.stop(); } catch (e) { /* already stopped */ } }, 60);
      this.sweepGain = null;
      this.sweepSource = null;
    }
  }

  chime(good) {
    if (!this.ctx || this.muted) return;
    const notes = good ? [523, 659, 784] : [392, 330, 262];
    notes.forEach((freq, i) => {
      const t = this.ctx.currentTime + i * 0.13;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }
}
