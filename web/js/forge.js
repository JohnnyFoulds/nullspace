// NULLSPACE // Cipher Forge — Zero-Backend Shareable Custom Cryptanalysis Challenges (#forge=...)

import { speck32Round, modInv, hex2, hex4 } from './crypto.js';

export function encodeForgePayload(spec) {
  return btoa(JSON.stringify({ v: 1, ...spec })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeForgePayload(hashStr) {
  if (!hashStr || !hashStr.startsWith('#forge=')) return null;
  try {
    let b64 = hashStr.slice(7).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const obj = JSON.parse(atob(b64));
    if (!obj || !['xor', 'speck', 'ecdsa'].includes(obj.kind)) return null;
    return obj;
  } catch {
    return null;
  }
}

/**
 * Turns a decoded forge spec into a live playable contract compatible with the 3D cyberdeck.
 */
export function buildForgedContract(spec) {
  const author = (spec.author || 'OPERATIVE').slice(0, 18).toUpperCase();
  const title = (spec.title || 'CUSTOM VAULT').slice(0, 22).toUpperCase();

  if (spec.kind === 'xor') {
    const plain = (spec.plain || 'NULLSPACE_79500').replace(/[^\x20-\x7e]/g, '').slice(0, 18) || 'NULLSPACE';
    const secretKey = (Number(spec.key) & 0xff) || 0x5a;
    const cipher = Array.from(plain).map(ch => ch.charCodeAt(0) ^ secretKey);
    const firstCh = plain[0];
    return {
      id: 'forged',
      baseMode: 'xor',
      act: `CIPHER FORGE // BY ${author}`,
      code: 'FORGE',
      shortName: 'Forged',
      name: title,
      district: `COMMUNITY CHALLENGE · XOR`,
      broker: `FORGED BY ${author}`,
      rewardModule: 'FORGED BREACH RECEIPT',
      sourceTag: `CUSTOM XOR BEACON · ${plain.length} BYTES`,
      briefing: `Custom Cipher Forge challenge created by ${author}. Recover the 1-byte XOR mask hiding this ${plain.length}-byte beacon (known first letter: '${firstCh}').`,
      intelDrop: `FORGED BEACON DECODED: "${plain}" (key ${hex2(secretKey)})!`,
      data: { plaintext: plain, secretKey, cipher, cribChar: firstCh },
      objective: `Crack the custom XOR mask using crib '${firstCh}' or bit switches.`,
      paperTitle: `FORGED // ${title}`,
      paperFieldNotes: `<h3>Community XOR Challenge</h3><p>Intercepted ${plain.length} bytes encrypted with a secret 8-bit XOR mask. Known first character: <code>'${firstCh}'</code> (${hex2(firstCh.charCodeAt(0))}).</p>`,
      paperRigour: `<h3>Custom XOR Verification</h3><div class="eq-box">k = C[0] ⊕ '${firstCh}'</div>`,
      marginNote: `"Forged by ${author}. Share the #forge= URL to challenge other operatives!" — V.`,
      starterPython: `# Cipher Forge Custom XOR Challenge (by ${author})\n# Available: cipher, oracle.submit(key)\n\nkey = cipher[0] ^ ord('${firstCh.replace(/'/g, "\\'")}')\nprint("RECOVERED KEY:", hex(key), "->", ''.join(chr(b ^ key) for b in cipher))\noracle.submit(key)\n`,
      benchmarks: {
        queries: { label: 'QUERIES', bars: [95, 36, 18, 10, 6, 4], ideal: 1 },
        ops: { label: 'OPS', bars: [92, 46, 22, 14, 8, 4], ideal: 4 },
        lines: { label: 'FOOTPRINT', bars: [45, 90, 58, 28, 14, 8], ideal: 3 }
      }
    };
  }

  if (spec.kind === 'ecdsa') {
    const n = 10007;
    const privKeyD = Math.max(2, Math.min(n - 2, Number(spec.d) || 3141));
    const reusedK = Math.max(2, Math.min(n - 2, Number(spec.k) || 2718));
    const r = Math.max(2, Math.min(n - 2, Number(spec.r) || 4129));
    const z1 = 1337;
    const z2 = 8821;
    const kInv = modInv(reusedK, n);
    const s1 = Number((BigInt(kInv) * (BigInt(z1) + BigInt(r) * BigInt(privKeyD))) % BigInt(n));
    const s2 = Number((BigInt(kInv) * (BigInt(z2) + BigInt(r) * BigInt(privKeyD))) % BigInt(n));
    return {
      id: 'forged',
      baseMode: 'ecdsa',
      act: `CIPHER FORGE // BY ${author}`,
      code: 'FORGE',
      shortName: 'Forged',
      name: title,
      district: `COMMUNITY CHALLENGE · ECDSA`,
      broker: `FORGED BY ${author}`,
      rewardModule: 'FORGED BREACH RECEIPT',
      sourceTag: `CUSTOM ECDSA REUSE · mod ${n}`,
      briefing: `Custom ECDSA nonce-reuse challenge forged by ${author}. Two signatures share r = ${r} (mod ${n}). Extract both the reused nonce k and the private key d!`,
      intelDrop: `FORGED ECDSA WALLET CRACKED: nonce k = ${reusedK}, private key d = ${privKeyD}!`,
      data: { n, r, z1, s1, z2, s2, reusedK, privKeyD },
      objective: `Recover reused nonce k and private key d from the two signatures sharing r = ${r} mod ${n}.`,
      paperTitle: `FORGED // ${title}`,
      paperFieldNotes: `<h3>Community ECDSA Nonce Reuse</h3><p>Solve <code>k ≡ (z₁ − z₂)·(s₁ − s₂)⁻¹ (mod ${n})</code> then <code>d ≡ (s₁·k − z₁)·r⁻¹ (mod ${n})</code>.</p>`,
      paperRigour: `<h3>ECDSA Extraction</h3><div class="eq-box">r = ${r}, s₁ = ${s1}, s₂ = ${s2} (mod ${n})</div>`,
      marginNote: `"Forged by ${author}. Two signatures, one repeated nonce, instant private-key recovery." — V.`,
      starterPython: `# Cipher Forge Custom ECDSA Challenge (by ${author})\n# Available: n, r, z1, s1, z2, s2, mod_inv(a, m), oracle.submit(k, d)\n\nk = ((z1 - z2) * mod_inv(s1 - s2, n)) % n\nif k < 0:\n    k += n\nd = ((s1 * k - z1) * mod_inv(r, n)) % n\nif d < 0:\n    d += n\nprint("FORGED ECDSA -> k =", k, "d =", d)\noracle.submit(k, d)\n`,
      benchmarks: {
        queries: { label: 'SIGS', bars: [95, 32, 16, 10, 6, 4], ideal: 2 },
        ops: { label: 'OPS', bars: [92, 48, 24, 14, 10, 6], ideal: 8 },
        lines: { label: 'FOOTPRINT', bars: [44, 90, 62, 30, 15, 8], ideal: 8 }
      }
    };
  }

  // Default: 1-round Speck32/64 custom vault
  const x0 = (Number(spec.x0) & 0xffff) || 0x4e55;
  const y0 = (Number(spec.y0) & 0xffff) || 0x4c4c;
  const secretKey = (Number(spec.key) & 0xffff) || 0x7950;
  const [x1, y1] = speck32Round(x0, y0, secretKey);
  return {
    id: 'forged',
    baseMode: 'speck',
    act: `CIPHER FORGE // BY ${author}`,
    code: 'FORGE',
    shortName: 'Forged',
    name: title,
    district: `COMMUNITY CHALLENGE · SPECK32`,
    broker: `FORGED BY ${author}`,
    rewardModule: 'FORGED BREACH RECEIPT',
    sourceTag: `CUSTOM SPECK32/64 1R VAULT`,
    briefing: `Custom 1-round Speck32/64 vault forged by ${author}. Recover the secret 16-bit key k₀ from (${hex4(x0)}, ${hex4(y0)}) → (${hex4(x1)}, ${hex4(y1)}).`,
    intelDrop: `FORGED SPECK32/64 VAULT BREACHED: k₀ = ${hex4(secretKey)}!`,
    data: { x0, y0, x1, y1, secretKey },
    objective: `Peel custom 16-bit Speck32/64 key k₀ from (${hex4(x0)}, ${hex4(y0)}) → (${hex4(x1)}, ${hex4(y1)}).`,
    paperTitle: `FORGED // ${title}`,
    paperFieldNotes: `<h3>Community Speck32/64 Vault</h3><p>Compute the keyless ARX mix <code>(ROR₇(x₀) + y₀) mod 2¹⁶</code> and XOR with <code>x₁</code> to peel <code>k₀</code>.</p>`,
    paperRigour: `<h3>1-Round Speck32/64 Inversion</h3><div class="eq-box">k₀ = ((ROR₇(${hex4(x0)}) + ${hex4(y0)}) &amp; 0xFFFF) ⊕ ${hex4(x1)}</div>`,
    marginNote: `"Forged by ${author}. Share the URL hash with any operative to test their Python 3 speed!" — V.`,
    starterPython: `# Cipher Forge Custom Speck32/64 Challenge (by ${author})\n# Available: x0, y0, x1, y1, ror16(v, r), oracle.submit(k0)\n\nk0 = ((ror16(x0, 7) + y0) & 0xFFFF) ^ x1\nprint("FORGED SPECK KEY:", hex(k0))\noracle.submit(k0)\n`,
    benchmarks: {
      queries: { label: 'PAIRS', bars: [95, 32, 18, 12, 8, 5], ideal: 1 },
      ops: { label: 'CYCLES', bars: [92, 44, 24, 15, 10, 40], ideal: 3 },
      lines: { label: 'FOOTPRINT', bars: [45, 92, 60, 28, 14, 8], ideal: 3 }
    }
  };
}

export class CipherForgeModal {
  constructor(audio, onLaunchForged) {
    this.audio = audio;
    this.onLaunchForged = onLaunchForged;
    this.kind = 'speck';
    this.mount();
  }

  mount() {
    const overlay = document.createElement('div');
    overlay.id = 'forgeOverlay';
    overlay.className = 'codex-overlay hidden';
    overlay.innerHTML = `
      <div class="codex-modal ops-modal" style="max-width:680px;height:auto;max-height:86vh;" role="dialog" aria-modal="true" aria-label="NULLSPACE Cipher Forge">
        <header class="codex-head">
          <div class="codex-head-left">
            <span class="codex-badge">⚡ CIPHER FORGE</span>
            <span class="codex-subtitle">SHAREABLE ZERO-BACKEND #forge= CHALLENGES</span>
          </div>
          <div class="codex-head-right">
            <button id="forgeClose" class="btn-ghost-sm">ESC ✕</button>
          </div>
        </header>
        <div id="forgeBody" class="ops-scroll" style="gap:12px;"></div>
      </div>
    `;
    document.body.appendChild(overlay);
    this.overlay = overlay;
    overlay.addEventListener('click', e => { if (e.target === overlay) this.close(); });
    overlay.querySelector('#forgeClose').addEventListener('click', () => this.close());
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !this.overlay.classList.contains('hidden')) this.close();
    });
  }

  open() {
    this.render();
    this.overlay.classList.remove('hidden');
    this.audio?.playClick(620, 0.08);
  }

  close() {
    this.overlay.classList.add('hidden');
    this.audio?.playClick(300, 0.06);
  }

  render() {
    const body = this.overlay.querySelector('#forgeBody');
    const fields = this.kind === 'xor'
      ? `
        <label class="forge-row"><span>PLAINTEXT</span><input id="fgPlain" type="text" value="GHOST_SIGNAL_42" maxlength="18" class="forge-input"/></label>
        <label class="forge-row"><span>XOR KEY (1-255)</span><input id="fgKey" type="number" min="1" max="255" value="165" class="forge-input"/></label>
      `
      : this.kind === 'ecdsa'
      ? `
        <label class="forge-row"><span>PRIVATE KEY d (mod 10007)</span><input id="fgD" type="number" min="2" max="10005" value="3141" class="forge-input"/></label>
        <label class="forge-row"><span>REUSED NONCE k</span><input id="fgK" type="number" min="2" max="10005" value="2718" class="forge-input"/></label>
      `
      : `
        <label class="forge-row"><span>PLAIN x₀ (0-65535)</span><input id="fgX0" type="number" min="1" max="65535" value="20053" class="forge-input"/></label>
        <label class="forge-row"><span>PLAIN y₀ (0-65535)</span><input id="fgY0" type="number" min="1" max="65535" value="19532" class="forge-input"/></label>
        <label class="forge-row"><span>SECRET KEY k₀</span><input id="fgKey" type="number" min="1" max="65535" value="31056" class="forge-input"/></label>
      `;

    body.innerHTML = `
      <div class="filter-group">
        <button class="filter-pill ${this.kind === 'xor' ? 'active' : ''}" data-fk="xor">XOR BEACON</button>
        <button class="filter-pill ${this.kind === 'speck' ? 'active' : ''}" data-fk="speck">SPECK32/64 1R</button>
        <button class="filter-pill ${this.kind === 'ecdsa' ? 'active' : ''}" data-fk="ecdsa">ECDSA NONCE REUSE</button>
      </div>
      <div class="rig-bar" style="display:flex;flex-direction:column;gap:8px;">
        <label class="forge-row"><span>CHALLENGE TITLE</span><input id="fgTitle" type="text" value="SYNDICATE VAULT" maxlength="22" class="forge-input"/></label>
        <label class="forge-row"><span>AUTHOR CALLSIGN</span><input id="fgAuthor" type="text" value="RUNNER_01" maxlength="16" class="forge-input"/></label>
        ${fields}
      </div>
      <div class="probe-actions">
        <button class="btn-ghost-sm" id="btnForgeCopy">COPY #forge= URL</button>
        <button class="btn-primary-sm" id="btnForgeLaunch">⚡ LAUNCH IN 3D DECK ▸</button>
      </div>
      <div id="fgStatus" class="mono-dim" style="min-height:16px;"></div>
    `;

    body.querySelectorAll('[data-fk]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.kind = btn.dataset.fk;
        this.audio?.playClick(500, 0.06);
        this.render();
      });
    });

    const collectSpec = () => {
      const base = {
        kind: this.kind,
        title: body.querySelector('#fgTitle').value.trim() || 'CUSTOM VAULT',
        author: body.querySelector('#fgAuthor').value.trim() || 'OPERATIVE'
      };
      if (this.kind === 'xor') {
        return { ...base, plain: body.querySelector('#fgPlain').value, key: Number(body.querySelector('#fgKey').value) || 0x5a };
      }
      if (this.kind === 'ecdsa') {
        return { ...base, d: Number(body.querySelector('#fgD').value) || 3141, k: Number(body.querySelector('#fgK').value) || 2718, r: 4129 };
      }
      return {
        ...base,
        x0: Number(body.querySelector('#fgX0').value) || 0x4e55,
        y0: Number(body.querySelector('#fgY0').value) || 0x4c4c,
        key: Number(body.querySelector('#fgKey').value) || 0x7950
      };
    };

    body.querySelector('#btnForgeCopy').addEventListener('click', () => {
      const spec = collectSpec();
      const hash = `#forge=${encodeForgePayload(spec)}`;
      const fullUrl = `${window.location.origin}${window.location.pathname}${hash}`;
      window.location.hash = hash;
      navigator.clipboard?.writeText(fullUrl).catch(() => {});
      body.querySelector('#fgStatus').textContent = `COPIED SHAREABLE URL: ${hash.slice(0, 54)}...`;
      this.audio?.playClick(820, 0.12);
    });

    body.querySelector('#btnForgeLaunch').addEventListener('click', () => {
      const spec = collectSpec();
      window.location.hash = `#forge=${encodeForgePayload(spec)}`;
      this.close();
      this.onLaunchForged?.(buildForgedContract(spec));
    });
  }
}
