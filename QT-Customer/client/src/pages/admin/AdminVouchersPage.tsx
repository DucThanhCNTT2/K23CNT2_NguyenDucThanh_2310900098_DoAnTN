import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { Edit3, Trash2 } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import type { Voucher } from '../../types';
import { AdminLayout } from '../../components/AdminLayout';
import type { AdminNotice } from '../../components/AdminLayout';

const formatVND = (n: number) => `${(n || 0).toLocaleString('vi-VN')}đ`;
const getApiErrorMessage = (err: unknown, fallback: string) =>
  axios.isAxiosError<{ message?: string }>(err)
    ? err.response?.data?.message || fallback
    : fallback;

export const AdminVouchersPage: React.FC = () => {
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [notice, setNotice] = useState<AdminNotice | null>(null);

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('fixed');
  const [discountValue, setDiscountValue] = useState('15000');
  const [minOrderValue, setMinOrderValue] = useState('50000');
  const [usageLimit, setUsageLimit] = useState('100');
  const [days, setDays] = useState('30');
  const [targetRole, setTargetRole] = useState<'all' | 'member'>('all');
  const [isActive, setIsActive] = useState(true);
  const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
  const [editCode, setEditCode] = useState('');
  const [editDiscountType, setEditDiscountType] = useState<'fixed' | 'percentage'>('fixed');
  const [editDiscountValue, setEditDiscountValue] = useState('');
  const [editMinOrderValue, setEditMinOrderValue] = useState('0');
  const [editUsageLimit, setEditUsageLimit] = useState('100');
  const [editTargetRole, setEditTargetRole] = useState<'all' | 'member'>('all');
  const [editIsActive, setEditIsActive] = useState(true);
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');

  const loadVouchers = useCallback(async () => {
    const res = await axiosClient.get('/vouchers').catch(() => ({ data: [] }));
    setVouchers(Array.isArray(res.data) ? res.data : res.data.vouchers || []);
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadVouchers();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadVouchers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosClient.post('/vouchers', {
        code: code.trim().toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
        minOrderValue: Number(minOrderValue),
        usageLimit: Number(usageLimit),
        targetRole,
        startDate: new Date(),
        endDate: new Date(Date.now() + Number(days || 30) * 86400000),
        isActive,
      });
      setCode('');
      setTargetRole('all');
      setIsActive(true);
      setNotice({ type: 'success', text: 'Đã tạo voucher!' });
      loadVouchers();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Tạo voucher thất bại') });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await axiosClient.delete(`/vouchers/${id}`);
      setNotice({ type: 'success', text: 'Đã xóa voucher!' });
      loadVouchers();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Xóa voucher thất bại') });
    }
  };

  const toDateInputValue = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
  };

  const handleEdit = (voucher: Voucher) => {
    setEditingVoucher(voucher);
    setEditCode(voucher.code);
    setEditDiscountType(voucher.discountType);
    setEditDiscountValue(String(voucher.discountValue));
    setEditMinOrderValue(String(voucher.minOrderValue));
    setEditUsageLimit(String(voucher.usageLimit));
    setEditTargetRole(voucher.targetRole === 'member' ? 'member' : 'all');
    setEditIsActive(voucher.isActive);
    setEditStartDate(toDateInputValue(voucher.startDate));
    setEditEndDate(toDateInputValue(voucher.endDate));
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVoucher) return;

    const startDate = new Date(editStartDate);
    const endDate = new Date(editEndDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      setNotice({ type: 'error', text: 'Ngày kết thúc phải sau ngày bắt đầu!' });
      return;
    }

    try {
      await axiosClient.put(`/vouchers/${editingVoucher._id}`, {
        code: editCode.trim().toUpperCase(),
        discountType: editDiscountType,
        discountValue: Number(editDiscountValue),
        minOrderValue: Number(editMinOrderValue),
        usageLimit: Number(editUsageLimit),
        targetRole: editTargetRole,
        isActive: editIsActive,
        startDate,
        endDate,
      });
      setEditingVoucher(null);
      setNotice({ type: 'success', text: 'Đã cập nhật voucher!' });
      await loadVouchers();
    } catch (err: unknown) {
      setNotice({ type: 'error', text: getApiErrorMessage(err, 'Cập nhật voucher thất bại') });
    }
  };

  return (
    <AdminLayout notice={notice} onClearNotice={() => setNotice(null)}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleCreate}
          className="bg-white border border-stone-200 rounded-2xl p-6 space-y-3.5 h-fit"
        >
          <h1 className="font-bold text-lg text-stone-900">Tạo Voucher</h1>
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-stone-700">
              Mã voucher <span className="text-orange-600">*</span>
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ví dụ: WELCOME"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm uppercase"
            />
            <p className="text-xs text-stone-500">Mã khách hàng nhập khi thanh toán.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-stone-700">Đối tượng sử dụng</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value as 'all' | 'member')}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
              >
                <option value="all">Tất cả khách hàng</option>
                <option value="member">Chỉ hội viên</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-stone-700">Trạng thái</label>
              <label className="flex items-center gap-2 h-[38px] px-3 rounded-xl border border-stone-300 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-orange-600"
                />
                {isActive ? 'Đang hoạt động' : 'Đã vô hiệu hóa'}
              </label>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-stone-700">Cách giảm giá</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'fixed' | 'percentage')}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
              >
                <option value="fixed">Giảm số tiền cố định (đ)</option>
                <option value="percentage">Giảm theo phần trăm (%)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-stone-700">
                Giá trị giảm <span className="text-orange-600">*</span>
              </label>
              <input
                type="number"
                required
                min={1}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={discountType === 'fixed' ? 'Ví dụ: 15000' : 'Ví dụ: 10'}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
              <p className="text-xs text-stone-500">
                {discountType === 'fixed'
                  ? 'Nhập số tiền giảm, đơn vị: đồng.'
                  : 'Nhập phần trăm giảm, ví dụ 10 = giảm 10%.'}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-stone-700">Giá trị đơn tối thiểu</label>
              <input
                type="number"
                min={0}
                value={minOrderValue}
                onChange={(e) => setMinOrderValue(e.target.value)}
                placeholder="Ví dụ: 50000"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
              <p className="text-xs text-stone-500">Đơn hàng phải đạt ít nhất số tiền này.</p>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-stone-700">Giới hạn lượt sử dụng</label>
              <input
                type="number"
                min={1}
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                placeholder="Ví dụ: 100"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
              <p className="text-xs text-stone-500">Số lần voucher được dùng trên toàn hệ thống.</p>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-stone-700">Thời hạn sử dụng</label>
            <input
              type="number"
              min={1}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              placeholder="Ví dụ: 30"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <p className="text-xs text-stone-500">Voucher tự hết hạn sau số ngày này kể từ hôm nay.</p>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm cursor-pointer"
          >
            Tạo voucher
          </button>
        </form>

        <div className="lg:col-span-2 bg-white border border-stone-200 rounded-2xl p-6 space-y-3">
          <h2 className="font-bold text-lg text-stone-900">Danh sách Voucher ({vouchers.length})</h2>
          <div className="divide-y divide-stone-100">
            {vouchers.map((v) => (
              <div key={v._id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div>
                  <span className="px-2.5 py-0.5 rounded-md bg-amber-300 text-stone-900 font-extrabold text-xs">
                    {v.code}
                  </span>
                  <span className="ml-2.5 font-semibold text-stone-900">
                    {v.discountType === 'fixed'
                      ? `Giảm ${formatVND(v.discountValue)}`
                      : `Giảm ${v.discountValue}%`}
                  </span>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Đơn tối thiểu: {formatVND(v.minOrderValue)} · Đã dùng: {v.usedCount}/
                    {v.usageLimit}
                  </p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[11px] font-semibold text-stone-600">
                      {v.targetRole === 'member' ? 'Chỉ hội viên' : 'Tất cả khách hàng'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        v.isActive
                          ? 'bg-green-100 text-green-700'
                          : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {v.isActive ? 'Đang hoạt động' : 'Vô hiệu hóa'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(v)}
                    className="p-2 text-stone-700 hover:bg-stone-100 rounded-lg cursor-pointer"
                    aria-label={`Chỉnh sửa voucher ${v.code}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(v._id)}
                    className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg cursor-pointer"
                    aria-label={`Xóa voucher ${v.code}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {editingVoucher && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
          role="dialog"
          aria-modal="true"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setEditingVoucher(null);
          }}
        >
          <form
            onSubmit={handleUpdate}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg text-stone-900">Chỉnh sửa voucher</h2>
              <button
                type="button"
                onClick={() => setEditingVoucher(null)}
                className="w-8 h-8 rounded-lg border border-stone-200 text-stone-600 cursor-pointer"
                aria-label="Đóng"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-stone-700">Mã voucher</label>
                <input
                  type="text"
                  required
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm uppercase"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-stone-700">Đối tượng sử dụng</label>
                <select
                  value={editTargetRole}
                  onChange={(e) => setEditTargetRole(e.target.value as 'all' | 'member')}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
                >
                  <option value="all">Tất cả khách hàng</option>
                  <option value="member">Chỉ hội viên</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-stone-700">Cách giảm giá</label>
                <select
                  value={editDiscountType}
                  onChange={(e) => setEditDiscountType(e.target.value as 'fixed' | 'percentage')}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
                >
                  <option value="fixed">Giảm số tiền cố định</option>
                  <option value="percentage">Giảm theo phần trăm</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-stone-700">Giá trị giảm</label>
                <input
                  type="number"
                  required
                  min={editDiscountType === 'fixed' ? 1 : 0}
                  max={editDiscountType === 'percentage' ? 100 : undefined}
                  value={editDiscountValue}
                  onChange={(e) => setEditDiscountValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-stone-700">Đơn tối thiểu</label>
                <input
                  type="number"
                  min={0}
                  value={editMinOrderValue}
                  onChange={(e) => setEditMinOrderValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-stone-700">Giới hạn lượt dùng</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={editUsageLimit}
                  onChange={(e) => setEditUsageLimit(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-stone-700">Ngày bắt đầu</label>
                <input
                  type="datetime-local"
                  required
                  value={editStartDate}
                  onChange={(e) => setEditStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-stone-700">Ngày kết thúc</label>
                <input
                  type="datetime-local"
                  required
                  value={editEndDate}
                  onChange={(e) => setEditEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-stone-300 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={editIsActive}
                onChange={(e) => setEditIsActive(e.target.checked)}
                className="accent-orange-600"
              />
              {editIsActive ? 'Voucher đang hoạt động' : 'Voucher đã vô hiệu hóa'}
            </label>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm cursor-pointer"
            >
              Lưu thay đổi
            </button>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};