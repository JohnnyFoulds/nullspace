// NULLSPACE // Main Cyberdeck Controller (Zero-Bloat Native ESM)
import { VaultScene3D } from './scene3d.js';
import { CyberAudioEngine } from './audio.js';
import { SignalOscilloscope } from './oscilloscope.js';
import { CONTRACTS } from './contracts.js';
import {
  ror16,
  speck32Round,
  addWithCarries,
  exactAddDiffProbability8,
  scoreSpeck2Candidates,
  hex2,
  hex4,
  bin8
} from './crypto.js';
import { runPythonExploit } from './pythonRunner.js';
import { CodexController } from './codex.js';

function loadSavedClearance() {
  try {
    const raw = localStorage.getItem('nullspace_solved_v1');
    if (raw) return { xor: false, carry: false, speck: false, trail: false, ...JSON.parse(raw) };
  } catch {}
  return { xor: false, carry: false, speck: false, trail: false };
}

const appState = {
  contractId: 'xor',
  paperMode: 'field',
  workbenchMode: 'patchbay',
  pocketPreview: false,
  mobileTab: 'probe',
  solved: loadSavedClearance(),
  lastScores: {},

  xor: { mask: 0x00, cribUsed: false, queries: 0 },
  carry: { probeBit: 0, probes: 1 },
  speck: { computedPre: false, recoveredKey: null, diffPulse: false },
  trail: { pairCount: 0, scores: new Array(32).fill(0), selectedIdx: null },

  pythonBuffers: {
    xor: CONTRACTS.xor.starterPython,
    carry: CONTRACTS.carry.starterPython,
    speck: CONTRACTS.speck.starterPython,
    trail: CONTRACTS.trail.starterPython
  }
};

const $ = id => document.getElementById(id);
const appEl = $('app');
const audio = new CyberAudioEngine();
const osc = new SignalOscilloscope($('oscCanvas'));
const codex = new CodexController(audio);

// Direct 3D Raycast Interactions: click glowing 3D prisms & key towers right in the Three.js scene!
const scene3d = new VaultScene3D($('threeContainer'), {
  onObjectHover: info => {
    const chip = $('hudTelemetry');
    if (info && info.label) {
      chip.textContent = info.label;
      chip.classList.add('hot');
    } else {
      chip.textContent = 'DRAG TO ORBIT · CLICK 3D NODES';
      chip.classList.remove('hot');
    }
  },
  onObjectClick: info => {
    if (!info) return;
    if (info.kind === 'xor-bit' && appState.contractId === 'xor') {
      toggleXorBit(info.bitIndex);
    } else if (info.kind === 'carry-bit' && appState.contractId === 'carry') {
      selectCarryBit(info.bitIndex);
    } else if (info.kind === 'trail-tower' && appState.contractId === 'trail') {
      appState.trail.selectedIdx = info.index;
      audio.playClick(420 + info.index * 16, 0.08);
      const s = appState.trail.scores[info.index] || 0;
      const n = appState.trail.pairCount;
      logTerminal(`> [3D RAYCAST] Selected tower #${info.index} -> k₁ = ${info.kHex} (score: ${s}/${n})`);
      renderAll();
    }
  }
});

function logTerminal(lines, clear = false) {
  const el = $('terminalLog');
  const text = Array.isArray(lines) ? lines.join('\n') : String(lines);
  el.textContent = clear ? text : (el.textContent ? el.textContent + '\n' + text : text);
  el.scrollTop = el.scrollHeight;
}

function saveClearance() {
  try {
    localStorage.setItem('nullspace_solved_v1', JSON.stringify(appState.solved));
  } catch {}
}

function markBreached(contractId, score) {
  const wasSolved = appState.solved[contractId];
  appState.solved[contractId] = true;
  appState.lastScores[contractId] = score;
  saveClearance();
  scene3d.triggerBreachFlash();
  osc.setState(1, 1.0);
  if (!wasSolved) audio.playBreachChord();
  else audio.playClick(880, 0.25);

  document.querySelectorAll('.contract-pill').forEach(btn => {
    btn.classList.toggle('solved', Boolean(appState.solved[btn.dataset.contract]));
  });
}

function toggleXorBit(b) {
  const c = CONTRACTS.xor;
  appState.xor.mask ^= 1 << b;
  appState.xor.queries++;
  audio.playBitFlip(b, ((appState.xor.mask >>> b) & 1) === 1);
  osc.setState(getCurrentClarity(), 0.45);
  if (appState.xor.mask === c.data.secretKey) {
    markBreached('xor', { queries: appState.xor.queries, ops: appState.xor.queries, lines: 3 });
    logTerminal([
      `> XOR mask ${hex2(c.data.secretKey)} applied to 10-byte beacon`,
      `> Plaintext recovered: "${c.data.plaintext}"`,
      `> [LOCK BREACHED] Self-canceling mask verified!`
    ]);
  }
  renderAll();
}

