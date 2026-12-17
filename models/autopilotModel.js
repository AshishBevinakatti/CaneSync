const { pool } = require('../config/db');

async function insertAutopilotRun(run) {
  const [result] = await pool.query(
    `INSERT INTO autopilot_runs (
       factory_id,
       incident_id,
       issue_source,
       planning_date,
       problem_summary,
       tool_logs_json,
       recommendation_json,
       expected_impact_json,
       actual_outcome_json,
       draft_schedule_id,
       draft_schedule_version,
       status,
       execution_mode,
       created_by
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      run.factoryId,
      run.incidentId || null,
      run.issueSource || 'incident',
      run.planningDate,
      run.problemSummary || null,
      JSON.stringify(run.toolLogs || []),
      JSON.stringify(run.recommendation || {}),
      JSON.stringify(run.expectedImpact || {}),
      run.actualOutcome ? JSON.stringify(run.actualOutcome) : null,
      run.draftScheduleId || null,
      run.draftScheduleVersion || null,
      run.status || 'completed',
      run.executionMode || 'gemini',
      run.createdBy || null,
    ]
  );
  return result.insertId;
}

async function findAutopilotRunsByFactory(factoryId, filters = {}) {
  const conditions = ['ar.factory_id = ?'];
  const params = [factoryId];

  if (filters.incidentId) {
    conditions.push('ar.incident_id = ?');
    params.push(filters.incidentId);
  }
  if (filters.planningDate) {
    conditions.push('ar.planning_date = ?');
    params.push(filters.planningDate);
  }

  const [rows] = await pool.query(
    `SELECT
       ar.id,
       ar.factory_id,
       ar.incident_id,
       ar.issue_source,
       DATE_FORMAT(ar.planning_date, '%Y-%m-%d') AS planning_date,
       ar.problem_summary,
       ar.tool_logs_json,
       ar.recommendation_json,
       ar.expected_impact_json,
       ar.actual_outcome_json,
       ar.draft_schedule_id,
       ar.draft_schedule_version,
       hs.status AS draft_schedule_status,
       hs.approved_at AS draft_approved_at,
       hs.published_at AS draft_published_at,
       ar.status,
       ar.execution_mode,
       ar.created_by,
       u.name AS created_by_name,
       ar.created_at
     FROM autopilot_runs ar
     LEFT JOIN harvest_schedules hs ON hs.id = ar.draft_schedule_id AND hs.factory_id = ar.factory_id
     LEFT JOIN users u ON u.id = ar.created_by
     WHERE ${conditions.join(' AND ')}
     ORDER BY ar.id DESC
     LIMIT 30`,
    params
  );
  return rows;
}

async function findAutopilotRunById(factoryId, runId) {
  const [rows] = await pool.query(
    `SELECT
       ar.id,
       ar.factory_id,
       ar.incident_id,
       ar.issue_source,
       DATE_FORMAT(ar.planning_date, '%Y-%m-%d') AS planning_date,
       ar.problem_summary,
       ar.tool_logs_json,
       ar.recommendation_json,
       ar.expected_impact_json,
       ar.actual_outcome_json,
       ar.draft_schedule_id,
       ar.draft_schedule_version,
       hs.status AS draft_schedule_status,
       hs.approved_at AS draft_approved_at,
       hs.published_at AS draft_published_at,
       ar.status,
       ar.execution_mode,
       ar.created_by,
       u.name AS created_by_name,
       ar.created_at
     FROM autopilot_runs ar
     LEFT JOIN harvest_schedules hs ON hs.id = ar.draft_schedule_id AND hs.factory_id = ar.factory_id
     LEFT JOIN users u ON u.id = ar.created_by
     WHERE ar.factory_id = ? AND ar.id = ?
     LIMIT 1`,
    [factoryId, runId]
  );
  return rows[0] || null;
}

async function findRecentMemoryForFactory(factoryId, limit = 3) {
  const [rows] = await pool.query(
    `SELECT
       ar.id,
       ar.incident_id,
       ar.issue_source,
       DATE_FORMAT(ar.planning_date, '%Y-%m-%d') AS planning_date,
       ar.problem_summary,
       ar.recommendation_json,
       ar.expected_impact_json,
       ar.draft_schedule_id,
       hs.status AS draft_schedule_status,
       ar.execution_mode,
       ar.created_at,
       batch_stats.delivered_kg,
       batch_stats.crushed_kg
     FROM autopilot_runs ar
     LEFT JOIN harvest_schedules hs ON hs.id = ar.draft_schedule_id AND hs.factory_id = ar.factory_id
     LEFT JOIN (
       SELECT
         factory_id,
         scheduling_date,
         COALESCE(SUM(COALESCE(delivered_quantity_kg, 0)), 0) AS delivered_kg,
         COALESCE(SUM(COALESCE(crushed_quantity_kg, 0)), 0) AS crushed_kg
       FROM sugarcane_batches
       WHERE factory_id = ?
       GROUP BY factory_id, scheduling_date
     ) batch_stats ON batch_stats.factory_id = ar.factory_id AND batch_stats.scheduling_date = ar.planning_date
     WHERE ar.factory_id = ? AND ar.status = 'completed'
     ORDER BY ar.id DESC
     LIMIT ?`,
    [factoryId, factoryId, Number(limit)]
  );
  return rows;
}

async function findExistingActiveDraftRun(factoryId, incidentId, planningDate) {
  if (!incidentId) return null;
  const [rows] = await pool.query(
    `SELECT ar.id, ar.draft_schedule_id, hs.status AS draft_schedule_status
     FROM autopilot_runs ar
     INNER JOIN harvest_schedules hs ON hs.id = ar.draft_schedule_id AND hs.factory_id = ar.factory_id
     WHERE ar.factory_id = ?
       AND ar.incident_id = ?
       AND ar.planning_date = ?
       AND ar.status = 'completed'
       AND hs.status = 'draft'
     ORDER BY ar.id DESC
     LIMIT 1`,
    [factoryId, incidentId, planningDate]
  );
  return rows[0] || null;
}

module.exports = {
  insertAutopilotRun,
  findAutopilotRunsByFactory,
  findAutopilotRunById,
  findRecentMemoryForFactory,
  findExistingActiveDraftRun,
};