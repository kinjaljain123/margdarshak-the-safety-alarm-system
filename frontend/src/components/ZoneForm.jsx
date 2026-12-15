/**
 * ZoneForm.jsx
 *
 * A form for creating or editing an accident zone.
 * Used in the Admin page.
 *
 * Props:
 *   initialData – object (for edit mode) or null (for create mode)
 *   onSubmit    – callback(formData) – called when the form is submitted
 *   onCancel    – callback() – called when Cancel is clicked
 */

import React, { useState, useEffect } from 'react';

const EMPTY_FORM = {
  name: '',
  latitude: '',
  longitude: '',
  severity: 'medium',
  description: '',
};

export default function ZoneForm({ initialData, onSubmit, onCancel }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  // Populate form when editing an existing zone
  useEffect(() => {
    if (initialData) {
      setForm({
        name:        initialData.name        || '',
        latitude:    initialData.latitude    ?? '',
        longitude:   initialData.longitude   ?? '',
        severity:    initialData.severity    || 'medium',
        description: initialData.description || '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [initialData]);

  // ── Input handler ──────────────────────────────────────────
  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    // Clear error for that field on change
    setErrors(prev => ({ ...prev, [name]: '' }));
  }

  // ── Client-side validation ─────────────────────────────────
  function validate() {
    const errs = {};
    if (!form.name.trim())                          errs.name = 'Name is required';
    if (!form.latitude || isNaN(Number(form.latitude)))  errs.latitude = 'Valid latitude required';
    if (!form.longitude || isNaN(Number(form.longitude))) errs.longitude = 'Valid longitude required';
    const lat = Number(form.latitude);
    const lng = Number(form.longitude);
    if (!errs.latitude  && (lat < -90 || lat > 90))  errs.latitude  = 'Must be between -90 and 90';
    if (!errs.longitude && (lng < -180 || lng > 180)) errs.longitude = 'Must be between -180 and 180';
    return errs;
  }

  // ── Submit handler ─────────────────────────────────────────
  function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onSubmit({
      name:        form.name.trim(),
      latitude:    parseFloat(form.latitude),
      longitude:   parseFloat(form.longitude),
      severity:    form.severity,
      description: form.description.trim(),
    });
  }

  const isEditing = Boolean(initialData);

  return (
    <form className="zone-form" onSubmit={handleSubmit} noValidate>
      {/* Zone Name */}
      <div className="form-group">
        <label htmlFor="zone-name">Zone Name</label>
        <input
          id="zone-name"
          name="name"
          type="text"
          placeholder="e.g. Durgapura Intersection"
          value={form.name}
          onChange={handleChange}
          aria-required="true"
        />
        {errors.name && <span style={{ color: 'var(--high)', fontSize: 12 }}>{errors.name}</span>}
      </div>

      {/* Lat & Lng row */}
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="zone-lat">Latitude</label>
          <input
            id="zone-lat"
            name="latitude"
            type="number"
            step="any"
            placeholder="e.g. 26.8467"
            value={form.latitude}
            onChange={handleChange}
            aria-required="true"
          />
          {errors.latitude && <span style={{ color: 'var(--high)', fontSize: 12 }}>{errors.latitude}</span>}
        </div>
        <div className="form-group">
          <label htmlFor="zone-lng">Longitude</label>
          <input
            id="zone-lng"
            name="longitude"
            type="number"
            step="any"
            placeholder="e.g. 75.8070"
            value={form.longitude}
            onChange={handleChange}
            aria-required="true"
          />
          {errors.longitude && <span style={{ color: 'var(--high)', fontSize: 12 }}>{errors.longitude}</span>}
        </div>
      </div>

      {/* Severity */}
      <div className="form-group">
        <label htmlFor="zone-severity">Severity Level</label>
        <select
          id="zone-severity"
          name="severity"
          value={form.severity}
          onChange={handleChange}
        >
          <option value="low">⚠️ Low</option>
          <option value="medium">🟠 Medium</option>
          <option value="high">🚨 High</option>
        </select>
      </div>

      {/* Description */}
      <div className="form-group">
        <label htmlFor="zone-description">Description (optional)</label>
        <textarea
          id="zone-description"
          name="description"
          rows={3}
          placeholder="Describe why this area is accident-prone..."
          value={form.description}
          onChange={handleChange}
          style={{ resize: 'vertical' }}
        />
      </div>

      {/* Actions */}
      <div className="form-actions">
        <button
          id="zone-submit-btn"
          type="submit"
          className="btn-primary"
        >
          {isEditing ? '✏️ Update Zone' : '➕ Add Zone'}
        </button>
        {onCancel && (
          <button
            id="zone-cancel-btn"
            type="button"
            className="btn-secondary"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
