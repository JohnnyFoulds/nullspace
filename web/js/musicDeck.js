// NULLSPACE // Adaptive soundtrack deck.
// Streams optional score files listed in ./audio/tracks.json (nothing is fetched until the synth is switched on),
// crossfades between moods (academy / hunt / lattice / duel / finale) and ducks the procedural drone + arp underneath.
// A mood may list several tracks: they rotate as a playlist (random start, no immediate repeats) so long sessions
// don't loop one piece forever. If tracks.json is missing, the game silently keeps the 0 KB procedural synth.

const FADE_S = 2.4;
const FALLBACK = { duel: 'hunt', finale: 'lattice', lattice: 'hunt', academy: 'hunt' };

export class MusicDeck {
  constructor(audio) {
    this.audio = audio;
    this.tracks = null;          // { mood: [url, url, ...] }
    this.titles = {};            // url -> display title
    this.loading = null;
    this.context = 'hunt';
    this.enabled = false;
    this.volume = 0.6;
    this.players = new Map();    // url -> { el, gain, url }
    this.current = null;         // url currently audible
    this.cursor = {};            // mood -> index of the last track played
    this.onChange = null;
  }

  async manifest() {
    if (this.tracks !== null) return this.tracks;
    if (!this.loading) {
      this.loading = fetch('./audio/tracks.json', { cache: 'no-cache' })
        .then(r => (r.ok ? r.json() : null))
        .then(j => {
          const raw = j && j.tracks ? j.tracks : {};
          this.tracks = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v : [v]]));
          this.titles = (j && j.titles) || {};
          return this.tracks;
        })
        .catch(() => (this.tracks = {}));
    }
    return this.loading;
  }

  currentTitle() {
    if (!this.current) return '';
    return this.titles[this.current] || this.current.split('/').pop().replace(/\.[^.]+$/, '');
  }

  notify() {
    this.onChange?.({
      playing: Boolean(this.enabled && this.current),
      mood: this.context,
      title: this.currentTitle(),
      canSkip: Boolean(this.enabled && this.moodList(this.context).length > 1)
    });
  }

  skip() {
    if (!this.enabled || !this.available) return;
    const url = this.nextUrl(this.context);
    if (!url || url === this.current) return;
    const p = this.players.get(url);
    if (p) p.el.currentTime = 0;
    this.crossfadeTo(url, true);
  }

  get available() {
    return Boolean(this.tracks && Object.keys(this.tracks).length);
  }

  moodList(mood) {
    let m = mood;
    for (let i = 0; i < 4 && !(this.tracks?.[m]?.length); i++) m = FALLBACK[m] || 'hunt';
    return this.tracks?.[m] || [];
  }

  nextUrl(mood) {
    const list = this.moodList(mood);
    if (!list.length) return null;
    if (list.length === 1) return list[0];
    const last = this.cursor[mood];
    let idx = last === undefined ? Math.floor(Math.random() * list.length) : (last + 1) % list.length;
    if (list[idx] === this.current) idx = (idx + 1) % list.length;
    this.cursor[mood] = idx;
    return list[idx];
  }

  player(url) {
    if (this.players.has(url)) return this.players.get(url);
    if (!url || !this.audio.ctx) return null;
    const el = new Audio();
    el.src = url;
    el.preload = 'none';
    el.crossOrigin = 'anonymous';
    const src = this.audio.ctx.createMediaElementSource(el);
    const gain = this.audio.ctx.createGain();
    gain.gain.value = 0.0001;
    src.connect(gain);
    gain.connect(this.audio.master);
    const p = { el, gain, url };
    // Single-track moods loop; multi-track moods advance to the next piece when one finishes.
    el.addEventListener('ended', () => {
      if (!this.enabled || this.current !== url) return;
      const next = this.nextUrl(this.context);
      if (next === url) { el.currentTime = 0; el.play().catch(() => {}); }
      else this.crossfadeTo(next);
    });
    this.players.set(url, p);
    return p;
  }

  async setEnabled(on) {
    this.enabled = on;
    await this.manifest();
    if (!this.available) return;
    if (on) this.crossfadeTo(this.nextUrl(this.context), true);
    else this.stopAll();
    this.applyDuck();
    this.notify();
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
    const sameList = this.available && this.moodList(name) === this.moodList(this.context);
    this.context = name;
    if (this.enabled && this.available && !sameList) this.crossfadeTo(this.nextUrl(name));
  }

  crossfadeTo(url, force = false) {
    if (!url) return;
    if (!force && this.current === url) return;
    const ctx = this.audio.ctx;
    if (!ctx) return;
    const next = this.player(url);
    if (!next) return;
    const now = ctx.currentTime;
    if (this.current && this.current !== url) {
      const prevUrl = this.current;
      const prev = this.players.get(prevUrl);
      if (prev) {
        prev.gain.gain.cancelScheduledValues(now);
        prev.gain.gain.setValueAtTime(Math.max(0.0001, prev.gain.gain.value), now);
        prev.gain.gain.exponentialRampToValueAtTime(0.0001, now + FADE_S);
        setTimeout(() => { if (this.current !== prevUrl) prev.el.pause(); }, FADE_S * 1000 + 100);
      }
    }
    this.current = url;
    next.el.loop = this.moodList(this.context).length <= 1;
    if (next.el.ended) next.el.currentTime = 0;
    next.el.play().catch(() => {});
    next.gain.gain.cancelScheduledValues(now);
    next.gain.gain.setValueAtTime(Math.max(0.0001, next.gain.gain.value), now);
    next.gain.gain.exponentialRampToValueAtTime(this.target(), now + FADE_S);
    this.notify();
  }

  stopAll() {
    const ctx = this.audio.ctx;
    this.current = null;
    for (const [url, p] of this.players.entries()) {
      if (ctx) p.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
      setTimeout(() => { if (!this.enabled || this.current !== url) p.el.pause(); }, 900);
    }
    this.notify();
  }

  // Score playing => pull the procedural drone/arp back so the two don't fight; SFX stay untouched.
  applyDuck() {
    const playing = this.enabled && this.available && this.volume > 0.02;
    this.audio.setDuck?.(playing ? 0.25 : 1);
  }
}
