import { useState, useEffect } from 'react';
import { Currency, ShoppingCart, TrendingUp, BarChart3, PieChart, Clock, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart as RechartsPie,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../api';
import KPICard from '../components/KPICard';
import FilterBar from '../components/FilterBar';

const CURRENCY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const NUMBER = new Intl.NumberFormat('en-US');
const COLORS = ['#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4', '#84cc16'];

const formatMoney = (v) => CURRENCY.format(v || 0);

export default function Dashboard({ refreshKey, onRefresh }) {
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    categoryKey: '',
    channelKey: '',
    segment: '',
  });
  const [dims, setDims] = useState({ categories: [], channels: [], products: [], customers: [] });
  const [kpis, setKpis] = useState(null);
  const [byDate, setByDate] = useState([]);
  const [byCategory, setByCategory] = useState([]);
  const [byChannel, setByChannel] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.dimensions().then(setDims).catch((err) => console.error('dimensions', err));
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.kpis(filters),
      api.byDate(filters),
      api.byCategory(filters),
      api.byChannel(filters),
      api.transactions({ page: 1, limit: 25, ...filters }),
    ])
      .then(([k, d, c, ch, t]) => {
        setKpis(k);
        setByDate(d);
        setByCategory(c);
        setByChannel(ch);
        setTransactions(t.transactions || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('analytics', err);
        setLoading(false);
      });
  }, [filters, refreshKey]);

  const resetFilters = () =>
    setFilters({ startDate: '', endDate: '', categoryKey: '', channelKey: '', segment: '' });

  const filteredTransactions = transactions.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.order_id.toLowerCase().includes(q) ||
      r.customer.toLowerCase().includes(q) ||
      r.product_name.toLowerCase().includes(q) ||
      r.category_name.toLowerCase().includes(q) ||
      r.channel_name.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center pt-20">
        <RefreshCw className="w-8 h-8 text-slate-400 animate-spin" />
        <p className="mt-3 text-slate-500 text-sm">Loading OLAP analytics…</p>
      </div>
    );
  }
  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Executive Revenue Dashboard</h1>
          <p className="text-slate-500 text-sm">
            Star / Snowflake OLAP — live slicer across date, category, channel, and segment
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <FilterBar
        filters={filters}
        categories={dims.categories}
        channels={dims.channels}
        onChange={setFilters}
        onReset={resetFilters}
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
        <KPICard title="Gross Revenue" value={formatMoney(kpis?.grossRevenue)} sublabel="net + tax" icon={Currency} />
        <KPICard title="Net Revenue" value={formatMoney(kpis?.netRevenue)} sublabel="after discounts" icon={ShoppingCart} />
        <KPICard title="Total Orders" value={NUMBER.format(kpis?.totalOrders)} sublabel="distinct orders" icon={TrendingUp} />
        <KPICard title="Avg Order Value" value={formatMoney(kpis?.averageOrderValue)} sublabel="gross ÷ orders" icon={BarChart3} />
        <KPICard title="Total Discounts" value={formatMoney(kpis?.totalDiscounts)} sublabel="given to customers" icon={ShoppingCart} trend={2.4} />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Revenue Trend (Area) */}
        <div className="glass-panel p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4" /> Revenue Trend Over Time
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={byDate}>
                <defs>
                  <linearGradient id="colorArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="full_date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  tickFormatter={(v) => `$${NUMBER.format(Math.floor(v / 1000))}k`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Area type="monotone" dataKey="revenue" stroke="#0ea5e9" strokeWidth={2} fill="url(#colorArea)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        {/* Revenue by Category (Bar — Snowflake join) */}
        <div className="glass-panel p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4" /> Revenue by Category
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                <XAxis dataKey="category_name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  tickFormatter={(v) => `$${NUMBER.format(Math.floor(v / 1000))}k`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip />
                <Bar dataKey="revenue" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        {/* Revenue by Channel (Pie) */}
        <div className="glass-panel p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <PieChart className="w-4 h-4" /> Revenue by Channel
          </h2>
          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPie>
                <Tooltip />
                <Pie
                  data={byChannel}
                  dataKey="revenue"
                  nameKey="channel_name"
                  cx="50%"
                  cy="50%"
                  innerRadius={75}
                  outerRadius={95}
                  paddingAngle={2}
                >
                  {byChannel.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
              </RechartsPie>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="glass-panel p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4" /> Recent Fact Transactions
          </h2>
          <div className="flex-1 md:flex-none md:w-96">
            <input
              type="text"
              placeholder="Search order, customer, product, category, channel…"
              className="input-field"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="table-header-cell">Order ID</th>
                <th className="table-header-cell">Date</th>
                <th className="table-header-cell">Customer</th>
                <th className="table-header-cell">Product</th>
                <th className="table-header-cell">Category</th>
                <th className="table-header-cell">Channel</th>
                <th className="table-header-cell text-right">Qty</th>
                <th className="table-header-cell text-right">Discount</th>
                <th className="table-header-cell text-right">Net Revenue</th>
                <th className="table-header-cell text-right">Gross Revenue</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.slice(0, 25).map((r) => (
                <tr key={r.revenue_id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="table-cell font-mono text-xs text-slate-600">{r.order_id}</td>
                  <td className="table-cell text-xs text-slate-600">{r.full_date}</td>
                  <td className="table-cell text-xs font-medium text-slate-900">{r.customer}</td>
                  <td className="table-cell text-xs text-slate-700">{r.product_name}</td>
                  <td className="table-cell text-xs text-slate-600">{r.category_name}</td>
                  <td className="table-cell text-xs text-slate-600">{r.channel_name}</td>
                  <td className="table-cell text-xs text-right text-slate-700">{r.quantity}</td>
                  <td className="table-cell text-xs text-right text-slate-700">{formatMoney(r.discount_amount)}</td>
                  <td className="table-cell text-xs text-right font-medium text-slate-900">{formatMoney(r.net_revenue)}</td>
                  <td className="table-cell text-xs text-right font-medium text-slate-900">{formatMoney(r.gross_revenue)}</td>
                </tr>
              ))}
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={10} className="table-cell text-center text-slate-400 text-xs">
                    No transactions match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}