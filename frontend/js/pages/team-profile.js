import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';
import { escapeHtml, initials, formatPosition, formatStatus, renderMatchRow, getPathSegment } from '../format.js';

initLayout();

const mount = document.getElementById('team-profile');
const slug = getPathSegment(1);

async function loadTeam() {
  if (!mount) return;
  mount.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  try {
    const { team } = await apiRequest(`/teams/${encodeURIComponent(slug)}`);
    const media = team.logo_url
      ? `<img src="${escapeHtml(team.logo_url)}" alt="${escapeHtml(team.name)}">`
      : `<span class="monogram">${escapeHtml(initials(team.name))}</span>`;

    const rosterRows = (team.roster || []).map((m) => `
      <tr>
        <td class="col-num">${m.jersey_number ?? '—'}</td>
        <td><a class="card-link" href="/players/${encodeURIComponent(m.player_slug)}">${escapeHtml(m.first_name + ' ' + m.last_name)}</a></td>
        <td>${escapeHtml(formatPosition(m.position))}</td>
        <td>${escapeHtml(m.role || '—')}</td>
      </tr>
    `).join('');

    const tournamentsHtml = (team.tournaments || []).length > 0
      ? `<div class="grid-3">${team.tournaments.map((tr) => `
          <a class="entity-card card-compact" href="/tournaments/${encodeURIComponent(tr.slug)}">
            <div class="entity-name">${escapeHtml(tr.name)}</div>
            <div class="entity-meta">${escapeHtml(tr.season)} · ${escapeHtml(formatStatus(tr.status))}</div>
          </a>
        `).join('')}</div>`
      : `<div class="state-box">${t('state_empty_tournaments')}</div>`;

    const matchesHtml = (team.matches || []).length > 0
      ? `<div class="match-list">${team.matches.map(renderMatchRow).join('')}</div>`
      : `<div class="state-box">${t('state_empty_matches')}</div>`;

    mount.innerHTML = `
      <div class="stack-lg">
        <section class="card">
          <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
            <div class="team-media" style="width:72px;height:72px;">${media}</div>
            <div>
              <h1 class="page-title">${escapeHtml(team.name)}</h1>
              <div class="page-rule"></div>
              <div class="entity-meta" style="margin-top:8px;">
                ${t('label_city')}: ${escapeHtml(team.city || '—')} · ${t('label_founded')}: ${team.founded_year || '—'}
              </div>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-header"><h2 class="card-title">${t('label_roster')}</h2></div>
          ${rosterRows ? `
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th class="col-num">#</th><th>${t('nav_players')}</th><th>${t('label_position')}</th><th>Роль</th></tr></thead>
              <tbody>${rosterRows}</tbody>
            </table></div>
          ` : `<div class="state-box">${t('state_empty_roster')}</div>`}
        </section>

        <section class="card">
          <div class="card-header"><h2 class="card-title">${t('nav_tournaments')}</h2></div>
          ${tournamentsHtml}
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

loadTeam();
window.addEventListener('vp:langchange', loadTeam);
