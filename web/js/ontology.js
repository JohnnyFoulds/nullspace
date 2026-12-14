// NULLSPACE // Formal Cryptanalysis Taxonomy, Prerequisite Graph & 3-Star Mastery Engine

export const PILLARS = {
  FOUNDATIONS: { id: 'FOUNDATIONS', label: 'Foundations', short: 'FOUND', color: '#00F0FF', desc: 'Bits, Hex, XOR, Streams, Modular Clocks' },
  SYMMETRIC: { id: 'SYMMETRIC', label: 'Symmetric & ARX', short: 'SYMM', color: '#FFB020', desc: 'ECB/CBC, Speck32/64, Differential, Linear, Integral, Bayes, FWHT' },
  PUBLIC_KEY: { id: 'PUBLIC_KEY', label: 'Public-Key & ECC', short: 'PUBKEY', color: '#A78BFA', desc: 'Discrete Log (BSGS), RSA Factoring, ECDSA Nonce Reuse' },
  LATTICE_PQC: { id: 'LATTICE_PQC', label: 'Lattices & PQC', short: 'LATTICE', color: '#10B981', desc: 'LLL Basis Reduction, Shortest Vector, Post-Quantum' },
  HARDWARE_RESEARCH: { id: 'HARDWARE_RESEARCH', label: 'Side-Channel & Audit', short: 'HW/LAB', color: '#F43F5E', desc: 'CHES Power CPA, Bellcore Faults, Empirical Paper Audits' }
};

export const TIERS = {
  0: { id: 0, code: 'T0', label: 'INITIATE', color: '#00F0FF' },
  1: { id: 1, code: 'T1', label: 'ANALYST', color: '#38BDF8' },
  2: { id: 2, code: 'T2', label: 'OPERATIVE', color: '#FFB020' },
  3: { id: 3, code: 'T3', label: 'PHANTOM', color: '#A78BFA' },
  4: { id: 4, code: 'T4', label: 'ARCHITECT', color: '#10B981' }
};

// Ontology metadata for every campaign operation (curriculum graph + taxonomy classification)
export const OP_TAXONOMY = {
  xor:      { pillar: 'FOUNDATIONS',       tier: 0, requires: [],                   teaches: ['bits', 'xor'] },
  stream:   { pillar: 'FOUNDATIONS',       tier: 0, requires: ['xor'],              teaches: ['stream'] },
  carry:    { pillar: 'FOUNDATIONS',       tier: 1, requires: ['xor'],              teaches: ['mod', 'carries'] },
  ecb:      { pillar: 'SYMMETRIC',         tier: 1, requires: ['xor'],              teaches: ['modes'] },
  speck:    { pillar: 'SYMMETRIC',         tier: 1, requires: ['stream', 'carry'],  teaches: ['rotate', 'speck'] },
  cbc:      { pillar: 'SYMMETRIC',         tier: 2, requires: ['ecb'],              teaches: ['modes'] },
  trail:    { pillar: 'SYMMETRIC',         tier: 2, requires: ['speck'],            teaches: ['multiround'] },
  mitm:     { pillar: 'SYMMETRIC',         tier: 2, requires: ['cbc'],              teaches: ['mitm'] },
  linear:   { pillar: 'SYMMETRIC',         tier: 2, requires: ['speck'],            teaches: ['linear'] },
  bsgs:     { pillar: 'PUBLIC_KEY',        tier: 2, requires: ['carry'],            teaches: ['bsgs'] },
  fermat:   { pillar: 'PUBLIC_KEY',        tier: 2, requires: ['carry'],            teaches: ['rsa'] },
  wiener:   { pillar: 'PUBLIC_KEY',        tier: 3, requires: ['fermat'],           teaches: ['wiener'] },
  ecdsa:    { pillar: 'PUBLIC_KEY',        tier: 2, requires: ['bsgs'],             teaches: ['ecdsa'] },
  timing:   { pillar: 'HARDWARE_RESEARCH', tier: 2, requires: ['cbc'],              teaches: ['timing'] },
  integral: { pillar: 'SYMMETRIC',         tier: 3, requires: ['trail', 'linear'],  teaches: ['integral'] },
  bayes:    { pillar: 'SYMMETRIC',         tier: 3, requires: ['trail'],            teaches: ['bayes'] },
  pohlig:   { pillar: 'PUBLIC_KEY',        tier: 3, requires: ['bsgs'],             teaches: ['pohlig'] },
  hastad:   { pillar: 'PUBLIC_KEY',        tier: 3, requires: ['fermat'],           teaches: ['hastad'] },
  bleich:   { pillar: 'PUBLIC_KEY',        tier: 3, requires: ['hastad', 'cbc'],    teaches: ['bleich'] },
  ecc:      { pillar: 'PUBLIC_KEY',        tier: 3, requires: ['pohlig', 'ecdsa'],  teaches: ['ecc'] },
  cpa:      { pillar: 'HARDWARE_RESEARCH', tier: 3, requires: ['timing', 'bayes'],  teaches: ['cpa'] },
  bellcore: { pillar: 'HARDWARE_RESEARCH', tier: 3, requires: ['fermat'],           teaches: ['bellcore'] },
  lattice:  { pillar: 'LATTICE_PQC',       tier: 3, requires: ['bsgs'],             teaches: ['lattice'] },
  lwe:      { pillar: 'LATTICE_PQC',       tier: 4, requires: ['lattice'],          teaches: ['lwe'] },
  hnp:      { pillar: 'LATTICE_PQC',       tier: 4, requires: ['lattice', 'ecdsa'], teaches: ['hnp'] },
  sattrail: { pillar: 'SYMMETRIC',         tier: 4, requires: ['trail', 'integral'],teaches: ['sattrail'] },
  walsh:    { pillar: 'SYMMETRIC',         tier: 4, requires: ['bayes', 'linear'],  teaches: ['walsh'] },
  audit:    { pillar: 'HARDWARE_RESEARCH', tier: 4, requires: ['trail', 'bayes'],   teaches: ['audit'] },
  lean:     { pillar: 'HARDWARE_RESEARCH', tier: 4, requires: ['walsh', 'audit'],   teaches: ['lean'] }
};

/**
 * Evaluates 0..3 Mastery Stars for an operation:
 *   1 star: Breached via any mode
 *   2 stars: Breached via real Python 3 execution
 *   3 stars: Breached within Pareto optimal ops/queries budget
 */
export function getOpStars(opId, solvedMap, masteryMap) {
  const m = masteryMap?.[opId];
  const breached = Boolean(solvedMap?.[opId] || m?.breached);
  if (!breached) return 0;
  let stars = 1;
  if (m?.coded) stars++;
  if (m?.pareto) stars++;
  return stars;
}

export function renderStarsText(count) {
  return '★'.repeat(count) + '☆'.repeat(3 - count);
}

/**
 * Picks the smartest next recommended operation based on solved progress and prerequisites.
 */
export function getRecommendedNextOp(contractOrder, solvedMap) {
  // First pass: unsolved op whose prerequisites are ALL satisfied (lowest tier first)
  const candidates = contractOrder
    .filter(id => !solvedMap[id])
    .map(id => {
      const meta = OP_TAXONOMY[id] || { tier: 2, requires: [] };
      const ready = meta.requires.every(req => Boolean(solvedMap[req]));
      return { id, tier: meta.tier, ready };
    });

  const readyOps = candidates.filter(c => c.ready).sort((a, b) => a.tier - b.tier);
  if (readyOps.length) return readyOps[0].id;
  return candidates.length ? candidates[0].id : contractOrder[0];
}
