const env = require('../config/env');
const InventoryItem = require('../models/InventoryItem');
const PizzaVariety = require('../models/PizzaVariety');
const ApiError = require('../utils/ApiError');
const { computeGstPaise } = require('../utils/money');

function toSnapshot(item) {
  return {
    itemId: item._id,
    name: item.name,
    pricePaise: item.pricePaise,
  };
}

function addRequirement(reqMap, item, qty) {
  const key = item._id.toString();
  const existing = reqMap.get(key);
  if (existing) {
    existing.needed += qty;
  } else {
    reqMap.set(key, { item, needed: qty });
  }
}

async function resolveAndPriceOrder(rawItems) {
  const resolvedItems = [];
  const requirementMap = new Map();

  for (let idx = 0; idx < rawItems.length; idx += 1) {
    const line = rawItems[idx];

    if (line.type === 'variety') {
      const variety = await PizzaVariety.findOne({ _id: line.varietyId, isActive: true }).populate(
        'base sauce cheese vegetables'
      );
      if (!variety || !variety.base || !variety.sauce || !variety.cheese) {
        throw new ApiError(400, 'VALIDATION_ERROR', `Invalid or inactive pizza variety at line ${idx + 1}`);
      }

      const ingredients = [variety.base, variety.sauce, variety.cheese, ...(variety.vegetables || [])];
      const unitPricePaise = ingredients.reduce((sum, ing) => sum + ing.pricePaise, 0);
      const lineTotalPaise = unitPricePaise * line.quantity;

      for (const ing of ingredients) {
        addRequirement(requirementMap, ing, line.quantity);
      }

      resolvedItems.push({
        itemType: 'variety',
        varietyId: variety._id,
        name: variety.name,
        base: toSnapshot(variety.base),
        sauce: toSnapshot(variety.sauce),
        cheese: toSnapshot(variety.cheese),
        vegetables: (variety.vegetables || []).map(toSnapshot),
        quantity: line.quantity,
        unitPricePaise,
        lineTotalPaise,
      });
    } else {
      const uniqueVegIds = [...new Set(line.vegetableIds || [])];
      if (uniqueVegIds.length > 6) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'A custom pizza can have at most 6 vegetables');
      }

      const [base, sauce, cheese, vegetables] = await Promise.all([
        InventoryItem.findOne({ _id: line.baseId, category: 'base' }),
        InventoryItem.findOne({ _id: line.sauceId, category: 'sauce' }),
        InventoryItem.findOne({ _id: line.cheeseId, category: 'cheese' }),
        uniqueVegIds.length > 0
          ? InventoryItem.find({ _id: { $in: uniqueVegIds }, category: 'vegetable' })
          : Promise.resolve([]),
      ]);

      if (!base) {
        throw new ApiError(400, 'VALIDATION_ERROR', `Invalid base at line ${idx + 1}`);
      }
      if (!sauce) {
        throw new ApiError(400, 'VALIDATION_ERROR', `Invalid sauce at line ${idx + 1}`);
      }
      if (!cheese) {
        throw new ApiError(400, 'VALIDATION_ERROR', `Invalid cheese at line ${idx + 1}`);
      }
      if (vegetables.length !== uniqueVegIds.length) {
        throw new ApiError(400, 'VALIDATION_ERROR', `Invalid vegetable selection at line ${idx + 1}`);
      }

      const ingredients = [base, sauce, cheese, ...vegetables];
      const unitPricePaise = ingredients.reduce((sum, ing) => sum + ing.pricePaise, 0);
      const lineTotalPaise = unitPricePaise * line.quantity;

      for (const ing of ingredients) {
        addRequirement(requirementMap, ing, line.quantity);
      }

      resolvedItems.push({
        itemType: 'custom',
        varietyId: null,
        name: 'Custom Pizza',
        base: toSnapshot(base),
        sauce: toSnapshot(sauce),
        cheese: toSnapshot(cheese),
        vegetables: vegetables.map(toSnapshot),
        quantity: line.quantity,
        unitPricePaise,
        lineTotalPaise,
      });
    }
  }

  const unavailableItems = [];
  for (const { item, needed } of requirementMap.values()) {
    if (!item.isActive || item.quantity < needed) {
      unavailableItems.push({
        itemId: item._id.toString(),
        name: item.name,
        category: item.category,
        needed,
        available: item.isActive ? item.quantity : 0,
      });
    }
  }

  const subtotalPaise = resolvedItems.reduce((sum, item) => sum + item.lineTotalPaise, 0);
  const taxPaise = computeGstPaise(subtotalPaise, env.GST_RATE);
  const deliveryFeePaise = env.DELIVERY_FEE_PAISE;
  const totalPaise = subtotalPaise + taxPaise + deliveryFeePaise;

  return {
    items: resolvedItems,
    pricing: {
      subtotalPaise,
      taxPaise,
      deliveryFeePaise,
      totalPaise,
    },
    requirements: Array.from(requirementMap.values()),
    unavailableItems,
    isAvailable: unavailableItems.length === 0,
  };
}

module.exports = {
  resolveAndPriceOrder,
};
