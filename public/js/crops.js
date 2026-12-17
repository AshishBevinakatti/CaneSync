const ROLE_LABELS = {
  factory_manager: 'Factory Manager',
  field_officer: 'Field Officer',
};

const alertBox = document.getElementById('crops-alert');
let currentFarmers = [];

function showAlert(typeClass, message) {
  alertBox.className = `status-banner ${typeClass}`;
  alertBox.textContent = message;
}

function renderNav(role) {
  const nav = document.getElementById('role-nav');
  nav.innerHTML = '';
  const homeHref = role === 'factory_manager' ? '/manager' : '/officer';
  const homeLabel = role === 'factory_manager' ? 'Factory Workspace' : 'Field Officer Workspace';

  const items = [
    { label: homeLabel, href: homeHref },
    { label: 'Farmers & Crops', href: '/crops' },
    { label: 'Maturity Passport', href: '/maturity' },
  ];
  if (role === 'factory_manager') {
    items.push({ label: 'Demand & Resources', href: '/resources' });
    items.push({ label: 'Harvest Scheduling', href: '/schedules' });
    items.push({ label: 'Farmer Fairness', href: '/fairness' });
  }
  items.push({ label: 'Harvest Operations', href: '/operations' });
  if (role === 'factory_manager' || role === 'field_officer') {
    items.push({ label: 'Disruption Control', href: '/disruptions' });
    items.push({ label: 'Cut-to-Crush', href: '/cut-to-crush' });
    items.push({ label: 'GIS Maps', href: '/gis-maps' });
  }
  if (role === 'factory_manager') {
    items.push({ label: 'Digital Twin', href: '/digital-twin' });
    items.push({ label: 'Supply Analytics', href: '/analytics' });
    items.push({ label: 'Autopilot', href: '/autopilot' });
  }
  items.push({ label: 'System Health', href: '/' });

  for (const item of items) {
    const link = document.createElement('a');
    link.href = item.href;
    link.textContent = item.label;
    link.className = item.href === '/crops' ? 'nav-link active' : 'nav-link';
    nav.appendChild(link);
  }
}

function addCell(row, text) {
  const td = document.createElement('td');
  td.textContent = text;
  row.appendChild(td);
}

async function loadFarmerUserAccounts() {
  const response = await fetch('/api/v1/farmers/user-accounts');
  const body = await response.json();
  if (!response.ok || !body.success) {
    return;
  }

  const select = document.getElementById('farmer-user-id');
  const currentValue = select.value;
  select.innerHTML = '<option value="">None (no self-service login)</option>';

  for (const acc of body.data.accounts || []) {
    const opt = document.createElement('option');
    opt.value = String(acc.id);
    opt.textContent = `${acc.name} (${acc.login})`;
    select.appendChild(opt);
  }
  select.value = currentValue;
}

function updateFilterDropdowns(filterOptions) {
  const villageSelect = document.getElementById('filter-village');
  const currentVillage = villageSelect.value;
  villageSelect.innerHTML = '<option value="">All Villages</option>';
  for (const v of filterOptions.villages || []) {
    const opt = document.createElement('option');
    opt.value = v;
    opt.textContent = v;
    villageSelect.appendChild(opt);
  }
  villageSelect.value = currentVillage;

  const varietySelect = document.getElementById('filter-variety');
  const currentVariety = varietySelect.value;
  varietySelect.innerHTML = '<option value="">All Varieties</option>';
  for (const variety of filterOptions.varieties || []) {
    const opt = document.createElement('option');
    opt.value = variety;
    opt.textContent = variety;
    varietySelect.appendChild(opt);
  }
  varietySelect.value = currentVariety;
}

function updatePlotFarmerSelect(farmers) {
  const select = document.getElementById('plot-farmer-id');
  const currentValue = select.value;
  select.innerHTML = '<option value="">Select a farmer...</option>';

  for (const f of farmers) {
    const opt = document.createElement('option');
    opt.value = String(f.id);
    opt.textContent = `${f.name} (${f.village})`;
    select.appendChild(opt);
  }
  select.value = currentValue;
}

function startEditFarmer(farmer) {
  document.getElementById('edit-farmer-id').value = String(farmer.id);
  document.getElementById('farmer-name').value = farmer.name;
  document.getElementById('farmer-village').value = farmer.village;
  document.getElementById('farmer-contact').value = farmer.contact_number;
  document.getElementById('farmer-user-id').value = farmer.user_id ? String(farmer.user_id) : '';
  document.getElementById('farmer-form-title').textContent = `Edit Farmer #${farmer.id}`;
  document.getElementById('farmer-submit-btn').textContent = 'Save Farmer';
  document.getElementById('farmer-cancel-btn').classList.remove('hidden');
}

function resetFarmerForm() {
  document.getElementById('edit-farmer-id').value = '';
  document.getElementById('farmer-form').reset();
  document.getElementById('farmer-form-title').textContent = 'Register Farmer';
  document.getElementById('farmer-submit-btn').textContent = 'Register Farmer';
  document.getElementById('farmer-cancel-btn').classList.add('hidden');
}

