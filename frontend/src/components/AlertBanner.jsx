/**
 * AlertBanner.jsx
 *
 * Displays a floating alert banner when the driver is within 1 km of an
 * accident-prone zone. The banner shows:
 *   - Zone name and severity
 *   - Distance in metres
 *   - A close button to dismiss it manually
 *
 * It auto-dismisses when the zone alert clears (alert prop becomes null).
 *
 * Props:
 *   alert – object | null
 *     { id, name, severity, distance }
 *   onDismiss – callback() called when the user clicks ✕
 */

import React, { useEffect } from 'react';

// Map severity → human-readable emoji
const SEVERITY_EMOJI = { low: '⚠️', medium: '🟠', high: '🚨' };
const SEVERITY_LABEL = { low: 'Low',  medium: 'Medium', high: 'High' };

export default function AlertBanner({ alert, onDismiss }) {
  // Auto-dismiss after 8 seconds so it doesn't stay forever
  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(onDismiss, 8000);
    return () => clearTimeout(timer);
  }, [alert, onDismiss]);

  // Nothing to show
  if (!alert) return null;

  const { name, severity, distance } = alert;
  const emoji = SEVERITY_EMOJI[severity] || '⚠️';
  const label = SEVERITY_LABEL[severity] || severity;

  return (
    <div className="alert-banner-container" role="alert" aria-live="assertive">
      <div className={`alert-banner ${severity}`} id="alert-banner">
        {/* Header row */}
        <div className="alert-header">
          <span className="alert-icon" aria-hidden="true">{emoji}</span>
          <span className="alert-title">Accident-Prone Area Ahead!</span>
          <button
            id="alert-close-btn"
            className="alert-close-btn"
            onClick={onDismiss}
            aria-label="Dismiss alert"
          >✕</button>
        </div>

        {/* Details */}
        <div className="alert-body">
          <div className="alert-detail">
            📍 <strong>{name}</strong>
          </div>
          <div className="alert-detail" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className={`severity-badge ${severity}`}>
              {label} Severity
            </span>
          </div>
          <div className="alert-distance">
            {Math.round(distance)}
            <span>metres away</span>
          </div>
          <div className="alert-message">
            ⚡ Drive carefully and reduce your speed.
          </div>
        </div>
      </div>
    </div>
  );
}
