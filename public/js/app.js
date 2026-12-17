const refreshButton = document.getElementById('refresh-health-btn');
const statusBanner = document.getElementById('health-status-banner');
const apiStatusEl = document.getElementById('metric-api-status');
const dbStatusEl = document.getElementById('metric-db-status');
const envEl = document.getElementById('metric-env');
const timezoneEl = document.getElementById('metric-timezone');
const uptimeEl = document.getElementById('metric-uptime');
const timestampEl = document.getElementById('metric-timestamp');

function formatKolkataTime(isoString) {
  if (!isoString) {
    return '—';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'medium',
  });
}

function setBanner(typeClass, text) {
  statusBanner.className = `status-banner ${typeClass}`;
  statusBanner.textContent = text;
}

function renderMetrics(data) {
  apiStatusEl.textContent = data && data.status ? data.status.toUpperCase() : '—';
  dbStatusEl.textContent = data && data.database ? data.database.toUpperCase() : '—';
  envEl.textContent = data && data.environment ? data.environment : '—';
  timezoneEl.textContent = data && data.timezone ? data.timezone : '—';
  uptimeEl.textContent = data && typeof data.uptimeSeconds === 'number' ? String(data.uptimeSeconds) : '—';
  timestampEl.textContent = formatKolkataTime(data && data.timestamp);
}

async function fetchHealth() {
  refreshButton.disabled = true;
  setBanner('status-loading', 'Checking service health...');

  try {
    const response = await fetch('/api/v1/health');
    const body = await response.json();

    if (response.ok && body.success) {
      setBanner('status-ok', `Healthy: ${body.message}`);
      renderMetrics(body.data);
      return;
    }

    setBanner('status-degraded', `Degraded (${response.status}): ${body.message || 'Database unavailable'}`);
    renderMetrics(body.data || null);
  } catch (_error) {
    setBanner('status-error', 'Error: Unable to reach the CaneSync API server');
    renderMetrics(null);
  } finally {
    refreshButton.disabled = false;
  }
}

refreshButton.addEventListener('click', fetchHealth);
document.addEventListener('DOMContentLoaded', fetchHealth);