// NULLSPACE // Real Cryptographic Math Primitives
// Directly aligned with Book 0 (Elements of Arithmetic), Book I (Mathematical Foundations),
// and the Speck32/64 ARX specification (Beaulieu et al., NSA 2013; Foulds 2026).

export const MASK8 = 0xff;
export const MASK16 = 0xffff;

export function ror8(v, r) {
  v &= MASK8;
  r &= 7;
  return ((v >>> r) | (v << (8 - r))) & MASK8;
}

export function rol8(v, r) {
  v &= MASK8;
  r &= 7;
  return ((v << r) | (v >>> (8 - r))) & MASK8;
}

export function ror16(v, r) {
  v &= MASK16;
  r &= 15;
  return ((v >>> r) | (v << (16 - r))) & MASK16;
}

export function rol16(v, r) {
  v &= MASK16;
  r &= 15;
  return ((v << r) | (v >>> (16 - r))) & MASK16;
}

/**
 * Exact Speck32/64 single round function:
 *   x' = ((ROR7(x) + y) mod 2^16) XOR k
 *   y' = ROL2(y) XOR x'
 */
export function speck32Round(x, y, k) {
  const rx = ror16(x, 7);
  const sum = (rx + (y & MASK16)) & MASK16;
  const x1 = (sum ^ (k & MASK16)) & MASK16;
  const y1 = (rol16(y, 2) ^ x1) & MASK16;
  return [x1, y1];
}

/**
 * Exact inverse Speck32/64 single round:
 *   y = ROR2(y' XOR x')
 *   x = ROL7(((x' XOR k) - y) mod 2^16)
 */
export function speck32InvRound(x1, y1, k) {
  const y0 = ror16((y1 ^ x1) & MASK16, 2);
  const preXor = (x1 ^ (k & MASK16)) & MASK16;
  const rx = (preXor - y0) & MASK16;
  const x0 = rol16(rx, 7);
  return [x0, y0];
}

/**
 * Computes exact bit-level carry chain when adding a + b (mod 2^bits).
 * Returns { sum, carriesMask, overflow, carryCount }.
 */
export function addWithCarries(a, b, bits = 8) {
  const mask = (1 << bits) - 1;
  a &= mask;
  b &= mask;
  let carriesMask = 0;
  let carry = 0;
  let carryCount = 0;
  for (let i = 0; i < bits; i++) {
    const ba = (a >>> i) & 1;
    const bb = (b >>> i) & 1;
    const nextCarry = (ba + bb + carry) >= 2 ? 1 : 0;
    if (nextCarry) {
      if (i + 1 < bits) {
        carriesMask |= (1 << (i + 1));
        carryCount++;
      }
    }
    carry = nextCarry;
  }
  return {
    sum: (a + b) & mask,
    carriesMask,
    overflow: carry === 1,
    carryCount
  };
}

/**
 * Measures exact differential probability Pr((a + b) XOR ((a XOR dx) + b) == dx)
 * across all 2^bits values of a and b (for small 8-bit educational exploration, exact!).
 */
export function exactAddDiffProbability8(dx) {
  dx &= MASK8;
  let exactMatches = 0;
  const total = 256 * 256;
  // Fast deterministic exact count over all 65,536 (a,b) pairs!
  for (let a = 0; a < 256; a++) {
    const a2 = a ^ dx;
    for (let b = 0; b < 256; b++) {
      const dOut = ((a + b) & 0xff) ^ ((a2 + b) & 0xff);
      if (dOut === dx) exactMatches++;
    }
  }
  return {
    matches: exactMatches,
    total,
    probability: exactMatches / total
  };
}

export function hex2(n) {
  return '0x' + (n & 0xff).toString(16).toUpperCase().padStart(2, '0');
}

export function hex4(n) {
  return '0x' + (n & 0xffff).toString(16).toUpperCase().padStart(4, '0');
}

export function bin8(n) {
  return (n & 0xff).toString(2).padStart(8, '0');
}

export function bin16(n) {
  return (n & 0xffff).toString(2).padStart(16, '0');
}

/**
 * Exact 2-round Speck32/64 encryption using round keys (k0, k1).
 */
export function speck32Encrypt2(x0, y0, k0, k1) {
  const [x1, y1] = speck32Round(x0, y0, k0);
  return speck32Round(x1, y1, k1);
}

/**
 * Deterministic PRNG (mulberry32) for reproducible chosen-plaintext differential pairs.
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0);
  };
}

/**
 * Generates `count` real 2-round Speck32/64 chosen-plaintext ciphertext pairs
 * with input difference Δ0 = (0x0040, 0x0000) -> exact 1-round diff (0x8000, 0x8000).
 */
export function generateSpeck2Pairs(k0, k1, count = 32, seed = 79500) {
  const rng = mulberry32(seed);
  const pairs = [];
  for (let i = 0; i < count; i++) {
    const x0 = rng() & 0xffff;
    const y0 = rng() & 0xffff;
    const [ax2, ay2] = speck32Encrypt2(x0, y0, k0, k1);
    const [bx2, by2] = speck32Encrypt2(x0 ^ 0x0040, y0, k0, k1);
    pairs.push([ax2, ay2, bx2, by2]);
  }
  return pairs;
}

/**
 * Scores all 32 candidate round-2 keys on bits 9..13: kGuess = (g << 9) | lowMask
 * against a set of 2-round Speck32/64 ciphertext pairs (Δ0 = 0x0040, 0x0000)
 * by partially inverting Round 2 and checking whether Δx1 == 0x8000.
 */
export function scoreSpeck2Candidates(pairs, lowMask = 0x0118) {
  const scores = new Array(32).fill(0);
  for (let g = 0; g < 32; g++) {
    const kGuess = ((g << 9) | lowMask) & 0xffff;
    let hits = 0;
    for (let i = 0; i < pairs.length; i++) {
      const [ax2, ay2, bx2, by2] = pairs[i];
      const [ax1] = speck32InvRound(ax2, ay2, kGuess);
      const [bx1] = speck32InvRound(bx2, by2, kGuess);
      if ((ax1 ^ bx1) === 0x8000) hits++;
    }
    scores[g] = hits;
  }
  return scores;
}

/**
 * Exact N-round Speck32/64 encryption for any array of 16-bit round keys.
 */
export function speck32EncryptN(x, y, roundKeys) {
  let lx = x & MASK16;
  let ly = y & MASK16;
  for (let r = 0; r < roundKeys.length; r++) {
    [lx, ly] = speck32Round(lx, ly, roundKeys[r]);
  }
  return [lx, ly];
}

/**
 * Paper 1 Half-Transparent Last Round peel:
 *   y_{r-1} = ROR2(y_r XOR x_r) — completely independent of the final round key k_{r-1}!
 */
export function peelHalfTransparentDiff(ax, ay, bx, by) {
  const ya = ror16((ay ^ ax) & MASK16, 2);
  const yb = ror16((by ^ bx) & MASK16, 2);
  return (ya ^ yb) & MASK16;
}

// Empirical 4-round Speck32/64 half-transparent bit probabilities Pr(Δy3[b] = 1 | real)
// for Δ0 = (0x0040, 0x0000), audited over 20,000 real pairs.
export const SPECK4_BIT_PROBS = [
  0.0162, 0.9922, 0.4993, 0.7511,
  0.3103, 0.1710, 0.1143, 0.0657,
  0.0379, 0.4878, 0.6263, 0.4133,
  0.2282, 0.1173, 0.0674, 0.9621
];

/**
 * Generates 6 intercepted channels (3 real 4-round Speck32/64, 3 uniform random decoys),
 * each containing `pairsPerChannel` ciphertext pairs [ax4, ay4, bx4, by4].
 */
