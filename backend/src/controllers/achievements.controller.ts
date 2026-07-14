import { Response } from 'express';
import * as achievementService from '../services/achievementService';
import { ok } from '../utils/apiResponse';
import { AuthedRequest } from '../types';
import { ApiError } from '../utils/apiResponse';
import { prisma } from '../config/prisma';

export async function listDefinitions(_req: AuthedRequest, res: Response) {
  const achievements = await achievementService.listDefinitions();
  ok(res, achievements);
}

export async function listForUser(req: AuthedRequest, res: Response) {
  const user = await prisma.user.findUnique({ where: { username: req.params.username } });
  if (!user) throw ApiError.notFound('User not found');
  const unlocked = await achievementService.listUnlockedForUser(user.id);
  ok(res, unlocked);
}
