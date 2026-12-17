const autopilotService = require('../services/autopilotService');
const { sendSuccess } = require('../utils/response');

async function getIssues(req, res, next) {
  try {
    const data = await autopilotService.listDetectedIssues(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Detected operational issues and supply warnings retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function analyze(req, res, next) {
  try {
    const data = await autopilotService.analyzeIssue(req.user, req.body || {});
    return sendSuccess(res, 200, 'Autopilot analysis completed', data);
  } catch (error) {
    return next(error);
  }
}

async function getHistory(req, res, next) {
  try {
    const data = await autopilotService.listAutopilotHistory(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Autopilot history retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getRunById(req, res, next) {
  try {
    const data = await autopilotService.getAutopilotRunDetails(req.user.factoryId, req.params.id);
    return sendSuccess(res, 200, 'Autopilot run details retrieved', data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getIssues,
  analyze,
  getHistory,
  getRunById,
};