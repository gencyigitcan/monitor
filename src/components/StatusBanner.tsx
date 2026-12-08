"use client";

import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { SiteData } from '@/types/monitor';
import { useLanguage } from '@/context/LanguageContext';

interface StatusBannerProps {
  sites: SiteData[];
}

export const StatusBanner: React.FC<StatusBannerProps> = ({ sites }) => {
  const { t } = useLanguage();

  if (sites.length === 0) return null;

  const offlineCount = sites.filter((s) => s.status === 'offline').length;
  const degradedCount = sites.filter((s) => s.status === 'degraded').length;
  const onlineCount = sites.length - offlineCount - degradedCount;

  const overall =
    offlineCount > 0 ? 'offline' : degradedCount > 0 ? 'degraded' : 'online';

  const bannerClass =
    overall === 'offline'
      ? 'status-banner status-banner-offline'
      : overall === 'degraded'
        ? 'status-banner status-banner-degraded'
        : 'status-banner status-banner-online';

  const headline =
    overall === 'offline'
      ? t.dashboard.majorOutage
      : overall === 'degraded'
        ? t.dashboard.partialOutage
        : t.dashboard.allOperational;

  return (
    <div className={bannerClass} role="status" aria-live="polite">
      <div className="flex items-center gap-3">
        {overall === 'online' && <CheckCircle2 size={24} className="text-status-online" />}
        {overall === 'degraded' && <AlertTriangle size={24} className="text-status-degraded" />}
        {overall === 'offline' && <XCircle size={24} className="text-status-offline" />}
        <span className="text-lg font-bold">{headline}</span>
      </div>

      <div className="flex items-center gap-3 text-sm font-medium flex-wrap">
        <span className="badge badge-online">
          {onlineCount} {t.status.online}
        </span>
        {degradedCount > 0 && (
          <span className="badge badge-degraded">
            {degradedCount} {t.status.degraded}
          </span>
        )}
        {offlineCount > 0 && (
          <span className="badge badge-offline">
            {offlineCount} {t.status.offline}
          </span>
        )}
      </div>
    </div>
  );
};
