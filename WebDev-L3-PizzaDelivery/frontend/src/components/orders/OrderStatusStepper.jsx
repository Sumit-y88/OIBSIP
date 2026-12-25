import { formatTimeIST } from '../../utils/date';

const STEPS = [
  { key: 'ORDER_RECEIVED', label: 'Order Received' },
  { key: 'IN_KITCHEN', label: 'In Kitchen' },
  { key: 'SENT_TO_DELIVERY', label: 'Sent to Delivery' },
];

// eslint-disable-next-line react-refresh/only-export-components
export const STATUS_LABELS = {
  PAYMENT_PENDING: 'Payment Pending',
  PAYMENT_FAILED: 'Payment Failed',
  ORDER_RECEIVED: 'Order Received',
  IN_KITCHEN: 'In Kitchen',
  SENT_TO_DELIVERY: 'Sent to Delivery',
  CANCELLED: 'Cancelled',
};

export default function OrderStatusStepper({ status, statusHistory = [], dark = false }) {
  if (status === 'CANCELLED' || status === 'PAYMENT_FAILED' || status === 'PAYMENT_PENDING') {
    const color =
      status === 'CANCELLED' || status === 'PAYMENT_FAILED'
        ? 'bg-tomato-50 text-tomato-800 border-tomato-400'
        : 'bg-mustard-300/30 text-charcoal-900 border-mustard-500';
    return (
      <div className={`inline-flex items-center border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider ${color}`}>
        {STATUS_LABELS[status] || status}
      </div>
    );
  }

  const currentIndex = STEPS.findIndex((s) => s.key === status);
  const historyMap = new Map();
  for (const entry of statusHistory) {
    historyMap.set(entry.status, entry.at);
  }

  return (
    <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3" aria-label="Order progress">
      {STEPS.map((step, idx) => {
        const completed = idx <= currentIndex;
        const isCurrent = idx === currentIndex;
        const timestamp = historyMap.get(step.key);

        const cardStyle = dark
          ? completed
            ? 'border-tomato-500 bg-charcoal-900 text-cream-100'
            : 'border-cream-200/15 bg-charcoal-950/60 text-cream-200/50'
          : completed
            ? 'border-tomato-600 bg-tomato-50 text-charcoal-900'
            : 'border-charcoal-900/15 bg-cream-50 text-charcoal-700/60';

        return (
          <li key={step.key} className={`border p-4 transition-colors ${cardStyle}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-6 w-6 items-center justify-center text-xs font-bold tabular-nums ${
                    completed
                      ? 'bg-tomato-600 text-cream-100'
                      : dark
                        ? 'bg-charcoal-800 text-cream-200/60'
                        : 'bg-cream-200 text-charcoal-700'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="text-sm font-semibold tracking-tight">{step.label}</span>
              </div>
              {isCurrent && (
                <span className="h-2 w-2 rounded-full bg-basil-500 animate-pulse" aria-hidden="true" />
              )}
            </div>
            <p className={`mt-2 text-xs tabular-nums ${dark ? 'text-cream-200/60' : 'text-charcoal-700/75'}`}>
              {completed && timestamp ? formatTimeIST(timestamp) : completed ? 'Completed' : 'Pending'}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
