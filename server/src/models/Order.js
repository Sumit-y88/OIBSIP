const mongoose = require('mongoose');

const ingredientSnapshotSchema = new mongoose.Schema(
  {
    itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
    name: { type: String, required: true },
    pricePaise: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderItemSchema = new mongoose.Schema(
  {
    itemType: { type: String, enum: ['variety', 'custom'], required: true },
    varietyId: { type: mongoose.Schema.Types.ObjectId, ref: 'PizzaVariety', default: null },
    name: { type: String, required: true },
    base: { type: ingredientSnapshotSchema, required: true },
    sauce: { type: ingredientSnapshotSchema, required: true },
    cheese: { type: ingredientSnapshotSchema, required: true },
    vegetables: { type: [ingredientSnapshotSchema], default: [] },
    quantity: { type: Number, required: true, min: 1, max: 10 },
    unitPricePaise: { type: Number, required: true, min: 0 },
    lineTotalPaise: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const ORDER_STATUSES = [
  'PAYMENT_PENDING',
  'PAYMENT_FAILED',
  'ORDER_RECEIVED',
  'IN_KITCHEN',
  'SENT_TO_DELIVERY',
  'CANCELLED',
];

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    pricing: {
      subtotalPaise: { type: Number, required: true, min: 0 },
      taxPaise: { type: Number, required: true, min: 0 },
      deliveryFeePaise: { type: Number, required: true, min: 0 },
      totalPaise: { type: Number, required: true, min: 0 },
    },
    deliveryAddress: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      line1: { type: String, required: true, trim: true },
      line2: { type: String, default: '', trim: true },
      city: { type: String, required: true, trim: true },
      pincode: { type: String, required: true, trim: true },
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'PAYMENT_PENDING',
    },
    statusHistory: [
      {
        _id: false,
        status: { type: String, enum: ORDER_STATUSES, required: true },
        at: { type: Date, default: Date.now },
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      },
    ],
    payment: {
      razorpayOrderId: { type: String, default: null },
      razorpayPaymentId: { type: String, default: null },
      status: {
        type: String,
        enum: ['created', 'paid', 'failed', 'refunded'],
        default: 'created',
      },
      paidAt: { type: Date, default: null },
    },
    stockDeducted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ 'payment.razorpayOrderId': 1 });

module.exports = mongoose.model('Order', orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
