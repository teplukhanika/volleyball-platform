import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';
import { escapeHtml, initials, formatPosition } from '../format.js';

initLayout();

const mount = document.getElementById('players-grid');
const form = document.getElementById('players-search-form');
const input = document.getElementById('players-search-input');

async function loadPlayers() {
  if (!mount) return;
  const q = input?.value.trim() || '';
  mount.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  try {
    const qs = q ? `?search=${encodeURIComponent(q)}` : '';
    const { items } = await apiRequest(`/players${qs}`);
    if (!items || items.length === 0) {
      mount.innerHTML = `<div class="state-box">${t('state_empty_players')}</div>`;
      return;
    }
    mount.innerHTML = `<div class="grid-4">${items.map((p) => {
      const fullName = `${p.first_name} ${p.last_name}`;
      const media = p.photo_url
        ? `<img src="${escapeHtml(p.photo_url)}" alt="${escapeHtml(fullName)}">`
        : `<span class="monogram">${escapeHtml(initials(fullName))}</span>`;
      return `
        <a class="entity-card" href="/players/${encodeURIComponent(p.slug)}">
          <div class="player-media">${media}</div>
          <div class="entity-body">
            <h2 class="entity-name">${escapeHtml(fullName)}</h2>
            <div class="entity-meta">${escapeHtml(formatPosition(p.position))}</div>
            <div class="entity-meta">${escapeHtml(p.current_team_name || t('label_no_team'))}</div>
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
    document.getElementById('retry-btn')?.addEventListener('click', loadPlayers);
  }
}

form?.addEventListener('submit', (e) => {
  e.preventDefault();
  loadPlayers();
});

loadPlayers();
window.addEventListener('vp:langchange', loadPlayers);

window.addEventListener('vp:divisionchange', loadPlayers);
