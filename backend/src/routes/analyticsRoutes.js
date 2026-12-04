import { Router } from 'express';
import {
  fetchAnalytics,
  fetchMaintenance,
  downloadReport,
  fetchSettings,
  saveSettings,
} from '../controllers/analyticsController.js';

const router = Router();

router.get('/analytics', fetchAnalytics);
router.get('/maintenance', fetchMaintenance);
router.get('/reports/:type', downloadReport);
router.get('/settings', fetchSettings);
router.put('/settings', saveSettings);

export default router;
