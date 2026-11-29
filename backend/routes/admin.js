'use strict';

const express = require('express');
const authController = require('../controllers/auth.controller');
const playersController = require('../controllers/players.controller');
const teamsController = require('../controllers/teams.controller');
const tournamentsController = require('../controllers/tournaments.controller');
const matchesController = require('../controllers/matches.controller');
const statsController = require('../controllers/stats.controller');
const aiController = require('../controllers/ai.controller');
const { requireAdmin, requireCustomHeader } = require('../middleware/auth.middleware');
const { createLoginRateLimiter } = require('../middleware/rate-limit.middleware');

const router = express.Router();

router.use(requireCustomHeader);

router.post('/login', createLoginRateLimiter(), authController.login);
router.get('/me', requireAdmin, authController.me);
router.post('/logout', requireAdmin, authController.logout);

// Усі маршрути нижче закриті перевіркою сесії адміністратора
router.use(requireAdmin);

// Гравці
router.post('/players', playersController.create);
router.patch('/players/:id', playersController.update);

// Команди і склад
router.post('/teams', teamsController.create);
router.patch('/teams/:id', teamsController.update);
router.get('/teams/:id/members', teamsController.listMembersAdmin);
router.post('/teams/:id/members', teamsController.addMember);
router.patch('/teams/:id/members/:memberId', teamsController.closeMember);

// Турніри і заявки команд
router.post('/tournaments', tournamentsController.create);
router.patch('/tournaments/:id', tournamentsController.update);
router.get('/tournaments/:id/teams', tournamentsController.listTeamsAdmin);
router.post('/tournaments/:id/teams', tournamentsController.registerTeam);
router.delete('/tournaments/:id/teams/:teamId', tournamentsController.unregisterTeam);

// Матчі, партії та статистика гравців
router.post('/matches', matchesController.create);
router.patch('/matches/:id', matchesController.update);
router.delete('/matches/:id', matchesController.remove);
router.get('/matches/:id/player-stats', statsController.getMatchStatsAdmin);
router.put('/matches/:id/player-stats', statsController.replaceMatchStats);

// AI-парсер протоколу матчу (Text -> JSON)
router.post('/ai/parse-protocol', aiController.parseProtocol);

module.exports = router;
