'use strict';

const playersService = require('../services/players.service');
const { parsePagination } = require('../utils/http-error');

async function list(req, res, next) {
  try {
    const { limit, offset } = parsePagination(req.query);
    const result = await playersService.listPlayers({
      search: req.query.search || '',
      division: req.query.division || '',
      limit,
      offset
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function getBySlug(req, res, next) {
  try {
    const player = await playersService.getPlayerBySlug(req.params.slug);
    return res.json({ player });
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const player = await playersService.createPlayer(req.body);
    return res.status(201).json({ player });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const player = await playersService.updatePlayer(req.params.id, req.body);
    return res.json({ player });
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, getBySlug, create, update };
