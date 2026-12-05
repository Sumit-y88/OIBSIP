const http = require('http');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const createApp = require('./app');
const { initSocketIO } = require('./sockets');
const { startJobs, stopJobs } = require('./jobs');
const paymentService = require('./services/paymentService');
const orderService = require('./services/orderService');
const { runLowStockJob } = require('./jobs/lowStockJob');

let server;
let ioInstance;

async function startServer() {
  await connectDB();
  console.log('[DB] Connected to MongoDB');

  const app = createApp();
  server = http.createServer(app);

  const { io, emitter } = initSocketIO(server);
  ioInstance = io;
  paymentService.setSocketEmitter(emitter);
  orderService.setSocketEmitter(emitter);
  paymentService.setLowStockHook(runLowStockJob);

  startJobs();

  server.listen(env.PORT, () => {
    console.log(`[Server] Running in ${env.NODE_ENV} mode on port ${env.PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`[Server] ${signal} received, shutting down gracefully...`);
    stopJobs();
    if (ioInstance) {
      ioInstance.close();
    }
    if (server) {
      server.close(async () => {
        await disconnectDB();
        console.log('[Server] Closed HTTP server, Socket.IO, and DB connection');
        process.exit(0);
      });
    } else {
      await disconnectDB();
      process.exit(0);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    console.error('[UnhandledRejection]', reason);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[Server] Failed to start:', err);
    process.exit(1);
  });
}

module.exports = { startServer };
