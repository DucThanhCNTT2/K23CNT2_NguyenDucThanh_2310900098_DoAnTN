import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, ShoppingBag } from 'lucide-react';
import { StoreLayout } from '../../components/StoreLayout';
import { useCart } from '../../context/CartContext';
import { resolveProductImage, getProductPlaceholder } from '../../utils/imageFallback';

const formatVND = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

export const CartPage: React.FC = () => {
  const { items, subtotal, updateQuantity, removeFromCart } = useCart();
  const navigate = useNavigate();

  return (
    <StoreLayout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-stone-900 mb-6">Giỏ hàng của bạn</h1>

        {items.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center space-y-4">
            <ShoppingBag className="w-12 h-12 text-stone-300 mx-auto" />
            <p className="text-stone-600">Giỏ hàng hiện đang trống.</p>
            <Link
              to="/"
              className="inline-block px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm"
            >
              Mua sắm ngay
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              {items.map(({ product, quantity }) => (
                <div
                  key={product._id}
                  className="bg-white border border-stone-200 rounded-2xl p-4 flex items-center gap-4"
                >
                  <img
                    src={resolveProductImage(product.images, product.name)}
                    alt={product.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getProductPlaceholder(product.name);
                    }}
                    className="w-20 h-20 object-contain rounded-xl border border-stone-100 p-1 bg-white"
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/products/${product._id}`}
                      className="font-semibold text-stone-900 hover:text-orange-600 line-clamp-1"
                    >
                      {product.name}
                    </Link>
                    <p className="text-sm font-bold text-orange-600 mt-1">
                      {formatVND(product.price)}
                    </p>
                    {product.stock <= 5 && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-amber-300 text-stone-900 text-[11px] font-bold">
                        Chỉ còn {product.stock} sp
                      </span>
                    )}
                  </div>

                  <div className="flex items-center border border-stone-300 rounded-xl">
                    <button
                      type="button"
                      onClick={() => updateQuantity(product._id, quantity - 1)}
                      className="p-2 hover:bg-stone-100 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-semibold">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(product._id, quantity + 1)}
                      className="p-2 hover:bg-stone-100 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(product._id)}
                    className="p-2 text-stone-400 hover:text-orange-600 cursor-pointer"
                    title="Xóa"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl p-6 h-fit space-y-4">
              <h2 className="text-lg font-bold text-stone-900">Tóm tắt đơn hàng</h2>
              <div className="flex justify-between text-sm text-stone-600">
                <span>Tạm tính</span>
                <span className="font-semibold text-stone-900">{formatVND(subtotal)}</span>
              </div>
              <div className="border-t border-stone-100 pt-3 flex justify-between text-base font-bold">
                <span>Tổng cộng</span>
                <span className="text-orange-600">{formatVND(subtotal)}</span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm transition cursor-pointer"
              >
                Tiến hành thanh toán
              </button>
            </div>
          </div>
        )}
      </div>
    </StoreLayout>
  );
};