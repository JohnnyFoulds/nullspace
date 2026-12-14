// NULLSPACE // Lightweight Real-Python-3 Sandbox Runner (< 8 KB, < 5 ms startup!)
// Translates clean, authentic Python 3 cryptanalysis scripts into instrumented JS so players
// write 100% real transferable Python with instant mobile performance.
// (Designed to share the exact same `oracle` & `speck32_*` API with a lazy-loaded MicroPython WASM worker in Phase 2.)

import { ror8, rol8, ror16, rol16, speck32Round, speck32InvRound, fwht, walshXorConvolve, peelHalfTransparentDiff, parity4, hammingWeight, pearsonCorr, gaussReduceStep, modPow, modInv, gcd, crtCombine, icbrt, centeredMod, lllReduce, ecAdd, ecMul, xdpAddWeight16, nanoEncrypt, nanoDecrypt, bbNarrow, bbRMin, bbSWindow } from './crypto.js';

/**
 * Transpiles a clean subset of real Python 3 (assignments, for/while/if/elif/else,
 * def/return, break/continue, list/gen comprehensions, f-strings, bitwise ops, hex/bin/chr/ord)
 * into executable sandboxed JS with loop-iteration op counting.
 */
function transpilePython(src, reserved = new Set()) {
  const rawLines = src.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  const indentStack = [0];
  // Python scoping is per function, not per block: every assigned name is hoisted
  // into a single `let` at the top of its module/function scope.
  const scopes = [{ indent: 0, vars: new Set(), params: new Set(), defs: new Set(), token: '__DECL_0__' }];
  const allScopes = [scopes[0]];
  out.push('__DECL_0__');
  const curScope = () => scopes[scopes.length - 1];
  const declare = name => {
    const sc = curScope();
    if (!reserved.has(name) || scopes.length > 1) {
      if (!sc.params.has(name) && !sc.defs.has(name)) sc.vars.add(name);
    }
  };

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
          const inIfM = rest.match(/^([a-zA-Z_]\w*)\s+in\s+(.+?)\s+if\s+(.+)$/);
          const inM = rest.match(/^([a-zA-Z_]\w*)\s+in\s+(.+)$/);
          if (inIfM) {
            const rep = `Array.from(${transformExpr(inIfM[2])}).filter((${inIfM[1]}) => (${transformExpr(inIfM[3])})).map((${inIfM[1]}) => (${transformExpr(body)}))`;
            e = e.slice(0, start) + rep + e.slice(close + 1);
            replaced = true;
            break;
          }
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

    // Python floor division // and modulo % with true Python semantics & precedence
    // (e.g. -7 % 3 == 2, a * b % n == (a * b) % n, -7 // 2 == -4)
    e = rewriteFloorDivMod(e);

    // Python keyword operators — rewritten OUTSIDE string literals only
    e = mapOutsideStrings(e, seg => seg
      .replace(/(\b[\w.]+|\))\s+not\s+in\s+([a-zA-Z_]\w*)\b/g, (m, a, b) => (a === ')' ? m : `(!__has(${b}, ${a}))`))
      .replace(/(\b[\w.]+)\s+in\s+([a-zA-Z_]\w*)\b/g, '(__has($2, $1))')
      .replace(/\bTrue\b/g, 'true')
      .replace(/\bFalse\b/g, 'false')
      .replace(/\bNone\b/g, 'null')
      .replace(/\band\b/g, '&&')
      .replace(/\bor\b/g, '||')
      .replace(/\bnot\s+/g, '!')
      .replace(/(?<![=!<>])==(?!=)/g, '===')
      .replace(/!=(?!=)/g, '!=='));

    // Python precedence: comparisons bind LOOSER than ^ & | (JS is the other way round),
    // and `not` applies to the whole comparison.
    e = fixComparisonPrecedence(e);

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
      const closing = indentStack.pop();
      out.push('}');
      if (scopes.length > 1 && curScope().indent === closing) scopes.pop();
    }

    // def fn(args):
    const defM = line.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:$/);
    if (defM) {
      curScope().defs.add(defM[1]);
      curScope().vars.delete(defM[1]);
      out.push(`function ${defM[1]}(${defM[2]}) {`);
      const token = `__DECL_${allScopes.length}__`;
      out.push(token);
      const params = new Set(defM[2].split(',').map(x => x.split('=')[0].trim()).filter(Boolean));
      const sc = { indent: indent + 1, vars: new Set(), params, defs: new Set(), token };
      scopes.push(sc);
      allScopes.push(sc);
      indentStack.push(indent + 1);
      continue;
    }

    // for a, b in iter: or for v in iter:
    const forM = line.match(/^for\s+([a-zA-Z_]\w*(?:\s*,\s*[a-zA-Z_]\w*)*)\s+in\s+(.+):$/);
    if (forM) {
      forM[1].split(',').map(v => v.trim()).forEach(declare);
      const target = forM[1].includes(',') ? `[${forM[1]}]` : forM[1];
      out.push(`for (${target} of __iter(${transformExpr(forM[2])})) { __tick();`);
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
      // Bare tuple on the right (a, b = b, a % b) -> pack into a JS array
      if (hasTopLevelComma(tupleM[2])) tupleM[2] = `[${tupleM[2]}]`;
      const vars = tupleM[1].split(',').map(v => v.trim());
      vars.forEach(declare);
      out.push(`__tick(); [${vars.join(', ')}] = ${transformExpr(tupleM[2])};`);
      continue;
    }

    // Standard variable assignment: x = expr
    const assignM = line.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (assignM && !line.startsWith('return ')) {
      const name = assignM[1];
      const rhs = transformExpr(assignM[2]);
      declare(name);
      out.push(`__tick(); ${name} = ${rhs};`);
      continue;
    }

    // Augmented assignment: +=, -=, *=, /=, ^= etc. (%= and //= keep Python semantics)
    const augPy = line.match(/^([a-zA-Z_]\w*)\s*(%|\/\/)=\s*(.+)$/);
    if (augPy) {
      const fn = augPy[2] === '%' ? '__mod' : '__fdiv';
      out.push(`__tick(); ${augPy[1]} = ${fn}(${augPy[1]}, (${transformExpr(augPy[3])}));`);
      continue;
    }
    const augM = line.match(/^([a-zA-Z_]\w*)\s*([+\-*/^&|]=|<<=|>>=)\s*(.+)$/);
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
    const closing = indentStack.pop();
    out.push('}');
    if (scopes.length > 1 && curScope().indent === closing) scopes.pop();
  }

  const declFor = new Map(allScopes.map(sc => [sc.token, sc]));
  return out.map(line => {
    const sc = declFor.get(line);
    if (!sc) return line;
    const names = [...sc.vars].filter(v => !sc.defs.has(v) && !sc.params.has(v));
    return names.length ? `let ${names.join(', ')};` : '';
  }).join('\n');
}

