import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiResponse';
import * as notificationService from './notificationService';

const PUBLIC_SELECT = {
  id: true,
  username: true,
  avatarUrl: true,
  bio: true,
  xp: true,
  level: true,
  coins: true,
  streak: true,
  totalChallenges: true,
  totalWins: true,
  winRate: true,
  createdAt: true,
} as const;

export async function getPublicProfile(username: string, viewerId?: string) {
  const user = await prisma.user.findUnique({
    where: { username },
    select: PUBLIC_SELECT,
  });
  if (!user) throw ApiError.notFound('User not found');

  const [achievements, followersCount, followingCount, friendsCount, recentCaptions, gallery] =
    await Promise.all([
      prisma.userAchievement.findMany({
        where: { userId: user.id },
        include: { achievement: true },
        orderBy: { unlockedAt: 'desc' },
      }),
      prisma.follow.count({ where: { followingId: user.id } }),
      prisma.follow.count({ where: { followerId: user.id } }),
      prisma.friend.count({
        where: {
          status: 'ACCEPTED',
          OR: [{ requesterId: user.id }, { addresseeId: user.id }],
        },
      }),
      prisma.caption.findMany({
        where: { authorId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { challenge: true, image: true },
      }),
      prisma.image.findMany({
        where: { uploadedBy: user.id, isApproved: true },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

  let isFollowing = false;
  let isFriend = false;
  if (viewerId && viewerId !== user.id) {
    const [followRow, friendRow] = await Promise.all([
      prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: viewerId, followingId: user.id } },
      }),
      prisma.friend.findFirst({
        where: {
          status: 'ACCEPTED',
          OR: [
            { requesterId: viewerId, addresseeId: user.id },
            { requesterId: user.id, addresseeId: viewerId },
          ],
        },
      }),
    ]);
    isFollowing = Boolean(followRow);
    isFriend = Boolean(friendRow);
  }

  return {
    ...user,
    badges: achievements.map((a) => a.achievement),
    followersCount,
    followingCount,
    friendsCount,
    recentCaptions,
    gallery,
    isFollowing,
    isFriend,
  };
}

export interface UpdateMeInput {
  username?: string;
  bio?: string;
  avatarUrl?: string;
}

export async function updateMe(userId: string, input: UpdateMeInput) {
  if (input.username) {
    const existing = await prisma.user.findUnique({ where: { username: input.username } });
    if (existing && existing.id !== userId) {
      throw ApiError.conflict('Username already taken');
    }
  }

  return prisma.user.update({
    where: { id: userId },
    data: input,
    select: PUBLIC_SELECT,
  });
}

export async function setAvatar(userId: string, avatarUrl: string) {
  return prisma.user.update({ where: { id: userId }, data: { avatarUrl }, select: PUBLIC_SELECT });
}

export async function searchUsers(q: string, limit = 20) {
  if (!q.trim()) return [];
  return prisma.user.findMany({
    where: {
      OR: [
        { username: { contains: q, mode: 'insensitive' } },
        { bio: { contains: q, mode: 'insensitive' } },
      ],
    },
    select: PUBLIC_SELECT,
    take: limit,
  });
}

export async function listFriendsOf(username: string) {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) throw ApiError.notFound('User not found');

  const friends = await prisma.friend.findMany({
    where: {
      status: 'ACCEPTED',
      OR: [{ requesterId: user.id }, { addresseeId: user.id }],
    },
    include: {
      requester: { select: PUBLIC_SELECT },
      addressee: { select: PUBLIC_SELECT },
    },
  });

  return friends.map((f) => (f.requesterId === user.id ? f.addressee : f.requester));
}

export async function follow(followerId: string, targetUsername: string) {
  const target = await prisma.user.findUnique({ where: { username: targetUsername } });
  if (!target) throw ApiError.notFound('User not found');
  if (target.id === followerId) throw ApiError.badRequest('You cannot follow yourself');

  await prisma.follow.upsert({
    where: { followerId_followingId: { followerId, followingId: target.id } },
    create: { followerId, followingId: target.id },
    update: {},
  });

  const follower = await prisma.user.findUnique({ where: { id: followerId }, select: { username: true } });
  await notificationService.push(
    target.id,
    'SYSTEM',
    `@${follower?.username} started following you`,
    { kind: 'follow' },
    followerId,
  );
}

export async function unfollow(followerId: string, targetUsername: string) {
  const target = await prisma.user.findUnique({ where: { username: targetUsername } });
  if (!target) throw ApiError.notFound('User not found');

  await prisma.follow.deleteMany({ where: { followerId, followingId: target.id } });
}