export function generateBayesChannels(seed = 79500, pairsPerChannel = 24) {
  const rng = mulberry32(seed);
  const keys = [0x1918, 0x2b18, 0x42a1, 0x7950];
  const truth = [true, false, true, false, false, true]; // CH-01, CH-03, CH-06 are real!
  const names = ['CH-01 // MERIDIAN-NORTH', 'CH-02 // STATIC-RELAY', 'CH-03 // HELIOS-BUS', 'CH-04 // CHAFF-LOOP', 'CH-05 // DECOY-MESH', 'CH-06 // VAULT-SYNC'];

  return truth.map((isReal, idx) => {
    const pairs = [];
    for (let i = 0; i < pairsPerChannel; i++) {
      if (isReal) {
        const x = rng() & 0xffff;
        const y = rng() & 0xffff;
        const [ax, ay] = speck32EncryptN(x, y, keys);
        const [bx, by] = speck32EncryptN(x ^ 0x0040, y, keys);
        pairs.push([ax, ay, bx, by]);
      } else {
        pairs.push([rng() & 0xffff, rng() & 0xffff, rng() & 0xffff, rng() & 0xffff]);
      }
    }
    return { id: idx, name: names[idx], isReal, pairs };
  });
}

/**
 * Computes exact naive-Bayes Log-Likelihood Ratio (in bits) across a channel's pairs
 * using the half-transparent last-round feature Δy3 = ROR2(y4^x4) ^ ROR2(y4'^x4').
 * Positive LLR => Real 4-round Speck32/64; Negative LLR => Uniform Random Decoy.
 */
export function computeChannelBayesLLR(pairs) {
  let llr = 0;
  const bitMeans = new Array(16).fill(0);
  for (let i = 0; i < pairs.length; i++) {
    const [ax, ay, bx, by] = pairs[i];
    const dy3 = peelHalfTransparentDiff(ax, ay, bx, by);
    for (let b = 0; b < 16; b++) {
      const bit = (dy3 >>> b) & 1;
      bitMeans[b] += bit;
      const pReal = bit ? SPECK4_BIT_PROBS[b] : (1 - SPECK4_BIT_PROBS[b]);
      llr += Math.log2(pReal / 0.5);
    }
  }
  for (let b = 0; b < 16; b++) bitMeans[b] /= Math.max(1, pairs.length);
  return { llr, bitMeans };
}

/**
 * Exact In-Place Fast Walsh-Hadamard Transform (FWHT) for any power-of-2 array.
 * Mirrors the exact Walsh-domain XOR-convolution identity formalised in Lean 4 (WalshRec).
 */
export function fwht(input) {
  const a = Array.from(input, Number);
  const n = a.length;
  for (let len = 1; len < n; len <<= 1) {
    for (let i = 0; i < n; i += len << 1) {
      for (let j = 0; j < len; j++) {
        const u = a[i + j];
        const v = a[i + j + len];
        a[i + j] = u + v;
        a[i + j + len] = u - v;
      }
    }
  }
  return a;
}

/**
 * Exact O(N log N) XOR-Convolution via Walsh-Hadamard domain:
 *   S[k] = sum_c H[c] * T[c XOR k] = (1/N) * FWHT( FWHT(H) * FWHT(T) )[k]
 */
export function walshXorConvolve(H, T) {
  const n = H.length;
  const fH = fwht(H);
  const fT = fwht(T);
  const prod = new Array(n);
  for (let i = 0; i < n; i++) prod[i] = fH[i] * fT[i];
  const inv = fwht(prod);
  return inv.map(v => v / n);
}

/**
 * Builds OP-07 (BLACK VAULT // SEED 79500) exact 256-key Walsh XOR-convolution problem:
 * Secret key = 0xB3 (179 — low byte of Seed 79500 master word 0x5cb3).
 * Generates a realistic noisy observed ciphertext-slice histogram H[0..255] and
 * Bayes differential template T[0..255] where S[k] = sum_c H[c]*T[c^k] spikes cleanly at k=0xB3.
 */
export function buildWalshVaultProblem(secretKey = 0xb3, seed = 79500) {
  const rng = mulberry32(seed);
  // Differential template T[m]: strong log-likelihood weights on low-Hamming ARX mask patterns
  const T = new Array(256).fill(0);
  for (let m = 0; m < 256; m++) {
    // Realistic structured template peaked at m=0x00, 0x02, 0x80, 0x82 (Speck carry signature)
    let w = -0.35;
    if (m === 0x02) w = 4.2;
    else if (m === 0x82) w = 3.6;
    else if (m === 0x00) w = 2.8;
    else if (m === 0x80) w = 2.5;
    else if ((m & 0x07) === 0x02) w = 1.4;
    else if ((m & 0x7f) === 0x02) w = 1.8;
    T[m] = Number(w.toFixed(2));
  }

  // Observed histogram H[c]: 1,400 noisy observations where c = m XOR secretKey
  // (35% drawn from biased differential channel, 65% uniform background noise!)
  const H = new Array(256).fill(0);
  const signalPool = [0x02, 0x02, 0x02, 0x82, 0x82, 0x00, 0x80, 0x0a, 0x12, 0x42];
  for (let i = 0; i < 1400; i++) {
    const isSignal = (rng() % 100) < 32;
    const m = isSignal ? signalPool[rng() % signalPool.length] : (rng() & 0xff);
    H[m ^ secretKey]++;
  }

  return { secretKey, H, T };
}

/**
 * Deterministic Daily Zero-Day Bounty generator seeded strictly by YYYY-MM-DD date string.
 * Generates a fresh real 1-round Speck32/64 + XOR hybrid vault every day!
 */
export function generateDailyBounty(dateStr) {
  let hash = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const rng = mulberry32(hash >>> 0);
  const x0 = rng() & 0xffff;
  const y0 = rng() & 0xffff;
  const secretKey = rng() & 0xffff;
  const [x1, y1] = speck32Round(x0, y0, secretKey);
  return {
    dateStr,
    seedHex: '0x' + (hash >>> 0).toString(16).toUpperCase().padStart(8, '0'),
    x0,
    y0,
    x1,
    y1,
    secretKey
  };
}

// ============================================================================
// PILLAR I TWIN: MATSUI LINEAR CRYPTANALYSIS (OP-08 LINEAR ECHO)
// ============================================================================
// Real 4-bit permutation S-box with a crisp, strong linear bias for discovery
export const LINEAR_SBOX = [0x6, 0x4, 0xc, 0x5, 0x0, 0x7, 0x2, 0xe, 0x1, 0xf, 0x3, 0xd, 0x8, 0xa, 0x9, 0xb];

export function parity4(n) {
  let x = n & 0xf;
  x ^= x >>> 2;
  x ^= x >>> 1;
  return x & 1;
}

/**
 * Computes exact 16x16 Linear Approximation Table (LAT):
 *   LAT[a][b] = #{x in 0..15 : parity(a & x) == parity(b & S[x])} - 8
 * Non-zero entries measure exact linear bias ε = LAT[a][b] / 16.
 */
export function computeLAT(sbox = LINEAR_SBOX) {
  const lat = Array.from({ length: 16 }, () => new Array(16).fill(0));
  for (let a = 0; a < 16; a++) {
    for (let b = 0; b < 16; b++) {
      let matches = 0;
      for (let x = 0; x < 16; x++) {
        if (parity4(a & x) === parity4(b & sbox[x])) matches++;
      }
      lat[a][b] = matches - 8;
    }
  }
  return lat;
}

/**
 * Generates 128 known plaintext/ciphertext 4-bit pairs for y = S(x XOR k_in) XOR k_out
 * where k_in = 0xB, k_out = 0x5 (so for mask (a, b), parity(a&x) ^ parity(b&y) == parity(a&k_in) ^ parity(b&k_out)).
 */
export function generateLinearSamples(kIn = 0xb, kOut = 0x5, count = 128, seed = 1993) {
  const rng = mulberry32(seed);
  const samples = [];
  for (let i = 0; i < count; i++) {
    const x = rng() & 0xf;
    const y = (LINEAR_SBOX[x ^ (kIn & 0xf)] ^ (kOut & 0xf)) & 0xf;
    samples.push([x, y]);
  }
  return samples;
}

