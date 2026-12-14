# NULLSPACE — Development Backlog & Implementation Tracker

Single source of truth for implemented features, curriculum taxonomy progress, and prioritized next work.

---

## Implemented & Verified (`DONE`)

- [x] **Zero-Bloat Static ESM Architecture** — Vendored `three.module.min.js` + `three.core.min.js`, native `<script type="importmap">`, `Makefile`, `vercel.json`, zero `node_modules` / Vite / bundlers (`~1.2 MB` uncompressed `web/`, `~300 KB` gzipped).
- [x] **4D Curriculum Taxonomy & Prerequisite Ontology (`TAXONOMY.md`, `web/js/ontology.js`)** — 5 Academic Pillars (`FOUNDATIONS`, `SYMMETRIC`, `PUBLIC_KEY`, `LATTICE_PQC`, `HARDWARE_RESEARCH`), 5 Mastery Tiers (`T0 INITIATE` → `T4 ARCHITECT`), directed prerequisite graph, Guided Curriculum **Recommended Next Operation**, and **3-Star Mastery** (`★` Breached · `★★` Coded in Python 3 · `★★★` Pareto Optimal).
- [x] **Desktop RIG / Cinema `[F]` / Mobile POCKET Responsive UI** — Dynamic layout morph with zero horizontal overflow at `1280×800` and `390px` smartphone frame.
- [x] **Dual-Mode Exploit Workbench** — Animated SVG fiber-optic `PATCHBAY` ↔ sandboxed real `PYTHON 3` runner (`< 5 ms` startup, exact op/query/line telemetry, `pow(a, -b, m)`, `mod_inv`, `gcd`, `isqrt`, dict/list comprehensions & iteration).
- [x] **Zachtronics 3-Axis Pareto Histograms & Live Oscilloscope** — Real-time carrier/leak waveform canvas + `QUERIES / OPS / FOOTPRINT` histograms.
- [x] **Procedural 4-Bus Web Audio Engine + `MIX` Popover** — Entropy-reactive D-Phrygian/D-min9 dark synth with independent `DRONE / ARP / RAIN / SFX` bus sliders and breach chord resolution (0 KB audio assets).
- [x] **Non-Intrusive First-Play Interactive Guide** — 3-step onboarding spotlight on OP-01, auto-dismissed on completion or `GOT IT`.
- [x] **Interactive In-World Codex Wiki (`ARCHIVE // CODEX`)** — 28 hyperlinked articles with `INTUITION | RIGOUR` toggle, live playable math sandboxes, and interactive 28-star SVG **Knowledge Constellation Graph**.
- [x] **Educational & Replayability Engine** — Progressive **3-Tier Field Hints** (`0/3 → 3/3`), Python 3 **`CHALLENGE` Mode** (blank-out `# TODO` scaffold vs `SOLUTION`), **Non-Blocking Breach Celebration Toast** with 1-click Next Op, **3D Camera Controls** (`⏸/▶` auto-orbit + `⟲` reset), high-DPI adaptive 3D plaques, tactile 3D raycasting across 11 operations, and **60s Mathemagics & Crypto Speed-Drill (`⚡ 60s DRILL`, `web/js/drill.js`)** with streak combos (`×4`) and local high score.
- [x] **Cipher Forge (`⚡ CIPHER FORGE`, `web/js/forge.js`)** — Zero-backend shareable custom challenge creator encoding custom XOR, Speck32/64 1R, and ECDSA Nonce-Reuse vaults directly into `#forge=...` URLs playable in the full 3D Cyberdeck.
- [x] **Taxonomy-Driven Operations Hub (`◈ OPS MAP`) + Portable Save Codes** — Pillar & Tier filter pills, Recommended Next Op banner, Prerequisite tags, 3-Star Mastery badges, Operative Clearance Ranks (`CLR-0` → `CLR-Ω`), post-breach Decrypted Intel Drops, v4 base64 Save Code Export/Import (preserving solved + mastery), and **Daily Seeded Zero-Day Bounty** with shareable Breach Receipt.
- [x] **26 Verified Campaign Operations Covering All 5 Academic Pillars + 25 Bespoke 3D Holograms**:
  - `OP-01` **Ghost Broadcast** *(T0 · Foundations / Book 0)* — Bits, hex nibbles, single-byte XOR cancellation *(Clickable 3D Bit-Prism Vault)*.
  - `OP-02` **Hex Drift** *(T0 · Foundations / Book 0)* — 2-byte repeating XOR stream splitting *(Unwinding 3D Twin-Helix)*.
  - `OP-03` **Clockwork Carry** *(T1 · Foundations / Book I)* — `mod 256` clock addition & Lipmaa–Moriai MSB free differential *(3D Modular Clock + Carry Sparks)*.
  - `OP-14` **ECB Ghost** *(T1 · Symmetric)* — Deterministic ECB block duplicate leakage revealing hidden `7` silhouette *(4×4 3D Holographic Block Grid)*.
  - `OP-04` **Glass Round** *(T1 · Symmetric / Book I)* — Real 1-round Speck32/64 key recovery *(4-Stage Hexagonal ARX Core + 14-Shard Crystal Shatter)*.
  - `OP-15` **CBC Oracle** *(T2 · Symmetric — Vaudenay 2002)* — Real 4-round Speck32/64 CBC PKCS#7 padding oracle decrypting `"KEY"` without the key *(3D Cascading CBC Block Chain)*.
  - `OP-05` **Noisy Trail** *(T2 · Symmetric / Paper 1)* — Real 2-round Speck32/64 differential key recovery *(32-Tower 3D Likelihood Skyline)*.
  - `OP-08` **Linear Echo** *(T2 · Symmetric — Matsui 1993)* — Matsui Linear Cryptanalysis & 16×16 LAT *(16×16 3D LAT Resonance Matrix)*.
  - `OP-11` **Orbit Collision** *(T2 · Public-Key — Shanks 1971)* — Baby-Step Giant-Step Discrete Log (`5^61 ≡ 68 mod 97`) *(3D Modular Orbital Interferometer)*.
  - `OP-16` **Close Primes** *(T2 · Public-Key — Boneh 1999)* — Fermat difference-of-squares factorization on close RSA primes (`31,643 × 31,667`) *(3D Twin-Branch Prime Cleaver)*.
  - `OP-17` **Nonce Reuse** *(T2 · Public-Key — PS3 / BTC 2010)* — ECDSA repeated-nonce catastrophe extracting `k = 7,950` and master key `d = 4,219` *(3D Dual-Signature Intersection Chamber)*.
  - `OP-18` **Integral Zero** *(T3 · Symmetric — Knudsen–Wagner / Todo)* — 16-input ALL-set zero-sum distinguisher exposing balanced foundry chips *(4-Chip 3D Cancellation Chamber)*.
  - `OP-06` **Bayes Mirror** *(T3 · Symmetric / Paper 1)* — Real 4-round Speck32/64 half-transparent Bayes LLR distinguisher *(16-Satellite Polarizing Signal Sphere)*.
  - `OP-09` **Power Pulse** *(T3 · HW/Lab — CHES CPA)* — Correlation Power Analysis (`r = 0.989`) *(3D Power-Trace Waterfall + 64-Key Sonar)*.
  - `OP-12` **Fault Line** *(T3 · HW/Lab — Bellcore 1997)* — CRT-RSA single-glitch prime cleavage (`p = gcd(|s - s'|, N)`) *(3D Twin-Branch Fault Cleaver)*.
  - `OP-10` **Sheared Lattice** *(T3 · Lattice/PQC — LLL 1982)* — Lagrange–Gauss / 2D-LLL basis reduction (`0.008° → 90.0°`) *(3D Sheared Holographic Crystal Lattice)*.
  - `OP-07` **Black Vault // 79500** *(T4 · Symmetric / Paper 2)* — Exact 256-key FWHT XOR-convolution (`0xB3` + twin-key ridge `0x33`) *(16×16 3D Spectral Terrain)*.
  - `OP-13` **Paper Audit // Flaw** *(T4 · HW/Lab / Book II)* — Empirical falsification of a flawed 2-round Speck32/64 claim (`100%` vs `51.4%` carry cascade) *(3D Claimed-vs-Measured Discrepancy Chamber)*.
  - `OP-19` **Smooth Orbit** *(T3 · Public-Key — Pohlig–Hellman 1978)* — Smooth group order `p - 1 = 210 = 2·3·5·7` subgroup projection + CRT recovery (`x = 173`) *(4 Concentric Rotating 3D Planetary Gears)*.
  - `OP-20` **Hastad Broadcast** *(T3 · Public-Key — Håstad 1988)* — Three `e = 3` RSA moduli recombined via CRT + exact integer cube root (`M = 1,337`) without factoring *(3D Triple-Prism CRT Convergence Chamber)*.
  - `OP-21` **Timing Leak** *(T2 · HW/Lab — Kocher 1996)* — Remote microsecond early-exit MAC timing oracle stealing `"A7F3"` through `±2.4 µs` jitter *(16-Column Live 3D Chronometer Histogram)*.
  - `OP-22` **Noisy LWE** *(T4 · Lattice/PQC — Regev 2005 / NIST ML-KEM)* — Post-quantum Learning With Errors `mod 97` 2×2 error-hypothesis hyperplane decoder (`s = (19, 43)`) *(3D Noisy Hyperplane Cloud)*.
  - `OP-23` **Biased Nonce HNP** *(T4 · Lattice/PQC — Nguyen–Shparlinski 2002)* — Real **6×6 LLL** Hidden Number Problem extracting ECDSA master key `d = 6,137` from 4 biased-nonce signatures *(3D 6D-Tesseract Hypercube Projection + Short-Vector Axis)*.
  - `OP-24` **Invalid Curve** *(T3 · Public-Key — Biehl–Meyer–Müller 2000)* — Real elliptic curve group law over `𝔽_101` (`y² = x³ + 2x + 3`), invalid-curve confinement (`ord ∈ {3,5,7}`) + CRT recovery (`d = 79`) *(3D Elliptic Torus + 3 Clickable Invalid-Curve Rings)*.
  - `OP-25` **SAT Trail Forge** *(T4 · Symmetric — Lipmaa–Moriai / Biryukov)* — Automated 3-round Speck32/64 differential trail search proving `Δ₀ = (0x0040, 0x0000)` is the unique weight-3 global optimum *(16-Column Clickable 3D Trail Search Matrix)*.
  - `OP-26` **Lean 4 Proof Audit** *(T4 · HW/Lab — Paper 2)* — Exhaustive formal identity verification of Pair-Fold Cancellation, MSB Twin-Key Symmetry (`0xB3 ↔ 0x33`), and exact FWHT XOR-Convolution *(3 Clickable Platonic Proof Monoliths + Golden Q.E.D. Halo)*.
