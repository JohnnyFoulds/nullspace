# NULLSPACE — Curriculum & Learning Path

Goal: someone who has forgotten high-school maths can walk in, and with effort and only the in-game material, walk out understanding the maths behind modern cryptanalysis and ready for real practice (Cryptopals, CryptoHack, reproducing papers).

## How a beginner moves through the game

1. **ACADEMY** (violet button, top bar) opens the next primer you haven't finished. Each of the 25 primers has:
   - an **INTUITION** view that starts from something you already know (place value, clocks, coin flips, arrows) with worked numbers,
   - a **RIGOUR** view with the precise definitions and theorems,
   - a live **playground**,
   - **SELF-CHECK** questions. Answer them all correctly and the concept counts as *mastered* (it turns emerald in the Codex and on the Constellation).
2. Every operation's Field Notes start with a **BEFORE YOU START** strip listing the primers and concepts it builds on (✓ once mastered). One click opens the article.
3. Each operation has a **3-rung hint ladder**: NUDGE (what to look at) → METHOD (the technique, with an example on different small numbers) → WORKED STEP (the real numbers, stopping just short of the answer).
4. The **PYTHON 3** tab is real Python 3 syntax (negative modulo, floor division, tuple swaps, chained comparisons, `^` vs `==` precedence and function scoping all match CPython). The Python primer teaches the subset you need.
5. **AFTER THE GAME** → *Beyond NULLSPACE* maps each op to a research area and lists practice sets, books, tools and venues.

## Academy primers → where they are used

| # | Primer | Unblocks |
|---|---|---|
| 00 | What Is Cryptanalysis? (keys, Kerckhoffs, attack models, ethics) | everything |
| 01 | Place Value: Decimal, Binary & Hex | OP-01, OP-03, OP-04 |
| 02 | Letters Are Numbers (ASCII) | OP-01, OP-02 |
| 03 | Python for Cryptanalysts | every PYTHON 3 tab |
| 04 | Counting Guesses: Brute Force & 2ⁿ | OP-02, OP-07, OP-11 |
| 05 | Remainders & Clock Arithmetic (mod n) | OP-03, OP-11, OP-22 |
| 06 | Primes & Factoring | OP-12, OP-16 |
| 07 | GCD & Euclid's Algorithm | OP-12, OP-28 |
| 08 | Continued Fractions: Best Approximations (Euclid's quotients, convergents, Legendre's theorem) | OP-28 |
| 08 | Modular Inverses | OP-17, OP-23 |
| 09 | Powers on a Clock & One-Way Functions | OP-11, OP-19 |
| 10 | Chinese Remainder Theorem | OP-12, OP-19, OP-20, OP-24 |
| 11 | Groups & Subgroups: The Shape of Clock Arithmetic (closure, order, Lagrange, why Pohlig–Hellman needs smooth p−1) | OP-11, OP-19, OP-24 |
| 12 | Squares, Square Roots & Cube Roots | OP-16, OP-20 |
| 13 | Probability, Evidence & Logarithms | OP-05, OP-06, OP-08, OP-13 |
| 14 | Watching Differences | OP-03, OP-05, OP-06, OP-25 |
| 15 | Averages, Noise & Correlation | OP-08, OP-09, OP-21 |
| 16 | Is It Signal or Luck? Standard Deviation & Hypothesis Tests (z-scores, sample size, multiple comparisons) | OP-05, OP-06, OP-08, OP-13 |
| 17 | The Walsh–Hadamard Transform from Scratch (±1 patterns, butterflies, N log N) | OP-07, OP-08, OP-26 |
| 18 | Vectors, Dot Products & Matrices | OP-10, OP-22, OP-23 |
| 19 | 2×2 Matrices mod q & Solving Equations (determinant, inverse, elimination, noise → LWE) | OP-10, OP-22, OP-23 |
| 20 | Public-Key Crypto: RSA & Diffie–Hellman | OP-12, OP-16, OP-20 |
| 21 | Elliptic Curves: Adding Points | OP-17, OP-24 |
| 22 | How ECDSA Signatures Work | OP-17, OP-23 |
| 23 | Hashes, MACs & Padding | OP-15, OP-21 |

The campaign concepts (31 Codex articles) and 29 operations then follow the order in `CONTRACT_ORDER` (see `TAXONOMY.md`).

## Verification

`make test` recomputes every self-check answer independently (65/65), re-checks every worked example quoted in the primers (RSA 55/3/27, DH 23/5, the curve y² = x³ + 2x + 2 mod 17, the ECDSA mod-19 nonce-reuse algebra, the mod-7 Pohlig–Hellman toy, the 2×2 inverse mod 97 with and without noise, the [5, 3, 2, 4] butterfly, the 43/19 continued fraction, the z-score and false-alarm numbers, …), runs every Python primer preset, checks 25 Python-fidelity cases, verifies Duel Mode receipts, and fails on any dead Codex link, missing prerequisite or missing hint rung.

## Known limits / next steps

- The default **FAST** Python runner uses JavaScript numbers (exact to 2⁵³) for instant offline startup; clicking **`ENGINE: FAST` → `ENGINE: CPYTHON`** lazily loads full CPython 3.13 (Pyodide) with arbitrary-precision integers and the full standard library.
- Candidates still missing for future primers: polynomial rings (for ML-KEM), finite fields GF(2ⁿ) (for AES).
