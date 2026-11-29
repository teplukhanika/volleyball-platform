import { initLayout } from '../layout.js';
import { apiRequest } from '../api.js';
import { getLang, t } from '../i18n.js';
import { getDivision } from '../division.js';
import { getSeason } from '../season.js';
import { escapeHtml, initials, renderMatchRow } from '../format.js';

initLayout();

function updateHeroCopy(tournament) {
  const div = getDivision();
  const lang = getLang();
  const season = getSeason();
  const kicker = document.getElementById('hero-kicker');
  const headline = document.getElementById('hero-headline');
  const stripe = document.getElementById('hero-stripe');
  const clubsTitle = document.getElementById('clubs-band-title');

  const seasonLabel = season === 'all' ? '2017–2027' : season;
  if (stripe) stripe.textContent = `СУПЕРЛІГА ${seasonLabel}`;

  if (div === 'men') {
    if (kicker) kicker.textContent = lang === 'en' ? `MEN’S DIVISION · SEASON ${seasonLabel}` : `ЧОЛОВІЧИЙ ДИВІЗІОН · СЕЗОН ${seasonLabel}`;
    if (headline) headline.innerHTML = lang === 'en' ? 'MEN’S<br>SUPERLEAGUE' : 'ЧОЛОВІЧА<br>СУПЕРЛІГА';
    if (clubsTitle) clubsTitle.textContent = lang === 'en' ? 'Men’s Superleague Clubs' : 'Клуби чоловічої Суперліги';
  } else {
    if (kicker) kicker.textContent = lang === 'en' ? `WOMEN’S DIVISION · SEASON ${seasonLabel}` : `ЖІНОЧИЙ ДИВІЗІОН · СЕЗОН ${seasonLabel}`;
    if (headline) headline.innerHTML = lang === 'en' ? 'WOMEN’S<br>SUPERLEAGUE' : 'ЖІНОЧА<br>СУПЕРЛІГА';
    if (clubsTitle) clubsTitle.textContent = lang === 'en' ? 'Women’s Superleague Clubs' : 'Клуби жіночої Суперліги';
  }

  let podiumEl = document.getElementById('season-podium-banner');
  if (!podiumEl) {
    podiumEl = document.createElement('div');
    podiumEl.id = 'season-podium-banner';
    const aura = document.querySelector('.aura-section');
    aura?.parentNode?.insertBefore(podiumEl, aura);
  }

  if (tournament && (tournament.champion_team_name || tournament.notes)) {
    podiumEl.innerHTML = `
      <section class="card" style="margin-bottom:24px;border-left:4px solid var(--accent);">
        <div class="card-header" style="margin-bottom:10px;">
          <h2 class="card-title">${escapeHtml(tournament.name)} (${escapeHtml(tournament.season)})</h2>
          <span class="badge badge-accent">${tournament.status === 'finished' ? 'Підсумки сезону' : 'Поточний сезон'}</span>
        </div>
        ${tournament.champion_team_name ? `
          <div class="meta-list">
            <div class="meta-item"><div class="meta-label">🥇 Чемпіон</div><div class="meta-value">${escapeHtml(tournament.champion_team_name)}</div></div>
            <div class="meta-item"><div class="meta-label">🥈 Срібло</div><div class="meta-value">${escapeHtml(tournament.runner_up_team_name || '—')}</div></div>
            <div class="meta-item"><div class="meta-label">🥉 Бронза</div><div class="meta-value">${escapeHtml(tournament.third_place_team_name || '—')}</div></div>
            <div class="meta-item"><div class="meta-label">⭐ MVP сезону</div><div class="meta-value">${escapeHtml(tournament.mvp_name || '—')}</div></div>
          </div>
        ` : ''}
        ${tournament.notes ? `<p style="margin:8px 0 0;color:var(--text-secondary);">${escapeHtml(tournament.notes)}</p>` : ''}
      </section>
    `;
  } else {
    podiumEl.innerHTML = '';
  }
}

