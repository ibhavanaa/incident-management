import { useState } from 'react'
import { Link } from 'react-router-dom'
import apiService from '../services/apiService.js'
import RCAForm from './RCAForm.jsx'

const SEVERITY_META = {
  P0: { cls: 'badge-p0', label: 'P0 Critical', icon: '🔴' },
  P1: { cls: 'badge-p1', label: 'P1 High',     icon: '🟠' },
  P2: { cls: 'badge-p2', label: 'P2 Low',      icon: '🟡' },
}

const STATUS_META = {
  OPEN:          { cls: 'badge-status-open',          dot: 'open',          label: 'Open' },
  INVESTIGATING: { cls: 'badge-status-investigating',  dot: 'investigating', label: 'Investigating' },
  RESOLVED:      { cls: 'badge-status-resolved',       dot: 'resolved',      label: 'Resolved' },
  CLOSED:        { cls: 'badge-status-closed',         dot: 'closed',        label: 'Closed' },
}

const STATUS_NEXT_LABEL = {
  INVESTIGATING: { label: '🔍 Start Investigating', cls: 'btn-secondary' },
  RESOLVED:      { label: '✅ Mark Resolved',        cls: 'btn-success' },
  CLOSED:        { label: '🔒 Close Incident',       cls: 'btn-ghost' },
}

function formatDuration(seconds) {
  if (!seconds && seconds !== 0) return '—'
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return `${h}h ${m}m`
}

function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  })
}

