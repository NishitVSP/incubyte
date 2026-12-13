import jwt, { type SignOptions } from 'jsonwebtoken';
import { getEnv } from '../config/env';
import type { UserRole } from '../shared/statuses';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

/**
 * Signs a JWT containing the authenticated user's subject ID, email, and role.
 */
export function signAccessToken(
  payload: AccessTokenPayload,
  secret: string = getEnv().JWT_SECRET,
  expiresIn: string = getEnv().JWT_EXPIRES_IN
): string {
  const options: SignOptions = {
    expiresIn: expiresIn as SignOptions['expiresIn']
  };
  return jwt.sign(payload, secret, options);
}

/**
 * Verifies a JWT and returns the typed access token claims.
 */
export function verifyAccessToken(
  token: string,
  secret: string = getEnv().JWT_SECRET
): AccessTokenPayload {
  const decoded = jwt.verify(token, secret);
  if (typeof decoded !== 'object' || decoded === null) {
    throw new Error('Invalid token payload');
  }
  const { sub, email, role } = decoded as Partial<AccessTokenPayload>;
  if (
    typeof sub !== 'string' ||
    typeof email !== 'string' ||
    (role !== 'user' && role !== 'admin')
  ) {
    throw new Error('Invalid token claims');
  }
  return { sub, email, role };
}