function selectCarryBit(bit) {
  appState.carry.probeBit = bit;
  appState.carry.probes++;
  const p = exactAddDiffProbability8(1 << bit).probability;
  if (p === 1.0) {
    audio.playClick(740, 0.22);
    logTerminal(`> Probed b${bit} (${hex2(1 << bit)}): ZERO carry leakage! Pr = 1.000 across all 65,536 pairs.`);
  } else {
    audio.playSpark(7 - bit);
    logTerminal(`> Probed b${bit} (${hex2(1 << bit)}): Carry sparks detected! Exact Pr = ${(p * 100).toFixed(1)}%.`);
  }
  osc.setState(getCurrentClarity(), 0.55);
  renderAll();
}

function fireTrailBatch(addCount) {
  const c = CONTRACTS.trail.data;
  const nextCount = Math.min(c.pairs.length, appState.trail.pairCount + addCount);
  appState.trail.pairCount = nextCount;
  appState.trail.scores = scoreSpeck2Candidates(c.pairs.slice(0, nextCount), c.lowMask);
  const maxS = Math.max(...appState.trail.scores);
  const bestIdx = appState.trail.scores.indexOf(maxS);
  const ties = appState.trail.scores.filter(s => s === maxS).length;
  appState.trail.selectedIdx = bestIdx;

  scene3d.triggerRainPulse();
  audio.playClick(ties === 1 ? 740 : 480, 0.18);
  osc.setState(getCurrentClarity(), 0.72);

  const bestKey = ((bestIdx << 9) | c.lowMask) & 0xffff;
  logTerminal([
    `> Fired ${nextCount} chosen Speck32/64 pairs (Δx₀ = 0x0040) across 32 candidate towers`,
    `> Leading peak: tower #${bestIdx} (${hex4(bestKey)}) = ${maxS}/${nextCount} (${Math.round((maxS / nextCount) * 100)}%)` +
      (ties > 1 ? ` · [${ties} tied — fire more pairs to separate!]` : ` · [UNIQUE PEAK ISOLATED!]`)
  ]);
  renderAll();
}

function getCurrentClarity() {
  if (appState.contractId === 'xor') {
    const { secretKey } = CONTRACTS.xor.data;
    const m = appState.xor.mask;
    if (m === secretKey) return 1.0;
    let same = 0;
    for (let i = 0; i < 8; i++) {
      if (((m >>> i) & 1) === ((secretKey >>> i) & 1)) same++;
    }
    return Math.max(0, (same - 2) / 6) * 0.85;
  }
  if (appState.contractId === 'carry') {
    if (appState.solved.carry) return 1.0;
    return exactAddDiffProbability8(1 << appState.carry.probeBit).probability === 1.0 ? 0.92 : 0.35;
  }
  if (appState.contractId === 'speck') {
    if (appState.solved.speck) return 1.0;
    if (appState.speck.computedPre) return 0.62;
    if (appState.speck.diffPulse) return 0.45;
    return 0.15;
  }
  if (appState.contractId === 'trail') {
    if (appState.solved.trail) return 1.0;
    if (appState.trail.pairCount === 0) return 0.12;
    const maxS = Math.max(...appState.trail.scores);
    const runner = Math.max(...appState.trail.scores.filter((_, i) => i !== appState.trail.scores.indexOf(maxS)));
    const sep = (maxS - runner) / Math.max(1, appState.trail.pairCount);
    return Math.min(0.92, 0.35 + (appState.trail.pairCount / 48) * 0.4 + sep * 2.5);
  }
  return 0;
}

function syncVisuals() {
  const c = CONTRACTS[appState.contractId];
  const clarity = getCurrentClarity();
  const breached = appState.solved[appState.contractId];

  audio.setClarity(clarity);
  osc.setState(clarity);

  const pct = Math.round(clarity * 100);
  $('clarityMetric').textContent = breached ? 'LOCK BREACHED' : `ENTROPY: ${100 - pct}%`;
  $('entropyFill').style.width = `${pct}%`;
  $('entropyFill').classList.toggle('breached', breached);
  $('entropyLabel').textContent = `SIGNAL LOCK: ${pct}%`;
  $('breachBanner').classList.toggle('hidden', !breached);

  const solvedCount = Object.values(appState.solved).filter(Boolean).length;
  const badge = $('statusBadge');
  badge.textContent = breached ? `[BREACHED · ${solvedCount}/4]` : `[ONLINE · ${solvedCount}/4]`;
  badge.classList.toggle('breached', breached);
  $('oscMeta').textContent = breached
    ? 'FREQ: D-MIN9 LOCKED · SIGNAL PURE'
    : `FREQ: D-PHRYGIAN · CLARITY ${pct}%`;

  if (appState.contractId === 'xor') {
    scene3d.updateXorVisuals(appState.xor.mask, clarity, breached);
  } else if (appState.contractId === 'carry') {
    const { sampleA, sampleB } = c.data;
    const dx = 1 << appState.carry.probeBit;
    const base = addWithCarries(sampleA, sampleB, 8);
    const flipped = addWithCarries(sampleA ^ dx, sampleB, 8);
    const diffCarries = base.carriesMask ^ flipped.carriesMask;
    const stats = exactAddDiffProbability8(dx);
    scene3d.updateCarryVisuals(appState.carry.probeBit, diffCarries, flipped.overflow !== base.overflow, stats.probability, breached);
  } else if (appState.contractId === 'speck') {
    scene3d.updateSpeckVisuals(clarity, breached, appState.speck.diffPulse);
  } else if (appState.contractId === 'trail') {
    scene3d.updateTrailVisuals(appState.trail.scores, appState.trail.pairCount, appState.trail.selectedIdx, breached);
  }
}

