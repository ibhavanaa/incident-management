import { useHealth } from '../hooks/useApi.js'

export default function MetricsBar() {
  const { health, loading } = useHealth()

  const svc = health?.services || {}
  const metrics = health?.metrics || {}

  const allHealthy =
    svc.postgres?.status === 'healthy' &&
    svc.mongodb?.status === 'healthy' &&
    svc.redis?.status === 'healthy'

  return (
    <div className="metrics-bar">
      {/* System Status */}
      <div className="metric-item">
        <span className="metric-label">System</span>
        <span className={`metric-value ${loading ? '' : allHealthy ? 'healthy' : 'degraded'}`}>
          {loading ? '—' : allHealthy ? '● Operational' : '● Degraded'}
        </span>
      </div>

      {/* PostgreSQL */}
      <div className="metric-item">
        <span className="metric-label">Postgres</span>
        <span className={`metric-value ${svc.postgres?.status === 'healthy' ? 'healthy' : 'degraded'}`}>
          {loading ? '—' : svc.postgres?.status === 'healthy' ? '✓ OK' : '✗ Down'}
        </span>
      </div>

      {/* MongoDB */}
      <div className="metric-item">
        <span className="metric-label">MongoDB</span>
        <span className={`metric-value ${svc.mongodb?.status === 'healthy' ? 'healthy' : 'degraded'}`}>
          {loading ? '—' : svc.mongodb?.status === 'healthy' ? '✓ OK' : '✗ Down'}
        </span>
      </div>

      {/* Redis */}
      <div className="metric-item">
        <span className="metric-label">Redis</span>
        <span className={`metric-value ${svc.redis?.status === 'healthy' ? 'healthy' : 'degraded'}`}>
          {loading ? '—' : svc.redis?.status === 'healthy' ? '✓ OK' : '✗ Down'}
        </span>
      </div>

      {/* Queue */}
      <div className="metric-item">
        <span className="metric-label">Queue</span>
        <span className="metric-value">
          {loading ? '—' : `${svc.queue?.jobs?.waiting ?? 0}W / ${svc.queue?.jobs?.active ?? 0}A`}
        </span>
      </div>

      {/* Total Signals */}
      <div className="metric-item">
        <span className="metric-label">Signals</span>
        <span className="metric-value">{loading ? '—' : (metrics.totalSignals ?? 0).toLocaleString()}</span>
      </div>

      {/* Work Items */}
      <div className="metric-item">
        <span className="metric-label">WorkItems</span>
        <span className="metric-value">{loading ? '—' : (metrics.totalWorkItemsCreated ?? 0).toLocaleString()}</span>
      </div>

      {/* Errors */}
      <div className="metric-item">
        <span className="metric-label">Errors</span>
        <span className={`metric-value ${metrics.totalErrors > 0 ? 'warning' : ''}`}>
          {loading ? '—' : metrics.totalErrors ?? 0}
        </span>
      </div>

      {/* Uptime */}
      <div className="metric-item">
        <span className="metric-label">Uptime</span>
        <span className="metric-value">
          {loading ? '—' : health?.uptime_seconds != null
            ? `${Math.floor(health.uptime_seconds / 60)}m ${health.uptime_seconds % 60}s`
            : '—'}
        </span>
      </div>
    </div>
  )
}
