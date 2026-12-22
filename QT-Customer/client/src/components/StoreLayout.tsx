import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, Search, LogOut, Store, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

interface StoreLayoutProps {
  children: React.ReactNode;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

export const StoreLayout: React.FC<StoreLayoutProps> = ({
  children,
  searchQuery = '',
  onSearchChange,
}) => {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-800">
      <header className="bg-orange-600 text-white sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 font-bold text-xl tracking-tight">
            <span className="bg-amber-400 text-stone-900 p-1.5 rounded-lg">
              <Store className="w-5 h-5" />
            </span>
            <span>QT Customer</span>
          </Link>

          {onSearchChange && (
            <div className="flex-1 max-w-md min-w-[200px]">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Tìm đồ uống, snack, nhu yếu phẩm..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-white text-stone-900 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            </div>
          )}

          <nav className="flex items-center gap-2 sm:gap-3 text-sm">
            <Link
              to="/cart"
              className="relative flex items-center gap-1.5 px-3 py-2 rounded-lg bg-orange-700/80 hover:bg-orange-700 transition font-medium"
            >
              <ShoppingCart className="w-4 h-4 text-amber-300" />
              <span>Giỏ hàng</span>
              {totalItems > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 text-xs font-bold rounded-full bg-amber-400 text-stone-900">
                  {totalItems}
                </span>
              )}
            </Link>

            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-orange-700/80 hover:bg-orange-700 transition font-medium"
                  >
                    <ShieldCheck className="w-4 h-4 text-amber-300" />
                    <span>Quản trị viên</span>
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-orange-700 transition font-medium"
                >
                  <User className="w-4 h-4 text-amber-300" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="p-2 rounded-lg hover:bg-orange-700 transition text-orange-100 hover:text-white cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-500 text-stone-900 font-semibold transition"
              >
                Đăng nhập
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 bg-white">{children}</main>

      <footer className="bg-orange-700 text-orange-50 mt-12">
        <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div>
            <h3 className="font-bold text-white text-base mb-2">QT Customer</h3>
            <p className="text-orange-100/90 leading-relaxed">
              Hệ thống cửa hàng tiện ích hiện đại — giao nhanh, tích điểm hội viên và nhiều ưu đãi mỗi ngày.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-amber-300 mb-2">Hỗ trợ khách hàng</h4>
            <ul className="space-y-1 text-orange-100/90">
              <li>
                <Link to="/profile" className="hover:text-amber-300 hover:underline">
                  Thông tin cá nhân & Hội viên
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-amber-300 hover:underline">
                  Giỏ hàng & Thanh toán
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-amber-300 mb-2">Giờ mở cửa</h4>
            <p className="text-orange-100/90">Phục vụ 06:00 – 23:00 hằng ngày (kể cả cuối tuần & lễ).</p>
          </div>
        </div>
        <div className="border-t border-orange-600/80 text-center py-3 text-xs text-orange-200">
          © {new Date().getFullYear()} QT Customer. All rights reserved.
        </div>
      </footer>
    </div>
  );
};