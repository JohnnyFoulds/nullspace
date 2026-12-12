# NULLSPACE

Cyberpunk real-math cryptography and cryptanalysis game built as a zero-build static browser app (Three.js ESM, Web Audio synthesis, dual Patchbay / Python 3 workbench, responsive desktop and mobile layouts).

## Quick Start

```bash
# Serve locally on http://127.0.0.1:8080
make serve

# Run automated contract math and exploit verification
make test
```

## Layout

```text
├── Makefile                    # Local static server and test runner
├── vercel.json                 # Static web/ deployment configuration
├── tools/
│   └── verify_contracts.mjs    # Automated math & Python exploit verification
└── web/
    ├── index.html              # Cyberdeck shell with native Three.js importmap
    ├── css/nullspace.css       # Desktop RIG & Mobile POCKET responsive UI
    ├── vendor/                 # Vendored Three.js ESM core modules
    └── js/
        ├── main.js             # Cyberdeck UI & contract orchestration
        ├── scene3d.js          # Procedural 3D cryptographic vault visualizers
        ├── contracts.js        # Progressive real-math contracts (OP-01 to OP-03)
        ├── crypto.js           # Bitwise, modular carry, and Speck32/64 primitives
        ├── pythonRunner.js     # Fast sandboxed Python 3 exploit runner
        ├── audio.js            # Procedural 4-bus Web Audio synth engine
        └── oscilloscope.js     # Live carrier & leak trace canvas
```
