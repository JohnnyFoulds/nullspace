// NULLSPACE // Interactive In-World Cryptanalysis Codex (Wiki + Live Visual Sandboxes)
// Hyperlinked directly from Field Notes & Rigour preprints without leaving the Cyberdeck.

import { ror16, rol16, speck32Round, addWithCarries, hex2, hex4, bin8, bin16 } from './crypto.js';

export const CODEX_ARTICLES = {
  bits: {
    id: 'bits',
    tier: 'FOUNDATION',
    title: 'Bits, Nibbles & Hex',
    source: 'BOOK 0 · ELEMENTS OF ARITHMETIC · MATHEMAGICS',
    summary: 'Every number, letter, and cipher key is just a row of tiny on/off light switches.',
    intuition: `
      <p>Each bit is a switch worth a power of two: <code>128, 64, 32, 16, 8, 4, 2, 1</code>. Turn switches on and add their weights to build any byte from <code>0</code> to <code>255</code>.</p>
      <p><strong>Why Hexadecimal?</strong> Eight switches are tedious to read aloud. Split them into two groups of 4 switches (<em>nibbles</em>): each 4-bit group is a single hex digit <code>0–9, A–F</code>. That's all <code>0x5A</code> means: left nibble <code>5</code> (<code>0101</code>), right nibble <code>A = 10</code> (<code>1010</code>).</p>
    `,
    rigour: `
      <p>An 8-bit word represents $x = \\sum_{i=0}^{7} b_i 2^i \\in \\{0, \\dots, 255\\}$ with $b_i \\in \\{0,1\\}$. Grouping into base $2^4 = 16$ gives a bijection between 4-bit vectors $\\mathbb{F}_2^4$ and hex symbols $\\{0, \\dots, \\text{F}\\}$, making bitwise masks immediately legible without base conversion.</p>
    `,
    links: ['xor', 'mod', 'rotate'],
    sandbox: 'bits'
  },

  xor: {
    id: 'xor',
    tier: 'FOUNDATION',
    title: 'XOR: The Self-Canceling Switch',
    source: 'BOOK 0 · BOOK I CH. 3 · BITWISE ALGEBRA',
    summary: 'Flip a switch twice with the same mask and the original signal returns untouched.',
    intuition: `
      <p><strong>XOR (<code>^</code>)</strong> compares two bits: if they are <em>different</em>, output <code>1</code>; if they are the <em>same</em>, output <code>0</code>.</p>
      <p>Think of the second input as a <strong>flip instruction</strong>: <code>1</code> flips the switch, <code>0</code> leaves it alone. Flipping the same switches twice always restores the exact starting state—which is why <code>(M ^ K) ^ K == M</code>, and why knowing one letter of a message immediately exposes a reused mask.</p>
    `,
    rigour: `
      <p>On $\\mathbb{F}_2^n$, bitwise XOR is vector addition modulo 2. Every element has order 2 ($k \\oplus k = 0$), so $x \\mapsto x \\oplus k$ is an involution. Crucially, XOR differences are invariant under key addition: $(x \\oplus k) \\oplus (x' \\oplus k) = x \\oplus x'$.</p>
    `,
    links: ['bits', 'carries', 'speck'],
    sandbox: 'xor'
  },

  mod: {
    id: 'mod',
    tier: 'CORE',
    title: 'Clock Arithmetic (mod 2^w)',
    source: 'BOOK 0 · BOOK I CH. 4 · MODULAR WORDS',
    summary: 'Fixed-width computer addition wraps around like a clock face—discarding overflow.',
    intuition: `
      <p>If a 12-hour clock says <code>10</code> and you add <code>5</code> hours, you land on <code>3</code>—not <code>15</code>. Computers do the exact same thing with fixed word sizes: an 8-bit byte wraps around at <code>256</code> (<code>mod 256</code>), and a 16-bit Speck word wraps around at <code>65,536</code> (<code>mod 2¹⁶</code>).</p>
      <p>In Python, <code>(a + b) &amp; 0xFFFF</code> is the fast hardware way to write <code>(a + b) % 65536</code>.</p>
    `,
    rigour: `
      <p>Modular addition defines the cyclic group $(\\mathbb{Z}_{2^w}, +)$. Unlike XOR $(\\mathbb{F}_2^w, \\oplus)$, addition modulo $2^w$ couples bit positions via carry propagation—making the interaction between $+$ and $\\oplus$ the algebraic engine of ARX ciphers.</p>
    `,
    links: ['bits', 'carries', 'speck'],
    sandbox: 'mod'
  },

  carries: {
    id: 'carries',
    tier: 'CORE',
    title: 'Addition Carries & The Silent Top Bit',
    source: 'BOOK I CH. 15 · LIPMAA–MORIAI DIFFERENTIALS',
    summary: 'Carries scramble lower bits—except the top bit (MSB), whose carry vanishes off the clock.',
    intuition: `
      <p>When you add two binary numbers, <code>1 + 1 = 10₂</code> sends a <strong>carry</strong> one step to the left. That ripple is why flipping a low bit (like <code>b0</code>) randomly changes higher bits half the time.</p>
      <p><strong>The Cryptanalyst's Crack:</strong> Flipping the very highest bit (<code>0x80</code> in 8-bit, <code>0x8000</code> in 16-bit) has <em>no higher bit to carry into</em>—any carry falls straight off the odometer! That means an MSB difference passes through modular addition with <strong>100% probability</strong>.</p>
    `,
    rigour: `
      <p>For $\\Delta = 2^{w-1}$, $((a \\oplus \\Delta) + b) \\bmod 2^w = ((a + b) \\bmod 2^w) \\oplus \\Delta$ identically for all $a, b \\in \\mathbb{Z}_{2^w}$. Hence $\\mathrm{xdp}^+(2^{w-1}, 0 \\to 2^{w-1}) = 1$, whereas single-bit differences at position $i &lt; w-1$ satisfy $\\mathrm{xdp}^+(2^i, 0 \\to 2^i) = 1/2$.</p>
    `,
    links: ['mod', 'xor', 'speck', 'multiround'],
    sandbox: 'carries'
  },

  rotate: {
    id: 'rotate',
    tier: 'CORE',
    title: 'Circular Bit Rotations (ROR / ROL)',
    source: 'BOOK I CH. 3 & CH. 15 · ARX DIFFUSION',
    summary: 'Sliding bits around a closed ring mixes high bits and low bits with zero data loss.',
    intuition: `
      <p>A normal bit shift drops bits off the edge. A <strong>rotation</strong> loops them straight back around to the other side—like beads on a bracelet.</p>
      <p>Speck32/64 rotates <code>x</code> right by <strong>7</strong> (<code>ROR7</code>) and <code>y</code> left by <strong>2</strong> (<code>ROL2</code>) every round. Notice a sneaky synergy with the Silent Top Bit: rotating <code>0x0040</code> right by 7 lands it squarely on <code>0x8000</code> (the zero-carry top bit!).</p>
    `,
    rigour: `
      <p>Bit rotation $\\mathrm{ROR}_r : \\mathbb{F}_2^w \\to \\mathbb{F}_2^w$ is a linear bijection preserving Hamming weight and XOR differences: $\\mathrm{ROR}_r(x \\oplus x') = \\mathrm{ROR}_r(x) \\oplus \\mathrm{ROR}_r(x')$. Choosing coprime shifts $(\\alpha, \\beta) = (7, 2)$ achieves full diffusion across 16-bit words within a few rounds.</p>
    `,
    links: ['bits', 'carries', 'speck'],
    sandbox: 'rotate'
  },

  speck: {
    id: 'speck',
    tier: 'OPERATIVE',
    title: 'Speck32/64 ARX Core',
    source: 'BOOK I CH. 15 · PAPER 1 (ToSC)',
    summary: 'Three simple operations—Add, Rotate, XOR—build a real modern cipher.',
    intuition: `
      <p>Speck32/64 has no lookup tables (S-boxes) at all. Every round runs just 3 ingredients you already know: <strong>Rotate</strong>, <strong>Clock-Add</strong>, and <strong>XOR with round key <code>k</code></strong>.</p>
      <p>Because the round key only enters via XOR, 1 round is completely transparent when you know a plaintext/ciphertext pair—and even across many rounds, the <strong>last round is half-transparent</strong> to differences.</p>
    `,
    rigour: `
      <p>One round maps $(x, y) \\mapsto (x', y')$ where $x' = ((\\mathrm{ROR}_7(x) + y) \\bmod 2^{16}) \\oplus k$ and $y' = \\mathrm{ROL}_2(y) \\oplus x'$. Every step is cleanly invertible given $k$, and the key-averaging recursion in Paper 1 computes exact last-round transition distributions over 16-bit slices.</p>
    `,
    links: ['xor', 'carries', 'rotate', 'multiround'],
    sandbox: 'speck'
  },

  multiround: {
    id: 'multiround',
    tier: 'FRONTIER',
    title: 'Frontier: Multi-Round Trails & Seed 79500',
    source: 'PAPER 1 (ToSC) · PAPER 2 (14-ROUND SPECK32/64)',
    summary: 'Slightly above current clearance: chaining high-bias differences to break 5–14 rounds.',
    intuition: `
      <p>One round is glass. Two rounds hide the middle state—so you can't just peel <code>k₁</code> directly. Instead, cryptanalysts send <strong>pairs of plaintexts</strong> whose difference starts cleanly (like <code>Δx₀ = 0x0040</code>) and track where the output difference still shows a statistical bias after several rounds.</p>
      <p><strong>Deep Frontier:</strong> Scaling this idea with Walsh–Hadamard fast transforms (FWHT), Bayesian key-ranking, and pair-folding data halving unlocks real <strong>14-round Speck32/64 key recovery</strong>—your endgame Black Vault contract.</p>
    `,
    rigour: `
      <p>Under Markov independence, an $r$-round differential characteristic holds with probability $\\prod_{i=1}^r \\mathrm{xdp}^+(\\Delta_{i-1} \\to \\Delta_i)$. For 14-round Speck32/64, Bayesian key recommendation in the Walsh domain converts score accumulation into fast XOR-convolution, audited alongside 22 kernel-only Lean 4 algebraic proofs.</p>
    `,
    links: ['carries', 'speck'],
    sandbox: 'multiround'
  }
};

