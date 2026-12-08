import { describe, it, expect } from 'vitest';
import { translations } from './translations';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return collectKeys(value as Record<string, unknown>, fullKey);
    }
    return [fullKey];
  });
}

describe('i18n translations', () => {
  it('keeps en and tr translation keys in sync', () => {
    const enKeys = collectKeys(translations.en).sort();
    const trKeys = collectKeys(translations.tr).sort();
    expect(trKeys).toEqual(enKeys);
  });

  it('has non-empty translation values for both locales', () => {
    for (const locale of ['en', 'tr'] as const) {
      const entries = Object.values(translations[locale]).flatMap((section) =>
        Object.values(section),
      );
      for (const value of entries) {
        expect(value.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
