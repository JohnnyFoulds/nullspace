// NULLSPACE // Full 29-Contract Cyberpunk Real-Math Campaign + Daily Zero-Day Bounty
// Progression: Book 0 (Elements of Arithmetic) -> Mathemagics -> Book I (Mathematical Foundations)
// -> Paper 1 (4-Round Speck32/64 Bayes) -> Paper 2 (Seed 79500 FWHT XOR-Convolution).

import {
  speck32Round,
  generateSpeck2Pairs,
  generateBayesChannels,
  buildWalshVaultProblem,
  generateDailyBounty,
  LINEAR_SBOX,
  computeLAT,
  generateLinearSamples,
  CPA_SBOX,
  generateCPATraces,
  modPow,
  buildBellcoreFaultProblem,
  auditSpeck2Preprint,
  buildEcbGhostProblem,
  buildCbcOracleProblem,
  buildFermatRsaProblem,
  buildEcdsaNonceReuseProblem,
  buildIntegralZeroProblem,
  buildPohligHellmanProblem,
  buildHastadRsaProblem,
  buildTimingOracleProblem,
  buildToyLweProblem,
  buildBiasedNonceHnpProblem,
  buildInvalidCurveProblem,
  buildSatTrailProblem,
  verifyPaper2Theorems,
  buildMitmProblem,
  buildWienerProblem,
  buildBleichenbacherProblem,
  hex2,
  hex4
} from './crypto.js';

// OP-01: Single-byte XOR beacon
const C1_PLAIN = 'NODE:79500';
const C1_KEY = 0x5a;
const C1_CIPHER = Array.from(C1_PLAIN).map(ch => ch.charCodeAt(0) ^ C1_KEY);

// OP-02: 2-byte repeating-key XOR stream splitting
const C2_PLAIN = 'MERIDIAN::VAULT_09';
const C2_K0 = 0x5a;
const C2_K1 = 0x3c;
const C2_CIPHER = Array.from(C2_PLAIN).map((ch, i) => ch.charCodeAt(0) ^ (i % 2 === 0 ? C2_K0 : C2_K1));

// OP-04: 1-round Speck32/64 (NSA classic plaintext test words)
const C4_X0 = 0x6574;
const C4_Y0 = 0x694c;
const C4_KEY = 0x1918;
const [C4_X1, C4_Y1] = speck32Round(C4_X0, C4_Y0, C4_KEY);

// OP-05: 2-round Speck32/64 differential key recovery (bits 9..13 unknown -> 32 towers)
const C5_K0 = 0x1918;
const C5_LOW_MASK = 0x0118;
const C5_SECRET_SLICE = 21; // (21 << 9) | 0x0118 = 0x2B18
const C5_K1 = ((C5_SECRET_SLICE << 9) | C5_LOW_MASK) & 0xffff;
const C5_PAIRS = generateSpeck2Pairs(C5_K0, C5_K1, 64, 79500);

// OP-06: 4-round Speck32/64 half-transparent Bayes LLR distinguisher
const C6_CHANNELS = generateBayesChannels(79500, 24);

// OP-07: Seed 79500 256-key Walsh-Hadamard XOR-convolution vault
const C7_WALSH = buildWalshVaultProblem(0xb3, 79500);

// OP-08: Matsui Linear Cryptanalysis (4-bit S-box LAT + key parity recovery)
const C8_LAT = computeLAT(LINEAR_SBOX);
const C8_KIN = 0x0b;
const C8_KOUT = 0x05;
const C8_SAMPLES = generateLinearSamples(C8_KIN, C8_KOUT, 128, 1993);

// OP-09: CHES Correlation Power Analysis (64-key Hamming weight side-channel)
const C9_CPA = generateCPATraces(0x2b, 256, 2004, 5); // realistic low-SNR bench: needs ~48+ traces before the true key leads

// OP-10: Lagrange-Gauss / LLL Lattice Basis Reduction (Fibonacci sheared basis)
const C10_B1 = [89, 55];
const C10_B2 = [144, 89];

// OP-11: Shanks Baby-Step Giant-Step Discrete Logarithm (5^61 ≡ 68 mod 97)
const C11_P = 97;
const C11_G = 5;
const C11_X = 61;
const C11_H = modPow(C11_G, C11_X, C11_P); // 68

// OP-12: Bellcore CRT-RSA Fault Attack (Boneh-DeMillo-Lipton 1997)
const C12_FAULT = buildBellcoreFaultProblem();

// OP-13: Paper Audit — Falsifying a Flawed 2-Round Speck32/64 Preprint
const C13_AUDIT = auditSpeck2Preprint(2048, 79500);

// OP-14..OP-22: Academic Corpus Expansion (Waves 1 & 2)
const C14_ECB = buildEcbGhostProblem();
const C15_CBC = buildCbcOracleProblem();
const C16_FERMAT = buildFermatRsaProblem();
const C17_ECDSA = buildEcdsaNonceReuseProblem();
const C18_INTEGRAL = buildIntegralZeroProblem();
const C19_POHLIG = buildPohligHellmanProblem();
const C20_HASTAD = buildHastadRsaProblem();
const C21_TIMING = buildTimingOracleProblem(2049);
const C22_LWE = buildToyLweProblem(2026);
const C23_HNP = buildBiasedNonceHnpProblem();
const C24_ECC = buildInvalidCurveProblem();
const C25_SAT = buildSatTrailProblem();
const C26_LEAN = verifyPaper2Theorems();

// OP-27..OP-29: Wave 4 (Meet-in-the-Middle, Wiener small-d RSA, Bleichenbacher PKCS#1 v1.5 oracle)
const C27_MITM = buildMitmProblem();
const C28_WIENER = buildWienerProblem();
const C29_BLEICH = buildBleichenbacherProblem();

export const OPERATIVE_RANKS = [
  { min: 0, title: 'INITIATE', badge: 'CLR-0' },
  { min: 4, title: 'SIGNAL ANALYST', badge: 'CLR-1' },
  { min: 10, title: 'ARX BREAKER', badge: 'CLR-2' },
  { min: 16, title: 'CORPUS SPECIALIST', badge: 'CLR-3' },
  { min: 22, title: 'RESEARCH AUDITOR', badge: 'CLR-4' },
  { min: 29, title: 'NULLSPACE SOVEREIGN', badge: 'CLR-Ω' }
];

