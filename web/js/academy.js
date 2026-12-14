// NULLSPACE // ACADEMY — zero-prerequisite primers.
// The rule (from "The Elements of Arithmetic"): start from what the reader already knows,
// remove the scary notation, but never lie. Every primer has an INTUITION and a RIGOUR view,
// a live playground, and SELF-CHECK questions whose answers are verified by tools/verify_contracts.mjs.

import { modPow, modInv, gcd, crtCombine, icbrt, ecAdd, pearsonCorr, continuedFraction, convergents } from './crypto.js';
import { runPythonExploit } from './pythonRunner.js';

const code = s => `<code>${s}</code>`;

export const ACADEMY_ARTICLES = {
  whatis: {
    id: 'whatis',
    tier: 'ACADEMY',
    title: 'What Is Cryptanalysis?',
    source: 'ACADEMY 00 · START HERE',
    summary: 'Cryptography hides messages with a secret key. Cryptanalysis is the science of finding where the hiding leaks.',
    intuition: `
      <p>A <strong>cipher</strong> is a recipe that scrambles a readable message (the <strong>plaintext</strong>) into gibberish (the <strong>ciphertext</strong>) using a secret number called the <strong>key</strong>. Anyone with the key can unscramble it. Nobody else should be able to.</p>
      <p><strong>Kerckhoffs's principle (1883):</strong> assume the enemy knows <em>exactly</em> how your cipher works. Only the key is secret. So in NULLSPACE you always see the full recipe — your job is to find the key anyway.</p>
      <p><strong>What the attacker gets to see</strong> decides how hard the job is. Cryptanalysts name these situations <em>attack models</em>:</p>
      <ul>
        <li><strong>Ciphertext-only</strong> — you only intercepted gibberish.</li>
        <li><strong>Known-plaintext</strong> — you know (or can guess) part of the message, called a <strong>crib</strong>. OP-01 starts like this: beacons always begin with ${code("'N'")}.</li>
        <li><strong>Chosen-plaintext</strong> — you can make the system encrypt messages <em>you</em> choose. OP-05 works like this.</li>
        <li><strong>Side-channel</strong> — you measure time, power or errors from the device itself (OP-09, OP-21).</li>
      </ul>
      <p>A cipher is "broken" when you can find the key (or the message) with <strong>much less work than trying every key</strong>. Every operation in this game is a real example of that.</p>
      <p class="highlight"><strong>Ethics:</strong> attack only systems you own or have written permission to test (CTFs, bug bounties, your own lab). Real cryptanalysts publish and disclose responsibly.</p>
    `,
    rigour: `
      <p>A symmetric cipher is a pair of algorithms ${code('Enc : K × M → C')}, ${code('Dec : K × C → M')} with ${code('Dec(k, Enc(k, m)) = m')} for all keys ${code('k ∈ K')}. Kerckhoffs: security must rest on ${code('k')} alone.</p>
      <p>Attack models, from weakest to strongest adversary: ciphertext-only (COA), known-plaintext (KPA), chosen-plaintext (CPA), chosen-ciphertext (CCA), plus physical/side-channel models. A <em>break</em> is any key- or message-recovery (or distinguishing) algorithm whose cost is significantly below exhaustive search ${code('|K|')}.</p>
    `,
    links: ['numbers', 'complexity', 'xor', 'modes'],
    sandbox: 'whatis',
    checks: [
      { q: "You know a message starts with 'N' and you have the ciphertext. Which attack model is that? (type: ciphertext-only, known-plaintext or chosen-plaintext)", answer: ['known-plaintext', 'known plaintext', 'kpa'], explain: 'Knowing part of the plaintext (a crib) is a known-plaintext attack.' },
      { q: 'By Kerckhoffs’s principle, which single thing must stay secret? (one word)', answer: ['key', 'the key'], explain: 'Assume the enemy knows the whole algorithm. Only the key is secret.' }
    ]
  },

  numbers: {
    id: 'numbers',
    tier: 'ACADEMY',
    title: 'Place Value: Decimal, Binary & Hex',
    source: 'ACADEMY 01 · BOOK 0 · ELEMENTS OF ARITHMETIC',
    summary: 'You already know how 365 works. Binary and hex are the same idea with a different number of fingers.',
    intuition: `
      <p>In ${code('365')}, the 3 means three hundreds, the 6 means six tens, the 5 means five ones: ${code('3·100 + 6·10 + 5·1')}. Each place is worth <strong>10 times</strong> the place to its right. That's all "base 10" means.</p>
      <p><strong>Powers are just repeated multiplication.</strong> ${code('10³ = 10·10·10 = 1000')}. ${code('2⁴ = 2·2·2·2 = 16')}. By agreement ${code('2⁰ = 1')}.</p>
      <p><strong>Binary (base 2)</strong> uses only digits 0 and 1, and each place is worth <strong>2 times</strong> the one to its right: ${code('… 128, 64, 32, 16, 8, 4, 2, 1')}. So ${code('1011₂ = 8 + 0 + 2 + 1 = 11')}. Computers use binary because a wire is either off (0) or on (1). One binary digit is a <strong>bit</strong>; eight bits are a <strong>byte</strong> (values ${code('0…255')}).</p>
      <p><strong>Hexadecimal (base 16)</strong> needs 16 digits, so after 9 it borrows letters: ${code('A=10, B=11, C=12, D=13, E=14, F=15')}. Each hex digit is exactly 4 bits, so a byte is always 2 hex digits. Programmers write ${code('0x')} in front: ${code('0x4E = 4·16 + 14 = 78')} = ${code('0100 1110₂')}.</p>
      <p class="highlight">Shortcut: to turn hex into binary, translate each hex digit into 4 bits separately. ${code('0x5A')} → ${code('5 = 0101')}, ${code('A = 1010')} → ${code('01011010')}.</p>
    `,
    rigour: `
      <p>For base ${code('b ≥ 2')}, every non-negative integer has a unique representation ${code('n = Σ dᵢ·bⁱ')} with digits ${code('0 ≤ dᵢ < b')} (proved by repeated division with remainder). Since ${code('16 = 2⁴')}, each base-16 digit corresponds bijectively to a block of 4 base-2 digits, which is why hex is a lossless shorthand for bit strings.</p>
      <p>A ${code('w')}-bit word represents ${code('{0, …, 2ʷ − 1}')}; there are exactly ${code('2ʷ')} of them.</p>
    `,
    links: ['ascii', 'bits', 'complexity'],
    sandbox: 'numbers',
    checks: [
      { q: 'What is binary 1101 in ordinary decimal?', answer: 13, explain: '8 + 4 + 0 + 1 = 13.' },
      { q: 'What is 0x1F in decimal?', answer: 31, explain: '1·16 + F(15) = 31.' },
      { q: 'How many different values can one byte (8 bits) hold?', answer: 256, explain: '2⁸ = 256 (the values 0…255).' }
    ]
  },

  ascii: {
    id: 'ascii',
    tier: 'ACADEMY',
    title: 'Letters Are Numbers (ASCII)',
    source: 'ACADEMY 02 · CHARACTER ENCODING',
    summary: 'Every letter you type is stored as a number. Know the table and text becomes arithmetic.',
    intuition: `
      <p>A computer can only store numbers, so everyone agreed on a lookup table called <strong>ASCII</strong>: ${code("'A' = 65")}, ${code("'B' = 66")}, …, ${code("'Z' = 90")}; lowercase ${code("'a' = 97")} … ${code("'z' = 122")}; digits ${code("'0' = 48")} … ${code("'9' = 57")}; space ${code('= 32')}.</p>
      <p>So the word ${code('"NODE"')} is really the bytes ${code('78, 79, 68, 69')} — in hex ${code('4E 4F 44 45')}. Encryption scrambles these numbers; decryption gets the numbers back, and the table turns them into letters again.</p>
      <p><strong>Why cryptanalysts care:</strong> real messages are full of predictable bytes (headers, spaces, common letters). If you know a ciphertext byte came from ${code("'N'")}, you know the number 78 went in. That single fact cracks OP-01.</p>
      <p>In Python: ${code("ord('N')")} gives ${code('78')}, and ${code('chr(78)')} gives ${code("'N'")}.</p>
    `,
    rigour: `
      <p>ASCII is a fixed injection from 128 characters into ${code('{0, …, 127}')} (7 bits, stored in bytes). UTF-8 extends it: every ASCII character is encoded as the same single byte, so ASCII cribs remain valid in modern UTF-8 traffic.</p>
      <p>Natural-language plaintext has very low entropy (≈1–1.5 bits per character for English versus 8 bits per byte stored) — the redundancy that every known-plaintext and statistical attack exploits.</p>
    `,
    links: ['numbers', 'xor', 'python'],
    sandbox: 'ascii',
    checks: [
      { q: "What number is the letter 'C'? (A = 65)", answer: 67, explain: "A=65, B=66, C=67." },
      { q: "What is 'N' in hex? (it is 78 in decimal)", answer: ['0x4e', '4e'], explain: '78 = 4·16 + 14 → 0x4E.' }
    ]
  },

  python: {
    id: 'python',
    tier: 'ACADEMY',
    title: 'Python for Cryptanalysts (15 min)',
    source: 'ACADEMY 03 · REAL PYTHON 3',
    summary: 'Seven ideas — variables, printing, lists, loops, if, functions, bit operators — are enough to write real attacks.',
    intuition: `
      <p>Everything you write in the PYTHON 3 tab is ordinary Python 3, the language most working cryptanalysts use. You only need a few ideas:</p>
      <ul>
        <li><strong>Variables</strong> name a value: ${code('key = 90')}. Hex works too: ${code('key = 0x5A')}.</li>
        <li><strong>print</strong> shows a value: ${code('print(key, hex(key))')} → ${code('90 0x5a')}.</li>
        <li><strong>Lists</strong> hold many values: ${code('cipher = [20, 21, 30]')}. ${code('cipher[0]')} is the first one (counting starts at 0). ${code('len(cipher)')} is how many.</li>
        <li><strong>Loops</strong> repeat work: ${code('for k in range(256):')} runs the indented lines with ${code('k = 0, 1, …, 255')}. That is brute force in one line.</li>
        <li><strong>if</strong> decides: ${code('if score == 100:')} — note ${code('==')} compares, ${code('=')} assigns.</li>
        <li><strong>Functions</strong> package steps: ${code('def double(x): return 2 * x')}.</li>
        <li><strong>Number operators</strong>: ${code('+ - *')} as usual, ${code('a // b')} whole-number division, ${code('a % b')} the remainder, ${code('a ** b')} power, ${code('pow(a, b, n)')} power-with-remainder.</li>
        <li><strong>Bit operators</strong>: ${code('a ^ b')} XOR (<em>not</em> power!), ${code('a & b')} AND (keep bits where both are 1), ${code('a | b')} OR, ${code('a << n')} shift left (×2ⁿ), ${code('a >> n')} shift right.</li>
      </ul>
      <p class="highlight">Indentation (4 spaces) is part of the language: it shows which lines belong inside a loop, if, or function. Try the presets below, then change them.</p>
    `,
    rigour: `
      <p>Python integers are arbitrary-precision and ${code('%')} / ${code('//')} follow floor semantics: ${code('-7 % 3 == 2')} and ${code('-7 // 3 == -3')} — the remainder takes the sign of the divisor. This matches the mathematical ${code('mod n')} used in cryptography (other languages like C or JavaScript return ${code('-1')}).</p>
      <p>NULLSPACE runs a fast sandboxed subset of Python 3 in your browser (assignments, ${code('for/while/if/def')}, comprehensions, f-strings, tuple unpacking, ${code('pow(a, b, m)')} including modular inverses with ${code('b = -1')}). Integers above ${code('2⁵³')} are not exact here — use real CPython or SageMath for full-size keys.</p>
    `,
    links: ['ascii', 'complexity', 'xor', 'modn'],
    sandbox: 'python',
    checks: [
      { q: 'In Python, what does 17 % 5 print?', answer: 2, explain: '17 = 3·5 + 2, the remainder is 2.' },
      { q: 'In Python, what does 6 ^ 3 print? (careful: ^ is XOR)', answer: 5, explain: '110 XOR 011 = 101 = 5. Power would be 6 ** 3 = 216.' },
      { q: 'How many times does the body of  for k in range(256):  run?', answer: 256, explain: 'range(256) yields 0, 1, …, 255 — that is 256 values.' }
    ]
  },

  complexity: {
    id: 'complexity',
    tier: 'ACADEMY',
    title: 'Counting Guesses: Brute Force & 2ⁿ',
    source: 'ACADEMY 04 · COMPLEXITY',
    summary: 'Each extra key bit doubles the work. That doubling is the entire reason cryptography works — and the yardstick for every attack.',
    intuition: `
      <p>An ${code('n')}-bit key has ${code('2ⁿ')} possible values. Trying them all is <strong>brute force</strong>. An 8-bit key: 256 tries, instant. A 64-bit key at a billion tries per second: about <strong>585 years</strong>. A 128-bit key: about ${code('10²²')} years — a trillion times the age of the universe.</p>
      <p>So real attacks never try every key. They find a <strong>shortcut</strong> that splits or shrinks the search:</p>
      <ul>
        <li><strong>Divide and conquer</strong> (OP-02): two 8-bit problems cost ${code('256 + 256 = 512')}, not ${code('256 × 256 = 65,536')}. Adding beats multiplying.</li>
        <li><strong>Square-root tricks</strong> (OP-11): meet in the middle and ${code('N')} work becomes about ${code('√N')}.</li>
        <li><strong>Math that removes the key</strong> (OP-04, OP-12): one equation, one step.</li>
      </ul>
      <p>Cryptographers write cost as <strong>big-O</strong>: ${code('O(2ⁿ)')} means "grows like 2ⁿ", ${code('O(√N)')} like the square root. And they measure security in bits: "80-bit security" means the best attack costs about ${code('2⁸⁰')} operations.</p>
    `,
    rigour: `
      <p>Exhaustive search over ${code('K = {0,1}ⁿ')} costs ${code('2ⁿ')} trials worst case, ${code('2ⁿ⁻¹')} on average. If ${code('k = (k₀, k₁)')} and a test for ${code('k₀')} exists independently of ${code('k₁')}, cost drops from ${code('2^{|k₀|+|k₁|}')} to ${code('2^{|k₀|} + 2^{|k₁|}')}. Generic collision/meet-in-the-middle algorithms achieve ${code('O(√N)')} time for discrete logs (BSGS, Pollard rho), the birthday bound for hash collisions.</p>
      <p>A primitive has ${code('λ')}-bit security if every known attack costs at least ${code('2^λ')} operations (time × data trade-offs included).</p>
    `,
    links: ['numbers', 'stream', 'bsgs', 'python'],
    sandbox: 'complexity',
    checks: [
      { q: 'How many keys does a 10-bit key have?', answer: 1024, explain: '2¹⁰ = 1024.' },
      { q: 'Two independent 8-bit key bytes, attacked one at a time: how many guesses in total (worst case)?', answer: 512, explain: '256 + 256 = 512 instead of 65,536.' },
      { q: 'Adding one bit to a key multiplies brute-force work by what number?', answer: 2, explain: 'Each extra bit doubles the number of keys.' }
    ]
  },

  modn: {
    id: 'modn',
    tier: 'ACADEMY',
    title: 'Remainders & Clock Arithmetic (mod n)',
    source: 'ACADEMY 05 · BOOK 0 · DIVISION WITH REMAINDER',
    summary: 'Divide, keep only the remainder. Do arithmetic on a clock with n hours. Almost all public-key cryptography lives here.',
    intuition: `
      <p>Primary school division: ${code('17 ÷ 5 = 3 remainder 2')}, because ${code('17 = 3·5 + 2')}. Mathematicians write the remainder as ${code('17 mod 5 = 2')}.</p>
      <p><strong>Picture a clock with n hours</strong> labelled ${code('0 … n−1')}. Counting past the top wraps around. A normal clock is mod 12: 10 o'clock plus 5 hours is 3 o'clock, because ${code('15 mod 12 = 3')}. Days of the week are mod 7.</p>
      <p>The magic: you can reduce <em>at any time</em> and the answer is the same. ${code('(17 + 9) mod 5')} = ${code('(2 + 4) mod 5 = 1')}. Same for multiplying. This keeps numbers small even when the real numbers would be astronomically large.</p>
      <p><strong>Negative numbers</strong> walk backwards around the clock: ${code('−3 mod 7 = 4')} (three hours before 0 on a 7-hour clock is 4). Python's ${code('%')} does this correctly.</p>
      <p>We write ${code('a ≡ b (mod n)')} — "a and b land on the same hour" — when they have the same remainder. ${code('17 ≡ 2 (mod 5)')}.</p>
      <p class="highlight">Computer words are clocks too: a byte is a clock with 256 hours. See <em>Clock Arithmetic (mod 2ʷ)</em>.</p>
    `,
    rigour: `
      <p><strong>Division algorithm:</strong> for integers ${code('a')} and ${code('n > 0')} there are unique ${code('q, r')} with ${code('a = qn + r')}, ${code('0 ≤ r < n')}; define ${code('a mod n = r')}. Congruence ${code('a ≡ b (mod n)')} ⇔ ${code('n | (a − b)')} is an equivalence relation compatible with ${code('+')} and ${code('·')}, so ${code('ℤ/nℤ = {0, …, n−1}')} is a commutative ring.</p>
    `,
    links: ['mod', 'primes', 'gcd', 'modpow', 'crt'],
    sandbox: 'modn',
    checks: [
      { q: 'What is 29 mod 6?', answer: 5, explain: '29 = 4·6 + 5.' },
      { q: 'What is −2 mod 5?', answer: 3, explain: 'Two steps backwards from 0 on a 5-hour clock lands on 3 (−2 + 5 = 3).' },
      { q: 'What is (123 × 456) mod 10? (hint: reduce first)', answer: 8, explain: 'Only last digits matter mod 10: 3 × 6 = 18 → 8.' }
    ]
  },

  primes: {
    id: 'primes',
    tier: 'ACADEMY',
    title: 'Primes & Factoring',
    source: 'ACADEMY 06 · NUMBER THEORY',
    summary: 'Multiplying two primes is instant. Undoing it is the hard problem RSA is built on.',
    intuition: `
      <p>A <strong>prime</strong> is a whole number above 1 that only divides by 1 and itself: ${code('2, 3, 5, 7, 11, 13, …')}. Every other number breaks into primes in exactly one way: ${code('60 = 2·2·3·5')}, ${code('91 = 7·13')}.</p>
      <p><strong>The one-way street:</strong> multiplying ${code('3557 × 3571 = 12,702,047')} takes a second. Starting from ${code('12,702,047')} and finding the two primes means testing divisors one by one. For the 600-digit numbers used in real RSA, nobody on Earth knows how to do it in reasonable time.</p>
      <p>To test if ${code('N')} is prime by hand you only need to try divisors up to ${code('√N')}: if ${code('N = a·b')}, one of the two is at most ${code('√N')}.</p>
      <p class="highlight">Attacks never factor big numbers head-on. They exploit <em>mistakes</em>: primes chosen too close together (OP-16), a computation glitch (OP-12), or reused structure.</p>
    `,
    rigour: `
      <p><strong>Fundamental theorem of arithmetic:</strong> every integer ${code('n > 1')} has a unique factorisation into primes up to order. There are infinitely many primes (Euclid), and about ${code('N / ln N')} of them below ${code('N')} (prime number theorem). Trial division costs ${code('O(√N)')}; the best general method, the number field sieve, is sub-exponential, ${code('exp(O((ln N)^{1/3}(ln ln N)^{2/3}))')} — which is why RSA moduli must be ≥ 2048 bits.</p>
    `,
    links: ['modn', 'gcd', 'pubkey', 'rsa'],
    sandbox: 'primes',
    checks: [
      { q: 'Is 51 prime? If not, type its smallest prime factor (else type 51).', answer: 3, explain: '51 = 3 · 17.' },
      { q: 'To check whether 97 is prime, up to which whole number do you need to test divisors? (⌊√97⌋)', answer: 9, explain: '√97 ≈ 9.85, so testing 2…9 suffices (97 is prime).' }
    ]
  },

  gcd: {
    id: 'gcd',
    tier: 'ACADEMY',
    title: 'GCD & Euclid’s Algorithm',
    source: 'ACADEMY 07 · OLDEST ALGORITHM IN USE',
    summary: 'The biggest number dividing both a and b — found in a handful of steps, even for 600-digit numbers.',
    intuition: `
      <p>The <strong>greatest common divisor</strong> ${code('gcd(48, 18)')} is the biggest number that divides both: 6.</p>
      <p><strong>Euclid's trick (c. 300 BC):</strong> anything that divides both 48 and 18 also divides their difference, and therefore the remainder ${code('48 mod 18 = 12')}. So ${code('gcd(48, 18) = gcd(18, 12)')}. Repeat:</p>
      <div class="eq-box">gcd(48, 18) → gcd(18, 12) → gcd(12, 6) → gcd(6, 0) = 6</div>
      <p>When the remainder hits 0, the other number is the answer. The numbers shrink fast — at least halving every two steps — so this works instantly even on gigantic numbers.</p>
      <p><strong>Why cryptanalysts love it:</strong> if two RSA numbers secretly share a prime, ${code('gcd')} pulls it out without factoring anything. That is exactly the fault attack in OP-12, and it found real weak keys on the internet in 2012.</p>
      <p>Two numbers with ${code('gcd = 1')} are called <strong>coprime</strong>.</p>
    `,
    rigour: `
      <p>For ${code('a ≥ b > 0')}: ${code('gcd(a, b) = gcd(b, a mod b)')} since the common divisors of ${code('(a, b)')} and ${code('(b, a − qb)')} coincide. Lamé: the number of steps is ${code('O(log b)')}. The <strong>extended</strong> algorithm also returns integers ${code('x, y')} with ${code('ax + by = gcd(a, b)')} (Bézout) — the key to modular inverses.</p>
    `,
    links: ['primes', 'modinv', 'bellcore', 'rsa'],
    sandbox: 'gcd',
    checks: [
      { q: 'gcd(84, 36) = ?', answer: 12, explain: '84 mod 36 = 12; 36 mod 12 = 0 → 12.' },
      { q: 'gcd(17, 5) = ?', answer: 1, explain: '17 mod 5 = 2, 5 mod 2 = 1, 2 mod 1 = 0 → 1. They are coprime.' }
    ]
  },

  modinv: {
    id: 'modinv',
    tier: 'ACADEMY',
    title: 'Dividing on a Clock: Modular Inverses',
    source: 'ACADEMY 08 · EXTENDED EUCLID',
    summary: 'On a clock you cannot write fractions, but you can find the number that undoes a multiplication.',
    intuition: `
      <p>Ordinary division by 3 means multiplying by ${code('1/3')}, the number that turns 3 back into 1. On a clock we look for a <em>whole</em> number that does the same job.</p>
      <p>Mod 7: ${code('3 × 5 = 15 = 2·7 + 1')}, so ${code('3 × 5 ≡ 1 (mod 7)')}. Therefore <strong>5 is "one third" on a 7-hour clock</strong>. We write ${code('3⁻¹ ≡ 5 (mod 7)')}.</p>
      <p>To "divide by 3" mod 7, multiply by 5: ${code('6 ÷ 3 ≡ 6 × 5 = 30 ≡ 2 (mod 7)')}. Check: ${code('2 × 3 = 6')}. ✓</p>
      <p>An inverse exists exactly when ${code('gcd(a, n) = 1')}. Mod a prime, every non-zero number has one. For small clocks you can just try all candidates; for big ones the <strong>extended Euclid</strong> algorithm finds it instantly. In Python: ${code('pow(3, -1, 7)')} → ${code('5')}.</p>
      <p class="highlight">Every signature attack (OP-17, OP-23) and every RSA key is built from modular division.</p>
    `,
    rigour: `
      <p>${code('a')} is invertible in ${code('ℤ/nℤ')} ⇔ ${code('gcd(a, n) = 1')}: Bézout gives ${code('ax + ny = 1')}, hence ${code('ax ≡ 1 (mod n)')}. The units form the group ${code('(ℤ/nℤ)*')} of order ${code('φ(n)')} (Euler's totient). For prime ${code('p')}, ${code('ℤ/pℤ = 𝔽_p')} is a field and Fermat's little theorem gives ${code('a⁻¹ ≡ a^{p−2} (mod p)')}.</p>
    `,
    links: ['gcd', 'modn', 'modpow', 'signatures', 'pubkey'],
    sandbox: 'modinv',
    checks: [
      { q: 'What is the inverse of 2 mod 9? (the x with 2·x ≡ 1 mod 9)', answer: 5, explain: '2 · 5 = 10 ≡ 1 (mod 9).' },
      { q: 'What is 4⁻¹ mod 11?', answer: 3, explain: '4 · 3 = 12 ≡ 1 (mod 11).' },
      { q: 'Does 6 have an inverse mod 9? (yes / no)', answer: ['no', 'n'], explain: 'gcd(6, 9) = 3 ≠ 1, so no inverse exists.' }
    ]
  },

  modpow: {
    id: 'modpow',
    tier: 'ACADEMY',
    title: 'Powers on a Clock & One-Way Functions',
    source: 'ACADEMY 09 · DISCRETE LOGARITHMS',
    summary: 'Computing gˣ mod p is fast. Going backwards — finding x — is the discrete logarithm problem.',
    intuition: `
      <p>Take powers of 3 on a 7-hour clock: ${code('3¹=3, 3²=9≡2, 3³≡6, 3⁴≡4, 3⁵≡5, 3⁶≡1')}, then it repeats. The powers <strong>hop around the clock in a scrambled order</strong> and visit every hour exactly once. 3 is called a <strong>generator</strong> mod 7.</p>
      <p><strong>Fast forwards (square-and-multiply):</strong> to get ${code('3¹³ mod 7')}, write 13 in binary ${code('1101 = 8 + 4 + 1')}. Square repeatedly: ${code('3¹=3, 3²≡2, 3⁴≡4, 3⁸≡2')}. Multiply the needed ones: ${code('3⁸·3⁴·3¹ ≡ 2·4·3 = 24 ≡ 3')}. Even a 600-digit exponent needs only about 4000 squarings.</p>
      <p><strong>Slow backwards:</strong> given ${code('h = 68')}, ${code('g = 5')}, ${code('p = 97')}, which ${code('x')} makes ${code('5ˣ mod 97 = 68')}? There's no pattern to follow — you basically have to search. That's the <strong>discrete logarithm problem</strong> (the answer is 61; OP-11 shows a √ shortcut).</p>
      <p class="highlight">Easy forwards + hard backwards = a one-way function. Diffie–Hellman key exchange, DSA, and (with curves instead of clocks) all elliptic-curve crypto rely on it.</p>
    `,
    rigour: `
      <p>Square-and-multiply computes ${code('gˣ mod p')} in ${code('O(log x)')} multiplications. For prime ${code('p')}, ${code('(ℤ/pℤ)*')} is cyclic of order ${code('p − 1')}; a generator ${code('g')} has ${code('{gˣ}')} = all non-zero residues, and ${code('g^{p−1} ≡ 1')} (Fermat). The DLP: given ${code('g, h')}, find ${code('x')} with ${code('gˣ ≡ h')}. Generic algorithms cost ${code('Θ(√q)')} for the largest prime factor ${code('q')} of the group order — the reason for Pohlig–Hellman (OP-19).</p>
    `,
    links: ['modn', 'modinv', 'bsgs', 'pohlig', 'pubkey'],
    sandbox: 'modpow',
    checks: [
      { q: 'Compute 2⁵ mod 7.', answer: 4, explain: '2⁵ = 32 = 4·7 + 4.' },
      { q: 'Using 3¹=3, 3²≡2, 3⁴≡4 (mod 7): what is 3⁶ mod 7? (6 = 4 + 2)', answer: 1, explain: '3⁴ · 3² ≡ 4 · 2 = 8 ≡ 1.' },
      { q: 'Mod 7, which x in 1…6 gives 3ˣ ≡ 6?', answer: 3, explain: '3³ = 27 = 3·7 + 6.' }
    ]
  },

  crt: {
    id: 'crt',
    tier: 'ACADEMY',
    title: 'The Chinese Remainder Theorem',
    source: 'ACADEMY 10 · SUN ZI (c. 3RD CENTURY)',
    summary: 'Know a secret’s remainder on several small clocks and you know it on the big clock.',
    intuition: `
      <p>A 3rd-century puzzle: "A number leaves remainder 2 when divided by 3, and 3 when divided by 5. What is it?" Walk along the numbers with remainder 3 mod 5 — ${code('3, 8, 13, …')} — and stop at the first with remainder 2 mod 3: <strong>8</strong>.</p>
      <p>And it's the <em>only</em> answer between 0 and 14 (= 3·5 − 1). Two small clocks (3 and 5 hours) together pin down one hour on a 15-hour clock — as long as the small clocks share no common factor.</p>
      <p><strong>Why attackers care:</strong> a big secret is hard to find directly, but its remainders on small clocks can each be found cheaply — then CRT glues them together. OP-19 (Pohlig–Hellman), OP-20 (Håstad), OP-24 (invalid curves) and the CRT-RSA fault (OP-12) all use this.</p>
    `,
    rigour: `
      <p>If ${code('m₁, …, m_k')} are pairwise coprime and ${code('M = Π mᵢ')}, the map ${code('x ↦ (x mod m₁, …, x mod m_k)')} is a ring isomorphism ${code('ℤ/Mℤ ≅ Π ℤ/mᵢℤ')}. Explicitly ${code('x ≡ Σ rᵢ·Mᵢ·(Mᵢ⁻¹ mod mᵢ) (mod M)')} with ${code('Mᵢ = M/mᵢ')}.</p>
    `,
    links: ['modn', 'modinv', 'pohlig', 'hastad', 'bellcore'],
    sandbox: 'crt',
    checks: [
      { q: 'Find x in 0…20 with x ≡ 1 (mod 3) and x ≡ 6 (mod 7).', answer: 13, explain: 'Numbers ≡ 6 mod 7: 6, 13, 20. 13 = 4·3 + 1. ✓' },
      { q: 'Remainders mod 4 and mod 9 determine x uniquely up to which number?', answer: 36, explain: '4 and 9 are coprime, so x is unique mod 4·9 = 36.' }
    ]
  },

  groups: {
    id: 'groups',
    tier: 'ACADEMY',
    title: 'Groups & Subgroups: The Shape of Clock Arithmetic',
    source: 'ACADEMY 11 · LAGRANGE (1771) · POHLIG–HELLMAN (1978)',
    summary: 'Multiplying on a prime clock always lands you back on the clock. That tidy structure — a group — decides how many steps a discrete log can hide in.',
    intuition: `
      <p>Take the non-zero hours of a 7-hour clock, ${code('{1, 2, 3, 4, 5, 6}')}, and multiply them mod 7. Three things are always true, and you have already met each one:</p>
      <ul>
        <li><strong>Closure:</strong> the answer is again one of ${code('1…6')} (a product of non-zero numbers mod a prime is never 0). Example ${code('3 · 5 = 15 ≡ 1')}.</li>
        <li><strong>Identity:</strong> multiplying by ${code('1')} changes nothing.</li>
        <li><strong>Inverses:</strong> every element has a partner that multiplies to 1 — ${code('3 · 5 ≡ 1')}, so ${code('3⁻¹ = 5')} (see <em>Modular Inverses</em>).</li>
      </ul>
      <p>A set with an operation obeying these rules (plus the harmless "brackets don't matter" rule) is a <strong>group</strong>. That's all the word means. Its <strong>size</strong> here is ${code('6 = p − 1')}.</p>
      <p><strong>Order of an element.</strong> Keep multiplying by 2: ${code('2, 4, 8 ≡ 1')} — back to 1 after 3 steps, so 2 has <strong>order 3</strong>. Powers of 3 take all 6 steps (${code('3, 2, 6, 4, 5, 1')}): order 6, a generator. And 6 has order 2, since ${code('6² = 36 ≡ 1')}.</p>
      <p><strong>Subgroups.</strong> The powers of 2, ${code('{1, 2, 4}')}, form a little group of their own: multiply any two and you stay inside. That's a <strong>subgroup</strong> — a smaller cycle living inside the big clock.</p>
      <p class="highlight"><strong>Lagrange's theorem:</strong> the size of a subgroup always divides the size of the group. So the order of every element divides ${code('p − 1')}. Mod 7 the only possible orders are 1, 2, 3 and 6 — never 4 or 5. (It also explains Fermat: ${code('g^{p−1} ≡ 1')} for every ${code('g')}.)</p>
      <p><strong>Why Pohlig–Hellman works.</strong> Suppose ${code('3ˣ ≡ 6 (mod 7)')}. The group size ${code('6 = 2 · 3')} is made of small primes ("smooth"). Raise both sides to ${code('6/2 = 3')}: that pushes everything into the size-2 subgroup, where ${code('6³ ≡ 6')} and ${code('(3³)^{x mod 2} = 6^{x mod 2}')}, so ${code('x mod 2 = 1')}. Raise to ${code('6/3 = 2')} instead: ${code('6² ≡ 1')}, so ${code('x mod 3 = 0')}. CRT glues them: ${code('x = 3')}, and indeed ${code('3³ = 27 ≡ 6')}. Each small subgroup is a tiny search; you never search the whole clock. If ${code('p − 1')} has a <em>huge</em> prime factor, there is no small subgroup to hide in — which is why real Diffie–Hellman groups are chosen that way (OP-19, OP-24).</p>
    `,
    rigour: `
      <p>A group ${code('(G, ·)')} is a set with an associative operation, an identity ${code('e')} and inverses. For prime ${code('p')}, ${code('(ℤ/pℤ)*')} is a cyclic group of order ${code('p − 1')}. The order ${code('ord(g)')} is the least ${code('k ≥ 1')} with ${code('gᵏ = e')}; ${code('⟨g⟩')} is a subgroup of size ${code('ord(g)')}.</p>
      <p><strong>Lagrange:</strong> for a subgroup ${code('H ≤ G')} of a finite group, ${code('|H|')} divides ${code('|G|')} (the cosets of ${code('H')} partition ${code('G')} into equal pieces). Hence ${code('ord(g) | |G|')}. In a cyclic group of order ${code('n')} there is exactly one subgroup for each divisor ${code('d | n')}, and it has ${code('φ(d)')} generators.</p>
      <p><strong>Pohlig–Hellman:</strong> if ${code('n = |⟨g⟩| = Π qᵢ^{eᵢ}')}, then ${code('h^{n/qᵢ^{eᵢ}} = (g^{n/qᵢ^{eᵢ}})^{x}')} lives in the subgroup of order ${code('qᵢ^{eᵢ}')}, giving ${code('x mod qᵢ^{eᵢ}')}; CRT recovers ${code('x mod n')}. Cost ${code('O(Σ eᵢ(log n + √qᵢ))')} — governed by the <em>largest</em> prime factor, not by ${code('n')}.</p>
    `,
    links: ['modpow', 'modinv', 'crt', 'pohlig', 'ecc', 'bsgs'],
    sandbox: 'groups',
    checks: [
      { q: 'Mod 11, what is the order of 3? (the smallest k ≥ 1 with 3ᵏ ≡ 1)', answer: 5, explain: '3, 9, 27 ≡ 5, 15 ≡ 4, 12 ≡ 1 — back to 1 after 5 steps. (5 divides 10 = p − 1, as Lagrange promises.)' },
      { q: 'Mod 13 the group has 12 elements. Which of 4, 5, 6 can NOT be the order of any element?', answer: 5, explain: 'Element orders must divide 12. 4 and 6 do; 5 does not.' },
      { q: 'p = 31, so p − 1 = 30 = 2 · 3 · 5. In Pohlig–Hellman, what is the size of the largest prime-order subgroup you must search?', answer: 5, explain: 'The prime factors are 2, 3 and 5; the biggest sub-search is in the subgroup of order 5.' }
    ]
  },

  roots: {
    id: 'roots',
    tier: 'ACADEMY',
    title: 'Squares, Square Roots & Cube Roots',
    source: 'ACADEMY 12 · INTEGER ROOTS',
    summary: 'Undoing a square or cube on whole numbers — the step that finishes Fermat’s and Håstad’s attacks.',
    intuition: `
      <p>${code('7² = 49')}, so the square root ${code('√49 = 7')}. ${code('11³ = 1331')}, so the cube root is 11. On ordinary whole numbers (no clock!) roots are <strong>easy</strong>.</p>
      <p>For numbers that aren't perfect squares, the <strong>integer square root</strong> rounds down: ${code('isqrt(1000) = 31')} because ${code('31² = 961 ≤ 1000 < 1024 = 32²')}.</p>
      <p>How to find one: guess and halve the gap (binary search) — each step doubles your precision, so even 600-digit numbers need only ~2000 steps.</p>
      <p><strong>Difference of two squares:</strong> ${code('a² − b² = (a − b)(a + b)')}. Check: ${code('10² − 3² = 91 = 7 × 13')}. Fermat used this to factor numbers whose two factors are close together (OP-16).</p>
      <p class="highlight">The contrast matters: roots on whole numbers are easy, roots <em>on a clock</em> (mod N) are as hard as factoring — that's RSA. Håstad (OP-20) wins by getting the clock out of the way.</p>
    `,
    rigour: `
      <p>${code('isqrt(n) = ⌊√n⌋')} is computable in ${code('O(log n)')} Newton or bisection steps on exact integers. Fermat: if ${code('N = pq')} with ${code('p, q')} odd and close, ${code('a = (p+q)/2')} is just above ${code('√N')} and ${code('a² − N = b²')} with ${code('b = (q−p)/2')}. Computing ${code('e')}-th roots modulo an RSA modulus is believed as hard as factoring (RSA assumption), but if ${code('mᵉ < N')} the modular root is the integer root.</p>
    `,
    links: ['primes', 'rsa', 'hastad', 'pubkey'],
    sandbox: 'roots',
    checks: [
      { q: 'isqrt(200) = ? (largest whole number whose square is ≤ 200)', answer: 14, explain: '14² = 196 ≤ 200 < 225 = 15².' },
      { q: 'Write 77 as a² − b². What is a? (77 = 7 × 11)', answer: 9, explain: 'a = (7 + 11)/2 = 9, b = 2: 81 − 4 = 77.' }
    ]
  },

  probability: {
    id: 'probability',
    tier: 'ACADEMY',
    title: 'Probability, Evidence & Logarithms',
    source: 'ACADEMY 13 · BOOK I · PROBABILITY',
    summary: 'Ciphers that are "almost random" leak a tiny bias. Probability measures it; logarithms let you add up the evidence.',
    intuition: `
      <p><strong>Probability</strong> is "how many of the possible outcomes are good, out of all equally likely outcomes". A fair coin: heads ${code('1/2 = 0.5 = 50%')}. Two heads in a row: ${code('1/2 × 1/2 = 1/4')} — independent events multiply.</p>
      <p>A good cipher should make every output bit look like a fair coin. A cryptanalyst hunts for a bit that comes up 1 with probability, say, 0.6 instead of 0.5. That gap is a <strong>bias</strong>, and with enough samples it always shows (the <strong>law of large numbers</strong>): flip a 60% coin 1000 times and you'll see about 600 heads, almost never 500.</p>
      <p><strong>Logarithms answer "which power?"</strong>: ${code('log₂(8) = 3')} because ${code('2³ = 8')}. They turn multiplication into addition: ${code('log₂(a·b) = log₂ a + log₂ b')}.</p>
      <p><strong>Evidence in bits:</strong> if an observation is twice as likely under "real cipher" than under "random", it's worth ${code('log₂(2) = +1')} bit of evidence for "real". Add up the bits of all observations; the sign tells you the verdict (OP-06).</p>
    `,
    rigour: `
      <p>For a finite uniform space ${code('Pr[A] = |A|/|Ω|')}; independence: ${code('Pr[A ∩ B] = Pr[A]·Pr[B]')}. For ${code('N')} independent Bernoulli(${code('p')}) samples the mean has standard deviation ${code('√(p(1−p)/N)')}, so a bias ${code('ε = p − 1/2')} becomes visible once ${code('N ≳ 1/ε²')} — the data complexity of differential and linear attacks. Bayes: posterior odds = prior odds × likelihood ratio; in log form, evidence adds: ${code('LLR = Σ log₂(P₁(xᵢ)/P₀(xᵢ))')}.</p>
    `,
    links: ['stats', 'bayes', 'carries', 'linear'],
    sandbox: 'probability',
    checks: [
      { q: 'A fair coin is flipped 3 times. Probability of 3 heads, as a fraction like 1/n: what is n?', answer: 8, explain: '1/2 · 1/2 · 1/2 = 1/8.' },
      { q: 'log₂(32) = ?', answer: 5, explain: '2⁵ = 32.' },
      { q: 'A bias of ε = 1/16 needs roughly 1/ε² samples to detect. How many?', answer: 256, explain: '(16)² = 256.' }
    ]
  },

  differences: {
    id: 'differences',
    tier: 'ACADEMY',
    title: 'Watching Differences: How Ciphers Leak',
    source: 'ACADEMY 14 · DIFFERENTIAL THINKING (BIHAM–SHAMIR 1990)',
    summary: 'Encrypt two inputs that differ in a known way and watch how the difference travels. Keys cancel; structure leaks.',
    intuition: `
      <p>Instead of studying one message, take <strong>two</strong> inputs ${code('x')} and ${code('x′')} and record how they differ: the <strong>XOR difference</strong> ${code('Δ = x ⊕ x′')}. A 1 in ${code('Δ')} marks every bit where the two inputs disagree. Example: ${code('0x5A ⊕ 0x5B = 0x01')} — they differ only in the last bit.</p>
      <p><strong>Why it's powerful: the key cancels.</strong> If both inputs are XORed with the same secret ${code('k')}: ${code('(x ⊕ k) ⊕ (x′ ⊕ k) = x ⊕ x′')}. The difference passes through the key step <em>unchanged</em>, so you can follow it without knowing the key.</p>
      <p><strong>Rotations</strong> just move the difference around: rotating ${code('0x0040')} right by 7 gives ${code('0x8000')}. <strong>Addition</strong> is the only step that can change it, because of carries — usually with probability 1/2 per active bit, but the top bit passes with probability 1 (see <em>Carries</em>).</p>
      <p><strong>Chaining rounds:</strong> if a difference survives round 1 with probability ${code('1/2')} and round 2 with ${code('1/2')}, the two-round path (a <strong>trail</strong>) survives with ${code('1/4')}. Cryptanalysts write this as weight ${code('w = −log₂ p')}: here ${code('w = 2')}. Low weight = strong leak.</p>
      <p><strong>Key recovery:</strong> run many input pairs with your chosen ${code('Δ')}. For each guess of the <em>last</em> round key, undo that last round and count how often the expected difference appears. The right guess matches far more often than wrong guesses — that's OP-05.</p>
      <p>An <strong>S-box</strong> is a small lookup table (e.g. 4 bits in → 4 bits out) used by many ciphers for non-linear mixing; its "difference table" and "linear approximation table" are what differential and linear attacks read (OP-08).</p>
    `,
    rigour: `
      <p>For a map ${code('F')}, the differential probability is ${code('DP(α → β) = Pr_x[F(x) ⊕ F(x ⊕ α) = β]')}. XOR-with-key leaves differences invariant and linear maps send ${code('α ↦ L(α)')} deterministically; modular addition has ${code('xdp⁺(α, β → γ)')} computed exactly by Lipmaa–Moriai. Under the Markov-cipher assumption a trail's probability is the product of round probabilities, ${code('w = Σ wᵢ')}. Last-round key recovery needs about ${code('c / p')} pairs for a distinguisher of probability ${code('p')}.</p>
    `,
    links: ['xor', 'carries', 'rotate', 'speck', 'sattrail', 'probability'],
    sandbox: 'differences',
    checks: [
      { q: 'What is the XOR difference of 0x5A and 0x58? (answer in hex)', answer: ['0x02', '0x2', '2'], explain: '0101 1010 ⊕ 0101 1000 = 0000 0010 = 0x02.' },
      { q: 'Both inputs are XORed with the same key k = 0x3C. Their difference was 0x10. What is it afterwards? (hex)', answer: ['0x10', '10'], explain: 'The key cancels: (x⊕k)⊕(x′⊕k) = x⊕x′ = 0x10.' },
      { q: 'A trail survives three rounds with probability 1/2 each. Its weight w = −log₂(p) is?', answer: 3, explain: 'p = 1/8, and −log₂(1/8) = 3.' }
    ]
  },

  stats: {
    id: 'stats',
    tier: 'ACADEMY',
    title: 'Averages, Noise & Correlation',
    source: 'ACADEMY 15 · SIGNAL VS. NOISE',
    summary: 'Measurements are noisy. Averaging shrinks noise; correlation measures whether two things move together.',
    intuition: `
      <p>The <strong>mean</strong> (average) of ${code('3, 5, 10')} is ${code('(3+5+10)/3 = 6')}. Real measurements — a chip's power draw, a server's response time — wobble randomly around their true value. That wobble is <strong>noise</strong>.</p>
      <p><strong>Averaging defeats noise:</strong> random wobbles cancel each other out. Average 100 measurements and the noise shrinks about 10× (the square root of 100). This is how OP-21 hears a 22-microsecond leak through network jitter.</p>
      <p><strong>Correlation</strong> (Pearson's ${code('r')}) is a single number from −1 to +1 saying how well two lists move together: ${code('+1')} perfectly in step, ${code('0')} unrelated, ${code('−1')} perfectly opposite. If your <em>prediction</em> of the chip's power for key guess ${code('k')} correlates strongly with the <em>measured</em> power, ${code('k')} is probably right (OP-09).</p>
    `,
    rigour: `
      <p>Sample mean ${code('x̄ = (1/N) Σ xᵢ')}; for i.i.d. noise of standard deviation ${code('σ')} it has standard error ${code('σ/√N')}. Pearson correlation ${code('r = Σ(xᵢ−x̄)(yᵢ−ȳ) / √(Σ(xᵢ−x̄)² Σ(yᵢ−ȳ)²)')} ∈ ${code('[−1, 1]')}, invariant under affine rescaling — so the unknown gain/offset of an oscilloscope doesn't matter in CPA.</p>
    `,
    links: ['probability', 'cpa', 'timing', 'audit'],
    sandbox: 'stats',
    checks: [
      { q: 'Mean of 4, 8, 9, 3?', answer: 6, explain: '(4+8+9+3)/4 = 24/4 = 6.' },
      { q: 'Averaging 400 noisy measurements shrinks the noise by roughly what factor?', answer: 20, explain: '√400 = 20.' }
    ]
  },

  hypothesis: {
    id: 'hypothesis',
    tier: 'ACADEMY',
    title: 'Is It Signal or Luck? Standard Deviation & Hypothesis Tests',
    source: 'ACADEMY 16 · HOW SURPRISED SHOULD YOU BE?',
    summary: 'A count that is a bit too high might be a leak — or a lucky streak. The standard deviation tells you how big “normal luck” is, and the z-score says how far past it you are.',
    intuition: `
      <p><strong>Spread.</strong> The mean tells you the centre; the <strong>standard deviation</strong> tells you how far values typically stray from it. Recipe for ${code('2, 4, 4, 4, 5, 5, 7, 9')}: the mean is 5; the distances from 5 are ${code('−3, −1, −1, −1, 0, 0, 2, 4')}; square them and average: ${code('(9+1+1+1+0+0+4+16)/8 = 4')}. That average of squares is the <strong>variance</strong>. Its square root, ${code('√4 = 2')}, is the standard deviation ${code('σ')} — back in the original units.</p>
      <p><strong>Coin flips have a known spread.</strong> Flip a coin with heads-probability ${code('p')} a total of ${code('N')} times. The heads count centres on ${code('N·p')} and wobbles by about ${code('σ = √(N·p·(1−p))')}. A fair coin flipped 100 times: expect 50, give or take ${code('√(100 · ½ · ½) = 5')}.</p>
      <p><strong>The z-score</strong> measures surprise in units of normal wobble: ${code('z = (observed − expected) / σ')}. Seeing 60 heads in 100 flips gives ${code('z = (60 − 50)/5 = 2')}. Pure luck reaches ${code('z ≥ 2')} about 2.3% of the time, and ${code('z ≥ 3')} only about 0.13% of the time.</p>
      <p><strong>How many samples to trust a bias?</strong> A bias ${code('ε')} (heads-rate ${code('½ + ε')}) adds ${code('ε·N')} extra heads, while luck wobbles by ${code('½√N')}. So ${code('z ≈ 2ε√N')}, which grows with ${code('√N')}. For ${code('ε = 1/16')}: ${code('N = 256')} gives ${code('z = 2')} (the "roughly 1/ε²" rule from the Probability primer), and ${code('N = 576')} gives ${code('z = 3')}.</p>
      <p class="highlight"><strong>The trap: testing many key guesses.</strong> If you try 256 wrong keys and call anything with ${code('z ≥ 2')} "significant", you should expect about ${code('256 × 2.3% ≈ 6')} impostors by luck alone. At ${code('z ≥ 3')} it drops to about 0.35. With 65,536 guesses even ${code('z ≥ 3')} lets through about 88 impostors — you need roughly ${code('z ≥ 4.5')}. More guesses demand a stricter bar (the "multiple comparisons" problem). This is exactly how published attacks get over-claimed — and what OP-13 asks you to catch.</p>
    `,
    rigour: `
      <p>For a random variable ${code('X')}: ${code('Var(X) = E[(X − μ)²]')}, ${code('σ = √Var(X)')}. A Binomial(${code('N, p')}) count has mean ${code('Np')} and variance ${code('Np(1−p)')}; by the central limit theorem ${code('Z = (X − Np)/√(Np(1−p))')} is approximately standard normal for large ${code('N')}.</p>
      <p>A one-sided test of ${code('H₀: p = ½')} rejects when ${code('Z ≥ z*')}; the false-positive rate is ${code('α = Pr[Z ≥ z*] = ½·erfc(z*/√2)')}. Detecting bias ${code('ε')} with threshold ${code('z*')} and power about ½ needs ${code('N ≈ (z*/(2ε))²')}. Testing ${code('m')} hypotheses gives about ${code('m·α')} false positives; the Bonferroni correction uses ${code('α/m')} per test. In key ranking, the right key must beat the maximum of ${code('m − 1')} wrong-key statistics, which grows like ${code('√(2 ln m)')} standard deviations.</p>
    `,
    links: ['probability', 'stats', 'audit', 'bayes', 'linear', 'sattrail'],
    sandbox: 'hypothesis',
    checks: [
      { q: 'A fair coin is flipped N = 400 times. Standard deviation of the heads count, √(N·p·(1−p))?', answer: 10, explain: '√(400 · ½ · ½) = √100 = 10.' },
      { q: 'Those 400 flips show 230 heads. z = (observed − expected)/σ = ?', answer: 3, explain: 'Expected 200, σ = 10, so z = (230 − 200)/10 = 3.' },
      { q: 'You test 1000 wrong key guesses, each with a 1-in-100 chance of looking “significant” by luck. How many false alarms do you expect?', answer: 10, explain: '1000 × 1/100 = 10 impostors — with no real signal anywhere.' }
    ]
  },

  walshprimer: {
    id: 'walshprimer',
    tier: 'ACADEMY',
    title: 'The Walsh–Hadamard Transform from Scratch',
    source: 'ACADEMY 17 · WALSH (1923) · HADAMARD (1893)',
    summary: 'Compare a table against every ±1 parity pattern at once. Done cleverly with “butterflies”, it costs N·log N instead of N² — the engine behind linear cryptanalysis.',
    intuition: `
      <p><strong>Parity patterns.</strong> For 2-bit inputs ${code('x = 00, 01, 10, 11')}, pick a <strong>mask</strong> ${code('a')} and write ${code('+1')} when ${code('a·x')} (the XOR of the bits of ${code('x')} picked out by ${code('a')}) is 0, and ${code('−1')} when it is 1:</p>
      <div class="eq-box">mask 00: + + + + &nbsp;|&nbsp; mask 01: + − + − &nbsp;|&nbsp; mask 10: + + − − &nbsp;|&nbsp; mask 11: + − − +</div>
      <p>On 3 bits there are 8 such patterns of length 8 (mask 111 is ${code('+ − − + − + + −')}). Each one is a "linear question": <em>does the output agree with this XOR of input bits?</em></p>
      <p><strong>The transform</strong> takes a list ${code('f')} and, for every mask, multiplies it entry-by-entry with that pattern and adds up. For ${code('f = [5, 3, 2, 4]')}: mask 00 gives ${code('5+3+2+4 = 14')}, mask 01 gives ${code('5−3+2−4 = 0')}, mask 10 gives ${code('5+3−2−4 = 2')}, mask 11 gives ${code('5−3−2+4 = 4')}. Output ${code('[14, 0, 2, 4]')}.</p>
      <p><strong>The butterfly shortcut.</strong> Instead, take neighbours in pairs and replace ${code('(a, b)')} by ${code('(a+b, a−b)')}:</p>
      <ul>
        <li>Stage 1 (pairs 1 apart): ${code('(5,3) → (8, 2)')}, ${code('(2,4) → (6, −2)')} — list ${code('[8, 2, 6, −2]')}.</li>
        <li>Stage 2 (pairs 2 apart): ${code('(8,6) → (14, 2)')}, ${code('(2,−2) → (0, 4)')} — list ${code('[14, 0, 2, 4]')}. Same answer!</li>
      </ul>
      <p>Each stage is ${code('N')} additions and there are ${code('log₂ N')} stages. For ${code('N = 2¹⁶')} that's about one million operations instead of 4.3 billion for the direct way. Do the transform twice and you get the original back, times ${code('N')}: ${code('[14,0,2,4] → [20, 12, 8, 16] = 4 · [5, 3, 2, 4]')}.</p>
      <p><strong>XOR-convolution becomes multiplication.</strong> Sums of the form "${code('Σ_y f(y)·g(x ⊕ y)')}" — which appear whenever you combine XOR-related tables — turn into a plain entry-by-entry product after the transform. Transform, multiply, transform back.</p>
      <p class="highlight">Feed in an S-box output bit as ±1 values, and the transform tells you, for <em>every</em> input mask at once, how often the output agrees with that XOR of input bits. A big value = a strong linear approximation (OP-07, OP-08). Lean proves the butterfly is correct in OP-26.</p>
    `,
    rigour: `
      <p>For ${code('f : 𝔽₂ⁿ → ℝ')}, ${code('Ŵ_f(a) = Σ_x f(x)·(−1)^{a·x}')}. In matrix form ${code('Ŵ = Hₙ f')} with ${code('Hₙ = H₁^{⊗n}')}, ${code('H₁ = [[1,1],[1,−1]]')}; the Kronecker factorisation gives the in-place butterfly with ${code('n·2ⁿ')} additions. Properties: ${code('Hₙ² = 2ⁿ I')} (inversion), Parseval ${code('Σ_a Ŵ(a)² = 2ⁿ Σ_x f(x)²')}, and the convolution theorem ${code('(f ⊛ g)^ = f̂ · ĝ')} for ${code('(f ⊛ g)(x) = Σ_y f(y)g(x ⊕ y)')}.</p>
      <p>For a Boolean ${code('F')} and output mask ${code('b')}, take ${code('f(x) = (−1)^{b·F(x)}')}: then ${code('Ŵ(a) = #agree − #disagree')}, so the LAT entry ${code('#{x : a·x = b·F(x)} − 2^{n−1} = Ŵ(a)/2')} and the correlation is ${code('Ŵ(a)/2ⁿ')}.</p>
    `,
    links: ['probability', 'complexity', 'xor', 'walsh', 'linear', 'lean'],
    sandbox: 'walshprimer',
    checks: [
      { q: 'Walsh transform of [3, 1, 0, 2]: what is the entry for mask 11 (pattern + − − +)?', answer: 4, explain: '3 − 1 − 0 + 2 = 4.' },
      { q: 'How many butterfly stages does an 8-entry transform need?', answer: 3, explain: 'log₂ 8 = 3 stages (pairs 1, 2 and 4 apart).' },
      { q: 'For N = 256 entries, how many times cheaper is N·log₂N than N²? (N² ÷ (N·log₂N))', answer: 32, explain: 'N/log₂N = 256/8 = 32.' }
    ]
  },

  vectors: {
    id: 'vectors',
    tier: 'ACADEMY',
    title: 'Vectors, Dot Products & Matrices',
    source: 'ACADEMY 18 · LINEAR ALGEBRA',
    summary: 'Arrows you can add, measure and stretch. Lattice and post-quantum cryptanalysis is geometry with arrows.',
    intuition: `
      <p>A <strong>vector</strong> is a list of numbers, pictured as an arrow: ${code('(3, 1)')} means "3 right, 1 up". Add vectors by adding matching entries: ${code('(3,1) + (1,2) = (4,3)')} — walk one arrow, then the other.</p>
      <p><strong>Length</strong> comes from Pythagoras: ${code('|(3,4)| = √(9+16) = 5')}.</p>
      <p>The <strong>dot product</strong> multiplies matching entries and adds: ${code('(3,1)·(1,2) = 3 + 2 = 5')}. It is <strong>zero exactly when the arrows are perpendicular</strong> — a 90° corner.</p>
      <p>A <strong>matrix</strong> is a grid of numbers; multiplying it by a vector takes a dot product with each row: ${code('[[2,1],[1,3]]·(1,2) = (2+2, 1+6) = (4,7)')}. A system of equations like "${code('2a + b = 4')}, ${code('a + 3b = 7')}" is just one matrix equation.</p>
      <p>A <strong>lattice</strong> is every point you can reach by adding whole-number multiples of a few basis arrows — a perfect grid of dots. Finding the <em>shortest</em> arrow in a lattice is hard in high dimensions; that is the foundation of post-quantum cryptography (OP-10, OP-22, OP-23).</p>
    `,
    rigour: `
      <p>In ${code('ℝⁿ')}, ${code('⟨u, v⟩ = Σ uᵢvᵢ = |u||v|cos θ')}. A lattice ${code('L(B) = {Bz : z ∈ ℤⁿ}')} for a basis ${code('B')}; many bases generate the same lattice (related by unimodular matrices). SVP/CVP are NP-hard under randomised reductions; LLL finds a ${code('2^{O(n)}')}-approximate shortest vector in polynomial time — enough to break many small-dimension instances.</p>
    `,
    links: ['lattice', 'lwe', 'hnp', 'linear'],
    sandbox: 'vectors',
    checks: [
      { q: 'Dot product (2, 5) · (3, −1) = ?', answer: 1, explain: '2·3 + 5·(−1) = 6 − 5 = 1.' },
      { q: 'Length of (6, 8)?', answer: 10, explain: '√(36 + 64) = √100 = 10.' },
      { q: 'Are (2, 3) and (3, −2) perpendicular? (yes / no)', answer: ['yes', 'y'], explain: '2·3 + 3·(−2) = 0, so yes.' }
    ]
  },

  matrices: {
    id: 'matrices',
    tier: 'ACADEMY',
    title: '2×2 Matrices mod q & Solving Equations',
    source: 'ACADEMY 19 · LINEAR EQUATIONS ON A CLOCK → LWE',
    summary: 'Two equations, two unknowns, on a clock: undo the matrix with one modular inverse. Add a tiny bit of noise and the same method collapses — that is Learning With Errors.',
    intuition: `
      <p><strong>Matrix × vector</strong> (from the Vectors primer): each row dots with the vector. With ${code('A = [[2,1],[1,3]]')} and secret ${code('s = (1, 2)')}: ${code('A·s = (2+2, 1+6) = (4, 7)')}. Call the result ${code('b')}. On a clock ${code('q = 97')} nothing changes here — the numbers are already small.</p>
      <p><strong>The question:</strong> given ${code('A')} and ${code('b')}, find ${code('s')}. That's two equations: ${code('2s₁ + s₂ = 4')}, ${code('s₁ + 3s₂ = 7')}.</p>
      <p><strong>Elimination (the school way).</strong> Double the second equation and subtract the first: ${code('5s₂ = 10')}. On a clock you can't "divide by 5" — you multiply by ${code('5⁻¹')}. Mod 97, ${code('5⁻¹ = 39')} (${code('5·39 = 195 = 2·97 + 1')}), so ${code('s₂ = 10·39 = 390 ≡ 2')}, then ${code('s₁ = 1')}. Gaussian elimination is just this, repeated for bigger systems.</p>
      <p><strong>The determinant</strong> ${code('det [[a,b],[c,d]] = a·d − b·c')} says whether the matrix can be undone. Here ${code('2·3 − 1·1 = 5')}. If it is ${code('0')} mod q, two equations are secretly the same and there is no unique answer.</p>
      <p><strong>The 2×2 inverse:</strong> swap the diagonal, negate the other two, multiply by ${code('det⁻¹')}:</p>
      <div class="eq-box">A⁻¹ = det⁻¹ · [[d, −b], [−c, a]] = 39 · [[3, −1], [−1, 2]] ≡ [[20, 58], [58, 78]] (mod 97)</div>
      <p>Check: ${code('A⁻¹·b = (20·4 + 58·7, 58·4 + 78·7) = (486, 778) ≡ (1, 2)')}. Secret recovered.</p>
      <p class="highlight"><strong>Now add noise.</strong> Publish ${code('b = A·s + e')} with a tiny error ${code('e = (1, 0)')}, i.e. ${code('b = (5, 7)')}. Solving the same way gives ${code('A⁻¹·(5, 7) ≡ (21, 60)')} — nowhere near ${code('(1, 2)')}. The inverse multiplied the small error by big numbers (${code('A⁻¹·e = (20, 58)')}) and smeared it over the whole clock. With hundreds of unknowns you can't simply guess the errors either. That is <strong>Learning With Errors</strong>, the problem under ML-KEM / Kyber (OP-22); lattices (OP-10, OP-23) are how you fight back.</p>
    `,
    rigour: `
      <p>Over the field ${code('𝔽_q')} (q prime), ${code('A ∈ 𝔽_q^{n×n}')} is invertible iff ${code('det A ≢ 0')}; for ${code('n = 2')}, ${code('A⁻¹ = (ad − bc)⁻¹ [[d, −b], [−c, a]]')}. Gaussian elimination solves ${code('A s = b')} in ${code('O(n³)')} field operations.</p>
      <p><strong>LWE</strong> (Regev 2005): given ${code('A ∈ 𝔽_q^{m×n}')} uniform and ${code('b = A s + e mod q')} with ${code('e')} drawn from a narrow distribution, recover ${code('s')}. Elimination returns ${code('s + A⁻¹e')}, and ${code('A⁻¹e')} is essentially uniform. Hardness reduces from worst-case lattice problems; practical attacks embed the instance into a lattice and solve a bounded-distance-decoding / unique-SVP problem (primal attack) or find short dual vectors that cancel ${code('A')} (dual attack).</p>
    `,
    links: ['vectors', 'modinv', 'modn', 'lwe', 'lattice', 'hnp'],
    sandbox: 'matrices',
    checks: [
      { q: 'Determinant of [[3, 5], [2, 7]] (a·d − b·c)?', answer: 11, explain: '3·7 − 5·2 = 21 − 10 = 11.' },
      { q: 'A = [[1, 2], [3, 4]], s = (5, 6). First entry of A·s?', answer: 17, explain: 'Row 1 · s = 1·5 + 2·6 = 17.' },
      { q: 'Does [[2, 4], [1, 2]] have an inverse mod 97? (yes / no)', answer: ['no', 'n'], explain: 'det = 2·2 − 4·1 = 0, so no inverse: the second row is just half the first.' }
    ]
  },

  pubkey: {
    id: 'pubkey',
    tier: 'ACADEMY',
    title: 'Public-Key Crypto: RSA & Diffie–Hellman',
    source: 'ACADEMY 20 · RSA (1977) · DH (1976)',
    summary: 'How two strangers agree on a secret in public, and how a lock can be public while only you hold the key.',
    intuition: `
      <p><strong>Diffie–Hellman.</strong> Alice and Bob publicly agree on a clock ${code('p = 23')} and a generator ${code('g = 5')}. Alice secretly picks ${code('a = 4')} and announces ${code('5⁴ mod 23 = 4')}. Bob secretly picks ${code('b = 3')} and announces ${code('5³ mod 23 = 10')}. Alice computes ${code('10⁴ mod 23 = 18')}; Bob computes ${code('4³ mod 23 = 18')}. Same secret, never sent! An eavesdropper sees 4 and 10 but would need a discrete log to continue.</p>
      <p><strong>RSA.</strong> Pick two primes ${code('p = 5, q = 11')}, so ${code('N = 55')}. Pick a public exponent ${code('e = 3')} and compute the private ${code('d = 27')} (because ${code('3 × 27 = 81')} leaves remainder 1 when divided by ${code('(p−1)(q−1) = 40')}).</p>
      <ul>
        <li>Encrypt ${code('m = 7')}: ${code('c = 7³ mod 55 = 343 mod 55 = 13')}.</li>
        <li>Decrypt: ${code('13²⁷ mod 55 = 7')}. ✓</li>
      </ul>
      <p>Anyone can encrypt with ${code('(N, e)')}. Computing ${code('d')} needs ${code('(p−1)(q−1)')}, which needs the factors of ${code('N')} — easy for 55, impossible for 2048-bit ${code('N')}. A <strong>signature</strong> is the reverse: only the holder of ${code('d')} can produce ${code('s = mᵈ mod N')}; everyone checks ${code('sᵉ ≡ m')}.</p>
      <p class="highlight">Every public-key op in NULLSPACE breaks one of these when it is used carelessly: close primes, small ${code('e')}, faults, or weak groups.</p>
    `,
    rigour: `
      <p><strong>RSA:</strong> ${code('N = pq')}, ${code('ed ≡ 1 (mod φ(N))')}, ${code('φ(N) = (p−1)(q−1)')}. Correctness by Euler: ${code('m^{ed} = m^{1 + kφ(N)} ≡ m (mod N)')} (for all ${code('m')}, via CRT). Textbook RSA is deterministic and malleable — real systems use OAEP/PSS padding.</p>
      <p><strong>DH:</strong> in a cyclic group ${code('⟨g⟩')} of prime order ${code('q')}, shared secret ${code('g^{ab}')}; security rests on CDH/DDH, implied broken if DLP is easy. The group order must have a large prime factor (else Pohlig–Hellman, OP-19) and received elements must be validated (else small-subgroup / invalid-curve attacks, OP-24).</p>
    `,
    links: ['modpow', 'primes', 'modinv', 'rsa', 'hastad', 'bellcore', 'bsgs'],
    sandbox: 'pubkey',
    checks: [
      { q: 'Toy RSA with N = 55, e = 3: encrypt m = 2. c = 2³ mod 55 = ?', answer: 8, explain: '2³ = 8 < 55, so c = 8. (Note: tiny m with small e never wraps — that’s the Håstad weakness!)' },
      { q: 'DH with p = 23, g = 5: if Alice’s secret is a = 2, what does she announce (5² mod 23)?', answer: 2, explain: '25 mod 23 = 2.' }
    ]
  },

  curves: {
    id: 'curves',
    tier: 'ACADEMY',
    title: 'Elliptic Curves: Adding Points',
    source: 'ACADEMY 21 · ELLIPTIC-CURVE GROUPS',
    summary: 'Points on a curve can be "added" with a chord-and-tangent rule. Repeated adding is easy; undoing it is the hard problem behind Bitcoin and TLS.',
    intuition: `
      <p>An <strong>elliptic curve</strong> is the set of points ${code('(x, y)')} satisfying ${code('y² = x³ + ax + b')}. Over real numbers it's a smooth loop-and-tail shape. Cryptography uses the same equation <strong>on a clock</strong> (mod a prime ${code('p')}), so the "curve" becomes a scatter of dots.</p>
      <p><strong>Adding points:</strong> draw a line through ${code('P')} and ${code('Q')}; it hits the curve at a third point; flip it over the x-axis — that's ${code('P + Q')}. To double a point, use the tangent line. On a clock the same formulas apply, with division done by modular inverses:</p>
      <div class="eq-box">slope λ = (y₂ − y₁)/(x₂ − x₁) &nbsp;(or (3x₁² + a)/(2y₁) to double)<br/>x₃ = λ² − x₁ − x₂, &nbsp; y₃ = λ(x₁ − x₃) − y₁</div>
      <p>Example on ${code('y² = x³ + 2x + 2 (mod 17)')}: ${code('P = (5, 1)')} is on the curve (${code('125 + 10 + 2 = 137 ≡ 1')}), and ${code('P + P = (6, 3)')}. Adding ${code('P')} to itself 19 times returns to the start ("the point at infinity", the zero).</p>
      <p><strong>Scalar multiplication</strong> ${code('d·P = P + P + … + P')} is fast with double-and-add (like square-and-multiply). Getting ${code('d')} back from ${code('d·P')} is the <strong>elliptic-curve discrete log</strong>: a 256-bit curve gives about 128-bit security with tiny keys.</p>
    `,
    rigour: `
      <p>For ${code('p > 3')} and ${code('4a³ + 27b² ≢ 0')}, ${code('E(𝔽_p) ∪ {O}')} is a finite abelian group under chord-and-tangent addition with identity ${code('O')}; Hasse: ${code('|#E − (p+1)| ≤ 2√p')}. The addition formulas never use ${code('b')} — so an implementation that does not check that an input point lies on ${code('E')} silently computes on a different curve (invalid-curve attack, OP-24).</p>
    `,
    links: ['modinv', 'modpow', 'ecc', 'signatures', 'ecdsa'],
    sandbox: 'curves',
    checks: [
      { q: 'Is (5, 1) on y² = x³ + 2x + 2 mod 17? Compute x³ + 2x + 2 mod 17 for x = 5.', answer: 1, explain: '125 + 10 + 2 = 137 = 8·17 + 1. And y² = 1. ✓ On the curve.' },
      { q: 'Which curve coefficient never appears in the point-addition formulas? (a or b)', answer: ['b'], explain: 'Only a (in the doubling slope) appears — b never does. That’s the invalid-curve loophole.' }
    ]
  },

  signatures: {
    id: 'signatures',
    tier: 'ACADEMY',
    title: 'How ECDSA Signatures Work',
    source: 'ACADEMY 22 · DIGITAL SIGNATURES',
    summary: 'A signature is two numbers (r, s). The math is simple modular algebra — and one reused random number reveals everything.',
    intuition: `
      <p>Your private key is a secret number ${code('d')}. To sign a message with hash value ${code('z')}:</p>
      <ol>
        <li>Pick a fresh secret random number ${code('k')} (the <strong>nonce</strong> — "number used once").</li>
        <li>Compute the curve point ${code('k·G')}; its x-coordinate (mod ${code('n')}) is ${code('r')}.</li>
        <li>Compute ${code('s = k⁻¹ · (z + r·d) mod n')}.</li>
      </ol>
      <p>Publish ${code('(r, s)')}. Anyone with your public key can verify it, but nobody learns ${code('d')} — <em>as long as ${code('k')} stays secret and is never reused</em>.</p>
      <p><strong>A toy example mod 19</strong> (pretend ${code('r = 5')}): ${code('d = 7')}, ${code('k = 10')}, so ${code('k⁻¹ = 2')} (since ${code('10·2 = 20 ≡ 1')}). Message ${code('z₁ = 4')}: ${code('s₁ = 2·(4 + 35) = 78 ≡ 2')}. Message ${code('z₂ = 8')} with the <em>same</em> ${code('k')}: ${code('s₂ = 2·43 = 86 ≡ 10')}.</p>
      <p><strong>The catastrophe:</strong> subtract the two equations and ${code('d')} cancels: ${code('k = (z₁ − z₂)/(s₁ − s₂) = (−4)/(−8) ≡ 10')}. Then ${code('d = (s₁·k − z₁)/r = (20 − 4)/5 ≡ 7')}. Private key recovered. Sony's PS3 signing key fell exactly this way in 2010 (OP-17). Even a slightly <em>predictable</em> ${code('k')} is fatal (OP-23).</p>
    `,
    rigour: `
      <p>ECDSA over a curve with base point ${code('G')} of prime order ${code('n')}: ${code('r = x(kG) mod n')}, ${code('s = k⁻¹(z + rd) mod n')}. Verification: ${code('u₁ = zs⁻¹, u₂ = rs⁻¹')}, accept iff ${code('x(u₁G + u₂Q) ≡ r')} where ${code('Q = dG')}. The signing equation is linear in the unknowns ${code('(k, d)')}; one repeated ${code('k')} gives two equations in two unknowns, and partial knowledge of many ${code('k')} gives a Hidden Number Problem solvable by lattice reduction. Deterministic nonces (RFC 6979) remove the RNG risk.</p>
    `,
    links: ['modinv', 'curves', 'ecdsa', 'hnp'],
    sandbox: 'signatures',
    checks: [
      { q: 'Mod 19, what is the inverse of 10? (the x with 10·x ≡ 1)', answer: 2, explain: '10 · 2 = 20 ≡ 1 (mod 19).' },
      { q: 'In s = k⁻¹(z + r·d), which letter is the private key?', answer: ['d'], explain: 'd is the private key; k is the per-signature nonce.' }
    ]
  },

  hashes: {
    id: 'hashes',
    tier: 'ACADEMY',
    title: 'Hashes, MACs & Padding',
    source: 'ACADEMY 23 · SYMMETRIC BUILDING BLOCKS',
    summary: 'Fingerprints for data, keyed tags that prove a message is untouched, and the padding rules that block ciphers need.',
    intuition: `
      <p>A <strong>hash function</strong> (like SHA-256) turns any input into a fixed-size fingerprint. Change one letter and the fingerprint changes completely. It needs <em>no key</em>, and it should be infeasible to go backwards or to find two inputs with the same fingerprint (a <strong>collision</strong>). Signatures sign the hash ${code('z')} of a message, not the message itself.</p>
      <p>A <strong>MAC</strong> (message authentication code, e.g. HMAC) is a hash <em>with a secret key</em>: ${code('tag = MAC(key, message)')}. The receiver recomputes the tag and compares. Without the key, an attacker can't forge a valid tag.</p>
      <p><strong>The comparison itself can leak.</strong> Code that compares a submitted tag byte by byte and <em>stops at the first mismatch</em> answers slightly faster when the first byte is wrong than when the first three are right. Measure that time difference and you can guess the tag one byte at a time (OP-21). The fix is a <strong>constant-time</strong> compare.</p>
      <p><strong>Padding.</strong> Block ciphers eat fixed-size blocks (16 bytes for AES, 4 bytes for Speck32 in OP-15). A short message is filled up with <strong>PKCS#7</strong> padding: if 3 bytes are missing, append three bytes each worth ${code('0x03')}. The receiver checks and strips it. If the server <em>tells</em> you whether the padding was valid, that single yes/no leaks the whole plaintext (Vaudenay's padding oracle, OP-15).</p>
      <p class="highlight">Modern rule: use authenticated encryption (AES-GCM, ChaCha20-Poly1305), which checks a MAC <em>before</em> decrypting — no padding oracle, no tampering.</p>
    `,
    rigour: `
      <p>A hash ${code('H : {0,1}* → {0,1}ⁿ')} should be preimage-, second-preimage- and collision-resistant; generic collision cost is ${code('2^{n/2}')} (birthday bound). A MAC is EUF-CMA secure if no adversary with a tagging oracle can forge a tag on a new message. Early-exit comparison leaks the length of the matching prefix through timing, reducing tag search from ${code('256^ℓ')} to ${code('256·ℓ')}. PKCS#7: append ${code('p')} copies of byte ${code('p')}, ${code('1 ≤ p ≤ b')}; a padding oracle on CBC decrypts any ciphertext with about ${code('128')} queries per byte on average.</p>
    `,
    links: ['modes', 'timing', 'signatures', 'xor'],
    sandbox: 'hashes',
    checks: [
      { q: 'PKCS#7 with 16-byte blocks: a message is 13 bytes long. What value does each padding byte have?', answer: 3, explain: '16 − 13 = 3 bytes are missing, so append 0x03 0x03 0x03.' },
      { q: 'Does a plain hash function like SHA-256 use a secret key? (yes / no)', answer: ['no', 'n'], explain: 'No — anyone can compute a hash. A MAC is the keyed version.' },
      { q: 'Secret tag A7F3. An early-exit compare checks guess A7F0 byte by byte. How many characters match before it stops?', answer: 3, explain: 'A, 7, F match; the 4th differs — so this guess runs a little longer than one that fails at the 1st character.' }
    ]
  },

  contfrac: {
    id: 'contfrac',
    tier: 'ACADEMY',
    title: 'Continued Fractions: Best Approximations',
    source: 'ACADEMY 24 · EUCLID’S QUOTIENTS · WIENER 1990',
    summary: 'Run Euclid’s GCD algorithm and keep the quotients: they unpack any fraction into its sharpest simple approximations.',
    intuition: `
      <p>Divide ${code('43')} by ${code('19')}: you get ${code('2')} with remainder ${code('5')}, so ${code('43/19 = 2 + 5/19 = 2 + 1/(19/5)')}. Keep flipping the leftover fraction:</p>
      <div class="eq-box">43/19 = 2 + 1 / (3 + 1 / (1 + 1/4)) &nbsp;→&nbsp; written [2; 3, 1, 4]</div>
      <p>Notice those numbers ${code('2, 3, 1, 4')} are literally the <strong>quotients from Euclid's GCD algorithm</strong> on ${code('(43, 19)')}!</p>
      <p>Stop the stack early and simplify back to an ordinary fraction — these are the <strong>convergents</strong>: ${code('2/1 = 2')}, ${code('7/3 ≈ 2.333')}, ${code('9/4 = 2.25')}, ${code('43/19 ≈ 2.263')}. Each convergent is the <em>closest possible</em> approximation with a denominator that small, bouncing above and below the true value.</p>
      <p class="highlight"><strong>Why cryptanalysts care:</strong> if an RSA public key ${code('e/N')} sits extremely close to a hidden simple fraction ${code('k/d')} (because the secret exponent ${code('d')} was chosen too small), Legendre's theorem guarantees ${code('k/d')} shows up directly in the list of convergents (OP-28 Wiener's attack)!</p>
    `,
    rigour: `
      <p>Every rational ${code('a/b')} has a finite simple continued fraction ${code('[q₀; q₁, …, q_m]')} produced by the Euclidean quotients. Its convergents ${code('hᵢ/kᵢ')} satisfy the recurrence ${code('hᵢ = qᵢ hᵢ₋₁ + hᵢ₋₂')}, ${code('kᵢ = qᵢ kᵢ₋₁ + kᵢ₋₂')} (with ${code('h₋₁ = 1, k₋₁ = 0')}) and alternate above and below ${code('a/b')}.</p>
      <p><strong>Legendre's theorem:</strong> if ${code('|x − p/q| < 1/(2q²)')} with ${code('gcd(p, q) = 1')}, then ${code('p/q')} is guaranteed to be a convergent of ${code('x')}. In Wiener's RSA attack, ${code('d < N^{1/4}/3')} implies ${code('|e/N − k/d| < 1/(2d²)')}, recovering ${code('d')} in ${code('O(log N)')} steps.</p>
    `,
    links: ['gcd', 'pubkey', 'wiener'],
    sandbox: 'contfrac',
    checks: [
      { q: 'Expand 43/19 as a continued fraction [q₀; q₁, q₂, q₃]. What is q₁? (43 = 2·19 + 5, then 19 ÷ 5 = ?)', answer: 3, explain: '19 = 3·5 + 4, so q₁ = 3.' },
      { q: 'Using [2; 3, 1, 4], what is the numerator of the second convergent 2 + 1/3?', answer: 7, explain: '2 + 1/3 = 7/3.' },
      { q: 'Which ancient algorithm produces the continued-fraction terms of a/b? (one word)', answer: ['euclid', 'euclidean', "euclid's"], explain: "Euclid's GCD algorithm produces the exact quotients q₀, q₁, … at each division step." }
    ]
  },

  beyond: {
    id: 'beyond',
    tier: 'FRONTIER',
    title: 'Beyond NULLSPACE: Your Path to Real Research',
    source: 'FIELD GUIDE · FROM PLAYER TO PRACTITIONER',
    summary: 'Every operation maps to a real research area. Here is how to keep going — practice sets, books, tools and venues.',
    intuition: `
      <p><strong>1. Rebuild every op outside the game.</strong> Install Python 3 and re-solve the operations you've breached from scratch in a real file. Then change one parameter (more rounds, a bigger prime, fewer samples) and see when your attack stops working. That habit — reproduce, then vary — is how research starts.</p>
      <p><strong>2. Practice sets (free):</strong></p>
      <ul>
        <li><strong>Cryptopals</strong> (cryptopals.com) — 64 challenges from XOR to padding oracles and DSA nonce attacks. Sets 1–3 match OP-01, OP-02, OP-14, OP-15.</li>
        <li><strong>CryptoHack</strong> (cryptohack.org) — modular arithmetic, RSA, Diffie–Hellman, elliptic curves and lattices, with a great community.</li>
        <li>CTF crypto challenges (picoCTF for beginners).</li>
      </ul>
      <p><strong>3. Books</strong>, roughly in order: <em>Book 0 · The Elements of Arithmetic</em> and <em>Book I</em> (the foundation this game is built on); Hoffstein, Pipher & Silverman, <em>An Introduction to Mathematical Cryptography</em>; Katz & Lindell, <em>Introduction to Modern Cryptography</em>; Boneh & Shoup, <em>A Graduate Course in Applied Cryptography</em> (free online); Knudsen & Robshaw, <em>The Block Cipher Companion</em>; Joux, <em>Algorithmic Cryptanalysis</em>; Galbraith, <em>Mathematics of Public Key Cryptography</em> (free online); Mangard, Oswald & Popp, <em>Power Analysis Attacks</em>.</p>
      <p><strong>4. Tools:</strong> Python + <strong>SageMath</strong> (number theory, curves, lattices in a few lines), <strong>fpylll</strong> (LLL/BKZ), SAT/SMT solvers such as CryptoMiniSat or the CryptoSMT framework (trail search, OP-25), ChipWhisperer (real power analysis, OP-09), Lean 4 + mathlib (formal proofs, OP-26).</p>
      <p><strong>5. Read papers.</strong> The IACR ePrint archive (eprint.iacr.org) is free. Venues: FSE / ToSC (symmetric), CHES / TCHES (hardware & side channels), PKC, CRYPTO, EUROCRYPT, ASIACRYPT. Start with a paper whose attack you already played here (Matsui 1993, Vaudenay 2002, Nguyen–Shparlinski 2002, the Speck papers behind OP-05–OP-07) and reproduce one table.</p>
      <p class="highlight">Disclose responsibly: if you find a real flaw, contact the vendor or maintainers first, give them time to fix it, then publish.</p>
    `,
    rigour: `
      <p><strong>Research map.</strong> Symmetric (OP-03–08, 14–15, 18, 25): differential/linear/integral cryptanalysis, automated trail search (MILP/SAT), key-recovery and Bayesian/neural distinguishers. Public-key (OP-11, 16, 17, 19, 20, 24): computational number theory, implementation pitfalls, curve validation. Lattices (OP-10, 22, 23): HNP, Coppersmith, LWE/ML-KEM parameter estimation (the "lattice estimator"). Hardware (OP-09, 12, 21): side channels, fault attacks, constant-time verification. Methodology (OP-13, 26): empirical falsification, reproducibility, and machine-checked proofs.</p>
      <p>A credible first contribution: reproduce a published attack, measure it more precisely, extend it by one round or to a sibling cipher, release code and data, and state honestly what is new and what is not.</p>
    `,
    links: ['whatis', 'multiround', 'lean', 'audit', 'hnp', 'lwe'],
    sandbox: null,
    checks: []
  }
};

