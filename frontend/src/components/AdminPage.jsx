/**
 * AdminPage.jsx
 *
 * The admin panel for managing accident zones.
 *
 * Features:
 *  - Table of all zones with Edit / Delete actions
 *  - "Add Zone" card with ZoneForm (inline, no modal)
 *  - Edit mode: clicking Edit pre-fills the form
 *  - Toast notifications for create / update / delete feedback
 *  - Loading and error states
 *
 * Props:
 *   zones       – array of zone objects
 *   onZonesChange – callback() to trigger a data refresh in App
 */

import React, { useState, useCallback } from 'react';
import ZoneForm from './ZoneForm';

const API = 'http://localhost:5000/api/zones';

/* ── Simple toast hook ─────────────────────────────────────────── */
function useToast() {
  const [toast, setToast] = useState(null);
  const show = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);
  return { toast, show };
}

const SEVERITY_EMOJI = { low: '⚠️', medium: '🟠', high: '🚨' };

export default function AdminPage({ zones, onZonesChange }) {
  const [editingZone, setEditingZone] = useState(null); // null = add mode
  const [loadingId,   setLoadingId]   = useState(null); // id being deleted
  const [formBusy,    setFormBusy]    = useState(false);
  const { toast, show } = useToast();

  /* ── Create ─────────────────────────────────────────────────── */
  async function handleCreate(data) {
    setFormBusy(true);
    try {
      const res = await fetch(API, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        show(err.error || 'Failed to create zone', 'error');
        return;
      }
      show('✅ Zone created successfully!');
      onZonesChange();
    } catch {
      show('❌ Network error — is the backend running?', 'error');
    } finally {
      setFormBusy(false);
    }
  }

  /* ── Update ─────────────────────────────────────────────────── */
  async function handleUpdate(data) {
    if (!editingZone) return;
    setFormBusy(true);
    try {
      const res = await fetch(`${API}/${editingZone.id}`, {
        method:  'PUT',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        show(err.error || 'Failed to update zone', 'error');
        return;
      }
      show('✅ Zone updated!');
      setEditingZone(null);
      onZonesChange();
    } catch {
      show('❌ Network error — is the backend running?', 'error');
    } finally {
      setFormBusy(false);
    }
  }

  /* ── Delete ─────────────────────────────────────────────────── */
  async function handleDelete(zone) {
    if (!window.confirm(`Delete zone "${zone.name}"? This cannot be undone.`)) return;
    setLoadingId(zone.id);
    try {
      const res = await fetch(`${API}/${zone.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        show(err.error || 'Failed to delete zone', 'error');
        return;
      }
      show(`🗑️ "${zone.name}" deleted.`);
      if (editingZone?.id === zone.id) setEditingZone(null);
      onZonesChange();
    } catch {
      show('❌ Network error', 'error');
    } finally {
      setLoadingId(null);
    }
  }

  const isEditing = Boolean(editingZone);

  return (
    <div className="admin-page">
      <h2>⚙️ Admin — Manage Accident Zones</h2>

      <div className="admin-layout">
        {/* ── Form card ───────────────────────────────────────── */}
        <div className="card">
          <h3>{isEditing ? '✏️ Edit Zone' : '➕ Add New Zone'}</h3>
          {formBusy && (
            <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Saving…</span>
            </div>
          )}
          <ZoneForm
            key={editingZone ? editingZone.id : 'new'}
            initialData={editingZone}
            onSubmit={isEditing ? handleUpdate : handleCreate}
            onCancel={isEditing ? () => setEditingZone(null) : null}
          />
        </div>

        {/* ── Table card ──────────────────────────────────────── */}
        <div className="card">
          <h3>🗂️ All Zones</h3>

          {zones.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: 13, padding: '12px 0' }}>
              No zones yet. Add one using the form.
            </div>
          ) : (
            <div className="zones-table-wrap">
              <table className="zones-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Severity</th>
                    <th>Lat</th>
                    <th>Lng</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {zones.map((z) => (
                    <tr key={z.id} className={editingZone?.id === z.id ? 'editing-row' : ''}>
                      <td className="name-cell" title={z.description || z.name}>
                        {z.name}
                      </td>
                      <td>
                        <span className={`severity-badge ${z.severity}`}>
                          {SEVERITY_EMOJI[z.severity]}{' '}
                          {z.severity.charAt(0).toUpperCase() + z.severity.slice(1)}
                        </span>
                      </td>
                      <td>{z.latitude.toFixed(4)}</td>
                      <td>{z.longitude.toFixed(4)}</td>
                      <td className="actions-cell">
                        <button
                          id={`edit-zone-${z.id}`}
                          className="btn-edit"
                          onClick={() => setEditingZone(z)}
                          disabled={loadingId === z.id}
                        >
                          ✏️ Edit
                        </button>
                        <button
                          id={`delete-zone-${z.id}`}
                          className="btn-danger"
                          onClick={() => handleDelete(z)}
                          disabled={loadingId === z.id}
                        >
                          {loadingId === z.id ? '…' : '🗑️'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Stats footer */}
          <div style={{
            marginTop: 16,
            paddingTop: 12,
            borderTop: '1px solid var(--border)',
            display: 'flex',
            gap: 16,
            fontSize: 12,
            color: 'var(--text-muted)',
          }}>
            <span>Total: <strong style={{ color: 'var(--text-primary)' }}>{zones.length}</strong></span>
            <span>🚨 High: <strong style={{ color: 'var(--high)' }}>{zones.filter(z => z.severity === 'high').length}</strong></span>
            <span>🟠 Medium: <strong style={{ color: 'var(--medium)' }}>{zones.filter(z => z.severity === 'medium').length}</strong></span>
            <span>⚠️ Low: <strong style={{ color: 'var(--low)' }}>{zones.filter(z => z.severity === 'low').length}</strong></span>
          </div>
        </div>
      </div>

      {/* ── Toast ───────────────────────────────────────────────── */}
      {toast && (
        <div className={`toast ${toast.type}`} role="status" aria-live="polite">
          {toast.msg}
        </div>
      )}
    </div>
  );
}
