import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Clock,
  PackageMinus,
  Store,
  LogOut,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export interface StaffNotice {
  type: 'success' | 'error';
  text: string;
}

interface StaffLayoutProps {
  children: React.ReactNode;
  notice?: StaffNotice | null;
  onClearNotice?: () => void;
}

const STAFF_NAV_ITEMS = [
  { to: '/staff', label: 'Bán hàng POS', icon: ShoppingBag, end: true },
  { to: '/staff/shifts', label: 'Quản lý ca làm việc', icon: Clock, end: false },
  { to: '/staff/inventory', label: 'Nhập / Xuất kho', icon: PackageMinus, end: false },
];

export const StaffLayout: React.FC<StaffLayoutProps> = ({
  children,
  notice,
  onClearNotice,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dismissedNotice, setDismissedNotice] = useState<StaffNotice | null>(null);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const showBanner = Boolean(notice) && notice !== dismissedNotice;

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-800">
      <header className="bg-orange-600 text-white sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="bg-amber-400 text-stone-900 p-2 rounded-xl font-bold">
              <Store className="w-5 h-5" />
            </span>
            <div>
              <p className="font-bold text-lg leading-tight">QT Customer · Nhân viên quầy</p>
              <p className="text-xs text-orange-100">
                Thu ngân / Kho: {user?.name || 'Nhân viên'} ({user?.role})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="px-3.5 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 text-xs font-semibold transition"
            >
              Xem cửa hàng
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-500 text-stone-900 text-xs font-bold transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Đăng xuất
            </button>
          </div>
        </div>

        <nav className="bg-orange-700 border-t border-orange-500/40">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1.5 overflow-x-auto py-2 text-sm">
            {STAFF_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-semibold whitespace-nowrap transition ${
                      isActive
                        ? 'bg-amber-400 text-stone-900 shadow-xs'
                        : 'text-orange-100 hover:bg-orange-600 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      </header>

      {showBanner && notice && (
        <div className="max-w-7xl w-full mx-auto px-4 pt-4">
          <div
            className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl text-sm font-semibold ${
              notice.type === 'success'
                ? 'bg-orange-50 text-orange-800 border border-orange-200'
                : 'bg-amber-300 text-stone-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setDismissedNotice(notice);
                onClearNotice?.();
              }}
              className="cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 bg-white">{children}</main>
    </div>
  );
};