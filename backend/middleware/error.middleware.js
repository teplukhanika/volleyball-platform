'use strict';

function notFoundApi(req, res) {
  const msg = req.lang === 'en' ? 'Endpoint not found.' : 'Маршрут не знайдено.';
  res.status(404).json({ error: msg });
}

function errorHandler(err, req, res, _next) {
  const status = err.statusCode || 500;
  if (status >= 500) {
    console.error('[server error]', err);
  }

  let message;
  if (err.publicMessage && typeof err.publicMessage === 'object') {
    message = err.publicMessage[req.lang] || err.publicMessage.uk;
  } else if (status < 500 && err.message) {
    message = err.message;
  } else {
    message = req.lang === 'en'
      ? 'Internal server error.'
      : 'Внутрішня помилка сервера.';
  }

  res.status(status).json({ error: message });
}

module.exports = {
  notFoundApi,
  errorHandler
};
