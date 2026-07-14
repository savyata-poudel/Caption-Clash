import { Router } from 'express';
import * as leaderboardController from '../controllers/leaderboard.controller';
import { optionalAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/', optionalAuth, asyncHandler(leaderboardController.get));

export default router;
