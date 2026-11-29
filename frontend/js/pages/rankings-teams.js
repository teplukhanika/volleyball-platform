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
    const { items } = await apiRequest('/rankings/teams?limit=100');
    if (!items || items.length === 0) {
      mount.innerHTML = `<div class="state-box">${t('state_empty_rankings')}</div>`;
      return;
    }
    mount.innerHTML = `
      <div class="table-wrap"><table class="data-table">
        <thead>
          <tr>
            <th class="col-num">#</th>
            <th class="col-sticky">${t('label_team')}</th>
            <th class="col-num">Матчі</th>
            <th class="col-num">Перемоги</th>
            <th class="col-num">Поразки</th>
            <th class="col-num">Партії</th>
            <th class="col-num">Різн. партій</th>
            <th class="col-num">Очки (За:Проти)</th>
            <th class="col-num">Рейтинг</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((r, i) => `
            <tr>
              <td class="col-num" style="color:var(--accent);font-weight:700;">${i + 1}</td>
              <td class="col-sticky"><a class="card-link" href="/teams/${encodeURIComponent(r.team_slug)}">${escapeHtml(r.team_name)}</a></td>
              <td class="col-num">${r.matches_played}</td>
              <td class="col-num badge-win">${r.wins}</td>
              <td class="col-num badge-loss">${r.losses}</td>
              <td class="col-num">${r.sets_won}:${r.sets_lost}</td>
              <td class="col-num">${r.set_difference > 0 ? '+' + r.set_difference : r.set_difference}</td>
              <td class="col-num">${r.points_for}:${r.points_against}</td>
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
