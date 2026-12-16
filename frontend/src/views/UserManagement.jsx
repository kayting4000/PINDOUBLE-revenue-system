import { useEffect, useState } from 'react';
import { UserPlus, Users, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api';

const EMPTY_FORM = { full_name: '', email: '', password: '', role: 'staff' };

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api.users();
      setUsers(result.users);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await api.createUser(form);
      setForm(EMPTY_FORM);
      toast.success('User account created');
      await loadUsers();
    } catch (createError) {
      toast.error('Could not create account', { description: createError.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="text-sm text-slate-500">Create accounts and assign administrator or staff access.</p>
        </div>
        <button type="button" onClick={loadUsers} className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>
      <section className="glass-panel mb-6 p-5">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <UserPlus className="h-4 w-4" /> Create account
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-xs font-semibold text-slate-500">
            Full name
            <input className="input-field" required maxLength={120} value={form.full_name}
              onChange={(event) => setForm({ ...form, full_name: event.target.value })} />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-500">
            Email
            <input type="email" autoComplete="off" className="input-field" required value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-500">
            Temporary password (12+ characters)
            <input type="password" autoComplete="new-password" minLength={12} className="input-field" required value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })} />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-500">
            Role
            <select className="select-field" value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value })}>
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <div>
            <button type="submit" className="btn-primary" disabled={submitting}>
              <UserPlus className="h-4 w-4" /> {submitting ? 'Creating…' : 'Create user'}
            </button>
          </div>
        </form>
      </section>
      <section className="glass-panel p-5">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Users className="h-4 w-4" /> Accounts
        </h2>
        {error && <p role="alert" className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        {loading ? (
          <p className="text-sm text-slate-500">Loading accounts…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr><th className="table-header-cell">Name</th><th className="table-header-cell">Email</th><th className="table-header-cell">Role</th><th className="table-header-cell">Status</th></tr></thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.user_id}>
                    <td className="table-cell font-medium text-slate-900">{user.full_name}</td>
                    <td className="table-cell">{user.email}</td>
                    <td className="table-cell capitalize">{user.role}</td>
                    <td className="table-cell">{user.is_active ? 'Active' : 'Disabled'}</td>
                  </tr>
                ))}
                {!users.length && <tr><td className="table-cell text-center text-slate-400" colSpan={4}>No accounts found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
