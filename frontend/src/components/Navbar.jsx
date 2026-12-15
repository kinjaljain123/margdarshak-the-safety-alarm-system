/**
 * Navbar.jsx
 *
 * Top navigation bar for Margdarshak.
 * Shows the app logo, page navigation (Map / Admin),
 * and the mute/unmute button for voice alerts.
 *
 * Props:
 *   activePage  – 'map' | 'admin'
 *   onPageChange – callback(page)
 *   muted       – boolean
 *   onToggleMute – callback()
 */

import React from 'react';

export default function Navbar({ activePage, onPageChange, muted, onToggleMute }) {
  return (
    <nav className="navbar" role="navigation" aria-label="Main navigation">
      {/* ── Brand ── */}
      <div className="navbar-brand">
        <span className="navbar-logo" aria-hidden="true">🛡️</span>
        <div>
          <div className="navbar-title">Margdarshak</div>
          <div className="navbar-subtitle">GPS Road Safety Alert System</div>
        </div>
      </div>

      {/* ── Page Nav ── */}
      <div className="navbar-nav">
        <button
          id="nav-map-btn"
          className={`nav-btn ${activePage === 'map' ? 'active' : ''}`}
          onClick={() => onPageChange('map')}
          aria-current={activePage === 'map' ? 'page' : undefined}
        >
          🗺️ Live Map
        </button>
        <button
          id="nav-admin-btn"
          className={`nav-btn ${activePage === 'admin' ? 'active' : ''}`}
          onClick={() => onPageChange('admin')}
          aria-current={activePage === 'admin' ? 'page' : undefined}
        >
          ⚙️ Admin
        </button>
      </div>

      {/* ── Mute toggle ── */}
      <div className="navbar-right">
        <button
          id="mute-toggle-btn"
          className={`mute-btn ${muted ? 'muted' : ''}`}
          onClick={onToggleMute}
          title={muted ? 'Voice alerts muted – click to unmute' : 'Voice alerts on – click to mute'}
          aria-pressed={muted}
        >
          {muted ? '🔇 Muted' : '🔊 Voice On'}
        </button>
      </div>
    </nav>
  );
}
