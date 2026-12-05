const asyncHandler = require('../utils/asyncHandler');
const paymentService = require('../services/paymentService');

const checkout = asyncHandler(async (req, res) => {
  const result = await paymentService.createCheckoutOrder({
    userId: req.user.id,
    items: req.body.items,
    deliveryAddress: req.body.deliveryAddress,
  });
  res.status(201).json(result);
});

const verify = asyncHandler(async (req, res) => {
  const result = await paymentService.verifyPayment({
    userId: req.user.id,
    ...req.body,
  });
  res.status(200).json(result);
});

const webhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const result = await paymentService.handleWebhook({
    rawBody: req.body,
    signature,
  });
  res.status(200).json(result);
});

module.exports = {
  checkout,
  verify,
  webhook,
};