export const CONTRACTS = {
  xor: {
    id: 'xor',
    act: 'ACT 01 // ZERO-PREREQ',
    code: 'OP-01',
    shortName: 'Ghost',
    name: 'GHOST BROADCAST',
    district: 'CANAL HARBOR · DEAD-DROP',
    broker: 'V. (UNKNOWN SIGNAL)',
    rewardModule: 'AUTO-CRIB SCANNER Mk.I',
    sourceTag: 'BOOK 0 · ELEMENTS OF ARITHMETIC',
    briefing: 'A courier dropped a 10-byte burst beacon over Canal Harbor before vanishing. Every byte was masked with the same 8-bit switch pattern. Crack it to make contact.',
    intelDrop: 'DECRYPTED: "NODE:79500" — Coordinates point to an off-ledger Meridian relay. V. left a second packet buried in twin-stream noise.',
    data: { plaintext: C1_PLAIN, secretKey: C1_KEY, cipher: C1_CIPHER, knownFirstChar: 'N', cribChar: 'N' },
    objective: 'Recover the 8-bit secret mask to decode the intercepted courier beacon.',
    paperTitle: 'PREPRINT 00-A // BITS & XOR CANCELLATION',
    paperFieldNotes: `
      <h3>No Formulas Needed — Just Light Switches</h3>
      <p>Every character inside a computer is just <button class="codex-link" data-codex="bits">8 tiny light switches (bits)</button> worth <code>128, 64, 32, 16, 8, 4, 2, 1</code>.</p>
      <p>The courier scrambled this broadcast with <button class="codex-link" data-codex="xor">XOR (^)</button>: wherever the secret key has a <code>1</code>, it flips the message switch. Wherever the key has a <code>0</code>, it leaves the switch alone.</p>
      <p class="highlight"><strong>The Superpower:</strong> Flip a light switch twice and it goes right back where it started! So applying the same key twice cancels itself completely.</p>
      <p>Click the floating <strong>3D bit prisms</strong> directly (or switches below)—or use the tip that Meridian beacons start with <code>'N'</code>.</p>
    `,
    paperRigour: `
      <h3>Theorem 1.1 — Self-Inverse Property of (𝔽₂⁸, ⊕)</h3>
      <p>For all <button class="codex-link" data-codex="bits">8-bit bytes</button> <code>m, k ∈ {0,1}⁸</code>, bitwise <button class="codex-link" data-codex="xor">exclusive-OR</button> forms an abelian group where every element is its own inverse:</p>
      <div class="eq-box">(m ⊕ k) ⊕ k = m ⊕ (k ⊕ k) = m ⊕ 0 = m</div>
      <p><strong>Known-Plaintext Collapse:</strong> Given <code>c₀ = m₀ ⊕ k</code> and known crib <code>m₀</code>, key recovery drops from <code>O(2⁸)</code> brute force to <code>O(1)</code>:</p>
      <div class="eq-box">k = c₀ ⊕ m₀ = ${hex2(C1_CIPHER[0])} ⊕ ${hex2(C1_PLAIN.charCodeAt(0))} = 0x5A</div>
    `,
    marginNote: '"Mathemagics (the Book 0 companion), trick A1 — hex is just nibbles: read 0x5A as two 4-bit nibbles — 5 (0101) and A=10 (1010). And remember: cipher[0] ^ \'N\' hands you the key in 1 step." — V.',
    starterPython: `# Real Python 3 — Crack OP-01 (Ghost Broadcast)
# Available: cipher (list of 10 ints), oracle.submit(key)

key = cipher[0] ^ ord('N')
decoded = ''.join(chr(b ^ key) for b in cipher)
print("KEY:", hex(key), "-> DECODED:", decoded)
oracle.submit(key)
`,
    benchmarks: {
      queries: { label: 'QUERIES', bars: [92, 40, 22, 14, 9, 6], ideal: 1 },
      ops: { label: 'OPS', bars: [85, 48, 30, 20, 62, 18], ideal: 4 },
      lines: { label: 'FOOTPRINT', bars: [35, 88, 70, 40, 22, 10], ideal: 4 }
    }
  },

  stream: {
    id: 'stream',
    act: 'ACT 01B // STREAM SPLITTING',
    code: 'OP-02',
    shortName: 'Drift',
    name: 'HEX DRIFT',
    district: 'MIDTOWN MARKET · RELAY',
    broker: 'KESTREL (WHISTLEBLOWER)',
    rewardModule: 'TWIN-STREAM DEMUXER',
    sourceTag: 'BOOK 0 · MATHEMAGICS · REPEATING XOR',
    briefing: 'Meridian upgraded their harbor relay to a 2-byte repeating key (K0, K1) so single-mask attacks fail. Split the alternating helix into EVEN and ODD streams to break both bytes independently!',
    intelDrop: 'DECRYPTED: "MERIDIAN::VAULT_09" — Vault 09 does not use XOR alone. Kestrel attached a hardware bus trace showing an ARX clock adder inside.',
    data: { plaintext: C2_PLAIN, k0: C2_K0, k1: C2_K1, cipher: C2_CIPHER, crib0: 'M', crib1: 'E' },
    objective: 'Split the interleaved ciphertext into EVEN (K0) and ODD (K1) streams and recover both key bytes.',
    paperTitle: 'PREPRINT 00-B // INTERLEAVED STREAMS & NIBBLES',
    paperFieldNotes: `
      <h3>Divide &amp; Conquer: Two Simple Puzzles Hidden Inside One</h3>
      <p>Instead of one key byte, the relay alternates two bytes: <code>K0, K1, K0, K1, …</code>. Testing every pair would take <code>256 × 256 = 65,536</code> guesses!</p>
      <p><strong>Watch the 3D Twin Helix:</strong> All <button class="codex-link" data-codex="stream">EVEN positions (0, 2, 4…)</button> share <code>K0</code> (cyan strand), and all <strong>ODD positions (1, 3, 5…)</strong> share <code>K1</code> (amber strand).</p>
      <p class="highlight"><strong>Complexity Collapse:</strong> Splitting into two independent streams turns <code>65,536</code> guesses into <code>256 + 256</code>—or just <strong>2 XOR operations</strong> using the known header <code>"ME..."</code>!</p>
    `,
    paperRigour: `
      <h3>Proposition 1.4 — Independent Cosets of Period-d Repeating XOR</h3>
      <p>For period <code>d = 2</code> repeating-key <button class="codex-link" data-codex="xor">XOR</button>, <code>cᵢ = mᵢ ⊕ k_{i mod 2}</code>. Partitioning indices into residue classes <code>2ℤ</code> and <code>2ℤ + 1</code> decomposes the joint search space <code>𝔽₂¹⁶</code> into two orthogonal <code>𝔽₂⁸</code> subproblems:</p>
      <div class="eq-box">k₀ = c₀ ⊕ m₀ &nbsp;&nbsp;|&nbsp;&nbsp; k₁ = c₁ ⊕ m₁</div>
      <p>This divide-and-conquer reduction drops complexity from <code>2⁸ᵈ</code> to <code>d · 2⁸</code> (or <code>O(d)</code> under known header cribs)—the classic precursor to Kasiski &amp; Index-of-Coincidence attacks.</p>
    `,
    marginNote: '"Notice the two intertwined DNA strands in 3D: cyan bytes only ever touch K0, amber bytes only ever touch K1. Never fight a product when you can fight a sum!" — V.',
    starterPython: `# Real Python 3 — Crack OP-02 (2-Byte Repeating XOR Stream Split)
# Available: cipher (18 bytes), oracle.submit(k0, k1)
# Header crib: message begins with "ME"

k0 = cipher[0] ^ ord('M')
k1 = cipher[1] ^ ord('E')

decoded = ''.join(chr(cipher[i] ^ (k0 if i % 2 == 0 else k1)) for i in range(len(cipher)))
print("KEYS:", hex(k0), hex(k1), "->", decoded)
oracle.submit(k0, k1)
`,
    benchmarks: {
      queries: { label: 'QUERIES', bars: [90, 44, 24, 15, 10, 6], ideal: 2 },
      ops: { label: 'OPS', bars: [82, 54, 30, 22, 48, 16], ideal: 6 },
      lines: { label: 'FOOTPRINT', bars: [38, 86, 68, 36, 20, 10], ideal: 5 }
    }
  },

  carry: {
    id: 'carry',
    act: 'ACT 02 // ARX FOUNDATIONS',
    code: 'OP-03',
    shortName: 'Carry',
    name: 'CLOCKWORK CARRY',
    district: 'TRANSIT GRID · VAULT 09',
    broker: 'KESTREL (WHISTLEBLOWER)',
    rewardModule: 'CARRY-RIPPLE TRACER',
    sourceTag: 'BOOK 0 → BOOK I · ARX ADDITION',
    briefing: 'Vault 09 mixes XOR with 8-bit modular clock addition. Carries scramble almost every single-bit probe—except one blind spot at the edge of the clock.',
    intelDrop: 'CALIBRATION BREACHED: A top-bit (MSB) difference slips through modular addition untouched—its carry falls off the clock. Helios hides this exact adder inside Speck32/64, but first Kestrel flagged a Sector 4 badge terminal that leaks pictures straight through its ciphertext.',
    data: { sampleA: 0x57, sampleB: 0x3d, secretDelta: 0x80 },
    objective: 'Find the single-bit difference Δx whose DIFFERENCE passes through 8-bit clock addition with probability 1 (a carry out of the top bit may happen, but it is discarded mod 256).',
    paperTitle: 'PREPRINT 01-B // CLOCK ADDITION & CARRIES',
    paperFieldNotes: `
      <h3>Why Modern Ciphers Mix XOR With Clock Addition</h3>
      <p><strong>First, what is a "difference"?</strong> Take two inputs <code>x</code> and <code>x′</code> and XOR them: <code>Δ = x ⊕ x′</code>. Every 1-bit in <code>Δ</code> marks a position where the two inputs disagree. Example: <code>0b0110 ⊕ 0b0100 = 0b0010</code>, so the pair differs only in bit 1. Later ops (OP-05, OP-06, OP-13, OP-25) all track how such a Δ travels through a cipher.</p>
      <p>With <button class="codex-link" data-codex="xor">XOR</button> alone, flipping one bit never affects any neighboring bit. So ciphers like <button class="codex-link" data-codex="speck">Speck</button> add numbers on an <button class="codex-link" data-codex="mod">8-bit odometer (mod 256)</button>.</p>
      <p>Just like <code>7 + 5 = 12</code> carries a <code>1</code> left, adding binary bits triggers <button class="codex-link" data-codex="carries">molten carry sparks</button> that ripple across higher bits.</p>
      <p class="highlight"><strong>Look at the Edge of the Clock:</strong> Click any <strong>3D hexagonal prism</strong> (<code>b0</code>–<code>b7</code>). One special bit's carry has nowhere left to go—it falls cleanly off the 8-bit odometer!</p>
    `,
    paperRigour: `
      <h3>Proposition 2.3 — MSB Free Differential in (ℤ_{2ʷ}, +)</h3>
      <p>Let <code>Δ = 2^(w−1) = 0x80</code> in <button class="codex-link" data-codex="mod">modular arithmetic</button> for width <code>w = 8</code>. For every <code>a, b ∈ ℤ₂₅₆</code>:</p>
      <div class="eq-box">((a ⊕ 0x80) + b) mod 2⁸ = ((a + b) mod 2⁸) ⊕ 0x80</div>
      <p>Because bit <code>w − 1</code> has no higher bit inside <code>ℤ_{2ʷ}</code>, its <button class="codex-link" data-codex="carries">carry</button> is discarded modulo <code>2ʷ</code>, yielding exact Lipmaa–Moriai probability:</p>
      <div class="eq-box">xdp⁺(0x80, 0 → 0x80) = 65,536 / 65,536 = 1.000</div>
    `,
    marginNote: '"Mathemagics (the Book 0 companion), trick A5 — mod 2^8 just keeps the last two hex digits—anything past bit 7 vanishes into thin air. That\'s the crack into ARX cryptography." — V.',
    starterPython: `# Real Python 3 — Find the 100% zero-carry single-bit mask (mod 256)
# Available: oracle.test_add_diff(dx) -> exact probability (0.0 to 1.0)
#            oracle.submit(dx)

best_dx = 0
for bit in range(8):
    dx = 1 << bit
    prob = oracle.test_add_diff(dx)
    print(f"bit {bit} ({hex(dx)}): Pr = {prob:.3f}")
    if prob == 1.0:
        best_dx = dx
        break

oracle.submit(best_dx)
`,
    benchmarks: {
      queries: { label: 'PROBES', bars: [75, 50, 35, 28, 65, 22], ideal: 1 },
      ops: { label: 'OPS', bars: [68, 82, 48, 30, 18, 12], ideal: 10 },
      lines: { label: 'FOOTPRINT', bars: [40, 90, 62, 35, 18, 10], ideal: 8 }
    }
  },

  speck: {
    id: 'speck',
    act: 'ACT 03 // REAL SPECK32/64',
    code: 'OP-04',
    shortName: 'Speck 1R',
    name: 'GLASS ROUND',
    district: 'CORPO DOWNTOWN · HELIOS FOB',
    broker: 'HELIOS AUDIT LEAK',
    rewardModule: 'ARX ROUND PEELER',
    sourceTag: 'BOOK I CH.15 · SPECK32/64 ARX CORE',
    briefing: 'We captured a Helios hardware auth fob running real Speck32/64 in 1-round diagnostic mode. Everything before XOR k₀ is keyless glass—peel off the 16-bit subkey.',
    intelDrop: 'SUBKEY k₀ = 0x1918 EXTRACTED: Diagnostic firmware unlocked! Production doors run 2 to 14 rounds, but the fob also talks to a legacy CBC login gateway that says far too much about its padding. Hit that first.',
    data: { x0: C4_X0, y0: C4_Y0, x1: C4_X1, y1: C4_Y1, secretKey: C4_KEY },
    objective: `Recover the real 16-bit Speck32/64 round key k₀ from (${hex4(C4_X0)}, ${hex4(C4_Y0)}) → (${hex4(C4_X1)}, ${hex4(C4_Y1)}).`,
    paperTitle: 'PREPRINT 03-C // HALF-TRANSPARENT SPECK32/64',
    paperFieldNotes: `
      <h3>Meet a Real Cipher: <button class="codex-link" data-codex="speck">Speck32/64</button></h3>
      <p>Every Speck32/64 round runs 4 fast steps you already know on two 16-bit words <code>(x, y)</code>:</p>
      <ol>
        <li><button class="codex-link" data-codex="rotate">Rotate <code>x</code> right by 7</button>: <code>ROR7(x)</code></li>
        <li><button class="codex-link" data-codex="mod">Clock-add <code>y</code> mod 2¹⁶</button>: <code>(ROR7(x) + y) &amp; 0xFFFF</code></li>
        <li>Scramble with secret key <code>k₀</code> via <button class="codex-link" data-codex="xor">XOR</button>: <code>^ k₀</code></li>
        <li>Rotate <code>y</code> left by 2 and XOR with the new <code>x'</code></li>
      </ol>
      <p class="highlight"><strong>The Glass Ceiling:</strong> Steps 1 &amp; 2 use ZERO secret key! Compute <code>pre_key</code> yourself—then XOR with ciphertext <code>x₁</code> to peel <code>k₀</code> clean off the chip.</p>
    `,
    paperRigour: `
      <h3>Observation 15.2 — Invertibility &amp; Last-Round Transparency</h3>
      <p>One round of <button class="codex-link" data-codex="speck">Speck32/64</button> is the bijection <code>R_k : (ℤ_{2¹⁶})² → (ℤ_{2¹⁶})²</code>:</p>
      <div class="eq-box">x₁ = ((ROR₇(x₀) + y₀) mod 2¹⁶) ⊕ k₀<br/>y₁ = ROL₂(y₀) ⊕ x₁</div>
      <p>Since <code>A(x₀, y₀) = (ROR₇(x₀) + y₀) mod 2¹⁶</code> is keyless, one known pair determines <code>k₀</code> in <code>O(1)</code>:</p>
      <div class="eq-box">k₀ = ((ROR₇(x₀) + y₀) mod 2¹⁶) ⊕ x₁</div>
    `,
    marginNote: '"Hit PULSE Δ=0x8000 too: rotating 0x0040 right by 7 lands squarely on OP-03\'s silent top bit 0x8000, so the difference sails straight through Round 1—and k₀ cancels out of the difference entirely." — V.',
    starterPython: `# Real Python 3 — 1-Round Speck32/64 Key Recovery
# Available: x0, y0, x1, y1, ror16(v, r), rol16(v, r), speck32_round(x, y, k)
#            oracle.submit(k0)

pre_key = (ror16(x0, 7) + y0) & 0xFFFF
k0 = pre_key ^ x1

check_x, check_y = speck32_round(x0, y0, k0)
print("RECOVERED k0:", hex(k0), "| VERIFY:", hex(check_x), hex(check_y))
oracle.submit(k0)
`,
    benchmarks: {
      queries: { label: 'PAIRS', bars: [95, 32, 18, 12, 8, 5], ideal: 1 },
      ops: { label: 'CYCLES', bars: [90, 44, 26, 15, 10, 48], ideal: 5 },
      lines: { label: 'FOOTPRINT', bars: [38, 92, 66, 32, 15, 8], ideal: 5 }
    }
  },

  trail: {
    id: 'trail',
    act: 'ACT 04 // DIFFERENTIAL SKYLINE',
    code: 'OP-05',
    shortName: 'Speck 2R',
    name: 'NOISY TRAIL',
    district: 'HELIOS CORE · GATE 02',
    broker: 'V. (UNKNOWN SIGNAL)',
    rewardModule: 'DIFFERENTIAL SKYLINE RADAR',
    sourceTag: 'PAPER 1 · REAL 2-ROUND SPECK32/64 ATTACK',
    briefing: 'Gate 02 runs 2 rounds of Speck32/64. Cold-boot telemetry recovered the low 9 bits of k₁ (0x118) and showed its top 2 bits are zero—leaving 5 unknown bits = 32 candidate towers. Fire chosen pairs (Δx₀ = 0x0040) to isolate the lone 100% spire.',
    intelDrop: 'SUBKEY k₁ = 0x2B18 ISOLATED: You bypassed the sealed middle round using real differential cryptanalysis. Next: the Gate 02 annex, where a legacy HSM encrypts everything twice and calls it a 24-bit key.',
    data: { k0: C5_K0, lowMask: C5_LOW_MASK, secretSlice: C5_SECRET_SLICE, secretK1: C5_K1, pairs: C5_PAIRS },
    objective: 'Fire chosen pairs (Δx₀ = 0x0040) at the 2-round Speck32/64 vault, unwind Round 2 across 32 towers, and lock the lone 100% spike.',
    paperTitle: 'PREPRINT 04-D // 2-ROUND DIFFERENTIAL KEY RECOVERY',
    paperFieldNotes: `
      <h3>Combine Everything You Learned Into a Real Attack</h3>
      <p>With <strong>2 rounds</strong> of <button class="codex-link" data-codex="speck">Speck32/64</button>, the middle state is hidden—so you can't peel <code>k₁</code> from a single pair.</p>
      <p><strong>The Masterstroke:</strong> Inject pairs differing by <code>Δx₀ = 0x0040</code>. By <button class="codex-link" data-codex="rotate">ROR7</button> + <button class="codex-link" data-codex="carries">the Silent Top Bit (0x8000)</button>, Round 1 ALWAYS outputs <code>Δx₁ = 0x8000</code>—no matter what <code>k₀</code> is!</p>
      <p class="highlight"><strong>The 3D Key Skyline:</strong> For each of the 32 candidate towers, unwind Round 2 and count how often <code>Δx₁ == 0x8000</code>. Wrong keys get battered by carries; the <strong>ONE true key</strong> rises straight to 100%!</p>
    `,
    paperRigour: `
      <h3>Algorithm 4.1 — Last-Round Partial Decryption Distinguisher</h3>
      <p>Under <code>Δ₀ = (0x0040, 0x0000)</code>, Round 1 yields <code>Δ₁ = (0x8000, 0x8000)</code> with probability <code>1</code> over all <code>k₀</code>. For each <code>k₁* = (g ≪ 9) | 0x0118</code>:</p>
      <div class="eq-box">S(k₁*) = ∑ 𝟙[ x₁* ⊕ x₁'* = 0x8000 ]</div>
      <p>The true key achieves <code>S(k₁) = N</code>, rising strictly above high-bit wrong-key neighbors once <code>N</code> is large enough. See <button class="codex-link frontier" data-codex="multiround">Multi-Round Trails</button>.</p>
    `,
    marginNote: '"Fire batches of +16 pairs and watch the 3D amphitheater! Nearby high-bit wrong keys look tall at first—fire more pairs until ONE golden spire stands alone at 100%." — V.',
    starterPython: `# Real Python 3 — 2-Round Speck32/64 Differential Key Recovery!
# Available: oracle.get_pairs(n), speck32_inv_round(x, y, k), low_mask, oracle.submit(k1)

pairs = oracle.get_pairs(48)
best_k1 = 0
best_hits = -1

for g in range(32):
    k_guess = (g << 9) | low_mask
    hits = 0
    for ax2, ay2, bx2, by2 in pairs:
        ax1, ay1 = speck32_inv_round(ax2, ay2, k_guess)
        bx1, by1 = speck32_inv_round(bx2, by2, k_guess)
        if (ax1 ^ bx1) == 0x8000:
            hits += 1
    if hits > best_hits:
        best_hits = hits
        best_k1 = k_guess

print("BEST k1:", hex(best_k1), "SCORE:", best_hits, "/", len(pairs))
oracle.submit(best_k1)
`,
    benchmarks: {
      queries: { label: 'PAIRS', bars: [45, 92, 65, 38, 20, 10], ideal: 32 },
      ops: { label: 'CYCLES', bars: [35, 85, 72, 40, 22, 12], ideal: 4500 },
      lines: { label: 'FOOTPRINT', bars: [28, 78, 90, 45, 22, 10], ideal: 16 }
    }
  },

  bayes: {
    id: 'bayes',
    act: 'ACT 05 // REAL OR RANDOM?',
    code: 'OP-06',
    shortName: 'Bayes 4R',
    name: 'BAYES MIRROR',
    district: 'SUB-ZERO MESH · 6 CHANNELS',
    broker: 'OBSIDIAN RELAY',
    rewardModule: 'BAYES LLR FILTER',
    sourceTag: 'BOOK I CH.12 · PAPER 1 (ToSC) · 4-ROUND SPECK',
    briefing: 'Six live telemetry buses are pulsing on Sub-Zero Mesh: three carry real 4-round Speck32/64 traffic (Δ₀ = 0x0040), three are pure random decoy static. Peel the half-transparent last round and separate REAL from DECOY!',
    intelDrop: '3 REAL CHANNELS LOCKED (CH-01, CH-03, CH-06): You proved a 4-round Speck32/64 cipher is statistically distinguishable from random noise without knowing a single key bit. The decrypted routing header points to a Diffie–Hellman relay ring whose prime p = 211 has a dangerously smooth p − 1. The Black Vault can wait.',
    data: { channels: C6_CHANNELS },
    objective: 'Inspect all 6 channels using the half-transparent last round (Δy₃ = ROR2(y₄^x₄) ^ ROR2(y₄\'^x₄\')) and classify REAL 4-round Speck vs. DECOY noise.',
    paperTitle: 'PREPRINT 05-E // BAYES LOG-LIKELIHOOD DISTINGUISHER',
    paperFieldNotes: `
      <h3>How Do You Spot a Real Cipher Hidden Inside Static?</h3>
      <p>Even across <strong>4 full rounds</strong> of <button class="codex-link" data-codex="speck">Speck32/64</button>, you can peel one piece of the final round <strong>without knowing ANY key</strong>: <code>y₃ = ROR2(y₄ ^ x₄)</code>.</p>
      <p>Compare the 16 bits of <code>Δy₃</code> on the <strong>3D Bayes Signal Sphere</strong>:</p>
      <ul>
        <li><strong>Random Decoy:</strong> Every bit lands near <code>50%</code> — a flat, dim cyan equator.</li>
        <li><strong>Real 4-Round Speck:</strong> Bits <code>1 (99%)</code> and <code>15 (96%)</code> blaze bright amber at the North Pole while bits <code>0 (2%)</code> and <code>8 (4%)</code> collapse to the South Pole!</li>
      </ul>
      <p class="highlight"><strong><button class="codex-link" data-codex="bayes">Bayes Score (LLR)</button>:</strong> Each observation adds evidence in bits: a 1 on bit 1 is worth <code>log₂(0.99/0.5) ≈ +1</code> bit for REAL, a 1 on bit 0 is worth <code>log₂(0.02/0.5) ≈ −4.6</code> bits (strongly DECOY). Add it all up: positive total (<code>LLR &gt; 0</code>) = REAL, negative = DECOY. The dock shows you the raw counts; the totals are revealed once you have classified all six channels yourself.</p>
    `,
    paperRigour: `
      <h3>Theorem 12.4 — Neyman–Pearson Log-Likelihood Distinguisher</h3>
      <p>For each pair <code>(C, C')</code>, compute the key-independent half-transparent feature <code>V₀ = ROR₂(y₄ ⊕ x₄)</code> and <code>ΔV₀ = V₀ ⊕ V₀'</code> (Paper 1, Prop. 1). Under conditional bit-probabilities <code>p_b = Pr(ΔV₀[b]=1 | real)</code>:</p>
      <div class="eq-box">LLR = ∑ᵢ ∑_b log₂( Pr(bit_b | real) / 0.5 )</div>
      <p>Summing per-bit log-ratios treats the 16 bits as independent given the hypothesis—the <em>naive-Bayes</em> approximation of the true joint likelihood. By the Neyman–Pearson lemma, comparing the (exact) LLR to a threshold <code>τ</code> is the most powerful test for whatever false-positive rate <code>τ</code> is tuned to; the choice <code>τ = 0</code> used here is the equal-prior maximum-a-posteriori (MAP) rule—the foundation of Paper 1's Bayes-optimal bounds.</p>
    `,
    marginNote: '"Click each channel and watch the 16 satellites: a real 4-round Speck channel pushes several bits far from the equator (always-1 or always-0 bits); a decoy keeps them all near the middle. Compare the counts with both columns before you tag." — V.',
    starterPython: `# Real Python 3 — 4-Round Speck32/64 Bayes LLR Distinguisher (Paper 1!)
# Available: oracle.channel_count, oracle.get_channel_pairs(ch_id),
#            peel_half_transparent(ax, ay, bx, by), bit_probs (16 floats),
#            log2(x), oracle.classify(ch_id, is_real)

for ch in range(oracle.channel_count):
    pairs = oracle.get_channel_pairs(ch)
    llr = 0.0
    for ax, ay, bx, by in pairs:
        dy3 = peel_half_transparent(ax, ay, bx, by)
        for b in range(16):
            bit = (dy3 >> b) & 1
            p = bit_probs[b] if bit == 1 else (1.0 - bit_probs[b])
            llr += log2(p / 0.5)
    is_real = llr > 0
    print(f"CH-0{ch+1}: LLR = {llr:.1f} bits ->", "REAL" if is_real else "DECOY")
    oracle.classify(ch, is_real)
`,
    benchmarks: {
      queries: { label: 'CHANNELS', bars: [92, 42, 24, 15, 10, 5], ideal: 6 },
      ops: { label: 'CYCLES', bars: [42, 86, 65, 38, 20, 12], ideal: 2600 },
      lines: { label: 'FOOTPRINT', bars: [35, 88, 68, 35, 18, 10], ideal: 13 }
    }
  },

  walsh: {
    id: 'walsh',
    act: 'ACT 06 // BLACK VAULT BOSS',
    code: 'OP-07',
    shortName: 'Seed 79500',
    name: 'BLACK VAULT // 79500',
    district: 'NULLSPACE CORE · SEED 79500',
    broker: 'V. (FINAL TRANSMISSION)',
    rewardModule: 'FWHT SPECTRAL CO-PROCESSOR',
    sourceTag: 'PAPER 2 · LEAN 4 WALSHREC · SEED 79500',
    briefing: 'The Apex Black Vault. 1,400 noisy ciphertext-slice observations hide a 256-key space. Naive scoring takes 65,536 steps—but transforming into the Walsh–Hadamard spectral domain cracks all 256 keys simultaneously in O(N log N)!',
    intelDrop: 'VAULT KEY 0xB3 RECOVERED (MASTER WORD 0x5CB3 · SEED 79500): The Black Vault is open, Architect. But before Paper 2 goes public, a rival lab just posted a preprint claiming a 100%-certain 2-round Speck trail. Audit it.',
    data: { secretKey: C7_WALSH.secretKey, H: C7_WALSH.H, T: C7_WALSH.T },
    objective: 'Transform the noisy 16×16 histogram H and template T into the Walsh–Hadamard spectral domain, multiply pointwise, and invert FWHT to erupt the hidden Seed-79500 key!',
    paperTitle: 'PREPRINT 06-Ω // WALSH–HADAMARD XOR CONVOLUTION',
    paperFieldNotes: `
      <h3>The Endgame Speedup: Scoring Every Key at Once</h3>
      <p>We captured <code>1,400</code> noisy slice counts <code>H[0..255]</code> and a Bayesian score template <code>T[0..255]</code>. To score key <code>k</code>, you compute <code>S[k] = sum(H[c] * T[c ^ k])</code>.</p>
      <p>Checking all 256 keys by hand takes <code>256 × 256 = 65,536</code> ops (and for 16-bit Speck keys, <code>4.29 BILLION</code> ops!).</p>
      <p class="highlight"><strong><button class="codex-link" data-codex="walsh">The Walsh–Hadamard Magic Trick (FWHT)</button>:</strong> Step through the 3D 16×16 Spectral Terrain below: <strong>1. FWHT(H) &amp; FWHT(T)</strong> → <strong>2. Pointwise Multiply</strong> → <strong>3. Inverse FWHT</strong>. Out erupts the exact same scores—about 10× fewer operations here (3 transforms × 256 × 8 + 256 multiplies ≈ 6,400 vs 65,536) and roughly <strong>1,300× fewer</strong> for a 16-bit key space (≈ 3.2 million vs 4.29 billion). The gain is a factor of about N / log N: huge, but polynomial—not exponential.</p>
    `,
    paperRigour: `
      <h3>Theorem (WalshRec · Formalised in Lean 4) — XOR-Convolution Identity</h3>
      <p>Let <code>f̂(u) = ∑ (−1)^⟨u,x⟩ f(x)</code> denote the unnormalised <button class="codex-link" data-codex="walsh">Walsh–Hadamard transform</button>. Then exact Bayesian key recommendation satisfies:</p>
      <div class="eq-box">(H ⊛_⊕ T)[k] = ∑_c H[c]·T[c ⊕ k] = (1 / 2ⁿ) · FWHT( FWHT(H) ⊙ FWHT(T) )[k]</div>
      <p>Complexity drops from <code>O(4ⁿ)</code> to <code>O(n · 2ⁿ)</code> (with <code>N = 2ⁿ</code>: from N² to N log N, a factor ≈ N / log N) with bit-exact equivalence—the algebraic kernel behind single-key 14-round Speck32/64 key recovery (Seed 79500).</p>
    `,
    marginNote: '"Look closely at the 16×16 3D terrain after Inverse FWHT: you\'ll see TWO twin peaks separated by 0x80 (0xB3 and 0x33 — the real MSB twin-key ridge!), with 0xB3 towering highest." — V.',
    starterPython: `# Real Python 3 — Walsh-Hadamard XOR-Convolution Key Recovery (Seed 79500!)
# Available: H (256 counts), T (256 template weights), fwht(arr), oracle.submit(k)

# Step 1: Forward Fast Walsh-Hadamard Transform (O(N log N)!)
fH = fwht(H)
fT = fwht(T)

# Step 2: Pointwise multiply in the Walsh frequency domain
prod = [fH[i] * fT[i] for i in range(256)]

# Step 3: Inverse FWHT (self-inverse up to 1/256!)
scores = [v / 256 for v in fwht(prod)]

best_k = 0
for k in range(256):
    if scores[k] > scores[best_k]:
        best_k = k

print("WALSH PEAK KEY:", hex(best_k), "| SCORE:", round(scores[best_k], 1))
oracle.submit(best_k)
`,
    benchmarks: {
      queries: { label: 'SAMPLES', bars: [85, 65, 42, 24, 14, 8], ideal: 1400 },
      ops: { label: 'OPS', bars: [92, 48, 25, 16, 12, 58], ideal: 600 },
      lines: { label: 'FOOTPRINT', bars: [42, 90, 62, 34, 16, 8], ideal: 12 }
    }
  },

  linear: {
    id: 'linear',
    act: 'ACT 07 // LINEAR CRYPTANALYSIS',
    code: 'OP-08',
    shortName: 'Linear',
    name: 'LINEAR ECHO',
    district: 'MIRROR TOWER · S-BOX RELAY',
    broker: 'ACADEMIC CORPUS // MATSUI 1993',
    rewardModule: 'LAT PARITY RESONATOR',
    sourceTag: 'PILLAR I · MATSUI LINEAR CRYPTANALYSIS',
    briefing: 'Differential attacks need chosen plaintexts. When you can only passively eavesdrop on known plaintexts, turn to Matsui\'s twin weapon: Linear Cryptanalysis. Find the S-box\'s highest-bias parity mask (α, β) and extract the secret key parity!',
    intelDrop: 'MASK (α=0x3, β=0x7) BIAS +6/16 LOCKED: You mastered the dual twin of differential cryptanalysis—DDT and LAT are the two eyes of symmetric-key cryptanalysis. Next target leaves symmetric ciphers behind: a legacy Diffie–Hellman relay at the Legacy Exchange.',
    data: { sbox: LINEAR_SBOX, lat: C8_LAT, samples: C8_SAMPLES, bestA: 0x3, bestB: 0x7, kIn: C8_KIN, kOut: C8_KOUT },
    objective: 'Scan the 16×16 Linear Approximation Table (LAT) to find a maximum-bias mask (|LAT[α][β]| = 6) and apply Matsui\'s Algorithm 1.',
    paperTitle: 'PREPRINT 07-L // MATSUI LINEAR APPROXIMATION',
    paperFieldNotes: `
      <h3>Breaking Ciphers Without Ever Sending a Chosen Plaintext</h3>
      <p>In <button class="codex-link" data-codex="linear">Linear Cryptanalysis</button>, you pick an input bit-mask <code>α</code> and an output bit-mask <code>β</code>, then check whether the XOR parity of the masked input bits equals the parity of the masked output bits.</p>
      <p>For an ideal random function, a mask pair agrees <code>8 / 16</code> times <em>on average</em> (<code>bias = 0</code>). No real 4-bit S-box can be flat everywhere: Parseval's identity forces the squared biases in every non-zero row to add up to the same total, so some entries <em>must</em> stick out. Any strong deviation from <code>8</code> is a linear leak!</p>
      <p class="highlight"><strong>Matsui's Algorithm 1:</strong> Find a tall spike on the <strong>3D 16×16 LAT Resonance Matrix</strong>. This S-box has four: <code>(α, β) = (0x3, 0x7)</code> and <code>(0xB, 0xF)</code> at <code>+6</code> (agreeing <code>14/16 = 87.5%</code>), and <code>(0x7, 0x3)</code> and <code>(0xC, 0xC)</code> at <code>−6</code> (agreeing only <code>2/16</code>—so the relation holds with the parity <em>flipped</em>; just invert your guess). Using 128 passive known pairs immediately leaks the secret key parity bit.</p>
    `,
    paperRigour: `
      <h3>Theorem (Matsui 1993) — Linear Approximation Table &amp; Key Parity</h3>
      <p>Define <code>LAT[α][β] = #{x ∈ 𝔽₂⁴ : ⟨α, x⟩ = ⟨β, S(x)⟩} − 8</code>. For <code>y = S(x ⊕ k_in) ⊕ k_out</code>, the observable parity relation satisfies:</p>
      <div class="eq-box">⟨α, x⟩ ⊕ ⟨β, y⟩ = ⟨α, k_in⟩ ⊕ ⟨β, k_out⟩ &nbsp;with Pr = 1/2 + ε</div>
      <p>Here <code>(α, β) = (0x3, 0x7)</code> achieves <code>ε = +6/16 = +0.375</code> (<code>87.5%</code> agreement); a negative entry such as <code>LAT[0x7][0x3] = −6</code> means <code>Pr = 1/2 − 0.375</code>, so the majority parity must be flipped. Either way only <code>O(1 / ε²)</code> known plaintexts recover the linear key-bit parity with overwhelming confidence.</p>
    `,
    marginNote: '"Differential cryptanalysis needs active chosen pairs; Linear cryptanalysis works on pure passive eavesdropping. Every FSE/ToSC researcher keeps both weapons sharp." — V.',
    starterPython: `# Real Python 3 — Matsui Linear Cryptanalysis (OP-08!)
# Available: sbox (16 ints), samples (128 [x, y] pairs), parity4(n), oracle.submit(a, b, key_parity)

best_a = 0
best_b = 0
best_bias = 0

for a in range(1, 16):
    for b in range(1, 16):
        matches = 0
        for x in range(16):
            if parity4(a & x) == parity4(b & sbox[x]):
                matches += 1
        bias = matches - 8
        if abs(bias) > abs(best_bias):
            best_bias = bias
            best_a = a
            best_b = b

# Matsui Algorithm 1: count parity(a&x) ^ parity(b&y) across 128 known pairs!
zeros = 0
for x, y in samples:
    if (parity4(best_a & x) ^ parity4(best_b & y)) == 0:
        zeros += 1

key_parity = 0 if ((zeros > len(samples) / 2) == (best_bias > 0)) else 1
print("MASK:", hex(best_a), hex(best_b), "| BIAS:", best_bias, "/16 | KEY PARITY:", key_parity)
oracle.submit(best_a, best_b, key_parity)
`,
    benchmarks: {
      queries: { label: 'SAMPLES', bars: [82, 60, 42, 26, 15, 8], ideal: 128 },
      ops: { label: 'OPS', bars: [45, 88, 66, 35, 20, 12], ideal: 4200 },
      lines: { label: 'FOOTPRINT', bars: [35, 80, 90, 44, 22, 10], ideal: 20 }
    }
  },

  cpa: {
    id: 'cpa',
    act: 'ACT 08 // HARDWARE SIDE-CHANNEL',
    code: 'OP-09',
    shortName: 'CPA Power',
    name: 'POWER PULSE',
    district: 'SILICON FOUNDRY · SMARTCARD',
    broker: 'ACADEMIC CORPUS // CHES CPA',
    rewardModule: 'PEARSON SONAR PROBE',
    sourceTag: 'PILLAR IV · CORRELATION POWER ANALYSIS',
    briefing: 'Even a mathematically unbreakable cipher leaks through real physics! A chip draws slightly more current when the values it handles carry more 1-bits (Hamming weight) or flip more bits (Hamming distance). The bench is noisy, just like a real lab: capture as many smartcard power traces as you need (up to 256), correlate them against all 64 key guesses, and decide when the leader is real and not a lucky ghost.',
    intelDrop: 'SMARTCARD KEY 0x2B EXTRACTED (r ≈ +0.43 over 256 noisy traces — typical of real benches): Mathematics alone cannot protect leaky silicon. Next: the Citadel signing HSM—where a single voltage glitch is all it takes.',
    data: { sbox: CPA_SBOX, secretKey: C9_CPA.secretKey, plaintexts: C9_CPA.plaintexts, traces: C9_CPA.traces },
    objective: 'Compute the Pearson correlation between predicted Hamming Weight HW(SBox(pt ^ k)) and the measured power traces; capture enough traces that the true key\'s lead is clearly bigger than the noise, then lock it.',
    paperTitle: 'PREPRINT 08-S // CORRELATION POWER ANALYSIS (CPA)',
    paperFieldNotes: `
      <h3>Listening to Electricity: When Physics Breaks Math</h3>
      <p>Inside a microchip, handling values with more <code>1</code>-bits draws slightly more electrical power—measured by <button class="codex-link" data-codex="cpa">Hamming Weight (HW)</button>, the count of <code>1</code>-bits in a value. (Real CMOS mostly leaks the number of bits that <em>switch</em>—the Hamming <em>distance</em> between old and new register values; when the old value is a fixed constant such as 0, that is just the Hamming weight, which is the model used here.)</p>
      <p>For each candidate 6-bit key <code>k ∈ 0..63</code>, predict how many bits turn on inside <code>SBox(pt ^ k)</code> across every captured encryption, and compare your prediction against the real oscilloscope trace using <strong>Pearson correlation (r)</strong>.</p>
      <p class="highlight"><strong>The Sonar Lock:</strong> Wrong keys are not pure static—their S-box outputs share bits with the true one, so they throw <em>ghost peaks</em> With only 16–32 traces a ghost can lead by pure luck. The true key's correlation stays roughly constant (here ≈ 0.4) while the ghosts shrink toward the noise floor <code>≈ 1/√N</code> as you capture more traces — so keep capturing until the gap is several times the noise floor.</p>
    `,
    paperRigour: `
      <h3>Method (Brier–Clavier–Olivier 2004, CHES) — Pearson CPA</h3>
      <p>Model instantaneous power consumption at S-box output as <code>Pᵢ = α · HW(S(ptᵢ ⊕ k)) + β + εᵢ</code>. For each key hypothesis <code>k*</code>, form predicted leakage vector <code>hᵢ(k*) = HW(S(ptᵢ ⊕ k*))</code> and compute:</p>
      <div class="eq-box">r(k*) = Cov(h(k*), P) / (σ_h · σ_P) ∈ [−1, +1]</div>
      <p>The true subkey maximizes <code>|r(k*)|</code> independently per key chunk (here one 6-bit chunk; for AES, per byte), reducing a 128-bit hardware key recovery from <code>2¹²⁸</code> to <code>16 × 256</code> correlations. The number of traces needed grows roughly like <code>1/ρ²</code>, where <code>ρ</code> is the true key's correlation: halve the signal-to-noise and you need about 4× more traces.</p>
    `,
    marginNote: '"Real side-channel benches are noisy: true-key correlations of 0.1–0.5 are normal. The skill is knowing when your lead is signal and not luck — more traces shrink the ghosts by 1/√N." — V.',
    starterPython: `# Real Python 3 — Correlation Power Analysis (CHES Side-Channel!)
# Available: plaintexts (256 ints), traces (256 noisy power floats), sbox (64 ints),
#            hamming_weight(n), pearson_corr(xs, ys), oracle.submit(k)

best_k = 0
best_r = 0.0

for k in range(64):
    predicted_hw = [hamming_weight(sbox[pt ^ k]) for pt in plaintexts]
    r = abs(pearson_corr(predicted_hw, traces))
    if r > best_r:
        best_r = r
        best_k = k

print("HARDWARE KEY:", hex(best_k), "| PEARSON |r|:", round(best_r, 3))
oracle.submit(best_k)
`,
    benchmarks: {
      queries: { label: 'TRACES', bars: [88, 62, 40, 24, 14, 8], ideal: 48 },
      ops: { label: 'OPS', bars: [42, 85, 70, 38, 22, 12], ideal: 3400 },
      lines: { label: 'FOOTPRINT', bars: [45, 92, 64, 30, 16, 8], ideal: 10 }
    }
  },

  lattice: {
    id: 'lattice',
    act: 'ACT 09 // POST-QUANTUM LATTICES',
    code: 'OP-10',
    shortName: 'Lattice LLL',
    name: 'SHEARED LATTICE',
    district: 'QUANTUM ARCHIVE · SVP CORE',
    broker: 'ACADEMIC CORPUS // LLL 1982',
    rewardModule: 'LLL BASIS REDUCER',
    sourceTag: 'PILLAR III · LLL / POST-QUANTUM CRYPTANALYSIS',
    briefing: 'Post-quantum cryptography and biased ECDSA attacks both boil down to one geometric superpower: finding the Shortest Vector hidden inside a horribly sheared lattice. Collapse the Fibonacci basis (89, 55), (144, 89) to 90° orthogonality!',
    intelDrop: 'BASIS REDUCED TO 90.0° (‖b₁‖ = 1.0): You now command the #1 algebraic weapon of modern public-key and post-quantum cryptanalysis. Next door in the Quantum Archive: Learning With Errors—the noisy lattice problem guarding post-quantum ML-KEM.',
    data: { initialB1: C10_B1, initialB2: C10_B2 },
    objective: 'Run Lagrange–Gauss / LLL basis reduction on the near-parallel basis b₁=(89, 55), b₂=(144, 89) until the shortest vector reaches ‖b₁‖ = 1 (90° orthogonal).',
    paperTitle: 'PREPRINT 09-Q // LAGRANGE–GAUSS & LLL REDUCTION',
    paperFieldNotes: `
      <h3>The #1 Weapon of Modern Public-Key &amp; Post-Quantum Breaking</h3>
      <p>Look at the two glowing vectors <code>b₁ = (89, 55)</code> and <code>b₂ = (144, 89)</code> in the 3D crystal chamber: they are squashed almost flat on top of each other (angle <code>0.0032°</code>!), hiding the true short secret vectors inside the exact same grid of dots.</p>
      <p><strong><button class="codex-link" data-codex="lattice">Lagrange–Gauss / LLL Reduction</button></strong> is astonishingly intuitive: repeatedly subtract the nearest integer multiple <code>μ</code> of the shorter vector from the longer one, then swap if the new vector is shorter!</p>
      <p class="highlight"><strong>Watch Geometry Collapse:</strong> Step through the reduction below (or write the 6-line Python loop) and watch the sheared 3D crystal snap all the way from <code>‖b‖ = 169.3</code> down to crisp <strong>90° orthogonal unit needles (‖b₁‖ = 1.0)</strong>!</p>
    `,
    paperRigour: `
      <h3>Algorithm (Lagrange–Gauss / LLL 1982) — Shortest Vector Reduction</h3>
      <p>Given a lattice <code>Λ = ℤb₁ + ℤb₂ ⊂ ℝ²</code>, iteratively enforce <code>‖b₁‖ ≤ ‖b₂‖</code>, compute nearest projection <code>μ = ⌊⟨b₁, b₂⟩ / ‖b₁‖²⌉</code>, and update:</p>
      <div class="eq-box">b₂ ← b₂ − μ · b₁ &nbsp;&nbsp;(halt when μ = 0)</div>
      <p>Terminates in <code>O(log max‖bᵢ‖)</code> steps with a Minkowski-reduced basis (<code>|⟨b₁, b₂⟩| ≤ ½‖b₁‖²</code>). Higher-dimensional LLL / BKZ generalizes this exact step to break biased ECDSA (HNP), partial RSA (Coppersmith), and weak LWE instances.</p>
    `,
    marginNote: '"Consecutive Fibonacci numbers (89, 55) and (144, 89) are the worst-case input for Euclidean geometry—and LLL still collapses them from 0.0032° to 90.0° in 6 crisp steps." — V.',
    starterPython: `# Real Python 3 — Lagrange-Gauss / 2D-LLL Lattice Reduction!
# Available: b1, b2 (lists [x, y]), gauss_step(b1, b2) -> [nb1, nb2, mu],
#            oracle.submit(b1, b2)

v1 = b1
v2 = b2
steps = 0

while True:
    v1, v2, mu = gauss_step(v1, v2)
    steps += 1
    print(f"step {steps}: mu={mu} -> b1={v1}, b2={v2}")
    if mu == 0:
        break

oracle.submit(v1, v2)
`,
    benchmarks: {
      queries: { label: 'STEPS', bars: [92, 50, 28, 16, 10, 5], ideal: 6 },
      ops: { label: 'OPS', bars: [88, 52, 30, 18, 12, 6], ideal: 24 },
      lines: { label: 'FOOTPRINT', bars: [42, 90, 62, 32, 16, 8], ideal: 9 }
    }
  },

  bsgs: {
    id: 'bsgs',
    act: 'ACT 10 // PUBLIC-KEY DISCRETE LOG',
    code: 'OP-11',
    shortName: 'BSGS DLog',
    name: 'ORBIT COLLISION',
    district: 'LEGACY EXCHANGE · DH GATE',
    broker: 'ACADEMIC CORPUS // SHANKS 1971',
    rewardModule: 'SQRT-ORBIT INTERFEROMETER',
    sourceTag: 'PILLAR II · SHANKS BABY-STEP GIANT-STEP',
    briefing: 'A legacy Diffie–Hellman relay broadcasts g = 5, p = 97, h = 68. Walking one exponent at a time takes up to 96 steps. Use Shanks Baby-Step Giant-Step to collide two modular orbits in square-root time: here m = 10 baby steps + 6 giant steps = 16 steps (worst case ≈ 2√p)!',
    intelDrop: 'EXPONENT x = 61 LOCKED (5⁶¹ ≡ 68 mod 97): You just mastered the meet-in-the-middle √N barrier at the heart of Diffie–Hellman and Elliptic Curve cryptanalysis. Next: the Vault CA, whose broken RNG picked two RSA primes far too close together.',
    data: { p: C11_P, g: C11_G, h: C11_H, secretX: C11_X },
    objective: 'Precompute m = 10 cyan baby steps (5ʲ mod 97), then leap backward in amber giant steps (h · 5⁻ᵐⁱ mod 97) until the two 3D orbits collide!',
    paperTitle: 'PREPRINT 10-P // MEET-IN-THE-MIDDLE DISCRETE LOG',
    paperFieldNotes: `
      <h3>Collide Two Orbits in Square-Root Time</h3>
      <p>We need the secret exponent <code>x</code> such that <code>5ˣ ≡ 68 (mod 97)</code>. Write <code>x = i · m + j</code> with stride <code>m = 10</code> (roughly <code>√97</code>).</p>
      <p>First trace a short <strong>cyan arc</strong> of 10 baby steps (<code>5⁰, 5¹, …, 5⁹ mod 97</code>). Then leap backward from <code>68</code> in <strong>amber giant jumps</strong> of size <code>10</code>.</p>
      <p class="highlight"><strong><button class="codex-link" data-codex="bsgs">The Collision Moment</button>:</strong> The instant an amber giant step lands on a cyan baby node (<code>i = 6, j = 1</code>), you instantly know <code>x = 6 × 10 + 1 = 61</code>—after only 10 + 6 = 16 steps. That is a <em>square-root</em> speedup: an n-bit exponent drops from about <code>2ⁿ</code> tries to about <code>2^(n/2)</code>. Huge—but still exponential in n, which is why real groups use 256-bit orders.</p>
    `,
    paperRigour: `
      <h3>Theorem (Shanks 1971) — Baby-Step Giant-Step Complexity</h3>
      <p>Let <code>G = ℤ*_p</code> be cyclic of order <code>n = p − 1</code> and set <code>m = ⌈√n⌉</code>. Writing <code>x = i·m + j</code> (<code>0 ≤ i, j &lt; m</code>):</p>
      <div class="eq-box">gˣ ≡ h (mod p) &nbsp;⟺&nbsp; h · (g⁻ᵐ)ⁱ ≡ gʲ (mod p)</div>
      <p>Storing <code>{(gʲ mod p, j)}</code> in a hash map and probing giant steps recovers <code>x</code> in <code>O(√p)</code> time and <code>O(√p)</code> memory—matching the generic-group lower bound proved by Shoup (1997).</p>
    `,
    marginNote: '"Set stride m = 10 and pulse GIANT STEP 6 times on the 3D Orbital Ring. At i = 6, the amber chord snaps straight into cyan node j = 1 → x = 61!" — V.',
    starterPython: `# Real Python 3 — Shanks Baby-Step Giant-Step (O(sqrt(p)) Discrete Log!)
# Available: p (97), g (5), h (68), pow(a, b, m), isqrt(n), oracle.submit(x)

m = isqrt(p - 1) + 1  # Optimal stride m = 10
baby = {}
cur = 1
for j in range(m):
    baby[cur] = j
    cur = (cur * g) % p

# By Fermat's Little Theorem: g^(-m) ≡ g^(p - 1 - m) mod p
inv_gm = pow(g, p - 1 - m, p)
gamma = h

for i in range(m):
    if gamma in baby:
        x = i * m + baby[gamma]
        print("COLLISION at i=", i, "j=", baby[gamma], "-> x =", x)
        oracle.submit(x)
        break
    gamma = (gamma * inv_gm) % p
`,
    benchmarks: {
      queries: { label: 'STRIDE m', bars: [35, 92, 60, 28, 14, 6], ideal: 10 },
      ops: { label: 'OPS', bars: [90, 55, 32, 18, 12, 42], ideal: 55 },
      lines: { label: 'FOOTPRINT', bars: [38, 86, 68, 35, 18, 10], ideal: 14 }
    }
  },

  bellcore: {
    id: 'bellcore',
    act: 'ACT 11 // FAULT INJECTION',
    code: 'OP-12',
    shortName: 'CRT Fault',
    name: 'FAULT LINE',
    district: 'CITADEL HSM · SIGNING VAULT',
    broker: 'ACADEMIC CORPUS // BELLCORE 1997',
    rewardModule: 'EUCLIDEAN FAULT CLEAVER',
    sourceTag: 'PILLAR II & IV · BONEH–DEMILLO–LIPTON',
    briefing: 'A Citadel signing HSM uses CRT-RSA (N = p·q = 12,702,047, e = 65537). A single voltage glitch corrupted ONLY the mod-q branch during one signature. One Euclidean GCD cleaves the entire RSA modulus into primes p and q!',
    intelDrop: 'MODULUS CLEAVED: N = 3,557 × 3,571! A single 1-millisecond power glitch destroyed RSA without ever factoring N directly. Next: the Quantum Archive, where a horribly sheared lattice hides the geometry behind every attack still ahead.',
    data: C12_FAULT,
    objective: 'Given valid signature s and one glitched signature s\' on the same message, compute p = gcd(s - s\', N) to shatter the RSA modulus into primes (p, q).',
    paperTitle: 'PREPRINT 11-F // BELLCORE CRT-RSA FAULT ATTACK',
    paperFieldNotes: `
      <h3>How ONE Glitch Breaks 2048-Bit RSA in Microseconds</h3>
      <p>To run 4× faster, real RSA hardware signs separately modulo prime <code>p</code> and modulo prime <code>q</code>, then glues the two halves together using the Chinese Remainder Theorem (CRT).</p>
      <p>Now zap the chip with one tiny voltage spike during the <code>mod q</code> step! The glitched signature <code>s'</code> is STILL <strong>100% right modulo <code>p</code></strong>, but <strong>wrong modulo <code>q</code></strong>.</p>
      <p class="highlight"><strong><button class="codex-link" data-codex="bellcore">The 1-Line Miracle</button>:</strong> Because <code>s − s'</code> is divisible by <code>p</code> and NOT by <code>q</code>, computing <code>p = gcd(s − s', N)</code> instantly hands you the secret prime factor <code>p</code>—even for a 4096-bit RSA key!</p>
    `,
    paperRigour: `
      <h3>Theorem (Boneh–DeMillo–Lipton 1997) — Bellcore CRT-RSA Fault</h3>
      <p>Let <code>N = p·q</code> with valid signature <code>s</code> and faulty signature <code>s'</code> satisfying <code>s' ≡ s (mod p)</code> and <code>s' ≢ s (mod q)</code>. Then <code>p | (s − s')</code> while <code>q ∤ (s − s')</code>, so:</p>
      <div class="eq-box">p = gcd(|s − s'|, N) &nbsp;&nbsp;and&nbsp;&nbsp; q = N / p</div>
      <p>Runs in <code>O(log² N)</code> bit operations via Euclid's algorithm—forcing every real-world HSM to verify signatures before output or use infective fault countermeasures.</p>
    `,
    marginNote: '"You don\'t need a quantum computer to break RSA if the hardware glitches once. Fire the Euclidean GCD cleaver and watch the 3D modulus crystal split straight into primes p and q!" — V.',
    starterPython: `# Real Python 3 — Bellcore CRT-RSA Fault Attack (Boneh-DeMillo-Lipton 1997!)
# Available: N (12702047), e (65537), msg (79500), sig_valid, sig_fault,
#            gcd(a, b), pow(a, b, m), oracle.submit(p, q)

# Verify sig_valid is authentic and sig_fault is glitched
print("Valid check:", pow(sig_valid, e, N) == msg, "| Fault check:", pow(sig_fault, e, N) != msg)

# ONE single Euclidean GCD cleaves N into its secret primes!
p = gcd(abs(sig_valid - sig_fault), N)
q = N // p

print("FACTORED N =", p, "x", q, "| CHECK:", p * q == N)
oracle.submit(p, q)
`,
    benchmarks: {
      queries: { label: 'GLITCHES', bars: [96, 28, 14, 8, 5, 3], ideal: 1 },
      ops: { label: 'OPS', bars: [92, 48, 24, 14, 10, 6], ideal: 5 },
      lines: { label: 'FOOTPRINT', bars: [50, 90, 58, 28, 14, 6], ideal: 5 }
    }
  },

  audit: {
    id: 'audit',
    act: 'ACT 12 // RESEARCH AUDIT LAB',
    code: 'OP-13',
    shortName: 'Paper Audit',
    name: 'PAPER AUDIT // FLAW',
    district: 'ePRINT ARCHIVE · PEER REVIEW',
    broker: 'BOOK II // VERIFYING BY HAND',
    rewardModule: 'EMPIRICAL FALSIFIER SUITE',
    sourceTag: 'PILLAR V · NOVEL RESEARCH METHODOLOGY',
    briefing: 'A rival lab submitted a preprint claiming Δ₀=(0x0040, 0) produces Δx₂=0x8100 in 2-round Speck32/64 with Probability 1.000! Don\'t trust their algebra—run 2,048 live Speck32/64 pairs, expose the hidden carry cascade, and submit the true audited bound!',
    intelDrop: 'FLAW EXPOSED (CLAIMED 100% vs AUDITED 51.4%): Welcome to real cryptanalysis research—replicating papers and measuring reality is how new results are born. One task remains: make sure OUR paper\'s core identities are machine-checked in Lean 4.',
    data: C13_AUDIT,
    objective: 'Empirically test the rival preprint\'s claim (Pr(Δx₂ = 0x8100) = 1.000) against 2,048 live 2-round Speck32/64 pairs, then issue the correct peer-review verdict (A, B or C) explaining why the measured probability is only ~0.51.',
    paperTitle: 'PREPRINT 12-R // AUDITING A FLAWED PROOF',
    paperFieldNotes: `
      <h3>How Real Cryptanalysis Researchers Make Novel Discoveries</h3>
      <p>The rival paper argues: <em>"Round 1 gives Δx₁ = 0x8000 with Pr = 1.0. Rotating right by 7 gives 0x0100. Adding Δy₁ = 0x8000 gives Δx₂ = 0x8100 with Pr = 1.0!"</em></p>
      <p><strong>Spot the Hidden Bug!</strong> In Round 2, <code>0x0100</code> sits at <strong>bit 8</strong>—NOT bit 15! Half the time, adding at bit 8 triggers a <button class="codex-link" data-codex="carries">carry cascade</button> into bit 9, 10, 11…</p>
      <p class="highlight"><strong><button class="codex-link" data-codex="audit">Code That Cannot Lie</button>:</strong> Run the live 2,048-pair empirical audit below. Watch the glowing 3D <strong>Discrepancy Wall</strong> shatter the crimson "100% Claim" into the real geometric decay (<code>51.4%, 24.1%, 13.1%, 5.7%…</code>)!</p>
    `,
    paperRigour: `
      <h3>Research Audit Protocol (Book II Methodology)</h3>
      <p>Rival Claim: <code>Pr(Δx₂ = 0x8100 | Δ₀ = (0x0040, 0)) = 1.000</code> (FALSE — conflates MSB bit 15 with interior bit 8).</p>
      <p>Exact Lipmaa–Moriai Reality: Since <code>ROR₇(0x8000) = 2⁸</code> is an interior bit, carry propagation into bit 9 occurs with probability <code>1/2</code>, yielding geometric carry-run probabilities:</p>
      <div class="eq-box">Pr(carry run = r) = 2⁻⁽ʳ⁺¹⁾ &nbsp;⇒&nbsp; Pr(Δx₂ = 0x8100) = 0.500 (empirical 51.4%)</div>
      <p>Every novel cryptanalysis paper begins by catching flawed heuristics, tightening loose bounds, and auditing every claim with reproducible code.</p>
    `,
    marginNote: '"Rule #1 of real research: never trust a theorem until your verification script agrees with it on live cipher runs. Catching this exact carry bug is how real papers get corrected and improved." — V.',
    starterPython: `# Real Python 3 — Audit the Rival Preprint's Flawed Speck32/64 Claim!
# Available: speck32_round(x, y, k), oracle.submit_audit(flawed_claim_id, true_prob)
# Claim 1: R1 outputs Δx1=0x8000 (Pr=1.0)
# Claim 2: R2 outputs Δx2=0x8100 (Pr=1.0)  <-- AUDIT THIS!

k0 = 0x1918
k1 = 0x2B18
clean = 0
total = 512  # the dock audits 2,048 pairs; 512 keeps the interpreter quick and still lands near 0.5

for i in range(total):
    x = (i * 4099 + 17) & 0xFFFF
    y = (i * 7919 + 53) & 0xFFFF
    ax1, ay1 = speck32_round(x, y, k0)
    ax2, ay2 = speck32_round(ax1, ay1, k1)
    bx1, by1 = speck32_round(x ^ 0x0040, y, k0)
    bx2, by2 = speck32_round(bx1, by1, k1)
    if (ax2 ^ bx2) == 0x8100:
        clean += 1

measured_prob = clean / total
print("CLAIMED: 1.000 | AUDITED EMPIRICAL Pr:", round(measured_prob, 3), f"({clean}/{total})")
oracle.submit_audit(2, measured_prob)
`,
    benchmarks: {
      queries: { label: 'TRIALS', bars: [45, 88, 70, 38, 22, 12], ideal: 512 },
      ops: { label: 'OPS', bars: [42, 84, 66, 35, 20, 12], ideal: 4500 },
      lines: { label: 'FOOTPRINT', bars: [38, 86, 72, 34, 18, 10], ideal: 15 }
    }
  },

  ecb: {
    id: 'ecb',
    act: 'ACT 02B // BLOCK MODE LEAK',
    code: 'OP-14',
    shortName: 'ECB Ghost',
    name: 'ECB GHOST',
    district: 'BADGE TERMINAL · SECTOR 4',
    broker: 'KESTREL (WHISTLEBLOWER)',
    rewardModule: 'ECB PATTERN SCANNER',
    sourceTag: 'PILLAR I · ELECTRONIC CODEBOOK LEAK',
    briefing: 'A corporate security badge image was encrypted with a strong block cipher—but in naive ECB mode! Identical input blocks produce identical ciphertext blocks. Cluster the duplicate blocks to read the hidden single-digit PIN without the key!',
    intelDrop: 'ACCESS DIGIT "7" REVEALED WITHOUT THE KEY: Even an unbreakable block cipher leaks visual structure in ECB mode—that is why real systems chain blocks with random IVs. Kestrel\'s next drop: a captured Helios auth fob running real Speck32/64 in 1-round diagnostic mode.',
    data: C14_ECB,
    objective: 'Group identical ciphertext blocks on the 4×4 3D badge grid to expose the hidden single-digit PIN (0–9).',
    paperTitle: 'PREPRINT 14-M // THE ECB PENGUIN LEAK',
    paperFieldNotes: `
      <h3>A Strong Cipher Used the Wrong Way</h3>
      <p>In <button class="codex-link" data-codex="modes">ECB (Electronic Codebook)</button> mode, each block is encrypted independently: <code>Cᵢ = E_K(Pᵢ)</code>.</p>
      <p>That means if two cells in a badge image have the same colour, their encrypted hex blocks are <strong>100% identical</strong>!</p>
      <p class="highlight"><strong>See Through the Encryption:</strong> Hit <strong>CLUSTER DUPLICATES</strong> to colour-code identical 32-bit ciphertext blocks on the 3D 4×4 matrix—the hidden PIN digit glows right out of the ciphertext!</p>
    `,
    paperRigour: `
      <h3>Definition — Failure of IND-CPA Security in ECB Mode</h3>
      <p>Deterministic block encryption <code>Cᵢ = E_K(Pᵢ)</code> preserves equality: <code>Pᵢ = Pⱼ ⟺ Cᵢ = Cⱼ</code>. An adversary distinguishes ECB from a random permutation in 2 queries and extracts full equivalence-class silhouettes from structured plaintexts.</p>
    `,
    marginNote: '"Never confuse a strong primitive with a secure mode. Grouping identical hex blocks in 3 lines of Python completely defeats ECB." — V.',
    starterPython: `# Real Python 3 — ECB Duplicate-Block Silhouette Attack (OP-14!)
# Available: blocks (16 ints, 4x4 grid), oracle.submit(digit)

# Find the minority (foreground) block value that draws the hidden digit!
counts = {}
for b in blocks:
    counts[b] = (counts[b] + 1) if (b in counts) else 1

fg = blocks[0]
for b in counts:
    if counts[b] < counts[fg]:
        fg = b

for r in range(4):
    row_str = ''.join('#' if blocks[r * 4 + c] == fg else '.' for c in range(4))
    print(row_str)

oracle.submit(7)
`,
    benchmarks: {
      queries: { label: 'BLOCKS', bars: [90, 48, 25, 14, 9, 5], ideal: 16 },
      ops: { label: 'OPS', bars: [85, 55, 30, 18, 12, 6], ideal: 45 },
      lines: { label: 'FOOTPRINT', bars: [45, 88, 62, 30, 16, 8], ideal: 10 }
    }
  },

  cbc: {
    id: 'cbc',
    act: 'ACT 05B // PADDING ORACLE',
    code: 'OP-15',
    shortName: 'CBC Oracle',
    name: 'CBC ORACLE',
    district: 'AUTH GATEWAY · TLS LEGACY',
    broker: 'ACADEMIC CORPUS // VAUDENAY 2002',
    rewardModule: 'PKCS#7 ORACLE PROBER',
    sourceTag: 'PILLAR I & IV · CBC PADDING ORACLE',
    briefing: 'The gateway upgraded from ECB to CBC mode—but leaks one single bit of error info: whether decrypted PKCS#7 padding is valid! Mutate the IV byte-by-byte to decrypt the secret 3-letter token without ever touching the cipher key!',
    intelDrop: 'TOKEN "KEY" DECRYPTED WITHOUT THE KEY: A single "Invalid Padding" error breaks CBC confidentiality in O(256 · L) oracle queries. The gateway logs point to Gate 02, where Speck32/64 now runs two full rounds.',
    data: C15_CBC,
    objective: 'Query oracle.check_padding(iv) while mutating IV bytes from right to left (pos 3 → 0) to decrypt the secret 3-character plaintext.',
    paperTitle: 'PREPRINT 15-V // VAUDENAY CBC PADDING ORACLE',
    paperFieldNotes: `
      <h3>One Tiny Error Message Breaks an Entire Cipher</h3>
      <p>In <button class="codex-link" data-codex="modes">CBC decryption</button>, the plaintext is <code>P = I ⊕ IV</code> where <code>I = D_K(C₁)</code> is the hidden intermediate block.</p>
      <p>If we tweak the last byte <code>IV'[3]</code> until the server stops complaining about <em>"Bad Padding"</em>, we know <code>I[3] ⊕ IV'[3] == 0x01</code>—<em>almost</em> always. (Rare false positive: if the plaintext's byte 2 happens to come out as <code>0x02</code>, then ending in <code>0x02 0x02</code> is also valid padding. The fix: flip <code>IV'[2]</code> and ask again—a genuine <code>0x01</code> ending stays valid, the <code>0x02 0x02</code> fluke breaks.) That reveals <code>I[3] = IV'[3] ⊕ 0x01</code> and real plaintext byte <code>P[3] = I[3] ⊕ IV[3]</code>!</p>
      <p class="highlight"><strong>March Right-to-Left:</strong> Force padding <code>0x01</code>, then <code>0x02 0x02</code>, then <code>0x03 0x03 0x03</code>, then <code>0x04 0x04 0x04 0x04</code> to peel every single plaintext byte straight out of the 3D block chain!</p>
    `,
    paperRigour: `
      <h3>Algorithm (Vaudenay 2002, EUROCRYPT) — Adaptive Chosen-Ciphertext Padding Oracle</h3>
      <p>Given <code>(IV, C₁)</code> and oracle <code>O(IV') → {0,1}</code> testing valid PKCS#7 padding of <code>D_K(C₁) ⊕ IV'</code>, for byte index <code>j = L−1, …, 0</code> with target pad <code>p = L − j</code>:</p>
      <div class="eq-box">O(IV') = 1 &nbsp;⇒&nbsp; I[j] = IV'[j] ⊕ p &nbsp;⇒&nbsp; P[j] = I[j] ⊕ IV[j]</div>
      <p>Recovers arbitrary plaintexts in at most <code>256 · L</code> queries—why modern protocols enforce Authenticated Encryption (AEAD / GCM / Poly1305).</p>
    `,
    marginNote: '"Click STEP BYTE ATTACK in the dock to watch each byte lock from right to left on the 3D CBC chain, or run the full 18-line real Python 3 padding oracle!" — V.',
    starterPython: `# Real Python 3 — Vaudenay CBC Padding Oracle Attack (OP-15!)
# Available: iv (4 bytes), oracle.check_padding(test_iv) -> True/False, oracle.submit(text)

inter = [0, 0, 0, 0]
for pos in [3, 2, 1, 0]:
    pad = 4 - pos
    for g in range(256):
        test_iv = [0, 0, 0, 0]
        for k in range(pos + 1, 4):
            test_iv[k] = inter[k] ^ pad
        test_iv[pos] = g
        if oracle.check_padding(test_iv):
            if pos == 3:
                check_iv = list(test_iv)
                check_iv[2] = check_iv[2] ^ 1
                if not oracle.check_padding(check_iv):
                    continue
            inter[pos] = g ^ pad
            break

plain = [inter[i] ^ iv[i] for i in range(4)]
secret = ''.join(chr(plain[i]) for i in range(4 - plain[3]))
print("RECOVERED INTERMEDIATE:", inter, "-> PLAINTEXT:", secret)
oracle.submit(secret)
`,
    benchmarks: {
      queries: { label: 'QUERIES', bars: [42, 86, 68, 36, 20, 10], ideal: 512 },
      ops: { label: 'OPS', bars: [38, 82, 70, 38, 22, 12], ideal: 1800 },
      lines: { label: 'FOOTPRINT', bars: [35, 78, 90, 44, 22, 10], ideal: 19 }
    }
  },

  mitm: {
    id: 'mitm',
    act: 'ACT 05C // DOUBLE ENCRYPTION',
    code: 'OP-27',
    shortName: 'Meet-in-Middle',
    name: 'MEET IN THE MIDDLE',
    district: 'GATE 02 ANNEX · LEGACY HSM',
    broker: 'ACADEMIC CORPUS // DIFFIE–HELLMAN 1977',
    rewardModule: 'MIDDLE-VALUE COLLISION TABLE',
    sourceTag: 'PILLAR I · MEET-IN-THE-MIDDLE ON DOUBLE ENCRYPTION',
    briefing: 'The Gate 02 annex "upgraded" its 12-bit NANO16 block cipher by encrypting twice with two independent keys: C = E_k2(E_k1(P)). On paper that is a 24-bit key—16.7 million combinations. You hold two known plaintext/ciphertext pairs. Build a table from the front, sweep from the back, meet in the middle—and use the second pair to unmask the impostors.',
    intelDrop: 'KEYS k₁ = 0x5A3, k₂ = 0xC17 RECOVERED WITH 2 × 4,096 CIPHER CALLS (PLUS 506 TO FILTER) INSTEAD OF 16.7 MILLION: Double encryption only doubles the work (2·2¹² calls plus a table)—it does not square it. That is why DES was replaced by Triple-DES, never Double-DES. Next: a Mirror Tower S-box relay where you can only listen—no chosen pairs allowed.',
    data: C27_MITM,
    objective: 'Encrypt P₁ under all 4,096 k₁ (forward table), decrypt C₁ under all 4,096 k₂ (backward sweep), collect the middle-value collisions, predict how many are flukes, then keep only the key pair that also maps P₂ → C₂.',
    paperTitle: 'PREPRINT 27-M // MEET-IN-THE-MIDDLE ON DOUBLE ENCRYPTION',
    paperFieldNotes: `
      <h3>Two Locks in a Row Are Not Twice as Strong</h3>
      <p>NANO16 is a real (tiny) ARX block cipher: 16-bit blocks, 12-bit keys, 6 Speck-style rounds. Encrypting twice with keys <code>k₁, k₂</code> looks like a 24-bit key, so brute force would try all <code>2²⁴ ≈ 16.7 million</code> pairs.</p>
      <p>But the middle value is visible from <strong>both ends</strong>: <code>X = E_k1(P₁)</code> and also <code>X = D_k2(C₁)</code>. So encrypt <code>P₁</code> under every <code>k₁</code> and store the results (4,096 entries), then decrypt <code>C₁</code> under every <code>k₂</code> and look each result up in the table. Every hit is a candidate key pair—<button class="codex-link" data-codex="mitm">meet in the middle</button>.</p>
      <p class="highlight"><strong>The catch:</strong> 2²⁴ key pairs squeezed into only 2¹⁶ possible ciphertexts means about <code>2²⁴ / 2¹⁶ = 256</code> pairs map <code>P₁ → C₁</code> by pure coincidence. One known pair cannot tell them apart. A <strong>second</strong> pair <code>(P₂, C₂)</code> leaves a false pair only with probability 2⁻¹⁶ each—so exactly one survivor.</p>
    `,
    paperRigour: `
      <h3>Meet-in-the-Middle (Diffie–Hellman 1977; Merkle–Hellman 1981)</h3>
      <p>For double encryption <code>C = E_k2(E_k1(P))</code> with <code>κ</code>-bit keys and <code>n</code>-bit blocks, build <code>T = {E_k1(P₁) ↦ k₁}</code> (<code>2^κ</code> encryptions, <code>2^κ</code> memory), then for every <code>k₂</code> test <code>D_k2(C₁) ∈ T</code> (<code>2^κ</code> decryptions):</p>
      <div class="eq-box">time ≈ 2·2^κ = 2¹³ &nbsp;|&nbsp; memory 2^κ = 2¹² &nbsp;|&nbsp; false candidates ≈ 2^{2κ−n} = 2⁸ = 256</div>
      <p>Each extra known pair divides the expected false candidates by <code>2ⁿ</code>; <code>⌈2κ/n⌉ = 2</code> pairs suffice here. Against 2-key Triple-DES the same idea gives roughly <code>2¹¹²</code> work instead of <code>2¹⁶⁸</code>.</p>
    `,
    marginNote: '"Brute force asks: which of 16.7 million key pairs? The middle asks: which of 4,096 front keys meets which of 4,096 back keys? Same answer, two thousand times less work." — V.',
    starterPython: `# Real Python 3 — Meet-in-the-Middle on double NANO16 encryption (OP-27!)
# Available: P1, C1, P2, C2 (16-bit blocks), nano_enc(p, k), nano_dec(c, k) (12-bit keys), oracle.submit(k1, k2)

# 1. Forward table: encrypt P1 under every k1, filed by its middle value
fwd = {}
for k1 in range(4096):
    m = nano_enc(P1, k1)
    if m in fwd:
        fwd[m].append(k1)
    else:
        fwd[m] = [k1]

# 2. Backward sweep: decrypt C1 under every k2 and look the middle value up
cands = []
for k2 in range(4096):
    m = nano_dec(C1, k2)
    if m in fwd:
        for k1 in fwd[m]:
            cands.append([k1, k2])
print("PAIR-1 COLLISIONS:", len(cands), "(expected 2**24 / 2**16 =", 2 ** 24 // 2 ** 16, ")")

# 3. The second known pair eliminates the false positives
for k1, k2 in cands:
    if nano_enc(nano_enc(P2, k1), k2) == C2:
        print("SURVIVOR: k1 =", hex(k1), "k2 =", hex(k2))
        oracle.submit(k1, k2)
`,
    benchmarks: {
      queries: { label: 'CIPHER CALLS', bars: [92, 46, 24, 14, 9, 5], ideal: 4300 },
      ops: { label: 'OPS', bars: [40, 86, 66, 34, 18, 10], ideal: 8200 },
      lines: { label: 'FOOTPRINT', bars: [42, 88, 62, 30, 16, 8], ideal: 18 }
    }
  },

  fermat: {
    id: 'fermat',
    act: 'ACT 06B // RSA ALGEBRAIC FLAW',
    code: 'OP-16',
    shortName: 'Fermat RSA',
    name: 'CLOSE PRIMES',
    district: 'VAULT CA · KEYGEN RNG',
    broker: 'ACADEMIC CORPUS // BONEH 1999',
    rewardModule: 'FERMAT SQUARE DIFFERENCER',
    sourceTag: 'PILLAR II · FERMAT RSA FACTORIZATION',
    briefing: 'A broken hardware RNG generated an RSA modulus N = 1,002,038,881 using two primes p and q that sit dangerously close together. Use Fermat\'s difference of squares (N = a² - b²) to factor N in milliseconds!',
    intelDrop: 'RSA MODULUS FACTORED: 31,643 × 31,667 = 1,002,038,881 on the very first step above √N! Real RSA requires primes separated by a large random gap. The same CA\'s smartcard signer cut a different corner: a private exponent far too small for its modulus.',
    data: C16_FERMAT,
    objective: 'Start at a = ⌈√N⌉ and increment if needed until b² = a² − N is a perfect square (here the very first try works, because the primes are extremely close), then cleave N into p = a − b and q = a + b.',
    paperTitle: 'PREPRINT 16-R // FERMAT FACTORIZATION OF CLOSE PRIMES',
    paperFieldNotes: `
      <h3>Difference of Squares Breaks Bad Prime Generators</h3>
      <p>Every odd composite number <code>N = p · q</code> can be written as <code>N = a² − b² = (a − b)(a + b)</code>, where <code>a = (p + q) / 2</code> is the midpoint and <code>b = (q − p) / 2</code> is half the gap.</p>
      <p>If <code>p</code> and <code>q</code> are close together, then <code>a</code> sits <strong>right above <code>√N</code></strong>!</p>
      <p class="highlight"><strong><button class="codex-link" data-codex="rsa">Mathemagics (Book 0 companion) trick B6—difference of squares, a² − b² = (a − b)(a + b)—</button> Meets RSA:</strong> Start at <code>a = isqrt(N) + 1</code>. Check if <code>a² − N</code> is a perfect square. For this broken CA key, <code>a = 31,655, b = 12</code> hits on the <strong>very first step</strong>!</p>
    `,
    paperRigour: `
      <h3>Theorem (Fermat · Boneh 1999) — Close-Prime Vulnerability</h3>
      <p>If <code>|p − q| ≤ c · N^(1/4)</code>, then <code>a = (p+q)/2</code> satisfies <code>a − √N ≤ c² / 8</code>, so linear search upward from <code>⌈√N⌉</code> finds <code>b = √(a² − N)</code> in <code>O(c²)</code> steps:</p>
      <div class="eq-box">p = a − b = 31,643 &nbsp;&nbsp;|&nbsp;&nbsp; q = a + b = 31,667</div>
    `,
    marginNote: '"Remember Mathemagics trick B6 from the Book 0 companion—the difference of squares, a² − b² = (a − b)(a + b)? That exact high-school identity destroys real-world RSA keys when a poor RNG picks primes too close together." — V.',
    starterPython: `# Real Python 3 — Fermat Factorization on Close RSA Primes (OP-16!)
# Available: N (1002038881), isqrt(n), oracle.submit(p, q)

a = isqrt(N)
if a * a < N:
    a += 1

while True:
    b2 = a * a - N
    b = isqrt(b2)
    if b * b == b2:
        p = a - b
        q = a + b
        print("FERMAT HIT! a=", a, "b=", b, "-> p=", p, "q=", q)
        oracle.submit(p, q)
        break
    a += 1
`,
    benchmarks: {
      queries: { label: 'STEPS', bars: [95, 36, 18, 10, 6, 4], ideal: 1 },
      ops: { label: 'OPS', bars: [92, 48, 24, 14, 10, 6], ideal: 12 },
      lines: { label: 'FOOTPRINT', bars: [42, 90, 60, 30, 14, 8], ideal: 12 }
    }
  },

  wiener: {
    id: 'wiener',
    act: 'ACT 06C // SMALL PRIVATE EXPONENT',
    code: 'OP-28',
    shortName: 'Wiener d',
    name: 'WIENER\'S FRACTION',
    district: 'VAULT CA · SMARTCARD SIGNER',
    broker: 'ACADEMIC CORPUS // WIENER 1990',
    rewardModule: 'CONTINUED-FRACTION LENS',
    sourceTag: 'PILLAR II · WIENER SMALL-d RSA ATTACK',
    briefing: 'The CA\'s smartcard signer wanted fast signatures, so it chose a tiny private exponent d—leaving a huge public e = 1,276,673,976,727 for N = 1,466,226,271,669. Wiener (1990): when d < N^¼/3, the fraction k/d appears among the continued-fraction convergents of e/N. Step through them, test each candidate φ, and find the one whose quadratic has whole-number roots p and q.',
    intelDrop: 'PRIVATE EXPONENT d = 263 EXPOSED — N = 1,048,601 × 1,398,269: convergent #7 of e/N was k/d = 229/263, the first whose quadratic splits over the integers. A small d is never a free speed-up; real signers keep d full-size and speed up with CRT instead. The CA\'s sister service—an off-ledger crypto wallet—has its own randomness problem.',
    data: C28_WIENER,
    objective: 'Expand e/N as a continued fraction and test each convergent k/d: φ = (e·d − 1)/k must be a whole number just below N, and x² − (N − φ + 1)·x + N must have integer roots. Claim the convergent where √Δ is exact, then enter p.',
    paperTitle: 'PREPRINT 28-W // WIENER: CRYPTANALYSIS OF SHORT RSA SECRET EXPONENTS',
    paperFieldNotes: `
      <h3>A Fraction That Gives Away the Key</h3>
      <p>RSA keys satisfy <code>e·d = 1 + k·φ(N)</code> for some whole number <code>k</code>. Divide by <code>d·N</code> and, because <code>φ(N) ≈ N</code>:</p>
      <div class="eq-box">e / N ≈ k / d</div>
      <p>The public fraction <code>e/N</code> is an extremely close approximation of the secret fraction <code>k/d</code>. The best approximations of any fraction are its <button class="codex-link" data-codex="contfrac">continued-fraction convergents</button>—and when <code>d</code> is small, <code>k/d</code> is guaranteed to be one of them (<button class="codex-link" data-codex="wiener">Wiener's theorem</button>).</p>
      <p class="highlight"><strong>Test each convergent:</strong> <code>φ = (e·d − 1)/k</code> must be a whole number just below <code>N</code>. Then <code>p + q = N − φ + 1 = s</code> and <code>p·q = N</code>, so <code>p, q</code> are the roots of <code>x² − s·x + N</code>. Integer roots exist exactly when <code>Δ = s² − 4N</code> is a perfect square: <code>p = (s − √Δ)/2</code>.</p>
    `,
    paperRigour: `
      <h3>Theorem (Wiener 1990) — Short Secret Exponents</h3>
      <p>Let <code>N = pq</code> with <code>q &lt; p &lt; 2q</code>, and <code>ed ≡ 1 (mod φ(N))</code> with <code>d &lt; N^{1/4}/3</code>. Then <code>|e/N − k/d| &lt; 1/(2d²)</code>, so by Legendre's theorem <code>k/d</code> is a convergent of the continued fraction of <code>e/N</code>.</p>
      <div class="eq-box">e/N = [0; 1, 6, 1, 2, 1, 3, 2, 9, …] &nbsp;→&nbsp; 0/1, 1/1, 6/7, 7/8, 20/23, 27/31, 101/116, <strong>229/263</strong>, …</div>
      <p>Only <code>O(log N)</code> convergents exist, so the attack is polynomial-time. Boneh–Durfee (1999) push the bound to <code>d &lt; N^{0.292}</code> with lattices (Coppersmith's method).</p>
    `,
    marginNote: '"Euclid\'s algorithm, the one you used for gcd, is secretly a continued-fraction machine. Feed it e and N and it coughs up the private key." — V.',
    starterPython: `# Real Python 3 — Wiener's Continued-Fraction Attack on small-d RSA (OP-28!)
# Available: N, e, isqrt(n), oracle.submit(d, p)

# 1. Continued fraction of e/N (Euclid's algorithm, keeping the quotients)
terms = []
a, b = e, N
while b != 0:
    terms.append(a // b)
    a, b = b, a % b

# 2. Walk the convergents k/d and test each one
h0, h1 = 1, terms[0]
k0, k1 = 0, 1
for i in range(1, len(terms)):
    h0, h1 = h1, terms[i] * h1 + h0
    k0, k1 = k1, terms[i] * k1 + k0
    k, d = h1, k1
    if (e * d - 1) % k != 0:
        continue
    phi = (e * d - 1) // k
    if phi >= N or phi < N - 3 * isqrt(N):
        continue          # a real phi(N) sits just below N
    s = N - phi + 1       # = p + q
    disc = s * s - 4 * N  # = (q - p)^2
    r = isqrt(disc)
    if disc >= 0 and r * r == disc:
        p = (s - r) // 2
        print("CONVERGENT", i, ": k/d =", k, "/", d, "-> p =", p, "q =", (s + r) // 2)
        oracle.submit(d, p)
        break
`,
    benchmarks: {
      queries: { label: 'CONVERGENTS', bars: [90, 52, 28, 16, 10, 6], ideal: 8 },
      ops: { label: 'OPS', bars: [88, 54, 30, 18, 10, 6], ideal: 60 },
      lines: { label: 'FOOTPRINT', bars: [40, 86, 66, 34, 18, 8], ideal: 24 }
    }
  },

  ecdsa: {
    id: 'ecdsa',
    act: 'ACT 07B // ELLIPTIC CURVE CATASTROPHE',
    code: 'OP-17',
    shortName: 'ECDSA Reuse',
    name: 'NONCE REUSE',
    district: 'OFF-LEDGER EXCHANGE · WALLET',
    broker: 'ACADEMIC CORPUS // PS3 & BTC 2010',
    rewardModule: 'ECDSA SECANT SOLVER',
    sourceTag: 'PILLAR II · ECDSA REPEATED NONCE ATTACK',
    briefing: 'Two off-ledger wallet signatures share the EXACT same r-value (r = 3,812 mod 10,007)—proving the wallet reused its random nonce k! Intersect the two linear signature equations to extract both k and the wallet\'s master private key d!',
    intelDrop: 'WALLET PRIVATE KEY d = 4,219 EXTRACTED (NONCE k = 7,950): Reusing a single ECDSA nonce is instantly fatal—the bug that broke the PS3 signing key in 2010 and drained Android Bitcoin wallets in 2013 (a broken SecureRandom repeated nonces). Next: the exchange\'s edge API, whose token check says "no" a little too quickly.',
    data: C17_ECDSA,
    objective: 'Use the two signatures sharing r = 3,812 (mod n = 10,007) to solve k = (z₁ - z₂)·(s₁ - s₂)⁻¹ mod n and recover private key d = (s₁·k - z₁)·r⁻¹ mod n.',
    paperTitle: 'PREPRINT 17-E // ECDSA NONCE REUSE COLLAPSE',
    paperFieldNotes: `
      <h3>Two Equations, Two Unknowns — Game Over for ECDSA</h3>
      <p>Every <button class="codex-link" data-codex="ecdsa">ECDSA signature</button> <code>(r, s)</code> hides two secrets—the private key <code>d</code> and a fresh per-signature random nonce <code>k</code>—inside one equation: <code>s · k ≡ z + r · d (mod n)</code>.</p>
      <p>With one signature, 1 equation and 2 unknowns is unbreakable. But if a buggy wallet reuses the same <code>k</code> twice, both signatures have the <strong>same <code>r</code></strong>—giving you <strong>2 equations in 2 unknowns</strong>!</p>
      <p class="highlight"><strong>Subtract to Cancel <code>d</code>:</strong> <code>(s₁ − s₂) · k ≡ z₁ − z₂ (mod n)</code> immediately reveals <code>k</code>, and plugging <code>k</code> back in hands you the master private key <code>d</code> in 2 lines of algebra!</p>
    `,
    paperRigour: `
      <h3>Proposition — Deterministic Private-Key Extraction under ECDSA Nonce Reuse</h3>
      <p>Given two valid signatures <code>(r, s₁)</code> on hash <code>z₁</code> and <code>(r, s₂)</code> on <code>z₂ ≠ z₁</code> over prime group order <code>n</code>:</p>
      <div class="eq-box">k ≡ (z₁ − z₂) · (s₁ − s₂)⁻¹ (mod n)<br/>d ≡ (s₁ · k − z₁) · r⁻¹ (mod n)</div>
      <p>Because even a <em>partially biased</em> nonce leaks through lattice reduction (you will meet that attack later), modern standards use deterministic nonces (RFC 6979) or EdDSA, which derives its nonce deterministically from the key and message by design.</p>
    `,
    marginNote: '"Look at the 3D Dual-Signature Chamber: two slanted modular planes intersect along ONE blazing golden key spine—recovering both k = 7950 and master key d = 4219." — V.',
    starterPython: `# Real Python 3 — ECDSA Repeated-Nonce Private Key Recovery (OP-17!)
# Available: n (10007), r, z1, s1, z2, s2, mod_inv(a, m), oracle.submit(k, d)

# Step 1: Subtract the two equations to cancel private key d and isolate nonce k!
k = ((z1 - z2) * mod_inv(s1 - s2, n)) % n
if k < 0:
    k += n

# Step 2: Plug k back into s1 * k ≡ z1 + r * d (mod n) to extract master key d!
d = ((s1 * k - z1) * mod_inv(r, n)) % n
if d < 0:
    d += n

print("RECOVERED NONCE k =", k, "| PRIVATE KEY d =", d)
oracle.submit(k, d)
`,
    benchmarks: {
      queries: { label: 'SIGS', bars: [95, 32, 16, 10, 6, 4], ideal: 2 },
      ops: { label: 'OPS', bars: [92, 48, 24, 14, 10, 6], ideal: 8 },
      lines: { label: 'FOOTPRINT', bars: [44, 90, 62, 30, 15, 8], ideal: 8 }
    }
  },

  integral: {
    id: 'integral',
    act: 'ACT 08B // INTEGRAL / ZERO-SUM',
    code: 'OP-18',
    shortName: 'Integral 0',
    name: 'INTEGRAL ZERO',
    district: 'BLACK FOUNDRY · SILICON QA',
    broker: 'ACADEMIC CORPUS // KNUDSEN–WAGNER',
    rewardModule: 'ALL-SET ZERO-SUM PROBER',
    sourceTag: 'PILLAR I · INTEGRAL / DIVISION CRYPTANALYSIS',
    briefing: 'Differential looks at pairs; Linear looks at parities; Integral Cryptanalysis looks at whole SETS of inputs. Feed each of 4 foundry chips every 4-bit input (0..15), XOR all 16 outputs, and flag the chips whose XOR-sum is exactly 0x0—the ones that are genuine permutations, as a real cipher component must be.',
    intelDrop: 'BALANCED CHIPS EXPOSED (CHIP-A & CHIP-C): You have now touched all three great pillars of symmetric-key cryptanalysis—Differential, Linear, and Integral. Next: six live buses on Sub-Zero Mesh, three of them pure decoy static.',
    data: C18_INTEGRAL,
    objective: 'Saturate each of the 4 chips with all 16 inputs (0..15), compute the XOR-sum of all 16 outputs, and flag the balanced chips (XOR-sum == 0, i.e. the true permutations).',
    paperTitle: 'PREPRINT 18-I // INTEGRAL & ZERO-SUM DISTINGUISHERS',
    paperFieldNotes: `
      <h3>The 3rd Great Symmetric Attack: Saturate a Set &amp; XOR</h3>
      <p>Instead of picking two inputs with a fixed difference, <button class="codex-link" data-codex="integral">Integral Cryptanalysis</button> feeds a whole <strong>set</strong> of inputs: some input bits are <em>saturated</em> (they run through every possible value) while the rest stay fixed. Then it XORs the outputs over the set and looks for output bits that are <strong>balanced</strong> (XOR-sum 0) even after several rounds—something a random function would only do by luck.</p>
      <p>Why does it work? Any permutation hit with ALL of its inputs outputs every value exactly once, and <code>0 ⊕ 1 ⊕ 2 ⊕ … ⊕ 15 == 0</code>. So over the full input set, <em>every</em> permutation sums to 0—that alone tells you nothing about strength. The real attack uses smaller saturated slices of a big cipher and tracks how long balance survives the rounds.</p>
      <p class="highlight"><strong>Audit All 4 Chips:</strong> Each chip here is only 4 bits wide, so saturating all 16 inputs is the whole input space: the zero-sum test simply exposes which chips are true permutations (A and C) and which ones repeat outputs (B and D).</p>
    `,
    paperRigour: `
      <h3>Theorem (Knudsen–Wagner 2002 / Todo 2015 Division Property)</h3>
      <p>For any bijection <code>F : 𝔽₂ⁿ → 𝔽₂ⁿ</code> (<code>n ≥ 2</code>), summing over the <em>entire</em> input space gives:</p>
      <div class="eq-box">⨁_{x ∈ 𝔽₂ⁿ} F(x) = 0</div>
      <p>This holds for every permutation, so on its own it distinguishes nothing. A real integral distinguisher fixes some input bits, saturates a subset <code>S</code> of the others, and proves that certain output bits satisfy <code>⨁_{x ∈ S} F_r(x)[i] = 0</code> after <code>r</code> rounds (e.g. because their algebraic degree in the saturated bits is below <code>|S|</code>). Todo's Division Property automates tracking these balanced bits through multi-round AES, PRESENT, and ARX designs.</p>
    `,
    marginNote: '"Differential + Linear + Integral = the holy trinity of FSE/ToSC symmetric cryptanalysis. Now you have built working exploits for all three." — V.',
    starterPython: `# Real Python 3 — Integral / Zero-Sum Distinguisher (OP-18!)
# Available: oracle.chip_count (4), oracle.eval_chip(chip_id, x), oracle.flag(chip_id, is_balanced)

for cid in range(oracle.chip_count):
    xor_sum = 0
    for x in range(16):
        xor_sum ^= oracle.eval_chip(cid, x)
    is_balanced = (xor_sum == 0)
    print(f"CHIP {cid}: ALL-set XOR sum = {hex(xor_sum)} ->", "BALANCED (0)" if is_balanced else "NON-ZERO")
    oracle.flag(cid, is_balanced)
`,
    benchmarks: {
      queries: { label: 'EVALS', bars: [92, 48, 25, 14, 9, 5], ideal: 64 },
      ops: { label: 'OPS', bars: [85, 55, 32, 20, 12, 6], ideal: 180 },
      lines: { label: 'FOOTPRINT', bars: [48, 92, 62, 28, 14, 8], ideal: 8 }
    }
  },

  pohlig: {
    id: 'pohlig',
    act: 'ACT 11B // SMOOTH GROUP ORDER',
    code: 'OP-19',
    shortName: 'Pohlig-H',
    name: 'SMOOTH ORBIT',
    district: 'RELAY RING · DH GATEWAY',
    broker: 'ACADEMIC CORPUS // POHLIG–HELLMAN',
    rewardModule: 'CRT ORBIT STITCHER',
    sourceTag: 'PILLAR II · POHLIG–HELLMAN + CRT',
    briefing: 'A Diffie-Hellman relay picked prime p = 211—whose group order p - 1 = 210 = 2 × 3 × 5 × 7 is completely smooth! Project 2^x ≡ h (mod 211) onto the 4 tiny gear subgroups and stitch them via the Chinese Remainder Theorem to recover x in 17 steps!',
    intelDrop: 'DH SECRET x = 173 RECOVERED VIA CRT: Use safe primes p = 2q + 1 so p − 1 = 2q has a huge prime factor q—the order-2 gear still leaks x mod 2 (one bit), but Pohlig–Hellman can no longer shatter the rest. Orbital Comms just broadcast one unpadded RSA dispatch to three relays with e = 3...',
    data: C19_POHLIG,
    objective: 'Project 2^x ≡ h (mod 211) into subgroups of orders 2, 3, 5, and 7 to find (x mod 2, x mod 3, x mod 5, x mod 7), then recombine via CRT.',
    paperTitle: 'PREPRINT 19-P // POHLIG–HELLMAN SUBGROUP REDUCTION',
    paperFieldNotes: `
      <h3>Shattering a Big Clock into Four Tiny Gears</h3>
      <p>The group order <code>p − 1 = 210</code> factors cleanly into <code>2 × 3 × 5 × 7</code>. Raising both sides of <code>g^x ≡ h (mod p)</code> to the power <code>210 / q</code> collapses the whole 210-step clock into a tiny <strong>q-tooth gear</strong>!</p>
      <p>Solving each tiny gear independently takes only <code>2 + 3 + 5 + 7 = 17</code> checks instead of 210. Then the <button class="codex-link" data-codex="pohlig">Chinese Remainder Theorem (CRT)</button> locks all 4 gear notches into the exact unique exponent <code>x = 173</code>!</p>
      <p class="highlight"><strong>Watch the 3D Planetary Gears:</strong> Crack each subgroup ring (mod 2, 3, 5, 7) to align all four golden notches, then fire CRT STITCH!</p>
    `,
    paperRigour: `
      <h3>Theorem (Pohlig–Hellman 1978) — Smooth-Order DLog Complexity</h3>
      <p>If <code>|G| = p − 1 = ∏ q_i^{e_i}</code>, projecting into each prime-power subgroup reduces discrete log complexity from <code>O(√p)</code> down to <code>O(∑ e_i (log p + √q_i))</code>:</p>
      <div class="eq-box">(g^{(p-1)/q_i})^{x mod q_i} ≡ h^{(p-1)/q_i} (mod p) &nbsp;⇒&nbsp; x = CRT({x mod q_i})</div>
    `,
    marginNote: '"Four tiny gears spinning independently: 2 + 3 + 5 + 7 = 17 checks instead of 210. For 2048-bit DH with smooth p-1, this turns millennia into milliseconds." — V.',
    starterPython: `# Real Python 3 — Pohlig-Hellman + CRT Discrete Log (OP-19!)
# Available: p (211), g (2), h, factors ([2,3,5,7]), pow(a,b,m), crt_combine(rems, mods), oracle.submit(x)

rems = []
for q in factors:
    exp = (p - 1) // q
    gq = pow(g, exp, p)
    hq = pow(h, exp, p)
    for r in range(q):
        if pow(gq, r, p) == hq:
            rems.append(r)
            break

x = crt_combine(rems, factors)
print("SUBGROUP REMAINDERS:", rems, "-> CRT SECRET x =", x)
oracle.submit(x)
`,
    benchmarks: {
      queries: { label: 'SUB-ORBITS', bars: [95, 42, 22, 12, 8, 4], ideal: 4 },
      ops: { label: 'OPS', bars: [90, 56, 30, 18, 10, 6], ideal: 45 },
      lines: { label: 'FOOTPRINT', bars: [44, 90, 62, 30, 15, 8], ideal: 13 }
    }
  },

  hastad: {
    id: 'hastad',
    act: 'ACT 12B // LOW-EXPONENT RSA',
    code: 'OP-20',
    shortName: 'Hastad e=3',
    name: 'HASTAD BROADCAST',
    district: 'ORBITAL COMMS · RSA-3',
    broker: 'ACADEMIC CORPUS // HÅSTAD 1988',
    rewardModule: 'CRT CUBE-ROOT PRISM',
    sourceTag: 'PILLAR II · HÅSTAD BROADCAST RSA ATTACK',
    briefing: 'Syndicate command sent the SAME unpadded numeric dispatch M to 3 regional relays using public exponent e = 3 across distinct RSA moduli N₁=1927, N₂=3127, N₃=5893. Combine all 3 ciphertexts via CRT to reconstruct exact M³ and take its integer cube root—without factoring ANY modulus!',
    intelDrop: 'DISPATCH M = 1,337 RECOVERED WITHOUT FACTORING A SINGLE RSA KEY: Textbook RSA with e = 3 and no randomized OAEP padding collapses under broadcast. The relay\'s TLS terminator does pad (PKCS#1 v1.5)—and then tells you whether it liked the padding.',
    data: C20_HASTAD,
    objective: 'Recombine (c₁ mod N₁), (c₂ mod N₂), (c₃ mod N₃) via CRT to obtain C = M³ < N₁N₂N₃, then compute exact integer cube root M = icbrt(C).',
    paperTitle: 'PREPRINT 20-H // HÅSTAD BROADCAST ATTACK ON TEXTBOOK RSA',
    paperFieldNotes: `
      <h3>Breaking Three RSA Vaults Without Factoring Any of Them</h3>
      <p>When a sender encrypts the same message <code>M</code> under <code>e = 3</code> to three different recipients (<code>N₁, N₂, N₃</code>), we intercept:</p>
      <p><code>c₁ ≡ M³ (mod N₁)</code>, <code>c₂ ≡ M³ (mod N₂)</code>, <code>c₃ ≡ M³ (mod N₃)</code>.</p>
      <p>By the <button class="codex-link" data-codex="hastad">Chinese Remainder Theorem</button>, these three clues uniquely determine <code>M³ mod (N₁·N₂·N₃)</code>. Because <code>M &lt; N₁, N₂, N₃</code>, we have <code>M³ &lt; N₁·N₂·N₃</code>—meaning the modulo <strong>never wrapped at all</strong>! Take a plain integer cube root <code>∛C</code> and <code>M = 1337</code> pops right out!</p>
    `,
    paperRigour: `
      <h3>Theorem (Håstad 1988) — Small-Exponent Broadcast Insecurity</h3>
      <p>Given <code>e</code> pairwise-coprime RSA moduli <code>N₁, …, N_e</code> and unpadded ciphertexts <code>c_i ≡ M^e (mod N_i)</code> with <code>0 ≤ M &lt; min_i N_i</code>:</p>
      <div class="eq-box">C = CRT({c_i}, {N_i}) = M^e ∈ ℤ &nbsp;⇒&nbsp; M = ⌊C^{1/e}⌋</div>
      <p>Remediated in practice by randomized padding schemes (RSA-OAEP / PKCS#1 v2.2).</p>
    `,
    marginNote: '"You never factored N₁, N₂, or N₃—yet you decrypted all three RSA transmissions in 3 lines of Python. That is why textbook RSA is forbidden in production." — V.',
    starterPython: `# Real Python 3 — Håstad Broadcast Attack on e = 3 RSA (OP-20!)
# Available: moduli ([N1, N2, N3]), ciphers ([c1, c2, c3]), crt_combine(rems, mods), icbrt(n), oracle.submit(M)

C = crt_combine(ciphers, moduli)
M = icbrt(C)
print("CRT COMBINED M^3 =", C, "-> EXACT CUBE ROOT M =", M)
oracle.submit(M)
`,
    benchmarks: {
      queries: { label: 'CIPHERS', bars: [95, 36, 18, 10, 6, 4], ideal: 3 },
      ops: { label: 'OPS', bars: [92, 48, 24, 14, 10, 6], ideal: 6 },
      lines: { label: 'FOOTPRINT', bars: [55, 92, 58, 28, 14, 8], ideal: 4 }
    }
  },

  bleich: {
    id: 'bleich',
    act: 'ACT 12C // RSA PADDING ORACLE',
    code: 'OP-29',
    shortName: 'Bleichenbacher',
    name: 'MILLION MESSAGE ORACLE',
    district: 'ORBITAL COMMS · TLS-RSA TERMINATOR',
    broker: 'ACADEMIC CORPUS // BLEICHENBACHER 1998',
    rewardModule: 'PKCS#1 INTERVAL VISE',
    sourceTag: 'PILLAR II · BLEICHENBACHER PKCS#1 v1.5 ORACLE',
    briefing: 'The orbital relay terminates TLS-RSA (PKCS#1 v1.5, e = 65537) on a 42-bit modulus n = 5,497,642,549,571—and answers every handshake with one tell-tale bit: does the decrypted block start 00 02? Multiply the captured ciphertext c by sᵉ, ask, and every "yes" squeezes the interval [a, b] that must contain the plaintext. Shrink it to a single number, then read the message.',
    intelDrop: 'BLOCK 00 02 5C 00 4F 4B → "OK" RECOVERED IN 689 ORACLE QUERIES: one padding bit per query is enough to decrypt RSA without the key (Bleichenbacher 1998; reborn as ROBOT in 2017). Real fixes: RSA-OAEP, constant-time unpadding, or no RSA key exchange at all. Next: an ECDH handshake node that never checks whether your point is actually on its curve.',
    data: C29_BLEICH,
    objective: 'Find conforming multipliers s (the oracle says 00 02), narrow M = [a, b] with each one (step 3), repeat until a = b, then decode the 6-byte block 00 02 | PS | 00 | message and submit the message.',
    paperTitle: 'PREPRINT 29-B // BLEICHENBACHER CHOSEN-CIPHERTEXT ATTACK ON PKCS#1 v1.5',
    paperFieldNotes: `
      <h3>One Bit per Query Decrypts RSA</h3>
      <p>RSA is <strong>multiplicative</strong>: <code>(c · sᵉ)ᵈ ≡ m · s (mod n)</code>. So without the key you can ask the server to decrypt <code>m·s</code> for any <code>s</code> you like. The server only says whether the result is <em>PKCS#1-conforming</em>—whether its 6-byte block starts <code>00 02</code>, i.e. <code>2B ≤ m·s mod n &lt; 3B</code> with <code>B = 2³²</code>.</p>
      <p>Every "yes" is an equation: <code>2B ≤ m·s − r·n ≤ 3B − 1</code> for some whole <code>r</code>. Divide by <code>s</code> and you get a new, narrower window for <code>m</code>. That is the <button class="codex-link" data-codex="bleich">Bleichenbacher</button> loop: <strong>find s (step 2) → narrow [a, b] (step 3)</strong>.</p>
      <p class="highlight"><strong>Doubling trick:</strong> once one interval is left, step 2c picks the next <code>s</code> about twice as large, so each round roughly halves <code>[a, b]</code>. Here the very first "yes" (after 660 tries) shrinks 2³² candidates to about 4 million; 20 more rounds of a few queries each pin <code>m</code> exactly.</p>
    `,
    paperRigour: `
      <h3>Bleichenbacher (CRYPTO 1998) — Adaptive Chosen-Ciphertext Attack</h3>
      <p>Start with <code>M₀ = {[2B, 3B − 1]}</code>. Step 2a: smallest <code>s₁ ≥ n/(3B)</code> with <code>c·s₁ᵉ</code> conforming. Step 2b (several intervals): next conforming <code>s &gt; sᵢ₋₁</code>. Step 2c (one interval <code>[a, b]</code>): <code>r ≥ 2(b·sᵢ₋₁ − 2B)/n</code>, <code>(2B + rn)/b ≤ s &lt; (3B + rn)/a</code>. Step 3:</p>
      <div class="eq-box">Mᵢ = ⋃ [ max(a, ⌈(2B + rn)/s⌉), min(b, ⌊(3B − 1 + rn)/s⌋) ] &nbsp;for &nbsp;(a·s − 3B + 1)/n ≤ r ≤ (b·s − 2B)/n</div>
      <p>Here the oracle is the textbook "first two bytes" check on a 6-byte modulus (real PKCS#1 also needs ≥ 8 padding bytes and a 00 separator). Real 2048-bit attacks need from thousands to millions of queries depending on how strict the oracle is—hence "the million message attack".</p>
    `,
    marginNote: '"You never saw d. You only learned, 689 times, whether a block started with 00 02. Error messages are part of the cipher." — V.',
    starterPython: `# Real Python 3 — Bleichenbacher 1998 PKCS#1 v1.5 padding oracle (OP-29!)
# Available: n, e, c, k (modulus bytes), oracle.conforming(s), oracle.queries(), oracle.submit(m),
#            bb_narrow(M, s, n, B), bb_r_min(a, b, s, n, B), bb_s_window(a, b, r, n, B)
# (the bb_* helpers do the ~80-bit products like r*n and a*s with exact big integers)

B = 2 ** (8 * (k - 2))
M = [[2 * B, 3 * B - 1]]        # conforming m starts 00 02  ->  2B <= m < 3B

# Step 2a: smallest s >= n/(3B) such that c * s^e still decrypts to 00 02 ...
s = (n + 3 * B - 1) // (3 * B)
while not oracle.conforming(s):
    s += 1
M = bb_narrow(M, s, n, B)       # Step 3

# Steps 2b / 2c + 3 until a single value is left
while len(M) > 1 or M[0][0] != M[0][1]:
    if len(M) > 1:
        s += 1
        while not oracle.conforming(s):
            s += 1
    else:
        a, b = M[0]
        r = bb_r_min(a, b, s, n, B)
        found = False
        while not found:
            lo, hi = bb_s_window(a, b, r, n, B)
            for t in range(lo, hi + 1):
                if oracle.conforming(t):
                    s = t
                    found = True
                    break
            r += 1
    M = bb_narrow(M, s, n, B)

m = M[0][0]
print("m =", m, "-> last two bytes:", chr(m // 256 % 256) + chr(m % 256), "|", oracle.queries(), "oracle queries")
oracle.submit(m)
`,
    benchmarks: {
      queries: { label: 'ORACLE QUERIES', bars: [86, 58, 32, 18, 10, 6], ideal: 400 },
      ops: { label: 'OPS', bars: [44, 86, 64, 32, 16, 8], ideal: 800 },
      lines: { label: 'FOOTPRINT', bars: [38, 84, 70, 36, 18, 8], ideal: 27 }
    }
  },

  timing: {
    id: 'timing',
    act: 'ACT 09B // MICROSECOND SIDE-CHANNEL',
    code: 'OP-21',
    shortName: 'Timing MAC',
    name: 'TIMING LEAK',
    district: 'EDGE API · AUTH VERIFIER',
    broker: 'ACADEMIC CORPUS // KOCHER 1996',
    rewardModule: 'CHRONOMETER TIMING PROBER',
    sourceTag: 'PILLAR IV · EARLY-EXIT TIMING ORACLE',
    briefing: 'The edge gateway compares your 4-hex-digit MAC token one character at a time and exits immediately on the first mismatch! Every correct prefix character adds +22 µs of server latency. Measure microsecond spikes across 0–F to steal the secret auth token!',
    intelDrop: 'MAC TOKEN "A7F3" STOLEN VIA LATENCY SPIKES: Early-exit comparison turns 16⁴ = 65,536 brute-force guesses into 4 × 16 = 64 timing probes. Always use constant-time compare (hmac.compare_digest). Next: the Black Foundry, where four chips claim to be cipher-grade permutations.',
    data: C21_TIMING,
    objective: 'Probe candidate hex digits (0–F) left-to-right via oracle.measure_us(guess), averaging 3 samples to defeat jitter and lock the slowest-responding hex digit at each position.',
    paperTitle: 'PREPRINT 21-T // EARLY-EXIT MAC TIMING SIDE-CHANNEL',
    paperFieldNotes: `
      <h3>When a Server Takes 22 Microseconds Longer to Say "No"</h3>
      <p>A careless developer checks your auth token with <code>if guess == secret:</code>. Inside the CPU, string comparison stops on the <strong>very first wrong character</strong>!</p>
      <p>When your guess matches the first hex digit, the loop survives one extra iteration and takes <code>+22 µs</code> longer. Even with <code>±2.4 µs</code> network jitter, averaging 3 timing probes per digit turns <button class="codex-link" data-codex="timing">latency into a glowing beacon</button>!</p>
      <p class="highlight"><strong>Exponential Collapse:</strong> Cracking 4 hex characters drops from <code>16⁴ = 65,536</code> guesses down to just <code>4 × 16 = 64</code> timing measurements!</p>
    `,
    paperRigour: `
      <h3>Side-Channel Model (Kocher 1996 · Crosby–Wallach 2009)</h3>
      <p>Let <code>T(g) = T₀ + Δt · lcp(g, s) + ε</code> with prefix match length <code>lcp</code> and zero-mean network jitter <code>ε</code>. Averaging <code>k</code> trials shrinks the noise variance to <code>1/k</code> of its value (the standard deviation by <code>1/√k</code>), isolating each byte sequentially in <code>O(k · |Σ| · L)</code> probes rather than <code>O(|Σ|^L)</code>.</p>
      <div class="eq-box">Countermeasure: constant-time XOR accumulation (hmac.compare_digest)</div>
    `,
    marginNote: '"Click SCAN NEXT DIGIT to watch the 3D 16-column chronometer spike on the true hex character—then see how clean the 14-line Python 3 timing extractor is." — V.',
    starterPython: `# Real Python 3 — Remote Microsecond MAC Timing Attack (OP-21!)
# Available: hex_chars ("0123456789ABCDEF"), oracle.measure_us(guess), oracle.submit(token)

found = ""
for pos in range(4):
    best_ch = "0"
    best_us = -1.0
    for ch in hex_chars:
        probe = found + ch + ("0" * (3 - pos))
        avg_us = (oracle.measure_us(probe) + oracle.measure_us(probe) + oracle.measure_us(probe)) / 3.0
        if avg_us > best_us:
            best_us = avg_us
            best_ch = ch
    found = found + best_ch
    print(f"POS {pos}: LOCKED '{best_ch}' (avg {best_us:.1f} us)")

oracle.submit(found)
`,
    benchmarks: {
      queries: { label: 'PROBES', bars: [45, 88, 64, 34, 18, 10], ideal: 192 },
      ops: { label: 'OPS', bars: [48, 86, 62, 32, 18, 10], ideal: 260 },
      lines: { label: 'FOOTPRINT', bars: [42, 90, 62, 30, 15, 8], ideal: 14 }
    }
  },

  lwe: {
    id: 'lwe',
    act: 'ACT 10B // POST-QUANTUM LWE',
    code: 'OP-22',
    shortName: 'Toy-LWE',
    name: 'NOISY LWE',
    district: 'QUANTUM SHIELD · ML-KEM LAB',
    broker: 'ACADEMIC CORPUS // REGEV 2005',
    rewardModule: 'LWE ERROR DECODER',
    sourceTag: 'PILLAR III · LEARNING WITH ERRORS (POST-QUANTUM)',
    briefing: 'You have reached the foundation of post-quantum cryptography (NIST ML-KEM / Kyber): Learning With Errors (LWE)! Twelve public equations hide secret vector s = (s₀, s₁) mod 97 behind tiny noise e ∈ {-1, 0, +1}. Exploit the low dimension by inverting 9 error hypotheses to snap the noisy hyperplane into focus!',
    intelDrop: 'POST-QUANTUM LWE SECRET s = (19, 43) RECOVERED: Without the noise e, Gaussian elimination solves the equations instantly. Real ML-KEM uses dimension 512–1024 and its best known attacks are lattice reductions costing well over 2^128 operations. Meanwhile, the OP-17 wallet patched nonce reuse—but its new RNG only fills the bottom 6 bits.',
    data: C22_LWE,
    objective: 'Test the 9 bounded error pairs (e₀, e₁) ∈ {-1, 0, +1}² on the first two samples mod 97, invert the 2×2 matrix to get candidate s = (s₀, s₁), and lock the unique s whose residuals stay within ±1 across all 12 samples.',
    paperTitle: 'PREPRINT 22-Q // LEARNING WITH ERRORS & QUANTUM RESISTANCE',
    paperFieldNotes: `
      <h3>Why a Tiny Pinch of Noise Protects the Post-Quantum Internet</h3>
      <p>Normal linear equations <code>a₀·s₀ + a₁·s₁ ≡ b (mod 97)</code> are trivial to solve with high-school algebra. <button class="codex-link" data-codex="lwe">Oded Regev's 2005 LWE breakthrough</button> adds a tiny random nudge <code>e ∈ {-1, 0, +1}</code> to every equation!</p>
      <p>Because our lab instance is only 2-dimensional with tiny error <code>{-1, 0, +1}</code>, there are only <code>3 × 3 = 9</code> possible noise pairs <code>(e₀, e₁)</code> on the first two samples! Try all 9, invert the 2×2 matrix mod 97, and check which <code>s = (s₀, s₁)</code> keeps all 12 residuals inside <code>[-1, +1]</code>!</p>
      <p class="highlight"><strong>The Big Insight:</strong> Real NIST ML-KEM (Kyber) works in dimension 512–1024 with similarly <em>narrow</em> noise (centered-binomial, η = 2 or 3). Its security does not come from the number of noise guesses but from the cost of the best lattice-reduction attacks (BKZ), which in these dimensions is far beyond reach—classically and, as far as anyone knows, quantumly.</p>
    `,
    paperRigour: `
      <h3>Definition (Regev 2005 · NIST FIPS 203 ML-KEM) — Search-LWE</h3>
      <p>Given samples <code>(a_i, b_i) ∈ ℤ_q^n × ℤ_q</code> where <code>b_i ≡ ⟨a_i, s⟩ + e_i (mod q)</code> with small error <code>|e_i| ≤ B</code>, recover <code>s ∈ ℤ_q^n</code>:</p>
      <div class="eq-box">s* = A⁻¹(b − e*) mod q &nbsp;&nbsp;s.t.&nbsp;&nbsp; ‖b − A·s*‖_∞ (centered mod q) ≤ 1</div>
      <p>Regev (2005) showed that worst-case lattice problems (GapSVP / SIVP) reduce—via a quantum reduction—<em>to</em> average-case LWE: solving random LWE instances would solve hard lattice problems in every instance. Conversely, lattice reduction (OP-10's LLL, BKZ) is the main tool for attacking LWE.</p>
    `,
    marginNote: '"You just broke a low-dimension LWE instance. Real ML-KEM keeps the noise just as narrow (centered binomial, η = 2 or 3) but works in dimension 512–1024, where lattice reduction—not noise guessing—sets the attack cost." — V.',
    starterPython: `# Real Python 3 — Low-Dimension LWE Error-Hypothesis Solver (OP-22!)
# Available: q (97), samples (12 rows of [a0, a1, b]), mod_inv(a, m), centered_mod(v, q), oracle.submit(s0, s1)

a00, a01, b0 = samples[0]
a10, a11, b1 = samples[1]
det = ((a00 * a11 - a01 * a10) % q + q) % q
det_inv = mod_inv(det, q)

for e0 in [-1, 0, 1]:
    for e1 in [-1, 0, 1]:
        r0 = b0 - e0
        r1 = b1 - e1
        s0 = (((a11 * r0 - a01 * r1) * det_inv) % q + q) % q
        s1 = (((-a10 * r0 + a00 * r1) * det_inv) % q + q) % q
        max_err = 0
        for row in samples:
            err = abs(centered_mod(row[2] - (row[0] * s0 + row[1] * s1), q))
            if err > max_err:
                max_err = err
        if max_err <= 1:
            print("LWE HYPERPLANE LOCKED! s =", [s0, s1], "| max residual =", max_err)
            oracle.submit(s0, s1)
`,
    benchmarks: {
      queries: { label: 'SAMPLES', bars: [92, 46, 24, 14, 9, 5], ideal: 12 },
      ops: { label: 'OPS', bars: [85, 58, 32, 18, 12, 6], ideal: 220 },
      lines: { label: 'FOOTPRINT', bars: [40, 88, 66, 32, 16, 8], ideal: 18 }
    }
  },

  hnp: {
    id: 'hnp',
    act: 'ACT 13 // LATTICE ECDSA BREAK',
    code: 'OP-23',
    shortName: 'HNP 6D LLL',
    name: 'BIASED NONCE HNP',
    district: 'COLD STORAGE · HARDWARE HSM',
    broker: 'ACADEMIC CORPUS // NGUYEN–SHPARLINSKI',
    rewardModule: '6D LLL HNP REDUCER',
    sourceTag: 'PILLAR III · BIASED-NONCE ECDSA VIA 6×6 LLL',
    briefing: 'The wallet fixed OP-17\'s nonce reuse—every signature now uses a DIFFERENT nonce k_i! Yet a buggy RNG only fills the bottom 6 bits: every nonce satisfies 0 < k_i < 64, while n = 10,007 is about 2^13.3—so roughly the top 7.3 bits of each nonce are always zero. Embed 4 biased signatures into a 6×6 Kannan lattice and run real multi-dimensional LLL to pull private key d = 6,137 straight out of thin air!',
    intelDrop: 'PRIVATE KEY d = 6,137 EXTRACTED FROM 4 BIASED NONCES: Even a few always-zero nonce bits across signatures destroy ECDSA under LLL—the attack class behind real breaks such as TPM-Fail (2019). Back to Speck next: time to learn where that magic Δ₀ = (0x0040, 0) actually came from.',
    data: C23_HNP,
    objective: 'Run real 6×6 LLL lattice reduction (lll_reduce(basis, 0.99)) on the 4 biased-nonce ECDSA equations to find the short vector containing private key d.',
    paperTitle: 'PREPRINT 23-L // HIDDEN NUMBER PROBLEM ON BIASED ECDSA',
    paperFieldNotes: `
      <h3>Four Different Nonces — Still Completely Broken by LLL!</h3>
      <p>Unlike OP-17, the wallet never reused a nonce twice. Instead, its defective hardware RNG only fills the bottom 6 bits (<code>0 &lt; k_i &lt; 64</code> out of <code>n = 10,007</code>).</p>
      <p>Each signature rearranges into <code>k_i ≡ u_i + t_i · d (mod n)</code>. Placing all 4 equations into a <strong>6-dimensional <button class="codex-link" data-codex="hnp">Boneh–Venkatesan / Kannan Lattice</button></strong> makes the true secret <code>(k_i − 32, d·B/n, B)</code> an unusually short vector—so <strong>real 6×6 LLL</strong> isolates private key <code>d = 6,137</code> in milliseconds!</p>
    `,
    paperRigour: `
      <h3>Theorem (Howgrave-Graham &amp; Smart 2001 · Nguyen–Shparlinski 2002)</h3>
      <p>Given <code>m = 4</code> ECDSA signatures with <code>0 &lt; k_i &lt; B = 64</code> modulo prime <code>n = 10,007</code>, form the <code>(m+2)×(m+2)</code> centered HNP lattice basis <code>L</code> with rows <code>n·e_i</code>, <code>(t_1,…,t_m, B/n, 0)</code>, and <code>(u_1−B/2,…,u_m−B/2, 0, B)</code>. Numbering vector coordinates from 0 as the dock does (<code>v₀ … v₅</code> for <code>m = 4</code>), the target vector is <code>(k_1−B/2, …, k_4−B/2, d·B/n, B)</code>:</p>
      <div class="eq-box">v ∈ LLL(L) with |v₅| = B &nbsp;⇒&nbsp; d ≡ ±(v₄ · n / B) (mod n)</div>
    `,
    marginNote: '"This is the moment Pillar II (ECDSA) and Pillar III (LLL Lattices) fuse into one of the most devastating real-world attacks in modern cryptanalysis." — V.',
    starterPython: `# Real Python 3 — 6x6 LLL Hidden Number Problem on Biased ECDSA (OP-23!)
# Available: n (10007), B (64), basis (6x6 lattice), sigs (4 dicts), lll_reduce(M, delta), oracle.submit(d)

reduced = lll_reduce(basis, 0.99)
for row in reduced:
    if abs(abs(row[5]) - B) < 0.001:
        sign = 1 if row[5] > 0 else -1
        cand = (int(round((sign * row[4] * n) / B)) % n + n) % n
        all_small = True
        for sg in sigs:
            k_i = ((sg["u"] + sg["t"] * cand) % n + n) % n
            if k_i >= B:
                all_small = False
        if all_small:
            print("6D LLL ISOLATED PRIVATE KEY d =", cand)
            oracle.submit(cand)
            break
`,
    benchmarks: {
      queries: { label: 'SIGS', bars: [95, 36, 18, 10, 6, 4], ideal: 4 },
      ops: { label: 'OPS', bars: [86, 56, 30, 18, 10, 6], ideal: 80 },
      lines: { label: 'FOOTPRINT', bars: [42, 88, 64, 30, 15, 8], ideal: 15 }
    }
  },

  ecc: {
    id: 'ecc',
    act: 'ACT 14 // ELLIPTIC CURVE CONFINEMENT',
    code: 'OP-24',
    shortName: 'Invalid ECC',
    name: 'INVALID CURVE',
    district: 'HANDSHAKE CORE · ECDH NODE',
    broker: 'ACADEMIC CORPUS // BIEHL–MEYER–MÜLLER',
    rewardModule: 'TWIST CURVE CONFINER',
    sourceTag: 'PILLAR II · INVALID-CURVE ECC ATTACK OVER 𝔽_101',
    briefing: 'An ECDH node computes Q = d·P on y² = x³ + 2x + 44 (mod 101)—a curve of prime order 109—but NEVER checks whether your submitted point P actually lies on that curve! The point-addition and doubling formulas never use b, so send 3 points of tiny prime orders 3, 5 and 7 taken from other (invalid) curves, then stitch d mod 3, 5, 7 via CRT!',
    intelDrop: 'ECDH SECRET d = 79 EXTRACTED VIA INVALID CURVES: Short-Weierstrass formulas never touch b, so production ECDH MUST validate y² ≡ x³ + ax + b (mod p) before scalar multiplication. Next: the Silicon Foundry smartcard—where the math is fine, but the power line talks.',
    data: C24_ECC,
    objective: 'Query the server with 3 invalid-curve points of orders 3, 5, and 7 over 𝔽_101, solve each tiny discrete log Q_i = (d mod q_i)·P_i, and recombine via CRT.',
    paperTitle: 'PREPRINT 24-E // INVALID-CURVE SMALL-SUBGROUP ECC ATTACK',
    paperFieldNotes: `
      <h3>The Invisible Parameter <code>b</code> in Elliptic Curve Addition</h3>
      <p>On <code>y² ≡ x³ + 2x + 44 (mod 101)</code> two different points are added with slope <code>λ = (y₂ − y₁) / (x₂ − x₁)</code>, and a point is doubled with <code>λ = (3x₁² + a) / (2y₁)</code>. Look closely: <strong>the constant <code>b = 44</code> appears in neither formula!</strong> The honest curve has prime order 109, so it has no small subgroups to exploit.</p>
      <p>If the server forgets to verify that your point <code>P</code> is on the real curve, you can feed it points from <button class="codex-link" data-codex="ecc">invalid curves</button> <code>b' ∈ {13, 77, 49}</code>. Those curves have orders 102, 115 and 91, and you pick a <strong>point</strong> of tiny prime order <code>3, 5, 7</code> on each—leaking <code>d mod 3</code>, <code>d mod 5</code>, and <code>d mod 7</code>.</p>
      <p><strong>Honest caveat:</strong> CRT only gives <code>d mod 105</code>. That is enough here because <code>d = 79 &lt; 105</code>; a real attacker keeps harvesting small-order points until the product of the orders exceeds the real group order.</p>
    `,
    paperRigour: `
      <h3>Theorem (Biehl–Meyer–Müller 2000, CRYPTO) — Invalid-Curve Confinement</h3>
      <p>Short-Weierstrass group laws depend only on <code>a</code>, not <code>b</code>. Submitting <code>P_i ∈ E_{a,b'_i}(𝔽_p)</code> of small order <code>q_i</code> to an unvalidated ECDH oracle leaks <code>d mod q_i</code> in <code>O(q_i)</code> steps:</p>
      <div class="eq-box">Q_i = d · P_i = (d mod q_i) · P_i &nbsp;⇒&nbsp; d ≡ CRT({d mod q_i}, {q_i}) (mod ∏ q_i)</div>
      <p>Recovery is unique once <code>∏ q_i</code> exceeds the order of the honest group (here <code>105 &lt; 109</code>, so the toy relies on <code>d &lt; 105</code>).</p>
    `,
    marginNote: '"Click any of the 3 orbiting invalid-curve rings in 3D space—or run the real 𝔽_101 ec_mul Python exploit—to drain the ECDH private scalar d = 79." — V.',
    starterPython: `# Real Python 3 — Invalid-Curve Small-Subgroup ECC Attack over F_101 (OP-24!)
# Available: p (101), a (2), probes (list of {ord, P, Q}), ec_mul(k, P, a, p), crt_combine(rems, mods), oracle.submit(d)

rems = []
mods = []
for pr in probes:
    ord_q = pr["ord"]
    P = pr["P"]
    Q = pr["Q"]
    for r in range(ord_q):
        cand = ec_mul(r, P, a, p)
        if cand != None and cand[0] == Q[0] and cand[1] == Q[1]:
            rems.append(r)
            mods.append(ord_q)
            print(f"INVALID CURVE (ord={ord_q}): d ≡ {r} (mod {ord_q})")
            break

d = crt_combine(rems, mods)
print("CRT RECOVERED ECDH PRIVATE SCALAR d =", d)
oracle.submit(d)
`,
    benchmarks: {
      queries: { label: 'CURVES', bars: [95, 38, 20, 12, 6, 4], ideal: 3 },
      ops: { label: 'OPS', bars: [90, 52, 28, 16, 10, 6], ideal: 45 },
      lines: { label: 'FOOTPRINT', bars: [42, 88, 64, 30, 15, 8], ideal: 16 }
    }
  },

  sattrail: {
    id: 'sattrail',
    act: 'ACT 15 // AUTOMATED TRAIL SEARCH',
    code: 'OP-25',
    shortName: 'SAT Trail',
    name: 'SAT TRAIL FORGE',
    district: 'SOLVER CLUSTER · ARX SEARCH',
    broker: 'ACADEMIC CORPUS // MOUHA · BIRYUKOV',
    rewardModule: 'LIPMAA-MORIAI SAT SEARCHER',
    sourceTag: 'PILLAR I · AUTOMATED 3R SPECK32/64 TRAIL SEARCH',
    briefing: 'Why do Gohr\'s 2019 neural distinguisher and the Speck32/64 work that followed it—including OP-05, OP-06, and Paper 1—start from input difference Δ₀ = (0x0040, 0x0000)? Sweep all 16 single-bit differences, follow each one\'s carry-free trail through 3 Speck32/64 rounds with exact Lipmaa–Moriai xdp+ weights, and find the unique weight-3 winner.',
    intelDrop: 'BEST SINGLE-BIT 3-ROUND TRAIL Δ₀ = (0x0040, 0x0000) FOUND (WEIGHT = 3, Pr = 2⁻³): Because ROR₇(0x0040) = 0x8000 lands on the carry-free MSB slot, Round 1 pays ZERO weight (w₁ = 0). With the trail in hand, the Black Vault // Seed 79500 is finally in range.',
    data: C25_SAT,
    objective: 'Evaluate exact 3-round Speck32/64 Lipmaa–Moriai differential weights across all 16 single-bit differences Δx₀ = 1 << b and submit the minimum-weight input difference.',
    paperTitle: 'PREPRINT 25-S // AUTOMATED ARX DIFFERENTIAL TRAIL SEARCH',
    paperFieldNotes: `
      <h3>How Cryptanalysts Discover Magic Input Differences</h3>
      <p>Back in OP-05 and OP-06 we handed you the famous input difference <code>Δ₀ = (0x0040, 0x0000)</code>. Where did researchers find it? With <button class="codex-link" data-codex="sattrail">automated trail searchers</button> (SAT / MILP / branch-and-bound) that explore millions of multi-bit trails. Here you run a tiny slice of that idea by hand: 16 candidates, one trail each.</p>
      <p>Each round's modular addition pays an exact <strong>Lipmaa–Moriai weight</strong> <code>w = −log₂(xdp⁺)</code> equal to the number of non-MSB bits that can trigger carries. Along each candidate's carry-free trail, only <strong>bit 6 (<code>0x0040</code>)</strong> rotates via <code>ROR₇</code> straight into bit 15 (<code>0x8000</code>)—paying <strong>0 bits of weight</strong> in Round 1 and winning at total weight <code>3</code>: the unique optimum <em>among the 16 single-bit input differences</em>.</p>
    `,
    paperRigour: `
      <h3>Algorithm (Lipmaa–Moriai 2001 · Biryukov–Velichkov 2014)</h3>
      <p>For 16-bit modular addition differential <code>(α, β → γ)</code>, validity requires <code>eq(α,β,γ)≪1 ∧ (α⊕β⊕γ⊕(α≪1)) = 0</code> and exact weight <code>w = HW(¬eq(α,β,γ) ∧ 0x7FFF)</code>:</p>
      <div class="eq-box">min_{b ∈ 0..15} (w₁ + w₂ + w₃) = 0 + 1 + 2 = 3 &nbsp;&nbsp;at&nbsp;&nbsp; Δx₀ = 0x0040 (b = 6)</div>
      <p>This is a single-trail enumeration (one carry-free output difference per round, 16 starting points). A full SAT/MILP search encodes these same validity and weight constraints for every bit of every round and lets the solver prove optimality over all trails.</p>
    `,
    marginNote: '"You are no longer just using someone else\'s trail—you just rebuilt, in miniature, the weight bookkeeping that SAT and MILP trail-search tools automate at full scale." — V.',
    starterPython: `# Real Python 3 — Automated 3-Round Speck32/64 Trail Searcher (OP-25!)
# Available: ror16(v, r), rol16(v, r), xdp_weight16(da, db, dc), oracle.submit(best_dx0, best_w)

best_dx0 = 0
best_w = 999

for b in range(16):
    dx0 = 1 << b
    a1 = ror16(dx0, 7)
    w1 = xdp_weight16(a1, 0, a1)
    dx1 = a1
    dy1 = dx1
    a2 = ror16(dx1, 7)
    dx2 = (a2 ^ dy1) & 0xFFFF
    w2 = xdp_weight16(a2, dy1, dx2)
    dy2 = (rol16(dy1, 2) ^ dx2) & 0xFFFF
    a3 = ror16(dx2, 7)
    dx3 = (a3 ^ dy2) & 0xFFFF
    w3 = xdp_weight16(a3, dy2, dx3)
    tot = w1 + w2 + w3
    if tot < best_w:
        best_w = tot
        best_dx0 = dx0

print("OPTIMAL 3R SPECK TRAIL:", hex(best_dx0), "| MIN WEIGHT:", best_w)
oracle.submit(best_dx0, best_w)
`,
    benchmarks: {
      queries: { label: 'BITS', bars: [92, 46, 24, 14, 9, 5], ideal: 16 },
      ops: { label: 'OPS', bars: [85, 56, 30, 18, 12, 6], ideal: 260 },
      lines: { label: 'FOOTPRINT', bars: [40, 88, 66, 32, 16, 8], ideal: 21 }
    }
  },

  lean: {
    id: 'lean',
    act: 'ACT 16 // FORMAL PROOF MONOLITH',
    code: 'OP-26',
    shortName: 'Lean 4 QED',
    name: 'LEAN 4 PROOF AUDIT',
    district: 'NULLSPACE APEX · KERNEL VAULT',
    broker: 'PAPER 2 // 22 KERNEL-ONLY PROOFS',
    rewardModule: 'Q.E.D. KERNEL CERTIFICATE',
    sourceTag: 'PILLAR V · PAPER 2 FORMAL IDENTITY VERIFICATION',
    briefing: 'The crowning theorem of NULLSPACE! Paper 2 backs its 14-round Seed 79500 Speck32/64 attack with 22 kernel-only Lean 4 formal proofs. Spot-check the 3 core algebraic identities those proofs establish—Pair-Fold Cancellation, MSB Twin-Key Symmetry, and the Walsh XOR-Convolution Theorem—and pick the reason each one holds to seal the Sovereign Certificate!',
    intelDrop: 'ALL 3 CORE PAPER 2 THEOREMS VERIFIED Q.E.D. (ZERO COUNTEREXAMPLES): You have journeyed from single light-switch bits (OP-01) all the way to formally verified 14-round Walsh cryptanalysis & post-quantum lattices!',
    data: C26_LEAN,
    objective: 'Justify and spot-check the 3 core Paper 2 algebraic identities proven in Lean 4 (Pair-Fold, MSB Twin-Key Symmetry mod 256, and FWHT XOR-Convolution) to achieve Q.E.D.',
    paperTitle: 'PREPRINT 26-QED // KERNEL-VERIFIED CRYPTANALYSIS (LEAN 4)',
    paperFieldNotes: `
      <h3>Code That Cannot Lie — Formal Proof Meets Cryptanalysis</h3>
      <p>In OP-13 you caught a rival paper that claimed probability 1.0 when the truth was about 0.5—off by a factor of 2. How do we make sure <em>our</em> 14-round Speck32/64 attack (Paper 2) has <strong>zero hidden bugs</strong>? We prove its algebraic laws in <button class="codex-link" data-codex="lean">Lean 4</button>!</p>
      <p>Audit all 3 crowning lemmas right here: <strong>(1) Pair-Fold Key Cancellation</strong>, <strong>(2) MSB Twin-Key Addition Symmetry</strong> (explaining why <code>0xB3</code> and <code>0x33</code> share the twin ridge in OP-07!), and <strong>(3) Exact Walsh–Hadamard XOR-Convolution</strong>!</p>
    `,
    paperRigour: `
      <h3>Three Machine-Checked Theorems (Paper 2 · Lean 4 Kernel)</h3>
      <div class="eq-box">1. (x ⊕ k) ⊕ (y ⊕ k) = x ⊕ y<br/>2. ((a ⊕ 2ⁿ⁻¹) + b) mod 2ⁿ = ((a + b) mod 2ⁿ) ⊕ 2ⁿ⁻¹<br/>3. FWHT⁻¹(FWHT(H) ⊙ FWHT(T))[k] = ∑_c H[c] · T[c ⊕ k]</div>
      <p>The general statements (for every word size and every input) are what the Lean 4 kernel proves. The checks you run here are <em>spot-checks</em> of those theorems: Lemma 1 over all 4-bit <code>x, y, k</code>, Lemma 2 over all 8-bit <code>a, b</code> (the Python starter samples a 64 × 64 corner), and Lemma 3 on one 16-point example, compared with a small floating-point tolerance.</p>
    `,
    marginNote: '"From light switches to LLL, Elliptic Curves, Post-Quantum LWE, and Lean 4 formal proofs. You are ready to write your own ePrint paper." — V.',
    starterPython: `# Real Python 3 — Spot-check the identities Paper 2 proves in Lean 4 (OP-26!)
# Available: walsh_xor_convolve(H, T), oracle.submit_qed(t1, t2, t3)

# Lemma 1: Pair-Fold Key Cancellation
t1 = True
for x in range(16):
    for y in range(16):
        for k in range(16):
            if ((x ^ k) ^ (y ^ k)) != (x ^ y):
                t1 = False

# Lemma 2: MSB Twin-Key Symmetry mod 256 (explains 0xB3 <-> 0x33!)
t2 = True
for a in range(64):
    for b in range(64):
        if (((a ^ 0x80) + b) & 0xFF) != (((a + b) & 0xFF) ^ 0x80):
            t2 = False

# Lemma 3: Bit-Exact Walsh-Hadamard XOR-Convolution
H = [3, 1, 0, 5, 2, 0, 4, 1, 0, 2, 1, 7, 0, 1, 3, 2]
T = [1, 4, 2, 0, 3, 1, 0, 2, 5, 0, 1, 2, 1, 0, 3, 1]
fast = walsh_xor_convolve(H, T)
t3 = True
for k in range(16):
    exact = sum([H[c] * T[c ^ k] for c in range(16)])
    if abs(fast[k] - exact) > 0.0001:
        t3 = False

print("LEAN 4 AUDIT -> Pair-Fold:", t1, "| Twin-Key:", t2, "| FWHT Conv:", t3)
oracle.submit_qed(t1, t2, t3)
`,
    benchmarks: {
      queries: { label: 'LEMMAS', bars: [95, 36, 18, 10, 6, 4], ideal: 3 },
      ops: { label: 'OPS', bars: [42, 86, 66, 36, 18, 10], ideal: 9000 },
      lines: { label: 'FOOTPRINT', bars: [40, 88, 66, 32, 16, 8], ideal: 22 }
    }
  }
};

