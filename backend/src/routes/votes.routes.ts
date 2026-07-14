import { Router } from 'express';
import { z } from 'zod';
import * as votesController from '../controllers/votes.controller';
import { validate } from '../middleware/validate';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

const castSchema = z.object({
  body: z.object({ captionId: z.string().min(1) }),
});

router.post('/', requireAuth, validate(castSchema), asyncHandler(votesController.cast));
router.get('/results', optionalAuth, asyncHandler(votesController.results));

export default router;
