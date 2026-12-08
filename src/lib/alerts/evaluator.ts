export type AlertType = 'down' | 'recovered' | 'ssl_expiring';

export const COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes
export const DAILY_SOFT_BUDGET = 90; // Out of Resend's 100/day free tier
export const DAY_MS = 24 * 60 * 60 * 1000;

export type SslThresholdBucket = 'expired' | '1d' | '3d' | '7d' | '14d';

export function getSslThresholdBucket(daysRemaining: number): SslThresholdBucket | null {
  if (daysRemaining < 0) return 'expired';
  if (daysRemaining <= 1) return '1d';
  if (daysRemaining <= 3) return '3d';
  if (daysRemaining <= 7) return '7d';
  if (daysRemaining <= 14) return '14d';
  return null;
}

export interface AlertDecision {
  allowed: boolean;
  reason?: 'cooldown' | 'daily_budget' | 'ssl_already_notified' | 'ssl_not_expiring';
  bucket?: SslThresholdBucket;
}

export class AlertPolicyEvaluator {
  private readonly lastSentMap = new Map<string, number>();
  private readonly sslBucketSent = new Map<string, SslThresholdBucket>();
  private sentTimestamps: number[] = [];

  private pruneOldTimestamps(now: number): void {
    const cutoff = now - DAY_MS;
    this.sentTimestamps = this.sentTimestamps.filter((ts) => ts > cutoff);
  }

  getDailyCount(now = Date.now()): number {
    this.pruneOldTimestamps(now);
    return this.sentTimestamps.length;
  }

  evaluate(
    monitorId: string,
    type: AlertType,
    options?: { sslDaysRemaining?: number; now?: number },
  ): AlertDecision {
    const now = options?.now ?? Date.now();
    this.pruneOldTimestamps(now);

    // 1. Soft daily budget protection (reserve last 10/day strictly for critical DOWN alerts)
    if (this.sentTimestamps.length >= DAILY_SOFT_BUDGET && type !== 'down') {
      return { allowed: false, reason: 'daily_budget' };
    }
    if (this.sentTimestamps.length >= 100) {
      return { allowed: false, reason: 'daily_budget' };
    }

    // 2. SSL threshold bucket deduplication
    if (type === 'ssl_expiring') {
      const days = options?.sslDaysRemaining;
      if (days === undefined) {
        return { allowed: false, reason: 'ssl_not_expiring' };
      }
      const bucket = getSslThresholdBucket(days);
      if (!bucket) {
        return { allowed: false, reason: 'ssl_not_expiring' };
      }
      const lastBucket = this.sslBucketSent.get(monitorId);
      if (lastBucket === bucket) {
        return { allowed: false, reason: 'ssl_already_notified', bucket };
      }
      return { allowed: true, bucket };
    }

    // 3. 15-minute cooldown per (monitorId, type)
    const key = `${monitorId}:${type}`;
    const lastSent = this.lastSentMap.get(key);
    if (lastSent !== undefined && now - lastSent < COOLDOWN_MS) {
      return { allowed: false, reason: 'cooldown' };
    }

    return { allowed: true };
  }

  recordSent(
    monitorId: string,
    type: AlertType,
    options?: { bucket?: SslThresholdBucket; now?: number },
  ): void {
    const now = options?.now ?? Date.now();
    this.pruneOldTimestamps(now);
    this.sentTimestamps.push(now);

    if (type === 'ssl_expiring' && options?.bucket) {
      this.sslBucketSent.set(monitorId, options.bucket);
    } else {
      this.lastSentMap.set(`${monitorId}:${type}`, now);
    }
  }
}
