import { Response } from 'express';
import * as searchService from '../services/searchService';
import { ok } from '../utils/apiResponse';
import { AuthedRequest } from '../types';

export async function search(req: AuthedRequest, res: Response) {
  const q = (req.query.q as string) ?? '';
  const type = req.query.type as 'users' | 'captions' | 'challenges' | undefined;
  const results = await searchService.search(q, type);
  ok(res, results);
}
