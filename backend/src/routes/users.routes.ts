import { Router } from 'express';
import { z } from 'zod';
import * as usersController from '../controllers/users.controller';
import * as achievementsController from '../controllers/achievements.controller';
import { validate } from '../middleware/validate';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { memoryUpload } from '../services/uploadService';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

const updateMeSchema = z.object({
  body: z.object({
    username: z
      .string()
      .min(3)
      .max(24)
      .regex(/^[a-zA-Z0-9_]+$/)
      .optional(),
    bio: z.string().max(280).optional(),
    avatarUrl: z.string().url().optional(),
  }),
});

// Static/specific routes must be registered before the `/:username` catch-all.
router.get('/search', optionalAuth, asyncHandler(usersController.search));
router.patch('/me', requireAuth, validate(updateMeSchema), asyncHandler(usersController.updateMe));
router.post(
  '/me/avatar',
  requireAuth,
  memoryUpload.single('avatar'),
  asyncHandler(usersController.uploadAvatar),
);

router.get('/:username', optionalAuth, asyncHandler(usersController.getProfile));
router.get('/:username/friends', optionalAuth, asyncHandler(usersController.listFriends));
router.get('/:username/achievements', optionalAuth, asyncHandler(achievementsController.listForUser));
router.post('/:username/follow', requireAuth, asyncHandler(usersController.follow));
router.delete('/:username/follow', requireAuth, asyncHandler(usersController.unfollow));

export default router;
