import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, AlertCircle, Package, Clock } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import type { Order } from '../../types';
import { StoreLayout } from '../../components/StoreLayout';
import { useAuth } from '../../context/AuthContext';

const formatVND = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

const ORDER_STATUS_LABEL: Record<Order['orderStatus'], string> = {
  Pending: 'Chờ xác nhận',
  Processing: 'Đang chuẩn bị',
  Shipping: 'Đang giao',
  Delivered: 'Hoàn thành',
  Cancelled: 'Đã hủy',
};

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

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (!user) return;
    const fetchMyOrders = async () => {
      setLoadingOrders(true);
      try {
        const res = await axiosClient.get('/orders/my-orders');
        const list = Array.isArray(res.data) ? res.data : res.data.orders || [];
        setOrders(list);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingOrders(false);
      }
    };
    fetchMyOrders();
  }, [user]);

  if (!user) {
    return (
      <StoreLayout>
        <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
          <p className="text-stone-600">
            Vui lòng đăng nhập để xem điểm tích lũy, lịch sử đơn hàng và cập nhật thông tin cá nhân.
          </p>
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
  const points = user.loyaltyPoints ?? 0;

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
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Khối điểm tích lũy & thông tin cá nhân */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-4">
            <div>
              <h1 className="text-2xl font-bold text-stone-900">Thông tin cá nhân</h1>
              <p className="text-sm text-stone-500">
                SĐT: <span className="font-medium text-stone-700">{user.phone}</span> · Vai trò:{' '}
                <span className="font-semibold text-orange-600 uppercase">{user.role}</span>
              </p>
            </div>

            <div className="flex flex-col items-end gap-1">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 text-stone-900 text-sm font-extrabold shadow-xs">
                <Award className="w-4 h-4 text-stone-900" />
                <span>{points.toLocaleString('vi-VN')} điểm tích lũy</span>
              </div>
              <span className="text-xs text-stone-500">
                Tích lũy 1 điểm / 10.000đ đơn hàng hội viên
              </span>
            </div>
          </div>

          {missingInfo && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-300/60 text-stone-900 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-orange-700" />
              <div>
                <p className="font-bold">Thông tin cá nhân chưa đầy đủ</p>
                <p>
                  Bạn có thể bổ sung Email hoặc Địa chỉ giao hàng mặc định bên dưới để đặt hàng nhanh hơn.
                </p>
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

          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

            <div className="md:col-span-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm transition cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Đang lưu...' : 'Lưu thông tin cá nhân'}
              </button>
            </div>
          </form>
        </div>

        {/* Khối lịch sử đơn hàng */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 md:p-8 space-y-5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-4">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-orange-600" />
              <h2 className="text-xl font-bold text-stone-900">
                Lịch sử đơn hàng ({orders.length})
              </h2>
            </div>
            <Link
              to="/"
              className="text-sm font-semibold text-orange-600 hover:underline"
            >
              Tiếp tục mua sắm
            </Link>
          </div>

          {loadingOrders ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-24 rounded-xl bg-stone-100 animate-pulse" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-10 bg-stone-50 rounded-xl border border-stone-100 space-y-2">
              <p className="text-stone-600 text-sm font-medium">Bạn chưa có đơn hàng nào.</p>
              <Link
                to="/"
                className="inline-block mt-1 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 text-xs font-bold"
              >
                Khám phá sản phẩm ngay
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const earnedPreview = Math.floor((order.finalPrice || 0) / 10000);
                return (
                  <div
                    key={order._id}
                    className="border border-stone-200 rounded-xl p-4 hover:border-orange-300 transition space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm border-b border-stone-100 pb-2.5">
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-stone-900">
                          Mã đơn: #{order._id.slice(-6).toUpperCase()}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(order.createdAt).toLocaleString('vi-VN')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-300/80 text-stone-900 text-xs font-bold">
                          {ORDER_STATUS_LABEL[order.orderStatus] || order.orderStatus}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 text-xs font-semibold">
                          {order.paymentStatus === 'Paid' ? 'Đã thanh toán' : 'Chờ thanh toán'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-sm">
                      {order.orderItems?.map((item, idx) => {
                        const prodName =
                          typeof item.productId === 'object' && item.productId
                            ? item.productId.name
                            : 'Sản phẩm';
                        return (
                          <div key={idx} className="flex justify-between text-stone-700">
                            <span>
                              {item.quantity}x {prodName}
                            </span>
                            <span className="font-medium text-stone-900">
                              {formatVND(item.price * item.quantity)}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 text-sm">
                      <span className="text-xs text-stone-500">
                        {earnedPreview > 0 && user.role === 'member'
                          ? `Điểm tích lũy tương ứng: +${earnedPreview} điểm`
                          : `Hình thức: ${order.paymentMethod || 'COD'}`}
                      </span>
                      <div className="flex items-center gap-3">
                        {!!order.discountAmount && order.discountAmount > 0 && (
                          <span className="text-xs text-orange-600 font-medium">
                            Giảm {formatVND(order.discountAmount)}
                          </span>
                        )}
                        <span className="font-extrabold text-base text-orange-600">
                          {formatVND(order.finalPrice)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </StoreLayout>
  );
};