import { Response } from 'express';
import { LeaderboardScope } from '@prisma/client';
import * as leaderboardService from '../services/leaderboardService';
import { okPaginated } from '../utils/apiResponse';
import { AuthedRequest } from '../types';

export async function get(req: AuthedRequest, res: Response) {
  const scope = ((req.query.scope as string) ?? 'GLOBAL').toUpperCase() as LeaderboardScope;
  const { items, meta } = await leaderboardService.getLeaderboard(
    scope,
    req.query as Record<string, unknown>,
    req.user?.id,
  );
  okPaginated(res, items, meta);
}
