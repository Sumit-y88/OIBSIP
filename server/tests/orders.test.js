const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const User = require('../src/models/User');
const Order = require('../src/models/Order');
const { runSeed } = require('../src/seed/seed');

const app = createApp();

async function setupUsers() {
  await runSeed();
  const passwordHash = await bcrypt.hash('Password1', 12);
  const c1 = await User.create({
    name: 'Customer One',
    email: 'c1@example.com',
    passwordHash,
    role: 'user',
    isEmailVerified: true,
  });
  const c2 = await User.create({
    name: 'Customer Two',
    email: 'c2@example.com',
    passwordHash,
    role: 'user',
    isEmailVerified: true,
  });

  const [l1, l2, la] = await Promise.all([
    request(app).post('/api/auth/login').send({ email: 'c1@example.com', password: 'Password1' }),
    request(app).post('/api/auth/login').send({ email: 'c2@example.com', password: 'Password1' }),
    request(app)
      .post('/api/admin/auth/login')
      .send({ email: 'admin@pizzaapp.test', password: 'ChangeMe123' }),
  ]);

  return {
    c1,
    c2,
    token1: l1.body.token,
    token2: l2.body.token,
    adminToken: la.body.token,
  };
}

function makeOrderDoc(userId, orderNumber, status = 'ORDER_RECEIVED') {
  const itemRef = { itemId: userId, name: 'Mock', pricePaise: 1000 };
  return {
    orderNumber,
    user: userId,
    items: [
      {
        itemType: 'custom',
        name: 'Custom Pizza',
        base: itemRef,
        sauce: itemRef,
        cheese: itemRef,
        vegetables: [],
        quantity: 1,
        unitPricePaise: 3000,
        lineTotalPaise: 3000,
      },
    ],
    pricing: {
      subtotalPaise: 3000,
      taxPaise: 150,
      deliveryFeePaise: 3000,
      totalPaise: 6150,
    },
    deliveryAddress: {
      fullName: 'Test',
      phone: '9876543210',
      line1: '123 Street',
      city: 'Bengaluru',
      pincode: '560001',
    },
    status,
    statusHistory: [{ status, at: new Date(), by: userId }],
    payment: { status: status === 'PAYMENT_PENDING' ? 'created' : 'paid' },
  };
}

describe('Orders & Status Machine (FR-U-10, FR-A-07, Sec 17.1)', () => {
  it('enforces customer ownership on /api/orders/:id', async () => {
    const { c1, token1, token2 } = await setupUsers();
    const order = await Order.create(makeOrderDoc(c1._id, 'PZ-20261205-0001'));

    const ownRes = await request(app)
      .get(`/api/orders/${order._id}`)
      .set('Authorization', `Bearer ${token1}`);
    expect(ownRes.status).toBe(200);
    expect(ownRes.body.order.orderNumber).toBe('PZ-20261205-0001');

    const otherRes = await request(app)
      .get(`/api/orders/${order._id}`)
      .set('Authorization', `Bearer ${token2}`);
    expect(otherRes.status).toBe(403);
  });

  it('filters pending orders by default and enforces forward-only status transitions', async () => {
    const { c1, adminToken } = await setupUsers();
    const paidOrder = await Order.create(makeOrderDoc(c1._id, 'PZ-20261205-0010', 'ORDER_RECEIVED'));
    await Order.create(makeOrderDoc(c1._id, 'PZ-20261205-0011', 'PAYMENT_PENDING'));

    const defaultList = await request(app)
      .get('/api/admin/orders')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(defaultList.status).toBe(200);
    expect(defaultList.body.orders).toHaveLength(1);
    expect(defaultList.body.orders[0].orderNumber).toBe('PZ-20261205-0010');

    const allList = await request(app)
      .get('/api/admin/orders?includePending=true')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allList.body.orders).toHaveLength(2);

    // Skipping ORDER_RECEIVED -> SENT_TO_DELIVERY fails with 409
    const skipRes = await request(app)
      .patch(`/api/admin/orders/${paidOrder._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SENT_TO_DELIVERY' });
    expect(skipRes.status).toBe(409);
    expect(skipRes.body.code).toBe('INVALID_STATUS_TRANSITION');

    // Valid: ORDER_RECEIVED -> IN_KITCHEN
    const kitchenRes = await request(app)
      .patch(`/api/admin/orders/${paidOrder._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'IN_KITCHEN' });
    expect(kitchenRes.status).toBe(200);
    expect(kitchenRes.body.order.status).toBe('IN_KITCHEN');

    // Backwards IN_KITCHEN -> ORDER_RECEIVED fails with 409
    const backRes = await request(app)
      .patch(`/api/admin/orders/${paidOrder._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ORDER_RECEIVED' });
    expect(backRes.status).toBe(409);

    // Valid: IN_KITCHEN -> SENT_TO_DELIVERY
    const delivRes = await request(app)
      .patch(`/api/admin/orders/${paidOrder._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SENT_TO_DELIVERY' });
    expect(delivRes.status).toBe(200);
    expect(delivRes.body.order.status).toBe('SENT_TO_DELIVERY');
    expect(delivRes.body.order.statusHistory).toHaveLength(3);
  });
});
