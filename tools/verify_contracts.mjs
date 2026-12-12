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
  walshXorConvolve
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

// 8. Daily Zero-Day Bounty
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

console.log('\nALL 7 CAMPAIGN CONTRACTS + DAILY BOUNTY + PYTHON 3 EXPLOITS PASSED 100% VERIFICATION.');
