import { hashPassword, verifyPassword } from '../../src/services/password';

describe('password hashing', () => {
  it('hashes passwords with unique per-call salts and verifies matching plaintext', async () => {
    const hashA = await hashPassword('CorrectHorseBatteryStaple!');
    const hashB = await hashPassword('CorrectHorseBatteryStaple!');

    expect(hashA).not.toBe(hashB);
    expect(await verifyPassword('CorrectHorseBatteryStaple!', hashA)).toBe(true);
    expect(await verifyPassword('WrongPassword!', hashA)).toBe(false);
  });
});
