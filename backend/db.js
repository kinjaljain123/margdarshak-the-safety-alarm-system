/**
 * db.js — Database connection pool using the "pg" package.
 *
 * We use a connection pool so that multiple concurrent API requests
 * can reuse existing connections instead of opening a new one each time.
 */

const { Pool } = require('pg');
require('dotenv').config();

// Create a pool with credentials from the .env file
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME     || 'margdarshak',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

// Quick test: log a message once the pool is ready
pool.on('connect', () => {
  // Uncomment the next line for verbose connection logging during development
  // console.log('New client connected to PostgreSQL');
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err.message);
});

module.exports = pool;
