const healthService = require('../services/healthService');
const { sendSuccess } = require('../utils/response');

async function getHealth(req, res, next) {
  try {
    const result = await healthService.getHealthStatus();

    if (!result.healthy) {
      return res.status(503).json({
        success: false,
        message: 'CaneSync service is degraded: database unavailable',
        data: result.payload,
      });
    }

    return sendSuccess(res, 200, 'CaneSync service is healthy', result.payload);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getHealth,
};
