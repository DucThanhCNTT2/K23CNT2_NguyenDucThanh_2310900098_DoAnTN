import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import axiosClient from '../../api/axiosClient';
import type { Product, Supplier } from '../../types';
import { StaffLayout } from '../../components/StaffLayout';
import type { StaffNotice } from '../../components/StaffLayout';

export const StaffInventoryPage: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [notice, setNotice] = useState<StaffNotice | null>(null);

  const [supplierId, setSupplierId] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [importPrice, setImportPrice] = useState('0');
  const [outProductId, setOutProductId] = useState('');
  const [outQuantity, setOutQuantity] = useState('1');
  const [outReason, setOutReason] = useState('');
  const [importSubmitting, setImportSubmitting] = useState(false);
  const [outSubmitting, setOutSubmitting] = useState(false);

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
    if (!productId && prods[0]?._id) {
      setProductId(prods[0]._id);
      const supplierRef = prods[0].supplierId;
      const detectedSupplierId =
        typeof supplierRef === 'object' && supplierRef ? supplierRef._id :
        typeof supplierRef === 'string' ? supplierRef : '';
      if (detectedSupplierId) setSupplierId(detectedSupplierId);
    }
    if (!outProductId && prods[0]?._id) setOutProductId(prods[0]._id);
  }, [supplierId, productId, outProductId]);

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
    setImportSubmitting(true);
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
      setImportSubmitting(false);
    }
  };

  const handleStockOut = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedProduct = products.find((product) => product._id === outProductId);
    const requestedQuantity = Number(outQuantity);
    if (!selectedProduct || !Number.isInteger(requestedQuantity) || requestedQuantity < 1) {
      setNotice({ type: 'error', text: 'Vui lòng chọn sản phẩm và nhập số lượng hợp lệ' });
      return;
    }
    if (requestedQuantity > selectedProduct.stock) {
      setNotice({ type: 'error', text: 'Số lượng xuất không được vượt quá tồn kho hiện tại' });
      return;
    }
    if (!outReason.trim()) {
      setNotice({ type: 'error', text: 'Vui lòng nhập lý do xuất kho' });
      return;
    }

    setOutSubmitting(true);
    try {
      await axiosClient.post('/stock-adjustments', {
        type: 'OUT',
        reason: outReason.trim(),
        items: [{ productId: outProductId, quantity: requestedQuantity }],
      });
      setOutReason('');
      setOutQuantity('1');
      setNotice({ type: 'success', text: 'Xuất kho thành công, tồn kho đã được cập nhật!' });
      await loadData();
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        text: axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Xuất kho thất bại'
          : 'Xuất kho thất bại',
      });
    } finally {
      setOutSubmitting(false);
    }
  };

  return (
    <StaffLayout notice={notice} onClearNotice={() => setNotice(null)}>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-stone-900">Quản lý nhập / xuất kho</h1>
          <p className="text-sm text-stone-500 mt-1">
            Ghi nhận hàng nhập từ nhà cung cấp hoặc sản phẩm xuất kho.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-stone-900">Tiếp nhận phiếu nhập kho</h2>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Nhà cung cấp *
              </label>
              <select
                required
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
              >
                {suppliers.map((supplier) => (
                  <option key={supplier._id} value={supplier._id}>
                    {supplier.name} — {supplier.phone}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Sản phẩm *</label>
              <select
                required
                value={productId}
                onChange={(e) => {
                  const selectedProductId = e.target.value;
                  setProductId(selectedProductId);
                  const selectedProduct = products.find((product) => product._id === selectedProductId);
                  const supplierRef = selectedProduct?.supplierId;
                  const detectedSupplierId =
                    typeof supplierRef === 'object' && supplierRef ? supplierRef._id :
                    typeof supplierRef === 'string' ? supplierRef : '';
                  if (detectedSupplierId) setSupplierId(detectedSupplierId);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
              >
                {products.map((product) => (
                  <option key={product._id} value={product._id}>
                    {product.name} (Tồn hiện tại: {product.stock})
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
              disabled={importSubmitting || !supplierId || !productId}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm transition cursor-pointer disabled:opacity-50"
            >
              {importSubmitting ? 'Đang lưu phiếu...' : 'Xác nhận nhập kho'}
            </button>
          </form>

          <form
            onSubmit={handleStockOut}
            className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-stone-900">Xuất kho</h2>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Sản phẩm *</label>
              <select
                required
                value={outProductId}
                onChange={(e) => setOutProductId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
              >
                {products.map((product) => (
                  <option key={product._id} value={product._id}>
                    {product.name} (Tồn hiện tại: {product.stock})
                  </option>
                ))}
              </select>
              {!products.length && (
                <p className="text-xs text-stone-500 mt-1">Chưa có sản phẩm để xuất kho.</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Số lượng xuất *
              </label>
              <input
                type="number"
                required
                min={1}
                max={products.find((product) => product._id === outProductId)?.stock}
                value={outQuantity}
                onChange={(e) => setOutQuantity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
              {products.find((product) => product._id === outProductId) && (
                <p className="text-xs text-stone-500 mt-1">
                  Tồn kho hiện tại: {products.find((product) => product._id === outProductId)?.stock}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Lý do xuất kho *
              </label>
              <input
                type="text"
                required
                value={outReason}
                onChange={(e) => setOutReason(e.target.value)}
                placeholder="VD: Hàng hỏng, hết hạn, xuất dùng nội bộ..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={
                outSubmitting ||
                !outProductId ||
                (products.find((product) => product._id === outProductId)?.stock ?? 0) < 1
              }
              className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {outSubmitting ? 'Đang lưu phiếu...' : 'Xác nhận xuất kho'}
            </button>
          </form>
        </div>
      </div>
    </StaffLayout>
  );
};