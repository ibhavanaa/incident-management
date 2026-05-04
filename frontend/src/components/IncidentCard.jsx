import { Link } from 'react-router-dom'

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

function formatDuration(seconds) {
  if (!seconds) return null
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return `${h}h ${m}m`
}

function timeAgo(dateStr) {
  if (!dateStr) return '—'
  const diff = Date.now() - new Date(dateStr).getTime()
  const s = Math.floor(diff / 1000)
  if (s < 60) return `${s}s ago`
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export default function IncidentCard({ incident }) {
  const sev = SEVERITY_META[incident.severity] || SEVERITY_META.P2
  const sta = STATUS_META[incident.status]   || STATUS_META.OPEN
  const mttr = formatDuration(incident.mttr_seconds)
  const hasRCA = !!incident.rca

  return (
    <Link
      to={`/incident/${incident.id}`}
      style={{ textDecoration: 'none' }}
      id={`incident-card-${incident.id}`}
    >
      <div
        className="glass-card"
        style={{
          padding: '18px 20px',
          cursor: 'pointer',
          borderLeft: `3px solid var(--${incident.severity === 'P0' ? 'p0' : incident.severity === 'P1' ? 'p1' : 'p2'}-color)`,
        }}
      >
        {/* Header row */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className={`badge ${sev.cls}`}>{sev.icon} {sev.label}</span>
            <span className={`badge ${sta.cls}`}>
              <span className={`status-dot ${sta.dot}`} style={{ width: 6, height: 6 }} />
              {sta.label}
            </span>
            {hasRCA && (
              <span className="badge" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.25)' }}>
                ✓ RCA
              </span>
            )}
          </div>
          <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', flexShrink: 0 }}>
            {timeAgo(incident.start_time)}
          </span>
        </div>

        {/* Title */}
        <h3 style={{
          fontSize: '0.9rem',
          fontWeight: 600,
          color: 'var(--text-primary)',
          marginBottom: 8,
          lineHeight: 1.4,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>
          {incident.title}
        </h3>

        {/* Meta row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px', marginBottom: 12 }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            📡 <span style={{ color: 'var(--text-secondary)' }}>{incident.component_id}</span>
          </span>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            📶 <span style={{ color: 'var(--text-secondary)' }}>{incident.signal_count} signal{incident.signal_count !== 1 ? 's' : ''}</span>
          </span>
          {mttr && (
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              ⏱ MTTR: <span style={{ color: 'var(--status-resolved)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{mttr}</span>
            </span>
          )}
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 10,
          borderTop: '1px solid var(--border-subtle)',
        }}>
          <span className="mono" style={{ fontSize: '0.7rem' }}>
            {incident.id.slice(0, 8)}…
          </span>
          <span style={{
            fontSize: '0.78rem',
            color: 'var(--text-accent)',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}>
            View details →
          </span>
        </div>
      </div>
    </Link>
  )
}
