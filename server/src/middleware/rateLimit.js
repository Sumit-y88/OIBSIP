const rateLimit = require('express-rate-limit');
const env = require('../config/env');

function createLimiter({ windowMs, max, keyGenerator, message }) {
  return rateLimit({
    windowMs,
    max: env.NODE_ENV === 'test' ? 1000 : max,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator,
    handler: (req, res) => {
      res.status(429).json({
        code: 'RATE_LIMITED',
        message: message || 'Too many requests, please try again later',
      });
    },
  });
}

const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login attempts, please try again after 15 minutes',
});

const resendVerificationLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  max: 3,
  keyGenerator: (req) => {
    const email = req.body && typeof req.body.email === 'string' ? req.body.email.toLowerCase().trim() : '';
    return email || req.ip;
  },
  message: 'Too many verification email requests, please try again after an hour',
});

const passwordResetLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many password reset requests, please try again later',
});

module.exports = {
  loginLimiter,
  resendVerificationLimiter,
  passwordResetLimiter,
};
