const express = require('express');
const cors = require('cors');
const db = require('./db');

const healthRoutes = require('./routes/health');
const dimensionsRoutes = require('./routes/dimensions');
const analyticsRoutes = require('./routes/analytics');
const transactionsRoutes = require('./routes/transactions');
const schemaMetadataRoutes = require('./routes/schema-metadata');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true }));
app.use(express.json());

app.use('/api/health', healthRoutes);
app.use('/api/dimensions', dimensionsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/transactions', transactionsRoutes);
app.use('/api/schema-metadata', schemaMetadataRoutes);

app.get('/api', (_req, res) => {
  res.json({
    name: 'PINDOUBLE Revenue API',
    version: '1.0.0',
    description: 'PINDOUBLE Revenue System powered by a Star / Snowflake Schema data warehouse',
    endpoints: {
      health: 'GET /api/health',
      dimensions: 'GET /api/dimensions',
      kpis: 'GET /api/analytics/kpis?startDate=&endDate=&categoryKey=&channelKey=&segment=',
      byDate: 'GET /api/analytics/by-date',
      byCategory: 'GET /api/analytics/by-category',
      byChannel: 'GET /api/analytics/by-channel',
      transactions: 'GET /api/transactions?page=&limit=',
      createTransaction: 'POST /api/transactions',
      schemaMetadata: 'GET /api/schema-metadata',
    },
  });
});

app.listen(PORT, () => {
  console.log(`[ERP API] Backend running on http://localhost:${PORT}`);
});

module.exports = app;