function renderPaper() {
  const c = CONTRACTS[appState.contractId];
  $('paperHeader').textContent = c.paperTitle;
  $('sourceTag').textContent = c.sourceTag;
  $('paperHtml').innerHTML = appState.paperMode === 'field' ? c.paperFieldNotes : c.paperRigour;
  $('marginNoteText').textContent = c.marginNote;

  $('btnFieldNotes').classList.toggle('active', appState.paperMode === 'field');
  $('btnRigour').classList.toggle('active', appState.paperMode === 'rigour');

  $('paperHtml').querySelectorAll('[data-codex]').forEach(link => {
    link.addEventListener('click', () => {
      codex.open(link.dataset.codex, appState.paperMode === 'rigour' ? 'rigour' : 'intuition');
    });
  });
}

function renderProbeDock() {
  const dock = $('probeDock');
  const c = CONTRACTS[appState.contractId];

  if (appState.contractId === 'xor') {
    const { cipher, secretKey } = c.data;
    const mask = appState.xor.mask;
    const decoded = cipher
      .map(b => {
        const ch = b ^ mask;
        return ch >= 32 && ch <= 126 ? String.fromCharCode(ch) : '·';
      })
      .join('');
    const breached = mask === secretKey;

    const bitsHtml = [7, 6, 5, 4, 3, 2, 1, 0]
      .map(bit => {
        const isOn = ((mask >>> bit) & 1) === 1;
        const cls = breached ? 'bit-switch emerald' : isOn ? 'bit-switch on' : 'bit-switch';
        return `<button class="${cls}" data-xor-bit="${bit}">
          <span class="bit-val">${isOn ? '1' : '0'}</span>
          <span class="bit-wt">+${1 << bit}</span>
        </button>`;
      })
      .join('');

    dock.innerHTML = `
      <div class="decoded-strip">
        <span>MASK: <strong style="color:var(--cyan)">${hex2(mask)}</strong> (${bin8(mask)})</span>
        <span class="decoded-chars ${breached ? 'breached' : ''}">${decoded}</span>
      </div>
      <div class="bit-row">${bitsHtml}</div>
      <div class="probe-actions">
        <button class="btn-amber-sm" id="btnXorCrib">⚡ CRIB SHORTCUT: C[0] ^ 'N'</button>
        <div style="display:flex;gap:6px;">
          <button class="btn-ghost-sm" id="btnXorClear">RESET 0x00</button>
          <button class="btn-primary-sm" id="btnXorSubmit">${breached ? 'NEXT: OP-02 ▸' : 'VERIFY MASK'}</button>
        </div>
      </div>
    `;

    dock.querySelectorAll('[data-xor-bit]').forEach(btn => {
      btn.addEventListener('click', () => toggleXorBit(Number(btn.dataset.xorBit)));
    });

    $('btnXorCrib').addEventListener('click', () => {
      const derived = cipher[0] ^ 'N'.charCodeAt(0);
      appState.xor.mask = derived;
      appState.xor.cribUsed = true;
      appState.xor.queries = 1;
      markBreached('xor', { queries: 1, ops: 1, lines: 2 });
      logTerminal([
        `> CRIB SHORTCUT: cipher[0] (${hex2(cipher[0])}) ^ ord('N') (0x4E) = ${hex2(derived)}`,
        `> Decoded beacon: "${c.data.plaintext}" in 1 SINGLE OPERATION!`,
        `> [LOCK BREACHED] Top 4% Pareto efficiency achieved.`
      ]);
      renderAll();
    });

    $('btnXorClear').addEventListener('click', () => {
      appState.xor.mask = 0;
      appState.solved.xor = false;
      audio.playClick(240, 0.08);
      renderAll();
    });

    $('btnXorSubmit').addEventListener('click', () => {
      if (appState.xor.mask === secretKey) switchContract('carry');
      else {
        audio.playSpark(1);
        logTerminal(`> Mask ${hex2(appState.xor.mask)} yields "${decoded}" — still scrambled. Click 3D bit prisms or try the Crib Shortcut!`);
      }
    });
  } else if (appState.contractId === 'carry') {
    const dx = 1 << appState.carry.probeBit;
    const stats = exactAddDiffProbability8(dx);
    const isSilent = stats.probability === 1.0;

    const bitsHtml = [7, 6, 5, 4, 3, 2, 1, 0]
      .map(bit => {
        const active = bit === appState.carry.probeBit;
        const cls = active ? (isSilent ? 'bit-switch emerald' : 'bit-switch amber') : 'bit-switch';
        return `<button class="${cls}" data-carry-bit="${bit}">
          <span class="bit-val">b${bit}</span>
          <span class="bit-wt">${hex2(1 << bit)}</span>
        </button>`;
      })
      .join('');

    dock.innerHTML = `
      <div class="decoded-strip">
        <span>PROBE Δx = <strong style="color:var(--amber)">${hex2(dx)}</strong> (bit ${appState.carry.probeBit})</span>
        <span style="color:${isSilent ? 'var(--emerald)' : 'var(--amber)'};font-weight:800;">
          Pr(CLEAN) = ${(stats.probability * 100).toFixed(1)}% (${stats.matches.toLocaleString()}/65,536)
        </span>
      </div>
      <div class="bit-row">${bitsHtml}</div>
      <div class="probe-actions">
        <span class="mono-dim">${isSilent ? 'ZERO CARRIES! Carry fell cleanly off mod 256!' : 'Click 3D prisms or buttons below to silence carries.'}</span>
        <button class="btn-primary-sm" id="btnCarryFire">${appState.solved.carry ? 'NEXT: SPECK 1R ▸' : 'FIRE PROBE AT LOCK'}</button>
      </div>
    `;

    dock.querySelectorAll('[data-carry-bit]').forEach(btn => {
      btn.addEventListener('click', () => selectCarryBit(Number(btn.dataset.carryBit)));
    });

    $('btnCarryFire').addEventListener('click', () => {
      if (appState.solved.carry) {
        switchContract('speck');
        return;
      }
      if (appState.carry.probeBit === 7) {
        markBreached('carry', { queries: appState.carry.probes, ops: appState.carry.probes, lines: 5 });
        logTerminal([
          `> Injected MSB differential Δx = 0x80 into modular adder...`,
          `> Exact Lipmaa–Moriai xdp+(0x80, 0 -> 0x80) = 1.000`,
          `> [LOCK BREACHED] You discovered the silent top bit of ARX cryptography!`
        ]);
        renderAll();
      } else {
        audio.playSpark(3);
        logTerminal(`> Lock rejected Δx = ${hex2(dx)} (Pr = ${(stats.probability * 100).toFixed(1)}% < 100%). Carries leaked!`);
      }
    });
  } else if (appState.contractId === 'speck') {
    const { x0, y0, x1, y1, secretKey } = c.data;
    const preKey = (ror16(x0, 7) + y0) & 0xffff;
    const breached = appState.solved.speck;

    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell">
          <div class="speck-k">PLAIN (x₀, y₀)</div>
          <div class="speck-v">${hex4(x0)}, ${hex4(y0)}</div>
        </div>
        <div class="speck-cell">
          <div class="speck-k">KEYLESS PRE-MIX</div>
          <div class="speck-v">${appState.speck.computedPre || breached ? hex4(preKey) : '????'}</div>
        </div>
        <div class="speck-cell">
          <div class="speck-k">CIPHER (x₁, y₁)</div>
          <div class="speck-v">${hex4(x1)}, ${hex4(y1)}</div>
        </div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}">
          <div class="speck-k">ROUND KEY k₀</div>
          <div class="speck-v">${breached ? hex4(secretKey) : 'LOCKED'}</div>
        </div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-ghost-sm" id="btnSpeckPre">1. KEYLESS ARX</button>
          <button class="btn-amber-sm" id="btnSpeckPeel">2. PEEL k₀ = pre ^ x₁</button>
          <button class="btn-ghost-sm" id="btnSpeckDiff">PULSE Δ=0x8000</button>
        </div>
        <button class="btn-primary-sm" id="btnSpeckNext">${breached ? 'NEXT: SPECK 2R ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;

    $('btnSpeckPre').addEventListener('click', () => {
      appState.speck.computedPre = true;
      audio.playClick(493.88, 0.16);
      osc.setState(0.62, 0.5);
      logTerminal([
        `> ROR7(${hex4(x0)}) = ${hex4(ror16(x0, 7))}`,
        `> Keyless pre_key = (ROR7(x₀) + y₀) mod 2^16 = ${hex4(preKey)}`,
        `> Now only ONE XOR with k₀ separates ${hex4(preKey)} from ciphertext x₁ (${hex4(x1)})!`
      ]);
      renderAll();
    });

    $('btnSpeckPeel').addEventListener('click', () => {
      appState.speck.computedPre = true;
      const recovered = preKey ^ x1;
      const [vx, vy] = speck32Round(x0, y0, recovered);
      appState.speck.recoveredKey = recovered;
      markBreached('speck', { queries: 1, ops: 3, lines: 5 });
      logTerminal([
        `> Peeling key: k₀ = ${hex4(preKey)} ^ ${hex4(x1)} = ${hex4(recovered)}`,
        `> Re-encrypting Speck32/64(${hex4(x0)}, ${hex4(y0)}, ${hex4(recovered)}) -> (${hex4(vx)}, ${hex4(vy)})`,
        `> EXACT MATCH! [SPECK32/64 ROUND-1 VAULT SHATTERED]`
      ]);
      renderAll();
    });

    $('btnSpeckDiff').addEventListener('click', () => {
      appState.speck.diffPulse = !appState.speck.diffPulse;
      audio.playClick(659.25, 0.18);
      osc.setState(getCurrentClarity(), 0.65);
      const [ax, ay] = speck32Round(x0, y0, secretKey);
      const [bx, by] = speck32Round(x0 ^ 0x0040, y0, secretKey);
      logTerminal([
        `> [DIFFERENTIAL PULSE] Injected Δx₀ = 0x0040 -> ROR7(0x0040) = 0x8000 (OP-02 Silent Top Bit!)`,
        `> Output diff Δx₁ = ${hex4(ax ^ bx)} | Δy₁ = ${hex4(ay ^ by)} — secret key k₀ VANISHED cleanly!`
      ]);
      renderAll();
    });

    $('btnSpeckNext').addEventListener('click', () => {
      if (breached) switchContract('trail');
      else {
        appState.workbenchMode = 'python';
        appState.mobileTab = 'python';
        renderAll();
      }
    });
  } else if (appState.contractId === 'trail') {
    const { lowMask, secretK1 } = c.data;
    const n = appState.trail.pairCount;
    const maxS = n > 0 ? Math.max(...appState.trail.scores) : 0;
    const bestIdx = n > 0 ? appState.trail.scores.indexOf(maxS) : null;
    const sel = appState.trail.selectedIdx !== null ? appState.trail.selectedIdx : bestIdx;
    const selKey = sel !== null ? (((sel << 9) | lowMask) & 0xffff) : null;
    const selScore = sel !== null && n > 0 ? appState.trail.scores[sel] : 0;
    const breached = appState.solved.trail;

    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell">
          <div class="speck-k">CHOSEN PAIRS</div>
          <div class="speck-v">${n} / 64</div>
        </div>
        <div class="speck-cell">
          <div class="speck-k">SELECTED TOWER</div>
          <div class="speck-v">${sel !== null ? `#${sel} (${hex4(selKey)})` : 'NONE'}</div>
        </div>
        <div class="speck-cell">
          <div class="speck-k">DIFF MATCH SCORE</div>
          <div class="speck-v">${n > 0 ? `${selScore}/${n} (${Math.round((selScore / n) * 100)}%)` : '0%'}</div>
        </div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}">
          <div class="speck-k">ROUND-2 KEY k₁</div>
          <div class="speck-v">${breached ? hex4(secretK1) : 'LOCKED'}</div>
        </div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnTrail16">⚡ FIRE +16 PAIRS</button>
          <button class="btn-ghost-sm" id="btnTrail48">SWEEP 48 PAIRS</button>
          <button class="btn-ghost-sm" id="btnTrailReset">RESET</button>
        </div>
        <button class="btn-primary-sm" id="btnTrailLock">${breached ? 'ALL 4 BREACHED ✓' : 'LOCK SELECTED k₁'}</button>
      </div>
    `;

    $('btnTrail16').addEventListener('click', () => fireTrailBatch(16));
    $('btnTrail48').addEventListener('click', () => fireTrailBatch(48));
    $('btnTrailReset').addEventListener('click', () => {
      appState.trail.pairCount = 0;
      appState.trail.scores = new Array(32).fill(0);
      appState.trail.selectedIdx = null;
      appState.solved.trail = false;
      audio.playClick(240, 0.08);
      renderAll();
    });
    $('btnTrailLock').addEventListener('click', () => {
      if (selKey === null) {
        audio.playSpark(2);
        logTerminal('> Fire chosen pairs first to illuminate the 3D Key Skyline!');
        return;
      }
      if (selKey === secretK1) {
        markBreached('trail', { queries: Math.max(16, n), ops: n * 32, lines: 14 });
        logTerminal([
          `> Submitting peak tower #${sel} -> k₁ = ${hex4(selKey)} (${selScore}/${n} exact differential matches)`,
          `> [2-ROUND SPECK32/64 VAULT BREACHED] Differential key recovery complete!`
        ]);
        renderAll();
      } else {
        audio.playSpark(4);
        logTerminal(`> Candidate ${hex4(selKey)} rejected (${selScore}/${n}). Fire more pairs or click the tallest golden 3D tower!`);
      }
    });
  }
}

