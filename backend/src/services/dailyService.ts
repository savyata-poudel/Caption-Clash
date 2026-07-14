import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiResponse';
import * as notificationService from './notificationService';

const DAILY_COINS = 25;
const MS_PER_DAY = 86_400_000;

function isSameUtcDay(a: Date, b: Date): boolean {
  return a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);
}

function isConsecutiveUtcDay(previous: Date, now: Date): boolean {
  const diffDays = Math.round((now.getTime() - previous.getTime()) / MS_PER_DAY);
  // Allow same-day drift by comparing calendar days rather than raw ms.
  const prevDay = Date.UTC(previous.getUTCFullYear(), previous.getUTCMonth(), previous.getUTCDate());
  const nowDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((nowDay - prevDay) / MS_PER_DAY) === 1 || diffDays === 1;
}

export async function claim(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const now = new Date();

  if (user.lastLoginBonusAt && isSameUtcDay(user.lastLoginBonusAt, now)) {
    throw ApiError.conflict('Daily bonus already claimed today', 'ALREADY_CLAIMED');
  }

  let newStreak = 1;
  if (user.lastLoginBonusAt && isConsecutiveUtcDay(user.lastLoginBonusAt, now)) {
    newStreak = user.streak + 1;
  }

  const streakBonus = Math.min(newStreak, 10) * 5;
  const coinsAwarded = DAILY_COINS + streakBonus;

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      streak: newStreak,
      coins: { increment: coinsAwarded },
      lastLoginBonusAt: now,
    },
    select: { streak: true, coins: true },
  });

  await notificationService.push(
    userId,
    'DAILY_CHALLENGE_READY',
    `Daily bonus claimed! +${coinsAwarded} coins, streak: ${newStreak}`,
    { coinsAwarded, streak: newStreak },
  );

  return { streak: updated.streak, coins: updated.coins, coinsAwarded };
}
