import { useState } from 'react'
import apiService from '../services/apiService.js'

export default function RCAForm({ incident, onSubmitted }) {
  const [form, setForm] = useState({
    root_cause: '',
    fix_applied: '',
    prevention_steps: '',
    incident_start: incident?.start_time
      ? new Date(incident.start_time).toISOString().slice(0, 16)
      : '',
    incident_end: incident?.end_time
      ? new Date(incident.end_time).toISOString().slice(0, 16)
      : '',
    authored_by: '',
  })
  const [errors, setErrors]   = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [apiError, setApiError] = useState(null)

  const existingRCA = incident?.rca
  const isClosed    = incident?.status === 'CLOSED'

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: null }))
  }

  function validate() {
    const errs = {}
    if (!form.root_cause.trim() || form.root_cause.trim().length < 10)
      errs.root_cause = 'Root cause must be at least 10 characters'
    if (!form.fix_applied.trim() || form.fix_applied.trim().length < 10)
      errs.fix_applied = 'Fix applied must be at least 10 characters'
    if (!form.prevention_steps.trim() || form.prevention_steps.trim().length < 10)
      errs.prevention_steps = 'Prevention steps must be at least 10 characters'
    return errs
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }

    setSubmitting(true)
    setApiError(null)
    setSuccess(false)

    try {
      await apiService.submitRCA(incident.id, {
        ...form,
        incident_start: form.incident_start ? new Date(form.incident_start).toISOString() : undefined,
        incident_end:   form.incident_end   ? new Date(form.incident_end).toISOString()   : undefined,
        authored_by:    form.authored_by || 'analyst',
      })
      setSuccess(true)
      onSubmitted?.()
    } catch (err) {
      setApiError(err.message)
      if (err.details?.length) {
        const fieldErrs = {}
        err.details.forEach((d) => {
          if (d.includes('root_cause'))       fieldErrs.root_cause = d
          else if (d.includes('fix_applied')) fieldErrs.fix_applied = d
          else if (d.includes('prevention'))  fieldErrs.prevention_steps = d
        })
        setErrors(fieldErrs)
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (isClosed) {
    return (
      <div className="glass-card" style={{ padding: '20px 24px' }}>
        <h3 style={{ fontSize: '0.95rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          📋 Root Cause Analysis
        </h3>
        {existingRCA ? (
          <RCAReadView rca={existingRCA} />
        ) : (
          <div className="empty-state" style={{ padding: '24px 0' }}>
            <p>No RCA on record for this closed incident.</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="glass-card" style={{ padding: '20px 24px' }}>
      <h3 style={{ fontSize: '0.95rem', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
        📋 Root Cause Analysis
        {existingRCA && (
          <span className="badge" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.25)' }}>
            Submitted — editing
          </span>
        )}
      </h3>
      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 18 }}>
        RCA must be submitted before the incident can be closed.
      </p>

      {success && (
        <div className="alert alert-success" style={{ marginBottom: 16 }}>
          ✓ RCA submitted successfully. You can now close this incident.
        </div>
      )}
      {apiError && !success && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          ✗ {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit} id="rca-form" noValidate>
        {/* Timestamps row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="rca-start">Incident Start</label>
            <input
              id="rca-start"
              type="datetime-local"
              className="form-input"
              value={form.incident_start}
              onChange={(e) => set('incident_start', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="rca-end">Incident End</label>
            <input
              id="rca-end"
              type="datetime-local"
              className="form-input"
              value={form.incident_end}
              onChange={(e) => set('incident_end', e.target.value)}
            />
          </div>
        </div>

        {/* Root Cause */}
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label" htmlFor="rca-root-cause">
            Root Cause <span style={{ color: 'var(--p0-color)' }}>*</span>
          </label>
          <textarea
            id="rca-root-cause"
            className={`form-textarea ${errors.root_cause ? 'form-input-error' : ''}`}
            placeholder="What was the fundamental cause of this incident? (min 10 chars)"
            value={form.root_cause}
            onChange={(e) => set('root_cause', e.target.value)}
            style={{ minHeight: 90, borderColor: errors.root_cause ? 'var(--p0-color)' : undefined }}
            required
          />
          {errors.root_cause && <span className="form-error">{errors.root_cause}</span>}
        </div>

        {/* Fix Applied */}
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label" htmlFor="rca-fix-applied">
            Fix Applied <span style={{ color: 'var(--p0-color)' }}>*</span>
          </label>
          <textarea
            id="rca-fix-applied"
            className="form-textarea"
            placeholder="What immediate fix was applied to resolve the incident? (min 10 chars)"
            value={form.fix_applied}
            onChange={(e) => set('fix_applied', e.target.value)}
            style={{ minHeight: 90, borderColor: errors.fix_applied ? 'var(--p0-color)' : undefined }}
            required
          />
          {errors.fix_applied && <span className="form-error">{errors.fix_applied}</span>}
        </div>

        {/* Prevention Steps */}
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label" htmlFor="rca-prevention">
            Prevention Steps <span style={{ color: 'var(--p0-color)' }}>*</span>
          </label>
          <textarea
            id="rca-prevention"
            className="form-textarea"
            placeholder="What steps will prevent this from happening again? (min 10 chars)"
            value={form.prevention_steps}
            onChange={(e) => set('prevention_steps', e.target.value)}
            style={{ minHeight: 90, borderColor: errors.prevention_steps ? 'var(--p0-color)' : undefined }}
            required
          />
          {errors.prevention_steps && <span className="form-error">{errors.prevention_steps}</span>}
        </div>

        {/* Author */}
        <div className="form-group" style={{ marginBottom: 18 }}>
          <label className="form-label" htmlFor="rca-author">Authored By</label>
          <input
            id="rca-author"
            type="text"
            className="form-input"
            placeholder="Your name or team (optional)"
            value={form.authored_by}
            onChange={(e) => set('authored_by', e.target.value)}
          />
        </div>

        <button
          id="btn-submit-rca"
          type="submit"
          className="btn btn-primary"
          disabled={submitting}
        >
          {submitting ? '⏳ Submitting…' : existingRCA ? '↻ Update RCA' : '✓ Submit RCA'}
        </button>
      </form>

      {/* Existing RCA preview */}
      {existingRCA && !success && (
        <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border-subtle)' }}>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 10 }}>Current RCA on record:</p>
          <RCAReadView rca={existingRCA} />
        </div>
      )}
    </div>
  )
}

function RCAReadView({ rca }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {[
        { label: 'Root Cause',        value: rca.root_cause },
        { label: 'Fix Applied',       value: rca.fix_applied },
        { label: 'Prevention Steps',  value: rca.prevention_steps },
        { label: 'Authored By',       value: rca.authored_by },
      ].map(({ label, value }) => (
        <div key={label} className="meta-row" style={{ flexDirection: 'column', gap: 4 }}>
          <span className="meta-key">{label}</span>
          <span style={{ color: 'var(--text-primary)', fontSize: '0.875rem', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
            {value || '—'}
          </span>
        </div>
      ))}
    </div>
  )
}
