/**
 * Health indicator component that calls the backend /healthz endpoint
 * and displays the current health status.
 */

const HEALTH_ENDPOINT = '/healthz';

const STATUS = {
  LOADING: 'loading',
  HEALTHY: 'healthy',
  UNHEALTHY: 'unhealthy',
};

/**
 * Fetch health status from the backend /healthz endpoint.
 * @param {string} [baseUrl=''] - Optional base URL for the backend API.
 * @returns {Promise<{status: string}>} Parsed JSON response.
 */
export async function fetchHealthStatus(baseUrl = '') {
  const url = `${baseUrl}${HEALTH_ENDPOINT}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }

  return response.json();
}

/**
 * Create the health indicator DOM element.
 * @returns {HTMLElement} The health indicator container element.
 */
export function createHealthIndicator() {
  const container = document.createElement('div');
  container.className = 'health-indicator';
  container.setAttribute('role', 'status');
  container.setAttribute('aria-live', 'polite');
  container.setAttribute('aria-label', 'Backend health status');

  container.innerHTML = `
    <div class="health-indicator__dot health-indicator__dot--loading" data-testid="health-dot"></div>
    <span class="health-indicator__label" data-testid="health-label">Checking health...</span>
  `;

  return container;
}

/**
 * Update the health indicator to reflect the current status.
 * @param {HTMLElement} container - The health indicator container element.
 * @param {string} status - One of 'loading', 'healthy', or 'unhealthy'.
 * @param {string} [message] - Optional message to display.
 */
export function updateHealthIndicator(container, status, message) {
  const dot = container.querySelector('[data-testid="health-dot"]');
  const label = container.querySelector('[data-testid="health-label"]');

  // Remove all status classes
  dot.className = 'health-indicator__dot';

  switch (status) {
    case STATUS.LOADING:
      dot.classList.add('health-indicator__dot--loading');
      label.textContent = message || 'Checking health...';
      break;
    case STATUS.HEALTHY:
      dot.classList.add('health-indicator__dot--healthy');
      label.textContent = message || 'Backend is healthy';
      break;
    case STATUS.UNHEALTHY:
      dot.classList.add('health-indicator__dot--unhealthy');
      label.textContent = message || 'Backend is unhealthy';
      break;
    default:
      dot.classList.add('health-indicator__dot--unhealthy');
      label.textContent = message || 'Unknown status';
  }
}

/**
 * Mount the health indicator component into a target element.
 * Fetches the backend health status and updates the indicator accordingly.
 *
 * @param {HTMLElement} targetElement - The DOM element to mount the indicator into.
 * @param {Object} [options={}] - Configuration options.
 * @param {string} [options.baseUrl=''] - Base URL for the backend API.
 * @param {number} [options.pollInterval=0] - Polling interval in ms (0 = no polling).
 * @returns {{ destroy: () => void }} Cleanup handle.
 */
export function mountHealthIndicator(targetElement, options = {}) {
  const { baseUrl = '', pollInterval = 0 } = options;
  const container = createHealthIndicator();
  targetElement.appendChild(container);

  let intervalId = null;

  async function checkHealth() {
    try {
      updateHealthIndicator(container, STATUS.LOADING);
      const data = await fetchHealthStatus(baseUrl);

      if (data && data.status === 'ok') {
        updateHealthIndicator(container, STATUS.HEALTHY);
      } else {
        updateHealthIndicator(
          container,
          STATUS.UNHEALTHY,
          `Unexpected status: ${data?.status || 'unknown'}`,
        );
      }
    } catch (error) {
      updateHealthIndicator(
        container,
        STATUS.UNHEALTHY,
        `Health check failed: ${error.message}`,
      );
    }
  }

  // Initial check
  checkHealth();

  // Optionally poll
  if (pollInterval > 0) {
    intervalId = setInterval(checkHealth, pollInterval);
  }

  return {
    destroy() {
      if (intervalId) {
        clearInterval(intervalId);
      }
      container.remove();
    },
  };
}

export { STATUS };
