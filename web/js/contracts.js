// NULLSPACE // Full 7-Contract Cyberpunk Real-Math Campaign + Daily Zero-Day Bounty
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
const C9_CPA = generateCPATraces(0x2b, 48, 2004);

// OP-10: Lagrange-Gauss / LLL Lattice Basis Reduction (Fibonacci sheared basis)
const C10_B1 = [89, 55];
const C10_B2 = [144, 89];

export const OPERATIVE_RANKS = [
  { min: 0, title: 'INITIATE', badge: 'CLR-0' },
  { min: 2, title: 'SIGNAL ANALYST', badge: 'CLR-1' },
  { min: 4, title: 'ARX BREAKER', badge: 'CLR-2' },
  { min: 6, title: 'BAYES PHANTOM', badge: 'CLR-3' },
  { min: 8, title: 'SIDE-CHANNEL GHOST', badge: 'CLR-4' },
  { min: 10, title: 'NULLSPACE ARCHITECT', badge: 'CLR-Ω' }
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
    data: { plaintext: C1_PLAIN, secretKey: C1_KEY, cipher: C1_CIPHER, knownFirstChar: 'N' },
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
    marginNote: '"Mathemagics A1: read 0x5A as two 4-bit nibbles — 5 (0101) and A=10 (1010). And remember: cipher[0] ^ \'N\' hands you the key in 1 step." — V.',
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
    intelDrop: 'CALIBRATION BREACHED: The silent top bit (MSB) slips through modular addition with zero carries. Helios silicon uses this exact 16-bit ARX adder inside Speck32/64.',
    data: { sampleA: 0x57, sampleB: 0x3d, secretDelta: 0x80 },
    objective: 'Find the single-bit difference (dx) that passes through 8-bit clock addition with 100% certainty (zero carries).',
    paperTitle: 'PREPRINT 01-B // CLOCK ADDITION & CARRIES',
    paperFieldNotes: `
      <h3>Why Modern Ciphers Mix XOR With Clock Addition</h3>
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
    marginNote: '"Mathemagics A5: mod 2^8 just keeps the last two hex digits—anything past bit 7 vanishes into thin air. That\'s the crack into ARX cryptography." — V.',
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
    intelDrop: 'SUBKEY k₀ = 0x1918 EXTRACTED: Diagnostic firmware unlocked! Production doors run 2 to 14 rounds—where the middle state is sealed shut.',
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
    marginNote: '"Hit PULSE Δ=0x8000 too: rotating 0x0040 right by 7 lands squarely on OP-03\'s silent top bit 0x8000, sailing straight through Round 1 without ever touching k₀." — V.',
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
    briefing: 'Gate 02 runs 2 rounds of Speck32/64. Cold-boot telemetry recovered the low byte of k₁ (0x__18), leaving 32 candidate towers. Fire chosen pairs (Δx₀ = 0x0040) to isolate the lone 100% spire.',
    intelDrop: 'SUBKEY k₁ = 0x2B18 ISOLATED: You bypassed the sealed middle round using real differential cryptanalysis. Ahead lies a 4-round darknet bus mixed with decoy static.',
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
    intelDrop: '3 REAL CHANNELS LOCKED (CH-01, CH-03, CH-06): You proved a 4-round Speck32/64 cipher is statistically distinguishable from random noise without knowing a single key bit. The decrypted routing header points straight to BLACK VAULT // SEED 79500.',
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
      <p class="highlight"><strong><button class="codex-link" data-codex="bayes">Bayes Score (LLR)</button>:</strong> Positive log-likelihood ratio (<code>LLR &gt; 0</code>) means REAL cipher; negative (<code>LLR &lt; 0</code>) means DECOY noise.</p>
    `,
    paperRigour: `
      <h3>Theorem 12.4 — Neyman–Pearson Log-Likelihood Distinguisher</h3>
      <p>For each pair <code>(C, C')</code>, compute the key-independent half-transparent feature <code>V₀ = ROR₂(y₄ ⊕ x₄)</code> and <code>ΔV₀ = V₀ ⊕ V₀'</code> (Paper 1, Prop. 1). Under conditional bit-probabilities <code>p_b = Pr(ΔV₀[b]=1 | real)</code>:</p>
      <div class="eq-box">LLR = ∑ᵢ ∑_b log₂( Pr(bit_b | real) / 0.5 )</div>
      <p>By the Neyman–Pearson lemma, thresholding <code>LLR &gt; 0</code> maximizes detection power at fixed false-positive rate—the exact foundation of Paper 1's Bayes-optimal bounds.</p>
    `,
    marginNote: '"Click each channel CH-01..CH-06 and watch the 3D sphere polarize! Real 4-round Speck warps the sphere into blazing gold poles; decoys stay dead flat at the equator." — V.',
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
    intelDrop: 'VAULT KEY 0xB3 RECOVERED (MASTER WORD 0x5CB3 · SEED 79500): Welcome to NULLSPACE, Architect. Every technique you just executed—from light switches to Walsh-domain XOR convolution—is real modern cryptanalysis.',
    data: { secretKey: C7_WALSH.secretKey, H: C7_WALSH.H, T: C7_WALSH.T },
    objective: 'Transform the noisy 16×16 histogram H and template T into the Walsh–Hadamard spectral domain, multiply pointwise, and invert FWHT to erupt the hidden Seed-79500 key!',
    paperTitle: 'PREPRINT 06-Ω // WALSH–HADAMARD XOR CONVOLUTION',
    paperFieldNotes: `
      <h3>The Endgame Speedup: Scoring Every Key at Once</h3>
      <p>We captured <code>1,400</code> noisy slice counts <code>H[0..255]</code> and a Bayesian score template <code>T[0..255]</code>. To score key <code>k</code>, you compute <code>S[k] = sum(H[c] * T[c ^ k])</code>.</p>
      <p>Checking all 256 keys by hand takes <code>256 × 256 = 65,536</code> ops (and for 16-bit Speck keys, <code>4.29 BILLION</code> ops!).</p>
      <p class="highlight"><strong><button class="codex-link" data-codex="walsh">The Walsh–Hadamard Magic Trick (FWHT)</button>:</strong> Step through the 3D 16×16 Spectral Terrain below: <strong>1. FWHT(H) &amp; FWHT(T)</strong> → <strong>2. Pointwise Multiply</strong> → <strong>3. Inverse FWHT</strong>. Out erupts the exact same scores—over 10× faster here and <strong>4,096× faster</strong> on real 16-bit Speck32/64 GPUs!</p>
    `,
    paperRigour: `
      <h3>Theorem (WalshRec · Formalised in Lean 4) — XOR-Convolution Identity</h3>
      <p>Let <code>f̂(u) = ∑ (−1)^⟨u,x⟩ f(x)</code> denote the unnormalised <button class="codex-link" data-codex="walsh">Walsh–Hadamard transform</button>. Then exact Bayesian key recommendation satisfies:</p>
      <div class="eq-box">(H ⊛_⊕ T)[k] = ∑_c H[c]·T[c ⊕ k] = (1 / 2ⁿ) · FWHT( FWHT(H) ⊙ FWHT(T) )[k]</div>
      <p>Complexity collapses from <code>O(4ⁿ)</code> to <code>O(n · 2ⁿ)</code> with bit-exact equivalence—the exact algebraic kernel behind single-key 14-round Speck32/64 key recovery (Seed 79500).</p>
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
    intelDrop: 'MASK (α=0x3, β=0x7) BIAS +6/16 LOCKED: You mastered the dual twin of differential cryptanalysis. Together, DDT and LAT form the two eyes of symmetric-key cryptanalysis.',
    data: { sbox: LINEAR_SBOX, lat: C8_LAT, samples: C8_SAMPLES, bestA: 0x3, bestB: 0x7, kIn: C8_KIN, kOut: C8_KOUT },
    objective: 'Scan the 16×16 Linear Approximation Table (LAT) to find a maximum-bias mask (|LAT[α][β]| = 6) and apply Matsui\'s Algorithm 1.',
    paperTitle: 'PREPRINT 07-L // MATSUI LINEAR APPROXIMATION',
    paperFieldNotes: `
      <h3>Breaking Ciphers Without Ever Sending a Chosen Plaintext</h3>
      <p>In <button class="codex-link" data-codex="linear">Linear Cryptanalysis</button>, you pick an input bit-mask <code>α</code> and an output bit-mask <code>β</code>, then check whether the XOR parity of the masked input bits equals the parity of the masked output bits.</p>
      <p>For a perfectly random S-box, they agree <code>8 / 16</code> times (<code>bias = 0</code>). Any strong deviation from <code>8</code> is a giant linear leak!</p>
      <p class="highlight"><strong>Matsui's Algorithm 1:</strong> Find the tallest glowing spike on the <strong>3D 16×16 LAT Resonance Matrix</strong> (<code>|LAT[α][β]| = 6</code>, agreeing <code>87.5%</code> of the time!). Using 128 passive known pairs immediately leaks the secret key parity bit.</p>
    `,
    paperRigour: `
      <h3>Theorem (Matsui 1993) — Linear Approximation Table &amp; Key Parity</h3>
      <p>Define <code>LAT[α][β] = #{x ∈ 𝔽₂⁴ : ⟨α, x⟩ = ⟨β, S(x)⟩} − 8</code>. For <code>y = S(x ⊕ k_in) ⊕ k_out</code>, the observable parity relation satisfies:</p>
      <div class="eq-box">⟨α, x⟩ ⊕ ⟨β, y⟩ = ⟨α, k_in⟩ ⊕ ⟨β, k_out⟩ &nbsp;with Pr = 1/2 + ε</div>
      <p>Here <code>(α, β) = (0x3, 0x7)</code> achieves <code>ε = +6/16 = +0.375</code> (<code>87.5%</code> agreement), requiring only <code>O(1 / ε²)</code> known plaintexts to recover the linear key-bit parity with overwhelming confidence.</p>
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
    briefing: 'Even a mathematically unbreakable cipher leaks through real physics! Switching a transistor from 0 to 1 draws tiny bursts of current proportional to Hamming Weight. Correlate 48 intercepted smartcard power traces to extract the hardware key byte!',
    intelDrop: 'SMARTCARD KEY 0x2B EXTRACTED (r = +0.989): Mathematics alone cannot protect leaky silicon. One oscilloscope probe defeated an entire hardware enclave.',
    data: { sbox: CPA_SBOX, secretKey: C9_CPA.secretKey, plaintexts: C9_CPA.plaintexts, traces: C9_CPA.traces },
    objective: 'Compute the Pearson correlation between predicted Hamming Weight HW(SBox(pt ^ k)) and 48 measured power traces to isolate the true hardware key.',
    paperTitle: 'PREPRINT 08-S // CORRELATION POWER ANALYSIS (CPA)',
    paperFieldNotes: `
      <h3>Listening to Electricity: When Physics Breaks Math</h3>
      <p>Inside a microchip, setting more bits to <code>1</code> draws slightly more electrical power—measured by <button class="codex-link" data-codex="cpa">Hamming Weight (HW)</button>, the count of <code>1</code>-bits in a byte.</p>
      <p>For each candidate key <code>k ∈ 0..63</code>, predict how many bits turn on inside <code>SBox(pt ^ k)</code> across 48 encryptions, and compare your prediction against the real oscilloscope trace using <strong>Pearson correlation (r)</strong>.</p>
      <p class="highlight"><strong>The Sonar Lock:</strong> Wrong keys produce uncorrelated static (<code>|r| &lt; 0.65</code>). The ONE true hardware key lights up the <strong>3D Power-Trace Waterfall</strong> with a massive spike (<code>r = +0.989</code>)!</p>
    `,
    paperRigour: `
      <h3>Method (Brier–Clavier–Olivier 2004, CHES) — Pearson CPA</h3>
      <p>Model instantaneous power consumption at S-box output as <code>Pᵢ = α · HW(S(ptᵢ ⊕ k)) + β + εᵢ</code>. For each key hypothesis <code>k*</code>, form predicted leakage vector <code>hᵢ(k*) = HW(S(ptᵢ ⊕ k*))</code> and compute:</p>
      <div class="eq-box">r(k*) = Cov(h(k*), P) / (σ_h · σ_P) ∈ [−1, +1]</div>
      <p>The true subkey maximizes <code>|r(k*)|</code> independently per byte, reducing a 128-bit hardware key recovery from <code>2¹²⁸</code> to <code>16 × 256</code> trivial correlations.</p>
    `,
    marginNote: '"Look at that 3D sonar spike jumping to r = +0.989 out of noisy voltage traces. This is how real CHES hardware researchers crack embedded enclaves in seconds." — V.',
    starterPython: `# Real Python 3 — Correlation Power Analysis (CHES Side-Channel!)
# Available: plaintexts (48 ints), traces (48 power floats), sbox (64 ints),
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
    intelDrop: 'BASIS REDUCED TO 90.0° (‖b₁‖ = 1.0): You now command the #1 algebraic weapon of modern public-key and post-quantum cryptanalysis—ready for Coppersmith, HNP, and LWE research.',
    data: { initialB1: C10_B1, initialB2: C10_B2 },
    objective: 'Run Lagrange–Gauss / LLL basis reduction on the near-parallel basis b₁=(89, 55), b₂=(144, 89) until the shortest vector reaches ‖b₁‖ = 1 (90° orthogonal).',
    paperTitle: 'PREPRINT 09-Q // LAGRANGE–GAUSS & LLL REDUCTION',
    paperFieldNotes: `
      <h3>The #1 Weapon of Modern Public-Key &amp; Post-Quantum Breaking</h3>
      <p>Look at the two glowing vectors <code>b₁ = (89, 55)</code> and <code>b₂ = (144, 89)</code> in the 3D crystal chamber: they are squashed almost flat on top of each other (angle <code>0.008°</code>!), hiding the true short secret vectors inside the exact same grid of dots.</p>
      <p><strong><button class="codex-link" data-codex="lattice">Lagrange–Gauss / LLL Reduction</button></strong> is astonishingly intuitive: repeatedly subtract the nearest integer multiple <code>μ</code> of the shorter vector from the longer one, then swap if the new vector is shorter!</p>
      <p class="highlight"><strong>Watch Geometry Collapse:</strong> Step through the reduction below (or write the 6-line Python loop) and watch the sheared 3D crystal snap all the way from <code>‖b‖ = 169.3</code> down to crisp <strong>90° orthogonal unit needles (‖b₁‖ = 1.0)</strong>!</p>
    `,
    paperRigour: `
      <h3>Algorithm (Lagrange–Gauss / LLL 1982) — Shortest Vector Reduction</h3>
      <p>Given a lattice <code>Λ = ℤb₁ + ℤb₂ ⊂ ℝ²</code>, iteratively enforce <code>‖b₁‖ ≤ ‖b₂‖</code>, compute nearest projection <code>μ = ⌊⟨b₁, b₂⟩ / ‖b₁‖²⌉</code>, and update:</p>
      <div class="eq-box">b₂ ← b₂ − μ · b₁ &nbsp;&nbsp;(halt when μ = 0)</div>
      <p>Terminates in <code>O(log max‖bᵢ‖)</code> steps with a Minkowski-reduced basis (<code>|⟨b₁, b₂⟩| ≤ ½‖b₁‖²</code>). Higher-dimensional LLL / BKZ generalizes this exact step to break biased ECDSA (HNP), partial RSA (Coppersmith), and weak LWE instances.</p>
    `,
    marginNote: '"Consecutive Fibonacci numbers (89, 55) and (144, 89) are the worst-case input for Euclidean geometry—and LLL still collapses them from 0.008° to 90.0° in 6 crisp steps." — V.',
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
  }
};

export const CONTRACT_ORDER = ['xor', 'stream', 'carry', 'speck', 'trail', 'bayes', 'walsh', 'linear', 'cpa', 'lattice'];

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
