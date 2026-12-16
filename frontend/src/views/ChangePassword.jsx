import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api';

export default function ChangePassword({ onPasswordChanged }) {
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.new_password !== form.confirm_password) {
      toast.error('New passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await api.changePassword({
        current_password: form.current_password,
        new_password: form.new_password,
      });
      toast.success('Password changed. Please sign in again.');
      onPasswordChanged();
    } catch (error) {
      toast.error('Could not change password', { description: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Change Password</h1>
        <p className="text-sm text-slate-500">Choose a unique password with at least 12 characters.</p>
      </div>
      <section className="glass-panel max-w-xl p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5 text-sm font-medium text-slate-700">
            Current password
            <input type="password" autoComplete="current-password" className="input-field" required
              value={form.current_password} onChange={(event) => setForm({ ...form, current_password: event.target.value })} />
          </label>
          <label className="block space-y-1.5 text-sm font-medium text-slate-700">
            New password
            <input type="password" autoComplete="new-password" minLength={12} className="input-field" required
              value={form.new_password} onChange={(event) => setForm({ ...form, new_password: event.target.value })} />
          </label>
          <label className="block space-y-1.5 text-sm font-medium text-slate-700">
            Confirm new password
            <input type="password" autoComplete="new-password" minLength={12} className="input-field" required
              value={form.confirm_password} onChange={(event) => setForm({ ...form, confirm_password: event.target.value })} />
          </label>
          <button type="submit" className="btn-primary" disabled={submitting}>
            <KeyRound className="h-4 w-4" /> {submitting ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </section>
    </div>
  );
}
