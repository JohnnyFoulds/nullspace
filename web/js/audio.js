// NULLSPACE // Procedural Dark Cyberpunk Web Audio Engine (0 KB assets)
// 4-bus architecture inspired by Blackwire: Sub Drone + Adaptive Arp + Rain Floor + Tactile SFX

export class CyberAudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.clarity = 0; // 0..1 — opens filter & brightens arpeggio as entropy collapses
    this.master = null;
    this.droneFilter = null;
    this.droneGain = null;
    this.rainGain = null;
    this.arpTimer = null;
    this.arpStep = 0;
    this.analyser = null;
    this.freqData = null;
    this.mix = { drone: 0.65, arp: 0.7, rain: 0.45, sfx: 0.85 };
    this.duck = 1; // < 1 while the streamed score is playing

    // Dark D-minor / Phrygian cyberpunk arpeggio frequencies
    this.scaleLow = [146.83, 174.61, 220.0, 233.08, 293.66, 220.0, 174.61, 164.81];
    this.scaleHigh = [293.66, 349.23, 440.0, 523.25, 587.33, 440.0, 349.23, 329.63];
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();

    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

    this.master.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    // Bus 1: Deep Analog Obsidian Sub-Drone (D1 + A1 detuned saws through resonant LPF)
    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.value = 170;
    this.droneFilter.Q.value = 3.2;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.22;

    const oscA = this.ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.value = 36.71; // D1

    const oscB = this.ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 73.42; // D2

    const oscC = this.ctx.createOscillator();
    oscC.type = 'sawtooth';
    oscC.frequency.value = 110.2; // slightly detuned A2

    oscA.connect(this.droneFilter);
    oscB.connect(this.droneFilter);
    oscC.connect(this.droneFilter);
    this.droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.master);

    oscA.start();
    oscB.start();
    oscC.start();

    // Bus 2: Subtle Cyberpunk Rain / Air Floor (filtered noise)
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.45;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;

    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1150;
    rainFilter.Q.value = 0.7;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.035;

    noise.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.master);
    noise.start();
  }

  toggle() {
    this.init();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.exponentialRampToValueAtTime(this.enabled ? 0.55 : 0.0001, now + 0.35);

    if (this.enabled) {
      this.startArp();
      this.playClick(587.33, 0.12);
    } else {
      this.stopArp();
    }
    return this.enabled;
  }

  setDuck(d) {
    this.duck = d;
    this.setMix({});
  }

  setMix(partial) {
    this.mix = { ...this.mix, ...partial };
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(0.32 * this.mix.drone * this.duck, this.ctx.currentTime, 0.4);
    }
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(0.08 * this.mix.rain, this.ctx.currentTime, 0.08);
    }
  }

  setClarity(val) {
    this.clarity = Math.max(0, Math.min(1, val));
    if (!this.ctx || !this.droneFilter) return;
    const now = this.ctx.currentTime;
    // As player approaches key recovery, the filter breathes open warmly
    this.droneFilter.frequency.setTargetAtTime(160 + this.clarity * 680, now, 0.18);
  }

  startArp() {
    if (this.arpTimer) return;
    this.arpTimer = setInterval(() => {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const idx = this.arpStep % this.scaleLow.length;
      const useHigh = this.clarity > 0.55 && this.arpStep % 2 === 1;
      const freq = useHigh ? this.scaleHigh[idx] : this.scaleLow[idx];

      const osc = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = this.clarity > 0.75 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(420 + this.clarity * 1800, now);
      flt.frequency.exponentialRampToValueAtTime(220, now + 0.24);

      const amp = (0.045 + this.clarity * 0.045) * this.mix.arp * 1.3 * this.duck;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      osc.connect(flt);
      flt.connect(gain);
      gain.connect(this.master);

      osc.start(now);
      osc.stop(now + 0.3);
      this.arpStep++;
    }, 260);
  }

  stopArp() {
    if (this.arpTimer) {
      clearInterval(this.arpTimer);
      this.arpTimer = null;
    }
  }

  playClick(freq = 520, dur = 0.08) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + dur);
    g.gain.setValueAtTime(0.12 * this.mix.sfx, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  playBitFlip(bitIndex, isOn) {
    const base = isOn ? 330 : 220;
    this.playClick(base + bitIndex * 48, 0.09);
  }

  playSpark(intensity = 1) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160 + intensity * 40, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playBreachChord() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    // D-minor9 cinematic cyber-lock resolution
    const freqs = [293.66, 349.23, 440.0, 523.25, 659.25];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.1, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  }

  getEnergyLevel() {
    if (!this.enabled || !this.analyser || !this.freqData) return 0;
    this.analyser.getByteFrequencyData(this.freqData);
    let sum = 0;
    for (let i = 0; i < 24; i++) sum += this.freqData[i];
    return sum / (24 * 255);
  }
}
