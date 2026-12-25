const crypto = require('crypto');
const mongoose = require('mongoose');
const env = require('../config/env');
const razorpay = require('../config/razorpay');
const Order = require('../models/Order');
const InventoryItem = require('../models/InventoryItem');
const StockLog = require('../models/StockLog');
const User = require('../models/User');
const { getNextOrderNumber } = require('../models/Counter');
const { resolveAndPriceOrder } = require('./pricingService');
const emailService = require('./emailService');
const ApiError = require('../utils/ApiError');

class StockShortageError extends Error {
  constructor(itemId) {
    super(`Insufficient stock for item ${itemId}`);
    this.name = 'StockShortageError';
    this.itemId = itemId;
  }
}

// Socket emitter hook registered in Phase 6
let socketEmitter = null;
function setSocketEmitter(emitter) {
  socketEmitter = emitter;
}

// Low-stock check hook registered in Phase 7
let lowStockHook = null;
function setLowStockHook(hook) {
  lowStockHook = hook;
}

function verifyHmacSignature(payload, signature, secret) {
  if (!signature || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const sigBuf = Buffer.from(String(signature), 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

function aggregateOrderRequirements(orderItems) {
  const reqMap = new Map();
  const add = (id, qty) => {
    const key = id.toString();
    reqMap.set(key, (reqMap.get(key) || 0) + qty);
  };

  for (const item of orderItems) {
    add(item.base.itemId, item.quantity);
    add(item.sauce.itemId, item.quantity);
    add(item.cheese.itemId, item.quantity);
    for (const veg of item.vegetables || []) {
      add(veg.itemId, item.quantity);
    }
  }
  return reqMap;
}

async function createCheckoutOrder({ userId, items, deliveryAddress }) {
  const priced = await resolveAndPriceOrder(items);
  if (!priced.isAvailable) {
    throw new ApiError(409, 'OUT_OF_STOCK', 'Some ingredients are out of stock', {
      affectedItems: priced.unavailableItems,
    });
  }

  const orderNumber = await getNextOrderNumber();
  const order = await Order.create({
    orderNumber,
    user: userId,
    items: priced.items,
    pricing: priced.pricing,
    deliveryAddress,
    status: 'PAYMENT_PENDING',
    statusHistory: [{ status: 'PAYMENT_PENDING', at: new Date(), by: userId }],
    payment: { status: 'created' },
    stockDeducted: false,
  });

  const rzpOrder = await razorpay.orders.create({
    amount: priced.pricing.totalPaise,
    currency: 'INR',
    receipt: order._id.toString(),
    notes: { orderNumber },
  });

  order.payment.razorpayOrderId = rzpOrder.id;
  await order.save();

  await User.findByIdAndUpdate(userId, {
    phone: deliveryAddress.phone,
    savedAddress: {
      fullName: deliveryAddress.fullName,
      phone: deliveryAddress.phone,
      line1: deliveryAddress.line1,
      line2: deliveryAddress.line2 || '',
      city: deliveryAddress.city,
      pincode: deliveryAddress.pincode,
    },
  });

  return {
    orderId: order._id.toString(),
    orderNumber,
    razorpayOrderId: rzpOrder.id,
    amount: priced.pricing.totalPaise,
    currency: 'INR',
    keyId: env.RAZORPAY_KEY_ID,
  };
}

async function finalizePaidOrder(orderId, paymentId) {
  const session = await mongoose.startSession();
  let finalizedOrder = null;
  let alreadyFinalized = false;
  let stockShortage = false;

  try {
    await session.withTransaction(async () => {
      const now = new Date();
      const updatedOrder = await Order.findOneAndUpdate(
        { _id: orderId, status: 'PAYMENT_PENDING' },
        {
          $set: {
            status: 'ORDER_RECEIVED',
            'payment.status': 'paid',
            'payment.razorpayPaymentId': paymentId,
            'payment.paidAt': now,
            stockDeducted: true,
          },
          $push: {
            statusHistory: { status: 'ORDER_RECEIVED', at: now, by: null },
          },
        },
        { new: true, session }
      );

      if (!updatedOrder) {
        alreadyFinalized = true;
        return;
      }

      const reqMap = aggregateOrderRequirements(updatedOrder.items);
      for (const [itemId, needed] of reqMap.entries()) {
        const res = await InventoryItem.updateOne(
          { _id: itemId, quantity: { $gte: needed } },
          { $inc: { quantity: -needed } },
          { session }
        );
        if (res.matchedCount === 0) {
          throw new StockShortageError(itemId);
        }

        const updatedItem = await InventoryItem.findById(itemId).session(session);
        await StockLog.create(
          [
            {
              item: itemId,
              delta: -needed,
              quantityAfter: updatedItem.quantity,
              source: 'order',
              order: updatedOrder._id,
              reason: `Order ${updatedOrder.orderNumber}`,
            },
          ],
          { session }
        );
      }

      finalizedOrder = updatedOrder;
    });
  } catch (err) {
    if (err instanceof StockShortageError) {
      stockShortage = true;
    } else {
      throw err;
    }
  } finally {
    await session.endSession();
  }

  if (alreadyFinalized) {
    const existing = await Order.findById(orderId);
    return { order: existing, alreadyFinalized: true, refunded: false };
  }

  if (stockShortage) {
    const order = await Order.findById(orderId);
    await razorpay.payments.refund(paymentId, { amount: order.pricing.totalPaise });
    order.status = 'CANCELLED';
    order.statusHistory.push({ status: 'CANCELLED', at: new Date(), by: null });
    order.payment.status = 'refunded';
    order.payment.razorpayPaymentId = paymentId;
    await order.save();

    const customer = await User.findById(order.user).lean();
    if (customer) {
      await emailService.sendRefundNoticeEmail({
        to: customer.email,
        name: customer.name,
        order,
      });
    }

    return { order, alreadyFinalized: false, refunded: true };
  }

  // Post-commit side effects (best effort)
  const customer = await User.findById(finalizedOrder.user).lean();

  if (socketEmitter) {
    socketEmitter.emitOrderCreated(finalizedOrder, customer ? customer.name : 'Customer');
    socketEmitter.emitOrderStatusUpdated(finalizedOrder);
  }

  if (customer) {
    await emailService.sendOrderConfirmationEmail({
      to: customer.email,
      name: customer.name,
      order: finalizedOrder,
    });
  }

  if (lowStockHook) {
    lowStockHook().catch((err) => console.error('[LowStockHook] Error:', err.message));
  }

  return { order: finalizedOrder, alreadyFinalized: false, refunded: false };
}

async function verifyPayment({ userId, orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'NOT_FOUND', 'Order not found');
  }
  if (order.user.toString() !== userId) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have access to this order');
  }
  if (order.payment.razorpayOrderId !== razorpay_order_id) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Razorpay order ID mismatch');
  }

  const isValid = verifyHmacSignature(
    `${razorpay_order_id}|${razorpay_payment_id}`,
    razorpay_signature,
    env.RAZORPAY_KEY_SECRET
  );
  if (!isValid) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid payment signature');
  }

  return finalizePaidOrder(order._id, razorpay_payment_id);
}

