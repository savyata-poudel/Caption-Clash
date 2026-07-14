import { Router } from 'express';
import { z } from 'zod';
import * as friendsController from '../controllers/friends.controller';
import { validate } from '../middleware/validate';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
router.use(requireAuth);

const requestSchema = z.object({
  body: z.object({ addresseeUsername: z.string().min(3).max(24) }),
});

router.post('/request', validate(requestSchema), asyncHandler(friendsController.sendRequest));
router.post('/:id/accept', asyncHandler(friendsController.accept));
router.post('/:id/decline', asyncHandler(friendsController.decline));
router.delete('/:id', asyncHandler(friendsController.remove));
router.get('/', asyncHandler(friendsController.list));

export default router;
