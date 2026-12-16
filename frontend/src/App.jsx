import { useState } from 'react';
import { Toaster } from 'sonner';
import Sidebar from './components/Sidebar';
import Dashboard from './views/Dashboard';
import NewSale from './views/NewSale';
import SchemaExplorer from './views/SchemaExplorer';

export default function App() {
  const [view, setView] = useState('dashboard');
  // Bumping this key forces the Dashboard to re-fetch analytics after a new sale is posted.
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900">
      <Toaster position="bottom-right" richColors />
      <Sidebar view={view} setView={setView} />
      <div className="flex-1 flex flex-col overflow-hidden">
        {view === 'dashboard' && (
          <Dashboard refreshKey={refreshKey} onRefresh={() => setRefreshKey((k) => k + 1)} />
        )}
        {view === 'new-sale' && (
          <NewSale onSaleCreated={() => setRefreshKey((k) => k + 1)} />
        )}
        {view === 'schema' && <SchemaExplorer />}
      </div>
    </div>
  );
}