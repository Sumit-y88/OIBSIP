import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Minus, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { customerApi } from '../../api/endpoints';
import { useCart } from '../../context/CartContext';
import { formatPaise } from '../../utils/money';
import PizzaLoader from '../../components/ui/PizzaLoader';

const STEPS = [
  { id: 1, key: 'base', title: 'Choose Base', subtitle: '48-hour fermented dough foundation', required: true },
  { id: 2, key: 'sauce', title: 'Choose Sauce', subtitle: 'Slow-simmered house reductions', required: true },
  { id: 3, key: 'cheese', title: 'Choose Cheese', subtitle: 'Fresh dairy & plant-based melts', required: true },
  { id: 4, key: 'vegetable', title: 'Toppings & Review', subtitle: 'Pick up to 6 farm-fresh toppings', required: false },
];

const SAUCE_COLORS = {
  marinara: '#C82D16',
  arrabbiata: '#9E1B0E',
  alfredo: '#EFE5CE',
  pesto: '#3F7D4E',
  bbq: '#612719',
};

function getSauceColor(name = '') {
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(SAUCE_COLORS)) {
    if (lower.includes(k)) return v;
  }
  return '#C82D16';
}

function getCheeseColor(name = '') {
  const lower = name.toLowerCase();
  if (lower.includes('cheddar')) return '#F2B134';
  if (lower.includes('parmesan')) return '#F6E8C3';
  if (lower.includes('vegan')) return '#EFE7D4';
  return '#FFF6DF';
}

function getCrustColor(name = '') {
  const lower = name.toLowerCase();
  if (lower.includes('wheat')) return '#B87A44';
  if (lower.includes('cheese burst')) return '#E7A857';
  if (lower.includes('thin')) return '#DFAA66';
  return '#D99950';
}

const TOPPING_SPOTS = [
  [38, 34], [62, 36], [50, 50], [34, 58], [65, 58], [48, 70],
  [29, 45], [70, 46], [42, 26], [58, 26], [42, 74], [60, 72],
];

function PizzaVisualStage({ base, sauce, cheese, vegetables }) {
  const crustFill = getCrustColor(base?.name);
  const sauceFill = sauce ? getSauceColor(sauce.name) : null;
  const cheeseFill = cheese ? getCheeseColor(cheese.name) : null;

  return (
    <div className="relative bg-charcoal-950 text-cream-100 p-6 sm:p-8 flex flex-col items-center justify-center border border-charcoal-800">
      <div className="w-full flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-cream-200/60 mb-4">
        <span>Live Pie Composition</span>
        <span>12&quot; Hearth</span>
      </div>

      <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-2xl">
          {/* Wooden Peel */}
          <circle cx="50" cy="50" r="47" fill="#231E1A" stroke="#3D342C" strokeWidth="0.8" />

          {/* Crust */}
          <circle
            cx="50"
            cy="50"
            r="42"
            fill={base ? crustFill : '#332E29'}
            className="transition-colors duration-500"
          />
          <circle
            cx="50"
            cy="50"
            r="36"
            fill={base ? '#E9BF82' : '#26221E'}
            className="transition-colors duration-500"
          />

          {/* Sauce */}
          {sauceFill && (
            <circle
              cx="50"
              cy="50"
              r="34"
              fill={sauceFill}
              opacity="0.92"
              className="transition-all duration-500"
            />
          )}

          {/* Cheese pools */}
          {cheeseFill && (
            <g className="transition-opacity duration-500">
              <circle cx="50" cy="50" r="31" fill={cheeseFill} opacity="0.72" />
              <circle cx="36" cy="40" r="7" fill={cheeseFill} opacity="0.9" />
              <circle cx="62" cy="42" r="8" fill={cheeseFill} opacity="0.9" />
              <circle cx="48" cy="64" r="8" fill={cheeseFill} opacity="0.9" />
              <circle cx="60" cy="62" r="6" fill={cheeseFill} opacity="0.85" />
            </g>
          )}

          {/* Vegetables */}
          {vegetables.map((veg, vIdx) => {
            const lower = veg.name.toLowerCase();
            const color = lower.includes('olive')
              ? '#1C1B1A'
              : lower.includes('pepper') || lower.includes('jalapeno') || lower.includes('spinach')
                ? '#3F7D4E'
                : lower.includes('corn')
                  ? '#F2B134'
                  : lower.includes('mushroom')
                    ? '#A88C72'
                    : lower.includes('onion')
                      ? '#B86B8B'
                      : '#D8381E';
            const spots = [
              TOPPING_SPOTS[(vIdx * 2) % TOPPING_SPOTS.length],
              TOPPING_SPOTS[(vIdx * 2 + 5) % TOPPING_SPOTS.length],
            ];
            return spots.map(([cx, cy], sIdx) => (
              <circle
                key={`${veg.id}-${sIdx}`}
                cx={cx}
                cy={cy}
                r={lower.includes('olive') ? 2.6 : 3.2}
                fill={color}
                stroke="#FFF8EE"
                strokeWidth="0.4"
              />
            ));
          })}
        </svg>
      </div>

      <p className="mt-4 font-hand text-xl text-mustard-300 text-center">
        {base ? `${base.name}` : 'Select a dough base to begin'}
      </p>
    </div>
  );
}

