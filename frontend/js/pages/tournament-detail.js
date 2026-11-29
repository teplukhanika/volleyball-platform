import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';
import { escapeHtml, formatDate, formatStatus, renderMatchRow, getPathSegment } from '../format.js';

initLayout();

const mount = document.getElementById('tournament-detail');
const slug = getPathSegment(1);

async function loadTournament() {
  if (!mount) return;
  mount.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  try {
    const { tournament } = await apiRequest(`/tournaments/${encodeURIComponent(slug)}`);

    const teamsHtml = (tournament.teams || []).length > 0
      ? `<div class="grid-3">${tournament.teams.map((tm) => `
          <a class="entity-card card-compact" href="/teams/${encodeURIComponent(tm.team_slug)}">
            <div class="entity-name">${escapeHtml(tm.team_name)}</div>
            <div class="entity-meta">${escapeHtml(tm.city || '—')}${tm.seed ? ' · #' + tm.seed : ''}</div>
          </a>
        `).join('')}</div>`
      : `<div class="state-box">${t('state_empty_teams')}</div>`;

    const matchesHtml = (tournament.matches || []).length > 0
      ? `<div class="match-list">${tournament.matches.map((m) => renderMatchRow({ ...m, tournament_name: tournament.name })).join('')}</div>`
      : `<div class="state-box">${t('state_empty_matches')}</div>`;

    mount.innerHTML = `
      <div class="stack-lg">
        <section class="card">
          <h1 class="page-title">${escapeHtml(tournament.name)}</h1>
          <div class="page-rule"></div>
          <div class="meta-list">
            <div class="meta-item"><div class="meta-label">${t('label_season')}</div><div class="meta-value">${escapeHtml(tournament.season)}</div></div>
            <div class="meta-item"><div class="meta-label">${t('label_status')}</div><div class="meta-value">${escapeHtml(formatStatus(tournament.status))}</div></div>
            <div class="meta-item"><div class="meta-label">${t('label_dates')}</div><div class="meta-value">${escapeHtml(formatDate(tournament.start_date))}${tournament.end_date ? ' — ' + escapeHtml(formatDate(tournament.end_date)) : ''}</div></div>
            <div class="meta-item"><div class="meta-label">${t('label_location')}</div><div class="meta-value">${escapeHtml(tournament.location || '—')}</div></div>
            <div class="meta-item"><div class="meta-label">${t('label_win_sets')}</div><div class="meta-value">${tournament.win_sets}</div></div>
          </div>
        </section>

        <section class="card">
          <div class="card-header"><h2 class="card-title">${t('label_registered_teams')}</h2></div>
          ${teamsHtml}
        </section>

        <section class="card">
          <div class="card-header"><h2 class="card-title">${t('label_matches')}</h2></div>
          ${matchesHtml}
        </section>
      </div>
    `;
  } catch (err) {
    mount.innerHTML = `<div class="state-box is-error">${escapeHtml(err.message || t('state_error'))}</div>`;
  }
}

loadTournament();
window.addEventListener('vp:langchange', loadTournament);
