const gisService = require('../services/gisService');
const analyticsService = require('../services/analyticsService');
const supplyProjectionService = require('../services/supplyProjectionService');
const { sendSuccess } = require('../utils/response');

async function getGisMap(req, res, next) {
  try {
    const data = await gisService.getFactoryMapData(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'GIS map data retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getGisVillages(req, res, next) {
  try {
    const data = await gisService.getVillageSupplySummary(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Village supply summary retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getHarvestPools(req, res, next) {
  try {
    const data = await gisService.generateHarvestPools(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Village harvest pool recommendations generated', data);
  } catch (error) {
    return next(error);
  }
}

async function updatePlotCoordinates(req, res, next) {
  try {
    const data = await gisService.setPlotCoordinates(req.user, req.params.plotId, req.body || {});
    return sendSuccess(res, 200, 'Plot coordinates updated', data);
  } catch (error) {
    return next(error);
  }
}

async function getAnalyticsSummary(req, res, next) {
  try {
    const data = await analyticsService.getAnalyticsSummary(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Supply analytics summary retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getCrushingAnalytics(req, res, next) {
  try {
    const data = await analyticsService.getDailyCrushingAnalytics(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Daily crushing analytics retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getDeliveryAnalytics(req, res, next) {
  try {
    const data = await analyticsService.getDeliveryAnalytics(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Delivery fulfillment analytics retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getShortageTrends(req, res, next) {
  try {
    const data = await analyticsService.getShortageTrends(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Supply shortage trends retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getCutToCrushAnalytics(req, res, next) {
  try {
    const data = await analyticsService.getCutToCrushAnalytics(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Cut-to-crush analytics retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getFairnessAnalytics(req, res, next) {
  try {
    const data = await analyticsService.getFairnessAnalytics(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Farmer fairness analytics retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getResourceAnalytics(req, res, next) {
  try {
    const data = await analyticsService.getResourceUtilization(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Resource utilization analytics retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getVillageAnalytics(req, res, next) {
  try {
    const data = await analyticsService.getVillageAllocationAnalytics(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Village allocation analytics retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getSupplyProjection(req, res, next) {
  try {
    const planningDate = req.query.planningDate || new Date().toISOString().slice(0, 10);
    const data = await supplyProjectionService.generateSevenDayProjection(req.user.factoryId, planningDate);
    return sendSuccess(res, 200, 'Seven-day supply projection generated', data);
  } catch (error) {
    return next(error);
  }
}

async function getAnalyticsSettings(req, res, next) {
  try {
    const data = await analyticsService.getSettings(req.user.factoryId);
    return sendSuccess(res, 200, 'Analytics settings retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function updateAnalyticsSettings(req, res, next) {
  try {
    const data = await analyticsService.updateSettings(req.user.factoryId, req.user.id, req.body || {});
    return sendSuccess(res, 200, 'Analytics settings updated', data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getGisMap,
  getGisVillages,
  getHarvestPools,
  updatePlotCoordinates,
  getAnalyticsSummary,
  getCrushingAnalytics,
  getDeliveryAnalytics,
  getShortageTrends,
  getCutToCrushAnalytics,
  getFairnessAnalytics,
  getResourceAnalytics,
  getVillageAnalytics,
  getSupplyProjection,
  getAnalyticsSettings,
  updateAnalyticsSettings,
};