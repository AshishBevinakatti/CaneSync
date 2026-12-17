const fairnessService = require('../services/fairnessService');
const { sendSuccess } = require('../utils/response');

async function getSummary(req, res, next) {
  try {
    const data = await fairnessService.getFairnessSummary(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Fairness summary loaded', data);
  } catch (error) {
    return next(error);
  }
}

async function getFarmers(req, res, next) {
  try {
    const data = await fairnessService.getFarmersFairness(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Farmer fairness metrics retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getFarmerDetails(req, res, next) {
  try {
    const data = await fairnessService.getFarmerFairnessDetails(
      req.user.factoryId,
      req.params.id,
      req.query || {}
    );
    return sendSuccess(res, 200, 'Farmer fairness breakdown retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getSettings(req, res, next) {
  try {
    const data = await fairnessService.getFairnessSettings(req.user.factoryId);
    return sendSuccess(res, 200, 'Fairness settings retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function updateSettings(req, res, next) {
  try {
    const data = await fairnessService.updateFairnessSettings(
      req.user.factoryId,
      req.user.id,
      req.body || {}
    );
    return sendSuccess(res, 200, 'Fairness settings saved', data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getSummary,
  getFarmers,
  getFarmerDetails,
  getSettings,
  updateSettings,
};