import { useState, useEffect } from 'react'
import './HealthIndicator.css'

const HEALTH_ENDPOINT = '/api/healthz'
const POLL_INTERVAL_MS = 30000

async function fetchHealth(signal) {
  const response = await fetch(HEALTH_ENDPOINT, { signal })
  if (!response.ok) {
    return { status: 'unhealthy', detail: `HTTP ${response.status}` }
  }
  const data = await response.json()
  if (data.status === 'ok') {
    return { status: 'healthy', detail: 'All systems operational' }
  }
  return { status: 'unhealthy', detail: data.status || 'Unknown status' }
}

/**
 * HealthIndicator calls the backend /healthz endpoint and displays the status.
 *
 * Expected backend response: { "status": "ok" } with HTTP 200.
 * Any non-200 response or network error is treated as unhealthy.
 */
export default function HealthIndicator() {
  const [health, setHealth] = useState({ status: 'loading', detail: 'Checking...' })

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    async function poll() {
      try {
        const result = await fetchHealth(controller.signal)
        if (!cancelled) setHealth(result)
      } catch {
        if (!cancelled) setHealth({ status: 'unhealthy', detail: 'Connection failed' })
      }
    }

    poll()
    const interval = setInterval(poll, POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      controller.abort()
      clearInterval(interval)
    }
  }, [])

  const statusLabel =
    health.status === 'loading'
      ? 'Checking'
      : health.status === 'healthy'
        ? 'Healthy'
        : 'Unhealthy'

  return (
    <div
      className={`health-indicator health-indicator--${health.status}`}
      role="status"
      aria-live="polite"
      aria-label={`Backend health: ${statusLabel}`}
    >
      <span
        className={`health-dot health-dot--${health.status}`}
        aria-hidden="true"
      />
      <span className="health-label">Backend:</span>
      <span className={`health-status health-status--${health.status}`}>
        {statusLabel}
      </span>
    </div>
  )
}