- [x] **True Observation → Deduction Puzzle Mechanics Across All 26 Ops + `↺ RESET ALL`** — Removed all 1-click auto-solve shortcuts and Patchbay spoilers; every operation requires genuine visual observation and player deduction (8-bit XOR alignment grid, twin-helix hex nibble dials, 4-nibble Speck32/64 lockpicker, 3D skyline spire selection, manual Bayes/Integral classification, BSGS `i·m + j`, Euclidean GCD prime factor, CRT congruence locking, Hastad cube-root gauge, manual timing-spike digit selection, LWE residual & 6D LLL row selection, and Lean 4 proof justification). Python 3 workbench defaults to `PY3 · CHALLENGE` (`# TODO` scaffold) with optional `SOLUTION` reveal. Added `↺ RESET ALL` in `◈ OPS MAP` to wipe all saved progress cleanly.
- [x] **ACADEMY: Zero-to-Cryptanalyst Learning Path** — 20 zero-prerequisite primers (`web/js/academy.js`: cryptanalysis & attack models, binary/hex, ASCII, Python, brute-force counting, mod n, primes, GCD, modular inverses, modular powers & discrete logs, CRT, integer roots, probability & logs, differences, correlation, vectors, RSA & DH, elliptic curves, ECDSA, hashes/MACs/padding) each with Intuition/Rigour, live playground and auto-verified SELF-CHECK questions; mastery tracked and reset by RESET ALL; ACADEMY top-bar entry + first-play guide link; Academy band on the Knowledge Constellation; *Beyond NULLSPACE* research roadmap. See `CURRICULUM.md`.
- [x] **Per-Op BEFORE YOU START strips + 26×3 Socratic hint ladders** (`web/js/hints.js`: NUDGE → METHOD → WORKED STEP with real verified numbers).
- [x] **Python fidelity fixes** — Python `%`/`//` semantics and precedence, tuple swaps, function-level scoping, chained comparisons, `^`/`&` vs `==` precedence, string-safe keyword rewriting, `not in`, filtered comprehensions, `str/sorted/zip/divmod`, Python-style printing; 25 regression cases in `make test`.
- [x] **Content accuracy audit** — independent audit of all 26 ops + Codex; math/claim corrections applied.
- [x] **Offline installable app (PWA)** — `manifest.webmanifest`, generated icons, `web/sw.js` precaching all of `web/` with a content-hash version produced by `tools/build_sw.mjs`; `make test` regenerates and checks it, pre-commit hook blocks stale builds, in-game UPDATE READY prompt; verified in airplane mode (all 26 ops, Academy, 3D) and across a version bump. **Standing rule: every deployment ships a regenerated `web/sw.js`.**
- [x] **GitHub Remote & Live Vercel Production Deployment** — Published to `https://github.com/JohnnyFoulds/nullspace` and deployed live to `https://nullspace-game.vercel.app` (zero-build static `web/` deployment).
- [x] **Wave 4 Operations (`OP-27`–`OP-29`) + Continued Fractions Primer** — `OP-27` Meet in the Middle (double NANO16), `OP-28` Wiener's Fraction (small-`d` RSA via continued fractions), `OP-29` Bleichenbacher PKCS#1 v1.5 RSA Padding Oracle (real 1998 interval narrowing), 3 new 3D holograms, 3 Codex articles, 3 hint ladders, and `contfrac` Academy primer (29 total ops, 25 primers, 65 recomputed self-checks).
- [x] **Op Hardening + Guided Learning Path + Duel Mode + Optional CPython + Adaptive Score Deck** — Reworked CPA (noisy bench), Bayes (raw evidence table), LWE (hypothesis toggles), and HNP (manual `d` derivation); added guided path alternating primers & ops + struggle coach; added zero-backend `#duel=` races with SHA-256 verified receipts; added lazy-loaded CPython 3.13 (Pyodide) engine toggle; added `MusicDeck` adaptive score crossfader + `tools/encode_score.sh` pipeline; polished phone layout.
- [x] **Automated Verification (`make test`)** — All 29 operations + 25 Academy primers (65/65 self-checks) + Duel Mode + Cipher Forge round-trip + 60s Drill generator + 4D Ontology integrity + Daily Bounty + starter Python 3 exploits verified mathematically.

---

## Prioritized Next Queue — Future Waves

1. **[P-1] Suno Score Master Download & Encoding** — 6 instrumental tracks (3 themes × 2 takes: Academy Terminal, Signal Hunt, Deep Lattice) generated on Suno; encode chosen masters with `tools/encode_score.sh` once downloaded to `web/audio/`.
2. **[P-2] Wave 5 Frontier Bounties & Advanced Primers** — Coppersmith univariate small roots, polynomial rings `ℤ_q[x]/(x^n + 1)` (ML-KEM), `GF(2⁸)` (AES), and community-submitted ePrint audit challenges.
