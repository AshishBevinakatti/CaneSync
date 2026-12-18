const express = require('express');
const healthRoutes = require('./healthRoutes');
const authRoutes = require('./authRoutes');
const factoryRoutes = require('./factoryRoutes');
const farmerRoutes = require('./farmerRoutes');
const plotRoutes = require('./plotRoutes');
const maturityRoutes = require('./maturityRoutes');
const resourceRoutes = require('./resourceRoutes');
const scheduleRoutes = require('./scheduleRoutes');
const fairnessRoutes = require('./fairnessRoutes');
const {
  harvestJobsRouter,
  operationsSummaryRouter,
  farmerScheduleRouter,
  contractorJobsRouter,
  notificationsRouter,
} = require('./operationsRoutes');
const { incidentRouter, proposalRouter } = require('./incidentRoutes');
const { batchesRouter, batchSettingsRouter } = require('./batchRoutes');
const simulationRoutes = require('./simulationRoutes');
const { gisRouter, analyticsRouter } = require('./analyticsRoutes');
const autopilotRoutes = require('./autopilotRoutes');
const districtRoutes = require('./districtRoutes');
const voiceRoutes = require('./voiceRoutes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/factories', factoryRoutes);
router.use('/farmers', farmerRoutes);
router.use('/plots', plotRoutes);
router.use('/maturity', maturityRoutes);
router.use('/resources', resourceRoutes);
router.use('/schedules', scheduleRoutes);
router.use('/fairness', fairnessRoutes);
router.use('/harvest-jobs', harvestJobsRouter);
router.use('/operations', operationsSummaryRouter);
router.use('/farmer', farmerScheduleRouter);
router.use('/contractor', contractorJobsRouter);
router.use('/notifications', notificationsRouter);
router.use('/incidents', incidentRouter);
router.use('/reschedule-proposals', proposalRouter);
router.use('/batches', batchesRouter);
router.use('/batch-tracking', batchSettingsRouter);
router.use('/simulation', simulationRoutes);
router.use('/gis', gisRouter);
router.use('/analytics', analyticsRouter);
router.use('/autopilot', autopilotRoutes);
router.use('/district', districtRoutes);
router.use('/voice', voiceRoutes);

module.exports = router;
