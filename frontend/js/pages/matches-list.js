import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';
import { renderMatchRow } from '../format.js';

initLayout();

const mount = document.getElementById('matches-list');
const view = mount?.dataset.view || 'schedule';
const emptyKey = view === 'results' ? 'state_empty_results' : 'state_empty_matches';

async function loadMatches() {
  if (!mount) return;
  mount.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  try {
    const { items } = await apiRequest(`/matches?view=${encodeURIComponent(view)}`);
    if (!items || items.length === 0) {
      mount.innerHTML = `<div class="state-box">${t(emptyKey)}</div>`;
      return;
    }
    mount.innerHTML = `<div class="match-list">${items.map(renderMatchRow).join('')}</div>`;
  } catch (_err) {
    mount.innerHTML = `<div class="state-box is-error">${t('state_error')}</div>`;
  }
}

loadMatches();
window.addEventListener('vp:langchange', loadMatches);

window.addEventListener('vp:divisionchange', loadMatches);

window.addEventListener('vp:seasonchange', loadMatches);
