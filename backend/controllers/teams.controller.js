'use strict';

const teamsService = require('../services/teams.service');
const { parsePagination } = require('../utils/http-error');

async function list(req, res, next) {
  try {
    const { limit, offset } = parsePagination(req.query);
    const result = await teamsService.listTeams({ division: req.query.division || '', limit, offset });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function getBySlug(req, res, next) {
  try {
    const team = await teamsService.getTeamBySlug(req.params.slug);
    return res.json({ team });
  } catch (err) {
    return next(err);
  }
}

async function listMembersAdmin(req, res, next) {
  try {
    const result = await teamsService.listTeamMembersAdmin(req.params.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const team = await teamsService.createTeam(req.body);
    return res.status(201).json({ team });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const team = await teamsService.updateTeam(req.params.id, req.body);
    return res.json({ team });
  } catch (err) {
    return next(err);
  }
}

async function addMember(req, res, next) {
  try {
    const member = await teamsService.addTeamMember(req.params.id, req.body);
    return res.status(201).json({ member });
  } catch (err) {
    return next(err);
  }
}

async function closeMember(req, res, next) {
  try {
    const member = await teamsService.closeTeamMember(req.params.id, req.params.memberId, req.body);
    return res.json({ member });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  list,
  getBySlug,
  listMembersAdmin,
  create,
  update,
  addMember,
  closeMember
};
