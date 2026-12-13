// NULLSPACE // Taxonomy-Driven Curriculum & Operations Hub (Pillars, Tiers, Prereqs, 3-Star Mastery, Save Codes)

import { CONTRACTS, CONTRACT_ORDER, OPERATIVE_RANKS } from './contracts.js';
import { PILLARS, TIERS, OP_TAXONOMY, getOpStars, renderStarsText, getRecommendedNextOp } from './ontology.js';

export function getOperativeRank(solvedCount) {
  let rank = OPERATIVE_RANKS[0];
  for (const r of OPERATIVE_RANKS) {
    if (solvedCount >= r.min) rank = r;
  }
  return rank;
}

export class OpsMapModal {
  constructor(audio, onSelectContract, onImportSave, onOpenForge, onOpenDrill, onResetAll) {
    this.audio = audio;
    this.onSelectContract = onSelectContract;
    this.onImportSave = onImportSave;
    this.onOpenForge = onOpenForge;
    this.onOpenDrill = onOpenDrill;
    this.onResetAll = onResetAll;
    this.pillarFilter = 'ALL';
    this.tierFilter = 'ALL';
    this.mount();
  }

  mount() {
    const overlay = document.createElement('div');
    overlay.id = 'opsOverlay';
    overlay.className = 'codex-overlay hidden';
    overlay.innerHTML = `
      <div class="codex-modal ops-modal" role="dialog" aria-modal="true" aria-label="New Meridian Operations Hub">
        <header class="codex-head">
          <div class="codex-head-left">
            <span class="codex-badge">CURRICULUM // OPS HUB</span>
            <span class="codex-subtitle" id="opsRankHeader">5 ACADEMIC PILLARS · 18 REAL-MATH OPERATIONS</span>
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
    this.lastState = state;
    this.lastDaily = dailyContract;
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
    const totalStars = CONTRACT_ORDER.reduce((acc, id) => acc + getOpStars(id, state.solved, state.mastery), 0);
    const maxStars = total * 3;
    const rank = getOperativeRank(solvedCount);
    const recId = getRecommendedNextOp(CONTRACT_ORDER, state.solved);
    const recOp = CONTRACTS[recId];

    this.overlay.querySelector('#opsRankHeader').textContent =
      `${rank.badge} ${rank.title} · ${solvedCount}/${total} BREACHED · ★ ${totalStars}/${maxStars}`;

    // Pillar Filter Bar
    const pillarBtns = [
      `<button class="filter-pill ${this.pillarFilter === 'ALL' ? 'active' : ''}" data-pf="ALL">ALL (${total})</button>`,
      ...Object.values(PILLARS).map(p => {
        const count = CONTRACT_ORDER.filter(id => OP_TAXONOMY[id]?.pillar === p.id).length;
        const done = CONTRACT_ORDER.filter(id => OP_TAXONOMY[id]?.pillar === p.id && state.solved[id]).length;
        return `<button class="filter-pill ${this.pillarFilter === p.id ? 'active' : ''}" data-pf="${p.id}" style="--pill-col:${p.color}">
          ${p.short} ${done}/${count}
        </button>`;
      })
    ].join('');

    // Tier Filter Bar
    const tierBtns = [
      `<button class="filter-pill ${this.tierFilter === 'ALL' ? 'active' : ''}" data-tf="ALL">ALL TIERS</button>`,
      ...Object.values(TIERS).map(t => `<button class="filter-pill ${this.tierFilter === String(t.id) ? 'active' : ''}" data-tf="${t.id}">${t.code} ${t.label}</button>`)
    ].join('');

    // Filter Operations
    const filtered = CONTRACT_ORDER.filter(id => {
      const meta = OP_TAXONOMY[id] || { pillar: 'SYMMETRIC', tier: 2 };
      if (this.pillarFilter !== 'ALL' && meta.pillar !== this.pillarFilter) return false;
      if (this.tierFilter !== 'ALL' && String(meta.tier) !== this.tierFilter) return false;
      return true;
    });

    const cardsHtml = filtered.map(id => {
      const c = CONTRACTS[id];
      const meta = OP_TAXONOMY[id] || { pillar: 'SYMMETRIC', tier: 2, requires: [] };
      const pillar = PILLARS[meta.pillar];
      const tier = TIERS[meta.tier];
      const solved = Boolean(state.solved[id]);
      const active = state.contractId === id;
      const isRec = id === recId;
      const stars = getOpStars(id, state.solved, state.mastery);
      const reqTags = meta.requires.length
        ? meta.requires.map(r => `<span class="req-tag ${state.solved[r] ? 'met' : ''}">${CONTRACTS[r]?.code || r}</span>`).join('')
        : '<span class="req-tag met">NO PREREQS</span>';

      return `
        <article class="ops-card ${solved ? 'solved' : ''} ${active ? 'active' : ''} ${isRec ? 'recommended' : ''}" data-launch="${id}">
          <div class="ops-card-top">
            <span class="ops-code">${c.code} · <span style="color:${pillar.color}">${pillar.short}</span></span>
            <div style="display:flex;align-items:center;gap:5px;">
              <span class="cx-tier" style="color:${tier.color};background:rgba(255,255,255,0.06)">${tier.code}</span>
              <span class="star-badge ${stars === 3 ? 'gold' : ''}" title="★ Breached · ★★ Coded in Python · ★★★ Pareto Optimal">${renderStarsText(stars)}</span>
            </div>
          </div>
          <h3 class="ops-title">${c.name} ${isRec && !solved ? '<span class="rec-tag">NEXT</span>' : ''}</h3>
          <div class="ops-meta">${c.sourceTag}</div>
          <p class="ops-brief">${c.briefing}</p>
          <div class="req-row">PREREQS: ${reqTags}</div>
          ${
            solved
              ? `<div class="ops-intel"><strong>// INTEL:</strong> ${c.intelDrop}</div>`
              : `<div class="ops-reward">UNLOCKS: <span>${c.rewardModule}</span></div>`
          }
          <div class="ops-card-foot">
            <span class="mono-dim">${c.district}</span>
            <button class="btn-primary-sm" data-launch-btn="${id}">${active ? 'RESUME' : solved ? 'REPLAY' : 'DEPLOY ▸'}</button>
          </div>
        </article>
      `;
    }).join('');

    const dailySolved = Boolean(state.solved.daily);
    const dScore = state.lastScores.daily;

    this.overlay.querySelector('#opsContent').innerHTML = `
      <section class="ops-top-grid">
        <div class="ops-banner rec-banner">
          <div class="ops-banner-left">
            <div class="ops-kicker">RECOMMENDED NEXT OPERATION // GUIDED CURRICULUM</div>
            <h3 class="ops-title" style="margin:3px 0">${recOp.code}: ${recOp.name}</h3>
            <p class="ops-brief" style="margin:0">${recOp.objective}</p>
          </div>
          <button class="btn-primary-sm" data-launch-btn="${recId}">DEPLOY ${recOp.code} ▸</button>
        </div>

        <div class="ops-banner">
          <div class="ops-banner-left">
            <div class="ops-kicker">DAILY ZERO-DAY // ${dailyContract.data.dateStr}</div>
            <h3 class="ops-title" style="margin:3px 0">SEED ${dailyContract.data.seedHex}</h3>
            <p class="ops-brief" style="margin:0">Fresh daily Speck32/64 target · 3-star Pareto leaderboard</p>
          </div>
          <div class="ops-banner-actions">
            ${dailySolved ? '<button class="btn-amber-sm" id="btnCopyReceipt">COPY RECEIPT</button>' : ''}
            <button class="btn-amber-sm" data-launch-btn="daily">${dailySolved ? 'REPLAY' : 'LAUNCH ▸'}</button>
          </div>
        </div>
      </section>

      <section class="rig-bar">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div class="filter-group">${pillarBtns}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn-amber-sm" id="btnOpenDrill">⚡ 60s DRILL</button>
            <button class="btn-amber-sm" id="btnOpenForge">⚡ CIPHER FORGE</button>
            <button class="btn-ghost-sm" id="btnExportSave">EXPORT SAVE</button>
            <button class="btn-ghost-sm" id="btnImportSave">IMPORT</button>
            <button class="btn-danger-sm" id="btnResetAll" title="Clear all solved progress and replay from scratch">↺ RESET ALL</button>
          </div>
        </div>
        <div class="filter-group" style="margin-top:6px;">${tierBtns}</div>
      </section>

      <div class="mono-dim" style="display:flex;justify-content:space-between;">
        <span>SHOWING ${filtered.length} OF ${total} OPERATIONS</span>
        <span>MASTERY: ★ Breached · ★★ Python 3 · ★★★ Pareto Optimal</span>
      </div>

      <section class="ops-grid">${cardsHtml}</section>
    `;

    this.overlay.querySelectorAll('[data-pf]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.pillarFilter = btn.dataset.pf;
        this.audio?.playClick(480, 0.05);
        this.render(state, dailyContract);
      });
    });

    this.overlay.querySelectorAll('[data-tf]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.tierFilter = btn.dataset.tf;
        this.audio?.playClick(540, 0.05);
        this.render(state, dailyContract);
      });
    });

    this.overlay.querySelectorAll('[data-launch-btn]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        this.close();
        this.onSelectContract(btn.dataset.launchBtn);
      });
    });

    this.overlay.querySelectorAll('[data-launch]').forEach(card => {
      card.addEventListener('click', () => {
        this.close();
        this.onSelectContract(card.dataset.launch);
      });
    });

    this.overlay.querySelector('#btnResetAll')?.addEventListener('click', () => {
      if (window.confirm('Reset ALL puzzle progress, mastery stars, and scores back to 0/26?')) {
        this.close();
        this.onResetAll?.();
      }
    });

    this.overlay.querySelector('#btnOpenDrill')?.addEventListener('click', () => {
      this.close();
      this.onOpenDrill?.();
    });

    this.overlay.querySelector('#btnOpenForge')?.addEventListener('click', () => {
      this.close();
      this.onOpenForge?.();
    });

    const exportBtn = this.overlay.querySelector('#btnExportSave');
    exportBtn?.addEventListener('click', () => {
      const payload = btoa(JSON.stringify({ v: 4, solved: state.solved, mastery: state.mastery }));
      navigator.clipboard?.writeText(payload).catch(() => {});
      exportBtn.textContent = 'COPIED ✓';
      this.audio?.playClick(760, 0.12);
    });

    this.overlay.querySelector('#btnImportSave')?.addEventListener('click', () => {
      const code = window.prompt('Paste NULLSPACE Operative Save Code:');
      if (!code) return;
      try {
        const parsed = JSON.parse(atob(code.trim()));
        if (parsed && parsed.solved) {
          this.onImportSave?.(parsed.solved, parsed.mastery || {});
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
        const receipt = `NULLSPACE // DAILY ${dailyContract.data.dateStr} | SEED ${dailyContract.data.seedHex} | OPS: ${dScore?.ops ?? 3} | ${solvedCount}/${total} (${rank.title}) | ★${totalStars}/${maxStars}`;
        navigator.clipboard?.writeText(receipt).catch(() => {});
        copyBtn.textContent = 'COPIED ✓';
        this.audio?.playClick(880, 0.14);
      });
    }
  }
}
