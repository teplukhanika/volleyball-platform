import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';
import { escapeHtml, formatDateTime, getPathSegment } from '../format.js';

initLayout();

const mount = document.getElementById('player-stats');
// URL: /players/:slug/stats -> slug is second from end
const slug = getPathSegment(2);

async function loadStats() {
  if (!mount) return;
  mount.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  try {
    const { player, summary, matches } = await apiRequest(`/players/${encodeURIComponent(slug)}/stats`);
    const fullName = `${player.first_name} ${player.last_name}`;

    const rows = (matches || []).map((m) => `
      <tr>
        <td>${escapeHtml(formatDateTime(m.scheduled_at))}</td>
        <td><a class="card-link" href="/matches/${m.match_id}">${escapeHtml(m.home_team_name)} — ${escapeHtml(m.away_team_name)} (${m.home_sets}:${m.away_sets})</a></td>
        <td class="col-num">${m.attacks}</td>
        <td class="col-num">${m.blocks}</td>
        <td class="col-num">${m.aces}</td>
        <td class="col-num">${m.attack_errors}</td>
        <td class="col-num">${m.service_errors}</td>
        <td class="col-num">${m.errors_total}</td>
      </tr>
    `).join('');

    mount.innerHTML = `
      <div class="stack-lg">
        <section class="card">
          <div class="entity-meta"><a class="card-link" href="/players/${encodeURIComponent(player.slug)}">← ${escapeHtml(fullName)}</a></div>
          <h1 class="page-title" style="margin-top:6px;">${t('page_player_stats_title')}: ${escapeHtml(fullName)}</h1>
          <div class="page-rule"></div>
          <div style="margin-top:12px;"><button type="button" class="btn btn-primary btn-sm" id="ai-player-scout-btn">✦ AI-скаут профілю</button></div>
          <div id="ai-player-insight-box" style="margin-top:12px;"></div>
          <div class="meta-list">
            <div class="meta-item"><div class="meta-label">Рейтинг</div><div class="meta-value" style="color:var(--accent);font-size:22px;font-family:var(--font-display);">${summary.rating_value ?? '—'}</div></div>
            <div class="meta-item"><div class="meta-label">Матчі (W / L)</div><div class="meta-value">${summary.matches_played} (<span class="badge-win">${summary.wins}</span> / <span class="badge-loss">${summary.losses}</span>)</div></div>
            <div class="meta-item"><div class="meta-label">Атаки</div><div class="meta-value">${summary.attacks}</div></div>
            <div class="meta-item"><div class="meta-label">Блоки</div><div class="meta-value">${summary.blocks}</div></div>
            <div class="meta-item"><div class="meta-label">Ейси</div><div class="meta-value">${summary.aces}</div></div>
            <div class="meta-item"><div class="meta-label">Помилки (усього)</div><div class="meta-value">${summary.errors_total}</div></div>
          </div>
        </section>

        <section class="card">
          <div class="card-header"><h2 class="card-title">Показники по матчах</h2></div>
          ${rows ? `
            <div class="table-wrap"><table class="data-table">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Матч</th>
                  <th class="col-num">Атаки</th>
                  <th class="col-num">Блоки</th>
                  <th class="col-num">Ейси</th>
                  <th class="col-num">Пом. атаки</th>
                  <th class="col-num">Пом. подачі</th>
                  <th class="col-num">Усього пом.</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table></div>
          ` : `<div class="state-box">${t('state_empty_results')}</div>`}
        </section>
      </div>
    `;
    document.getElementById('ai-player-scout-btn')?.addEventListener('click', async () => {
      const box = document.getElementById('ai-player-insight-box');
      box.innerHTML = '<div class="state-box">Генерую AI-аналіз гравця...</div>';
      try {
        const { insight } = await apiRequest(`/ai/insights/player/${encodeURIComponent(slug)}`, { skipDivision: true, skipSeason: true });
        box.innerHTML = `<div class="ai-insight-card"><div>${escapeHtml(insight.content)}</div><div class="ai-meta-tag">${escapeHtml(insight.model)} · ${insight.cached ? 'з кешу PostgreSQL' : 'щойно згенеровано'}</div></div>`;
      } catch (err) {
        box.innerHTML = `<div class="form-error">${escapeHtml(err.message)}</div>`;
      }
    });
  } catch (err) {
    mount.innerHTML = `<div class="state-box is-error">${escapeHtml(err.message || t('state_error'))}</div>`;
  }
}

loadStats();
window.addEventListener('vp:langchange', loadStats);
