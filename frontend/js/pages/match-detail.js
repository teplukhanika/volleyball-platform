import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';
import { escapeHtml, formatDateTime, formatStatus, getPathSegment } from '../format.js';

initLayout();

const mount = document.getElementById('match-detail');
const matchId = getPathSegment(1);

async function loadMatch() {
  if (!mount) return;
  mount.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  try {
    const { match } = await apiRequest(`/matches/${encodeURIComponent(matchId)}`);

    const setsRows = (match.sets || []).map((s) => `
      <tr>
        <td>${t('label_set_num')} ${s.set_number}</td>
        <td class="col-num ${s.home_points > s.away_points ? 'badge-win' : ''}">${s.home_points}</td>
        <td class="col-num ${s.away_points > s.home_points ? 'badge-win' : ''}">${s.away_points}</td>
      </tr>
    `).join('');

    const statRows = (match.playerStats || []).map((s) => `
      <tr>
        <td><a class="card-link" href="/players/${encodeURIComponent(s.player_slug)}/stats">${escapeHtml(s.first_name + ' ' + s.last_name)}</a></td>
        <td>${escapeHtml(s.team_name)}</td>
        <td class="col-num">${s.attacks}</td>
        <td class="col-num">${s.blocks}</td>
        <td class="col-num">${s.aces}</td>
        <td class="col-num">${s.attack_errors + s.service_errors}</td>
      </tr>
    `).join('');

    mount.innerHTML = `
      <div class="stack-lg">
        <section class="card">
          <div class="entity-meta">
            <a class="card-link" href="/tournaments/${encodeURIComponent(match.tournament_slug)}">${escapeHtml(match.tournament_name)}</a>
            · ${escapeHtml(formatDateTime(match.scheduled_at))}${match.venue ? ' · ' + escapeHtml(match.venue) : ''}
          </div>
          <h1 class="page-title" style="margin-top:8px;">
            <a href="/teams/${encodeURIComponent(match.home_team_slug)}">${escapeHtml(match.home_team_name)}</a>
            — ${match.home_sets} : ${match.away_sets} —
            <a href="/teams/${encodeURIComponent(match.away_team_slug)}">${escapeHtml(match.away_team_name)}</a>
          </h1>
          <div class="page-rule"></div>
          <div style="margin-top:12px;"><span class="badge badge-accent">${escapeHtml(formatStatus(match.status))}</span></div>
        </section>

        <section class="card">
          <div class="card-header"><h2 class="card-title">${t('label_sets')}</h2></div>
          ${setsRows ? `
            <div class="table-wrap"><table class="data-table">
              <thead>
                <tr>
                  <th>${t('label_set_num')}</th>
                  <th class="col-num">${escapeHtml(match.home_team_name)}</th>
                  <th class="col-num">${escapeHtml(match.away_team_name)}</th>
                </tr>
              </thead>
              <tbody>${setsRows}</tbody>
            </table></div>
          ` : `<div class="state-box">${t('state_empty_results')}</div>`}
        </section>

        <section class="card">
          <div class="card-header"><h2 class="card-title">Статистика гравців</h2></div>
          ${statRows ? `
            <div class="table-wrap"><table class="data-table">
              <thead>
                <tr>
                  <th>Гравець</th>
                  <th>Команда</th>
                  <th class="col-num">Атаки</th>
                  <th class="col-num">Блоки</th>
                  <th class="col-num">Ейси</th>
                  <th class="col-num">Помилки</th>
                </tr>
              </thead>
              <tbody>${statRows}</tbody>
            </table></div>
          ` : `<div class="state-box">${t('state_empty_results')}</div>`}
        </section>
      </div>
    `;
  } catch (err) {
    mount.innerHTML = `<div class="state-box is-error">${escapeHtml(err.message || t('state_error'))}</div>`;
  }
}

loadMatch();
window.addEventListener('vp:langchange', loadMatch);
