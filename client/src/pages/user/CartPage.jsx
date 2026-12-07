import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, Trash2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatPaise } from '../../utils/money';
import PizzaVisual from '../../components/ui/PizzaVisual';

export default function CartPage() {
  const { items, updateQuantity, removeItem } = useCart();

  if (items.length === 0) {
    return (
      <div className="border border-charcoal-900/15 bg-cream-50 p-10 sm:p-16 text-center space-y-5 max-w-2xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-tomato-600">
          Your Order Bag
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-charcoal-900">
          Your Cart is Empty
        </h1>
        <p className="text-sm text-charcoal-700 max-w-md mx-auto">
          Add a wood-fired signature pie or compose your own in Pizza Studio to get started.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/dashboard"
            className="bg-charcoal-950 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-cream-100 hover:bg-tomato-600 transition-colors"
          >
            Browse Pizzas
          </Link>
          <Link
            to="/build"
            className="border border-charcoal-900/25 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-charcoal-900 hover:border-charcoal-900 transition-colors"
          >
            Open Pizza Studio
          </Link>
        </div>
      </div>
    );
  }

  const estimatedSubtotal = items.reduce(
    (sum, i) => sum + (i.unitPricePaise || 0) * i.quantity,
    0
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-charcoal-900/15 pb-5 flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-tomato-600">
            Ready for the Hearth
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-charcoal-900">
            Your Cart
          </h1>
        </div>
        <Link
          to="/dashboard"
          className="text-xs font-semibold uppercase tracking-wider text-charcoal-700 hover:text-tomato-600"
        >
          + Add More Pies
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 border-t border-charcoal-900/15 divide-y divide-charcoal-900/15 bg-cream-50">
          {items.map((item, idx) => (
            <div
              key={item.lineKey}
              className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
            >
              <div className="flex items-start gap-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden bg-charcoal-900">
                  <PizzaVisual name={item.name} index={idx} className="h-full w-full" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-tomato-600">
                    {item.type === 'custom' ? 'Custom Studio Pie' : 'Signature Pie'}
                  </span>
                  <h2 className="font-display text-xl font-bold text-charcoal-900">
                    {item.name}
                  </h2>
                  {item.components && (
                    <p className="mt-1 text-xs text-charcoal-700 leading-relaxed">
                      {[
                        item.components.base,
                        item.components.sauce,
                        item.components.cheese,
                        ...(item.components.vegetables || []),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                  <p className="mt-2 font-display text-lg font-bold text-charcoal-900 tabular-nums">
                    {formatPaise((item.unitPricePaise || 0) * item.quantity)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-charcoal-900/10">
                <div className="flex items-center border border-charcoal-900/20 bg-white">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${item.name}`}
                    onClick={() => updateQuantity(item.lineKey, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                    className="px-3 py-2 text-charcoal-900 hover:bg-cream-100 disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-3.5 text-sm font-bold tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${item.name}`}
                    onClick={() => updateQuantity(item.lineKey, item.quantity + 1)}
                    disabled={item.quantity >= 10}
                    className="px-3 py-2 text-charcoal-900 hover:bg-cream-100 disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(item.lineKey)}
                  className="inline-flex items-center gap-1.5 border border-tomato-600/30 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-tomato-700 hover:bg-tomato-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Ticket */}
        <aside className="lg:col-span-4 bg-charcoal-950 text-cream-100 p-6 sm:p-7 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-bold border-b border-cream-200/15 pb-3">
            Order Summary
          </h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-cream-200/75">
              <span>Estimated Subtotal</span>
              <span className="font-bold text-cream-100 tabular-nums">
                {formatPaise(estimatedSubtotal)}
              </span>
            </div>
            <p className="text-xs text-cream-200/55">
              Taxes &amp; delivery fee are calculated live at checkout.
            </p>
          </div>
          <Link
            to="/checkout"
            className="w-full inline-flex items-center justify-center gap-2 bg-tomato-600 px-6 py-4 text-xs font-semibold uppercase tracking-widest text-cream-100 hover:bg-tomato-500 transition-colors"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
