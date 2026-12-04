import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useStudioStore } from '@/core/store';

export const Toast: React.FC = () => {
    const toast = useStudioStore((s) => s.toast);

    return (
        <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-6 right-6 z-50 transform transition-all duration-300 pointer-events-none glass-card border border-brand-500/40 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 ${
                toast ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0'
            }`}
        >
            <div className="w-8 h-8 rounded-xl bg-brand-500/20 flex items-center justify-center text-brand-400 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
                <h5 className="text-xs font-bold text-white">{toast?.title ?? 'Notification'}</h5>
                <p className="text-[11px] text-slate-300">{toast?.message ?? 'Action recorded locally.'}</p>
            </div>
        </div>
    );
};
