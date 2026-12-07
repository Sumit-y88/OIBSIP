import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { customerApi } from '../../api/endpoints';
import { formatPaise } from '../../utils/money';
import OrderStatusStepper from '../../components/orders/OrderStatusStepper';
import PizzaLoader from '../../components/ui/PizzaLoader';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    customerApi
      .getOrderById(id)
      .then((data) => setOrder(data.order))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <PizzaLoader label="Loading your order ticket..." />;
  }

  if (!order) {
    return (
      <div className="border border-charcoal-900/15 bg-cream-50 p-10 text-center max-w-xl mx-auto">
        <p className="text-charcoal-700">Order not found.</p>
        <Link to="/dashboard" className="mt-4 inline-block text-tomato-600 font-semibold underline">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto border border-charcoal-900/15 bg-cream-50 p-7 sm:p-10 space-y-8">
      <div className="space-y-3 border-b border-charcoal-900/15 pb-6">
        <span className="inline-flex h-11 w-11 items-center justify-center bg-basil-600 text-cream-100">
          <Check className="h-5 w-5" />
        </span>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-basil-700">
          Kitchen Ticket Dispatched
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-charcoal-900">
          {order.status === 'CANCELLED' ? 'Order Cancelled & Refunded' : 'Order Confirmed!'}
        </h1>
        <p className="text-sm text-charcoal-700">
          Order Number: <strong className="text-charcoal-900">{order.orderNumber}</strong>
        </p>
      </div>

      <OrderStatusStepper status={order.status} statusHistory={order.statusHistory} />

      <div className="border-t border-charcoal-900/15 pt-5 flex items-baseline justify-between">
        <span className="text-xs font-semibold uppercase tracking-widest text-charcoal-700">
          Total Paid
        </span>
        <span className="font-display text-2xl font-bold text-charcoal-900 tabular-nums">
          {formatPaise(order.pricing.totalPaise)}
        </span>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to={`/orders/${order._id}`}
          className="inline-flex items-center gap-2 bg-charcoal-950 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-cream-100 hover:bg-tomato-600 transition-colors"
        >
          <span>Track Order Live</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link
          to="/dashboard"
          className="border border-charcoal-900/25 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-charcoal-900 hover:border-charcoal-900"
        >
          Back to Menu
        </Link>
      </div>
    </div>
  );
}
