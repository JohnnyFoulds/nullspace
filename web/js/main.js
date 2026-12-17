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
  nanoEncrypt,
  mitmAttack,
  bbFindNextS,
  bbNarrow,
  hex2,
  hex4,
  bin8
} from './crypto.js';
import { runPythonExploit } from './pythonRunner.js';
import { CodexController, CODEX_ARTICLES } from './codex.js';
import { OP_HINTS } from './hints.js';
import { runFullPython, isFullPythonLoaded } from './fullPython.js';
import { MusicDeck } from './musicDeck.js';
import { OP_TAXONOMY } from './ontology.js';
import { DuelModal, decodeDuel, buildDuelContract, makeDuelReceipt, duelSecretKey } from './duel.js';
import { OP_PREREQS, ACADEMY_ORDER, isPrimerComplete, clearCheckProgress, loadCheckProgress } from './academy.js';
import { OpsMapModal, getOperativeRank } from './opsModal.js';
import { getOpStars, renderStarsText, getRecommendedNextOp } from './ontology.js';
import { CipherForgeModal, decodeForgePayload, buildForgedContract } from './forge.js';
import { SpeedDrillModal } from './drill.js';
import { initOffline } from './offline.js';

initOffline();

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
  const base = { xor: false, stream: false, carry: false, ecb: false, speck: false, cbc: false, trail: false, mitm: false, linear: false, bsgs: false, fermat: false, wiener: false, ecdsa: false, timing: false, integral: false, bayes: false, pohlig: false, hastad: false, bleich: false, ecc: false, cpa: false, bellcore: false, lattice: false, lwe: false, hnp: false, sattrail: false, walsh: false, audit: false, lean: false, daily: false };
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

function createFreshOpStates() {
  return {
    xor: { mask: 0x00, cribUsed: false, queries: 0 },
    stream: { isSplit: false, k0: 0x00, k1: 0x00, queries: 0 },
    carry: { probeBit: 0, probes: 1 },
    ecb: { clustered: false, guess: null },
    speck: { computedPre: false, recoveredKey: null, diffPulse: false, guessHex: '' },
    cbc: { crackedBytes: 0, inter: [0, 0, 0, 0], plainChars: ['?', '?', '?', '?'], queries: 0, guessText: '' },
    daily: { computedPre: false, recoveredKey: null, guessHex: '' },
    trail: { pairCount: 0, scores: new Array(32).fill(0), selectedIdx: null },
    bayes: { activeCh: 0, tags: [null, null, null, null, null, null] },
    walsh: { stage: 0, scores: null, fProd: null, peakKey: null, guessHex: '' },
    linear: { selA: 1, selB: 1 },
    cpa: { scanned: false, corrs: new Array(64).fill(0), peakKey: null, guessHex: '', n: 16, wrongLocks: 0 },
    lattice: { b1: [...CONTRACTS.lattice.data.initialB1], b2: [...CONTRACTS.lattice.data.initialB2], steps: 0, reduced: false },
    bsgs: { strideM: 10, giantStep: 0, guessX: '' },
    fermat: { a: Math.ceil(Math.sqrt(CONTRACTS.fermat.data.N)), tested: false, cleaved: false, steps: 0, guessP: '' },
    ecdsa: { solvedK: false, solvedD: false, recK: null, recD: null, guessD: '' },
    integral: { swept: false, xorSums: [0, 0, 0, 0], flags: [false, false, false, false] },
    pohlig: { rems: [null, null, null, null], stitchedX: null, guessX: '' },
    hastad: { combinedC: null, rootM: null, guessM: '' },
    timing: { found: '', scannedPos: -1, lastTimings: new Array(16).fill(42), peakIdx: -1, probes: 0 },
    lwe: { scanned: false, cands: [], solved: false, recS: null, residuals: null, tries: 0, e0: 0, e1: 0, wrong: 0 },
    hnp: { scanned: false, rows: [], reduced: false, recD: null, guessD: '', picked: null, wrong: 0 },
    ecc: { rems: [null, null, null], stitchedD: null, guessD: '' },
    sattrail: { scanned: false, selectedBit: 0 },
    lean: { proven: [false, false, false], activeIdx: 0 },
    bellcore: { traced: false, cleaved: false, guessP: '' },
    audit: { ranAudit: false },
    mitm: { stage: 0, candidates: [], shortlist: [], guessK1: '', guessK2: '' },
    wiener: { expanded: false, pickedIdx: null, guessD: '', guessP: '' },
    bleich: { M: null, s: null, rounds: 0, queries: 0, lastStep: '—', guessMsg: '' }
  };
}

function buildInitialPythonBuffers() {
  const bufs = {};
  for (const id of CONTRACT_ORDER) {
    bufs[id] = buildChallengeScaffold(CONTRACTS[id].starterPython);
  }
  bufs.daily = buildChallengeScaffold(DAILY_CONTRACT.starterPython);
  return bufs;
}

function buildChallengeScaffold(starterCode) {
  const lines = starterCode.split('\n');
  const header = lines.filter(l => l.trim().startsWith('#'));
  const submitLine = lines.find(l => l.includes('oracle.submit') || l.includes('oracle.flag') || l.includes('oracle.classify'));
  return [
    ...header,
    '# [CHALLENGE MODE] Write real Python 3 to solve this operation yourself!',
    '# Need guidance? Click HINT in the left pane, or click SOLUTION to inspect a worked example.',
    '',
    '# TODO: Compute the secret / answer using the variables listed above',
    '',
    submitLine ? `# When ready, call: ${submitLine.trim()}` : '# oracle.submit(...)'
  ].join('\n');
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
  hintLevel: 0,
  challengeMode: true,
  ...createFreshOpStates(),
  pythonBuffers: buildInitialPythonBuffers()
};

const $ = id => document.getElementById(id);
const appEl = $('app');
const audio = new CyberAudioEngine();
const osc = new SignalOscilloscope($('oscCanvas'));
const codex = new CodexController(audio);
codex.onClose = () => { renderPaper(); music.setContext(musicContextFor(appState.contractId)); };
codex.onOpen = () => music.setContext('academy');
const music = new MusicDeck(audio);
function musicContextFor(id) {
  if (id === 'forged' && getContract(id)?.isDuel) return 'duel';
  if (['walsh', 'audit', 'lean'].includes(id)) return 'finale';
  const tier = OP_TAXONOMY[id]?.tier ?? 1;
  return tier >= 3 ? 'lattice' : 'hunt';
}
const drillModal = new SpeedDrillModal(audio);
const forgeModal = new CipherForgeModal(audio, customContract => {
  FORGED_CONTRACT = customContract;
  appState.solved.forged = false;
  appState.pythonBuffers.forged = buildChallengeScaffold(customContract.starterPython);
  if (customContract.baseMode === 'xor') appState.xor = { mask: 0x00, cribUsed: false, queries: 0 };
  if (customContract.baseMode === 'speck') appState.speck = { computedPre: false, recoveredKey: null, diffPulse: false, guessHex: '' };
  if (customContract.baseMode === 'ecdsa') appState.ecdsa = { solvedK: false, solvedD: false, recK: null, recD: null, guessD: '' };
  switchContract('forged');
});

let duelStartedAt = 0, duelHintsUsed = 0;
function launchDuel(duel) {
  const dc = buildDuelContract(duel);
  FORGED_CONTRACT = dc;
  appState.solved.forged = false;
  appState.pythonBuffers.forged = buildChallengeScaffold(dc.starterPython);
  if (dc.baseMode === 'xor') appState.xor = { mask: 0x00, cribUsed: false, queries: 0 };
  if (dc.baseMode === 'speck') appState.speck = { computedPre: false, recoveredKey: null, diffPulse: false, guessHex: '' };
  if (dc.baseMode === 'ecdsa') appState.ecdsa = { solvedK: false, solvedD: false, recK: null, recD: null, guessD: '' };
  duelStartedAt = performance.now();
  duelHintsUsed = 0;
  switchContract('forged');
  logTerminal(`> [DUEL] Clock started. Same seed, same cipher as your opponent — break it fast, with as few hints and queries as you can.`);
}
const duelModal = new DuelModal({ audio, onStart: launchDuel });

function resetAllProgress() {
  try {
    localStorage.removeItem('nullspace_solved_v3');
    localStorage.removeItem('nullspace_mastery_v4');
    localStorage.removeItem('nullspace_guide_done');
    localStorage.removeItem('nullspace_drill_best_v1');
  } catch {}
  clearCheckProgress();
  Object.keys(appState.solved).forEach(k => { appState.solved[k] = false; });
  appState.mastery = {};
  appState.lastScores = {};
  appState.guideDismissed = false;
  Object.assign(appState, createFreshOpStates());
  appState.pythonBuffers = buildInitialPythonBuffers();
  if (window.location.hash) window.history.replaceState(null, '', window.location.pathname);
  FORGED_CONTRACT = null;
  switchContract('xor');
  logTerminal([
    '> [SYSTEM WIPE COMPLETE] All 29 operations, stars, and scores reset to 0/29.',
    '> Fresh operative run initialized at OP-01 // GHOST BROADCAST.'
  ], true);
}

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
  () => drillModal.open(),
  () => resetAllProgress()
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
  if (contractId === 'forged' && c?.isDuel && !wasSolved) {
    makeDuelReceipt({
      duel: c.duel, solveMs: performance.now() - duelStartedAt,
      queries: score?.queries ?? 0, ops: score?.ops ?? 0, lines: score?.lines ?? 0,
      usedHints: duelHintsUsed, mode: viaPython ? 'python' : 'manual', recoveredKey: duelSecretKey(c)
    }).then(r => { logTerminal(`> [DUEL RECEIPT] ${r}`); duelModal.openResults(r); });
  }
}

// ============================================================================
// GUIDED PATH — alternates Academy primers with the ops that use them
// ============================================================================
function isGuidedOn() {
  try { return localStorage.getItem('nullspace_guided_v1') !== 'off'; } catch { return true; }
}
function getGuidedNext() {
  const prog = loadCheckProgress();
  for (const op of CONTRACT_ORDER) {
    if (appState.solved[op]) continue;
    for (const pid of OP_PREREQS[op] || []) {
      const art = CODEX_ARTICLES[pid];
      if (art && art.tier === 'ACADEMY' && !isPrimerComplete(pid, prog)) return { type: 'primer', id: pid, forOp: op };
    }
    return { type: 'op', id: op };
  }
  return { type: 'done', id: 'beyond' };
}
function guidedLabel(step) {
  if (step.type === 'primer') return `LESSON · ${CODEX_ARTICLES[step.id].title}`;
  if (step.type === 'op') return `${CONTRACTS[step.id].code} · ${CONTRACTS[step.id].name}`;
  return 'BEYOND NULLSPACE · your research path';
}
function followGuided(step = getGuidedNext()) {
  audio.playClick(620, 0.08);
  if (step.type === 'op') {
    codex.overlay && !codex.overlay.classList.contains('hidden') && codex.close();
    switchContract(step.id);
  } else {
    codex.open(step.id, 'intuition', appState.solved);
  }
}
codex.onContinue = () => followGuided();
codex.getGuidedNext = () => (isGuidedOn() ? { ...getGuidedNext(), label: guidedLabel(getGuidedNext()) } : null);