export default function PizzaBuilderPage() {
  const [options, setOptions] = useState({ base: [], sauce: [], cheese: [], vegetable: [] });
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1);

  const [baseId, setBaseId] = useState('');
  const [sauceId, setSauceId] = useState('');
  const [cheeseId, setCheeseId] = useState('');
  const [vegetableIds, setVegetableIds] = useState([]);
  const [quantity, setQuantity] = useState(1);

  const { addItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    customerApi
      .getOptions()
      .then((data) => setOptions(data.options || { base: [], sauce: [], cheese: [], vegetable: [] }))
      .catch(() => toast.error('Failed to load pizza builder options'))
      .finally(() => setLoading(false));
  }, []);

  const selectedBase = options.base.find((o) => o.id === baseId);
  const selectedSauce = options.sauce.find((o) => o.id === sauceId);
  const selectedCheese = options.cheese.find((o) => o.id === cheeseId);
  const selectedVegetables = options.vegetable.filter((o) => vegetableIds.includes(o.id));

  const unitPricePaise =
    (selectedBase?.pricePaise || 0) +
    (selectedSauce?.pricePaise || 0) +
    (selectedCheese?.pricePaise || 0) +
    selectedVegetables.reduce((sum, v) => sum + v.pricePaise, 0);

  const canProceed =
    (step === 1 && Boolean(baseId)) ||
    (step === 2 && Boolean(sauceId)) ||
    (step === 3 && Boolean(cheeseId)) ||
    step === 4;

  const toggleVeg = (id) => {
    setVegetableIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 6) {
        toast.error('You can select up to 6 vegetables');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleAddToCart = () => {
    if (!selectedBase || !selectedSauce || !selectedCheese) return;
    addItem({
      type: 'custom',
      name: 'Custom Pizza',
      baseId,
      sauceId,
      cheeseId,
      vegetableIds,
      unitPricePaise,
      components: {
        base: selectedBase.name,
        sauce: selectedSauce.name,
        cheese: selectedCheese.name,
        vegetables: selectedVegetables.map((v) => v.name),
      },
      quantity,
    });
    toast.success('Custom pizza added to cart');
    navigate('/cart');
  };

  if (loading) {
    return <PizzaLoader label="Prepping fresh dough & toppings..." />;
  }

  const currentStepMeta = STEPS[step - 1];
  const currentList = options[currentStepMeta.key] || [];

  return (
    <div className="space-y-8">
      {/* Studio Header */}
      <div className="border-b border-charcoal-900/15 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-tomato-600">
            SliceRush Pizza Studio
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-5xl font-bold text-charcoal-900">
            Build Your Own Pizza
          </h1>
          <p className="mt-1 text-sm text-charcoal-700">
            Step {step} of 4: {currentStepMeta.title} — {currentStepMeta.subtitle}
          </p>
        </div>

        {/* Step Progress */}
        <div
          className="grid grid-cols-4 gap-2 w-full sm:w-64"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={4}
        >
          {STEPS.map((s) => (
            <div
              key={s.id}
              className={`h-2 transition-colors ${
                s.id <= step ? 'bg-tomato-600' : 'bg-cream-300'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Selection Panel */}
        <div className="lg:col-span-7 order-2 lg:order-1 space-y-6">
          {/* Step Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-charcoal-900/15 bg-cream-50 divide-x divide-y sm:divide-y-0 divide-charcoal-900/15">
            {STEPS.map((s) => {
              const isCurrent = s.id === step;
              const isDone = s.id < step;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={s.id > step && !canProceed}
                  onClick={() => {
                    if (s.id <= step) setStep(s.id);
                  }}
                  className={`px-3 py-3 text-left transition-colors ${
                    isCurrent
                      ? 'bg-charcoal-950 text-cream-100'
                      : isDone
                        ? 'bg-cream-50 text-charcoal-900 hover:bg-cream-200/50'
                        : 'bg-cream-100/60 text-charcoal-700/50 cursor-not-allowed'
                  }`}
                >
                  <span className="block text-[10px] font-bold uppercase tracking-widest opacity-70">
                    0{s.id}
                  </span>
                  <span className="block text-xs font-semibold truncate mt-0.5">
                    {s.key.toUpperCase()}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Ingredient Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentList.map((item) => {
              const isSelected =
                (step === 1 && baseId === item.id) ||
                (step === 2 && sauceId === item.id) ||
                (step === 3 && cheeseId === item.id) ||
                (step === 4 && vegetableIds.includes(item.id));

              const handleSelect = () => {
                if (!item.isAvailable) return;
                if (step === 1) setBaseId(item.id);
                else if (step === 2) setSauceId(item.id);
                else if (step === 3) setCheeseId(item.id);
                else toggleVeg(item.id);
              };

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!item.isAvailable}
                  onClick={handleSelect}
                  aria-pressed={isSelected}
                  className={`text-left border p-4 transition-all ${
                    !item.isAvailable
                      ? 'border-charcoal-900/10 bg-cream-200/40 opacity-50 cursor-not-allowed'
                      : isSelected
                        ? 'border-tomato-600 bg-tomato-50 ring-1 ring-tomato-600'
                        : 'border-charcoal-900/15 bg-cream-50 hover:border-charcoal-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-5 w-5 items-center justify-center border text-[11px] ${
                          isSelected
                            ? 'border-tomato-600 bg-tomato-600 text-cream-100'
                            : 'border-charcoal-900/25 text-transparent'
                        }`}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                      <span className="font-semibold text-charcoal-900">{item.name}</span>
                    </div>
                    <span className="font-display text-base font-bold text-charcoal-900 tabular-nums">
                      {formatPaise(item.pricePaise)}
                    </span>
                  </div>
                  {!item.isAvailable && (
                    <span className="mt-2 inline-block text-[11px] font-semibold uppercase tracking-wider text-tomato-700">
                      Out of stock
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {step === 4 && (
            <div className="border border-charcoal-900/15 bg-cream-50 p-4 flex items-center justify-between">
              <label htmlFor="builder-qty" className="text-sm font-semibold text-charcoal-900">
                Quantity (1–10)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="border border-charcoal-900/20 p-2 hover:bg-cream-200"
                  aria-label="Decrease builder quantity"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  id="builder-qty"
                  type="number"
                  min={1}
                  max={10}
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(Math.max(1, Math.min(10, Number(e.target.value) || 1)))
                  }
                  className="w-16 border border-charcoal-900/20 bg-white px-2 py-1.5 text-center text-sm font-bold tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  className="border border-charcoal-900/20 p-2 hover:bg-cream-200"
                  aria-label="Increase builder quantity"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-2 border border-charcoal-900/25 bg-cream-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-charcoal-900 hover:bg-cream-200 disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            {step < 4 ? (
              <button
                type="button"
                disabled={!canProceed}
                onClick={() => setStep((s) => Math.min(4, s + 1))}
                className="inline-flex items-center gap-2 bg-tomato-600 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-cream-100 hover:bg-tomato-700 disabled:bg-charcoal-700/25 disabled:text-charcoal-700"
              >
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleAddToCart}
                className="inline-flex items-center gap-2 bg-charcoal-950 px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-cream-100 hover:bg-tomato-600 transition-colors"
              >
                <span>Add Custom Pizza to Cart</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Visual Pizza Preview + Live Ticket */}
        <div className="lg:col-span-5 order-1 lg:order-2 space-y-5 lg:sticky lg:top-24">
          <PizzaVisualStage
            base={selectedBase}
            sauce={selectedSauce}
            cheese={selectedCheese}
            vegetables={selectedVegetables}
          />

          <div className="border border-charcoal-900/15 bg-cream-50 p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-charcoal-900 border-b border-charcoal-900/10 pb-3">
              Your Pie Ticket
            </h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-charcoal-700">Base</dt>
                <dd className="font-semibold text-charcoal-900">
                  {selectedBase ? `${selectedBase.name} (${formatPaise(selectedBase.pricePaise)})` : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-charcoal-700">Sauce</dt>
                <dd className="font-semibold text-charcoal-900">
                  {selectedSauce ? `${selectedSauce.name} (${formatPaise(selectedSauce.pricePaise)})` : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-charcoal-700">Cheese</dt>
                <dd className="font-semibold text-charcoal-900">
                  {selectedCheese ? `${selectedCheese.name} (${formatPaise(selectedCheese.pricePaise)})` : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-charcoal-700">Toppings ({selectedVegetables.length}/6)</dt>
                <dd className="font-semibold text-charcoal-900 text-right max-w-[200px]">
                  {selectedVegetables.length > 0
                    ? selectedVegetables.map((v) => v.name).join(', ')
                    : 'None'}
                </dd>
              </div>
            </dl>

            <div className="border-t border-charcoal-900/15 pt-4 flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-widest text-charcoal-700">
                Total ({quantity}x)
              </span>
              <span
                data-testid="builder-total"
                className="font-display text-3xl font-bold text-tomato-600 tabular-nums"
              >
                {formatPaise(unitPricePaise * quantity)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
