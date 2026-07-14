import { Server, Socket } from 'socket.io';
import { prisma } from '../config/prisma';
import { verifyAccessToken } from '../utils/jwt';
import { logger } from '../utils/logger';
import * as captionService from '../services/captionService';
import * as voteService from '../services/voteService';
import {
  emitRoomState,
  startGame,
  handleCaptionSubmitted,
  handleVoteCast,
  getState,
} from './roomGameEngine';

interface SocketAuth {
  userId: string;
  username: string;
  isAdmin: boolean;
}

function getAuth(socket: Socket): SocketAuth | null {
  return (socket.data.auth as SocketAuth | undefined) ?? null;
}

function emitError(socket: Socket, message: string) {
  socket.emit('error', { message });
}

async function ensureMembership(roomId: string, userId: string) {
  const room = await prisma.room.findUnique({ where: { id: roomId }, include: { members: true } });
  if (!room) return { room: null, isMember: false };
  const isMember = room.members.some((m) => m.userId === userId);
  return { room, isMember };
}

const CAPACITY_MAX: Record<string, number> = { TWO: 2, FOUR: 4, EIGHT: 8, TEN: 10 };

export function registerRoomsNamespace(io: Server): void {
  const nsp = io.of('/rooms');

  nsp.on('connection', (socket: Socket) => {
    logger.debug(`/rooms socket connected: ${socket.id}`);

    socket.on('room:join', async (payload: { roomId: string; token: string }) => {
      try {
        const { roomId, token } = payload ?? {};
        if (!roomId || !token) return emitError(socket, 'roomId and token are required');

        let authPayload;
        try {
          authPayload = verifyAccessToken(token);
        } catch {
          return emitError(socket, 'Invalid or expired token');
        }
        const auth: SocketAuth = {
          userId: authPayload.sub,
          username: authPayload.username,
          isAdmin: authPayload.isAdmin,
        };
        socket.data.auth = auth;
        socket.data.roomId = roomId;

        const { room, isMember } = await ensureMembership(roomId, auth.userId);
        if (!room) return emitError(socket, 'Room not found');

        if (!isMember) {
          if (room.status !== 'LOBBY') return emitError(socket, 'Room already started');
          const max = CAPACITY_MAX[room.capacity] ?? 4;
          if (room.members.length >= max) return emitError(socket, 'Room is full');
          await prisma.roomMember.create({ data: { roomId, userId: auth.userId } });
          socket.join(roomId);
          nsp.to(roomId).emit('room:member_joined', { userId: auth.userId, username: auth.username });
        } else {
          socket.join(roomId);
        }

        await emitRoomState(io, roomId);
      } catch (err) {
        logger.error('room:join failed', err);
        emitError(socket, 'Failed to join room');
      }
    });

    socket.on('room:leave', async (payload: { roomId: string }) => {
      try {
        const auth = getAuth(socket);
        if (!auth) return emitError(socket, 'Not authenticated — send room:join first');
        const roomId = payload?.roomId ?? socket.data.roomId;
        if (!roomId) return emitError(socket, 'roomId is required');

        const room = await prisma.room.findUnique({ where: { id: roomId } });
        if (room && room.status === 'LOBBY') {
          await prisma.roomMember.deleteMany({ where: { roomId, userId: auth.userId } });
        }
        socket.leave(roomId);
        nsp.to(roomId).emit('room:member_left', { userId: auth.userId });
        await emitRoomState(io, roomId);
      } catch (err) {
        logger.error('room:leave failed', err);
        emitError(socket, 'Failed to leave room');
      }
    });

    socket.on('room:ready', async (payload: { roomId: string }) => {
      try {
        const auth = getAuth(socket);
        if (!auth) return emitError(socket, 'Not authenticated — send room:join first');
        const roomId = payload?.roomId ?? socket.data.roomId;
        if (!roomId) return emitError(socket, 'roomId is required');

        const member = await prisma.roomMember.findUnique({
          where: { roomId_userId: { roomId, userId: auth.userId } },
        });
        if (!member) return emitError(socket, 'You are not a member of this room');

        await prisma.roomMember.update({ where: { id: member.id }, data: { isReady: !member.isReady } });
        await emitRoomState(io, roomId);
      } catch (err) {
        logger.error('room:ready failed', err);
        emitError(socket, 'Failed to update ready state');
      }
    });

    socket.on('room:start', async (payload: { roomId: string }) => {
      try {
        const auth = getAuth(socket);
        if (!auth) return emitError(socket, 'Not authenticated — send room:join first');
        const roomId = payload?.roomId ?? socket.data.roomId;
        if (!roomId) return emitError(socket, 'roomId is required');

        const room = await prisma.room.findUnique({ where: { id: roomId }, include: { members: true } });
        if (!room) return emitError(socket, 'Room not found');
        if (room.hostId !== auth.userId) return emitError(socket, 'Only the host can start the game');
        if (room.status !== 'LOBBY') return emitError(socket, 'Room already started');
        if (room.members.length < 2) return emitError(socket, 'Need at least 2 players to start');
        if (!room.challengeId) {
          const anyChallenge = await prisma.challenge.findFirst({ where: { isActive: true, isDaily: false } });
          if (anyChallenge) await prisma.room.update({ where: { id: roomId }, data: { challengeId: anyChallenge.id } });
        }

        await startGame(io, roomId);
      } catch (err) {
        logger.error('room:start failed', err);
        emitError(socket, 'Failed to start game');
      }
    });

    socket.on('caption:submit', async (payload: { roomId: string; text: string }) => {
      try {
        const auth = getAuth(socket);
        if (!auth) return emitError(socket, 'Not authenticated — send room:join first');
        const roomId = payload?.roomId ?? socket.data.roomId;
        const text = payload?.text?.trim();
        if (!roomId || !text) return emitError(socket, 'roomId and text are required');

        const room = await prisma.room.findUnique({ where: { id: roomId } });
        if (!room || room.status !== 'IN_PROGRESS') {
          return emitError(socket, 'Room is not accepting captions right now');
        }

        const existing = await prisma.caption.findFirst({
          where: { roomId, authorId: auth.userId, round: room.currentRound },
        });
        if (existing) return emitError(socket, 'You already submitted a caption this round');

        // The current round's active image lives in the in-memory game engine
        // state (Room itself only stores the current round number).
        const state = getState(roomId);

        await captionService.create(auth.userId, {
          text,
          imageId: state.imageId ?? undefined,
          challengeId: room.challengeId ?? undefined,
          roomId,
          round: room.currentRound,
        });

        await handleCaptionSubmitted(io, roomId, auth.userId);
      } catch (err) {
        logger.error('caption:submit failed', err);
        emitError(socket, 'Failed to submit caption');
      }
    });

    socket.on('vote:cast', async (payload: { roomId: string; captionId: string }) => {
      try {
        const auth = getAuth(socket);
        if (!auth) return emitError(socket, 'Not authenticated — send room:join first');
        const roomId = payload?.roomId ?? socket.data.roomId;
        const { captionId } = payload ?? {};
        if (!roomId || !captionId) return emitError(socket, 'roomId and captionId are required');

        await voteService.cast(auth.userId, captionId);
        await handleVoteCast(io, roomId, auth.userId);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to cast vote';
        emitError(socket, message);
      }
    });

    socket.on('disconnect', () => {
      logger.debug(`/rooms socket disconnected: ${socket.id}`);
    });
  });
}