// ============================================================================
// PILLAR IV: CORRELATION POWER ANALYSIS / CPA SIDE-CHANNEL (OP-09 POWER PULSE)
// ============================================================================
// Real AES-style 6-bit S-box (64 entries, bijection) for fast browser & Python CPA
export const CPA_SBOX = Array.from({ length: 64 }, (_, i) => ((i * 29 + 17) ^ ((i << 2) & 0x3f) ^ (i >>> 3)) & 0x3f);

export function hammingWeight(n) {
  let x = n >>> 0;
  let c = 0;
  while (x) {
    c += x & 1;
    x >>>= 1;
  }
  return c;
}

/**
 * Generates `traceCount` realistic hardware power traces:
 *   power[i] = 2.4 * HW(CPA_SBOX[pt[i] ^ secretKey]) + baseline + Gaussian-like noise.
 * Returns { secretKey, plaintexts, traces, sampleWaveforms }.
 */
export function generateCPATraces(secretKey = 0x2b, traceCount = 48, seed = 2004, noiseAmp = null) {
  const rng = mulberry32(seed);
  const plaintexts = [];
  const traces = [];
  for (let i = 0; i < traceCount; i++) {
    const pt = rng() & 0x3f;
    const hw = hammingWeight(CPA_SBOX[pt ^ (secretKey & 0x3f)]);
    let noise;
    if (noiseAmp !== null) {
      // Realistic low-SNR bench: approx. Gaussian noise (sum of 6 uniforms, unit variance) scaled by noiseAmp
      let g = 0;
      for (let j = 0; j < 6; j++) g += rng() / 4294967296;
      noise = (g - 3) * Math.SQRT2 * noiseAmp;
    } else {
      // Sum of 4 uniforms -> clean bell-shaped electronic noise (legacy high-SNR bench)
      noise = (((rng() & 0xff) + (rng() & 0xff) + (rng() & 0xff) + (rng() & 0xff)) / 510 - 1) * 1.45;
    }
    const power = Number((12.0 + hw * 2.4 + noise).toFixed(3));
    plaintexts.push(pt);
    traces.push(power);
  }
  return { secretKey, plaintexts, traces };
}

/**
 * Exact Pearson correlation coefficient r(X, Y) in [-1, 1].
 */
export function pearsonCorr(xs, ys) {
  const n = xs.length;
  let mx = 0, my = 0;
  for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
  mx /= n; my /= n;
  let num = 0, dx2 = 0, dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const den = Math.sqrt(dx2 * dy2);
  return den === 0 ? 0 : num / den;
}

export function scoreCPACandidates(plaintexts, traces) {
  const corrs = new Array(64).fill(0);
  for (let kg = 0; kg < 64; kg++) {
    const hws = plaintexts.map(pt => hammingWeight(CPA_SBOX[pt ^ kg]));
    corrs[kg] = pearsonCorr(hws, traces);
  }
  return corrs;
}

// ============================================================================
// PILLAR III: LAGRANGE-GAUSS / LLL LATTICE BASIS REDUCTION (OP-10 SHEARED LATTICE)
// ============================================================================
export function latticeNorm2(v) { return v[0] * v[0] + v[1] * v[1]; }
export function latticeDot(u, v) { return u[0] * v[0] + u[1] * v[1]; }
export function latticeAngleDeg(u, v) {
  const den = Math.sqrt(latticeNorm2(u)) * Math.sqrt(latticeNorm2(v));
  if (den === 0) return 0;
  const c = Math.abs(latticeDot(u, v)) / den;
  return (Math.acos(Math.min(1, Math.max(-1, c))) * 180) / Math.PI;
}

/**
 * Performs ONE exact Lagrange-Gauss / 2D-LLL basis reduction step.
 * Returns { b1, b2, mu, reduced }.
 */
export function gaussReduceStep(v1, v2) {
  let b1 = [...v1];
  let b2 = [...v2];
  if (latticeNorm2(b2) < latticeNorm2(b1)) [b1, b2] = [b2, b1];
  const mu = Math.round(latticeDot(b1, b2) / latticeNorm2(b1));
  if (mu === 0) return { b1, b2, mu: 0, reduced: true };
  b2 = [b2[0] - mu * b1[0], b2[1] - mu * b1[1]];
  if (latticeNorm2(b2) < latticeNorm2(b1)) [b1, b2] = [b2, b1];
  const nextMu = Math.round(latticeDot(b1, b2) / latticeNorm2(b1));
  return { b1, b2, mu, reduced: nextMu === 0 };
}

