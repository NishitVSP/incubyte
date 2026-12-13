import { withTransaction } from '../../src/db/tx';
import { createId } from '../../src/db/ids';
import { PgUserRepository } from '../../src/repositories/users.repo';
import { setupTestDb } from '../helpers/db';

describe('PostgreSQL transactions (integration)', () => {
  let db: Awaited<ReturnType<typeof setupTestDb>>;

  beforeAll(async () => {
    db = await setupTestDb();
  });

  beforeEach(async () => {
    await db.reset();
  });

  afterAll(async () => {
    await db.close();
  });

  it('rolls back changes when an error is thrown inside withTransaction', async () => {
    const repo = new PgUserRepository(db.pool);

    await expect(
      withTransaction(async (client) => {
        const txRepo = new PgUserRepository(client);
        await txRepo.create({
          id: createId(),
          name: 'Rollback User',
          email: 'rollback@example.com',
          passwordHash: 'salt:hash',
          role: 'user'
        });
        throw new Error('simulated failure');
      }, db.pool)
    ).rejects.toThrow('simulated failure');

    const found = await repo.findByEmail('rollback@example.com');
    expect(found).toBeNull();
  });
});
