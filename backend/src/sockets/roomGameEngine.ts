import { Server } from 'socket.io';
import { prisma } from '../config/prisma';
import { logger } from '../utils/logger';
import * as imageService from '../services/imageService';
import * as xpService from '../services/xpService';
import * as achievementService from '../services/achievementService';
import * as notificationService from '../services/notificationService';

/** How long the voting phase lasts, in seconds (not stored on Room; game-engine constant). */
export const VOTING_TIME_SEC = 20;
/** Pause between a round's result reveal and the next round starting, in seconds. */
const RESULT_PAUSE_SEC = 6;

type Phase = 'LOBBY' | 'ROUND' | 'VOTING' | 'RESULT' | 'FINISHED';

interface RoomGameState {
  phase: Phase;
  round: number;
  imageId: string | null;
  challengeId: string | null;
  endsAt: number | null;
  usedImageIds: string[];
  submittedUserIds: Set<string>;
  votedUserIds: Set<string>;
  timer: ReturnType<typeof setTimeout> | null;
}

const gameStates = new Map<string, RoomGameState>();

function getOrInitState(roomId: string): RoomGameState {
  let state = gameStates.get(roomId);
  if (!state) {
    state = {
      phase: 'LOBBY',
      round: 0,
      imageId: null,
      challengeId: null,
      endsAt: null,
      usedImageIds: [],
      submittedUserIds: new Set(),
      votedUserIds: new Set(),
      timer: null,
    };
    gameStates.set(roomId, state);
  }
  return state;
}

