import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Radio } from 'lucide-react';
import { customerApi } from '../../api/endpoints';
import { useSocket } from '../../context/SocketContext';
import { formatPaise } from '../../utils/money';
import { formatTimeIST } from '../../utils/date';
import OrderStatusStepper from '../../components/orders/OrderStatusStepper';
import PizzaLoader from '../../components/ui/PizzaLoader';

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const { socket, isConnected } = useSocket();

  const fetchOrder = useCallback(async () => {
    try {
      const data = await customerApi.getOrderById(id);
      setOrder(data.order);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    if (!socket) return undefined;
    const handler = (payload) => {
      if (payload.orderId === id) {
        fetchOrder();
      }
    };
    socket.on('order:status-updated', handler);
    return () => socket.off('order:status-updated', handler);
  }, [socket, id, fetchOrder]);

  useEffect(() => {
    if (isConnected) return undefined;
    const timer = setInterval(fetchOrder, 10000);
    return () => clearInterval(timer);
  }, [isConnected, fetchOrder]);

  if (loading) {
    return <PizzaLoader label="Connecting to live kitchen..." />;
  }

  if (!order) {
    return (
      <div className="border border-charcoal-900/15 bg-cream-50 p-10 text-center max-w-xl mx-auto">
        <p className="text-charcoal-700">Order not found.</p>
        <Link to="/dashboard" className="mt-3 inline-block text-tomato-600 font-semibold underline">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="border-b border-charcoal-900/15 pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-tomato-600">
            Live Order Telemetry
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-charcoal-900">
            {order.orderNumber}
          </h1>
          <p className="text-xs text-charcoal-700 mt-1">
            Placed {formatTimeIST(order.createdAt)}
          </p>
        </div>

        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-charcoal-900 hover:text-tomato-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      {/* Live Progress */}
      <div className="bg-charcoal-950 text-cream-100 p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">Kitchen Progress</h2>
          <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-widest text-basil-500">
            <Radio className="h-3.5 w-3.5" />
            <span>{isConnected ? 'Live Socket Connected' : 'Auto-Refreshing'}</span>
          </span>
        </div>
        <OrderStatusStepper status={order.status} statusHistory={order.statusHistory} dark />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-charcoal-900/15 bg-cream-50 p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-charcoal-900 border-b border-charcoal-900/10 pb-2">
            Items
          </h2>
          <ul className="divide-y divide-charcoal-900/10 text-sm">
            {order.items.map((item, idx) => (
              <li key={idx} className="py-3 flex justify-between gap-3">
                <div>
                  <p className="font-semibold text-charcoal-900">
                    {item.quantity}x {item.name}
                  </p>
                  <p className="text-xs text-charcoal-700 mt-0.5">
                    {[
                      item.base?.name,
                      item.sauce?.name,
                      item.cheese?.name,
                      ...(item.vegetables || []).map((v) => v.name),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <span className="font-semibold tabular-nums shrink-0">
                  {formatPaise(item.lineTotalPaise)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border border-charcoal-900/15 bg-cream-50 p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-charcoal-900 border-b border-charcoal-900/10 pb-2">
            Delivery &amp; Payment
          </h2>
          <div className="text-sm text-charcoal-800 space-y-0.5">
            <p className="font-semibold text-charcoal-900">{order.deliveryAddress.fullName}</p>
            <p>{order.deliveryAddress.phone}</p>
            <p>{order.deliveryAddress.line1}</p>
            {order.deliveryAddress.line2 && <p>{order.deliveryAddress.line2}</p>}
            <p>
              {order.deliveryAddress.city} — {order.deliveryAddress.pincode}
            </p>
          </div>
          <dl className="border-t border-charcoal-900/10 pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-charcoal-700">Subtotal</dt>
              <dd className="tabular-nums">{formatPaise(order.pricing.subtotalPaise)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-charcoal-700">GST</dt>
              <dd className="tabular-nums">{formatPaise(order.pricing.taxPaise)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-charcoal-700">Delivery</dt>
              <dd className="tabular-nums">{formatPaise(order.pricing.deliveryFeePaise)}</dd>
            </div>
            <div className="flex justify-between font-bold text-charcoal-900 pt-2 border-t border-charcoal-900/10">
              <dt>Total</dt>
              <dd className="font-display text-xl tabular-nums">
                {formatPaise(order.pricing.totalPaise)}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