export const CODEX_ORDER = ['bits', 'xor', 'mod', 'carries', 'rotate', 'speck', 'multiround'];

// ============================================================================
// INTERACTIVE CODEX CONTROLLER
// ============================================================================
export class CodexController {
  constructor(audio) {
    this.audio = audio;
    this.activeId = 'bits';
    this.depth = 'intuition'; // 'intuition' | 'rigour'

    // Per-sandbox interactive states
    this.sb = {
      bitsVal: 0x5a,
      xorM: 0x4e, // 'N'
      xorK: 0x5a,
      modA: 11,
      modB: 9,
      carryA: 0x57,
      carryB: 0x3d,
      carryFlipBit: 7,
      rotVal: 0x0040,
      rotSteps: 0,
      speckX: 0x6574,
      speckY: 0x694c,
      speckK: 0x1918,
      speckDx: 0x0040,
      frontierRounds: 2
    };

    this.mountModal();
  }

  mountModal() {
    const overlay = document.createElement('div');
    overlay.id = 'codexOverlay';
    overlay.className = 'codex-overlay hidden';
    overlay.innerHTML = `
      <div class="codex-modal" role="dialog" aria-modal="true" aria-label="NULLSPACE Interactive Codex">
        <header class="codex-head">
          <div class="codex-head-left">
            <span class="codex-badge">ARCHIVE // CODEX</span>
            <span class="codex-subtitle">Interactive Concept Wiki &amp; Visual Sandboxes</span>
          </div>
          <div class="codex-head-right">
            <div class="segmented">
              <button id="cxIntuition" class="seg-btn active">INTUITION</button>
              <button id="cxRigour" class="seg-btn">RIGOUR</button>
            </div>
            <button id="cxClose" class="btn-ghost-sm">ESC ✕</button>
          </div>
        </header>

        <div class="codex-body">
          <nav id="codexSidebar" class="codex-sidebar" aria-label="Concept Trail"></nav>
          <article id="codexArticle" class="codex-article"></article>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    this.overlay = overlay;

    overlay.addEventListener('click', e => {
      if (e.target === overlay) this.close();
    });
    overlay.querySelector('#cxClose').addEventListener('click', () => this.close());
    overlay.querySelector('#cxIntuition').addEventListener('click', () => {
      this.depth = 'intuition';
      this.audio?.playClick(480, 0.06);
      this.render();
    });
    overlay.querySelector('#cxRigour').addEventListener('click', () => {
      this.depth = 'rigour';
      this.audio?.playClick(620, 0.06);
      this.render();
    });
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !this.overlay.classList.contains('hidden')) {
        this.close();
      }
    });
  }

  open(articleId = 'bits', depth = null) {
    if (CODEX_ARTICLES[articleId]) this.activeId = articleId;
    if (depth) this.depth = depth;
    this.overlay.classList.remove('hidden');
    this.audio?.playClick(560, 0.09);
    this.render();
  }

  close() {
    this.overlay.classList.add('hidden');
    this.audio?.playClick(300, 0.07);
  }

  render() {
    const art = CODEX_ARTICLES[this.activeId];
    this.overlay.querySelector('#cxIntuition').classList.toggle('active', this.depth === 'intuition');
    this.overlay.querySelector('#cxRigour').classList.toggle('active', this.depth === 'rigour');

    // Sidebar concept trail
    const sb = this.overlay.querySelector('#codexSidebar');
    sb.innerHTML = CODEX_ORDER.map((id, idx) => {
      const a = CODEX_ARTICLES[id];
      const active = id === this.activeId;
      const tierCls = a.tier === 'FRONTIER' ? 'tier-frontier' : a.tier === 'OPERATIVE' ? 'tier-op' : 'tier-core';
      return `
        <button class="cx-nav-item ${active ? 'active' : ''}" data-cx-id="${id}">
          <div class="cx-nav-top">
            <span class="cx-nav-num">0${idx + 1}</span>
            <span class="cx-tier ${tierCls}">${a.tier}</span>
          </div>
          <div class="cx-nav-title">${a.title}</div>
        </button>
      `;
    }).join('');

    sb.querySelectorAll('[data-cx-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeId = btn.dataset.cxId;
        this.audio?.playClick(500, 0.06);
        this.render();
      });
    });

    // Main article + live interactive sandbox
    const pane = this.overlay.querySelector('#codexArticle');
    const relatedHtml = art.links
      .map(id => {
        const target = CODEX_ARTICLES[id];
        return `<button class="cx-chip-link" data-cx-jump="${id}">↗ ${target.title}</button>`;
      })
      .join('');

    pane.innerHTML = `
      <div class="cx-art-meta">
        <span class="source-chip" style="margin:0">${art.source}</span>
        <span class="cx-tier ${art.tier === 'FRONTIER' ? 'tier-frontier' : 'tier-core'}">${art.tier}</span>
      </div>
      <h2 class="cx-art-title">${art.title}</h2>
      <p class="cx-art-summary">${art.summary}</p>

      <div class="cx-prose">
        ${this.depth === 'intuition' ? art.intuition : art.rigour}
      </div>

      <section class="cx-sandbox-card">
        <div class="cx-sandbox-head">
          <span>INTERACTIVE PLAYGROUND // LIVE MATH</span>
          <span class="mono-dim">TRY IT YOURSELF</span>
        </div>
        <div id="cxSandboxMount" class="cx-sandbox-body"></div>
      </section>

      <div class="cx-related">
        <span class="mono-dim">CONNECTED CONCEPTS:</span>
        <div class="cx-related-chips">${relatedHtml}</div>
      </div>
    `;

    pane.querySelectorAll('[data-cx-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeId = btn.dataset.cxJump;
        this.audio?.playClick(540, 0.07);
        this.render();
      });
    });

    this.renderSandbox(art.sandbox, pane.querySelector('#cxSandboxMount'));
  }

  renderSandbox(kind, mount) {
    if (kind === 'bits') {
      const v = this.sb.bitsVal;
      const hi = (v >>> 4) & 0xf;
      const lo = v & 0xf;
      const ch = v >= 32 && v <= 126 ? `'${String.fromCharCode(v)}'` : 'non-print';

      mount.innerHTML = `
        <div class="bit-row">
          ${[7, 6, 5, 4, 3, 2, 1, 0].map(b => {
            const on = ((v >>> b) & 1) === 1;
            return `<button class="bit-switch ${on ? 'on' : ''}" data-sb-bit="${b}">
              <span class="bit-val">${on ? '1' : '0'}</span>
              <span class="bit-wt">+${1 << b}</span>
            </button>`;
          }).join('')}
        </div>
        <div class="cx-readout-grid">
          <div class="cx-stat"><span>BINARY (2 NIBBLES)</span><strong>${bin8(v).slice(0, 4)} ${bin8(v).slice(4)}</strong></div>
          <div class="cx-stat"><span>HEXADECIMAL</span><strong style="color:var(--amber)">0x${hi.toString(16).toUpperCase()}${lo.toString(16).toUpperCase()}</strong></div>
          <div class="cx-stat"><span>DECIMAL</span><strong>${v}</strong></div>
          <div class="cx-stat"><span>ASCII CHAR</span><strong style="color:var(--emerald)">${ch}</strong></div>
        </div>
      `;
      mount.querySelectorAll('[data-sb-bit]').forEach(btn => {
        btn.addEventListener('click', () => {
          const b = Number(btn.dataset.sbBit);
          this.sb.bitsVal ^= 1 << b;
          this.audio?.playBitFlip(b, ((this.sb.bitsVal >>> b) & 1) === 1);
          this.renderSandbox('bits', mount);
        });
      });
    } else if (kind === 'xor') {
      const { xorM, xorK } = this.sb;
      const c = xorM ^ xorK;
      const back = c ^ xorK;
      const row = (label, val, cls, editable) => `
        <div class="cx-xor-row">
          <span class="cx-xor-lbl">${label}</span>
          <div class="cx-xor-bits">
            ${[7, 6, 5, 4, 3, 2, 1, 0].map(b => {
              const bit = (val >>> b) & 1;
              return editable
                ? `<button class="cx-mini-bit ${bit ? cls : ''}" data-xor-edit="${editable}" data-bit="${b}">${bit}</button>`
                : `<span class="cx-mini-bit ${bit ? cls : ''}">${bit}</span>`;
            }).join('')}
          </div>
          <span class="cx-xor-hex">${hex2(val)}</span>
        </div>
      `;

      mount.innerHTML = `
        <div class="cx-xor-stack">
          ${row('MSG  M', xorM, 'on', 'xorM')}
          ${row('KEY  K', xorK, 'amber', 'xorK')}
          <div class="cx-xor-sep">─────── M ^ K = CIPHER ───────</div>
          ${row('CIPH C', c, 'on', null)}
          <div class="cx-xor-sep">─── APPLY SAME K AGAIN (C ^ K) ───</div>
          ${row('C ^ K ', back, 'emerald', null)}
        </div>
        <p class="mono-dim" style="margin:6px 0 0">Click any bit in M or K — notice C ^ K ALWAYS snaps right back to M (${hex2(back)} == ${hex2(xorM)})!</p>
      `;

      mount.querySelectorAll('[data-xor-edit]').forEach(btn => {
        btn.addEventListener('click', () => {
          const field = btn.dataset.xorEdit;
          const b = Number(btn.dataset.bit);
          this.sb[field] ^= 1 << b;
          this.audio?.playBitFlip(b, ((this.sb[field] >>> b) & 1) === 1);
          this.renderSandbox('xor', mount);
        });
      });
    } else if (kind === 'mod') {
      const a = this.sb.modA;
      const b = this.sb.modB;
      const sum = (a + b) % 16;
      const wraps = Math.floor((a + b) / 16);

      // Clean 16-hour modular clock SVG
      const cx = 85, cy = 85, r = 64;
      let ticks = '';
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        const isRes = i === sum;
        const isA = i === a;
        const col = isRes ? '#10B981' : isA ? '#00F0FF' : '#7c93b0';
        ticks += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isRes ? 6 : 3.5}" fill="${col}"/>`;
        const lx = cx + Math.cos(ang) * (r + 14);
        const ly = cy + Math.sin(ang) * (r + 14) + 3.5;
        ticks += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" fill="${col}" font-size="9.5" font-family="monospace">${i}</text>`;
      }
      const resAng = (sum / 16) * Math.PI * 2 - Math.PI / 2;
      const rx = cx + Math.cos(resAng) * (r - 12);
      const ry = cy + Math.sin(resAng) * (r - 12);

