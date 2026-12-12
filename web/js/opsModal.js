// NULLSPACE // New Meridian Operations Map, Story Dossiers, Rig Upgrades & Daily Bounty Board

import { CONTRACTS, CONTRACT_ORDER, OPERATIVE_RANKS } from './contracts.js';

export function getOperativeRank(solvedCount) {
  let rank = OPERATIVE_RANKS[0];
  for (const r of OPERATIVE_RANKS) {
    if (solvedCount >= r.min) rank = r;
  }
  return rank;
}

export class OpsMapModal {
  constructor(audio, onSelectContract, onImportSave) {
    this.audio = audio;
    this.onSelectContract = onSelectContract;
    this.onImportSave = onImportSave;
    this.mount();
  }

  mount() {
    const overlay = document.createElement('div');
    overlay.id = 'opsOverlay';
    overlay.className = 'codex-overlay hidden';
    overlay.innerHTML = `
      <div class="codex-modal ops-modal" role="dialog" aria-modal="true" aria-label="New Meridian Operations Map">
        <header class="codex-head">
          <div class="codex-head-left">
            <span class="codex-badge">NEW MERIDIAN // 2049</span>
            <span class="codex-subtitle" id="opsRankHeader">OPERATIONS BOARD &amp; RIG TELEMETRY</span>
          </div>
          <div class="codex-head-right">
            <button id="opsClose" class="btn-ghost-sm">ESC ✕</button>
          </div>
        </header>
        <div id="opsContent" class="ops-scroll"></div>
      </div>
    `;
    document.body.appendChild(overlay);
    this.overlay = overlay;

    overlay.addEventListener('click', e => {
      if (e.target === overlay) this.close();
    });
    overlay.querySelector('#opsClose').addEventListener('click', () => this.close());
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !this.overlay.classList.contains('hidden')) this.close();
    });
  }

  open(state, dailyContract) {
    this.render(state, dailyContract);
    this.overlay.classList.remove('hidden');
    this.audio?.playClick(540, 0.08);
  }

  close() {
    this.overlay.classList.add('hidden');
    this.audio?.playClick(300, 0.06);
  }

  render(state, dailyContract) {
    const solvedCount = CONTRACT_ORDER.filter(id => state.solved[id]).length;
    const total = CONTRACT_ORDER.length;
    const rank = getOperativeRank(solvedCount);
    this.overlay.querySelector('#opsRankHeader').textContent =
      `CLEARANCE: ${rank.badge} ${rank.title} · ${solvedCount}/${total} VAULTS BREACHED`;

    const modulesHtml = CONTRACT_ORDER.map(id => {
      const c = CONTRACTS[id];
      const unlocked = Boolean(state.solved[id]);
      return `<span class="rig-chip ${unlocked ? 'unlocked' : ''}">${unlocked ? '◆' : '◇'} ${c.rewardModule}</span>`;
    }).join('');

    const cardsHtml = CONTRACT_ORDER.map(id => {
      const c = CONTRACTS[id];
      const solved = Boolean(state.solved[id]);
      const active = state.contractId === id;
      const sc = state.lastScores[id];
      return `
        <article class="ops-card ${solved ? 'solved' : ''} ${active ? 'active' : ''}" data-launch="${id}">
          <div class="ops-card-top">
            <span class="ops-code">${c.code} · ${c.district}</span>
            <span class="cx-tier ${solved ? 'tier-op' : id === 'walsh' ? 'tier-frontier' : 'tier-core'}">
              ${solved ? 'BREACHED ✓' : active ? 'ACTIVE' : c.act.split('//')[0].trim()}
            </span>
          </div>
          <h3 class="ops-title">${c.name}</h3>
          <div class="ops-meta">BROKER: <strong>${c.broker}</strong> · ${c.sourceTag}</div>
          <p class="ops-brief">${c.briefing}</p>
          ${
            solved
              ? `<div class="ops-intel"><strong>// DECRYPTED INTEL:</strong> ${c.intelDrop}</div>`
              : `<div class="ops-reward">UNLOCKS RIG MODULE: <span>${c.rewardModule}</span></div>`
          }
          <div class="ops-card-foot">
            <span class="mono-dim">${sc ? `BEST: ${sc.ops} ops · ${sc.queries} queries` : 'STATUS: SEALED'}</span>
            <button class="btn-primary-sm" data-launch-btn="${id}">${active ? 'RESUME' : solved ? 'REPLAY' : 'DEPLOY ▸'}</button>
          </div>
        </article>
      `;
    }).join('');

    const dailySolved = Boolean(state.solved.daily);
    const dScore = state.lastScores.daily;

    this.overlay.querySelector('#opsContent').innerHTML = `
      <section class="ops-banner">
        <div class="ops-banner-left">
          <div class="ops-kicker">DAILY SEEDED ZERO-DAY BOUNTY // ${dailyContract.data.dateStr}</div>
          <h3 class="ops-title" style="margin:3px 0">${dailyContract.name} · SEED ${dailyContract.data.seedHex}</h3>
          <p class="ops-brief" style="margin:0">${dailyContract.briefing}</p>
        </div>
        <div class="ops-banner-actions">
          ${
            dailySolved
              ? `<button class="btn-amber-sm" id="btnCopyReceipt">COPY BREACH RECEIPT</button>`
              : ''
          }
          <button class="btn-primary-sm" data-launch-btn="daily">${dailySolved ? 'REPLAY DAILY' : 'ACCEPT BOUNTY ▸'}</button>
        </div>
      </section>

      <section class="rig-bar">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <div class="mono-dim">INSTALLED CYBERDECK HARDWARE MODULES (${solvedCount}/${total}):</div>
          <div style="display:flex;gap:6px;">
            <button class="btn-ghost-sm" id="btnExportSave">EXPORT SAVE CODE</button>
            <button class="btn-ghost-sm" id="btnImportSave">IMPORT SAVE</button>
          </div>
        </div>
        <div class="rig-chips">${modulesHtml}</div>
      </section>

      <section class="ops-grid">${cardsHtml}</section>
    `;

    this.overlay.querySelectorAll('[data-launch-btn]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.dataset.launchBtn;
        this.close();
        this.onSelectContract(id);
      });
    });

    this.overlay.querySelectorAll('[data-launch]').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.launch;
        this.close();
        this.onSelectContract(id);
      });
    });

    const exportBtn = this.overlay.querySelector('#btnExportSave');
    exportBtn?.addEventListener('click', () => {
      const payload = btoa(JSON.stringify({ v: 3, solved: state.solved }));
      navigator.clipboard?.writeText(payload).catch(() => {});
      exportBtn.textContent = 'SAVE COPIED ✓';
      this.audio?.playClick(760, 0.12);
    });

    const importBtn = this.overlay.querySelector('#btnImportSave');
    importBtn?.addEventListener('click', () => {
      const code = window.prompt('Paste NULLSPACE Operative Save Code:');
      if (!code) return;
      try {
        const parsed = JSON.parse(atob(code.trim()));
        if (parsed && parsed.solved) {
          this.onImportSave?.(parsed.solved);
          this.render(state, dailyContract);
        }
      } catch {
        window.alert('Invalid save code.');
      }
    });

    const copyBtn = this.overlay.querySelector('#btnCopyReceipt');
    if (copyBtn) {
      copyBtn.addEventListener('click', e => {
        e.stopPropagation();
        const receipt = `NULLSPACE // DAILY ZERO-DAY ${dailyContract.data.dateStr} | SEED ${dailyContract.data.seedHex} | KEY RECOVERED | OPS: ${dScore?.ops ?? 3} | CLEARANCE: ${solvedCount}/${total} (${rank.title})`;
        navigator.clipboard?.writeText(receipt).catch(() => {});
        copyBtn.textContent = 'RECEIPT COPIED ✓';
        this.audio?.playClick(880, 0.14);
      });
    }
  }
}
