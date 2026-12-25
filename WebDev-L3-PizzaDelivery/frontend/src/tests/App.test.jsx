import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { AppRoutes } from '../App';
import OrderStatusStepper from '../components/orders/OrderStatusStepper';
import PizzaBuilderPage from '../pages/user/PizzaBuilderPage';
import CartPage from '../pages/user/CartPage';
import { customerApi } from '../api/endpoints';

vi.mock('../api/endpoints', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    customerApi: {
      ...actual.customerApi,
      getOptions: vi.fn(),
    },
  };
});

describe('Frontend Core Flows (Section 17.2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('guards /dashboard and /admin/inventory when unauthenticated', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AuthProvider>
          <CartProvider>
            <AppRoutes />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();

    render(
      <MemoryRouter initialEntries={['/admin/inventory']}>
        <AuthProvider>
          <CartProvider>
            <AppRoutes />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /admin sign in/i })).toBeInTheDocument();
  });

  it('enforces builder step gating and updates live price', async () => {
    customerApi.getOptions.mockResolvedValue({
      options: {
        base: [{ id: 'b1', name: 'Classic Hand-Tossed', pricePaise: 12000, isAvailable: true }],
        sauce: [{ id: 's1', name: 'Classic Marinara', pricePaise: 2000, isAvailable: true }],
        cheese: [{ id: 'c1', name: 'Mozzarella', pricePaise: 5000, isAvailable: true }],
        vegetable: [{ id: 'v1', name: 'Tomato', pricePaise: 1000, isAvailable: true }],
      },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <CartProvider>
          <PizzaBuilderPage />
        </CartProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('Classic Hand-Tossed')).toBeInTheDocument());

    const nextBtn = screen.getByRole('button', { name: /next/i });
    expect(nextBtn).toBeDisabled();

    await user.click(screen.getByText('Classic Hand-Tossed'));
    expect(nextBtn).toBeEnabled();
    expect(screen.getByTestId('builder-total')).toHaveTextContent('₹120.00');

    await user.click(nextBtn);
    await user.click(screen.getByText('Classic Marinara'));
    expect(screen.getByTestId('builder-total')).toHaveTextContent('₹140.00');
  });

  it('enforces cart quantity limits (1 to 10)', async () => {
    localStorage.setItem(
      'pz_cart',
      JSON.stringify([
        {
          lineKey: 'variety:1',
          type: 'variety',
          varietyId: '1',
          name: 'Margherita',
          unitPricePaise: 20000,
          quantity: 9,
        },
      ])
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <CartProvider>
          <CartPage />
        </CartProvider>
      </MemoryRouter>
    );

    const incBtn = screen.getByRole('button', { name: /increase quantity/i });
    await user.click(incBtn);
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(incBtn).toBeDisabled();
  });

  it('renders OrderStatusStepper for each status', () => {
    const { rerender } = render(
      <OrderStatusStepper
        status="ORDER_RECEIVED"
        statusHistory={[{ status: 'ORDER_RECEIVED', at: '2026-12-05T10:00:00Z' }]}
      />
    );
    expect(screen.getByText('Order Received')).toBeInTheDocument();

    rerender(
      <OrderStatusStepper
        status="IN_KITCHEN"
        statusHistory={[
          { status: 'ORDER_RECEIVED', at: '2026-12-05T10:00:00Z' },
          { status: 'IN_KITCHEN', at: '2026-12-05T10:05:00Z' },
        ]}
      />
    );
    expect(screen.getByText('In Kitchen')).toBeInTheDocument();

    rerender(<OrderStatusStepper status="CANCELLED" />);
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });
});