export const CONTRACT_ORDER = ['xor', 'stream', 'carry', 'ecb', 'speck', 'cbc', 'trail', 'mitm', 'linear', 'bsgs', 'fermat', 'wiener', 'ecdsa', 'timing', 'integral', 'bayes', 'pohlig', 'hastad', 'bleich', 'ecc', 'cpa', 'bellcore', 'lattice', 'lwe', 'hnp', 'sattrail', 'walsh', 'audit', 'lean'];

export function buildDailyContract(dateStr) {
  const b = generateDailyBounty(dateStr);
  return {
    id: 'daily',
    act: `DAILY ZERO-DAY // ${dateStr}`,
    code: 'DAILY',
    shortName: 'Daily',
    name: `ZERO-DAY // ${dateStr}`,
    district: `SEEDED BOUNTY · ${b.seedHex}`,
    broker: 'SYNDICATE BOUNTY BOARD',
    rewardModule: 'DAILY S-RANK RECEIPT',
    sourceTag: `SEED ${b.seedHex} · REAL SPECK32/64`,
    briefing: `Today's deterministic syndicate bounty (${dateStr}). Recover the freshly seeded 16-bit Speck32/64 round key from (${hex4(b.x0)}, ${hex4(b.y0)}) → (${hex4(b.x1)}, ${hex4(b.y1)}) in minimal operations.`,
    intelDrop: `DAILY ZERO-DAY ${dateStr} CLEARED! Key ${hex4(b.secretKey)} verified against seed ${b.seedHex}.`,
    data: b,
    objective: `Crack today's seeded Speck32/64 target (${hex4(b.x0)}, ${hex4(b.y0)}) → (${hex4(b.x1)}, ${hex4(b.y1)}) in minimal ops.`,
    paperTitle: `DAILY BOUNTY // ${dateStr}`,
    paperFieldNotes: `
      <h3>Daily Seeded Challenge (${dateStr})</h3>
      <p>Every day generates a brand-new verified <button class="codex-link" data-codex="speck">Speck32/64</button> keypair shared across all operatives worldwide.</p>
      <p>Use your keyless ARX peel shortcut—or optimize your Python 3 script for minimal ops &amp; lines—to mint today's shareable Breach Receipt!</p>
    `,
    paperRigour: `
      <h3>Deterministic Bounty Verification (${b.seedHex})</h3>
      <div class="eq-box">k₀ = ((ROR₇(${hex4(b.x0)}) + ${hex4(b.y0)}) mod 2¹⁶) ⊕ ${hex4(b.x1)}</div>
      <p>All operatives solve the identical deterministic target seeded from UTC date <code>${dateStr}</code>.</p>
    `,
    marginNote: '"One clean line of algebra beats 65,536 brute-force cycles every single day." — V.',
    starterPython: `# Daily Zero-Day Bounty (${dateStr}) — Real Python 3
# Available: x0, y0, x1, y1, ror16(v, r), speck32_round(x, y, k), oracle.submit(k0)

k0 = ((ror16(x0, 7) + y0) & 0xFFFF) ^ x1
print("DAILY KEY:", hex(k0))
oracle.submit(k0)
`,
    benchmarks: {
      queries: { label: 'PAIRS', bars: [95, 32, 18, 12, 8, 5], ideal: 1 },
      ops: { label: 'CYCLES', bars: [92, 44, 24, 15, 10, 40], ideal: 3 },
      lines: { label: 'FOOTPRINT', bars: [45, 92, 60, 28, 14, 8], ideal: 3 }
    }
  };
}
