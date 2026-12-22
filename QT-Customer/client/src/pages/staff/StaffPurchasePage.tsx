import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import axiosClient from '../../api/axiosClient';
import type { Product, Supplier } from '../../types';
import { StaffLayout } from '../../components/StaffLayout';
import type { StaffNotice } from '../../components/StaffLayout';

export const StaffPurchasePage: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [notice, setNotice] = useState<StaffNotice | null>(null);

  const [supplierId, setSupplierId] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [importPrice, setImportPrice] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    const [supRes, prodRes] = await Promise.all([
      axiosClient.get('/suppliers').catch(() => ({ data: [] })),
      axiosClient.get('/products').catch(() => ({ data: [] })),
    ]);
    const sups = Array.isArray(supRes.data) ? supRes.data : supRes.data.suppliers || [];
    const prods = Array.isArray(prodRes.data) ? prodRes.data : prodRes.data.products || [];
    setSuppliers(sups);
    setProducts(prods);
    if (!supplierId && sups[0]?._id) setSupplierId(sups[0]._id);
    if (!productId && prods[0]?._id) setProductId(prods[0]._id);
  }, [supplierId, productId]);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      void loadData();
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || !productId) {
      setNotice({ type: 'error', text: 'Vui lòng chọn nhà cung cấp và sản phẩm' });
      return;
    }
    setSubmitting(true);
    try {
      await axiosClient.post('/purchase-orders', {
        supplierId,
        items: [
          {
            productId,
            quantity: Number(quantity),
            importPrice: Number(importPrice),
          },
        ],
        status: 'Completed',
      });
      setNotice({ type: 'success', text: 'Tiếp nhận nhập kho thành công, đã cộng tồn kho!' });
      loadData();
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        text: axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Nhập kho thất bại'
          : 'Nhập kho thất bại',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StaffLayout notice={notice} onClearNotice={() => setNotice(null)}>
      <div className="max-w-2xl mx-auto bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-stone-900">Tiếp nhận phiếu nhập kho</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Ghi nhận hàng nhập từ nhà cung cấp và cập nhật tồn kho sản phẩm.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Nhà cung cấp *
            </label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
            >
              {suppliers.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} — {s.phone}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Sản phẩm *</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
            >
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} (Tồn hiện tại: {p.stock})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Số lượng nhập *
              </label>
              <input
                type="number"
                required
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Giá nhập / đơn vị (đ) *
              </label>
              <input
                type="number"
                required
                min={0}
                value={importPrice}
                onChange={(e) => setImportPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm transition cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Đang lưu phiếu...' : 'Xác nhận nhập kho'}
          </button>
        </form>
      </div>
    </StaffLayout>
  );
};