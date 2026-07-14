import { FriendStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiResponse';
import * as notificationService from './notificationService';

const USER_SELECT = {
  id: true,
  username: true,
  avatarUrl: true,
  level: true,
  xp: true,
} as const;

export async function sendRequest(requesterId: string, addresseeUsername: string) {
  const addressee = await prisma.user.findUnique({ where: { username: addresseeUsername } });
  if (!addressee) throw ApiError.notFound('User not found');
  if (addressee.id === requesterId) throw ApiError.badRequest('You cannot friend yourself');

  const existing = await prisma.friend.findFirst({
    where: {
      OR: [
        { requesterId, addresseeId: addressee.id },
        { requesterId: addressee.id, addresseeId: requesterId },
      ],
    },
  });

  if (existing) {
    if (existing.status === 'ACCEPTED') throw ApiError.conflict('Already friends');
    if (existing.status === 'PENDING') throw ApiError.conflict('Friend request already pending');
    // DECLINED or BLOCKED -> allow re-request by resetting to PENDING
    const updated = await prisma.friend.update({
      where: { id: existing.id },
      data: { status: 'PENDING', requesterId, addresseeId: addressee.id, respondedAt: null },
    });
    await notifyRequest(requesterId, addressee.id);
    return updated;
  }

  const friend = await prisma.friend.create({
    data: { requesterId, addresseeId: addressee.id },
  });
  await notifyRequest(requesterId, addressee.id);
  return friend;
}

async function notifyRequest(requesterId: string, addresseeId: string) {
  const requester = await prisma.user.findUnique({ where: { id: requesterId }, select: { username: true } });
  await notificationService.push(
    addresseeId,
    'FRIEND_REQUEST',
    `@${requester?.username} sent you a friend request`,
    {},
    requesterId,
  );
}

async function getOwnedRequest(id: string, userId: string) {
  const friend = await prisma.friend.findUnique({ where: { id } });
  if (!friend) throw ApiError.notFound('Friend request not found');
  if (friend.addresseeId !== userId && friend.requesterId !== userId) {
    throw ApiError.forbidden('Not your friend request');
  }
  return friend;
}

export async function accept(id: string, userId: string) {
  const friend = await getOwnedRequest(id, userId);
  if (friend.addresseeId !== userId) throw ApiError.forbidden('Only the addressee can accept');
  if (friend.status !== 'PENDING') throw ApiError.badRequest('Request is not pending');

  const updated = await prisma.friend.update({
    where: { id },
    data: { status: 'ACCEPTED', respondedAt: new Date() },
  });

  const addressee = await prisma.user.findUnique({ where: { id: userId }, select: { username: true } });
  await notificationService.push(
    friend.requesterId,
    'FRIEND_ACCEPTED',
    `@${addressee?.username} accepted your friend request`,
    {},
    userId,
  );

  return updated;
}

export async function decline(id: string, userId: string) {
  const friend = await getOwnedRequest(id, userId);
  if (friend.addresseeId !== userId) throw ApiError.forbidden('Only the addressee can decline');
  if (friend.status !== 'PENDING') throw ApiError.badRequest('Request is not pending');

  return prisma.friend.update({
    where: { id },
    data: { status: 'DECLINED', respondedAt: new Date() },
  });
}

export async function remove(id: string, userId: string) {
  const friend = await getOwnedRequest(id, userId);
  await prisma.friend.delete({ where: { id: friend.id } });
}

export async function list(userId: string, status?: FriendStatus) {
  return prisma.friend.findMany({
    where: {
      OR: [{ requesterId: userId }, { addresseeId: userId }],
      ...(status ? { status } : {}),
    },
    include: {
      requester: { select: USER_SELECT },
      addressee: { select: USER_SELECT },
    },
    orderBy: { createdAt: 'desc' },
  });
}
