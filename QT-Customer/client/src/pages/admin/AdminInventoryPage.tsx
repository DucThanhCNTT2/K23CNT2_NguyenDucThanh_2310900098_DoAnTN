import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { Trash2 } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import type { Product, Supplier } from '../../types';
import { AdminLayout } from '../../components/AdminLayout';
import type { AdminNotice } from '../../components/AdminLayout';

const getApiErrorMessage = (err: unknown, fallback: string) =>
  axios.isAxiosError<{ message?: string }>(err)
    ? err.response?.data?.message || fallback
    : fallback;

export const AdminInventoryPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [notice, setNotice] = useState<AdminNotice | null>(null);

  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supAddress, setSupAddress] = useState('');

  const [poSupplierId, setPoSupplierId] = useState('');
  const [poProductId, setPoProductId] = useState('');
  const [poQty, setPoQty] = useState('10');
  const [poImportPrice, setPoImportPrice] = useState('0');

  const [adjType, setAdjType] = useState<'IN' | 'OUT'>('OUT');
  const [adjProductId, setAdjProductId] = useState('');
  const [adjQty, setAdjQty] = useState('1');
  const [adjReason, setAdjReason] = useState('');

  const loadData = useCallback(async () => {
    const [prodRes, supRes] = await Promise.all([
      axiosClient.get('/products').catch(() => ({ data: [] })),
      axiosClient.get('/suppliers').catch(() => ({ data: [] })),
    ]);
    const prods = Array.isArray(prodRes.data) ? prodRes.data : prodRes.data.products || [];
    const sups = Array.isArray(supRes.data) ? supRes.data : supRes.data.suppliers || [];
    setProducts(prods);
    setSuppliers(sups);
    setPoSupplierId((current) => current || sups[0]?._id || '');
    setPoProductId((current) => current || prods[0]?._id || '');
    setAdjProductId((current) => current || prods[0]?._id || '');
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadData]);

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosClient.post('/suppliers', {
        name: supName.trim(),
        phone: supPhone.trim(),
        email: supEmail.trim() || undefined,
        address: supAddress.trim() || undefined,
      });
      setSupName('');
      setSupPhone('');
      setSupEmail('');
      setSupAddress('');
      setNotice({ type: 'success', text: 'Đã thêm nhà cung cấp!' });
      loadData();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Thêm thất bại') });
    }
  };

  const handleDeleteSupplier = async (id: string) => {
    try {
      await axiosClient.delete(`/suppliers/${id}`);
      setNotice({ type: 'success', text: 'Đã xóa nhà cung cấp!' });
      loadData();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Xóa thất bại') });
    }
  };

  const handlePurchaseOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosClient.post('/purchase-orders', {
        supplierId: poSupplierId,
        items: [
          {
            productId: poProductId,
            quantity: Number(poQty),
            importPrice: Number(poImportPrice),
          },
        ],
        status: 'Completed',
      });
      setNotice({ type: 'success', text: 'Đã lập phiếu nhập kho và cộng tồn kho!' });
      loadData();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Nhập kho thất bại') });
    }
  };

  const handleAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosClient.post('/stock-adjustments', {
        type: adjType,
        reason: adjReason.trim(),
        items: [{ productId: adjProductId, quantity: Number(adjQty) }],
      });
      setAdjReason('');
      setNotice({ type: 'success', text: 'Đã điều chỉnh tồn kho!' });
      loadData();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Điều chỉnh thất bại') });
    }
  };

  return (
    <AdminLayout notice={notice} onClearNotice={() => setNotice(null)}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handlePurchaseOrder}
          className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4"
        >
          <h1 className="text-lg font-bold text-stone-900">Phiếu nhập kho</h1>
          <select
            value={poSupplierId}
            onChange={(e) => setPoSupplierId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
          >
            {suppliers.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.phone})
              </option>
            ))}
          </select>
          <select
            value={poProductId}
            onChange={(e) => setPoProductId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
          >
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} (Tồn: {p.stock})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min={1}
              required
              value={poQty}
              onChange={(e) => setPoQty(e.target.value)}
              placeholder="Số lượng"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
            <input
              type="number"
              min={0}
              required
              value={poImportPrice}
              onChange={(e) => setPoImportPrice(e.target.value)}
              placeholder="Giá nhập (đ)"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm cursor-pointer"
          >
            Xác nhận nhập kho
          </button>
        </form>

        <form
          onSubmit={handleAdjustment}
          className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-stone-900">Điều chỉnh kho</h2>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={adjType}
              onChange={(e) => setAdjType(e.target.value as 'IN' | 'OUT')}
              className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
            >
              <option value="OUT">Giảm / Xuất hủy (OUT)</option>
              <option value="IN">Tăng / Kiểm kê (IN)</option>
            </select>
            <input
              type="number"
              min={1}
              required
              value={adjQty}
              onChange={(e) => setAdjQty(e.target.value)}
              placeholder="Số lượng"
              className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <select
            value={adjProductId}
            onChange={(e) => setAdjProductId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
          >
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} (Tồn: {p.stock})
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={adjReason}
            onChange={(e) => setAdjReason(e.target.value)}
            placeholder="Lý do điều chỉnh..."
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
          />
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm cursor-pointer"
          >
            Lưu điều chỉnh
          </button>
        </form>

        <div className="lg:col-span-2 bg-white border border-stone-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <form onSubmit={handleCreateSupplier} className="space-y-3">
            <h2 className="font-bold text-base text-stone-900">Thêm nhà cung cấp</h2>
            <input
              type="text"
              required
              value={supName}
              onChange={(e) => setSupName(e.target.value)}
              placeholder="Tên nhà cung cấp *"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <input
              type="tel"
              required
              value={supPhone}
              onChange={(e) => setSupPhone(e.target.value)}
              placeholder="Số điện thoại *"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <input
              type="email"
              value={supEmail}
              onChange={(e) => setSupEmail(e.target.value)}
              placeholder="Email"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <input
              type="text"
              value={supAddress}
              onChange={(e) => setSupAddress(e.target.value)}
              placeholder="Địa chỉ"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm cursor-pointer"
            >
              Thêm nhà cung cấp
            </button>
          </form>

          <div className="space-y-2.5">
            <h2 className="font-bold text-base text-stone-900">
              Nhà cung cấp ({suppliers.length})
            </h2>
            <div className="divide-y divide-stone-100 max-h-64 overflow-y-auto">
              {suppliers.map((s) => (
                <div key={s._id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-stone-900">{s.name}</p>
                    <p className="text-xs text-stone-500">{s.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteSupplier(s._id)}
                    className="p-1.5 text-orange-600 hover:bg-orange-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};