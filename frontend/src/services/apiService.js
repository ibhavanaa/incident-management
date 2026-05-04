import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || ''

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// Response interceptor for unified error handling
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      'Network error'
    const details = error.response?.data?.details || []
    const err = new Error(message)
    err.status = error.response?.status
    err.details = details
    return Promise.reject(err)
  }
)

const apiService = {
  // ── Signal ───────────────────────────────────────────────────────────────
  sendSignal: (data) => api.post('/signal', data),

  // ── Incidents ─────────────────────────────────────────────────────────────
  getIncidents: (params = {}) => api.get('/incidents', { params }),
  getIncident: (id) => api.get(`/incident/${id}`),
  updateStatus: (id, status) => api.put(`/incident/${id}/status`, { status }),

  // ── RCA ──────────────────────────────────────────────────────────────────
  submitRCA: (id, data) => api.post(`/incident/${id}/rca`, data),

  // ── Health ───────────────────────────────────────────────────────────────
  getHealth: () => api.get('/health'),
}

export default apiService
