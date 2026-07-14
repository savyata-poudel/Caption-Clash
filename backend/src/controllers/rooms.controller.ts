import { Response } from 'express';
import * as roomService from '../services/roomService';
import { ok, okPaginated } from '../utils/apiResponse';
import { AuthedRequest } from '../types';
import { ApiError } from '../utils/apiResponse';

export async function create(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const result = await roomService.create(req.user.id, req.body);
  ok(res, result, 201);
}

export async function join(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const room = await roomService.joinByCodeOrId(req.user.id, req.body);
  ok(res, room);
}

export async function getByCode(req: AuthedRequest, res: Response) {
  const room = await roomService.getByCode(req.params.code);
  ok(res, room);
}

export async function listPublic(req: AuthedRequest, res: Response) {
  const { items, meta } = await roomService.listPublic(req.query as Record<string, unknown>);
  okPaginated(res, items, meta);
}

export async function cancel(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  await roomService.cancel(req.params.id, req.user.id);
  ok(res, { message: 'Room cancelled' });
}
