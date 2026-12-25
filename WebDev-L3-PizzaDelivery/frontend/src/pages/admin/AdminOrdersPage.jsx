import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { adminEndpoints } from '../../api/endpoints';
import { useSocket } from '../../context/SocketContext';
import { formatPaise } from '../../utils/money';
import { formatTimeIST } from '../../utils/date';
import { STATUS_LABELS } from '../../components/orders/OrderStatusStepper';

const NEXT_STATUS = {
  ORDER_RECEIVED: { status: 'IN_KITCHEN', label: 'Move to In Kitchen' },
  IN_KITCHEN: { status: 'SENT_TO_DELIVERY', label: 'Send to Delivery' },
};

const STATUS_BADGE = {
  ORDER_RECEIVED: 'bg-mustard-300/40 text-charcoal-900 border-mustard-500',
  IN_KITCHEN: 'bg-tomato-50 text-tomato-800 border-tomato-400',
  SENT_TO_DELIVERY: 'bg-basil-50 text-basil-800 border-basil-500',
  CANCELLED: 'bg-stone-200 text-stone-700 border-stone-300',
  PAYMENT_FAILED: 'bg-red-50 text-red-800 border-red-300',
  PAYMENT_PENDING: 'bg-amber-50 text-amber-800 border-amber-300',
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [includePending, setIncludePending] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const { socket, isConnected } = useSocket();

  const fetchOrders = useCallback(async () => {
    try {
      const data = await adminEndpoints.getOrders({
        status: statusFilter || undefined,
        search: search || undefined,
        includePending: includePending ? 'true' : undefined,
        page,
        limit: 20,
      });
      setOrders(data.orders || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, includePending, page]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleCreated = (payload) => {
      toast.success(`New order ${payload.orderNumber} from ${payload.customerName}`);
      fetchOrders();
    };

    const handleUpdated = (payload) => {
      setOrders((prev) =>
        prev.map((o) =>
          o._id === payload.orderId
            ? { ...o, status: payload.status, updatedAt: payload.updatedAt }
            : o
        )
      );
    };

    socket.on('order:created', handleCreated);
    socket.on('order:status-updated', handleUpdated);

    return () => {
      socket.off('order:created', handleCreated);
      socket.off('order:status-updated', handleUpdated);
    };
  }, [socket, fetchOrders]);

  useEffect(() => {
    if (isConnected) return undefined;
    const timer = setInterval(fetchOrders, 15000);
    return () => clearInterval(timer);
  }, [isConnected, fetchOrders]);

  const handleAdvanceStatus = async (order) => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    try {
      const res = await adminEndpoints.updateOrderStatus(order._id, next.status);
      toast.success(`Order ${order.orderNumber} updated to ${STATUS_LABELS[next.status]}`);
      setOrders((prev) => prev.map((o) => (o._id === order._id ? { ...o, ...res.order } : o)));
      if (selectedOrder?._id === order._id) {
        setSelectedOrder((prev) => ({ ...prev, ...res.order }));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-charcoal-900/15 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-tomato-600">
            Kitchen Queue
          </p>
          <h1 className="font-display text-3xl font-bold text-charcoal-900">Orders</h1>
        </div>
        <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-700">
          {isConnected ? '● Live updates connected' : '○ Polling every 15s'}
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 border border-charcoal-900/15 bg-cream-50 p-4">
        <input
          type="search"
          placeholder="Search order # (e.g. PZ-...)"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="border border-charcoal-900/20 bg-white px-3.5 py-2 text-sm w-full sm:w-60 focus:border-tomato-600 focus:outline-none"
        />

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="border border-charcoal-900/20 bg-white px-3 py-2 text-sm w-full sm:w-auto focus:border-tomato-600 focus:outline-none"
        >
          <option value="">All Paid Statuses</option>
          <option value="ORDER_RECEIVED">Order Received</option>
          <option value="IN_KITCHEN">In Kitchen</option>
          <option value="SENT_TO_DELIVERY">Sent to Delivery</option>
          <option value="CANCELLED">Cancelled</option>
        </select>

        <label className="flex items-center gap-2 text-xs font-medium text-charcoal-800">
          <input
            type="checkbox"
            checked={includePending}
            onChange={(e) => {
              setIncludePending(e.target.checked);
              setPage(1);
            }}
          />
          <span>Include pending / failed</span>
        </label>
      </div>

      {/* Orders Table */}
      <div className="border border-charcoal-900/15 bg-cream-50 overflow-x-auto">
        {loading ? (
          <div className="p-6 text-sm text-charcoal-700">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-6 text-sm text-charcoal-700">No orders found.</div>
        ) : (
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-charcoal-950 text-cream-100 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5">Order #</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Items</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Time</th>
                <th className="px-4 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal-900/10">
              {orders.map((order) => {
                const next = NEXT_STATUS[order.status];
                return (
                  <tr key={order._id} className="hover:bg-cream-200/30">
                    <td className="px-4 py-3.5 font-bold text-charcoal-900 tabular-nums">
                      {order.orderNumber}
                    </td>
                    <td className="px-4 py-3.5">{order.user?.name || 'Customer'}</td>
                    <td className="px-4 py-3.5 text-xs text-charcoal-700 max-w-xs">
                      {order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                    </td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums">
                      {formatPaise(order.pricing.totalPaise)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                          STATUS_BADGE[order.status] || 'bg-cream-100 text-charcoal-800 border-charcoal-900/15'
                        }`}
                      >
                        {STATUS_LABELS[order.status] || order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-charcoal-700 tabular-nums">
                      {formatTimeIST(order.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 flex flex-wrap gap-2">
                      {next && (
                        <button
                          type="button"
                          onClick={() => handleAdvanceStatus(order)}
                          className="bg-tomato-600 px-3 py-1.5 text-xs font-semibold text-cream-100 hover:bg-tomato-700"
                        >
                          {next.label}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="border border-charcoal-900/20 bg-white px-3 py-1.5 text-xs font-semibold hover:border-charcoal-900"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs uppercase tracking-wider text-charcoal-700">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} orders)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="border border-charcoal-900/20 bg-cream-50 px-3.5 py-1.5 font-semibold disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="border border-charcoal-900/20 bg-cream-50 px-3.5 py-1.5 font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Detail Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/60 flex justify-end">
          <div className="w-full max-w-md bg-cream-50 h-full p-6 overflow-y-auto space-y-5 shadow-2xl border-l border-charcoal-900/15">
            <div className="flex items-center justify-between border-b border-charcoal-900/15 pb-3">
              <h2 className="font-display text-xl font-bold">{selectedOrder.orderNumber}</h2>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-xs font-semibold uppercase tracking-wider text-charcoal-700 hover:text-tomato-600"
              >
                Close ✕
              </button>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-charcoal-700 mb-2">
                Delivery Address
              </h3>
              <p className="text-sm font-semibold">{selectedOrder.deliveryAddress.fullName}</p>
              <p className="text-sm text-charcoal-700">{selectedOrder.deliveryAddress.phone}</p>
              <p className="text-sm text-charcoal-700">{selectedOrder.deliveryAddress.line1}</p>
              {selectedOrder.deliveryAddress.line2 && (
                <p className="text-sm text-charcoal-700">{selectedOrder.deliveryAddress.line2}</p>
              )}
              <p className="text-sm text-charcoal-700">
                {selectedOrder.deliveryAddress.city} — {selectedOrder.deliveryAddress.pincode}
              </p>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-charcoal-700 mb-2">
                Items
              </h3>
              <ul className="divide-y divide-charcoal-900/10 text-sm">
                {selectedOrder.items.map((item, idx) => (
                  <li key={idx} className="py-2.5">
                    <div className="flex justify-between font-semibold">
                      <span>
                        {item.quantity}x {item.name}
                      </span>
                      <span className="tabular-nums">{formatPaise(item.lineTotalPaise)}</span>
                    </div>
                    <p className="text-xs text-charcoal-700 mt-0.5">
                      {[
                        item.base?.name,
                        item.sauce?.name,
                        item.cheese?.name,
                        ...(item.vegetables || []).map((v) => v.name),
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-charcoal-900/15 pt-4 flex justify-between font-bold text-base">
              <span>Total</span>
              <span className="font-display text-xl tabular-nums">
                {formatPaise(selectedOrder.pricing.totalPaise)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
