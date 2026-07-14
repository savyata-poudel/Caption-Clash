import { Router } from 'express';
import * as imagesController from '../controllers/images.controller';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { memoryUpload } from '../services/uploadService';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/random', optionalAuth, asyncHandler(imagesController.random));
router.post('/', requireAuth, memoryUpload.single('image'), asyncHandler(imagesController.upload));
router.get('/', optionalAuth, asyncHandler(imagesController.list));

export default router;
