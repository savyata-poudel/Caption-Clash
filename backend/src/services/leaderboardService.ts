import { LeaderboardScope } from '@prisma/client';
import { prisma } from '../config/prisma';
import { paginate, buildMeta } from '../utils/pagination';
import { getIsoWeekPeriod, getMonthPeriod } from './xpService';
import { ApiError } from '../utils/apiResponse';

const USER_SELECT = {
  id: true,
  username: true,
  avatarUrl: true,
  level: true,
} as const;

export async function getLeaderboard(
  scope: LeaderboardScope,
  query: Record<string, unknown>,
  viewerId?: string,
) {
  const { page, limit, skip, take } = paginate(query);

  if (scope === 'GLOBAL' || scope === 'ALL_TIME') {
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        orderBy: [{ xp: 'desc' }, { totalWins: 'desc' }],
        skip,
        take,
        select: { ...USER_SELECT, xp: true, totalWins: true },
      }),
      prisma.user.count(),
    ]);
    return {
      items: items.map((u, i) => ({ ...u, wins: u.totalWins, rank: skip + i + 1 })),
      meta: buildMeta(page, limit, total),
    };
  }

  if (scope === 'FRIENDS') {
    if (!viewerId) throw ApiError.unauthorized('FRIENDS scope requires authentication');
    const friendRows = await prisma.friend.findMany({
      where: { status: 'ACCEPTED', OR: [{ requesterId: viewerId }, { addresseeId: viewerId }] },
    });
    const friendIds = friendRows.map((f) => (f.requesterId === viewerId ? f.addresseeId : f.requesterId));
    friendIds.push(viewerId);

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where: { id: { in: friendIds } },
        orderBy: [{ xp: 'desc' }, { totalWins: 'desc' }],
        skip,
        take,
        select: { ...USER_SELECT, xp: true, totalWins: true },
      }),
      prisma.user.count({ where: { id: { in: friendIds } } }),
    ]);
    return {
      items: items.map((u, i) => ({ ...u, wins: u.totalWins, rank: skip + i + 1 })),
      meta: buildMeta(page, limit, total),
    };
  }

  // WEEKLY / MONTHLY: rank off the period-scoped LeaderboardEntry table.
  const period =
    (query.period as string | undefined) ??
    (scope === 'WEEKLY' ? getIsoWeekPeriod() : getMonthPeriod());

  const where = { scope, period };
  const [entries, total] = await Promise.all([
    prisma.leaderboardEntry.findMany({
      where,
      orderBy: [{ xp: 'desc' }, { wins: 'desc' }],
      skip,
      take,
      include: { user: { select: USER_SELECT } },
    }),
    prisma.leaderboardEntry.count({ where }),
  ]);

  return {
    items: entries.map((e, i) => ({
      ...e.user,
      xp: e.xp,
      wins: e.wins,
      rank: skip + i + 1,
    })),
    meta: buildMeta(page, limit, total),
    period,
  };
}
