const { pool } = require('../config/db');

async function createFactory(connection, { name, location, timezone }) {
  const [result] = await connection.query(
    `INSERT INTO factories (name, location, timezone, status)
     VALUES (?, ?, ?, 'active')`,
    [name, location, timezone]
  );
  return result.insertId;
}

async function findAllFactories() {
  const [rows] = await pool.query(
    `SELECT
       f.id,
       f.name,
       f.location,
       f.timezone,
       f.status,
       f.created_at,
       COUNT(u.id) AS user_count
     FROM factories f
     LEFT JOIN users u ON u.factory_id = f.id
     GROUP BY f.id
     ORDER BY f.id DESC`
  );
  return rows;
}

async function findFactoryById(factoryId) {
  const [rows] = await pool.query(
    `SELECT id, name, location, timezone, status, created_at
     FROM factories
     WHERE id = ?
     LIMIT 1`,
    [factoryId]
  );
  return rows[0] || null;
}

module.exports = {
  createFactory,
  findAllFactories,
  findFactoryById,
};