const express = require('express');
const plotController = require('../controllers/plotController');
const { authenticate, authorizeRoles, requireFactoryContext } = require('../middleware/auth');
const { ROLES } = require('../services/authService');

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  plotController.createPlot
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  plotController.updatePlot
);

module.exports = router;
