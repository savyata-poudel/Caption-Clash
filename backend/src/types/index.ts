import { Request } from 'express';

export interface AuthUser {
  id: string;
  username: string;
  isAdmin: boolean;
}

/** Express Request augmented with the authenticated user (set by requireAuth). */
export interface AuthedRequest extends Request {
  user?: AuthUser;
}

export interface SocketAuthUser {
  id: string;
  username: string;
  isAdmin: boolean;
}
