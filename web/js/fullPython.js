// NULLSPACE // Optional full CPython runtime (Pyodide), loaded lazily from the official jsDelivr CDN.
//
// Nothing is downloaded at page load: the ~10 MB runtime is fetched the first time a player asks
// for it (preloadFullPython / runFullPython), then reused for the rest of the session (the browser's
// HTTP cache usually keeps it across visits too).
//
// Same contract as the fast runner in pythonRunner.js:
//   runFullPython(code, env, { onStatus }) -> Promise<{ ok, logs, ops, lines, error }>
//
// Bridging
//   * env data (numbers, strings, nested arrays, plain objects) is converted to real Python values:
//     arrays -> list, plain objects -> dict, null/undefined -> None, integral numbers -> int.
//   * Any object that carries functions (the `oracle`) becomes a types.SimpleNamespace whose methods
//     are thin JS wrappers: Python arguments are converted to plain JS (list -> Array, dict -> Object,
//     big ints -> Number, as the game's oracles expect), and return values are converted back to
//     Python objects, so `for ax, ay, bx, by in oracle.get_pairs(48):` works unchanged.
//   * The helper builtins of the fast runner (ror16, speck32_round, fwht, lll_reduce, ...) are
//     re-implemented in a pure-Python prelude, so they work on arbitrary-precision ints while
//     reproducing the JS versions' results (same float arithmetic, JS Math.round semantics).
//
// Execution model
//   * Runs on the main thread via pyodide.runPythonAsync, so Python can call the JS oracle
//     synchronously. A main-thread script cannot be interrupted from outside, so a sys.settrace
//     hook counts executed lines of the player's code and aborts past a line budget (default 5M)
//     or a wall-clock budget (default 20 s, checked every 4096 lines).
//   * `ops` = number of line events executed in the player's own code (helper prelude calls count
//     as one line at the call site). It is a different, finer-grained unit than the fast runner's
//     loop ticks: expect several times larger numbers for the same script.
//   * stdout and stderr are captured into `logs` (one entry per line).
//   * On failure, `error` holds the last lines of the Python traceback (player frames only),
//     joined with '\n'.

const PYODIDE_VERSION = '0.29.5';
const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const DEFAULT_MAX_LINES = 5_000_000;
const DEFAULT_TIMEOUT_MS = 20_000;

let pyodide = null;
let fns = null; // cached PyProxies of the prelude's plumbing functions
let loading = null;
let loadMs = 0;
let runQueue = Promise.resolve();

