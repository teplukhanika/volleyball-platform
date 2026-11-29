'use strict';

const tournamentsService = require('../services/tournaments.service');
const { parsePagination } = require('../utils/http-error');

async function seasons(req, res, next) {
  try {
    const items = await tournamentsService.listSeasons({ division: req.query.division || '' });
    return res.json({ items });
  } catch (err) { return next(err); }
}

async function list(req, res, next) {
  try {
    const { limit, offset } = parsePagination(req.query);
    const result = await tournamentsService.listTournaments({
      status: req.query.status || '',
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

async function getBySlug(req, res, next) {
  try {
    const tournament = await tournamentsService.getTournamentBySlug(req.params.slug);
    return res.json({ tournament });
  } catch (err) {
    return next(err);
  }
}

async function listTeamsAdmin(req, res, next) {
  try {
    const result = await tournamentsService.listTournamentTeamsAdmin(req.params.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const tournament = await tournamentsService.createTournament(req.body);
    return res.status(201).json({ tournament });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const tournament = await tournamentsService.updateTournament(req.params.id, req.body);
    return res.json({ tournament });
  } catch (err) {
    return next(err);
  }
}

async function registerTeam(req, res, next) {
  try {
    const registration = await tournamentsService.registerTeam(req.params.id, req.body);
    return res.status(201).json({ registration });
  } catch (err) {
    return next(err);
  }
}

async function unregisterTeam(req, res, next) {
  try {
    await tournamentsService.unregisterTeam(req.params.id, req.params.teamId);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  seasons,
  list,
  getBySlug,
  listTeamsAdmin,
  create,
  update,
  registerTeam,
  unregisterTeam
};
