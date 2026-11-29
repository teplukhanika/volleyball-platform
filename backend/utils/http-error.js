'use strict';

function createHttpError(statusCode, uk, en) {
  const err = new Error(uk);
  err.statusCode = statusCode;
  err.publicMessage = { uk, en: en || uk };
  return err;
}

function parsePagination(query, defaultLimit = 50, maxLimit = 100) {
  const rawLimit = Number.parseInt(query?.limit, 10);
  const rawOffset = Number.parseInt(query?.offset, 10);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, maxLimit) : defaultLimit;
  const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? rawOffset : 0;
  return { limit, offset };
}

module.exports = {
  createHttpError,
  parsePagination
};