function renderPatchbay() {
  const host = $('patchbayCanvas');
  const breached = appState.solved[appState.contractId];

  let nodes = [];
  if (appState.contractId === 'xor') {
    const mask = appState.xor.mask;
    nodes = [
      { title: 'INTERCEPT_BEACON', meta: '10 bytes (0x14 0x15 0x1E...)', state: 'active' },
      { title: 'CRIB_LOCK ("N")', meta: '0x14 ^ 0x4E -> 0x5A', state: appState.xor.cribUsed || breached ? 'locked' : '' },
      { title: `XOR_MASK(${hex2(mask)})`, meta: `bin: ${bin8(mask)}`, state: breached ? 'locked' : 'active' },
      { title: 'ASCII_DECODER', meta: breached ? 'NODE:79500 ✓' : 'Awaiting clear signal', state: breached ? 'locked' : '' }
    ];
  } else if (appState.contractId === 'carry') {
    const dx = 1 << appState.carry.probeBit;
    const pr = exactAddDiffProbability8(dx).probability;
    nodes = [
      { title: 'MOD256_CLOCK_ORACLE', meta: '(a + b) mod 256', state: 'active' },
      { title: `BIT_INJECTOR (b${appState.carry.probeBit})`, meta: `Δx = ${hex2(dx)}`, state: pr === 1 ? 'locked' : 'active' },
      { title: 'CARRY_DETECTOR', meta: `Exact Pr = ${(pr * 100).toFixed(1)}%`, state: pr === 1 ? 'locked' : '' },
      { title: 'CALIBRATION_BREACH', meta: breached ? 'MSB 0x80 VERIFIED ✓' : 'Requires Pr = 100%', state: breached ? 'locked' : '' }
    ];
  } else if (appState.contractId === 'speck') {
    const { x0, y0, x1, secretKey } = CONTRACTS.speck.data;
    const pre = (ror16(x0, 7) + y0) & 0xffff;
    nodes = [
      { title: 'SPECK32_INTERCEPT', meta: `(${hex4(x0)}, ${hex4(y0)}) -> ${hex4(x1)}`, state: 'active' },
      { title: 'ARX_KEYLESS_MIX', meta: appState.speck.computedPre || breached ? `pre = ${hex4(pre)}` : 'ROR7(x₀) + y₀ mod 2¹⁶', state: appState.speck.computedPre || breached ? 'locked' : 'active' },
      { title: 'XOR_KEY_PEELER', meta: breached ? `k₀ = ${hex4(secretKey)}` : 'pre ^ x₁', state: breached ? 'locked' : '' },
      { title: 'ROUND_VERIFIER', meta: breached ? 'EXACT MATCH ✓' : 'Verify speck32_round', state: breached ? 'locked' : '' }
    ];
  } else {
    const n = appState.trail.pairCount;
    const maxS = n > 0 ? Math.max(...appState.trail.scores) : 0;
    const bestIdx = n > 0 ? appState.trail.scores.indexOf(maxS) : null;
    const bestKey = bestIdx !== null ? (((bestIdx << 9) | CONTRACTS.trail.data.lowMask) & 0xffff) : null;
    nodes = [
      { title: 'CHOSEN_DIFF_GEN', meta: `Δ₀ = (0x0040, 0x0000) · N=${n}`, state: n > 0 ? 'locked' : 'active' },
      { title: 'PARTIAL_INV_R2', meta: '32 towers: R⁻¹(C, k₁*)', state: n > 0 ? 'active' : '' },
      { title: 'SCORE_ACCUMULATOR', meta: bestKey ? `Peak ${hex4(bestKey)} (${maxS}/${n})` : 'Count Δx₁ == 0x8000', state: n >= 32 ? 'locked' : '' },
      { title: 'KEY_SKYLINE_LOCK', meta: breached ? `k₁ = ${hex4(CONTRACTS.trail.data.secretK1)} ✓` : 'Isolate 100% spire', state: breached ? 'locked' : '' }
    ];
  }

  host.innerHTML = `<div class="pb-flow">${nodes
    .map(
      (n, idx) => `
      <div class="pb-node ${n.state}" data-node-idx="${idx}">
        <span class="pb-node-title">${idx + 1}. ${n.title}</span>
        <span class="pb-node-meta">${n.meta}</span>
      </div>
      ${
        idx < nodes.length - 1
          ? `<div class="pb-wire-svg"><svg viewBox="0 0 24 22" width="24" height="20">
               <line x1="12" y1="0" x2="12" y2="20" stroke="${n.state === 'locked' ? '#10B981' : '#00F0FF'}" stroke-width="1.5" stroke-dasharray="3 2" class="wire-dash"/>
               <circle cx="12" cy="10" r="2.6" fill="${n.state === 'locked' ? '#10B981' : '#FFB020'}" class="wire-pulse"/>
             </svg></div>`
          : ''
      }
    `
    )
    .join('')}</div>`;

  host.querySelectorAll('.pb-node').forEach(el => {
    el.addEventListener('click', () => {
      audio.playClick(540, 0.08);
      const idx = Number(el.dataset.nodeIdx);
      if (appState.contractId === 'xor' && idx === 1) $('btnXorCrib')?.click();
      else if (appState.contractId === 'carry' && idx === 1) selectCarryBit((appState.carry.probeBit + 1) % 8);
      else if (appState.contractId === 'speck' && idx === 1) $('btnSpeckPre')?.click();
      else if (appState.contractId === 'speck' && idx === 2) $('btnSpeckPeel')?.click();
      else if (appState.contractId === 'trail' && idx <= 2) fireTrailBatch(16);
      else if (appState.contractId === 'trail' && idx === 3) $('btnTrailLock')?.click();
    });
  });
}

