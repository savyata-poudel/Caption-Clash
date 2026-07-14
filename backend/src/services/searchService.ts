import { prisma } from '../config/prisma';
import { CHALLENGE_META } from '../utils/constants';

export type SearchType = 'users' | 'captions' | 'challenges';

export async function search(q: string, type?: SearchType) {
  const query = q.trim();
  if (!query) return { users: [], captions: [], challenges: [] };

  const results: {
    users?: unknown[];
    captions?: unknown[];
    challenges?: unknown[];
  } = {};

  if (!type || type === 'users') {
    results.users = await prisma.user.findMany({
      where: {
        OR: [
          { username: { contains: query, mode: 'insensitive' } },
          { bio: { contains: query, mode: 'insensitive' } },
        ],
      },
      select: { id: true, username: true, avatarUrl: true, bio: true, level: true },
      take: 20,
    });
  }

  if (!type || type === 'captions') {
    results.captions = await prisma.caption.findMany({
      where: { text: { contains: query, mode: 'insensitive' } },
      include: { author: { select: { id: true, username: true, avatarUrl: true } } },
      take: 20,
      orderBy: { createdAt: 'desc' },
    });
  }

  if (!type || type === 'challenges') {
    const q2 = query.toLowerCase();
    const staticMatches = CHALLENGE_META.filter(
      (c) => c.title.toLowerCase().includes(q2) || c.description.toLowerCase().includes(q2),
    );
    const dbChallenges = await prisma.challenge.findMany({
      where: {
        isActive: true,
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: 20,
    });
    const seenTypes = new Set(dbChallenges.map((c) => c.type));
    results.challenges = [
      ...dbChallenges,
      ...staticMatches.filter((m) => !seenTypes.has(m.type)),
    ];
  }

  return results;
}
