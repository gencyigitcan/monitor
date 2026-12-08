"use client";

import React from 'react';
import Link from 'next/link';
import { Activity, Lock, Globe, Moon, Sun } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';

interface HeaderProps {
    isAdmin: boolean;
    onAdminClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ isAdmin, onAdminClick }) => {
    const { t, locale, toggleLanguage } = useLanguage();
    const { theme, toggleTheme } = useTheme();

    return (
        <header className="flex items-center justify-between" style={{
            height: '70px',
            padding: '0 var(--space-4)',
            position: 'sticky',
            top: 0,
            backgroundColor: 'var(--color-bg-header)',
            backdropFilter: 'blur(10px)',
            zIndex: 100,
            borderBottom: '1px solid var(--color-border)',
            marginBottom: 'var(--space-8)'
        }}>
            <div className="container flex items-center justify-between" style={{ width: '100%' }}>
                <Link href="/" className="flex items-center gap-2 text-xl font-bold" style={{ color: 'var(--color-primary)' }}>
                    <Activity />
                    <span>{t.common.pulse}</span>
                </Link>

                <div className="flex items-center gap-2">
                    <button
                        onClick={toggleTheme}
                        className="icon-btn"
                        aria-label={theme === 'dark' ? t.common.lightMode : t.common.darkMode}
                        title={theme === 'dark' ? t.common.lightMode : t.common.darkMode}
                    >
                        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                    </button>

                    <button
                        onClick={toggleLanguage}
                        className="button button-text"
                        style={{ height: '36px', padding: '0 var(--space-3)', fontSize: '0.875rem' }}
                        title={locale === 'en' ? 'Türkçe' : 'English'}
                        aria-label={locale === 'en' ? 'Switch to Turkish' : 'Switch to English'}
                    >
                        <Globe size={16} style={{ marginRight: 'var(--space-2)' }} />
                        {locale.toUpperCase()}
                    </button>

                    {isAdmin && <span className="badge badge-degraded">{t.common.admin}</span>}
                    <button
                        onClick={onAdminClick}
                        className="button button-secondary"
                        style={{ height: '36px', padding: '0 var(--space-3)', fontSize: '0.875rem' }}
                    >
                        <Lock size={14} style={{ marginRight: 'var(--space-2)' }} />
                        {isAdmin ? t.common.logout : t.common.admin}
                    </button>
                </div>
            </div>
        </header>
    );
};
