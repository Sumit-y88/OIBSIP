import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi, customerApi } from '../../api/endpoints';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatPaise } from '../../utils/money';

const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  line1: z.string().trim().min(3, 'Address line 1 is required').max(200),
  line2: z.string().trim().max(200).optional().default(''),
  city: z.string().trim().min(2, 'City is required').max(80),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
});

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const inputCls =
  'w-full border border-charcoal-900/20 bg-white px-3.5 py-2.5 text-sm text-charcoal-900 focus:border-tomato-600 focus:outline-none';

export default function CheckoutPage() {
  const { items, toOrderPayload, clearCart } = useCart();
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [loadingQuote, setLoadingQuote] = useState(true);
  const [pendingPayment, setPendingPayment] = useState(null);
  const [paymentFailed, setPaymentFailed] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      fullName: user?.savedAddress?.fullName || user?.name || '',
      phone: user?.savedAddress?.phone || user?.phone || '',
      line1: user?.savedAddress?.line1 || '',
      line2: user?.savedAddress?.line2 || '',
      city: user?.savedAddress?.city || '',
      pincode: user?.savedAddress?.pincode || '',
    },
  });

  useEffect(() => {
    authApi
      .me()
      .then((data) => {
        if (!data?.user) return;
        updateUser({ ...user, ...data.user });
        const addr = data.user.savedAddress;
        if (addr) {
          reset({
            fullName: addr.fullName || data.user.name || '',
            phone: addr.phone || data.user.phone || '',
            line1: addr.line1 || '',
            line2: addr.line2 || '',
            city: addr.city || '',
            pincode: addr.pincode || '',
          });
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (items.length === 0) {
      setLoadingQuote(false);
      return;
    }
    setLoadingQuote(true);
    setQuoteError('');
    customerApi
      .quoteOrder(toOrderPayload())
      .then((data) => setQuote(data))
      .catch((err) => {
        const msg = err.response?.data?.message || 'Failed to calculate quote';
        setQuoteError(msg);
        toast.error(msg);
      })
      .finally(() => setLoadingQuote(false));
  }, [items, toOrderPayload]);

  const openRazorpayModal = async (checkoutData) => {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      toast.error('Could not load Razorpay Checkout');
      return;
    }

    setPaymentFailed(false);
    const rzp = new window.Razorpay({
      key: checkoutData.keyId,
      amount: checkoutData.amount,
      currency: checkoutData.currency,
      order_id: checkoutData.razorpayOrderId,
      name: 'SliceRush Kitchen',
      description: `Order ${checkoutData.orderNumber}`,
      prefill: {
        name: user?.name || '',
        email: user?.email || '',
      },
      handler: async (response) => {
        try {
          const verified = await customerApi.verifyPayment({
            orderId: checkoutData.orderId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          if (verified.refunded) {
            toast.error('An item went out of stock during payment; a full refund has been issued.');
          } else {
            toast.success('Payment verified! Order received.');
          }
          clearCart();
          navigate(`/order-confirmation/${checkoutData.orderId}`);
        } catch (err) {
          toast.error(err.response?.data?.message || 'Payment verification failed');
        }
      },
    });

    rzp.on('payment.failed', () => {
      setPaymentFailed(true);
      toast.error('Payment failed. You can retry with the same order.');
    });

    rzp.open();
  };

  const onSubmit = async (address) => {
    try {
      const checkoutData = await customerApi.checkout({
        items: toOrderPayload(),
        deliveryAddress: address,
      });
      updateUser({
        ...user,
        phone: address.phone,
        savedAddress: address,
      });
      setPendingPayment(checkoutData);
      await openRazorpayModal(checkoutData);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Checkout failed');
    }
  };

  if (items.length === 0) {
    return (
      <div className="border border-charcoal-900/15 bg-cream-50 p-10 text-center space-y-4 max-w-xl mx-auto">
        <h1 className="font-display text-3xl font-bold text-charcoal-900">Your cart is empty</h1>
        <Link
          to="/dashboard"
          className="inline-block bg-tomato-600 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-cream-100"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-charcoal-900/15 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-tomato-600">
          Final Step
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-charcoal-900">
          Checkout &amp; Delivery
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {quoteError && (
            <div className="border border-tomato-600 bg-tomato-50 p-5 text-sm text-tomato-900 space-y-3">
              <p className="font-bold">Could not verify your cart items ({quoteError})</p>
              <p className="text-xs text-tomato-800">
                Your cart may contain an item from an earlier session or database. Clear your cart and re-add your pizza from the menu.
              </p>
              <button
                type="button"
                onClick={() => {
                  clearCart();
                  navigate('/dashboard');
                }}
                className="bg-tomato-600 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream-100 hover:bg-tomato-700"
              >
                Clear Cart &amp; Browse Menu
              </button>
            </div>
          )}

          {quote && !quote.isAvailable && (
            <div className="border border-tomato-600 bg-tomato-50 p-5 text-sm text-tomato-900">
              <p className="font-bold">Some ingredients in your cart are currently unavailable:</p>
              <ul className="mt-2 list-disc list-inside">
                {quote.unavailableItems.map((u) => (
                  <li key={u.itemId}>
                    {u.name} (needed {u.needed}, available {u.available})
                  </li>
                ))}
              </ul>
              <Link to="/cart" className="mt-3 inline-block font-semibold underline">
                Update Cart
              </Link>
            </div>
          )}

          <form
            id="checkout-form"
            onSubmit={handleSubmit(onSubmit)}
            className="border border-charcoal-900/15 bg-cream-50 p-6 sm:p-8 space-y-5"
            noValidate
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal-900/10 pb-3">
              <h2 className="font-display text-2xl font-bold text-charcoal-900">
                Delivery Address
              </h2>
              {user?.savedAddress?.line1 && (
                <span className="text-[11px] font-semibold uppercase tracking-wider text-basil-700">
                  ✓ Pre-filled from saved profile
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                  Full Name
                </label>
                <input id="fullName" type="text" {...register('fullName')} className={inputCls} />
                {errors.fullName && <p className="mt-1 text-xs text-tomato-600">{errors.fullName.message}</p>}
              </div>

              <div>
                <label htmlFor="phone" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                  Phone (10 digits)
                </label>
                <input id="phone" type="tel" {...register('phone')} className={inputCls} />
                {errors.phone && <p className="mt-1 text-xs text-tomato-600">{errors.phone.message}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="line1" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                Address Line 1
              </label>
              <input id="line1" type="text" {...register('line1')} className={inputCls} />
              {errors.line1 && <p className="mt-1 text-xs text-tomato-600">{errors.line1.message}</p>}
            </div>

            <div>
              <label htmlFor="line2" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                Address Line 2 (Optional)
              </label>
              <input id="line2" type="text" {...register('line2')} className={inputCls} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="city" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                  City
                </label>
                <input id="city" type="text" {...register('city')} className={inputCls} />
                {errors.city && <p className="mt-1 text-xs text-tomato-600">{errors.city.message}</p>}
              </div>

              <div>
                <label htmlFor="pincode" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                  Pincode
                </label>
                <input id="pincode" type="text" {...register('pincode')} className={inputCls} />
                {errors.pincode && <p className="mt-1 text-xs text-tomato-600">{errors.pincode.message}</p>}
              </div>
            </div>
          </form>
        </div>

        {/* Payment Summary */}
        <aside className="lg:col-span-5 bg-charcoal-950 text-cream-100 p-6 sm:p-8 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-cream-200/15 pb-3">
            <h2 className="font-display text-2xl font-bold">Order Ticket</h2>
            <ShieldCheck className="h-5 w-5 text-basil-500" />
          </div>

          {loadingQuote ? (
            <div className="h-28 bg-charcoal-800 animate-pulse" />
          ) : quote ? (
            <>
              <ul className="divide-y divide-cream-200/10 text-sm">
                {quote.items.map((item, idx) => (
                  <li key={idx} className="py-2.5 flex justify-between gap-2">
                    <span className="text-cream-200">
                      {item.quantity}x {item.name}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatPaise(item.lineTotalPaise)}
                    </span>
                  </li>
                ))}
              </ul>

              <dl className="border-t border-cream-200/15 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-cream-200/75">
                  <dt>Subtotal</dt>
                  <dd className="tabular-nums">{formatPaise(quote.pricing.subtotalPaise)}</dd>
                </div>
                <div className="flex justify-between text-cream-200/75">
                  <dt>GST (5%)</dt>
                  <dd className="tabular-nums">{formatPaise(quote.pricing.taxPaise)}</dd>
                </div>
                <div className="flex justify-between text-cream-200/75">
                  <dt>Delivery Fee</dt>
                  <dd className="tabular-nums">{formatPaise(quote.pricing.deliveryFeePaise)}</dd>
                </div>
                <div className="flex justify-between items-baseline border-t border-cream-200/15 pt-3">
                  <dt className="text-xs uppercase tracking-widest text-mustard-400">Total</dt>
                  <dd className="font-display text-3xl font-bold text-cream-100 tabular-nums">
                    {formatPaise(quote.pricing.totalPaise)}
                  </dd>
                </div>
              </dl>
            </>
          ) : null}

          {paymentFailed && pendingPayment && (
            <div className="border border-tomato-500 bg-tomato-900/40 p-3.5 text-xs text-cream-100 space-y-2">
              <p>Payment was not completed for order {pendingPayment.orderNumber}.</p>
              <button
                type="button"
                onClick={() => openRazorpayModal(pendingPayment)}
                className="font-bold text-mustard-400 underline"
              >
                Retry Payment
              </button>
            </div>
          )}

          <button
            type="submit"
            form="checkout-form"
            disabled={isSubmitting || loadingQuote || (quote && !quote.isAvailable)}
            className="w-full inline-flex items-center justify-center gap-2 bg-tomato-600 py-4 text-xs font-semibold uppercase tracking-widest text-cream-100 hover:bg-tomato-500 transition-colors disabled:bg-charcoal-800 disabled:text-cream-200/40"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{isSubmitting ? 'Preparing Payment...' : 'Pay with Razorpay'}</span>
          </button>
        </aside>
      </div>
    </div>
  );
}