      mount.innerHTML = `
        <div class="cx-clock-layout">
          <svg viewBox="0 0 170 170" width="165" height="165" class="cx-clock-svg">
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(0,240,255,0.22)" stroke-width="1.5"/>
            <line x1="${cx}" y1="${cy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#10B981" stroke-width="2.5"/>
            <circle cx="${cx}" cy="${cy}" r="4" fill="#FFB020"/>
            ${ticks}
          </svg>
          <div class="cx-clock-controls">
            <label class="cx-slider-row">
              <span>Start A = <strong style="color:var(--cyan)">${a}</strong></span>
              <input type="range" min="0" max="15" value="${a}" id="cxModA" />
            </label>
            <label class="cx-slider-row">
              <span>Add B = <strong style="color:var(--amber)">+${b}</strong></span>
              <input type="range" min="0" max="15" value="${b}" id="cxModB" />
            </label>
            <div class="eq-box" style="margin:4px 0">
              (${a} + ${b}) mod 16 = <strong style="color:var(--emerald)">${sum}</strong>
              ${wraps > 0 ? '<br/><span style="color:var(--amber)">wrapped past 15 — overflow dropped!</span>' : '<br/><span style="color:var(--muted)">no wrap yet</span>'}
            </div>
          </div>
        </div>
      `;

