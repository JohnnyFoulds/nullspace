// Automated mathematical & Python-exploit verification for ALL 26 contracts + Cipher Forge + 60s Drill + Daily Bounty + Ontology
import assert from 'node:assert/strict';
import { CONTRACTS, CONTRACT_ORDER, buildDailyContract } from '../web/js/contracts.js';
import { OP_TAXONOMY, PILLARS, TIERS, getOpStars } from '../web/js/ontology.js';
import { encodeForgePayload, decodeForgePayload, buildForgedContract } from '../web/js/forge.js';
import { generateDrillQuestion } from '../web/js/drill.js';
import {
  speck32Round,
  speck32InvRound,
  exactAddDiffProbability8,
  scoreSpeck2Candidates,
  SPECK4_BIT_PROBS,
  computeChannelBayesLLR,
  walshXorConvolve,
  parity4,
  modPow
} from '../web/js/crypto.js';
import { runPythonExploit } from '../web/js/pythonRunner.js';

// 1. OP-01 Ghost Broadcast (Single-byte XOR)
let xorSubmitted = null;
const r1 = runPythonExploit(CONTRACTS.xor.starterPython, {
  cipher: [...CONTRACTS.xor.data.cipher],
  oracle: { submit: k => { xorSubmitted = k & 0xff; } }
});
assert.equal(r1.ok, true, `OP-01 failed: ${r1.error}`);
assert.equal(xorSubmitted, CONTRACTS.xor.data.secretKey);
console.log('✓ OP-01 Ghost Broadcast:', r1.logs.join(' | '));

// 2. OP-02 Hex Drift (2-byte repeating XOR stream split)
let streamSub = null;
const r2 = runPythonExploit(CONTRACTS.stream.starterPython, {
  cipher: [...CONTRACTS.stream.data.cipher],
  oracle: { submit: (k0, k1) => { streamSub = [k0 & 0xff, k1 & 0xff]; } }
});
assert.equal(r2.ok, true, `OP-02 failed: ${r2.error}`);
assert.deepEqual(streamSub, [CONTRACTS.stream.data.k0, CONTRACTS.stream.data.k1]);
console.log('✓ OP-02 Hex Drift:', r2.logs.join(' | '));

// 3. OP-03 Clockwork Carry (MSB free differential mod 256)
let carrySubmitted = null;
const r3 = runPythonExploit(CONTRACTS.carry.starterPython, {
  oracle: {
    test_add_diff: dx => exactAddDiffProbability8(dx).probability,
    submit: dx => { carrySubmitted = dx & 0xff; }
  }
});
assert.equal(r3.ok, true, `OP-03 failed: ${r3.error}`);
assert.equal(carrySubmitted, 0x80);
assert.equal(exactAddDiffProbability8(0x01).probability, 0.5);
assert.equal(exactAddDiffProbability8(0x80).probability, 1.0);
console.log('✓ OP-03 Clockwork Carry: MSB 0x80 Pr=1.000 verified');

// 4. OP-04 Glass Round (Real 1-Round Speck32/64)
const { x0, y0, x1, y1, secretKey } = CONTRACTS.speck.data;
const [rx, ry] = speck32InvRound(x1, y1, secretKey);
assert.equal(rx, x0);
assert.equal(ry, y0);
let speckSubmitted = null;
const r4 = runPythonExploit(CONTRACTS.speck.starterPython, {
  x0, y0, x1, y1,
  oracle: { submit: k => { speckSubmitted = k & 0xffff; } }
});
assert.equal(r4.ok, true, `OP-04 failed: ${r4.error}`);
assert.equal(speckSubmitted, secretKey);
console.log('✓ OP-04 Glass Round (Speck32/64 1R):', r4.logs.join(' | '));

// 5. OP-05 Noisy Trail (Real 2-Round Speck32/64 Differential Key Skyline)
const c5 = CONTRACTS.trail.data;
const scores48 = scoreSpeck2Candidates(c5.pairs.slice(0, 48), c5.lowMask);
assert.equal(scores48[c5.secretSlice], 48);
let trailSubmitted = null;
const r5 = runPythonExploit(CONTRACTS.trail.starterPython, {
  low_mask: c5.lowMask,
  oracle: {
    get_pairs: n => c5.pairs.slice(0, Math.min(n, c5.pairs.length)),
    submit: k => { trailSubmitted = k & 0xffff; }
  }
});
assert.equal(r5.ok, true, `OP-05 failed: ${r5.error}`);
assert.equal(trailSubmitted, c5.secretK1);
console.log('✓ OP-05 Noisy Trail (Speck32/64 2R):', r5.logs.join(' | '));

// 6. OP-06 Bayes Mirror (Real 4-Round Speck32/64 Half-Transparent LLR Distinguisher)
const c6 = CONTRACTS.bayes.data;
const preds = new Array(c6.channels.length).fill(null);
const r6 = runPythonExploit(CONTRACTS.bayes.starterPython, {
  bit_probs: [...SPECK4_BIT_PROBS],
  oracle: {
    channel_count: c6.channels.length,
    get_channel_pairs: id => c6.channels[id].pairs,
    classify: (id, isReal) => { preds[id] = Boolean(isReal); }
  }
});
assert.equal(r6.ok, true, `OP-06 failed: ${r6.error}`);
c6.channels.forEach((ch, idx) => {
  const { llr } = computeChannelBayesLLR(ch.pairs);
  assert.equal(preds[idx], ch.isReal, `Channel ${idx} misclassified (LLR=${llr})`);
});
console.log('✓ OP-06 Bayes Mirror (Speck32/64 4R): 6/6 channels classified 100% accurately');

