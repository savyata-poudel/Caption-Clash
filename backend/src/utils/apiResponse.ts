import { Response } from 'express';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export function ok<T>(res: Response, data: T, status = 200): Response {
  return res.status(status).json({ success: true, data });
}

export function okPaginated<T>(
  res: Response,
  data: T[],
  meta: PaginationMeta,
  status = 200,
): Response {
  return res.status(status).json({ success: true, data, meta });
}

export function fail(
  res: Response,
  status: number,
  message: string,
  code = 'ERROR',
): Response {
  return res.status(status).json({ success: false, error: { message, code } });
}

/** Thrown from services/controllers; caught centrally by errorHandler. */
export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, message: string, code = 'ERROR') {
    super(message);
    this.status = status;
    this.code = code;
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  static badRequest(message: string, code = 'BAD_REQUEST') {
    return new ApiError(400, message, code);
  }

  static unauthorized(message = 'Unauthorized', code = 'UNAUTHORIZED') {
    return new ApiError(401, message, code);
  }

  static forbidden(message = 'Forbidden', code = 'FORBIDDEN') {
    return new ApiError(403, message, code);
  }

  static notFound(message = 'Not found', code = 'NOT_FOUND') {
    return new ApiError(404, message, code);
  }

  static conflict(message = 'Conflict', code = 'CONFLICT') {
    return new ApiError(409, message, code);
  }

  static notImplemented(message = 'Not implemented', code = 'NOT_IMPLEMENTED') {
    return new ApiError(501, message, code);
  }

  static internal(message = 'Internal server error', code = 'INTERNAL') {
    return new ApiError(500, message, code);
  }
}
