const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const { resolveAndPriceOrder } = require('./pricingService');

const ALLOWED_TRANSITIONS = {
  ORDER_RECEIVED: 'IN_KITCHEN',
  IN_KITCHEN: 'SENT_TO_DELIVERY',
};

let socketEmitter = null;
function setSocketEmitter(emitter) {
  socketEmitter = emitter;
}

async function quoteOrder(rawItems) {
  const result = await resolveAndPriceOrder(rawItems);
  return {
    items: result.items,
    pricing: result.pricing,
    unavailableItems: result.unavailableItems,
    isAvailable: result.isAvailable,
  };
}

async function getCustomerOrders(userId) {
  return Order.find({ user: userId }).sort({ createdAt: -1 }).lean();
}

async function getCustomerOrderById(userId, orderId) {
  const order = await Order.findById(orderId).lean();
  if (!order) {
    throw new ApiError(404, 'NOT_FOUND', 'Order not found');
  }
  if (order.user.toString() !== userId) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have access to this order');
  }
  return order;
}

async function getAdminOrders({ status, search, page = 1, limit = 20, includePending = false }) {
  const filter = {};

  if (status) {
    filter.status = status;
  } else if (!includePending) {
    filter.status = { $nin: ['PAYMENT_PENDING', 'PAYMENT_FAILED'] };
  }

  if (search) {
    filter.orderNumber = { $regex: search.trim(), $options: 'i' };
  }

  const skip = (page - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

async function getAdminOrderById(orderId) {
  const order = await Order.findById(orderId).populate('user', 'name email').lean();
  if (!order) {
    throw new ApiError(404, 'NOT_FOUND', 'Order not found');
  }
  return order;
}

async function advanceOrderStatus({ orderId, targetStatus, adminId }) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'NOT_FOUND', 'Order not found');
  }

  const expectedNext = ALLOWED_TRANSITIONS[order.status];
  if (!expectedNext || expectedNext !== targetStatus) {
    throw new ApiError(
      409,
      'INVALID_STATUS_TRANSITION',
      `Cannot transition order from ${order.status} to ${targetStatus}`
    );
  }

  order.status = targetStatus;
  order.statusHistory.push({
    status: targetStatus,
    at: new Date(),
    by: adminId,
  });
  await order.save();

  if (socketEmitter) {
    socketEmitter.emitOrderStatusUpdated(order);
  }

  return order;
}

module.exports = {
  quoteOrder,
  getCustomerOrders,
  getCustomerOrderById,
  getAdminOrders,
  getAdminOrderById,
  advanceOrderStatus,
  setSocketEmitter,
};
