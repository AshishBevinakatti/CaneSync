const express = require('express');
const scheduleController = require('../controllers/scheduleController');
const { authenticate, authorizeRoles, requireFactoryContext } = require('../middleware/auth');
const { ROLES } = require('../services/authService');

const router = express.Router();

router.post(
  '/generate',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  scheduleController.generateSchedule
);

router.get(
  '/',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  scheduleController.listSchedules
);

router.get(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  scheduleController.getScheduleById
);

router.put(
  '/:id/draft',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  scheduleController.updateDraft
);

router.post(
  '/:id/regenerate',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  scheduleController.regenerateDraft
);

router.post(
  '/:id/validate',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  scheduleController.validateSchedule
);

router.post(
  '/:id/approve',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  scheduleController.approveSchedule
);

router.post(
  '/:id/publish',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  scheduleController.publishSchedule
);

router.post(
  '/:id/cancel',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  scheduleController.cancelSchedule
);

router.get(
  '/:id/versions',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  scheduleController.getVersions
);

router.get(
  '/:id/history',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  scheduleController.getHistory
);

module.exports = router;
