import { Response } from 'express';
import * as dailyService from '../services/dailyService';
import { ok } from '../utils/apiResponse';
import { AuthedRequest } from '../types';
import { ApiError } from '../utils/apiResponse';

export async function claim(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const result = await dailyService.claim(req.user.id);
  ok(res, result);
}
