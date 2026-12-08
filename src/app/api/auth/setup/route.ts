import { NextRequest, NextResponse } from 'next/server';
import { setupSchema } from '@/lib/validation/auth';
import { createInitialAdmin, isAdminSetupComplete } from '@/lib/auth/store';
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
} from '@/lib/auth/session';

export async function POST(request: NextRequest) {
  if (await isAdminSetupComplete()) {
    return NextResponse.json({ error: 'Admin account is already configured' }, { status: 409 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = setupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid setup data' },
      { status: 400 },
    );
  }

  try {
    await createInitialAdmin(parsed.data.email, parsed.data.password);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Setup failed' },
      { status: 409 },
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const token = await createSessionToken(email);
  const response = NextResponse.json({ ok: true, email });
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });

  return response;
}
