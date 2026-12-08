import type { CheckResult } from '@/lib/monitoring/checker';
import type { Monitor, MonitorStatus, StatusTransition } from '@/types/monitor';

export const MAX_LATENCY_HISTORY = 20;
export const MAX_STATUS_HISTORY = 30;
export const DOWN_FAILURE_THRESHOLD = 2;

export function calculateUptimePercentage(monitor: Pick<Monitor, 'checksPassed' | 'checksTotal' | 'statusHistory'>): number | null {
  if (monitor.checksTotal && monitor.checksTotal > 0) {
    const passed = monitor.checksPassed ?? 0;
    return Number(((passed / monitor.checksTotal) * 100).toFixed(2));
  }

  if (monitor.statusHistory && monitor.statusHistory.length > 0) {
    const upCount = monitor.statusHistory.filter((s) => s !== 'offline').length;
    return Number(((upCount / monitor.statusHistory.length) * 100).toFixed(2));
  }

  return null;
}

export function applyCheckResult(
  monitor: Monitor,
  result: CheckResult,
  now = new Date(),
): { updated: Monitor; transition: StatusTransition } {
  const prevFailures = monitor.consecutiveFailures ?? 0;
  const isFailure = result.status === 'offline';
  const nextFailures = isFailure ? prevFailures + 1 : 0;

  let transition: StatusTransition = 'none';
  if (isFailure && prevFailures < DOWN_FAILURE_THRESHOLD && nextFailures >= DOWN_FAILURE_THRESHOLD) {
    transition = 'down';
  } else if (!isFailure && prevFailures >= DOWN_FAILURE_THRESHOLD) {
    transition = 'recovered';
  }

  const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const nextHistory = [...(monitor.history ?? []), result.responseTime].slice(-MAX_LATENCY_HISTORY);
  const nextStatusHistory: MonitorStatus[] = [
    ...(monitor.statusHistory ?? []),
    result.status,
  ].slice(-MAX_STATUS_HISTORY);

  const checksTotal = (monitor.checksTotal ?? 0) + 1;
  const checksPassed = (monitor.checksPassed ?? 0) + (isFailure ? 0 : 1);

  const updated: Monitor = {
    ...monitor,
    status: result.status,
    responseTime: result.responseTime,
    statusCode: result.statusCode,
    lastErrorCode: result.errorCode,
    lastError: result.error,
    lastChecked: `Today at ${timeString}`,
    lastCheckedAt: now.toISOString(),
    ssl: result.ssl ? result.ssl.valid : monitor.ssl,
    sslAuthorized: result.ssl ? result.ssl.authorized : monitor.sslAuthorized,
    sslDaysRemaining: result.ssl ? result.ssl.daysRemaining : monitor.sslDaysRemaining,
    sslExpiryDate: result.ssl ? result.ssl.expiryDate : monitor.sslExpiryDate,
    history: nextHistory,
    statusHistory: nextStatusHistory,
    consecutiveFailures: nextFailures,
    checksTotal,
    checksPassed,
  };

  return { updated, transition };
}
