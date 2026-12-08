"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { SiteData } from '@/types/monitor';
import { checkSiteStatus } from '@/app/actions';
import { localMonitorStorage } from '@/lib/storage/local-adapter';
import { applyCheckResult } from '@/lib/storage/uptime';

interface SiteContextType {
  sites: SiteData[];
  setSites: React.Dispatch<React.SetStateAction<SiteData[]>>;
  addSite: (site: Partial<SiteData>) => void;
  updateSite: (id: string, data: Partial<SiteData>) => void;
  deleteSite: (id: string) => void;
  reorderSites: (newSites: SiteData[]) => void;
  refreshSite: (id: string) => Promise<void>;
}

const SiteContext = createContext<SiteContextType | undefined>(undefined);

export const useSites = () => {
  const context = useContext(SiteContext);
  if (!context) throw new Error('useSites must be used within a SiteProvider');
  return context;
};

const INITIAL_SITES: SiteData[] = [
  {
    id: '1',
    name: 'Marketing Website',
    domain: 'pulse.io',
    type: 'https',
    status: 'online',
    responseTime: 45,
    lastChecked: 'Today at 09:00',
    ssl: true,
  },
  {
    id: '2',
    name: 'API Service',
    domain: 'api.pulse.io',
    type: 'api',
    status: 'online',
    responseTime: 120,
    lastChecked: 'Today at 09:01',
    ssl: true,
  },
];

export const SiteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sites, setSites] = useState<SiteData[]>(INITIAL_SITES);
  const [isLoaded, setIsLoaded] = useState(false);
  const sitesRef = useRef<SiteData[]>(sites);

  useEffect(() => {
    sitesRef.current = sites;
  }, [sites]);

  // Load via validated Storage Adapter (migrates existing v1 pulse_sites cleanly)
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const saved = localMonitorStorage.load();
      if (saved) {
        setSites(saved);
      }
      setIsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist via Storage Adapter
  useEffect(() => {
    if (isLoaded) {
      localMonitorStorage.save(sites);
    }
  }, [sites, isLoaded]);

  const updateSite = useCallback((id: string, updatedData: Partial<SiteData>) => {
    setSites((prev) => prev.map((s) => (s.id === id ? { ...s, ...updatedData } : s)));
  }, []);

  const refreshSite = useCallback(async (id: string) => {
    const site = sitesRef.current.find((s) => s.id === id);
    if (!site) return;

    try {
      const result = await checkSiteStatus(site.domain);
      let pendingTransition: 'down' | 'recovered' | 'none' = 'none';
      let updatedSnapshot: SiteData | null = null;

      setSites((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s;
          const { updated, transition } = applyCheckResult(s, result);
          pendingTransition = transition;
          updatedSnapshot = updated;
          return updated;
        }),
      );

      const snapshot = updatedSnapshot as SiteData | null;
      if (snapshot && pendingTransition !== 'none') {
        void fetch('/api/alerts/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            monitorId: snapshot.id,
            monitorName: snapshot.name,
            domain: snapshot.domain,
            type: pendingTransition,
            statusCode: result.statusCode,
            responseTime: result.responseTime,
            errorCode: result.errorCode,
            errorDetail: result.error,
            sslDaysRemaining: result.ssl?.daysRemaining,
          }),
        }).catch(() => {});
      }

      if (snapshot && result.ssl && result.ssl.daysRemaining <= 14) {
        void fetch('/api/alerts/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            monitorId: snapshot.id,
            monitorName: snapshot.name,
            domain: snapshot.domain,
            type: 'ssl_expiring',
            sslDaysRemaining: result.ssl.daysRemaining,
            sslExpiryDate: result.ssl.expiryDate,
            sslAuthorized: result.ssl.authorized,
          }),
        }).catch(() => {});
      }
    } catch (error) {
      console.error('Failed to check site', error);
    }
  }, []);

  const addSite = useCallback(
    (newSiteData: Partial<SiteData>) => {
      const newSite: SiteData = {
        id: crypto.randomUUID(),
        name: newSiteData.name?.trim() || 'Untitled',
        domain: newSiteData.domain?.trim() || '',
        type: newSiteData.type ?? 'https',
        status: 'online',
        responseTime: 0,
        lastChecked: 'Pending...',
        ssl: true,
        consecutiveFailures: 0,
        checksTotal: 0,
        checksPassed: 0,
      };

      sitesRef.current = [...sitesRef.current, newSite];
      setSites((prev) => [...prev, newSite]);
      void refreshSite(newSite.id);
    },
    [refreshSite],
  );

  const deleteSite = useCallback((id: string) => {
    setSites((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const reorderSites = useCallback((newSites: SiteData[]) => {
    setSites(newSites);
  }, []);

  // Automatic polling (preserves existing 5s interval without leaking timers)
  useEffect(() => {
    if (!isLoaded) return;

    const pendingTimers = new Set<ReturnType<typeof setTimeout>>();

    const interval = setInterval(() => {
      sitesRef.current.forEach((site, index) => {
        const timer = setTimeout(() => {
          pendingTimers.delete(timer);
          void refreshSite(site.id);
        }, index * 200);
        pendingTimers.add(timer);
      });
    }, 5000);

    return () => {
      clearInterval(interval);
      pendingTimers.forEach(clearTimeout);
      pendingTimers.clear();
    };
  }, [isLoaded, refreshSite]);

  return (
    <SiteContext.Provider
      value={{ sites, setSites, addSite, updateSite, deleteSite, reorderSites, refreshSite }}
    >
      {children}
    </SiteContext.Provider>
  );
};
