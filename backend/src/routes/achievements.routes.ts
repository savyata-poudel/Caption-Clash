import { Router } from 'express';
import * as achievementsController from '../controllers/achievements.controller';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/', asyncHandler(achievementsController.listDefinitions));

export default router;
