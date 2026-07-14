import { Response } from 'express';
import * as captionService from '../services/captionService';
import { ok, okPaginated } from '../utils/apiResponse';
import { AuthedRequest } from '../types';
import { ApiError } from '../utils/apiResponse';

export async function create(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const caption = await captionService.create(req.user.id, req.body);
  ok(res, caption, 201);
}

export async function list(req: AuthedRequest, res: Response) {
  const { items, meta } = await captionService.list(req.query as Record<string, unknown>);
  okPaginated(res, items, meta);
}

export async function getById(req: AuthedRequest, res: Response) {
  const caption = await captionService.getById(req.params.id);
  ok(res, caption);
}

export async function remove(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  await captionService.remove(req.params.id, req.user);
  ok(res, { message: 'Deleted' });
}

export async function like(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  await captionService.like(req.user.id, req.params.id);
  ok(res, { message: 'Liked' });
}

export async function unlike(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  await captionService.unlike(req.user.id, req.params.id);
  ok(res, { message: 'Unliked' });
}

export async function addComment(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const comment = await captionService.addComment(req.user.id, req.params.id, req.body.text);
  ok(res, comment, 201);
}

export async function listComments(req: AuthedRequest, res: Response) {
  const { items, meta } = await captionService.listComments(req.params.id, req.query as Record<string, unknown>);
  okPaginated(res, items, meta);
}
