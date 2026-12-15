/**
 * MapPage.jsx
 *
 * The main live-map view for Margdarshak.
 *
 * Features:
 *  - Leaflet map centred on India (falls back to Jaipur) — zooms to user GPS
 *  - Danger zones rendered as coloured circles (radius = 500 m by default)
 *  - Popup on each circle with zone name, severity, and description
 *  - Blue "You are here" marker that follows the simulated / real position
 *  - Controls strip: Start/Stop GPS simulation, live location readout
 *  - AlertBanner when within 1 km of a zone; Web-Speech voice alert
 *  - Side panel listing all zones with severity badges
 *
 * Props:
 *   zones      – array of zone objects from the API
 *   muted      – boolean, suppress voice if true
 *   onZoneClick – callback(zone) to fly map to zone
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  MapContainer,
  TileLayer,
  Circle,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import AlertBanner from './AlertBanner';

// ── Fix Leaflet's broken default icon paths in Vite ──────────────
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom blue "you are here" marker
const youAreHereIcon = L.divIcon({
  className: '',
  html: `<div class="you-are-here-marker">
           <div class="you-are-here-dot"></div>
           <div class="you-are-here-ring"></div>
         </div>`,
  iconSize:   [28, 28],
  iconAnchor: [14, 14],
});

// Severity → circle colour mapping
const SEVERITY_COLOR = { low: '#f5c518', medium: '#ff7c29', high: '#ff3a3a' };
const SEVERITY_EMOJI = { low: '⚠️', medium: '🟠', high: '🚨' };

// Default centre (Jaipur, India)
const DEFAULT_CENTER = [26.9124, 75.7873];

/* ── Inner component: reacts to flyTo requests ─────────────────── */
function FlyToZone({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) {
      map.flyTo([target.latitude, target.longitude], 15, { duration: 1.2 });
    }
  }, [target, map]);
  return null;
}

/* ── Haversine distance in metres ─────────────────────────────── */
function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ── Voice alert helper ────────────────────────────────────────── */
function speakAlert(zoneName, severity) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const msg = new SpeechSynthesisUtterance(
    `Caution! ${severity} severity accident zone ahead: ${zoneName}. Please reduce your speed.`
  );
  msg.lang  = 'en-IN';
  msg.rate  = 0.95;
  msg.pitch = 1.05;
  window.speechSynthesis.speak(msg);
}

