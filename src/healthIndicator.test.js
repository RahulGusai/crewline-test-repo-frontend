import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  fetchHealthStatus,
  createHealthIndicator,
  updateHealthIndicator,
  mountHealthIndicator,
  STATUS,
} from './healthIndicator.js';

describe('createHealthIndicator', () => {
  it('creates a container with role="status" for accessibility', () => {
    const el = createHealthIndicator();
    expect(el.getAttribute('role')).toBe('status');
    expect(el.getAttribute('aria-live')).toBe('polite');
    expect(el.getAttribute('aria-label')).toBe('Backend health status');
  });

  it('creates a container with a dot and label', () => {
    const el = createHealthIndicator();
    const dot = el.querySelector('[data-testid="health-dot"]');
    const label = el.querySelector('[data-testid="health-label"]');

    expect(dot).not.toBeNull();
    expect(label).not.toBeNull();
    expect(label.textContent).toBe('Checking health...');
  });

  it('has the loading class by default', () => {
    const el = createHealthIndicator();
    const dot = el.querySelector('[data-testid="health-dot"]');
    expect(dot.classList.contains('health-indicator__dot--loading')).toBe(true);
  });
});

describe('updateHealthIndicator', () => {
  let container;

  beforeEach(() => {
    container = createHealthIndicator();
  });

  it('sets healthy state correctly', () => {
    updateHealthIndicator(container, STATUS.HEALTHY);
    const dot = container.querySelector('[data-testid="health-dot"]');
    const label = container.querySelector('[data-testid="health-label"]');

    expect(dot.classList.contains('health-indicator__dot--healthy')).toBe(true);
    expect(dot.classList.contains('health-indicator__dot--loading')).toBe(false);
    expect(label.textContent).toBe('Backend is healthy');
  });

  it('sets unhealthy state correctly', () => {
    updateHealthIndicator(container, STATUS.UNHEALTHY);
    const dot = container.querySelector('[data-testid="health-dot"]');
    const label = container.querySelector('[data-testid="health-label"]');

    expect(dot.classList.contains('health-indicator__dot--unhealthy')).toBe(true);
    expect(label.textContent).toBe('Backend is unhealthy');
  });

  it('sets loading state correctly', () => {
    updateHealthIndicator(container, STATUS.LOADING);
    const dot = container.querySelector('[data-testid="health-dot"]');
    const label = container.querySelector('[data-testid="health-label"]');

    expect(dot.classList.contains('health-indicator__dot--loading')).toBe(true);
    expect(label.textContent).toBe('Checking health...');
  });

  it('allows custom message', () => {
    updateHealthIndicator(container, STATUS.UNHEALTHY, 'Server is down');
    const label = container.querySelector('[data-testid="health-label"]');
    expect(label.textContent).toBe('Server is down');
  });

  it('handles unknown status gracefully', () => {
    updateHealthIndicator(container, 'banana');
    const dot = container.querySelector('[data-testid="health-dot"]');
    const label = container.querySelector('[data-testid="health-label"]');

    expect(dot.classList.contains('health-indicator__dot--unhealthy')).toBe(true);
    expect(label.textContent).toBe('Unknown status');
  });
});

describe('fetchHealthStatus', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls the /healthz endpoint', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ status: 'ok' }),
    });

    await fetchHealthStatus();
    expect(fetch).toHaveBeenCalledWith('/healthz');
  });

  it('uses the provided base URL', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ status: 'ok' }),
    });

    await fetchHealthStatus('http://localhost:8000');
    expect(fetch).toHaveBeenCalledWith('http://localhost:8000/healthz');
  });

  it('returns parsed JSON on success', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ status: 'ok' }),
    });

    const data = await fetchHealthStatus();
    expect(data).toEqual({ status: 'ok' });
  });

  it('throws on non-ok response', async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 503,
    });

    await expect(fetchHealthStatus()).rejects.toThrow(
      'Health check failed with status 503',
    );
  });
});

describe('mountHealthIndicator', () => {
  let target;

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
    vi.stubGlobal('fetch', vi.fn());
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('mounts a health indicator into the target element', () => {
    fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ status: 'ok' }),
    });

    mountHealthIndicator(target);

    const indicator = target.querySelector('.health-indicator');
    expect(indicator).not.toBeNull();
  });

  it('shows healthy state when backend responds with status ok', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ status: 'ok' }),
    });

    mountHealthIndicator(target);

    // Wait for the async fetch to resolve
    await vi.waitFor(() => {
      const label = target.querySelector('[data-testid="health-label"]');
      expect(label.textContent).toBe('Backend is healthy');
    });
  });

  it('shows unhealthy state when fetch fails', async () => {
    fetch.mockRejectedValue(new Error('Network error'));

    mountHealthIndicator(target);

    await vi.waitFor(() => {
      const label = target.querySelector('[data-testid="health-label"]');
      expect(label.textContent).toContain('Health check failed');
    });
  });

  it('shows unhealthy state when backend returns unexpected status', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ status: 'degraded' }),
    });

    mountHealthIndicator(target);

    await vi.waitFor(() => {
      const label = target.querySelector('[data-testid="health-label"]');
      expect(label.textContent).toContain('Unexpected status: degraded');
    });
  });

  it('polls at the specified interval', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ status: 'ok' }),
    });

    mountHealthIndicator(target, { pollInterval: 5000 });

    // First call happens immediately
    expect(fetch).toHaveBeenCalledTimes(1);

    // Advance time by 5 seconds
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetch).toHaveBeenCalledTimes(2);

    // Advance again
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('destroy() removes the element and stops polling', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ status: 'ok' }),
    });

    const handle = mountHealthIndicator(target, { pollInterval: 5000 });

    expect(target.querySelector('.health-indicator')).not.toBeNull();

    handle.destroy();

    expect(target.querySelector('.health-indicator')).toBeNull();

    // Advancing time should NOT trigger another fetch
    const callCount = fetch.mock.calls.length;
    await vi.advanceTimersByTimeAsync(10000);
    expect(fetch).toHaveBeenCalledTimes(callCount);
  });
});