// ---------------------------------------------------------------------------
// Python-faithful helpers
// ---------------------------------------------------------------------------
function hasTopLevelComma(s) {
  let depth = 0, q = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === q && s[i - 1] !== '\\') q = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') q = ch;
    else if ('([{'.includes(ch)) depth++;
    else if (')]}'.includes(ch)) depth--;
    else if (ch === ',' && depth === 0) return true;
  }
  return false;
}

// Rewrites every binary `%` and `//` into __mod(L, R) / __fdiv(L, R).
// Left operand = the multiplicative term ending right before the operator (atoms joined by * or /),
// right operand = the single atom after it — exactly Python's left-associative precedence.
function rewriteFloorDivMod(src) {
  const isIdent = ch => /[A-Za-z0-9_.]/.test(ch);
  let e = src;
  for (let guard = 0; guard < 64; guard++) {
    // locate first % or // outside strings
    let opPos = -1, opLen = 0, q = null;
    for (let i = 0; i < e.length; i++) {
      const ch = e[i];
      if (q) { if (ch === q && e[i - 1] !== '\\') q = null; continue; }
      if (ch === '"' || ch === "'" || ch === '`') { q = ch; continue; }
      if (ch === '%' && e[i + 1] !== '=') { opPos = i; opLen = 1; break; }
      if (ch === '/' && e[i + 1] === '/' && e[i + 2] !== '=') { opPos = i; opLen = 2; break; }
    }
    if (opPos === -1) break;

    // scan one atom backwards ending at index `end` (inclusive); returns start index
    const atomBack = end => {
      let i = end;
      while (i >= 0 && e[i] === ' ') i--;
      if (i < 0) return -1;
      // trailing brackets: (...) or [...] possibly chained, preceded by identifier
      while (i >= 0 && (e[i] === ')' || e[i] === ']')) {
        const close = e[i];
        const open = close === ')' ? '(' : '[';
        let depth = 0;
        for (; i >= 0; i--) {
          if (e[i] === close) depth++;
          else if (e[i] === open) { depth--; if (depth === 0) break; }
        }
        i--; // move before the opening bracket
      }
      while (i >= 0 && isIdent(e[i])) i--;
      return i + 1;
    };

    // left multiplicative term
    let lStart = atomBack(opPos - 1);
    for (;;) {
      let j = lStart - 1;
      while (j >= 0 && e[j] === ' ') j--;
      if (j >= 1 && e[j] === '*' && e[j - 1] === '*') {
        lStart = atomBack(j - 2); // ** binds tighter than // and %
      } else if (j >= 0 && (e[j] === '*' || e[j] === '/') && e[j - 1] !== '*' && e[j - 1] !== '/') {
        lStart = atomBack(j - 1);
      } else break;
    }
    // unary sign belongs to the left operand in Python: -7 % 3 == (-7) % 3
    {
      let j = lStart - 1;
      while (j >= 0 && e[j] === ' ') j--;
      if (j >= 0 && (e[j] === '-' || e[j] === '+')) {
        let k = j - 1;
        while (k >= 0 && e[k] === ' ') k--;
        if (k < 0 || '([{,=<>!&|^~:*/%+-'.includes(e[k]) || /\b(return|and|or|not|in|print)$/.test(e.slice(0, k + 1))) {
          lStart = j;
        }
      }
    }
    const left = e.slice(lStart, opPos).trim();

    // right atom (optional unary minus), extended over any ** chain (power binds tighter)
    let r = opPos + opLen;
    while (r < e.length && e[r] === ' ') r++;
    const rStart = r;
    const atomFwd = () => {
      if (e[r] === '-' || e[r] === '+') r++;
      while (r < e.length && isIdent(e[r])) r++;
      while (r < e.length && (e[r] === '(' || e[r] === '[')) {
        const open = e[r];
        const close = open === '(' ? ')' : ']';
        let depth = 0;
        for (; r < e.length; r++) {
          if (e[r] === open) depth++;
          else if (e[r] === close) { depth--; if (depth === 0) { r++; break; } }
        }
        while (r < e.length && isIdent(e[r])) r++;
      }
    };
    atomFwd();
    for (;;) {
      let j = r;
      while (j < e.length && e[j] === ' ') j++;
      if (e[j] === '*' && e[j + 1] === '*') {
        r = j + 2;
        while (r < e.length && e[r] === ' ') r++;
        atomFwd();
      } else break;
    }
    const right = e.slice(rStart, r).trim();
    if (!left || !right) break;

    const fn = opLen === 1 ? '__mod' : '__fdiv';
    e = e.slice(0, lStart) + `${fn}(${left}, ${right})` + e.slice(r);
  }
  return e;
}

