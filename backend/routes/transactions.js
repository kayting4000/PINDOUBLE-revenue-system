const express = require('express');
const router = express.Router();
const db = require('../db');
const { recordAudit } = require('./auth');
const asyncHandler = require('../async-handler');

const TX_COLUMNS = ['revenue_id','order_id','full_date','day_of_week','customer_key','customer_code','customer','segment','product_key','sku','product_name','brand','category_key','category_name','department','channel_key','channel_name','platform','payment_method','quantity','unit_price','discount_amount','tax_amount','net_revenue','gross_revenue'];

const txSql = `
  SELECT
    fr.revenue_id,
    fr.order_id,
    dd.full_date,
    dd.day_of_week,
    dc.customer_key,
    dc.customer_code,
    dc.full_name AS customer,
    dc.segment,
    dp.product_key,
    dp.sku,
    dp.product_name,
    dp.brand,
    dcat.category_key,
    dcat.category_name,
    dcat.department,
    dch.channel_key,
    dch.channel_name,
    dch.platform,
    dch.payment_method,
    fr.quantity,
    fr.unit_price,
    fr.discount_amount,
    fr.tax_amount,
    fr.net_revenue,
    fr.gross_revenue
  FROM Fact_Revenue fr
  JOIN Dim_Date dd ON fr.date_key = dd.date_key
  JOIN Dim_Customer dc ON fr.customer_key = dc.customer_key
  JOIN Dim_Product dp ON fr.product_key = dp.product_key
  JOIN Dim_Category dcat ON dp.category_key = dcat.category_key
  JOIN Dim_Channel dch ON fr.channel_key = dch.channel_key
`;

router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.max(parseInt(req.query.limit, 10) || 20, 1);
  const offset = (page - 1) * limit;

  const conditions = [];
  const params = [];
  if (req.query.startDate) {
    conditions.push('dd.full_date >= ?');
    params.push(req.query.startDate);
  }
  if (req.query.endDate) {
    conditions.push('dd.full_date <= ?');
    params.push(req.query.endDate);
  }
  if (req.query.categoryKey) {
    conditions.push('dp.category_key = ?');
    params.push(req.query.categoryKey);
  }
  if (req.query.channelKey) {
    conditions.push('dch.channel_key = ?');
    params.push(req.query.channelKey);
  }
  if (req.query.segment) {
    conditions.push('dc.segment = ?');
    params.push(req.query.segment);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const transactions = await db.all(`${txSql}
    ${where}
    ORDER BY fr.revenue_id DESC
    LIMIT ? OFFSET ?`, [...params, limit, offset], TX_COLUMNS);

  const countRow = await db.get(`
    SELECT COUNT(*) AS c
    FROM Fact_Revenue fr
    JOIN Dim_Date dd ON fr.date_key = dd.date_key
    JOIN Dim_Customer dc ON fr.customer_key = dc.customer_key
    JOIN Dim_Product dp ON fr.product_key = dp.product_key
    JOIN Dim_Channel dch ON fr.channel_key = dch.channel_key
    ${where}`, params, ['c']);
  const total = countRow ? countRow.c : 0;

  res.json({
    transactions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}));

router.post('/', asyncHandler(async (req, res) => {
  const {
    order_id,
    transaction_date,
    customer_key,
    product_key,
    channel_key,
    quantity,
    discount_amount = 0,
    tax_rate = 0,
  } = req.body || {};

  if (!order_id || !String(order_id).trim() || !transaction_date || !customer_key || !product_key || !channel_key || !quantity) {
    return res.status(400).json({ error: 'Missing required fields: order_id, transaction_date, customer_key, product_key, channel_key, quantity' });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(transaction_date)) {
    return res.status(400).json({ error: 'transaction_date must use YYYY-MM-DD format' });
  }

  const customer = await db.get('SELECT customer_key FROM Dim_Customer WHERE customer_key = ?', [customer_key], ['customer_key']);
  const product = await db.get('SELECT selling_price FROM Dim_Product WHERE product_key = ?', [product_key], ['selling_price']);
  const channel = await db.get('SELECT channel_key FROM Dim_Channel WHERE channel_key = ?', [channel_key], ['channel_key']);
  if (!customer || !product || !channel) {
    return res.status(400).json({ error: 'Invalid foreign key reference (customer_key / product_key / channel_key)' });
  }

  const unit_price = product.selling_price;
  const qty = parseInt(quantity, 10);
  const discount = parseFloat(discount_amount) || 0;
  const rate = parseFloat(tax_rate) || 0;

  if (!Number.isInteger(qty) || qty <= 0) {
    return res.status(400).json({ error: 'quantity must be a positive integer' });
  }
  if (!Number.isFinite(discount) || discount < 0) {
    return res.status(400).json({ error: 'discount_amount cannot be negative' });
  }
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
    return res.status(400).json({ error: 'tax_rate must be between 0 and 100' });
  }

  const subtotal = qty * unit_price;
  const net_revenue = parseFloat(Math.max(subtotal - discount, 0).toFixed(2));
  const tax_amount = parseFloat((net_revenue * (rate / 100)).toFixed(2));
  const gross_revenue = parseFloat((net_revenue + tax_amount).toFixed(2));

  const dateKey = parseInt(transaction_date.replace(/-/g, ''), 10);
  let dateRow = await db.get('SELECT date_key FROM Dim_Date WHERE date_key = ?', [dateKey], ['date_key']);
  if (!dateRow) {
    const [y, m, d] = transaction_date.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const day_of_week = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
    const month = m;
    const month_name = dateObj.toLocaleDateString('en-US', { month: 'long' });
    const quarter = `Q${Math.floor((month - 1) / 3) + 1}`;
    const is_weekend = (day_of_week === 'Saturday' || day_of_week === 'Sunday') ? 1 : 0;
    await db.run(`INSERT INTO Dim_Date (date_key, full_date, day_of_week, month, month_name, quarter, year, is_weekend) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [dateKey, transaction_date, day_of_week, month, month_name, quarter, y, is_weekend]);
  }

  await db.run(`INSERT INTO Fact_Revenue
    (order_id, date_key, customer_key, product_key, channel_key, quantity, unit_price, discount_amount, tax_amount, net_revenue, gross_revenue)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [order_id, dateKey, customer_key, product_key, channel_key, qty, unit_price, discount, tax_amount, net_revenue, gross_revenue]);
  const idRow = await db.get('SELECT last_insert_rowid() AS lastInsertRowid', [], ['lastInsertRowid']);
  const revenue_id = idRow ? idRow.lastInsertRowid : null;
  await recordAudit({
    userId: req.user.user_id,
    email: req.user.email,
    action: 'transaction.created',
    entityType: 'transaction',
    entityId: order_id,
    details: { gross_revenue, net_revenue, quantity: qty },
    ip: req.ip,
  });

  const newRecord = revenue_id ? await db.get(`${txSql} WHERE fr.revenue_id = ?`, [revenue_id], TX_COLUMNS) : null;

  res.status(201).json(newRecord || {});
}));

module.exports = router;