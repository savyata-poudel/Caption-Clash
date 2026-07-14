import { Response } from 'express';
import { Request } from 'express';
import * as authService from '../services/authService';
import { ok } from '../utils/apiResponse';
import { AuthedRequest } from '../types';
import { ApiError } from '../utils/apiResponse';

export async function register(req: Request, res: Response) {
  const { email, username, password } = req.body;
  const result = await authService.register(email, username, password);
  ok(res, result, 201);
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  ok(res, result);
}

export async function google(req: Request, res: Response) {
  const { idToken } = req.body;
  const result = await authService.loginWithGoogle(idToken);
  ok(res, result);
}

export async function refresh(req: Request, res: Response) {
  const { refreshToken } = req.body;
  const result = await authService.refresh(refreshToken);
  ok(res, result);
}

export async function forgotPassword(req: Request, res: Response) {
  const { email } = req.body;
  await authService.forgotPassword(email);
  ok(res, { message: 'If that email is registered, a reset link has been sent.' });
}

export async function resetPassword(req: Request, res: Response) {
  const { token, password } = req.body;
  await authService.resetPassword(token, password);
  ok(res, { message: 'Password has been reset. You can now log in.' });
}

export async function logout(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  await authService.logout(req.user.id);
  ok(res, { message: 'Logged out.' });
}

export async function me(req: AuthedRequest, res: Response) {
  if (!req.user) throw ApiError.unauthorized();
  const user = await authService.getMe(req.user.id);
  ok(res, { user });
}
