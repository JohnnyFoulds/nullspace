// NULLSPACE // 3 Progressive Real-Math Contracts
// Grounded in "The Elements of Arithmetic" (Book 0) -> "Mathematical Foundations" (Book I) -> Speck32/64.

import { speck32Round, generateSpeck2Pairs, hex2, hex4 } from './crypto.js';

const C1_PLAIN = 'NODE:79500';
const C1_KEY = 0x5a; // 01011010
const C1_CIPHER = Array.from(C1_PLAIN).map(ch => ch.charCodeAt(0) ^ C1_KEY);

const C3_X0 = 0x6574;
const C3_Y0 = 0x694c;
const C3_KEY = 0x1918;
const [C3_X1, C3_Y1] = speck32Round(C3_X0, C3_Y0, C3_KEY);

// OP-04: Real 2-round Speck32/64 Differential Key Recovery (bits 9..13 unknown: 32 candidates)
const C4_K0 = 0x1918;
const C4_LOW_MASK = 0x0118;
const C4_SECRET_SLICE = 21; // 0x15 -> (21 << 9) | 0x0118 = 0x2B18
const C4_K1 = ((C4_SECRET_SLICE << 9) | C4_LOW_MASK) & 0xffff;
const C4_PAIRS = generateSpeck2Pairs(C4_K0, C4_K1, 64, 79500);

