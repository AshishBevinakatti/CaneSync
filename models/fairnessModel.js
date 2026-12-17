const { pool } = require('../config/db');

async function findSettingsByFactory(factoryId) {
  const [rows] = await pool.query(
    `SELECT
       factory_id,
       waiting_weight,
       postponement_weight,
       allocation_need_weight,
       operational_priority_weight,
       fairness_priority_weight,
       aging_points_per_day,
       postponement_points,
       high_risk_waiting_days,
       critical_risk_waiting_days,
       high_risk_postponements,
       critical_risk_postponements,
       fairness_budget_percentage,
       updated_at
     FROM fairness_settings
     WHERE factory_id = ?
     LIMIT 1`,
    [factoryId]
  );
  return rows[0] || null;
}

async function upsertSettings(factoryId, userId, settings) {
  await pool.query(
    `INSERT INTO fairness_settings (
       factory_id,
       waiting_weight,
       postponement_weight,
       allocation_need_weight,
       operational_priority_weight,
       fairness_priority_weight,
       aging_points_per_day,
       postponement_points,
       high_risk_waiting_days,
       critical_risk_waiting_days,
       high_risk_postponements,
       critical_risk_postponements,
       fairness_budget_percentage,
       updated_by
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       waiting_weight = VALUES(waiting_weight),
       postponement_weight = VALUES(postponement_weight),
       allocation_need_weight = VALUES(allocation_need_weight),
       operational_priority_weight = VALUES(operational_priority_weight),
       fairness_priority_weight = VALUES(fairness_priority_weight),
       aging_points_per_day = VALUES(aging_points_per_day),
       postponement_points = VALUES(postponement_points),
       high_risk_waiting_days = VALUES(high_risk_waiting_days),
       critical_risk_waiting_days = VALUES(critical_risk_waiting_days),
       high_risk_postponements = VALUES(high_risk_postponements),
       critical_risk_postponements = VALUES(critical_risk_postponements),
       fairness_budget_percentage = VALUES(fairness_budget_percentage),
       updated_by = VALUES(updated_by)`,
    [
      factoryId,
      settings.waitingWeight,
      settings.postponementWeight,
      settings.allocationNeedWeight,
      settings.operationalPriorityWeight,
      settings.fairnessPriorityWeight,
      settings.agingPointsPerDay,
      settings.postponementPoints,
      settings.highRiskWaitingDays,
      settings.criticalRiskWaitingDays,
      settings.highRiskPostponements,
      settings.criticalRiskPostponements,
      settings.fairnessBudgetPercentage,
      userId,
    ]
  );
  return findSettingsByFactory(factoryId);
}

async function findPlotFairnessRecords(factoryId, plotIds = null) {
  const conditions = ['factory_id = ?'];
  const params = [factoryId];

  if (Array.isArray(plotIds) && plotIds.length > 0) {
    const placeholders = plotIds.map(() => '?').join(', ');
    conditions.push(`plot_id IN (${placeholders})`);
    params.push(...plotIds);
  }

  const [rows] = await pool.query(
    `SELECT
       id,
       factory_id,
       plot_id,
       DATE_FORMAT(eligible_since, '%Y-%m-%d') AS eligible_since,
       paused_days,
       is_paused,
       DATE_FORMAT(paused_since, '%Y-%m-%d') AS paused_since,
       postponement_count,
       DATE_FORMAT(last_postponement_date, '%Y-%m-%d') AS last_postponement_date,
       DATE_FORMAT(last_confirmed_allocation_date, '%Y-%m-%d') AS last_confirmed_allocation_date,
       harvested_quantity_kg,
       updated_at
     FROM plot_fairness
     WHERE ${conditions.join(' AND ')}`,
    params
  );
  return rows;
}

async function findReadyInspectionStartDates(factoryId) {
  const [rows] = await pool.query(
    `SELECT
       pi.plot_id,
       DATE_FORMAT(MIN(pi.inspection_date), '%Y-%m-%d') AS ready_since_date
     FROM plot_inspections pi
     WHERE pi.factory_id = ?
       AND pi.verified_status = 'ready_for_harvesting'
       AND pi.id > COALESCE((
         SELECT MAX(prev.id)
         FROM plot_inspections prev
         WHERE prev.factory_id = pi.factory_id
           AND prev.plot_id = pi.plot_id
           AND prev.verified_status <> 'ready_for_harvesting'
       ), 0)
     GROUP BY pi.plot_id`,
    [factoryId]
  );
  return rows;
}

