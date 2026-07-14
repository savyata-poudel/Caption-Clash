import { Response } from 'express';
import * as adminService from '../services/adminService';
import { ok, okPaginated } from '../utils/apiResponse';
import { AuthedRequest } from '../types';

export async function stats(_req: AuthedRequest, res: Response) {
  const data = await adminService.getStats();
  ok(res, data);
}

export async function listUsers(req: AuthedRequest, res: Response) {
  const { items, meta } = await adminService.listUsers(req.query as Record<string, unknown>);
  okPaginated(res, items, meta);
}

export async function updateUser(req: AuthedRequest, res: Response) {
  const user = await adminService.updateUser(req.params.id, req.body);
  ok(res, user);
}

export async function listPendingImages(req: AuthedRequest, res: Response) {
  const { items, meta } = await adminService.listPendingImages(req.query as Record<string, unknown>);
  okPaginated(res, items, meta);
}

export async function approveImage(req: AuthedRequest, res: Response) {
  const image = await adminService.approveImage(req.params.id);
  ok(res, image);
}

export async function rejectImage(req: AuthedRequest, res: Response) {
  await adminService.rejectImage(req.params.id);
  ok(res, { message: 'Image rejected and removed' });
}

export async function listReports(req: AuthedRequest, res: Response) {
  const { items, meta } = await adminService.listReports(req.query as Record<string, unknown>);
  okPaginated(res, items, meta);
}

export async function resolveReport(req: AuthedRequest, res: Response) {
  const report = await adminService.resolveReport(req.params.id, req.body.status);
  ok(res, report);
}

export async function createChallenge(req: AuthedRequest, res: Response) {
  const challenge = await adminService.createChallenge(req.body);
  ok(res, challenge, 201);
}

export async function updateChallenge(req: AuthedRequest, res: Response) {
  const challenge = await adminService.updateChallenge(req.params.id, req.body);
  ok(res, challenge);
}
