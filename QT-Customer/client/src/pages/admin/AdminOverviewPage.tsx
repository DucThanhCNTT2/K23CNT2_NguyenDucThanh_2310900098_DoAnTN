import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { AlertTriangle } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import type { Order, Product } from '../../types';
import { AdminLayout } from '../../components/AdminLayout';
import type { AdminNotice } from '../../components/AdminLayout';

const formatVND = (n: number) => `${(n || 0).toLocaleString('vi-VN')}đ`;

export const AdminOverviewPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<AdminNotice | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, prodRes] = await Promise.all([
        axiosClient.get('/orders').catch(() => ({ data: [] })),
        axiosClient.get('/products').catch(() => ({ data: [] })),
      ]);
      setOrders(Array.isArray(ordRes.data) ? ordRes.data : ordRes.data.orders || []);
      setProducts(Array.isArray(prodRes.data) ? prodRes.data : prodRes.data.products || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchData]);

  const handleUpdateOrderStatus = async (
    orderId: string,
    orderStatus: Order['orderStatus'],
    paymentStatus?: Order['paymentStatus']
  ) => {
    try {
      await axiosClient.put(`/orders/${orderId}/status`, {
        orderStatus,
        ...(paymentStatus ? { paymentStatus } : {}),
      });
      setNotice({ type: 'success', text: 'Đã cập nhật trạng thái đơn hàng!' });
      fetchData();
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        text: axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Cập nhật đơn hàng thất bại'
          : 'Cập nhật đơn hàng thất bại',
      });
    }
  };

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'Cancelled')
    .reduce((sum, o) => sum + (o.finalPrice || 0), 0);
  const lowStockCount = products.filter((p) => p.stock <= 5).length;

  return (
    <AdminLayout notice={notice} onClearNotice={() => setNotice(null)}>
      <div className="space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-stone-200 rounded-2xl p-5">
            <p className="text-xs font-semibold text-stone-500 uppercase">Doanh thu ghi nhận</p>
            <p className="text-2xl font-extrabold text-orange-600 mt-1">{formatVND(totalRevenue)}</p>
          </div>
          <div className="bg-white border border-stone-200 rounded-2xl p-5">
            <p className="text-xs font-semibold text-stone-500 uppercase">Tổng đơn hàng</p>
            <p className="text-2xl font-extrabold text-stone-900 mt-1">{orders.length}</p>
          </div>
          <div className="bg-white border border-stone-200 rounded-2xl p-5">
            <p className="text-xs font-semibold text-stone-500 uppercase">Sản phẩm đang bán</p>
            <p className="text-2xl font-extrabold text-stone-900 mt-1">{products.length}</p>
          </div>
          <div className="bg-white border border-amber-300 rounded-2xl p-5">
            <p className="text-xs font-semibold text-stone-700 uppercase flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-orange-600" /> Sắp hết hàng (≤ 5)
            </p>
            <p className="text-2xl font-extrabold text-stone-900 mt-1">{lowStockCount}</p>
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <h1 className="text-xl font-bold text-stone-900">Danh sách đơn hàng</h1>
          {loading ? (
            <div className="h-40 rounded-xl bg-stone-100 animate-pulse" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-stone-500 text-xs uppercase">
                    <th className="py-3 pr-4">Mã đơn</th>
                    <th className="py-3 px-4">Khách hàng</th>
                    <th className="py-3 px-4">Tổng tiền</th>
                    <th className="py-3 px-4">Thanh toán</th>
                    <th className="py-3 pl-4">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {orders.map((ord) => (
                    <tr key={ord._id} className="hover:bg-stone-50/70">
                      <td className="py-3 pr-4 font-bold text-stone-900">
                        #{ord._id.slice(-6).toUpperCase()}
                      </td>
                      <td className="py-3 px-4 text-stone-700">
                        {typeof ord.userId === 'object' && ord.userId
                          ? (ord.userId as { name?: string; phone?: string }).name ||
                            (ord.userId as { phone?: string }).phone
                          : 'Khách'}
                      </td>
                      <td className="py-3 px-4 font-bold text-orange-600">
                        {formatVND(ord.finalPrice)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-50 text-orange-700">
                          {ord.paymentStatus === 'Paid' ? 'Đã thanh toán' : 'Chờ thanh toán'}
                        </span>
                      </td>
                      <td className="py-3 pl-4">
                        <select
                          value={ord.orderStatus}
                          onChange={(e) =>
                            handleUpdateOrderStatus(
                              ord._id,
                              e.target.value as Order['orderStatus'],
                              e.target.value === 'Delivered' ? 'Paid' : undefined
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold bg-white"
                        >
                          <option value="Pending">Chờ xác nhận</option>
                          <option value="Processing">Đang chuẩn bị</option>
                          <option value="Shipping">Đang giao</option>
                          <option value="Delivered">Hoàn thành</option>
                          <option value="Cancelled">Đã hủy</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};