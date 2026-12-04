import { Router } from 'express';
import {
  getDeviceConfig,
  getEsp32LiveProxy,
  getTwinHealth,
  getLatestSensorData,
  getSensorHistory,
  ingestSensorData,
  pollEsp32Now,
  updateDeviceConfig,
} from '../controllers/sensorController.js';

const router = Router();

router.get('/twin/health', getTwinHealth);
router.get('/config/device', getDeviceConfig);
router.put('/config/device', updateDeviceConfig);

router.get('/esp32/data', getEsp32LiveProxy);
router.get('/sensors/latest', getLatestSensorData);
router.get('/sensors/history', getSensorHistory);
router.post('/sensors/ingest', ingestSensorData);
router.post('/sensors/poll', pollEsp32Now);

export default router;
