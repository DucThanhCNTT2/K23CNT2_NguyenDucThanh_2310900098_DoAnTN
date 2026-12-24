import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import axiosClient from '../../api/axiosClient';
import type { Product, Supplier } from '../../types';
import { AdminLayout } from '../../components/AdminLayout';
import type { AdminNotice } from '../../components/AdminLayout';

type ProductReference = { _id: string; name: string } | string | null;
type PersonReference = { name?: string } | string | null;

interface InventoryLine {
  productId: ProductReference;
  quantity: number;
}

interface PurchaseOrderRecord {
  _id: string;
  createdAt: string;
  supplierId: PersonReference;
  staffId: PersonReference;
  items: InventoryLine[];
  totalAmount: number;
}

interface StockAdjustmentRecord {
  _id: string;
  createdAt: string;
  staffId: PersonReference;
  items: InventoryLine[];
  reason: string;
  type: 'IN' | 'OUT';
}

interface SalesOrderRecord {
  _id: string;
  createdAt: string;
  updatedAt: string;
  orderStatus: string;
  orderItems: InventoryLine[];
  totalPrice: number;
}

interface InventoryHistoryRow {
  id: string;
  createdAt: string;
  type: string;
  staff: string;
  description: string;
  items: InventoryLine[];
  totalAmount?: number;
}

const getApiErrorMessage = (err: unknown, fallback: string) =>
  axios.isAxiosError<{ message?: string }>(err)
    ? err.response?.data?.message || fallback
    : fallback;

const getReferenceName = (reference: PersonReference) =>
  typeof reference === 'string' ? reference : reference?.name || '—';

