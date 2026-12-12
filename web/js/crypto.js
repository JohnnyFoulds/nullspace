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
