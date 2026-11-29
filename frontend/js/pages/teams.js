import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';
import { escapeHtml, initials } from '../format.js';

initLayout();

const mount = document.getElementById('teams-grid');

async function loadTeams() {
  if (!mount) return;
  mount.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  try {
    const { items } = await apiRequest('/teams');
    if (!items || items.length === 0) {
      mount.innerHTML = `<div class="state-box">${t('state_empty_teams')}</div>`;
      return;
    }
    mount.innerHTML = `<div class="grid-3">${items.map((team) => {
      const media = team.logo_url
        ? `<img src="${escapeHtml(team.logo_url)}" alt="${escapeHtml(team.name)}">`
        : `<span class="monogram">${escapeHtml(initials(team.name))}</span>`;
      return `
        <a class="entity-card team-row-card" href="/teams/${encodeURIComponent(team.slug)}">
          <div class="team-media">${media}</div>
          <div>
            <h2 class="entity-name">${escapeHtml(team.name)}</h2>
            <div class="entity-meta">${escapeHtml(team.city || '—')} · ${t('label_players_count')}: ${team.active_members_count}</div>
          </div>
        </a>
      `;
    }).join('')}</div>`;
  } catch (_err) {
    mount.innerHTML = `
      <div class="state-box is-error">
        <div>${t('state_error')}</div>
        <button type="button" class="btn" id="retry-btn">${t('btn_retry')}</button>
      </div>
    `;
    document.getElementById('retry-btn')?.addEventListener('click', loadTeams);
  }
}

loadTeams();
window.addEventListener('vp:langchange', loadTeams);

window.addEventListener('vp:divisionchange', loadTeams);
