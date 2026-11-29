const STORAGE_KEY = 'vp_season';

export const SEASONS = [
  '2026/2027',
  '2025/2026',
  '2024/2025',
  '2023/2024',
  '2022/2023',
  '2021/2022',
  '2020/2021',
  '2019/2020',
  '2018/2019',
  '2017/2018',
  'all'
];

export function getSeason() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return SEASONS.includes(saved) ? saved : '2026/2027';
}

export function setSeason(season) {
  const next = SEASONS.includes(season) ? season : '2026/2027';
  localStorage.setItem(STORAGE_KEY, next);
  window.dispatchEvent(new CustomEvent('vp:seasonchange', { detail: { season: next } }));
  return next;
}