function renderHistograms() {
  const c = CONTRACTS[appState.contractId];
  const score = appState.lastScores[appState.contractId];
  const breached = appState.solved[appState.contractId];

  $('histRank').textContent = breached
    ? score && score.ops <= c.benchmarks.ops.ideal * 3 ? 'TOP 5% // OPTIMAL' : 'CLEARED // VERIFIED'
    : 'AWAITING BREACH';

  const specs = [
    { ...c.benchmarks.queries, val: score ? score.queries : '—', yourIdx: score ? (score.queries <= c.benchmarks.queries.ideal ? 0 : 3) : -1 },
    { ...c.benchmarks.ops, val: score ? score.ops : '—', yourIdx: score ? (score.ops <= c.benchmarks.ops.ideal * 2 ? 0 : 4) : -1 },
    { ...c.benchmarks.lines, val: score ? score.lines : '—', yourIdx: score ? (score.lines <= c.benchmarks.lines.ideal + 2 ? 1 : 4) : -1 }
  ];

  $('histogramGrid').innerHTML = specs
    .map(
      s => `
      <div class="hist-card">
        <div class="hist-card-head">
          <span>${s.label}</span>
          <span class="hist-val">${s.val}</span>
        </div>
        <div class="hist-bars">
          ${s.bars.map((h, i) => `<div class="hist-bar ${i === s.yourIdx ? 'yours' : ''}" style="height:${h}%"></div>`).join('')}
        </div>
      </div>
    `
    )
    .join('');
}

