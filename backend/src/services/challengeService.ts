import { prisma } from '../config/prisma';
import { CHALLENGE_TYPES } from '../utils/constants';
import { ApiError } from '../utils/apiResponse';

export async function listChallenges() {
  return prisma.challenge.findMany({
    where: { isActive: true, isDaily: false },
    orderBy: { type: 'asc' },
  });
}

/** Deterministic pick for "today" (UTC date), created once and cached thereafter. */
export async function getDailyChallenge(date = new Date()) {
  const dayKey = date.toISOString().slice(0, 10); // YYYY-MM-DD

  const existing = await prisma.challenge.findFirst({
    where: { isDaily: true, createdAt: { gte: new Date(`${dayKey}T00:00:00.000Z`) } },
  });
  if (existing) return existing;

  // Deterministic index from the date string so every server/instance agrees
  // on the same daily challenge without needing coordination.
  let hash = 0;
  for (let i = 0; i < dayKey.length; i += 1) {
    hash = (hash * 31 + dayKey.charCodeAt(i)) >>> 0;
  }
  const type = CHALLENGE_TYPES[hash % CHALLENGE_TYPES.length];

  const template = await prisma.challenge.findFirst({ where: { type, isDaily: false } });
  if (!template) throw ApiError.internal('Challenge templates have not been seeded');

  return prisma.challenge.create({
    data: {
      type,
      title: `Daily Challenge: ${template.title}`,
      description: template.description,
      isDaily: true,
      xpReward: template.xpReward * 2,
      coinReward: template.coinReward * 2,
    },
  });
}

export interface SpinResult {
  challenge: Awaited<ReturnType<typeof listChallenges>>[number];
  serverSeed: string;
}

/** Server-authoritative wheel spin: equally weighted random pick among active challenge types. */
export async function spin(userId?: string): Promise<SpinResult> {
  const challenges = await listChallenges();
  if (challenges.length === 0) throw ApiError.internal('No challenges seeded');

  const serverSeed = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const index = Math.floor(Math.random() * challenges.length);
  const challenge = challenges[index];

  if (userId) {
    await prisma.activity.create({
      data: { userId, type: 'SPIN', metadata: { challengeId: challenge.id, serverSeed } },
    });
  }

  return { challenge, serverSeed };
}
