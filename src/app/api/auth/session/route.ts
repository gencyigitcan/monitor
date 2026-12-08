import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { isAdminSetupComplete } from '@/lib/auth/store';

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);
  const isSetupComplete = await isAdminSetupComplete();

  return NextResponse.json({
    isAuthenticated: session !== null,
    isSetupComplete,
    email: session?.email ?? null,
  });
}
