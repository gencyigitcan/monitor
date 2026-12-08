import tls from 'node:tls';
import { assertSafePublicUrl, SsrfError } from './ssrf-guard';

export interface SSLInfo {
  daysRemaining: number;
  valid: boolean;
  authorized: boolean;
  expiryDate: string;
}

export interface CheckResult {
  status: 'online' | 'degraded' | 'offline';
  responseTime: number;
  statusCode: number;
  ssl?: SSLInfo;
  error?: string;
}

const MAX_REDIRECTS = 2;
const FETCH_TIMEOUT_MS = 5000;
const TLS_TIMEOUT_MS = 3000;

async function getSSLExpiry(hostname: string, port = 443): Promise<SSLInfo | null> {
  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host: hostname,
        port,
        servername: hostname,
        rejectUnauthorized: false,
      },
      () => {
        const cert = socket.getPeerCertificate();
        const authorized = socket.authorized;

        if (cert && cert.valid_to) {
          const validTo = new Date(cert.valid_to);
          const now = new Date();
          const msPerDay = 1000 * 60 * 60 * 24;
          const daysRemaining = Math.floor((validTo.getTime() - now.getTime()) / msPerDay);

          resolve({
            daysRemaining,
            authorized,
            valid: daysRemaining > 0 && authorized,
            expiryDate: validTo.toISOString(),
          });
        } else {
          resolve(null);
        }
        socket.end();
      },
    );

    socket.on('error', () => {
      resolve(null);
    });

    socket.setTimeout(TLS_TIMEOUT_MS, () => {
      socket.destroy();
      resolve(null);
    });
  });
}

async function safeFetchWithRedirects(initialUrl: URL): Promise<Response> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetch(currentUrl.toString(), {
      method: 'GET',
      headers: {
        'User-Agent': 'Pulse-Monitor/2.0',
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: 'no-store',
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location || hop === MAX_REDIRECTS) {
        return response;
      }
      const nextUrl = new URL(location, currentUrl);
      const validated = await assertSafePublicUrl(nextUrl.toString());
      currentUrl = validated.url;
      continue;
    }

    return response;
  }

  throw new Error('Too many redirects');
}

export async function checkMonitorUrl(rawUrl: string): Promise<CheckResult> {
  let targetUrl: URL;
  try {
    const validated = await assertSafePublicUrl(rawUrl);
    targetUrl = validated.url;
  } catch (err) {
    return {
      status: 'offline',
      responseTime: 0,
      statusCode: 0,
      error: err instanceof SsrfError ? err.message : 'Invalid URL',
    };
  }

  const sslPromise: Promise<SSLInfo | null> =
    targetUrl.protocol === 'https:'
      ? getSSLExpiry(targetUrl.hostname, targetUrl.port ? Number(targetUrl.port) : 443)
      : Promise.resolve(null);

  const httpStart = Date.now();
  const httpPromise = safeFetchWithRedirects(targetUrl)
    .then((response) => ({
      ok: true as const,
      response,
      duration: Date.now() - httpStart,
    }))
    .catch(() => ({
      ok: false as const,
      duration: Date.now() - httpStart,
    }));

  const [httpResult, sslInfo] = await Promise.all([httpPromise, sslPromise]);

  if (!httpResult.ok) {
    return {
      status: 'offline',
      responseTime: httpResult.duration,
      statusCode: 0,
      ssl: sslInfo ?? undefined,
    };
  }

  const { response, duration } = httpResult;
  let status: 'online' | 'degraded' | 'offline' = 'online';

  if (response.status >= 500) {
    status = 'offline';
  } else if (response.status >= 400 || duration > 2000) {
    status = 'degraded';
  }

  return {
    status,
    responseTime: duration,
    statusCode: response.status,
    ssl: sslInfo ?? undefined,
  };
}
