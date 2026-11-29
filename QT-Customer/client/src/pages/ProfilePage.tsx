import React, { useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, AlertCircle } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { StoreLayout } from '../components/StoreLayout';
import { useAuth } from '../context/AuthContext';

export const ProfilePage: React.FC = () => {
  const { user, updateLocalUser } = useAuth();
  const [name, setName] = useState(() => user?.name || '');
  const [phone, setPhone] = useState(() => user?.phone || '');
  const [email, setEmail] = useState(() => user?.email || '');
  const [address, setAddress] = useState(() => user?.address || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  if (!user) {
    return (
      <StoreLayout>
        <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
          <p className="text-stone-600">Vui lòng đăng nhập để xem và cập nhật thông tin cá nhân.</p>
          <Link
            to="/login"
            className="inline-block px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm"
          >
            Đăng nhập
          </Link>
        </div>
      </StoreLayout>
    );
  }

  const missingInfo = !user.email || !user.address;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
      };
      await axiosClient.put('/auth/profile', payload);
      updateLocalUser(payload);
      setMessage({ type: 'success', text: 'Đã lưu thông tin cá nhân thành công!' });
    } catch (err: unknown) {
      setMessage({
        type: 'error',
        text: axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Không thể lưu thông tin.'
          : 'Không thể lưu thông tin.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <StoreLayout>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-white border border-stone-200 rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-4">
            <div>
              <h1 className="text-2xl font-bold text-stone-900">Thông tin cá nhân</h1>
              <p className="text-sm text-stone-500">
                Vai trò: <span className="font-semibold text-orange-600 uppercase">{user.role}</span>
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-400/25 border border-amber-400 text-stone-900 text-sm font-bold">
              <Award className="w-4 h-4 text-orange-600" />
              <span>{user.loyaltyPoints ?? 0} điểm tích lũy</span>
            </div>
          </div>

          {missingInfo && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-300/60 text-stone-900 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-orange-700" />
              <div>
                <p className="font-bold">Thông tin cá nhân chưa đầy đủ</p>
                <p>Bạn có thể bổ sung Email hoặc Địa chỉ giao hàng mặc định bên dưới để đặt hàng nhanh hơn.</p>
              </div>
            </div>
          )}

          {message && (
            <div
              className={`flex items-center gap-2 p-3.5 rounded-xl text-sm font-medium ${
                message.type === 'success'
                  ? 'bg-orange-50 text-orange-800 border border-orange-200'
                  : 'bg-amber-200 text-stone-900'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{message.text}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">
                Họ và tên <span className="text-orange-600">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập họ và tên"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">
                Số điện thoại <span className="text-orange-600">*</span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Nhập số điện thoại"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">
                Email (nếu chưa có có thể thêm)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="VD: khachhang@email.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">
                Địa chỉ giao hàng (nếu chưa có có thể thêm)
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Số nhà, đường, phường/xã, quận/huyện..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Đang lưu...' : 'Lưu thông tin cá nhân'}
            </button>
          </form>
        </div>
      </div>
    </StoreLayout>
  );
};