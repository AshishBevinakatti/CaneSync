const { pool } = require('../config/db');

async function findRulesByFactory(factoryId) {
  const [rows] = await pool.query(
    `SELECT
       id,
       factory_id,
       variety,
       min_maturity_days,
       approaching_days,
       min_brix,
       inspection_valid_days,
       harvest_window_days,
       updated_at
     FROM crop_maturity_rules
     WHERE factory_id = ?
     ORDER BY (variety = '*') DESC, variety ASC`,
    [factoryId]
  );
  return rows;
}

async function upsertRule({
  factoryId,
  variety,
  minMaturityDays,
  approachingDays,
  minBrix,
  inspectionValidDays,
  harvestWindowDays,
  updatedBy,
}) {
  await pool.query(
    `INSERT INTO crop_maturity_rules (
       factory_id,
       variety,
       min_maturity_days,
       approaching_days,
       min_brix,
       inspection_valid_days,
       harvest_window_days,
       updated_by
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       min_maturity_days = VALUES(min_maturity_days),
       approaching_days = VALUES(approaching_days),
       min_brix = VALUES(min_brix),
       inspection_valid_days = VALUES(inspection_valid_days),
       harvest_window_days = VALUES(harvest_window_days),
       updated_by = VALUES(updated_by)`,
    [
      factoryId,
      variety,
      minMaturityDays,
      approachingDays,
      minBrix,
      inspectionValidDays,
      harvestWindowDays,
      updatedBy,
    ]
  );
}

async function insertInspection(
  connection,
  {
    factoryId,
    plotId,
    officerId,
    inspectionDate,
    cropHealth,
    brix,
    estimatedYieldKg,
    estimatedReadyDate,
    recommendedWindowStart,
    recommendedWindowEnd,
    verifiedStatus,
    observations,
  }
) {
  const [result] = await connection.query(
    `INSERT INTO plot_inspections (
       factory_id,
       plot_id,
       officer_id,
       inspection_date,
       crop_health,
       brix,
       estimated_yield_kg,
       estimated_ready_date,
       recommended_window_start,
       recommended_window_end,
       verified_status,
       observations
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      factoryId,
      plotId,
      officerId,
      inspectionDate,
      cropHealth,
      brix,
      estimatedYieldKg,
      estimatedReadyDate,
      recommendedWindowStart,
      recommendedWindowEnd,
      verifiedStatus,
      observations,
    ]
  );
  return result.insertId;
}

async function updatePlotCropStatus(connection, factoryId, plotId, cropStatus) {
  await connection.query(
    `UPDATE plots
     SET crop_status = ?
     WHERE id = ? AND factory_id = ?`,
    [cropStatus, plotId, factoryId]
  );
}

async function findInspectionsByPlot(factoryId, plotId) {
  const [rows] = await pool.query(
    `SELECT
       pi.id,
       pi.plot_id,
       pi.officer_id,
       DATE_FORMAT(pi.inspection_date, '%Y-%m-%d') AS inspection_date,
       pi.crop_health,
       pi.brix,
       pi.estimated_yield_kg,
       DATE_FORMAT(pi.estimated_ready_date, '%Y-%m-%d') AS estimated_ready_date,
       DATE_FORMAT(pi.recommended_window_start, '%Y-%m-%d') AS recommended_window_start,
       DATE_FORMAT(pi.recommended_window_end, '%Y-%m-%d') AS recommended_window_end,
       pi.verified_status,
       pi.observations,
       pi.created_at,
       u.name AS officer_name
     FROM plot_inspections pi
     INNER JOIN users u ON u.id = pi.officer_id
     WHERE pi.factory_id = ? AND pi.plot_id = ?
     ORDER BY pi.inspection_date DESC, pi.id DESC`,
    [factoryId, plotId]
  );
  return rows;
}

const PASSPORT_SELECT = `
  SELECT
    p.id AS plot_id,
    p.farmer_id,
    p.plot_code,
    p.area_acres,
    p.sugarcane_variety,
    DATE_FORMAT(p.planting_date, '%Y-%m-%d') AS planting_date,
    p.estimated_yield_kg AS plot_estimated_yield_kg,
    p.crop_status AS plot_crop_status,
    f.name AS farmer_name,
    f.village AS farmer_village,
    f.contact_number AS farmer_contact,
    li.id AS inspection_id,
    DATE_FORMAT(li.inspection_date, '%Y-%m-%d') AS inspection_date,
    li.crop_health,
    li.brix,
    li.estimated_yield_kg AS inspected_yield_kg,
    DATE_FORMAT(li.estimated_ready_date, '%Y-%m-%d') AS estimated_ready_date,
    DATE_FORMAT(li.recommended_window_start, '%Y-%m-%d') AS recommended_window_start,
    DATE_FORMAT(li.recommended_window_end, '%Y-%m-%d') AS recommended_window_end,
    li.verified_status,
    li.observations,
    u.name AS officer_name
  FROM plots p
  INNER JOIN farmers f ON f.id = p.farmer_id AND f.factory_id = p.factory_id
  LEFT JOIN plot_inspections li ON li.id = (
    SELECT pi.id
    FROM plot_inspections pi
    WHERE pi.plot_id = p.id AND pi.factory_id = p.factory_id
    ORDER BY pi.inspection_date DESC, pi.id DESC
    LIMIT 1
  )
  LEFT JOIN users u ON u.id = li.officer_id
`;

async function findAllPlotPassports(factoryId, filters = {}) {
  const conditions = ['p.factory_id = ?'];
  const params = [factoryId];

  if (filters.village) {
    conditions.push('f.village = ?');
    params.push(filters.village);
  }
  if (filters.variety) {
    conditions.push('p.sugarcane_variety = ?');
    params.push(filters.variety);
  }

  const [rows] = await pool.query(
    `${PASSPORT_SELECT}
     WHERE ${conditions.join(' AND ')}
     ORDER BY p.id DESC`,
    params
  );
  return rows;
}

async function findPlotPassportById(factoryId, plotId) {
  const [rows] = await pool.query(
    `${PASSPORT_SELECT}
     WHERE p.factory_id = ? AND p.id = ?
     LIMIT 1`,
    [factoryId, plotId]
  );
  return rows[0] || null;
}

async function findFarmerPlotPassports(factoryId, userId) {
  const [rows] = await pool.query(
    `${PASSPORT_SELECT}
     WHERE p.factory_id = ? AND f.user_id = ?
     ORDER BY p.id DESC`,
    [factoryId, userId]
  );
  return rows;
}

module.exports = {
  findRulesByFactory,
  upsertRule,
  insertInspection,
  updatePlotCropStatus,
  findInspectionsByPlot,
  findAllPlotPassports,
  findPlotPassportById,
  findFarmerPlotPassports,
};
