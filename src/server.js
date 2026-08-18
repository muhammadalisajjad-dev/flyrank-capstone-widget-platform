require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');
const { v4: uuidv4 } = require('uuid');

const widgetRoutes = require('./routes/widgets');
const submissionRoutes = require('./routes/submissions');
const dashboardRoutes = require('./routes/dashboard');
const publicRoutes = require('./routes/public');

const app = express();
const PORT = process.env.PORT || 3000;

// ── CORS ──────────────────────────────────────────────────────────
app.use(cors({
  origin: '*', // public submission endpoint accepts any origin
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-Api-Key']
}));

app.use(express.json({ limit: '10kb' })); // reject oversized payloads

// ── Routes ────────────────────────────────────────────────────────
app.use('/widgets', widgetRoutes);
app.use('/submissions', submissionRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/', publicRoutes);

// ── Health ────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Seed: create a default tenant on first run ────────────────────
const existing = db.prepare('SELECT * FROM tenants LIMIT 1').get();
if (!existing) {
  const tenantId = uuidv4();
  const apiKey = 'test-api-key-' + uuidv4().split('-')[0];
  db.prepare('INSERT INTO tenants (id, name, api_key) VALUES (?, ?, ?)')
    .run(tenantId, 'Demo Tenant', apiKey);
  console.log('─────────────────────────────────────');
  console.log('Demo tenant created!');
  console.log(`Tenant ID : ${tenantId}`);
  console.log(`API Key   : ${apiKey}`);
  console.log('─────────────────────────────────────');
}

// ── Start ─────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});