const express = require('express');
const farmerController = require('../controllers/farmerController');
const { authenticate, authorizeRoles, requireFactoryContext } = require('../middleware/auth');
const { ROLES } = require('../services/authService');

const router = express.Router();

router.get(
  '/me',
  authenticate,
  authorizeRoles(ROLES.FARMER),
  requireFactoryContext,
  farmerController.getMyCrops
);

router.get(
  '/user-accounts',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  farmerController.listFarmerUserAccounts
);

router.get(
  '/',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  farmerController.listFarmers
);

router.post(
  '/',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  farmerController.createFarmer
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.FACTORY_MANAGER, ROLES.FIELD_OFFICER),
  requireFactoryContext,
  farmerController.updateFarmer
);

module.exports = router;
