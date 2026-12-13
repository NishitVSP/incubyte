import { createId } from '../db/ids';
import { isUniqueViolation } from '../db/errors';
import { conflict, notFound, unauthorized } from '../http/errors';
import type { AuthResponseDto, AuthUserDto } from '../shared/api-types';
import type { UserRole } from '../shared/statuses';
import { hashPassword, verifyPassword } from './password';
import { signAccessToken } from './token';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
}

export interface CreateUserInput {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  create(input: CreateUserInput): Promise<UserRecord>;
}

export interface AuthTokenConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
}

function toUserDto(record: UserRecord): AuthUserDto {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
    createdAt: record.createdAt.toISOString()
  };
}

/**
 * Handles user registration, credential verification, and JWT issuance.
 */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokenConfig: AuthTokenConfig
  ) {}

  async register(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthResponseDto> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw conflict('An account with this email already exists', 'EMAIL_EXISTS');
    }

    const passwordHash = await hashPassword(input.password);
    try {
      const created = await this.users.create({
        id: createId(),
        name: input.name.trim(),
        email,
        passwordHash,
        role: 'user'
      });
      return this.issueAuthResponse(created);
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw conflict('An account with this email already exists', 'EMAIL_EXISTS');
      }
      throw err;
    }
  }

  async login(input: { email: string; password: string }): Promise<AuthResponseDto> {
    const email = input.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);
    if (!user) {
      throw unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const matches = await verifyPassword(input.password, user.passwordHash);
    if (!matches) {
      throw unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    return this.issueAuthResponse(user);
  }

  async getProfile(userId: string): Promise<AuthUserDto> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw notFound('User not found', 'USER_NOT_FOUND');
    }
    return toUserDto(user);
  }

  private issueAuthResponse(user: UserRecord): AuthResponseDto {
    const token = signAccessToken(
      { sub: user.id, email: user.email, role: user.role },
      this.tokenConfig.jwtSecret,
      this.tokenConfig.jwtExpiresIn
    );
    return {
      token,
      user: toUserDto(user)
    };
  }
}
