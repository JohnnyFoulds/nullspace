#!/usr/bin/env node
// Headless cross-check of the optional full-CPython runner (web/js/fullPython.js) against the fast
// transpiling runner (web/js/pythonRunner.js). NOT part of `make test`: it needs network access
// (Pyodide comes from cdn.jsdelivr.net) and a running Chrome.
//
// Usage (Node >= 22, no npm deps — uses the built-in fetch and WebSocket):
//   1. serve the game:   python3 -m http.server 8085 --bind 127.0.0.1 --directory web
//   2. start Chrome:     "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
//                          --headless=new --remote-debugging-port=9334 \
//                          --user-data-dir=/tmp/ns-pyodide about:blank &
//   3. run:              node tools/verify_full_python.mjs 9334 [http://127.0.0.1:8085/]
//
// The script opens the game page in a new tab, dynamically imports /js/fullPython.js,
// /js/pythonRunner.js, /js/contracts.js and /js/crypto.js inside the page, builds the same env each
// op gets in main.js (oracle submissions are recorded instead of touching the UI), runs every
// contract's starterPython (plus the daily bounty) through BOTH runners and compares submissions.
// It also checks big-int exactness, tracebacks and the infinite-loop guard. Exit code 1 on mismatch.

const port = process.argv[2];
const pageUrl = process.argv[3] || 'http://127.0.0.1:8085/';
if (!port) {
  console.error('usage: node tools/verify_full_python.mjs <chrome-remote-debugging-port> [page-url]');
  process.exit(2);
}

