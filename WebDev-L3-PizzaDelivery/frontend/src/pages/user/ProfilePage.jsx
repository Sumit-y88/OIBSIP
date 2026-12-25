import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, KeyRound, Receipt, ShieldCheck, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useCustomerOrders } from '../../hooks/useCustomerOrders';
import { formatPaise } from '../../utils/money';
import { formatTimeIST } from '../../utils/date';
import { STATUS_LABELS } from '../../components/orders/OrderStatusStepper';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')
    .optional()
    .or(z.literal('')),
  line1: z.string().trim().max(200).optional().default(''),
  line2: z.string().trim().max(200).optional().default(''),
  city: z.string().trim().max(80).optional().default(''),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit pincode')
    .optional()
    .or(z.literal('')),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[A-Z]/, 'Include at least 1 uppercase letter')
      .regex(/[a-z]/, 'Include at least 1 lowercase letter')
      .regex(/[0-9]/, 'Include at least 1 digit'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

const inputCls =
  'w-full border border-charcoal-900/20 bg-white px-3.5 py-2.5 text-sm text-charcoal-900 focus:border-tomato-600 focus:outline-none';

const STATUS_STYLE = {
  ORDER_RECEIVED: 'border-mustard-500 bg-mustard-300/30 text-charcoal-900',
  IN_KITCHEN: 'border-tomato-500 bg-tomato-50 text-tomato-800',
  SENT_TO_DELIVERY: 'border-basil-500 bg-basil-50 text-basil-800',
  CANCELLED: 'border-stone-300 bg-stone-200 text-stone-700',
  PAYMENT_FAILED: 'border-red-300 bg-red-50 text-red-800',
  PAYMENT_PENDING: 'border-amber-300 bg-amber-50 text-amber-800',
};

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { orders, loading: loadingOrders } = useCustomerOrders();
  const [orderFilter, setOrderFilter] = useState('all');

  const {
    register: registerName,
    handleSubmit: handleNameSubmit,
    formState: { errors: nameErrors, isSubmitting: savingName },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      phone: user?.savedAddress?.phone || user?.phone || '',
      line1: user?.savedAddress?.line1 || '',
      line2: user?.savedAddress?.line2 || '',
      city: user?.savedAddress?.city || '',
      pincode: user?.savedAddress?.pincode || '',
    },
  });

  const {
    register: registerPwd,
    handleSubmit: handlePwdSubmit,
    reset: resetPwdForm,
    formState: { errors: pwdErrors, isSubmitting: savingPwd },
  } = useForm({
    resolver: zodResolver(passwordSchema),
  });

  const onSaveName = async (values) => {
    try {
      const payload = {
        name: values.name,
        phone: values.phone || '',
      };
      if (values.line1 && values.city && values.pincode && values.phone) {
        payload.savedAddress = {
          fullName: values.name,
          phone: values.phone,
          line1: values.line1,
          line2: values.line2 || '',
          city: values.city,
          pincode: values.pincode,
        };
      }
      const data = await authApi.updateProfile(payload);
      updateUser({ ...user, ...data.user });
      toast.success('Profile & delivery details saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    }
  };

  const onChangePassword = async (values) => {
    try {
      await authApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      resetPwdForm();
      toast.success('Password updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password');
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (orderFilter === 'active') return ['ORDER_RECEIVED', 'IN_KITCHEN'].includes(o.status);
    if (orderFilter === 'past') {
      return ['SENT_TO_DELIVERY', 'CANCELLED', 'PAYMENT_FAILED'].includes(o.status);
    }
    return true;
  });

  const totalSpentPaise = orders
    .filter((o) => ['ORDER_RECEIVED', 'IN_KITCHEN', 'SENT_TO_DELIVERY'].includes(o.status))
    .reduce((sum, o) => sum + (o.pricing?.totalPaise || 0), 0);

  return (
    <div className="space-y-12">
      {/* Header Summary */}
      <section className="border-b border-charcoal-900/15 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-tomato-600">
            Account &amp; Order Ledger
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-5xl font-bold text-charcoal-900">
            {user?.name || 'Your Profile'}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-charcoal-700">
            <span>{user?.email}</span>
            <span className="inline-flex items-center gap-1 border border-basil-500 bg-basil-50 px-2.5 py-0.5 font-semibold uppercase tracking-wider text-basil-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Verified</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 border border-charcoal-900/15 bg-cream-50 px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-charcoal-700">
              Total Orders
            </p>
            <p className="font-display text-2xl font-bold text-charcoal-900 tabular-nums">
              {orders.length}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-charcoal-700">
              Total Spent
            </p>
            <p className="font-display text-2xl font-bold text-tomato-600 tabular-nums">
              {formatPaise(totalSpentPaise)}
            </p>
          </div>
        </div>
      </section>

      {/* Profile Settings Forms */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Edit Name */}
        <form
          onSubmit={handleNameSubmit(onSaveName)}
          className="border border-charcoal-900/15 bg-cream-50 p-6 sm:p-8 space-y-5"
          noValidate
        >
          <div className="flex items-center gap-2.5 border-b border-charcoal-900/10 pb-3">
            <User className="h-4 w-4 text-tomato-600" />
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              Personal Details
            </h2>
          </div>

          <div>
            <label
              htmlFor="profile-name"
              className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5"
            >
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              {...registerName('name')}
              className={inputCls}
            />
            {nameErrors.name && (
              <p className="mt-1 text-xs text-tomato-600">{nameErrors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-phone"
                className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5"
              >
                Phone (10 digits)
              </label>
              <input
                id="profile-phone"
                type="tel"
                {...registerName('phone')}
                className={inputCls}
              />
              {nameErrors.phone && (
                <p className="mt-1 text-xs text-tomato-600">{nameErrors.phone.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-pincode"
                className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5"
              >
                Pincode
              </label>
              <input
                id="profile-pincode"
                type="text"
                {...registerName('pincode')}
                className={inputCls}
              />
              {nameErrors.pincode && (
                <p className="mt-1 text-xs text-tomato-600">{nameErrors.pincode.message}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-line1"
              className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5"
            >
              Delivery Address Line 1
            </label>
            <input
              id="profile-line1"
              type="text"
              {...registerName('line1')}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-line2"
                className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5"
              >
                Address Line 2 (Optional)
              </label>
              <input
                id="profile-line2"
                type="text"
                {...registerName('line2')}
                className={inputCls}
              />
            </div>

            <div>
              <label
                htmlFor="profile-city"
                className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5"
              >
                City
              </label>
              <input
                id="profile-city"
                type="text"
                {...registerName('city')}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full border border-charcoal-900/10 bg-cream-200/50 px-3.5 py-2.5 text-sm text-charcoal-700 cursor-not-allowed"
            />
          </div>

          <button
            type="submit"
            disabled={savingName}
            className="bg-charcoal-950 px-6 py-3 text-xs font-semibold uppercase tracking-widest text-cream-100 hover:bg-tomato-600 transition-colors disabled:opacity-60"
          >
            {savingName ? 'Saving...' : 'Save Details'}
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handlePwdSubmit(onChangePassword)}
          className="border border-charcoal-900/15 bg-cream-50 p-6 sm:p-8 space-y-5"
          noValidate
        >
          <div className="flex items-center gap-2.5 border-b border-charcoal-900/10 pb-3">
            <KeyRound className="h-4 w-4 text-tomato-600" />
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              Change Password
            </h2>
          </div>

          <div>
            <label
              htmlFor="currentPassword"
              className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5"
            >
              Current Password
            </label>
            <input
              id="currentPassword"
              type="password"
              {...registerPwd('currentPassword')}
              className={inputCls}
            />
            {pwdErrors.currentPassword && (
              <p className="mt-1 text-xs text-tomato-600">
                {pwdErrors.currentPassword.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="newPassword"
                className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5"
              >
                New Password
              </label>
              <input
                id="newPassword"
                type="password"
                {...registerPwd('newPassword')}
                className={inputCls}
              />
              {pwdErrors.newPassword && (
                <p className="mt-1 text-xs text-tomato-600">{pwdErrors.newPassword.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5"
              >
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                {...registerPwd('confirmPassword')}
                className={inputCls}
              />
              {pwdErrors.confirmPassword && (
                <p className="mt-1 text-xs text-tomato-600">
                  {pwdErrors.confirmPassword.message}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPwd}
            className="bg-tomato-600 px-6 py-3 text-xs font-semibold uppercase tracking-widest text-cream-100 hover:bg-tomato-700 transition-colors disabled:opacity-60"
          >
            {savingPwd ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </section>

      {/* Complete Order History */}
      <section aria-labelledby="order-history-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-charcoal-900/15 pb-4">
          <div className="flex items-center gap-2.5">
            <Receipt className="h-4 w-4 text-tomato-600" />
            <h2
              id="order-history-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-charcoal-900"
            >
              Order History
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {[
              { key: 'all', label: 'All' },
              { key: 'active', label: 'Active' },
              { key: 'past', label: 'Completed / Past' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setOrderFilter(tab.key)}
                className={`px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  orderFilter === tab.key
                    ? 'bg-charcoal-950 text-cream-100'
                    : 'border border-charcoal-900/15 bg-cream-50 text-charcoal-800 hover:border-charcoal-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loadingOrders ? (
          <div className="h-40 bg-cream-200/70 animate-pulse" />
        ) : filteredOrders.length === 0 ? (
          <div className="border border-charcoal-900/15 bg-cream-50 p-10 text-center space-y-3">
            <p className="text-sm text-charcoal-700">No orders found in this view.</p>
            <Link
              to="/dashboard"
              className="inline-block bg-tomato-600 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-cream-100"
            >
              Order a Pizza
            </Link>
          </div>
        ) : (
          <div className="border border-charcoal-900/15 bg-cream-50 divide-y divide-charcoal-900/10">
            {filteredOrders.map((order) => (
              <Link
                key={order._id}
                to={`/orders/${order._id}`}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-cream-200/35 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-display text-xl font-bold text-charcoal-900">
                      {order.orderNumber}
                    </span>
                    <span
                      className={`border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                        STATUS_STYLE[order.status] || 'border-charcoal-900/20 bg-cream-100'
                      }`}
                    >
                      {STATUS_LABELS[order.status] || order.status}
                    </span>
                  </div>
                  <p className="text-xs text-charcoal-700">
                    {order.items.map((i) => `${i.quantity}x ${i.name}`).join(' · ')}
                  </p>
                  <p className="text-[11px] text-charcoal-700/70 tabular-nums">
                    Placed {formatTimeIST(order.createdAt)}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <span className="font-display text-xl font-bold text-charcoal-900 tabular-nums">
                    {formatPaise(order.pricing?.totalPaise || 0)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-tomato-600">
                    <span>Details</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
