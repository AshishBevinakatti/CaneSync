(function () {
  let currentUser = null;
  let charts = {};
  let map = null;
  let markerLayer = null;

  function el(id) {
    return document.getElementById(id);
  }

  function escapeHtml(v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showAlert(msg, type = 'ok') {
    const b = el('dist-alert');
    if (!b) return;
    b.textContent = msg;
    b.className = `status-banner status-${type}`;
    b.classList.remove('hidden');
  }

  function hideAlert() {
    const b = el('dist-alert');
    if (b) b.classList.add('hidden');
  }

  function formatTonnes(v) {
    if (v === null || v === undefined || Number.isNaN(Number(v))) return 'Unavailable';
    return `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 1 })} t`;
  }

  async function apiFetch(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((payload.error && payload.error.message) || `Request failed (${res.status})`);
    }
    return payload.data;
  }

  function renderNav() {
    const nav = el('role-nav');
    if (!nav) return;
    const items = [
      { label: 'District Oversight', href: '/district', active: true },
      { label: 'System Health', href: '/' },
    ];
    nav.innerHTML = items
      .map((i) => `<a class="nav-link${i.active ? ' active' : ''}" href="${i.href}">${i.label}</a>`)
      .join('');
  }

  function populateFilters(filters) {
    const facSel = el('df-factory');
    const prevFac = facSel.value || 'all';
    const facOpts = ['<option value="all">All Participating Factories</option>'].concat(
      (filters.authorizedFactories || []).map(
        (f) => `<option value="${f.id}">${escapeHtml(f.name)} (${escapeHtml(f.location)})</option>`
      )
    );
    facSel.innerHTML = facOpts.join('');
    if ([...facSel.options].some((o) => o.value === prevFac)) {
      facSel.value = prevFac;
    }

    const vilSel = el('df-village');
    const prevVil = vilSel.value || 'all';
    const vilOpts = ['<option value="all">All Villages</option>'].concat(
      (filters.availableVillages || []).map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`)
    );
    vilSel.innerHTML = vilOpts.join('');
    if ([...vilSel.options].some((o) => o.value === prevVil)) {
      vilSel.value = prevVil;
    }

    const notice = el('dist-village-notice');
    if (filters.villageFilterNotice) {
      notice.textContent = filters.villageFilterNotice;
      notice.classList.remove('hidden');
    } else {
      notice.classList.add('hidden');
    }
  }

  function statusBadgeHtml(indicator) {
    const code = indicator && indicator.code ? indicator.code : 'unavailable';
    const label = indicator && indicator.label ? indicator.label : 'Unavailable';
    if (code === 'green') return `<span class="status-badge ready_for_harvesting">${escapeHtml(label)}</span>`;
    if (code === 'orange') return `<span class="status-badge approaching_maturity">${escapeHtml(label)}</span>`;
    if (code === 'red') return `<span class="status-badge overdue_for_inspection">${escapeHtml(label)}</span>`;
    return `<span class="status-badge">${escapeHtml(label)}</span>`;
  }

  function renderOverview(data) {
    el('dist-name').textContent = data.district || 'Belagavi';
    el('dist-period-badge').textContent = `Reporting Date: ${data.selectedDate} (Trend: ${data.startDate} to ${data.endDate})`;

    const c = data.overviewCards || {};
    el('card-factories').textContent = `${c.participatingFactoriesCount} / ${c.totalAuthorizedDistrictFactories}`;
    el('card-area').textContent = c.registeredCultivationAreaHectares !== null
      ? `${Number(c.registeredCultivationAreaHectares).toFixed(2)} ha (${c.registeredPlotsCount} plots)`
      : 'Unavailable';
    el('card-mature').textContent = formatTonnes(c.estimatedAvailableMatureTonnes);

    const installedText = c.totalInstalledCapacityTonnes !== null ? ` | Installed: ${formatTonnes(c.totalInstalledCapacityTonnes)}` : '';
    el('card-capacity').textContent = c.totalDailyCrushingCapacityTonnes !== null
      ? `${formatTonnes(c.totalDailyCrushingCapacityTonnes)}/day${installedText}`
      : 'Unavailable';

    const achText = c.crushingAchievementPct !== null ? ` (${c.crushingAchievementPct}% of target)` : '';
    el('card-crushed').textContent = c.actualSugarcaneCrushedTonnes !== null
      ? `${formatTonnes(c.actualSugarcaneCrushedTonnes)}${achText}`
      : 'Unavailable';

    el('card-shortage').textContent = formatTonnes(c.estimatedSupplyShortageTonnes);

    const tbody = el('dist-factory-tbody');
    const rows = data.factoryComparison || [];
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="9">No participating factories available in your assigned district.</td></tr>';
      return;
    }

    tbody.innerHTML = rows
      .map((f) => `
        <tr>
          <td><strong>${escapeHtml(f.factoryName)}</strong><br/><span class="muted-note">${escapeHtml(f.location)}</span></td>
          <td>${formatTonnes(f.dailyCrushingCapacityTonnes)}</td>
          <td>${formatTonnes(f.crushingTargetTonnes)}</td>
          <td>${formatTonnes(f.actualCrushingTonnes)}</td>
          <td>${formatTonnes(f.estimatedIncomingSupplyTonnes)}</td>
          <td><strong>${formatTonnes(f.estimatedShortageTonnes)}</strong></td>
          <td>${f.crushingAchievementPct !== null ? `${f.crushingAchievementPct}%` : 'Unavailable'}</td>
          <td>${f.activeDisruptionsCount}</td>
          <td>${statusBadgeHtml(f.statusIndicator)}</td>
        </tr>
      `)
      .join('');
  }

  function makeChart(key, canvasId, config) {
    if (charts[key]) charts[key].destroy();
    const ctx = el(canvasId);
    if (!ctx || typeof window.Chart === 'undefined') return;
    const mergedCfg = {
      ...config,
      options: { animation: false, responsive: true, ...(config.options || {}) },
    };
    charts[key] = new window.Chart(ctx, mergedCfg);
  }

  function renderAnalytics(data) {
    const ch = data.charts || {};

    // Chart 1: Factory Crushing Comparison
    const facRows = ch.factoryCrushingComparison || [];
    makeChart('facCrush', 'chart-fac-crushing', {
      type: 'bar',
      data: {
        labels: facRows.map((f) => f.factoryName),
        datasets: [
          { label: 'Crushing Target (t)', data: facRows.map((f) => f.crushingTargetTonnes ?? 0), backgroundColor: '#777777' },
          { label: 'Actual Crushed (t)', data: facRows.map((f) => f.actualCrushingTonnes ?? 0), backgroundColor: '#2E5238' },
        ],
      },
      options: { scales: { y: { beginAtZero: true } } },
    });

    // Chart 2: District Crushing Trend
    const trend = ch.districtCrushingTrend || [];
    makeChart('trend', 'chart-dist-trend', {
      type: 'line',
      data: {
        labels: trend.map((d) => d.date),
        datasets: [
          { label: 'District Crushing Target (t)', data: trend.map((d) => d.crushingTargetTonnes), borderColor: '#777777', tension: 0.1, spanGaps: true },
          { label: 'Verified Actual Crushed (t)', data: trend.map((d) => d.actualCrushedTonnes), borderColor: '#2E5238', tension: 0.1, spanGaps: true },
        ],
      },
      options: { scales: { y: { beginAtZero: true } } },
    });

    // Chart 3: Factory Supply Shortage
    const shortRows = ch.factorySupplyShortages || [];
    makeChart('shortage', 'chart-fac-shortage', {
      type: 'bar',
      data: {
        labels: shortRows.map((f) => f.factoryName),
        datasets: [
          { label: 'Estimated Supply Shortage (t)', data: shortRows.map((f) => f.estimatedShortageTonnes ?? 0), backgroundColor: '#B91C1C' },
        ],
      },
      options: { scales: { y: { beginAtZero: true } } },
    });

    // Chart 4: Village Harvesting Progress (Horizontal bar)
    const vilRows = ch.villageHarvestingProgress || [];
    makeChart('vilProgress', 'chart-village-progress', {
      type: 'bar',
      data: {
        labels: vilRows.map((v) => v.village),
        datasets: [
          { label: 'Est. Harvestable (t)', data: vilRows.map((v) => v.estimatedHarvestableTonnes ?? 0), backgroundColor: '#777777' },
          { label: 'Actual Harvested (t)', data: vilRows.map((v) => v.actualHarvestedTonnes ?? 0), backgroundColor: '#2E5238' },
        ],
      },
      options: { indexAxis: 'y', scales: { x: { beginAtZero: true } } },
    });

    // Waiting Indicators & Harvesting Progress
    const w = data.waitingIndicators || {};
    const hp = data.harvestingProgress || {};
    el('wait-eligible').textContent = String(w.eligibleFarmersCount ?? 0);
    el('wait-avg').textContent = `${w.avgWaitingDays ?? 0} d`;
    el('wait-delayed').textContent = `${w.farmersWaitingBeyondThresholdCount ?? 0} (>= ${w.waitingThresholdDays || 15}d)`;
    el('wait-postponed').textContent = `${w.frequentlyPostponedFarmersCount ?? 0} (>= ${w.postponementThresholdCount || 3}x)`;
    el('wait-progress').textContent = hp.harvestingProgressPct !== null && hp.harvestingProgressPct !== undefined
      ? `${hp.harvestingProgressPct}% (${formatTonnes(hp.actualHarvestedTonnes)} / ${formatTonnes(hp.estimatedHarvestableTonnes)})`
      : 'Unavailable';
  }

  function renderMap(data) {
    const privacy = data.privacyRule || {};
    el('dist-map-privacy').textContent =
      `${privacy.note || ''} Suppressed small-group villages: ${privacy.suppressedVillagesCount ?? 0}.`;

    if (typeof window.L === 'undefined') {
      el('dist-map-note').textContent = 'Leaflet library failed to load (offline mode). Tables and KPIs remain active.';
      return;
    }

    if (!map) {
      map = window.L.map('dist-map').setView([16.15, 74.65], 9);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);
      markerLayer = window.L.layerGroup().addTo(map);
    }

    markerLayer.clearLayers();
    const bounds = [];

    for (const f of data.factoryMarkers || []) {
      if (f.latitude !== null && f.longitude !== null) {
        const icon = window.L.divIcon({
          className: 'dist-fac-pin',
          html: '<div style="width:16px;height:16px;border-radius:3px;background:#1a365d;border:2px solid #ffffff;box-shadow:0 1px 3px rgba(0,0,0,0.4);"></div>',
          iconSize: [16, 16],
        });
        const marker = window.L.marker([f.latitude, f.longitude], { icon }).bindPopup(`
          <strong>${escapeHtml(f.factoryName)}</strong> (Factory)<br/>
          Daily Capacity: ${escapeHtml(formatTonnes(f.dailyCrushingCapacityTonnes))}<br/>
          Actual Crushed: ${escapeHtml(formatTonnes(f.actualCrushingTonnes))}<br/>
          Est. Shortage: ${escapeHtml(formatTonnes(f.estimatedShortageTonnes))}<br/>
          Status: ${escapeHtml(f.statusIndicator ? f.statusIndicator.label : 'Unavailable')}
        `);
        marker.addTo(markerLayer);
        bounds.push([f.latitude, f.longitude]);
      }
    }

    for (const v of data.villageMarkers || []) {
      if (!v.locationSuppressed && v.latitude !== null && v.longitude !== null) {
        const color = v.riskIndicator === 'high_delay_risk'
          ? '#c53030'
          : v.riskIndicator === 'backlog_watch'
            ? '#d97706'
            : '#2f855a';
        const circle = window.L.circleMarker([v.latitude, v.longitude], {
          radius: 9,
          color,
          fillColor: color,
          fillOpacity: 0.65,
          weight: 2,
        }).bindPopup(`
          <strong>Village: ${escapeHtml(v.village)}</strong> (Aggregate)<br/>
          Est. Mature Cane: ${escapeHtml(formatTonnes(v.estimatedAvailableMatureTonnes))}<br/>
          Actual Harvested: ${escapeHtml(formatTonnes(v.actualHarvestedTonnes))}<br/>
          Harvest Progress: ${v.harvestingProgressPct !== null ? `${v.harvestingProgressPct}%` : 'Unavailable'}<br/>
          Avg Waiting Days: ${v.avgWaitingDays ?? 0} d<br/>
          Delayed Farmers (&ge; threshold): ${v.farmersBeyondThresholdCount ?? 0}
        `);
        circle.addTo(markerLayer);
        bounds.push([v.latitude, v.longitude]);
      }
    }

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 12 });
    }
  }

  function renderDisruptions(data) {
    const catBody = el('dist-disrupt-cat-tbody');
    const cats = data.byCategory || [];
    catBody.innerHTML = cats
      .map((c) => `
        <tr>
          <td>${escapeHtml(c.label)}</td>
          <td><strong>${c.activeCount}</strong></td>
          <td>${c.totalPeriodCount}</td>
        </tr>
      `)
      .join('');

    const facBody = el('dist-disrupt-fac-tbody');
    const facs = data.byFactory || [];
    if (!facs.length) {
      facBody.innerHTML = '<tr><td colspan="7">No active factory disruptions recorded.</td></tr>';
      return;
    }
    facBody.innerHTML = facs
      .map((f) => `
        <tr>
          <td>${escapeHtml(f.factoryName)}</td>
          <td><strong>${f.activeCount}</strong></td>
          <td>${f.vehicle_breakdown}</td>
          <td>${f.crew_unavailable}</td>
          <td>${f.rain_inaccessibility}</td>
          <td>${f.factory_downtime}</td>
          <td>${f.delayed_delivery}</td>
        </tr>
      `)
      .join('');
  }

  async function loadAll() {
    hideAlert();
    const factoryId = el('df-factory').value;
    const village = el('df-village').value;
    const startDate = el('df-start').value;
    const endDate = el('df-end').value;
    const sortRaw = el('df-sort').value;
    let sortBy = 'shortage';
    let sortDir = 'desc';
    if (sortRaw === 'achievement') {
      sortBy = 'achievement';
      sortDir = 'asc';
    } else if (sortRaw === 'achievement_desc') {
      sortBy = 'achievement';
      sortDir = 'desc';
    }

    const qs = new URLSearchParams({
      startDate,
      endDate,
      sortBy,
      sortDir,
      ...(factoryId !== 'all' ? { factoryId } : {}),
      ...(village !== 'all' ? { village } : {}),
    }).toString();

    const [overview, analytics, mapData, disruptions] = await Promise.all([
      apiFetch(`/api/district/overview?${qs}`),
      apiFetch(`/api/district/analytics?${qs}`),
      apiFetch(`/api/district/map?${qs}`),
      apiFetch(`/api/district/disruptions?${qs}`),
    ]);

    populateFilters(overview.filters || {});
    renderOverview(overview);
    renderAnalytics(analytics);
    renderMap(mapData);
    renderDisruptions(disruptions);
  }

  function setDatePreset(daysBack) {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - daysBack);
    el('df-start').value = start.toISOString().slice(0, 10);
    el('df-end').value = end.toISOString().slice(0, 10);
  }

  async function init() {
    try {
      const me = await apiFetch('/api/v1/auth/me');
      currentUser = me.user;
      if (currentUser.role !== 'district_officer') {
        window.location.href = currentUser.dashboardPath || '/login';
        return;
      }

      el('header-user-meta').textContent = `${currentUser.name} · Authorized District Officer`;
      el('tenant-badge').textContent = `District: ${currentUser.assignedDistrict || 'Belagavi'} (Read-Only)`;
      renderNav();

      setDatePreset(6);

      el('dist-preset-today').addEventListener('click', () => {
        setDatePreset(0);
        loadAll().catch((err) => showAlert(err.message, 'error'));
      });
      el('dist-preset-7d').addEventListener('click', () => {
        setDatePreset(6);
        loadAll().catch((err) => showAlert(err.message, 'error'));
      });
      el('df-sort').addEventListener('change', () => {
        loadAll().catch((err) => showAlert(err.message, 'error'));
      });
      el('dist-filter-form').addEventListener('submit', (e) => {
        e.preventDefault();
        loadAll().catch((err) => showAlert(err.message, 'error'));
      });

      el('logout-btn').addEventListener('click', async () => {
        await apiFetch('/api/v1/auth/logout', { method: 'POST', body: JSON.stringify({}) });
        window.location.href = '/login';
      });

      await loadAll();
    } catch (err) {
      if (String(err.message).includes('401') || String(err.message).toLowerCase().includes('auth')) {
        window.location.href = '/login';
        return;
      }
      showAlert(err.message, 'error');
    }
  }

  init();
})();