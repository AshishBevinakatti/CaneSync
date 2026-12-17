const { pool } = require('../config/db');

async function findAnalyticsSettings(factoryId) {
  const [rows] = await pool.query(
    `SELECT * FROM factory_analytics_settings WHERE factory_id = ? LIMIT 1`,
    [factoryId]
  );
  return rows[0] || null;
}

async function upsertAnalyticsSettings(factoryId, settings, userId) {
  await pool.query(
    `INSERT INTO factory_analytics_settings (
       factory_id, harvest_pool_radius_km, watch_fulfillment_pct, high_risk_fulfillment_pct, projection_days, updated_by
     ) VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       harvest_pool_radius_km = VALUES(harvest_pool_radius_km),
       watch_fulfillment_pct = VALUES(watch_fulfillment_pct),
       high_risk_fulfillment_pct = VALUES(high_risk_fulfillment_pct),
       projection_days = VALUES(projection_days),
       updated_by = VALUES(updated_by)`,
    [
      factoryId,
      settings.harvestPoolRadiusKm,
      settings.watchFulfillmentPct,
      settings.highRiskFulfillmentPct,
      settings.projectionDays || 7,
      userId,
    ]
  );
  return findAnalyticsSettings(factoryId);
}

async function updatePlotCoordinates(factoryId, plotId, { latitude, longitude }) {
  const [result] = await pool.query(
    `UPDATE plots SET latitude = ?, longitude = ? WHERE id = ? AND factory_id = ?`,
    [latitude, longitude, plotId, factoryId]
  );
  return result.affectedRows > 0;
}

async function findFactoryGeoPlots(factoryId) {
  const [rows] = await pool.query(
    `SELECT
       p.id AS plot_id,
       p.plot_code,
       p.farmer_id,
       f.name AS farmer_name,
       f.village,
       p.area_acres,
       p.sugarcane_variety,
       DATE_FORMAT(p.planting_date, '%Y-%m-%d') AS planting_date,
       p.estimated_yield_kg,
       p.latitude,
       p.longitude,
       p.distance_km,
       p.is_accessible,
       p.allow_partial_harvest,
       p.crop_status
     FROM plots p
     INNER JOIN farmers f ON f.id = p.farmer_id AND f.factory_id = p.factory_id
     WHERE p.factory_id = ?
     ORDER BY f.village ASC, p.id ASC`,
    [factoryId]
  );
  return rows;
}

async function findActiveSchedulesForDateRange(factoryId, startDate, endDate, village = null) {
  // Select only latest effective non-draft/non-cancelled schedule per date to avoid duplicate version counting
  const params = [factoryId, startDate, endDate];
  const villageFilter = village ? 'AND f.village = ?' : '';
  if (village) params.push(village);

  const [rows] = await pool.query(
    `SELECT
       DATE_FORMAT(hs.scheduling_date, '%Y-%m-%d') AS date_key,
       hs.id AS schedule_id,
       hs.version,
       hs.status,
       hs.daily_target_kg,
       hs.crushing_capacity_kg,
       hs.effective_target_kg,
       hs.usable_stock_kg,
       hs.confirmed_arrivals_kg,
       COALESCE(alloc_sum.scheduled_kg, 0) AS scheduled_kg,
       COALESCE(alloc_sum.alloc_plot_count, 0) AS scheduled_plots_count
     FROM harvest_schedules hs
     INNER JOIN (
       SELECT factory_id, scheduling_date, MAX(id) AS latest_id
       FROM harvest_schedules
       WHERE factory_id = ?
         AND scheduling_date >= ?
         AND scheduling_date <= ?
         AND status IN ('approved', 'published', 'in_progress', 'completed')
       GROUP BY factory_id, scheduling_date
     ) latest ON latest.latest_id = hs.id
     LEFT JOIN (
       SELECT sa.schedule_id, SUM(sa.allocated_quantity_kg) AS scheduled_kg, COUNT(DISTINCT sa.plot_id) AS alloc_plot_count
       FROM schedule_allocations sa
       INNER JOIN farmers f ON f.id = sa.farmer_id AND f.factory_id = sa.factory_id
       WHERE 1=1 ${villageFilter}
       GROUP BY sa.schedule_id
     ) alloc_sum ON alloc_sum.schedule_id = hs.id
     ORDER BY hs.scheduling_date ASC`,
    params
  );
  return rows;
}

