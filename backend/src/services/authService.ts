import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../config/prisma';
import { env, googleAuthConfigured } from '../config/env';
import { ApiError } from '../utils/apiResponse';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { logger } from '../utils/logger';

const SALT_ROUNDS = 10;

function publicUser(user: {
  id: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  bio: string | null;
  xp: number;
  level: number;
  coins: number;
  streak: number;
  totalChallenges: number;
  totalWins: number;
  winRate: number;
  isAdmin: boolean;
  createdAt: Date;
}) {
  return user;
}

async function issueTokens(user: { id: string; username: string; isAdmin: boolean }) {
  const accessToken = signAccessToken({ sub: user.id, username: user.username, isAdmin: user.isAdmin });
  const { token: refreshToken } = signRefreshToken(user.id);
  const refreshTokenHash = await bcrypt.hash(refreshToken, SALT_ROUNDS);
  await prisma.user.update({ where: { id: user.id }, data: { refreshTokenHash } });
  return { accessToken, refreshToken };
}

const USER_SELECT = {
  id: true,
  email: true,
  username: true,
  avatarUrl: true,
  bio: true,
  xp: true,
  level: true,
  coins: true,
  streak: true,
  totalChallenges: true,
  totalWins: true,
  winRate: true,
  isAdmin: true,
  createdAt: true,
} as const;

export async function register(email: string, username: string, password: string) {
  const existing = await prisma.user.findFirst({ where: { OR: [{ email }, { username }] } });
  if (existing) {
    throw ApiError.conflict(
      existing.email === email ? 'Email already registered' : 'Username already taken',
    );
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: { email, username, passwordHash },
    select: USER_SELECT,
  });

  const tokens = await issueTokens(user);
  return { user: publicUser(user), ...tokens };
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  if (user.isBanned) {
    throw ApiError.forbidden('This account has been banned');
  }

  const validPassword = await bcrypt.compare(password, user.passwordHash);
  if (!validPassword) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastActiveAt: new Date() } });

  const tokens = await issueTokens(user);
  const { passwordHash, refreshTokenHash, resetToken, resetTokenExpiry, googleId, isBanned, ...rest } = user;
  return { user: rest, ...tokens };
}

let googleClient: OAuth2Client | null = null;
function getGoogleClient(): OAuth2Client {
  if (!googleClient) googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);
  return googleClient;
}

export async function loginWithGoogle(idToken: string) {
  if (!googleAuthConfigured) {
    throw ApiError.notImplemented(
      'Google sign-in is not configured on this server (missing GOOGLE_CLIENT_ID).',
      'GOOGLE_AUTH_NOT_CONFIGURED',
    );
  }

  let payload: { sub?: string; email?: string; name?: string; picture?: string } | undefined;
  try {
    const client = getGoogleClient();
    const ticket = await client.verifyIdToken({ idToken, audience: env.GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch (err) {
    logger.warn('Google idToken verification failed', err);
    throw ApiError.unauthorized('Invalid Google idToken');
  }

  if (!payload?.sub || !payload.email) {
    throw ApiError.unauthorized('Google account did not return required profile fields');
  }

  let user = await prisma.user.findUnique({ where: { googleId: payload.sub } });
  if (!user) {
    user = await prisma.user.findUnique({ where: { email: payload.email } });
  }

  if (!user) {
    const baseUsername = payload.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') || 'player';
    let username = baseUsername;
    let suffix = 0;
    // eslint-disable-next-line no-await-in-loop
    while (await prisma.user.findUnique({ where: { username } })) {
      suffix += 1;
      username = `${baseUsername}${suffix}`;
    }
    user = await prisma.user.create({
      data: {
        email: payload.email,
        username,
        googleId: payload.sub,
        avatarUrl: payload.picture,
      },
    });
  } else if (!user.googleId) {
    user = await prisma.user.update({ where: { id: user.id }, data: { googleId: payload.sub } });
  }

  if (user.isBanned) {
    throw ApiError.forbidden('This account has been banned');
  }

  const tokens = await issueTokens(user);
  const { passwordHash, refreshTokenHash, resetToken, resetTokenExpiry, isBanned, ...rest } = user;
  return { user: rest, ...tokens };
}

export async function refresh(refreshToken: string) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || !user.refreshTokenHash) {
    throw ApiError.unauthorized('Refresh token has been revoked');
  }

  const matches = await bcrypt.compare(refreshToken, user.refreshTokenHash);
  if (!matches) {
    throw ApiError.unauthorized('Refresh token has been revoked');
  }
  if (user.isBanned) {
    throw ApiError.forbidden('This account has been banned');
  }

  const tokens = await issueTokens(user);
  return tokens;
}

export async function logout(userId: string) {
  await prisma.user.update({ where: { id: userId }, data: { refreshTokenHash: null } });
}

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  // Always respond the same way regardless of whether the account exists,
  // to avoid leaking which emails are registered.
  if (!user) return;

  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetTokenExpiry = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await prisma.user.update({ where: { id: user.id }, data: { resetToken, resetTokenExpiry } });

  const resetLink = `${env.FRONTEND_URL.replace(/\/$/, '')}/reset-password?token=${resetToken}`;
  // No email provider is configured — simulate delivery via server log.
  logger.info(`[password reset] ${email} -> ${resetLink} (expires ${resetTokenExpiry.toISOString()})`);
}

export async function resetPassword(token: string, password: string) {
  const user = await prisma.user.findFirst({
    where: { resetToken: token, resetTokenExpiry: { gt: new Date() } },
  });
  if (!user) {
    throw ApiError.badRequest('Reset token is invalid or has expired', 'INVALID_RESET_TOKEN');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, resetToken: null, resetTokenExpiry: null, refreshTokenHash: null },
  });
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: USER_SELECT });
  if (!user) throw ApiError.notFound('User not found');
  return user;
}
