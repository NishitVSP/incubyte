import type { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../../services/token';
import { forbidden, unauthorized } from '../errors';

/**
 * Creates middleware requiring a valid `Authorization: Bearer <token>` header.
 */
export function createAuthMiddleware(jwtSecret: string) {
  return function requireAuth(req: Request, _res: Response, next: NextFunction): void {
    const header = req.header('authorization');
    if (!header || !header.startsWith('Bearer ')) {
      next(unauthorized('Missing or invalid Authorization header', 'MISSING_TOKEN'));
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      next(unauthorized('Missing bearer token', 'MISSING_TOKEN'));
      return;
    }

    try {
      const claims = verifyAccessToken(token, jwtSecret);
      req.auth = {
        userId: claims.sub,
        email: claims.email,
        role: claims.role
      };
      next();
    } catch {
      next(unauthorized('Invalid or expired access token', 'INVALID_TOKEN'));
    }
  };
}

/**
 * Requires the authenticated user to hold the `admin` role.
 */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.auth) {
    next(unauthorized());
    return;
  }
  if (req.auth.role !== 'admin') {
    next(forbidden('Admin privileges are required for this action', 'ADMIN_REQUIRED'));
    return;
  }
  next();
}
