import type { NextFunction, Request, Response } from 'express';
import { logger } from '../../observability/logger';
import type { ApiErrorDto } from '../../shared/api-types';
import { HttpError } from '../errors';

/**
 * Handles unmatched routes with a consistent 404 JSON payload.
 */
export function notFoundHandler(req: Request, res: Response): void {
  const body: ApiErrorDto = {
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Cannot ${req.method} ${req.originalUrl}`
    },
    requestId: req.requestId
  };
  res.status(404).json(body);
}

/**
 * Central Express error handler converting known and unexpected errors into JSON responses.
 */
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError) {
    const body: ApiErrorDto = {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {})
      },
      requestId: req.requestId
    };
    res.status(err.statusCode).json(body);
    return;
  }

  logger.error('unhandled_error', {
    requestId: req.requestId,
    error: err instanceof Error ? err.message : String(err)
  });

  const body: ApiErrorDto = {
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred'
    },
    requestId: req.requestId
  };
  res.status(500).json(body);
}
