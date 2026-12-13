import { Router, type RequestHandler } from 'express';
import { createAuthController } from '../controllers/auth.controller';
import { loginSchema, registerSchema } from '../controllers/auth.schemas';
import { validateBody } from '../http/middleware/validate';
import type { AuthService } from '../services/auth.service';

export function createAuthRouter(authService: AuthService, requireAuth: RequestHandler): Router {
  const router = Router();
  const controller = createAuthController(authService);

  router.post('/register', validateBody(registerSchema), controller.register);
  router.post('/login', validateBody(loginSchema), controller.login);
  router.get('/me', requireAuth, controller.me);

  return router;
}
