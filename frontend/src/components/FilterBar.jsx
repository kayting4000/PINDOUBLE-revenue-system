import { Calendar } from 'lucide-react';

export default function FilterBar({ filters, categories, channels, onChange, onReset }) {
  const handleChange = (key, value) => onChange({ ...filters, [key]: value });
  const hasActive = Object.values(filters).some((v) => v !== '' && v != null);

  return (
    <div className="glass-panel p-4 mb-6">
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">Date Range</label>
          <div className="flex gap-2">
            <input
              type="date"
              className="input-field"
              value={filters.startDate || ''}
              onChange={(e) => handleChange('startDate', e.target.value)}
            />
            <input
              type="date"
              className="input-field"
              value={filters.endDate || ''}
              onChange={(e) => handleChange('endDate', e.target.value)}
            />
          </div>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">Product Category</label>
          <select
            className="select-field"
            value={filters.categoryKey || ''}
            onChange={(e) => handleChange('categoryKey', e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.category_key} value={c.category_key}>
                {c.category_name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">Sales Channel</label>
          <select
            className="select-field"
            value={filters.channelKey || ''}
            onChange={(e) => handleChange('channelKey', e.target.value)}
          >
            <option value="">All Channels</option>
            {channels.map((c) => (
              <option key={c.channel_key} value={c.channel_key}>
                {c.channel_name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[160px]">
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">Customer Segment</label>
          <select
            className="select-field"
            value={filters.segment || ''}
            onChange={(e) => handleChange('segment', e.target.value)}
          >
            <option value="">All Segments</option>
            <option value="VIP">VIP</option>
            <option value="Returning">Returning</option>
            <option value="New">New</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onReset}
            className="btn-primary"
            disabled={!hasActive}
          >
            Reset Filters
          </button>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
        <span className="flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          Live OLAP slicer — all KPIs and charts update instantly
        </span>
      </div>
    </div>
  );
}