async function loadAll() {
  const recentEl = document.getElementById('block-recent');
  const upcomingEl = document.getElementById('block-upcoming');
  const topTeamsEl = document.getElementById('block-top-teams');
  const topPlayersEl = document.getElementById('block-top-players');
  const clubsEl = document.getElementById('block-clubs-showcase');

  [recentEl, upcomingEl, topTeamsEl, topPlayersEl, clubsEl].forEach((el) => {
    if (el) el.innerHTML = `<div class="state-box">${t('state_loading')}</div>`;
  });

  try {
    const [tournamentsRes, recent, upcoming, topTeams, topPlayers, teamsList] = await Promise.all([
      apiRequest('/tournaments?limit=20'),
      apiRequest('/matches?view=results&limit=5'),
      apiRequest('/matches?view=schedule&limit=6'),
      apiRequest('/rankings/teams?limit=5'),
      apiRequest('/rankings/players?limit=5'),
      apiRequest('/teams?limit=20')
    ]);

    const currentTournament = tournamentsRes.items?.[0] || null;
    updateHeroCopy(getSeason() === 'all' ? null : currentTournament);

    const tCount = document.getElementById('stat-teams-count');
    const mCount = document.getElementById('stat-matches-count');
    if (tCount) tCount.textContent = String(teamsList.total ?? 0);
    if (mCount) mCount.textContent = String((recent.total ?? 0) + (upcoming.total ?? 0));

    if (recentEl) {
      recentEl.innerHTML = recent.items?.length
        ? `<div class="match-list">${recent.items.map(renderMatchRow).join('')}</div>`
        : `<div class="state-box">${t('state_empty_results')}</div>`;
    }

    if (upcomingEl) {
      upcomingEl.innerHTML = upcoming.items?.length
        ? `<div class="match-list">${upcoming.items.map(renderMatchRow).join('')}</div>`
        : `<div class="state-box">${t('state_empty_matches')}</div>`;
    }

    if (topTeamsEl) {
      topTeamsEl.innerHTML = topTeams.items?.length
        ? `<div class="table-wrap"><table class="data-table">
            <thead><tr><th class="col-num">#</th><th>${t('label_team')}</th><th class="col-num">W</th><th class="col-num">L</th><th class="col-num">Рейтинг</th></tr></thead>
            <tbody>${topTeams.items.map((r, i) => `
              <tr>
                <td class="col-num" style="color:var(--accent);font-weight:700;">${i + 1}</td>
                <td><a class="card-link" href="/teams/${encodeURIComponent(r.team_slug)}">${escapeHtml(r.team_name)}</a></td>
                <td class="col-num badge-win">${r.wins}</td>
                <td class="col-num badge-loss">${r.losses}</td>
                <td class="col-num" style="font-weight:700;">${r.rating_value ?? '—'}</td>
              </tr>
            `).join('')}</tbody>
          </table></div>`
        : `<div class="state-box">${t('state_empty_rankings')}</div>`;
    }

    if (topPlayersEl) {
      topPlayersEl.innerHTML = topPlayers.items?.length
        ? `<div class="table-wrap"><table class="data-table">
            <thead><tr><th class="col-num">#</th><th>${t('nav_players')}</th><th class="col-num">А</th><th class="col-num">Б</th><th class="col-num">Е</th><th class="col-num">Рейтинг</th></tr></thead>
            <tbody>${topPlayers.items.map((r, i) => `
              <tr>
                <td class="col-num" style="color:var(--accent);font-weight:700;">${i + 1}</td>
                <td><a class="card-link" href="/players/${encodeURIComponent(r.player_slug)}/stats">${escapeHtml(r.first_name + ' ' + r.last_name)}</a></td>
                <td class="col-num">${r.attacks}</td>
                <td class="col-num">${r.blocks}</td>
                <td class="col-num">${r.aces}</td>
                <td class="col-num" style="font-weight:700;">${r.rating_value ?? '—'}</td>
              </tr>
            `).join('')}</tbody>
          </table></div>`
        : `<div class="state-box">${t('state_empty_rankings')}</div>`;
    }

    if (clubsEl) {
      clubsEl.innerHTML = teamsList.items?.length
        ? `<div class="grid-3">${teamsList.items.map((tm) => `
            <a class="club-showcase-card" href="/teams/${encodeURIComponent(tm.slug)}">
              <div class="club-showcase-badge">${escapeHtml(initials(tm.name))}</div>
              <div class="club-showcase-name">${escapeHtml(tm.name)}</div>
              <div class="club-showcase-meta">${escapeHtml(tm.city || 'Україна')} · ${t('label_players_count')}: ${tm.active_members_count}</div>
            </a>
          `).join('')}</div>`
        : `<div class="state-box">${t('state_empty_teams')}</div>`;
    }
  } catch (_err) {
    if (recentEl) recentEl.innerHTML = `<div class="state-box is-error">${t('state_error')}</div>`;
  }
}

loadAll();
window.addEventListener('vp:langchange', loadAll);
window.addEventListener('vp:divisionchange', loadAll);
window.addEventListener('vp:seasonchange', loadAll);
