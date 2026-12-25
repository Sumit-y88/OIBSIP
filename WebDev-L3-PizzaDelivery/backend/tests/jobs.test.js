const mongoose = require('mongoose');
const InventoryItem = require('../src/models/InventoryItem');
const Order = require('../src/models/Order');
const emailService = require('../src/services/emailService');
const { runLowStockJob } = require('../src/jobs/lowStockJob');
const { runCleanupJob } = require('../src/jobs/cleanupJob');
const { runSeed } = require('../src/seed/seed');

describe('Scheduled Jobs (Section 10 & 17.1)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('sends one digest per threshold breach, honours cooldown, and resets after restock', async () => {
    await runSeed();
    const alertSpy = jest.spyOn(emailService, 'sendLowStockAlertEmail').mockResolvedValue({});

    // Drop Classic Hand-Tossed to 15 (threshold 20)
    const base = await InventoryItem.findOne({ category: 'base', name: 'Classic Hand-Tossed' });
    base.quantity = 15;
    await base.save();

    // Run 1 -> sends 1 email
    const res1 = await runLowStockJob();
    expect(res1.alertedCount).toBe(1);
    expect(alertSpy).toHaveBeenCalledTimes(1);

    // Run 2 within cooldown -> sends 0 emails
    const res2 = await runLowStockJob();
    expect(res2.alertedCount).toBe(0);
    expect(alertSpy).toHaveBeenCalledTimes(1);

    // Restock above threshold (50) and run sweep
    base.quantity = 50;
    await base.save();
    await runLowStockJob();
    const refreshed = await InventoryItem.findById(base._id);
    expect(refreshed.lowStockAlertedAt).toBeNull();

    // Drop below threshold again -> sends new email
    refreshed.quantity = 10;
    await refreshed.save();
    const res3 = await runLowStockJob();
    expect(res3.alertedCount).toBe(1);
    expect(alertSpy).toHaveBeenCalledTimes(2);
  });

  it('does not mark items alerted if email sending fails', async () => {
    await runSeed();
    jest.spyOn(emailService, 'sendLowStockAlertEmail').mockRejectedValue(new Error('SMTP down'));

    const base = await InventoryItem.findOne({ category: 'base', name: 'Thin Crust' });
    base.quantity = 5;
    await base.save();

    await runLowStockJob();
    const after = await InventoryItem.findById(base._id);
    expect(after.lowStockAlertedAt).toBeNull();
  });

  it('cancels PAYMENT_PENDING orders older than 30 minutes', async () => {
    const fakeUser = new mongoose.Types.ObjectId();
    const itemRef = { itemId: fakeUser, name: 'Mock', pricePaise: 1000 };
    const baseOrder = {
      user: fakeUser,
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
      pricing: { subtotalPaise: 3000, taxPaise: 150, deliveryFeePaise: 3000, totalPaise: 6150 },
      deliveryAddress: {
        fullName: 'Test',
        phone: '9876543210',
        line1: '123 Street',
        city: 'Bengaluru',
        pincode: '560001',
      },
      status: 'PAYMENT_PENDING',
      statusHistory: [{ status: 'PAYMENT_PENDING', at: new Date(), by: fakeUser }],
      payment: { status: 'created' },
    };

    const stale = await Order.create({
      ...baseOrder,
      orderNumber: 'PZ-20261205-9001',
    });
    // Backdate createdAt to 45 minutes ago
    await Order.collection.updateOne(
      { _id: stale._id },
      { $set: { createdAt: new Date(Date.now() - 45 * 60 * 1000) } }
    );

    const fresh = await Order.create({
      ...baseOrder,
      orderNumber: 'PZ-20261205-9002',
    });

    const result = await runCleanupJob();
    expect(result.cancelledCount).toBe(1);

    const staleAfter = await Order.findById(stale._id);
    const freshAfter = await Order.findById(fresh._id);
    expect(staleAfter.status).toBe('CANCELLED');
    expect(freshAfter.status).toBe('PAYMENT_PENDING');
  });
});