// --------------------------------------------------------------------------------------------
// Runs INSIDE the page (serialised with Function.prototype.toString).
async function pageHarness() {
  // Make sure an old service-worker cache cannot serve a stale fullPython.js.
  if (self.caches) for (const k of await caches.keys()) await caches.delete(k);
  const bust = `?t=${Date.now()}`;
  const full = await import(`/js/fullPython.js${bust}`);
  const { runPythonExploit } = await import('/js/pythonRunner.js');
  const { CONTRACTS, CONTRACT_ORDER, buildDailyContract } = await import('/js/contracts.js');
  const { exactAddDiffProbability8, SPECK4_BIT_PROBS } = await import('/js/crypto.js');

  const statuses = [];
  const t0 = performance.now();
  await full.preloadFullPython(s => statuses.push(s));
  const loadMs = Math.round(performance.now() - t0);

  // env factories mirror main.js executePython(); each returns { env, subs } where subs records
  // every oracle submission in call order.
  const make = {
    xor: d => rec(s => ({ cipher: [...d.cipher], oracle: { submit: k => s.push(k & 0xff) } })),
    stream: d => rec(s => ({ cipher: [...d.cipher], oracle: { submit: (a, b) => s.push([a & 0xff, b & 0xff]) } })),
    carry: () => rec(s => ({ oracle: { test_add_diff: dx => exactAddDiffProbability8(dx).probability, submit: dx => s.push(dx & 0xff) } })),
    speck: d => rec(s => ({ x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1, oracle: { submit: k => s.push(k & 0xffff) } })),
    trail: d => rec(s => ({ low_mask: d.lowMask, oracle: { get_pairs: n => d.pairs.slice(0, Math.min(n, d.pairs.length)), submit: k => s.push(k & 0xffff) } })),
    bayes: d => rec(s => ({ bit_probs: [...SPECK4_BIT_PROBS], oracle: { channel_count: d.channels.length, get_channel_pairs: id => d.channels[id].pairs, classify: (id, r) => s.push([id, Boolean(r)]) } })),
    walsh: d => rec(s => ({ H: [...d.H], T: [...d.T], oracle: { submit: k => s.push(k & 0xff) } })),
    linear: d => rec(s => ({ sbox: [...d.sbox], samples: d.samples.map(p => [...p]), oracle: { submit: (a, b, kp) => s.push([a, b, kp]) } })),
    cpa: d => rec(s => ({ plaintexts: [...d.plaintexts], traces: [...d.traces], sbox: [...d.sbox], oracle: { submit: k => s.push(k & 0x3f) } })),
    lattice: d => rec(s => ({ b1: [...d.initialB1], b2: [...d.initialB2], oracle: { submit: (v1, v2) => s.push([v1, v2]) } })),
    bsgs: d => rec(s => ({ p: d.p, g: d.g, h: d.h, oracle: { submit: x => s.push(x) } })),
    bellcore: d => rec(s => ({ N: d.N, e: d.e, msg: d.msg, sig_valid: d.sigValid, sig_fault: d.sigFault, oracle: { submit: (p, q) => s.push([p, q]) } })),
    audit: () => rec(s => ({ oracle: { submit_audit: (id, pr) => s.push([id, pr]) } })),
    ecb: d => rec(s => ({ blocks: [...d.blocks], oracle: { submit: x => s.push(x) } })),
    cbc: d => rec(s => ({ iv: [...d.iv], oracle: { check_padding: iv => { s.queries = (s.queries || 0) + 1; return d.checkPadding(iv); }, submit: t => s.push(String(t)) } })),
    fermat: d => rec(s => ({ N: d.N, oracle: { submit: (p, q) => s.push([p, q]) } })),
    ecdsa: d => rec(s => ({ n: d.n, r: d.r, z1: d.z1, s1: d.s1, z2: d.z2, s2: d.s2, oracle: { submit: (k, x) => s.push([k, x]) } })),
    integral: d => rec(s => ({ oracle: { chip_count: d.chips.length, eval_chip: (c, x) => d.chips[c].fn(x & 0xf), flag: (c, b) => s.push([c, Boolean(b)]) } })),
    pohlig: d => rec(s => ({ p: d.p, g: d.g, h: d.h, factors: [...d.factors], oracle: { submit: x => s.push(x) } })),
    hastad: d => rec(s => ({ moduli: [...d.moduli], ciphers: [...d.ciphers], oracle: { submit: x => s.push(x) } })),
    timing: d => rec(s => ({ hex_chars: d.hexChars, oracle: { measure_us: g => d.measureTimeUs(g), submit: t => s.push(String(t).toUpperCase()) } })),
    lwe: d => rec(s => ({ q: d.q, samples: d.samples.map(r => [...r]), oracle: { submit: (a, b) => s.push([a, b]) } })),
    hnp: d => rec(s => ({ n: d.n, B: d.B, basis: d.basis.map(r => [...r]), sigs: d.sigs.map(x => ({ ...x })), oracle: { submit: x => s.push(x) } })),
    ecc: d => rec(s => ({ p: d.p, a: d.a, probes: d.probes.map(pr => ({ ord: pr.ord, P: [...pr.P], Q: pr.Q ? [...pr.Q] : null })), oracle: { submit: x => s.push(x) } })),
    sattrail: () => rec(s => ({ oracle: { submit: (dx, w) => s.push([dx & 0xffff, w]) } })),
    lean: () => rec(s => ({ oracle: { submit_qed: (a, b, c) => s.push([a, b, c]) } }))
  };
  function rec(build) { const subs = []; return { env: build(subs), subs }; }

  const cases = CONTRACT_ORDER.map(id => ({ id, src: CONTRACTS[id].starterPython, factory: () => make[id](CONTRACTS[id].data) }));
  const daily = buildDailyContract('2026-12-12');
  cases.push({ id: 'daily', src: daily.starterPython, factory: () => make.speck(daily.data) });

  const results = [];
  for (const c of cases) {
    const a = c.factory();
    const fast = runPythonExploit(c.src, a.env);
    const b = c.factory();
    const t = performance.now();
    const fullRes = await full.runFullPython(c.src, b.env);
    const ms = Math.round(performance.now() - t);
    const same = JSON.stringify(a.subs) === JSON.stringify(b.subs) && (a.subs.queries || 0) === (b.subs.queries || 0);
    results.push({
      id: c.id, fastOk: fast.ok, fullOk: fullRes.ok, same, ms,
      fastSubs: a.subs, fullSubs: b.subs, fastOps: fast.ops, fullOps: fullRes.ops,
      lines: [fast.lines, fullRes.lines], error: fullRes.error || fast.error || null,
      fullLog: fullRes.logs.slice(-2)
    });
  }

  // Extra semantics checks
  const extras = [];
  const chk = async (name, src, pred, opts) => {
    const r = await full.runFullPython(src, {}, opts);
    extras.push({ name, pass: Boolean(pred(r)), ok: r.ok, logs: r.logs, error: r.error, ops: r.ops });
  };
  await chk('bigint exact', 'print(2**127 - 1, icbrt((10**30 + 7)**3), crt_combine([2, 3, 2], [3, 5, 7]))',
    r => r.ok && r.logs[0] === '170141183460469231731687303715884105727 1000000000000000000000000000007 23');
  await chk('traceback', 'x = 1\ndef f(v):\n    return v // 0\nf(x)\n',
    r => !r.ok && /ZeroDivisionError/.test(r.error) && /line 3/.test(r.error));
  await chk('syntax error', 'for i in range(3)\n    print(i)\n', r => !r.ok && /SyntaxError/.test(r.error));
  await chk('infinite loop guard', 'n = 0\nwhile True:\n    n += 1\n',
    r => !r.ok && /Execution limit exceeded/.test(r.error) && /line 3/.test(r.error) && !/<exec>/.test(r.error) && r.ops > 100000, { maxLines: 300000 });
  await chk('except Exception cannot swallow guard', 'while True:\n    try:\n        pass\n    except Exception:\n        pass\n',
    r => !r.ok && /Execution limit exceeded/.test(r.error), { maxLines: 200000 });
  await chk('stderr captured', 'import sys\nprint("out")\nprint("err", file=sys.stderr)\n', r => r.ok && r.logs.join('|') === 'out|err');
  await chk('fresh namespace per run', 'print("cipher" in globals(), "ror16" in globals())', r => r.ok && r.logs[0] === 'False True');
  {
    let got = null;
    const env = {
      data: { name: 'x', vals: [1, 2.5, null], nested: { k: [[1, 2]] } },
      oracle: {
        count: 3,
        echo: (...args) => { got = args; return { list: [1, [2, 3]], none: null, flag: true, f: 0.25 }; },
        boom: () => { throw new Error('oracle exploded'); }
      }
    };
    const r = await full.runFullPython([
      'r = oracle.echo((1, 2), {"a": [3]}, 2**60, 1.5, None, True, "s")',
      'print(type(r).__name__, r["list"][1][0], r["none"] is None, r["flag"] is True, r["f"])',
      'print(type(data).__name__, data["vals"], data["nested"]["k"][0][1], oracle.count + 1)',
      'try:\n    oracle.boom()\nexcept Exception as e:\n    print("caught", "oracle exploded" in str(e))'
    ].join('\n'), env);
    const pass = r.ok && r.logs[0] === 'dict 2 True True 0.25' && r.logs[1] === 'dict [1, 2.5, None] 2 4'
      && r.logs[2] === 'caught True'
      && JSON.stringify(got) === JSON.stringify([[1, 2], { a: [3] }, 2 ** 60, 1.5, null, true, 's'].map(v => (v === null ? undefined : v)));
    extras.push({ name: 'oracle bridging (args/returns/exceptions)', pass, ok: r.ok, logs: r.logs, error: r.error || JSON.stringify(got) });
  }
  const t1 = performance.now();
  await chk('warm run latency', 'print(sum(range(1000)))', r => r.ok && r.logs[0] === '499500');
  const warmMs = Math.round(performance.now() - t1);

  return { loadMs, statuses, results, extras, warmMs, loaded: full.isFullPythonLoaded() };
}

