const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (_req, res) => {
  let connected = false;
  const counts = {};
  try {
    await db.exec('SELECT 1 AS connected');
    connected = true;
    const tables = [
      'Fact_Revenue',
      'Dim_Date',
      'Dim_Customer',
      'Dim_Product',
      'Dim_Category',
      'Dim_Channel',
    ];
    for (const table of tables) {
      try {
        const row = await db.get(`SELECT COUNT(*) AS c FROM ${table}`, [], ['c']);
        counts[table] = row ? row.c : null;
      } catch (_) {
        counts[table] = null;
      }
    }
  } catch (err) {
    counts.error = err.message;
  }

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: {
      connected,
      counts,
    },
  });
});

module.exports = router;