export default function IncidentDetail({ incident, onRefresh }) {
  const [transitioning, setTransitioning] = useState(false)
  const [transError, setTransError]       = useState(null)
  const [transSuccess, setTransSuccess]   = useState(null)

  const sev = SEVERITY_META[incident.severity] || SEVERITY_META.P2
  const sta = STATUS_META[incident.status]     || STATUS_META.OPEN
  const nextStates = incident.nextStates || []

  async function handleTransition(targetStatus) {
    setTransitioning(true)
    setTransError(null)
    setTransSuccess(null)
    try {
      await apiService.updateStatus(incident.id, targetStatus)
      setTransSuccess(`Incident moved to ${targetStatus}`)
      onRefresh?.()
    } catch (err) {
      setTransError(err.message)
    } finally {
      setTransitioning(false)
    }
  }

  return (
    <div className="fade-in">
      {/* ── Breadcrumb ───────────────────────────────────────────────── */}
      <div style={{ marginBottom: 20, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
        <Link to="/" style={{ color: 'var(--text-muted)' }}>Dashboard</Link>
        <span style={{ margin: '0 8px' }}>›</span>
        <span style={{ color: 'var(--text-secondary)' }}>Incident Detail</span>
      </div>

      {/* ── Header ──────────────────────────────────────────────────── */}
      <div className="glass-card" style={{ padding: '24px 28px', marginBottom: 20 }}>
        {/* Badges row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
          <span className={`badge ${sev.cls}`}>{sev.icon} {sev.label}</span>
          <span className={`badge ${sta.cls}`}>
            <span className={`status-dot ${sta.dot}`} />
            {sta.label}
          </span>
          {incident.rca && (
            <span className="badge" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.25)' }}>
              ✓ RCA Filed
            </span>
          )}
          {incident.alert_sent && (
            <span className="badge" style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--text-accent)', border: '1px solid rgba(99,102,241,0.25)' }}>
              📢 Alert Sent
            </span>
          )}
        </div>

        {/* Title */}
        <h1 style={{ fontSize: 'clamp(1rem, 2.5vw, 1.35rem)', marginBottom: 18, lineHeight: 1.4 }}>
          {incident.title}
        </h1>

        {/* Metadata grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px 24px', marginBottom: 20 }}>
          {[
            { key: 'Incident ID',  value: <span className="mono">{incident.id}</span> },
            { key: 'Component',    value: incident.component_id },
            { key: 'Signals',      value: `${incident.signal_count} signal${incident.signal_count !== 1 ? 's' : ''}` },
            { key: 'Started',      value: fmtDate(incident.start_time) },
            { key: 'Resolved At',  value: fmtDate(incident.end_time) },
            { key: 'MTTR',         value: <span style={{ color: 'var(--status-resolved)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{formatDuration(incident.mttr_seconds)}</span> },
          ].map(({ key, value }) => (
            <div className="meta-row" key={key}>
              <span className="meta-key">{key}</span>
              <span className="meta-value">{value}</span>
            </div>
          ))}
        </div>

        {/* Status transitions */}
        <div style={{ paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
          {transError && <div className="alert alert-error" style={{ marginBottom: 10 }}>⚠ {transError}</div>}
          {transSuccess && <div className="alert alert-success" style={{ marginBottom: 10 }}>✓ {transSuccess}</div>}

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginRight: 4 }}>Transition:</span>
            {nextStates.length === 0 && (
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {incident.status === 'CLOSED' ? '🔒 Terminal state — incident closed' : 'No transitions available'}
              </span>
            )}
            {nextStates.map((ns) => {
              const meta = STATUS_NEXT_LABEL[ns]
              if (!meta) return null
              const needsRCA = ns === 'CLOSED' && !incident.rca
              return (
                <button
                  key={ns}
                  id={`btn-transition-${ns.toLowerCase()}`}
                  className={`btn btn-sm ${meta.cls}`}
                  onClick={() => handleTransition(ns)}
                  disabled={transitioning || needsRCA}
                  title={needsRCA ? 'Submit RCA first before closing' : ''}
                >
                  {transitioning ? '⏳' : meta.label}
                  {needsRCA && ' (RCA required)'}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── Body: two-column ─────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.2fr)', gap: 20, alignItems: 'start' }}>
        {/* Left: Signals */}
        <div>
          <SignalList signals={incident.signals || []} signalCount={incident.signal_count} />
        </div>

        {/* Right: RCA Form */}
        <div>
          <RCAForm incident={incident} onSubmitted={onRefresh} />
        </div>
      </div>
    </div>
  )
}

function SignalList({ signals, signalCount }) {
  const [expanded, setExpanded] = useState(false)
  const shown = expanded ? signals : signals.slice(0, 5)

  return (
    <div className="glass-card" style={{ padding: '20px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          📡 Linked Signals
          <span className="badge" style={{ background: 'var(--brand-subtle)', color: 'var(--text-accent)', border: '1px solid rgba(99,102,241,0.25)' }}>
            {signalCount}
          </span>
        </h3>
        {signals.length > 5 && (
          <button className="btn btn-ghost btn-sm" onClick={() => setExpanded((v) => !v)}>
            {expanded ? '▲ Collapse' : `▼ Show all ${signals.length}`}
          </button>
        )}
      </div>

      {signals.length === 0 ? (
        <div className="empty-state" style={{ padding: '20px 0' }}>
          <p style={{ fontSize: '0.82rem' }}>
            Signals are processed async — check back shortly.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {shown.map((s, i) => (
            <div className="signal-item" key={s.signal_id || i}>
              <div className="signal-dot" style={{ marginTop: 6 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2, flexWrap: 'wrap' }}>
                  <span className={`badge badge-${(s.severity || 'P2').toLowerCase()}`} style={{ fontSize: '0.65rem' }}>
                    {s.severity}
                  </span>
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {s.error_type}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                    {s.createdAt ? new Date(s.createdAt).toLocaleTimeString() : ''}
                  </span>
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0, wordBreak: 'break-word' }}>
                  {s.message}
                </p>
                <span className="mono" style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                  {s.signal_id?.slice(0, 12)}…
                </span>
              </div>
            </div>
          ))}

          {!expanded && signals.length > 5 && (
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: 4 }}>
              +{signals.length - 5} more signals
            </p>
          )}
        </div>
      )}
    </div>
  )
}