const PRELUDE = String.raw`
import sys, math, io, time, types, traceback, ast, inspect, builtins

# ---------------------------------------------------------------- helper builtins
def _jsround(x):
    return math.floor(x + 0.5)

def ror8(v, r):
    v &= 0xFF; r &= 7
    return ((v >> r) | (v << (8 - r))) & 0xFF

def rol8(v, r):
    v &= 0xFF; r &= 7
    return ((v << r) | (v >> (8 - r))) & 0xFF

def ror16(v, r):
    v &= 0xFFFF; r &= 15
    return ((v >> r) | (v << (16 - r))) & 0xFFFF

def rol16(v, r):
    v &= 0xFFFF; r &= 15
    return ((v << r) | (v >> (16 - r))) & 0xFFFF

def speck32_round(x, y, k):
    s = (ror16(x, 7) + (y & 0xFFFF)) & 0xFFFF
    x1 = (s ^ (k & 0xFFFF)) & 0xFFFF
    y1 = (rol16(y, 2) ^ x1) & 0xFFFF
    return [x1, y1]

def speck32_inv_round(x1, y1, k):
    y0 = ror16((y1 ^ x1) & 0xFFFF, 2)
    pre = (x1 ^ (k & 0xFFFF)) & 0xFFFF
    x0 = rol16((pre - y0) & 0xFFFF, 7)
    return [x0, y0]

def peel_half_transparent(ax, ay, bx, by):
    ya = ror16((ay ^ ax) & 0xFFFF, 2)
    yb = ror16((by ^ bx) & 0xFFFF, 2)
    return (ya ^ yb) & 0xFFFF

def fwht(arr):
    a = list(arr)
    n = len(a)
    h = 1
    while h < n:
        for i in range(0, n, h * 2):
            for j in range(i, i + h):
                u, v = a[j], a[j + h]
                a[j], a[j + h] = u + v, u - v
        h *= 2
    return a

def walsh_xor_convolve(H, T):
    n = len(H)
    fH, fT = fwht(H), fwht(T)
    inv = fwht([fH[i] * fT[i] for i in range(n)])
    return [v / n for v in inv]

def parity4(n):
    x = n & 0xF
    x ^= x >> 2
    x ^= x >> 1
    return x & 1

def hamming_weight(n):
    n = int(n)
    if n < 0:
        n &= 0xFFFFFFFF
    return bin(n).count('1')

def pearson_corr(xs, ys):
    n = len(xs)
    mx = sum(xs) / n
    my = sum(ys) / n
    num = dx2 = dy2 = 0.0
    for i in range(n):
        dx = xs[i] - mx
        dy = ys[i] - my
        num += dx * dy
        dx2 += dx * dx
        dy2 += dy * dy
    den = math.sqrt(dx2 * dy2)
    return 0 if den == 0 else num / den

def gauss_step(v1, v2):
    b1, b2 = list(v1), list(v2)
    n2 = lambda v: v[0] * v[0] + v[1] * v[1]
    dot = lambda u, v: u[0] * v[0] + u[1] * v[1]
    if n2(b2) < n2(b1):
        b1, b2 = b2, b1
    mu = _jsround(dot(b1, b2) / n2(b1))
    if mu == 0:
        return [b1, b2, 0]
    b2 = [b2[0] - mu * b1[0], b2[1] - mu * b1[1]]
    if n2(b2) < n2(b1):
        b1, b2 = b2, b1
    return [b1, b2, mu]

def mod_inv(a, m):
    try:
        return pow(int(a), -1, int(m))
    except (ValueError, ZeroDivisionError):
        return 0   # same convention as the fast runner: 0 when no inverse exists

def gcd(a, b):
    return math.gcd(int(a), int(b))

def crt_combine(remainders, moduli):
    M = 1
    for m in moduli:
        M *= int(m)
    total = 0
    for r, m in zip(remainders, moduli):
        m = int(m)
        Mi = M // m
        total = (total + int(r) * Mi * mod_inv(Mi % m, m)) % M
    return total % M

def icbrt(n):
    n = int(n)
    if n <= 0:
        return 0
    x = 1 << ((n.bit_length() + 2) // 3)
    while True:
        y = (2 * x + n // (x * x)) // 3
        if y >= x:
            break
        x = y
    while (x + 1) ** 3 <= n:
        x += 1
    while x ** 3 > n:
        x -= 1
    return x

def isqrt(n):
    return math.isqrt(int(n))

def centered_mod(val, q):
    r = val % q
    if r > q / 2:
        r -= q
    return r

def lll_reduce(basis, delta=0.75):
    B = [list(row) for row in basis]
    n, m = len(B), len(B[0])
    def dot(u, v):
        s = 0
        for i in range(m):
            s += u[i] * v[i]
        return s
    def gs():
        ortho = [[0.0] * m for _ in range(n)]
        mu = [[0.0] * n for _ in range(n)]
        norm2 = [0.0] * n
        for i in range(n):
            ortho[i] = [float(c) for c in B[i]]
            for j in range(i):
                mu[i][j] = 0 if norm2[j] == 0 else dot(B[i], ortho[j]) / norm2[j]
                for c in range(m):
                    ortho[i][c] -= mu[i][j] * ortho[j][c]
            norm2[i] = dot(ortho[i], ortho[i])
        return mu, norm2
    mu, norm2 = gs()
    k, guard = 1, 0
    while k < n and guard < 4000:
        guard += 1
        for j in range(k - 1, -1, -1):
            q = _jsround(mu[k][j])
            if q != 0:
                B[k] = [B[k][c] - q * B[j][c] for c in range(m)]
                mu, norm2 = gs()
        if norm2[k] >= (delta - mu[k][k - 1] * mu[k][k - 1]) * norm2[k - 1]:
            k += 1
        else:
            B[k], B[k - 1] = B[k - 1], B[k]
            mu, norm2 = gs()
            k = max(k - 1, 1)
    return B

def ec_add(P, Q, a, p):
    if P is None:
        return Q
    if Q is None:
        return P
    x1, y1 = P
    x2, y2 = Q
    if x1 == x2 and (y1 + y2) % p == 0:
        return None
    if x1 == x2 and y1 == y2:
        num = (3 * x1 * x1 + a) % p
        den = mod_inv((2 * y1) % p, p)
    else:
        num = (y2 - y1) % p
        den = mod_inv((x2 - x1) % p, p)
    if den == 0:
        return None
    lam = (num * den) % p
    x3 = (lam * lam - x1 - x2) % p
    y3 = (lam * (x1 - x3) - y1) % p
    return [x3, y3]

def ec_mul(k, P, a, p):
    R, Q, n = None, P, int(k)
    while n > 0:
        if n & 1:
            R = ec_add(R, Q, a, p)
        Q = ec_add(Q, Q, a, p)
        n >>= 1
    return R

def xdp_weight16(da, db, dc):
    mask = 0xFFFF
    eq = (~da ^ db) & (~da ^ dc) & mask
    shift_eq = (eq << 1) & mask
    xor_all = (da ^ db ^ dc) & mask
    if xor_all & 1:
        return math.inf
    prev_carry = (da << 1) & mask
    if shift_eq & (xor_all ^ prev_carry):
        return math.inf
    return bin(~eq & 0x7FFF).count('1')

def _rot12(k, r):
    k &= 0xFFF
    return k if r == 0 else ((k << r) | (k >> (12 - r))) & 0xFFF

def nano_enc(p, k):
    x, y = (p >> 8) & 0xFF, p & 0xFF
    for i in range(6):
        rk = (_rot12(k, (5 * i) % 12) & 0xFF) ^ i
        x = ((ror8(x, 7) + y) & 0xFF) ^ rk
        y = rol8(y, 2) ^ x
    return ((x << 8) | y) & 0xFFFF

def nano_dec(c, k):
    x, y = (c >> 8) & 0xFF, c & 0xFF
    rks = [(_rot12(k, (5 * i) % 12) & 0xFF) ^ i for i in range(6)]
    for i in range(5, -1, -1):
        y = ror8(y ^ x, 2)
        x = rol8(((x ^ rks[i]) - y) & 0xFF, 7)
    return ((x << 8) | y) & 0xFFFF

def _ceil_div(a, b):
    return -(-a // b)

def bb_narrow(M, s, n, B):
    out = []
    for a, b in M:
        r_lo = _ceil_div(a * s - 3 * B + 1, n)
        r_hi = (b * s - 2 * B) // n
        for r in range(r_lo, r_hi + 1):
            lo = _ceil_div(2 * B + r * n, s)
            hi = (3 * B - 1 + r * n) // s
            na = a if a > lo else lo
            nb = b if b < hi else hi
            if na <= nb:
                out.append([na, nb])
    out.sort(key=lambda iv: iv[0])
    merged = []
    for iv in out:
        if merged and iv[0] <= merged[-1][1] + 1:
            if iv[1] > merged[-1][1]:
                merged[-1][1] = iv[1]
        else:
            merged.append(iv)
    return merged

def bb_r_min(a, b, s, n, B):
    return _ceil_div(2 * (b * s - 2 * B), n)

def bb_s_window(a, b, r, n, B):
    return [_ceil_div(2 * B + r * n, b), (3 * B - 1 + r * n) // a]

log2 = math.log2

_NS_HELPERS = {name: globals()[name] for name in (
    'ror8', 'rol8', 'ror16', 'rol16', 'speck32_round', 'speck32_inv_round', 'peel_half_transparent',
    'fwht', 'walsh_xor_convolve', 'parity4', 'hamming_weight', 'pearson_corr', 'gauss_step',
    'mod_inv', 'gcd', 'crt_combine', 'icbrt', 'isqrt', 'centered_mod', 'lll_reduce',
    'ec_add', 'ec_mul', 'xdp_weight16', 'nano_enc', 'nano_dec', 'bb_narrow', 'bb_r_min', 'bb_s_window', 'log2')}

# ---------------------------------------------------------------- sandbox plumbing
class ExecutionLimitExceeded(BaseException):
    """BaseException so a player's 'except Exception' cannot swallow the budget abort."""

_FILENAME = '<exploit>'

def _ns_new():
    ns = {'__name__': '__main__', '__builtins__': builtins}
    ns.update(_NS_HELPERS)
    return ns

def _ns_obj():
    return types.SimpleNamespace()

def _ns_list():
    return []

def _ns_dict():
    return {}

def _ns_setattr(obj, key, value):
    setattr(obj, key, value)

async def _ns_run(src, ns, max_lines, timeout_s):
    out = io.StringIO()
    count = [0]
    deadline = time.monotonic() + timeout_s

    def local(frame, event, arg):
        if event == 'line':
            count[0] += 1
            c = count[0]
            if c > max_lines:
                raise ExecutionLimitExceeded(
                    f'Execution limit exceeded ({max_lines:,} lines) - possible infinite loop')
            if (c & 4095) == 0 and time.monotonic() > deadline:
                raise ExecutionLimitExceeded(
                    f'Execution time limit exceeded ({timeout_s:g} s) - possible infinite loop')
        return local

    def tracer(frame, event, arg):
        return local if frame.f_code.co_filename == _FILENAME else None

    old_out, old_err = sys.stdout, sys.stderr
    ok, err = True, None
    try:
        sys.stdout = sys.stderr = out
        try:
            code = compile(src, _FILENAME, 'exec', flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)
        except SyntaxError as e:
            return False, out.getvalue(), 0, ''.join(traceback.format_exception_only(type(e), e)).rstrip()
        sys.settrace(tracer)
        try:
            if code.co_flags & inspect.CO_COROUTINE:
                await eval(code, ns)
            else:
                exec(code, ns)
        finally:
            sys.settrace(None)
    except BaseException as e:
        ok = False
        # keep only the player's own frames (no prelude / harness internals)
        frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == _FILENAME]
        text = ['Traceback (most recent call last):'] if frames else []
        text += [l for l in ''.join(traceback.format_list(frames)).rstrip().split('\n') if l]
        text += ''.join(traceback.format_exception_only(type(e), e)).rstrip().split('\n')
        err = '\n'.join(text[-4:])
    finally:
        sys.stdout, sys.stderr = old_out, old_err
    return ok, out.getvalue(), count[0], err
`;

