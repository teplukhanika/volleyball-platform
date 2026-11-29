import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';
import { escapeHtml } from '../format.js';

initLayout();

const mount = document.getElementById('history-list');

async function loadHistory() {
  if (!mount) return;
  mount.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  try {
    const { items } = await apiRequest('/tournaments?status=finished&limit=50', { skipSeason: true });
    if (!items || items.length === 0) {
      mount.innerHTML = `<div class="state-box">${t('state_empty_history')}</div>`;
      return;
    }

    mount.innerHTML = `<div class="stack-md">${items.map((tr) => `
      <a class="entity-card card-compact" href="/tournaments/${encodeURIComponent(tr.slug)}" style="padding:20px;">
        <div class="card-header" style="margin-bottom:10px;">
          <h2 class="entity-name">${escapeHtml(tr.season)} — ${escapeHtml(tr.name)}</h2>
          <span class="badge badge-accent">${escapeHtml(tr.location || 'Україна')}</span>
        </div>
        ${tr.champion_team_name ? `
          <div class="meta-list" style="margin:8px 0;">
            <div class="meta-item"><div class="meta-label">🥇 Золото</div><div class="meta-value">${escapeHtml(tr.champion_team_name)}</div></div>
            <div class="meta-item"><div class="meta-label">🥈 Срібло</div><div class="meta-value">${escapeHtml(tr.runner_up_team_name || '—')}</div></div>
            <div class="meta-item"><div class="meta-label">🥉 Бронза</div><div class="meta-value">${escapeHtml(tr.third_place_team_name || '—')}</div></div>
            <div class="meta-item"><div class="meta-label">⭐ MVP</div><div class="meta-value">${escapeHtml(tr.mvp_name || '—')}</div></div>
          </div>
        ` : ''}
        ${tr.notes ? `<div class="entity-meta">${escapeHtml(tr.notes)}</div>` : ''}
      </a>
    `).join('')}</div>`;
  } catch (_err) {
    mount.innerHTML = `<div class="state-box is-error">${t('state_error')}</div>`;
  }
}

loadHistory();
window.addEventListener('vp:langchange', loadHistory);
window.addEventListener('vp:divisionchange', loadHistory);
