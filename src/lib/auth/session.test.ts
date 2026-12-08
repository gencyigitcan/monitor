import { describe, it, expect } from 'vitest';
import { createSessionToken, verifySessionToken, SESSION_TTL_SECONDS } from './session';

const TEST_SECRET = 'super-secret-test-key-at-least-32-chars';

describe('signed session tokens (HMAC-SHA256)', () => {
  it('creates and verifies a valid session token', async () => {
    const now = 1_700_000_000_000;
    const token = await createSessionToken('admin@pulse.io', TEST_SECRET, now);
    const payload = await verifySessionToken(token, TEST_SECRET, now + 1000);

    expect(payload).not.toBeNull();
    expect(payload?.email).toBe('admin@pulse.io');
  });

  it('rejects tampered tokens and wrong secrets', async () => {
    const token = await createSessionToken('admin@pulse.io', TEST_SECRET);
    const [payloadPart, sigPart] = token.split('.');
    const tampered = `${payloadPart}x.${sigPart}`;

    expect(await verifySessionToken(tampered, TEST_SECRET)).toBeNull();
    expect(await verifySessionToken(token, 'different-secret-key-at-least-32-chars')).toBeNull();
  });

  it('rejects expired tokens', async () => {
    const now = 1_700_000_000_000;
    const token = await createSessionToken('admin@pulse.io', TEST_SECRET, now);
    const afterExpiry = now + (SESSION_TTL_SECONDS + 10) * 1000;

    expect(await verifySessionToken(token, TEST_SECRET, afterExpiry)).toBeNull();
  });
});
