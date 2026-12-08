"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    Activity,
    LogOut,
    LayoutDashboard,
    Globe,
    Menu,
    X,
    Moon,
    Sun,
} from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const { isAuthenticated, isLoading, logout } = useAuth();
    const { t, locale, toggleLanguage } = useLanguage();
    const { theme, toggleTheme } = useTheme();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            router.push('/login');
        }
    }, [isAuthenticated, isLoading, router]);

    const handleLogout = () => {
        void logout();
    };

    if (isLoading || !isAuthenticated) {
        return null;
    }

    return (
        <div className="admin-shell">
            {/* Mobile Top Bar */}
            <div className="admin-mobile-bar">
                <div className="flex items-center gap-2 text-lg font-bold" style={{ color: 'var(--color-primary)' }}>
                    <Activity size={20} />
                    <span>Pulse {t.common.admin}</span>
                </div>
                <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setMobileMenuOpen((prev) => !prev)}
                    aria-label="Toggle navigation menu"
                >
                    {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
            </div>

            {/* Sidebar */}
            <aside className={`admin-sidebar ${mobileMenuOpen ? 'admin-sidebar-open' : ''}`}>
                <div className="flex items-center gap-2 text-xl font-bold mb-8" style={{ color: 'var(--color-primary)' }}>
                    <Activity />
                    <span>Pulse {t.common.admin}</span>
                </div>

                <nav className="flex flex-col gap-2 flex-1">
                    <Link
                        href="/admin"
                        onClick={() => setMobileMenuOpen(false)}
                        className="admin-nav-link admin-nav-link-active"
                    >
                        <LayoutDashboard size={20} />
                        {t.admin.dashboard}
                    </Link>
                    <Link
                        href="/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="admin-nav-link"
                    >
                        <Globe size={20} />
                        {t.admin.viewLiveSite}
                    </Link>
                </nav>

                <div className="flex items-center gap-2 mb-4">
                    <button
                        type="button"
                        onClick={toggleTheme}
                        className="button button-secondary flex-1"
                        style={{ height: '38px', padding: '0 10px', fontSize: '0.85rem' }}
                        aria-label={theme === 'dark' ? t.common.lightMode : t.common.darkMode}
                    >
                        {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                    </button>
                    <button
                        type="button"
                        onClick={toggleLanguage}
                        className="button button-secondary flex-1"
                        style={{ height: '38px', padding: '0 10px', fontSize: '0.85rem' }}
                    >
                        {locale.toUpperCase()}
                    </button>
                </div>

                <button
                    type="button"
                    onClick={handleLogout}
                    className="admin-nav-link text-red-500 mt-auto"
                >
                    <LogOut size={20} />
                    {t.common.logout}
                </button>
            </aside>

            {/* Main Content */}
            <div className="admin-content">
                {children}
            </div>
        </div>
    );
}
