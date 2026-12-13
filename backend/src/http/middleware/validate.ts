import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { badRequest } from '../errors';

/**
 * Validates `req.body` against a Zod schema and replaces it with the parsed output.
 */
export function validateBody<S extends ZodTypeAny>(schema: S) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      next(badRequest('Validation failed', 'VALIDATION_ERROR', parsed.error.flatten().fieldErrors));
      return;
    }
    req.body = parsed.data;
    next();
  };
}

/**
 * Validates `req.query` against a Zod schema and stores the parsed output on `req.validatedQuery`.
 */
export function validateQuery<S extends ZodTypeAny>(schema: S) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      next(
        badRequest(
          'Invalid query parameters',
          'VALIDATION_ERROR',
          parsed.error.flatten().fieldErrors
        )
      );
      return;
    }
    req.validatedQuery = parsed.data;
    next();
  };
}
