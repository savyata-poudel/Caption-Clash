import { NextFunction, Request, Response } from 'express';
import { AnyZodObject, ZodEffects } from 'zod';
import { ApiError } from '../utils/apiResponse';

type Schema = AnyZodObject | ZodEffects<AnyZodObject>;

/**
 * Validates req.body/query/params against a zod schema shaped like:
 *   z.object({ body: z.object({...}), query: z.object({...}), params: z.object({...}) })
 * Any of body/query/params may be omitted from the schema; omitted parts are
 * left untouched. Parsed (and coerced/defaulted) values are written back onto
 * the request object.
 */
export function validate(schema: Schema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      const message = result.error.errors
        .map((e) => `${e.path.join('.')}: ${e.message}`)
        .join('; ');
      next(ApiError.badRequest(message || 'Validation failed', 'VALIDATION_ERROR'));
      return;
    }

    const data = result.data as { body?: unknown; query?: unknown; params?: unknown };
    if (data.body !== undefined) req.body = data.body;
    if (data.query !== undefined) req.query = data.query as typeof req.query;
    if (data.params !== undefined) req.params = data.params as typeof req.params;
    next();
  };
}
