import { Router } from 'express';
import { analyzeComplaint, priorityRules } from '../controllers/ai.controller.js';
import { authenticate } from '../middleware/auth.js';
import { analysisLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { analyzeComplaintSchema } from '../validators/complaint.validators.js';

const router = Router();

router.post('/analyze-complaint', authenticate, analysisLimiter, validate(analyzeComplaintSchema), analyzeComplaint);
router.get('/priority-rules', priorityRules);

export default router;
