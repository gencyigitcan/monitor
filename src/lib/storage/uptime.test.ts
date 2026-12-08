import { describe, it, expect } from 'vitest';
import { applyCheckResult, calculateUptimePercentage } from './uptime';
import type { Monitor } from '@/types/monitor';

const baseMonitor: Monitor = {
  id: 'm1',
  name: 'API',
  domain: 'api.example.com',
  status: 'online',
  responseTime: 50,
  lastChecked: 'Today at 09:00',
  ssl: true,
};

describe('uptime & state transition engine', () => {
  it('triggers down transition only after 2 consecutive failures and recovered on next online', () => {
    const fail1 = applyCheckResult(baseMonitor, {
      status: 'offline',
      responseTime: 5000,
      statusCode: 0,
    });
    expect(fail1.transition).toBe('none');
    expect(fail1.updated.consecutiveFailures).toBe(1);

    const fail2 = applyCheckResult(fail1.updated, {
      status: 'offline',
      responseTime: 5000,
      statusCode: 503,
    });
    expect(fail2.transition).toBe('down');
    expect(fail2.updated.consecutiveFailures).toBe(2);

    // Staying offline does not re-trigger down
    const fail3 = applyCheckResult(fail2.updated, {
      status: 'offline',
      responseTime: 5000,
      statusCode: 503,
    });
    expect(fail3.transition).toBe('none');
    expect(fail3.updated.consecutiveFailures).toBe(3);

    // Coming back online triggers recovery
    const rec = applyCheckResult(fail3.updated, {
      status: 'online',
      responseTime: 110,
      statusCode: 200,
    });
    expect(rec.transition).toBe('recovered');
    expect(rec.updated.consecutiveFailures).toBe(0);
    expect(rec.updated.checksTotal).toBe(4);
    expect(rec.updated.checksPassed).toBe(1);
  });

  it('calculates uptime percentage accurately', () => {
    expect(calculateUptimePercentage({ checksPassed: 19, checksTotal: 20 })).toBe(95);
    expect(
      calculateUptimePercentage({
        statusHistory: ['online', 'online', 'degraded', 'offline'],
      }),
    ).toBe(75);
    expect(calculateUptimePercentage({})).toBeNull();
  });

  it('caps latency history at 20 points and status history at 30 points', () => {
    let current = baseMonitor;
    for (let i = 0; i < 35; i++) {
      current = applyCheckResult(current, {
        status: 'online',
        responseTime: 100 + i,
        statusCode: 200,
      }).updated;
    }
    expect(current.history?.length).toBe(20);
    expect(current.statusHistory?.length).toBe(30);
    expect(current.history?.[19]).toBe(134);
  });
});
