# NULLSPACE — Cryptanalysis Taxonomy, Ontology & Master Curriculum

A formal 4-dimensional game taxonomy designed to scale NULLSPACE cleanly from **29 playable operations** to **40+ operations** while guiding any player from **zero mathematical prerequisites** to **real IACR ePrint research**.

---

## Dimension 1: The 5 Academic Pillars (Domains)

| Pillar ID | Name | Colour | Academic Venues | Core Mental Model |
| :--- | :--- | :--- | :--- | :--- |
| `FOUNDATIONS` | **Arithmetic & Bits** | Cyan `#00F0FF` | Book 0 · Mathemagics | Numbers as switches, hex nibbles, XOR involutions, modular clocks, coset splitting |
| `SYMMETRIC` | **Symmetric & ARX** | Amber `#FFB020` | FSE / ToSC / Book I | Block modes, ARX carries, DDT, LAT, Integral zero-sum, Bayes LLR, Walsh FWHT |
| `PUBLIC_KEY` | **Public-Key & ECC** | Violet `#A78BFA` | CRYPTO / EUROCRYPT | Cyclic groups, `O(√p)` BSGS, Fermat/Hastad RSA, ECDSA nonce reuse & subgroup attacks |
| `LATTICE_PQC` | **Lattices & Post-Quantum** | Emerald `#10B981` | CRYPTO / PQC | Euclidean basis geometry, Lagrange–Gauss, LLL/BKZ, Coppersmith small roots, LWE |
| `HARDWARE_RESEARCH` | **Side-Channel & Audit** | Crimson `#F43F5E` | CHES / Book II / ePrint | Physical power/fault leakage (CPA, Bellcore), empirical falsification, formal proof auditing |

---

## Dimension 2: The 5 Mastery Tiers (Difficulty Curve)

| Tier | Label | Prerequisite Floor | What the Player Does |
| :---: | :--- | :--- | :--- |
| **T0** | **INITIATE** | Zero math / zero code | Flip 3D switches, split helices, spot visual leaks — build intuition before symbols |
| **T1** | **ANALYST** | Basic binary & XOR | Exploit structural leaks (ECB duplicates, clock carries, 1-round glass transparency) |
| **T2** | **OPERATIVE** | Modular math & loops | Write concise Python 3 exploits (CBC Padding Oracle, 2R Speck, Linear LAT, BSGS, Fermat RSA, ECDSA Nonce Reuse) |
| **T3** | **PHANTOM** | Probability & linear algebra | Separate signal from noise statistically or physically (4R Bayes LLR, CHES CPA, Bellcore Fault, Integral Zero-Sum, LLL) |
| **T4** | **ARCHITECT** | Research maturity | Spectral acceleration (256-Key FWHT Seed 79500), falsifying flawed preprints, automated trail search, open bounties |

---

## Dimension 3: The 3-Star Mastery System (Replayability)

Every single operation awards up to **3 independent Mastery Stars**:
- **★☆☆ `BREACHED`** — Crack the vault via any method (3D interactive probes, Visual Patchbay, or Python 3).
- **★★☆ `CODED`** — Crack the vault using your own executed **Python 3** script (proving transferable real-world fluency).
- **★★★ `PARETO`** — Beat the operation within the **Optimal Queries / Ops** ceiling (rewarding algebraic elegance over brute force).

---

## Dimension 4: Master 29-Operation Live Curriculum Map

### Implemented & Verified Live (`OP-01` → `OP-29` + `DAILY` + `CIPHER FORGE` + `DUEL MODE` + `60s DRILL`)

