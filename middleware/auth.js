const jwt = require('jsonwebtoken');
const env = require('../config/env');
const userModel = require('../models/userModel');
const { formatSessionUser } = require('../services/authService');
const AppError = require('../utils/appError');

async function authenticate(req, _res, next) {
  try {
    const token = req.cookies ? req.cookies[env.jwt.cookieName] : null;
    if (!token) {
      return next(new AppError('Authentication required', 401));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwt.secret);
    } catch (_error) {
      return next(new AppError('Invalid or expired session', 401));
    }

    const user = await userModel.findById(decoded.sub);
    if (!user || !user.is_active) {
      return next(new AppError('User account is not active', 401));
    }

    if (user.factory_id !== null && user.factory_status !== 'active') {
      return next(new AppError('Assigned factory is inactive', 403));
    }

    req.user = formatSessionUser(user);
    return next();
  } catch (error) {
    return next(error);
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }

    return next();
  };
}

// Enforce factory isolation using only the authenticated session's factoryId
function requireFactoryContext(req, _res, next) {
  if (!req.user || !req.user.factoryId) {
    return next(new AppError('Active factory membership required', 403));
  }

  const sessionFactoryId = String(req.user.factoryId);
  const suppliedFactoryId =
    (req.body && (req.body.factoryId ?? req.body.factory_id)) ??
    (req.query && (req.query.factoryId ?? req.query.factory_id)) ??
    (req.params && (req.params.factoryId ?? req.params.factory_id));

  if (suppliedFactoryId !== undefined && suppliedFactoryId !== null && String(suppliedFactoryId) !== sessionFactoryId) {
    return next(new AppError('Cross-tenant factory access is forbidden', 403));
  }

  return next();
}

module.exports = {
  authenticate,
  authorizeRoles,
  requireFactoryContext,
};
