const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const User = require('../src/models/User');
const PizzaVariety = require('../src/models/PizzaVariety');
const InventoryItem = require('../src/models/InventoryItem');
const { runSeed } = require('../src/seed/seed');

const app = createApp();

async function setupCustomer() {
  await runSeed();
  const passwordHash = await bcrypt.hash('Customer1', 12);
  await User.create({
    name: 'Test Customer',
    email: 'cust@example.com',
    passwordHash,
    role: 'user',
    isEmailVerified: true,
  });
  const loginRes = await request(app).post('/api/auth/login').send({
    email: 'cust@example.com',
    password: 'Customer1',
  });
  return loginRes.body.token;
}

describe('Pricing & Quote (FR-U-06, FR-U-08, Section 17.1)', () => {
  it('computes Margherita quote accurately in integer paise', async () => {
    const token = await setupCustomer();
    const margherita = await PizzaVariety.findOne({ name: 'Margherita' });

    const res = await request(app)
      .post('/api/orders/quote')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ type: 'variety', varietyId: margherita._id.toString(), quantity: 1 }],
      });

    expect(res.status).toBe(200);
    expect(res.body.isAvailable).toBe(true);
    expect(res.body.pricing).toEqual({
      subtotalPaise: 20000,
      taxPaise: 1000,
      deliveryFeePaise: 3000,
      totalPaise: 24000,
    });
  });

  it('rejects client-supplied price fields (strict schema)', async () => {
    const token = await setupCustomer();
    const margherita = await PizzaVariety.findOne({ name: 'Margherita' });

    const res = await request(app)
      .post('/api/orders/quote')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [
          {
            type: 'variety',
            varietyId: margherita._id.toString(),
            quantity: 1,
            unitPricePaise: 100,
          },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('aggregates ingredient requirements across cart lines and flags unavailable items', async () => {
    const token = await setupCustomer();
    const margherita = await PizzaVariety.findOne({ name: 'Margherita' });
    const mozzarella = await InventoryItem.findOne({ category: 'cheese', name: 'Mozzarella' });
    const base = await InventoryItem.findOne({ category: 'base', name: 'Thin Crust' });
    const sauce = await InventoryItem.findOne({ category: 'sauce', name: 'Spicy Arrabbiata' });

    // Set Mozzarella to 3 units
    mozzarella.quantity = 3;
    await mozzarella.save();

    // 2 Margherita + 2 custom with Mozzarella = 4 Mozzarella needed (> 3 available)
    const res = await request(app)
      .post('/api/orders/quote')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [
          { type: 'variety', varietyId: margherita._id.toString(), quantity: 2 },
          {
            type: 'custom',
            baseId: base._id.toString(),
            sauceId: sauce._id.toString(),
            cheeseId: mozzarella._id.toString(),
            vegetableIds: [],
            quantity: 2,
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.isAvailable).toBe(false);
    expect(res.body.unavailableItems).toHaveLength(1);
    expect(res.body.unavailableItems[0]).toMatchObject({
      name: 'Mozzarella',
      needed: 4,
      available: 3,
    });
  });
});
