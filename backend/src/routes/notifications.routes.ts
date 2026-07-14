import { Router } from 'express';
import * as notificationsController from '../controllers/notifications.controller';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
router.use(requireAuth);

router.get('/', asyncHandler(notificationsController.list));
router.post('/:id/read', asyncHandler(notificationsController.markRead));
router.post('/read-all', asyncHandler(notificationsController.markAllRead));

export default router;
