import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ApiError } from '../utils/apiResponse';
import { isProduction } from '../config/env';
import { logger } from '../utils/logger';

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: { message: `Route not found: ${req.method} ${req.originalUrl}`, code: 'NOT_FOUND' },
  });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ApiError) {
    if (err.status >= 500) logger.error(err.message, err.stack);
    res.status(err.status).json({
      success: false,
      error: {
        message: err.message,
        code: err.code,
        ...(isProduction ? {} : { stack: err.stack }),
      },
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        success: false,
        error: { message: 'A record with these unique fields already exists.', code: 'CONFLICT' },
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        success: false,
        error: { message: 'Record not found.', code: 'NOT_FOUND' },
      });
      return;
    }
  }

  const error = err instanceof Error ? err : new Error('Unknown error');
  logger.error('Unhandled error:', error.message, error.stack);

  res.status(500).json({
    success: false,
    error: {
      message: isProduction ? 'Internal server error' : error.message,
      code: 'INTERNAL',
      ...(isProduction ? {} : { stack: error.stack }),
    },
  });
}
