"use client";

import React, { useEffect } from 'react';
import { useLanguage } from '@/context/LanguageContext';

interface ConfirmModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
    isOpen,
    title,
    message,
    onConfirm,
    onCancel
}) => {
    const { t } = useLanguage();

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onCancel();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onCancel]);

    if (!isOpen) return null;

    return (
        <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            onClick={onCancel}
        >
            <div
                className="card animate-fade-in"
                style={{ width: '100%', maxWidth: '420px' }}
                onClick={(e) => e.stopPropagation()}
            >
                <h2 id="confirm-modal-title" className="text-xl font-bold mb-4">{title}</h2>
                <p className="text-muted mb-6">{message}</p>

                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="button button-secondary"
                    >
                        {t.common.cancel}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className="button button-danger"
                    >
                        {t.common.confirm}
                    </button>
                </div>
            </div>
        </div>
    );
};
