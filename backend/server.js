/**
 * server.js — Main entry point for the Margdarshak backend.
 *
 * Sets up Express, enables CORS so the React frontend can talk to it,
 * mounts the /api/zones router, and starts listening on PORT (default 5000).
 */

const express = require('express');
const cors    = require('cors');
require('dotenv').config();

const zonesRouter = require('./routes/zones');

const app  = express();
const PORT = process.env.PORT || 5000;

/* ---------------------------------------------------------------
 * Middleware
 * --------------------------------------------------------------- */

// Allow cross-origin requests from the React dev server (port 5173)
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type'],
}));

// Parse incoming JSON request bodies
app.use(express.json());

/* ---------------------------------------------------------------
 * Routes
 * --------------------------------------------------------------- */

// Root endpoint — returns a friendly welcome/info response
app.get('/', (req, res) => {
  res.json({
    name:    'Margdarshak API',
    version: '1.0.0',
    description: 'GPS Road Safety Alert System — Backend',
    endpoints: {
      health: 'GET /health',
      zones:  'GET /api/zones',
      nearby: 'GET /api/zones/nearby?lat=&lng=&radius=',
      create: 'POST /api/zones',
      update: 'PUT /api/zones/:id',
      delete: 'DELETE /api/zones/:id',
    },
    frontend: 'http://localhost:5173',
  });
});

// Health-check endpoint — useful for quick "is the server up?" tests
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Margdarshak API is running' });
});

// Mount the accident zones router under /api/zones
app.use('/api/zones', zonesRouter);

/* ---------------------------------------------------------------
 * 404 handler — catches any request that didn't match a route above
 * --------------------------------------------------------------- */
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

/* ---------------------------------------------------------------
 * Global error handler — catches errors thrown inside route handlers
 * --------------------------------------------------------------- */
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error', detail: err.message });
});

/* ---------------------------------------------------------------
 * Start server
 * --------------------------------------------------------------- */
app.listen(PORT, () => {
  console.log(`✅  Margdarshak backend running on http://localhost:${PORT}`);
  console.log(`    Health check: http://localhost:${PORT}/health`);
  console.log(`    Zones API:    http://localhost:${PORT}/api/zones`);
});
