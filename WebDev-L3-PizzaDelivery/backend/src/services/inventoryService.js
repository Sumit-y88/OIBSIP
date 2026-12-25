const InventoryItem = require('../models/InventoryItem');
const PizzaVariety = require('../models/PizzaVariety');
const StockLog = require('../models/StockLog');
const ApiError = require('../utils/ApiError');

function formatCustomerOption(item) {
  return {
    id: item._id.toString(),
    category: item.category,
    name: item.name,
    description: item.description,
    pricePaise: item.pricePaise,
    isAvailable: item.isActive && item.quantity >= 1,
  };
}

async function getCustomerVarieties() {
  const varieties = await PizzaVariety.find({ isActive: true })
    .populate('base sauce cheese vegetables')
    .sort({ name: 1 })
    .lean();

  return varieties.map((v) => {
    const ingredients = [v.base, v.sauce, v.cheese, ...(v.vegetables || [])].filter(Boolean);
    const isAvailable =
      ingredients.length >= 3 && ingredients.every((ing) => ing.isActive && ing.quantity >= 1);
    const pricePaise = ingredients.reduce((sum, ing) => sum + ing.pricePaise, 0);

    return {
      id: v._id.toString(),
      name: v.name,
      description: v.description,
      imageUrl: v.imageUrl,
      pricePaise,
      isAvailable,
      base: v.base ? formatCustomerOption(v.base) : null,
      sauce: v.sauce ? formatCustomerOption(v.sauce) : null,
      cheese: v.cheese ? formatCustomerOption(v.cheese) : null,
      vegetables: (v.vegetables || []).map(formatCustomerOption),
    };
  });
}

async function getCustomerOptions() {
  const items = await InventoryItem.find({ isActive: true }).sort({ category: 1, name: 1 }).lean();

  const grouped = {
    base: [],
    sauce: [],
    cheese: [],
    vegetable: [],
  };

  for (const item of items) {
    if (grouped[item.category]) {
      grouped[item.category].push(formatCustomerOption(item));
    }
  }

  return grouped;
}

async function getAdminInventory({ category } = {}) {
  const filter = {};
  if (category) {
    filter.category = category;
  }

  const [items, allItems] = await Promise.all([
    InventoryItem.find(filter).sort({ category: 1, name: 1 }).lean(),
    InventoryItem.find({}).select('quantity lowStockThreshold').lean(),
  ]);

  let lowStockCount = 0;
  let outOfStockCount = 0;
  for (const it of allItems) {
    if (it.quantity === 0) {
      outOfStockCount += 1;
    } else if (it.quantity < it.lowStockThreshold) {
      lowStockCount += 1;
    }
  }

  return {
    items,
    summary: {
      totalItems: allItems.length,
      lowStockCount,
      outOfStockCount,
    },
  };
}

async function updateStock({ itemId, mode, value, reason = '', adminId }) {
  const item = await InventoryItem.findById(itemId);
  if (!item) {
    throw new ApiError(404, 'NOT_FOUND', 'Inventory item not found');
  }

  const oldQuantity = item.quantity;
  const newQuantity = mode === 'set' ? value : oldQuantity + value;

  if (newQuantity < 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Stock quantity cannot be negative');
  }

  const delta = newQuantity - oldQuantity;
  item.quantity = newQuantity;
  if (newQuantity >= item.lowStockThreshold) {
    item.lowStockAlertedAt = null;
  }

  await item.save();

  await StockLog.create({
    item: item._id,
    delta,
    quantityAfter: newQuantity,
    source: 'manual',
    by: adminId,
    reason: reason || (mode === 'set' ? 'Manual stock set' : 'Manual stock adjustment'),
  });

  return item;
}

async function updateItemSettings({ itemId, updates }) {
  const item = await InventoryItem.findById(itemId);
  if (!item) {
    throw new ApiError(404, 'NOT_FOUND', 'Inventory item not found');
  }

  if (updates.lowStockThreshold !== undefined) {
    item.lowStockThreshold = updates.lowStockThreshold;
  }
  if (updates.pricePaise !== undefined) {
    item.pricePaise = updates.pricePaise;
  }
  if (updates.isActive !== undefined) {
    item.isActive = updates.isActive;
  }
  if (updates.description !== undefined) {
    item.description = updates.description;
  }
  if (updates.name !== undefined) {
    item.name = updates.name;
  }

  if (item.quantity >= item.lowStockThreshold) {
    item.lowStockAlertedAt = null;
  }

  await item.save();
  return item;
}

async function createInventoryItem({ data, adminId }) {
  const existing = await InventoryItem.findOne({ category: data.category, name: data.name });
  if (existing) {
    throw new ApiError(409, 'CONFLICT', 'An item with this category and name already exists');
  }

  const item = await InventoryItem.create(data);

  if (item.quantity > 0) {
    await StockLog.create({
      item: item._id,
      delta: item.quantity,
      quantityAfter: item.quantity,
      source: 'manual',
      by: adminId,
      reason: 'Initial item creation',
    });
  }

  return item;
}

async function getItemStockLogs(itemId) {
  const item = await InventoryItem.findById(itemId).lean();
  if (!item) {
    throw new ApiError(404, 'NOT_FOUND', 'Inventory item not found');
  }

  const logs = await StockLog.find({ item: itemId })
    .populate('by', 'name email')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return { item, logs };
}

module.exports = {
  getCustomerVarieties,
  getCustomerOptions,
  getAdminInventory,
  updateStock,
  updateItemSettings,
  createInventoryItem,
  getItemStockLogs,
};
