const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const requireRole = require('../middleware/role');
const { loginLimiter } = require('../middleware/rateLimit');
const authController = require('../controllers/authController');
const inventoryController = require('../controllers/inventoryController');
const orderController = require('../controllers/orderController');
const { CATEGORIES } = require('../models/InventoryItem');
const { ORDER_STATUSES } = require('../models/Order');
const { loginSchema } = require('./auth');

const router = express.Router();

router.post('/auth/login', loginLimiter, validate({ body: loginSchema }), authController.adminLogin);

// Protected admin routes below require authentication + admin role
router.use(requireAuth, requireRole('admin'));

const objectIdParam = z.object({ id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID') }).strict();

const inventoryQuerySchema = z
  .object({
    category: z.enum(CATEGORIES).optional(),
  })
  .strict();

const updateStockSchema = z
  .object({
    mode: z.enum(['set', 'adjust']),
    value: z.number().int(),
    reason: z.string().trim().max(200).optional(),
  })
  .strict();

const updateItemSchema = z
  .object({
    lowStockThreshold: z.number().int().min(0).optional(),
    pricePaise: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
    description: z.string().trim().max(300).optional(),
    name: z.string().trim().min(1).max(80).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

const createItemSchema = z
  .object({
    category: z.enum(CATEGORIES),
    name: z.string().trim().min(1).max(80),
    description: z.string().trim().max(300).optional().default(''),
    pricePaise: z.number().int().min(0),
    quantity: z.number().int().min(0),
    unit: z.string().trim().min(1).max(30).optional().default('units'),
    lowStockThreshold: z.number().int().min(0).optional(),
    isActive: z.boolean().optional().default(true),
  })
  .strict();

router.get('/inventory', validate({ query: inventoryQuerySchema }), inventoryController.getAdminInventory);
router.post('/inventory', validate({ body: createItemSchema }), inventoryController.createItem);
router.patch(
  '/inventory/:id/stock',
  validate({ params: objectIdParam, body: updateStockSchema }),
  inventoryController.updateStock
);
router.patch(
  '/inventory/:id',
  validate({ params: objectIdParam, body: updateItemSchema }),
  inventoryController.updateItemSettings
);
router.get('/inventory/:id/logs', validate({ params: objectIdParam }), inventoryController.getItemLogs);

const ordersQuerySchema = z
  .object({
    status: z.enum(ORDER_STATUSES).optional(),
    search: z.string().trim().max(50).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    includePending: z.enum(['true', 'false']).optional(),
  })
  .strict();

const updateOrderStatusSchema = z
  .object({
    status: z.enum(ORDER_STATUSES),
  })
  .strict();

router.get('/orders', validate({ query: ordersQuerySchema }), orderController.getAdminOrders);
router.get('/orders/:id', validate({ params: objectIdParam }), orderController.getAdminOrderById);
router.patch(
  '/orders/:id/status',
  validate({ params: objectIdParam, body: updateOrderStatusSchema }),
  orderController.updateAdminOrderStatus
);

module.exports = router;
