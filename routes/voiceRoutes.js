const express = require('express');
const voiceController = require('../controllers/voiceController');
const { authenticate, authorizeRoles, requireFactoryContext } = require('../middleware/auth');
const { ROLES } = require('../services/authService');

const router = express.Router();

// Sarvam telephony webhook & On-Start context lookup (protected via optional VOICE_WEBHOOK_SECRET)
router.post('/webhook', voiceController.webhook);
router.get('/context', voiceController.contextLookup);
router.post('/context', voiceController.contextLookup);

// Authenticated Factory Manager voice confirmation routes
router.use(authenticate, authorizeRoles(ROLES.FACTORY_MANAGER), requireFactoryContext);

router.get('/targets', voiceController.getTargets);
router.post('/call/farmer/:jobId', voiceController.callFarmer);
router.post('/call/driver/:jobId', voiceController.callDriver);
router.get('/calls', voiceController.listCalls);
router.post('/calls/sync', voiceController.syncCalls);
router.get('/calls/:id', voiceController.getCallById);
router.post('/calls/:id/retry', voiceController.retryCall);
router.post('/demo/calls/:id/turn', voiceController.demoTurn);
router.post('/demo/tts', voiceController.demoTts);
router.post('/demo/stt', express.json({ limit: '6mb' }), voiceController.demoStt);

module.exports = router;
