const factoryModel = require('../models/factoryModel');
const userModel = require('../models/userModel');
const factoryService = require('../services/factoryService');
const { sendSuccess } = require('../utils/response');
const AppError = require('../utils/appError');

async function listFactories(_req, res, next) {
  try {
    const [factories, districtOfficers] = await Promise.all([
      factoryModel.findAllFactories(),
      userModel.findDistrictOfficers(),
    ]);
    return sendSuccess(res, 200, 'Factories retrieved', { factories, districtOfficers });
  } catch (error) {
    return next(error);
  }
}

async function registerFactory(req, res, next) {
  try {
    const data = await factoryService.registerFactoryWithManager(req.body || {});
    return sendSuccess(res, 201, 'Factory and initial manager registered', data);
  } catch (error) {
    return next(error);
  }
}

async function createDistrictOfficer(req, res, next) {
  try {
    const officer = await factoryService.createDistrictOfficer(req.body || {});
    return sendSuccess(res, 201, 'Authorized district officer created', { user: officer });
  } catch (error) {
    return next(error);
  }
}

async function getCurrentFactory(req, res, next) {
  try {
    const factory = await factoryModel.findFactoryById(req.user.factoryId);
    if (!factory) {
      return next(new AppError('Factory not found', 404));
    }
    return sendSuccess(res, 200, 'Current factory retrieved', { factory });
  } catch (error) {
    return next(error);
  }
}

async function listCurrentFactoryUsers(req, res, next) {
  try {
    const users = await userModel.findUsersByFactory(req.user.factoryId);
    return sendSuccess(res, 200, 'Factory users retrieved', { users });
  } catch (error) {
    return next(error);
  }
}

async function createCurrentFactoryUser(req, res, next) {
  try {
    const user = await factoryService.createFactoryUser(req.user.factoryId, req.body || {});
    return sendSuccess(res, 201, 'Factory user created', { user });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listFactories,
  registerFactory,
  createDistrictOfficer,
  getCurrentFactory,
  listCurrentFactoryUsers,
  createCurrentFactoryUser,
};