function clearTimer(state: RoomGameState) {
  if (state.timer) {
    clearTimeout(state.timer);
    state.timer = null;
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function getRoomWithMembers(roomId: string) {
  return prisma.room.findUnique({
    where: { id: roomId },
    include: {
      members: { include: { user: { select: { id: true, username: true, avatarUrl: true, level: true } } } },
      challenge: true,
    },
  });
}

export async function emitRoomState(io: Server, roomId: string) {
  const room = await getRoomWithMembers(roomId);
  if (!room) return;
  const state = getOrInitState(roomId);
  io.of('/rooms').to(roomId).emit('room:state', {
    id: room.id,
    code: room.code,
    status: room.status,
    hostId: room.hostId,
    capacity: room.capacity,
    visibility: room.visibility,
    currentRound: room.currentRound,
    totalRounds: room.totalRounds,
    roundTimeSec: room.roundTimeSec,
    challenge: room.challenge,
    members: room.members.map((m) => ({
      userId: m.userId,
      user: m.user,
      isReady: m.isReady,
      score: m.score,
    })),
    phase: state.phase,
    endsAt: state.endsAt,
  });
}

export async function startGame(io: Server, roomId: string): Promise<void> {
  const room = await getRoomWithMembers(roomId);
  if (!room) return;

  await prisma.room.update({ where: { id: roomId }, data: { status: 'IN_PROGRESS', startedAt: new Date(), currentRound: 1 } });
  await startRound(io, roomId, 1);
}

export async function startRound(io: Server, roomId: string, roundNumber: number): Promise<void> {
  const room = await getRoomWithMembers(roomId);
  if (!room) return;

  const state = getOrInitState(roomId);
  clearTimer(state);

  let image;
  try {
    image = await imageService.getRandom(undefined, state.usedImageIds);
  } catch (err) {
    logger.error(`Room ${roomId}: failed to pick an image for round ${roundNumber}`, err);
    io.of('/rooms').to(roomId).emit('error', { message: 'No images available to start the round.' });
    return;
  }
  state.usedImageIds.push(image.id);
  state.phase = 'ROUND';
  state.round = roundNumber;
  state.imageId = image.id;
  state.challengeId = room.challengeId;
  state.submittedUserIds = new Set();
  state.votedUserIds = new Set();

  const endsAt = Date.now() + room.roundTimeSec * 1000;
  state.endsAt = endsAt;

  await prisma.room.update({ where: { id: roomId }, data: { currentRound: roundNumber } });

  io.of('/rooms').to(roomId).emit('round:started', {
    round: roundNumber,
    image,
    challenge: room.challenge,
    endsAt,
  });
  await emitRoomState(io, roomId);

  state.timer = setTimeout(() => {
    transitionToVoting(io, roomId).catch((err) => logger.error(`Room ${roomId}: transitionToVoting failed`, err));
  }, room.roundTimeSec * 1000);
}

export async function handleCaptionSubmitted(io: Server, roomId: string, userId: string): Promise<void> {
  const state = getOrInitState(roomId);
  if (state.phase !== 'ROUND') return;
  state.submittedUserIds.add(userId);

  io.of('/rooms').to(roomId).emit('round:caption_submitted', { userId });

  const room = await prisma.room.findUnique({ where: { id: roomId }, include: { members: true } });
  if (room && state.submittedUserIds.size >= room.members.length) {
    clearTimer(state);
    await transitionToVoting(io, roomId);
  }
}

export async function transitionToVoting(io: Server, roomId: string): Promise<void> {
  const state = getOrInitState(roomId);
  if (state.phase === 'VOTING' || state.phase === 'RESULT' || state.phase === 'FINISHED') return;
  clearTimer(state);
  state.phase = 'VOTING';
  state.votedUserIds = new Set();

  await prisma.room.update({ where: { id: roomId }, data: { status: 'VOTING' } });

  const captions = await prisma.caption.findMany({
    where: { roomId, round: state.round },
    select: { id: true, text: true, authorId: true },
  });

  const endsAt = Date.now() + VOTING_TIME_SEC * 1000;
  state.endsAt = endsAt;

  io.of('/rooms').to(roomId).emit('voting:started', { captions: shuffle(captions), endsAt });
  await emitRoomState(io, roomId);

  state.timer = setTimeout(() => {
    transitionToResult(io, roomId).catch((err) => logger.error(`Room ${roomId}: transitionToResult failed`, err));
  }, VOTING_TIME_SEC * 1000);
}

export async function handleVoteCast(io: Server, roomId: string, voterId: string): Promise<void> {
  const state = getOrInitState(roomId);
  if (state.phase !== 'VOTING') return;
  state.votedUserIds.add(voterId);

  const tally = await prisma.caption.findMany({
    where: { roomId, round: state.round },
    select: { id: true, voteCount: true },
  });
  io.of('/rooms').to(roomId).emit('voting:tally', { tally });

  const room = await prisma.room.findUnique({ where: { id: roomId }, include: { members: true } });
  if (room && state.votedUserIds.size >= room.members.length) {
    clearTimer(state);
    await transitionToResult(io, roomId);
  }
}

export async function transitionToResult(io: Server, roomId: string): Promise<void> {
  const state = getOrInitState(roomId);
  if (state.phase === 'RESULT' || state.phase === 'FINISHED') return;
  clearTimer(state);
  state.phase = 'RESULT';

  const room = await prisma.room.findUnique({ where: { id: roomId }, include: { challenge: true } });
  if (!room) return;

  const captions = await prisma.caption.findMany({
    where: { roomId, round: state.round },
    orderBy: { voteCount: 'desc' },
  });

  const winner = captions.find((c) => c.voteCount > 0) ?? null;
  const xpAwarded = winner ? room.challenge?.xpReward ?? 50 : 0;
  const coinsAwarded = winner ? room.challenge?.coinReward ?? 10 : 0;

  if (winner) {
    await prisma.caption.update({ where: { id: winner.id }, data: { isWinner: true } });
    await prisma.roomMember.updateMany({
      where: { roomId, userId: winner.authorId },
      data: { score: { increment: 1 } },
    });
    await xpService.recordWin(winner.authorId, { xp: xpAwarded, coins: coinsAwarded });
    await achievementService.checkAndUnlock(winner.authorId);
    await notificationService.push(
      winner.authorId,
      'ROUND_WON',
      `Your caption won round ${state.round}! +${xpAwarded} XP`,
      { roomId, round: state.round, xpAwarded },
    );
  }

  io.of('/rooms').to(roomId).emit('round:result', {
    winnerCaptionId: winner?.id ?? null,
    winnerUserId: winner?.authorId ?? null,
    xpAwarded,
    tally: captions.map((c) => ({ id: c.id, authorId: c.authorId, voteCount: c.voteCount })),
  });
  await emitRoomState(io, roomId);

  const nextRound = state.round + 1;
  if (nextRound > room.totalRounds) {
    state.timer = setTimeout(() => {
      finishGame(io, roomId).catch((err) => logger.error(`Room ${roomId}: finishGame failed`, err));
    }, RESULT_PAUSE_SEC * 1000);
  } else {
    state.timer = setTimeout(() => {
      startRound(io, roomId, nextRound).catch((err) => logger.error(`Room ${roomId}: startRound failed`, err));
    }, RESULT_PAUSE_SEC * 1000);
  }
}

export async function finishGame(io: Server, roomId: string): Promise<void> {
  const state = getOrInitState(roomId);
  clearTimer(state);
  state.phase = 'FINISHED';

  await prisma.room.update({ where: { id: roomId }, data: { status: 'FINISHED', finishedAt: new Date() } });

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: { members: { include: { user: { select: { id: true, username: true, avatarUrl: true } } } } },
  });
  if (!room) return;

  const finalScores = [...room.members]
    .sort((a, b) => b.score - a.score)
    .map((m) => ({ userId: m.userId, user: m.user, score: m.score }));

  io.of('/rooms').to(roomId).emit('game:finished', { finalScores });
  gameStates.delete(roomId);
}

export function getState(roomId: string): RoomGameState {
  return getOrInitState(roomId);
}

export function clearRoomState(roomId: string): void {
  const state = gameStates.get(roomId);
  if (state) clearTimer(state);
  gameStates.delete(roomId);
}
