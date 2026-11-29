const STORAGE_KEY = 'vp_lang';

const DICT = {
  uk: {
    brand: 'Волейбольна платформа',
    nav_home: 'Головна',
    nav_players: 'Гравці',
    nav_teams: 'Команди',
    nav_tournaments: 'Турніри',
    nav_rankings: 'Рейтинг',
    nav_schedule: 'Розклад',
    nav_results_plural: 'Результати',
    nav_history: 'Історія',
    nav_menu: 'Меню',
    footer_copy: 'Волейбольна платформа — протокол змагань та рейтингів',
    footer_admin: 'Вхід адміністратора',
    theme_dark: 'Темна',
    theme_light: 'Світла',

    home_title: 'Огляд змагань',
    home_subtitle: 'Найближчі матчі, останні результати та актуальні рейтинги команд і гравців.',
    home_upcoming: 'Найближчі матчі',
    home_recent: 'Останні результати',
    home_top_teams: 'Топ-5 команд',
    home_top_players: 'Топ-5 гравців',
    link_all_schedule: 'Увесь розклад',
    link_all_results: 'Усі результати',
    link_all_teams_ranking: 'Повний рейтинг команд',
    link_all_players_ranking: 'Повний рейтинг гравців',

    state_loading: 'Завантаження даних...',
    state_empty_matches: 'Матчів поки немає.',
    state_empty_results: 'Завершених матчів поки немає.',
    state_empty_teams: 'Команд поки немає.',
    state_empty_players: 'Гравців поки немає.',
    state_empty_tournaments: 'Турнірів поки немає.',
    state_empty_history: 'Завершених турнірів поки немає.',
    state_empty_rankings: 'Рейтинг з’явиться після перших завершених матчів.',
    state_empty_roster: 'У команді поки немає активних гравців.',
    state_error: 'Не вдалося завантажити дані.',
    btn_retry: 'Повторити',

    page_players_title: 'Гравці',
    page_player_profile_title: 'Профіль гравця',
    page_player_stats_title: 'Статистика гравця',
    page_teams_title: 'Команди',
    page_team_profile_title: 'Профіль команди',
    page_tournaments_title: 'Турніри',
    page_tournament_detail_title: 'Картка турніру',
    page_history_title: 'Історія турнірів',
    page_schedule_title: 'Розклад матчів',
    page_results_title: 'Результати матчів',
    page_match_detail_title: 'Протокол матчу',
    page_rankings_teams_title: 'Командний рейтинг',
    page_rankings_players_title: 'Індивідуальний рейтинг',
    tab_team_rankings: 'Команди',
    tab_player_rankings: 'Гравці',

    search_players_placeholder: 'Пошук за ім’ям або прізвищем...',
    btn_search: 'Знайти',
    label_position: 'Амплуа',
    label_team: 'Команда',
    label_no_team: 'Без команди',
    label_height: 'Зріст',
    label_birth_date: 'Дата народження',
    label_city: 'Місто',
    label_founded: 'Рік заснування',
    label_season: 'Сезон',
    label_dates: 'Дати',
    label_location: 'Місце проведення',
    label_status: 'Статус',
    label_format: 'Формат',
    label_roster: 'Поточний склад',
    label_team_history: 'Історія команд',
    label_registered_teams: 'Заявлені команди',
    label_matches: 'Матчі',
    label_sets: 'Партії',
    label_set_num: 'Партія',
    label_view_stats: 'Перейти до статистики',
    label_players_count: 'Гравців у складі',
    label_teams_count: 'Команд',
    label_win_sets: 'До перемог у партіях',

    pos_outside: 'Догравальник',
    pos_opposite: 'Діагональний',
    pos_setter: 'Пасуючий',
    pos_middle: 'Центральний блокуючий',
    pos_libero: 'Ліберо',

    status_draft: 'Чернетка',
    status_scheduled: 'Заплановано',
    status_ongoing: 'Триває',
    status_finished: 'Завершено',
    status_live: 'Наживо',
    status_cancelled: 'Скасовано',

    admin_login_title: 'Вхід адміністратора',
    admin_login_subtitle: 'Керування гравцями, командами, турнірами та результатами.',
    admin_email_label: 'Електронна пошта',
    admin_password_label: 'Пароль',
    admin_login_submit: 'Увійти',
    admin_dashboard_title: 'Панель адміністратора',
    admin_signed_in_as: 'Ви увійшли як',
    admin_logout: 'Вийти',
    admin_tab_players: 'Гравці',
    admin_tab_teams: 'Команди і склад',
    admin_tab_tournaments: 'Турніри і заявки',
    admin_tab_matches: 'Матчі і партії',
    btn_save: 'Зберегти',
    btn_create: 'Створити',
    btn_edit: 'Редагувати',
    btn_cancel: 'Скасувати',
    btn_delete: 'Видалити',
    btn_add: 'Додати',
    btn_close_stint: 'Завершити участь',
    btn_add_set: '+ Додати партію'
  },
  en: {
    brand: 'Volleyball Platform',
    nav_home: 'Home',
    nav_players: 'Players',
    nav_teams: 'Teams',
    nav_tournaments: 'Tournaments',
    nav_rankings: 'Rankings',
    nav_schedule: 'Schedule',
    nav_results_plural: 'Results',
    nav_history: 'History',
    nav_menu: 'Menu',
    footer_copy: 'Volleyball Platform — competitions and rankings ledger',
    footer_admin: 'Admin Login',
    theme_dark: 'Dark',
    theme_light: 'Light',

    home_title: 'Competition Overview',
    home_subtitle: 'Upcoming matches, recent results, and current team and player rankings.',
    home_upcoming: 'Upcoming Matches',
    home_recent: 'Recent Results',
    home_top_teams: 'Top 5 Teams',
    home_top_players: 'Top 5 Players',
    link_all_schedule: 'Full schedule',
    link_all_results: 'All results',
    link_all_teams_ranking: 'Full team rankings',
    link_all_players_ranking: 'Full player rankings',

    state_loading: 'Loading data...',
    state_empty_matches: 'No scheduled matches yet.',
    state_empty_results: 'No finished matches yet.',
    state_empty_teams: 'No teams yet.',
    state_empty_players: 'No players yet.',
    state_empty_tournaments: 'No tournaments yet.',
    state_empty_history: 'No finished tournaments yet.',
    state_empty_rankings: 'Rankings will appear after the first finished matches.',
    state_empty_roster: 'No active players on this roster yet.',
    state_error: 'Failed to load data.',
    btn_retry: 'Retry',

    page_players_title: 'Players',
    page_player_profile_title: 'Player Profile',
    page_player_stats_title: 'Player Statistics',
    page_teams_title: 'Teams',
    page_team_profile_title: 'Team Profile',
    page_tournaments_title: 'Tournaments',
    page_tournament_detail_title: 'Tournament Details',
    page_history_title: 'Tournament History',
    page_schedule_title: 'Match Schedule',
    page_results_title: 'Match Results',
    page_match_detail_title: 'Match Sheet',
    page_rankings_teams_title: 'Team Rankings',
    page_rankings_players_title: 'Player Rankings',
    tab_team_rankings: 'Teams',
    tab_player_rankings: 'Players',

    search_players_placeholder: 'Search by first or last name...',
    btn_search: 'Search',
    label_position: 'Position',
    label_team: 'Team',
    label_no_team: 'No team',
    label_height: 'Height',
    label_birth_date: 'Birth Date',
    label_city: 'City',
    label_founded: 'Founded',
    label_season: 'Season',
    label_dates: 'Dates',
    label_location: 'Location',
    label_status: 'Status',
    label_format: 'Format',
    label_roster: 'Current Roster',
    label_team_history: 'Team History',
    label_registered_teams: 'Registered Teams',
    label_matches: 'Matches',
    label_sets: 'Sets',
    label_set_num: 'Set',
    label_view_stats: 'View Statistics',
    label_players_count: 'Roster Players',
    label_teams_count: 'Teams',
    label_win_sets: 'Sets to win',

    pos_outside: 'Outside Hitter',
    pos_opposite: 'Opposite',
    pos_setter: 'Setter',
    pos_middle: 'Middle Blocker',
    pos_libero: 'Libero',

    status_draft: 'Draft',
    status_scheduled: 'Scheduled',
    status_ongoing: 'Ongoing',
    status_finished: 'Finished',
    status_live: 'Live',
    status_cancelled: 'Cancelled',

    admin_login_title: 'Admin Login',
    admin_login_subtitle: 'Manage players, teams, tournaments, and match results.',
    admin_email_label: 'Email',
    admin_password_label: 'Password',
    admin_login_submit: 'Sign In',
    admin_dashboard_title: 'Admin Panel',
    admin_signed_in_as: 'Signed in as',
    admin_logout: 'Sign Out',
    admin_tab_players: 'Players',
    admin_tab_teams: 'Teams & Roster',
    admin_tab_tournaments: 'Tournaments & Entries',
    admin_tab_matches: 'Matches & Sets',
    btn_save: 'Save',
    btn_create: 'Create',
    btn_edit: 'Edit',
    btn_cancel: 'Cancel',
    btn_delete: 'Delete',
    btn_add: 'Add',
    btn_close_stint: 'End Stint',
    btn_add_set: '+ Add Set'
  }
};

export function getLang() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === 'en' ? 'en' : 'uk';
}

export function setLang(lang) {
  const next = lang === 'en' ? 'en' : 'uk';
  localStorage.setItem(STORAGE_KEY, next);
  document.documentElement.lang = next;
  applyTranslations();
  window.dispatchEvent(new CustomEvent('vp:langchange', { detail: { lang: next } }));
  return next;
}

export function t(key) {
  const lang = getLang();
  return DICT[lang]?.[key] || DICT.uk[key] || key;
}

export function applyTranslations(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.getAttribute('data-i18n'));
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
  });
}

export function initI18n() {
  document.documentElement.lang = getLang();
  applyTranslations();
}
