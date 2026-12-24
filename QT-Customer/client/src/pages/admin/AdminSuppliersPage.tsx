import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Trash2 } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import type { Supplier } from '../../types';
import { AdminLayout } from '../../components/AdminLayout';
import type { AdminNotice } from '../../components/AdminLayout';

const getApiErrorMessage = (err: unknown, fallback: string) =>
  axios.isAxiosError<{ message?: string }>(err)
    ? err.response?.data?.message || fallback
    : fallback;

export const AdminSuppliersPage: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [notice, setNotice] = useState<AdminNotice | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  const loadSuppliers = useCallback(async () => {
    try {
      const response = await axiosClient.get<Supplier[] | { suppliers?: Supplier[] }>('/suppliers');
      setSuppliers(
        Array.isArray(response.data) ? response.data : response.data.suppliers || [],
      );
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Không thể tải nhà cung cấp') });
    }
  }, []);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      void loadSuppliers();
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [loadSuppliers]);

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosClient.post('/suppliers', {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
      });
      setName('');
      setPhone('');
      setEmail('');
      setAddress('');
      setNotice({ type: 'success', text: 'Đã thêm nhà cung cấp!' });
      await loadSuppliers();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Thêm nhà cung cấp thất bại') });
    }
  };

  const handleDeleteSupplier = async (id: string) => {
    try {
      await axiosClient.delete(`/suppliers/${id}`);
      setNotice({ type: 'success', text: 'Đã xóa nhà cung cấp!' });
      await loadSuppliers();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Xóa nhà cung cấp thất bại') });
    }
  };

  return (
    <AdminLayout notice={notice} onClearNotice={() => setNotice(null)}>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-stone-900">Quản lý nhà cung cấp</h1>
          <p className="text-sm text-stone-500 mt-1">
            Thêm, xem và xóa thông tin các nhà cung cấp hàng hóa.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleCreateSupplier}
            className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-stone-900">Thêm nhà cung cấp</h2>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tên nhà cung cấp *"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Số điện thoại *"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Địa chỉ"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm cursor-pointer"
            >
              Thêm nhà cung cấp
            </button>
          </form>

          <section className="bg-white border border-stone-200 rounded-2xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-stone-900">
              Nhà cung cấp ({suppliers.length})
            </h2>
            <div className="divide-y divide-stone-100 max-h-[34rem] overflow-y-auto">
              {suppliers.map((supplier) => (
                <div
                  key={supplier._id}
                  className="py-3 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-900">{supplier.name}</p>
                    <p className="text-xs text-stone-500">{supplier.phone}</p>
                    {supplier.email && (
                      <p className="text-xs text-stone-500">{supplier.email}</p>
                    )}
                    {supplier.address && (
                      <p className="text-xs text-stone-500">{supplier.address}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Xóa nhà cung cấp ${supplier.name}`}
                    onClick={() => handleDeleteSupplier(supplier._id)}
                    className="shrink-0 p-1.5 text-orange-600 hover:bg-orange-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {!suppliers.length && (
                <p className="py-6 text-sm text-stone-500">Chưa có nhà cung cấp nào.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
};
