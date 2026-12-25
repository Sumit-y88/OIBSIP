const asyncHandler = require('../utils/asyncHandler');
const inventoryService = require('../services/inventoryService');

const getVarieties = asyncHandler(async (req, res) => {
  const varieties = await inventoryService.getCustomerVarieties();
  res.status(200).json({ varieties });
});

const getOptions = asyncHandler(async (req, res) => {
  const options = await inventoryService.getCustomerOptions();
  res.status(200).json({ options });
});

const getAdminInventory = asyncHandler(async (req, res) => {
  const result = await inventoryService.getAdminInventory({
    category: req.query.category,
  });
  res.status(200).json(result);
});

const updateStock = asyncHandler(async (req, res) => {
  const item = await inventoryService.updateStock({
    itemId: req.params.id,
    mode: req.body.mode,
    value: req.body.value,
    reason: req.body.reason,
    adminId: req.user.id,
  });
  res.status(200).json({ item });
});

const updateItemSettings = asyncHandler(async (req, res) => {
  const item = await inventoryService.updateItemSettings({
    itemId: req.params.id,
    updates: req.body,
  });
  res.status(200).json({ item });
});

const createItem = asyncHandler(async (req, res) => {
  const item = await inventoryService.createInventoryItem({
    data: req.body,
    adminId: req.user.id,
  });
  res.status(201).json({ item });
});

const getItemLogs = asyncHandler(async (req, res) => {
  const result = await inventoryService.getItemStockLogs(req.params.id);
  res.status(200).json(result);
});

module.exports = {
  getVarieties,
  getOptions,
  getAdminInventory,
  updateStock,
  updateItemSettings,
  createItem,
  getItemLogs,
};
