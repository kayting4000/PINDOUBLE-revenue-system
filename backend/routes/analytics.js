const express = require('express');
const router = express.Router();
const db = require('../db');
const asyncHandler = require('../async-handler');

function buildWhere(req) {
  const { startDate, endDate, categoryKey, channelKey, segment } = req.query;
  const conditions = [];
  const params = [];
  if (startDate) { conditions.push('dd.full_date >= ?'); params.push(startDate); }
  if (endDate) { conditions.push('dd.full_date <= ?'); params.push(endDate); }
  if (categoryKey) { conditions.push('dp.category_key = ?'); params.push(categoryKey); }
  if (channelKey) { conditions.push('dch.channel_key = ?'); params.push(channelKey); }
  if (segment) { conditions.push('dc.segment = ?'); params.push(segment); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return { where, params };
}

const fullJoin = `
FROM Fact_Revenue fr
JOIN Dim_Date dd ON fr.date_key = dd.date_key
JOIN Dim_Customer dc ON fr.customer_key = dc.customer_key
JOIN Dim_Product dp ON fr.product_key = dp.product_key
JOIN Dim_Category dcat ON dp.category_key = dcat.category_key
JOIN Dim_Channel dch ON fr.channel_key = dch.channel_key
`;

const KPI_COLUMNS = ['grossRevenue','netRevenue','totalDiscounts','totalTax','totalOrders','totalUnits','averageOrderValue'];
const DATE_COLUMNS = ['date_key','full_date','day_of_week','month','month_name','quarter','year','is_weekend','revenue','netRevenue','units','orders'];
const CAT_COLUMNS = ['category_key','category_name','department','revenue','netRevenue','units','orders'];
const CHAN_COLUMNS = ['channel_key','channel_name','platform','payment_method','revenue','netRevenue','units','orders'];

router.get('/kpis', asyncHandler(async (req, res) => {
  const { where, params } = buildWhere(req);
  const row = await db.get(`
    SELECT COALESCE(SUM(fr.gross_revenue),0) AS grossRevenue,
           COALESCE(SUM(fr.net_revenue),0) AS netRevenue,
           COALESCE(SUM(fr.discount_amount),0) AS totalDiscounts,
           COALESCE(SUM(fr.tax_amount),0) AS totalTax,
           COUNT(DISTINCT fr.order_id) AS totalOrders,
           COALESCE(SUM(fr.quantity),0) AS totalUnits,
           COALESCE(CASE WHEN COUNT(DISTINCT fr.order_id)>0 THEN SUM(fr.gross_revenue)/COUNT(DISTINCT fr.order_id) END,0) AS averageOrderValue
    ${fullJoin} ${where}`, params, KPI_COLUMNS);
  res.json(row || {});
}));

router.get('/by-date', asyncHandler(async (req, res) => {
  const { where, params } = buildWhere(req);
  const rows = await db.all(`
    SELECT dd.date_key, dd.full_date, dd.day_of_week, dd.month, dd.month_name, dd.quarter, dd.year, dd.is_weekend,
           COALESCE(SUM(fr.gross_revenue),0) AS revenue,
           COALESCE(SUM(fr.net_revenue),0) AS netRevenue,
           COALESCE(SUM(fr.quantity),0) AS units,
           COUNT(DISTINCT fr.order_id) AS orders
    ${fullJoin}
    GROUP BY dd.date_key, dd.full_date, dd.day_of_week, dd.month, dd.month_name, dd.quarter, dd.year, dd.is_weekend
    ORDER BY dd.date_key ASC`, params, DATE_COLUMNS);
  res.json(rows);
}));

router.get('/by-category', asyncHandler(async (req, res) => {
  const { where, params } = buildWhere(req);
  // Demonstrates the Snowflake multi-hop join: Fact_Revenue -> Dim_Product -> Dim_Category
  const rows = await db.all(`
    SELECT dcat.category_key, dcat.category_name, dcat.department,
           COALESCE(SUM(fr.gross_revenue),0) AS revenue,
           COALESCE(SUM(fr.net_revenue),0) AS netRevenue,
           COALESCE(SUM(fr.quantity),0) AS units,
           COUNT(DISTINCT fr.order_id) AS orders
    ${fullJoin}
    GROUP BY dcat.category_key, dcat.category_name, dcat.department
    ORDER BY revenue DESC`, params, CAT_COLUMNS);
  res.json(rows);
}));

router.get('/by-channel', asyncHandler(async (req, res) => {
  const { where, params } = buildWhere(req);
  const rows = await db.all(`
    SELECT dch.channel_key, dch.channel_name, dch.platform, dch.payment_method,
           COALESCE(SUM(fr.gross_revenue),0) AS revenue,
           COALESCE(SUM(fr.net_revenue),0) AS netRevenue,
           COALESCE(SUM(fr.quantity),0) AS units,
           COUNT(DISTINCT fr.order_id) AS orders
    ${fullJoin}
    GROUP BY dch.channel_key, dch.channel_name, dch.platform, dch.payment_method
    ORDER BY revenue DESC`, params, CHAN_COLUMNS);
  res.json(rows);
}));

module.exports = router;