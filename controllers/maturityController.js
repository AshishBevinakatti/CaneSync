const maturityService = require('../services/maturityService');
const { sendSuccess } = require('../utils/response');

async function getDashboard(req, res, next) {
  try {
    const data = await maturityService.getMaturityDashboard(req.user.factoryId, req.query);
    return sendSuccess(res, 200, 'Maturity dashboard loaded', data);
  } catch (error) {
    return next(error);
  }
}

async function getPlotPassport(req, res, next) {
  try {
    const data = await maturityService.getPlotMaturityPassport(
      req.user.factoryId,
      req.params.plotId
    );
    return sendSuccess(res, 200, 'Plot maturity passport retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function createInspection(req, res, next) {
  try {
    const data = await maturityService.recordInspection(
      req.user.factoryId,
      req.user.id,
      req.params.plotId,
      req.body || {}
    );
    return sendSuccess(res, 201, 'Field inspection recorded', data);
  } catch (error) {
    return next(error);
  }
}

async function getRules(req, res, next) {
  try {
    const data = await maturityService.getRulesForFactory(req.user.factoryId);
    return sendSuccess(res, 200, 'Maturity rules retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function saveRule(req, res, next) {
  try {
    const rules = await maturityService.saveMaturityRule(
      req.user.factoryId,
      req.user.id,
      req.body || {}
    );
    return sendSuccess(res, 200, 'Crop maturity rule saved', { rules });
  } catch (error) {
    return next(error);
  }
}

async function getMyPassports(req, res, next) {
  try {
    const passports = await maturityService.getFarmerOwnPassports(
      req.user.factoryId,
      req.user.id
    );
    return sendSuccess(res, 200, 'Own crop maturity passports retrieved', { passports });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getDashboard,
  getPlotPassport,
  createInspection,
  getRules,
  saveRule,
  getMyPassports,
};