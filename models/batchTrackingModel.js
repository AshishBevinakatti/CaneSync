const { pool } = require('../config/db');

const BATCH_SELECT_COLUMNS = `
  sb.id,
  sb.batch_code,
  sb.factory_id,
  sb.schedule_id,
  sb.schedule_version,
  sb.harvest_job_id,
  sb.farmer_id,
  f.name AS farmer_name,
  f.village AS farmer_village,
  f.user_id AS farmer_user_id,
  sb.plot_id,
  p.plot_code,
  sb.crew_id,
  hc.crew_name,
  hc.contractor_name,
  sb.contractor_user_id,
  sb.vehicle_id,
  tv.vehicle_number,
  tv.vehicle_type,
  tv.carrying_capacity_kg AS vehicle_capacity_kg,
  sb.vehicle_trip_number,
  sb.slot_id,
  ds.slot_label,
  DATE_FORMAT(sb.scheduling_date, '%Y-%m-%d') AS scheduling_date,
  sb.estimated_quantity_kg,
  sb.cut_quantity_kg,
  sb.loaded_quantity_kg,
  sb.delivered_quantity_kg,
  sb.crushed_quantity_kg,
  sb.current_stage,
  sb.current_location,
  sb.quantity_discrepancy_flag,
  sb.discrepancy_reason,
  sb.inventory_received,
  sb.inventory_crushed,
  sb.harvesting_started_at,
  sb.cut_at,
  sb.loaded_at,
  sb.departed_at,
  sb.arrived_at,
  sb.weighed_at,
  sb.crushed_at,
  sb.expected_arrival_at,
  sb.expected_crushing_at,
  sb.created_by,
  sb.created_at,
  sb.updated_at,
  hj.planned_quantity_kg AS job_planned_quantity_kg,
  hj.job_status,
  hj.processing_status
`;

const BATCH_FROM_JOINS = `
  FROM sugarcane_batches sb
  INNER JOIN farmers f ON f.id = sb.farmer_id AND f.factory_id = sb.factory_id
  INNER JOIN plots p ON p.id = sb.plot_id AND p.factory_id = sb.factory_id
  INNER JOIN harvesting_crews hc ON hc.id = sb.crew_id AND hc.factory_id = sb.factory_id
  INNER JOIN harvest_jobs hj ON hj.id = sb.harvest_job_id AND hj.factory_id = sb.factory_id
  LEFT JOIN transport_vehicles tv ON tv.id = sb.vehicle_id AND tv.factory_id = sb.factory_id
  LEFT JOIN delivery_slots ds ON ds.id = sb.slot_id AND ds.factory_id = sb.factory_id
`;

async function countBatchesForDate(executor, factoryId, schedulingDate) {
  const [rows] = await executor.query(
    `SELECT COUNT(*) AS cnt FROM sugarcane_batches WHERE factory_id = ? AND scheduling_date = ?`,
    [factoryId, schedulingDate]
  );
  return Number((rows[0] && rows[0].cnt) || 0);
}

async function findBatchesByJobId(executor, factoryId, jobId) {
  const [rows] = await executor.query(
    `SELECT ${BATCH_SELECT_COLUMNS}
     ${BATCH_FROM_JOINS}
     WHERE sb.factory_id = ? AND sb.harvest_job_id = ?
     ORDER BY sb.vehicle_trip_number ASC, sb.id ASC`,
    [factoryId, jobId]
  );
  return rows;
}

