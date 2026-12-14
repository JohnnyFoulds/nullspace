// NULLSPACE // Duel Mode — two operatives race to break the SAME seeded, real cipher challenge.
// Zero backend: the challenge travels as a #duel= link, results travel as NSDUEL1.* receipts.
//
// Trust model (be honest about it): the seed is public, so the receipt tag is an UNKEYED hash.
// It proves the receipt was minted together with the correct recovered key and detects any edit
// to the stats or typo in transit, but a determined cheater who reads this file can still forge
// one. It's a friendly-rivalry tool, not anti-cheat.

import { buildForgedContract } from './forge.js';
import { hex2, hex4 } from './crypto.js';

export const DUEL_KINDS = {
  xor: { label: 'XOR CRIB', blurb: '1-byte XOR beacon, known first letter' },
  speck: { label: 'SPECK32/64 1R', blurb: '1-round Speck32/64 key peel' },
  ecdsa: { label: 'ECDSA NONCE REUSE', blurb: 'two signatures, one reused nonce' },
  xor2: { label: '2-BYTE REPEATING XOR', blurb: 'interleaved K0/K1 stream split' }
};

const RECEIPT_PREFIX = 'NSDUEL1.';
const ECDSA_N = 10007;
const WORDS = ['GHOST', 'CIPHER', 'VAULT', 'SIGNAL', 'NEON', 'RELAY', 'ORBIT', 'SHARD', 'PHANTOM', 'VECTOR', 'KESTREL', 'HELIX', 'NOMAD', 'ZERO', 'RAVEN', 'PULSE'];

// ---------------------------------------------------------------------------
// Small deterministic primitives (local copies so this module stays self-contained)
// ---------------------------------------------------------------------------
function fnv1a(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

function b64urlEncode(str) {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(s) {
  let b64 = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  return atob(b64);
}

function checksum(token) {
  return fnv1a(`nsduel:${token}`).toString(36).padStart(7, '0').slice(-5);
}

const cleanName = s => String(s || 'OPERATIVE').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16) || 'OPERATIVE';
const toInt = (v, d = 0) => (Number.isFinite(Number(v)) ? Math.max(0, Math.round(Number(v))) : d);

// Pure-JS SHA-256 fallback for insecure contexts (plain http on a LAN IP) where crypto.subtle is absent.
// make test cross-checks it against crypto.subtle so both paths mint identical tags.
export function sha256HexSync(message) {
  const bytes = new TextEncoder().encode(message);
  const K = [];
  const H = [];
  const frac = x => ((x - Math.floor(x)) * 0x100000000) >>> 0;
  for (let n = 2, found = 0; found < 64; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (!prime) continue;
    if (found < 8) H.push(frac(Math.sqrt(n)));
    K.push(frac(Math.cbrt(n)));
    found++;
  }
  const len = bytes.length;
  const total = Math.ceil((len + 9) / 64) * 64;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(total - 8, Math.floor((len * 8) / 0x100000000));
  view.setUint32(total - 4, (len * 8) >>> 0);
  const W = new Uint32Array(64);
  const rotr = (x, r) => (x >>> r) | (x << (32 - r));
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) >>> 0; });
  }
  return H.map(v => v.toString(16).padStart(8, '0')).join('');
}

async function sha256Hex(message) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return sha256HexSync(message);
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(message));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------------------
// Seeds & links
// ---------------------------------------------------------------------------
/** Typed seed → uint32. Decimal or 0x-hex is taken literally; any other text is hashed. */
export function parseSeed(text) {
  const s = String(text ?? '').trim();
  if (!s) return null;
  if (/^\d+$/.test(s)) return Number(BigInt(s) % 4294967296n);
  if (/^0x[0-9a-f]+$/i.test(s)) return Number(BigInt(s) % 4294967296n);
  return fnv1a(s.toUpperCase());
}

