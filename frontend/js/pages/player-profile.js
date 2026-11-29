import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';
import { escapeHtml, initials, formatDate, formatPosition, getPathSegment } from '../format.js';

initLayout();

const mount = document.getElementById('player-profile');
const slug = getPathSegment(1);

async function loadProfile() {
  if (!mount) return;
  mount.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  try {
    const { player } = await apiRequest(`/players/${encodeURIComponent(slug)}`);
    const fullName = `${player.first_name} ${player.last_name}`;
    const media = player.photo_url
      ? `<img src="${escapeHtml(player.photo_url)}" alt="${escapeHtml(fullName)}">`
      : `<span class="monogram">${escapeHtml(initials(fullName))}</span>`;

    const teamLink = player.current_team_slug
      ? `<a class="card-link" href="/teams/${encodeURIComponent(player.current_team_slug)}">${escapeHtml(player.current_team_name)}</a>`
      : escapeHtml(t('label_no_team'));

    const historyRows = (player.teamHistory || []).map((h) => `
      <tr>
        <td><a class="card-link" href="/teams/${encodeURIComponent(h.team_slug)}">${escapeHtml(h.team_name)}</a></td>
        <td>${escapeHtml(h.role || '—')}</td>
        <td class="col-num">${h.jersey_number ?? '—'}</td>
        <td>${escapeHtml(formatDate(h.joined_on))} — ${h.left_on ? escapeHtml(formatDate(h.left_on)) : '…'}</td>
      </tr>
    `).join('');

    mount.innerHTML = `
      <div class="stack-lg">
        <section class="card">
          <div class="profile-grid">
            <div class="player-media" style="border-radius:12px;border:1px solid var(--border);">${media}</div>
            <div>
              <h1 class="page-title">${escapeHtml(fullName)}</h1>
              <div class="page-rule"></div>
              <div class="meta-list">
                <div class="meta-item"><div class="meta-label">${t('label_position')}</div><div class="meta-value">${escapeHtml(formatPosition(player.position))}</div></div>
                <div class="meta-item"><div class="meta-label">${t('label_team')}</div><div class="meta-value">${teamLink}</div></div>
                <div class="meta-item"><div class="meta-label">${t('label_height')}</div><div class="meta-value">${player.height_cm ? player.height_cm + ' см' : '—'}</div></div>
                <div class="meta-item"><div class="meta-label">${t('label_birth_date')}</div><div class="meta-value">${escapeHtml(formatDate(player.birth_date))}</div></div>
              </div>
              ${player.bio ? `<p>${escapeHtml(player.bio)}</p>` : ''}
              <a class="btn btn-primary" href="/players/${encodeURIComponent(player.slug)}/stats">${t('label_view_stats')}</a>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-header"><h2 class="card-title">${t('label_team_history')}</h2></div>
          ${historyRows ? `
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>${t('label_team')}</th><th>Роль</th><th class="col-num">#</th><th>${t('label_dates')}</th></tr></thead>
              <tbody>${historyRows}</tbody>
            </table></div>
          ` : `<div class="state-box">${t('label_no_team')}</div>`}
        </section>
      </div>
    `;
  } catch (err) {
    mount.innerHTML = `<div class="state-box is-error">${escapeHtml(err.message || t('state_error'))}</div>`;
  }
}

loadProfile();
window.addEventListener('vp:langchange', loadProfile);
