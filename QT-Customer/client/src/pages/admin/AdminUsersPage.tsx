import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { Trash2 } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import type { AdminUserItem, UserRole } from '../../types';
import { AdminLayout } from '../../components/AdminLayout';
import type { AdminNotice } from '../../components/AdminLayout';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<AdminNotice | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('member');
  const [creating, setCreating] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/users');
      setUsers(Array.isArray(res.data) ? res.data : res.data.users || []);
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        text: axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Không thể tải danh sách tài khoản'
          : 'Không thể tải danh sách tài khoản',
      });
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadUsers();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadUsers]);

  const handleRoleChange = async (userId: string, role: UserRole) => {
    try {
      await axiosClient.put(`/users/${userId}/role`, { role }).catch(() =>
        axiosClient.put(`/users/${userId}`, { role })
      );
      setNotice({ type: 'success', text: 'Đã cập nhật vai trò tài khoản!' });
      loadUsers();
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        text: axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Cập nhật vai trò thất bại'
          : 'Cập nhật vai trò thất bại',
      });
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await axiosClient.post('/users', {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        password,
        role,
      });
      setName('');
      setPhone('');
      setEmail('');
      setAddress('');
      setPassword('');
      setRole('member');
      setNotice({ type: 'success', text: 'Đã tạo tài khoản mới!' });
      await loadUsers();
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        text: axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Tạo tài khoản thất bại'
          : 'Tạo tài khoản thất bại',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteUser = async (user: AdminUserItem) => {
    const confirmed = window.confirm(`Bạn có chắc muốn xóa tài khoản "${user.name}"?`);
    if (!confirmed) return;

    try {
      await axiosClient.delete(`/users/${user._id}`);
      setNotice({ type: 'success', text: 'Đã xóa tài khoản!' });
      await loadUsers();
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        text: axios.isAxiosError<{ message?: string }>(err)
          ? err.response?.data?.message || 'Xóa tài khoản thất bại'
          : 'Xóa tài khoản thất bại',
      });
    }
  };

  return (
    <AdminLayout notice={notice} onClearNotice={() => setNotice(null)}>
      <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
        <h1 className="text-xl font-bold text-stone-900">Quản lý tài khoản ({users.length})</h1>

        <form
          onSubmit={handleCreateUser}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-4 rounded-xl border border-stone-200 bg-stone-50"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Họ và tên *"
            className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Số điện thoại *"
            className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
          />
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Địa chỉ"
            className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mật khẩu *"
            className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
          >
            <option value="member">Hội viên (member)</option>
            <option value="staff">Nhân viên (staff)</option>
            <option value="admin">Quản trị viên (admin)</option>
          </select>
          <button
            type="submit"
            disabled={creating}
            className="md:col-span-2 lg:col-span-3 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold text-sm cursor-pointer disabled:opacity-60"
          >
            {creating ? 'Đang tạo...' : 'Thêm tài khoản'}
          </button>
        </form>

        {loading ? (
          <div className="h-40 rounded-xl bg-stone-100 animate-pulse" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 text-xs uppercase">
                  <th className="py-3 pr-4">Họ tên</th>
                  <th className="py-3 px-4">Số điện thoại</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Điểm tích lũy</th>
                  <th className="py-3 pl-4">Vai trò</th>
                  <th className="py-3 pl-4">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-stone-50/70">
                    <td className="py-3 pr-4 font-bold text-stone-900">{u.name}</td>
                    <td className="py-3 px-4 text-stone-700">{u.phone}</td>
                    <td className="py-3 px-4 text-stone-500">{u.email || '—'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-300/80 text-stone-900 text-xs font-bold">
                        {u.loyaltyPoints ?? 0} điểm
                      </span>
                    </td>
                    <td className="py-3 pl-4">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value as UserRole)}
                        className="px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold bg-white"
                      >
                        <option value="member">member</option>
                        <option value="staff">staff</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="py-3 pl-4">
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(u)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer"
                        title={`Xóa tài khoản ${u.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};