const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const userModel = require('../models/userModel');
const AppError = require('../utils/appError');

const ROLES = {
  PLATFORM_ADMIN: 'platform_admin',
  FACTORY_MANAGER: 'factory_manager',
  FIELD_OFFICER: 'field_officer',
  FARMER: 'farmer',
  HARVESTING_CONTRACTOR: 'harvesting_contractor',
  DISTRICT_OFFICER: 'district_officer',
};

const FACTORY_SCOPED_ROLES = [
  ROLES.FACTORY_MANAGER,
  ROLES.FIELD_OFFICER,
  ROLES.FARMER,
  ROLES.HARVESTING_CONTRACTOR,
];

const ROLE_DASHBOARDS = {
  [ROLES.PLATFORM_ADMIN]: '/platform',
  [ROLES.FACTORY_MANAGER]: '/manager',
  [ROLES.FIELD_OFFICER]: '/officer',
  [ROLES.FARMER]: '/farmer',
  [ROLES.HARVESTING_CONTRACTOR]: '/contractor',
  [ROLES.DISTRICT_OFFICER]: '/district',
};

function formatSessionUser(user) {
  return {
    id: user.id,
    name: user.name,
    login: user.login,
    role: user.role,
    factoryId: user.factory_id,
    factoryName: user.factory_name || null,
    factoryLocation: user.factory_location || null,
    factoryTimezone: user.factory_timezone || null,
    dashboardPath: ROLE_DASHBOARDS[user.role] || '/login',
  };
}

async function loginWithCredentials(login, password) {
  if (!login || typeof login !== 'string' || !password || typeof password !== 'string') {
    throw new AppError('Login and password are required', 400);
  }

  const trimmedLogin = login.trim();
  if (!trimmedLogin) {
    throw new AppError('Login and password are required', 400);
  }

  const user = await userModel.findByLogin(trimmedLogin);
  if (!user) {
    throw new AppError('Invalid login or password', 401);
  }

  const passwordMatches = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatches) {
    throw new AppError('Invalid login or password', 401);
  }

  if (!user.is_active) {
    throw new AppError('User account is inactive', 403);
  }

  if (user.factory_id !== null && user.factory_status !== 'active') {
    throw new AppError('Assigned factory is inactive', 403);
  }

  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
      factoryId: user.factory_id,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );

  return {
    token,
    user: formatSessionUser(user),
  };
}

module.exports = {
  ROLES,
  FACTORY_SCOPED_ROLES,
  ROLE_DASHBOARDS,
  formatSessionUser,
  loginWithCredentials,
};