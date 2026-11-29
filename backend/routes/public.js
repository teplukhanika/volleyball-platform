'use strict';

const express = require('express');
const healthController = require('../controllers/health.controller');
const playersController = require('../controllers/players.controller');
const teamsController = require('../controllers/teams.controller');
const tournamentsController = require('../controllers/tournaments.controller');
const matchesController = require('../controllers/matches.controller');
const statsController = require('../controllers/stats.controller');
const rankingsController = require('../controllers/rankings.controller');
const aiController = require('../controllers/ai.controller');

const router = express.Router();

router.get('/health', healthController.health);

// Гравці та статистика
router.get('/players', playersController.list);
router.get('/players/:slug', playersController.getBySlug);
router.get('/players/:slug/stats', statsController.getPlayerStats);

// Команди
router.get('/teams', teamsController.list);
router.get('/teams/:slug', teamsController.getBySlug);

// Турніри та історія (?status=finished)
router.get('/seasons', tournamentsController.seasons);
router.get('/tournaments', tournamentsController.list);
router.get('/tournaments/:slug', tournamentsController.getBySlug);

// Розклад, результати та протокол матчу
router.get('/matches', matchesController.list);
router.get('/matches/:id', matchesController.getById);

// Рейтинги (командний та індивідуальний)
router.get('/rankings/teams', rankingsController.listTeams);
router.get('/rankings/players', rankingsController.listPlayers);

// AI-модуль (ML-прогноз, RAG-чат, кешовані AI-розбори)
router.get('/ai/predict/match/:id', aiController.predictMatch);
router.post('/ai/chat', aiController.chat);
router.get('/ai/insights/match/:id', aiController.matchInsight);
router.get('/ai/insights/player/:slug', aiController.playerInsight);

module.exports = router;
