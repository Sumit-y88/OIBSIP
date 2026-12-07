import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ClipboardList, LogOut, Package } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../ui/BrandMark';

export default function AdminLayout() {
  const { adminUser, logoutAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutAdmin();
    navigate('/admin/login');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 text-xs font-semibold uppercase tracking-widest transition-colors ${
      isActive
        ? 'bg-tomato-600 text-cream-100'
        : 'text-cream-200/70 hover:bg-charcoal-900 hover:text-cream-100'
    }`;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-cream-100 text-charcoal-900">
      <aside className="w-full md:w-64 bg-charcoal-950 text-cream-100 p-4 sm:p-6 flex flex-col justify-between shrink-0 border-b md:border-b-0 md:border-r border-charcoal-800">
        <div className="space-y-4 md:space-y-8">
          <div className="flex items-center justify-between md:block space-y-0 md:space-y-2">
            <BrandMark to="/admin/orders" theme="dark" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-mustard-400 md:pt-1">
              Operations Console
            </p>
          </div>

          <nav className="grid grid-cols-2 md:grid-cols-1 gap-2 md:gap-1">
            <NavLink to="/admin/orders" className={linkClass}>
              <ClipboardList className="h-4 w-4" />
              <span>Orders</span>
            </NavLink>
            <NavLink to="/admin/inventory" className={linkClass}>
              <Package className="h-4 w-4" />
              <span>Inventory</span>
            </NavLink>
          </nav>
        </div>

        <div className="mt-4 md:mt-8 pt-4 border-t border-cream-200/10 flex items-center justify-between gap-2 text-xs">
          <span className="text-cream-200/70 truncate">{adminUser?.email}</span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 border border-cream-200/20 px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-cream-100 hover:border-tomato-500 hover:text-tomato-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-8 lg:p-10 overflow-x-auto">
        <Outlet />
      </main>
    </div>
  );
}
