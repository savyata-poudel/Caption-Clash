import { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { ApiError } from '../utils/apiResponse';
import { AuthedRequest } from '../types';

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.slice(7);
  return null;
}

/** Requires a valid access token; 401s otherwise. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    next(ApiError.unauthorized('Missing access token'));
    return;
  }
  try {
    const payload = verifyAccessToken(token);
    (req as AuthedRequest).user = {
      id: payload.sub,
      username: payload.username,
      isAdmin: payload.isAdmin,
    };
    next();
  } catch {
    next(ApiError.unauthorized('Invalid or expired access token'));
  }
}

/** Populates req.user if a valid token is present, but never rejects. */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    next();
    return;
  }
  try {
    const payload = verifyAccessToken(token);
    (req as AuthedRequest).user = {
      id: payload.sub,
      username: payload.username,
      isAdmin: payload.isAdmin,
    };
  } catch {
    // ignore invalid token, treat as anonymous
  }
  next();
}

/** Must run after requireAuth. 403s if the user is not an admin. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  const user = (req as AuthedRequest).user;
  if (!user?.isAdmin) {
    next(ApiError.forbidden('Admin access required'));
    return;
  }
  next();
}
