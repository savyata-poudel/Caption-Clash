import { ChallengeType, ReportStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { paginate, buildMeta } from '../utils/pagination';
import { ApiError } from '../utils/apiResponse';

function last7DaysBuckets(rows: { createdAt: Date }[]): { date: string; count: number }[] {
  const buckets = new Map<string, number>();
  const now = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    buckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const row of rows) {
    const key = row.createdAt.toISOString().slice(0, 10);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return Array.from(buckets.entries()).map(([date, count]) => ({ date, count }));
}

export async function getStats() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000);

  const [
    userCount,
    captionCount,
    roomCount,
    reportCount,
    pendingReportCount,
    pendingImageCount,
    recentUsers,
    recentCaptions,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.caption.count(),
    prisma.room.count(),
    prisma.report.count(),
    prisma.report.count({ where: { status: 'PENDING' } }),
    prisma.image.count({ where: { isApproved: false } }),
    prisma.user.findMany({ where: { createdAt: { gte: sevenDaysAgo } }, select: { createdAt: true } }),
    prisma.caption.findMany({ where: { createdAt: { gte: sevenDaysAgo } }, select: { createdAt: true } }),
  ]);

  return {
    totals: {
      users: userCount,
      captions: captionCount,
      rooms: roomCount,
      reports: reportCount,
      pendingReports: pendingReportCount,
      pendingImages: pendingImageCount,
    },
    last7Days: {
      signups: last7DaysBuckets(recentUsers),
      captions: last7DaysBuckets(recentCaptions),
    },
  };
}

export async function listUsers(query: Record<string, unknown>) {
  const { page, limit, skip, take } = paginate(query);
  const search = (query.query as string | undefined)?.trim();

  const where = search
    ? {
        OR: [
          { username: { contains: search, mode: 'insensitive' as const } },
          { email: { contains: search, mode: 'insensitive' as const } },
        ],
      }
    : {};

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      select: {
        id: true,
        email: true,
        username: true,
        avatarUrl: true,
        isAdmin: true,
        isBanned: true,
        xp: true,
        level: true,
        createdAt: true,
      },
    }),
    prisma.user.count({ where }),
  ]);

  return { items, meta: buildMeta(page, limit, total) };
}

export async function updateUser(
  id: string,
  data: { isBanned?: boolean; isAdmin?: boolean },
) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw ApiError.notFound('User not found');

  return prisma.user.update({
    where: { id },
    data,
    select: { id: true, username: true, isAdmin: true, isBanned: true },
  });
}

export async function listPendingImages(query: Record<string, unknown>) {
  const { page, limit, skip, take } = paginate(query);
  const where = { isApproved: false };
  const [items, total] = await Promise.all([
    prisma.image.findMany({ where, orderBy: { createdAt: 'asc' }, skip, take }),
    prisma.image.count({ where }),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

export async function approveImage(id: string) {
  const image = await prisma.image.findUnique({ where: { id } });
  if (!image) throw ApiError.notFound('Image not found');
  return prisma.image.update({ where: { id }, data: { isApproved: true } });
}

export async function rejectImage(id: string) {
  const image = await prisma.image.findUnique({ where: { id } });
  if (!image) throw ApiError.notFound('Image not found');
  return prisma.image.delete({ where: { id } });
}

export async function listReports(query: Record<string, unknown>) {
  const { page, limit, skip, take } = paginate(query);
  const status = query.status as ReportStatus | undefined;
  const where = status ? { status } : {};
  const [items, total] = await Promise.all([
    prisma.report.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: { reporter: { select: { id: true, username: true } } },
    }),
    prisma.report.count({ where }),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

export async function resolveReport(id: string, status: Extract<ReportStatus, 'ACTIONED' | 'DISMISSED' | 'REVIEWED'>) {
  const report = await prisma.report.findUnique({ where: { id } });
  if (!report) throw ApiError.notFound('Report not found');
  return prisma.report.update({ where: { id }, data: { status, resolvedAt: new Date() } });
}

export interface ChallengeInput {
  type: ChallengeType;
  title: string;
  description: string;
  isDaily?: boolean;
  isActive?: boolean;
  xpReward?: number;
  coinReward?: number;
}

export async function createChallenge(input: ChallengeInput) {
  return prisma.challenge.create({ data: input });
}

export async function updateChallenge(id: string, input: Partial<ChallengeInput>) {
  const challenge = await prisma.challenge.findUnique({ where: { id } });
  if (!challenge) throw ApiError.notFound('Challenge not found');
  return prisma.challenge.update({ where: { id }, data: input });
}
