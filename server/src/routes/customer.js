const express = require('express');
const { z } = require('zod');
const requireAuth = require('../middleware/auth');
const requireRole = require('../middleware/role');
const validate = require('../middleware/validate');
const inventoryController = require('../controllers/inventoryController');
const orderController = require('../controllers/orderController');
const paymentController = require('../controllers/paymentController');

const router = express.Router();

const customerGuard = [requireAuth, requireRole('user')];
const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID');

const varietyLineSchema = z
  .object({
    type: z.literal('variety'),
    varietyId: objectIdSchema,
    quantity: z.number().int().min(1).max(10),
  })
  .strict();

const customLineSchema = z
  .object({
    type: z.literal('custom'),
    baseId: objectIdSchema,
    sauceId: objectIdSchema,
    cheeseId: objectIdSchema,
    vegetableIds: z.array(objectIdSchema).max(6).default([]),
    quantity: z.number().int().min(1).max(10),
  })
  .strict();

const orderItemInputSchema = z.discriminatedUnion('type', [varietyLineSchema, customLineSchema]);

const quoteSchema = z
  .object({
    items: z.array(orderItemInputSchema).min(1).max(20),
  })
  .strict();

const deliveryAddressSchema = z
  .object({
    fullName: z.string().trim().min(2).max(80),
    phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Phone must be a valid 10-digit Indian mobile number'),
    line1: z.string().trim().min(3).max(200),
    line2: z.string().trim().max(200).optional().default(''),
    city: z.string().trim().min(2).max(80),
    pincode: z.string().trim().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
  })
  .strict();

const checkoutSchema = z
  .object({
    items: z.array(orderItemInputSchema).min(1).max(20),
    deliveryAddress: deliveryAddressSchema,
  })
  .strict();

const idParamSchema = z.object({ id: objectIdSchema }).strict();

router.get('/varieties', ...customerGuard, inventoryController.getVarieties);
router.get('/inventory/options', ...customerGuard, inventoryController.getOptions);

router.post('/orders/quote', ...customerGuard, validate({ body: quoteSchema }), orderController.quote);
router.post(
  '/orders/checkout',
  ...customerGuard,
  validate({ body: checkoutSchema }),
  paymentController.checkout
);
router.get('/orders/my', ...customerGuard, orderController.getMyOrders);
router.get(
  '/orders/:id',
  ...customerGuard,
  validate({ params: idParamSchema }),
  orderController.getMyOrderById
);

module.exports = router;
module.exports.orderItemInputSchema = orderItemInputSchema;
module.exports.objectIdSchema = objectIdSchema;
