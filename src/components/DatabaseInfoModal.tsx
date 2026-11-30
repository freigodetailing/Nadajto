import React from 'react';
import { X, Database } from 'lucide-react';
import { MetaManifest, CARRIER_CONFIG, CarrierId } from '../types/parcel';
import { CarrierBadge } from './CarrierBadge';

interface DatabaseInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  manifest: MetaManifest | null;
  sendableCount?: number;
}

export const DatabaseInfoModal: React.FC<DatabaseInfoModalProps> = ({
  isOpen,
  onClose,
  manifest,
  sendableCount,
}) => {
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const carriers: CarrierId[] = ['inpost', 'dhl', 'orlen', 'dpd', 'gls', 'poczta'];
  const formattedDate = manifest?.updatedAt
    ? new Date(manifest.updatedAt).toLocaleString('pl-PL', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Brak danych';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="db-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl max-w-lg w-full max-h-[88dvh] overflow-y-auto overscroll-contain p-5 shadow-xl border border-slate-200/90 dark:border-slate-800 text-slate-900 dark:text-slate-100 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-3" />

        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <Database className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="db-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight">
                Baza punktów
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dane sieci kurierskich w Polsce
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno informacji"
            className="touch-target w-9 h-9 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="py-4 space-y-4">
          <div className="bg-slate-50/80 dark:bg-slate-800/70 p-3.5 rounded-xl border border-slate-200/75 dark:border-slate-700/70 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-2">
              <span>Aktualizacja</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-right">{formattedDate}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Punkty nadania</span>
              <span className="font-bold text-blue-700 dark:text-blue-400 text-sm tabular-nums">
                {(sendableCount ?? manifest?.totalPoints ?? 0).toLocaleString('pl-PL')}
              </span>
            </div>
            {sendableCount !== undefined && manifest?.totalPoints && sendableCount !== manifest.totalPoints && (
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Wszystkie punkty w bazie</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  {manifest.totalPoints.toLocaleString('pl-PL')}
                </span>
              </div>
            )}
          </div>

          <div>
            <h3 className="font-semibold text-slate-500 dark:text-slate-400 mb-2 text-xs">
              Przewoźnicy
            </h3>
            <div className="space-y-1.5">
              {carriers.map((c) => {
                const conf = CARRIER_CONFIG[c];
                const count = manifest?.carrierCounts?.[c] ?? 0;

                return (
                  <div
                    key={c}
                    className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200/75 dark:border-slate-700/70 bg-white dark:bg-slate-800/60 gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CarrierBadge carrier={c} size="sm" className="w-7 h-7 rounded-lg shrink-0" />
                      <span className="font-semibold text-xs text-slate-800 dark:text-slate-200 truncate">{conf.name}</span>
                    </div>
                    <span className="font-bold text-xs text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                      {count.toLocaleString('pl-PL')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
