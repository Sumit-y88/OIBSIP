const cron = require('node-cron');
const env = require('../config/env');
const { checkLowStockAndNotify } = require('../services/lowStockService');

let isRunning = false;

async function runLowStockJob() {
  if (isRunning) {
    console.log('[Job:LowStock] Skipping overlapping run');
    return null;
  }
  isRunning = true;
  const startedAt = Date.now();
  console.log('[Job:LowStock] Starting low-stock check...');
  try {
    const result = await checkLowStockAndNotify();
    console.log(
      `[Job:LowStock] Completed in ${Date.now() - startedAt}ms. Alerted items: ${result.alertedCount}`
    );
    return result;
  } catch (err) {
    console.error('[Job:LowStock] Failed:', err.message);
    return null;
  } finally {
    isRunning = false;
  }
}

function scheduleLowStockJob() {
  return cron.schedule(env.LOW_STOCK_CRON, runLowStockJob, {
    timezone: 'Asia/Kolkata',
  });
}

module.exports = {
  runLowStockJob,
  scheduleLowStockJob,
};
