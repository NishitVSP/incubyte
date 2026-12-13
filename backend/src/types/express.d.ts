import type { UserRole } from '../shared/statuses';

export interface AuthContext {
  userId: string;
  email: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      auth?: AuthContext;
      validatedQuery?: unknown;
    }
  }
}

export {};
