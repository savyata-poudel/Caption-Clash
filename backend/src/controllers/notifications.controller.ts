import { Response } from 'express';
import * as notificationService from '../services/notificationService';
import { ok, okPaginated } from '../utils/apiResponse';
import { AuthedRequest } from '../types';
import { ApiError } from '../utils/apiResponse';

export async function list(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const { items, meta } = await notificationService.list(req.user.id, req.query as Record<string, unknown>);
  okPaginated(res, items, meta);
}

export async function markRead(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  await notificationService.markRead(req.user.id, req.params.id);
  ok(res, { message: 'Marked as read' });
}

export async function markAllRead(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  await notificationService.markAllRead(req.user.id);
  ok(res, { message: 'All marked as read' });
}
