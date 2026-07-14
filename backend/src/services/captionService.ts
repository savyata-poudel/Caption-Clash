import { prisma } from '../config/prisma';
import { paginate, buildMeta } from '../utils/pagination';
import { ApiError } from '../utils/apiResponse';
import * as xpService from './xpService';
import * as achievementService from './achievementService';
import * as notificationService from './notificationService';

export interface CreateCaptionInput {
  text: string;
  imageId?: string;
  challengeId?: string;
  roomId?: string;
  round?: number;
  isDaily?: boolean;
}

export async function create(authorId: string, input: CreateCaptionInput) {
  const caption = await prisma.caption.create({
    data: {
      text: input.text,
      authorId,
      imageId: input.imageId,
      challengeId: input.challengeId,
      roomId: input.roomId,
      round: input.round ?? 1,
      isDaily: input.isDaily ?? false,
    },
    include: { author: { select: { id: true, username: true, avatarUrl: true } }, image: true, challenge: true },
  });

  if (input.challengeId) {
    await xpService.recordChallengePlayed(authorId);
  }

  await achievementService.checkAndUnlock(authorId);

  return caption;
}

export async function getById(id: string) {
  const caption = await prisma.caption.findUnique({
    where: { id },
    include: {
      author: { select: { id: true, username: true, avatarUrl: true, level: true } },
      image: true,
      challenge: true,
      _count: { select: { comments: true } },
    },
  });
  if (!caption) throw ApiError.notFound('Caption not found');
  return caption;
}

export async function list(query: Record<string, unknown>) {
  const { page, limit, skip, take } = paginate(query);
  const { imageId, challengeId, roomId, authorId } = query as Record<string, string | undefined>;
  const trending = query.trending === 'true' || query.trending === '1';

  const where = {
    ...(imageId ? { imageId } : {}),
    ...(challengeId ? { challengeId } : {}),
    ...(roomId ? { roomId } : {}),
    ...(authorId ? { authorId } : {}),
  };

  const items = trending
    ? await trendingQuery(where, skip, take)
    : await prisma.caption.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: { author: { select: { id: true, username: true, avatarUrl: true } }, image: true },
      });

  const total = await prisma.caption.count({ where });
  return { items, meta: buildMeta(page, limit, total) };
}

/** Trending = weighted score of engagement decayed by recency, computed in-app (portable across DBs). */
async function trendingQuery(where: Record<string, unknown>, skip: number, take: number) {
  const candidates = await prisma.caption.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: Math.max(take * 5, 100),
    include: { author: { select: { id: true, username: true, avatarUrl: true } }, image: true },
  });

  const now = Date.now();
  const scored = candidates
    .map((c) => {
      const ageHours = Math.max((now - c.createdAt.getTime()) / 3_600_000, 0.1);
      const score = (c.voteCount * 2 + c.likeCount) / Math.pow(ageHours + 2, 1.4);
      return { c, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(skip, skip + take)
    .map((s) => s.c);

  return scored;
}

export async function remove(captionId: string, requester: { id: string; isAdmin: boolean }) {
  const caption = await prisma.caption.findUnique({ where: { id: captionId } });
  if (!caption) throw ApiError.notFound('Caption not found');
  if (caption.authorId !== requester.id && !requester.isAdmin) {
    throw ApiError.forbidden('You can only delete your own captions');
  }
  await prisma.caption.delete({ where: { id: captionId } });
}

export async function like(userId: string, captionId: string) {
  const caption = await prisma.caption.findUnique({ where: { id: captionId } });
  if (!caption) throw ApiError.notFound('Caption not found');

  const existing = await prisma.like.findUnique({
    where: { userId_captionId: { userId, captionId } },
  });
  if (existing) throw ApiError.conflict('Already liked');

  await prisma.$transaction([
    prisma.like.create({ data: { userId, captionId } }),
    prisma.caption.update({ where: { id: captionId }, data: { likeCount: { increment: 1 } } }),
  ]);

  if (caption.authorId !== userId) {
    await notificationService.push(
      caption.authorId,
      'CAPTION_LIKED',
      'Someone liked your caption',
      { captionId },
      userId,
    );
  }

  await achievementService.checkAndUnlock(caption.authorId);
}

export async function unlike(userId: string, captionId: string) {
  const existing = await prisma.like.findUnique({
    where: { userId_captionId: { userId, captionId } },
  });
  if (!existing) throw ApiError.notFound('Like not found');

  await prisma.$transaction([
    prisma.like.delete({ where: { id: existing.id } }),
    prisma.caption.update({ where: { id: captionId }, data: { likeCount: { decrement: 1 } } }),
  ]);
}

export async function addComment(userId: string, captionId: string, text: string) {
  const caption = await prisma.caption.findUnique({ where: { id: captionId } });
  if (!caption) throw ApiError.notFound('Caption not found');

  const comment = await prisma.comment.create({
    data: { authorId: userId, captionId, text },
    include: { author: { select: { id: true, username: true, avatarUrl: true } } },
  });

  if (caption.authorId !== userId) {
    await notificationService.push(
      caption.authorId,
      'CAPTION_COMMENTED',
      'Someone commented on your caption',
      { captionId, commentId: comment.id },
      userId,
    );
  }

  return comment;
}

export async function listComments(captionId: string, query: Record<string, unknown>) {
  const { page, limit, skip, take } = paginate(query);
  const [items, total] = await Promise.all([
    prisma.comment.findMany({
      where: { captionId },
      orderBy: { createdAt: 'asc' },
      skip,
      take,
      include: { author: { select: { id: true, username: true, avatarUrl: true } } },
    }),
    prisma.comment.count({ where: { captionId } }),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}
