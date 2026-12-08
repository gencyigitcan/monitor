import { describe, it, expect } from 'vitest';
import {
  buildDownEmail,
  buildRecoveredEmail,
  buildSslExpiringEmail,
  buildTestEmail,
} from './templates';

describe('Turkish Resend email templates', () => {
  it('builds a detailed Turkish DOWN email with root cause, reasons, and recommended actions', () => {
    const email = buildDownEmail({
      monitorName: 'Ödeme API',
      domain: 'pay.example.com',
      statusCode: 503,
      responseTime: 420,
      errorCode: 'HTTP_ERROR',
      errorDetail: 'HTTP 503 Service Unavailable',
    });

    expect(email.subject).toContain('[KESİNTİ]');
    expect(email.subject).toContain('Ödeme API');
    expect(email.html).toContain('Hatanın Nedeni:');
    expect(email.html).toContain('Olası Teknik Nedenler');
    expect(email.html).toContain('Önerilen Kontrol Adımları');
    expect(email.text).toContain('503');
  });

  it('escapes HTML characters in monitor names and error details', () => {
    const email = buildDownEmail({
      monitorName: '<script>alert(1)</script>',
      domain: 'safe.example.com',
      errorDetail: '<img src=x onerror=alert(1)>',
    });

    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;');
  });

  it('builds Turkish recovery, SSL expiring, and test emails', () => {
    const rec = buildRecoveredEmail({ monitorName: 'Web', domain: 'example.com', statusCode: 200, responseTime: 95 });
    expect(rec.subject).toContain('[DÜZELDİ]');

    const ssl = buildSslExpiringEmail({ monitorName: 'Web', domain: 'example.com', daysRemaining: 5 });
    expect(ssl.subject).toContain('[SSL UYARISI]');
    expect(ssl.subject).toContain('5 gün');

    const test = buildTestEmail('admin@example.com');
    expect(test.subject).toContain('[TEST]');
    expect(test.html).toContain('Resend Bağlantısı Aktif');
  });
});