function countLines(code) {
  return String(code)
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('#')).length;
}

export function isFullPythonLoaded() {
  return pyodide !== null;
}

/** Milliseconds the last successful runtime load took (0 if not loaded yet). */
export function fullPythonLoadMs() {
  return loadMs;
}

async function loadRuntime(onStatus) {
  if (pyodide) return pyodide; // already loaded: stay silent
  if (!loading) {
    loading = (async () => {
      const t0 = performance.now();
      onStatus?.('Downloading Python runtime (~10 MB, once)…');
      const mod = await import(/* webpackIgnore: true */ `${PYODIDE_BASE}pyodide.mjs`);
      const py = await mod.loadPyodide({ indexURL: PYODIDE_BASE });
      onStatus?.('Starting Python…');
      py.runPython(PRELUDE);
      fns = Object.fromEntries(['_ns_new', '_ns_obj', '_ns_list', '_ns_dict', '_ns_setattr', '_ns_run']
        .map(name => [name.slice(4), py.globals.get(name)]));
      loadMs = Math.round(performance.now() - t0);
      pyodide = py;
      return py;
    })().catch(err => {
      loading = null;
      throw err;
    });
  }
  const py = await loading;
  onStatus?.(`Python ready (CPython via Pyodide ${PYODIDE_VERSION}, loaded in ${(loadMs / 1000).toFixed(1)} s)`);
  return py;
}

