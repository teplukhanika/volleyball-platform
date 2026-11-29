'use strict';

const path = require('path');
const express = require('express');
const config = require('./config');
const { securityHeaders } = require('./middleware/security.middleware');
const { detectLanguage } = require('./middleware/lang.middleware');
const { notFoundApi, errorHandler } = require('./middleware/error.middleware');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

const FRONTEND_DIR = path.resolve(__dirname, '../frontend');
const PAGES_DIR = path.join(FRONTEND_DIR, 'pages');

function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '100kb' }));
  app.use(detectLanguage);

  // Статичні ресурси frontend
  app.use('/css', express.static(path.join(FRONTEND_DIR, 'css')));
  app.use('/js', express.static(path.join(FRONTEND_DIR, 'js')));
  app.use('/fonts', express.static(path.join(FRONTEND_DIR, 'fonts')));

  // REST API v1
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1', publicRoutes);
  app.use('/api/v1', notFoundApi);

  // Чисті публічні маршрути без .html
  const sendPage = (file) => (_req, res) => res.sendFile(path.join(PAGES_DIR, file));

  app.get('/', (_req, res) => res.sendFile(path.join(FRONTEND_DIR, 'index.html')));
  app.get('/players', sendPage('players.html'));
  app.get('/players/:slug', sendPage('player-profile.html'));
  app.get('/players/:slug/stats', sendPage('player-stats.html'));
  app.get('/teams', sendPage('teams.html'));
  app.get('/teams/:slug', sendPage('team-profile.html'));
  app.get('/tournaments', sendPage('tournaments.html'));
  app.get('/tournaments/:slug', sendPage('tournament-detail.html'));
  app.get('/history', sendPage('history.html'));
  app.get('/schedule', sendPage('schedule.html'));
  app.get('/results', sendPage('results.html'));
  app.get('/matches/:id', sendPage('match-detail.html'));
  app.get('/rankings/teams', sendPage('rankings-teams.html'));
  app.get('/rankings/players', sendPage('rankings-players.html'));

  // Адміністративні сторінки
  app.get('/admin/login', sendPage('admin-login.html'));
  app.get('/admin', sendPage('admin.html'));
  app.get('/admin/:section', sendPage('admin.html'));

  app.use(errorHandler);
  return app;
}

if (require.main === module) {
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`[server] Волейбольна платформа запущена на http://localhost:${config.port}`);
  });
}

module.exports = { createApp };
