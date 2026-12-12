// NULLSPACE // Live Audio- & Entropy-Reactive Signal Oscilloscope

export class SignalOscilloscope {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.phase = 0;
    this.clarity = 0;
    this.spike = 0;
  }

  setState(clarity, spike = 0) {
    this.clarity = Math.max(0, Math.min(1, clarity));
    this.spike = Math.max(this.spike, spike);
  }

  render(audioEnergy = 0) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Subtle oscilloscope grid
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    for (let x = 0; x < w; x += 36) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    ctx.stroke();

    this.phase += 0.065 + audioEnergy * 0.08;
    this.spike *= 0.91;

    const mid = h / 2;
    const amp = h * 0.34;
    const noiseLevel = (1 - this.clarity) * 0.55;

    // Layer 1: Cyan carrier signal
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 1.6;
    ctx.shadowColor = 'rgba(0, 240, 255, 0.55)';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const t = (x / w) * Math.PI * 10 + this.phase;
      const carrier = Math.sin(t) * (0.45 + this.clarity * 0.45) + Math.sin(t * 2.7) * 0.18;
      const jitter = (Math.sin(x * 0.7 + this.phase * 4.1) * Math.cos(x * 0.23 - this.phase * 3)) * noiseLevel;
      const pulse = Math.exp(-Math.pow((x / w - 0.5) * 6, 2)) * this.spike * 0.8;
      const y = mid - (carrier + jitter + pulse) * amp * (0.78 + audioEnergy * 0.45);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Layer 2: Amber harmonic / leak trace
    ctx.strokeStyle = this.clarity >= 0.99 ? '#10B981' : '#FFB020';
    ctx.lineWidth = 1.4;
    ctx.shadowColor = this.clarity >= 0.99 ? 'rgba(16, 185, 129, 0.7)' : 'rgba(255, 176, 32, 0.65)';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const t = (x / w) * Math.PI * 6 - this.phase * 0.8;
      const envelope = Math.sin((x / w) * Math.PI);
      const signal = Math.cos(t) * envelope * (0.25 + this.clarity * 0.75 + this.spike * 0.6);
      const y = mid - signal * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.restore();
  }
}