// 7. OP-07 Black Vault // Seed 79500 (Exact 256-Point FWHT XOR-Convolution)
const c7 = CONTRACTS.walsh.data;
const S = walshXorConvolve(c7.H, c7.T);
let brute = 0;
for (let c = 0; c < 256; c++) brute += c7.H[c] * c7.T[c ^ c7.secretKey];
assert.ok(Math.abs(S[c7.secretKey] - brute) < 1e-6, 'FWHT must match brute-force XOR-convolution');
let walshSubmitted = null;
const r7 = runPythonExploit(CONTRACTS.walsh.starterPython, {
  H: [...c7.H],
  T: [...c7.T],
  oracle: { submit: k => { walshSubmitted = k & 0xff; } }
});
assert.equal(r7.ok, true, `OP-07 failed: ${r7.error}`);
assert.equal(walshSubmitted, c7.secretKey);
console.log('✓ OP-07 Black Vault (Seed 79500 FWHT):', r7.logs.join(' | '));

// 8. OP-08 Linear Echo (Matsui Linear Cryptanalysis)
const c8 = CONTRACTS.linear.data;
let linSub = null;
const r8 = runPythonExploit(CONTRACTS.linear.starterPython, {
  sbox: [...c8.sbox],
  samples: c8.samples.map(p => [...p]),
  oracle: { submit: (a, b, kp) => { linSub = { a, b, kp }; } }
});
assert.equal(r8.ok, true, `OP-08 failed: ${r8.error}`);
assert.ok(Math.abs(c8.lat[linSub.a][linSub.b]) >= 6, 'LAT bias must be >= 6/16');
assert.equal(linSub.kp, parity4(linSub.a & c8.kIn) ^ parity4(linSub.b & c8.kOut));
console.log('✓ OP-08 Linear Echo (Matsui LAT):', r8.logs.join(' | '));

// 9. OP-09 Power Pulse (CHES Correlation Power Analysis)
const c9 = CONTRACTS.cpa.data;
let cpaSub = null;
const r9 = runPythonExploit(CONTRACTS.cpa.starterPython, {
  plaintexts: [...c9.plaintexts],
  traces: [...c9.traces],
  sbox: [...c9.sbox],
  oracle: { submit: k => { cpaSub = k & 0x3f; } }
});
assert.equal(r9.ok, true, `OP-09 failed: ${r9.error}`);
assert.equal(cpaSub, c9.secretKey);
console.log('✓ OP-09 Power Pulse (CHES CPA):', r9.logs.join(' | '));

// 10. OP-10 Sheared Lattice (Lagrange-Gauss / LLL Basis Reduction)
const c10 = CONTRACTS.lattice.data;
let latSub = null;
const r10 = runPythonExploit(CONTRACTS.lattice.starterPython, {
  b1: [...c10.initialB1],
  b2: [...c10.initialB2],
  oracle: { submit: (v1, v2) => { latSub = { v1, v2 }; } }
});
assert.equal(r10.ok, true, `OP-10 failed: ${r10.error}`);
assert.equal(Math.abs(latSub.v1[0] * latSub.v2[1] - latSub.v1[1] * latSub.v2[0]), 1);
assert.ok(Math.hypot(latSub.v1[0], latSub.v1[1]) <= 1.01);
console.log('✓ OP-10 Sheared Lattice (LLL/Gauss): reduced to', JSON.stringify(latSub.v1), JSON.stringify(latSub.v2));

// 11. OP-11 Orbit Collision (Shanks BSGS Discrete Log)
const c11 = CONTRACTS.bsgs.data;
let bsgsSub = null;
const r11 = runPythonExploit(CONTRACTS.bsgs.starterPython, {
  p: c11.p, g: c11.g, h: c11.h,
  oracle: { submit: x => { bsgsSub = x; } }
});
assert.equal(r11.ok, true, `OP-11 failed: ${r11.error}`);
assert.equal(modPow(c11.g, bsgsSub, c11.p), c11.h);
console.log('✓ OP-11 Orbit Collision (Shanks BSGS):', r11.logs.join(' | '));

// 12. OP-12 Fault Line (Bellcore CRT-RSA Fault Attack)
const c12 = CONTRACTS.bellcore.data;
let bellSub = null;
const r12 = runPythonExploit(CONTRACTS.bellcore.starterPython, {
  N: c12.N, e: c12.e, msg: c12.msg, sig_valid: c12.sigValid, sig_fault: c12.sigFault,
  oracle: { submit: (p, q) => { bellSub = [p, q]; } }
});
assert.equal(r12.ok, true, `OP-12 failed: ${r12.error}`);
assert.equal(bellSub[0] * bellSub[1], c12.N);
assert.ok(bellSub[0] > 1 && bellSub[1] > 1);
console.log('✓ OP-12 Fault Line (Bellcore CRT-RSA):', r12.logs.join(' | '));

