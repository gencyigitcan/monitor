import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { getResendConfig, sendTestEmailViaResend } from '@/lib/alerts/resend';
import { buildTestEmail } from '@/lib/alerts/templates';
import { SlidingWindowRateLimiter } from '@/lib/security/rate-limit';

// Max 5 test emails per 15 minutes to protect Resend free tier
const testEmailLimiter = new SlidingWindowRateLimiter(5, 15 * 60_000);

const testEmailSchema = z.object({
  to: z.string().trim().email().optional(),
});

export async function POST(request: NextRequest) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const limit = testEmailLimiter.check(session.email);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Çok fazla test e-postası gönderildi. Lütfen biraz bekleyin.' },
      { status: 429 },
    );
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = testEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Geçerli bir e-posta adresi girin.' }, { status: 400 });
  }

  const config = getResendConfig();
  const recipient = parsed.data.to || config.defaultRecipient || session.email;
  if (!recipient) {
    return NextResponse.json({ error: 'Alıcı e-posta adresi bulunamadı.' }, { status: 400 });
  }

  const content = buildTestEmail(recipient);
  const result = await sendTestEmailViaResend(recipient, content);

  if (!result.sent) {
    return NextResponse.json(
      { error: result.error ?? 'Test e-postası gönderilemedi.' },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, messageId: result.messageId, recipient });
}
