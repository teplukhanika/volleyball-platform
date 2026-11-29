'use strict';

const rankingsService = require('../services/rankings.service');
const { parsePagination } = require('../utils/http-error');

async function listTeams(req, res, next) {
  try {
    const { limit, offset } = parsePagination(req.query);
    const result = await rankingsService.listTeamRankings({ division: req.query.division || '', limit, offset });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function listPlayers(req, res, next) {
  try {
    const { limit, offset } = parsePagination(req.query);
    const result = await rankingsService.listPlayerRankings({ division: req.query.division || '', limit, offset });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = { listTeams, listPlayers };
