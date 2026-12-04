import { Router } from 'express';
import {
  getFleetState,
  getVehicleById,
  streamFleetTelemetry,
  acknowledgeAlert,
  clearAlerts,
} from '../controllers/fleetController.js';

const router = Router();

router.get('/state', getFleetState);
router.get('/stream', streamFleetTelemetry);
router.get('/vehicles/:id', getVehicleById);
router.post('/alerts/:id/ack', acknowledgeAlert);
router.delete('/alerts', clearAlerts);

export default router;