function syncMobilePaneVisibility() {
  const isCompact = appState.pocketPreview || window.innerWidth <= 960;
  const paperPane = document.querySelector('.panel-paper');
  const probeDock = $('probeDock');
  const workbenchPane = document.querySelector('.panel-workbench');
  const patchView = $('patchbayView');
  const pyView = $('pythonView');

  if (!isCompact) {
    paperPane.classList.remove('hidden');
    probeDock.classList.remove('hidden');
    workbenchPane.classList.remove('hidden');
    patchView.classList.toggle('hidden', appState.workbenchMode !== 'patchbay');
    pyView.classList.toggle('hidden', appState.workbenchMode !== 'python');
  } else {
    probeDock.classList.toggle('hidden', appState.mobileTab !== 'probe');
    paperPane.classList.toggle('hidden', appState.mobileTab !== 'paper');
    const showWb = appState.mobileTab === 'patchbay' || appState.mobileTab === 'python';
    workbenchPane.classList.toggle('hidden', !showWb);
    if (showWb) {
      patchView.classList.toggle('hidden', appState.mobileTab !== 'patchbay');
      pyView.classList.toggle('hidden', appState.mobileTab !== 'python');
    }
  }

  document.querySelectorAll('.mnav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mtab === appState.mobileTab);
  });
}