// ============================================================================
// PILLAR II: PUBLIC-KEY NUMBER THEORY — SHANKS BSGS & BELLCORE CRT-RSA FAULT
// ============================================================================
export function modPow(base, exp, mod) {
  const m = BigInt(mod);
  let res = 1n;
  let b = ((BigInt(base) % m) + m) % m;
  let e = BigInt(exp);
  while (e > 0n) {
    if (e & 1n) res = (res * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return Number(res);
}

export function gcd(a, b) {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

/**
 * Exact Shanks Baby-Step Giant-Step (BSGS) state evaluator for g^x ≡ h (mod p).
 */
export function evaluateBSGS(p, g, h, strideM, giantSteps) {
  const baby = new Map();
  let cur = 1;
  for (let j = 0; j < strideM; j++) {
    baby.set(cur, j);
    cur = (cur * g) % p;
  }
  const invGm = modPow(g, (p - 1 - (strideM % (p - 1))), p);
  let gamma = h % p;
  let match = null;
  const giants = [];
  for (let i = 0; i <= giantSteps; i++) {
    giants.push({ i, val: gamma });
    if (baby.has(gamma) && match === null) {
      const j = baby.get(gamma);
      const x = i * strideM + j;
      if (modPow(g, x, p) === h) match = { i, j, x, val: gamma };
    }
    gamma = (gamma * invGm) % p;
  }
  return { baby, giants, match };
}

/**
 * Generates an exact Bellcore CRT-RSA Fault Attack instance (Boneh-DeMillo-Lipton 1997):
 * Primes p = 3557, q = 3571 -> N = 12,702,047 (fits cleanly in exact JS safe integers & 53-bit float!).
 * Valid signature s satisfies s ≡ s_p (mod p) and s ≡ s_q (mod q).
 * Glitched signature s' has s' ≡ s_p (mod p) intact, but s' ≡ (s_q + 1) (mod q) corrupted!
 * Therefore p = gcd(s - s', N) recovers p in O(log N) operations!
 */
export function buildBellcoreFaultProblem() {
  const p = 3557;
  const q = 3571;
  const N = p * q; // 12,702,047
  const e = 65537;
  // Modular inverse helper for small safe integers
  const modInv = (a, m) => {
    let t = 0, newT = 1, r = m, newR = a;
    while (newR !== 0) {
      const qv = Math.floor(r / newR);
      [t, newT] = [newT, t - qv * newT];
      [r, newR] = [newR, r - qv * newR];
    }
    return t < 0 ? t + m : t;
  };
  const dp = modInv(e, p - 1);
  const dq = modInv(e, q - 1);
  const qInv = modInv(q, p);
  const msg = 79500;

  const sp = modPow(msg, dp, p);
  const sq = modPow(msg, dq, q);
  const sqFault = (sq + 137) % q; // Single hardware voltage glitch in mod-q branch!

  const combineCRT = (a, b) => {
    const diff = (((a - b) % p) + p) % p;
    const h = (qInv * diff) % p;
    return b + h * q;
  };

  const sigValid = combineCRT(sp, sq);
  const sigFault = combineCRT(sp, sqFault);
  return { p, q, N, e, msg, sigValid, sigFault };
}

// ============================================================================
// PILLAR V: PAPER AUDIT — EMPIRICAL FALSIFICATION OF A FLAWED PREPRINT (OP-13)
// ============================================================================
/**
 * Measures true 2-round Speck32/64 transition probabilities for Δ0 = (0x0040, 0x0000)
 * across 2,048 real pairs (default) to audit a rival preprint that falsely claims Pr(Δx2 == 0x8100) = 1.000
 * (forgetting that bit-8 addition in Round 2 triggers carries into bit 9+ half the time!).
 */
export function auditSpeck2Preprint(sampleCount = 2048, seed = 79500) {
  const rng = mulberry32(seed);
  const k0 = 0x1918;
  const k1 = 0x2b18;
  // Claimed model (flawed!): assumes bit 8 never carries into bit 9 -> 100% on Δx2=0x8100!
  // True reality: ROR7(0x8000) = 0x0100 + Δy1=0x8000 triggers carries upward from bit 8!
  // Track distribution of carry-run length c in 0..7 (exact geometric decay ~ 1/2, 1/4, 1/8, ...!)
  const claimed = [1.0, 0, 0, 0, 0, 0, 0, 0];
  const counts = new Array(8).fill(0);
  let exactClean = 0;

  for (let i = 0; i < sampleCount; i++) {
    const x = rng() & 0xffff;
    const y = rng() & 0xffff;
    const [ax2] = speck32Encrypt2(x, y, k0, k1);
    const [bx2] = speck32Encrypt2(x ^ 0x0040, y, k0, k1);
    const dx2 = (ax2 ^ bx2) & 0xffff;
    // Measure how many consecutive bits above bit 8 flipped due to carry cascade
    let run = 0;
    for (let b = 9; b < 15; b++) {
      if ((dx2 >>> b) & 1) run++;
      else break;
    }
    counts[Math.min(7, run)]++;
    if (dx2 === 0x8100) exactClean++;
  }
  const measured = counts.map(c => c / sampleCount);
  return {
    sampleCount,
    exactClean,
    trueProb: exactClean / sampleCount,
    claimed,
    measured
  };
}

// ============================================================================
// OP-14: ECB BLOCK MODE DUPLICATE LEAKAGE (ECB GHOST)
// ============================================================================
/**
 * Encrypts a 16-block corporate badge grid in deterministic ECB mode using a
 * secret bijective 16-bit permutation. Repeated plaintext cells emit IDENTICAL
 * ciphertext blocks—revealing the hidden 4-char access pattern without the key!
 */
export function buildEcbGhostProblem() {
  // 4x8 pattern where '#' cells spell a clear geometric "7" / vault mark vs '.' background
  // Even cleaner: 16 blocks (4x4 grid) where 10 blocks are background (0x00) and 6 blocks form an 'H' / 'X' sigil!
  // Actually let's use a 16-block message where one specific secret block tag repeats 5 times:
  // Blocks: [BG, BG, BG, BG, BG, KEY, KEY, BG, BG, KEY, BG, BG, BG, KEY, KEY, BG] -> spells 'C' or '7'!
  const grid = [
    1, 1, 1, 1,
    0, 0, 1, 0,
    0, 1, 0, 0,
    1, 0, 0, 0
  ]; // Clear glowing diagonal '7' across a 4x4 block matrix!
  const k0 = 0x7331;
  const k1 = 0x9b42;
  const encBlock = val => {
    const [x, y] = speck32Encrypt2(val ? 0x4141 : 0x2020, val ? 0x4242 : 0x2020, k0, k1);
    return ((x << 16) | y) >>> 0;
  };
  const blocks = grid.map(encBlock);
  const sigBlock = encBlock(1);
  const bgBlock = encBlock(0);
  return { grid, blocks, sigBlock, bgBlock, secretDigit: 7 };
}

// ============================================================================
// OP-15: VAUDENAY (2002) CBC PADDING ORACLE ATTACK (4-BYTE BLOCK FOR CRISP PLAY!)
// ============================================================================
export function buildCbcOracleProblem() {
  // Real 4-byte block cipher: bijective 32-bit Speck32/64 encryption!
  const roundKeys = [0x1918, 0x2b18, 0x42a1, 0x7950];
  const iv = [0x4a, 0x91, 0x2c, 0x7f];
  // Plaintext "KEY\x01" (3 ASCII bytes + valid PKCS#7 pad 0x01!)
  const plainBytes = [0x4b, 0x45, 0x59, 0x01]; // 'K', 'E', 'Y', pad=1
  const xored = plainBytes.map((b, i) => b ^ iv[i]);
  const px = (xored[0] << 8) | xored[1];
  const py = (xored[2] << 8) | xored[3];
  const [cx, cy] = speck32EncryptN(px, py, roundKeys);
  const c1 = [(cx >>> 8) & 0xff, cx & 0xff, (cy >>> 8) & 0xff, cy & 0xff];

  // Exact inverse 4-round Speck32/64 to recover intermediate I1 = D_K(C1)
  function decBlock(block) {
    let lx = (block[0] << 8) | block[1];
    let ly = (block[2] << 8) | block[3];
    for (let r = roundKeys.length - 1; r >= 0; r--) {
      [lx, ly] = speck32InvRound(lx, ly, roundKeys[r]);
    }
    return [(lx >>> 8) & 0xff, lx & 0xff, (ly >>> 8) & 0xff, ly & 0xff];
  }

  const intermediate = decBlock(c1);

  function checkPadding(customIv, customC1 = c1) {
    const inter = customC1 === c1 ? intermediate : decBlock(customC1);
    const p = inter.map((b, i) => (b ^ (customIv[i] & 0xff)) & 0xff);
    const padLen = p[3];
    if (padLen < 1 || padLen > 4) return false;
    for (let i = 4 - padLen; i < 4; i++) {
      if (p[i] !== padLen) return false;
    }
    return true;
  }

  return { iv, c1, intermediate, plainBytes, plainText: 'KEY', checkPadding };
}

// ============================================================================
// OP-16: FERMAT FACTORIZATION ON CLOSE RSA PRIMES (BONEH 1999)
// ============================================================================
export function buildFermatRsaProblem() {
  // Real primes p = 31643, q = 31667 (|p - q| = 24, midpoint a = 31655, b = 12)
  const p = 31643;
  const q = 31667;
  const N = p * q; // 1,002,038,881 (exact safe integer!)
  return { p, q, N, aTrue: 31655, bTrue: 12 };
}

// ============================================================================
// OP-17: ECDSA NONCE REUSE CATASTROPHE (SONY PS3 / BITCOIN CLASSIC!)
// ============================================================================
export function modInv(a, m) {
  let t = 0n, newT = 1n;
  let r = BigInt(m), newR = ((BigInt(a) % BigInt(m)) + BigInt(m)) % BigInt(m);
  while (newR !== 0n) {
    const q = r / newR;
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  if (r > 1n) return 0;
  return Number(t < 0n ? t + BigInt(m) : t);
}

export function buildEcdsaNonceReuseProblem() {
  // Prime subgroup order n = 10007
  const n = 10007;
  const privKeyD = 4219;
  const reusedK = 7950;
  const r = 3812; // x-coord of k*G mod n (identical in BOTH signatures!)
  const z1 = 1337;
  const z2 = 9001;
  const kInv = modInv(reusedK, n);
  const s1 = Number((BigInt(kInv) * (BigInt(z1) + BigInt(r) * BigInt(privKeyD))) % BigInt(n));
  const s2 = Number((BigInt(kInv) * (BigInt(z2) + BigInt(r) * BigInt(privKeyD))) % BigInt(n));
  return { n, r, z1, s1, z2, s2, reusedK, privKeyD };
}

// ============================================================================
// OP-18: INTEGRAL / ZERO-SUM CRYPTANALYSIS (KNUDSEN-WAGNER / TODO)
// ============================================================================
/**
 * Generates 4 suspected hardware chips on 4-bit words: 2 bijective chips (A, C) whose XOR-sum over
 * all 16 inputs is 0x0 (true of ANY permutation over its full input set), and 2 non-bijective
 * chips (B, D) that repeat outputs and so have a non-zero XOR-sum.
 */
export function buildIntegralZeroProblem() {
  const sbox = LINEAR_SBOX; // 4-bit bijection: XOR of all 16 outputs == 0!
  const chips = [
    { id: 0, name: 'CHIP-A // 1R-SPN', balanced: true, fn: x => (sbox[(x ^ 0x5) & 0xf] ^ 0xa) & 0xf },
    { id: 1, name: 'CHIP-B // NOISE-CORE', balanced: false, fn: x => ((sbox[(x ^ 0x3) & 0xf] + (x & 3)) ^ 0x7) & 0xf },
    { id: 2, name: 'CHIP-C // 2R-BIJECT', balanced: true, fn: x => (sbox[(sbox[(x ^ 0x9) & 0xf] ^ 0x4) & 0xf] ^ 0xc) & 0xf },
    { id: 3, name: 'CHIP-D // ASYMM-CORE', balanced: false, fn: x => ((sbox[(x + 1) & 0xf] + (x & 5)) ^ 0x2) & 0xf }
  ];
  return { chips };
}

// ============================================================================
// CRT & INTEGER CUBE ROOT HELPERS (SHARED BY OP-19 & OP-20)
// ============================================================================
export function crtCombine(remainders, moduli) {
  let M = 1n;
  for (const m of moduli) M *= BigInt(m);
  let total = 0n;
  for (let i = 0; i < moduli.length; i++) {
    const mi = BigInt(moduli[i]);
    const Mi = M / mi;
    const yi = BigInt(modInv(Number(Mi % mi), Number(mi)));
    total = (total + BigInt(remainders[i]) * Mi * yi) % M;
  }
  return Number((total + M) % M);
}

export function icbrt(n) {
  const bn = BigInt(n);
  if (bn <= 0n) return 0;
  let x = BigInt(Math.round(Math.cbrt(Number(bn))));
  while ((x + 1n) ** 3n <= bn) x++;
  while (x ** 3n > bn) x--;
  return Number(x);
}

// ============================================================================
// OP-19: POHLIG-HELLMAN + CRT SMOOTH DISCRETE LOG (PILLAR II)
// ============================================================================
/**
 * Prime p = 211 has smooth group order p - 1 = 210 = 2 * 3 * 5 * 7.
 * Generator g = 2 is a primitive root mod 211! Secret x = 173.
 * Solving x mod 2, 3, 5, 7 takes only 2+3+5+7 = 17 checks instead of 210.
 */
export function buildPohligHellmanProblem() {
  const p = 211;
  const g = 2;
  const factors = [2, 3, 5, 7];
  const secretX = 173;
  const h = modPow(g, secretX, p);
  const subRemainders = factors.map(q => secretX % q);
  return { p, g, h, factors, secretX, subRemainders };
}

// ============================================================================
// OP-20: HASTAD BROADCAST RSA ATTACK (e = 3 + CRT + INTEGER CUBE ROOT)
// ============================================================================
/**
 * Real RSA broadcast with e = 3 across 3 distinct pairwise-coprime moduli N1, N2, N3
 * (all primes ≡ 2 mod 3 so gcd(3, phi(Ni)) == 1!).
 * Secret dispatch M = 1337 satisfies M^3 = 2,389,979,753 < N1 * N2 * N3 = 35,509,620,997.
 */
export function buildHastadRsaProblem() {
  const e = 3;
  const M = 1337;
  const moduli = [41 * 47, 53 * 59, 71 * 83]; // [1927, 3127, 5893]
  const ciphers = moduli.map(N => modPow(M, e, N));
  return { e, M, moduli, ciphers };
}

// ============================================================================
// OP-21: REMOTE MICROSECOND MAC TIMING SIDE-CHANNEL (PILLAR IV)
// ============================================================================
export function buildTimingOracleProblem(seed = 2049) {
  const secretHex = 'A7F3';
  const hexChars = '0123456789ABCDEF';
  let callCounter = 0;

  function measureTimeUs(guessStr) {
    callCounter++;
    const g = String(guessStr).toUpperCase().padEnd(4, '0').slice(0, 4);
    let matched = 0;
    for (let i = 0; i < 4; i++) {
      if (g[i] === secretHex[i]) matched++;
      else break;
    }
    // Deterministic realistic network jitter ±2.4 µs per probe
    const h = Math.imul(seed ^ (callCounter * 2654435761), 0x85ebca6b) >>> 0;
    const jitter = (((h & 0xff) / 255) - 0.5) * 4.8;
    const baseUs = 42.0 + matched * 22.0 + jitter;
    return Number(baseUs.toFixed(2));
  }

  return { secretHex, hexChars, measureTimeUs };
}

// ============================================================================
// OP-22: POST-QUANTUM TOY-LWE (LEARNING WITH ERRORS / ML-KEM FOUNDATIONS)
// ============================================================================
export function buildToyLweProblem(seed = 2026) {
  const q = 97;
  const secretS = [19, 43];
  const rng = mulberry32(seed);
  const samples = [];
  // Generate 12 public LWE samples (a0, a1, b) where b ≡ a0*s0 + a1*s1 + e (mod 97), e in {-1, 0, +1}
  // Ensure the first two rows have invertible determinant mod 97!
  const fixedA = [
    [17, 29],
    [41, 13]
  ];
  for (let i = 0; i < 12; i++) {
    const a0 = i < 2 ? fixedA[i][0] : (rng() % (q - 1)) + 1;
    const a1 = i < 2 ? fixedA[i][1] : (rng() % (q - 1)) + 1;
    const err = (rng() % 3) - 1; // exact tiny bounded error in {-1, 0, +1}
    const b = (((a0 * secretS[0] + a1 * secretS[1] + err) % q) + q) % q;
    samples.push([a0, a1, b]);
  }
  return { q, secretS, samples };
}

export function centeredMod(val, q) {
  let r = ((val % q) + q) % q;
  if (r > q / 2) r -= q;
  return r;
}

export function scoreLweCandidate(samples, s0, s1, q = 97) {
  let maxErr = 0;
  const residuals = samples.map(([a0, a1, b]) => {
    const r = centeredMod(b - (a0 * s0 + a1 * s1), q);
    if (Math.abs(r) > maxErr) maxErr = Math.abs(r);
    return r;
  });
  return { maxErr, residuals };
}

// ============================================================================
// OP-23: REAL MULTI-DIMENSIONAL LLL + BIASED-NONCE ECDSA HNP (PILLAR III, T4)
// ============================================================================
/**
 * Real Lenstra-Lenstra-Lovasz (LLL) lattice basis reduction for arbitrary n x m integer/float bases.
 * Exact Gram-Schmidt orthogonalization + Lovasz swap condition (delta = 0.75).
 */
export function lllReduce(inputBasis, delta = 0.75) {
  const B = inputBasis.map(row => row.map(Number));
  const n = B.length;
  const m = B[0].length;
  const dot = (u, v) => {
    let s = 0;
    for (let i = 0; i < m; i++) s += u[i] * v[i];
    return s;
  };

  function computeGS() {
    const ortho = Array.from({ length: n }, () => new Array(m).fill(0));
    const mu = Array.from({ length: n }, () => new Array(n).fill(0));
    const norm2 = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < m; c++) ortho[i][c] = B[i][c];
      for (let j = 0; j < i; j++) {
        mu[i][j] = norm2[j] === 0 ? 0 : dot(B[i], ortho[j]) / norm2[j];
        for (let c = 0; c < m; c++) ortho[i][c] -= mu[i][j] * ortho[j][c];
      }
      norm2[i] = dot(ortho[i], ortho[i]);
    }
    return { ortho, mu, norm2 };
  }

  let gs = computeGS();
  let k = 1;
  let guard = 0;
  while (k < n && guard < 4000) {
    guard++;
    for (let j = k - 1; j >= 0; j--) {
      const q = Math.round(gs.mu[k][j]);
      if (q !== 0) {
        for (let c = 0; c < m; c++) B[k][c] -= q * B[j][c];
        gs = computeGS();
      }
    }
    if (gs.norm2[k] >= (delta - gs.mu[k][k - 1] * gs.mu[k][k - 1]) * gs.norm2[k - 1]) {
      k++;
    } else {
      [B[k], B[k - 1]] = [B[k - 1], B[k]];
      gs = computeGS();
      k = Math.max(k - 1, 1);
    }
  }
  return B;
}

/**
 * Builds a real Biased-Nonce ECDSA Hidden Number Problem (HNP) instance over prime order n = 10007.
 * 4 signatures use small nonces 0 < k_i < B = 64 (n ~ 2^13.3, so ~7.3 top bits are always zero).
 * Constructs the real 6x6 Boneh-Venkatesan / Kannan HNP basis so LLL recovers private key d!
 */
export function buildBiasedNonceHnpProblem() {
  const n = 10007;
  const B = 64; // nonces fill only the low 6 bits -> 0 < k_i < 64
  const privKeyD = 6137;
  // 4 distinct biased nonces strictly < 64
  const nonces = [19, 43, 11, 52];
  const rVals = [2819, 5471, 8213, 3917];
  const zVals = [1337, 4201, 7950, 6011];
  const sigs = nonces.map((k, i) => {
    const r = rVals[i];
    const z = zVals[i];
    const s = Number((BigInt(modInv(k, n)) * (BigInt(z) + BigInt(r) * BigInt(privKeyD))) % BigInt(n));
    // Rewrite s*k ≡ z + r*d (mod n) as k ≡ u + t*d (mod n)
    const sInv = modInv(s, n);
    const t = (r * sInv) % n;
    const u = (z * sInv) % n;
    return { r, s, z, t, u, trueK: k };
  });

  // Real 6x6 Kannan / Boneh-Venkatesan HNP Lattice Basis (centered by B/2 for ultra-sharp SVP!):
  // Vector 1*row5 + d*row4 - m_i*row_i = (k0-B/2, k1-B/2, k2-B/2, k3-B/2, d*B/n, B)
  const halfB = B / 2;
  const basis = [
    [n, 0, 0, 0, 0, 0],
    [0, n, 0, 0, 0, 0],
    [0, 0, n, 0, 0, 0],
    [0, 0, 0, n, 0, 0],
    [sigs[0].t, sigs[1].t, sigs[2].t, sigs[3].t, B / n, 0],
    [sigs[0].u - halfB, sigs[1].u - halfB, sigs[2].u - halfB, sigs[3].u - halfB, 0, B]
  ];
  return { n, B, privKeyD, sigs, basis };
}

// ============================================================================
// OP-24: REAL ELLIPTIC CURVE ARITHMETIC OVER F_101 & INVALID-CURVE ATTACK
// ============================================================================
export function ecAdd(P, Q, a, p) {
  if (!P) return Q;
  if (!Q) return P;
  const [x1, y1] = P;
  const [x2, y2] = Q;
  if (x1 === x2 && ((y1 + y2) % p === 0)) return null; // Point at infinity
  let lam;
  if (x1 === x2 && y1 === y2) {
    const num = (3 * x1 * x1 + a) % p;
    const den = modInv((2 * y1) % p, p);
    if (den === 0) return null;
    lam = ((num * den) % p + p) % p;
  } else {
    const num = ((y2 - y1) % p + p) % p;
    const den = modInv(((x2 - x1) % p + p) % p, p);
    if (den === 0) return null;
    lam = ((num * den) % p + p) % p;
  }
  const x3 = ((lam * lam - x1 - x2) % p + p) % p;
  const y3 = ((lam * (x1 - x3) - y1) % p + p) % p;
  return [x3, y3];
}

export function ecMul(k, P, a, p) {
  let R = null;
  let Q = P;
  let n = k;
  while (n > 0) {
    if (n & 1) R = ecAdd(R, Q, a, p);
    Q = ecAdd(Q, Q, a, p);
    n >>>= 1;
  }
  return R;
}

export function ecPointOrder(P, a, p, maxOrd = 150) {
  let Q = P;
  for (let k = 1; k <= maxOrd; k++) {
    if (!Q) return k;
    Q = ecAdd(Q, P, a, p);
  }
  return 0;
}

/**
 * Real Elliptic Curve E: y^2 = x^3 + 2x + 44 (mod 101), which has PRIME order #E = 109
 * (so the honest curve offers no small subgroups to Pohlig-Hellman).
 * Notice ecAdd/ecMul never use b!
 * We automatically discover 3 real invalid-curve POINTS of small prime order q in {3, 5, 7}
 * on curves y^2 = x^3 + 2x + b' (mod 101) with b' = 13, 77, 49 (curve orders 102, 115, 91).
 * CRT then gives d mod 105 = 3 * 5 * 7. That pins d down only because d = 79 < 105; a real attack
 * keeps collecting small-order points until the product of the q_i exceeds the group order (109).
 */
export function buildInvalidCurveProblem() {
  const p = 101;
  const a = 2;
  const bReal = 44;
  const secretD = 79; // 0 <= d < 105 = 3 * 5 * 7 (< #E = 109)
  const targetOrders = [3, 5, 7];
  const probes = [];

  for (const ord of targetOrders) {
    let found = null;
    for (let x = 1; x < p && !found; x++) {
      for (let y = 1; y < p && !found; y++) {
        const bPrime = (((y * y - (x * x * x + a * x)) % p) + p) % p;
        if (bPrime === bReal) continue;
        if (ecPointOrder([x, y], a, p, ord + 2) === ord) {
          const Q = ecMul(secretD, [x, y], a, p);
          found = { ord, bPrime, P: [x, y], Q, trueMod: secretD % ord };
        }
      }
    }
    probes.push(found);
  }
  return { p, a, bReal, secretD, probes };
}

// ============================================================================
// OP-25: AUTOMATED 3-ROUND SPECK32/64 DIFFERENTIAL TRAIL SEARCH (SAT / MILP)
// ============================================================================
/**
 * Exact Lipmaa-Moriai (2001) additive differential weight -log2(xdp+(da, db -> dc)) for 16-bit words.
 * Returns Infinity if impossible, else exact integer bit-weight in 0..15.
 */
export function xdpAddWeight16(da, db, dc) {
  const mask = 0xffff;
  // eq(a, b, c) = (~a ^ b) & (~a ^ c) has bit i = 1 iff a_i == b_i == c_i
  const eq = (~da ^ db) & (~da ^ dc) & mask;
  // Standard Lipmaa-Moriai validity condition: shifted eq << 1 must force da^db^dc^da_prev == 0 on equal bits
  const shiftEq = (eq << 1) & mask;
  const xorAll = (da ^ db ^ dc) & mask;
  // Bit 0: no carry in, so (da ^ db ^ dc) & 1 must be 0
  if (xorAll & 1) return Infinity;
  // For bits 1..15: where prev bits were equal (shiftEq bit i == 1), carry is deterministic == da_{i-1}
  const prevCarry = (da << 1) & mask;
  if ((shiftEq & (xorAll ^ prevCarry)) !== 0) return Infinity;
  // Weight = number of bits i in 0..14 where NOT (da_i == db_i == dc_i)
  const active = (~eq) & 0x7fff;
  return hammingWeight(active);
}

/**
 * Evaluates the greedy minimum-weight 3-round Speck32/64 differential trail starting from
 * single-bit left-word input difference (dx0, 0x0000) across all 16 bits b = 0..15.
 * Discovers why Δ0 = (0x0040, 0x0000) (bit 6 -> ROR7 = 0x8000 MSB!) is the unique minimum-weight optimum!
 */
export function evaluateSpeck3SingleBitTrail(bitIdx) {
  const dx0 = (1 << bitIdx) & 0xffff;
  const dy0 = 0;

  // Round 1: ROR7(dx0) + dy0 -> dc1 (minimal weight dc1 = ROR7(dx0) ^ dy0 since dy0 == 0!)
  const a1 = ror16(dx0, 7);
  const w1 = xdpAddWeight16(a1, dy0, a1); // 0 if a1 == 0x8000 (bit 6!), else 1
  const dx1 = a1;
  const dy1 = rol16(dy0, 2) ^ dx1; // = dx1

  // Round 2: a2 = ROR7(dx1), b2 = dy1; minimal weight dc2 = a2 ^ b2 (zero carry propagation!)
  const a2 = ror16(dx1, 7);
  const b2 = dy1;
  const dx2 = (a2 ^ b2) & 0xffff;
  const w2 = xdpAddWeight16(a2, b2, dx2);
  const dy2 = (rol16(dy1, 2) ^ dx2) & 0xffff;

  // Round 3: a3 = ROR7(dx2), b3 = dy2; minimal weight dc3 = a3 ^ b3
  const a3 = ror16(dx2, 7);
  const b3 = dy2;
  const dx3 = (a3 ^ b3) & 0xffff;
  const w3 = xdpAddWeight16(a3, b3, dx3);
  const dy3 = (rol16(dy2, 2) ^ dx3) & 0xffff;

  return {
    bitIdx,
    dx0,
    rounds: [
      { dx: dx0, dy: dy0, w: 0 },
      { dx: dx1, dy: dy1, w: w1 },
      { dx: dx2, dy: dy2, w: w2 },
      { dx: dx3, dy: dy3, w: w3 }
    ],
    totalWeight: w1 + w2 + w3
  };
}

export function buildSatTrailProblem() {
  const trails = Array.from({ length: 16 }, (_, b) => evaluateSpeck3SingleBitTrail(b));
  let best = trails[0];
  for (const t of trails) if (t.totalWeight < best.totalWeight) best = t;
  return { trails, bestBit: best.bitIdx, bestDx0: best.dx0, bestWeight: best.totalWeight };
}

// ============================================================================
// OP-26: PAPER 2 FORMAL ALGEBRAIC PROOF AUDIT (LEAN 4 IDENTITIES)
// ============================================================================
export function verifyPaper2Theorems() {
  // Theorem 1: Pair-Fold Cancellation — forall x, y, k in 0..15: (x^k)^(y^k) == x^y
  let thm1 = true;
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      for (let k = 0; k < 16; k++) {
        if (((x ^ k) ^ (y ^ k)) !== (x ^ y)) thm1 = false;
      }
    }
  }

  // Theorem 2: MSB Twin-Key Symmetry mod 256 — ((a ^ 0x80) + b) & 0xFF == ((a + b) & 0xFF) ^ 0x80
  let thm2 = true;
  for (let a = 0; a < 256; a++) {
    for (let b = 0; b < 256; b++) {
      if ((((a ^ 0x80) + b) & 0xff) !== (((a + b) & 0xff) ^ 0x80)) thm2 = false;
    }
  }

  // Theorem 3: Walsh-Hadamard XOR-Convolution Identity (exact match vs brute force on 16-point slice)
  const H = [3, 1, 0, 5, 2, 0, 4, 1, 0, 2, 1, 7, 0, 1, 3, 2];
  const T = [1, 4, 2, 0, 3, 1, 0, 2, 5, 0, 1, 2, 1, 0, 3, 1];
  const fast = walshXorConvolve(H, T);
  let thm3 = true;
  for (let k = 0; k < 16; k++) {
    let exact = 0;
    for (let c = 0; c < 16; c++) exact += H[c] * T[c ^ k];
    if (Math.abs(fast[k] - exact) > 1e-6) thm3 = false;
  }

  return { thm1, thm2, thm3, allProven: thm1 && thm2 && thm3 };
}

