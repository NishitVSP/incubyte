import { signAccessToken, verifyAccessToken } from '../../src/services/token';

describe('JWT access tokens', () => {
  const secret = 'test-jwt-secret-at-least-16-chars';

  it('signs and verifies access token claims', () => {
    const token = signAccessToken(
      { sub: 'user-123', email: 'alex@example.com', role: 'user' },
      secret,
      '1h'
    );
    const decoded = verifyAccessToken(token, secret);
    expect(decoded).toMatchObject({
      sub: 'user-123',
      email: 'alex@example.com',
      role: 'user'
    });
  });

  it('rejects tokens signed with a different secret', () => {
    const token = signAccessToken(
      { sub: 'user-123', email: 'alex@example.com', role: 'admin' },
      secret,
      '1h'
    );
    expect(() => verifyAccessToken(token, 'wrong-secret-at-least-16-chars')).toThrow();
  });
});
