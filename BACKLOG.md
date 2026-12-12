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
- [x] **Interactive In-World Codex Wiki (`ARCHIVE // CODEX`)** — 20 hyperlinked articles with `INTUITION | RIGOUR` toggle, live playable math sandboxes, and interactive 20-star SVG **Knowledge Constellation Graph**.
- [x] **Taxonomy-Driven Operations Hub (`◈ OPS MAP`) + Portable Save Codes** — Pillar & Tier filter pills, Recommended Next Op banner, Prerequisite tags, 3-Star Mastery badges, Operative Clearance Ranks (`CLR-0` → `CLR-Ω`), post-breach Decrypted Intel Drops, v4 base64 Save Code Export/Import (preserving solved + mastery), and **Daily Seeded Zero-Day Bounty** with shareable Breach Receipt.
- [x] **18 Verified Campaign Operations Covering All 5 Academic Pillars + 17 Bespoke 3D Holograms**:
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
- [x] **Automated Verification (`make test`)** — All 18 operations + 4D Ontology integrity + Daily Bounty + starter Python 3 exploits verified mathematically.

---

## Prioritized Next Queue — Wave 2 & Research Frontier

1. **[W2-1] OP-19 `SMOOTH ORBIT` (Pohlig–Hellman + CRT Discrete Log)** — Factor a smooth group order `p - 1 = 2 · 3 · 5 · 7 = 210` (`p = 211`), solve tiny sub-orbits mod 2, 3, 5, 7, and stitch them via the Chinese Remainder Theorem with a 3D concentric planetary gear hologram.
2. **[W2-2] OP-20 `HASTAD BROADCAST` (Low-Exponent RSA `e = 3` + CRT Cube Root)** — Intercept the same encrypted dispatch sent to 3 distinct RSA moduli `N₁, N₂, N₃` with `e = 3`, recombine via CRT to get `M³`, and take the exact integer cube root `∛(M³)` with a 3D triple-beam prism convergence hologram.
3. **[W2-3] OP-21 `TIMING LEAK` (Remote Microsecond MAC Side-Channel)** — Exploit a non-constant-time byte-by-byte HMAC comparator by measuring microsecond response spikes across 4 token hex bytes with a 3D live chronometer waveform hologram.
4. **[W2-4] OP-22 `NOISY LWE` (Post-Quantum Learning With Errors / Short-Vector Trapdoor)** — Break a toy LWE lattice cipher with oversized error / weak secret using Babai rounding / linear decoding, introducing modern Kyber/ML-KEM security assumptions with a 3D noisy hyperplane cloud hologram.
5. **[W2-5] Cipher Forge (`⚡ FORGE`) — Shareable URL-Hash Custom Challenges** — Let operatives configure custom XOR, Speck32/64, or RSA/ECDSA puzzle parameters and mint a zero-backend `#forge=...` URL that friends can open and crack immediately.
6. **[W3-1] OP-23 `BIASED NONCE HNP` (4D LLL Hidden Number Problem on ECDSA)** — Combine Pillar II (ECDSA) + Pillar III (4D LLL) to recover an ECDSA key from partial MSB-leaked nonces.
7. **[W3-2] OP-24 `SAT TRAIL FORGE` (Automated Trail Search)** — Interactive Boolean/XOR-differential constraint solver introducing MILP/SAT trail search on reduced ARX/SPN rounds.
8. **[W3-3] Lazy-Loaded MicroPython WASM Worker (~280 KB)** — On-demand full CPython-compatible runtime in a background Web Worker when requested for advanced custom scripts.
9. **[W3-4] GitHub Remote & Vercel Live Deployment** — Push `JohnnyFoulds/nullspace` and deploy static `web/` to Vercel with zero-config `vercel.json`.