function mapOutsideStrings(src, fn) {
  let out = '', buf = '', q = null;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) {
      buf += ch;
      if (ch === q && src[i - 1] !== '\\') { out += buf; buf = ''; q = null; }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      out += fn(buf); buf = ch; q = ch;
      continue;
    }
    buf += ch;
  }
  return out + (q ? buf : fn(buf));
}

// Splits `s` at top-level occurrences of the given separators (outside strings/brackets).
function splitTopLevel(s, seps) {
  const parts = [], ops = [];
  let depth = 0, q = null, last = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === q && s[i - 1] !== '\\') q = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { q = ch; continue; }
    if ('([{'.includes(ch)) { depth++; continue; }
    if (')]}'.includes(ch)) { depth--; continue; }
    if (depth !== 0) continue;
    for (const sep of seps) {
      if (s.startsWith(sep, i)) {
        // ignore arrows, shifts and compound tokens
        const prev = s[i - 1], next = s[i + sep.length];
        if ((sep === '<' || sep === '>') && (prev === '<' || prev === '>' || prev === '=' || next === '<' || next === '>' || next === '=')) continue;
        if (sep === '>' && prev === '=') continue;
        parts.push(s.slice(last, i)); ops.push(sep);
        last = i + sep.length; i = last - 1;
        break;
      }
    }
  }
  parts.push(s.slice(last));
  return { parts, ops };
}

const hasTopBitwise = s => splitTopLevel(s, ['^', '&', '|']).parts.length > 1
  && !/^\s*$/.test(s);

