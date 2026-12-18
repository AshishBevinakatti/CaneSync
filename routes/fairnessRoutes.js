const express = require('express');
const fairnessController = require('../controllers/fairnessController');
const { authenticate, authorizeRoles, requireFactoryContext } = require('../middleware/auth');
const { ROLES } = require('../services/authService');

const router = express.Router();

router.get(
  '/summary',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  fairnessController.getSummary
);

router.get(
  '/farmers',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  fairnessController.getFarmers
);

router.get(
  '/farmers/:id',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  fairnessController.getFarmerDetails
);

router.get(
  '/settings',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  fairnessController.getSettings
);

router.put(
  '/settings',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  fairnessController.updateSettings
);

module.exports = router;
