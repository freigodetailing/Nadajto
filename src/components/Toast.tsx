import React, { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface ToastProps {
  message: string | null;
  onClose: () => void;
  duration?: number;
  mobileSheetFull?: boolean;
}

export const Toast: React.FC<ToastProps> = ({
  message,
  onClose,
  duration = 2800,
  mobileSheetFull = false,
}) => {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed md:absolute ${
        mobileSheetFull
          ? 'top-[calc(env(safe-area-inset-top,0px)+4.5rem)]'
          : 'top-[calc(env(safe-area-inset-top,0px)+7.4rem)]'
      } md:top-4 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] md:max-w-md pointer-events-none`}
    >
      <div
        key={message}
        className="toast-enter flex items-center gap-2 bg-white/98 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 pl-3.5 pr-2 py-2 rounded-2xl shadow-[0_8px_24px_rgba(15,23,42,0.10)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45)] border border-slate-200/90 dark:border-slate-700/85 pointer-events-auto whitespace-nowrap"
      >
        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 copy-check-pop" aria-hidden="true" />
        <span className="text-xs font-semibold leading-snug truncate">{message}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Zamknij powiadomienie"
          className="press-control ml-1 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
