import { describe, it, expect } from 'vitest';
import { SlidingWindowRateLimiter } from './rate-limit';

describe('SlidingWindowRateLimiter', () => {
  it('allows requests up to the limit and blocks subsequent ones within the window', () => {
    const limiter = new SlidingWindowRateLimiter(3, 1000);
    expect(limiter.check('ip:1', 100).allowed).toBe(true);
    expect(limiter.check('ip:1', 200).allowed).toBe(true);
    expect(limiter.check('ip:1', 300).allowed).toBe(true);

    const blocked = limiter.check('ip:1', 400);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });

  it('allows requests again after the window elapses', () => {
    const limiter = new SlidingWindowRateLimiter(2, 1000);
    limiter.check('ip:2', 0);
    limiter.check('ip:2', 100);
    expect(limiter.check('ip:2', 500).allowed).toBe(false);
    expect(limiter.check('ip:2', 1001).allowed).toBe(true);
  });
});
