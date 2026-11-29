import { getLang, t } from './i18n.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  return d.toLocaleDateString(getLang() === 'en' ? 'en-GB' : 'uk-UA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(getLang() === 'en' ? 'en-GB' : 'uk-UA', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatPosition(pos) {
  return pos ? t(`pos_${pos}`) : '—';
}

export function formatStatus(status) {
  return status ? t(`status_${status}`) : '—';
}

export function renderMatchRow(m) {
  const setsText = (m.sets || []).map((s) => `${s.home_points}:${s.away_points}`).join(', ');
  const score = m.status === 'finished' || m.status === 'live'
    ? `${m.home_sets} : ${m.away_sets}`
    : formatStatus(m.status);

  return `
    <a class="match-row" href="/matches/${m.id}">
      <div class="match-date">${escapeHtml(formatDateTime(m.scheduled_at))}</div>
      <div>
        <div class="match-teams">${escapeHtml(m.home_team_name)} — ${escapeHtml(m.away_team_name)}</div>
        <div class="match-sub">${escapeHtml(m.tournament_name || '')}${m.venue ? ' · ' + escapeHtml(m.venue) : ''}</div>
      </div>
      <div>
        <div class="match-score">${escapeHtml(score)}</div>
        ${setsText ? `<div class="sets-inline">${escapeHtml(setsText)}</div>` : ''}
      </div>
    </a>
  `;
}

export function getPathSegment(indexFromEnd = 1) {
  const parts = window.location.pathname.split('/').filter(Boolean);
  return decodeURIComponent(parts[parts.length - indexFromEnd] || '');
}