// ============================================================================
// OP-27: MEET-IN-THE-MIDDLE ON DOUBLE ENCRYPTION (DIFFIE–HELLMAN 1977 · MERKLE–HELLMAN 1981)
// ============================================================================
/**
 * NANO16: a real, invertible toy block cipher — 16-bit block (two 8-bit words), 12-bit key,
 * 6 Speck-style ARX rounds: x = ((x >>> 7) + y) ⊕ rk;  y = (y <<< 2) ⊕ x.
 * Round keys: rk_i = (ROT12(k, 5i mod 12) & 0xFF) ⊕ i.
 * Double encryption C = E_k2(E_k1(P)) has a 24-bit key: brute force 2²⁴ trials,
 * meet-in-the-middle 2·2¹² cipher calls plus a 4,096-entry table.
 */
const NANO_ROUNDS = 6;
function rot12(k, r) {
  return r === 0 ? k & 0xfff : ((k << r) | (k >>> (12 - r))) & 0xfff;
}
export function nanoRoundKeys(k) {
  return Array.from({ length: NANO_ROUNDS }, (_, i) => (rot12(k & 0xfff, (5 * i) % 12) & 0xff) ^ i);
}
export function nanoEncrypt(p, k) {
  let x = (p >>> 8) & 0xff, y = p & 0xff;
  for (const rk of nanoRoundKeys(k)) {
    x = ((ror8(x, 7) + y) & 0xff) ^ rk;
    y = rol8(y, 2) ^ x;
  }
  return ((x << 8) | y) & 0xffff;
}
export function nanoDecrypt(c, k) {
  let x = (c >>> 8) & 0xff, y = c & 0xff;
  const rks = nanoRoundKeys(k);
  for (let i = NANO_ROUNDS - 1; i >= 0; i--) {
    y = ror8(y ^ x, 2);
    x = rol8(((x ^ rks[i]) - y) & 0xff, 7);
  }
  return ((x << 8) | y) & 0xffff;
}

