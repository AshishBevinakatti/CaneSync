const districtService = require('../services/districtService');
const { sendSuccess } = require('../utils/response');

async function getOverview(req, res, next) {
  try {
    const data = await districtService.getDistrictOverview(req.user, req.query || {});
    return sendSuccess(res, 200, 'District overview and factory comparison retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getAnalytics(req, res, next) {
  try {
    const data = await districtService.getDistrictAnalytics(req.user, req.query || {});
    return sendSuccess(res, 200, 'District analytics retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getMap(req, res, next) {
  try {
    const data = await districtService.getDistrictMap(req.user, req.query || {});
    return sendSuccess(res, 200, 'District GIS map data retrieved', data);
  } catch (error) {
    return next(error);
  }
}

async function getDisruptions(req, res, next) {
  try {
    const data = await districtService.getDistrictDisruptions(req.user, req.query || {});
    return sendSuccess(res, 200, 'District disruption summary retrieved', data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getOverview,
  getAnalytics,
  getMap,
  getDisruptions,
};