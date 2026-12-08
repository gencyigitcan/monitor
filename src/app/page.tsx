"use client";

import React, { useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Hero, Features } from '@/components/LandingSections';
import { StatusCard } from '@/components/StatusCard';
import { StatusBanner } from '@/components/StatusBanner';
import { Header } from '@/components/Header';
import { useSites } from '@/context/SiteContext';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import type { MonitorStatus } from '@/types/monitor';

export default function Home() {
  const { sites, updateSite, refreshSite } = useSites();
  const dashboardRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MonitorStatus>('all');

  const scrollToDashboard = () => {
    dashboardRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAdminClick = () => {
    router.push('/admin');
  };

  const filteredSites = sites.filter((site) => {
    const matchesStatus = statusFilter === 'all' || site.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      site.name.toLowerCase().includes(q) ||
      site.domain.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <main style={{ paddingBottom: 'var(--space-12)' }}>
      <Header isAdmin={false} onAdminClick={handleAdminClick} />

      <Hero onScrollToDashboard={scrollToDashboard} />
      <Features />

      <div className="container" ref={dashboardRef}>
        <div className="flex justify-between items-end mb-6">
          <div className="animate-fade-in">
            <h1 className="font-bold mb-2" style={{ fontSize: '2rem' }}>
              {t.dashboard.systemStatus}
            </h1>
            <p className="text-muted">
              {t.dashboard.liveMonitoring}
            </p>
          </div>
        </div>

        <StatusBanner sites={sites} />

        {sites.length > 0 && (
          <div className="filter-bar">
            <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '360px' }}>
              <Search
                size={16}
                className="text-muted"
                style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
              <input
                type="search"
                className="input"
                style={{ paddingLeft: '38px', height: '40px' }}
                placeholder={t.dashboard.searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label={t.dashboard.searchPlaceholder}
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {(['all', 'online', 'degraded', 'offline'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`filter-pill ${statusFilter === st ? 'filter-pill-active' : ''}`}
                >
                  {st === 'all' ? t.dashboard.filterAll : t.status[st]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4" style={{
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: 'var(--space-6)'
        }}>
          {filteredSites.map((site) => (
            <StatusCard
              key={site.id}
              site={site}
              onUpdate={updateSite}
              onRefresh={() => refreshSite(site.id)}
            />
          ))}

          {filteredSites.length === 0 && (
            <div className="card flex flex-col items-center justify-center text-center p-12 text-muted col-span-full">
              <p>{t.dashboard.noMonitors}</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
