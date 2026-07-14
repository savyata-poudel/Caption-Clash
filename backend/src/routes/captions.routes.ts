import { Router } from 'express';
import { z } from 'zod';
import * as captionsController from '../controllers/captions.controller';
import { validate } from '../middleware/validate';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

const createSchema = z.object({
  body: z.object({
    text: z.string().min(1).max(500),
    imageId: z.string().optional(),
    challengeId: z.string().optional(),
    roomId: z.string().optional(),
    round: z.number().int().positive().optional(),
    isDaily: z.boolean().optional(),
  }),
});

const commentSchema = z.object({
  body: z.object({ text: z.string().min(1).max(300) }),
});

router.post('/', requireAuth, validate(createSchema), asyncHandler(captionsController.create));
router.get('/', optionalAuth, asyncHandler(captionsController.list));
router.get('/:id', optionalAuth, asyncHandler(captionsController.getById));
router.delete('/:id', requireAuth, asyncHandler(captionsController.remove));
router.post('/:id/like', requireAuth, asyncHandler(captionsController.like));
router.delete('/:id/like', requireAuth, asyncHandler(captionsController.unlike));
router.post('/:id/comments', requireAuth, validate(commentSchema), asyncHandler(captionsController.addComment));
router.get('/:id/comments', optionalAuth, asyncHandler(captionsController.listComments));

export default router;