// --------------------------------------------------------------------------------------------
// Minimal Chrome DevTools Protocol client.
async function main() {
  const base = `http://127.0.0.1:${port}`;
  const target = await (await fetch(`${base}/json/new?${encodeURI(pageUrl)}`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let nextId = 1;
  const pending = new Map();
  const loaded = [];
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Page.loadEventFired') loaded.forEach(f => f());
    if (msg.method === 'Runtime.exceptionThrown') console.error('[page exception]', msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text);
  };
  const send = (method, params = {}) => new Promise(res => {
    const id = nextId++;
    pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  // Wait for the game page to be ready (it may already have loaded before Page.enable).
  const ready = await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true });
  if (ready.result?.result?.value !== 'complete') await new Promise(res => loaded.push(res));

  const t0 = Date.now();
  const r = await send('Runtime.evaluate', {
    expression: `(${pageHarness.toString()})()`,
    awaitPromise: true,
    returnByValue: true,
    timeout: 600000
  });
  await send('Page.close').catch(() => {});
  ws.close();
  fetch(`${base}/json/close/${target.id}`).catch(() => {});

  if (r.result?.exceptionDetails) {
    console.error('Harness failed:', r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    process.exit(1);
  }
  const out = r.result.result.value;
  console.log(`Pyodide load: ${out.loadMs} ms   (status: ${out.statuses.join(' → ')})`);
  console.log(`Warm tiny run: ${out.warmMs} ms   total harness: ${Date.now() - t0} ms\n`);
  let failures = 0;
  for (const x of out.results) {
    const pass = x.fastOk && x.fullOk && x.same && x.fullSubs.length > 0;
    if (!pass) failures++;
    console.log(`${pass ? '✓' : '✗'} ${x.id.padEnd(9)} full ${String(x.ms).padStart(5)} ms  ops fast=${x.fastOps} full=${x.fullOps}  submissions=${JSON.stringify(x.fullSubs)}`);
    if (!pass) {
      console.log(`    fast: ok=${x.fastOk} subs=${JSON.stringify(x.fastSubs)}`);
      console.log(`    full: ok=${x.fullOk} subs=${JSON.stringify(x.fullSubs)} error=${x.error}`);
      console.log(`    full log tail: ${JSON.stringify(x.fullLog)}`);
    }
  }
  console.log('');
  for (const e of out.extras) {
    if (!e.pass) failures++;
    console.log(`${e.pass ? '✓' : '✗'} ${e.name}${e.pass ? '' : `  ok=${e.ok} logs=${JSON.stringify(e.logs)} error=${JSON.stringify(e.error)}`}`);
  }
  console.log(`\n${failures === 0 ? 'ALL PASS' : `${failures} FAILURE(S)`}: ${out.results.length} starter scripts, ${out.extras.length} semantic checks`);
  process.exit(failures ? 1 : 0);
}

main().catch(err => { console.error(err); process.exit(1); });
