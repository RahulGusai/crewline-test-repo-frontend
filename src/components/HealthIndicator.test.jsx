import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, cleanup } from '@testing-library/react'
import HealthIndicator from './HealthIndicator'

describe('HealthIndicator', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch')
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('shows loading state initially', () => {
    globalThis.fetch.mockImplementation(() => new Promise(() => {})) // never resolves
    render(<HealthIndicator />)
    const el = screen.getByRole('status')
    expect(el).toHaveTextContent('Checking')
    expect(el).toHaveClass('health-indicator--loading')
  })

  it('shows healthy state when backend returns ok', async () => {
    globalThis.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'ok' }),
    })

    render(<HealthIndicator />)

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Healthy')
    })

    expect(screen.getByRole('status')).toHaveClass('health-indicator--healthy')
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/healthz', expect.objectContaining({ signal: expect.any(AbortSignal) }))
  })

  it('shows unhealthy state when backend returns non-ok status', async () => {
    globalThis.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'degraded' }),
    })

    render(<HealthIndicator />)

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Unhealthy')
    })

    expect(screen.getByRole('status')).toHaveClass('health-indicator--unhealthy')
  })

  it('shows unhealthy state when backend returns non-200 HTTP status', async () => {
    globalThis.fetch.mockResolvedValue({
      ok: false,
      status: 503,
    })

    render(<HealthIndicator />)

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Unhealthy')
    })
  })

  it('shows unhealthy state when fetch throws a network error', async () => {
    globalThis.fetch.mockRejectedValue(new Error('Network error'))

    render(<HealthIndicator />)

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Unhealthy')
    })
  })

  it('has correct aria attributes for accessibility', async () => {
    globalThis.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'ok' }),
    })

    render(<HealthIndicator />)

    const statusEl = screen.getByRole('status')
    expect(statusEl).toHaveAttribute('aria-live', 'polite')

    await waitFor(() => {
      expect(statusEl).toHaveAttribute('aria-label', 'Backend health: Healthy')
    })
  })
})