async function findDailyDemandInRange(factoryId, startDate, endDate) {
  const [rows] = await pool.query(
    `SELECT
       DATE_FORMAT(demand_date, '%Y-%m-%d') AS date_key,
       crushing_capacity_kg,
       daily_target_kg,
       LEAST(daily_target_kg, crushing_capacity_kg) AS feasible_target_kg,
       usable_stock_kg
     FROM daily_demand
     WHERE factory_id = ? AND demand_date >= ? AND demand_date <= ?
     ORDER BY demand_date ASC`,
    [factoryId, startDate, endDate]
  );
  return rows;
}

async function findDailyConfirmedDeliveriesInRange(factoryId, startDate, endDate) {
  const [rows] = await pool.query(
    `SELECT
       DATE_FORMAT(delivery_date, '%Y-%m-%d') AS date_key,
       COALESCE(SUM(CASE WHEN status IN ('confirmed', 'received_in_stock') THEN quantity_kg ELSE 0 END), 0) AS confirmed_kg
     FROM confirmed_deliveries
     WHERE factory_id = ? AND delivery_date >= ? AND delivery_date <= ?
     GROUP BY delivery_date
     ORDER BY delivery_date ASC`,
    [factoryId, startDate, endDate]
  );
  return rows;
}

async function findDailyBatchTotalsInRange(factoryId, startDate, endDate, village = null) {
  const params = [factoryId, startDate, endDate];
  let joinClause = '';
  let whereClause = '';
  if (village) {
    joinClause = 'INNER JOIN farmers f ON f.id = sb.farmer_id AND f.factory_id = sb.factory_id';
    whereClause = 'AND f.village = ?';
    params.push(village);
  }

  const [rows] = await pool.query(
    `SELECT
       DATE_FORMAT(sb.scheduling_date, '%Y-%m-%d') AS date_key,
       COUNT(sb.id) AS batch_count,
       COALESCE(SUM(CASE WHEN sb.delivered_quantity_kg IS NOT NULL THEN sb.delivered_quantity_kg ELSE 0 END), 0) AS actual_delivered_kg,
       COALESCE(SUM(CASE WHEN sb.current_stage = 'crushed' AND sb.crushed_quantity_kg IS NOT NULL THEN sb.crushed_quantity_kg ELSE 0 END), 0) AS actual_crushed_kg,
       COALESCE(SUM(CASE WHEN sb.current_stage = 'crushed' THEN 1 ELSE 0 END), 0) AS crushed_batches_count
     FROM sugarcane_batches sb
     ${joinClause}
     WHERE sb.factory_id = ? AND sb.scheduling_date >= ? AND sb.scheduling_date <= ? ${whereClause}
     GROUP BY sb.scheduling_date
     ORDER BY sb.scheduling_date ASC`,
    params
  );
  return rows;
}

async function findVillageBaseSummary(factoryId) {
  const [rows] = await pool.query(
    `SELECT
       f.village,
       COUNT(DISTINCT f.id) AS farmer_count,
       COUNT(p.id) AS plot_count,
       COALESCE(SUM(p.area_acres), 0) AS total_area_acres,
       COALESCE(SUM(CASE WHEN p.crop_status != 'harvested' THEN p.estimated_yield_kg ELSE 0 END), 0) AS est_remaining_kg
     FROM farmers f
     LEFT JOIN plots p ON p.farmer_id = f.id AND p.factory_id = f.factory_id
     WHERE f.factory_id = ?
     GROUP BY f.village
     ORDER BY f.village ASC`,
    [factoryId]
  );
  return rows;
}

