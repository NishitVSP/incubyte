import { isValidUuid } from '../db/ids';
import type { DbClient } from '../db/pool';
import type { CreateUserInput, UserRecord, UserRepository } from '../services/auth.service';
import type { UserRole } from '../shared/statuses';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: Date | string;
}

function mapRow(row: UserRow): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: new Date(row.created_at)
  };
}

/**
 * PostgreSQL-backed user repository.
 */
export class PgUserRepository implements UserRepository {
  constructor(private readonly db: DbClient) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    const result = await this.db.query<UserRow>(
      `SELECT id, name, email, password_hash, role, created_at
       FROM users
       WHERE LOWER(email) = LOWER($1)`,
      [email]
    );
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    if (!isValidUuid(id)) return null;
    const result = await this.db.query<UserRow>(
      `SELECT id, name, email, password_hash, role, created_at
       FROM users
       WHERE id = $1`,
      [id]
    );
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  }

  async create(input: CreateUserInput): Promise<UserRecord> {
    const result = await this.db.query<UserRow>(
      `INSERT INTO users (id, name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, password_hash, role, created_at`,
      [input.id, input.name, input.email, input.passwordHash, input.role]
    );
    return mapRow(result.rows[0]!);
  }
}
