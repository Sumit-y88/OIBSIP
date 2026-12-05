const cron = require('node-cron');
const Order = require('../models/Order');

let isRunning = false;

async function runCleanupJob() {
  if (isRunning) {
    console.log('[Job:Cleanup] Skipping overlapping run');
    return null;
  }
  isRunning = true;
  const startedAt = Date.now();
  console.log('[Job:Cleanup] Starting pending-order cleanup...');
  try {
    const cutoff = new Date(Date.now() - 30 * 60 * 1000);
    const now = new Date();
    const res = await Order.updateMany(
      {
        status: 'PAYMENT_PENDING',
        createdAt: { $lte: cutoff },
      },
      {
        $set: { status: 'CANCELLED' },
        $push: { statusHistory: { status: 'CANCELLED', at: now, by: null } },
      }
    );
    console.log(
      `[Job:Cleanup] Completed in ${Date.now() - startedAt}ms. Cancelled orders: ${res.modifiedCount}`
    );
    return { cancelledCount: res.modifiedCount };
  } catch (err) {
    console.error('[Job:Cleanup] Failed:', err.message);
    return null;
  } finally {
    isRunning = false;
  }
}

function scheduleCleanupJob() {
  return cron.schedule('*/15 * * * *', runCleanupJob, {
    timezone: 'Asia/Kolkata',
  });
}

module.exports = {
  runCleanupJob,
  scheduleCleanupJob,
};
