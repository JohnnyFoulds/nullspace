# NULLSPACE

Cyberpunk real-math cryptography and cryptanalysis game built as a zero-build static browser app (vendored Three.js ESM, procedural Web Audio synthesis, dual Patchbay / Python 3 workbench, interactive Codex wiki with live visual playgrounds, and responsive Desktop RIG / Mobile POCKET layouts).

## Quick Start

```bash
# Serve locally on http://127.0.0.1:8080
make serve

# Run automated math and Python 3 exploit verification for all 7 contracts + Daily Bounty
make test
```

## Campaign Operations

| Op | Contract | Real Math & Cryptanalysis | 3D Hologram |
| :--- | :--- | :--- | :--- |
| **OP-01** | **Ghost Broadcast** | Bits as switches, hex nibbles, single-byte XOR cancellation | Clickable 8-Bit Prism Vault |
| **OP-02** | **Hex Drift** | Repeating-key XOR stream splitting (coset decomposition) | Unwinding 3D Twin-Helix Interleaver |
| **OP-03** | **Clockwork Carry** | Modular addition (`mod 256`), carries & Lipmaa–Moriai MSB free differential | Modular Clock Torus & Carry Sparks |
| **OP-04** | **Glass Round** | Real 1-round **Speck32/64** ARX key recovery (`O(1)`) | 4-Stage Hexagonal ARX Core + Shatter FX |
| **OP-05** | **Noisy Trail** | Real 2-round **Speck32/64** differential key recovery & wrong-key landscape | 32-Tower 3D Likelihood Skyline |
| **OP-06** | **Bayes Mirror** | Real 4-round **Speck32/64** half-transparent last-round Bayes LLR distinguisher | 16-Satellite Polarizing Signal Sphere |
| **OP-07** | **Black Vault // 79500** | Exact 256-key **Fast Walsh–Hadamard Transform (FWHT)** XOR-convolution (`O(N log N)`) | 16×16 Instanced 3D Spectral Terrain |
| **OP-08** | **Linear Echo** | **Matsui Linear Cryptanalysis** — 16×16 Linear Approximation Table (LAT) & key parity | 16×16 3D LAT Resonance Matrix |
| **OP-09** | **Power Pulse** | **CHES Correlation Power Analysis (CPA)** — Hamming Weight & Pearson sonar | 3D Power-Trace Waterfall + 64-Key Sonar |
| **OP-10** | **Sheared Lattice** | **Lagrange–Gauss / LLL Lattice Basis Reduction** (Fibonacci shear → 90° SVP) | 3D Sheared Holographic Crystal Lattice |
| **OP-11** | **Orbit Collision** | **Shanks Baby-Step Giant-Step** Discrete Logarithm (`O(√p)` in `ℤ*_97`) | 3D Modular Orbital Interferometer |
| **OP-12** | **Fault Line** | **Bellcore CRT-RSA Fault Attack** (`p = gcd(|s - s'|, N)` from 1 glitch) | 3D Twin-Branch CRT Fault Cleaver |
| **OP-13** | **Paper Audit // Flaw** | **Empirical Falsification** of a flawed 2-round Speck32/64 proof (carry cascade) | 3D Theory-vs-Reality Discrepancy Chamber |
| **DAILY** | **Zero-Day Bounty** | Date-seeded real Speck32/64 bounty + shareable Breach Receipt | Seeded Speck32/64 Core |

See [`BACKLOG.md`](BACKLOG.md) for the live implementation tracker and prioritized roadmap.

## Layout

```text
├── Makefile                    # Local static server and test runner
├── vercel.json                 # Static web/ deployment configuration
├── tools/
│   └── verify_contracts.mjs    # Automated math & Python exploit verification
└── web/
    ├── index.html              # Cyberdeck shell with native Three.js importmap
    ├── css/nullspace.css       # Desktop RIG, Cinema [F] & Mobile POCKET responsive UI
    ├── vendor/                 # Vendored Three.js ESM core modules
    └── js/
        ├── main.js             # Cyberdeck UI, raycasting & contract orchestration
        ├── scene3d.js          # 7 procedural 3D cryptographic vault visualizers
        ├── contracts.js        # 7 campaign dossiers + Daily Zero-Day Bounty
        ├── crypto.js           # Bitwise, carry, Speck32/64, Bayes LLR & FWHT kernels
        ├── pythonRunner.js     # Fast sandboxed Python 3 exploit runner
        ├── codex.js            # 10-article Codex wiki, live sandboxes & SVG Constellation
        ├── opsModal.js         # New Meridian Operations Map, Ranks & Rig Upgrades
        ├── audio.js            # Procedural 4-bus Web Audio synth engine
        └── oscilloscope.js     # Live carrier & leak trace canvas
```