async function insertBatch(connection, batch) {
  const [result] = await connection.query(
    `INSERT INTO sugarcane_batches (
       batch_code, factory_id, schedule_id, schedule_version, harvest_job_id,
       farmer_id, plot_id, crew_id, contractor_user_id, vehicle_id, vehicle_trip_number, slot_id,
       scheduling_date, estimated_quantity_kg, cut_quantity_kg, loaded_quantity_kg,
       current_stage, current_location, quantity_discrepancy_flag, discrepancy_reason,
       harvesting_started_at, cut_at, loaded_at, departed_at, expected_arrival_at, expected_crushing_at,
       created_by
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      batch.batchCode,
      batch.factoryId,
      batch.scheduleId,
      batch.scheduleVersion,
      batch.harvestJobId,
      batch.farmerId,
      batch.plotId,
      batch.crewId,
      batch.contractorUserId || null,
      batch.vehicleId || null,
      batch.vehicleTripNumber || 1,
      batch.slotId || null,
      batch.schedulingDate,
      batch.estimatedQuantityKg,
      batch.cutQuantityKg ?? null,
      batch.loadedQuantityKg ?? null,
      batch.currentStage || 'harvesting_started',
      batch.currentLocation || 'field',
      batch.quantityDiscrepancyFlag ? 1 : 0,
      batch.discrepancyReason || null,
      batch.harvestingStartedAt,
      batch.cutAt || null,
      batch.loadedAt || null,
      batch.departedAt || null,
      batch.expectedArrivalAt || null,
      batch.expectedCrushingAt || null,
      batch.createdBy || null,
    ]
  );
  return result.insertId;
}

async function findBatchById(executor, factoryId, batchId) {
  const [rows] = await executor.query(
    `SELECT ${BATCH_SELECT_COLUMNS}
     ${BATCH_FROM_JOINS}
     WHERE sb.factory_id = ? AND sb.id = ?
     LIMIT 1`,
    [factoryId, batchId]
  );
  return rows[0] || null;
}

async function findBatchByCode(executor, factoryId, batchCode) {
  const [rows] = await executor.query(
    `SELECT ${BATCH_SELECT_COLUMNS}
     ${BATCH_FROM_JOINS}
     WHERE sb.factory_id = ? AND sb.batch_code = ?
     LIMIT 1`,
    [factoryId, batchCode]
  );
  return rows[0] || null;
}

async function findBatchByIdForUpdate(connection, factoryId, batchId) {
  const [rows] = await connection.query(
    `SELECT ${BATCH_SELECT_COLUMNS}
     ${BATCH_FROM_JOINS}
     WHERE sb.factory_id = ? AND sb.id = ?
     LIMIT 1
     FOR UPDATE`,
    [factoryId, batchId]
  );
  return rows[0] || null;
}

async function findBatches(factoryId, filters = {}) {
  const conditions = ['sb.factory_id = ?'];
  const params = [factoryId];

  if (filters.stage) {
    conditions.push('sb.current_stage = ?');
    params.push(filters.stage);
  }
  if (filters.date) {
    conditions.push('sb.scheduling_date = ?');
    params.push(filters.date);
  }
  if (filters.farmer) {
    conditions.push('f.name LIKE ?');
    params.push(`%${filters.farmer}%`);
  }
  if (filters.vehicle) {
    conditions.push('tv.vehicle_number LIKE ?');
    params.push(`%${filters.vehicle}%`);
  }
  if (filters.farmerId) {
    conditions.push('sb.farmer_id = ?');
    params.push(filters.farmerId);
  }
  if (filters.contractorUserId) {
    conditions.push('sb.contractor_user_id = ?');
    params.push(filters.contractorUserId);
  }
  if (filters.search) {
    conditions.push('(sb.batch_code LIKE ? OR f.name LIKE ? OR p.plot_code LIKE ?)');
    params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
  }

  const [rows] = await pool.query(
    `SELECT ${BATCH_SELECT_COLUMNS}
     ${BATCH_FROM_JOINS}
     WHERE ${conditions.join(' AND ')}
     ORDER BY sb.scheduling_date DESC, sb.id DESC`,
    params
  );
  return rows;
}

async function findActiveCutBatches(executor, factoryId, schedulingDate = null) {
  const conditions = [
    'sb.factory_id = ?',
    "sb.current_stage IN ('cut', 'loaded', 'in_transit', 'arrived', 'weighed')",
    'sb.cut_at IS NOT NULL',
  ];
  const params = [factoryId];

  if (schedulingDate) {
    conditions.push('sb.scheduling_date = ?');
    params.push(schedulingDate);
  }

  const [rows] = await executor.query(
    `SELECT ${BATCH_SELECT_COLUMNS}
     ${BATCH_FROM_JOINS}
     WHERE ${conditions.join(' AND ')}
     ORDER BY sb.cut_at ASC, sb.id ASC`,
    params
  );
  return rows;
}

async function updateBatchStageRecord(connection, factoryId, batchId, patch) {
  const fields = [];
  const params = [];

  const columnMap = {
    currentStage: 'current_stage',
    currentLocation: 'current_location',
    vehicleId: 'vehicle_id',
    slotId: 'slot_id',
    cutQuantityKg: 'cut_quantity_kg',
    loadedQuantityKg: 'loaded_quantity_kg',
    deliveredQuantityKg: 'delivered_quantity_kg',
    crushedQuantityKg: 'crushed_quantity_kg',
    quantityDiscrepancyFlag: 'quantity_discrepancy_flag',
    discrepancyReason: 'discrepancy_reason',
    inventoryReceived: 'inventory_received',
    inventoryCrushed: 'inventory_crushed',
    cutAt: 'cut_at',
    loadedAt: 'loaded_at',
    departedAt: 'departed_at',
    arrivedAt: 'arrived_at',
    weighedAt: 'weighed_at',
    crushedAt: 'crushed_at',
    expectedArrivalAt: 'expected_arrival_at',
    expectedCrushingAt: 'expected_crushing_at',
  };

  for (const [key, col] of Object.entries(columnMap)) {
    if (patch[key] !== undefined) {
      fields.push(`${col} = ?`);
      params.push(patch[key]);
    }
  }

  if (fields.length === 0) return;

  params.push(batchId, factoryId);
  await connection.query(
    `UPDATE sugarcane_batches SET ${fields.join(', ')} WHERE id = ? AND factory_id = ?`,
    params
  );
}

async function insertBatchEvent(connection, event) {
  const [result] = await connection.query(
    `INSERT INTO batch_events (
       factory_id, batch_id, previous_stage, new_stage, event_timestamp,
       recorded_by, quantity_kg, vehicle_id, is_backdated_override, notes
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      event.factoryId,
      event.batchId,
      event.previousStage || null,
      event.newStage,
      event.eventTimestamp,
      event.recordedBy || null,
      event.quantityKg ?? null,
      event.vehicleId || null,
      event.isBackdatedOverride ? 1 : 0,
      event.notes || null,
    ]
  );
  return result.insertId;
}