// 13. OP-13 Paper Audit (Empirical Falsification of Flawed Speck32/64 Claim)
let auditSub = null;
const r13 = runPythonExploit(CONTRACTS.audit.starterPython, {
  oracle: { submit_audit: (claimId, prob) => { auditSub = { claimId, prob }; } }
});
assert.equal(r13.ok, true, `OP-13 failed: ${r13.error}`);
assert.equal(auditSub.claimId, 2);
assert.ok(auditSub.prob > 0.42 && auditSub.prob < 0.6);
console.log('✓ OP-13 Paper Audit (Falsification):', r13.logs.join(' | '));

// 14. OP-14 ECB Ghost (ECB Block Duplicate Leakage)
const c14 = CONTRACTS.ecb.data;
let ecbSub = null;
const r14 = runPythonExploit(CONTRACTS.ecb.starterPython, {
  blocks: [...c14.blocks],
  oracle: { submit: d => { ecbSub = d; } }
});
assert.equal(r14.ok, true, `OP-14 failed: ${r14.error}`);
assert.equal(ecbSub, c14.secretDigit);
assert.equal(new Set(c14.blocks).size, 2);
console.log('✓ OP-14 ECB Ghost:', r14.logs.join(' / '));

// 15. OP-15 CBC Oracle (Vaudenay 2002 PKCS#7 Padding Oracle on 4R Speck32/64)
const c15 = CONTRACTS.cbc.data;
let cbcSub = null;
let cbcQueries = 0;
const r15 = runPythonExploit(CONTRACTS.cbc.starterPython, {
  iv: [...c15.iv],
  oracle: {
    check_padding: testIv => { cbcQueries++; return c15.checkPadding(testIv); },
    submit: text => { cbcSub = text; }
  }
});
assert.equal(r15.ok, true, `OP-15 failed: ${r15.error}`);
assert.equal(cbcSub, 'KEY');
assert.ok(cbcQueries > 0 && cbcQueries <= 1028);
console.log(`✓ OP-15 CBC Oracle (${cbcQueries} oracle queries):`, r15.logs.join(' | '));

// 16. OP-16 Close Primes (Fermat Factorization on Close RSA Primes)
const c16 = CONTRACTS.fermat.data;
let fermSub = null;
const r16 = runPythonExploit(CONTRACTS.fermat.starterPython, {
  N: c16.N,
  oracle: { submit: (p, q) => { fermSub = [p, q]; } }
});
assert.equal(r16.ok, true, `OP-16 failed: ${r16.error}`);
assert.equal(fermSub[0] * fermSub[1], c16.N);
assert.ok(fermSub[0] > 1 && fermSub[1] > 1);
console.log('✓ OP-16 Close Primes (Fermat RSA):', r16.logs.join(' | '));

// 17. OP-17 Nonce Reuse (ECDSA Repeated Nonce Private Key Recovery)
const c17 = CONTRACTS.ecdsa.data;
let ecdsaSub = null;
const r17 = runPythonExploit(CONTRACTS.ecdsa.starterPython, {
  n: c17.n, r: c17.r, z1: c17.z1, s1: c17.s1, z2: c17.z2, s2: c17.s2,
  oracle: { submit: (k, d) => { ecdsaSub = { k, d }; } }
});
assert.equal(r17.ok, true, `OP-17 failed: ${r17.error}`);
assert.equal(ecdsaSub.k, c17.reusedK);
assert.equal(ecdsaSub.d, c17.privKeyD);
console.log('✓ OP-17 Nonce Reuse (ECDSA):', r17.logs.join(' | '));

// 18. OP-18 Integral Zero (Knudsen-Wagner / Todo ALL-Set Zero-Sum Distinguisher)
const c18 = CONTRACTS.integral.data;
const intFlags = new Array(c18.chips.length).fill(null);
const r18 = runPythonExploit(CONTRACTS.integral.starterPython, {
  oracle: {
    chip_count: c18.chips.length,
    eval_chip: (cid, x) => c18.chips[cid].fn(x & 0xf),
    flag: (cid, isBal) => { intFlags[cid] = Boolean(isBal); }
  }
});
assert.equal(r18.ok, true, `OP-18 failed: ${r18.error}`);
c18.chips.forEach((ch, idx) => {
  assert.equal(intFlags[idx], ch.balanced, `Chip ${idx} misclassified`);
});
console.log('✓ OP-18 Integral Zero (Zero-Sum): 4/4 chips audited accurately');

// 19. OP-19 Smooth Orbit (Pohlig-Hellman + CRT Discrete Log)
const c19 = CONTRACTS.pohlig.data;
let phSub = null;
const r19 = runPythonExploit(CONTRACTS.pohlig.starterPython, {
  p: c19.p, g: c19.g, h: c19.h, factors: [...c19.factors],
  oracle: { submit: x => { phSub = x; } }
});
assert.equal(r19.ok, true, `OP-19 failed: ${r19.error}`);
assert.equal(phSub, c19.secretX);
assert.equal(modPow(c19.g, phSub, c19.p), c19.h);
console.log('✓ OP-19 Smooth Orbit (Pohlig-Hellman + CRT):', r19.logs.join(' | '));

// 20. OP-20 Hastad Broadcast (e = 3 RSA + CRT Cube Root)
const c20 = CONTRACTS.hastad.data;
let hsSub = null;
const r20 = runPythonExploit(CONTRACTS.hastad.starterPython, {
  moduli: [...c20.moduli], ciphers: [...c20.ciphers],
  oracle: { submit: M => { hsSub = M; } }
});
assert.equal(r20.ok, true, `OP-20 failed: ${r20.error}`);
assert.equal(hsSub, c20.M);
console.log('✓ OP-20 Hastad Broadcast (RSA e=3):', r20.logs.join(' | '));

