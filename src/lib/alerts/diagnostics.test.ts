import { describe, it, expect } from 'vitest';
import { diagnoseCheckFailure } from './diagnostics';

describe('Turkish failure diagnostics engine', () => {
  it('explains HTTP 502 Bad Gateway with Turkish cause and recommendations', () => {
    const report = diagnoseCheckFailure({ statusCode: 502, errorCode: 'HTTP_ERROR' });
    expect(report.title).toContain('502');
    expect(report.summary).toContain('arka plandaki uygulama');
    expect(report.possibleReasons.length).toBeGreaterThanOrEqual(2);
    expect(report.recommendedActions.length).toBeGreaterThanOrEqual(1);
  });

  it('explains TIMEOUT, DNS_NOT_FOUND, CONNECTION_REFUSED, and TLS_ERROR clearly in Turkish', () => {
    expect(diagnoseCheckFailure({ errorCode: 'TIMEOUT' }).title).toContain('Zaman Aşımı');
    expect(diagnoseCheckFailure({ errorCode: 'DNS_NOT_FOUND' }).title).toContain('DNS');
    expect(diagnoseCheckFailure({ errorCode: 'CONNECTION_REFUSED' }).title).toContain('Reddedildi');
    expect(diagnoseCheckFailure({ errorCode: 'TLS_ERROR' }).title).toContain('SSL / TLS');
  });

  it('handles unknown error codes gracefully with errorDetail', () => {
    const report = diagnoseCheckFailure({ errorDetail: 'socket hang up' });
    expect(report.summary).toContain('socket hang up');
    expect(report.possibleReasons.length).toBeGreaterThan(0);
  });
});
