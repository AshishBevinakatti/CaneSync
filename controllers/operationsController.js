const operationsService = require('../services/operationsService');
const { sendSuccess } = require('../utils/response');

async function listJobs(req, res, next) {
  try {
    const data = await operationsService.listHarvestJobs(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Harvesting jobs retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getJobById(req, res, next) {
  try {
    const data = await operationsService.getHarvestJobDetails(req.user, req.params.id);
    return sendSuccess(res, 200, 'Harvesting job retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function updateJobStatus(req, res, next) {
  try {
    const data = await operationsService.updateJobStatus(req.user, req.params.id, req.body || {});
    return sendSuccess(res, 200, 'Harvesting job status updated', data);
  } catch (error) {
    return next(error);
  }
}

async function reportJobIssue(req, res, next) {
  try {
    const data = await operationsService.recordOperationalIssue(req.user, req.params.id, req.body || {});
    return sendSuccess(res, 201, 'Operational issue reported', data);
  } catch (error) {
    return next(error);
  }
}

async function reportGeneralIssue(req, res, next) {
  try {
    const data = await operationsService.recordOperationalIssue(req.user, null, req.body || {});
    return sendSuccess(res, 201, 'Operational issue reported', data);
  } catch (error) {
    return next(error);
  }
}

async function getOperationsSummary(req, res, next) {
  try {
    const data = await operationsService.getOperationsSummary(req.user.factoryId, req.query || {});
    return sendSuccess(res, 200, 'Harvest operations summary loaded', data);
  } catch (error) {
    return next(error);
  }
}

async function getFarmerSchedules(req, res, next) {
  try {
    const data = await operationsService.getFarmerMySchedules(req.user.factoryId, req.user.id);
    return sendSuccess(res, 200, 'Farmer harvest schedules retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function acknowledgeFarmerSchedule(req, res, next) {
  try {
    const data = await operationsService.acknowledgeFarmerAssignment(req.user, req.params.id);
    return sendSuccess(res, 200, 'Harvest assignment acknowledged', data);
  } catch (error) {
    return next(error);
  }
}

async function getContractorJobs(req, res, next) {
  try {
    const data = await operationsService.getContractorMyJobs(req.user.factoryId, req.user.id);
    return sendSuccess(res, 200, 'Contractor harvesting jobs retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function listNotifications(req, res, next) {
  try {
    const data = await operationsService.getMyNotifications(req.user.factoryId, req.user.id);
    return sendSuccess(res, 200, 'Notifications retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    const data = await operationsService.markMyNotificationRead(
      req.user.factoryId,
      req.user.id,
      req.params.id
    );
    return sendSuccess(res, 200, 'Notification marked as read', data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listJobs,
  getJobById,
  updateJobStatus,
  reportJobIssue,
  reportGeneralIssue,
  getOperationsSummary,
  getFarmerSchedules,
  acknowledgeFarmerSchedule,
  getContractorJobs,
  listNotifications,
  markNotificationRead,
};