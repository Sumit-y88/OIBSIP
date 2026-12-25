import { api, adminApi } from './axios';

export const authApi = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  verifyEmail: (data) => api.post('/auth/verify-email', data).then((r) => r.data),
  resendVerification: (data) => api.post('/auth/resend-verification', data).then((r) => r.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data).then((r) => r.data),
  resetPassword: (data) => api.post('/auth/reset-password', data).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (data) => api.patch('/auth/me', data).then((r) => r.data),
  changePassword: (data) => api.patch('/auth/password', data).then((r) => r.data),
};

export const customerApi = {
  getVarieties: () => api.get('/varieties').then((r) => r.data),
  getOptions: () => api.get('/inventory/options').then((r) => r.data),
  quoteOrder: (items) => api.post('/orders/quote', { items }).then((r) => r.data),
  checkout: (payload) => api.post('/orders/checkout', payload).then((r) => r.data),
  verifyPayment: (payload) => api.post('/payments/verify', payload).then((r) => r.data),
  getMyOrders: () => api.get('/orders/my').then((r) => r.data),
  getOrderById: (id) => api.get(`/orders/${id}`).then((r) => r.data),
};

export const adminEndpoints = {
  login: (data) => adminApi.post('/admin/auth/login', data).then((r) => r.data),
  getInventory: (category) =>
    adminApi.get('/admin/inventory', { params: category ? { category } : {} }).then((r) => r.data),
  updateStock: (id, payload) =>
    adminApi.patch(`/admin/inventory/${id}/stock`, payload).then((r) => r.data),
  updateItem: (id, payload) =>
    adminApi.patch(`/admin/inventory/${id}`, payload).then((r) => r.data),
  createItem: (payload) => adminApi.post('/admin/inventory', payload).then((r) => r.data),
  getOrders: (params) => adminApi.get('/admin/orders', { params }).then((r) => r.data),
  getOrderById: (id) => adminApi.get(`/admin/orders/${id}`).then((r) => r.data),
  updateOrderStatus: (id, status) =>
    adminApi.patch(`/admin/orders/${id}/status`, { status }).then((r) => r.data),
};
