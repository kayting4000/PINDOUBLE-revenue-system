import { useEffect, useState } from 'react';
import { ClipboardList, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../api';

export default function AuditLog() {
  const [result, setResult] = useState({ events: [], pagination: { page: 1, limit: 25, total: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { page, limit, total } = result.pagination;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.audit({ page, limit })
      .then((data) => { if (active) setResult(data); })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, limit]);

  const setPage = (nextPage) => setResult((current) => ({
    ...current,
    pagination: { ...current.pagination, page: nextPage },
  }));
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Audit History</h1>
        <p className="text-sm text-slate-500">Sign-ins, account changes, and recorded sales.</p>
      </div>
      <section className="glass-panel p-5">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <ClipboardList className="h-4 w-4" /> Recorded events
        </h2>
        {error && <p role="alert" className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        {loading ? <p className="text-sm text-slate-500">Loading audit history…</p> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr><th className="table-header-cell">Time (UTC)</th><th className="table-header-cell">User</th><th className="table-header-cell">Action</th><th className="table-header-cell">Details</th><th className="table-header-cell">IP address</th></tr></thead>
                <tbody>
                  {result.events.map((event) => (
                    <tr key={event.audit_id}>
                      <td className="table-cell whitespace-nowrap text-xs">{new Date(event.created_at).toLocaleString()}</td>
                      <td className="table-cell">{event.actor_email || 'Unknown'}</td>
                      <td className="table-cell font-medium">{event.action}</td>
                      <td className="table-cell text-xs">{JSON.stringify(event.details)}</td>
                      <td className="table-cell font-mono text-xs">{event.ip_address || '—'}</td>
                    </tr>
                  ))}
                  {!result.events.length && <tr><td className="table-cell text-center text-slate-400" colSpan={5}>No audit events recorded yet.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
              <span>{total ? `Showing ${(page - 1) * limit + 1}–${Math.min(page * limit, total)} of ${total}` : 'No events'}</span>
              <div className="flex gap-2">
                <button type="button" className="rounded border border-slate-200 p-2 disabled:opacity-40" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button type="button" className="rounded border border-slate-200 p-2 disabled:opacity-40" aria-label="Next page" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
