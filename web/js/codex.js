// NULLSPACE // Interactive In-World Cryptanalysis Codex (Wiki + Live Visual Sandboxes)
// Hyperlinked directly from Field Notes & Rigour preprints without leaving the Cyberdeck.

import { ror16, rol16, speck32Round, addWithCarries, fwht, parity4, LINEAR_SBOX, hammingWeight, gaussReduceStep, latticeAngleDeg, modPow, gcd, hex2, hex4, bin8, bin16 } from './crypto.js';
import { ACADEMY_ARTICLES, ACADEMY_ORDER, ACADEMY_OPS, ACADEMY_SANDBOXES, checkAnswer, loadCheckProgress, saveCheckProgress, isPrimerComplete } from './academy.js';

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
      <p>An 8-bit word represents <code>x = ∑ bᵢ · 2ⁱ ∈ {0, …, 255}</code> with <code>bᵢ ∈ {0, 1}</code>. Grouping into base <code>2⁴ = 16</code> gives a bijection between 4-bit vectors <code>𝔽₂⁴</code> and hex digits <code>0–F</code>, making bitwise masks immediately legible without base conversion.</p>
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
      <p>On <code>𝔽₂ⁿ</code>, bitwise XOR is vector addition modulo 2. Every element has order 2 (<code>k ⊕ k = 0</code>), so <code>x ↦ x ⊕ k</code> is an involution. Crucially, XOR differences are invariant under key addition: <code>(x ⊕ k) ⊕ (x' ⊕ k) = x ⊕ x'</code>.</p>
    `,
    links: ['bits', 'carries', 'speck', 'stream'],
    sandbox: 'xor'
  },

  stream: {
    id: 'stream',
    tier: 'FOUNDATION',
    title: 'Stream Splitting (Repeating XOR)',
    source: 'BOOK 0 · MATHEMAGICS · COSET DECOMPOSITION',
    summary: 'Break one 65,536-key puzzle into two independent 256-key puzzles by separating alternating bytes.',
    intuition: `
      <p>When a cipher repeats a 2-byte key <code>(K0, K1)</code>, testing all pairs takes <code>256 × 256 = 65,536</code> guesses.</p>
      <p>Instead, pull every <strong>even byte</strong> (<code>0, 2, 4…</code>) into one lane and every <strong>odd byte</strong> (<code>1, 3, 5…</code>) into another. Now each lane is just a simple 1-byte XOR puzzle! You just turned multiplication (<code>256 × 256</code>) into addition (<code>256 + 256</code>).</p>
    `,
    rigour: `
      <p>For period <code>d</code>, indices partition into <code>d</code> cosets of <code>dℤ</code>. Because each coset is encrypted by a single constant key byte <code>kⱼ</code>, the joint entropy decomposes additively across cosets, collapsing brute-force cost from <code>2⁸ᵈ</code> to <code>d · 2⁸</code>.</p>
    `,
    links: ['bits', 'xor', 'mod'],
    sandbox: 'stream'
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
      <p>Modular addition defines the cyclic group <code>(ℤ_{2ʷ}, +)</code>. Unlike XOR <code>(𝔽₂ʷ, ⊕)</code>, addition modulo <code>2ʷ</code> couples bit positions via carry propagation—making the interaction between <code>+</code> and <code>⊕</code> the algebraic engine of ARX ciphers.</p>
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
      <p>For <code>Δ = 2^(w−1)</code>, <code>((a ⊕ Δ) + b) mod 2ʷ = ((a + b) mod 2ʷ) ⊕ Δ</code> identically for all <code>a, b ∈ ℤ_{2ʷ}</code>. Hence <code>xdp⁺(2^(w−1), 0 → 2^(w−1)) = 1</code>, whereas single-bit differences at position <code>i &lt; w−1</code> satisfy <code>xdp⁺(2ⁱ, 0 → 2ⁱ) = 1/2</code>.</p>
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
      <p>Bit rotation <code>RORᵣ : 𝔽₂ʷ → 𝔽₂ʷ</code> is a linear bijection preserving Hamming weight and XOR differences: <code>RORᵣ(x ⊕ x') = RORᵣ(x) ⊕ RORᵣ(x')</code>. Choosing coprime shifts <code>(α, β) = (7, 2)</code> achieves full diffusion across 16-bit words within a few rounds.</p>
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
      <p>One round maps <code>(x, y) ↦ (x', y')</code> where <code>x' = ((ROR₇(x) + y) mod 2¹⁶) ⊕ k</code> and <code>y' = ROL₂(y) ⊕ x'</code>. Every step is cleanly invertible given <code>k</code>, and the key-averaging recursion in Paper 1 computes exact last-round transition distributions over 16-bit slices.</p>
    `,
    links: ['xor', 'carries', 'rotate', 'bayes', 'multiround'],
    sandbox: 'speck'
  },

  bayes: {
    id: 'bayes',
    tier: 'OPERATIVE',
    title: 'Bayes Log-Likelihood Ratio (LLR)',
    source: 'BOOK I CH. 12 · PAPER 1 (ToSC)',
    summary: 'Add up tiny pieces of evidence in bits until real cipher traffic rises unmistakably above random noise.',
    intuition: `
      <p>Suppose a real 4-round Speck output bit is <code>1</code> with probability <code>96%</code>, while random noise is <code>50%</code>. Seeing a single <code>1</code> makes "REAL" almost twice as likely (<code>log₂(0.96 / 0.50) ≈ +0.94 bits</code> of evidence).</p>
      <p>Seeing a <code>0</code> strongly favors "RANDOM" (<code>log₂(0.04 / 0.50) ≈ -3.64 bits</code>). Add these bit-scores across 24 pairs: real channels skyrocket above <code>+100 bits</code> while decoys plunge below <code>-200 bits</code>!</p>
    `,
    rigour: `
      <p>By the Neyman–Pearson lemma, the most powerful test between distributions <code>P_real</code> and <code>P_rand</code> compares the log-likelihood ratio <code>LLR(x) = log₂(P_real(x) / P_rand(x))</code> with a threshold chosen for the false-positive rate you can tolerate; threshold 0 is the equal-prior MAP (maximum a posteriori) rule. Writing the LLR as a sum of per-bit terms <code>∑ log₂(P_real(xᵢ) / P_rand(xᵢ))</code> assumes the bits are independent—the naive-Bayes approximation. Paper 1 computes exact last-round transition probabilities to benchmark neural distinguishers against the Bayes-optimal ceiling.</p>
    `,
    links: ['speck', 'walsh', 'multiround'],
    sandbox: 'bayes'
  },

  walsh: {
    id: 'walsh',
    tier: 'FRONTIER',
    title: 'Walsh–Hadamard Transform (FWHT)',
    source: 'PAPER 2 · LEAN 4 WALSHREC · SEED 79500',
    summary: 'Score every candidate key simultaneously via XOR-convolution in O(N log N) time.',
    intuition: `
      <p>Think of <strong>FWHT</strong> as the binary cousin of the Fourier transform. Instead of sine waves, it decomposes any array of numbers into <code>+1 / -1</code> parity waves.</p>
      <p><strong>Why Cryptanalysts Love It:</strong> Scoring all <code>N</code> keys against a template via XOR (<code>S[k] = sum H[c] * T[c ^ k]</code>) normally takes <code>N²</code> steps. In the Walsh domain, XOR-convolution becomes simple <strong>element-by-element multiplication</strong>! Transform both arrays, multiply, transform back—exact same answer in about <code>N log N</code> steps instead of <code>N²</code>: roughly 10× fewer for 256 keys and about 1,300× fewer for 65,536 keys. A big polynomial win, not an exponential one.</p>
    `,
    rigour: `
      <p>For <code>f, g : 𝔽₂ⁿ → ℝ</code>, the Walsh–Hadamard transform <code>f̂(u) = ∑ (−1)^⟨u,x⟩ f(x)</code> diagonalises XOR-convolution: <code>FWHT(f ⊛_⊕ g) = FWHT(f) ⊙ FWHT(g)</code>. Since FWHT is self-inverse up to <code>2⁻ⁿ</code>, exact Bayesian key ranking runs in <code>O(n · 2ⁿ)</code> rather than <code>O(4ⁿ)</code>—a speedup of about <code>N / log N</code> for <code>N = 2ⁿ</code> keys.</p>
    `,
    links: ['xor', 'bayes', 'multiround'],
    sandbox: 'walsh'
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
      <p>Under Markov independence, an <code>r</code>-round differential characteristic holds with probability <code>∏ xdp⁺(Δᵢ₋₁ → Δᵢ)</code>. For 14-round Speck32/64, Bayesian key recommendation in the Walsh domain converts score accumulation into fast XOR-convolution, audited alongside 22 kernel-only Lean 4 algebraic proofs.</p>
    `,
    links: ['carries', 'speck', 'linear', 'cpa', 'lattice'],
    sandbox: 'multiround'
  },

  linear: {
    id: 'linear',
    tier: 'OPERATIVE',
    title: 'Matsui Linear Cryptanalysis (LAT)',
    source: 'PILLAR I · MATSUI (1993) · FSE / ToSC',
    summary: 'Approximate a nonlinear S-box with a biased XOR parity equation using passive known plaintexts.',
    intuition: `
      <p>Pick an input bit-mask <code>α</code> and output mask <code>β</code>. Check how often <code>parity(α &amp; x) == parity(β &amp; S[x])</code> across all 16 inputs.</p>
      <p>An ideal random function agrees <code>8/16</code> times <em>on average</em> (<code>bias = 0</code>)—but no real S-box is flat everywhere: Parseval's identity fixes the total of the squared biases in each row, so some masks must stand out. In OP-08's S-box four masks hit <code>±6</code>: <code>(0x3, 0x7)</code> and <code>(0xB, 0xF)</code> agree <code>14/16</code> times (<code>+6</code>), while <code>(0x7, 0x3)</code> and <code>(0xC, 0xC)</code> agree only <code>2/16</code> times (<code>−6</code>)—equally useful, you just flip the guessed parity. Either way, passive eavesdroppers extract secret key bits without ever choosing a plaintext!</p>
    `,
    rigour: `
      <p>The Linear Approximation Table <code>LAT[α][β] = #{x : ⟨α,x⟩ = ⟨β,S(x)⟩} − 2ⁿ⁻¹</code> is directly proportional to the 2D Walsh–Hadamard spectrum of the S-box coordinate functions. Multi-round linear trails combine biases via Matsui's Piling-Up Lemma: <code>ε = 2^(r−1) ∏ εᵢ</code>.</p>
    `,
    links: ['xor', 'walsh', 'speck'],
    sandbox: 'linear'
  },

  cpa: {
    id: 'cpa',
    tier: 'OPERATIVE',
    title: 'Correlation Power Analysis (CPA)',
    source: 'PILLAR IV · BRIER–CLAVIER–OLIVIER (2004) · CHES',
    summary: 'Break mathematically strong ciphers on real hardware by correlating power traces against Hamming Weight.',
    intuition: `
      <p>Microchips consume slightly more power when handling values with more <code>1</code>-bits (their <strong>Hamming Weight, HW</strong>) or when more bits flip between consecutive values (their <strong>Hamming Distance, HD</strong>—the more realistic CMOS model; it equals HW when the previous value is a constant like 0).</p>
      <p>Even if the math is airtight, computing Pearson correlation between measured voltage traces and predicted <code>HW(SBox(pt ^ k))</code> makes the true 6-bit key (0..63) spike out of noisy static. Wrong keys still show partial "ghost peaks" (here up to <code>|r| ≈ 0.64</code>) because their predictions share bits with the true one.</p>
    `,
    rigour: `
      <p>Under the Hamming-weight leakage model <code>P = α · HW(S(pt ⊕ k)) + ε</code>, Pearson's sample correlation <code>r(k*)</code> converges to <code>1 / √(1 + σ²_ε / (α² Var(HW)))</code> for the true subkey. Wrong subkeys do <em>not</em> converge to 0: they converge to "ghost" correlations set by how the S-box maps related keys. The number of traces needed to separate the true key grows roughly like <code>1/ρ²</code> in its correlation <code>ρ</code>—so noisier hardware needs quadratically more traces.</p>
    `,
    links: ['bits', 'bayes'],
    sandbox: 'cpa'
  },

  lattice: {
    id: 'lattice',
    tier: 'FRONTIER',
    title: 'Lattices & LLL Basis Reduction',
    source: 'PILLAR III · LENSTRA–LENSTRA–LOVÁSZ (1982) · PQC',
    summary: 'Collapse a sheared public basis into short orthogonal needles—the #1 weapon of public-key & post-quantum cryptanalysis.',
    intuition: `
      <p>The exact same grid of dots in space can be described by two short perpendicular arrows (easy!) OR two giant nearly-parallel arrows (hard!).</p>
      <p><strong>Lagrange–Gauss / LLL</strong> repeatedly subtracts integer multiples of the shorter arrow from the longer one until they snap orthogonal—breaking biased ECDSA nonces, partial RSA keys (Coppersmith), and weak post-quantum LWE schemes.</p>
    `,
    rigour: `
      <p>In rank 2, Lagrange–Gauss solves exact SVP in polynomial time. In rank <code>n</code>, LLL (Lovász condition <code>δ = 3/4</code>) finds a vector within <code>2^(n/2) λ₁(Λ)</code> in polynomial time, forming the backbone of Coppersmith's small-roots method and modern BKZ lattice-reduction cryptanalysis.</p>
    `,
    links: ['mod', 'walsh', 'multiround', 'bsgs'],
    sandbox: 'lattice'
  },

  bsgs: {
    id: 'bsgs',
    tier: 'OPERATIVE',
    title: 'Discrete Log & Shanks BSGS',
    source: 'PILLAR II · SHANKS (1971) · CRYPTO',
    summary: 'Trade space for time to collide two modular orbits in O(√p) steps.',
    intuition: `
      <p>Computing <code>gˣ mod p</code> forward is effortless; reversing it to find <code>x</code> from <code>h = gˣ mod p</code> is the Discrete Logarithm Problem securing Diffie–Hellman and ECC.</p>
      <p><strong>Shanks' Meet-in-the-Middle Trick:</strong> Precompute <code>m ≈ √p</code> small forward hops (baby steps), then leap backward from <code>h</code> in giant jumps of size <code>m</code>. The instant a giant jump lands on a baby step, <code>x = i·m + j</code> snaps into place!</p>
    `,
    rigour: `
      <p>Writing <code>x = i·m + j</code> with <code>m = ⌈√(p−1)⌉</code> turns <code>gˣ ≡ h (mod p)</code> into <code>h · (g⁻ᵐ)ⁱ ≡ gʲ (mod p)</code>. Lookup takes <code>O(1)</code> per giant step, achieving <code>O(√p)</code> time and space—optimal in the generic group model.</p>
    `,
    links: ['mod', 'bellcore', 'lattice'],
    sandbox: 'bsgs'
  },

  bellcore: {
    id: 'bellcore',
    tier: 'OPERATIVE',
    title: 'CRT-RSA Faults & Euclidean GCD',
    source: 'PILLAR II & IV · BONEH–DEMILLO–LIPTON (1997)',
    summary: 'One single hardware glitch during CRT-RSA signing leaks a secret prime factor via gcd(s - s\', N).',
    intuition: `
      <p>Factoring a huge RSA modulus <code>N = p · q</code> by trial division is impossible. Yet Euclid's 2,300-year-old <strong>Greatest Common Divisor (GCD)</strong> algorithm runs in microseconds!</p>
      <p>If one glitch corrupts only the <code>mod q</code> half of a CRT signature, then <code>s − s'</code> is a multiple of <code>p</code> but NOT <code>q</code>. So <code>gcd(s − s', N)</code> pulls prime <code>p</code> straight out of thin air.</p>
    `,
    rigour: `
      <p>Because <code>s ≡ s' (mod p)</code> and <code>s ≢ s' (mod q)</code>, <code>p | (s − s')</code> while <code>q ∤ (s − s')</code>, hence <code>gcd(|s − s'|, p·q) = p</code> deterministically in <code>O(log² N)</code> bit operations.</p>
    `,
    links: ['mod', 'cpa', 'bsgs'],
    sandbox: 'bellcore'
  },

  audit: {
    id: 'audit',
    tier: 'FRONTIER',
    title: 'Research Auditing & Falsification',
    source: 'PILLAR V · BOOK II · IACR ePRINT METHODOLOGY',
    summary: 'How novel cryptanalysis happens: write code that cannot lie, falsify hidden assumptions, and tighten bounds.',
    intuition: `
      <p>Published cryptanalysis papers constantly rely on heuristics—like assuming cipher rounds act independently or ignoring subtle carry chains. Sometimes those heuristics hold; sometimes they quietly break.</p>
      <p><strong>Your Research Superpower:</strong> Test every mathematical claim against live cipher runs. When reality disagrees with a paper's formula, you haven't failed—you've found the seed of a brand-new research paper!</p>
    `,
    rigour: `
      <p>Rigorous cryptanalysis separates (1) exact machine-checked algebraic theorems (e.g., Lean 4 proofs of round invertibility, pair-folding, and Walsh identities) from (2) empirical statistical measurements audited with confidence intervals and reproducible seeds.</p>
    `,
    links: ['carries', 'bayes', 'walsh', 'multiround'],
    sandbox: 'audit'
  },

  modes: {
    id: 'modes',
    tier: 'CORE',
    title: 'Block Modes: ECB vs. CBC Oracles',
    source: 'PILLAR I · VAUDENAY (2002) · CRYPTOGRAPHY ENGINEERING',
    summary: 'How a strong block cipher still breaks if blocks repeat (ECB) or padding errors leak (CBC).',
    intuition: `
      <p>A block cipher encrypts one fixed chunk at a time. Repeat it blindly (<strong>ECB</strong>) and identical chunks leak silhouettes. Chain chunks with XOR (<strong>CBC</strong>) and any padding error message lets an attacker mutate the IV to decrypt byte-by-byte!</p>
      <p><strong>Modern Fix:</strong> Always use Authenticated Encryption (AEAD like AES-GCM or ChaCha20-Poly1305) so tampered ciphertexts are rejected before decryption.</p>
    `,
    rigour: `
      <p>ECB fails IND-CPA due to determinism; unauthenticated CBC fails IND-CCA2 via Vaudenay's PKCS#7 padding oracle in <code>O(256 · L)</code> queries. AEAD adds a MAC/tag verifying ciphertext integrity prior to unpadding.</p>
    `,
    links: ['xor', 'speck'],
    sandbox: 'xor'
  },

  rsa: {
    id: 'rsa',
    tier: 'OPERATIVE',
    title: 'RSA & Fermat Factorization',
    source: 'PILLAR II · BONEH (1999) · 20 YEARS OF RSA ATTACKS',
    summary: 'When two RSA primes p and q sit too close together, N = a² − b² factors instantly.',
    intuition: `
      <p>RSA multiplies two huge primes <code>N = p · q</code>. If a weak random generator chooses <code>p</code> and <code>q</code> close together, their average <code>a = (p+q)/2</code> sits right above <code>√N</code>, and <code>a² − N = b²</code> immediately hands you both primes!</p>
    `,
    rigour: `
      <p>For <code>|p − q| = O(N^(1/4))</code>, Fermat's identity <code>N = ((p+q)/2)² − ((q−p)/2)²</code> factors <code>N</code> in polynomial time by scanning upward from <code>⌈√N⌉</code>.</p>
    `,
    links: ['mod', 'bellcore', 'bsgs'],
    sandbox: 'bellcore'
  },

  ecdsa: {
    id: 'ecdsa',
    tier: 'OPERATIVE',
    title: 'ECDSA Nonce Reuse Collapse',
    source: 'PILLAR II · ELLIPTIC CURVE SIGNATURES',
    summary: 'Reusing one random nonce k across two ECDSA signatures exposes the entire private key in 2 lines.',
    intuition: `
      <p>Each ECDSA signature uses a secret random nonce <code>k</code> to compute <code>r</code> and <code>s = k⁻¹(z + r·d) mod n</code>. If two signatures share identical <code>r</code>, subtracting them cancels <code>d</code>, revealing <code>k</code>—and plugging <code>k</code> back in hands over the master private key <code>d</code>!</p>
    `,
    rigour: `
      <p>From <code>s₁k ≡ z₁ + rd</code> and <code>s₂k ≡ z₂ + rd (mod n)</code>, we obtain <code>k ≡ (z₁ − z₂)(s₁ − s₂)⁻¹</code> and <code>d ≡ (s₁k − z₁)r⁻¹ (mod n)</code> deterministically.</p>
    `,
    links: ['bsgs', 'lattice', 'mod'],
    sandbox: 'bsgs'
  },

  integral: {
    id: 'integral',
    tier: 'OPERATIVE',
    title: 'Integral / Zero-Sum Cryptanalysis',
    source: 'PILLAR I · KNUDSEN–WAGNER (2002) · TODO (2015)',
    summary: 'Saturate some input bits over all their values and XOR the outputs — hunt for output bits that stay balanced (sum 0) after several rounds.',
    intuition: `
      <p>Instead of tracking pairs (Differential) or bit-parities (Linear), take a <strong>set</strong> of inputs where some bits run through every value (saturated) and the rest are fixed, push it through a few rounds, and XOR the outputs. Output bits whose XOR-sum is always 0 ("balanced") reveal structure a random function would not have.</p>
      <p>Careful: if you saturate a permutation's <em>entire</em> input, every output appears exactly once and the XOR-sum is <code>0</code> for every permutation—that is what OP-18's 4-bit chips show, and it only tells you the chip is a permutation. Real attacks use smaller saturated slices of a much wider cipher.</p>
    `,
    rigour: `
      <p>For any bijection <code>F : 𝔽₂ⁿ → 𝔽₂ⁿ</code> (<code>n ≥ 2</code>), <code>⨁_{x ∈ 𝔽₂ⁿ} F(x) = 0</code>—trivially, over the full space. Integral distinguishers instead prove <code>⨁_{x ∈ S} F_r(x)[i] = 0</code> for a saturated subset <code>S</code> and selected output bits <code>i</code> after <code>r</code> rounds (e.g. when the algebraic degree in the saturated bits stays below <code>|S|</code>). Todo's Division Property automates tracking these balanced bits across rounds.</p>
    `,
    links: ['xor', 'linear', 'speck'],
    sandbox: 'linear'
  },

  pohlig: {
    id: 'pohlig',
    tier: 'OPERATIVE',
    title: 'Pohlig–Hellman & CRT',
    source: 'PILLAR II · POHLIG–HELLMAN (1978)',
    summary: 'Factor a smooth group order p−1 into tiny primes, crack each tiny gear, and stitch via CRT.',
    intuition: `
      <p>If a Diffie-Hellman prime has smooth order <code>p − 1 = 2 × 3 × 5 × 7 = 210</code>, raising <code>g^x ≡ h</code> to <code>210/q</code> collapses the puzzle into a tiny <code>q</code>-tooth gear. Solve each tiny gear and combine them with the Chinese Remainder Theorem!</p>
    `,
    rigour: `
      <p>Reduces DLP in a group of order <code>∏ q_i^{e_i}</code> to <code>O(∑ e_i (log p + √q_i))</code>—mandating safe primes <code>p = 2q + 1</code> or prime-order elliptic curves.</p>
    `,
    links: ['bsgs', 'mod', 'hastad'],
    sandbox: 'bsgs'
  },

  hastad: {
    id: 'hastad',
    tier: 'OPERATIVE',
    title: 'Håstad Broadcast RSA',
    source: 'PILLAR II · HÅSTAD (1988)',
    summary: 'Three unpadded e=3 RSA ciphertexts for the same M reveal M³ via CRT — take ∛C directly!',
    intuition: `
      <p>Encrypting the exact same message <code>M</code> with <code>e = 3</code> to three different RSA moduli <code>N₁, N₂, N₃</code> lets CRT reconstruct <code>C = M³</code> without wrapping—so a plain cube root recovers <code>M</code> without factoring anything!</p>
    `,
    rigour: `
      <p>With <code>M &lt; min_i N_i</code>, <code>M^e &lt; ∏ N_i</code>, so CRT lifts <code>c_i ≡ M^e (mod N_i)</code> to exact integer <code>M^e ∈ ℤ</code>. Prevented by randomized RSA-OAEP padding.</p>
    `,
    links: ['rsa', 'pohlig', 'bellcore'],
    sandbox: 'bellcore'
  },

  timing: {
    id: 'timing',
    tier: 'CORE',
    title: 'Timing Side-Channels',
    source: 'PILLAR IV · KOCHER (1996)',
    summary: 'Early-exit byte comparisons leak prefix match length in microseconds — turning O(16^L) into O(16·L).',
    intuition: `
      <p>When a server checks an auth token with standard <code>==</code>, it stops on the first wrong byte. Each matching prefix character adds a measurable microsecond delay—averaging 3 probes cancels jitter and leaks the secret byte-by-byte!</p>
    `,
    rigour: `
      <p>Non-constant-time equality leaks <code>lcp(guess, secret)</code>. Production code must accumulate bitwise XOR across all bytes in constant time (<code>hmac.compare_digest</code>).</p>
    `,
    links: ['cpa', 'modes', 'bellcore'],
    sandbox: 'cpa'
  },

  lwe: {
    id: 'lwe',
    tier: 'FRONTIER',
    title: 'Learning With Errors (LWE)',
    source: 'PILLAR III · REGEV (2005) · NIST ML-KEM',
    summary: 'Adding tiny bounded noise e to modular linear equations powers post-quantum Kyber / ML-KEM.',
    intuition: `
      <p>Without noise, <code>A·s ≡ b (mod q)</code> falls instantly to Gaussian elimination. Adding tiny error <code>e ∈ {-1, 0, +1}</code> hides <code>s</code> inside a noisy hyperplane cloud—easy to break in 2D (9 error guesses), yet believed hard (even for quantum computers) in the 512–1024 dimensions ML-KEM uses, where the best attacks are lattice reductions rather than noise guessing.</p>
    `,
    rigour: `
      <p>Regev (2005) gave a quantum reduction from worst-case lattice problems (GapSVP/SIVP) <em>to</em> average-case Search-LWE: an efficient LWE solver would solve those lattice problems in every instance. This underpins NIST FIPS 203 (ML-KEM / Kyber), whose concrete security is estimated from the cost of lattice-reduction attacks.</p>
    `,
    links: ['lattice', 'mod', 'multiround'],
    sandbox: 'lattice'
  },

  hnp: {
    id: 'hnp',
    tier: 'FRONTIER',
    title: 'Biased-Nonce ECDSA (HNP)',
    source: 'PILLAR III · NGUYEN–SHPARLINSKI (2002)',
    summary: 'Even a few leaked MSB bits across 4 ECDSA nonces let 6×6 LLL recover the master private key.',
    intuition: `
      <p>Each signature with a small nonce <code>0 &lt; k_i &lt; 64</code> gives a linear modular relation <code>k_i ≡ u_i + t_i·d (mod n)</code>. Stacking 4 signatures into a 6D lattice turns private key <code>d</code> into an ultra-short vector that LLL finds in milliseconds!</p>
    `,
    rigour: `
      <p>Boneh–Venkatesan / Kannan embedding reduces the Hidden Number Problem to SVP in dimension <code>m+2</code>, breaking biased ECDSA nonces with only a handful of signatures.</p>
    `,
    links: ['ecdsa', 'lattice', 'lwe'],
    sandbox: 'lattice'
  },

  ecc: {
    id: 'ecc',
    tier: 'OPERATIVE',
    title: 'Invalid-Curve ECC Attacks',
    source: 'PILLAR II · BIEHL–MEYER–MÜLLER (2000)',
    summary: 'Short-Weierstrass addition and doubling never use curve parameter b — so points of tiny order on invalid curves leak d mod q.',
    intuition: `
      <p>On <code>y² = x³ + ax + b</code>, adding two points uses slope <code>(y₂ − y₁)/(x₂ − x₁)</code> and doubling uses <code>(3x₁² + a)/(2y₁)</code>—neither mentions <code>b</code>! If an ECDH server skips curve-membership checks, you can send points that live on other curves. OP-24's honest curve (<code>b = 44</code> over 𝔽₁₀₁) has prime order 109, but the invalid curves <code>b' = 13, 77, 49</code> (orders 102, 115, 91) contain points of order 3, 5 and 7, which leak <code>d mod 3, 5, 7</code>.</p>
      <p>CRT then gives <code>d mod 105</code>—enough only because <code>d &lt; 105</code>. Real attacks gather small-order points until the product of their orders exceeds the real group order.</p>
    `,
    rigour: `
      <p>Mandatory countermeasure: validate <code>y² ≡ x³ + ax + b (mod p)</code> (or use twist-secure Montgomery curves like Curve25519).</p>
    `,
    links: ['pohlig', 'ecdsa', 'bsgs'],
    sandbox: 'bsgs'
  },

  sattrail: {
    id: 'sattrail',
    tier: 'FRONTIER',
    title: 'Automated SAT Trail Search',
    source: 'PILLAR I · LIPMAA–MORIAI · MOUHA · BIRYUKOV',
    summary: 'How cryptanalysts discover optimal input differences like Speck32/64 Δ₀ = (0x0040, 0x0000) automatically.',
    intuition: `
      <p>Instead of guessing trails by hand, feed every single-bit difference through Lipmaa–Moriai's exact additive weight formula across 3 rounds. Bit 6 (<code>0x0040</code>) rotates straight into the carry-free MSB <code>0x8000</code>—beating every other bit!</p>
    `,
    rigour: `
      <p>Modern research encodes <code>xdp⁺</code> constraints as SAT/SMT/MILP clauses to search 8–15 round ARX trails automatically.</p>
    `,
    links: ['carries', 'speck', 'multiround'],
    sandbox: 'carries'
  },

  lean: {
    id: 'lean',
    tier: 'FRONTIER',
    title: 'Lean 4 Formal Proof Auditing',
    source: 'PILLAR V · PAPER 2 (22 KERNEL-ONLY PROOFS)',
    summary: 'Machine-checked proofs eliminate subtle algebraic bugs in multi-round key-recovery papers.',
    intuition: `
      <p>In Paper 2, all 22 key identities—Pair-Fold key cancellation, MSB Twin-Key addition symmetry (<code>0xB3 ↔ 0x33</code>), and exact Walsh–Hadamard XOR-convolution—are verified inside the Lean 4 kernel so zero hand-waved assumptions slip through.</p>
    `,
    rigour: `
      <p>Formal verification pairs empirical simulation (OP-13) with deductive certainty: every theorem compiles cleanly against Lean 4's small trusted type-checking kernel.</p>
    `,
    links: ['walsh', 'audit', 'multiround'],
    sandbox: 'walsh'
  },

  mitm: {
    id: 'mitm',
    tier: 'OPERATIVE',
    title: 'Meet-in-the-Middle (Double Encryption)',
    source: 'PILLAR I · DIFFIE–HELLMAN 1977 · MERKLE–HELLMAN 1981',
    summary: 'Encrypting twice only doubles the work (2·2^κ plus a table) instead of squaring it — why Double-DES was never used.',
    intuition: `
      <p>Double encryption computes <code>C = E_k2(E_k1(P))</code>. Instead of guessing <code>(k₁, k₂)</code> together (<code>2^{2κ}</code> tries), encrypt <code>P₁</code> forward under every <code>k₁</code> and store the middle states in a hash table, then decrypt <code>C₁</code> backward under every <code>k₂</code> and check for matches.</p>
      <p>When two keys collide on <code>(P₁, C₁)</code>, test them on a second known pair <code>(P₂, C₂)</code> — random coincidences vanish immediately, leaving only the real key pair!</p>
    `,
    rigour: `
      <p>For <code>κ</code>-bit keys and <code>n</code>-bit blocks, Meet-in-the-Middle trades <code>O(2^κ)</code> memory for <code>O(2·2^κ)</code> time. One known pair yields <code>≈ 2^{2κ−n}</code> false positives; <code>⌈2κ/n⌉</code> pairs isolate the unique key pair with overwhelming probability.</p>
    `,
    links: ['complexity', 'modes', 'speck'],
    sandbox: 'xor'
  },

  wiener: {
    id: 'wiener',
    tier: 'OPERATIVE',
    title: "Wiener's Small-d RSA Attack",
    source: 'PILLAR II · WIENER 1990 · CONTINUED FRACTIONS',
    summary: 'Choosing a small private RSA exponent d < N^(1/4)/3 puts k/d directly inside the continued-fraction convergents of e/N.',
    intuition: `
      <p>Because <code>e·d = 1 + k·φ(N)</code> and <code>φ(N) ≈ N</code>, the public ratio <code>e/N</code> sits astonishingly close to the secret fraction <code>k/d</code>. Expand <code>e/N</code> with Euclid's algorithm and test each convergent: the true <code>k/d</code> gives a whole-number <code>φ</code> whose quadratic <code>x² − (N−φ+1)x + N</code> factors into the primes <code>p, q</code>!</p>
    `,
    rigour: `
      <p>When <code>q &lt; p &lt; 2q</code> and <code>d &lt; N^{1/4}/3</code>, <code>|e/N − k/d| &lt; 1/(2d²)</code>. By Legendre's theorem on continued fractions, <code>k/d</code> is guaranteed to appear among the <code>O(log N)</code> convergents of <code>e/N</code>, factoring <code>N</code> in polynomial time.</p>
    `,
    links: ['contfrac', 'rsa', 'gcd'],
    sandbox: 'contfrac'
  },

  bleich: {
    id: 'bleich',
    tier: 'FRONTIER',
    title: 'Bleichenbacher PKCS#1 v1.5 Oracle',
    source: 'PILLAR II · CRYPTO 1998 · MILLION MESSAGE ATTACK / ROBOT',
    summary: 'A single yes/no bit telling whether a decrypted RSA block starts with 00 02 lets an attacker squeeze the plaintext interval down to one exact message.',
    intuition: `
      <p>RSA is multiplicative: sending <code>c · sᵉ mod n</code> makes the server decrypt <code>m · s mod n</code>. If the server leaks even one bit ("valid PKCS#1 padding: starts <code>00 02</code>"), every "yes" traps <code>m</code> inside a narrower interval <code>[a, b]</code>. Doubling <code>s</code> each round halves the interval until <code>a == b</code> exposes the exact message!</p>
    `,
    rigour: `
      <p>Each conforming multiplier <code>sᵢ</code> implies <code>2B ≤ m·sᵢ − r·n ≤ 3B − 1</code> for an integer <code>r</code>, intersecting the candidate set <code>Mᵢ₋₁</code> into tighter intervals. Once a single interval remains (Step 2c), choosing <code>r ≥ 2(b·sᵢ₋₁ − 2B)/n</code> halves the interval width per conforming oracle hit.</p>
    `,
    links: ['pubkey', 'hashes', 'hastad', 'modes'],
    sandbox: 'pubkey'
  }
};

Object.assign(CODEX_ARTICLES, ACADEMY_ARTICLES);

export const CAMPAIGN_CONCEPT_ORDER = ['bits', 'xor', 'stream', 'mod', 'carries', 'modes', 'rotate', 'speck', 'mitm', 'linear', 'integral', 'bayes', 'timing', 'cpa', 'bsgs', 'pohlig', 'rsa', 'wiener', 'hastad', 'bleich', 'ecdsa', 'ecc', 'bellcore', 'lattice', 'lwe', 'hnp', 'sattrail', 'walsh', 'audit', 'lean', 'multiround'];
export const CODEX_ORDER = [...ACADEMY_ORDER, ...CAMPAIGN_CONCEPT_ORDER, 'beyond'];

function tierClassFor(tier, mastered) {
  if (mastered) return 'tier-op';
  if (tier === 'ACADEMY') return 'tier-academy';
  if (tier === 'FRONTIER') return 'tier-frontier';
  if (tier === 'OPERATIVE') return 'tier-op';
  return 'tier-core';
}

export const CONCEPT_OPS = {
  bits: 'OP-01 Ghost Broadcast',
  xor: 'OP-01 · OP-02',
  stream: 'OP-02 Hex Drift',
  mod: 'OP-03 Clockwork Carry',
  carries: 'OP-03 · OP-04',
  modes: 'OP-14 ECB · OP-15 CBC',
  rotate: 'OP-04 Glass Round',
  speck: 'OP-04 · OP-05 · OP-06',
  mitm: 'OP-27 Meet in the Middle',
  linear: 'OP-08 Linear Echo',
  integral: 'OP-18 Integral Zero',
  bayes: 'OP-06 Bayes Mirror',
  timing: 'OP-21 Timing Leak',
  cpa: 'OP-09 Power Pulse',
  bsgs: 'OP-11 Orbit Collision',
  pohlig: 'OP-19 Smooth Orbit',
  rsa: 'OP-16 Close Primes',
  wiener: "OP-28 Wiener's Fraction",
  hastad: 'OP-20 Hastad Broadcast',
  bleich: 'OP-29 Million Message Oracle',
  ecdsa: 'OP-17 Nonce Reuse',
  ecc: 'OP-24 Invalid Curve',
  bellcore: 'OP-12 Fault Line',
  lattice: 'OP-10 Sheared Lattice',
  lwe: 'OP-22 Noisy LWE',
  hnp: 'OP-23 Biased Nonce HNP',
  sattrail: 'OP-25 SAT Trail Forge',
  walsh: 'OP-07 Black Vault',
  audit: 'OP-13 Paper Audit',
  lean: 'OP-26 Lean 4 Audit',
  multiround: 'OP-07 · Research Frontier',
  ...ACADEMY_OPS
};

function firstParagraphHtml(html) {
  const m = String(html || '').match(/<p>([\s\S]*?)<\/p>/i);
  return m ? m[1].trim() : '';
}

// ============================================================================
// INTERACTIVE CODEX CONTROLLER
// ============================================================================
export class CodexController {
  constructor(audio) {
    this.audio = audio;
    this.activeId = 'bits';
    this.hoveredId = null;
    this.depth = 'intuition'; // 'intuition' | 'rigour'
    this.viewMode = 'article'; // 'article' | 'graph'
    this.solvedMap = {};

    // Per-sandbox interactive states
    this.sb = {
      bitsVal: 0x5a,
      xorM: 0x4e,
      xorK: 0x5a,
      streamSplit: false,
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
      bayesP: 0.92,
      bayesOnes: 18,
      walshH: [1, 0, 5, 1, 0, 2, 1, 0],
      walshT: [3, 0, 1, 0, 0, 0, 0, 0],
      linA: 3,
      linB: 7,
      cpaByte: 0x2b,
      latB1: [89, 55],
      latB2: [144, 89],
      bsgsX: 12,
      gcdA: 3557 * 19,
      gcdB: 3557 * 3571,
      auditN: 64,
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
              <button id="cxViewArticle" class="seg-btn active">ARTICLE</button>
              <button id="cxViewGraph" class="seg-btn">CONSTELLATION</button>
            </div>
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
    overlay.querySelector('#cxViewArticle').addEventListener('click', () => {
      this.viewMode = 'article';
      this.audio?.playClick(500, 0.06);
      this.render();
    });
    overlay.querySelector('#cxViewGraph').addEventListener('click', () => {
      this.viewMode = 'graph';
      this.audio?.playClick(640, 0.08);
      this.render();
    });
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

  open(articleId = 'bits', depth = null, solvedMap = null) {
    if (CODEX_ARTICLES[articleId]) this.activeId = articleId;
    if (depth) this.depth = depth;
    if (solvedMap) this.solvedMap = solvedMap;
    this.viewMode = 'article';
    this.overlay.classList.remove('hidden');
    this.onOpen?.();
    this.audio?.playClick(560, 0.09);
    this.render();
  }

  isConceptMastered(id) {
    const s = this.solvedMap || {};
    if (ACADEMY_ARTICLES[id]) {
      if (id === 'beyond') return Boolean(s.lean);
      return isPrimerComplete(id, this.checkProgress || loadCheckProgress());
    }
    if (id === 'bits' || id === 'xor') return Boolean(s.xor);
    if (id === 'stream') return Boolean(s.stream);
    if (id === 'mod' || id === 'carries') return Boolean(s.carry);
    if (id === 'rotate' || id === 'speck') return Boolean(s.speck);
    if (id === 'bayes') return Boolean(s.bayes);
    if (id === 'linear') return Boolean(s.linear);
    if (id === 'cpa') return Boolean(s.cpa);
    if (id === 'lattice') return Boolean(s.lattice);
    if (id === 'bsgs') return Boolean(s.bsgs);
    if (id === 'bellcore') return Boolean(s.bellcore);
    if (id === 'audit') return Boolean(s.audit);
    if (id === 'modes') return Boolean(s.ecb || s.cbc);
    if (id === 'rsa') return Boolean(s.fermat);
    if (id === 'ecdsa') return Boolean(s.ecdsa);
    if (id === 'integral') return Boolean(s.integral);
    if (id === 'pohlig') return Boolean(s.pohlig);
    if (id === 'hastad') return Boolean(s.hastad);
    if (id === 'timing') return Boolean(s.timing);
    if (id === 'lwe') return Boolean(s.lwe);
    if (id === 'hnp') return Boolean(s.hnp);
    if (id === 'ecc') return Boolean(s.ecc);
    if (id === 'sattrail') return Boolean(s.sattrail);
    if (id === 'lean') return Boolean(s.lean);
    if (id === 'mitm') return Boolean(s.mitm);
    if (id === 'wiener') return Boolean(s.wiener);
    if (id === 'bleich') return Boolean(s.bleich);
    if (id === 'walsh' || id === 'multiround') return Boolean(s.walsh);
    return false;
  }

  close() {
    this.overlay.classList.add('hidden');
    this.audio?.playClick(300, 0.07);
    this.onClose?.();
  }

  render() {
    const art = CODEX_ARTICLES[this.activeId];
    this.overlay.querySelector('#cxViewArticle').classList.toggle('active', this.viewMode === 'article');
    this.overlay.querySelector('#cxViewGraph').classList.toggle('active', this.viewMode === 'graph');
    this.overlay.querySelector('#cxIntuition').classList.toggle('active', this.depth === 'intuition');
    this.overlay.querySelector('#cxRigour').classList.toggle('active', this.depth === 'rigour');

    this.overlay.querySelector('.codex-modal').classList.toggle('is-graph', this.viewMode === 'graph');
    this.checkProgress = loadCheckProgress();

    // Sidebar concept trail (grouped: ACADEMY primers → campaign concepts → research path)
    const sb = this.overlay.querySelector('#codexSidebar');
    const doneCount = ACADEMY_ORDER.filter(id => isPrimerComplete(id, this.checkProgress)).length;
    sb.innerHTML = CODEX_ORDER.map((id, idx) => {
      const a = CODEX_ARTICLES[id];
      const active = id === this.activeId;
      const mastered = this.isConceptMastered(id);
      const tierCls = tierClassFor(a.tier, mastered);
      const groupHead = idx === 0
        ? `<div class="cx-nav-group">ACADEMY · START FROM ZERO <span>${doneCount}/${ACADEMY_ORDER.length}</span></div>`
        : id === CAMPAIGN_CONCEPT_ORDER[0]
          ? '<div class="cx-nav-group">CAMPAIGN CONCEPTS</div>'
          : id === 'beyond' ? '<div class="cx-nav-group">AFTER THE GAME</div>' : '';
      return `${groupHead}
        <button class="cx-nav-item ${active ? 'active' : ''}" data-cx-id="${id}">
          <div class="cx-nav-top">
            <span class="cx-nav-num">${String(idx + 1).padStart(2, '0')}</span>
            <span class="cx-tier ${tierCls}">${mastered ? 'MASTERED ✓' : a.tier}</span>
          </div>
          <div class="cx-nav-title">${a.title}</div>
        </button>
      `;
    }).join('');

    sb.querySelectorAll('[data-cx-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeId = btn.dataset.cxId;
        this.viewMode = 'article';
        this.audio?.playClick(500, 0.06);
        this.render();
      });
      btn.addEventListener('mouseenter', () => {
        if (this.viewMode === 'graph' && this._previewGraphNode) {
          this._previewGraphNode(btn.dataset.cxId, true);
        }
      });
      btn.addEventListener('mouseleave', () => {
        if (this.viewMode === 'graph' && this._clearGraphHover) {
          this._clearGraphHover();
        }
      });
    });

    const pane = this.overlay.querySelector('#codexArticle');
    if (this.viewMode === 'graph') {
      this.renderConstellationGraph(pane);
      return;
    }
    this._previewGraphNode = null;
    this._clearGraphHover = null;
    const relatedHtml = art.links
      .map(id => {
        const target = CODEX_ARTICLES[id];
        return `<button class="cx-chip-link" data-cx-jump="${id}">↗ ${target.title}</button>`;
      })
      .join('');

    pane.innerHTML = `
      <div class="cx-art-meta">
        <span class="source-chip" style="margin:0">${art.source}</span>
        <span class="cx-tier ${tierClassFor(art.tier, this.isConceptMastered(art.id))}">${this.isConceptMastered(art.id) ? 'MASTERED ✓' : art.tier}</span>
      </div>
      <h2 class="cx-art-title">${art.title}</h2>
      <p class="cx-art-summary">${art.summary}</p>
      ${CONCEPT_OPS[art.id] ? `<div class="cx-used-in">USED IN: <span class="cx-op-pill">${CONCEPT_OPS[art.id]}</span></div>` : ''}

      <div class="cx-prose">
        ${this.depth === 'intuition' ? art.intuition : art.rigour}
      </div>

      ${art.sandbox ? `<section class="cx-sandbox-card">
        <div class="cx-sandbox-head">
          <span>INTERACTIVE PLAYGROUND // LIVE MATH</span>
          <span class="mono-dim">TRY IT YOURSELF</span>
        </div>
        <div id="cxSandboxMount" class="cx-sandbox-body"></div>
      </section>` : ''}

      ${art.checks && art.checks.length ? `<section class="cx-sandbox-card ac-checks">
        <div class="cx-sandbox-head">
          <span>SELF-CHECK // PROVE IT TO YOURSELF</span>
          <span class="mono-dim" id="acCheckScore"></span>
        </div>
        <div class="cx-sandbox-body" id="acCheckMount"></div>
      </section>` : ''}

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

    if (art.sandbox) this.renderSandbox(art.sandbox, pane.querySelector('#cxSandboxMount'));
    if (art.checks && art.checks.length) this.renderChecks(art, pane.querySelector('#acCheckMount'));
  }

  renderChecks(art, mount) {
    const progress = loadCheckProgress();
    const draw = () => {
      const solved = art.checks.filter((_, i) => progress[`${art.id}:${i}`]).length;
      const score = this.overlay.querySelector('#acCheckScore');
      if (score) score.textContent = solved === art.checks.length ? `ALL ${solved} CORRECT ✓ CONCEPT MASTERED` : `${solved}/${art.checks.length} CORRECT`;
      const allDone = solved === art.checks.length;
      const g = allDone && this.getGuidedNext ? this.getGuidedNext() : null;
      const continueHtml = g && g.id !== art.id
        ? `<div class="ac-continue"><span>NEXT ON YOUR PATH: <strong>${g.label}</strong></span><button class="btn-primary-sm" id="acContinue">CONTINUE ▸</button></div>`
        : '';
      mount.innerHTML = art.checks.map((c, i) => {
        const ok = progress[`${art.id}:${i}`];
        return `
          <div class="ac-check ${ok ? 'is-ok' : ''}" data-ci="${i}">
            <div class="ac-q"><span class="ac-qn">Q${i + 1}</span> ${c.q}</div>
            <div class="ac-row">
              <input class="ac-num ac-ans" data-ans="${i}" placeholder="your answer" ${ok ? 'disabled' : ''} style="width:150px" />
              ${ok ? '<span class="ac-ok">✓ CORRECT</span>' : `<button class="btn-amber-sm" data-chk="${i}">CHECK</button><button class="btn-ghost-sm" data-why="${i}">SHOW WHY</button>`}
            </div>
            <div class="ac-explain ${ok ? '' : 'hidden'}" data-exp="${i}">${c.explain}</div>
            <div class="ac-fb" data-fb="${i}"></div>
          </div>`;
      }).join('') + continueHtml;
      mount.querySelector('#acContinue')?.addEventListener('click', () => this.onContinue?.());
      mount.querySelectorAll('[data-chk]').forEach(btn => {
        const i = Number(btn.dataset.chk);
        const input = mount.querySelector(`[data-ans="${i}"]`);
        const run = () => {
          if (checkAnswer(art.checks[i], input.value)) {
            progress[`${art.id}:${i}`] = true;
            saveCheckProgress(progress);
            this.audio?.playClick(880, 0.1);
            const wasDone = art.checks.every((_, j) => progress[`${art.id}:${j}`]);
            if (wasDone) this.audio?.playClick(1175, 0.12);
            this.render();
          } else {
            this.audio?.playClick(180, 0.08);
            const fb = mount.querySelector(`[data-fb="${i}"]`);
            fb.textContent = input.value.trim() ? 'Not quite — re-read the example above, try the playground, or press SHOW WHY.' : 'Type an answer first.';
          }
        };
        btn.addEventListener('click', run);
        input.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
      });
      mount.querySelectorAll('[data-why]').forEach(btn => {
        btn.addEventListener('click', () => {
          mount.querySelector(`[data-exp="${btn.dataset.why}"]`).classList.remove('hidden');
          this.audio?.playClick(420, 0.06);
        });
      });
    };
    draw();
  }

  renderSandbox(kind, mount) {
    if (ACADEMY_SANDBOXES[kind]) {
      ACADEMY_SANDBOXES[kind](mount, () => this.renderSandbox(kind, mount), this.audio);
      return;
    }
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
    } else if (kind === 'stream') {
      const split = this.sb.streamSplit;
      const bytes = Array.from('MERIDIAN').map((ch, i) => ({
        idx: i,
        ch,
        even: i % 2 === 0,
        hex: hex2(ch.charCodeAt(0) ^ (i % 2 === 0 ? 0x5a : 0x3c))
      }));
      const renderChip = b => `<span class="cx-mini-bit ${b.even ? 'on' : 'amber'}" style="padding:0 6px;width:auto;">${b.hex}</span>`;
      mount.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span class="mono-dim">${split ? 'DECOMPOSED: 2 independent 1-byte streams (256 + 256)' : 'INTERLEAVED: alternating K0 / K1 (256 × 256 = 65,536)'}</span>
          <button class="btn-amber-sm" id="cxToggleSplit">${split ? 'RE-INTERLEAVE' : '⚡ SPLIT STREAMS'}</button>
        </div>
        ${
          split
            ? `<div style="display:flex;flex-direction:column;gap:6px;">
                 <div style="display:flex;align-items:center;gap:6px;"><span class="cx-xor-lbl">EVEN K0</span><div style="display:flex;gap:5px;flex-wrap:wrap;">${bytes.filter(b => b.even).map(renderChip).join('')}</div></div>
                 <div style="display:flex;align-items:center;gap:6px;"><span class="cx-xor-lbl">ODD  K1</span><div style="display:flex;gap:5px;flex-wrap:wrap;">${bytes.filter(b => !b.even).map(renderChip).join('')}</div></div>
               </div>`
            : `<div style="display:flex;gap:5px;flex-wrap:wrap;">${bytes.map(renderChip).join('')}</div>`
        }
      `;
      mount.querySelector('#cxToggleSplit').addEventListener('click', () => {
        this.sb.streamSplit = !this.sb.streamSplit;
        this.audio?.playClick(this.sb.streamSplit ? 680 : 380, 0.09);
        this.renderSandbox('stream', mount);
      });
    } else if (kind === 'bayes') {
      const p = this.sb.bayesP;
      const ones = this.sb.bayesOnes;
      const zeros = 24 - ones;
      const llr = ones * Math.log2(p / 0.5) + zeros * Math.log2((1 - p) / 0.5);
      mount.innerHTML = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <label class="cx-slider-row">
            <span>Model Pr(bit=1 | real): <strong style="color:var(--cyan)">${Math.round(p * 100)}%</strong></span>
            <input type="range" min="55" max="99" value="${Math.round(p * 100)}" id="cxBayesP" />
          </label>
          <label class="cx-slider-row">
            <span>Observed 1s in 24 pairs: <strong style="color:var(--amber)">${ones} / 24</strong></span>
            <input type="range" min="0" max="24" value="${ones}" id="cxBayesOnes" />
          </label>
        </div>
        <div class="eq-box" style="margin-top:8px;">
          LLR = <strong style="color:${llr > 0 ? 'var(--emerald)' : 'var(--crimson)'}">${llr >= 0 ? '+' : ''}${llr.toFixed(2)} bits</strong>
          &nbsp;→&nbsp; VERDICT: <strong>${llr > 0 ? 'REAL CIPHER SIGNAL' : 'RANDOM DECOY NOISE'}</strong>
        </div>
      `;
      mount.querySelector('#cxBayesP').addEventListener('input', e => {
        this.sb.bayesP = Number(e.target.value) / 100;
        this.renderSandbox('bayes', mount);
      });
      mount.querySelector('#cxBayesOnes').addEventListener('input', e => {
        this.sb.bayesOnes = Number(e.target.value);
        this.renderSandbox('bayes', mount);
      });
    } else if (kind === 'walsh') {
      // Live 8-point FWHT XOR-convolution playground!
      const H = this.sb.walshH;
      const T = this.sb.walshT;
      const fH = fwht(H);
      const fT = fwht(T);
      const prod = fH.map((v, i) => v * fT[i]);
      const S = fwht(prod).map(v => v / 8);
      const peak = S.indexOf(Math.max(...S));

      mount.innerHTML = `
        <div class="mono-dim" style="margin-bottom:6px;">Click any bucket of H[0..7] to shift the hidden key peak — FWHT computes all 8 XOR-convolution scores at once:</div>
        <div class="bit-row">
          ${H.map((val, idx) => `<button class="bit-switch ${val >= 4 ? 'amber' : val > 0 ? 'on' : ''}" data-wh="${idx}">
            <span class="bit-val">${val}</span><span class="bit-wt">H[${idx}]</span>
          </button>`).join('')}
        </div>
        <div class="cx-readout-grid">
          <div class="cx-stat"><span>FWHT(H) [0..3]</span><strong>${fH.slice(0, 4).join(', ')}</strong></div>
          <div class="cx-stat"><span>SCORES S[0..3]</span><strong>${S.slice(0, 4).map(v => v.toFixed(0)).join(', ')}</strong></div>
          <div class="cx-stat"><span>SCORES S[4..7]</span><strong>${S.slice(4, 8).map(v => v.toFixed(0)).join(', ')}</strong></div>
          <div class="cx-stat"><span>RECOVERED PEAK k</span><strong style="color:var(--emerald)">k = ${peak} (S=${S[peak].toFixed(0)})</strong></div>
        </div>
      `;
      mount.querySelectorAll('[data-wh]').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.wh);
          this.sb.walshH = [1, 0, 1, 0, 1, 0, 0, 1];
          this.sb.walshH[i] = 6;
          this.audio?.playClick(440 + i * 50, 0.08);
          this.renderSandbox('walsh', mount);
        });
      });
    } else if (kind === 'linear') {
      const a = this.sb.linA, b = this.sb.linB;
      let matches = 0;
      for (let x = 0; x < 16; x++) if (parity4(a & x) === parity4(b & LINEAR_SBOX[x])) matches++;
      const bias = matches - 8;
      mount.innerHTML = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <label class="cx-slider-row">
            <span>Input Mask α = <strong style="color:var(--cyan)">0x${a.toString(16).toUpperCase()}</strong></span>
            <input type="range" min="1" max="15" value="${a}" id="cxLinA" />
          </label>
          <label class="cx-slider-row">
            <span>Output Mask β = <strong style="color:var(--amber)">0x${b.toString(16).toUpperCase()}</strong></span>
            <input type="range" min="1" max="15" value="${b}" id="cxLinB" />
          </label>
        </div>
        <div class="eq-box" style="margin-top:8px;">
          LAT[0x${a.toString(16).toUpperCase()}][0x${b.toString(16).toUpperCase()}] =
          <strong style="color:${Math.abs(bias) >= 6 ? 'var(--emerald)' : 'var(--cyan)'}">${bias >= 0 ? '+' : ''}${bias} / 16</strong>
          (${matches}/16 agree · ${Math.round((matches / 16) * 100)}%)
        </div>
      `;
      mount.querySelector('#cxLinA').addEventListener('input', e => { this.sb.linA = Number(e.target.value); this.renderSandbox('linear', mount); });
      mount.querySelector('#cxLinB').addEventListener('input', e => { this.sb.linB = Number(e.target.value); this.renderSandbox('linear', mount); });
    } else if (kind === 'cpa') {
      const v = this.sb.cpaByte;
      const hw = hammingWeight(v);
      const power = (12 + hw * 2.4).toFixed(1);
      mount.innerHTML = `
        <div class="bit-row">
          ${[7, 6, 5, 4, 3, 2, 1, 0].map(bit => {
            const on = ((v >>> bit) & 1) === 1;
            return `<button class="bit-switch ${on ? 'amber' : ''}" data-cpab="${bit}">
              <span class="bit-val">${on ? '1' : '0'}</span><span class="bit-wt">b${bit}</span>
            </button>`;
          }).join('')}
        </div>
        <div class="eq-box" style="margin-top:8px;">
          BYTE ${hex2(v)} → HAMMING WEIGHT = <strong style="color:var(--amber)">${hw} / 8 bits</strong> → SIMULATED POWER = <strong style="color:var(--emerald)">${power} mW</strong>
        </div>
      `;
      mount.querySelectorAll('[data-cpab]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.sb.cpaByte ^= 1 << Number(btn.dataset.cpab);
          this.audio?.playClick(340 + hammingWeight(this.sb.cpaByte) * 65, 0.08);
          this.renderSandbox('cpa', mount);
        });
      });
    } else if (kind === 'lattice') {
      const b1 = this.sb.latB1, b2 = this.sb.latB2;
      const ang = latticeAngleDeg(b1, b2).toFixed(1);
      const norm1 = Math.hypot(b1[0], b1[1]).toFixed(1);
      mount.innerHTML = `
        <div class="cx-readout-grid">
          <div class="cx-stat"><span>VECTOR b₁</span><strong>(${b1[0]}, ${b1[1]})</strong></div>
          <div class="cx-stat"><span>VECTOR b₂</span><strong style="color:var(--amber)">(${b2[0]}, ${b2[1]})</strong></div>
          <div class="cx-stat"><span>ANGLE</span><strong style="color:var(--emerald)">${ang}°</strong></div>
          <div class="cx-stat"><span>SHORTEST ‖b₁‖</span><strong>${norm1}</strong></div>
        </div>
        <div style="display:flex;gap:8px;margin-top:8px;">
          <button class="btn-amber-sm" id="cxLatStep">STEP LLL / GAUSS REDUCE</button>
          <button class="btn-ghost-sm" id="cxLatReset">RESET (89,55),(144,89)</button>
        </div>
      `;
      mount.querySelector('#cxLatStep').addEventListener('click', () => {
        const res = gaussReduceStep(this.sb.latB1, this.sb.latB2);
        this.sb.latB1 = res.b1; this.sb.latB2 = res.b2;
        this.audio?.playClick(res.reduced ? 880 : 520, 0.1);
        this.renderSandbox('lattice', mount);
      });
      mount.querySelector('#cxLatReset').addEventListener('click', () => {
        this.sb.latB1 = [89, 55]; this.sb.latB2 = [144, 89];
        this.audio?.playClick(280, 0.08);
        this.renderSandbox('lattice', mount);
      });
    } else if (kind === 'bsgs') {
      const x = this.sb.bsgsX;
      const val = modPow(5, x, 97);
      const i = Math.floor(x / 10), j = x % 10;
      mount.innerHTML = `
        <label class="cx-slider-row">
          <span>Secret Exponent x = <strong style="color:var(--amber)">${x}</strong> (written as ${i}×10 + ${j})</span>
          <input type="range" min="1" max="95" value="${x}" id="cxBsgsX" />
        </label>
        <div class="eq-box" style="margin-top:8px;">
          5^${x} mod 97 = <strong style="color:var(--cyan)">${val}</strong> &nbsp;|&nbsp;
          Baby step j=${j} (5^${j} = ${modPow(5, j, 97)}) collides with Giant step i=${i}!
        </div>
      `;
      mount.querySelector('#cxBsgsX').addEventListener('input', e => { this.sb.bsgsX = Number(e.target.value); this.renderSandbox('bsgs', mount); });
    } else if (kind === 'bellcore') {
      const g = gcd(this.sb.gcdA, this.sb.gcdB);
      mount.innerHTML = `
        <div class="cx-readout-grid">
          <div class="cx-stat"><span>MODULUS N</span><strong>12,702,047</strong></div>
          <div class="cx-stat"><span>|s − s'|</span><strong style="color:var(--amber)">${this.sb.gcdA.toLocaleString()}</strong></div>
          <div class="cx-stat"><span>gcd(|s−s'|, N)</span><strong style="color:var(--emerald)">p = ${g}</strong></div>
          <div class="cx-stat"><span>OTHER PRIME q</span><strong style="color:var(--cyan)">q = ${12702047 / g}</strong></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
          <span class="mono-dim">Change glitch delta multiple — Euclid's GCD always extracts p = 3557!</span>
          <button class="btn-amber-sm" id="cxNewGlitch">INJECT RANDOM GLITCH</button>
        </div>
      `;
      mount.querySelector('#cxNewGlitch').addEventListener('click', () => {
        const mult = 1 + Math.floor(Math.random() * 2500);
        this.sb.gcdA = 3557 * (mult % 3571 === 0 ? mult + 1 : mult);
        this.audio?.playClick(700, 0.1);
        this.renderSandbox('bellcore', mount);
      });
    } else if (kind === 'audit') {
      const n = this.sb.auditN;
      let clean = 0;
      for (let i = 0; i < n; i++) {
        const x = (i * 4099 + 17) & 0xffff, y = (i * 7919 + 53) & 0xffff;
        const [a1, a2] = speck32Round(x, y, 0x1918);
        const [ax] = speck32Round(a1, a2, 0x2b18);
        const [b1, b2] = speck32Round(x ^ 0x0040, y, 0x1918);
        const [bx] = speck32Round(b1, b2, 0x2b18);
        if ((ax ^ bx) === 0x8100) clean++;
      }
      mount.innerHTML = `
        <label class="cx-slider-row">
          <span>Empirical Sample Size N = <strong style="color:var(--cyan)">${n} live Speck32/64 pairs</strong></span>
          <input type="range" min="16" max="512" step="16" value="${n}" id="cxAuditN" />
        </label>
        <div class="eq-box" style="margin-top:8px;">
          RIVAL CLAIM: <strong style="color:var(--crimson)">100.0%</strong> &nbsp;vs&nbsp;
          MEASURED REALITY: <strong style="color:var(--emerald)">${((clean / n) * 100).toFixed(1)}% (${clean}/${n})</strong>
        </div>
      `;
      mount.querySelector('#cxAuditN').addEventListener('input', e => { this.sb.auditN = Number(e.target.value); this.renderSandbox('audit', mount); });
    }
  }

  renderConstellationGraph(pane) {
    const pos = {
      // ACADEMY band (zero-prerequisite primers)
      whatis: [52, 30], numbers: [52, 80], ascii: [52, 130], python: [52, 180], complexity: [52, 230],
      probability: [52, 280], differences: [52, 330], stats: [52, 380], vectors: [52, 430],
      modn: [150, 30], primes: [150, 75], gcd: [150, 120], modinv: [150, 165], modpow: [150, 210],
      crt: [150, 255], roots: [150, 300], pubkey: [150, 345], curves: [150, 390], signatures: [150, 432],
      hashes: [246, 432],
      groups: [246, 82], walshprimer: [246, 30], hypothesis: [246, 130], matrices: [246, 302], contfrac: [246, 368],
      beyond: [970, 220],
      bits: [274, 205],
      xor: [352, 118],
      mod: [352, 290],
      stream: [434, 44],
      modes: [434, 106],
      rotate: [434, 168],
      carries: [434, 232],
      bsgs: [434, 296],
      rsa: [434, 360],
      mitm: [532, 68],
      speck: [532, 136],
      timing: [532, 206],
      pohlig: [532, 276],
      hastad: [532, 346],
      wiener: [532, 412],
      linear: [636, 44],
      integral: [636, 106],
      bayes: [636, 168],
      ecdsa: [636, 236],
      ecc: [636, 304],
      bellcore: [636, 370],
      sattrail: [748, 70],
      walsh: [748, 138],
      audit: [748, 206],
      cpa: [748, 274],
      lattice: [748, 344],
      bleich: [748, 412],
      lean: [864, 110],
      multiround: [864, 194],
      hnp: [864, 278],
      lwe: [864, 358]
    };
    const shortLabels = {
      bits: 'Bits & Hex',
      xor: 'XOR Mask',
      mod: 'Mod Clock',
      stream: 'Stream Split',
      modes: 'ECB / CBC',
      rotate: 'Rotations',
      carries: 'Carries/MSB',
      speck: 'Speck32/64',
      linear: 'Matsui LAT',
      integral: 'Integral 0',
      bayes: 'Bayes LLR',
      timing: 'Timing MAC',
      cpa: 'CHES CPA',
      walsh: 'Walsh FWHT',
      lattice: 'Lattice LLL',
      lwe: 'PQC LWE',
      hnp: 'HNP 6D LLL',
      bsgs: 'BSGS DLog',
      pohlig: 'Pohlig CRT',
      rsa: 'Fermat RSA',
      hastad: 'Hastad e=3',
      ecdsa: 'ECDSA Reuse',
      ecc: 'Invalid ECC',
      bellcore: 'CRT Fault',
      sattrail: 'SAT Trail',
      audit: 'Paper Audit',
      lean: 'Lean 4 QED',
      multiround: '14R Frontier',
      whatis: 'Start Here', numbers: 'Bin & Hex', ascii: 'ASCII', python: 'Python', complexity: 'Brute Force',
      probability: 'Probability', differences: 'Differences', stats: 'Correlation', vectors: 'Vectors', modn: 'mod n', primes: 'Primes',
      gcd: 'GCD', modinv: 'Inverses', modpow: 'Powers mod p', crt: 'CRT', roots: 'Roots', pubkey: 'RSA & DH',
      curves: 'Curves', signatures: 'Signatures', hashes: 'Hash & MAC', beyond: 'Real Research',
      groups: 'Groups', walshprimer: 'Walsh 101', hypothesis: 'z-Scores', matrices: 'Matrices', contfrac: 'Cont. Frac.',
      mitm: 'Meet-in-Mid', wiener: 'Wiener RSA', bleich: 'PKCS#1 Oracle'
    };
    const edges = [
      ['bits', 'xor'], ['bits', 'mod'], ['xor', 'stream'], ['xor', 'modes'], ['xor', 'rotate'],
      ['mod', 'carries'], ['mod', 'bsgs'], ['mod', 'rsa'], ['bsgs', 'pohlig'], ['bsgs', 'ecdsa'],
      ['pohlig', 'ecc'], ['ecdsa', 'ecc'], ['rsa', 'hastad'], ['rsa', 'bellcore'],
      ['modes', 'timing'], ['timing', 'cpa'], ['ecdsa', 'lattice'], ['lattice', 'lwe'], ['lattice', 'hnp'],
      ['ecdsa', 'hnp'], ['rotate', 'speck'], ['carries', 'speck'], ['modes', 'speck'],
      ['speck', 'linear'], ['speck', 'integral'], ['speck', 'bayes'], ['linear', 'walsh'],
      ['integral', 'sattrail'], ['sattrail', 'walsh'], ['bayes', 'walsh'], ['bayes', 'cpa'],
      ['cpa', 'bellcore'], ['bayes', 'audit'], ['walsh', 'lean'], ['audit', 'lean'],
      ['walsh', 'multiround'], ['lean', 'multiround'], ['lwe', 'multiround'],
      // Academy → campaign bridges
      ['whatis', 'numbers'], ['whatis', 'complexity'], ['numbers', 'ascii'], ['numbers', 'bits'], ['ascii', 'xor'],
      ['ascii', 'python'], ['python', 'stream'], ['complexity', 'stream'], ['complexity', 'bsgs'],
      ['probability', 'stats'], ['probability', 'differences'], ['differences', 'carries'], ['differences', 'speck'], ['differences', 'sattrail'], ['xor', 'differences'], ['probability', 'bayes'], ['probability', 'linear'],
      ['stats', 'cpa'], ['stats', 'timing'], ['stats', 'audit'], ['vectors', 'lattice'], ['vectors', 'lwe'],
      ['numbers', 'modn'], ['modn', 'mod'], ['modn', 'primes'], ['primes', 'gcd'], ['gcd', 'modinv'], ['modn', 'modpow'],
      ['modinv', 'modpow'], ['modpow', 'bsgs'], ['modpow', 'pubkey'], ['primes', 'pubkey'], ['modn', 'crt'],
      ['crt', 'pohlig'], ['crt', 'hastad'], ['crt', 'bellcore'], ['gcd', 'bellcore'], ['roots', 'rsa'], ['roots', 'hastad'],
      ['pubkey', 'rsa'], ['pubkey', 'hastad'], ['modinv', 'curves'], ['curves', 'signatures'], ['curves', 'ecc'],
      ['modinv', 'signatures'], ['signatures', 'ecdsa'], ['signatures', 'hnp'],
      ['hashes', 'modes'], ['hashes', 'timing'], ['signatures', 'hashes'],
      ['modpow', 'groups'], ['crt', 'groups'], ['groups', 'pohlig'], ['groups', 'ecc'],
      ['vectors', 'matrices'], ['modinv', 'matrices'], ['matrices', 'lwe'], ['matrices', 'lattice'],
      ['xor', 'walshprimer'], ['walshprimer', 'walsh'], ['walshprimer', 'linear'],
      ['stats', 'hypothesis'], ['hypothesis', 'audit'], ['hypothesis', 'bayes'],
      ['gcd', 'contfrac'], ['contfrac', 'wiener'], ['rsa', 'wiener'],
      ['modes', 'mitm'], ['complexity', 'mitm'], ['mitm', 'linear'],
      ['hastad', 'bleich'], ['hashes', 'bleich'], ['bleich', 'beyond'],
      ['multiround', 'beyond'], ['lean', 'beyond'], ['hnp', 'beyond'], ['lwe', 'beyond']
    ];

    const linesSvg = edges.map(([a, b]) => {
      const [x1, y1] = pos[a], [x2, y2] = pos[b];
      const lit = this.isConceptMastered(a) && this.isConceptMastered(b);
      return `<line class="cx-graph-edge ${lit ? 'is-lit' : ''}" data-edge-a="${a}" data-edge-b="${b}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${lit ? '#10B981' : 'rgba(0,240,255,0.28)'}" stroke-width="${lit ? 2.2 : 1.3}" />`;
    }).join('');

    const nodesSvg = CODEX_ORDER.map(id => {
      const [x, y] = pos[id];
      const art = CODEX_ARTICLES[id];
      const mastered = this.isConceptMastered(id);
      const col = mastered ? '#10B981' : art.tier === 'ACADEMY' ? '#A78BFA' : art.tier === 'FRONTIER' ? '#FFB020' : '#00F0FF';
      const label = shortLabels[id] || art.title;
      const small = art.tier === 'ACADEMY';
      const r = small ? 12 : 18;
      return `
        <g class="cx-graph-node" data-gnode="${id}" tabindex="0" role="button" aria-label="${art.title}: ${art.summary}" style="cursor:pointer;">
          <circle class="cx-node-halo" cx="${x}" cy="${y}" r="${r + 7}" fill="none" stroke="${col}" stroke-width="1.6" stroke-dasharray="4 3" opacity="0" />
          <circle class="cx-node-ring" cx="${x}" cy="${y}" r="${r}" fill="rgba(7,15,28,0.92)" stroke="${col}" stroke-width="2.2"/>
          <circle class="cx-node-core" cx="${x}" cy="${y}" r="${small ? 3.5 : 5}" fill="${col}"/>
          <text x="${x}" y="${y + (small ? 23 : 32)}" text-anchor="middle" fill="${col}" font-size="${small ? 10 : 11}" font-family="monospace" font-weight="700">${label}</text>
        </g>
      `;
    }).join('');

    const prereqMap = Object.fromEntries(CODEX_ORDER.map(id => [id, []]));
    const nextMap = Object.fromEntries(CODEX_ORDER.map(id => [id, []]));
    edges.forEach(([a, b]) => {
      if (prereqMap[b]) prereqMap[b].push(a);
      if (nextMap[a]) nextMap[a].push(b);
    });

    const initialFocusId = (this.hoveredId && CODEX_ARTICLES[this.hoveredId]) ? this.hoveredId : this.activeId;

    pane.innerHTML = `
      <div class="cx-art-meta">
        <span class="source-chip" style="margin:0">NULLSPACE KNOWLEDGE CONSTELLATION</span>
        <span class="mono-dim">HOVER ANY STAR TO LEARN QUICKLY · CLICK TO OPEN PLAYGROUND</span>
      </div>
      <h2 class="cx-art-title">From Light Switches to 14-Round Walsh Cryptanalysis</h2>
      <p class="cx-art-summary">Hover a node to inspect its core math, prerequisites, and campaign ops (${this.depth === 'intuition' ? 'INTUITION' : 'RIGOUR'} mode). Violet = Academy primers (start here, no maths needed). Cyan = campaign concepts. Amber = research frontier. Emerald = mastered.</p>
      <div class="cx-sandbox-card cx-constellation-stage" id="cxConstellationStage">
        <svg id="cxConstellationSvg" viewBox="0 0 1020 462" width="100%" class="cx-constellation-svg">
          ${linesSvg}
          ${nodesSvg}
        </svg>
        <div id="cxHoverCard" class="cx-hover-card hidden" role="tooltip" aria-live="polite"></div>
      </div>
      <div id="cxConstellationBar" class="cx-constellation-bar"></div>
    `;

    const stage = pane.querySelector('#cxConstellationStage');
    const hoverCard = pane.querySelector('#cxHoverCard');
    const bar = pane.querySelector('#cxConstellationBar');
    const nodeEls = new Map();
    pane.querySelectorAll('[data-gnode]').forEach(g => nodeEls.set(g.dataset.gnode, g));
    const edgeEls = [...pane.querySelectorAll('.cx-graph-edge')];

    const openArticle = id => {
      if (!CODEX_ARTICLES[id]) return;
      this.activeId = id;
      this.hoveredId = id;
      this.viewMode = 'article';
      this.audio?.playClick(580, 0.08);
      this.render();
    };

    const renderBar = id => {
      const art = CODEX_ARTICLES[id] || CODEX_ARTICLES[this.activeId];
      const mastered = this.isConceptMastered(art.id);
      const tierCls = tierClassFor(art.tier, mastered);
      const opLabel = CONCEPT_OPS[art.id] || 'Codex Concept';
      const prereqs = prereqMap[art.id] || [];
      const unlocks = nextMap[art.id] || [];
      const excerpt = firstParagraphHtml(this.depth === 'intuition' ? art.intuition : art.rigour);

      const makeChips = (ids, dirCls) => ids.length
        ? ids.map(cid => `<button class="cx-mini-chip ${dirCls}" data-bar-jump="${cid}">${shortLabels[cid] || CODEX_ARTICLES[cid].title}</button>`).join('')
        : `<span class="mono-dim">Root concept</span>`;

      bar.innerHTML = `
        <div class="cx-bar-top">
          <div class="cx-bar-badges">
            <span class="cx-tier ${tierCls}">${mastered ? 'MASTERED ✓' : art.tier}</span>
            <span class="cx-op-pill">${opLabel}</span>
            <span class="cx-bar-src">${art.source}</span>
          </div>
          <button class="cx-bar-open" data-bar-open="${art.id}">OPEN FULL ARTICLE &amp; PLAYGROUND →</button>
        </div>
        <div class="cx-bar-title-row">
          <strong>${art.title}</strong>
          <span class="cx-bar-summary">${art.summary}</span>
        </div>
        <div class="cx-bar-excerpt">${excerpt}</div>
        <div class="cx-bar-links">
          <div class="cx-bar-link-group">
            <span class="cx-bar-lbl">← BUILDS ON:</span>
            ${makeChips(prereqs, 'is-pre')}
          </div>
          <div class="cx-bar-link-group">
            <span class="cx-bar-lbl">LEADS TO →:</span>
            ${unlocks.length ? makeChips(unlocks, 'is-next') : '<span class="mono-dim">Research frontier</span>'}
          </div>
        </div>
      `;

      bar.querySelector('[data-bar-open]')?.addEventListener('click', () => openArticle(art.id));
      bar.querySelectorAll('[data-bar-jump]').forEach(btn => {
        const targetId = btn.dataset.barJump;
        btn.addEventListener('mouseenter', () => previewNode(targetId, true));
        btn.addEventListener('mouseleave', () => clearHover());
        btn.addEventListener('click', () => openArticle(targetId));
      });
    };

    const renderHoverCard = (id, nodeEl) => {
      const art = CODEX_ARTICLES[id];
      if (!art || !nodeEl) return;
      const mastered = this.isConceptMastered(id);
      const tierCls = tierClassFor(art.tier, mastered);
      const opLabel = CONCEPT_OPS[id] || 'Codex Concept';
      const prereqs = (prereqMap[id] || []).map(c => shortLabels[c] || c);
      const unlocks = (nextMap[id] || []).map(c => shortLabels[c] || c);
      const excerpt = firstParagraphHtml(this.depth === 'intuition' ? art.intuition : art.rigour);

      hoverCard.innerHTML = `
        <div class="cx-hc-head">
          <span class="cx-tier ${tierCls}">${mastered ? 'MASTERED ✓' : art.tier}</span>
          <span class="cx-op-pill">${opLabel}</span>
        </div>
        <div class="cx-hc-title">${art.title}</div>
        <div class="cx-hc-summary">${art.summary}</div>
        <div class="cx-hc-body">${excerpt}</div>
        <div class="cx-hc-paths">
          ${prereqs.length ? `<div><span class="cx-hc-pre">← BUILDS ON:</span> ${prereqs.join(' · ')}</div>` : ''}
          ${unlocks.length ? `<div><span class="cx-hc-next">LEADS TO →:</span> ${unlocks.join(' · ')}</div>` : ''}
        </div>
        <div class="cx-hc-foot">CLICK NODE FOR FULL ARTICLE &amp; LIVE PLAYGROUND ↗</div>
      `;

      hoverCard.classList.remove('hidden');

      // Smart anchor right beside the star ring without ever clipping or covering the star
      const stageRect = stage.getBoundingClientRect();
      const ringEl = nodeEl.querySelector('.cx-node-ring') || nodeEl;
      const ringRect = ringEl.getBoundingClientRect();
      const cardW = hoverCard.offsetWidth || 280;
      const cardH = hoverCard.offsetHeight || 190;
      const starLeft = ringRect.left - stageRect.left;
      const starRight = ringRect.right - stageRect.left;
      const starCx = (starLeft + starRight) / 2;
      const starCy = ringRect.top - stageRect.top + ringRect.height / 2;
      const pad = 10;
      const gap = 16;

      const fitsRight = starRight + gap + cardW <= stageRect.width - pad;
      const fitsLeft = starLeft - gap - cardW >= pad;
      const placeRight = fitsRight || (!fitsLeft && starCx < stageRect.width * 0.5);
      let left = placeRight ? starRight + gap : starLeft - gap - cardW;
      left = Math.max(pad, Math.min(stageRect.width - cardW - pad, left));

      let top = starCy - cardH * 0.45;
      top = Math.max(pad, Math.min(stageRect.height - cardH - pad, top));

      hoverCard.style.left = `${Math.round(left)}px`;
      hoverCard.style.top = `${Math.round(top)}px`;
    };

    const previewNode = (id, showFloating = true) => {
      if (!CODEX_ARTICLES[id]) return;
      this.hoveredId = id;
      const preSet = new Set(prereqMap[id] || []);
      const nextSet = new Set(nextMap[id] || []);

      nodeEls.forEach((el, nid) => {
        el.classList.toggle('is-hovered', nid === id);
        el.classList.toggle('is-prereq', preSet.has(nid));
        el.classList.toggle('is-next', nextSet.has(nid));
        el.classList.toggle('is-dim', nid !== id && !preSet.has(nid) && !nextSet.has(nid));
      });

      edgeEls.forEach(line => {
        const a = line.dataset.edgeA;
        const b = line.dataset.edgeB;
        const isIn = b === id;
        const isOut = a === id;
        line.classList.toggle('is-in', isIn);
        line.classList.toggle('is-out', isOut);
        line.classList.toggle('is-dim', !isIn && !isOut);
      });

      renderBar(id);
      if (showFloating) {
        renderHoverCard(id, nodeEls.get(id));
      } else {
        hoverCard.classList.add('hidden');
      }
    };

    const clearHover = () => {
      nodeEls.forEach(el => el.classList.remove('is-hovered', 'is-prereq', 'is-next', 'is-dim'));
      edgeEls.forEach(line => line.classList.remove('is-in', 'is-out', 'is-dim'));
      hoverCard.classList.add('hidden');
    };

    this._previewGraphNode = previewNode;
    this._clearGraphHover = clearHover;

    renderBar(initialFocusId);

    nodeEls.forEach((g, id) => {
      g.addEventListener('mouseenter', () => previewNode(id, true));
      g.addEventListener('mouseleave', () => clearHover());
      g.addEventListener('focus', () => previewNode(id, true));
      g.addEventListener('blur', () => clearHover());
      g.addEventListener('click', () => openArticle(id));
      g.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openArticle(id);
        }
      });
    });
  }
}
