import { useState, useEffect, useCallback, useRef } from 'react'
import './HealthIndicator.css'

const HEALTHZ_URL = '/healthz'
const POLL_INTERVAL_MS = 30000

async function fetchHealth() {
  const res = await fetch(HEALTHZ_URL)
  if (res.ok) {
    const data = await res.json()
    return data.status === 'healthy' ? 'healthy' : 'unhealthy'
  }
  return 'unhealthy'
}

export default function HealthIndicator() {
  const [status, setStatus] = useState('loading') // 'loading' | 'healthy' | 'unhealthy' | 'error'
  const [lastChecked, setLastChecked] = useState(null)
  const mountedRef = useRef(true)

  const checkHealth = useCallback(async () => {
    setStatus('loading')
    try {
      const result = await fetchHealth()
      if (mountedRef.current) {
        setStatus(result)
      }
    } catch {
      if (mountedRef.current) {
        setStatus('error')
      }
    }
    if (mountedRef.current) {
      setLastChecked(new Date())
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    fetchHealth()
      .then((result) => { if (mountedRef.current) { setStatus(result); setLastChecked(new Date()) } })
      .catch(() => { if (mountedRef.current) { setStatus('error'); setLastChecked(new Date()) } })

    const id = setInterval(() => {
      fetchHealth()
        .then((result) => { if (mountedRef.current) setStatus(result) })
        .catch(() => { if (mountedRef.current) setStatus('error') })
    }, POLL_INTERVAL_MS)

    return () => {
      mountedRef.current = false
      clearInterval(id)
    }
  }, [])

  const label = {
    loading: 'Checking...',
    healthy: 'Healthy',
    unhealthy: 'Unhealthy',
    error: 'Unreachable',
  }[status]

  return (
    <div className="health-indicator" role="status" aria-live="polite">
      <span className={`health-dot health-dot--${status}`} aria-hidden="true" />
      <span className="health-label">
        Backend: <strong>{label}</strong>
      </span>
      {lastChecked && (
        <time className="health-time" dateTime={lastChecked.toISOString()}>
          {lastChecked.toLocaleTimeString()}
        </time>
      )}
      <button
        type="button"
        className="health-refresh"
        onClick={checkHealth}
        aria-label="Refresh health status"
        disabled={status === 'loading'}
      >
        Refresh
      </button>
    </div>
  )
}