export const ACADEMY_ORDER = ['whatis', 'numbers', 'ascii', 'python', 'complexity', 'modn', 'primes', 'gcd', 'contfrac', 'modinv', 'modpow', 'crt', 'groups', 'roots', 'probability', 'differences', 'stats', 'hypothesis', 'walshprimer', 'vectors', 'matrices', 'pubkey', 'curves', 'signatures', 'hashes'];

// Which primers (and core codex concepts) each operation builds on — shown as "BEFORE YOU START" in Field Notes.
export const OP_PREREQS = {
  xor: ['whatis', 'numbers', 'ascii', 'xor'],
  stream: ['python', 'complexity', 'stream'],
  carry: ['numbers', 'modn', 'mod', 'carries'],
  ecb: ['whatis', 'modes'],
  speck: ['numbers', 'rotate', 'mod', 'speck'],
  cbc: ['xor', 'hashes', 'modes'],
  trail: ['probability', 'differences', 'hypothesis', 'speck'],
  mitm: ['complexity', 'modes', 'mitm'],
  linear: ['probability', 'stats', 'hypothesis', 'walshprimer', 'linear'],
  bsgs: ['modn', 'modpow', 'complexity', 'bsgs'],
  fermat: ['primes', 'roots', 'pubkey', 'rsa'],
  wiener: ['gcd', 'contfrac', 'pubkey', 'wiener'],
  ecdsa: ['modinv', 'curves', 'signatures', 'ecdsa'],
  timing: ['hashes', 'stats', 'timing'],
  integral: ['xor', 'integral'],
  bayes: ['probability', 'differences', 'hypothesis', 'bayes'],
  pohlig: ['modpow', 'crt', 'groups', 'pohlig'],
  hastad: ['pubkey', 'crt', 'roots', 'hastad'],
  bleich: ['pubkey', 'hashes', 'bleich'],
  ecc: ['curves', 'crt', 'groups', 'ecc'],
  cpa: ['stats', 'cpa'],
  bellcore: ['primes', 'gcd', 'crt', 'bellcore'],
  lattice: ['vectors', 'lattice'],
  lwe: ['vectors', 'matrices', 'modn', 'lwe'],
  hnp: ['signatures', 'vectors', 'matrices', 'hnp'],
  sattrail: ['differences', 'carries', 'sattrail'],
  walsh: ['probability', 'complexity', 'walshprimer', 'walsh'],
  audit: ['probability', 'stats', 'hypothesis', 'audit'],
  lean: ['walshprimer', 'walsh', 'lean']
};

