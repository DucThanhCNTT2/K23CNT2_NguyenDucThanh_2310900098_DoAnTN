import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, AlertTriangle, ShoppingBag } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import type { Category, Product } from '../../types';
import { StoreLayout } from '../../components/StoreLayout';
import { useCart } from '../../context/CartContext';
import { resolveProductImage, getProductPlaceholder } from '../../utils/imageFallback';

const formatVND = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

export const HomePage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const { addToCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          axiosClient.get('/products'),
          axiosClient.get('/categories').catch(() => ({ data: [] })),
        ]);
        setProducts(Array.isArray(prodRes.data) ? prodRes.data : prodRes.data.products || []);
        const categoryList = Array.isArray(catRes.data) ? catRes.data : catRes.data.categories || [];
        setCategories(
          categoryList.filter(
            (category: Category) => category.name.trim().toLowerCase() !== 'add your name in the body'
          )
        );
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catId =
        typeof p.categoryId === 'object' && p.categoryId !== null
          ? p.categoryId._id
          : p.categoryId;
      const matchCat = selectedCategory === 'all' || catId === selectedCategory;
      const matchSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const handleBuyNow = (product: Product) => {
    addToCart(product, 1);
    navigate('/checkout');
  };

  return (
    <StoreLayout searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <section className="bg-white border-b border-stone-100">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="rounded-2xl bg-linear-to-r from-orange-600 to-orange-500 text-white p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-stone-900 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                TÍCH ĐIỂM HỘI VIÊN MỖI ĐƠN HÀNG
              </span>
              <h1 className="text-2xl md:text-3xl font-bold">
                Mua sắm nhanh gọn tại QT Customer
              </h1>
              <p className="text-orange-100 text-sm md:text-base">
                Đa dạng đồ uống mát lạnh, snack, thực phẩm tiện lợi — giao hàng nhanh hoặc nhận tại quầy.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                document.getElementById('product-grid')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm transition cursor-pointer"
            >
              Khám phá sản phẩm
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pt-5 pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-orange-600 text-white'
                  : 'bg-orange-50 text-orange-700 hover:bg-orange-100'
              }`}
            >
              Tất cả danh mục
            </button>
            {categories.map((cat) => (
              <button
                type="button"
                key={cat._id}
                onClick={() => setSelectedCategory(cat._id)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat._id
                    ? 'bg-orange-600 text-white'
                    : 'bg-orange-50 text-orange-700 hover:bg-orange-100'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="product-grid" className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg md:text-xl font-bold text-stone-900">
            Sản phẩm nổi bật ({filteredProducts.length})
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="h-72 rounded-xl bg-stone-100 animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-stone-50 rounded-2xl border border-stone-200">
            <ShoppingBag className="w-10 h-10 text-stone-400 mx-auto mb-2" />
            <p className="text-stone-600 font-medium">Không tìm thấy sản phẩm phù hợp.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredProducts.map((product) => {
              const hasDiscount =
                product.originalPrice && product.originalPrice > product.price;
              const discountPercent = hasDiscount
                ? Math.round(
                    ((product.originalPrice! - product.price) / product.originalPrice!) * 100
                  )
                : 0;
              const isLowStock = product.stock > 0 && product.stock <= 5;
              const isOutOfStock = product.stock <= 0;

              return (
                <div
                  key={product._id}
                  className="bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-orange-300 hover:shadow-md transition"
                >
                  <div>
                    <Link
                      to={`/products/${product._id}`}
                      className="relative block aspect-square bg-white p-4 border-b border-stone-100"
                    >
                      {hasDiscount && (
                        <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded-md bg-amber-400 text-stone-900 text-xs font-extrabold">
                          -{discountPercent}%
                        </span>
                      )}

                      {isOutOfStock ? (
                        <span className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-300 text-stone-900 text-xs font-bold">
                          <AlertTriangle className="w-3 h-3" /> Hết hàng
                        </span>
                      ) : (
                        isLowStock && (
                          <span className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-300 text-stone-900 text-xs font-bold">
                            <AlertTriangle className="w-3 h-3" /> Còn {product.stock}
                          </span>
                        )
                      )}

                      <img
                        src={resolveProductImage(product.images, product.name)}
                        alt={product.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = getProductPlaceholder(product.name);
                        }}
                        className="w-full h-full object-contain hover:scale-105 transition"
                      />
                    </Link>

                    <div className="p-3.5">
                      <span className="inline-block text-[11px] font-semibold uppercase tracking-wide text-orange-600 bg-orange-50 px-2 py-0.5 rounded mb-1.5">
                        {typeof product.categoryId === 'object' && product.categoryId
                          ? product.categoryId.name
                          : 'Tiện ích'}
                      </span>
                      <Link
                        to={`/products/${product._id}`}
                        className="block font-semibold text-stone-900 text-sm md:text-base line-clamp-2 hover:text-orange-600 transition"
                      >
                        {product.name}
                      </Link>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-base md:text-lg font-bold text-orange-600">
                          {formatVND(product.price)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-stone-400 line-through">
                            {formatVND(product.originalPrice!)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="px-3.5 pb-3.5 pt-1 flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => addToCart(product, 1)}
                      className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-500 disabled:bg-stone-200 disabled:text-stone-400 text-stone-900 font-bold text-sm transition cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isOutOfStock ? 'Tạm hết hàng' : 'Thêm vào giỏ'}
                    </button>
                    {!isOutOfStock && (
                      <button
                        type="button"
                        onClick={() => handleBuyNow(product)}
                        className="w-full py-1.5 rounded-xl border border-orange-600 text-orange-600 hover:bg-orange-50 font-semibold text-xs transition cursor-pointer"
                      >
                        Đặt giao ngay
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </StoreLayout>
  );
};  