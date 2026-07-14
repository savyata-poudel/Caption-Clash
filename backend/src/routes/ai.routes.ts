import { Router } from 'express';
import { z } from 'zod';
import * as aiController from '../controllers/ai.controller';
import { validate } from '../middleware/validate';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
router.use(requireAuth);

const suggestCaptionSchema = z.object({ body: z.object({ imageId: z.string().min(1) }) });
const roastSchema = z.object({ body: z.object({ text: z.string().min(1).max(500) }) });

router.post('/challenge-idea', asyncHandler(aiController.challengeIdea));
router.post('/image-prompt', asyncHandler(aiController.imagePrompt));
router.post('/suggest-caption', validate(suggestCaptionSchema), asyncHandler(aiController.suggestCaption));
router.post('/roast', validate(roastSchema), asyncHandler(aiController.roast));

export default router;
