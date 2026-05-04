import { useState } from 'react'
import apiService from '../services/apiService.js'

const COMPONENTS = [
  'api-gateway', 'auth-service', 'payment-service',
  'notification-service', 'database-cluster', 'cache-layer',
  'cdn-edge', 'search-service', 'billing-service',
]
const ERROR_TYPES = ['CRASH', 'TIMEOUT', 'MEMORY_LEAK', 'CONNECTION_ERROR', 'AUTH_FAILURE', 'DEGRADED', 'UNKNOWN']
const SEVERITIES  = ['P0', 'P1', 'P2']

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)] }

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)) }

export default function SignalSimulator({ onSignalSent }) {
  const [component, setComponent]   = useState('api-gateway')
  const [errorType, setErrorType]   = useState('CRASH')
  const [severity, setSeverity]     = useState('P1')
  const [message, setMessage]       = useState('')
  const [burstCount, setBurstCount] = useState(10)
  const [sending, setSending]       = useState(false)
  const [result, setResult]         = useState(null)

  async function sendOne() {
    setSending(true)
    setResult(null)
    try {
      const res = await apiService.sendSignal({
        component_id: component,
        error_type: errorType,
        severity,
        message: message || `Manual test: ${errorType} on ${component}`,
      })
      setResult({ type: 'success', text: `✓ Signal queued — ID: ${res.data?.signal_id?.slice(0, 12)}…` })
      onSignalSent?.()
    } catch (err) {
      setResult({ type: 'error', text: `✗ ${err.message}` })
    } finally {
      setSending(false)
    }
  }

  async function sendBurst() {
    setSending(true)
    setResult(null)
    let success = 0, fail = 0

    // Send half the burst to same component (to test debouncing)
    const tasks = Array.from({ length: burstCount }, async (_, i) => {
      try {
        const comp = i < Math.ceil(burstCount / 2) ? component : pick(COMPONENTS)
        await apiService.sendSignal({
          component_id: comp,
          error_type: pick(ERROR_TYPES),
          severity: pick(SEVERITIES),
          message: `Burst signal #${i + 1} — ${pick(ERROR_TYPES)} on ${comp}`,
          payload: { burst: true, index: i },
        })
        success++
      } catch {
        fail++
      }
    })

    await Promise.all(tasks)
    setResult({
      type: 'success',
      text: `✓ Burst complete: ${success} accepted, ${fail} failed. Expect ~${Math.ceil(burstCount / 2) + 1} WorkItems (debounce).`,
    })
    setSending(false)
    onSignalSent?.()
  }

  async function sendDebounceTest() {
    setSending(true)
    setResult(null)

    // Send 5 signals for the SAME component rapidly — should produce 1 WorkItem
    for (let i = 0; i < 5; i++) {
      try {
        await apiService.sendSignal({
          component_id: component,
          error_type: errorType,
          severity,
          message: `Debounce test signal #${i + 1}`,
        })
      } catch {}
      await sleep(200)
    }

    setResult({
      type: 'success',
      text: `✓ Sent 5 rapid signals for "${component}". Expect exactly 1 WorkItem (debounced).`,
    })
    setSending(false)
    setTimeout(() => onSignalSent?.(), 2000)
  }

  return (
    <div className="glass-card" style={{ padding: '20px 24px' }}>
      <h3 style={{ marginBottom: 16, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: 8 }}>
        🛰 Signal Simulator
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 400 }}>
          Test signal ingestion & debouncing
        </span>
      </h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 14 }}>
        {/* Component */}
        <div className="form-group">
          <label className="form-label" htmlFor="sim-component">Component</label>
          <select id="sim-component" className="form-select" value={component} onChange={(e) => setComponent(e.target.value)}>
            {COMPONENTS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Error Type */}
        <div className="form-group">
          <label className="form-label" htmlFor="sim-error-type">Error Type</label>
          <select id="sim-error-type" className="form-select" value={errorType} onChange={(e) => setErrorType(e.target.value)}>
            {ERROR_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {/* Severity */}
        <div className="form-group">
          <label className="form-label" htmlFor="sim-severity">Severity</label>
          <select id="sim-severity" className="form-select" value={severity} onChange={(e) => setSeverity(e.target.value)}>
            {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {/* Burst count */}
        <div className="form-group">
          <label className="form-label" htmlFor="sim-burst-count">Burst Count</label>
          <input
            id="sim-burst-count"
            type="number"
            className="form-input"
            min={1} max={100}
            value={burstCount}
            onChange={(e) => setBurstCount(parseInt(e.target.value, 10))}
          />
        </div>
      </div>

      {/* Custom message */}
      <div className="form-group" style={{ marginBottom: 14 }}>
        <label className="form-label" htmlFor="sim-message">Custom Message (optional)</label>
        <input
          id="sim-message"
          type="text"
          className="form-input"
          placeholder={`e.g. High latency detected on ${component}`}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button id="btn-send-one" className="btn btn-primary btn-sm" onClick={sendOne} disabled={sending}>
          {sending ? '…' : '▶ Send 1 Signal'}
        </button>
        <button id="btn-send-burst" className="btn btn-secondary btn-sm" onClick={sendBurst} disabled={sending}>
          {sending ? '…' : `🚀 Send Burst (${burstCount})`}
        </button>
        <button id="btn-debounce-test" className="btn btn-ghost btn-sm" onClick={sendDebounceTest} disabled={sending}>
          {sending ? '…' : '🔄 Debounce Test (5 rapid)'}
        </button>
      </div>

      {/* Result */}
      {result && (
        <div className={`alert alert-${result.type === 'success' ? 'success' : 'error'}`} style={{ marginTop: 14, marginBottom: 0 }}>
          {result.text}
        </div>
      )}
    </div>
  )
}