// Struggle coach: after repeated wrong answers, point at the idea the player is missing.
const failCounts = {};
let coachTimer = null;
function primerForStruggle(opId) {
  const prog = loadCheckProgress();
  const pre = OP_PREREQS[opId] || [];
  return pre.find(pid => CODEX_ARTICLES[pid]?.tier === 'ACADEMY' && !isPrimerComplete(pid, prog)) || pre[pre.length - 1] || null;
}
function showCoach(opId, n) {
  const pid = primerForStruggle(opId);
  let el = document.getElementById('coachToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'coachToast';
    el.className = 'breach-toast coach-toast';
    ($('breachToast')?.parentNode || document.body).appendChild(el);
  }
  const art = pid ? CODEX_ARTICLES[pid] : null;
  el.innerHTML = `
    <div class="bt-left">
      <div class="bt-kicker">${n >= 4 ? 'STILL STUCK? THAT IS HOW LEARNING FEELS' : 'STUCK? TOTALLY NORMAL'}</div>
      <div class="bt-title" style="font-size:12px;">${art ? `The idea behind this op is in <em>${art.title}</em>.` : 'Try the next hint rung.'}</div>
    </div>
    <div class="bt-actions">
      ${art ? '<button class="btn-primary-sm" data-coach="lesson">OPEN LESSON</button>' : ''}
      ${appState.hintLevel < 3 ? `<button class="btn-amber-sm" data-coach="hint">HINT ${appState.hintLevel + 1}/3</button>` : ''}
      <button class="btn-ghost-sm" data-coach="close">✕</button>
    </div>`;
  el.classList.remove('hidden');
  el.querySelector('[data-coach="lesson"]')?.addEventListener('click', () => { el.classList.add('hidden'); codex.open(pid, 'intuition', appState.solved); });
  el.querySelector('[data-coach="hint"]')?.addEventListener('click', () => { el.classList.add('hidden'); $('btnRevealHint').click(); });
  el.querySelector('[data-coach="close"]').addEventListener('click', () => el.classList.add('hidden'));
  if (coachTimer) clearTimeout(coachTimer);
  coachTimer = setTimeout(() => el.classList.add('hidden'), 14000);
}
{
  const rawSpark = audio.playSpark.bind(audio);
  audio.playSpark = (intensity = 1, ...rest) => {
    rawSpark(intensity, ...rest);
    const id = appState.contractId;
    if (intensity >= 3 && id && !appState.solved[id] && CONTRACTS[id]) {
      failCounts[id] = (failCounts[id] || 0) + 1;
      if (failCounts[id] === 2 || failCounts[id] === 4) showCoach(id, failCounts[id]);
    }
  };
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
  const g = isGuidedOn() ? getGuidedNext() : null;
  if (g && g.type === 'primer') {
    $('btnToastNext').textContent = 'NEXT: LESSON ▸';
    $('btnToastNext').title = guidedLabel(g);
    $('btnToastNext').dataset.nextTarget = `primer:${g.id}`;
  } else {
    $('btnToastNext').textContent = nextOp && !appState.solved[recId] ? `NEXT: ${nextOp.code} ▸` : 'OPS MAP ◈';
    $('btnToastNext').title = '';
    $('btnToastNext').dataset.nextTarget = nextOp && !appState.solved[recId] ? recId : 'ops';
  }
  $('breachToast').classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('breachToast').classList.add('hidden'), 8500);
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
  if (appState.xor.mask === c.data.secretKey && !appState.solved[id]) {
    audio.playClick(780, 0.14);
    logTerminal(`> ALL 8 BITS ALIGNED! Mask ${hex2(appState.xor.mask)} decodes "${c.data.plaintext}" — click VERIFY KEY to breach!`);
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
  const ties = appState.trail.scores.filter(s => s === maxS).length;

  scene3d.triggerRainPulse();
  audio.playClick(ties === 1 ? 740 : 480, 0.18);
  osc.setState(getCurrentClarity(), 0.72);

  logTerminal([
    `> Fired ${nextCount} chosen Speck32/64 pairs (Δx₀ = 0x0040) across 32 candidate towers.`,
    `> Highest tower score: ${maxS}/${nextCount}` +
      (ties > 1 ? ` · [${ties} towers tied — fire more pairs to break ties!]` : ` · [UNIQUE PEAK ISOLATED — click the tallest golden tower in 3D or pick its # below!]`)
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
    const ranked = Array.from(S).map((val, k) => ({ k, val })).sort((a, b) => b.val - a.val).slice(0, 4);
    audio.playClick(880, 0.25);
    logTerminal([
      `> [STAGE 2] Executed Inverse FWHT -> bit-exact 256-key XOR-convolution scores!`,
      `> Top 4 spectral spires (spot true apex vs twin-key ridge):`,
      ...ranked.map(r => `  k = ${hex2(r.k)} (row ${((r.k >>> 4) & 0xf).toString(16).toUpperCase()}, col ${(r.k & 0xf).toString(16).toUpperCase()}) -> score ${r.val.toFixed(1)}`),
      `> Inspect the 3D terrain & scores above, then enter the apex hex key below!`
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
  if (mode === 'mitm') return 0.15 + (appState.mitm.stage / 3) * 0.72;
  if (mode === 'wiener') return appState.wiener.expanded ? 0.62 : 0.18;
  if (mode === 'bleich') {
    const M = appState.bleich.M;
    if (!M) return 0.15;
    const w = M[0][1] - M[0][0] + 1;
    return w <= 1 ? 0.94 : Math.max(0.2, 1 - Math.log2(w) / 32);
  }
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
    scene3d.updateBayesVisuals(appState.bayes.activeCh, bitMeans, breached ? llr : null, appState.bayes.tags, breached);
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
  } else if (mode === 'mitm') {
    scene3d.updateMitmVisuals(appState.mitm.stage, appState.mitm.candidates.length, breached);
  } else if (mode === 'wiener') {
    scene3d.updateWienerVisuals(appState.wiener.expanded || breached, appState.wiener.pickedIdx, c.data.hitIdx, breached);
  } else if (mode === 'bleich') {
    const M = appState.bleich.M;
    const w = breached ? 1 : (M ? M[0][1] - M[0][0] + 1 : c.data.B);
    scene3d.updateBleichVisuals(w, c.data.B, appState.bleich.rounds, appState.bleich.queries, breached);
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
  const prereqs = OP_PREREQS[id] || [];
  const checkProg = loadCheckProgress();
  const prereqHtml = prereqs.length ? `<div class="prereq-strip"><span class="prereq-lbl">BEFORE YOU START →</span>${prereqs.map(pid => {
    const art = CODEX_ARTICLES[pid];
    if (!art) return '';
    const done = art.tier === 'ACADEMY' ? isPrimerComplete(pid, checkProg) : codex.isConceptMastered(pid);
    return `<button class="prereq-chip ${done ? 'done' : ''}" data-codex="${pid}" title="${art.summary.replace(/"/g, '&quot;')}">${done ? '✓ ' : ''}${art.title}</button>`;
  }).join('')}</div>` : '';
  let guideHtml = '';
  if (appState.paperMode === 'field' && CONTRACTS[id]) {
    if (isGuidedOn()) {
      const g = getGuidedNext();
      const here = g.type === 'op' && g.id === id;
      guideHtml = `<div class="guided-strip">
        <span class="guided-lbl">GUIDED PATH</span>
        <span class="guided-next">${here ? 'You are on the recommended op — go for it.' : `Next: ${guidedLabel(g)}`}</span>
        ${here ? '' : '<button class="btn-amber-sm" id="btnGuidedGo">GO ▸</button>'}
        <button class="btn-ghost-sm" id="btnGuidedOff" title="Hide the guided path (you can turn it back on in the Ops Map)">HIDE</button>
      </div>`;
    } else {
      guideHtml = '<div class="guided-strip off"><button class="btn-ghost-sm" id="btnGuidedOn">SHOW GUIDED PATH</button></div>';
    }
  }
  $('paperHtml').innerHTML = guideHtml + (appState.paperMode === 'field' ? prereqHtml : '') + (appState.paperMode === 'field' ? c.paperFieldNotes : c.paperRigour);
  $('btnGuidedGo')?.addEventListener('click', () => followGuided());
  $('btnGuidedOff')?.addEventListener('click', () => { try { localStorage.setItem('nullspace_guided_v1', 'off'); } catch {} renderPaper(); });
  $('btnGuidedOn')?.addEventListener('click', () => { try { localStorage.removeItem('nullspace_guided_v1'); } catch {} renderPaper(); });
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
  const ladder = OP_HINTS[appState.contractId];
  const labels = ['1. NUDGE', '2. METHOD', '3. WORKED STEP'];
  const steps = ladder
    ? ladder.map((h, i) => `<strong>${labels[i]}:</strong> ${h}`)
    : [
      `<strong>1. INTUITION:</strong> ${c.objective}`,
      `<strong>2. API &amp; STRATEGY:</strong> <code>${pyHeader.replace(/^#\s*/, '')}</code>`,
      `<strong>3. FULL VERIFIED PATH:</strong> Switch to <strong>PATCHBAY</strong> to trace each step visually, or click <strong>SOLUTION</strong> in the Python 3 tab to inspect and run the exact exploit.`
    ];
  box.innerHTML = steps.slice(0, lvl).map(s => `<div class="hint-step">${s}</div>`).join('')
    + (lvl >= 3 ? `<div class="hint-step mono-dim">Python API: <code>${pyHeader.replace(/^#\s*/, '')}</code></div>` : '');
  box.querySelectorAll('[data-codex]').forEach(link => {
    link.addEventListener('click', () => codex.open(link.dataset.codex, 'intuition', appState.solved));
  });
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
    const targetByte = cribChar.charCodeAt(0);
    const c0 = cipher[0];
    const mask = appState.xor.mask;
    const decoded = cipher.map(b => { const ch = b ^ mask; return ch >= 32 && ch <= 126 ? String.fromCharCode(ch) : '·'; }).join('');
    const ok = mask === secretKey;

    const alignCells = [7, 6, 5, 4, 3, 2, 1, 0].map(bit => {
      const cb = (c0 >>> bit) & 1;
      const tb = (targetByte >>> bit) & 1;
      const mb = (mask >>> bit) & 1;
      const match = (cb ^ mb) === tb;
      return `<div class="xor-align-cell ${match ? 'match' : 'miss'}" title="Bit ${bit}: C0=${cb}, Mask=${mb} -> Out=${cb ^ mb} (want ${tb})">
        <div style="color:var(--muted)">C:${cb}</div>
        <div style="color:var(--amber)">T:${tb}</div>
        <div style="color:${match ? 'var(--emerald)' : 'var(--crimson)'};font-weight:800;">${match ? '✓' : '≠'}</div>
      </div>`;
    }).join('');

    dock.innerHTML = `
      <div class="decoded-strip">
        <span>C[0]=<strong>${hex2(c0)}</strong> ⊕ MASK <strong style="color:var(--cyan)">${hex2(mask)}</strong> → WANT <strong>'${cribChar}' (${hex2(targetByte)})</strong></span>
        <span class="decoded-chars ${ok ? 'breached' : ''}">${decoded}</span>
      </div>
      <div class="xor-align-grid">${alignCells}</div>
      <div class="bit-row">
        ${[7, 6, 5, 4, 3, 2, 1, 0].map(bit => {
          const isOn = ((mask >>> bit) & 1) === 1;
          return `<button class="bit-switch ${ok ? 'emerald' : isOn ? 'on' : ''}" data-xor-bit="${bit}">
            <span class="bit-val">${isOn ? '1' : '0'}</span><span class="bit-wt">+${1 << bit}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="probe-actions">
        <span class="mono-dim">${ok ? 'ALL 8 BITS ALIGNED — MESSAGE DECODED!' : 'Flip every bit where C (top) ≠ T (target) to align all 8 ✓!'}</span>
        <div style="display:flex;gap:6px;">
          <button class="btn-ghost-sm" id="btnXorClear">RESET</button>
          <button class="btn-primary-sm" id="btnXorSubmit">${breached ? (id === 'forged' ? 'OPS MAP ◈' : 'NEXT: OP-02 ▸') : 'VERIFY KEY'}</button>
        </div>
      </div>
    `;
    dock.querySelectorAll('[data-xor-bit]').forEach(btn => btn.addEventListener('click', () => toggleXorBit(Number(btn.dataset.xorBit))));
    $('btnXorClear').addEventListener('click', () => { appState.xor.mask = 0; audio.playClick(240, 0.08); renderAll(); });
    $('btnXorSubmit').addEventListener('click', () => {
      if (breached) { if (id === 'forged') opsModal.open(appState, DAILY_CONTRACT); else switchContract('stream'); return; }
      if (ok) {
        markBreached(id, { queries: Math.max(1, appState.xor.queries), ops: Math.max(1, appState.xor.queries), lines: 3 });
        logTerminal([`> Verified XOR mask ${hex2(mask)} -> "${c.data.plaintext}"!`, `> [LOCK BREACHED]`]);
        renderAll();
      } else {
        audio.playSpark(3);
        logTerminal(`> Mask ${hex2(mask)} gives "${decoded}" — align all 8 bits where C[0] ≠ '${cribChar}'!`);
      }
    });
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
    const hi0 = (curK0 >>> 4) & 0xf, lo0 = curK0 & 0xf;
    const hi1 = (curK1 >>> 4) & 0xf, lo1 = curK1 & 0xf;

    dock.innerHTML = `
      <div class="decoded-strip">
        <span>EVEN C[0]=${hex2(cipher[0])}→'M'(${hex2(77)}) · ODD C[1]=${hex2(cipher[1])}→'E'(${hex2(69)})</span>
        <span class="decoded-chars ${k0Ok && k1Ok ? 'breached' : ''}">${decoded}</span>
      </div>
      <div class="deduce-row">
        <div class="nibble-bar">
          <span style="color:${k0Ok ? 'var(--emerald)' : 'var(--cyan)'}">K0=${hex2(curK0)}</span>
          <span class="nibble-dial"><button data-st="k0hi" data-d="-1">-</button>${hi0.toString(16).toUpperCase()}<button data-st="k0hi" data-d="1">+</button></span>
          <span class="nibble-dial"><button data-st="k0lo" data-d="-1">-</button>${lo0.toString(16).toUpperCase()}<button data-st="k0lo" data-d="1">+</button></span>
        </div>
        <div class="nibble-bar">
          <span style="color:${k1Ok ? 'var(--emerald)' : 'var(--amber)'}">K1=${hex2(curK1)}</span>
          <span class="nibble-dial"><button data-st="k1hi" data-d="-1">-</button>${hi1.toString(16).toUpperCase()}<button data-st="k1hi" data-d="1">+</button></span>
          <span class="nibble-dial"><button data-st="k1lo" data-d="-1">-</button>${lo1.toString(16).toUpperCase()}<button data-st="k1lo" data-d="1">+</button></span>
        </div>
      </div>
      <div class="probe-actions">
        <button class="btn-ghost-sm" id="btnStreamSplit">${appState.stream.isSplit ? 'HELIX SPLIT ✓' : '1. SPLIT 3D HELIX'}</button>
        <button class="btn-primary-sm" id="btnStreamVerify">${breached ? 'NEXT: OP-03 ▸' : 'VERIFY (K0, K1)'}</button>
      </div>
    `;
    $('btnStreamSplit').addEventListener('click', () => {
      appState.stream.isSplit = !appState.stream.isSplit;
      audio.playClick(560, 0.1);
      logTerminal(`> Twin-helix ${appState.stream.isSplit ? 'unwound into EVEN (K0) and ODD (K1) streams' : 're-interleaved'}! Dial K0 and K1 nibbles so EVEN starts with 'M' and ODD starts with 'E'.`);
      renderAll();
    });
    dock.querySelectorAll('[data-st]').forEach(btn => {
      btn.addEventListener('click', () => {
        appState.stream.isSplit = true;
        const d = Number(btn.dataset.d);
        const st = btn.dataset.st;
        if (st === 'k0hi') appState.stream.k0 = ((((appState.stream.k0 >>> 4) + d) & 0xf) << 4) | (appState.stream.k0 & 0xf);
        if (st === 'k0lo') appState.stream.k0 = (appState.stream.k0 & 0xf0) | ((appState.stream.k0 + d) & 0xf);
        if (st === 'k1hi') appState.stream.k1 = ((((appState.stream.k1 >>> 4) + d) & 0xf) << 4) | (appState.stream.k1 & 0xf);
        if (st === 'k1lo') appState.stream.k1 = (appState.stream.k1 & 0xf0) | ((appState.stream.k1 + d) & 0xf);
        appState.stream.queries++;
        audio.playClick(st.startsWith('k0') ? 540 : 640, 0.06);
        renderAll();
      });
    });
    $('btnStreamVerify').addEventListener('click', () => {
      if (breached) { switchContract('carry'); return; }
      if (k0Ok && k1Ok) {
        markBreached('stream', { queries: Math.max(2, appState.stream.queries), ops: Math.max(2, appState.stream.queries), lines: 5 });
        logTerminal([`> Verified both independent streams! K0=${hex2(k0)}, K1=${hex2(k1)} -> "${c.data.plaintext}"`, `> [LOCK BREACHED]`]);
      } else {
        audio.playSpark(3);
        logTerminal(`> Still scrambled ("${decoded}"). Hint: compute 0x17 ^ 0x4D for K0 and 0x79 ^ 0x45 for K1!`);
      }
      renderAll();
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
        <span class="mono-dim">${isSilent ? 'TOP-BIT CARRY DISCARDED — the difference passes with probability 1!' : 'Test bits b0..b7 to find the single bit whose difference ALWAYS survives the addition.'}</span>
        <button class="btn-primary-sm" id="btnCarryFire">${breached ? 'NEXT: ECB GHOST ▸' : 'LOCK SILENT BIT'}</button>
      </div>
    `;
    dock.querySelectorAll('[data-carry-bit]').forEach(btn => btn.addEventListener('click', () => selectCarryBit(Number(btn.dataset.carryBit))));
    $('btnCarryFire').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'ecb'); return; }
      if (appState.carry.probeBit === 7) {
        markBreached('carry', { queries: appState.carry.probes, ops: appState.carry.probes, lines: 8 });
        logTerminal([`> MSB Δx = 0x80 verified (xdp+ = 1.000)`, `> [LOCK BREACHED] Module unlocked: ${c.rewardModule}`]);
        renderAll();
      } else {
        audio.playSpark(3);
        logTerminal(`> Lock rejected Δx = ${hex2(dx)} (Pr = ${(stats.probability * 100).toFixed(1)}% < 100%). Try higher bits!`);
      }
    });
  } else if (mode === 'speck' || mode === 'daily') {
    const { x0, y0, x1, y1, secretKey } = c.data;
    const preKey = (ror16(x0, 7) + y0) & 0xffff;
    const localSt = id === 'daily' ? appState.daily : appState.speck;
    const preShown = localSt.computedPre || breached;

    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">PLAIN (x₀, y₀)</div><div class="speck-v">${hex4(x0)}, ${hex4(y0)}</div></div>
        <div class="speck-cell"><div class="speck-k">KEYLESS pre = ROR₇(x₀)+y₀</div><div class="speck-v">${preShown ? hex4(preKey) : 'COMPUTE FIRST'}</div></div>
        <div class="speck-cell"><div class="speck-k">CIPHER (x₁, y₁)</div><div class="speck-v">${hex4(x1)}, ${hex4(y1)}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">ROUND KEY k₀</div><div class="speck-v">${breached ? hex4(secretKey) : 'SOLVE pre ⊕ x₁'}</div></div>
      </div>
      <div class="deduce-row">
        <span>DEDUCE <code>k₀ = ${preShown ? hex4(preKey) : 'pre'} ⊕ ${hex4(x1)}</code> (4 hex nibbles):</span>
        <div style="display:flex;gap:6px;align-items:center;">
          <input id="inpSpeckKey" class="deduce-input" placeholder="0x...." value="${breached ? hex4(secretKey) : (localSt.guessHex || '')}" />
          <button class="btn-primary-sm" id="btnSpeckVerify">${breached ? (id === 'daily' ? 'COPY RECEIPT' : 'NEXT ▸') : 'VERIFY k₀'}</button>
        </div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnSpeckPre">1. COMPUTE KEYLESS pre</button>
          ${id === 'speck' ? '<button class="btn-ghost-sm" id="btnSpeckDiff">PULSE Δ=0x8000</button>' : ''}
        </div>
        <span class="mono-dim">XOR each hex digit of pre with x₁ (or code in PYTHON 3)</span>
      </div>
    `;
    $('inpSpeckKey').addEventListener('input', e => { localSt.guessHex = e.target.value; });
    $('btnSpeckPre').addEventListener('click', () => {
      localSt.computedPre = true;
      audio.playClick(493.88, 0.16);
      logTerminal([
        `> Keyless mix: pre = (ROR₇(${hex4(x0)}) + ${hex4(y0)}) & 0xFFFF = ${hex4(preKey)}`,
        `> Now XOR each nibble of pre (${hex4(preKey)}) with x₁ (${hex4(x1)}) and enter k₀!`
      ]);
      renderAll();
    });
    $('btnSpeckVerify').addEventListener('click', () => {
      if (breached && id === 'daily') {
        const receipt = `NULLSPACE // DAILY ZERO-DAY ${TODAY_STR} | SEED ${c.data.seedHex} | KEY ${hex4(secretKey)} RECOVERED`;
        navigator.clipboard?.writeText(receipt).catch(() => {});
        logTerminal(`> Copied shareable Breach Receipt: ${receipt}`);
        audio.playClick(880, 0.14);
        return;
      }
      if (breached) { switchContract(nextId || 'cbc'); return; }
      const parsed = parseInt(($('inpSpeckKey').value || '').trim().replace(/^0x/i, ''), 16);
      if (Number.isNaN(parsed)) { audio.playSpark(2); logTerminal('> Enter a valid 4-digit hex key (e.g. 0x1918).'); return; }
      const [vx, vy] = speck32Round(x0, y0, parsed & 0xffff);
      if (vx === x1 && vy === y1) {
        localSt.computedPre = true;
        localSt.recoveredKey = parsed & 0xffff;
        markBreached(id, { queries: 1, ops: 3, lines: id === 'daily' ? 3 : 5 });
        logTerminal([`> speck32_round(${hex4(x0)}, ${hex4(y0)}, ${hex4(parsed)}) = (${hex4(vx)}, ${hex4(vy)}) EXACT MATCH!`, `> [VAULT SHATTERED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> speck32_round(..., ${hex4(parsed)}) gave (${hex4(vx)}, ${hex4(vy)}) ≠ target (${hex4(x1)}, ${hex4(y1)}). Check nibble XOR of ${hex4(preKey)} ⊕ ${hex4(x1)}!`);
      }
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
  } else if (id === 'trail') {
    const { lowMask, secretK1 } = c.data;
    const n = appState.trail.pairCount;
    const sel = appState.trail.selectedIdx;
    const selKey = sel !== null ? (((sel << 9) | lowMask) & 0xffff) : null;
    const selScore = sel !== null && n > 0 ? appState.trail.scores[sel] : 0;

    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">CHOSEN PAIRS</div><div class="speck-v">${n} / 64</div></div>
        <div class="speck-cell"><div class="speck-k">YOUR CHOSEN TOWER</div><div class="speck-v">${sel !== null ? `#${sel} (${hex4(selKey)})` : 'CLICK IN 3D!'}</div></div>
        <div class="speck-cell"><div class="speck-k">TOWER SCORE</div><div class="speck-v">${sel !== null && n > 0 ? `${selScore}/${n} (${Math.round((selScore / n) * 100)}%)` : '—'}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">ROUND-2 KEY k₁</div><div class="speck-v">${breached ? hex4(secretK1) : 'SELECT SPIRE'}</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <button class="btn-amber-sm" id="btnTrail16">1. FIRE +16 PAIRS</button>
          <button class="btn-ghost-sm" id="btnTrail48">SWEEP 48</button>
          <label class="mono-dim" style="display:flex;align-items:center;gap:4px;">TOWER #<input id="inpTrailIdx" type="number" min="0" max="31" value="${sel !== null ? sel : ''}" placeholder="0-31" class="deduce-input" style="width:62px;"/></label>
        </div>
        <button class="btn-primary-sm" id="btnTrailLock">${breached ? 'NEXT: OP-27 MITM ▸' : '2. LOCK TOWER'}</button>
      </div>
    `;
    $('btnTrail16').addEventListener('click', () => fireTrailBatch(16));
    $('btnTrail48').addEventListener('click', () => fireTrailBatch(48));
    $('inpTrailIdx').addEventListener('change', e => {
      const v = Number(e.target.value);
      if (v >= 0 && v <= 31) { appState.trail.selectedIdx = v; renderAll(); }
    });
    $('btnTrailLock').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'mitm'); return; }
      if (n === 0) { audio.playSpark(2); logTerminal('> Fire chosen pairs first so the 32 towers rise on the 3D skyline!'); return; }
      if (selKey === null) { audio.playSpark(2); logTerminal('> Orbit the 3D skyline and CLICK the tallest golden tower (or type its #0..31)!'); return; }
      if (selKey === secretK1) {
        markBreached('trail', { queries: Math.max(16, n), ops: n * 32, lines: 16 });
        logTerminal([`> Peak tower #${sel} (${hex4(selKey)}) verified (${selScore}/${n})!`, `> [2-ROUND SPECK32/64 BREACHED]`]);
        renderAll();
      } else {
        audio.playSpark(4);
        logTerminal(`> Tower #${sel} (${hex4(selKey)}) only scored ${selScore}/${n} — look for the unique 100% golden tower!`);
      }
    });
  } else if (id === 'bayes') {
    const chs = c.data.channels;
    const active = appState.bayes.activeCh;
    const ch = chs[active];
    const { llr, bitMeans } = computeChannelBayesLLR(ch.pairs);
    const taggedCount = appState.bayes.tags.filter(t => t !== null).length;
    const nPairs = ch.pairs.length;
    // The four most telling bits of the peeled difference Δy₃ (probabilities measured on 20,000 real 4-round pairs)
    const telltale = [1, 15, 0, 8].map(b => {
      const ones = Math.round(bitMeans[b] * nPairs);
      const pReal = SPECK4_BIT_PROBS[b];
      return `<tr><td>bit ${b}</td><td>${Math.round(pReal * 100)}%</td><td>50%</td><td style="color:var(--amber);font-weight:800">${ones} / ${nPairs}</td><td>${(pReal * nPairs).toFixed(0)}</td><td>${nPairs / 2}</td></tr>`;
    }).join('');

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
        <span style="font-weight:800;color:${breached ? 'var(--emerald)' : 'var(--cyan)'};">${breached ? `BAYES LLR = ${llr >= 0 ? '+' : ''}${llr.toFixed(1)} bits` : 'COMPARE OBSERVED COUNTS WITH BOTH HYPOTHESES'}</span>
      </div>
      <table class="ac-table" style="margin:4px 0;">
        <tr><th>Δy₃ bit</th><th>Pr[1] if REAL</th><th>Pr[1] if RANDOM</th><th>OBSERVED 1s</th><th>expect REAL</th><th>expect RANDOM</th></tr>
        ${telltale}
      </table>
      <div class="bit-row" style="grid-template-columns:repeat(6,1fr);">${chButtons}</div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnTagReal">TAG CH${active + 1}: REAL SPECK</button>
          <button class="btn-ghost-sm" id="btnTagDecoy">TAG CH${active + 1}: DECOY</button>
        </div>
        <button class="btn-primary-sm" id="btnBayesSubmit">${breached ? 'NEXT: POHLIG CRT ▸' : `VERIFY (${taggedCount}/6)`}</button>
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
      if (!appState.bayes.tags.every(t => t !== null)) {
        audio.playSpark(1);
        logTerminal(`> Inspect and tag all 6 channels first (${appState.bayes.tags.filter(t => t !== null).length}/6 tagged).`);
        return;
      }
      const correct = chs.every((item, idx) => (appState.bayes.tags[idx] === 'real') === item.isReal);
      if (correct) {
        markBreached('bayes', { queries: 6, ops: 6 * 24, lines: 13 });
        logTerminal([`> All 6 channels classified 100% accurately!`, `> [BAYES MIRROR BREACHED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> Classification mismatch! For each channel, are the observed counts closer to the REAL column or to the RANDOM column (about half)? Satellites far from the sphere's equator = strongly biased bits.`);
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
    $('btnBayesSubmit').addEventListener('click', () => {
      if (breached) switchContract(nextId || 'pohlig');
      else verifyBayes();
    });
  } else if (id === 'walsh') {
    const st = appState.walsh.stage;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">PIPELINE STAGE</div><div class="speck-v">${st === 0 ? '0 · RAW H' : st === 1 ? '1 · WALSH' : '2 · INV FWHT'}</div></div>
        <div class="speck-cell"><div class="speck-k">COMPLEXITY</div><div class="speck-v">${st >= 1 ? '6,144 (FWHT)' : '65,536 (NAIVE)'}</div></div>
        <div class="speck-cell"><div class="speck-k">TERRAIN STATUS</div><div class="speck-v">${st === 2 ? 'PEAK ERUPTED!' : 'RUN STAGE 1→2'}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">SEED 79500 KEY</div><div class="speck-v">${breached ? hex2(c.data.secretKey) : 'READ TERRAIN'}</div></div>
      </div>
      <div class="deduce-row">
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnWalsh1">1. FWHT(H)⊙FWHT(T)</button>
          <button class="btn-amber-sm" id="btnWalsh2">2. INV FWHT</button>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <input id="inpWalshKey" class="deduce-input" placeholder="0x.." value="${breached ? hex2(c.data.secretKey) : (appState.walsh.guessHex || '')}" style="width:76px;" />
          <button class="btn-primary-sm" id="btnWalshLock">${breached ? 'NEXT: AUDIT ▸' : 'LOCK APEX'}</button>
        </div>
      </div>
    `;
    $('inpWalshKey').addEventListener('input', e => { appState.walsh.guessHex = e.target.value; });
    $('btnWalsh1').addEventListener('click', () => advanceWalshStage(1));
    $('btnWalsh2').addEventListener('click', () => advanceWalshStage(2));
    $('btnWalshLock').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'audit'); return; }
      if (appState.walsh.stage < 2) { audio.playSpark(2); logTerminal('> Run Stage 1 and Stage 2 first so the 3D Walsh terrain erupts!'); return; }
      const parsed = parseInt(($('inpWalshKey').value || '').trim().replace(/^0x/i, ''), 16);
      if (parsed === c.data.secretKey) {
        markBreached('walsh', { queries: 1400, ops: 512, lines: 12 });
        logTerminal([`> BLACK VAULT // SEED 79500 KEY ${hex2(c.data.secretKey)} LOCKED!`, `> [BLACK VAULT BREACHED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> ${Number.isNaN(parsed) ? 'Enter hex byte' : hex2(parsed)} is not the tallest apex! Check the top-4 readout in the terminal (avoid the twin-key ridge 0x33!).`);
      }
      renderAll();
    });
  } else if (id === 'linear') {
    const a = appState.linear.selA, b = appState.linear.selB;
    const bias = c.data.lat[a][b];
    const isPeak = Math.abs(bias) >= 6;
    let zeroCnt = 0;
    for (const [x, y] of c.data.samples) {
      if ((parity4(a & x) ^ parity4(b & y)) === 0) zeroCnt++;
    }
    dock.innerHTML = `
      <div class="decoded-strip">
        <label style="display:flex;align-items:center;gap:6px;">α=<strong>0x${a.toString(16).toUpperCase()}</strong><input type="range" min="1" max="15" value="${a}" id="rngLinA" style="width:76px;accent-color:var(--cyan)"/></label>
        <label style="display:flex;align-items:center;gap:6px;">β=<strong>0x${b.toString(16).toUpperCase()}</strong><input type="range" min="1" max="15" value="${b}" id="rngLinB" style="width:76px;accent-color:var(--amber)"/></label>
        <span style="color:${isPeak ? 'var(--emerald)' : 'var(--amber)'};font-weight:800;">LAT: ${bias >= 0 ? '+' : ''}${bias}/16 · PARITY=0: ${zeroCnt}/128</span>
      </div>
      <div class="probe-actions">
        <span class="mono-dim">${isPeak ? 'PEAK ±6/16 FOUND! Deduce key parity bit from sample majority:' : 'Sweep α & β on the 3D LAT matrix to locate a tall ±6/16 spike!'}</span>
        <div style="display:flex;gap:6px;">
          <button class="btn-amber-sm" data-lin-kp="0">KEY PARITY = 0</button>
          <button class="btn-amber-sm" data-lin-kp="1">KEY PARITY = 1</button>
          ${breached ? '<button class="btn-primary-sm" id="btnLinNext">NEXT ▸</button>' : ''}
        </div>
      </div>
    `;
    $('rngLinA').addEventListener('input', e => { appState.linear.selA = Number(e.target.value); audio.playClick(340 + appState.linear.selA * 24, 0.06); renderAll(); });
    $('rngLinB').addEventListener('input', e => { appState.linear.selB = Number(e.target.value); audio.playClick(340 + appState.linear.selB * 24, 0.06); renderAll(); });
    dock.querySelectorAll('[data-lin-kp]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!isPeak) { audio.playSpark(2); logTerminal(`> Bias ${bias}/16 is too weak! Sweep α and β until you hit a ±6/16 spire on the 3D matrix.`); return; }
        const guess = Number(btn.dataset.linKp);
        const trueKp = parity4(a & c.data.kIn) ^ parity4(b & c.data.kOut);
        if (guess === trueKp) {
          markBreached('linear', { queries: 128, ops: 256, lines: 20 });
          logTerminal([`> Matsui Alg 1 verified on (α=0x${a.toString(16).toUpperCase()}, β=0x${b.toString(16).toUpperCase()}): key parity = ${trueKp}!`, `> [LINEAR ECHO BREACHED]`]);
        } else {
          audio.playSpark(4);
          logTerminal(`> Wrong key parity! Hint: if bias > 0 and majority of ⟨α,x⟩⊕⟨β,y⟩ == 0, then key parity = 0; if bias < 0, flip it!`);
        }
        renderAll();
      });
    });
    $('btnLinNext')?.addEventListener('click', () => switchContract(nextId || 'bsgs'));
  } else if (id === 'cpa') {
    // Realistic low-SNR bench: the player decides how many traces to capture and when the lead is trustworthy.
    const st = appState.cpa;
    const nTr = Math.min(st.n || 16, c.data.traces.length);
    const scanned = st.scanned || breached;
    const ranked = scanned
      ? st.corrs.map((r, k) => ({ k, r })).sort((a, b) => Math.abs(b.r) - Math.abs(a.r)).slice(0, 5)
      : [];
    const lead = ranked.length > 1 ? Math.abs(ranked[0].r) - Math.abs(ranked[1].r) : 0;
    const noiseFloor = 1 / Math.sqrt(nTr); // ~1σ of |r| for an unrelated guess
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">TRACES CAPTURED</div><div class="speck-v">${nTr} / ${c.data.traces.length}</div></div>
        <div class="speck-cell"><div class="speck-k">NOISE FLOOR ≈ 1/√N</div><div class="speck-v">${noiseFloor.toFixed(3)}</div></div>
        <div class="speck-cell"><div class="speck-k">MODEL</div><div class="speck-v">HW(SBox(pt^k))</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">HARDWARE KEY</div><div class="speck-v">${breached ? hex2(c.data.secretKey) : 'DEDUCE KEY'}</div></div>
      </div>
      ${ranked.length ? `<div class="cand-grid">${ranked.map((t, i) => `<div class="cand-btn" style="cursor:default">#${i + 1} k=${hex2(t.k)} · r=${t.r >= 0 ? '+' : ''}${t.r.toFixed(3)}</div>`).join('')}</div>
      <div class="mono-dim" style="margin:4px 0;">Gap between #1 and #2: ${lead.toFixed(3)} (= ${(lead / noiseFloor).toFixed(1)}× the noise floor). Wrong keys throw "ghost" peaks; with few traces a ghost can win by luck.</div>` : '<div class="mono-dim">The bench is noisy (realistic). Scan, judge whether the leader is trustworthy, capture more traces if not, then lock. A wrong lock alerts the target.</div>'}
      <div class="deduce-row">
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnCpaScan">1. RUN PEARSON SONAR (${nTr} TRACES)</button>
          <button class="btn-ghost-sm" id="btnCpaMore" ${nTr >= c.data.traces.length ? 'disabled' : ''}>+16 TRACES</button>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <input id="inpCpaKey" class="deduce-input" placeholder="0x.." value="${breached ? hex2(c.data.secretKey) : (st.guessHex || '')}" style="width:76px;" />
          <button class="btn-primary-sm" id="btnCpaLock">${breached ? 'NEXT ▸' : '2. LOCK KEY'}</button>
        </div>
      </div>
    `;
    $('inpCpaKey').addEventListener('input', e => { st.guessHex = e.target.value; });
    const scan = () => {
      st.corrs = scoreCPACandidates(c.data.plaintexts.slice(0, nTr), c.data.traces.slice(0, nTr));
      st.scanned = true;
      let bestK = 0;
      for (let k = 1; k < 64; k++) if (Math.abs(st.corrs[k]) > Math.abs(st.corrs[bestK])) bestK = k;
      st.peakKey = bestK;
      audio.playClick(820, 0.2);
      osc.setState(Math.min(0.95, 0.4 + nTr / 300), 0.9);
      logTerminal(`> Correlated ${nTr} traces against all 64 key guesses. Leader ${hex2(bestK)} (|r| = ${Math.abs(st.corrs[bestK]).toFixed(3)}). Is that lead bigger than the noise?`);
      renderAll();
    };
    $('btnCpaScan').addEventListener('click', scan);
    $('btnCpaMore').addEventListener('click', () => {
      st.n = Math.min(c.data.traces.length, nTr + 16);
      st.scanned = false;
      audio.playClick(540, 0.08);
      logTerminal(`> Captured 16 more traces (${st.n} total). Re-run the sonar.`);
      renderAll();
    });
    $('btnCpaLock').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'bellcore'); return; }
      if (!st.scanned) { audio.playSpark(2); logTerminal('> Run the Pearson Sonar first!'); return; }
      const parsed = parseInt(($('inpCpaKey').value || '').trim().replace(/^0x/i, ''), 16);
      if (parsed === c.data.secretKey) {
        markBreached('cpa', { queries: nTr + 16 * (st.wrongLocks || 0), ops: 64 * nTr, lines: 10 });
        logTerminal([`> Smartcard key ${hex2(c.data.secretKey)} verified with ${nTr} traces${st.wrongLocks ? ` after ${st.wrongLocks} false lock(s)` : ''}!`, `> [CHES SIDE-CHANNEL BREACHED]`]);
      } else {
        st.wrongLocks = (st.wrongLocks || 0) + 1;
        audio.playSpark(4);
        logTerminal(`> ${Number.isNaN(parsed) ? 'Enter a hex key' : hex2(parsed)} is a ghost! With ${nTr} traces the noise floor is ≈${noiseFloor.toFixed(2)} — a lead smaller than ~2× that can be luck. Capture more traces and re-scan.`);
      }
      renderAll();
    });
  } else if (id === 'lattice') {
    const { b1, b2, steps } = appState.lattice;
    const ang = latticeAngleDeg(b1, b2);
    const norm1 = Math.hypot(b1[0], b1[1]);
    const isReduced = norm1 <= 1.01 && ang >= 89.5;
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
        <button class="btn-primary-sm" id="btnLatDone">${breached ? 'NEXT: PQC LWE ▸' : 'LOCK 90° BASIS'}</button>
      </div>
    `;
    $('btnLatStep').addEventListener('click', () => {
      const res = gaussReduceStep(appState.lattice.b1, appState.lattice.b2);
      appState.lattice.b1 = res.b1;
      appState.lattice.b2 = res.b2;
      appState.lattice.steps++;
      appState.lattice.reduced = res.reduced;
      audio.playClick(380 + appState.lattice.steps * 75, 0.14);
      osc.setState(getCurrentClarity(), 0.65);
      logTerminal(`> Step ${appState.lattice.steps}: μ=${res.mu} -> b₁=(${res.b1[0]}, ${res.b1[1]}), b₂=(${res.b2[0]}, ${res.b2[1]}) | angle=${latticeAngleDeg(res.b1, res.b2).toFixed(1)}°`);
      renderAll();
    });
    $('btnLatReset').addEventListener('click', () => {
      appState.lattice.b1 = [...c.data.initialB1];
      appState.lattice.b2 = [...c.data.initialB2];
      appState.lattice.steps = 0;
      appState.lattice.reduced = false;
      appState.solved.lattice = false;
      audio.playClick(240, 0.08);
      renderAll();
    });
    $('btnLatDone').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'lwe'); return; }
      if (isReduced) {
        markBreached('lattice', { queries: appState.lattice.steps, ops: appState.lattice.steps * 4, lines: 9 });
        logTerminal(`> [LLL BASIS REDUCED TO 90.0°] Shortest orthogonal unit basis unlocked!`);
      } else {
        audio.playSpark(2);
        logTerminal(`> Basis still sheared (${ang.toFixed(1)}°, ‖b₁‖=${norm1.toFixed(1)}). Keep stepping Gauss/LLL until angle reaches 90.0°!`);
      }
      renderAll();
    });
  } else if (id === 'bsgs') {
    const { p, g, h } = c.data;
    const m = appState.bsgs.strideM;
    const ev = evaluateBSGS(p, g, h, m, appState.bsgs.giantStep);
    dock.innerHTML = `
      <div class="decoded-strip">
        <label style="display:flex;align-items:center;gap:6px;">STRIDE m=<strong>${m}</strong><input type="range" min="4" max="16" value="${m}" id="rngBsgsM" style="width:72px;accent-color:var(--cyan)"/></label>
        <span style="color:${ev.match ? 'var(--emerald)' : 'var(--amber)'};font-weight:800;">
          ${ev.match ? `COLLISION! i=${ev.match.i}, j=${ev.match.j} (m=${m})` : `GIANT STEP i = ${appState.bsgs.giantStep}`}
        </span>
      </div>
      <div class="deduce-row">
        <div style="display:flex;gap:5px;">
          <button class="btn-amber-sm" id="btnBsgsStep">1. PULSE GIANT STEP</button>
          <button class="btn-ghost-sm" id="btnBsgsReset">RESET</button>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <span>x = i·m + j =</span>
          <input id="inpBsgsX" type="number" class="deduce-input" placeholder="?" value="${breached ? c.data.secretX : (appState.bsgs.guessX || '')}" style="width:66px;" />
          <button class="btn-primary-sm" id="btnBsgsLock">${breached ? 'NEXT ▸' : '2. VERIFY x'}</button>
        </div>
      </div>
    `;
    $('inpBsgsX').addEventListener('input', e => { appState.bsgs.guessX = e.target.value; });
    $('rngBsgsM').addEventListener('input', e => { appState.bsgs.strideM = Number(e.target.value); appState.bsgs.giantStep = 0; renderAll(); });
    $('btnBsgsStep').addEventListener('click', () => {
      appState.bsgs.giantStep = Math.min(20, appState.bsgs.giantStep + 1);
      const next = evaluateBSGS(p, g, h, appState.bsgs.strideM, appState.bsgs.giantStep);
      if (next.match) {
        audio.playClick(760, 0.16);
        logTerminal(`> ORBIT COLLISION detected at giant i=${next.match.i}, baby j=${next.match.j} (stride m=${appState.bsgs.strideM})! Compute x = i*m + j and enter it below.`);
      } else {
        audio.playClick(380 + appState.bsgs.giantStep * 45, 0.11);
        logTerminal(`> Giant step i=${appState.bsgs.giantStep}: residue = ${next.giants[next.giants.length - 1].val} (no baby match yet)`);
      }
      renderAll();
    });
    $('btnBsgsReset').addEventListener('click', () => { appState.bsgs.giantStep = 0; appState.bsgs.guessX = ''; appState.solved.bsgs = false; audio.playClick(240, 0.08); renderAll(); });
    $('btnBsgsLock').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'fermat'); return; }
      const x = Number($('inpBsgsX').value);
      if (x > 0 && modPow(g, x, p) === h) {
        markBreached('bsgs', { queries: m, ops: m + appState.bsgs.giantStep, lines: 14 });
        logTerminal([`> Verified: 5^${x} mod 97 = ${h}!`, `> [BSGS DISCRETE LOG BREACHED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> 5^${x || 0} mod 97 = ${modPow(g, x || 0, p)} ≠ ${h}. Pulse giant steps until collision, then compute x = i·m + j!`);
      }
      renderAll();
    });
  } else if (id === 'bellcore') {
    const { N, sigValid, sigFault, p, q } = c.data;
    const cleaved = appState.bellcore.cleaved || breached;
    const diff = Math.abs(sigValid - sigFault);
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">RSA MODULUS N</div><div class="speck-v">${N.toLocaleString()}</div></div>
        <div class="speck-cell"><div class="speck-k">|s − s'|</div><div class="speck-v">${diff.toLocaleString()}</div></div>
        <div class="speck-cell"><div class="speck-k">EUCLIDEAN TRACE</div><div class="speck-v">${appState.bellcore.traced || cleaved ? 'READY IN LOG' : 'RUN STEP 1'}</div></div>
        <div class="speck-cell ${cleaved ? 'breached' : 'key-cell'}"><div class="speck-k">PRIMES (p, q)</div><div class="speck-v">${cleaved ? `${p} × ${q}` : 'ENTER FACTOR'}</div></div>
      </div>
      <div class="deduce-row">
        <button class="btn-amber-sm" id="btnBellTrace">1. TRACE EUCLIDEAN GCD</button>
        <div style="display:flex;gap:6px;align-items:center;">
          <span>PRIME p =</span>
          <input id="inpBellP" type="number" class="deduce-input" placeholder="factor" value="${cleaved ? p : (appState.bellcore.guessP || '')}" style="width:84px;" />
          <button class="btn-primary-sm" id="btnBellVerify">${cleaved ? 'NEXT ▸' : '2. CLEAVE N'}</button>
        </div>
      </div>
    `;
    $('inpBellP').addEventListener('input', e => { appState.bellcore.guessP = e.target.value; });
    $('btnBellTrace').addEventListener('click', () => {
      appState.bellcore.traced = true;
      let a = N, b = diff;
      const trace = [`> Euclidean Algorithm on gcd(N=${N}, |s-s'|=${diff}):`];
      while (b !== 0) {
        const qStep = Math.floor(a / b), rStep = a % b;
        trace.push(`  ${a} = ${qStep} × ${b} + ${rStep}`);
        a = b; b = rStep;
      }
      trace.push(`> Last non-zero remainder is the secret prime factor! Enter it below to cleave N.`);
      audio.playClick(620, 0.14);
      logTerminal(trace);
      renderAll();
    });
    $('btnBellVerify').addEventListener('click', () => {
      if (cleaved) { switchContract(nextId || 'lattice'); return; }
      const val = Number($('inpBellP').value);
      if (val > 1 && val < N && N % val === 0) {
        appState.bellcore.cleaved = true;
        markBreached('bellcore', { queries: 1, ops: 5, lines: 5 });
        logTerminal([`> Cleaved N = ${val} × ${N / val} = ${N}!`, `> [CITADEL CRT-RSA HSM SHATTERED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> ${val || 0} does not divide N=${N}. Trace Euclidean GCD above and enter the final non-zero remainder!`);
      }
      renderAll();
    });
  } else if (id === 'audit') {
    const { sampleCount, exactClean, trueProb } = c.data;
    const ran = appState.audit.ranAudit || breached;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">RIVAL CLAIM</div><div class="speck-v" style="color:var(--crimson)">100.0% (1.00)</div></div>
        <div class="speck-cell"><div class="speck-k">LIVE SPECK PAIRS</div><div class="speck-v">${ran ? `${exactClean}/${sampleCount}` : 'UNAUDITED'}</div></div>
        <div class="speck-cell"><div class="speck-k">MEASURED Pr</div><div class="speck-v">${ran ? `${(trueProb * 100).toFixed(1)}%` : 'RUN TEST'}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">PEER REVIEW</div><div class="speck-v">${breached ? 'FLAW PROVEN ✓' : 'DIAGNOSE FLAW'}</div></div>
      </div>
      <div class="probe-actions">
        <button class="btn-amber-sm" id="btnRunAudit">1. RUN 2,048-PAIR AUDIT</button>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button class="btn-ghost-sm" data-audit-v="1">A: ROUND KEY LEAKS</button>
          <button class="btn-ghost-sm" data-audit-v="2">B: BIT-8 CARRY CASCADE (≈50%)</button>
          <button class="btn-ghost-sm" data-audit-v="3">C: WRONG ROTATION ROR₉</button>
        </div>
      </div>
    `;
    $('btnRunAudit').addEventListener('click', () => {
      appState.audit.ranAudit = true;
      audio.playClick(680, 0.18);
      osc.setState(0.88, 0.8);
      logTerminal([
        `> Audited 2,048 real 2-round Speck32/64 pairs (Δ₀ = 0x0040, 0x0000):`,
        `> Claimed Pr(Δx₂=0x8100) = 1.000 vs Measured = ${(trueProb * 100).toFixed(1)}% (${exactClean}/${sampleCount})!`,
        `> Inspect the geometric decay bars (51%, 24%, 13%...) and select the true mathematical cause (A, B, or C)!`
      ]);
      renderAll();
    });
    dock.querySelectorAll('[data-audit-v]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!appState.audit.ranAudit && !breached) { audio.playSpark(2); logTerminal('> Run the 2,048-pair empirical audit first before issuing a verdict!'); return; }
        const v = Number(btn.dataset.auditV);
        if (v === 2) {
          markBreached('audit', { queries: sampleCount, ops: sampleCount * 2, lines: 15 });
          logTerminal(`> [PEER REVIEW ACCEPTED] Bit-8 modular addition triggers upward carry cascades ~50% of the time!`);
        } else {
          audio.playSpark(4);
          logTerminal(`> Incorrect diagnosis! Look at the 3D bars: run=0 (51%), run=1 (24%), run=2 (13%) — classic carry cascade!`);
        }
        renderAll();
      });
    });
  } else if (id === 'ecb') {
    const cl = appState.ecb.clustered || breached;
    const uniq = new Set(c.data.blocks).size;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">CAPTURED BLOCKS</div><div class="speck-v">16 (4×4)</div></div>
        <div class="speck-cell"><div class="speck-k">UNIQUE BLOCKS</div><div class="speck-v">${cl ? `${uniq} ONLY!` : 'UNSCANNED'}</div></div>
        <div class="speck-cell"><div class="speck-k">SILHOUETTE</div><div class="speck-v">${cl ? 'READ 3D GRID' : 'CLUSTER FIRST'}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">BADGE DIGIT</div><div class="speck-v">${breached ? '"7" VERIFIED' : 'PICK 0–9'}</div></div>
      </div>
      <div class="deduce-row">
        <button class="btn-amber-sm" id="btnEcbCluster">1. CLUSTER IDENTICAL BLOCKS</button>
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button class="btn-ghost-sm" data-ecb-guess="${d}">${d}</button>`).join('')}
        </div>
      </div>
    `;
    $('btnEcbCluster').addEventListener('click', () => {
      appState.ecb.clustered = true;
      audio.playClick(640, 0.16);
      osc.setState(0.78, 0.7);
      logTerminal([`> Scanned 16 ECB ciphertext blocks: only ${uniq} distinct values exist!`, `> Look at the 3D 4×4 grid — identical blocks lit up to reveal a digit (0–9). Click the digit you see!`]);
      renderAll();
    });
    dock.querySelectorAll('[data-ecb-guess]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!appState.ecb.clustered && !breached) { audio.playSpark(2); logTerminal('> Cluster identical blocks first so the hidden silhouette appears!'); return; }
        const g = Number(btn.dataset.ecbGuess);
        if (g === c.data.secretDigit) {
          markBreached('ecb', { queries: 16, ops: 32, lines: 10 });
          logTerminal([`> ECB Ghost Silhouette confirmed: digit "${g}" recovered without touching the key!`, `> [ECB MODE COMPROMISED]`]);
        } else {
          audio.playSpark(3);
          logTerminal(`> Digit "${g}" does not match the glowing 4×4 silhouette — look at the 3D grid!`);
        }
        renderAll();
      });
    });
  } else if (id === 'cbc') {
    const cr = breached ? 4 : appState.cbc.crackedBytes;
    const chars = breached ? ['K', 'E', 'Y', '·1'] : appState.cbc.plainChars;
    const plainPreview = chars.slice(0, 3).join('');
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">IV (HEX)</div><div class="speck-v">${c.data.iv.map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ')}</div></div>
        <div class="speck-cell"><div class="speck-k">PROBED BYTES</div><div class="speck-v">${cr} / 4 (R→L)</div></div>
        <div class="speck-cell"><div class="speck-k">RECOVERED CHARS</div><div class="speck-v">${plainPreview} (pad ${chars[3]})</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">TOKEN STATUS</div><div class="speck-v">${breached ? '"KEY" ✓' : 'ENTER TOKEN'}</div></div>
      </div>
      <div class="deduce-row">
        <div style="display:flex;gap:5px;">
          <button class="btn-amber-sm" id="btnCbcStep">1. PROBE BYTE pos=${Math.max(0, 3 - cr)}</button>
          <button class="btn-ghost-sm" id="btnCbcReset">RESET</button>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <input id="inpCbcTok" class="deduce-input" placeholder="3-letter" value="${breached ? c.data.plainText : (appState.cbc.guessText || '')}" style="width:86px;" />
          <button class="btn-primary-sm" id="btnCbcSubmit">${breached ? 'NEXT ▸' : '2. SUBMIT'}</button>
        </div>
      </div>
    `;
    $('inpCbcTok').addEventListener('input', e => { appState.cbc.guessText = e.target.value; });
    $('btnCbcStep').addEventListener('click', () => {
      if (appState.cbc.crackedBytes >= 4) { logTerminal('> All 4 bytes already probed — type the decrypted 3-letter plaintext token and hit SUBMIT!'); return; }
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
          logTerminal(`> Byte pos=${pos} (target pad 0x0${pad}): valid at IV'[${pos}]=${hex2(g)} (${tries} queries) -> I[${pos}]=${hex2(appState.cbc.inter[pos])}, P[${pos}]=${pos === 3 ? hex2(pByte) + ' (PKCS#7 pad)' : `'${String.fromCharCode(pByte)}'`}`);
          break;
        }
      }
      renderAll();
    });
    $('btnCbcReset').addEventListener('click', () => {
      appState.cbc = { crackedBytes: 0, inter: [0, 0, 0, 0], plainChars: ['?', '?', '?', '?'], queries: 0, guessText: '' };
      appState.solved.cbc = false;
      audio.playClick(240, 0.08);
      renderAll();
    });
    $('btnCbcSubmit').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'trail'); return; }
      const tok = ($('inpCbcTok').value || '').trim().toUpperCase();
      if (tok === c.data.plainText) {
        markBreached('cbc', { queries: Math.max(4, appState.cbc.queries), ops: Math.max(8, appState.cbc.queries * 2), lines: 19 });
        logTerminal([`> Plaintext token "${tok}" verified (PKCS#7 pad stripped)!`, `> [VAUDENAY CBC PADDING ORACLE BREACHED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> "${tok}" does not match! Probe all 4 bytes right-to-left (pos 3→0) and enter the 3 ASCII letters.`);
      }
      renderAll();
    });
  } else if (id === 'fermat') {
    const { N, p, q, aTrue, bTrue } = c.data;
    const cl = appState.fermat.cleaved || breached;
    const tested = appState.fermat.tested || cl;
    const aStart = Math.ceil(Math.sqrt(N));
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">RSA MODULUS N</div><div class="speck-v">${N.toLocaleString()}</div></div>
        <div class="speck-cell"><div class="speck-k">a = ⌈√N⌉</div><div class="speck-v">${aStart.toLocaleString()}</div></div>
        <div class="speck-cell"><div class="speck-k">b² = a² − N</div><div class="speck-v">${tested ? `${bTrue * bTrue} (b = ${bTrue})` : 'RUN TEST'}</div></div>
        <div class="speck-cell ${cl ? 'breached' : 'key-cell'}"><div class="speck-k">PRIMES (p, q)</div><div class="speck-v">${cl ? `${p} × ${q}` : 'SOLVE a − b'}</div></div>
      </div>
      <div class="deduce-row">
        <button class="btn-amber-sm" id="btnFermatTest">1. COMPUTE b² = a² − N</button>
        <div style="display:flex;gap:6px;align-items:center;">
          <span>p = a − b =</span>
          <input id="inpFermP" type="number" class="deduce-input" placeholder="prime" value="${cl ? p : (appState.fermat.guessP || '')}" style="width:84px;" />
          <button class="btn-primary-sm" id="btnFermatLock">${cl ? 'NEXT ▸' : '2. CLEAVE N'}</button>
        </div>
      </div>
    `;
    $('inpFermP').addEventListener('input', e => { appState.fermat.guessP = e.target.value; });
    $('btnFermatTest').addEventListener('click', () => {
      appState.fermat.tested = true;
      audio.playClick(620, 0.14);
      logTerminal([`> Tested a = ⌈√${N}⌉ = ${aTrue}: a² − N = ${bTrue * bTrue} = ${bTrue}² (EXACT SQUARE!).`, `> Now compute p = a − b (or q = a + b) and enter it below to factor N!`]);
      renderAll();
    });
    $('btnFermatLock').addEventListener('click', () => {
      if (cl) { switchContract(nextId || 'wiener'); return; }
      const val = Number($('inpFermP').value);
      if (val > 1 && val < N && N % val === 0) {
        appState.fermat.cleaved = true;
        markBreached('fermat', { queries: 1, ops: 5, lines: 12 });
        logTerminal([`> Cleaved N = ${val} × ${N / val} = ${N}!`, `> [CLOSE-PRIME RSA CA COMPROMISED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> ${val || 0} does not divide N. Compute p = ${aTrue} − ${bTrue}!`);
      }
      renderAll();
    });
  } else if (mode === 'ecdsa') {
    const { n, r, z1, s1, z2, s2, reusedK, privKeyD } = c.data;
    const sk = appState.ecdsa.solvedK || breached;
    const sd = appState.ecdsa.solvedD || breached;
    const rInv = modInv(r, n);
    const numPreview = sk ? (((s1 * reusedK - z1) % n) + n) % n : null;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">SHARED r (mod ${n})</div><div class="speck-v">${r} (r⁻¹=${rInv})</div></div>
        <div class="speck-cell"><div class="speck-k">SIG 1 (z₁, s₁)</div><div class="speck-v">${z1}, ${s1}</div></div>
        <div class="speck-cell"><div class="speck-k">REUSED NONCE k</div><div class="speck-v">${sk ? reusedK : 'RUN STEP 1'}</div></div>
        <div class="speck-cell ${sd ? 'breached' : 'key-cell'}"><div class="speck-k">PRIVATE KEY d</div><div class="speck-v">${sd ? `${privKeyD} ✓` : 'SOLVE MOD n'}</div></div>
      </div>
      <div class="deduce-row">
        <button class="btn-amber-sm" id="btnEcdsaK">1. CANCEL d → SOLVE k</button>
        <div style="display:flex;gap:6px;align-items:center;">
          <span>d = ${sk ? `(${numPreview}·${rInv}) mod ${n}` : '?'}</span>
          <input id="inpEcdsaD" type="number" class="deduce-input" placeholder="key d" value="${sd ? privKeyD : (appState.ecdsa.guessD || '')}" style="width:76px;" />
          <button class="btn-primary-sm" id="btnEcdsaLock">${sd ? 'NEXT ▸' : '2. VERIFY d'}</button>
        </div>
      </div>
    `;
    $('inpEcdsaD').addEventListener('input', e => { appState.ecdsa.guessD = e.target.value; });
    $('btnEcdsaK').addEventListener('click', () => {
      const k = (((z1 - z2) * modInv(s1 - s2, n)) % n + n) % n;
      appState.ecdsa.solvedK = true;
      appState.ecdsa.recK = k;
      const rhs = (((s1 * k - z1) % n) + n) % n;
      audio.playClick(620, 0.15);
      logTerminal([
        `> Subtracted equations mod ${n}: k = (${z1} - ${z2})·(${s1} - ${s2})⁻¹ ≡ ${k} (mod ${n})`,
        `> Plugging k=${k} into s₁·k ≡ z₁ + r·d: r·d ≡ ${rhs} (mod ${n}). Since r⁻¹ = ${rInv}, compute (${rhs} × ${rInv}) mod ${n} (or code it in Python 3)!`
      ]);
      renderAll();
    });
    $('btnEcdsaLock').addEventListener('click', () => {
      if (sd) { switchContract(nextId || 'timing'); return; }
      const dGuess = Number($('inpEcdsaD').value);
      if (dGuess === privKeyD) {
        appState.ecdsa = { solvedK: true, solvedD: true, recK: reusedK, recD: privKeyD, guessD: String(privKeyD) };
        markBreached(id, { queries: 2, ops: 8, lines: 8 });
        logTerminal([`> Verified s₁·k ≡ z₁ + r·${dGuess} (mod ${n})!`, `> [ECDSA WALLET MASTER KEY DRAINED]`]);
      } else {
        audio.playSpark(4);
        const check = (((z1 + r * (dGuess || 0)) % n) + n) % n;
        const want = (((s1 * reusedK) % n) + n) % n;
        logTerminal(`> d=${dGuess || 0} gives z₁+r·d ≡ ${check} ≠ s₁·k ≡ ${want} (mod ${n}).`);
      }
      renderAll();
    });
  } else if (id === 'integral') {
    const swept = appState.integral.swept || breached;
    const sums = appState.integral.xorSums;
    const flags = appState.integral.flags;
    const chipBtns = c.data.chips.map((ch, idx) => {
      const s = sums[idx];
      const flagged = Boolean(flags[idx]);
      const cls = flagged ? 'bit-switch emerald' : swept ? 'bit-switch on' : 'bit-switch';
      return `<button class="${cls}" data-int-chip="${idx}">
        <span class="bit-val">CHIP-${String.fromCharCode(65 + idx)} ${flagged ? '✓' : ''}</span>
        <span class="bit-wt">${swept ? `⊕=0x${s.toString(16).toUpperCase()} · ${flagged ? 'FLAGGED' : 'CLICK'}` : 'UNTESTED'}</span>
      </button>`;
    }).join('');
    dock.innerHTML = `
      <div class="bit-row" style="grid-template-columns:repeat(4,1fr);">${chipBtns}</div>
      <div class="probe-actions">
        <button class="btn-amber-sm" id="btnIntSweep">1. SATURATE ALL-SET (0..15)</button>
        <span class="mono-dim">${swept ? 'Click ONLY the chips whose XOR-sum == 0x0, then SUBMIT:' : 'Saturate all 16 inputs first!'}</span>
        <button class="btn-primary-sm" id="btnIntFlag">${breached ? 'NEXT: BAYES 4R ▸' : '2. SUBMIT FLAGS'}</button>
      </div>
    `;
    dock.querySelectorAll('[data-int-chip]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!appState.integral.swept) { audio.playSpark(1); logTerminal('> Run the 16-input ALL-set saturation sweep first!'); return; }
        const idx = Number(btn.dataset.intChip);
        appState.integral.flags[idx] = !appState.integral.flags[idx];
        audio.playClick(appState.integral.flags[idx] ? 640 : 340, 0.08);
        renderAll();
      });
    });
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
        `> Saturated all 4 chips across x ∈ {0..15} (64 evaluations):`,
        ...c.data.chips.map((ch, i) => `  ${ch.name}: ⊕ F(x) = 0x${appState.integral.xorSums[i].toString(16).toUpperCase()}`),
        `> Toggle ONLY the balanced (0x0) chips above, then hit SUBMIT FLAGS!`
      ]);
      renderAll();
    });
    $('btnIntFlag').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'bayes'); return; }
      if (!appState.integral.swept) { audio.playSpark(2); logTerminal('> Run the 16-input ALL-set saturation sweep first!'); return; }
      const exact = c.data.chips.every((ch, i) => Boolean(appState.integral.flags[i]) === ch.balanced);
      if (exact) {
        markBreached('integral', { queries: 64, ops: 128, lines: 8 });
        logTerminal([`> Exact balanced chips (CHIP-A & CHIP-C) flagged!`, `> [INTEGRAL ZERO-SUM DISTINGUISHER BREACHED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> Flag mismatch! Balanced bijections sum identically to 0x0 — check each chip's XOR-sum!`);
      }
      renderAll();
    });
  } else if (id === 'pohlig') {
    const { p, g, h, factors, secretX } = c.data;
    const rems = breached ? c.data.subRemainders : appState.pohlig.rems;
    const guessVal = Number(appState.pohlig.guessX);
    const gearBtns = factors.map((q, idx) => {
      const r = rems[idx];
      const okGuess = !Number.isNaN(guessVal) && appState.pohlig.guessX !== '' && r !== null && ((guessVal % q) + q) % q === r;
      return `<button class="bit-switch ${okGuess ? 'emerald' : r !== null ? 'on' : ''}" data-ph-idx="${idx}">
        <span class="bit-val">mod ${q}</span>
        <span class="bit-wt">${r !== null ? `x≡${r}${okGuess ? ' ✓' : ''}` : 'PROBE'}</span>
      </button>`;
    }).join('');
    dock.innerHTML = `
      <div class="bit-row" style="grid-template-columns:repeat(4,1fr);">${gearBtns}</div>
      <div class="deduce-row">
        <span class="mono-dim">1. Click each gear (mod 2,3,5,7) · 2. Find x matching all 4:</span>
        <div style="display:flex;gap:6px;align-items:center;">
          <span>x =</span>
          <input id="inpPhX" type="number" min="1" max="210" class="deduce-input" placeholder="1-210" value="${breached ? secretX : (appState.pohlig.guessX || '')}" style="width:74px;" />
          <button class="btn-primary-sm" id="btnPhVerify">${breached ? 'NEXT ▸' : 'VERIFY x'}</button>
        </div>
      </div>
    `;
    $('inpPhX').addEventListener('input', e => { appState.pohlig.guessX = e.target.value; renderAll(); });
    const solveGear = idx => {
      const q = factors[idx];
      const exp = (p - 1) / q;
      const gq = modPow(g, exp, p);
      const hq = modPow(h, exp, p);
      for (let r = 0; r < q; r++) {
        if (modPow(gq, r, p) === hq) {
          appState.pohlig.rems[idx] = r;
          audio.playClick(480 + idx * 90, 0.12);
          logTerminal(`> Gear mod ${q}: x ≡ ${r} (mod ${q})`);
          break;
        }
      }
    };
    dock.querySelectorAll('[data-ph-idx]').forEach(btn => btn.addEventListener('click', () => { solveGear(Number(btn.dataset.phIdx)); renderAll(); }));
    $('btnPhVerify').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'hastad'); return; }
      const x = Number($('inpPhX').value);
      if (x > 0 && modPow(g, x, p) === h) {
        appState.pohlig.stitchedX = x;
        markBreached('pohlig', { queries: 4, ops: 17, lines: 13 });
        logTerminal([`> Verified 2^${x} ≡ ${h} (mod ${p}) — all 4 CRT gears locked!`, `> [POHLIG-HELLMAN BREACHED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> x=${x || 0} gives mods (${factors.map(q => ((x || 0) % q)).join(',')}) — keep tuning (or use crt_combine in Python 3)!`);
      }
      renderAll();
    });
  } else if (id === 'hastad') {
    const { moduli, ciphers, M } = c.data;
    const comb = appState.hastad.combinedC;
    const done = Boolean(appState.hastad.rootM) || breached;
    const gM = Number(appState.hastad.guessM);
    const cubeGauge = comb && gM > 0
      ? (gM ** 3 === comb ? 'EXACT MATCH ✓' : gM ** 3 < comb ? `${(gM ** 3).toLocaleString()} (TOO LOW ↑)` : `${(gM ** 3).toLocaleString()} (TOO HIGH ↓)`)
      : 'Combine CRT first, then zero in on ∛C';
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">3× RSA MODULI (e=3)</div><div class="speck-v">${moduli.join(' · ')}</div></div>
        <div class="speck-cell"><div class="speck-k">CRT COMBINED M³</div><div class="speck-v">${comb || done ? (comb || crtCombine(ciphers, moduli)).toLocaleString() : 'SEPARATED'}</div></div>
        <div class="speck-cell"><div class="speck-k">YOUR M³ GAUGE</div><div class="speck-v" style="font-size:10px;">${done ? 'EXACT MATCH ✓' : cubeGauge}</div></div>
        <div class="speck-cell ${done ? 'breached' : 'key-cell'}"><div class="speck-k">DISPATCH M</div><div class="speck-v">${done ? `${M} ✓` : 'FIND ∛C'}</div></div>
      </div>
      <div class="deduce-row">
        <button class="btn-amber-sm" id="btnHsCrt">1. COMBINE VIA CRT</button>
        <div style="display:flex;gap:6px;align-items:center;">
          <span>M =</span>
          <input id="inpHsM" type="number" class="deduce-input" placeholder="1000..1900" value="${done ? M : (appState.hastad.guessM || '')}" style="width:92px;" />
          <button class="btn-primary-sm" id="btnHsVerify">${done ? 'NEXT ▸' : '2. VERIFY ∛C'}</button>
        </div>
      </div>
    `;
    $('inpHsM').addEventListener('input', e => { appState.hastad.guessM = e.target.value; renderAll(); });
    $('btnHsCrt').addEventListener('click', () => {
      appState.hastad.combinedC = crtCombine(ciphers, moduli);
      audio.playClick(600, 0.14);
      logTerminal(`> CRT combined 3 ciphertexts -> M³ = ${appState.hastad.combinedC.toLocaleString()}! Notice 1000³=1B and 2000³=8B — binary-search M below!`);
      renderAll();
    });
    $('btnHsVerify').addEventListener('click', () => {
      if (done) { switchContract(nextId || 'bleich'); return; }
      const val = Number($('inpHsM').value);
      if (val === M) {
        appState.hastad.combinedC = crtCombine(ciphers, moduli);
        appState.hastad.rootM = val;
        markBreached('hastad', { queries: 3, ops: 6, lines: 4 });
        logTerminal([`> Exact cube root: ${val}³ = ${(val ** 3).toLocaleString()}!`, `> [3× TEXTBOOK RSA VAULTS CRACKED WITHOUT FACTORING]`]);
      } else {
        audio.playSpark(3);
        logTerminal(`> ${val || 0}³ = ${((val || 0) ** 3).toLocaleString()} vs target ${(appState.hastad.combinedC || 0).toLocaleString()} — adjust M!`);
      }
      renderAll();
    });
  } else if (id === 'timing') {
    const { hexChars, measureTimeUs, secretHex } = c.data;
    const found = breached ? secretHex : appState.timing.found;
    const pos = Math.min(3, found.length);
    const scannedCur = appState.timing.scannedPos === pos;
    dock.innerHTML = `
      <div class="decoded-strip">
        <span>POS ${found.length}/4 · TOKEN: <strong style="color:var(--emerald)">${found.padEnd(4, '·')}</strong></span>
        <span class="mono-dim">${scannedCur ? 'Click the HEX DIGIT (0–F) that spiked tallest in 3D!' : 'Click SCAN POS to measure 16 hex latencies'}</span>
      </div>
      <div class="bit-row" style="grid-template-columns:repeat(8,1fr);gap:3px;">
        ${Array.from(hexChars).map((ch, idx) => `<button class="bit-switch ${scannedCur && idx === appState.timing.peakIdx ? 'amber' : ''}" style="padding:3px 2px;" data-tm-pick="${ch}">
          <span class="bit-val">${ch}</span>
          <span class="bit-wt">${scannedCur ? `${Math.round(appState.timing.lastTimings[idx])}µ` : '—'}</span>
        </button>`).join('')}
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;">
          <button class="btn-amber-sm" id="btnTmScan">1. SCAN POS ${pos} (3× AVG)</button>
          <button class="btn-ghost-sm" id="btnTmReset">RESET</button>
        </div>
        <button class="btn-primary-sm" id="btnTmNext">${breached ? 'NEXT: INTEGRAL 0 ▸' : 'OPEN PYTHON 3 ▸'}</button>
      </div>
    `;
    $('btnTmScan').addEventListener('click', () => {
      if (appState.timing.found.length >= 4) return;
      const p = appState.timing.found.length;
      const timings = [];
      let bestIdx = 0;
      for (let i = 0; i < 16; i++) {
        const probe = appState.timing.found + hexChars[i] + '0'.repeat(3 - p);
        const avg = (measureTimeUs(probe) + measureTimeUs(probe) + measureTimeUs(probe)) / 3;
        appState.timing.probes += 3;
        timings.push(avg);
        if (avg > timings[bestIdx]) bestIdx = i;
      }
      appState.timing.lastTimings = timings;
      appState.timing.peakIdx = bestIdx;
      appState.timing.scannedPos = p;
      audio.playClick(540 + p * 80, 0.12);
      logTerminal(`> Measured all 16 hex digits at pos ${p}: look at the tallest spike (~${timings[bestIdx].toFixed(1)} µs) and click that hex digit!`);
      renderAll();
    });
    dock.querySelectorAll('[data-tm-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (breached) return;
        const p = appState.timing.found.length;
        if (appState.timing.scannedPos !== p) { audio.playSpark(1); logTerminal(`> Run SCAN POS ${p} first so you can observe the microsecond spike!`); return; }
        const pick = btn.dataset.tmPick;
        if (pick === secretHex[p]) {
          appState.timing.found += pick;
          appState.timing.scannedPos = -1;
          audio.playClick(720, 0.14);
          logTerminal(`> Locked pos ${p} = '${pick}'! Prefix: "${appState.timing.found}"`);
          if (appState.timing.found === secretHex) {
            markBreached('timing', { queries: appState.timing.probes, ops: appState.timing.probes, lines: 14 });
            logTerminal(`> [EARLY-EXIT TIMING ORACLE BREACHED — TOKEN "${secretHex}"]`);
          }
        } else {
          audio.playSpark(4);
          logTerminal(`> '${pick}' was only baseline latency — click the tallest µs spike!`);
        }
        renderAll();
      });
    });
    $('btnTmReset').addEventListener('click', () => {
      appState.timing = { found: '', scannedPos: -1, lastTimings: new Array(16).fill(42), peakIdx: -1, probes: 0 };
      appState.solved.timing = false;
      audio.playClick(240, 0.08);
      renderAll();
    });
    $('btnTmNext').addEventListener('click', () => {
      if (breached) switchContract(nextId || 'integral');
      else { appState.workbenchMode = 'python'; appState.mobileTab = 'python'; renderAll(); }
    });
  } else if (id === 'lwe') {
    // The player picks an error hypothesis, solves the 2×2 system, and judges the residuals of the other 10 equations.
    const { q, samples, secretS } = c.data;
    const st = appState.lwe;
    const solved = st.solved || breached;
    const [a00, a01, b0] = samples[0];
    const [a10, a11, b1] = samples[1];
    const det = (((a00 * a11 - a01 * a10) % q) + q) % q;
    const detInv = modInv(det, q);
    const e0 = st.e0 ?? 0, e1 = st.e1 ?? 0;
    const r0 = b0 - e0, r1 = b1 - e1;
    const s0 = ((((a11 * r0 - a01 * r1) * detInv) % q) + q) % q;
    const s1 = ((((-a10 * r0 + a00 * r1) * detInv) % q) + q) % q;
    const sc = scoreLweCandidate(samples, s0, s1, q);
    const rest = sc.residuals.slice(2);
    const eBtn = (which, v) => `<button class="seg-btn ${((which === 0 ? e0 : e1) === v) ? 'active' : ''}" data-lwe-e="${which}:${v}">${v > 0 ? '+' : ''}${v}</button>`;
    dock.innerHTML = `
      <div class="decoded-strip" style="flex-wrap:wrap;gap:8px;">
        <span>Guess the noise on equations 1–2:</span>
        <span>e₀ <span class="segmented">${[-1, 0, 1].map(v => eBtn(0, v)).join('')}</span></span>
        <span>e₁ <span class="segmented">${[-1, 0, 1].map(v => eBtn(1, v)).join('')}</span></span>
      </div>
      <div class="eq-box" style="margin:4px 0;font-size:11px;">Solve A·s ≡ b − e (mod ${q}) with det = ${det}, det⁻¹ = ${detInv} → <strong style="color:var(--amber)">s = (${s0}, ${s1})</strong></div>
      <div class="mono-dim">Residuals bᵢ − ⟨aᵢ, s⟩ (centered mod ${q}) on the other ${rest.length} equations:</div>
      <div class="ac-grid">${rest.map(r => `<span class="ac-cell ${Math.abs(r) <= 1 ? 'on' : 'hit'}">${r > 0 ? '+' : ''}${r}</span>`).join('')}</div>
      <div class="probe-actions">
        <span class="mono-dim">Real LWE noise is tiny (−1, 0 or +1). Does this s explain every equation?</span>
        <button class="btn-primary-sm" id="btnLweLock">${solved ? 'NEXT: HNP 6D LLL ▸' : `LOCK s = (${s0}, ${s1})`}</button>
      </div>
    `;
    dock.querySelectorAll('[data-lwe-e]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [w, v] = btn.dataset.lweE.split(':').map(Number);
        if (w === 0) st.e0 = v; else st.e1 = v;
        st.tries = (st.tries || 0) + 1;
        st.residuals = null;
        audio.playClick(480 + v * 60, 0.07);
        renderAll();
      });
    });
    $('btnLweLock').addEventListener('click', () => {
      if (solved) { switchContract(nextId || 'hnp'); return; }
      if (s0 === secretS[0] && s1 === secretS[1]) {
        appState.lwe = { ...st, solved: true, recS: [s0, s1], residuals: sc.residuals };
        markBreached('lwe', { queries: 12, ops: 14 * Math.max(1, st.tries || 1), lines: 18 });
        logTerminal(`> Every residual is in {−1, 0, +1}: s = (${s0}, ${s1}) explains all 12 noisy equations. [POST-QUANTUM TOY-LWE BREACHED]`);
      } else {
        st.wrong = (st.wrong || 0) + 1;
        st.residuals = sc.residuals;
        audio.playSpark(4);
        logTerminal(`> s = (${s0}, ${s1}) leaves residuals as large as ${sc.maxErr} — far bigger than the ±1 noise. Wrong noise guess; try another (e₀, e₁).`);
      }
      renderAll();
    });
  } else if (id === 'hnp') {
    // The player reads the reduced basis, picks the row that encodes the key, and converts it to d themselves.
    const { n, B, privKeyD, basis, sigs } = c.data;
    const st = appState.hnp;
    const ok = st.reduced || breached;
    const rows = st.rows || [];
    const fmt = v => (Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : v.toFixed(4));
    const rowsHtml = rows.length
      ? `<table class="ac-table" style="margin:4px 0;"><tr><th>row</th><th>v₀</th><th>v₁</th><th>v₂</th><th>v₃</th><th>v₄</th><th>v₅</th></tr>
          ${rows.map((r, idx) => `<tr data-hnp-row="${idx}" style="cursor:pointer;${st.picked === idx ? 'background:rgba(255,176,32,.14)' : ''}"><th>${idx}</th>${r.row.map(v => `<td>${fmt(v)}</td>`).join('')}</tr>`).join('')}</table>
         <div class="mono-dim">Kannan embedding: the key row looks like (k₀−32, k₁−32, k₂−32, k₃−32, d·B/n, ±B) with B = ${B}, n = ${n}. So d ≡ ±v₄·n/B (mod n), using the sign of v₅.</div>`
      : `<div class="mono-dim">Step 1 runs a real 6×6 LLL reduction on the lattice built from 4 biased signatures. Then find the row that encodes the key and convert it to d yourself.</div>`;
    dock.innerHTML = `
      ${rowsHtml}
      <div class="deduce-row">
        <button class="btn-amber-sm" id="btnHnpLll">1. RUN 6×6 LLL REDUCTION</button>
        <div style="display:flex;gap:6px;align-items:center;">
          <input id="inpHnpD" class="deduce-input" placeholder="d = ?" value="${ok ? privKeyD : (st.guessD || '')}" style="width:90px;" ${rows.length ? '' : 'disabled'} />
          <button class="btn-primary-sm" id="btnHnpNext">${ok ? 'NEXT: SAT TRAIL ▸' : '2. VERIFY d'}</button>
        </div>
      </div>
    `;
    $('btnHnpLll').addEventListener('click', () => {
      const red = lllReduce(basis, 0.99);
      st.scanned = true;
      st.rows = red.map(row => ({ row }));
      audio.playClick(640, 0.14);
      logTerminal(`> 6×6 LLL reduced the Kannan HNP basis. Find the row whose last entry is ±${B}, then compute d = ±v₄·n/B mod n.`);
      renderAll();
    });
    dock.querySelectorAll('[data-hnp-row]').forEach(tr => {
      tr.addEventListener('click', () => { st.picked = Number(tr.dataset.hnpRow); audio.playClick(560, 0.06); renderAll(); });
    });
    $('inpHnpD').addEventListener('input', e => { st.guessD = e.target.value; });
    $('btnHnpNext').addEventListener('click', () => {
      if (ok) { switchContract(nextId || 'sattrail'); return; }
      if (!rows.length) { audio.playSpark(2); logTerminal('> Run the LLL reduction first.'); return; }
      const d = Number.parseInt(($('inpHnpD').value || '').trim(), 10);
      const nonceOk = Number.isInteger(d) && sigs.every(sg => (((sg.u + sg.t * d) % n) + n) % n < B);
      if (d === privKeyD && nonceOk) {
        st.reduced = true;
        st.recD = d;
        markBreached('hnp', { queries: 4, ops: 64, lines: 15 });
        logTerminal(`> d = ${d} makes all 4 nonces kᵢ = uᵢ + tᵢ·d (mod n) smaller than ${B} — exactly the leak. [HNP BREACHED]`);
      } else {
        st.wrong = (st.wrong || 0) + 1;
        audio.playSpark(4);
        logTerminal(Number.isInteger(d)
          ? `> d = ${d} gives nonces ${sigs.map(sg => (((sg.u + sg.t * d) % n) + n) % n).join(', ')} — they should all be < ${B}. Check the row (last entry ±${B}), the sign, rounding, and reduce mod ${n}.`
          : '> Enter d as a whole number.');
      }
      renderAll();
    });
  } else if (id === 'ecc') {
    const { p, a, probes, secretD } = c.data;
    const rems = breached ? probes.map(pr => pr.trueMod) : appState.ecc.rems;
    const gD = Number(appState.ecc.guessD);
    const btns = probes.map((pr, idx) => {
      const r = rems[idx];
      const okMod = appState.ecc.guessD !== '' && !Number.isNaN(gD) && r !== null && ((gD % pr.ord) + pr.ord) % pr.ord === r;
      return `<button class="bit-switch ${okMod ? 'emerald' : r !== null ? 'on' : ''}" data-ecc-idx="${idx}">
        <span class="bit-val">ord=${pr.ord} (b'=${pr.bPrime})</span>
        <span class="bit-wt">${r !== null ? `d≡${r}${okMod ? ' ✓' : ''}` : 'PROBE'}</span>
      </button>`;
    }).join('');
    dock.innerHTML = `
      <div class="bit-row" style="grid-template-columns:repeat(3,1fr);">${btns}</div>
      <div class="deduce-row">
        <span class="mono-dim">1. Probe all 3 invalid curves · 2. Find d (1–104) matching all 3:</span>
        <div style="display:flex;gap:6px;align-items:center;">
          <span>d =</span>
          <input id="inpEccD" type="number" min="1" max="104" class="deduce-input" placeholder="1-104" value="${breached ? secretD : (appState.ecc.guessD || '')}" style="width:74px;" />
          <button class="btn-primary-sm" id="btnEccVerify">${breached ? 'NEXT ▸' : 'VERIFY d'}</button>
        </div>
      </div>
    `;
    $('inpEccD').addEventListener('input', e => { appState.ecc.guessD = e.target.value; renderAll(); });
    const solveCurve = idx => {
      const pr = probes[idx];
      for (let r = 0; r < pr.ord; r++) {
        const Q = ecMul(r, pr.P, a, p);
        if (Q && pr.Q && Q[0] === pr.Q[0] && Q[1] === pr.Q[1]) {
          appState.ecc.rems[idx] = r;
          audio.playClick(500 + idx * 100, 0.12);
          logTerminal(`> Invalid curve b'=${pr.bPrime} (ord=${pr.ord}): d ≡ ${r} (mod ${pr.ord})`);
          break;
        }
      }
    };
    dock.querySelectorAll('[data-ecc-idx]').forEach(btn => btn.addEventListener('click', () => { solveCurve(Number(btn.dataset.eccIdx)); renderAll(); }));
    $('btnEccVerify').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'cpa'); return; }
      const d = Number($('inpEccD').value);
      if (d === secretD) {
        appState.ecc.stitchedD = d;
        markBreached('ecc', { queries: 3, ops: 15, lines: 16 });
        logTerminal([`> Verified d=${d}: mod 3=${d % 3}, mod 5=${d % 5}, mod 7=${d % 7}!`, `> [INVALID-CURVE ECC CONFINEMENT BREACHED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> d=${d || 0} gives (${(d || 0) % 3}, ${(d || 0) % 5}, ${(d || 0) % 7}) mod (3,5,7) — tune d until all 3 light ✓!`);
      }
      renderAll();
    });
  } else if (id === 'sattrail') {
    const { trails, bestBit, bestDx0, bestWeight } = c.data;
    const sc = appState.sattrail.scanned || breached;
    const sel = appState.sattrail.selectedBit;
    const tr = trails[sel];
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">YOUR SELECTED BIT</div><div class="speck-v">b${sel} (${hex4(tr.dx0)})</div></div>
        <div class="speck-cell"><div class="speck-k">3R WEIGHT (w₁+w₂+w₃)</div><div class="speck-v">${sc ? `${tr.rounds[1].w}+${tr.rounds[2].w}+${tr.rounds[3].w} = ${tr.totalWeight}` : 'SWEEP FIRST'}</div></div>
        <div class="speck-cell"><div class="speck-k">GOAL</div><div class="speck-v">CLICK TALLEST 3D BAR</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">OPTIMAL Δ₀</div><div class="speck-v">${breached ? '0x0040 (w=3) ✓' : 'SELECT BIT'}</div></div>
      </div>
      <div class="probe-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <button class="btn-amber-sm" id="btnSatSweep">1. SWEEP ALL 16 BITS</button>
          <label class="mono-dim" style="display:flex;align-items:center;gap:4px;">BIT b<input id="inpSatBit" type="number" min="0" max="15" value="${sel}" class="deduce-input" style="width:54px;" /></label>
        </div>
        <button class="btn-primary-sm" id="btnSatLock">${breached ? 'NEXT: WALSH 79500 ▸' : '2. LOCK SELECTED BIT'}</button>
      </div>
    `;
    $('inpSatBit').addEventListener('change', e => {
      const b = Number(e.target.value);
      if (b >= 0 && b <= 15) { appState.sattrail.selectedBit = b; renderAll(); }
    });
    $('btnSatSweep').addEventListener('click', () => {
      appState.sattrail.scanned = true;
      audio.playClick(720, 0.16);
      logTerminal([`> Swept all 16 single-bit inputs across 3R Speck32/64 Lipmaa-Moriai xdp+!`, `> Click the tallest glowing emerald column in 3D (minimum weight!) and hit LOCK SELECTED BIT.`]);
      renderAll();
    });
    $('btnSatLock').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'walsh'); return; }
      if (!appState.sattrail.scanned) { audio.playSpark(2); logTerminal('> Run the 16-bit sweep first!'); return; }
      if (appState.sattrail.selectedBit === bestBit) {
        markBreached('sattrail', { queries: 16, ops: 120, lines: 21 });
        logTerminal([`> Optimal 3-round Speck32/64 trail b${bestBit} (${hex4(bestDx0)}) verified (weight ${bestWeight})!`, `> [AUTOMATED SAT TRAIL SEARCH BREACHED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> Bit b${sel} (${hex4(tr.dx0)}) has weight ${tr.totalWeight} — find the unique bit with w₁=0 (ROR₇ lands on MSB 0x8000)!`);
      }
      renderAll();
    });
  } else if (id === 'lean') {
    const lemmas = [
      {
        name: '1. PAIR-FOLD: (x⊕k)⊕(y⊕k) = x⊕y',
        correct: 1,
        choices: ['Because addition carries cancel', 'Because XOR is associative & self-inverse (k⊕k=0)', 'Because 256 is a prime']
      },
      {
        name: '2. TWIN-KEY: ((a⊕128)+b) mod 256 = ((a+b) mod 256)⊕128',
        correct: 0,
        choices: ['Because MSB bit-7 carry overflows mod 256 cleanly', 'Because modular addition is linear on all bits', 'Because 128 is odd']
      },
      {
        name: '3. FWHT CONV: FWHT(H⊛T) = FWHT(H)⊙FWHT(T)',
        correct: 2,
        choices: ['Because XOR equals integer multiplication', 'Because S-boxes are affine', 'Because Walsh characters diagonalize XOR-convolution']
      }
    ];
    const p = breached ? [true, true, true] : appState.lean.proven;
    const act = appState.lean.activeIdx || 0;
    const curL = lemmas[act];
    const tabs = lemmas.map((lm, idx) => `
      <button class="bit-switch ${p[idx] ? 'emerald' : idx === act ? 'amber' : ''}" data-lean-idx="${idx}">
        <span class="bit-val">LEMMA ${idx + 1}</span>
        <span class="bit-wt">${p[idx] ? 'Q.E.D. ✓' : 'AUDIT'}</span>
      </button>
    `).join('');
    dock.innerHTML = `
      <div class="bit-row" style="grid-template-columns:repeat(3,1fr);">${tabs}</div>
      <div class="mono-dim" style="color:var(--cyan);font-weight:700;">${curL.name}</div>
      <div class="cand-grid">
        ${curL.choices.map((txt, ci) => `<button class="cand-btn ${p[act] && ci === curL.correct ? 'correct' : ''}" data-lean-ans="${ci}">${txt}</button>`).join('')}
      </div>
    `;
    dock.querySelectorAll('[data-lean-idx]').forEach(btn => btn.addEventListener('click', () => {
      appState.lean.activeIdx = Number(btn.dataset.leanIdx);
      audio.playClick(500, 0.07);
      renderAll();
    }));
    dock.querySelectorAll('[data-lean-ans]').forEach(btn => btn.addEventListener('click', () => {
      const ci = Number(btn.dataset.leanAns);
      if (ci === curL.correct) {
        appState.lean.proven[act] = true;
        audio.playClick(640 + act * 100, 0.14);
        logTerminal(`> [LEAN 4 KERNEL] Lemma ${act + 1} justified & exhaustively verified -> Q.E.D.!`);
        if (appState.lean.proven.every(Boolean)) {
          markBreached('lean', { queries: 3, ops: 8192, lines: 22 });
          logTerminal(`> [ALL 3 PAPER 2 THEOREMS PROVEN Q.E.D. — SOVEREIGN CERTIFICATE SEALED]`);
        } else {
          appState.lean.activeIdx = appState.lean.proven.findIndex(v => !v);
        }
      } else {
        audio.playSpark(4);
        logTerminal(`> Lean 4 kernel rejected that proof step! Think carefully about why Lemma ${act + 1} holds.`);
      }
      renderAll();
    }));
  } else if (id === 'mitm') {
    const { P1, C1, P2, C2, k1, k2, fwdDistinct } = c.data;
    const st = appState.mitm;
    const h3 = v => '0x' + (v & 0xfff).toString(16).toUpperCase().padStart(3, '0');
    const shortlistHtml = st.stage >= 3
      ? `<table class="ac-table" style="margin:4px 0;">
          <tr><th>Candidate (k₁, k₂)</th><th>Pair 1: E_k2(E_k1(P₁))</th><th>Pair 2: E_k2(E_k1(P₂))</th><th>Target C₂</th></tr>
          ${st.shortlist.map(cd => `<tr>
            <td style="color:var(--amber);font-weight:700">${h3(cd.k1)}, ${h3(cd.k2)}</td>
            <td>${hex4(C1)} ✓</td>
            <td style="color:var(--cyan);font-weight:700">${hex4(cd.out2)}</td>
            <td>${hex4(C2)}</td>
          </tr>`).join('')}
        </table>`
      : st.stage === 2
        ? `<div class="mono-dim" style="margin:4px 0;">Found <strong style="color:var(--amber)">${st.candidates.length}</strong> key pairs where <code>E_k1(${hex4(P1)}) == D_k2(${hex4(C1)})</code> (expected 2²⁴ / 2¹⁶ = 256 by coincidence). Use Pair 2 to unmask the true survivor!</div>`
        : st.stage === 1
          ? `<div class="mono-dim" style="margin:4px 0;">Stored all 4,096 encryptions <code>E_k1(${hex4(P1)})</code> (${fwdDistinct} distinct middle values). Now sweep all 4,096 backward keys <code>k₂</code>.</div>`
          : `<div class="mono-dim" style="margin:4px 0;">Double NANO16 has 2²⁴ = 16,777,216 key pairs. Meet in the middle in just 2 × 4,096 calls!</div>`;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">PAIR 1 (P₁ → C₁)</div><div class="speck-v">${hex4(P1)} → ${hex4(C1)}</div></div>
        <div class="speck-cell"><div class="speck-k">PAIR 2 (P₂ → C₂)</div><div class="speck-v">${hex4(P2)} → ${hex4(C2)}</div></div>
        <div class="speck-cell"><div class="speck-k">PAIR-1 HITS</div><div class="speck-v">${st.stage >= 2 ? st.candidates.length : '—'}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">KEYS (k₁, k₂)</div><div class="speck-v">${breached ? `${h3(k1)}, ${h3(k2)}` : 'DEDUCE'}</div></div>
      </div>
      ${shortlistHtml}
      <div class="deduce-row">
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnMitm1">1. FWD TABLE (4096)</button>
          <button class="btn-amber-sm" id="btnMitm2" ${st.stage < 1 ? 'disabled' : ''}>2. BWD SWEEP</button>
          <button class="btn-amber-sm" id="btnMitm3" ${st.stage < 2 ? 'disabled' : ''}>3. TEST PAIR 2</button>
        </div>
        <div style="display:flex;gap:5px;align-items:center;">
          <input id="inpMitmK1" class="deduce-input" placeholder="k1 0x..." value="${breached ? h3(k1) : (st.guessK1 || '')}" style="width:74px;" />
          <input id="inpMitmK2" class="deduce-input" placeholder="k2 0x..." value="${breached ? h3(k2) : (st.guessK2 || '')}" style="width:74px;" />
          <button class="btn-primary-sm" id="btnMitmLock">${breached ? 'NEXT: LINEAR ▸' : 'VERIFY KEYS'}</button>
        </div>
      </div>
    `;
    $('inpMitmK1').addEventListener('input', e => { st.guessK1 = e.target.value; });
    $('inpMitmK2').addEventListener('input', e => { st.guessK2 = e.target.value; });
    $('btnMitm1').addEventListener('click', () => {
      st.stage = Math.max(st.stage, 1);
      audio.playClick(520, 0.1);
      logTerminal(`> Built forward table: 4,096 encryptions E_k1(${hex4(P1)}) → ${fwdDistinct} unique middle states.`);
      renderAll();
    });
    $('btnMitm2').addEventListener('click', () => {
      const atk = mitmAttack(P1, C1, P2, C2);
      st.candidates = atk.candidates;
      st.stage = Math.max(st.stage, 2);
      audio.playClick(640, 0.12);
      logTerminal(`> Swept 4,096 backward decryptions D_k2(${hex4(C1)}) → ${atk.candidates.length} middle-value collisions (expected ≈ 256). Test Pair 2 to kill the flukes!`);
      renderAll();
    });
    $('btnMitm3').addEventListener('click', () => {
      const atk = mitmAttack(P1, C1, P2, C2);
      st.candidates = atk.candidates;
      const real = atk.candidates.find(cd => cd.k1 === k1 && cd.k2 === k2);
      const decoys = atk.candidates.filter(cd => cd.k1 !== k1 || cd.k2 !== k2).slice(0, 4);
      const list = [decoys[0], decoys[1], real, decoys[2], decoys[3]].filter(Boolean).map(cd => ({
        ...cd, out2: nanoEncrypt(nanoEncrypt(P2, cd.k1), cd.k2)
      }));
      st.shortlist = list;
      st.stage = 3;
      audio.playClick(740, 0.14);
      logTerminal(`> Tested all ${atk.candidates.length} Pair-1 hits against Pair 2 (${hex4(P2)} → ${hex4(C2)}). Inspect the shortlist above and enter the unique matching (k₁, k₂)!`);
      renderAll();
    });
    $('btnMitmLock').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'linear'); return; }
      const g1 = parseInt(($('inpMitmK1').value || '').trim().replace(/^0x/i, ''), 16);
      const g2 = parseInt(($('inpMitmK2').value || '').trim().replace(/^0x/i, ''), 16);
      if (g1 === k1 && g2 === k2) {
        markBreached('mitm', { queries: 4349, ops: 8200, lines: 18 });
        logTerminal([`> Verified k₁ = ${h3(k1)}, k₂ = ${h3(k2)} on both known pairs!`, `> [MEET-IN-THE-MIDDLE BREACHED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> (${Number.isNaN(g1) ? '?' : h3(g1)}, ${Number.isNaN(g2) ? '?' : h3(g2)}) does not match both pairs. Compare E_k2(E_k1(P₂)) against ${hex4(C2)} in the table!`);
      }
      renderAll();
    });
  } else if (id === 'wiener') {
    const { N, e, d, p, rows, terms } = c.data;
    const st = appState.wiener;
    const shownRows = st.expanded || breached ? rows.slice(1, 9) : [];
    const tableHtml = shownRows.length
      ? `<table class="ac-table" style="margin:4px 0;">
          <tr><th>#</th><th>k/d</th><th>rem</th><th>s = N−φ+1</th><th>√Δ (exact?)</th></tr>
          ${shownRows.map(r => `<tr data-w-idx="${r.i}" style="cursor:pointer;${st.pickedIdx === r.i ? 'background:rgba(255,176,32,.14)' : ''}">
            <th>${r.i}</th>
            <td style="color:var(--amber);font-weight:700">${r.k}/${r.d}</td>
            <td>${r.rem === null ? '—' : r.rem}</td>
            <td>${r.s === null ? '—' : r.s.toLocaleString()}</td>
            <td>${r.sqrtApprox === null ? '—' : (r.square ? `${Number(r.root).toLocaleString()} (EXACT)` : `${r.sqrtApprox.toFixed(2)}…`)}</td>
          </tr>`).join('')}
        </table>
        <div class="mono-dim">Find the convergent with rem = 0 and EXACT √Δ, then compute p = (s − √Δ) / 2 yourself!</div>`
      : `<div class="mono-dim">Step 1 expands e/N with Euclid's quotients to reveal its continued-fraction convergents k/d.</div>`;
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">RSA MODULUS N</div><div class="speck-v">${N.toLocaleString()}</div></div>
        <div class="speck-cell"><div class="speck-k">PUBLIC EXPONENT e</div><div class="speck-v">${e.toLocaleString()}</div></div>
        <div class="speck-cell"><div class="speck-k">CF QUOTIENTS</div><div class="speck-v">${st.expanded || breached ? `[${terms.slice(0, 8).join(', ')}…]` : 'EXPAND'}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">SECRET (d, p)</div><div class="speck-v">${breached ? `${d}, ${p.toLocaleString()}` : 'DEDUCE'}</div></div>
      </div>
      ${tableHtml}
      <div class="deduce-row">
        <button class="btn-amber-sm" id="btnWienerExp">1. EXPAND e/N CONVERGENTS</button>
        <div style="display:flex;gap:5px;align-items:center;">
          <input id="inpWienerD" class="deduce-input" placeholder="d = ?" value="${breached ? d : (st.guessD || '')}" style="width:68px;" />
          <input id="inpWienerP" class="deduce-input" placeholder="p = ?" value="${breached ? p : (st.guessP || '')}" style="width:94px;" />
          <button class="btn-primary-sm" id="btnWienerLock">${breached ? 'NEXT: ECDSA ▸' : '2. VERIFY (d, p)'}</button>
        </div>
      </div>
    `;
    $('inpWienerD').addEventListener('input', ev => { st.guessD = ev.target.value; });
    $('inpWienerP').addEventListener('input', ev => { st.guessP = ev.target.value; });
    $('btnWienerExp').addEventListener('click', () => {
      st.expanded = true;
      audio.playClick(600, 0.12);
      logTerminal(`> Continued fraction of e/N: [${terms[0]}; ${terms.slice(1, 9).join(', ')}, …]. Inspect the table for rem = 0 and exact √Δ, then compute p = (s − √Δ)/2.`);
      renderAll();
    });
    dock.querySelectorAll('[data-w-idx]').forEach(tr => {
      tr.addEventListener('click', () => {
        st.pickedIdx = Number(tr.dataset.wIdx);
        audio.playClick(520, 0.06);
        renderAll();
      });
    });
    $('btnWienerLock').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'ecdsa'); return; }
      if (!st.expanded) { audio.playSpark(2); logTerminal('> Expand e/N first!'); return; }
      const gd = Number.parseInt(($('inpWienerD').value || '').replace(/[\s,]/g, ''), 10);
      const gp = Number.parseInt(($('inpWienerP').value || '').replace(/[\s,]/g, ''), 10);
      const okP = gp === p || (gp > 1 && gp < N && N % gp === 0);
      if (gd === d && okP) {
        markBreached('wiener', { queries: 8, ops: 60, lines: 24 });
        logTerminal([`> Wiener convergent #7 confirmed: d = ${d}, p = ${p.toLocaleString()}, q = ${(N / p).toLocaleString()}!`, `> [WIENER'S FRACTION BREACHED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> Check convergent #7 (k/d = 229/263): compute p = (s − √Δ) / 2 using s and √Δ from the table!`);
      }
      renderAll();
    });
  } else if (id === 'bleich') {
    const { n, B, m, message } = c.data;
    const st = appState.bleich;
    if (!st.M) st.M = [[2 * B, 3 * B - 1]];
    const [a, b] = breached ? [m, m] : st.M[0];
    const width = b - a + 1;
    const pinned = width <= 1;
    const hexBlock = v => v.toString(16).toUpperCase().padStart(12, '0').match(/../g).join(' ');
    const runRounds = count => {
      c.data.resetQueries();
      for (let i = 0; i < count; i++) {
        if (st.M.length === 1 && st.M[0][0] === st.M[0][1]) break;
        const res = bbFindNextS(st.M, st.s, n, B, c.data.conforming);
        st.s = res.s;
        st.lastStep = res.step;
        st.M = bbNarrow(st.M, st.s, n, B);
        st.rounds++;
      }
      st.queries += c.data.queryCount();
      const [na, nb] = st.M[0];
      const nw = nb - na + 1;
      audio.playClick(nw <= 1 ? 820 : 540 + Math.min(240, st.rounds * 12), 0.1);
      logTerminal(nw <= 1
        ? `> Round ${st.rounds} (${st.lastStep}, s=${st.s}): INTERVAL PINNED! m = ${na} = ${hexBlock(na)} (${st.queries} oracle queries). Decode the ASCII bytes after 00!`
        : `> Round ${st.rounds} (${st.lastStep}, s=${st.s}): [a, b] narrowed to width ${nw.toLocaleString()} (${st.queries} total oracle queries).`);
      renderAll();
    };
    dock.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">ROUND / STEP</div><div class="speck-v">${st.rounds} · ${st.lastStep}</div></div>
        <div class="speck-cell"><div class="speck-k">ORACLE QUERIES</div><div class="speck-v">${breached ? 689 : st.queries}</div></div>
        <div class="speck-cell"><div class="speck-k">INTERVAL WIDTH</div><div class="speck-v" style="color:${pinned ? 'var(--emerald)' : 'var(--amber)'}">${width.toLocaleString()}</div></div>
        <div class="speck-cell ${breached ? 'breached' : 'key-cell'}"><div class="speck-k">PLAINTEXT</div><div class="speck-v">${breached ? `"${message}"` : pinned ? 'DECODE HEX' : 'SQUEEZE [a,b]'}</div></div>
      </div>
      <div class="eq-box" style="margin:4px 0;font-size:11px;">
        a = ${hexBlock(a)} &nbsp;·&nbsp; b = ${hexBlock(b)}
        ${pinned ? '<br/><strong style="color:var(--emerald)">PINNED (00 02 | PS | 00 | MESSAGE) — convert the final ASCII bytes after 00!</strong>' : ''}
      </div>
      <div class="deduce-row">
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button class="btn-amber-sm" id="btnBb1" ${pinned ? 'disabled' : ''}>STEP ORACLE</button>
          <button class="btn-amber-sm" id="btnBb5" ${pinned ? 'disabled' : ''}>+5 ROUNDS</button>
        </div>
        <div style="display:flex;gap:5px;align-items:center;">
          <input id="inpBbMsg" class="deduce-input" placeholder="ASCII msg" value="${breached ? message : (st.guessMsg || '')}" style="width:94px;" />
          <button class="btn-primary-sm" id="btnBbLock">${breached ? 'NEXT: ECC ▸' : 'SUBMIT MESSAGE'}</button>
        </div>
      </div>
    `;
    $('inpBbMsg').addEventListener('input', ev => { st.guessMsg = ev.target.value; });
    $('btnBb1').addEventListener('click', () => runRounds(1));
    $('btnBb5').addEventListener('click', () => runRounds(5));
    $('btnBbLock').addEventListener('click', () => {
      if (breached) { switchContract(nextId || 'ecc'); return; }
      if (!pinned) { audio.playSpark(2); logTerminal('> Squeeze the interval [a, b] down to width 1 first!'); return; }
      const g = ($('inpBbMsg').value || '').trim().toUpperCase();
      if (g === message) {
        markBreached('bleich', { queries: st.queries || 689, ops: 800, lines: 27 });
        logTerminal([`> Decoded PKCS#1 v1.5 payload "${message}" from 00 02 5C 00 4F 4B in ${st.queries} oracle queries!`, `> [BLEICHENBACHER ORACLE BREACHED]`]);
      } else {
        audio.playSpark(4);
        logTerminal(`> "${g || '?'}" doesn't match the ASCII bytes after 00 in ${hexBlock(a)} (0x4F = 79, 0x4B = 75). Check the ASCII primer!`);
      }
      renderAll();
    });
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
      { title: `CRIB_ALIGN ("${crib}")`, meta: breached ? `${hex2(c.data.cipher[0])} ⊕ ${hex2(crib.charCodeAt(0))} = ${hex2(c.data.secretKey)}` : `Align C[0] ⊕ MASK == '${crib}'`, state: breached ? 'locked' : 'active' },
      { title: `XOR_MASK(${hex2(appState.xor.mask)})`, meta: `bin: ${bin8(appState.xor.mask)}`, state: breached ? 'locked' : 'active' },
      { title: 'ASCII_DECODER', meta: breached ? `${c.data.plaintext} ✓` : 'Awaiting clear signal', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'stream') {
    nodes = [
      { title: 'TWIN_HELIX_DEMUX', meta: appState.stream.isSplit ? 'EVEN & ODD split ✓' : 'Split alternating bytes', state: appState.stream.isSplit ? 'locked' : 'active' },
      { title: `EVEN_MASK (${hex2(appState.stream.k0)})`, meta: appState.stream.k0 === c.data.k0 ? `K0 = ${hex2(c.data.k0)} ✓` : 'Tune K0 so C[0]⊕K0 = "M"', state: appState.stream.k0 === c.data.k0 ? 'locked' : '' },
      { title: `ODD_MASK (${hex2(appState.stream.k1)})`, meta: appState.stream.k1 === c.data.k1 ? `K1 = ${hex2(c.data.k1)} ✓` : 'Tune K1 so C[1]⊕K1 = "E"', state: appState.stream.k1 === c.data.k1 ? 'locked' : '' },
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
      { title: 'SCORE_ACCUMULATOR', meta: n > 0 ? `Max tower score: ${maxS}/${n}` : 'Count Δx₁ == 0x8000', state: n >= 32 ? 'locked' : '' },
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
      { title: 'SILHOUETTE_RENDER', meta: appState.ecb.clustered || breached ? 'Read 3D 4×4 silhouette!' : 'Map minority block -> "#"', state: appState.ecb.clustered || breached ? 'locked' : '' },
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
      { title: 'BYPASS_CURVE_CHECK', meta: 'Add/double formulas never use b', state: 'locked' },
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
  } else if (id === 'mitm') {
    const st = appState.mitm;
    nodes = [
      { title: 'BUILD_FWD_TABLE', meta: '4,096 encryptions E_k1(P₁)', state: st.stage >= 1 || breached ? 'locked' : 'active' },
      { title: 'SWEEP_BWD_KEYS', meta: '4,096 decryptions D_k2(C₁)', state: st.stage >= 2 || breached ? 'locked' : 'active' },
      { title: 'FILTER_PAIR_2', meta: 'Eliminate ~256 false positives', state: st.stage >= 3 || breached ? 'locked' : '' },
      { title: 'LOCK_KEY_PAIR', meta: breached ? 'k₁=0x5A3, k₂=0xC17 ✓' : 'Verify unique survivor', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'wiener') {
    const exp = appState.wiener.expanded || breached;
    nodes = [
      { title: 'EUCLID_QUOTIENTS', meta: 'Continued fraction of e/N', state: exp ? 'locked' : 'active' },
      { title: 'CONVERGENT_TEST', meta: 'Check (e·d − 1) mod k == 0', state: exp ? 'locked' : 'active' },
      { title: 'QUADRATIC_DISC', meta: 'Find exact integer √(s² − 4N)', state: breached ? 'locked' : exp ? 'active' : '' },
      { title: 'FACTOR_N', meta: breached ? 'd=263, p=1,048,601 ✓' : 'p = (s − √Δ) / 2', state: breached ? 'locked' : '' }
    ];
  } else if (id === 'bleich') {
    const st = appState.bleich;
    const pinned = breached || (st.M && st.M[0][0] === st.M[0][1]);
    nodes = [
      { title: 'BLIND_RSA_MUL', meta: 'Send c · sᵉ mod n (m·s)', state: st.rounds > 0 || breached ? 'locked' : 'active' },
      { title: 'ORACLE_00_02', meta: '2B ≤ m·s mod n < 3B?', state: st.rounds > 0 || breached ? 'locked' : 'active' },
      { title: 'NARROW_INTERVAL', meta: 'Step 2c/3 halves [a, b]', state: pinned ? 'locked' : '' },
      { title: 'DECODE_PKCS1', meta: breached ? '00 02 5C 00 4F 4B → "OK" ✓' : 'Read ASCII after 00', state: breached ? 'locked' : '' }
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
      const node = nodes[idx];
      logTerminal(`> [PIPELINE STEP ${idx + 1}] ${node.title}: ${node.meta} — use the instruments below or write Python 3 to deduce the answer.`);
      if (mode === 'stream' && idx === 0) $('btnStreamSplit')?.click();
      else if (mode === 'carry' && idx === 1) selectCarryBit((appState.carry.probeBit + 1) % 8);
      else if ((mode === 'speck' || mode === 'daily') && idx === 1) $('btnSpeckPre')?.click();
      else if (mode === 'trail' && idx <= 1) fireTrailBatch(16);
      else if (mode === 'walsh' && idx === 1) advanceWalshStage(1);
      else if (mode === 'walsh' && idx === 2) advanceWalshStage(2);
      else if (mode === 'cpa' && idx <= 2) $('btnCpaScan')?.click();
      else if (mode === 'ecb' && idx <= 1) $('btnEcbCluster')?.click();
      else if (mode === 'integral' && idx <= 1) $('btnIntSweep')?.click();
      else if (mode === 'sattrail' && idx <= 1) $('btnSatSweep')?.click();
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
  const viewportPane = document.querySelector('.panel-viewport');
  const probeDock = $('probeDock');
  const workbenchPane = document.querySelector('.panel-workbench');
  const patchView = $('patchbayView');
  const pyView = $('pythonView');

  appEl.classList.toggle('cinema-mode', appState.cinemaMode && !isCompact);
  appEl.classList.toggle('mobile-cinema', appState.cinemaMode && isCompact);
  appEl.dataset.mtab = appState.mobileTab;
  $('btnCinema').classList.toggle('active-cinema', appState.cinemaMode);

  if (!isCompact) {
    viewportPane.classList.remove('hidden');
    paperPane.classList.toggle('hidden', appState.cinemaMode);
    workbenchPane.classList.toggle('hidden', appState.cinemaMode);
    probeDock.classList.remove('hidden');
    if (!appState.cinemaMode) {
      patchView.classList.toggle('hidden', appState.workbenchMode !== 'patchbay');
      pyView.classList.toggle('hidden', appState.workbenchMode !== 'python');
    }
  } else if (appState.cinemaMode) {
    viewportPane.classList.remove('hidden');
    probeDock.classList.add('hidden');
    paperPane.classList.add('hidden');
    workbenchPane.classList.add('hidden');
  } else {
    const hideViewport = appState.mobileTab === 'paper' || appState.mobileTab === 'python';
    viewportPane.classList.toggle('hidden', hideViewport);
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
  } else if (id === 'mitm') {
    env = {
      P1: c.data.P1, C1: c.data.C1, P2: c.data.P2, C2: c.data.C2,
      oracle: {
        submit: (g1, g2) => {
          oracleQueries = 4349;
          submittedValue = `(${g1}, ${g2})`;
          if ((g1 & 0xfff) === c.data.k1 && (g2 & 0xfff) === c.data.k2) submittedCorrect = true;
        }
      }
    };
  } else if (id === 'wiener') {
    env = {
      N: c.data.N, e: c.data.e,
      oracle: {
        submit: (gd, gp) => {
          oracleQueries = 8;
          submittedValue = `d=${gd}, p=${gp}`;
          if (gd === c.data.d && (gp === c.data.p || gp === c.data.q)) submittedCorrect = true;
        }
      }
    };
  } else if (id === 'bleich') {
    c.data.resetQueries();
    env = {
      n: c.data.n, e: c.data.e, c: c.data.c, k: c.data.k,
      oracle: {
        conforming: s => c.data.conforming(s),
        queries: () => c.data.queryCount(),
        submit: gm => {
          oracleQueries = c.data.queryCount();
          submittedValue = String(gm);
          if (gm === c.data.m || String(gm).trim().toUpperCase() === c.data.message) submittedCorrect = true;
        }
      }
    };
  }

  const finish = res => {
  $('termOpCount').textContent = `OPS: ${res.ops}`;

  if (!res.ok) {
    audio.playSpark(4);
    logTerminal([...res.logs, ...String(res.error).split('\n').map((l, i) => (i === 0 ? `> [PYTHON ERROR] ${l}` : `  ${l}`))], true);
    return;
  }

  const out = [...res.logs];
  if (submittedCorrect) {
    markBreached(id, { queries: Math.max(1, oracleQueries), ops: res.ops, lines: res.lines }, true);
    const stars = getOpStars(id, appState.solved, appState.mastery);
    out.push(`> [VERIFIED] ${c.code} BREACHED via Python 3 (${res.ops} ops, ${res.lines} lines) · MASTERY: ${renderStarsText(stars)}`);
  } else {
    audio.playSpark(3);
    out.push(`> Script finished (${res.ops} ops). Submitted: ${submittedValue === null ? 'none' : submittedValue} — vault still sealed.`);
  }
  logTerminal(out, true);
  renderAll();
  };

  if (appState.pyEngine === 'cpython') {
    $('btnRunPy').disabled = true;
    if (!isFullPythonLoaded()) logTerminal(['> Loading full CPython (Pyodide) — first time only…'], true);
    runFullPython(code, env, { onStatus: msg => logTerminal(`> ${msg}`) })
      .then(finish)
      .catch(err => finish({ ok: false, logs: [], ops: 0, lines: 0, error: String(err?.message || err) }))
      .finally(() => { $('btnRunPy').disabled = false; });
  } else {
    finish(runPythonExploit(code, env));
  }
}

function switchContract(id) {
  music.setContext(musicContextFor(id));
  Object.keys(failCounts).forEach(k => { if (k !== id) delete failCounts[k]; });
  document.getElementById('coachToast')?.classList.add('hidden');
  appState.contractId = id;
  appState.hintLevel = 0;
  $('breachToast').classList.add('hidden');
  const c = getContract(id);
  scene3d.setMode(c?.baseMode || id);
  const buf = appState.pythonBuffers[id] || buildChallengeScaffold(c.starterPython);
  appState.pythonBuffers[id] = buf;
  const isRef = buf.trim() === c.starterPython.trim();
  appState.challengeMode = !isRef;
  $('pythonEditor').value = buf;
  $('pyModeBadge').textContent = isRef ? 'PY3 · SOLUTION' : 'PY3 · CHALLENGE';
  logTerminal([
    `> DEPLOYED: ${c.code} // ${c.name} (${c.district})`,
    `> GOAL: ${c.objective}`,
    `> Observe the 3D instrument, deduce your answer below, or code it in PYTHON 3.`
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
$('btnDuel')?.addEventListener('click', () => duelModal.open());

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
  const topicMap = { xor: 'bits', stream: 'stream', carry: 'carries', ecb: 'modes', speck: 'speck', cbc: 'modes', daily: 'speck', trail: 'multiround', mitm: 'mitm', bayes: 'bayes', walsh: 'walsh', linear: 'linear', cpa: 'cpa', lattice: 'lattice', bsgs: 'bsgs', fermat: 'rsa', wiener: 'wiener', ecdsa: 'ecdsa', integral: 'integral', pohlig: 'pohlig', hastad: 'hastad', bleich: 'bleich', timing: 'timing', lwe: 'lwe', hnp: 'hnp', ecc: 'ecc', sattrail: 'sattrail', lean: 'lean', bellcore: 'bellcore', audit: 'audit' };
  codex.open(topicMap[getEffectiveMode(appState.contractId)] || 'bits', appState.paperMode === 'rigour' ? 'rigour' : 'intuition', appState.solved);
});
function openAcademy() {
  const prog = loadCheckProgress();
  const g = getGuidedNext();
  const next = g.type === 'primer' ? g.id : (ACADEMY_ORDER.find(pid => !isPrimerComplete(pid, prog)) || 'beyond');
  codex.open(next, 'intuition', appState.solved);
}
$('btnAcademy').addEventListener('click', openAcademy);
$('btnGuideAcademy')?.addEventListener('click', openAcademy);
appState.pyEngine = (() => { try { return localStorage.getItem('nullspace_pyengine') || 'fast'; } catch { return 'fast'; } })();
function renderPyEngine() {
  const b = $('btnPyEngine');
  if (!b) return;
  b.textContent = appState.pyEngine === 'cpython' ? 'ENGINE: CPYTHON' : 'ENGINE: FAST';
  b.classList.toggle('active', appState.pyEngine === 'cpython');
}
$('btnPyEngine')?.addEventListener('click', () => {
  appState.pyEngine = appState.pyEngine === 'cpython' ? 'fast' : 'cpython';
  try { localStorage.setItem('nullspace_pyengine', appState.pyEngine); } catch {}
  renderPyEngine();
  audio.playClick(appState.pyEngine === 'cpython' ? 760 : 480, 0.08);
  logTerminal(appState.pyEngine === 'cpython'
    ? ['> ENGINE: full CPython 3.13 (Pyodide). Arbitrary-size integers, the full standard library. ~10 MB download on first run, cached afterwards.']
    : ['> ENGINE: FAST in-browser Python subset (instant, works offline; integers exact up to 2^53).']);
});
renderPyEngine();
$('btnRevealHint').addEventListener('click', () => {
  if (appState.hintLevel < 3 && getContract(appState.contractId)?.isDuel) duelHintsUsed++;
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
  if (tgt && tgt.startsWith('primer:')) codex.open(tgt.slice(7), 'intuition', appState.solved);
  else if (tgt && tgt !== 'ops' && CONTRACTS[tgt]) switchContract(tgt);
  else opsModal.open(appState, DAILY_CONTRACT);
});
$('btnDismissGuide').addEventListener('click', () => {
  appState.guideDismissed = true;
  try { localStorage.setItem('nullspace_guide_done', '1'); } catch {}
  $('firstPlayGuide').classList.add('hidden');
  audio.playClick(500, 0.06);
});

// 4-Bus Audio Mixer Popover
function positionMixPopover() {
  const pop = $('mixPopover');
  const anchor = $('btnMix');
  if (!pop || !anchor) return;
  const r = anchor.getBoundingClientRect();
  const top = Math.min(window.innerHeight - 260, Math.max(8, Math.round(r.bottom + 6)));
  pop.style.top = `${top}px`;
}
function closeMixPopover() {
  $('mixPopover')?.classList.add('hidden');
}
$('btnMix').addEventListener('click', e => {
  e.stopPropagation();
  const pop = $('mixPopover');
  const opening = pop.classList.contains('hidden');
  pop.classList.toggle('hidden');
  if (opening) positionMixPopover();
  audio.playClick(540, 0.06);
});
$('btnMixClose')?.addEventListener('click', () => {
  closeMixPopover();
  audio.playClick(420, 0.05);
});
document.addEventListener('click', e => {
  const pop = $('mixPopover');
  if (!pop || pop.classList.contains('hidden')) return;
  if (!pop.contains(e.target) && e.target !== $('btnMix')) closeMixPopover();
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
  const def = { mixScore: 60, mixDrone: 65, mixArp: 70, mixRain: 45, mixSfx: 85 };
  music.setVolume(0.6);
  Object.entries(def).forEach(([id, v]) => { $(id).value = v; $(id + 'V').textContent = `${v}%`; });
  audio.setMix({ drone: 0.65, arp: 0.7, rain: 0.45, sfx: 0.85 });
});
$('mixScore').addEventListener('input', e => {
  const v = Number(e.target.value);
  $('mixScoreV').textContent = `${v}%`;
  music.setVolume(v / 100);
});
music.onChange = ({ playing, mood, title, canSkip }) => {
  const mEl = $('mixNowMood'), tEl = $('mixNowTitle'), nEl = $('btnMixNext');
  if (mEl) mEl.textContent = playing ? `NOW · ${mood.toUpperCase()}` : 'SCORE';
  if (tEl) tEl.textContent = playing && title ? title : 'STANDBY · PRESS SYNTH';
  if (nEl) nEl.disabled = !canSkip;
};
$('btnMixNext').addEventListener('click', () => {
  music.skip();
  audio.playClick(620, 0.05);
});
$('btnSynth').addEventListener('click', () => {
  const on = audio.toggle();
  music.setEnabled(on);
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
  $('pyModeBadge').textContent = 'PY3 · CHALLENGE';
  audio.playClick(640, 0.08);
  logTerminal(`> [CHALLENGE MODE] Reset to blank # TODO scaffold. Write real Python 3 to breach ${c.code}!`);
});
$('btnResetPy').addEventListener('click', () => {
  appState.challengeMode = false;
  appState.pythonBuffers[appState.contractId] = getContract(appState.contractId).starterPython;
  $('pythonEditor').value = appState.pythonBuffers[appState.contractId];
  $('pyModeBadge').textContent = 'PY3 · SOLUTION';
  audio.playClick(300, 0.07);
  logTerminal(`> [WORKED SOLUTION LOADED] Study how the math translates into real Python 3, then try coding it yourself!`);
});
$('pythonEditor').addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); executePython(); }
});
document.querySelectorAll('.mnav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    appState.cinemaMode = false;
    appState.mobileTab = btn.dataset.mtab;
    if (btn.dataset.mtab === 'patchbay' || btn.dataset.mtab === 'python') appState.workbenchMode = btn.dataset.mtab;
    audio.playClick(500, 0.05);
    renderAll();
  });
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMixPopover(); return; }
  if (document.activeElement === $('pythonEditor')) return;
  if (e.key === 'f' || e.key === 'F') { appState.cinemaMode = !appState.cinemaMode; renderAll(); }
  else if (e.key === 'm' || e.key === 'M') $('btnSynth').click();
});
window.addEventListener('resize', () => {
  syncLayoutModes();
  if (!$('mixPopover')?.classList.contains('hidden')) positionMixPopover();
  scene3d.resize();
});

const initialForge = decodeForgePayload(window.location.hash);
const initialDuel = decodeDuel(window.location.hash);
if (initialDuel) {
  switchContract('xor');
  duelModal.openWithDuel(initialDuel);
} else if (initialForge) {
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
