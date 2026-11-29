import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { t } from '../i18n.js';
import { escapeHtml, formatDate, formatDateTime, formatPosition, formatStatus } from '../format.js';

initLayout();

const infoEl = document.getElementById('admin-user-info');
const logoutBtn = document.getElementById('logout-btn');
const tabsEl = document.getElementById('admin-tabs');
const contentEl = document.getElementById('admin-content');
const msgEl = document.getElementById('admin-message');

let activeTab = 'players';
let cache = { players: [], teams: [], tournaments: [], matches: [] };
let editingPlayer = null;
let editingTeam = null;
let editingTournament = null;
let editingMatch = null;
let selectedTeamId = null;
let selectedTournamentId = null;

function showMsg(text, isError = false) {
  if (!msgEl) return;
  msgEl.className = isError ? 'form-error' : 'form-success';
  msgEl.textContent = text;
  msgEl.hidden = false;
}

function clearMsg() {
  if (msgEl) msgEl.hidden = true;
}

async function refreshCache() {
  const [p, tm, tr, m] = await Promise.all([
    apiRequest('/players?limit=100'),
    apiRequest('/teams?limit=100'),
    apiRequest('/tournaments?limit=100'),
    apiRequest('/matches?limit=100')
  ]);
  cache = {
    players: p.items || [],
    teams: tm.items || [],
    tournaments: tr.items || [],
    matches: m.items || []
  };
}

function renderTabs() {
  const tabs = [
    { id: 'players', key: 'admin_tab_players' },
    { id: 'teams', key: 'admin_tab_teams' },
    { id: 'tournaments', key: 'admin_tab_tournaments' },
    { id: 'matches', key: 'admin_tab_matches' }
  ];
  tabsEl.innerHTML = tabs.map((tab) => `
    <button type="button" class="tab-link${activeTab === tab.id ? ' is-active' : ''}" data-tab="${tab.id}">
      ${t(tab.key)}
    </button>
  `).join('');
  tabsEl.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      clearMsg();
      renderTabs();
      renderActiveSection();
    });
  });
}

// -------- PLAYERS --------
function renderPlayersSection() {
  const p = editingPlayer || {};
  contentEl.innerHTML = `
    <div class="stack-lg">
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${p.id ? 'Редагувати гравця' : 'Новий гравець'}</h2>
          ${p.id ? `<button type="button" class="btn btn-sm" id="cancel-player">${t('btn_cancel')}</button>` : ''}
        </div>
        <form id="player-form">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Ім’я *</label>
              <input class="form-input" name="firstName" required value="${escapeHtml(p.first_name || '')}">
            </div>
            <div class="form-group">
              <label class="form-label">Прізвище *</label>
              <input class="form-input" name="lastName" required value="${escapeHtml(p.last_name || '')}">
            </div>
            <div class="form-group">
              <label class="form-label">Амплуа</label>
              <select class="form-select" name="position">
                <option value="">—</option>
                ${['outside','opposite','setter','middle','libero'].map((pos) => `<option value="${pos}" ${p.position === pos ? 'selected' : ''}>${t('pos_' + pos)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Зріст (см)</label>
              <input class="form-input" type="number" min="120" max="250" name="heightCm" value="${p.height_cm || ''}">
            </div>
            <div class="form-group">
              <label class="form-label">Дата народження</label>
              <input class="form-input" type="date" name="birthDate" value="${p.birth_date ? String(p.birth_date).slice(0,10) : ''}">
            </div>
            <div class="form-group">
              <label class="form-label">URL фото</label>
              <input class="form-input" type="url" name="photoUrl" value="${escapeHtml(p.photo_url || '')}">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Біографія</label>
            <textarea class="form-textarea" name="bio">${escapeHtml(p.bio || '')}</textarea>
          </div>
          <button type="submit" class="btn btn-primary">${p.id ? t('btn_save') : t('btn_create')}</button>
        </form>
      </section>

      <section class="card">
        <div class="card-header"><h2 class="card-title">Список гравців (${cache.players.length})</h2></div>
        ${cache.players.length ? `
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Ім’я</th><th>Амплуа</th><th>Команда</th><th></th></tr></thead>
            <tbody>
              ${cache.players.map((row) => `
                <tr>
                  <td><a class="card-link" href="/players/${encodeURIComponent(row.slug)}" target="_blank">${escapeHtml(row.first_name + ' ' + row.last_name)}</a></td>
                  <td>${escapeHtml(formatPosition(row.position))}</td>
                  <td>${escapeHtml(row.current_team_name || '—')}</td>
                  <td><button type="button" class="btn btn-sm" data-edit-player="${row.id}">${t('btn_edit')}</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>
        ` : `<div class="state-box">${t('state_empty_players')}</div>`}
      </section>
    </div>
  `;

  document.getElementById('cancel-player')?.addEventListener('click', () => {
    editingPlayer = null;
    renderPlayersSection();
  });

  document.getElementById('player-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearMsg();
    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd.entries());
    try {
      if (editingPlayer?.id) {
        await apiRequest(`/admin/players/${editingPlayer.id}`, { method: 'PATCH', body });
        showMsg('Дані гравця оновлено.');
        editingPlayer = null;
      } else {
        await apiRequest('/admin/players', { method: 'POST', body });
        showMsg('Гравця створено.');
      }
      await refreshCache();
      renderPlayersSection();
    } catch (err) {
      showMsg(err.message, true);
    }
  });

  contentEl.querySelectorAll('[data-edit-player]').forEach((btn) => {
    btn.addEventListener('click', () => {
      editingPlayer = cache.players.find((x) => String(x.id) === btn.dataset.editPlayer) || null;
      renderPlayersSection();
    });
  });
}

