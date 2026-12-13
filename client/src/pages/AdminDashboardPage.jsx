import { useEffect, useState } from 'react';
import { Users, Store, Sparkles, ShoppingBag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/overview');
      setStats(data.stats);
      setUsers(data.users || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load admin overview.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      const prevUser = users.find((u) => u._id === userId);
      const { data } = await api.patch(`/admin/users/${userId}`, { role: newRole });
      setUsers((prev) => prev.map((u) => (u._id === userId ? data.user : u)));
      if (prevUser && prevUser.role !== newRole) {
        const delta = (newRole === 'seller' ? 1 : 0) - (prevUser.role === 'seller' ? 1 : 0);
        if (delta !== 0) {
          setStats((prev) => (prev ? { ...prev, sellersCount: Math.max(0, (prev.sellersCount ?? 0) + delta) } : prev));
        }
      }
      toast.success('Role updated.');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not change role.'));
    }
  };

  const handleToggleActive = async (targetUser) => {
    try {
      const { data } = await api.patch(`/admin/users/${targetUser._id}`, {
        isActive: targetUser.isActive === false,
      });
      setUsers((prev) => prev.map((u) => (u._id === targetUser._id ? data.user : u)));
      toast.success(data.user.isActive ? 'User activated.' : 'User suspended.');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update status.'));
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Remove this user account?')) return;
    try {
      const removed = users.find((u) => u._id === userId);
      await api.delete(`/admin/users/${userId}`);
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      setStats((prev) =>
        prev
          ? {
              ...prev,
              totalUsers: Math.max(0, (prev.totalUsers ?? 0) - 1),
              sellersCount:
                removed?.role === 'seller'
                  ? Math.max(0, (prev.sellersCount ?? 0) - 1)
                  : prev.sellersCount,
            }
          : prev
      );
      toast.success('User removed.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to remove user.'));
    }
  };

  const metrics = [
    { label: 'Total Users', value: stats?.totalUsers ?? 0, icon: Users },
    { label: 'Sellers', value: stats?.sellersCount ?? 0, icon: Store },
    { label: 'Styled Looks', value: stats?.looksCount ?? 0, icon: Sparkles },
    { label: 'Catalog Items', value: stats?.productsCount ?? 0, icon: ShoppingBag },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 border-b border-stone-200/80 pb-5">
        <h1 className="font-editorial text-4xl font-semibold text-stone-900">
          Admin Console
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Users, roles & platform overview.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="glass-panel rounded-2xl p-4">
            <div className="flex items-center justify-between text-stone-400">
              <span className="text-xs font-semibold uppercase tracking-wider">{m.label}</span>
              <m.icon className="h-4 w-4 text-terracotta" />
            </div>
            <p className="mt-2 font-editorial text-3xl font-semibold text-stone-900">
              {loading ? '—' : m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Users Table */}
      <div className="glass-panel mt-8 overflow-hidden rounded-3xl">
        <div className="border-b border-stone-200/60 px-6 py-4">
          <h2 className="font-editorial text-2xl font-semibold text-stone-900">
            Accounts
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200/60 text-xs uppercase tracking-wider text-stone-400">
              <tr>
                <th className="px-6 py-3">User</th>
                <th className="px-6 py-3">Role</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/50">
              {users.map((u) => {
                const isSelf = u._id === currentUser?.id;
                return (
                  <tr key={u._id} className="hover:bg-white/40">
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-stone-900">{u.name}</p>
                      <p className="text-xs text-stone-500">{u.email}</p>
                    </td>
                    <td className="px-6 py-3.5">
                      <select
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        className="rounded-lg border border-stone-200 bg-white/80 px-2.5 py-1 text-xs font-medium capitalize disabled:opacity-60"
                      >
                        <option value="customer">customer</option>
                        <option value="seller">seller</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-6 py-3.5">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => handleToggleActive(u)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold disabled:opacity-60 ${
                          u.isActive !== false
                            ? 'bg-emerald-900/10 text-emerald-800'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {u.isActive !== false ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u._id)}
                          className="inline-flex items-center text-stone-400 hover:text-rose-600"
                          aria-label="Delete user"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
