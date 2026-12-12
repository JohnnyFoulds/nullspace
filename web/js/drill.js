// NULLSPACE // 60-Second Mathemagics & Cryptanalysis Speed-Drill Gauntlet (Endless Replayability!)
// Real mental math & crypto reflexes: Hex/Binary, XOR Cancellation, Mod-256 Clocks, Euclidean GCD, ARX Peels.

import { hex2, gcd } from './crypto.js';

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeUniqueOptions(correctStr, genWrong) {
  const set = new Set([correctStr]);
  let guard = 0;
  while (set.size < 4 && guard < 40) {
    guard++;
    const w = genWrong();
    if (w && w !== correctStr) set.add(w);
  }
  return shuffle(Array.from(set));
}

export function generateDrillQuestion() {
  const kind = randInt(0, 4);

  if (kind === 0) {
    // Mathemagics: 4-bit Binary <-> Hex Nibble
    const v = randInt(2, 15);
    const bin = v.toString(2).padStart(4, '0');
    const hex = '0x' + v.toString(16).toUpperCase();
    return {
      tag: 'MATHEMAGICS · NIBBLE',
      prompt: `Convert binary nibble  ${bin}₂  to Hex:`,
      explain: `${bin}₂ = ${((v >> 3) & 1) * 8}+${((v >> 2) & 1) * 4}+${((v >> 1) & 1) * 2}+${v & 1} = ${v} = ${hex}`,
      answer: hex,
      options: makeUniqueOptions(hex, () => '0x' + randInt(1, 15).toString(16).toUpperCase())
    };
  }

  if (kind === 1) {
    // XOR Involution / Quick Nibble XOR
    const a = randInt(1, 15);
    const b = randInt(1, 15);
    const ans = '0x' + (a ^ b).toString(16).toUpperCase();
    return {
      tag: 'XOR CANCELLATION',
      prompt: `Compute  0x${a.toString(16).toUpperCase()}  ⊕  0x${b.toString(16).toUpperCase()} :`,
      explain: `${a.toString(2).padStart(4, '0')} ⊕ ${b.toString(2).padStart(4, '0')} = ${(a ^ b).toString(2).padStart(4, '0')} = ${ans}`,
      answer: ans,
      options: makeUniqueOptions(ans, () => '0x' + randInt(0, 15).toString(16).toUpperCase())
    };
  }

  if (kind === 2) {
    // Modular Clock (mod 256 wrap)
    const a = randInt(220, 255);
    const b = randInt(8, 60);
    const ansNum = (a + b) & 0xff;
    const ans = String(ansNum);
    return {
      tag: 'MOD-256 CLOCK',
      prompt: `What is  (${a} + ${b}) mod 256 ?`,
      explain: `${a} + ${b} = ${a + b}, subtract 256 -> ${ansNum}`,
      answer: ans,
      options: makeUniqueOptions(ans, () => String((ansNum + randInt(-14, 14) + 256) & 0xff))
    };
  }

  if (kind === 3) {
    // Euclidean GCD (Bellcore CRT intuition)
    const primes = [3, 5, 7, 11, 13];
    const g = primes[randInt(0, primes.length - 1)];
    const m1 = randInt(2, 7);
    let m2 = randInt(2, 7);
    while (gcd(m1, m2) !== 1) m2 = randInt(2, 9);
    const x = g * m1;
    const y = g * m2;
    const ans = String(g);
    return {
      tag: 'EUCLIDEAN GCD',
      prompt: `Find  gcd(${x}, ${y}) :`,
      explain: `${x} = ${g}×${m1} and ${y} = ${g}×${m2}, coprime -> gcd = ${g}`,
      answer: ans,
      options: makeUniqueOptions(ans, () => String(primes[randInt(0, primes.length - 1)] * (randInt(0, 1) ? 1 : 2)))
    };
  }

  // Carry-free MSB / Crib Peel
  const plain = randInt(0x41, 0x5a); // 'A'..'Z'
  const key = randInt(0x10, 0x3f);
  const c = plain ^ key;
  const ans = hex2(key);
  return {
    tag: 'CRIB KEY PEEL',
    prompt: `C = ${hex2(c)} and P = ${hex2(plain)} ('${String.fromCharCode(plain)}'). Recover K = C ⊕ P:`,
    explain: `${hex2(c)} ⊕ ${hex2(plain)} = ${ans}`,
    answer: ans,
    options: makeUniqueOptions(ans, () => hex2(key ^ (1 << randInt(0, 5))))
  };
}

export class SpeedDrillModal {
  constructor(audio) {
    this.audio = audio;
    this.running = false;
    this.timerId = null;
    this.timeLeft = 60;
    this.score = 0;
    this.streak = 0;
    this.correct = 0;
    this.total = 0;
    this.currentQ = null;
    this.lastFeedback = 'Press 1–4 or click answers. Build streaks for ×4 combo!';
    this.bestScore = Number(localStorage.getItem('nullspace_drill_best_v1') || 0);
    this.mount();
  }