async function handleWebhook({ rawBody, signature }) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Webhook secret is not configured');
  }

  const isValid = verifyHmacSignature(rawBody, signature, env.RAZORPAY_WEBHOOK_SECRET);
  if (!isValid) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid webhook signature');
  }

  const event = JSON.parse(rawBody.toString('utf8'));
  const paymentEntity = event?.payload?.payment?.entity;
  if (!paymentEntity || !paymentEntity.order_id) {
    return { ignored: true };
  }

  const order = await Order.findOne({ 'payment.razorpayOrderId': paymentEntity.order_id });
  if (!order) {
    return { ignored: true };
  }

  if (event.event === 'payment.captured') {
    await finalizePaidOrder(order._id, paymentEntity.id);
    return { processed: true, event: 'payment.captured' };
  }

  if (event.event === 'payment.failed') {
    if (order.status === 'PAYMENT_PENDING') {
      order.status = 'PAYMENT_FAILED';
      order.payment.status = 'failed';
      order.statusHistory.push({ status: 'PAYMENT_FAILED', at: new Date(), by: null });
      await order.save();
    }
    return { processed: true, event: 'payment.failed' };
  }

  return { ignored: true };
}

module.exports = {
  createCheckoutOrder,
  finalizePaidOrder,
  verifyPayment,
  handleWebhook,
  setSocketEmitter,
  setLowStockHook,
};
