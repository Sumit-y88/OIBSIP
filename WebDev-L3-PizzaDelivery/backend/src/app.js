const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');
const env = require('./config/env');
const { getDbStatus } = require('./config/db');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { authRouter } = require('./routes/auth');
const customerRoutes = require('./routes/customer');
const paymentRoutes = require('./routes/payments');
const adminRoutes = require('./routes/admin');

function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    })
  );

  // Webhook route (added in Phase 5) needs raw body before express.json()
  app.use((req, res, next) => {
    if (req.originalUrl === '/api/payments/webhook') {
      return next();
    }
    return express.json({ limit: '10kb' })(req, res, next);
  });

  app.use(mongoSanitize());

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('combined'));
  }

  app.get('/api/health', (req, res) => {
    const dbStatus = getDbStatus();
    const isHealthy = dbStatus === 'connected';
    res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? 'ok' : 'degraded',
      db: dbStatus,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/payments', paymentRoutes);
  app.use('/api', customerRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