export async function preloadFullPython(onStatus) {
  await loadRuntime(onStatus);
  return true;
}

// ------------------------------------------------------------------ JS <-> Python bridging
function isPlainObject(v) {
  if (v === null || typeof v !== 'object') return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

function hasFunctions(obj) {
  return Object.values(obj).some(x => typeof x === 'function');
}

// Python -> JS: plain data the game's oracles expect (Arrays, Objects, Numbers).
function toPlainJs(v, py) {
  if (v && typeof v === 'object' && (py.ffi?.PyProxy ? v instanceof py.ffi.PyProxy : typeof v.toJs === 'function')) {
    v = v.toJs({ depth: -1, dict_converter: Object.fromEntries });
  }
  return normalizeJs(v);
}

function normalizeJs(v) {
  if (typeof v === 'bigint') return Number(v);
  if (Array.isArray(v)) return v.map(normalizeJs);
  if (v instanceof Set) return new Set([...v].map(normalizeJs));
  if (v instanceof Map) return Object.fromEntries([...v].map(([k, x]) => [k, normalizeJs(x)]));
  if (isPlainObject(v)) {
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = normalizeJs(x);
    return o;
  }
  return v;
}

// JS -> Python. Returns a primitive (auto-converted by Pyodide) or a PyProxy (unwrapped when it
// reaches Python). Every PyProxy created is recorded in `owned` and destroyed after the run.
function toPython(v, py, owned) {
  if (v === null || v === undefined) return undefined;
  const t = typeof v;
  if (t === 'number' || t === 'string' || t === 'boolean' || t === 'bigint') return v;
  if (t === 'function') return wrapFunction(v, py, owned);
  if (Array.isArray(v) || ArrayBuffer.isView(v)) {
    const lst = fns.list();
    owned.push(lst);
    for (const x of v) lst.append(toPython(x, py, owned));
    return lst;
  }
  if (v instanceof Map || isPlainObject(v)) {
    const entries = v instanceof Map ? [...v] : Object.entries(v);
    if (!(v instanceof Map) && hasFunctions(v)) {
      const obj = fns.obj();
      owned.push(obj);
      for (const [k, x] of entries) fns.setattr(obj, k, toPython(x, py, owned));
      return obj;
    }
    const d = fns.dict();
    owned.push(d);
    for (const [k, x] of entries) d.set(k, toPython(x, py, owned));
    return d;
  }
  return v; // anything exotic is exposed as a JsProxy
}

function wrapFunction(fn, py, owned) {
  return (...args) => toPython(fn(...args.map(a => toPlainJs(a, py))), py, owned);
}

// ------------------------------------------------------------------ public runner
export async function runFullPython(code, env = {}, { onStatus, maxLines = DEFAULT_MAX_LINES, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const lines = countLines(code);
  let py;
  try {
    py = await loadRuntime(onStatus);
  } catch (err) {
    return { ok: false, logs: [], ops: 0, lines, error: `Could not load the Python runtime (offline?): ${err?.message || err}` };
  }

  // Serialise runs: a script that awaits must not interleave with another one.
  const job = runQueue.then(() => execute(py, code, env, lines, maxLines, timeoutMs));
  runQueue = job.catch(() => {});
  return job;
}

async function execute(py, code, env, lines, maxLines, timeoutMs) {
  const owned = [];
  let ns = null;
  let harness = null;
  let result = null;
  try {
    ns = fns.new();
    for (const [k, v] of Object.entries(env || {})) ns.set(k, toPython(v, py, owned));

    harness = fns.new();
    harness.set('_src', String(code));
    harness.set('_ns', ns);
    harness.set('_max', maxLines);
    harness.set('_timeout', timeoutMs / 1000);
    harness.set('_ns_run', fns.run);
    result = await py.runPythonAsync('await _ns_run(_src, _ns, _max, _timeout)', { globals: harness });
    const [ok, out, ops, error] = result.toJs();
    const logs = String(out).split('\n');
    if (logs.length && logs[logs.length - 1] === '') logs.pop();
    return ok
      ? { ok: true, logs, ops, lines }
      : { ok: false, logs, ops, lines, error: String(error) };
  } catch (err) {
    return { ok: false, logs: [], ops: 0, lines, error: err?.message || String(err) };
  } finally {
    result?.destroy?.();
    if (ns) { try { ns.clear(); } catch { /* already gone */ } ns.destroy(); }
    if (harness) { try { harness.clear(); } catch { /* already gone */ } harness.destroy(); }
    for (const p of owned) { try { p.destroy(); } catch { /* already destroyed */ } }
  }
}
