"use client";

import React, { useState } from 'react';
import {
    BadgeCheck,
    BadgeAlert,
    RefreshCw,
    GripVertical,
    Clock,
    Globe,
    Activity,
    Pencil,
    Trash2,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { useLanguage } from '@/context/LanguageContext';
import { calculateUptimePercentage } from '@/lib/storage/uptime';
import type { SiteData } from '@/types/monitor';

export type { SiteData };

interface StatusCardProps {
    site: SiteData;
    onUpdate?: (id: string, updatedData: Partial<SiteData>) => void;
    onEdit?: (site: SiteData) => void;
    onDelete?: (id: string) => void;
    onRefresh?: () => void;
    isDragOverlay?: boolean;
    dragHandleProps?: React.HTMLAttributes<HTMLDivElement>;
}

const Sparkline = ({ data, color }: { data: number[], color: string }) => {
    if (!data || data.length < 2) return null;

    const height = 30;
    const width = 100;
    const max = Math.max(...data, 1);
    const min = 0;

    const points = data.map((val, i) => {
        const x = (i / (data.length - 1)) * width;
        const y = height - ((val - min) / (max - min)) * height;
        return `${x},${y}`;
    }).join(' ');

    return (
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} style={{ opacity: 0.7 }} preserveAspectRatio="none">
            <polyline
                points={points}
                fill="none"
                stroke={color === 'success' ? 'var(--color-status-online)' : color === 'warning' ? 'var(--color-status-degraded)' : 'var(--color-status-offline)'}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
            />
        </svg>
    );
};

export const StatusCard: React.FC<StatusCardProps> = ({
    site,
    onEdit,
    onDelete,
    onRefresh,
    isDragOverlay,
    dragHandleProps,
}) => {
    const { t } = useLanguage();
    const [isRefreshing, setIsRefreshing] = useState(false);

    const getStatusText = (status: string) => {
        switch (status) {
            case 'online': return t.status.online;
            case 'degraded': return t.status.degraded;
            case 'offline': return t.status.offline;
            default: return t.status.pending;
        }
    };

    const getSSLLabel = () => {
        if (site.sslDaysRemaining !== undefined) {
            if (site.sslDaysRemaining < 0) return t.dashboard.sslExpired;
            return `${site.sslDaysRemaining} ${t.dashboard.sslDays}`;
        }
        return site.ssl ? t.dashboard.sslSecure : t.dashboard.sslUnsecured;
    };

    const handleRefresh = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (onRefresh) {
            setIsRefreshing(true);
            await onRefresh();
            setIsRefreshing(false);
        }
    };

    const sslWarning = site.sslDaysRemaining !== undefined && site.sslDaysRemaining < 30;
    const uptime = calculateUptimePercentage(site);

    let pingColor = 'text-status-online';
    let graphColor = 'success';
    if (site.responseTime > 500) {
        pingColor = 'text-status-offline';
        graphColor = 'danger';
    } else if (site.responseTime > 200) {
        pingColor = 'text-status-degraded';
        graphColor = 'warning';
    }

    return (
        <div className={`card ${site.status}`} style={{
            position: 'relative',
            paddingLeft: onDelete ? '3rem' : '1.5rem',
            cursor: isDragOverlay ? 'grabbing' : 'default',
            opacity: isDragOverlay ? 0.85 : 1,
        }}>
            {/* Drag Handle */}
            {onDelete && (
                <div
                    {...dragHandleProps}
                    aria-label="Reorder monitor"
                    style={{
                        position: 'absolute',
                        left: '0.75rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        cursor: 'grab',
                        color: 'var(--color-text-secondary)',
                        opacity: 0.65,
                    }}
                >
                    <GripVertical size={20} />
                </div>
            )}

            {/* Header Row */}
            <div className="flex justify-between items-start gap-3">
                <div>
                    <div className="flex items-center gap-3 mb-1">
                        {site.status === 'online' && (
                            <div className="heartbeat-container" aria-hidden="true">
                                <span className="heartbeat-ring"></span>
                                <span className="heartbeat-dot"></span>
                            </div>
                        )}
                        <h3 className="font-bold text-lg">{site.name}</h3>
                    </div>
                    <a
                        href={/^https?:\/\//i.test(site.domain) ? site.domain : `https://${site.domain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted text-sm hover:underline flex items-center gap-1"
                    >
                        <Globe size={12} /> {site.domain}
                    </a>
                </div>

                <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={site.status} text={getStatusText(site.status)} />

                    <div className="flex items-center gap-1">
                        {onRefresh && (
                            <button
                                type="button"
                                onClick={handleRefresh}
                                className={`icon-btn ${isRefreshing ? 'animate-spin' : ''}`}
                                title={t.dashboard.instantCheck}
                                aria-label={t.dashboard.instantCheck}
                            >
                                <RefreshCw size={14} />
                            </button>
                        )}
                        {onEdit && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onEdit(site);
                                }}
                                className="icon-btn"
                                title={t.common.edit}
                                aria-label={`${t.common.edit} ${site.name}`}
                            >
                                <Pencil size={14} />
                            </button>
                        )}
                        {onDelete && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDelete(site.id);
                                }}
                                className="icon-btn icon-btn-danger"
                                title={t.common.delete}
                                aria-label={`${t.common.delete} ${site.name}`}
                            >
                                <Trash2 size={14} />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Metrics Row */}
            <div className="flex items-center justify-between mt-4">
                <div className="flex items-center gap-4 text-sm text-muted flex-wrap">
                    <div className="flex items-center gap-1">
                        <Clock size={14} />
                        <span>{site.lastChecked.replace('Today at', t.dashboard.todayAt)}</span>
                    </div>
                    <div className={`flex items-center gap-1 font-medium ${pingColor}`}>
                        <Activity size={14} />
                        <span>{site.responseTime}ms</span>
                    </div>
                    <div className={`flex items-center gap-1 ${sslWarning ? 'text-status-degraded font-bold' : ''}`}>
                        {sslWarning ? <BadgeAlert size={14} /> : <BadgeCheck size={14} className={site.ssl ? 'text-status-online' : 'text-muted'} />}
                        <span>SSL: {getSSLLabel()}</span>
                    </div>
                    {uptime !== null && (
                        <div className="font-medium text-main">
                            {t.dashboard.uptime}: <span className={uptime >= 99 ? 'text-status-online' : uptime >= 95 ? 'text-status-degraded' : 'text-status-offline'}>%{uptime}</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Status History Uptime Bars */}
            {site.statusHistory && site.statusHistory.length > 0 && (
                <div className="uptime-bars" aria-label={t.dashboard.uptime}>
                    {site.statusHistory.map((st, idx) => (
                        <span
                            key={idx}
                            className="uptime-bar-segment"
                            title={getStatusText(st)}
                            style={{
                                backgroundColor:
                                    st === 'online'
                                        ? 'var(--color-status-online-dot)'
                                        : st === 'degraded'
                                            ? 'var(--color-status-degraded)'
                                            : 'var(--color-status-offline)',
                            }}
                        />
                    ))}
                </div>
            )}

            {/* Sparkline Monitor */}
            {site.history && site.history.length > 1 && (
                <div style={{
                    marginTop: 'var(--space-4)',
                    paddingTop: 'var(--space-3)',
                    borderTop: '1px solid var(--color-border)',
                    width: '100%'
                }} title={t.dashboard.latencyHistory}>
                    <Sparkline data={site.history} color={graphColor} />
                </div>
            )}
        </div>
    );
};
