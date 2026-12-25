const ApiError = require('../utils/ApiError');
const env = require('../config/env');

function notFoundHandler(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    const body = {
      code: err.code,
      message: err.message,
    };
    if (err.details !== undefined) {
      body.details = err.details;
    }
    return res.status(err.statusCode).json(body);
  }

  // Mongoose duplicate key error
  if (err && err.code === 11000) {
    return res.status(409).json({
      code: 'CONFLICT',
      message: 'Resource already exists',
    });
  }

  // Mongoose cast error (invalid ObjectId)
  if (err && err.name === 'CastError') {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: `Invalid ${err.path}: ${err.value}`,
    });
  }

  // SyntaxError from malformed JSON
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Malformed JSON request body',
    });
  }

  console.error('[Error]', err);

  const response = {
    code: 'INTERNAL_ERROR',
    message: env.NODE_ENV === 'production' ? 'Internal server error' : err.message || 'Internal server error',
  };
  if (env.NODE_ENV !== 'production' && err.stack) {
    response.stack = err.stack;
  }

  return res.status(500).json(response);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