/* ═══════════════════════════════════════════════════════════════ */
export default function MapPage({ zones, muted }) {
  const [userPos,    setUserPos]    = useState(null);
  const [simulating, setSimulating] = useState(false);
  const [alert,      setAlert]      = useState(null);
  const [flyTarget,  setFlyTarget]  = useState(null);

  const watchIdRef    = useRef(null);
  const simTimerRef   = useRef(null);
  const lastAlertRef  = useRef(null);   // avoid re-announcing same zone
  const simIndexRef   = useRef(0);

  // ── Build a simple simulation path through Jaipur ──────────────
  const simPath = useRef(
    Array.from({ length: 200 }, (_, i) => ({
      lat: DEFAULT_CENTER[0] + (i - 100) * 0.0006,
      lng: DEFAULT_CENTER[1] + Math.sin(i * 0.15) * 0.004,
    }))
  );

  // ── Check proximity whenever position or zones change ──────────
  const checkProximity = useCallback(
    (lat, lng) => {
      if (!zones || zones.length === 0) return;
      let closest = null;
      let minDist = Infinity;
      for (const z of zones) {
        const d = haversine(lat, lng, z.latitude, z.longitude);
        if (d <= 1000 && d < minDist) {
          minDist = d;
          closest = { ...z, distance: d };
        }
      }
      if (closest) {
        // Only trigger voice / banner if it's a different zone or alert was cleared
        if (lastAlertRef.current !== closest.id) {
          lastAlertRef.current = closest.id;
          if (!muted) speakAlert(closest.name, closest.severity);
        }
        setAlert(closest);
      } else {
        lastAlertRef.current = null;
        setAlert(null);
      }
    },
    [zones, muted]
  );

  // ── Real GPS ────────────────────────────────────────────────────
  function startRealGPS() {
    if (!navigator.geolocation) return;
    stopSimulation();
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserPos({ lat: latitude, lng: longitude });
        checkProximity(latitude, longitude);
      },
      (err) => console.warn('GPS error:', err.message),
      { enableHighAccuracy: true, maximumAge: 2000 }
    );
  }

  // ── Simulation ──────────────────────────────────────────────────
  function startSimulation() {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    simIndexRef.current = 0;
    setSimulating(true);

    function tick() {
      const path = simPath.current;
      const idx  = simIndexRef.current % path.length;
      const pt   = path[idx];
      setUserPos({ lat: pt.lat, lng: pt.lng });
      checkProximity(pt.lat, pt.lng);
      simIndexRef.current++;
      simTimerRef.current = setTimeout(tick, 600);
    }
    tick();
  }

  function stopSimulation() {
    clearTimeout(simTimerRef.current);
    setSimulating(false);
  }

  // ── Cleanup on unmount ──────────────────────────────────────────
  useEffect(() => {
    return () => {
      clearTimeout(simTimerRef.current);
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, []);

  // ── Re-check proximity when zones load ─────────────────────────
  useEffect(() => {
    if (userPos) checkProximity(userPos.lat, userPos.lng);
  }, [zones]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleToggleSim() {
    if (simulating) stopSimulation();
    else            startSimulation();
  }

  function handleZoneClick(zone) {
    setFlyTarget(zone);
  }

  return (
    <div className="map-page">
      {/* ── Controls Strip ─────────────────────────────────────── */}
      <div className="controls-strip">
        <button
          id="simulate-btn"
          className={`simulate-btn ${simulating ? 'simulating' : ''}`}
          onClick={handleToggleSim}
        >
          {simulating ? '⏹ Stop Simulation' : '▶ Simulate Drive'}
        </button>

        <button
          id="real-gps-btn"
          className="simulate-btn"
          style={{ background: 'linear-gradient(135deg,#43b89c,#2a7a60)' }}
          onClick={startRealGPS}
        >
          📡 Use Real GPS
        </button>

        <div className="location-info">
          <div className="location-dot" />
          {userPos
            ? `📍 ${userPos.lat.toFixed(5)}, ${userPos.lng.toFixed(5)}`
            : 'Waiting for location…'}
          {simulating && <span className="status-pill">Simulating</span>}
        </div>
      </div>

      {/* ── Map + Side Panel ───────────────────────────────────── */}
      <div className="map-page-layout">
        {/* Alert banner (absolute, over the map) */}
        <div className="map-container" style={{ position: 'relative', flex: 1 }}>
          <AlertBanner alert={alert} onDismiss={() => setAlert(null)} />

          <MapContainer
            center={userPos ? [userPos.lat, userPos.lng] : DEFAULT_CENTER}
            zoom={13}
            className="leaflet-map"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* Fly-to handler */}
            <FlyToZone target={flyTarget} />

            {/* Danger zone circles */}
            {zones.map((z) => (
              <Circle
                key={z.id}
                center={[z.latitude, z.longitude]}
                radius={500}
                pathOptions={{
                  color:       SEVERITY_COLOR[z.severity] || '#f5c518',
                  fillColor:   SEVERITY_COLOR[z.severity] || '#f5c518',
                  fillOpacity: 0.18,
                  weight:      2,
                  dashArray:   z.severity === 'high' ? null : '6 4',
                }}
                eventHandlers={{ click: () => handleZoneClick(z) }}
              >
                <Popup>
                  <div className="popup-content">
                    <h4>
                      {SEVERITY_EMOJI[z.severity]} {z.name}
                    </h4>
                    <p>
                      <span className={`severity-badge ${z.severity}`}>
                        {z.severity.charAt(0).toUpperCase() + z.severity.slice(1)} Severity
                      </span>
                    </p>
                    {z.description && <p>{z.description}</p>}
                    <p style={{ marginBottom: 0, opacity: 0.5, fontSize: 11 }}>
                      {z.latitude.toFixed(5)}, {z.longitude.toFixed(5)}
                    </p>
                  </div>
                </Popup>
              </Circle>
            ))}

            {/* You-are-here marker */}
            {userPos && (
              <Marker
                position={[userPos.lat, userPos.lng]}
                icon={youAreHereIcon}
              >
                <Popup>
                  <div className="popup-content">
                    <h4>📍 You are here</h4>
                    <p style={{ marginBottom: 0 }}>
                      {userPos.lat.toFixed(5)}, {userPos.lng.toFixed(5)}
                    </p>
                  </div>
                </Popup>
              </Marker>
            )}
          </MapContainer>
        </div>

        {/* ── Side Panel ─────────────────────────────────────────── */}
        <aside className="side-panel">
          <div className="side-panel-header">
            <h3>🚦 Accident Zones ({zones.length})</h3>
          </div>

          {zones.length === 0 ? (
            <div style={{ padding: 16, color: 'var(--text-muted)', fontSize: 13 }}>
              No zones loaded yet. Add some in the Admin panel.
            </div>
          ) : (
            <div className="zones-list">
              {zones.map((z) => (
                <div
                  key={z.id}
                  className="zone-list-item"
                  onClick={() => handleZoneClick(z)}
                  title="Click to fly to this zone"
                >
                  <div className="zone-list-name">{z.name}</div>
                  <div className="zone-list-meta">
                    <span className={`severity-badge ${z.severity}`}>
                      {SEVERITY_EMOJI[z.severity]}{' '}
                      {z.severity.charAt(0).toUpperCase() + z.severity.slice(1)}
                    </span>
                  </div>
                  {z.description && (
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--text-muted)',
                        marginTop: 4,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {z.description}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
