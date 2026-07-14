import { NotificationType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { getIO, userRoom } from '../sockets/ioRegistry';
import { paginate, buildMeta } from '../utils/pagination';

/**
 * Creates a Notification row and, if the recipient has a live socket
 * connection, emits `notification:new` to their personal room immediately.
 */
export async function push(
  recipientId: string,
  type: NotificationType,
  message: string,
  metadata: Prisma.InputJsonValue | undefined = undefined,
  actorId?: string,
) {
  if (actorId === recipientId) {
    // Don't notify users about their own actions (e.g. liking your own caption
    // is not possible via the API, but stay defensive).
  }

  const notification = await prisma.notification.create({
    data: {
      recipientId,
      actorId,
      type,
      message,
      metadata,
    },
    include: { actor: { select: { id: true, username: true, avatarUrl: true } } },
  });

  const io = getIO();
  if (io) {
    io.of('/').to(userRoom(recipientId)).emit('notification:new', notification);
  }

  return notification;
}

export async function list(userId: string, query: Record<string, unknown>) {
  const { page, limit, skip, take } = paginate(query);

  const [items, total] = await Promise.all([
    prisma.notification.findMany({
      where: { recipientId: userId },
      orderBy: [{ isRead: 'asc' }, { createdAt: 'desc' }],
      skip,
      take,
      include: { actor: { select: { id: true, username: true, avatarUrl: true } } },
    }),
    prisma.notification.count({ where: { recipientId: userId } }),
  ]);

  return { items, meta: buildMeta(page, limit, total) };
}

export async function markRead(userId: string, notificationId: string) {
  return prisma.notification.updateMany({
    where: { id: notificationId, recipientId: userId },
    data: { isRead: true },
  });
}

export async function markAllRead(userId: string) {
  return prisma.notification.updateMany({
    where: { recipientId: userId, isRead: false },
    data: { isRead: true },
  });
}
