"use client";

import React, { useEffect, useState } from 'react';
import { Mail, Send, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/components/ToastProvider';

interface ResendStatus {
  configured: boolean;
  fromEmail: string;
  defaultRecipient: string | null;
  dailySent: number;
  dailySoftBudget: number;
}

export const ResendAlertCard: React.FC = () => {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const [status, setStatus] = useState<ResendStatus | null>(null);
  const [recipient, setRecipient] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/alerts/status', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as ResendStatus;
        if (!cancelled) setStatus(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    try {
      const res = await fetch('/api/alerts/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(recipient.trim() ? { to: recipient.trim() } : {}),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        showToast(data.error ?? t.admin.alertsTestFailed, 'error');
      } else {
        showToast(t.admin.alertsTestSent, 'success');
        setStatus((prev) => (prev ? { ...prev, dailySent: prev.dailySent + 1 } : prev));
      }
    } catch {
      showToast(t.admin.alertsTestFailed, 'error');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section className="card" style={{ marginTop: 'var(--space-8)' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
        <div className="flex items-center gap-2">
          <Mail size={20} style={{ color: 'var(--color-primary)' }} />
          <div>
            <h2 className="text-lg font-bold">{t.admin.alertsTitle}</h2>
            <p className="text-sm text-muted">{t.admin.alertsDesc}</p>
          </div>
        </div>

        {status && (
          <span className={`badge ${status.configured ? 'badge-online' : 'badge-degraded'}`}>
            {status.configured ? (
              <CheckCircle2 size={12} style={{ marginRight: '6px' }} />
            ) : (
              <AlertTriangle size={12} style={{ marginRight: '6px' }} />
            )}
            {status.configured ? t.admin.alertsActive : t.admin.alertsNotConfigured}
          </span>
        )}
      </div>

      {status && (
        <div className="flex items-center gap-4 text-sm text-muted" style={{ marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
          <span>
            {t.admin.alertsDailyUsage}: <strong>{status.dailySent} / {status.dailySoftBudget}</strong> (Free Tier 100/gün)
          </span>
          {status.defaultRecipient && (
            <span>
              Varsayılan Alıcı: <strong>{status.defaultRecipient}</strong>
            </span>
          )}
        </div>
      )}

      <form onSubmit={handleSendTest} className="flex gap-2" style={{ flexWrap: 'wrap' }}>
        <input
          type="email"
          className="input"
          style={{ flex: '1 1 240px', height: '44px' }}
          placeholder={t.admin.alertsRecipientPlaceholder}
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
        />
        <button
          type="submit"
          disabled={isSending || (status !== null && !status.configured)}
          className="button button-primary"
          style={{ height: '44px' }}
        >
          <Send size={16} style={{ marginRight: '8px' }} />
          {isSending ? t.admin.alertsSending : t.admin.alertsSendTest}
        </button>
      </form>
    </section>
  );
};
