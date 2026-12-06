import React, { useState } from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  KanbanSquare,
  Users,
  CreditCard,
  PackageSearch,
  Settings,
  UserCog,
  LogOut,
  Store,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { useAdminAuth } from './auth';
import { ROLE_LABELS } from './adminTypes';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/leads', label: 'Leads & CRM', icon: KanbanSquare },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/services', label: 'Catalogue', icon: PackageSearch },
  { to: '/admin/team', label: 'Team', icon: UserCog, adminOnly: true },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleNav = NAV.filter(
    (item) => !item.adminOnly || (user && (user.role === 'owner' || user.role === 'admin')),
  );

  const handleLogout = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F7F8F4] flex flex-col lg:flex-row">
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#153F2D] text-white border-b border-white/10">
        <Link to="/" aria-label="ServiceLane Home" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
          <div className="w-7 h-7 rounded-lg bg-[#F5C542] flex items-center justify-center text-[#153F2D]">
            <Store className="w-4 h-4" />
          </div>
          <span className="text-sm font-bold">ServiceLane Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          aria-label={sidebarOpen ? 'Close admin navigation' : 'Open admin navigation'}
          className="p-2 rounded-lg hover:bg-white/10"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`w-60 shrink-0 bg-[#153F2D] text-white flex flex-col fixed inset-y-0 left-0 z-30 transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 py-5 border-b border-white/10">
          <Link to="/" aria-label="ServiceLane Home" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-[#F5C542] flex items-center justify-center text-[#153F2D] group-hover:scale-105 transition-transform">
              <Store className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold">ServiceLane</p>
              <p className="text-[10px] text-[#9FBBA9]">Admin Console</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors ${
                  isActive ? 'bg-white/15 text-white' : 'text-[#B9CFC2] hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-4 py-4 border-t border-white/10">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-xs font-bold">
              {user?.name?.charAt(0) ?? 'A'}
            </div>
            <div className="min-w-0 leading-tight">
              <p className="text-[13px] font-semibold truncate">{user?.name}</p>
              <p className="text-[10px] text-[#9FBBA9]">{user ? ROLE_LABELS[user.role] : ''}</p>
            </div>
          </div>
          <Link
            to="/"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] font-medium text-[#B9CFC2] hover:bg-white/10 hover:text-white transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            View storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] font-medium text-[#B9CFC2] hover:bg-white/10 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 lg:ml-60 min-w-0">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};