/** Forward table (middle value -> list of k1) and pair-1 collisions (k1, k2), plus the pair-2 filter. */
export function mitmAttack(P1, C1, P2, C2) {
  const fwd = new Map();
  for (let k1 = 0; k1 < 4096; k1++) {
    const m = nanoEncrypt(P1, k1);
    if (!fwd.has(m)) fwd.set(m, []);
    fwd.get(m).push(k1);
  }
  const candidates = [];
  for (let k2 = 0; k2 < 4096; k2++) {
    const m = nanoDecrypt(C1, k2);
    const hit = fwd.get(m);
    if (hit) for (const k1 of hit) candidates.push({ k1, k2, mid: m });
  }
  const survivors = candidates.filter(cd => nanoEncrypt(nanoEncrypt(P2, cd.k1), cd.k2) === C2);
  return { fwdDistinct: fwd.size, candidates, survivors };
}

export function buildMitmProblem() {
  const k1 = 0x5a3;
  const k2 = 0xc17;
  const P1 = 0x4e53; // "NS"
  const P2 = 0x2d57; // "-W"
  const C1 = nanoEncrypt(nanoEncrypt(P1, k1), k2);
  const C2 = nanoEncrypt(nanoEncrypt(P2, k1), k2);
  const atk = mitmAttack(P1, C1, P2, C2);
  return {
    k1, k2, P1, C1, P2, C2,
    keyBits: 12,
    blockBits: 16,
    fwdDistinct: atk.fwdDistinct,
    candidateCount: atk.candidates.length,
    expectedCandidates: 256, // 2^24 key pairs / 2^16 possible ciphertexts
    survivors: atk.survivors.map(s => [s.k1, s.k2])
  };
}

