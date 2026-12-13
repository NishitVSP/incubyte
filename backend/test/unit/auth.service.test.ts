import { AuthService, type UserRepository } from '../../src/services/auth.service';
import type { UserRole } from '../../src/shared/statuses';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
}

function createFakeUserRepo(): UserRepository {
  const users: StoredUser[] = [];
  return {
    async findByEmail(email: string) {
      return users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
    },
    async findById(id: string) {
      return users.find((u) => u.id === id) ?? null;
    },
    async create(input) {
      const created: StoredUser = {
        id: input.id,
        name: input.name,
        email: input.email.toLowerCase(),
        passwordHash: input.passwordHash,
        role: input.role,
        createdAt: new Date('2026-12-13T10:00:00.000Z')
      };
      users.push(created);
      return created;
    }
  };
}

describe('AuthService', () => {
  const jwtSecret = 'test-auth-service-secret-12345';

  it('registers a user with user role and returns a valid token', async () => {
    const service = new AuthService(createFakeUserRepo(), { jwtSecret, jwtExpiresIn: '1h' });
    const result = await service.register({
      name: 'Nishit',
      email: 'Nishit@Example.com',
      password: 'Password123!'
    });

    expect(result.token).toBeTruthy();
    expect(result.user).toMatchObject({
      name: 'Nishit',
      email: 'nishit@example.com',
      role: 'user'
    });
  });

  it('rejects duplicate email registration with 409 conflict', async () => {
    const service = new AuthService(createFakeUserRepo(), { jwtSecret, jwtExpiresIn: '1h' });
    await service.register({
      name: 'Nishit',
      email: 'nishit@example.com',
      password: 'Password123!'
    });

    await expect(
      service.register({
        name: 'Another',
        email: 'NISHIT@example.com',
        password: 'Password123!'
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'EMAIL_EXISTS' });
  });

  it('logs in with valid credentials and rejects wrong passwords', async () => {
    const service = new AuthService(createFakeUserRepo(), { jwtSecret, jwtExpiresIn: '1h' });
    await service.register({
      name: 'Nishit',
      email: 'nishit@example.com',
      password: 'Password123!'
    });

    const loggedIn = await service.login({
      email: 'nishit@example.com',
      password: 'Password123!'
    });
    expect(loggedIn.user.email).toBe('nishit@example.com');
    expect(loggedIn.token).toBeTruthy();

    await expect(
      service.login({
        email: 'nishit@example.com',
        password: 'WrongPassword!'
      })
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
  });
});
