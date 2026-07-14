import { LeaderboardScope } from '@prisma/client';
import { prisma } from '../config/prisma';

/** XP required per level (flat step — level = floor(xp / STEP) + 1). */
export const LEVEL_XP_STEP = 500;

export function levelForXp(xp: number): number {
  return Math.floor(Math.max(xp, 0) / LEVEL_XP_STEP) + 1;
}

/** ISO week period key, e.g. "2026-W29". */
export function getIsoWeekPeriod(date = new Date()): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/** Month period key, e.g. "2026-07". */
export function getMonthPeriod(date = new Date()): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

async function bumpLeaderboardEntry(
  userId: string,
  scope: LeaderboardScope,
  period: string,
  xpDelta: number,
  winsDelta: number,
) {
  await prisma.leaderboardEntry.upsert({
    where: { userId_scope_period: { userId, scope, period } },
    create: { userId, scope, period, xp: Math.max(xpDelta, 0), wins: Math.max(winsDelta, 0) },
    update: { xp: { increment: xpDelta }, wins: { increment: winsDelta } },
  });
}

/** Updates WEEKLY + MONTHLY leaderboard rows. GLOBAL/ALL_TIME are ranked live off User fields. */
export async function syncLeaderboards(userId: string, xpDelta: number, winsDelta = 0): Promise<void> {
  const now = new Date();
  await Promise.all([
    bumpLeaderboardEntry(userId, 'WEEKLY', getIsoWeekPeriod(now), xpDelta, winsDelta),
    bumpLeaderboardEntry(userId, 'MONTHLY', getMonthPeriod(now), xpDelta, winsDelta),
  ]);
}

export interface AwardResult {
  xp: number;
  coins: number;
  level: number;
  leveledUp: boolean;
}

/** Awards XP/coins to a user, recomputes level, and syncs period leaderboards. */
export async function awardXp(
  userId: string,
  { xp = 0, coins = 0 }: { xp?: number; coins?: number },
): Promise<AwardResult> {
  const before = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { level: true } });

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      xp: { increment: xp },
      coins: { increment: coins },
    },
    select: { xp: true, coins: true },
  });

  const newLevel = levelForXp(user.xp);
  const leveledUp = newLevel > before.level;
  if (leveledUp) {
    await prisma.user.update({ where: { id: userId }, data: { level: newLevel } });
  }

  if (xp !== 0) {
    await syncLeaderboards(userId, xp, 0);
  }

  return { xp: user.xp, coins: user.coins, level: newLevel, leveledUp };
}

/** Call whenever a user completes a challenge attempt (e.g. submits a caption tied to a challenge). */
export async function recordChallengePlayed(userId: string): Promise<void> {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { totalChallenges: { increment: 1 } },
    select: { totalChallenges: true, totalWins: true },
  });
  const winRate = user.totalChallenges > 0 ? user.totalWins / user.totalChallenges : 0;
  await prisma.user.update({ where: { id: userId }, data: { winRate } });
}

/** Call whenever a user wins a round/game. Awards XP/coins and updates win-rate + leaderboards. */
export async function recordWin(
  userId: string,
  { xp = 50, coins = 15 }: { xp?: number; coins?: number } = {},
): Promise<AwardResult> {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { totalWins: { increment: 1 } },
    select: { totalChallenges: true, totalWins: true },
  });
  const winRate = user.totalChallenges > 0 ? user.totalWins / user.totalChallenges : 1;
  await prisma.user.update({ where: { id: userId }, data: { winRate } });

  const result = await awardXp(userId, { xp, coins });
  await syncLeaderboards(userId, 0, 1);
  return result;
}