function fixComparisonPrecedence(src) {
  // recurse into bracket groups first
  let res = '', i = 0, q = null;
  while (i < src.length) {
    const ch = src[i];
    if (q) { res += ch; if (ch === q && src[i - 1] !== '\\') q = null; i++; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { q = ch; res += ch; i++; continue; }
    if (ch === '(' || ch === '[') {
      const close = ch === '(' ? ')' : ']';
      let depth = 0, j = i, qq = null;
      for (; j < src.length; j++) {
        const c = src[j];
        if (qq) { if (c === qq && src[j - 1] !== '\\') qq = null; continue; }
        if (c === '"' || c === "'" || c === '`') { qq = c; continue; }
        if (c === '(' || c === '[' || c === '{') depth++;
        else if (c === ')' || c === ']' || c === '}') { depth--; if (depth === 0) break; }
      }
      const inner = src.slice(i + 1, j);
      const args = splitTopLevel(inner, [',']).parts.map(fixComparisonPrecedence);
      res += ch + args.join(',') + close;
      i = j + 1;
      continue;
    }
    res += ch; i++;
  }
  // top level: split by && / ||, then by comparisons
  const logic = splitTopLevel(res, ['&&', '||']);
  const fixed = logic.parts.map(piece => {
    const lead = piece.match(/^\s*/)[0];
    let body = piece.trim();
    let neg = '';
    while (body.startsWith('!') && !body.startsWith('!=')) { neg += '!'; body = body.slice(1).trim(); }
    if (body.includes('=>')) return piece; // leave arrow functions alone
    const cmp = splitTopLevel(body, ['===', '!==', '<=', '>=', '<', '>']);
    if (cmp.parts.length === 1) return lead + neg + body;
    const operands = cmp.parts.map(p2 => (hasTopBitwise(p2) ? `(${p2.trim()})` : p2.trim()));
    let expr = operands[0];
    // Python chained comparisons: a < b < c  ->  (a < b) && (b < c)
    if (cmp.ops.length > 1) {
      expr = cmp.ops.map((op, k) => `(${operands[k]} ${op} ${operands[k + 1]})`).join(' && ');
      return lead + (neg ? `${neg}(${expr})` : `(${expr})`);
    }
    expr = `${operands[0]} ${cmp.ops[0]} ${operands[1]}`;
    return lead + (neg ? `${neg}(${expr})` : expr);
  });
  let out = fixed[0];
  logic.ops.forEach((op, k) => { out += op + fixed[k + 1]; });
  return out;
}

function pyRepr(v, nested = false) {
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (v === null || v === undefined) return 'None';
  if (typeof v === 'string') return nested ? `'${v}'` : v;
  if (Array.isArray(v)) return '[' + v.map(x => pyRepr(x, true)).join(', ') + ']';
  if (typeof v === 'object') {
    return '{' + Object.entries(v).map(([k, x]) => `${/^-?\d+$/.test(k) ? k : `'${k}'`}: ${pyRepr(x, true)}`).join(', ') + '}';
  }
  return String(v);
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
    nano_enc: nanoEncrypt,
    nano_dec: nanoDecrypt,
    bb_narrow: bbNarrow,
    bb_r_min: bbRMin,
    bb_s_window: bbSWindow,
    isqrt: n => Math.floor(Math.sqrt(n)),
    list: arr => Array.from(arr),
    set: arr => Array.from(new Set(arr)),
    __mod: (a, b) => {
      if (b === 0) throw new Error('ZeroDivisionError: integer modulo by zero');
      const r = a % b;
      return r !== 0 && (r < 0) !== (b < 0) ? r + b : r;
    },
    __fdiv: (a, b) => {
      if (b === 0) throw new Error('ZeroDivisionError: integer division by zero');
      return Math.floor(a / b);
    },
    str: v => pyRepr(v),
    bool: v => Boolean(Array.isArray(v) ? v.length : v),
    float: v => Number(v),
    sorted: (arr, ...rest) => Array.from(arr).sort((a, b) => a - b),
    reversed: arr => Array.from(arr).reverse(),
    zip: (...arrs) => Array.from({ length: Math.min(...arrs.map(a => a.length)) }, (_, i) => arrs.map(a => a[i])),
    divmod: (a, b) => { const qq = Math.floor(a / b); return [qq, a - qq * b]; },
    print: (...args) => {
      logs.push(args.map(a => pyRepr(a)).join(' '));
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
    const paramNames = Object.keys(builtins);
    const jsBody = transpilePython(code, new Set(paramNames));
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