export const ACADEMY_OPS = {
  whatis: 'All ops · start here',
  numbers: 'OP-01 · OP-03 · OP-04',
  ascii: 'OP-01 · OP-02',
  python: 'Every PYTHON 3 tab',
  complexity: 'OP-02 · OP-07 · OP-11',
  modn: 'OP-11 · OP-22',
  primes: 'OP-12 · OP-16',
  gcd: 'OP-12 · OP-28',
  contfrac: 'OP-28 Wiener\'s Fraction',
  modinv: 'OP-17 · OP-23',
  modpow: 'OP-11 · OP-19',
  crt: 'OP-12 · OP-19 · OP-20 · OP-24',
  groups: 'OP-11 · OP-19 · OP-24',
  roots: 'OP-16 · OP-20',
  probability: 'OP-05 · OP-06 · OP-08 · OP-13',
  differences: 'OP-03 · OP-05 · OP-06 · OP-25',
  stats: 'OP-08 · OP-09 · OP-21',
  hypothesis: 'OP-05 · OP-06 · OP-08 · OP-13',
  walshprimer: 'OP-07 · OP-08 · OP-26',
  vectors: 'OP-10 · OP-22 · OP-23',
  matrices: 'OP-10 · OP-22 · OP-23',
  pubkey: 'OP-12 · OP-16 · OP-20',
  curves: 'OP-17 · OP-24',
  signatures: 'OP-17 · OP-23',
  hashes: 'OP-15 · OP-21',
  beyond: 'After the campaign'
};

