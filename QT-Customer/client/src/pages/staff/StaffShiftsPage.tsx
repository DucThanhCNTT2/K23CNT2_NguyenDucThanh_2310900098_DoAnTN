import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import axiosClient from '../../api/axiosClient';
import type { WorkShift } from '../../types';
import { StaffLayout } from '../../components/StaffLayout';
import type { StaffNotice } from '../../components/StaffLayout';

const formatVND = (n: number) => `${(n || 0).toLocaleString('vi-VN')}đ`;

export const StaffShiftsPage: React.FC = () => {
  const [currentShift, setCurrentShift] = useState<WorkShift | null>(null);
  const [shifts, setShifts] = useState<WorkShift[]>([]);
  const [notice, setNotice] = useState<StaffNotice | null>(null);

  const [startCash, setStartCash] = useState('500000');
  const [openNote, setOpenNote] = useState('');

  const [actualCash, setActualCash] = useState('');
  const [closeNote, setCloseNote] = useState('');
  const [lastDiff, setLastDiff] = useState<number | null>(null);

  const loadShifts = useCallback(async () => {
    const [curRes, listRes] = await Promise.all([
      axiosClient.get('/work-shifts/current').catch(() => ({ data: { shift: null } })),
      axiosClient.get('/work-shifts').catch(() => ({ data: [] })),
    ]);
    setCurrentShift(curRes.data?.shift || null);
    setShifts(Array.isArray(listRes.data) ? listRes.data : listRes.data.shifts || []);
  }, []);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      void loadShifts();
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [loadShifts]);

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosClient.post('/work-shifts/open', {
        startCash: Number(startCash),
        note: openNote.trim() || undefined,
      });
      setOpenNote('');
      setLastDiff(null);
      setNotice({ type: 'success', text: 'Mở ca làm việc thành công!' });
      loadShifts();
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        text: axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Mở ca thất bại'
          : 'Mở ca thất bại',
      });
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentShift) return;
    try {
      const res = await axiosClient.put(`/work-shifts/${currentShift._id}/close`, {
        actualCash: Number(actualCash),
        note: closeNote.trim() || undefined,
      });
      if (typeof res.data?.difference === 'number') {
        setLastDiff(res.data.difference);
      }
      setActualCash('');
      setCloseNote('');
      setNotice({ type: 'success', text: 'Chốt ca làm việc thành công!' });
      loadShifts();
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        text: axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Chốt ca thất bại'
          : 'Chốt ca thất bại',
      });
    }
  };

  return (
    <StaffLayout notice={notice} onClearNotice={() => setNotice(null)}>
      <div className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Mở ca */}
          <form
            onSubmit={handleOpenShift}
            className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4"
          >
            <h1 className="text-lg font-bold text-stone-900">Mở ca đầu ngày</h1>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Tiền mặt đầu ca (đ) *
              </label>
              <input
                type="number"
                required
                min={0}
                value={startCash}
                onChange={(e) => setStartCash(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Ghi chú mở ca
              </label>
              <input
                type="text"
                value={openNote}
                onChange={(e) => setOpenNote(e.target.value)}
                placeholder="VD: Ca sáng kiểm két đủ tiền lẻ"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={Boolean(currentShift)}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm transition cursor-pointer disabled:opacity-50"
            >
              {currentShift ? 'Đang có ca mở — cần chốt ca trước' : 'Xác nhận mở ca'}
            </button>
          </form>

          {/* Chốt ca */}
          <form
            onSubmit={handleCloseShift}
            className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-stone-900">Chốt ca & đối soát két tiền</h2>
            {currentShift ? (
              <>
                <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 text-xs space-y-1">
                  <p className="font-bold text-orange-800">Ca đang mở từ:</p>
                  <p className="text-stone-700">
                    {new Date(currentShift.startTime).toLocaleString('vi-VN')} · Tiền đầu ca:{' '}
                    <strong className="text-stone-900">{formatVND(currentShift.startCash)}</strong>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Tiền mặt thực tế đếm được trong két (đ) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={actualCash}
                    onChange={(e) => setActualCash(e.target.value)}
                    placeholder="Nhập tổng tiền mặt thực tế"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Ghi chú đối soát
                  </label>
                  <input
                    type="text"
                    value={closeNote}
                    onChange={(e) => setCloseNote(e.target.value)}
                    placeholder="Ghi chú nếu thừa/thiếu tiền..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm transition cursor-pointer"
                >
                  Chốt ca làm việc
                </button>
              </>
            ) : (
              <p className="text-sm text-stone-500 py-6">
                Hiện không có ca làm việc nào đang mở.
              </p>
            )}

            {lastDiff !== null && (
              <div className="p-3 rounded-xl bg-amber-300/70 text-stone-900 text-xs font-bold">
                Chênh lệch tiền chốt ca:{' '}
                {lastDiff === 0
                  ? 'Khớp (0đ)'
                  : lastDiff > 0
                  ? `Thiếu ${formatVND(lastDiff)}`
                  : `Thừa +${formatVND(Math.abs(lastDiff))}`}
              </div>
            )}
          </form>
        </div>

        {/* Lịch sử ca làm việc */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-stone-900">Lịch sử ca làm việc ({shifts.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 text-xs uppercase">
                  <th className="py-3 pr-4">Bắt đầu</th>
                  <th className="py-3 px-4">Đầu ca</th>
                  <th className="py-3 px-4">Doanh thu ca</th>
                  <th className="py-3 px-4">Tiền thực tế</th>
                  <th className="py-3 px-4">Chênh lệch</th>
                  <th className="py-3 pl-4">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {shifts.map((s) => (
                  <tr key={s._id}>
                    <td className="py-3 pr-4 text-stone-700">
                      {new Date(s.startTime).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3 px-4">{formatVND(s.startCash)}</td>
                    <td className="py-3 px-4 font-bold text-orange-600">{formatVND(s.revenue)}</td>
                    <td className="py-3 px-4 font-semibold">
                      {s.status === 'Closed' ? formatVND(s.actualCash || 0) : '—'}
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      {s.status === 'Closed'
                        ? s.difference === undefined || s.difference === 0
                          ? 'Khớp'
                          : s.difference > 0
                            ? `Thiếu ${formatVND(s.difference)}`
                            : `Thừa ${formatVND(Math.abs(s.difference))}`
                        : '—'}
                    </td>
                    <td className="py-3 pl-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          s.status === 'Open'
                            ? 'bg-amber-400 text-stone-900'
                            : 'bg-orange-50 text-orange-700'
                        }`}
                      >
                        {s.status === 'Open' ? 'Đang mở' : 'Đã chốt'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </StaffLayout>
  );
};