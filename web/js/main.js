// NULLSPACE // Full 18-Operation Taxonomy Cyberpunk Cryptanalysis Deck + Daily Zero-Day Bounty
import { VaultScene3D } from './scene3d.js';
import { CyberAudioEngine } from './audio.js';
import { SignalOscilloscope } from './oscilloscope.js';
import { CONTRACTS, CONTRACT_ORDER, buildDailyContract } from './contracts.js';
import {
  ror16,
  speck32Round,
  addWithCarries,
  exactAddDiffProbability8,
  scoreSpeck2Candidates,
  SPECK4_BIT_PROBS,
  computeChannelBayesLLR,
  fwht,
  walshXorConvolve,
  parity4,
  scoreCPACandidates,
  gaussReduceStep,
  latticeAngleDeg,
  evaluateBSGS,
  gcd,
  modPow,
  modInv,
  crtCombine,
  icbrt,
  scoreLweCandidate,
  lllReduce,
  ecMul,
  verifyPaper2Theorems,
  hex2,
  hex4,
  bin8
} from './crypto.js';
import { runPythonExploit } from './pythonRunner.js';
import { CodexController } from './codex.js';
import { OpsMapModal, getOperativeRank } from './opsModal.js';
import { getOpStars, renderStarsText, getRecommendedNextOp } from './ontology.js';
import { CipherForgeModal, decodeForgePayload, buildForgedContract } from './forge.js';
import { SpeedDrillModal } from './drill.js';

const TODAY_STR = new Date().toISOString().slice(0, 10);
const DAILY_CONTRACT = buildDailyContract(TODAY_STR);
let FORGED_CONTRACT = null;

function getContract(id) {
  if (id === 'daily') return DAILY_CONTRACT;
  if (id === 'forged' && FORGED_CONTRACT) return FORGED_CONTRACT;
  return CONTRACTS[id];
}

function getEffectiveMode(id) {
  const c = getContract(id);
  return c?.baseMode || id;
}

function loadSavedClearance() {
  const base = { xor: false, stream: false, carry: false, ecb: false, speck: false, cbc: false, trail: false, linear: false, bsgs: false, fermat: false, ecdsa: false, timing: false, integral: false, bayes: false, pohlig: false, hastad: false, ecc: false, cpa: false, bellcore: false, lattice: false, lwe: false, hnp: false, sattrail: false, walsh: false, audit: false, lean: false, daily: false };
  try {
    const raw = localStorage.getItem('nullspace_solved_v3');
    if (raw) return { ...base, ...JSON.parse(raw) };
  } catch {}
  return base;
}

function loadSavedMastery() {
  try {
    const raw = localStorage.getItem('nullspace_mastery_v4');
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

const appState = {
  contractId: 'xor',
  paperMode: 'field',
  workbenchMode: 'patchbay',
  pocketPreview: false,
  cinemaMode: false,
  mobileTab: 'probe',
  guideDismissed: Boolean(localStorage.getItem('nullspace_guide_done')),
  solved: loadSavedClearance(),
  mastery: loadSavedMastery(),
  lastScores: {},

  xor: { mask: 0x00, cribUsed: false, queries: 0 },
  stream: { isSplit: false, k0: 0x00, k1: 0x00, queries: 0 },
  carry: { probeBit: 0, probes: 1 },
  ecb: { clustered: false, guess: null },
  speck: { computedPre: false, recoveredKey: null, diffPulse: false },
  cbc: { crackedBytes: 0, inter: [0, 0, 0, 0], plainChars: ['?', '?', '?', '?'], queries: 0 },
  daily: { computedPre: false, recoveredKey: null },
  trail: { pairCount: 0, scores: new Array(32).fill(0), selectedIdx: null },
  bayes: { activeCh: 0, tags: [null, null, null, null, null, null] },
  walsh: { stage: 0, scores: null, fProd: null, peakKey: null },
  linear: { selA: 1, selB: 1 },
  cpa: { scanned: false, corrs: new Array(64).fill(0), peakKey: null },
  lattice: { b1: [...CONTRACTS.lattice.data.initialB1], b2: [...CONTRACTS.lattice.data.initialB2], steps: 0 },
  bsgs: { strideM: 10, giantStep: 0 },
  fermat: { a: Math.ceil(Math.sqrt(CONTRACTS.fermat.data.N)), cleaved: false, steps: 0 },
  ecdsa: { solvedK: false, solvedD: false, recK: null, recD: null },
  integral: { swept: false, xorSums: [0, 0, 0, 0], flags: [null, null, null, null] },
  pohlig: { rems: [null, null, null, null], stitchedX: null },
  hastad: { combinedC: null, rootM: null },
  timing: { found: '', lastTimings: new Array(16).fill(42), peakIdx: -1, probes: 0 },
  lwe: { solved: false, recS: null, residuals: null, tries: 0 },
  hnp: { reduced: false, recD: null },
  ecc: { rems: [null, null, null], stitchedD: null },
  sattrail: { scanned: false, selectedBit: 0 },
  lean: { proven: [false, false, false] },
  bellcore: { cleaved: false },
  audit: { ranAudit: false },
  hintLevel: 0,
  challengeMode: false,

  pythonBuffers: {
    xor: CONTRACTS.xor.starterPython,
    stream: CONTRACTS.stream.starterPython,
    carry: CONTRACTS.carry.starterPython,
    ecb: CONTRACTS.ecb.starterPython,
    speck: CONTRACTS.speck.starterPython,
    cbc: CONTRACTS.cbc.starterPython,
    trail: CONTRACTS.trail.starterPython,
    bayes: CONTRACTS.bayes.starterPython,
    walsh: CONTRACTS.walsh.starterPython,
    linear: CONTRACTS.linear.starterPython,
    cpa: CONTRACTS.cpa.starterPython,
    lattice: CONTRACTS.lattice.starterPython,
    bsgs: CONTRACTS.bsgs.starterPython,
    fermat: CONTRACTS.fermat.starterPython,
    ecdsa: CONTRACTS.ecdsa.starterPython,
    integral: CONTRACTS.integral.starterPython,
    pohlig: CONTRACTS.pohlig.starterPython,
    hastad: CONTRACTS.hastad.starterPython,
    timing: CONTRACTS.timing.starterPython,
    lwe: CONTRACTS.lwe.starterPython,
    hnp: CONTRACTS.hnp.starterPython,
    ecc: CONTRACTS.ecc.starterPython,
    sattrail: CONTRACTS.sattrail.starterPython,
    lean: CONTRACTS.lean.starterPython,
    bellcore: CONTRACTS.bellcore.starterPython,
    audit: CONTRACTS.audit.starterPython,
    daily: DAILY_CONTRACT.starterPython
  }
};

const $ = id => document.getElementById(id);
const appEl = $('app');
const audio = new CyberAudioEngine();
const osc = new SignalOscilloscope($('oscCanvas'));
const codex = new CodexController(audio);
const drillModal = new SpeedDrillModal(audio);
const forgeModal = new CipherForgeModal(audio, customContract => {
  FORGED_CONTRACT = customContract;
  appState.solved.forged = false;
  appState.pythonBuffers.forged = customContract.starterPython;
  if (customContract.baseMode === 'xor') appState.xor = { mask: 0x00, cribUsed: false, queries: 0 };
  if (customContract.baseMode === 'speck') appState.speck = { computedPre: false, recoveredKey: null, diffPulse: false };
  if (customContract.baseMode === 'ecdsa') appState.ecdsa = { solvedK: false, solvedD: false, recK: null, recD: null };
  switchContract('forged');
});
const opsModal = new OpsMapModal(
  audio,
  id => switchContract(id),
  (importedSolved, importedMastery = {}) => {
    appState.solved = { ...appState.solved, ...importedSolved };
    appState.mastery = { ...appState.mastery, ...importedMastery };
    saveClearance();
    renderAll();
  },
  () => forgeModal.open(),
  () => drillModal.open()
);

// Direct 3D Raycast Interactions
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
    } else if (info.kind === 'stream-lane' && appState.contractId === 'stream') {
      appState.stream.isSplit = true;
      audio.playClick(info.lane === 0 ? 520 : 660, 0.1);
      logTerminal(`> [3D HELIX] Split into ${info.lane === 0 ? 'EVEN (K0)' : 'ODD (K1)'} stream!`);
      renderAll();
    } else if (info.kind === 'carry-bit' && appState.contractId === 'carry') {
      selectCarryBit(info.bitIndex);
    } else if (info.kind === 'trail-tower' && appState.contractId === 'trail') {
      appState.trail.selectedIdx = info.index;
      audio.playClick(420 + info.index * 16, 0.08);
      const s = appState.trail.scores[info.index] || 0;
      logTerminal(`> [3D RAYCAST] Tower #${info.index} -> k₁ = ${info.kHex} (${s}/${appState.trail.pairCount})`);
      renderAll();
    } else if (info.kind === 'bayes-ch' && appState.contractId === 'bayes') {
      appState.bayes.activeCh = info.index;
      audio.playClick(500 + info.index * 45, 0.09);
      renderAll();
    } else if (info.kind === 'ecb-tile' && appState.contractId === 'ecb') {
      $('btnEcbCluster')?.click();
    } else if (info.kind === 'integral-chip' && appState.contractId === 'integral') {
      $('btnIntSweep')?.click();
    } else if (info.kind === 'pohlig-gear' && appState.contractId === 'pohlig') {
      document.querySelector(`[data-ph-idx="${info.index}"]`)?.click();
    } else if (info.kind === 'ecc-orbit' && appState.contractId === 'ecc') {
      document.querySelector(`[data-ecc-idx="${info.index}"]`)?.click();
    } else if (info.kind === 'sat-bit' && appState.contractId === 'sattrail') {
      appState.sattrail.selectedBit = info.bitIdx;
      appState.sattrail.scanned = true;
      const tr = CONTRACTS.sattrail.data.trails[info.bitIdx];
      audio.playClick(tr.totalWeight === 3 ? 780 : 420 + info.bitIdx * 18, 0.1);
      logTerminal(`> [3D SAT SEARCH] Bit b${info.bitIdx} (${hex4(tr.dx0)}): 3R Lipmaa-Moriai weight = ${tr.totalWeight} (w₁=${tr.rounds[1].w}, w₂=${tr.rounds[2].w}, w₃=${tr.rounds[3].w})`);
      renderAll();
    } else if (info.kind === 'lean-lemma' && appState.contractId === 'lean') {
      document.querySelector(`[data-lean-idx="${info.index}"]`)?.click();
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
    localStorage.setItem('nullspace_solved_v3', JSON.stringify(appState.solved));
    localStorage.setItem('nullspace_mastery_v4', JSON.stringify(appState.mastery));
  } catch {}
}

function markBreached(contractId, score, viaPython = false) {
  const wasSolved = appState.solved[contractId];
  const c = getContract(contractId);
  const prev = appState.mastery[contractId] || {};
  const isPareto = Boolean(
    score &&
    c?.benchmarks &&
    score.ops <= c.benchmarks.ops.ideal * 3 &&
    score.queries <= c.benchmarks.queries.ideal * 2
  );
  appState.solved[contractId] = true;
  appState.mastery[contractId] = {
    breached: true,
    coded: Boolean(prev.coded || viaPython),
    pareto: Boolean(prev.pareto || (viaPython && isPareto))
  };
  appState.lastScores[contractId] = score;
  saveClearance();
  scene3d.triggerBreachFlash();
  osc.setState(1, 1.0);
  if (!wasSolved) audio.playBreachChord();
  else audio.playClick(880, 0.22);
  showBreachToast(contractId);
}

let toastTimer = null;
function showBreachToast(contractId) {
  const c = getContract(contractId);
  if (!c) return;
  const stars = getOpStars(contractId, appState.solved, appState.mastery);
  const recId = getRecommendedNextOp(CONTRACT_ORDER, appState.solved);
  const nextOp = CONTRACTS[recId];
  $('btKicker').textContent = `${c.code} BREACHED · ${renderStarsText(stars)}`;
  $('btModule').textContent = `UNLOCKED: ${c.rewardModule}`;
  $('btnToastNext').textContent = nextOp && !appState.solved[recId] ? `NEXT: ${nextOp.code} ▸` : 'OPS MAP ◈';
  $('btnToastNext').dataset.nextTarget = nextOp && !appState.solved[recId] ? recId : 'ops';
  $('breachToast').classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('breachToast').classList.add('hidden'), 8500);
}

function buildChallengeScaffold(starterCode) {
  const lines = starterCode.split('\n');
  const header = lines.filter(l => l.trim().startsWith('#'));
  const submitLine = lines.find(l => l.includes('oracle.submit') || l.includes('oracle.flag') || l.includes('oracle.classify'));
  return [
    ...header,
    '# [CHALLENGE MODE] Implement the real Python 3 exploit yourself!',
    '# Need help? Reveal progressive hints in the left pane, or click SOLUTION.',
    '',
    '# TODO: Compute the secret / target here using the available variables above',
    '',
    submitLine ? `# Hint — submit when ready: ${submitLine.trim()}` : '# oracle.submit(...)'
  ].join('\n');
}