// 21. OP-21 Timing Leak (Remote Microsecond MAC Side-Channel)
const c21 = CONTRACTS.timing.data;
let tmSub = null;
const r21 = runPythonExploit(CONTRACTS.timing.starterPython, {
  hex_chars: c21.hexChars,
  oracle: {
    measure_us: g => c21.measureTimeUs(g),
    submit: tok => { tmSub = tok; }
  }
});
assert.equal(r21.ok, true, `OP-21 failed: ${r21.error}`);
assert.equal(tmSub, c21.secretHex);
console.log('✓ OP-21 Timing Leak (MAC Side-Channel):', tmSub, 'recovered');

// 22. OP-22 Noisy LWE (Post-Quantum Learning With Errors)
const c22 = CONTRACTS.lwe.data;
let lweSub = null;
const r22 = runPythonExploit(CONTRACTS.lwe.starterPython, {
  q: c22.q, samples: c22.samples.map(r => [...r]),
  oracle: { submit: (s0, s1) => { lweSub = [s0, s1]; } }
});
assert.equal(r22.ok, true, `OP-22 failed: ${r22.error}`);
assert.deepEqual(lweSub, c22.secretS);
console.log('✓ OP-22 Noisy LWE (Post-Quantum ML-KEM):', r22.logs.join(' | '));

// 23. OP-23 Biased Nonce HNP (Real 6x6 LLL on 4 Biased ECDSA Signatures)
const c23 = CONTRACTS.hnp.data;
let hnpSub = null;
const r23 = runPythonExploit(CONTRACTS.hnp.starterPython, {
  n: c23.n, B: c23.B, basis: c23.basis.map(r => [...r]), sigs: c23.sigs.map(s => ({ ...s })),
  oracle: { submit: d => { hnpSub = d; } }
});
assert.equal(r23.ok, true, `OP-23 failed: ${r23.error}`);
assert.equal(hnpSub, c23.privKeyD);
console.log('✓ OP-23 Biased Nonce HNP (6×6 LLL):', r23.logs.join(' | '));

// 24. OP-24 Invalid Curve ECC (Small-Subgroup Confinement over F_101)
const c24 = CONTRACTS.ecc.data;
let eccSub = null;
const r24 = runPythonExploit(CONTRACTS.ecc.starterPython, {
  p: c24.p, a: c24.a, probes: c24.probes.map(pr => ({ ord: pr.ord, P: [...pr.P], Q: pr.Q ? [...pr.Q] : null })),
  oracle: { submit: d => { eccSub = d; } }
});
assert.equal(r24.ok, true, `OP-24 failed: ${r24.error}`);
assert.equal(eccSub, c24.secretD);
console.log('✓ OP-24 Invalid Curve ECC (𝔽_101): d =', eccSub, 'recovered');

// 25. OP-25 SAT Trail Forge (Automated 3-Round Speck32/64 Lipmaa-Moriai Trail Search)
const c25 = CONTRACTS.sattrail.data;
let satSub = null;
const r25 = runPythonExploit(CONTRACTS.sattrail.starterPython, {
  oracle: { submit: (dx0, w) => { satSub = { dx0: dx0 & 0xffff, w }; } }
});
assert.equal(r25.ok, true, `OP-25 failed: ${r25.error}`);
assert.equal(satSub.dx0, 0x0040);
assert.equal(satSub.w, 3);
console.log('✓ OP-25 SAT Trail Forge (3R Speck32/64):', r25.logs.join(' | '));

// 26. OP-26 Lean 4 Proof Audit (Paper 2 Core Identities Q.E.D.)
let leanSub = null;
const r26 = runPythonExploit(CONTRACTS.lean.starterPython, {
  oracle: { submit_qed: (t1, t2, t3) => { leanSub = [t1, t2, t3]; } }
});
assert.equal(r26.ok, true, `OP-26 failed: ${r26.error}`);
assert.deepEqual(leanSub, [true, true, true]);
console.log('✓ OP-26 Lean 4 Proof Audit (Paper 2):', r26.logs.join(' | '));

// 27. Cipher Forge Round-Trip (#forge= URL encoding + Python solve)
const forgeHash = `#forge=${encodeForgePayload({ kind: 'ecdsa', title: 'TEST VAULT', author: 'QA', d: 5555, k: 4444, r: 3333 })}`;
const decodedSpec = decodeForgePayload(forgeHash);
const forged = buildForgedContract(decodedSpec);
let fgSub = null;
const rf = runPythonExploit(forged.starterPython, {
  n: forged.data.n, r: forged.data.r, z1: forged.data.z1, s1: forged.data.s1, z2: forged.data.z2, s2: forged.data.s2,
  oracle: { submit: (k, d) => { fgSub = { k, d }; } }
});
assert.equal(rf.ok, true, `Cipher Forge failed: ${rf.error}`);
assert.equal(fgSub.k, 4444);
assert.equal(fgSub.d, 5555);
console.log('✓ Cipher Forge (#forge= URL + Python exploit): round-trip verified');

