import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { customerApi } from '../api/endpoints';
import { useSocket } from '../context/SocketContext';
import { STATUS_LABELS } from '../components/orders/OrderStatusStepper';

export function useCustomerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { socket, isConnected } = useSocket();

  const fetchOrders = useCallback(async () => {
    try {
      const data = await customerApi.getMyOrders();
      setOrders(data.orders || []);
    } catch {
      // handled by interceptor or silent on background poll
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Refetch on socket reconnect or window focus
  useEffect(() => {
    const onFocus = () => fetchOrders();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [fetchOrders]);

  useEffect(() => {
    if (isConnected) {
      fetchOrders();
    }
  }, [isConnected, fetchOrders]);

  // Socket.IO live status updates
  useEffect(() => {
    if (!socket) return undefined;

    const handleStatusUpdate = (payload) => {
      const label = STATUS_LABELS[payload.status] || payload.status;
      toast.success(`Order ${payload.orderNumber} is now ${label}`);
      setOrders((prev) =>
        prev.map((o) =>
          o._id === payload.orderId
            ? {
                ...o,
                status: payload.status,
                updatedAt: payload.updatedAt,
                statusHistory: [
                  ...(o.statusHistory || []),
                  { status: payload.status, at: payload.updatedAt },
                ],
              }
            : o
        )
      );
    };

    socket.on('order:status-updated', handleStatusUpdate);
    return () => {
      socket.off('order:status-updated', handleStatusUpdate);
    };
  }, [socket]);

  // Polling fallback every 10s when socket is disconnected
  useEffect(() => {
    if (isConnected) return undefined;
    const id = setInterval(fetchOrders, 10000);
    return () => clearInterval(id);
  }, [isConnected, fetchOrders]);

  return { orders, loading, refetch: fetchOrders };
}
