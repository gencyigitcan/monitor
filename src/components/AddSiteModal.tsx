"use client";

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import type { SiteData, MonitorType } from '@/types/monitor';

interface AddSiteModalProps {
    isOpen: boolean;
    initialSite?: SiteData | null;
    onClose: () => void;
    onSave: (site: Partial<SiteData>, editId?: string) => void;
}

export const AddSiteModal: React.FC<AddSiteModalProps> = ({
    isOpen,
    initialSite,
    onClose,
    onSave,
}) => {
    const { t } = useLanguage();
    const [name, setName] = useState(initialSite?.name ?? '');
    const [domain, setDomain] = useState(initialSite?.domain ?? '');
    const [type, setType] = useState<MonitorType>(initialSite?.type ?? 'https');

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const isEditing = Boolean(initialSite);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(
            {
                name: name.trim(),
                domain: domain.trim(),
                type,
            },
            initialSite?.id,
        );
        onClose();
    };

    return (
        <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="monitor-modal-title"
            onClick={onClose}
        >
            <div
                className="card animate-fade-in"
                style={{ width: '100%', maxWidth: '500px' }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center mb-6">
                    <h2 id="monitor-modal-title" className="text-xl font-bold">
                        {isEditing ? t.admin.editMonitorTitle : t.admin.addMonitorTitle}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="icon-btn"
                        aria-label={t.common.cancel}
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div>
                        <label htmlFor="monitor-name" className="label">{t.admin.siteNameLabel}</label>
                        <input
                            id="monitor-name"
                            className="input"
                            placeholder={t.admin.siteNamePlaceholder}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            autoFocus
                        />
                    </div>

                    <div>
                        <label htmlFor="monitor-domain" className="label">{t.admin.domainLabel}</label>
                        <input
                            id="monitor-domain"
                            className="input"
                            placeholder="example.com"
                            value={domain}
                            onChange={(e) => setDomain(e.target.value)}
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="monitor-type" className="label">{t.admin.typeLabel}</label>
                        <select
                            id="monitor-type"
                            className="input"
                            value={type}
                            onChange={(e) => setType(e.target.value as MonitorType)}
                        >
                            <option value="https">HTTPS</option>
                            <option value="http">HTTP</option>
                            <option value="api">API</option>
                        </select>
                    </div>

                    <div className="flex justify-end gap-2 mt-4">
                        <button type="button" onClick={onClose} className="button button-secondary">
                            {t.common.cancel}
                        </button>
                        <button type="submit" className="button button-primary">
                            {isEditing ? t.common.save : t.dashboard.addMonitor}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
