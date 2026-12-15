/**
 * App.jsx — Root application shell for Margdarshak.
 *
 * Responsibilities:
 *  - Manages global state: active page, mute toggle, zones data
 *  - Fetches all accident zones from the backend on mount and on demand
 *  - Renders <Navbar>, then conditionally <MapPage> or <AdminPage>
 *  - Shows a loading spinner and error banner while fetching zones
 */

import { useState, useEffect, useCallback } from 'react';
import Navbar    from './components/Navbar';
import MapPage   from './components/MapPage';
import AdminPage from './components/AdminPage';
import 'leaflet/dist/leaflet.css';
import './App.css';
import './index.css';

const API_BASE = 'http://localhost:5000/api';

export default function App() {
  const [page,   setPage]   = useState('map');   // 'map' | 'admin'
  const [muted,  setMuted]  = useState(false);
  const [zones,  setZones]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  /* ── Fetch zones from the backend ─────────────────────────── */
  const fetchZones = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/zones`);
      if (!res.ok) throw new Error(`Server responded ${res.status}`);
      const data = await res.json();
      setZones(data);
    } catch (err) {
      console.error('Failed to fetch zones:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchZones(); }, [fetchZones]);

  /* ── Render ────────────────────────────────────────────────── */
  return (
    <div className="app">
      <Navbar
        activePage={page}
        onPageChange={setPage}
        muted={muted}
        onToggleMute={() => setMuted(m => !m)}
      />

      <main className="main-content">
        {/* Global loading overlay */}
        {loading && (
          <div className="loading-state">
            <div className="spinner" />
            <span>Loading accident zones…</span>
          </div>
        )}

        {/* Global error banner */}
        {!loading && error && (
          <div style={{ padding: 24, width: '100%' }}>
            <div className="error-state">
              ⚠️ Could not connect to the backend: <strong>{error}</strong>
              <br />
              <span style={{ fontSize: 12, opacity: 0.8 }}>
                Make sure the backend is running on{' '}
                <code>http://localhost:5000</code>
              </span>
              <br />
              <button
                id="retry-btn"
                className="btn-secondary"
                style={{ marginTop: 12, display: 'inline-flex' }}
                onClick={fetchZones}
              >
                🔄 Retry
              </button>
            </div>
          </div>
        )}

        {/* Pages (rendered even while loading so map initialises) */}
        {!loading && !error && (
          <>
            {page === 'map' && (
              <MapPage
                zones={zones}
                muted={muted}
              />
            )}
            {page === 'admin' && (
              <AdminPage
                zones={zones}
                onZonesChange={fetchZones}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