// ============================================================================
// CONTRACT ACTION HELPERS
// ============================================================================
function toggleXorBit(b) {
  const id = appState.contractId;
  const c = getContract(id);
  appState.xor.mask ^= 1 << b;
  appState.xor.queries++;
  audio.playBitFlip(b, ((appState.xor.mask >>> b) & 1) === 1);
  osc.setState(getCurrentClarity(), 0.45);
  if (appState.xor.mask === c.data.secretKey) {
    markBreached(id, { queries: appState.xor.queries, ops: appState.xor.queries, lines: 3 });
    logTerminal([
      `> XOR mask ${hex2(c.data.secretKey)} decoded: "${c.data.plaintext}"`,
      `> [LOCK BREACHED] Module unlocked: ${c.rewardModule}`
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
    `> Leading spire: #${bestIdx} (${hex4(bestKey)}) = ${maxS}/${nextCount}` +
      (ties > 1 ? ` · [${ties} tied — fire more pairs!]` : ` · [UNIQUE PEAK ISOLATED!]`)
  ]);
  renderAll();
}

function advanceWalshStage(targetStage) {
  const { H, T, secretKey } = CONTRACTS.walsh.data;
  appState.walsh.stage = targetStage;
  scene3d.triggerWalshSweep();
  osc.setState(targetStage === 2 ? 0.92 : 0.55, 0.8);

  if (targetStage === 1) {
    const fH = fwht(H);
    const fT = fwht(T);
    appState.walsh.fProd = fH.map((v, i) => v * fT[i]);
    audio.playClick(587.33, 0.18);
    logTerminal([
      `> [STAGE 1] Executed Forward FWHT(H) and FWHT(T) in O(N log N)`,
      `> Multiplied 256 spectral coefficients pointwise in the Walsh domain.`
    ]);
  } else if (targetStage === 2) {
    const S = walshXorConvolve(H, T);
    let bestK = 0;
    for (let k = 1; k < 256; k++) if (S[k] > S[bestK]) bestK = k;
    appState.walsh.scores = S;
    appState.walsh.peakKey = bestK;
    audio.playClick(880, 0.25);
    logTerminal([
      `> [STAGE 2] Executed Inverse FWHT -> bit-exact 256-key XOR-convolution scores!`,
      `> Apex Spire: k = ${hex2(bestK)} (score ${S[bestK].toFixed(1)}) | Twin-key ridge: ${hex2(bestK ^ 0x80)} (${S[bestK ^ 0x80].toFixed(1)})`,
      `> Hit LOCK SEED 79500 KEY to breach the Black Vault!`
    ]);
  } else {
    audio.playClick(300, 0.1);
  }
  renderAll();
}

// ============================================================================
// CLARITY & 3D VISUAL SYNC
// ============================================================================
function getCurrentClarity() {
  const id = appState.contractId;
  const mode = getEffectiveMode(id);
  if (appState.solved[id]) return 1.0;

  if (mode === 'xor') {
    const secretKey = getContract(id).data.secretKey;
    const m = appState.xor.mask;
    let same = 0;
    for (let i = 0; i < 8; i++) if (((m >>> i) & 1) === ((secretKey >>> i) & 1)) same++;
    return Math.max(0, (same - 2) / 6) * 0.85;
  }
  if (mode === 'stream') {
    const { k0, k1 } = CONTRACTS.stream.data;
    let pts = appState.stream.isSplit ? 0.3 : 0.1;
    if (appState.stream.k0 === k0) pts += 0.35;
    if (appState.stream.k1 === k1) pts += 0.35;
    return Math.min(0.95, pts);
  }
  if (mode === 'carry') {
    return exactAddDiffProbability8(1 << appState.carry.probeBit).probability === 1.0 ? 0.92 : 0.35;
  }
  if (mode === 'speck') return appState.speck.computedPre ? 0.62 : appState.speck.diffPulse ? 0.45 : 0.15;
  if (mode === 'daily') return appState.daily.computedPre ? 0.65 : 0.15;
  if (mode === 'trail') {
    if (appState.trail.pairCount === 0) return 0.12;
    const maxS = Math.max(...appState.trail.scores);
    const runner = Math.max(...appState.trail.scores.filter((_, i) => i !== appState.trail.scores.indexOf(maxS)));
    return Math.min(0.92, 0.35 + (appState.trail.pairCount / 48) * 0.4 + ((maxS - runner) / Math.max(1, appState.trail.pairCount)) * 2.5);
  }
  if (mode === 'bayes') {
    const tagged = appState.bayes.tags.filter(t => t !== null).length;
    return 0.15 + (tagged / 6) * 0.78;
  }
  if (mode === 'walsh') {
    return appState.walsh.stage === 2 ? 0.92 : appState.walsh.stage === 1 ? 0.55 : 0.15;
  }
  if (mode === 'linear') {
    const bias = Math.abs(CONTRACTS.linear.data.lat[appState.linear.selA][appState.linear.selB]);
    return Math.min(0.92, (bias / 6) * 0.9);
  }
  if (mode === 'cpa') {
    return appState.cpa.scanned ? 0.92 : 0.15;
  }
  if (mode === 'lattice') {
    return Math.min(0.95, latticeAngleDeg(appState.lattice.b1, appState.lattice.b2) / 90);
  }
  if (mode === 'bsgs') {
    const { p, g, h } = CONTRACTS.bsgs.data;
    const ev = evaluateBSGS(p, g, h, appState.bsgs.strideM, appState.bsgs.giantStep);
    return ev.match ? 0.96 : Math.min(0.85, 0.15 + appState.bsgs.giantStep * 0.11);
  }
  if (mode === 'bellcore') return appState.bellcore.cleaved ? 1.0 : 0.25;
  if (mode === 'audit') return appState.audit.ranAudit ? 0.88 : 0.18;
  if (mode === 'ecb') return appState.ecb.clustered ? 0.78 : 0.16;
  if (mode === 'cbc') return 0.15 + (appState.cbc.crackedBytes / 4) * 0.82;
  if (mode === 'fermat') return appState.fermat.cleaved ? 1.0 : 0.28;
  if (mode === 'ecdsa') return appState.ecdsa.solvedD ? 1.0 : appState.ecdsa.solvedK ? 0.62 : 0.2;
  if (mode === 'integral') return appState.integral.swept ? 0.86 : 0.18;
  if (mode === 'pohlig') return 0.16 + (appState.pohlig.rems.filter(v => v !== null).length / 4) * 0.78;
  if (mode === 'hastad') return appState.hastad.rootM ? 1.0 : appState.hastad.combinedC ? 0.66 : 0.22;
  if (mode === 'timing') return 0.15 + (appState.timing.found.length / 4) * 0.82;
  if (mode === 'lwe') return appState.lwe.solved ? 1.0 : 0.24;
  if (mode === 'hnp') return appState.hnp.reduced ? 1.0 : 0.24;
  if (mode === 'ecc') return 0.16 + (appState.ecc.rems.filter(v => v !== null).length / 3) * 0.78;
  if (mode === 'sattrail') return appState.sattrail.scanned ? 0.86 : 0.18;
  if (mode === 'lean') return 0.16 + (appState.lean.proven.filter(Boolean).length / 3) * 0.82;
  return 0;
}

function syncVisuals() {
  const id = appState.contractId;
  const mode = getEffectiveMode(id);
  const c = getContract(id);
  const clarity = getCurrentClarity();
  const breached = Boolean(appState.solved[id]);

  audio.setClarity(clarity);
  osc.setState(clarity);

  const pct = Math.round(clarity * 100);
  $('clarityMetric').textContent = breached ? 'LOCK BREACHED' : `ENTROPY: ${100 - pct}%`;
  $('entropyFill').style.width = `${pct}%`;
  $('entropyFill').classList.toggle('breached', breached);
  $('entropyLabel').textContent = `SIGNAL LOCK: ${pct}%`;
  $('breachBanner').classList.toggle('hidden', !breached);

  const solvedCount = CONTRACT_ORDER.filter(cid => appState.solved[cid]).length;
  const totalCount = CONTRACT_ORDER.length;
  const rank = getOperativeRank(solvedCount);
  const badge = $('statusBadge');
  badge.textContent = breached ? `[BREACHED · ${solvedCount}/${totalCount}]` : `[${rank.badge} · ${solvedCount}/${totalCount}]`;
  badge.classList.toggle('breached', breached);
  $('oscMeta').textContent = breached ? 'FREQ: D-MIN9 LOCKED · SIGNAL PURE' : `FREQ: D-PHRYGIAN · CLARITY ${pct}%`;

  if (mode === 'xor') {
    scene3d.updateXorVisuals(appState.xor.mask, clarity, breached);
  } else if (mode === 'stream') {
    scene3d.updateStreamVisuals(
      appState.stream.isSplit,
      appState.stream.k0 === c.data.k0,
      appState.stream.k1 === c.data.k1,
      breached
    );
  } else if (mode === 'carry') {
    const { sampleA, sampleB } = c.data;
    const dx = 1 << appState.carry.probeBit;
    const base = addWithCarries(sampleA, sampleB, 8);
    const flipped = addWithCarries(sampleA ^ dx, sampleB, 8);
    const stats = exactAddDiffProbability8(dx);
    scene3d.updateCarryVisuals(appState.carry.probeBit, base.carriesMask ^ flipped.carriesMask, flipped.overflow !== base.overflow, stats.probability, breached);
  } else if (mode === 'speck' || mode === 'daily') {
    scene3d.updateSpeckVisuals(clarity, breached, mode === 'speck' ? appState.speck.diffPulse : false, hex4(c.data.secretKey));
  } else if (mode === 'trail') {
    scene3d.updateTrailVisuals(appState.trail.scores, appState.trail.pairCount, appState.trail.selectedIdx, breached);
  } else if (mode === 'bayes') {
    const ch = c.data.channels[appState.bayes.activeCh];
    const { llr, bitMeans } = computeChannelBayesLLR(ch.pairs);
    scene3d.updateBayesVisuals(appState.bayes.activeCh, bitMeans, llr, appState.bayes.tags, breached);
  } else if (mode === 'walsh') {
    const vals = appState.walsh.stage === 2
      ? appState.walsh.scores
      : appState.walsh.stage === 1
      ? appState.walsh.fProd
      : c.data.H;
    scene3d.updateWalshVisuals(appState.walsh.stage, vals, appState.walsh.peakKey ?? c.data.secretKey, breached);
  } else if (mode === 'linear') {
    scene3d.updateLinearVisuals(c.data.lat, appState.linear.selA, appState.linear.selB, breached);
  } else if (mode === 'cpa') {
    scene3d.updateCpaVisuals(appState.cpa.corrs, appState.cpa.scanned, appState.cpa.peakKey, breached);
  } else if (mode === 'lattice') {
    scene3d.updateLatticeVisuals(appState.lattice.b1, appState.lattice.b2, latticeAngleDeg(appState.lattice.b1, appState.lattice.b2), breached);
  } else if (mode === 'bsgs') {
    const { p, g, h } = c.data;
    const ev = evaluateBSGS(p, g, h, appState.bsgs.strideM, appState.bsgs.giantStep);
    scene3d.updateBsgsVisuals(p, ev.baby, ev.giants, ev.match, breached);
  } else if (mode === 'bellcore') {
    scene3d.updateBellcoreVisuals(appState.bellcore.cleaved || breached, c.data.p, c.data.q);
  } else if (mode === 'audit') {
    scene3d.updateAuditVisuals(appState.audit.ranAudit || breached, c.data.measured, c.data.trueProb, breached);
  } else if (mode === 'ecb') {
    scene3d.updateEcbVisuals(c.data.grid, appState.ecb.clustered, breached);
  } else if (mode === 'cbc') {
    scene3d.updateCbcVisuals(
      breached ? 4 : appState.cbc.crackedBytes,
      breached ? ['K', 'E', 'Y', '·1'] : appState.cbc.plainChars,
      breached
    );
  } else if (mode === 'fermat') {
    scene3d.updateBellcoreVisuals(appState.fermat.cleaved || breached, c.data.p, c.data.q, 'a − b (SEEKING √N)', 'a + b (CLOSE PRIME)');
  } else if (mode === 'ecdsa') {
    scene3d.updateEcdsaVisuals(appState.ecdsa.solvedK || breached, appState.ecdsa.solvedD || breached, breached);
  } else if (mode === 'integral') {
    scene3d.updateIntegralVisuals(appState.integral.swept || breached, appState.integral.xorSums, breached);
  } else if (mode === 'pohlig') {
    scene3d.updatePohligVisuals(breached ? c.data.subRemainders : appState.pohlig.rems, c.data.secretX, breached);
  } else if (mode === 'hastad') {
    scene3d.updateHastadVisuals(Boolean(appState.hastad.combinedC) || breached, c.data.M, breached);
  } else if (mode === 'timing') {
    scene3d.updateTimingVisuals(breached ? c.data.secretHex : appState.timing.found, appState.timing.lastTimings, appState.timing.peakIdx, breached);
  } else if (mode === 'lwe') {
    const res = appState.lwe.residuals || (breached ? scoreLweCandidate(c.data.samples, c.data.secretS[0], c.data.secretS[1], c.data.q).residuals : null);
    scene3d.updateLweVisuals(res, appState.lwe.solved || breached, c.data.secretS, breached);
  } else if (mode === 'hnp') {
    scene3d.updateHnpVisuals(appState.hnp.reduced || breached, c.data.privKeyD, breached);
  } else if (mode === 'ecc') {
    scene3d.updateEccVisuals(breached ? c.data.probes.map(p => p.trueMod) : appState.ecc.rems, c.data.secretD, breached);
  } else if (mode === 'sattrail') {
    scene3d.updateSatTrailVisuals(c.data.trails, appState.sattrail.scanned, appState.sattrail.selectedBit, breached);
  } else if (mode === 'lean') {
    scene3d.updateLeanVisuals(appState.lean.proven, breached);
  }

  // Show gentle First-Play Guide only on OP-01 before dismissed or breached
  const showGuide = id === 'xor' && !appState.guideDismissed && !appState.solved.xor;
  $('firstPlayGuide').classList.toggle('hidden', !showGuide);
}

// ============================================================================
// UI RENDERERS
// ============================================================================
function renderPaper() {
  const id = appState.contractId;
  const c = getContract(id);
  const breached = Boolean(appState.solved[id]);

  $('paperHeader').textContent = c.paperTitle;
  $('sourceTag').textContent = c.sourceTag;
  $('paperHtml').innerHTML = appState.paperMode === 'field' ? c.paperFieldNotes : c.paperRigour;
  $('marginNoteText').textContent = c.marginNote;

  const intelCard = $('intelDropCard');
  intelCard.classList.toggle('hidden', !breached);
  if (breached) $('intelDropText').textContent = c.intelDrop;

  $('btnFieldNotes').classList.toggle('active', appState.paperMode === 'field');
  $('btnRigour').classList.toggle('active', appState.paperMode === 'rigour');

  $('paperHtml').querySelectorAll('[data-codex]').forEach(link => {
    link.addEventListener('click', () => {
      codex.open(link.dataset.codex, appState.paperMode === 'rigour' ? 'rigour' : 'intuition', appState.solved);
    });
  });

  renderHints(c);
}

function renderHints(c) {
  const lvl = appState.hintLevel;
  $('btnRevealHint').textContent = lvl >= 3 ? 'HINTS (3/3)' : `HINT (${lvl}/3)`;
  const box = $('hintText');
  if (lvl === 0) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  const pyHeader = (c.starterPython || '').split('\n').find(l => l.includes('Available:')) || '# Switch to PYTHON 3 to inspect the exact oracle API';
  const steps = [
    `<strong>1. INTUITION:</strong> ${c.objective}`,
    `<strong>2. API &amp; STRATEGY:</strong> <code>${pyHeader.replace(/^#\s*/, '')}</code>`,
    `<strong>3. FULL VERIFIED PATH:</strong> Switch to <strong>PATCHBAY</strong> to trace each step visually, or click <strong>SOLUTION</strong> in the Python 3 tab to inspect and run the exact exploit.`
  ];
  box.innerHTML = steps.slice(0, lvl).map(s => `<div class="hint-step">${s}</div>`).join('');
  box.classList.remove('hidden');
}

function nextContractId(cur) {
  const idx = CONTRACT_ORDER.indexOf(cur);
  if (idx >= 0 && idx < CONTRACT_ORDER.length - 1) return CONTRACT_ORDER[idx + 1];
  return null;
}

function renderProbeDock() {
  const dock = $('probeDock');
  const id = appState.contractId;
  const mode = getEffectiveMode(id);
  const c = getContract(id);
  const breached = Boolean(appState.solved[id]);
  const nextId = nextContractId(id);

  if (mode === 'xor') {
    const { cipher, secretKey, cribChar = 'N' } = c.data;
    const mask = appState.xor.mask;
    const decoded = cipher.map(b => { const ch = b ^ mask; return ch >= 32 && ch <= 126 ? String.fromCharCode(ch) : '·'; }).join('');
    const ok = mask === secretKey;

    dock.innerHTML = `
      <div class="decoded-strip">
        <span>MASK: <strong style="color:var(--cyan)">${hex2(mask)}</strong> (${bin8(mask)})</span>
        <span class="decoded-chars ${ok ? 'breached' : ''}">${decoded}</span>
      </div>
      <div class="bit-row">
        ${[7, 6, 5, 4, 3, 2, 1, 0].map(bit => {
          const isOn = ((mask >>> bit) & 1) === 1;
          return `<button class="bit-switch ${ok ? 'emerald' : isOn ? 'on' : ''}" data-xor-bit="${bit}">
            <span class="bit-val">${isOn ? '1' : '0'}</span><span class="bit-wt">+${1 << bit}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="probe-actions">
        <button class="btn-amber-sm" id="btnXorCrib">⚡ CRIB SHORTCUT: C[0] ^ '${cribChar}'</button>
        <div style="display:flex;gap:6px;">
          <button class="btn-ghost-sm" id="btnXorClear">RESET</button>
          <button class="btn-primary-sm" id="btnXorSubmit">${ok ? (id === 'forged' ? 'OPEN OPS MAP ◈' : 'NEXT: OP-02 ▸') : 'VERIFY MASK'}</button>
        </div>
      </div>
    `;
    dock.querySelectorAll('[data-xor-bit]').forEach(btn => btn.addEventListener('click', () => toggleXorBit(Number(btn.dataset.xorBit))));
    $('btnXorCrib').addEventListener('click', () => {
      appState.xor.mask = cipher[0] ^ cribChar.charCodeAt(0);
      appState.xor.cribUsed = true;
      appState.xor.queries = 1;
      markBreached(id, { queries: 1, ops: 1, lines: 2 });
      logTerminal([`> CRIB SHORTCUT: ${hex2(cipher[0])} ^ ${hex2(cribChar.charCodeAt(0))} = ${hex2(appState.xor.mask)}`, `> Decoded: "${c.data.plaintext}" in 1 OP!`, `> [LOCK BREACHED]`]);
      renderAll();
    });
    $('btnXorClear').addEventListener('click', () => { appState.xor.mask = 0; appState.solved[id] = false; audio.playClick(240, 0.08); renderAll(); });
    $('btnXorSubmit').addEventListener('click', () => { if (ok) { if (id === 'forged') opsModal.open(appState, DAILY_CONTRACT); else switchContract('stream'); } else { audio.playSpark(1); logTerminal(`> Mask ${hex2(mask)} yields "${decoded}" — still scrambled.`); } });
  } else if (mode === 'stream') {
    const { cipher, k0, k1 } = c.data;
    const curK0 = appState.stream.k0;
    const curK1 = appState.stream.k1;
    const decoded = cipher.map((b, i) => {
      const ch = b ^ (i % 2 === 0 ? curK0 : curK1);
      return ch >= 32 && ch <= 126 ? String.fromCharCode(ch) : '·';
    }).join('');
    const k0Ok = curK0 === k0;
    const k1Ok = curK1 === k1;

    dock.innerHTML = `
      <div class="decoded-strip">
        <span>K0:<strong style="color:${k0Ok ? 'var(--emerald)' : 'var(--cyan)'}"> ${hex2(curK0)}</strong> · K1:<strong style="color:${k1Ok ? 'var(--emerald)' : 'var(--amber)'}"> ${hex2(curK1)}</strong></span>
        <span class="decoded-chars ${k0Ok && k1Ok ? 'breached' : ''}">${decoded}</span>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-ghost-sm" id="btnStreamSplit">${appState.stream.isSplit ? 'HELIX SPLIT ✓' : '1. SPLIT 3D HELIX'}</button>
          <button class="btn-amber-sm" id="btnStreamK0">2. CRIB K0 (C[0]^'M')</button>
          <button class="btn-amber-sm" id="btnStreamK1">3. CRIB K1 (C[1]^'E')</button>
        </div>
        <button class="btn-primary-sm" id="btnStreamNext">${breached ? 'NEXT: OP-03 ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnStreamSplit').addEventListener('click', () => {
      appState.stream.isSplit = !appState.stream.isSplit;
      audio.playClick(560, 0.1);
      logTerminal(`> Twin-helix ${appState.stream.isSplit ? 'unwound into EVEN (K0) and ODD (K1) streams' : 're-interleaved'}!`);
      renderAll();
    });
    const checkStreamWin = () => {
      if (appState.stream.k0 === k0 && appState.stream.k1 === k1) {
        markBreached('stream', { queries: 2, ops: 2, lines: 5 });
        logTerminal([`> Both streams unlocked! K0=${hex2(k0)}, K1=${hex2(k1)} -> "${c.data.plaintext}"`, `> [LOCK BREACHED] Module unlocked: ${c.rewardModule}`]);
      }
      renderAll();
    };
    $('btnStreamK0').addEventListener('click', () => {
      appState.stream.isSplit = true;
      appState.stream.k0 = cipher[0] ^ 'M'.charCodeAt(0);
      audio.playClick(620, 0.12);
      logTerminal(`> EVEN lane cracked: C[0] (${hex2(cipher[0])}) ^ 'M' (0x4D) = ${hex2(appState.stream.k0)}`);
      checkStreamWin();
    });
    $('btnStreamK1').addEventListener('click', () => {
      appState.stream.isSplit = true;
      appState.stream.k1 = cipher[1] ^ 'E'.charCodeAt(0);
      audio.playClick(700, 0.12);
      logTerminal(`> ODD lane cracked: C[1] (${hex2(cipher[1])}) ^ 'E' (0x45) = ${hex2(appState.stream.k1)}`);
      checkStreamWin();
    });
    $('btnStreamNext').addEventListener('click', () => {
      if (breached) switchContract('carry');
      else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); }
    });
  } else if (id === 'carry') {
    const dx = 1 << appState.carry.probeBit;
    const stats = exactAddDiffProbability8(dx);
    const isSilent = stats.probability === 1.0;

    dock.innerHTML = `
      <div class="decoded-strip">
        <span>PROBE Δx = <strong style="color:var(--amber)">${hex2(dx)}</strong> (bit ${appState.carry.probeBit})</span>
        <span style="color:${isSilent ? 'var(--emerald)' : 'var(--amber)'};font-weight:800;">
          Pr(CLEAN) = ${(stats.probability * 100).toFixed(1)}% (${stats.matches.toLocaleString()}/65,536)
        </span>
      </div>
      <div class="bit-row">
        ${[7, 6, 5, 4, 3, 2, 1, 0].map(bit => {
          const active = bit === appState.carry.probeBit;
          return `<button class="bit-switch ${active ? (isSilent ? 'emerald' : 'amber') : ''}" data-carry-bit="${bit}">
            <span class="bit-val">b${bit}</span><span class="bit-wt">${hex2(1 << bit)}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="probe-actions">
        <span class="mono-dim">${isSilent ? 'ZERO CARRIES! Carry fell cleanly off mod 256!' : 'Click 3D prisms or buttons below to silence carries.'}</span>
        <button class="btn-primary-sm" id="btnCarryFire">${breached ? 'NEXT: SPECK 1R ▸' : 'FIRE PROBE AT LOCK'}</button>
      </div>
    `;
    dock.querySelectorAll('[data-carry-bit]').forEach(btn => btn.addEventListener('click', () => selectCarryBit(Number(btn.dataset.carryBit))));
    $('btnCarryFire').addEventListener('click', () => {
      if (breached) { switchContract('speck'); return; }
      if (appState.carry.probeBit === 7) {
        markBreached('carry', { queries: appState.carry.probes, ops: appState.carry.probes, lines: 8 });
        logTerminal([`> MSB Δx = 0x80 verified (xdp+ = 1.000)`, `> [LOCK BREACHED] Module unlocked: ${c.rewardModule}`]);
        renderAll();
      } else {
        audio.playSpark(3);
        logTerminal(`> Lock rejected Δx = ${hex2(dx)} (Pr = ${(stats.probability * 100).toFixed(1)}% < 100%).`);
      }
    });
  } else if (mode === 'speck' || mode === 'daily') {
    const { x0, y0, x1, y1, secretKey } = c.data;
    const preKey = (ror16(x0, 7) + y0) & 0xffff;
    const localSt = id === 'daily' ? appState.daily : appState.speck;

    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">PLAIN (x₀, y₀)</div><div class="speck-v">${hex4(x0)}, ${hex4(y0)}</div></div>
        <div class="speck-cell"><div class="speck-k">KEYLESS PRE-MIX</div><div class="speck-v">${localSt.computedPre || breached ? hex4(preKey) : '????'}</div></div>
        <div class="speck-cell"><div class="speck-k">CIPHER (x₁, y₁)</div><div class="speck-v">${hex4(x1)}, ${hex4(y1)}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">ROUND KEY k₀</div><div class="speck-v">${breached ? hex4(secretKey) : 'LOCKED'}</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-ghost-sm" id="btnSpeckPre">1. KEYLESS ARX</button>
          <button class="btn-amber-sm" id="btnSpeckPeel">2. PEEL k₀ = pre ^ x₁</button>
          ${id === 'speck' ? '<button class="btn-ghost-sm" id="btnSpeckDiff">PULSE Δ=0x8000</button>' : ''}
        </div>
        <button class="btn-primary-sm" id="btnSpeckNext">${breached ? (id === 'daily' ? 'COPY RECEIPT' : 'NEXT: SPECK 2R ▸') : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnSpeckPre').addEventListener('click', () => {
      localSt.computedPre = true;
      audio.playClick(493.88, 0.16);
      logTerminal([`> Keyless pre_key = (ROR7(${hex4(x0)}) + ${hex4(y0)}) & 0xFFFF = ${hex4(preKey)}`]);
      renderAll();
    });
    $('btnSpeckPeel').addEventListener('click', () => {
      localSt.computedPre = true;
      const recovered = preKey ^ x1;
      const [vx, vy] = speck32Round(x0, y0, recovered);
      localSt.recoveredKey = recovered;
      markBreached(id, { queries: 1, ops: 3, lines: id === 'daily' ? 3 : 5 });
      logTerminal([`> k₀ = ${hex4(preKey)} ^ ${hex4(x1)} = ${hex4(recovered)} -> VERIFIED (${hex4(vx)}, ${hex4(vy)})`, `> [VAULT SHATTERED]`]);
      renderAll();
    });
    $('btnSpeckDiff')?.addEventListener('click', () => {
      appState.speck.diffPulse = !appState.speck.diffPulse;
      audio.playClick(659.25, 0.18);
      const [ax, ay] = speck32Round(x0, y0, secretKey);
      const [bx, by] = speck32Round(x0 ^ 0x0040, y0, secretKey);
      logTerminal([`> [DIFF PULSE] Δx₀=0x0040 -> Δx₁=${hex4(ax ^ bx)}, Δy₁=${hex4(ay ^ by)} (k₀ vanished!)`]);
      renderAll();
    });
    $('btnSpeckNext').addEventListener('click', () => {
      if (breached && id === 'daily') {
        const receipt = `NULLSPACE // DAILY ZERO-DAY ${TODAY_STR} | SEED ${c.data.seedHex} | KEY ${hex4(secretKey)} RECOVERED`;
        navigator.clipboard?.writeText(receipt).catch(() => {});
        logTerminal(`> Copied shareable Breach Receipt: ${receipt}`);
        audio.playClick(880, 0.14);
      } else if (breached) switchContract('trail');
      else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); }
    });
  } else if (id === 'trail') {
    const { lowMask, secretK1 } = c.data;
    const n = appState.trail.pairCount;
    const maxS = n > 0 ? Math.max(...appState.trail.scores) : 0;
    const bestIdx = n > 0 ? appState.trail.scores.indexOf(maxS) : null;
    const sel = appState.trail.selectedIdx !== null ? appState.trail.selectedIdx : bestIdx;
    const selKey = sel !== null ? (((sel << 9) | lowMask) & 0xffff) : null;
    const selScore = sel !== null && n > 0 ? appState.trail.scores[sel] : 0;

    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">CHOSEN PAIRS</div><div class="speck-v">${n} / 64</div></div>
        <div class="speck-cell"><div class="speck-k">SELECTED TOWER</div><div class="speck-v">${sel !== null ? `#${sel} (${hex4(selKey)})` : 'NONE'}</div></div>
        <div class="speck-cell"><div class="speck-k">DIFF SCORE</div><div class="speck-v">${n > 0 ? `${selScore}/${n} (${Math.round((selScore / n) * 100)}%)` : '0%'}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">ROUND-2 KEY k₁</div><div class="speck-v">${breached ? hex4(secretK1) : 'LOCKED'}</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnTrail16">⚡ FIRE +16 PAIRS</button>
          <button class="btn-ghost-sm" id="btnTrail48">SWEEP 48 PAIRS</button>
          <button class="btn-ghost-sm" id="btnTrailReset">RESET</button>
        </div>
        <button class="btn-primary-sm" id="btnTrailLock">${breached ? 'NEXT: BAYES 4R ▸' : 'LOCK SELECTED k₁'}</button>
      </div>
    `;
    $('btnTrail16').addEventListener('click', () => fireTrailBatch(16));
    $('btnTrail48').addEventListener('click', () => fireTrailBatch(48));
    $('btnTrailReset').addEventListener('click', () => {
      appState.trail.pairCount = 0; appState.trail.scores = new Array(32).fill(0); appState.trail.selectedIdx = null; appState.solved.trail = false;
      audio.playClick(240, 0.08); renderAll();
    });
    $('btnTrailLock').addEventListener('click', () => {
      if (breached) { switchContract('bayes'); return; }
      if (selKey === null) { audio.playSpark(2); logTerminal('> Fire chosen pairs first to illuminate the 3D Skyline!'); return; }
      if (selKey === secretK1) {
        markBreached('trail', { queries: Math.max(16, n), ops: n * 32, lines: 16 });
        logTerminal([`> Peak tower #${sel} (${hex4(selKey)}) verified (${selScore}/${n})!`, `> [2-ROUND SPECK32/64 BREACHED]`]);
        renderAll();
      } else {
        audio.playSpark(4);
        logTerminal(`> Candidate ${hex4(selKey)} rejected (${selScore}/${n}). Fire more pairs or click the tallest golden tower!`);
      }
    });
  } else if (id === 'bayes') {
    const chs = c.data.channels;
    const active = appState.bayes.activeCh;
    const ch = chs[active];
    const { llr } = computeChannelBayesLLR(ch.pairs);
    const taggedCount = appState.bayes.tags.filter(t => t !== null).length;

    const chButtons = chs.map((item, idx) => {
      const tag = appState.bayes.tags[idx];
      const cls = idx === active ? 'bit-switch amber' : tag === 'real' ? 'bit-switch emerald' : tag === 'decoy' ? 'bit-switch on' : 'bit-switch';
      return `<button class="${cls}" data-bch="${idx}">
        <span class="bit-val">CH${idx + 1}</span>
        <span class="bit-wt">${tag ? tag.toUpperCase() : '???'}</span>
      </button>`;
    }).join('');

    dock.innerHTML = `
      <div class="decoded-strip">
        <span>${ch.name}</span>
        <span style="color:${llr > 0 ? 'var(--amber)' : 'var(--cyan)'};font-weight:800;">
          BAYES LLR = ${llr >= 0 ? '+' : ''}${llr.toFixed(1)} bits (${llr > 0 ? 'POLARIZED' : 'FLAT'})
        </span>
      </div>
      <div class="bit-row" style="grid-template-columns:repeat(6,1fr);">${chButtons}</div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnTagReal">TAG REAL SPECK</button>
          <button class="btn-ghost-sm" id="btnTagDecoy">TAG DECOY NOISE</button>
          <button class="btn-ghost-sm" id="btnAutoBayes">⚡ AUTO-CLASSIFY LLR&gt;0</button>
        </div>
        <button class="btn-primary-sm" id="btnBayesSubmit">${breached ? 'NEXT: SEED 79500 ▸' : `VERIFY (${taggedCount}/6)`}</button>
      </div>
    `;

    dock.querySelectorAll('[data-bch]').forEach(btn => {
      btn.addEventListener('click', () => {
        appState.bayes.activeCh = Number(btn.dataset.bch);
        audio.playClick(460 + appState.bayes.activeCh * 40, 0.08);
        renderAll();
      });
    });

    const verifyBayes = () => {
      const allTagged = appState.bayes.tags.every(t => t !== null);
      if (!allTagged) {
        audio.playSpark(1);
        logTerminal(`> Classify all 6 channels first (${appState.bayes.tags.filter(t => t !== null).length}/6 tagged).`);
        return;
      }
      const correct = chs.every((item, idx) => (appState.bayes.tags[idx] === 'real') === item.isReal);
      if (correct) {
        markBreached('bayes', { queries: 6, ops: 6 * 24, lines: 13 });
        logTerminal([`> All 6 channels classified 100% accurately (CH-01, CH-03, CH-06 = REAL 4-round Speck)!`, `> [BAYES MIRROR BREACHED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> Classification mismatch! Hint: LLR > 0 (polarized gold poles) = REAL; LLR < 0 (flat cyan equator) = DECOY.`);
      }
      renderAll();
    };

    $('btnTagReal').addEventListener('click', () => {
      appState.bayes.tags[active] = 'real';
      audio.playClick(660, 0.09);
      appState.bayes.activeCh = (active + 1) % 6;
      renderAll();
    });
    $('btnTagDecoy').addEventListener('click', () => {
      appState.bayes.tags[active] = 'decoy';
      audio.playClick(340, 0.09);
      appState.bayes.activeCh = (active + 1) % 6;
      renderAll();
    });
    $('btnAutoBayes').addEventListener('click', () => {
      chs.forEach((item, idx) => {
        const { llr: score } = computeChannelBayesLLR(item.pairs);
        appState.bayes.tags[idx] = score > 0 ? 'real' : 'decoy';
      });
      verifyBayes();
    });
    $('btnBayesSubmit').addEventListener('click', () => {
      if (breached) switchContract('walsh');
      else verifyBayes();
    });
  } else if (id === 'walsh') {
    const st = appState.walsh.stage;
    const peak = appState.walsh.peakKey;
    const peakScore = peak !== null && appState.walsh.scores ? appState.walsh.scores[peak].toFixed(1) : '—';

    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">PIPELINE STAGE</div><div class="speck-v">${st === 0 ? '0 · RAW H' : st === 1 ? '1 · WALSH' : '2 · INV FWHT'}</div></div>
        <div class="speck-cell"><div class="speck-k">COMPLEXITY</div><div class="speck-v">${st >= 1 ? '6,144 (FWHT)' : '65,536 (NAIVE)'}</div></div>
        <div class="speck-cell"><div class="speck-k">APEX SCORE</div><div class="speck-v">${peakScore}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">SEED 79500 KEY</div><div class="speck-v">${breached ? hex2(c.data.secretKey) : peak !== null ? hex2(peak) : 'BURIED'}</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-ghost-sm" id="btnWalsh0">0. RAW H</button>
          <button class="btn-amber-sm" id="btnWalsh1">1. FWHT(H) ⊙ FWHT(T)</button>
          <button class="btn-amber-sm" id="btnWalsh2">2. INVERSE FWHT</button>
        </div>
        <button class="btn-primary-sm" id="btnWalshLock">${breached ? 'NEXT: LINEAR LAT ▸' : 'LOCK KEY 0xB3'}</button>
      </div>
    `;
    $('btnWalsh0').addEventListener('click', () => advanceWalshStage(0));
    $('btnWalsh1').addEventListener('click', () => advanceWalshStage(1));
    $('btnWalsh2').addEventListener('click', () => advanceWalshStage(2));
    $('btnWalshLock').addEventListener('click', () => {
      if (breached) { switchContract('linear'); return; }
      if (appState.walsh.stage < 2 || appState.walsh.peakKey === null) {
        audio.playSpark(2);
        logTerminal('> Run Stage 1 (FWHT) and Stage 2 (Inverse FWHT) to erupt the hidden key spire first!');
        return;
      }
      if (appState.walsh.peakKey === c.data.secretKey) {
        markBreached('walsh', { queries: 1400, ops: 512, lines: 12 });
        logTerminal([
          `> BLACK VAULT // SEED 79500 KEY ${hex2(c.data.secretKey)} LOCKED (Master word 0x5CB3)!`,
          `> [BLACK VAULT BREACHED — ACADEMIC CORPUS TRACK UNLOCKED]`
        ]);
        renderAll();
      }
    });
  } else if (id === 'linear') {
    const a = appState.linear.selA, b = appState.linear.selB;
    const bias = c.data.lat[a][b];
    const isPeak = Math.abs(bias) >= 6;
    dock.innerHTML = `
      <div class="decoded-strip">
        <label style="display:flex;align-items:center;gap:6px;">α=<strong>0x${a.toString(16).toUpperCase()}</strong><input type="range" min="1" max="15" value="${a}" id="rngLinA" style="width:76px;accent-color:var(--cyan)"/></label>
        <label style="display:flex;align-items:center;gap:6px;">β=<strong>0x${b.toString(16).toUpperCase()}</strong><input type="range" min="1" max="15" value="${b}" id="rngLinB" style="width:76px;accent-color:var(--amber)"/></label>
        <span style="color:${isPeak ? 'var(--emerald)' : 'var(--amber)'};font-weight:800;">BIAS: ${bias >= 0 ? '+' : ''}${bias}/16</span>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnLinScan">⚡ AUTO-SCAN PEAK LAT</button>
          <button class="btn-ghost-sm" id="btnLinPy">PYTHON 3 ▸</button>
        </div>
        <button class="btn-primary-sm" id="btnLinLock">${breached ? 'NEXT: CPA POWER ▸' : 'EXTRACT KEY PARITY'}</button>
      </div>
    `;
    $('rngLinA').addEventListener('input', e => { appState.linear.selA = Number(e.target.value); audio.playClick(340 + appState.linear.selA * 24, 0.06); renderAll(); });
    $('rngLinB').addEventListener('input', e => { appState.linear.selB = Number(e.target.value); audio.playClick(340 + appState.linear.selB * 24, 0.06); renderAll(); });
    $('btnLinScan').addEventListener('click', () => {
      appState.linear.selA = c.data.bestA; appState.linear.selB = c.data.bestB;
      audio.playClick(740, 0.16);
      logTerminal(`> Peak Linear Mask isolated: (α=0x3, β=0x7) -> LAT = +6/16 (87.5% linear correlation!)`);
      renderAll();
    });
    $('btnLinPy').addEventListener('click', () => { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); });
    $('btnLinLock').addEventListener('click', () => {
      if (breached) { switchContract('cpa'); return; }
      if (Math.abs(bias) >= 6) {
        const kp = parity4(a & c.data.kIn) ^ parity4(b & c.data.kOut);
        markBreached('linear', { queries: 128, ops: 256, lines: 20 });
        logTerminal([`> Matsui Alg 1 over 128 known pairs on (0x${a.toString(16)}, 0x${b.toString(16)}) -> key parity = ${kp}`, `> [LINEAR ECHO BREACHED]`]);
        renderAll();
      } else {
        audio.playSpark(2);
        logTerminal(`> Bias ${bias}/16 too weak! Sweep α, β or hit AUTO-SCAN PEAK LAT to find a ±6/16 spike.`);
      }
    });
  } else if (id === 'cpa') {
    const pk = appState.cpa.peakKey;
    const peakR = pk !== null ? appState.cpa.corrs[pk].toFixed(3) : '—';
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">POWER TRACES</div><div class="speck-v">48 CAPTURED</div></div>
        <div class="speck-cell"><div class="speck-k">PEAK CORR |r|</div><div class="speck-v">${peakR}</div></div>
        <div class="speck-cell"><div class="speck-k">LEAKAGE MODEL</div><div class="speck-v">HW(SBox(pt^k))</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">HARDWARE KEY</div><div class="speck-v">${breached ? hex2(c.data.secretKey) : pk !== null ? hex2(pk) : 'STATIC'}</div></div>
      </div>
      <div class="probe-actions">
        <button class="btn-amber-sm" id="btnCpaScan">⚡ RUN PEARSON CORRELATION (64 KEYS)</button>
        <button class="btn-primary-sm" id="btnCpaLock">${breached ? 'NEXT: LATTICE LLL ▸' : 'LOCK HARDWARE KEY'}</button>
      </div>
    `;
    $('btnCpaScan').addEventListener('click', () => {
      appState.cpa.corrs = scoreCPACandidates(c.data.plaintexts, c.data.traces);
      appState.cpa.scanned = true;
      let bestK = 0;
      for (let k = 1; k < 64; k++) if (Math.abs(appState.cpa.corrs[k]) > Math.abs(appState.cpa.corrs[bestK])) bestK = k;
      appState.cpa.peakKey = bestK;
      audio.playClick(820, 0.2);
      osc.setState(0.92, 0.9);
      logTerminal([`> Correlated 48 hardware power traces against HW(SBox(pt ^ k)) across 64 keys`, `> Massive sonar spike at k = ${hex2(bestK)} (Pearson r = ${appState.cpa.corrs[bestK].toFixed(3)})!`]);
      renderAll();
    });
    $('btnCpaLock').addEventListener('click', () => {
      if (breached) { switchContract('lattice'); return; }
      if (!appState.cpa.scanned) { audio.playSpark(2); logTerminal('> Run Pearson Correlation first to spike the true hardware key!'); return; }
      if (appState.cpa.peakKey === c.data.secretKey) {
        markBreached('cpa', { queries: 48, ops: 3072, lines: 10 });
        logTerminal([`> Smartcard key ${hex2(c.data.secretKey)} verified (r = ${appState.cpa.corrs[c.data.secretKey].toFixed(3)})!`, `> [CHES SIDE-CHANNEL VAULT BREACHED]`]);
        renderAll();
      }
    });
  } else if (id === 'lattice') {
    const { b1, b2, steps } = appState.lattice;
    const ang = latticeAngleDeg(b1, b2);
    const norm1 = Math.hypot(b1[0], b1[1]);
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">BASIS b₁</div><div class="speck-v">(${b1[0]}, ${b1[1]})</div></div>
        <div class="speck-cell"><div class="speck-k">BASIS b₂</div><div class="speck-v">(${b2[0]}, ${b2[1]})</div></div>
        <div class="speck-cell"><div class="speck-k">ANGLE (GOAL 90°)</div><div class="speck-v">${ang.toFixed(1)}°</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">SHORTEST ‖b₁‖</div><div class="speck-v">${norm1.toFixed(1)} (${steps} st)</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnLatStep">⚡ STEP LLL / GAUSS REDUCE</button>
          <button class="btn-ghost-sm" id="btnLatReset">RESET (89,55)</button>
        </div>
        <button class="btn-primary-sm" id="btnLatDone">${breached ? 'NEXT: BSGS DLOG ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnLatStep').addEventListener('click', () => {
      const res = gaussReduceStep(appState.lattice.b1, appState.lattice.b2);
      appState.lattice.b1 = res.b1;
      appState.lattice.b2 = res.b2;
      appState.lattice.steps++;
      audio.playClick(380 + appState.lattice.steps * 75, 0.14);
      osc.setState(getCurrentClarity(), 0.65);
      logTerminal(`> Step ${appState.lattice.steps}: μ=${res.mu} -> b₁=(${res.b1[0]}, ${res.b1[1]}), b₂=(${res.b2[0]}, ${res.b2[1]}) | angle=${latticeAngleDeg(res.b1, res.b2).toFixed(1)}°`);
      if (res.reduced) {
        markBreached('lattice', { queries: appState.lattice.steps, ops: appState.lattice.steps * 4, lines: 9 });
        logTerminal(`> [LLL BASIS REDUCED TO 90.0°] Shortest orthogonal unit basis unlocked!`);
      }
      renderAll();
    });
    $('btnLatReset').addEventListener('click', () => {
      appState.lattice.b1 = [...c.data.initialB1];
      appState.lattice.b2 = [...c.data.initialB2];
      appState.lattice.steps = 0;
      appState.solved.lattice = false;
      audio.playClick(240, 0.08);
      renderAll();
    });
    $('btnLatDone').addEventListener('click', () => {
      if (breached) switchContract('bsgs');
      else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); }
    });
  } else if (id === 'bsgs') {
    const { p, g, h } = c.data;
    const ev = evaluateBSGS(p, g, h, appState.bsgs.strideM, appState.bsgs.giantStep);
    dock.innerHTML = `
      <div class="decoded-strip">
        <label style="display:flex;align-items:center;gap:6px;">STRIDE m=<strong>${appState.bsgs.strideM}</strong><input type="range" min="4" max="16" value="${appState.bsgs.strideM}" id="rngBsgsM" style="width:76px;accent-color:var(--cyan)"/></label>
        <span style="color:${ev.match ? 'var(--emerald)' : 'var(--amber)'};font-weight:800;">
          ${ev.match ? `COLLISION! x = ${ev.match.x} (5^${ev.match.x} ≡ ${h} mod ${p})` : `GIANT STEP i = ${appState.bsgs.giantStep}`}
        </span>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnBsgsStep">⚡ PULSE GIANT STEP (g⁻ᵐ)</button>
          <button class="btn-ghost-sm" id="btnBsgsReset">RESET</button>
        </div>
        <button class="btn-primary-sm" id="btnBsgsNext">${breached ? 'NEXT: CRT FAULT ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('rngBsgsM').addEventListener('input', e => { appState.bsgs.strideM = Number(e.target.value); appState.bsgs.giantStep = 0; renderAll(); });
    $('btnBsgsStep').addEventListener('click', () => {
      appState.bsgs.giantStep = Math.min(20, appState.bsgs.giantStep + 1);
      const next = evaluateBSGS(p, g, h, appState.bsgs.strideM, appState.bsgs.giantStep);
      if (next.match) {
        markBreached('bsgs', { queries: appState.bsgs.strideM, ops: appState.bsgs.strideM + next.match.i, lines: 14 });
        logTerminal([`> ORBIT COLLISION at i=${next.match.i}, j=${next.match.j} -> x = ${next.match.x}!`, `> Verified: 5^${next.match.x} mod 97 = ${modPow(5, next.match.x, 97)}`, `> [BSGS DISCRETE LOG BREACHED]`]);
      } else {
        audio.playClick(380 + appState.bsgs.giantStep * 45, 0.11);
        logTerminal(`> Giant step i=${appState.bsgs.giantStep}: residue = ${next.giants[next.giants.length - 1].val} (no baby match yet)`);
      }
      renderAll();
    });
    $('btnBsgsReset').addEventListener('click', () => { appState.bsgs.giantStep = 0; appState.solved.bsgs = false; audio.playClick(240, 0.08); renderAll(); });
    $('btnBsgsNext').addEventListener('click', () => { if (breached) switchContract('bellcore'); else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); } });
  } else if (id === 'bellcore') {
    const { N, sigValid, sigFault, p, q } = c.data;
    const cleaved = appState.bellcore.cleaved || breached;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">RSA MODULUS N</div><div class="speck-v">${N.toLocaleString()}</div></div>
        <div class="speck-cell"><div class="speck-k">VALID SIG s</div><div class="speck-v">${sigValid.toLocaleString()}</div></div>
        <div class="speck-cell"><div class="speck-k">GLITCH SIG s'</div><div class="speck-v">${sigFault.toLocaleString()}</div></div>
        <div class="speck-cell ${cleaved ? 'breached' : 'key-cell'}"><div class="speck-k">PRIMES (p, q)</div><div class="speck-v">${cleaved ? `${p} × ${q}` : 'LOCKED'}</div></div>
      </div>
      <div class="probe-actions">
        <button class="btn-amber-sm" id="btnBellCleave">⚡ FIRE EUCLIDEAN GCD(|s - s'|, N)</button>
        <button class="btn-primary-sm" id="btnBellNext">${cleaved ? 'NEXT: PAPER AUDIT ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnBellCleave').addEventListener('click', () => {
      const recP = gcd(sigValid - sigFault, N);
      const recQ = N / recP;
      appState.bellcore.cleaved = true;
      markBreached('bellcore', { queries: 1, ops: 5, lines: 5 });
      logTerminal([`> gcd(|${sigValid} - ${sigFault}|, ${N}) = ${recP}`, `> Cleaved N = ${recP} × ${recQ} in 1 Euclidean GCD!`, `> [CITADEL CRT-RSA HSM SHATTERED]`]);
      renderAll();
    });
    $('btnBellNext').addEventListener('click', () => { if (cleaved) switchContract('audit'); else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); } });
  } else if (id === 'audit') {
    const { sampleCount, exactClean, trueProb } = c.data;
    const ran = appState.audit.ranAudit || breached;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">RIVAL CLAIM</div><div class="speck-v" style="color:var(--crimson)">100.0% (1.00)</div></div>
        <div class="speck-cell"><div class="speck-k">LIVE SPECK PAIRS</div><div class="speck-v">${ran ? `${exactClean}/${sampleCount}` : 'UNAUDITED'}</div></div>
        <div class="speck-cell"><div class="speck-k">TRUE EMPIRICAL Pr</div><div class="speck-v">${ran ? `${(trueProb * 100).toFixed(1)}%` : '???'}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">AUDIT VERDICT</div><div class="speck-v">${breached ? 'FLAW PROVEN ✓' : 'PENDING'}</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnRunAudit">⚡ RUN 2,048-PAIR COUNTEREXAMPLE</button>
          <button class="btn-ghost-sm" id="btnAuditPy">PYTHON 3 ▸</button>
        </div>
        <button class="btn-primary-sm" id="btnAuditSubmit">${breached ? 'OPEN OPS MAP ◈' : 'SUBMIT FALSIFICATION'}</button>
      </div>
    `;
    $('btnRunAudit').addEventListener('click', () => {
      appState.audit.ranAudit = true;
      audio.playClick(680, 0.18);
      osc.setState(0.88, 0.8);
      logTerminal([
        `> Audited 2,048 live 2-round Speck32/64 pairs (Δ₀ = 0x0040, 0x0000):`,
        `> Claimed Pr(Δx₂=0x8100) = 1.000 -> FALSIFIED! Measured = ${(trueProb * 100).toFixed(1)}% (${exactClean}/${sampleCount})`,
        `> Reason: bit-8 carries cascade into bit 9+ half the time (geometric decay 51%, 24%, 13%, 6%...).`
      ]);
      renderAll();
    });
    $('btnAuditPy').addEventListener('click', () => { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); });
    $('btnAuditSubmit').addEventListener('click', () => {
      if (breached) { opsModal.open(appState, DAILY_CONTRACT); return; }
      if (!appState.audit.ranAudit) { audio.playSpark(2); logTerminal('> Run the 2,048-pair empirical counterexample first to measure the true bound!'); return; }
      markBreached('audit', { queries: sampleCount, ops: sampleCount * 2, lines: 15 });
      logTerminal(`> [PAPER AUDIT COMPLETE] Rival claim falsified and corrected to Pr ≈ 0.50!`);
      renderAll();
    });
  } else if (id === 'ecb') {
    const cl = appState.ecb.clustered || breached;
    const uniq = new Set(c.data.blocks).size;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">CAPTURED BLOCKS</div><div class="speck-v">16 (4×4)</div></div>
        <div class="speck-cell"><div class="speck-k">UNIQUE BLOCKS</div><div class="speck-v">${cl ? `${uniq} ONLY!` : 'UNSCANNED'}</div></div>
        <div class="speck-cell"><div class="speck-k">REPEATED FOREGROUND</div><div class="speck-v">${cl ? '7 / 16 CELLS' : 'HIDDEN'}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">BADGE DIGIT</div><div class="speck-v">${breached ? '"7" VERIFIED' : cl ? 'READ 3D GRID' : 'LOCKED'}</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnEcbCluster">⚡ 1. CLUSTER IDENTICAL BLOCKS</button>
          <button class="btn-ghost-sm" data-ecb-guess="3">DIGIT 3</button>
          <button class="btn-ghost-sm" data-ecb-guess="7">DIGIT 7</button>
          <button class="btn-ghost-sm" data-ecb-guess="9">DIGIT 9</button>
        </div>
        <button class="btn-primary-sm" id="btnEcbNext">${breached ? 'NEXT: SPECK 1R ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnEcbCluster').addEventListener('click', () => {
      appState.ecb.clustered = true;
      audio.playClick(640, 0.16);
      osc.setState(0.78, 0.7);
      logTerminal([`> Scanned 16 ECB ciphertext blocks: only ${uniq} distinct 32-bit values exist!`, `> Highlighted identical blocks in 3D grid -> silhouette emerges! Pick the revealed digit.`]);
      renderAll();
    });
    dock.querySelectorAll('[data-ecb-guess]').forEach(btn => {
      btn.addEventListener('click', () => {
        const g = Number(btn.dataset.ecbGuess);
        appState.ecb.clustered = true;
        if (g === c.data.secretDigit) {
          markBreached('ecb', { queries: 16, ops: 32, lines: 10 });
          logTerminal([`> ECB Ghost Silhouette confirmed: digit "${g}" recovered without touching the key!`, `> [ECB MODE COMPROMISED]`]);
        } else {
          audio.playSpark(3);
          logTerminal(`> Digit "${g}" does not match the glowing 4×4 silhouette—look closely at the 3D tiles!`);
        }
        renderAll();
      });
    });
    $('btnEcbNext').addEventListener('click', () => {
      if (breached) switchContract(nextId || 'speck');
      else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); }
    });
  } else if (id === 'cbc') {
    const cr = breached ? 4 : appState.cbc.crackedBytes;
    const chars = breached ? ['K', 'E', 'Y', '·1'] : appState.cbc.plainChars;
    const plainPreview = chars.slice(0, 3).join('');
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">IV (HEX)</div><div class="speck-v">${c.data.iv.map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ')}</div></div>
        <div class="speck-cell"><div class="speck-k">CRACKED BYTES</div><div class="speck-v">${cr} / 4 (R→L)</div></div>
        <div class="speck-cell"><div class="speck-k">ORACLE QUERIES</div><div class="speck-v">${appState.cbc.queries}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">DECRYPTED TOKEN</div><div class="speck-v">${breached ? '"KEY" ✓' : `"${plainPreview}"`}</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnCbcStep">⚡ STEP BYTE ORACLE (pos ${Math.max(0, 3 - cr)})</button>
          <button class="btn-ghost-sm" id="btnCbcReset">RESET</button>
        </div>
        <button class="btn-primary-sm" id="btnCbcNext">${breached ? 'NEXT: SPECK 2R ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnCbcStep').addEventListener('click', () => {
      if (appState.cbc.crackedBytes >= 4) return;
      const pos = 3 - appState.cbc.crackedBytes;
      const pad = 4 - pos;
      let tries = 0;
      for (let g = 0; g < 256; g++) {
        tries++;
        const testIv = [0, 0, 0, 0];
        for (let k = pos + 1; k < 4; k++) testIv[k] = appState.cbc.inter[k] ^ pad;
        testIv[pos] = g;
        if (c.data.checkPadding(testIv)) {
          if (pos === 3) {
            const verifyIv = [...testIv];
            verifyIv[2] ^= 1;
            tries++;
            if (!c.data.checkPadding(verifyIv)) continue;
          }
          appState.cbc.inter[pos] = g ^ pad;
          const pByte = appState.cbc.inter[pos] ^ c.data.iv[pos];
          appState.cbc.plainChars[pos] = pos === 3 ? `·${pByte}` : String.fromCharCode(pByte);
          appState.cbc.crackedBytes++;
          appState.cbc.queries += tries;
          audio.playClick(480 + appState.cbc.crackedBytes * 95, 0.14);
          logTerminal(`> Byte pos=${pos} (pad=0x0${pad}): oracle VALID at IV'[${pos}]=${hex2(g)} after ${tries} queries -> P[${pos}]=${pos === 3 ? hex2(pByte) + ' (PKCS#7 pad)' : `'${String.fromCharCode(pByte)}'`}`);
          if (appState.cbc.crackedBytes === 4) {
            markBreached('cbc', { queries: appState.cbc.queries, ops: appState.cbc.queries * 2, lines: 19 });
            logTerminal([`> All 4 bytes decrypted without touching the cipher key -> "${c.data.plainText}"!`, `> [VAUDENAY CBC PADDING ORACLE BREACHED]`]);
          }
          break;
        }
      }
      renderAll();
    });
    $('btnCbcReset').addEventListener('click', () => {
      appState.cbc = { crackedBytes: 0, inter: [0, 0, 0, 0], plainChars: ['?', '?', '?', '?'], queries: 0 };
      appState.solved.cbc = false;
      audio.playClick(240, 0.08);
      renderAll();
    });
    $('btnCbcNext').addEventListener('click', () => {
      if (breached) switchContract(nextId || 'trail');
      else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); }
    });
  } else if (id === 'fermat') {
    const { N, p, q, aTrue, bTrue } = c.data;
    const cl = appState.fermat.cleaved || breached;
    const aStart = Math.ceil(Math.sqrt(N));
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">RSA MODULUS N</div><div class="speck-v">${N.toLocaleString()}</div></div>
        <div class="speck-cell"><div class="speck-k">START a = ⌈√N⌉</div><div class="speck-v">${aStart.toLocaleString()}</div></div>
        <div class="speck-cell"><div class="speck-k">b² = a² − N</div><div class="speck-v">${cl ? `${bTrue}² = ${bTrue * bTrue} ✓` : 'UNTESTED'}</div></div>
        <div class="speck-cell ${cl ? 'breached' : 'key-cell'}"><div class="speck-k">PRIMES (p, q)</div><div class="speck-v">${cl ? `${p} × ${q}` : 'LOCKED'}</div></div>
      </div>
      <div class="probe-actions">
        <button class="btn-amber-sm" id="btnFermatRun">⚡ FIRE FERMAT SQUARE TEST (a² − N)</button>
        <button class="btn-primary-sm" id="btnFermatNext">${cl ? 'NEXT: ECDSA REUSE ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnFermatRun').addEventListener('click', () => {
      let a = Math.ceil(Math.sqrt(N));
      let steps = 0;
      while (steps < 1000) {
        steps++;
        const b2 = a * a - N;
        const b = Math.floor(Math.sqrt(b2));
        if (b * b === b2) {
          appState.fermat = { a, cleaved: true, steps };
          markBreached('fermat', { queries: steps, ops: steps * 5, lines: 12 });
          logTerminal([`> FERMAT HIT in ${steps} step! a=${a}, b=${b} (${a}² - ${b}² = ${N})`, `> Cleaved N = ${a - b} × ${a + b}!`, `> [CLOSE-PRIME RSA CA COMPROMISED]`]);
          break;
        }
        a++;
      }
      renderAll();
    });
    $('btnFermatNext').addEventListener('click', () => {
      if (cl) switchContract(nextId || 'ecdsa');
      else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); }
    });
  } else if (mode === 'ecdsa') {
    const { n, r, z1, s1, z2, s2, reusedK, privKeyD } = c.data;
    const sk = appState.ecdsa.solvedK || breached;
    const sd = appState.ecdsa.solvedD || breached;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">SHARED r (mod ${n})</div><div class="speck-v">${r}</div></div>
        <div class="speck-cell"><div class="speck-k">SIGS (s₁, s₂)</div><div class="speck-v">${s1}, ${s2}</div></div>
        <div class="speck-cell"><div class="speck-k">REUSED NONCE k</div><div class="speck-v">${sk ? reusedK : 'HIDDEN'}</div></div>
        <div class="speck-cell ${sd ? 'breached' : 'key-cell'}"><div class="speck-k">PRIVATE KEY d</div><div class="speck-v">${sd ? `${privKeyD} ✓` : 'LOCKED'}</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnEcdsaK">1. CANCEL d → SOLVE k</button>
          <button class="btn-amber-sm" id="btnEcdsaD">2. EXTRACT MASTER KEY d</button>
        </div>
        <button class="btn-primary-sm" id="btnEcdsaNext">${sd ? 'NEXT: INTEGRAL 0 ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnEcdsaK').addEventListener('click', () => {
      const k = (((z1 - z2) * modInv(s1 - s2, n)) % n + n) % n;
      appState.ecdsa.solvedK = true;
      appState.ecdsa.recK = k;
      audio.playClick(620, 0.15);
      logTerminal(`> Subtracted equations mod ${n}: k = (${z1} - ${z2}) · (${s1} - ${s2})⁻¹ ≡ ${k} (mod ${n})`);
      renderAll();
    });
    $('btnEcdsaD').addEventListener('click', () => {
      const k = (((z1 - z2) * modInv(s1 - s2, n)) % n + n) % n;
      const d = (((s1 * k - z1) * modInv(r, n)) % n + n) % n;
      appState.ecdsa = { solvedK: true, solvedD: true, recK: k, recD: d };
      markBreached(id, { queries: 2, ops: 8, lines: 8 });
      logTerminal([`> Plugged k=${k} back in: d = (${s1}·${k} - ${z1}) · ${r}⁻¹ ≡ ${d} (mod ${n})`, `> [ECDSA WALLET MASTER KEY DRAINED]`]);
      renderAll();
    });
    $('btnEcdsaNext').addEventListener('click', () => {
      if (sd) switchContract(nextId || 'integral');
      else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); }
    });
  } else if (id === 'integral') {
    const swept = appState.integral.swept || breached;
    const sums = appState.integral.xorSums;
    const chipBtns = c.data.chips.map((ch, idx) => {
      const s = sums[idx];
      const cls = swept && s === 0 ? 'bit-switch emerald' : swept ? 'bit-switch amber' : 'bit-switch';
      return `<button class="${cls}" data-int-chip="${idx}">
        <span class="bit-val">CHIP-${String.fromCharCode(65 + idx)}</span>
        <span class="bit-wt">${swept ? `⊕ = 0x${s.toString(16).toUpperCase()}` : 'UNTESTED'}</span>
      </button>`;
    }).join('');
    dock.innerHTML = `
      <div class="bit-row" style="grid-template-columns:repeat(4,1fr);">${chipBtns}</div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnIntSweep">⚡ 1. SATURATE ALL-SET (0..15)</button>
          <button class="btn-primary-sm" id="btnIntFlag">${breached ? 'NEXT: BAYES 4R ▸' : '2. FLAG ZERO-SUM CHIPS'}</button>
        </div>
        <button class="btn-ghost-sm" id="btnIntPy">PYTHON 3 ▸</button>
      </div>
    `;
    $('btnIntSweep').addEventListener('click', () => {
      appState.integral.swept = true;
      appState.integral.xorSums = c.data.chips.map(ch => {
        let xs = 0;
        for (let x = 0; x < 16; x++) xs ^= ch.fn(x);
        return xs;
      });
      audio.playClick(680, 0.16);
      osc.setState(0.86, 0.75);
      logTerminal([
        `> Saturated all 4 chips across full ALL-set x ∈ {0..15} (64 evaluations):`,
        ...c.data.chips.map((ch, i) => `  ${ch.name}: ⊕ F(x) = 0x${appState.integral.xorSums[i].toString(16).toUpperCase()} ${appState.integral.xorSums[i] === 0 ? '← BALANCED ZERO-SUM!' : '(non-zero)'}`)
      ]);
      renderAll();
    });
    $('btnIntFlag').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'bayes'); return; }
      if (!appState.integral.swept) { audio.playSpark(2); logTerminal('> Run the 16-input ALL-set saturation sweep first!'); return; }
      appState.integral.flags = appState.integral.xorSums.map(s => s === 0);
      markBreached('integral', { queries: 64, ops: 128, lines: 8 });
      logTerminal([`> Flagged CHIP-A and CHIP-C as balanced (XOR-sum == 0x0)!`, `> [INTEGRAL ZERO-SUM DISTINGUISHER BREACHED]`]);
      renderAll();
    });
    $('btnIntPy').addEventListener('click', () => { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); });
  } else if (id === 'pohlig') {
    const { p, g, h, factors, secretX } = c.data;
    const rems = breached ? c.data.subRemainders : appState.pohlig.rems;
    const allLocked = rems.every(v => v !== null);
    const gearBtns = factors.map((q, idx) => {
      const r = rems[idx];
      return `<button class="bit-switch ${r !== null ? 'emerald' : ''}" data-ph-idx="${idx}">
        <span class="bit-val">mod ${q}</span>
        <span class="bit-wt">${r !== null ? `≡ ${r}` : 'CRACK'}</span>
      </button>`;
    }).join('');
    dock.innerHTML = `
      <div class="bit-row" style="grid-template-columns:repeat(4,1fr);">${gearBtns}</div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnPhAll">⚡ CRACK ALL 4 GEARS</button>
          <button class="btn-primary-sm" id="btnPhStitch">${breached ? 'NEXT: HASTAD RSA ▸' : allLocked ? 'STITCH VIA CRT ▸' : 'LOCK GEARS FIRST'}</button>
        </div>
        <button class="btn-ghost-sm" id="btnPhPy">PYTHON 3 ▸</button>
      </div>
    `;
    const solveGear = idx => {
      const q = factors[idx];
      const exp = (p - 1) / q;
      const gq = modPow(g, exp, p);
      const hq = modPow(h, exp, p);
      for (let r = 0; r < q; r++) {
        if (modPow(gq, r, p) === hq) {
          appState.pohlig.rems[idx] = r;
          audio.playClick(480 + idx * 90, 0.12);
          logTerminal(`> Subgroup mod ${q}: (${g}^${exp})^${r} ≡ ${hq} (mod ${p}) -> x ≡ ${r} (mod ${q})`);
          break;
        }
      }
    };
    dock.querySelectorAll('[data-ph-idx]').forEach(btn => {
      btn.addEventListener('click', () => { solveGear(Number(btn.dataset.phIdx)); renderAll(); });
    });
    $('btnPhAll').addEventListener('click', () => {
      factors.forEach((_, idx) => solveGear(idx));
      renderAll();
    });
    $('btnPhStitch').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'hastad'); return; }
      if (!appState.pohlig.rems.every(v => v !== null)) { audio.playSpark(2); logTerminal('> Crack all 4 subgroup gears (mod 2, 3, 5, 7) first!'); return; }
      const x = crtCombine(appState.pohlig.rems, factors);
      appState.pohlig.stitchedX = x;
      if (modPow(g, x, p) === h) {
        markBreached('pohlig', { queries: 4, ops: 17, lines: 13 });
        logTerminal([`> CRT Stitch: (${appState.pohlig.rems.join(', ')}) mod (2,3,5,7) -> x = ${x}!`, `> Verified: 2^${x} mod 211 = ${h} [POHLIG-HELLMAN BREACHED]`]);
      }
      renderAll();
    });
    $('btnPhPy').addEventListener('click', () => { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); });
  } else if (id === 'hastad') {
    const { moduli, ciphers, M } = c.data;
    const comb = appState.hastad.combinedC;
    const done = Boolean(appState.hastad.rootM) || breached;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">3× RSA MODULI (e=3)</div><div class="speck-v">${moduli.join(' · ')}</div></div>
        <div class="speck-cell"><div class="speck-k">CIPHERS (c₁, c₂, c₃)</div><div class="speck-v">${ciphers.join(' · ')}</div></div>
        <div class="speck-cell"><div class="speck-k">CRT COMBINED M³</div><div class="speck-v">${comb || done ? (comb || crtCombine(ciphers, moduli)).toLocaleString() : 'SEPARATED'}</div></div>
        <div class="speck-cell ${done ? 'breached' : 'key-cell'}"><div class="speck-k">DISPATCH M = ∛C</div><div class="speck-v">${done ? `${M} ✓` : 'LOCKED'}</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnHsCrt">1. COMBINE VIA CRT</button>
          <button class="btn-amber-sm" id="btnHsRoot">2. TAKE CUBE ROOT ∛C</button>
        </div>
        <button class="btn-primary-sm" id="btnHsNext">${done ? 'NEXT: CHES CPA ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnHsCrt').addEventListener('click', () => {
      appState.hastad.combinedC = crtCombine(ciphers, moduli);
      audio.playClick(600, 0.14);
      logTerminal(`> CRT combined 3 ciphertexts -> exact integer M³ = ${appState.hastad.combinedC.toLocaleString()} (< N₁N₂N₃, zero wrap!)`);
      renderAll();
    });
    $('btnHsRoot').addEventListener('click', () => {
      const C = appState.hastad.combinedC || crtCombine(ciphers, moduli);
      appState.hastad.combinedC = C;
      const root = icbrt(C);
      appState.hastad.rootM = root;
      if (root === M) {
        markBreached('hastad', { queries: 3, ops: 6, lines: 4 });
        logTerminal([`> Integer cube root: ∛${C.toLocaleString()} = ${root}!`, `> [3× TEXTBOOK RSA VAULTS CRACKED WITHOUT FACTORING]`]);
      }
      renderAll();
    });
    $('btnHsNext').addEventListener('click', () => {
      if (done) switchContract(nextId || 'cpa');
      else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); }
    });
  } else if (id === 'timing') {
    const { hexChars, measureTimeUs, secretHex } = c.data;
    const found = breached ? secretHex : appState.timing.found;
    const peakCh = appState.timing.peakIdx >= 0 ? hexChars[appState.timing.peakIdx] : '—';
    const peakUs = appState.timing.peakIdx >= 0 ? appState.timing.lastTimings[appState.timing.peakIdx].toFixed(1) : '—';
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">CURRENT POS</div><div class="speck-v">${Math.min(4, found.length)} / 4</div></div>
        <div class="speck-cell"><div class="speck-k">LAST SPIKE</div><div class="speck-v">${peakCh} (${peakUs} µs)</div></div>
        <div class="speck-cell"><div class="speck-k">TIMING PROBES</div><div class="speck-v">${appState.timing.probes}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">MAC TOKEN</div><div class="speck-v">${found.padEnd(4, '·')}</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnTmScan">⚡ SCAN NEXT HEX DIGIT (3× AVG)</button>
          <button class="btn-ghost-sm" id="btnTmReset">RESET</button>
        </div>
        <button class="btn-primary-sm" id="btnTmNext">${breached ? 'NEXT: INTEGRAL 0 ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnTmScan').addEventListener('click', () => {
      if (appState.timing.found.length >= 4) return;
      const pos = appState.timing.found.length;
      const timings = [];
      let bestIdx = 0;
      for (let i = 0; i < 16; i++) {
        const probe = appState.timing.found + hexChars[i] + '0'.repeat(3 - pos);
        const avg = (measureTimeUs(probe) + measureTimeUs(probe) + measureTimeUs(probe)) / 3;
        appState.timing.probes += 3;
        timings.push(avg);
        if (avg > timings[bestIdx]) bestIdx = i;
      }
      const ch = hexChars[bestIdx];
      appState.timing.lastTimings = timings;
      appState.timing.peakIdx = bestIdx;
      appState.timing.found += ch;
      audio.playClick(520 + appState.timing.found.length * 95, 0.14);
      logTerminal(`> Pos ${pos}: hex '${ch}' spiked at ${timings[bestIdx].toFixed(1)} µs (vs ~${(timings[(bestIdx + 1) % 16]).toFixed(1)} µs baseline) -> prefix "${appState.timing.found}"`);
      if (appState.timing.found === secretHex) {
        markBreached('timing', { queries: appState.timing.probes, ops: appState.timing.probes, lines: 14 });
        logTerminal([`> Full 4-hex MAC token "${secretHex}" extracted via latency spikes!`, `> [EARLY-EXIT TIMING ORACLE BREACHED]`]);
      }
      renderAll();
    });
    $('btnTmReset').addEventListener('click', () => {
      appState.timing = { found: '', lastTimings: new Array(16).fill(42), peakIdx: -1, probes: 0 };
      appState.solved.timing = false;
      audio.playClick(240, 0.08);
      renderAll();
    });
    $('btnTmNext').addEventListener('click', () => {
      if (breached) switchContract(nextId || 'integral');
      else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); }
    });
  } else if (id === 'lwe') {
    const { q, samples, secretS } = c.data;
    const solved = appState.lwe.solved || breached;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">MODULUS &amp; NOISE</div><div class="speck-v">q=97 · e∈{-1,0,1}</div></div>
        <div class="speck-cell"><div class="speck-k">PUBLIC SAMPLES</div><div class="speck-v">12 EQUATIONS</div></div>
        <div class="speck-cell"><div class="speck-k">MAX RESIDUAL</div><div class="speck-v">${solved ? '1 (LOCKED ✓)' : 'SCATTERED'}</div></div>
        <div class="speck-cell ${solved ? 'breached' : 'key-cell'}"><div class="speck-k">SECRET s = (s₀,s₁)</div><div class="speck-v">${solved ? `(${secretS[0]}, ${secretS[1]}) ✓` : 'LOCKED'}</div></div>
      </div>
      <div class="probe-actions">
        <button class="btn-amber-sm" id="btnLweSolve">⚡ TEST 9 ERROR HYPOTHESES (2×2 INV)</button>
        <button class="btn-primary-sm" id="btnLweNext">${solved ? 'NEXT: WALSH 79500 ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnLweSolve').addEventListener('click', () => {
      const [a00, a01, b0] = samples[0];
      const [a10, a11, b1] = samples[1];
      const det = (((a00 * a11 - a01 * a10) % q) + q) % q;
      const detInv = modInv(det, q);
      let tries = 0;
      for (const e0 of [-1, 0, 1]) {
        for (const e1 of [-1, 0, 1]) {
          tries++;
          const r0 = b0 - e0, r1 = b1 - e1;
          const s0 = ((((a11 * r0 - a01 * r1) * detInv) % q) + q) % q;
          const s1 = ((((-a10 * r0 + a00 * r1) * detInv) % q) + q) % q;
          const sc = scoreLweCandidate(samples, s0, s1, q);
          if (sc.maxErr <= 1) {
            appState.lwe = { solved: true, recS: [s0, s1], residuals: sc.residuals, tries };
            markBreached('lwe', { queries: 12, ops: tries * 14, lines: 18 });
            logTerminal([`> Tested ${tries}/9 error pairs (e₀=${e0}, e₁=${e1}): 2×2 inverse mod 97 -> s = (${s0}, ${s1})`, `> All 12 residuals bounded within [-1, +1] -> [POST-QUANTUM TOY-LWE BREACHED]`]);
            break;
          }
        }
        if (appState.lwe.solved) break;
      }
      renderAll();
    });
    $('btnLweNext').addEventListener('click', () => {
      if (solved) switchContract(nextId || 'hnp');
      else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); }
    });
  } else if (id === 'hnp') {
    const { n, B, privKeyD, basis, sigs } = c.data;
    const ok = appState.hnp.reduced || breached;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">BIASED SIGS</div><div class="speck-v">4 (0 &lt; k_i &lt; ${B})</div></div>
        <div class="speck-cell"><div class="speck-k">LATTICE DIM</div><div class="speck-v">6×6 KANNAN HNP</div></div>
        <div class="speck-cell"><div class="speck-k">LLL DELTA</div><div class="speck-v">δ = 0.99</div></div>
        <div class="speck-cell ${ok ? 'breached' : 'key-cell'}"><div class="speck-k">ECDSA KEY d</div><div class="speck-v">${ok ? `${privKeyD} ✓` : 'SHEARED'}</div></div>
      </div>
      <div class="probe-actions">
        <button class="btn-amber-sm" id="btnHnpLll">⚡ RUN REAL 6×6 LLL REDUCTION</button>
        <button class="btn-primary-sm" id="btnHnpNext">${ok ? 'NEXT: SAT TRAIL ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnHnpLll').addEventListener('click', () => {
      const red = lllReduce(basis, 0.99);
      let recD = null;
      for (const row of red) {
        if (Math.abs(Math.abs(row[5]) - B) < 1e-4) {
          const sign = row[5] > 0 ? 1 : -1;
          const cand = ((Math.round((sign * row[4] * n) / B) % n) + n) % n;
          if (sigs.every(sg => (((sg.u + sg.t * cand) % n) + n) % n < B)) { recD = cand; break; }
        }
      }
      if (recD === privKeyD) {
        appState.hnp = { reduced: true, recD };
        markBreached('hnp', { queries: 4, ops: 64, lines: 15 });
        logTerminal([`> Real 6×6 LLL collapsed Kannan HNP basis in <3ms!`, `> Extracted ECDSA master private key d = ${recD} (all 4 nonces < 64 verified)!`, `> [BIASED-NONCE HNP BREACHED]`]);
      }
      renderAll();
    });
    $('btnHnpNext').addEventListener('click', () => {
      if (ok) switchContract(nextId || 'sattrail');
      else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); }
    });
  } else if (id === 'ecc') {
    const { p, a, probes, secretD } = c.data;
    const rems = breached ? probes.map(pr => pr.trueMod) : appState.ecc.rems;
    const allLocked = rems.every(v => v !== null);
    const btns = probes.map((pr, idx) => `
      <button class="bit-switch ${rems[idx] !== null ? 'emerald' : ''}" data-ecc-idx="${idx}">
        <span class="bit-val">ord=${pr.ord} (b'=${pr.bPrime})</span>
        <span class="bit-wt">${rems[idx] !== null ? `d ≡ ${rems[idx]}` : 'PROBE'}</span>
      </button>
    `).join('');
    dock.innerHTML = `
      <div class="bit-row" style="grid-template-columns:repeat(3,1fr);">${btns}</div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnEccAll">⚡ PROBE ALL 3 INVALID CURVES</button>
          <button class="btn-primary-sm" id="btnEccStitch">${breached ? 'NEXT: CHES CPA ▸' : allLocked ? 'STITCH d VIA CRT ▸' : 'PROBE CURVES FIRST'}</button>
        </div>
        <button class="btn-ghost-sm" id="btnEccPy">PYTHON 3 ▸</button>
      </div>
    `;
    const solveCurve = idx => {
      const pr = probes[idx];
      for (let r = 0; r < pr.ord; r++) {
        const Q = ecMul(r, pr.P, a, p);
        if (Q && pr.Q && Q[0] === pr.Q[0] && Q[1] === pr.Q[1]) {
          appState.ecc.rems[idx] = r;
          audio.playClick(500 + idx * 100, 0.12);
          logTerminal(`> Invalid curve y²=x³+2x+${pr.bPrime} (mod 101, ord=${pr.ord}): ${r}·P == Q -> d ≡ ${r} (mod ${pr.ord})`);
          break;
        }
      }
    };
    dock.querySelectorAll('[data-ecc-idx]').forEach(btn => btn.addEventListener('click', () => { solveCurve(Number(btn.dataset.eccIdx)); renderAll(); }));
    $('btnEccAll').addEventListener('click', () => { probes.forEach((_, i) => solveCurve(i)); renderAll(); });
    $('btnEccStitch').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'cpa'); return; }
      if (!appState.ecc.rems.every(v => v !== null)) { audio.playSpark(2); logTerminal('> Probe all 3 invalid curves (orders 3, 5, 7) first!'); return; }
      const d = crtCombine(appState.ecc.rems, probes.map(pr => pr.ord));
      appState.ecc.stitchedD = d;
      if (d === secretD) {
        markBreached('ecc', { queries: 3, ops: 15, lines: 16 });
        logTerminal([`> CRT Stitch: (${appState.ecc.rems.join(', ')}) mod (3,5,7) -> ECDH secret scalar d = ${d}!`, `> [INVALID-CURVE ECC CONFINEMENT BREACHED]`]);
      }
      renderAll();
    });
    $('btnEccPy').addEventListener('click', () => { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); });
  } else if (id === 'sattrail') {
    const { trails, bestBit, bestDx0, bestWeight } = c.data;
    const sc = appState.sattrail.scanned || breached;
    const sel = appState.sattrail.selectedBit;
    const tr = trails[sel];
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">SELECTED INPUT</div><div class="speck-v">b${sel} (${hex4(tr.dx0)})</div></div>
        <div class="speck-cell"><div class="speck-k">3R WEIGHT (w₁+w₂+w₃)</div><div class="speck-v">${sc ? `${tr.rounds[1].w}+${tr.rounds[2].w}+${tr.rounds[3].w} = ${tr.totalWeight}` : 'UNSCANNED'}</div></div>
        <div class="speck-cell"><div class="speck-k">OPTIMAL DIFFERENCE</div><div class="speck-v">${sc ? `${hex4(bestDx0)} (w=${bestWeight})` : 'SEARCH 16 BITS'}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">TRAIL STATUS</div><div class="speck-v">${breached ? '0x0040 LOCKED ✓' : 'PENDING'}</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnSatSweep">⚡ SWEEP ALL 16 SINGLE-BIT TRAILS</button>
          <button class="btn-primary-sm" id="btnSatLock">${breached ? 'NEXT: WALSH 79500 ▸' : 'LOCK OPTIMAL Δ₀ = 0x0040'}</button>
        </div>
        <button class="btn-ghost-sm" id="btnSatPy">PYTHON 3 ▸</button>
      </div>
    `;
    $('btnSatSweep').addEventListener('click', () => {
      appState.sattrail.scanned = true;
      appState.sattrail.selectedBit = bestBit;
      audio.playClick(720, 0.16);
      logTerminal([`> Swept all 16 single-bit inputs across 3-round Speck32/64 Lipmaa-Moriai xdp+:`, `> Unique global minimum at bit 6 (0x0040): w₁=0 (ROR7→0x8000 MSB!), w₂=1, w₃=2 -> total weight = 3!`]);
      renderAll();
    });
    $('btnSatLock').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'walsh'); return; }
      if (!appState.sattrail.scanned) { audio.playSpark(2); logTerminal('> Run the 16-bit automated trail sweep first!'); return; }
      markBreached('sattrail', { queries: 16, ops: 120, lines: 21 });
      logTerminal([`> Optimal 3-round Speck32/64 trail Δ₀ = (0x0040, 0x0000) verified (weight 3, Pr = 2⁻³)!`, `> [AUTOMATED SAT TRAIL SEARCH BREACHED]`]);
      renderAll();
    });
    $('btnSatPy').addEventListener('click', () => { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); });
  } else if (id === 'lean') {
    const names = ['1. PAIR-FOLD', '2. TWIN-KEY MSB', '3. FWHT CONV'];
    const p = breached ? [true, true, true] : appState.lean.proven;
    const btns = names.map((nm, idx) => `
      <button class="bit-switch ${p[idx] ? 'emerald' : ''}" data-lean-idx="${idx}">
        <span class="bit-val">${nm}</span>
        <span class="bit-wt">${p[idx] ? 'Q.E.D. ✓' : 'VERIFY'}</span>
      </button>
    `).join('');
    dock.innerHTML = `
      <div class="bit-row" style="grid-template-columns:repeat(3,1fr);">${btns}</div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnLeanAll">⚡ AUDIT ALL 3 PAPER 2 THEOREMS</button>
          <button class="btn-primary-sm" id="btnLeanSeal">${breached ? 'OPEN OPS MAP ◈' : 'SEAL Q.E.D. CERTIFICATE'}</button>
        </div>
        <button class="btn-ghost-sm" id="btnLeanPy">PYTHON 3 ▸</button>
      </div>
    `;
    const checkLemma = idx => {
      const res = verifyPaper2Theorems();
      const ok = idx === 0 ? res.thm1 : idx === 1 ? res.thm2 : res.thm3;
      if (ok) {
        appState.lean.proven[idx] = true;
        audio.playClick(540 + idx * 110, 0.14);
        logTerminal(`> [LEAN 4 KERNEL] Lemma ${idx + 1} (${names[idx]}) exhaustively verified — 0 counterexamples -> Q.E.D.!`);
      }
    };
    dock.querySelectorAll('[data-lean-idx]').forEach(btn => btn.addEventListener('click', () => { checkLemma(Number(btn.dataset.leanIdx)); renderAll(); }));
    $('btnLeanAll').addEventListener('click', () => { [0, 1, 2].forEach(checkLemma); renderAll(); });
    $('btnLeanSeal').addEventListener('click', () => {
      if (breached) { opsModal.open(appState, DAILY_CONTRACT); return; }
      if (!appState.lean.proven.every(Boolean)) { audio.playSpark(2); logTerminal('> Verify all 3 Paper 2 theorems first!'); return; }
      markBreached('lean', { queries: 3, ops: 8192, lines: 22 });
      logTerminal([`> ALL 3 CORE PAPER 2 THEOREMS PROVEN Q.E.D. (ZERO COUNTEREXAMPLES)!`, `> [NULLSPACE SOVEREIGN CERTIFICATE SEALED]`]);
      renderAll();
    });
    $('btnLeanPy').addEventListener('click', () => { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); });
  }
}

function renderPatchbay() {
  const host = $('patchbayCanvas');
  const id = appState.contractId;
  const mode = getEffectiveMode(id);
  const breached = Boolean(appState.solved[id]);
  const c = getContract(id);

  let nodes = [];
  if (mode === 'xor') {
    const crib = c.data.cribChar || 'N';
    nodes = [
      { title: 'INTERCEPT_BEACON', meta: `${c.data.cipher.length} bytes (${hex2(c.data.cipher[0])} ${hex2(c.data.cipher[1] || 0)}...)`, state: 'active' },
      { title: `CRIB_LOCK ("${crib}")`, meta: `${hex2(c.data.cipher[0])} ^ ${hex2(crib.charCodeAt(0))} -> ${hex2(c.data.secretKey)}`, state: appState.xor.cribUsed || breached ? 'locked' : '' },
      { title: `XOR_MASK(${hex2(appState.xor.mask)})`, meta: `bin: ${bin8(appState.xor.mask)}`, state: breached ? 'locked' : 'active' },
      { title: 'ASCII_DECODER', meta: breached ? `${c.data.plaintext} ✓` : 'Awaiting clear signal', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'stream') {
    nodes = [
      { title: 'TWIN_HELIX_DEMUX', meta: appState.stream.isSplit ? 'EVEN & ODD split ✓' : 'Split alternating bytes', state: appState.stream.isSplit ? 'locked' : 'active' },
      { title: `EVEN_MASK (${hex2(appState.stream.k0)})`, meta: 'C[0] ^ "M" = 0x5A', state: appState.stream.k0 === c.data.k0 ? 'locked' : '' },
      { title: `ODD_MASK (${hex2(appState.stream.k1)})`, meta: 'C[1] ^ "E" = 0x3C', state: appState.stream.k1 === c.data.k1 ? 'locked' : '' },
      { title: 'STREAM_RECOMBINE', meta: breached ? 'MERIDIAN::VAULT_09 ✓' : 'Awaiting both keys', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'carry') {
    const dx = 1 << appState.carry.probeBit;
    const pr = exactAddDiffProbability8(dx).probability;
    nodes = [
      { title: 'MOD256_CLOCK_ORACLE', meta: '(a + b) mod 256', state: 'active' },
      { title: `BIT_INJECTOR (b${appState.carry.probeBit})`, meta: `Δx = ${hex2(dx)}`, state: pr === 1 ? 'locked' : 'active' },
      { title: 'CARRY_DETECTOR', meta: `Exact Pr = ${(pr * 100).toFixed(1)}%`, state: pr === 1 ? 'locked' : '' },
      { title: 'CALIBRATION_BREACH', meta: breached ? 'MSB 0x80 VERIFIED ✓' : 'Requires Pr = 100%', state: breached ? 'locked' : '' }
    ];
  } else if (mode === 'speck' || mode === 'daily') {
    const { x0, y0, x1, secretKey } = c.data;
    const pre = (ror16(x0, 7) + y0) & 0xffff;
    const st = id === 'daily' ? appState.daily : appState.speck;
    nodes = [
      { title: 'SPECK32_INTERCEPT', meta: `(${hex4(x0)}, ${hex4(y0)}) -> ${hex4(x1)}`, state: 'active' },
      { title: 'ARX_KEYLESS_MIX', meta: st.computedPre || breached ? `pre = ${hex4(pre)}` : 'ROR7(x₀) + y₀ mod 2¹⁶', state: st.computedPre || breached ? 'locked' : 'active' },
      { title: 'XOR_KEY_PEELER', meta: breached ? `k₀ = ${hex4(secretKey)}` : 'pre ^ x₁', state: breached ? 'locked' : '' },
      { title: 'ROUND_VERIFIER', meta: breached ? 'EXACT MATCH ✓' : 'Verify speck32_round', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'trail') {
    const n = appState.trail.pairCount;
    const maxS = n > 0 ? Math.max(...appState.trail.scores) : 0;
    const bestIdx = n > 0 ? appState.trail.scores.indexOf(maxS) : null;
    const bestKey = bestIdx !== null ? (((bestIdx << 9) | c.data.lowMask) & 0xffff) : null;
    nodes = [
      { title: 'CHOSEN_DIFF_GEN', meta: `Δ₀ = (0x0040, 0) · N=${n}`, state: n > 0 ? 'locked' : 'active' },
      { title: 'PARTIAL_INV_R2', meta: '32 towers: R⁻¹(C, k₁*)', state: n > 0 ? 'active' : '' },
      { title: 'SCORE_ACCUMULATOR', meta: bestKey ? `Peak ${hex4(bestKey)} (${maxS}/${n})` : 'Count Δx₁ == 0x8000', state: n >= 32 ? 'locked' : '' },
      { title: 'KEY_SKYLINE_LOCK', meta: breached ? `k₁ = ${hex4(c.data.secretK1)} ✓` : 'Isolate 100% spire', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'bayes') {
    const tagged = appState.bayes.tags.filter(t => t !== null).length;
    nodes = [
      { title: 'HALF_TRANSPARENT_PEEL', meta: 'Δy₃ = ROR2(y₄^x₄) diff', state: 'active' },
      { title: 'BIT_POLARIZATION', meta: '16-bit empirical means', state: 'active' },
      { title: 'BAYES_LLR_SUM', meta: '∑ log₂(P_real / 0.5)', state: tagged > 0 ? 'locked' : '' },
      { title: 'CHANNEL_CLASSIFIER', meta: breached ? '6/6 LOCKED ✓' : `${tagged}/6 tagged`, state: breached ? 'locked' : '' }
    ];
  } else if (id === 'walsh') {
    const st = appState.walsh.stage;
    nodes = [
      { title: 'HISTOGRAM_SLICE_H', meta: '1,400 noisy counts (16×16)', state: 'active' },
      { title: 'FORWARD_FWHT_SPEC', meta: 'FWHT(H) ⊙ FWHT(T)', state: st >= 1 ? 'locked' : 'active' },
      { title: 'INVERSE_FWHT_CONV', meta: st >= 2 ? 'Bit-exact S[0..255] ✓' : 'O(N log N) convolution', state: st >= 2 ? 'locked' : '' },
      { title: 'SEED_79500_LOCK', meta: breached ? 'KEY 0xB3 BREACHED ✓' : 'Awaiting apex spire', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'linear') {
    const a = appState.linear.selA, b = appState.linear.selB, bias = c.data.lat[a][b];
    nodes = [
      { title: 'PASSIVE_PLAINTEXTS', meta: '128 known pairs (x, y)', state: 'active' },
      { title: 'LAT_MASK_SCAN', meta: `(0x${a.toString(16).toUpperCase()}, 0x${b.toString(16).toUpperCase()}) -> ${bias >= 0 ? '+' : ''}${bias}/16`, state: Math.abs(bias) >= 6 ? 'locked' : 'active' },
      { title: 'MATSUI_ALG_1', meta: 'Count ⟨α,x⟩ ⊕ ⟨β,y⟩', state: breached ? 'locked' : '' },
      { title: 'KEY_PARITY_LOCK', meta: breached ? 'PARITY VERIFIED ✓' : 'Requires |bias| = 6', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'cpa') {
    nodes = [
      { title: 'OSCILLOSCOPE_DUMP', meta: '48 voltage traces', state: 'active' },
      { title: 'HAMMING_WEIGHT_MODEL', meta: 'HW(SBox(pt ^ k*))', state: appState.cpa.scanned ? 'locked' : 'active' },
      { title: 'PEARSON_CORRELATOR', meta: appState.cpa.peakKey !== null ? `r = ${appState.cpa.corrs[appState.cpa.peakKey].toFixed(3)}` : 'Scan 64 candidates', state: appState.cpa.scanned ? 'locked' : '' },
      { title: 'ENCLAVE_KEY_LOCK', meta: breached ? 'KEY 0x2B EXTRACTED ✓' : 'Awaiting sonar peak', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'lattice') {
    const ang = latticeAngleDeg(appState.lattice.b1, appState.lattice.b2);
    nodes = [
      { title: 'SHEARED_PUBLIC_BASIS', meta: 'b₁=(89,55), b₂=(144,89)', state: 'active' },
      { title: 'GRAM_SCHMIDT_PROJ', meta: 'μ = round(⟨b₁,b₂⟩ / ‖b₁‖²)', state: appState.lattice.steps > 0 ? 'locked' : 'active' },
      { title: 'SIZE_REDUCE_SWAP', meta: `Angle: ${ang.toFixed(1)}°`, state: ang > 85 ? 'locked' : '' },
      { title: 'SHORTEST_VECTOR_SVP', meta: breached ? '‖b₁‖ = 1.0 (90.0°) ✓' : 'Collapse shear to 90°', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'bsgs') {
    nodes = [
      { title: 'BABY_STEP_TABLE', meta: `m=${appState.bsgs.strideM} cyan hops (5ʲ mod 97)`, state: 'locked' },
      { title: 'INV_STRIDE_FACTOR', meta: '5^(p-1-m) mod 97', state: 'active' },
      { title: 'GIANT_STEP_ORBIT', meta: `Step i = ${appState.bsgs.giantStep}`, state: breached ? 'locked' : 'active' },
      { title: 'ORBIT_COLLISION', meta: breached ? 'x = 61 LOCKED ✓' : 'Awaiting intersection', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'bellcore') {
    nodes = [
      { title: 'CAPTURE_VALID_SIG', meta: `s = ${c.data.sigValid}`, state: 'locked' },
      { title: 'INJECT_MOD_Q_GLITCH', meta: `s' = ${c.data.sigFault} (corrupted q)`, state: 'active' },
      { title: 'EUCLIDEAN_GCD_CLEAVE', meta: 'p = gcd(|s - s\'|, N)', state: breached ? 'locked' : 'active' },
      { title: 'FACTOR_MODULUS_N', meta: breached ? '3557 × 3571 ✓' : 'Cleave RSA modulus', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'audit') {
    nodes = [
      { title: 'PARSE_RIVAL_CLAIM', meta: 'Claimed: Pr(Δx₂=0x8100)=1.0', state: 'active' },
      { title: 'LIVE_SPECK_SAMPLER', meta: '2,048 real 2-round pairs', state: appState.audit.ranAudit || breached ? 'locked' : 'active' },
      { title: 'CARRY_DISCREPANCY', meta: appState.audit.ranAudit || breached ? 'Measured: 51.4% (≠100%!)' : 'Measure bit-8 carry runs', state: appState.audit.ranAudit || breached ? 'locked' : '' },
      { title: 'PUBLISH_CORRECTION', meta: breached ? 'FLAW FALSIFIED ✓' : 'Submit audited bound', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'ecb') {
    nodes = [
      { title: 'INTERCEPT_16_BLOCKS', meta: '4×4 ECB encrypted badge', state: 'active' },
      { title: 'DUPLICATE_CLUSTER', meta: appState.ecb.clustered || breached ? 'Only 2 unique blocks!' : 'Group identical ciphertexts', state: appState.ecb.clustered || breached ? 'locked' : 'active' },
      { title: 'SILHOUETTE_RENDER', meta: appState.ecb.clustered || breached ? 'Diagonal "7" exposed' : 'Map minority block -> "#"', state: appState.ecb.clustered || breached ? 'locked' : '' },
      { title: 'BADGE_DIGIT_LOCK', meta: breached ? 'DIGIT "7" BREACHED ✓' : 'Verify hidden digit', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'cbc') {
    const cr = breached ? 4 : appState.cbc.crackedBytes;
    nodes = [
      { title: 'INTERCEPT_IV_C1', meta: '4-byte Speck32 CBC block', state: 'active' },
      { title: 'MUTATE_IV_RIGHT_TO_LEFT', meta: `Cracked ${cr}/4 bytes (pos 3→0)`, state: cr > 0 ? 'locked' : 'active' },
      { title: 'PKCS7_ORACLE_QUERY', meta: `Queries: ${appState.cbc.queries}`, state: cr >= 3 ? 'locked' : '' },
      { title: 'PLAINTEXT_PEEL', meta: breached ? 'TOKEN "KEY" DECRYPTED ✓' : 'P[j] = I[j] ⊕ IV[j]', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'fermat') {
    const cl = appState.fermat.cleaved || breached;
    nodes = [
      { title: 'LOAD_MODULUS_N', meta: 'N = 1,002,038,881', state: 'active' },
      { title: 'START_CEIL_SQRT_N', meta: 'a = ⌈√N⌉ = 31,655', state: cl ? 'locked' : 'active' },
      { title: 'TEST_PERFECT_SQUARE', meta: cl ? 'b² = 144 = 12² ✓' : 'Check b² = a² − N', state: cl ? 'locked' : '' },
      { title: 'CLEAVE_P_AND_Q', meta: cl ? '31,643 × 31,667 ✓' : 'p = a−b, q = a+b', state: cl ? 'locked' : '' }
    ];
  } else if (mode === 'ecdsa') {
    const sk = appState.ecdsa.solvedK || breached;
    const sd = appState.ecdsa.solvedD || breached;
    nodes = [
      { title: 'DETECT_SHARED_R', meta: `r = ${c.data.r} identical in 2 sigs!`, state: 'locked' },
      { title: 'SUBTRACT_SIG_EQS', meta: '(s₁ − s₂)·k ≡ z₁ − z₂ (mod n)', state: sk ? 'locked' : 'active' },
      { title: 'ISOLATE_NONCE_K', meta: sk ? `k = ${c.data.reusedK} ✓` : 'Multiply by (s₁ − s₂)⁻¹', state: sk ? 'locked' : '' },
      { title: 'EXTRACT_PRIVATE_D', meta: sd ? `d = ${c.data.privKeyD} EXTRACTED ✓` : 'd = (s₁·k − z₁)·r⁻¹', state: sd ? 'locked' : '' }
    ];
  } else if (id === 'integral') {
    const sw = appState.integral.swept || breached;
    nodes = [
      { title: 'BUILD_ALL_SET_0_15', meta: 'Saturate all 16 4-bit inputs', state: 'active' },
      { title: 'EVALUATE_4_CHIPS', meta: '64 black-box evaluations', state: sw ? 'locked' : 'active' },
      { title: 'ACCUMULATE_XOR_SUM', meta: sw ? 'A:0x0 B:0xA C:0x0 D:0xE' : 'Compute ⨁ F(x)', state: sw ? 'locked' : '' },
      { title: 'FLAG_ZERO_SUM_CORES', meta: breached ? 'CHIP-A & CHIP-C EXPOSED ✓' : 'Flag balanced 0x0 chips', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'pohlig') {
    const locked = (breached ? 4 : appState.pohlig.rems.filter(v => v !== null).length);
    nodes = [
      { title: 'FACTOR_SMOOTH_ORDER', meta: 'p - 1 = 210 = 2·3·5·7', state: 'locked' },
      { title: 'PROJECT_SUB_ORBITS', meta: `${locked}/4 tiny gears solved`, state: locked === 4 ? 'locked' : 'active' },
      { title: 'CHINESE_REMAINDER', meta: 'Stitch (1,2,3,5) mod (2,3,5,7)', state: breached ? 'locked' : locked === 4 ? 'active' : '' },
      { title: 'VERIFY_DH_SECRET', meta: breached ? 'x = 173 LOCKED ✓' : '2^x ≡ h (mod 211)', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'hastad') {
    const comb = Boolean(appState.hastad.combinedC) || breached;
    nodes = [
      { title: 'INTERCEPT_3_RSA', meta: 'e=3 · N₁=1927, N₂=3127, N₃=5893', state: 'locked' },
      { title: 'CRT_LIFT_CUBE', meta: comb ? 'C = 2,389,979,753 ✓' : 'Recombine M³ mod N₁N₂N₃', state: comb ? 'locked' : 'active' },
      { title: 'EXACT_CUBE_ROOT', meta: breached ? '∛C = 1,337 ✓' : 'icbrt(C) (zero mod wrap!)', state: breached ? 'locked' : '' },
      { title: 'BROADCAST_BREACH', meta: breached ? 'M = 1,337 DECRYPTED ✓' : 'Zero factoring needed', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'timing') {
    const n = breached ? 4 : appState.timing.found.length;
    nodes = [
      { title: 'EARLY_EXIT_PROBE', meta: '+22 µs per matching char', state: 'active' },
      { title: 'JITTER_AVERAGER', meta: '3× samples cancel ±2.4 µs', state: n > 0 ? 'locked' : 'active' },
      { title: 'PREFIX_EXTENDER', meta: `Locked ${n}/4 hex nibbles`, state: n === 4 ? 'locked' : '' },
      { title: 'MAC_TOKEN_THEFT', meta: breached ? 'TOKEN "A7F3" STOLEN ✓' : '64 probes vs 65,536', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'lwe') {
    const ok = appState.lwe.solved || breached;
    nodes = [
      { title: 'COLLECT_LWE_SAMPLES', meta: '12 rows: b ≡ a·s + e (mod 97)', state: 'active' },
      { title: 'ENUM_ERROR_HYPOTHESIS', meta: '9 pairs (e₀, e₁) ∈ {-1,0,1}²', state: ok ? 'locked' : 'active' },
      { title: 'INVERT_2X2_MOD_97', meta: 's* = A⁻¹(b − e*) mod 97', state: ok ? 'locked' : '' },
      { title: 'HYPERPLANE_RESIDUAL', meta: ok ? 's = (19, 43) · |e|≤1 ✓' : 'Verify all 12 residuals', state: ok ? 'locked' : '' }
    ];
  } else if (id === 'hnp') {
    const ok = appState.hnp.reduced || breached;
    nodes = [
      { title: 'CAPTURE_4_BIASED_SIGS', meta: '0 < k_i < 64 (top 8 bits leaked)', state: 'locked' },
      { title: 'BUILD_6X6_KANNAN_BASIS', meta: 'Center by B/2 = 32', state: 'active' },
      { title: 'RUN_LLL_REDUCTION', meta: 'δ = 0.99 Gram-Schmidt + swap', state: ok ? 'locked' : 'active' },
      { title: 'READ_SHORT_VECTOR_D', meta: ok ? 'd = 6,137 EXTRACTED ✓' : 'Isolate |v₅| == 64', state: ok ? 'locked' : '' }
    ];
  } else if (id === 'ecc') {
    const locked = breached ? 3 : appState.ecc.rems.filter(v => v !== null).length;
    nodes = [
      { title: 'BYPASS_CURVE_CHECK', meta: 'Short-Weierstrass ignores b=3', state: 'locked' },
      { title: 'CRAFT_3_WEAK_CURVES', meta: 'Orders 3, 5, 7 over 𝔽_101', state: locked > 0 ? 'locked' : 'active' },
      { title: 'SOLVE_TINY_DLOGS', meta: `${locked}/3 invalid curves cracked`, state: locked === 3 ? 'locked' : '' },
      { title: 'CRT_STITCH_SCALAR', meta: breached ? 'd = 79 EXTRACTED ✓' : 'Combine mod (3, 5, 7)', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'sattrail') {
    const sc = appState.sattrail.scanned || breached;
    nodes = [
      { title: 'ENUM_16_SINGLE_BITS', meta: 'Δx₀ = 1 << b (b = 0..15)', state: 'active' },
      { title: 'LIPMAA_MORIAI_XDP', meta: 'Exact 3-round bit weights', state: sc ? 'locked' : 'active' },
      { title: 'ISOLATE_MSB_ROR7', meta: sc ? 'b6 -> ROR7(0x0040)=0x8000!' : 'Find weight-0 Round 1', state: sc ? 'locked' : '' },
      { title: 'LOCK_OPTIMAL_TRAIL', meta: breached ? 'Δ₀ = 0x0040 (w=3) ✓' : 'Confirm global minimum', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'lean') {
    const cnt = breached ? 3 : appState.lean.proven.filter(Boolean).length;
    nodes = [
      { title: 'LEMMA_1_PAIR_FOLD', meta: '(x⊕k)⊕(y⊕k) = x⊕y', state: breached || appState.lean.proven[0] ? 'locked' : 'active' },
      { title: 'LEMMA_2_TWIN_KEY_MSB', meta: '((a⊕128)+b) = (a+b)⊕128', state: breached || appState.lean.proven[1] ? 'locked' : 'active' },
      { title: 'LEMMA_3_FWHT_CONV', meta: 'FWHT(H⊛T) = FWHT(H)⊙FWHT(T)', state: breached || appState.lean.proven[2] ? 'locked' : '' },
      { title: 'SEAL_LEAN_4_QED', meta: breached ? '3/3 Q.E.D. VERIFIED ✓' : `${cnt}/3 lemmas audited`, state: breached ? 'locked' : '' }
    ];
  }

  host.innerHTML = `<div class="pb-flow">${nodes.map((n, idx) => `
    <div class="pb-node ${n.state}" data-node-idx="${idx}">
      <span class="pb-node-title">${idx + 1}. ${n.title}</span>
      <span class="pb-node-meta">${n.meta}</span>
    </div>
    ${idx < nodes.length - 1 ? `<div class="pb-wire-svg"><svg viewBox="0 0 24 22" width="24" height="20">
      <line x1="12" y1="0" x2="12" y2="20" stroke="${n.state === 'locked' ? '#10B981' : '#00F0FF'}" stroke-width="1.5" stroke-dasharray="3 2" class="wire-dash"/>
      <circle cx="12" cy="10" r="2.6" fill="${n.state === 'locked' ? '#10B981' : '#FFB020'}" class="wire-pulse"/>
    </svg></div>` : ''}
  `).join('')}</div>`;

  host.querySelectorAll('.pb-node').forEach(el => {
    el.addEventListener('click', () => {
      audio.playClick(540, 0.08);
      const idx = Number(el.dataset.nodeIdx);
      if (id === 'xor' && idx === 1) $('btnXorCrib')?.click();
      else if (id === 'stream' && idx === 0) $('btnStreamSplit')?.click();
      else if (id === 'stream' && idx === 1) $('btnStreamK0')?.click();
      else if (id === 'stream' && idx === 2) $('btnStreamK1')?.click();
      else if (id === 'carry' && idx === 1) selectCarryBit((appState.carry.probeBit + 1) % 8);
      else if ((id === 'speck' || id === 'daily') && idx === 1) $('btnSpeckPre')?.click();
      else if ((id === 'speck' || id === 'daily') && idx === 2) $('btnSpeckPeel')?.click();
      else if (id === 'trail' && idx <= 2) fireTrailBatch(16);
      else if (id === 'trail' && idx === 3) $('btnTrailLock')?.click();
      else if (id === 'bayes' && idx >= 2) $('btnAutoBayes')?.click();
      else if (id === 'walsh' && idx === 1) advanceWalshStage(1);
      else if (id === 'walsh' && idx === 2) advanceWalshStage(2);
      else if (id === 'walsh' && idx === 3) $('btnWalshLock')?.click();
      else if (id === 'linear' && idx === 1) $('btnLinScan')?.click();
      else if (id === 'linear' && idx >= 2) $('btnLinLock')?.click();
      else if (id === 'cpa' && idx <= 2) $('btnCpaScan')?.click();
      else if (id === 'cpa' && idx === 3) $('btnCpaLock')?.click();
      else if (id === 'lattice' && idx >= 1) $('btnLatStep')?.click();
      else if (id === 'bsgs' && idx >= 2) $('btnBsgsStep')?.click();
      else if (id === 'bellcore' && idx >= 2) $('btnBellCleave')?.click();
      else if (id === 'audit' && idx <= 2) $('btnRunAudit')?.click();
      else if (id === 'audit' && idx === 3) $('btnAuditSubmit')?.click();
      else if (id === 'ecb' && idx <= 2) $('btnEcbCluster')?.click();
      else if (id === 'cbc' && idx >= 1) $('btnCbcStep')?.click();
      else if (id === 'fermat' && idx >= 1) $('btnFermatRun')?.click();
      else if (id === 'ecdsa' && idx <= 2) $('btnEcdsaK')?.click();
      else if (id === 'ecdsa' && idx === 3) $('btnEcdsaD')?.click();
      else if (id === 'integral' && idx <= 2) $('btnIntSweep')?.click();
      else if (id === 'integral' && idx === 3) $('btnIntFlag')?.click();
      else if (id === 'pohlig' && idx <= 1) $('btnPhAll')?.click();
      else if (id === 'pohlig' && idx >= 2) $('btnPhStitch')?.click();
      else if (id === 'hastad' && idx <= 1) $('btnHsCrt')?.click();
      else if (id === 'hastad' && idx >= 2) $('btnHsRoot')?.click();
      else if (id === 'timing' && idx >= 1) $('btnTmScan')?.click();
      else if (id === 'lwe' && idx >= 1) $('btnLweSolve')?.click();
      else if (id === 'hnp' && idx >= 1) $('btnHnpLll')?.click();
      else if (id === 'ecc' && idx <= 2) $('btnEccAll')?.click();
      else if (id === 'ecc' && idx === 3) $('btnEccStitch')?.click();
      else if (id === 'sattrail' && idx <= 2) $('btnSatSweep')?.click();
      else if (id === 'sattrail' && idx === 3) $('btnSatLock')?.click();
      else if (id === 'lean' && idx <= 2) $('btnLeanAll')?.click();
      else if (id === 'lean' && idx === 3) $('btnLeanSeal')?.click();
    });
  });
}

function renderHistograms() {
  const id = appState.contractId;
  const c = getContract(id);
  const score = appState.lastScores[id];
  const breached = Boolean(appState.solved[id]);

  $('histRank').textContent = breached
    ? score && score.ops <= c.benchmarks.ops.ideal * 3 ? 'TOP 5% // OPTIMAL' : 'CLEARED // VERIFIED'
    : 'AWAITING BREACH';

  const specs = [
    { ...c.benchmarks.queries, val: score ? score.queries : '—', yourIdx: score ? (score.queries <= c.benchmarks.queries.ideal ? 0 : 3) : -1 },
    { ...c.benchmarks.ops, val: score ? score.ops : '—', yourIdx: score ? (score.ops <= c.benchmarks.ops.ideal * 2 ? 0 : 4) : -1 },
    { ...c.benchmarks.lines, val: score ? score.lines : '—', yourIdx: score ? (score.lines <= c.benchmarks.lines.ideal + 2 ? 1 : 4) : -1 }
  ];

  $('histogramGrid').innerHTML = specs.map(s => `
    <div class="hist-card">
      <div class="hist-card-head"><span>${s.label}</span><span class="hist-val">${s.val}</span></div>
      <div class="hist-bars">${s.bars.map((h, i) => `<div class="hist-bar ${i === s.yourIdx ? 'yours' : ''}" style="height:${h}%"></div>`).join('')}</div>
    </div>
  `).join('');
}

function syncLayoutModes() {
  const isCompact = appState.pocketPreview || window.innerWidth <= 960;
  const paperPane = document.querySelector('.panel-paper');
  const probeDock = $('probeDock');
  const workbenchPane = document.querySelector('.panel-workbench');
  const patchView = $('patchbayView');
  const pyView = $('pythonView');

  appEl.classList.toggle('cinema-mode', appState.cinemaMode && !isCompact);
  $('btnCinema').classList.toggle('active-cinema', appState.cinemaMode);

  if (!isCompact) {
    paperPane.classList.toggle('hidden', appState.cinemaMode);
    workbenchPane.classList.toggle('hidden', appState.cinemaMode);
    probeDock.classList.remove('hidden');
    if (!appState.cinemaMode) {
      patchView.classList.toggle('hidden', appState.workbenchMode !== 'patchbay');
      pyView.classList.toggle('hidden', appState.workbenchMode !== 'python');
    }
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

  document.querySelectorAll('.mnav-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.mtab === appState.mobileTab));
}

function renderAll() {
  const id = appState.contractId;
  const c = getContract(id);
  $('sessionTelemetry').textContent = `${c.code} // ${c.district} · BROKER: ${c.broker}`;
  $('curOpCode').textContent = c.code;
  $('curOpName').textContent = c.name;
  $('btnCurrentOp').classList.toggle('solved', Boolean(appState.solved[id]));
  $('btnDaily').classList.toggle('active', id === 'daily');
  $('btnDaily').classList.toggle('solved', Boolean(appState.solved.daily));

  $('viewportTitle').textContent = `3D VAULT // ${c.name}`;
  $('hudAct').textContent = c.act;
  $('hudObjective').textContent = c.objective;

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
  syncLayoutModes();

  requestAnimationFrame(() => scene3d.resize());
}

// ============================================================================
// REAL PYTHON 3 EXECUTION
// ============================================================================
function executePython() {
  const id = appState.contractId;
  const mode = getEffectiveMode(id);
  const code = $('pythonEditor').value;
  appState.pythonBuffers[id] = code;
  const c = getContract(id);
  let oracleQueries = 0;
  let submittedCorrect = false;
  let submittedValue = null;

  let env = {};
  if (mode === 'xor') {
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
  } else if (id === 'stream') {
    env = {
      cipher: [...c.data.cipher],
      oracle: {
        submit: (k0, k1) => {
          oracleQueries += 2;
          appState.stream.isSplit = true;
          appState.stream.k0 = k0 & 0xff;
          appState.stream.k1 = k1 & 0xff;
          submittedValue = `${hex2(k0)}, ${hex2(k1)}`;
          if (appState.stream.k0 === c.data.k0 && appState.stream.k1 === c.data.k1) submittedCorrect = true;
        }
      }
    };
  } else if (id === 'carry') {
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
          if (submittedValue === c.data.secretDelta) { appState.carry.probeBit = 7; submittedCorrect = true; }
        }
      }
    };
  } else if (mode === 'speck' || mode === 'daily') {
    const localSt = id === 'daily' ? appState.daily : appState.speck;
    env = {
      x0: c.data.x0, y0: c.data.y0, x1: c.data.x1, y1: c.data.y1,
      oracle: {
        submit: k0 => {
          oracleQueries++;
          submittedValue = k0 & 0xffff;
          localSt.computedPre = true;
          if (submittedValue === c.data.secretKey) { localSt.recoveredKey = submittedValue; submittedCorrect = true; }
        }
      }
    };
  } else if (id === 'trail') {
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
          appState.trail.selectedIdx = (submittedValue >>> 9) & 0x1f;
          if (submittedValue === c.data.secretK1) submittedCorrect = true;
        }
      }
    };
  } else if (id === 'bayes') {
    const preds = new Array(c.data.channels.length).fill(null);
    env = {
      bit_probs: [...SPECK4_BIT_PROBS],
      oracle: {
        channel_count: c.data.channels.length,
        get_channel_pairs: chId => { oracleQueries++; return c.data.channels[chId].pairs; },
        classify: (chId, isReal) => {
          preds[chId] = Boolean(isReal);
          appState.bayes.tags[chId] = isReal ? 'real' : 'decoy';
          if (preds.every((p, idx) => p !== null && p === c.data.channels[idx].isReal)) {
            submittedCorrect = true;
            submittedValue = '6/6 CHANNELS';
          }
        }
      }
    };
  } else if (id === 'walsh') {
    env = {
      H: [...c.data.H],
      T: [...c.data.T],
      oracle: {
        submit: k => {
          oracleQueries = 1400;
          submittedValue = k & 0xff;
          appState.walsh.stage = 2;
          appState.walsh.scores = walshXorConvolve(c.data.H, c.data.T);
          appState.walsh.peakKey = submittedValue;
          scene3d.triggerWalshSweep();
          if (submittedValue === c.data.secretKey) submittedCorrect = true;
        }
      }
    };
  } else if (id === 'linear') {
    env = {
      sbox: [...c.data.sbox],
      samples: c.data.samples.map(p => [...p]),
      oracle: {
        submit: (a, b, kp) => {
          oracleQueries = 128;
          appState.linear.selA = a & 0xf;
          appState.linear.selB = b & 0xf;
          const bias = c.data.lat[a & 0xf][b & 0xf];
          const trueKp = parity4(a & c.data.kIn) ^ parity4(b & c.data.kOut);
          submittedValue = `(${hex2(a)}, ${hex2(b)}, parity=${kp})`;
          if (Math.abs(bias) >= 6 && kp === trueKp) submittedCorrect = true;
        }
      }
    };
  } else if (id === 'cpa') {
    env = {
      plaintexts: [...c.data.plaintexts],
      traces: [...c.data.traces],
      sbox: [...c.data.sbox],
      oracle: {
        submit: k => {
          oracleQueries = 48;
          submittedValue = k & 0x3f;
          appState.cpa.corrs = scoreCPACandidates(c.data.plaintexts, c.data.traces);
          appState.cpa.scanned = true;
          appState.cpa.peakKey = submittedValue;
          if (submittedValue === c.data.secretKey) submittedCorrect = true;
        }
      }
    };
  } else if (id === 'lattice') {
    env = {
      b1: [...c.data.initialB1],
      b2: [...c.data.initialB2],
      oracle: {
        submit: (v1, v2) => {
          oracleQueries = 6;
          appState.lattice.b1 = [...v1];
          appState.lattice.b2 = [...v2];
          submittedValue = `b1=${JSON.stringify(v1)}, b2=${JSON.stringify(v2)}`;
          const det = Math.abs(v1[0] * v2[1] - v1[1] * v2[0]);
          const n1 = Math.hypot(v1[0], v1[1]);
          if (det === 1 && n1 <= 1.01) submittedCorrect = true;
        }
      }
    };
  } else if (id === 'bsgs') {
    env = {
      p: c.data.p, g: c.data.g, h: c.data.h,
      oracle: {
        submit: x => {
          oracleQueries = 10;
          submittedValue = x;
          appState.bsgs.strideM = 10;
          appState.bsgs.giantStep = 6;
          if (modPow(c.data.g, x, c.data.p) === c.data.h) submittedCorrect = true;
        }
      }
    };
  } else if (id === 'bellcore') {
    env = {
      N: c.data.N, e: c.data.e, msg: c.data.msg, sig_valid: c.data.sigValid, sig_fault: c.data.sigFault,
      oracle: {
        submit: (pVal, qVal) => {
          oracleQueries = 1;
          submittedValue = `${pVal} x ${qVal}`;
          if (pVal > 1 && qVal > 1 && pVal * qVal === c.data.N) {
            appState.bellcore.cleaved = true;
            submittedCorrect = true;
          }
        }
      }
    };
  } else if (id === 'audit') {
    env = {
      oracle: {
        submit_audit: (claimId, prob) => {
          oracleQueries = 512;
          submittedValue = `claim #${claimId}, Pr=${prob.toFixed(3)}`;
          appState.audit.ranAudit = true;
          if (claimId === 2 && prob > 0.4 && prob < 0.62) submittedCorrect = true;
        }
      }
    };
  } else if (id === 'ecb') {
    env = {
      blocks: [...c.data.blocks],
      oracle: {
        submit: digit => {
          oracleQueries = 16;
          submittedValue = digit;
          appState.ecb.clustered = true;
          if (digit === c.data.secretDigit) submittedCorrect = true;
        }
      }
    };
  } else if (id === 'cbc') {
    env = {
      iv: [...c.data.iv],
      oracle: {
        check_padding: testIv => {
          oracleQueries++;
          return c.data.checkPadding(testIv);
        },
        submit: text => {
          submittedValue = String(text);
          if (submittedValue === c.data.plainText) {
            appState.cbc.crackedBytes = 4;
            appState.cbc.plainChars = ['K', 'E', 'Y', '·1'];
            appState.cbc.queries = oracleQueries;
            submittedCorrect = true;
          }
        }
      }
    };
  } else if (id === 'fermat') {
    env = {
      N: c.data.N,
      oracle: {
        submit: (pVal, qVal) => {
          oracleQueries = 1;
          submittedValue = `${pVal} x ${qVal}`;
          if (pVal > 1 && qVal > 1 && pVal * qVal === c.data.N) {
            appState.fermat.cleaved = true;
            submittedCorrect = true;
          }
        }
      }
    };
  } else if (mode === 'ecdsa') {
    env = {
      n: c.data.n, r: c.data.r, z1: c.data.z1, s1: c.data.s1, z2: c.data.z2, s2: c.data.s2,
      oracle: {
        submit: (kVal, dVal) => {
          oracleQueries = 2;
          submittedValue = `k=${kVal}, d=${dVal}`;
          if (kVal === c.data.reusedK) appState.ecdsa.solvedK = true;
          if (kVal === c.data.reusedK && dVal === c.data.privKeyD) {
            appState.ecdsa = { solvedK: true, solvedD: true, recK: kVal, recD: dVal };
            submittedCorrect = true;
          }
        }
      }
    };
  } else if (id === 'integral') {
    const flags = new Array(c.data.chips.length).fill(null);
    env = {
      oracle: {
        chip_count: c.data.chips.length,
        eval_chip: (cid, x) => {
          oracleQueries++;
          return c.data.chips[cid].fn(x & 0xf);
        },
        flag: (cid, isBal) => {
          flags[cid] = Boolean(isBal);
          appState.integral.swept = true;
          let xs = 0;
          for (let x = 0; x < 16; x++) xs ^= c.data.chips[cid].fn(x);
          appState.integral.xorSums[cid] = xs;
          appState.integral.flags[cid] = Boolean(isBal);
          if (flags.every((f, idx) => f !== null && f === c.data.chips[idx].balanced)) {
            submittedCorrect = true;
            submittedValue = '4/4 CHIPS AUDITED';
          }
        }
      }
    };
  } else if (id === 'pohlig') {
    env = {
      p: c.data.p, g: c.data.g, h: c.data.h, factors: [...c.data.factors],
      oracle: {
        submit: xVal => {
          oracleQueries = 4;
          submittedValue = xVal;
          if (modPow(c.data.g, xVal, c.data.p) === c.data.h) {
            appState.pohlig = { rems: [...c.data.subRemainders], stitchedX: xVal };
            submittedCorrect = true;
          }
        }
      }
    };
  } else if (id === 'hastad') {
    env = {
      moduli: [...c.data.moduli], ciphers: [...c.data.ciphers],
      oracle: {
        submit: mVal => {
          oracleQueries = 3;
          submittedValue = mVal;
          if (mVal === c.data.M) {
            appState.hastad = { combinedC: crtCombine(c.data.ciphers, c.data.moduli), rootM: mVal };
            submittedCorrect = true;
          }
        }
      }
    };
  } else if (id === 'timing') {
    env = {
      hex_chars: c.data.hexChars,
      oracle: {
        measure_us: guess => {
          oracleQueries++;
          return c.data.measureTimeUs(guess);
        },
        submit: tok => {
          submittedValue = String(tok).toUpperCase();
          if (submittedValue === c.data.secretHex) {
            appState.timing.found = submittedValue;
            appState.timing.probes = oracleQueries;
            appState.timing.peakIdx = c.data.hexChars.indexOf(submittedValue[3]);
            appState.timing.lastTimings = Array.from(c.data.hexChars).map(ch =>
              c.data.measureTimeUs(submittedValue.slice(0, 3) + ch)
            );
            submittedCorrect = true;
          }
        }
      }
    };
  } else if (id === 'lwe') {
    env = {
      q: c.data.q,
      samples: c.data.samples.map(r => [...r]),
      oracle: {
        submit: (s0, s1) => {
          oracleQueries = 12;
          submittedValue = `(${s0}, ${s1})`;
          const sc = scoreLweCandidate(c.data.samples, s0, s1, c.data.q);
          if (sc.maxErr <= 1 && s0 === c.data.secretS[0] && s1 === c.data.secretS[1]) {
            appState.lwe = { solved: true, recS: [s0, s1], residuals: sc.residuals, tries: 9 };
            submittedCorrect = true;
          }
        }
      }
    };
  } else if (id === 'hnp') {
    env = {
      n: c.data.n, B: c.data.B, basis: c.data.basis.map(r => [...r]), sigs: c.data.sigs.map(s => ({ ...s })),
      oracle: {
        submit: dVal => {
          oracleQueries = 4;
          submittedValue = dVal;
          if (dVal === c.data.privKeyD) {
            appState.hnp = { reduced: true, recD: dVal };
            submittedCorrect = true;
          }
        }
      }
    };
  } else if (id === 'ecc') {
    env = {
      p: c.data.p, a: c.data.a, probes: c.data.probes.map(pr => ({ ord: pr.ord, P: [...pr.P], Q: pr.Q ? [...pr.Q] : null })),
      oracle: {
        submit: dVal => {
          oracleQueries = 3;
          submittedValue = dVal;
          if (dVal === c.data.secretD) {
            appState.ecc = { rems: c.data.probes.map(pr => pr.trueMod), stitchedD: dVal };
            submittedCorrect = true;
          }
        }
      }
    };
  } else if (id === 'sattrail') {
    env = {
      oracle: {
        submit: (dx0, w) => {
          oracleQueries = 16;
          submittedValue = `${hex4(dx0)} (w=${w})`;
          appState.sattrail.scanned = true;
          appState.sattrail.selectedBit = c.data.bestBit;
          if ((dx0 & 0xffff) === c.data.bestDx0 && w === c.data.bestWeight) submittedCorrect = true;
        }
      }
    };
  } else if (id === 'lean') {
    env = {
      oracle: {
        submit_qed: (t1, t2, t3) => {
          oracleQueries = 3;
          submittedValue = `[${t1}, ${t2}, ${t3}]`;
          appState.lean.proven = [Boolean(t1), Boolean(t2), Boolean(t3)];
          if (t1 && t2 && t3) submittedCorrect = true;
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
    markBreached(id, { queries: Math.max(1, oracleQueries), ops: res.ops, lines: res.lines }, true);
    const stars = getOpStars(id, appState.solved, appState.mastery);
    out.push(`> [VERIFIED] ${c.code} BREACHED via Python 3 (${res.ops} ops, ${res.lines} lines) · MASTERY: ${renderStarsText(stars)}`);
  } else {
    audio.playSpark(2);
    out.push(`> Script finished (${res.ops} ops). Submitted: ${submittedValue === null ? 'none' : submittedValue} — vault still sealed.`);
  }
  logTerminal(out, true);
  renderAll();
}

function switchContract(id) {
  appState.contractId = id;
  appState.hintLevel = 0;
  appState.challengeMode = false;
  $('breachToast').classList.add('hidden');
  const c = getContract(id);
  scene3d.setMode(c?.baseMode || id);
  $('pythonEditor').value = appState.pythonBuffers[id] || c.starterPython;
  $('pyModeBadge').textContent = 'PYTHON 3 · REFERENCE';
  logTerminal([
    `> DEPLOYED: ${c.code} // ${c.name} (${c.district})`,
    `> BRIEF: ${c.briefing}`,
    `> Interact directly with the 3D hologram, use the dock below, or run PYTHON 3.`
  ], true);
  audio.playClick(440, 0.12);
  renderAll();
}

// ============================================================================
// EVENT WIRING & KEYBOARD SHORTCUTS
// ============================================================================
$('btnOpsMap').addEventListener('click', () => opsModal.open(appState, DAILY_CONTRACT));
$('btnCurrentOp').addEventListener('click', () => opsModal.open(appState, DAILY_CONTRACT));
$('btnPrevOp').addEventListener('click', () => {
  const idx = CONTRACT_ORDER.indexOf(appState.contractId);
  const next = idx <= 0 ? CONTRACT_ORDER.length - 1 : idx - 1;
  switchContract(CONTRACT_ORDER[next]);
});
$('btnNextOp').addEventListener('click', () => {
  const idx = CONTRACT_ORDER.indexOf(appState.contractId);
  const next = idx < 0 || idx >= CONTRACT_ORDER.length - 1 ? 0 : idx + 1;
  switchContract(CONTRACT_ORDER[next]);
});
$('btnDaily').addEventListener('click', () => switchContract('daily'));

$('btnFieldNotes').addEventListener('click', () => { appState.paperMode = 'field'; audio.playClick(480, 0.06); renderPaper(); });
$('btnRigour').addEventListener('click', () => { appState.paperMode = 'rigour'; audio.playClick(620, 0.06); renderPaper(); });
$('btnModePatchbay').addEventListener('click', () => { appState.workbenchMode = 'patchbay'; audio.playClick(460, 0.06); renderAll(); });
$('btnModePython').addEventListener('click', () => { appState.workbenchMode = 'python'; audio.playClick(580, 0.06); renderAll(); });
$('btnBridgePython').addEventListener('click', () => { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; audio.playClick(600, 0.08); renderAll(); });
$('btnDesktopView').addEventListener('click', () => { appState.pocketPreview = false; renderAll(); });
$('btnMobileView').addEventListener('click', () => { appState.pocketPreview = true; appState.cinemaMode = false; renderAll(); });
$('btnCinema').addEventListener('click', () => {
  appState.cinemaMode = !appState.cinemaMode;
  audio.playClick(appState.cinemaMode ? 680 : 420, 0.08);
  renderAll();
});
$('btnCodex').addEventListener('click', () => {
  const topicMap = { xor: 'bits', stream: 'stream', carry: 'carries', ecb: 'modes', speck: 'speck', cbc: 'modes', daily: 'speck', trail: 'multiround', bayes: 'bayes', walsh: 'walsh', linear: 'linear', cpa: 'cpa', lattice: 'lattice', bsgs: 'bsgs', fermat: 'rsa', ecdsa: 'ecdsa', integral: 'integral', pohlig: 'pohlig', hastad: 'hastad', timing: 'timing', lwe: 'lwe', hnp: 'hnp', ecc: 'ecc', sattrail: 'sattrail', lean: 'lean', bellcore: 'bellcore', audit: 'audit' };
  codex.open(topicMap[getEffectiveMode(appState.contractId)] || 'bits', appState.paperMode === 'rigour' ? 'rigour' : 'intuition', appState.solved);
});
$('btnRevealHint').addEventListener('click', () => {
  appState.hintLevel = Math.min(3, appState.hintLevel + 1);
  audio.playClick(500 + appState.hintLevel * 70, 0.08);
  renderHints(getContract(appState.contractId));
});
$('btnCamReset').addEventListener('click', () => {
  scene3d.resetCamera();
  audio.playClick(520, 0.07);
});
$('btnCamOrbit').addEventListener('click', () => {
  const active = scene3d.toggleAutoOrbit();
  $('btnCamOrbit').textContent = active ? '⏸' : '▶';
  audio.playClick(active ? 560 : 360, 0.06);
});
$('btnToastClose').addEventListener('click', () => $('breachToast').classList.add('hidden'));
$('btnToastNext').addEventListener('click', () => {
  $('breachToast').classList.add('hidden');
  const tgt = $('btnToastNext').dataset.nextTarget;
  if (tgt && tgt !== 'ops' && CONTRACTS[tgt]) switchContract(tgt);
  else opsModal.open(appState, DAILY_CONTRACT);
});
$('btnDismissGuide').addEventListener('click', () => {
  appState.guideDismissed = true;
  try { localStorage.setItem('nullspace_guide_done', '1'); } catch {}
  $('firstPlayGuide').classList.add('hidden');
  audio.playClick(500, 0.06);
});

// 4-Bus Audio Mixer Popover
$('btnMix').addEventListener('click', () => {
  $('mixPopover').classList.toggle('hidden');
  audio.playClick(540, 0.06);
});
const wireMixSlider = (id, labelId, key) => {
  $(id).addEventListener('input', e => {
    const v = Number(e.target.value);
    $(labelId).textContent = `${v}%`;
    audio.setMix({ [key]: v / 100 });
  });
};
wireMixSlider('mixDrone', 'mixDroneV', 'drone');
wireMixSlider('mixArp', 'mixArpV', 'arp');
wireMixSlider('mixRain', 'mixRainV', 'rain');
wireMixSlider('mixSfx', 'mixSfxV', 'sfx');
$('btnMixReset').addEventListener('click', () => {
  const def = { mixDrone: 65, mixArp: 70, mixRain: 45, mixSfx: 85 };
  Object.entries(def).forEach(([id, v]) => { $(id).value = v; $(id + 'V').textContent = `${v}%`; });
  audio.setMix({ drone: 0.65, arp: 0.7, rain: 0.45, sfx: 0.85 });
});
$('btnSynth').addEventListener('click', () => {
  const on = audio.toggle();
  $('synthLabel').textContent = on ? 'SYNTH ON' : 'SYNTH';
  $('synthDot').classList.toggle('live', on);
});
$('btnRunPy').addEventListener('click', executePython);
$('btnChallengePy').addEventListener('click', () => {
  const c = getContract(appState.contractId);
  const scaffold = buildChallengeScaffold(c.starterPython);
  appState.challengeMode = true;
  appState.pythonBuffers[appState.contractId] = scaffold;
  $('pythonEditor').value = scaffold;
  $('pyModeBadge').textContent = 'PYTHON 3 · CHALLENGE';
  audio.playClick(640, 0.08);
  logTerminal(`> [CHALLENGE MODE] Core formula blanked out! Write real Python 3 to breach ${c.code}.`);
});
$('btnResetPy').addEventListener('click', () => {
  appState.challengeMode = false;
  appState.pythonBuffers[appState.contractId] = getContract(appState.contractId).starterPython;
  $('pythonEditor').value = appState.pythonBuffers[appState.contractId];
  $('pyModeBadge').textContent = 'PYTHON 3 · REFERENCE';
  audio.playClick(300, 0.07);
});
$('pythonEditor').addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); executePython(); }
});
document.querySelectorAll('.mnav-btn').forEach(btn => {
  btn.addEventListener('click', () => { appState.mobileTab = btn.dataset.mtab; audio.playClick(500, 0.05); renderAll(); });
});
window.addEventListener('keydown', e => {
  if (document.activeElement === $('pythonEditor')) return;
  if (e.key === 'f' || e.key === 'F') { appState.cinemaMode = !appState.cinemaMode; renderAll(); }
  else if (e.key === 'm' || e.key === 'M') $('btnSynth').click();
});
window.addEventListener('resize', () => { syncLayoutModes(); scene3d.resize(); });

const initialForge = decodeForgePayload(window.location.hash);
if (initialForge) {
  FORGED_CONTRACT = buildForgedContract(initialForge);
  appState.pythonBuffers.forged = FORGED_CONTRACT.starterPython;
  switchContract('forged');
} else {
  switchContract('xor');
}
function animate() {
  const energy = audio.getEnergyLevel();
  scene3d.render(energy);
  osc.render(energy);
  requestAnimationFrame(animate);
}
animate();
