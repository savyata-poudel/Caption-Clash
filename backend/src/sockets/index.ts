import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { env } from '../config/env';
import { verifyAccessToken } from '../utils/jwt';
import { prisma } from '../config/prisma';
import { logger } from '../utils/logger';
import { setIO, userRoom, markOnline, markOffline, getOnlineUserIds } from './ioRegistry';
import { registerRoomsNamespace } from './roomsNamespace';

const DEV_ORIGIN = 'http://localhost:5173';

function buildAllowedOrigins(): string[] {
  const origins = new Set<string>([DEV_ORIGIN]);
  env.FRONTEND_URL.split(',')
    .map((o) => o.trim())
    .filter(Boolean)
    .forEach((o) => origins.add(o));
  return Array.from(origins);
}

interface SocketAuth {
  userId: string;
  username: string;
  isAdmin: boolean;
}

function authenticateSocket(token: string | undefined): SocketAuth | null {
  if (!token) return null;
  try {
    const payload = verifyAccessToken(token);
    return { userId: payload.sub, username: payload.username, isAdmin: payload.isAdmin };
  } catch {
    return null;
  }
}

async function getOnlineFriendIds(userId: string): Promise<string[]> {
  const online = new Set(getOnlineUserIds());
  const friends = await prisma.friend.findMany({
    where: { status: 'ACCEPTED', OR: [{ requesterId: userId }, { addresseeId: userId }] },
  });
  const friendIds = friends.map((f) => (f.requesterId === userId ? f.addresseeId : f.requesterId));
  return friendIds.filter((id) => online.has(id));
}

async function broadcastPresenceToFriends(io: Server, userId: string): Promise<void> {
  const friends = await prisma.friend.findMany({
    where: { status: 'ACCEPTED', OR: [{ requesterId: userId }, { addresseeId: userId }] },
  });
  const friendIds = friends.map((f) => (f.requesterId === userId ? f.addresseeId : f.requesterId));
  await Promise.all(
    friendIds.map(async (friendId) => {
      const onlineFriendIds = await getOnlineFriendIds(friendId);
      io.of('/').to(userRoom(friendId)).emit('presence:friends', onlineFriendIds);
    }),
  );
}

export function initSockets(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: buildAllowedOrigins(), credentials: true },
  });
  setIO(io);

  // ── Default namespace: auth-gated, handles notifications + friend presence ──
  io.of('/').use((socket: Socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ??
      (socket.handshake.query?.token as string | undefined);
    const auth = authenticateSocket(token);
    if (!auth) {
      next(new Error('Unauthorized: invalid or missing token'));
      return;
    }
    socket.data.auth = auth;
    next();
  });

  io.of('/').on('connection', (socket: Socket) => {
    const auth = socket.data.auth as SocketAuth;
    socket.join(userRoom(auth.userId));
    markOnline(auth.userId, socket.id);
    logger.debug(`socket connected: user=${auth.username} socket=${socket.id}`);

    getOnlineFriendIds(auth.userId)
      .then((onlineFriendIds) => socket.emit('presence:friends', onlineFriendIds))
      .catch((err) => logger.error('presence:friends emit failed', err));

    broadcastPresenceToFriends(io, auth.userId).catch((err) =>
      logger.error('broadcastPresenceToFriends failed', err),
    );

    socket.on('disconnect', () => {
      markOffline(auth.userId, socket.id);
      broadcastPresenceToFriends(io, auth.userId).catch((err) =>
        logger.error('broadcastPresenceToFriends failed', err),
      );
    });
  });

  // ── /rooms namespace: real-time game engine ──
  registerRoomsNamespace(io);

  return io;
}
