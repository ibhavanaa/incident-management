import { Link } from 'react-router-dom'
import MetricsBar from '../components/MetricsBar.jsx'
import Dashboard from '../components/Dashboard.jsx'

export default function HomePage() {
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
              <a
                href="/health"
                target="_blank"
                rel="noreferrer"
                id="link-health"
                className="btn btn-ghost btn-sm"
              >
                🔍 Health
              </a>
            </div>
          </div>
        </div>
      </nav>

      {/* ── Live metrics bar ────────────────────────────────────────── */}
      <MetricsBar />

      {/* ── Main content ────────────────────────────────────────────── */}
      <main style={{ flex: 1, padding: '28px 0 48px' }}>
        <div className="container">
          {/* Page header */}
          <div className="page-header">
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
              <div>
                <h1 style={{ marginBottom: 6 }}>Incident Dashboard</h1>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', margin: 0 }}>
                  Monitor active incidents • Triage alerts • Track resolution
                </p>
              </div>
            </div>
          </div>

          {/* Dashboard component */}
          <Dashboard />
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
        IMS · Production Incident Management System · Signals → Queue → Debounce → Workflow → RCA
      </footer>
    </div>
  )
}