// 28. 60s Mathemagics & Crypto Speed-Drill Generator Check
for (let i = 0; i < 20; i++) {
  const q = generateDrillQuestion();
  assert.equal(q.options.length, 4);
  assert.ok(q.options.includes(q.answer));
}
console.log('✓ 60s Speed-Drill Generator: 20/20 randomized questions verified');

// 29. Ontology & Curriculum Integrity Check
assert.equal(CONTRACT_ORDER.length, 29);
for (const id of CONTRACT_ORDER) {
  assert.ok(CONTRACTS[id], `Missing contract ${id}`);
  const meta = OP_TAXONOMY[id];
  assert.ok(meta, `Missing OP_TAXONOMY for ${id}`);
  assert.ok(PILLARS[meta.pillar], `Invalid pillar ${meta.pillar} for ${id}`);
  assert.ok(TIERS[meta.tier], `Invalid tier ${meta.tier} for ${id}`);
  for (const req of meta.requires) assert.ok(CONTRACTS[req], `Missing prereq ${req} for ${id}`);
}
assert.equal(getOpStars('xor', { xor: true }, { xor: { breached: true, coded: true, pareto: true } }), 3);
console.log('✓ Ontology & 4D Taxonomy Integrity: 29/29 ops verified across 5 Pillars & 5 Tiers');

// 29b. Wave 4 Operations: OP-27 MITM, OP-28 Wiener RSA, OP-29 Bleichenbacher PKCS#1 v1.5 Oracle
{
  const { nanoEncrypt, nanoDecrypt, continuedFraction, convergents } = await import('../web/js/crypto.js');
  // OP-27 MITM
  const c27 = CONTRACTS.mitm.data;
  assert.equal(nanoDecrypt(nanoEncrypt(c27.P1, c27.k1), c27.k1), c27.P1);
  assert.equal(nanoEncrypt(nanoEncrypt(c27.P1, c27.k1), c27.k2), c27.C1);
  assert.equal(nanoEncrypt(nanoEncrypt(c27.P2, c27.k1), c27.k2), c27.C2);
  let mitmSub = null;
  const r27 = runPythonExploit(CONTRACTS.mitm.starterPython, {
    P1: c27.P1, C1: c27.C1, P2: c27.P2, C2: c27.C2,
    oracle: { submit: (g1, g2) => { mitmSub = [g1 & 0xfff, g2 & 0xfff]; } }
  });
  assert.equal(r27.ok, true, `OP-27 MITM failed: ${r27.error}`);
  assert.deepEqual(mitmSub, [c27.k1, c27.k2]);
  console.log('✓ OP-27 Meet in the Middle (Double NANO16):', r27.logs.join(' | '));

  // OP-28 Wiener
  const c28 = CONTRACTS.wiener.data;
  assert.equal(c28.p * c28.q, c28.N);
  assert.ok(c28.d < c28.wienerBound);
  assert.deepEqual(continuedFraction(43, 19), [2, 3, 1, 4]);
  assert.deepEqual(convergents([2, 3, 1, 4]), [[2, 1], [7, 3], [9, 4], [43, 19]]);
  let wienerSub = null;
  const r28 = runPythonExploit(CONTRACTS.wiener.starterPython, {
    N: c28.N, e: c28.e,
    oracle: { submit: (gd, gp) => { wienerSub = [gd, gp]; } }
  });
  assert.equal(r28.ok, true, `OP-28 Wiener failed: ${r28.error}`);
  assert.deepEqual(wienerSub, [c28.d, c28.p]);
  console.log('✓ OP-28 Wiener\'s Fraction (Small-d RSA):', r28.logs.join(' | '));

  // OP-29 Bleichenbacher
  const c29 = CONTRACTS.bleich.data;
  c29.resetQueries();
  let bbSub = null;
  const r29 = runPythonExploit(CONTRACTS.bleich.starterPython, {
    n: c29.n, e: c29.e, c: c29.c, k: c29.k,
    oracle: { conforming: c29.conforming, queries: c29.queryCount, submit: gm => { bbSub = gm; } }
  });
  assert.equal(r29.ok, true, `OP-29 Bleichenbacher failed: ${r29.error}`);
  assert.equal(bbSub, c29.m);
  console.log('✓ OP-29 Bleichenbacher Oracle (PKCS#1 v1.5):', r29.logs.join(' | '));
}

// 30. Daily Zero-Day Bounty
const daily = buildDailyContract('2026-12-12');
let dailySubmitted = null;
const rd = runPythonExploit(daily.starterPython, {
  x0: daily.data.x0,
  y0: daily.data.y0,
  x1: daily.data.x1,
  y1: daily.data.y1,
  oracle: { submit: k => { dailySubmitted = k & 0xffff; } }
});
assert.equal(rd.ok, true, `Daily failed: ${rd.error}`);
assert.equal(dailySubmitted, daily.data.secretKey);
console.log('✓ DAILY Zero-Day Bounty (2026-12-12):', rd.logs.join(' | '));

