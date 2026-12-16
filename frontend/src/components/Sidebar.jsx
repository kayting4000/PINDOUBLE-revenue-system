import { LayoutDashboard, ShoppingCart, Database, ShieldCheck } from 'lucide-react';

const NAV = [
  { key: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
  { key: 'new-sale', label: 'Record New Sale', icon: ShoppingCart },
  { key: 'schema', label: 'Schema Explorer', icon: Database },
];

export default function Sidebar({ view, setView }) {
  return (
    <aside className="w-72 border-r border-slate-200 bg-white flex flex-col">
      <div className="p-6">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-lg">
            PD
          </div>
          <div>
            <div className="font-bold text-slate-900 text-sm tracking-tight">PINDOUBLE</div>
            <div className="text-xs text-slate-500">Revenue System</div>
          </div>
        </div>
      </div>
      <nav className="flex-1 px-3 py-2 space-y-1">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = view === item.key;
          return (
            <button
              key={item.key}
              onClick={() => setView(item.key)}
              className={`nav-link ${active ? 'active' : ''}`}
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t border-slate-200">
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Warehouse</div>
        <div className="text-xs text-slate-500 leading-relaxed">
          SQLite • Star / Snowflake<br className="hidden sm:block" />
          Fact_Revenue at center
        </div>
        <div className="mt-3 flex items-center gap-2 px-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span className="text-xs text-slate-500">API healthy</span>
        </div>
      </div>
    </aside>
  );
}