const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const InventoryItem = require('../models/InventoryItem');
const PizzaVariety = require('../models/PizzaVariety');
const StockLog = require('../models/StockLog');
const { INVENTORY_SEED, VARIETY_SEED } = require('./seedData');

async function runSeed() {
  // 1. Seed admin user
  const adminEmail = env.ADMIN_SEED_EMAIL.toLowerCase().trim();
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(env.ADMIN_SEED_PASSWORD, 12);
    await User.create({
      name: 'Pizza Admin',
      email: adminEmail,
      passwordHash,
      role: 'admin',
      isEmailVerified: true,
    });
    console.log(`[Seed] Created admin user: ${adminEmail}`);
  } else {
    console.log(`[Seed] Admin user already exists: ${adminEmail}`);
  }

  // 2. Seed inventory items idempotently
  const itemByKey = new Map();
  let insertedItems = 0;

  for (const entry of INVENTORY_SEED) {
    let item = await InventoryItem.findOne({ category: entry.category, name: entry.name });
    if (!item) {
      item = await InventoryItem.create({
        ...entry,
        unit: 'units',
        isActive: true,
      });
      await StockLog.create({
        item: item._id,
        delta: entry.quantity,
        quantityAfter: entry.quantity,
        source: 'seed',
        reason: 'Initial seed',
      });
      insertedItems += 1;
    }
    itemByKey.set(`${entry.category}:${entry.name}`, item);
  }
  console.log(`[Seed] Inventory items ready (${insertedItems} newly created, ${INVENTORY_SEED.length} total)`);

  // 3. Seed pizza varieties idempotently
  let insertedVarieties = 0;
  for (const v of VARIETY_SEED) {
    const existingVariety = await PizzaVariety.findOne({ name: v.name });
    if (!existingVariety) {
      const base = itemByKey.get(`base:${v.base}`);
      const sauce = itemByKey.get(`sauce:${v.sauce}`);
      const cheese = itemByKey.get(`cheese:${v.cheese}`);
      const vegetables = v.vegetables.map((vegName) => itemByKey.get(`vegetable:${vegName}`)._id);

      await PizzaVariety.create({
        name: v.name,
        description: v.description,
        imageUrl: '',
        base: base._id,
        sauce: sauce._id,
        cheese: cheese._id,
        vegetables,
        isActive: true,
      });
      insertedVarieties += 1;
    }
  }
  console.log(`[Seed] Pizza varieties ready (${insertedVarieties} newly created, ${VARIETY_SEED.length} total)`);
}

if (require.main === module) {
  connectDB()
    .then(() => runSeed())
    .then(() => disconnectDB())
    .then(() => {
      console.log('[Seed] Done');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = { runSeed };
