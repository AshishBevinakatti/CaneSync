const { pool } = require('../config/db');

async function findByLogin(login) {
  const [rows] = await pool.query(
    `SELECT
       u.id,
       u.factory_id,
       u.name,
       u.login,
       u.password_hash,
       u.role,
       u.is_active,
       f.name AS factory_name,
       f.location AS factory_location,
       f.timezone AS factory_timezone,
       f.status AS factory_status
     FROM users u
     LEFT JOIN factories f ON f.id = u.factory_id
     WHERE u.login = ?
     LIMIT 1`,
    [login]
  );
  return rows[0] || null;
}

async function findById(userId) {
  const [rows] = await pool.query(
    `SELECT
       u.id,
       u.factory_id,
       u.name,
       u.login,
       u.role,
       u.is_active,
       u.created_at,
       f.name AS factory_name,
       f.location AS factory_location,
       f.timezone AS factory_timezone,
       f.status AS factory_status
     FROM users u
     LEFT JOIN factories f ON f.id = u.factory_id
     WHERE u.id = ?
     LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

async function createUser(connection, { factoryId, name, login, passwordHash, role }) {
  const [result] = await connection.query(
    `INSERT INTO users (factory_id, name, login, password_hash, role, is_active)
     VALUES (?, ?, ?, ?, ?, 1)`,
    [factoryId, name, login, passwordHash, role]
  );
  return result.insertId;
}

async function findUsersByFactory(factoryId) {
  const [rows] = await pool.query(
    `SELECT id, factory_id, name, login, role, is_active, created_at
     FROM users
     WHERE factory_id = ?
     ORDER BY id DESC`,
    [factoryId]
  );
  return rows;
}

async function findDistrictOfficers() {
  const [rows] = await pool.query(
    `SELECT id, name, login, role, is_active, created_at
     FROM users
     WHERE role = 'district_officer'
     ORDER BY id DESC`
  );
  return rows;
}

module.exports = {
  findByLogin,
  findById,
  createUser,
  findUsersByFactory,
  findDistrictOfficers,
};