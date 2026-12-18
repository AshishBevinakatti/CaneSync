const express = require('express');
const reschedulingController = require('../controllers/reschedulingController');
const { authenticate, authorizeRoles, requireFactoryContext } = require('../middleware/auth');
const { ROLES } = require('../services/authService');

const incidentRouter = express.Router();

incidentRouter.post(
  '/simulate-demo',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  reschedulingController.simulateDemo
);

incidentRouter.post(
  '/',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER, ROLES.HARVESTING_CONTRACTOR, ROLES.FARMER),
  requireFactoryContext,
  reschedulingController.createIncident
);

incidentRouter.get(
  '/',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  reschedulingController.listIncidents
);

incidentRouter.get(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  reschedulingController.getIncidentById
);

incidentRouter.get(
  '/:id/impact',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  reschedulingController.getIncidentImpact
);

incidentRouter.post(
  '/:id/generate-proposals',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  reschedulingController.generateProposals
);

incidentRouter.get(
  '/:id/proposals',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  reschedulingController.listIncidentProposals
);

incidentRouter.post(
  '/:id/resolve',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  reschedulingController.resolveIncident
);

const proposalRouter = express.Router();

proposalRouter.get(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  reschedulingController.getProposalById
);

proposalRouter.post(
  '/:id/approve',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  reschedulingController.approveProposal
);

proposalRouter.post(
  '/:id/apply',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  reschedulingController.applyProposal
);

proposalRouter.post(
  '/:id/reject',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER),
  requireFactoryContext,
  reschedulingController.rejectProposal
);

module.exports = {
  incidentRouter,
  proposalRouter,
};
