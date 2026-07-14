import { RoomCapacity, RoomVisibility } from '@prisma/client';
import { prisma } from '../config/prisma';
import { generateRoomCode } from '../utils/roomCode';
import { paginate, buildMeta } from '../utils/pagination';
import { ApiError } from '../utils/apiResponse';

const ROOM_INCLUDE = {
  host: { select: { id: true, username: true, avatarUrl: true } },
  challenge: true,
  members: {
    include: { user: { select: { id: true, username: true, avatarUrl: true, level: true } } },
  },
} as const;

export interface CreateRoomInput {
  visibility?: RoomVisibility;
  capacity?: RoomCapacity;
  challengeId?: string;
  roundTimeSec?: number;
  totalRounds?: number;
}

export async function create(hostId: string, input: CreateRoomInput) {
  let code = generateRoomCode();
  // Extremely unlikely to collide, but guard anyway.
  for (let attempts = 0; attempts < 5; attempts += 1) {
    // eslint-disable-next-line no-await-in-loop
    const existing = await prisma.room.findUnique({ where: { code } });
    if (!existing) break;
    code = generateRoomCode();
  }

  const room = await prisma.room.create({
    data: {
      code,
      hostId,
      visibility: input.visibility ?? 'PRIVATE',
      capacity: input.capacity ?? 'FOUR',
      challengeId: input.challengeId,
      roundTimeSec: input.roundTimeSec ?? 30,
      totalRounds: input.totalRounds ?? 3,
      members: { create: { userId: hostId, isReady: false } },
    },
    include: ROOM_INCLUDE,
  });

  return {
    room,
    qr: { code: room.code, joinUrl: `/join/${room.code}` },
  };
}

const CAPACITY_MAX: Record<RoomCapacity, number> = { TWO: 2, FOUR: 4, EIGHT: 8, TEN: 10 };

export async function joinByCodeOrId(userId: string, { code, roomId }: { code?: string; roomId?: string }) {
  if (!code && !roomId) throw ApiError.badRequest('code or roomId is required');

  const room = await prisma.room.findFirst({
    where: code ? { code: code.toUpperCase() } : { id: roomId },
    include: { members: true },
  });
  if (!room) throw ApiError.notFound('Room not found');
  if (room.status !== 'LOBBY') throw ApiError.conflict('This room has already started or finished');

  const alreadyMember = room.members.some((m) => m.userId === userId);
  if (!alreadyMember) {
    const max = CAPACITY_MAX[room.capacity];
    if (room.members.length >= max) throw ApiError.conflict('Room is full');
    await prisma.roomMember.create({ data: { roomId: room.id, userId } });
  }

  return prisma.room.findUniqueOrThrow({ where: { id: room.id }, include: ROOM_INCLUDE });
}

export async function getByCode(code: string) {
  const room = await prisma.room.findUnique({ where: { code: code.toUpperCase() }, include: ROOM_INCLUDE });
  if (!room) throw ApiError.notFound('Room not found');
  return room;
}

export async function listPublic(query: Record<string, unknown>) {
  const { page, limit, skip, take } = paginate(query);
  const where = { visibility: 'PUBLIC' as const, status: 'LOBBY' as const };
  const [items, total] = await Promise.all([
    prisma.room.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take, include: ROOM_INCLUDE }),
    prisma.room.count({ where }),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

export async function cancel(roomId: string, userId: string) {
  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room) throw ApiError.notFound('Room not found');
  if (room.hostId !== userId) throw ApiError.forbidden('Only the host can cancel this room');
  if (room.status !== 'LOBBY') throw ApiError.conflict('Room already in progress or finished');

  await prisma.room.delete({ where: { id: roomId } });
}
