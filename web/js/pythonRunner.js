// NULLSPACE // Lightweight Real-Python-3 Sandbox Runner (< 8 KB, < 5 ms startup!)
// Translates clean, authentic Python 3 cryptanalysis scripts into instrumented JS so players
// write 100% real transferable Python with instant mobile performance.
// (Designed to share the exact same `oracle` & `speck32_*` API with a lazy-loaded MicroPython WASM worker in Phase 2.)

import { ror8, rol8, ror16, rol16, speck32Round, speck32InvRound, fwht, walshXorConvolve, peelHalfTransparentDiff, parity4, hammingWeight, pearsonCorr, gaussReduceStep, modPow, modInv, gcd, crtCombine, icbrt, centeredMod, lllReduce, ecAdd, ecMul, xdpAddWeight16 } from './crypto.js';

/**
 * Transpiles a clean subset of real Python 3 (assignments, for/while/if/elif/else,
 * def/return, break/continue, list/gen comprehensions, f-strings, bitwise ops, hex/bin/chr/ord)
 * into executable sandboxed JS with loop-iteration op counting.
 */
function transpilePython(src) {
  const rawLines = src.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  const indentStack = [0];
  const declaredVars = new Set();

  function transformExpr(expr) {
    let e = expr.trim();

    // f-strings: f"..." or f'...'
    e = e.replace(/f"([^"]*)"/g, (_, inner) => {
      const converted = inner.replace(/\{([^}]+)\}/g, (__, part) => {
        const fmtMatch = part.match(/^(.+?):\.(\d+)f$/);
        if (fmtMatch) {
          return `\${(${transformExpr(fmtMatch[1])}).toFixed(${fmtMatch[2]})}`;
        }
        return `\${${transformExpr(part)}}`;
      });
      return '`' + converted + '`';
    });
    e = e.replace(/f'([^']*)'/g, (_, inner) => {
      const converted = inner.replace(/\{([^}]+)\}/g, (__, part) => {
        const fmtMatch = part.match(/^(.+?):\.(\d+)f$/);
        if (fmtMatch) {
          return `\${(${transformExpr(fmtMatch[1])}).toFixed(${fmtMatch[2]})}`;
        }
        return `\${${transformExpr(part)}}`;
      });
      return '`' + converted + '`';
    });

    // ''.join(expr for v in iterable) — balanced paren aware!
    let joinIdx = e.search(/(['"])([^'"]*)\1\.join\(/);
    while (joinIdx !== -1) {
      const m = e.slice(joinIdx).match(/^(['"])([^'"]*)\1\.join\(/);
      const sep = m[2];
      const openIdx = joinIdx + m[0].length - 1;
      let depth = 0, closeIdx = -1;
      for (let i = openIdx; i < e.length; i++) {
        if (e[i] === '(') depth++;
        else if (e[i] === ')') {
          depth--;
          if (depth === 0) { closeIdx = i; break; }
        }
      }
      if (closeIdx === -1) break;
      const inner = e.slice(openIdx + 1, closeIdx);
      const genM = inner.match(/^(.+?)\s+for\s+([a-zA-Z_]\w*)\s+in\s+(.+)$/);
      let replacement;
      if (genM) {
        replacement = `Array.from(${transformExpr(genM[3])}, (${genM[2]}) => (${transformExpr(genM[1])})).join(${JSON.stringify(sep)})`;
      } else {
        replacement = `Array.from(${transformExpr(inner)}).join(${JSON.stringify(sep)})`;
      }
      e = e.slice(0, joinIdx) + replacement + e.slice(closeIdx + 1);
      joinIdx = e.search(/(['"])([^'"]*)\1\.join\(/);
    }

    // [expr for v in iterable] — works both standalone AND embedded inside calls like sum([... for ...])!
    let lcGuard = 0;
    while (e.includes(' for ') && e.includes('[') && lcGuard < 8) {
      lcGuard++;
      let replaced = false;
      for (let start = 0; start < e.length; start++) {
        if (e[start] !== '[') continue;
        let depth = 0, close = -1, forPos = -1;
        for (let i = start; i < e.length; i++) {
          const ch = e[i];
          if (ch === '[' || ch === '(') depth++;
          else if (ch === ']' || ch === ')') {
            depth--;
            if (depth === 0 && ch === ']') { close = i; break; }
          } else if (depth === 1 && e.slice(i, i + 5) === ' for ' && forPos === -1) {
            forPos = i;
          }
        }
        if (close !== -1 && forPos !== -1) {
          const body = e.slice(start + 1, forPos).trim();
          const rest = e.slice(forPos + 5, close).trim();
          const inM = rest.match(/^([a-zA-Z_]\w*)\s+in\s+(.+)$/);
          if (inM) {
            const rep = `Array.from(${transformExpr(inM[2])}, (${inM[1]}) => (${transformExpr(body)}))`;
            e = e.slice(0, start) + rep + e.slice(close + 1);
            replaced = true;
            break;
          }
        }
      }
      if (!replaced) break;
    }

    // Python list method .append(...) -> .push(...)
    e = e.replace(/\.append\(/g, '.push(');

    // Python string repetition: "0" * (expr) or '0' * n
    e = e.replace(/(['"])([^'"]*)\1\s*\*\s*(\([^)]+\)|[a-zA-Z_]\w*|\d+)/g, (_, q, str, count) => `${q}${str}${q}.repeat(${count})`);

    // Python integer division // (handles parenthesized LHS/RHS like (p - 1) // q)
    e = e.replace(/(\([^)]+\)|[a-zA-Z_]\w*(?:\[[^\]]+\])?|\d+)\s*\/\/\s*(\([^)]+\)|[a-zA-Z_]\w*(?:\[[^\]]+\])?|\d+)/g, 'Math.floor(($1) / ($2))');

    // Python inline ternary: A if COND else B
    // 1) Parenthesized ternary: (A if COND else B)
    e = e.replace(
      /\(([^()]+?)\s+if\s+([^()]+?)\s+else\s+([^()]+?)\)/g,
      (_, a, cond, b) => `((${transformExpr(cond)}) ? (${transformExpr(a)}) : (${transformExpr(b)}))`
    );
    // 2) Full-expression or comma-separated ternary (e.g. x = a if cond else (1 - a), or print(..., "A" if c else "B"))
    if (/\bif\b/.test(e) && /\belse\b/.test(e) && !/\bfor\b/.test(e)) {
      const mBare = e.match(/^(.+?)\s+if\s+(.+?)\s+else\s+(.+)$/);
      if (mBare && !mBare[1].includes(',')) {
        e = `((${transformExpr(mBare[2])}) ? (${transformExpr(mBare[1])}) : (${transformExpr(mBare[3])}))`;
      } else {
        e = e.replace(
          /(,\s*)([^,]+?)\s+if\s+([^,]+?)\s+else\s+([^,)]+)/g,
          (_, prefix, a, cond, b) => `${prefix}((${transformExpr(cond)}) ? (${transformExpr(a)}) : (${transformExpr(b)}))`
        );
      }
    }

    // Python `x in dict` / `x in list` check
    e = e.replace(/\b([a-zA-Z_]\w*)\s+in\s+([a-zA-Z_]\w*)\b/g, '(__has($2, $1))');

    // Python boolean literals & operators (outside quotes safely for standard crypto code)
    e = e.replace(/\bTrue\b/g, 'true')
         .replace(/\bFalse\b/g, 'false')
         .replace(/\bNone\b/g, 'null')
         .replace(/\band\b/g, '&&')
         .replace(/\bor\b/g, '||')
         .replace(/\bnot\s+/g, '!');

    // Equality == -> === (avoiding !=, <=, >=)
    e = e.replace(/(?<![=!<>])==(?!=)/g, '===');
    e = e.replace(/!=(?!=)/g, '!==');

    return e;
  }

  for (let lineIdx = 0; lineIdx < rawLines.length; lineIdx++) {
    const raw = rawLines[lineIdx];
    // Strip # comments outside strings
    let stripped = '';
    let inStr = null;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (inStr) {
        stripped += ch;
        if (ch === inStr && raw[i - 1] !== '\\') inStr = null;
      } else {
        if (ch === '"' || ch === "'") {
          inStr = ch;
          stripped += ch;
        } else if (ch === '#') {
          break;
        } else {
          stripped += ch;
        }
      }
    }

    if (!stripped.trim()) continue;

    const indent = stripped.match(/^ */)[0].length;
    const line = stripped.trim();

    while (indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      out.push('}');
    }

    // def fn(args):
    const defM = line.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:$/);
    if (defM) {
      out.push(`function ${defM[1]}(${defM[2]}) {`);
      indentStack.push(indent + 1);
      continue;
    }

    // for a, b in iter: or for v in iter:
    const forM = line.match(/^for\s+([a-zA-Z_]\w*(?:\s*,\s*[a-zA-Z_]\w*)*)\s+in\s+(.+):$/);
    if (forM) {
      const target = forM[1].includes(',') ? `[${forM[1]}]` : forM[1];
      out.push(`for (const ${target} of __iter(${transformExpr(forM[2])})) { __tick();`);
      indentStack.push(indent + 1);
      continue;
    }

    // while cond:
    const whileM = line.match(/^while\s+(.+):$/);
    if (whileM) {
      out.push(`while (${transformExpr(whileM[1])}) { __tick();`);
      indentStack.push(indent + 1);
      continue;
    }

    // if / elif / else
    const ifM = line.match(/^if\s+(.+):$/);
    if (ifM) {
      out.push(`if (${transformExpr(ifM[1])}) {`);
      indentStack.push(indent + 1);
      continue;
    }
    const elifM = line.match(/^elif\s+(.+):$/);
    if (elifM) {
      out.push(`else if (${transformExpr(elifM[1])}) {`);
      indentStack.push(indent + 1);
      continue;
    }
    if (line === 'else:') {
      out.push('else {');
      indentStack.push(indent + 1);
      continue;
    }

    // Tuple unpacking: a, b = expr (supports mixed already-declared + brand-new vars!)
    const tupleM = line.match(/^([a-zA-Z_]\w*\s*,\s*[a-zA-Z_]\w*(?:\s*,\s*[a-zA-Z_]\w*)*)\s*=\s*(.+)$/);
    if (tupleM && !line.includes('==')) {
      const vars = tupleM[1].split(',').map(v => v.trim());
      const newVars = vars.filter(v => !declaredVars.has(v));
      newVars.forEach(v => declaredVars.add(v));
      if (newVars.length === vars.length) {
        out.push(`__tick(); let [${vars.join(', ')}] = ${transformExpr(tupleM[2])};`);
      } else {
        const preDecl = newVars.length ? `let ${newVars.join(', ')}; ` : '';
        out.push(`__tick(); ${preDecl}[${vars.join(', ')}] = ${transformExpr(tupleM[2])};`);
      }
      continue;
    }

    // Standard variable assignment: x = expr
    const assignM = line.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (assignM && !line.startsWith('return ')) {
      const name = assignM[1];
      const rhs = transformExpr(assignM[2]);
      if (!declaredVars.has(name)) {
        declaredVars.add(name);
        out.push(`__tick(); let ${name} = ${rhs};`);
      } else {
        out.push(`__tick(); ${name} = ${rhs};`);
      }
      continue;
    }

    // Augmented assignment: +=, -=, *=, /=, ^= etc.
    const augM = line.match(/^([a-zA-Z_]\w*)\s*([+\-*/^&|]=)\s*(.+)$/);
    if (augM) {
      out.push(`__tick(); ${augM[1]} ${augM[2]} ${transformExpr(augM[3])};`);
      continue;
    }

    // List element assignment: arr[idx] = expr
    const idxAssignM = line.match(/^([a-zA-Z_]\w*\[[^\]]+\])\s*=\s*(.+)$/);
    if (idxAssignM && !line.includes('==')) {
      out.push(`__tick(); ${transformExpr(idxAssignM[1])} = ${transformExpr(idxAssignM[2])};`);
      continue;
    }

    // return / break / continue / expression
    if (line.startsWith('return ')) {
      out.push(`return ${transformExpr(line.slice(7))};`);
    } else if (line === 'break' || line === 'continue') {
      out.push(`${line};`);
    } else {
      out.push(`__tick(); ${transformExpr(line)};`);
    }
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    out.push('}');
  }

  return out.join('\n');
}

export function runPythonExploit(code, env) {
  const logs = [];
  let ops = 0;
  const MAX_OPS = 250000;

  const __tick = () => {
    ops++;
    if (ops > MAX_OPS) {
      throw new Error(`Execution limit exceeded (${MAX_OPS} ops) — try a sharper math shortcut!`);
    }
  };

  // Standard Python 3 builtins
  const builtins = {
    __tick,
    __iter: x => (Array.isArray(x) ? x : (x && typeof x[Symbol.iterator] === 'function' ? x : Object.keys(x).map(k => (k !== '' && !Number.isNaN(Number(k)) ? Number(k) : k)))),
    __has: (col, item) => (Array.isArray(col) ? col.includes(item) : col instanceof Map ? col.has(item) : Object.prototype.hasOwnProperty.call(col, item)),
    pow: (a, b, m) => (m === undefined ? Math.pow(a, b) : b < 0 ? modPow(modInv(a, m), -b, m) : modPow(a, b, m)),
    mod_inv: modInv,
    gcd,
    crt_combine: crtCombine,
    icbrt,
    centered_mod: centeredMod,
    lll_reduce: lllReduce,
    ec_add: ecAdd,
    ec_mul: ecMul,
    xdp_weight16: xdpAddWeight16,
    isqrt: n => Math.floor(Math.sqrt(n)),
    list: arr => Array.from(arr),
    set: arr => Array.from(new Set(arr)),
    print: (...args) => {
      logs.push(args.map(a => (typeof a === 'object' && a !== null ? JSON.stringify(a) : String(a))).join(' '));
    },
    range: (a, b, step = 1) => {
      const start = b === undefined ? 0 : a;
      const stop = b === undefined ? a : b;
      const arr = [];
      if (step > 0) for (let i = start; i < stop; i += step) arr.push(i);
      else if (step < 0) for (let i = start; i > stop; i += step) arr.push(i);
      return arr;
    },
    len: x => x.length,
    ord: ch => String(ch).charCodeAt(0),
    chr: n => String.fromCharCode(n & 0xffff),
    hex: n => '0x' + (n >>> 0).toString(16),
    bin: n => '0b' + (n >>> 0).toString(2),
    int: (v, base = 10) => (typeof v === 'string' ? parseInt(v, base) : Math.trunc(v)),
    abs: Math.abs,
    log2: Math.log2,
    round: (x, d = 0) => Number(x.toFixed(d)),
    enumerate: arr => arr.map((v, i) => [i, v]),
    min: (...a) => (Array.isArray(a[0]) ? Math.min(...a[0]) : Math.min(...a)),
    max: (...a) => (Array.isArray(a[0]) ? Math.max(...a[0]) : Math.max(...a)),
    sum: arr => arr.reduce((s, x) => s + x, 0),
    ror8,
    rol8,
    ror16,
    rol16,
    speck32_round: speck32Round,
    speck32_inv_round: speck32InvRound,
    peel_half_transparent: peelHalfTransparentDiff,
    fwht,
    walsh_xor_convolve: walshXorConvolve,
    parity4,
    hamming_weight: hammingWeight,
    pearson_corr: pearsonCorr,
    gauss_step: (b1, b2) => {
      const r = gaussReduceStep(b1, b2);
      return [r.b1, r.b2, r.mu];
    },
    ...env
  };

  try {
    const jsBody = transpilePython(code);
    const paramNames = Object.keys(builtins);
    const paramVals = Object.values(builtins);
    const fn = new Function(...paramNames, `"use strict";\n${jsBody}`);
    fn(...paramVals);

    const nonEmptyLines = code
      .split('\n')
      .map(l => l.trim())
      .filter(l => l && !l.startsWith('#')).length;

    return {
      ok: true,
      logs,
      ops,
      lines: nonEmptyLines
    };
  } catch (err) {
    return {
      ok: false,
      logs,
      ops,
      error: err.message || String(err)
    };
  }
}
