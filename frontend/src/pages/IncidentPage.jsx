import { useParams, Link } from 'react-router-dom'
import MetricsBar from '../components/MetricsBar.jsx'
import IncidentDetail from '../components/IncidentDetail.jsx'
import { useIncident } from '../hooks/useApi.js'

export default function IncidentPage() {
  const { id } = useParams()
  const { incident, loading, error, refetch } = useIncident(id)

  return (
    <div className="page-wrapper">
      {/* ── Navbar ─────────────────────────────────────────────────── */}
      <nav className="navbar">
        <div className="container">
          <div className="navbar-inner">
            <div className="navbar-logo">
              <div className="logo-icon">⚡</div>
              <span>IMS</span>
              <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '0.85rem' }}>
                Incident Management
              </span>
            </div>
            <div className="navbar-actions">
              <Link to="/" id="link-back-dashboard" className="btn btn-ghost btn-sm">
                ← Dashboard
              </Link>
              <button
                id="btn-refresh-incident"
                className="btn btn-secondary btn-sm"
                onClick={refetch}
                disabled={loading}
              >
                ↺ Refresh
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* ── Metrics bar ─────────────────────────────────────────────── */}
      <MetricsBar />

      {/* ── Main content ────────────────────────────────────────────── */}
      <main style={{ flex: 1, padding: '28px 0 48px' }}>
        <div className="container">
          {/* Loading */}
          {loading && (
            <div className="loading-center">
              <div className="spinner" />
              <span>Loading incident…</span>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div style={{ maxWidth: 520, margin: '60px auto' }}>
              <div className="alert alert-error" style={{ marginBottom: 20 }}>
                ⚠ {error}
              </div>
              <Link to="/" className="btn btn-secondary">← Back to Dashboard</Link>
            </div>
          )}

          {/* Incident detail */}
          {!loading && !error && incident && (
            <IncidentDetail incident={incident} onRefresh={refetch} />
          )}
        </div>
      </main>

      {/* ── Footer ──────────────────────────────────────────────────── */}
      <footer style={{
        borderTop: '1px solid var(--border-subtle)',
        padding: '16px 24px',
        textAlign: 'center',
        fontSize: '0.75rem',
        color: 'var(--text-muted)',
      }}>
        IMS · Production Incident Management System
      </footer>
    </div>
  )
}
