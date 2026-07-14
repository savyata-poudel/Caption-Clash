import rateLimit from 'express-rate-limit';

/** General API rate limit. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { message: 'Too many requests, slow down.', code: 'RATE_LIMITED' } },
});

/** Tighter limit for auth endpoints (brute-force mitigation). */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { message: 'Too many auth attempts, try again later.', code: 'RATE_LIMITED' } },
});
