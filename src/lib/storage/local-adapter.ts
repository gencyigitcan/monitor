import { z } from 'zod';
import type { Monitor } from '@/types/monitor';
import type { MonitorStorageAdapter } from './types';

export const STORAGE_KEY = 'pulse_sites';

const monitorStatusSchema = z.enum(['online', 'degraded', 'offline']);
const monitorTypeSchema = z.enum(['https', 'http', 'api']);

const monitorSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  domain: z.string().min(1),
  type: monitorTypeSchema.optional(),
  status: monitorStatusSchema.catch('online'),
  responseTime: z.number().nonnegative().catch(0),
  statusCode: z.number().int().nonnegative().optional(),
  lastChecked: z.string().catch('Pending...'),
  lastCheckedAt: z.string().optional(),
  ssl: z.boolean().catch(true),
  sslAuthorized: z.boolean().optional(),
  sslDaysRemaining: z.number().int().optional(),
  sslExpiryDate: z.string().optional(),
  history: z.array(z.number().nonnegative()).optional(),
  statusHistory: z.array(monitorStatusSchema).optional(),
  consecutiveFailures: z.number().int().nonnegative().optional(),
  checksTotal: z.number().int().nonnegative().optional(),
  checksPassed: z.number().int().nonnegative().optional(),
});

const monitorListSchema = z.array(monitorSchema);

export function parseStoredMonitors(raw: string | null): Monitor[] | null {
  if (!raw) return null;
  try {
    const json: unknown = JSON.parse(raw);
    const parsed = monitorListSchema.safeParse(json);
    if (!parsed.success) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export const localMonitorStorage: MonitorStorageAdapter = {
  kind: 'local',
  load() {
    if (typeof window === 'undefined') return null;
    return parseStoredMonitors(window.localStorage.getItem(STORAGE_KEY));
  },
  save(monitors: Monitor[]) {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(monitors));
  },
  clear() {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(STORAGE_KEY);
  },
};
