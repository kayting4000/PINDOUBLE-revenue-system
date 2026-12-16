const express = require('express');
const router = express.Router();
const db = require('../db');
const asyncHandler = require('../async-handler');

const TABLES = ['Dim_Category', 'Dim_Product', 'Dim_Date', 'Dim_Customer', 'Dim_Channel', 'Fact_Revenue'];

const FOREIGN_KEYS = [
  { from_table: 'Fact_Revenue', from_column: 'date_key',      to_table: 'Dim_Date',      to_column: 'date_key' },
  { from_table: 'Fact_Revenue', from_column: 'customer_key',  to_table: 'Dim_Customer',  to_column: 'customer_key' },
  { from_table: 'Fact_Revenue', from_column: 'product_key',   to_table: 'Dim_Product',   to_column: 'product_key' },
  { from_table: 'Fact_Revenue', from_column: 'channel_key',   to_table: 'Dim_Channel',   to_column: 'channel_key' },
  { from_table: 'Dim_Product',  from_column: 'category_key',  to_table: 'Dim_Category',  to_column: 'category_key' },
];

const SAMPLE_QUERIES = [
  {
    name: 'KPIs by date range',
    description: 'Aggregate revenue metrics for a given date window (Star schema).',
    sql: `SELECT
  SUM(fr.gross_revenue) AS gross_revenue,
  SUM(fr.net_revenue)   AS net_revenue,
  COUNT(DISTINCT fr.order_id) AS total_orders,
  SUM(fr.quantity)      AS total_units
FROM Fact_Revenue fr
JOIN Dim_Date dd ON fr.date_key = dd.date_key
WHERE dd.full_date BETWEEN '2026-01-01' AND '2026-12-31';`
  },
  {
    name: 'Revenue by Category (Snowflake)',
    description: 'Multi-hop join: Fact_Revenue → Dim_Product → Dim_Category.',
    sql: `SELECT
  dcat.category_name,
  SUM(fr.gross_revenue) AS revenue,
  SUM(fr.quantity)      AS units_sold
FROM Fact_Revenue fr
JOIN Dim_Product dp   ON fr.product_key = dp.product_key
JOIN Dim_Category dcat ON dp.category_key = dcat.category_key
GROUP BY dcat.category_key, dcat.category_name
ORDER BY revenue DESC;`
  },
  {
    name: 'Revenue Trend by Month',
    description: 'Time-series revenue grouped by month from Dim_Date.',
    sql: `SELECT
  dd.month_name,
  dd.year,
  SUM(fr.gross_revenue) AS revenue
FROM Fact_Revenue fr
JOIN Dim_Date dd ON fr.date_key = dd.date_key
GROUP BY dd.year, dd.month, dd.month_name
ORDER BY dd.year, dd.month;`
  },
  {
    name: 'Top Customers by Gross Revenue',
    description: 'Fact joined to Dim_Customer dimension.',
    sql: `SELECT
  dc.full_name,
  dc.segment,
  SUM(fr.gross_revenue) AS revenue
FROM Fact_Revenue fr
JOIN Dim_Customer dc ON fr.customer_key = dc.customer_key
GROUP BY dc.customer_key, dc.full_name, dc.segment
ORDER BY revenue DESC
LIMIT 10;`
  },
];

router.get('/', asyncHandler(async (_req, res) => {
  const schemas = {};
  const counts = {};
  for (const table of TABLES) {
    schemas[table] = await db.all(`PRAGMA table_info(${table})`, [], ['cid','name','type','notnull','dflt_value','pk']);
    const countRow = await db.get(`SELECT COUNT(*) AS c FROM ${table}`, [], ['c']);
    counts[table] = countRow ? countRow.c : null;
  }

  res.json({
    schema_type: 'Hybrid Star / Snowflake',
    fact_table: 'Fact_Revenue',
    dimension_tables: ['Dim_Date', 'Dim_Customer', 'Dim_Channel', 'Dim_Product'],
    snowflake_hierarchy: 'Dim_Product.category_key → Dim_Category.category_key',
    tables: TABLES,
    schemas,
    foreign_keys: FOREIGN_KEYS,
    row_counts: counts,
    sample_queries: SAMPLE_QUERIES,
  });
}));

module.exports = router;