/**
 * zones.js — Express router for all /api/zones endpoints.
 *
 * Routes:
 *   GET    /api/zones           → return all accident zones
 *   GET    /api/zones/nearby    → return zones within a radius (Haversine SQL)
 *   POST   /api/zones           → create a new zone
 *   PUT    /api/zones/:id       → update an existing zone
 *   DELETE /api/zones/:id       → delete a zone
 */

const express = require('express');
const router  = express.Router();
const pool    = require('../db');

/* ---------------------------------------------------------------
 * Helper: validate that required zone fields are present and valid
 * --------------------------------------------------------------- */
function validateZone(body) {
  const { name, latitude, longitude, severity } = body;
  const errors = [];

  if (!name || String(name).trim() === '')
    errors.push('name is required');

  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);
  if (isNaN(lat) || lat < -90  || lat > 90)
    errors.push('latitude must be a number between -90 and 90');
  if (isNaN(lng) || lng < -180 || lng > 180)
    errors.push('longitude must be a number between -180 and 180');

  if (!['low', 'medium', 'high'].includes(severity))
    errors.push("severity must be 'low', 'medium', or 'high'");

  return errors;
}

/* ---------------------------------------------------------------
 * GET /api/zones
 * Returns every accident zone in the database, newest first.
 * --------------------------------------------------------------- */
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM accident_zones ORDER BY created_at DESC'
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('GET /api/zones error:', err.message);
    return res.status(500).json({ error: 'Database error', detail: err.message });
  }
});

/* ---------------------------------------------------------------
 * GET /api/zones/nearby?lat=&lng=&radius=
 *
 * Uses the Haversine formula inside PostgreSQL to return zones
 * within `radius` metres of the given lat/lng.
 * Default radius is 1000 m (1 km).
 * --------------------------------------------------------------- */
router.get('/nearby', async (req, res) => {
  const lat    = parseFloat(req.query.lat);
  const lng    = parseFloat(req.query.lng);
  const radius = parseFloat(req.query.radius) || 1000; // metres

  if (isNaN(lat) || isNaN(lng)) {
    return res.status(400).json({ error: 'lat and lng query parameters are required and must be numbers' });
  }

  /* Haversine formula in SQL:
   *  6371000 = Earth radius in metres
   *  The formula returns the great-circle distance between two points.
   */
  const sql = `
    SELECT *,
      ROUND(
        6371000 * acos(
          LEAST(1, cos(radians($1)) * cos(radians(latitude))
          * cos(radians(longitude) - radians($2))
          + sin(radians($1)) * sin(radians(latitude)))
        )
      ) AS distance_metres
    FROM accident_zones
    WHERE
      6371000 * acos(
        LEAST(1, cos(radians($1)) * cos(radians(latitude))
        * cos(radians(longitude) - radians($2))
        + sin(radians($1)) * sin(radians(latitude)))
      ) <= $3
    ORDER BY distance_metres ASC
  `;

  try {
    const result = await pool.query(sql, [lat, lng, radius]);
    return res.json(result.rows);
  } catch (err) {
    console.error('GET /api/zones/nearby error:', err.message);
    return res.status(500).json({ error: 'Database error', detail: err.message });
  }
});

/* ---------------------------------------------------------------
 * POST /api/zones
 * Creates a new accident zone. Requires: name, latitude, longitude, severity.
 * Optional: description.
 * --------------------------------------------------------------- */
router.post('/', async (req, res) => {
  const errors = validateZone(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  const { name, latitude, longitude, severity, description } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO accident_zones (name, latitude, longitude, severity, description)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name.trim(), parseFloat(latitude), parseFloat(longitude), severity, description || '']
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('POST /api/zones error:', err.message);
    return res.status(500).json({ error: 'Database error', detail: err.message });
  }
});

/* ---------------------------------------------------------------
 * PUT /api/zones/:id
 * Updates an existing zone. All fields are optional; only provided
 * fields will be updated (partial update pattern).
 * --------------------------------------------------------------- */
router.put('/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'id must be an integer' });
  }

  // Build dynamic SET clause only for fields that were sent
  const fields  = [];
  const values  = [];
  let   counter = 1;

  const allowed = ['name', 'latitude', 'longitude', 'severity', 'description'];
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      fields.push(`${field} = $${counter}`);
      values.push(req.body[field]);
      counter++;
    }
  }

  if (fields.length === 0) {
    return res.status(400).json({ error: 'No valid fields provided for update' });
  }

  // Validate only the fields that were provided
  const partialErrors = validateZone({
    name:      req.body.name      ?? 'placeholder',
    latitude:  req.body.latitude  ?? 0,
    longitude: req.body.longitude ?? 0,
    severity:  req.body.severity  ?? 'low',
  });
  // For partial updates we only care about errors on fields actually sent
  const relevantErrors = partialErrors.filter(e => {
    if (e.includes('name')      && req.body.name      === undefined) return false;
    if (e.includes('latitude')  && req.body.latitude  === undefined) return false;
    if (e.includes('longitude') && req.body.longitude === undefined) return false;
    if (e.includes('severity')  && req.body.severity  === undefined) return false;
    return true;
  });
  if (relevantErrors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: relevantErrors });
  }

  values.push(id);

  try {
    const result = await pool.query(
      `UPDATE accident_zones SET ${fields.join(', ')} WHERE id = $${counter} RETURNING *`,
      values
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: `Zone with id ${id} not found` });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('PUT /api/zones/:id error:', err.message);
    return res.status(500).json({ error: 'Database error', detail: err.message });
  }
});

/* ---------------------------------------------------------------
 * DELETE /api/zones/:id
 * Permanently removes a zone by its id.
 * --------------------------------------------------------------- */
router.delete('/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'id must be an integer' });
  }

  try {
    const result = await pool.query(
      'DELETE FROM accident_zones WHERE id = $1 RETURNING id, name',
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: `Zone with id ${id} not found` });
    }
    return res.json({ message: `Zone "${result.rows[0].name}" deleted successfully` });
  } catch (err) {
    console.error('DELETE /api/zones/:id error:', err.message);
    return res.status(500).json({ error: 'Database error', detail: err.message });
  }
});

module.exports = router;