// ---------------------------------------------------------------------------
// SELF-CHECK answer matching
// ---------------------------------------------------------------------------
function parseNum(s) {
  const t = String(s).trim().toLowerCase().replace(/[\s,_]/g, '').replace(/−/g, '-');
  if (/^-?0x[0-9a-f]+$/.test(t)) return (t.startsWith('-') ? -1 : 1) * parseInt(t.replace('-', ''), 16);
  if (/^-?0b[01]+$/.test(t)) return (t.startsWith('-') ? -1 : 1) * parseInt(t.replace('-', '').slice(2), 2);
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  return NaN;
}

export function checkAnswer(check, input) {
  const raw = String(input || '').trim().toLowerCase();
  if (!raw) return false;
  if (typeof check.answer === 'number') return parseNum(raw) === check.answer;
  const opts = Array.isArray(check.answer) ? check.answer : [check.answer];
  return opts.some(o => {
    const os = String(o).toLowerCase();
    if (os === raw || os.replace(/[\s-]/g, '') === raw.replace(/[\s-]/g, '')) return true;
    const a = parseNum(os), b = parseNum(raw);
    return !Number.isNaN(a) && a === b;
  });
}

const CHECK_KEY = 'nullspace_academy_checks_v1';
export function loadCheckProgress() {
  try { return JSON.parse(localStorage.getItem(CHECK_KEY) || '{}'); } catch { return {}; }
}
export function saveCheckProgress(p) {
  try { localStorage.setItem(CHECK_KEY, JSON.stringify(p)); } catch { /* private mode */ }
}
export function clearCheckProgress() {
  try { localStorage.removeItem(CHECK_KEY); } catch { /* ignore */ }
}
export function isPrimerComplete(id, progress = loadCheckProgress()) {
  const a = ACADEMY_ARTICLES[id];
  if (!a || !a.checks || !a.checks.length) return false;
  return a.checks.every((_, i) => progress[`${id}:${i}`]);
}

