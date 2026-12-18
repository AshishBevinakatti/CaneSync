const express = require('express');
const maturityController = require('../controllers/maturityController');
const { authenticate, authorizeRoles, requireFactoryContext } = require('../middleware/auth');
const { ROLES } = require('../services/authService');

const router = express.Router();

router.get(
  '/my-passports',
  authenticate,
  authorizeRoles(ROLES.FARMER),
  requireFactoryContext,
  maturityController.getMyPassports
);

router.get(
  '/dashboard',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  maturityController.getDashboard
);

router.get(
  '/rules',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  maturityController.getRules
);

router.post(
  '/rules',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  maturityController.saveRule
);

router.get(
  '/plots/:plotId',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  maturityController.getPlotPassport
);

router.post(
  '/plots/:plotId/inspections',
  authenticate,
  authorizeRoles(ROLES.FIELD_OFFICER, ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  maturityController.createInspection
);

module.exports = router;
