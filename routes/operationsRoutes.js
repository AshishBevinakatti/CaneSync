const express = require('express');
const operationsController = require('../controllers/operationsController');
const batchTrackingController = require('../controllers/batchTrackingController');
const { authenticate, authorizeRoles, requireFactoryContext } = require('../middleware/auth');
const { ROLES, FACTORY_SCOPED_ROLES } = require('../services/authService');

const harvestJobsRouter = express.Router();
harvestJobsRouter.get(
  '/',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  operationsController.listJobs
);
harvestJobsRouter.get(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER, ROLES.HARVESTING_CONTRACTOR, ROLES.FARMER),
  requireFactoryContext,
  operationsController.getJobById
);
harvestJobsRouter.post(
  '/:id/status',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER, ROLES.HARVESTING_CONTRACTOR),
  requireFactoryContext,
  operationsController.updateJobStatus
);
harvestJobsRouter.post(
  '/:id/issues',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER, ROLES.HARVESTING_CONTRACTOR, ROLES.FARMER),
  requireFactoryContext,
  operationsController.reportJobIssue
);

const operationsSummaryRouter = express.Router();
operationsSummaryRouter.get(
  '/summary',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  operationsController.getOperationsSummary
);
operationsSummaryRouter.post(
  '/issues',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  operationsController.reportGeneralIssue
);

const farmerScheduleRouter = express.Router();
farmerScheduleRouter.get(
  '/my-schedules',
  authenticate,
  authorizeRoles(ROLES.FARMER),
  requireFactoryContext,
  operationsController.getFarmerSchedules
);
farmerScheduleRouter.post(
  '/my-schedules/:id/acknowledge',
  authenticate,
  authorizeRoles(ROLES.FARMER),
  requireFactoryContext,
  operationsController.acknowledgeFarmerSchedule
);
farmerScheduleRouter.get(
  '/my-batches',
  authenticate,
  authorizeRoles(ROLES.FARMER),
  requireFactoryContext,
  batchTrackingController.getFarmerOwnBatches
);

const contractorJobsRouter = express.Router();
contractorJobsRouter.get(
  '/my-jobs',
  authenticate,
  authorizeRoles(ROLES.HARVESTING_CONTRACTOR),
  requireFactoryContext,
  operationsController.getContractorJobs
);

const notificationsRouter = express.Router();
notificationsRouter.get(
  '/',
  authenticate,
  authorizeRoles(...FACTORY_SCOPED_ROLES),
  requireFactoryContext,
  operationsController.listNotifications
);
notificationsRouter.put(
  '/:id/read',
  authenticate,
  authorizeRoles(...FACTORY_SCOPED_ROLES),
  requireFactoryContext,
  operationsController.markNotificationRead
);

module.exports = {
  harvestJobsRouter,
  operationsSummaryRouter,
  farmerScheduleRouter,
  contractorJobsRouter,
  notificationsRouter,
};
