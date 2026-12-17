const farmerModel = require('../models/farmerModel');
const cropService = require('../services/cropService');
const { sendSuccess } = require('../utils/response');

async function listFarmers(req, res, next) {
  try {
    const result = await cropService.listFarmersWithPlots(req.user.factoryId, req.query);
    return sendSuccess(res, 200, 'Farmers retrieved', result);
  } catch (error) {
    return next(error);
  }
}

async function listFarmerUserAccounts(req, res, next) {
  try {
    const accounts = await farmerModel.findFactoryFarmerUsers(req.user.factoryId);
    return sendSuccess(res, 200, 'Farmer login accounts retrieved', { accounts });
  } catch (error) {
    return next(error);
  }
}

async function createFarmer(req, res, next) {
  try {
    const farmer = await cropService.registerFarmer(req.user.factoryId, req.body || {});
    return sendSuccess(res, 201, 'Farmer registered successfully', { farmer });
  } catch (error) {
    return next(error);
  }
}

async function updateFarmer(req, res, next) {
  try {
    const farmer = await cropService.updateFarmerRecord(
      req.user.factoryId,
      req.params.id,
      req.body || {}
    );
    return sendSuccess(res, 200, 'Farmer updated successfully', { farmer });
  } catch (error) {
    return next(error);
  }
}

async function getMyCrops(req, res, next) {
  try {
    const data = await cropService.getMyFarmerProfile(req.user.factoryId, req.user.id);
    return sendSuccess(res, 200, 'Own crop records retrieved', data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listFarmers,
  listFarmerUserAccounts,
  createFarmer,
  updateFarmer,
  getMyCrops,
};