// ---------------------------------------------------------------------------
// PLAYGROUNDS
// ---------------------------------------------------------------------------
const ST = {
  numbers: { v: 78 },
  ascii: { text: 'NODE:79500' },
  python: { preset: 0, src: null, out: '' },
  complexity: { bits: 40, rate: 9 },
  modn: { a: 17, n: 5 },
  primes: { n: 91 },
  gcd: { a: 48, b: 18 },
  modinv: { a: 3, n: 7 },
  modpow: { g: 3, p: 7, x: 13 },
  crt: { r1: 2, m1: 3, r2: 3, m2: 5 },
  roots: { n: 1000 },
  probability: { p: 0.6, flips: [], },
  stats: { noise: 2, seed: 1 },
  differences: { x: 0x5a, dx: 0x01, k: 0x3c },
  vectors: { u: [3, 1], v: [1, 2] },
  pubkey: { m: 7 },
  curves: { k: 1 },
  signatures: { z2: 8 },
  whatis: { model: 0 },
  hashes: { msg: 'KEY', guess: 'A7F0' },
  contfrac: { num: 43, den: 19 },
  groups: { p: 7, g: 2 },
  matrices: { A: [2, 1, 1, 3], s: [1, 2], noise: false },
  walshprimer: { n: 4, f: [5, 3, 2, 4, 1, 0, 2, 3] },
  hypothesis: { N: 100, obs: 60, tests: 1 }
};

