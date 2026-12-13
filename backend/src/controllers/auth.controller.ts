import type { NextFunction, Request, Response } from 'express';
import { unauthorized } from '../http/errors';
import type { AuthService } from '../services/auth.service';

export function createAuthController(authService: AuthService) {
  return {
    async register(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const result = await authService.register(req.body);
        res.status(201).json(result);
      } catch (err) {
        next(err);
      }
    },

    async login(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const result = await authService.login(req.body);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    async me(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        if (!req.auth) {
          throw unauthorized();
        }
        const user = await authService.getProfile(req.auth.userId);
        res.status(200).json({ user });
      } catch (err) {
        next(err);
      }
    }
  };
}
