import { Router } from 'express';
import authRoutes from './authRoutes.js';
import fleetRoutes from './fleetRoutes.js';
import warehouseRoutes from './warehouseRoutes.js';
import aiRoutes from './aiRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import sensorRoutes from './sensorRoutes.js';
import { fleetService } from '../services/fleetService.js';
import { sensorStore } from '../models/sensorStore.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'cargosense-backend',
    tick: fleetService.tick,
    isRunning: fleetService.isRunning,
    twinStorageMode: sensorStore.storageMode,
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/fleet', fleetRoutes);
router.use('/warehouse', warehouseRoutes);
router.use('/ai', aiRoutes);
router.use('/', sensorRoutes);
router.use('/', analyticsRoutes);

export default router;
