const batchTrackingService = require('../services/batchTrackingService');
const { sendSuccess } = require('../utils/response');

async function createBatch(req, res, next) {
  try {
    const data = await batchTrackingService.createBatch(req.user, req.body || {});
    return sendSuccess(res, 201, 'Sugarcane batch created', data);
  } catch (error) {
    return next(error);
  }
}

async function listBatches(req, res, next) {
  try {
    const data = await batchTrackingService.listBatches(req.user, req.query || {});
    return sendSuccess(res, 200, 'Sugarcane batches retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getBatchById(req, res, next) {
  try {
    const data = await batchTrackingService.getBatchDetails(req.user, req.params.id);
    return sendSuccess(res, 200, 'Sugarcane batch details retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function updateBatchStage(req, res, next) {
  try {
    const data = await batchTrackingService.updateBatchStage(req.user, req.params.id, req.body || {});
    return sendSuccess(res, 200, 'Batch stage updated', data);
  } catch (error) {
    return next(error);
  }
}

async function getBatchHistory(req, res, next) {
  try {
    const data = await batchTrackingService.getBatchHistory(req.user, req.params.id);
    return sendSuccess(res, 200, 'Batch event history retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function weighBatch(req, res, next) {
  try {
    const data = await batchTrackingService.weighBatch(req.user, req.params.id, req.body || {});
    return sendSuccess(res, 200, 'Batch weighed and inventory updated', data);
  } catch (error) {
    return next(error);
  }
}

async function crushBatch(req, res, next) {
  try {
    const data = await batchTrackingService.crushBatch(req.user, req.params.id, req.body || {});
    return sendSuccess(res, 200, 'Batch crushing completed', data);
  } catch (error) {
    return next(error);
  }
}

async function getBatchSummary(req, res, next) {
  try {
    const data = await batchTrackingService.getBatchSummary(req.user.factoryId);
    return sendSuccess(res, 200, 'Cut-to-crush summary retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getUrgentBatches(req, res, next) {
  try {
    const data = await batchTrackingService.getUrgentBatches(req.user.factoryId);
    return sendSuccess(res, 200, 'Urgent EDF batch queue retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getBatchAlerts(req, res, next) {
  try {
    const data = await batchTrackingService.getBatchAlerts(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Batch delay alerts retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getReconciliationReport(req, res, next) {
  try {
    const data = await batchTrackingService.getReconciliationReport(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Quantity reconciliation report retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getSettings(req, res, next) {
  try {
    const data = await batchTrackingService.getSettings(req.user.factoryId);
    return sendSuccess(res, 200, 'Batch tracking settings retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function updateSettings(req, res, next) {
  try {
    const data = await batchTrackingService.updateSettings(req.user.factoryId, req.user.id, req.body || {});
    return sendSuccess(res, 200, 'Batch tracking settings updated', data);
  } catch (error) {
    return next(error);
  }
}

async function getFarmerOwnBatches(req, res, next) {
  try {
    const data = await batchTrackingService.getFarmerOwnBatches(req.user);
    return sendSuccess(res, 200, 'Farmer sugarcane batches retrieved', data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createBatch,
  listBatches,
  getBatchById,
  updateBatchStage,
  getBatchHistory,
  weighBatch,
  crushBatch,
  getBatchSummary,
  getUrgentBatches,
  getBatchAlerts,
  getReconciliationReport,
  getSettings,
  updateSettings,
  getFarmerOwnBatches,
};