      mount.querySelector('#cxModA').addEventListener('input', e => {
        this.sb.modA = Number(e.target.value);
        this.renderSandbox('mod', mount);
      });
      mount.querySelector('#cxModB').addEventListener('input', e => {
        this.sb.modB = Number(e.target.value);
        this.renderSandbox('mod', mount);
      });
    } else if (kind === 'carries') {
      const { carryA, carryB, carryFlipBit } = this.sb;
      const dx = 1 << carryFlipBit;
      const base = addWithCarries(carryA, carryB, 8);
      const pert = addWithCarries(carryA ^ dx, carryB, 8);
      const diffOut = base.sum ^ pert.sum;
      const clean = diffOut === dx;

      mount.innerHTML = `
        <div class="bit-row">
          ${[7, 6, 5, 4, 3, 2, 1, 0].map(b => {
            const active = b === carryFlipBit;
            const cls = active ? (b === 7 ? 'bit-switch emerald' : 'bit-switch amber') : 'bit-switch';
            return `<button class="${cls}" data-cbit="${b}">
              <span class="bit-val">b${b}</span>
              <span class="bit-wt">${hex2(1 << b)}</span>
            </button>`;
          }).join('')}
        </div>
        <div class="cx-readout-grid">
          <div class="cx-stat"><span>INPUT DIFF Δx</span><strong style="color:var(--amber)">${bin8(dx)}</strong></div>
          <div class="cx-stat"><span>OUTPUT DIFF Δy</span><strong style="color:${clean ? 'var(--emerald)' : 'var(--crimson)'}">${bin8(diffOut)}</strong></div>
          <div class="cx-stat"><span>CARRY LEAK?</span><strong style="color:${clean ? 'var(--emerald)' : 'var(--crimson)'}">${clean ? 'NONE (CLEAN)' : 'YES — RIPPLED LEFT'}</strong></div>
          <div class="cx-stat"><span>TEST PAIR</span><strong>${hex2(carryA)} + ${hex2(carryB)}</strong></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;">
          <span class="mono-dim">Try randomizing (a, b): b7 (0x80) NEVER leaks a carry!</span>
          <button class="btn-ghost-sm" id="cxRandCarry">RANDOMIZE (a, b)</button>
        </div>
      `;

      mount.querySelectorAll('[data-cbit]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.sb.carryFlipBit = Number(btn.dataset.cbit);
          this.audio?.playClick(340 + this.sb.carryFlipBit * 55, 0.08);
          this.renderSandbox('carries', mount);
        });
      });
      mount.querySelector('#cxRandCarry').addEventListener('click', () => {
        this.sb.carryA = Math.floor(Math.random() * 256);
        this.sb.carryB = Math.floor(Math.random() * 256);
        this.audio?.playClick(460, 0.06);
        this.renderSandbox('carries', mount);
      });
    } else if (kind === 'rotate') {
      const v = this.sb.rotVal;
      const bits = bin16(v);
      mount.innerHTML = `
        <div class="cx-rot-strip">
          ${bits.split('').map((ch, idx) => {
            const bitNum = 15 - idx;
            const isMsb = bitNum === 15;
            return `<span class="cx-rot-cell ${ch === '1' ? (isMsb ? 'emerald' : 'on') : ''}" title="bit ${bitNum}">
              <b>${ch}</b><i>${bitNum}</i>
            </span>`;
          }).join('')}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;margin-top:8px;">
          <span class="mono-dim">VALUE: <strong style="color:var(--cyan)">${hex4(v)}</strong> ${v === 0x8000 ? '· <strong style="color:var(--emerald)">LANDED ON MSB 0x8000!</strong>' : ''}</span>
          <div style="display:flex;gap:5px;">
            <button class="btn-amber-sm" id="cxRor7">ROR 7 (Speck)</button>
            <button class="btn-ghost-sm" id="cxRol2">ROL 2 (Speck)</button>
            <button class="btn-ghost-sm" id="cxRotReset">RESET 0x0040</button>
          </div>
        </div>
      `;
      mount.querySelector('#cxRor7').addEventListener('click', () => {
        this.sb.rotVal = ror16(this.sb.rotVal, 7);
        this.audio?.playClick(this.sb.rotVal === 0x8000 ? 784 : 520, 0.1);
        this.renderSandbox('rotate', mount);
      });
      mount.querySelector('#cxRol2').addEventListener('click', () => {
        this.sb.rotVal = rol16(this.sb.rotVal, 2);
        this.audio?.playClick(460, 0.08);
        this.renderSandbox('rotate', mount);
      });
      mount.querySelector('#cxRotReset').addEventListener('click', () => {
        this.sb.rotVal = 0x0040;
        this.audio?.playClick(300, 0.07);
        this.renderSandbox('rotate', mount);
      });
    } else if (kind === 'speck') {
      const { speckX, speckY, speckK, speckDx } = this.sb;
      const [x1, y1] = speck32Round(speckX, speckY, speckK);
      const [x1b, y1b] = speck32Round(speckX ^ speckDx, speckY, speckK);

      mount.innerHTML = `
        <div class="cx-readout-grid">
          <div class="cx-stat"><span>PLAIN (x, y)</span><strong>${hex4(speckX)}, ${hex4(speckY)}</strong></div>
          <div class="cx-stat"><span>ROUND KEY k</span><strong style="color:var(--amber)">${hex4(speckK)}</strong></div>
          <div class="cx-stat"><span>CIPHER (x', y')</span><strong>${hex4(x1)}, ${hex4(y1)}</strong></div>
          <div class="cx-stat"><span>DIFF (Δx', Δy')</span><strong style="color:var(--emerald)">${hex4(x1 ^ x1b)}, ${hex4(y1 ^ y1b)}</strong></div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;margin-top:8px;">
          <span class="mono-dim">Input diff Δx = ${hex4(speckDx)}: change k randomly — notice Δx' NEVER changes!</span>
          <button class="btn-amber-sm" id="cxRandKey">RANDOMIZE SECRET KEY k</button>
        </div>
      `;
      mount.querySelector('#cxRandKey').addEventListener('click', () => {
        this.sb.speckK = Math.floor(Math.random() * 65536);
        this.audio?.playClick(640, 0.09);
        this.renderSandbox('speck', mount);
      });
    } else if (kind === 'multiround') {
      const r = this.sb.frontierRounds;
      // Empirical live Monte Carlo sample of Speck32/64 differential Δ=(0x0040, 0x0000) across r rounds!
      const N = 256;
      const counts = new Map();
      let topDiff = 0;
      let topCount = 0;
      for (let i = 0; i < N; i++) {
        let ax = (i * 257 + 0x1337) & 0xffff;
        let ay = (i * 131 + 0x4242) & 0xffff;
        let bx = ax ^ 0x0040;
        let by = ay;
        for (let rnd = 0; rnd < r; rnd++) {
          const rk = (0x1918 + rnd * 0x1111) & 0xffff;
          [ax, ay] = speck32Round(ax, ay, rk);
          [bx, by] = speck32Round(bx, by, rk);
        }
        const key = `${hex4(ax ^ bx)},${hex4(ay ^ by)}`;
        const next = (counts.get(key) || 0) + 1;
        counts.set(key, next);
        if (next > topCount) {
          topCount = next;
          topDiff = key;
        }
      }
      const pct = ((topCount / N) * 100).toFixed(1);

      mount.innerHTML = `
        <label class="cx-slider-row">
          <span>Speck32/64 Rounds: <strong style="color:var(--amber)">${r} round${r > 1 ? 's' : ''}</strong> (256 live pairs with Δ₀ = 0x0040, 0x0000)</span>
          <input type="range" min="1" max="4" value="${r}" id="cxFrontierR" />
        </label>
        <div class="cx-readout-grid" style="margin-top:8px;">
          <div class="cx-stat"><span>TOP OUTPUT DIFF</span><strong style="color:var(--cyan)">${topDiff}</strong></div>
          <div class="cx-stat"><span>EMPIRICAL BIAS</span><strong style="color:${Number(pct) > 20 ? 'var(--emerald)' : 'var(--amber)'}">${pct}% (${topCount}/${N})</strong></div>
          <div class="cx-stat"><span>RANDOM NOISE</span><strong>0.00000002%</strong></div>
          <div class="cx-stat"><span>DISTINCT DIFFS</span><strong>${counts.size} / ${N}</strong></div>
        </div>
        <p class="mono-dim" style="margin:6px 0 0">Slide from 1 → 4 rounds: watch a 100% deterministic trail decay into a faint statistical bias—still millions of times stronger than random noise!</p>
      `;
      mount.querySelector('#cxFrontierR').addEventListener('input', e => {
        this.sb.frontierRounds = Number(e.target.value);
        this.audio?.playClick(420 + this.sb.frontierRounds * 60, 0.08);
        this.renderSandbox('multiround', mount);
      });
    }
  }
}
