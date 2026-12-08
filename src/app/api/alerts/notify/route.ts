import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { sendAlertEmail } from '@/lib/alerts/resend';
import {
  buildDownEmail,
  buildRecoveredEmail,
  buildSslExpiringEmail,
} from '@/lib/alerts/templates';
import { SlidingWindowRateLimiter } from '@/lib/security/rate-limit';

const notifySchema = z.object({
  monitorId: z.string().min(1).max(128),
  monitorName: z.string().min(1).max(200),
  domain: z.string().min(1).max(512),
  type: z.enum(['down', 'recovered', 'ssl_expiring']),
  statusCode: z.number().int().nonnegative().optional(),
  responseTime: z.number().nonnegative().optional(),
  errorCode: z.string().max(64).optional(),
  errorDetail: z.string().max(500).optional(),
  sslDaysRemaining: z.number().int().optional(),
  sslExpiryDate: z.string().optional(),
  sslAuthorized: z.boolean().optional(),
});

// Protect endpoint against abusive bursts
const notifyRateLimiter = new SlidingWindowRateLimiter(30, 60_000);

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') ?? 'local';
}

export async function POST(request: NextRequest) {
  const limit = notifyRateLimiter.check(getClientIp(request));
  if (!limit.allowed) {
    return NextResponse.json({ sent: false, skippedReason: 'rate_limited' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = notifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid alert payload' },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const content =
    data.type === 'down'
      ? buildDownEmail({
          monitorName: data.monitorName,
          domain: data.domain,
          statusCode: data.statusCode,
          responseTime: data.responseTime,
          errorCode: data.errorCode,
          errorDetail: data.errorDetail,
          sslDaysRemaining: data.sslDaysRemaining,
        })
      : data.type === 'recovered'
        ? buildRecoveredEmail({
            monitorName: data.monitorName,
            domain: data.domain,
            statusCode: data.statusCode,
            responseTime: data.responseTime,
          })
        : buildSslExpiringEmail({
            monitorName: data.monitorName,
            domain: data.domain,
            daysRemaining: data.sslDaysRemaining ?? 0,
            expiryDate: data.sslExpiryDate,
            authorized: data.sslAuthorized,
          });

  const result = await sendAlertEmail({
    monitorId: data.monitorId,
    type: data.type,
    content,
    sslDaysRemaining: data.sslDaysRemaining,
  });

  return NextResponse.json(result);
}
