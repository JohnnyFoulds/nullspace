# NULLSPACE — Development Backlog & Implementation Tracker

Single source of truth for implemented features, prioritized work queue, and research roadmap.

---

## Implemented & Verified (`DONE`)

- [x] **Zero-Bloat Static ESM Architecture** — Vendored `three.module.min.js` + `three.core.min.js`, native `<script type="importmap">`, `Makefile`, `vercel.json`, zero `node_modules` / Vite / bundlers (`~1.1 MB` uncompressed `web/`, `~280 KB` gzipped).
- [x] **Desktop RIG / Cinema `[F]` / Mobile POCKET Responsive UI** — Dynamic layout morph with zero horizontal overflow at `1280×800` and `390px` smartphone frame.
- [x] **Dual-Mode Exploit Workbench** — Animated SVG fiber-optic `PATCHBAY` ↔ sandboxed real `PYTHON 3` runner (`< 5 ms` startup, exact op/query/line telemetry).
- [x] **Zachtronics 3-Axis Pareto Histograms & Live Oscilloscope** — Real-time carrier/leak waveform canvas + `QUERIES / OPS / FOOTPRINT` histograms.
- [x] **Procedural 4-Bus Web Audio Engine + `MIX` Popover** — Entropy-reactive D-Phrygian/D-min9 dark synth with independent `DRONE / ARP / RAIN / SFX` bus sliders and breach chord resolution (0 KB audio assets).
- [x] **Non-Intrusive First-Play Interactive Guide** — 3-step onboarding spotlight on OP-01, auto-dismissed on completion or `GOT IT`.
- [x] **Interactive In-World Codex Wiki (`ARCHIVE // CODEX`)** — 16 hyperlinked articles with `INTUITION | RIGOUR` toggle, 16 live playable math sandboxes, and interactive 16-star SVG **Knowledge Constellation Graph**.
- [x] **New Meridian Operations Map (`◈ OPS MAP`) + Portable Save Codes** — Story dossiers, brokers, districts, Operative Clearance Ranks (`CLR-0` → `CLR-Ω`), 13 unlockable Hardware Rig Modules, post-breach Decrypted Intel Drops, base64 Save Code Export/Import, and **Daily Seeded Zero-Day Bounty** with shareable Breach Receipt.
- [x] **13 Verified Campaign Operations Covering All 5 Academic Pillars + 13 Bespoke 3D Holograms**:
  - `OP-01` **Ghost Broadcast** *(Pillar I / Book 0)* — Bits, hex nibbles, single-byte XOR cancellation *(Clickable 3D Bit-Prism Vault)*.
  - `OP-02` **Hex Drift** *(Pillar I / Book 0)* — 2-byte repeating XOR stream splitting *(Unwinding 3D Twin-Helix)*.
  - `OP-03` **Clockwork Carry** *(Pillar I / Book I)* — `mod 256` clock addition & Lipmaa–Moriai MSB free differential *(3D Modular Clock + Carry Sparks)*.
  - `OP-04` **Glass Round** *(Pillar I / Book I)* — Real 1-round Speck32/64 key recovery *(4-Stage Hexagonal ARX Core + 14-Shard Crystal Shatter)*.
  - `OP-05` **Noisy Trail** *(Pillar I / Paper 1)* — Real 2-round Speck32/64 differential key recovery *(32-Tower 3D Likelihood Skyline)*.
  - `OP-06` **Bayes Mirror** *(Pillar I / Paper 1)* — Real 4-round Speck32/64 half-transparent Bayes LLR distinguisher *(16-Satellite Polarizing Signal Sphere)*.
  - `OP-07` **Black Vault // 79500** *(Pillar I / Paper 2)* — Exact 256-key FWHT XOR-convolution (`0xB3` + twin-key ridge `0x33`) *(16×16 3D Spectral Terrain)*.
  - `OP-08` **Linear Echo** *(Pillar I — Matsui 1993)* — Matsui Linear Cryptanalysis & 16×16 LAT *(16×16 3D LAT Resonance Matrix)*.
  - `OP-09` **Power Pulse** *(Pillar IV — CHES CPA)* — Correlation Power Analysis (`r = 0.989`) *(3D Power-Trace Waterfall + 64-Key Sonar)*.
  - `OP-10` **Sheared Lattice** *(Pillar III — LLL 1982)* — Lagrange–Gauss / 2D-LLL basis reduction (`0.008° → 90.0°`) *(3D Sheared Holographic Crystal Lattice)*.
  - `OP-11` **Orbit Collision** *(Pillar II — Shanks 1971)* — Baby-Step Giant-Step Discrete Log (`5^61 ≡ 68 mod 97`) *(3D Modular Orbital Interferometer)*.
  - `OP-12` **Fault Line** *(Pillar II & IV — Bellcore 1997)* — CRT-RSA single-glitch prime cleavage (`p = gcd(s - s', N)`) *(3D Twin-Branch Fault Cleaver)*.
  - `OP-13` **Paper Audit // Flaw** *(Pillar V — Book II Methodology)* — Empirical falsification of a flawed 2-round Speck32/64 claim (`100%` vs `51.4%` carry cascade) *(3D Claimed-vs-Measured Discrepancy Chamber)*.
- [x] **Automated Verification (`make test`)** — All 13 operations + Daily Bounty + starter Python 3 exploits verified mathematically.

---

## Prioritized Next Queue — `P2` (Phase 2–3 Research Frontier & Production Launch)

1. **[P2-1] OP-14 `CBC ORACLE` (Vaudenay 2002 Padding Oracle)** — Byte-by-byte CBC decryption against a live PKCS#7 padding oracle with a 3D cascading block-chain XOR visualizer.
2. **[P2-2] OP-15 `SAT TRAIL FORGE` (Automated Trail Search)** — Visual Boolean constraint builder introducing MILP/SAT differential trail search (Mouha et al. / Sun et al.) on toy ARX/SPN rounds.
3. **[P2-3] OP-16 `ECDSA LEAK` (Biased Nonce → Hidden Number Problem → 4D LLL)** — Combine Pillar II (Elliptic Curves) + Pillar III (4D LLL) to break a realistic biased-nonce ECDSA wallet directly in JS/Python.
4. **[P2-4] Lazy-Loaded MicroPython WASM Worker (~280 KB)** — On-demand full Python 3 runtime (`collections`, `itertools`, custom classes) in a background Web Worker when opening `PYTHON 3` in advanced operations, preserving `< 300 KB` initial load.
5. **[P2-5] Suno Adaptive Soundtrack Stems** — Optional `web/audio/tracks.json` + 4-bus crossfader with automatic SFX ducking (matching `blackwire`'s audio pipeline).
6. **[P2-6] Cipher Forge (Shareable URL-Hash Custom Challenges)** — Let players design subtly flawed ciphers within a budget and share challenge URLs with friends.
7. **[P2-7] GitHub Remote & Vercel Live Deployment** — Push `JohnnyFoulds/nullspace` and deploy static `web/` to Vercel with zero-config `vercel.json`.
