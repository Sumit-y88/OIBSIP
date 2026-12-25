const express = require('express');
const { z } = require('zod');
const requireAuth = require('../middleware/auth');
const requireRole = require('../middleware/role');
const validate = require('../middleware/validate');
const paymentController = require('../controllers/paymentController');

const router = express.Router();

const verifySchema = z
  .object({
    orderId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid orderId'),
    razorpay_order_id: z.string().min(1),
    razorpay_payment_id: z.string().min(1),
    razorpay_signature: z.string().min(1),
  })
  .strict();

router.post(
  '/verify',
  requireAuth,
  requireRole('user'),
  validate({ body: verifySchema }),
  paymentController.verify
);

router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  paymentController.webhook
);

module.exports = router;
