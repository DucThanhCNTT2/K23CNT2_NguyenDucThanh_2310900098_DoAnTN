import React, { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { StoreLayout } from '../../components/StoreLayout';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

const formatVND = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

export const CheckoutPage: React.FC = () => {
  const { user, updateLocalUser } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState(() => user?.name || '');
  const [phone, setPhone] = useState(() => user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(() => user?.address || '');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'Transfer'>('COD');
  const [voucherCode, setVoucherCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [voucherMsg, setVoucherMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim()) return;
    setVoucherMsg('');
    try {
      const res = await axiosClient.post('/vouchers/validate', {
        code: voucherCode.trim(),
        orderTotal: subtotal,
        customerId: user?._id || user?.id,
      });
      setDiscountAmount(res.data.discountAmount || 0);
      setVoucherMsg(res.data.message || 'Áp dụng voucher thành công!');
    } catch (err: unknown) {
      setDiscountAmount(0);
      setVoucherMsg(
        axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Voucher không hợp lệ'
          : 'Voucher không hợp lệ'
      );
    }
  };

  const finalTotal = Math.max(0, subtotal - discountAmount);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (items.length === 0) {
      setError('Giỏ hàng trống.');
      return;
    }
    setSubmitting(true);
    try {
      await axiosClient.post('/orders', {
        customerId: user?._id || user?.id,
        orderItems: items.map((i) => ({
          productId: i.product._id,
          quantity: i.quantity,
        })),
        shippingAddress: shippingAddress.trim(),
        voucherCode: voucherCode.trim() || undefined,
        paymentMethod,
        isPOS: false,
      });

      if (user && shippingAddress.trim() && !user.address) {
        updateLocalUser({ address: shippingAddress.trim() });
      }

      clearCart();
      navigate('/');
    } catch (err: unknown) {
      setError(
        axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Thanh toán thất bại'
          : 'Thanh toán thất bại'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StoreLayout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-stone-900 mb-6">Thanh toán đơn hàng</h1>

        {items.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-3">
            <p className="text-stone-600">Không có sản phẩm nào để thanh toán.</p>
            <Link to="/" className="text-orange-600 font-semibold hover:underline">
              Về trang chủ
            </Link>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-stone-900">Thông tin giao nhận</h2>
                {user && !user.address && (
                  <Link to="/profile" className="text-xs font-semibold text-orange-600 hover:underline">
                    Cập nhật hồ sơ cá nhân →
                  </Link>
                )}
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-amber-200 text-stone-900 text-sm font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Họ tên người nhận
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Địa chỉ giao hàng
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Nhập địa chỉ nhận hàng"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">
                  Phương thức thanh toán
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('COD')}
                    className={`py-2.5 px-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                      paymentMethod === 'COD'
                        ? 'border-orange-600 bg-orange-50 text-orange-700'
                        : 'border-stone-300 text-stone-700'
                    }`}
                  >
                    Tiền mặt (COD)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Transfer')}
                    className={`py-2.5 px-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                      paymentMethod === 'Transfer'
                        ? 'border-orange-600 bg-orange-50 text-orange-700'
                        : 'border-stone-300 text-stone-700'
                    }`}
                  >
                    Chuyển khoản
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl p-6 h-fit space-y-4">
              <h2 className="text-lg font-bold text-stone-900">Đơn hàng ({items.length} món)</h2>
              <div className="space-y-2 max-h-48 overflow-y-auto text-sm">
                {items.map(({ product, quantity }) => (
                  <div key={product._id} className="flex justify-between gap-2">
                    <span className="text-stone-700 line-clamp-1">
                      {quantity}x {product.name}
                    </span>
                    <span className="font-medium text-stone-900 shrink-0">
                      {formatVND(product.price * quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-stone-100">
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Mã giảm giá (Voucher)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                    placeholder="NHAPMA"
                    className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <button
                    type="button"
                    onClick={handleApplyVoucher}
                    className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Áp dụng
                  </button>
                </div>
                {voucherMsg && (
                  <p className="text-xs text-orange-700 mt-1.5 font-medium">{voucherMsg}</p>
                )}
              </div>

              <div className="border-t border-stone-100 pt-3 space-y-1.5 text-sm">
                <div className="flex justify-between text-stone-600">
                  <span>Tạm tính</span>
                  <span>{formatVND(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-orange-600 font-medium">
                    <span>Giảm giá</span>
                    <span>-{formatVND(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold text-stone-900 pt-1">
                  <span>Thanh toán</span>
                  <span className="text-orange-600">{formatVND(finalTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm transition cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Đang đặt hàng...' : 'Xác nhận đặt hàng'}
              </button>
            </div>
          </form>
        )}
      </div>
    </StoreLayout>
  );
};