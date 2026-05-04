import { useState } from 'react'
import IncidentCard from './IncidentCard.jsx'
import SignalSimulator from './SignalSimulator.jsx'
import { useIncidents } from '../hooks/useApi.js'

const SEVERITY_ORDER = { P0: 0, P1: 1, P2: 2 }

export default function Dashboard() {
  const [filters, setFilters] = useState({})
  const [showSim, setShowSim] = useState(false)
  const { incidents, total, loading, error, refetch } = useIncidents(filters)

  const sorted = [...incidents].sort(
    (a, b) => (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9)
  )

  // Counts per status
  const counts = incidents.reduce((acc, inc) => {
    acc[inc.status] = (acc[inc.status] || 0) + 1
    return acc
  }, {})

  function handleFilterChange(key, value) {
    setFilters((prev) => {
      const next = { ...prev }
      if (value === '' || value === 'ALL') delete next[key]
      else next[key] = value
      return next
    })
  }

  return (
    <div className="fade-in">
      {/* ── Summary strip ────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        {[
          { label: 'Total',        value: total,                   color: 'var(--text-primary)' },
          { label: 'Open',         value: counts.OPEN || 0,        color: 'var(--status-open)' },
          { label: 'Investigating',value: counts.INVESTIGATING || 0,color: 'var(--status-investigating)' },
          { label: 'Resolved',     value: counts.RESOLVED || 0,    color: 'var(--status-resolved)' },
          { label: 'Closed',       value: counts.CLOSED || 0,      color: 'var(--status-closed)' },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="glass-card"
            style={{ padding: '14px 22px', flex: '1 1 120px', minWidth: 110 }}
          >
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color, fontFamily: 'var(--font-mono)', lineHeight: 1 }}>
              {loading ? '—' : value}
            </div>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {label}
            </div>
          </div>
        ))}
      </div>

      {/* ── Controls ─────────────────────────────────────────────────── */}
      <div className="section-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 className="section-title">⚡ Active Incidents</h2>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Auto-refresh every 10s
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Severity filter */}
          <select
            id="filter-severity"
            className="form-select"
            style={{ width: 'auto', padding: '7px 12px' }}
            onChange={(e) => handleFilterChange('severity', e.target.value)}
          >
            <option value="ALL">All Severities</option>
            <option value="P0">🔴 P0 Critical</option>
            <option value="P1">🟠 P1 High</option>
            <option value="P2">🟡 P2 Low</option>
          </select>

          {/* Status filter */}
          <select
            id="filter-status"
            className="form-select"
            style={{ width: 'auto', padding: '7px 12px' }}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="INVESTIGATING">Investigating</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>

          <button id="btn-refresh" className="btn btn-ghost btn-sm" onClick={refetch}>
            ↺ Refresh
          </button>

          <button
            id="btn-toggle-simulator"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowSim((v) => !v)}
          >
            {showSim ? '▲ Hide' : '▼ Simulator'}
          </button>
        </div>
      </div>

      {/* ── Signal Simulator (collapsible) ───────────────────────────── */}
      {showSim && (
        <div style={{ marginBottom: 24 }}>
          <SignalSimulator onSignalSent={refetch} />
        </div>
      )}

      {/* ── Error state ──────────────────────────────────────────────── */}
      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          ⚠ Failed to fetch incidents: {error}
        </div>
      )}

      {/* ── Loading state ────────────────────────────────────────────── */}
      {loading && (
        <div className="loading-center">
          <div className="spinner" />
          <span>Loading incidents…</span>
        </div>
      )}

      {/* ── Empty state ──────────────────────────────────────────────── */}
      {!loading && !error && sorted.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">🎉</div>
          <h3>No incidents found</h3>
          <p>
            {Object.keys(filters).length > 0
              ? 'No incidents match your current filters.'
              : 'Use the Signal Simulator to generate test incidents.'}
          </p>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowSim(true)}>
            Open Simulator
          </button>
        </div>
      )}

      {/* ── Incident Grid ────────────────────────────────────────────── */}
      {!loading && sorted.length > 0 && (
        <div className="incident-grid">
          {sorted.map((inc) => (
            <IncidentCard key={inc.id} incident={inc} />
          ))}
        </div>
      )}
    </div>
  )
}
