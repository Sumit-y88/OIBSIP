import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { adminEndpoints } from '../../api/endpoints';
import { formatPaise } from '../../utils/money';
import { formatTimeIST } from '../../utils/date';

const TABS = [
  { key: 'base', label: 'Bases' },
  { key: 'sauce', label: 'Sauces' },
  { key: 'cheese', label: 'Cheeses' },
  { key: 'vegetable', label: 'Vegetables' },
];

export default function AdminInventoryPage() {
  const [category, setCategory] = useState('base');
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ totalItems: 0, lowStockCount: 0, outOfStockCount: 0 });
  const [loading, setLoading] = useState(true);

  const [stockModal, setStockModal] = useState(null);
  const [settingsModal, setSettingsModal] = useState(null);

  const loadInventory = useCallback(async () => {
    try {
      const data = await adminEndpoints.getInventory(category);
      setItems(data.items || []);
      setSummary(data.summary || { totalItems: 0, lowStockCount: 0, outOfStockCount: 0 });
    } catch {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    setLoading(true);
    loadInventory();
  }, [loadInventory]);

  const handleStockSave = async (e) => {
    e.preventDefault();
    if (!stockModal) return;
    try {
      await adminEndpoints.updateStock(stockModal.item._id, {
        mode: stockModal.mode,
        value: Number(stockModal.value),
        reason: stockModal.reason,
      });
      toast.success('Stock updated');
      setStockModal(null);
      loadInventory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update stock');
    }
  };

  const handleSettingsSave = async (e) => {
    e.preventDefault();
    if (!settingsModal) return;
    try {
      await adminEndpoints.updateItem(settingsModal.item._id, {
        lowStockThreshold: Number(settingsModal.lowStockThreshold),
        pricePaise: Number(settingsModal.pricePaise),
        isActive: settingsModal.isActive,
      });
      toast.success('Item settings updated');
      setSettingsModal(null);
      loadInventory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update item');
    }
  };

  const getBadge = (item) => {
    if (item.quantity === 0) {
      return (
        <span className="border border-tomato-500 bg-tomato-50 text-tomato-800 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
          Out
        </span>
      );
    }
    if (item.quantity < item.lowStockThreshold) {
      return (
        <span className="border border-mustard-500 bg-mustard-300/30 text-charcoal-900 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
          Low
        </span>
      );
    }
    return (
      <span className="border border-basil-500 bg-basil-50 text-basil-800 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
        OK
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-charcoal-900/15 pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-tomato-600">
          Pantry &amp; Stock Control
        </p>
        <h1 className="font-display text-3xl font-bold text-charcoal-900">
          Inventory Management
        </h1>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-charcoal-900/15 bg-cream-50 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-charcoal-700">
            Total Items
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-charcoal-900 tabular-nums">
            {summary.totalItems}
          </p>
        </div>
        <div className="border border-mustard-500 bg-cream-50 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-charcoal-800">
            Low Stock
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-mustard-600 tabular-nums">
            {summary.lowStockCount}
          </p>
        </div>
        <div className="border border-tomato-500 bg-cream-50 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-tomato-700">
            Out of Stock
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-tomato-700 tabular-nums">
            {summary.outOfStockCount}
          </p>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-charcoal-900/15 pb-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setCategory(t.key)}
            className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
              category === t.key
                ? 'bg-charcoal-950 text-cream-100'
                : 'bg-cream-50 text-charcoal-800 border border-charcoal-900/15 hover:border-charcoal-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="border border-charcoal-900/15 bg-cream-50 overflow-x-auto">
        {loading ? (
          <div className="p-6 text-sm text-charcoal-700">Loading inventory...</div>
        ) : (
          <table className="w-full min-w-[660px] text-left text-sm">
            <thead className="bg-charcoal-950 text-cream-100 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5">Name</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Quantity</th>
                <th className="px-4 py-3.5">Threshold</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Last Updated</th>
                <th className="px-4 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal-900/10">
              {items.map((item) => (
                <tr key={item._id} className={!item.isActive ? 'opacity-50' : 'hover:bg-cream-200/30'}>
                  <td className="px-4 py-3.5 font-semibold text-charcoal-900">{item.name}</td>
                  <td className="px-4 py-3.5 tabular-nums">{formatPaise(item.pricePaise)}</td>
                  <td className="px-4 py-3.5 font-bold tabular-nums">{item.quantity}</td>
                  <td className="px-4 py-3.5 tabular-nums">{item.lowStockThreshold}</td>
                  <td className="px-4 py-3.5">{getBadge(item)}</td>
                  <td className="px-4 py-3.5 text-xs text-charcoal-700 tabular-nums">
                    {formatTimeIST(item.updatedAt)}
                  </td>
                  <td className="px-4 py-3.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setStockModal({ item, mode: 'adjust', value: 50, reason: '' })
                      }
                      className="bg-tomato-600 px-3 py-1.5 text-xs font-semibold text-cream-100 hover:bg-tomato-700"
                    >
                      Stock
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsModal({
                          item,
                          lowStockThreshold: item.lowStockThreshold,
                          pricePaise: item.pricePaise,
                          isActive: item.isActive,
                        })
                      }
                      className="border border-charcoal-900/20 bg-white px-3 py-1.5 text-xs font-semibold text-charcoal-900 hover:border-charcoal-900"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Stock Modal */}
      {stockModal && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleStockSave}
            className="w-full max-w-md border border-charcoal-900/15 bg-cream-50 p-6 space-y-4 shadow-2xl"
          >
            <h2 className="font-display text-xl font-bold">Update Stock: {stockModal.item.name}</h2>
            <p className="text-xs text-charcoal-700">Current quantity: {stockModal.item.quantity}</p>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Mode</label>
              <select
                value={stockModal.mode}
                onChange={(e) => setStockModal({ ...stockModal, mode: e.target.value })}
                className="w-full border border-charcoal-900/20 bg-white px-3 py-2 text-sm"
              >
                <option value="adjust">Adjust (+/- delta)</option>
                <option value="set">Set absolute quantity</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Value</label>
              <input
                type="number"
                required
                value={stockModal.value}
                onChange={(e) => setStockModal({ ...stockModal, value: e.target.value })}
                className="w-full border border-charcoal-900/20 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Reason (optional)
              </label>
              <input
                type="text"
                value={stockModal.reason}
                onChange={(e) => setStockModal({ ...stockModal, reason: e.target.value })}
                className="w-full border border-charcoal-900/20 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStockModal(null)}
                className="border border-charcoal-900/20 px-4 py-2 text-xs font-semibold uppercase tracking-wider"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-tomato-600 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream-100"
              >
                Save Stock
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Settings Modal */}
      {settingsModal && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSettingsSave}
            className="w-full max-w-md border border-charcoal-900/15 bg-cream-50 p-6 space-y-4 shadow-2xl"
          >
            <h2 className="font-display text-xl font-bold">Edit Item: {settingsModal.item.name}</h2>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Low Stock Threshold
              </label>
              <input
                type="number"
                min={0}
                required
                value={settingsModal.lowStockThreshold}
                onChange={(e) =>
                  setSettingsModal({ ...settingsModal, lowStockThreshold: e.target.value })
                }
                className="w-full border border-charcoal-900/20 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Price (in paise)
              </label>
              <input
                type="number"
                min={0}
                required
                value={settingsModal.pricePaise}
                onChange={(e) => setSettingsModal({ ...settingsModal, pricePaise: e.target.value })}
                className="w-full border border-charcoal-900/20 bg-white px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={settingsModal.isActive}
                onChange={(e) => setSettingsModal({ ...settingsModal, isActive: e.target.checked })}
              />
              <span>Active (visible to customers)</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSettingsModal(null)}
                className="border border-charcoal-900/20 px-4 py-2 text-xs font-semibold uppercase tracking-wider"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-charcoal-950 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream-100"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