export const PY_PRESETS = [
  { name: 'Variables & print', src: `key = 0x5A\nprint("key in decimal:", key)\nprint("key in hex:", hex(key))\nprint("key in binary:", bin(key))` },
  { name: 'Letters as numbers', src: `word = "NODE"\nfor ch in word:\n    print(ch, ord(ch), hex(ord(ch)))` },
  { name: 'XOR undoes itself', src: `msg = ord("N")\nkey = 0x5A\nc = msg ^ key\nprint("cipher byte:", c)\nprint("decrypt:", chr(c ^ key))` },
  { name: 'Brute force loop', src: `c0 = 20          # first cipher byte\nfor k in range(256):\n    if c0 ^ k == ord("N"):\n        print("found key", k, hex(k))` },
  { name: 'Remainders & powers', src: `print(17 % 5, 17 // 5)\nprint(-3 % 7)\nprint(pow(5, 61, 97))\nprint(pow(3, -1, 7))   # modular inverse` },
  { name: 'Functions & Euclid', src: `def my_gcd(a, b):\n    while b != 0:\n        a, b = b, a % b\n    return a\n\nprint(my_gcd(48, 18))\nprint(my_gcd(12702047, 3557 * 19))` }
];

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function numInput(id, val, min, max, w = 70) {
  return `<input class="ac-num" type="number" id="${id}" value="${val}" min="${min}" max="${max}" style="width:${w}px" />`;
}

function bindNum(mount, id, setter, redraw, lo, hi) {
  const el = mount.querySelector('#' + id);
  if (!el) return;
  el.addEventListener('change', () => {
    let v = Math.trunc(Number(el.value));
    if (!Number.isFinite(v)) return;
    v = Math.max(lo, Math.min(hi, v));
    setter(v);
    redraw();
  });
}

