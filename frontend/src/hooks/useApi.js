import { useState, useEffect, useCallback } from 'react'
import apiService from '../services/apiService.js'

/**
 * useHealth — fetches /health every 15 seconds
 */
export function useHealth() {
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    try {
      const data = await apiService.getHealth()
      setHealth(data)
    } catch {
      setHealth(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetch()
    const id = setInterval(fetch, 15000)
    return () => clearInterval(id)
  }, [fetch])

  return { health, loading, refetch: fetch }
}

/**
 * useIncidents — fetches /incidents every 10 seconds
 */
export function useIncidents(filters = {}) {
  const [incidents, setIncidents] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetch = useCallback(async () => {
    try {
      const res = await apiService.getIncidents(filters)
      setIncidents(res.data?.incidents || [])
      setTotal(res.data?.total || 0)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [JSON.stringify(filters)])

  useEffect(() => {
    fetch()
    const id = setInterval(fetch, 10000)
    return () => clearInterval(id)
  }, [fetch])

  return { incidents, total, loading, error, refetch: fetch }
}

/**
 * useIncident — fetches single incident by ID
 */
export function useIncident(id) {
  const [incident, setIncident] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetch = useCallback(async () => {
    if (!id) return
    try {
      setLoading(true)
      const res = await apiService.getIncident(id)
      setIncident(res.data)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { fetch() }, [fetch])

  return { incident, loading, error, refetch: fetch }
}
