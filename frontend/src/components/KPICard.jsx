export default function KPICard({ title, value, sublabel, icon: Icon, trend }) {
  return (
    <div className="kpi-card">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</div>
          <div className="text-2xl font-bold text-slate-900">{value}</div>
          {sublabel && <div className="text-xs text-slate-400 mt-1">{sublabel}</div>}
        </div>
        <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {trend !== undefined && (
        <div className="mt-3 flex items-center gap-1">
          <span className={`text-xs font-semibold ${trend >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
          <span className="text-xs text-slate-400">vs prior period</span>
        </div>
      )}
    </div>
  );
}