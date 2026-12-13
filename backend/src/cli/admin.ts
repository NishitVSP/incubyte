import { createId } from '../db/ids';
import { runMigrations } from '../db/migrator';
import { closePool, getPool } from '../db/pool';
import { PgUserRepository } from '../repositories/users.repo';
import { hashPassword } from '../services/password';

async function main(): Promise<void> {
  const emailArg = process.argv[2];
  const passwordArg = process.argv[3];
  const nameArg = process.argv[4] ?? 'Event Admin';

  if (!emailArg) {
    console.error('Usage: yarn admin:promote <email> [passwordForNewUser] [name]');
    process.exit(1);
  }

  const email = emailArg.trim().toLowerCase();
  const pool = getPool();
  await runMigrations(pool);

  const usersRepo = new PgUserRepository(pool);
  const existing = await usersRepo.findByEmail(email);

  if (existing) {
    await pool.query(`UPDATE users SET role = 'admin' WHERE id = $1`, [existing.id]);
    console.log(`Promoted existing user ${email} to admin.`);
  } else {
    if (!passwordArg) {
      console.error(`User ${email} not found. Provide a password to create a new admin user.`);
      await closePool();
      process.exit(1);
    }
    const passwordHash = await hashPassword(passwordArg);
    await usersRepo.create({
      id: createId(),
      name: nameArg.trim(),
      email,
      passwordHash,
      role: 'admin'
    });
    console.log(`Created new admin user ${email}.`);
  }

  await closePool();
}

void main().catch(async (err) => {
  console.error('Admin command failed:', err);
  await closePool();
  process.exit(1);
});