export const CONTRACTS = {
  xor: {
    id: 'xor',
    act: 'ACT 01 // ZERO-PREREQ',
    code: 'OP-01',
    name: 'GHOST BROADCAST',
    subtitle: 'Bits as Light Switches & The Self-Canceling Mask',
    sourceTag: 'BOOK 0 · ELEMENTS OF ARITHMETIC',
    difficulty: 'ONBOARDING',
    data: {
      plaintext: C1_PLAIN,
      secretKey: C1_KEY,
      cipher: C1_CIPHER,
      knownFirstChar: 'N'
    },
    objective: 'Recover the 8-bit secret mask to decode the intercepted courier beacon.',
    paperTitle: 'PREPRINT 00-A // BITS & XOR CANCELLATION',
    paperFieldNotes: `
      <h3>No Formulas Needed — Just Light Switches</h3>
      <p>Every character inside a computer is just <button class="codex-link" data-codex="bits">8 tiny light switches (bits)</button> worth <code>128, 64, 32, 16, 8, 4, 2, 1</code>.</p>
      <p>The courier scrambled this broadcast with <button class="codex-link" data-codex="xor">XOR (^)</button>: wherever the secret key has a <code>1</code>, it flips the message switch. Wherever the key has a <code>0</code>, it leaves the switch alone.</p>
      <p class="highlight"><strong>The Superpower:</strong> Flip a light switch twice and it goes right back where it started! So applying the same key twice cancels itself completely.</p>
      <p>Try flipping the 8 glowing switches below—or use the leaked tip that Meridian beacons always begin with <code>'N'</code>.</p>
    `,
    paperRigour: `
      <h3>Theorem 1.1 — Self-Inverse Property of $(\\mathbb{F}_2^8, \\oplus)$</h3>
      <p>For all <button class="codex-link" data-codex="bits">8-bit bytes</button> $m, k \\in \\{0,1\\}^8$, bitwise <button class="codex-link" data-codex="xor">exclusive-OR</button> forms an abelian group where every element is its own inverse:</p>
      <div class="eq-box">(m ⊕ k) ⊕ k = m ⊕ (k ⊕ k) = m ⊕ 0 = m</div>
      <p><strong>Known-Plaintext Collapse:</strong> Given ciphertext byte $c_0 = m_0 \\oplus k$ and known crib $m_0$, key recovery drops from $\\mathcal{O}(2^8)$ brute-force trials to a single $\\mathcal{O}(1)$ operation:</p>
      <div class="eq-box">k = c₀ ⊕ m₀ = ${hex2(C1_CIPHER[0])} ⊕ ${hex2(C1_PLAIN.charCodeAt(0))}</div>
    `,
    marginNote: '"Don\'t test all 256 switches by hand unless you want to! If cipher[0] = \'N\' ^ key, then cipher[0] ^ \'N\' hands you the key in 1 step." — V.',
    starterPython: `# Real Python 3 — Crack OP-01 (Ghost Broadcast)
# Available: cipher (list of 10 ints), oracle.submit(key)

# Baseline approach (works, 256 ops) — or replace with 1-op crib math!
# Hint: cipher[0] was encrypted from ord('N')
key = cipher[0] ^ ord('N')

decoded = ''.join(chr(b ^ key) for b in cipher)
print("KEY:", hex(key), "-> DECODED:", decoded)
oracle.submit(key)
`,
    benchmarks: {
      queries: { label: 'QUERIES', bars: [92, 40, 22, 14, 9, 6], ideal: 1 },
      ops: { label: 'OPS', bars: [85, 48, 30, 20, 62, 18], ideal: 2 },
      lines: { label: 'FOOTPRINT', bars: [35, 88, 70, 40, 22, 10], ideal: 4 }
    }
  },

  carry: {
    id: 'carry',
    act: 'ACT 02 // ARX FOUNDATIONS',
    code: 'OP-02',
    name: 'CLOCKWORK CARRY',
    subtitle: 'Modular Wrap-Around & Why the Top Bit Never Leaks',
    sourceTag: 'BOOK 0 → BOOK I · ARX ADDITION',
    difficulty: 'INTERMEDIATE',
    data: {
      sampleA: 0x57,
      sampleB: 0x3d,
      secretDelta: 0x80
    },
    objective: 'Find the single-bit difference (dx) that passes through 8-bit clock addition with 100% certainty (zero carries).',
    paperTitle: 'PREPRINT 01-B // CLOCK ADDITION & CARRIES',
    paperFieldNotes: `
      <h3>Why Modern Ciphers Mix XOR With Clock Addition</h3>
      <p>With <button class="codex-link" data-codex="xor">XOR</button> alone, flipping one bit never affects any neighboring bit—too predictable! So ciphers like <button class="codex-link" data-codex="speck">Speck</button> add numbers on an <button class="codex-link" data-codex="mod">8-bit odometer (mod 256)</button>.</p>
      <p>Just like adding <code>7 + 5 = 12</code> carries a <code>1</code> into the tens column, adding binary bits triggers <button class="codex-link" data-codex="carries">molten carry sparks</button> that ripple leftward across neighboring bits.</p>
      <p class="highlight"><strong>Look Closely at the Edge of the Clock:</strong> Probe each bit <code>b0</code> through <code>b7</code>. There is ONE special bit whose carry has nowhere left to go—it falls cleanly off the 8-bit odometer!</p>
    `,
    paperRigour: `
      <h3>Proposition 2.3 — MSB Free Differential in $(\\mathbb{Z}_{2^w}, +)$</h3>
      <p>Let $\\Delta = 2^{w-1} = \\texttt{0x80}$ (most significant bit) in <button class="codex-link" data-codex="mod">modular arithmetic</button> for width $w = 8$. For every $a, b \\in \\mathbb{Z}_{2^8}$:</p>
      <div class="eq-box">((a ⊕ 0x80) + b) mod 2⁸ = ((a + b) mod 2⁸) ⊕ 0x80</div>
      <p>Because bit $w-1$ has no higher bit inside $\\mathbb{Z}_{2^w}$, its <button class="codex-link" data-codex="carries">carry</button> is discarded modulo $2^w$. Thus the Lipmaa–Moriai XOR-differential probability is exactly:</p>
      <div class="eq-box">xdp⁺(0x80, 0 → 0x80) = 65536 / 65536 = 1.000</div>
    `,
    marginNote: '"This single trick—the silent top bit—is the exact crack cryptanalysts use to slip differences straight into ARX ciphers like Speck32/64." — V.',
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
      ops: { label: 'OPS', bars: [68, 82, 48, 30, 18, 12], ideal: 8 },
      lines: { label: 'FOOTPRINT', bars: [40, 90, 62, 35, 18, 10], ideal: 6 }
    }
  },

  speck: {
    id: 'speck',
    act: 'ACT 03 // REAL SPECK32/64',
    code: 'OP-03',
    name: 'GLASS ROUND',
    subtitle: 'Peeling Off Your First Real Speck32/64 Round Key',
    sourceTag: 'BOOK I CH.15 · SPECK32/64 ARX CORE',
    difficulty: 'OPERATIVE',
    data: {
      x0: C3_X0,
      y0: C3_Y0,
      x1: C3_X1,
      y1: C3_Y1,
      secretKey: C3_KEY
    },
    objective: `Recover the real 16-bit Speck32/64 round key k₀ from plaintext (${hex4(C3_X0)}, ${hex4(C3_Y0)}) → ciphertext (${hex4(C3_X1)}, ${hex4(C3_Y1)}).`,
    paperTitle: 'PREPRINT 03-C // HALF-TRANSPARENT SPECK32/64',
    paperFieldNotes: `
      <h3>Meet a Real Cipher: <button class="codex-link" data-codex="speck">Speck32/64</button></h3>
      <p>Every Speck32/64 round takes two 16-bit words <code>(x, y)</code> and runs 4 fast steps you already understand:</p>
      <ol>
        <li><button class="codex-link" data-codex="rotate">Rotate <code>x</code> right by 7 bits</button>: <code>ROR7(x)</code></li>
        <li><button class="codex-link" data-codex="mod">Clock-add <code>y</code> mod 65536</button>: <code>(ROR7(x) + y) &amp; 0xFFFF</code></li>
        <li>Scramble with secret key <code>k₀</code> via <button class="codex-link" data-codex="xor">XOR</button>: <code>^ k₀</code></li>
        <li>Rotate <code>y</code> left by 2 bits and XOR with the new <code>x'</code></li>
      </ol>
      <p class="highlight"><strong>The Glass Ceiling:</strong> Steps 1 and 2 don't use the secret key AT ALL! Compute the pre-key value yourself—then use Contract 01's XOR-cancel trick against <code>x'</code> to peel <code>k₀</code> right off the chip.</p>
      <p>Curious what happens across 2 to 14 rounds? Peek at <button class="codex-link frontier" data-codex="multiround">Frontier: Multi-Round Trails</button>.</p>
    `,
    paperRigour: `
      <h3>Observation 15.2 — Invertibility &amp; Last-Round Transparency</h3>
      <p>One round of <button class="codex-link" data-codex="speck">Speck32/64</button> is the bijection $R_k : (\\mathbb{Z}_{2^{16}})^2 \\to (\\mathbb{Z}_{2^{16}})^2$ combining <button class="codex-link" data-codex="rotate">circular rotation</button>, <button class="codex-link" data-codex="mod">modular addition</button>, and <button class="codex-link" data-codex="xor">XOR</button>:</p>
      <div class="eq-box">x₁ = ((ROR₇(x₀) + y₀) mod 2¹⁶) ⊕ k₀<br/>y₁ = ROL₂(y₀) ⊕ x₁</div>
      <p>Because the ARX mixing $A(x_0, y_0) = (\\mathrm{ROR}_7(x_0) + y_0) \\bmod 2^{16}$ is keyless, a single known pair uniquely determines the 16-bit subkey in $\\mathcal{O}(1)$ instead of $2^{16}$ trials:</p>
      <div class="eq-box">k₀ = ((ROR₇(x₀) + y₀) mod 2¹⁶) ⊕ x₁</div>
      <p><em>Bridge to 14-Round Endgame:</em> Explore <button class="codex-link frontier" data-codex="multiround">Multi-Round Trails &amp; Seed 79500</button> to see how differences bypass $k_0$ across multiple rounds.</p>
    `,
    marginNote: '"You just went from flipping light switches to cracking a real NSA-designed 16-bit ARX round key. Next act: 2+ rounds where you can\'t see the middle—that\'s where OP-02\'s top-bit trick shines." — V.',
    starterPython: `# Real Python 3 — 1-Round Speck32/64 Key Recovery
# Available: x0, y0, x1, y1, ror16(v, r), rol16(v, r), speck32_round(x, y, k)
#            oracle.submit(k0)

# Step 1 & 2: Run the keyless ARX mix
pre_key = (ror16(x0, 7) + y0) & 0xFFFF

# Step 3: Cancel XOR with ciphertext x1 to peel off k0!
k0 = pre_key ^ x1

# Verify by re-encrypting the plaintext pair!
check_x, check_y = speck32_round(x0, y0, k0)
print("RECOVERED k0:", hex(k0), "| VERIFY:", hex(check_x), hex(check_y))
oracle.submit(k0)
`,
    benchmarks: {
      queries: { label: 'PAIRS', bars: [95, 32, 18, 12, 8, 5], ideal: 1 },
      ops: { label: 'CYCLES', bars: [90, 44, 26, 15, 10, 48], ideal: 3 },
      lines: { label: 'FOOTPRINT', bars: [38, 92, 66, 32, 15, 8], ideal: 5 }
    }
  },

  trail: {
    id: 'trail',
    act: 'ACT 04 // DIFFERENTIAL SKYLINE',
    code: 'OP-04',
    name: 'NOISY TRAIL',
    subtitle: '2-Round Speck32/64 Partial-Decryption Differential Key Recovery',
    sourceTag: 'PAPER 1 · REAL 2-ROUND SPECK32/64 ATTACK',
    difficulty: 'CRYPTANALYST',
    data: {
      k0: C4_K0,
      lowMask: C4_LOW_MASK,
      secretSlice: C4_SECRET_SLICE,
      secretK1: C4_K1,
      pairs: C4_PAIRS
    },
    objective: 'Fire chosen pairs (Δx₀ = 0x0040) at the 2-round Speck32/64 vault, unwind Round 2 across all 32 candidate towers, and lock onto the lone 100% spike!',
    paperTitle: 'PREPRINT 04-D // 2-ROUND DIFFERENTIAL KEY RECOVERY',
    paperFieldNotes: `
      <h3>Combine Everything You Learned Into a Real Attack</h3>
      <p>With <strong>2 rounds</strong> of <button class="codex-link" data-codex="speck">Speck32/64</button>, the middle state is hidden—so you can't peel <code>k₁</code> from a single pair like OP-03.</p>
      <p><strong>Here's the Masterstroke:</strong> Inject pairs differing by <code>Δx₀ = 0x0040</code>. By <button class="codex-link" data-codex="rotate">ROR7</button> + <button class="codex-link" data-codex="carries">the Silent Top Bit (0x8000)</button>, Round 1 ALWAYS produces intermediate difference <code>Δx₁ = 0x8000</code>—no matter what <code>k₀</code> is!</p>
      <p class="highlight"><strong>The 3D Key Skyline:</strong> Cold-boot telemetry recovered the low byte of <code>k₁</code> (<code>0x__18</code>), leaving 32 candidate towers for bits <code>9..13</code>. For each guess, unwind Round 2 and count how often <code>Δx₁ == 0x8000</code>. Wrong keys get battered by carries; the <strong>ONE true key</strong> rises straight to 100%!</p>
    `,
    paperRigour: `
      <h3>Algorithm 4.1 — Last-Round Partial Decryption Distinguisher</h3>
      <p>Given input difference $\\Delta_0 = (\\texttt{0x0040}, \\texttt{0x0000})$, Round 1 satisfies $\\Delta_1 = (\\texttt{0x8000}, \\texttt{0x8000})$ with probability $1$ over all $k_0 \\in \\mathbb{F}_2^{16}$.</p>
      <p>For each candidate $k_1^* = (g \\ll 9) \\mid \\texttt{0x0118}$ ($g \\in \\{0,\\dots,31\\}$) and ciphertext pair $(C, C')$, compute $(x_1^*, y_1^*) = R_{k_1^*}^{-1}(C)$ and accumulate:</p>
      <div class="eq-box">S(k₁*) = ∑ 𝟙[ x₁* ⊕ x₁'* = 0x8000 ]</div>
      <p>The true key scores $S(k_1) = N$. Nearby wrong keys differing only in high bits survive more pairs—creating the classic <em>wrong-key landscape</em> until enough pairs separate the lone peak. This scales via <button class="codex-link frontier" data-codex="multiround">Walsh-Domain Bayesian Scoring</button> to 14 rounds (Seed 79500).</p>
    `,
    marginNote: '"Fire batches of 16 pairs and watch the 3D amphitheater! Notice how nearby high-bit wrong keys stay tall at first—fire more pairs until ONE golden tower stands alone at 100%." — V.',
    starterPython: `# Real Python 3 — 2-Round Speck32/64 Differential Key Recovery!
# Available: oracle.get_pairs(n) -> list of [ax2, ay2, bx2, by2]
#            speck32_inv_round(x, y, k), low_mask (0x0118), oracle.submit(k1)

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
      queries: { label: 'PAIRS', bars: [45, 92, 65, 38, 20, 10], ideal: 16 },
      ops: { label: 'CYCLES', bars: [35, 85, 72, 40, 22, 12], ideal: 1600 },
      lines: { label: 'FOOTPRINT', bars: [28, 78, 90, 45, 22, 10], ideal: 14 }
    }
  }
};

export const CONTRACT_ORDER = ['xor', 'carry', 'speck', 'trail'];
