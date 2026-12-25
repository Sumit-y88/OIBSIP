const env = require('../config/env');
const InventoryItem = require('../models/InventoryItem');
const User = require('../models/User');
const emailService = require('./emailService');

async function checkLowStockAndNotify() {
  const now = new Date();
  const cooldownCutoff = new Date(now.getTime() - env.ALERT_COOLDOWN_HOURS * 60 * 60 * 1000);

  // Sweep items whose stock recovered to >= threshold and reset lowStockAlertedAt
  await InventoryItem.updateMany(
    {
      lowStockAlertedAt: { $ne: null },
      $expr: { $gte: ['$quantity', '$lowStockThreshold'] },
    },
    { $set: { lowStockAlertedAt: null } }
  );

  // Find active items below threshold outside cooldown
  const itemsToAlert = await InventoryItem.find({
    isActive: true,
    $expr: { $lt: ['$quantity', '$lowStockThreshold'] },
    $or: [{ lowStockAlertedAt: null }, { lowStockAlertedAt: { $lte: cooldownCutoff } }],
  })
    .sort({ category: 1, name: 1 })
    .lean();

  if (itemsToAlert.length === 0) {
    return { alertedCount: 0 };
  }

  let recipient = env.ADMIN_ALERT_EMAIL;
  if (!recipient) {
    const admins = await User.find({ role: 'admin' }).select('email').lean();
    recipient = admins.map((a) => a.email).join(', ');
  }

  if (!recipient) {
    console.warn('[LowStock] No admin recipient configured for low-stock alert');
    return { alertedCount: 0 };
  }

  // sendLowStockAlertEmail throws on error so we don't mark items alerted on failure
  await emailService.sendLowStockAlertEmail({ to: recipient, items: itemsToAlert });

  const itemIds = itemsToAlert.map((i) => i._id);
  await InventoryItem.updateMany(
    { _id: { $in: itemIds } },
    { $set: { lowStockAlertedAt: now } }
  );

  return { alertedCount: itemsToAlert.length };
}

module.exports = {
  checkLowStockAndNotify,
};
