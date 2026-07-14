import { Router } from 'express';
import { z } from 'zod';
import * as adminController from '../controllers/admin.controller';
import { validate } from '../middleware/validate';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
router.use(requireAuth, requireAdmin);

const updateUserSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({ isBanned: z.boolean().optional(), isAdmin: z.boolean().optional() }),
});

const resolveReportSchema = z.object({
  body: z.object({ status: z.enum(['REVIEWED', 'ACTIONED', 'DISMISSED']) }),
});

const challengeTypeEnum = z.enum([
  'CAPTION_THIS',
  'EMOJI_ONLY',
  'ONE_WORD',
  'MEME_CAPTION',
  'MOVIE_TITLE',
  'FAKE_NEWS_HEADLINE',
  'ROAST_THIS',
  'MOTIVATIONAL',
  'ROMANTIC',
  'ANIMAL_VOICE',
  'AI_STORY_STARTER',
  'WEIRD_AD',
]);

const createChallengeSchema = z.object({
  body: z.object({
    type: challengeTypeEnum,
    title: z.string().min(1).max(120),
    description: z.string().min(1).max(500),
    isDaily: z.boolean().optional(),
    isActive: z.boolean().optional(),
    xpReward: z.number().int().nonnegative().optional(),
    coinReward: z.number().int().nonnegative().optional(),
  }),
});

const updateChallengeSchema = z.object({
  body: z.object({
    type: challengeTypeEnum.optional(),
    title: z.string().min(1).max(120).optional(),
    description: z.string().min(1).max(500).optional(),
    isDaily: z.boolean().optional(),
    isActive: z.boolean().optional(),
    xpReward: z.number().int().nonnegative().optional(),
    coinReward: z.number().int().nonnegative().optional(),
  }),
});

router.get('/stats', asyncHandler(adminController.stats));
router.get('/users', asyncHandler(adminController.listUsers));
router.patch('/users/:id', validate(updateUserSchema), asyncHandler(adminController.updateUser));
router.get('/images/pending', asyncHandler(adminController.listPendingImages));
router.post('/images/:id/approve', asyncHandler(adminController.approveImage));
router.post('/images/:id/reject', asyncHandler(adminController.rejectImage));
router.get('/reports', asyncHandler(adminController.listReports));
router.post('/reports/:id/resolve', validate(resolveReportSchema), asyncHandler(adminController.resolveReport));
router.post('/challenges', validate(createChallengeSchema), asyncHandler(adminController.createChallenge));
router.patch('/challenges/:id', validate(updateChallengeSchema), asyncHandler(adminController.updateChallenge));

export default router;
