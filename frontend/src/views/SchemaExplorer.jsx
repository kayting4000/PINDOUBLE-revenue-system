import { useState, useEffect } from 'react';
import { Layout, Code, Database } from 'lucide-react';
import { api } from '../api';
import { toast } from 'sonner';

const TABLES = [
  { key: 'Fact_Revenue', label: 'Fact_Revenue', type: 'fact', color: '#1e40af' },
  { key: 'Dim_Date', label: 'Dim_Date', type: 'dim', color: '#047857' },
  { key: 'Dim_Customer', label: 'Dim_Customer', type: 'dim', color: '#047857' },
  { key: 'Dim_Channel', label: 'Dim_Channel', type: 'dim', color: '#047857' },
  { key: 'Dim_Product', label: 'Dim_Product', type: 'dim', color: '#047857' },
  { key: 'Dim_Category', label: 'Dim_Category', type: 'sub-dim', color: '#7c3aed' },
];

// [x, y, width, height, tableKey] — positioned around the central Fact_Revenue box
const BOX_POSITIONS = [
  [300, 140, 160, 60, 'Fact_Revenue'],
  [40, 55, 160, 60, 'Dim_Date'],
  [560, 55, 160, 60, 'Dim_Customer'],
  [40, 210, 160, 60, 'Dim_Channel'],
  [560, 210, 160, 60, 'Dim_Product'],
  [560, 278, 160, 40, 'Dim_Category'],
];

export default function SchemaExplorer() {
  const [meta, setMeta] = useState(null);

  useEffect(() => {
    api.schemaMetadata().then(setMeta).catch((err) => console.error('schema', err));
  }, []);

  const copy = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  if (!meta) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center pt-20">
        <Database className="w-8 h-8 text-slate-400 animate-pulse" />
        <p className="mt-3 text-slate-500 text-sm">Loading schema metadata…</p>
      </div>
    );
  }

  const rowCount = (table) => meta.row_counts?.[table] ?? 0;

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Star / Snowflake Schema Explorer</h1>
        <p className="text-slate-500 text-sm">
          Live warehouse architecture, row counts, foreign keys, and ready-to-run OLAP queries.
        </p>
      </div>

      {/* Visual Architecture */}
      <section className="glass-panel p-6 mb-6">
        <h2 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Layout className="w-4 h-4" /> Warehouse Architecture
        </h2>
        <div className="w-full">
          <svg width="100%" height="360" viewBox="0 0 760 380" className="w-full max-w-[760px] mx-auto">
            <defs>
              <marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
                <path d="M0,0 L0,6 L9,3 z" fill="#64748b" />
              </marker>
            </defs>
            {/* Relationship lines */}
            <line x1="380" y1="160" x2="150" y2="95" stroke="#94a3b8" strokeWidth="2" marker-end="url(#arrow)" />
            <line x1="380" y1="160" x2="610" y2="95" stroke="#94a3b8" strokeWidth="2" marker-end="url(#arrow)" />
            <line x1="380" y1="190" x2="150" y2="245" stroke="#94a3b8" strokeWidth="2" marker-end="url(#arrow)" />
            <line x1="380" y1="190" x2="610" y2="245" stroke="#94a3b8" strokeWidth="2" marker-end="url(#arrow)" />
            <line x1="460" y1="220" x2="610" y2="270" stroke="#7c3aed" strokeWidth="2" strokeDasharray="5 4" marker-end="url(#arrow)" />
            {/* Relationship labels */}
            <text x="255" y="120" fontSize="11" fill="#64748b" textAnchor="middle">date_key</text>
            <text x="505" y="120" fontSize="11" fill="#64748b" textAnchor="middle">customer_key</text>
            <text x="255" y="230" fontSize="11" fill="#64748b" textAnchor="middle">channel_key</text>
            <text x="545" y="230" fontSize="11" fill="#64748b" textAnchor="middle">product_key</text>
            <text x="650" y="260" fontSize="11" fill="#7c3aed" textAnchor="middle" fontWeight="600">category_key (snowflake)</text>
            {/* Boxes */}
            {BOX_POSITIONS.map(([x, y, w, h, key]) => {
              const t = TABLES.find((tb) => tb.key === key);
              const isFact = t.type === 'fact';
              return (
                // eslint-disable-next-line react-no-array-index-key
                <g key={key}>
                  <rect x={x} y={y} width={w} height={h} rx="10" fill={isFact ? '#eff6ff' : '#f8fafc'}
                    stroke={isFact ? '#1e40af' : '#cbd5e1'} strokeWidth={isFact ? 3 : 1.5} />
                  <rect x={x} y={y} width={w} height={26} rx={[10, 10, 0, 0]} fill={t.color} opacity={isFact ? 0.9 : 0.15} />
                  <text x={x + w / 2} y={y + 17} fontSize="13" fontWeight="700" fill={isFact ? '#ffffff' : t.color} textAnchor="middle">{t.label}</text>
                  <text x={x + w / 2} y={y + 40} fontSize="11" fill="#64748b" textAnchor="middle">
                    {`rows: ${rowCount(key)}`}
                  </text>
                  {t.type === 'sub-dim' && (
                    <text x={x + w / 2} y={y + 56} fontSize="10" fill="#7c3aed" textAnchor="middle" fontWeight="600">normalized parent</text>
                  )}
                </g>
              );
            })}
          </svg>
          <div className="mt-4 flex gap-3 text-xs text-slate-500">
            <span className="flex items-center gap-1"><rect width="8" height="8" fill="#1e40af" rx="1" /> Fact table</span>
            <span className="flex items-center gap-1"><rect width="8" height="8" fill="#047857" opacity="0.15" stroke="#cbd5e1" rx="1" /> Star dimension</span>
            <span className="flex items-center gap-1"><rect width="8" height="8" fill="#7c3aed" opacity="0.15" stroke="#cbd5e1" rx="1" /> Snowflake sub-dimension</span>
          </div>
        </div>
      </section>

      {/* Row counts */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {TABLES.map((t) => (
          <div key={t.key} className="kpi-card">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t.label}</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{rowCount(t.key)}</div>
            <div className="text-xs text-slate-400 mt-1">{t.type === 'fact' ? 'Quantitative fact' : 'Dimension'}</div>
          </div>
        ))}
      </section>

      {/* Foreign keys */}
      <section className="glass-panel p-5 mb-6">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Foreign Key Relationships</h2>
        <ul className="space-y-2 text-sm text-slate-700">
          {meta.foreign_keys.map((fk, i) => (
            <li key={i} className="flex items-center justify-between p-2 rounded border border-slate-100 bg-slate-50/50 font-mono text-xs">
              <span>{fk.from_table}.{fk.from_column}</span>
              <span className="text-slate-400">&#8594;</span>
              <span>{fk.to_table}.{fk.to_column}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Sample OLAP queries */}
      <section className="glass-panel p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Sample OLAP Queries</h2>
        <p className="text-xs text-slate-500 mb-3">Copy any query and run it against the SQLite warehouse.</p>
        <div className="space-y-3">
          {meta.sample_queries.map((q, i) => (
            <div key={i} className="group">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-medium text-slate-900">{q.name}</span>
                <span className="text-xs text-slate-400">{q.description}</span>
              </div>
              <div className="relative">
                <pre className="bg-slate-900 text-xs text-slate-300 p-3 rounded overflow-x-auto font-mono leading-relaxed">{q.sql}</pre>
                <button
                  onClick={() => copy(q.sql)}
                  className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded hover:bg-slate-700"
                  title="Copy SQL"
                >
                  <Code className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}