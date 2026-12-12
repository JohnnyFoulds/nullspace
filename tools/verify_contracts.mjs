// Automated mathematical & Python-exploit verification for ALL 7 contracts + Daily Bounty
import assert from 'node:assert/strict';
import { CONTRACTS, buildDailyContract } from '../web/js/contracts.js';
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

// 14. Daily Zero-Day Bounty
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

console.log('\nALL 13 CAMPAIGN CONTRACTS + DAILY BOUNTY + PYTHON 3 EXPLOITS PASSED 100% VERIFICATION.');
