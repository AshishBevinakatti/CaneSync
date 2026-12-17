const express = require('express');
const factoryController = require('../controllers/factoryController');
const { authenticate, authorizeRoles, requireFactoryContext } = require('../middleware/auth');
const { ROLES, FACTORY_SCOPED_ROLES } = require('../services/authService');

const router = express.Router();

router.get(
  '/',
  authenticate,
  authorizeRoles(ROLES.PLATFORM_ADMIN),
  factoryController.listFactories
);

router.post(
  '/',
  authenticate,
  authorizeRoles(ROLES.PLATFORM_ADMIN),
  factoryController.registerFactory
);

router.post(
  '/district-officers',
  authenticate,
  authorizeRoles(ROLES.PLATFORM_ADMIN),
  factoryController.createDistrictOfficer
);

router.get(
  '/current',
  authenticate,
  authorizeRoles(...FACTORY_SCOPED_ROLES),
  requireFactoryContext,
  factoryController.getCurrentFactory
);

router.get(
  '/current/users',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  factoryController.listCurrentFactoryUsers
);

router.post(
  '/current/users',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  factoryController.createCurrentFactoryUser
);

module.exports = router;