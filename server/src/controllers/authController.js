const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(result);
});

const verifyEmail = asyncHandler(async (req, res) => {
  const result = await authService.verifyEmail(req.body);
  res.status(200).json(result);
});

const resendVerification = asyncHandler(async (req, res) => {
  const result = await authService.resendVerification(req.body);
  res.status(200).json(result);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginCustomer(req.body);
  res.status(200).json(result);
});

const adminLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginAdmin(req.body);
  res.status(200).json(result);
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body);
  res.status(200).json(result);
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  res.status(200).json(result);
});

const getMe = asyncHandler(async (req, res) => {
  const result = await authService.getProfile(req.user.id);
  res.status(200).json(result);
});

const updateMe = asyncHandler(async (req, res) => {
  const result = await authService.updateProfile(req.user.id, req.body);
  res.status(200).json(result);
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(req.user.id, req.body);
  res.status(200).json(result);
});

module.exports = {
  register,
  verifyEmail,
  resendVerification,
  login,
  adminLogin,
  forgotPassword,
  resetPassword,
  getMe,
  updateMe,
  changePassword,
};
