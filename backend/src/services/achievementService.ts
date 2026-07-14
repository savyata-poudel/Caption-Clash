import { prisma } from '../config/prisma';
import * as notificationService from './notificationService';
import { awardXp } from './xpService';
import { getIO, userRoom } from '../sockets/ioRegistry';

type MetricResolver = (userId: string) => Promise<number>;

const metricResolvers: Record<string, MetricResolver> = {
  totalWins: async (userId) => {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { totalWins: true } });
    return user?.totalWins ?? 0;
  },
  captionCount: async (userId) => prisma.caption.count({ where: { authorId: userId } }),
  likesReceived: async (userId) => {
    const agg = await prisma.caption.aggregate({
      where: { authorId: userId },
      _sum: { likeCount: true },
    });
    return agg._sum.likeCount ?? 0;
  },
  maxCaptionLikes: async (userId) => {
    const top = await prisma.caption.findFirst({
      where: { authorId: userId },
      orderBy: { likeCount: 'desc' },
      select: { likeCount: true },
    });
    return top?.likeCount ?? 0;
  },
  memeWins: async (userId) =>
    prisma.caption.count({
      where: { authorId: userId, isWinner: true, challenge: { type: 'MEME_CAPTION' } },
    }),
  spinCount: async (userId) => prisma.activity.count({ where: { userId, type: 'SPIN' } }),
  nightOwlCaptions: async (userId) => {
    const captions = await prisma.caption.findMany({
      where: { authorId: userId },
      select: { createdAt: true },
    });
    return captions.filter((c) => c.createdAt.getUTCHours() < 5).length;
  },
  weekendCaptions: async (userId) => {
    const captions = await prisma.caption.findMany({
      where: { authorId: userId },
      select: { createdAt: true },
    });
    return captions.filter((c) => {
      const day = c.createdAt.getUTCDay();
      return day === 0 || day === 6;
    }).length;
  },
};

interface Criteria {
  metric: string;
  gte: number;
}

/**
 * Re-evaluates every achievement the user hasn't unlocked yet against their
 * current stats, unlocking + notifying + granting XP for any newly met ones.
 * Safe (and cheap enough) to call after any notable gameplay action.
 */
export async function checkAndUnlock(userId: string): Promise<string[]> {
  const [allAchievements, unlocked] = await Promise.all([
    prisma.achievement.findMany(),
    prisma.userAchievement.findMany({ where: { userId }, select: { achievementId: true } }),
  ]);

  const unlockedIds = new Set(unlocked.map((u) => u.achievementId));
  const candidates = allAchievements.filter((a) => !unlockedIds.has(a.id));
  const newlyUnlocked: string[] = [];

  for (const achievement of candidates) {
    const criteria = achievement.criteria as unknown as Criteria;
    const resolver = metricResolvers[criteria?.metric];
    if (!resolver) continue;

    const value = await resolver(userId);
    if (value >= criteria.gte) {
      try {
        await prisma.userAchievement.create({
          data: { userId, achievementId: achievement.id },
        });
      } catch {
        // unique constraint race — already unlocked concurrently, skip
        continue;
      }

      if (achievement.xpReward > 0) {
        await awardXp(userId, { xp: achievement.xpReward });
      }

      const notification = await notificationService.push(
        userId,
        'ACHIEVEMENT_UNLOCKED',
        `Achievement unlocked: ${achievement.name}!`,
        { achievementId: achievement.id, key: achievement.key, icon: achievement.icon },
      );

      const io = getIO();
      if (io) {
        io.of('/').to(userRoom(userId)).emit('achievement:unlocked', {
          achievement,
          notification,
        });
      }

      newlyUnlocked.push(achievement.key);
    }
  }

  return newlyUnlocked;
}

export async function listDefinitions() {
  return prisma.achievement.findMany({ orderBy: { name: 'asc' } });
}

export async function listUnlockedForUser(userId: string) {
  return prisma.userAchievement.findMany({
    where: { userId },
    include: { achievement: true },
    orderBy: { unlockedAt: 'desc' },
  });
}
