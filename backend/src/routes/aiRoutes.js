import { Router } from 'express';
import { runRiskAnalysis, chatWithAssistant } from '../controllers/aiController.js';

const router = Router();

router.post('/analyze', runRiskAnalysis);
router.post('/chat', chatWithAssistant);

export default router;
