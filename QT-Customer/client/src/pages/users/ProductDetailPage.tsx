import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import type { Product } from '../../types';
import { StoreLayout } from '../../components/StoreLayout';
import { useCart } from '../../context/CartContext';
import { getProductPlaceholder } from '../../utils/imageFallback';

const formatVND = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedImage, setSelectedImage] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [addedToast, setAddedToast] = useState<boolean>(false);

  useEffect(() => {
    if (!id) return;
    const fetchProduct = async () => {
      try {
        const res = await axiosClient.get(`/products/${id}`);
        setProduct(res.data.product || res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  if (loading) {
    return (
      <StoreLayout>
        <div className="max-w-6xl mx-auto px-4 py-10">
          <div className="h-96 rounded-2xl bg-stone-100 animate-pulse" />
        </div>
      </StoreLayout>
    );
  }

  if (!product) {
    return (
      <StoreLayout>
        <div className="max-w-4xl mx-auto px-4 py-16 text-center">
          <p className="text-stone-600 mb-4">Không tìm thấy sản phẩm.</p>
          <Link to="/" className="text-orange-600 font-semibold hover:underline">
            Quay về trang chủ
          </Link>
        </div>
      </StoreLayout>
    );
  }

  const validImages = (product.images || []).filter((url) => {
    if (!url) return false;
    const trimmed = url.trim();
    return (
      trimmed.startsWith('/images/') ||
      (trimmed.startsWith('http') && trimmed.includes('.') && !trimmed.includes('example.com')) ||
      (trimmed.startsWith('data:image/') && trimmed !== 'data:image/jpeg;base64')
    );
  });
  const images = validImages.length > 0 ? validImages : [getProductPlaceholder(product.name)];

  const hasDiscount =
    product.originalPrice && product.originalPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
    : 0;
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;

  const handleAdd = () => {
    addToCart(product, quantity);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2000);
  };

  const handleOrderNow = () => {
    addToCart(product, quantity);
    navigate('/checkout');
  };

  return (
    <StoreLayout>
      <div className="max-w-6xl mx-auto px-4 py-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-600 hover:text-orange-700 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Tiếp tục mua sắm
        </Link>

        <div className="bg-white border border-stone-200 rounded-2xl p-5 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <div className="relative aspect-square rounded-2xl border border-stone-100 bg-white flex items-center justify-center p-6">
              {hasDiscount && (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-amber-400 text-stone-900 text-xs font-extrabold">
                  Giảm {discountPercent}%
                </span>
              )}
              <img
                src={images[selectedImage]}
                alt={product.name}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = getProductPlaceholder(product.name);
                }}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            {images.length > 1 && (
              <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => setSelectedImage(idx)}
                    className={`w-16 h-16 rounded-xl border p-1.5 bg-white cursor-pointer ${
                      selectedImage === idx
                        ? 'border-orange-600 ring-2 ring-orange-200'
                        : 'border-stone-200'
                    }`}
                  >
                    <img
                      src={img}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getProductPlaceholder(product.name);
                      }}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="inline-block px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-semibold">
                {typeof product.categoryId === 'object' && product.categoryId
                  ? product.categoryId.name
                  : 'Sản phẩm QT Customer'}
              </span>

              <h1 className="text-2xl md:text-3xl font-bold text-stone-900">
                {product.name}
              </h1>

              <div className="flex items-baseline gap-3">
                <span className="text-2xl md:text-3xl font-extrabold text-orange-600">
                  {formatVND(product.price)}
                </span>
                {hasDiscount && (
                  <span className="text-base text-stone-400 line-through">
                    {formatVND(product.originalPrice!)}
                  </span>
                )}
              </div>

              <div className="pt-1">
                {isOutOfStock ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-300 text-stone-900 text-sm font-bold">
                    <AlertTriangle className="w-4 h-4" />
                    Sản phẩm hiện đã hết hàng
                  </div>
                ) : isLowStock ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-300 text-stone-900 text-sm font-bold">
                    <AlertTriangle className="w-4 h-4" />
                    Sắp hết hàng — chỉ còn {product.stock} sản phẩm
                  </div>
                ) : (
                  <p className="text-sm text-stone-600">
                    Tình trạng: <strong className="text-stone-900">Còn {product.stock} sản phẩm</strong>
                  </p>
                )}
              </div>

              {product.description && (
                <div className="border-t border-stone-100 pt-4">
                  <h2 className="text-sm font-bold text-stone-900 mb-1.5">Mô tả sản phẩm</h2>
                  <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-line">
                    {product.description}
                  </p>
                </div>
              )}
            </div>

            {!isOutOfStock && (
              <div className="space-y-4 border-t border-stone-100 pt-5">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-stone-700">Số lượng:</span>
                  <div className="inline-flex items-center border border-stone-300 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="p-2.5 hover:bg-stone-100 text-stone-700 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-4 font-semibold text-sm">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                      className="p-2.5 hover:bg-stone-100 text-stone-700 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {addedToast && (
                  <div className="flex items-center gap-2 text-sm text-orange-700 bg-orange-50 px-3 py-2 rounded-xl">
                    <CheckCircle2 className="w-4 h-4 text-orange-600" />
                    Đã thêm sản phẩm vào giỏ hàng!
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleAdd}
                    className="py-3 px-5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm transition cursor-pointer"
                  >
                    Thêm vào giỏ
                  </button>
                  <button
                    type="button"
                    onClick={handleOrderNow}
                    className="py-3 px-5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm transition cursor-pointer"
                  >
                    Đặt giao ngay
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </StoreLayout>
  );
};