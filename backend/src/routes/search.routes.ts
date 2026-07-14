import { Router } from 'express';
import * as searchController from '../controllers/search.controller';
import { optionalAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/', optionalAuth, asyncHandler(searchController.search));

export default router;
