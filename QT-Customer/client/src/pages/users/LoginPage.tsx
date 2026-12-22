import React, { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { StoreLayout } from '../../components/StoreLayout';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login(identifier.trim(), password);
      const redirectPath =
        loggedInUser.role === 'admin'
          ? '/admin'
          : loggedInUser.role === 'staff'
            ? '/staff'
            : '/';
      navigate(redirectPath, { replace: true });
    } catch (err: unknown) {
      setError(
        axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Đăng nhập thất bại'
          : 'Đăng nhập thất bại'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StoreLayout>
      <div className="py-12 px-4 flex items-center justify-center bg-white">
        <div className="w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-sm p-6 sm:p-8">
          <span className="inline-block px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-semibold mb-2">
            QT Customer
          </span>
          <h1 className="text-2xl font-bold text-stone-900">Đăng nhập</h1>
          <p className="text-sm text-stone-500 mt-1 mb-6">
            Sử dụng Số điện thoại hoặc Email (nếu đã đăng ký) để truy cập tài khoản.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-amber-200 text-stone-900 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">
                Số điện thoại hoặc Email
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="VD: 0901234567 hoặc email@domain.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">
                Mật khẩu
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>

          <p className="text-sm text-stone-600 text-center mt-6">
            Chưa có tài khoản hội viên?{' '}
            <Link to="/register" className="text-orange-600 font-semibold hover:underline">
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>
    </StoreLayout>
  );
};