function startAddPlotForFarmer(farmerId) {
  resetPlotForm();
  document.getElementById('plot-farmer-id').value = String(farmerId);
  document.getElementById('plot-code').focus();
}

function startEditPlot(plot) {
  document.getElementById('edit-plot-id').value = String(plot.id);
  document.getElementById('plot-farmer-id').value = String(plot.farmer_id);
  document.getElementById('plot-farmer-id').disabled = true;
  document.getElementById('plot-code').value = plot.plot_code;
  document.getElementById('plot-area').value = String(plot.area_acres);
  document.getElementById('plot-variety').value = plot.sugarcane_variety;
  document.getElementById('plot-planting-date').value = plot.planting_date;
  document.getElementById('plot-yield').value = String(plot.estimated_yield_tonnes);
  document.getElementById('plot-status').value = plot.crop_status;
  document.getElementById('plot-lat').value = plot.latitude !== null ? String(plot.latitude) : '';
  document.getElementById('plot-lng').value = plot.longitude !== null ? String(plot.longitude) : '';
  document.getElementById('plot-notes').value = plot.notes || '';
  document.getElementById('plot-form-title').textContent = `Edit Plot ${plot.plot_code}`;
  document.getElementById('plot-submit-btn').textContent = 'Save Plot';
  document.getElementById('plot-cancel-btn').classList.remove('hidden');
}

function resetPlotForm() {
  document.getElementById('edit-plot-id').value = '';
  document.getElementById('plot-farmer-id').disabled = false;
  document.getElementById('plot-form').reset();
  document.getElementById('plot-form-title').textContent = 'Register Agricultural Plot';
  document.getElementById('plot-submit-btn').textContent = 'Register Plot';
  document.getElementById('plot-cancel-btn').classList.add('hidden');
}

function renderFarmersList(farmers) {
  const container = document.getElementById('farmers-list');
  const summary = document.getElementById('farmers-count-summary');
  container.innerHTML = '';

  summary.textContent = `${farmers.length} farmer(s) matching current filter`;

  if (farmers.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted-note';
    empty.textContent = 'No farmers found for this factory and filter selection.';
    container.appendChild(empty);
    return;
  }

  for (const farmer of farmers) {
    const card = document.createElement('article');
    card.className = 'farmer-card';

    const header = document.createElement('div');
    header.className = 'farmer-card-header';

    const info = document.createElement('div');
    const title = document.createElement('h3');
    title.className = 'farmer-card-title';
    title.textContent = `${farmer.name} · ${farmer.village}`;
    info.appendChild(title);

    const meta = document.createElement('p');
    meta.className = 'farmer-card-meta';
    const linked = farmer.user_login ? ` · Login: ${farmer.user_login}` : '';
    meta.textContent = `Contact: ${farmer.contact_number}${linked} · Plots: ${farmer.plot_count} · Area: ${farmer.total_area_acres} ac · Est. Yield: ${farmer.total_estimated_yield_tonnes} t`;
    info.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'btn-row';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-secondary btn-small';
    editBtn.textContent = 'Edit Farmer';
    editBtn.addEventListener('click', () => startEditFarmer(farmer));

    const addPlotBtn = document.createElement('button');
    addPlotBtn.type = 'button';
    addPlotBtn.className = 'btn-primary btn-small';
    addPlotBtn.textContent = '+ Add Plot';
    addPlotBtn.addEventListener('click', () => startAddPlotForFarmer(farmer.id));

    actions.appendChild(editBtn);
    actions.appendChild(addPlotBtn);
    header.appendChild(info);
    header.appendChild(actions);
    card.appendChild(header);

    if (farmer.plots && farmer.plots.length > 0) {
      const wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      const table = document.createElement('table');
      table.className = 'data-table';
      table.innerHTML = `
        <thead>
          <tr>
            <th>Plot</th>
            <th>Area (ac)</th>
            <th>Variety</th>
            <th>Planted</th>
            <th>Est. Yield (t)</th>
            <th>Coordinates</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
      `;
      const tbody = document.createElement('tbody');

      for (const plot of farmer.plots) {
        const tr = document.createElement('tr');
        addCell(tr, plot.plot_code);
        addCell(tr, String(plot.area_acres));
        addCell(tr, plot.sugarcane_variety);
        addCell(tr, plot.planting_date);
        addCell(tr, String(plot.estimated_yield_tonnes));
        const coords =
          plot.latitude !== null && plot.longitude !== null
            ? `${plot.latitude}, ${plot.longitude}`
            : '—';
        addCell(tr, coords);

        const statusTd = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = `status-badge ${plot.crop_status}`;
        badge.textContent = plot.crop_status.replace(/_/g, ' ');
        statusTd.appendChild(badge);
        tr.appendChild(statusTd);

        const actionTd = document.createElement('td');
        const editPlotBtn = document.createElement('button');
        editPlotBtn.type = 'button';
        editPlotBtn.className = 'btn-secondary btn-small';
        editPlotBtn.textContent = 'Edit / Status';
        editPlotBtn.addEventListener('click', () => startEditPlot(plot));
        actionTd.appendChild(editPlotBtn);
        tr.appendChild(actionTd);

        tbody.appendChild(tr);
      }

      table.appendChild(tbody);
      wrap.appendChild(table);
      card.appendChild(wrap);
    } else {
      const noPlots = document.createElement('p');
      noPlots.className = 'muted-note';
      noPlots.textContent = 'No plots match the current filter for this farmer.';
      card.appendChild(noPlots);
    }

    container.appendChild(card);
  }
}

