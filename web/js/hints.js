// NULLSPACE // Per-op Socratic hint ladder.
// Each op has exactly 3 rungs: [NUDGE, METHOD, WORKED STEP].
// All numbers below were computed from contracts.js / crypto.js data.

const cx = (id, text) => `<button class="codex-link" data-codex="${id}">${text}</button>`;

export const OP_HINTS = {
  xor: [
    `Every letter is 8 on/off ${cx('bits', 'switches (bits)')}. You know the message starts with <strong>'N'</strong>. In the grid above the switches, the <code>C</code> row is the scrambled first byte and the <code>T</code> row is what 'N' should look like. Where do they disagree?`,
    `${cx('xor', 'XOR')} flips a bit wherever the mask has a 1. So the mask needs a 1 exactly where C and T differ, and a 0 where they match. Example: C=<code>1010</code>, T=<code>0011</code> → mask <code>1001</code>. Flip those switches until every column shows ✓, then press <strong>VERIFY KEY</strong>.`,
    `C[0] = 0x14 = <code>00010100</code> and 'N' = 0x4E = <code>01001110</code> (see ${cx('ascii', 'ASCII')}). They differ at the switches labelled <strong>+64, +16, +8 and +2</strong>. Turn on exactly those four (mask = 64+16+8+2), check the strip reads a coordinate, then VERIFY KEY.`
  ],

  stream: [
    `Press <strong>1. SPLIT 3D HELIX</strong>. Even positions (0, 2, 4…) all use key K0; odd positions use K1. So this is really two OP-01 puzzles. The strip tells you the message starts with <strong>'M'</strong> (even) and <strong>'E'</strong> (odd).`,
    `Key = cipher byte ${cx('xor', 'XOR')} known letter. Work one hex digit at a time — each hex digit is 4 bits. Example: 0x3 ⊕ 0x6 = <code>0011</code>⊕<code>0110</code> = <code>0101</code> = 0x5 (⊕ means XOR). Set each K digit with its −/+ dial, then press <strong>VERIFY (K0, K1)</strong>.`,
    `K0 = 0x17 ⊕ 0x4D ('M'): 1⊕4 = 5, and 7⊕D = <code>0111</code>⊕<code>1101</code> = <code>1010</code> = A, so K0 = 0x5A. K1 = 0x79 ⊕ 0x45 ('E'): 7⊕4 = 3, and 9⊕5 = <code>1001</code>⊕<code>0101</code> = ? Dial both; the strip should read MERIDIAN…`
  ],

  carry: [
    `Click each bit button b0…b7 and watch the <strong>Pr(CLEAN)</strong> readout. You want the one bit whose flip survives addition 100% of the time. Think of a car odometer: which digit's ${cx('carries', 'carry')} has nowhere to go?`,
    `Adding can carry a 1 into the next bit, which spreads a difference. In 8-bit (${cx('mod', 'mod 256')}) arithmetic, a carry out of the top bit simply falls off the end. Example with 3 bits: 100 + 100 = 1000 → keep 3 bits → 000. Find the bit that has no "next bit".`,
    `Results: b0 through b6 each show Pr = 50.0% (their carry spills into a neighbour half the time). Only the leftmost bit, worth 128 (0x80), has no higher neighbour, so its carry vanishes mod 256. Select that bit and press <strong>LOCK SILENT BIT</strong>.`
  ],

  speck: [
    `A ${cx('speck', 'Speck')} round has four steps, but only one uses the secret: the XOR with k₀. Everything before it you can compute yourself. Press <strong>1. COMPUTE KEYLESS pre</strong>. What is the last thing done to <code>pre</code> to produce x₁?`,
    `x₁ = pre ⊕ k₀ (⊕ = XOR). XOR undoes itself, so k₀ = pre ⊕ x₁. Do it digit by digit on the 4 hex digits. Example: 0x3A ⊕ 0x1F → 3⊕1 = 2, A⊕F = <code>1010</code>⊕<code>1111</code> = <code>0101</code> = 5 → 0x25. Type the result and press <strong>VERIFY k₀</strong>.`,
    `${cx('rotate', 'Rotate')} x₀ = 0x6574 right by 7 → 0xE8CA. Add y₀ = 0x694C → 0x15216; keep 4 hex digits (mod 2¹⁶) → pre = <strong>0x5216</strong>. Now 0x5216 ⊕ 0x4B0E: 5⊕4 = 1, 2⊕B = 9, 1⊕0 = 1, 6⊕E = <code>0110</code>⊕<code>1110</code> = ? Enter all four digits.`
  ],

  trail: [
    `There are 32 candidate keys (towers). Wrong keys sometimes look right by luck; the true key looks right <em>every</em> time. Press <strong>1. FIRE +16 PAIRS</strong> and read the terminal: how many towers share the top score?`,
    `For each tower the game undoes round 2 with that key guess and checks whether the pair difference becomes exactly 0x8000 (which round 1 guarantees). Score = hits ÷ pairs. Keep firing until exactly one tower is at 100%, type its number in <strong>TOWER #</strong> (or click it in 3D), then <strong>2. LOCK TOWER</strong>.`,
    `After 16 pairs, towers <strong>#5</strong> and <strong>#21</strong> tie at 16/16. Fire 16 more: one drops to 31/32, the other stays perfect at 32/32. (Tower g means key g × 512 + 0x118, so it's 0x0B18 or 0x2B18.) Enter the tower that stayed perfect.`
  ],

  bayes: [
    `Each channel is either real 4-round Speck or random noise. You can't see the answer directly — you see evidence. The table shows, for 4 telltale bits, how often each came out 1 in this channel's 24 pairs. Ask: does that look like the REAL column or the RANDOM column?`,
    `Random bits are fair coins: about 12 out of 24. Real Speck makes bit 1 a 1 about 99% of the time (≈24/24) and bit 0 a 1 only 2% of the time (≈0/24). One near-perfect count could be luck; four at once is overwhelming ${cx('probability', 'evidence')}. Tag each channel, then press <strong>VERIFY</strong>.`,
    `CH-01 shows 24, 23, 0, 3 against expected 24, 23, 0, 1 if real and 12, 12, 12, 12 if random. CH-02 shows 11, 12, 12, 12. CH-04 shows 16, 13, 14, 9 — a bit lumpy, but nowhere near 24 or 0. Three channels look like CH-01; tag those REAL and the rest DECOY.`
  ],

  walsh: [
    `Checking the histogram H against the template T for all 256 keys one by one is slow. Press <strong>1. FWHT(H)⊙FWHT(T)</strong>, then <strong>2. INV FWHT</strong>, and read the top-4 list the terminal prints. Which key scores highest?`,
    `The ${cx('walsh', 'Walsh–Hadamard transform')} turns "slide one table over the other with XOR and add up" (65,536 steps) into "multiply two lists entry by entry" (about 6,144 steps, see ${cx('complexity', 'complexity')}). After step 2 every key has a score; the true key is highest. Beware its twin, which differs only in the top bit (0x80).`,
    `Terminal top-4: 0xB3 → 1142.7, 0x33 → 1123.8, 0xB1 → 698.9, 0x31 → 696.1. 0xB3 and 0x33 differ only in the top bit — OP-03's "silent bit" twin, so they score almost the same. Type the one with the higher score in the box and press <strong>LOCK APEX</strong>.`
  ],

  linear: [
    `Drag the α and β sliders and watch <strong>LAT</strong>. Most mask pairs show 0 or ±2, which is useless. You need a strong spike of <strong>+6 or −6</strong>. Then the second number, <strong>PARITY=0: N/128</strong>, tells you which way the samples lean.`,
    `At a ${cx('linear', 'LAT spike')}, the parity of (α AND input) ⊕ (β AND output) is almost always the same, and that value is the hidden key parity — flipped if LAT is negative. Majority = 0 if the PARITY=0 count is over 64, else 1. LAT +6: key parity = majority. LAT −6: the opposite. Click <strong>KEY PARITY = 0/1</strong>.`,
    `Try α = 0x3, β = 0x7: LAT +6 and PARITY=0: 110/128. That's well over 64, so the majority is 0, and LAT is positive, so no flip. (Cross-check: α = 0x7, β = 0x3 gives −6 with 109/128 → flipped.) Press the matching KEY PARITY button.`
  ],

  cpa: [
    `A chip draws slightly more power when the value it handles has more 1-bits. For each of 64 key guesses, predict that power and see which guess matches the measured traces. Start with the 16 traces you have, press <strong>1. RUN PEARSON SONAR</strong>, and ask: is the leader far ahead, or could it be luck?`,
    `${cx('stats', 'Pearson r')} measures how well two lists rise and fall together (±1 perfect, 0 unrelated). With N traces, an unrelated guess still shows |r| around ${cx('hypothesis', '1/√N')} by chance (0.25 at 16 traces, 0.09 at 128). Trust a leader only when its gap over #2 is a few times that noise floor. Use <strong>+16 TRACES</strong> and re-scan.`,
    `At 16 and 32 traces a ghost leads (0x11, then 0x1D). From about 48 traces the same key stays on top, and at 128 traces it sits near |r| ≈ 0.45 while the runner-up is ≈ 0.30 (noise floor 0.09). That stable leader starts with 0x2… — lock it.`
  ],

  lattice: [
    `The arrows b₁ = (89, 55) and b₂ = (144, 89) point almost the same way. The same grid of points can be described by much shorter, square-cornered ${cx('vectors', 'arrows')}. Press <strong>⚡ STEP LLL / GAUSS REDUCE</strong> and watch the ANGLE and ‖b₁‖ (length) readouts.`,
    `One ${cx('lattice', 'Gauss step')}: subtract a whole number μ of the shorter arrow from the longer one, where μ = round(dot product ÷ shorter length²). Example: (7,5) and (3,2): dot = 31, length² = 13, μ = 2 → (7,5) − 2·(3,2) = (1,1). Repeat until the angle is 90° and length is 1, then <strong>LOCK 90° BASIS</strong>.`,
    `Step 1: dot = 17,711, length² = 10,946, so μ = 2 → (144,89) − 2·(89,55) = (−34,−21). Next steps give (−13,−8), (5,3), (2,1), (−1,0), and at step 6 the other arrow becomes (0,1). Shrinking Fibonacci numbers! Now the angle reads 90.0° and ‖b₁‖ = 1.0, so press LOCK.`
  ],

  bsgs: [
    `You want x with 5ˣ mod 97 = 68 ("${cx('modn', 'mod 97')}" = remainder after dividing by 97). Instead of trying 1, 2, 3…, the game stores m "baby steps" and jumps in "giant steps". Leave STRIDE at m = 10 and press <strong>1. PULSE GIANT STEP</strong> until the strip says COLLISION.`,
    `Baby steps are 5⁰…5⁹ mod 97. Each ${cx('bsgs', 'giant step')} divides by 5¹⁰ (mod 97). When giant number i lands on baby number j, 68 = 5^(i·m + j), so x = i·m + j. Example: m = 10, i = 3, j = 4 → x = 34. Type x and press <strong>2. VERIFY x</strong>.`,
    `With m = 10 the giants run 68, 69, 80, 7, 77, 71, 5… The value 5 appears at giant i = 6, and 5 = 5¹ is baby j = 1, so the strip shows COLLISION i=6, j=1. Then x = 6 × 10 + 1. Check with ${cx('modpow', 'modular powers')}: 5 to that power, mod 97, gives 68.`
  ],

  bellcore: [
    `The glitched signature s' is still correct modulo the secret prime p, but wrong modulo q. So s − s' is a multiple of p, and N is too. What do two multiples of p have in common? Press <strong>1. TRACE EUCLIDEAN GCD</strong>.`,
    `${cx('gcd', 'gcd')} = greatest common divisor. Euclid's trick: divide big by small, keep the remainder, repeat with (small, remainder) until it hits 0. The last non-zero remainder is the gcd. Example: 48 = 2×18 + 12, 18 = 1×12 + 6, 12 = 2×6 + 0 → gcd 6. Enter it as PRIME p and press <strong>2. CLEAVE N</strong>.`,
    `N = 12,702,047 and |s − s'| = 2,756,675. Trace: 12702047 = 4×2756675 + 1675347, … then 46241 = 3×14228 + 3557, then 14228 = 4×3557 + 0. The remainder just before the 0 is your ${cx('primes', 'prime')} p. Enter it (the other prime is N ÷ p).`
  ],

  audit: [
    `A rival paper claims a pattern holds 100% of the time. Don't trust it, measure it! Press <strong>1. RUN 2,048-PAIR AUDIT</strong> and compare MEASURED Pr with the claimed 100%. Then ask: which of A, B or C would make it fail about half the time?`,
    `Rule each option out or in. A: the round-key XOR cancels in a difference ((x⊕k)⊕(y⊕k) = x⊕y), so the key can't matter. C: Speck32 really does rotate by 7 and 2. B: in round 2 the difference sits on bit 8, which isn't the top bit, so a ${cx('carries', 'carry')} can ripple upward, just like OP-03's 50% bits.`,
    `Measured: 1052/2048 = 51.4%, and the bars decay 51%, 24%, 13%… Each longer carry run is about half as likely, which is the signature of a coin-flip carry. Round 1 leaves 0x8000 (safe top bit); rotating right by 7 moves it to bit 8 (0x0100), where carries happen. Pick the matching verdict.`
  ],

  ecb: [
    `${cx('modes', 'ECB mode')} encrypts every block separately with the same key, so identical plaintext blocks give identical ciphertext blocks. Press <strong>1. CLUSTER IDENTICAL BLOCKS</strong>. How many different blocks are there, and what shape do they draw on the 4×4 grid?`,
    `There are only 2 distinct block values: "ink" and "background". Read the grid row by row like a tiny 4×4 pixel picture and match it to a digit 0–9. Example: a column straight down the middle would be "1". Then click that digit's button.`,
    `The ink blocks are: row 1 → all four squares; row 2 → the third square; row 3 → the second square; row 4 → the first square. A full bar across the top with a stroke slanting down to the left: which digit looks like that?`
  ],

  cbc: [
    `The server only answers "padding OK" or "bad padding", but that one bit leaks everything. Press <strong>1. PROBE BYTE</strong> four times (it works right to left, pos 3 → 0) and watch RECOVERED CHARS and the terminal.`,
    `${cx('modes', 'CBC')} decrypts as P = I ⊕ IV, where I is the block cipher's raw output. A probe tweaks one IV byte until the padding is valid (last byte 0x01, etc.), which reveals I for that byte. Plaintext byte = I ⊕ original IV byte; turn it into a letter with ${cx('ascii', 'ASCII')}. Type the 3 letters and press <strong>2. SUBMIT</strong>.`,
    `IV = 4A 91 2C 7F, and the probes reveal I = 01 D4 75 7E. Byte 0: 0x01 ⊕ 0x4A = 0x4B = 'K'. Byte 1: 0xD4 ⊕ 0x91 = 0x45 = 'E'. Byte 2: 0x75 ⊕ 0x2C = 0x59 = ? Byte 3: 0x7E ⊕ 0x7F = 0x01 is padding, not a letter.`
  ],

  fermat: [
    `If N = p × q and p, q are very close, both sit right next to √N. Then N is a difference of two squares: N = a² − b². Press <strong>1. COMPUTE b² = a² − N</strong>, starting at a = ⌈√N⌉ (${cx('roots', '√N')} rounded up).`,
    `Since a² − b² = (a − b)(a + b), once a² − N is a perfect square b², the ${cx('primes', 'primes')} are p = a − b and q = a + b. Example: N = 77: ⌈√77⌉ = 9, 81 − 77 = 4 = 2², so 77 = (9−2)(9+2) = 7 × 11. Enter p and press <strong>2. CLEAVE N</strong>.`,
    `√1,002,038,881 ≈ 31,654.998, so a = 31,655. Then a² = 1,002,039,025, and minus N that is 144 = 12². So b = 12 on the very first try, and p = 31,655 − 12. Enter that (q would be 31,655 + 12 = 31,667).`
  ],

  ecdsa: [
    `Two signatures used the same secret nonce k (that's why they share r). Each signature is one equation; with the same k, subtracting them makes the private key d disappear. Press <strong>1. CANCEL d → SOLVE k</strong>.`,
    `Rule: s·k ≡ z + r·d (mod n), where ≡ means "same remainder". Subtracting gives k = (z₁−z₂)·(s₁−s₂)⁻¹, then d = (s₁·k − z₁)·r⁻¹. Here x⁻¹ is the ${cx('modinv', 'modular inverse')}: x·x⁻¹ ≡ 1. Example mod 7: 3⁻¹ = 5, since 15 = 2·7 + 1. The dock already shows r⁻¹.`,
    `Step 1 gives k = 7950. Then s₁·k − z₁ = 5491·7950 − 1337 ≡ 1579 (mod 10007), and r⁻¹ = 7500. 1579 × 7500 = 11,842,500. 10007 fits 1183 times: 1183 × 10007 = 11,838,281. Subtract to get the remainder; that's d. Enter it and press <strong>2. VERIFY d</strong>.`
  ],

  integral: [
    `Feed every possible 4-bit input (0…15) into each chip and XOR all 16 outputs together. Press <strong>1. SATURATE ALL-SET (0..15)</strong>. Which chips come out at exactly 0x0?`,
    `A chip that is a reshuffle (bijection) outputs each value 0…15 exactly once, just in a different order. XOR of 0, 1, …, 15 is 0, because each bit is 1 in exactly 8 of those numbers (an even count). Example with 2 bits: 0⊕1⊕2⊕3 = 0. Click only the ⊕=0x0 chips, then <strong>2. SUBMIT FLAGS</strong>.`,
    `XOR-sums: CHIP-A = 0x0, CHIP-B = 0xA, CHIP-C = 0x0, CHIP-D = 0xE. B and D repeat some outputs (CHIP-B outputs 14 twice, for example), so they aren't reshuffles. Flag the two balanced chips and submit.`
  ],

  pohlig: [
    `211 − 1 = 210 = 2 × 3 × 5 × 7, all tiny pieces. Click each gear (mod 2, 3, 5, 7); each one tells you the secret x's remainder for that small number. Then find the one x from 1 to 210 that fits all four.`,
    `This is the ${cx('crt', 'Chinese Remainder Theorem')}: x's remainders for 2, 3, 5, 7 pin down x up to 210. Combine two at a time: list numbers that fit one rule, keep the ones that fit the next. Example: x≡1 (mod 3) and x≡3 (mod 5): try 3, 8, 13 → 13 fits mod 3 → x≡13 (mod 15).`,
    `Gears read x≡1 (mod 2), 2 (mod 3), 3 (mod 5), 5 (mod 7). Fit mod 7 and mod 5: 5, 12, 19, 26, 33 → 33 (33 ÷ 5 leaves 3). Step by 35: 33, 68, 103, 138, 173, 208. Which one is odd and leaves remainder 2 when divided by 3? Enter it and press <strong>VERIFY x</strong>.`
  ],

  hastad: [
    `The same message M was cubed (e = 3) and sent to 3 people with different moduli. Each ciphertext is M³'s remainder for N₁, N₂ or N₃. If you rebuild the true M³, which is smaller than N₁·N₂·N₃, no modulus ever "wrapped" it. Press <strong>1. COMBINE VIA CRT</strong>.`,
    `The ${cx('crt', 'CRT')} turns the 3 remainders into one number, C = M³ exactly. Then M is just the ordinary ${cx('roots', 'cube root')} of C, no key needed. Guess M: the M³ GAUGE says TOO LOW or TOO HIGH, so halve the range each time. Example: ∛2744: 10³ = 1000 low, 15³ = 3375 high, 14³ = 2744 ✓.`,
    `C = 2,389,979,753. 1300³ = 2,197,000,000 (low); 1350³ = 2,460,375,000 (high); 1340³ = 2,406,104,000 (high); 1330³ = 2,352,637,000 (low). So M is between 1331 and 1339. Try those until the gauge says EXACT MATCH, then press <strong>2. VERIFY ∛C</strong>.`
  ],

  timing: [
    `The server checks your token one character at a time and stops at the first mistake. A correct character means more work, so a slightly slower reply. Press <strong>1. SCAN POS 0</strong> and look at the µs number under each hex digit.`,
    `The scan times all 16 digits, averaging 3 tries to smooth out ${cx('timing', 'jitter')}. Wrong digits sit near the baseline (about 42 µs); the right digit is about 22 µs slower. Click the slowest one; it locks and you scan the next position. 4 × 16 tries instead of 65,536 (${cx('complexity', 'why')}).`,
    `What to expect: at position 0, fifteen digits around 40–44 µs and one around 64 µs (it's <strong>A</strong>). At position 1 the right digit jumps to about 86 µs, then about 108 µs, then about 130 µs. Click the spike each time until all 4 positions lock.`
  ],

  lwe: [
    `Each equation is "a₀·s₀ + a₁·s₁ ≈ b (mod 97)" with a hidden tiny error of −1, 0 or +1. If you knew the errors on the first two equations, you could solve for s exactly. You don't — so guess them with the e₀/e₁ toggles and test the guess on the other 10 equations.`,
    `For each guess the dock solves the 2×2 system (${cx('matrices', 'matrix inverse mod 97')}) and shows the leftover error bᵢ − ⟨aᵢ, s⟩ on every other equation. A wrong s leaves big leftovers (like +31, −40). The right s leaves only −1, 0, +1 everywhere — that's the ${cx('lwe', 'LWE')} noise. There are only 9 guesses.`,
    `det = 2 and det⁻¹ = 49 mod 97. Guess (e₀, e₁) = (0, 0) gives s = (82, 83) with leftovers up to 47 — wrong. Try e₀ = 0 and change only e₁; one choice makes every leftover cyan (|r| ≤ 1). Lock that s.`
  ],

  hnp: [
    `Four ECDSA signatures used nonces smaller than 64 instead of random 13-bit numbers. Each gives an equation kᵢ ≡ uᵢ + tᵢ·d (mod n) where kᵢ is small. Press <strong>1. RUN 6×6 LLL REDUCTION</strong>: the ${cx('lattice', 'lattice')} built from these equations hides d inside one unusually short row.`,
    `In the reduced table, look for the row whose last entry v₅ is ±64 (= B). Its first four entries are the centred nonces kᵢ − 32 (all small), and v₄ = d·B/n. So d = v₄ · n / B, flip the sign if v₅ is −64, round to a whole number, and take it mod n = 10007. Check: every nonce must come out below 64.`,
    `Row 1 ends in +64 and has v₄ = −24.7507. Then −24.7507 × 10007 / 64 ≈ −3870. Add 10007 to bring it into 0…10006, enter that d and verify. (Row 0 is a trap: v₅ = 0.)`
  ],

  ecc: [
    `The server multiplies your point by its secret d but never checks that the point is on the real ${cx('curves', 'curve')}. Points on fake curves can have tiny orders (3, 5, 7), so each answer leaks d mod 3, d mod 5 or d mod 7. Click all three PROBE buttons.`,
    `A point of order q repeats every q steps, so the answer Q = d·P only reveals d's remainder mod q (the game finds it by trying 0…q−1). Combine the three remainders with the ${cx('crt', 'Chinese Remainder Theorem')} into one d from 1–104. Each button turns ✓ when your typed d matches.`,
    `Probes read d≡1 (mod 3), d≡4 (mod 5), d≡2 (mod 7). Fit mod 7 and mod 5: 2, 9 → 9 works (9 ÷ 5 leaves 4). Step by 35: 9, 44, 79. Which one leaves remainder 1 when divided by 3? Enter it and press <strong>VERIFY d</strong>.`
  ],

  sattrail: [
    `Each single-bit input difference costs some "weight" to survive 3 rounds: weight w means a ${cx('probability', 'probability')} of 1 in 2ʷ. Lowest weight = best attack. Press <strong>1. SWEEP ALL 16 BITS</strong>, then type bits into <strong>BIT b</strong> and read the 3R WEIGHT cell.`,
    `Round 1 ${cx('rotate', 'rotates')} x right by 7, then adds. A difference costs nothing there (w₁ = 0) only if it lands on the top bit 0x8000, whose ${cx('carries', 'carry')} falls off (OP-03!). So ask: which bit b ends up at bit 15 after rotating right by 7? Lock it with <strong>2. LOCK SELECTED BIT</strong>.`,
    `Most bits show 1+2+3 = 6. Bit 4 shows 1+2+2 = 5 and bit 13 shows 1+1+2 = 4. Rotating right by 7 moves bit b to b − 7 (wrapping around 16), so bit 15 needs b − 7 = 15 → b = 22 − 16. That bit gives 0+1+2 = 3, the minimum. Enter it and lock.`
  ],

  lean: [
    `Three identities, each with three possible reasons. Use the LEMMA 1/2/3 tabs. For each, ask which earlier op showed this property: Lemma 1 ↔ OP-01's ${cx('xor', 'XOR')}, Lemma 2 ↔ OP-03's ${cx('carries', 'carries')}, Lemma 3 ↔ OP-07's ${cx('walsh', 'Walsh transform')}.`,
    `Rule out the nonsense: XOR has no carries and isn't integer multiplication; 256 isn't prime and 128 isn't odd; "S-boxes are affine" would make them weak, not prove anything. The real reasons: XOR undoes itself, the top-bit carry is thrown away mod 256, and Walsh characters turn XOR-convolution into plain multiplication.`,
    `Lemma 1: (x⊕k)⊕(y⊕k) = x⊕y⊕(k⊕k) = x⊕y⊕0, so pick "associative &amp; self-inverse". Lemma 2: flipping bit 7 can only carry past bit 7, which mod 256 throws away, so pick "MSB carry overflows". Lemma 3: pick "Walsh characters diagonalize XOR-convolution".`
  ],

  mitm: [
    `Encrypting twice uses two 12-bit keys (4,096 each). Don't guess all 16.7 million pairs together! Press <strong>1. BUILD FORWARD TABLE</strong>, then <strong>2. SWEEP BACKWARD</strong> to find where <code>E_k1(P₁) == D_k2(C₁)</code> in the middle.`,
    `About 2²⁴ / 2¹⁶ = 256 pairs match Pair 1 by pure ${cx('complexity', 'coincidence')}. Press <strong>3. TEST PAIR 2</strong> to encrypt <code>P₂ = 0x2D57</code> under the candidate pairs and compare against <code>C₂ = 0xAE23</code>. Only ONE pair matches both.`,
    `Pair 1 gives 253 collisions. In the Pair-2 shortlist, find the single row whose <code>E_k2(E_k1(P₂))</code> equals <code>0xAE23</code> (k₁ starts <code>0x5A…</code>, k₂ starts <code>0xC1…</code>). Enter both hex keys and press <strong>VERIFY KEYS</strong>.`
  ],

  wiener: [
    `In RSA, <code>e·d = 1 + k·φ(N)</code> and <code>φ(N) ≈ N</code>, so <code>e/N ≈ k/d</code>. Press <strong>1. EXPAND e/N</strong> to list the ${cx('contfrac', 'continued-fraction convergents')} — the best small-denominator approximations of <code>e/N</code>.`,
    `For a real convergent <code>k/d</code>, <code>(e·d − 1)</code> must divide evenly by <code>k</code> (rem = 0), and <code>Δ = s² − 4N</code> (where <code>s = N − φ + 1</code>) must be a perfect square. Click each <code>rem=0</code> row in the table and watch <code>√Δ</code>; then compute <code>p = (s − √Δ) / 2</code>.`,
    `Convergent #7 is <code>k/d = 229/263</code>: <code>rem = 0</code>, <code>s = 2,446,870</code>, and <code>√Δ = 349,668</code> (exact!). So <code>p = (2,446,870 − 349,668) / 2</code>. Enter <code>d = 263</code> and that <code>p</code>, then press <strong>VERIFY (d, p)</strong>.`
  ],

  bleich: [
    `Every time the server says "conforming" (<code>00 02 …</code>) to <code>c·sᵉ mod n</code>, it traps the hidden block <code>m</code> inside a smaller window <code>[a, b]</code>. Press <strong>STEP ORACLE</strong> (or <strong>+5 ROUNDS</strong>) to watch the ${cx('bleich', 'interval vise')} squeeze.`,
    `Once <code>a == b</code> (after 21 rounds / 689 queries), you have the exact 6-byte ${cx('hashes', 'PKCS#1 v1.5')} block in hex: <code>00 02 | PS | 00 | MESSAGE</code>. Everything after the <code>00</code> separator is ${cx('ascii', 'ASCII')} text.`,
    `When the interval collapses to width 1, <code>m = 10,133,458,763 = 0x00025C004F4B</code>. The two bytes after <code>00</code> are <code>0x4F</code> (79 = 'O') and <code>0x4B</code> (75 = ?). Type the 2-letter message and press <strong>SUBMIT MESSAGE</strong>.`
  ]
};
