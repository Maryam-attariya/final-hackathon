import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Empty, PageHeader, Spinner } from '../../components/ui';

export default function AdminUsers() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState(null);

  const load = useCallback(() => api.get('/admin/users', { params: { role: role || undefined, search: search || undefined } }).then((r) => setUsers(r.data.users)), [role, search]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const toggle = async (u) => {
    try { await api.patch(`/admin/users/${u._id}/active`, { isActive: !u.isActive }); load(); }
    catch (e) { toast(errMsg(e), 'error'); }
  };

  return (
    <>
      <PageHeader title="Users" />
      <div className="mb-4 flex gap-3">
        <input className="input max-w-xs" placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input max-w-[160px]" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option><option>customer</option><option>provider</option><option>admin</option></select>
      </div>
      {!users ? <Spinner /> : users.length === 0 ? <Empty>No users.</Empty> : (
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Name', 'Email', 'Role', 'Area', 'Active', ''].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
            <tbody className="divide-y">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-3 py-2 font-medium">{u.name}</td><td className="px-3 py-2">{u.email}</td>
                  <td className="px-3 py-2 capitalize">{u.role}</td><td className="px-3 py-2">{u.area || '—'}</td>
                  <td className="px-3 py-2">{u.isActive ? '✅' : '⛔'}</td>
                  <td className="px-3 py-2">{u._id !== me._id && <button className="text-xs font-semibold text-brand-700 hover:underline" onClick={() => toggle(u)}>{u.isActive ? 'Disable' : 'Enable'}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
