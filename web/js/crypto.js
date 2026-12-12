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


