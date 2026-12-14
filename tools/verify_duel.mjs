// Duel Mode verification: links, determinism, Python solvability, receipts and verdict ordering.
// Run standalone (`node tools/verify_duel.mjs`) or via tools/verify_contracts.mjs (make test).
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import {
  DUEL_KINDS, encodeDuel, decodeDuel, decodeDuelDetailed, duelHash, parseSeed, buildDuelContract,
  duelSecretKey, makeDuelReceipt, verifyDuelReceipt, compareReceipts, sha256HexSync, formatMs
} from '../web/js/duel.js';
import { buildForgedContract } from '../web/js/forge.js';
import { runPythonExploit } from '../web/js/pythonRunner.js';
import { hex2, hex4 } from '../web/js/crypto.js';

function solveWithPython(c) {
  let key = null;
  const d = c.data;
  let env;
  if (c.duelKind === 'xor') env = { cipher: [...d.cipher], oracle: { submit: k => { key = hex2(k & 0xff); } } };
  else if (c.duelKind === 'xor2') env = { cipher: [...d.cipher], oracle: { submit: (k0, k1) => { key = `${hex2(k0 & 0xff)},${hex2(k1 & 0xff)}`; } } };
  else if (c.duelKind === 'speck') env = { x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1, oracle: { submit: k => { key = hex4(k & 0xffff); } } };
  else env = { n: d.n, r: d.r, z1: d.z1, s1: d.s1, z2: d.z2, s2: d.s2, oracle: { submit: (k, dd) => { key = `k=${k},d=${dd}`; } } };
  const r = runPythonExploit(c.starterPython, env);
  assert.equal(r.ok, true, `${c.title} starter Python failed: ${r.error}`);
  return key;
}

