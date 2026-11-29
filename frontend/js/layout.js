import { initAiChatWidget } from './ai-chat.js';
import { initI18n, getLang, setLang, t } from './i18n.js';
import { initTheme, getTheme, toggleTheme } from './theme.js';
import { initDivision, getDivision, setDivision } from './division.js';
import { SEASONS, getSeason, setSeason } from './season.js';

const NAV_ITEMS = [
  { href: '/', key: 'nav_home' },
  { href: '/players', key: 'nav_players' },
  { href: '/teams', key: 'nav_teams' },
  { href: '/tournaments', key: 'nav_tournaments' },
  { href: '/rankings/teams', key: 'nav_rankings' },
  { href: '/schedule', key: 'nav_schedule' },
  { href: '/results', key: 'nav_results_plural' },
  { href: '/history', key: 'nav_history' }
];

function isCurrentPath(href) {
  const path = window.location.pathname;
  if (href === '/') return path === '/';
  if (href.startsWith('/rankings')) return path.startsWith('/rankings');
  return path === href || path.startsWith(`${href}/`);
}

function updateControls() {
  const langBtn = document.getElementById('lang-toggle');
  const themeBtn = document.getElementById('theme-toggle');
  const seasonSelect = document.getElementById('season-select');
  const div = getDivision();
  const lang = getLang();

  if (langBtn) langBtn.textContent = lang === 'uk' ? 'EN' : 'UA';
  if (themeBtn) themeBtn.textContent = getTheme() === 'dark' ? t('theme_light') : t('theme_dark');

  const wBtn = document.getElementById('div-women-btn');
  const mBtn = document.getElementById('div-men-btn');
  if (wBtn) {
    wBtn.textContent = lang === 'en' ? 'Women' : 'Жінки';
    wBtn.classList.toggle('is-active', div === 'women');
  }
  if (mBtn) {
    mBtn.textContent = lang === 'en' ? 'Men' : 'Чоловіки';
    mBtn.classList.toggle('is-active', div === 'men');
  }
  if (seasonSelect) {
    seasonSelect.value = getSeason();
    const allOpt = seasonSelect.querySelector('option[value="all"]');
    if (allOpt) allOpt.textContent = lang === 'en' ? 'All seasons (2017–2027)' : 'Усі сезони (2017–2027)';
  }
}

export function initLayout() {
  initDivision();
  initTheme();

  const headerMount = document.getElementById('site-header');
  if (headerMount) {
    const linksHtml = NAV_ITEMS.map((item) => {
      const active = isCurrentPath(item.href) ? ' is-active' : '';
      return `<a class="nav-link${active}" href="${item.href}" data-i18n="${item.key}"></a>`;
    }).join('');

    const seasonOpts = SEASONS.map((s) => (
      `<option value="${s}">${s === 'all' ? 'Усі сезони (2017–2027)' : s}</option>`
    )).join('');

    headerMount.innerHTML = `
      <header class="site-header">
        <div class="container header-inner">
          <a class="brand" href="/"><span class="brand-dot"></span><span data-i18n="brand"></span></a>
          <nav class="main-nav" id="main-nav" aria-label="Primary">${linksHtml}</nav>
          <div class="header-controls">
            <select id="season-select" class="btn btn-header" aria-label="Сезон" style="padding:5px 10px;font-weight:700;">
              ${seasonOpts}
            </select>
            <div class="division-switch" role="group" aria-label="Division">
              <button type="button" class="division-btn" id="div-women-btn">Жінки</button>
              <button type="button" class="division-btn" id="div-men-btn">Чоловіки</button>
            </div>
            <button type="button" class="btn btn-header" id="lang-toggle"></button>
            <button type="button" class="btn btn-header" id="theme-toggle"></button>
            <button type="button" class="menu-toggle" id="menu-toggle" aria-expanded="false" data-i18n="nav_menu"></button>
          </div>
        </div>
      </header>
    `;
  }

  const footerMount = document.getElementById('site-footer');
  if (footerMount) {
    footerMount.innerHTML = `
      <footer class="site-footer">
        <div class="container footer-inner">
          <span data-i18n="footer_copy"></span>
          <a class="footer-admin-link" href="/admin/login" data-i18n="footer_admin"></a>
        </div>
      </footer>
    `;
  }

  initI18n();
  initAiChatWidget();
  updateControls();

  document.getElementById('season-select')?.addEventListener('change', (e) => {
    setSeason(e.target.value);
    updateControls();
  });
  document.getElementById('div-women-btn')?.addEventListener('click', () => {
    setDivision('women');
    updateControls();
  });
  document.getElementById('div-men-btn')?.addEventListener('click', () => {
    setDivision('men');
    updateControls();
  });
  document.getElementById('lang-toggle')?.addEventListener('click', () => {
    setLang(getLang() === 'uk' ? 'en' : 'uk');
    updateControls();
  });
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    toggleTheme();
    updateControls();
  });

  const menuBtn = document.getElementById('menu-toggle');
  const nav = document.getElementById('main-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }
}
