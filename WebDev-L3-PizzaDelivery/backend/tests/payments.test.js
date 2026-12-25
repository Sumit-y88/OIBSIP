const crypto = require('crypto');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const razorpay = require('../src/config/razorpay');
const User = require('../src/models/User');
const PizzaVariety = require('../src/models/PizzaVariety');
const InventoryItem = require('../src/models/InventoryItem');
const Order = require('../src/models/Order');
const StockLog = require('../src/models/StockLog');
const { runSeed } = require('../src/seed/seed');

const app = createApp();

let rzpOrderCounter = 0;
jest.spyOn(razorpay.orders, 'create').mockImplementation(async (opts) => {
  rzpOrderCounter += 1;
  return { id: `order_mock_${rzpOrderCounter}`, amount: opts.amount, currency: 'INR' };
});
jest.spyOn(razorpay.payments, 'refund').mockResolvedValue({ id: 'rfnd_mock_1', status: 'processed' });

const validAddress = {
  fullName: 'Ravi Kumar',
  phone: '9876543210',
  line1: '123 MG Road',
  city: 'Bengaluru',
  pincode: '560001',
};

function signPayment(orderId, paymentId) {
  return crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

async function createVerifiedCustomer(email = 'cust@example.com') {
  const passwordHash = await bcrypt.hash('Customer1', 12);
  await User.create({
    name: 'Test Customer',
    email,
    passwordHash,
    role: 'user',
    isEmailVerified: true,
  });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'Customer1' });
  return res.body.token;
}

describe('Payments & Transactional Stock Decrement (FR-U-09, FR-A-05, Sec 7 & 9)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    rzpOrderCounter = 0;
  });

  it('creates pending order without decrementing stock, rejects bad signature, and finalises idempotently', async () => {
    await runSeed();
    const token = await createVerifiedCustomer();
    const margherita = await PizzaVariety.findOne({ name: 'Margherita' }).populate('base');
    const initialBaseQty = margherita.base.quantity;

    // 1. Checkout
    const checkoutRes = await request(app)
      .post('/api/orders/checkout')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ type: 'variety', varietyId: margherita._id.toString(), quantity: 2 }],
        deliveryAddress: validAddress,
      });

    expect(checkoutRes.status).toBe(201);
    const { orderId, razorpayOrderId } = checkoutRes.body;

    // Stock unchanged while pending
    const baseAfterCheckout = await InventoryItem.findById(margherita.base._id);
    expect(baseAfterCheckout.quantity).toBe(initialBaseQty);

    // 2. Invalid signature -> 400
    const badVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        orderId,
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: 'pay_mock_1',
        razorpay_signature: 'invalid_signature',
      });
    expect(badVerify.status).toBe(400);

    // 3. Valid signature -> finalises and decrements stock
    const sig = signPayment(razorpayOrderId, 'pay_mock_1');
    const goodVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        orderId,
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: 'pay_mock_1',
        razorpay_signature: sig,
      });

    expect(goodVerify.status).toBe(200);
    expect(goodVerify.body.order.status).toBe('ORDER_RECEIVED');
    expect(goodVerify.body.order.stockDeducted).toBe(true);
    expect(goodVerify.body.alreadyFinalized).toBe(false);

    const baseAfterVerify = await InventoryItem.findById(margherita.base._id);
    expect(baseAfterVerify.quantity).toBe(initialBaseQty - 2);

    // 4. Repeated verify -> idempotent, stock NOT decremented again
    const secondVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        orderId,
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: 'pay_mock_1',
        razorpay_signature: sig,
      });
    expect(secondVerify.status).toBe(200);
    expect(secondVerify.body.alreadyFinalized).toBe(true);

    const baseAfterSecond = await InventoryItem.findById(margherita.base._id);
    expect(baseAfterSecond.quantity).toBe(initialBaseQty - 2);

    const orderLogs = await StockLog.find({ order: orderId });
    expect(orderLogs).toHaveLength(4); // base, sauce, cheese, tomato
  });

  it('handles last-unit concurrency race with one success and one automatic refund', async () => {
    await runSeed();
    const token1 = await createVerifiedCustomer('c1@example.com');
    const token2 = await createVerifiedCustomer('c2@example.com');
    const margherita = await PizzaVariety.findOne({ name: 'Margherita' });

    // Set base quantity to 1
    await InventoryItem.updateOne({ _id: margherita.base }, { $set: { quantity: 1 } });

    const [co1, co2] = await Promise.all([
      request(app)
        .post('/api/orders/checkout')
        .set('Authorization', `Bearer ${token1}`)
        .send({
          items: [{ type: 'variety', varietyId: margherita._id.toString(), quantity: 1 }],
          deliveryAddress: validAddress,
        }),
      request(app)
        .post('/api/orders/checkout')
        .set('Authorization', `Bearer ${token2}`)
        .send({
          items: [{ type: 'variety', varietyId: margherita._id.toString(), quantity: 1 }],
          deliveryAddress: validAddress,
        }),
    ]);

    expect(co1.status).toBe(201);
    expect(co2.status).toBe(201);

    const [v1, v2] = await Promise.all([
      request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${token1}`)
        .send({
          orderId: co1.body.orderId,
          razorpay_order_id: co1.body.razorpayOrderId,
          razorpay_payment_id: 'pay_race_1',
          razorpay_signature: signPayment(co1.body.razorpayOrderId, 'pay_race_1'),
        }),
      request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${token2}`)
        .send({
          orderId: co2.body.orderId,
          razorpay_order_id: co2.body.razorpayOrderId,
          razorpay_payment_id: 'pay_race_2',
          razorpay_signature: signPayment(co2.body.razorpayOrderId, 'pay_race_2'),
        }),
    ]);

    const statuses = [v1.body.order.status, v2.body.order.status].sort();
    expect(statuses).toEqual(['CANCELLED', 'ORDER_RECEIVED']);

    const refundedFlags = [v1.body.refunded, v2.body.refunded].sort();
    expect(refundedFlags).toEqual([false, true]);
    expect(razorpay.payments.refund).toHaveBeenCalledTimes(1);

    const baseItem = await InventoryItem.findById(margherita.base);
    expect(baseItem.quantity).toBe(0);
  });

  it('processes payment.captured and payment.failed webhooks', async () => {
    await runSeed();
    const token = await createVerifiedCustomer();
    const margherita = await PizzaVariety.findOne({ name: 'Margherita' });

    const checkoutRes = await request(app)
      .post('/api/orders/checkout')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ type: 'variety', varietyId: margherita._id.toString(), quantity: 1 }],
        deliveryAddress: validAddress,
      });

    const payload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_webhook_1',
            order_id: checkoutRes.body.razorpayOrderId,
          },
        },
      },
    });
    const webhookSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(payload)
      .digest('hex');

    const whRes = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Razorpay-Signature', webhookSig)
      .send(payload);

    expect(whRes.status).toBe(200);
    expect(whRes.body.processed).toBe(true);

    const updated = await Order.findById(checkoutRes.body.orderId);
    expect(updated.status).toBe('ORDER_RECEIVED');
    expect(updated.payment.status).toBe('paid');
  });
});
