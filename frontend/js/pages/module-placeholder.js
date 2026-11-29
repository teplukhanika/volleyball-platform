import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';

initLayout();

const mount = document.getElementById('module-content');
const endpoint = mount?.dataset.endpoint || '';
const emptyKey = mount?.dataset.emptyKey || 'state_empty_matches';

async function load() {
  if (!mount) return;
  if (!endpoint) {
    mount.innerHTML = `<div class="state-box">${t(emptyKey)}</div>`;
    return;
  }

  mount.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  try {
    const data = await apiRequest(endpoint);
    if (!data.items || data.items.length === 0) {
      mount.innerHTML = `<div class="state-box">${t(emptyKey)}</div>`;
      return;
    }
    mount.innerHTML = `<div class="state-box">${data.items.length}</div>`;
  } catch (_err) {
    mount.innerHTML = `
      <div class="state-box is-error">
        <div>${t('state_error')}</div>
        <button type="button" class="btn" id="retry-btn">${t('btn_retry')}</button>
      </div>
    `;
    document.getElementById('retry-btn')?.addEventListener('click', load);
  }
}

load();
window.addEventListener('vp:langchange', load);
