# NULLSPACE — Curriculum & Learning Path

Goal: someone who has forgotten high-school maths can walk in, and with effort and only the in-game material, walk out understanding the maths behind modern cryptanalysis and ready for real practice (Cryptopals, CryptoHack, reproducing papers).

## How a beginner moves through the game

1. **ACADEMY** (violet button, top bar) opens the next primer you haven't finished. Each of the 20 primers has:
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
| 07 | GCD & Euclid's Algorithm | OP-12 |
| 08 | Modular Inverses | OP-17, OP-23 |
| 09 | Powers on a Clock & One-Way Functions | OP-11, OP-19 |
| 10 | Chinese Remainder Theorem | OP-12, OP-19, OP-20, OP-24 |
| 11 | Squares, Square Roots & Cube Roots | OP-16, OP-20 |
| 12 | Probability, Evidence & Logarithms | OP-05, OP-06, OP-08, OP-13 |
| 13 | Watching Differences | OP-03, OP-05, OP-06, OP-25 |
| 14 | Averages, Noise & Correlation | OP-08, OP-09, OP-21 |
| 15 | Vectors, Dot Products & Matrices | OP-10, OP-22, OP-23 |
| 16 | Public-Key Crypto: RSA & Diffie–Hellman | OP-12, OP-16, OP-20 |
| 17 | Elliptic Curves: Adding Points | OP-17, OP-24 |
| 18 | How ECDSA Signatures Work | OP-17, OP-23 |
| 19 | Hashes, MACs & Padding | OP-15, OP-21 |

The campaign concepts (28 Codex articles) and 26 operations then follow the order in `CONTRACT_ORDER` (see `TAXONOMY.md`).

## Verification

`make test` recomputes every self-check answer independently, re-checks every worked example quoted in the primers (RSA 55/3/27, DH 23/5, the curve y² = x³ + 2x + 2 mod 17, the ECDSA mod-19 nonce-reuse algebra, …), runs every Python primer preset, checks 25 Python-fidelity cases, and fails on any dead Codex link, missing prerequisite or missing hint rung.

## Known limits / next steps

- The in-browser Python runner uses JavaScript numbers: integers above 2⁵³ are not exact. Real-size RSA/ECC needs CPython or SageMath (the Beyond article says so); a lazy-loaded full Python runtime is on the backlog.
- Candidate primers still missing: groups & subgroups (formal), 2×2 matrices mod q / Gaussian elimination (deeper LWE), the Walsh–Hadamard transform from scratch, standard deviation and hypothesis testing.
