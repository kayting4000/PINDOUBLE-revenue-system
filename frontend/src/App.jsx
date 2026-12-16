import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { api } from './api';
import Sidebar from './components/Sidebar';
import AuditLog from './views/AuditLog';
import ChangePassword from './views/ChangePassword';
import Dashboard from './views/Dashboard';
import Login from './views/Login';
import NewSale from './views/NewSale';
import SchemaExplorer from './views/SchemaExplorer';
import UserManagement from './views/UserManagement';

export default function App() {
  const [view, setView] = useState('dashboard');
  const [user, setUser] = useState(null);
  const [authStatus, setAuthStatus] = useState('checking');
  const [authError, setAuthError] = useState('');
  // Bumping this key forces the Dashboard to re-fetch analytics after a new sale is posted.
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    api.currentUser()
      .then(({ user: currentUser }) => {
        setUser(currentUser);
        setAuthStatus('ready');
      })
      .catch((error) => {
        if (error.status !== 401) setAuthError(error.message);
        setAuthStatus('ready');
      });
  }, []);

  const handleLogin = async (credentials) => {
    const result = await api.login(credentials);
    setUser(result.user);
    setView('dashboard');
  };

  const handleLogout = async () => {
    try {
      await api.logout();
      setUser(null);
      setView('dashboard');
    } catch (error) {
      toast.error('Could not sign out', { description: error.message });
    }
  };

  const handlePasswordChanged = () => {
    setUser(null);
    setView('dashboard');
  };

  if (authStatus === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <RefreshCw className="h-7 w-7 animate-spin text-slate-400" />
        <span className="ml-3 text-sm text-slate-500">Checking secure session…</span>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <Toaster position="bottom-right" richColors />
        {authError ? (
          <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
            <div className="max-w-md rounded-xl border border-rose-200 bg-white p-6 text-center">
              <h1 className="font-semibold text-slate-900">Unable to connect to the PINDOUBLE API</h1>
              <p role="alert" className="mt-2 text-sm text-rose-700">{authError}</p>
              <button type="button" className="btn-primary mt-4" onClick={() => window.location.reload()}>Retry</button>
            </div>
          </main>
        ) : <Login onLogin={handleLogin} />}
      </>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900">
      <Toaster position="bottom-right" richColors />
      <Sidebar view={view} setView={setView} user={user} onLogout={handleLogout} />
      <div className="flex-1 flex flex-col overflow-hidden">
        {view === 'dashboard' && (
          <Dashboard refreshKey={refreshKey} onRefresh={() => setRefreshKey((k) => k + 1)} />
        )}
        {view === 'new-sale' && (
          <NewSale onSaleCreated={() => setRefreshKey((k) => k + 1)} />
        )}
        {view === 'schema' && <SchemaExplorer />}
        {view === 'users' && user.role === 'admin' && <UserManagement />}
        {view === 'audit' && user.role === 'admin' && <AuditLog />}
        {view === 'password' && <ChangePassword onPasswordChanged={handlePasswordChanged} />}
      </div>
    </div>
  );
}