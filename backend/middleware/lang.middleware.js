'use strict';

const SUPPORTED = new Set(['uk', 'en']);

function detectLanguage(req, _res, next) {
  const queryLang = typeof req.query.lang === 'string' ? req.query.lang.toLowerCase() : '';
  if (SUPPORTED.has(queryLang)) {
    req.lang = queryLang;
    return next();
  }

  const accept = String(req.headers['accept-language'] || '').toLowerCase();
  if (accept.startsWith('en')) {
    req.lang = 'en';
  } else {
    req.lang = 'uk';
  }
  return next();
}

module.exports = { detectLanguage };