// 31. Python 3 semantic fidelity (real Python behaviour players will meet outside the game)
const pyCases = [
  ['print(-7 % 3)', '2'], ['print(7 % -3)', '-2'], ['print(-7 // 2)', '-4'], ['print(3 * 5 % 7)', '1'],
  ['print(2 + 10 % 4)', '4'], ['print(10 % 4 * 3)', '6'], ['k = -5\nprint((k * 3) % 11)', '7'],
  ['x = 100\nx %= 7\nprint(x)', '2'], ['a, b = 48, 18\nwhile b:\n    a, b = b, a % b\nprint(a)', '6'],
  ['print("hi" + str(5))', 'hi5'], ['print(True, None, [1, 2], "ok")', 'True None [1, 2] ok'],
  ['print(pow(3, -1, 7))', '5'], ['print(divmod(17, 5))', '[3, 2]'], ['print(f"{17 % 5} left")', '2 left'],
  ['print("key in decimal:", 5)', 'key in decimal: 5'], ['print("not found and done")', 'not found and done'],
  ['c0 = 20\nn = 0\nfor k in range(256):\n    if c0 ^ k == ord("N"):\n        n += 1\nprint(n)', '1'],
  ['print(6 & 3 == 2)', 'True'], ['print(not 3 == 4)', 'True'], ['x = 5\nprint(1 < x < 10, 1 < x < 3)', 'True False'],
  ['a = [1, 2]\nprint(3 in a, 2 in a, 3 not in a)', 'False True True'],
  ['def g(a, b):\n    while b != 0:\n        a, b = b, a % b\n    return a\nprint(g(48, 18))', '6'],
  ['if True:\n    y = 3\nprint(y)', '3'], ['for i in range(3):\n    t = i\nprint(i)', '2'],
  ['xs = [k for k in range(10) if k % 3 == 0]\nprint(xs)', '[0, 3, 6, 9]']
];
for (const [src, want] of pyCases) {
  const r = runPythonExploit(src, {});
  assert.equal(r.ok ? r.logs.join('|') : `ERR ${r.error}`, want, `Python fidelity: ${JSON.stringify(src)}`);
}
console.log(`✓ Python 3 semantic fidelity: ${pyCases.length}/${pyCases.length} (negative modulo, floor division, tuple swap, str, repr)`);

