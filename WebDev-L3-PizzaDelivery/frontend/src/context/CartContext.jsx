import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';

const CART_STORAGE_KEY = 'pz_cart';
const CartContext = createContext(null);

function clampQty(qty) {
  return Math.max(1, Math.min(10, Number(qty) || 1));
}

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function buildLineKey(item) {
  if (item.type === 'variety') {
    return `variety:${item.varietyId}`;
  }
  const vegs = [...(item.vegetableIds || [])].sort().join(',');
  return `custom:${item.baseId}:${item.sauceId}:${item.cheeseId}:${vegs}`;
}

function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD_ITEM': {
      const lineKey = buildLineKey(action.payload);
      const existingIdx = state.findIndex((i) => i.lineKey === lineKey);
      if (existingIdx >= 0) {
        return state.map((item, idx) =>
          idx === existingIdx
            ? { ...item, quantity: clampQty(item.quantity + (action.payload.quantity || 1)) }
            : item
        );
      }
      return [
        ...state,
        {
          ...action.payload,
          lineKey,
          quantity: clampQty(action.payload.quantity || 1),
        },
      ];
    }
    case 'UPDATE_QUANTITY': {
      return state.map((item) =>
        item.lineKey === action.payload.lineKey
          ? { ...item, quantity: clampQty(action.payload.quantity) }
          : item
      );
    }
    case 'REMOVE_ITEM': {
      return state.filter((item) => item.lineKey !== action.payload.lineKey);
    }
    case 'CLEAR_CART': {
      return [];
    }
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, undefined, loadInitialCart);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((item) => {
    dispatch({ type: 'ADD_ITEM', payload: item });
  }, []);

  const updateQuantity = useCallback((lineKey, quantity) => {
    dispatch({ type: 'UPDATE_QUANTITY', payload: { lineKey, quantity } });
  }, []);

  const removeItem = useCallback((lineKey) => {
    dispatch({ type: 'REMOVE_ITEM', payload: { lineKey } });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: 'CLEAR_CART' });
  }, []);

  const toOrderPayload = useCallback(() => {
    return items.map((item) => {
      if (item.type === 'variety') {
        return {
          type: 'variety',
          varietyId: item.varietyId,
          quantity: item.quantity,
        };
      }
      return {
        type: 'custom',
        baseId: item.baseId,
        sauceId: item.sauceId,
        cheeseId: item.cheeseId,
        vegetableIds: item.vegetableIds || [],
        quantity: item.quantity,
      };
    });
  }, [items]);

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        toOrderPayload,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