async function findVillageScheduledAndDeliveredTotals(factoryId, startDate, endDate) {
  const [schedRows] = await pool.query(
    `SELECT
       f.village,
       COALESCE(SUM(sa.allocated_quantity_kg), 0) AS scheduled_kg
     FROM schedule_allocations sa
     INNER JOIN (
       SELECT factory_id, MAX(id) AS latest_id
       FROM harvest_schedules
       WHERE factory_id = ?
         AND scheduling_date >= ?
         AND scheduling_date <= ?
         AND status IN ('approved', 'published', 'in_progress', 'completed')
       GROUP BY factory_id, scheduling_date
     ) latest ON latest.latest_id = sa.schedule_id
     INNER JOIN farmers f ON f.id = sa.farmer_id AND f.factory_id = sa.factory_id
     WHERE sa.factory_id = ?
     GROUP BY f.village`,
    [factoryId, startDate, endDate, factoryId]
  );

  const [delRows] = await pool.query(
    `SELECT
       f.village,
       COALESCE(SUM(COALESCE(sb.delivered_quantity_kg, 0)), 0) AS delivered_kg,
       COALESCE(SUM(COALESCE(sb.crushed_quantity_kg, 0)), 0) AS crushed_kg
     FROM sugarcane_batches sb
     INNER JOIN farmers f ON f.id = sb.farmer_id AND f.factory_id = sb.factory_id
     WHERE sb.factory_id = ? AND sb.scheduling_date >= ? AND sb.scheduling_date <= ?
     GROUP BY f.village`,
    [factoryId, startDate, endDate]
  );

  return { schedRows, delRows };
}

async function findResourceUtilizationHistory(factoryId, startDate, endDate, village = null) {
  const params = [factoryId, startDate, endDate];
  let villageJoin = '';
  let villageWhere = '';
  if (village) {
    villageJoin = `INNER JOIN schedule_allocations sa ON sa.id = st.allocation_id AND sa.factory_id = st.factory_id
                   INNER JOIN farmers f ON f.id = sa.farmer_id AND f.factory_id = sa.factory_id`;
    villageWhere = 'AND f.village = ?';
    params.push(village);
  }

  const [plannedTrips] = await pool.query(
    `SELECT
       st.vehicle_id,
       tv.vehicle_number,
       tv.carrying_capacity_kg,
       tv.max_trips_per_day,
       tv.is_available,
       COUNT(st.id) AS assigned_trips,
       COALESCE(SUM(st.quantity_kg), 0) AS planned_quantity_kg
     FROM schedule_trips st
     INNER JOIN (
       SELECT factory_id, MAX(id) AS latest_id
       FROM harvest_schedules
       WHERE factory_id = ?
         AND scheduling_date >= ?
         AND scheduling_date <= ?
         AND status IN ('approved', 'published', 'in_progress', 'completed')
       GROUP BY factory_id, scheduling_date
     ) latest ON latest.latest_id = st.schedule_id
     INNER JOIN transport_vehicles tv ON tv.id = st.vehicle_id AND tv.factory_id = st.factory_id
     ${villageJoin}
     WHERE st.factory_id = ? ${villageWhere}
     GROUP BY st.vehicle_id, tv.vehicle_number, tv.carrying_capacity_kg, tv.max_trips_per_day, tv.is_available`,
    [factoryId, startDate, endDate, ...params.slice(3)]
  );

  const [actualBatches] = await pool.query(
    `SELECT
       sb.vehicle_id,
       COUNT(sb.id) AS completed_batch_trips,
       COALESCE(SUM(COALESCE(sb.delivered_quantity_kg, sb.loaded_quantity_kg, 0)), 0) AS actual_transported_kg
     FROM sugarcane_batches sb
     ${village ? 'INNER JOIN farmers f ON f.id = sb.farmer_id AND f.factory_id = sb.factory_id' : ''}
     WHERE sb.factory_id = ?
       AND sb.scheduling_date >= ?
       AND sb.scheduling_date <= ?
       AND sb.vehicle_id IS NOT NULL
       AND sb.current_stage IN ('arrived', 'weighed', 'crushed')
       ${village ? 'AND f.village = ?' : ''}
     GROUP BY sb.vehicle_id`,
    params
  );

  return { plannedTrips, actualBatches };
}

