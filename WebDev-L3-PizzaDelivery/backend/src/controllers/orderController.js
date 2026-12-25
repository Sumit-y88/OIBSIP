const asyncHandler = require('../utils/asyncHandler');
const orderService = require('../services/orderService');

const quote = asyncHandler(async (req, res) => {
  const result = await orderService.quoteOrder(req.body.items);
  res.status(200).json(result);
});

const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await orderService.getCustomerOrders(req.user.id);
  res.status(200).json({ orders });
});

const getMyOrderById = asyncHandler(async (req, res) => {
  const order = await orderService.getCustomerOrderById(req.user.id, req.params.id);
  res.status(200).json({ order });
});

const getAdminOrders = asyncHandler(async (req, res) => {
  const result = await orderService.getAdminOrders({
    status: req.query.status,
    search: req.query.search,
    page: req.query.page,
    limit: req.query.limit,
    includePending: req.query.includePending === 'true',
  });
  res.status(200).json(result);
});

const getAdminOrderById = asyncHandler(async (req, res) => {
  const order = await orderService.getAdminOrderById(req.params.id);
  res.status(200).json({ order });
});

const updateAdminOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.advanceOrderStatus({
    orderId: req.params.id,
    targetStatus: req.body.status,
    adminId: req.user.id,
  });
  res.status(200).json({ order });
});

module.exports = {
  quote,
  getMyOrders,
  getMyOrderById,
  getAdminOrders,
  getAdminOrderById,
  updateAdminOrderStatus,
};