// 32. ACADEMY self-check answers recomputed independently (no answer key is trusted blindly)
{
  const { ACADEMY_ARTICLES, ACADEMY_ORDER, OP_PREREQS, checkAnswer } = await import('../web/js/academy.js');
  const { CODEX_ARTICLES } = await import('../web/js/codex.js');
  const { OP_HINTS } = await import('../web/js/hints.js');
  const { modInv: mi, gcd: g, crtCombine: crt, ecAdd: ea } = await import('../web/js/crypto.js');
  const isqrt = n => Math.floor(Math.sqrt(n));
  const py = src => runPythonExploit(src, {}).logs.join('');
  const smallestFactor = n => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return n; };
  const ord = (gg, p) => { let v = gg % p, k = 1; while (v !== 1) { v = (v * gg) % p; k++; } return k; };
  const primeFactors = n => { const f = []; for (let d = 2; d <= n; d++) while (n % d === 0) { f.push(d); n /= d; } return f; };
  const matVec = (A, s, q) => [((A[0] * s[0] + A[1] * s[1]) % q + q) % q, ((A[2] * s[0] + A[3] * s[1]) % q + q) % q];
  const popc = x => x.toString(2).split('').filter(c => c === '1').length;
  const walshDirect = f => f.map((_, a) => f.reduce((acc, v, x) => acc + v * (popc(a & x) % 2 ? -1 : 1), 0));
  const tailInt = z => { let s = 0; const n = 20000, h = (12 - z) / n; for (let i = 0; i <= n; i++) { const x = z + i * h; s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * Math.exp(-x * x / 2); } return s * h / 3 / Math.sqrt(2 * Math.PI); };
  const expected = {
    'numbers:0': 0b1101, 'numbers:1': 0x1f, 'numbers:2': 2 ** 8,
    'ascii:0': 'C'.charCodeAt(0), 'ascii:1': 'N'.charCodeAt(0),
    'python:0': Number(py('print(17 % 5)')), 'python:1': Number(py('print(6 ^ 3)')), 'python:2': Number(py('print(len(range(256)))')),
    'complexity:0': 2 ** 10, 'complexity:1': 256 + 256, 'complexity:2': 2,
    'modn:0': 29 % 6, 'modn:1': Number(py('print(-2 % 5)')), 'modn:2': (123 * 456) % 10,
    'primes:0': smallestFactor(51), 'primes:1': isqrt(97),
    'gcd:0': g(84, 36), 'gcd:1': g(17, 5),
    'modinv:0': mi(2, 9), 'modinv:1': mi(4, 11), 'modinv:2': g(6, 9) === 1 ? 'yes' : 'no',
    'modpow:0': modPow(2, 5, 7), 'modpow:1': modPow(3, 6, 7), 'modpow:2': [1, 2, 3, 4, 5, 6].find(x => modPow(3, x, 7) === 6),
    'crt:0': crt([1, 6], [3, 7]), 'crt:1': 4 * 9,
    'roots:0': isqrt(200), 'roots:1': (7 + 11) / 2,
    'probability:0': 2 ** 3, 'probability:1': Math.log2(32), 'probability:2': 16 ** 2,
    'differences:0': '0x' + (0x5a ^ 0x58).toString(16), 'differences:1': '0x' + ((0x10 ^ 0x3c) ^ 0x3c).toString(16), 'differences:2': -Math.log2(1 / 8),
    'stats:0': (4 + 8 + 9 + 3) / 4, 'stats:1': Math.sqrt(400),
    'vectors:0': 2 * 3 + 5 * -1, 'vectors:1': Math.hypot(6, 8), 'vectors:2': 2 * 3 + 3 * -2 === 0 ? 'yes' : 'no',
    'pubkey:0': modPow(2, 3, 55), 'pubkey:1': modPow(5, 2, 23),
    'hashes:0': 16 - 13, 'hashes:1': 'no', 'hashes:2': [...'A7F0'].findIndex((c, i) => c !== 'A7F3'[i]),
    'curves:0': (125 + 10 + 2) % 17, 'signatures:0': mi(10, 19),
    // groups: element orders by brute force; Lagrange via divisibility; largest prime factor of 30
    'groups:0': ord(3, 11), 'groups:1': [4, 5, 6].filter(d => 12 % d !== 0)[0], 'groups:2': Math.max(...primeFactors(30)),
    // matrices: determinant, matrix-vector product, singularity mod 97
    'matrices:0': 3 * 7 - 5 * 2, 'matrices:1': matVec([1, 2, 3, 4], [5, 6], 1e9)[0], 'matrices:2': ((2 * 2 - 4 * 1) % 97) !== 0 ? 'yes' : 'no',
    // walshprimer: direct (non-butterfly) transform, stage count, cost ratio
    'walshprimer:0': walshDirect([3, 1, 0, 2])[3], 'walshprimer:1': Math.log2(8), 'walshprimer:2': (256 * 256) / (256 * Math.log2(256)),
    // hypothesis: binomial sd, z-score, expected false positives
    'hypothesis:0': Math.sqrt(400 * 0.5 * 0.5), 'hypothesis:1': (230 - 400 * 0.5) / Math.sqrt(400 * 0.25), 'hypothesis:2': 1000 / 100,
    // contfrac: 43/19 -> [2; 3, 1, 4], 2 + 1/3 = 7/3
    'contfrac:0': Math.floor(19 / (43 % 19)), 'contfrac:1': 2 * 3 + 1, 'contfrac:2': 'euclid',
    // definitional (vocabulary) answers
    'whatis:0': 'known-plaintext', 'whatis:1': 'key', 'curves:1': 'b', 'signatures:1': 'd'
  };
  let verified = 0;
  for (const id of ACADEMY_ORDER) {
    const art = ACADEMY_ARTICLES[id];
    art.checks.forEach((c, i) => {
      const key = `${id}:${i}`;
      if (key in expected) {
        assert.ok(checkAnswer(c, String(expected[key])), `Academy ${key} answer key disagrees with recomputed ${expected[key]}`);
        verified++;
      }
    });
  }
  // worked examples quoted in the primers
  assert.equal(modPow(13, 27, 55), 7); assert.equal(modPow(7, 3, 55), 13); assert.equal((3 * 27) % 40, 1);
  assert.equal(modPow(10, 4, 23), 18); assert.equal(modPow(4, 3, 23), 18); assert.equal(modPow(5, 4, 23), 4); assert.equal(modPow(5, 3, 23), 10);
  assert.deepEqual(ea([5, 1], [5, 1], 2, 17), [6, 3]); assert.equal(modPow(5, 61, 97), 68); assert.equal(3557 * 3571, 12702047);
  assert.equal(modPow(3, 13, 7), 3); assert.equal(crt([2, 3], [3, 5]), 8); assert.equal(isqrt(1000), 31); assert.equal(1337 ** 3, 2389979753);
  // ECDSA toy algebra mod 19 (signatures primer)
  { const n = 19, r = 5, d = 7, k = 10, ki = mi(k, n); const s1 = (ki * (4 + r * d)) % n, s2 = (ki * (8 + r * d)) % n;
    assert.deepEqual([ki, s1, s2], [2, 2, 10]);
    const kr = (((4 - 8) % n + n) % n * mi(((s1 - s2) % n + n) % n, n)) % n; assert.equal(kr, 10);
    assert.equal(((((s1 * kr - 4) % n) + n) % n * mi(r, n)) % n, 7); }
  // groups primer: orders mod 7, subgroup {1,2,4}, Pohlig–Hellman toy (3^x ≡ 6 mod 7 → x = 3)
  assert.deepEqual([ord(2, 7), ord(3, 7), ord(6, 7)], [3, 6, 2]); assert.equal((3 * 5) % 7, 1);
  assert.deepEqual([1, 2, 3].map(k => modPow(2, k, 7)).sort(), [1, 2, 4]);
  for (let p = 3; p <= 61; p++) if (smallestFactor(p) === p) for (let gg = 2; gg < p; gg++) assert.equal((p - 1) % ord(gg, p), 0, `Lagrange fails for ${gg} mod ${p}?`);
  { const h = modPow(3, 3, 7); assert.equal(h, 6);
    assert.equal(modPow(h, 3, 7), 6); assert.equal(modPow(3, 3, 7), 6); // h^(6/2) = (3^3)^(x mod 2) → x mod 2 = 1
    assert.equal(modPow(h, 2, 7), 1); // h^(6/3) = 1 → x mod 3 = 0
    assert.equal(crt([1, 0], [2, 3]), 3); }
  // matrices primer: A=[[2,1],[1,3]], s=(1,2), q=97
  { const q = 97, A = [2, 1, 1, 3]; assert.deepEqual(matVec(A, [1, 2], q), [4, 7]);
    assert.equal(A[0] * A[3] - A[1] * A[2], 5); assert.equal(mi(5, q), 39); assert.equal((10 * 39) % q, 2);
    const di = mi(5, q), inv = [A[3], -A[1], -A[2], A[0]].map(x => ((x * di) % q + q) % q);
    assert.deepEqual(inv, [20, 58, 58, 78]);
    assert.deepEqual(matVec(A, [inv[0], inv[2]], q), [1, 0]); assert.deepEqual(matVec(A, [inv[1], inv[3]], q), [0, 1]);
    assert.deepEqual([20 * 4 + 58 * 7, 58 * 4 + 78 * 7], [486, 778]); assert.deepEqual(matVec(inv, [4, 7], q), [1, 2]);
    assert.deepEqual(matVec(inv, [5, 7], q), [21, 60]); assert.deepEqual(matVec(inv, [1, 0], q), [20, 58]); }
  // walshprimer: [5,3,2,4] → stage 1 [8,2,6,−2] → [14,0,2,4]; applying twice multiplies by N; 3-bit mask 111 pattern
  assert.deepEqual(walshDirect([5, 3, 2, 4]), [14, 0, 2, 4]); assert.deepEqual([5 + 3, 5 - 3, 2 + 4, 2 - 4], [8, 2, 6, -2]);
  assert.deepEqual(walshDirect([14, 0, 2, 4]), [20, 12, 8, 16]);
  assert.equal([0, 1, 2, 3, 4, 5, 6, 7].map(x => (popc(7 & x) % 2 ? '−' : '+')).join(' '), '+ − − + − + + −');
  assert.equal(2 ** 16 * 16, 1048576); assert.ok(Math.abs((2 ** 16) ** 2 / 1e9 - 4.3) < 0.05);
  { const { normalTail } = await import('../web/js/academy.js');
    // hypothesis primer: sd of 2,4,4,4,5,5,7,9 is 2; 100 fair flips σ = 5, 60 heads → z = 2; tail probabilities & impostor counts
    const d8 = [2, 4, 4, 4, 5, 5, 7, 9], mu8 = d8.reduce((a, b) => a + b) / 8;
    assert.equal(mu8, 5); assert.equal(Math.sqrt(d8.reduce((acc, x) => acc + (x - mu8) ** 2, 0) / 8), 2);
    assert.equal(Math.sqrt(100 * 0.25), 5); assert.equal((60 - 50) / 5, 2);
    assert.equal(Math.round(tailInt(2) * 1000) / 10, 2.3); assert.equal(Math.round(tailInt(3) * 10000) / 100, 0.13);
    assert.equal(Math.round(256 * tailInt(2)), 6); assert.equal(Math.round(256 * tailInt(3) * 100) / 100, 0.35);
    assert.equal(Math.round(65536 * tailInt(3)), 88); assert.ok(65536 * tailInt(4.5) < 1);
    assert.equal((2 * 8) ** 2, 256); assert.equal((3 * 8) ** 2, 576); // N = (z/(2ε))² with ε = 1/16
    for (const z of [-1, 0, 1, 2, 3, 4.5]) assert.ok(Math.abs(normalTail(z) - (z >= 0 ? tailInt(z) : 1 - tailInt(-z))) < 1e-6, `normalTail(${z})`); }
  // every link / prerequisite / hint target exists, every op has 3 hints
  for (const a of Object.values(CODEX_ARTICLES)) for (const l of a.links) assert.ok(CODEX_ARTICLES[l], `dead codex link ${a.id} -> ${l}`);
  for (const op of CONTRACT_ORDER) {
    assert.ok(OP_PREREQS[op], `missing prereqs for ${op}`);
    for (const p of OP_PREREQS[op]) assert.ok(CODEX_ARTICLES[p], `dead prereq ${op} -> ${p}`);
    assert.equal(OP_HINTS[op]?.length, 3, `${op} needs a 3-rung hint ladder`);
    for (const m of OP_HINTS[op].join(' ').matchAll(/data-codex="(\w+)"/g)) assert.ok(CODEX_ARTICLES[m[1]], `dead hint link ${op} -> ${m[1]}`);
  }
  const { PY_PRESETS } = await import('../web/js/academy.js');
  for (const pre of PY_PRESETS) { const r = runPythonExploit(pre.src, {}); assert.ok(r.ok && r.logs.length, `Python primer preset "${pre.name}" failed: ${r.error}`); }
  const total = ACADEMY_ORDER.reduce((s, id) => s + ACADEMY_ARTICLES[id].checks.length, 0);
  assert.equal(verified, total, 'every Academy self-check must be independently recomputed');
  console.log(`✓ ACADEMY: ${ACADEMY_ORDER.length} primers, ${verified}/${total} self-check answers recomputed, worked examples verified, 0 dead links, ${CONTRACT_ORDER.length}×3 hint ladders`);
}

// 33. Duel Mode (#duel= links, seeded identical challenges, Python solve, receipts, verdict ordering)
{
  const { verifyDuel } = await import('./verify_duel.mjs');
  await verifyDuel();
}

console.log('\nALL 29 CAMPAIGN CONTRACTS + CIPHER FORGE + DUEL MODE + 60s DRILL + ONTOLOGY + DAILY BOUNTY + PYTHON 3 EXPLOITS PASSED 100% VERIFICATION.');