// ============================================================================
// OP-28: WIENER'S CONTINUED-FRACTION ATTACK ON SMALL-d RSA (WIENER 1990)
// ============================================================================
export function continuedFraction(num, den) {
  const terms = [];
  let a = num, b = den;
  while (b !== 0) {
    const q = Math.floor(a / b);
    terms.push(q);
    [a, b] = [b, a - q * b];
  }
  return terms;
}

export function convergents(terms) {
  const out = [];
  let h0 = 1, h1 = terms[0], k0 = 0, k1 = 1;
  out.push([h1, k1]);
  for (let i = 1; i < terms.length; i++) {
    const h = terms[i] * h1 + h0;
    const k = terms[i] * k1 + k0;
    out.push([h, k]);
    h0 = h1; h1 = h; k0 = k1; k1 = k;
  }
  return out;
}

/**
 * Tests a convergent k/d: integral φ = (e·d − 1)/k and integer roots of x² − s·x + N with s = N − φ + 1.
 * Wrong convergents can give a huge Δ (beyond 2^53), so φ, s, Δ and ⌊√Δ⌋ are computed exactly with BigInt.
 * Returned φ / s are Numbers when exact; disc / root are decimal strings; sqrtApprox is ⌊√Δ⌋ + frac (display only).
 */
export function wienerTest(e, N, k, d) {
  const row = { k, d, rem: null, phi: null, s: null, disc: null, root: null, sqrtApprox: null, square: false, p: null, q: null };
  if (k === 0) return row;
  const E = BigInt(e), NN = BigInt(N), K = BigInt(k), D = BigInt(d);
  const ed1 = E * D - 1n;
  row.rem = Number(ed1 % K);
  if (row.rem !== 0) return row;
  const phi = ed1 / K;
  const s = NN - phi + 1n;
  const disc = s * s - 4n * NN;
  row.phi = Number(phi); row.s = Number(s); row.disc = disc.toString();
  if (disc < 0n) return row;
  let r = BigInt(Math.floor(Math.sqrt(Number(disc))));
  while (r * r > disc) r--;
  while ((r + 1n) * (r + 1n) <= disc) r++;
  row.root = r.toString();
  const rem = disc - r * r;
  row.sqrtApprox = Number(r) + Number(rem) / (2 * Number(r) + 1);
  if (rem === 0n && (s - r) % 2n === 0n) {
    const pp = (s - r) / 2n, qq = (s + r) / 2n;
    if (pp * qq === NN) { row.square = true; row.p = Number(pp); row.q = Number(qq); }
  }
  return row;
}

