const express = require('express');
const cors = require('cors');
const db = require('./db');

const healthRoutes = require('./routes/health');
const dimensionsRoutes = require('./routes/dimensions');
const analyticsRoutes = require('./routes/analytics');
const transactionsRoutes = require('./routes/transactions');
const schemaMetadataRoutes = require('./routes/schema-metadata');
const auth = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true }));
app.use(express.json());

app.use('/api/auth', auth.router);
app.use('/api/health', healthRoutes);
app.use('/api/dimensions', auth.authenticate, dimensionsRoutes);
app.use('/api/analytics', auth.authenticate, analyticsRoutes);
app.use('/api/transactions', auth.authenticate, transactionsRoutes);
app.use('/api/schema-metadata', auth.authenticate, schemaMetadataRoutes);

app.get('/api', (_req, res) => {
  res.json({
    name: 'PINDOUBLE Revenue API',
    version: '1.0.0',
    description: 'PINDOUBLE Revenue System powered by a Star / Snowflake Schema data warehouse',
    endpoints: {
      health: 'GET /api/health',
      login: 'POST /api/auth/login',
      session: 'GET /api/auth/session',
      logout: 'POST /api/auth/logout',
      users: 'GET, POST /api/auth/users (admin)',
      audit: 'GET /api/auth/audit (admin)',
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

app.use((err, _req, res, _next) => {
  console.error('[ERP API] Request failed:', err);
  res.status(500).json({ error: 'Internal server error' });
});

async function startServer() {
  await auth.bootstrapAdmin();
  app.listen(PORT, () => {
    console.log(`[ERP API] Backend running on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('[ERP API] Startup failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = app;