export async function verifyDuel({ quiet = false } = {}) {
  const log = (...a) => { if (!quiet) console.log(...a); };
  const forgedKeys = Object.keys(buildForgedContract({ kind: 'speck' })).sort();
  const seeds = [1, 42, 999999, 0xdeadbeef, parseSeed('neon ghost')];
  let solved = 0;

  // SHA-256 fallback must match WebCrypto bit-for-bit (receipts minted on http LAN must verify on https)
  for (const msg of ['', 'abc', 'NSDUEL1|42|speck|7950|1|2|3|4|0|python|QA', 'x'.repeat(200)]) {
    const d = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(msg));
    const hex = Array.from(new Uint8Array(d), b => b.toString(16).padStart(2, '0')).join('');
    assert.equal(sha256HexSync(msg), hex, `sha256 fallback mismatch for ${JSON.stringify(msg.slice(0, 20))}`);
  }

  for (const kind of Object.keys(DUEL_KINDS)) {
    for (const seed of seeds) {
      const duel = { seed, kind, createdBy: 'qa_runner', ts: 1765000000000 };
      // link round-trip + typo detection
      const token = encodeDuel(duel);
      const back = decodeDuel(`#duel=${token}`);
      assert.deepEqual(back, { seed, kind, createdBy: 'QA_RUNNER', ts: duel.ts });
      assert.deepEqual(decodeDuel(`https://x.test/play/${duelHash(duel)}`), back);
      const flip = token[3] === 'A' ? 'B' : 'A';
      assert.equal(decodeDuel(`#duel=${token.slice(0, 3)}${flip}${token.slice(4)}`), null, 'typo in duel link must be rejected');
      assert.equal(decodeDuel(`#duel=${token.slice(0, -1)}`), null, 'truncated duel link must be rejected');
      assert.equal(decodeDuelDetailed(`#duel=${token.slice(0, -2)}zz`).ok, false);

      // both players derive identical contracts (independent builds, opponent's callsign irrelevant)
      const a = buildDuelContract(back);
      const b = buildDuelContract({ ...back, createdBy: 'SOMEONE_ELSE', ts: 0 });
      assert.deepEqual(a.data, b.data, `${kind}#${seed} players got different numbers`);
      assert.equal(a.starterPython.replace(/SOMEONE_ELSE|QA_RUNNER/g, ''), b.starterPython.replace(/SOMEONE_ELSE|QA_RUNNER/g, ''));
      assert.equal(a.id, 'forged');
      assert.equal(a.isDuel, true);
      assert.equal(a.seed, seed);
      assert.match(a.title, new RegExp(`^DUEL // .+ #${seed}$`));
      for (const k of forgedKeys) assert.ok(k in a, `${kind} duel contract missing forged field "${k}"`);
      assert.equal(a.baseMode, kind === 'xor2' ? 'stream' : kind);
      if (kind === 'xor2') assert.ok(a.data.plaintext.startsWith('ME'), 'stream dock hard-wires the "ME" crib');

      // the shipped starter Python actually breaks it and recovers the canonical key
      const key = solveWithPython(a);
      assert.equal(key, duelSecretKey(back), `${kind}#${seed} Python recovered ${key}, expected ${duelSecretKey(back)}`);
      solved++;
    }
  }
  // different seeds → different challenges
  assert.notDeepEqual(buildDuelContract({ seed: 1, kind: 'speck' }).data, buildDuelContract({ seed: 2, kind: 'speck' }).data);
  assert.equal(parseSeed('0x2A'), 42);
  assert.equal(parseSeed(' 42 '), 42);
  assert.equal(parseSeed('Neon Ghost'), parseSeed('neon ghost'));
  log(`✓ DUEL links: ${Object.keys(DUEL_KINDS).length} kinds × ${seeds.length} seeds round-trip, typos rejected, identical numbers for both players, ${solved}/${solved} solved by starter Python`);

  // receipts
  const duel = { seed: 4242, kind: 'ecdsa', createdBy: 'ALICE', ts: 1 };
  const key = duelSecretKey(duel);
  const stats = { solveMs: 61234, queries: 2, ops: 8, lines: 8, usedHints: 0, mode: 'python', player: 'alice' };
  const good = await makeDuelReceipt({ duel, ...stats, recoveredKey: key });
  assert.match(good, /^NSDUEL1\.[A-Za-z0-9_-]+$/);
  const vGood = await verifyDuelReceipt(good);
  assert.equal(vGood.ok, true, vGood.error);
  assert.deepEqual(vGood.stats, { ...stats, player: 'ALICE' });
  assert.equal((await verifyDuelReceipt(`my time: ${good} gg`)).ok, true, 'receipt should verify when pasted with chatter');
  assert.equal(await makeDuelReceipt({ duel, ...stats }), good, 'default recoveredKey is the seed-derived key');
  const wrongKey = await makeDuelReceipt({ duel, ...stats, recoveredKey: 'k=1,d=2' });
  assert.equal((await verifyDuelReceipt(wrongKey)).ok, false, 'receipt minted with the wrong key must fail');
  for (const otherKind of ['xor', 'speck', 'xor2']) {
    const other = await makeDuelReceipt({ duel: { ...duel, kind: otherKind }, ...stats, recoveredKey: key });
    assert.equal((await verifyDuelReceipt(other)).ok, false, `ECDSA key must not validate a ${otherKind} receipt`);
  }
  const body = JSON.parse(Buffer.from(good.slice(8), 'base64url').toString());
  const forge = o => `NSDUEL1.${Buffer.from(JSON.stringify(o)).toString('base64url')}`;
  assert.equal((await verifyDuelReceipt(forge({ ...body, t: 1000 }))).ok, false, 'edited time must fail');
  assert.equal((await verifyDuelReceipt(forge({ ...body, h: 0, q: 1 }))).ok, false, 'edited queries must fail');
  assert.equal((await verifyDuelReceipt(forge({ ...body, s: 4243 }))).ok, false, 'receipt moved to another seed must fail');
  assert.equal((await verifyDuelReceipt('NSDUEL1.@@@')).ok, false);
  assert.equal((await verifyDuelReceipt('hello')).ok, false);
  log('✓ DUEL receipts: SHA-256 tag verifies only with the seed-derived key; edited stats/seed/kind rejected; WebCrypto ≡ JS fallback');

  // verdict ordering: valid → hints → time → queries → ops
  const mk = (o, d = duel) => makeDuelReceipt({ duel: d, ...stats, ...o });
  const cases = [
    ['valid beats faster-but-invalid', await mk({}), wrongKey, 'A', 'valid'],
    ['invalid loses to valid', wrongKey, await mk({ solveMs: 999999 }), 'B', 'valid'],
    ['fewer hints beats faster', await mk({ usedHints: 0, solveMs: 90000 }), await mk({ usedHints: 1, solveMs: 10000 }), 'A', 'usedHints'],
    ['faster wins on equal hints', await mk({ solveMs: 50000, queries: 9 }), await mk({ solveMs: 40000, queries: 2 }), 'B', 'solveMs'],
    ['fewer queries on equal time', await mk({ queries: 2, ops: 99 }), await mk({ queries: 3, ops: 1 }), 'A', 'queries'],
    ['fewer ops last tiebreak', await mk({ ops: 9 }), await mk({ ops: 8 }), 'B', 'ops'],
    ['dead heat', await mk({}), await mk({ player: 'BOB' }), 'TIE', 'tie'],
    ['different duels → no contest', await mk({}), await mk({}, { ...duel, seed: 7 }), null, 'mismatch'],
    ['both invalid → no winner', wrongKey, 'garbage', null, 'valid']
  ];
  for (const [label, a, b, winner, decidedBy] of cases) {
    const res = await compareReceipts(a, b);
    assert.equal(res.winner, winner, `${label}: expected ${winner}, got ${res.winner} (${res.verdict.join(' / ')})`);
    assert.equal(res.decidedBy, decidedBy, `${label}: decided by ${res.decidedBy}`);
    assert.ok(res.verdict.length > 0 && res.verdict.every(v => typeof v === 'string'));
    assert.ok(Array.isArray(res.rows) && res.rows.length >= 2);
  }
  assert.equal(formatMs(61234), '1:01.234');
  log(`✓ DUEL verdicts: ${cases.length} orderings (valid → hints → time → queries → ops, mismatch, tie) correct`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await verifyDuel();
  console.log('\nDUEL MODE VERIFIED.');
}
