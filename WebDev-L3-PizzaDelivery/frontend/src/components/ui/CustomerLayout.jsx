import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, ShoppingBag, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import BrandMark from './BrandMark';
import Footer from './Footer';

export default function CustomerLayout() {
  const { user, logoutUser } = useAuth();
  const { totalCount } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  const navClass = ({ isActive }) =>
    `relative px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] sm:tracking-[0.18em] transition-colors ${
      isActive ? 'text-mustard-400' : 'text-cream-200/75 hover:text-cream-100'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 bg-paper-grain text-charcoal-900">
      <header className="sticky top-0 z-40 border-b border-cream-200/10 bg-charcoal-950 text-cream-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex items-center justify-between gap-3">
          <BrandMark to="/dashboard" theme="dark" />

          <nav className="hidden md:flex items-center gap-4">
            <NavLink to="/dashboard" className={navClass}>
              {({ isActive }) => (
                <span className="inline-flex flex-col items-center">
                  <span>Menu &amp; Orders</span>
                  {isActive && <span className="mt-1 h-0.5 w-full bg-tomato-600" />}
                </span>
              )}
            </NavLink>
            <NavLink to="/build" className={navClass}>
              {({ isActive }) => (
                <span className="inline-flex flex-col items-center">
                  <span>Pizza Studio</span>
                  {isActive && <span className="mt-1 h-0.5 w-full bg-tomato-600" />}
                </span>
              )}
            </NavLink>
            <NavLink to="/cart" className={navClass}>
              {({ isActive }) => (
                <span className="inline-flex items-center gap-2">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Cart</span>
                  {totalCount > 0 && (
                    <span
                      data-testid="cart-badge"
                      className="inline-flex items-center justify-center rounded-full bg-tomato-600 text-cream-100 px-2 py-0.5 text-[10px] font-bold tabular-nums"
                    >
                      {totalCount}
                    </span>
                  )}
                  {isActive && <span className="sr-only">(current)</span>}
                </span>
              )}
            </NavLink>
            <NavLink to="/profile" className={navClass}>
              {({ isActive }) => (
                <span className="inline-flex flex-col items-center">
                  <span>Profile</span>
                  {isActive && <span className="mt-1 h-0.5 w-full bg-tomato-600" />}
                </span>
              )}
            </NavLink>
          </nav>

          <div className="flex items-center gap-3 text-xs">
            {user?.name && (
              <NavLink
                to="/profile"
                className="hidden lg:inline-flex items-center gap-1.5 uppercase tracking-wider text-cream-200/75 hover:text-mustard-400 transition-colors"
              >
                <User className="h-3.5 w-3.5" />
                <span>{user.name}</span>
              </NavLink>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-cream-200/20 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-cream-100 hover:border-tomato-500 hover:text-tomato-400 transition-colors focus:outline-none focus:ring-2 focus:ring-tomato-500"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Clean Mobile Sub-Nav */}
        <nav className="md:hidden grid grid-cols-4 border-t border-cream-200/10 bg-charcoal-900 text-center">
          <NavLink to="/dashboard" className={navClass}>
            Menu
          </NavLink>
          <NavLink to="/build" className={navClass}>
            Studio
          </NavLink>
          <NavLink to="/cart" className={navClass}>
            <span className="inline-flex items-center justify-center gap-1">
              <span>Cart</span>
              {totalCount > 0 && (
                <span className="inline-flex items-center justify-center rounded-full bg-tomato-600 text-cream-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                  {totalCount}
                </span>
              )}
            </span>
          </NavLink>
          <NavLink to="/profile" className={navClass}>
            Profile
          </NavLink>
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-10">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}
