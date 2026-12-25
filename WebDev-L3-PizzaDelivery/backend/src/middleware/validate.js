const { ZodError } = require('zod');
const ApiError = require('../utils/ApiError');

/**
 * Validates req.body, req.params, and req.query against Zod schemas.
 * Schemas should use .strict() to reject unknown fields.
 */
function validate({ body, params, query } = {}) {
  return (req, res, next) => {
    try {
      if (body) {
        req.body = body.parse(req.body);
      }
      if (params) {
        req.params = params.parse(req.params);
      }
      if (query) {
        req.query = query.parse(req.query);
      }
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        }));
        return next(new ApiError(400, 'VALIDATION_ERROR', 'Validation failed', details));
      }
      return next(err);
    }
  };
}

module.exports = validate;