/** Random, easy-to-read-aloud seed in 1..999999. */
export function randomSeed() {
  const buf = new Uint32Array(1);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(buf);
  else buf[0] = Math.floor(Math.random() * 0xffffffff);
  return 1 + (buf[0] % 999999);
}

function normalizeDuel(duel) {
  if (!duel || !DUEL_KINDS[duel.kind]) return null;
  const seed = Number(duel.seed);
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) return null;
  return { seed, kind: duel.kind, createdBy: cleanName(duel.createdBy), ts: toInt(duel.ts, 0) };
}

/** {seed, kind, createdBy, ts} → "<base64url>.<checksum>" (put after "#duel="). */
export function encodeDuel(duel) {
  const d = normalizeDuel(duel);
  if (!d) throw new Error(`encodeDuel: invalid duel ${JSON.stringify(duel)}`);
  const token = b64urlEncode(JSON.stringify({ v: 1, s: d.seed, k: d.kind, by: d.createdBy, ts: d.ts }));
  return `${token}.${checksum(token)}`;
}

export const duelHash = duel => `#duel=${encodeDuel(duel)}`;

/** Like decodeDuel but says WHY it failed: {ok, duel} | {ok:false, error}. */
export function decodeDuelDetailed(input) {
  let s = String(input ?? '').trim();
  const at = s.indexOf('duel=');
  if (at >= 0) s = s.slice(at + 5);
  s = s.replace(/^#/, '').split(/[&\s]/)[0];
  if (!s) return { ok: false, error: 'EMPTY DUEL LINK' };
  const dot = s.lastIndexOf('.');
  if (dot < 1) return { ok: false, error: 'MALFORMED DUEL LINK (missing checksum)' };
  const token = s.slice(0, dot);
  if (checksum(token) !== s.slice(dot + 1)) return { ok: false, error: 'CHECKSUM MISMATCH — link was truncated or mistyped' };
  try {
    const o = JSON.parse(b64urlDecode(token));
    if (o?.v !== 1) return { ok: false, error: 'UNSUPPORTED DUEL VERSION' };
    const duel = normalizeDuel({ seed: o.s, kind: o.k, createdBy: o.by, ts: o.ts });
    return duel ? { ok: true, duel } : { ok: false, error: 'UNKNOWN DUEL KIND OR SEED' };
  } catch {
    return { ok: false, error: 'CORRUPT DUEL PAYLOAD' };
  }
}

/** Accepts "#duel=...", a full URL, or the bare token. Returns the duel or null. */
export function decodeDuel(hash) {
  const r = decodeDuelDetailed(hash);
  return r.ok ? r.duel : null;
}

// ---------------------------------------------------------------------------
// Deterministic challenge parameters
// ---------------------------------------------------------------------------
function duelParams(kind, seed) {
  const rng = mulberry32(fnv1a(`NULLSPACE-DUEL|${kind}|${seed >>> 0}`));
  const pick = arr => arr[rng() % arr.length];
  if (kind === 'xor') {
    const plain = `${pick(WORDS)}_${pick(WORDS)}_${String(rng() % 100).padStart(2, '0')}`.slice(0, 18);
    return { kind: 'xor', plain, key: 1 + (rng() % 255) };
  }
  if (kind === 'ecdsa') {
    const span = ECDSA_N - 3; // values in [2, n-2], same clamp as the forge
    return { kind: 'ecdsa', d: 2 + (rng() % span), k: 2 + (rng() % span), r: 2 + (rng() % span) };
  }
  if (kind === 'xor2') {
    // main.js's stream dock hard-wires the "ME" header crib, so every duel plaintext starts with it.
    const tag = (rng() & 0xfff).toString(16).toUpperCase().padStart(3, '0');
    return { kind: 'xor2', plain: `MERIDIAN::DUEL_${tag}`, k0: 1 + (rng() % 255), k1: 1 + (rng() % 255) };
  }
  return { kind: 'speck', x0: 1 + (rng() % 0xffff), y0: 1 + (rng() % 0xffff), key: 1 + (rng() % 0xffff) };
}

function buildXor2Contract(p) {
  const cipher = Array.from(p.plain).map((ch, i) => ch.charCodeAt(0) ^ (i % 2 === 0 ? p.k0 : p.k1));
  return {
    id: 'forged',
    baseMode: 'stream',
    rewardModule: 'DUEL BREACH RECEIPT',
    sourceTag: `DUEL 2-BYTE REPEATING XOR · ${p.plain.length} BYTES`,
    briefing: `Seeded duel relay: ${p.plain.length} bytes under a 2-byte repeating key (K0, K1). Split EVEN/ODD streams; header crib "ME".`,
    intelDrop: `DUEL RELAY DECODED: "${p.plain}" (K0 ${hex2(p.k0)}, K1 ${hex2(p.k1)})!`,
    data: { plaintext: p.plain, k0: p.k0, k1: p.k1, cipher, crib0: 'M', crib1: 'E' },
    objective: 'Split the interleaved ciphertext into EVEN (K0) and ODD (K1) streams and recover both key bytes.',
    paperFieldNotes: `<h3>Duel 2-Byte Repeating XOR</h3><p>EVEN bytes share <code>K0</code>, ODD bytes share <code>K1</code>. Header crib: <code>"ME"</code>.</p>`,
    paperRigour: `<h3>Stream Split</h3><div class="eq-box">K0 = C[0] ⊕ 'M' &nbsp;|&nbsp; K1 = C[1] ⊕ 'E'</div>`,
    starterPython: `# Duel 2-Byte Repeating XOR\n# Available: cipher, oracle.submit(k0, k1)\n# Header crib: message begins with "ME"\n\nk0 = cipher[0] ^ ord('M')\nk1 = cipher[1] ^ ord('E')\nprint("KEYS:", hex(k0), hex(k1), "->", ''.join(chr(cipher[i] ^ (k0 if i % 2 == 0 else k1)) for i in range(len(cipher))))\noracle.submit(k0, k1)\n`,
    benchmarks: {
      queries: { label: 'QUERIES', bars: [90, 44, 24, 15, 10, 6], ideal: 2 },
      ops: { label: 'OPS', bars: [82, 54, 30, 22, 48, 16], ideal: 6 },
      lines: { label: 'FOOTPRINT', bars: [38, 86, 68, 36, 20, 10], ideal: 5 }
    }
  };
}

/** Builds a 'forged'-shaped contract (same shape main.js already plays) for a duel. */
export function buildDuelContract(duel) {
  const d = normalizeDuel(duel);
  if (!d) throw new Error(`buildDuelContract: invalid duel ${JSON.stringify(duel)}`);
  const p = duelParams(d.kind, d.seed);
  const base = d.kind === 'xor2' ? buildXor2Contract(p) : buildForgedContract({ ...p, title: 'DUEL', author: d.createdBy });
  const kindLabel = DUEL_KINDS[d.kind].label;
  const title = `DUEL // ${kindLabel} #${d.seed}`;
  return {
    ...base,
    id: 'forged',
    isDuel: true,
    seed: d.seed,
    duelKind: d.kind,
    duel: d,
    title,
    name: title,
    act: `DUEL MODE // SEED #${d.seed}`,
    code: 'DUEL',
    shortName: 'Duel',
    district: `HEAD-TO-HEAD · ${kindLabel}`,
    broker: `CHALLENGED BY ${d.createdBy}`,
    rewardModule: 'DUEL BREACH RECEIPT',
    paperTitle: title,
    marginNote: `"Same seed, same numbers, same clock. Fastest clean breach wins." — V.`,
    starterPython: base.starterPython
      .replace(/^# Cipher Forge Custom (.*?) Challenge \(by [^)]*\)/, `# Duel #${d.seed} — $1`)
  };
}

/** Canonical recovered-key string for a duel (or an already-built duel contract). */
export function duelSecretKey(duelOrContract) {
  const c = duelOrContract?.isDuel ? duelOrContract : buildDuelContract(duelOrContract);
  const x = c.data;
  if (c.duelKind === 'xor') return hex2(x.secretKey);
  if (c.duelKind === 'speck') return hex4(x.secretKey);
  if (c.duelKind === 'ecdsa') return `k=${x.reusedK},d=${x.privKeyD}`;
  return `${hex2(x.k0)},${hex2(x.k1)}`;
}

// ---------------------------------------------------------------------------
// Receipts
// ---------------------------------------------------------------------------
function receiptStats({ solveMs, queries, ops, lines, usedHints, mode, player }) {
  return {
    t: toInt(solveMs),
    q: toInt(queries),
    o: toInt(ops),
    l: toInt(lines),
    h: typeof usedHints === 'boolean' ? Number(usedHints) : toInt(usedHints),
    m: String(mode || 'manual').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 12) || 'manual',
    p: cleanName(player)
  };
}

const tagMessage = (d, key, st) => ['NSDUEL1', d.seed, d.kind, key, st.t, st.q, st.o, st.l, st.h, st.m, st.p].join('|');

/**
 * Mints a shareable receipt. Pass `recoveredKey` = the key the player actually submitted
 * (same canonical form as duelSecretKey); if omitted it is derived from the seed (main.js only
 * mints after a verified breach, so that's equivalent). `player` is an optional callsign.
 */
export async function makeDuelReceipt({ duel, solveMs, queries, ops, lines, usedHints, mode, player, recoveredKey }) {
  const d = normalizeDuel(duel);
  if (!d) throw new Error('makeDuelReceipt: invalid duel');
  const st = receiptStats({ solveMs, queries, ops, lines, usedHints, mode, player });
  const key = recoveredKey ?? duelSecretKey(d);
  const tag = (await sha256Hex(tagMessage(d, key, st))).slice(0, 16);
  return RECEIPT_PREFIX + b64urlEncode(JSON.stringify({ s: d.seed, k: d.kind, ...st, g: tag }));
}

/** → {ok, stats, duel, error?}. stats = {solveMs, queries, ops, lines, usedHints, mode, player}. */
export async function verifyDuelReceipt(receipt) {
  const s = String(receipt ?? '').trim();
  const at = s.indexOf(RECEIPT_PREFIX);
  if (at < 0) return { ok: false, stats: null, duel: null, error: 'NOT AN NSDUEL1 RECEIPT' };
  let o;
  try {
    o = JSON.parse(b64urlDecode(s.slice(at + RECEIPT_PREFIX.length).split(/\s/)[0]));
  } catch {
    return { ok: false, stats: null, duel: null, error: 'CORRUPT RECEIPT' };
  }
  const d = normalizeDuel({ seed: o?.s, kind: o?.k, createdBy: 'X', ts: 0 });
  if (!d) return { ok: false, stats: null, duel: null, error: 'UNKNOWN DUEL IN RECEIPT' };
  const st = receiptStats({ solveMs: o.t, queries: o.q, ops: o.o, lines: o.l, usedHints: o.h, mode: o.m, player: o.p });
  const stats = { solveMs: st.t, queries: st.q, ops: st.o, lines: st.l, usedHints: st.h, mode: st.m, player: st.p };
  const duelRef = { seed: d.seed, kind: d.kind };
  const expect = (await sha256Hex(tagMessage(d, duelSecretKey(d), st))).slice(0, 16);
  if (expect !== o.g) return { ok: false, stats, duel: duelRef, error: 'TAG MISMATCH — wrong key or edited stats' };
  return { ok: true, stats, duel: duelRef };
}

export function formatMs(ms) {
  const t = Math.max(0, Math.round(Number(ms) || 0));
  const m = Math.floor(t / 60000);
  const s = Math.floor((t % 60000) / 1000);
  return `${m}:${String(s).padStart(2, '0')}.${String(t % 1000).padStart(3, '0')}`;
}

/**
 * Pure comparison of two verifyDuelReceipt() results.
 * Order: valid → fewer hints → faster time → fewer queries → fewer ops.
 * → {winner: 'A'|'B'|'TIE'|null, decidedBy, verdict: string[], rows}
 */
export function compareVerified(va, vb) {
  const name = (v, fb) => (v?.stats?.player && v.stats.player !== 'OPERATIVE' ? `${fb} (${v.stats.player})` : fb);
  const A = name(va, 'A');
  const B = name(vb, 'B');
  const verdict = [];
  const rows = [];
  const fmt = v => (v ? `#${v.seed} ${DUEL_KINDS[v.kind]?.label || v.kind}` : '—');
  rows.push({ label: 'DUEL', a: fmt(va?.duel), b: fmt(vb?.duel), better: null });
  rows.push({ label: 'VALID', a: va?.ok ? 'YES' : 'NO', b: vb?.ok ? 'YES' : 'NO', better: va?.ok === vb?.ok ? null : va?.ok ? 'A' : 'B' });

  const sameDuel = va?.duel && vb?.duel && va.duel.seed === vb.duel.seed && va.duel.kind === vb.duel.kind;
  if (va?.duel && vb?.duel && !sameDuel) {
    verdict.push('✗ Receipts are from DIFFERENT duels (seed/kind differ) — no contest.');
    return { winner: null, decidedBy: 'mismatch', verdict, rows };
  }
  if (!va?.ok) verdict.push(`✗ ${A}: ${va?.error || 'invalid receipt'}`);
  if (!vb?.ok) verdict.push(`✗ ${B}: ${vb?.error || 'invalid receipt'}`);

  const metrics = [
    ['usedHints', 'HINTS', x => String(x)],
    ['solveMs', 'TIME', formatMs],
    ['queries', 'QUERIES', x => String(x)],
    ['ops', 'OPS', x => String(x)]
  ];
  for (const [k, label, f] of metrics) {
    const a = va?.stats?.[k];
    const b = vb?.stats?.[k];
    rows.push({ label, a: a == null ? '—' : f(a), b: b == null ? '—' : f(b), better: a == null || b == null || a === b ? null : a < b ? 'A' : 'B' });
  }
  rows.push({ label: 'LINES', a: va?.stats ? String(va.stats.lines) : '—', b: vb?.stats ? String(vb.stats.lines) : '—', better: null });
  rows.push({ label: 'MODE', a: va?.stats?.mode || '—', b: vb?.stats?.mode || '—', better: null });

  if (!va?.ok && !vb?.ok) {
    verdict.push('No valid receipt on either side — no winner.');
    return { winner: null, decidedBy: 'valid', verdict, rows };
  }
  if (va?.ok !== vb?.ok) {
    const w = va?.ok ? 'A' : 'B';
    verdict.push(`🏆 ${w === 'A' ? A : B} WINS — the only verified breach.`);
    return { winner: w, decidedBy: 'valid', verdict, rows };
  }
  verdict.push('✓ Both receipts verified against the seed.');
  for (const [k, label, f] of metrics) {
    const a = va.stats[k];
    const b = vb.stats[k];
    if (a === b) { verdict.push(`= ${label} tied (${f(a)}).`); continue; }
    const w = a < b ? 'A' : 'B';
    verdict.push(`🏆 ${w === 'A' ? A : B} WINS on ${label}: ${f(Math.min(a, b))} vs ${f(Math.max(a, b))}.`);
    return { winner: w, decidedBy: k, verdict, rows };
  }
  verdict.push('🤝 DEAD HEAT — identical on every tiebreak.');
  return { winner: 'TIE', decidedBy: 'tie', verdict, rows };
}

/** Async: accepts receipt strings (or verifyDuelReceipt results) and compares them. */
export async function compareReceipts(a, b) {
  const va = typeof a === 'string' ? await verifyDuelReceipt(a) : a;
  const vb = typeof b === 'string' ? await verifyDuelReceipt(b) : b;
  return { ...compareVerified(va, vb), a: va, b: vb };
}

// ---------------------------------------------------------------------------
// Modal UI
// ---------------------------------------------------------------------------
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

export class DuelModal {
  /**
   * @param {{audio?: object, onStart?: (duel) => void, enableXor2?: boolean}} opts
   * enableXor2: only turn on once main.js's stream dock/Python env key off `mode === 'stream'`.
   */
  constructor({ audio, onStart, enableXor2 = false } = {}) {
    this.audio = audio;
    this.onStart = onStart;
    this.kinds = Object.keys(DUEL_KINDS).filter(k => enableXor2 || k !== 'xor2');
    this.tab = 'challenge';
    this.kind = 'speck';
    this.seed = randomSeed();
    this.callsign = 'RUNNER_01';
    this.joined = null; // duel decoded from a pasted/incoming link
    this.myReceipt = '';
    this.theirReceipt = '';
    this.mount();
  }

  mount() {
    const overlay = document.createElement('div');
    overlay.id = 'duelOverlay';
    overlay.className = 'codex-overlay hidden';
    overlay.innerHTML = `
      <div class="codex-modal ops-modal duel-modal" role="dialog" aria-modal="true" aria-label="NULLSPACE Duel Mode">
        <header class="codex-head">
          <div class="codex-head-left">
            <span class="codex-badge duel-badge">⚔ DUEL MODE</span>
            <span class="codex-subtitle">SAME SEED · SAME CIPHER · FASTEST CLEAN BREACH WINS</span>
          </div>
          <div class="codex-head-right">
            <button id="duelClose" class="btn-ghost-sm">ESC ✕</button>
          </div>
        </header>
        <div class="duel-tabs filter-group" role="tablist">
          <button class="filter-pill" data-duel-tab="challenge" role="tab">CHALLENGE</button>
          <button class="filter-pill" data-duel-tab="results" role="tab">RESULTS</button>
        </div>
        <div id="duelBody" class="ops-scroll duel-body"></div>
      </div>
    `;
    document.body.appendChild(overlay);
    this.overlay = overlay;
    overlay.addEventListener('click', e => { if (e.target === overlay) this.close(); });
    overlay.querySelector('#duelClose').addEventListener('click', () => this.close());
    overlay.querySelectorAll('[data-duel-tab]').forEach(btn => btn.addEventListener('click', () => {
      this.tab = btn.dataset.duelTab;
      this.audio?.playClick(520, 0.06);
      this.render();
    }));
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !this.overlay.classList.contains('hidden')) this.close();
    });
  }

  open(tab) {
    if (tab) this.tab = tab;
    this.render();
    this.overlay.classList.remove('hidden');
    this.audio?.playClick(620, 0.08);
  }

  close() {
    this.overlay.classList.add('hidden');
    this.audio?.playClick(300, 0.06);
  }

  /** Show an incoming duel (e.g. from a #duel= link) on the CHALLENGE tab, ready to START. */
  openWithDuel(duel) {
    const d = normalizeDuel(duel);
    if (d) {
      this.joined = d;
      this.kind = this.kinds.includes(d.kind) ? d.kind : this.kind;
      this.seed = d.seed;
    }
    this.open('challenge');
  }

  /** Prefill "YOUR RECEIPT" and jump to RESULTS (call after minting a receipt on breach). */
  openResults(myReceipt) {
    if (myReceipt) this.myReceipt = myReceipt;
    this.open('results');
  }

  currentDuel() {
    if (this.joined && this.joined.seed === this.seed && this.joined.kind === this.kind) return this.joined;
    return { seed: this.seed, kind: this.kind, createdBy: this.callsign, ts: Date.now() };
  }

  render() {
    this.overlay.querySelectorAll('[data-duel-tab]').forEach(b => b.classList.toggle('active', b.dataset.duelTab === this.tab));
    if (this.tab === 'results') this.renderResults();
    else this.renderChallenge();
  }

  status(msg, cls = '') {
    const el = this.overlay.querySelector('#duelStatus');
    if (el) { el.textContent = msg; el.className = `mono-dim duel-status ${cls}`; }
  }

  renderChallenge() {
    const body = this.overlay.querySelector('#duelBody');
    const duel = this.currentDuel();
    const preview = buildDuelContract(duel);
    body.innerHTML = `
      ${this.joined ? `<div class="duel-callout">INCOMING CHALLENGE FROM <b>${esc(this.joined.createdBy)}</b> · ${esc(DUEL_KINDS[this.joined.kind].label)} · SEED #${this.joined.seed}</div>` : ''}
      <div class="filter-group">
        ${this.kinds.map(k => `<button class="filter-pill ${this.kind === k ? 'active' : ''}" data-duel-kind="${k}" title="${esc(DUEL_KINDS[k].blurb)}">${esc(DUEL_KINDS[k].label)}</button>`).join('')}
      </div>
      <div class="rig-bar duel-form">
        <label class="duel-row"><span>SEED</span>
          <span class="duel-inline"><input id="duelSeed" type="text" class="forge-input" value="${this.seed}" maxlength="24" spellcheck="false"/>
          <button class="btn-ghost-sm" id="duelDice" title="Random seed">🎲 RANDOM</button></span>
        </label>
        <label class="duel-row"><span>YOUR CALLSIGN</span><input id="duelName" type="text" class="forge-input" value="${esc(this.callsign)}" maxlength="16" spellcheck="false"/></label>
        <label class="duel-row"><span>JOIN A LINK</span>
          <span class="duel-inline"><input id="duelJoin" type="text" class="forge-input" placeholder="paste #duel=… link" spellcheck="false"/>
          <button class="btn-ghost-sm" id="duelJoinBtn">LOAD</button></span>
        </label>
      </div>
      <div class="duel-preview">
        <div class="duel-preview-title">${esc(preview.title)}</div>
        <div class="mono-dim">${esc(preview.objective)}</div>
      </div>
      <div class="probe-actions">
        <button class="btn-ghost-sm" id="duelCopy">COPY DUEL LINK</button>
        <button class="btn-primary-sm" id="duelStart">⚔ START DUEL ▸</button>
      </div>
      <div id="duelStatus" class="mono-dim duel-status"></div>
    `;

    body.querySelectorAll('[data-duel-kind]').forEach(btn => btn.addEventListener('click', () => {
      this.kind = btn.dataset.duelKind;
      this.audio?.playClick(500, 0.06);
      this.renderChallenge();
    }));
    const seedIn = body.querySelector('#duelSeed');
    seedIn.addEventListener('change', () => {
      const s = parseSeed(seedIn.value);
      if (s == null) { this.status('ENTER A SEED (number, 0x-hex or any phrase)', 'bad'); return; }
      this.seed = s;
      this.renderChallenge();
    });
    body.querySelector('#duelName').addEventListener('input', e => { this.callsign = cleanName(e.target.value); });
    body.querySelector('#duelDice').addEventListener('click', e => {
      e.preventDefault();
      this.seed = randomSeed();
      this.joined = null;
      this.audio?.playClick(700, 0.06);
      this.renderChallenge();
    });
    body.querySelector('#duelJoinBtn').addEventListener('click', e => {
      e.preventDefault();
      const r = decodeDuelDetailed(body.querySelector('#duelJoin').value);
      if (!r.ok) { this.status(`✗ ${r.error}`, 'bad'); this.audio?.playClick(200, 0.08); return; }
      if (!this.kinds.includes(r.duel.kind)) { this.status('✗ THIS BUILD CANNOT PLAY THAT DUEL KIND YET', 'bad'); return; }
      this.openWithDuel(r.duel);
      this.status(`✓ LOADED DUEL FROM ${r.duel.createdBy}`, 'good');
    });
    body.querySelector('#duelCopy').addEventListener('click', () => {
      const s = parseSeed(seedIn.value);
      if (s != null) this.seed = s;
      const hash = duelHash(this.currentDuel());
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      this.status(`COPIED: ${url.length > 64 ? url.slice(0, 64) + '…' : url}`, 'good');
      this.audio?.playClick(820, 0.12);
    });
    body.querySelector('#duelStart').addEventListener('click', () => {
      const s = parseSeed(seedIn.value);
      if (s != null) this.seed = s;
      const duel = this.currentDuel();
      window.location.hash = duelHash(duel);
      this.close();
      this.onStart?.(duel);
    });
  }

  renderResults() {
    const body = this.overlay.querySelector('#duelBody');
    body.innerHTML = `
      <div class="rig-bar duel-form">
        <label class="duel-col"><span>YOUR RECEIPT</span><textarea id="duelMine" class="forge-input duel-receipt" rows="2" spellcheck="false" placeholder="NSDUEL1.…">${esc(this.myReceipt)}</textarea></label>
        <label class="duel-col"><span>OPPONENT'S RECEIPT</span><textarea id="duelTheirs" class="forge-input duel-receipt" rows="2" spellcheck="false" placeholder="NSDUEL1.…">${esc(this.theirReceipt)}</textarea></label>
      </div>
      <div class="probe-actions">
        <button class="btn-ghost-sm" id="duelCopyMine" ${this.myReceipt ? '' : 'disabled'}>COPY MY RECEIPT</button>
        <button class="btn-primary-sm" id="duelCompare">⚖ COMPARE</button>
      </div>
      <div id="duelVerdict"></div>
      <div id="duelStatus" class="mono-dim duel-status"></div>
    `;
    const mine = body.querySelector('#duelMine');
    const theirs = body.querySelector('#duelTheirs');
    mine.addEventListener('input', () => { this.myReceipt = mine.value.trim(); });
    theirs.addEventListener('input', () => { this.theirReceipt = theirs.value.trim(); });
    body.querySelector('#duelCopyMine').addEventListener('click', () => {
      navigator.clipboard?.writeText(this.myReceipt).catch(() => {});
      this.status('RECEIPT COPIED — send it to your opponent', 'good');
      this.audio?.playClick(820, 0.1);
    });
    body.querySelector('#duelCompare').addEventListener('click', async () => {
      this.myReceipt = mine.value.trim();
      this.theirReceipt = theirs.value.trim();
      const res = await compareReceipts(this.myReceipt, this.theirReceipt);
      this.renderVerdict(res);
      this.audio?.playClick(res.winner === 'A' ? 880 : res.winner ? 420 : 240, 0.14);
    });
  }

  renderVerdict(res) {
    const el = this.overlay.querySelector('#duelVerdict');
    if (!el) return;
    const cell = (row, side) => `<td class="${row.better === side ? 'duel-win' : row.better ? 'duel-lose' : ''}">${esc(row[side.toLowerCase()])}</td>`;
    const banner = res.winner === 'A' ? 'YOU WIN' : res.winner === 'B' ? 'OPPONENT WINS' : res.winner === 'TIE' ? 'DEAD HEAT' : 'NO CONTEST';
    el.innerHTML = `
      <div class="duel-banner ${res.winner === 'A' ? 'good' : res.winner === 'B' ? 'bad' : ''}">${banner}</div>
      <table class="duel-table">
        <thead><tr><th></th><th>YOU (A)</th><th>OPPONENT (B)</th></tr></thead>
        <tbody>${res.rows.map(r => `<tr><th>${esc(r.label)}</th>${cell(r, 'A')}${cell(r, 'B')}</tr>`).join('')}</tbody>
      </table>
      <ul class="duel-verdict">${res.verdict.map(v => `<li>${esc(v)}</li>`).join('')}</ul>
    `;
  }
}
