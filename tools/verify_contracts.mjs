// Automated mathematical & Python-exploit verification ("code that cannot lie")
import assert from 'node:assert/strict';
import { CONTRACTS } from '../web/js/contracts.js';
import { speck32Round, speck32InvRound, exactAddDiffProbability8 } from '../web/js/crypto.js';
import { runPythonExploit } from '../web/js/pythonRunner.js';

let xorSubmitted = null;
const r1 = runPythonExploit(CONTRACTS.xor.starterPython, {
  cipher: [...CONTRACTS.xor.data.cipher],
  oracle: { submit: k => { xorSubmitted = k & 0xff; } }
});
assert.equal(r1.ok, true, `OP-01 Python failed: ${r1.error}`);
assert.equal(xorSubmitted, CONTRACTS.xor.data.secretKey);
console.log('✓ OP-01 Ghost Broadcast verified:', r1.logs.join(' | '), `(${r1.ops} ops)`);

let carrySubmitted = null;
const r2 = runPythonExploit(CONTRACTS.carry.starterPython, {
  oracle: {
    test_add_diff: dx => exactAddDiffProbability8(dx).probability,
    submit: dx => { carrySubmitted = dx & 0xff; }
  }
});
assert.equal(r2.ok, true, `OP-02 Python failed: ${r2.error}`);
assert.equal(carrySubmitted, 0x80);
assert.equal(exactAddDiffProbability8(0x01).probability, 0.5);
assert.equal(exactAddDiffProbability8(0x80).probability, 1.0);
console.log('✓ OP-02 Clockwork Carry verified: MSB 0x80 Pr=1.000, LSB 0x01 Pr=0.500');

const { x0, y0, x1, y1, secretKey } = CONTRACTS.speck.data;
const [rx, ry] = speck32InvRound(x1, y1, secretKey);
assert.equal(rx, x0);
assert.equal(ry, y0);

const [dxA] = speck32Round(x0, y0, secretKey);
const [dxB] = speck32Round(x0 ^ 0x0040, y0, secretKey);
assert.equal((dxA ^ dxB), 0x8000, 'MSB difference must pass through modular addition & XOR k0 with Pr=1');

let speckSubmitted = null;
const r3 = runPythonExploit(CONTRACTS.speck.starterPython, {
  x0, y0, x1, y1,
  oracle: { submit: k => { speckSubmitted = k & 0xffff; } }
});
assert.equal(r3.ok, true, `OP-03 Python failed: ${r3.error}`);
assert.equal(speckSubmitted, secretKey);
console.log('✓ OP-03 Glass Round (Speck32/64) verified:', r3.logs.join(' | '), `(${r3.ops} ops)`);
console.log('\nALL 3 CONTRACTS & REAL PYTHON EXPLOITS PASSED 100% VERIFICATION.');