async function loadFarmers() {
  const params = new URLSearchParams();
  const search = document.getElementById('filter-search').value.trim();
  const village = document.getElementById('filter-village').value;
  const cropStatus = document.getElementById('filter-status').value;
  const variety = document.getElementById('filter-variety').value;

  if (search) params.set('search', search);
  if (village) params.set('village', village);
  if (cropStatus) params.set('cropStatus', cropStatus);
  if (variety) params.set('variety', variety);

  const queryString = params.toString();
  const url = queryString ? `/api/v1/farmers?${queryString}` : '/api/v1/farmers';
  const response = await fetch(url);
  const body = await response.json();

  if (!response.ok || !body.success) {
    showAlert('status-error', body.message || 'Failed to load farmers');
    return;
  }

  currentFarmers = body.data.farmers || [];
  updateFilterDropdowns(body.data.filterOptions || {});
  if (!queryString) {
    updatePlotFarmerSelect(currentFarmers);
  } else if (document.getElementById('plot-farmer-id').options.length <= 1) {
    updatePlotFarmerSelect(currentFarmers);
  }
  renderFarmersList(currentFarmers);
}

document.getElementById('farmer-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const farmerId = document.getElementById('edit-farmer-id').value;
  const payload = {
    name: document.getElementById('farmer-name').value,
    village: document.getElementById('farmer-village').value,
    contactNumber: document.getElementById('farmer-contact').value,
    userId: document.getElementById('farmer-user-id').value || null,
  };

  const url = farmerId ? `/api/v1/farmers/${farmerId}` : '/api/v1/farmers';
  const method = farmerId ? 'PATCH' : 'POST';

  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await response.json();

  if (!response.ok || !body.success) {
    showAlert('status-error', body.message || 'Failed to save farmer');
    return;
  }

  resetFarmerForm();
  showAlert('status-ok', body.message);
  await loadFarmers();
});

document.getElementById('plot-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const plotId = document.getElementById('edit-plot-id').value;
  const payload = {
    farmerId: document.getElementById('plot-farmer-id').value,
    plotCode: document.getElementById('plot-code').value,
    areaAcres: document.getElementById('plot-area').value,
    sugarcaneVariety: document.getElementById('plot-variety').value,
    plantingDate: document.getElementById('plot-planting-date').value,
    estimatedYieldTonnes: document.getElementById('plot-yield').value,
    cropStatus: document.getElementById('plot-status').value,
    latitude: document.getElementById('plot-lat').value,
    longitude: document.getElementById('plot-lng').value,
    notes: document.getElementById('plot-notes').value,
  };

  const url = plotId ? `/api/v1/plots/${plotId}` : '/api/v1/plots';
  const method = plotId ? 'PATCH' : 'POST';

  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await response.json();

  if (!response.ok || !body.success) {
    showAlert('status-error', body.message || 'Failed to save plot');
    return;
  }

  resetPlotForm();
  showAlert('status-ok', body.message);
  await loadFarmers();
});

document.getElementById('farmer-cancel-btn').addEventListener('click', resetFarmerForm);
document.getElementById('plot-cancel-btn').addEventListener('click', resetPlotForm);

document.getElementById('filter-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  await loadFarmers();
});

document.getElementById('filter-reset-btn').addEventListener('click', async () => {
  document.getElementById('filter-form').reset();
  await loadFarmers();
});

document.getElementById('logout-btn').addEventListener('click', async () => {
  await fetch('/api/v1/auth/logout', { method: 'POST' });
  window.location.replace('/login');
});

async function initCropsPage() {
  const response = await fetch('/api/v1/auth/me');
  if (!response.ok) {
    window.location.replace('/login');
    return;
  }

  const body = await response.json();
  const user = body.data && body.data.user;
  if (!user) {
    window.location.replace('/login');
    return;
  }

  if (user.role !== 'factory_manager' && user.role !== 'field_officer') {
    window.location.replace(user.dashboardPath || '/login');
    return;
  }

  renderNav(user.role);
  document.getElementById('header-user-meta').textContent = `${user.name} · ${ROLE_LABELS[user.role]}`;
  document.getElementById('tenant-badge').textContent = `${user.factoryName} (ID ${user.factoryId})`;

  await Promise.all([loadFarmerUserAccounts(), loadFarmers()]);
}

document.addEventListener('DOMContentLoaded', initCropsPage);