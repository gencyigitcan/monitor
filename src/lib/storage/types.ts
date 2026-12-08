import type { Monitor } from '@/types/monitor';

/**
 * Synchronous client-side adapter (default zero-config mode, preserves existing live setup).
 */
export interface MonitorStorageAdapter {
  readonly kind: 'local' | 'memory';
  load(): Monitor[] | null;
  save(monitors: Monitor[]): void;
  clear(): void;
}

/**
 * Future-ready async adapter interface for optional $0/mo Turso (libSQL) persistence.
 */
export interface AsyncMonitorRepository {
  readonly kind: 'turso' | 'remote';
  list(): Promise<Monitor[]>;
  upsert(monitor: Monitor): Promise<void>;
  remove(id: string): Promise<void>;
  reorder(orderedIds: string[]): Promise<void>;
}
