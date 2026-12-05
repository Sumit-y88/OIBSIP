const mongoose = require('mongoose');
const env = require('../config/env');

const CATEGORIES = ['base', 'sauce', 'cheese', 'vegetable'];

const inventoryItemSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: CATEGORIES,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    pricePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'pricePaise must be an integer',
      },
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'quantity must be an integer',
      },
    },
    unit: {
      type: String,
      default: 'units',
      trim: true,
    },
    lowStockThreshold: {
      type: Number,
      default: () => env.DEFAULT_LOW_STOCK_THRESHOLD,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'lowStockThreshold must be an integer',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lowStockAlertedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

inventoryItemSchema.index({ category: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('InventoryItem', inventoryItemSchema);
module.exports.CATEGORIES = CATEGORIES;
