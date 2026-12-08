import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from './password';

describe('password hashing (scrypt)', () => {
  it('hashes with a unique salt and verifies valid passwords', async () => {
    const hash1 = await hashPassword('S3cur3P@ss!');
    const hash2 = await hashPassword('S3cur3P@ss!');

    expect(hash1).toMatch(/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/);
    expect(hash1).not.toEqual(hash2);
    expect(await verifyPassword('S3cur3P@ss!', hash1)).toBe(true);
    expect(await verifyPassword('S3cur3P@ss!', hash2)).toBe(true);
  });

  it('rejects wrong passwords and malformed hashes', async () => {
    const hash = await hashPassword('correct-password');
    expect(await verifyPassword('wrong-password', hash)).toBe(false);
    expect(await verifyPassword('correct-password', 'plain:abc')).toBe(false);
    expect(await verifyPassword('correct-password', '')).toBe(false);
  });
});