export const ACADEMY_SANDBOXES = {
  whatis(mount, redraw) {
    const s = ST.whatis;
    const models = [
      { name: 'CIPHERTEXT-ONLY', see: 'Only the scrambled bytes.', op: 'Hard. Needs statistics about the language (letter frequencies) or a weak cipher.' },
      { name: 'KNOWN-PLAINTEXT', see: "Scrambled bytes + a guessed piece of the message (\u2018N\u2019).", op: 'OP-01, OP-02, OP-04: one known byte can reveal the key directly.' },
      { name: 'CHOSEN-PLAINTEXT', see: 'You choose inputs and watch outputs.', op: 'OP-03, OP-05, OP-25: choose input differences that survive the cipher.' },
      { name: 'SIDE-CHANNEL', see: 'Time, power or error messages of the device.', op: 'OP-09, OP-15, OP-21: the math is fine, the implementation leaks.' }
    ];
    const m = models[s.model];
    mount.innerHTML = `
      <div class="ac-pills">${models.map((x, i) => `<button class="seg-btn ${i === s.model ? 'active' : ''}" data-model="${i}">${x.name}</button>`).join('')}</div>
      <div class="cx-readout-grid" style="grid-template-columns:1fr 1fr;">
        <div class="cx-stat"><span>ATTACKER SEES</span><strong style="color:var(--text);font-weight:600;">${m.see}</strong></div>
        <div class="cx-stat"><span>WHERE YOU PRACTISE IT</span><strong style="color:var(--amber);font-weight:600;">${m.op}</strong></div>
      </div>`;
    mount.querySelectorAll('[data-model]').forEach(b => b.addEventListener('click', () => { s.model = Number(b.dataset.model); redraw(); }));
  },

  numbers(mount, redraw) {
    const s = ST.numbers;
    const v = s.v;
    const bits = [7, 6, 5, 4, 3, 2, 1, 0];
    const parts = bits.filter(b => (v >> b) & 1).map(b => 1 << b);
    mount.innerHTML = `
      <div class="ac-row">
        <label>DECIMAL ${numInput('acNumDec', v, 0, 255)}</label>
        <label>HEX <input class="ac-num" id="acNumHex" value="${v.toString(16).toUpperCase().padStart(2, '0')}" style="width:60px" /></label>
        <span class="mono-dim">or click the bits:</span>
      </div>
      <div class="bit-row">${bits.map(b => `<button class="bit-switch ${(v >> b) & 1 ? 'on' : ''}" data-b="${b}"><span class="bit-val">${(v >> b) & 1}</span><span class="bit-wt">${1 << b}</span></button>`).join('')}</div>
      <div class="eq-box">${v} = ${parts.length ? parts.join(' + ') : '0'} &nbsp;|&nbsp; 0x${v.toString(16).toUpperCase().padStart(2, '0')} = ${(v >> 4)}·16 + ${v & 15} &nbsp;|&nbsp; ${v.toString(2).padStart(8, '0').replace(/(\d{4})(\d{4})/, '$1 $2')}₂</div>`;
    mount.querySelectorAll('[data-b]').forEach(btn => btn.addEventListener('click', () => { s.v ^= 1 << Number(btn.dataset.b); redraw(); }));
    bindNum(mount, 'acNumDec', x => { s.v = x; }, redraw, 0, 255);
    const hx = mount.querySelector('#acNumHex');
    hx.addEventListener('change', () => { const x = parseInt(hx.value, 16); if (!Number.isNaN(x)) { s.v = Math.max(0, Math.min(255, x)); redraw(); } });
  },

  ascii(mount, redraw) {
    const s = ST.ascii;
    const chars = Array.from(s.text.slice(0, 16));
    mount.innerHTML = `
      <div class="ac-row"><label>TYPE TEXT <input class="ac-num" id="acAsciiTxt" value="${s.text.replace(/"/g, '&quot;')}" maxlength="16" style="width:220px" /></label></div>
      <table class="ac-table"><tr><th>CHAR</th>${chars.map(c => `<td>${c === ' ' ? '␣' : c}</td>`).join('')}</tr>
      <tr><th>DEC</th>${chars.map(c => `<td>${c.charCodeAt(0)}</td>`).join('')}</tr>
      <tr><th>HEX</th>${chars.map(c => `<td style="color:var(--amber)">${c.charCodeAt(0).toString(16).toUpperCase()}</td>`).join('')}</tr></table>
      <p class="mono-dim">Uppercase and lowercase differ by exactly 32 = 0x20 — a single bit (bit 5).</p>`;
    const t = mount.querySelector('#acAsciiTxt');
    t.addEventListener('input', () => { s.text = t.value || ''; const pos = t.selectionStart; redraw(); const nt = mount.querySelector('#acAsciiTxt'); nt.focus(); nt.setSelectionRange(pos, pos); });
  },

  python(mount, redraw) {
    const s = ST.python;
    if (s.src === null) s.src = PY_PRESETS[0].src;
    mount.innerHTML = `
      <div class="ac-pills">${PY_PRESETS.map((p, i) => `<button class="seg-btn ${i === s.preset ? 'active' : ''}" data-pre="${i}">${p.name}</button>`).join('')}</div>
      <textarea id="acPySrc" class="ac-code" spellcheck="false" rows="8">${s.src.replace(/</g, '&lt;')}</textarea>
      <div class="ac-row"><button class="btn-amber-sm" id="acPyRun">▶ RUN</button><span class="mono-dim">Edit freely — this is real Python 3 syntax.</span></div>
      <pre class="ac-out" id="acPyOut">${s.out ? s.out.replace(/</g, '&lt;') : '# output appears here'}</pre>`;
    mount.querySelectorAll('[data-pre]').forEach(b => b.addEventListener('click', () => { s.preset = Number(b.dataset.pre); s.src = PY_PRESETS[s.preset].src; s.out = ''; redraw(); }));
    const ta = mount.querySelector('#acPySrc');
    ta.addEventListener('input', () => { s.src = ta.value; });
    ta.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const p = ta.selectionStart; ta.value = ta.value.slice(0, p) + '    ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = p + 4; s.src = ta.value; } });
    mount.querySelector('#acPyRun').addEventListener('click', () => {
      const r = runPythonExploit(s.src, {});
      s.out = r.ok ? (r.logs.join('\n') || '(no output — add a print)') : `${r.logs.join('\n')}${r.logs.length ? '\n' : ''}Error: ${r.error}`;
      redraw();
    });
  },

  complexity(mount, redraw) {
    const s = ST.complexity;
    const keys = 2 ** s.bits;
    const rate = 10 ** s.rate;
    const secs = keys / rate;
    const fmt = x => x < 1e6 ? Math.round(x).toLocaleString() : x.toExponential(2).replace('e+', ' × 10^');
    const human = secs < 1 ? `${(secs * 1000).toFixed(secs < 0.001 ? 4 : 1)} ms` : secs < 3600 ? `${secs.toFixed(1)} s` : secs < 86400 * 365 ? `${(secs / 86400).toFixed(1)} days` : `${fmt(secs / (86400 * 365.25))} years`;
    mount.innerHTML = `
      <label class="cx-slider-row"><span>KEY SIZE = <strong style="color:var(--cyan)">${s.bits} bits</strong></span><input type="range" min="1" max="128" value="${s.bits}" id="acCxBits" /></label>
      <label class="cx-slider-row"><span>ATTACKER SPEED = <strong style="color:var(--amber)">10^${s.rate} guesses / second</strong> ${s.rate >= 12 ? '(large GPU cluster)' : s.rate >= 9 ? '(one fast computer)' : '(slow)'}</span><input type="range" min="3" max="18" value="${s.rate}" id="acCxRate" /></label>
      <div class="cx-readout-grid" style="grid-template-columns:1fr 1fr;">
        <div class="cx-stat"><span>NUMBER OF KEYS (2^${s.bits})</span><strong>${fmt(keys)}</strong></div>
        <div class="cx-stat"><span>TIME TO TRY THEM ALL</span><strong style="color:${secs > 3.15e9 ? 'var(--emerald)' : 'var(--crimson)'}">${human}</strong></div>
      </div>
      <p class="mono-dim">Age of the universe ≈ 1.4 × 10^10 years. Notice: +10 bits ≈ ×1000 work.</p>`;
    mount.querySelector('#acCxBits').addEventListener('input', e => { s.bits = Number(e.target.value); redraw(); });
    mount.querySelector('#acCxRate').addEventListener('input', e => { s.rate = Number(e.target.value); redraw(); });
  },

  modn(mount, redraw) {
    const s = ST.modn;
    const n = s.n, a = s.a;
    const r = ((a % n) + n) % n;
    const q = Math.floor(a / n);
    const cx = 80, cy = 80, R = 60;
    let svg = '';
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R;
      svg += `<circle cx="${x}" cy="${y}" r="${i === r ? 9 : 6}" fill="${i === r ? '#10B981' : 'rgba(0,240,255,0.18)'}" stroke="${i === r ? '#10B981' : '#00F0FF'}"/><text x="${x}" y="${y + 3.5}" text-anchor="middle" font-size="${n > 16 ? 7 : 9}" fill="${i === r ? '#041019' : '#cbd5e1'}" font-family="monospace">${i}</text>`;
    }
    mount.innerHTML = `
      <div class="cx-clock-layout">
        <svg width="160" height="160" class="cx-clock-svg">${svg}<text x="80" y="84" text-anchor="middle" font-size="13" fill="#10B981" font-family="monospace" font-weight="700">${r}</text></svg>
        <div class="cx-clock-controls">
          <div class="ac-row"><label>NUMBER a ${numInput('acModA', a, -999, 9999)}</label><label>CLOCK n ${numInput('acModN', n, 2, 24, 60)}</label></div>
          <div class="eq-box">${a} = ${q} × ${n} + ${r} &nbsp;→&nbsp; ${a} mod ${n} = <strong style="color:var(--emerald)">${r}</strong></div>
          <p class="mono-dim">Try a negative a: it walks backwards round the clock (the remainder stays between 0 and n−1).</p>
        </div>
      </div>`;
    bindNum(mount, 'acModA', v => { s.a = v; }, redraw, -999, 9999);
    bindNum(mount, 'acModN', v => { s.n = v; }, redraw, 2, 24);
  },

  primes(mount, redraw) {
    const s = ST.primes;
    const n = s.n;
    const facs = [];
    let m = n, tests = 0;
    for (let d = 2; d * d <= m; d++) { while (m % d === 0) { facs.push(d); m /= d; } tests++; }
    if (m > 1) facs.push(m);
    const isPrime = facs.length === 1 && n > 1;
    let grid = '';
    for (let i = 2; i <= 101; i++) {
      let p = i > 1;
      for (let d = 2; d * d <= i; d++) if (i % d === 0) { p = false; break; }
      grid += `<span class="ac-cell ${p ? 'on' : ''} ${n % i === 0 && i <= n ? 'hit' : ''}">${i}</span>`;
    }
    mount.innerHTML = `
      <div class="ac-row"><label>FACTOR N = ${numInput('acPrN', n, 2, 99999999, 120)}</label><span class="mono-dim">trial divisions needed ≈ √N = ${Math.floor(Math.sqrt(n))}</span></div>
      <div class="eq-box">${n} = ${facs.join(' × ')} ${isPrime ? '&nbsp;<strong style="color:var(--emerald)">PRIME</strong>' : ''}</div>
      <div class="ac-grid">${grid}</div>
      <p class="mono-dim">Cyan = primes up to 101. Amber outline = divisors of N in that range. Try 12702047 (= 3557 × 3571).</p>`;
    bindNum(mount, 'acPrN', v => { s.n = v; }, redraw, 2, 99999999);
  },

  gcd(mount, redraw) {
    const s = ST.gcd;
    let a = Math.max(s.a, s.b), b = Math.min(s.a, s.b);
    const rows = [];
    while (b !== 0 && rows.length < 40) { const q = Math.floor(a / b), r = a % b; rows.push([a, b, q, r]); a = b; b = r; }
    mount.innerHTML = `
      <div class="ac-row"><label>a ${numInput('acGa', s.a, 1, 99999999, 110)}</label><label>b ${numInput('acGb', s.b, 1, 99999999, 110)}</label></div>
      <table class="ac-table"><tr><th>a</th><th>b</th><th>a = q·b + r</th><th>r = a mod b</th></tr>
      ${rows.map(([x, y, q, r]) => `<tr><td>${x}</td><td>${y}</td><td>${x} = ${q}·${y} + ${r}</td><td style="color:${r === 0 ? 'var(--emerald)' : 'var(--amber)'}">${r}</td></tr>`).join('')}</table>
      <div class="eq-box">gcd = <strong style="color:var(--emerald)">${a}</strong> in ${rows.length} steps</div>`;
    bindNum(mount, 'acGa', v => { s.a = v; }, redraw, 1, 99999999);
    bindNum(mount, 'acGb', v => { s.b = v; }, redraw, 1, 99999999);
  },

  modinv(mount, redraw) {
    const s = ST.modinv;
    const { a, n } = s;
    const inv = modInv(a, n);
    const g = gcd(a, n);
    mount.innerHTML = `
      <div class="ac-row"><label>a ${numInput('acIa', a, 1, 50, 60)}</label><label>CLOCK n ${numInput('acIn', n, 2, 50, 60)}</label></div>
      <p class="mono-dim">Multiplication row: a × x mod n for every x. The inverse is where the row hits 1.</p>
      <table class="ac-table"><tr><th>x</th>${Array.from({ length: n }, (_, x) => `<td>${x}</td>`).join('')}</tr>
      <tr><th>${a}·x</th>${Array.from({ length: n }, (_, x) => { const v = (a * x) % n; return `<td style="${v === 1 ? 'background:var(--emerald);color:#041019;font-weight:800' : ''}">${v}</td>`; }).join('')}</tr></table>
      <div class="eq-box">${g === 1 ? `${a}⁻¹ ≡ <strong style="color:var(--emerald)">${inv}</strong> (mod ${n}) &nbsp; because ${a} × ${inv} = ${a * inv} = ${Math.floor(a * inv / n)}·${n} + 1` : `gcd(${a}, ${n}) = ${g} ≠ 1 → <strong style="color:var(--crimson)">no inverse</strong> (the row never hits 1)`}</div>`;
    bindNum(mount, 'acIa', v => { s.a = v; }, redraw, 1, 50);
    bindNum(mount, 'acIn', v => { s.n = v; }, redraw, 2, 50);
  },

  modpow(mount, redraw) {
    const s = ST.modpow;
    const { g, p, x } = s;
    const orbit = [];
    let v = 1;
    for (let i = 1; i <= Math.min(p - 1, 40); i++) { v = (v * g) % p; orbit.push(v); }
    const bin = x.toString(2);
    const sq = [];
    let cur = g % p;
    for (let i = 0; i < bin.length; i++) { sq.push([1 << i, cur]); cur = (cur * cur) % p; }
    const used = sq.filter(([e]) => x & e);
    mount.innerHTML = `
      <div class="ac-row"><label>g ${numInput('acPg', g, 2, 60, 55)}</label><label>p ${numInput('acPp', p, 3, 97, 55)}</label><label>x ${numInput('acPx', x, 1, 999, 65)}</label></div>
      <p class="mono-dim">Orbit g¹, g², g³ … mod p:</p>
      <div class="ac-grid">${orbit.map((o, i) => `<span class="ac-cell ${i + 1 === x ? 'hit' : ''} ${o === 1 ? 'on' : ''}" title="${g}^${i + 1}">${o}</span>`).join('')}</div>
      <p class="mono-dim">Square-and-multiply for ${g}^${x}: x = ${bin}₂ = ${used.map(([e]) => e).join(' + ')}</p>
      <div class="eq-box">${sq.map(([e, val]) => `${g}^${e}≡${val}`).join(', ')}<br/>${g}^${x} ≡ ${used.map(([, val]) => val).join(' · ')} ≡ <strong style="color:var(--emerald)">${modPow(g, x, p)}</strong> (mod ${p})</div>`;
    bindNum(mount, 'acPg', v2 => { s.g = v2; }, redraw, 2, 60);
    bindNum(mount, 'acPp', v2 => { s.p = v2; }, redraw, 3, 97);
    bindNum(mount, 'acPx', v2 => { s.x = v2; }, redraw, 1, 999);
  },

  crt(mount, redraw) {
    const s = ST.crt;
    const { r1, m1, r2, m2 } = s;
    const g = gcd(m1, m2);
    const M = m1 * m2;
    let sol = null;
    if (g === 1) sol = crtCombine([((r1 % m1) + m1) % m1, ((r2 % m2) + m2) % m2], [m1, m2]);
    const cells = [];
    for (let x = 0; x < Math.min(M, 60); x++) {
      const a = x % m1 === ((r1 % m1) + m1) % m1, b = x % m2 === ((r2 % m2) + m2) % m2;
      cells.push(`<span class="ac-cell ${a ? 'on' : ''} ${b ? 'hit' : ''} ${a && b ? 'both' : ''}">${x}</span>`);
    }
    mount.innerHTML = `
      <div class="ac-row">x ≡ ${numInput('acCr1', r1, 0, 50, 50)} (mod ${numInput('acCm1', m1, 2, 12, 50)}) &nbsp; and &nbsp; x ≡ ${numInput('acCr2', r2, 0, 50, 50)} (mod ${numInput('acCm2', m2, 2, 12, 50)})</div>
      <div class="ac-grid">${cells.join('')}</div>
      <p class="mono-dim">Cyan fill = right remainder mod ${m1}. Amber outline = right remainder mod ${m2}. Green = both.</p>
      <div class="eq-box">${g === 1 ? `x ≡ <strong style="color:var(--emerald)">${sol}</strong> (mod ${M})` : `gcd(${m1}, ${m2}) = ${g}: the clocks share a factor, so a solution may not exist or be unique.`}</div>`;
    bindNum(mount, 'acCr1', v => { s.r1 = v; }, redraw, 0, 50);
    bindNum(mount, 'acCm1', v => { s.m1 = v; }, redraw, 2, 12);
    bindNum(mount, 'acCr2', v => { s.r2 = v; }, redraw, 0, 50);
    bindNum(mount, 'acCm2', v => { s.m2 = v; }, redraw, 2, 12);
  },

  roots(mount, redraw) {
    const s = ST.roots;
    const n = s.n;
    let lo = 0, hi = Math.max(1, n);
    const steps = [];
    while (lo < hi && steps.length < 40) { const mid = Math.ceil((lo + hi) / 2); const ok = mid * mid <= n; steps.push([mid, mid * mid, ok]); if (ok) lo = mid; else hi = mid - 1; }
    const cr = icbrt(n);
    mount.innerHTML = `
      <div class="ac-row"><label>N ${numInput('acRn', n, 1, 999999999, 130)}</label></div>
      <p class="mono-dim">Binary search for ⌊√N⌋ — each guess halves the range:</p>
      <div class="ac-grid">${steps.map(([m, sq, ok]) => `<span class="ac-cell ${ok ? 'on' : 'hit'}" title="${m}² = ${sq}">${m}</span>`).join('')}</div>
      <div class="cx-readout-grid" style="grid-template-columns:1fr 1fr;">
        <div class="cx-stat"><span>isqrt(N)</span><strong>${lo} &nbsp;(${lo}² = ${lo * lo}${lo * lo === n ? ' = N ✓ perfect square' : ''})</strong></div>
        <div class="cx-stat"><span>integer cube root</span><strong style="color:var(--amber)">${cr} &nbsp;(${cr}³ = ${cr ** 3}${cr ** 3 === n ? ' = N ✓' : ''})</strong></div>
      </div>`;
    bindNum(mount, 'acRn', v => { s.n = v; }, redraw, 1, 999999999);
  },

  probability(mount, redraw) {
    const s = ST.probability;
    const n = s.flips.length;
    const heads = s.flips.filter(Boolean).length;
    const llr = s.flips.reduce((acc, f) => acc + Math.log2(f ? s.p / 0.5 : (1 - s.p) / 0.5), 0);
    const W = 300, H = 70;
    let path = '';
    let h = 0;
    s.flips.forEach((f, i) => { h += f; const x = (i + 1) / Math.max(n, 1) * W; const y = H - (h / (i + 1)) * H; path += `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; });
    mount.innerHTML = `
      <label class="cx-slider-row"><span>HIDDEN BIAS OF THIS COIN: Pr[heads] = <strong style="color:var(--amber)">${s.p.toFixed(2)}</strong></span><input type="range" min="0.5" max="0.9" step="0.01" value="${s.p}" id="acPbP" /></label>
      <div class="ac-row"><button class="btn-amber-sm" id="acPb1">FLIP ×1</button><button class="btn-amber-sm" id="acPb100">FLIP ×100</button><button class="btn-ghost-sm" id="acPb0">RESET</button></div>
      <svg width="100%" viewBox="0 0 ${W} ${H}" style="max-height:90px;background:rgba(4,8,16,.6);border:1px solid var(--border-dim);border-radius:4px;">
        <line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="#7c93b0" stroke-dasharray="3 3"/><line x1="0" y1="${H - s.p * H}" x2="${W}" y2="${H - s.p * H}" stroke="#FFB020" stroke-dasharray="2 4"/>
        <path d="${path}" fill="none" stroke="#00F0FF" stroke-width="1.6"/></svg>
      <div class="cx-readout-grid">
        <div class="cx-stat"><span>FLIPS</span><strong>${n}</strong></div>
        <div class="cx-stat"><span>HEADS RATE</span><strong>${n ? (heads / n).toFixed(3) : '—'}</strong></div>
        <div class="cx-stat"><span>EVIDENCE "BIASED" (bits)</span><strong style="color:${llr > 0 ? 'var(--emerald)' : 'var(--crimson)'}">${llr.toFixed(1)}</strong></div>
        <div class="cx-stat"><span>NEEDED ≈ 1/ε²</span><strong>${s.p > 0.5 ? Math.round(1 / ((s.p - 0.5) ** 2)) : '∞'}</strong></div>
      </div>
      <p class="mono-dim">Grey dashed = fair 0.5, amber = true bias. Watch the cyan running average settle onto the true bias as flips grow (law of large numbers).</p>`;
    const rng = mulberry(Date.now() & 0xffffffff);
    const flip = k => { for (let i = 0; i < k; i++) s.flips.push(rng() < s.p ? 1 : 0); if (s.flips.length > 3000) s.flips = s.flips.slice(-3000); redraw(); };
    mount.querySelector('#acPbP').addEventListener('input', e => { s.p = Number(e.target.value); s.flips = []; redraw(); });
    mount.querySelector('#acPb1').addEventListener('click', () => flip(1));
    mount.querySelector('#acPb100').addEventListener('click', () => flip(100));
    mount.querySelector('#acPb0').addEventListener('click', () => { s.flips = []; redraw(); });
  },

  differences(mount, redraw) {
    const s = ST.differences;
    const x = s.x, x2 = (s.x ^ s.dx) & 0xff, k = s.k;
    const xorA = x ^ k, xorB = x2 ^ k;
    const addA = (x + k) & 0xff, addB = (x2 + k) & 0xff;
    const b8 = v => v.toString(2).padStart(8, '0');
    const row = (lbl, a, b, note) => `<tr><th>${lbl}</th><td>${b8(a)}</td><td>${b8(b)}</td><td style="color:var(--amber)">${b8(a ^ b)}</td><td>0x${(a ^ b).toString(16).toUpperCase().padStart(2, '0')}</td><td class="mono-dim">${note}</td></tr>`;
    let same = 0;
    for (let v = 0; v < 256; v++) if ((((v + k) & 0xff) ^ (((v ^ s.dx) + k) & 0xff)) === s.dx) same++;
    mount.innerHTML = `
      <div class="ac-row"><label>x = 0x<input class="ac-num" id="acDfX" value="${x.toString(16).toUpperCase()}" style="width:50px"/></label>
      <label>Δ = 0x<input class="ac-num" id="acDfD" value="${s.dx.toString(16).toUpperCase()}" style="width:50px"/></label>
      <label>key k = 0x<input class="ac-num" id="acDfK" value="${k.toString(16).toUpperCase()}" style="width:50px"/></label></div>
      <table class="ac-table"><tr><th></th><th>x</th><th>x′ = x ⊕ Δ</th><th>difference</th><th>hex</th><th></th></tr>
        ${row('INPUT', x, x2, 'chosen')}
        ${row('⊕ k', xorA, xorB, (xorA ^ xorB) === s.dx ? 'unchanged ✓ key cancels' : '')}
        ${row('+ k mod 256', addA, addB, (addA ^ addB) === s.dx ? 'survived this time' : 'changed by carries')}
      </table>
      <div class="eq-box">Over all 256 values of x, the difference 0x${s.dx.toString(16).toUpperCase().padStart(2, '0')} survives "+ k" in <strong style="color:var(--emerald)">${same}/256</strong> cases (${(same / 2.56).toFixed(1)}%). Try Δ = 0x80 (top bit) vs Δ = 0x01.</div>`;
    const bindHex = (id, set) => { const el = mount.querySelector('#' + id); el.addEventListener('change', () => { const v = parseInt(el.value, 16); if (!Number.isNaN(v)) { set(v & 0xff); redraw(); } }); };
    bindHex('acDfX', v => { s.x = v; });
    bindHex('acDfD', v => { s.dx = v; });
    bindHex('acDfK', v => { s.k = v; });
  },

  hashes(mount, redraw) {
    const s = ST.hashes;
    const B = 16;
    const bytes = Array.from(s.msg.slice(0, 40)).map(c => c.charCodeAt(0) & 0xff);
    const pad = B - (bytes.length % B);
    const padded = [...bytes, ...Array(pad).fill(pad)];
    const secret = 'A7F3';
    const g = (s.guess || '').toUpperCase().slice(0, 4).padEnd(4, '·');
    let match = 0;
    while (match < 4 && g[match] === secret[match]) match++;
    const t = 100 + 22 * match;
    mount.innerHTML = `
      <div class="ac-row"><label>MESSAGE <input class="ac-num" id="acHsMsg" value="${s.msg.replace(/"/g, '&quot;')}" maxlength="40" style="width:200px"/></label><span class="mono-dim">${bytes.length} bytes → pad ${pad} × 0x${pad.toString(16).toUpperCase().padStart(2, '0')}</span></div>
      <div class="ac-grid">${padded.map((b, i) => `<span class="ac-cell ${i >= bytes.length ? 'hit' : 'on'}">${b.toString(16).toUpperCase().padStart(2, '0')}</span>`).join('')}</div>
      <p class="mono-dim">Cyan = message bytes, amber = PKCS#7 padding (blocks of ${B}).</p>
      <div class="ac-row" style="margin-top:8px;"><label>GUESS THE 4-CHAR TAG <input class="ac-num" id="acHsG" value="${s.guess}" maxlength="4" style="width:70px"/></label></div>
      <div class="ac-grid">${Array.from(g).map((c, i) => `<span class="ac-cell ${i < match ? 'both' : i === match ? 'hit' : ''}">${c}</span>`).join('')}</div>
      <div class="eq-box">early-exit compare stopped after <strong style="color:var(--amber)">${match}</strong> matching char(s) → response time ≈ <strong style="color:var(--emerald)">${t} µs</strong> (+22 µs per correct prefix char)</div>`;
    const m = mount.querySelector('#acHsMsg');
    m.addEventListener('input', () => { s.msg = m.value; const pos = m.selectionStart; redraw(); const n = mount.querySelector('#acHsMsg'); n.focus(); n.setSelectionRange(pos, pos); });
    const gi = mount.querySelector('#acHsG');
    gi.addEventListener('input', () => { s.guess = gi.value; const pos = gi.selectionStart; redraw(); const n = mount.querySelector('#acHsG'); n.focus(); n.setSelectionRange(pos, pos); });
  },

  stats(mount, redraw) {
    const s = ST.stats;
    const rng = mulberry(4242 + s.seed);
    const xs = [], ys = [];
    for (let i = 0; i < 40; i++) {
      const x = Math.floor(rng() * 9);
      const g = (rng() + rng() + rng() - 1.5) * 2; // ~normal noise
      xs.push(x); ys.push(x + g * s.noise);
    }
    const r = pearsonCorr(xs, ys);
    const W = 220, H = 140;
    const ymin = Math.min(...ys), ymax = Math.max(...ys);
    const dots = xs.map((x, i) => `<circle cx="${10 + x / 8 * (W - 20)}" cy="${H - 10 - (ys[i] - ymin) / (ymax - ymin || 1) * (H - 20)}" r="3" fill="#00F0FF" opacity=".8"/>`).join('');
    mount.innerHTML = `
      <div class="cx-clock-layout">
        <svg width="${W}" height="${H}" style="background:rgba(4,8,16,.6);border:1px solid var(--border-dim);border-radius:4px;">${dots}</svg>
        <div class="cx-clock-controls">
          <label class="cx-slider-row"><span>NOISE LEVEL = <strong style="color:var(--amber)">${s.noise.toFixed(1)}</strong></span><input type="range" min="0" max="8" step="0.1" value="${s.noise}" id="acStN" /></label>
          <div class="eq-box">Pearson r = <strong style="color:${Math.abs(r) > 0.7 ? 'var(--emerald)' : Math.abs(r) > 0.3 ? 'var(--amber)' : 'var(--crimson)'}">${r.toFixed(3)}</strong></div>
          <button class="btn-ghost-sm" id="acStSeed">NEW SAMPLE</button>
          <p class="mono-dim">x = predicted leak (e.g. Hamming weight), y = measured value + noise. More noise → r falls toward 0 → you need more traces.</p>
        </div>
      </div>`;
    mount.querySelector('#acStN').addEventListener('input', e => { s.noise = Number(e.target.value); redraw(); });
    mount.querySelector('#acStSeed').addEventListener('click', () => { s.seed++; redraw(); });
  },

  vectors(mount, redraw) {
    const s = ST.vectors;
    const [u, v] = [s.u, s.v];
    const sum = [u[0] + v[0], u[1] + v[1]];
    const dot = u[0] * v[0] + u[1] * v[1];
    const S = 16, O = 100;
    const P = ([x, y]) => [O + x * S, O - y * S];
    const arrow = (vec, col, from = [0, 0]) => { const [x1, y1] = P(from); const [x2, y2] = P([from[0] + vec[0], from[1] + vec[1]]); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="2.5"/><circle cx="${x2}" cy="${y2}" r="3.5" fill="${col}"/>`; };
    let grid = '';
    for (let i = -6; i <= 6; i++) grid += `<line x1="${O + i * S}" y1="0" x2="${O + i * S}" y2="200" stroke="rgba(124,147,176,${i ? 0.12 : 0.4})"/><line x1="0" y1="${O + i * S}" x2="200" y2="${O + i * S}" stroke="rgba(124,147,176,${i ? 0.12 : 0.4})"/>`;
    mount.innerHTML = `
      <div class="cx-clock-layout">
        <svg width="200" height="200" style="background:rgba(4,8,16,.6);border:1px solid var(--border-dim);border-radius:4px;">${grid}${arrow(sum, 'rgba(16,185,129,.55)')}${arrow(v, '#FFB020', u)}${arrow(u, '#00F0FF')}${arrow(v, '#FFB020')}</svg>
        <div class="cx-clock-controls">
          <div class="ac-row"><span style="color:var(--cyan)">u =</span> (${numInput('acVu0', u[0], -6, 6, 50)}, ${numInput('acVu1', u[1], -6, 6, 50)})</div>
          <div class="ac-row"><span style="color:var(--amber)">v =</span> (${numInput('acVv0', v[0], -6, 6, 50)}, ${numInput('acVv1', v[1], -6, 6, 50)})</div>
          <div class="eq-box">u + v = (${sum.join(', ')})<br/>u · v = ${u[0]}·${v[0]} + ${u[1]}·${v[1]} = <strong style="color:${dot === 0 ? 'var(--emerald)' : 'var(--cyan)'}">${dot}</strong> ${dot === 0 ? ' → PERPENDICULAR' : ''}<br/>|u| = √${u[0] ** 2 + u[1] ** 2} ≈ ${Math.hypot(...u).toFixed(2)}</div>
          <p class="mono-dim">Try u = (2, 3), v = (3, −2): dot product 0, a perfect right angle.</p>
        </div>
      </div>`;
    bindNum(mount, 'acVu0', x => { s.u = [x, s.u[1]]; }, redraw, -6, 6);
    bindNum(mount, 'acVu1', x => { s.u = [s.u[0], x]; }, redraw, -6, 6);
    bindNum(mount, 'acVv0', x => { s.v = [x, s.v[1]]; }, redraw, -6, 6);
    bindNum(mount, 'acVv1', x => { s.v = [s.v[0], x]; }, redraw, -6, 6);
  },

  pubkey(mount, redraw) {
    const s = ST.pubkey;
    const N = 55, e = 3, d = 27;
    const c = modPow(s.m, e, N);
    const back = modPow(c, d, N);
    mount.innerHTML = `
      <div class="ac-row"><label>MESSAGE m (0…54) ${numInput('acRsaM', s.m, 0, 54, 60)}</label><span class="mono-dim">public (N, e) = (55, 3) · private d = 27</span></div>
      <div class="cx-readout-grid" style="grid-template-columns:1fr 1fr 1fr;">
        <div class="cx-stat"><span>ENCRYPT c = m³ mod 55</span><strong style="color:var(--amber)">${s.m}³ = ${s.m ** 3} → ${c}</strong></div>
        <div class="cx-stat"><span>DECRYPT c²⁷ mod 55</span><strong style="color:var(--emerald)">${back}</strong></div>
        <div class="cx-stat"><span>WRAPPED THE CLOCK?</span><strong style="color:${s.m ** 3 < N ? 'var(--crimson)' : 'var(--emerald)'}">${s.m ** 3 < N ? 'NO — c is just m³ (cube root breaks it!)' : 'yes'}</strong></div>
      </div>
      <p class="mono-dim">Small messages with small e never wrap around the clock — then an ordinary cube root recovers m. That is the seed of Håstad's attack (OP-20).</p>`;
    bindNum(mount, 'acRsaM', v => { s.m = v; }, redraw, 0, 54);
  },

  curves(mount, redraw) {
    const s = ST.curves;
    const p = 17, a = 2, b = 2;
    const pts = [];
    for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y - (x ** 3 + a * x + b)) % p === 0) pts.push([x, y]);
    const G = [5, 1];
    const multiples = [];
    let Q = null;
    for (let k = 1; k <= 19; k++) { Q = ecAdd(Q, G, a, p); multiples.push(Q); }
    const cur = multiples[s.k - 1];
    const S = 10, M = 14;
    const P = ([x, y]) => [M + x * S, M + (p - 1 - y) * S];
    const trail = multiples.slice(0, s.k).filter(Boolean).map(P);
    mount.innerHTML = `
      <div class="cx-clock-layout">
        <svg width="${p * S + 2 * M}" height="${p * S + 2 * M}" style="background:rgba(4,8,16,.6);border:1px solid var(--border-dim);border-radius:4px;">
          ${pts.map(pt => { const [x, y] = P(pt); return `<circle cx="${x}" cy="${y}" r="3" fill="rgba(0,240,255,.45)"/>`; }).join('')}
          ${trail.length > 1 ? `<polyline points="${trail.map(t => t.join(',')).join(' ')}" fill="none" stroke="rgba(255,176,32,.35)" stroke-width="1"/>` : ''}
          ${cur ? (() => { const [x, y] = P(cur); return `<circle cx="${x}" cy="${y}" r="6" fill="none" stroke="#10B981" stroke-width="2"/>`; })() : ''}
        </svg>
        <div class="cx-clock-controls">
          <p class="mono-dim">y² = x³ + 2x + 2 (mod 17) — ${pts.length} points + the point at infinity = 19.</p>
          <label class="cx-slider-row"><span>k = <strong style="color:var(--amber)">${s.k}</strong></span><input type="range" min="1" max="19" value="${s.k}" id="acEcK" /></label>
          <div class="eq-box">${s.k}·P = ${s.k}·(5, 1) = <strong style="color:var(--emerald)">${cur ? `(${cur[0]}, ${cur[1]})` : 'O (point at infinity — back to zero)'}</strong></div>
          <p class="mono-dim">The multiples jump around unpredictably. Given ${cur ? `(${cur[0]}, ${cur[1]})` : 'a point'}, finding k is the elliptic-curve discrete log.</p>
        </div>
      </div>`;
    mount.querySelector('#acEcK').addEventListener('input', e => { s.k = Number(e.target.value); redraw(); });
  },

  signatures(mount, redraw) {
    const s = ST.signatures;
    const n = 19, r = 5, d = 7, k = 10, z1 = 4;
    const kinv = modInv(k, n);
    const s1 = (kinv * (z1 + r * d)) % n;
    const z2 = s.z2;
    const s2 = (kinv * (z2 + r * d)) % n;
    const ds = ((s1 - s2) % n + n) % n;
    const dz = ((z1 - z2) % n + n) % n;
    let kRec = null, dRec = null;
    if (ds !== 0) {
      kRec = (dz * modInv(ds, n)) % n;
      dRec = ((((s1 * kRec - z1) % n) + n) % n * modInv(r, n)) % n;
    }
    mount.innerHTML = `
      <p class="mono-dim">Toy ECDSA algebra mod n = 19 with r = 5. Secret d = 7, reused nonce k = 10.</p>
      <div class="ac-row"><span>Signature 1: z₁ = 4 → s₁ = <strong style="color:var(--cyan)">${s1}</strong></span></div>
      <div class="ac-row"><label>Signature 2: z₂ = ${numInput('acSgZ', z2, 0, 18, 55)}</label><span>→ s₂ = <strong style="color:var(--cyan)">${s2}</strong></span></div>
      <div class="eq-box">${ds === 0 ? 'z₂ = z₁ gives identical signatures — no new information.' : `k = (z₁ − z₂)·(s₁ − s₂)⁻¹ = ${dz}·${ds}⁻¹ ≡ <strong style="color:var(--amber)">${kRec}</strong> (mod 19)<br/>d = (s₁·k − z₁)·r⁻¹ ≡ <strong style="color:var(--emerald)">${dRec}</strong> (mod 19) ${dRec === d ? '✓ PRIVATE KEY RECOVERED' : ''}`}</div>`;
    bindNum(mount, 'acSgZ', v => { s.z2 = v; }, redraw, 0, 18);
  },

  groups(mount, redraw) {
    const s = ST.groups;
    const { p, g } = s;
    const cycle = [];
    let v = g % p;
    for (let k = 1; k <= p; k++) { cycle.push(v); if (v === 1) break; v = (v * g) % p; }
    const ord = cycle.length;
    const n = p - 1;
    const divs = [];
    for (let d = 1; d <= n; d++) if (n % d === 0) divs.push(d);
    const pf = [];
    let m = n;
    for (let d = 2; d <= m; d++) while (m % d === 0) { pf.push(d); m /= d; }
    const sub = [...cycle].sort((a, b) => a - b);
    mount.innerHTML = `
      <div class="ac-row"><label>PRIME p ${numInput('acGrP', p, 3, 61, 60)}</label><label>ELEMENT g ${numInput('acGrG', g, 2, p - 1, 60)}</label><span class="mono-dim">p is snapped to the nearest prime ≤ your input (max 61)</span></div>
      <p class="mono-dim">Cycle of g: g¹, g², g³ … mod ${p} until it returns to 1:</p>
      <div class="ac-grid">${cycle.map((c, i) => `<span class="ac-cell ${c === 1 ? 'both' : 'on'}" title="${g}^${i + 1} mod ${p}">${c}</span>`).join('')}</div>
      <p class="mono-dim">Divisors of p − 1 = ${n} (Lagrange: the order must be one of these):</p>
      <div class="ac-grid">${divs.map(d => `<span class="ac-cell ${d === ord ? 'both' : ''}">${d}</span>`).join('')}</div>
      <div class="eq-box">order of ${g} mod ${p} = <strong style="color:var(--emerald)">${ord}</strong> ${ord === n ? '→ GENERATOR (visits every non-zero hour)' : `→ subgroup {${sub.join(', ')}} of size ${ord}, and ${n} = ${ord} × ${n / ord}`}<br/>p − 1 = ${pf.join(' · ')} &nbsp;→ Pohlig–Hellman's hardest sub-search has size <strong style="color:var(--amber)">${pf[pf.length - 1]}</strong></div>
      <p class="mono-dim">Try p = 31 (p − 1 = 2·3·5, very smooth) and compare the orders of g = 2, 3, 5. Try p = 47 (p − 1 = 2·23): only orders 1, 2, 23, 46 are possible.</p>`;
    const isPrime = x => { if (x < 2) return false; for (let d = 2; d * d <= x; d++) if (x % d === 0) return false; return true; };
    bindNum(mount, 'acGrP', x => { let q = x; while (q > 3 && !isPrime(q)) q--; s.p = q; if (s.g >= q) s.g = 2; }, redraw, 3, 61);
    bindNum(mount, 'acGrG', x => { s.g = x; }, redraw, 2, p - 1);
  },

  matrices(mount, redraw) {
    const s = ST.matrices;
    const q = 97;
    const md = x => ((x % q) + q) % q;
    const [a, b, c, d] = s.A;
    const e = s.noise ? [1, 0] : [0, 0];
    const bv = [md(a * s.s[0] + b * s.s[1] + e[0]), md(c * s.s[0] + d * s.s[1] + e[1])];
    const det = md(a * d - b * c);
    const di = det ? modInv(det, q) : 0;
    const inv = det ? [md(d * di), md(-b * di), md(-c * di), md(a * di)] : null;
    const sol = inv ? [md(inv[0] * bv[0] + inv[1] * bv[1]), md(inv[2] * bv[0] + inv[3] * bv[1])] : null;
    const ok = sol && sol[0] === s.s[0] && sol[1] === s.s[1];
    const cell = id => numInput(id, s.A[['acMxA', 'acMxB', 'acMxC', 'acMxD'].indexOf(id)], 0, 96, 52);
    mount.innerHTML = `
      <div class="ac-row"><span>A =</span> [[${cell('acMxA')}, ${cell('acMxB')}], [${cell('acMxC')}, ${cell('acMxD')}]] &nbsp; <span>s =</span> (${numInput('acMxS0', s.s[0], 0, 96, 52)}, ${numInput('acMxS1', s.s[1], 0, 96, 52)}) &nbsp; <span class="mono-dim">q = 97</span></div>
      <div class="ac-row"><button class="${s.noise ? 'btn-amber-sm' : 'btn-ghost-sm'}" id="acMxNoise">NOISE e = (1, 0): ${s.noise ? 'ON' : 'OFF'}</button></div>
      <div class="cx-readout-grid" style="grid-template-columns:1fr 1fr;">
        <div class="cx-stat"><span>PUBLISHED b = A·s${s.noise ? ' + e' : ''} mod 97</span><strong style="color:var(--amber)">(${bv.join(', ')})</strong></div>
        <div class="cx-stat"><span>det A = ${a}·${d} − ${b}·${c} mod 97</span><strong>${det}${det ? ` &nbsp;(det⁻¹ = ${di})` : ' → NOT INVERTIBLE'}</strong></div>
      </div>
      <div class="eq-box">${inv ? `A⁻¹ ≡ [[${inv[0]}, ${inv[1]}], [${inv[2]}, ${inv[3]}]] (mod 97)<br/>solve: A⁻¹·b ≡ <strong style="color:${ok ? 'var(--emerald)' : 'var(--crimson)'}">(${sol.join(', ')})</strong> ${ok ? '✓ secret s recovered' : `✗ true secret was (${s.s.join(', ')}) — the error got multiplied by A⁻¹ and smeared everywhere`}` : 'det ≡ 0: the two equations carry the same information, so s is not determined.'}</div>
      <p class="mono-dim">Toggle the noise: an error of just 1 throws the answer to a random-looking spot on the clock. That is why LWE needs lattices, not elimination.</p>`;
    ['acMxA', 'acMxB', 'acMxC', 'acMxD'].forEach((id, i) => bindNum(mount, id, x => { s.A = s.A.map((y, j) => (j === i ? x : y)); }, redraw, 0, 96));
    bindNum(mount, 'acMxS0', x => { s.s = [x, s.s[1]]; }, redraw, 0, 96);
    bindNum(mount, 'acMxS1', x => { s.s = [s.s[0], x]; }, redraw, 0, 96);
    mount.querySelector('#acMxNoise').addEventListener('click', () => { s.noise = !s.noise; redraw(); });
  },

  walshprimer(mount, redraw) {
    const s = ST.walshprimer;
    const n = s.n;
    const bits = Math.log2(n);
    const f = s.f.slice(0, n);
    const stages = [];
    let cur = [...f];
    for (let h = 1; h < n; h *= 2) {
      const nx = [...cur];
      for (let i = 0; i < n; i += 2 * h) for (let j = i; j < i + h; j++) { nx[j] = cur[j] + cur[j + h]; nx[j + h] = cur[j] - cur[j + h]; }
      stages.push([h, nx]);
      cur = nx;
    }
    const popc = x => { let c = 0; while (x) { c += x & 1; x >>= 1; } return c; };
    const direct = Array.from({ length: n }, (_, a) => f.reduce((acc, v, x) => acc + v * (popc(a & x) % 2 ? -1 : 1), 0));
    const same = direct.every((v, i) => v === cur[i]);
    let best = 1;
    for (let a = 1; a < n; a++) if (Math.abs(cur[a]) > Math.abs(cur[best])) best = a;
    const bin = a => a.toString(2).padStart(bits, '0');
    mount.innerHTML = `
      <div class="ac-pills">${[4, 8].map(k => `<button class="seg-btn ${k === n ? 'active' : ''}" data-wn="${k}">${k} ENTRIES (${Math.log2(k)} BITS)</button>`).join('')}</div>
      <div class="ac-row">f = ${f.map((v, i) => numInput('acWf' + i, v, -9, 9, 46)).join(' ')}</div>
      <table class="ac-table"><tr><th></th>${f.map((_, i) => `<th>${bin(i)}</th>`).join('')}<th></th></tr>
        <tr><th>INPUT</th>${f.map(v => `<td>${v}</td>`).join('')}<td class="mono-dim">index x</td></tr>
        ${stages.map(([h, arr], k) => `<tr><th>STAGE ${k + 1}</th>${arr.map(v => `<td${k === stages.length - 1 ? ' style="color:var(--emerald);font-weight:700"' : ''}>${v}</td>`).join('')}<td class="mono-dim">pairs ${h} apart: (a, b) → (a+b, a−b)</td></tr>`).join('')}
      </table>
      <div class="eq-box">output index = mask a. Largest |W(a)| for a ≠ 0: mask ${bin(best)} → <strong style="color:var(--amber)">${cur[best]}</strong><br/>direct check Σ f(x)·(±1 pattern of mask) for all ${n} masks: ${same ? '<strong style="color:var(--emerald)">matches ✓</strong>' : 'mismatch'} &nbsp;·&nbsp; work: ${n * bits} butterfly ops vs ${n * n} direct</div>
      <p class="mono-dim">Default 4-entry example is the primer's [5, 3, 2, 4] → [14, 0, 2, 4]. Enter ±1 values (e.g. 1, 1, 1, −1 = an AND gate) to see which XOR of input bits it agrees with most.</p>`;
    mount.querySelectorAll('[data-wn]').forEach(btn => btn.addEventListener('click', () => { s.n = Number(btn.dataset.wn); redraw(); }));
    f.forEach((_, i) => bindNum(mount, 'acWf' + i, x => { s.f = s.f.map((y, j) => (j === i ? x : y)); }, redraw, -9, 9));
  },

  hypothesis(mount, redraw) {
    const s = ST.hypothesis;
    const N = s.N, obs = Math.min(s.obs, N);
    const mu = N / 2, sd = Math.sqrt(N) / 2;
    const z = (obs - mu) / sd;
    const pTail = normalTail(z);
    const fa = pTail * s.tests;
    const eps = obs / N - 0.5;
    const need = eps > 0 ? Math.ceil((3 / (2 * eps)) ** 2) : Infinity;
    const verdict = z <= 0 ? ['NO EXCESS AT ALL', 'var(--crimson)'] : fa >= 0.5 ? ['LUCK EXPLAINS IT', 'var(--crimson)'] : fa >= 0.01 ? ['SUGGESTIVE — COLLECT MORE DATA', 'var(--amber)'] : ['SIGNAL (luck is very unlikely)', 'var(--emerald)'];
    const fmtP = x => x >= 0.001 ? x.toFixed(4) : x.toExponential(2);
    mount.innerHTML = `
      <label class="cx-slider-row"><span>SAMPLES N = <strong style="color:var(--cyan)">${N}</strong></span><input type="range" min="10" max="10000" step="10" value="${N}" id="acHyN" /></label>
      <div class="ac-row"><label>OBSERVED "HITS" ${numInput('acHyObs', obs, 0, N, 80)}</label><span class="mono-dim">under pure luck each sample hits with p = ½</span></div>
      <div class="ac-pills">${[1, 256, 65536].map(t => `<button class="seg-btn ${t === s.tests ? 'active' : ''}" data-ht="${t}">${t === 1 ? 'ONE HYPOTHESIS' : `${t.toLocaleString()} KEY GUESSES`}</button>`).join('')}</div>
      <div class="cx-readout-grid">
        <div class="cx-stat"><span>EXPECTED N·½</span><strong>${mu}</strong></div>
        <div class="cx-stat"><span>σ = √(N·½·½)</span><strong>${sd.toFixed(2)}</strong></div>
        <div class="cx-stat"><span>z = (obs − exp)/σ</span><strong style="color:var(--amber)">${z.toFixed(2)}</strong></div>
        <div class="cx-stat"><span>Pr[luck ≥ this]</span><strong>${fmtP(pTail)}</strong></div>
      </div>
      <div class="eq-box">expected lucky impostors among ${s.tests.toLocaleString()} test(s) = ${s.tests.toLocaleString()} × ${fmtP(pTail)} ≈ <strong>${fa < 0.01 ? fa.toExponential(1) : fa.toFixed(2)}</strong><br/>verdict: <strong style="color:${verdict[1]}">${verdict[0]}</strong>${eps > 0 ? `<br/>observed bias ε = ${eps.toFixed(4)} → samples for z ≈ 3: (3 / 2ε)² ≈ ${need.toLocaleString()}` : ''}</div>
      <p class="mono-dim">Try N = 100, hits = 60 (z = 2): suggestive as one test, hopeless among 256 guesses. Then raise N while keeping the same 60% rate.</p>`;
    mount.querySelector('#acHyN').addEventListener('input', e => { const nN = Number(e.target.value); s.obs = Math.round(s.obs / s.N * nN); s.N = nN; redraw(); });
    bindNum(mount, 'acHyObs', x => { s.obs = x; }, redraw, 0, N);
    mount.querySelectorAll('[data-ht]').forEach(btn => btn.addEventListener('click', () => { s.tests = Number(btn.dataset.ht); redraw(); }));
  },

  contfrac(mount, redraw) {
    const s = ST.contfrac;
    const terms = continuedFraction(s.num, s.den);
    const convs = convergents(terms);
    const target = s.num / s.den;
    mount.innerHTML = `
      <div class="ac-row"><label>NUMERATOR ${numInput('acCfA', s.num, 1, 999999999, 100)}</label><label>DENOMINATOR ${numInput('acCfB', s.den, 1, 999999999, 100)}</label><span class="mono-dim">= ${target.toFixed(6)}</span></div>
      <div class="eq-box">[${terms[0]}${terms.length > 1 ? '; ' + terms.slice(1).join(', ') : ''}]</div>
      <table class="ac-table"><tr><th>i</th><th>qᵢ</th><th>convergent hᵢ/kᵢ</th><th>decimal</th><th>|error|</th></tr>
        ${convs.slice(0, 10).map(([h, k], i) => `<tr><td>${i}</td><td>${terms[i]}</td><td style="color:var(--amber);font-weight:700">${h}/${k}</td><td>${(h / k).toFixed(6)}</td><td>${Math.abs(target - h / k).toExponential(1)}</td></tr>`).join('')}
      </table>
      <p class="mono-dim">Watch the error collapse by orders of magnitude whenever a large quotient appears. Try 355 / 113 or 229 / 263!</p>`;
    bindNum(mount, 'acCfA', v => { s.num = v; }, redraw, 1, 999999999);
    bindNum(mount, 'acCfB', v => { s.den = v; }, redraw, 1, 999999999);
  }
};

// One-sided standard-normal tail Pr[Z ≥ z] (erfc approximation, relative error < 1.2e-7).
export function normalTail(z) {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.5 * x);
  const erfc = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? erfc / 2 : 1 - erfc / 2;
}
