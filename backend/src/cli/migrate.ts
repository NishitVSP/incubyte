import { runMigrations } from '../db/migrator';
import { closePool, getPool } from '../db/pool';

async function main(): Promise<void> {
  const pool = getPool();
  const applied = await runMigrations(pool);
  console.log(
    applied.length > 0
      ? `Applied migrations: ${applied.join(', ')}`
      : 'Database schema is already up to date.'
  );
  await closePool();
}

void main().catch(async (err) => {
  console.error('Migration failed:', err);
  await closePool();
  process.exit(1);
});
