import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const NotificationToast: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="animate-sl-fade-up pointer-events-auto flex items-start gap-3 rounded-2xl border border-[#E5EAE3] bg-white/95 backdrop-blur-md p-4 shadow-lg text-[#17231C]"
        >
          {toast.variant === 'success' && (
            <CheckCircle2 className="w-5 h-5 text-[#153F2D] shrink-0 mt-0.5" aria-hidden="true" />
          )}
          {toast.variant === 'info' && (
            <Info className="w-5 h-5 text-[#245B40] shrink-0 mt-0.5" aria-hidden="true" />
          )}
          {toast.variant === 'error' && (
            <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold leading-snug text-[#17231C]">{toast.title}</p>
            {toast.description && (
              <p className="text-xs text-[#526258] mt-0.5 leading-relaxed">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label={`Dismiss notification: ${toast.title}`}
            className="p-1 text-[#526258] hover:text-[#17231C] rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