function renderAll() {
  const c = CONTRACTS[appState.contractId];
  $('sessionTelemetry').textContent = `SESSION: ${c.code} // ${c.name} · ${c.sourceTag}`;
  $('viewportTitle').textContent = `3D VAULT // ${c.name}`;
  $('hudAct').textContent = c.act;
  $('hudObjective').textContent = c.objective;

  document.querySelectorAll('.contract-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.contract === appState.contractId);
    btn.classList.toggle('solved', Boolean(appState.solved[btn.dataset.contract]));
  });

  $('btnModePatchbay').classList.toggle('active', appState.workbenchMode === 'patchbay');
  $('btnModePython').classList.toggle('active', appState.workbenchMode === 'python');
  $('btnDesktopView').classList.toggle('active', !appState.pocketPreview);
  $('btnMobileView').classList.toggle('active', appState.pocketPreview);
  appEl.classList.toggle('pocket-mode', appState.pocketPreview);

  renderPaper();
  renderProbeDock();
  renderPatchbay();
  renderHistograms();
  syncVisuals();
  syncMobilePaneVisibility();

  requestAnimationFrame(() => scene3d.resize());
}

function executePython() {
  const code = $('pythonEditor').value;
  appState.pythonBuffers[appState.contractId] = code;
  const c = CONTRACTS[appState.contractId];
  let oracleQueries = 0;
  let submittedCorrect = false;
  let submittedValue = null;

  let env = {};
  if (appState.contractId === 'xor') {
    env = {
      cipher: [...c.data.cipher],
      oracle: {
        submit: key => {
          oracleQueries++;
          submittedValue = key & 0xff;
          appState.xor.mask = submittedValue;
          if (submittedValue === c.data.secretKey) submittedCorrect = true;
        }
      }
    };
  } else if (appState.contractId === 'carry') {
    env = {
      oracle: {
        test_add_diff: dx => {
          oracleQueries++;
          const bitIdx = Math.round(Math.log2(dx & 0xff));
          if (bitIdx >= 0 && bitIdx <= 7) appState.carry.probeBit = bitIdx;
          return exactAddDiffProbability8(dx).probability;
        },
        submit: dx => {
          oracleQueries++;
          submittedValue = dx & 0xff;
          if (submittedValue === c.data.secretDelta) {
            appState.carry.probeBit = 7;
            submittedCorrect = true;
          }
        }
      }
    };
  } else if (appState.contractId === 'speck') {
    env = {
      x0: c.data.x0,
      y0: c.data.y0,
      x1: c.data.x1,
      y1: c.data.y1,
      oracle: {
        submit: k0 => {
          oracleQueries++;
          submittedValue = k0 & 0xffff;
          appState.speck.computedPre = true;
          if (submittedValue === c.data.secretKey) {
            appState.speck.recoveredKey = submittedValue;
            submittedCorrect = true;
          }
        }
      }
    };
  } else if (appState.contractId === 'trail') {
    env = {
      low_mask: c.data.lowMask,
      oracle: {
        get_pairs: n => {
          const count = Math.min(n, c.data.pairs.length);
          oracleQueries += count;
          appState.trail.pairCount = count;
          appState.trail.scores = scoreSpeck2Candidates(c.data.pairs.slice(0, count), c.data.lowMask);
          scene3d.triggerRainPulse();
          return c.data.pairs.slice(0, count);
        },
        submit: k1 => {
          submittedValue = k1 & 0xffff;
          const idx = (submittedValue >>> 9) & 0x1f;
          appState.trail.selectedIdx = idx;
          if (submittedValue === c.data.secretK1) submittedCorrect = true;
        }
      }
    };
  }

  const res = runPythonExploit(code, env);
  $('termOpCount').textContent = `OPS: ${res.ops}`;

  if (!res.ok) {
    audio.playSpark(4);
    logTerminal([`> [PYTHON ERROR] ${res.error}`], true);
    return;
  }

  const out = [...res.logs];
  if (submittedCorrect) {
    markBreached(appState.contractId, { queries: Math.max(1, oracleQueries), ops: res.ops, lines: res.lines });
    out.push(`> [VERIFIED] Contract ${c.code} BREACHED via Python 3 (${res.ops} ops, ${res.lines} lines)!`);
  } else {
    audio.playSpark(2);
    out.push(`> Script finished (${res.ops} ops). Submitted: ${submittedValue === null ? 'none' : submittedValue} — target lock still sealed.`);
  }
  logTerminal(out, true);
  renderAll();
}

