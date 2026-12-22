import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  CreditCard,
  Banknote,
  AlertCircle,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import type { Category, Product, WorkShift } from '../../types';
import { StaffLayout } from '../../components/StaffLayout';
import type { StaffNotice } from '../../components/StaffLayout';
import { resolveProductImage, getProductPlaceholder } from '../../utils/imageFallback';

interface PosLineItem {
  product: Product;
  quantity: number;
}

const formatVND = (n: number) => `${(n || 0).toLocaleString('vi-VN')}đ`;

export const StaffPosPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [currentShift, setCurrentShift] = useState<WorkShift | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<StaffNotice | null>(null);

  const [keyword, setKeyword] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [cart, setCart] = useState<PosLineItem[]>([]);

  const [customerInput, setCustomerInput] = useState('');
  const [voucherCode, setVoucherCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Transfer'>('Cash');
  const [submitting, setSubmitting] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<{
    id: string;
    total: number;
    discount: number;
    final: number;
    method: string;
    time: string;
  } | null>(null);

  const loadPosData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, shiftRes] = await Promise.all([
        axiosClient.get('/products'),
        axiosClient.get('/categories').catch(() => ({ data: [] })),
        axiosClient.get('/work-shifts/current').catch(() => ({ data: { shift: null } })),
      ]);
      const prods = Array.isArray(prodRes.data) ? prodRes.data : prodRes.data.products || [];
      const cats = Array.isArray(catRes.data) ? catRes.data : catRes.data.categories || [];
      setProducts(prods);
      setCategories(cats);
      setCurrentShift(shiftRes.data?.shift || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      void loadPosData();
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catId =
        typeof p.categoryId === 'object' && p.categoryId ? p.categoryId._id : p.categoryId || '';
      const matchCat = selectedCategory === 'ALL' || catId === selectedCategory;
      const q = keyword.trim().toLowerCase();
      const matchKey =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q));
      return matchCat && matchKey;
    });
  }, [products, selectedCategory, keyword]);

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      setNotice({ type: 'error', text: `"${product.name}" đã hết hàng!` });
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product._id === product._id);
      if (idx >= 0) {
        const nextQty = Math.min(product.stock, prev[idx].quantity + 1);
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: nextQty };
        return copy;
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product._id !== productId) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          return { ...item, quantity: Math.min(item.product.stock, next) };
        })
        .filter(Boolean) as PosLineItem[]
    );
  };

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim()) return;
    try {
      const res = await axiosClient.post('/vouchers/validate', {
        code: voucherCode.trim().toUpperCase(),
        orderTotal: subtotal,
        ...(customerInput.trim()
          ? { customerIdentifier: customerInput.trim() }
          : {}),
      });
      const amt = Number(res.data?.discountAmount ?? 0);
      setDiscountAmount(amt);
      setNotice({
        type: 'success',
        text: `Áp dụng mã ${voucherCode.trim().toUpperCase()} giảm ${formatVND(amt)}`,
      });
    } catch (err: unknown) {
      setDiscountAmount(0);
      setNotice({
        type: 'error',
        text: axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Mã giảm giá không hợp lệ'
          : 'Mã giảm giá không hợp lệ',
      });
    }
  };

  const finalTotal = Math.max(0, subtotal - discountAmount);

  const handleCheckoutPos = async () => {
    if (cart.length === 0) {
      setNotice({ type: 'error', text: 'Vui lòng chọn ít nhất 1 sản phẩm vào hóa đơn!' });
      return;
    }
    setSubmitting(true);
    try {
      const rawCustomer = customerInput.trim();

      const res = await axiosClient.post('/orders', {
        ...(rawCustomer ? { customerIdentifier: rawCustomer } : {}),
        orderItems: cart.map((i) => ({
          productId: i.product._id,
          quantity: i.quantity,
        })),
        ...(voucherCode.trim() && discountAmount > 0
          ? { voucherCode: voucherCode.trim().toUpperCase() }
          : {}),
        paymentMethod,
        isPOS: true,
      });

      const createdOrder = res.data?.order;
      setLastReceipt({
        id: createdOrder?._id || String(Date.now()),
        total: createdOrder?.totalPrice ?? subtotal,
        discount: createdOrder?.discountAmount ?? discountAmount,
        final: createdOrder?.finalPrice ?? finalTotal,
        method: paymentMethod,
        time: new Date().toLocaleString('vi-VN'),
      });
      setCart([]);
      setVoucherCode('');
      setDiscountAmount(0);
      setCustomerInput('');
      setNotice({ type: 'success', text: 'Thanh toán hóa đơn POS thành công!' });
      loadPosData();
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        text: axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Thanh toán hóa đơn thất bại'
          : 'Thanh toán hóa đơn thất bại',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StaffLayout notice={notice} onClearNotice={() => setNotice(null)}>
      <div className="space-y-6">
        {!currentShift && !loading && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-amber-300/70 text-stone-900 text-sm">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="w-5 h-5 text-orange-700 shrink-0" />
              <span>Bạn chưa mở ca làm việc hôm nay. Nên mở ca trước khi bán hàng để đối soát tiền cuối ca.</span>
            </div>
            <Link
              to="/staff/shifts"
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-xs"
            >
              Mở ca ngay
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Cột trái (7/12): Danh mục + tìm kiếm + lưới sản phẩm POS */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Tìm sản phẩm theo tên hoặc mã vạch..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap cursor-pointer ${
                    selectedCategory === 'ALL'
                      ? 'bg-amber-400 text-stone-900'
                      : 'bg-stone-100 text-stone-700 hover:bg-orange-50'
                  }`}
                >
                  Tất cả
                </button>
                {categories.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => setSelectedCategory(c._id)}
                    className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap cursor-pointer ${
                      selectedCategory === c._id
                        ? 'bg-amber-400 text-stone-900'
                        : 'bg-stone-100 text-stone-700 hover:bg-orange-50'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-44 rounded-2xl bg-stone-100 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {filteredProducts.map((p) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => addToCart(p)}
                    disabled={p.stock <= 0}
                    className="text-left bg-white border border-stone-200 hover:border-orange-400 rounded-2xl p-3 flex flex-col justify-between transition cursor-pointer disabled:opacity-50"
                  >
                    <div className="h-28 w-full flex items-center justify-center mb-2">
                      <img
                        src={resolveProductImage(p.images, p.name)}
                        alt={p.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = getProductPlaceholder(p.name);
                        }}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-stone-900 line-clamp-2">{p.name}</p>
                      <div className="flex items-center justify-between mt-1.5">
                        <span className="font-extrabold text-orange-600 text-sm">
                          {formatVND(p.price)}
                        </span>
                        <span className="text-[11px] font-semibold text-stone-500">
                          Kho: {p.stock}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Cột phải (5/12): Hóa đơn hiện tại & Thanh toán */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4 sticky top-28">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <h1 className="font-bold text-lg text-stone-900">Hóa đơn POS ({cart.length})</h1>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCart([]);
                      setDiscountAmount(0);
                    }}
                    className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                  >
                    Xóa đơn
                  </button>
                )}
              </div>

              {cart.length === 0 ? (
                <p className="text-sm text-stone-500 py-8 text-center">
                  Nhấn vào sản phẩm bên trái để thêm vào hóa đơn.
                </p>
              ) : (
                <div className="divide-y divide-stone-100 max-h-60 overflow-y-auto">
                  {cart.map((item) => (
                    <div
                      key={item.product._id}
                      className="py-2.5 flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-stone-900 truncate">{item.product.name}</p>
                        <p className="text-xs text-orange-600 font-bold">
                          {formatVND(item.product.price * item.quantity)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQty(item.product._id, -1)}
                          className="w-7 h-7 rounded-lg border border-stone-200 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.product._id, 1)}
                          className="w-7 h-7 rounded-lg border border-stone-200 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCart((prev) => prev.filter((x) => x.product._id !== item.product._id))
                          }
                          className="p-1 text-orange-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2.5 pt-2 border-t border-stone-100 text-sm">
                <input
                  type="text"
                  value={customerInput}
                  onChange={(e) => setCustomerInput(e.target.value)}
                  placeholder="Số điện thoại hoặc Email hội viên (không bắt buộc)"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs"
                />

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                    placeholder="Mã giảm giá hội viên"
                    className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-xs uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleApplyVoucher}
                    className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Áp mã
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Cash')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      paymentMethod === 'Cash'
                        ? 'border-orange-600 bg-orange-50 text-orange-700'
                        : 'border-stone-200 text-stone-700'
                    }`}
                  >
                    <Banknote className="w-4 h-4" /> Tiền mặt
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Transfer')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      paymentMethod === 'Transfer'
                        ? 'border-orange-600 bg-orange-50 text-orange-700'
                        : 'border-stone-200 text-stone-700'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" /> Chuyển khoản
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-stone-200 text-sm">
                <div className="flex justify-between text-stone-600">
                  <span>Tạm tính</span>
                  <span>{formatVND(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-orange-600 font-semibold">
                    <span>Giảm voucher</span>
                    <span>-{formatVND(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-extrabold text-stone-900 pt-1">
                  <span>Khách thanh toán</span>
                  <span className="text-orange-600">{formatVND(finalTotal)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting || cart.length === 0}
                onClick={handleCheckoutPos}
                className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-extrabold text-sm transition cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Đang xử lý...' : 'Thanh toán hóa đơn'}
              </button>
            </div>

            {lastReceipt && (
              <div className="bg-white border border-orange-200 rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-stone-900 text-sm">
                    Hóa đơn #{lastReceipt.id.slice(-6).toUpperCase()}
                  </span>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 text-stone-900 font-bold cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> In hóa đơn
                  </button>
                </div>
                <p className="text-stone-500">{lastReceipt.time}</p>
                <p className="font-bold text-orange-600 text-sm">
                  Đã thu: {formatVND(lastReceipt.final)} ({lastReceipt.method})
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </StaffLayout>
  );
};