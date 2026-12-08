import tls from 'node:tls';
import { assertSafePublicUrl, SsrfError } from './ssrf-guard';

export type CheckErrorCode =
  | 'TIMEOUT'
  | 'DNS_NOT_FOUND'
  | 'CONNECTION_REFUSED'
  | 'CONNECTION_RESET'
  | 'TLS_ERROR'
  | 'SSRF_BLOCKED'
  | 'HTTP_ERROR'
  | 'NETWORK_ERROR';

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
  errorCode?: CheckErrorCode;
  error?: string;
}

const MAX_REDIRECTS = 2;
const FETCH_TIMEOUT_MS = 5000;
const TLS_TIMEOUT_MS = 3000;

function classifyFetchError(err: unknown): { errorCode: CheckErrorCode; message: string } {
  if (!(err instanceof Error)) {
    return { errorCode: 'NETWORK_ERROR', message: 'Unknown network error' };
  }

  const cause = (err as Error & { cause?: { code?: string; message?: string } }).cause;
  const code = cause?.code ?? (err as Error & { code?: string }).code ?? '';
  const detail = cause?.message ?? err.message ?? '';
  const combined = `${err.name} ${code} ${detail}`.toUpperCase();

  if (err.name === 'TimeoutError' || err.name === 'AbortError' || combined.includes('TIMEOUT') || combined.includes('ETIMEDOUT')) {
    return { errorCode: 'TIMEOUT', message: detail || 'Request timed out after 5000ms' };
  }
  if (combined.includes('ENOTFOUND') || combined.includes('EAI_AGAIN') || combined.includes('DNS')) {
    return { errorCode: 'DNS_NOT_FOUND', message: detail || 'DNS lookup failed' };
  }
  if (combined.includes('ECONNREFUSED')) {
    return { errorCode: 'CONNECTION_REFUSED', message: detail || 'Connection refused by host' };
  }
  if (combined.includes('ECONNRESET') || combined.includes('EPIPE') || combined.includes('UND_ERR_SOCKET')) {
    return { errorCode: 'CONNECTION_RESET', message: detail || 'Connection reset by peer' };
  }
  if (
    combined.includes('CERT') ||
    combined.includes('TLS') ||
    combined.includes('SSL') ||
    combined.includes('SELF_SIGNED') ||
    combined.includes('UNABLE_TO_VERIFY')
  ) {
    return { errorCode: 'TLS_ERROR', message: detail || 'TLS/SSL handshake failed' };
  }
  if (err instanceof SsrfError) {
    return { errorCode: 'SSRF_BLOCKED', message: err.message };
  }

  return { errorCode: 'NETWORK_ERROR', message: detail || err.message };
}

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
      errorCode: err instanceof SsrfError ? 'SSRF_BLOCKED' : 'NETWORK_ERROR',
      error: err instanceof Error ? err.message : 'Invalid URL',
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
    .catch((err: unknown) => {
      const classified = classifyFetchError(err);
      return {
        ok: false as const,
        duration: Date.now() - httpStart,
        errorCode: classified.errorCode,
        error: classified.message,
      };
    });

  const [httpResult, sslInfo] = await Promise.all([httpPromise, sslPromise]);

  if (!httpResult.ok) {
    return {
      status: 'offline',
      responseTime: httpResult.duration,
      statusCode: 0,
      ssl: sslInfo ?? undefined,
      errorCode: httpResult.errorCode,
      error: httpResult.error,
    };
  }

  const { response, duration } = httpResult;
  let status: 'online' | 'degraded' | 'offline' = 'online';
  let errorCode: CheckErrorCode | undefined;
  let error: string | undefined;

  if (response.status >= 500) {
    status = 'offline';
    errorCode = 'HTTP_ERROR';
    error = `HTTP ${response.status} ${response.statusText}`.trim();
  } else if (response.status >= 400) {
    status = 'degraded';
    errorCode = 'HTTP_ERROR';
    error = `HTTP ${response.status} ${response.statusText}`.trim();
  } else if (duration > 2000) {
    status = 'degraded';
  }

  return {
    status,
    responseTime: duration,
    statusCode: response.status,
    ssl: sslInfo ?? undefined,
    errorCode,
    error,
  };
}
