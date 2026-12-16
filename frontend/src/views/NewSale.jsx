import { useState, useEffect } from 'react';
import { Plus, Banknote } from 'lucide-react';
import { api } from '../api';
import { toast } from 'sonner';

export default function NewSale({ onSaleCreated }) {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [channels, setChannels] = useState([]);
  const [form, setForm] = useState({
    order_id: '',
    transaction_date: '2026-12-16',
    customer_key: '',
    product_key: '',
    channel_key: '',
    quantity: '1',
    discount_amount: '0',
    tax_rate: '8',
  });
  const [unitPrice, setUnitPrice] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [lastCreated, setLastCreated] = useState(null);

  useEffect(() => {
    api.dimensions().then(({ customers, products, channels }) => {
      setCustomers(customers);
      setProducts(products);
      setChannels(channels);
    }).catch((err) => console.error('dimensions', err));
  }, []);

  useEffect(() => {
    const p = products.find((x) => String(x.product_key) === String(form.product_key));
    setUnitPrice(p ? p.selling_price : 0);
  }, [form.product_key, products]);

  const money = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v || 0);

  const qty = parseInt(form.quantity, 10) || 0;
  const discount = parseFloat(form.discount_amount) || 0;
  const rate = parseFloat(form.tax_rate) || 0;
  const unit = parseFloat(unitPrice) || 0;

  const subtotal = qty * unit;
  const net = Math.max(subtotal - discount, 0);
  const tax = net * (rate / 100);
  const gross = net + tax;

  const required =
    !form.order_id ||
    !form.customer_key ||
    !form.product_key ||
    !form.channel_key ||
    qty <= 0;

  const resetForm = () => {
    setForm({
      order_id: '',
      transaction_date: '2026-12-16',
      customer_key: '',
      product_key: '',
      channel_key: '',
      quantity: '1',
      discount_amount: '0',
      tax_rate: '8',
    });
    setUnitPrice(0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (required) return;
    setSubmitting(true);
    try {
      const created = await api.createTransaction({
        order_id: form.order_id.trim(),
        transaction_date: form.transaction_date,
        customer_key: parseInt(form.customer_key, 10),
        product_key: parseInt(form.product_key, 10),
        channel_key: parseInt(form.channel_key, 10),
        quantity: qty,
        discount_amount: discount,
        tax_rate: rate,
      });
      setLastCreated(created);
      toast.success('Sale recorded', {
        description: `Order ${created.order_id} — Gross ${money(created.gross_revenue)}`,
      });
      onSaleCreated();
      resetForm();
    } catch (err) {
      toast.error('Failed to record sale', { description: err.message || 'Unexpected error' });
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Record New Sale</h1>
        <p className="text-slate-500 text-sm">
          Enter an ERP transaction. It is inserted into Fact_Revenue with computed net and gross revenue.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Entry Form */}
        <section className="lg:col-span-3 glass-panel p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Order ID</label>
                <input
                  className="input-field"
                  value={form.order_id}
                  onChange={(e) => setForm({ ...form, order_id: e.target.value })}
                  placeholder="e.g. ORD-2026-9001"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Transaction Date</label>
                <input
                  type="date"
                  className="input-field"
                  value={form.transaction_date}
                  onChange={(e) => setForm({ ...form, transaction_date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Customer</label>
                <select
                  className="select-field"
                  value={form.customer_key}
                  onChange={(e) => setForm({ ...form, customer_key: e.target.value })}
                >
                  <option value="">Select customer</option>
                  {customers.map((c) => (
                    <option key={c.customer_key} value={c.customer_key}>
                      {c.full_name} &nbsp;({c.segment})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Product</label>
                <select
                  className="select-field"
                  value={form.product_key}
                  onChange={(e) => setForm({ ...form, product_key: e.target.value })}
                >
                  <option value="">Select product</option>
                  {products.map((p) => (
                    <option key={p.product_key} value={p.product_key}>
                      {p.product_name} &mdash; {money(p.selling_price)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Sales Channel</label>
                <select
                  className="select-field"
                  value={form.channel_key}
                  onChange={(e) => setForm({ ...form, channel_key: e.target.value })}
                >
                  <option value="">Select channel</option>
                  {channels.map((ch) => (
                    <option key={ch.channel_key} value={ch.channel_key}>
                      {ch.channel_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Quantity</label>
                <input
                  type="number"
                  min="1"
                  className="input-field"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Discount Amount</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="input-field"
                  value={form.discount_amount}
                  onChange={(e) => setForm({ ...form, discount_amount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tax Rate (%)</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  className="input-field"
                  value={form.tax_rate}
                  onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
                />
              </div>
            </div>
            <button
              type="submit"
              className="btn-primary w-full md:w-auto"
              disabled={submitting || required}
            >
              <Plus className="w-4 h-4" /> Record Sale
            </button>
          </form>
        </section>
        {/* Live Math Card */}
        <section className="lg:col-span-1 glass-panel p-6">
          <div className="flex items-center gap-2 mb-4">
            <Banknote className="w-5 h-5 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900">Live Math Breakdown</h2>
          </div>
          <div className="space-y-3">
            <MathRow label="Subtotal (qty × unit price)" value={subtotal} />
            <MathRow label="Discount" value={-discount} muted />
            <MathRow label="Net Revenue = Subtotal − Discount" value={net} accent />
            <MathRow label={`Tax (${rate}%)`} value={tax} />
            <div className="pt-3 border-t border-slate-200">
              <MathRow label="Gross Revenue = Net + Tax" value={gross} big />
            </div>
          </div>
          <div className="mt-4 text-xs text-slate-500 leading-relaxed">
            unit price auto-fills from the selected product&rsquo;s selling price. Submitting creates a
            Dim_Date row automatically if the transaction date is new, then inserts Fact_Revenue.
          </div>
          {lastCreated && (
            <div className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-100">
              <div className="text-xs font-semibold text-emerald-800 mb-1">Last recorded sale</div>
              <div className="text-sm text-emerald-700 font-mono">{lastCreated.order_id}</div>
              <div className="text-xs text-emerald-600 mt-1">{money(lastCreated.gross_revenue)} gross revenue</div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function MathRow({ label, value, muted, accent, big }) {
  const money = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v || 0);
  return (
    <div className={`flex items-center justify-between text-sm ${big ? 'text-base' : ''}`}>
      <span className={muted ? 'text-slate-500' : 'text-slate-600'}>{label}</span>
      <span
        className={`font-mono font-medium ${
          accent ? 'text-blue-700' : muted ? 'text-slate-400' : 'text-slate-900'
        } ${big ? 'text-lg font-bold' : ''}`}
      >
        {money(value)}
      </span>
    </div>
  );
}