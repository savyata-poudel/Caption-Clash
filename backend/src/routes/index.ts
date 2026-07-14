import { Router } from 'express';
import authRoutes from './auth.routes';
import usersRoutes from './users.routes';
import friendsRoutes from './friends.routes';
import challengesRoutes from './challenges.routes';
import imagesRoutes from './images.routes';
import captionsRoutes from './captions.routes';
import votesRoutes from './votes.routes';
import roomsRoutes from './rooms.routes';
import leaderboardRoutes from './leaderboard.routes';
import dailyRoutes from './daily.routes';
import achievementsRoutes from './achievements.routes';
import notificationsRoutes from './notifications.routes';
import searchRoutes from './search.routes';
import aiRoutes from './ai.routes';
import adminRoutes from './admin.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/friends', friendsRoutes);
router.use('/challenges', challengesRoutes);
router.use('/images', imagesRoutes);
router.use('/captions', captionsRoutes);
router.use('/votes', votesRoutes);
router.use('/rooms', roomsRoutes);
router.use('/leaderboard', leaderboardRoutes);
router.use('/daily', dailyRoutes);
router.use('/achievements', achievementsRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/search', searchRoutes);
router.use('/ai', aiRoutes);
router.use('/admin', adminRoutes);

export default router;
