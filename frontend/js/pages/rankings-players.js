import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';
import { escapeHtml } from '../format.js';

initLayout();

const mount = document.getElementById('rankings-table');

async function loadRankings() {
  if (!mount) return;
  mount.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  try {
    const { items } = await apiRequest('/rankings/players?limit=100');
    if (!items || items.length === 0) {
      mount.innerHTML = `<div class="state-box">${t('state_empty_rankings')}</div>`;
      return;
    }
    mount.innerHTML = `
      <div class="table-wrap"><table class="data-table">
        <thead>
          <tr>
            <th class="col-num">#</th>
            <th class="col-sticky">${t('nav_players')}</th>
            <th>${t('label_team')}</th>
            <th class="col-num">Матчі</th>
            <th class="col-num">W</th>
            <th class="col-num">L</th>
            <th class="col-num">Атаки</th>
            <th class="col-num">Блоки</th>
            <th class="col-num">Ейси</th>
            <th class="col-num">Помилки</th>
            <th class="col-num">Рейтинг</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((r, i) => `
            <tr>
              <td class="col-num" style="color:var(--accent);font-weight:700;">${i + 1}</td>
              <td class="col-sticky"><a class="card-link" href="/players/${encodeURIComponent(r.player_slug)}/stats">${escapeHtml(r.first_name + ' ' + r.last_name)}</a></td>
              <td>${escapeHtml(r.current_team_name || '—')}</td>
              <td class="col-num">${r.matches_played}</td>
              <td class="col-num badge-win">${r.wins}</td>
              <td class="col-num badge-loss">${r.losses}</td>
              <td class="col-num">${r.attacks}</td>
              <td class="col-num">${r.blocks}</td>
              <td class="col-num">${r.aces}</td>
              <td class="col-num">${r.errors_total}</td>
              <td class="col-num" style="font-weight:700;color:var(--accent);">${r.rating_value ?? '—'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table></div>
    `;
  } catch (_err) {
    mount.innerHTML = `<div class="state-box is-error">${t('state_error')}</div>`;
  }
}

loadRankings();
window.addEventListener('vp:langchange', loadRankings);

window.addEventListener('vp:divisionchange', loadRankings);
