import { Response } from 'express';
import { FriendStatus } from '@prisma/client';
import * as friendService from '../services/friendService';
import { ok } from '../utils/apiResponse';
import { AuthedRequest } from '../types';
import { ApiError } from '../utils/apiResponse';

export async function sendRequest(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const friend = await friendService.sendRequest(req.user.id, req.body.addresseeUsername);
  ok(res, friend, 201);
}

export async function accept(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const friend = await friendService.accept(req.params.id, req.user.id);
  ok(res, friend);
}

export async function decline(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const friend = await friendService.decline(req.params.id, req.user.id);
  ok(res, friend);
}

export async function remove(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  await friendService.remove(req.params.id, req.user.id);
  ok(res, { message: 'Removed' });
}

export async function list(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const status = req.query.status as FriendStatus | undefined;
  const friends = await friendService.list(req.user.id, status);
  ok(res, friends);
}
