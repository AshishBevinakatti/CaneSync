const express = require('express');
const resourceController = require('../controllers/resourceController');
const { authenticate, authorizeRoles, requireFactoryContext } = require('../middleware/auth');
const { ROLES } = require('../services/authService');

const router = express.Router();

router.get(
  '/my-assigned',
  authenticate,
  authorizeRoles(ROLES.HARVESTING_CONTRACTOR),
  requireFactoryContext,
  resourceController.getMyAssigned
);

router.get(
  '/dashboard',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  resourceController.getDashboard
);

router.put(
  '/demand',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  resourceController.saveDemand
);

router.post(
  '/deliveries',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  resourceController.createDelivery
);

router.patch(
  '/deliveries/:id/status',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  resourceController.updateDeliveryStatus
);

router.post(
  '/crews',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  resourceController.createCrew
);

router.patch(
  '/crews/:id/availability',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.HARVESTING_CONTRACTOR),
  requireFactoryContext,
  resourceController.updateCrewAvailability
);

router.post(
  '/vehicles',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  resourceController.createVehicle
);

router.patch(
  '/vehicles/:id/availability',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.HARVESTING_CONTRACTOR),
  requireFactoryContext,
  resourceController.updateVehicleAvailability
);

router.post(
  '/slots',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  resourceController.createSlot
);

router.patch(
  '/slots/:id/status',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  resourceController.updateSlotStatus
);

module.exports = router;
