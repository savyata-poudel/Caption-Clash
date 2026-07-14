import { Router } from 'express';
import { z } from 'zod';
import * as roomsController from '../controllers/rooms.controller';
import { validate } from '../middleware/validate';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

const createSchema = z.object({
  body: z.object({
    visibility: z.enum(['PUBLIC', 'PRIVATE']).optional(),
    capacity: z.enum(['TWO', 'FOUR', 'EIGHT', 'TEN']).optional(),
    challengeId: z.string().optional(),
    roundTimeSec: z.number().int().min(5).max(300).optional(),
    totalRounds: z.number().int().min(1).max(20).optional(),
  }),
});

const joinSchema = z.object({
  body: z
    .object({
      code: z.string().length(6).optional(),
      roomId: z.string().optional(),
    })
    .refine((v) => v.code || v.roomId, { message: 'code or roomId is required' }),
});

router.post('/', requireAuth, validate(createSchema), asyncHandler(roomsController.create));
router.post('/join', requireAuth, validate(joinSchema), asyncHandler(roomsController.join));
router.get('/public', optionalAuth, asyncHandler(roomsController.listPublic));
router.get('/:code', optionalAuth, asyncHandler(roomsController.getByCode));
router.delete('/:id', requireAuth, asyncHandler(roomsController.cancel));

export default router;
