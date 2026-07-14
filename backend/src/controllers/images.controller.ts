import { Response } from 'express';
import { ImageCategory } from '@prisma/client';
import * as imageService from '../services/imageService';
import * as uploadService from '../services/uploadService';
import { ok, okPaginated } from '../utils/apiResponse';
import { AuthedRequest } from '../types';
import { ApiError } from '../utils/apiResponse';

export async function random(req: AuthedRequest, res: Response) {
  const category = req.query.category as ImageCategory | undefined;
  const exclude = ((req.query.exclude as string) ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const image = await imageService.getRandom(category, exclude);
  ok(res, image);
}

export async function upload(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const url = await uploadService.resolveUploadedUrl(req);
  const category = (req.body.category as ImageCategory) ?? 'RANDOM';
  const image = await imageService.createCommunityUpload(req.user.id, url, category);
  ok(res, image, 201);
}

export async function list(req: AuthedRequest, res: Response) {
  const query = { ...req.query } as Record<string, unknown>;
  // Non-admins may only browse approved images regardless of what they pass.
  if (!req.user?.isAdmin) query.approved = 'true';
  const { items, meta } = await imageService.listImages(query);
  okPaginated(res, items, meta);
}
