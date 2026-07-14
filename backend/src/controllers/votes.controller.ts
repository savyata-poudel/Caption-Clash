import { Response } from 'express';
import * as voteService from '../services/voteService';
import * as achievementService from '../services/achievementService';
import { ok } from '../utils/apiResponse';
import { AuthedRequest } from '../types';
import { ApiError } from '../utils/apiResponse';

export async function cast(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const vote = await voteService.cast(req.user.id, req.body.captionId);
  await achievementService.checkAndUnlock(req.user.id);
  ok(res, vote, 201);
}

export async function results(req: AuthedRequest, res: Response) {
  const { roomId, imageId } = req.query as { roomId?: string; imageId?: string };
  const data = await voteService.results({ roomId, imageId });
  ok(res, data);
}
