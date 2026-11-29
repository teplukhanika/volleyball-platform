import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';
import { escapeHtml, formatDate, formatStatus } from '../format.js';

initLayout();

const mount = document.getElementById('tournaments-list');

async function loadTournaments() {
  if (!mount) return;
  mount.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  try {
    const { items } = await apiRequest('/tournaments');
    if (!items || items.length === 0) {
      mount.innerHTML = `<div class="state-box">${t('state_empty_tournaments')}</div>`;
      return;
    }
    mount.innerHTML = `<div class="grid-2">${items.map((tr) => `
      <a class="entity-card card-compact" href="/tournaments/${encodeURIComponent(tr.slug)}">
        <div class="card-header" style="margin-bottom:8px;">
          <h2 class="entity-name">${escapeHtml(tr.name)}</h2>
          <span class="badge badge-accent">${escapeHtml(formatStatus(tr.status))}</span>
        </div>
        <div class="entity-meta">${t('label_season')}: ${escapeHtml(tr.season)} · ${escapeHtml(formatDate(tr.start_date))}${tr.end_date ? ' — ' + escapeHtml(formatDate(tr.end_date)) : ''}</div>
        <div class="entity-meta">${escapeHtml(tr.location || '—')} · ${t('label_teams_count')}: ${tr.teams_count} · ${t('label_matches')}: ${tr.matches_count}</div>
      </a>
    `).join('')}</div>`;
  } catch (_err) {
    mount.innerHTML = `<div class="state-box is-error">${t('state_error')}</div>`;
  }
}

loadTournaments();
window.addEventListener('vp:langchange', loadTournaments);

window.addEventListener('vp:divisionchange', loadTournaments);

window.addEventListener('vp:seasonchange', loadTournaments);
