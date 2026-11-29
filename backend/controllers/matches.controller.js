'use strict';

const matchesService = require('../services/matches.service');
const { parsePagination } = require('../utils/http-error');

async function list(req, res, next) {
  try {
    const { limit, offset } = parsePagination(req.query);
    const result = await matchesService.listMatches({
      view: req.query.view || '',
      division: req.query.division || '',
      season: req.query.season || '',
      limit,
      offset
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function getById(req, res, next) {
  try {
    const match = await matchesService.getMatchById(req.params.id);
    return res.json({ match });
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const match = await matchesService.createMatch(req.body);
    return res.status(201).json({ match });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const match = await matchesService.updateMatch(req.params.id, req.body);
    return res.json({ match });
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    await matchesService.deleteMatch(req.params.id);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, getById, create, update, remove };
