import { Router } from 'express';
import {
  listPallets,
  suggestPosition,
  createPallet,
  deletePallet,
} from '../controllers/warehouseController.js';

const router = Router();

router.get('/pallets', listPallets);
router.post('/suggest', suggestPosition);
router.post('/pallets', createPallet);
router.delete('/pallets/:id', deletePallet);

export default router;