async function findBatchEvents(executor, factoryId, batchId) {
  const [rows] = await executor.query(
    `SELECT
       be.id,
       be.factory_id,
       be.batch_id,
       be.previous_stage,
       be.new_stage,
       be.event_timestamp,
       be.recorded_by,
       u.name AS recorded_by_name,
       u.role AS recorded_by_role,
       be.quantity_kg,
       be.vehicle_id,
       tv.vehicle_number,
       be.is_backdated_override,
       be.notes,
       be.created_at
     FROM batch_events be
     LEFT JOIN users u ON u.id = be.recorded_by
     LEFT JOIN transport_vehicles tv ON tv.id = be.vehicle_id
     WHERE be.factory_id = ? AND be.batch_id = ?
     ORDER BY be.event_timestamp ASC, be.id ASC`,
    [factoryId, batchId]
  );
  return rows;
}

async function insertBatchWeighment(connection, weighment) {
  const [result] = await connection.query(
    `INSERT INTO batch_weighments (
       factory_id, batch_id, gross_weight_kg, tare_weight_kg, net_weight_kg,
       weighed_by, weighed_at, discrepancy_reason
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      weighment.factoryId,
      weighment.batchId,
      weighment.grossWeightKg,
      weighment.tareWeightKg,
      weighment.netWeightKg,
      weighment.weighedBy || null,
      weighment.weighedAt,
      weighment.discrepancyReason || null,
    ]
  );
  return result.insertId;
}

async function findBatchWeighment(executor, factoryId, batchId) {
  const [rows] = await executor.query(
    `SELECT
       bw.*,
       u.name AS weighed_by_name
     FROM batch_weighments bw
     LEFT JOIN users u ON u.id = bw.weighed_by
     WHERE bw.factory_id = ? AND bw.batch_id = ?
     LIMIT 1`,
    [factoryId, batchId]
  );
  return rows[0] || null;
}

async function findSettingsByFactory(executor, factoryId) {
  const [rows] = await executor.query(
    `SELECT * FROM batch_tracking_settings WHERE factory_id = ? LIMIT 1`,
    [factoryId]
  );
  return rows[0] || null;
}

async function upsertSettings(factoryId, settings, userId) {
  await pool.query(
    `INSERT INTO batch_tracking_settings (
       factory_id, warning_hours, critical_hours, target_cut_to_crush_hours,
       quantity_variance_percentage, estimated_factory_wait_hours, updated_by
     ) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       warning_hours = VALUES(warning_hours),
       critical_hours = VALUES(critical_hours),
       target_cut_to_crush_hours = VALUES(target_cut_to_crush_hours),
       quantity_variance_percentage = VALUES(quantity_variance_percentage),
       estimated_factory_wait_hours = VALUES(estimated_factory_wait_hours),
       updated_by = VALUES(updated_by)`,
    [
      factoryId,
      settings.warningHours,
      settings.criticalHours,
      settings.targetCutToCrushHours,
      settings.quantityVariancePercentage,
      settings.estimatedFactoryWaitHours,
      userId,
    ]
  );
  return findSettingsByFactory(pool, factoryId);
}

async function findAlertsByFactory(executor, factoryId, status = null) {
  const conditions = ['bda.factory_id = ?'];
  const params = [factoryId];
  if (status) {
    conditions.push('bda.alert_status = ?');
    params.push(status);
  }
  const [rows] = await executor.query(
    `SELECT
       bda.*,
       sb.batch_code,
       sb.current_stage,
       f.name AS farmer_name,
       p.plot_code
     FROM batch_delay_alerts bda
     INNER JOIN sugarcane_batches sb ON sb.id = bda.batch_id AND sb.factory_id = bda.factory_id
     INNER JOIN farmers f ON f.id = sb.farmer_id
     INNER JOIN plots p ON p.id = sb.plot_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY FIELD(bda.alert_status, 'active', 'resolved') ASC, FIELD(bda.severity, 'critical', 'warning') ASC, bda.id DESC`,
    params
  );
  return rows;
}

async function upsertDelayAlert(executor, alert) {
  const [existingRows] = await executor.query(
    `SELECT id, alert_status, last_notification_id FROM batch_delay_alerts
     WHERE factory_id = ? AND batch_id = ? AND alert_category = ?
     LIMIT 1`,
    [alert.factoryId, alert.batchId, alert.alertCategory]
  );
  const existing = existingRows[0];
  if (existing && existing.alert_status === 'active') {
    await executor.query(
      `UPDATE batch_delay_alerts SET severity = ?, message = ? WHERE id = ?`,
      [alert.severity, alert.message, existing.id]
    );
    return { created: false, id: existing.id };
  }

  await executor.query(
    `INSERT INTO batch_delay_alerts (
       factory_id, batch_id, alert_category, severity, alert_status,
       message, last_notification_id, triggered_at, resolved_at
     ) VALUES (?, ?, ?, ?, 'active', ?, ?, ?, NULL)
     ON DUPLICATE KEY UPDATE
       severity = VALUES(severity),
       alert_status = 'active',
       message = VALUES(message),
       last_notification_id = COALESCE(VALUES(last_notification_id), last_notification_id),
       triggered_at = VALUES(triggered_at),
       resolved_at = NULL`,
    [
      alert.factoryId,
      alert.batchId,
      alert.alertCategory,
      alert.severity,
      alert.message,
      alert.lastNotificationId || null,
      alert.triggeredAt,
    ]
  );
  return { created: true };
}

async function resolveDelayAlertsForBatch(executor, factoryId, batchId, resolvedAt, categories = null) {
  if (Array.isArray(categories) && categories.length > 0) {
    const placeholders = categories.map(() => '?').join(',');
    await executor.query(
      `UPDATE batch_delay_alerts
       SET alert_status = 'resolved', resolved_at = ?
       WHERE factory_id = ? AND batch_id = ? AND alert_status = 'active' AND alert_category IN (${placeholders})`,
      [resolvedAt, factoryId, batchId, ...categories]
    );
    return;
  }

  await executor.query(
    `UPDATE batch_delay_alerts
     SET alert_status = 'resolved', resolved_at = ?
     WHERE factory_id = ? AND batch_id = ? AND alert_status = 'active'`,
    [resolvedAt, factoryId, batchId]
  );
}

async function adjustFactoryUsableStock(connection, factoryId, schedulingDate, deltaKg) {
  if (!deltaKg) return;
  const [rows] = await connection.query(
    `SELECT id, usable_stock_kg FROM daily_demand
     WHERE factory_id = ? AND demand_date = ?
     LIMIT 1
     FOR UPDATE`,
    [factoryId, schedulingDate]
  );

  if (rows[0]) {
    const nextStock = Math.max(0, Number(rows[0].usable_stock_kg || 0) + Number(deltaKg));
    await connection.query(
      `UPDATE daily_demand SET usable_stock_kg = ? WHERE id = ?`,
      [nextStock, rows[0].id]
    );
  } else if (deltaKg > 0) {
    await connection.query(
      `INSERT INTO daily_demand (
         factory_id, demand_date, crushing_capacity_kg, daily_target_kg, usable_stock_kg
       ) VALUES (?, ?, 0, 0, ?)`,
      [factoryId, schedulingDate, deltaKg]
    );
  }
}

async function updateJobBatchAggregates(connection, factoryId, jobId, totals) {
  await connection.query(
    `UPDATE harvest_jobs
     SET actual_harvested_quantity_kg = CASE WHEN ? > 0 THEN ? ELSE actual_harvested_quantity_kg END,
         delivered_quantity_kg = CASE WHEN ? > 0 THEN ? ELSE delivered_quantity_kg END,
         crushed_quantity_kg = ?,
         processing_status = ?
     WHERE id = ? AND factory_id = ?`,
    [
      totals.totalCutKg,
      totals.totalCutKg,
      totals.totalDeliveredKg,
      totals.totalDeliveredKg,
      totals.totalCrushedKg,
      totals.processingStatus,
      jobId,
      factoryId,
    ]
  );
}

module.exports = {
  countBatchesForDate,
  findBatchesByJobId,
  insertBatch,
  findBatchById,
  findBatchByCode,
  findBatchByIdForUpdate,
  findBatches,
  findActiveCutBatches,
  updateBatchStageRecord,
  insertBatchEvent,
  findBatchEvents,
  insertBatchWeighment,
  findBatchWeighment,
  findSettingsByFactory,
  upsertSettings,
  findAlertsByFactory,
  upsertDelayAlert,
  resolveDelayAlertsForBatch,
  adjustFactoryUsableStock,
  updateJobBatchAggregates,
};