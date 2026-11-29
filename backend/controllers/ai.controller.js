'use strict';

const aiService = require('../services/ai.service');

async function predictMatch(req, res, next) {
  try {
    const prediction = await aiService.predictMatch(req.params.id);
    return res.json({ prediction });
  } catch (err) {
    return next(err);
  }
}

async function chat(req, res, next) {
  try {
    const result = await aiService.chatWithDatabase({
      question: req.body?.question,
      division: req.body?.division || req.query.division || 'women',
      season: req.body?.season || req.query.season || '2026/2027',
      lang: req.lang || 'uk'
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function matchInsight(req, res, next) {
  try {
    const result = await aiService.getMatchInsight(req.params.id, {
      lang: req.lang || 'uk',
      refresh: req.query.refresh === '1'
    });
    return res.json({ insight: result });
  } catch (err) {
    return next(err);
  }
}

async function playerInsight(req, res, next) {
  try {
    const result = await aiService.getPlayerInsight(req.params.slug, {
      lang: req.lang || 'uk',
      refresh: req.query.refresh === '1'
    });
    return res.json({ insight: result });
  } catch (err) {
    return next(err);
  }
}

async function parseProtocol(req, res, next) {
  try {
    const result = await aiService.parseProtocolText(req.body?.text);
    return res.json({ parsed: result });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  predictMatch,
  chat,
  matchInsight,
  playerInsight,
  parseProtocol
};
