import { describe, it, expect } from 'vitest';
import { parseStoredMonitors } from './local-adapter';

describe('localMonitorStorage schema migration', () => {
  it('migrates legacy v1 monitor records seamlessly', () => {
    const legacyV1 = JSON.stringify([
      {
        id: '1',
        name: 'Marketing Website',
        domain: 'pulse.io',
        status: 'online',
        responseTime: 45,
        lastChecked: 'Today at 09:00',
        ssl: true,
      },
    ]);

    const parsed = parseStoredMonitors(legacyV1);
    expect(parsed).not.toBeNull();
    expect(parsed).toHaveLength(1);
    expect(parsed?.[0].domain).toBe('pulse.io');
  });

  it('returns null on corrupted JSON or invalid payloads', () => {
    expect(parseStoredMonitors('{bad json')).toBeNull();
    expect(parseStoredMonitors(JSON.stringify({ not: 'an array' }))).toBeNull();
    expect(parseStoredMonitors(null)).toBeNull();
  });
});