export function buildWienerProblem() {
  // Balanced primes q < p < 2q, N ≈ 2^40.4; d = 263 < N^(1/4)/3 ≈ 366.8.
  // Every product stays below 2^53 (e·d ≈ 3.4·10^14, s² ≈ 6·10^12), so plain JS/Python-runner numbers are exact.
  const p = 1048601;
  const q = 1398269;
  const N = p * q; // 1,466,226,271,669
  const phi = (p - 1) * (q - 1);
  const d = 263;
  const e = modInv(d, phi); // 1,276,673,976,727
  const terms = continuedFraction(e, N);
  const convs = convergents(terms);
  const rows = convs.map(([k, dd], i) => ({ i, a: terms[i], ...wienerTest(e, N, k, dd) }));
  const hitIdx = rows.findIndex(r => r.square && r.p * r.q === N);
  return { p, q, N, phi, d, e, terms, rows, hitIdx, wienerBound: Math.pow(N, 0.25) / 3 };
}

// ============================================================================
// OP-29: BLEICHENBACHER (1998) PKCS#1 v1.5 PADDING ORACLE ON A 42-BIT RSA MODULUS
// ============================================================================
function bigModPow(b, e, m) {
  let r = 1n;
  b %= m;
  while (e > 0n) {
    if (e & 1n) r = (r * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return r;
}
function bigCeil(a, b) {
  const q = a / b;
  return a % b !== 0n && (a > 0n) === (b > 0n) ? q + 1n : q;
}
function bigFloor(a, b) {
  const q = a / b;
  return a % b !== 0n && (a > 0n) !== (b > 0n) ? q - 1n : q;
}

/** Step 3: narrow every interval [a, b] of M with a fresh conforming s (merged, sorted). */
export function bbNarrow(M, s, n, B) {
  const S = BigInt(s), N = BigInt(n), BB = BigInt(B);
  const out = [];
  for (const [a0, b0] of M) {
    const a = BigInt(a0), b = BigInt(b0);
    const rLo = bigCeil(a * S - 3n * BB + 1n, N);
    const rHi = bigFloor(b * S - 2n * BB, N);
    for (let r = rLo; r <= rHi; r++) {
      const lo = bigCeil(2n * BB + r * N, S);
      const hi = bigFloor(3n * BB - 1n + r * N, S);
      const na = a > lo ? a : lo;
      const nb = b < hi ? b : hi;
      if (na <= nb) out.push([na, nb]);
    }
  }
  out.sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0));
  const merged = [];
  for (const iv of out) {
    const last = merged[merged.length - 1];
    if (last && iv[0] <= last[1] + 1n) { if (iv[1] > last[1]) last[1] = iv[1]; }
    else merged.push([iv[0], iv[1]]);
  }
  return merged.map(([a, b]) => [Number(a), Number(b)]);
}
/** Step 2c: smallest r = ⌈2(b·s − 2B)/n⌉. */
export function bbRMin(a, b, s, n, B) {
  return Number(bigCeil(2n * (BigInt(b) * BigInt(s) - 2n * BigInt(B)), BigInt(n)));
}
/** Step 2c: for a given r, the s window [⌈(2B + r·n)/b⌉, ⌊(3B − 1 + r·n)/a⌋]. */
export function bbSWindow(a, b, r, n, B) {
  const R = BigInt(r), N = BigInt(n), BB = BigInt(B);
  return [Number(bigCeil(2n * BB + R * N, BigInt(b))), Number(bigFloor(3n * BB - 1n + R * N, BigInt(a)))];
}

/** Runs one oracle search for the next conforming s (step 2a, 2b or 2c depending on M). */
export function bbFindNextS(M, sPrev, n, B, oracle) {
  if (sPrev === null) {
    let s = Number(bigCeil(BigInt(n), 3n * BigInt(B)));
    while (!oracle(s)) s++;
    return { s, step: '2a' };
  }
  if (M.length > 1) {
    let s = sPrev + 1;
    while (!oracle(s)) s++;
    return { s, step: '2b' };
  }
  const [a, b] = M[0];
  let r = bbRMin(a, b, sPrev, n, B);
  for (;;) {
    const [lo, hi] = bbSWindow(a, b, r, n, B);
    for (let s = lo; s <= hi; s++) if (oracle(s)) return { s, step: '2c', r };
    r++;
  }
}

export function buildBleichenbacherProblem() {
  const p = 2097169n;
  const q = 2621459n;
  const nB = p * q; // 5,497,642,549,571 ≈ 2^42.3 → k = 6 bytes
  const e = 65537n;
  const dPriv = BigInt(modInvBig(e, (p - 1n) * (q - 1n)));
  const k = 6;
  const B = 2 ** (8 * (k - 2)); // 2^32
  // PKCS#1 v1.5 block: 00 02 | PS (1 nonzero byte) | 00 | "OK"
  const mBytes = [0x00, 0x02, 0x5c, 0x00, 0x4f, 0x4b];
  const m = mBytes.reduce((acc, b) => acc * 256 + b, 0);
  const c = bigModPow(BigInt(m), e, nB);
  let queries = 0;
  // Conformance oracle: decrypt c·s^e and report whether the block starts 00 02 (i.e. 2B ≤ m·s mod n < 3B).
  function conforming(s) {
    queries++;
    const x = bigModPow((c * bigModPow(BigInt(s), e, nB)) % nB, dPriv, nB);
    return x >= 2n * BigInt(B) && x < 3n * BigInt(B);
  }
  return {
    n: Number(nB), e: 65537, k, B, c: Number(c), m, mBytes, message: 'OK',
    conforming,
    queryCount: () => queries,
    resetQueries: () => { queries = 0; }
  };
}

function modInvBig(a, m) {
  let t = 0n, nt = 1n, r = m, nr = a % m;
  while (nr !== 0n) {
    const qq = r / nr;
    [t, nt] = [nt, t - qq * nt];
    [r, nr] = [nr, r - qq * nr];
  }
  return t < 0n ? t + m : t;
}
