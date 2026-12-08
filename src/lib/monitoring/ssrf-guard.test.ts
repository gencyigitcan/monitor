import { describe, it, expect } from 'vitest';
import {
  isBlockedIp,
  normalizeAndValidateUrl,
  assertSafePublicUrl,
  SsrfError,
} from './ssrf-guard';

describe('SSRF Guard', () => {
  describe('isBlockedIp', () => {
    it('blocks loopback, private, link-local, metadata, and reserved IPv4 addresses', () => {
      const blocked = [
        '127.0.0.1',
        '127.255.255.254',
        '10.0.0.1',
        '172.16.0.1',
        '172.31.255.255',
        '192.168.1.1',
        '169.254.169.254',
        '100.64.0.1',
        '0.0.0.0',
        '224.0.0.1',
        '255.255.255.255',
      ];
      for (const ip of blocked) {
        expect(isBlockedIp(ip), `Expected ${ip} to be blocked`).toBe(true);
      }
    });

    it('blocks loopback, unique local, link-local, and IPv4-mapped IPv6 addresses', () => {
      const blocked = [
        '::1',
        '::',
        'fc00::1',
        'fd12:3456::1',
        'fe80::1',
        '::ffff:127.0.0.1',
        '::ffff:169.254.169.254',
        '::ffff:10.0.0.1',
      ];
      for (const ip of blocked) {
        expect(isBlockedIp(ip), `Expected ${ip} to be blocked`).toBe(true);
      }
    });

    it('allows public IPv4 and IPv6 addresses', () => {
      const allowed = ['1.1.1.1', '8.8.8.8', '93.184.216.34', '2606:4700:4700::1111'];
      for (const ip of allowed) {
        expect(isBlockedIp(ip), `Expected ${ip} to be allowed`).toBe(false);
      }
    });
  });

  describe('normalizeAndValidateUrl', () => {
    it('prepends https:// when protocol is omitted', () => {
      const url = normalizeAndValidateUrl('example.com');
      expect(url.toString()).toBe('https://example.com/');
    });

    it('rejects non-HTTP(S) protocols', () => {
      expect(() => normalizeAndValidateUrl('file:///etc/passwd')).toThrow(SsrfError);
      expect(() => normalizeAndValidateUrl('ftp://example.com')).toThrow(SsrfError);
      expect(() => normalizeAndValidateUrl('javascript:alert(1)')).toThrow(SsrfError);
    });

    it('rejects localhost, internal suffixes, metadata hostnames, and credentials', () => {
      expect(() => normalizeAndValidateUrl('http://localhost:3000')).toThrow(SsrfError);
      expect(() => normalizeAndValidateUrl('http://api.internal')).toThrow(SsrfError);
      expect(() => normalizeAndValidateUrl('http://metadata.google.internal')).toThrow(SsrfError);
      expect(() => normalizeAndValidateUrl('https://user:pass@example.com')).toThrow(SsrfError);
    });
  });

  describe('assertSafePublicUrl', () => {
    it('rejects domains that resolve to private IPs (DNS rebinding protection)', async () => {
      await expect(
        assertSafePublicUrl('https://evil.example.com', async () => [{ address: '127.0.0.1' }]),
      ).rejects.toThrow(SsrfError);

      await expect(
        assertSafePublicUrl('https://cloud.example.com', async () => [
          { address: '93.184.216.34' },
          { address: '169.254.169.254' },
        ]),
      ).rejects.toThrow(SsrfError);
    });

    it('allows domains that resolve solely to public IPs', async () => {
      const result = await assertSafePublicUrl('example.com', async () => [
        { address: '93.184.216.34' },
      ]);
      expect(result.url.hostname).toBe('example.com');
      expect(result.resolvedIps).toEqual(['93.184.216.34']);
    });
  });
});
