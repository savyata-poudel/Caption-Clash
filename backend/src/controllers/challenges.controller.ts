import { Response } from 'express';
import * as challengeService from '../services/challengeService';
import { ok } from '../utils/apiResponse';
import { AuthedRequest } from '../types';
import * as achievementService from '../services/achievementService';

export async function list(_req: AuthedRequest, res: Response) {
  const challenges = await challengeService.listChallenges();
  ok(res, challenges);
}

export async function daily(_req: AuthedRequest, res: Response) {
  const challenge = await challengeService.getDailyChallenge();
  ok(res, challenge);
}

export async function spin(req: AuthedRequest, res: Response) {
  const result = await challengeService.spin(req.user?.id);
  if (req.user) await achievementService.checkAndUnlock(req.user.id);
  ok(res, result);
}