async function findConfirmedAllocationsSummary(factoryId) {
  const [scheduleRows] = await pool.query(
    `SELECT
       sa.plot_id,
       COALESCE(SUM(sa.allocated_quantity_kg), 0) AS confirmed_schedule_kg,
       DATE_FORMAT(MAX(hs.scheduling_date), '%Y-%m-%d') AS last_schedule_date
     FROM schedule_allocations sa
     INNER JOIN harvest_schedules hs
       ON hs.id = sa.schedule_id AND hs.factory_id = sa.factory_id
     WHERE sa.factory_id = ?
       AND hs.status = 'approved'
     GROUP BY sa.plot_id`,
    [factoryId]
  );

  // Include standalone historical finalized outcomes (not tied to a schedule_id already counted above)
  const [outcomeRows] = await pool.query(
    `SELECT
       plot_id,
       COALESCE(SUM(CASE
         WHEN schedule_id IS NULL AND outcome_type IN ('allocated', 'partial_allocation')
         THEN allocated_quantity_kg ELSE 0 END), 0) AS standalone_allocated_kg,
       COALESCE(SUM(CASE
         WHEN outcome_type = 'cancelled_by_factory'
         THEN allocated_quantity_kg ELSE 0 END), 0) AS cancelled_kg,
       COALESCE(SUM(CASE
         WHEN outcome_type IN ('postponed', 'cancelled_by_factory')
         THEN 1 ELSE 0 END), 0) AS outcome_postponement_count,
       DATE_FORMAT(MAX(CASE
         WHEN outcome_type IN ('allocated', 'partial_allocation')
         THEN scheduling_date ELSE NULL END), '%Y-%m-%d') AS last_outcome_alloc_date
     FROM scheduling_outcomes
     WHERE factory_id = ?
     GROUP BY plot_id`,
    [factoryId]
  );

  return { scheduleRows, outcomeRows };
}

async function findOutcomesByPlotIds(factoryId, plotIds) {
  if (!plotIds || plotIds.length === 0) {
    return [];
  }
  const placeholders = plotIds.map(() => '?').join(', ');
  const [rows] = await pool.query(
    `SELECT
       so.id,
       so.factory_id,
       so.schedule_id,
       so.plot_id,
       DATE_FORMAT(so.scheduling_date, '%Y-%m-%d') AS scheduling_date,
       so.outcome_type,
       so.allocated_quantity_kg,
       so.postponement_reason,
       so.operational_score,
       so.fairness_score,
       so.final_priority,
       so.created_at,
       p.plot_code
     FROM scheduling_outcomes so
     INNER JOIN plots p ON p.id = so.plot_id AND p.factory_id = so.factory_id
     WHERE so.factory_id = ? AND so.plot_id IN (${placeholders})
     ORDER BY so.scheduling_date DESC, so.id DESC`,
    [factoryId, ...plotIds]
  );
  return rows;
}

async function findPlotFairnessByPlot(executor, factoryId, plotId) {
  const [rows] = await executor.query(
    `SELECT
       id,
       factory_id,
       plot_id,
       DATE_FORMAT(eligible_since, '%Y-%m-%d') AS eligible_since,
       paused_days,
       is_paused,
       DATE_FORMAT(paused_since, '%Y-%m-%d') AS paused_since,
       postponement_count,
       DATE_FORMAT(last_postponement_date, '%Y-%m-%d') AS last_postponement_date,
       DATE_FORMAT(last_confirmed_allocation_date, '%Y-%m-%d') AS last_confirmed_allocation_date,
       harvested_quantity_kg
     FROM plot_fairness
     WHERE factory_id = ? AND plot_id = ?
     LIMIT 1`,
    [factoryId, plotId]
  );
  return rows[0] || null;
}

async function insertSchedulingOutcome(executor, outcome) {
  const [result] = await executor.query(
    `INSERT INTO scheduling_outcomes (
       factory_id,
       schedule_id,
       plot_id,
       scheduling_date,
       outcome_type,
       allocated_quantity_kg,
       postponement_reason,
       operational_score,
       fairness_score,
       final_priority
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      outcome.factoryId,
      outcome.scheduleId || null,
      outcome.plotId,
      outcome.schedulingDate,
      outcome.outcomeType,
      outcome.allocatedQuantityKg || 0,
      outcome.postponementReason || null,
      outcome.operationalScore ?? null,
      outcome.fairnessScore ?? null,
      outcome.finalPriority ?? null,
    ]
  );
  return result.insertId;
}

async function upsertPlotFairnessOutcomeState(
  executor,
  {
    factoryId,
    plotId,
    eligibleSince,
    incrementPostponement,
    lastPostponementDate,
    lastConfirmedAllocationDate,
    addHarvestedKg,
  }
) {
  await executor.query(
    `INSERT INTO plot_fairness (
       factory_id,
       plot_id,
       eligible_since,
       postponement_count,
       last_postponement_date,
       last_confirmed_allocation_date,
       harvested_quantity_kg
     ) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       eligible_since = COALESCE(eligible_since, VALUES(eligible_since)),
       postponement_count = postponement_count + VALUES(postponement_count),
       last_postponement_date = COALESCE(VALUES(last_postponement_date), last_postponement_date),
       last_confirmed_allocation_date = COALESCE(VALUES(last_confirmed_allocation_date), last_confirmed_allocation_date),
       harvested_quantity_kg = harvested_quantity_kg + VALUES(harvested_quantity_kg)`,
    [
      factoryId,
      plotId,
      eligibleSince || null,
      incrementPostponement ? 1 : 0,
      lastPostponementDate || null,
      lastConfirmedAllocationDate || null,
      addHarvestedKg || 0,
    ]
  );
  return findPlotFairnessByPlot(executor, factoryId, plotId);
}

module.exports = {
  findSettingsByFactory,
  upsertSettings,
  findPlotFairnessRecords,
  findReadyInspectionStartDates,
  findConfirmedAllocationsSummary,
  findOutcomesByPlotIds,
  findPlotFairnessByPlot,
  insertSchedulingOutcome,
  upsertPlotFairnessOutcomeState,
};