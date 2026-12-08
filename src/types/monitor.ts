export type MonitorStatus = 'online' | 'degraded' | 'offline';
export type MonitorType = 'https' | 'http' | 'api';

export interface Monitor {
  id: string;
  name: string;
  domain: string;
  type?: MonitorType;
  status: MonitorStatus;
  responseTime: number;
  statusCode?: number;
  lastErrorCode?: string;
  lastError?: string;
  lastChecked: string;
  lastCheckedAt?: string;
  ssl: boolean;
  sslAuthorized?: boolean;
  sslDaysRemaining?: number;
  sslExpiryDate?: string;
  history?: number[];
  statusHistory?: MonitorStatus[];
  consecutiveFailures?: number;
  checksTotal?: number;
  checksPassed?: number;
}

/** Backwards-compatible alias for existing components */
export type SiteData = Monitor;

export type StatusTransition = 'down' | 'recovered' | 'none';
