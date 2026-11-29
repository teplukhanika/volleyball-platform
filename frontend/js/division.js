const STORAGE_KEY = 'vp_division';

export function getDivision() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === 'men' ? 'men' : 'women';
}

export function applyDivision(div) {
  const next = div === 'men' ? 'men' : 'women';
  document.documentElement.setAttribute('data-division', next);
  return next;
}

export function setDivision(div) {
  const next = applyDivision(div);
  localStorage.setItem(STORAGE_KEY, next);
  window.dispatchEvent(new CustomEvent('vp:divisionchange', { detail: { division: next } }));
  return next;
}

export function initDivision() {
  return applyDivision(getDivision());
}
