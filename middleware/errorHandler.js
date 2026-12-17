const { sendError } = require('../utils/response');

function errorHandler(err, _req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, 400, 'Invalid JSON request body');
  }

  if (err && err.isOperational) {
    return sendError(res, err.statusCode || 500, err.message, err.details);
  }

  console.error('[Unhandled Error]', err && err.message ? err.message : err);
  return sendError(res, 500, 'Unexpected server error');
}

module.exports = errorHandler;