function switchContract(id) {
  appState.contractId = id;
  scene3d.setMode(id);
  $('pythonEditor').value = appState.pythonBuffers[id];
  const c = CONTRACTS[id];
  logTerminal([
    `> Loaded ${c.code} // ${c.name} (${c.sourceTag})`,
    `> Objective: ${c.objective}`,
    `> Tip: Click directly on the 3D hologram nodes, use the dock below, or run PYTHON 3.`
  ], true);
  audio.playClick(440, 0.12);
  renderAll();
}

document.querySelectorAll('.contract-pill').forEach(btn => {
  btn.addEventListener('click', () => switchContract(btn.dataset.contract));
});
$('btnFieldNotes').addEventListener('click', () => { appState.paperMode = 'field'; audio.playClick(480, 0.06); renderPaper(); });
$('btnRigour').addEventListener('click', () => { appState.paperMode = 'rigour'; audio.playClick(620, 0.06); renderPaper(); });
$('btnModePatchbay').addEventListener('click', () => { appState.workbenchMode = 'patchbay'; audio.playClick(460, 0.06); renderAll(); });
$('btnModePython').addEventListener('click', () => { appState.workbenchMode = 'python'; audio.playClick(580, 0.06); renderAll(); });
$('btnBridgePython').addEventListener('click', () => { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; audio.playClick(600, 0.08); renderAll(); });
$('btnDesktopView').addEventListener('click', () => { appState.pocketPreview = false; renderAll(); });
$('btnMobileView').addEventListener('click', () => { appState.pocketPreview = true; renderAll(); });
$('btnCodex').addEventListener('click', () => {
  const topicMap = { xor: 'bits', carry: 'carries', speck: 'speck', trail: 'multiround' };
  codex.open(topicMap[appState.contractId] || 'bits', appState.paperMode === 'rigour' ? 'rigour' : 'intuition');
});
$('btnSynth').addEventListener('click', () => {
  const on = audio.toggle();
  $('synthLabel').textContent = on ? 'SYNTH: LIVE' : 'SYNTH: OFF';
  $('synthDot').classList.toggle('live', on);
});
$('btnRunPy').addEventListener('click', executePython);
$('btnResetPy').addEventListener('click', () => {
  appState.pythonBuffers[appState.contractId] = CONTRACTS[appState.contractId].starterPython;
  $('pythonEditor').value = appState.pythonBuffers[appState.contractId];
  audio.playClick(300, 0.07);
});
$('pythonEditor').addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    e.preventDefault();
    executePython();
  }
});
document.querySelectorAll('.mnav-btn').forEach(btn => {
  btn.addEventListener('click', () => { appState.mobileTab = btn.dataset.mtab; audio.playClick(500, 0.05); renderAll(); });
});
window.addEventListener('resize', () => { syncMobilePaneVisibility(); scene3d.resize(); });

switchContract('xor');
function animate() {
  const energy = audio.getEnergyLevel();
  scene3d.render(energy);
  osc.render(energy);
  requestAnimationFrame(animate);
}
animate();
