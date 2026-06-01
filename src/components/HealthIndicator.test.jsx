import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import HealthIndicator from './HealthIndicator'

function mockFetch(body, options = {}) {
  const { ok = true, status = 200 } = options
  return vi.fn().mockResolvedValue({
    ok,
    status,
    json: () => Promise.resolve(body),
  })
}

describe('HealthIndicator', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('shows healthy status on successful /healthz response', async () => {
    global.fetch = mockFetch({ status: 'healthy' })

    render(<HealthIndicator />)

    const container = await screen.findByRole('status')
    expect(within(container).getByText('Healthy')).toBeInTheDocument()
    expect(global.fetch).toHaveBeenCalledWith('/healthz')
  })

  it('shows unhealthy status when backend reports unhealthy', async () => {
    global.fetch = mockFetch({ status: 'unhealthy' })

    render(<HealthIndicator />)

    const container = await screen.findByRole('status')
    await vi.waitFor(() => {
      expect(within(container).getByText('Unhealthy')).toBeInTheDocument()
    })
  })

  it('shows unhealthy status on non-ok response', async () => {
    global.fetch = mockFetch({ status: 'unhealthy' }, { ok: false, status: 503 })

    render(<HealthIndicator />)

    const container = await screen.findByRole('status')
    await vi.waitFor(() => {
      expect(within(container).getByText('Unhealthy')).toBeInTheDocument()
    })
  })

  it('shows unreachable status on network error', async () => {
    global.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))

    render(<HealthIndicator />)

    const container = await screen.findByRole('status')
    await vi.waitFor(() => {
      expect(within(container).getByText('Unreachable')).toBeInTheDocument()
    })
  })

  it('shows loading state initially', () => {
    global.fetch = vi.fn().mockReturnValue(new Promise(() => {})) // never resolves

    render(<HealthIndicator />)

    expect(screen.getByText('Checking...')).toBeInTheDocument()
  })

  it('refresh button triggers a new health check', async () => {
    global.fetch = mockFetch({ status: 'healthy' })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

    render(<HealthIndicator />)

    const container = await screen.findByRole('status')
    await vi.waitFor(() => {
      expect(within(container).getByText('Healthy')).toBeInTheDocument()
    })

    const refreshBtn = within(container).getByRole('button', { name: /refresh health status/i })
    await user.click(refreshBtn)

    expect(global.fetch).toHaveBeenCalledTimes(2)
  })

  it('has role="status" and aria-live for screen readers', () => {
    global.fetch = vi.fn().mockReturnValue(new Promise(() => {}))

    render(<HealthIndicator />)

    const el = screen.getByRole('status')
    expect(el).toBeInTheDocument()
    expect(el).toHaveAttribute('aria-live', 'polite')
  })

  it('displays the last checked time after a check completes', async () => {
    global.fetch = mockFetch({ status: 'healthy' })

    render(<HealthIndicator />)

    const container = await screen.findByRole('status')
    await vi.waitFor(() => {
      expect(within(container).getByText('Healthy')).toBeInTheDocument()
    })

    const timeEl = container.querySelector('time')
    expect(timeEl).toBeInTheDocument()
    expect(timeEl).toHaveAttribute('dateTime')
  })
})
