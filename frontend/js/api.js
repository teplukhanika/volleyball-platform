import { API_BASE_URL } from './config.js';
import { getLang } from './i18n.js';
import { getDivision } from './division.js';
import { getSeason } from './season.js';

export async function apiRequest(path, { method = 'GET', body, skipDivision = false, skipSeason = false } = {}) {
  const lang = getLang();
  const division = getDivision();
  const season = getSeason();
  const params = [`lang=${encodeURIComponent(lang)}`];

  if (!skipDivision && method === 'GET' && !path.startsWith('/admin') && !path.includes('division=')) {
    params.push(`division=${encodeURIComponent(division)}`);
  }
  if (!skipSeason && method === 'GET' && !path.startsWith('/admin') && !path.includes('season=') && season && season !== 'all') {
    if (path.startsWith('/tournaments') || path.startsWith('/matches')) {
      params.push(`season=${encodeURIComponent(season)}`);
    }
  }

  const separator = path.includes('?') ? '&' : '?';
  const url = `${API_BASE_URL}${path}${separator}${params.join('&')}`;

  const headers = { Accept: 'application/json', 'Accept-Language': lang };
  if (method !== 'GET' && method !== 'HEAD') {
    headers['Content-Type'] = 'application/json';
    headers['X-Volleyball-Request'] = '1';
  }

  const response = await fetch(url, {
    method,
    headers,
    credentials: 'same-origin',
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || `HTTP ${response.status}`);
    err.status = response.status;
    throw err;
  }
  return data;
}