  mount() {
    const overlay = document.createElement('div');
    overlay.id = 'drillOverlay';
    overlay.className = 'codex-overlay hidden';
    overlay.innerHTML = `
      <div class="codex-modal ops-modal" style="max-width:640px;height:auto;max-height:86vh;" role="dialog" aria-modal="true" aria-label="NULLSPACE 60s Mathemagics & Crypto Speed-Drill">
        <header class="codex-head">
          <div class="codex-head-left">
            <span class="codex-badge">⚡ 60s CRYPTO DRILL</span>
            <span class="codex-subtitle" id="drillBestLbl">MATHEMAGICS &amp; CRYPTANALYSIS REFLEX GAUNTLET</span>
          </div>
          <div class="codex-head-right">
            <button id="drillClose" class="btn-ghost-sm">ESC ✕</button>
          </div>
        </header>
        <div id="drillBody" class="ops-scroll" style="gap:12px;"></div>
      </div>
    `;
    document.body.appendChild(overlay);
    this.overlay = overlay;
    overlay.addEventListener('click', e => { if (e.target === overlay) this.close(); });
    overlay.querySelector('#drillClose').addEventListener('click', () => this.close());
    window.addEventListener('keydown', e => {
      if (this.overlay.classList.contains('hidden')) return;
      if (e.key === 'Escape') this.close();
      if (this.running && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (this.currentQ?.options[idx]) this.answer(this.currentQ.options[idx]);
      }
    });
  }

  open() {
    this.stopTimer();
    this.running = false;
    this.timeLeft = 60;
    this.score = 0;
    this.streak = 0;
    this.correct = 0;
    this.total = 0;
    this.currentQ = generateDrillQuestion();
    this.lastFeedback = '60 seconds on the clock. Real Hex, XOR, Mod-256, GCD & Crib Peels!';
    this.overlay.classList.remove('hidden');
    this.audio?.playClick(600, 0.08);
    this.render();
  }

  close() {
    this.stopTimer();
    this.running = false;
    this.overlay.classList.add('hidden');
    this.audio?.playClick(300, 0.06);
  }

  stopTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  startRun() {
    this.stopTimer();
    this.running = true;
    this.timeLeft = 60;
    this.score = 0;
    this.streak = 0;
    this.correct = 0;
    this.total = 0;
    this.currentQ = generateDrillQuestion();
    this.lastFeedback = 'GO! Use keys 1–4 or click!';
    this.audio?.playClick(740, 0.14);
    this.timerId = setInterval(() => {
      this.timeLeft--;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.running = false;
        this.stopTimer();
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          try { localStorage.setItem('nullspace_drill_best_v1', String(this.bestScore)); } catch {}
        }
        this.audio?.playBreachChord();
        this.lastFeedback = `RUN COMPLETE! Final Score: ${this.score} (${this.correct}/${this.total} correct · Best: ${this.bestScore})`;
      }
      this.render();
    }, 1000);
    this.render();
  }

  answer(choice) {
    if (!this.running || !this.currentQ) return;
    this.total++;
    if (choice === this.currentQ.answer) {
      this.correct++;
      this.streak++;
      const mult = Math.min(4, 1 + Math.floor(this.streak / 3));
      this.score += 100 * mult;
      this.lastFeedback = `✓ +${100 * mult} (×${mult} streak) · ${this.currentQ.explain}`;
      this.audio?.playClick(580 + Math.min(8, this.streak) * 45, 0.09);
    } else {
      this.streak = 0;
      this.lastFeedback = `✕ Answer was ${this.currentQ.answer} · ${this.currentQ.explain}`;
      this.audio?.playSpark(3);
    }
    this.currentQ = generateDrillQuestion();
    this.render();
  }

  render() {
    const acc = this.total ? Math.round((this.correct / this.total) * 100) : 100;
    const mult = Math.min(4, 1 + Math.floor(this.streak / 3));
    this.overlay.querySelector('#drillBestLbl').textContent = `PERSONAL BEST: ${this.bestScore.toLocaleString()} PTS · KEYS 1–4 SUPPORTED`;
    const body = this.overlay.querySelector('#drillBody');

    body.innerHTML = `
      <div class="speck-grid">
        <div class="speck-cell"><div class="speck-k">TIME LEFT</div><div class="speck-v" style="color:${this.timeLeft <= 10 ? 'var(--crimson)' : 'var(--cyan)'}">${this.timeLeft}s</div></div>
        <div class="speck-cell"><div class="speck-k">SCORE</div><div class="speck-v">${this.score.toLocaleString()}</div></div>
        <div class="speck-cell"><div class="speck-k">STREAK / COMBO</div><div class="speck-v">${this.streak} (×${mult})</div></div>
        <div class="speck-cell"><div class="speck-k">ACCURACY</div><div class="speck-v">${acc}% (${this.correct}/${this.total})</div></div>
      </div>

      <div class="rig-bar" style="padding:14px;">
        <div class="ops-kicker">${this.currentQ.tag}</div>
        <div style="font-family:var(--mono);font-size:15px;font-weight:800;color:var(--text);margin:8px 0 14px;">${this.currentQ.prompt}</div>
        <div class="bit-row" style="grid-template-columns:repeat(2,1fr);gap:8px;">
          ${this.currentQ.options.map((opt, idx) => `
            <button class="bit-switch ${this.running ? 'on' : ''}" data-drill-opt="${opt}" ${this.running ? '' : 'disabled'}>
              <span class="bit-val">${opt}</span>
              <span class="bit-wt">[${idx + 1}]</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="mono-dim" style="min-height:18px;color:var(--cyan);">${this.lastFeedback}</div>

      <div class="probe-actions">
        <span class="mono-dim">Trains real Book 0 / Mathemagics / ARX mental fluency</span>
        <button class="btn-primary-sm" id="btnDrillStart">${this.running ? 'RESTART 60s RUN' : '⚡ START 60s DRILL ▸'}</button>
      </div>
    `;

    body.querySelector('#btnDrillStart').addEventListener('click', () => this.startRun());
    body.querySelectorAll('[data-drill-opt]').forEach(btn => {
      btn.addEventListener('click', () => this.answer(btn.dataset.drillOpt));
    });
  }
}
