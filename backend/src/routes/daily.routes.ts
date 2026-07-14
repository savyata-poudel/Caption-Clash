import { Router } from 'express';
import * as dailyController from '../controllers/daily.controller';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.post('/claim', requireAuth, asyncHandler(dailyController.claim));

export default router;