// -------- TEAMS & ROSTER --------
async function renderTeamsSection() {
  const tm = editingTeam || {};
  let rosterHtml = '';

  if (selectedTeamId) {
    try {
      const { team, members } = await apiRequest(`/admin/teams/${selectedTeamId}/members`);
      rosterHtml = `
        <section class="card">
          <div class="card-header"><h2 class="card-title">Склад команди: ${escapeHtml(team.name)}</h2></div>
          <form id="member-form" class="form-grid" style="align-items:end;margin-bottom:16px;">
            <div class="form-group">
              <label class="form-label">Гравець *</label>
              <select class="form-select" name="playerId" required>
                <option value="">Оберіть гравця</option>
                ${cache.players.map((p) => `<option value="${p.id}">${escapeHtml(p.last_name + ' ' + p.first_name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Роль</label>
              <input class="form-input" name="role" placeholder="Капітан / Основний">
            </div>
            <div class="form-group">
              <label class="form-label">Номер</label>
              <input class="form-input" type="number" min="0" max="99" name="jerseyNumber">
            </div>
            <div class="form-group">
              <label class="form-label">Дата приєднання *</label>
              <input class="form-input" type="date" name="joinedOn" required value="${new Date().toISOString().slice(0,10)}">
            </div>
            <div class="form-group">
              <button type="submit" class="btn btn-primary">${t('btn_add')}</button>
            </div>
          </form>
          ${members.length ? `
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>#</th><th>Гравець</th><th>Роль</th><th>Період</th><th></th></tr></thead>
              <tbody>
                ${members.map((m) => `
                  <tr>
                    <td class="col-num">${m.jersey_number ?? '—'}</td>
                    <td>${escapeHtml(m.first_name + ' ' + m.last_name)}</td>
                    <td>${escapeHtml(m.role || '—')}</td>
                    <td>${escapeHtml(formatDate(m.joined_on))} — ${m.left_on ? escapeHtml(formatDate(m.left_on)) : 'активний'}</td>
                    <td>${!m.left_on ? `<button type="button" class="btn btn-sm" data-close-member="${m.membership_id}">${t('btn_close_stint')}</button>` : ''}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table></div>
          ` : `<div class="state-box">${t('state_empty_roster')}</div>`}
        </section>
      `;
    } catch (err) {
      rosterHtml = `<div class="form-error">${escapeHtml(err.message)}</div>`;
    }
  }

  contentEl.innerHTML = `
    <div class="stack-lg">
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${tm.id ? 'Редагувати команду' : 'Нова команда'}</h2>
          ${tm.id ? `<button type="button" class="btn btn-sm" id="cancel-team">${t('btn_cancel')}</button>` : ''}
        </div>
        <form id="team-form">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Назва команди *</label>
              <input class="form-input" name="name" required value="${escapeHtml(tm.name || '')}">
            </div>
            <div class="form-group">
              <label class="form-label">Місто</label>
              <input class="form-input" name="city" value="${escapeHtml(tm.city || '')}">
            </div>
            <div class="form-group">
              <label class="form-label">Рік заснування</label>
              <input class="form-input" type="number" min="1895" max="2100" name="foundedYear" value="${tm.founded_year || ''}">
            </div>
            <div class="form-group">
              <label class="form-label">URL логотипа</label>
              <input class="form-input" type="url" name="logoUrl" value="${escapeHtml(tm.logo_url || '')}">
            </div>
          </div>
          <button type="submit" class="btn btn-primary">${tm.id ? t('btn_save') : t('btn_create')}</button>
        </form>
      </section>

      <section class="card">
        <div class="card-header"><h2 class="card-title">Список команд (${cache.teams.length})</h2></div>
        ${cache.teams.length ? `
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Назва</th><th>Місто</th><th class="col-num">Гравців</th><th></th></tr></thead>
            <tbody>
              ${cache.teams.map((row) => `
                <tr>
                  <td><a class="card-link" href="/teams/${encodeURIComponent(row.slug)}" target="_blank">${escapeHtml(row.name)}</a></td>
                  <td>${escapeHtml(row.city || '—')}</td>
                  <td class="col-num">${row.active_members_count}</td>
                  <td style="display:flex;gap:8px;justify-content:flex-end;">
                    <button type="button" class="btn btn-sm" data-roster-team="${row.id}">Склад</button>
                    <button type="button" class="btn btn-sm" data-edit-team="${row.id}">${t('btn_edit')}</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>
        ` : `<div class="state-box">${t('state_empty_teams')}</div>`}
      </section>

      ${rosterHtml}
    </div>
  `;

  document.getElementById('cancel-team')?.addEventListener('click', () => {
    editingTeam = null;
    renderTeamsSection();
  });

  document.getElementById('team-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearMsg();
    const body = Object.fromEntries(new FormData(e.target).entries());
    try {
      if (editingTeam?.id) {
        await apiRequest(`/admin/teams/${editingTeam.id}`, { method: 'PATCH', body });
        showMsg('Команду оновлено.');
        editingTeam = null;
      } else {
        await apiRequest('/admin/teams', { method: 'POST', body });
        showMsg('Команду створено.');
      }
      await refreshCache();
      renderTeamsSection();
    } catch (err) {
      showMsg(err.message, true);
    }
  });

  contentEl.querySelectorAll('[data-edit-team]').forEach((btn) => {
    btn.addEventListener('click', () => {
      editingTeam = cache.teams.find((x) => String(x.id) === btn.dataset.editTeam) || null;
      renderTeamsSection();
    });
  });

  contentEl.querySelectorAll('[data-roster-team]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedTeamId = btn.dataset.rosterTeam;
      renderTeamsSection();
    });
  });

  document.getElementById('member-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearMsg();
    const body = Object.fromEntries(new FormData(e.target).entries());
    try {
      await apiRequest(`/admin/teams/${selectedTeamId}/members`, { method: 'POST', body });
      showMsg('Гравця додано до складу.');
      await refreshCache();
      renderTeamsSection();
    } catch (err) {
      showMsg(err.message, true);
    }
  });

  contentEl.querySelectorAll('[data-close-member]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      clearMsg();
      try {
        await apiRequest(`/admin/teams/${selectedTeamId}/members/${btn.dataset.closeMember}`, {
          method: 'PATCH',
          body: { leftOn: new Date().toISOString().slice(0, 10) }
        });
        showMsg('Участь у команді закрито.');
        await refreshCache();
        renderTeamsSection();
      } catch (err) {
        showMsg(err.message, true);
      }
    });
  });
}

// -------- TOURNAMENTS & ENTRIES --------
async function renderTournamentsSection() {
  const tr = editingTournament || {};
  let entriesHtml = '';

  if (selectedTournamentId) {
    try {
      const { tournament, teams } = await apiRequest(`/admin/tournaments/${selectedTournamentId}/teams`);
      entriesHtml = `
        <section class="card">
          <div class="card-header"><h2 class="card-title">Заявки турніру: ${escapeHtml(tournament.name)}</h2></div>
          <form id="entry-form" class="form-grid" style="align-items:end;margin-bottom:16px;">
            <div class="form-group">
              <label class="form-label">Команда *</label>
              <select class="form-select" name="teamId" required>
                <option value="">Оберіть команду</option>
                ${cache.teams.map((tm) => `<option value="${tm.id}">${escapeHtml(tm.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Посів (seed)</label>
              <input class="form-input" type="number" min="1" name="seed">
            </div>
            <div class="form-group">
              <button type="submit" class="btn btn-primary">${t('btn_add')}</button>
            </div>
          </form>
          ${teams.length ? `
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>Посів</th><th>Команда</th><th>Місто</th><th></th></tr></thead>
              <tbody>
                ${teams.map((row) => `
                  <tr>
                    <td class="col-num">${row.seed ?? '—'}</td>
                    <td>${escapeHtml(row.team_name)}</td>
                    <td>${escapeHtml(row.city || '—')}</td>
                    <td><button type="button" class="btn btn-sm btn-danger" data-remove-entry="${row.team_id}">${t('btn_delete')}</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table></div>
          ` : `<div class="state-box">${t('state_empty_teams')}</div>`}
        </section>
      `;
    } catch (err) {
      entriesHtml = `<div class="form-error">${escapeHtml(err.message)}</div>`;
    }
  }

  contentEl.innerHTML = `
    <div class="stack-lg">
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${tr.id ? 'Редагувати турнір' : 'Новий турнір'}</h2>
          ${tr.id ? `<button type="button" class="btn btn-sm" id="cancel-tournament">${t('btn_cancel')}</button>` : ''}
        </div>
        <form id="tournament-form">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Назва *</label>
              <input class="form-input" name="name" required value="${escapeHtml(tr.name || '')}">
            </div>
            <div class="form-group">
              <label class="form-label">Сезон *</label>
              <input class="form-input" name="season" required placeholder="2026/2027" value="${escapeHtml(tr.season || '')}">
            </div>
            <div class="form-group">
              <label class="form-label">Дата початку *</label>
              <input class="form-input" type="date" name="startDate" required value="${tr.start_date ? String(tr.start_date).slice(0,10) : ''}">
            </div>
            <div class="form-group">
              <label class="form-label">Дата завершення</label>
              <input class="form-input" type="date" name="endDate" value="${tr.end_date ? String(tr.end_date).slice(0,10) : ''}">
            </div>
            <div class="form-group">
              <label class="form-label">Статус</label>
              <select class="form-select" name="status">
                ${['draft','scheduled','ongoing','finished'].map((st) => `<option value="${st}" ${(tr.status || 'scheduled') === st ? 'selected' : ''}>${t('status_' + st)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Партій до перемоги</label>
              <input class="form-input" type="number" min="1" max="5" name="winSets" value="${tr.win_sets || 3}">
            </div>
            <div class="form-group">
              <label class="form-label">Місце проведення</label>
              <input class="form-input" name="location" value="${escapeHtml(tr.location || '')}">
            </div>
          </div>
          <button type="submit" class="btn btn-primary">${tr.id ? t('btn_save') : t('btn_create')}</button>
        </form>
      </section>

      <section class="card">
        <div class="card-header"><h2 class="card-title">Список турнірів (${cache.tournaments.length})</h2></div>
        ${cache.tournaments.length ? `
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Назва</th><th>Сезон</th><th>Статус</th><th class="col-num">Команд</th><th></th></tr></thead>
            <tbody>
              ${cache.tournaments.map((row) => `
                <tr>
                  <td><a class="card-link" href="/tournaments/${encodeURIComponent(row.slug)}" target="_blank">${escapeHtml(row.name)}</a></td>
                  <td>${escapeHtml(row.season)}</td>
                  <td>${escapeHtml(formatStatus(row.status))}</td>
                  <td class="col-num">${row.teams_count}</td>
                  <td style="display:flex;gap:8px;justify-content:flex-end;">
                    <button type="button" class="btn btn-sm" data-entries-tr="${row.id}">Заявки</button>
                    <button type="button" class="btn btn-sm" data-edit-tr="${row.id}">${t('btn_edit')}</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>
        ` : `<div class="state-box">${t('state_empty_tournaments')}</div>`}
      </section>

      ${entriesHtml}
    </div>
  `;

  document.getElementById('cancel-tournament')?.addEventListener('click', () => {
    editingTournament = null;
    renderTournamentsSection();
  });

  document.getElementById('tournament-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearMsg();
    const body = Object.fromEntries(new FormData(e.target).entries());
    try {
      if (editingTournament?.id) {
        await apiRequest(`/admin/tournaments/${editingTournament.id}`, { method: 'PATCH', body });
        showMsg('Турнір оновлено.');
        editingTournament = null;
      } else {
        await apiRequest('/admin/tournaments', { method: 'POST', body });
        showMsg('Турнір створено.');
      }
      await refreshCache();
      renderTournamentsSection();
    } catch (err) {
      showMsg(err.message, true);
    }
  });

  contentEl.querySelectorAll('[data-edit-tr]').forEach((btn) => {
    btn.addEventListener('click', () => {
      editingTournament = cache.tournaments.find((x) => String(x.id) === btn.dataset.editTr) || null;
      renderTournamentsSection();
    });
  });

  contentEl.querySelectorAll('[data-entries-tr]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedTournamentId = btn.dataset.entriesTr;
      renderTournamentsSection();
    });
  });

  document.getElementById('entry-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearMsg();
    const body = Object.fromEntries(new FormData(e.target).entries());
    try {
      await apiRequest(`/admin/tournaments/${selectedTournamentId}/teams`, { method: 'POST', body });
      showMsg('Команду заявлено в турнір.');
      await refreshCache();
      renderTournamentsSection();
    } catch (err) {
      showMsg(err.message, true);
    }
  });

  contentEl.querySelectorAll('[data-remove-entry]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      clearMsg();
      try {
        await apiRequest(`/admin/tournaments/${selectedTournamentId}/teams/${btn.dataset.removeEntry}`, { method: 'DELETE' });
        showMsg('Команду знято із заявки.');
        await refreshCache();
        renderTournamentsSection();
      } catch (err) {
        showMsg(err.message, true);
      }
    });
  });
}

// -------- MATCHES & SETS --------
function renderMatchesSection() {
  const m = editingMatch || {};
  const sets = m.sets || [];

  const toLocalInput = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  contentEl.innerHTML = `
    <div class="stack-lg">
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${m.id ? `Редагувати матч #${m.id}` : 'Новий матч'}</h2>
          ${m.id ? `<button type="button" class="btn btn-sm" id="cancel-match">${t('btn_cancel')}</button>` : ''}
        </div>
        <form id="match-form">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Турнір *</label>
              <select class="form-select" name="tournamentId" required ${m.id ? 'disabled' : ''}>
                <option value="">Оберіть турнір</option>
                ${cache.tournaments.map((tr) => `<option value="${tr.id}" ${String(m.tournament_id) === String(tr.id) ? 'selected' : ''}>${escapeHtml(tr.name)} (${escapeHtml(tr.season)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Господарі *</label>
              <select class="form-select" name="homeTeamId" required ${m.id ? 'disabled' : ''}>
                <option value="">Оберіть команду</option>
                ${cache.teams.map((tm) => `<option value="${tm.id}" ${String(m.home_team_id) === String(tm.id) ? 'selected' : ''}>${escapeHtml(tm.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Гості *</label>
              <select class="form-select" name="awayTeamId" required ${m.id ? 'disabled' : ''}>
                <option value="">Оберіть команду</option>
                ${cache.teams.map((tm) => `<option value="${tm.id}" ${String(m.away_team_id) === String(tm.id) ? 'selected' : ''}>${escapeHtml(tm.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Дата і час *</label>
              <input class="form-input" type="datetime-local" name="scheduledAt" required value="${toLocalInput(m.scheduled_at)}">
            </div>
            <div class="form-group">
              <label class="form-label">Зал / майданчик</label>
              <input class="form-input" name="venue" value="${escapeHtml(m.venue || '')}">
            </div>
            <div class="form-group">
              <label class="form-label">Статус</label>
              <select class="form-select" name="status">
                ${['scheduled','live','finished','cancelled'].map((st) => `<option value="${st}" ${(m.status || 'scheduled') === st ? 'selected' : ''}>${t('status_' + st)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div style="margin:12px 0;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
              <strong>Партії (очки господарів / гостей)</strong>
              <button type="button" class="btn btn-sm" id="add-set-btn">${t('btn_add_set')}</button>
            </div>
            <div style="margin-bottom:10px;padding:12px;border:1px dashed var(--accent);border-radius:12px;">
              <label class="form-label">✦ AI-парсер протоколу (вставте текст новини/рахунку, напр.: «25:20, 22:25, 25:18, 25:21»)</label>
              <div style="display:flex;gap:8px;margin-top:6px;">
                <input class="form-input" id="ai-protocol-text" placeholder="Вставте текст результату матчу...">
                <button type="button" class="btn btn-sm btn-primary" id="ai-parse-protocol-btn">Розпізнати</button>
              </div>
            </div>
            <div id="sets-container"></div>
          </div>

          <button type="submit" class="btn btn-primary">${m.id ? t('btn_save') : t('btn_create')}</button>
        </form>
      </section>

      <section class="card">
        <div class="card-header"><h2 class="card-title">Список матчів (${cache.matches.length})</h2></div>
        ${cache.matches.length ? `
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>Дата</th><th>Турнір</th><th>Матч</th><th>Рахунок</th><th>Статус</th><th></th></tr></thead>
            <tbody>
              ${cache.matches.map((row) => `
                <tr>
                  <td>${escapeHtml(formatDateTime(row.scheduled_at))}</td>
                  <td>${escapeHtml(row.tournament_name)}</td>
                  <td><a class="card-link" href="/matches/${row.id}" target="_blank">${escapeHtml(row.home_team_name)} — ${escapeHtml(row.away_team_name)}</a></td>
                  <td class="col-num">${row.home_sets} : ${row.away_sets}</td>
                  <td>${escapeHtml(formatStatus(row.status))}</td>
                  <td style="display:flex;gap:8px;justify-content:flex-end;">
                    <button type="button" class="btn btn-sm" data-stats-match="${row.id}">Статистика</button>
                    <button type="button" class="btn btn-sm" data-edit-match="${row.id}">${t('btn_edit')}</button>
                    <button type="button" class="btn btn-sm btn-danger" data-del-match="${row.id}">${t('btn_delete')}</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>
        ` : `<div class="state-box">${t('state_empty_matches')}</div>`}
      </section>
    </div>
  `;

  const setsContainer = document.getElementById('sets-container');
  const addSetRow = (homePts = '', awayPts = '') => {
    const idx = setsContainer.children.length + 1;
    if (idx > 5) return;
    const div = document.createElement('div');
    div.className = 'set-row';
    div.innerHTML = `
      <span>Партія ${idx}</span>
      <input class="form-input" type="number" min="0" placeholder="Господарі" value="${homePts}">
      <input class="form-input" type="number" min="0" placeholder="Гості" value="${awayPts}">
      <button type="button" class="btn btn-sm btn-danger">×</button>
    `;
    div.querySelector('button').addEventListener('click', () => {
      div.remove();
      Array.from(setsContainer.children).forEach((el, i) => {
        el.querySelector('span').textContent = `Партія ${i + 1}`;
      });
    });
    setsContainer.appendChild(div);
  };

  sets.forEach((s) => addSetRow(s.home_points, s.away_points));
  document.getElementById('add-set-btn')?.addEventListener('click', () => addSetRow());
  document.getElementById('ai-parse-protocol-btn')?.addEventListener('click', async () => {
    const rawText = document.getElementById('ai-protocol-text')?.value.trim();
    if (!rawText) return;
    clearMsg();
    try {
      const { parsed } = await apiRequest('/admin/ai/parse-protocol', { method: 'POST', body: { text: rawText } });
      if (!parsed.sets || parsed.sets.length === 0) {
        showMsg('Не вдалося знайти рахунок партій у тексті.', true);
        return;
      }
      setsContainer.innerHTML = '';
      parsed.sets.forEach((s) => addSetRow(s.homePoints, s.awayPoints));
      const statusSel = document.querySelector('#match-form select[name="status"]');
      if (statusSel && parsed.status) statusSel.value = parsed.status;
      showMsg(`AI-парсер (${parsed.mode}) розпізнав ${parsed.sets.length} партій. Перевірте й натисніть Зберегти.`);
    } catch (err) {
      showMsg(err.message, true);
    }
  });

  document.getElementById('cancel-match')?.addEventListener('click', () => {
    editingMatch = null;
    renderMatchesSection();
  });

  document.getElementById('match-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearMsg();
    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd.entries());
    if (body.scheduledAt) {
      body.scheduledAt = new Date(body.scheduledAt).toISOString();
    }

    const parsedSets = [];
    Array.from(setsContainer.children).forEach((rowEl, idx) => {
      const inputs = rowEl.querySelectorAll('input');
      const hp = inputs[0].value.trim();
      const ap = inputs[1].value.trim();
      if (hp !== '' || ap !== '') {
        parsedSets.push({ setNumber: idx + 1, homePoints: Number(hp), awayPoints: Number(ap) });
      }
    });
    body.sets = parsedSets;

    try {
      if (editingMatch?.id) {
        await apiRequest(`/admin/matches/${editingMatch.id}`, { method: 'PATCH', body });
        showMsg('Матч і партії збережено.');
        editingMatch = null;
      } else {
        await apiRequest('/admin/matches', { method: 'POST', body });
        showMsg('Матч створено.');
      }
      await refreshCache();
      renderMatchesSection();
    } catch (err) {
      showMsg(err.message, true);
    }
  });

  contentEl.querySelectorAll('[data-edit-match]').forEach((btn) => {
    btn.addEventListener('click', () => {
      editingMatch = cache.matches.find((x) => String(x.id) === btn.dataset.editMatch) || null;
      renderMatchesSection();
    });
  });

  const statsMount = document.createElement('div');
  statsMount.id = 'admin-match-stats-panel';
  contentEl.querySelector('.stack-lg')?.appendChild(statsMount);

  async function openMatchStats(matchId) {
    clearMsg();
    statsMount.innerHTML = `<div class="card"><div class="state-box">${t('state_loading')}</div></div>`;
    try {
      const { match, homeRoster, awayRoster, stats } = await apiRequest(`/admin/matches/${matchId}/player-stats`);
      const byPlayer = new Map((stats || []).map((s) => [String(s.player_id), s]));
      const allEligible = [
        ...(homeRoster || []).map((p) => ({ ...p, teamName: match.home_team_name })),
        ...(awayRoster || []).map((p) => ({ ...p, teamName: match.away_team_name }))
      ];

      if (allEligible.length === 0) {
        statsMount.innerHTML = `<section class="card"><div class="card-header"><h2 class="card-title">Статистика матчу #${match.id}</h2></div><div class="state-box">На дату матчу у складах команд немає активних гравців. Додайте гравців у «Команди і склад» із датою приєднання не пізніше дати матчу.</div></section>`;
        return;
      }

      statsMount.innerHTML = `
        <section class="card">
          <div class="card-header">
            <h2 class="card-title">Статистика матчу: ${escapeHtml(match.home_team_name)} — ${escapeHtml(match.away_team_name)}</h2>
          </div>
          <form id="match-stats-form">
            <div class="table-wrap"><table class="data-table">
              <thead>
                <tr>
                  <th>Участь</th>
                  <th>Гравець</th>
                  <th>Команда</th>
                  <th>Атаки</th>
                  <th>Пом. атаки</th>
                  <th>Блоки</th>
                  <th>Ейси</th>
                  <th>Пом. подачі</th>
                </tr>
              </thead>
              <tbody>
                ${allEligible.map((p) => {
                  const s = byPlayer.get(String(p.player_id));
                  return `
                    <tr data-stat-row data-player-id="${p.player_id}" data-team-id="${p.team_id}">
                      <td><input type="checkbox" class="stat-include" ${s ? 'checked' : ''}></td>
                      <td>${escapeHtml(p.first_name + ' ' + p.last_name)}</td>
                      <td>${escapeHtml(p.teamName)}</td>
                      <td><input class="form-input stat-attacks" type="number" min="0" value="${s ? s.attacks : 0}" style="width:74px;"></td>
                      <td><input class="form-input stat-attack-errors" type="number" min="0" value="${s ? s.attack_errors : 0}" style="width:74px;"></td>
                      <td><input class="form-input stat-blocks" type="number" min="0" value="${s ? s.blocks : 0}" style="width:74px;"></td>
                      <td><input class="form-input stat-aces" type="number" min="0" value="${s ? s.aces : 0}" style="width:74px;"></td>
                      <td><input class="form-input stat-service-errors" type="number" min="0" value="${s ? s.service_errors : 0}" style="width:74px;"></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table></div>
            <div style="margin-top:16px;">
              <button type="submit" class="btn btn-primary">Зберегти статистику і перерахувати рейтинги</button>
            </div>
          </form>
        </section>
      `;

      document.getElementById('match-stats-form')?.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        clearMsg();
        const payload = [];
        statsMount.querySelectorAll('[data-stat-row]').forEach((tr) => {
          if (!tr.querySelector('.stat-include')?.checked) return;
          payload.push({
            playerId: Number(tr.dataset.playerId),
            teamId: Number(tr.dataset.teamId),
            attacks: Number(tr.querySelector('.stat-attacks').value || 0),
            attackErrors: Number(tr.querySelector('.stat-attack-errors').value || 0),
            blocks: Number(tr.querySelector('.stat-blocks').value || 0),
            aces: Number(tr.querySelector('.stat-aces').value || 0),
            serviceErrors: Number(tr.querySelector('.stat-service-errors').value || 0)
          });
        });
        try {
          await apiRequest(`/admin/matches/${matchId}/player-stats`, {
            method: 'PUT',
            body: { stats: payload }
          });
          showMsg('Статистику збережено, командний та індивідуальний рейтинги перераховано.');
        } catch (err) {
          showMsg(err.message, true);
        }
      });
    } catch (err) {
      showMsg(err.message, true);
    }
  }

  contentEl.querySelectorAll('[data-stats-match]').forEach((btn) => {
    btn.addEventListener('click', () => openMatchStats(btn.dataset.statsMatch));
  });

  contentEl.querySelectorAll('[data-del-match]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      clearMsg();
      try {
        await apiRequest(`/admin/matches/${btn.dataset.delMatch}`, { method: 'DELETE' });
        showMsg('Матч видалено.');
        if (editingMatch && String(editingMatch.id) === btn.dataset.delMatch) editingMatch = null;
        await refreshCache();
        renderMatchesSection();
      } catch (err) {
        showMsg(err.message, true);
      }
    });
  });
}

function renderActiveSection() {
  if (activeTab === 'players') renderPlayersSection();
  else if (activeTab === 'teams') renderTeamsSection();
  else if (activeTab === 'tournaments') renderTournamentsSection();
  else if (activeTab === 'matches') renderMatchesSection();
}

async function initAdmin() {
  try {
    const { admin } = await apiRequest('/admin/me');
    if (infoEl) {
      infoEl.textContent = `${t('admin_signed_in_as')}: ${admin.displayName} (${admin.email})`;
    }
    await refreshCache();
    renderTabs();
    renderActiveSection();
  } catch (_err) {
    window.location.replace('/admin/login');
  }
}

logoutBtn?.addEventListener('click', async () => {
  try {
    await apiRequest('/admin/logout', { method: 'POST' });
  } finally {
    window.location.replace('/admin/login');
  }
});

initAdmin();
window.addEventListener('vp:langchange', () => {
  renderTabs();
  renderActiveSection();
});
