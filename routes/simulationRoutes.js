const express = require('express');
const simulationController = require('../controllers/simulationController');
const { authenticate, authorizeRoles, requireFactoryContext } = require('../middleware/auth');
const { ROLES } = require('../services/authService');

const router = express.Router();

router.use(authenticate, authorizeRoles(ROLES.FACTORY_MANAGER), requireFactoryContext);

router.get('/snapshot', simulationController.getSnapshot);
router.post('/run', simulationController.runSimulation);
router.post('/sensitivity', simulationController.runSensitivity);
router.post('/scenarios', simulationController.createScenario);
router.get('/scenarios', simulationController.listScenarios);
router.get('/scenarios/:id', simulationController.getScenarioById);
router.put('/scenarios/:id', simulationController.updateScenario);
router.delete('/scenarios/:id', simulationController.deleteScenario);
router.post('/compare', simulationController.compareScenarios);

module.exports = router;
