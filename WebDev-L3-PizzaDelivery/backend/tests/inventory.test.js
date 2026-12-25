const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const User = require('../src/models/User');
const InventoryItem = require('../src/models/InventoryItem');
const PizzaVariety = require('../src/models/PizzaVariety');
const StockLog = require('../src/models/StockLog');
const { runSeed } = require('../src/seed/seed');

const app = createApp();

async function getTokens() {
  await runSeed();
  const passwordHash = await bcrypt.hash('Customer1', 12);
  await User.create({
    name: 'Test Customer',
    email: 'cust@example.com',
    passwordHash,
    role: 'user',
    isEmailVerified: true,
  });

  const custRes = await request(app).post('/api/auth/login').send({
    email: 'cust@example.com',
    password: 'Customer1',
  });
  const adminRes = await request(app).post('/api/admin/auth/login').send({
    email: 'admin@pizzaapp.test',
    password: 'ChangeMe123',
  });

  return {
    customerToken: custRes.body.token,
    adminToken: adminRes.body.token,
  };
}

describe('Inventory & Menu (Seed, FR-A-02 to FR-A-04, RBAC)', () => {
  it('runs seed idempotently', async () => {
    await runSeed();
    await runSeed();

    expect(await InventoryItem.countDocuments()).toBe(22);
    expect(await PizzaVariety.countDocuments()).toBe(6);
    expect(await User.countDocuments({ role: 'admin' })).toBe(1);
  });

  it('serves customer varieties and options without leaking quantities', async () => {
    const { customerToken } = await getTokens();

    const varRes = await request(app)
      .get('/api/varieties')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(varRes.status).toBe(200);
    expect(varRes.body.varieties).toHaveLength(6);
    const margherita = varRes.body.varieties.find((v) => v.name === 'Margherita');
    expect(margherita.pricePaise).toBe(20000);
    expect(margherita.isAvailable).toBe(true);
    expect(margherita.base.quantity).toBeUndefined();

    const optRes = await request(app)
      .get('/api/inventory/options')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(optRes.status).toBe(200);
    expect(optRes.body.options.base).toHaveLength(5);
    expect(optRes.body.options.base[0].quantity).toBeUndefined();
  });

  it('blocks customer from admin inventory endpoints with 403', async () => {
    const { customerToken } = await getTokens();
    const res = await request(app)
      .get('/api/admin/inventory')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('allows admin to filter inventory, update stock with StockLog, and update settings', async () => {
    const { adminToken } = await getTokens();

    const listRes = await request(app)
      .get('/api/admin/inventory?category=base')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.items).toHaveLength(5);
    expect(listRes.body.summary.totalItems).toBe(22);

    const item = listRes.body.items[0];
    await InventoryItem.updateOne({ _id: item._id }, { lowStockAlertedAt: new Date() });

    // Adjust negative beyond 0 -> 400
    const negRes = await request(app)
      .patch(`/api/admin/inventory/${item._id}/stock`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ mode: 'adjust', value: -500 });
    expect(negRes.status).toBe(400);

    // Set to 10 (below threshold 20)
    const setRes = await request(app)
      .patch(`/api/admin/inventory/${item._id}/stock`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ mode: 'set', value: 10, reason: 'Audit correction' });
    expect(setRes.status).toBe(200);
    expect(setRes.body.item.quantity).toBe(10);

    // Adjust +50 -> 60 (above threshold 20 -> resets lowStockAlertedAt)
    const adjRes = await request(app)
      .patch(`/api/admin/inventory/${item._id}/stock`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ mode: 'adjust', value: 50, reason: 'Restock delivery' });
    expect(adjRes.status).toBe(200);
    expect(adjRes.body.item.quantity).toBe(60);
    expect(adjRes.body.item.lowStockAlertedAt).toBeNull();

    const logs = await StockLog.find({ item: item._id });
    expect(logs.length).toBeGreaterThanOrEqual(3);

    // Update threshold and pricePaise
    const patchRes = await request(app)
      .patch(`/api/admin/inventory/${item._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ lowStockThreshold: 25, pricePaise: 12500 });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.item.lowStockThreshold).toBe(25);
    expect(patchRes.body.item.pricePaise).toBe(12500);
  });
});
