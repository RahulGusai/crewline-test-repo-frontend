import './style.css';
import { mountHealthIndicator } from './healthIndicator.js';

document.querySelector('#app').innerHTML = `
  <section class="app-container">
    <h1>Crewline</h1>
    <p class="subtitle">System Health Dashboard</p>
    <div id="health-root"></div>
  </section>
`;

mountHealthIndicator(document.querySelector('#health-root'), {
  pollInterval: 30000, // Poll every 30 seconds
});