export const AdminInventoryPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderRecord[]>([]);
  const [adjustments, setAdjustments] = useState<StockAdjustmentRecord[]>([]);
  const [orders, setOrders] = useState<SalesOrderRecord[]>([]);
  const [notice, setNotice] = useState<AdminNotice | null>(null);

  const [poSupplierId, setPoSupplierId] = useState('');
  const [poProductId, setPoProductId] = useState('');
  const [poQty, setPoQty] = useState('10');
  const [poImportPrice, setPoImportPrice] = useState('0');

  const [adjType, setAdjType] = useState<'IN' | 'OUT'>('OUT');
  const [adjProductId, setAdjProductId] = useState('');
  const [adjQty, setAdjQty] = useState('1');
  const [adjReason, setAdjReason] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [prodRes, supRes, purchaseRes, adjustmentRes, orderRes] = await Promise.all([
        axiosClient.get<Product[] | { products?: Product[] }>('/products'),
        axiosClient.get<Supplier[] | { suppliers?: Supplier[] }>('/suppliers'),
        axiosClient.get<PurchaseOrderRecord[]>('/purchase-orders'),
        axiosClient.get<StockAdjustmentRecord[]>('/stock-adjustments'),
        axiosClient.get<SalesOrderRecord[]>('/orders'),
      ]);
      const prods = Array.isArray(prodRes.data) ? prodRes.data : prodRes.data.products || [];
      const sups = Array.isArray(supRes.data) ? supRes.data : supRes.data.suppliers || [];
      setProducts(prods);
      setSuppliers(sups);
      setPurchaseOrders(purchaseRes.data);
      setAdjustments(adjustmentRes.data);
      setOrders(orderRes.data);
      const firstProductSupplier = prods[0]?.supplierId;
      const firstDetectedSupplierId =
        typeof firstProductSupplier === 'object' && firstProductSupplier
          ? firstProductSupplier._id
          : typeof firstProductSupplier === 'string'
            ? firstProductSupplier
            : '';
      setPoSupplierId((current) => firstDetectedSupplierId || current || sups[0]?._id || '');
      setPoProductId((current) => current || prods[0]?._id || '');
      setAdjProductId((current) => current || prods[0]?._id || '');
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Không thể tải dữ liệu kho') });
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadData]);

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
      await loadData();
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
      await loadData();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Điều chỉnh thất bại') });
    }
  };

  const history: InventoryHistoryRow[] = [
    ...purchaseOrders.map((order) => ({
      id: `purchase-${order._id}`,
      createdAt: order.createdAt,
      type: 'Nhập kho',
      staff: getReferenceName(order.staffId),
      description: `Nhà cung cấp: ${getReferenceName(order.supplierId)}`,
      items: order.items,
      totalAmount: order.totalAmount,
    })),
    ...adjustments.map((adjustment) => ({
      id: `adjustment-${adjustment._id}`,
      createdAt: adjustment.createdAt,
      type: adjustment.type === 'OUT' ? 'Xuất kho' : 'Điều chỉnh tăng',
      staff: getReferenceName(adjustment.staffId),
      description: adjustment.reason,
      items: adjustment.items,
    })),
    ...orders.flatMap((order) => {
      const entries: InventoryHistoryRow[] = [
        {
          id: `sale-${order._id}`,
          createdAt: order.createdAt,
          type: 'Xuất bán',
          staff: '—',
          description: `Đơn hàng #${order._id} · ${order.orderStatus}`,
          items: order.orderItems,
          totalAmount: order.totalPrice,
        },
      ];
      if (order.orderStatus === 'Cancelled') {
        entries.push({
          id: `restock-${order._id}`,
          createdAt: order.updatedAt,
          type: 'Hoàn kho',
          staff: '—',
          description: `Hoàn tồn kho do hủy đơn #${order._id}`,
          items: order.orderItems,
        });
      }
      return entries;
    }),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <AdminLayout notice={notice} onClearNotice={() => setNotice(null)}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handlePurchaseOrder}
          className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4"
        >
          <h1 className="text-lg font-bold text-stone-900">Phiếu nhập kho</h1>
          <select
            required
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
            required
            value={poProductId}
            onChange={(e) => {
              const selectedProductId = e.target.value;
              setPoProductId(selectedProductId);
              const selectedProduct = products.find((product) => product._id === selectedProductId);
              const supplierRef = selectedProduct?.supplierId;
              const detectedSupplierId =
                typeof supplierRef === 'object' && supplierRef ? supplierRef._id :
                typeof supplierRef === 'string' ? supplierRef : '';
              if (detectedSupplierId) setPoSupplierId(detectedSupplierId);
            }}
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
            disabled={!poSupplierId || !poProductId}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm cursor-pointer disabled:opacity-50"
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
            disabled={!adjProductId}
            className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm cursor-pointer disabled:opacity-50"
          >
            Lưu điều chỉnh
          </button>
        </form>

        <section className="lg:col-span-2 bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-stone-900">Lịch sử nhập / xuất kho</h2>
            <p className="text-xs text-stone-500 mt-1">
              Gồm phiếu nhập, điều chỉnh kho, đơn hàng bán ra và hàng hoàn kho khi hủy đơn.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 text-xs uppercase">
                  <th className="py-3 pr-4">Thời gian</th>
                  <th className="py-3 px-4">Loại phiếu</th>
                  <th className="py-3 px-4">Sản phẩm / số lượng</th>
                  <th className="py-3 px-4">Người thực hiện</th>
                  <th className="py-3 px-4">Thông tin</th>
                  <th className="py-3 pl-4 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {history.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="py-3 pr-4 whitespace-nowrap text-stone-600">
                      {new Date(entry.createdAt).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          entry.type === 'Nhập kho'
                            || entry.type === 'Hoàn kho'
                            ? 'bg-green-50 text-green-700'
                            : entry.type === 'Xuất kho' || entry.type === 'Xuất bán'
                              ? 'bg-orange-50 text-orange-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {entry.type}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {entry.items.map((item, index) => {
                        const productName =
                          typeof item.productId === 'string'
                            ? products.find((product) => product._id === item.productId)?.name ||
                              'Sản phẩm'
                            : item.productId?.name || 'Sản phẩm';
                        return (
                          <p key={`${entry.id}-${index}`} className="text-stone-700">
                            {productName} × {item.quantity}
                          </p>
                        );
                      })}
                    </td>
                    <td className="py-3 px-4 text-stone-700">{entry.staff}</td>
                    <td className="py-3 px-4 text-stone-600">{entry.description}</td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap text-stone-700">
                      {entry.totalAmount !== undefined
                        ? `${entry.totalAmount.toLocaleString('vi-VN')}đ`
                        : '—'}
                    </td>
                  </tr>
                ))}
                {!history.length && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-stone-500">
                      Chưa có lịch sử nhập / xuất kho.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};