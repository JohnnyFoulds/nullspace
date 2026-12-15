// NULLSPACE // Adaptive soundtrack deck.
// Streams optional score files listed in ./audio/tracks.json (nothing is fetched until the synth is switched on),
// crossfades between contexts (academy / hunt / lattice) and ducks the procedural drone + arp underneath.
// If tracks.json is missing, the game silently keeps the 0 KB procedural synth.

const FADE_S = 2.4;

export class MusicDeck {
  constructor(audio) {
    this.audio = audio;
    this.tracks = null;          // { academy: url, hunt: url, lattice: url }
    this.loading = null;
    this.context = 'hunt';
    this.enabled = false;
    this.volume = 0.6;
    this.players = new Map();    // context -> { el, gain }
    this.current = null;
  }

  async manifest() {
    if (this.tracks !== null) return this.tracks;
    if (!this.loading) {
      this.loading = fetch('./audio/tracks.json', { cache: 'no-cache' })
        .then(r => (r.ok ? r.json() : null))
        .then(j => (this.tracks = j && j.tracks ? j.tracks : {}))
        .catch(() => (this.tracks = {}));
    }
    return this.loading;
  }

  get available() {
    return Boolean(this.tracks && Object.keys(this.tracks).length);
  }

  player(ctxName) {
    if (this.players.has(ctxName)) return this.players.get(ctxName);
    const url = this.tracks?.[ctxName] || this.tracks?.hunt;
    if (!url || !this.audio.ctx) return null;
    const el = new Audio();
    el.src = url;
    el.loop = true;
    el.preload = 'none';
    el.crossOrigin = 'anonymous';
    const src = this.audio.ctx.createMediaElementSource(el);
    const gain = this.audio.ctx.createGain();
    gain.gain.value = 0.0001;
    src.connect(gain);
    gain.connect(this.audio.master);
    const p = { el, gain, url };
    this.players.set(ctxName, p);
    return p;
  }

  async setEnabled(on) {
    this.enabled = on;
    await this.manifest();
    if (!this.available) return;
    if (on) this.play(this.context, true);
    else this.stopAll();
    this.applyDuck();
  }

  setVolume(v) {
    this.volume = v;
    const p = this.current && this.players.get(this.current);
    if (p && this.audio.ctx) p.gain.gain.setTargetAtTime(this.target(), this.audio.ctx.currentTime, 0.2);
    this.applyDuck();
  }

  target() {
    return Math.max(0.0001, this.volume * 0.85);
  }

  setContext(name) {
    if (name === this.context) return;
    this.context = name;
    if (this.enabled && this.available) this.play(name);
  }

  play(name, force = false) {
    const key = this.tracks?.[name] ? name : 'hunt';
    if (!force && this.current === key) return;
    const ctx = this.audio.ctx;
    if (!ctx) return;
    const next = this.player(key);
    if (!next) return;
    const now = ctx.currentTime;
    if (this.current && this.current !== key) {
      const prevKey = this.current;
      const prev = this.players.get(prevKey);
      if (prev) {
        prev.gain.gain.cancelScheduledValues(now);
        prev.gain.gain.setValueAtTime(Math.max(0.0001, prev.gain.gain.value), now);
        prev.gain.gain.exponentialRampToValueAtTime(0.0001, now + FADE_S);
        setTimeout(() => { if (this.current !== prevKey) prev.el.pause(); }, FADE_S * 1000 + 100);
      }
    }
    this.current = key;
    next.el.play().catch(() => {});
    next.gain.gain.cancelScheduledValues(now);
    next.gain.gain.setValueAtTime(Math.max(0.0001, next.gain.gain.value), now);
    next.gain.gain.exponentialRampToValueAtTime(this.target(), now + FADE_S);
  }

  stopAll() {
    const ctx = this.audio.ctx;
    this.current = null;
    for (const [k, p] of this.players.entries()) {
      if (ctx) p.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
      setTimeout(() => { if (!this.enabled || this.current !== k) p.el.pause(); }, 900);
    }
  }

  // Score playing => pull the procedural drone/arp back so the two don't fight; SFX stay untouched.
  applyDuck() {
    const playing = this.enabled && this.available && this.volume > 0.02;
    this.audio.setDuck?.(playing ? 0.25 : 1);
  }
}
