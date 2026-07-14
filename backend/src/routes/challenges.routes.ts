import { Router } from 'express';
import * as challengesController from '../controllers/challenges.controller';
import { optionalAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/', asyncHandler(challengesController.list));
router.get('/daily', asyncHandler(challengesController.daily));
router.post('/spin', optionalAuth, asyncHandler(challengesController.spin));

export default router;
