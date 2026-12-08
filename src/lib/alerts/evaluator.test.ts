import { describe, it, expect } from 'vitest';
import {
  AlertPolicyEvaluator,
  COOLDOWN_MS,
  DAILY_SOFT_BUDGET,
  getSslThresholdBucket,
} from './evaluator';

describe('Resend free-tier AlertPolicyEvaluator', () => {
  it('enforces 15-minute cooldown for repeated alerts of the same monitor and type', () => {
    const evaluator = new AlertPolicyEvaluator();
    const t0 = 1_700_000_000_000;

    expect(evaluator.evaluate('m1', 'down', { now: t0 }).allowed).toBe(true);
    evaluator.recordSent('m1', 'down', { now: t0 });

    // Within 15 minutes -> blocked
    const blocked = evaluator.evaluate('m1', 'down', { now: t0 + 5 * 60_000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toBe('cooldown');

    // Different type (recovered) on same monitor -> allowed
    expect(evaluator.evaluate('m1', 'recovered', { now: t0 + 5 * 60_000 }).allowed).toBe(true);

    // After 15 minutes -> allowed again
    expect(evaluator.evaluate('m1', 'down', { now: t0 + COOLDOWN_MS + 1 }).allowed).toBe(true);
  });

  it('deduplicates SSL expiry alerts per threshold bucket (14d, 7d, 3d, 1d, expired)', () => {
    const evaluator = new AlertPolicyEvaluator();
    expect(getSslThresholdBucket(25)).toBeNull();
    expect(getSslThresholdBucket(14)).toBe('14d');
    expect(getSslThresholdBucket(6)).toBe('7d');
    expect(getSslThresholdBucket(-1)).toBe('expired');

    const first = evaluator.evaluate('m1', 'ssl_expiring', { sslDaysRemaining: 12 });
    expect(first.allowed).toBe(true);
    expect(first.bucket).toBe('14d');
    evaluator.recordSent('m1', 'ssl_expiring', { bucket: first.bucket });

    // Still in 14d bucket -> blocked
    const second = evaluator.evaluate('m1', 'ssl_expiring', { sslDaysRemaining: 10 });
    expect(second.allowed).toBe(false);
    expect(second.reason).toBe('ssl_already_notified');

    // Crossed into 7d bucket -> allowed
    const third = evaluator.evaluate('m1', 'ssl_expiring', { sslDaysRemaining: 7 });
    expect(third.allowed).toBe(true);
    expect(third.bucket).toBe('7d');
  });

  it('protects Resend 100/day free limit by reserving last 10 emails for critical DOWN alerts', () => {
    const evaluator = new AlertPolicyEvaluator();
    const now = 1_700_000_000_000;

    for (let i = 0; i < DAILY_SOFT_BUDGET; i++) {
      evaluator.recordSent(`m-${i}`, 'down', { now });
    }

    // At 90/day: non-critical alerts are deferred, critical DOWN still allowed
    const deferred = evaluator.evaluate('m-new', 'recovered', { now });
    expect(deferred.allowed).toBe(false);
    expect(deferred.reason).toBe('daily_budget');

    const critical = evaluator.evaluate('m-new', 'down', { now });
    expect(critical.allowed).toBe(true);
  });
});
