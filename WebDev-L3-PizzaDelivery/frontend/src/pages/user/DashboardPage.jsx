import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Flame, Radio } from 'lucide-react';
import toast from 'react-hot-toast';
import { customerApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useCustomerOrders } from '../../hooks/useCustomerOrders';
import { formatPaise } from '../../utils/money';
import { formatTimeIST } from '../../utils/date';
import OrderStatusStepper, { STATUS_LABELS } from '../../components/orders/OrderStatusStepper';
import PizzaVisual from '../../components/ui/PizzaVisual';

export default function DashboardPage() {
  const [varieties, setVarieties] = useState([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const { user } = useAuth();
  const { addItem } = useCart();
  const { orders, loading: loadingOrders } = useCustomerOrders();

  useEffect(() => {
    customerApi
      .getVarieties()
      .then((data) => setVarieties(data.varieties || []))
      .catch(() => toast.error('Failed to load pizza menu'))
      .finally(() => setLoadingMenu(false));
  }, []);

  const activeOrders = orders.filter((o) =>
    ['ORDER_RECEIVED', 'IN_KITCHEN'].includes(o.status)
  );
  const pastOrders = orders.filter((o) =>
    ['SENT_TO_DELIVERY', 'CANCELLED', 'PAYMENT_FAILED'].includes(o.status)
  );

  const handleAddVariety = (v) => {
    addItem({
      type: 'variety',
      varietyId: v.id,
      name: v.name,
      unitPricePaise: v.pricePaise,
      components: {
        base: v.base?.name,
        sauce: v.sauce?.name,
        cheese: v.cheese?.name,
        vegetables: (v.vegetables || []).map((veg) => veg.name),
      },
      quantity: 1,
    });
    toast.success(`${v.name} added to cart`);
  };

  const firstName = user?.name?.split(' ')[0] || 'Guest';

  return (
    <div className="space-y-14">
      {/* Editorial Welcome Header */}
      <section className="border-b border-charcoal-900/15 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-tomato-600">
            SliceRush Member Kitchen
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-charcoal-900">
            Evening, <span className="italic font-normal">{firstName}.</span>
          </h1>
        </div>
        <p className="max-w-md text-sm text-charcoal-700 leading-relaxed">
          Fresh dough balls are Proofing at 62% hydration. Pick a house pie or compose
          your own in Pizza Studio.
        </p>
      </section>

      {/* Active Orders Telemetry */}
      <section aria-labelledby="active-orders-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Radio className="h-4 w-4 text-tomato-600" />
            <h2
              id="active-orders-heading"
              className="font-display text-2xl font-bold text-charcoal-900"
            >
              Active Orders
            </h2>
          </div>
          {activeOrders.length > 0 && (
            <span className="text-xs font-semibold uppercase tracking-widest text-basil-700">
              ● Live Kitchen Feed
            </span>
          )}
        </div>

        {loadingOrders ? (
          <div className="h-28 bg-cream-200/70 animate-pulse" />
        ) : activeOrders.length === 0 ? (
          <div className="border border-charcoal-900/15 bg-cream-50 px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-sm text-charcoal-700">
            <span>No active orders in the oven right now.</span>
            <Link
              to="/build"
              className="text-xs font-bold uppercase tracking-wider text-tomato-600 hover:underline"
            >
              Start a Custom Pie →
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {activeOrders.map((order) => (
              <div
                key={order._id}
                className="bg-charcoal-950 text-cream-100 p-6 space-y-5 border border-charcoal-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200/10 pb-4">
                  <div>
                    <Link
                      to={`/orders/${order._id}`}
                      className="font-display text-xl font-bold text-cream-100 hover:text-mustard-400 transition-colors"
                    >
                      {order.orderNumber}
                    </Link>
                    <p className="text-xs text-cream-200/65 mt-0.5 tabular-nums">
                      Placed {formatTimeIST(order.createdAt)} · {formatPaise(order.pricing.totalPaise)}
                    </p>
                  </div>
                  <Link
                    to={`/orders/${order._id}`}
                    className="inline-flex items-center gap-2 border border-cream-200/25 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream-100 hover:border-mustard-400 hover:text-mustard-400 transition-colors"
                  >
                    <span>Live Tracker</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <OrderStatusStepper
                  status={order.status}
                  statusHistory={order.statusHistory}
                  dark
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Build Your Own Studio Banner — Mustard Contrast */}
      <section className="bg-mustard-500 text-charcoal-950 p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-charcoal-950/15">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-charcoal-900">
            <Flame className="h-3.5 w-3.5 text-tomato-700" />
            <span>Interactive Pizza Studio</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Craft Your Own <span className="italic font-normal">Masterpiece</span>
          </h2>
          <p className="text-sm text-charcoal-900/80">
            Select your crust, house-simmered sauce, artisanal cheese, and up to 6 fresh
            farm toppings with real-time visual preview.
          </p>
        </div>
        <Link
          to="/build"
          className="inline-flex items-center justify-center gap-3 bg-charcoal-950 text-cream-100 px-7 py-4 text-xs font-semibold uppercase tracking-widest hover:bg-tomato-600 transition-colors shrink-0"
        >
          <span>Open Pizza Studio</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* Signature Menu — Asymmetric Editorial Layout */}
      <section aria-labelledby="menu-heading" className="space-y-8">
        <div className="flex items-end justify-between border-b border-charcoal-900/15 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-tomato-600">
              Wood-Fired Selection
            </p>
            <h2
              id="menu-heading"
              className="mt-1 font-display text-3xl font-bold text-charcoal-900"
            >
              Our Pizzas
            </h2>
          </div>
          <span className="text-xs uppercase tracking-widest text-charcoal-700 tabular-nums">
            {varieties.length} Varieties
          </span>
        </div>

        {loadingMenu ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-96 bg-cream-200/70 animate-pulse" />
            ))}
          </div>
        ) : varieties.length === 0 ? (
          <p className="text-sm text-charcoal-700">No pizzas available right now.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {varieties.map((v, idx) => (
              <article
                key={v.id}
                className="group flex flex-col justify-between h-full border border-charcoal-900/15 bg-cream-50 p-5"
              >
                <div>
                  <div className="relative overflow-hidden bg-charcoal-900 aspect-[16/10] mb-5">
                    <PizzaVisual
                      name={v.name}
                      index={idx}
                      className="w-full h-full transition-transform duration-700 group-hover:scale-105"
                    />
                    {!v.isAvailable && (
                      <span className="absolute top-3 right-3 bg-cream-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-charcoal-900">
                        Out of stock
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-display text-2xl font-bold text-charcoal-900">
                      {v.name}
                    </h3>
                    <span className="font-display text-xl font-bold text-charcoal-900 tabular-nums shrink-0">
                      {formatPaise(v.pricePaise)}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-charcoal-700 leading-relaxed line-clamp-2 min-h-[2.75rem]">
                    {v.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {[
                      v.base?.name,
                      v.sauce?.name,
                      v.cheese?.name,
                      ...(v.vegetables || []).map((veg) => veg.name),
                    ]
                      .filter(Boolean)
                      .map((ing) => (
                        <span
                          key={ing}
                          className="border border-charcoal-900/15 bg-white px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-charcoal-700"
                        >
                          {ing}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-charcoal-900/10 flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-widest text-charcoal-700/70">
                    {v.isAvailable ? 'Ready for hearth' : 'Temporarily unavailable'}
                  </span>
                  <button
                    type="button"
                    disabled={!v.isAvailable}
                    onClick={() => handleAddVariety(v)}
                    className="bg-charcoal-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-cream-100 hover:bg-tomato-600 transition-colors disabled:bg-charcoal-700/30 disabled:text-charcoal-700 disabled:cursor-not-allowed"
                  >
                    {v.isAvailable ? 'Add to Cart' : 'Unavailable'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Past Orders Ledger */}
      {pastOrders.length > 0 && (
        <section aria-labelledby="past-orders-heading" className="space-y-4 pt-4">
          <h2
            id="past-orders-heading"
            className="font-display text-2xl font-bold text-charcoal-900"
          >
            Order Archive
          </h2>
          <div className="border-t border-charcoal-900/15 divide-y divide-charcoal-900/15 bg-cream-50">
            {pastOrders.map((order) => (
              <Link
                key={order._id}
                to={`/orders/${order._id}`}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-cream-200/40 transition-colors"
              >
                <div>
                  <p className="font-display text-lg font-bold text-charcoal-900">
                    {order.orderNumber}
                  </p>
                  <p className="text-xs text-charcoal-700/70">
                    {formatTimeIST(order.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-display text-base font-bold text-charcoal-900 tabular-nums">
                    {formatPaise(order.pricing.totalPaise)}
                  </span>
                  <span className="border border-charcoal-900/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-charcoal-800">
                    {STATUS_LABELS[order.status] || order.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
