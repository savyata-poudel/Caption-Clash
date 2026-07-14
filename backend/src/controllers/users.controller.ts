import { Response } from 'express';
import * as userService from '../services/userService';
import * as uploadService from '../services/uploadService';
import { ok } from '../utils/apiResponse';
import { AuthedRequest } from '../types';
import { ApiError } from '../utils/apiResponse';

export async function getProfile(req: AuthedRequest, res: Response) {
  const profile = await userService.getPublicProfile(req.params.username, req.user?.id);
  ok(res, profile);
}

export async function updateMe(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const user = await userService.updateMe(req.user.id, req.body);
  ok(res, user);
}

export async function uploadAvatar(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const url = await uploadService.resolveUploadedUrl(req);
  const user = await userService.setAvatar(req.user.id, url);
  ok(res, user);
}

export async function listFriends(req: AuthedRequest, res: Response) {
  const friends = await userService.listFriendsOf(req.params.username);
  ok(res, friends);
}

export async function follow(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  await userService.follow(req.user.id, req.params.username);
  ok(res, { message: 'Followed' });
}

export async function unfollow(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  await userService.unfollow(req.user.id, req.params.username);
  ok(res, { message: 'Unfollowed' });
}

export async function search(req: AuthedRequest, res: Response) {
  const q = (req.query.q as string) ?? '';
  const results = await userService.searchUsers(q);
  ok(res, results);
}