| Op | Name | Pillar | Tier | Prerequisites | Core Technique |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **OP-01** | Ghost Broadcast | `FOUNDATIONS` | T0 | — | Bits as light switches, hex nibbles, 1-byte XOR cancellation |
| **OP-02** | Hex Drift | `FOUNDATIONS` | T0 | `OP-01` | 2-byte repeating XOR stream splitting (coset decomposition) |
| **OP-03** | Clockwork Carry | `FOUNDATIONS` | T1 | `OP-01` | Modular addition (`mod 256`), carry chains, Lipmaa–Moriai MSB |
| **OP-04** | Glass Round | `SYMMETRIC` | T1 | `OP-02`, `OP-03` | Real 1-round Speck32/64 ARX keyless peel (`O(1)`) |
| **OP-14** | ECB Ghost | `SYMMETRIC` | T1 | `OP-01` | Electronic Codebook duplicate-block structural leakage |
| **OP-15** | CBC Oracle | `SYMMETRIC` | T2 | `OP-14` | Vaudenay (2002) PKCS#7 CBC Padding Oracle byte recovery |
| **OP-05** | Noisy Trail | `SYMMETRIC` | T2 | `OP-04` | Real 2-round Speck32/64 differential key skyline |
| **OP-27** | Meet in the Middle | `SYMMETRIC` | T2 | `OP-15` | Double NANO16 Meet-in-the-Middle (`2·2¹²` + Pair-2 filter) |
| **OP-08** | Linear Echo | `SYMMETRIC` | T2 | `OP-04` | Matsui (1993) Linear Approximation Table (LAT) & key parity |
| **OP-11** | Orbit Collision | `PUBLIC_KEY` | T2 | `OP-03` | Shanks (1971) Baby-Step Giant-Step Discrete Log (`O(√p)`) |
| **OP-16** | Close Primes | `PUBLIC_KEY` | T2 | `OP-03` | Fermat Factorization on close RSA primes (`a² - b² = N`) |
| **OP-28** | Wiener's Fraction | `PUBLIC_KEY` | T3 | `OP-16` | Wiener (1990) small-`d` RSA continued-fraction convergents |
| **OP-17** | Nonce Reuse | `PUBLIC_KEY` | T2 | `OP-11` | ECDSA repeated-nonce catastrophe (`k`, private key `d`) |
| **OP-21** | Timing Leak | `HARDWARE_RESEARCH` | T2 | `OP-15` | Kocher (1996) early-exit MAC timing side-channel (`+22 µs`) |
| **OP-18** | Integral Zero | `SYMMETRIC` | T3 | `OP-05`, `OP-08` | Knudsen–Wagner / Todo Integral (ALL-set zero-sum) distinguisher |
| **OP-06** | Bayes Mirror | `SYMMETRIC` | T3 | `OP-05` | Real 4-round Speck32/64 half-transparent Bayes LLR distinguisher |
| **OP-19** | Smooth Orbit | `PUBLIC_KEY` | T3 | `OP-11` | Pohlig–Hellman smooth-order subgroup reduction + CRT (`p = 211`) |
| **OP-20** | Hastad Broadcast | `PUBLIC_KEY` | T3 | `OP-16` | Håstad (1988) `e = 3` RSA broadcast + CRT integer cube root |
| **OP-29** | Million Message Oracle | `PUBLIC_KEY` | T3 | `OP-20`, `OP-15` | Bleichenbacher (1998) PKCS#1 v1.5 RSA padding oracle interval vise |
| **OP-24** | Invalid Curve | `PUBLIC_KEY` | T3 | `OP-19`, `OP-17` | Biehl–Meyer–Müller invalid-curve ECC confinement over `𝔽_101` + CRT |
| **OP-09** | Power Pulse | `HARDWARE_RESEARCH` | T3 | `OP-21`, `OP-06` | CHES Correlation Power Analysis (Hamming Weight + Pearson `r`) |
| **OP-12** | Fault Line | `HARDWARE_RESEARCH` | T3 | `OP-16` | Bellcore (1997) CRT-RSA single-glitch prime cleavage (`gcd`) |
| **OP-10** | Sheared Lattice | `LATTICE_PQC` | T3 | `OP-11` | Lagrange–Gauss / 2D-LLL basis reduction (`0.008° → 90°`) |
| **OP-22** | Noisy LWE | `LATTICE_PQC` | T4 | `OP-10` | Regev (2005) Post-Quantum Search-LWE / ML-KEM error decoding |
| **OP-23** | Biased Nonce HNP | `LATTICE_PQC` | T4 | `OP-10`, `OP-17` | Real 6×6 LLL Hidden Number Problem on 4 biased ECDSA nonces |
| **OP-25** | SAT Trail Forge | `SYMMETRIC` | T4 | `OP-05`, `OP-18` | Automated 3-round Speck32/64 Lipmaa–Moriai `xdp+` trail search |
| **OP-07** | Black Vault // 79500 | `SYMMETRIC` | T4 | `OP-06`, `OP-08` | Exact 256-key Walsh–Hadamard (FWHT) XOR-convolution (`O(N log N)`) |
| **OP-13** | Paper Audit // Flaw | `HARDWARE_RESEARCH` | T4 | `OP-05`, `OP-06` | Empirical falsification of a flawed 2-round Speck32/64 preprint |
| **OP-26** | Lean 4 Proof Audit | `HARDWARE_RESEARCH` | T4 | `OP-07`, `OP-13` | Exhaustive verification of Paper 2 Pair-Fold, Twin-Key & FWHT lemmas |
