'use server';

import { headers } from 'next/headers';
import { z } from 'zod';
import { checkMonitorUrl, type CheckResult } from '@/lib/monitoring/checker';
import { SlidingWindowRateLimiter } from '@/lib/security/rate-limit';

export type { CheckResult };

const urlInputSchema = z.string().trim().min(1).max(2048);

// Generous limit to preserve 5s polling across multiple monitors while blocking abuse
const checkRateLimiter = new SlidingWindowRateLimiter(120, 60_000);

async function getClientKey(): Promise<string> {
  try {
    const hdrs = await headers();
    const forwarded = hdrs.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0].trim();
    return hdrs.get('x-real-ip') ?? 'local';
  } catch {
    return 'local';
  }
}

export async function checkSiteStatus(url: string): Promise<CheckResult> {
  const parsed = urlInputSchema.safeParse(url);
  if (!parsed.success) {
    return {
      status: 'offline',
      responseTime: 0,
      statusCode: 0,
      error: 'Invalid URL',
    };
  }

  const clientKey = await getClientKey();
  const limit = checkRateLimiter.check(clientKey);
  if (!limit.allowed) {
    return {
      status: 'degraded',
      responseTime: 0,
      statusCode: 429,
      error: 'Rate limit exceeded',
    };
  }

  return checkMonitorUrl(parsed.data);
}