async function findCrewUtilizationHistory(factoryId, startDate, endDate, village = null) {
  const params = [factoryId, startDate, endDate];
  const [plannedCrews] = await pool.query(
    `SELECT
       st.crew_id,
       hc.crew_name,
       hc.daily_capacity_kg,
       hc.is_available,
       COALESCE(SUM(st.quantity_kg), 0) AS planned_quantity_kg
     FROM schedule_trips st
     INNER JOIN (
       SELECT factory_id, MAX(id) AS latest_id
       FROM harvest_schedules
       WHERE factory_id = ?
         AND scheduling_date >= ?
         AND scheduling_date <= ?
         AND status IN ('approved', 'published', 'in_progress', 'completed')
       GROUP BY factory_id, scheduling_date
     ) latest ON latest.latest_id = st.schedule_id
     INNER JOIN harvesting_crews hc ON hc.id = st.crew_id AND hc.factory_id = st.factory_id
     ${village ? 'INNER JOIN schedule_allocations sa ON sa.id = st.allocation_id INNER JOIN farmers f ON f.id = sa.farmer_id' : ''}
     WHERE st.factory_id = ? ${village ? 'AND f.village = ?' : ''}
     GROUP BY st.crew_id, hc.crew_name, hc.daily_capacity_kg, hc.is_available`,
    village ? [factoryId, startDate, endDate, factoryId, village] : [factoryId, startDate, endDate, factoryId]
  );

  const [actualCrews] = await pool.query(
    `SELECT
       sb.crew_id,
       COALESCE(SUM(COALESCE(sb.cut_quantity_kg, sb.estimated_quantity_kg, 0)), 0) AS actual_harvested_kg
     FROM sugarcane_batches sb
     ${village ? 'INNER JOIN farmers f ON f.id = sb.farmer_id AND f.factory_id = sb.factory_id' : ''}
     WHERE sb.factory_id = ?
       AND sb.scheduling_date >= ?
       AND sb.scheduling_date <= ?
       AND sb.current_stage IN ('cut', 'loaded', 'in_transit', 'arrived', 'weighed', 'crushed')
       ${village ? 'AND f.village = ?' : ''}
     GROUP BY sb.crew_id`,
    params
  );

  return { plannedCrews, actualCrews };
}

async function findSavedSimulationIdleInRange(factoryId, startDate, endDate) {
  const [rows] = await pool.query(
    `SELECT
       id,
       scenario_name,
       DATE_FORMAT(planning_date, '%Y-%m-%d') AS date_key,
       simulated_result_json
     FROM simulation_scenarios
     WHERE factory_id = ? AND planning_date >= ? AND planning_date <= ?
     ORDER BY id DESC`,
    [factoryId, startDate, endDate]
  );
  return rows;
}

module.exports = {
  findAnalyticsSettings,
  upsertAnalyticsSettings,
  updatePlotCoordinates,
  findFactoryGeoPlots,
  findActiveSchedulesForDateRange,
  findDailyDemandInRange,
  findDailyConfirmedDeliveriesInRange,
  findDailyBatchTotalsInRange,
  findVillageBaseSummary,
  findVillageScheduledAndDeliveredTotals,
  findResourceUtilizationHistory,
  findCrewUtilizationHistory,
  findSavedSimulationIdleInRange,
};