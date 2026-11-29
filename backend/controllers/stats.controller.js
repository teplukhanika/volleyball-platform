'use strict';

const statsService = require('../services/stats.service');

async function getPlayerStats(req, res, next) {
  try {
    const result = await statsService.getPlayerStatsBySlug(req.params.slug);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function getMatchStatsAdmin(req, res, next) {
  try {
    const result = await statsService.getMatchStatsAdmin(req.params.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function replaceMatchStats(req, res, next) {
  try {
    const stats = await statsService.replaceMatchPlayerStats(req.params.id, req.body);
    return res.json({ stats });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPlayerStats,
  getMatchStatsAdmin,
  replaceMatchStats
};
