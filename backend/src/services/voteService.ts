import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiResponse';

export async function cast(voterId: string, captionId: string) {
  const caption = await prisma.caption.findUnique({ where: { id: captionId } });
  if (!caption) throw ApiError.notFound('Caption not found');
  if (caption.authorId === voterId) {
    throw ApiError.badRequest('You cannot vote for your own caption', 'SELF_VOTE_FORBIDDEN');
  }

  // Enforce one vote per round: if this caption belongs to a room round (or an
  // image+challenge context), reject if the voter already voted for a
  // different caption in that same context.
  const contextWhere = caption.roomId
    ? { roomId: caption.roomId, round: caption.round }
    : caption.imageId
      ? { imageId: caption.imageId, challengeId: caption.challengeId ?? undefined }
      : undefined;

  if (contextWhere) {
    const siblingCaptionIds = (
      await prisma.caption.findMany({ where: contextWhere, select: { id: true } })
    ).map((c) => c.id);

    const existingVote = await prisma.vote.findFirst({
      where: { voterId, captionId: { in: siblingCaptionIds } },
    });
    if (existingVote) {
      throw ApiError.conflict('You already voted in this round', 'ALREADY_VOTED');
    }
  } else {
    const existingVote = await prisma.vote.findUnique({
      where: { captionId_voterId: { captionId, voterId } },
    });
    if (existingVote) throw ApiError.conflict('Already voted for this caption', 'ALREADY_VOTED');
  }

  const [vote] = await prisma.$transaction([
    prisma.vote.create({ data: { captionId, voterId } }),
    prisma.caption.update({ where: { id: captionId }, data: { voteCount: { increment: 1 } } }),
  ]);

  return vote;
}

export async function results({ roomId, imageId }: { roomId?: string; imageId?: string }) {
  if (!roomId && !imageId) {
    throw ApiError.badRequest('roomId or imageId query param is required');
  }

  const captions = await prisma.caption.findMany({
    where: { ...(roomId ? { roomId } : {}), ...(imageId ? { imageId } : {}) },
    include: { author: { select: { id: true, username: true, avatarUrl: true } }, votes: true },
    orderBy: { voteCount: 'desc' },
  });

  const winner = captions[0];
  return {
    captions: captions.map((c) => ({
      id: c.id,
      text: c.text,
      authorId: c.authorId,
      author: c.author,
      voteCount: c.voteCount,
      isWinner: winner ? c.id === winner.id && c.voteCount > 0 : false,
    })),
    winnerCaptionId: winner && winner.voteCount > 0 ? winner.id : null,
  };
}
